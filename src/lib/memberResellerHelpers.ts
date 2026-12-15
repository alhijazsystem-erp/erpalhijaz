// Nomor WhatsApp Resmi Admin AL HIJAZ GARMENT
export const RESELLER_ADMIN_PHONE = '0821-2563-3154';
export const RESELLER_ADMIN_CLEAN_PHONE = '6282125633154';

export const MEMBER_ADMIN_PHONE = '0821-2563-3154';
export const MEMBER_ADMIN_CLEAN_PHONE = '6282125633154';

export interface ResellerApplicationData {
  id: string;
  fullName: string;
  phone: string;
  instagram: string;
  email: string;
  address: string;
  ktpNumber: string;
  ktpPhotoUrl?: string;
  salesExperience: string;
  reason: string;
  salesOption: string; // 'KOMISI' | 'HARGA_LEPAS' | 'KEDUANYA'
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  username?: string;
  password?: string;
  storeName?: string;
  tier?: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
  interviewNotes?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
  appliedAt: string;
  approvedAt?: string;

  // Fitur Verifikasi Identitas & Skrining Kualifikasi
  identityType?: 'KTP' | 'KTM' | 'KARTU_PELAJAR' | string;
  identityNumber?: string;
  identityPhotoUrl?: string;
  institutionName?: string;
  applicantCategory?: 'MAHASISWA' | 'PELAJAR' | 'KOMUNITAS' | 'BISNIS' | 'UMUM' | string;
  targetMarket?: string;
  estimatedVolume?: string;

  // Koordinat GPS & Tanda Mitra Resmi AL HIJAZ GARMENT
  latitude?: number;
  longitude?: number;
  coordinatesFormatted?: string; // e.g. "-6.9175, 107.6191"
  gpsAddress?: string;
  isOfficialPartner?: boolean; // Tanda Mitra Resmi AL HIJAZ GARMENT
  partnerCode?: string; // e.g. "ARM-MITRA-001"
  cityName?: string;
  provinceName?: string;
}

export interface MemberApplicationData {
  id: string;
  fullName: string;
  phone: string;
  hasOrderedBefore: string;
  orderValueHistory: string;
  email: string;
  organization: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  username?: string;
  password?: string;
  memberCardNumber?: string;
  appliedAt: string;
  approvedAt?: string;
}

export function createWhatsAppDirectUrl(cleanPhone: string, message: string): string {
  const phone = cleanPhone.replace(/\D/g, '');
  const finalPhone = phone.startsWith('0') ? '62' + phone.slice(1) : phone;
  return `https://api.whatsapp.com/send?phone=${finalPhone}&text=${encodeURIComponent(message)}`;
}

export function buildResellerWhatsAppMessage(data: {
  fullName: string;
  phone: string;
  instagram?: string;
  email: string;
  address: string;
  ktpNumber?: string;
  ktpPhotoUrl?: string;
  salesExperience?: string;
  reason?: string;
  salesOption?: string;
  identityType?: string;
  identityNumber?: string;
  institutionName?: string;
  applicantCategory?: string;
  targetMarket?: string;
  estimatedVolume?: string;
  latitude?: number;
  longitude?: number;
  gpsAddress?: string;
}): string {
  const idLabel = data.identityType === 'KTM' 
    ? 'Kartu Tanda Mahasiswa (KTM)' 
    : data.identityType === 'KARTU_PELAJAR' 
    ? 'Kartu Pelajar' 
    : 'KTP';

  const idNum = data.identityNumber || data.ktpNumber || '-';
  const hasGps = typeof data.latitude === 'number' && typeof data.longitude === 'number';

  return [
    `*FORMULIR PENDAFTARAN RESELLER RESMI - AL HIJAZ GARMENT* 👕🚀`,
    `Halo Admin Kemitraan AL HIJAZ GARMENT, saya telah mengisi formulir pendaftaran dan membuat akun mitra reseller di website AL HIJAZ. Berikut data pengajuan saya:`,
    ``,
    `👤 *Nama Lengkap:* ${data.fullName}`,
    `📱 *No. WhatsApp:* ${data.phone}`,
    `✉️ *Email Akun:* ${data.email}`,
    `📍 *Kota / Domisili:* ${data.address}`,
    hasGps ? `🗺️ *Titik Koordinat GPS:* ${data.latitude}, ${data.longitude}` : '',
    hasGps ? `📌 *Navigasi Google Maps:* https://www.google.com/maps?q=${data.latitude},${data.longitude}` : '',
    data.gpsAddress ? `🏠 *Alamat Terkunci GPS:* ${data.gpsAddress}` : '',
    `📸 *Akun Media Sosial:* ${data.instagram || '-'}`,
    ``,
    `🪪 *DOKUMEN IDENTITAS (${idLabel}):*`,
    `• Nomor Identitas: ${idNum}`,
    data.institutionName ? `• Kampus / Sekolah / Instansi: ${data.institutionName}` : '',
    data.applicantCategory ? `• Kategori Calon Mitra: ${data.applicantCategory}` : '',
    ``,
    `🎯 *SKRINING KUALIFIKASI PENJUALAN:*`,
    data.targetMarket ? `• Target Pasar Potensial: ${data.targetMarket}` : '',
    data.estimatedVolume ? `• Estimasi Pesanan Awal: ${data.estimatedVolume}` : '',
    data.salesOption ? `• Skema Kemitraan: ${data.salesOption === 'HARGA_LEPAS' ? 'Harga Lepas / Markup' : data.salesOption === 'KOMISI' ? 'Komisi Penjualan' : 'Keduanya (Fleksibel)'}` : '',
    data.reason ? `• Rencana Penjualan: "${data.reason}"` : '',
    ``,
    `Status akun saya saat ini *Menunggu Verifikasi Tim AL HIJAZ*. Mohon bantuannya untuk peninjauan berkas agar akun portal reseller saya dapat segera aktif & tanda mitra resmi dipetakan di Radar Pabrik. Terima kasih banyak! 🙏✨`,
    ``,
    `🌐 www.alhijaz-management-system.com/reseller`
  ].filter(Boolean).join('\n');
}

export interface ResellerPriceProposal {
  id: string; // e.g. "PROP-202610-001"
  resellerId: string;
  resellerName: string;
  resellerStoreName?: string;
  resellerPhone: string;
  productName: string;
  fabricName: string;
  sleeveType: 'SHORT' | 'LONG';
  applicationName: string;
  qty: number;
  clientTargetBudgetPerPcs: number; // Target harga yang diajukan oleh konsumen
  currentResellerCostPerPcs: number; // Modal normal reseller
  projectCategory: 'KAMPUS_SEKOLAH' | 'KOMUNITAS' | 'INSTANSI_PEMERINTAH' | 'PERUSAHAAN' | 'EVENT' | 'LAINNYA';
  clientName?: string;
  photoUrl?: string; // Foto referensi desain, mockup, atau pakaian dari klien
  notes: string;
  status: 'PENDING' | 'APPROVED' | 'COUNTER_OFFER' | 'REJECTED';
  adminOfferPricePerPcs?: number; // Harga yang disetujui / ditawarkan tim AL HIJAZ
  adminNotes?: string; // Catatan rekomendasi rekayasa bahan dari AL HIJAZ
  createdAt: string;
  updatedAt: string;
}

export function buildResellerNegotiationWhatsAppMessage(data: {
  proposalId: string;
  resellerName: string;
  storeName?: string;
  resellerPhone: string;
  productName: string;
  fabricName: string;
  sleeveType: 'SHORT' | 'LONG';
  applicationName: string;
  qty: number;
  clientTargetBudgetPerPcs: number;
  currentResellerCostPerPcs: number;
  projectCategory: string;
  clientName?: string;
  photoUrl?: string;
  notes: string;
}): string {
  const diffPerPcs = data.clientTargetBudgetPerPcs - data.currentResellerCostPerPcs;
  const diffFormatted = diffPerPcs < 0 
    ? `-Rp ${Math.abs(diffPerPcs).toLocaleString('id-ID')}` 
    : `+Rp ${diffPerPcs.toLocaleString('id-ID')}`;

  return [
    `*PENGAJUAN NEGO HARGA KHUSUS / TENDER MITRA RESELLER* 🤝✨`,
    `Halo Tim Produksi & Manajemen AL HIJAZ GARMENT,`,
    `Saya mitra reseller mengajukan permohonan *Review Harga Khusus / Rekayasa Spesifikasi Proyek* agar pesanan berikut dapat segera closing tanpa boncos.`,
    ``,
    `🏷️ *Identitas Mitra:*`,
    `• Toko / Brand: *${data.storeName || data.resellerName}*`,
    `• Nama PIC: *${data.resellerName}*`,
    `• No. WA Mitra: *${data.resellerPhone}*`,
    `• ID Pengajuan: *#${data.proposalId}*`,
    ``,
    `📋 *Rincian Spesifikasi Order:*`,
    `• Produk: *${data.productName}*`,
    `• Pilihan Bahan: *${data.fabricName}* (${data.sleeveType === 'LONG' ? 'Lengan Panjang' : 'Lengan Pendek'})`,
    `• Sablon / Bordir: *${data.applicationName}*`,
    `• Jumlah Pesanan: *${data.qty} Pcs*`,
    `• Target Klien: *${data.clientName || 'Calon Klien'}* (${data.projectCategory})`,
    data.photoUrl ? `• Foto Mockup/Referensi: [Lampiran Foto Terupload di Sistem ERP AL HIJAZ]` : '',
    ``,
    `💰 *Analisis Anggaran Konsumen:*`,
    `• Target Budget Klien: *Rp ${data.clientTargetBudgetPerPcs.toLocaleString('id-ID')} / pcs*`,
    `• Modal Normal Reseller: *Rp ${data.currentResellerCostPerPcs.toLocaleString('id-ID')} / pcs*`,
    `• Selisih Margin: *${diffFormatted} / pcs*`,
    ``,
    `📝 *Catatan Negosiasi & Alasan:*`,
    `"${data.notes}"`,
    ``,
    `Mohon review kalkulasi workshop dan rekomendasi solusi (misal opsi gramasi kain alternatif, penyesuaian sablon, atau diskon volume) agar proyek ini bisa kita amankan bersama. Terima kasih! 🙏👕`,
    ``,
    `🌐 www.alhijaz-management-system.com/reseller`
  ].join('\n');
}

export function buildMemberWhatsAppMessage(data: {
  fullName: string;
  phone: string;
  hasOrderedBefore: string;
  orderValueHistory: string;
  email: string;
  organization: string;
  reason: string;
}): string {
  return [
    `*FORMULIR PENDAFTARAN VIP MEMBER - AL HIJAZ GARMENT*`,
    `Halo Admin Member AL HIJAZ GARMENT, saya ingin mendaftar menjadi Member VIP resmi AL HIJAZ GARMENT untuk mendapatkan promo khusus, perlakuan istimewa, dan update model pakaian terbaru.`,
    ``,
    `👤 *Nama Lengkap:* ${data.fullName}`,
    `📱 *No. WhatsApp:* ${data.phone}`,
    `🛍️ *Status Pemesanan Sebelumnya:* ${data.hasOrderedBefore}`,
    `💰 *Total / Nilai Order Terbesar:* ${data.orderValueHistory || '-'}`,
    `✉️ *Email / Gmail:* ${data.email}`,
    `🏢 *Nama Instansi / Brand / Komunitas:* ${data.organization || '-'}`,
    `⭐ *Alasan Menjadi Member AL HIJAZ:*`,
    `"${data.reason}"`,
    ``,
    `Mohon konfirmasi persetujuan Member VIP dan pembagian kartu member digital serta akun member AL HIJAZ GARMENT. Terima kasih! 🙏✨`,
  ].join('\n');
}
