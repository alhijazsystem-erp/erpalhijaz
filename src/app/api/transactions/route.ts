import { NextResponse } from 'next/server';
import { 
  getDb,
  getTransactions, 
  addTransaction, 
  updateTransaction,
  syncMultipleTransactions, 
  deleteTransaction, 
  getDeletedTransactionIdsDb 
} from '@/lib/dbClient';
import { ROLE_GROUPS, requireApiSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = await requireApiSession(request, ROLE_GROUPS.FINANCE, 'Akses ditolak: Hanya Admin & Owner yang berhak melihat buku kas.');
    if (auth.errorResponse) return auth.errorResponse;
    const db = getDb();
    const { searchParams } = new URL(request.url);
    const sinceParam = searchParams.get('since');
    const headers = { 'Cache-Control': 'no-store, no-cache, must-revalidate' };

    if (sinceParam && db.version && Number(sinceParam) === db.version) {
      return NextResponse.json(
        { success: true, unchanged: true, version: db.version },
        { headers }
      );
    }

    const list = getTransactions();
    const deletedIds = getDeletedTransactionIdsDb();
    return NextResponse.json(
      { success: true, data: list, deletedIds, version: db.version || Date.now() },
      { headers }
    );
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mengambil data transaksi' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiSession(request, ROLE_GROUPS.FINANCE, 'Akses ditolak: Hanya Admin & Owner yang berhak mencatat transaksi kas.');
    if (auth.errorResponse) return auth.errorResponse;
    const body = await request.json();

    // Dukungan sinkronisasi batch (Array transaksi atau objek { transactions: [...] })
    if (Array.isArray(body)) {
      const savedItems = syncMultipleTransactions(body);
      return NextResponse.json(
        { success: true, message: `${savedItems.length} transaksi berhasil disinkronkan ke database`, data: savedItems },
        { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    if (body && Array.isArray(body.transactions)) {
      const savedItems = syncMultipleTransactions(body.transactions);
      return NextResponse.json(
        { success: true, message: `${savedItems.length} transaksi berhasil disinkronkan ke database`, data: savedItems },
        { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    // Single transaction
    const item = addTransaction(body);
    if (!item) {
      return NextResponse.json(
        { success: false, message: 'Transaksi ditolak karena telah dihapus sebelumnya' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: true, message: 'Transaksi kas berhasil dicatat ke database', data: item },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mencatat transaksi' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireApiSession(request, ROLE_GROUPS.FINANCE, 'Akses ditolak: Hanya Admin & Owner yang berhak mengubah transaksi kas.');
    if (auth.errorResponse) return auth.errorResponse;
    const body = await request.json();
    if (!body || !body.id) {
      return NextResponse.json({ success: false, message: 'ID transaksi diperlukan untuk update' }, { status: 400 });
    }
    const item = updateTransaction(body.id, body);
    return NextResponse.json(
      { success: true, message: 'Transaksi berhasil diperbarui', data: item },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Gagal memperbarui transaksi' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireApiSession(request, ROLE_GROUPS.FINANCE, 'Akses ditolak: Hanya Admin & Owner yang berhak menghapus transaksi kas.');
    if (auth.errorResponse) return auth.errorResponse;
    const { searchParams } = new URL(request.url);
    let id = searchParams.get('id');

    if (!id) {
      try {
        const body = await request.json();
        if (body && body.id) id = body.id;
      } catch (e) {}
    }

    if (!id) {
      return NextResponse.json({ success: false, message: 'ID transaksi diperlukan' }, { status: 400 });
    }

    const success = deleteTransaction(id);
    return NextResponse.json(
      { success, message: 'Transaksi berhasil dihapus dari database' },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal menghapus transaksi' }, { status: 500 });
  }
}
