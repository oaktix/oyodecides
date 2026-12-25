import { NextRequest, NextResponse } from 'next/server';
import { coversLga } from '@/lib/server/accounts';
import { getElectionModes } from '@/lib/server/election-modes';
import { getAlert, listAlerts, raiseSos, saveReport, setAlertStatus } from '@/lib/server/field-alerts';
import { NO_STORE, denied, getSession } from '@/lib/server/session';
import { logActivity } from '@/lib/server/staff-activity';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: NO_STORE });

/** Alerts for the signed-in staff member's area. `?sos=open` returns only unanswered SOS alerts. */
export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req, await getElectionModes());
    if (!session || session.account.role === 'FIELD_AGENT') return denied(session);
    const alerts = await listAlerts(req.nextUrl.searchParams.get('sos') === 'open');
    return NextResponse.json(
      { alerts: alerts.filter((a) => coversLga(session.account, a.lga_id)).slice(0, 500) },
      { headers: NO_STORE },
    );
  } catch (err) {
    console.error('[api/incidents] GET error:', err);
    return fail('Alerts are temporarily unavailable.', 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req, await getElectionModes());
    if (!session) return denied(session);
    const { account, registered } = session;
    const body = await req.json();

    if (body?.action === 'status') {
      if (account.role === 'FIELD_AGENT') return denied(session);
      const alert = await getAlert(String(body.id ?? ''));
      if (!alert) return fail('This alert no longer exists.', 404);
      if (!coversLga(account, alert.lga_id)) return fail('This alert is outside your assigned LGA.', 403);
      if (body.status !== 'ACKNOWLEDGED' && body.status !== 'RESOLVED') return fail('Invalid status.', 400);
      const updated = await setAlertStatus(alert, body.status, account.name);
      await logActivity(
        account,
        `${body.status === 'RESOLVED' ? 'Resolved' : 'Took charge of'} ${alert.kind === 'SOS' ? 'an SOS' : 'an incident report'}`,
        { lgaId: alert.lga_id, subject: alert.agent_name, training: alert.drill },
      );
      return NextResponse.json({ alert: updated }, { headers: NO_STORE });
    }

    if (account.role !== 'FIELD_AGENT') return denied(session);
    const reporter = {
      name: account.name,
      phone: account.phone,
      registered,
      puId: account.assigned_polling_unit_id,
      source: 'PORTAL' as const,
    };
    const text = String(body.description ?? '').trim().slice(0, 2000);

    if (body?.action === 'sos') {
      return NextResponse.json({ alert: await raiseSos(reporter, text) }, { headers: NO_STORE });
    }
    if (body?.action === 'report') {
      const photoUrl = typeof body.photo_url === 'string' && body.photo_url ? body.photo_url : null;
      const category = String(body.category || 'INCIDENT').slice(0, 60);
      return NextResponse.json(
        { alert: await saveReport(reporter, { category, description: text, photoUrl }) },
        { headers: NO_STORE },
      );
    }
    return fail('Invalid action', 400);
  } catch (err) {
    console.error('[api/incidents] POST error:', err);
    return fail('This could not be sent. Please try again.', 500);
  }
}
