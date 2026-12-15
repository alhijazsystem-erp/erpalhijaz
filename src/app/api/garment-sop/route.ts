import { NextResponse } from 'next/server';
import { getGarmentSopDataDb, saveGarmentSopDataDb } from '@/lib/dbClient';
import { getVerifiedSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET(request: Request) {
  try {
    const session = await getVerifiedSession(request);
    const data = getGarmentSopDataDb();

    // Layar TV Andon (/andon) dapat membaca progres line tanpa login, namun kontak/harga/margin disembunyikan
    if (!session) {
      const sanitizedOrders = Array.isArray(data.orders)
        ? data.orders.map((o: any) => ({
            ...o,
            buyerPhone: undefined,
            negotiatedPricePerPcs: undefined,
            minPricePerPcs: undefined,
            hppEstimatePerPcs: undefined,
            notes: undefined,
          }))
        : [];
      return NextResponse.json(
        { success: true, data: { ...data, orders: sanitizedOrders } },
        { headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json({ success: true, data }, { headers: NO_STORE_HEADERS });
  } catch (error: any) {
    console.error('[API /garment-sop GET] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal memuat data SOP Pabrik Garment' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getVerifiedSession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak: Silakan login terlebih dahulu untuk menyimpan SOP.' },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const body = await request.json();
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, message: 'Payload data SOP Pabrik tidak valid' },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const saved = saveGarmentSopDataDb(body);
    return NextResponse.json(
      {
        success: true,
        message: 'Data SOP Pabrik Garment & CMT berhasil disimpan terpusat',
        data: saved,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: any) {
    console.error('[API /garment-sop POST] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan data SOP Pabrik Garment' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
