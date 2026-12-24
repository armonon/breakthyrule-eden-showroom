// A reader's collection on more than one device (site/reading-sync.mjs). No accounts: the reader's own code makes both
// the address of their record and the key it is encrypted with, in the browser. What is kept here is a random-looking
// address and a block of encrypted text; neither says who the reader is or what they read.
//   GET /api/reading?at=<64 hex>          { data, etag }  or 404
//   PUT /api/reading?at=<64 hex>          { data, etag }  etag of the copy it replaces, null for the first: 409 if it moved
//   DELETE /api/reading?at=<64 hex>
import { createHash } from 'node:crypto';
export const MAX_DATA = 700_000;
const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (status, value) => new Response(JSON.stringify(value), { status, headers });
export function createReadingSync({ store, now = Date.now, limits = { GET: 240, PUT: 120, DELETE: 20 } }) {
  async function allowed(method, ip) {
    if (!ip) return true;
    const hour = Math.floor(now() / 36e5), key = 'rate/' + method + '/' + createHash('sha256').update('btr-reading|' + hour + '|' + ip).digest('hex').slice(0, 24);
    let fine = true;
    await store.update(key, current => { const n = current?.hour === hour ? current.n : 0; if (n >= limits[method]) { fine = false; return undefined; } return { hour, n: n + 1 }; });
    return fine;
  }
  return async function handle(request, ip = '') {
    const { method } = request, at = new URL(request.url).searchParams.get('at') || '';
    if (!Object.hasOwn(limits, method)) return json(405, { error: 'Method not allowed' });
    if (!/^[a-f0-9]{64}$/.test(at)) return json(400, { error: 'Unknown record' });
    if (method !== 'GET') { const origin = request.headers.get('origin'); let from = ''; try { from = origin && new URL(origin).host; } catch {} if (origin && from !== new URL(request.url).host) return json(403, { error: 'Not from this site' }); }
    if (!await allowed(method, ip)) return json(429, { error: 'Too many requests. Try again in an hour.' });
    const key = 'reader/' + at;
    if (method === 'GET') { const found = await store.get(key); return found ? json(200, { data: found.value.data, etag: found.etag }) : json(404, { error: 'Nothing is kept under this code.' }); }
    if (method === 'DELETE') { await store.delete(key); return json(200, { ok: true }); }
    if (Number(request.headers.get('content-length') || 0) > MAX_DATA + 2000) return json(413, { error: 'This collection is too large to sync.' });
    const raw = await request.text();
    if (raw.length > MAX_DATA + 2000) return json(413, { error: 'This collection is too large to sync.' });
    let body; try { body = JSON.parse(raw); } catch { return json(400, { error: 'Not understood' }); }
    if (typeof body?.data !== 'string' || !/^[A-Za-z0-9+/=]{24,}$/.test(body.data) || body.data.length > MAX_DATA || (body.etag != null && typeof body.etag !== 'string')) return json(400, { error: 'Not understood' });
    const ok = await store.set(key, { data: body.data, at: now() }, body.etag ? { ifMatch: body.etag } : { ifNew: true });
    if (!ok) return json(409, { error: 'Another device saved first.' });
    return json(200, { ok: true, etag: (await store.get(key))?.etag || null });
  };
}
