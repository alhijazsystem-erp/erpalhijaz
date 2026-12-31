import { NextResponse } from 'next/server';
import { 
  getAccountingDataDb, 
  saveFixedAssetsDb, 
  saveVendorPayablesDb,
  addTransaction 
} from '@/lib/dbClient';
import { ROLE_GROUPS, requireApiSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = await requireApiSession(request, ROLE_GROUPS.FINANCE, 'Akses ditolak: Hanya Admin & Owner yang berhak mengakses modul akuntansi.');
    if (auth.errorResponse) return auth.errorResponse;
    const data = getAccountingDataDb();
    return NextResponse.json(
      { success: true, ...data },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil data akuntansi', error: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiSession(request, ROLE_GROUPS.FINANCE, 'Akses ditolak: Hanya Admin & Owner yang berhak mengubah data akuntansi.');
    if (auth.errorResponse) return auth.errorResponse;
    const body = await request.json();
    const { action, assets, payables, payablePayment } = body;

    // 1. Simpan Seluruh Aset Tetap
    if (action === 'save_assets' && Array.isArray(assets)) {
      const saved = saveFixedAssetsDb(assets);
      return NextResponse.json({
        success: true,
        message: `${saved.length} aset tetap berhasil disimpan ke database`,
        data: saved,
      });
    }

    // 2. Simpan Seluruh Utang Vendor
    if (action === 'save_payables' && Array.isArray(payables)) {
      const saved = saveVendorPayablesDb(payables);
      return NextResponse.json({
        success: true,
        message: `${saved.length} utang vendor berhasil disimpan ke database`,
        data: saved,
      });
    }

    // 3. Pembayaran Utang Vendor -> Catat Transaksi Pengeluaran Keuangan Kas
    if (action === 'pay_vendor' && payablePayment) {
      const { payableId, vendorName, invoiceNumber, amount, bankAccount = 'BCA', date } = payablePayment;
      
      const txItem = {
        id: `tx-pay-vendor-${Date.now()}`,
        type: 'EXPENSE',
        category: 'Pelunasan Utang Vendor / Suplier Bahan',
        amount: Number(amount),
        bankAccount,
        date: date || new Date().toISOString().split('T')[0],
        description: `Bayar Utang Suplier: ${vendorName} (No. Inv: ${invoiceNumber})`,
        createdAt: new Date().toISOString(),
      };

      const createdTx = addTransaction(txItem);

      return NextResponse.json({
        success: true,
        message: `Pembayaran utang vendor sebesar ${amount} berhasil dicatat ke laporan keuangan`,
        data: createdTx,
      });
    }

    return NextResponse.json(
      { success: false, message: 'Aksi akuntansi tidak dikenali' },
      { status: 400 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: 'Gagal memproses aksi akuntansi', error: error?.message },
      { status: 500 }
    );
  }
}
