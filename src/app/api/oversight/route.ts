import { NextRequest, NextResponse } from 'next/server';
import { isStateSupervisor } from '@/lib/roles';
import { getElectionModes } from '@/lib/server/election-modes';
import { NO_STORE, denied, getSession } from '@/lib/server/session';
import { lastSeen, recentActivity } from '@/lib/server/staff-activity';

export const dynamic = 'force-dynamic';

/** Staff actions and last contact, for the State Field Supervisor and Super Admin. */
export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req, await getElectionModes());
    if (!session || !(isStateSupervisor(session.account) || session.account.role === 'SUPER_ADMIN')) {
      return denied(session);
    }
    const [activity, seen] = await Promise.all([recentActivity(500), lastSeen()]);
    return NextResponse.json({ activity, seen }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/oversight] error:', err);
    return NextResponse.json({ error: 'Staff activity is temporarily unavailable.' }, { status: 500 });
  }
}
