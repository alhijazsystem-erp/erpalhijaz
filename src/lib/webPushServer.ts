import webpush from 'web-push';
import fs from 'fs';
import path from 'path';

export const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_KEY || 'BGQHwO6xmPwU1ZpFbJUNtJpIe4FP7Vqhj9NRHydi7PCmfgMbiqfr6MGESsxJsIp_pPsMpBXaJIp_Ad4dOdQDhKk';
export const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || 'Slkmj1xASSUaaQV1dDyJ9SfPTKAoR3pQHKSwkSY8UE0';
export const VAPID_SUBJECT = 'mailto:admin@www.alhijaz-management-system.com';

try {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
} catch (e) {
  console.warn('[WebPush] Inisialisasi VAPID details warning:', e);
}

const DATA_DIR = path.join(process.cwd(), '.data');
const SUBS_FILE = path.join(DATA_DIR, 'push_subscriptions.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export interface StoredSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userAgent?: string;
  role?: string;
  userName?: string;
  updatedAt: number;
}

export function getPushSubscriptions(): StoredSubscription[] {
  try {
    ensureDataDir();
    if (!fs.existsSync(SUBS_FILE)) return [];
    const content = fs.readFileSync(SUBS_FILE, 'utf-8');
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.warn('[WebPush] Gagal membaca push_subscriptions.json:', err);
    return [];
  }
}

export function savePushSubscription(sub: any, meta?: { userAgent?: string; role?: string; userName?: string }): void {
  try {
    if (!sub || !sub.endpoint || !sub.keys) return;
    ensureDataDir();
    const existing = getPushSubscriptions();
    const filtered = existing.filter((s) => s.endpoint !== sub.endpoint);
    
    filtered.push({
      endpoint: sub.endpoint,
      keys: sub.keys,
      userAgent: meta?.userAgent || '',
      role: meta?.role || 'user',
      userName: meta?.userName || 'Staf AL HIJAZ',
      updatedAt: Date.now(),
    });

    fs.writeFileSync(SUBS_FILE, JSON.stringify(filtered, null, 2), 'utf-8');
    console.log(`[WebPush] Subscription baru tersimpan (Total aktif: ${filtered.length})`);
  } catch (err) {
    console.warn('[WebPush] Gagal menyimpan push subscription:', err);
  }
}

export function removePushSubscription(endpoint: string): void {
  try {
    ensureDataDir();
    const existing = getPushSubscriptions();
    const filtered = existing.filter((s) => s.endpoint !== endpoint);
    fs.writeFileSync(SUBS_FILE, JSON.stringify(filtered, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[WebPush] Gagal menghapus push subscription:', err);
  }
}

export interface PushNotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  url?: string;
  tag?: string;
  type?: 'order' | 'chat' | 'relay' | 'general';
  orderId?: string;
}

/**
 * Mengirim Web Push Notification ke seluruh perangkat HP/PC yang terdaftar
 * Bekerja bahkan saat browser / aplikasi HP ditutup total
 */
export async function sendPushNotificationToAll(payload: PushNotificationPayload): Promise<{ sent: number; failed: number }> {
  const subscriptions = getPushSubscriptions();
  if (subscriptions.length === 0) {
    return { sent: 0, failed: 0 };
  }

  const stringifiedPayload = JSON.stringify({
    title: payload.title,
    body: payload.body,
    icon: payload.icon || '/icon-192.png',
    badge: payload.badge || '/badge.png',
    url: payload.url || '/',
    tag: payload.tag || `armey-push-${Date.now()}`,
    type: payload.type || 'general',
    orderId: payload.orderId,
    timestamp: Date.now(),
  });

  let sent = 0;
  let failed = 0;
  const expiredEndpoints: string[] = [];

  const promises = subscriptions.map(async (sub) => {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: sub.keys,
        },
        stringifiedPayload,
        {
          TTL: 86400, // Simpan 24 jam di queue Google FCM jika HP offline
          urgency: 'high',
        }
      );
      sent++;
    } catch (err: any) {
      failed++;
      // Kode 404 / 410 = user telah uninstall / revoke izin notifikasi
      if (err.statusCode === 404 || err.statusCode === 410) {
        expiredEndpoints.push(sub.endpoint);
      } else {
        console.warn(`[WebPush] Pengiriman ke endpoint gagal (${err.statusCode || err.message})`);
      }
    }
  });

  await Promise.allSettled(promises);

  // Bersihkan subscription yang sudah kadaluwarsa dari HP
  if (expiredEndpoints.length > 0) {
    expiredEndpoints.forEach((ep) => removePushSubscription(ep));
  }

  console.log(`[WebPush] Broadcast push selesai: ${sent} terkirim, ${failed} gagal.`);
  return { sent, failed };
}
