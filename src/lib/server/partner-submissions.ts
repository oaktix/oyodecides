import crypto from 'crypto';
import { AUTHORITATIVE_PARTIES, ELECTION_CANDIDATES_MAP } from '@/data/authoritative-candidates';
import {
  ContractError,
  figuresOf,
  isOverVoted,
  sameFigures,
  totalVotes,
  type Figures,
  type PartnerSubmission,
} from '@/lib/partner/contract';
import { addIncomingResults } from '@/lib/results/server-store';
import { isApprovedResult } from '@/lib/results/status';
import type { Result } from '@/types';
import { uploadToCloudinary } from './cloudinary';
import type { EvidenceActor } from './evidence';
import { currentVersion, sendAgain } from './partner-sync';
import { getStoredResult, needsCorrection, saveResult, subjectPrefix, updateStoredResult } from './results-repo';
import { supabaseAdmin } from './settings-store';

export type Outcome = 'RECEIVED' | 'INPUTTER_REVIEW' | 'UNCHANGED';

export interface PartnerSubmissionRow {
  id: string;
  submission_id: string;
  request_hash: string;
  result_key: string;
  election_id: string;
  polling_unit_id: string;
  training: boolean;
  base_version: number;
  figures: Figures;
  ec8a_url: string | null;
  outcome: Outcome | null;
  decision: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'SUPERSEDED' | null;
  received_at: string;
}

const TABLE = 'partner_submissions';
const PARTNER: EvidenceActor = { id: 'partner-platform', name: 'Partner platform', role: 'PARTNER' };

/** Result fields for these figures, as entered by the partner's inputters. */
function resultFields(id: string, electionId: string, figures: Figures) {
  const total = totalVotes(figures);
  const over = isOverVoted(figures);
  const now = new Date().toISOString();
  return {
    source: 'PARTNER' as const,
    accredited_voters: figures.bvas,
    invalid_votes: figures.rejected,
    valid_votes: total - figures.rejected,
    total_votes_cast: total,
    has_mathematical_discrepancy: over,
    discrepancy_explanation: over
      ? `MATH ERROR: total votes cast (${total}) is more than BVAS accredited voters (${figures.bvas}).`
      : null,
    entries: Object.entries(figures.votes).map(([party, votes], i) => ({
      id: `${id}-p${i}`,
      result_id: id,
      candidate_id: ELECTION_CANDIDATES_MAP[electionId].find((c) => c.partyAcronym === party)!.id,
      party_id: AUTHORITATIVE_PARTIES.find((p) => p.abbreviation === party)!.id,
      votes,
      created_at: now,
    })),
  };
}

function newResult(s: PartnerSubmission, ec8aUrl: string | null): Result {
  const id = `res-partner-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const fields = resultFields(id, s.election_id, s);
  return {
    id,
    is_training: s.training,
    idempotency_key: `partner-${s.submission_id}`,
    agent_id: PARTNER.id!,
    election_id: s.election_id,
    polling_unit_id: s.pu.id,
    assignment_id: `assign-${s.pu.id}`,
    ...fields,
    selfie_url: null,
    selfie_cloudinary_id: null,
    result_sheet_url: ec8aUrl,
    result_sheet_cloudinary_id: null,
    latitude: null,
    longitude: null,
    location_available: false,
    device_timestamp: s.submitted_at,
    server_received_at: now,
    status: fields.has_mathematical_discrepancy ? 'UNDER_REVIEW' : 'SUBMITTED',
    verification_level: 'AGENT_REPORTED',
    is_consistent_with_other_agents: null,
    ai_analysis: { source_platform: 'Partner platform (manual input)' },
    reviewer_notes: null,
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
  };
}

async function finish(row: { id: string }, outcome: Outcome, decision: 'PENDING' | null) {
  const { error } = await supabaseAdmin.from(TABLE).update({ outcome, decision }).eq('id', row.id);
  if (error) throw new Error(error.message);
}

/**
 * Records what the partner sent. A new result goes to the review queue. A change to an existing
 * one waits beside it as an Inputter Review, and the current figures stay until a reviewer decides.
 * The Form EC8A is optional and can follow later with the same figures.
 */
export async function receiveSubmission(
  s: PartnerSubmission,
  photo: { bytes: Buffer; type: string } | null,
): Promise<{ outcome: Outcome; version: number }> {
  const key = subjectPrefix(s.election_id, s.training) + s.pu.id;
  const figures: Figures = { bvas: s.bvas, rejected: s.rejected, votes: s.votes };
  const hash = crypto.createHash('sha256').update(JSON.stringify([key, figures]));
  if (photo) hash.update(photo.bytes);
  const request_hash = hash.digest('hex');

  const inserted = await supabaseAdmin
    .from(TABLE)
    .insert({
      submission_id: s.submission_id, request_hash, result_key: key, election_id: s.election_id,
      polling_unit_id: s.pu.id, training: s.training, base_version: s.base_version, figures,
    })
    .select('*')
    .maybeSingle();
  if (inserted.error && inserted.error.code !== '23505') throw new Error(inserted.error.message);

  let row = inserted.data as PartnerSubmissionRow | null;
  if (!row) {
    const earlier = await supabaseAdmin.from(TABLE).select('*').eq('submission_id', s.submission_id).single();
    if (earlier.error) throw new Error(earlier.error.message);
    row = earlier.data as PartnerSubmissionRow;
    if (row.request_hash !== request_hash) {
      throw new ContractError('This submission_id was already used for different data. Use a new one.', 409);
    }
    // A retry of a finished request gets the same answer. An unfinished one carries on below.
    if (row.outcome) return { outcome: row.outcome, version: await currentVersion(key) };
  }

  let ec8aUrl = row.ec8a_url;
  if (!ec8aUrl && photo) {
    ec8aUrl = (await uploadToCloudinary(`data:${photo.type};base64,${photo.bytes.toString('base64')}`, 'oyo_election_monitor')).url;
    const { error } = await supabaseAdmin.from(TABLE).update({ ec8a_url: ec8aUrl }).eq('id', row.id);
    if (error) throw new Error(error.message);
  }

  let current = await getStoredResult(s.election_id, s.pu.id, s.training);
  if (!current || current.idempotency_key === `partner-${s.submission_id}`) {
    const saved = await saveResult(newResult(s, ec8aUrl), { actor: PARTNER });
    if (!saved.conflict) {
      addIncomingResults([saved.saved]);
      await finish(row, 'RECEIVED', null);
      return { outcome: 'RECEIVED', version: await currentVersion(key) };
    }
    current = saved.conflict; // an agent's result arrived at the same moment
  }

  // Once a reviewer has asked for a correction, a new photo with the same figures is a change
  if (sameFigures(figuresOf(current), figures) && !needsCorrection(current)) {
    const addsForm = Boolean(ec8aUrl) && !current.result_sheet_url;
    // An approved result is public, so a reviewer looks at the photo before it appears there
    if (addsForm && isApprovedResult(current)) return holdForReview(row, key);
    if (addsForm) addIncomingResults([await updateStoredResult(current, { result_sheet_url: ec8aUrl }, PARTNER)]);
    await finish(row, 'UNCHANGED', null);
    return { outcome: 'UNCHANGED', version: await currentVersion(key) };
  }
  return holdForReview(row, key);
}

/** Puts a change beside the current result until a reviewer decides. It replaces any earlier one. */
async function holdForReview(row: { id: string }, key: string): Promise<{ outcome: Outcome; version: number }> {
  const { error } = await supabaseAdmin
    .from(TABLE)
    .update({ decision: 'SUPERSEDED', decided_at: new Date().toISOString() })
    .eq('result_key', key)
    .eq('decision', 'PENDING')
    .neq('id', row.id);
  if (error) throw new Error(error.message);
  await finish(row, 'INPUTTER_REVIEW', 'PENDING');
  return { outcome: 'INPUTTER_REVIEW', version: await currentVersion(key) };
}

/** Practice was cleared, so its waiting changes go too. The IDs stay, so an old request sent again is refused. */
export async function dropTrainingReviews(): Promise<void> {
  const { error } = await supabaseAdmin
    .from(TABLE)
    .update({ decision: 'SUPERSEDED', decided_at: new Date().toISOString() })
    .eq('training', true)
    .eq('decision', 'PENDING');
  if (error) throw new Error(error.message);
}

export async function pendingReviews(): Promise<PartnerSubmissionRow[]> {
  const { data, error } = await supabaseAdmin
    .from(TABLE).select('*').eq('decision', 'PENDING').order('received_at').limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []) as PartnerSubmissionRow[];
}

export async function getReview(id: string): Promise<PartnerSubmissionRow | null> {
  const { data, error } = await supabaseAdmin.from(TABLE).select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as PartnerSubmissionRow | null;
}

/**
 * A reviewer's decision. Accepting puts the partner's figures and Form EC8A in place and approves
 * them. Declining keeps ours and sends them back to the partner.
 */
export async function decideReview(
  review: PartnerSubmissionRow,
  accept: boolean,
  reviewer: string,
  note: string | null,
  actor: EvidenceActor,
): Promise<Result | null> {
  const now = new Date().toISOString();
  const claimed = await supabaseAdmin
    .from(TABLE)
    .update({ decision: accept ? 'ACCEPTED' : 'DECLINED', decided_by: reviewer, decided_at: now, decision_note: note })
    .eq('id', review.id)
    .eq('decision', 'PENDING')
    .select('id');
  if (claimed.error) throw new Error(claimed.error.message);
  if (!claimed.data?.length) throw new ContractError('This change was already decided or replaced by a newer one. Please refresh.', 409);

  try {
    if (!accept) {
      await sendAgain(review.result_key);
      return null;
    }
    const current = await getStoredResult(review.election_id, review.polling_unit_id, review.training);
    if (!current) throw new ContractError('The result this change belongs to was deleted. Decline the change.', 409);
    const updated = await updateStoredResult(
      current,
      {
        ...resultFields(current.id, review.election_id, review.figures),
        result_sheet_url: review.ec8a_url ?? current.result_sheet_url,
        status: 'PUBLISHED',
        verification_level: 'PUBLISHED',
        revision_number: (current.revision_number || 1) + 1,
        reviewer_notes: note ?? "Partner inputter's correction accepted.",
        reviewed_by: reviewer,
        reviewed_at: now,
        published_at: now,
        published_by: reviewer,
      },
      actor,
    );
    addIncomingResults([updated]);
    return updated;
  } catch (err) {
    // Put it back in the queue rather than lose it
    await supabaseAdmin.from(TABLE).update({ decision: 'PENDING', decided_by: null, decided_at: null, decision_note: null }).eq('id', review.id);
    throw err;
  }
}
