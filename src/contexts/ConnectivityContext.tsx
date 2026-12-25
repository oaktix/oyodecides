'use client';

import { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from 'react';
import { getQueueCount, getPendingSubmissions, removeQueueItem, markItemStatus, QueuedItem } from '@/lib/offline/db';
import { submitResult } from '@/lib/results/results-api';
import { createClient } from '@/lib/supabase/client';

interface ConnectivityContextType {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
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

const ConnectivityContext = createContext<ConnectivityContextType>({
  isOnline: true,
  isSyncing: false,
  pendingCount: 0,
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
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [failedItems, setFailedItems] = useState<QueuedItem[]>([]);

  const refreshQueueStats = useCallback(async () => {
    if (typeof window === 'undefined') return;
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
        if (item.type === 'RESULT') {
          error = (await submitResult(item.payload)).error ?? null;
        } else {
          const outcome = await supabase
            .from(TABLES[item.type])
            .upsert(
              { ...item.payload, idempotency_key: item.idempotency_key, sync_status: 'SYNCED' },
              { onConflict: 'idempotency_key' },
            );
          error = outcome.error?.message ?? null;
        }
        if (error) await markItemStatus(item.idempotency_key, 'FAILED', error);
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

    // Periodic check on queue items
    const interval = setInterval(refreshQueueStats, 10000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [syncNow, refreshQueueStats]);

  return (
    <ConnectivityContext.Provider value={{ isOnline, isSyncing, pendingCount, lastSyncedAt, syncNow, refreshQueueStats, failedItems }}>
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
