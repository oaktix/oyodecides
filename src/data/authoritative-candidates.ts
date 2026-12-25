// ============================================================
// AUTHORITATIVE INEC 2027 ELECTION CANDIDATES FOR OYO STATE
// Verified from:
// - FINAL LIST - OYO STATE GOVERNORSHIP.pdf (16 Candidates)
// Local Government elections are recorded by party only (no candidate list).
// ============================================================

import { Party, Candidate } from '@/types';

export interface CandidateStanding {
  id: string;
  candidateName: string;
  runningMate?: string;
  partyName: string;
  partyAcronym: string;
  age?: number;
  gender?: 'M' | 'F';
  qualifications?: string;
  verifiedVotes: number;
  percentageShare: number;
  lgasLeadingCount: number;
  verificationStatus: 'VERIFIED_INDEPENDENT_TALLY' | 'UNDER_REVIEW' | 'DECLARED_WINNER';
  evidenceSheetsCount: number;
  lastUpdated: string;
  photoUrl?: string;
}

// 19 Authoritative INEC Political Parties Contesting in Oyo State
export const AUTHORITATIVE_PARTIES: Party[] = [
  { id: "party-apm", name: "Allied Peoples Movement", abbreviation: "APM", logo_url: null, colour: "#1e40af", is_active: true, created_at: '2026-01-01' },
  { id: "party-apc", name: "All Progressives Congress", abbreviation: "APC", logo_url: null, colour: "#0284c7", is_active: true, created_at: '2026-01-01' },
  { id: "party-pdp", name: "Peoples Democratic Party", abbreviation: "PDP", logo_url: null, colour: "#15803d", is_active: true, created_at: '2026-01-01' },
  { id: "party-accord", name: "Accord", abbreviation: "A", logo_url: null, colour: "#d97706", is_active: true, created_at: '2026-01-01' },
  { id: "party-lp", name: "Labour Party", abbreviation: "LP", logo_url: null, colour: "#dc2626", is_active: true, created_at: '2026-01-01' },
  { id: "party-adc", name: "African Democratic Congress", abbreviation: "ADC", logo_url: null, colour: "#0891b2", is_active: true, created_at: '2026-01-01' },
  { id: "party-adp", name: "Action Democratic Party", abbreviation: "ADP", logo_url: null, colour: "#4a148c", is_active: true, created_at: '2026-01-01' },
  { id: "party-apga", name: "All Progressives Grand Alliance", abbreviation: "APGA", logo_url: null, colour: "#2e7d32", is_active: true, created_at: '2026-01-01' },
  { id: "party-aac", name: "African Action Congress", abbreviation: "AAC", logo_url: null, colour: "#d32f2f", is_active: true, created_at: '2026-01-01' },
  { id: "party-app", name: "Action Peoples Party", abbreviation: "APP", logo_url: null, colour: "#6a1b9a", is_active: true, created_at: '2026-01-01' },
  { id: "party-sdp", name: "Social Democratic Party", abbreviation: "SDP", logo_url: null, colour: "#ea580c", is_active: true, created_at: '2026-01-01' },
  { id: "party-nnpp", name: "New Nigeria Peoples Party", abbreviation: "NNPP", logo_url: null, colour: "#7c3aed", is_active: true, created_at: '2026-01-01' },
  { id: "party-prp", name: "Peoples Redemption Party", abbreviation: "PRP", logo_url: null, colour: "#c62828", is_active: true, created_at: '2026-01-01' },
  { id: "party-ypp", name: "Young Progressives Party", abbreviation: "YPP", logo_url: null, colour: "#f57c00", is_active: true, created_at: '2026-01-01' },
  { id: "party-zlp", name: "Zenith Labour Party", abbreviation: "ZLP", logo_url: null, colour: "#37474f", is_active: true, created_at: '2026-01-01' },
  { id: "party-aa", name: "Action Alliance", abbreviation: "AA", logo_url: null, colour: "#e11d48", is_active: true, created_at: '2026-01-01' },
  { id: "party-ndc", name: "National Democratic Congress", abbreviation: "NDC", logo_url: null, colour: "#0d9488", is_active: true, created_at: '2026-01-01' },
  { id: "party-ndp", name: "National Democratic Party", abbreviation: "NDP", logo_url: null, colour: "#ca8a04", is_active: true, created_at: '2026-01-01' },
  { id: "party-nrm", name: "National Rescue Movement", abbreviation: "NRM", logo_url: null, colour: "#9333ea", is_active: true, created_at: '2026-01-01' },
];

// 1. Governorship (16 Candidates)
export const GUBERNATORIAL_CANDIDATES: CandidateStanding[] = [
  {
    id: "gov-apm",
    candidateName: "ADEKANMBI ABIMBOLA",
    runningMate: "SALAWU MUFTAU OPEN",
    partyName: "Allied Peoples Movement",
    partyAcronym: "APM",
    age: 53,
    gender: "M",
    qualifications: "FIRST SCHOOL LEAVING CERTIFICATE SSCE OAU, IFE, SSCE MASTER OF ENGINEERING",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-apc",
    candidateName: "ALLI SHARAFADEEN ABIODUN",
    runningMate: "ADEDEJI ADESOJI MICHAEL",
    partyName: "All Progressives Congress",
    partyAcronym: "APC",
    age: 63,
    gender: "M",
    qualifications: "FIRST SCHOOL LEAVING CERTIFICATE WAEC BACHELOR OF LAWS, NECO BSc ECONOMICS",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-pdp",
    candidateName: "GBOLARUMI HAZEEM OLA",
    runningMate: "ADEROJU ADEMOLA EMMANUEL",
    partyName: "Peoples Democratic Party",
    partyAcronym: "PDP",
    age: 69,
    gender: "M",
    qualifications: "FIRST SCHOOL LEAVING CERTIFICATE EST AFRICAN SENIOR SCHOOL CERTIFICATE BACHELOR OF LAW(L.L.B)",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-a",
    candidateName: "ORIYOMI HAMZAT ABDULRAHMAN",
    runningMate: "ADESOKAN TAIWO BIMPE",
    partyName: "Accord",
    partyAcronym: "A",
    age: 46,
    gender: "M",
    qualifications: "FSLC SSCE B.SC/MA, FSLC SSCE PH.D",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-lp",
    candidateName: "KAREEM THOMPSON SOLA",
    runningMate: "OLABODE SIMEON BOLAJI",
    partyName: "Labour Party",
    partyAcronym: "LP",
    age: 58,
    gender: "M",
    qualifications: "FSLC WAEC HND",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-adc",
    candidateName: "ADEGOKE TAOFEEK ADEGBOYEGA",
    runningMate: "SALAKO ADEROJU OLADAYO",
    partyName: "African Democratic Congress",
    partyAcronym: "ADC",
    age: 62,
    gender: "M",
    qualifications: "PRIMARY LEAVING CERTIFICATE WAEC BSc",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-adp",
    candidateName: "OLATUNJI KUNLE JAMES",
    runningMate: "OLANREWAJU TAOFEEK",
    partyName: "Action Democratic Party",
    partyAcronym: "ADP",
    age: 58,
    gender: "M",
    qualifications: "FSLC WAEC B.SC (HON) (Geography & Planning / MBA",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-apga",
    candidateName: "SALAMI GBOLAGADE TAJUDEEN",
    runningMate: "OYEWOLE EMMANUEL OYETAYO",
    partyName: "All Progressives Grand Alliance",
    partyAcronym: "APGA",
    age: 58,
    gender: "M",
    qualifications: "FSLC WAEC ND, HND, MBA",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-aac",
    candidateName: "OLADELE SAHEED",
    runningMate: "JAYE DAMOLA TUNRAYO",
    partyName: "African Action Congress",
    partyAcronym: "AAC",
    age: 44,
    gender: "M",
    qualifications: "BACHELOR OF ARTS",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-app",
    candidateName: "TIJANI ISMAILA AKINBOYE",
    runningMate: "FANEYE YEMISI",
    partyName: "Action Peoples Party",
    partyAcronym: "APP",
    age: 64,
    gender: "M",
    qualifications: "FIRST SCHOOL LEAVING CERTIFICATE WAEC OND",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-ndc",
    candidateName: "YUSUF AKIM ADEBOLA",
    runningMate: "OLOWOOKERE MONSURAT AYOADE",
    partyName: "National Democratic Congress",
    partyAcronym: "NDC",
    age: 57,
    gender: "M",
    qualifications: "PRIMARY SCHOOL CERTIFICATE SECONDARY SCHOOL CERTIFICATE B.SC POLITICAL SCIENCE",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-ndp",
    candidateName: "TAIWO IBIYEMI OTEGBEYE",
    runningMate: "ADENIJI SELIAT OLAJUMOKE",
    partyName: "National Democratic Party",
    partyAcronym: "NDP",
    age: 59,
    gender: "M",
    qualifications: "FIRST SCHOOL LEAVING CERTIICATE SENIOR SCHOOL CERTIFICATE B.S.C",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-nrm",
    candidateName: "AFOLABI TAOFEEK ADEMOLA",
    runningMate: "OYINOLA OLUWAKEMI TOYIN",
    partyName: "National Rescue Movement",
    partyAcronym: "NRM",
    age: 60,
    gender: "M",
    qualifications: "FSLC SSCE CIEMA USA",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-prp",
    candidateName: "YINUSA KAZEEM AYANDOYE",
    runningMate: "OLAIFA SOLA OTOLOLA",
    partyName: "Peoples Redemption Party",
    partyAcronym: "PRP",
    age: 52,
    gender: "M",
    qualifications: "FSLC SSCE IJMB",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-ypp",
    candidateName: "ADEYEMI IDOWU ADEDEJI",
    runningMate: "ADETUNJI ADENIYI TEMITOPE",
    partyName: "Young Progressives Party",
    partyAcronym: "YPP",
    age: 46,
    gender: "M",
    qualifications: "FSLC SSCE BSC",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  },
  {
    id: "gov-zlp",
    candidateName: "AZZAN WAHEED OLANREWAJU",
    runningMate: "OLADOKUN AJIBOLA JOHNSON",
    partyName: "Zenith Labour Party",
    partyAcronym: "ZLP",
    age: 66,
    gender: "M",
    qualifications: "WAEC",
    verifiedVotes: 0,
    percentageShare: 0,
    lgasLeadingCount: 0,
    verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
    evidenceSheetsCount: 0,
    lastUpdated: "Awaiting returns",
  }
];

// 2. Local Government elections: standings are by party, with no candidate names
export const LGA_PARTY_STANDINGS: CandidateStanding[] = AUTHORITATIVE_PARTIES.map((party) => ({
  id: `lg-${party.abbreviation.toLowerCase()}`,
  candidateName: party.name,
  partyName: party.name,
  partyAcronym: party.abbreviation,
  verifiedVotes: 0,
  percentageShare: 0,
  lgasLeadingCount: 0,
  verificationStatus: "VERIFIED_INDEPENDENT_TALLY",
  evidenceSheetsCount: 0,
  lastUpdated: "Awaiting returns",
}));

// Standings pool for each of the three elections (plus the old governorship alias)
export const ELECTION_CANDIDATES_MAP: Record<string, CandidateStanding[]> = {
  'elec-oyo-gov-2027': GUBERNATORIAL_CANDIDATES,
  'elec-oyo-2027': GUBERNATORIAL_CANDIDATES,
  'elec-oyo-lg-ibadan-north-2027': LGA_PARTY_STANDINGS,
  'elec-oyo-lg-saki-east-2027': LGA_PARTY_STANDINGS,
};

/**
 * Normalizes any party string (e.g. 'party-apc', 'APC', 'All Progressives Congress', 'Accord', 'party-accord')
 * to its standard uppercase acronym ('APC', 'A', 'PDP', 'LP', etc.).
 */
export function normalizePartyAcronym(input: string): string {
  if (!input) return 'IND';
  const clean = input
    .trim()
    .replace(/^party-/i, '')
    .toUpperCase();

  // Known full names and aliases mapped to standard acronyms
  const ALIAS_MAP: Record<string, string> = {
    'ACCORD': 'A',
    'ACCORD PARTY': 'A',
    'A': 'A',
    'ALL PROGRESSIVES CONGRESS': 'APC',
    'APC': 'APC',
    'PEOPLES DEMOCRATIC PARTY': 'PDP',
    'PEOPLE\'S DEMOCRATIC PARTY': 'PDP',
    'PDP': 'PDP',
    'ALLIED PEOPLES MOVEMENT': 'APM',
    'ALLIED PEOPLE\'S MOVEMENT': 'APM',
    'APM': 'APM',
    'LABOUR PARTY': 'LP',
    'LABOUR': 'LP',
    'LP': 'LP',
    'AFRICAN DEMOCRATIC CONGRESS': 'ADC',
    'ADC': 'ADC',
    'ACTION DEMOCRATIC PARTY': 'ADP',
    'ADP': 'ADP',
    'ALL PROGRESSIVES GRAND ALLIANCE': 'APGA',
    'APGA': 'APGA',
    'AFRICAN ACTION CONGRESS': 'AAC',
    'AAC': 'AAC',
    'ACTION PEOPLES PARTY': 'APP',
    'APP': 'APP',
    'SOCIAL DEMOCRATIC PARTY': 'SDP',
    'SDP': 'SDP',
    'NEW NIGERIA PEOPLES PARTY': 'NNPP',
    'NNPP': 'NNPP',
    'PEOPLES REDEMPTION PARTY': 'PRP',
    'PRP': 'PRP',
    'YOUNG PROGRESSIVES PARTY': 'YPP',
    'YPP': 'YPP',
    'ZENITH LABOUR PARTY': 'ZLP',
    'ZLP': 'ZLP',
    'ACTION ALLIANCE': 'AA',
    'AA': 'AA',
    'NATIONAL DEMOCRATIC CONGRESS': 'NDC',
    'NDC': 'NDC',
    'NATIONAL DEMOCRATIC PARTY': 'NDP',
    'NDP': 'NDP',
    'NATIONAL RESCUE MOVEMENT': 'NRM',
    'NRM': 'NRM',
  };

  return ALIAS_MAP[clean] || clean;
}

/**
 * Returns the standings pool for an election: candidates for the governorship,
 * parties for a Local Government election.
 */
export function getCandidatesForElectionType(
  electionType?: string,
  context?: { electionId?: string }
): CandidateStanding[] {
  const byId = context?.electionId ? ELECTION_CANDIDATES_MAP[context.electionId] : undefined;
  if (byId) return byId;
  return (electionType || '').toUpperCase().includes('LOCAL_GOVERNMENT')
    ? LGA_PARTY_STANDINGS
    : GUBERNATORIAL_CANDIDATES;
}

/**
 * Resolves a party identifier into its statutory Party and Candidate models.
 * Automatically matches party acronym to the authoritative candidate contesting this election.
 */
export function resolvePartyAndCandidate(
  partyInput: string,
  candidatePool: CandidateStanding[],
  electionType: string = 'GOVERNORSHIP',
  candidateNameOverride?: string,
  electionId: string = 'elec-oyo-gov-2027'
): {
  party: Party;
  candidate: Candidate;
  candidateStanding?: CandidateStanding;
} {
  const partyAcronym = normalizePartyAcronym(partyInput);

  // 1. Find Authoritative Party
  const partyObj = AUTHORITATIVE_PARTIES.find(
    (p) => p.abbreviation.toUpperCase() === partyAcronym.toUpperCase()
  );
  const partyColour = partyObj?.colour || '#1e40af';
  const partyName = partyObj?.name || partyAcronym;
  const partyId = `party-${partyAcronym.toLowerCase()}`;

  const resolvedParty: Party = {
    id: partyId,
    name: partyName,
    abbreviation: partyAcronym,
    colour: partyColour,
    logo_url: null,
    is_active: true,
    created_at: '2026-01-01',
  };

  // 2. Find Authoritative Candidate in the pool for this election
  const matchedStanding = candidatePool.find(
    (c) =>
      c.partyAcronym.toUpperCase() === partyAcronym.toUpperCase() ||
      c.partyName.toLowerCase() === partyInput.toLowerCase()
  );

  const fullName = candidateNameOverride?.trim() || matchedStanding?.candidateName || `${partyAcronym} Flagbearer`;
  const candId = matchedStanding?.id || `cand-${partyAcronym.toLowerCase()}`;

  const isLgaRace = electionType.includes('LOCAL_GOVERNMENT');

  const resolvedCandidate: Candidate = {
    id: candId,
    election_id: electionId,
    party_id: partyId,
    full_name: isLgaRace ? partyName : fullName,
    position: isLgaRace ? 'Chairman' : 'Governor',
    photo_url: matchedStanding?.photoUrl || null,
    is_active: true,
    created_at: '2026-01-01',
    party: resolvedParty,
  };

  return {
    party: resolvedParty,
    candidate: resolvedCandidate,
    candidateStanding: matchedStanding,
  };
}


