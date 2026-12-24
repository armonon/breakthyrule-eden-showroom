// SHAKE IT UP in a real browser: starts a match on the map, takes pictures from fixed spots, breaks the floor, brings a
// wing down, sets off a quake, plays bots for a while, and fails on any page error. Uses the installed Playwright and
// software rendering, so it runs where there is no graphics card.
//   node tools/breakline/shake-shots.mjs <out> [--only=street,hole,...] [--phone] [--size=960x540] [--query=post=low]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url)), args = process.argv.slice(2), out = args.find(a => !a.startsWith('--')) || 'shake-shots', opt = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const only = opt('only', '').split(',').filter(Boolean), phone = args.includes('--phone'), [w, h] = opt('size', phone ? '844x390' : '960x540').split('x').map(Number);
const { chromium } = createRequire(import.meta.url)('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const p = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0]))); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone })).newPage(), errors = [];
page.on('pageerror', e => errors.push('page: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/404|Failed to load resource|ERR_/.test(m.text())) errors.push(m.text().slice(0, 400)); });
const t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);
await page.goto(`http://127.0.0.1:${server.address().port}/breakline.html?map=${opt('map', 'shake')}&adapt=0&${opt('query', 'post=low')}`);
await page.waitForFunction('window.breakline?.mapReady', null, { timeout: 90000 }); log('map ready');
const shot = async name => { await page.screenshot({ path: `${out}/${name}.png`, timeout: 60000 }); log(name); }, want = n => !only.length || only.includes(n), run = f => page.evaluate(f), frames = n => page.evaluate(n => new Promise(r => { const f = () => n-- > 0 ? requestAnimationFrame(f) : r(); f(); }), n);
const view = async (name, cam) => { if (!want(name)) return; await page.evaluate(c => { breakline.freeCam = c; }, cam); await frames(2); await shot(name); };
if (want('menu')) await shot('menu');
await run(() => { breakline.start({ volume: 0, size: 4, difficulty: 'normal', coach: false }); breakline.skip(.1); breakline.sim(3); breakline.pause(true); document.getElementById('pause').hidden = true; document.body.classList.remove('in-menu'); }); log('match', JSON.stringify(await run(() => (breaklineCtx.arena.shake?.stats() || {}))));
await view('street', [-20, 1.7, 9, 0, 1.4, -4, 78]); await view('well', [-8, 1.7, 3.2, 1, 6, 0, 78]); await view('emporium', [-19, 7.7, 5, 2, 7, -4, 78]); await view('above', [-26, 24, 26, 0, 3, 0, 50]); await view('stairs', [-21, 1.7, -11, -8, 5, -16, 78]);
if (want('eyes')) { await run(() => { breakline.freeCam = null; }); await frames(3); await shot('eyes'); }
if (want('hole')) { await run(() => { const W = breaklineCtx.L.world; W.blast(-12, 5.9, 2.5, 1.7, 600); for (let n = 0; n < 9; n++) { const r = W.ray([], -8, 1.6, 2, -.97, .02, -.25 + n * .06); if (r.box?.cell) W.hurt(r.box.cell, 60, .5); } breakline.sim(.6); breakline.freeCam = [-8.5, 1.5, 6, -12, 4.6, 2, 70]; }); await frames(8); await shot('hole'); }
if (want('shoot')) { await run(() => { const f = breakline.me; f.ctl.reset({ x: -13.5, y: 0, z: 2.2, yaw: 1.9, pitch: 0, nextTick: f.ctl.tick }); breakline.freeCam = null; breakline.look(Math.PI - .42, .06); f.weapons[f.slot] = { ...f.weapons[f.slot], kind: 'breach', mag: 6, reloading: 0, cool: 0 }; breaklineCtx.setViewGun?.('breach'); breakline.sim(.5); breakline.sim(.02, { fireHeld: true, firePressed: true }); breakline.P.fireHeld = false; }); fs.writeFileSync(`${out}/shoot.png`, Buffer.from((await page.evaluate(() => new Promise(r => requestAnimationFrame(() => r(breaklineCtx.renderer.domElement.toDataURL('image/png')))))).split(',')[1], 'base64')); log('shoot (the canvas alone, in the frame of the shot)'); }
if (want('hammer')) { await run(() => { const f = breakline.me; f.alive = true; f.health = 100; f.weapons[f.slot] = { ...f.weapons[f.slot], kind: 'downbeat', mag: 12, reserve: 0, reloading: 0, cool: 0 }; breakline.freeCam = null; breaklineCtx.setViewGun('downbeat'); document.body.classList.remove('in-menu'); }); await frames(4); await shot('hammer'); await run(() => { breakline.look(-1.6, -.5); breakline.sim(.05, { fireHeld: true, firePressed: true }); breakline.P.fireHeld = false; }); await frames(1); await shot('hammer-blow'); }
if (want('fall')) { await run(() => { const W = breaklineCtx.L.world; for (const [x, z] of [[-3.5, -3.5], [-9.5, -3.5], [-3.5, -10.5], [-9.5, -10.5], [-16, -3.5], [-16, -10.5]]) W.fill(x - .5, x + .5, z - .5, z + .5, 0, 5.5, 0); W.unsettled = true; breakline.freeCam = [-15.5, 10.5, 1.5, -8, 3, -8, 80]; breakline.sim(.5); }); await frames(3); await shot('fall'); await run(() => breakline.sim(1.2)); await frames(20); await shot('rubble'); }
if (want('quake')) { await run(() => { breakline.shake.v = 1e6; breakline.freeCam = null; breakline.sim(3.4); }); await frames(4); await shot('quake'); }
if (want('play')) { await run(() => { breakline.freeCam = null; breakline.autoplay(true); breakline.start({ volume: 0 }); }); const t = Date.now(), s = []; while (Date.now() - t < 12000) { await run(() => breakline.sim(4)); await frames(2); s.push(await run(() => { const p = breakline.state(); return `${p.phase}${p.round}`; })); } log('play', [...new Set(s)].join(' '), JSON.stringify(await run(() => (breaklineCtx.arena.shake?.stats() || {})))); await shot('play'); }
log('perf', JSON.stringify(await run(() => { const p = breakline.perf(); return { calls: p.calls, tris: p.tris, spikes: p.spikes?.slice(-2) }; })));
await browser.close(); server.close(); console.log(errors.length ? 'ERRORS\n' + [...new Set(errors)].join('\n') : 'no page errors'); process.exit(errors.length ? 1 : 0);
