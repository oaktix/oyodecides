import { NextRequest, NextResponse } from 'next/server';
import { getElectionModes } from '@/lib/server/election-modes';
import { deliverWaiting, isDeliveryConfigured } from '@/lib/server/partner-sync';
import { NO_STORE, denied, getSession, hasRole } from '@/lib/server/session';
import { supabaseAdmin } from '@/lib/server/settings-store';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: NO_STORE });

/** What is waiting to reach the partner, and the latest messages in both directions. */
export async function GET(req: NextRequest) {
  try {
    const session = await getSession(req, await getElectionModes());
    if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);
    const [failing, log] = await Promise.all([
      supabaseAdmin
        .from('partner_sync').select('key, version, attempts, last_error, next_attempt_at', { count: 'exact' })
        .gt('attempts', 0).order('attempts', { ascending: false }).limit(100),
      supabaseAdmin.from('partner_transmissions').select('*').order('id', { ascending: false }).limit(50),
    ]);
    if (failing.error || log.error) throw new Error((failing.error ?? log.error)!.message);
    return NextResponse.json(
      { configured: isDeliveryConfigured(), failing: failing.data, failingCount: failing.count ?? 0, log: log.data },
      { headers: NO_STORE },
    );
  } catch (err) {
    console.error('[api/partner/deliveries] GET error:', err);
    return fail('Partner deliveries could not be loaded. Has supabase/partner_integration.sql been run?', 500);
  }
}

/** Retries failed deliveries now: one result by key, or all of them. */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req, await getElectionModes());
    if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);
    if (!isDeliveryConfigured()) return fail('PARTNER_API_URL and PARTNER_API_KEY are not set.', 409);
    const { key } = await req.json().catch(() => ({ key: undefined }));
    let due = supabaseAdmin.from('partner_sync').update({ next_attempt_at: new Date(0).toISOString() }).gt('attempts', 0);
    if (key) due = due.eq('key', String(key));
    const { error } = await due;
    if (error) throw new Error(error.message);
    return NextResponse.json(await deliverWaiting(40_000), { headers: NO_STORE });
  } catch (err) {
    console.error('[api/partner/deliveries] POST error:', err);
    return fail('The retry could not be started. Please try again.', 500);
  }
}
