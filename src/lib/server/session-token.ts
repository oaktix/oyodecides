import crypto from 'crypto';
import type { UserRole } from '@/types';

export const SESSION_COOKIE = 'oyo_session';
const DAY_SECONDS = 24 * 60 * 60;
/** Agents sign in where there is coverage, sometimes long before they need it, so theirs lasts longer. */
export const sessionMaxAge = (role: UserRole) => (role === 'FIELD_AGENT' ? 30 : 7) * DAY_SECONDS;

export interface SessionToken {
  uid: string;
  phone: string;
  role: UserRole;
  exp: number;
  /** Unregistered training login: the randomly assigned polling unit */
  traineePuId?: string;
}

function secret(): string {
  const base = process.env.SESSION_SECRET || process.env.SUPABASE_SECRET_KEY;
  if (!base) throw new Error('SESSION_SECRET or SUPABASE_SECRET_KEY must be set');
  return crypto.createHash('sha256').update(`oyo-session-v1:${base}`).digest('hex');
}

const sign = (body: string) => crypto.createHmac('sha256', secret()).update(body).digest('base64url');

export function createSessionToken(token: Omit<SessionToken, 'exp'>): string {
  const exp = Date.now() + sessionMaxAge(token.role) * 1000;
  const body = Buffer.from(JSON.stringify({ ...token, exp })).toString('base64url');
  return `${body}.${sign(body)}`;
}

export function readSessionToken(raw: string | undefined): SessionToken | null {
  const [body, signature] = (raw ?? '').split('.');
  if (!body || !signature) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const token = JSON.parse(Buffer.from(body, 'base64url').toString()) as SessionToken;
    return token.exp > Date.now() ? token : null;
  } catch {
    return null;
  }
}
