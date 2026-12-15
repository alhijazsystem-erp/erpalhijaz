import { MockOrder } from './mockData';
import { FinancialTransactionItem } from '@/components/finance/ComprehensiveFinanceSuite';

/**
 * Ekstrak hash unik / signature bukti nota (receipt URL).
 * Contoh: "/uploads/receipts/receipt_tx-ocr-1793878265392_e6259407add3.jpg" -> "e6259407add3"
 */
export function extractImageSignature(url?: string | null): string | null {
  if (!url) return null;
  const cleanUrl = String(url).trim().split('?')[0];
  const filename = cleanUrl.split('/').pop() || '';
  if (!filename) return null;
  const hashMatch = filename.match(/_([a-zA-Z0-9]{8,24})\.[a-zA-Z0-9]+$/);
  if (hashMatch) return hashMatch[1];
  return filename;
}

/**
 * Normalisasi deskripsi pengeluaran untuk mendeteksi kesamaan teks (misal: "Scothlite 1 roll" vs "Scoothlite 1 roll")
 */
export function normalizeExpenseText(desc?: string | null): string {
  if (!desc) return '';
  return String(desc)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/([a-z])\1+/g, '$1'); // Hilangkan duplikasi huruf beruntun
}

/**
 * Mesin Deduplikasi Canggih Transaksi Keuangan AL HIJAZ GARMENT
 * Membasmi seluruh duplikasi data pemasukan (DP berulang kali) dan pengeluaran ganda
 * serta menjaga saldo berjalan (running balance) 100% konsisten & akurat.
 */
export function deduplicateTransactionsList<T extends FinancialTransactionItem>(
  transactions: T[],
  orders?: MockOrder[] | Array<{ id?: string; spkNumber?: string; totalPrice?: number; payments?: any[]; paymentStatus?: string; remainingAmount?: number }>,
  existingDeletedSet?: Set<string> | string[]
): {
  cleanList: T[];
  prunedIds: string[];
} {
  const deletedSet = new Set(
    existingDeletedSet
      ? Array.isArray(existingDeletedSet)
        ? existingDeletedSet.map((s) => String(s).trim())
        : Array.from(existingDeletedSet).map((s) => String(s).trim())
      : []
  );

  const prunedIds: string[] = [];
  const cleanList: T[] = [];

  // Pass 0: Validasi integritas dasar & buang id yang ada di deletedSet
  const validList: T[] = [];
  const seenIds = new Set<string>();

  (transactions || []).forEach((t) => {
    if (!t || !t.id) return;
    const tid = String(t.id).trim();

    if (deletedSet.has(tid)) {
      prunedIds.push(tid);
      return;
    }
    if (seenIds.has(tid)) {
      prunedIds.push(tid);
      return;
    }

    const amt = Number(t.amount || 0);
    if (amt < 1000 || !t.category || !t.description || String(t.description).trim() === '' || String(t.description).trim() === '-') {
      prunedIds.push(tid);
      deletedSet.add(tid);
      return;
    }

    seenIds.add(tid);
    validList.push(t);
  });

  const orderMap = new Map<string, any>();
  (orders || []).forEach((o) => {
    if (o && o.id) orderMap.set(o.id.toLowerCase().trim(), o);
    if (o && o.spkNumber) orderMap.set(o.spkNumber.toLowerCase().trim(), o);
  });

  // Pisahkan INCOME vs EXPENSE
  const incomesByOrder = new Map<string, T[]>();
  const orphanIncomes: T[] = [];
  const expenses: T[] = [];

  validList.forEach((t) => {
    if (t.type === 'INCOME') {
      const oId = (t.orderId || '').toLowerCase().trim();
      const spk = (t.spkNumber || '').toLowerCase().trim();
      const matchedKey = (oId && orderMap.has(oId)) ? oId : ((spk && orderMap.has(spk)) ? spk : (oId || spk));
      if (matchedKey) {
        if (!incomesByOrder.has(matchedKey)) incomesByOrder.set(matchedKey, []);
        incomesByOrder.get(matchedKey)!.push(t);
      } else {
        orphanIncomes.push(t);
      }
    } else {
      expenses.push(t);
    }
  });

  // 1. DEDUPLIKASI PEMASUKAN PER ORDER (INCOME)
  incomesByOrder.forEach((txGroup, ordKey) => {
    const order = orderMap.get(ordKey);

    // Kategori DP Awal: 'DP', 'Uang Muka', tidak mengandung 'Ke-2'/'Tambahan'
    const dpAwalTxs = txGroup.filter((t) => {
      const cat = (t.category || '').toLowerCase();
      const id = (t.id || '').toLowerCase();
      const desc = (t.description || '').toLowerCase();
      const isLanjutan = cat.includes('ke-2') || cat.includes('tambahan') || id.includes('lanjutan') || desc.includes('tambahan dp');
      const isPel = cat.includes('pelunasan') || id.includes('pelunasan');
      return !isLanjutan && !isPel && (cat.includes('dp') || cat.includes('uang muka') || id.startsWith('tx-dp-'));
    });

    if (dpAwalTxs.length > 1) {
      // Pilih 1 transaksi DP terbaik berdasarkan kelengkapan bukti dan nota
      dpAwalTxs.sort((a, b) => {
        const aReceipt = (a.receiptUrl || (a as any).proofUrl) ? 1 : 0;
        const bReceipt = (b.receiptUrl || (b as any).proofUrl) ? 1 : 0;
        if (aReceipt !== bReceipt) return bReceipt - aReceipt;
        const aNotes = (a.description || '').includes('Dicatat oleh') ? 1 : 0;
        const bNotes = (b.description || '').includes('Dicatat oleh') ? 1 : 0;
        if (aNotes !== bNotes) return bNotes - aNotes;
        return (b.id || '').localeCompare(a.id || '');
      });

      const primaryDp = dpAwalTxs[0];
      cleanList.push(primaryDp);

      for (let i = 1; i < dpAwalTxs.length; i++) {
        const dup = dpAwalTxs[i];
        const dupId = String(dup.id).trim();
        prunedIds.push(dupId);
        deletedSet.add(dupId);
      }
    } else if (dpAwalTxs.length === 1) {
      cleanList.push(dpAwalTxs[0]);
    }

    // Pelunasan: Kategori 'Pelunasan Pesanan Konveksi'
    const pelunasanTxs = txGroup.filter((t) => {
      const cat = (t.category || '').toLowerCase();
      const id = (t.id || '').toLowerCase();
      return cat.includes('pelunasan') || id.startsWith('tx-pelunasan-');
    });

    const isOrderActuallyPaid = order && (order.paymentStatus === 'PAID' || Number(order.remainingAmount || 0) === 0);

    if (!isOrderActuallyPaid && (!order || Number(order.remainingAmount || 0) > 0)) {
      // Jika order belum lunas (sisa > 0), transaksi pelunasan tidak valid
      pelunasanTxs.forEach((p) => {
        const pid = String(p.id).trim();
        prunedIds.push(pid);
        deletedSet.add(pid);
      });
    } else if (pelunasanTxs.length > 1) {
      pelunasanTxs.sort((a, b) => {
        const aReceipt = (a.receiptUrl || (a as any).proofUrl) ? 1 : 0;
        const bReceipt = (b.receiptUrl || (b as any).proofUrl) ? 1 : 0;
        if (aReceipt !== bReceipt) return bReceipt - aReceipt;
        return (b.id || '').localeCompare(a.id || '');
      });

      const primaryPel = pelunasanTxs[0];
      cleanList.push(primaryPel);

      for (let i = 1; i < pelunasanTxs.length; i++) {
        const dup = pelunasanTxs[i];
        const dupId = String(dup.id).trim();
        prunedIds.push(dupId);
        deletedSet.add(dupId);
      }
    } else if (pelunasanTxs.length === 1) {
      cleanList.push(pelunasanTxs[0]);
    }

    // DP Lanjutan (DP Ke-2)
    const dpLanjutanTxs = txGroup.filter((t) => {
      const cat = (t.category || '').toLowerCase();
      const id = (t.id || '').toLowerCase();
      const desc = (t.description || '').toLowerCase();
      return cat.includes('ke-2') || cat.includes('tambahan') || id.includes('lanjutan') || desc.includes('tambahan dp');
    });

    const seenLanjutanAmts = new Map<number, T>();
    dpLanjutanTxs.forEach((t) => {
      const amtKey = Number(t.amount || 0);
      if (seenLanjutanAmts.has(amtKey)) {
        const dupId = String(t.id).trim();
        prunedIds.push(dupId);
        deletedSet.add(dupId);
      } else {
        seenLanjutanAmts.set(amtKey, t);
        cleanList.push(t);
      }
    });
  });

  // Pemasukan tanpa nomor order (misal pendapatan lain-lain)
  const seenOrphanIncomeKeys = new Set<string>();
  orphanIncomes.forEach((t) => {
    const k = `${t.date}_${t.amount}_${(t.description || '').trim().toLowerCase()}`;
    if (seenOrphanIncomeKeys.has(k)) {
      const dupId = String(t.id).trim();
      prunedIds.push(dupId);
      deletedSet.add(dupId);
    } else {
      seenOrphanIncomeKeys.add(k);
      cleanList.push(t);
    }
  });

  // 2. DEDUPLIKASI PENGELUARAN (EXPENSE)
  const seenExpenseSignatures = new Map<string, T>();
  expenses.forEach((t) => {
    const tid = String(t.id).trim();
    const amt = Number(t.amount || 0);
    const oId = (t.orderId || '').toLowerCase().trim();
    const rSig = extractImageSignature(t.receiptUrl || (t as any).proofUrl);

    // Aturan 1: SPK sama + Nominal sama + Signature Bukti Nota sama persis
    if (oId && rSig) {
      const sigKey = `${oId}_${amt}_${rSig}`;
      if (seenExpenseSignatures.has(sigKey)) {
        const existing = seenExpenseSignatures.get(sigKey)!;
        // Prioritaskan kategori yang lebih akurat/spesifik (cth: 'Bahan Baku Kain' daripada 'Bensin' atau 'Packing')
        const isExistingGeneric = existing.category.includes('Bensin') || existing.category.includes('Packing');
        const isCurrentGeneric = t.category.includes('Bensin') || t.category.includes('Packing');
        let dup = t;
        let kept = existing;
        if (isExistingGeneric && !isCurrentGeneric) {
          dup = existing;
          kept = t;
          seenExpenseSignatures.set(sigKey, t);
          const idx = cleanList.indexOf(existing);
          if (idx >= 0) cleanList[idx] = t;
        }
        const dupId = String(dup.id).trim();
        prunedIds.push(dupId);
        deletedSet.add(dupId);
        return;
      }
      seenExpenseSignatures.set(sigKey, t);
    }

    // Aturan 2: SPK sama + Nominal sama + Deskripsi identik / typo normalisasi (cth: Scothlite 1 roll vs Scoothlite 1 roll)
    if (oId) {
      const cleanDesc = normalizeExpenseText(t.description);
      const descKey = `${oId}_${amt}_${cleanDesc.slice(0, 10)}`;
      if (seenExpenseSignatures.has(descKey)) {
        prunedIds.push(tid);
        deletedSet.add(tid);
        return;
      }
      seenExpenseSignatures.set(descKey, t);
    }

    // Aturan 3: Pengeluaran non-order persis sama (tanggal, nominal, kategori, deskripsi)
    if (!oId) {
      const nonOrdKey = `${t.date}_${amt}_${t.category}_${normalizeExpenseText(t.description)}`;
      if (seenExpenseSignatures.has(nonOrdKey)) {
        prunedIds.push(tid);
        deletedSet.add(tid);
        return;
      }
      seenExpenseSignatures.set(nonOrdKey, t);
    }

    cleanList.push(t);
  });

  return { cleanList, prunedIds };
}

/**
 * Mesin Rekonsiliasi Otomatis Keuangan & Order AL HIJAZ GARMENT
 * Memastikan setiap order yang sudah DP atau Lunas memiliki pencatatan transaksi masuk (INCOME)
 * di Bank BCA tanpa duplikasi, dan langsung tersinkron ke Buku Kas & Akuntansi.
 */
export function reconcileOrderTransactions(
  orders: MockOrder[],
  existingTransactions: FinancialTransactionItem[],
  deletedTransactionIds?: string[] | Set<string>
): {
  reconciledTransactions: FinancialTransactionItem[];
  newTransactions: FinancialTransactionItem[];
  prunedDuplicateIds: string[];
} {
  const deletedSet = new Set(
    deletedTransactionIds
      ? Array.isArray(deletedTransactionIds)
        ? deletedTransactionIds.map((s) => String(s).trim())
        : Array.from(deletedTransactionIds).map((s) => String(s).trim())
      : []
  );

  // 1. Jalankan deduplikasi ketat terlebih dahulu pada daftar transaksi awal
  const { cleanList: dedupedExisting, prunedIds } = deduplicateTransactionsList(
    existingTransactions,
    orders,
    deletedSet
  );

  // Masukkan seluruh id yang berhasil dipangkas ke deletedSet agar tidak di-generate ulang
  prunedIds.forEach((id) => deletedSet.add(id));

  // Dapatkan daftar ID & SPK dari seluruh pesanan yang masih aktif
  const activeOrderIds = new Set(orders.map((o) => (o.id || '').trim().toLowerCase()));
  const activeSpkNumbers = new Set(orders.map((o) => (o.spkNumber || '').trim().toLowerCase()).filter(Boolean));

  // Bersihkan transaksi sistem (DP / Pelunasan) yang merujuk pesanan yang sudah dihapus
  const currentList = dedupedExisting.filter((t) => {
    if (!t || !t.id) return false;
    if (deletedSet.has(String(t.id).trim())) return false;

    // PENTING: Transaksi pengeluaran (belanja bahan baku, operasional, dll) adalah riil kas keluar dan TIDAK PERNAH dihapus otomatis!
    if (t.type === 'EXPENSE') return true;

    const tOrderId = (t.orderId || '').trim().toLowerCase();
    const tSpk = (t.spkNumber || '').trim().toLowerCase();

    // Abaikan penanda manual/umum
    if (tOrderId === '__manual__' || tOrderId === 'manual' || tOrderId === 'umum' || tOrderId === 'non_spk') {
      return true;
    }

    // Jika transaksi terhubung dengan orderId:
    if (tOrderId) {
      if (!activeOrderIds.has(tOrderId) && !activeSpkNumbers.has(tOrderId)) return false;
      return true;
    }

    // Jika transaksi terhubung dengan spkNumber:
    if (tSpk) {
      if (!activeSpkNumbers.has(tSpk) && !activeOrderIds.has(tSpk)) return false;
      return true;
    }

    // Cek ID prefix legacy
    if (t.id?.startsWith('tx-dp-') && !t.id?.includes('lanjutan')) {
      const orderIdFromId = t.id.replace('tx-dp-', '').trim().toLowerCase();
      if (orderIdFromId && !activeOrderIds.has(orderIdFromId) && !activeSpkNumbers.has(orderIdFromId)) return false;
    }
    if (t.id?.startsWith('tx-pelunasan-')) {
      const orderIdFromId = t.id.replace('tx-pelunasan-', '').trim().toLowerCase();
      if (orderIdFromId && !activeOrderIds.has(orderIdFromId) && !activeSpkNumbers.has(orderIdFromId)) return false;
    }

    return true;
  });

  const newlyCreated: FinancialTransactionItem[] = [];
  const nowStr = new Date().toISOString().split('T')[0];

  // SINKRONISASI DUA ARAH (Transactions -> Orders):
  // Menjamin jika pelunasan / DP sudah ada di Buku Kas, status SPK otomatis tersinkron
  orders.forEach((order) => {
    if (!order || !order.id) return;
    const oId = (order.id || '').trim().toLowerCase();
    const oSpk = (order.spkNumber || '').trim().toLowerCase();
    const totalPrice = Number(order.totalPrice || 0);

    // KUNCI: JIKA ORDER MEMILIKI RIWAYAT PEMBAYARAN BERTAHAP (order.payments) RIIL,
    // MAKA order.payments MENJADI SATU-SATUNYA SUMBER KEBENARAN OTORITATIF.
    const hasRealPayments = Array.isArray(order.payments) && order.payments.some((p: any) => p && !String(p.id).includes('pay-init') && Number(p.amount) > 0);
    if (hasRealPayments) {
      const cleanPayments = (order.payments || []).filter((p: any) => p && !String(p.id).includes('pay-init') && Number(p.amount) > 0);
      const totalPaid = cleanPayments.reduce((sum: number, p: any) => sum + (Number(p.amount) || 0), 0);
      const hasPelunasanPayment = cleanPayments.some((p: any) => p.type === 'PELUNASAN');
      const calcRem = Math.max(0, totalPrice - totalPaid);

      const isLunas = hasPelunasanPayment || (totalPrice > 0 && totalPaid >= totalPrice && calcRem <= 0);
      if (isLunas) {
        order.paymentStatus = 'PAID';
        order.remainingAmount = 0;
        if (order.productionStatus === 'WAITING_FINAL_PAYMENT') {
          order.productionStatus = 'WAITING_SHIPPING';
          order.currentDepartmentNotice = 'Pelunasan pesanan telah terverifikasi lunas di Buku Kas. Antrean resmi diteruskan ke Divisi Pengiriman & Ekspedisi.';
        }
      } else if (totalPaid > 0) {
        order.paymentStatus = 'DP_PAID';
        order.remainingAmount = calcRem;
        order.dpAmount = totalPaid;
      }
      return;
    }

    // Skema fallback untuk pesanan lama (legacy) yang belum memiliki order.payments:
    const matchingIncomeTxs = currentList.filter((t) => {
      if (t.type !== 'INCOME') return false;
      const tOrderId = (t.orderId || '').trim().toLowerCase();
      const tSpk = (t.spkNumber || '').trim().toLowerCase();
      if (tOrderId && tOrderId === oId) return true;
      if (tSpk && oSpk && tSpk === oSpk) return true;
      if (t.id && (t.id.toLowerCase().includes(oId) || (oSpk && t.id.toLowerCase().includes(oSpk)))) return true;
      if (t.description && (t.description.includes(order.id) || (order.spkNumber && t.description.includes(order.spkNumber)))) return true;
      return false;
    });

    const totalIncome = matchingIncomeTxs.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    const hasPelunasanTx = matchingIncomeTxs.some((t) =>
      t.category === 'Pelunasan Pesanan Konveksi' ||
      (t.id && t.id.toLowerCase().includes('pelunasan')) ||
      (t.description && t.description.toLowerCase().includes('pelunasan'))
    );

    const isFullyPaid = (totalPrice > 0 && totalIncome >= totalPrice) || hasPelunasanTx;

    if (isFullyPaid) {
      order.paymentStatus = 'PAID';
      order.remainingAmount = 0;
      if (order.productionStatus === 'WAITING_FINAL_PAYMENT') {
        order.productionStatus = 'WAITING_SHIPPING';
        order.currentDepartmentNotice = 'Pelunasan pesanan telah terverifikasi lunas di Buku Kas. Antrean resmi diteruskan ke Divisi Pengiriman & Ekspedisi.';
      }
    } else if (totalIncome > 0) {
      const calcRem = Math.max(0, totalPrice - totalIncome);
      if (calcRem === 0) {
        order.paymentStatus = 'PAID';
        order.remainingAmount = 0;
        if (order.productionStatus === 'WAITING_FINAL_PAYMENT') {
          order.productionStatus = 'WAITING_SHIPPING';
          order.currentDepartmentNotice = 'Pelunasan pesanan telah terverifikasi lunas di Buku Kas. Antrean resmi diteruskan ke Divisi Pengiriman & Ekspedisi.';
        }
      } else {
        order.paymentStatus = 'DP_PAID';
        order.remainingAmount = calcRem;
      }
    }

    if ((order.paymentStatus as any) === 'PAID_FULL') {
      order.paymentStatus = 'PAID';
      order.remainingAmount = 0;
    }
  });

  orders.forEach((order) => {
    if (!order || !order.id) return;

    const totalPrice = Number(order.totalPrice || 0);
    const configuredDp = Number(order.dpAmount || order.downPaymentAmount || 0);
    const hasDpPaid = order.paymentStatus === 'DP_PAID' || order.paymentStatus === 'PAID';
    const hasFullPayment = order.paymentStatus === 'PAID';

    // JIKA ORDER MEMILIKI DAFTAR PEMBAYARAN BERTAHAP (order.payments):
    if (Array.isArray(order.payments) && order.payments.length > 0) {
      let totalRecordedPayments = 0;

      const hasRealPayment = order.payments.some((p: any) => p && p.id && !String(p.id).includes('pay-init') && Number(p.amount) > 0);
      const activePayments = hasRealPayment
        ? order.payments.filter((p: any) => p && !String(p.id).includes('pay-init'))
        : order.payments;

      if (hasRealPayment && order.payments.length !== activePayments.length) {
        order.payments = activePayments;
      }

      activePayments.forEach((p, pIdx) => {
        const payAmount = Number(p.amount || 0);
        if (payAmount <= 0) return;
        totalRecordedPayments += payAmount;

        const isDpLanjutan = p.type === 'DP_LANJUTAN' || pIdx > 0;
        const isPel = p.type === 'PELUNASAN';
        const txCategory = isPel 
          ? 'Pelunasan Pesanan Konveksi' 
          : (isDpLanjutan ? 'Penerimaan Tambahan DP (DP Ke-2)' : 'Penerimaan Uang Muka (DP Order)');

        const txId = p.id && p.id.startsWith('tx-') 
          ? p.id 
          : `tx-${isPel ? 'pelunasan' : (isDpLanjutan ? 'dp-lanjutan' : 'dp')}-${order.id}-${p.id || pIdx}`;

        // Cek apakah transaksi untuk pembayaran ini sudah ada di currentList
        const existingTx = currentList.find((t) => {
          if (t.id === txId) return true;
          if (p.id && t.id?.includes(p.id)) return true;
          if (t.orderId === order.id && Number(t.amount) === payAmount && (t.date === p.date || pIdx === 0)) return true;
          if (isDpLanjutan && t.orderId === order.id && (t.category === 'Penerimaan Tambahan DP (DP Ke-2)' || t.description?.includes('Tambahan DP'))) return true;
          return false;
        });

        if (!existingTx && !deletedSet.has(txId)) {
          const payTx: FinancialTransactionItem = {
            id: txId,
            date: p.date ? String(p.date).split('T')[0] : nowStr,
            type: 'INCOME',
            category: txCategory,
            amount: payAmount,
            description: p.notes 
              ? `${txCategory}: ${order.spkNumber || order.id} - ${order.customerName || 'Konsumen'} (${order.productType || 'Pesanan Custom'}) [${p.notes}]`
              : `${txCategory}: ${order.spkNumber || order.id} - ${order.customerName || 'Konsumen'} (${order.productType || 'Pesanan Custom'})`,
            bankAccount: (p.method === 'MANDIRI' ? 'MANDIRI' : (p.method === 'PETTY_CASH' || p.method === 'TUNAI' ? 'PETTY_CASH' : 'BCA')) as any,
            receiptUrl: p.proofUrl || order.paymentProofUrl || (order as any).dpProofUrl,
            orderId: order.id,
            spkNumber: order.spkNumber,
            createdAt: p.createdAt || new Date().toISOString(),
          };
          currentList.unshift(payTx);
          newlyCreated.push(payTx);
        } else if (existingTx && (p.proofUrl || order.paymentProofUrl)) {
          if (!existingTx.receiptUrl) {
            existingTx.receiptUrl = p.proofUrl || order.paymentProofUrl || (order as any).dpProofUrl;
          }
        }
      });

      // Bersihkan transaksi pelunasan jika pesanan memiliki riwayat pembayaran bertahap tapi BELUM lunas (sisa > 0)
      const hasPelunasanInPayments = activePayments.some((p: any) => p && p.type === 'PELUNASAN');
      if (!hasPelunasanInPayments && Number(order.remainingAmount || 0) > 0) {
        for (let i = currentList.length - 1; i >= 0; i--) {
          const t = currentList[i];
          if (t.orderId === order.id && (t.id === `tx-pelunasan-${order.id}` || t.category === 'Pelunasan Pesanan Konveksi')) {
            const delId = t.id;
            currentList.splice(i, 1);
            prunedIds.push(delId);
            deletedSet.add(delId);
          }
        }
      }

      // Jika order berstatus lunas (PAID) dan sisa = 0 tapi sisa pelunasan belum ada di payments array, rekonsiliasi sisa pelunasannya:
      if (hasFullPayment && Number(order.remainingAmount || 0) === 0 && totalPrice > totalRecordedPayments) {
        const remainingPelunasan = totalPrice - totalRecordedPayments;
        const hasPelunasanTx = currentList.some((t) => {
          if (t.type !== 'INCOME' || t.category !== 'Pelunasan Pesanan Konveksi') return false;
          if (t.orderId && t.orderId === order.id) return true;
          return false;
        });

        const pelunasanTxId = `tx-pelunasan-${order.id}`;
        if (!hasPelunasanTx && !deletedSet.has(pelunasanTxId)) {
          const pelunasanTx: FinancialTransactionItem = {
            id: pelunasanTxId,
            date: nowStr,
            type: 'INCOME',
            category: 'Pelunasan Pesanan Konveksi',
            amount: remainingPelunasan,
            description: `Pelunasan Pesanan ${order.spkNumber || order.id} - ${order.customerName || 'Konsumen'} (${order.productType || 'Pesanan Custom'})`,
            bankAccount: 'BCA',
            receiptUrl: (order as any).pelunasanProofUrl || order.paymentProofUrl,
            orderId: order.id,
            spkNumber: order.spkNumber,
            createdAt: new Date().toISOString(),
          };
          currentList.unshift(pelunasanTx);
          newlyCreated.push(pelunasanTx);
        }
      }
    } else {
      // Skema legacy jika belum ada order.payments
      const effectiveDpAmount = configuredDp > 0 
        ? configuredDp 
        : (totalPrice > 0 ? Math.round(totalPrice * 0.5) : 0);

      if (hasDpPaid && effectiveDpAmount > 0) {
        const hasDpTx = currentList.some((t) => {
          if (t.type !== 'INCOME' || t.category !== 'Penerimaan Uang Muka (DP Order)') return false;
          if (t.orderId && t.orderId === order.id) return true;
          if (order.spkNumber && t.spkNumber && t.spkNumber === order.spkNumber) return true;
          if (order.spkNumber && t.description && t.description.includes(order.spkNumber)) return true;
          return false;
        });

        const dpTxId = `tx-dp-${order.id}`;
        if (!hasDpTx && !deletedSet.has(dpTxId)) {
          const orderDateStr = order.orderDate ? String(order.orderDate).split('T')[0] : nowStr;
          const dpTx: FinancialTransactionItem = {
            id: dpTxId,
            date: orderDateStr,
            type: 'INCOME',
            category: 'Penerimaan Uang Muka (DP Order)',
            amount: effectiveDpAmount,
            description: `Penerimaan DP ${order.spkNumber || order.id} - ${order.customerName || 'Konsumen'} (${order.productType || 'Pesanan Custom'})`,
            bankAccount: 'BCA',
            receiptUrl: order.paymentProofUrl || (order as any).dpProofUrl || (order as any).proofUrl,
            orderId: order.id,
            spkNumber: order.spkNumber,
            createdAt: new Date().toISOString(),
          };
          currentList.unshift(dpTx);
          newlyCreated.push(dpTx);
        } else if (order.paymentProofUrl || (order as any).dpProofUrl) {
          const existingDp = currentList.find((t) =>
            t.type === 'INCOME' &&
            t.category === 'Penerimaan Uang Muka (DP Order)' &&
            (t.orderId === order.id || (order.spkNumber && (t.spkNumber === order.spkNumber || t.description?.includes(order.spkNumber))))
          );
          if (existingDp && !existingDp.receiptUrl) {
            existingDp.receiptUrl = order.paymentProofUrl || (order as any).dpProofUrl;
          }
        }
      }

      if (hasFullPayment && totalPrice > 0) {
        const remainingAmount = Number(
          order.remainingAmount !== undefined && order.remainingAmount > 0
            ? order.remainingAmount
            : Math.max(0, totalPrice - effectiveDpAmount)
        );

        const effectivePelunasan = remainingAmount > 0 ? remainingAmount : Math.max(0, totalPrice - effectiveDpAmount);

        if (effectivePelunasan > 0) {
          const hasPelunasanTx = currentList.some((t) => {
            if (t.type !== 'INCOME' || t.category !== 'Pelunasan Pesanan Konveksi') return false;
            if (t.orderId && t.orderId === order.id) return true;
            if (order.spkNumber && t.spkNumber && t.spkNumber === order.spkNumber) return true;
            if (order.spkNumber && t.description && t.description.includes(order.spkNumber)) return true;
            return false;
          });

          const pelunasanTxId = `tx-pelunasan-${order.id}`;
          if (!hasPelunasanTx && !deletedSet.has(pelunasanTxId)) {
            const pelunasanDateStr = 
              (order.stageTimestamps && order.stageTimestamps['WAITING_SHIPPING'])
                ? nowStr
                : (order.deadline ? String(order.deadline).split('T')[0] : nowStr);

            const pelunasanTx: FinancialTransactionItem = {
              id: `tx-pelunasan-${order.id}`,
              date: pelunasanDateStr,
              type: 'INCOME',
              category: 'Pelunasan Pesanan Konveksi',
              amount: effectivePelunasan,
              description: `Pelunasan Pesanan ${order.spkNumber || order.id} - ${order.customerName || 'Konsumen'} (${order.productType || 'Pesanan Custom'})`,
              bankAccount: 'BCA',
              receiptUrl: (order as any).pelunasanProofUrl || order.paymentProofUrl || (order as any).proofUrl,
              orderId: order.id,
              spkNumber: order.spkNumber,
              createdAt: new Date().toISOString(),
            };
            currentList.unshift(pelunasanTx);
            newlyCreated.push(pelunasanTx);
          } else if (order.paymentProofUrl || (order as any).pelunasanProofUrl) {
            const existingPel = currentList.find((t) =>
              t.type === 'INCOME' &&
              t.category === 'Pelunasan Pesanan Konveksi' &&
              (t.orderId === order.id || (order.spkNumber && (t.spkNumber === order.spkNumber || t.description?.includes(order.spkNumber))))
            );
            if (existingPel && !existingPel.receiptUrl) {
              existingPel.receiptUrl = (order as any).pelunasanProofUrl || order.paymentProofUrl;
            }
          }
        }
      }
    }
  });

  return {
    reconciledTransactions: currentList,
    newTransactions: newlyCreated,
    prunedDuplicateIds: prunedIds,
  };
}
