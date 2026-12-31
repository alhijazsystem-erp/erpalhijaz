import { NextResponse } from 'next/server';
import { getOrderById, updateOrder, addTransaction } from '@/lib/dbClient';
import { ROLE_GROUPS, getVerifiedSession, hasAllowedRole } from '@/lib/serverAuth';

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = params.id;
    const body = await request.json();

    const {
      paymentType, // 'DP' | 'PELUNASAN'
      amount,
      method, // 'BCA' | 'MANDIRI' | 'PETTY_CASH' | 'QRIS'
      date,
      notes,
      proofUrl,
      operatorName,
    } = body;

    // RBAC Backend Authorization Check (berdasarkan cookie sesi server, BUKAN body.userRole)
    const session = await getVerifiedSession(request);
    const isAuthenticatedStaff = Boolean(session);

    if (isAuthenticatedStaff && !hasAllowedRole(session, ROLE_GROUPS.PAYMENT_RECORDER)) {
      return NextResponse.json(
        { success: false, message: 'Akses ditolak: Hanya Marketing, Admin, dan Owner yang berhak mencatat pembayaran' },
        { status: 403 }
      );
    }

    if (!orderId) {
      return NextResponse.json({ success: false, message: 'ID Pesanan wajib disertakan' }, { status: 400 });
    }

    const order = getOrderById(orderId);
    if (!order) {
      return NextResponse.json({ success: false, message: 'Pesanan tidak ditemukan' }, { status: 404 });
    }

    const payAmount = Number(amount) || 0;
    if (payAmount <= 0) {
      return NextResponse.json({ success: false, message: 'Nominal pembayaran harus lebih dari 0' }, { status: 400 });
    }

    // Validasi URL bukti pembayaran: Tolak jika masih berupa pointer memori lokal browser (blob:)
    if (proofUrl && typeof proofUrl === 'string' && proofUrl.startsWith('blob:')) {
      return NextResponse.json(
        { success: false, message: 'URL foto bukti transfer tidak valid (masih berupa blob lokal). Mohon tunggu sejenak hingga berkas selesai terunggah ke server.' },
        { status: 400 }
      );
    }

    const isCleanProofUrl = Boolean(
      proofUrl &&
      typeof proofUrl === 'string' &&
      !proofUrl.startsWith('blob:') &&
      !proofUrl.includes('images.unsplash.com')
    );

    // ANTI-IDOR: Unggahan publik dari konsumen (/track/[id]) TIDAK BOLEH langsung melunasi order / mengubah buku kas.
    // Hanya menyimpan bukti transfer dengan status PENDING_VERIFICATION untuk diverifikasi Admin/Keuangan.
    if (!isAuthenticatedStaff) {
      if (!isCleanProofUrl) {
        return NextResponse.json(
          { success: false, message: 'Bukti transfer wajib diunggah untuk pengiriman konfirmasi pembayaran konsumen.' },
          { status: 400 }
        );
      }

      const txDate = date || new Date().toISOString().split('T')[0];
      const now = new Date();
      const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;

      const existingPayments: any[] = Array.isArray(order.payments) ? [...order.payments] : [];
      const pendingPaymentRecord = {
        id: `pay-pending-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: paymentType === 'PELUNASAN' ? 'PELUNASAN' : 'DP_AWAL',
        title: `Konfirmasi Transfer Konsumen (${paymentType === 'PELUNASAN' ? 'Pelunasan' : 'DP'}) — Menunggu Verifikasi`,
        amount: payAmount,
        date: txDate,
        method: method || 'BCA',
        proofUrl,
        notes: notes || 'Diunggah mandiri oleh konsumen via halaman tracking',
        operatorName: order.customerName || 'Konsumen',
        verificationStatus: 'PENDING_VERIFICATION',
        createdAt: now.toISOString(),
      };
      existingPayments.push(pendingPaymentRecord);

      const existingPhotos = Array.isArray(order.progressPhotos) ? [...order.progressPhotos] : [];
      const stageKey = paymentType === 'PELUNASAN' ? 'WAITING_FINAL_PAYMENT' : 'WAITING_DP';
      if (!existingPhotos.some((p: any) => (p.photoUrl || p.url) === proofUrl)) {
        existingPhotos.unshift({
          id: `photo-pending-proof-${Date.now()}`,
          stage: stageKey,
          stageLabel: paymentType === 'PELUNASAN' ? 'Bukti Pelunasan (Menunggu Verifikasi)' : 'Bukti DP (Menunggu Verifikasi)',
          photoUrl: proofUrl,
          caption: `Bukti transfer Rp ${payAmount.toLocaleString('id-ID')} (${method || 'Transfer'}) diunggah konsumen — Menunggu Verifikasi Admin/Keuangan`,
          timestamp: formattedTimestamp,
          operatorName: order.customerName || 'Konsumen',
        });
      }

      const updatedOrder = updateOrder(orderId, {
        payments: existingPayments,
        paymentProofUrl: proofUrl,
        progressPhotos: existingPhotos,
        productionPhotos: existingPhotos,
        currentDepartmentNotice: `⏳ Konsumen (${order.customerName}) mengunggah bukti transfer Rp ${payAmount.toLocaleString('id-ID')}. Menunggu verifikasi Admin/Keuangan sebelum status lunas diperbarui.`,
        lastUpdatedAt: formattedTimestamp,
      } as any);

      try {
        const { sendPushNotificationToAll } = await import('@/lib/webPushServer');
        sendPushNotificationToAll({
          title: `Konfirmasi Transfer Baru: ${order.spkNumber || order.id}`,
          body: `${order.customerName} mengunggah bukti transfer Rp ${payAmount.toLocaleString('id-ID')}. Mohon verifikasi di menu Keuangan.`,
          url: `/?tab=finance`,
        }).catch(() => {});
      } catch {}

      return NextResponse.json({
        success: true,
        pendingVerification: true,
        message: 'Bukti transfer berhasil diterima! Tim Admin & Keuangan AL HIJAZ akan segera memverifikasi pembayaran Anda.',
        data: { order: updatedOrder, pendingPayment: pendingPaymentRecord },
      });
    }

    const isCustomerUpload = false;

    const currentDp = Number(order.dpAmount || 0);
    const totalPrice = Number(order.totalPrice || 0);

    // KUNCI: Cek apakah order ini sebenarnya belum pernah ada pembayaran nyata yang tercatat
    // Jika order masih UNPAID atau belum ada riwayat order.payments nyata, maka uang DP riilnya masih 0 (bukan dari taksiran 50% di SPK)
    const hasRecordedPayments = Array.isArray(order.payments) && order.payments.length > 0;
    const isFirstPayment = !hasRecordedPayments && (order.paymentStatus === 'UNPAID' || order.productionStatus === 'WAITING_DP');

    const isDpLanjutan = !isFirstPayment && (paymentType === 'DP_LANJUTAN' || (paymentType === 'DP' && hasRecordedPayments));
    const isDpAwal = isFirstPayment || (paymentType === 'DP' && !isDpLanjutan);
    const isPelunasan = paymentType === 'PELUNASAN';

    const actualCurrentDp = isFirstPayment ? 0 : currentDp;
    const currentRemaining = Number(order.remainingAmount !== undefined ? order.remainingAmount : Math.max(0, totalPrice - actualCurrentDp));

    // Validasi Pembayaran Mandiri Konsumen:
    // Pastikan nominal > 0. Jangan pernah memblokir konsumen jika ada perbedaan pembulatan atau pelunasan bertahap.
    if (isCustomerUpload && isPelunasan) {
      if (payAmount <= 0) {
        return NextResponse.json({
          success: false,
          message: 'Nominal pembayaran tidak valid. Silakan periksa kembali nominal transfer Anda.'
        }, { status: 400 });
      }
    }

    const txDate = date || new Date().toISOString().split('T')[0];
    const bankAccount = (method === 'MANDIRI' ? 'MANDIRI' : (method === 'PETTY_CASH' || method === 'TUNAI' ? 'PETTY_CASH' : 'BCA')) as 'BCA' | 'MANDIRI' | 'PETTY_CASH';

    let updatedPaymentStatus = order.paymentStatus;
    let newDpAmount = actualCurrentDp;
    let newRemainingAmount = currentRemaining;

    let paymentTitle = 'Pelunasan Pesanan';
    let paymentCategory = 'Pelunasan Pesanan Konveksi';

    if (isDpLanjutan) {
      newDpAmount = actualCurrentDp + payAmount;
      newRemainingAmount = Math.max(0, totalPrice - newDpAmount);
      updatedPaymentStatus = newRemainingAmount === 0 ? 'PAID' : 'DP_PAID';
      paymentTitle = 'Tambahan DP (DP Ke-2 / Angsuran)';
      paymentCategory = 'Penerimaan Tambahan DP (DP Ke-2)';
    } else if (isDpAwal) {
      newDpAmount = payAmount;
      newRemainingAmount = Math.max(0, totalPrice - newDpAmount);
      updatedPaymentStatus = newRemainingAmount === 0 ? 'PAID' : 'DP_PAID';
      paymentTitle = 'Uang Muka (DP Awal)';
      paymentCategory = 'Penerimaan Uang Muka (DP Order)';
    } else if (isPelunasan) {
      newRemainingAmount = Math.max(0, newRemainingAmount - payAmount);
      updatedPaymentStatus = newRemainingAmount === 0 ? 'PAID' : 'DP_PAID';
      paymentTitle = 'Pelunasan Pesanan';
      paymentCategory = 'Pelunasan Pesanan Konveksi';
    }

    // Riwayat pembayaran bertahap (Payment History)
    const existingPayments: any[] = Array.isArray(order.payments) ? [...order.payments] : [];
    if (existingPayments.length === 0 && !isFirstPayment && actualCurrentDp > 0) {
      existingPayments.push({
        id: `pay-init-${order.id}`,
        type: 'DP_AWAL',
        title: 'Uang Muka (DP Awal)',
        amount: actualCurrentDp,
        date: order.orderDate || txDate,
        method: 'BCA',
        proofUrl: order.dpProofUrl || order.paymentProofUrl,
        operatorName: order.salesPerson || 'Marketing',
        createdAt: new Date().toISOString(),
      });
    }

    const verifiedOperator = operatorName || session?.uname || 'Admin';

    const paymentRecord = {
      id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: isDpLanjutan ? 'DP_LANJUTAN' : (isDpAwal ? 'DP_AWAL' : 'PELUNASAN'),
      title: paymentTitle,
      amount: payAmount,
      date: txDate,
      method,
      proofUrl: isCleanProofUrl ? proofUrl : undefined,
      notes: notes || undefined,
      operatorName: verifiedOperator,
      createdAt: new Date().toISOString(),
    };
    existingPayments.push(paymentRecord);

    // 1. Update order status di database
    const orderUpdates: any = {
      dpAmount: newDpAmount,
      remainingAmount: newRemainingAmount,
      paymentStatus: updatedPaymentStatus,
      payments: existingPayments,
      lastUpdatedAt: `${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`,
    };

    if (isCleanProofUrl) {
      orderUpdates.paymentProofUrl = proofUrl;

      // Otomatis tambahkan bukti pembayaran ke progressPhotos & productionPhotos
      const existingPhotos = Array.isArray(order.progressPhotos) ? [...order.progressPhotos] : [];
      const stageKey = isDpAwal ? 'WAITING_DP' : (paymentType === 'PELUNASAN' ? 'WAITING_FINAL_PAYMENT' : 'WAITING_DP');
      const stageLabel = isDpAwal ? '1. Verifikasi DP 50%' : (paymentType === 'PELUNASAN' ? '8. Pelunasan Akhir (50%)' : '1. Tambahan DP');

      if (!existingPhotos.some((p: any) => (p.photoUrl || p.url) === proofUrl)) {
        const newPhotoProof = {
          id: `photo-proof-${stageKey.toLowerCase()}-${Date.now()}`,
          stage: stageKey,
          stageLabel,
          photoUrl: proofUrl,
          caption: `Bukti transfer ${paymentTitle} Rp ${payAmount.toLocaleString('id-ID')} (${method}) diverifikasi oleh ${operatorName || 'Keuangan'}`,
          timestamp: `${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`,
          operatorName: operatorName || 'Marketing / Keuangan',
        };
        existingPhotos.unshift(newPhotoProof);
        orderUpdates.progressPhotos = existingPhotos;
        orderUpdates.productionPhotos = existingPhotos;
      }
    }

    // Aturan Alur Estafet Produksi Konveksi:
    // 1. Jika pesanan BERADA DI TAHAP WAITING_FINAL_PAYMENT (setelah QC) dan sisa tagihan lunas (<= 0):
    //    Barulah alihkan tahap pesanan ke WAITING_SHIPPING!
    // 2. Jika pesanan BERADA DI TAHAP WAITING_DP (tahap awal):
    //    Pembayaran (baik DP maupun Langsung Lunas 100% di awal) mengoper pesanan ke WAITING_DESIGN (Desain Grafis)!
    //    Pesanan TIDAK BOLEH melompat ke WAITING_SHIPPING karena wajib melalui proses desain & produksi workshop terlebih dahulu.
    // 3. Jika pesanan sedang berjalan di tahapan produksi (WAITING_DESIGN, WAITING_APPROVAL, WAITING_PURCHASING, CUTTING, APPLICATION, SEWING, QC_PACKING):
    //    Pembayaran tetap dicatat lunas, namun tahap produksi TIDAK BERUBAH agar pekerjaan workshop tetap berurutan!
    if (order.productionStatus === 'WAITING_FINAL_PAYMENT' && newRemainingAmount <= 0) {
      orderUpdates.productionStatus = 'WAITING_SHIPPING';
      const now = new Date();
      const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
      orderUpdates.currentDepartmentNotice = `Pelunasan sebesar Rp ${payAmount.toLocaleString('id-ID')} telah dibayarkan oleh konsumen (${order.customerName}). Antrean resmi diteruskan ke Divisi Pengiriman & Ekspedisi.`;

      const existingTimestamps = order.stageTimestamps || {};
      orderUpdates.stageTimestamps = {
        ...existingTimestamps,
        WAITING_FINAL_PAYMENT: existingTimestamps.WAITING_FINAL_PAYMENT || formattedTimestamp,
        WAITING_SHIPPING: formattedTimestamp,
      };
    } else if (order.productionStatus === 'WAITING_DP') {
      orderUpdates.productionStatus = 'WAITING_DESIGN';
      const now = new Date();
      const formattedTimestamp = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
      const isLunasAwal = newRemainingAmount <= 0;
      orderUpdates.currentDepartmentNotice = isLunasAwal
        ? `Pembayaran Lunas 100% sebesar Rp ${payAmount.toLocaleString('id-ID')} (${bankAccount}) terverifikasi. Pesanan resmi diteruskan ke Tim Desain Grafis.`
        : `DP sebesar Rp ${payAmount.toLocaleString('id-ID')} (${bankAccount}) terverifikasi. Pesanan resmi diteruskan ke Tim Desain Grafis.`;

      const existingTimestamps = order.stageTimestamps || {};
      orderUpdates.stageTimestamps = {
        ...existingTimestamps,
        WAITING_DP: existingTimestamps.WAITING_DP || formattedTimestamp,
        WAITING_DESIGN: formattedTimestamp,
      };
    }

    const updatedOrder = updateOrder(orderId, orderUpdates);

    if (orderUpdates.productionStatus === 'WAITING_SHIPPING') {
      try {
        const { sendPushNotificationToAll } = await import('@/lib/webPushServer');
        sendPushNotificationToAll({
          title: `Pelunasan Masuk: ${order.spkNumber || order.id}`,
          body: `Pelunasan ${order.customerName} sebesar Rp ${payAmount.toLocaleString('id-ID')} telah lunas. Pesanan otomatis masuk ke Meja Shipping.`,
          url: `/?tab=relay`,
        }).catch(() => {});
      } catch {}
    }

    // 2. Buat Catatan Transaksi Kas Masuk di Modul Keuangan (Kas Pemasukan)
    const category = paymentCategory;
    const txId = `tx-${isDpLanjutan ? 'dp-lanjutan' : isDpAwal ? 'dp' : 'pelunasan'}-${order.id}-${Date.now()}`;
    const description = `${category}: ${order.spkNumber || order.id} - ${order.customerName} (${order.productType || 'Pesanan Custom'})${notes ? ` [Catatan: ${notes}]` : ''} - Dicatat oleh: ${operatorName || 'Admin'}`;

    const financialTx = addTransaction({
      id: txId,
      date: txDate,
      type: 'INCOME',
      category,
      amount: payAmount,
      description,
      bankAccount,
      receiptUrl: proofUrl || undefined,
      proofUrl: proofUrl || undefined,
      attachmentUrl: proofUrl || undefined,
      attachment_url: proofUrl || undefined,
      orderId: order.id,
      spkNumber: order.spkNumber,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      message: `Pembayaran ${isDpLanjutan ? 'Tambahan DP (DP Ke-2)' : isDpAwal ? 'Uang Muka (DP Awal)' : 'Pelunasan'} sebesar Rp ${payAmount.toLocaleString('id-ID')} berhasil dicatat & masuk ke Buku Kas!`,
      data: {
        order: updatedOrder,
        transaction: financialTx,
      },
    });
  } catch (error: any) {
    console.error('Error recording payment in /api/orders/[id]/payment:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Terjadi kesalahan sistem saat mencatat pembayaran' },
      { status: 500 }
    );
  }
}
