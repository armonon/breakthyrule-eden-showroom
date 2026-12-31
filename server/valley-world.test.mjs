// node server/valley-world.test.mjs     the one shared valley: a quick look, a whole copy once, then frames; saved, and can be switched off
import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import http from 'node:http';import zlib from 'node:zlib';
import {createValleyWorld} from './valley-world.mjs';
for(const f of ['npc-brain','valley-land','valley-folk','valley-walls','valley-raid','valley-learning','valley-society','valley-works','valley-sim'])await import(`../${f}.js`);
const Sim=globalThis.ValleySim,dir=fs.mkdtempSync(path.join(os.tmpdir(),'valley-world-'));let n=0;
const check=async(name,f)=>{await f();n++;console.log('ok  '+name);},wait=ms=>new Promise(r=>setTimeout(r,ms));
const send=(res,status,body,headers)=>{res.writeHead(status,headers);res.end(body);};
const world=createValleyWorld({dir,seed:5});
const server=http.createServer(async(req,res)=>{const url=new URL(req.url,'http://x');if(!await world.handle(req,res,url,{send,ip:'127.0.0.1'}))send(res,404,'{}',{});});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/api/valley/world`;
const get=async(q,headers={})=>{const r=await fetch(base+q,{headers});return {status:r.status,type:r.headers.get('content-type'),body:await r.json()};};
try{
 // the worker plays a few days before anyone can watch; until then the page is told to wait
 let first=await get('?peek=1');for(let i=0;i<240&&first.status===503;i++){await wait(500);first=await get('?peek=1');}
 await check('peek: the day and how many watch, and nothing else',async()=>{assert.equal(first.status,200);assert.deepEqual(Object.keys(first.body).sort(),['day','watching']);assert.ok(first.body.day>=1);assert.equal(first.body.watching,0);});
 let copy;
 await check('the first look brings the whole valley, which loads into the same people the frame shows',async()=>{const r=await get('?full=0&me=abc123');assert.equal(r.status,200);assert.match(r.type,/json/);copy=r.body;assert.ok(copy.n>=1&&copy.full&&copy.frame);assert.equal(copy.fresh,true);
  const s=Sim.create({saved:copy.full});assert.ok(s.mine().length>=4);assert.ok(s.state.society&&Array.isArray(s.state.society.finds));assert.equal(copy.frame.era,s.society.era());
  const ids=new Set(s.state.followers.map(f=>f.id)),known=copy.frame.p.filter(p=>ids.has(p[0])).length;assert.ok(copy.frame.p.length>0&&known>=copy.frame.p.length*.8,'the frame and the copy are of different valleys');});
 await check('after that, frames only, and they move on; whoever asks is counted once',async()=>{await wait(1300);let r=await get(`?full=${copy.n}&me=abc123`);for(let i=0;i<20&&r.body.frame.t<=copy.frame.t;i++){await wait(400);r=await get(`?full=${copy.n}&me=abc123`);}/* a busy machine starves the worker */assert.equal(r.status,200);assert.equal(r.body.full,undefined);assert.ok(r.body.frame.t>copy.frame.t,'the valley stood still');assert.equal(r.body.watching,1);
  await get(`?full=${copy.n}&me=other9`);assert.equal((await get('?peek=1')).body.watching,2);const odd=await get(`?full=${copy.n}&me=${encodeURIComponent('<b>x</b>'.repeat(10))}`);assert.equal(odd.status,200);});
 await check('gzip when the browser takes it; anything but GET is refused; other paths are left alone',async()=>{const r=await fetch(base+'?peek=1',{headers:{'accept-encoding':'gzip'}});assert.equal(r.status,200);assert.ok((await r.json()).day>=1);
  const raw=await new Promise(ok=>http.get(base+`?full=${copy.n}&me=abc123`,{headers:{'accept-encoding':'gzip'}},res=>{const c=[];res.on('data',d=>c.push(d));res.on('end',()=>ok({h:res.headers,b:Buffer.concat(c)}));}));assert.equal(raw.h['content-encoding'],'gzip');assert.ok(JSON.parse(zlib.gunzipSync(raw.b)).frame);
  assert.equal((await fetch(base,{method:'POST',body:'{}'})).status,405);assert.equal((await fetch(base.replace('/world','/other'))).status,404);});
 await check('closing saves the valley to world.json, and switched off it answers nothing',async()=>{world.close();const saved=JSON.parse(fs.readFileSync(path.join(dir,'world.json'),'utf8'));assert.equal(saved.version,Sim.VERSION);
  const off=createValleyWorld({dir,on:false});assert.equal(await off.handle({method:'GET',headers:{}},{},new URL('http://x/api/valley/world'),{send,ip:''}),false);assert.equal(off.state(),null);});
 console.log(n+' checks passed');
}finally{world.close();server.close();fs.rmSync(dir,{recursive:true,force:true});}
process.exit(0);
