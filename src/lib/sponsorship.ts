export interface SponsorshipProposal {
  id: string;
  createdAt: string; // ISO String
  // 1. Data PIC
  picName: string;
  picWhatsapp: string;
  institution: string; // Lembaga / Kampus / Komunitas
  // 2. Detail Acara & Kegiatan
  eventName: string;
  eventDateLocation: string;
  estimatedAudience: string; // e.g. "150 - 500 Orang"
  // 3. Bentuk Sponsorship
  sponsorshipType: string;
  // 4. Rencana Produksi di AL HIJAZ GARMENT
  planPanitia: string; // e.g. "Ya, 24 - 100 Pcs (Kaos / PDH / Polo)"
  planMerchandise: string; // e.g. "Ya, 100 - 300 Pcs (Lanyard / Totebag)"
  // 5. Link & Catatan
  proposalLink?: string; // Link Google Drive
  benefitNotes?: string; // Timbal balik logo
  // Workflow Status
  status: 'PENDING' | 'REVIEWING' | 'APPROVED' | 'REJECTED' | 'CONVERTED';
  meetingType?: 'OFFLINE' | 'ONLINE' | 'TBD';
  meetingDate?: string;
  approvalNotes?: string;
  rejectionReason?: string;
  handledBy?: string;
  handledAt?: string;
}

export function formatPhoneToWa(rawPhone: string): string {
  if (!rawPhone) return '';
  let cleaned = rawPhone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '628' + cleaned.slice(1);
  }
  return cleaned;
}

/**
 * Buat isi teks pesan WhatsApp ACC Sponsorship
 */
export function generateAccWhatsAppMessage(
  proposal: SponsorshipProposal,
  meetingType: 'OFFLINE' | 'ONLINE' | 'TBD' = 'ONLINE',
  meetingDate: string = '',
  customNotes: string = ''
): string {
  let meetingText = '';
  if (meetingType === 'OFFLINE') {
    meetingText = `📍 *Format Meeting:* Offline di Workshop AL HIJAZ GARMENT (G-LAND Cilengkrang B4, Cibiru, Kota Bandung)`;
  } else if (meetingType === 'ONLINE') {
    meetingText = `💻 *Format Meeting:* Online Meeting via Google Meet / Zoom`;
  } else {
    meetingText = `🤝 *Format Meeting:* Fleksibel (Offline di Workshop atau Online via Google Meet)`;
  }

  if (meetingDate.trim()) {
    meetingText += `\n📅 *Waktu yang Disarankan:* ${meetingDate}`;
  }

  let notesSection = '';
  if (customNotes.trim()) {
    notesSection = `\n📌 *Catatan Tim Kemitraan:* ${customNotes.trim()}\n`;
  }

  return `Halo Kak *${proposal.picName}*, salam hangat dari *AL HIJAZ GARMENT*! 👋✨

Terima kasih telah mengajukan proposal kemitraan sponsorship untuk kegiatan:
🎯 *Event:* ${proposal.eventName}
🏢 *Lembaga/Komunitas:* ${proposal.institution}
📅 *Jadwal & Lokasi:* ${proposal.eventDateLocation}
👥 *Target Peserta:* ${proposal.estimatedAudience}

Kabar baik! Setelah ditinjau oleh pihak manajemen, dengan senang hati kami sampaikan bahwa pengajuan sponsorship rekan-rekan panitia telah *DISETUJUI / DI-ACC* oleh pihak AL HIJAZ GARMENT. 🎉🤝
${notesSection}
Untuk menindaklanjuti kerja sama ini dan merinci kesepakatan teknis (bentuk dukungan, timbal balik branding, serta rencana produksi seragam/merchandise), kami mengundang pihak panitia untuk sesi *Meeting Koordinasi Teknis*:
${meetingText}

Kira-kira kapan dari pihak panitia memiliki waktu luang untuk sesi meeting ini? Mohon konfirmasi jadwalnya ya Kak.

Terima kasih banyak, semoga acaranya sukses dan lancar! 🙏🔥

Salam hangat,
*Divisi Kemitraan & Sponsorship*
*AL HIJAZ GARMENT*
🌐 www.alhijaz-management-system.com | IG: @alhijazgarment`;
}

/**
 * Template WhatsApp Resmi Ketika Proposal Di-ACC / Disetujui
 * Menggunakan endpoint api.whatsapp.com/send agar tidak mengalami bug redirect wa.me yang merusak emoji.
 */
export function generateAccWhatsAppUrl(
  proposal: SponsorshipProposal,
  meetingType: 'OFFLINE' | 'ONLINE' | 'TBD' = 'ONLINE',
  meetingDate: string = '',
  customNotes: string = ''
): string {
  const phone = formatPhoneToWa(proposal.picWhatsapp);
  const message = generateAccWhatsAppMessage(proposal, meetingType, meetingDate, customNotes);
  return `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`;
}

/**
 * Buat isi teks pesan WhatsApp Permohonan Maaf (Reject)
 */
export function generateRejectWhatsAppMessage(
  proposal: SponsorshipProposal,
  rejectionReason: string = 'Kuota sponsorship periode ini telah penuh'
): string {
  return `Halo Kak *${proposal.picName}*, salam hangat dari *AL HIJAZ GARMENT*! 👋

Terima kasih banyak atas ketertarikan dan kepercayaan rekan-rekan *${proposal.institution}* yang telah mengajukan proposal kerja sama sponsorship untuk event:
🎯 *Event:* ${proposal.eventName}

Setelah melalui proses evaluasi dan peninjauan berkas oleh tim manajemen kami, dengan berat hati kami sampaikan bahwa saat ini kami *belum dapat menyetujui (ACC)* pengajuan sponsorship tersebut. 

Alasan pertimbangan kami:
⚠️ *${rejectionReason}*

Meskipun saat ini belum dapat berkolaborasi dalam bentuk sponsorship, kami sangat mengapresiasi inisiatif rekan-rekan panitia. Apabila panitia tetap membutuhkan vendor konveksi terpercaya untuk produksi seragam panitia (Kaos/PDH/Polo) maupun merchandise peserta, AL HIJAZ GARMENT siap memberikan *Penawaran Harga Spesial Panitia & Diskon Komunitas*.

Semoga acara *${proposal.eventName}* berjalan lancar dan sukses besar! Kami sangat terbuka untuk berkolaborasi di kesempatan-kesempatan berikutnya. 🙏✨

Salam hormat,
*Divisi Kemitraan & Sponsorship*
*AL HIJAZ GARMENT*
🌐 www.alhijaz-management-system.com | IG: @alhijazgarment`;
}

/**
 * Template WhatsApp Resmi Permohonan Maaf Ketika Proposal Belum Dapat Di-ACC
 * Menggunakan endpoint api.whatsapp.com/send agar tidak mengalami bug redirect wa.me yang merusak emoji.
 */
export function generateRejectWhatsAppUrl(
  proposal: SponsorshipProposal,
  rejectionReason: string = 'Kuota sponsorship periode ini telah penuh'
): string {
  const phone = formatPhoneToWa(proposal.picWhatsapp);
  const message = generateRejectWhatsAppMessage(proposal, rejectionReason);
  return `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(message)}`;
}

export const INITIAL_SAMPLE_SPONSORSHIPS: SponsorshipProposal[] = [];
