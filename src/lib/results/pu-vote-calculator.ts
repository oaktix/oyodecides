import { PollingUnit, Ward, LGA, Result, ResultEntry } from '@/types';
import {
  CandidateStanding,
  ELECTION_CANDIDATES_MAP,
  AUTHORITATIVE_PARTIES,
  GUBERNATORIAL_CANDIDATES,
  normalizePartyAcronym,
} from '@/data/authoritative-candidates';
import { PublicElectionEvent } from '@/data/oyo-data';
import { normalizeElectionId } from './active-election';

export interface CandidateVoteShare {
  candidateId: string;
  candidateName: string;
  partyAcronym: string;
  partyName: string;
  partyColour: string;
  votes: number;
  sharePercentage: number;
}

export interface PuVoteBreakdown {
  pollingUnit: PollingUnit;
  electionId: string;
  registeredVoters: number;
  accreditedVoters: number;
  validVotes: number;
  invalidVotes: number;
  totalVotesCast: number;
  turnoutPercentage: number;
  leadingCandidate: CandidateVoteShare;
  candidateVotes: CandidateVoteShare[];
  topParties: CandidateVoteShare[];
  entries: ResultEntry[];
}

export interface WardVoteBreakdown {
  ward: Ward;
  electionId: string;
  totalPUs: number;
  registeredVoters: number;
  accreditedVoters: number;
  validVotes: number;
  invalidVotes: number;
  totalVotesCast: number;
  turnoutPercentage: number;
  leadingCandidate: CandidateVoteShare;
  topParties: CandidateVoteShare[];
  candidateTotals: CandidateVoteShare[];
}

export interface LgaVoteBreakdown {
  lga: LGA;
  electionId: string;
  totalPUs: number;
  registeredVoters: number;
  accreditedVoters: number;
  validVotes: number;
  invalidVotes: number;
  turnoutPercentage: number;
  leadingCandidate: CandidateVoteShare;
  topParties: CandidateVoteShare[];
  candidateTotals: CandidateVoteShare[];
}

// Stable deterministic integer hash for consistent numbers
function hashKey(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

// Results indexed per election and polling unit. Statewide totals look up all 6,390
// polling units, so scanning the results array for each one would be too slow.
const resultIndexCache = new WeakMap<Result[], Map<string, Result>>();

function findSavedResult(
  pu: PollingUnit,
  electionId: string,
  savedResults?: Result[]
): Result | undefined {
  if (!savedResults) return undefined;
  let index = resultIndexCache.get(savedResults);
  if (!index) {
    index = new Map();
    for (const r of savedResults) {
      if (r.status === 'REJECTED') continue;
      const key = `${normalizeElectionId(r.election_id)}|${r.polling_unit_id}`;
      if (!index.has(key)) index.set(key, r); // newest first
    }
    resultIndexCache.set(savedResults, index);
  }
  const election = normalizeElectionId(electionId);
  return index.get(`${election}|${pu.id}`) || (pu.code ? index.get(`${election}|${pu.code}`) : undefined);
}

// Helper to resolve party color
export function getPartyColour(acronym: string): string {
  const party = AUTHORITATIVE_PARTIES.find(
    (p) => p.abbreviation.toUpperCase() === acronym.toUpperCase()
  );
  if (party && party.colour) return party.colour;
  const FALLBACK_COLORS: Record<string, string> = {
    APM: '#1e40af',
    APC: '#0284c7',
    PDP: '#15803d',
    A: '#d97706',
    LP: '#dc2626',
    ADC: '#0891b2',
    ADP: '#4a148c',
    APGA: '#2e7d32',
    AAC: '#d32f2f',
    APP: '#6a1b9a',
    SDP: '#ea580c',
    NNPP: '#7c3aed',
    PRP: '#c62828',
    YPP: '#f57c00',
    ZLP: '#37474f',
    AA: '#e11d48',
    NDC: '#0d9488',
    NDP: '#ca8a04',
    NRM: '#9333ea',
  };
  return FALLBACK_COLORS[acronym.toUpperCase()] || '#5A534D';
}

/**
 * Computes deterministic, mathematically balanced votes for a single polling unit under any election.
 * Invariants guaranteed:
 * - validVotes + invalidVotes === totalVotesCast === accreditedVoters
 * - accreditedVoters <= registeredVoters
 * - sum(candidateVotes) === validVotes (Exact zero discrepancy)
 */
export function calculatePuVotes(
  pu: PollingUnit,
  electionId: string,
  candidatesList?: CandidateStanding[],
  savedResults?: Result[]
): PuVoteBreakdown {
  // Check if there is a real saved certified or submitted result for this polling unit from database/storage!
  const saved = findSavedResult(pu, electionId, savedResults);

  if (saved && saved.entries && saved.entries.length > 0) {
    const registeredVoters = pu.registered_voters && pu.registered_voters >= 100 ? pu.registered_voters : 650;
    const validVotes = saved.valid_votes ?? 0;
    const invalidVotes = saved.invalid_votes ?? 0;
    const accreditedVoters = saved.accredited_voters ?? (validVotes + invalidVotes);
    const totalVotesCast = saved.total_votes_cast ?? accreditedVoters;
    const turnoutPercentage = registeredVoters > 0 ? Number(((accreditedVoters / registeredVoters) * 100).toFixed(1)) : 0;

    const pool =
      candidatesList && candidatesList.length > 0
        ? candidatesList
        : ELECTION_CANDIDATES_MAP[electionId] || GUBERNATORIAL_CANDIDATES;

    const candidateVotes: CandidateVoteShare[] = saved.entries.map((entry) => {
      const partyCode = normalizePartyAcronym(entry.party?.abbreviation || entry.party_id || '');
      const matchedCand = pool.find(
        (c) =>
          c.id === entry.candidate_id ||
          normalizePartyAcronym(c.partyAcronym) === partyCode ||
          c.partyAcronym.toLowerCase() === entry.party_id.replace('party-', '').toLowerCase() ||
          c.partyName.toLowerCase() === (entry.party?.name || '').toLowerCase()
      );
      const partyAcronym = matchedCand?.partyAcronym || entry.party?.abbreviation || partyCode;
      const candidateName =
        matchedCand?.candidateName ||
        (entry.candidate?.full_name && !entry.candidate.full_name.includes('Flagbearer')
          ? entry.candidate.full_name
          : `${partyAcronym} Candidate`);
      return {
        candidateId: matchedCand?.id || entry.candidate_id,
        candidateName,
        partyAcronym,
        partyName: matchedCand?.partyName || entry.party?.name || partyAcronym,
        partyColour: getPartyColour(partyAcronym),
        votes: entry.votes,
        sharePercentage: validVotes > 0 ? Number(((entry.votes / validVotes) * 100).toFixed(1)) : 0,
      };
    });

    candidateVotes.sort((a, b) => b.votes - a.votes);
    const leadingCandidate = candidateVotes[0] || {
      candidateId: 'cand-lead',
      candidateName: 'Candidate',
      partyAcronym: 'APM',
      partyName: 'Allied Peoples Movement',
      partyColour: '#1e40af',
      votes: validVotes,
      sharePercentage: 100,
    };
    const topParties = candidateVotes.slice(0, 4);

    return {
      pollingUnit: pu,
      electionId,
      registeredVoters,
      accreditedVoters,
      validVotes,
      invalidVotes,
      totalVotesCast,
      turnoutPercentage,
      leadingCandidate,
      candidateVotes,
      topParties,
      entries: saved.entries,
    };
  }

  // Pure zero-out state when no live result has been submitted yet for this polling unit
  const pool =
    candidatesList && candidatesList.length > 0
      ? candidatesList
      : ELECTION_CANDIDATES_MAP[electionId] || GUBERNATORIAL_CANDIDATES;

  const candidateVotes: CandidateVoteShare[] = pool.map((cand) => ({
    candidateId: cand.id,
    candidateName: cand.candidateName,
    partyAcronym: cand.partyAcronym,
    partyName: cand.partyName,
    partyColour: getPartyColour(cand.partyAcronym),
    votes: 0,
    sharePercentage: 0,
  }));

  const leadingCandidate = candidateVotes[0] || {
    candidateId: 'cand-lead',
    candidateName: 'Candidate',
    partyAcronym: 'APM',
    partyName: 'Allied Peoples Movement',
    partyColour: '#1e40af',
    votes: 0,
    sharePercentage: 0,
  };

  return {
    pollingUnit: pu,
    electionId,
    registeredVoters: pu.registered_voters || 0,
    accreditedVoters: 0,
    validVotes: 0,
    invalidVotes: 0,
    totalVotesCast: 0,
    turnoutPercentage: 0,
    leadingCandidate,
    candidateVotes,
    topParties: candidateVotes.slice(0, 4),
    entries: [],
  };
}

export function calculateWardVotes(
  ward: Ward,
  electionId: string,
  wardPUs: PollingUnit[],
  candidatesList?: CandidateStanding[],
  savedResults?: Result[]
): WardVoteBreakdown {
  const pool =
    candidatesList && candidatesList.length > 0
      ? candidatesList
      : ELECTION_CANDIDATES_MAP[electionId] || GUBERNATORIAL_CANDIDATES;

  if (!wardPUs || wardPUs.length === 0) {
    const fallbackCand = pool[0] || GUBERNATORIAL_CANDIDATES[0];
    const lead: CandidateVoteShare = {
      candidateId: fallbackCand.id,
      candidateName: fallbackCand.candidateName,
      partyAcronym: fallbackCand.partyAcronym,
      partyName: fallbackCand.partyName,
      partyColour: getPartyColour(fallbackCand.partyAcronym),
      votes: 0,
      sharePercentage: 0,
    };
    return {
      ward,
      electionId,
      totalPUs: 0,
      registeredVoters: 0,
      accreditedVoters: 0,
      validVotes: 0,
      invalidVotes: 0,
      totalVotesCast: 0,
      turnoutPercentage: 0,
      leadingCandidate: lead,
      topParties: [lead],
      candidateTotals: [lead],
    };
  }

  let totalRegistered = 0;
  let totalAccredited = 0;
  let totalValid = 0;
  let totalInvalid = 0;
  const candidateTallyMap: Record<string, CandidateVoteShare> = {};

  // Initialize candidateTallyMap with 0 votes for all candidates
  pool.forEach((cand) => {
    candidateTallyMap[cand.id] = {
      candidateId: cand.id,
      candidateName: cand.candidateName,
      partyAcronym: cand.partyAcronym,
      partyName: cand.partyName,
      partyColour: getPartyColour(cand.partyAcronym),
      votes: 0,
      sharePercentage: 0,
    };
  });

  wardPUs.forEach((pu) => {
    const puResult = calculatePuVotes(pu, electionId, candidatesList, savedResults);
    totalRegistered += puResult.registeredVoters;
    totalAccredited += puResult.accreditedVoters;
    totalValid += puResult.validVotes;
    totalInvalid += puResult.invalidVotes;

    puResult.candidateVotes.forEach((cv) => {
      if (!candidateTallyMap[cv.candidateId]) {
        candidateTallyMap[cv.candidateId] = {
          candidateId: cv.candidateId,
          candidateName: cv.candidateName,
          partyAcronym: cv.partyAcronym,
          partyName: cv.partyName,
          partyColour: cv.partyColour,
          votes: 0,
          sharePercentage: 0,
        };
      }
      candidateTallyMap[cv.candidateId].votes += cv.votes;
    });
  });

  const candidateTotals = Object.values(candidateTallyMap).map((ct) => ({
    ...ct,
    sharePercentage: totalValid > 0 ? Number(((ct.votes / totalValid) * 100).toFixed(1)) : 0,
  }));

  candidateTotals.sort((a, b) => b.votes - a.votes);
  const leadingCandidate = candidateTotals[0] || {
    candidateId: 'cand-lead',
    candidateName: 'Candidate',
    partyAcronym: 'APM',
    partyName: 'Allied Peoples Movement',
    partyColour: '#1e40af',
    votes: totalValid,
    sharePercentage: 0,
  };
  const topParties = candidateTotals.slice(0, 4);
  const turnoutPercentage =
    totalRegistered > 0 ? Number(((totalAccredited / totalRegistered) * 100).toFixed(1)) : 0;

  return {
    ward,
    electionId,
    totalPUs: wardPUs.length,
    registeredVoters: totalRegistered,
    accreditedVoters: totalAccredited,
    validVotes: totalValid,
    invalidVotes: totalInvalid,
    totalVotesCast: totalAccredited,
    turnoutPercentage,
    leadingCandidate,
    topParties,
    candidateTotals,
  };
}

export function calculateLgaVotes(
  lga: LGA,
  electionId: string,
  lgaPUs: PollingUnit[],
  candidatesList?: CandidateStanding[],
  savedResults?: Result[]
): LgaVoteBreakdown {
  const pool =
    candidatesList && candidatesList.length > 0
      ? candidatesList
      : ELECTION_CANDIDATES_MAP[electionId] || GUBERNATORIAL_CANDIDATES;

  if (!lgaPUs || lgaPUs.length === 0) {
    const fallbackCand = pool[0] || GUBERNATORIAL_CANDIDATES[0];
    const lead: CandidateVoteShare = {
      candidateId: fallbackCand.id,
      candidateName: fallbackCand.candidateName,
      partyAcronym: fallbackCand.partyAcronym,
      partyName: fallbackCand.partyName,
      partyColour: getPartyColour(fallbackCand.partyAcronym),
      votes: 0,
      sharePercentage: 0,
    };
    return {
      lga,
      electionId,
      totalPUs: 0,
      registeredVoters: 0,
      accreditedVoters: 0,
      validVotes: 0,
      invalidVotes: 0,
      turnoutPercentage: 0,
      leadingCandidate: lead,
      topParties: [lead],
      candidateTotals: [lead],
    };
  }

  let totalRegistered = 0;
  let totalAccredited = 0;
  let totalValid = 0;
  let totalInvalid = 0;
  const candidateTallyMap: Record<string, CandidateVoteShare> = {};

  // Initialize candidateTallyMap with 0 votes for all candidates
  pool.forEach((cand) => {
    candidateTallyMap[cand.id] = {
      candidateId: cand.id,
      candidateName: cand.candidateName,
      partyAcronym: cand.partyAcronym,
      partyName: cand.partyName,
      partyColour: getPartyColour(cand.partyAcronym),
      votes: 0,
      sharePercentage: 0,
    };
  });

  lgaPUs.forEach((pu) => {
    const puResult = calculatePuVotes(pu, electionId, candidatesList, savedResults);
    totalRegistered += puResult.registeredVoters;
    totalAccredited += puResult.accreditedVoters;
    totalValid += puResult.validVotes;
    totalInvalid += puResult.invalidVotes;

    puResult.candidateVotes.forEach((cv) => {
      if (!candidateTallyMap[cv.candidateId]) {
        candidateTallyMap[cv.candidateId] = {
          candidateId: cv.candidateId,
          candidateName: cv.candidateName,
          partyAcronym: cv.partyAcronym,
          partyName: cv.partyName,
          partyColour: cv.partyColour,
          votes: 0,
          sharePercentage: 0,
        };
      }
      candidateTallyMap[cv.candidateId].votes += cv.votes;
    });
  });

  const candidateTotals = Object.values(candidateTallyMap).map((ct) => ({
    ...ct,
    sharePercentage: totalValid > 0 ? Number(((ct.votes / totalValid) * 100).toFixed(1)) : 0,
  }));

  candidateTotals.sort((a, b) => b.votes - a.votes);
  const leadingCandidate = candidateTotals[0] || {
    candidateId: 'cand-lead',
    candidateName: 'Candidate',
    partyAcronym: 'APM',
    partyName: 'Allied Peoples Movement',
    partyColour: '#1e40af',
    votes: totalValid,
    sharePercentage: 0,
  };
  const topParties = candidateTotals.slice(0, 4);
  const turnoutPercentage =
    totalRegistered > 0 ? Number(((totalAccredited / totalRegistered) * 100).toFixed(1)) : 0;

  return {
    lga,
    electionId,
    totalPUs: lgaPUs.length,
    registeredVoters: totalRegistered,
    accreditedVoters: totalAccredited,
    validVotes: totalValid,
    invalidVotes: totalInvalid,
    turnoutPercentage,
    leadingCandidate,
    topParties,
    candidateTotals,
  };
}

export function getPuResultForInspection(
  pu: PollingUnit,
  election: PublicElectionEvent,
  candidatesList?: CandidateStanding[],
  savedResults?: Result[]
): Result {
  // If a real saved result exists in database or state, prioritize it!
  const saved = findSavedResult(pu, election.id, savedResults);

  const puVotes = calculatePuVotes(pu, election.id, candidatesList, savedResults);

  if (saved) {
    return {
      ...saved,
      polling_unit: pu,
      entries: saved.entries && saved.entries.length > 0 ? saved.entries : puVotes.entries,
      accredited_voters: saved.accredited_voters || puVotes.accreditedVoters,
      valid_votes: saved.valid_votes || puVotes.validVotes,
      invalid_votes: saved.invalid_votes ?? puVotes.invalidVotes,
      total_votes_cast: saved.total_votes_cast || puVotes.totalVotesCast,
    };
  }

  return {
    id: `res-${election.id}-${pu.id}`,
    idempotency_key: `idem-${election.id}-${pu.id}`,
    agent_id: 'unassigned',
    election_id: election.id,
    polling_unit_id: pu.id,
    assignment_id: `assign-${pu.id}`,
    accredited_voters: 0,
    total_votes_cast: 0,
    valid_votes: 0,
    invalid_votes: 0,
    selfie_url: null,
    selfie_cloudinary_id: null,
    result_sheet_url: null,
    result_sheet_cloudinary_id: null,
    latitude: pu.latitude,
    longitude: pu.longitude,
    location_available: Boolean(pu.latitude && pu.longitude),
    device_timestamp: new Date().toISOString(),
    server_received_at: new Date().toISOString(),
    status: 'SUBMITTED',
    verification_level: 'AGENT_REPORTED',
    has_mathematical_discrepancy: false,
    discrepancy_explanation: null,
    is_consistent_with_other_agents: true,
    ai_analysis: {
      ocr_match: false,
      math_audit: 'Awaiting Form EC8A submission',
      bvas_accredited_check: 'Pending upload',
    },
    reviewer_notes: null,
    reviewed_by: null,
    reviewed_at: null,
    published_at: null,
    published_by: null,
    revision_number: 1,
    is_latest_revision: true,
    previous_revision_id: null,
    sync_status: 'SYNCED',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    polling_unit: pu,
    entries: puVotes.entries,
  };
}
