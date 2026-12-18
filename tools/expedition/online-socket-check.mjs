// Two browsers in online Beyond Eden against a running eden-server: both enter Nu Apple, land in the same open room,
// one walks and the other watches. Counts the expedition's HTTP POSTs and socket frames a second while walking, and
// how smoothly the watcher draws the walker. --http hides the live socket from the page (the fallback path, which is
// also how poses travelled before the socket).
// Run: node tools/expedition/online-socket-check.mjs http://127.0.0.1:8864 <out folder> [--http]
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {openPage,sleep} from '../agent/headless-chrome.mjs';

const [base,out]=process.argv.slice(2),http=process.argv.includes('--http');
if(!base||!out){console.error('Usage: node tools/expedition/online-socket-check.mjs <server url> <out folder> [--http]');process.exit(2);}
fs.mkdirSync(out,{recursive:true});
const tag=http?'http':'socket',pages=[];
async function player(name){
  // Accounts are made once and logged into on later runs (the server allows ten new accounts an hour per address).
  const page=await openPage({width:800,height:500});pages.push(page);
  const traffic={posts:[],frames:[]};
  await page.send('Network.enable');
  page.on('Network.requestWillBeSent',p=>{if(p.request.method==='POST'&&p.request.url.includes('/api/expedition'))traffic.posts.push(performance.now());});
  page.on('Network.webSocketFrameSent',()=>traffic.frames.push(performance.now()));
  if(http)await page.send('Page.addScriptToEvaluateOnNewDocument',{source:"Object.defineProperty(window,'showroomDeployment',{configurable:true,get(){return this.__d;},set(v){if(v)delete v.expeditionRealtime;this.__d=v;}});"});
  await page.goto(base+'/deployment.js');await sleep(800);
  const account=await page.evaluate(`(async()=>{const post=(a,b)=>fetch('/api/social/'+a,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json());
    let r=await post('register',{name:${JSON.stringify(name)},password:'temporary-online-check-password'});if(r.error)r=await post('login',{name:${JSON.stringify(name)},password:'temporary-online-check-password'});await post('character',{character:{version:1,height:${name.endsWith('1')?170:185}}});return r.user?.id||r.error;})()`);
  await page.goto(base+'/expedition.html');
  await page.evaluate(`new Promise((res,rej)=>{const t=performance.now();(function w(){const b=document.getElementById('night-solo');if(b&&!b.disabled&&document.getElementById('entry-loading')?.hidden)res(true);else if(performance.now()-t>420000)rej(Error('never ready'));else setTimeout(w,300);})();})`);
  return {page,traffic,account};
}
const inspect=page=>page.evaluate('window.breakThyRuleExpedition.expedition().inspect()');
try{
  const a=await player('Online Check 1'),b=await player('Online Check 2');
  for(const p of [a,b]){await p.page.evaluate("document.getElementById('night-solo').click()");}
  for(const p of [a,b])await p.page.evaluate(`new Promise((res,rej)=>{const t=performance.now();(function w(){const e=window.breakThyRuleExpedition.expedition().inspect();if(e.active&&e.state&&e.transport&&(e.transport!=='http'||${http}))res(true);else if(performance.now()-t>20000)rej(Error('did not enter: '+JSON.stringify({mode:e.mode,transport:e.transport,error:document.getElementById('night-error').textContent})));else setTimeout(w,200);})();})`);
  await sleep(1500);
  const ia=await inspect(a.page),ib=await inspect(b.page);
  console.log('A:',ia.mode,ia.transport,ia.state.code,'B:',ib.mode,ib.transport,ib.state.code);
  if(ia.mode!=='server')console.log('A fell back:',await a.page.evaluate("document.getElementById('beyond-feed')?.textContent+' / '+document.getElementById('night-chat-log')?.textContent"));
  assert.equal(ia.mode,'server');assert.equal(ia.state.code,ib.state.code,'both in one open room');assert.equal(ia.transport,http?'http':'socket');
  // A walks for eight seconds while B samples A's drawn avatar every animation frame (and A its own frames).
  const own=a.page.evaluate(`new Promise(res=>{let n=0;const t0=performance.now();(function f(){n++;if(performance.now()-t0<8500)requestAnimationFrame(f);else res(n/((performance.now()-t0)/1000));})();})`);
  const watch=b.page.evaluate(`new Promise(res=>{const out=[],t0=performance.now();(function f(){const o=window.breakThyRuleExpedition.expedition().inspect().others[0];if(o)out.push([performance.now()-t0,o.x,o.z]);if(performance.now()-t0<8500)requestAnimationFrame(f);else res(out);})();})`);
  const before={posts:a.traffic.posts.length,frames:a.traffic.frames.length},t0=performance.now();
  await a.page.send('Input.dispatchKeyEvent',{type:'keyDown',key:'w',code:'KeyW',windowsVirtualKeyCode:87});
  await sleep(8000);
  await a.page.send('Input.dispatchKeyEvent',{type:'keyUp',key:'w',code:'KeyW',windowsVirtualKeyCode:87});
  const seconds=(performance.now()-t0)/1000,posts=(a.traffic.posts.length-before.posts)/seconds,frames=(a.traffic.frames.length-before.frames)/seconds;
  const samples=await watch,endA=(await a.page.evaluate('window.breakThyRuleExpedition.getState().pose'));await sleep(800);
  const seen=(await inspect(b.page)).others[0],moved=Math.hypot(samples.at(-1)[1]-samples[0][1],samples.at(-1)[2]-samples[0][2]);
  // Smoothness: of the frames drawn while A was walking, how many showed A standing still, and the biggest jump.
  const walking=samples.filter(s=>s[0]>800&&s[0]<7800),steps=walking.slice(1).map((s,i)=>Math.hypot(s[1]-walking[i][1],s[2]-walking[i][2]));
  const still=steps.filter(d=>d<1e-4).length/Math.max(1,steps.length),biggest=Math.max(...steps),mean=steps.reduce((x,y)=>x+y,0)/Math.max(1,steps.length);
  const result={transport:tag,walkerFps:+(await own).toFixed(1),watcherFps:+(samples.length/8.5).toFixed(1),expeditionPostsPerSecond:+posts.toFixed(2),socketFramesPerSecond:+frames.toFixed(2),watcherFrames:samples.length,walkerMovedAsSeen:+moved.toFixed(2),
    stillFrames:+(still*100).toFixed(1)+'%',biggestStep:+biggest.toFixed(3),meanStep:+mean.toFixed(3),finalGap:+Math.hypot(seen.x-endA.x,seen.z-endA.z).toFixed(2),
    walkerCorrections:(await inspect(a.page)).counts,bSeesA:(await inspect(b.page)).avatars,aSeesB:(await inspect(a.page)).avatars,problems:[...a.page.problems,...b.page.problems].filter(p=>!/parameter 'color'|WebGL|GPU stall|ReadPixels/.test(p)).slice(0,8)};
  console.log(JSON.stringify(result,null,1));
  fs.writeFileSync(path.join(out,`online-${tag}.json`),JSON.stringify({...result,samples:samples.filter((_,i)=>i%3===0).map(s=>s.map(v=>+v.toFixed(3)))},null,1));
  await a.page.shot(path.join(out,`online-${tag}-walker.jpg`));await b.page.shot(path.join(out,`online-${tag}-watcher.jpg`));
  assert.ok(moved>1,'the watcher saw the walker move');assert.equal(result.bSeesA,1);assert.equal(result.aSeesB,1);assert.ok(result.finalGap<1.5,'the watcher ends where the walker stopped');
  if(!http)assert.ok(posts<0.5,'no POSTs while walking over the socket');
}finally{for(const p of pages)await p.close();}
