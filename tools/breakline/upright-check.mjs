// node tools/breakline/upright-check.mjs <out>: phones held upright (and sideways): no button covers a readout or
// another button, everything stays on the screen, in play and with each of the panels that come and go. About a minute.
import path from 'node:path';
import fs from 'node:fs';
import { serve } from './serve.mjs';
const out = process.argv[2] || 'reports/breakline-upright'; fs.mkdirSync(out, { recursive: true });
const { page, sleep, close } = await serve({ phone: true });
const run = js => page.evaluate(`(async () => { ${js} })()`);
let failed = 0; const ok = (name, pass, more = '') => { if (!pass) failed++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${more ? ' · ' + more : ''}`); };
setTimeout(() => { console.log('FAIL the check ran out of time (is the machine overloaded?)'); process.exit(1); }, 105000).unref();
const SIZES = [[320, 568], [375, 553], [360, 640], [390, 664], [390, 844], [430, 932], [844, 390], [667, 375]]   // 375×553 and 390×664: iPhones with Safari's bars showing;
const size = async (w, h) => { await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true }); await sleep(300); };
for (let i = 0; i < 100 && await run(`return document.getElementById('play').disabled;`); i++) await sleep(200);
await size(390, 844); await page.shot(path.join(out, 'menu-390x844.jpg'));
await run(`breakline.start(); breakline.pause(false); breakline.sim(8); return 0;`); await sleep(400);
// What a player must always be able to read, and what comes and goes.
const READ = ['#vitals', '#vital-nums', '#weapon', '#w-ammo', '#topbar', '#feed'], PANELS = ['#bay', '#recap', '#announces', '#coach', '#killline', '#medals', '#banner', '#toast', '#range', '#prompt', '#spectate'];
const measure = () => run(`
  const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const seen = e => { if (!e || !e.getClientRects().length) return false; for (let n = e; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity < .05) return false; } return true; };
  const tb = [...document.querySelectorAll('#bl-touch .tb')].filter(seen).map(e => [e.className.split(' ')[1], ...box(e)]);
  const read = ${JSON.stringify([...READ, ...PANELS])}.map(s => [s, document.querySelector(s)]).filter(([, e]) => seen(e) && e.textContent.trim()).map(([s, e]) => [s, ...box(e)]);
  const st = document.querySelector('#bl-touch .tstick'); const stick = ['stick', ...box(st)], hits = [], off = [];
  const round = ([, l, t, r, b]) => [(l + r) / 2, (t + b) / 2, (r - l) / 2];
  for (const a of tb) { const [x, y, r] = round(a);
    if (a[1] < 0 || a[2] < 0 || a[3] > innerWidth || a[4] > innerHeight) off.push(a[0]);
    for (const b of read) { const dx = Math.max(b[1] - x, 0, x - b[3]), dy = Math.max(b[2] - y, 0, y - b[4]); if (Math.hypot(dx, dy) < r - 1) hits.push(a[0] + '/' + b[0]); }
    for (const c of [...tb, stick]) if (c[0] > a[0]) { const [u, v, q] = round(c); if (Math.hypot(u - x, v - y) < r + q - 1) hits.push(a[0] + '/' + c[0]); } }
  for (const b of read) if (b[1] < -1 || b[2] < -1 || b[3] > innerWidth + 1 || b[4] > innerHeight + 1) off.push(b[0]);
  return { hits, off, small: tb.filter(a => a[3] - a[1] < 40).map(a => a[0]), read };`);
const line = m => JSON.stringify({ hits: m.hits, off: m.off, small: m.small }), clean = m => !m.hits.length && !m.off.length && !m.small.length;
// Every panel that comes and goes, shown in turn with a long text of its own kind.
const LONG = { bay: '<div class="kit"><small>YOU CARRY</small><b>STINGER<i>AUTO</i></b><b>WARDEN<i>SIDEARM</i></b></div><div class="pads"><small>ON THE PADS</small><b>LANCER<i>24 M</i></b><b class="power">HALFLIGHT<i>40 M</i></b></div>',
  coach: '<small>TIP</small><p><kbd>SWAP</kbd> or the wheel: your <b>WARDEN</b>. Swapping is faster than reloading.</p>', killline: 'YOU <em>STINGER · HEAD</em> MADAME ORLOVA', medals: '<div class="medal"><i></i>DOUBLE KILL</div>',
  toast: 'PICKED UP HALFLIGHT', prompt: 'HOLD USE TO TAKE THE FLAG', spectate: 'WATCHING MADAME ORLOVA' };
for (const [w, h] of SIZES) {
  await size(w, h); await run(`breakline.sim(.1); return 0;`); const m = await measure(); await page.shot(path.join(out, `play-${w}x${h}.jpg`));
  ok(`${w}×${h}: nothing covers a readout or a button`, clean(m), line(m));
  if (process.env.SHOW) console.log(JSON.stringify(m.read.map(r => r.map(v => typeof v === 'number' ? Math.round(v) : v))));
  if (w > h) continue;   // sideways: feel-check.mjs
  const bad = [];
  for (const [id, html] of Object.entries(LONG)) {
    await run(`const e = document.getElementById('${id}'); e.dataset.was = e.innerHTML; e.innerHTML = ${JSON.stringify(html)}; e.style.cssText = 'opacity:1;visibility:visible;transition:none'; return 0;`);
    const n = await measure(); await run(`const e = document.getElementById('${id}'); e.innerHTML = e.dataset.was; e.style.cssText = ''; return 0;`);
    const own = n.hits.filter(x => x.endsWith('#' + id)).concat(n.off.filter(x => x === '#' + id).map(x => x + ' off screen')); if (own.length) bad.push(...own);
    const b = n.read.find(r => r[0] === '#' + id); if (!b) bad.push(id + ' not shown'); else if (id !== 'spectate' && b[1] < w / 2 + 14 && b[3] > w / 2 - 14 && b[2] < h / 2 + 14 && b[4] > h / 2 - 14) bad.push(id + ' over the crosshair');
  }
  ok(`${w}×${h}: the panels that come and go are clear too`, !bad.length, bad.join(' '));
}
// Real moments, for the eye: the launch bay, a death with its recap, the range.
await size(390, 664);
await run(`breakline.start(); breakline.pause(false); breakline.sim(1.5); return 0;`); await sleep(3000); let m = await measure(); ok('the launch bay', clean(m), line(m)); await page.shot(path.join(out, 'bay.jpg'));
await run(`breakline.sim(6); const me = breakline.me; let i = 0; while (me.alive && i++ < 900) breakline.sim(.1); return me.alive;`); await sleep(300); m = await measure(); ok('after you fall', clean(m), line(m)); await page.shot(path.join(out, 'fallen.jpg'));
await size(360, 640); await run(`breakline.start(); breakline.pause(false); breakline.sim(8); document.getElementById('announces').innerHTML = ''; for (let i = 0; i < 2; i++) { const d = document.createElement('div'); d.className = 'announce'; d.style.animation = 'none'; d.textContent = 'LAST ONE STANDING · 1 V 3'; document.getElementById('announces').append(d); } return 0;`);
m = await measure(); ok('two announcements at 360', clean(m), line(m)); await page.shot(path.join(out, 'announce.jpg'));
ok('no page errors', !page.problems.filter(p => !/^warning/.test(p)).length, JSON.stringify(page.problems).slice(0, 300));
await close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
