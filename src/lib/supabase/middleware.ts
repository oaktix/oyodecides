import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key';

  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh session
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Public and demo operational routes that don't require external Supabase redirect
  const publicRoutes = [
    '/',
    '/about',
    '/methodology',
    '/results',
    '/coverage',
    '/faq',
    '/contact',
    '/transparency',
    '/lga-desks',
    '/incidents',
    '/allocation',
    '/verification',
    '/evidence',
    '/supervisors',
    '/discrepancies',
    '/field-agent',
    '/admin',
    '/portal',
    '/comms'
  ];
  const isPublicRoute = publicRoutes.some(route => pathname === route || pathname.startsWith('/results/') || pathname.startsWith('/evidence/') || pathname.startsWith('/comms'));
  const isAuthRoute = pathname.startsWith('/auth');
  const isApiRoute = pathname.startsWith('/api');
  const isStaticRoute = pathname.startsWith('/_next') || pathname.startsWith('/favicon') || pathname.startsWith('/manifest.json') || pathname.startsWith('/sw.js');

  // Allow static assets and public API routes
  if (isStaticRoute || isApiRoute) {
    return supabaseResponse;
  }

  // Allow public routes
  if (isPublicRoute) {
    return supabaseResponse;
  }

  // Redirect to portal if not authenticated and on a protected route
  if (!user && !isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = '/portal';
    url.searchParams.set('redirect', pathname);
    return NextResponse.redirect(url);
  }

  // Role-based route protection
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, account_status')
      .eq('id', user.id)
      .single();

    if (profile) {
      // Block suspended/deactivated accounts
      if (profile.account_status === 'SUSPENDED' || profile.account_status === 'DEACTIVATED') {
        if (!pathname.startsWith('/auth/suspended')) {
          const url = request.nextUrl.clone();
          url.pathname = '/auth/suspended';
          return NextResponse.redirect(url);
        }
        return supabaseResponse;
      }

      // Default redirect if authenticated user lands on auth pages
      if (isAuthRoute && !pathname.startsWith('/auth/suspended')) {
        const portalRedirectMap: Record<string, string> = {
          'SUPER_ADMIN': '/admin',
          'OWNER': '/situation-room',
          'SUPERVISOR': '/supervisor',
          'REVIEWER': '/review',
          'FIELD_AGENT': '/agent',
        };
        const dest = portalRedirectMap[profile.role] || '/';
        const url = request.nextUrl.clone();
        url.pathname = dest;
        return NextResponse.redirect(url);
      }

      // Role authorization per portal
      const roleRoutes: Record<string, string[]> = {
        'SUPER_ADMIN': ['/admin', '/situation-room', '/review', '/supervisor', '/agent'],
        'OWNER': ['/situation-room', '/review', '/supervisor'],
        'SUPERVISOR': ['/supervisor'],
        'REVIEWER': ['/review'],
        'FIELD_AGENT': ['/agent'],
      };

      const allowedPrefixes = roleRoutes[profile.role] || [];
      const isProtectedPortal = pathname.startsWith('/admin') || 
                                 pathname.startsWith('/situation-room') || 
                                 pathname.startsWith('/supervisor') || 
                                 pathname.startsWith('/review') || 
                                 pathname.startsWith('/agent');

      if (isProtectedPortal) {
        const hasAccess = allowedPrefixes.some(prefix => pathname.startsWith(prefix));
        if (!hasAccess) {
          const portalRedirectMap: Record<string, string> = {
            'SUPER_ADMIN': '/admin',
            'OWNER': '/situation-room',
            'SUPERVISOR': '/supervisor',
            'REVIEWER': '/review',
            'FIELD_AGENT': '/agent',
          };
          const fallback = portalRedirectMap[profile.role] || '/';
          const url = request.nextUrl.clone();
          url.pathname = fallback;
          return NextResponse.redirect(url);
        }
      }
    }
  }

  return supabaseResponse;
}
