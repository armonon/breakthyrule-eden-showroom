// node tools/arena/topple-check.mjs [showroomUrl] [outDir]
// Landmark toppling and ways in: blowing out more than half of a landmark's ground floor on one side makes the rest tip
// over that way as one piece, land and lie as a ruin (cover and footing); a hole blown through the foot of another
// landmark's wall leaves a wall piece with a bottom, so you can crawl in.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const [url = 'http://127.0.0.1:8779/showroom.html', out = '/tmp/topple'] = process.argv.slice(2).filter(a => !a.startsWith('--'));
fs.mkdirSync(out, { recursive: true });
const p = await openPage({ width: 1440, height: 810 });
const J = async js => JSON.parse(await p.evaluate(`JSON.stringify((()=>{${js}})())`));
const r = {};
try {
  await p.goto(url); await p.ready().catch(() => {});
  for (let i = 0; i < 40 && !(await p.evaluate(`!!window.breakThyRuleShowroom?.battle?.()?.active?.()`).catch(() => false)); i++) { await p.evaluate(`window.S=breakThyRuleShowroom;document.getElementById('battle-launch').click();true`).catch(() => {}); await sleep(3000); }
  for (let i = 0; i < 240 && !(await p.evaluate(`S.battle().active()&&!S.worlds().loading()`).catch(() => false)); i++) await sleep(500);
  await p.evaluate(`S.battle()._debug.god();S.garden().district.prepare(S.garden().district.inspect().landmarks.map((l,i)=>i));true`).catch(() => {});
  // Wait for two landmark models to be indexed.
  for (let i = 0; i < 120; i++) { const n = await p.evaluate(`S.garden().district.breaker.inspect().sites.filter(s=>s.ready&&s.cells>40).length`); if (n >= 2) break; await sleep(1000); }
  const sites = await J(`const B=S.garden().district.breaker;return B.inspect().sites.filter(s=>s.ready&&s.cells>40).map(s=>({...s,...(({x,z,w,d,name})=>({x,z,w,d,name}))(B.site(s.id).site)}))`);
  assert.ok(sites.length >= 2, 'two landmarks ready: ' + JSON.stringify(sites.map(s => s.id)));
  const [a, b] = sites; r.a = a.id; r.b = b.id;
  // A: blow out the ground floor along its east half with small charges (no strikes count towards the last).
  // Watch from the open square (the Commons) when the landmark is in sight of it, else from beside it.
  const view = await J(`const A=window.nightLayout?.arena,s=${JSON.stringify(a)};return A&&Math.hypot(A.x-s.x,A.z-s.z)<45?{x:A.x,z:A.z}:{x:s.x+s.w/2+12,z:s.z}`);
  await p.evaluate(`S.battle()._debug.place(${view.x},${view.z},${a.x},${a.z});true`); await sleep(1500); await p.shot(`${out}/before.jpg`);
  r.blasts = await J(`const B=S.garden().district.breaker,s=${JSON.stringify(a)};const T=THREE;let n=0;
   for(let x=s.x;x<=s.x+s.w/2+1;x+=1.5)for(let z=s.z-s.d/2-1;z<=s.z+s.d/2+1;z+=1.5){if(B.inspect().sites.find(q=>q.id===s.id).toppled)break;B.blast(new T.Vector3(x,.8,z),2.2,400,{strike:0});n++;}
   return {n,site:B.inspect().sites.find(q=>q.id===s.id),topples:B.inspect().topples};`);
  assert.ok(r.blasts.site.toppled, 'it toppled: ' + JSON.stringify(r.blasts.site));
  for (const ms of [400, 600, 600]) { await sleep(ms); await p.shot(`${out}/falling-${ms}-${Date.now() % 1000}.jpg`); }
  for (let i = 0; i < 40 && (await p.evaluate(`S.garden().district.breaker.inspect().topples`)); i++) await sleep(250);
  await sleep(800); await p.shot(`${out}/fallen.jpg`);
  r.after = await J(`const B=S.garden().district.breaker,d=S.garden().district;return {topples:B.inspect().topples,ruins:B.ruins('${a.id}').length,ruinWalls:d.walls.filter(W=>W.ruinOf==='${a.id}').length}`);
  assert.equal(r.after.topples, 0, 'it has landed'); assert.ok(r.after.ruins >= 1 && r.after.ruinWalls >= 1, 'it lies as a ruin with collision: ' + JSON.stringify(r.after));
  // B: one hole through the foot of a wall: a wall piece there gets a bottom.
  r.hole = await J(`const B=S.garden().district.breaker,d=S.garden().district,s=${JSON.stringify(b)};const T=THREE;
   const before=d.walls.filter(W=>W[5]).length;B.blast(new T.Vector3(s.x-s.w/2+3,.7,s.z+s.d/2),1.9,600,{strike:0});
   const gaps=d.walls.filter(W=>W[5]>0);return {before,gaps:gaps.length,sample:gaps.slice(0,3).map(W=>W.map(v=>+v.toFixed(2))),site:B.inspect().sites.find(q=>q.id===s.id)}`);
  assert.ok(r.hole.gaps > r.hole.before, 'a hole at the foot of a wall leaves a way in: ' + JSON.stringify(r.hole));
  assert.ok(!r.hole.site.toppled, 'one hole does not topple it');
  r.problems = p.problems.filter(x => /^EXC/.test(x)).slice(0, 6);
  assert.deepEqual(r.problems, [], 'no page errors');
  console.log(JSON.stringify(r)); console.log('Topple check passed.');
} catch (e) { console.log(JSON.stringify(r)); console.error(e.message); process.exitCode = 1; }
finally { await p.close(); }
