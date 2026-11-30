import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { DemoAccount } from '@/data/oyo-data';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
);

const USERS_KEY = 'live_user_accounts';

async function readUsers(): Promise<DemoAccount[]> {
  const { data, error } = await supabaseAdmin
    .from('system_settings')
    .select('value')
    .eq('key', USERS_KEY)
    .maybeSingle();

  if (error) throw error;
  return Array.isArray(data?.value) ? (data.value as DemoAccount[]) : [];
}

async function writeUsers(users: DemoAccount[]): Promise<void> {
  const { error } = await supabaseAdmin.from('system_settings').upsert(
    {
      key: USERS_KEY,
      value: users,
      description: 'Live accredited staff, reviewer, and polling unit agent accounts',
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'key' },
  );
  if (error) throw error;
}

export async function GET() {
  try {
    const users = await readUsers();
    const safeUsers = users.map(({ password: _p, ...rest }) => {
      void _p;
      return rest;
    });
    return NextResponse.json({ users: safeUsers });
  } catch (err) {
    console.error('[api/users/store] GET error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const existing = await readUsers();

    if (body?.action === 'upsert' && body?.user) {
      const incoming = body.user as DemoAccount;
      const idx = existing.findIndex((u) => u.id === incoming.id);
      const next = [...existing];
      if (idx >= 0) {
        next[idx] = {
          ...existing[idx],
          ...incoming,
          password: incoming.password || existing[idx].password,
        };
      } else {
        next.push(incoming);
      }
      await writeUsers(next);
      return NextResponse.json({ ok: true, total: next.length });
    }

    if (body?.action === 'delete' && body?.id) {
      const next = existing.filter((u) => u.id !== body.id);
      await writeUsers(next);
      return NextResponse.json({ ok: true, total: next.length });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err) {
    console.error('[api/users/store] POST error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
