import { NextRequest, NextResponse } from 'next/server';
import type { DemoAccount } from '@/data/oyo-data';
import {
  coversLga,
  deleteAccount,
  listAgents,
  listStaff,
  saveAgent,
  saveStaff,
  withoutPassword,
} from '@/lib/server/accounts';
import { withCheckIns } from '@/lib/server/check-ins';
import { getElectionModes } from '@/lib/server/election-modes';
import { NO_STORE, denied, getSession, hasRole } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

/** Accounts with phone numbers: everyone for admin and situation room, own LGA for other staff. */
export async function GET(request: NextRequest) {
  try {
    const session = await getSession(request, await getElectionModes());
    if (!session || session.account.role === 'FIELD_AGENT') return denied(session);

    const seesAll = session.account.role === 'SUPER_ADMIN' || session.account.role === 'OWNER';
    const users = [...(await listStaff()), ...(await listAgents())].filter(
      (u) =>
        u.id === session.account.id ||
        seesAll ||
        (u.role !== 'SUPER_ADMIN' && u.role !== 'OWNER' && coversLga(session.account, u.assigned_lga_id)),
    );
    return NextResponse.json({ users: await withCheckIns(users.map(withoutPassword)) }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/users/store] GET error:', err);
    return NextResponse.json({ error: 'Accounts are temporarily unavailable.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request, await getElectionModes());
    if (!hasRole(session, 'SUPER_ADMIN')) return denied(session);

    const body = await request.json();
    let error: string | null | undefined = 'Invalid action';
    let needsReplace = false;

    if (body?.action === 'upsert' && body?.user) {
      const user = body.user as DemoAccount;
      if (user.role === 'FIELD_AGENT') {
        const outcome = await saveAgent({
          name: user.name || '',
          phone: user.phone || '',
          puId: user.assigned_polling_unit_id || '',
          previousId: user.id,
          replace: Boolean(body.replace),
        });
        error = outcome.error;
        needsReplace = Boolean(outcome.needsReplace);
      } else {
        error = await saveStaff(withoutPassword(user));
      }
    } else if (body?.action === 'delete' && body?.id) {
      error = body.id === session.account.id ? 'You cannot delete your own account.' : await deleteAccount(String(body.id));
    }

    return error
      ? NextResponse.json({ error, needsReplace }, { status: 422, headers: NO_STORE })
      : NextResponse.json({ ok: true }, { headers: NO_STORE });
  } catch (err) {
    console.error('[api/users/store] POST error:', err);
    return NextResponse.json({ error: 'The account could not be saved. Please try again.' }, { status: 500 });
  }
}
