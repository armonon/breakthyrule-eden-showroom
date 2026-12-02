#!/usr/bin/env node
// Renders the hy product images: serves the repository to a headless Chrome, which draws every job in
// tools/hy/render-jobs.json (tools/hy/render.html) and posts the pictures back to be written under hy/.
//   node tools/hy/render.mjs            all jobs
//   node tools/hy/render.mjs tee        only jobs whose output path contains "tee"
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, mkdtempSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const outRoot = join(root, 'hy');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.wasm': 'application/wasm', '.jpg': 'image/jpeg' };
const only = process.argv[2] || '', extra = process.argv[3] || '';
let chrome, finish;
const finished = new Promise(resolvePromise => { finish = resolvePromise; });

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST') {
    const chunks = []; req.on('data', c => chunks.push(c)); req.on('end', () => {
      const body = Buffer.concat(chunks);
      if (url.pathname === '/__done') { res.end('ok'); finish(JSON.parse(body.toString() || '{}')); return; }
      const target = normalize(join(outRoot, url.searchParams.get('file') || ''));
      if (!target.startsWith(outRoot + '/')) { res.writeHead(400).end('bad path'); return; }
      mkdirSync(dirname(target), { recursive: true }); writeFileSync(target, body); console.log('wrote', target.slice(root.length + 1), body.length);
      res.end('ok');
    });
    return;
  }
  const file = normalize(join(root, decodeURIComponent(url.pathname)));
  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  createReadStream(file).pipe(res);
});

server.listen(0, '127.0.0.1', () => {
  const { port } = server.address();
  const page = `http://127.0.0.1:${port}/tools/hy/render.html?only=${encodeURIComponent(only)}${extra ? '&' + extra : ''}`;
  console.log('rendering via', page);
  chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'hy-render-'))}`, '--no-first-run', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=900,1100', page], { stdio: 'ignore' });
});

const timer = setTimeout(() => finish({ done: 0, failed: ['timed out after 8 minutes'] }), 8 * 60 * 1000);
const result = await finished; clearTimeout(timer);
chrome?.kill(); server.close();
console.log(`rendered ${result.done}; failed ${result.failed?.length || 0}`); for (const f of result.failed || []) console.log('  ', f);
process.exit(result.failed?.length ? 1 : 0);
