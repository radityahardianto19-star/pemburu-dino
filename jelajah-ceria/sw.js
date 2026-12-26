// Cache: halaman & kode selalu coba versi terbaru dulu; aset 3D & foto panorama disimpan agar cepat & bisa offline.
const V = 'jdc-v3';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = r.url;
  if (r.method !== 'GET' || u.indexOf('script.google') >= 0) return;
  const heavy = /\/(assets|vendor)\//.test(u) || u.indexOf('upload.wikimedia.org') >= 0;
  if (heavy) {
    e.respondWith(caches.open(V).then(c => c.match(r).then(hit => hit || fetch(r).then(n => { if (n.ok || n.type === 'opaque') c.put(r, n.clone()); return n; }))));
    return;
  }
  e.respondWith(fetch(r).then(n => { if (n.ok) { const cp = n.clone(); caches.open(V).then(c => c.put(r, cp)); } return n; }).catch(() => caches.match(r).then(h => h || caches.match('./index.html'))));
});
