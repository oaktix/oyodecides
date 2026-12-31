import { NextRequest, NextResponse } from 'next/server';
import { ContractError, eventFor, lookupKey, puCode, readSubmission, type SyncRow } from '@/lib/partner/contract';
import { electionNow, getElectionModes } from '@/lib/server/election-modes';
import { hasPartnerKey, logTransmission } from '@/lib/server/partner-sync';
import { receiveSubmission } from '@/lib/server/partner-submissions';
import { NO_STORE } from '@/lib/server/session';
import { supabaseAdmin } from '@/lib/server/settings-store';
import { imageType } from '@/lib/server/whatsapp-photos';
import type { Result } from '@/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const PAGE = 100;

const reply = (body: object, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });

/** A result or correction from the partner's inputters: multipart parts `data` and, when there is one, `ec8a`. */
export async function POST(req: NextRequest) {
  if (!hasPartnerKey(req)) return reply({ error: 'Missing or wrong x-api-key.' }, 401);
  let reference = 'unknown';
  try {
    const form = await req.formData().catch(() => {
      throw new ContractError('Send multipart/form-data with a "data" part and, if you have the form, an "ec8a" part.', 400);
    });
    let data: unknown;
    try {
      data = JSON.parse(String(form.get('data') ?? ''));
    } catch {
      throw new ContractError('The "data" part must be valid JSON.', 400);
    }
    const id = (data as { submission_id?: unknown } | null)?.submission_id;
    if (typeof id === 'string') reference = id.slice(0, 100);
    const submission = readSubmission(data, await getElectionModes(), electionNow());

    // The form may not be available yet. It can follow later with the same figures.
    const file = form.get('ec8a');
    let photo: { bytes: Buffer; type: string } | null = null;
    if (file !== null) {
      if (!(file instanceof File) || file.size === 0) {
        throw new ContractError('The "ec8a" part is not a file or is empty. Leave it out if you do not have the form.', 422);
      }
      if (file.size > MAX_PHOTO_BYTES) throw new ContractError('The Form EC8A photo must be 4 MB or less.', 413);
      const bytes = Buffer.from(await file.arrayBuffer());
      const type = imageType(bytes);
      if (!type || type === 'image/heic') throw new ContractError('The Form EC8A must be a JPEG, PNG or WebP photo.', 422);
      photo = { bytes, type };
    }

    const { outcome, version } = await receiveSubmission(submission, photo);
    await logTransmission('IN', reference, { version, status: 200, detail: outcome });
    return reply({
      submission_id: submission.submission_id,
      outcome,
      election_id: submission.election_id,
      pu_code: puCode(submission.pu),
      version,
    });
  } catch (err) {
    const known = err instanceof ContractError;
    if (!known) console.error('[api/partner/v1/results] POST error:', err);
    const status = known ? err.status : 500;
    const message = known ? err.message : 'The result could not be saved. Retry with the same submission_id.';
    await logTransmission('IN', reference, { status, detail: message }).catch(() => {});
    return reply({ error: message }, status);
  }
}

/** Every result changed after `since`, oldest change first, for catching up after an outage. */
export async function GET(req: NextRequest) {
  if (!hasPartnerKey(req)) return reply({ error: 'Missing or wrong x-api-key.' }, 401);
  try {
    const since = Number(req.nextUrl.searchParams.get('since') ?? 0);
    if (!Number.isSafeInteger(since) || since < 0) return reply({ error: 'since must be the next_since of an earlier reply.' }, 400);
    const { data, error } = await supabaseAdmin
      .from('partner_sync').select('key, version, change_id, changed_at').gt('change_id', since).order('change_id').limit(PAGE);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as SyncRow[];
    const modes = await getElectionModes();
    const stored = await supabaseAdmin.from('system_settings').select('key, value').in('key', rows.map((r) => lookupKey(r, modes)));
    if (stored.error) throw new Error(stored.error.message);
    const results = new Map((stored.data ?? []).map((r) => [r.key as string, r.value as Result]));
    return reply({
      results: rows.map((row) => eventFor(row, modes, results.get(lookupKey(row, modes)) ?? null)).filter((e) => e !== null),
      next_since: rows.at(-1)?.change_id ?? since,
      more: rows.length === PAGE,
    });
  } catch (err) {
    console.error('[api/partner/v1/results] GET error:', err);
    return reply({ error: 'Results are temporarily unavailable.' }, 500);
  }
}
