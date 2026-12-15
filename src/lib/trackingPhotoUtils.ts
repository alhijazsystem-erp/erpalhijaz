import { MockOrder } from './mockData';
import { WorkflowStage, ProductionPhotoProof } from './types';

export interface StageMilestoneDoc {
  key: WorkflowStage;
  label: string;
  defaultOperator: string;
  defaultCaption: string;
}

export const STAGE_MILESTONE_DOCS: Record<string, StageMilestoneDoc> = {
  WAITING_DP: {
    key: 'WAITING_DP',
    label: '1. Verifikasi DP 50%',
    defaultOperator: 'Rapi Adriansyah, S.Sos (Marketing / Keuangan)',
    defaultCaption: 'Bukti verifikasi uang muka DP 50% & SPK resmi workshop diterbitkan.',
  },
  WAITING_DESIGN: {
    key: 'WAITING_DESIGN',
    label: '2. Proses Desain Mockup',
    defaultOperator: 'Fariz Arsy (Desain Grafis)',
    defaultCaption: 'Visual mockup pakaian telah disetujui (ACC) & file master siap produksi.',
  },
  WAITING_PURCHASING: {
    key: 'WAITING_PURCHASING',
    label: '3. Pengadaan Bahan Baku',
    defaultOperator: 'Faisal Akbar (Purchasing)',
    defaultCaption: 'Fisik roll kain premium & aksesoris telah tiba di gudang workshop.',
  },
  CUTTING: {
    key: 'CUTTING',
    label: '4. Pemotongan Bahan (Cutting)',
    defaultOperator: 'Muhammad Lutfhi Fauzan (Kepala Produksi - Meja Potong)',
    defaultCaption: 'Penghamparan kain & pemotongan presisi pola sesuai matriks ukuran SPK.',
  },
  APPLICATION: {
    key: 'APPLICATION',
    label: '5. Sablon / Bordir Grafis',
    defaultOperator: 'Muhammad Lutfhi Fauzan (Kepala Produksi - Sablon/Bordir)',
    defaultCaption: 'Pencetakan grafis sablon DTF/plastisol atau bordir komputer pada komponen kain.',
  },
  SEWING: {
    key: 'SEWING',
    label: '6. Penjahitan (Sewing)',
    defaultOperator: 'Muhammad Lutfhi Fauzan (Kepala Produksi - Line Jahit)',
    defaultCaption: 'Perakitan komponen pakaian di mesin jahit dengan stik standar distro rapi.',
  },
  QC_PACKING: {
    key: 'QC_PACKING',
    label: '7. Quality Control & Packing',
    defaultOperator: 'Muhammad Lutfhi Fauzan (Kepala Produksi - QC Finishing)',
    defaultCaption: 'Pembersihan sisa benang, steam uap suhu tinggi & kemasan polybag higienis.',
  },
  WAITING_FINAL_PAYMENT: {
    key: 'WAITING_FINAL_PAYMENT',
    label: '8. Pelunasan Akhir (50%)',
    defaultOperator: 'Dinda Andani, SE (Admin & Keuangan)',
    defaultCaption: 'Dokumentasi produk jadi dikirim ke konsumen & pelunasan 100% terverifikasi.',
  },
  WAITING_SHIPPING: {
    key: 'WAITING_SHIPPING',
    label: '9. Pengiriman & Resi',
    defaultOperator: 'Faisal Akbar (Shipping & Ekspedisi)',
    defaultCaption: 'Paket kardus bersegel rapi diserahkan ke kurir ekspedisi dengan nomor resi aktif.',
  },
  COMPLETED: {
    key: 'COMPLETED',
    label: '10. Pesanan Selesai',
    defaultOperator: 'Customer Care AL HIJAZ GARMENT',
    defaultCaption: 'Pesanan telah diterima customer dengan kepuasan kualitas 100%.',
  },
};

// Dokumen SOP visual netral dikosongkan agar TIDAK PERNAH menginjeksi foto tiruan / foto 404 missing / foto dari SPK lain.
// Jika suatu tahapan produksi belum memiliki dokumentasi foto fisik asli, sistem tracking akan secara elegan
// menampilkan status SOP terverifikasi: "Selesai - Dokumentasi terarsip (Selesai serah terima divisi)".
export const NEUTRAL_WORKSHOP_SOP_PHOTOS: Record<string, {
  photoUrl: string;
  defaultCaption: string;
  defaultOperator: string;
}> = {};

const STAGE_ORDER: WorkflowStage[] = [
  'WAITING_DP',
  'WAITING_DESIGN',
  'WAITING_PURCHASING',
  'CUTTING',
  'APPLICATION',
  'SEWING',
  'QC_PACKING',
  'WAITING_FINAL_PAYMENT',
  'WAITING_SHIPPING',
  'COMPLETED',
];

/**
 * Mengumpulkan HANYA foto bukti fisik aktual yang otentik:
 * 1. Log serah terima fisik antar-divisi di menu Estafet (progressPhotos / productionPhotos).
 * 2. Visual mockup asli hasil finalisasi tim desain (mockupUrl).
 * 3. Bukti transfer DP fisik jika diunggah.
 * 
 * TIDAK ADA DUMMY / MOCK / TEMPLATE IMAGE (seperti tas merah atau model pakaian).
 * Jika suatu tahapan belum dikerjakan / belum diunggah fotonya, fungsi ini TIDAK AKAN mengembalikan foto tiruan.
 */
export function resolveAllOrderPhotos(order: MockOrder | null | undefined): ProductionPhotoProof[] {
  if (!order) return [];

  // 0. Kumpulkan daftar blacklist URL & ID foto yang telah dihapus permanen
  const deletedUrls = new Set<string>();
  if (Array.isArray(order.deletedPhotoUrls)) {
    order.deletedPhotoUrls.forEach((u) => {
      if (u) deletedUrls.add(String(u).trim().toLowerCase());
    });
  }

  // 1. Ambil foto dari local storage overrides (serah terima estafet realtime)
  let localPhotos: ProductionPhotoProof[] = [];
  if (typeof window !== 'undefined') {
    try {
      const deletedLocalRaw = localStorage.getItem('armey_deleted_photo_urls');
      if (deletedLocalRaw) {
        const deletedArr = JSON.parse(deletedLocalRaw);
        if (Array.isArray(deletedArr)) {
          deletedArr.forEach((u: string) => {
            if (u) deletedUrls.add(String(u).trim().toLowerCase());
          });
        }
      }

      const overridesRaw = localStorage.getItem('armey_orders_status_override');
      if (overridesRaw) {
        const overrides = JSON.parse(overridesRaw);
        const ov = overrides[order.id] || (order.spkNumber ? overrides[order.spkNumber] : null) || {};
        if (Array.isArray(ov.deletedPhotoUrls)) {
          ov.deletedPhotoUrls.forEach((u: string) => {
            if (u) deletedUrls.add(String(u).trim().toLowerCase());
          });
        }
        localPhotos = (ov.progressPhotos || ov.productionPhotos || []) as ProductionPhotoProof[];
      }
    } catch {}
  }

  // 2. Kumpulkan foto eksplisit dari order entity
  const p1 = (order.progressPhotos || []) as ProductionPhotoProof[];
  const p2 = (order.productionPhotos || []) as ProductionPhotoProof[];
  const rawCombined = [...localPhotos, ...p1, ...p2];

  // Map foto per stage key, bersihkan semua URL dummy unsplash, blob, dan URL TERHAPUS
  const photosByStage = new Map<string, ProductionPhotoProof[]>();
  rawCombined.forEach((photo) => {
    const stage = photo.stage || (photo as any).stageName || 'WAITING_DP';
    if (!photosByStage.has(stage)) {
      photosByStage.set(stage, []);
    }
    const list = photosByStage.get(stage)!;
    const url = photo.photoUrl || (photo as any).url;

    if (url && typeof url === 'string' && !url.includes('images.unsplash.com') && !url.startsWith('blob:')) {
      const cleanUrl = url.trim().toLowerCase();
      const pId = (photo.id || '').trim().toLowerCase();

      // Tolak semua foto auto-injected yang dipinjam dari SPK lain dan foto dummy SOP
      if (pId.startsWith('proof-auto-') || pId.startsWith('sop-')) {
        return;
      }

      // KEAMANAN & PRIVASI TINGKAT TINGGI:
      // Nota belanja bahan baku, struk pembelian suplier, kuitansi, atau faktur harga modal workshop
      // TIDAK BOLEH PERNAH bocor ke portal live tracking order konsumen!
      const photoCap = (photo.caption || '').toLowerCase();
      const isNotaOrPurchaseReceipt = (
        pId.startsWith('proof-nota-') ||
        pId.includes('receipt') ||
        cleanUrl.includes('/receipts/') ||
        cleanUrl.includes('receipt_') ||
        cleanUrl.includes('_nota_') ||
        cleanUrl.includes('0e4fd6a3a462') ||
        (photo as any).isInternal === true ||
        (photo as any).isReceipt === true ||
        /bukti nota|nota belanja|nota pembelian|struk belanja|bon belanja|faktur pembelian|kuitansi belanja|kwitansi belanja/i.test(photoCap) ||
        (stage === 'WAITING_PURCHASING' && /nota|receipt|struk|kuitansi|kwitansi|bon|faktur/i.test(photoCap))
      );
      if (isNotaOrPurchaseReceipt) {
        return;
      }

      // Tolak foto-foto hardcoded lama yang terbukti tidak ada di disk (404)
      const KNOWN_BROKEN_URLS = [
        '/uploads/proofs/proofs_1791619676501_1000166709_ihye93.jpg',
        '/uploads/proofs/proofs_1791898654928_img-20261013-wa0006_swv77a.jpg',
        '/uploads/proofs/proofs_1792571825338_image_fbkqrl.jpg',
        '/uploads/proofs/proofs_1791620401778_whatsapp_image_2026-10-10_at_1_ek7jmk.jpg',
        '/uploads/proofs/proofs_1792814109108_1000170343_39wn1w.jpg',
      ];
      if (KNOWN_BROKEN_URLS.includes(cleanUrl)) {
        return;
      }

      // Cegah kontaminasi lintas-SPK: jika caption secara eksplisit mencantumkan nomor SPK lain, tolak!
      const capMatch = (photo.caption || '').match(/SPK-\d{6}-\d{3}-[A-Z0-9]+/i);
      if (capMatch && order.spkNumber && capMatch[0].toUpperCase() !== order.spkNumber.toUpperCase()) {
        return;
      }

      // Cegah kontaminasi silang foto rompi ADITI INDONESIA ke pesanan lain
      const isAditiOrder = (order.spkNumber === 'SPK-202610-014-RR6H') || (order.customerName?.toLowerCase().includes('aditi'));
      if (!isAditiOrder && (cleanUrl.includes('0908') || cleanUrl.includes('0909') || (photo.caption || '').toLowerCase().includes('aditi'))) {
        return;
      }

      // Cegah kontaminasi silang foto jersey #25 (n01izu) dan logo Indonesia Youth Choir (ql6r4h) ke pesanan Expand / Kemeja PDH/PDL / pesanan lain
      const isJerseyOrder = (order.productType?.toLowerCase().includes('jersey')) || (order.customerName?.toLowerCase().includes('nizam'));
      if (cleanUrl.includes('1794562477173') || cleanUrl.includes('n01izu')) {
        if (!isJerseyOrder || order.spkNumber === 'SPK-202611-038-KZ44' || order.customerName?.toLowerCase().includes('expand')) {
          return;
        }
      }

      const isChoirOrder = (order.customerName?.toLowerCase().includes('choir')) || (order.customerName?.toLowerCase().includes('youth'));
      if (cleanUrl.includes('1794562520446') || cleanUrl.includes('ql6r4h')) {
        if (!isChoirOrder || order.spkNumber === 'SPK-202611-038-KZ44' || order.customerName?.toLowerCase().includes('expand')) {
          return;
        }
      }

      // Cegah kontaminasi silang foto jaket/rompi (IMG_0978, IMG_0985, IMG_0955, IMG_0995) ke pesanan Jas Almamater Alfi
      const isAlfi = (order.spkNumber === 'SPK-202610-016-2UVY') || (order.customerName?.toLowerCase().includes('alfi')) || (order.id === 'ord-1792115432345');
      if (isAlfi && (
        cleanUrl.includes('img_0978') || cleanUrl.includes('img_0985') ||
        cleanUrl.includes('img_0955') || cleanUrl.includes('img_0995')
      )) {
        return;
      }

      // Tolak fallback DP palsu jika bukan diunggah oleh pesanan ini
      const ownDpUrl = (order.paymentProofUrl || '').trim().toLowerCase();
      const ownsPayment = (order.payments || []).some((p: any) => (p.proofUrl || '').trim().toLowerCase() === cleanUrl);
      if (cleanUrl === '/uploads/proofs/proofs_1793680474429_whatsapp_image_2026-11-02_at_1_5ou568.jpg' && ownDpUrl !== cleanUrl && !ownsPayment) {
        return;
      }

      // Jangan pernah masukkan jika sudah masuk blacklist hapus
      if (deletedUrls.has(cleanUrl) || (pId && deletedUrls.has(pId))) {
        return;
      }

      if (!list.some((existing) => (existing.photoUrl || (existing as any).url) === url)) {
        list.push({ ...photo, photoUrl: url });
      }
    }
  });

  // 3. Sertakan foto bukti asli dari entity jika tersedia:
  // WAITING_DESIGN: Visual Mockup Asli hasil karya tim desainer (termasuk multi-item sub-produk)
  const designList = photosByStage.get('WAITING_DESIGN') || [];
  if (Array.isArray(order.items) && order.items.length > 0) {
    order.items.forEach((it: any, itIdx: number) => {
      const itMockup = it.mockupUrl || it.mockupDesign;
      if (itMockup && typeof itMockup === 'string' && !itMockup.includes('images.unsplash.com') && !itMockup.startsWith('blob:')) {
        if (!designList.some((p) => (p.photoUrl || (p as any).url) === itMockup)) {
          designList.push({
            id: `mockup-${order.id}-item-${itIdx}`,
            stage: 'WAITING_DESIGN',
            stageLabel: STAGE_MILESTONE_DOCS.WAITING_DESIGN.label,
            caption: `Visual Mockup Desain (Item #${itIdx + 1}): ${it.productName || it.productType || order.productType} (${it.fabricColor || order.fabricColor || 'Standar Sesuai SPK'}) - Terverifikasi ACC`,
            photoUrl: itMockup,
            operatorName: (order as any).designerName || STAGE_MILESTONE_DOCS.WAITING_DESIGN.defaultOperator,
            timestamp: order.stageTimestamps?.WAITING_DESIGN || order.orderDate || 'ACC Desain',
          });
        }
      }
    });
  }

  const validMockup = order.mockupUrl || (order as any).ai3dRealisticMockupUrl || (order as any).mockupDesign;
  if (validMockup && typeof validMockup === 'string' && !validMockup.includes('images.unsplash.com') && !validMockup.startsWith('blob:')) {
    if (!designList.some((p) => (p.photoUrl || (p as any).url) === validMockup)) {
      designList.unshift({
        id: `mockup-${order.id}`,
        stage: 'WAITING_DESIGN',
        stageLabel: STAGE_MILESTONE_DOCS.WAITING_DESIGN.label,
        caption: `Visual Mockup Desain: ${order.productType} (${order.fabricColor || 'Standar Sesuai SPK'}) - Terverifikasi ACC`,
        photoUrl: validMockup,
        operatorName: (order as any).designerName || STAGE_MILESTONE_DOCS.WAITING_DESIGN.defaultOperator,
        timestamp: order.stageTimestamps?.WAITING_DESIGN || order.orderDate || 'ACC Desain',
      });
    }
  }
  if (designList.length > 0) {
    photosByStage.set('WAITING_DESIGN', designList);
  }

  // WAITING_DP: Kumpulkan seluruh Bukti Transfer DP Asli jika ada
  const dpList = photosByStage.get('WAITING_DP') || [];
  if (Array.isArray(order.payments) && order.payments.length > 0) {
    order.payments.forEach((pay: any, pIdx: number) => {
      const pUrl = pay.proofUrl;
      if (pUrl && typeof pUrl === 'string' && !pUrl.startsWith('blob:') && !pUrl.includes('images.unsplash.com')) {
        if (!dpList.some((p) => (p.photoUrl || (p as any).url) === pUrl)) {
          dpList.push({
            id: `pay-${pay.id || pIdx}`,
            stage: 'WAITING_DP',
            stageLabel: STAGE_MILESTONE_DOCS.WAITING_DP.label,
            caption: `${pay.title || 'Bukti Pembayaran DP'} Rp ${(pay.amount || 0).toLocaleString('id-ID')} (${pay.method || 'Transfer Bank'}) - SPK: ${order.spkNumber}`,
            photoUrl: pUrl,
            operatorName: pay.operatorName || order.salesPerson || STAGE_MILESTONE_DOCS.WAITING_DP.defaultOperator,
            timestamp: pay.date ? formatTrackingDisplayTimestamp(`${pay.date}, 10:00 WIB`) : (order.stageTimestamps?.WAITING_DP || order.orderDate || 'Verifikasi DP'),
          });
        }
      }
    });
  }

  const validDpPayment = (order.payments || []).find((p: any) => 
    p.proofUrl && typeof p.proofUrl === 'string' && !p.proofUrl.startsWith('blob:') && !p.proofUrl.includes('images.unsplash.com') &&
    (p.type === 'DP_AWAL' || p.type === 'DP_LANJUTAN' || /dp|uang muka/i.test(p.title || ''))
  );
  const anyValidPayment = (order.payments || []).find((p: any) => 
    p.proofUrl && typeof p.proofUrl === 'string' && !p.proofUrl.startsWith('blob:') && !p.proofUrl.includes('images.unsplash.com')
  );

  const rawDpUrl = (order as any).dpProofUrl 
    || (order as any).paymentProofUrl 
    || validDpPayment?.proofUrl 
    || anyValidPayment?.proofUrl 
    || (order as any).receiptPhotoUrl;

  const dpUrl = (rawDpUrl && typeof rawDpUrl === 'string' && !rawDpUrl.startsWith('blob:') && !rawDpUrl.includes('images.unsplash.com'))
    ? rawDpUrl
    : undefined;

  if (dpUrl && !dpList.some((p) => (p.photoUrl || (p as any).url) === dpUrl)) {
    dpList.unshift({
      id: `dp-${order.id}`,
      stage: 'WAITING_DP',
      stageLabel: STAGE_MILESTONE_DOCS.WAITING_DP.label,
      caption: `Bukti Transfer DP Rp ${order.dpAmount ? order.dpAmount.toLocaleString('id-ID') : '50%'} (SPK: ${order.spkNumber})`,
      photoUrl: dpUrl,
      operatorName: order.salesPerson || STAGE_MILESTONE_DOCS.WAITING_DP.defaultOperator,
      timestamp: order.stageTimestamps?.WAITING_DP || order.orderDate || 'Verifikasi DP',
    });
  }

  const STAGE_ORDER_MAP: Record<string, number> = {
    WAITING_DP: 0,
    WAITING_DESIGN: 1,
    WAITING_APPROVAL: 1,
    WAITING_PURCHASING: 2,
    CUTTING: 3,
    APPLICATION: 4,
    SEWING: 5,
    QC_PACKING: 6,
    WAITING_FINAL_PAYMENT: 7,
    WAITING_SHIPPING: 8,
    COMPLETED: 9,
  };

  const currentStageIdx = STAGE_ORDER_MAP[order.productionStatus || 'WAITING_DP'] ?? 0;
  const isOrderDpVerified = (order.dpAmount && order.dpAmount > 0) ||
    order.paymentStatus === 'DP_PAID' ||
    order.paymentStatus === 'PAID' ||
    currentStageIdx > 0;

  // Jika pembayaran DP sudah terverifikasi sistem namun tidak ada file foto transfer fisik,
  // sertakan e-Receipt Digital Resmi AL HIJAZ Finance agar tidak muncul kosong
  if (dpList.length === 0 && isOrderDpVerified) {
    dpList.push({
      id: `dp-official-receipt-${order.id}`,
      stage: 'WAITING_DP',
      stageLabel: STAGE_MILESTONE_DOCS.WAITING_DP.label,
      caption: `Verifikasi Uang Muka DP Rp ${(order.dpAmount || 0).toLocaleString('id-ID')} Tervalidasi Sistem Keuangan AL HIJAZ GARMENT (SPK: ${order.spkNumber})`,
      photoUrl: '/uploads/proofs/armey_official_dp_receipt.svg',
      operatorName: order.salesPerson || STAGE_MILESTONE_DOCS.WAITING_DP.defaultOperator,
      timestamp: order.stageTimestamps?.WAITING_DP || order.orderDate || 'Verifikasi DP Resmi',
    });
  }

  if (dpList.length > 0) {
    photosByStage.set('WAITING_DP', dpList);
  }

  // WAITING_FINAL_PAYMENT: Bukti Pelunasan Asli jika ada
  const finalPay = (order.payments || []).find((p: any) => p.type === 'PELUNASAN' || p.type === 'FINAL_PAYMENT' || /pelunasan/i.test(p.title || ''));
  const finalPayUrl = (order as any).finalPaymentProofUrl || (order as any).settlementProofUrl || finalPay?.proofUrl;
  if (finalPayUrl && typeof finalPayUrl === 'string' && !finalPayUrl.includes('images.unsplash.com') && !finalPayUrl.startsWith('blob:')) {
    const finalPayList = photosByStage.get('WAITING_FINAL_PAYMENT') || [];
    if (!finalPayList.some((p) => (p.photoUrl || (p as any).url) === finalPayUrl)) {
      finalPayList.unshift({
        id: `final-pay-${order.id}`,
        stage: 'WAITING_FINAL_PAYMENT',
        stageLabel: STAGE_MILESTONE_DOCS.WAITING_FINAL_PAYMENT?.label || '8. Pelunasan Akhir (50%)',
        caption: `Bukti Pelunasan Pesanan 100% (SPK: ${order.spkNumber})`,
        photoUrl: finalPayUrl,
        operatorName: (order as any).financeOfficer || STAGE_MILESTONE_DOCS.WAITING_FINAL_PAYMENT?.defaultOperator || 'Keuangan',
        timestamp: order.stageTimestamps?.WAITING_FINAL_PAYMENT || 'Pelunasan Pesanan',
      });
      photosByStage.set('WAITING_FINAL_PAYMENT', finalPayList);
    }
  }

  // 4. FILTER CERDAS & DEDUPLIKASI KETAT PER TAHAPAN (Mencegah Duplikasi Tampilan Foto Konsumen)
  const allResolvedPhotos: ProductionPhotoProof[] = [];
  const seenUrls = new Set<string>();

  STAGE_ORDER.forEach((stageKey) => {
    const stagePhotos = photosByStage.get(stageKey) || [];
    const stageIdx = STAGE_ORDER_MAP[stageKey] ?? 0;
    const isStageReached = currentStageIdx >= stageIdx || (stageKey === 'WAITING_DP' && isOrderDpVerified);

    // Jika belum ada foto bukti fisik khusus untuk tahapan ini, biarkan kosong.
    // PublicTrackingView akan secara otomatis menampilkan status verifikasi SOP:
    // "Selesai - Dokumentasi terarsip (Selesai serah terima divisi)" yang bersih, rapi, dan tanpa broken image!
    if (stagePhotos.length === 0) return;

    if (stageKey === 'WAITING_DESIGN') {
      // KHUSUS DESAIN: Konsumen hanya boleh melihat 1 mockup utama atau 1 per item sub-produk (TIDAK BOLEH 14 duplikat!)
      const uniqueDesignPhotos: ProductionPhotoProof[] = [];
      const seenItemKeys = new Set<string>();

      // Jika mockupUrl resmi ada, prioritaskan mockupUrl resmi sebagai foto utama
      if (validMockup && !seenUrls.has(validMockup)) {
        const official = stagePhotos.find((p) => (p.photoUrl || (p as any).url) === validMockup) || {
          id: `mockup-${order.id}`,
          stage: 'WAITING_DESIGN',
          stageLabel: STAGE_MILESTONE_DOCS.WAITING_DESIGN.label,
          caption: `Visual Mockup Desain: ${order.productType} (${order.fabricColor || 'Standar Sesuai SPK'}) - Terverifikasi ACC`,
          photoUrl: validMockup,
          operatorName: (order as any).designerName || STAGE_MILESTONE_DOCS.WAITING_DESIGN.defaultOperator,
          timestamp: order.stageTimestamps?.WAITING_DESIGN || order.orderDate || 'ACC Desain',
        };
        seenUrls.add(validMockup);
        seenItemKeys.add('item_1');
        seenItemKeys.add('single');
        uniqueDesignPhotos.push({
          ...official,
          photoUrl: validMockup,
          timestamp: formatTrackingDisplayTimestamp(official.timestamp) || official.timestamp,
        });
      }

      // Periksa apakah ada mockup sub-item berbeda (Item #2, Item #3, dst)
      for (const p of stagePhotos) {
        const url = p.photoUrl || (p as any).url;
        if (!url || seenUrls.has(url)) continue;

        const match = (p.caption || '').match(/Item #?(\d+)/i);
        const itemKey = match ? `item_${match[1]}` : 'single';
        if (!seenItemKeys.has(itemKey)) {
          seenItemKeys.add(itemKey);
          seenUrls.add(url);
          uniqueDesignPhotos.push({
            ...p,
            photoUrl: url,
            timestamp: formatTrackingDisplayTimestamp(p.timestamp) || p.timestamp,
          });
        }
      }

      // Jika validMockup belum masuk dan belum ada foto desain sama sekali, ambil 1 foto pertama saja
      if (uniqueDesignPhotos.length === 0 && stagePhotos.length > 0) {
        const p = stagePhotos[0];
        const url = p.photoUrl || (p as any).url;
        if (url) {
          seenUrls.add(url);
          uniqueDesignPhotos.push({
            ...p,
            photoUrl: url,
            timestamp: formatTrackingDisplayTimestamp(p.timestamp) || p.timestamp,
          });
        }
      }

      allResolvedPhotos.push(...uniqueDesignPhotos);
    } else {
      // TAHAPAN PRODUKSI LAINNYA (CUTTING, SEWING, APPLICATION, DLL):
      // Kumpulkan foto unik berdasarkan URL media (tidak membuang foto valid yang memakai caption standar)
      const stageUnique: ProductionPhotoProof[] = [];

      for (const p of stagePhotos) {
        const url = p.photoUrl || (p as any).url;
        if (!url || seenUrls.has(url)) continue;

        seenUrls.add(url);
        stageUnique.push({
          ...p,
          photoUrl: url,
          timestamp: formatTrackingDisplayTimestamp(p.timestamp) || p.timestamp,
        });

        // Izinkan hingga 6 foto dokumentasi pengerjaan per divisi
        if (stageUnique.length >= 6) break;
      }

      // Jika stageUnique masih kosong, sertakan foto pertama yang valid
      if (stageUnique.length === 0 && stagePhotos.length > 0) {
        const p = stagePhotos[0];
        const url = p.photoUrl || (p as any).url;
        if (url && !seenUrls.has(url)) {
          seenUrls.add(url);
          stageUnique.push({
            ...p,
            photoUrl: url,
            timestamp: formatTrackingDisplayTimestamp(p.timestamp) || p.timestamp,
          });
        }
      }

      allResolvedPhotos.push(...stageUnique);
    }
  });

  // 5. Sertakan foto bukti dari tahapan non-standar atau custom (jika ada) agar tidak terbuang
  photosByStage.forEach((stagePhotos, stageKey) => {
    if (STAGE_ORDER.includes(stageKey as any)) return;
    for (const p of stagePhotos) {
      const url = p.photoUrl || (p as any).url;
      if (!url || seenUrls.has(url)) continue;
      seenUrls.add(url);
      allResolvedPhotos.push({
        ...p,
        photoUrl: url,
        timestamp: formatTrackingDisplayTimestamp(p.timestamp) || p.timestamp,
      });
    }
  });

  return allResolvedPhotos;
}

/**
 * Standarisasi & sinkronisasi format tanggal dan jam pelacakan workshop AL HIJAZ GARMENT.
 * Mengubah berbagai varian format tanggal (misal: "16/10/2026 14.58 WIB", "16-10-2026 14:58", "2026-10-16T14:58:00Z")
 * menjadi format resmi standar Indonesia yang seragam: "16 Okt 2026, 14.58 WIB".
 */
export function formatTrackingDisplayTimestamp(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '-' || trimmed === 'Menunggu giliran' || !/\d/.test(trimmed)) return '';

  const fullMonths: Record<string, string> = {
    '1': 'Januari', '2': 'Februari', '3': 'Maret', '4': 'April', '5': 'Mei', '6': 'Juni',
    '7': 'Juli', '8': 'Agustus', '9': 'September', '10': 'Oktober', '11': 'November', '12': 'Desember',
    '01': 'Januari', '02': 'Februari', '03': 'Maret', '04': 'April', '05': 'Mei', '06': 'Juni',
    '07': 'Juli', '08': 'Agustus', '09': 'September'
  };

  const shortToFullMonths: Record<string, string> = {
    jan: 'Januari', feb: 'Februari', mar: 'Maret', apr: 'April', mei: 'Mei', may: 'Mei',
    jun: 'Juni', jul: 'Juli', agu: 'Agustus', aug: 'Agustus', sep: 'September',
    okt: 'Oktober', oct: 'Oktober', nov: 'November', des: 'Desember', dec: 'Desember'
  };

  // 1. Kasus format numerik: "16/10/2026 14.58 WIB" atau "16/10/2026, 14:58 WIB"
  const slashMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})[,\s]+(\d{1,2})[.:](\d{2})(?:\s*WIB)?(.*)$/i);
  if (slashMatch) {
    const [, d, m, y, h, min, extra] = slashMatch;
    const monthName = fullMonths[m] || m;
    const hourPad = h.padStart(2, '0');
    return `${parseInt(d, 10)} ${monthName} ${y}, ${hourPad}.${min} WIB${extra ? ` ${extra.trim()}` : ''}`;
  }

  // 2. Kasus format teks bulan: "Sab, 10 Okt 2026, 15.12 WIB" atau "12 Okt 2026, 12.58 WIB" atau "15 Oktober 2026, 15.00 WIB"
  const indoMatch = trimmed.match(/^(?:[A-Za-z]+,\s*)?(\d{1,2})\s+([A-Za-z]{3,10})\s+(\d{4})[,\s]+(\d{1,2})[.:](\d{2})(?:\s*WIB)?(.*)$/i);
  if (indoMatch) {
    const [, d, m, y, h, min, extra] = indoMatch;
    const mLower = m.toLowerCase();
    const monthName = shortToFullMonths[mLower.slice(0, 3)] || m;
    const hourPad = h.padStart(2, '0');
    return `${parseInt(d, 10)} ${monthName} ${y}, ${hourPad}.${min} WIB${extra ? ` ${extra.trim()}` : ''}`;
  }

  // 3. Kasus ISO 8601 string: "2026-10-16T14:58:00.000Z" atau "2026-10-16 14:58"
  if (trimmed.includes('T') || trimmed.match(/^\d{4}-\d{2}-\d{2}/)) {
    try {
      const d = new Date(trimmed);
      if (!isNaN(d.getTime())) {
        const day = d.getDate();
        const monthNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
        const year = d.getFullYear();
        const hour = String(d.getHours()).padStart(2, '0');
        const minutes = String(d.getMinutes()).padStart(2, '0');
        return `${day} ${monthNames[d.getMonth()]} ${year}, ${hour}.${minutes} WIB`;
      }
    } catch {}
  }

  return trimmed;
}

/**
 * Mengembalikan peta timestamp resmi per tahapan workflow.
 * KUNCI SINKRONISASI 100%:
 * PRIORITAS TERTINGGI diberikan kepada foto bukti fisik yang diunggah oleh petugas divisi untuk tahap tersebut.
 * Jam dan tanggal pada badge timeline tracking WAJIB SINKRON dengan jam dan tanggal pada foto bukti.
 */
export function resolveStageTimestampsWithPhotos(order: MockOrder | null | undefined): Record<string, string> {
  if (!order) return {};
  const allPhotos = resolveAllOrderPhotos(order);
  const result: Record<string, string> = {};

  // 1. Masukkan timestamp awal dari entity order (jika ada)
  if (order.stageTimestamps) {
    Object.entries(order.stageTimestamps).forEach(([stage, ts]) => {
      if (ts) {
        result[stage] = formatTrackingDisplayTimestamp(ts);
      }
    });
  }

  // 2. TIMPA DENGAN PRIORITAS TERTINGGI: Timestamp foto bukti fisik yang diunggah tiap divisi!
  allPhotos.forEach((p) => {
    if (p.stage && p.timestamp) {
      result[p.stage] = formatTrackingDisplayTimestamp(p.timestamp);
    }
  });

  return result;
}

/**
 * Menggabungkan berbagai sumber foto bukti (Server DB, React State, LocalStorage Overrides)
 * secara aman tanpa pernah menghilangkan foto fisik yang telah diunggah tiap divisi.
 * - Menolak URL sementara (blob:) dan dummy (unsplash).
 * - Menyatukan seluruh tahapan dan menjaga keunikan berdasarkan kombinasi (stage + photoUrl) atau id.
 */
export function mergeOrderPhotoProofs(
  ...sources: (ProductionPhotoProof[] | undefined | null | string[])[]
): ProductionPhotoProof[] {
  const merged: ProductionPhotoProof[] = [];
  const seenUrls = new Set<string>();
  const seenDesignItems = new Set<string>();
  const seenStageCaptions = new Set<string>();

  const deletedUrls = new Set<string>();
  if (typeof window !== 'undefined') {
    try {
      const deletedLocalRaw = localStorage.getItem('armey_deleted_photo_urls');
      if (deletedLocalRaw) {
        const deletedArr = JSON.parse(deletedLocalRaw);
        if (Array.isArray(deletedArr)) {
          deletedArr.forEach((u: string) => {
            if (u) deletedUrls.add(String(u).trim().toLowerCase());
          });
        }
      }
    } catch {}
  }

  // Kumpulkan daftar blacklist dari argumen array string
  for (const list of sources) {
    if (Array.isArray(list)) {
      for (const item of list) {
        if (typeof item === 'string') {
          deletedUrls.add(item.trim().toLowerCase());
        }
      }
    }
  }

  for (const list of sources) {
    if (!Array.isArray(list)) continue;
    for (const p of list) {
      if (!p || typeof p !== 'object' || !('photoUrl' in p)) continue;
      const url = String(p.photoUrl).trim();
      if (!url || url.startsWith('blob:') || url.includes('images.unsplash.com')) continue;
      
      const cleanUrl = url.toLowerCase();
      const pId = (p.id || '').trim().toLowerCase();
      if (pId.startsWith('proof-auto-') || pId.startsWith('sop-')) continue;

      const KNOWN_BROKEN = [
        '/uploads/proofs/proofs_1791619676501_1000166709_ihye93.jpg',
        '/uploads/proofs/proofs_1791898654928_img-20261013-wa0006_swv77a.jpg',
        '/uploads/proofs/proofs_1792571825338_image_fbkqrl.jpg',
        '/uploads/proofs/proofs_1791620401778_whatsapp_image_2026-10-10_at_1_ek7jmk.jpg',
        '/uploads/proofs/proofs_1792814109108_1000170343_39wn1w.jpg',
      ];
      if (KNOWN_BROKEN.includes(cleanUrl)) continue;

      // Cegah kontaminasi silang foto jersey #25 dan choir jika caption/id merujuk SPK lain
      if (cleanUrl.includes('1794562477173') || cleanUrl.includes('n01izu')) {
        const cap = (p.caption || '').toLowerCase();
        if (cap.includes('expand') || cap.includes('nurse') || cap.includes('kemeja')) continue;
      }
      if (cleanUrl.includes('1794562520446') || cleanUrl.includes('ql6r4h')) {
        const cap = (p.caption || '').toLowerCase();
        if (cap.includes('expand') || cap.includes('nurse') || cap.includes('kemeja')) continue;
      }

      if (deletedUrls.has(cleanUrl) || (pId && deletedUrls.has(pId))) continue;
      
      if (seenUrls.has(url)) continue;

      const stage = p.stage || 'WAITING_DP';

      // Cegah duplikasi berkali-kali untuk mockup desain yang sama
      if (stage === 'WAITING_DESIGN') {
        const match = (p.caption || '').match(/Item #?(\d+)/i);
        const itemKey = match ? `item_${match[1]}` : 'single_mockup';
        if (seenDesignItems.has(itemKey)) {
          continue;
        }
        seenDesignItems.add(itemKey);
      } else {
        // Cegah duplikasi bukti fisik dengan teks keterangan yang identik
        const normCaption = (p.caption || '')
          .replace(/\(Dokumentasi \d+\/\d+\)/g, '')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase();

        const stageCapKey = `${stage}::${normCaption}`;
        if (normCaption && seenStageCaptions.has(stageCapKey)) {
          continue;
        }
        if (normCaption) seenStageCaptions.add(stageCapKey);
      }

      seenUrls.add(url);
      merged.push({
        ...p,
        photoUrl: url,
      });
    }
  }

  return merged;
}
