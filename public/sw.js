// Service Worker AL HIJAZ ERP PWA - High Reliability & Auto Update
const CACHE_NAME = 'alhijaz-erp-cache-v9.4';

// Assets to pre-cache for offline capability (DO NOT cache root HTML to avoid stale UI)
const STATIC_ASSETS = [
  '/manifest.json?v=9.2',
  '/manifest.json',
  '/icon-192.png?v=9.2',
  '/icon-192-maskable.png?v=9.2',
  '/icon-512.png?v=9.2',
  '/icon-512-maskable.png?v=9.2',
  '/apple-touch-icon.png?v=9.2',
  '/apple-touch-icon-152x152.png?v=9.2',
  '/apple-touch-icon-120x120.png?v=9.2',
  '/apple-touch-icon-152x152.png',
  '/apple-touch-icon-120x120.png',
  '/icon-192.png',
  '/icon-512.png',
  '/badge.png',
  '/badge-96.png',
  '/apple-touch-icon.png',
  '/favicon.png',
  '/armey-logo.png'
];

self.addEventListener('message', (event) => {
  if (event.data && (event.data.type === 'SKIP_WAITING' || event.data === 'skipWaiting')) {
    self.skipWaiting();
  }
});

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('Pre-caching partial failure, continuing:', err);
      });
    })
  );
});

self.addEventListener('activate', (event) => {
  // Hapus seluruh cache versi lama seketika agar icon & manifest baru langsung aktif
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => {
          console.log('Purging old PWA cache for new logo:', key);
          return caches.delete(key);
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  // 1. NEVER cache non-GET, dynamic API requests, Next.js dev chunks, or socket
  if (
    event.request.method !== 'GET' ||
    event.request.url.includes('/api/') ||
    event.request.url.includes('/_next/') ||
    event.request.url.includes('/socket') ||
    event.request.url.includes('chrome-extension')
  ) {
    return;
  }

  // 2. HTML navigation: Always fetch directly from network to ensure latest UI
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .catch(() => caches.match(event.request) || caches.match('/'))
    );
    return;
  }

  // 3. Static assets (images, icons): Stale-while-revalidate
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request)
        .then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
            const clone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return networkResponse;
        })
        .catch(() => cachedResponse);

      return cachedResponse || fetchPromise;
    })
  );
});

// =========================================================================
// BACKGROUND WEB PUSH NOTIFICATION ENGINE (Bekerja saat aplikasi ditutup)
// =========================================================================
self.addEventListener('push', (event) => {
  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data = {
        title: 'Al Hijaz System',
        body: event.data.text() || 'Pemberitahuan workshop terbaru',
      };
    }
  }

  const title = data.title || 'Al Hijaz System';
  const options = {
    body: data.body || data.message || 'Pemberitahuan workshop terbaru',
    icon: data.icon || '/icon-192.png',
    badge: data.badge || '/badge.png',
    vibrate: [250, 100, 250, 100, 350],
    tag: data.tag || `alhijaz-push-${Date.now()}`,
    renotify: true,
    requireInteraction: false,
    silent: false,
    dir: 'auto',
    timestamp: data.timestamp || Date.now(),
    data: {
      url: data.url || '/',
      type: data.type || 'general',
      orderId: data.orderId,
      timestamp: Date.now(),
    },
    actions: [
      { action: 'open', title: 'Buka Sekarang 🚀' },
    ],
  };

  event.waitUntil(
    self.registration.showNotification(title, options).catch((err) => {
      console.warn('Fallback showNotification:', err);
      return self.registration.showNotification(title, {
        body: options.body,
        icon: '/icon-192.png',
        tag: options.tag,
      });
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl = (event.notification.data && event.notification.data.url) ? event.notification.data.url : '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // 1. Jika ada tab/window ARMEY yang terbuka, fokuskan dan arahkan
      for (let client of windowClients) {
        if ('focus' in client) {
          if (client.url && client.url.includes(self.registration.scope)) {
            if ('navigate' in client && client.url !== targetUrl) {
              try { client.navigate(targetUrl); } catch (e) {}
            }
            return client.focus();
          }
        }
      }
      // 2. Jika seluruh window aplikasi ditutup total, buka window baru
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

