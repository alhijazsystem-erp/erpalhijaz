import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { checkRateLimit } from '@/lib/security';
import {
  SESSION_COOKIE_NAME,
  extractCookieValue,
  verifyErpSessionToken,
} from '@/lib/serverAuth';

function getRequestIp(req: NextRequest): string {
  return (
    req.headers.get('cf-connecting-ip')?.trim() ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    'unknown'
  );
}

function isPublicApiEndpoint(pathname: string, method: string): boolean {
  // 1. Auth endpoints
  if (
    pathname === '/api/auth/login' ||
    pathname === '/api/auth/logout' ||
    pathname === '/api/auth/session' ||
    pathname === '/api/auth/face-challenge' ||
    pathname === '/api/auth/catalog-access'
  ) {
    return true;
  }

  // 2. Password reset submission from login gate (GET tetap dikunci!)
  if (pathname === '/api/password-requests' && method === 'POST') return true;

  // 3. Public read-only branding / catalog / promos / template / push key / Andon read
  if (method === 'GET') {
    if (
      pathname === '/api/settings' ||
      pathname === '/api/garment-sop' ||
      pathname === '/api/catalog' ||
      pathname === '/api/catalog/images' ||
      pathname === '/api/promos' ||
      pathname === '/api/download/format-roster-excel' ||
      pathname === '/api/push/public-key'
    ) {
      return true;
    }
    // Single-order public tracking lookup (/api/orders/[id]) — LIST /api/orders TETAP DIKUNCI!
    if (
      pathname.startsWith('/api/orders/') &&
      pathname !== '/api/orders/sync-batch' &&
      !pathname.endsWith('/photos')
    ) {
      return true;
    }
  }

  // 4. Customer order form (/pesan), tracking payment upload (/track/[id]), AI receipt scan, analytics beacon
  if (method === 'POST') {
    if (
      pathname === '/api/orders' ||
      pathname === '/api/analytics/track' ||
      pathname === '/api/ai/scan-receipt' ||
      pathname === '/api/upload' ||
      (pathname.startsWith('/api/orders/') && pathname.endsWith('/payment'))
    ) {
      return true;
    }
  }

  // 5. Mitra portal & public SPK approval (divalidasi token/no WA/sesi di dalam route)
  if (pathname === '/api/mitra') {
    return true;
  }
  if (method === 'PATCH' && pathname.startsWith('/api/orders/') && pathname !== '/api/orders/sync-batch') {
    return true;
  }

  return false;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method.toUpperCase();

  // Hanya terapkan firewall penuh pada API routes
  if (pathname.startsWith('/api/')) {
    const ip = getRequestIp(request);

    // Rate limiting bertingkat anti-DDoS & anti-brute-force
    let limit = 180;
    let windowMs = 60_000;
    let bucket = `api_${ip}`;

    if (pathname.startsWith('/api/auth/') || pathname === '/api/password-requests') {
      limit = 25;
      windowMs = 5 * 60_000;
      bucket = `auth_${ip}`;
    } else if (pathname.startsWith('/api/ai/') || pathname === '/api/upload') {
      limit = 40;
      windowMs = 60_000;
      bucket = `heavy_${ip}`;
    } else if (pathname === '/api/orders' && method === 'POST') {
      limit = 15;
      windowMs = 60_000;
      bucket = `order_create_${ip}`;
    }

    const rate = checkRateLimit(bucket, limit, windowMs);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: 'Terlalu banyak permintaan dari IP Anda. Mohon tunggu sebentar.',
        },
        {
          status: 429,
          headers: {
            'Retry-After': '60',
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    // Cek sesi terenkripsi untuk seluruh endpoint privat
    if (!isPublicApiEndpoint(pathname, method)) {
      const token =
        request.cookies.get(SESSION_COOKIE_NAME)?.value ||
        extractCookieValue(request.headers.get('cookie'), SESSION_COOKIE_NAME);
      const session = await verifyErpSessionToken(token);
      if (!session) {
        return NextResponse.json(
          {
            success: false,
            error: 'Unauthorized: Sesi login tidak valid atau telah kedaluwarsa.',
          },
          {
            status: 401,
            headers: {
              'Cache-Control': 'no-store, no-cache, must-revalidate',
              'X-Robots-Tag': 'noindex, nofollow',
            },
          }
        );
      }
    }

    const res = NextResponse.next();
    res.headers.set('X-Content-Type-Options', 'nosniff');
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*'],
};
