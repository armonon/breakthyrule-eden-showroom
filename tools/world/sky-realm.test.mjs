// The Sky Realm's plans against the real fort rules: node --test tools/world/sky-realm.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
require('../../fort-rules.js');require('../../sky-realm-plans.js');
const F=globalThis.FortRules,P=globalThis.SkyPlans;
const stand=(ops,ground=()=>0,at=[0,0,0])=>{const w=F.createWorld({seed:1,groundAt:ground});let ok=0;const why=[];
 for(const o of ops){const e=F.apply(w,{t:'place',type:o.type,mat:o.mat,x:at[0]+o.x,y:at[1]+o.y,z:at[2]+o.z,rot:o.rot,filled:true},{team:'a'});if(e.ok)ok++;else why.push(o.type+':'+e.why);}return {ok,why,world:w};};

test('every building on the menu stands whole, turned any way',()=>{
 for(const [kind,,mat] of P.CATALOGUE)for(let q=0;q<4;q++){const ops=P.turn(P.plan(kind,mat),q),r=stand(ops);
  assert.ok(ops.length>3,kind);assert.ok(r.ok>=ops.length-1,`${kind} turned ${q}: ${r.why.join(', ')}`);
  for(const o of ops)assert.ok(o.x>=0&&o.z>=0,`${kind} turned ${q} starts at its corner`);}
});
test('a building costs less than its pieces, and prices follow the material',()=>{
 for(const [kind,,mat] of P.CATALOGUE){const ops=P.plan(kind,mat),sum=ops.reduce((s,o)=>s+P.priceOf(o),0);assert.ok(P.cost(ops)<sum&&P.cost(ops)>0,kind);}
 assert.ok(P.priceOf({type:'wall',mat:'stone'})>P.priceOf({type:'wall',mat:'wood'}));
 assert.ok(P.cost(P.plan('castle','stone'))>P.cost(P.plan('keep','stone')));
});
test('islands keep apart, away from home, and their walkable strips lie inside them',()=>{
 for(const seed of [1,7,99,123456]){const L=P.layout(seed,{x:300,z:-200,y:12});assert.equal(L[0].home,true);assert.equal(new Set(L.map(i=>i.lord)).size,L.length);
  for(const a of L)for(const b of L)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.z-b.z)>2*a.R+40,'room between islands');
  for(const I of L){assert.ok(I.y%.5===0&&I.y+20<120,'pieces fit under the rules\' height limit');
   for(const s of P.strips(I)){assert.equal(s.top,I.y);assert.ok(P.inside(I,(s.minX+s.maxX)/2,(s.minZ+s.maxZ)/2));}
   for(let t=0;t<6.28;t+=.3){const r=P.edge(I,t);assert.ok(r>=I.R*.88&&r<=I.R);assert.ok(P.inside(I,I.x+Math.sin(t)*(r-.5),I.z+Math.cos(t)*(r-.5)));assert.ok(!P.inside(I,I.x+Math.sin(t)*(r+.5),I.z+Math.cos(t)*(r+.5)));}}}
});
test('every lord\'s works stand on their island and stay on it',()=>{
 const L=P.layout(7,{x:0,z:0,y:10});
 for(const I of L){if(I.home)continue;const ops=P.works(I.style),ground=(x,z)=>P.inside(I,x,z)?I.y:0,r=stand(ops,ground,[I.x*2,I.y*2,I.z*2]);
  assert.ok(ops.length>20,I.style);assert.equal(r.ok,ops.length,`${I.style}: ${r.why.join(', ')}`);
  for(const o of ops)assert.ok(P.inside(I,I.x+(o.x+3)*.5,I.z+(o.z+3)*.5,-2),`${I.style} ${o.of} is on the island`);}
});
test('the plans are the same every time',()=>{assert.deepEqual(P.layout(5,{x:1,z:2}),P.layout(5,{x:1,z:2}));assert.deepEqual(P.plan('castle','stone'),P.plan('castle','stone'));});
