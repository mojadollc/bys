import { NextResponse, type NextRequest } from 'next/server';

const PROTECTED = ['/dashboard', '/admin'];
const AUTH_PAGES = ['/auth/login', '/auth/register'];

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api';

// Paths we don't want to track (static assets, API, _next internals)
const SKIP_TRACK = /^\/(api|_next|fonts|icons|favicon|sw\.js|manifest|robots|sitemap)/;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const accessToken  = request.cookies.get('bys_access')?.value;
  const refreshToken = request.cookies.get('bys_refresh')?.value;
  const hasSession   = !!(accessToken || refreshToken);

  const isProtected = PROTECTED.some((p) => pathname.startsWith(p));
  const isAuthPage  = AUTH_PAGES.some((p) => pathname.startsWith(p));

  if (isProtected && !hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/login';
    url.searchParams.set('from', pathname);
    return NextResponse.redirect(url);
  }

  if (isAuthPage && hasSession) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // Fire analytics beacon (best-effort, never blocks the response)
  if (!SKIP_TRACK.test(pathname)) {
    const referrer = request.headers.get('referer') ?? '';
    fetch(`${API_BASE}/analytics/track`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': request.headers.get('x-forwarded-for') ?? request.ip ?? '',
        'user-agent': request.headers.get('user-agent') ?? '',
      },
      body: JSON.stringify({ path: pathname, referrer }),
    }).catch(() => null);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*', '/auth/:path*', '/((?!_next/static|_next/image|favicon).*)'],
};
