import fs from 'fs';
import path from 'path';
import { MockOrder } from './mockData';
import { ProductionPhotoProof } from './types';

/**
 * Membersihkan foto bukti fisik produksi untuk SPK yang berstatus COMPLETED (Pesanan Selesai)
 * agar kapasitas penyimpanan server selalu aman, bersih, dan hemat ruang.
 * 
 * ATURAN PERLINDUNGAN ASET PENTING (SAFEGUARD):
 * 1. Mockup Desain (mockupUrl, items[].mockupUrl, stage WAITING_DESIGN) TIDAK AKAN PERNAH DIHAPUS.
 *    Penting untuk repeat order (pesanan ulang) konsumen di masa mendatang.
 * 2. Bukti Pembayaran Keuangan (paymentProofUrl, payments[].proofUrl, stage WAITING_DP) TIDAK DIHAPUS.
 *    Penting untuk audit pembukuan dan kas keuangan perusahaan.
 * 3. HANYA foto serah terima fisik antar-divisi (Pengadaan bahan, Cutting, Sablon/Bordir, Jahit, QC)
 *    yang dihapus dari memori dan berkas fisiknya dihapus dari disk server.
 */
export function cleanupCompletedOrderPhotos(order: MockOrder, allOrders: MockOrder[]): {
  cleanedCount: number;
  remainingPhotos: ProductionPhotoProof[];
} {
  if (!order || order.productionStatus !== 'COMPLETED') {
    return { cleanedCount: 0, remainingPhotos: order?.progressPhotos || [] };
  }

  // 1. Kumpulkan daftar file yang diproteksi dari SEMUA pesanan
  const protectedUrls = new Set<string>();

  // Proteksi semua mockup desain & bukti pembayaran dari seluruh pesanan
  allOrders.forEach((o) => {
    if (o.mockupUrl) protectedUrls.add(String(o.mockupUrl).trim().toLowerCase());
    if ((o as any).mockupDesign) protectedUrls.add(String((o as any).mockupDesign).trim().toLowerCase());
    (o.items || []).forEach((it: any) => {
      if (it.mockupUrl) protectedUrls.add(String(it.mockupUrl).trim().toLowerCase());
      if (it.mockupDesign) protectedUrls.add(String(it.mockupDesign).trim().toLowerCase());
    });
    if (o.paymentProofUrl) protectedUrls.add(String(o.paymentProofUrl).trim().toLowerCase());
    (o.payments || []).forEach((p: any) => {
      if (p.proofUrl) protectedUrls.add(String(p.proofUrl).trim().toLowerCase());
    });

    // Jika pesanan belum selesai (masih aktif produksi), proteksi seluruh fotonya
    if (o.id !== order.id && o.productionStatus !== 'COMPLETED') {
      (o.progressPhotos || []).forEach((p: any) => {
        if (p.photoUrl) protectedUrls.add(String(p.photoUrl).trim().toLowerCase());
      });
      (o.productionPhotos || []).forEach((p: any) => {
        if (p.photoUrl) protectedUrls.add(String(p.photoUrl).trim().toLowerCase());
      });
    }
  });

  const currentPhotos = (order.progressPhotos || order.productionPhotos || []) as ProductionPhotoProof[];
  const remainingPhotos: ProductionPhotoProof[] = [];
  let cleanedCount = 0;

  // Jalur direktori publik web server
  const publicDir = path.join(process.cwd(), 'public');

  currentPhotos.forEach((photo) => {
    const stage = photo.stage || 'WAITING_DP';
    const rawUrl = (photo.photoUrl || (photo as any).url || '').trim();
    const cleanUrl = rawUrl.toLowerCase();

    // Pertahankan WAITING_DESIGN, WAITING_DP, dan WAITING_FINAL_PAYMENT (Mockup & Bukti Keuangan)
    const isEssentialMilestone = stage === 'WAITING_DESIGN' || stage === 'WAITING_DP' || stage === 'WAITING_FINAL_PAYMENT';

    if (isEssentialMilestone) {
      remainingPhotos.push(photo);
      return;
    }

    // Foto fisik pengerjaan workshop (Purchasing, Cutting, Application, Sewing, QC, dll) dibersihkan dari pesanan selesai
    cleanedCount++;

    // Hapus berkas fisik dari disk server jika berada di /uploads/proofs/ dan TIDAK digunakan oleh pesanan aktif lain
    const isProtectedOnDisk = protectedUrls.has(cleanUrl);
    if (!isProtectedOnDisk && rawUrl.startsWith('/uploads/proofs/')) {
      try {
        const filePath = path.join(publicDir, rawUrl);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
          console.log(`[Auto-Cleanup Disk] Menghapus berkas fisik foto selesai: ${rawUrl} (SPK: ${order.spkNumber})`);
        }
      } catch (err) {
        console.warn(`[Auto-Cleanup Disk] Gagal menghapus file ${rawUrl}:`, err);
      }
    }
  });

  return { cleanedCount, remainingPhotos };
}
