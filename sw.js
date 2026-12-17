// Rawdah (روضتنا) service worker: lets the app open offline after the first visit.
// Change VERSION whenever you upload new files, so phones pick up the update.
const VERSION = 'rawdah-v1';
const FILES = [
  './', './index.html', './index-en.html', './privacy.html',
  './manifest.webmanifest', './manifest-en.webmanifest',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => Promise.all(FILES.map(f => c.add(f).catch(() => null))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    // Pages: try the network first so updates show, fall back to the saved copy offline.
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(VERSION).then(c => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
    return;
  }
  // Icons and manifests: use the saved copy, fetch if missing.
  e.respondWith(caches.match(req).then(r => r || fetch(req)));
});
