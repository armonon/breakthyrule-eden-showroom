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

test('a client that has version V gets only the chunks changed since V, and a whole world after a reset',()=>{
 const directory=temp(),g=browser(7),[tx,tz]=town(g),a=tx+','+tz,b=(tx+1)+','+tz,ia=g.chunk(tx,tz).buildings.map(q=>q.id),ib=g.chunk(tx+1,tz).buildings.map(q=>q.id);
 let service=createOpenWorldService({directory,runtime});
 assert.ok(ia.length>1&&ib.length,'two chunks with buildings');
 service.merge(7,{[a]:{gone:[ia[0]]}});
 const v1=service.read(7).version,two=service.merge(7,{[b]:{gone:[ib[0]]}},v1);
 assert.equal(two.partial,true);assert.deepEqual(Object.keys(two.edits),[b]);                     // the answer to a push: only what is new to that client
 assert.deepEqual(Object.keys(service.read(7,v1).edits),[b]);
 assert.deepEqual(Object.keys(service.read(7,String(two.version)).edits),[]);                     // up to date: nothing to send
 assert.deepEqual(Object.keys(service.read(7,0).edits).sort(),[a,b].sort());
 assert.equal(service.read(7,99).partial,undefined);                                              // from the future: the whole world
 assert.throws(()=>service.merge(7,{[a]:{gone:[ia[1]]},[b]:{gone:['nope']}}),{status:409});
 assert.deepEqual(service.read(7).edits[a].gone,[ia[0]],'a refused request changes nothing');
 service=createOpenWorldService({directory,runtime});                                             // restart keeps the chunk versions
 assert.deepEqual(Object.keys(service.read(7,v1).edits),[b]);
 const before=service.read(7).version;service.reset(7);
 const after=service.read(7,before);assert.equal(after.partial,undefined);assert.deepEqual(after.edits,{});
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

test('a shared server refuses to wipe a world',async()=>{
 const service=createOpenWorldService({runtime,allowReset:false});let status=0;
 await service.handle({method:'DELETE'},{writeHead(s){status=s;},end(){}},new URL('http://local/api/open-world/7'),async()=>'');
 assert.equal(status,403);
});
test('the HTTP routes read, merge, fingerprint and reset a world',async()=>{
 const service=createOpenWorldService({runtime,allowReset:true}),g=browser(7),[tx,tz]=town(g),id=g.chunk(tx,tz).buildings[0].id;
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

/* ---- forts in the open world ---- */
import {createOpenWorldForts,fortCodeFor} from './open-world-fort.mjs';
import '../fort-rules.js';
test('each seed has one shared fort world on its own generated ground, and only that one can be joined',async()=>{
 const directory=temp(),forts=createOpenWorldForts({directory,runtime}),F=globalThis.FortRules,g=browser(7);
 const readBody=req=>new Promise(resolve=>{let s='';req.on('data',c=>s+=c);req.on('end',()=>resolve(s));});
 const server=http.createServer(async(req,res)=>{if(!await forts.handle(req,res,new URL(req.url,'http://local'),readBody)){res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+'/api/open-world/7/fort';
 const post=async body=>{const r=await fetch(base,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});return {status:r.status,body:await r.json()};};
 try{
  assert.equal(fortCodeFor(7),'000007');assert.equal(fortCodeFor(0xabcdef12),'CDEF12');
  assert.equal((await (await fetch(base)).json()).code,'000007');
  assert.equal((await post({action:'create'})).status,404);
  assert.equal((await post({action:'join',code:'ABCDEF'})).status,404);
  const a=await post({action:'join',code:'000007',name:'Ada'});assert.equal(a.status,200);assert.equal(a.body.code,'000007');
  // A wall on a hillside, where the generated ground is not level: the server must judge support on that ground.
  let spot=null;for(let x=150;x<3000&&!spot;x+=7)for(let z=-400;z<400;z+=7){const s=Math.abs(g.surface(x+1.5,z)-g.surface(x-1.5,z));if(s>.3&&g.urban(x,z)<.3){spot=[x,z];break;}}
  assert.ok(spot,'no hillside found');
  const [x,z]=spot,low=Math.min(g.surface(x-1.5,z),g.surface(x+1.5,z)),cell=F.CELL,op={t:'place',type:'wall',mat:'stone',rot:0,filled:true,x:Math.round(x/cell/3)*3-3,y:Math.round(low/cell),z:Math.round(z/cell/3)*3};
  assert.equal((await post({action:'pose',token:a.body.token,p:[x,low+1.7,z+3],yaw:0})).status,200);
  const placed=await post({action:'op',token:a.body.token,op});assert.equal(placed.status,200);assert.ok(placed.body.ok,'refused: '+placed.body.why);
  // The same world, and the same ground, in the browser's rules: the wall is supported there too.
  const b=await post({action:'join',code:'000007',name:'Bo'}),world=F.deserialise(b.body.world,{groundAt:g.surface});
  assert.equal(world.pieces.size,1);
  const local=F.createWorld({seed:7,groundAt:g.surface});assert.ok(F.apply(local,op,{team:'red',id:'x'}).ok);
  // Another seed is another fort world.
  const other=await fetch(base.replace('/7/','/8/'));assert.equal((await other.json()).code,'000008');
 }finally{server.close();forts.close();fs.rmSync(directory,{recursive:true});}
});
