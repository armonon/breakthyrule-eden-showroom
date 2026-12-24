// Pictures of BREAKLINE's guns, hands, fighters and effects from fixed set-ups, for before/after comparisons:
//   node tools/breakline/fx-shots.mjs <out> [--phone] [--base=origin/main] [--port=8940] [--only=guns,fire,nade,hits,fighters] [--query=a=1]
// guns: every gun at the hip and aimed; fire: a held burst; nade: a grenade going off; hits: bullet hits on four
// materials; fighters: enemies at 5, 20 and 40 m. --base serves every file that differs from that git revision as it is
// there, so one script shows before and after. Prints page errors at the end and exits 1 if there were any.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url)), args = process.argv.slice(2), out = args.find(a => !a.startsWith('--')) || 'fx-shots';
const opt = (k, d) => args.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, phone = args.includes('--phone'), base = opt('base', '');
const only = opt('only', 'guns,fire,nade,hits,fighters').split(',');
fs.mkdirSync(out, { recursive: true });
const git = (...a) => execFileSync('git', a, { cwd: root, maxBuffer: 1 << 28 });
const changed = new Set(base ? String(git('diff', '--name-only', base)).split('\n').filter(Boolean) : []);
const added = new Set(base ? String(git('ls-files', '--others', '--exclude-standard')).split('\n').filter(Boolean) : []);
for (const f of base ? String(git('diff', '--name-only', '--diff-filter=A', base)).split('\n').filter(Boolean) : []) added.add(f);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const server = http.createServer((q, r) => {
  const rel = decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, ''), p = path.normalize(path.join(root, rel));
  const head = () => r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
  if (!p.startsWith(root) || added.has(rel)) { r.writeHead(404).end(); return; }
  if (changed.has(rel)) { try { const body = git('show', `${base}:${rel}`); head(); r.end(body); } catch { r.writeHead(404).end(); } return; }
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404).end(); return; }
  head(); fs.createReadStream(p).pipe(r);
});
await new Promise(r => server.listen(+opt('port', 0), '127.0.0.1', r));
const page = await openPage({ width: phone ? 844 : 1280, height: phone ? 390 : 800, deviceScaleFactor: phone ? 2 : 1, mobile: phone, flags: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const q = opt('query', '');
await page.goto(`http://127.0.0.1:${server.address().port}/breakline.html?map=nuapple${q ? '&' + q : ''}`);
for (let i = 0; i < 120; i++) { await sleep(500); if (await page.evaluate('!!(window.breakline && window.breakline.start)').catch(() => false)) break; }
await page.evaluate('window.breaklineBodies ? window.breaklineBodies.loading.then(() => window.breaklineBodies.ready()) : null');
await page.evaluate('breaklineCtx.gunsReady');
const run = js => page.evaluate(`(async () => { const G = breakline, C = breaklineCtx, P = G.P; ${js} })()`);
const shot = name => page.shot(path.join(out, name + (phone ? '-phone' : '') + '.jpg')).then(() => console.log(name));
await run(`G.start({ size: 4, flag: false, recharge: false, keys: {}, aimToggle: false, autoFire: false, replay: false }); G.skip(0);`);
for (let i = 0; i < 60; i++) { await sleep(500); if (await page.evaluate('!!breakline.form?.().shown').catch(() => false)) break; }
// Everyone stands where they are put; the round never ends on the clock.
const stand = `window.__put = (f, x, y, z, yaw) => { f.launch = null; if (f.ctl) { f.ctl.reset({ x, y, z, yaw, nextTick: f.ctl.tick }); f.ctlReset = true; } f.x = x; f.y = y; f.z = z; f.vx = f.vy = f.vz = 0; f.yaw = yaw; f.px = x; f.py = y; f.pz = z; };
  for (const f of G.fighters) if (f.bot) { f.brain.think = () => {}; f.brain.B.wantX = f.brain.B.wantZ = 0; f.brain.B.fire = false; } G.timer = 999; G.pause(false);`;
await run(stand); await run('G.sim(4)'); await run(stand);
const me = (x, y, z, yaw, pitch = 0) => run(`__put(G.me, ${x}, ${y}, ${z}, ${yaw}); G.look(${yaw}, ${pitch}); G.sim(.2); __put(G.me, ${x}, ${y}, ${z}, ${yaw}); G.look(${yaw}, ${pitch}); P.fireHeld = false; P.aim = false;`);
// Park the others out of the way (each side in its own bay).
const park = () => run(`let i = 0; for (const f of G.fighters) if (f !== G.me) { __put(f, f.team ? 26 : -26, 0, -3 + (i++ % 4) * 2, 0); f.shield = 70; f.health = 30; }`);
const gun = kind => run(`G.me.weapons[0] = { ...G.me.weapons[0], kind: '${kind}', mag: C.WEAPONS['${kind}'].mag, reloading: 0, cool: 0 }; G.me.slot = 0;`);
const KINDS = await run('return Object.keys(C.WEAPONS)');

if (only.includes('guns')) {
  await park(); await me(-10, 0, 0, Math.PI / 2, .02);
  for (const kind of KINDS) for (const aim of [false, true]) {
    await gun(kind); await run(`P.aim = ${aim};`); await sleep(900);
    await shot(`gun-${kind}-${aim ? 'aimed' : 'hip'}`);
  }
  await run('P.aim = false');
}
if (only.includes('fire')) {
  await park(); await me(-10, 0, 0, Math.PI / 2, .02);
  for (const kind of ['stinger', 'breach', 'halflight']) {
    await gun(kind); await sleep(500);
    await run('P.fireHeld = true'); await sleep(kind === 'stinger' ? 450 : 60);
    // A flash lasts a few frames: freeze the effects on one if the build can (fx.js), else take what comes.
    await run(`C.fx?.hold?.(true)`); await shot(`fire-${kind}`); await run(`C.fx?.hold?.(false)`);
    if (kind === 'stinger') { await sleep(700); await run('P.fireHeld = false'); await sleep(250); await shot('fire-stinger-after'); }
    await run('P.fireHeld = false'); await sleep(1300);
  }
  // Seen from the side: a bot firing down the street at night.
  await run(`const b = G.fighters.find(f => f.team === 1); __put(b, -7.5, 0, 0, -Math.PI / 2); b.brain.B.fire = true; b.weapons[b.slot].mag = 30; window.__b = b;`);
  await me(-8, 0, -1.5, Math.PI / 4, 0);
  await run(`for (let i = 0; i < 30; i++) { C.hooks.emit('fire', __b, __b.weapons[__b.slot], C.WEAPONS[__b.weapons[__b.slot].kind]); const m = __b.fig.muzzle(); C.hooks.emit('shot', __b, m.x - 30, m.y, m.z + (i % 5) * .2, true); await new Promise(r => setTimeout(r, 70)); if (i === 12) C.fx?.hold?.(true); if (i === 12) break; }`);
  await run('G.freeCam = [-12.5, 1.7, -3, -8.2, 1.3, 0, 50]; C.viewRig.visible = false'); await sleep(120); await shot('fire-seen'); await run(`C.fx?.hold?.(false); G.freeCam = null; C.viewRig.visible = true`);
}
if (only.includes('nade')) {
  await park(); await me(-14, 0, 0, Math.PI / 2, .1);
  await run(`G.freeCam = [-14, 2.4, -3.5, -7, 1, 0, 60]; C.viewRig.visible = false; await new Promise(r => setTimeout(r, 150)); C.hooks.emit('explode', -7.5, .3, 0, { radius: 5 });`);
  await sleep(50); await shot('nade-0'); await sleep(180); await shot('nade-1'); await sleep(600); await shot('nade-2'); await sleep(2500); await shot('nade-scorch');
  await run('G.freeCam = null; C.viewRig.visible = true');
}
if (only.includes('hits')) {
  await park();
  // A shop-front wall close up: plaster, wood, glass and brass side by side, then the cobbles.
  await me(-6, 0, -7.2, Math.PI, .0); await sleep(300);
  const hits = `const I = C.impacts, y = 1.55, z = G.me.z - 2.4; let k = 0;
    for (const m of ['plaster', 'wood', 'glass', 'metal']) { const x = G.me.x - 1.2 + k++ * .8; for (let j = 0; j < 4; j++) I.surfaceHit(m, x + (Math.random() - .5) * .3, y + (Math.random() - .5) * .5, z, 0, 0, 1, { lift: .02 }); }`;
  await run(`const r = C.trace ? 0 : 0; ${hits.replace('const I', 'window.__hits = () => { const I')} }; `);
  await run(`const { rayBoxes } = await import('./breakline/arena.js' + (document.querySelector('script[src*="main.js"]')?.src.match(/\\?v=\\w+/)?.[0] || '')); const e = C.eyeOf(G.me), r = rayBoxes(C.L.boxes, e[0], e[1], e[2], 0, 0, -1, 30); window.__wallZ = e[2] - r.t;`).catch(e => console.log('no wall probe', e.message));
  const wz = await run('return window.__wallZ ?? G.me.z - 2.4');
  await me(-6, 0, wz + 2.2, Math.PI, 0);
  await run(`const I = C.impacts, y = 1.5, z = ${wz}; let k = 0; C.fx?.hold?.(false);
    for (const m of ['plaster', 'wood', 'glass', 'metal']) { const x = G.me.x - 1.2 + k++ * .8; for (let j = 0; j < 4; j++) I.surfaceHit(m, x + (Math.random() - .5) * .35, y + (Math.random() - .5) * .6, z, 0, 0, 1, { lift: .02, quiet: true }); }`);
  await sleep(60); await shot('hits-fresh'); await sleep(1500); await shot('hits-settled');
  await me(-6, 0, 0, Math.PI / 2, .55);
  await run(`const I = C.impacts; for (let j = 0; j < 6; j++) I.surfaceHit('cobble', G.me.x + 2 + Math.random() * 1.5, 0, G.me.z + (Math.random() - .5) * 1.5, 0, 1, 0, { quiet: true });`);
  await sleep(60); await shot('hits-ground');
}
if (only.includes('fighters')) {
  await park(); await gun('stinger'); await me(-17, 0, 0, Math.PI / 2, 0);
  await run(`const foes = G.fighters.filter(f => f.team === 1), mates = G.fighters.filter(f => f.team === 0 && f !== G.me);
    __put(foes[0], -12, 0, -1.2, -Math.PI / 2); __put(foes[1], 3, 0, .4, -Math.PI / 2); __put(foes[2], 23, 0, 1.2, -Math.PI / 2); __put(mates[0], -11, 0, 1.6, Math.PI / 2 + .6); G.sim(.3);
    __put(foes[0], -12, 0, -1.2, -Math.PI / 2); __put(foes[1], 3, 0, .4, -Math.PI / 2); __put(foes[2], 23, 0, 1.2, -Math.PI / 2); __put(mates[0], -11, 0, 1.6, Math.PI / 2 + .6);`);
  await sleep(900); await shot('fighters-5-20-40');
  await run('P.aim = true'); await gun('sentry'); await sleep(900); await shot('fighters-aimed'); await run('P.aim = false');
  // Against a pale wall and a dark one, a shield hit and a death.
  await run(`const o = G.fighters.find(f => f.team === 1); C.hooks.emit('shot', G.me, o.x, o.y + 1.2, o.z, false); o.fig.hit?.(true);`); await sleep(40); await shot('fighters-shield-hit');
  await run(`G.kill(G.fighters.indexOf(G.fighters.find(f => f.team === 1)))`); await sleep(700); await shot('fighters-death');
}
const info = await run('return JSON.stringify({ perf: G.perf?.(), programs: C.renderer.info.programs?.length })').catch(() => '{}');
fs.writeFileSync(path.join(out, `info${phone ? '-phone' : ''}.json`), info);
const bad = page.problems.filter(p => !/favicon/.test(p));
console.log(bad.length ? 'PAGE PROBLEMS:\n' + bad.slice(0, 12).join('\n') : 'no page errors');
await page.close(); server.close(); process.exit(bad.length ? 1 : 0);
