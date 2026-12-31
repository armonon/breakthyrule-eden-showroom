// node tools/arena/pages-only-check.mjs [showroomUrl] [outDir] [--phone]
// Nu Apple has one objective: finding the lost pages. Runs the open match for several minutes of match time, records
// every message it shows, and checks that no other objective or event appears; then picks a page up as a player would.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const args = process.argv.slice(2), phone = args.includes('--phone');
const [url = 'http://127.0.0.1:8846/showroom.html', out = '/tmp/pages-only'] = args.filter(a => !a.startsWith('--'));
fs.mkdirSync(out, { recursive: true });
const tag = phone ? 'phone' : 'desktop', r = { tag };
const p = await openPage(phone ? { width: 844, height: 390, deviceScaleFactor: 2, mobile: true } : { width: 1440, height: 810 });
const wait = async (expr, ms = 240000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(expr).catch(() => false)) return; await sleep(250); } throw Error('timed out: ' + expr); };
const J = async js => JSON.parse(await p.evaluate(`JSON.stringify((()=>{${js}})())`));
try {
  await p.goto(url); await p.ready().catch(() => {});
  for (let i = 0; i < 40 && !(await p.evaluate(`!!window.breakThyRuleShowroom?.battle?.()?.active?.()`).catch(() => false)); i++) { await p.evaluate(`window.S=breakThyRuleShowroom;document.getElementById('battle-launch').click();true`).catch(() => {}); await sleep(3000); }
  await wait(`S.battle().active()&&!S.worlds().loading()&&S.combat().inspect().weapon==='pistol'&&S.battle()._debug.bots.length>=7`);
  await p.evaluate(`(()=>{S.battle()._debug.god();window.__said=[];const e=document.querySelector('.ar-announce'),add=()=>{const t=e.textContent;if(t&&__said[__said.length-1]!==t)__said.push(t);};add();new MutationObserver(add).observe(e,{childList:true,characterData:true,subtree:true});return true;})()`);
  await sleep(1500); await p.shot(`${out}/${tag}-start.png`).catch(e => { r.shot = String(e); });
  // Several minutes of match time in short steps (objectives used to start at 40 s, the older events at 25 s).
  for (let k = 0; k < 24; k++) await p.evaluate(`(()=>{for(let i=0;i<200;i++)S.battle().update(0,.05);return true;})()`);
  await sleep(500);
  r.after = await J(`const i=S.battle().inspect();return {clock:i.clock,active:i.active,pages:i.pageState,event:i.event,api:!!window.matchObjectives,make:!!window.createMatchObjectives,card:!!document.querySelector('#match-objective'),zone:document.querySelector('.ar-zone').textContent,list:document.querySelector('.ar-pages').textContent,said:__said}`);
  assert.ok(r.after.active && Number.isFinite(r.after.clock) && r.after.clock > 200, 'the match ran on: ' + r.after.clock);
  assert.ok(!r.after.api && !r.after.make && !r.after.card && !r.after.event, 'no objective system is loaded');
  const extra = [...r.after.said, r.after.zone].filter(t => /OBJECTIVE|SUPPLY|HOLD THE|HOLD IT|BRING IT DOWN|BOUNTY|HILL/i.test(t));
  assert.deepEqual(extra, [], 'no other objective was announced');
  assert.ok(r.after.pages.length >= 8, 'the lost pages are out there');
  // Pick one up: stand on it and use the game's own loot action.
  await p.evaluate(`S.battle()._debug.god();true`);
  r.before = (await J(`return {n:S.battle().inspect().pages}`)).n;
  r.spot = await J(`const l=S.battle()._debug.loot.find(l=>l.item.type==='page'&&l.pos.y<1);if(!l)return null;S.battle()._debug.place(l.pos.x,l.pos.z);return {x:l.pos.x,z:l.pos.z,label:l.item.label}`);
  assert.ok(r.spot, 'a page lies on the ground');
  for (let i = 0; i < 12 && (await J(`return {n:S.battle().inspect().pages}`)).n <= r.before; i++) {
    await p.evaluate(`(()=>{S.battle()._debug.place(${r.spot.x},${r.spot.z});document.dispatchEvent(new KeyboardEvent('keydown',{key:'f',code:'KeyF',bubbles:true}));return true;})()`); await sleep(300);
  }
  r.picked = (await J(`return {n:S.battle().inspect().pages}`)).n;
  await p.shot(`${out}/${tag}-page.png`).catch(() => {});
  assert.ok(r.picked > r.before, 'a page can be picked up');
  r.errors = (p.problems || []).slice(0, 10);
  r.ok = true;
} catch (e) { r.ok = false; r.error = String(e.message || e); await p.shot(`${out}/${tag}-fail.png`).catch(() => {}); process.exitCode = 1; }
console.log(JSON.stringify(r, null, 1)); await p.close?.();
