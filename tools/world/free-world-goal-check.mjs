// node tools/world/free-world-goal-check.mjs http://127.0.0.1:8791 <out-dir> [--mobile]
// The Free World as a mode (open-world-mode.js): the loading bar climbs and goes, the title card waits for START,
// the palace card tracks the nearest palace not yet found, walking onto its plaza finds it (banner, count, rank),
// the find survives a reload, the waystone takes you back, and raising fort pieces counts. Clears its progress.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const [base = 'http://127.0.0.1:8791', out = '.', ...flags] = process.argv.slice(2), mobile = flags.includes('--mobile');
fs.mkdirSync(out, { recursive: true });
const view = mobile ? { width: 844, height: 390, deviceScaleFactor: 2, mobile: true } : { width: 1440, height: 810 }, tag = mobile ? 'mobile' : 'desktop';
const ev = async (p, js) => { const v = await p.evaluate(`(async()=>JSON.stringify(await (async()=>{${js}})()))()`); return v === undefined ? undefined : JSON.parse(v); };
const shot = (p, name) => p.shot(path.join(out, `free-world-${name}-${tag}.jpg`));
const seed = 4000 + Math.floor(Math.random() * 999);         // a fresh land, so no saved progress is in the way
const report = { seed };
const p = await openPage(view);
try {
  await p.goto(`${base}/open-world.html?server=0&seed=${seed}`);
  // The loading bar: it shows, climbs, and goes.
  const bars = [];
  for (let i = 0; i < 600; i++) {
    const s = await ev(p, `const l=document.getElementById('world-loading');return l?{hidden:l.hidden,pct:+(l.querySelector('.wl-bar').getAttribute('aria-valuenow')||0),sub:l.querySelector('.wl-sub').textContent}:null`).catch(() => null);
    if (s) { bars.push(s); if (bars.length === 6 || (s.pct >= 40 && !report.midShot)) { report.midShot = s.pct; await shot(p, '1-loading'); } if (s.hidden) break; }
    await sleep(150);
  }
  report.loading = { samples: bars.length, first: bars[0], last: bars.at(-1), stages: [...new Set(bars.map(b => b.sub))] };
  assert.ok(bars.length > 3 && bars.at(-1).hidden, 'the loading screen shows and goes');
  assert.ok(bars.some(b => b.pct > 0 && b.pct < 100), 'the bar shows real progress');
  for (let i = 1; i < bars.length; i++) assert.ok(bars[i].pct >= bars[i - 1].pct || bars[i].hidden, 'the bar never goes back');
  // The title card waits; keys do nothing until START.
  await sleep(1200);
  report.title = await ev(p, `const t=document.getElementById('fw-title');return {shown:!t.hidden,phase:openWorld.mode.phase,text:t.querySelector('.fw-name').textContent,keys:t.querySelectorAll('.fw-keys li').length,progress:t.querySelector('.fw-progress').textContent}`);
  assert.ok(report.title.shown && report.title.phase === 'title', 'the title card is up');
  await shot(p, '2-title');
  const z0 = await p.evaluate('openWorld.pos.z');
  await p.evaluate(`dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))`); await sleep(800); await p.evaluate(`dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))`);
  assert.ok(Math.abs((await p.evaluate('openWorld.pos.z')) - z0) < .05, 'no walking behind the title card');
  await p.evaluate(`document.getElementById('fw-start').click()`);
  for(let i=0;i<400&&(await p.evaluate(`openWorld.mode.phase`))!=='play';i++)await new Promise(r=>setTimeout(r,100)); // START waits until the city behind the title is finished await sleep(900);
  report.started = await ev(p, `return {phase:openWorld.mode.phase,title:document.getElementById('fw-title').hidden,card:!document.getElementById('fw-goal').hidden,state:openWorld.mode.state()}`);
  assert.equal(report.started.phase, 'play'); assert.ok(report.started.card, 'the palace card shows');
  const target = report.started.state.target;
  assert.ok(target && target.distance > 50, 'a palace is tracked: ' + JSON.stringify(target));
  await shot(p, '3-goal-hud');
  // The arrow turns with the view (its set angle; the drawn one eases there over 0.2 s): the palace a little to the right of where you look, the arrow leans right, and the
  // pillar of light stands right of the crosshair.
  report.arrow = await ev(p, `const opening=/^(Follow|Knock)/.test(document.querySelector('.fw-g-track span').textContent),t=openWorld.mode.state().target,q=openWorld.pos,b=opening?0:Math.atan2(t.x-q.x,t.z-q.z);/* a land never visited points at the watchtower straight down the road first */openWorld.turn(b+.35,.05);await new Promise(r=>setTimeout(r,2000));
    const a=parseFloat(document.querySelector('.fw-arrow').style.transform.slice(7)),m={a:Math.cos(a),b:Math.sin(a)},v=new THREE.Vector3();openWorld.scene.getObjectByName('Palace beacon').getWorldPosition(v);v.project(openWorld.camera);
    return {opening,lean:+Math.atan2(m.b,m.a).toFixed(2),beamX:+v.x.toFixed(2)}`);
  assert.ok(report.arrow.lean > .2 && report.arrow.lean < .5, 'the arrow leans right: ' + report.arrow.lean);
  assert.ok(report.arrow.opening || report.arrow.beamX > .05, 'the pillar stands right of the crosshair: ' + report.arrow.beamX);
  await shot(p, '3b-arrow-right');
  // Close to the palace: the beam and its name; onto the plaza: found.
  await p.evaluate(`openWorld.teleport(${target.x},${target.z}+140);openWorld.lookAt(${target.x},20,${target.z})`); await sleep(4000);
  report.approach = await ev(p, `return {track:document.querySelector('.fw-g-track').textContent,beam:openWorld.mode.state().beam}`);
  await shot(p, '4-approach');
  // A nearer palace met on the way takes over as the target, so the one walked to is read here.
  const walked = await ev(p, `const t=openWorld.mode.state().target;openWorld.teleport(t.x,t.z+t.d/2+8);openWorld.lookAt(t.x,10,t.z);return {id:t.id,kind:t.kind}`);
  let found = null;
  for (let i = 0; i < 30 && !found; i++) { await sleep(200); const s = await ev(p, 'return openWorld.mode.state()'); if (s.count === 1) found = s; }
  report.found = found && { count: found.count, rank: found.rank, kinds: Object.keys(found.found), banner: await p.evaluate(`document.getElementById('fw-banner').textContent`) };
  assert.ok(found, 'walking onto the plaza finds the palace');
  assert.equal(found.found[walked.kind]?.id, walked.id); assert.equal(found.rank, 'Scout');
  await sleep(600); await shot(p, '5-found');
  // Raise a few fort pieces out here: counted.
  const raised = await ev(p, `const F=openWorld.fort.F,q=openWorld.pos,before=openWorld.mode.state().raised;let n=0;for(let k=0;k<3;k++){const x=q.x+4+k*3.2,z=q.z+5,e=openWorld.fort.send({t:'place',type:'wall',mat:'wood',rot:0,filled:true,x:Math.round(x/F.CELL),y:Math.round(openWorld.groundAt(x,z)/F.CELL),z:Math.round(z/F.CELL)});if(e?.ok)n++;}await new Promise(r=>setTimeout(r,300));return {placed:n,counted:openWorld.mode.state().raised-before}`);
  report.raised = raised;
  assert.equal(raised.counted, raised.placed, 'fort pieces raised are counted');
  // Back to the doorway and out again by waystone.
  await p.evaluate(`dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT'}))`); await sleep(400);
  report.travel = await ev(p, `const l=[...document.querySelectorAll('#fw-travel .fw-t-list button')].map(b=>b.textContent);return {open:!document.getElementById('fw-travel').hidden,list:l}`);
  assert.ok(report.travel.open && report.travel.list.length === 2, 'the waystones list the doorway and the palace');
  await shot(p, '6-travel');
  await p.evaluate(`document.querySelector('#fw-travel .fw-t-list button').click()`); await sleep(1500);
  report.atDoor = await ev(p, `return {x:+openWorld.pos.x.toFixed(1),z:+openWorld.pos.z.toFixed(1),phase:openWorld.mode.phase}`);
  assert.ok(report.atDoor.z > -16 && report.atDoor.z < 20 && report.atDoor.phase === 'play', 'travelled to the doorway');
  // A reload keeps the find (localStorage, per seed).
  await p.goto(`${base}/open-world.html?server=0&seed=${seed}&title=0`);
  for (let i = 0; i < 400 && (await p.evaluate(`openWorld?.mode?.phase`).catch(() => null)) !== 'play'; i++) await sleep(200);
  report.reloaded = await ev(p, `const s=openWorld.mode.state();return {count:s.count,rank:s.rank,raised:s.raised,next:s.target&&s.target.kind}`);
  assert.equal(report.reloaded.count, 1, 'the find is kept');
  assert.notEqual(report.reloaded.next, walked.kind, 'the tracker moves on to a palace not yet found');
  await ev(p, `for(const [id] of [...openWorld.fort.world.pieces])openWorld.fort.send({t:'remove',id});openWorld.mode.reset();return 1`);
  const problems = p.problems.filter(m => !/Texture has been resized|GPU stall|parameter 'color'/.test(m));
  report.problems = problems.slice(0, 6);
  assert.deepEqual(problems, [], 'no console problems');
  console.log(JSON.stringify(report, null, 1));
  console.log('Free World goal check passed: loading bar, title card, tracker, find, waystone travel, saved progress.');
} catch (e) { console.log(JSON.stringify(report, null, 1)); console.error(e.message); if (p.problems.length) console.error(p.problems.slice(0, 10).join('\n')); process.exitCode = 1; }
finally { await p.close(); }
