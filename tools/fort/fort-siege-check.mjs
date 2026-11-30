// node tools/fort/fort-siege-check.mjs [out-dir]
// Starts a siege in fort-lab.html in headless Chrome, lets a wave reach the fort, shoots one attacker, and reports.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import {openPage, sleep} from '../agent/headless-chrome.mjs';
import {serve} from './fort-lab-check.mjs';
const out=process.argv[2]||path.join(os.tmpdir(),'fort-lab-check');fs.mkdirSync(out,{recursive:true});
const {server,base}=await serve(),p=await openPage({width:1440,height:810});
const J=async code=>JSON.parse(await p.evaluate(`JSON.stringify(${code})`));
try{
  await p.goto(`${base}/fort-lab.html?fresh=1&phone=0&siege=1`);
  for(let i=0;i<150&&!(await p.evaluate('!!window.fortLab?.ready').catch(()=>false));i++)await sleep(200);
  await p.evaluate('fortLab.freeCam=[1,16,-34,1,0,-10]');
  for(let i=0;i<40&&(await J('fortLab.siege.state.phase'))!=='wave';i++)await sleep(250);
  const first=await J('fortLab.siege.state');assert.equal(first.phase,'wave');assert.ok(first.attackers.length>=5);
  // Shoot the nearest attacker from where the player stands until it drops.
  const shot=await J(`(()=>{const s=fortLab.siege.state,a=s.attackers[0],o=[a.x,1.4,a.z+12];let n=0;while(a.hp>0&&n<20){fortLab.shoot(o[0],o[1],o[2],0,-.03,-1);n++;}return {shots:n,hp:a.hp,killed:s.killed};})()`);
  assert.ok(shot.hp<=0&&shot.killed===1,'an attacker can be shot dead: '+JSON.stringify(shot));
  await sleep(9000);await p.shot(path.join(out,'fort-siege-1-approach.jpg'));
  await p.evaluate('fortLab.resetFrames()');await sleep(22000);await p.shot(path.join(out,'fort-siege-2-at-the-banner.jpg'));
  const s=await J('fortLab.siege.state'),stats=await J('fortLab.stats()');
  console.log(`siege: phase ${s.phase}, wave ${s.wave}/${s.waves}, banner ${s.bannerHp}, strikes ${s.strikes}, charges ${s.charges}, killed ${s.killed}, attackers ${s.attackers.length}; ${stats.fps.toFixed(0)} fps, worst ${stats.frameMs.max.toFixed(0)} ms`);
  assert.ok(s.bannerHp<100||s.strikes>0,'the wave reached the fort');
  assert.match(await p.evaluate('document.getElementById("wave").textContent'),/Wave|banner/i);
  assert.deepEqual(p.problems,[]);console.log('Siege check passed.');
}catch(error){console.error(error.message,'\n',p.problems.join('\n'));process.exitCode=1;}
finally{await p.close();server.close();server.closeAllConnections?.();}
