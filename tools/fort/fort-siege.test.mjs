// node --test tools/fort/fort-siege.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../fort-rules.js';
import '../../fort-siege.js';
const F=globalThis.FortRules,Siege=globalThis.FortSiege;
const put=(w,type,mat,x,y,z,rot=0)=>{const e=F.apply(w,{t:'place',type,mat,x,y,z,rot,filled:true},{team:'red'});assert.equal(e.ok,true,type+' '+e.why);return e.id;};
// A banner inside a closed square of walls (two walls a side), optionally with a gap left in the south side.
function keep(mat,gap=false){
  const w=F.createWorld({seed:3});put(w,'banner',mat==='stone'?'stone':'wood',0,0,0);
  for(const x of [-6,0]){put(w,'wall',mat,x,0,-6);if(!(gap&&x===0))put(w,'wall',mat,x,0,5);}
  for(const z of [-6,0]){put(w,'wall',mat,-6,0,z,1);put(w,'wall',mat,5,0,z,1);}
  return w;
}
const cells=w=>[...w.pieces.values()].reduce((n,p)=>n+F.popcount(p.mask),0);
function run(w,seconds,options={}){
  const log=[],siege=Siege.create({F,world:w,seed:11,rest:2,send:op=>{const e=F.apply(w,op);log.push([op.t,e.ok,e.ok?e.debris.length:e.why]);return e;},...options});
  assert.equal(siege.start(),true);for(let i=0;i<seconds*60;i++)siege.tick(1/60);return {siege,log,s:siege.state};
}

test('attackers walk in, break the base of a wooden wall, reach the banner and take it',()=>{
  const w=keep('wood'),before=cells(w),{s,log}=run(w,90);
  assert.ok(log.filter(l=>l[0]==='strike'&&l[1]).length>5,'they struck the walls');
  assert.ok(cells(w)<before-6,'they cut a way in at the base');
  assert.equal(s.phase,'lost');assert.equal(s.bannerHp,0);
});

test('the same siege plays out the same way every time',()=>{
  const a=run(keep('wood'),40),b=run(keep('wood'),40);
  assert.equal(JSON.stringify(a.log),JSON.stringify(b.log));assert.equal(JSON.stringify(a.s.attackers),JSON.stringify(b.s.attackers));
});

test('they path round standing cells: through a gap when there is one, without touching the walls',()=>{
  const w=keep('stone',true),before=cells(w),{s,log,siege}=run(w,45,{waves:1});
  assert.equal(log.filter(l=>l[0]==='strike').length,0,'no need to break in');assert.equal(cells(w),before);
  assert.ok(s.bannerHp<100,'they got to the banner through the gap');
  assert.ok(siege.debug.blocked(-1.5,2.75)>0&&siege.debug.blocked(1.5,2.75)===0,'the grid knows wall from gap');
  assert.ok(siege.debug.dist(1.5,6)<siege.debug.dist(-1.5,6),'and the gap side is the short way in');
});

test('stone holds far longer than wood, and sappers blow their way in from wave two',()=>{
  const fallsAt=mat=>{const w=keep(mat),siege=Siege.create({F,world:w,seed:11,rest:2,send:op=>F.apply(w,op)});siege.start();while(siege.state.phase!=='lost'&&siege.state.clock<400)siege.tick(1/60);return siege.state.clock;};
  const wood=fallsAt('wood'),stone=fallsAt('stone');
  assert.ok(wood<60&&stone>wood*1.3,`stone bought time: wood fell at ${wood.toFixed(0)} s, stone at ${stone.toFixed(0)} s`);
  // Beat wave one, then let wave two come: it brings a sapper, who plants a charge at the wall.
  const w=keep('stone'),log=[],siege=Siege.create({F,world:w,seed:11,rest:1,send:op=>{const e=F.apply(w,op);log.push([op.t,e.ok]);return e;}});siege.start();
  while(siege.state.wave<2&&siege.state.clock<60){siege.tick(1/60);if(siege.state.wave===1)for(const a of siege.state.attackers)siege.hurt(a,999);}
  assert.ok(siege.state.attackers.some(a=>a.kind==='sapper'));
  while(!siege.state.charges&&siege.state.clock<200&&siege.state.phase==='wave')siege.tick(1/60);
  assert.ok(siege.state.charges>0,'a sapper planted a charge');assert.ok(log.some(l=>l[0]==='blast'&&l[1]));
});

test('waves grow with the fort; beating every wave wins',()=>{
  const small=F.createWorld({seed:1});put(small,'banner','wood',0,0,0);
  const big=keep('stone');for(let i=0;i<30;i++)put(big,'wall','stone',-90+i*6,0,40);
  const count=w=>{const {siege,s}=run(w,3.2);return s.attackers.length;};
  assert.equal(count(small),5);assert.ok(count(big)>count(small));
  // Kill everything as it appears: five waves, then the fort has held.
  const w=keep('stone'),siege=Siege.create({F,world:w,seed:5,rest:1,send:op=>F.apply(w,op)});siege.start();const seen=[];
  for(let i=0;i<60*60&&siege.state.phase!=='won';i++){siege.tick(1/60);if(siege.state.phase==='wave'&&!seen.includes(siege.state.wave))seen.push(siege.state.wave);for(const a of siege.state.attackers)siege.hurt(a,999);}
  assert.equal(siege.state.phase,'won');assert.deepEqual(seen,[1,2,3,4,5]);assert.equal(siege.state.bannerHp,100);
  // Bullets find them: a ray through an attacker reports it; a blast nearby hurts it.
  const s2=Siege.create({F,world:keep('stone'),seed:5,rest:0,send:()=>({ok:false})});s2.start();for(let i=0;i<200;i++)s2.tick(1/60);
  const a=s2.state.attackers[0],h=s2.hitRay([a.x,1.2,a.z+10],[0,0,-1],50);assert.equal(h.attacker,a);assert.ok(Math.abs(h.t-10)<.5);
  const hp=a.hp;s2.blastAt([a.x+1,.5,a.z],1);assert.ok(a.hp<hp);
  assert.equal(Siege.create({F,world:F.createWorld(),send(){}}).start(),false,'no banner, no siege');
});

test('attackers go for a defender standing in the open, and leave the walls alone while they do',()=>{
  const w=keep('wood'),hurts=[];
  // A defender outside the walls, across the way two of the first wave come in.
  const me={id:'me',x:-10,y:0,z:10};
  const {s,log}=run(w,30,{waves:1,players:()=>[me],onHurt:(id,dmg,weapon)=>hurts.push([id,dmg,weapon])});
  assert.ok(hurts.length>0,'the defender was struck');assert.ok(hurts.every(h=>h[0]==='me'&&h[1]>0));
  // Behind a wall they cannot see the defender: inside the keep, nobody is struck until the wall is breached.
  const w2=keep('stone'),hurts2=[];const inside={id:'in',x:1,y:0,z:2};
  run(w2,12,{waves:1,players:()=>[inside],onHurt:id=>hurts2.push(id)});
  assert.equal(hurts2.length,0,'walls hide the defender');
});

test('attackers walk round the host\'s own buildings instead of through them',()=>{
  const w=keep('wood',true);
  // A big block south of the keep, across the gap's way out.
  const block=[-8,0,6,8,9,14];
  const plain=Siege.create({F,world:w,seed:11,send:op=>F.apply(w,op)}),round=Siege.create({F,world:w,seed:11,send:op=>F.apply(w,op),obstacles:()=>[block]});
  plain.start();round.start();plain.debug.flow();round.debug.flow();
  assert.ok(round.debug.blocked(0,10)>=60000&&plain.debug.blocked(0,10)===0,'the block is in the grid');
  assert.ok(round.debug.dist(0,16)>plain.debug.dist(0,16)+4,'the way from behind it goes round');
  assert.ok(Number.isFinite(round.debug.dist(0,16)));
});
