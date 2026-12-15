import { getWhatsappGatewayConfig, updateWhatsappGatewayConfig } from './dbClient';
import { getOfficialEmployees } from './officialEmployeesData';
import { formatRupiah } from './utils';
import { getProductionCategory } from './productCategory';

export interface WhatsAppSendPayload {
  target: string; // Nomor WA konsumen (08... atau 628...)
  message: string;
  orderId?: string;
  stageNotice?: string;
  customerName?: string;
  mediaUrl?: string; // URL Foto Mockup Fix Pesanan (Hanya Mockup, tidak pernah bukti transfer)
}

export interface WhatsAppSendResult {
  success: boolean;
  provider: string;
  messageId: string;
  status: 'SENT' | 'SIMULATED' | 'FAILED';
  target: string;
  timestamp: string;
  detail: string;
}

// In-memory / persistent log riwayat pesan WhatsApp
const deliveryLogs: WhatsAppSendResult[] = [];

/**
 * Normalisasi nomor HP ke format standar internasional (628...)
 */
export function normalizePhoneNumber(phone: string): string {
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1);
  } else if (!cleaned.startsWith('62')) {
    cleaned = '62' + cleaned;
  }
  return cleaned;
}

/**
 * Mengirim pesan WhatsApp melalui Gateway API (Fonnte / WAHA / Custom / Simulasi)
 */
export async function sendWhatsAppMessage(payload: WhatsAppSendPayload): Promise<WhatsAppSendResult> {
  const config = getWhatsappGatewayConfig();
  const normalizedTarget = normalizePhoneNumber(payload.target);
  const timestamp = new Date().toISOString();
  const messageId = `msg-wa-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  // Anti-Duplikasi Cerdas (Deduplication Guard):
  // Cegah pengiriman pesan dobel ke nomor tujuan yang sama dalam jeda 10 detik terakhir
  const recentDuplicate = deliveryLogs.find((log) => {
    if (log.target !== normalizedTarget) return false;
    const elapsedMs = Date.now() - new Date(log.timestamp).getTime();
    return elapsedMs >= 0 && elapsedMs < 10000;
  });

  if (recentDuplicate) {
    console.log(`[WA Gateway Deduplication] Pesan duplikat ke +${normalizedTarget} berhasil dicegah (dalam 10 detik).`);
    return recentDuplicate;
  }

  try {
    // 1. PROVIDER: FONNTE (https://api.fonnte.com/send)
    if (config.provider === 'FONNTE' && config.apiKey && !config.apiKey.includes('DEV_KEY')) {
      const fonnteBody: any = {
        target: normalizedTarget,
        message: payload.message,
        countryCode: '62',
      };
      // Sertakan foto mockup fix pesanan jika tersedia dan berupa URL publik valid
      if (payload.mediaUrl && (payload.mediaUrl.startsWith('http://') || payload.mediaUrl.startsWith('https://'))) {
        fonnteBody.url = payload.mediaUrl;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      const response = await fetch(config.endpointUrl || 'https://api.fonnte.com/send', {
        method: 'POST',
        headers: {
          'Authorization': config.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(fonnteBody),
        signal: controller.signal,
      }).finally(() => clearTimeout(timeoutId));

      const resJson = await response.json();
      let isSuccess = response.ok && resJson.status === true;
      let finalDetail = isSuccess ? 'Terkirim via Fonnte Gateway' : (resJson.reason || 'Gagal mengirim via Fonnte');
      let finalMessageId = resJson.id || messageId;

      // JIKA GAGAL KARENA ATTACHMENT MEDIA (misal akun Fonnte Free tanpa attachment / URL tak terjangkau):
      // Otomatis kirim ulang sebagai pesan teks murni agar notifikasi ke konsumen TIDAK PERNAH GAGAL!
      if (!isSuccess && fonnteBody.url) {
        console.warn(`[WA Gateway] Kirim dengan attachment media gagal (${resJson.reason || 'provider error'}), mencoba kirim ulang sebagai teks murni...`);
        delete fonnteBody.url;
        try {
          const retryRes = await fetch(config.endpointUrl || 'https://api.fonnte.com/send', {
            method: 'POST',
            headers: {
              'Authorization': config.apiKey,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(fonnteBody),
          });
          const retryJson = await retryRes.json();
          if (retryRes.ok && retryJson.status === true) {
            isSuccess = true;
            finalMessageId = retryJson.id || messageId;
            finalDetail = 'Terkirim via Fonnte Gateway (Teks Lengkap & Tautan ACC Tracking)';
          } else {
            finalDetail = retryJson.reason || finalDetail;
          }
        } catch (retryErr: any) {
          console.warn('[WA Gateway] Retry teks murni gagal:', retryErr);
        }
      }

      const result: WhatsAppSendResult = {
        success: isSuccess,
        provider: 'FONNTE',
        messageId: finalMessageId,
        status: isSuccess ? 'SENT' : 'FAILED',
        target: normalizedTarget,
        timestamp,
        detail: finalDetail,
      };
      deliveryLogs.unshift(result);
      return result;
    }

    // 2. PROVIDER: WAHA (WhatsApp HTTP API)
    if (config.provider === 'WAHA' && config.endpointUrl) {
      const endpoint = payload.mediaUrl
        ? `${config.endpointUrl.replace(/\/$/, '')}/api/sendImage`
        : `${config.endpointUrl.replace(/\/$/, '')}/api/sendText`;

      const wahaBody = payload.mediaUrl ? {
        chatId: `${normalizedTarget}@c.us`,
        file: { url: payload.mediaUrl },
        caption: payload.message,
        session: 'default'
      } : {
        chatId: `${normalizedTarget}@c.us`,
        text: payload.message,
        session: 'default'
      };

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(config.apiKey ? { 'X-Api-Key': config.apiKey } : {})
        },
        body: JSON.stringify(wahaBody),
        signal: controller.signal,
      }).finally(() => clearTimeout(timeoutId));

      const isSuccess = response.ok;
      const result: WhatsAppSendResult = {
        success: isSuccess,
        provider: 'WAHA',
        messageId,
        status: isSuccess ? 'SENT' : 'FAILED',
        target: normalizedTarget,
        timestamp,
        detail: isSuccess ? 'Terkirim via WAHA Engine' : 'Gagal mengirim via WAHA Server'
      };
      deliveryLogs.unshift(result);
      return result;
    }

    // 3. DEFAULT: SIMULATED / DEV GATEWAY MODE
    // Bekerja langsung secara instan tanpa perlu token berbayar di lingkungan lokal
    const simResult: WhatsAppSendResult = {
      success: true,
      provider: config.provider || 'SIMULATOR',
      messageId,
      status: 'SIMULATED',
      target: normalizedTarget,
      timestamp,
      detail: `[SIMULASI SUKSES] Pesan otomatis berhasil dikirim ke nomor +${normalizedTarget}. Isi: "${payload.message.slice(0, 60)}..."`
    };
    deliveryLogs.unshift(simResult);
    return simResult;

  } catch (error: any) {
    const failResult: WhatsAppSendResult = {
      success: false,
      provider: config.provider,
      messageId,
      status: 'FAILED',
      target: normalizedTarget,
      timestamp,
      detail: error.message || 'Koneksi ke server gateway WhatsApp gagal'
    };
    deliveryLogs.unshift(failResult);
    return failResult;
  }
}

/**
 * Mendapatkan sapaan waktu otomatis berdasarkan zona waktu Indonesia (WIB)
 */
export function getTimeGreeting(): string {
  try {
    const formatter = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: 'numeric',
      hour12: false,
    });
    const hour = parseInt(formatter.format(new Date()), 10);
    if (hour >= 4 && hour < 11) {
      return 'Halo selamat pagi';
    } else if (hour >= 11 && hour < 15) {
      return 'Halo selamat siang';
    } else if (hour >= 15 && hour < 18) {
      return 'Halo selamat sore';
    } else {
      return 'Halo selamat malam';
    }
  } catch {
    const hour = new Date().getHours();
    if (hour >= 4 && hour < 11) return 'Halo selamat pagi';
    if (hour >= 11 && hour < 15) return 'Halo selamat siang';
    if (hour >= 15 && hour < 18) return 'Halo selamat sore';
    return 'Halo selamat malam';
  }
}

/**
 * Menemukan dan memformat kontak WhatsApp PIC Marketing pemegang order
 */
export function resolveSalesPicContact(salesPersonNameOrId?: string, fallbackPhone?: string): {
  name: string;
  phone: string;
  cleanPhone: string;
  directWaUrl: string;
} | null {
  if (!salesPersonNameOrId && !fallbackPhone) return null;

  let name = salesPersonNameOrId || 'Tim Marketing AL HIJAZ';
  let phone = fallbackPhone || '';

  if (salesPersonNameOrId) {
    const employees = getOfficialEmployees();
    const found = employees.find(
      (e) =>
        e.fullName.toLowerCase().includes(salesPersonNameOrId.toLowerCase()) ||
        salesPersonNameOrId.toLowerCase().includes(e.fullName.toLowerCase()) ||
        e.id.toLowerCase() === salesPersonNameOrId.toLowerCase() ||
        e.username.toLowerCase() === salesPersonNameOrId.toLowerCase()
    );

    if (found) {
      name = found.fullName.split(',')[0].trim();
      phone = phone || found.phone || '';
    }
  }

  // Fallback nomor resmi sales jika belum terisi di profil
  if (!phone) {
    const lower = (salesPersonNameOrId || '').toLowerCase();
    if (lower.includes('rapi')) {
      phone = '0831-7310-3143'; // Hotline Sales Rapi Adriansyah
    } else if (lower.includes('sandi')) {
      phone = '0813-9977-166'; // Hotline Digital Marketing Sandi
    } else if (lower.includes('ardiansyah') || lower.includes('saputra')) {
      phone = '0821-2563-3154'; // Marketing / Owner Ardiansyah Saputra
    } else {
      phone = '0821-2563-3154'; // Hotline CS AL HIJAZ GARMENT
    }
  }

  const cleanPhone = phone.replace(/\D/g, '').replace(/^0/, '62');
  const directWaUrl = `https://wa.me/${cleanPhone}`;

  return {
    name,
    phone,
    cleanPhone,
    directWaUrl,
  };
}

/**
 * Menghasilkan template pesan WhatsApp resmi & profesional untuk setiap tahapan estafet pesanan
 */
export function createStageNotificationMessage(order: {
  id: string;
  spkNumber: string;
  customerName: string;
  productType?: string;
  totalQty?: number;
  quantity?: number;
  salesPerson?: string;
  salesPhone?: string;
  totalPrice?: number;
  totalAmount?: number;
  price?: number;
  dpAmount?: number;
  remainingAmount?: number;
  quotationNumber?: string;
  courier?: string;
  shippingCourier?: string;
  trackingNumber?: string;
  shippingTrackingNumber?: string;
  resiNumber?: string;
}, stage: string, notice?: string): string {
  const publicTrackingUrl = `https://www.alhijaz-management-system.com/track/${encodeURIComponent(order.spkNumber || order.id)}`;
  const totalQty = order.totalQty || order.quantity || 1;
  const product = order.productType || 'Pakaian Custom';
  const greeting = getTimeGreeting();
  const salesPic = resolveSalesPicContact(order.salesPerson, order.salesPhone);

  // 1. KHUSUS TAHAP PELUNASAN (QC Selesai -> Siap Pelunasan & Kirim Tagihan Invoice Resmi)
  if (stage === 'WAITING_FINAL_PAYMENT' || stage === 'PELUNASAN') {
    const totalPrice = Number(order.totalPrice || order.totalAmount || order.price || 0);
    const dpAmount = Number(order.dpAmount || 0);
    const remainingAmount = Number(
      order.remainingAmount !== undefined
        ? order.remainingAmount
        : Math.max(0, totalPrice - dpAmount)
    );
    const invoiceNum = order.quotationNumber || order.spkNumber;

    let salesSection = '';
    if (salesPic) {
      const waLinkWithText = `${salesPic.directWaUrl}?text=${encodeURIComponent(`Halo Kak ${salesPic.name}, saya ingin konfirmasi transfer pelunasan untuk SPK ${order.spkNumber} (${order.customerName})`)}`;
      salesSection = `Untuk informasi lebih lanjut & bantuan pembayaran silakan hubungi marketing kami:\n` +
        `• *Marketing PIC*   : ${salesPic.name}\n` +
        `• *WhatsApp*        : ${waLinkWithText}\n\n`;
    }

    return `*AL HIJAZ GARMENT PRODUCTION*\n` +
      `*PRODUKSI SELESAI & TAGIHAN INVOICE PELUNASAN*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n\n` +
      `${greeting} Kak *${order.customerName}*,\n\n` +
      `Kabar gembira! Seluruh proses produksi pakaian untuk pesanan Anda telah *SELESAI* diproduksi dan dinyatakan *LOLOS* uji Quality Control (QC), pembersihan sisa benang, steam uap suhu tinggi, serta pengemasan rapi di workshop kami.\n\n` +
      `Saat ini pesanan Anda telah diserah-terimakan ke Divisi Keuangan & Pengiriman untuk persiapan ekspedisi.\n\n` +
      `📦 *DATA PESANAN*\n` +
      `• *No. SPK*          : ${order.spkNumber}\n` +
      `• *No. Invoice*      : ${invoiceNum}\n` +
      `• *Model Produk*     : ${product}\n` +
      `• *Kuantitas*        : ${totalQty} Pcs\n\n` +
      `💰 *RINCIAN FAKTUR & PELUNASAN*\n` +
      `• *Total Nilai SPK*  : ${formatRupiah(totalPrice)}\n` +
      `• *Uang Muka (DP)*   : ${formatRupiah(dpAmount)} (LUNAS)\n` +
      `• *Sisa Pelunasan*   : *${formatRupiah(remainingAmount)}*\n\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🏦 *REKENING RESMI PEMBAYARAN:*\n` +
      `• *BANK BCA*\n` +
      `• *No. Rekening*     : 2833-303-856\n` +
      `• *Atas Nama*        : AL HIJAZ GARMENT\n` +
      `━━━━━━━━━━━━━━━━━━━━\n\n` +
      `👉 *UPLOAD BUKTI TRANSFER & AUTO-VERIFIKASI:*\n` +
      `Silakan klik tautan berikut untuk mengunggah foto/screenshot bukti transfer pelunasan. Sistem AI kami akan memverifikasi secara otomatis dan pesanan Anda langsung dialihkan ke antrean pengiriman:\n` +
      `${publicTrackingUrl}?action=pay\n\n` +
      `📄 *LIHAT / UNDUH INVOICE PDF RESMI:*\n` +
      `${publicTrackingUrl}?view=invoice\n\n` +
      `📸 *DOKUMENTASI FOTO HASIL JADI QC:*\n` +
      `Anda dapat melihat foto hasil jadi pakaian yang telah lolos QC di tautan tracking berikut:\n` +
      `${publicTrackingUrl}\n\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      salesSection +
      `Terima kasih atas kerja sama dan kepercayaan Anda memesan di AL HIJAZ GARMENT.\n\n` +
      `Salam hormat,\n` +
      `*AL HIJAZ GARMENT*`;
  }

  // 2. KHUSUS TAHAP PENGIRIMAN & EKSPEDISI DENGAN NOMOR RESI
  const resi = order.trackingNumber || order.shippingTrackingNumber || order.resiNumber || notice?.match(/Resi:\s*([^\n,]+)/i)?.[1];
  const courier = order.courier || order.shippingCourier || notice?.match(/Ekspedisi:\s*([^\n,]+)/i)?.[1] || 'Ekspedisi / Kargo';

  if ((stage === 'WAITING_SHIPPING' || stage === 'COMPLETED' || stage === 'SHIPPED') && resi) {
    let salesSection = '';
    if (salesPic) {
      const waLinkWithText = `${salesPic.directWaUrl}?text=${encodeURIComponent(`Halo Kak ${salesPic.name}, saya ingin tanya terkait pengiriman pesanan SPK ${order.spkNumber} (${order.customerName})`)}`;
      salesSection = `Jika ada kendala dalam penerimaan paket atau pengecekan resi, silakan hubungi marketing kami:\n` +
        `• *Marketing PIC*   : ${salesPic.name}\n` +
        `• *WhatsApp*        : ${waLinkWithText}\n\n`;
    }

    return `*AL HIJAZ GARMENT PRODUCTION*\n` +
      `*PESANAN TELAH DIKIRIM & RESI PENGIRIMAN*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n\n` +
      `${greeting} Kak *${order.customerName}*,\n\n` +
      `Paket pesanan pakaian Anda telah resmi diserahkan kepada pihak ekspedisi untuk dikirimkan ke alamat tujuan Anda.\n\n` +
      `📦 *DATA PENGIRIMAN*\n` +
      `• *No. SPK*          : ${order.spkNumber}\n` +
      `• *Produk*           : ${product} (${totalQty} Pcs)\n` +
      `• *Jasa Ekspedisi*   : *${courier}*\n` +
      `• *Nomor Resi*       : *${resi}*\n` +
      `• *Status*           : Dalam Pengiriman Kurir / Kargo\n\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `🚚 *LACAK PENGIRIMAN & FOTO RESI FISIK:*\n` +
      `Anda dapat melihat foto paket sebelum diberangkatkan serta foto bukti resi fisik di tautan resmi berikut:\n` +
      `${publicTrackingUrl}\n\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      salesSection +
      `Terima kasih banyak telah mempercayakan produksi pakaian seragam Anda kepada AL HIJAZ GARMENT. Kami tunggu pesanan berikutnya!\n\n` +
      `Salam hangat,\n` +
      `*AL HIJAZ GARMENT*`;
  }

  let stageTitle = '';
  let stageDescription = '';
  const isPercetakanOrder = getProductionCategory(order) === 'PERCETAKAN';

  switch (stage) {
    case 'WAITING_DP':
      stageTitle = 'Konfirmasi Pembayaran DP (Uang Muka)';
      stageDescription = isPercetakanOrder
        ? 'Pesanan merchandise Anda telah dicatat dalam antrean sistem AL HIJAZ. Menunggu verifikasi DP untuk memulai perancangan visual cetak.'
        : 'Pesanan Anda telah kami catat dalam antrean sistem AL HIJAZ. Menunggu verifikasi DP untuk memulai pengerjaan desain dan pola.';
      break;
    case 'WAITING_DESIGN':
      stageTitle = isPercetakanOrder ? 'Studio Desain & Visual Mockup Cetak' : 'Studio Desain & Pola Mockup';
      stageDescription = isPercetakanOrder
        ? 'Tim Desainer AL HIJAZ sedang merancang visual merchandise dan menyiapkan layout file cetak resolusi tinggi Anda.'
        : 'Tim Desainer AL HIJAZ sedang merancang dan memvalidasi visual mockup pakaian Anda.';
      break;
    case 'WAITING_APPROVAL':
      stageTitle = 'Menunggu Persetujuan Desain (ACC Mockup)';
      stageDescription = isPercetakanOrder
        ? 'Visual mockup merchandise telah selesai dibuat! Mohon periksa dan berikan persetujuan (ACC) agar pesanan dapat segera masuk ke mesin cetak percetakan.'
        : 'Visual mockup telah selesai dibuat! Mohon periksa dan berikan persetujuan agar pesanan dapat segera masuk ke antrean potong kain.';
      break;
    case 'WAITING_PURCHASING':
      stageTitle = 'Pengadaan Bahan Baku & Kain di Gudang';
      stageDescription = 'Desain telah disetujui! Tim Purchasing sedang menyiapkan bahan kain berkualitas dan aksesoris sesuai spesifikasi SPK.';
      break;
    case 'CUTTING':
      stageTitle = 'Proses Pemotongan Pola Kain (Cutting)';
      stageDescription = 'Bahan kain Anda sedang dihamparkan dan dipotong presisi di Meja Potong Workshop AL HIJAZ sesuai matriks ukuran.';
      break;
    case 'APPLICATION':
      stageTitle = isPercetakanOrder ? 'Proses Produksi Percetakan & Finishing' : 'Proses Sablon / Bordir Komputer';
      stageDescription = isPercetakanOrder
        ? 'Pesanan merchandise Anda sedang dicetak resolusi tinggi, difinishing (laminasi/potong presisi), dan dirakit rapi oleh tim percetakan kami.'
        : 'Komponen pola kain sedang masuk proses cetak sablon / bordir komputer presisi tinggi.';
      break;
    case 'SEWING':
      stageTitle = 'Proses Penjahitan (Assembly Sewing)';
      stageDescription = 'Pola kain yang telah disablon/dibordir kini sedang dirakit dan dijahit rapi oleh tim penjahit ahli kami.';
      break;
    case 'QC_PACKING':
      stageTitle = 'Finishing, Quality Control (QC) & Packing';
      stageDescription = 'Pakaian Anda telah selesai dijahit! Saat ini sedang dalam tahap pembersihan sisa benang, steam uap panas, QC jahitan, dan pengemasan rapi.';
      break;
    case 'WAITING_FINAL_PAYMENT':
      stageTitle = 'Pesanan Selesai Diproduksi (Siap Pelunasan)';
      stageDescription = isPercetakanOrder
        ? 'Seluruh pesanan merchandise Anda telah selesai diproduksi dan lolos QC! Pesanan siap diserahkan ke kargo/kurir setelah pelunasan.'
        : 'Seluruh pakaian telah selesai di-packing dan lolos QC! Pesanan siap diserahkan ke kargo/kurir setelah pelunasan.';
      break;
    case 'WAITING_SHIPPING':
      stageTitle = 'Paket Siap Dikirim / Diserahkan ke Ekspedisi';
      stageDescription = 'Paket pesanan Anda telah diberi label resi thermal resmi dan sedang menunggu penjemputan / diantar ke pihak kargo ekspedisi.';
      break;
    case 'COMPLETED':
      stageTitle = 'Pesanan Telah Selesai & Diterima!';
      stageDescription = isPercetakanOrder
        ? 'Pesanan merchandise Anda telah sukses diselesaikan. Terima kasih banyak telah mempercayakan produksi kepada AL HIJAZ GARMENT!'
        : 'Pesanan Anda telah sukses diselesaikan. Terima kasih banyak telah mempercayakan produksi seragam/pakaian kepada kami!';
      break;
    default:
      stageTitle = `Pembaruan Tahap: ${stage}`;
      stageDescription = 'Pesanan Anda sedang bergerak ke tahapan produksi berikutnya.';
      break;
  }

  // Khusus Tahap Permintaan ACC Desain Konsumen: Penekanan Wajib ACC sebelum proses produksi fisik dimulai
  if (
    stage === 'WAITING_APPROVAL' || 
    stage === 'ACC_SPK_NOTIFICATION' || 
    stage === 'MILESTONE_MOCKUP' || 
    stage === 'MOCKUP'
  ) {
    let salesSection = '';
    if (salesPic) {
      const waLinkWithText = `${salesPic.directWaUrl}?text=${encodeURIComponent(`Halo Kak ${salesPic.name}, saya ingin konfirmasi desain untuk SPK ${order.spkNumber} (${order.customerName})`)}`;
      salesSection = `Untuk informasi lebih lanjut harap hubungi marketing yang bersangkutan:\n` +
        `• *Marketing*       : ${salesPic.name}\n` +
        `• *WhatsApp*        : ${waLinkWithText}\n\n`;
    }

    return `*AL HIJAZ GARMENT PRODUCTION*\n` +
      `*PERSETUJUAN (ACC) DESAIN & SPK*\n` +
      `━━━━━━━━━━━━━━━━━━━━\n\n` +
      `${greeting} Kak *${order.customerName}* 👋,\n\n` +
      `Visual Mockup Desain & Lembar SPK resmi untuk pesanan Anda telah selesai dirancang oleh Tim Desainer AL HIJAZ GARMENT:\n\n` +
      `📦 *DATA PESANAN*\n` +
      `• *No. SPK*       : ${order.spkNumber}\n` +
      `• *Produk*        : ${product}\n` +
      `• *Kuantitas*     : ${totalQty} Pcs\n\n` +
      `⚠️ *PENTING - WAJIB DI-ACC SEBELUM PRODUKSI:*\n` +
      `Sesuai standar operasional (SOP) Workshop AL HIJAZ, proses produksi fisik (pengadaan bahan kain, pemotongan pola / cutting, dan cetak sablon/bordir) *BARU DAPAT DIMULAI* setelah Anda memeriksa dan menyetujui (ACC) lembar desain ini.\n\n` +
      `Hal ini sangat penting untuk memastikan hasil jadi pakaian 100% presisi sesuai spesifikasi yang disepakati.\n\n` +
      `👉 *MOHON SEGERA KLIK LINK DI BAWAH INI UNTUK ACC:*\n` +
      `${publicTrackingUrl}\n\n` +
      `_(Melalui tautan di atas, Anda dapat memeriksa visual mockup resolusi tinggi, mengunduh SPK format PDF A4, menekan tombol ACC Resmi, atau menuliskan catatan jika ada detail yang perlu direvisi)._\n\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      salesSection +
      `Salam hormat,\n` +
      `*AL HIJAZ GARMENT*`;
  }

  let text = `*AL HIJAZ GARMENT PRODUCTION*\n` +
    `*NOTIFIKASI STATUS PESANAN*\n` +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    `${greeting} Kak *${order.customerName}* 👋,\n` +
    `Terima kasih atas kepercayaan Anda. Berikut kami sampaikan laporan perkembangan produksi pesanan Anda di workshop kami:\n\n` +
    `📦 *DATA PESANAN*\n` +
    `• *No. SPK*       : ${order.spkNumber}\n` +
    `• *Produk*        : ${product}\n` +
    `• *Kuantitas*     : ${totalQty} Pcs\n\n` +
    `*STATUS TERBARU:*\n` +
    `📍 *${stageTitle}*\n` +
    `_${stageDescription}_\n`;

  if (notice && notice.trim()) {
    text += `\n📝 *Catatan Workshop:*\n"${notice.trim()}"\n`;
  }

  text += `\n━━━━━━━━━━━━━━━━━━━━\n` +
    `📸 *LIVE PRODUCTION TRACKING*\n` +
    `Anda dapat melihat dokumentasi foto pengerjaan langsung dari workshop melalui tautan berikut:\n` +
    `${publicTrackingUrl}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n\n`;

  if (salesPic) {
    const waLinkWithText = `${salesPic.directWaUrl}?text=${encodeURIComponent(`Halo Kak ${salesPic.name}, saya ingin tanya terkait pesanan SPK ${order.spkNumber} (${order.customerName})`)}`;
    text += `Untuk informasi lebih lanjut harap hubungi marketing yang bersangkutan:\n` +
      `• *Marketing*       : ${salesPic.name}\n` +
      `• *WhatsApp*        : ${waLinkWithText}\n\n`;
  } else {
    text += `Untuk informasi lebih lanjut harap hubungi marketing yang bersangkutan:\n` +
      `• *WhatsApp CS*     : https://wa.me/6282125633154\n\n`;
  }

  text += `Salam hormat,\n` +
    `*AL HIJAZ GARMENT*`;

  return text;
}

/**
 * Otomatis mengirim WhatsApp ke konsumen saat pesanan estafet dioper (Relay Trigger)
 */
export async function sendRelayWhatsAppNotification(order: {
  id: string;
  spkNumber: string;
  customerName: string;
  customerPhone?: string;
  productType?: string;
  totalQty?: number;
  quantity?: number;
  salesPerson?: string;
  salesPhone?: string;
  totalPrice?: number;
  totalAmount?: number;
  price?: number;
  dpAmount?: number;
  remainingAmount?: number;
  quotationNumber?: string;
  courier?: string;
  shippingCourier?: string;
  trackingNumber?: string;
  shippingTrackingNumber?: string;
  resiNumber?: string;
  mockupUrl?: string;
  items?: Array<{ mockupUrl?: string }>;
  progressPhotos?: Array<{ stage?: string; photoUrl?: string }>;
  productionPhotos?: Array<{ stage?: string; photoUrl?: string }>;
}, nextStage: string, notice?: string): Promise<WhatsAppSendResult | null> {
  const config = getWhatsappGatewayConfig();

  // Cek apakah fitur auto-send saat relay aktif di pengaturan
  if (config.autoSendOnRelay === false) {
    console.log(`[WA AutoSend] Dilewati: Fitur autoSendOnRelay dimatikan di pengaturan.`);
    return null;
  }

  // WA GATEWAY RESMI DIMULAI DARI TAHAP SELESAI DESAIN (WAITING_APPROVAL)!
  // Dilarang keras mengirim notifikasi WA Gateway otomatis pada tahapan awal Marketing (WAITING_DP)
  // maupun saat marketing mengoper pesanan ke antrean Studio Desain (WAITING_DESIGN).
  // Konsumen BARU menerima WA Gateway pertama kali saat Tim Desain selesai merancang mockup visual
  // dan mengirimkan draf persetujuan (ACC SPK & Desain) dengan tautan verifikasi nomor WhatsApp.
  const normalizedStage = (nextStage || '').toUpperCase().trim();
  if (
    normalizedStage === 'WAITING_DP' ||
    normalizedStage === 'WAITING_DESIGN' ||
    normalizedStage.includes('DP') ||
    normalizedStage.includes('DESIGN') ||
    normalizedStage === '1' ||
    normalizedStage === '2'
  ) {
    console.log(`[WA AutoSend] Dilewati untuk tahapan awal (${nextStage}): WA Gateway resmi dimulai saat Tim Desain selesai merancang & mengirim notif ACC.`);
    return null;
  }

  // Jika notifikasi ACC sudah dikirimkan langsung dari tombol aksi / modal desain, lewati untuk mencegah pesan ganda
  if (nextStage === 'WAITING_APPROVAL' && notice?.includes('ACC_ALREADY_SENT_DIRECTLY')) {
    console.log(`[WA AutoSend] Dilewati untuk WAITING_APPROVAL: Pesan ACC sudah dikirimkan secara langsung.`);
    return null;
  }

  if (!order.customerPhone) {
    console.warn(`[WA AutoSend] Gagal: SPK ${order.spkNumber || order.id} tidak memiliki nomor telepon konsumen.`);
    return null;
  }

  // Ekstrak Foto yang Relevan untuk Dikirim Bersama Notifikasi WA
  const allPhotos = order.progressPhotos || order.productionPhotos || [];
  let mediaUrlToAttach: string | undefined = undefined;

  if (nextStage === 'WAITING_FINAL_PAYMENT' || nextStage === 'PELUNASAN') {
    // Tahap Pelunasan: Kirim foto hasil jadi QC (Quality Control & Packaging)
    const qcPhoto = allPhotos.find((p) => p.stage === 'QC_PACKING' || p.stage === '7' || p.stage?.toLowerCase().includes('qc'));
    if (qcPhoto?.photoUrl) {
      mediaUrlToAttach = qcPhoto.photoUrl;
    }
  } else if (nextStage === 'WAITING_SHIPPING' || nextStage === 'COMPLETED' || nextStage === 'SHIPPED') {
    // Tahap Pengiriman: Kirim foto paket / resi pengiriman
    const shipPhoto = allPhotos.find((p) => p.stage === 'WAITING_SHIPPING' || p.stage === 'COMPLETED' || p.stage?.toLowerCase().includes('ship'));
    if (shipPhoto?.photoUrl) {
      mediaUrlToAttach = shipPhoto.photoUrl;
    }
  }

  // Fallback ke Foto Mockup Desain jika foto bukti belum tersedia
  if (!mediaUrlToAttach) {
    mediaUrlToAttach = order.mockupUrl || order.items?.[0]?.mockupUrl || (order as any).mockupDesign;
    if (!mediaUrlToAttach) {
      const designPhoto = allPhotos.find((p) => p.stage === 'WAITING_DESIGN');
      if (designPhoto?.photoUrl) {
        mediaUrlToAttach = designPhoto.photoUrl;
      }
    }
  }

  let absoluteMediaUrl: string | undefined = undefined;
  if (mediaUrlToAttach && typeof mediaUrlToAttach === 'string') {
    if (mediaUrlToAttach.startsWith('http')) {
      absoluteMediaUrl = mediaUrlToAttach;
    } else if (mediaUrlToAttach.startsWith('/')) {
      absoluteMediaUrl = `https://www.alhijaz-management-system.com${mediaUrlToAttach}`;
    }
  }

  const message = createStageNotificationMessage(order, nextStage, notice);

  return await sendWhatsAppMessage({
    target: order.customerPhone,
    message,
    orderId: order.id,
    stageNotice: notice,
    customerName: order.customerName,
    mediaUrl: absoluteMediaUrl,
  });
}

/**
 * Mengambil daftar riwayat pesan WhatsApp yang telah dikirim
 */
export function getDeliveryLogs(): WhatsAppSendResult[] {
  return deliveryLogs.slice(0, 50);
}
