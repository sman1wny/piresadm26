// Service worker SIAGU: cukup agar aplikasi bisa dipasang & halaman utama cepat dibuka.
// Data (Apps Script) TIDAK pernah di-cache di sini: hanya permintaan satu-alamat (same-origin).
const VERSI = 'siagu-v4';
const INTI = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSI).then(c => c.addAll(INTI)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSI).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;   // API Apps Script & lainnya: langsung ke jaringan
  if (r.headers.has('range') || u.pathname.endsWith('.mp4')) return; // video latar: jangan di-cache
  // Jaringan dulu (selalu versi terbaru), cache hanya jika offline.
  e.respondWith(
    fetch(r).then(res => {
      if (res && res.ok) { const salinan = res.clone(); caches.open(VERSI).then(c => c.put(r, salinan)); }
      return res;
    }).catch(() => caches.match(r).then(h => h || (r.mode === 'navigate' ? caches.match('index.html') : Response.error())))
  );
});
