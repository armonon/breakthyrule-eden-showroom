// Takes the street's pictures from fixed spots: node tools/breakline/street-shots.mjs <out> [--phone] [--thermal]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url)), args = process.argv.slice(2), out = args.find(a => !a.startsWith('--')) || 'street-shots', phone = args.includes('--phone'); fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const server = http.createServer((q, r) => { const p = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0]))); if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const page = await openPage({ width: phone ? 844 : 1280, height: phone ? 390 : 800, deviceScaleFactor: phone ? 2 : 1, mobile: phone, flags: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
await page.goto(`http://127.0.0.1:${server.address().port}/breakline.html?map=nuapple`);
for (let i = 0; i < 120; i++) { await sleep(500); if (await page.evaluate('!!(window.breakline && window.breakline.start)').catch(() => false)) break; }
await page.evaluate('window.breaklineBodies ? window.breaklineBodies.loading.then(() => window.breaklineBodies.ready()) : null');
await page.evaluate('breakline.start({ size: 1 }); breakline.skip(0)'); await sleep(2500);
// [name, x, y, z, yaw, pitch]
const SPOTS = args.includes('--thermal') ? [['thermal-north', 0, 0, -9, Math.PI, 0.05], ['thermal-south', 2, 0, 9, 0, 0.05]] : [['landing', -16.2, 0, -3, Math.PI / 2, -.02], ['landing-east', 16.2, 0, 3, -Math.PI / 2, -.02], ['street-north', 0, 0, -9, Math.PI, 0.08], ['street-south', 2, 0, 9, 0, 0.1], ['street-bay', -17, 0, 0, Math.PI / 2, .1], ['balcony', -8, 3.0, 11, Math.PI * .75, -.05], ['balcony-wall', -6, 3.0, 10.4, 0, .05], ['planter', -13, 0, -6.4, -Math.PI / 2, -.15]];
for (const [name, x, y, z, yaw, pitch] of SPOTS) {
  await page.evaluate(`(() => { const g = breakline; for (const f of g.fighters) if (f.bot) { f.brain.think = () => {}; } g.pause(false); const m = g.me; m.x = ${x}; m.y = ${y}; m.z = ${z}; m.vx = m.vz = m.vy = 0; breakline.look(${yaw}, ${pitch}); })()`);
  await page.evaluate('breakline.sim(0.3)'); await page.evaluate(`(() => { const m = breakline.me; m.x = ${x}; m.y = ${y}; m.z = ${z}; breakline.look(${yaw}, ${pitch}); })()`); await sleep(700);
  if (args.includes('--thermal')) { await page.evaluate(`(() => { const m = breakline.me; const i = m.weapons.findIndex(w => w && /halflight/i.test(JSON.stringify([w.kind, w.id, w.name]))); if (i >= 0) m.slot = i; else { m.weapons[1] = Object.assign({}, m.weapons[1], { kind: 'halflight' }); m.slot = 1; } breakline.P.aim = true; breakline.sim(1.5); m.x = ${x}; m.y = ${y}; m.z = ${z}; breakline.look(${yaw}, ${pitch}); breakline.P.aim = true; })()`); await sleep(1200); }
  await page.shot(path.join(out, name + '.jpg')); console.log(name);
}
await page.close(); server.close(); process.exit(0);
