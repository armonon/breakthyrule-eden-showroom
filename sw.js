// Returning visitors to the game pages. A file whose URL carries a content hash (?v= and 16 hex digits, written on
// every ship by tools/expedition/build-revision.mjs and tools/refresh-css-versions.mjs) can never change, so it is served
// from this cache without asking the server again. Every other request goes to the network untouched.
// Registered only on breakthyrule.com by showroom.html and expedition.html (scopes /showroom and /expedition).
// Off for one browser: open the page with ?nosw. Off for everyone: replace this file with one that unregisters itself.
const CACHE = 'btr-hashed-v1';
const HASHED = /[?&]v=[0-9a-f]{16}(?:&|$)/;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith('btr-') && key !== CACHE) await caches.delete(key);
  await self.clients.claim();
})()));

// Older copies of the same file (another hash) go when a new one is stored.
async function store(cache, request, response) {
  await cache.put(request, response);
  const url = new URL(request.url);
  for (const old of await cache.keys()) {
    const o = new URL(old.url);
    if (o.pathname === url.pathname && o.search !== url.search) await cache.delete(old);
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !HASHED.test(url.search)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(request, { ignoreVary: true });
    if (hit) return hit;
    const response = await fetch(request);
    if (response.ok && response.type === 'basic') event.waitUntil(store(cache, request, response.clone()).catch(() => {}));
    return response;
  })().catch(() => fetch(request)));
});
