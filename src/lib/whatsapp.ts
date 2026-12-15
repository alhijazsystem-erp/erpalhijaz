import { formatRupiah } from './utils';

export interface WhatsAppNotificationPayload {
  customerName: string;
  customerPhone: string;
  orderNumber: string; // SPK or Quotation
  trackingUrl: string;
}

/**
 * Template Pesan WhatsApp Otomatis AL HIJAZ GARMENT
 */
export const WhatsAppTemplates = {
  // 1. Kirim Penawaran / Quotation
  quotationCreated: (data: WhatsAppNotificationPayload & { totalPrice: number; dpAmount: number }) => {
    return `Halo Kak *${data.customerName}*! 👋\n\nTerima kasih telah mempercayakan kebutuhan konveksi Anda kepada *AL HIJAZ GARMENT* (AL HIJAZ GARMENT).\n\nBerikut ringkasan penawaran pesanan Kakak:\n📋 *No. Quotation*: ${data.orderNumber}\n💰 *Total Nilai Pesanan*: ${formatRupiah(data.totalPrice)}\n💳 *DP Minimal (50%)*: *${formatRupiah(data.dpAmount)}*\n\n🏦 *REKENING RESMI PEMBAYARAN*:\n*BANK BCA*: 2833-303-856\n*A.N*: AL HIJAZ GARMENT\n_(Pembayaran hanya sah melalui rekening di atas)_\n\nLihat rincian penawaran & status pesanan Kakak secara live di:\n🔗 ${data.trackingUrl}\n\n📍 *Office & Workshop*:\nJl. Kp. Baru No. 38, RT 003/005, Cigending, Ujungberung, Kota Bandung\n🗺️ *Google Maps*: https://share.google/3giGVARu8pyWHDpUC\nWA: 0821-2563-3154 | www.alhijaz-management-system.com\n\nSalam hangat,\n*AL HIJAZ GARMENT Team*`;
  },

  // 2. DP Berhasil Diterima
  dpReceived: (data: WhatsAppNotificationPayload & { amountPaid: number; remainingAmount: number }) => {
    return `Halo Kak *${data.customerName}*! 🎉\n\nPembayaran DP sebesar *${formatRupiah(data.amountPaid)}* untuk pesanan *${data.orderNumber}* telah berhasil kami verifikasi.\n\nSisa tagihan pelunasan: *${formatRupiah(data.remainingAmount)}*.\nPesanan Kakak saat ini telah masuk ke antrean tim Desain & Produksi.\n\nPantau progres pengerjaan di:\n🔗 ${data.trackingUrl}\n\nTerima kasih atas kepercayaannya! ✨`;
  },

  // 3. Mockup Desain Siap Di-Review
  mockupReadyForApproval: (data: WhatsAppNotificationPayload & { productType?: string; totalQty?: number }) => {
    const product = data.productType || 'Pakaian Custom';
    const totalQty = data.totalQty || 1;

    return `*AL HIJAZ GARMENT PRODUCTION*\n` +
      `*PERSETUJUAN (ACC) DESAIN & SPK*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n\n` +
      `Halo selamat siang Kak *${data.customerName}* 👋,\n\n` +
      `Visual Mockup Desain & Lembar SPK resmi untuk pesanan Anda telah selesai dirancang oleh Tim Desainer AL HIJAZ GARMENT:\n\n` +
      `📦 *DATA PESANAN*\n` +
      `• *No. SPK*       : ${data.orderNumber}\n` +
      `• *Produk*        : ${product}\n` +
      `• *Kuantitas*     : ${totalQty} Pcs\n\n` +
      `⚠️ *PENTING - WAJIB DI-ACC SEBELUM PRODUKSI:*\n` +
      `Sesuai standar operasional (SOP) Workshop AL HIJAZ, proses produksi fisik (pengadaan bahan kain, pemotongan pola / cutting, dan cetak sablon/bordir) *BARU DAPAT DIMULAI* setelah Anda memeriksa dan menyetujui (ACC) lembar desain ini.\n\n` +
      `Hal ini sangat penting untuk memastikan hasil jadi pakaian 100% presisi sesuai spesifikasi yang disepakati.\n\n` +
      `👉 *MOHON SEGERA KLIK LINK DI BAWAH INI UNTUK ACC:*\n` +
      `${data.trackingUrl}\n\n` +
      `_(Melalui tautan di atas, Anda dapat memeriksa visual mockup resolusi tinggi, mengunduh SPK format PDF A4, menekan tombol ACC Resmi, atau menuliskan catatan jika ada detail yang perlu direvisi)._\n\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `Mohon kesediaannya untuk segera melakukan konfirmasi agar pesanan Anda dapat langsung kami jadwalkan ke meja potong kain tepat waktu 😊🙏\n\n` +
      `Salam hormat,\n` +
      `*AL HIJAZ GARMENT*`;
  },

  // 4. Update Milestone Produksi
  productionStageUpdate: (data: WhatsAppNotificationPayload & { stageName: string; stageNote?: string }) => {
    return `Halo Kak *${data.customerName}*! ⚙️\n\nKabar terbaru dari workshop *AL HIJAZ GARMENT* untuk pesanan *${data.orderNumber}*:\n\n📍 *Status Terkini*: ${data.stageName}\n${data.stageNote ? `Catatan: ${data.stageNote}\n` : ''}\nLihat progres pengerjaan selengkapnya di:\n🔗 ${data.trackingUrl}\n\nKami terus memastikan hasil jahitan dan sablon/bordir terbaik untuk Anda! 👕✨`;
  },

  // 5. Pesanan Selesai & Invoice Pelunasan Siap
  readyToShip: (data: WhatsAppNotificationPayload & { remainingAmount: number }) => {
    return `Halo Kak *${data.customerName}*! 📦✨\n\nKabar gembira! Pesanan *${data.orderNumber}* telah selesai melewati tahap Quality Control (QC) dan pengemasan rapi.\n\nSisa tagihan pelunasan: *${formatRupiah(data.remainingAmount)}*.\nSilakan lakukan pelunasan agar paket dapat segera kami kirimkan.\n\n🏦 *REKENING RESMI PEMBAYARAN*:\n*BANK BCA*: 2833-303-856\n*A.N*: AL HIJAZ GARMENT\n\nUnduh invoice pelunasan & cek foto hasil jadi di:\n🔗 ${data.trackingUrl}\n\nKonfirmasi bukti transfer ke WA: 0821-2563-3154\nTerima kasih! 🙌`;
  },

  // 6. Pesanan Sedang Dikirim
  orderShipped: (data: WhatsAppNotificationPayload & { courier: string; trackingNumber: string }) => {
    return `Halo Kak *${data.customerName}*! 🚚💨\n\nPesanan *${data.orderNumber}* telah diserahkan kepada kurir pengiriman:\n\n📦 *Ekspedisi*: ${data.courier}\n🔖 *No. Resi*: ${data.trackingNumber}\n\nLacak status pengiriman dan pesanan Kakak di:\n🔗 ${data.trackingUrl}\n\nTerima kasih banyak telah memesan di *AL HIJAZ GARMENT*. Ditunggu pesanan berikutnya! 🌟`;
  },
};

/**
 * Kontak Resmi Customer Service & Sales AL HIJAZ GARMENT
 */
export const CS_CONTACTS = {
  admin1: {
    id: 'admin1',
    name: 'Admin 1',
    phone: '0831-7310-3143',
    cleanPhone: '6283173103143',
    role: 'Admin Resmi AL HIJAZ GARMENT',
    badge: 'Admin Resmi AL HIJAZ GARMENT',
  },
  admin2: {
    id: 'admin2',
    name: 'Admin 2',
    phone: '0821-2563-3154',
    cleanPhone: '6282125633154',
    role: 'Admin Resmi AL HIJAZ GARMENT',
    badge: 'Admin Resmi AL HIJAZ GARMENT',
  },
};

export interface CustomerInquiryPayload {
  inquiryCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  organization?: string;
  orderSource?: string;
  productType: string;
  fabricType: string;
  fabricColor?: string;
  sleeveType?: string;
  cuttingOption?: string;
  buttonOption?: string;
  collarOption?: string;
  pocketOption?: string;
  accessories?: string[];
  totalQty: number;
  sizesSummary?: string;
  hasRoster?: boolean;
  rosterCount?: number;
  designSummary?: string;
  hasMockupFile?: boolean;
  shippingCourier?: string;
  destinationRegion?: string;
  destinationAddress?: string;
  estimatedWeightKg?: number;
  deadline?: string;
  notes?: string;
}

/**
 * Format Pesan WhatsApp Pengajuan Rencana Pemesanan dari Konsumen
 */
export function buildCustomerInquiryWhatsAppMessage(data: CustomerInquiryPayload): string {
  const parts: string[] = [];

  parts.push(`Halo Admin AL HIJAZ GARMENT! 👋`);
  parts.push(`Saya telah mengisi *Formulir Rencana Pemesanan & Penawaran Desain* di website:`);
  parts.push(``);
  parts.push(`📋 *KODE REF*: ${data.inquiryCode}`);
  parts.push(`👤 *Nama Pemesan*: ${data.customerName}`);
  if (data.organization && data.organization !== '-') {
    parts.push(`🏢 *Instansi / Brand*: ${data.organization}`);
  }
  parts.push(`📱 *No. WhatsApp*: ${data.customerPhone}`);
  if (data.customerEmail) {
    parts.push(`📧 *Email / Gmail*: ${data.customerEmail}`);
  }
  if (data.orderSource) {
    parts.push(`🌐 *Sumber Info*: ${data.orderSource}`);
  }
  parts.push(``);
  parts.push(`👕 *SPESIFIKASI PAKAIAN*:`);
  parts.push(`• Jenis Produk: *${data.productType}*`);
  parts.push(`• Pilihan Bahan: *${data.fabricType}*`);
  if (data.fabricColor) {
    parts.push(`• Warna Bahan: ${data.fabricColor}`);
  }
  if (data.sleeveType) {
    parts.push(`• Model Lengan: ${data.sleeveType === 'LONG' ? 'Tangan Panjang' : 'Tangan Pendek'}`);
  }
  if (data.cuttingOption && data.cuttingOption !== 'Standar') {
    parts.push(`• Pola Potongan: ${data.cuttingOption}`);
  }
  if (data.collarOption && data.collarOption !== 'Standar' && data.collarOption !== 'Kerah Rib Standar') {
    parts.push(`• Model Kerah: ${data.collarOption}`);
  }
  if (data.buttonOption && data.buttonOption !== 'Tanpa Kancing') {
    parts.push(`• Kancing: ${data.buttonOption}`);
  }
  if (data.pocketOption && data.pocketOption !== 'Tanpa Saku') {
    parts.push(`• Saku: ${data.pocketOption}`);
  }
  if (data.accessories && data.accessories.length > 0) {
    parts.push(`• Aksesoris: ${data.accessories.join(', ')}`);
  }
  parts.push(``);
  parts.push(`📦 *JUMLAH & UKURAN*:`);
  parts.push(`• Estimasi Total: *${data.totalQty} Pcs*`);
  if (data.sizesSummary) {
    parts.push(`• Rincian Ukuran: ${data.sizesSummary}`);
  }
  if (data.hasRoster && data.rosterCount) {
    parts.push(`• Roster Anggota: Terlampir data untuk ${data.rosterCount} orang`);
  }
  parts.push(``);
  parts.push(`🎨 *KEBUTUHAN SABLON / BORDIR*:`);
  if (data.designSummary) {
    parts.push(data.designSummary);
  } else {
    parts.push(`• Desain custom sesuai konfirmasi`);
  }
  if (data.hasMockupFile) {
    parts.push(`• File Mockup/Logo: _(Saya lampirkan di chat ini)_`);
  }
  parts.push(``);
  parts.push(`🚚 *PENGIRIMAN*:`);
  parts.push(`• Ekspedisi Pilihan: ${data.shippingCourier || 'J&T Express'}`);
  if (data.destinationRegion) {
    parts.push(`• Wilayah Tujuan: ${data.destinationRegion.replace(/_/g, ' ')}`);
  }
  if (data.destinationAddress) {
    parts.push(`• Alamat: ${data.destinationAddress}`);
  }
  if (data.estimatedWeightKg) {
    parts.push(`• Estimasi Berat Paket: ±${data.estimatedWeightKg} Kg`);
  }
  if (data.deadline) {
    parts.push(`\n📅 *Target Deadline*: ${data.deadline}`);
  }
  if (data.notes) {
    parts.push(`📝 *Catatan Khusus*: ${data.notes}`);
  }
  parts.push(``);
  parts.push(`Mohon dibantu review file desainnya ya min, serta info penawaran harga terbaik dan estimasi waktu produksinya. Terima kasih! 🙏✨`);

  return parts.join('\n');
}

/**
 * Generate Direct WhatsApp Click-to-Chat URL
 */
export function createWhatsAppDirectLink(phone: string, message: string): string {
  // Normalisasi nomor telepon: 08123... -> 628123...
  let cleanPhone = phone.replace(/\D/g, '');
  if (cleanPhone.startsWith('0')) {
    cleanPhone = '62' + cleanPhone.slice(1);
  }
  const encodedText = encodeURIComponent(message);
  return `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedText}`;
}

