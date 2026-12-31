import { contestingParties, normalizePartyAcronym } from '@/data/authoritative-candidates';
import { OYO_POLLING_UNITS } from '@/data/oyo-data';
import { getElectionMode, getElectionScope, getEntryBlock, getSubmissionWindow, normalizeElectionId, type ElectionModes } from '@/lib/results/active-election';
import { isApprovedResult, isPartnerResult } from '@/lib/results/status';
import type { PollingUnit, Result } from '@/types';

// The agreement with the partner platform, as data in and data out. Described for their
// developer in docs/partner-integration/PARTNER_GUIDE.md; keep the two the same.
// The partner is never told whether an election is in training: we decide that ourselves.

export interface Figures {
  bvas: number;
  rejected: number;
  /** Every party contesting the election, including those with 0 */
  votes: Record<string, number>;
}

export interface PartnerSubmission extends Figures {
  submission_id: string;
  election_id: string;
  pu: PollingUnit;
  /** Decided by the election's mode, never by the partner */
  training: boolean;
  base_version: number;
  submitted_at: string;
}

export class ContractError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const dashes = (code: string) => code.trim().replace(/[\s_/]+/g, '-');
export const puCode = (pu: PollingUnit): string => dashes(pu.delimitation_code || pu.code || pu.id);
const unitsByCode = new Map(OYO_POLLING_UNITS.map((pu) => [puCode(pu), pu]));

export const totalVotes = ({ votes, rejected }: Figures): number =>
  Object.values(votes).reduce((sum, n) => sum + n, 0) + rejected;
export const isOverVoted = (f: Figures): boolean => totalVotes(f) > f.bvas;

function wholeNumber(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > 1_000_000) {
    throw new ContractError(`${name} must be a whole number, 0 or more.`, 422);
  }
  return value;
}

/** Checks what the partner sent. Over-voting is allowed here and flagged for reviewers. */
export function readSubmission(input: unknown, modes: ElectionModes, now: Date): PartnerSubmission {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ContractError('data must be a JSON object.', 400);
  const data = input as Record<string, unknown>;

  const submission_id = typeof data.submission_id === 'string' ? data.submission_id.trim() : '';
  if (!/^[\w.:-]{1,100}$/.test(submission_id)) {
    throw new ContractError('submission_id is required: up to 100 letters, numbers, dots, colons, dashes or underscores.', 422);
  }
  const election_id = typeof data.election_id === 'string' ? data.election_id : '';
  const scope = election_id ? getElectionScope(election_id) : null;
  if (!scope) throw new ContractError(`Unknown election_id: ${election_id || 'missing'}.`, 422);
  const pu = typeof data.pu_code === 'string' ? unitsByCode.get(dashes(data.pu_code)) : undefined;
  if (!pu) throw new ContractError(`Unknown pu_code: ${String(data.pu_code ?? 'missing')}.`, 422);

  const submitted_at = data.submitted_at;
  if (typeof submitted_at !== 'string' || !/T.*(Z|[+-]\d{2}:\d{2})$/.test(submitted_at) || Number.isNaN(Date.parse(submitted_at))) {
    throw new ContractError('submitted_at must be an ISO 8601 date and time with a time zone, such as 2027-02-06T15:30:00+01:00.', 422);
  }

  if (getEntryBlock(election_id, modes, now)) throw new ContractError('This election is not accepting results now.', 409);
  const training = getElectionMode(election_id, modes) === 'training';
  // A test that waited in the partner's retry queue must not become an official result
  if (!training && Date.parse(submitted_at) < getSubmissionWindow(scope).opensAt.getTime()) {
    throw new ContractError('submitted_at is before this election opened, so this result was not accepted. Do not retry it.', 409);
  }

  if (!data.votes || typeof data.votes !== 'object' || Array.isArray(data.votes)) throw new ContractError('votes must be an object.', 422);
  const contesting = contestingParties(election_id);
  const sent = new Map<string, number>();
  for (const [name, count] of Object.entries(data.votes)) {
    const party = normalizePartyAcronym(name);
    if (!contesting.includes(party)) throw new ContractError(`${name} is not a party in this election.`, 422);
    if (sent.has(party)) throw new ContractError(`${party} is listed more than once.`, 422);
    sent.set(party, wholeNumber(count, `votes.${name}`));
  }
  const missing = contesting.filter((party) => !sent.has(party));
  if (missing.length > 0) throw new ContractError(`Missing parties: ${missing.join(', ')}. Send 0 for a party with no votes.`, 422);

  return {
    submission_id,
    election_id,
    pu,
    training,
    base_version: wholeNumber(data.base_version ?? 0, 'base_version'),
    bvas: wholeNumber(data.bvas, 'bvas'),
    rejected: wholeNumber(data.rejected, 'rejected'),
    votes: Object.fromEntries(contesting.map((party) => [party, sent.get(party)!])),
    submitted_at,
  };
}

export function figuresOf(r: Result): Figures {
  const votes = Object.fromEntries(contestingParties(normalizeElectionId(r.election_id)).map((party) => [party, 0]));
  for (const entry of r.entries ?? []) {
    const party = normalizePartyAcronym(entry.party_id || '');
    votes[party] = (votes[party] ?? 0) + (Number(entry.votes) || 0);
  }
  return { bvas: r.accredited_voters ?? 0, rejected: r.invalid_votes ?? 0, votes };
}

export function sameFigures(a: Figures, b: Figures): boolean {
  const parties = new Set([...Object.keys(a.votes), ...Object.keys(b.votes)]);
  return a.bvas === b.bvas && a.rejected === b.rejected && [...parties].every((p) => (a.votes[p] ?? 0) === (b.votes[p] ?? 0));
}

export type PartnerStatus = 'SUBMITTED' | 'UNDER_REVIEW' | 'RETURNED_FOR_CLARIFICATION' | 'REJECTED' | 'PUBLISHED';

export function partnerStatus(r: Result): PartnerStatus {
  if (isApprovedResult(r)) return 'PUBLISHED';
  if (r.status === 'CLARIFICATION_REQUIRED') return 'RETURNED_FOR_CLARIFICATION';
  if (r.status === 'REJECTED') return 'REJECTED';
  return r.status === 'UNDER_REVIEW' ? 'UNDER_REVIEW' : 'SUBMITTED';
}

function channel(r: Result): 'MANUAL_INPUT' | 'AUTOMATED_AGENT' | 'OYODECIDES_STAFF' {
  if (isPartnerResult(r)) return 'MANUAL_INPUT';
  return r.source === 'WHATSAPP' || /^(agent|trainee)-/.test(r.agent_id) ? 'AUTOMATED_AGENT' : 'OYODECIDES_STAFF';
}

export interface SyncRow {
  key: string;
  /** Counts changes to this row. Internal: only decides what is still waiting to be sent. */
  version: number;
  /** Rises across all results. This is the `version` the partner sees. */
  change_id: number;
  changed_at: string;
}

const unitsById = new Map(OYO_POLLING_UNITS.map((pu) => [pu.id, pu]));

const parseKey = (key: string) => {
  const [, mode, electionId, puId] = key.split(':');
  return { training: mode === 'T', electionId, puId };
};

/** Whether this row counts now: practice results in training, official ones otherwise. */
function isCurrent(row: SyncRow, modes: ElectionModes): boolean {
  const { training, electionId } = parseKey(row.key);
  return training === (getElectionMode(electionId, modes) === 'training');
}

/** The stored result needed to describe this row: its own, or the current one that replaces it. */
export function lookupKey(row: SyncRow, modes: ElectionModes): string {
  if (isCurrent(row, modes)) return row.key;
  const { training, electionId, puId } = parseKey(row.key);
  return `result:${training ? 'L' : 'T'}:${electionId}:${puId}`;
}

/**
 * What to tell the partner, given the result stored under `lookupKey`. The partner keeps one record
 * per unit, so a row that no longer counts is a deletion, or nothing if a current result replaced it.
 */
export function eventFor(row: SyncRow, modes: ElectionModes, found: Result | null) {
  if (isCurrent(row, modes)) return buildEvent(row, found);
  return found ? null : buildEvent(row, null);
}

/**
 * The message about one result. Null result means it was deleted. Never includes the agent, or
 * whether it is practice. `version` is the change number, which rises across all results, so a
 * version kept from practice can never be higher than a live one.
 */
function buildEvent(row: SyncRow, result: Result | null) {
  const { electionId: election_id, puId } = parseKey(row.key);
  const pu = unitsById.get(puId);
  const pu_code = pu ? puCode(pu) : puId;
  const base = {
    event_id: `${election_id}:${pu_code}:${row.change_id}`,
    event: result ? ('result.updated' as const) : ('result.deleted' as const),
    election_id,
    pu_code,
    version: row.change_id,
  };
  if (!result) return { ...base, updated_at: row.changed_at };
  const figures = figuresOf(result);
  const status = partnerStatus(result);
  return {
    ...base,
    status,
    math_error: isOverVoted(figures),
    channel: channel(result),
    ...figures,
    total_votes_cast: totalVotes(figures),
    ec8a_url: result.result_sheet_url ?? null,
    review_note: status === 'RETURNED_FOR_CLARIFICATION' || status === 'REJECTED' ? result.discrepancy_explanation ?? null : null,
    updated_at: result.updated_at,
  };
}
