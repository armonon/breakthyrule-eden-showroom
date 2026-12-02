// node tools/arena/explosive-rounds-check.mjs [showroomUrl] [outDir]
// Explosive rounds (The Refiner's Fire's gift): a direct hit throws the target through the air and the burst alone
// never kills; the burst hurts the shooter too (point blank at a wall), but leaves at least 1 health.
// Runs on the phone screen, where the touch fire button shoots without pointer lock.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const [url = 'http://127.0.0.1:8831/showroom.html', out = '/tmp/explosive-rounds'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const r = {}, p = await openPage({ width: 844, height: 390, deviceScaleFactor: 3, mobile: true });
const wait = async (expr, ms = 600000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(expr).catch(() => false)) return; await sleep(250); } throw Error('timed out: ' + expr); };
const J = async js => JSON.parse(await p.evaluate(`JSON.stringify((()=>{${js}})())`));
const fire = async () => { await p.evaluate(`S.combat().touchFire(true);true`); await sleep(120); await p.evaluate(`S.combat().touchFire(false);true`); };
try {
  await p.goto(url); await p.ready().catch(() => {});
  for (let i = 0; i < 40 && !(await p.evaluate(`!!window.breakThyRuleShowroom?.battle?.()?.active?.()`).catch(() => false)); i++) { await p.evaluate(`window.S=breakThyRuleShowroom;document.getElementById('battle-launch').click();true`).catch(() => {}); await sleep(3000); }
  await wait(`S.battle().active()&&!S.worlds().loading()&&S.combat().inspect().weapon==='pistol'`);
  await sleep(6000); // past the spawn protection
  await p.evaluate(`(()=>{const i=S.combat().arsenal.inspect();S.combat().arsenal.set({...i,reserve:{...i.reserve,pistol:200},refined:{pistol:{tier:3,gift:'explosive'}}});S.combat().equip('pistol');return true;})()`);
  // A bot six metres ahead in the open road, everyone else far away.
  await p.evaluate(`(()=>{const bots=S.battle()._debug.bots;for(const b of bots){b.root.position.set(70,0,-110);}const b=bots.find(x=>x.alive);window.__t=b;b.hp=100;b.shield=0;b.armor=0;b.root.position.set(11.7,0,-50);S.battle()._debug.place(11.7,-44,11.7,-50);return true;})()`);
  await sleep(500);
  const before = await J(`const b=window.__t;return {hp:b.hp,x:b.root.position.x,y:b.root.position.y,z:b.root.position.z,alive:b.alive}`);
  await p.evaluate(`window.__t.root.position.set(11.7,0,-50);true`); await fire(); await sleep(450);
  const mid = await J(`const b=window.__t;return {hp:Math.round(b.hp),y:+b.root.position.y.toFixed(2),down:+(b.model.motion?.downAmount?.()||0).toFixed(2),moved:+Math.hypot(b.root.position.x-11.7,b.root.position.z+50).toFixed(2),alive:b.alive}`);
  await p.shot(`${out}/direct-hit.jpg`);
  r.direct = { before, mid };
  assert.ok(mid.alive && mid.hp >= 1, 'the target survived a direct hit: ' + JSON.stringify(mid));
  assert.ok(mid.moved > .8 || mid.y > .3 || mid.down > .3, 'a direct hit threw the target: ' + JSON.stringify(mid));
  // The burst alone never kills: a target on 5 health takes a burst near it (not a bullet) and lives.
  await p.evaluate(`(()=>{const b=window.__t;b.hp=5;b.shield=0;b.armor=0;return true;})()`);
  r.nearKill = await p.evaluate(`(()=>{const b=window.__t,q=b.root.position.clone();S.battle().onExplosion(q.add(new THREE.Vector3(.5,.5,0)),2.4,30,{weapon:'round',throw:.25});return {hp:Math.round(b.hp),alive:b.alive};})()`);
  assert.ok(r.nearKill.alive && r.nearKill.hp >= 1, 'the burst left them alive: ' + JSON.stringify(r.nearKill));
  // Point blank at the temple wall: the shooter is hurt but lives.
  await p.evaluate(`S.battle()._debug.place(-17.5,-34.0,-17.5,-40);true`); await sleep(700);
  const me0 = await p.evaluate(`S.battle()._debug.player?.hp??null`);
  r.self = { before: me0 };
  await p.evaluate(`(()=>{const pl=S.battle()._debug.player;if(pl){pl.hp=12;pl.shield=0;pl.armor=0;}return true;})()`);
  for (let i = 0; i < 3; i++) { await fire(); await sleep(400); }
  r.self.after = await J(`const pl=S.battle()._debug.player;return pl&&{hp:Math.round(pl.hp),alive:pl.alive}`);
  if (r.self.after) { assert.ok(r.self.after.alive && r.self.after.hp >= 1 && r.self.after.hp < 12, 'your own rounds hurt you but you live: ' + JSON.stringify(r.self.after)); }
  r.problems = p.problems.filter(x => /^EXC/.test(x)).slice(0, 6);
  assert.deepEqual(r.problems, []);
  console.log(JSON.stringify(r)); console.log('Explosive rounds check passed.');
} catch (e) { console.log(JSON.stringify(r)); console.error(e.message); process.exitCode = 1; }
finally { await p.close(); }
