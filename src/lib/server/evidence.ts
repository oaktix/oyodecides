import crypto from 'crypto';
import type { NextRequest } from 'next/server';
import type { DemoAccount } from '@/data/oyo-data';
import type { GeoStamp, GeoStatus, PhotoEvidence, PhotoKind, ResultEvidence } from '@/lib/evidence/types';
import type { Result } from '@/types';
import { insertSetting, listSettings, supabaseAdmin } from './settings-store';

// The evidence log: what happened to each result, in order, never changed afterwards. Rows go
// to `evidence_log` (supabase/evidence_log.sql). If that table is missing or refuses a row, the
// row is kept in `system_settings` under `evidence:` instead, so nothing is lost.

export type EvidenceEvent =
  | 'RESULT_SUBMITTED'
  | 'RESULT_CORRECTED'
  | 'RESULT_REFUSED_DUPLICATE'
  | 'RESULT_REVIEWED'
  | 'RESULT_OVERRIDDEN'
  | 'RESULT_DELETED'
  | 'ORIGINAL_PHOTO_STORED'
  | 'EVIDENCE_EXPORTED'
  | 'REPORT_EXPORTED';

export interface EvidenceActor {
  id?: string;
  name?: string;
  role?: string;
  phone?: string;
  ip?: string | null;
  user_agent?: string | null;
}

export interface EvidenceRow {
  id?: number;
  recorded_at: string;
  event: EvidenceEvent;
  subject: string;
  actor: EvidenceActor | null;
  payload: Record<string, unknown>;
  prev_hash?: string;
  hash?: string;
}

const TABLE = 'evidence_log';
const FALLBACK = 'evidence:';

export const photoSubject = (sha256: string) => `photo:${sha256}`;

export function actorFrom(account: DemoAccount, req: NextRequest): EvidenceActor {
  return {
    id: account.id,
    name: account.name,
    role: account.role,
    phone: account.phone,
    ip: req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? null,
    user_agent: req.headers.get('user-agent'),
  };
}

/** Never throws: a logging problem must not stop a result from being accepted. */
export async function logEvidence(
  event: EvidenceEvent,
  subject: string,
  actor: EvidenceActor | null,
  payload: object,
): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin.from(TABLE).insert({ event, subject, actor, payload });
    if (!error) return true;
    const recorded_at = new Date().toISOString();
    return await insertSetting(`${FALLBACK}${subject}:${recorded_at}:${crypto.randomUUID()}`, {
      recorded_at, event, subject, actor, payload,
    });
  } catch (err) {
    console.error(`[evidence] ${event} for ${subject} was not logged:`, err);
    return false;
  }
}

/** Everything logged about these subjects, oldest first. */
export async function readEvidence(subjects: string[]): Promise<EvidenceRow[]> {
  if (subjects.length === 0) return [];
  const [table, ...kept] = await Promise.all([
    supabaseAdmin.from(TABLE).select('*').in('subject', subjects).order('id').limit(1000),
    ...subjects.map((s) => listSettings<EvidenceRow>(`${FALLBACK}${s}:`)),
  ]);
  return [...((table.data ?? []) as EvidenceRow[]), ...kept.flat().map((row) => row.value)].sort(
    (a, b) => Date.parse(a.recorded_at) - Date.parse(b.recorded_at),
  );
}

// ─── Reading in bulk, for reports ────────────────────────────────────────────

/** One event about a result, with only the parts a report needs. */
export interface ResultLogRow {
  id?: number;
  recorded_at: string;
  event: EvidenceEvent;
  subject: string;
  actor: EvidenceActor | null;
  hash?: string;
  result_id: string | null;
  revision: string | null;
  status: string | null;
  source: string | null;
  accredited: string | null;
  total: string | null;
  submission: GeoStamp | null;
  upload: GeoStamp | null;
  photos: PhotoEvidence[] | null;
  changes: Record<string, unknown> | null;
}

const LOG_COLUMNS =
  'id,recorded_at,event,subject,actor,hash,result_id:payload->result->>id,revision:payload->result->>revision_number,' +
  'status:payload->result->>status,source:payload->result->>source,accredited:payload->result->>accredited_voters,' +
  'total:payload->result->>total_votes_cast,submission:payload->result->evidence->submission,' +
  'upload:payload->result->evidence->upload,photos:payload->result->evidence->photos,changes:payload->changes';

function toLogRow(row: EvidenceRow): ResultLogRow {
  const r = (row.payload.result ?? {}) as Partial<Result>;
  const text = (v: unknown) => (v === null || v === undefined ? null : String(v));
  return {
    recorded_at: row.recorded_at, event: row.event, subject: row.subject, actor: row.actor,
    result_id: text(r.id), revision: text(r.revision_number), status: text(r.status), source: text(r.source),
    accredited: text(r.accredited_voters), total: text(r.total_votes_cast),
    submission: r.evidence?.submission ?? null, upload: r.evidence?.upload ?? null, photos: r.evidence?.photos ?? null,
    changes: (row.payload.changes as Record<string, unknown>) ?? null,
  };
}

/** Every event about results whose subject starts with `prefix`, oldest first. */
export async function readResultLog(prefix: string): Promise<ResultLogRow[]> {
  const rows: ResultLogRow[] = [];
  for (let after = 0; ; ) {
    const { data, error } = await supabaseAdmin
      .from(TABLE).select(LOG_COLUMNS).like('subject', `${prefix}%`).gt('id', after).order('id').limit(1000);
    if (error) throw error; // a report must never look complete when part of the log is missing
    const page = (data ?? []) as unknown as ResultLogRow[];
    rows.push(...page);
    if (page.length < 1000) break;
    after = page[page.length - 1].id!;
  }
  const kept = await listSettings<EvidenceRow>(`${FALLBACK}${prefix}`);
  return [...rows, ...kept.map((row) => toLogRow(row.value))].sort((a, b) => Date.parse(a.recorded_at) - Date.parse(b.recorded_at));
}

/** Like `readEvidence`, for thousands of subjects. */
export async function readEvidenceRows(subjects: string[]): Promise<EvidenceRow[]> {
  const wanted = new Set(subjects);
  const rows: EvidenceRow[] = [];
  for (let i = 0; i < subjects.length; i += 80) {
    const { data, error } = await supabaseAdmin.from(TABLE).select('*').in('subject', subjects.slice(i, i + 80)).order('id').limit(1000);
    if (error) throw error;
    rows.push(...((data ?? []) as EvidenceRow[]));
  }
  const kept = wanted.size > 0 ? await listSettings<EvidenceRow>(`${FALLBACK}photo:`) : [];
  return [...rows, ...kept.map((row) => row.value).filter((row) => wanted.has(row.subject))];
}

/** Has anything in the log been changed since it was written? */
export async function checkLogIntact(): Promise<string> {
  const { data, error } = await supabaseAdmin.rpc('verify_evidence_log');
  if (error || !Array.isArray(data)) return 'Could not be checked';
  return data.length === 0 ? 'Passed: no entry has been changed or removed' : `FAILED: ${data.length} entries do not match their fingerprints`;
}

// ─── Checking what a phone sent ──────────────────────────────────────────────

type Fields = Record<string, unknown>;
const fields = (v: unknown): Fields | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Fields) : null);
const num = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null;
const str = (v: unknown, max = 200) => (typeof v === 'string' && v ? v.slice(0, max) : null);
const time = (v: unknown) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v.slice(0, 40) : null);

const STATUSES: GeoStatus[] = ['OK', 'LAST_KNOWN', 'DENIED', 'UNAVAILABLE', 'TIMEOUT', 'UNSUPPORTED'];
export const PHOTO_KINDS: PhotoKind[] = ['EC8A', 'CLOSING_SELFIE', 'MORNING_SELFIE', 'INCIDENT'];
const METHODS: PhotoEvidence['method'][] = ['CAMERA_APP', 'CAMERA_PHOTO', 'VIDEO_FRAME'];
export const isSha256 = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);

export function cleanStamp(input: unknown): GeoStamp | null {
  const s = fields(input);
  const device_at = time(s?.device_at);
  if (!s || !device_at) return null;
  const latitude = num(s.latitude, -90, 90);
  const longitude = num(s.longitude, -180, 180);
  const located = latitude !== null && longitude !== null;
  const claimed = STATUSES.find((x) => x === s.status) ?? 'UNAVAILABLE';
  const isFix = claimed === 'OK' || claimed === 'LAST_KNOWN';
  const keep = located && isFix;
  return {
    status: isFix && !located ? 'UNAVAILABLE' : claimed,
    latitude: keep ? latitude : null,
    longitude: keep ? longitude : null,
    accuracy_m: keep ? num(s.accuracy_m, 0, 1e7) : null,
    altitude_m: keep ? num(s.altitude_m, -1000, 20000) : null,
    fix_at: keep ? time(s.fix_at) : null,
    device_at,
    clock_offset_ms: num(s.clock_offset_ms, -1e13, 1e13),
    clock_checked_at: time(s.clock_checked_at),
    online: s.online === true,
  };
}

export function cleanPhoto(input: unknown): PhotoEvidence | null {
  const p = fields(input);
  const kind = PHOTO_KINDS.find((k) => k === p?.kind);
  const method = METHODS.find((m) => m === p?.method);
  const captured = cleanStamp(p?.captured);
  const bytes = num(p?.bytes, 1, 1e9);
  if (!p || !kind || !method || !captured || !bytes || !isSha256(p.sha256)) return null;
  return {
    kind,
    sha256: p.sha256,
    bytes,
    mime: str(p.mime, 60) ?? 'application/octet-stream',
    method,
    camera: str(p.camera),
    file_name: str(p.file_name),
    file_modified_at: time(p.file_modified_at),
    captured,
  };
}

export function cleanEvidence(input: unknown): ResultEvidence | null {
  const e = fields(input);
  if (!e) return null;
  const photos = Array.isArray(e.photos) ? e.photos.slice(0, 10).map(cleanPhoto) : [];
  return {
    submission: cleanStamp(e.submission),
    upload: cleanStamp(e.upload),
    photos: photos.filter((p) => p !== null),
  };
}
