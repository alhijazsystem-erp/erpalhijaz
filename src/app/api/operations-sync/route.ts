import { NextResponse } from 'next/server';
import { getOperationsDataDb, saveOperationsDataDb } from '@/lib/dbClient';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET() {
  try {
    const data = await getOperationsDataDb();
    return NextResponse.json({ success: true, data }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('[GET /api/operations-sync] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Gagal memuat data operasional & inventaris.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const updated = await saveOperationsDataDb(body || {});
    return NextResponse.json({ success: true, data: updated }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('[POST /api/operations-sync] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Gagal menyimpan sinkronisasi operasional.' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
