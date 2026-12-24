// RosterIQ service worker. Keeps the app available offline.
// Build 28. The roster, rotations and saved rosters live in the browser's own storage, not in this cache, so an update never touches them.
const CACHE = 'rosteriq-v28';
// The page itself must be cached for offline use. Icons and the manifest are nice to have: a missing one (for example an icon uploaded
// under another file name) is skipped instead of making the whole install fail, which is what stopped offline use in Build 26.
const CORE = ['./', './index.html'];
const EXTRA = ['./manifest.webmanifest', './icon-32.png', './icon-180.png', './icon-192.png', './icon-512.png', './icon-192.webp', './icon-512.webp'];
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' }))));
    await Promise.allSettled(EXTRA.map((u) => c.add(new Request(u, { cache: 'reload' }))));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k.startsWith('rosteriq-')) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith((async () => {
    try {
      const net = await fetch(r);
      if (net && net.ok) { const copy = net.clone(); caches.open(CACHE).then((c) => c.put(r, copy)).catch(() => {}); }
      return net;
    } catch (err) {
      const hit = await caches.match(r, { ignoreSearch: true });
      if (hit) return hit;
      if (r.mode === 'navigate') { const page = await caches.match('./index.html'); if (page) return page; }
      return new Response('Offline, and this file was not saved for offline use.', { status: 503, headers: { 'Content-Type': 'text/plain' } });
    }
  })());
});
