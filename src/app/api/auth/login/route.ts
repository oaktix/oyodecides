import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { DemoAccount } from '@/data/oyo-data';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const USERS_KEY = 'live_user_accounts';

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();
    const identifier = String(email || '').trim().toLowerCase();
    const pass = String(password || '').trim();

    if (!identifier || !pass) {
      return NextResponse.json(
        { error: 'Please enter both email/username and password.' },
        { status: 400 },
      );
    }

    const { data, error } = await supabaseAdmin
      .from('system_settings')
      .select('value')
      .eq('key', USERS_KEY)
      .maybeSingle();

    if (error) {
      console.error('[api/auth/login] Supabase read error:', error);
      return NextResponse.json({ error: 'Authentication service unavailable.' }, { status: 500 });
    }

    const accounts: DemoAccount[] = Array.isArray(data?.value) ? (data.value as DemoAccount[]) : [];

    const matched = accounts.find((acc) => {
      const accEmail = (acc.email || '').toLowerCase();
      const accUser = accEmail.split('@')[0];
      const matchesId = accEmail === identifier || accUser === identifier;
      return matchesId && (acc.password || '') === pass;
    });

    if (!matched) {
      return NextResponse.json(
        { error: 'Invalid credentials. Please check your email/username and password.' },
        { status: 401 },
      );
    }

    if (matched.account_status === 'SUSPENDED' || matched.account_status === 'DEACTIVATED') {
      return NextResponse.json(
        { error: 'This account is currently suspended or deactivated. Contact Super Admin.' },
        { status: 403 },
      );
    }

    // Never return password to browser
    const { password: _omitted, ...safeUser } = matched;
    void _omitted;
    return NextResponse.json({ user: safeUser });
  } catch (err) {
    console.error('[api/auth/login] error:', err);
    return NextResponse.json({ error: 'Invalid login request.' }, { status: 400 });
  }
}
