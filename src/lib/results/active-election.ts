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
