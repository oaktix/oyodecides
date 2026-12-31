import { NextRequest, NextResponse } from 'next/server';
import type { Result } from '@/types';
import { AUTHORITATIVE_PARTIES, contestingParties, normalizePartyAcronym } from '@/data/authoritative-candidates';
import {
  getElectionMode,
  getEntryBlock,
  getSubmissionStatus,
  normalizeElectionId,
  type ElectionModes,
} from '@/lib/results/active-election';
import { isApprovedResult, isPartnerResult } from '@/lib/results/status';
import { coversLga, puById } from '@/lib/server/accounts';
import { electionNow, getElectionModes } from '@/lib/server/election-modes';
import { actorFrom, cleanEvidence, type EvidenceActor } from '@/lib/server/evidence';
import {
  deleteStoredResult,
  findResultById,
  needsCorrection,
  readResultsPage,
  redactResult,
  saveResult,
  updateStoredResult,
} from '@/lib/server/results-repo';
import { addIncomingResults, removeIncomingResult } from '@/lib/results/server-store';
import { NO_STORE, denied, getSession, hasRole, type Session } from '@/lib/server/session';
import { logActivity } from '@/lib/server/staff-activity';

export const dynamic = 'force-dynamic';

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status, headers: NO_STORE });

/**
 * Full details go only to the submitting agent and to staff responsible for that LGA. Everyone
 * else sees approved results only. Agents also see that their own polling unit has a result.
 */
function visibleTo(session: Session | null, result: Result): Result | null {
  if (session) {
    const own = result.agent_id === session.account.id;
    const isStaff = session.account.role !== 'FIELD_AGENT';
    if (own || (isStaff && coversLga(session.account, puById.get(result.polling_unit_id)?.lga_id))) return result;
    if (isStaff || result.polling_unit_id === session.account.assigned_polling_unit_id) return redactResult(result);
  }
  return isApprovedResult(result) ? redactResult(result) : null;
}

export async function GET(req: NextRequest) {
  try {
    const modes = await getElectionModes();
    const { searchParams } = req.nextUrl;
    // Visitors use ?public=1, which is the same for everyone and so can be cached briefly
    const isPublic = searchParams.get('public') === '1';
    const [session, page] = await Promise.all([
      isPublic ? null : getSession(req, modes),
      readResultsPage(modes, searchParams.get('cursor')),
    ]);
    return NextResponse.json(
      { results: page.results.map((r) => visibleTo(session, r)).filter((r) => r !== null), next: page.next, modes },
      { headers: isPublic ? { 'Cache-Control': 'public, max-age=0, s-maxage=15, stale-while-revalidate=30' } : NO_STORE },
    );
  } catch (err) {
    console.error('[api/results/store] GET error:', err);
    return fail('Results are temporarily unavailable.', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const modes = await getElectionModes();
    const session = await getSession(request, modes);
    if (!session) return denied(session);

    if (body?.action === 'submit' && body?.result) return await submit(session, modes, body.result, actorFrom(session.account, request));
    if (body?.action === 'update' && body?.id) return await update(session, String(body.id), body.updates ?? {}, actorFrom(session.account, request));
    if (body?.action === 'delete' && body?.id) return await remove(session, String(body.id), actorFrom(session.account, request));
    if (body?.action === 'override' && body?.id) {
      return await override(session, String(body.id), body.figures ?? {}, String(body.reason ?? ''), actorFrom(session.account, request));
    }
    return fail('Invalid action', 400);
  } catch (err) {
    console.error('[api/results/store] POST error:', err);
    return fail('The result could not be saved. Please try again.', 500);
  }
}

const count = (value: unknown) => {
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 ? n : NaN;
};

/** Only the partner platform can send over-voting; everyone here has to recheck the form. */
const overVoting = (total: number, accredited: number) =>
  `Total votes cast (${total}) is more than BVAS accredited voters (${accredited}). Check the figures against Form EC8A.`;

async function submit(session: Session, modes: ElectionModes, input: Partial<Result>, actor: EvidenceActor) {
  const { account } = session;
  const isAgent = account.role === 'FIELD_AGENT';
  if (!isAgent && !hasRole(session, 'REVIEWER', 'SUPER_ADMIN')) return denied(session);

  const pu = puById.get(input.polling_unit_id ?? '');
  if (!pu) return fail('Unknown polling unit.', 422);

  const electionId = normalizeElectionId(input.election_id);
  const training = getElectionMode(electionId, modes) === 'training';

  if (isAgent) {
    if (pu.id !== account.assigned_polling_unit_id) {
      return fail('You can only submit results for your assigned polling unit.', 403);
    }
    const status = getSubmissionStatus(modes, session.registered, electionNow());
    if (!status.open) return fail(status.message, 409);
    if (status.electionId !== electionId) return fail('This election is not open for your polling unit now.', 409);
  } else {
    if (!coversLga(account, pu.lga_id)) return fail('This polling unit is outside your assigned LGA.', 403);
    const blocked = getEntryBlock(electionId, modes, electionNow());
    if (blocked) return fail(blocked, 409);
  }
  const correcting = isAgent && input.previous_revision_id ? String(input.previous_revision_id) : null;
  if (correcting && !input.result_sheet_url) return fail('Take a new Form EC8A photo to send a correction.', 422);
  // A form filled in before the switch was flipped must not land on the wrong side of it
  if (Boolean(input.is_training) !== training) {
    return fail(
      training
        ? 'This election is in training mode now. Please refresh and enter the result again.'
        : 'This was a training entry and the election is now live. Please refresh and enter the official result.',
      409,
    );
  }

  // Every party on the ballot is recorded, including those with no votes
  const votes = new Map(contestingParties(electionId).map((party) => [party, 0]));
  for (const entry of input.entries ?? []) {
    const acronym = normalizePartyAcronym(entry.party_id || '');
    const n = count(entry.votes);
    if (Number.isNaN(n)) return fail(`Invalid vote count for ${acronym}.`, 422);
    if (!votes.has(acronym)) {
      if (n === 0) continue; // older forms list every party, contesting or not
      return fail(`${acronym} is not a party in this election.`, 422);
    }
    votes.set(acronym, votes.get(acronym)! + n);
  }
  const accredited = count(input.accredited_voters);
  const invalid = count(input.invalid_votes ?? 0);
  if (!input.entries?.length || Number.isNaN(accredited) || Number.isNaN(invalid)) {
    return fail('Enter the accredited voters, party votes and rejected votes.', 422);
  }

  // Totals are recalculated here rather than trusted from the browser
  const valid = [...votes.values()].reduce((sum, v) => sum + v, 0);
  const total = valid + invalid;
  if (total > accredited) return fail(overVoting(total, accredited), 422);
  const problem = accredited === 0 ? 'BVAS accredited voters count is 0.' : null;

  // Only the agent's own phone can say where the agent was
  const evidence = isAgent ? cleanEvidence(input.evidence) : null;
  const now = new Date().toISOString();
  const id = String(input.id || `res-${Date.now()}-${pu.id}`);
  const result: Result = {
    id,
    is_training: training,
    idempotency_key: String(input.idempotency_key || `idem-${id}`),
    agent_id: isAgent ? account.id : input.agent_id || account.id,
    agent_phone: isAgent ? account.phone : input.agent_phone ?? null,
    agent: isAgent
      ? ({ id: account.id, full_name: account.full_name || account.name, phone: account.phone, role: 'FIELD_AGENT' } as Result['agent'])
      : input.agent,
    election_id: electionId,
    polling_unit_id: pu.id,
    assignment_id: `assign-${pu.id}`,
    source: input.source ?? 'WEBAPP',
    accredited_voters: accredited,
    valid_votes: valid,
    invalid_votes: invalid,
    total_votes_cast: total,
    selfie_url: input.selfie_url ?? null,
    selfie_cloudinary_id: null,
    morning_selfie_url: input.morning_selfie_url ?? null,
    result_sheet_url: input.result_sheet_url ?? null,
    result_sheet_cloudinary_id: input.result_sheet_cloudinary_id ?? null,
    latitude: evidence?.submission?.latitude ?? null,
    longitude: evidence?.submission?.longitude ?? null,
    location_available: evidence?.submission?.latitude != null,
    evidence,
    device_timestamp: input.device_timestamp ?? now,
    server_received_at: now,
    status: problem ? 'UNDER_REVIEW' : 'SUBMITTED',
    verification_level: 'AGENT_REPORTED',
    has_mathematical_discrepancy: Boolean(problem),
    discrepancy_explanation: problem,
    is_consistent_with_other_agents: null,
    ai_analysis: { math_audit: `${problem ? 'FAIL' : 'PASS'}: ${valid} valid + ${invalid} rejected = ${total} total cast` },
    reviewer_notes: isAgent ? null : input.reviewer_notes ?? `Entered by ${account.name}.`,
    reviewed_by: null,
    reviewed_at: null,
    published_at: null,
    published_by: null,
    revision_number: 1,
    is_latest_revision: true,
    previous_revision_id: null,
    sync_status: 'SYNCED',
    created_at: now,
    updated_at: now,
    entries: [...votes].map(([acronym, v], i) => ({
      id: `${id}-${i}`,
      result_id: id,
      candidate_id: `cand-${acronym.toLowerCase()}`,
      party_id: AUTHORITATIVE_PARTIES.find((p) => p.abbreviation === acronym)!.id,
      votes: v,
      created_at: now,
    })),
  };

  const outcome = await saveResult(result, { overwrite: training || !isAgent, correcting, actor, fromAgent: isAgent });
  if (outcome.conflict) {
    return fail(
      isPartnerResult(outcome.conflict)
        ? 'Results have already been submitted for this polling unit.'
        : needsCorrection(outcome.conflict)
        ? 'The Review Desk asked for a correction after this was entered. Open Form EC8A and enter it again.'
        : 'A result has already been submitted for this polling unit. Contact your LGA Reviewer to correct it.',
      409,
    );
  }
  addIncomingResults([outcome.saved]);
  if (!isAgent) await logActivity(account, 'Entered or corrected a result', { lgaId: pu.lga_id, subject: pu.name, training });
  return NextResponse.json({ result: outcome.saved }, { headers: NO_STORE });
}

/** Master admin only: removes a result so the agent starts Form EC8A again. */
async function remove(session: Session, id: string, actor: EvidenceActor) {
  if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);
  const current = await findResultById(id);
  if (!current) return fail('This result no longer exists. Please refresh.', 404);
  await deleteStoredResult(current, actor);
  removeIncomingResult(current.id);
  const pu = puById.get(current.polling_unit_id);
  await logActivity(session.account, 'Deleted a result so the agent can resubmit', {
    lgaId: pu?.lga_id,
    subject: pu?.name,
    training: current.is_training,
  });
  return NextResponse.json({ result: current }, { headers: NO_STORE });
}

/** Master admin only: replaces the figures on a result. The reason is kept on the record. */
async function override(
  session: Session,
  id: string,
  figures: { accredited_voters?: unknown; invalid_votes?: unknown; party_votes?: Record<string, unknown> },
  reason: string,
  actor: EvidenceActor,
) {
  if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);
  const note = reason.trim();
  if (note.length < 5) return fail('Give a reason for the override (at least 5 characters).', 422);

  const current = await findResultById(id);
  if (!current) return fail('This result no longer exists. Please refresh.', 404);

  const accredited = count(figures.accredited_voters);
  const invalid = count(figures.invalid_votes);
  if (Number.isNaN(accredited) || Number.isNaN(invalid)) return fail('Enter whole numbers for accredited and rejected votes.', 422);

  const votes = new Map(contestingParties(normalizeElectionId(current.election_id)).map((party) => [party, 0]));
  for (const [party, raw] of Object.entries(figures.party_votes ?? {})) {
    const acronym = normalizePartyAcronym(party);
    const n = count(raw);
    if (Number.isNaN(n)) return fail(`Invalid vote count for ${acronym}.`, 422);
    if (!votes.has(acronym)) {
      if (n === 0) continue;
      return fail(`${acronym} is not a party in this election.`, 422);
    }
    votes.set(acronym, n);
  }

  const valid = [...votes.values()].reduce((sum, v) => sum + v, 0);
  const total = valid + invalid;
  if (total > accredited) return fail(overVoting(total, accredited), 422);
  const balanced = accredited > 0;
  const now = new Date().toISOString();
  const { name } = session.account;

  const updated = await updateStoredResult(
    current,
    {
      accredited_voters: accredited,
      valid_votes: valid,
      invalid_votes: invalid,
      total_votes_cast: total,
      entries: [...votes].map(([acronym, v], i) => ({
        id: `${current.id}-o${i}`,
        result_id: current.id,
        candidate_id: `cand-${acronym.toLowerCase()}`,
        party_id: AUTHORITATIVE_PARTIES.find((p) => p.abbreviation === acronym)!.id,
        votes: v,
        created_at: now,
      })),
      has_mathematical_discrepancy: !balanced,
      discrepancy_explanation: balanced
        ? null
        : 'Overridden figures: BVAS accredited voters count is 0.',
      reviewer_notes: `Overridden by ${name}: ${note}`,
      reviewed_by: name,
      reviewed_at: now,
    },
    actor,
  );
  addIncomingResults([updated]);
  const pu = puById.get(updated.polling_unit_id);
  await logActivity(session.account, 'Overrode a result', { lgaId: pu?.lga_id, subject: pu?.name, training: updated.is_training });
  return NextResponse.json({ result: updated }, { headers: NO_STORE });
}

const REVIEW_FIELDS = [
  'status', 'verification_level', 'has_mathematical_discrepancy', 'discrepancy_explanation',
  'reviewer_notes', 'published_at', 'published_by', 'result_sheet_url', 'result_sheet_cloudinary_id',
  'clarification_requested_at', 'clarification_requested_by', 'clarification_response',
  'clarification_responded_at', 'clarification_escalated_at', 'clarification_escalated_to',
] as const;

const REVIEW_STATUSES: Result['status'][] = ['SUBMITTED', 'UNDER_REVIEW', 'CLARIFICATION_REQUIRED', 'REJECTED', 'PUBLISHED'];

function describeUpdate(updates: Partial<Result>): string {
  if (updates.clarification_escalated_at) return 'Got no answer to a correction after 10 minutes';
  if (updates.status === 'PUBLISHED') return 'Approved a result';
  if (updates.status === 'CLARIFICATION_REQUIRED') return 'Asked for a correction';
  if (updates.status === 'REJECTED') return 'Rejected a result';
  if (updates.status === 'SUBMITTED') return 'Withdrew an approval';
  if (updates.result_sheet_url) return 'Added a Form EC8A photo';
  return 'Updated a result';
}

async function update(session: Session, id: string, updates: Partial<Result>, actor: EvidenceActor) {
  if (!hasRole(session, 'REVIEWER', 'SUPER_ADMIN')) return denied(session);
  const current = await findResultById(id);
  if (!current) return fail('This result no longer exists. Please refresh.', 404);
  if (!coversLga(session.account, puById.get(current.polling_unit_id)?.lga_id)) {
    return fail('This polling unit is outside your assigned LGA.', 403);
  }

  if (updates.clarification_escalated_at && current.status !== 'CLARIFICATION_REQUIRED') {
    return NextResponse.json({ result: current }, { headers: NO_STORE }); // already answered
  }

  const allowed: Partial<Result> = Object.fromEntries(
    REVIEW_FIELDS.filter((field) => field in updates).map((field) => [field, updates[field]]),
  );
  if (allowed.status && !REVIEW_STATUSES.includes(allowed.status)) return fail('Unknown status.', 422);
  // Record who actually did it, not a name supplied by the browser
  const { name } = session.account;
  allowed.reviewed_by = name;
  allowed.reviewed_at = new Date().toISOString();
  if (allowed.published_at) allowed.published_by = name;
  if (allowed.clarification_requested_at) allowed.clarification_requested_by = name;

  const updated = await updateStoredResult(current, allowed, actor);
  addIncomingResults([updated]);
  const pu = puById.get(updated.polling_unit_id);
  await logActivity(session.account, describeUpdate(allowed), { lgaId: pu?.lga_id, subject: pu?.name, training: updated.is_training });
  return NextResponse.json({ result: updated }, { headers: NO_STORE });
}
