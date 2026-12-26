import { NextRequest, NextResponse } from 'next/server';
import { recordCheckIn } from '@/lib/server/check-ins';
import { getElectionModes } from '@/lib/server/election-modes';
import { NO_STORE, denied, getSession, hasRole } from '@/lib/server/session';

/** An agent's attendance selfie, checklist progress and battery level from the portal. */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req, await getElectionModes());
    if (!hasRole(session, 'FIELD_AGENT')) return denied(session);
    const { selfie_url, checklist_done, battery } = await req.json();
    const checkIn = await recordCheckIn(session.account.id, {
      ...(typeof selfie_url === 'string' && selfie_url ? { selfie_url } : {}),
      ...(Number.isInteger(checklist_done) ? { checklist_done } : {}),
      battery: typeof battery === 'number' ? battery : null,
      portal_seen_at: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, checkIn }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/checkin] error:', err);
    return NextResponse.json({ error: 'Check-in could not be saved.' }, { status: 500, headers: NO_STORE });
  }
}
