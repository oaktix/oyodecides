// ─── Election identity, routing and result matching ─────────────────────────────
// The platform covers exactly three elections:
//   - Governorship (statewide), 6 Feb 2027
//   - Ibadan North and Saki East Local Government elections, 29 Dec 2026
// Within ±7 days of the LGA election only those two LGAs are voting, so the
// election for a submission always depends on the polling unit's LGA.

export interface ElectionConfig {
  electionId: string;
  electionType: 'GOVERNORSHIP' | 'LOCAL_GOVERNMENT_CHAIRMANSHIP';
}

export const GOVERNORSHIP_ELECTION_ID = 'elec-oyo-gov-2027';

export const LGA_ELECTION_IDS: Record<string, string> = {
  'lga-ibadan-north': 'elec-oyo-lg-ibadan-north-2027',
  'lga-saki-east': 'elec-oyo-lg-saki-east-2027',
};

const LGA_ELECTION_DATE = new Date('2026-12-29T08:00:00Z');
const WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const GOVERNORSHIP_CONFIG: ElectionConfig = {
  electionId: GOVERNORSHIP_ELECTION_ID,
  electionType: 'GOVERNORSHIP',
};

export function isLgaElectionWindow(now: Date = new Date()): boolean {
  return Math.abs(now.getTime() - LGA_ELECTION_DATE.getTime()) <= WINDOW_MS;
}

/** Election a polling unit in this LGA is voting in now, or null if its LGA has none. */
export function getElectionForLga(
  lgaId: string | null | undefined,
  now: Date = new Date(),
): ElectionConfig | null {
  if (!isLgaElectionWindow(now)) return GOVERNORSHIP_CONFIG;
  const electionId = lgaId ? LGA_ELECTION_IDS[lgaId] : undefined;
  return electionId ? { electionId, electionType: 'LOCAL_GOVERNMENT_CHAIRMANSHIP' } : null;
}

export function getLgaIdForElection(electionId: string | null | undefined): string | null {
  return Object.keys(LGA_ELECTION_IDS).find((lgaId) => LGA_ELECTION_IDS[lgaId] === electionId) ?? null;
}

export function isLgaElection(electionId: string | null | undefined): boolean {
  return getLgaIdForElection(electionId) !== null;
}

/** Results without an election ID, or with the old alias, predate the LGA elections. */
export function normalizeElectionId(electionId: string | null | undefined): string {
  return !electionId || electionId === 'elec-oyo-2027' ? GOVERNORSHIP_ELECTION_ID : electionId;
}

export function resultBelongsToElection(
  result: { election_id?: string | null },
  electionId: string,
): boolean {
  return normalizeElectionId(result.election_id) === normalizeElectionId(electionId);
}

export function getElectionResultsHref(electionId: string): string {
  return isLgaElection(electionId) ? `/results/lga/${electionId}` : '/results';
}

// ─── Training / Live switches and submission dates ──────────────────────────────
// Each scope has its own switch. Live submissions open at midnight (WAT) on election
// day and close 48 hours later; training is open at any time.

export type ElectionScope = 'lga' | 'governorship';
export type ElectionMode = 'training' | 'live';
export type ElectionModes = Record<ElectionScope, ElectionMode>;

export const DEFAULT_ELECTION_MODES: ElectionModes = { lga: 'training', governorship: 'training' };

const SUBMISSION_HOURS = 48;
const ELECTION_DAYS: Record<ElectionScope, { opensAt: string; label: string }> = {
  lga: { opensAt: '2026-12-29T00:00:00+01:00', label: 'Tuesday, 29 December 2026' },
  governorship: { opensAt: '2027-02-06T00:00:00+01:00', label: 'Saturday, 6 February 2027' },
};

export function getElectionScope(electionId: string | null | undefined): ElectionScope {
  return isLgaElection(electionId) ? 'lga' : 'governorship';
}

export function getElectionMode(electionId: string | null | undefined, modes: ElectionModes): ElectionMode {
  return modes[getElectionScope(electionId)];
}

export function getSubmissionWindow(scope: ElectionScope): { opensAt: Date; closesAt: Date; label: string } {
  const opensAt = new Date(ELECTION_DAYS[scope].opensAt);
  return {
    opensAt,
    closesAt: new Date(opensAt.getTime() + SUBMISSION_HOURS * 60 * 60 * 1000),
    label: ELECTION_DAYS[scope].label,
  };
}

/**
 * Whether this LGA is voting or sending results now, whatever mode the switches are in.
 * If the LGA is not known, any election counts.
 */
export function isElectionDay(lgaId: string | null | undefined, now: Date = new Date()): boolean {
  const scopes: ElectionScope[] = !lgaId || LGA_ELECTION_IDS[lgaId] ? ['lga', 'governorship'] : ['governorship'];
  return scopes.some((scope) => {
    const { opensAt, closesAt } = getSubmissionWindow(scope);
    return now >= opensAt && now < closesAt;
  });
}

export type SubmissionStatus =
  | (ElectionConfig & { open: true; training: boolean; message: string })
  | { open: false; reason: 'NOT_REGISTERED' | 'NOT_OPEN_YET' | 'CLOSED' | 'LIVE_ELSEWHERE'; message: string };

/**
 * The one election a polling unit can submit for right now. A live election on its election
 * day always comes first and needs a registered agent. Otherwise the next election still in
 * training is open for practice.
 */
export function getSubmissionStatus(
  lgaId: string | null | undefined,
  modes: ElectionModes,
  registered: boolean,
  now: Date = new Date(),
): SubmissionStatus {
  const lgaElectionId = lgaId ? LGA_ELECTION_IDS[lgaId] : undefined;
  const configs: ElectionConfig[] = [
    ...(lgaElectionId
      ? [{ electionId: lgaElectionId, electionType: 'LOCAL_GOVERNMENT_CHAIRMANSHIP' as const }]
      : []),
    GOVERNORSHIP_CONFIG,
  ];
  const elections = configs.map((config) => {
    const scope = getElectionScope(config.electionId);
    return { config, scope, live: modes[scope] === 'live', window: getSubmissionWindow(scope) };
  });
  const title = (scope: ElectionScope) =>
    scope === 'lga' ? 'Local Government election' : 'Governorship election';

  const today = elections.find((e) => e.live && now >= e.window.opensAt && now < e.window.closesAt);
  if (today && registered) {
    return { ...today.config, open: true, training: false, message: `The ${title(today.scope)} is open for results.` };
  }
  if (today) {
    return {
      open: false,
      reason: 'NOT_REGISTERED',
      message: `The ${title(today.scope)} is live and this phone number is not registered to a polling unit. Please contact your LGA Supervisor.`,
    };
  }

  // While any election is switched to live, practice for the other election is closed everywhere
  const liveScope = (['lga', 'governorship'] as const).find((scope) => modes[scope] === 'live');
  if (liveScope) {
    return {
      open: false,
      reason: 'LIVE_ELSEWHERE',
      message: `The ${title(liveScope)} is live. Training for other elections is closed while it is live.`,
    };
  }

  const training = elections.filter((e) => !e.live);
  const practice = training.find((e) => now < e.window.closesAt) ?? training[training.length - 1];
  const nextLive = elections.find((e) => e.live && now < e.window.opensAt);
  const nextMessage = nextLive ? `The ${title(nextLive.scope)} opens on ${nextLive.window.label}.` : '';
  if (practice) {
    return {
      ...practice.config,
      open: true,
      training: true,
      message: `Training mode: practice results for the ${title(practice.scope)} are not counted.${nextMessage ? ` ${nextMessage}` : ''}`,
    };
  }
  if (!registered) {
    return {
      open: false,
      reason: 'NOT_REGISTERED',
      message: 'This phone number is not registered. Please contact your LGA Supervisor.',
    };
  }
  return nextLive
    ? { open: false, reason: 'NOT_OPEN_YET', message: nextMessage }
    : { open: false, reason: 'CLOSED', message: 'Result submission has closed. Please contact your LGA Supervisor.' };
}
