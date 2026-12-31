import { NextResponse, type NextRequest } from 'next/server';
import type { DemoAccount } from '@/data/oyo-data';
import { ELECTION_SCOPES, getLiveScope, type ElectionModes } from '@/lib/results/active-election';
import type { UserRole } from '@/types';
import { agentAccount, findAccountByPhone, isSuspended, puById } from './accounts';
import {
  SESSION_COOKIE,
  createSessionToken,
  readSessionToken,
  sessionMaxAge,
  type SessionToken,
} from './session-token';

export const NO_STORE = { 'Cache-Control': 'private, no-store' };

export interface Session {
  account: DemoAccount;
  registered: boolean;
}

/**
 * The signed-in user. The account is looked up on every request, so removing, suspending
 * or reassigning someone takes effect immediately.
 */
export async function getSession(req: NextRequest, modes: ElectionModes): Promise<Session | null> {
  const token = readSessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (!token) return null;

  const found = await findAccountByPhone(token.phone);
  if (found) {
    // Someone who practised before being registered proved this phone is theirs, so they stay signed in
    const nowRegistered = Boolean(token.traineePuId) && found.role === 'FIELD_AGENT';
    if ((found.id !== token.uid && !nowRegistered) || isSuspended(found)) return null;
    return { account: found, registered: true };
  }

  const pu = token.traineePuId ? puById.get(token.traineePuId) : undefined;
  if (!pu || !hasTraining(modes)) return null;
  return { account: agentAccount(token.uid, 'Training Agent', token.phone, pu), registered: false };
}

/** Whether anyone may practise. Practice stops everywhere while an election is live. */
export function hasTraining(modes: ElectionModes): boolean {
  return !getLiveScope(modes) && ELECTION_SCOPES.some((scope) => modes[scope] === 'training');
}

export function hasRole(session: Session | null, ...roles: UserRole[]): session is Session {
  return session !== null && roles.includes(session.account.role);
}

export function startSession(res: NextResponse, token: Omit<SessionToken, 'exp'>): NextResponse {
  res.cookies.set(SESSION_COOKIE, createSessionToken(token), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: sessionMaxAge(token.role),
  });
  return res;
}

export function endSession(res: NextResponse): NextResponse {
  res.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0 });
  return res;
}

export function denied(session: Session | null): NextResponse {
  return session
    ? NextResponse.json({ error: 'Your account does not have permission to do this.' }, { status: 403, headers: NO_STORE })
    : NextResponse.json({ error: 'Please sign in again.' }, { status: 401, headers: NO_STORE });
}
