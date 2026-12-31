// node tools/world/free-world-door-check.mjs http://127.0.0.1:8791 <out-dir> [--mobile]
// The Free World mode: the start page offers it, the open world starts inside the district facing the doorway,
// nothing can be built in the district, walking forward takes the player through the doorway (and says so), and
// building works on the far side. Removes what it built.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const [base = 'http://127.0.0.1:8791', out = '.', ...flags] = process.argv.slice(2), mobile = flags.includes('--mobile');
fs.mkdirSync(out, { recursive: true });
const view = mobile ? { width: 844, height: 390, deviceScaleFactor: 2, mobile: true } : { width: 1440, height: 810 };
const ev = async (p, js) => { const v = await p.evaluate(`(async()=>JSON.stringify(await (async()=>{${js}})()))()`); return v === undefined ? undefined : JSON.parse(v); };
const report = {};
const start = await openPage(view);
try {
  await start.goto(`${base}/showroom-start.html`);
  // Free World goes through the game host (/play-free) when it answers, and opens here, alone, when it does not.
  for (let i = 0; i < 40 && (await start.evaluate(`document.getElementById('free-status')?.dataset.state`)) === 'checking'; i++) await sleep(200);
  report.startPage = await ev(start, `const a=document.getElementById('free')||document.querySelector('a[href^="/open-world.html"],a[href^="/play-free"]');return a&&{text:a.textContent.trim().slice(0,60),href:a.getAttribute('href').split('?')[0],status:document.getElementById('free-status')?.textContent}`);
  assert.ok(['/open-world.html', '/play-free'].includes(report.startPage?.href), 'the start page offers the Free World');
  await start.shot(path.join(out, `door-0-start-${mobile ? 'mobile' : 'desktop'}.jpg`));
} finally { await start.close(); }

const p = await openPage(view);
try {
  await p.goto(`${base}/open-world.html?server=0`);
  for (let i = 0; i < 300 && !(await p.evaluate('!!(window.openWorld?.ready&&openWorld.fortReady)').catch(() => false)); i++) await sleep(200);
  // The title card (open-world-mode.js) waits for START once the loading screen has gone.
  for (let i = 0; i < 400 && (await p.evaluate('openWorld.mode?.phase').catch(() => null)) === 'loading'; i++) await sleep(200);
  report.title = await p.evaluate(`openWorld.mode?.phase`);
  assert.equal(report.title, 'title', 'the title card is up');
  await p.evaluate(`document.getElementById('fw-start').click()`);
  for(let i=0;i<400&&(await p.evaluate(`openWorld.mode.phase`))!=='play';i++)await new Promise(r=>setTimeout(r,100)); // START waits until the city behind the title is finished
  await sleep(2500);
  report.spawn = await ev(p, `const q=openWorld.pos;return {x:+q.x.toFixed(1),z:+q.z.toFixed(1),door:!!openWorld.scene.getObjectByName('Doorway to the free world')}`);
  assert.ok(report.spawn.door, 'the doorway is in the scene');
  assert.ok(report.spawn.z < -16, 'the player starts inside the district');
  await p.shot(path.join(out, `door-1-spawn-${mobile ? 'mobile' : 'desktop'}.jpg`));
  const place = (x, z) => ev(p, `const F=openWorld.fort.F,g=openWorld.groundAt;const e=openWorld.fort.send({t:'place',type:'wall',mat:'wood',rot:0,filled:true,x:Math.round(${x}/F.CELL),y:Math.round(g(${x},${z})/F.CELL),z:Math.round(${z}/F.CELL)});await new Promise(r=>setTimeout(r,300));return e?{ok:e.ok,why:e.why}:null`);
  report.insideBuild = await place(report.spawn.x + 3, report.spawn.z);
  assert.equal(report.insideBuild?.ok, false, 'no building in the district');
  // Walk forward through the doorway.
  const before = await p.evaluate('openWorld.fort.world.pieces.size');
  await p.evaluate(`dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))`);
  let seen = '';
  for (let i = 0; i < 60; i++) { await sleep(150); const s = await ev(p, `return {z:openWorld.pos.z,text:document.getElementById('status').textContent,on:document.getElementById('status').classList.contains('on')}`); if (s.on && /free world/i.test(s.text)) seen = s.text; if (s.z > -4) break; }
  await p.evaluate(`dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))`);
  report.walked = await ev(p, `return {x:+openWorld.pos.x.toFixed(1),z:+openWorld.pos.z.toFixed(1)}`);
  report.crossingMessage = seen;
  assert.ok(report.walked.z > -16, 'walking forward took the player through the doorway');
  assert.ok(seen, 'crossing the threshold says so');
  await p.evaluate(`openWorld.lookAt(${report.spawn.x},3,-16)`); await sleep(1200);
  await p.shot(path.join(out, `door-2-looking-back-${mobile ? 'mobile' : 'desktop'}.jpg`));
  report.outsideBuild = await place(report.walked.x + 3, report.walked.z + 6);
  assert.notEqual(report.outsideBuild?.ok, false, 'building works in the free world: ' + report.outsideBuild?.why);
  const after = await p.evaluate('openWorld.fort.world.pieces.size');
  report.piecesAdded = after - before;
  assert.ok(after > before, 'the piece is there');
  await ev(p, `for(const [id] of [...openWorld.fort.world.pieces].slice(${before}))openWorld.fort.send({t:'remove',id});await new Promise(r=>setTimeout(r,300));return 1`);
  // The emulated phone's 512 px texture limit makes three.js warn for every larger texture: not a fault.
  const problems = p.problems.filter(m => !/Texture has been resized/.test(m));
  report.problems = problems.slice(0, 6);
  assert.deepEqual(problems, [], 'no console problems');
  console.log(JSON.stringify(report, null, 1));
  console.log('Free World check passed: start page, district start, no building inside, through the doorway, building outside.');
} catch (e) { console.log(JSON.stringify(report, null, 1)); console.error(e.message); if (p.problems.length) console.error(p.problems.join('\n')); process.exitCode = 1; }
finally { await p.close(); }
