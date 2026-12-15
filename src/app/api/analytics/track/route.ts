import { NextResponse } from 'next/server';
import { recordNewVisit } from '@/lib/analyticsService';

export const dynamic = 'force-dynamic';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function POST(request: Request) {
  try {
    let body: any = {};
    const contentType = request.headers.get('content-type') || '';
    
    if (contentType.includes('application/json')) {
      body = await request.json();
    } else {
      const text = await request.text();
      try {
        body = JSON.parse(text);
      } catch {
        body = {};
      }
    }

    const forwardedFor = request.headers.get('x-forwarded-for') || '';
    const clientIp = forwardedFor.split(',')[0].trim() || '127.0.0.1';
    const city = request.headers.get('cf-ipcity') || body.city || undefined;
    const country = request.headers.get('cf-ipcountry') || body.country || 'ID';
    const userAgent = request.headers.get('user-agent') || body.userAgent || '';
    const referrer = request.headers.get('referer') || body.referrer || '';

    const newRecord = recordNewVisit({
      visitorId: body.visitorId || body.vid,
      path: body.path || '/',
      pageTitle: body.pageTitle,
      referrer,
      device: body.device,
      browser: body.browser,
      os: body.os,
      userAgent,
      ip: clientIp,
      city,
      country,
    });

    return NextResponse.json(
      {
        success: true,
        visitId: newRecord.id,
        timestamp: newRecord.timestamp,
        liveRealtime: true,
      },
      {
        status: 200,
        headers: CORS_HEADERS,
      }
    );
  } catch (err: any) {
    console.error('[API Analytics Track] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
