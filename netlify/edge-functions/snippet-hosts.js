// Netlify's snippet injection (set in the Netlify UI, not in git) adds tags to every page that load files from
// other Netlify deploys. Those deploys can disappear, each is another connection before the page can paint, and
// they serve the old, heavy versions. docs/netlify-snippets.md lists the change to make in the UI; until it is
// made, this does the same thing to each page on its way out:
//   1. drops the old gallery script (render-blocking, 168 KB); index.html and gallery.html load site/gallery-wall.js;
//   2. points the cover, splash and fonts at the copies in site/netlify-snippets/ (the apple is 3.17 MB there, not 6.56);
//   3. serves the gallery photos from this site (/images/…, with 480 px copies), not the old asset deploy.
// Once the UI change is made none of these strings appear and this passes pages through untouched.
// Any error passes the page through as it was (onError: 'bypass').

const OLD_GALLERY = /<script data-breakthyrule-instagram-gallery="[^"]*" src="https:\/\/[0-9a-f]+--breakthyrule-eden-showroom\.netlify\.app\/site\/enhancements\/snippet-1-[0-9a-f]+\.js"><\/script>\s*/g;
const OLD_ASSET_HOSTS = /https:\/\/(?:apple-cover-assets|6af7f5f571b8f70fe0b07b0c)--breakthyrule-eden-showroom\.netlify\.app\//g;
const OLD_PHOTO_HOST = /https:\/\/instagram-gallery-assets--breakthyrule-eden-showroom\.netlify\.app(?=\/)/g;

export function rewrite(html, origin) {
  if (!html.includes('--breakthyrule-eden-showroom.netlify.app')) return html;
  return html
    .replace(OLD_GALLERY, '')
    // Absolute, because the inline cover script resolves world-videos/ against the script's address.
    .replace(OLD_ASSET_HOSTS, origin + '/site/netlify-snippets/')
    .replace(OLD_PHOTO_HOST, '');
}

export default async (request, context) => {
  const response = await context.next();
  // 404 too: the not-found page carries the same snippets.
  if ((response.status !== 200 && response.status !== 404) || !(response.headers.get('content-type') || '').includes('text/html')) return response;
  const html = await response.text();
  const out = rewrite(html, new URL(request.url).origin);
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
