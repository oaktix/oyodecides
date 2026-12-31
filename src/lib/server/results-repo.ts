import { PUBLIC_ELECTIONS } from '@/data/oyo-data';
import {
  getElectionMode,
  normalizeElectionId,
  type ElectionModes,
} from '@/lib/results/active-election';
import type { Result } from '@/types';
import { isPartnerResult } from '@/lib/results/status';
import { logEvidence, type EvidenceActor } from './evidence';
import { deliverSoon } from './partner-sync';
import {
  deleteSettings,
  findSettingsByField,
  getSetting,
  insertSetting,
  listSettings,
  pageSettings,
  setSetting,
} from './settings-store';

// One row per election and polling unit: `result:L:<election>:<pu>` for live results and
// `result:T:...` for training. Keeping them apart means training can never reach live totals.

const PAGE_SIZE = 500;

const prefixFor = (electionId: string, training: boolean) => `result:${training ? 'T' : 'L'}:${electionId}:`;
const keyFor = (r: Result) =>
  prefixFor(normalizeElectionId(r.election_id), Boolean(r.is_training)) + r.polling_unit_id;

/** What the keys and evidence subjects of an election's results start with, before the polling unit ID. */
export const subjectPrefix = prefixFor;

/** Every result whose polling unit ID starts with `unitPrefix`. */
export async function listResults(electionId: string, training: boolean, unitPrefix: string): Promise<Result[]> {
  return (await listSettings<Result>(prefixFor(electionId, training) + unitPrefix)).map((row) => row.value);
}

/** Names a polling unit's result, across all its corrections, in the evidence log. */
export const resultSubject = keyFor;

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

/**
 * One page of the results that count right now: live results for a live election, training
 * results for one still in training.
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
 * Stores a polling unit's result. A live result can only be sent once unless a reviewer asked for
 * a correction or `overwrite` is set. A correction must name the result it corrects, so one that
 * waited on a phone since before the request is not taken for it. Resending is harmless.
 */
export async function saveResult(
  input: Result,
  { overwrite = false, correcting = null, actor = null, fromAgent = false }: {
    overwrite?: boolean;
    /** Agents can never replace a result the partner sent, not even in training */
    fromAgent?: boolean;
    correcting?: string | null;
    actor?: EvidenceActor | null;
  } = {},
): Promise<{ saved: Result; conflict?: undefined } | { conflict: Result }> {
  const result = slim(input);
  const key = keyFor(result);
  const by = actor ?? { id: result.agent_id, phone: result.agent_phone ?? undefined, role: result.source ?? 'API' };

  let existing = await getSetting<Result>(key);
  if (!existing) {
    if (await insertSetting(key, result)) {
      await logEvidence('RESULT_SUBMITTED', key, by, { result });
      deliverSoon();
      return { saved: result };
    }
    existing = await getSetting<Result>(key); // someone else got there first
  }
  if (existing?.idempotency_key === result.idempotency_key) return { saved: existing };
  const partnerFirst = Boolean(existing) && fromAgent && isPartnerResult(existing!);
  if (existing && (partnerFirst || (!overwrite && !(needsCorrection(existing) && correcting === existing.id)))) {
    await logEvidence('RESULT_REFUSED_DUPLICATE', key, by, { result });
    return { conflict: existing };
  }

  const saved: Result = existing
    ? { ...result, revision_number: (existing.revision_number || 1) + 1, previous_revision_id: existing.id }
    : result;
  await setSetting(key, saved);
  await logEvidence('RESULT_CORRECTED', key, by, { result: saved });
  deliverSoon();
  return { saved };
}

export async function findResultById(id: string): Promise<Result | null> {
  const [row] = await findSettingsByField<Result>('result:', 'id', id);
  return row?.value ?? null;
}

export async function updateStoredResult(
  current: Result,
  updates: Partial<Result>,
  actor: EvidenceActor,
): Promise<Result> {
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
  await logEvidence('RESULT_REVIEWED', keyFor(updated), actor, { changes: updates, result: updated });
  deliverSoon();
  return updated;
}

/**
 * Removes a polling unit's result entirely. The agent can then send the Form EC8A again.
 * The evidence log keeps a copy of what was deleted.
 */
export async function deleteStoredResult(current: Result, actor: EvidenceActor): Promise<void> {
  const key = keyFor(current);
  await logEvidence('RESULT_DELETED', key, actor, { result: current });
  await deleteSettings([key]);
  deliverSoon();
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
    reviewer_notes: null,
    reviewed_by: null,
    published_by: null,
    selfie_url: null,
    morning_selfie_url: null,
    ai_analysis: null,
    evidence: null,
    latitude: null,
    longitude: null,
    location_available: false,
  };
}
