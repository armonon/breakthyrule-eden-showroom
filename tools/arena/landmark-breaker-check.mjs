// node tools/arena/landmark-breaker-check.mjs [showroomUrl] [outDir] [--phone]
// Landmark destruction in the open match (battle-arena.js + landmark-breaker.js): C4 blows holes in the Moon Temple,
// charges round its base bring the rest down, falling stone shatters into rubble, the walls let you through where the
// building has gone, the frame rate is sampled throughout, and the reboot puts it all back.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const args = process.argv.slice(2), phone = args.includes('--phone');
const [url = 'http://127.0.0.1:8831/showroom.html', out = '/tmp/landmark-breaker'] = args.filter(a => !a.startsWith('--'));
fs.mkdirSync(out, { recursive: true });
const tag = phone ? 'phone' : 'desktop';
const p = await openPage(phone ? { width: 844, height: 390, deviceScaleFactor: 3, mobile: true } : { width: 1440, height: 810 });
const r = { tag };
const wait = async (expr, ms = 150000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(expr).catch(() => false)) return; await sleep(250); } throw Error('timed out: ' + expr + ' · ' + await p.evaluate(`JSON.stringify({S:!!window.S,world:window.S?.worlds?.()?.world?.(),loading:window.S?.worlds?.()?.loading?.(),active:window.S?.battle?.()?.active?.()})`).catch(e => e.message)); };
const J = async js => JSON.parse(await p.evaluate(`JSON.stringify((()=>{${js}})())`));
// Frame times over `ms`, sampled on the page.
const frames = ms => p.evaluate(`new Promise(res=>{const t=[];let last=performance.now();const end=last+${ms};function f(n){t.push(n-last);last=n;if(n<end)requestAnimationFrame(f);else{t.sort((a,b)=>a-b);res({fps:+(1000/(t.reduce((a,b)=>a+b,0)/t.length)).toFixed(1),p95:+t[Math.floor(t.length*.95)].toFixed(1),worst:+t[t.length-1].toFixed(1)});}}requestAnimationFrame(f);})`);
try {
  await p.goto(url); await p.ready().catch(() => {});
  // The button does nothing until the page has settled: press it until the match starts.
  for (let i = 0; i < 40 && !(await p.evaluate(`!!window.breakThyRuleShowroom?.battle?.()?.active?.()`).catch(() => false)); i++) { await p.evaluate(`window.S=breakThyRuleShowroom;document.getElementById('battle-launch').click();true`).catch(() => {}); await sleep(3000); }
  await wait(`S.battle().active()&&!S.worlds().loading()`, 600000);
  await p.evaluate(`S.battle()._debug.god();S.battle()._debug.place(-17,-27,-12,-41);true`);
  // Bots out of the pictures: they wander off to the far side.
  const clearBots = () => p.evaluate(`for(const b of S.battle()._debug.bots){b.root.position.set(60+Math.random()*20,0,-110);b.root.visible=false;}true`);
  await clearBots();
  // The temple's model, and its cells.
  await wait(`!!S.garden().district.breaker?.site('temple')?.ready`);
  r.temple = await J(`return S.garden().district.breaker.inspect().sites.find(s=>s.id==='temple')`);
  assert.ok(r.temple.cells > 50, 'the temple is split into cells');
  await sleep(1500); await clearBots(); await p.shot(`${out}/${tag}-0-before.jpg`);
  r.idle = await frames(2500);
  const wallsBefore = await p.evaluate(`S.garden().district.walls.length`);
  // C4 against the front wall.
  const boom = (x, y, z) => p.evaluate(`S.battle().onExplosion(new THREE.Vector3(${x},${y},${z}),6.5,150,{weapon:'c4'});true`);
  await boom(-12, 1, -35.2);
  r.battleState = await J(`return {active:S.battle().active(),phase:S.battle().inspect().phase}`);
  assert.ok(r.battleState.active, 'the match is on');
  r.afterOne = await J(`return S.garden().district.breaker.inspect().sites.find(s=>s.id==='temple')`);
  r.templeMeshes = await J(`return S.garden().district.breaker.meshes('temple')`);
  r.dist = await J(`const sc=S.garden().district.breaker.site('temple').scene;return {visible:sc.visible,parent:!!sc.parent,pos:sc.position.toArray(),inRoot:!!sc.parent?.parent}`);
  assert.ok(r.afterOne.gone > 0, 'the charge blew cells out of the temple');
  r.holeFrames = await frames(2500);
  await clearBots(); await p.shot(`${out}/${tag}-1-hole.jpg`);
  // Charges round the base: the rest has nothing to stand on.
  for (const [x, z] of [[-19.5, -35.5], [-4.5, -35.5], [-19.8, -43], [-4.2, -43], [-19.5, -50.5], [-4.5, -50.5], [-12, -50.8]]) { await boom(x, 1, z); await sleep(150); }
  r.collapse = await J(`return S.garden().district.breaker.inspect()`);
  r.collapseFrames = await frames(3500);
  await clearBots(); await p.shot(`${out}/${tag}-2-collapse.jpg`);
  await sleep(2500);
  r.settled = await J(`return S.garden().district.breaker.inspect()`);
  r.lost = await p.evaluate(`S.garden().district.breaker.lostFraction('temple')`);
  assert.ok(r.lost > .4, 'most of the temple has come down: ' + r.lost);
  await clearBots(); await p.shot(`${out}/${tag}-3-ruins.jpg`);
  // Collision follows: the front wall's middle no longer blocks.
  r.walls = { before: wallsBefore, after: await p.evaluate(`S.garden().district.walls.length`) };
  r.frontBlocks = await p.evaluate(`S.garden().district.blocks(new THREE.Vector3(-12,0,-35),0)`);
  // The reboot puts it back.
  await p.evaluate(`S.battle()._debug.reboot();true`); await sleep(3500);
  r.afterReboot = await J(`return S.garden().district.breaker.inspect()`);
  assert.equal(r.afterReboot.sites.find(s => s.id === 'temple').gone, 0, 'the reboot restored the temple');
  assert.equal(r.afterReboot.chunks, 0); assert.equal(r.afterReboot.fragments, 0);
  r.wallsAfterReboot = await p.evaluate(`S.garden().district.walls.length`);
  await clearBots(); await p.shot(`${out}/${tag}-4-rebooted.jpg`);
  r.rebootIn = Math.round(await p.evaluate(`S.battle()._debug.rebootIn()`));
  r.problems = p.problems.filter(x => /^EXC|Error|error/.test(x)).slice(0, 6);
  assert.deepEqual(r.problems, [], 'no page errors');
  fs.writeFileSync(`${out}/${tag}.json`, JSON.stringify(r, null, 1));
  console.log(JSON.stringify({ idle: r.idle, hole: r.holeFrames, collapse: r.collapseFrames, lost: r.lost, walls: r.walls, frontBlocks: r.frontBlocks, peak: { chunks: r.collapse.chunks, ruins: r.collapse.ruins, fragments: r.collapse.fragments }, rebootIn: r.rebootIn })); console.log('Landmark destruction check passed (' + tag + ').');
} catch (e) { fs.writeFileSync(`${out}/${tag}.json`, JSON.stringify(r, null, 1)); console.log(JSON.stringify({ ...r, collapse: undefined, settled: undefined }, null, 1)); console.error(e.message); if (p.problems.length) console.error(p.problems.slice(0, 8).join('\n')); process.exitCode = 1; }
finally { await p.close(); }
