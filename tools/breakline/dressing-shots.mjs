// Pictures of Nu Apple from fixed spots, for before/after comparisons of the map's look:
//   node tools/breakline/dressing-shots.mjs <out> [--phone] [--base=origin/main] [--query=a=1&b=2]
// --only=street-north,arcade takes just those spots. --base serves every file that differs from that git revision as it is there (git show), so the same script, run
// once with --base and once without, shows the map before and after a change from identical spots.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url)), args = process.argv.slice(2), out = args.find(a => !a.startsWith('--')) || 'dressing-shots';
const opt = (k, d) => args.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d, phone = args.includes('--phone'), base = opt('base', '');
fs.mkdirSync(out, { recursive: true });
const git = (...a) => execFileSync('git', a, { cwd: root, maxBuffer: 1 << 28 });
// Files that differ from the base (committed or not), and files that are new since it (served as missing).
const changed = new Set(base ? String(git('diff', '--name-only', base)).split('\n').filter(Boolean) : []);
const added = new Set(base ? String(git('ls-files', '--others', '--exclude-standard')).split('\n').filter(Boolean) : []);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.rad': 'application/octet-stream' };
const server = http.createServer((q, r) => {
  const rel = decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, ''), p = path.normalize(path.join(root, rel));
  const head = () => r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' });
  if (!p.startsWith(root)) { r.writeHead(404).end(); return; }
  if (added.has(rel)) { r.writeHead(404).end(); return; }
  if (changed.has(rel)) { try { const body = git('show', `${base}:${rel}`); head(); r.end(body); } catch { r.writeHead(404).end(); } return; }
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404).end(); return; }
  head(); fs.createReadStream(p).pipe(r);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const page = await openPage({ width: phone ? 844 : 1280, height: phone ? 390 : 800, deviceScaleFactor: phone ? 2 : 1, mobile: phone, flags: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const q = opt('query', '');
await page.goto(`http://127.0.0.1:${server.address().port}/breakline.html?map=nuapple${q ? '&' + q : ''}`);
for (let i = 0; i < 120; i++) { await sleep(500); if (await page.evaluate('!!(window.breakline && window.breakline.start)').catch(() => false)) break; }
await page.evaluate('window.breaklineBodies ? window.breaklineBodies.loading.then(() => window.breaklineBodies.ready()) : null');
await page.evaluate('breakline.start({ size: 1 }); breakline.skip(0)');
for (let i = 0; i < 60; i++) { await sleep(500); if (await page.evaluate('!!breakline.form?.().shown').catch(() => false)) break; }
const pre = opt('eval', ''); if (pre) console.log(await page.evaluate(pre));
await sleep(1500);
// [name, x, y, z, yaw, pitch] stands the player there; [name, 'cam', x, y, z, lx, ly, lz, fov] uses the free camera.
const SPOTS = [
  ['deck-out', -25.6, 1.8, -2.6, -Math.PI / 2, .1], ['deck-west', -24.6, 1.8, 0, Math.PI / 2, .06], ['deck-up', -24.6, 1.8, 1.2, Math.PI * .9, .55],
  ['street-north', 0, 0, -9, Math.PI, .12], ['street-south', 2, 0, 9, 0, .14], ['street-bay', -17, 0, 0, Math.PI / 2, .16],
  ['arcade', -9, 0, -13.6, -Math.PI / 2, .05], ['walkway', -8, 3.0, 11, Math.PI * .75, .02], ['tower', -4.8, 0, -4.8, Math.PI, .02],
  ['signs-north', 'cam', 0, 2.2, 6, 0, 7.6, -17, 70], ['above', 'cam', -30, 20, 22, 0, 2, 0, 55], ['roofs-east', 'cam', 14, 9.5, 2, 26, 7.5, 10, 65],
];
// --cam=name:x,y,z,lx,ly,lz,fov;name2:... adds free-camera spots of your own.
for (const c of opt('cam', '').split(';').filter(Boolean)) { const [n, v] = c.split(':'); SPOTS.push([n, 'cam', ...v.split(',').map(Number)]); }
const only = opt('only', '').split(',').filter(Boolean);
for (const s of SPOTS.filter(s => !only.length || only.includes(s[0]))) {
  if (s[1] === 'cam') await page.evaluate(`(() => { breakline.freeCam = ${JSON.stringify(s.slice(2))}; })()`);
  else {
    const [, x, y, z, yaw, pitch] = s;
    await page.evaluate(`(() => { breakline.freeCam = null; const g = breakline; for (const f of g.fighters) if (f.bot) { f.brain.think = () => {}; } g.pause(false); const m = g.me; m.launch = null; if (m.ctl) { m.ctl.reset({ x: ${x}, y: ${y}, z: ${z}, yaw: ${yaw}, nextTick: m.ctl.tick }); m.ctlReset = true; } m.x = ${x}; m.y = ${y}; m.z = ${z}; m.vx = m.vz = m.vy = 0; breakline.look(${yaw}, ${pitch}); })()`);
    await page.evaluate('breakline.sim(0.3)'); await page.evaluate(`(() => { const m = breakline.me; m.x = ${x}; m.y = ${y}; m.z = ${z}; breakline.look(${yaw}, ${pitch}); })()`);
  }
  await sleep(900);
  await page.shot(path.join(out, s[0] + '.jpg')); console.log(s[0]);
}
const info = await page.evaluate('JSON.stringify({ form: breakline.form?.(), light: breaklineCtx.light?.(), perf: breakline.perf?.() })').catch(() => '{}');
fs.writeFileSync(path.join(out, 'info.json'), JSON.stringify({ ...JSON.parse(info), problems: page.problems }));
if (page.problems.length) console.log('console:\n' + [...new Set(page.problems)].join('\n').slice(0, 6000));
await page.close(); server.close(); process.exit(0);
