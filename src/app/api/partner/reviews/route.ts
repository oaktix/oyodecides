import { NextRequest, NextResponse } from 'next/server';
import { ContractError } from '@/lib/partner/contract';
import { getElectionMode, type ElectionModes } from '@/lib/results/active-election';
import { coversLga, puById } from '@/lib/server/accounts';
import { getElectionModes } from '@/lib/server/election-modes';
import { actorFrom } from '@/lib/server/evidence';
import { decideReview, getReview, pendingReviews, type PartnerSubmissionRow } from '@/lib/server/partner-submissions';
import { NO_STORE, denied, getSession, hasRole } from '@/lib/server/session';
import { logActivity } from '@/lib/server/staff-activity';

export const dynamic = 'force-dynamic';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: NO_STORE });

/** Changes to practice results are hidden once the election is no longer in training. */
const countsNow = (r: PartnerSubmissionRow, modes: ElectionModes) =>
  r.training === (getElectionMode(r.election_id, modes) === 'training');

/** Changes from the partner's inputters waiting for this reviewer. */
export async function GET(req: NextRequest) {
  try {
    const modes = await getElectionModes();
    const session = await getSession(req, modes);
    if (!hasRole(session, 'REVIEWER', 'SUPER_ADMIN')) return denied(session);
    const reviews = (await pendingReviews()).filter((r) => countsNow(r, modes) && coversLga(session.account, puById.get(r.polling_unit_id)?.lga_id));
    return NextResponse.json({ reviews }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/partner/reviews] GET error:', err);
    return fail('Inputter reviews could not be loaded.', 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const modes = await getElectionModes();
    const session = await getSession(req, modes);
    if (!hasRole(session, 'REVIEWER', 'SUPER_ADMIN')) return denied(session);
    const body = await req.json();
    if (body?.action !== 'accept' && body?.action !== 'decline') return fail('Invalid action.', 400);
    const accept = body.action === 'accept';

    const review = /^[0-9a-f-]{36}$/i.test(String(body.id)) ? await getReview(String(body.id)) : null;
    if (!review || !countsNow(review, modes)) return fail('This change no longer exists. Please refresh.', 404);
    const pu = puById.get(review.polling_unit_id);
    if (!coversLga(session.account, pu?.lga_id)) return fail('This polling unit is outside your assigned LGA.', 403);

    const note = String(body.note ?? '').trim().slice(0, 500) || null;
    const result = await decideReview(review, accept, session.account.name, note, actorFrom(session.account, req));
    await logActivity(session.account, accept ? "Accepted a partner inputter's change" : "Declined a partner inputter's change", {
      lgaId: pu?.lga_id,
      subject: pu?.name,
      training: review.training,
    });
    return NextResponse.json({ result }, { headers: NO_STORE });
  } catch (err) {
    if (err instanceof ContractError) return fail(err.message, err.status);
    console.error('[api/partner/reviews] POST error:', err);
    return fail('The decision could not be saved. Please try again.', 500);
  }
}
