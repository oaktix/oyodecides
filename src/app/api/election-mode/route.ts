import { NextRequest, NextResponse } from 'next/server';
import { ELECTION_MODES, ELECTION_SCOPES, getElectionId, getElectionTitle, getLiveScope, type ElectionModes, type ElectionScope } from '@/lib/results/active-election';
import { getElectionModes, saveElectionModes } from '@/lib/server/election-modes';
import { resendElection } from '@/lib/server/partner-sync';
import { NO_STORE, denied, getSession, hasRole } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

/** Sets one election to training, live or closed. Only one can be live. Super Admin only. */
export async function POST(request: NextRequest) {
  try {
    const modes = await getElectionModes();
    const session = await getSession(request, modes);
    if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);

    const { scope, mode } = await request.json();
    if (!ELECTION_SCOPES.includes(scope) || !ELECTION_MODES.includes(mode)) {
      return NextResponse.json({ error: 'Invalid election or mode.' }, { status: 400, headers: NO_STORE });
    }
    const live = getLiveScope(modes);
    if (mode === 'live' && live && live !== scope) {
      return NextResponse.json(
        { error: `The ${getElectionTitle(live)} is live. Close it before you switch another election to Live.` },
        { status: 409, headers: NO_STORE },
      );
    }
    const next: ElectionModes = { ...modes, [scope]: mode };
    await saveElectionModes(next, session.account.name);
    let warning: string | undefined;
    if ((modes[scope as ElectionScope] === 'training') !== (mode === 'training')) {
      await resendElection(getElectionId(scope)).catch((err) => {
        console.error('[api/election-mode] Partner was not updated:', err);
        warning = 'The partner platform was not updated and may still show the earlier results.';
      });
    }
    return NextResponse.json({ modes: next, warning }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/election-mode] error:', err);
    return NextResponse.json({ error: 'The mode could not be changed. Please try again.' }, { status: 500 });
  }
}
