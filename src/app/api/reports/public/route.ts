import { NextRequest, NextResponse } from 'next/server';
import { getElectionMode } from '@/lib/results/active-election';
import { fileResponse } from '@/lib/server/download';
import { getElectionModes } from '@/lib/server/election-modes';
import { isApprovedResult } from '@/lib/results/status';
import { ReportError, loadResults, readScope, reportFileName, type Level } from '@/lib/server/reports/data';
import { resultsPdf } from '@/lib/server/reports/results-report';
import { NO_STORE } from '@/lib/server/session';

export const maxDuration = 60;

const ALLOWED = ['election', 'lga', 'ward', 'pu', 'by'];

/** Approved results as a PDF for anyone: candidate, party and vote counts only, and never training data. */
export async function GET(req: NextRequest) {
  try {
    const query = req.nextUrl.searchParams;
    // Anything else would only create extra uncached copies of the same file
    if ([...query.keys()].some((key) => !ALLOWED.includes(key))) throw new ReportError('Unknown option.', 400);

    const modes = await getElectionModes();
    const scope = readScope(query, modes);
    if (getElectionMode(scope.election.id, modes) === 'training') {
      throw new ReportError('Results can be downloaded once this election is live.', 409);
    }
    const by = query.get('by');
    const level = by === 'lga' || by === 'ward' || by === 'pu' ? (by as Level) : null;
    const pdf = await resultsPdf(scope, (await loadResults(scope)).filter(isApprovedResult), level);
    return fileResponse(pdf, reportFileName('Results', scope, 'pdf'), {
      'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=60',
    });
  } catch (err) {
    if (err instanceof ReportError) return NextResponse.json({ error: err.message }, { status: err.status, headers: NO_STORE });
    console.error('[api/reports/public] error:', err);
    return NextResponse.json({ error: 'The file could not be made. Please try again.' }, { status: 500, headers: NO_STORE });
  }
}
