// Service worker SIAGU: cukup agar aplikasi bisa dipasang & halaman utama cepat dibuka.
// Data (Apps Script) TIDAK pernah di-cache di sini: hanya permintaan satu-alamat (same-origin).
const VERSI = 'siagu-v5';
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

// ===== Notifikasi push (Firebase Cloud Messaging) =====
// Server mengirim pesan "data-only" {judul, isi, url, tag}; tampilannya diatur di sini.
self.addEventListener('push', e => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (_) { p = { data: { judul: 'Siagu', isi: e.data ? e.data.text() : '' } }; }
  const d = p.data || {};
  const n = p.notification || {};
  const judul = d.judul || n.title || 'Siagu';
  e.waitUntil(self.registration.showNotification(judul, {
    body: d.isi || n.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: d.tag || 'siagu',
    renotify: true,
    data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const tujuan = new URL((e.notification.data && e.notification.data.url) || './', self.location.href).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(daftar => {
    for (const c of daftar) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow(tujuan);
  }));
});
