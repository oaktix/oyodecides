import { NextRequest, NextResponse } from 'next/server';
import { getSubmissionStatus } from '@/lib/results/active-election';
import { isUsablePhone } from '@/lib/phone';
import { isStateSupervisor } from '@/lib/roles';
import { coversLga, isSuspended, listStaff } from '@/lib/server/accounts';
import { electionNow, getElectionModes } from '@/lib/server/election-modes';
import { NO_STORE, endSession, getSession, startSession } from '@/lib/server/session';
import { markSeen } from '@/lib/server/staff-activity';

export const dynamic = 'force-dynamic';

/** The signed-in user and, for agents, the election open to them right now. */
export async function GET(request: NextRequest) {
  try {
    const modes = await getElectionModes();
    const session = await getSession(request, modes);
    if (!session) return endSession(NextResponse.json({ user: null, modes }, { headers: NO_STORE }));

    const { account, registered } = session;
    if (account.role !== 'FIELD_AGENT') {
      await markSeen(account.id);
      return NextResponse.json({ user: account, modes }, { headers: NO_STORE });
    }

    const supervisors = (await listStaff()).filter(
      (a) => a.role === 'SUPERVISOR' && !isSuspended(a) && isUsablePhone(a.phone) && coversLga(a, account.assigned_lga_id),
    );
    // The agent's own LGA supervisor if there is one, otherwise the State Field Supervisor
    const supervisor = supervisors.find((a) => !isStateSupervisor(a)) ?? supervisors[0];
    const res = NextResponse.json(
      {
        user: account,
        modes,
        submission: getSubmissionStatus(account.assigned_lga_id, modes, registered, electionNow()),
        supervisor: supervisor ? { name: supervisor.name, phone: supervisor.phone } : null,
      },
      { headers: NO_STORE },
    );
    // Every check while online starts the agent's 30 days again
    return startSession(res, {
      uid: account.id,
      phone: account.phone,
      role: account.role,
      traineePuId: registered ? undefined : account.assigned_polling_unit_id ?? undefined,
    });
  } catch (err) {
    console.error('[api/auth/me] error:', err);
    return NextResponse.json({ error: 'Could not check your sign-in.' }, { status: 503, headers: NO_STORE });
  }
}

/** Sign out */
export async function DELETE() {
  return endSession(NextResponse.json({ ok: true }, { headers: NO_STORE }));
}
