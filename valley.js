'use strict';
// Thy Valley (valley.html): the loop that joins the parts. valley-sim.js decides everything that happens; valley-view.js,
// valley-build.js, valley-people.js and valley-fx.js draw it; valley-ui.js is the screen; valley-lessons.js the lessons.
// Here: the camera, the hand and the powers on mouse, touch and keys, time, and the save in this browser.
(async function(){
 const T=window.THREE,L=window.ValleyLand,Sim=window.ValleySim,$=s=>document.querySelector(s),query=new URLSearchParams(location.search);
 const KEY='breakthyrule-valley-v1',PREFS='breakthyrule-valley-prefs',mobile=matchMedia('(pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<560;
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),store={get(k){try{return JSON.parse(localStorage.getItem(k));}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);return true;}catch{return false;}},drop(k){try{localStorage.removeItem(k);}catch{}}};
 const prefs={sound:true,quality:1,...store.get(PREFS)},canvas=$('#valley');

 const FILM=query.get('film')!=='0'&&!!window.createBtrFilm;
 let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:!FILM&&(!mobile||devicePixelRatio<2),powerPreference:'high-performance'});}catch{$('#veil').dataset.state='failed';$('#veil-note').textContent='This valley needs WebGL 2, which this browser does not offer.';return;}
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.info.autoReset=true;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.3,620);
 const maxRatio=Math.min(devicePixelRatio||1,mobile?1.6:1.75);let ratio=query.has('ratio')?+query.get('ratio'):maxRatio;
 // The film chain (btr-film.js): HDR, ambient occlusion, bloom, a miniature's shallow focus, grade. ?film=0 draws plainly.
 const film=FILM?window.createBtrFilm(T,renderer,{mobile}):null;
 let view=null,sized='';function resize(){const w=innerWidth,h=innerHeight;if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);if(view)view.ratioScale=ratio;if(sized!==w+'x'+h){sized=w+'x'+h;renderer.setSize(w,h,false);}camera.aspect=w/h;camera.fov=w<h?52:42;camera.updateProjectionMatrix();}
 addEventListener('resize',resize);resize();

 const saved=query.has('new')?null:store.get(KEY);
 // the books on the shelf; without them the valley simply has none to read
 let shelf=[];if(!query.has('nobooks'))try{const r=await fetch('/assets/valley/books/index.json',{cache:'no-cache',signal:AbortSignal.timeout(6000)});if(r.ok)shelf=(await r.json()).books||[];}catch{}
 let sim=Sim.create({seed:(query.get('seed')|0)||Math.floor(Math.random()*1e6)+1,saved});sim.books(shelf);
 // The village lives on while the page is shut: one of its days for every hour away, a week at the most. That time is
 // lived in a worker, in half-second steps (sim.tick(dt, true)), while the page builds the valley as it was left; the
 // way back opens when it is done and the valley on screen becomes the one they made meanwhile.
 const AWAY=KEY+'-at',HOUR=3600000,MOST=7;let away=null,catching=null,firstIn=false;
 // lives `days` of a saved valley; written to run here or, as text, in a worker
 async function liveOn(Sim,text,shelf,days,tell,rest){const sim=Sim.create({saved:JSON.parse(text)}),S=sim.state,tally={};sim.books(shelf);
  const many=()=>({people:sim.mine().length,houses:S.buildings.filter(b=>b.done).length,fields:S.farms.filter(f=>f.done).length,read:S.books.filter(q=>q.done).length,pages:S.books.reduce((s,q)=>s+q.at,0),lore:Object.values(S.lore).reduce((s,l)=>s+Object.keys(l).length,0),dead:S.totals.dead,arrived:S.totals.arrived});
  const before=many(),from=sim.day(),began=performance.now(),end=S.t+days*Sim.DAY;let slice=began;sim.keep(true);
  while(S.t<end-1e-6&&!S.over&&performance.now()-began<20000){sim.tick(Math.min(.5,end-S.t),true);for(const e of sim.events.splice(0))tally[e.type]=(tally[e.type]||0)+1;
   if(performance.now()-slice>(rest?24:120)){tell(sim.day(),1-(end-S.t)/(days*Sim.DAY));if(rest)await rest();slice=performance.now();}}
  sim.keep(false);sim.events.length=0;return {save:sim.save(),from,before,after:many(),tally,ms:Math.round(performance.now()-began)};}
 if(saved&&!sim.state.over){const gone=(Date.now()-(+store.get(AWAY)||Date.now()))/HOUR,days=Math.min(MOST,query.has('away')?+query.get('away')||0:gone);
  if(days>=.5){const text=localStorage.getItem(KEY),note=$('#veil-note'),bar=document.createElement('div');bar.id='veil-bar';bar.innerHTML='<i></i>';note.after(bar);
   const tell=(d,k)=>{note.textContent=`Your people went on without you. It is day ${d}.`;bar.firstChild.style.width=(Math.min(1,k)*100).toFixed(1)+'%';};tell(sim.day(),0);
   const here=()=>liveOn(Sim,text,shelf,days,tell,()=>new Promise(r=>setTimeout(r,0)));
   const there=()=>new Promise((res,rej)=>{const urls=['npc-brain','valley-land','valley-folk','valley-walls','valley-renown','valley-raid','valley-learning','valley-society','valley-works','valley-sim'].map(n=>document.querySelector(`script[src*="/${n}.js"]`)?.src);if(urls.some(u=>!u)||typeof Worker==='undefined')return rej(Error('no worker'));
    const url=URL.createObjectURL(new Blob([`'use strict';${liveOn};onmessage=async({data:d})=>{importScripts(...d.urls);postMessage({done:await liveOn(self.ValleySim,d.text,d.shelf,d.days,(day,k)=>postMessage({day,k}))});};`],{type:'text/javascript'})),w=new Worker(url);
    w.onmessage=({data:d})=>{if(d.done){w.terminate();URL.revokeObjectURL(url);res(d.done);}else tell(d.day,d.k);};w.onerror=e=>{e.preventDefault?.();w.terminate();URL.revokeObjectURL(url);rej(e);};w.postMessage({urls,text,shelf,days});});
   catching=there().catch(()=>here()).then(r=>{sim=Sim.create({saved:JSON.parse(r.save)});sim.books(shelf);const S=sim.state;away={days:sim.day()-r.from,before:r.before,after:r.after,tally:r.tally,lines:S.chronicle.filter(c=>c.d>=r.from),ms:r.ms};
    store.set(KEY,r.save);store.set(AWAY,String(Date.now()));bar.remove();catching=null;if(firstIn)ui?.ready(!!saved);}).catch(e=>{console.warn('The valley could not catch up:',e);bar.remove();catching=null;});}}
 view=window.createValleyView(T,{scene,renderer,camera,mobile});view.ratioScale=ratio;const build=window.createValleyBuildings(T,scene,{mobile}),people=window.createValleyPeople(T,scene,{mobile,height:(x,z)=>window.ValleyWalls.onDeck(x,z)&&sim.open[L.index(x,z)]?window.ValleyWalls.deck(x):L.height(x,z)});
 const fx=window.createValleyFx(T,{scene,camera,view,mobile,height:L.height}),sound=window.createValleySound();sound.on(prefs.sound);

 // ------------------------------------------------------------------ the camera: a point on the ground, a distance and a turn
 const home={x:0,z:7,yaw:.35,lift:0,dist:mobile?34:30},cam={...home},want={...home},focus=new T.Vector3(),ray=new T.Raycaster(),ndc=new T.Vector2(),V=new T.Vector3(),V2=new T.Vector3();
 const pitchOf=c=>clamp(.4+.62*clamp((c.dist-8)/70,0,1)**.62+c.lift,.16,1.42);
 let shakeLeft=0,flying=0;
 function aim(dt){want.dist=clamp(want.dist,6.5,112);const r=Math.hypot(want.x,want.z);if(r>66){want.x*=66/r;want.z*=66/r;}want.lift=clamp(want.lift,-.5,.6);
  const k=1-Math.exp(-dt*(flying>0?3.2:11));flying=Math.max(0,flying-dt);for(const p of ['x','z','yaw','lift','dist'])cam[p]+=(want[p]-cam[p])*k;
  const h=Math.max(0,L.height(cam.x,cam.z)),p=pitchOf(cam);focus.y+=(h+1-focus.y)*Math.min(1,dt*6);focus.x=cam.x;focus.z=cam.z;
  const c=Math.cos(p)*cam.dist;camera.position.set(cam.x+Math.sin(cam.yaw)*c,focus.y+Math.sin(p)*cam.dist,cam.z+Math.cos(cam.yaw)*c);const floor=Math.max(0,L.height(camera.position.x,camera.position.z))+1.6;if(camera.position.y<floor)camera.position.y=floor;
  camera.lookAt(focus);if(shakeLeft>0){shakeLeft-=dt;const a=Math.min(1,shakeLeft)*.24*Math.min(1,cam.dist/30);camera.position.x+=(Math.random()-.5)*a;camera.position.y+=(Math.random()-.5)*a;camera.rotation.z+=(Math.random()-.5)*a*.03;}
  camera.updateMatrixWorld();}
 function fly(x,z,dist){want.x=x;want.z=z;if(dist)want.dist=dist;flying=2.2;}
 // where a screen point meets the land
 function groundAt(px,py,out=new T.Vector3()){ndc.set(px/innerWidth*2-1,1-py/innerHeight*2);ray.setFromCamera(ndc,camera);const o=ray.ray.origin,d=ray.ray.direction;let t=0,last=0;for(let i=0;i<220;i++){const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t,h=Math.max(-.05,L.height(x,z));if(y<=h){let a=last,b=t;for(let k=0;k<9;k++){const m=(a+b)/2;if(o.y+d.y*m<=Math.max(-.05,L.height(o.x+d.x*m,o.z+d.z*m)))b=m;else a=m;}return out.set(o.x+d.x*b,Math.max(0,o.y+d.y*b),o.z+d.z*b);}last=t;t+=Math.max(.35,(y-h)*.45);if(t>420)break;}return null;}

 // ------------------------------------------------------------------ the hand and the powers
 const input={power:'hand',x:innerWidth/2,y:innerHeight/2,over:false,point:new T.Vector3(),has:false,hold:false,hover:null,carry:null,vel:new T.Vector2(),touch:false,grabY:0,keys:new Set()};
 // a raid being fought or watched in another village: {sim, tick(dt), can(id), cast(id,x,z), leave()}; your own waits
 let guest=null,own=null;
 let ui=null,speed=1,paused=false,started=false,lastRefusal=0;
 const refuse=why=>{const n=performance.now();if(n-lastRefusal<900)return;lastRefusal=n;sound.play('refuse');ui.refuse(why);};
 function choose(id){const why=id==='hand'?null:guest?guest.can(id):sim.can(id);if(why==='locked'){refuse('locked');return false;}if(input.carry)letGo();input.power=id;input.hold=false;ui.power(id);sound.play('choose');return true;}
 function strike(){const id=input.power;if(!input.has)return;const r=guest?guest.cast(id,input.point.x,input.point.z):sim.cast(id,input.point.x,input.point.z);if(!r.ok)return refuse(r.why);fx.gesture(id);ui.used(id);}
 function lift(id){if(guest||!sim.grab(id))return false;input.carry=id;input.vel.set(0,0);sound.play('grab');return true;}
 function letGo(){if(!input.carry)return;const still=performance.now()-input.moved>90,m=still?0:1;sim.drop(clamp(input.vel.x*m,-16,16),clamp(input.vel.y*m,-16,16));input.carry=null;}

 let pointing=null;
 const touches=new Map();let drag=null,pinch=null;
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointerdown',e=>{if(!started||sim.state.over)return;sound.wake();canvas.setPointerCapture?.(e.pointerId);input.touch=e.pointerType==='touch';input.x=e.clientX;input.y=e.clientY;input.over=true;point();ui.closePanels();ui.fold();if(pointing&&e.button===0){const f=pointing;if(input.has&&f(input.point.x,input.point.z)!==false)pointing=null;drag=null;return;}
  if(input.touch){touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(touches.size===2){// a second finger always means the camera
    if(input.carry)letGo();input.hold=false;clearTimeout(drag?.timer);drag=null;const [a,b]=[...touches.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),a:Math.atan2(b.y-a.y,b.x-a.x),x:(a.x+b.x)/2,y:(a.y+b.y)/2};return;}if(touches.size>2)return;}
  const button=e.button;if(button===2||button===1||e.altKey){drag={mode:'turn',x:e.clientX,y:e.clientY};return;}
  if(input.power==='hand'){const id=people.pick(ray.ray,input.touch?1.1:.6);if(id&&(sim.byId(id)||sim.raider(id))){{drag={mode:'maybe',mouse:!input.touch,id,x:e.clientX,y:e.clientY,at:performance.now(),timer:setTimeout(()=>{if(drag?.mode==='maybe'&&lift(drag.id))drag={mode:'carry'};},190)};}return;}drag={mode:'pan',x:e.clientX,y:e.clientY,tap:true};return;}
  const p=Sim.POWERS[input.power];if(p.pour){drag={mode:'pour',timer:setTimeout(()=>{if(drag?.mode==='pour')input.hold=true;},input.touch?130:0)};}else if(input.touch)drag={mode:'aim'};else{strike();drag={mode:'none'};}});
 canvas.addEventListener('pointermove',e=>{const px=input.x,py=input.y;
  if(touches.has(e.pointerId)){touches.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch&&touches.size>=2){const [a,b]=[...touches.values()],d=Math.hypot(a.x-b.x,a.y-b.y),an=Math.atan2(b.y-a.y,b.x-a.x),x=(a.x+b.x)/2,y=(a.y+b.y)/2;want.dist*=clamp(pinch.d/Math.max(30,d),.8,1.25);let turn=an-pinch.a;if(turn>Math.PI)turn-=6.2832;if(turn<-Math.PI)turn+=6.2832;want.yaw+=turn;slide(x-pinch.x,(y-pinch.y));pinch={d,a:an,x,y};return;}}
  input.x=e.clientX;input.y=e.clientY;input.over=true;input.touch=e.pointerType==='touch';if(!drag)return;const dx=e.clientX-px,dy=e.clientY-py;
  if(drag.tap&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>(input.touch?10:5))drag.tap=false;
  if(drag.mode==='maybe'&&drag.mouse&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5){clearTimeout(drag.timer);if(lift(drag.id))drag={mode:'carry'};return;}
  if(drag.mode==='maybe'&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>14){clearTimeout(drag.timer);drag={mode:'pan',x:e.clientX,y:e.clientY};}
  if(drag.mode==='pan')slide(dx,dy);if(drag.mode==='turn'){want.yaw-=dx*.0055;want.lift+=dy*.004;}});
 function slide(dx,dy){const k=2*Math.tan(camera.fov*Math.PI/360)*cam.dist/innerHeight,s=Math.sin(want.yaw),c=Math.cos(want.yaw),up=dy*k/Math.max(.45,Math.sin(pitchOf(cam))),ri=dx*k;want.x-=c*ri+s*up;want.z-=-s*ri+c*up;flying=0;}
 const up=e=>{touches.delete(e.pointerId);if(pinch){if(touches.size<2){pinch=null;drag={mode:'none'};}if(!touches.size)drag=null;return;}if(!drag)return;clearTimeout(drag.timer);
  if(drag.mode==='carry')letGo();else if(drag.mode==='maybe'){if(e.type!=='pointercancel'){point();if(!(input.has&&guest?.tap?.(input.point.x,input.point.z)))ui.inspect(drag.id);}}else if(drag.mode==='pan'&&drag.tap&&e.type!=='pointercancel'){point();if(input.has&&!guest?.tap?.(input.point.x,input.point.z))ui.inspectAt(input.point.x,input.point.z);}else if(drag.mode==='pour'){if(!input.hold&&e.type!=='pointercancel'){point();strike();}input.hold=false;}else if(drag.mode==='aim'&&e.type!=='pointercancel'){point();strike();}
  drag=null;if(input.touch)input.over=false;};
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('pointerleave',()=>{if(!drag)input.over=false;});
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(!started)return;if(e.ctrlKey||Math.abs(e.deltaY)>=Math.abs(e.deltaX))want.dist*=Math.exp(clamp(e.deltaY*(e.deltaMode===1?18:1),-240,240)*(e.ctrlKey?.008:.0013));else want.yaw+=e.deltaX*.003;},{passive:false});
 const ORDER=Object.keys(Sim.POWERS);
 addEventListener('keydown',e=>{if(e.target.closest?.('input,textarea')||e.metaKey||e.ctrlKey)return;const k=e.key.toLowerCase();if(k==='escape'){pointing=null;if(!ui.closePanels?.(true)&&started)choose('hand');return;}if(!started)return;
  if(/^[1-9]$/.test(k)){choose(ORDER[+k-1]);return;}if(k===' '&&!e.target.closest?.('button')){e.preventDefault();setPaused(!paused);return;}if(k==='f'){setSpeed(speed===1?2:speed===2?4:1);return;}if(k==='h'){fly(home.x,home.z,home.dist);return;}if(k==='m'){toggleSound();return;}
  if(/^(w|a|s|d|q|e|r|z|x|arrowup|arrowdown|arrowleft|arrowright|\+|-|=)$/.test(k)){input.keys.add(k);if(k.startsWith('arrow'))e.preventDefault();}});
 addEventListener('keyup',e=>input.keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>{input.keys.clear();input.hold=false;if(input.carry)letGo();drag=null;touches.clear();pinch=null;});
 function keys(dt){const K=input.keys;if(!K.size)return;const v=cam.dist*.95*dt,s=Math.sin(cam.yaw),c=Math.cos(cam.yaw);let r=0,u=0;if(K.has('a')||K.has('arrowleft'))r--;if(K.has('d')||K.has('arrowright'))r++;if(K.has('w')||K.has('arrowup'))u++;if(K.has('s')||K.has('arrowdown'))u--;want.x+=(c*r-s*u)*v;want.z+=(-s*r-c*u)*v;if(K.has('q'))want.yaw-=dt*1.5;if(K.has('e'))want.yaw+=dt*1.5;if(K.has('+')||K.has('=')||K.has('z'))want.dist*=1-dt*1.2;if(K.has('-')||K.has('x'))want.dist*=1+dt*1.2;}
 const lastPoint=new T.Vector3();
 function point(){input.has=!!groundAt(input.x,input.y,input.point);}
 function hand(dt){
  point();const p=Sim.POWERS[input.power],busy=drag&&(drag.mode==='turn'||drag.mode==='pan')||pinch;
  if(input.has){const vx=(input.point.x-lastPoint.x)/Math.max(.004,dt),vz=(input.point.z-lastPoint.z)/Math.max(.004,dt),k=Math.min(1,dt*12);if(Math.hypot(vx,vz)>.6)input.moved=performance.now();input.vel.x+=(vx-input.vel.x)*k;input.vel.y+=(vz-input.vel.y)*k;lastPoint.copy(input.point);}
  if(input.carry){const f=sim.held();if(!f)input.carry=null;else if(input.has){const y=Math.max(0,L.height(input.point.x,input.point.z))+1.6;input.grabY+=(y-input.grabY)*Math.min(1,dt*8);if(input.grabY<.1)input.grabY=y;sim.carry(input.point.x,input.grabY,input.point.z);}}else input.grabY=0;
  input.hover=input.power==='hand'&&!input.carry&&!busy&&input.over?people.pick(ray.ray,input.touch?1.1:.6):null;
  if(input.hold&&p.pour&&input.has&&!paused){const r=sim.pour(input.power,input.point.x,input.point.z,dt*speed);if(!r.ok){input.hold=false;refuse(r.why);}else ui.used(input.power);}
  const show=input.has&&(input.over||input.touch&&drag)&&started&&!sim.state.over&&!guest?.world,reach=p.r||(input.hover?.9:.6);view.cursor.set(input.point.x,input.point.z,view.cursor.z+(reach-view.cursor.z)*Math.min(1,dt*14),show&&(p.r||input.hover)?1:show?.25:0);view.cursorColour.set(fx.COLOUR[input.power]||'#ffe9b0');canvas.style.cursor=show&&!input.touch?'none':'default';
  fx.hand(dt,{show:show&&!busy||!!input.carry,point:input.point,power:input.power,hover:input.hover,carry:input.carry?sim.held():null,hold:input.hold,dist:cam.dist,yaw:cam.yaw});
 }

 // ------------------------------------------------------------------ time, sound, save
 function setSpeed(n){speed=n;paused=false;ui.clock(speed,paused);}function setPaused(p){paused=p;ui.clock(speed,paused);}function toggleSound(v=!prefs.sound){prefs.sound=v;sound.on(v);store.set(PREFS,JSON.stringify(prefs));ui.sound(v);}
 let hiddenAt=0,saveAt=8,resetting=false;function save(){if(resetting||catching||sim.state.over||!started&&!saved)return false;store.set(AWAY,String(Date.now()));return store.set(KEY,(own||sim).save());}
 function visit(g){if(input.carry)letGo();if(!own)own=sim;sim=g.sim;guest=g;input.hold=false;input.power='hand';ui.power('hand');document.body.classList.add('visiting');setSpeed(1);sim.events.length=0;}
 function leave(){if(!own)return;sim=own;own=guest=null;input.power='hand';ui.power('hand');document.body.classList.remove('visiting','replaying');sim.events.length=0;fly(home.x,home.z,home.dist);}
 addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden){save();hiddenAt=Date.now();}else if(hiddenAt&&(started||saved)&&!guest&&!sim.state.over&&Date.now()-hiddenAt>HOUR/2){resetting=true;location.replace(location.pathname);}});// a tab left open in the background counts as away too
 function reset(){resetting=true;store.drop(KEY);store.drop(AWAY);location.href=location.pathname;}
 const game={get away(){return away;},visit,leave,get guest(){return guest;},get own(){return own||sim;},get dragging(){return !!drag||!!pinch||input.keys.size>0;},get sim(){return sim;},get speed(){return speed;},get paused(){return paused;},prefs,input,choose,fly,setSpeed,setPaused,toggleSound,save,reset,keep:()=>store.set(PREFS,JSON.stringify(prefs)),pointAt(text,f){pointing=f;ui.toast(text,'big');},people,camera,cam,want,view,build,fx,sound,renderer,scene,mobile,groundAt,
  project(v){V2.copy(v).project(camera);return V2.z<1?{x:(V2.x+1)/2*innerWidth,y:(1-V2.y)/2*innerHeight}:null;},begin(){started=true;sound.wake();sound.play('begin');},shake(n){shakeLeft=Math.max(shakeLeft,n);}};
 window.Valley=game;game.minds=window.createValleyMinds(game);game.battle=window.createValleyBattle(T,game,{height:L.height,store});game.war=window.createValleyWar?.(T,game,{height:L.height});game.neighbours=window.createValleyNeighbours(game,{store});game.world=window.createValleyWorld?.(game,{store,shelf});ui=window.createValleyUi(game);game.ui=ui;

 // ------------------------------------------------------------------ the loop
 // The ladder, dearest first: ambient occlusion, then pixels in steps, shadow detail, the focus blur and bloom depth.
 const LADDER=[[1,1,1,1],[1,0,1,1],[.85,0,1,1],[.72,0,1,1],[.72,0,.5,1],[.6,0,.5,0],[.5,0,.5,0]],shadowFull=view.sun.shadow.mapSize.x;
 const pace=query.has('ratio')||!window.createBtrPace?null:window.createBtrPace({levels:LADDER.length,remember:mobile?'btr-pace-valley':null,apply(i){const [r,ao,sh,dof]=LADDER[i];ratio=Math.max(mobile?.6:.5,maxRatio*r);resize();
   film?.set({ao:ao&&!mobile?1:0,dof:dof?.8:0,levels:dof?(mobile?4:5):3});const m=Math.max(512,shadowFull*sh);if(view.sun.shadow.mapSize.x!==m){view.sun.shadow.mapSize.setScalar(m);view.sun.shadow.map?.dispose();view.sun.shadow.map=null;}}});
 game.film=film;game.pace=pace;
 let last=performance.now(),t=0,clock=0;const frames=[];game.frames=frames;
 function frame(now){requestAnimationFrame(frame);const raw=Math.min(250,now-last);last=now;if(document.hidden)return;const dt=Math.min(.066,raw/1000);const began=performance.now();
  t+=dt;keys(dt);aim(dt);hand(dt);
  if(started&&!paused&&!ui.holds?.()){let left=dt*speed;if(guest){guest.tick(left);left=0;}while(left>0){const s=Math.min(.05,left);sim.tick(s);left-=s;}}
  sim.focus(cam.x,cam.z);clock+=paused?0:dt;
  for(const e of sim.events.splice(0)){if(e.type==='quake')game.shake(2.6);if(!guest)game.minds.event(e);fx.event(e,sim);game.war?.event(e,sim);game.battle.event(e);sound.event(e,cam);ui.event(e);}
  const h=sim.hour(),night=clamp(h<12?(7-h)/1.6:(h-18)/1.8,0,1),gloom=Math.max(sim.state.weather.kind==='grey'?.8:0,fx.gloom());
  view.update(sim,clock,dt,focus,cam.dist,{gloom});build.update(sim,clock,dt,night,cam.dist,people.headOf);people.update(sim,camera,clock,dt);fx.update(sim,clock,dt,night,cam);game.battle.update(dt,night);game.war?.update(dt,night);sound.update(sim,cam,night,dt);ui.update(dt);
  // Keep it at 60: the pace-keeper walks the ladder above (effects first, then pixels). Before the drawing, never after:
  // a new size clears the canvas, and the cleared one would be shown for a frame.
  if(pace&&started&&t>4)pace.frame(now);
  if(film){film.set({focus:Math.max(6,camera.position.distanceTo(focus)),glow:.5+night*.5});film.render(scene,camera);}else renderer.render(scene,camera);
  const cost=performance.now()-began;frames.push([raw,cost]);if(frames.length>600)frames.shift();
  if((saveAt-=dt)<0){saveAt=10;save();}
 }
 // the way in opens once the first people stand, and not before the valley has caught up with the time away
 people.first=()=>{firstIn=true;if(!catching)ui.ready(!!saved);};Promise.all([people.ready,catching]).then(()=>{game.allReady=true;ui.ready(!!saved);});requestAnimationFrame(frame);
 await view.ready;game.landReady=true;
})();
