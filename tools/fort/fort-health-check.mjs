// node tools/fort/fort-health-check.mjs [out-dir]
// Player health in fort-lab.html: a stone floor dropped on the player hurts them and crushes the floor they stand
// on, a charge close by hurts them, and at no health they are carried back to the start.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {openPage, sleep} from '../agent/headless-chrome.mjs';
import {serve} from './fort-lab-check.mjs';
const out=process.argv[2]||path.join(os.tmpdir(),'fort-health-check');fs.mkdirSync(out,{recursive:true});
const {server,base}=await serve(),p=await openPage({width:1280,height:720});
const J=async code=>JSON.parse(await p.evaluate(`JSON.stringify(${code})`));
const send=op=>J(`(()=>{const e=fortLab.send(${JSON.stringify(op)});return e&&{ok:e.ok,id:e.add?.[0]?.[0],crushed:e.crushed||0,del:e.del?.length}})()`);
try{
  await p.goto(`${base}/fort-lab.html?fresh=1&phone=0&scene=empty&at=0,20`);
  for(let i=0;i<150&&!(await p.evaluate('!!window.fortLab?.ready').catch(()=>false));i++)await sleep(200);
  // A wooden floor on the ground; one stone wall carrying two stone floors over it.
  const low=(await send({t:'place',type:'floor',mat:'wood',x:6,y:0,z:0,rot:0,filled:true})).id;
  const wall=(await send({t:'place',type:'wall',mat:'stone',x:0,y:0,z:0,rot:0,filled:true})).id;
  await send({t:'place',type:'floor',mat:'stone',x:0,y:6,z:0,rot:0,filled:true});await send({t:'place',type:'floor',mat:'stone',x:6,y:6,z:0,rot:0,filled:true});
  const cells=()=>J(`fortLab.F.popcount(fortLab.world.pieces.get(${low})?.mask||[0])`),before=await cells();
  await p.evaluate('fortLab.teleport(4.5,1.5,0,.5)');await sleep(1200);
  const hp0=await J('fortLab.health.hp');assert.equal(hp0,100);
  const e=await send({t:'remove',id:wall});assert.ok(e.ok&&e.crushed>0,'the stone lands on the wood: '+JSON.stringify(e));
  for(let i=0;i<40&&!((await J('fortLab.health.by.debris||0'))>0);i++)await sleep(100);
  await sleep(300);await p.shot(path.join(out,'health-1-under-the-floor.jpg'));
  const h=await J('fortLab.health');assert.ok((h.by.debris||0)>0,'falling stone hurt the player: '+JSON.stringify(h));
  assert.ok(await cells()<before,'the wooden floor was crushed');
  // A charge at the player's feet: knocked down and carried back to the start, at full health again.
  await sleep(500);const at=await J('[fortLab.pos.x,fortLab.pos.y,fortLab.pos.z]');
  await J(`(fortLab.blast(${at[0]},${at[1]-1.5},${at[2]+.6},1.8,900),1)`);await sleep(400);
  const h2=await J('fortLab.health'),pos=await J('[fortLab.pos.x,fortLab.pos.z]');
  assert.ok(h2.by.blast>0&&h2.downs>=1,'the charge knocked the player down: '+JSON.stringify(h2));
  assert.ok(Math.hypot(pos[0]-0,pos[1]-20)<1.5,'back at the start: '+pos);
  console.log(`health: debris ${Math.round(h.by.debris)}, blast ${Math.round(h2.by.blast)}, downs ${h2.downs}; wood floor ${before}→${await cells()} cells`);
  assert.deepEqual(p.problems,[]);console.log('Health check passed.');
}catch(error){console.error(error.message,'\n',p.problems.join('\n'));process.exitCode=1;}
finally{await p.close();server.close();server.closeAllConnections?.();}
