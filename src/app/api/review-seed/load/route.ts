import { NextRequest, NextResponse } from 'next/server';
import type { Result } from '@/types';
import { getElectionModes } from '@/lib/server/election-modes';
import { readLegacyResults as readStoredResults, writeLegacyResults as writeStoredResults } from '@/lib/server/results-repo';
import { denied, getSession, hasRole } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request, await getElectionModes());
    if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);

    const body = await request.json();
    const { action, results, replace = false } = body;

    if (action !== 'load') {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    if (!Array.isArray(results) || results.length === 0) {
      return NextResponse.json({ error: 'results array required' }, { status: 400 });
    }

    const existing = await readStoredResults();
    const targetElection = 'elec-oyo-gov-2027';

    let merged: Result[];
    if (replace) {
      // Remove any existing review-res-* results, then add new ones
      const filtered = existing.filter((r) => !r.id.startsWith('review-res-'));
      merged = [...results, ...filtered];
    } else {
      // Replace results for the same polling units
      const puIds = new Set(results.map((r) => r.polling_unit_id));
      const filtered = existing.filter(
        (r) => !(puIds.has(r.polling_unit_id) && r.election_id === targetElection),
      );
      merged = [...results, ...filtered];
    }

    await writeStoredResults(merged);

    const overvotingCount = results.filter((r) => r.has_mathematical_discrepancy).length;
    const cleanCount = results.length - overvotingCount;

    return NextResponse.json({
      loaded: results.length,
      clean: cleanCount,
      overvoting: overvotingCount,
      total: merged.length,
    });
  } catch (err) {
    console.error('[api/review-seed/load] error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession(request, await getElectionModes());
    if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);

    const existing = await readStoredResults();
    const filtered = existing.filter((r) => !r.id.startsWith('review-res-'));
    await writeStoredResults(filtered);
    return NextResponse.json({ removed: existing.length - filtered.length, total: filtered.length });
  } catch (err) {
    console.error('[api/review-seed/load] DELETE error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
