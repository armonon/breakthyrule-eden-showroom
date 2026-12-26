// Netlify's snippet injection (set in the Netlify UI, not in git) adds tags to every page that load files from
// other Netlify deploys. Those deploys can disappear, each is another connection before the page can paint, and
// they serve the old, heavy versions. docs/netlify-snippets.md lists the change to make in the UI; until it is
// made, this does the same thing to each page on its way out:
//   1. drops the old gallery script (render-blocking, 168 KB); index.html and gallery.html load site/gallery-wall.js;
//   2. points the cover, splash and fonts at the copies in site/netlify-snippets/ (the apple is 3.17 MB there, not 6.56);
//   3. serves the gallery photos from this site (/images/…, with 480 px copies), not the old asset deploy.
// Once the UI change is made none of these strings appear; brand() below still runs on every page.
// Any error passes the page through as it was (onError: 'bypass').

const OLD_GALLERY = /<script data-breakthyrule-instagram-gallery="[^"]*" src="https:\/\/[0-9a-f]+--breakthyrule-eden-showroom\.netlify\.app\/site\/enhancements\/snippet-1-[0-9a-f]+\.js"><\/script>\s*/g;
const OLD_ASSET_HOSTS = /https:\/\/(?:apple-cover-assets|6af7f5f571b8f70fe0b07b0c)--breakthyrule-eden-showroom\.netlify\.app\//g;
const OLD_PHOTO_HOST = /https:\/\/instagram-gallery-assets--breakthyrule-eden-showroom\.netlify\.app(?=\/)/g;

// The site's own address is breakthyrule.com: links written with the Netlify address (the Knowledge Tree's
// generated pages, old previews) go there, and a page without an icon gets the bitmap apple.
const OWN_HOST = /https:\/\/breakthyrule-eden-showroom\.netlify\.app(?=[\/"'\s?#)]|$)/g;
const ICON = '<link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png?v=bitmap-1"><link rel="apple-touch-icon" href="/assets/apple-touch-icon.png?v=bitmap-1">';

export function brand(html) {
  let out = html.replace(OWN_HOST, 'https://breakthyrule.com');
  if (!/<link[^>]+rel=["']?(?:shortcut )?icon/i.test(out)) out = out.replace(/<head(\s[^>]*)?>/i, m => m + ICON);
  // The snippet's own tag carries no version and browsers keep the file for weeks: raise this number when it changes.
  out = out.replace(/\/splash-ads\.js(?=["'])/g, '/splash-ads.js?v=2');
  return out;
}

// The Knowledge Tree's pages are wiped and written again by its own builder, so what search engines need is added here:
// one address for each page, and the second, frank reading (18+) kept out of the results.
export function indexing(html, pathname) {
  if (!pathname.startsWith('/knowledge/')) return html;
  if (/^\/knowledge\/(?:adult\/|search(?:\.html)?$)/.test(pathname)) return /<meta name="robots"/i.test(html) ? html : html.replace(/<\/head>/i, () => '<meta name="robots" content="noindex"></head>');
  if (/rel=["']?canonical/i.test(html)) return html;
  const page = pathname.replace(/index\.html$/, ''), address = page.endsWith('/') || page.endsWith('.html') ? page : page + '.html';
  return /^[\w\-/.]+$/.test(address) ? html.replace(/<\/head>/i, () => '<link rel="canonical" href="https://breakthyrule.com' + address + '"></head>') : html;
}

export function rewrite(html, origin, pathname = '/') {
  html = indexing(brand(html), pathname);
  if (!html.includes('--breakthyrule-eden-showroom.netlify.app')) return html;
  return html
    .replace(OLD_GALLERY, '')
    // Absolute, because the inline cover script resolves world-videos/ against the script's address.
    .replace(OLD_ASSET_HOSTS, origin + '/site/netlify-snippets/')
    .replace(OLD_PHOTO_HOST, '');
}

// Pages opened on the bare Netlify address move to breakthyrule.com (branch and deploy previews, whose
// addresses carry a "--" prefix, stay where they are).
export function moved(url) {
  const u = new URL(url);
  if (u.hostname !== 'breakthyrule-eden-showroom.netlify.app') return null;
  return 'https://breakthyrule.com' + u.pathname + u.search + u.hash;
}

export default async (request, context) => {
  const to = (request.method === 'GET' || request.method === 'HEAD') && moved(request.url);
  if (to) return new Response(null, { status: 301, headers: { location: to, 'cache-control': 'public, max-age=3600' } });
  const response = await context.next();
  // 404 too: the not-found page carries the same snippets.
  if ((response.status !== 200 && response.status !== 404) || !(response.headers.get('content-type') || '').includes('text/html')) return response;
  const html = await response.text();
  const out = rewrite(html, new URL(request.url).origin, response.status === 200 ? new URL(request.url).pathname : '/');
  const headers = new Headers(response.headers);
  headers.delete('content-length'); headers.delete('etag');
  return new Response(out, { status: response.status, headers });
};

export const config = {
  path: '/*',
  excludedPath: ['/*.js', '/*.mjs', '/*.css', '/*.json', '/*.webp', '/*.png', '/*.jpg', '/*.jpeg', '/*.gif', '/*.svg', '/*.ico',
    '/*.glb', '/*.gltf', '/*.bin', '/*.wasm', '/*.mp4', '/*.webm', '/*.mp3', '/*.ogg', '/*.wav', '/*.woff', '/*.woff2', '/*.ttf',
    '/*.pdf', '/*.txt', '/*.xml', '/*.zip', '/*.ktx2', '/*.hdr', '/*.exr', '/api/*', '/.netlify/*'],
  onError: 'bypass',
};
