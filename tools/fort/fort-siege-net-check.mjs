// node tools/fort/fort-siege-net-check.mjs [out-dir]
// A shared siege in two browsers: starts server/fort-server.mjs on a free port, Ada creates a world and locks her
// team with a key, Bo joins another team. Ada starts a siege at her banner; the server runs it and both pages must
// draw the same attackers. Bo shoots one (through the server), attackers strike Ada, a charge hurts whoever stands
// by it, and the team key keeps a stranger out of Ada's team.
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {openPage, sleep} from '../agent/headless-chrome.mjs';
import { tempDir, adopt } from '../agent/chrome-profile.mjs';
const out=process.argv[2]||path.join(os.tmpdir(),'fort-siege-net-check');fs.mkdirSync(out,{recursive:true});
const root=fileURLToPath(new URL('../../',import.meta.url)),data=tempDir('fort-siege-net-').dir;
const freePort=()=>new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const port=s.address().port;s.close(()=>resolve(port===8763||port===8796?freePort():port));});});
const port=await freePort(),base=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,[path.join(root,'server/fort-server.mjs'),'--port',String(port),'--data',data],{stdio:['ignore','pipe','inherit']}); adopt(data, server);
for(let i=0;i<60;i++){try{if((await fetch(base+'/api/fort')).ok)break;}catch{}await sleep(150);}
const pages=[];
const open=async query=>{const p=await openPage({width:1280,height:720});pages.push(p);await p.goto(`${base}/fort-lab.html?${query}&phone=0&scene=empty&fresh=1`);
  for(let i=0;i<240&&!(await p.evaluate('!!window.fortLab?.ready&&window.fortLab.net?.state==="online"').catch(()=>false));i++)await sleep(150);
  assert.equal(await p.evaluate('fortLab.net.state'),'online',p.problems.join(' | '));return p;};
const J=async(p,code)=>JSON.parse(await p.evaluate(`JSON.stringify(${code})`));
const until=async(fn,what,tries=120)=>{for(let i=0;i<tries;i++){if(await fn())return;await sleep(250);}throw Error('timed out: '+what);};
const post=async body=>{const r=await fetch(base+'/api/fort',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return {status:r.status,body:await r.json()};};
try{
  const a=await open('room=new&name=Ada&team=red&key=oak%20tree'),code=await a.evaluate('fortLab.net.code');
  assert.deepEqual(await J(a,'fortLab.net.locked'),['red'],'Ada locked her team as she made the world');
  const b=await open(`room=${code}&name=Bo&team=blue`);
  // A stranger cannot walk into Ada's team; with the key they can.
  assert.equal((await post({action:'join',code,team:'red'})).status,403);
  assert.equal((await post({action:'join',code,team:'red',key:'wrong'})).status,403);
  const friend=await post({action:'join',code,team:'red',key:'oak tree'});assert.equal(friend.body.team,'red');
  await post({action:'leave',token:friend.body.token});
  // Ada stands by her banner; Bo a little way off.
  await a.evaluate('fortLab.teleport(0,1.5,Math.PI,0)');await b.evaluate('fortLab.teleport(6,8,Math.PI,0)');await sleep(500);
  await a.evaluate(`fortLab.send(${JSON.stringify({t:'place',type:'banner',mat:'wood',x:0,y:0,z:0,rot:0,filled:true})})`);
  await until(async()=>(await J(b,'fortLab.world.banners.size'))===1,'Bo sees the banner');
  await a.evaluate('fortLab.tool("siege");fortLab.press()');
  await until(async()=>(await J(a,'fortLab.siegeView.phase'))==='wave'&&(await J(b,'fortLab.siegeView.attackers.length'))>0,'a wave reaches both pages',200);
  await sleep(600);
  const ids=async p=>(await J(p,'fortLab.siegeView.attackers.map(a=>a.id)')).sort();
  const ia=await ids(a),ib=await ids(b);assert.ok(ia.length>0);assert.deepEqual(ia,ib,'both pages see the same attackers');
  // Bo shoots the nearest attacker; the server applies it and everyone sees its health drop.
  let shot=false;
  for(let k=0;k<30&&!shot;k++){
    const t=(await J(b,'fortLab.siegeView.attackers.filter(a=>a.hp>0).map(a=>[a.id,a.x,a.y,a.z,a.hp])'))[0];if(!t)break;
    const [id,x,y,z,hp]=t;await b.evaluate(`fortLab.teleport(${x+3},${z},${-Math.PI/2},0)`);await sleep(250);
    const now=await J(b,`fortLab.siegeView.attackers.find(a=>a.id===${id})`);if(!now)continue;
    await b.evaluate(`fortLab.shoot(${now.x+2.5},${now.y+1.2},${now.z},-1,0,0)`);await sleep(500);
    const after=await J(a,`fortLab.siegeView.attackers.find(a=>a.id===${id})||{hp:0}`);if(after.hp<hp)shot=true;}
  assert.ok(shot,'a shot from Bo hurt an attacker on Ada\'s page too');
  await a.evaluate('fortLab.lookAt(0,1,8)');await sleep(300);await a.shot(path.join(out,'siege-net-1-attackers.jpg'));
  // Attackers that reach the banner see Ada beside it and strike her.
  await until(async()=>((await J(a,'fortLab.health.by.siege||0'))>0),'attackers struck Ada',200);
  // A charge beside Bo hurts him wherever it came from (the siege called off first, so only the blast counts).
  await J(a,'(fortLab.net.post({action:"siege",cmd:"stop"}),1)');await sleep(800);
  const hpBefore=await J(b,'fortLab.health.hp'),pos=await J(b,'[fortLab.pos.x,fortLab.pos.y,fortLab.pos.z]');
  await a.evaluate(`fortLab.teleport(${pos[0]+4},${pos[2]})`);await sleep(300);
  await a.evaluate(`fortLab.blast(${pos[0]+1.5},${pos[1]-1.4},${pos[2]},1,420)`);
  await until(async()=>((await J(b,'fortLab.health.by.blast||0'))>0),'the blast hurt Bo',40);
  const ha=await J(a,'fortLab.health'),hb=await J(b,'fortLab.health');
  console.log(`world ${code}: attackers ${ia.length}; Ada hurt by siege ${Math.round(ha.by.siege||0)}, downs ${ha.downs}; Bo hp ${Math.round(hpBefore)}→${Math.round(hb.hp)}, blast ${Math.round(hb.by.blast||0)}`);
  await b.shot(path.join(out,'siege-net-2-bo.jpg'));
  const problems=pages.flatMap(p=>p.problems);assert.deepEqual(problems,[],'no console problems');
  console.log('Shared siege check passed: team key, one siege for both pages, shots through the server, players struck and blasted.');
}catch(error){console.error(error.message);for(const p of pages)if(p.problems.length)console.error(p.problems.join('\n'));process.exitCode=1;}
finally{for(const p of pages)await p.close().catch(()=>{});server.kill('SIGTERM');fs.rmSync(data,{recursive:true,force:true});}
