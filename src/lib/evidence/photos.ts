import { openDB, type IDBPDatabase } from 'idb';
import { takeStamp } from './geo';
import type { GeoStamp, PhotoEvidence, PhotoKind } from './types';

// Original photos wait here, on the phone, until the server confirms it has an exact copy.

const STORE = 'originals';
const MAX_BYTES = 45 * 1024 * 1024;

interface WaitingPhoto {
  sha256: string;
  photo: PhotoEvidence;
  /** Kept as bytes because some iPhones lose stored Blobs */
  data: ArrayBuffer;
}

let dbPromise: Promise<IDBPDatabase> | null = null;
const openStore = () =>
  (dbPromise ??= openDB('oyo_original_photos_v1', 1, {
    upgrade: (db) => void db.createObjectStore(STORE, { keyPath: 'sha256' }),
  }));

/**
 * Fingerprints a photo and keeps the untouched file for upload. Returns null if the phone cannot
 * do that; the agent can still submit, and the result then simply has no original attached.
 */
export async function keepOriginal(
  file: Blob,
  details: { kind: PhotoKind; method: PhotoEvidence['method']; captured: GeoStamp; camera?: string | null },
): Promise<PhotoEvidence | null> {
  try {
    if (file.size === 0 || file.size > MAX_BYTES) return null;
    const data = await file.arrayBuffer();
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
    const sha256 = [...digest].map((b) => b.toString(16).padStart(2, '0')).join('');
    const photo: PhotoEvidence = {
      kind: details.kind,
      sha256,
      bytes: data.byteLength,
      mime: file.type || 'application/octet-stream',
      method: details.method,
      camera: details.camera ?? null,
      file_name: file instanceof File ? file.name : null,
      file_modified_at: file instanceof File ? new Date(file.lastModified).toISOString() : null,
      captured: details.captured,
    };
    await (await openStore()).put(STORE, { sha256, photo, data } satisfies WaitingPhoto);
    // Ask the browser not to clear this data when the phone runs low on space
    navigator.storage?.persist?.().catch(() => {});
    return photo;
  } catch (err) {
    console.warn('Original photo could not be kept:', err);
    return null;
  }
}

export async function countWaitingOriginals(): Promise<number> {
  try {
    return await (await openStore()).count(STORE);
  } catch {
    return 0;
  }
}

async function ask(body: object) {
  const res = await fetch('/api/evidence/photo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Server answered ${res.status}`);
  return json;
}

async function send({ photo, data }: WaitingPhoto): Promise<void> {
  const permission = await ask({ action: 'sign', photo });
  if (permission.stored) return;
  const upload = await takeStamp(8000);
  for (const [i, part] of (permission.uploads as Array<{ url: string; fields: Record<string, string> }>).entries()) {
    const form = new FormData();
    for (const [name, value] of Object.entries(part.fields)) form.append(name, value);
    const start = i * permission.part_bytes;
    form.append('file', new Blob([data.slice(start, start + permission.part_bytes)]), `${photo.sha256}.${i}`);
    const res = await fetch(part.url, { method: 'POST', body: form });
    if (!res.ok) throw new Error(`Photo storage answered ${res.status}`);
  }
  await ask({ action: 'confirm', photo, upload });
}

let sending: Promise<void> | null = null;

/** Uploads waiting originals. Each leaves the phone only once the server has checked its copy. */
export function sendOriginals(): Promise<void> {
  sending ??= (async () => {
    try {
      const db = await openStore();
      for (const key of await db.getAllKeys(STORE)) {
        const item: WaitingPhoto | undefined = await db.get(STORE, key);
        if (!item) continue;
        try {
          await send(item);
          await db.delete(STORE, key);
        } catch (err) {
          console.warn('Original photo not sent yet:', err);
        }
      }
    } catch (err) {
      console.warn('Original photos are not available:', err);
    } finally {
      sending = null;
    }
  })();
  return sending;
}
