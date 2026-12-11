// node tools/arena/refiner-check.mjs [showroomUrl] [outDir] [--phone]
// The open match's extras: thirteen grenades leave the Moon Temple standing (unless its base gives way first) and the fourteenth brings it down; and
// The Refiner's Fire refines the gun in hand three times for cash (walk up, press F / USE), the last tier giving laser
// shots or explosive rounds. Explosive rounds chip a landmark but never count towards bringing it down.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const args = process.argv.slice(2), phone = args.includes('--phone');
const [url = 'http://127.0.0.1:8831/showroom.html', out = '/tmp/refiner'] = args.filter(a => !a.startsWith('--'));
fs.mkdirSync(out, { recursive: true });
const tag = phone ? 'phone' : 'desktop', r = { tag };
const p = await openPage(phone ? { width: 844, height: 390, deviceScaleFactor: 3, mobile: true } : { width: 1440, height: 810 });
const wait = async (expr, ms = 600000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(expr).catch(() => false)) return; await sleep(250); } throw Error('timed out: ' + expr); };
const J = async js => JSON.parse(await p.evaluate(`JSON.stringify((()=>{${js}})())`));
const temple = () => J(`const s=S.garden().district.breaker.inspect().sites.find(s=>s.id==='temple');return {gone:s.gone,strikes:s.strikes,toppled:!!s.toppled,base:s.base,lost:+S.garden().district.breaker.lostFraction('temple').toFixed(3)}`);
try {
  await p.goto(url); await p.ready().catch(() => {});
  for (let i = 0; i < 40 && !(await p.evaluate(`!!window.breakThyRuleShowroom?.battle?.()?.active?.()`).catch(() => false)); i++) { await p.evaluate(`window.S=breakThyRuleShowroom;document.getElementById('battle-launch').click();true`).catch(() => {}); await sleep(3000); }
  await wait(`S.battle().active()&&!S.worlds().loading()&&S.combat().inspect().weapon==='pistol'`);
  await p.evaluate(`S.battle()._debug.god();window.edenRuins?.rebootNow();for(const b of S.battle()._debug.bots){b.root.position.set(70,0,-110);b.root.visible=false;}true`);
  await wait(`!!S.garden().district.breaker?.site('temple')?.ready`);
  // The altar: walk up with the pistol and press F (USE on a touch screen) three times, with the cash to do it.
  r.forge = await J(`return S.battle()._debug.forge()`);
  assert.ok(r.forge, "The Refiner's Fire is on the map");
  await p.evaluate(`window.EdenWallet.add(5000,'test');S.battle()._debug.place(${r.forge.x},${r.forge.z + 2},${r.forge.x},${r.forge.z});true`); await sleep(1200);
  r.offer = await J(`return S.battle()._debug.forgeOffer()`);
  const press = phone
    ? () => p.evaluate(`(()=>{const b=document.querySelector('.tc-use');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:9,button:0,pointerType:'touch'}));setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:9,button:0,pointerType:'touch'})),90);return true;})()`)
    : () => p.evaluate(`(()=>{const d=t=>document.dispatchEvent(new KeyboardEvent(t,{key:'f',code:'KeyF',bubbles:true}));d('keydown');setTimeout(()=>d('keyup'),60);return true;})()`);
  const tiers = [];
  for (let i = 0; i < 3; i++) { await press(); await sleep(700); tiers.push(await J(`return S.combat().arsenal.refined('pistol')`)); }
  r.tiers = tiers; r.cashLeft = await p.evaluate(`window.EdenWallet.get()`);
  assert.deepEqual(tiers.map(t => t.tier), [1, 2, 3], 'three refinements');
  assert.ok(['laser', 'explosive'].includes(tiers[2].gift), 'the last tier gives a gift: ' + tiers[2].gift);
  await p.shot(`${out}/${tag}-altar.jpg`);
  // The gift in use: the pistol at the temple front.
  await p.evaluate(`S.combat().arsenal.addAmmo('pistol',200);S.battle()._debug.place(-17.5,-29,-17.5,-40);true`); await sleep(900);
  const before = await temple(), shots0 = await p.evaluate(`S.combat().inspect().stats?.shots||0`);
  const fireOnce = async () => { await p.evaluate(`S.combat().touchFire(true);true`); await sleep(140); await p.evaluate(`S.combat().touchFire(false);true`); await sleep(320); };
  for (let i = 0; i < 6; i++) { await fireOnce(); if (i === 1) await p.shot(`${out}/${tag}-gift-${tiers[2].gift}.jpg`); }
  await sleep(1200);
  r.giftShots = { gift: tiers[2].gift, shots: (await p.evaluate(`S.combat().inspect().stats?.shots||0`)) - shots0, before, after: await temple() };
  if (r.giftShots.shots > 0 && tiers[2].gift === 'explosive') assert.ok(r.giftShots.after.gone > before.gone, 'explosive rounds chip the stone');
  assert.equal(r.giftShots.after.strikes, before.strikes, 'gunfire, even explosive, never counts towards bringing a building down');
  // The other gift: a laser pistol (set directly), fired straight at the wall: green beams, no errors, no strikes.
  await p.evaluate(`(()=>{const i=S.combat().arsenal.inspect();S.combat().arsenal.set({...i,reserve:{...i.reserve,pistol:200},refined:{pistol:{tier:3,gift:'laser'}}});S.combat().equip('pistol');return true;})()`); await sleep(800);
  const laserBefore = await temple(), ls0 = await p.evaluate(`S.combat().inspect().stats?.shots||0`);
  for (let i = 0; i < 4; i++) { await fireOnce(); if (i === 1) await p.shot(`${out}/${tag}-gift-laser.jpg`); }
  r.laser = { gift: (await J(`return S.combat().arsenal.refined('pistol')`)).gift, shots: (await p.evaluate(`S.combat().inspect().stats?.shots||0`)) - ls0, beams: await p.evaluate(`S.combat()._debug?.tracers?.().filter(t=>t.alive).length??null`), before: laserBefore, after: await temple() };
  assert.equal(r.laser.gift, 'laser'); assert.equal(r.laser.after.strikes, laserBefore.strikes);
  // Fourteen grenades.
  await p.evaluate(`window.edenRuins.rebootNow();S.battle()._debug.place(-17,-27,-12,-41);true`); await sleep(1500);
  const nade = (x, y, z) => p.evaluate(`S.battle().onExplosion(new THREE.Vector3(${x},${y},${z}),7.5,130,{weapon:'grenade'});true`);
  const spots = [[-12, 1.5, -34.8], [-17, 2, -34.8], [-7, 2, -34.8], [-20.2, 2, -39], [-3.8, 2, -39], [-20.2, 2, -45], [-3.8, 2, -45], [-20.2, 2, -50], [-3.8, 2, -50], [-12, 2, -51.2], [-16, 4, -51.2], [-8, 4, -51.2], [-12, 5, -34.8], [-14, 3, -34.8]];
  for (let i = 0; i < 13; i++) { await nade(...spots[i]); await sleep(200); }
  await sleep(2500); r.after13 = await temple();
  // These ring the base, so the base rule (over half the base gone: it topples) may bring it down first.
  assert.ok(r.after13.lost < .6 || r.after13.toppled && r.after13.base > .5, 'thirteen grenades leave it standing unless the base gave way: ' + JSON.stringify(r.after13));
  await p.shot(`${out}/${tag}-13-grenades.jpg`);
  await nade(...spots[13]); await sleep(4000); r.after14 = await temple();
  assert.ok(r.after14.lost > .9, 'the fourteenth brings it down: ' + r.after14.lost);
  await p.shot(`${out}/${tag}-14-grenades.jpg`);
  r.problems = p.problems.filter(x => /^EXC/.test(x)).slice(0, 6);
  assert.deepEqual(r.problems, []);
  console.log(JSON.stringify(r)); console.log('Refiner and grenade check passed (' + tag + ').');
} catch (e) { console.log(JSON.stringify(r)); console.error(e.message); process.exitCode = 1; }
finally { await p.close(); }
