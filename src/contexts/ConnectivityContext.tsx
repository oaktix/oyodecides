'use client';

import { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from 'react';
import { getQueueCount, getPendingSubmissions, removeQueueItem, markItemStatus, QueuedItem } from '@/lib/offline/db';
import { countWaitingOriginals, sendOriginals } from '@/lib/evidence/photos';
import { submitResult } from '@/lib/results/results-api';
import { createClient } from '@/lib/supabase/client';

interface ConnectivityContextType {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  /** Original photos not yet confirmed by the server */
  waitingOriginals: number;
  lastSyncedAt: string | null;
  /** Sends queued items. Resolves to the number still waiting. */
  syncNow: () => Promise<number>;
  refreshQueueStats: () => Promise<void>;
  failedItems: QueuedItem[];
}

const TABLES: Record<Exclude<QueuedItem['type'], 'RESULT'>, string> = {
  CHECK_IN: 'check_ins',
  REPORT: 'reports',
  INCIDENT: 'incidents',
  EMERGENCY: 'emergencies',
  MESSAGE: 'messages',
  EVIDENCE: 'evidence',
};

/** Has the service worker keep the portal and its files, so agents can reopen it offline. */
async function savePortalOffline() {
  if (window.location.pathname !== '/portal') return;
  const { active } = await navigator.serviceWorker.ready;
  const loaded = performance.getEntriesByType('resource').map((entry) => entry.name);
  const linked = [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src], link[rel=stylesheet]')].map(
    (el) => ('src' in el ? el.src : el.href),
  );
  const files = [...new Set([...loaded, ...linked])].filter((url) => url.startsWith(`${window.location.origin}/_next/static/`));
  active?.postMessage({ type: 'SAVE_PORTAL', files });
}

const ConnectivityContext = createContext<ConnectivityContextType>({
  isOnline: true,
  isSyncing: false,
  pendingCount: 0,
  waitingOriginals: 0,
  lastSyncedAt: null,
  syncNow: async () => 0,
  refreshQueueStats: async () => {},
  failedItems: [],
});

export function ConnectivityProvider({ children }: { children: ReactNode }) {
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const syncingRef = useRef(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [waitingOriginals, setWaitingOriginals] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [failedItems, setFailedItems] = useState<QueuedItem[]>([]);

  const refreshQueueStats = useCallback(async () => {
    if (typeof window === 'undefined') return;
    setWaitingOriginals(await countWaitingOriginals());
    try {
      const count = await getQueueCount();
      setPendingCount(count);
      const pending = await getPendingSubmissions();
      setFailedItems(pending.filter(item => item.status === 'FAILED'));
    } catch {
      setPendingCount(0);
      setFailedItems([]);
    }
  }, []);

  // An item leaves the queue only after the server confirms it. Anything refused stays, with
  // the reason, so an agent never believes a result was sent when it was not.
  const syncNow = useCallback(async (): Promise<number> => {
    if (syncingRef.current) return getQueueCount();
    syncingRef.current = true;
    setIsSyncing(true);
    const supabase = createClient();
    try {
      for (const item of await getPendingSubmissions()) {
        let error: string | null = null;
        let refused = false;
        if (item.type === 'RESULT') {
          const outcome = await submitResult(item.payload);
          error = outcome.error ?? null;
          refused = Boolean(error) && !outcome.retryable;
        } else {
          const outcome = await supabase
            .from(TABLES[item.type])
            .upsert(
              { ...item.payload, idempotency_key: item.idempotency_key, sync_status: 'SYNCED' },
              { onConflict: 'idempotency_key' },
            );
          error = outcome.error?.message ?? null;
        }
        if (error) await markItemStatus(item.idempotency_key, 'FAILED', error, refused);
        else await removeQueueItem(item.idempotency_key);
      }
      setLastSyncedAt(new Date().toISOString());
    } catch (err) {
      console.error('Offline sync error:', err);
    } finally {
      syncingRef.current = false;
      setIsSyncing(false);
      await refreshQueueStats();
    }
    // Results first; the larger original photos follow without holding up the next result
    sendOriginals().then(refreshQueueStats);
    const remaining = await getQueueCount();
    if (remaining === 0) window.dispatchEvent(new CustomEvent('QUEUE_SYNCED'));
    return remaining;
  }, [refreshQueueStats]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    setIsOnline(navigator.onLine);
    refreshQueueStats();

    const handleOnline = () => {
      setIsOnline(true);
      syncNow();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Register Service Worker for offline PWA & push notifications (Task 15)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Service worker registration failed:', err);
      });
    }

    const savePortal = setTimeout(() => {
      if ('serviceWorker' in navigator && navigator.onLine) savePortalOffline().catch(() => {});
    }, 4000);

    // Keep the counts current, and send anything waiting when the page opens and every minute.
    // Some phones never report coming back online, so this does not rely on being told.
    const sendWaiting = async () => {
      if (!navigator.onLine) return;
      const waiting = (await getPendingSubmissions().catch(() => [])).some((item) => !item.refused);
      if (waiting) await syncNow();
      else if (await countWaitingOriginals()) sendOriginals().then(refreshQueueStats);
    };
    sendWaiting();
    const interval = setInterval(refreshQueueStats, 10000);
    const sender = setInterval(sendWaiting, 60000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
      clearInterval(sender);
      clearTimeout(savePortal);
    };
  }, [syncNow, refreshQueueStats]);

  return (
    <ConnectivityContext.Provider value={{ isOnline, isSyncing, pendingCount, waitingOriginals, lastSyncedAt, syncNow, refreshQueueStats, failedItems }}>
      {/* Realtime Connectivity Banner */}
      {!isOnline && (
        <div className="connectivity-banner connectivity-offline" role="alert">
          Offline Mode ({pendingCount} Queued)
        </div>
      )}
      {isOnline && isSyncing && (
        <div className="connectivity-banner connectivity-syncing" role="status">
          Syncing...
        </div>
      )}
      {children}
    </ConnectivityContext.Provider>
  );
}

export function useConnectivity() {
  return useContext(ConnectivityContext);
}
