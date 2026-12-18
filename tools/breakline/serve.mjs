// Serves this checkout and opens breakline.html in headless Chrome, for the scripts beside it.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
export async function serve({ query = '', width = 1280, height = 800, phone = false } = {}) {
  const server = http.createServer((q, r) => { const p = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0])));
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404).end(); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const page = await openPage({ width: phone ? 844 : width, height: phone ? 390 : height, deviceScaleFactor: phone ? 2 : 1, mobile: phone, flags: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  const url = `http://127.0.0.1:${server.address().port}/breakline.html${query ? '?' + query : ''}`;
  await page.goto(url);
  for (let i = 0; i < 120; i++) { await sleep(500); if (await page.evaluate('!!(window.breakline && window.breakline.start)').catch(() => false)) break; }
  return { page, sleep, url, close: async () => { await page.close(); server.close(); } };
}
