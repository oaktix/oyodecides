import { isCloudinaryConfigured, uploadToCloudinary } from './cloudinary';
import { listSettings, setSetting } from './settings-store';

// Photos sent to the WhatsApp number. A photo counts only once it has been opened, checked
// and copied to permanent storage, because the links WhatsApp provides expire.

const LOG_PREFIX = 'photo-log:';
const MAX_BYTES = 20 * 1024 * 1024;

export interface WhatsAppMedia {
  url: string | null;
  /** Numa storage path, exchanged for a signed link */
  path: string | null;
  /** Type information from the message, in lower case */
  hint: string;
  /** Names of the fields received, for finding delivery problems. No values. */
  fields: string[];
}

export type PhotoProblem = 'NOT_A_PHOTO' | 'ENCRYPTED' | 'NO_FILE' | 'UNREADABLE' | 'SAVE_FAILED';
export type PhotoOutcome = { url: string } | { problem: PhotoProblem };

export interface PhotoLogEntry {
  at: string;
  outcome: 'SAVED' | PhotoProblem;
  detail: string;
  fields: string[];
}

type Fields = Record<string, unknown>;
const asFields = (v: unknown): Fields => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Fields) : {});

/** The attachment in a Numa message, or null for a plain text message. */
export function readMedia(data: Fields, text: string): WhatsAppMedia | null {
  const content = asFields(data.content);
  const nested = [asFields(data.media), asFields(content.media)];
  const pick = (sources: Fields[], ...names: string[]) => {
    for (const source of sources) {
      for (const name of names) if (typeof source[name] === 'string' && source[name]) return source[name] as string;
    }
    return null;
  };
  const top = [data, content];
  const url = pick([...top, ...nested], 'media_url', 'mediaUrl') ?? pick(nested, 'url', 'signed_url');
  const path = pick([...top, ...nested], 'media_path', 'mediaPath', 'storage_path') ?? pick(nested, 'path');
  const hint = [
    pick([...top, ...nested], 'message_type', 'media_type', 'type'),
    pick([...top, ...nested], 'mimetype', 'mime_type', 'mimeType'),
    /^\[([^\]]{1,40})\]$/.exec(text)?.[1], // Numa's stand-in text, e.g. "[Voice note]"
  ].filter(Boolean).join(' ').toLowerCase();

  if (!url && !path && !/image|photo|picture|audio|voice|video|sticker|document/.test(hint)) return null;
  const fields = [
    ...Object.keys(data),
    ...Object.keys(content).map((k) => `content.${k}`),
    ...Object.keys(nested[0]).map((k) => `media.${k}`),
    ...Object.keys(nested[1]).map((k) => `content.media.${k}`),
  ];
  return { url, path, hint, fields };
}

export function imageType(b: Buffer): string | null {
  if (b.subarray(0, 3).toString('hex') === 'ffd8ff') return 'image/jpeg';
  if (b.subarray(0, 4).toString('hex') === '89504e47') return 'image/png';
  if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  if (b.subarray(4, 8).toString() === 'ftyp' && /^(heic|heix|hevc|mif1|msf1)/.test(b.subarray(8, 12).toString())) return 'image/heic';
  return null;
}

async function signedUrl(path: string): Promise<string | null> {
  const base = (process.env.NUMA_BASE_URL || 'https://numaconnect.vercel.app').replace(/\/+$/, '');
  const res = await fetch(`${base}/api/v1/media?path=${encodeURIComponent(path)}`, {
    headers: { Authorization: `Bearer ${process.env.NUMA_API_KEY}` },
    signal: AbortSignal.timeout(10_000),
  });
  const json = await res.json().catch(() => ({}));
  return res.ok ? json.media_url ?? json.signed_url ?? json.url ?? null : null;
}

export async function storeWhatsAppPhoto(
  media: WhatsAppMedia,
  folder: string,
  { logSuccess }: { logSuccess: boolean },
): Promise<PhotoOutcome> {
  const finish = async (outcome: PhotoOutcome, detail: string): Promise<PhotoOutcome> => {
    if ('problem' in outcome || logSuccess) {
      const at = new Date().toISOString();
      const entry: PhotoLogEntry = { at, outcome: 'problem' in outcome ? outcome.problem : 'SAVED', detail, fields: media.fields };
      await setSetting(`${LOG_PREFIX}${at}:${Math.random().toString(36).slice(2, 7)}`, entry).catch(() => {});
    }
    return outcome;
  };

  if (/audio|voice|video|sticker/.test(media.hint)) return finish({ problem: 'NOT_A_PHOTO' }, media.hint);

  let bytes: Buffer;
  let host = '';
  try {
    const url = (media.path && (await signedUrl(media.path))) || media.url;
    if (!url) return finish({ problem: 'NO_FILE' }, media.hint);
    host = url.startsWith('data:') ? 'inline' : new URL(url).host;
    const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return finish({ problem: 'UNREADABLE' }, `${host} answered ${res.status}`);
    bytes = Buffer.from(await res.arrayBuffer());
  } catch (err) {
    return finish({ problem: 'UNREADABLE' }, `${host} ${err instanceof Error ? err.message : 'download failed'}`);
  }

  const type = bytes.length <= MAX_BYTES ? imageType(bytes) : null;
  if (!type) {
    const encrypted = host.endsWith('whatsapp.net');
    return finish(
      { problem: encrypted ? 'ENCRYPTED' : 'UNREADABLE' },
      `${host}, ${bytes.length} bytes, starts ${bytes.subarray(0, 4).toString('hex')}`,
    );
  }

  try {
    const dataUri = `data:${type};base64,${bytes.toString('base64')}`;
    const url = isCloudinaryConfigured() ? (await uploadToCloudinary(dataUri, folder)).url : dataUri;
    return finish({ url }, `${host}, ${type}, ${bytes.length} bytes`);
  } catch (err) {
    return finish({ problem: 'SAVE_FAILED' }, err instanceof Error ? err.message : 'upload failed');
  }
}

export async function recentPhotoLog(): Promise<PhotoLogEntry[]> {
  return (await listSettings<PhotoLogEntry>(LOG_PREFIX)).slice(-10).reverse().map((row) => row.value);
}
