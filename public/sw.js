const CACHE_NAME = 'akhuwat-web-v3';
const SHELL = [
  '/',
  '/index.html',
  '/manifest.json',
  '/logo.png',
  '/logo1.png',
  '/logo.jpg',
  '/google.png',
];

const STATIC_EXT = /\.(?:js|css|png|jpg|jpeg|svg|webp|woff2?|ico)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL))
      .catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first for immutable hashed bundles & static assets/images
  if (url.pathname.startsWith('/assets/') || STATIC_EXT.test(url.pathname)) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request)
          .then((res) => {
            if (res && res.status === 200) {
              const clone = res.clone();
              caches
                .open(CACHE_NAME)
                .then((c) => c.put(event.request, clone))
                .catch(() => {});
            }
            return res;
          })
          .catch(() => cached || Response.error());
      })
    );
    return;
  }

  // Network-first for HTML / navigation so new deployments appear immediately
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches
            .open(CACHE_NAME)
            .then((c) => c.put(event.request, clone))
            .catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((r) => r || caches.match('/index.html')))
  );
});

// Real W3C Web Push handler — wakes the browser/PWA even when completely closed!
self.addEventListener('push', (event) => {
  let title = 'Akhuwat Update';
  let body = 'You have a new update from Akhuwat.';
  let url = '/notifications';
  let tag = 'akhuwat-push';

  if (event.data) {
    try {
      const payload = event.data.json();
      if (payload && typeof payload === 'object') {
        if (payload.title) title = String(payload.title);
        if (payload.body) body = String(payload.body);
        else if (payload.message) body = String(payload.message);
        if (payload.url) url = String(payload.url);
        if (payload.tag) tag = String(payload.tag);
        else if (payload.id) tag = `akhuwat-${payload.id}`;
      }
    } catch {
      const txt = event.data.text();
      if (txt) body = txt;
    }
  }

  const options = {
    body,
    icon: '/logo.png',
    badge: '/logo.png',
    tag,
    renotify: true,
    vibrate: [200, 100, 200],
    requireInteraction: false,
    data: { url },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/notifications';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          client.focus();
          if ('navigate' in client) {
            client.navigate(targetUrl).catch(() => {});
          }
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
