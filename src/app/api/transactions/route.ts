import { NextResponse } from 'next/server';
import { 
  getTransactions, 
  addTransaction, 
  updateTransaction,
  syncMultipleTransactions, 
  deleteTransaction, 
  getDeletedTransactionIdsDb 
} from '@/lib/dbClient';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const list = getTransactions();
    const deletedIds = getDeletedTransactionIdsDb();
    return NextResponse.json(
      { success: true, data: list, deletedIds },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal mengambil data transaksi' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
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
