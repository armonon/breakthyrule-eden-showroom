import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const asset=readFileSync(new URL('../../../assets/breakline/form/exposition.glb',import.meta.url));
const end=20+asset.readUInt32LE(12);
const doc=JSON.parse(asset.subarray(20,end));
const binary=asset.subarray(end+8);
function values(index){
 const a=doc.accessors[index],view=doc.bufferViews[a.bufferView],T=({5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array})[a.componentType];
 const size={SCALAR:1,VEC2:2,VEC3:3}[a.type],n=a.count*size;
 assert.ok(n*T.BYTES_PER_ELEMENT<=view.byteLength);
 return new T(binary.buffer,binary.byteOffset+(view.byteOffset||0)+(a.byteOffset||0),n);
}
test('The Nu Apple set is self contained and uses five static batches',()=>{
 assert.equal(asset.readUInt32LE(0),0x46546c67);
 assert.equal(asset.readUInt32LE(8),asset.length);
 assert.equal(doc.buffers.length,1);assert.equal(doc.buffers[0].uri,undefined);
 assert.equal(doc.images?.length||0,0);
 assert.equal(doc.meshes.flatMap(m=>m.primitives).length,5);
 assert.equal(doc.animations?.length||0,0);
});
test('The generated set has valid mesh data and stays below 100k triangles',()=>{
 let triangles=0;
 for(const mesh of doc.meshes)for(const p of mesh.primitives){
  const xyz=values(p.attributes.POSITION),colors=values(p.attributes.COLOR_0),indices=values(p.indices);
  assert.ok(xyz.every(Number.isFinite));assert.equal(colors.length,xyz.length);
  assert.ok(indices.every(i=>i<xyz.length/3));assert.equal(indices.length%3,0);
  triangles+=indices.length/3;
 }
 assert.ok(triangles<100000);
});
test('Paving stays below the flag decal, with usable texture coordinates',()=>{
 const p=doc.meshes[doc.nodes.find(m=>m.name==='Promenade').mesh].primitives[0],v=values(p.attributes.POSITION);
 const uv=values(p.attributes.TEXCOORD_0);
 assert.equal(uv.length,v.length/3*2);assert.ok(uv.every(t=>t>=0&&t<=1));
 for(let i=1;i<v.length;i+=3)assert.ok(v[i]>=0&&v[i]<.03);
});
test('Winter Gardens stay outside combat space',()=>{
 const p=doc.meshes[doc.nodes.find(m=>m.name.includes('Winter')).mesh].primitives[0],v=values(p.attributes.POSITION);
 for(let i=0;i<v.length;i+=3)assert.ok(Math.abs(v[i])>27||Math.abs(v[i+2])>17);
});
