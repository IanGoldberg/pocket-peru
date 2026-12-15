/* Pocket Peru service worker: keeps the app working offline. */
const VERSION = 'pocket-peru-v3';
const CORE = ['./', 'index.html', 'manifest.json', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'fonts/alfa-slab-one.woff2', 'fonts/atkinson-400.woff2', 'fonts/atkinson-700.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Weather and exchange rates: the app caches these itself.
  if (/open-meteo\.com|er-api\.com/.test(url.hostname)) return;
  // The app page: use the network when it can (so updates arrive), the saved copy when offline.
  if (req.mode === 'navigate' || (url.origin === location.origin && /index\.html$|\/$/.test(url.pathname))) {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put('index.html', copy)); return res; })
      .catch(() => caches.match('index.html')));
    return;
  }
  // Everything else (fonts, icons): saved copy first, then network.
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => hit)));
});
