// ─── Active Election by Date ─────────────────────────────────────────────────────
// Determines which election submissions are valid for based on the current date.
// LGA elections: 29 Dec 2026 (±7 days)
// Governorship: 6 Feb 2027 (±7 days)
export interface ElectionConfig {
  electionId: string;
  electionType: string;
}

const LGA_ELECTION_DATE = new Date('2026-12-29T08:00:00Z');
const GOV_ELECTION_DATE = new Date('2027-02-06T08:00:00Z');
const WINDOW_DAYS = 7;

export function getActiveElectionConfig(): ElectionConfig {
  const now = new Date();

  const daysToLga =
    Math.abs(now.getTime() - LGA_ELECTION_DATE.getTime()) / (1000 * 60 * 60 * 24);
  const daysToGov =
    Math.abs(now.getTime() - GOV_ELECTION_DATE.getTime()) / (1000 * 60 * 60 * 24);

  if (daysToLga <= WINDOW_DAYS) {
    return { electionId: 'elec-oyo-lg-ibadan-north-2027', electionType: 'LOCAL_GOVERNMENT_CHAIRMANSHIP' };
  }
  if (daysToGov <= WINDOW_DAYS) {
    return { electionId: 'elec-oyo-gov-2027', electionType: 'GOVERNORSHIP' };
  }
  return { electionId: 'elec-oyo-gov-2027', electionType: 'GOVERNORSHIP' };
}

export function getActiveElectionId(): string {
  return getActiveElectionConfig().electionId;
}

export function getActiveElectionType(): string {
  return getActiveElectionConfig().electionType;
}
