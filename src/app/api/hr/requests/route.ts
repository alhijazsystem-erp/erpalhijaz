import { NextResponse } from 'next/server';
import { 
  getEmployeeRequestsDb, 
  saveEmployeeRequestDb, 
  updateEmployeeRequestStatusDb, 
  syncMultipleEmployeeRequestsDb,
  addTransaction,
  getDb
} from '@/lib/dbClient';
import { ROLE_GROUPS, hasAllowedRole, requireApiSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const auth = await requireApiSession(request);
    if (auth.errorResponse) return auth.errorResponse;

    const data = getEmployeeRequestsDb();
    const isAdminOrOwner = hasAllowedRole(auth.session, ROLE_GROUPS.ADMIN_OWNER);

    // Anti-IDOR: Staf non-Admin/Owner hanya melihat pengajuan HR miliknya sendiri
    if (!isAdminOrOwner) {
      const uid = auth.session.uid;
      const ownOnly = (list: any[]) =>
        Array.isArray(list) ? list.filter((r: any) => r?.employeeId === uid || r?.userId === uid) : [];
      return NextResponse.json(
        {
          success: true,
          overtimeRequests: ownOnly(data.overtimeRequests),
          reimburseRequests: ownOnly(data.reimburseRequests),
          kasbonRequests: ownOnly(data.kasbonRequests),
        },
        { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
      );
    }

    return NextResponse.json(
      { success: true, ...data },
      { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: 'Gagal mengambil data pengajuan HR', error: error?.message },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiSession(request);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const isAdminOrOwner = hasAllowedRole(auth.session, ROLE_GROUPS.ADMIN_OWNER);

    // 1. Sinkronisasi batch hanya untuk Admin/Owner
    if (body.sync === true || body.batch === true) {
      if (!isAdminOrOwner) {
        return NextResponse.json(
          { success: false, message: 'Akses ditolak: Sinkronisasi batch HR hanya untuk Admin & Owner.' },
          { status: 403 }
        );
      }
      syncMultipleEmployeeRequestsDb({
        overtimeRequests: body.overtimeRequests,
        reimburseRequests: body.reimburseRequests,
        kasbonRequests: body.kasbonRequests,
      });
      const data = getEmployeeRequestsDb();
      return NextResponse.json({
        success: true,
        message: 'Batch sinkronisasi pengajuan HR berhasil',
        ...data,
      });
    }

    const { type, data } = body;
    if (!type || !['overtime', 'reimburse', 'kasbon'].includes(type) || !data) {
      return NextResponse.json(
        { success: false, message: 'Tipe dan data pengajuan tidak valid' },
        { status: 400 }
      );
    }

    // Anti-IDOR: Staf reguler hanya bisa mengajukan atas nama dirinya sendiri dengan status awal PENDING
    const safeData = isAdminOrOwner
      ? data
      : {
          ...data,
          employeeId: auth.session.uid,
          userId: auth.session.uid,
          status: 'PENDING',
        };

    const saved = saveEmployeeRequestDb(type, safeData);
    return NextResponse.json({
      success: true,
      message: `Pengajuan ${type} berhasil disimpan ke server database`,
      data: saved,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: 'Gagal memproses pengajuan HR', error: error?.message },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireApiSession(
      request,
      ROLE_GROUPS.ADMIN_OWNER,
      'Akses ditolak: Hanya Admin & Owner yang berhak menyetujui/mengubah status pengajuan HR.'
    );
    if (auth.errorResponse) return auth.errorResponse;

    const body = await request.json();
    const { type, id, updates, syncToFinance } = body;

    if (!type || !id || !updates) {
      return NextResponse.json(
        { success: false, message: 'Data update status pengajuan tidak lengkap' },
        { status: 400 }
      );
    }

    const updated = updateEmployeeRequestStatusDb(type, id, updates);
    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'Pengajuan tidak ditemukan' },
        { status: 404 }
      );
    }

    // Jika syncToFinance diminta (misal Reimburse di-ACC atau Kasbon dicairkan)
    let financialTx = null;
    if (syncToFinance && updates.status === 'DISBURSED' && type === 'reimburse') {
      try {
        const db = getDb();
        let matchedOrderId: string | undefined = undefined;
        let cleanSpkNumber: string | undefined = undefined;

        if (updated.spkNumber && typeof updated.spkNumber === 'string' && updated.spkNumber.trim()) {
          const rawSpk = updated.spkNumber.trim();
          cleanSpkNumber = rawSpk;
          const targetSpkLower = rawSpk.toLowerCase();
          const matchedOrder = (db.orders || []).find(
            (o: any) =>
              (o.spkNumber && String(o.spkNumber).toLowerCase() === targetSpkLower) ||
              (o.id && String(o.id).toLowerCase() === targetSpkLower)
          );
          if (matchedOrder) {
            matchedOrderId = matchedOrder.id;
            cleanSpkNumber = matchedOrder.spkNumber || rawSpk;
          }
        }

        const combinedText = `${updated.category || ''} ${updated.description || ''}`.toLowerCase();
        let financeCategory = 'Pengeluaran Lainnya';

        if (
          combinedText.includes('bordir') ||
          combinedText.includes('tajima') ||
          combinedText.includes('embroidery')
        ) {
          financeCategory = 'Maklon Bordir Komputer';
        } else if (
          combinedText.includes('sablon') ||
          combinedText.includes('dtf') ||
          combinedText.includes('plastisol') ||
          combinedText.includes('transfer film')
        ) {
          financeCategory = 'Maklon Cetak Sablon DTF & Plastisol';
        } else if (
          combinedText.includes('maklon jahit') ||
          combinedText.includes('makloon jahit') ||
          combinedText.includes('cmt') ||
          combinedText.includes('ongkos jahit')
        ) {
          financeCategory = 'Makloon Jahit & CMT (Subkontrak)';
        } else if (
          combinedText.includes('kain') ||
          combinedText.includes('combed') ||
          combinedText.includes('drill') ||
          combinedText.includes('fleece') ||
          combinedText.includes('lacoste') ||
          combinedText.includes('cotton') ||
          combinedText.includes('rib')
        ) {
          financeCategory = 'Bahan Baku Kain & Rib Utama';
        } else if (
          combinedText.includes('kancing') ||
          combinedText.includes('resleting') ||
          combinedText.includes('zipper') ||
          combinedText.includes('snap button') ||
          combinedText.includes('aksesoris') ||
          combinedText.includes('benang') ||
          combinedText.includes('hangtag') ||
          combinedText.includes('label')
        ) {
          financeCategory = 'Aksesoris, Kancing, Resleting & Benang';
        } else if (
          combinedText.includes('packing') ||
          combinedText.includes('lakban') ||
          combinedText.includes('opp') ||
          combinedText.includes('plastik') ||
          combinedText.includes('trashbag')
        ) {
          financeCategory = 'Perlengkapan Packing, Lakban & ATK';
        } else if (
          combinedText.includes('bensin') ||
          combinedText.includes('bbm') ||
          combinedText.includes('spbu') ||
          combinedText.includes('transport') ||
          combinedText.includes('ekspedisi') ||
          combinedText.includes('kargo') ||
          combinedText.includes('ongkir') ||
          combinedText.includes('tol') ||
          combinedText.includes('parkir') ||
          combinedText.includes('lalamove') ||
          combinedText.includes('gojek') ||
          combinedText.includes('grab') ||
          updated.category === 'BENSIN_TRANSPORT'
        ) {
          financeCategory = 'Bensin, Transport & Ekspedisi Kargo';
        } else if (
          combinedText.includes('konsumsi') ||
          combinedText.includes('makan') ||
          combinedText.includes('warung') ||
          combinedText.includes('kopi') ||
          combinedText.includes('snack') ||
          combinedText.includes('galon') ||
          combinedText.includes('lembur') ||
          updated.category === 'KONSUMSI_LEMBUR'
        ) {
          financeCategory = 'Biaya Konsumsi & Lembur Workshop';
        } else if (
          combinedText.includes('jarum') ||
          combinedText.includes('servis') ||
          combinedText.includes('mesin') ||
          updated.category === 'ALAT_JARUM_BENANG'
        ) {
          financeCategory = 'Pemeliharaan & Servis Mesin Pabrik';
        } else if (updated.category === 'PACKING_LAKBAN') {
          financeCategory = 'Perlengkapan Packing, Lakban & ATK';
        }

        const spkTag = cleanSpkNumber ? ` (SPK: ${cleanSpkNumber})` : '';
        const txItem = {
          id: `tx-rmb-${updated.id}`,
          date: updated.date || new Date().toISOString().split('T')[0],
          type: 'EXPENSE',
          category: financeCategory,
          amount: Number(updated.amount || 0),
          description: `Klaim Reimburse [${financeCategory}] - ${updated.employeeName}: ${updated.description || 'Pengeluaran operasional'}${spkTag}`,
          bankAccount: 'BCA',
          orderId: matchedOrderId,
          spkNumber: cleanSpkNumber,
          receiptUrl: updated.receiptPhotoUrl || '',
          proofUrl: updated.receiptPhotoUrl || '',
          attachmentUrl: updated.receiptPhotoUrl || '',
          createdAt: new Date().toISOString(),
        };

        financialTx = addTransaction(txItem);
      } catch (txErr) {
        console.warn('[HR Request Sync to Finance Error]:', txErr);
      }
    } else if (syncToFinance && updates.status === 'APPROVED' && type === 'kasbon') {
      try {
        const txItem = {
          id: `tx-ksb-${updated.id}`,
          date: updated.date || new Date().toISOString().split('T')[0],
          type: 'EXPENSE',
          category: 'Pengeluaran Lainnya',
          amount: Number(updated.amount || 0),
          description: `Pencairan Kasbon Karyawan - ${updated.employeeName} (${updated.installmentType === '1X_POTONG_BULAN_INI' ? '1x Potong Gaji' : '2x Cicilan'}): ${updated.reason || 'Bantuan kasbon darurat'}`,
          bankAccount: 'BCA',
          createdAt: new Date().toISOString(),
        };

        financialTx = addTransaction(txItem);
      } catch (txErr) {
        console.warn('[HR Kasbon Sync to Finance Error]:', txErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Status ${type} berhasil diperbarui`,
      data: updated,
      financialTx,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: 'Gagal memperbarui status pengajuan HR', error: error?.message },
      { status: 500 }
    );
  }
}
