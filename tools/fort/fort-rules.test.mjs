// node --test tools/fort/fort-rules.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../fort-rules.js';
const F=globalThis.FortRules;

const put=(world,type,mat,x,y,z,rot=0,actor=null)=>{const e=F.apply(world,{t:'place',type,mat,x,y,z,rot,filled:true},actor);assert.equal(e.ok,true,`${type} at ${x},${y},${z}: ${e.why}`);return e.id;};
// A square tower: four walls and a floor per storey (a storey is 7 cells: 3 m of wall and a 0.5 m floor).
function tower(world,x,z,storeys,mat='stone'){
  const ids=[];
  for(let s=0;s<storeys;s++){const y=s*7;
    ids.push(put(world,'wall',mat,x,y,z,0),put(world,'wall',mat,x,y,z+5,0),put(world,'wall',mat,x,y,z,1),put(world,'wall',mat,x+5,y,z,1),put(world,'floor',mat,x,y+6,z,0));}
  return ids;
}
const cellCount=world=>[...world.pieces.values()].reduce((n,p)=>n+F.popcount(p.mask),0);
const wallIndex=(u,v)=>u+6*v;

test('the same operations give the same world and the same collapse, every time',()=>{
  const run=()=>{const w=F.createWorld({seed:42});tower(w,0,0,3);put(w,'wall','wood',12,0,0,0);
    const events=[F.apply(w,{t:'hit',o:[1.5,1.2,-5],d:[0,0,1],dmg:25}),F.apply(w,{t:'blast',c:[13.5,1.5,0],r:1}),F.apply(w,{t:'blast',c:[1.5,.25,1.5],r:2.2})];
    return JSON.stringify([events,F.serialise(w)]);};
  const a=run();assert.equal(a,run());
  const [events]=JSON.parse(a);assert.ok(events[2].debris.length>10);
  assert.notEqual(events[1].seed,events[2].seed);
});

test('a blast leaves a round hole, larger in wood than in stone',()=>{
  const holes={};
  for(const mat of ['stone','wood','metal']){
    const w=F.createWorld(),id=put(w,'wall',mat,0,0,0,0),e=F.apply(w,{t:'blast',c:[1.5,1.5,.25],r:1,power:0});
    assert.equal(e.ok,true);const gone=new Set(e.debris.filter(d=>d.kind==='blast'&&d.id===id).flatMap(d=>d.cells));
    holes[mat]=gone.size;
    // Round: exactly the cells whose middle is within the material's radius, and mirror-symmetric.
    const r=F.MATERIALS[mat].blast;
    for(let v=0;v<6;v++)for(let u=0;u<6;u++){const dx=(u+.5)*.5-1.5,dy=(v+.5)*.5-1.5,inside=dx*dx+dy*dy<=r*r;
      assert.equal(gone.has(wallIndex(u,v)),inside,`${mat} cell ${u},${v}`);
      assert.equal(gone.has(wallIndex(u,v)),gone.has(wallIndex(5-u,5-v)));}
    // What stands afterwards is the wall minus the hole (and, in wood, minus the corners the hole cut off).
    const p=w.pieces.get(id);if(mat!=='wood')assert.equal(F.popcount(p.mask),36-gone.size);else assert.equal(F.popcount(p.mask),2,'two base corners stand, the top corners fell');
  }
  assert.equal(holes.stone,12);assert.ok(holes.wood>holes.stone);assert.ok(holes.metal<holes.stone);
});

test('a blast cracks the shell around the hole and reaches across pieces',()=>{
  const w=F.createWorld(),a=put(w,'wall','stone',0,0,0,0),b=put(w,'wall','stone',6,0,0,0);
  const e=F.apply(w,{t:'blast',c:[3,1.5,.25],r:1});
  assert.deepEqual(e.set.map(s=>s[0]),[a,b]);
  for(const id of [a,b]){const p=w.pieces.get(id);assert.ok(F.popcount(p.mask)<36);assert.ok(p.dmg&&p.dmg.some(v=>v>0),'cells round the hole are cracked');}
});

test('bullets add up on one cell until it breaks; wood chips faster than stone',()=>{
  const shots=mat=>{const w=F.createWorld(),id=put(w,'wall',mat,0,0,0,0);let n=0,e;
    do{e=F.apply(w,{t:'hit',o:[1.3,1.3,-4],d:[0,0,1],dmg:25});n++;assert.equal(e.hit.id,id);}while(!e.hit.broke&&n<100);
    assert.equal(F.popcount(w.pieces.get(id).mask),35);return n;};
  assert.equal(shots('wood'),3);assert.equal(shots('stone'),9);assert.ok(shots('metal')>shots('stone'));
  const w=F.createWorld();put(w,'wall','stone',0,0,0,0);
  const e=F.apply(w,{t:'hit',o:[1.3,1.3,-4],d:[0,0,1],dmg:25});
  assert.deepEqual(e.hit.normal,[0,0,-1]);assert.ok(Math.abs(e.hit.point[2])<1e-9);assert.equal(e.hit.cell,wallIndex(2,2));
  assert.equal(F.apply(w,{t:'hit',o:[1.3,9,-4],d:[0,0,1],dmg:25}).ok,false);
});

test('level 1: cells cut off from the rest of their piece fall',()=>{
  const w=F.createWorld(),id=put(w,'wall','stone',0,0,0,0);
  const e=F.apply(w,{t:'carve',id,cells:[0,1,2,3,4,5].map(u=>wallIndex(u,3))});
  const falls=e.debris.filter(d=>d.kind==='fall');
  assert.equal(falls.length,1);assert.equal(falls[0].cells.length,12);
  assert.equal(F.popcount(w.pieces.get(id).mask),18);
  // An island left in mid-air by two cuts falls as its own group.
  const w2=F.createWorld(),id2=put(w2,'wall','stone',0,0,0,0);
  const e2=F.apply(w2,{t:'carve',id:id2,cells:[wallIndex(2,4),wallIndex(3,3),wallIndex(3,5),wallIndex(4,4),wallIndex(3,4)]});
  assert.equal(e2.debris.filter(d=>d.kind==='fall').length,0,'nothing was cut off yet');
  const e3=F.apply(w2,{t:'carve',id:id2,cells:[0,1,2,3,4,5].map(u=>wallIndex(u,2)).concat([0,1,2,3,4,5].map(u=>wallIndex(u,4)))});
  assert.equal(e3.debris.filter(d=>d.kind==='fall').length,4,'rows 3 and 5 fall, each in two halves');
});

test('level 2: support runs out with distance, further in stone than in wood',()=>{
  const span=mat=>{const w=F.createWorld();put(w,'wall',mat,0,0,0,0);put(w,'floor',mat,0,6,0,0);let n=0;
    while(F.apply(w,{t:'place',type:'floor',mat,x:6*(n+1),y:6,z:0,rot:0,filled:true}).ok)n++;return n;};
  assert.equal(span('wood'),2);assert.equal(span('stone'),4);assert.equal(span('thatch'),1);
  const w=F.createWorld();put(w,'wall','wood',0,0,0,0);put(w,'floor','wood',0,6,0,0);put(w,'floor','wood',6,6,0,0);
  assert.equal(F.preview(w,{type:'floor',mat:'wood',x:12,y:6,z:0,rot:0}).level,'yellow');
  assert.equal(F.preview(w,{type:'floor',mat:'wood',x:18,y:6,z:0,rot:0}).why,'unsupported');
  assert.equal(F.preview(w,{type:'wall',mat:'wood',x:30,y:0,z:0,rot:0}).level,'green');
  assert.equal(F.preview(w,{type:'wall',mat:'wood',x:30,y:9,z:0,rot:0}).ok,false,'nothing floats');
  // Take the wall away and every floor it carried falls, nearest first.
  const wall=[...w.pieces.values()].find(p=>p.type==='wall');
  const e=F.apply(w,{t:'remove',id:wall.id});
  const falls=e.debris.filter(d=>d.kind==='piece');
  assert.equal(falls.length,2);assert.equal(w.pieces.size,0);
  assert.ok(falls[0].delay<=falls[1].delay&&falls[1].delay>0);
});

test('level 3: a link held by too few cells lets go',()=>{
  const build=()=>{const w=F.createWorld(),a=put(w,'wall','stone',0,0,0,0),b=put(w,'wall','stone',0,6,0,0);return {w,a,b};};
  // Half the shared edge left: still held.
  let {w,a,b}=build();F.apply(w,{t:'carve',id:a,cells:[0,1,2].map(u=>wallIndex(u,5))});
  assert.ok(w.pieces.has(b));assert.equal(F.supportOf(w).get(b),9);
  // A third left: held, but weaker.
  F.apply(w,{t:'carve',id:a,cells:[wallIndex(3,5)]});assert.ok(w.pieces.has(b));assert.equal(F.supportOf(w).get(b),8);
  // One cell of six left: the wall above comes down although it still touches.
  const e=F.apply(w,{t:'carve',id:a,cells:[wallIndex(4,5)]});
  assert.ok(!w.pieces.has(b));assert.ok(F.has(w.pieces.get(a).mask,wallIndex(5,5)));
  assert.deepEqual(e.del,[b]);assert.equal(e.debris.find(d=>d.id===b).kind,'piece');
  // The same at the ground: a wall standing on one cell of its base row falls.
  ({w,a}=build());const e2=F.apply(w,{t:'carve',id:a,cells:[0,1,2,3,4].map(u=>wallIndex(u,0))});
  assert.equal(w.pieces.size,0,'one base cell cannot carry two walls');assert.equal(e2.debris.filter(d=>d.kind==='piece').length,2);
  // A small stub on one base cell does stand (with nothing left above to fall on it: see the crush test).
  ({w,a,b}=build());F.apply(w,{t:'remove',id:b});F.apply(w,{t:'carve',id:a,cells:[1,2,3,4,5].flatMap(u=>[0,1,2,3,4,5].map(v=>wallIndex(u,v))).concat([wallIndex(0,3)])});
  assert.equal(cellCount(w),3);
});

test('falling sections crush what they land on, and what that breaks falls too',()=>{
  // Two stone floors carried by one stone wall, over a wooden floor on the ground. Take the wall away: the stone lands on the wood.
  const scene=()=>{const w=F.createWorld(),low=put(w,'floor','wood',6,0,0,0),wall=put(w,'wall','stone',0,0,0,0);put(w,'floor','stone',0,6,0,0);put(w,'floor','stone',6,6,0,0);return {w,low,wall};};
  const {w,low,wall}=scene(),before=F.popcount(w.pieces.get(low).mask);
  const e=F.apply(w,{t:'remove',id:wall});
  assert.ok(e.crushed>0,'something landed on something');
  assert.ok((w.pieces.has(low)?F.popcount(w.pieces.get(low).mask):0)<before,'the floor below lost cells');
  const crush=e.debris.filter(d=>d.kind==='crush');assert.ok(crush.length>0);
  for(const d of crush)assert.ok(d.delay>.5,'crushed cells wait for what lands on them');
  // The same operation on a second world gives the same result (followers and the server agree).
  const v=scene();F.apply(v.w,{t:'remove',id:v.wall});assert.deepEqual(F.serialise(v.w),F.serialise(w));
  // A short drop does nothing: a cell resting on another is not crushed.
  const s=F.createWorld(),id=put(s,'wall','stone',0,0,0,0);
  const e3=F.apply(s,{t:'carve',id,cells:[0,1,2,3,4,5].map(u=>wallIndex(u,3))});assert.ok(!e3.crushed);
});

test('a tower comes down when its base is blasted, rippling out from the blast',()=>{
  const w=F.createWorld({seed:9}),ids=tower(w,0,0,3);
  assert.equal(w.pieces.size,15);
  const before=cellCount(w),e=F.apply(w,{t:'blast',c:[1.5,.25,1.5],r:2.2});
  assert.equal(w.pieces.size,0,'nothing is left standing');
  assert.equal(e.del.length,15);
  const cells=e.debris.reduce((n,d)=>n+d.cells.length,0);assert.equal(cells,before,'every cell is accounted for in the debris');
  const falls=e.debris.filter(d=>d.kind!=='blast');
  for(let i=1;i<e.debris.length;i++)assert.ok(e.debris[i].delay>=e.debris[i-1].delay,'ordered by delay');
  const top=falls.filter(d=>d.y>=14),bottom=falls.filter(d=>d.y<7);
  assert.ok(Math.min(...top.map(d=>d.delay))>Math.max(...bottom.map(d=>d.delay))-.2,'the top lets go after the bottom');
  assert.ok(Math.max(...falls.map(d=>d.delay))<2.5);
  // One rocket in one wall does not fell it: the other walls still carry the tower.
  const w2=F.createWorld({seed:9});tower(w2,0,0,3);
  F.apply(w2,{t:'blast',c:[1.5,.75,0],r:1});assert.equal(w2.pieces.size,15);
});

test('colliders: an intact wall is one box; holes split it without losing or adding volume',()=>{
  const w=F.createWorld(),id=put(w,'wall','stone',0,0,0,0);let c=F.colliders(w,w.pieces.get(id));
  assert.deepEqual(c.walls,[[1.5,.25,3,.5,3]]);assert.equal(c.surfaces.length,0);
  const turned=put(w,'wall','stone',12,0,0,1);assert.deepEqual(F.colliders(w,w.pieces.get(turned)).walls,[[6.25,1.5,.5,3,3]]);
  const rev=w.rev;F.apply(w,{t:'hit',o:[1.3,1.3,-4],d:[0,0,1],dmg:5});
  assert.equal(w.rev,rev,'damage that removes no cell does not rebuild collision');
  F.apply(w,{t:'blast',c:[1.5,1.5,.25],r:1,power:0});assert.ok(w.rev>rev);
  const p=w.pieces.get(id);c=F.colliders(w,p);
  const volume=c.boxes.reduce((s,b)=>s+(b[3]-b[0])*(b[4]-b[1])*(b[5]-b[2]),0);
  assert.ok(Math.abs(volume-F.popcount(p.mask)*.125)<1e-9);assert.ok(c.boxes.length<=8,`${c.boxes.length} boxes`);
  assert.ok(c.surfaces.length>0&&c.surfaces.every(s=>s.bottom>0&&s.top>s.bottom),'boxes over the hole have an underside');
  assert.equal(F.worldColliders(w),F.worldColliders(w),'cached until cells change');
  // Stairs become treads no higher than the game can step.
  const stairs=put(w,'stairs','stone',30,0,0,0),tops=F.colliders(w,w.pieces.get(stairs)).boxes.map(b=>b[4]).sort((a,b)=>a-b);
  assert.equal(tops.length,12);assert.equal(tops[0],.125);assert.equal(tops[11],2.875);for(let i=1;i<tops.length;i++)assert.ok(tops[i]-tops[i-1]<=.45);
  // A gate lets you through when open.
  const gate=put(w,'gate','wood',42,0,0,0),shut=F.colliders(w,w.pieces.get(gate)).boxes.length;F.apply(w,{t:'toggle',id:gate});
  assert.equal(shut,1);assert.equal(F.colliders(w,w.pieces.get(gate)).boxes.length,3);
  assert.equal(F.raycast(w,[22.5,1,-3],[0,0,1]),null,'and rays pass an open leaf');
});

test('building: outlines fill from what holds them, repair and upgrade work in place',()=>{
  const w=F.createWorld(),e=F.apply(w,{t:'place',type:'wall',mat:'wood',x:0,y:0,z:0,rot:0});
  assert.equal(e.ok,true);const p=w.pieces.get(e.id);assert.equal(F.popcount(p.mask),0);assert.equal(F.worldColliders(w).walls.length,0);
  assert.equal(F.apply(w,{t:'fill',id:p.id,cells:[wallIndex(2,5)]}).why,'unsupported','a cell in mid-air is refused');
  let n=0;while(F.apply(w,{t:'fillNear',id:p.id,n:4,p:[1.5,3,.25]}).ok)n++;
  assert.equal(n,9);assert.ok(F.isFull(p));
  assert.equal(F.raycast(w,[1.5,1,-3],[0,0,1],50,'full').id,p.id);
  F.apply(w,{t:'blast',c:[1.5,1.5,.25],r:.6,power:200});const holed=F.popcount(p.mask);assert.ok(holed<36);
  assert.equal(F.apply(w,{t:'repair',id:p.id,n:36,p:[1.5,1.5,.25]}).ok,true);assert.ok(F.isFull(p));assert.equal(p.dmg,null);
  assert.equal(F.apply(w,{t:'upgrade',id:p.id,mat:'stone'}).ok,true);assert.equal(p.mat,'stone');
  assert.equal(F.apply(w,{t:'place',type:'wall',mat:'wood',x:0,y:0,z:0,rot:0}).why,'overlap');
  assert.deepEqual(F.snap('wall',0,1.4,.1,.2),{x:0,y:0,z:0});assert.deepEqual(F.snap('wall',1,2.8,0,1.4),{x:5,y:0,z:0});
  assert.deepEqual(F.snap('floor',0,4.6,3.1,1.4),{x:6,y:6,z:0});
});

test('a banner claims the ground for its team',()=>{
  const w=F.createWorld(),red={team:'red'},blue={team:'blue'};
  put(w,'banner','wood',0,0,0,0,red);
  assert.equal(F.apply(w,{t:'place',type:'wall',mat:'wood',x:6,y:0,z:0,rot:0,filled:true},blue).why,'claimed');
  const id=put(w,'wall','wood',6,0,0,0,red);
  assert.equal(F.apply(w,{t:'carve',id,cells:[0]},blue).why,'claimed');
  assert.equal(F.apply(w,{t:'blast',c:[4.5,1.5,.25],r:1},blue).ok,true,'attacking is never restricted');
  assert.equal(F.apply(w,{t:'place',type:'wall',mat:'wood',x:120,y:0,z:0,rot:0,filled:true},blue).ok,true);
});

test('a world survives a round trip through JSON, and followers stay identical',()=>{
  const w=F.createWorld({seed:5}),follower=F.createWorld({seed:5}),log=[];
  const run=(op,actor)=>{const e=F.apply(w,op,actor);if(e.ok){const wire=JSON.parse(JSON.stringify(e));log.push(wire);F.applyEvent(follower,wire);}return e;};
  for(const [type,x,y,z,rot] of [['wall',0,0,0,0],['wall',0,0,5,0],['wall',0,0,0,1],['wall',5,0,0,1],['floor',0,6,0,0],['stairs',9,0,0,0],['roof',0,7,0,0],['gate',18,0,0,0],['ladder',24,0,0,0]])
    run({t:'place',type,mat:'stone',x,y,z,rot,filled:true});
  run({t:'place',type:'wall',mat:'wood',x:30,y:0,z:0,rot:0});
  run({t:'hit',o:[1.3,1.3,-4],d:[0,0,1],dmg:60});run({t:'blast',c:[1.5,.5,0],r:1.2});run({t:'toggle',id:8});run({t:'strike',id:6,cell:0,dmg:500});
  const text=JSON.stringify(F.serialise(w));
  assert.equal(JSON.stringify(F.serialise(follower)),text);
  const again=F.deserialise(JSON.parse(text));
  assert.equal(JSON.stringify(F.serialise(again)),text);assert.equal(again.pieces.get(8).open,true);
  // The restored world goes on exactly as the original does.
  const op={t:'blast',c:[1.5,.25,1.5],r:2.2};
  assert.equal(JSON.stringify(F.apply(again,op)),JSON.stringify(F.apply(w,op)));
  assert.throws(()=>F.deserialise({v:1,seed:1,next:5,events:0,pieces:[[1,'wall','stone',0,0,0,0,[0xffffffff,0xffffffff],[],0,'']]}),/Invalid fort piece/);
});

test('speed: a full world of 3,000 pieces solves, blasts and collides quickly',()=>{
  const w=F.createWorld();let t=performance.now();
  for(let i=0;w.pieces.size+15<=3000;i++)tower(w,(i%14)*9,Math.floor(i/14)*9,3);
  const build=performance.now()-t;assert.equal(w.pieces.size,3000);
  t=performance.now();F.supportOf(w);const solve=performance.now()-t;
  t=performance.now();const hit=F.apply(w,{t:'hit',o:[1.3,1.3,-4],d:[0,0,1],dmg:25});const shot=performance.now()-t;assert.equal(hit.ok,true);
  t=performance.now();const e=F.apply(w,{t:'blast',c:[1.5,.25,1.5],r:2.2});const blast=performance.now()-t;assert.equal(e.del.length,15);
  t=performance.now();const c=F.worldColliders(w);const collide=performance.now()-t;
  t=performance.now();const size=JSON.stringify(F.serialise(w)).length;const save=performance.now()-t;
  console.log(`  3,000 pieces: build ${build.toFixed(0)} ms, full solve ${solve.toFixed(1)} ms, shot ${shot.toFixed(2)} ms, tower blast ${blast.toFixed(1)} ms, colliders ${collide.toFixed(1)} ms (${c.walls.length+c.surfaces.length} boxes), save ${save.toFixed(1)} ms (${(size/1024).toFixed(0)} KB)`);
  // Generous limits: these catch a rule that has gone quadratic, not a busy machine.
  assert.ok(solve<400,`solve ${solve}`);assert.ok(blast<400,`blast ${blast}`);assert.ok(shot<200,`shot ${shot}`);assert.ok(collide<800,`colliders ${collide}`);assert.ok(build<30000,`build ${build}`);
});
