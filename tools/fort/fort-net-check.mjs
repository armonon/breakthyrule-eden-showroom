// node tools/fort/fort-net-check.mjs [out-dir]
// Two browsers, one fort: starts server/fort-server.mjs on a free port with a temporary data directory, opens
// fort-lab.html twice in headless Chrome (one creates the world, the other joins by code), builds in one and blasts
// from the other, and checks both end with the server's building. Then restarts the server and joins again.
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {openPage, sleep} from '../agent/headless-chrome.mjs';
import { tempDir, adopt } from '../agent/chrome-profile.mjs';
const out=process.argv[2]||path.join(os.tmpdir(),'fort-lab-check');fs.mkdirSync(out,{recursive:true});
const root=fileURLToPath(new URL('../../',import.meta.url)),data=tempDir('fort-net-').dir;
const freePort=()=>new Promise(resolve=>{const s=net.createServer();s.listen(0,'127.0.0.1',()=>{const port=s.address().port;s.close(()=>resolve(port===8763||port===8796?freePort():port));});});
const port=await freePort(),base=`http://127.0.0.1:${port}`;
const startServer=async()=>{const child=spawn(process.execPath,[path.join(root,'server/fort-server.mjs'),'--port',String(port),'--data',data],{stdio:['ignore','pipe','inherit']}); adopt(data, child);
  for(let i=0;i<50;i++){try{if((await fetch(base+'/api/fort')).ok)return child;}catch{}await sleep(150);}throw Error('fort server did not start');};
const stopServer=child=>new Promise(resolve=>{child.once('exit',resolve);child.kill('SIGTERM');});
let server=await startServer();const pages=[];
const open=async query=>{const p=await openPage({width:1280,height:720});pages.push(p);await p.goto(`${base}/fort-lab.html?${query}&phone=0`);
  for(let i=0;i<200&&!(await p.evaluate('!!window.fortLab?.ready&&window.fortLab.net?.state==="online"').catch(()=>false));i++)await sleep(150);
  assert.equal(await p.evaluate('fortLab.net.state'),'online',p.problems.join(' | '));return p;};
const J=async(p,code)=>JSON.parse(await p.evaluate(`JSON.stringify(${code})`));
const world=p=>J(p,'fortLab.F.serialise(fortLab.world).pieces');
const until=async(fn,what)=>{for(let i=0;i<60;i++){if(await fn())return;await sleep(150);}const dump=await Promise.all(pages.map(p=>p.evaluate('JSON.stringify([fortLab.net,fortLab.activeTool,document.getElementById("status").textContent,[...fortLab.world.pieces.values()].slice(-1).map(p=>[p.id,p.type,p.x,p.y,p.z,fortLab.F.popcount(p.mask)])])').catch(e=>e.message)));throw Error('timed out: '+what+'\n'+dump.join('\n'));};
try{
  const a=await open('room=new&name=Ada&team=red'),code=await a.evaluate('fortLab.net.code');assert.match(code,/^[A-F0-9]{6}$/);
  const b=await open(`room=${code}&name=Bo&team=red`);
  assert.equal(await b.evaluate('fortLab.net.code'),code);
  await a.evaluate('fortLab.teleport(1.5,7,Math.PI,0)');await b.evaluate('fortLab.teleport(4,9,Math.PI,0)');await sleep(400);
  // Ada builds a small tower through the normal send path.
  for(const [type,x,y,z,rot] of [['wall',0,0,0,0],['wall',0,0,5,0],['wall',0,0,0,1],['wall',5,0,0,1],['floor',0,6,0,0],['wall',0,7,0,0],['wall',0,7,5,0],['wall',0,7,0,1],['wall',5,7,0,1],['floor',0,13,0,0]]){
    await a.evaluate(`fortLab.send(${JSON.stringify({t:'place',type,mat:'stone',x,y,z,rot,filled:true})})`);await sleep(60);}
  await until(async()=>(await world(b)).length===10,'Bo sees ten pieces');
  assert.deepEqual(await world(a),await world(b));
  assert.equal((await J(b,'fortLab.net.players')).filter(p=>p.online).length,2);
  await b.evaluate('fortLab.lookAt(1.5,2,3)');await sleep(700);await b.shot(path.join(out,'fort-net-1-two-players.jpg'));
  // Bo uses the build tool and the hammer, like a player would.
  await b.evaluate('fortLab.tool("build");fortLab.lookAt(7.5,0,3);fortLab.step(3);fortLab.holdUse(true);fortLab.step(2);fortLab.holdUse(false);fortLab.step(3)');
  await until(async()=>(await world(a)).length===11,'Ada sees the outline');
  await b.evaluate('fortLab.teleport(7,7,Math.PI,0);fortLab.tool("hammer");fortLab.lookAt(7.5,.4,2.8);fortLab.holdUse(true)');
  await until(async()=>(await J(a,'[...fortLab.world.pieces.values()].some(p=>p.id===11&&fortLab.F.isFull(p))')),'the outline is hammered full');
  await b.evaluate('fortLab.holdUse(false)');
  // Bo puts a charge under the tower; both pages stage the same collapse from the same event.
  await b.evaluate('fortLab.tool("gun");fortLab.blast(1.5,.4,1.5,1.8,900)');await sleep(700);await b.evaluate('fortLab.blast(1.5,1.2,1.5,1.8,900)');
  await until(async()=>(await world(a)).length<=3,'the tower is down for Ada');await sleep(600);
  await a.shot(path.join(out,'fort-net-2-collapse-ada.jpg'));await b.shot(path.join(out,'fort-net-2-collapse-bo.jpg'));
  await sleep(2500);
  const wa=await world(a),wb=await world(b);assert.deepEqual(wa,wb,'both browsers hold the same building');
  const sa=await J(a,'fortLab.stats()'),sb=await J(b,'fortLab.stats()');
  assert.ok(sa.spawned+sa.dusted>50&&sb.spawned+sb.dusted>50,'both staged debris');
  const na=await J(a,'fortLab.net'),nb=await J(b,'fortLab.net');
  console.log(`world ${code}: ${wa.length} pieces left; events Ada ${na.events}, Bo ${nb.events}; resyncs ${na.resyncs}/${nb.resyncs}; fps Ada ${sa.fps.toFixed(0)}, Bo ${sb.fps.toFixed(0)}`);
  assert.equal(na.resyncs+nb.resyncs,0);
  // Everyone leaves, the server restarts, and the world is still there under its code.
  for(const p of pages.splice(0))await p.close();
  await stopServer(server);assert.ok(fs.existsSync(path.join(data,code+'.json')));
  server=await startServer();
  const c=await open(`room=${code}&name=Cy`);assert.deepEqual(await world(c),wa,'the saved world came back');
  assert.deepEqual(c.problems,[]);
  console.log('Shared world check passed: create, join by code, build together, collapse in step, saved across a restart.');
}catch(error){console.error(error.message);for(const p of pages)if(p.problems.length)console.error(p.problems.join('\n'));process.exitCode=1;}
finally{for(const p of pages)await p.close().catch(()=>{});await stopServer(server);fs.rmSync(data,{recursive:true,force:true});}
