import { imageType } from '@/lib/server/whatsapp-photos';
import type { Result } from '@/types';
import { puById } from '@/lib/server/accounts';
import { unitFileName, when, type ReportScope } from './data';

const AT_ONCE = 8;
/** Leaves time to finish the file before the server's 60 second limit */
const STOP_AFTER_MS = 45_000;

/** Photo addresses come from phones, so only our own photo store is ever opened. */
const isOurs = (url: string) =>
  url.startsWith('data:image/') || url.startsWith(`https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload/`);

/** A smaller JPEG, for placing in a PDF. Works for HEIC and WebP photos too. */
const thumbnail = (url: string) => url.replace('/image/upload/', '/image/upload/c_limit,w_700,h_700,q_75,f_jpg/');

export async function fetchPhoto(url: string | null | undefined, small = false): Promise<Buffer | null> {
  if (!url || !isOurs(url)) return null;
  try {
    const res = await fetch(small ? thumbnail(url) : url, { signal: AbortSignal.timeout(15_000) });
    return res.ok ? Buffer.from(await res.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

/** Prepares each item, a few at a time and in order. Items not reached in time come back as null. */
export async function* inBatches<T, R>(items: T[], prepare: (item: T) => Promise<R>): AsyncGenerator<{ item: T; ready: R | null }> {
  const started = Date.now();
  for (let i = 0; i < items.length; i += AT_ONCE) {
    const batch = items.slice(i, i + AT_ONCE);
    const late = Date.now() - started > STOP_AFTER_MS;
    const ready = late ? batch.map(() => null) : await Promise.all(batch.map(prepare));
    for (const [k, item] of batch.entries()) yield { item, ready: ready[k] };
  }
}

/** Form EC8A photos named by election, LGA, ward and polling unit, with a list of any missing. */
export async function* ec8aFiles(scope: ReportScope, results: Result[]): AsyncGenerator<{ name: string; data: Buffer }> {
  const missing: string[] = [];
  let included = 0;
  for await (const { item: r, ready: data } of inBatches(results, (result) => fetchPhoto(result.result_sheet_url))) {
    const name = unitFileName(scope, puById.get(r.polling_unit_id)!);
    if (!data) {
      missing.push(`${name}: ${r.result_sheet_url ? `could not be downloaded, open it at ${r.result_sheet_url.slice(0, 300)}` : 'no Form EC8A photo was sent'}`);
      continue;
    }
    const extension = (imageType(data) ?? 'image/jpeg').replace('image/', '').replace('jpeg', 'jpg');
    included++;
    yield { name: `${name}.${extension}`, data };
  }
  const list = [
    scope.training ? 'TRAINING DATA - THESE ARE NOT REAL RESULTS\n' : '',
    `Form EC8A photos: ${scope.election.name}`,
    scope.area,
    `Made ${when(Date.now())} WAT`,
    `Photos included: ${included}`,
    `Results without a photo in this file: ${missing.length}`,
    '',
    ...missing,
  ];
  yield { name: 'README.txt', data: Buffer.from(list.join('\r\n')) };
}
