import { NextResponse } from 'next/server';
import { getOrderById, updateOrder, deleteOrder, RELAY_STAGE_ORDER_MAP } from '@/lib/dbClient';
import { getProductionCategory } from '@/lib/productCategory';
import { getVerifiedSession } from '@/lib/serverAuth';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const order = getOrderById(params.id);
    if (!order) {
      return NextResponse.json({ success: false, message: 'Pesanan tidak ditemukan' }, { status: 404 });
    }

    const session = await getVerifiedSession(request);
    if (!session) {
      const rawPhone = String(order.customerPhone || '');
      const maskedPhone = rawPhone.length > 6 ? `${rawPhone.slice(0, 4)}••••${rawPhone.slice(-3)}` : '••••';
      const { hppAmount, realMaterialCost, makloonTasks, ...publicSafe } = order as any;
      return NextResponse.json({
        success: true,
        data: {
          ...publicSafe,
          customerPhone: maskedPhone,
        },
      });
    }

    return NextResponse.json({ success: true, data: order });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal memuat pesanan' }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getVerifiedSession(request);
    const updates = await request.json();

    // Semua update selain public APPROVE_SPK wajib memiliki sesi staf terverifikasi
    if (updates.action !== 'APPROVE_SPK' && !session) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized: Sesi login diperlukan untuk mengubah pesanan.' },
        { status: 401 }
      );
    }

    if (updates.action === 'APPROVE_SPK') {
      const existing = getOrderById(params.id);
      if (!existing) {
        return NextResponse.json({ success: false, message: 'Pesanan tidak ditemukan' }, { status: 404 });
      }

      if (updates.isOwnerBypass && (!session || (session.div !== 'owner' && session.div !== 'admin'))) {
        return NextResponse.json(
          { success: false, message: 'Akses ditolak: Bypass ACC hanya diizinkan untuk Owner/Admin aktif.' },
          { status: 403 }
        );
      }

      // Normalisasi nomor WhatsApp cerdas & fleksibel
      const normalizePhone = (p: string) => {
        const digits = String(p || '').replace(/\D/g, '');
        if (!digits) return '';
        if (digits.startsWith('62')) return '0' + digits.slice(2);
        if (!digits.startsWith('0')) return '0' + digits;
        return digits;
      };

      // Validasi nomor WhatsApp jika bukan bypass owner/admin
      if (!updates.isOwnerBypass) {
        const vNorm = normalizePhone(updates.verificationPhone);
        const tNorm = normalizePhone(existing.customerPhone);

        const isMatch = vNorm === tNorm || 
          (vNorm.length >= 8 && tNorm.length >= 8 && (vNorm.endsWith(tNorm.slice(-8)) || tNorm.endsWith(vNorm.slice(-8))));

        if (!isMatch) {
          return NextResponse.json({
            success: false,
            message: 'Nomor WhatsApp tidak cocok dengan nomor pemesan terdaftar pada SPK ini. Hanya konsumen pemilik pesanan yang berhak meng-ACC.'
          }, { status: 403 });
        }
      }

      const now = new Date();
      const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
      const approverName = updates.isOwnerBypass 
        ? (updates.approverName || 'Owner / Admin (Verifikasi Manual)') 
        : (existing.customerName || 'Konsumen');

      const existingTimestamps = existing.stageTimestamps || {};
      const existingStageIdx = RELAY_STAGE_ORDER_MAP[existing.productionStatus] ?? -1;
      const purchasingStageIdx = RELAY_STAGE_ORDER_MAP['WAITING_PURCHASING'];
      const targetProductionStatus = existingStageIdx < purchasingStageIdx 
        ? 'WAITING_PURCHASING' 
        : existing.productionStatus;

      const approvalUpdates = {
        spkApprovalStatus: 'APPROVED',
        designStatus: 'APPROVED',
        isCustomerAcc: true,
        spkApprovedAt: formattedTimestamp,
        spkApprovedBy: approverName,
        spkApprovedPhone: updates.verificationPhone || existing.customerPhone,
        productionStatus: targetProductionStatus,
        currentDepartmentNotice: existingStageIdx < purchasingStageIdx 
          ? `✅ SPK & Desain telah di-ACC resmi oleh ${approverName} pada ${formattedTimestamp}. Pesanan otomatis diteruskan ke antrean Tim Purchasing & SPK Bahan.`
          : (existing.currentDepartmentNotice || `✅ SPK & Desain telah di-ACC resmi oleh ${approverName} pada ${formattedTimestamp}. Pesanan dalam proses produksi bengkel AL HIJAZ.`),
        stageTimestamps: {
          ...existingTimestamps,
          WAITING_DESIGN: existingTimestamps.WAITING_DESIGN || formattedTimestamp,
          WAITING_APPROVAL: formattedTimestamp,
          ...(existingStageIdx < purchasingStageIdx ? { WAITING_PURCHASING: formattedTimestamp } : {}),
        },
        lastUpdatedAt: formattedTimestamp,
      };

      // Update menggunakan existing.id (ID primer) dan fallback params.id
      let updated = updateOrder(existing.id, approvalUpdates as any);
      if (!updated && params.id !== existing.id) {
        updated = updateOrder(params.id, approvalUpdates as any);
      }
      if (!updated) {
        return NextResponse.json({ success: false, message: 'Gagal memperbarui pesanan di database' }, { status: 500 });
      }

      // Web Push Notification
      try {
        const { sendPushNotificationToAll } = await import('@/lib/webPushServer');
        sendPushNotificationToAll({
          title: `✅ SPK & Desain Di-ACC: ${updated.spkNumber}! 🎉`,
          body: `Disetujui oleh ${approverName}. Tiket siap diteruskan ke antrean Purchasing!`,
          type: 'relay',
          orderId: updated.id,
          url: `/?tab=relay`,
        }).catch(() => {});
      } catch {}

      return NextResponse.json({
        success: true,
        message: 'SPK & Desain berhasil disetujui resmi (Status: ACC SPK/Desain)!',
        data: updated
      });
    }

    // =========================================================================
    // VALIDATION GUARD: Cegah loncat status ke Purchasing sebelum ACC
    // & Cegah kemunduran status jika SPK sudah di-ACC resmi oleh konsumen
    // =========================================================================
    if (updates.productionStatus) {
      const existing = getOrderById(params.id);
      if (existing) {
        const WORKSHOP_STAGES_BEYOND_DESIGN = [
          'WAITING_PURCHASING', 'CUTTING', 'APPLICATION', 'SEWING', 'QC_PACKING', 'WAITING_FINAL_PAYMENT', 'WAITING_SHIPPING', 'COMPLETED'
        ];

        const RELAY_STAGE_ORDER_MAP: Record<string, number> = {
          'WAITING_DP': 0,
          'WAITING_DESIGN': 1,
          'WAITING_APPROVAL': 2,
          'WAITING_PURCHASING': 3,
          'CUTTING': 4,
          'APPLICATION': 5,
          'SEWING': 6,
          'QC_PACKING': 7,
          'WAITING_FINAL_PAYMENT': 8,
          'WAITING_SHIPPING': 9,
          'COMPLETED': 10,
        };

        const existingStageIdx = RELAY_STAGE_ORDER_MAP[existing.productionStatus] ?? -1;
        const newStageIdx = updates.productionStatus ? (RELAY_STAGE_ORDER_MAP[updates.productionStatus] ?? -1) : -1;
        const isRevision = existing.designStatus === 'REVISION' || existing.spkApprovalStatus === 'REVISION_REQUESTED' || updates.designStatus === 'REVISION' || updates.spkApprovalStatus === 'REVISION_REQUESTED';

        // GUARD ANTI-REGRESI MONOTONIK API: Cegah kemunduran status produksi jika bukan revisi resmi
        if (updates.productionStatus && newStageIdx < existingStageIdx && !isRevision) {
          console.warn(`[Anti-Regression Guard API] Menolak penurunan status SPK ${existing.spkNumber} dari ${existing.productionStatus} ke ${updates.productionStatus}`);
          delete updates.productionStatus;
        }

        const isAlreadyApproved = Boolean(
          existing.isCustomerAcc || 
          existing.spkApprovalStatus === 'APPROVED' || 
          existing.spkApprovedAt ||
          WORKSHOP_STAGES_BEYOND_DESIGN.includes(existing.productionStatus)
        );

        // Jika pesanan sudah di-ACC konsumen dan bukan revisi, jangan biarkan status diturunkan kembali ke Menunggu ACC
        if (isAlreadyApproved && !isRevision && (updates.productionStatus === 'WAITING_APPROVAL' || updates.productionStatus === 'WAITING_DESIGN')) {
          delete updates.productionStatus;
          updates.isCustomerAcc = true;
          updates.spkApprovalStatus = 'APPROVED';
          if (!updates.designStatus || updates.designStatus !== 'REVISION') {
            updates.designStatus = 'APPROVED';
          }
        }

        if (updates.productionStatus && WORKSHOP_STAGES_BEYOND_DESIGN.includes(updates.productionStatus)) {
          const isAlreadyBeyondDesign = WORKSHOP_STAGES_BEYOND_DESIGN.includes(existing.productionStatus);
          const isApproved = isAlreadyBeyondDesign || isAlreadyApproved || existing.designStatus === 'APPROVED' || updates.isCustomerAcc || updates.spkApprovalStatus === 'APPROVED';
          if (isRevision && !isAlreadyBeyondDesign) {
            return NextResponse.json({
              success: false,
              message: '⛔ VALIDATION GUARD: Pesanan masih dalam status REVISI DESAIN. Wajib menyelesaikan revisi dan mendapatkan ACC sebelum diteruskan ke Purchasing!'
            }, { status: 400 });
          }
          if (!isApproved) {
            return NextResponse.json({
              success: false,
              message: '⛔ VALIDATION GUARD: Pesanan BELUM DI-ACC oleh konsumen. Dilarang meneruskan ke antrean Purchasing sebelum status berubah menjadi ACC SPK/Desain!'
            }, { status: 400 });
          }
          // Otomatis pastikan flag ACC tercatat
          updates.isCustomerAcc = true;
          updates.spkApprovalStatus = 'APPROVED';
          if (!updates.designStatus || updates.designStatus !== 'REVISION') {
            updates.designStatus = 'APPROVED';
          }

          // Sanitasi notice jika masih terdapat keterangan menunggu ACC
          const checkNotice = updates.currentDepartmentNotice || existing.currentDepartmentNotice || '';
          if (/menunggu.*acc|belum.*acc|konfirmasi acc|siap dikirimkan.*acc|terkunci.*acc/i.test(checkNotice)) {
            const isPerc = getProductionCategory(existing) === 'PERCETAKAN';
            if (updates.productionStatus === 'WAITING_PURCHASING') {
              updates.currentDepartmentNotice = '✅ SPK & Desain telah di-ACC resmi. Pesanan masuk antrean Tim Purchasing & Bahan.';
            } else if (updates.productionStatus === 'APPLICATION' && isPerc) {
              updates.currentDepartmentNotice = '✅ SPK & Desain telah di-ACC resmi. Pesanan masuk proses cetak & produksi percetakan.';
            } else {
              updates.currentDepartmentNotice = '✅ SPK & Desain telah di-ACC resmi. Pesanan dalam proses produksi bengkel AL HIJAZ.';
            }
          }
        }
      }
    }

    const updated = updateOrder(params.id, updates);
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Pesanan tidak ditemukan untuk diperbarui' }, { status: 404 });
    }

    // Trigger otomatis WhatsApp & Web Push ke HP karyawan jika ada perubahan tahapan produksi
    if (updates.productionStatus) {
      // 1. WhatsApp otomatis ke konsumen (Hanya dikirim mulai dari tahap WAITING_APPROVAL ke atas)
      try {
        const normalized = (updates.productionStatus || '').toUpperCase().trim();
        const initialStages = ['WAITING_DP', 'WAITING_DESIGN'];
        if (!initialStages.includes(normalized) && !normalized.includes('DP') && !normalized.includes('DESIGN')) {
          const { sendRelayWhatsAppNotification } = await import('@/lib/whatsappGateway');
          sendRelayWhatsAppNotification(updated, updates.productionStatus, updates.currentDepartmentNotice).catch((e) => {
            console.warn('[WA Gateway PATCH] Gagal:', e);
          });
        }
      } catch (err) {}

      // 2. Web Push Notification ke HP seluruh karyawan
      try {
        const { sendPushNotificationToAll } = await import('@/lib/webPushServer');
        const STAGE_LABELS: Record<string, string> = {
          WAITING_DP: 'Marketing & DP',
          WAITING_DESIGN: 'Studio Desain',
          WAITING_APPROVAL: 'ACC Desain & Konsumen',
          WAITING_PURCHASING: 'Purchasing (Bahan)',
          CUTTING: 'Meja Potong (Cutting)',
          APPLICATION: 'Sablon / Bordir',
          SEWING: 'Operator Jahit',
          QC_PACKING: 'QC & Packaging',
          WAITING_FINAL_PAYMENT: 'Siap Pelunasan',
          WAITING_SHIPPING: 'Ekspedisi & Shipping',
          COMPLETED: 'Pesanan Selesai',
        };
        const toLabel = STAGE_LABELS[updates.productionStatus] || updates.productionStatus;
        sendPushNotificationToAll({
          title: `Estafet Bergeser: ${updated.spkNumber}! ⚡`,
          body: `${updated.customerName} • Masuk ke Meja [${toLabel}]${updates.currentDepartmentNotice ? ` - "${updates.currentDepartmentNotice}"` : ''}`,
          type: 'relay',
          orderId: updated.id,
          url: `/?tab=relay`,
        }).catch((e) => {
          console.warn('[WebPush PATCH] Gagal kirim notif:', e);
        });
      } catch (err) {}
    }

    return NextResponse.json({ success: true, message: 'Pesanan berhasil diperbarui di database', data: updated });
  } catch (error) {
    return NextResponse.json({ success: false, message: 'Gagal memperbarui pesanan' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getVerifiedSession(request);
    if (!session || (session.div !== 'owner' && session.div !== 'admin')) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak: Hanya Owner/Admin yang diizinkan menghapus pesanan.' },
        { status: 403 }
      );
    }
    const { id } = params;
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID pesanan wajib disertakan' }, { status: 400 });
    }
    const success = deleteOrder(id);
    return NextResponse.json({ success, message: success ? 'Pesanan & stok gudang terkait berhasil dihapus' : 'Gagal menghapus pesanan' });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error?.message || 'Gagal menghapus pesanan' }, { status: 500 });
  }
}
