import { cloudinaryUrl, signParams } from './cloudinary';

// Original photos, exactly as the phone's camera made them. They are stored in Cloudinary as
// private raw files, which Cloudinary never re-encodes, and can only be opened through this
// server. The plan limits a file to 10 MB, so larger ones are stored in parts.

export const PART_BYTES = 9 * 1024 * 1024;
export const MAX_ORIGINAL_BYTES = 45 * 1024 * 1024;

const partCount = (bytes: number) => Math.ceil(bytes / PART_BYTES);
const partId = (sha256: string, part: number) => `oyo_evidence/${sha256}.${part}`;
const timestamp = () => String(Math.round(Date.now() / 1000));

export interface SignedUpload {
  url: string;
  fields: Record<string, string>;
}

/** Permission for a phone to upload each part of one photo straight to Cloudinary. */
export function signOriginal(sha256: string, bytes: number): SignedUpload[] {
  return Array.from({ length: partCount(bytes) }, (_, i) => ({
    url: cloudinaryUrl('raw/upload'),
    // overwrite=false: a stored original can never be replaced
    fields: signParams({ overwrite: 'false', public_id: partId(sha256, i), timestamp: timestamp(), type: 'authenticated' }),
  }));
}

/** The original's bytes, or null if any part is missing. */
export async function readOriginal(sha256: string, bytes: number): Promise<Buffer | null> {
  const parts = await Promise.all(
    Array.from({ length: partCount(bytes) }, async (_, i) => {
      const query = new URLSearchParams(
        signParams({ public_id: partId(sha256, i), timestamp: timestamp(), type: 'authenticated' }),
      );
      const res = await fetch(`${cloudinaryUrl('raw/download')}?${query}`, { cache: 'no-store', signal: AbortSignal.timeout(40_000) });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Cloudinary answered ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    }),
  );
  return parts.every((p) => p !== null) ? Buffer.concat(parts) : null;
}
