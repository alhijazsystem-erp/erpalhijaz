'use server';

import { 
  getOrders, 
  getOrderById, 
  saveOrder, 
  updateOrder, 
  deleteOrder, 
  clearAllOrders, 
  deleteCustomerOrders,
  getDb,
  saveDb,
  RELAY_STAGE_ORDER_MAP 
} from '@/lib/dbClient';
import { MockOrder } from '@/lib/mockData';
import { WorkflowStage, ProductionPhotoProof, WORKSHOP_STAGES_BEYOND_DESIGN } from '@/lib/types';
import { getProductionCategory } from '@/lib/productCategory';
import { broadcastRealtimeUpdate } from '@/lib/realtimeHub';
import { ROLE_GROUPS } from '@/lib/serverAuth';
import { getServerActionSession, requireServerActionSession } from '@/lib/serverActionAuth';

export async function fetchOrders(): Promise<MockOrder[]> {
  try {
    const auth = await requireServerActionSession();
    if (auth.error) return [];
    return getOrders();
  } catch (error) {
    console.error('[Action fetchOrders] Gagal mengambil orders:', error);
    return [];
  }
}

export async function fetchOrderForTracking(id: string): Promise<MockOrder | null> {
  try {
    const order = getOrderById(id);
    if (!order) return null;
    const session = await getServerActionSession();
    if (!session) {
      const rawPhone = String(order.customerPhone || '');
      const maskedPhone = rawPhone.length > 6 ? `${rawPhone.slice(0, 4)}••••${rawPhone.slice(-3)}` : '••••';
      const { hppAmount, realMaterialCost, makloonTasks, ...publicSafe } = order as any;
      return { ...publicSafe, customerPhone: maskedPhone } as MockOrder;
    }
    return order;
  } catch (error) {
    console.error('[Action fetchOrderForTracking] Gagal mengambil order:', error);
    return null;
  }
}

export async function createNewOrder(order: MockOrder): Promise<{ success: boolean; data?: MockOrder; error?: string }> {
  try {
    const session = await getServerActionSession();
    // Jika dipanggil publik (mis. form /pesan atau portal reseller), paksa status awal UNPAID & WAITING_DP
    const safeOrder: MockOrder = session
      ? order
      : {
          ...order,
          paymentStatus: 'UNPAID',
          productionStatus: 'WAITING_DP',
          dpAmount: 0,
          isCustomerAcc: false,
        };
    const saved = saveOrder(safeOrder);

    // Background Web Push Notification (Muncul di HP meski aplikasi ditutup)
    try {
      const { sendPushNotificationToAll } = await import('@/lib/webPushServer');
      const isReseller = !!saved.resellerId;
      sendPushNotificationToAll({
        title: isReseller
          ? `Order Reseller [${saved.dropshipSenderName || saved.resellerName || 'Mitra'}]: ${saved.spkNumber}! 🚀`
          : `Order Baru: ${saved.spkNumber}! 🎉`,
        body: `${saved.customerName} - ${saved.productType} (${saved.totalQty} Pcs) • Status: Menunggu DP`,
        type: 'order',
        orderId: saved.id,
        url: `/?tab=orders`,
      }).catch(() => {});
    } catch {}

    return { success: true, data: saved };
  } catch (error: any) {
    console.error('[Action createNewOrder] Gagal menyimpan order:', error);
    return { success: false, error: error.message };
  }
}

export async function updateOrderStatus(
  orderId: string,
  nextStage: WorkflowStage,
  notice?: string,
  timestamps?: Record<string, string>,
  photos?: ProductionPhotoProof[],
  additionalUpdates?: Partial<MockOrder>
): Promise<{ success: boolean; data?: MockOrder; error?: string }> {
  try {
    const auth = await requireServerActionSession();
    if (auth.error) return { success: false, error: auth.error };
    const existing = getOrderById(orderId);
    if (!existing) {
      return { success: false, error: 'Pesanan tidak ditemukan' };
    }

    // =========================================================================
    // VALIDATION GUARDS (WORKFLOW PIPELINE INTEGRITY)
    // =========================================================================
    // GUARD 1: DP 50% wajib lunas sebelum dialihkan ke Tim Desain (hanya saat awal transisi dari WAITING_DP)
    if (nextStage === 'WAITING_DESIGN' && existing.productionStatus === 'WAITING_DP') {
      const isDpVerified = existing.paymentStatus === 'DP_PAID' || 
                           existing.paymentStatus === 'PAID' || 
                           additionalUpdates?.paymentStatus === 'DP_PAID' || 
                           additionalUpdates?.paymentStatus === 'PAID';
      if (!isDpVerified) {
        return {
          success: false,
          error: '⛔ VALIDATION GUARD: Pembayaran DP minimal 50% belum diverifikasi. Pesanan belum dapat dialihkan ke antrean Tim Desain.'
        };
      }
    }

    const isAlreadyBeyondDesign = WORKSHOP_STAGES_BEYOND_DESIGN.includes(existing.productionStatus);

    // GUARD 2: Kunci ketat alur menuju Purchasing sebelum persetujuan resmi (ACC)
    if (WORKSHOP_STAGES_BEYOND_DESIGN.includes(nextStage)) {
      const isApproved = isAlreadyBeyondDesign ||
                         existing.isCustomerAcc || 
                         existing.spkApprovalStatus === 'APPROVED' || 
                         existing.designStatus === 'APPROVED' ||
                         additionalUpdates?.isCustomerAcc ||
                         additionalUpdates?.spkApprovalStatus === 'APPROVED' ||
                         additionalUpdates?.designStatus === 'APPROVED';

      const isRevision = !isAlreadyBeyondDesign && (
                         existing.designStatus === 'REVISION' || 
                         existing.spkApprovalStatus === 'REVISION_REQUESTED' ||
                         additionalUpdates?.designStatus === 'REVISION' ||
                         additionalUpdates?.spkApprovalStatus === 'REVISION_REQUESTED');

      if (isRevision) {
        return {
          success: false,
          error: '⛔ VALIDATION GUARD: Pesanan masih dalam status REVISI DESAIN. Tim Desain wajib menyelesaikan revisi dan mendapatkan ACC konsumen terlebih dahulu sebelum diteruskan ke Purchasing!'
        };
      }

      if (!isApproved) {
        return {
          success: false,
          error: '⛔ VALIDATION GUARD: Pesanan BELUM DI-ACC oleh konsumen. Dilarang meneruskan ke antrean Purchasing sebelum lembar SPK & Desain disetujui resmi (Status: ACC SPK/Desain)!'
        };
      }
    }

    // GUARD 3: Anti-Regresi Monotonik (Mencegah kemunduran tahapan alur estafet bengkel)
    const existingIdx = RELAY_STAGE_ORDER_MAP[existing.productionStatus] ?? -1;
    const nextIdx = RELAY_STAGE_ORDER_MAP[nextStage] ?? -1;
    const isExplicitRevision = existing.designStatus === 'REVISION' || 
                               existing.spkApprovalStatus === 'REVISION_REQUESTED' ||
                               additionalUpdates?.designStatus === 'REVISION' ||
                               additionalUpdates?.spkApprovalStatus === 'REVISION_REQUESTED';

    if (nextIdx < existingIdx && !isExplicitRevision) {
      console.warn(`[Anti-Regression Guard] Menolak penurunan status SPK ${existing.spkNumber} dari ${existing.productionStatus} ke ${nextStage}`);
      return {
        success: false,
        error: `⛔ REGRESI DITOLAK: Pesanan ${existing.spkNumber} sudah berada di tahap ${existing.productionStatus} yang lebih maju. Alur estafet bengkel tidak dapat dimundurkan ke ${nextStage} tanpa permintaan revisi resmi.`
      };
    }

    const STAGE_DEFAULT_NOTICES: Record<string, string> = {
      WAITING_DP: 'Tugas Marketing / Keuangan: Buat penawaran quotation & verifikasi penerimaan DP 50%.',
      WAITING_DESIGN: 'Tugas Tim Desain: Buat draf visual mockup pakaian & konfirmasi penempatan logo.',
      WAITING_APPROVAL: 'Draf desain & SPK dikirim ke WA konsumen. Menunggu konfirmasi persetujuan (ACC).',
      WAITING_PURCHASING: '✅ SPK & Desain telah di-ACC resmi. Pesanan masuk antrean Tim Purchasing & Bahan.',
      CUTTING: '✂️ Bahan kain siap dihamparkan dan dipotong presisi di Meja Cutting Workshop.',
      APPLICATION: '🎨 Proses cetak grafis sablon / bordir pakaian sedang dikerjakan.',
      SEWING: '🧵 Pengerjaan jahit rakit potongan pakaian sedang berlangsung.',
      QC_PACKING: '🔍 Quality control & packaging akhir produk.',
      WAITING_FINAL_PAYMENT: '💰 Pesanan selesai produksi. Menunggu konfirmasi pelunasan sisa tagihan.',
      WAITING_SHIPPING: '📦 Pesanan lunas & siap diserah-terimakan ke ekspedisi / pengiriman.',
      COMPLETED: '🎉 Pesanan telah diterima konsumen dan selesai 100%!',
    };

    const isStageBeyondDesign = WORKSHOP_STAGES_BEYOND_DESIGN.includes(nextStage);
    let effectiveNotice = notice;
    if (!effectiveNotice) {
      if (isStageBeyondDesign) {
        effectiveNotice = STAGE_DEFAULT_NOTICES[nextStage] || 'Pesanan dalam proses produksi bengkel AL HIJAZ.';
      } else if (existing.currentDepartmentNotice && /menunggu.*acc|belum.*acc|konfirmasi acc|siap dikirimkan.*acc|terkunci.*acc/i.test(existing.currentDepartmentNotice)) {
        effectiveNotice = STAGE_DEFAULT_NOTICES[nextStage] || '✅ SPK & Desain telah di-ACC resmi. Pesanan dalam proses produksi.';
      }
    } else if (isStageBeyondDesign && /menunggu.*acc|belum.*acc|konfirmasi acc|siap dikirimkan.*acc|terkunci.*acc/i.test(effectiveNotice)) {
      effectiveNotice = STAGE_DEFAULT_NOTICES[nextStage] || '✅ SPK & Desain telah di-ACC resmi. Pesanan dalam proses produksi.';
    }

    const updates: Partial<MockOrder> = {
      productionStatus: nextStage,
      ...(effectiveNotice ? { currentDepartmentNotice: effectiveNotice } : {}),
      ...(photos ? { progressPhotos: photos, productionPhotos: photos } : {}),
      ...(timestamps ? { stageTimestamps: timestamps } : {}),
      ...(additionalUpdates || {}),
    };

    // Pastikan pesanan di tahapan produksi bengkel selalu tercatat ACC
    if (isStageBeyondDesign) {
      updates.isCustomerAcc = true;
      updates.spkApprovalStatus = 'APPROVED';
      if (!updates.designStatus || updates.designStatus !== 'REVISION') {
        updates.designStatus = 'APPROVED';
      }
    }

    const updated = updateOrder(orderId, updates);
    if (!updated) {
      return { success: false, error: 'Pesanan tidak ditemukan' };
    }

    // 1. Background Web Push Notification (Muncul di HP meski aplikasi ditutup)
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
      const toLabel = STAGE_LABELS[nextStage] || nextStage;
      sendPushNotificationToAll({
        title: `Estafet Bergeser: ${updated.spkNumber}! ⚡`,
        body: `${updated.customerName} • Masuk ke Meja [${toLabel}]${notice ? ` - "${notice}"` : ''}`,
        type: 'relay',
        orderId: updated.id,
        url: `/?tab=relay`,
      }).catch(() => {});
    } catch {}

    // 2. Trigger WhatsApp Otomatis ke Konsumen secara Asynchronous (Background Job)
    // Alur WA Gateway HANYA DIMULAI saat Tim Desain selesai merancang & mengirim draf ACC ke konsumen.
    // Dilarang keras mengirim WA otomatis saat pesanan masih di antrean Marketing (WAITING_DP) atau baru dioper ke Desain (WAITING_DESIGN).
    try {
      const normalizedStage = (nextStage || '').toUpperCase().trim();
      const initialStages = ['WAITING_DP', 'WAITING_DESIGN'];
      if (!initialStages.includes(normalizedStage) && !normalizedStage.includes('DP') && !normalizedStage.includes('DESIGN')) {
        const { sendRelayWhatsAppNotification } = await import('@/lib/whatsappGateway');
        sendRelayWhatsAppNotification(updated, nextStage, notice).catch((waErr) => {
          console.warn('[WA Gateway] Gagal kirim background notifikasi WhatsApp:', waErr);
        });
      }
    } catch (e) {
      console.warn('[WA Gateway] Import gagal:', e);
    }

    return { success: true, data: updated };
  } catch (error: any) {
    console.error('[Action updateOrderStatus] Gagal memperbarui status order:', error);
    return { success: false, error: error.message };
  }
}

export async function updateFullOrder(
  orderId: string,
  updatedOrder: Partial<MockOrder>
): Promise<{ success: boolean; data?: MockOrder; error?: string }> {
  try {
    const auth = await requireServerActionSession();
    if (auth.error) return { success: false, error: auth.error };
    const res = updateOrder(orderId, updatedOrder);
    if (!res) return { success: false, error: 'Pesanan tidak ditemukan' };
    return { success: true, data: res };
  } catch (error: any) {
    console.error('[Action updateFullOrder] Gagal memperbarui order:', error);
    return { success: false, error: error.message };
  }
}

export async function saveOrderProgressPhotos(
  orderId: string,
  photos: ProductionPhotoProof[]
): Promise<{ success: boolean; data?: MockOrder; error?: string }> {
  try {
    const auth = await requireServerActionSession();
    if (auth.error) return { success: false, error: auth.error };
    const existing = getOrderById(orderId);
    const updatedTimestamps = { ...(existing?.stageTimestamps || {}) };
    photos.forEach((p) => {
      if (p.stage && p.timestamp) {
        updatedTimestamps[p.stage] = p.timestamp;
      }
    });

    const res = updateOrder(orderId, { 
      progressPhotos: photos, 
      productionPhotos: photos,
      stageTimestamps: updatedTimestamps,
      lastUpdatedAt: photos[0]?.timestamp || existing?.lastUpdatedAt
    });
    if (!res) return { success: false, error: 'Pesanan tidak ditemukan' };
    return { success: true, data: res };
  } catch (error: any) {
    console.error('[Action saveOrderProgressPhotos] Gagal menyimpan foto bukti:', error);
    return { success: false, error: error.message };
  }
}

export async function updateSpkApproval(
  orderId: string,
  isApproved: boolean,
  feedbackOrApprover?: string,
  approvedAt?: string,
  verificationPhone?: string,
  isOwnerBypass?: boolean
): Promise<{ success: boolean; data?: MockOrder; error?: string }> {
  try {
    if (isOwnerBypass) {
      const auth = await requireServerActionSession(
        ROLE_GROUPS.ADMIN_OWNER,
        'Akses ditolak: Bypass ACC hanya diizinkan untuk Owner/Admin aktif.'
      );
      if (auth.error) return { success: false, error: auth.error };
    }
    const existing = getOrderById(orderId);
    if (!existing) {
      return { success: false, error: 'Pesanan tidak ditemukan' };
    }

    const now = new Date();
    const formattedTimestamp = approvedAt || `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

    // Normalisasi nomor WhatsApp cerdas & fleksibel
    const normalizePhone = (p?: string) => {
      const digits = String(p || '').replace(/\D/g, '');
      if (!digits) return '';
      if (digits.startsWith('62')) return '0' + digits.slice(2);
      if (!digits.startsWith('0')) return '0' + digits;
      return digits;
    };

    if (isApproved && !isOwnerBypass) {
      const vNorm = normalizePhone(verificationPhone);
      const tNorm = normalizePhone(existing.customerPhone);

      const isMatch = vNorm === tNorm || 
        (vNorm.length >= 8 && tNorm.length >= 8 && (vNorm.endsWith(tNorm.slice(-8)) || tNorm.endsWith(vNorm.slice(-8))));

      if (!isMatch) {
        return { 
          success: false, 
          error: 'Nomor WhatsApp tidak cocok dengan nomor pemesan terdaftar pada SPK ini. Hanya konsumen pemilik pesanan yang berhak meng-ACC.' 
        };
      }
    }

    const existingTimestamps = existing.stageTimestamps || {};
    const approverName = isOwnerBypass 
      ? (feedbackOrApprover || 'Owner / Admin (Verifikasi Manual)') 
      : (existing.customerName || 'Konsumen');

    const existingStageIdx = RELAY_STAGE_ORDER_MAP[existing.productionStatus] ?? -1;
    const isPercetakanOrder = getProductionCategory(existing) === 'PERCETAKAN';
    const nextTargetStage: WorkflowStage = isPercetakanOrder ? 'APPLICATION' : 'WAITING_PURCHASING';
    const targetStageIdx = RELAY_STAGE_ORDER_MAP[nextTargetStage];
    const targetProductionStatus = existingStageIdx < targetStageIdx 
      ? nextTargetStage 
      : existing.productionStatus;

    const updates: Partial<MockOrder> = {
      designStatus: isApproved ? 'APPROVED' : 'REVISION',
      spkApprovalStatus: isApproved ? 'APPROVED' : 'REVISION_REQUESTED',
      ...(isApproved ? {
        isCustomerAcc: true,
        // Konsumen sudah ACC -> Pesanan otomatis dioper ke Tahap Produksi / Purchasing
        productionStatus: targetProductionStatus,
        spkApprovedAt: formattedTimestamp,
        spkApprovedBy: approverName,
        spkApprovedPhone: verificationPhone || existing.customerPhone,
        currentDepartmentNotice: existingStageIdx < targetStageIdx
          ? (isPercetakanOrder
              ? `✅ SPK & Desain telah di-ACC resmi oleh ${approverName} pada ${formattedTimestamp}. Pesanan diteruskan ke Proses Produksi Percetakan (Cetak Merchandise & Finishing).`
              : `✅ SPK & Desain telah di-ACC resmi oleh ${approverName} pada ${formattedTimestamp}. Pesanan otomatis diteruskan ke antrean Tim Purchasing & SPK Bahan.`)
          : (existing.currentDepartmentNotice || `✅ SPK & Desain telah di-ACC resmi oleh ${approverName} pada ${formattedTimestamp}. Pesanan dalam proses produksi bengkel AL HIJAZ.`),
        stageTimestamps: {
          ...existingTimestamps,
          WAITING_DESIGN: existingTimestamps.WAITING_DESIGN || formattedTimestamp,
          WAITING_APPROVAL: formattedTimestamp,
          ...(existingStageIdx < targetStageIdx ? { [nextTargetStage]: formattedTimestamp } : {}),
        },
        lastUpdatedAt: formattedTimestamp,
      } : {
        productionStatus: 'WAITING_DESIGN',
        isCustomerAcc: false,
        spkRevisionNotes: feedbackOrApprover,
        revisionNotes: feedbackOrApprover,
        currentDepartmentNotice: `⚠️ Konsumen mengajukan catatan revisi: "${feedbackOrApprover}". Tim Desain segera lakukan penyesuaian mockup & kirim ulang ACC!`,
        lastUpdatedAt: formattedTimestamp,
      }),
    };

    let res = updateOrder(existing.id, updates);
    if (!res && orderId !== existing.id) {
      res = updateOrder(orderId, updates);
    }
    if (!res) {
      return { success: false, error: 'Gagal memperbarui pesanan di database' };
    }

    // Web Push Notification
    try {
      const { sendPushNotificationToAll } = await import('@/lib/webPushServer');
      if (isApproved) {
        sendPushNotificationToAll({
          title: `✅ SPK & Desain Di-ACC: ${res.spkNumber}! 🎉`,
          body: `Disetujui oleh ${approverName}. Tiket siap diteruskan ke antrean Purchasing!`,
          type: 'relay',
          orderId: res.id,
          url: `/?tab=relay`,
        }).catch(() => {});
      } else {
        sendPushNotificationToAll({
          title: `⚠️ Revisi Desain Masuk: ${res.spkNumber}!`,
          body: `${res.customerName} mengajukan revisi: "${feedbackOrApprover || '-'}"`,
          type: 'relay',
          orderId: res.id,
          url: `/?tab=relay`,
        }).catch(() => {});
      }
    } catch {}

    return { success: true, data: res };
  } catch (error: any) {
    console.error('[Action updateSpkApproval] Gagal:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Menyelesaikan Mockup / Revisi Desain & Otomatis Trigger WhatsApp Gateway Konfirmasi ACC ke Konsumen
 */
export async function submitDesignAndNotifyCustomer(
  orderId: string,
  mockupUrl: string,
  designPlacements?: any,
  notes?: string
): Promise<{ success: boolean; data?: MockOrder; error?: string }> {
  try {
    const auth = await requireServerActionSession();
    if (auth.error) return { success: false, error: auth.error };
    const existing = getOrderById(orderId);
    if (!existing) {
      return { success: false, error: 'Pesanan tidak ditemukan' };
    }

    const now = new Date();
    const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
    const existingTimestamps = existing.stageTimestamps || {};

    const isAlreadyAcc = Boolean(
      existing.isCustomerAcc || 
      existing.spkApprovalStatus === 'APPROVED' || 
      existing.spkApprovedAt ||
      WORKSHOP_STAGES_BEYOND_DESIGN.includes(existing.productionStatus)
    );
    const isRevision = existing.designStatus === 'REVISION' || existing.spkApprovalStatus === 'REVISION_REQUESTED';
    const isPerc = getProductionCategory(existing) === 'PERCETAKAN';
    const defaultNextStage = isPerc ? 'APPLICATION' : 'WAITING_PURCHASING';

    const updates: Partial<MockOrder> = {
      mockupUrl,
      mockupDesign: mockupUrl,
      ...(designPlacements ? { designPlacements } : {}),
      productionStatus: (isAlreadyAcc && !isRevision) ? (existing.productionStatus || defaultNextStage) : 'WAITING_APPROVAL',
      designStatus: (isAlreadyAcc && !isRevision) ? 'APPROVED' : 'WAITING_APPROVAL',
      spkApprovalStatus: (isAlreadyAcc && !isRevision) ? 'APPROVED' : 'PENDING',
      isCustomerAcc: (isAlreadyAcc && !isRevision) ? true : false,
      currentDepartmentNotice: (isAlreadyAcc && !isRevision)
        ? `✅ Draf mockup & logo diperbarui Tim Desain pada ${formattedTimestamp}. Status pesanan tetap ACC Konsumen dan berada di antrean produksi.`
        : `🎨 Draf desain & SPK berhasil diselesaikan Tim Desain pada ${formattedTimestamp}. Permintaan konfirmasi ACC resmi telah dikirim ke WhatsApp konsumen.`,
      stageTimestamps: {
        ...existingTimestamps,
        WAITING_DESIGN: existingTimestamps.WAITING_DESIGN || formattedTimestamp,
        WAITING_APPROVAL: existingTimestamps.WAITING_APPROVAL || formattedTimestamp,
      },
      lastUpdatedAt: formattedTimestamp,
    };

    let updated = updateOrder(existing.id, updates);
    if (!updated && orderId !== existing.id) {
      updated = updateOrder(orderId, updates);
    }
    if (!updated) {
      return { success: false, error: 'Gagal memperbarui pesanan di database' };
    }

    // Trigger WhatsApp Gateway Otomatis
    try {
      const { sendRelayWhatsAppNotification } = await import('@/lib/whatsappGateway');
      sendRelayWhatsAppNotification(updated, 'WAITING_APPROVAL', updates.currentDepartmentNotice).catch((waErr) => {
        console.warn('[WA Gateway submitDesignAndNotifyCustomer] Gagal:', waErr);
      });
    } catch (e) {}

    // Trigger Web Push ke Tim Marketing & Owner
    try {
      const { sendPushNotificationToAll } = await import('@/lib/webPushServer');
      sendPushNotificationToAll({
        title: `Draf Desain Selesai: ${updated.spkNumber}! 🎨`,
        body: `Mockup ${updated.customerName} siap di-ACC konsumen via WhatsApp & Link Tracking.`,
        type: 'relay',
        orderId: updated.id,
        url: `/?tab=relay`,
      }).catch(() => {});
    } catch {}

    return { success: true, data: updated };
  } catch (err: any) {
    console.error('[Action submitDesignAndNotifyCustomer] Gagal:', err);
    return { success: false, error: err.message };
  }
}

export async function updateOrderMockup(
  orderId: string,
  mockupUrl: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession();
    if (auth.error) return { success: false, error: auth.error };
    updateOrder(orderId, { mockupUrl, designStatus: 'WAITING_APPROVAL' });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function recordSpkNotificationSent(
  orderId: string,
  notificationDetails?: any
): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession();
    if (auth.error) return { success: false, error: auth.error };
    updateOrder(orderId, { spkNotificationSentAt: new Date().toISOString() });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteOrderAction(orderId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.ADMIN_OWNER);
    if (auth.error) return { success: false, error: auth.error };
    const res = deleteOrder(orderId);
    return { success: res };
  } catch (error: any) {
    console.error('[Action deleteOrderAction] Gagal menghapus order:', error);
    return { success: false, error: error.message };
  }
}

export async function clearAllOrdersAction(): Promise<{ success: boolean; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.OWNER_ONLY);
    if (auth.error) return { success: false, error: auth.error };
    const res = clearAllOrders();
    return { success: res };
  } catch (error: any) {
    console.error('[Action clearAllOrdersAction] Gagal reset orders:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteCustomerOrdersAction(customerPhoneOrName: string): Promise<{ success: boolean; deletedCount: number; error?: string }> {
  try {
    const auth = await requireServerActionSession(ROLE_GROUPS.ADMIN_OWNER);
    if (auth.error) return { success: false, deletedCount: 0, error: auth.error };
    const count = deleteCustomerOrders(customerPhoneOrName);
    return { success: true, deletedCount: count };
  } catch (error: any) {
    console.error('[Action deleteCustomerOrdersAction] Gagal menghapus order konsumen:', error);
    return { success: false, deletedCount: 0, error: error.message };
  }
}

export async function sendWhatsAppMessageAction(payload: { target: string; message: string }): Promise<{ success: boolean; message: string }> {
  try {
    const auth = await requireServerActionSession();
    if (auth.error) return { success: false, message: auth.error };
    const { sendWhatsAppMessage } = await import('@/lib/whatsappGateway');
    const result = await sendWhatsAppMessage(payload);
    return {
      success: result.success,
      message: result.detail,
    };
  } catch (error: any) {
    return {
      success: false,
      message: error.message || 'Gagal memproses pesan gateway',
    };
  }
}

const STAGE_DEPT_NAMES: Record<string, string> = {
  WAITING_DP: 'Marketing / Keuangan (Bukti DP 50%)',
  WAITING_DESIGN: 'Desain Grafis (Mockup & Setting Master)',
  WAITING_APPROVAL: 'Approval SPK & Mockup Konsumen',
  WAITING_PURCHASING: 'Purchasing (Pengadaan Bahan Baku)',
  CUTTING: 'Meja Potong / Cutting',
  APPLICATION: 'Sablon & Bordir Komputer',
  SEWING: 'Penjahit / CMT',
  QC_PACKING: 'Finishing, QC & Packing',
  FINISHING: 'Finishing, QC & Packing',
  WAITING_FINAL_PAYMENT: 'Keuangan / Marketing (Pelunasan 100%)',
  WAITING_SHIPPING: 'Purchasing & Shipping (Ekspedisi & Kirim)',
  COMPLETED: 'Pesanan Selesai',
};

const STAGE_DEFAULT_NOTICES: Record<string, string> = {
  WAITING_DP: 'Menunggu verifikasi bukti transfer DP 50% sebelum SPK diterbitkan ke workshop.',
  WAITING_DESIGN: 'Tugas masuk ke Tim Desain Grafis: Rancang mockup visual & kirim tautan ACC ke konsumen.',
  WAITING_APPROVAL: 'Draf desain telah dikirim ke konsumen. Menunggu persetujuan resmi (ACC) via link tracking.',
  WAITING_PURCHASING: 'Tugas masuk ke Tim Purchasing: Pengadaan bahan kain & aksesoris di gudang.',
  CUTTING: 'Bahan baku telah lengkap. Tugas masuk ke Meja Potong: Pemotongan pola kain presisi.',
  APPLICATION: 'Kain selesai dipotong. Tugas masuk ke Sablon & Bordir: Proses cetak master desain pakaian.',
  SEWING: 'Aplikasi sablon/bordir selesai. Tugas masuk ke Tim Penjahit / CMT: Perakitan & penjahitan pakaian.',
  QC_PACKING: 'Jahitan selesai. Tugas masuk ke Tim QC & Packing: Pengecekan kualitas 100%, buang benang, steam & polybag.',
  FINISHING: 'Jahitan selesai. Tugas masuk ke Tim QC & Packing: Pengecekan kualitas 100%, buang benang, steam & polybag.',
  WAITING_FINAL_PAYMENT: 'Pakaian selesai diproduksi. Menunggu pelunasan sisa tagihan 50% + ongkir dari konsumen.',
  WAITING_SHIPPING: 'Pelunasan lunas 100%. Tugas masuk ke Tim Shipping: Pengemasan kardus ekspedisi & penyerahan ke kurir.',
  COMPLETED: 'Pesanan telah berhasil dikirim ke customer dan selesai 100%!',
};

/**
 * Khusus Wewenang Role OWNER: Memundurkan Tahap SPK (Rollback) & Membersihkan Foto/Data yang Telah Diinput
 */
export async function rollbackOrderStageAction(params: {
  orderId: string;
  targetStage: WorkflowStage;
  rolledBackBy?: string;
  reason?: string;
}): Promise<{ success: boolean; data?: MockOrder; error?: string }> {
  try {
    const auth = await requireServerActionSession(
      ROLE_GROUPS.OWNER_ONLY,
      'Akses ditolak: Hanya Owner yang berwenang melakukan rollback tahap SPK.'
    );
    if (auth.error) return { success: false, error: auth.error };
    const db = getDb();
    const orderId = params.orderId;
    const targetOrder = db.orders.find((o) => o.id === orderId || o.spkNumber === orderId);
    if (!targetOrder) {
      return { success: false, error: 'Pesanan tidak ditemukan di database' };
    }

    const currentStage = targetOrder.productionStatus;
    const targetStage = params.targetStage;

    if (currentStage === targetStage) {
      return { success: false, error: 'Tahap tujuan harus berbeda dari tahap saat ini' };
    }

    const now = new Date();
    const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
    const actor = params.rolledBackBy || 'Owner (Ardiansyah Saputra, S.E)';

    // Urutan hierarki stage estafet
    const STAGE_ORDER: WorkflowStage[] = [
      'WAITING_DP',
      'WAITING_DESIGN',
      'WAITING_APPROVAL',
      'WAITING_PURCHASING',
      'CUTTING',
      'APPLICATION',
      'SEWING',
      'QC_PACKING',
      'WAITING_FINAL_PAYMENT',
      'WAITING_SHIPPING',
      'COMPLETED'
    ];

    const currentIdx = STAGE_ORDER.indexOf(currentStage);
    const targetIdx = STAGE_ORDER.indexOf(targetStage);

    // Kumpulkan seluruh tahap yang dibatalkan
    const rolledBackStages = new Set<string>();
    if (currentIdx !== -1 && targetIdx !== -1 && currentIdx > targetIdx) {
      for (let i = targetIdx + 1; i <= currentIdx; i++) {
        rolledBackStages.add(STAGE_ORDER[i]);
      }
    } else {
      rolledBackStages.add(currentStage);
    }
    if (rolledBackStages.has('QC_PACKING')) rolledBackStages.add('FINISHING');

    // 1. Bersihkan Foto Bukti Pengerjaan pada tahap yang dimundurkan
    const existingPhotos = (targetOrder.progressPhotos || targetOrder.productionPhotos || []) as ProductionPhotoProof[];
    const cleanedPhotos = existingPhotos.filter((p) => !rolledBackStages.has(p.stage));

    // 2. Bersihkan Timestamp tahap yang dimundurkan
    const updatedTimestamps = { ...(targetOrder.stageTimestamps || {}) };
    rolledBackStages.forEach((stg) => {
      delete updatedTimestamps[stg];
    });

    // 3. Bersihkan Stok Bahan Baku & Transaksi Kas Belanja Bahan jika pemunduran membatalkan Meja Potong / Purchasing
    const isRollingBackFromPurchasingOrBeyond = 
      rolledBackStages.has('CUTTING') || 
      rolledBackStages.has('APPLICATION') || 
      rolledBackStages.has('WAITING_PURCHASING');

    if (isRollingBackFromPurchasingOrBeyond) {
      if (Array.isArray(db.inventory)) {
        db.inventory = db.inventory.filter((item: any) => {
          const matchSpk = (item.alokasiSpk && item.alokasiSpk === targetOrder.spkNumber) ||
                           (item.notes && item.notes.includes(targetOrder.spkNumber));
          return !matchSpk;
        });
      }

      // Bersihkan transaksi kas belanja bahan untuk SPK ini
      if (Array.isArray(db.transactions)) {
        db.transactions = db.transactions.filter((tx: any) => {
          const isPurchasingExpense = tx.type === 'EXPENSE' && 
                                     (tx.category === 'Bahan Baku Kain & Rib Utama' || tx.operatorRole === 'purchasing') &&
                                     (tx.spkNumber === targetOrder.spkNumber || (tx.description && tx.description.includes(targetOrder.spkNumber)));
          return !isPurchasingExpense;
        });
      }

      targetOrder.purchasedMaterialsSummary = undefined;
    }

    // 4. Update status dan deskripsi notice
    const deptLabel = STAGE_DEPT_NAMES[targetStage] || targetStage;
    const defaultNotice = STAGE_DEFAULT_NOTICES[targetStage] || `Pesanan berada di divisi ${deptLabel}.`;
    const reasonClause = params.reason?.trim() ? ` Catatan Owner: "${params.reason.trim()}".` : '';
    const newNotice = `Tahap SPK dimundurkan ke ${deptLabel} oleh ${actor} pada ${formattedTimestamp}.${reasonClause} ${defaultNotice}`;

    targetOrder.productionStatus = targetStage;
    targetOrder.progressPhotos = cleanedPhotos;
    targetOrder.productionPhotos = cleanedPhotos;
    targetOrder.stageTimestamps = updatedTimestamps;
    targetOrder.currentDepartmentNotice = newNotice;
    targetOrder.lastUpdatedAt = formattedTimestamp;

    // Reset approval jika dimundurkan ke tahap desain atau DP
    if (targetStage === 'WAITING_DESIGN' || targetStage === 'WAITING_DP') {
      targetOrder.isCustomerAcc = false;
      targetOrder.spkApprovalStatus = 'PENDING';
      targetOrder.spkApprovedAt = undefined;
      targetOrder.spkApprovedBy = undefined;
    }

    // Reset status pembayaran jika dimundurkan ke WAITING_DP
    if (targetStage === 'WAITING_DP') {
      targetOrder.paymentStatus = 'UNPAID';
      targetOrder.dpAmount = 0;
      targetOrder.remainingAmount = targetOrder.totalPrice || 0;
      targetOrder.payments = [];
      targetOrder.paymentProofUrl = undefined;
      // Hapus transaksi kas masuk DP untuk pesanan ini agar buku kas dan SPK sinkron bersih
      if (Array.isArray(db.transactions)) {
        db.transactions = db.transactions.filter((tx: any) => {
          const isDpTx = (tx.type === 'INCOME') &&
            (tx.orderId === targetOrder.id || tx.spkNumber === targetOrder.spkNumber || (tx.description && tx.description.includes(targetOrder.spkNumber)));
          return !isDpTx;
        });
      }
    } else if (rolledBackStages.has('WAITING_SHIPPING') || rolledBackStages.has('COMPLETED')) {
      if (targetOrder.paymentStatus === 'PAID' && targetStage === 'WAITING_FINAL_PAYMENT') {
        targetOrder.paymentStatus = 'DP_PAID';
        targetOrder.remainingAmount = targetOrder.remainingAmount || (targetOrder.totalPrice ? Math.round(targetOrder.totalPrice * 0.5) : 0);
      }
    }

    saveDb(db);

    broadcastRealtimeUpdate({ type: 'orders_updated', orderId: targetOrder.id });
    broadcastRealtimeUpdate({ type: 'inventory_updated' });
    broadcastRealtimeUpdate({ type: 'finance_updated' });

    return { success: true, data: targetOrder };
  } catch (error: any) {
    console.error('[Action rollbackOrderStageAction] Gagal:', error);
    return { success: false, error: error.message };
  }
}

export async function deleteOrderPhotoAction(params: {
  orderId: string;
  photoId?: string;
  photoUrl?: string;
  stage?: WorkflowStage | string;
}): Promise<{ success: boolean; data?: MockOrder; error?: string }> {
  try {
    const auth = await requireServerActionSession();
    if (auth.error) return { success: false, error: auth.error };
    const db = getDb();
    const cleanId = params.orderId.trim().toLowerCase();
    const targetOrder = db.orders.find(
      (o) =>
        o.id === params.orderId ||
        o.spkNumber === params.orderId ||
        (o.id && o.id.toLowerCase() === cleanId) ||
        (o.spkNumber && o.spkNumber.toLowerCase() === cleanId)
    );

    if (!targetOrder) {
      return { success: false, error: 'Pesanan tidak ditemukan di database' };
    }

    const normUrl = (params.photoUrl || '').trim();
    const normId = (params.photoId || '').trim();

    const photoFilter = (p: ProductionPhotoProof) => {
      if (normId && p.id === normId) return false;
      if (normUrl && (p.photoUrl === normUrl || (p as any).url === normUrl)) return false;
      if (normUrl && p.photoUrl && (normUrl.includes(p.photoUrl) || p.photoUrl.includes(normUrl))) return false;
      return true;
    };

    const updatedProgress = ((targetOrder.progressPhotos || []) as ProductionPhotoProof[]).filter(photoFilter);
    const updatedProduction = ((targetOrder.productionPhotos || []) as ProductionPhotoProof[]).filter(photoFilter);

    // Daftarkan ke blacklist deletedPhotoUrls pada pesanan
    targetOrder.deletedPhotoUrls = targetOrder.deletedPhotoUrls || [];
    if (normUrl && !targetOrder.deletedPhotoUrls.includes(normUrl)) {
      targetOrder.deletedPhotoUrls.push(normUrl);
    }
    if (normId && !targetOrder.deletedPhotoUrls.includes(normId)) {
      targetOrder.deletedPhotoUrls.push(normId);
    }

    targetOrder.progressPhotos = updatedProgress;
    targetOrder.productionPhotos = updatedProduction;

    // Bersihkan stageTimestamps jika tidak ada lagi foto pada tahap tersebut
    const targetStage = params.stage;
    if (targetStage && targetOrder.stageTimestamps && targetOrder.stageTimestamps[targetStage as WorkflowStage]) {
      const remainingForStage = updatedProgress.filter((p) => p.stage === targetStage);
      if (remainingForStage.length === 0) {
        delete targetOrder.stageTimestamps[targetStage as WorkflowStage];
      }
    }

    saveDb(db);

    try {
      broadcastRealtimeUpdate({
        type: 'PHOTO_DELETED',
        orderId: targetOrder.id,
        spkNumber: targetOrder.spkNumber,
        photoId: normId,
        photoUrl: normUrl,
        photos: updatedProgress,
      });
      broadcastRealtimeUpdate({ type: 'orders_updated', orderId: targetOrder.id });
    } catch (e) {
      console.warn('[Action deleteOrderPhotoAction] Broadcast warning:', e);
    }

    return { success: true, data: targetOrder };
  } catch (error: any) {
    console.error('[Action deleteOrderPhotoAction] Gagal:', error);
    return { success: false, error: error.message };
  }
}


