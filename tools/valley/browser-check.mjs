// Plays Thy Valley in a real browser with real pointer input, from the first fire to the temple:
//   node tools/valley/browser-check.mjs http://127.0.0.1:8822 <folder for pictures> [--mobile]
// Every choice goes through the page (buttons, mouse or touch, on what stands on screen). Between actions the valley's
// clock is run forward so a half-hour game takes minutes. Then: all nine powers, lessons, reload, frame time, console.
import assert from 'node:assert/strict';import {openPage,sleep} from '../agent/headless-chrome.mjs';
const [base,out]=process.argv.slice(2),mobile=process.argv.includes('--mobile'),tag=mobile?'phone-':'desktop-';
const p=await openPage(mobile?{width:390,height:844,deviceScaleFactor:2,mobile:true}:{width:1280,height:800}),ev=x=>p.evaluate(x);let code=0;
const wait=async()=>{for(let i=0;i<120;i++){await sleep(500);if(await ev('!!(window.Valley&&Valley.allReady&&Valley.landReady)').catch(()=>false))return;}throw Error('the valley never became ready');};
const ahead=s=>ev(`(()=>{const s=Valley.sim;for(let i=0;i<${s*10};i++){s.tick(.1);if(s.state.over||s.state.won)break;}})()`);
const touch=(type,pts)=>p.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],i)=>({x,y,id:i}))}),mouse=(type,x,y,b='none',n=0)=>p.send('Input.dispatchMouseEvent',{type,x,y,button:b,buttons:n,clickCount:1});
const down=(x,y)=>mobile?touch('touchStart',[[x,y]]):mouse('mouseMoved',x,y).then(()=>mouse('mousePressed',x,y,'left',1)),move=(x,y)=>mobile?touch('touchMove',[[x,y]]):mouse('mouseMoved',x,y,'left',1),up=(x,y)=>mobile?touch('touchEnd',[]):mouse('mouseReleased',x,y,'left',0);
// bring (x,z) to the middle of the open part of the screen, and say where it is
const look=async(x,z,d=mobile?34:32)=>{await ev(`Valley.ui.fold();Object.assign(Valley.want,{x:${x},z:${z},dist:${d},lift:.2});1`);for(let i=0;i<24;i++){await sleep(110);if(await ev(`Math.hypot(Valley.cam.x-(${x}),Valley.cam.z-(${z}))<.25`))break;}return ev(`(()=>{const q=Valley.project(new THREE.Vector3(${x},Math.max(0,ValleyLand.height(${x},${z})),${z}));return [q.x,q.y]})()`);};
const press=id=>ev(`document.querySelector('[data-power="${id}"]').click();Valley.input.power`);
const cast=async(id,x,z,hold=0)=>{const [sx,sy]=await look(x,z);const got=await press(id);if(got!==id)return false;const before=await ev(`Valley.sim.state.learned.used_${id}||0`);await down(sx,sy);await sleep(hold?hold*1000:60);await up(sx,sy);await sleep(150);return await ev(`(Valley.sim.state.learned.used_${id}||0)`)>before;};
const used={},note=(id,ok)=>{used[id]=used[id]||!!ok;};
const st=()=>ev('({day:Valley.sim.day(),t:Valley.sim.state.t,stage:Valley.sim.state.stage,faith:Valley.sim.state.faith,won:Valley.sim.state.won,over:Valley.sim.state.over,people:Valley.sim.mine().length,prayer:Valley.sim.state.prayers[0]||null,wait:Valley.sim.state.buildings.find(b=>b.waiting)||null,farm:Valley.sim.state.farms.find(f=>f.done)||null})');
try{
 await p.goto(base+'/valley.html?new&seed=7');await wait();await p.shot(out+'/'+tag+'1-title.jpg');await ev('[...document.querySelectorAll("#veil-go button")][0].click()');await sleep(4500);await p.shot(out+'/'+tag+'2-lesson.jpg');
 // the hand: lift someone, put them down beside the field
 {let ok=false;for(let i=0;i<4&&!ok;i++){const who=await ev('(()=>{const f=Valley.sim.mine().find(f=>!f.inside);return [f.id,f.x,f.z]})()');await look(who[1],who[2],16);await press('hand');const [x,y]=await ev(`(()=>{const v=Valley.people.headOf(${who[0]},new THREE.Vector3());v.y-=1.1;const q=Valley.project(v);return [q.x,q.y]})()`);await down(x,y);await sleep(380);if(await ev('!!Valley.input.carry')){for(let k=1;k<=8;k++){await move(x+k*9,y+k*3);await sleep(45);}await sleep(350);await p.shot(out+'/'+tag+'3-hand.jpg');ok=true;}await up(x+72,y+24);await sleep(1300);}note('hand',ok);}
 const begun=Date.now();let s=await st(),last=-1,turn=0;
 while(!s.won&&!s.over&&Date.now()-begun<420000){turn++;
  if(s.stage!==last){last=s.stage;console.log(`stage ${s.stage} on day ${s.day}, ${(s.t/60).toFixed(0)} min of play, ${s.people} people`);}
  if(s.wait){if(s.faith>=36){note('miracle',await cast('miracle',s.wait.x,s.wait.z));}}
  else if(s.prayer&&s.faith>18){const q=s.prayer;if(q.kind==='rain')note('rain',await cast('rain',q.x,q.z,3));else if(q.kind==='light')note('sun',await cast('sun',q.x,q.z,4));else if(q.kind==='heal'&&s.faith>36)note('miracle',await cast('miracle',q.x,q.z));else{const f=await ev(`(()=>{const f=Valley.sim.byId(${q.who});return f?[f.x,f.z]:null})()`);if(f)note('growth',await cast('growth',...f));}}
  else if(!used.rain&&s.farm)note('rain',await cast('rain',s.farm.x,s.farm.z,3));else if(!used.sun&&s.farm)note('sun',await cast('sun',s.farm.x,s.farm.z,3));
  else if(s.faith>70&&s.farm)note(s.stage&&turn%2?'bless':'growth',await cast(s.stage&&turn%2?'bless':'growth',s.farm.x,s.farm.z));
  await ahead(9);s=await st();if(turn===30)await p.shot(out+'/'+tag+'4-middle.jpg');}
 assert.ok(s.won,'the temple was not reached: '+JSON.stringify(s));console.log(`temple on day ${s.day} after ${(s.t/60).toFixed(0)} min of play, ${turn} turns`);await sleep(2200);await p.shot(out+'/'+tag+'5-temple.jpg');await sleep(5200);await p.shot(out+'/'+tag+'6-won.jpg');await ev('Valley.ui.closePanels()');
 // the powers the player above had no need of
 for(const [id,x,z] of [['bless',s.farm.x,s.farm.z],['growth',s.farm.x,s.farm.z],['lightning',-50,-40],['quake',-20,-57],['plague',-50,-40],['miracle',0,8]])if(!used[id]||id==='lightning'){await ev('Valley.sim.state.faith=200;1');note(id,await cast(id,x,z));await sleep(900);if(id==='lightning')await p.shot(out+'/'+tag+'7-quiet-one.jpg');}
 console.log('powers used through the page:',JSON.stringify(used));for(const id of ['hand','rain','sun','growth','bless','lightning','miracle','quake','plague'])assert.ok(used[id],id+' did not work');
 await sleep(1500);const lessons=await ev('ValleyLessons.filter(l=>Valley.sim.state.learned["lesson_"+l.id]===2).map(l=>l.id)');console.log('lessons finished:',lessons.join(', '));assert.ok(lessons.length>=2);
 // saving
 await ev('Valley.setPaused(true);Valley.save()');const a=await ev('[Valley.sim.mine().length,Valley.sim.state.buildings.length,Valley.sim.day(),Valley.sim.state.temple].join()');await p.goto(base+'/valley.html');await wait();const b=await ev('[Valley.sim.mine().length,Valley.sim.state.buildings.length,Valley.sim.day(),Valley.sim.state.temple].join()');console.log('before reload',a,'after',b);assert.equal(b,a);
 await ev('[...document.querySelectorAll("#veil-go button")][0].click()');await look(0,-6,60);await sleep(2500);await ev('Valley.frames.length=0');await sleep(5000);
 const f=await ev(`(()=>{const a=Valley.frames.map(q=>q[0]).sort((x,y)=>x-y),c=Valley.frames.map(q=>q[1]),g=Valley.renderer.getContext(),px=new Uint8Array(4),t=performance.now();for(let i=0;i<40;i++){Valley.renderer.render(Valley.scene,Valley.camera);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);}return {median:a[a.length>>1],p95:a[Math.floor(a.length*.95)],script:c.reduce((x,y)=>x+y,0)/c.length,drawAndWait:(performance.now()-t)/40,triangles:Valley.renderer.info.render.triangles,calls:Valley.renderer.info.render.calls,ratio:Valley.renderer.getPixelRatio(),people:Valley.sim.state.followers.length}})()`);console.log('frame',JSON.stringify(f));
 // reset
 await ev('Valley.reset()');await sleep(1500);await wait();const r=await ev('[Valley.sim.mine().length,Valley.sim.day(),document.querySelectorAll("#veil-go button").length].join()');console.log('after a reset',r);assert.equal(r.split(',')[0],'4');
 const bad=[...new Set(p.problems)];console.log(bad.length?'console:\n'+bad.join('\n'):'console clean');assert.equal(bad.length,0);console.log('all passed'+(mobile?' (phone)':' (desktop)'));
}catch(e){code=1;console.log('FAILED',e.message);await p.shot(out+'/'+tag+'failed.jpg').catch(()=>{});console.log([...new Set(p.problems)].slice(0,5).join('\n'));}
await p.close();process.exit(code);
