import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { sendWhatsApp } from '@/lib/numa/client';
import { formatPhone, phoneKey } from '@/lib/phone';
import { findAccountByPhone, isSuspended } from '@/lib/server/accounts';
import { getElectionModes } from '@/lib/server/election-modes';
import { NO_STORE, hasTraining } from '@/lib/server/session';
import { setSetting } from '@/lib/server/settings-store';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status, headers: NO_STORE });

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const key = phoneKey(body?.phone);
    if (!key) {
      return fail('Please enter a valid WhatsApp phone number (e.g. 08012345678 or +2348012345678).', 400);
    }
    const phone = formatPhone(key);

    const [found, modes] = await Promise.all([findAccountByPhone(phone), getElectionModes()]);
    if (found && isSuspended(found.account)) return fail('This account is suspended. Contact the Super Admin.', 403);
    if (!found?.registered && !hasTraining(modes)) {
      return fail('This phone number is not registered. Please contact your LGA Supervisor.', 403);
    }

    const code = String(crypto.randomInt(100000, 1000000));
    await setSetting(`otp:${key}`, { code, expiresAt: Date.now() + 10 * 60 * 1000, attempts: 0 });

    const sent = await sendWhatsApp(
      phone,
      `🔐 *OYO DECIDES — Portal Login OTP*\n\n` +
        `Your verification code is: *${code}*\n\n` +
        `This code expires in 10 minutes. Enter it on the portal to confirm your WhatsApp is active and sign in.`,
      { reference: `otp-${phone}-${Date.now()}` },
    );
    if (!sent.success) {
      return fail(`Could not deliver OTP to ${phone} on WhatsApp (${sent.error || 'Numa gateway error'}).`, 502);
    }
    return NextResponse.json(
      { ok: true, phone, messageId: sent.message_id || null, deliveryStatus: sent.status || 'queued' },
      { headers: NO_STORE },
    );
  } catch (err) {
    console.error('[api/auth/otp/send] error:', err);
    return fail('Failed to send WhatsApp OTP.', 500);
  }
}
