// node tools/fort/fort-build-check.mjs [out-dir]
// Drives the building tools of fort-lab.html in headless Chrome through the same inputs a player uses (aim, press,
// hold, release), on bare ground: outline, hammer, run of walls, floor on top, chisel, upgrade, repair, demolish,
// and that the fort is still there after a reload.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {openPage, sleep} from '../agent/headless-chrome.mjs';
import {serve} from './fort-lab-check.mjs';
const out=process.argv[2]||path.join(os.tmpdir(),'fort-lab-check');fs.mkdirSync(out,{recursive:true});
const {server,base}=await serve(),p=await openPage({width:1440,height:810});
const J=async code=>JSON.parse(await p.evaluate(`JSON.stringify(${code})`)??'null');
const pieces=()=>J('[...fortLab.world.pieces.values()].map(p=>({id:p.id,type:p.type,mat:p.mat,x:p.x,y:p.y,z:p.z,rot:p.rot,cells:fortLab.F.popcount(p.mask),full:fortLab.F.isFull(p)}))');
const aim=(x,y,z)=>p.evaluate(`fortLab.lookAt(${x},${y},${z});fortLab.step(2)`);
const click=()=>p.evaluate('fortLab.holdUse(true);fortLab.step(2);fortLab.holdUse(false);fortLab.step(2)');
try{
  await p.goto(`${base}/fort-lab.html?scene=empty&phone=0`);
  for(let i=0;i<150&&!(await p.evaluate('!!window.fortLab?.ready').catch(()=>false));i++)await sleep(200);
  await p.evaluate('localStorage.removeItem("fort-lab-world-v1");fortLab.reset(false);fortLab.teleport(1.5,6,Math.PI,0);fortLab.tool("build")');
  // Outline of a wall on the ground, 6 m ahead.
  await aim(1.5,0,.3);const ghost=await J('fortLab.build.state.check');assert.equal(ghost.level,'green');
  await click();let list=await pieces();assert.equal(list.length,1);assert.deepEqual([list[0].type,list[0].cells,list[0].x,list[0].z],['wall',0,0,0]);
  // Hammer it in: held, it fills from the ground up.
  await p.evaluate('fortLab.tool("hammer");fortLab.lookAt(1.5,1.2,.25);fortLab.holdUse(true);fortLab.step(40)');
  const half=(await pieces())[0].cells;await p.evaluate('fortLab.step(140);fortLab.holdUse(false);fortLab.step(2)');
  list=await pieces();assert.ok(half>0&&half<36,'fills progressively: '+half);assert.equal(list[0].full,true);
  // A run of walls: press on the first place, sweep, release.
  await p.evaluate('fortLab.tool("build")');await aim(4.5,0,.2);await p.evaluate("fortLab.holdUse(true);fortLab.step(2)");await aim(10.4,0,.2);
  await p.evaluate('fortLab.step(3);fortLab.holdUse(false);fortLab.step(3)');
  list=await pieces();assert.equal(list.length,4,'a run of three more walls');assert.deepEqual(list.map(w=>w.x),[0,6,12,18]);
  // Turned a quarter, placed filled with the alternate action, against the first wall's end.
  await p.evaluate('fortLab.turn();fortLab.step(2)');await aim(.2,0,2);await p.evaluate('fortLab.alt();fortLab.step(3)');
  list=await pieces();assert.equal(list.length,5);assert.equal(list[4].rot,1);assert.equal(list[4].full,true);
  // Too far out with nothing under it: the ghost is red and the click is refused.
  await p.evaluate('fortLab.build.state.type="floor";fortLab.step(2)');
  await aim(1.5,2.8,.5);await p.evaluate('fortLab.step(2)');const onTop=await J('fortLab.build.state.check');assert.equal(onTop.ok,true,'a floor on the wall top is supported');
  const wished=await J('fortLab.build.state.op');await click();list=await pieces();assert.equal(list.length,6,'floor placed: '+JSON.stringify(wished)+' '+await p.evaluate('document.getElementById("status").textContent'));assert.equal(list[5].y,6);
  await p.evaluate('fortLab.freeCam=[8,5,9,6,1.5,0]');await sleep(500);await p.shot(path.join(out,'fort-build-1-outlines.jpg'));await p.evaluate('fortLab.freeCam=null');
  // Chisel a window out of the first wall.
  await p.evaluate('fortLab.tool("chisel");fortLab.lookAt(1.3,1.3,.1);fortLab.holdUse(true);fortLab.step(12);fortLab.holdUse(false);fortLab.step(2)');
  list=await pieces();assert.equal(list[0].cells,35,'one cell cut');
  // Repair puts it back; upgrade changes the material; demolish removes the turned wall.
  await p.evaluate('fortLab.tool("repair");fortLab.lookAt(1.3,1.3,.1);fortLab.holdUse(true);fortLab.step(14);fortLab.holdUse(false);fortLab.step(2)');
  list=await pieces();assert.equal(list[0].cells,36);
  await p.evaluate('fortLab.build.state.mat="wood";fortLab.tool("upgrade");fortLab.lookAt(1.3,1.3,.1);fortLab.step(2)');await click();
  list=await pieces();assert.equal(list[0].mat,'wood');
  await p.evaluate('fortLab.tool("demolish");fortLab.lookAt(.2,1,2);fortLab.step(2)');await click();
  list=await pieces();assert.equal(list.length,5);assert.ok(!list.some(w=>w.type==='wall'&&w.rot===1));
  await p.evaluate('fortLab.freeCam=[8,5,9,6,1.5,0]');await sleep(1200);await p.shot(path.join(out,'fort-build-2-built.jpg'));
  // Saved locally: reload and it is all still there.
  const before=await J('fortLab.F.serialise(fortLab.world)');await p.evaluate('fortLab.save()');
  await p.goto(`${base}/fort-lab.html?scene=empty&phone=0&again=1`);
  for(let i=0;i<150&&!(await p.evaluate('!!window.fortLab?.ready').catch(()=>false));i++)await sleep(200);
  const after=await J('fortLab.F.serialise(fortLab.world)');assert.deepEqual(after.pieces,before.pieces);
  await p.evaluate('localStorage.removeItem("fort-lab-world-v1")');
  assert.deepEqual(p.problems,[]);
  console.log('Building check passed: outline, hammer, run, turn, floor, chisel, repair, upgrade, demolish, save and reload.');
}catch(error){console.error(error.message,'\n',p.problems.join('\n'));await p.shot(path.join(out,'fort-build-error.jpg')).catch(()=>{});process.exitCode=1;}
finally{await p.close();server.close();server.closeAllConnections?.();}
