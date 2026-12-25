import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isCloudinaryConfigured } from '@/lib/server/cloudinary';
import { getElectionModes } from '@/lib/server/election-modes';
import { actorFrom, cleanPhoto, cleanStamp, logEvidence, photoSubject, readEvidence } from '@/lib/server/evidence';
import { MAX_ORIGINAL_BYTES, PART_BYTES, readOriginal, signOriginal } from '@/lib/server/original-photos';
import { NO_STORE, denied, getSession, hasRole } from '@/lib/server/session';

export const maxDuration = 60;

const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

/**
 * Stores an agent's original photo in two steps. `sign` lets the phone upload the file straight
 * to private storage. `confirm` reads it back, checks its fingerprint and logs it.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req, await getElectionModes());
    if (!hasRole(session, 'FIELD_AGENT')) return denied(session);
    if (!isCloudinaryConfigured()) return reply({ error: 'Photo storage is not set up.' }, 503);

    const body = await req.json();
    const photo = cleanPhoto(body.photo);
    if (!photo || photo.bytes > MAX_ORIGINAL_BYTES) return reply({ error: 'This photo cannot be stored.' }, 422);

    const subject = photoSubject(photo.sha256);
    if ((await readEvidence([subject])).some((row) => row.event === 'ORIGINAL_PHOTO_STORED')) return reply({ stored: true });

    if (body.action === 'sign') {
      return reply({ stored: false, part_bytes: PART_BYTES, uploads: signOriginal(photo.sha256, photo.bytes) });
    }
    if (body.action !== 'confirm') return reply({ error: 'Invalid action' }, 400);

    const file = await readOriginal(photo.sha256, photo.bytes);
    if (!file) return reply({ error: 'The photo has not arrived yet.' }, 409);
    const sha256 = crypto.createHash('sha256').update(file).digest('hex');
    if (sha256 !== photo.sha256) return reply({ error: 'The stored photo does not match its fingerprint.' }, 422);

    const logged = await logEvidence('ORIGINAL_PHOTO_STORED', subject, actorFrom(session.account, req), {
      ...photo,
      upload: cleanStamp(body.upload),
      polling_unit_id: session.account.assigned_polling_unit_id ?? null,
      fingerprint_verified: true,
      has_exif: file.subarray(0, 256 * 1024).includes('Exif\0\0'),
    });
    // Without a log entry the phone keeps its copy and tries again
    return logged ? reply({ stored: true }) : reply({ error: 'The photo could not be logged.' }, 500);
  } catch (err) {
    console.error('[api/evidence/photo] error:', err);
    return reply({ error: 'The original photo could not be stored.' }, 500);
  }
}
