// ─── The elections covered and what can be submitted now ───────────────────────
// Presidential (Oyo State votes only), 16 Jan 2027, and Governorship, 6 Feb 2027.
// Both are voted in every polling unit in the state.

export type ElectionScope = 'president' | 'governorship';
/**
 * training: practice only, never counted. live: official results are being collected.
 * closed: official results stay visible, agents can no longer send any.
 */
export type ElectionMode = 'training' | 'live' | 'closed';
export type ElectionModes = Record<ElectionScope, ElectionMode>;

export interface ElectionConfig {
  electionId: string;
  electionType: 'PRESIDENTIAL' | 'GOVERNORSHIP';
}

export const PRESIDENTIAL_ELECTION_ID = 'elec-president-2027';
export const GOVERNORSHIP_ELECTION_ID = 'elec-oyo-gov-2027';

const ELECTIONS: Record<ElectionScope, ElectionConfig & { title: string; opensAt: string; label: string }> = {
  president: {
    electionId: PRESIDENTIAL_ELECTION_ID,
    electionType: 'PRESIDENTIAL',
    title: 'Presidential election',
    opensAt: '2027-01-16T00:00:00+01:00',
    label: 'Saturday, 16 January 2027',
  },
  governorship: {
    electionId: GOVERNORSHIP_ELECTION_ID,
    electionType: 'GOVERNORSHIP',
    title: 'Governorship election',
    opensAt: '2027-02-06T00:00:00+01:00',
    label: 'Saturday, 6 February 2027',
  },
};

/** In date order */
export const ELECTION_SCOPES: ElectionScope[] = ['president', 'governorship'];
export const ELECTION_MODES: ElectionMode[] = ['training', 'live', 'closed'];
export const DEFAULT_ELECTION_MODES: ElectionModes = { president: 'training', governorship: 'training' };

/** Live submissions open at midnight (WAT) on election day and close 48 hours later. */
const SUBMISSION_HOURS = 48;

/** Results without an election ID, or with the old alias, are governorship results. */
export function normalizeElectionId(electionId: string | null | undefined): string {
  return !electionId || electionId === 'elec-oyo-2027' ? GOVERNORSHIP_ELECTION_ID : electionId;
}

/** Null for elections that are no longer covered, such as the December 2026 LGA elections. */
export function getElectionScope(electionId: string | null | undefined): ElectionScope | null {
  const id = normalizeElectionId(electionId);
  return ELECTION_SCOPES.find((scope) => ELECTIONS[scope].electionId === id) ?? null;
}

export const getElectionId = (scope: ElectionScope): string => ELECTIONS[scope].electionId;
export const getElectionTitle = (scope: ElectionScope): string => ELECTIONS[scope].title;

export function resultBelongsToElection(result: { election_id?: string | null }, electionId: string): boolean {
  return normalizeElectionId(result.election_id) === normalizeElectionId(electionId);
}

export const getElectionResultsHref = (electionId: string): string =>
  `/results?election=${encodeURIComponent(normalizeElectionId(electionId))}`;

export function getElectionMode(electionId: string | null | undefined, modes: ElectionModes): ElectionMode {
  const scope = getElectionScope(electionId);
  return scope ? modes[scope] : 'closed';
}

export const getLiveScope = (modes: ElectionModes): ElectionScope | null =>
  ELECTION_SCOPES.find((scope) => modes[scope] === 'live') ?? null;

export function getSubmissionWindow(scope: ElectionScope): { opensAt: Date; closesAt: Date; label: string } {
  const opensAt = new Date(ELECTIONS[scope].opensAt);
  return {
    opensAt,
    closesAt: new Date(opensAt.getTime() + SUBMISSION_HOURS * 60 * 60 * 1000),
    label: ELECTIONS[scope].label,
  };
}

/** The election pages show first: the live one, or else the next one that is not over. */
export function getCurrentScope(modes: ElectionModes | null, now: Date = new Date()): ElectionScope {
  return (
    (modes && getLiveScope(modes)) ??
    ELECTION_SCOPES.find((scope) => modes?.[scope] !== 'closed' && now < getSubmissionWindow(scope).closesAt) ??
    ELECTION_SCOPES[ELECTION_SCOPES.length - 1]
  );
}

/** Whether results are being sent today, whatever the switches say. */
export function isElectionDay(now: Date = new Date()): boolean {
  return ELECTION_SCOPES.some((scope) => {
    const { opensAt, closesAt } = getSubmissionWindow(scope);
    return now >= opensAt && now < closesAt;
  });
}

/**
 * Why staff or the partner cannot record a result for this election now, or null if they can.
 * Unlike agents they have no closing time, but practice stops while any election is live.
 */
export function getEntryBlock(electionId: string, modes: ElectionModes, now: Date = new Date()): string | null {
  const scope = getElectionScope(electionId);
  if (!scope) return 'This election is not covered.';
  if (modes[scope] === 'training') {
    const live = getLiveScope(modes);
    return live ? `The ${getElectionTitle(live)} is live. Tests for other elections are closed.` : null;
  }
  const { opensAt, label } = getSubmissionWindow(scope);
  return now < opensAt ? `The ${getElectionTitle(scope)} opens on ${label}.` : null;
}

export type SubmissionStatus =
  | (ElectionConfig & { open: true; training: boolean; message: string })
  | { open: false; reason: 'NOT_REGISTERED' | 'NOT_OPEN_YET' | 'CLOSED'; message: string };

/**
 * The one election agents can submit for right now. While an election is live nothing else is
 * open, not even practice. Otherwise the next election in training is open for practice.
 */
export function getSubmissionStatus(modes: ElectionModes, registered: boolean, now: Date = new Date()): SubmissionStatus {
  const live = getLiveScope(modes);
  if (live) {
    const { electionId, electionType, title } = ELECTIONS[live];
    const { opensAt, closesAt, label } = getSubmissionWindow(live);
    if (now < opensAt) return { open: false, reason: 'NOT_OPEN_YET', message: `The ${title} opens on ${label}.` };
    if (now >= closesAt) {
      return {
        open: false,
        reason: 'CLOSED',
        message: `Result submission for the ${title} has closed. Please contact your LGA Supervisor.`,
      };
    }
    if (!registered) {
      return {
        open: false,
        reason: 'NOT_REGISTERED',
        message: `The ${title} is live and this phone number is not registered to a polling unit. Please contact your LGA Supervisor.`,
      };
    }
    return { electionId, electionType, open: true, training: false, message: `The ${title} is open for results.` };
  }

  const practising = ELECTION_SCOPES.filter((scope) => modes[scope] === 'training');
  const practice = practising.find((scope) => now < getSubmissionWindow(scope).closesAt) ?? practising[practising.length - 1];
  if (practice) {
    const { electionId, electionType, title } = ELECTIONS[practice];
    return {
      electionId,
      electionType,
      open: true,
      training: true,
      message: `Training mode: practice results for the ${title} are not counted.`,
    };
  }
  return { open: false, reason: 'CLOSED', message: 'Result submission has closed. Please contact your LGA Supervisor.' };
}
