import { NextResponse } from 'next/server';
import { getDb } from '@/lib/dbClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    const db = getDb();
    return NextResponse.json(
      { 
        success: true, 
        version: db.version || Date.now(),
        orderCount: db.orders?.length || 0,
        txCount: db.transactions?.length || 0,
        time: Date.now(),
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0',
          'Pragma': 'no-cache',
          'Expires': '0',
        }
      }
    );
  } catch (error) {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
