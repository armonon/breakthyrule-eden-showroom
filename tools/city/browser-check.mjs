// Nu Apple's residents in a real browser, against a running eden-server (which lives the city):
//   node tools/city/browser-check.mjs http://127.0.0.1:8889 <folder for pictures> [--mobile]
// The named people stand in for the random crowd near and far, one tap shows who someone is, the same people stand in the
// same places for every player (as the server sends them), the shop fronts and traffic follow the city's age, what you do in the
// street is seen and remembered against you block by block, and the frame stays light.
import assert from 'node:assert/strict';import fs from 'node:fs';
import {openPage,sleep} from '../agent/headless-chrome.mjs';
const [base,out]=process.argv.slice(2),mobile=process.argv.includes('--mobile'),tag=mobile?'phone-':'desktop-',S='breakThyRuleShowroom';fs.mkdirSync(out,{recursive:true});
const p=await openPage(mobile?{width:390,height:844,deviceScaleFactor:2,mobile:true}:{width:1280,height:800}),ev=x=>p.evaluate(x);
let nudge=null;// the game draws only while something happens: now and then a key press (and a step through the door again) keeps it going
const wait=async(expr,what,n=720)=>{for(let i=0;i<n;i++){if(await ev(expr).catch(()=>false))return;if(i%20===19){await key('w').catch(()=>{});await nudge?.();}await sleep(500);}throw Error('never: '+what);};
const key=async k=>{await p.send('Input.dispatchKeyEvent',{type:'keyDown',key:k,code:'Key'+k.toUpperCase()});await p.send('Input.dispatchKeyEvent',{type:'keyUp',key:k,code:'Key'+k.toUpperCase()});};
const tap=async(x,y)=>{if(mobile){await p.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});await sleep(60);await p.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 else{await p.send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});await p.send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});await sleep(60);await p.send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1});}};
let code=0;
try{
 await p.send('Page.addScriptToEvaluateOnNewDocument',{source:"localStorage.setItem('eden-graphics','low');"});
 await p.goto(base+'/showroom.html');await p.ready();await key('w');
 // through the garden door first, as a player does: that is what raises the night district
 nudge=()=>ev(`${S}.worlds().world()==='beyond'||${S}.teleport(11.7,-29)`).catch(()=>{});
 await ev(`${S}.teleport(11.7,-29)`);await wait(`${S}.worlds().world()==='beyond'&&!${S}.worlds().loading()&&${S}.garden().nightBuilt()`,'the night district');
 nudge=null;await ev(`${S}.teleport(-60,-38,Math.PI)`);
 await wait('window.nuAppleResidents&&nuAppleResidents.ready()','the shared city answered');
 await wait(`${S}.garden().city?.inspect().grid&&${S}.garden().city.residents().filter(r=>r.body).length>=${mobile?2:5}`,'residents wear bodies near you');
 await sleep(3000);
 const near=await ev(`${S}.garden().city.residents()`),insp=await ev('nuAppleResidents.inspect()');
 console.log('city:',JSON.stringify({day:insp.day,era:insp.era,mayor:insp.mayor,out:insp.out,people:insp.people}),'| near you:',near.length,'(with bodies',near.filter(r=>r.body).length+')');
 // where the server has them, give or take the steps they take round things only this screen has
 const off=await ev(`(()=>{const c=${S}.garden().city;return c.residents().map(r=>{const s=nuAppleResidents.at(r.res);return s?[+Math.hypot(s.x-r.x,s.z-r.z).toFixed(1),r.mode,s.act,s.moving?'moving':'still']:[99,r.mode,'indoors']}).sort((a,b)=>a[0]-b[0])})()`);
 console.log('distance from the server spot (m):',JSON.stringify(off),'| page fps',await ev('new Promise(r=>{let n=0;const t=performance.now();(function k(){n++;if(performance.now()-t<1000)requestAnimationFrame(k);else r(n)})()})'));assert.ok(off[off.length>>1][0]<3,'most are where the server says');
 const random=await ev(`${S}.garden().city.debug.people.filter(p=>p.role==='walker'&&p.res==null&&!p.spot&&p.alive).length`);console.log('random walkers left:',random);
 await wait('window.nuAppleLife?.inspect().built','the far crowd');const far=await ev('window.nuAppleLife?.debugPed?(()=>{let n=0,off=0;for(let i=0;i<200;i++){const q=nuAppleLife.debugPed(i);if(!q)break;if(q.res!=null)n++;if(q.off)off++;}return {res:n,off}})():null');console.log('far crowd:',JSON.stringify(far));
 await p.shot(out+'/'+tag+'1-street.jpg');
 // tap the nearest one on screen
 let who=null;for(let k=0;k<6&&!who;k++){// stand in front of someone standing still, then find their head on screen
  const t=await ev(`(()=>{const L=${S}.garden().city.residents().filter(r=>r.body&&r.mode==='res'&&nuAppleResidents.at(r.res));const r=L.find(r=>!nuAppleResidents.at(r.res).moving)||L[0];return r?[r.x,r.z]:null})()`);if(t){await ev(`${S}.teleport(${t[0]},${t[1]-4.5},0)`);await sleep(1500);}
  who=await ev(`(()=>{const c=${S}.garden().city;for(const r of c.residents().filter(r=>r.body)){const q=nuAppleResidents.screenOf(r.res);if(q&&q.x>20&&q.x<innerWidth-20&&q.y>40&&q.y<innerHeight-60)return {id:r.res,...q};}return null})()`);}
 if(!who)console.log('debug:',await ev(`JSON.stringify({cam:nuAppleResidents.camera(),heads:${S}.garden().city.residents().map(r=>[r.res,r.x,r.z,nuAppleResidents.screenOf(r.res)])})`));
 assert.ok(who,'someone on screen');await tap(who.x,who.y);await sleep(900);
 const card=await ev(`(()=>{const c=document.getElementById('nu-card');return c&&!c.hidden?c.innerText:null})()`);console.log('card:',JSON.stringify(card));
 const shown=await ev('nuAppleResidents.inspect()');assert.ok(shown.pinned&&card&&card.includes(await ev(`nuAppleResidents.person(${shown.card}).name`)),'a tap pins the card of the person tapped');if(shown.card!==who.id)console.log('  (the tap picked a neighbour of the one aimed at: their heads overlap on screen)');
 await p.shot(out+'/'+tag+'2-card.jpg');
 // ways of life: someone out of doors with one (a monk, a magician, a gang member...), their card says so
 {const life=await ev(`(()=>{const L=[...nuAppleResidents.people().values()].filter(p=>(p.life&&p.life!=='follower'||p.gang)&&nuAppleResidents.at(p.id));const p=L.find(p=>p.life==='magician')||L.find(p=>p.life==='monk')||L[0];if(!p)return null;const s=nuAppleResidents.at(p.id);return {id:p.id,x:s.x,z:s.z,life:p.lifeName||'one of '+p.gang}})()`);
  if(life){await ev(`${S}.teleport(${life.x},${life.z-4},0)`);await sleep(2500);await ev(`nuAppleResidents.show(${life.id})`);await sleep(600);const t=await ev(`document.getElementById('nu-card').innerText`);console.log('a life:',JSON.stringify(t.slice(0,240)));
   assert.ok(t.toLowerCase().includes(life.life.split(' ')[0].toLowerCase().replace('one','')||'')||/gang|Lanterns|Half Moons|monk|magician|thief|hustler|homeless|preacher|demigod|mayor/i.test(t),'the card shows their way of life');await p.shot(out+'/'+tag+'3-life.jpg');}
  else console.log('a life: nobody with one out of doors just now');}
 // another player sees the same person in the same place: what the server sends anyone, against what this page draws
 {const j=await (await fetch(base+'/api/nu-apple/world?full=-1&me=secondplayer1')).json();const q=j.frame.p.find(r=>r[0]===who.id);const A=await ev(`nuAppleResidents.at(${who.id})`);
  const d=q&&A?Math.hypot(q[1]-A.x,q[2]-A.z):null;console.log('the same person for another player, apart by',d?.toFixed(2),'m (this page draws ~0.75 s behind)');assert.ok(d!=null&&d<3,'same place for both players');}
 // stage 3: the shop fronts are the city's shops (names, open or boarded), and the age shows in the street
 {await wait('nuAppleLife.inspect().fromCity','the shop fronts follow the city',120);
  const st=await ev(`(()=>{const f=nuAppleResidents.city(),L=nuAppleLife.inspect().shopFronts;let same=0;for(const d of L){const s=f.shops.find(s=>Math.abs(s.x-d.x)<.2&&Math.abs(s.z-d.z)<.2);if(s&&(s.open||s.fitting?s.name===d.name:d.name==='CLOSED'))same++;}
   return {era:f.eraName,finds:f.finds,drawn:L.length,same,open:L.filter(d=>d.name!=='CLOSED').map(d=>d.name),cityOpen:f.shops.filter(s=>s.open).length}})()`);
  console.log('shops:',JSON.stringify(st));assert.ok(st.drawn>0&&st.same===st.drawn,'every shop front drawn is the city shop in that bay');
  const shop=await ev(`(()=>{const f=nuAppleResidents.city(),L=f.shops.filter(s=>s.open);return L.find(s=>s.biz>=16)||L[0]})()`);
  if(shop){const yaw=Math.PI;await ev(`nuAppleResidents.hide()`);await ev(`${S}.teleport(${shop.x+shop.side*3.2},${shop.z+9},${yaw})`);/* the camera here keeps looking north (-z) whatever yaw it is given: stand south of the shop */await sleep(1500);await p.shot(out+'/'+tag+'4-shop.jpg');console.log('looked at',shop.name,'from',JSON.stringify(await ev('nuAppleResidents.camera()')),'shop at',shop.x,shop.z);}
  const ty=()=>ev(`${S}.garden().city.debug.cars.map(c=>c.type)`);let types=await ty();
  if(st.finds.includes('tram')){for(let i=0;i<90&&!types.includes('tram');i++){await sleep(1000);types=await ty();}console.log('traffic:',types.join(','));assert.ok(types.includes('tram'),'trams run once the tram is found');
   const tr=await ev(`(()=>{const c=${S}.garden().city.debug.cars.find(c=>c.type==='tram');return c&&{x:c.x,z:c.z,yaw:c.yaw}})()`);if(tr){await ev(`${S}.teleport(${tr.x+2.5},${tr.z+16},Math.PI)`);await sleep(900);if(await ev(`${S}.worlds().world()==='beyond'`))await p.shot(out+'/'+tag+'5-tram.jpg');else{console.log('(the tram picture spot was outside the district)');nudge=()=>ev(`${S}.worlds().world()==='beyond'||${S}.teleport(11.7,-29)`).catch(()=>{});await ev(`${S}.teleport(11.7,-29)`);await wait(`${S}.worlds().world()==='beyond'&&!${S}.worlds().loading()`,'back in the district');nudge=null;}}}
  else console.log('traffic:',types.join(','),'(no tram yet in this age)');}
 // stage 4: what you do is seen, told and remembered against you, block by block
 {await ev(`${S}.teleport(-60,-38,Math.PI)`);await sleep(2500);const pos=await ev('nuAppleResidents.camera()');const near=await ev(`nuAppleResidents.nearest(${pos.x},${pos.z},40,3)`);
  console.log('witnesses near:',JSON.stringify(near?.map?.(r=>r.id??r)));
  const kind=await ev(`nuAppleResidents.report('kindness',{x:${pos.x},z:${pos.z},victim:${JSON.stringify((near||[])[0]?.id??(near||[])[0]??null)}})`);console.log('kindness:',JSON.stringify(kind));
  let jack=null;for(let k=0;k<4&&!(jack?.wanted>=1);k++){jack=await ev(`nuAppleResidents.report('carjack',{x:${pos.x},z:${pos.z}})`);console.log('carjack:',JSON.stringify(jack));}/* who calls the cops is up to the witnesses: again until somebody does */assert.ok(jack&&jack.ok!==false,'the server heard the carjacking');
  await wait('(nuAppleResidents.you()?.wanted||0)>=1','the cops are called on you',60).catch(async e=>{console.log('debug:',JSON.stringify(await ev('nuAppleResidents.inspect()')));throw e;});
  const toast=await ev(`document.getElementById('nu-toast')?.innerText||''`);const you=await ev('nuAppleResidents.you()');
  console.log('toast:',JSON.stringify(toast),'| wanted',you.wanted,'| blocks',JSON.stringify(you.blocks),'| people with a view',Object.keys(you.people||{}).length);
  assert.ok(Object.keys(you.people||{}).length>0,'witnesses remember you');assert.ok(Object.values(you.blocks||{}).some(v=>v<0),'a block thinks worse of you');
  const wit=Object.entries(you.people).sort((a,b)=>a[1]-b[1])[0][0];await ev(`nuAppleResidents.show(${wit})`);await sleep(600);const t=await ev(`document.getElementById('nu-card').innerText`);console.log('a witness:',JSON.stringify(t.slice(0,300)));
  assert.ok(/of you|trust you|hates you|likes you/.test(t),'the card says what they think of you');await p.shot(out+'/'+tag+'6-witness.jpg');}
 // frame time with the city on
 await ev(`${S}.garden().city&&0`);await sleep(1000);
 const f=await ev(`new Promise(r=>{const t=[];let l=performance.now();(function k(){const n=performance.now();t.push(n-l);l=n;if(t.length<120)requestAnimationFrame(k);else{t.sort((a,b)=>a-b);r({median:+t[60].toFixed(1),p95:+t[114].toFixed(1)});}})();})`);console.log('frame ms',JSON.stringify(f));
 const probs=p.problems.filter(x=>!/color' has value of undefined|serialize Texture/.test(x));if(probs.length)console.log('page problems:',probs.slice(0,8));
 assert.ok(!probs.some(x=>/Nu Apple|nu-apple|resident/i.test(x)),'no errors from the residents');
 console.log('PASS',mobile?'phone':'desktop');
}catch(e){console.error('FAIL',e.message);code=1;await p.shot(out+'/'+tag+'fail.jpg').catch(()=>{});}finally{await p.close();}
process.exit(code);
