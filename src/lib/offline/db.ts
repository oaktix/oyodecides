import { openDB, DBSchema, IDBPDatabase } from 'idb';

export interface QueuedItem {
  id: string;
  idempotency_key: string;
  type: 'CHECK_IN' | 'REPORT' | 'INCIDENT' | 'EMERGENCY' | 'RESULT' | 'MESSAGE' | 'EVIDENCE';
  endpoint: string;
  payload: Record<string, any>;
  created_at: string;
  retry_count: number;
  status: 'PENDING' | 'SYNCING' | 'FAILED';
  error_message?: string;
  /** The server answered and said no, so sending it again unchanged will not help */
  refused?: boolean;
  media_blob?: Blob | null;
  media_field_name?: string;
}

export interface OfflineDraft {
  id: string; // e.g. 'draft_report_pre_election' or 'draft_result_pu_1'
  type: string;
  data: Record<string, any>;
  updated_at: string;
}

interface OfflineDB extends DBSchema {
  sync_queue: {
    key: string;
    value: QueuedItem;
    indexes: { 'by-status': string; 'by-created': string };
  };
  drafts: {
    key: string;
    value: OfflineDraft;
  };
  cached_assignments: {
    key: string;
    value: any;
  };
}

const DB_NAME = 'oyo_election_monitor_offline_v1';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<OfflineDB>> | null = null;

export function getOfflineDB() {
  if (typeof window === 'undefined') return null;
  if (!dbPromise) {
    dbPromise = openDB<OfflineDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('sync_queue')) {
          const syncStore = db.createObjectStore('sync_queue', { keyPath: 'idempotency_key' });
          syncStore.createIndex('by-status', 'status');
          syncStore.createIndex('by-created', 'created_at');
        }
        if (!db.objectStoreNames.contains('drafts')) {
          db.createObjectStore('drafts', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('cached_assignments')) {
          db.createObjectStore('cached_assignments', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

// === Sync Queue Operations ===

export async function enqueueSubmission(item: Omit<QueuedItem, 'status' | 'retry_count'>): Promise<void> {
  const db = await getOfflineDB();
  if (!db) return;
  const queuedItem: QueuedItem = {
    ...item,
    status: 'PENDING',
    retry_count: 0,
  };
  await db.put('sync_queue', queuedItem);
}

export async function getPendingSubmissions(): Promise<QueuedItem[]> {
  const db = await getOfflineDB();
  if (!db) return [];
  const all = await db.getAll('sync_queue');
  return all.filter(item => item.status === 'PENDING' || item.status === 'FAILED');
}

export async function getQueueCount(): Promise<number> {
  const db = await getOfflineDB();
  if (!db) return 0;
  const pending = await getPendingSubmissions();
  return pending.length;
}

export async function markItemStatus(idempotency_key: string, status: 'PENDING' | 'SYNCING' | 'FAILED', error_message?: string, refused = false) {
  const db = await getOfflineDB();
  if (!db) return;
  const item = await db.get('sync_queue', idempotency_key);
  if (item) {
    item.status = status;
    item.refused = refused;
    if (error_message) item.error_message = error_message;
    if (status === 'FAILED') item.retry_count += 1;
    await db.put('sync_queue', item);
  }
}

export async function removeQueueItem(idempotency_key: string): Promise<void> {
  const db = await getOfflineDB();
  if (!db) return;
  await db.delete('sync_queue', idempotency_key);
}

export async function clearAllQueue(): Promise<void> {
  const db = await getOfflineDB();
  if (!db) return;
  await db.clear('sync_queue');
}

// === Local Drafts Operations ===

export async function saveDraft(id: string, type: string, data: Record<string, any>): Promise<void> {
  const db = await getOfflineDB();
  if (!db) return;
  await db.put('drafts', {
    id,
    type,
    data,
    updated_at: new Date().toISOString(),
  });
}

export async function getDraft(id: string): Promise<OfflineDraft | undefined> {
  const db = await getOfflineDB();
  if (!db) return undefined;
  return await db.get('drafts', id);
}

export async function removeDraft(id: string): Promise<void> {
  const db = await getOfflineDB();
  if (!db) return;
  await db.delete('drafts', id);
}

// === Cached Agent Assignment & Geometry ===

export async function setCachedData(key: string, value: any): Promise<void> {
  const db = await getOfflineDB();
  if (!db) return;
  await db.put('cached_assignments', { key, value, cached_at: new Date().toISOString() });
}

export async function getCachedData(key: string): Promise<any | null> {
  const db = await getOfflineDB();
  if (!db) return null;
  const record = await db.get('cached_assignments', key);
  return record ? record.value : null;
}
