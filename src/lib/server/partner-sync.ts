import crypto from 'crypto';
import { after, type NextRequest } from 'next/server';
import { eventFor, lookupKey, type SyncRow } from '@/lib/partner/contract';
import type { ElectionModes } from '@/lib/results/active-election';
import type { Result } from '@/types';
import { getElectionModes } from './election-modes';
import { getSetting, supabaseAdmin } from './settings-store';

// Sends result changes to the partner platform. The database queues each change by itself
// (supabase/partner_integration.sql); this delivers what is waiting, now or on a later retry.

const BATCH = 20;
const TIMEOUT_MS = 10_000;

/** Compares secrets without revealing, through timing, how much of a guess was right. */
export function secretMatches(given: string | null | undefined, expected: string | undefined): boolean {
  if (!given || !expected) return false;
  const digest = (value: string) => crypto.createHash('sha256').update(value).digest();
  return crypto.timingSafeEqual(digest(given), digest(expected));
}

export const hasPartnerKey = (req: NextRequest): boolean =>
  secretMatches(req.headers.get('x-api-key'), process.env.PARTNER_INBOUND_API_KEY);

export async function logTransmission(
  direction: 'IN' | 'OUT',
  reference: string,
  { version, status, detail }: { version?: number; status?: number; detail?: string },
): Promise<void> {
  const { error } = await supabaseAdmin
    .from('partner_transmissions')
    .insert({ direction, reference, version: version ?? null, http_status: status ?? null, detail: detail?.slice(0, 500) ?? null });
  if (error) console.error('[partner] Transmission was not logged:', error.message);
}

async function deliver(row: SyncRow, modes: ElectionModes, url: string, apiKey: string): Promise<boolean> {
  let status: number | undefined;
  let problem: string | null = null;
  let detail = 'Delivered';
  try {
    const body = eventFor(row, modes, await getSetting<Result>(lookupKey(row, modes)));
    if (!body) detail = 'Not needed: a newer result replaced it';
    const res = body && (await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: 'error', // never forward the key to another address
    }));
    status = res?.status;
    if (res && !res.ok) problem = `HTTP ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`;
  } catch (err) {
    problem = err instanceof Error ? err.message : 'Not reachable';
  }
  const { error } = await supabaseAdmin.rpc('partner_settle', { result_key: row.key, sent_version: row.version, error: problem });
  if (error) console.error('[partner] Delivery outcome was not saved:', error.message);
  await logTransmission('OUT', row.key, { version: row.change_id, status, detail: problem ?? detail });
  return !problem;
}

export const isDeliveryConfigured = () => Boolean(process.env.PARTNER_API_URL && process.env.PARTNER_API_KEY);

/** Sends what is waiting, for at most `budgetMs`. Anything left stays queued. */
export async function deliverWaiting(budgetMs = 20_000): Promise<{ sent: number; failed: number }> {
  const [url, apiKey] = [process.env.PARTNER_API_URL, process.env.PARTNER_API_KEY];
  const counts = { sent: 0, failed: 0 };
  if (!url || !apiKey) return counts;
  const stopAt = Date.now() + budgetMs;
  while (Date.now() < stopAt) {
    const { data, error } = await supabaseAdmin.rpc('partner_claim', { batch: BATCH });
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as SyncRow[];
    const modes = await getElectionModes();
    for (const ok of await Promise.all(rows.map((row) => deliver(row, modes, url, apiKey)))) counts[ok ? 'sent' : 'failed']++;
    if (rows.length < BATCH) break;
  }
  return counts;
}

/** Sends changes once the current response has gone out. The cron job retries whatever fails. */
export function deliverSoon(): void {
  if (!isDeliveryConfigured()) return;
  after(() => deliverWaiting().catch((err) => console.error('[partner] Delivery failed:', err)));
}

/** The version the partner sees for this result. */
export async function currentVersion(key: string): Promise<number> {
  const { data, error } = await supabaseAdmin.from('partner_sync').select('change_id').eq('key', key).maybeSingle();
  if (error) throw new Error(error.message);
  return data?.change_id ?? 0;
}

/** Sends our figures again although nothing changed, so the partner drops a declined change. */
export async function sendAgain(key: string): Promise<void> {
  const { error } = await supabaseAdmin.rpc('partner_touch', { result_key: key });
  if (error) throw new Error(error.message);
  deliverSoon();
}

/**
 * After an election moves between training and official results: the partner is told to delete the
 * results that no longer count and is sent the ones that now do.
 */
export async function resendElection(electionId: string): Promise<void> {
  const { error } = await supabaseAdmin.rpc('partner_requeue', { election: electionId });
  if (error) throw new Error(error.message);
  deliverSoon();
}
