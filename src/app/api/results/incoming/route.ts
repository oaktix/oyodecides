import { NextRequest, NextResponse } from 'next/server';
import { Result, ResultEntry, ElectionType, ReportStatus, VerificationLevel } from '@/types';
import { OYO_LGAS } from '@/data/oyo-data';
import { getCandidatesForElectionType, resolvePartyAndCandidate } from '@/data/authoritative-candidates';
import { addIncomingResults } from '@/lib/results/server-store';
import { getElectionMode, getElectionScope, getSubmissionStatus, getSubmissionWindow, isLgaElection, normalizeElectionId, GOVERNORSHIP_ELECTION_ID, LGA_ELECTION_IDS } from '@/lib/results/active-election';
import { findPollingUnitByCode } from '@/lib/server/accounts';
import { electionNow, getElectionModes } from '@/lib/server/election-modes';
import { saveResult } from '@/lib/server/results-repo';

export interface IncomingPUResultPayload {
  external_id?: string;
  election_type?: ElectionType | string;
  election_id?: string;
  pu_code: string;
  pu_name: string;
  ward_code?: string;
  ward_name: string;
  lga_code?: string;
  lga_name: string;
  registered_voters?: number;
  accredited_voters?: number;
  valid_votes?: number;
  invalid_votes?: number;
  total_votes_cast?: number;
  votes: Array<{
    party: string;
    candidate_name?: string;
    votes: number;
  }>;
  submitted_at?: string;
  source_platform?: string;
}

export async function POST(req: NextRequest) {
  try {
    // Optional API key authorization check
    const apiKey = req.headers.get('x-api-key') || req.headers.get('authorization')?.replace('Bearer ', '');
    const configuredKey = process.env.EXTERNAL_RESULTS_API_KEY;

    if (!configuredKey || apiKey !== configuredKey) {
      return NextResponse.json(
        { error: 'Unauthorized: Invalid or missing API key header (x-api-key)' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const items: IncomingPUResultPayload[] = Array.isArray(body) ? body : [body];

    if (!items.length) {
      return NextResponse.json(
        { error: 'Empty payload: Expected single result object or array of result objects' },
        { status: 400 }
      );
    }

    const modes = await getElectionModes();
    const processedResults: Result[] = [];

    for (const item of items) {
      if (!item.pu_code || !item.pu_name || !item.lga_name || !item.ward_name || !item.votes) {
        return NextResponse.json(
          {
            error: 'Missing required fields: pu_code, pu_name, lga_name, ward_name, and votes are mandatory',
            rejected_item: item,
          },
          { status: 422 }
        );
      }

      // 1. Math audit validation
      const calculatedValid = item.votes.reduce((acc, curr) => acc + (Number(curr.votes) || 0), 0);
      const validVotes = item.valid_votes !== undefined ? Number(item.valid_votes) : calculatedValid;
      const invalidVotes = item.invalid_votes !== undefined ? Number(item.invalid_votes) : 0;
      const totalVotesCast = item.total_votes_cast !== undefined ? Number(item.total_votes_cast) : (validVotes + invalidVotes);
      const accreditedVoters = item.accredited_voters !== undefined ? Number(item.accredited_voters) : totalVotesCast;
      const registeredVoters = item.registered_voters !== undefined ? Number(item.registered_voters) : Math.max(accreditedVoters * 1.5, 750);

      // Check for discrepancies
      const mathMismatch = (validVotes + invalidVotes !== totalVotesCast) || (calculatedValid !== validVotes);
      const overAccreditation = totalVotesCast > accreditedVoters;
      const hasDiscrepancy = mathMismatch || overAccreditation;

      let discrepancyNotes: string | null = null;
      if (mathMismatch) {
        discrepancyNotes = `Math mismatch: Valid (${validVotes}) + Invalid (${invalidVotes}) does not equal Total Cast (${totalVotesCast}). Sum of votes is ${calculatedValid}.`;
      } else if (overAccreditation) {
        discrepancyNotes = `Over-accreditation: Total votes cast (${totalVotesCast}) exceeds BVAS accredited voters (${accreditedVoters}).`;
      }

      // 2. The polling unit code decides the ward and LGA
      const matchedPu = findPollingUnitByCode(item.pu_code);
      if (!matchedPu) {
        return NextResponse.json(
          { error: `Unknown polling unit code: ${item.pu_code}`, rejected_item: item },
          { status: 422 }
        );
      }
      const matchedLga = OYO_LGAS.find((l) => l.id === matchedPu.lga_id)!;

      const resultId = `res-ext-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

      // 3. Resolve the election: explicit ID, then explicit type, then polling unit LGA and date
      let electionId: string | null;
      if (item.election_id) {
        electionId = normalizeElectionId(item.election_id);
      } else if (item.election_type) {
        electionId = item.election_type.toUpperCase().includes('LOCAL_GOVERNMENT')
          ? LGA_ELECTION_IDS[matchedPu.lga_id] ?? null
          : item.election_type.toUpperCase() === 'GOVERNORSHIP'
            ? GOVERNORSHIP_ELECTION_ID
            : null;
      } else {
        const status = getSubmissionStatus(matchedPu.lga_id, modes, true, electionNow());
        electionId = status.open ? status.electionId : null;
      }

      const isKnownElection =
        electionId === GOVERNORSHIP_ELECTION_ID ||
        (isLgaElection(electionId) && LGA_ELECTION_IDS[matchedPu.lga_id] === electionId);
      if (!electionId || !isKnownElection) {
        return NextResponse.json(
          { error: `No matching election for ${item.pu_code} (${matchedLga.name} LGA)`, rejected_item: item },
          { status: 422 }
        );
      }

      const isTraining = getElectionMode(electionId, modes) === 'training';
      const opensAt = getSubmissionWindow(getElectionScope(electionId)).opensAt;
      if (!isTraining && electionNow() < opensAt) {
        return NextResponse.json({ error: 'This election is not open for results yet', rejected_item: item }, { status: 409 });
      }

      const electionType: ElectionType = isLgaElection(electionId)
        ? 'LOCAL_GOVERNMENT_CHAIRMANSHIP'
        : 'GOVERNORSHIP';
      const candidatePool = getCandidatesForElectionType(electionType, { electionId });

      // Construct Result Entries for Candidates / Parties with accurate party-to-candidate matching
      const entries: ResultEntry[] = item.votes.map((v, idx) => {
        const resolved = resolvePartyAndCandidate(
          v.party,
          candidatePool,
          electionType,
          v.candidate_name,
          electionId
        );

        return {
          id: `re-${resultId}-${idx + 1}`,
          result_id: resultId,
          candidate_id: resolved.candidate.id,
          party_id: resolved.party.id,
          votes: Number(v.votes) || 0,
          created_at: new Date().toISOString(),
          candidate: resolved.candidate,
          party: resolved.party,
        };
      });

      // 4. Construct Full Result Record
      const resultRecord: Result = {
        id: resultId,
        is_training: isTraining,
        idempotency_key: `ext-${item.external_id || resultId}`,
        agent_id: 'api-feed-external',
        election_id: electionId,
        polling_unit_id: matchedPu.id,
        assignment_id: 'api-feed',
        accredited_voters: accreditedVoters,
        total_votes_cast: totalVotesCast,
        valid_votes: validVotes,
        invalid_votes: invalidVotes,
        selfie_url: null,
        selfie_cloudinary_id: null,
        result_sheet_url: null, // Image comes from reviewer later as requested!
        result_sheet_cloudinary_id: null,
        latitude: null,
        longitude: null,
        location_available: false,
        device_timestamp: item.submitted_at || new Date().toISOString(),
        server_received_at: new Date().toISOString(),
        status: (hasDiscrepancy ? 'UNDER_REVIEW' : 'SUBMITTED') as ReportStatus,
        verification_level: 'AGENT_REPORTED' as VerificationLevel, // Awaiting reviewer approval
        has_mathematical_discrepancy: hasDiscrepancy,
        discrepancy_explanation: discrepancyNotes,
        is_consistent_with_other_agents: true,
        ai_analysis: {
          ocr_match: null,
          source_platform: item.source_platform || 'External Partner API',
          external_id: item.external_id || null,
          bvas_accredited_check: overAccreditation
            ? `FAIL: ${totalVotesCast} votes cast > ${accreditedVoters} accredited`
            : `PASS: ${accreditedVoters} accredited voters`,
          math_audit: mathMismatch
            ? `MISMATCH: valid(${validVotes}) + invalid(${invalidVotes}) != total(${totalVotesCast})`
            : `BALANCED: ${validVotes} valid + ${invalidVotes} invalid = ${totalVotesCast}`,
        },
        reviewer_notes: hasDiscrepancy ? 'Flagged automatically for Reviewer audit.' : null,
        reviewed_by: null,
        reviewed_at: null,
        published_at: null,
        published_by: null,
        revision_number: 1,
        is_latest_revision: true,
        previous_revision_id: null,
        sync_status: 'SYNCED',
        created_at: item.submitted_at || new Date().toISOString(),
        updated_at: new Date().toISOString(),
        polling_unit: matchedPu,
        entries: entries,
      };

      // 5. Persist. A result already received for this polling unit is never overwritten here.
      const outcome = await saveResult(resultRecord);
      if (outcome.conflict) {
        return NextResponse.json(
          { error: `A result already exists for ${item.pu_code}`, accepted: processedResults.length, rejected_item: item },
          { status: 409 }
        );
      }

      processedResults.push(resultRecord);
    }

    // Broadcast newly ingested results to all live clients across the website in real time
    if (processedResults.length > 0) {
      addIncomingResults(processedResults);
    }

    return NextResponse.json({
      success: true,
      count: processedResults.length,
      message: `Successfully received ${processedResults.length} polling unit result(s) from external platform. Dispatched to Reviewer's Desk.`,
      results: processedResults,
    });
  } catch (err: any) {
    console.error('Error handling incoming PU results:', err);
    return NextResponse.json(
      { error: 'Internal Server Error while ingesting PU results', details: err?.message || String(err) },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    endpoint: '/api/results/incoming',
    description: 'External API Ingestion endpoint for Polling Unit Results',
    method: 'POST',
    authentication: 'Required header: x-api-key or Bearer token',
    samplePayload: {
      pu_code: '30/14/01/002',
      pu_name: 'Court of Appeal Gate',
      ward_name: 'Ward 01 (N1 - Agodi/Secretariat)',
      ward_code: '01',
      lga_name: 'Ibadan North',
      lga_code: '14',
      election_type: 'GOVERNORSHIP',
      registered_voters: 750,
      accredited_voters: 486,
      valid_votes: 470,
      invalid_votes: 16,
      total_votes_cast: 486,
      votes: [
        { party: 'APM', candidate_name: 'Adeleke Michael', votes: 206 },
        { party: 'APC', candidate_name: 'Teslim Folarin', votes: 154 },
        { party: 'PDP', candidate_name: 'Seyi Makinde', votes: 72 },
        { party: 'A', candidate_name: 'Waheed Adelabu', votes: 28 },
        { party: 'LP', candidate_name: 'Tawfiq Akinwale', votes: 10 }
      ],
      source_platform: 'External Election Platform Feed'
    }
  });
}
