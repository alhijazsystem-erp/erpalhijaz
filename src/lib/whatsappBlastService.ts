import fs from 'fs';
import path from 'path';
import { getOrders } from './dbClient';
import { MockOrder } from './mockData';
import { sendWhatsAppMessage, normalizePhoneNumber, getTimeGreeting, WhatsAppSendResult } from './whatsappGateway';
import { CS_CONTACTS } from './whatsapp';

export interface BlastCustomerContact {
  id: string;
  name: string;
  phone: string;
  displayPhone: string;
  organization?: string;
  totalOrders: number;
  latestOrderNumber?: string;
  latestOrderDate?: string;
  latestProduct?: string;
  totalSpend: number;
  segment: 'VIP' | 'REPEAT' | 'NEW' | 'MANUAL';
}

export interface BlastCampaignConfig {
  campaignName: string;
  messageTemplate: string;
  senderNumber: 'admin1' | 'admin2' | 'auto_rotate';
  delayMinSeconds: number; // e.g. 15
  delayMaxSeconds: number; // e.g. 35
  batchCooldownEvery: number; // e.g. every 15 messages
  batchCooldownMinutes: number; // e.g. 3 minutes pause
  includeOptOut: boolean;
  optOutText?: string;
  scheduledTime?: string;
}

export interface BlastDeliveryItem {
  id: string;
  targetPhone: string;
  customerName: string;
  organization?: string;
  messageText: string;
  senderUsed: string;
  status: 'PENDING' | 'SENT' | 'FAILED' | 'SKIPPED';
  sentAt?: string;
  errorDetail?: string;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const BLAST_HISTORY_FILE = path.join(DATA_DIR, 'armey_wa_blast_history.json');

/**
 * Parsing Spintax format: {Halo|Selamat Siang|Salam hangat}
 */
export function parseSpintax(text: string): string {
  if (!text) return '';
  const spintaxRegex = /\{([^{}]+)\}/g;
  return text.replace(spintaxRegex, (match, choicesStr) => {
    const choices = choicesStr.split('|').map((s: string) => s.trim()).filter(Boolean);
    if (choices.length === 0) return '';
    const randomIndex = Math.floor(Math.random() * choices.length);
    return choices[randomIndex];
  });
}

/**
 * Sisipkan variabel personalisasi dinamis
 */
export function personalizeMessage(
  template: string,
  contact: {
    name: string;
    organization?: string;
    latestProduct?: string;
    latestOrderNumber?: string;
  }
): string {
  let result = template;
  const timeGreeting = getTimeGreeting();

  // Nama depan & nama lengkap
  const fullName = (contact.name || 'Pelanggan Setia').trim();
  const firstName = fullName.split(' ')[0] || fullName;
  const org = contact.organization || 'Instansi / Komunitas';
  const prod = contact.latestProduct || 'Pakaian Custom';
  const spk = contact.latestOrderNumber || '-';

  result = result.replace(/\{sapaan\}/gi, timeGreeting);
  result = result.replace(/\{nama\}/gi, firstName);
  result = result.replace(/\{nama_lengkap\}/gi, fullName);
  result = result.replace(/\{instansi\}/gi, org);
  result = result.replace(/\{organisasi\}/gi, org);
  result = result.replace(/\{produk\}/gi, prod);
  result = result.replace(/\{no_spk\}/gi, spk);
  result = result.replace(/\{spk\}/gi, spk);

  // Jalankan spintax setelah substitusi variabel
  return parseSpintax(result);
}

/**
 * Mengambil daftar kontak pelanggan riil dari database pesanan AL HIJAZ ERP
 * Terdeduplikasi dan tersegmentasi otomatis
 */
export function getBlastEligibleCustomers(): BlastCustomerContact[] {
  try {
    const orders: MockOrder[] = getOrders();
    const contactMap = new Map<string, BlastCustomerContact>();

    orders.forEach((order: MockOrder) => {
      const rawPhone = order.customerPhone || '';
      if (!rawPhone || rawPhone.length < 8) return;

      const normPhone = normalizePhoneNumber(rawPhone);
      // Validasi nomor Indonesia yang masuk akal
      if (!normPhone.startsWith('628') || normPhone.length < 10) return;

      const orderDate = order.createdAt ? new Date(order.createdAt).toISOString() : '';
      const orderPrice = Number(order.totalPrice) || 0;
      const orderProd = order.productType || 'Custom Garmen';
      const orderOrg = order.notes?.split('\n')[0] || '';

      if (contactMap.has(normPhone)) {
        const existing = contactMap.get(normPhone)!;
        existing.totalOrders += 1;
        existing.totalSpend += orderPrice;
        if (orderDate && (!existing.latestOrderDate || orderDate > existing.latestOrderDate)) {
          existing.latestOrderDate = orderDate;
          existing.latestOrderNumber = order.spkNumber || order.id;
          existing.latestProduct = orderProd;
        }
        if (!existing.organization && orderOrg) {
          existing.organization = orderOrg;
        }
      } else {
        contactMap.set(normPhone, {
          id: `cnt-${normPhone}`,
          name: order.customerName || 'Pelanggan',
          phone: normPhone,
          displayPhone: `08${normPhone.slice(3)}`,
          organization: orderOrg || undefined,
          totalOrders: 1,
          latestOrderNumber: order.spkNumber || order.id,
          latestOrderDate: orderDate,
          latestProduct: orderProd,
          totalSpend: orderPrice,
          segment: 'NEW',
        });
      }
    });

    // Klasifikasi Segmentasi (VIP, REPEAT, NEW)
    const contacts = Array.from(contactMap.values()).map((c) => {
      if (c.totalOrders >= 3 || c.totalSpend >= 5000000) {
        c.segment = 'VIP';
      } else if (c.totalOrders >= 2) {
        c.segment = 'REPEAT';
      } else {
        c.segment = 'NEW';
      }
      return c;
    });

    // Urutkan dari pesanan terbaru
    return contacts.sort((a, b) => {
      const dateA = a.latestOrderDate ? new Date(a.latestOrderDate).getTime() : 0;
      const dateB = b.latestOrderDate ? new Date(b.latestOrderDate).getTime() : 0;
      return dateB - dateA;
    });
  } catch (err) {
    console.error('[BlastService] Error reading contacts:', err);
    return [];
  }
}

/**
 * Eksekusi pengiriman satu pesan WhatsApp dengan perlindungan anti-banned
 */
export async function sendSingleBlastMessage(payload: {
  targetPhone: string;
  customerName: string;
  messageText: string;
  senderChoice: 'admin1' | 'admin2' | 'auto_rotate';
  indexInQueue?: number;
  mediaUrl?: string;
}): Promise<WhatsAppSendResult & { senderUsed: string }> {
  // Tentukan nomor pengirim (Admin 1 vs Admin 2)
  let senderUsed = 'Admin 1 (0831-7310-3143)';
  if (payload.senderChoice === 'admin2') {
    senderUsed = 'Admin 2 (0821-2563-3154)';
  } else if (payload.senderChoice === 'auto_rotate') {
    const idx = payload.indexInQueue || 0;
    senderUsed = idx % 2 === 0 ? 'Admin 1 (0831-7310-3143)' : 'Admin 2 (0821-2563-3154)';
  }

  const res = await sendWhatsAppMessage({
    target: payload.targetPhone,
    message: payload.messageText,
    customerName: payload.customerName,
    mediaUrl: payload.mediaUrl,
  });

  return {
    ...res,
    senderUsed,
  };
}

/**
 * Simpan log kampanye blast ke file
 */
export function recordBlastCampaignHistory(campaign: {
  id: string;
  name: string;
  timestamp: number;
  totalRecipients: number;
  successCount: number;
  failedCount: number;
  senderOption: string;
  sampleMessage: string;
}) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    let list: any[] = [];
    if (fs.existsSync(BLAST_HISTORY_FILE)) {
      const raw = fs.readFileSync(BLAST_HISTORY_FILE, 'utf-8');
      list = JSON.parse(raw);
      if (!Array.isArray(list)) list = [];
    }
    list.unshift(campaign);
    fs.writeFileSync(BLAST_HISTORY_FILE, JSON.stringify(list.slice(0, 50), null, 2), 'utf-8');
  } catch (e) {
    console.warn('[BlastService] Gagal simpan histori blast:', e);
  }
}

/**
 * Ambil riwayat kampanye blast sebelumnya
 */
export function getBlastCampaignHistory(): any[] {
  try {
    if (fs.existsSync(BLAST_HISTORY_FILE)) {
      const raw = fs.readFileSync(BLAST_HISTORY_FILE, 'utf-8');
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    }
    return [];
  } catch {
    return [];
  }
}
