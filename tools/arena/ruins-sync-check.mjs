// node tools/arena/ruins-sync-check.mjs [showroomUrl] [outDir]
// Shared ruins over the live socket (ruins-sync.js + server/ruins.mjs): Ada and Bo are in the open match on the same
// server. Ada's grenades and rockets hit the Moon Temple; Bo must see the same cells go and the same strikes. Cleo
// joins afterwards and must replay the same ruins. The reboot clock is the server's.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const [url = 'http://127.0.0.1:8831/showroom.html', out = '/tmp/ruins-sync'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const r = {}, pages = [];
const J = async (p, js) => JSON.parse(await p.evaluate(`JSON.stringify((()=>{${js}})())`));
const wait = async (p, expr, ms = 600000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(expr).catch(() => false)) return; await sleep(250); } throw Error('timed out: ' + expr); };
async function join(name) {
  const p = await openPage({ width: 1100, height: 650 }); pages.push(p);
  await p.goto(url); await p.ready().catch(() => {});
  for (let i = 0; i < 40 && !(await p.evaluate(`!!window.breakThyRuleShowroom?.battle?.()?.active?.()`).catch(() => false)); i++) { await p.evaluate(`window.S=breakThyRuleShowroom;document.getElementById('battle-launch').click();true`).catch(() => {}); await sleep(3000); }
  await wait(p, `S.battle().active()&&!S.worlds().loading()`);
  await p.evaluate(`S.battle()._debug.god();S.battle()._debug.place(-17,-27,-12,-41);true`);
  // With the look on, its Moorish hall stands in for the temple's model (breaker.adopt): every player waits for it.
  await wait(p, `!!S.garden().district.breaker?.site('temple')?.ready&&!!window.edenRuins?.inspect().connected&&(/[?&](look|shrine)=off\\b/.test(location.search)||(s=>!!s&&(s.breakable||s.errors.length>0))(window.edenLookShrine?.state?.()))`, 240000);
  return p;
}
const temple = p => J(p, `const s=S.garden().district.breaker.inspect().sites.find(s=>s.id==='temple');return {gone:s.gone,strikes:s.strikes}`);
try {
  const a = await join('Ada'), b = await join('Bo');
  r.sync = await J(a, `return window.edenRuins.inspect()`);
  // Ada: two grenades and three rockets against the front.
  const boom = (p, x, y, z, weapon, radius, dmg) => p.evaluate(`S.battle().onExplosion(new THREE.Vector3(${x},${y},${z}),${radius},${dmg},{weapon:'${weapon}'});true`);
  await boom(a, -12, 1.5, -34.8, 'grenade', 7.5, 130); await sleep(300);
  await boom(a, -16, 2, -34.8, 'grenade', 7.5, 130); await sleep(300);
  for (const x of [-8, -12, -4]) { await boom(a, x, 4, -34.8, 'rocket', 5, 140); await sleep(300); }
  await sleep(2500);
  r.ada = await temple(a); r.bo = await temple(b);
  assert.ok(r.ada.gone > 0, 'Ada blew cells out');
  assert.deepEqual(r.bo, r.ada, 'Bo sees the same ruins as Ada');
  await b.shot(`${out}/bo-sees.jpg`);
  // Cleo arrives later (Ada and Bo have left; the server kept the list) and replays the same.
  r.clocks = await Promise.all([a, b].map(p => p.evaluate(`Math.round(Date.now()/1000+window.edenRuins.inspect().toReboot)`)));
  await a.close(); await b.close(); pages.length = 0;
  const c = await join('Cleo'); await sleep(2500);
  r.cleo = await temple(c);
  assert.deepEqual(r.cleo, r.ada, 'a late player sees the same ruins');
  r.clocks.push(await c.evaluate(`Math.round(Date.now()/1000+window.edenRuins.inspect().toReboot)`));
  assert.ok(Math.max(...r.clocks) - Math.min(...r.clocks) <= 3, 'everyone counts down to the same reboot moment');
  r.problems = pages.flatMap(p => p.problems.filter(x => /^EXC/.test(x))).slice(0, 6);
  assert.deepEqual(r.problems, []);
  console.log(JSON.stringify(r)); console.log('Shared ruins check passed.');
} catch (e) { console.log(JSON.stringify(r)); console.error(e.message); process.exitCode = 1; }
finally { for (const p of pages) await p.close().catch(() => {}); }
