// node --test tools/fort/fort-combat.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../../fort-rules.js';
import '../../fort-combat.js';
const F=globalThis.FortRules,C=globalThis.FortCombat;
const wall=()=>{const w=F.createWorld();F.apply(w,{t:'place',type:'wall',mat:'wood',x:0,y:0,z:0,rot:0,filled:true});return w;};

test('combat.js hits and blasts reach the structure through the two host hooks',()=>{
  const w=wall(),events=[],fort=C.link({send:op=>events.push(F.apply(w,op))});
  // What combat.js passes: a three.js-style hit (point) and a direction vector.
  const hit={point:{x:1.3,y:1.3,z:0}},dir={x:0,y:0,z:1};
  fort.onImpact(hit,dir,1,false,'sniper');
  assert.equal(events[0].ok,true);assert.equal(events[0].hit.broke,true,'a sniper round breaks a wooden cell');
  fort.onImpact({point:{x:.3,y:.3,z:0}},dir,1,false,'smg');assert.equal(events[1].hit.broke,false);
  fort.onExplosion({x:1.5,y:1.2,z:.25},6.5,150,{player:true});
  assert.equal(events[2].t,'blast');assert.ok(events[2].r>1.7&&events[2].debris.length>0);assert.equal(w.pieces.size,0,'C4 takes the wooden wall down');
});

test('with an eye point the shot is sent from the shooter, as a shared world requires',()=>{
  const w=wall(),sent=[],fort=C.link({send:op=>sent.push(op),eye:()=>[1.3,1.6,-8]});
  fort.onImpact({point:{x:1.3,y:1.3,z:0}},{x:0,y:0,z:1},1,false,'rifle');
  assert.deepEqual(sent[0].o,[1.3,1.6,-8]);assert.equal(sent[0].weapon,'rifle');
  const e=F.apply(w,sent[0]);assert.equal(e.ok,true);assert.equal(e.hit.cell,2+6*2);
});

test('combat.js still offers both hooks',()=>{
  const source=fs.readFileSync(new URL('../../combat.js',import.meta.url),'utf8');
  assert.match(source,/o\.onImpact\?\.\(hit,dir,power,isTrue,current\?\.id\)/);assert.match(source,/o\.onExplosion\?\.\(p,/);
  assert.ok(C.ROCKET.speed>0&&C.ROCKET.radius===1);
});
