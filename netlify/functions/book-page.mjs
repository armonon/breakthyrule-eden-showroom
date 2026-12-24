// One scanned page of an open Internet Archive book, for the page viewer (site/book-view.mjs) when a visitor's own
// network cannot load it from the Archive directly. GET /api/book-page?ia=<identifier>&n=<leaf>&w=<width>
// Only that one address is ever fetched; pages never change, so the answer is cached for a long time.
const LIMIT = 6 * 1024 * 1024;
const no = (status, text, headers = {}) => new Response(text, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });
export function pageSource(params) {
  const ia = params.get('ia') || '', n = params.get('n') || '', w = params.get('w') || '800';
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(ia) || !/^\d{1,4}$/.test(n) || !/^\d{3,4}$/.test(w) || +w < 200 || +w > 1600) return null;
  return `https://archive.org/download/${ia}/page/n${+n}_w${Math.round(+w / 200) * 200}.jpg`;
}
export function createBookPage(fetcher = fetch) {
  return async function bookPage(request) {
    if (request.method !== 'GET') return no(405, 'Method not allowed', { Allow: 'GET' });
    const url = pageSource(new URL(request.url).searchParams);
    if (!url) return no(400, 'Unknown page');
    try {
      const response = await fetcher(url, { signal: AbortSignal.timeout(9000), redirect: 'follow', headers: { Accept: 'image/jpeg' } });
      const kind = (response.headers.get('content-type') || '').split(';')[0].toLowerCase();
      if (!response.ok || !['image/jpeg', 'image/png', 'image/webp'].includes(kind)) return no(404, 'The page could not be fetched');
      const image = await response.arrayBuffer();
      if (!image.byteLength || image.byteLength > LIMIT) return no(404, 'The page could not be fetched');
      return new Response(image, { headers: { 'Content-Type': kind, 'Cache-Control': 'public, max-age=2592000, immutable', 'Netlify-CDN-Cache-Control': 'public, durable, max-age=2592000', 'Netlify-Vary': 'query=ia|n|w', 'X-Content-Type-Options': 'nosniff' } });
    } catch { return no(404, 'The page could not be fetched'); }
  };
}
export default createBookPage();
