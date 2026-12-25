import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { OYO_LGAS, OYO_POLLING_UNITS, type DemoAccount } from '@/data/oyo-data';
import { getElectionForLga, GOVERNORSHIP_ELECTION_ID, LGA_ELECTION_IDS, isLgaElectionWindow } from '@/lib/results/active-election';
import { normalizePhone } from '../send/route';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const OTP_KEY = 'whatsapp_otp_codes';
const USERS_KEY = 'live_user_accounts';

interface OtpRecord {
  code: string;
  expiresAt: number;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const rawPhone = String(body?.phone || '').trim();
    const inputCode = String(body?.code || '').trim();

    if (!rawPhone || !inputCode) {
      return NextResponse.json(
        { error: 'Please enter both your phone number and the 6-digit OTP.' },
        { status: 400 },
      );
    }

    const phone = normalizePhone(rawPhone);

    const { data: otpData } = await supabaseAdmin
      .from('system_settings')
      .select('value')
      .eq('key', OTP_KEY)
      .maybeSingle();

    const store: Record<string, OtpRecord> =
      otpData?.value && typeof otpData.value === 'object' && !Array.isArray(otpData.value)
        ? (otpData.value as Record<string, OtpRecord>)
        : {};

    const record = store[phone];
    if (!record || record.expiresAt < Date.now()) {
      return NextResponse.json(
        { error: 'OTP expired or not found. Please request a new WhatsApp OTP.' },
        { status: 401 },
      );
    }

    if (record.code !== inputCode) {
      return NextResponse.json(
        { error: 'Incorrect OTP code. Please check your WhatsApp message and try again.' },
        { status: 401 },
      );
    }

    // Consume OTP
    delete store[phone];
    await supabaseAdmin.from('system_settings').upsert(
      {
        key: OTP_KEY,
        value: store,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' },
    );

    // Check if phone matches a registered account
    const { data: usersData } = await supabaseAdmin
      .from('system_settings')
      .select('value')
      .eq('key', USERS_KEY)
      .maybeSingle();

    const accounts: DemoAccount[] = Array.isArray(usersData?.value)
      ? (usersData.value as DemoAccount[])
      : [];

    const phoneDigits = phone.replace(/\D/g, '');
    const matched = accounts.find((acc) => {
      const accDigits = (acc.phone || '').replace(/\D/g, '');
      return accDigits && (accDigits === phoneDigits || accDigits.endsWith(phoneDigits.slice(-10)));
    });

    if (matched) {
      const { password: _omitted, ...safeUser } = matched;
      void _omitted;
      return NextResponse.json({ user: safeUser });
    }

    // Test mode fallback: any valid WhatsApp number gets a FIELD_AGENT login with a random LGA & PU
    // (limited to the LGAs that are voting while the LGA elections are on)
    const votingLgas = isLgaElectionWindow()
      ? OYO_LGAS.filter((l) => LGA_ELECTION_IDS[l.id])
      : OYO_LGAS;
    const randomLga = votingLgas[Math.floor(Math.random() * votingLgas.length)];
    const lgaPus = OYO_POLLING_UNITS.filter((pu) => pu.lga_id === randomLga.id);
    const randomPu = lgaPus.length > 0 ? lgaPus[Math.floor(Math.random() * lgaPus.length)] : OYO_POLLING_UNITS[0];

    const guestAgent: Omit<DemoAccount, 'password'> = {
      id: `usr-wa-${phoneDigits.slice(-10)}`,
      name: `Field Agent (${phone})`,
      full_name: `Field Agent (${phone})`,
      title: `Polling Unit Agent — ${randomLga.name}`,
      role: 'FIELD_AGENT',
      email: `${phoneDigits}@whatsapp.oyodecides.ng`,
      phone,
      jurisdiction: `${randomPu.name}, ${randomLga.name}`,
      avatarInitials: 'FA',
      deviceInfo: 'WhatsApp Verified Mobile Agent',
      allowedCapabilities: ['SUBMIT_RESULTS', 'REPORT_INCIDENTS', 'COMMS'],
      restrictedCapabilities: ['CERTIFY_RESULTS'],
      primaryTab: 'field-agent',
      accessibleTabs: ['field-agent', 'messages'],
      assigned_lga_id: randomLga.id,
      assigned_ward_id: randomPu.ward_id,
      assigned_polling_unit_id: randomPu.id,
      assigned_election_ids: [getElectionForLga(randomLga.id)?.electionId ?? GOVERNORSHIP_ELECTION_ID],
      account_status: 'ACTIVE',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return NextResponse.json({ user: guestAgent });
  } catch (err) {
    console.error('[api/auth/otp/verify] error:', err);
    return NextResponse.json({ error: 'OTP verification failed.' }, { status: 500 });
  }
}
