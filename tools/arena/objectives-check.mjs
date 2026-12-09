// node tools/arena/objectives-check.mjs [showroomUrl] [outDir] [--phone]
// Match objectives (match-objectives.js) in the open match: forces each kind and completes it the way a player would
// (standing in the ring, walking up to the landed crate, rocket-sized blasts on the marked landmark), then checks the
// reward (cash, score, loot), the HUD card and banner, that rivals are sent to contest, and that time running out fails.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const args = process.argv.slice(2), phone = args.includes('--phone');
const [url = 'http://127.0.0.1:8846/showroom.html', out = '/tmp/objectives'] = args.filter(a => !a.startsWith('--'));
fs.mkdirSync(out, { recursive: true });
const tag = phone ? 'phone' : 'desktop', r = { tag };
const p = await openPage(phone ? { width: 844, height: 390, deviceScaleFactor: 2, mobile: true } : { width: 1440, height: 810 });
const wait = async (expr, ms = 600000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(expr).catch(() => false)) return; await sleep(250); } throw Error('timed out: ' + expr); };
const J = async js => JSON.parse(await p.evaluate(`JSON.stringify((()=>{${js}})())`));
const MO = () => J(`return matchObjectives.state()`);
const cash = () => p.evaluate(`window.EdenWallet.get()`);
const last = s => s.history[s.history.length - 1];
// Keep the rivals out of a test: frozen and moved well away from a point.
const freezeAway = (x, z, d = 45) => p.evaluate(`(()=>{const X=${x},Z=${z},D=${d};for(const b of S.battle()._debug.bots){b.frozen=true;const q=b.root.position;if(Math.hypot(q.x-X,q.z-Z)<D){q.x=X+(q.x>=X?1:-1)*D;q.z=Z;}}return true;})()`);
const thaw = () => p.evaluate(`(()=>{for(const b of S.battle()._debug.bots)b.frozen=false;return true;})()`);
try {
  await p.goto(url); await p.ready().catch(() => {});
  for (let i = 0; i < 40 && !(await p.evaluate(`!!window.breakThyRuleShowroom?.battle?.()?.active?.()`).catch(() => false)); i++) { await p.evaluate(`window.S=breakThyRuleShowroom;document.getElementById('battle-launch').click();true`).catch(() => {}); await sleep(3000); }
  await wait(`S.battle().active()&&!S.worlds().loading()&&S.combat().inspect().weapon==='pistol'&&S.battle()._debug.bots.length>=7`);
  await p.evaluate(`S.battle()._debug.god();true`);
  r.loaded = await J(`return {api:!!window.matchObjectives,card:!!document.querySelector('#match-objective .mo-card')}`);
  assert.ok(r.loaded.api && r.loaded.card, 'objectives loaded with the match');
  r.first = await MO(); assert.ok(r.first.next > 0 && r.first.next <= 40, 'the first objective is on its way: ' + JSON.stringify(r.first));

  // 1. Rivals care: a hold objective draws the nearest rivals to it.
  assert.ok(await p.evaluate(`matchObjectives.force('hold',{landmark:'observatory'})`), 'hold forced');
  // Rivals fight whoever they meet on the way (fighting always comes first), so sample for a while: some are led there,
  // or one gets into the ring.
  r.steer = { seenLed: [], closest: 1e9, theirs: 0 };
  for (let i = 0; i < 120 && !(r.steer.seenLed.length && r.steer.closest < 10); i++) {
    await sleep(500); const st = await MO();
    for (const n of st.led) if (!r.steer.seenLed.includes(n)) r.steer.seenLed.push(n);
    for (const [, alive, d] of st.contenderStates) if (alive) r.steer.closest = Math.min(r.steer.closest, d);
    r.steer.theirs = st.theirs; r.steer.contenders = st.contenders;
  }
  assert.ok(r.steer.contenders.length > 0, 'contenders picked');
  assert.ok(r.steer.seenLed.length > 0 || r.steer.closest < 10, 'rivals are led to the objective: ' + JSON.stringify(r.steer));
  await p.evaluate(`matchObjectives.fail();true`);

  // 2. HOLD: stand in the ring with nobody else in it.
  let c0 = await cash();
  await p.evaluate(`matchObjectives.force('hold',{landmark:'observatory',need:5});true`);
  let s = await MO(); const [hx, hz] = s.pos;
  await freezeAway(hx, hz);
  await p.evaluate(`S.battle()._debug.place(${hx + 10},${hz - 6},${hx},${hz});S.combat().syncLook(.3);true`); await sleep(1500);
  await p.shot(`${out}/${tag}-hold-ring.jpg`);
  await p.evaluate(`S.battle()._debug.place(${hx},${hz},${hx},${hz - 12});true`); await sleep(2200);
  r.holding = await MO(); assert.equal(r.holding.state, 'holding', 'holding the zone: ' + JSON.stringify(r.holding)); assert.match(r.holding.card.status, /HOLDING/);
  await p.shot(`${out}/${tag}-hold-card.jpg`);
  await wait(`matchObjectives.state().history.some(h=>h.kind==='hold'&&h.result==='win')`, 20000);
  await sleep(600);
  r.holdWin = { state: await MO(), cash: (await cash()) - c0, score: await p.evaluate(`S.battle().inspect().player.score`) };
  assert.ok(r.holdWin.cash >= 600, 'hold paid $600: ' + r.holdWin.cash); assert.ok(r.holdWin.score >= 25, 'hold scored');
  assert.match(r.holdWin.state.card.banner, /OBJECTIVE COMPLETE/); assert.equal(r.holdWin.state.kind, null, 'card cleared');
  await p.shot(`${out}/${tag}-hold-complete.jpg`);

  // 3. SUPPLY DROP: watch it come down, then be first to it.
  c0 = await cash();
  const loot0 = await p.evaluate(`S.battle()._debug.loot.length`);
  await p.evaluate(`matchObjectives.force('supply',{at:[20,-50]});true`);
  s = await MO(); const [sx, sz] = s.chest; assert.equal(s.dropping, true, 'the crate is falling');
  await freezeAway(sx, sz);
  const vx = sx, vz = sz + 13; // from the south, across the Commons' north lawn
  await p.evaluate(`S.battle()._debug.place(${vx},${vz},${sx},${sz});S.combat().syncLook(.7);true`); await sleep(2500);
  await p.shot(`${out}/${tag}-supply-falling.jpg`);
  await p.evaluate(`matchObjectives.land();true`); await sleep(1800);
  r.landed = await MO(); assert.equal(r.landed.dropping, false, 'landed');
  await p.shot(`${out}/${tag}-supply-landed.jpg`);
  await p.evaluate(`S.battle()._debug.place(${sx},${sz + .6},${sx},${sz - 3});true`);
  await wait(`matchObjectives.state().history.some(h=>h.kind==='supply'&&h.result==='win')`, 15000);
  await sleep(800);
  r.supplyWin = { cash: (await cash()) - c0, loot: (await p.evaluate(`S.battle()._debug.loot.length`)) - loot0, banner: (await MO()).card.banner };
  assert.ok(r.supplyWin.cash >= 400, 'supply paid $400: ' + r.supplyWin.cash); assert.match(r.supplyWin.banner, /OBJECTIVE COMPLETE/);
  await p.shot(`${out}/${tag}-supply-complete.jpg`);

  // 4. BRING IT DOWN: rocket-sized blasts on the marked landmark until the breaker counts it down.
  await wait(`matchObjectives.force('bringdown')`, 120000);
  s = await MO(); r.site = s.site;
  const lm = await J(`return breakThyRuleShowroom.battle&&window.nightLayout.landmarks.find(l=>l.id==='${s.site}')`);
  c0 = await cash();
  await freezeAway(lm.x, lm.z, 60);
  { const toC = Math.hypot(12 - lm.x, -62 - lm.z) || 1, k = Math.max(lm.w, lm.d) / 2 + 20; await p.evaluate(`S.battle()._debug.place(${lm.x + (12 - lm.x) / toC * k},${lm.z + (-62 - lm.z) / toC * k},${lm.x},${lm.z});S.combat().syncLook(.2);true`); await sleep(1500); }
  await p.shot(`${out}/${tag}-bringdown-marked.jpg`);
  for (let i = 0; i < 9; i++) {
    await p.evaluate(`S.battle().onExplosion(new THREE.Vector3(${lm.x}+(${i % 3}-1)*${lm.w / 4},${1 + (i % 2) * 2},${lm.z + lm.d / 2 - .5}),6,250,{weapon:'rocket'});true`);
    await sleep(500);
  }
  await wait(`matchObjectives.state().history.some(h=>h.kind==='bringdown'&&h.result==='win')`, 20000);
  await sleep(1200);
  r.downWin = { cash: (await cash()) - c0, banner: (await MO()).card.banner, site: await J(`return S.garden().district.breaker.inspect().sites.find(s=>s.id==='${s.site}')`) };
  assert.ok(r.downWin.cash >= 1500, 'bring-down paid $1500: ' + r.downWin.cash); assert.match(r.downWin.banner, /OBJECTIVE COMPLETE/);
  await p.shot(`${out}/${tag}-bringdown-complete.jpg`);

  // 5. Time running out fails it.
  await p.evaluate(`matchObjectives.force('hold',{landmark:'temple',time:2});true`); await sleep(3200);
  r.fail = await MO(); assert.equal(last(r.fail).result, 'fail', 'ran out'); assert.match(r.fail.card.banner, /OBJECTIVE FAILED/);
  await p.shot(`${out}/${tag}-failed.jpg`);
  await thaw();

  // 6. Cost: the match's draw calls with an objective up.
  await p.evaluate(`matchObjectives.force('supply');true`); await sleep(500);
  r.draws = await p.evaluate(`breakThyRuleShowroom.renderer?.().info.render.calls||null`);
  r.problems = p.problems.filter(x => /^EXC/.test(x)).slice(0, 6);
  assert.deepEqual(r.problems, [], 'no page errors');
  console.log(JSON.stringify({ draws: r.draws, steer: r.steer, holdWin: { cash: r.holdWin.cash, score: r.holdWin.score }, supplyWin: r.supplyWin, downWin: r.downWin, site: r.site })); console.log('Objectives check passed (' + tag + ').');
} catch (e) { console.log(JSON.stringify(r)); console.error(e.message); await p.shot(`${out}/${tag}-error.jpg`).catch(() => {}); process.exitCode = 1; }
finally { await p.close(); }
