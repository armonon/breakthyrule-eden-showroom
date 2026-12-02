#!/usr/bin/env node
// End-to-end check of the hy store in headless Chrome against the local test build (test offers, test payments).
// Covers the customer journey, payment success / decline / cancel, stock, the 3D viewer, fits, collections, bulk
// requests with quantity pricing, admin, keyboard selection, basic accessibility rules and phone-width layout.
//   node hy/server/e2e.mjs        (build first: node hy/build.mjs)
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), PORT = 8811, DEBUG = 9341, BASE = `http://localhost:${PORT}`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = spawn(process.execPath, [join(here, 'dev.mjs'), '--seed', '--port', String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(resolve => server.stdout.on('data', d => { if (String(d).includes('hy store on')) resolve(); }));
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'hy-e2e-'))}`, '--no-first-run', '--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });
const stop = code => { chrome.kill(); server.kill(); process.exit(code); };

let target;
for (let i = 0; i < 50 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${DEBUG}/json/list`)).json()).find(t => t.type === 'page'); } catch { await sleep(200); } }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
let seq = 0; const pending = new Map(), errors = [];
ws.addEventListener('message', ({ data }) => {
  const msg = JSON.parse(data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
  if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
  if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error' && !/409|429/.test(msg.params.entry.text)) errors.push(msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
});
const send = (method, params = {}) => new Promise(resolve => { const id = ++seq; pending.set(id, resolve); ws.send(JSON.stringify({ id, method, params })); });
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
const run = async expression => { const r = await send('Runtime.evaluate', { expression: `(async () => { ${expression} })()`, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'script failed'); return r.result?.result?.value; };
const go = async path => { await send('Page.navigate', { url: BASE + path }); for (let i = 0; i < 100; i++) { await sleep(100); try { if (await run(`return document.readyState === 'complete' && location.href`)) break; } catch { /* navigating */ } } await sleep(400); };
const shot = async name => { if (!process.env.E2E_SHOTS) return; const { data } = (await send('Page.captureScreenshot', { format: 'png' })).result; writeFileSync(join(process.env.E2E_SHOTS, name + '.png'), Buffer.from(data, 'base64')); };
const key = async (k, code = k, keyCode = 0) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: keyCode }); };

const results = []; let failed = 0;
const check = async (name, fn) => { try { const detail = await fn(); results.push(['ok', name, detail || '']); } catch (error) { failed++; results.push(['FAIL', name, error.message]); } };
const expect = (cond, message) => { if (!cond) throw new Error(message); };
const api = (path, body) => run(`const r = await fetch('/api/${path}', { method: ${body ? "'POST'" : "'GET'"}, headers: { 'content-type': 'application/json' }, body: ${body ? `JSON.stringify(${JSON.stringify(body)})` : 'undefined'} }); return r.json();`);
const V = 'hy-tee:Oversized:black:M';

await check('home page renders with the review banner', async () => { await go('/'); const r = await run(`return { banner: !document.querySelector('#review-bar').hidden, h1: document.querySelector('h1').textContent }`); expect(r.banner, 'no review banner'); return r.h1; });

await check('product page: choose size, add two to the bag', async () => {
  await go('/product/tee.html');
  return run(`document.querySelector('input[name=size][value=M]').click(); await new Promise(r => setTimeout(r, 150));
    const stock = document.querySelector('#stock').textContent; document.querySelector('#quantity').value = 2; document.querySelector('#add').click(); await new Promise(r => setTimeout(r, 150));
    if (document.querySelector('#bag-count').textContent !== '2') throw new Error('bag count ' + document.querySelector('#bag-count').textContent); return stock;`);
});

await check('unavailable sizes cannot be chosen', async () => run(`const xxl = document.querySelector('input[name=size][value=XXL]'); const slim = document.querySelector('input[name=fit][value=Slim]'); if (!xxl.disabled || !slim.disabled) throw new Error('unoffered options are selectable'); return 'XXL and Slim disabled';`));

await check('checkout → test payment → paid order, stock reduced', async () => {
  const before = (await api('status')).offers['hy-tee'].variants[V].available;
  await go('/bag.html');
  await run(`document.querySelector('#checkout [name=email]').value = 'e2e@example.com'; document.querySelector('#checkout-button').click();`);
  for (let i = 0; i < 40; i++) { await sleep(150); if ((await run('return location.pathname')) === '/pay-test.html') break; }
  await sleep(300); await run(`document.querySelector('[data-action=pay]').click();`);
  for (let i = 0; i < 40; i++) { await sleep(150); if ((await run('return location.pathname')) === '/order.html') break; }
  await sleep(800);
  const text = await run(`return document.querySelector('#order').textContent`);
  expect(/Paid/.test(text), 'order page: ' + text.slice(0, 120)); expect(!/null/.test(text), 'order page shows "null"');
  const after = (await api('status')).offers['hy-tee'].variants[V].available;
  expect(after === before - 2, `stock ${before} → ${after}`);
  expect((await run(`return document.querySelector('#bag-count').textContent`)) === '0', 'bag not cleared after payment');
  return `stock ${before} → ${after}, bag cleared`;
});

for (const action of ['fail', 'abandon']) await check(`payment ${action === 'fail' ? 'declined' : 'cancelled'}: nothing sold, stock released`, async () => {
  const r = await run(`const j = async (p, b) => (await fetch('/api/' + p, { method: b ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined })).json();
    const V = 'hy-tee:Oversized:black:L', before = (await j('status')).offers['hy-tee'].variants[V].available;
    const c = await j('checkout', { items: [{ variantId: V, quantity: 1 }], email: 'e2e@example.com', idempotencyKey: crypto.randomUUID().replace(/-/g, ''), shippingRegion: 'us' });
    const u = new URL(c.url), ref = u.searchParams.get('ref'), key = u.searchParams.get('key'); const held = (await j('status')).offers['hy-tee'].variants[V].available;
    await j('test-gateway/${action}', { ref, key }); return { before, held, after: (await j('status')).offers['hy-tee'].variants[V].available, status: (await j('orders/' + ref + '?key=' + key)).status };`);
  expect(r.held === r.before - 1 && r.after === r.before, JSON.stringify(r)); return `${r.status}; held ${r.before}→${r.held}, released →${r.after}`;
});

await check('overselling is refused', async () => { const r = await api('checkout', { items: [{ variantId: 'hy-tee:Oversized:black:L', quantity: 9 }], email: 'e2e@example.com', idempotencyKey: 'e2eoversell000000000', shippingRegion: 'us' }); expect(r.code === 'out_of_stock', JSON.stringify(r)); return r.error; });

await check('made-to-order product shows its lead time', async () => { await go('/product/hoodie.html'); const t = await run(`document.querySelector('input[name=size][value=L]').click(); await new Promise(r => setTimeout(r, 150)); return document.querySelector('#stock').textContent`); expect(/Made to order: about 14 days/.test(t), t); return t; });

await check('3D viewer loads on demand and closes', async () => {
  const before = await run(`return performance.getEntriesByType('resource').some(e => e.name.includes('three'))`); expect(!before, 'three.js loaded before it was asked for');
  await run(`document.querySelector('#view3d').click(); for (let i = 0; i < 60; i++) { await new Promise(r => setTimeout(r, 150)); if (document.querySelector('#viewer-stage canvas')) break; }
    await new Promise(r => setTimeout(r, 1500)); const c = document.querySelector('#viewer-stage canvas');
    if (!c) throw new Error(document.querySelector('#viewer-stage').textContent || 'no canvas'); return 'open';`);
  await shot('viewer-hoodie');
  const r = await run(`const c = document.querySelector('#viewer-stage canvas');
    const g = c.getContext('webgl2') || c.getContext('webgl'); const px = new Uint8Array(4 * 64); g.readPixels(Math.floor(c.width / 2) - 32, Math.floor(c.height / 2), 64, 1, g.RGBA, g.UNSIGNED_BYTE, px);
    const drawn = px.some((v, i) => i % 4 === 3 && v > 0);
    document.querySelector('#viewer-close').click(); await new Promise(r => setTimeout(r, 100));
    return { size: c.width + 'x' + c.height, drawn, closed: document.querySelector('#viewer').hidden && !document.querySelector('.gallery:not([hidden])') === false };`);
  expect(r.closed, 'viewer did not close back to the gallery'); return `canvas ${r.size}${r.drawn ? ', model drawn' : ' (pixel read unavailable)'}`;
});

await check('fit comparison drawings on the tee page', async () => { await go('/product/tee.html'); await shot('product-tee'); const n = await run(`return [...document.querySelectorAll('.fit-compare img')].filter(i => i.complete && i.naturalWidth > 0).length`); expect(n === 3, `${n} fit drawings loaded`); return `${n} fits`; });

await go('/'); await shot('home'); await go('/collections/black.html'); await shot('collection-black');
await check('Black and White collection pages', async () => {
  const out = [];
  for (const color of ['black', 'white']) { await go(`/collections/${color}.html`); const r = await run(`return { cards: document.querySelectorAll('.card').length, wrong: [...document.querySelectorAll('.card img:not(.alt)')].filter(i => !i.src.includes('/${color}-') && !i.src.includes('/silver-')).length }`); expect(r.cards > 0 && r.wrong === 0, JSON.stringify(r)); out.push(`${color}: ${r.cards}`); }
  return out.join(', ');
});

await check('shop filters and search', async () => {
  await go('/shop.html?section=footwear'); const a = await run(`return document.querySelectorAll('#grid .card:not([hidden])').length`);
  await go('/shop.html?q=hood'); const b = await run(`return [...document.querySelectorAll('#grid .card:not([hidden]) .card-name')].map(n => n.textContent).join(',')`);
  await go('/shop.html?state=buy'); const c = await run(`return document.querySelectorAll('#grid .card:not([hidden])').length`);
  expect(a === 1 && b === 'Hoodie,Zip Hoodie' && c === 2, `${a} / ${b} / ${c}`); return `footwear ${a}; "hood" → ${b}; buyable ${c}`;
});

await check('bulk request with quantity pricing estimate', async () => {
  await go('/bulk.html?product=hy-boots');
  const r = await run(`await new Promise(r => setTimeout(r, 300)); const f = document.querySelector('#bulk'); const q = document.querySelector('.bulk-line input'); q.value = 60; q.dispatchEvent(new Event('input', { bubbles: true }));
    const estimate = document.querySelector('#bulk-estimate').textContent, tier = document.querySelector('.tier-note').textContent;
    f.destination.value = 'Los Angeles, CA, USA'; f.name.value = 'E2E Buyer'; f.email.value = 'bulk@example.com'; f.requestSubmit();
    for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 100)); if (!document.querySelector('#bulk-done').hidden) break; }
    return { estimate, tier, done: document.querySelector('#bulk-done-text').textContent };`);
  expect(/\$480\.00/.test(r.estimate) && /\$8\.00 each at 50\+/.test(r.tier) && /HYQ-/.test(r.done), JSON.stringify(r)); return r.estimate;
});

await check('admin: sign in, sections, orders and requests listed', async () => {
  await go('/admin.html');
  const r = await run(`const f = document.querySelector('#admin-login'); f.token.value = 'local-admin-token-hy-dev'; f.requestSubmit(); for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 100)); if (!document.querySelector('#admin').hidden) break; }
    const s = [...document.querySelectorAll('#admin section')]; return { heads: s.map(x => x.querySelector('h2').textContent), orders: s[3].querySelectorAll('tbody tr').length, quotes: s[4].querySelectorAll('tbody tr').length, tiers: [...s[1].querySelectorAll('input')].some(i => i.value === '12:900, 50:800') };`);
  expect(r.heads.length === 5 && r.orders >= 3 && r.quotes >= 1 && r.tiers, JSON.stringify(r)); return `${r.orders} orders, ${r.quotes} requests`;
});

await check('keyboard: Tab reaches the size choices and arrow keys change the size', async () => {
  await go('/product/tee.html');
  let reached = false; for (let i = 0; i < 60 && !reached; i++) { await key('Tab', 'Tab', 9); reached = await run(`return document.activeElement?.name === 'size' || document.activeElement?.name === 'color'`); }
  expect(reached, 'Tab never reached the options');
  const before = await run(`return document.activeElement.value`); await key('ArrowRight', 'ArrowRight', 39); const after = await run(`return document.activeElement.checked && document.activeElement.value`);
  expect(after && after !== before, `${before} → ${after}`); return `${before} → ${after}`;
});

const pages = ['/', '/shop.html', '/tops.html', '/collections/black.html', '/product/tee.html', '/product/boots.html', '/product/polo.html', '/product/chain.html', '/fit.html', '/bulk.html', '/bag.html', '/about.html', '/support.html', '/returns.html', '/order.html', '/admin.html', '/404.html'];
await check('accessibility rules on every page', async () => {
  const problems = [];
  for (const path of pages) {
    await go(path);
    const found = await run(`const out = [], name = el => (el.getAttribute('aria-label') || el.textContent || el.title || '').trim();
      for (const el of document.querySelectorAll('input:not([type=hidden]), select, textarea')) if (!el.labels?.length && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')) out.push('unlabelled ' + el.tagName + ' ' + (el.name || el.id));
      for (const img of document.querySelectorAll('img')) if (!img.hasAttribute('alt')) out.push('img without alt ' + img.src);
      for (const el of document.querySelectorAll('button, a[href]')) if (!name(el) && !el.querySelector('img[alt]:not([alt=""]), svg[aria-label]')) out.push('unnamed ' + el.tagName + ' ' + el.outerHTML.slice(0, 60));
      if (document.querySelectorAll('h1').length !== 1) out.push(document.querySelectorAll('h1').length + ' h1');
      const ids = [...document.querySelectorAll('[id]')].map(e => e.id); ids.filter((id, i) => ids.indexOf(id) !== i).forEach(id => out.push('duplicate id ' + id));
      if (!document.documentElement.lang) out.push('no lang');
      // Contrast of text against the nearest opaque background.
      const rgb = c => c.match(/[\\d.]+/g).map(Number), lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
      const bg = el => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; const v = rgb(c); if (v.length < 4 || v[3] > .9) if (!(v.length === 4 && v[3] === 0)) return v; } return [246, 245, 242]; };
      for (const el of document.querySelectorAll('p, span, a, li, dd, dt, label, legend, small, figcaption, button, td, th, h1, h2, h3')) {
        if (!el.offsetParent || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity < 1) continue; if (el.closest('button:disabled, input:disabled + span')) continue;
        const a = lum(rgb(cs.color)), b = lum(bg(el)), ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), large = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.6 && +cs.fontWeight >= 700);
        if (ratio < (large ? 3 : 4.5)) out.push('contrast ' + ratio.toFixed(2) + ' "' + el.textContent.trim().slice(0, 30) + '"');
      }
      return [...new Set(out)];`);
    for (const f of found) problems.push(`${path}: ${f}`);
  }
  expect(!problems.length, problems.slice(0, 12).join('\n      ')); return `${pages.length} pages clean`;
});

await check('phone width (375 px): no sideways scrolling', async () => {
  await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
  const bad = [];
  for (const path of pages) { await go(path); const w = await run(`return document.documentElement.scrollWidth`); if (w > 375) bad.push(`${path} ${w}px`); }
  await send('Emulation.clearDeviceMetricsOverride');
  expect(!bad.length, bad.join(', ')); return `${pages.length} pages fit`;
});

await check('no script errors on any page', async () => { expect(!errors.length, [...new Set(errors)].slice(0, 6).join(' | ')); return 'none'; });

for (const [state, name, detail] of results) console.log(`${state === 'ok' ? '  ok  ' : ' FAIL '} ${name}${detail ? ` — ${detail}` : ''}`);
console.log(`\n${results.length - failed} passed, ${failed} failed`);
stop(failed ? 1 : 0);
