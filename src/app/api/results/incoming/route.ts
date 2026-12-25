import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { Result, ResultEntry, ElectionType, ReportStatus, VerificationLevel, PollingUnit, Candidate, Party } from '@/types';
import { OYO_LGAS, OYO_WARDS, OYO_POLLING_UNITS, MOCK_PARTIES, MOCK_CANDIDATES } from '@/data/oyo-data';
import { getCandidatesForElectionType, resolvePartyAndCandidate } from '@/data/authoritative-candidates';
import { createClient as createServerClient } from '@/lib/supabase/server';
import { addIncomingResults } from '@/lib/results/server-store';
import { getElectionForLga, isLgaElection, normalizeElectionId, GOVERNORSHIP_ELECTION_ID, LGA_ELECTION_IDS } from '@/lib/results/active-election';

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

    if (configuredKey && apiKey !== configuredKey) {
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

      // 2. Resolve LGA, Ward, PU from existing data or create matching reference
      const matchedLga = OYO_LGAS.find(
        (l) =>
          l.name.toLowerCase() === item.lga_name.toLowerCase() ||
          (item.lga_code && l.code?.toLowerCase() === item.lga_code.toLowerCase())
      ) || OYO_LGAS[0];

      const matchedWard = OYO_WARDS.find(
        (w) =>
          w.name.toLowerCase().includes(item.ward_name.toLowerCase()) ||
          (item.ward_code && w.code?.toLowerCase() === item.ward_code.toLowerCase())
      ) || {
        id: `ward-ext-${item.ward_code || '01'}`,
        lga_id: matchedLga.id,
        name: item.ward_name,
        code: item.ward_code || '01',
        created_at: new Date().toISOString(),
      };

      const matchedPu: PollingUnit = OYO_POLLING_UNITS.find(
        (p) =>
          p.delimitation_code?.toLowerCase() === item.pu_code.toLowerCase() ||
          p.code?.toLowerCase() === item.pu_code.toLowerCase()
      ) || {
        id: `pu-ext-${item.pu_code.replace(/[^a-zA-Z0-9]/g, '-')}`,
        ward_id: matchedWard.id,
        lga_id: matchedLga.id,
        state_id: 'state-oyo',
        federal_constituency_id: null,
        senatorial_district_id: matchedLga.senatorial_district_id || null,
        name: item.pu_name,
        code: item.pu_code,
        delimitation_code: item.pu_code,
        address: `${item.pu_name}, ${item.ward_name}, ${item.lga_name}`,
        latitude: null,
        longitude: null,
        registered_voters: registeredVoters,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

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
        electionId = getElectionForLga(matchedPu.lga_id)?.electionId ?? null;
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
        idempotency_key: `ext-${item.pu_code}-${electionType}`,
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

      // 5. If Supabase is active, persist to database
      try {
        const supabase = await createServerClient();
        if (supabase) {
          await supabase.from('results').insert({
            id: resultRecord.id,
            idempotency_key: resultRecord.idempotency_key,
            agent_id: resultRecord.agent_id,
            election_id: resultRecord.election_id,
            polling_unit_id: resultRecord.polling_unit_id,
            accredited_voters: resultRecord.accredited_voters,
            total_votes_cast: resultRecord.total_votes_cast,
            valid_votes: resultRecord.valid_votes,
            invalid_votes: resultRecord.invalid_votes,
            status: resultRecord.status,
            verification_level: resultRecord.verification_level,
            has_mathematical_discrepancy: resultRecord.has_mathematical_discrepancy,
            discrepancy_explanation: resultRecord.discrepancy_explanation,
            ai_analysis: resultRecord.ai_analysis,
            created_at: resultRecord.created_at,
          });

          // Insert entries
          for (const ent of entries) {
            await supabase.from('result_entries').insert({
              id: ent.id,
              result_id: ent.result_id,
              candidate_id: ent.candidate_id,
              party_id: ent.party_id,
              votes: ent.votes,
            });
          }
        }
      } catch (dbErr) {
        console.warn('Note: Supabase persistence skipped or not configured in environment:', dbErr);
      }

      processedResults.push(resultRecord);
    }

    // Broadcast newly ingested results to all live clients across the website in real time
    if (processedResults.length > 0) {
      addIncomingResults(processedResults);
    }

    // Also persist to system_settings.live_submitted_results so fetchResults() can read them
    try {
      const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
      );
      const { data: existing } = await supabaseAdmin
        .from('system_settings')
        .select('value')
        .eq('key', 'live_submitted_results')
        .maybeSingle();
      const current: Result[] = Array.isArray(existing?.value) ? existing.value : [];
      const next = [...processedResults, ...current];
      await supabaseAdmin.from('system_settings').upsert(
        { key: 'live_submitted_results', value: next, updated_at: new Date().toISOString() },
        { onConflict: 'key' },
      );
    } catch (err) {
      console.warn('[incoming] failed to persist to system_settings:', err);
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
    authentication: 'Optional Header: x-api-key or Bearer Token',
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
