// Saves the whole app on first visit so it works when the internet does not.
const CACHE = 'one-clear-room-v1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'src/style.css', 'src/app.js', 'src/model.js', 'src/builds.js', 'src/i18n.js', 'src/draw.js', 'assets/bricolage.woff2', 'assets/atkinson.woff2', 'assets/icon.svg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Newest version when online, saved copy when not.
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r ?? caches.match('index.html'))));
});
