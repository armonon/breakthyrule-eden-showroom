// node tools/world/open-fort-check.mjs http://127.0.0.1:8791 <out-dir> [--mobile]
// Building and destruction inside the open world, against a server that answers /api/open-world/<seed>/fort.
// Visitor A builds a small stone keep on open ground by a generated town, shoots it, rockets it, brings it down,
// and blows up a generated building with charges. Visitor B, in a second browser, must see the same fort, the same
// holes and the building gone. Sharing needs ?realm=0: with the Sky Realm on, every visitor's fort is their own. Everything A built is removed again at the end. Reports frame times throughout.
import fs from 'node:fs';
import path from 'node:path';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const [base = 'http://127.0.0.1:8791', out = '.', ...flags] = process.argv.slice(2), mobile = flags.includes('--mobile');
fs.mkdirSync(out, { recursive: true });
const view = mobile ? { width: 844, height: 390, deviceScaleFactor: 2, mobile: true } : { width: 1440, height: 810 };
const X = 744, Z = -148;                                       // open, level ground 14 m from a generated building
const ev = async (p, js) => { const v = await p.evaluate(`(async()=>JSON.stringify(await (async()=>{${js}})()))()`); return v === undefined ? undefined : JSON.parse(v); };
async function open(q) {
  const p = await openPage(view); await p.goto(`${base}/open-world.html?realm=0&title=0&${q}`);
  for (let i = 0; i < 300 && !(await p.evaluate('!!(window.openWorld?.ready&&openWorld.fortReady&&(openWorld.fort.net?.state==="online"||openWorld.fort.net?.state==="local"))').catch(() => false)); i++) await sleep(200);
  return p;
}
const frames = async p => ev(p, `const s=openWorld.stats();return {fps:+s.fps.toFixed(1),p95:+s.frameMs.p95.toFixed(1),max:+s.frameMs.max.toFixed(1),draws:s.drawCalls,ktris:Math.round(s.triangles/1000),moving:s.fort.moving,rubble:s.fort.rubble,pieces:s.fort.pieces,cells:s.fort.cells,heap:Math.round(s.heapMB)}`);
const report = {}, problems = [];
const a = await open(`at=${X},${Z + 16}&yaw=3.14159`);
try {
  report.net = await ev(a, 'return {state:openWorld.fort.net?.state,code:openWorld.fort.net?.code}');
  // A keep: four stone walls, a floor on top, a second storey, and a banner inside. Cells: 0.5 m; walls are 3 m long.
  const placed = await ev(a, `
    const F=openWorld.fort.F,g=openWorld.groundAt,before=new Set(openWorld.fort.world.pieces.keys());
    const y=Math.round(g(${X},${Z})/F.CELL),x=Math.round(${X}/F.CELL/3)*3,z=Math.round(${Z}/F.CELL/3)*3,ops=[];
    for(let s=0;s<2;s++){const yy=y+s*7;ops.push({type:'wall',x,y:yy,z:z+5},{type:'wall',x,y:yy,z},{type:'wall',x,y:yy,z,rot:1},{type:'wall',x:x+5,y:yy,z,rot:1},{type:'floor',x,y:yy+6,z});}
    const why=[];for(const o of ops){const e=openWorld.fort.send({t:'place',mat:'stone',rot:0,filled:true,...o});if(e&&!e.ok&&!e.pending)why.push(e.why);await new Promise(r=>setTimeout(r,120));}
    await new Promise(r=>setTimeout(r,1500));
    const mine=[...openWorld.fort.world.pieces.keys()].filter(id=>!before.has(id));window.__mine=mine;
    return {asked:ops.length,placed:mine.length,refused:why,ground:g(${X},${Z}),bottom:y*F.CELL};`);
  report.build = placed;
  const G0 = placed.ground;
  await openWorldLook(a, X + 1.5, Z + 18, X + 1.5, G0 + 3, Z + 1.5);
  await sleep(2500); await a.shot(path.join(out, `open-fort-${mobile ? 'mobile-' : ''}1-keep.jpg`)); report.keep = await frames(a);
  // Visitor B arrives and must see the same keep.
  const b = await open(`at=${X - 10},${Z + 14}&yaw=2.6`);
  try {
    const sameAtStart = await ev(b, `return openWorld.stats().fort.cells`), aCells = await ev(a, `return openWorld.stats().fort.cells`);
    report.secondVisitor = { cellsA: aCells, cellsB: sameAtStart, same: aCells === sameAtStart };
    // Rifle, then two rockets into the south wall, then a charge under the north-east corner.
    await openWorldLook(a, X + 1.5, Z + 14, X + 1.5, G0 + 1.7, Z + 1.5); await sleep(400);
    await ev(a, `const p=openWorld.pos;for(let i=0;i<20;i++){openWorld.fort.shoot(p.x,p.y,p.z,(Math.random()-.5)*.08,-.02,-1);await new Promise(r=>setTimeout(r,60));}return 0`);
    await ev(a, `const p=openWorld.pos;openWorld.fort.rocket(p.x,p.y-.1,p.z-.8,0,-.01,-1);await new Promise(r=>setTimeout(r,900));openWorld.fort.rocket(p.x-1,p.y+.5,p.z-.8,0,-.01,-1);return 0`);
    await sleep(700); await a.shot(path.join(out, `open-fort-${mobile ? 'mobile-' : ''}2-rocket-hole.jpg`));
    await sleep(2500); report.afterRockets = await frames(a);
    const holeA = await ev(a, 'return openWorld.stats().fort.cells'), holeB = await ev(b, 'return openWorld.stats().fort.cells');
    report.holes = { cellsA: holeA, cellsB: holeB, same: holeA === holeB, lost: aCells - holeA };
    await openWorldLook(a, X + 10, Z + 16, X + 1.5, G0 + 4, Z + 1.5); await sleep(300);
    await ev(a, `const y=openWorld.groundAt(${X},${Z})+.4;openWorld.fort.blast(${X},y,${Z + 2.75},2.3,900);openWorld.fort.blast(${X + 2.75},y,${Z + 2.75},2.3,900);openWorld.fort.blast(${X + 1.5},y,${Z + .1},2.3,900);return 0`);
    await sleep(1200); await a.shot(path.join(out, `open-fort-${mobile ? 'mobile-' : ''}3-keep-falling.jpg`));
    await sleep(5000); report.afterCollapse = await frames(a);
    await a.shot(path.join(out, `open-fort-${mobile ? 'mobile-' : ''}4-keep-rubble.jpg`));
    const fellA = await ev(a, 'return openWorld.stats().fort.cells'), fellB = await ev(b, 'return openWorld.stats().fort.cells');
    report.collapse = { cellsA: fellA, cellsB: fellB, same: fellA === fellB, fell: holeA - fellA };
    // A generated building, brought down with charges against its face.
    const target = await ev(a, `
      let best=null;const o=[${X},${Z}];
      for(let cx=Math.floor(${X}/64)-1;cx<=Math.floor(${X}/64)+1;cx++)for(let cz=Math.floor(${Z}/64)-1;cz<=Math.floor(${Z}/64)+1;cz++)
       for(const b of openWorld.gen.chunk(cx,cz,openWorld.edits()[cx+','+cz]).buildings){const d=Math.hypot((b.x0+b.x1)/2-o[0],(b.z0+b.z1)/2-o[1]);if(!best||d<best.d)best={d,id:b.id,cx,cz,x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,base:b.base,top:b.tier?b.tier.top:b.top,floors:b.floors,hp:openWorld.hpOf(b)};}
      return best;`);
    report.target = target;
    const face = [(target.x0 + target.x1) / 2, target.z1 + .2];
    openWorldTeleport(a, face[0] + 18, face[1] + 26); openWorldLook(a, face[0] + 18, face[1] + 26, face[0], target.base + (target.top - target.base) / 2, face[1] - 3);
    await sleep(1500);
    const charges = Math.ceil(target.hp / 900) + 1;
    for (let i = 0; i < charges; i++) {
      await ev(a, `openWorld.fort.blast(${face[0] + (i % 3 - 1) * 3},${target.base + .6 + (i % 2) * 1.5},${face[1]},1.8,900);return 0`);
      await sleep(i === charges - 1 ? 900 : 250);
    }
    await a.shot(path.join(out, `open-fort-${mobile ? 'mobile-' : ''}5-building-falling.jpg`));
    await sleep(4000); report.afterBuilding = await frames(a);
    await a.shot(path.join(out, `open-fort-${mobile ? 'mobile-' : ''}6-building-down.jpg`));
    report.building = { charges, downForA: await ev(a, `return !!openWorld.edits()['${target.cx},${target.cz}']?.gone?.includes('${target.id}')`) };
    await sleep(6000);                                           // B's next pull of the world's differences
    report.building.downForB = await ev(b, `await openWorld.sync.pull();return !!openWorld.edits()['${target.cx},${target.cz}']?.gone?.includes('${target.id}')`);
    problems.push(...a.problems, ...b.problems);
    // Remove what is left of the keep. The building stays down: differences are add-only by design; reset the world to undo.
    await openWorldTeleport(a, X + 1.5, Z + 9); await sleep(800);
    report.cleanup = await ev(a, `const ids=[...openWorld.fort.world.pieces.keys()].filter(id=>window.__mine.includes(id));for(const id of ids)openWorld.fort.send({t:'remove',id});
      await new Promise(r=>setTimeout(r,1500));return {removed:ids.length,left:openWorld.stats().fort.pieces};`);
  } finally { await b.close(); }
} finally { await a.close(); }
function openWorldLook(p, x, z, lx, ly, lz) { return p.evaluate(`openWorld.teleport(${x},${z});openWorld.lookAt(${lx},${ly},${lz})`); }
function openWorldTeleport(p, x, z) { return p.evaluate(`openWorld.teleport(${x},${z})`); }
report.problems = problems.slice(0, 6);
console.log(JSON.stringify(report, null, 1));
fs.writeFileSync(path.join(out, `open-fort-${mobile ? 'mobile' : 'desktop'}.json`), JSON.stringify(report, null, 1));
const bad = [report.net?.state !== 'online' && 'A never joined the shared world', !report.secondVisitor?.same && 'B arrived to a different fort', !report.holes?.same && 'different holes', !report.collapse?.same && 'different ruins', !(report.building?.downForA && report.building?.downForB) && 'the building is not down for both'].filter(Boolean);
console.log(bad.length ? 'FAILED: ' + bad.join(', ') : 'Shared fort check passed.'); process.exit(bad.length ? 1 : 0);
