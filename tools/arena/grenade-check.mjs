// node tools/arena/grenade-check.mjs [showroomUrl] [outDir] [--phone]
// Grenades in the open match: you start with 3, G (or NADE on a touch screen) throws one without putting the gun
// away, one comes back after a few seconds, and grenade pickups are common. On the phone screen it also fires real
// pistol shots into the Moon Temple: gunfire marks the stone but takes nothing down.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const args = process.argv.slice(2), phone = args.includes('--phone');
const [url = 'http://127.0.0.1:8831/showroom.html', out = '/tmp/grenades'] = args.filter(a => !a.startsWith('--'));
fs.mkdirSync(out, { recursive: true });
const tag = phone ? 'phone' : 'desktop', r = { tag };
const p = await openPage(phone ? { width: 844, height: 390, deviceScaleFactor: 3, mobile: true } : { width: 1440, height: 810 });
const wait = async (expr, ms = 600000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(expr).catch(() => false)) return; await sleep(250); } throw Error('timed out: ' + expr); };
const J = async js => JSON.parse(await p.evaluate(`JSON.stringify((()=>{${js}})())`));
try {
  await p.goto(url); await p.ready().catch(() => {});
  for (let i = 0; i < 40 && !(await p.evaluate(`!!window.breakThyRuleShowroom?.battle?.()?.active?.()`).catch(() => false)); i++) { await p.evaluate(`window.S=breakThyRuleShowroom;document.getElementById('battle-launch').click();true`).catch(() => {}); await sleep(3000); }
  await wait(`S.battle().active()&&!S.worlds().loading()&&S.combat().inspect().weapon==='pistol'`);
  await p.evaluate(`S.battle()._debug.god();S.battle()._debug.place(-12,-27,-12,-43);true`);
  await sleep(1500);
  r.start = await J(`return {frag:S.combat().arsenal.grenades(),weapon:S.combat().inspect().weapon}`);
  assert.equal(r.start.frag, 3, 'you start with three grenades');
  const throwOne = phone
    ? () => p.evaluate(`(()=>{const b=document.querySelector('.tc-nade');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:7,button:0,pointerType:'touch'}));setTimeout(()=>b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:7,button:0,pointerType:'touch'})),80);return true;})()`)
    : () => p.evaluate(`(()=>{const d=(t)=>document.dispatchEvent(new KeyboardEvent(t,{key:'g',code:'KeyG',bubbles:true}));d('keydown');setTimeout(()=>d('keyup'),60);return true;})()`);
  if (phone) { r.button = await J(`const b=document.querySelector('.tc-nade');return b&&{hidden:b.hidden,text:b.textContent}`); assert.ok(r.button && !r.button.hidden && /NADE 3/.test(r.button.text), 'the NADE button shows 3: ' + JSON.stringify(r.button)); }
  else { r.hud = await p.evaluate(`document.querySelector('.ch-nade')?.textContent||''`); assert.match(r.hud, /GRENADE ×3/); }
  await throwOne(); await sleep(700);
  r.afterThrow = await J(`return {frag:S.combat().arsenal.grenades(),weapon:S.combat().inspect().weapon}`);
  assert.equal(r.afterThrow.frag, 2, 'one grenade thrown'); assert.equal(r.afterThrow.weapon, 'pistol', 'the pistol stays in hand');
  await p.shot(`${out}/${tag}-thrown.jpg`);
  // It comes back.
  await sleep(6800);
  r.refilled = await p.evaluate(`S.combat().arsenal.grenades()`);
  assert.equal(r.refilled, 3, 'a grenade came back');
  // Throw them all: the stock runs out, then refills one at a time.
  for (let i = 0; i < 3; i++) { await throwOne(); await sleep(600); }
  r.empty = await p.evaluate(`S.combat().arsenal.grenades()`);
  if (phone) {
    // Real pistol fire into the temple front: marks, no damage.
    await p.evaluate(`S.combat().arsenal.addAmmo('pistol',200);S.battle()._debug.place(-12,-29,-12,-43);true`); await sleep(3500); // the last grenades' fuses run out first
    const shots0 = await p.evaluate(`S.combat().inspect().stats?.shots||0`);
    const before = await J(`return S.garden().district.breaker.inspect().sites.find(s=>s.id==='temple')`);
    for (let i = 0; i < 8; i++) { await p.evaluate(`S.combat().touchFire(true);true`); await sleep(160); await p.evaluate(`S.combat().touchFire(false);true`); await sleep(260); }
    r.gunfire = { shots: (await p.evaluate(`S.combat().inspect().stats?.shots||0`)) - shots0, temple: await J(`return S.garden().district.breaker.inspect().sites.find(s=>s.id==='temple')`) };
    r.gunfire.before = before;
    assert.ok(r.gunfire.shots > 0, 'the pistol fired'); assert.equal(r.gunfire.temple.gone, before.gone, 'gunfire took nothing down'); assert.equal(r.gunfire.temple.strikes, before.strikes);
    assert.ok(before.strikes <= 4 * .25 + .01, 'grenades count only a quarter strike each: ' + before.strikes);
  }
  r.problems = p.problems.filter(x => /^EXC/.test(x)).slice(0, 6);
  assert.deepEqual(r.problems, [], 'no page errors');
  console.log(JSON.stringify(r)); console.log('Grenade check passed (' + tag + ').');
} catch (e) { console.log(JSON.stringify(r)); console.error(e.message); process.exitCode = 1; }
finally { await p.close(); }
