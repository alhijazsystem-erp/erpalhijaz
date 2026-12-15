import { NextResponse } from 'next/server';
import { getCatalogMasterDb, saveCatalogMasterDb } from '@/lib/dbClient';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = getCatalogMasterDb();
    return NextResponse.json({
      success: true,
      products: data.products,
      fabrics: data.fabrics,
      customDetails: data.customDetails,
      customPrices: data.customPrices,
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
      }
    });
  } catch (error: any) {
    console.error('[API Catalog GET] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil data katalog master', error: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { products, fabrics, customDetails, customPrices } = body;

    const saved = saveCatalogMasterDb(products, fabrics, customDetails, customPrices);

    return NextResponse.json({
      success: true,
      message: 'Data katalog master berhasil disimpan ke server disk',
      products: saved.products,
      fabrics: saved.fabrics,
      customDetails: saved.customDetails,
      customPrices: saved.customPrices,
    });
  } catch (error: any) {
    console.error('[API Catalog POST] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan data katalog master', error: error?.message },
      { status: 500 }
    );
  }
}
