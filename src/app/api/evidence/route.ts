import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import type { PhotoEvidence } from '@/lib/evidence/types';
import type { Result } from '@/types';
import { coversLga, puById } from '@/lib/server/accounts';
import { getElectionModes } from '@/lib/server/election-modes';
import { actorFrom, logEvidence, photoSubject, readEvidence, type EvidenceRow } from '@/lib/server/evidence';
import { readOriginal } from '@/lib/server/original-photos';
import { findResultById, resultSubject } from '@/lib/server/results-repo';
import { NO_STORE, denied, getSession, hasRole } from '@/lib/server/session';
import { zip } from '@/lib/server/zip';

export const maxDuration = 60;

const resultIn = (row: EvidenceRow) => row.payload.result as Result | undefined;

/** Every original photo named in any version of this result, and its storage record. */
async function photosOf(result: Result, history: EvidenceRow[]) {
  const photos = new Map<string, PhotoEvidence>();
  for (const version of [...history.map(resultIn), result]) {
    for (const photo of version?.evidence?.photos ?? []) photos.set(photo.sha256, photo);
  }
  const stored = await readEvidence([...photos.keys()].map(photoSubject));
  return [...photos.values()].map((photo) => ({
    photo,
    record: stored.find((row) => row.subject === photoSubject(photo.sha256)) ?? null,
  }));
}

/**
 * Evidence for one result, for the staff responsible for its LGA.
 * `?result_id=` gives a summary, `&photo=<sha256>` one original, `&download=1` the full pack.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req, await getElectionModes());
    if (!hasRole(session, 'REVIEWER', 'SUPERVISOR', 'SUPER_ADMIN', 'OWNER')) return denied(session);

    const query = req.nextUrl.searchParams;
    const result = await findResultById(query.get('result_id') ?? '');
    if (!result) return NextResponse.json({ error: 'Result not found.' }, { status: 404, headers: NO_STORE });
    const pu = puById.get(result.polling_unit_id);
    if (!coversLga(session.account, pu?.lga_id)) return denied(session);

    const subject = resultSubject(result);
    const history = await readEvidence([subject]);
    const photos = await photosOf(result, history);

    const wanted = query.get('photo');
    if (wanted) {
      const found = photos.find((p) => p.photo.sha256 === wanted && p.record);
      const file = found && (await readOriginal(wanted, found.photo.bytes));
      if (!file) return NextResponse.json({ error: 'This original is not stored.' }, { status: 404, headers: NO_STORE });
      return new Response(streamOf([file]), { headers: { ...NO_STORE, 'Content-Type': imageType(found.photo.mime) } });
    }

    if (query.get('download') !== '1') {
      return NextResponse.json(
        {
          evidence: result.evidence ?? null,
          photos: photos.map(({ photo, record }) => ({
            ...photo,
            stored_at: record?.recorded_at ?? null,
            has_exif: record?.payload.has_exif ?? null,
          })),
          history: history.map((row) => ({
            recorded_at: row.recorded_at,
            event: row.event,
            by: row.actor?.name ?? null,
            revision: resultIn(row)?.revision_number ?? null,
            status: resultIn(row)?.status ?? null,
          })),
        },
        { headers: NO_STORE },
      );
    }

    await logEvidence('EVIDENCE_EXPORTED', subject, actorFrom(session.account, req), { result_id: result.id });
    const name = `evidence-${(pu?.delimitation_code || pu?.code || result.polling_unit_id).replace(/[^\w-]+/g, '-')}.zip`;
    return new Response(streamOf(zip(packFiles(result, history, photos))), {
      headers: { ...NO_STORE, 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${name}"` },
    });
  } catch (err) {
    console.error('[api/evidence] error:', err);
    return NextResponse.json({ error: 'The evidence could not be loaded.' }, { status: 500, headers: NO_STORE });
  }
}

const imageType = (mime: string) =>
  ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'].includes(mime) ? mime : 'application/octet-stream';

/** Streamed because a response sent in one piece has a small size limit on Vercel. */
function streamOf(chunks: Iterable<Buffer> | AsyncIterable<Buffer>): ReadableStream<Uint8Array> {
  const source = (async function* () {
    yield* chunks;
  })();
  return new ReadableStream({
    async pull(controller) {
      const { value, done } = await source.next();
      if (done) controller.close();
      else controller.enqueue(new Uint8Array(value));
    },
  });
}

async function* packFiles(result: Result, history: EvidenceRow[], photos: Awaited<ReturnType<typeof photosOf>>) {
  const sums: string[] = [];
  const missing: string[] = [];
  const file = (name: string, data: Buffer) => {
    sums.push(`${crypto.createHash('sha256').update(data).digest('hex')}  ${name}`);
    return { name, data };
  };
  const json = (value: unknown) => Buffer.from(JSON.stringify(value, null, 2));

  yield file('result.json', json({ ...result, polling_unit: puById.get(result.polling_unit_id) && describeUnit(result) }));
  yield file('history.json', json(history));
  yield file('photo-records.json', json(photos));
  for (const { photo, record } of photos) {
    const data = record && (await readOriginal(photo.sha256, photo.bytes).catch(() => null));
    if (!data) {
      missing.push(`${photo.kind} ${photo.sha256}`);
      continue;
    }
    const extension = /^image\/(jpeg|png|webp|heic|heif)$/.exec(photo.mime)?.[1].replace('jpeg', 'jpg') ?? 'bin';
    yield file(`originals/${photo.kind}-${photo.sha256.slice(0, 12)}.${extension}`, data);
  }
  yield file('README.txt', Buffer.from(readme(result, missing)));
  yield { name: 'SHA256SUMS.txt', data: Buffer.from(`${sums.join('\n')}\n`) };
}

/** Leaves out the unit's coordinates: ours are estimates, not INEC data. */
function describeUnit(result: Result) {
  const { id, name, code, delimitation_code, ward_id, lga_id } = puById.get(result.polling_unit_id)!;
  return { id, name, code, delimitation_code, ward_id, lga_id };
}

const readme = (result: Result, missing: string[]) => `OYO DECIDES - EVIDENCE PACK
Result ${result.id}${result.is_training ? ' (TRAINING, NOT A REAL RESULT)' : ''}
Created ${new Date().toISOString()} (UTC)

result.json         The result as it stands now.
history.json        Every recorded submission, correction, review and export, oldest first.
photo-records.json  Details of each photo: fingerprint, capture location, storage record.
originals/          Photos exactly as received from the phone, including any EXIF data.
SHA256SUMS.txt      Fingerprint of every file in this pack.

LOCATION STAMPS
evidence.submission  Where and when the agent pressed submit. Works without internet.
evidence.upload      Where and when the phone sent the result to the server.
Each photo also has a "captured" stamp.
status OK means a fix from that moment. LAST_KNOWN means an earlier fix; see fix_at.
Any other status means there is no location, and gives the reason.
clock_offset_ms is the server clock minus the phone clock, when last measured.

LIMITS
Locations and phone times are reported by the agent's phone. They can be inaccurate or faked.
Server times (recorded_at, server_received_at) are set by the server.
A photo with method VIDEO_FRAME was taken inside the web page and has no EXIF data.
Photos sent through WhatsApp or added by staff are not in originals/, and WhatsApp removes
their metadata. Their addresses are in result.json.
${missing.length ? `\nORIGINALS NOT INCLUDED (not received, or could not be read)\n${missing.join('\n')}\n` : ''}`;
