import { NextRequest, NextResponse } from 'next/server';
import { deliverWaiting, isDeliveryConfigured, secretMatches } from '@/lib/server/partner-sync';
import { NO_STORE } from '@/lib/server/session';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Called every minute by cron-job.org to retry deliveries. Header: Authorization: Bearer CRON_SECRET */
export async function GET(req: NextRequest) {
  const given = req.headers.get('authorization')?.replace(/^Bearer /, '');
  if (!secretMatches(given, process.env.CRON_SECRET)) {
    return NextResponse.json({ error: 'Not allowed.' }, { status: 401, headers: NO_STORE });
  }
  if (!isDeliveryConfigured()) return NextResponse.json({ configured: false }, { headers: NO_STORE });
  try {
    // cron-job.org stops waiting after 30 seconds
    return NextResponse.json({ configured: true, ...(await deliverWaiting(12_000)) }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/partner/cron] error:', err);
    return NextResponse.json({ error: 'Deliveries could not be processed.' }, { status: 500, headers: NO_STORE });
  }
}
