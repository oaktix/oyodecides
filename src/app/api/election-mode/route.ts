import { NextRequest, NextResponse } from 'next/server';
import type { ElectionModes } from '@/lib/results/active-election';
import { getElectionModes, saveElectionModes } from '@/lib/server/election-modes';
import { NO_STORE, denied, getSession, hasRole } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

/** Flips one election between training and live. Super Admin only. */
export async function POST(request: NextRequest) {
  try {
    const modes = await getElectionModes();
    const session = await getSession(request, modes);
    if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);

    const { scope, mode } = await request.json();
    if ((scope !== 'lga' && scope !== 'governorship') || (mode !== 'training' && mode !== 'live')) {
      return NextResponse.json({ error: 'Invalid election or mode.' }, { status: 400, headers: NO_STORE });
    }
    const next: ElectionModes = { ...modes, [scope]: mode };
    await saveElectionModes(next, session.account.name);
    return NextResponse.json({ modes: next }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/election-mode] error:', err);
    return NextResponse.json({ error: 'The mode could not be changed. Please try again.' }, { status: 500 });
  }
}
