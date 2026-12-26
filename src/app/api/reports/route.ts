import { NextRequest, NextResponse } from 'next/server';
import { isStateSupervisor } from '@/lib/roles';
import { fileResponse } from '@/lib/server/download';
import { getElectionModes } from '@/lib/server/election-modes';
import { actorFrom, logEvidence } from '@/lib/server/evidence';
import { agentsPdf, auditWorkbook } from '@/lib/server/reports/audit';
import {
  CHANNEL_NAMES,
  ReportError,
  STATE_NAMES,
  loadResults,
  readScope,
  reportFileName,
  stateOf,
  type Channel,
  type Level,
  type ResultState,
} from '@/lib/server/reports/data';
import { ec8aFiles } from '@/lib/server/reports/photos';
import { resultsPdf, resultsWorkbook } from '@/lib/server/reports/results-report';
import { NO_STORE, denied, getSession } from '@/lib/server/session';
import { zip } from '@/lib/server/zip';

export const maxDuration = 60;

// Files with photos are made in parts, so each one finishes within the time limit
const FORMS_PER_PART = 200;
const AGENTS_PER_PART = 50;

/**
 * Reports for the Super Admin, Situation Room and State Field Supervisor.
 * `type`: summary, results-pdf, results-xlsx, ec8a, agents or audit. Every download is logged.
 */
export async function GET(req: NextRequest) {
  try {
    const modes = await getElectionModes();
    const session = await getSession(req, modes);
    if (!session) return denied(session);
    const { account } = session;
    if (account.role !== 'SUPER_ADMIN' && account.role !== 'OWNER' && !isStateSupervisor(account)) return denied(session);

    const query = req.nextUrl.searchParams;
    const scope = readScope(query, modes);
    const results = await loadResults(scope, query);
    const withForm = results.filter((r) => r.result_sheet_url);
    const type = query.get('type');

    if (type === 'summary') {
      const count = (state: ResultState) => results.filter((r) => stateOf(r) === state).length;
      return NextResponse.json(
        {
          training: scope.training,
          units: scope.units.length,
          results: results.length,
          approved: count('approved'),
          review: count('review'),
          correction: count('correction'),
          rejected: count('rejected'),
          forms: withForm.length,
          bothSelfies: results.filter((r) => r.selfie_url && r.morning_selfie_url).length,
          formParts: Math.ceil(withForm.length / FORMS_PER_PART),
          agentParts: Math.ceil(results.length / AGENTS_PER_PART),
          resultId: scope.pu ? results[0]?.id ?? null : null,
        },
        { headers: NO_STORE },
      );
    }

    const filters = [
      STATE_NAMES[query.get('status') as ResultState],
      CHANNEL_NAMES[query.get('channel') as Channel],
    ].filter(Boolean).join(', ');
    const part = Math.max(1, Number(query.get('part')) || 1);
    const slice = <T,>(items: T[], size: number) => items.slice((part - 1) * size, part * size);
    const partNumber = (total: number, size: number) => (total > size ? part : undefined);

    const make = async (): Promise<Response> => {
      switch (type) {
        case 'results-pdf': {
          const by = query.get('by');
          const level = by === 'lga' || by === 'ward' || by === 'pu' ? (by as Level) : null;
          return fileResponse(await resultsPdf(scope, results, level, { filters }), reportFileName('Results', scope, 'pdf'), NO_STORE);
        }
        case 'results-xlsx':
          return fileResponse(await resultsWorkbook(scope, results, filters), reportFileName('Results', scope, 'xlsx'), NO_STORE);
        case 'ec8a':
          return fileResponse(
            zip(ec8aFiles(scope, slice(withForm, FORMS_PER_PART))),
            reportFileName('Form-EC8A', scope, 'zip', partNumber(withForm.length, FORMS_PER_PART)),
            NO_STORE,
          );
        case 'agents':
          return fileResponse(
            await agentsPdf(scope, slice(results, AGENTS_PER_PART)),
            reportFileName('Agent-verification', scope, 'pdf', partNumber(results.length, AGENTS_PER_PART)),
            NO_STORE,
          );
        case 'audit':
          return fileResponse(await auditWorkbook(scope, results, filters), reportFileName('Audit-log', scope, 'xlsx'), NO_STORE);
        default:
          throw new ReportError('Choose a report.', 400);
      }
    };
    const response = await make();
    await logEvidence('REPORT_EXPORTED', `report:${type}`, actorFrom(account, req), {
      report: Object.fromEntries(query),
      area: scope.area,
      training: scope.training,
      results: results.length,
    });
    return response;
  } catch (err) {
    if (err instanceof ReportError) return NextResponse.json({ error: err.message }, { status: err.status, headers: NO_STORE });
    console.error('[api/reports] error:', err);
    return NextResponse.json({ error: 'The report could not be made. Try a smaller area.' }, { status: 500, headers: NO_STORE });
  }
}
