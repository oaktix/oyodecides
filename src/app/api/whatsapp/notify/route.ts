import { NextRequest, NextResponse } from 'next/server';
import { PUBLIC_ELECTIONS } from '@/data/oyo-data';
import { sendCorrectionRequest } from '@/lib/numa/client';
import { isUsablePhone } from '@/lib/phone';
import { getSubmissionStatus, normalizeElectionId } from '@/lib/results/active-election';
import { coversLga, listAgents, puById } from '@/lib/server/accounts';
import { electionNow, getElectionModes } from '@/lib/server/election-modes';
import { findResultById, needsCorrection } from '@/lib/server/results-repo';
import { NO_STORE, denied, getSession, hasRole } from '@/lib/server/session';

const PORTAL_URL = `${process.env.NEXT_PUBLIC_APP_URL || 'https://oyodecides.vercel.app'}/portal`;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: NO_STORE });

/**
 * Alerts the agent on WhatsApp that a reviewer asked for a result to be sent again, whichever
 * way it was first sent. The request must already be saved on the result.
 */
export async function POST(req: NextRequest) {
  try {
    const modes = await getElectionModes();
    const session = await getSession(req, modes);
    if (!hasRole(session, 'SUPER_ADMIN', 'REVIEWER')) return denied(session);

    const { resultId } = await req.json();
    const result = resultId ? await findResultById(String(resultId)) : null;
    const pu = puById.get(result?.polling_unit_id ?? '');
    if (!result || !pu || !needsCorrection(result)) return fail('No correction was requested for this result.', 404);
    if (!coversLga(session.account, pu.lga_id)) return fail('This polling unit is outside your assigned LGA.', 403);

    const electionId = normalizeElectionId(result.election_id);
    const training = Boolean(result.is_training);
    const status = getSubmissionStatus(pu.lga_id, modes, true, electionNow());
    if (!status.open || status.electionId !== electionId || status.training !== training) {
      return fail('Submissions are closed, so the agent cannot send it again. Enter the correction yourself.', 409);
    }

    // Only the agent assigned now can correct a live result, even if someone else sent it
    const assigned = training ? undefined : (await listAgents()).find((a) => a.assigned_polling_unit_id === pu.id);
    const phone = [assigned?.phone, result.agent_phone].find((p) => isUsablePhone(p));
    if (!phone) return fail('No agent phone number is on record for this polling unit.', 422);

    const sent = await sendCorrectionRequest(phone, {
      election: PUBLIC_ELECTIONS.find((e) => e.id === electionId)?.name ?? 'Election',
      pollingUnit: `${pu.name} (${pu.delimitation_code || pu.code})`,
      reason: result.discrepancy_explanation || 'The Review Desk asked for a correction',
      notes: result.reviewer_notes,
      sentOnWhatsApp: result.source === 'WHATSAPP',
      portalUrl: PORTAL_URL,
      training,
    });
    if (!sent.success) return fail(`WhatsApp did not accept the alert. Please call the agent on ${phone}.`, 502);
    return NextResponse.json({ success: true }, { headers: NO_STORE });
  } catch (err) {
    console.error('[WhatsApp Notify] Failed to send correction request:', err);
    return fail('The WhatsApp alert could not be sent. Please call the agent.', 500);
  }
}
