import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { sendWhatsApp } from '@/lib/numa/client';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const OTP_KEY = 'whatsapp_otp_codes';

interface OtpRecord {
  code: string;
  expiresAt: number;
}

export function normalizePhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+')) return cleaned;
  if (cleaned.startsWith('234') && cleaned.length >= 13) return `+${cleaned}`;
  if (cleaned.startsWith('0') && cleaned.length === 11) return `+234${cleaned.slice(1)}`;
  return `+${cleaned}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawPhone = String(body?.phone || '').trim();
    if (rawPhone.replace(/\D/g, '').length < 10) {
      return NextResponse.json(
        { error: 'Please enter a valid WhatsApp phone number (e.g. 08012345678 or +2348012345678).' },
        { status: 400 },
      );
    }

    const phone = normalizePhone(rawPhone);
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    const { data: existing } = await supabaseAdmin
      .from('system_settings')
      .select('value')
      .eq('key', OTP_KEY)
      .maybeSingle();

    const store: Record<string, OtpRecord> =
      existing?.value && typeof existing.value === 'object' && !Array.isArray(existing.value)
        ? (existing.value as Record<string, OtpRecord>)
        : {};

    // Prune expired OTPs
    const now = Date.now();
    for (const k of Object.keys(store)) {
      if (store[k].expiresAt < now) delete store[k];
    }
    store[phone] = { code, expiresAt };

    await supabaseAdmin.from('system_settings').upsert(
      {
        key: OTP_KEY,
        value: store,
        description: 'Active WhatsApp login OTP codes',
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' },
    );

    const sendRes = await sendWhatsApp(
      phone,
      `🔐 *OYO DECIDES — Portal Login OTP*\n\n` +
        `Your verification code is: *${code}*\n\n` +
        `This code expires in 10 minutes. Enter it on the portal to confirm your WhatsApp is active and sign in.`,
      { reference: `otp-${phone}-${Date.now()}` },
    );

    if (!sendRes.success) {
      return NextResponse.json(
        {
          error: `Could not deliver OTP to ${phone} on WhatsApp (${sendRes.error || 'Numa gateway error'}).`,
        },
        { status: 502 },
      );
    }

    return NextResponse.json({
      ok: true,
      phone,
      messageId: sendRes.message_id || null,
      deliveryStatus: sendRes.status || 'queued',
    });
  } catch (err) {
    console.error('[api/auth/otp/send] error:', err);
    return NextResponse.json({ error: 'Failed to send WhatsApp OTP.' }, { status: 500 });
  }
}
