import { PUBLIC_ELECTIONS } from '@/data/oyo-data';
import {
  getElectionMode,
  normalizeElectionId,
  type ElectionModes,
} from '@/lib/results/active-election';
import type { Result } from '@/types';
import {
  findSettingsByField,
  getSetting,
  insertSetting,
  pageSettings,
  setSetting,
} from './settings-store';

// One row per election and polling unit: `result:L:<election>:<pu>` for live results and
// `result:T:...` for training. Keeping them apart means training can never reach live totals.

const LEGACY_KEY = 'live_submitted_results'; // shared list used before; all of it is training data
const PAGE_SIZE = 500;

const prefixFor = (electionId: string, training: boolean) => `result:${training ? 'T' : 'L'}:${electionId}:`;
const keyFor = (r: Result) =>
  prefixFor(normalizeElectionId(r.election_id), Boolean(r.is_training)) + r.polling_unit_id;

/** Drops joined data the browser already has, which keeps statewide pages small. */
function slim(result: Result): Result {
  const { polling_unit: _pu, ...rest } = result;
  void _pu;
  return {
    ...rest,
    election_id: normalizeElectionId(result.election_id),
    entries: (result.entries ?? []).map(({ id, result_id, candidate_id, party_id, votes, created_at }) => ({
      id, result_id, candidate_id, party_id, votes, created_at,
    })),
  };
}

export async function readLegacyResults(): Promise<Result[]> {
  const list = await getSetting<Result[]>(LEGACY_KEY);
  return Array.isArray(list) ? list.map((r) => ({ ...slim(r), is_training: true })) : [];
}

export async function writeLegacyResults(results: Result[]): Promise<void> {
  await setSetting(LEGACY_KEY, results);
}

/**
 * One page of the results that count right now: live results for a live election, training
 * results for one still in training. Later pages override earlier ones for the same unit.
 */
export async function readResultsPage(
  modes: ElectionModes,
  cursor: string | null,
): Promise<{ results: Result[]; next: string | null }> {
  const results: Result[] = [];
  let [index, after] = [0, null as string | null];
  if (cursor) {
    const split = cursor.indexOf('|');
    index = Number(cursor.slice(0, split)) || 0;
    after = cursor.slice(split + 1) || null;
  } else {
    const legacy = await readLegacyResults();
    results.push(...legacy.filter((r) => getElectionMode(r.election_id, modes) === 'training'));
  }

  for (; index < PUBLIC_ELECTIONS.length; index++, after = null) {
    const electionId = PUBLIC_ELECTIONS[index].id;
    const prefix = prefixFor(electionId, getElectionMode(electionId, modes) === 'training');
    const page = await pageSettings<Result>(prefix, after, PAGE_SIZE);
    results.push(...page.map((row) => row.value));
    if (page.length === PAGE_SIZE) {
      return { results, next: `${index}|${page[page.length - 1].key}` };
    }
  }
  return { results, next: null };
}

export async function getStoredResult(
  electionId: string,
  puId: string,
  training: boolean,
): Promise<Result | null> {
  return getSetting<Result>(prefixFor(electionId, training) + puId);
}

export const needsCorrection = (r: Result) =>
  r.status === 'CLARIFICATION_REQUIRED' || r.status === 'REJECTED';

/**
 * Stores a polling unit's result. A live result can only be sent once unless a reviewer
 * asked for a correction or `overwrite` is set. Resending the same submission is harmless.
 */
export async function saveResult(
  input: Result,
  { overwrite = false }: { overwrite?: boolean } = {},
): Promise<{ saved: Result; conflict?: undefined } | { conflict: Result }> {
  const result = slim(input);
  const key = keyFor(result);

  let existing = await getSetting<Result>(key);
  if (!existing) {
    if (await insertSetting(key, result)) return { saved: result };
    existing = await getSetting<Result>(key); // someone else got there first
  }
  if (existing?.idempotency_key === result.idempotency_key) return { saved: existing };
  if (existing && !overwrite && !needsCorrection(existing)) return { conflict: existing };

  const saved: Result = existing
    ? { ...result, revision_number: (existing.revision_number || 1) + 1, previous_revision_id: existing.id }
    : result;
  await setSetting(key, saved);
  return { saved };
}

export async function findResultById(id: string): Promise<Result | null> {
  const [row] = await findSettingsByField<Result>('result:', 'id', id);
  if (row) return row.value;
  return (await readLegacyResults()).find((r) => r.id === id) ?? null;
}

export async function updateStoredResult(current: Result, updates: Partial<Result>): Promise<Result> {
  const updated = slim({
    ...current,
    ...updates,
    // Identity never changes through an update
    id: current.id,
    idempotency_key: current.idempotency_key,
    election_id: current.election_id,
    polling_unit_id: current.polling_unit_id,
    is_training: current.is_training,
    updated_at: new Date().toISOString(),
  });
  await setSetting(keyFor(updated), updated);
  return updated;
}

/** Removes personal details before a result is shown to anyone but responsible staff. */
export function redactResult(result: Result): Result {
  const { agent: _agent, agent_phone: _phone, ...rest } = result;
  void _agent;
  void _phone;
  return {
    ...rest,
    agent_id: '',
    idempotency_key: '',
    assignment_id: '',
    selfie_url: null,
    morning_selfie_url: null,
    ai_analysis: null,
  };
}
