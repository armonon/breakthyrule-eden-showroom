// Checks Nu Apple's shared city on the server (server/nu-apple-world.mjs): node server/nu-apple-world.test.mjs
// a page asks for the world and gets frames and who everybody is; a player's report is heard; bad reports are refused.
import assert from 'node:assert/strict';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import http from 'node:http';
import {createNuAppleWorld} from './nu-apple-world.mjs';
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nu-apple-test-'));
const world=createNuAppleWorld({dir,seed:7,warm:60,on:true});
const readBody=(req,limit)=>new Promise((res,rej)=>{let b='';req.on('data',c=>{b+=c;if(b.length>limit)rej(Object.assign(Error('too big'),{status:413}));});req.on('end',()=>res(b));});
const send=(res,status,body,headers={})=>{res.writeHead(status,headers);res.end(body);};
const server=http.createServer(async(req,res)=>{const url=new URL(req.url,'http://x');if(!(await world.handle(req,res,url,{send,readBody,ip:'127.0.0.1'}))){res.writeHead(404);res.end();}}).listen(0);
const base=`http://127.0.0.1:${server.address().port}`,sleep=ms=>new Promise(r=>setTimeout(r,ms));
try{
 let j=null;for(let i=0;i<120&&!j;i++){const r=await fetch(base+'/api/nu-apple/world?me=testplayer01');if(r.status===200)j=await r.json();else{assert.equal(r.status,503);await sleep(500);}}
 assert.ok(j,'the city woke up');assert.ok(j.full&&j.full.people.length>=118,'who everybody is');assert.ok(Array.isArray(j.frame.p)&&j.frame.p.length>10,'people out of doors: '+j.frame.p.length);
 const one=j.full.people[0];assert.ok(one.name&&one.jobName&&typeof one.doing==='string');
 const again=await (await fetch(base+`/api/nu-apple/world?full=${j.n}&me=testplayer01`)).json();assert.ok(!again.full,'no second copy of who everybody is');
 // A busy computer runs the city late: wait for what is being checked rather than for a fixed time.
 let later=j;for(let i=0;i<40&&!(later.frame.t>j.frame.t);i++){await sleep(500);later=await (await fetch(base+`/api/nu-apple/world?full=${j.n}&me=testplayer01`)).json();}assert.ok(later.frame.t>j.frame.t,'the city moves on');
 const [id,x,z]=later.frame.p[0];
 let r,rep;for(let i=0;i<5;i++){r=await fetch(base+'/api/nu-apple/report',{method:'POST',body:JSON.stringify({me:'testplayer01',name:'Tester',kind:'carjack',x,z})});rep=await r.json();if(rep.error!=='timeout')break;}
 assert.equal(r.status,200);assert.ok(rep.ok&&rep.witnesses>0,'witnesses: '+JSON.stringify(rep));
 let you=null;for(let i=0;i<30&&!you;i++){await sleep(1200);you=(await (await fetch(base+'/api/nu-apple/world?full=-1&me=testplayer01')).json()).you;}
 assert.ok(you&&you.wanted>0&&Object.keys(you.people).length>0,'the city thinks about you: '+JSON.stringify(you));
 assert.equal((await fetch(base+'/api/nu-apple/report',{method:'POST',body:JSON.stringify({me:'testplayer01',kind:'nonsense',x:0,z:0})})).status,400);
 assert.equal((await fetch(base+'/api/nu-apple/report',{method:'POST',body:'{'})).status,400);
 assert.equal((await fetch(base+'/api/nu-apple/world',{method:'POST'})).status,405);
 let limited=false;for(let i=0;i<30;i++){const q=await fetch(base+'/api/nu-apple/report',{method:'POST',body:JSON.stringify({me:'spammer0001',kind:'gunfire',x,z})});if(q.status===429){limited=true;break;}}assert.ok(limited,'too many reports are refused');
 console.log('PASS Nu Apple world endpoint:',j.frame.p.length,'out of doors,',rep.witnesses,'witnesses, wanted',you.wanted);
}finally{world.close();server.close();await sleep(300);fs.rmSync(dir,{recursive:true,force:true});}
process.exit(0);
