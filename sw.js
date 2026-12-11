// Cache cangkang aplikasi. Jaringan dulu, supaya versi baru langsung terpakai. Data API tidak pernah disimpan.
const NAMA = 'skyasic-v4';
const CANGKANG = ['./', 'index.html', 'css/app.css', 'assets/logo.png', 'js/app.js', 'js/qr.js', 'js/vendor/qrcode.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(NAMA).then((c) => c.addAll(CANGKANG)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== NAMA).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r).then((res) => { const salin = res.clone(); caches.open(NAMA).then((c) => c.put(r, salin)); return res; }).catch(() => caches.match(r)));
});
