import { NextRequest, NextResponse } from 'next/server';
import { getMessageStatus, getNumaGatewayHealth, sendWhatsApp } from '@/lib/numa/client';
import { getElectionModes } from '@/lib/server/election-modes';
import { NO_STORE, denied, getSession, hasRole } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: NO_STORE });

/**
 * GET ?id=<message_id> gives only the delivery status word, for the login page, which holds the
 * ID of its own code and has no session yet. Without an ID it gives sender health, to admins.
 */
export async function GET(req: NextRequest) {
  try {
    const messageId = req.nextUrl.searchParams.get('id');
    if (messageId) {
      const message = await getMessageStatus(messageId);
      if (!message) return fail('Message not found.', 404);
      // Never the message itself: it can contain a login code
      return NextResponse.json({ message: { status: message.status } }, { headers: NO_STORE });
    }

    const session = await getSession(req, await getElectionModes());
    if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);
    const { connected } = await getNumaGatewayHealth();
    return NextResponse.json({ connected }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/whatsapp/status] GET error:', err);
    return fail('WhatsApp status is unavailable.', 500);
  }
}

/** Sends a WhatsApp message from the platform's number. Admins only. */
export async function POST(req: NextRequest) {
  try {
    const session = await getSession(req, await getElectionModes());
    if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);

    const body = await req.json();
    const to = String(body?.to || '').trim();
    const text = String(body?.text || '').trim();
    if (!to || !text) return fail('Missing required fields: to and text', 400);

    const result = await sendWhatsApp(to, text, { reference: body?.reference ? String(body.reference) : undefined });
    if (!result.success) return fail('The message could not be sent.', 502);
    return NextResponse.json(
      { success: true, message_id: result.message_id, status: result.status || 'queued' },
      { headers: NO_STORE },
    );
  } catch (err) {
    console.error('[api/whatsapp/status] POST error:', err);
    return fail('The message could not be sent.', 500);
  }
}
