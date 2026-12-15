// src/lib/webPushClient.ts
// Helper client untuk mendaftarkan Web Push Notification & Service Worker di HP

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function registerServiceWorkerAndPush(): Promise<{ success: boolean; message: string }> {
  if (typeof window === 'undefined') {
    return { success: false, message: 'Window undefined' };
  }

  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return { success: false, message: 'Browser HP tidak mendukung Web Push Notification' };
  }

  try {
    // 1. Registrasi Service Worker di root scope
    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;

    // 2. Minta izin notifikasi browser
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return { success: false, message: 'Izin notifikasi ditolak oleh pengguna' };
    }

    // 3. Ambil VAPID Public Key dari server
    const keyRes = await fetch('/api/push/public-key');
    const keyData = await keyRes.json();
    if (!keyData.success || !keyData.publicKey) {
      return { success: false, message: 'Gagal mengambil VAPID Public Key dari server' };
    }

    const applicationServerKey = urlBase64ToUint8Array(keyData.publicKey);

    // 4. Daftarkan / perbarui subscription di pushManager
    let subscription = await registration.pushManager.getSubscription();
    
    // Periksa apakah subscription lama masih valid dengan VAPID key saat ini
    if (subscription) {
      try {
        const rawKey = subscription.options?.applicationServerKey;
        if (rawKey) {
          const currentKeyArray = new Uint8Array(rawKey);
          let match = currentKeyArray.length === applicationServerKey.length;
          if (match) {
            for (let i = 0; i < currentKeyArray.length; i++) {
              if (currentKeyArray[i] !== applicationServerKey[i]) {
                match = false;
                break;
              }
            }
          }
          if (!match) {
            console.log('[WebPushClient] VAPID Key diperbarui, memperbarui push subscription...');
            await subscription.unsubscribe();
            subscription = null;
          }
        }
      } catch (keyErr) {
        console.warn('[WebPushClient] Gagal memverifikasi key lama:', keyErr);
      }
    }

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey as any,
      });
    }

    // 5. Simpan subscription ke database server AL HIJAZ
    let role = 'user';
    let userName = 'Staf AL HIJAZ';
    try {
      const storedRole = localStorage.getItem('armey_user_role') || sessionStorage.getItem('armey_user_role');
      if (storedRole) role = storedRole;
      const storedUserName = localStorage.getItem('armey_current_user_name') || sessionStorage.getItem('armey_current_user_name');
      if (storedUserName) {
        userName = storedUserName;
      } else {
        const storedUser = localStorage.getItem('armey_current_user');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          if (parsed?.fullName) userName = parsed.fullName;
        }
      }
    } catch {}

    const subJson = typeof subscription.toJSON === 'function' ? subscription.toJSON() : subscription;

    const subRes = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: subJson,
        role,
        userName,
        userAgent: navigator.userAgent,
      }),
    });

    const subData = await subRes.json();
    return {
      success: subData.success,
      message: subData.message || 'Berhasil mengaktifkan notifikasi background HP!',
    };
  } catch (err: any) {
    console.error('[WebPushClient] Error saat mendaftarkan push:', err);
    return {
      success: false,
      message: err.message || 'Gagal mengaktifkan notifikasi background',
    };
  }
}

/**
 * Trigger tes pengiriman notifikasi dari server ke perangkat HP saat ini
 */
export async function triggerTestServerPush(type: 'order' | 'relay' | 'chat' = 'relay'): Promise<{ success: boolean; message: string }> {
  try {
    const res = await fetch('/api/push/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type }),
    });
    return await res.json();
  } catch (err: any) {
    return { success: false, message: err.message || 'Gagal menghubungi server tes notifikasi' };
  }
}
