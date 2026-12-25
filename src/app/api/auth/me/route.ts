import { NextRequest, NextResponse } from 'next/server';
import { getSubmissionStatus } from '@/lib/results/active-election';
import { isUsablePhone } from '@/lib/phone';
import { coversLga, isSuspended, listStaff } from '@/lib/server/accounts';
import { electionNow, getElectionModes } from '@/lib/server/election-modes';
import { NO_STORE, endSession, getSession } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

/** The signed-in user and, for agents, the election open to them right now. */
export async function GET(request: NextRequest) {
  try {
    const modes = await getElectionModes();
    const session = await getSession(request, modes);
    if (!session) return endSession(NextResponse.json({ user: null, modes }, { headers: NO_STORE }));

    const { account, registered } = session;
    if (account.role !== 'FIELD_AGENT') return NextResponse.json({ user: account, modes }, { headers: NO_STORE });

    const supervisor = (await listStaff()).find(
      (a) => a.role === 'SUPERVISOR' && !isSuspended(a) && isUsablePhone(a.phone) && coversLga(a, account.assigned_lga_id),
    );
    return NextResponse.json(
      {
        user: account,
        modes,
        submission: getSubmissionStatus(account.assigned_lga_id, modes, registered, electionNow()),
        supervisor: supervisor ? { name: supervisor.name, phone: supervisor.phone } : null,
      },
      { headers: NO_STORE },
    );
  } catch (err) {
    console.error('[api/auth/me] error:', err);
    return NextResponse.json({ error: 'Could not check your sign-in.' }, { status: 503, headers: NO_STORE });
  }
}

/** Sign out */
export async function DELETE() {
  return endSession(NextResponse.json({ ok: true }, { headers: NO_STORE }));
}
