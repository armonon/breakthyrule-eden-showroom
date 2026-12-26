// node tools/world/dead-city-check.mjs <url> <out> [--mobile]: the Free World's dead city, one page per rule, run together:
// what you start with and the paper trail, the hunt after a shot, the Hollow Man's page rules and the lodge, and the Moon Temple. About a minute.
import fs from 'node:fs';import path from 'node:path';import {openPage,sleep} from '../agent/headless-chrome.mjs';
const [url,out='reports/dead-city']=process.argv.slice(2).filter(a=>!a.startsWith('--')),mobile=process.argv.includes('--mobile');fs.mkdirSync(out,{recursive:true});
let failed=0;const ok=(v,l,x='')=>{if(!v)failed++;console.log(v?'ok  ':'FAIL',l,x===''?'':JSON.stringify(x));};
const A='openWorld.apple',C=A+'.city',B=A+'.battle._debug',H='openWorld.hollow';
const KEY="document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF',key:'f',bubbles:true,cancelable:true}))";
async function city(name,run){const p=await openPage(mobile?{width:844,height:390,mobile:true}:{width:1280,height:720}),ev=c=>p.evaluate(c);
 const until=async(c,ms)=>{const t=Date.now();while(Date.now()-t<ms){if(await ev(c).catch(()=>false))return true;await sleep(120);}return false;};
 try{await p.goto(url.replace(/\/$/,'')+'/open-world.html?server=0&title=0&hollow=9999'+(name==='trail'?'':'&warm=0'));if(!await until(`!!window.openWorld?.apple?.ready`,60000))throw Error('the city never started');await sleep(500);
  await run({ev,until,shot:n=>p.shot(path.join(out,n+(mobile?'-phone':'')+'.png'))});ok(!p.problems.filter(x=>x.startsWith('EXC')).length,name+': no page errors',p.problems.slice(0,3));}
 catch(e){ok(false,name,e.message);}finally{await p.close();}}
const NEAR=`${B}.bots.filter(b=>b.alive&&!b.asleep&&Math.hypot(b.root.position.x-openWorld.pos.x,b.root.position.z-openWorld.pos.z)<20).length`;
// Two pages at a time: four at once only measure the computer.
const jobs=[
 ()=>city('trail',async({ev,until,shot})=>{
  ok(await until(`openWorld.mode.phase==='play'&&!document.body.classList.contains('fw-warming')`,40000),'the city is finished behind the title');
  ok(await until(`!${A}.combat.arsenal.inspect().owned.filter(x=>x!=='axe').length&&document.body.classList.contains('empty-hands')`,4000),'you start with a torch and your hands',await ev(`${A}.combat.arsenal.inspect().owned`));
  const lost=await ev(`${C}.lostPages(20)`);ok(lost===0,'every page can be reached, twenty times over',lost);
  const guns=await ev(`${B}.loot.filter(l=>l.item.weapon&&l.item.weapon!=='axe').length`);ok(guns>0&&guns<=3,'guns are rare',guns);
  await ev(`openWorld.teleport(12,-62);openWorld.turn(3.14,0)`);const c=()=>ev(`(c=>({d:c.d,flying:c.flying,sheet:c.sheet,near:c.near,to:c.to,masons:c.masons}))(${A}.clue())`);
  ok(await until(`(c=>c.flying&&Math.hypot(c.sheet[0]-openWorld.pos.x,c.sheet[2]-openWorld.pos.z)<9)(${A}.clue())`,40000),'a loose sheet blows past');// Measured the way it goes, on foot round the buildings: in a straight line it may well move away first.
  const a=await c(),gap=async s=>{if(!a.to)return 0;return ev(`(()=>{let best=1e9;for(const [dx,dz] of [[0,0],[1.8,0],[-1.8,0],[0,1.8],[0,-1.8]]){const r=${C}.route(${s.sheet[0]},${s.sheet[2]},${a.to.x}+dx,${a.to.z}+dz);if(!r?.length)continue;let w=0,l={x:${s.sheet[0]},z:${s.sheet[2]}};for(const q of r){w+=Math.hypot(q.x-l.x,q.z-l.z);l=q;}best=Math.min(best,w);}return best;})()`);},line=s=>+Math.hypot(s.sheet[0]-a.to.x,s.sheet[2]-a.to.z).toFixed(1),far=await gap(a);await sleep(1500);await shot('sheet');await sleep(4500);const b=await c(),near=await gap(b);ok(near<far-3,'and leads toward a page',{onFoot:[+far.toFixed(1),+near.toFixed(1)],straight:[line(a),line(b)]});
  const q=await ev(`${A}.clue().near`);await ev(`openWorld.teleport(${q.x}+4,${q.z}+4)`);ok(await until(`/very close/.test(document.body.innerText)`,4000),'close to a page the card says so');await shot('close');}),
 ()=>city('hunt',async({ev,until,shot})=>{
  await ev(`openWorld.teleport(12,-50);openWorld.turn(3.14,0);${B}.god(true)`);await sleep(4000);
  ok(await ev(`${C}.chaos()===0&&!${B}.bots.some(b=>b.state==='fight')`),'before a shot nobody troubles you');
  if(mobile){await ev(`openWorld.apple.combat.arsenal.give('pistol',12);openWorld.apple.combat.holster()`);const f=t=>ev(`document.querySelector('[data-city=fire]').dispatchEvent(new PointerEvent('pointer${t}',{bubbles:true,cancelable:true,pointerId:7,pointerType:'touch'}))`);await f('down');await f('up');await until(`${A}.combat.armed()`,4000);await sleep(1400);ok(await ev(`${A}.combat.armed()&&${C}.chaos()===0`),'drawing a gun wakes nobody');await f('down');await until(`${C}.chaos()>0`,3000);await f('up');}
  else await ev(`${C}.provoke('shot')`);
  ok(await until(`${C}.chaos()>0`,2000),'a shot wakes the city');const near=await ev(NEAR);await sleep(20000);const then=await ev(NEAR);ok(then>=5&&then>near,'they come from all over',[near,then]);
  const n=await ev(`${B}.bots.filter(b=>b.state==='fight').length`);ok(n>0&&n<=5,'only a few attack at a time',n);await shot('hunt');
  await ev(`${B}.god(false)`);ok(await until(`!${B}.player.alive`,25000),'standing still among them is the end of you');ok(await until(`${C}.chaos()===0`,2000),'and then it is over');}),
 ()=>city('pages',async({ev,until,shot})=>{
  await ev(`${C}.give(4);openWorld.teleport(12,-62);openWorld.turn(3.14,0);${H}._debug.at(12,-72,'pass')`);await sleep(4000);ok(await ev(`${H}.inspect().strikes===0&&${H}.inspect().mode!=='come'`),'four pages: he only passes');ok(await until(`${H}.inspect().omens>0`,6000)&&await ev(`${C}.chaos()===0&&${H}.inspect().strikes===0`),'a page lifted is answered by a sound far off, and nothing else');
  await ev(`${C}.give(1);${H}.hide();${H}._debug.at(12,-74,'come')`);ok(await until(`${H}.inspect().mode==='look'`,14000)&&await ev(`${H}.inspect().strikes===0`),'five pages: he comes and stands in your light');await shot('stands');ok(await until(`${H}.inspect().strikes===1`,6000),'then the screen flashes and he is gone');await shot('flash');
  await ev(`${H}._debug.S.strikes=2;${H}._debug.at(openWorld.pos.x,openWorld.pos.z-7,'come')`);ok(await until(`${H}.inspect().mode==='take'`,13000),'the third time he takes you');await sleep(700);await shot('taken');
  ok(await until(`${A}.inspect().hall!=='idle'&&${C}.held()===0`,9000),'you stand before the lodge without your pages');await sleep(1800);await shot('lodge');
  await ev(`openWorld.teleport(11.7,-104)`);ok(await until(`${A}.inspect().hall==='idle'&&!${A}.inspect().gate`,5000),'and may walk out');
  const M=`${B}.bots.find(b=>b.kind==='mason'&&b.alive)`;await ev(`window.M=${M};${B}.damage(M,20,${B}.player,{weapon:'melee'})`);ok(await until(`${C}.chaos()>0`,1500),'a blow at a Mason wakes the city');const spots=await ev(`${C}.pageSpots().length`);await ev(`${B}.damage(M,500,${B}.player,{weapon:'melee'})`);ok(await until(`${C}.pageSpots().length===${spots}+1`,3000),'and he drops his page');}),
 ()=>city('temple',async({ev,until,shot})=>{
  await ev(`openWorld.teleport(-12,-33);openWorld.turn(3.14,0)`);await sleep(600);await shot('door');for(let i=0;i<5;i++){await ev(KEY);await sleep(620);}ok(await ev(`${A}.inspect().doors===2`),'without the pages the temple stays shut');
  await ev(`openWorld.held.add('w')`);await sleep(1200);await ev(`openWorld.held.delete('w')`);ok(await ev(`openWorld.pos.z>-35`),'and nobody walks through the door',await ev('openWorld.pos.z'));
  await ev(`${C}.give(8)`);await sleep(200);for(let i=0;i<4;i++){await ev(KEY);await sleep(700);}ok(await ev(`${A}.inspect().doors===1`),'with all eight, four blows break it');
  await ev(`openWorld.held.add('w')`);ok(await until(`${C}.held()===0`,12000),'inside, the pages are home');await ev(`openWorld.held.delete('w')`);await shot('home');})];
await Promise.all([0,1].map(async()=>{while(jobs.length)await jobs.shift()();}));
console.log(failed?failed+' failed':'all passed');process.exit(failed?1:0);
