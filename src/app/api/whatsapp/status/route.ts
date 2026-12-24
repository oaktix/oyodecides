import { NextRequest, NextResponse } from 'next/server';
import { getMessageStatus, getNumaGatewayHealth, sendWhatsApp } from '@/lib/numa/client';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * GET /api/whatsapp/status?id=<message_id>
 * Checks live delivery status of a specific Numa message (queued -> processing -> sent -> delivered -> read)
 * or returns overall Numa sender health and recent message delivery statuses.
 */
export async function GET(req: NextRequest) {
  try {
    const messageId = req.nextUrl.searchParams.get('id');

    if (messageId) {
      const message = await getMessageStatus(messageId);
      if (!message) {
        return NextResponse.json({ error: 'Message not found or Numa unavailable' }, { status: 404 });
      }
      return NextResponse.json({ message });
    }

    const health = await getNumaGatewayHealth();
    return NextResponse.json(health);
  } catch (err) {
    console.error('[api/whatsapp/status] GET error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

/**
 * POST /api/whatsapp/status
 * Dispatches or retries a WhatsApp message via Numa and returns the tracked message_id and status.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const to = String(body?.to || '').trim();
    const text = String(body?.text || '').trim();
    const reference = body?.reference ? String(body.reference) : undefined;

    if (!to || !text) {
      return NextResponse.json({ error: 'Missing required fields: to and text' }, { status: 400 });
    }

    const result = await sendWhatsApp(to, text, { reference });
    if (!result.success) {
      return NextResponse.json({ error: result.error || 'Failed to queue message' }, { status: 502 });
    }

    return NextResponse.json({
      success: true,
      message_id: result.message_id,
      status: result.status || 'queued',
    });
  } catch (err) {
    console.error('[api/whatsapp/status] POST error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
