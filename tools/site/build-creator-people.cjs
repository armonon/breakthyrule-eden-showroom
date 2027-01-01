#!/usr/bin/env node
// The people a new visitor starts from in the character creator, built here once instead of on every visitor's phone
// (seven to twenty seconds of work there): models/creator-people/. Needs Playwright, sharp and the gltf-transform packages
// (tools/lab/build-ready-people.cjs, whose packing it shares):   node tools/site/build-creator-people.cjs
// Run again when the generator, a recipe, a preset or the black Core tee changes (tools/site/creator-people.test.mjs says so).
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require('playwright'), { pack, name } = require('../lab/build-ready-people.cjs');
const root = path.resolve(__dirname, '../..'), out = path.join(root, 'models/creator-people');
const KIND = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', wasm: 'application/wasm' };
const server = http.createServer((q, a) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (q.url === '/blank') { a.writeHead(200, { 'content-type': 'text/html' }); return a.end('<!doctype html><body>'); } if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory() || f.startsWith(out)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': KIND[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); });
(async () => {
  await new Promise(go => server.listen(0, '127.0.0.1', go)); fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    let worker = ''; const people = await Promise.all(['Male', 'Female'].map(async who => {
      const page = await (await browser.newContext({ viewport: { width: 900, height: 900 } })).newPage(); page.on('pageerror', e => console.log('page:', e.message.slice(0, 160)));
      await page.goto(`http://127.0.0.1:${server.address().port}/blank`);
      const made = await page.evaluate(async who => {
        const add = src => new Promise((ok, no) => document.head.append(Object.assign(document.createElement('script'), { src, onload: ok, onerror: no })));
        await add('/assets/three.min.js'); await add('/asset-loader.js');
        const L = await import('/site/lab-character.mjs'); await L.openCreator();
        const ready = () => new Promise((ok, no) => { const t0 = Date.now(), t = setInterval(() => { if (/Ready/.test(document.querySelector('#cc-status').textContent)) { clearInterval(t); ok(); } else if (Date.now() - t0 > 120000) { clearInterval(t); no(Error('not built')); } }, 100); });
        await ready();
        const newest = () => new Promise(done => { const q = indexedDB.open('btr-ara-characters'); q.onsuccess = () => { const o = q.result.transaction('glb').objectStore('glb'), k = o.getAllKeys(), v = o.getAll(); o.transaction.oncomplete = () => done(k.result.map((x, i) => [x, v.result[i]]).sort((a, b) => b[1].at - a[1].at)); }; });
        const before = (await newest()).length;
        if (who === 'Female') { [...document.querySelectorAll('.cc-preset')].find(b => b.textContent === who).click(); for (let n = 0, still = 0, last = 0; n < 400 && still < 30; n++) { await new Promise(r => setTimeout(r, 200)); const now = (await newest()).length; still = now > before && now === last ? still + 1 : 0; last = now; } }
        else await new Promise(r => setTimeout(r, 1500));
        const [key, kept] = (await newest())[0], bytes = new Uint8Array(kept.glb); let text = ''; for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
        return { key: key.split('|').slice(3).join('|').replaceAll(location.origin, ''), height: kept.height, worker: BTRAra.WORKER, glb: btoa(text) };
      }, who);
      const raw = Buffer.from(made.glb, 'base64'), small = await pack(raw), file = name(who.toLowerCase(), small, 'glb'); worker = made.worker;
      fs.writeFileSync(path.join(out, file), small); console.log(file, Math.round(raw.length / 1024), '->', Math.round(small.length / 1024), 'KB');
      return { who, key: made.key, file, height: made.height };
    }));
    if (people[0].key === people[1].key) throw Error('Both came out the same');
    fs.writeFileSync(path.join(out, 'people.json'), JSON.stringify({ worker, people }));
    for (const f of fs.readdirSync(out)) if (f !== 'people.json' && !people.some(p => p.file === f)) fs.unlinkSync(path.join(out, f));
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.stack.slice(0, 900)); process.exit(1); });
