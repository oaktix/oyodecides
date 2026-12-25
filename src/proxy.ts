import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, readSessionToken } from '@/lib/server/session-token';
import { updateSession } from '@/lib/supabase/middleware';
import type { UserRole } from '@/types';

// Staff pages open only after signing in with a registered phone number. The data behind
// them is checked again by each API route.
const STAFF: UserRole[] = ['SUPER_ADMIN', 'OWNER', 'SUPERVISOR', 'REVIEWER'];
const PAGE_ROLES: Record<string, UserRole[]> = {
  '/admin': ['SUPER_ADMIN'],
  '/verification': ['SUPER_ADMIN', 'REVIEWER'],
  '/discrepancies': ['SUPER_ADMIN', 'REVIEWER'],
  '/supervisors': ['SUPER_ADMIN', 'OWNER', 'SUPERVISOR'],
  '/lga-desks': STAFF,
  '/incidents': STAFF,
  '/evidence': STAFF,
  '/comms': [...STAFF, 'FIELD_AGENT'],
};

export async function proxy(request: NextRequest) {
  const allowed = PAGE_ROLES[`/${request.nextUrl.pathname.split('/')[1]}`];
  if (allowed) {
    const token = readSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
    if (!token || !allowed.includes(token.role)) return NextResponse.redirect(new URL('/portal', request.url));
  }
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - manifest.json / service worker / images / icons
     */
    '/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
