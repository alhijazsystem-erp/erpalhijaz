import { NextResponse } from 'next/server';
import { getDb, saveDb } from '@/lib/dbClient';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = getDb();
    const items = Array.isArray(db.contentPlannerItems) ? db.contentPlannerItems : [];
    return NextResponse.json(
      { success: true, data: items },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil data content planner', error: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const db = getDb();

    if (body.sync === true || Array.isArray(body.items)) {
      db.contentPlannerItems = Array.isArray(body.items) ? body.items : [];
      saveDb(db);
      return NextResponse.json({
        success: true,
        message: 'Batch sync content planner berhasil',
        data: db.contentPlannerItems,
      });
    }

    if (!Array.isArray(db.contentPlannerItems)) {
      db.contentPlannerItems = [];
    }

    const { item, action } = body;

    if (action === 'delete' && body.id) {
      db.contentPlannerItems = db.contentPlannerItems.filter((i: any) => i.id !== body.id);
      saveDb(db);
      return NextResponse.json({
        success: true,
        message: 'Item content planner berhasil dihapus',
        data: db.contentPlannerItems,
      });
    }

    if (item && item.id) {
      const idx = db.contentPlannerItems.findIndex((i: any) => i.id === item.id);
      if (idx >= 0) {
        db.contentPlannerItems[idx] = { ...db.contentPlannerItems[idx], ...item };
      } else {
        db.contentPlannerItems.unshift(item);
      }
      saveDb(db);
      return NextResponse.json({
        success: true,
        message: 'Item content planner berhasil disimpan',
        data: item,
      });
    }

    return NextResponse.json(
      { success: false, message: 'Data item tidak valid' },
      { status: 400 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: 'Gagal menyimpan content planner', error: error?.message },
      { status: 500 }
    );
  }
}
