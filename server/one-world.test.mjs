// Checks the One World on the server (server/one-world.mjs): node server/one-world.test.mjs
// A world that has already lived some days is woken; a page asks what is there; it is saved and woken again the same.
import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import http from 'node:http';
import {createOneWorld} from './one-world.mjs';
import {ask} from './one-world-mind.mjs';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'one-world-test-')),sleep=ms=>new Promise(r=>setTimeout(r,ms));
fs.writeFileSync(path.join(dir,'valley.json'),JSON.stringify({followers:[{name:'Wren'},{name:'Odo <script>'}]}));
let dreams=0;const mind={imagine:async q=>{dreams++;assert.ok(ask(q)[1].content.includes(q.by));return {name:'The Test Dream',what:'a place to test',why:'because it must work',parts:[{solid:'cylinder',x:0,y:0,z:0,w:8,h:3,d:8,material:'stone',colour:'aaaaaa'},{solid:'cone',x:0,y:3,z:0,w:6,h:5,d:6,material:'timber',colour:'aa5533'},{solid:'ball',x:0,y:8,z:0,w:2,h:2,d:2,material:'stone',colour:'ffffff'}]};},state:()=>({})};
const make=o=>createOneWorld({dir,valley:path.join(dir,'valley.json'),seed:9,on:true,beat:25,mind,...o});
let world=make({lived:1500});
const send=(res,status,body,headers={})=>{res.writeHead(status,headers);res.end(body);};
const server=http.createServer(async(req,res)=>{const url=new URL(req.url,'http://x');if(!(await world.handle(req,res,url,{send,ip:'127.0.0.1'}))){res.writeHead(404);res.end();}}).listen(0);
const base=`http://127.0.0.1:${server.address().port}/api/one-world/`,get=async(q,want=200)=>{const r=await fetch(base+q);assert.equal(r.status,want,q);return [await r.json(),r];};
const wake=async()=>{for(let i=0;i<240;i++){const r=await fetch(base+'now?me=tester01');if(r.status===200)return r.json();assert.equal(r.status,503);await sleep(250);}throw Error('the world never woke');};
try{
 const j=await wake();assert.ok(j.beat>=1500,'the time away was lived: '+j.beat);assert.ok(j.people>30&&j.cities.length>=1&&j.regions.length>3&&j.standing>20,JSON.stringify([j.people,j.standing]));assert.equal(j.watching,1);assert.equal(j.ms,25);
 const [story]=await get('story');assert.ok(story.people.some(p=>p.n==='Wren'),'the valley\'s people lit the first fire');assert.ok(story.people.some(p=>p.n==='Odo script'),'names are cleaned');assert.ok(story.story.length>3);
 const [k,v]=j.regions[0],[sq,r1]=await get(`region?k=${k}&v=${v}`);assert.equal(sq.key,k);assert.ok(sq.b.length+sq.r.length>0);if(sq.v===v)assert.match(r1.headers.get('cache-control'),/immutable/);
 assert.equal((await get(`region?k=${k}&v=1`))[1].headers.get('cache-control'),'no-store','an old version is never kept');
 await get('region?k=9999,9999',404);await get('region?k=../etc',400);await get('nothing',404);assert.equal((await fetch(base+'now',{method:'POST'})).status,405);
 const plain=await fetch(base+`region?k=${k}&v=${v}`,{headers:{'Accept-Encoding':'identity'}});assert.equal(plain.headers.get('content-encoding'),null);assert.equal((await plain.json()).key,k);
 // it goes on, and only what changed is named
 let later=j;for(let i=0;i<80&&later.beat<j.beat+40;i++){await sleep(250);later=(await get(`now?since=${j.beat}&me=tester01`))[0];}assert.ok(later.beat>=j.beat+40,'time goes by');assert.ok(later.regions.length<j.regions.length,'only what changed');
 for(let i=0;i<200&&!dreams;i++)await sleep(250);assert.ok(dreams>0,'somebody was asked to imagine a landmark');
 let found=null;for(let i=0;i<120&&!found;i++){await sleep(250);found=(await get('story'))[0].works.find(w=>w.n==='The Test Dream');}assert.ok(found&&found.mind&&found.x!=null,'the dream was built');
 // saved, stopped, woken: the same world, further on
 world.save();for(let i=0;i<40&&!fs.existsSync(path.join(dir,'world.json'));i++)await sleep(250);const disk=JSON.parse(fs.readFileSync(path.join(dir,'world.json'),'utf8'));assert.ok(disk.began&&disk.world.beat>=j.beat);
 const before=(await get('now'))[0];world.close();await sleep(400);world=make({seed:12345});const again=await wake();assert.equal(again.seed,before.seed,'the same world, not a new one');assert.ok(again.beat>=before.beat&&again.built>=before.built);assert.equal(again.cities[0][1],before.cities[0][1]);
 // a broken save is put aside, and the one before it is used
 world.close();await sleep(300);fs.writeFileSync(path.join(dir,'world.json'),'{"began":');world=make({seed:777});const third=await wake();assert.equal(third.seed,before.seed,'the copy before was used');assert.ok(fs.readdirSync(dir).some(f=>f.includes('.bad-')));
 assert.equal(createOneWorld({dir,on:false}).state(),null);
 console.log('PASS One World endpoint: year',again.year,'·',again.people,'people ·',again.cities.length,'towns ·',dreams,'dreams asked for');
}finally{world.close();server.close();await sleep(300);fs.rmSync(dir,{recursive:true,force:true});}
process.exit(0);
