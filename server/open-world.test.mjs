// node --test server/open-world.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import {createOpenWorldService,loadOpenWorldRuntime,chunkFingerprint} from './open-world.mjs';
import '../world-chunks.js';
import '../open-world-config.js';

const runtime=loadOpenWorldRuntime(),layout=JSON.parse(fs.readFileSync(new URL('../night-layout.json',import.meta.url),'utf8'));
const browser=seed=>globalThis.createWorldGenerator(globalThis.openWorldOptions(layout,seed));
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'open-world-'));
function town(g){for(let r=0;r<80;r++)for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++)if(Math.max(Math.abs(x),Math.abs(z))===r&&g.urban(x*64+32,z*64+32)>.9&&g.chunk(x,z).buildings.length>2)return [x,z];throw Error('no town');}

test('the server and the browser generate the same world from the same seed',()=>{
 const service=createOpenWorldService({runtime});
 for(const seed of [7,123456])for(const [x,z] of [[0,0],[0,-1],[13,-2],[-250,90],[40000,-40000]]){
  const mine=browser(seed).chunk(x,z);assert.equal(service.chunk(seed,x,z).fingerprint,chunkFingerprint(mine));
  assert.equal(service.ground(seed,x*64+11.3,z*64+40.7),browser(seed).surface(x*64+11.3,z*64+40.7));}
 assert.notEqual(service.chunk(7,13,-2).fingerprint,service.chunk(8,13,-2).fingerprint);
});

test('differences are validated against the generated world, merged add-only, and survive a restart',()=>{
 const directory=temp(),g=browser(7),[tx,tz]=town(g),ids=g.chunk(tx,tz).buildings.map(b=>b.id),k=tx+','+tz;
 let service=createOpenWorldService({directory,runtime});
 assert.deepEqual(service.read(7).edits,{});
 assert.equal(service.merge(7,{[k]:{gone:[ids[0]]}}).version,1);
 assert.equal(service.merge(7,{[k]:{gone:[ids[0]]}}).version,1);                    // nothing new: no new version
 assert.deepEqual(service.merge(7,{[k]:{gone:[ids[1]]}}).edits[k].gone,[ids[0],ids[1]].sort());   // a stale client cannot undo the first
 assert.throws(()=>service.merge(7,{[k]:{gone:['9_9_9']}}),{status:409});
 assert.throws(()=>service.merge(7,{'not a chunk':{gone:[]}}),{status:400});
 assert.throws(()=>service.merge(7,{[k]:{gone:'all'}}),{status:400});
 assert.throws(()=>service.merge('7; rm',{}),{status:400});
 assert.equal(service.chunk(7,tx,tz).down,2);
 assert.notEqual(service.chunk(7,tx,tz).fingerprint,chunkFingerprint(g.chunk(tx,tz)));
 assert.equal(service.chunk(7,tx,tz).fingerprint,chunkFingerprint(g.chunk(tx,tz,{gone:[ids[0],ids[1]]})));
 assert.deepEqual(service.read(8).edits,{});                                         // another seed is another world
 service=createOpenWorldService({directory,runtime});                                 // restart
 assert.equal(service.read(7).version,2);assert.equal(service.chunk(7,tx,tz).down,2);
 assert.deepEqual(fs.readdirSync(directory).filter(f=>f.endsWith('.tmp')),[]);
 assert.equal(service.reset(7).version,3);assert.deepEqual(createOpenWorldService({directory,runtime}).read(7).edits,{});
 fs.rmSync(directory,{recursive:true});
});

test('a reported move is checked against the same ground and buildings',()=>{
 const service=createOpenWorldService({runtime}),g=browser(7),[tx,tz]=town(g),b=g.chunk(tx,tz).buildings[0],mx=(b.x0+b.x1)/2,mz=(b.z0+b.z1)/2;
 const street={x:b.x0-1.5,z:mz},y=g.surface(street.x,street.z);
 assert.ok(service.validPose(7,{...street,y},{x:street.x+.1,y:g.surface(street.x+.1,street.z),z:street.z},1/60));
 assert.ok(!service.validPose(7,{...street,y},{x:mx,y:b.base+1,z:mz},1/60),'teleported into a building');
 assert.ok(!service.validPose(7,{x:mx-.1,y:b.base+1,z:mz},{x:mx,y:b.base+1,z:mz},1/60),'walking inside a building');
 assert.ok(service.validPose(7,{x:mx-.1,y:b.top,z:mz},{x:mx,y:b.top,z:mz},1/60),'standing on its roof');
 assert.ok(!service.validPose(7,{...street,y},{...street,y:y-3},1/60),'under the ground');
 assert.ok(!service.validPose(7,{...street,y},{x:street.x+30,y,z:street.z},1/60),'too fast');
 service.merge(7,{[tx+','+tz]:{gone:[b.id]}});
 assert.ok(service.validPose(7,{x:mx-.1,y:b.base+1.2,z:mz},{x:mx,y:b.base+1.2,z:mz},1/60),'once it is down you can cross the rubble');
 assert.ok(service.validPose(7,{x:11.7,y:0,z:-24},{x:11.7,y:0,z:-24.1},1/60),'the district start');
});

test('the HTTP routes read, merge, fingerprint and reset a world',async()=>{
 const service=createOpenWorldService({runtime}),g=browser(7),[tx,tz]=town(g),id=g.chunk(tx,tz).buildings[0].id;
 const readBody=req=>new Promise(resolve=>{let s='';req.on('data',c=>s+=c);req.on('end',()=>resolve(s));});
 const server=http.createServer(async(req,res)=>{if(!await service.handle(req,res,new URL(req.url,'http://local'),readBody)){res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/api/open-world/7';
 try{
  assert.deepEqual((await (await fetch(base)).json()).edits,{});
  const put=await fetch(base,{method:'PUT',body:JSON.stringify({edits:{[tx+','+tz]:{gone:[id]}}})});assert.equal(put.status,200);assert.equal((await put.json()).version,1);
  assert.equal((await fetch(base,{method:'PUT',body:'{'})).status,400);
  assert.equal((await fetch(base,{method:'PUT',body:JSON.stringify({edits:{[tx+','+tz]:{gone:['nope']}}})})).status,409);
  assert.equal((await (await fetch(base+'/chunk/'+tx+','+tz)).json()).down,1);
  assert.equal((await fetch(base,{method:'POST'})).status,405);
  assert.equal((await fetch(base.replace('/7','/elsewhere'))).status,404);
  assert.deepEqual((await (await fetch(base,{method:'DELETE'})).json()).edits,{});
 }finally{server.close();}
});
