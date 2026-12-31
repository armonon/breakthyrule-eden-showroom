// Netlify's snippet injection (set in the Netlify UI, not in git) adds tags to every page that load files from
// other Netlify deploys. Those deploys can disappear, each is another connection before the page can paint, and
// they serve the old, heavy versions. docs/netlify-snippets.md lists the change to make in the UI; until it is
// made, this does the same thing to each page on its way out:
//   1. drops the old gallery script (render-blocking, 168 KB); index.html and gallery.html load site/gallery-wall.js;
//   2. points the cover, splash and fonts at the copies in site/netlify-snippets/ (the apple is 3.17 MB there, not 6.56);
//   3. serves the gallery photos from this site (/images/…, with 480 px copies), not the old asset deploy.
//   4. leaves out, page by page, what a page has no use for (lighten() below).
// Once the UI change is made none of these strings appear; brand() below still runs on every page.
// Any error passes the page through as it was (onError: 'bypass').

const OLD_GALLERY = /<script data-breakthyrule-instagram-gallery="[^"]*" src="https:\/\/[0-9a-f]+--breakthyrule-eden-showroom\.netlify\.app\/site\/enhancements\/snippet-1-[0-9a-f]+\.js"><\/script>\s*/g;
const OLD_ASSET_HOSTS = /https:\/\/(?:apple-cover-assets|6af7f5f571b8f70fe0b07b0c)--breakthyrule-eden-showroom\.netlify\.app\//g;
const OLD_PHOTO_HOST = /https:\/\/instagram-gallery-assets--breakthyrule-eden-showroom\.netlify\.app(?=\/)/g;

// The site's own address is breakthyrule.com: links written with the Netlify address (the Knowledge Tree's
// generated pages, old previews) go there, and a page without an icon gets the centaur.
const OWN_HOST = /https:\/\/breakthyrule-eden-showroom\.netlify\.app(?=[\/"'\s?#)]|$)/g;
const ICON = '<link rel="icon" type="image/png" sizes="32x32" href="/assets/centaur-icon-32.png?v=1"><link rel="apple-touch-icon" href="/assets/centaur-icon-180.png?v=1">';

export function brand(html) {
  let out = html.replace(OWN_HOST, 'https://breakthyrule.com');
  if (!/<link[^>]+rel=["']?(?:shortcut )?icon/i.test(out)) out = out.replace(/<head(\s[^>]*)?>/i, m => m + ICON);
  // The snippet's own tag carries no version and browsers keep the file for weeks: raise this number when it changes.
  out = out.replace(/\/splash-ads\.js(?=["'])/g, '/splash-ads.js?v=2').replace(/\/site-feel-performance\.(js|css)\?v=1(?=["'])/g, '/site-feel-performance.$1?v=3').replace(/\/ballet-type\.css\?v=2(?=["'])/g, '/ballet-type.css?v=3');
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

// The snippets put the same thirty tags into every page. Most did work for the old sticker cover (now the games page, so its
// 84 KB inline script, its adverts and the logo's old address go everywhere) or for the home page's hero alone. The two
// "cleanup" scripts watched every change on the page and rewrote words in it, library books included; what they did is done
// in the pages and the catalogue themselves. Google's fonts come from site/fonts/house.css instead.
const tag = (kind, name) => kind === 'link' ? new RegExp('<link\\b[^>]*\\b' + name + '\\b[^>]*>', 'g') : new RegExp('<' + kind + '\\b[^>]*\\b' + name + '\\b[^>]*>[\\s\\S]*?<\\/' + kind + '>', 'g');
const EVERYWHERE = [tag('script', 'data-btr-apple-cover'), tag('link', 'data-btr-splash-motion'), tag('script', 'data-btr-logo-codex'), tag('link', 'data-btr-button-font'), tag('link', 'data-btr-ballet-font'),
  tag('script', 'data-btr-copy-cleanup'), tag('script', 'data-btr-editorial-cleanup')];
const HOME_ONLY = [tag('link', 'data-btr-hero-flow'), tag('style', 'data-btr-lab-copy-cleanup'), tag('style', 'data-btr-shop-cleanup'), tag('link', 'data-btr-bitmap-hero'), tag('script', 'data-btr-bitmap-hero'),
  tag('link', 'data-btr-hero-edge'), tag('script', 'data-btr-ballet-type'), tag('script', 'data-btr-product-entry')];
const DYNAMIC = [tag('link', 'data-btr-dynamic'), tag('script', 'data-btr-dynamic')];
const GALLERY_ONLY = [tag('style', 'data-btr-gallery-eden-cta')];
const GOOGLE_FONTS = /(?:<noscript>\s*)?<link\b[^>]*https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>(?:\s*<\/noscript>)?/g;
const HOUSE_FONTS = '<link rel="stylesheet" href="/site/fonts/house.css?v=1">';

export function lighten(html, pathname = '/') {
  const page = pathname.replace(/^\/|\/$/g, '').replace(/\.html$/, '') || 'index';
  const drop = list => { for (const pattern of list) html = html.replace(pattern, ''); };
  drop(EVERYWHERE);
  if (page !== 'index') drop(HOME_ONLY);
  // The gallery's slideshow, the Lab's small motions, a piece's closer look, and the garden's ?discover= way in.
  if (!/^(?:gallery|product|discovery-product|lab|random-shirt|mystery-box|showroom)$/.test(page)
    || (page === 'showroom' && !/\.html$/.test(pathname))) drop(DYNAMIC);
  if (page !== 'gallery') drop(GALLERY_ONLY);
  if (!html.includes('https://fonts.g')) return html;
  let first = !html.includes('/site/fonts/house.css');
  return html.replace(GOOGLE_FONTS, found => first && /stylesheet/.test(found) ? (first = false, HOUSE_FONTS) : '');
}

export function rewrite(html, origin, pathname = '/') {
  html = lighten(indexing(brand(html), pathname), pathname);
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
  const out = rewrite(html, new URL(request.url).origin, response.status === 200 ? new URL(request.url).pathname : '/404');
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
