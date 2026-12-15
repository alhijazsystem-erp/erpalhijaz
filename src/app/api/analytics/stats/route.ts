import { NextResponse } from 'next/server';
import { getFilteredAnalyticsSummary, clearAllVisits, AnalyticsFilterParams } from '@/lib/analyticsService';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);

    const filters: AnalyticsFilterParams = {};

    const year = searchParams.get('year');
    if (year && year !== 'ALL') filters.year = parseInt(year, 10);

    const month = searchParams.get('month');
    if (month && month !== 'ALL') filters.month = parseInt(month, 10);

    const dayName = searchParams.get('dayName');
    if (dayName && dayName !== 'ALL') filters.dayName = dayName;

    const dateStr = searchParams.get('dateStr');
    if (dateStr) filters.dateStr = dateStr;

    const startDate = searchParams.get('startDate');
    if (startDate) filters.startDate = startDate;

    const endDate = searchParams.get('endDate');
    if (endDate) filters.endDate = endDate;

    const hour = searchParams.get('hour');
    if (hour !== null && hour !== undefined && hour !== '' && hour !== 'ALL' && hour !== '-1') {
      filters.hour = parseInt(hour, 10);
    }

    const referrerSource = searchParams.get('referrerSource');
    if (referrerSource && referrerSource !== 'ALL') filters.referrerSource = referrerSource;

    const device = searchParams.get('device');
    if (device && device !== 'ALL') filters.device = device;

    const summary = getFilteredAnalyticsSummary(filters);

    return NextResponse.json(
      {
        success: true,
        data: summary,
        timestamp: Date.now(),
      },
      {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    );
  } catch (err: any) {
    console.error('[API Analytics Stats] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}

export async function DELETE() {
  try {
    clearAllVisits();
    return NextResponse.json(
      {
        success: true,
        message: 'Seluruh data bawaan telah berhasil dibersihkan. Database analitik sekarang 100% data riil.',
        timestamp: Date.now(),
      },
      {
        status: 200,
        headers: CORS_HEADERS,
      }
    );
  } catch (err: any) {
    console.error('[API Analytics Stats DELETE] Error:', err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
