import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {plantGardens} from '../../../breakline/map-canopy.js';
const layout=JSON.parse(readFileSync(new URL('../../../assets/breakline/form/nuapple-layout.json',import.meta.url)));
const boxes=layout.boxes.map(({tag,min,max})=>Object.freeze({tag,minX:min[0],maxX:max[0],minZ:min[2],maxZ:max[2],maxY:max[1]}));
const wind={value:0};
const garden=plantGardens(T,boxes,wind);
test('Nu Apple foliage is one finite batch with lighter mobile geometry',()=>{
 for(const [mesh,budget] of [[garden,45000],[plantGardens(T,boxes,wind,true),32000]]){
  const {geometry:g,material:m}=mesh,n=g.attributes.position.count;
  assert.equal(mesh.children.length,0);
  assert.equal(m.transparent,false);assert.equal(mesh.castShadow,false);
  assert.equal(g.attributes.color.count,n);assert.equal(g.attributes.bend.count,n);
  assert.ok(g.attributes.position.array.every(Number.isFinite));
  assert.ok(g.index.array.every(i=>i<n));assert.ok(g.index.count/3<budget);
 }
});
test('The flag, gateway and spawn exits stay clear of foliage at eye level',()=>{
 const p=garden.geometry.attributes.position;
 let trees=0,low=0;
 for(let i=0;i<p.count;i++){
  const x=Math.abs(p.getX(i)),y=p.getY(i),z=Math.abs(p.getZ(i));
  if(y>=2.4){if(y>7)trees++;continue}
  low++;
  assert.ok(x>3||z>3,'central flag plaza');
  assert.ok(x<18||z>4.4,'spawn exits');
  assert.ok(x>1||z>6,'gateway');
 }
 assert.ok(trees>500&&low>500);
});
test('Stable planting with reduced motion and no animation uniform when still',()=>{
 const still=plantGardens(T,boxes,wind,false,true);
 assert.deepEqual(still.geometry.attributes.position.array,garden.geometry.attributes.position.array);
 const shader={uniforms:{},vertexShader:'#include <begin_vertex>'};
 still.material.onBeforeCompile(shader);assert.equal(shader.uniforms.plantTime,undefined);
 garden.material.onBeforeCompile(shader);assert.equal(shader.uniforms.plantTime,wind);
 assert.match(shader.vertexShader,/transformed.x/);
});
test('Tree trunks clear the existing columns and signposts in all four beds',()=>{
 const beds=boxes.filter(b=>b.tag==='planter');
 assert.equal(beds.length,4);
 beds.forEach((b,i)=>{
  const p=plantGardens(T,[b],wind).geometry.attributes.position;
  const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2+(i%2 ? .38 : -.38)*(b.maxZ-b.minZ);
  let trunk=0;
  for(let j=0;j<p.count;j++){
   if(p.getY(j)<2||p.getY(j)>3.55)continue;
   trunk++;
   assert.ok(Math.hypot(p.getX(j)-x,p.getZ(j)-z)>.52);
  }
  assert.ok(trunk>0);
 });
});
