'use client';

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { getQueueCount, getPendingSubmissions, removeQueueItem, markItemStatus, QueuedItem } from '@/lib/offline/db';
import { createClient } from '@/lib/supabase/client';

interface ConnectivityContextType {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  lastSyncedAt: string | null;
  syncNow: () => Promise<void>;
  failedItems: QueuedItem[];
}

const ConnectivityContext = createContext<ConnectivityContextType>({
  isOnline: true,
  isSyncing: false,
  pendingCount: 0,
  lastSyncedAt: null,
  syncNow: async () => {},
  failedItems: [],
});

export function ConnectivityProvider({ children }: { children: ReactNode }) {
  const [isOnline, setIsOnline] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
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
      // Ignore idb errors in SSR
    }
  }, []);

  const syncNow = useCallback(async () => {
    if (!navigator.onLine || isSyncing) return;
    setIsSyncing(true);
    const supabase = createClient();

    try {
      const pending = await getPendingSubmissions();
      for (const item of pending) {
        await markItemStatus(item.idempotency_key, 'SYNCING');

        try {
          // Process item by type to corresponding Supabase table
          let table = '';
          switch (item.type) {
            case 'CHECK_IN': table = 'check_ins'; break;
            case 'REPORT': table = 'reports'; break;
            case 'INCIDENT': table = 'incidents'; break;
            case 'EMERGENCY': table = 'emergencies'; break;
            case 'RESULT': table = 'results'; break;
            case 'MESSAGE': table = 'messages'; break;
            case 'EVIDENCE': table = 'evidence'; break;
          }

          if (table) {
            const { error } = await supabase.from(table).upsert({
              ...item.payload,
              idempotency_key: item.idempotency_key,
              sync_status: 'SYNCED',
            }, { onConflict: 'idempotency_key' });

            if (error) {
              await markItemStatus(item.idempotency_key, 'FAILED', error.message);
            } else {
              await removeQueueItem(item.idempotency_key);
            }
          }
        } catch (itemErr: any) {
          await markItemStatus(item.idempotency_key, 'FAILED', itemErr?.message || 'Network sync error');
        }
      }

      setLastSyncedAt(new Date().toISOString());
    } catch (err) {
      console.error('Offline sync batch error:', err);
    } finally {
      setIsSyncing(false);
      await refreshQueueStats();
    }
  }, [isSyncing, refreshQueueStats]);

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
    <ConnectivityContext.Provider value={{ isOnline, isSyncing, pendingCount, lastSyncedAt, syncNow, failedItems }}>
      {/* Realtime Connectivity Banner */}
      {!isOnline && (
        <div className="connectivity-banner connectivity-offline" role="alert">
          Offline Mode — Submissions are saved locally and will automatically sync when connection returns. ({pendingCount} queued)
        </div>
      )}
      {isOnline && isSyncing && (
        <div className="connectivity-banner connectivity-syncing" role="status">
          Syncing pending reports with server...
        </div>
      )}
      {children}
    </ConnectivityContext.Provider>
  );
}

export function useConnectivity() {
  return useContext(ConnectivityContext);
}
