import { NextRequest, NextResponse } from 'next/server';
import { sendRejectionNotice } from '@/lib/rimbra/client';

/**
 * POST /api/whatsapp/notify
 *
 * Called by the Reviewer Desk when rejecting/requesting clarification on
 * a WhatsApp-submitted result, sending a WhatsApp message back to the agent
 * via Rimbra.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone, puName, reason, reviewerNotes } = body as {
      phone?: string;
      puName?: string;
      reason?: string;
      reviewerNotes?: string | null;
    };

    if (!phone || !reason) {
      return NextResponse.json(
        { error: 'Missing required fields: phone and reason' },
        { status: 400 }
      );
    }

    await sendRejectionNotice(phone, puName || 'Polling Unit', reason, reviewerNotes);

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[WhatsApp Notify] Failed to send rejection notice:', message);
    return NextResponse.json(
      { error: 'Failed to send WhatsApp notification', details: message },
      { status: 500 }
    );
  }
}
