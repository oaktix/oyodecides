import { NextRequest, NextResponse } from 'next/server';
import { importAgents, importReviewers } from '@/lib/server/accounts';
import { getElectionModes } from '@/lib/server/election-modes';
import { NO_STORE, denied, getSession, hasRole } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

/** Uploads agents, or reviewers with `kind: "reviewers"`, from CSV text. With `dryRun` it only reports what would happen. */
export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request, await getElectionModes());
    if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);

    const { csv, dryRun, kind } = await request.json();
    if (typeof csv !== 'string' || !csv.trim()) {
      return NextResponse.json({ error: 'The file is empty.' }, { status: 422, headers: NO_STORE });
    }
    const importRows = kind === 'reviewers' ? importReviewers : importAgents;
    return NextResponse.json(await importRows(csv, dryRun !== false), { headers: NO_STORE });
  } catch (err) {
    console.error('[api/agents/import] error:', err);
    return NextResponse.json({ error: 'The upload failed. Please try again.' }, { status: 500 });
  }
}
