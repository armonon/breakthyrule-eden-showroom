// /product?item=… : puts the piece's own name, description and picture into product.html before it is sent.
// - link previews (Open Graph / Twitter) show the piece, not the site's default card;
// - the first picture starts loading with the page instead of after three.js and the 3D code (about 4 s on
//   a phone), and the heading is there at first paint.
// The data is generated from the catalogs by tools/site/build-product-pages.mjs. Anything unexpected
// (an unknown item, a non-HTML answer, an error) leaves the page exactly as it was.
import pages from '../edge-lib/product-pages.mjs';

const SITE = 'https://breakthyrule.com';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = (html, pattern, value) => html.replace(pattern, (_, a, b) => a + esc(value) + b);

export function rewrite(html, item) {
  const p = Object.prototype.hasOwnProperty.call(pages, item) ? pages[item] : null;
  // An address with no piece behind it: the page says so, and "How we operate" is not shown (product-studio.mjs
  // shows it again if the piece turns out to be a design after all).
  if (!p) return html.replace('<div class="studio-postcard-stack studio-process-top">', () => '<div class="studio-postcard-stack studio-process-top" hidden>')
    .replace('<div class="viewer card-media" id="viewer"', () => '<div class="viewer card-media" id="viewer" hidden');  // product.js hides the viewer there too
  const title = 'BREAKTHYRULE — ' + p.name;
  const description = p.price ? p.price + '. ' + p.description : p.description;
  const image = SITE + p.image;
  const url = SITE + '/product?item=' + encodeURIComponent(item);
  html = html.replace(/<title>[^<]*<\/title>/, () => '<title>' + esc(title) + '</title>');
  html = attr(html, /(<meta name="description" content=")[^"]*(")/, description);
  html = attr(html, /(<meta property="og:title" content=")[^"]*(")/, title);
  html = attr(html, /(<meta property="og:description" content=")[^"]*(")/, description);
  html = html.replace(/<meta property="og:image" content="[^"]*"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">/,
    () => '<meta property="og:image" content="' + esc(image) + '"><meta property="og:url" content="' + esc(url) + '">');
  html = html.replace(/<meta name="twitter:card" content="summary_large_image">/,
    m => m + '<meta name="twitter:title" content="' + esc(title) + '"><meta name="twitter:description" content="' + esc(description) + '"><meta name="twitter:image" content="' + esc(image) + '">');
  // Start the picture now. Garment photographs go straight into #photo (product-photo.js and product.js
  // then leave or set the same address); the other pieces build their own viewer, so only preload.
  const preload = '<link rel="preload" as="image" fetchpriority="high" href="' + esc(p.image) + '">';
  html = html.replace(/<meta charset="UTF-8">/, m => m + '\n ' + preload);
  if (p.lcp === 2) html = html.replace('<img id="photo" alt="">', () => '<img id="photo" alt="' + esc(p.alt || p.name) + '" fetchpriority="high" src="' + esc(p.image) + '">');
  if (p.plain) html = html.replace('<div class="studio-postcard-stack studio-process-top">', () => '<div class="studio-postcard-stack studio-process-top" hidden>');
  // Belts and accessories put a taller viewer of their own in the garment's place: marked for product-studio.css.
  if (p.own) html = html.replace('<div class="viewer card-media" id="viewer"', () => '<div class="viewer card-media" id="viewer" data-own');
  // No Random version (the polo): the page goes out without the words about it.
  if (p.norandom) html = html.replace(/\s*<p data-mode="random">.*?<\/p>/, '');
  if (p.two) html = html.replace('<p class="studio-origin">', () => '<p class="studio-origin" data-two>');
  html = html.replace('<h1 id="name"></h1>', () => '<h1 id="name">' + esc(p.heading || p.name) + '</h1>');
  return html;
}

export default async (request, context) => {
  const item = new URL(request.url).searchParams.get('item');
  const response = await context.next();
  if (!item || response.status !== 200 || !(response.headers.get('content-type') || '').includes('text/html')) return response;
  const html = await response.text();
  const headers = new Headers(response.headers);
  headers.delete('content-length'); headers.delete('etag');
  return new Response(rewrite(html, item), { status: 200, headers });
};

export const config = { path: ['/product', '/product.html'], onError: 'bypass' };
