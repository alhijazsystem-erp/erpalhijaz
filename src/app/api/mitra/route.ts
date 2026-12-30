import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getOrders, updateOrder } from '@/lib/dbClient';
import { INITIAL_PRODUCTION_PARTNERS, MakloonTaskItem, ProductionPartner } from '@/lib/partnerData';
import { ROLE_GROUPS, getVerifiedSession, requireApiSession } from '@/lib/serverAuth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * Normalisasi nomor HP Indonesia (e.g. +62812 -> 0812)
 */
function normalizePhone(phone: string): string {
  if (!phone) return '';
  let clean = phone.replace(/[^0-9]/g, '');
  if (clean.startsWith('62')) {
    clean = '0' + clean.slice(2);
  }
  return clean;
}

/**
 * Mask nama konsumen untuk perlindungan privasi
 */
function maskCustomerName(name: string): string {
  if (!name) return 'Konsumen AL HIJAZ';
  const parts = name.trim().split(' ');
  if (parts.length === 1) {
    const single = parts[0];
    if (single.length <= 2) return single + '***';
    return single.slice(0, 2) + '***';
  }
  return parts.map(p => {
    if (p.length <= 2) return p;
    return p.slice(0, 2) + '***';
  }).join(' ');
}

// GET /api/mitra?phone=...&token=...&spk=...
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const phoneParam = searchParams.get('phone') || '';
    const tokenParam = searchParams.get('token') || '';
    const spkParam = searchParams.get('spk') || '';

    const cleanPhone = normalizePhone(phoneParam);
    const cleanToken = tokenParam.trim();
    const cleanSpk = spkParam.trim().toLowerCase();

    // Anti-IDOR: Pencarian berbasis nomor SPK saja atau tanpa parameter wajib sesi staf internal
    if (!cleanPhone && !cleanToken) {
      const session = await getVerifiedSession(req);
      if (!session) {
        return NextResponse.json(
          { success: false, message: 'Token mitra atau nomor HP terdaftar wajib disertakan.' },
          { status: 401 }
        );
      }
    }

    const allOrders = getOrders();

    // 1. Ambil seluruh tugas maklon dari semua order
    interface PartnerTaskView {
      task: MakloonTaskItem;
      orderInfo: {
        orderId: string;
        spkNumber: string;
        productType: string;
        fabricType: string;
        fabricColor: string;
        sleeveType?: string;
        totalQty: number;
        sizes: { size: string; qty: number }[];
        deadline: string;
        mockupUrl?: string;
        designPlacements?: any;
        notes?: string;
        customerMasked: string;
        orderDate?: string;
        orderStatus: string;
      };
    }

    const matchedTasks: PartnerTaskView[] = [];
    let detectedPartner: Partial<ProductionPartner> | null = null;

    for (const order of allOrders) {
      const makloonList: MakloonTaskItem[] = Array.isArray(order.makloonTasks) ? order.makloonTasks : [];
      
      for (const t of makloonList) {
        let isMatch = false;

        if (cleanToken && (t.magicToken === cleanToken || t.id === cleanToken || order.id === cleanToken)) {
          isMatch = true;
        } else if (cleanSpk && (t.spkNumber.toLowerCase() === cleanSpk || order.spkNumber.toLowerCase() === cleanSpk)) {
          isMatch = true;
        } else if (cleanPhone && normalizePhone(t.partnerPhone) === cleanPhone) {
          isMatch = true;
        }

        if (isMatch) {
          if (!detectedPartner) {
            detectedPartner = {
              name: t.partnerName,
              phone: t.partnerPhone,
              category: t.category,
            };
          }

          matchedTasks.push({
            task: t,
            orderInfo: {
              orderId: order.id,
              spkNumber: order.spkNumber,
              productType: order.productType || 'Apparel Custom',
              fabricType: order.fabricType || 'Bahan Standar',
              fabricColor: order.fabricColor || 'Sesuai Desain',
              sleeveType: order.sleeveType,
              totalQty: order.totalQty || 0,
              sizes: Array.isArray(order.sizes) ? order.sizes.map(s => ({ size: s.size, qty: s.qty })) : [],
              deadline: t.deadline || order.deadline || 'Sesuai Target',
              mockupUrl: order.mockupUrl || order.items?.[0]?.mockupUrl,
              designPlacements: order.designPlacements,
              notes: t.notes || order.notes,
              customerMasked: maskCustomerName(order.customerName || order.organization),
              orderDate: order.orderDate,
              orderStatus: order.productionStatus,
            },
          });
        }
      }
    }

    // Jika filter berdasarkan nomor telepon dan belum ada penugasan maklon spesifik,
    // tetap cari apakah nomor tersebut terdaftar di master mitra
    if (!detectedPartner && cleanPhone) {
      const masterPartner = INITIAL_PRODUCTION_PARTNERS.find(p => normalizePhone(p.phone) === cleanPhone);
      if (masterPartner) {
        detectedPartner = masterPartner;
      }
    }

    // Return daftar tugas terurut dari yang terbaru
    matchedTasks.sort((a, b) => new Date(b.task.assignedAt).getTime() - new Date(a.task.assignedAt).getTime());

    return NextResponse.json({
      success: true,
      partner: detectedPartner,
      tasks: matchedTasks,
      totalActive: matchedTasks.filter(t => !['QC_ACCEPTED', 'REJECTED'].includes(t.task.status)).length,
      totalCompleted: matchedTasks.filter(t => t.task.status === 'QC_ACCEPTED').length,
    });
  } catch (error: any) {
    console.error('[API Mitra] Error GET:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/mitra
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, orderId, taskId, proofPhotoUrl, proofNotes, partnerPhone, partnerName, category, ratePerUnit, totalQty, notes, deadline } = body;

    const allOrders = getOrders();
    const targetOrder = allOrders.find(o => o.id === orderId || o.spkNumber === orderId);

    if (!targetOrder) {
      return NextResponse.json({ success: false, error: 'Pesanan SPK tidak ditemukan' }, { status: 404 });
    }

    const currentTasks: MakloonTaskItem[] = Array.isArray(targetOrder.makloonTasks) ? [...targetOrder.makloonTasks] : [];

    // ACTION: ASSIGN TASK DARI INTERNAL AL HIJAZ (WAJIB SESI STAF TEROTORISASI)
    if (action === 'assign_task') {
      const auth = await requireApiSession(
        req,
        ROLE_GROUPS.MITRA_INTERNAL,
        'Akses ditolak: Hanya staf produksi/PPIC/Admin/Owner yang berhak menugaskan maklon.'
      );
      if (auth.errorResponse) return auth.errorResponse;
      const generatedToken = crypto.randomBytes(4).toString('hex');
      const qtyNum = Number(totalQty) || targetOrder.totalQty || 1;
      const rateNum = Number(ratePerUnit) || 0;
      const totalCostNum = rateNum * qtyNum;

      const newTask: MakloonTaskItem = {
        id: `mkl-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        orderId: targetOrder.id,
        spkNumber: targetOrder.spkNumber,
        partnerName: partnerName || 'Mitra Produksi',
        partnerPhone: partnerPhone || '',
        category: category || 'CMT_JAHIT',
        assignedAt: new Date().toISOString(),
        deadline: deadline || targetOrder.deadline,
        ratePerUnit: rateNum,
        totalQty: qtyNum,
        totalCost: totalCostNum,
        notes: notes || '',
        status: 'PENDING_DELIVERY',
        magicToken: generatedToken,
        paymentStatus: 'UNPAID',
      };

      currentTasks.push(newTask);

      const updated = updateOrder(targetOrder.id, {
        makloonTasks: currentTasks,
        currentDepartmentNotice: `🧵 SPK ${targetOrder.spkNumber} ditugaskan ke Mitra ${newTask.partnerName} (${newTask.category}) senilai Rp ${totalCostNum.toLocaleString('id-ID')}.`,
      });

      const portalLink = `https://www.alhijaz-management-system.com/mitra?token=${generatedToken}`;
      const waText = encodeURIComponent(
        `*PENUGASAN MAKLON RESMI - AL HIJAZ GARMENT*\n` +
        `Halo Mitra *${newTask.partnerName}*,\n\n` +
        `Ada penugasan pengerjaan produksi dari AL HIJAZ GARMENT:\n` +
        `📋 *No. SPK*: *${targetOrder.spkNumber}*\n` +
        `👕 *Produk*: ${targetOrder.productType} (${qtyNum} Pcs)\n` +
        `🏷️ *Kategori*: ${newTask.category}\n` +
        `💰 *Tarif Maklon*: Rp ${rateNum.toLocaleString('id-ID')} / pcs (Total: *Rp ${totalCostNum.toLocaleString('id-ID')}*)\n` +
        `📅 *Target Deadline*: ${newTask.deadline || '-'}\n\n` +
        `Silakan periksa lembar kerja visual & mockup HD di Portal Mitra AL HIJAZ:\n` +
        `🔗 ${portalLink}\n\n` +
        `_Mohon klik tombol "Konfirmasi Terima Bahan" di portal begitu bahan kain tiba di workshop Anda. Terima kasih!_`
      );

      return NextResponse.json({
        success: true,
        task: newTask,
        portalLink,
        whatsappUrl: `https://wa.me/${normalizePhone(newTask.partnerPhone)}?text=${waText}`,
      });
    }

    // CARI TASK YANG AKAN DI-UPDATE OLEH MITRA
    const taskIndex = currentTasks.findIndex(t => t.id === taskId || t.magicToken === taskId);
    if (taskIndex === -1) {
      return NextResponse.json({ success: false, error: 'Tugas maklon tidak ditemukan' }, { status: 404 });
    }

    const targetTask = currentTasks[taskIndex];

    // ACTION: QC ACCEPTANCE (INTERNAL AL HIJAZ — WAJIB SESI STAF TEROTORISASI)
    if (action === 'qc_accept') {
      const auth = await requireApiSession(
        req,
        ROLE_GROUPS.MITRA_INTERNAL,
        'Akses ditolak: Hanya tim QC/Produksi/Admin/Owner yang berhak meloloskan QC maklon.'
      );
      if (auth.errorResponse) return auth.errorResponse;

      targetTask.status = 'QC_ACCEPTED';
      targetTask.qcAcceptedAt = new Date().toISOString();

      updateOrder(targetOrder.id, {
        makloonTasks: currentTasks,
        currentDepartmentNotice: `⭐ Hasil pekerjaan maklon dari Mitra ${targetTask.partnerName} telah LOLOS QC Workshop AL HIJAZ.`,
      });

      return NextResponse.json({ success: true, message: 'Hasil maklon berhasil disetujui (Lolos QC)' });
    }

    // ANTI-IDOR UNTUK AKSI MITRA: Wajib memiliki sesi staf internal ATAU menyertakan magicToken / nomor HP mitra yang cocok
    const staffSession = await getVerifiedSession(req);
    if (!staffSession) {
      const providedToken = String(body.magicToken || body.token || '').trim();
      const providedPhone = normalizePhone(String(body.partnerPhone || body.phone || ''));
      const tokenMatches = Boolean(
        targetTask.magicToken &&
        (providedToken === targetTask.magicToken || String(taskId || '').trim() === targetTask.magicToken)
      );
      const phoneMatches = Boolean(
        providedPhone &&
        targetTask.partnerPhone &&
        normalizePhone(targetTask.partnerPhone) === providedPhone
      );

      if (!tokenMatches && !phoneMatches) {
        return NextResponse.json(
          { success: false, error: 'Akses ditolak: Token otorisasi mitra tidak valid.' },
          { status: 403 }
        );
      }
    }

    // ACTION: KONFIRMASI TERIMA BAHAN
    if (action === 'confirm_receive') {
      targetTask.status = 'RECEIVED_BY_PARTNER';
      targetTask.receivedAt = new Date().toISOString();

      updateOrder(targetOrder.id, {
        makloonTasks: currentTasks,
        currentDepartmentNotice: `✅ Bahan kain & instruksi SPK telah DITERIMA oleh Mitra ${targetTask.partnerName}. Proses maklon sedang berjalan.`,
      });

      return NextResponse.json({ success: true, message: 'Bahan berhasil dikonfirmasi diterima' });
    }

    // ACTION: UNGGAH BUKTI FOTO SAMPEL / PROOFING
    if (action === 'upload_sample') {
      targetTask.status = 'PROOFING_SENT';
      targetTask.proofPhotoUrl = proofPhotoUrl || '';
      targetTask.proofNotes = proofNotes || '';

      updateOrder(targetOrder.id, {
        makloonTasks: currentTasks,
        currentDepartmentNotice: `📸 Mitra ${targetTask.partnerName} telah mengunggah FOTO SAMPEL PROOFING untuk SPK ${targetOrder.spkNumber}. Mohon Tim AL HIJAZ memeriksa hasil fisik.`,
      });

      return NextResponse.json({ success: true, message: 'Foto sampel berhasil diunggah' });
    }

    // ACTION: SELESAI & KIRIM BALIK KE AL HIJAZ
    if (action === 'complete_task') {
      targetTask.status = 'COMPLETED_DELIVERED';
      targetTask.completedAt = new Date().toISOString();

      updateOrder(targetOrder.id, {
        makloonTasks: currentTasks,
        currentDepartmentNotice: `🚚 Pengerjaan maklon oleh Mitra ${targetTask.partnerName} telah SELESAI dan sedang dikirim balik ke Workshop AL HIJAZ.`,
      });

      return NextResponse.json({ success: true, message: 'Pengerjaan berhasil ditandai selesai' });
    }

    return NextResponse.json({ success: false, error: 'Aksi tidak dikenali' }, { status: 400 });
  } catch (error: any) {
    console.error('[API Mitra] Error POST:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
