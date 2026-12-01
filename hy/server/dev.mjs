#!/usr/bin/env node
// Local hy store: serves hy/public and the commerce API with the test payment gateway and a file store in hy/.data.
//   node hy/server/dev.mjs            http://127.0.0.1:8796, nothing for sale (as on a fresh deployment)
//   node hy/server/dev.mjs --seed     also loads catalog/test-offers.json: TEST prices and stock for trying checkout
// The admin token for local runs is "local-admin-token-hy-dev".
import { createServer } from 'node:http';
import crypto from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApi } from './api.mjs';
import { fileStore, memoryStore } from './store.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), pub = join(root, 'public');
const args = process.argv.slice(2), port = Number(args[args.indexOf('--port') + 1]) || 8796, seed = args.includes('--seed');
const LOCAL_ADMIN = 'local-admin-token-hy-dev';
const catalog = JSON.parse(readFileSync(join(root, 'catalog/products.json'), 'utf8'));
const env = { HY_PUBLIC_URL: `http://localhost:${port}`, HY_ALLOW_TEST_GATEWAY: '1', HY_SHIPPING_US_CENTS: '', HY_TAX_MODE: '', HY_ADMIN_TOKEN_SHA256: crypto.createHash('sha256').update(LOCAL_ADMIN).digest('hex'), ...Object.fromEntries(Object.entries(process.env).filter(([k]) => /^(HY_|SQUARE_)/.test(k))) };
if (seed) Object.assign(env, { HY_SHIPPING_US_CENTS: env.HY_SHIPPING_US_CENTS || '1000', HY_SHIPPING_INTERNATIONAL_CENTS: env.HY_SHIPPING_INTERNATIONAL_CENTS || '2500', HY_TAX_MODE: env.HY_TAX_MODE || 'none' });
const store = args.includes('--memory') || seed ? memoryStore() : fileStore(join(root, '.data'));
const api = createApi({ catalog, store, env });
if (seed) {
  const fixture = JSON.parse(readFileSync(join(root, 'catalog/test-offers.json'), 'utf8'));
  const post = (path, body) => api(new Request(`http://local/api/admin/${path}`, { method: 'POST', headers: { authorization: 'Bearer ' + LOCAL_ADMIN, 'content-type': 'application/json' }, body: JSON.stringify(body) }));
  for (const offer of fixture.offers) await post('offer', offer);
  for (const [variantId, onHand] of Object.entries(fixture.stock)) await post('stock', { variantId, onHand });
  console.log('seeded TEST offers (prices are test values, not hy prices)');
}
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' };
createServer(async (req, res) => {
  const url = new URL(req.url, env.HY_PUBLIC_URL);
  if (url.pathname.startsWith('/api/')) {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    const response = await api(new Request(url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }));
    res.writeHead(response.status, Object.fromEntries(response.headers)); res.end(await response.text()); return;
  }
  let file = normalize(join(pub, decodeURIComponent(url.pathname)));
  if (!file.startsWith(pub)) { res.writeHead(400).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file) && existsSync(file + '.html')) file += '.html';
  const found = existsSync(file) && statSync(file).isFile();
  res.writeHead(found ? 200 : 404, { 'content-type': types[extname(found ? file : '.html')] || 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(found ? file : join(pub, '404.html')).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`hy store on ${env.HY_PUBLIC_URL}${seed ? ' (test offers loaded)' : ''}`));
