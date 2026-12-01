// Offline-Cache: Seiten-Shell zuerst aus dem Netz, alles andere (Bundle, Bilder, Hörbuch) cache-first.
const CACHE = 'audio-bibel-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.headers.has('range')) {
    // Audio-Teilanfragen aus dem Cache bedienen, sonst ans Netz.
    e.respondWith(caches.match(req.url).then((hit) => hit ? sliced(hit, req.headers.get('range')) : fetch(req)));
    e.waitUntil(caches.open(CACHE).then(async (c) => { if (!(await c.match(req.url))) { const r = await fetch(req.url); if (r.ok) await c.put(req.url, r); } }).catch(() => {}));
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { caches.open(CACHE).then((c) => c.put(req, r.clone())); return r; }).catch(() => caches.match(req).then((m) => m || caches.match(self.registration.scope))));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; })));
});

async function sliced(res, range) {
  const buf = await res.arrayBuffer();
  const [, s, en] = /bytes=(\d+)-(\d*)/.exec(range) || [];
  const start = Number(s || 0);
  const end = en ? Number(en) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: { 'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' },
  });
}
