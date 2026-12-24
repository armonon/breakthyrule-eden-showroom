// A page kept open for trying effects by hand: serves this checkout on --port (default 8941), opens BREAKLINE headless,
// starts a match with everyone standing still, then runs every <dir>/*.js it finds (as the body of an async function
// with G = breakline, C = breaklineCtx, P = G.P), writing <name>.out and, if the code returns { shot: true } or the
// file name ends in .shot.js, <name>.jpg. Write 'quit.js' to stop. `reload.js` reloads the page (after code changes).
//   node tools/breakline/fx-repl.mjs <dir> [--port=8941] [--phone] [--query=..]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url)), args = process.argv.slice(2), dir = args.find(a => !a.startsWith('--'));
const opt = (k, d) => args.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, phone = args.includes('--phone');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const server = http.createServer((q, r) => { const p = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0])));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
await new Promise(r => server.listen(+opt('port', 8941), '127.0.0.1', r));
const page = await openPage({ width: phone ? 844 : 1280, height: phone ? 390 : 800, deviceScaleFactor: phone ? 2 : 1, mobile: phone, flags: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const q = opt('query', ''), url = `http://127.0.0.1:${server.address().port}/breakline.html?map=${opt('map', 'nuapple')}${q ? '&' + q : ''}`;
const run = js => page.evaluate(`(async () => { const G = breakline, C = breaklineCtx, P = G.P; ${js} })()`);
async function boot() {
  await page.goto(url);
  for (let i = 0; i < 120; i++) { await sleep(500); if (await page.evaluate('!!(window.breakline && window.breakline.start)').catch(() => false)) break; }
  await page.evaluate('window.breaklineBodies ? window.breaklineBodies.loading.then(() => window.breaklineBodies.ready()) : null'); await page.evaluate('breaklineCtx.gunsReady');
  await run(`G.start({ size: 4, flag: false, recharge: false, keys: {}, aimToggle: false, autoFire: false, replay: false }); G.skip(0);`);
  for (let i = 0; i < 40; i++) { await sleep(500); if (await page.evaluate('!!breakline.form?.().shown').catch(() => false)) break; }
  await run(`window.__put = (f, x, y, z, yaw) => { f.launch = null; if (f.ctl) { f.ctl.reset({ x, y, z, yaw, nextTick: f.ctl.tick }); f.ctlReset = true; } f.x = x; f.y = y; f.z = z; f.vx = f.vy = f.vz = 0; f.yaw = yaw; f.px = x; f.py = y; f.pz = z; };
    window.__me = (x, y, z, yaw, pitch = 0) => { __put(G.me, x, y, z, yaw); G.look(yaw, pitch); G.sim(.2); __put(G.me, x, y, z, yaw); G.look(yaw, pitch); };
    window.__gun = kind => { G.me.weapons[0] = { ...G.me.weapons[0], kind, mag: C.WEAPONS[kind].mag, reloading: 0, cool: 0 }; G.me.slot = 0; };
    window.__wait = ms => new Promise(r => setTimeout(r, ms));
    for (const f of G.fighters) if (f.bot) { f.brain.think = () => {}; f.brain.B.wantX = f.brain.B.wantZ = 0; f.brain.B.fire = false; } G.timer = 999; G.pause(false); G.sim(4); G.timer = 999;
    let i = 0; for (const f of G.fighters) if (f !== G.me) __put(f, f.team ? 26 : -26, 0, -3 + (i++ % 4) * 2, 0); __me(-10, 0, 0, Math.PI / 2, .02);`);
  console.log('ready', url, page.problems.slice(-5).join(' | '));
}
await boot();
for (;;) {
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort();
  for (const f of files) {
    const full = path.join(dir, f), name = f.replace(/(\.shot)?\.js$/, ''), code = fs.readFileSync(full, 'utf8'); fs.unlinkSync(full);
    if (f === 'quit.js') { await page.close(); server.close(); process.exit(0); }
    if (f === 'reload.js') { page.problems.length = 0; await boot(); fs.writeFileSync(path.join(dir, 'reload.out'), 'ready ' + page.problems.join('\n')); continue; }
    let res; try { res = await run(code); } catch (e) { res = 'ERROR ' + e.message; }
    if (f.endsWith('.shot.js') || res?.shot) await page.shot(path.join(dir, name + '.jpg'));
    fs.writeFileSync(path.join(dir, name + '.out'), JSON.stringify(res ?? null, null, 1) + (page.problems.length ? '\nPROBLEMS:\n' + page.problems.splice(0).join('\n') : ''));
  }
  await sleep(150);
}
