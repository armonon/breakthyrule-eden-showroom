// node tools/world/dimintorman-check.mjs <url> <out> [--mobile]: DimintorMan (open-world-hunt.js): the title card, an empty
// city with all eight pages in it, its edge, being taken, trying again, getting away, and the way back to the games.
import fs from 'node:fs';import path from 'node:path';import {openPage,sleep} from '../agent/headless-chrome.mjs';
const [url,out='reports/dimintorman']=process.argv.slice(2).filter(a=>!a.startsWith('--')),mobile=process.argv.includes('--mobile');fs.mkdirSync(out,{recursive:true});
let failed=0;const ok=(v,l,x='')=>{if(!v)failed++;console.log(v?'ok  ':'FAIL',l,x===''?'':JSON.stringify(x));};
const A='openWorld.apple',C=A+'.city',B=A+'.battle._debug',H='openWorld.hollow',U='OpenWorldHunt';
const KEY="document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',key:'f',bubbles:true,cancelable:true}))";
const p=await openPage(mobile?{width:844,height:390,mobile:true}:{width:1280,height:720}),ev=c=>p.evaluate(c),shot=n=>p.shot(path.join(out,n+(mobile?'-phone':'')+'.png'));
const until=async(c,ms)=>{const t=Date.now();while(Date.now()-t<ms){if(await ev(c).catch(()=>false))return true;await sleep(120);}return false;};
const box=s=>ev(`(()=>{const e=document.querySelector('${s}');if(!e)return null;const r=e.getBoundingClientRect(),h=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {in:r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1,hit:e===h||e.contains(h)};})()`);
try{
 await p.goto(url.replace(/\/$/,'')+'/open-world.html?hunt=1&hollow=9999');ok(await until(`/DimintorMan/i.test(document.title)&&/DimintorMan/i.test(document.querySelector('.wl-title')?.textContent)`,8000),'the loading screen has its name');
 ok(await until(`window.openWorld?.mode?.phase==='title'`,90000),'the title card comes up');await until(`!document.body.classList.contains('fw-warming')`,40000);await sleep(900);await shot('title');
 const t=await ev(`document.querySelector('#fw-title').innerText`);ok(/dimintorman/i.test(t)&&!/palace|mason|another land|multiplayer/i.test(t),'and speaks of nothing but this game');
 const b=await box('#fw-start');ok(b?.in&&b.hit,'START can be pressed',b);await ev(`document.querySelector('#fw-start').click()`);
 ok(await until(`openWorld.mode.phase==='play'&&${A}.ready`,15000),'it starts');await sleep(2500);await shot('start');
 const s=await ev(`({bots:${B}.bots.length,lying:${C}.pageSpots().length,loot:${B}.loot.length,chests:${B}.chests.length,held:${C}.held()})`);ok(s.bots===0&&s.lying===8&&s.loot===8&&s.chests===0&&s.held===0,'nobody else, no guns, eight pages in the streets',s);
 ok(await ev(`${C}.lostPages(20)`)===0,'every page can be reached');
 ok(await ev(`!${C}.provoke('shot')&&${C}.chaos()===0`),'no city to wake');
 for(const [x,z] of [[11.7,-14],[-101,-60],[125,-60],[12,-173]]){await ev(`openWorld.teleport(${x},${z});openWorld.turn(Math.atan2(${x}-12,${z}+62),0);openWorld.held.add('w');openWorld.held.add('shift')`);await sleep(2200);await ev('openWorld.held.clear()');const q=await ev('[openWorld.pos.x,openWorld.pos.z]');ok(q[0]>-104&&q[0]<128&&q[1]>-176&&q[1]<-13,'the city holds you at '+[x,z],q.map(v=>+v.toFixed(1)));}
 await ev(`openWorld.teleport(12,-62);openWorld.turn(3.14,0);${C}.give(6)`);await sleep(300);
 await ev(`${H}._debug.S.strikes=2;${H}._debug.at(12,-69,'come')`);ok(await until(`${H}.inspect().mode==='take'`,14000),'the third time he takes you');await sleep(600);await shot('taken');
 ok(await until(`!document.querySelector('#hunt-over').hidden`,8000),'the hunt is over');await sleep(1100);await shot('lost');const l=await ev(`document.querySelector('#hunt-over').innerText`);ok(/he took you/i.test(l)&&/6\/8/.test(l),'and says how far you came',l.replace(/\s+/g,' '));
 for(const q of ['#hunt-again','#hunt-over a']){const r=await box(q);ok(r?.in&&r.hit,q+' can be pressed',r);}
 const z0=await ev('openWorld.pos.z');await ev(`openWorld.held.add('w')`);await sleep(500);ok(Math.abs(await ev('openWorld.pos.z')-z0)<.01,'nothing moves behind the card');
 await ev(`document.querySelector('#hunt-again').click()`);ok(await until(`openWorld.mode.phase==='play'&&!${U}.over`,8000),'try again');await sleep(500);
 const s2=await ev(`({lying:${C}.pageSpots().length,held:${C}.held(),doors:${A}.inspect().doors,t:${U}.time,strikes:${H}.inspect().strikes})`);ok(s2.lying===8&&s2.held===0&&s2.doors===2&&s2.t<3&&s2.strikes===0,'a fresh hunt',s2);await shot('again');
 await ev(`${C}.give(8);openWorld.teleport(-12,-33);openWorld.turn(3.14,0);${H}.hide()`);await sleep(500);for(let i=0;i<4;i++){await ev(KEY);await sleep(700);}ok(await ev(`${A}.inspect().doors===1`),'with all eight, the temple door breaks');
 await ev(`openWorld.held.add('w')`);ok(await until(`!document.querySelector('#hunt-over').hidden`,12000),'inside, you have got away',await ev(`({at:openWorld.pos.toArray().map(v=>+v.toFixed(2)),yaw:openWorld.camera.rotation.y,held:[...openWorld.held],phase:openWorld.mode.phase,pages:${C}.held(),dead:${A}.dead(),him:${H}.inspect().mode,strikes:${H}.inspect().strikes})`));await ev('openWorld.held.clear()');await sleep(1100);await shot('won');const w=await ev(`document.querySelector('#hunt-over').innerText`);ok(/got away/i.test(w)&&/best escape/i.test(w),'with your time',w.replace(/\s+/g,' '));
 await ev(`document.querySelector('#hunt-again').click()`);ok(await until(`openWorld.mode.phase==='play'&&${A}.inspect().doors===2&&${C}.pageSpots().length===8`,8000),'and the temple is shut for the next hunt');
 await sleep(1500);ok(!p.problems.filter(x=>x.startsWith('EXC')).length,'no page errors',p.problems.slice(0,3));
}catch(e){ok(false,'run',e.message);}finally{await p.close();}
console.log(failed?failed+' failed':'all passed');process.exit(failed?1:0);
