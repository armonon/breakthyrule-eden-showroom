// The player's real movement on the Nu Apple map:  node tools/breakline/map-moves.mjs
// Walks the stair, climbs the crates, passes under the walkway, vaults the arcade counter, and throws grenades at
// the deck from above and below.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url));
const server = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': /\.(m?js)$/.test(p) ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : p.endsWith('.css') ? 'text/css' : p.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const page = await openPage({ width: 640, height: 400 });
await page.goto(`http://127.0.0.1:${server.address().port}/breakline.html?map=nuapple`);
for (let i = 0; i < 120; i++) { await sleep(500); if (await page.evaluate('!!window.breakline?.start').catch(() => false)) break; }
const out = await page.evaluate(`(() => {
  const G = breakline; G.start({ size: 2, flag: false }); G.skip(0); G.sim(2);
  for (const f of G.fighters.slice(1)) { f.brain = { think() { f.wantFire = f.wantMelee = f.wantJump = false; f.wantFrag = null; }, B: { wantX: 0, wantZ: 0, memory: new Map(), path: [] } }; }
  const c = () => G.controller(), at = () => { const p = c().readPose(); return { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2) }; };
  const put = (x, z, yaw, y = 0) => { G.P.keys.clear(); G.P.edges = 0; c().reset({ x, z, y, yaw, nextTick: c().tick }); G.look(yaw, 0); G.sim(.3); };
  const hold = (secs, ...keys) => { for (const k of keys) G.P.keys.add(k); G.sim(secs); G.P.keys.clear(); };
  const jump = secs => { G.P.edges |= 1; G.P.keys.add(' '); G.P.keys.add('w'); G.sim(.15); G.P.keys.delete(' '); G.sim(secs); G.P.keys.clear(); G.sim(.5); return at(); };
  const R = {};
  put(-19.5, 11, Math.PI / 2); hold(2, 'w'); R.stair = at();
  put(-3.7, 15.6, Math.PI); hold(.25, 'w'); const a = jump(.5), b = jump(.6); R.crates = [a, b, jump(.6), jump(.6)];
  put(-8, 7.5, 0); hold(1.6, 'w'); R.under = at();
  put(-8, 10.4, 0); R.underJump = jump(.5);
  put(-13, -11.8, Math.PI); hold(.2, 'w'); R.vault = jump(.6);
  const throwFrom = (x, z, y, yaw, pitch) => { put(x, z, yaw, y); G.look(yaw, pitch); G.sim(.1); const me = G.fighters[0]; me.frags = 1; G.P.fragPressed = true; let low = 9, high = -9, n = 0; for (let i = 0; i < 120; i++) { G.tick(); const g = G.nades()[0]; if (!g) continue; n++; low = Math.min(low, g[1]); high = Math.max(high, g[1]); } return { low: +low.toFixed(2), high: +high.toFixed(2), n }; };
  R.nadeOnDeck = throwFrom(-12.8, 11, 3, Math.PI / 2, -.9);
  R.nadeUnderDeck = throwFrom(-8, 11, 0, Math.PI / 2, 1.2);
  return R;
})()`);
console.log(JSON.stringify(out));
const last = out.crates.at(-1), checks = {
  'stair reaches the walkway': out.stair.y > 2.9,
  'crates reach the walkway': out.crates.some(p => p.y > 2.9 && p.z < 12.7),
  'walks under the walkway': out.under.y < .1 && out.under.z > 12,
  'a jump under it stays under': out.underJump.y < 1,
  'vaults the arcade counter': out.vault.z < -15.2 && out.vault.y < .1,
  'a grenade lands on the deck': out.nadeOnDeck.low > 3,
  'a grenade stays under the deck': out.nadeUnderDeck.high < 2.7,
};
for (const [k, v] of Object.entries(checks)) console.log(v ? 'ok  ' : 'FAIL', k);
const errors = page.problems.filter(p => /^(EXC|error)/.test(p)); if (errors.length) console.log(errors.slice(0, 4));
await page.close(); server.close(); process.exit(Object.values(checks).every(Boolean) && !errors.length ? 0 : 1);
