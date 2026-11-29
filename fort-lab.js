'use strict';
// Fort lab: a test room for building and destruction. Not part of the game; it answers "does this feel and run well?"
// A stone curtain wall with a gate, a wooden hut and a three-storey stone tower, all made of fort-rules.js cells,
// walked with the game's own movement (player-movement.js + parkour.js, untouched).
//
//   ?auto=1      plays a short demolition by itself        ?phone=1|0   force the phone or desktop tier
//   ?shadows=0|1 live sun shadow (off on phones)           ?scene=empty start with bare ground
//   ?fresh=1     ignore the saved world                    ?seed=7
//   ?room=CODE   join a shared world (fort-net.js)         ?siege=1     start a siege at once (fort-siege.js)
//
// The mode is meant to sit inside a generated world later, so the ground is a function and outside colliders are
// passed in: set window.fortHost = {groundAt(x,z), colliders:()=>({walls,surfaces,rev})} before this script runs.
// Other files plug in through window.fortLabPlugins (functions called with the lab's context).
(function(){
const T=window.THREE,G=window,F=G.FortRules,Q=new URLSearchParams(location.search);
const phone=Q.has('phone')?Q.get('phone')==='1':(matchMedia('(pointer:coarse)').matches||innerWidth<=760);
const SHADOWS=Q.has('shadows')?Q.get('shadows')!=='0':!phone,AUTO=Q.get('auto')==='1',EMPTY=Q.get('scene')==='empty';
const hostWorld=G.fortHost||{},groundAt=hostWorld.groundAt||(()=>0),outside=hostWorld.colliders||(()=>({walls:[],surfaces:[],rev:0}));

/* ------------------------------------------------------------------ scene */
const host=document.getElementById('scene'),renderer=new T.WebGLRenderer({antialias:!phone,powerPreference:'high-performance'});
renderer.setPixelRatio(phone?1:Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);host.append(renderer.domElement);
const SKY=0xa9c4dc,scene=new T.Scene();scene.background=new T.Color(SKY);scene.fog=new T.Fog(SKY,60,230);
const camera=new T.PerspectiveCamera(70,innerWidth/innerHeight,.12,400);
scene.add(new T.HemisphereLight(0xdcebff,0x6b6a55,1.25));
const sun=new T.DirectionalLight(0xfff0d8,2.3),SUN=new T.Vector3(.5,.78,.38).normalize();scene.add(sun,sun.target);
if(SHADOWS){renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.05;
 Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:260});sun.shadow.camera.updateProjectionMatrix();}
const world=F.createWorld({seed:+(Q.get('seed')||7),groundAt:hostWorld.groundAt||null});
const render=G.createFortRenderer({T,scene,world,phone,shadows:SHADOWS}),fx=render.fx;
const debris=G.createFortDebris({T,scene,render,world,phone,shadows:SHADOWS,groundAt});
{const map=render.groundTexture();map.repeat.set(90,90);const land=new T.Mesh(new T.PlaneGeometry(600,600),new T.MeshLambertMaterial({map}));land.rotation.x=-Math.PI/2;land.position.y=groundAt(0,0);land.receiveShadow=SHADOWS;land.matrixAutoUpdate=false;land.updateMatrix();scene.add(land);}
const blastLight=new T.PointLight(0xffb060,0,26,1.6);scene.add(blastLight);

/* ------------------------------------------------------------- the world */
const actor={team:Q.get('team')||'red',id:'local'};
let clock=0,tick=0,saveDirty=false,shake=0;
// Everything that changes the building goes through send(): applied here when playing alone, or sent to the server
// by fort-net.js, which then calls handle() with what the server decided.
let authority=op=>handle(F.apply(world,op,actor));
const send=op=>authority(op);
const listeners=[];
function handle(event){
 if(!event||!event.ok)return event;
 const ids=[];for(const s of event.add)ids.push(s[0]);for(const s of event.set)ids.push(s[0]);for(const id of event.del)ids.push(id);
 render.changed(ids);debris.syncStatics(ids);debris.stage(event,clock);render.syncOutlines();saveDirty=true;
 if(event.t==='hit'||event.t==='strike'){const h=event.hit;if(h)fx.chips(h.point[0],h.point[1],h.point[2],h.normal[0],h.normal[1],h.normal[2],h.mat,h.broke?10:5);}
 if(event.t==='blast'){const c=event.origin,r=event.r||1;fx.flash(c[0],c[1],c[2],r);blastLight.position.set(c[0],c[1]+.4,c[2]);blastLight.intensity=260*r;
  const d=Math.hypot(c[0]-pos.x,c[1]-pos.y,c[2]-pos.z);shake=Math.max(shake,Math.min(1,r*5/(d+2)));}
 for(const fn of listeners)fn(event);
 return event;
}
function put(type,mat,x,y,z,rot=0){const e=F.apply(world,{t:'place',type,mat,x,y,z,rot,filled:true},actor);if(!e.ok)console.warn('demo piece refused',type,x,y,z,e.why);return e.id;}
const wallCells=keep=>{const out=[];for(let v=0;v<6;v++)for(let u=0;u<6;u++)if(!keep(u,v))out.push(u+6*v);return out;};
function buildDemo(){
 // Curtain wall with a gate, and stairs up to its walk.
 for(const x of [-18,-12,-6,6,12,18])put('wall','stone',x,0,-12);
 put('gate','stone',0,0,-12);put('stairs','stone',6,0,-11);
 // Three-storey stone tower with a doorway and battlements.
 const tx=24,tz=-12;
 for(let s=0;s<3;s++){const y=s*7,south=put('wall','stone',tx,y,tz+5);put('wall','stone',tx,y,tz);put('wall','stone',tx,y,tz,1);put('wall','stone',tx+5,y,tz,1);put('floor','stone',tx,y+6,tz);
  if(s===0)F.apply(world,{t:'carve',id:south,cells:[2,3].flatMap(u=>[0,1,2,3].map(v=>u+6*v))},actor);
  else F.apply(world,{t:'carve',id:south,cells:[2+6*2,2+6*3,3+6*2,3+6*3]},actor);}
 for(const [dx,dz,rot] of [[0,0,0],[0,5,0],[0,0,1],[5,0,1]]){const id=put('wall','stone',tx+dx,21,tz+dz,rot);F.apply(world,{t:'carve',id,cells:wallCells((u,v)=>v<2&&(u<=1||u>=4))},actor);}
 // Wooden hut with a thatched roof, a door and a window.
 const hx=-30,hz=-12;put('wall','wood',hx,0,hz);put('wall','wood',hx+6,0,hz);
 const door=put('wall','wood',hx,0,hz+5),win=put('wall','wood',hx+6,0,hz+5);put('wall','wood',hx,0,hz,1);put('wall','wood',hx+11,0,hz,1);
 F.apply(world,{t:'carve',id:door,cells:[2,3].flatMap(u=>[0,1,2,3].map(v=>u+6*v))},actor);F.apply(world,{t:'carve',id:win,cells:[2+6*2,3+6*2,2+6*3,3+6*3]},actor);
 put('roof','thatch',hx,6,hz,1);put('roof','thatch',hx+6,6,hz,1);
 // The banner the fort is held for, behind the curtain wall.
 put('banner','wood',2,0,-22);
 // A free-standing wall to shoot at, close to where you start.
 put('wall','stone',-9,0,2);put('wall','wood',6,0,2);
}
const SAVE_KEY='fort-lab-world-v1';
function loadSaved(){
 if(Q.get('fresh')==='1'||AUTO||Q.get('room'))return false;
 try{const text=localStorage.getItem(SAVE_KEY);if(!text)return false;const saved=F.deserialise(JSON.parse(text),{groundAt:hostWorld.groundAt||null});
  F.applyEvent(world,{add:saved.pieces.size?[...saved.pieces.values()].map(F.snapshot):[],set:[],del:[]});world.next=saved.next;world.events=saved.events;return world.pieces.size>0;}
 catch(error){console.warn('Saved fort could not be read; starting fresh.',error);return false;}
}
function save(){if(Q.get('room')||AUTO)return;try{localStorage.setItem(SAVE_KEY,JSON.stringify(F.serialise(world)));}catch(error){console.warn('Fort could not be saved.',error);}}
function emptyWorld(){const old=[...world.pieces.keys()];F.applyEvent(world,{del:old});world.next=1;debris.clear();return old;}
function resetWorld(demo=true){
 const old=emptyWorld();if(demo)buildDemo();render.rebuildAll();debris.syncStatics(old.concat([...world.pieces.keys()]));render.syncOutlines();saveDirty=true;
}
// Replace the whole world with a serialised one (a shared world's snapshot).
function loadWorld(data){
 const old=emptyWorld();F.applyEvent(world,{add:data.pieces,set:[],del:[]});world.next=data.next;world.events=data.events;world.seed=data.seed>>>0;
 render.rebuildAll();debris.syncStatics(old.concat([...world.pieces.keys()]));render.syncOutlines();
}
if(!loadSaved()&&!EMPTY)buildDemo();
render.rebuildAll();render.syncOutlines();

/* ----------------------------------------------------------------- player */
// The game's real movement, given this world's ground and boxes. Collision is rebuilt only when cells or rubble change.
let combined={walls:[],surfaces:[]},combinedKey='';
function colliders(){
 const rub=debris.colliders(),out=outside(),key=world.rev+':'+rub.rev+':'+(out.rev||0);
 if(key!==combinedKey){combinedKey=key;const c=F.worldColliders(world);combined={walls:c.walls.concat(out.walls||[]),surfaces:c.surfaces.concat(rub.surfaces,out.surfaces||[])};}
 return combined;
}
const profile=G.playerBodyProfile({height:176,shoulders:1});
const start=(Q.get('at')||'0,9').split(',').map(Number);
const pos=new T.Vector3(start[0],groundAt(start[0],start[1])+1.75,start[1]),aim=pos.clone().add(new T.Vector3(0,0,-5)),vel=new T.Vector3(),keys=new Set(),motion=G.createPlayerMotion();
let movement,yaw=Math.PI,pitch=0;const noop=()=>{},sway={bump:noop},footsteps={step:noop,land:noop,slide:noop};
const parkour=G.createParkour({T,walls:()=>colliders().walls,surfaces:()=>colliders().surfaces,ground:groundAt,revision:()=>'fort'+combinedKey,
 player:{pos,aim,vel,motion,keys,bodyDimensions:()=>profile,crouchHeld:()=>movement.crouchHeld,sway,footsteps,surface:()=>'stone',requestDraw:noop,onFall:noop}});
const shiftHeight=d=>{pos.y+=d;aim.y+=d;};
movement=G.createPlayerMovement({momentumEnabled:()=>true,T,targetPosition:pos,targetAim:aim,walkVelocity:vel,motion,keys,bodyDimensions:()=>profile,sway,footsteps,surfaceAt:()=>'stone',puff:noop,hitStop:noop,kick:noop,requestDraw:noop,
 obstacle:()=>false,groundHeight:p=>groundAt(p.x,p.z),
 prepareWalking(){const h=motion.inspect().height,floor=parkour.supportAt(pos.x,pos.z,pos.y-1.75-h+.45,profile.radius);shiftHeight(1.75+floor+h-pos.y);},
 shiftHeight,state:{ready:true},modalOpen:()=>false,fistsEngaged:()=>false,parkour:()=>parkour,pk:()=>parkour,parkourOn:()=>true,garden:{constrain:p=>p},expedition:{canMove:()=>true,constrain:noop},now:()=>tick*1000/60,playerBody:{downed:()=>false,anim:noop}});
const held=new Set(),input={primary:false,primaryEdge:false,altEdge:false,turnEdge:false};let edges=0;
const forward=()=>[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
const aimRay=()=>({o:[pos.x,pos.y,pos.z],d:forward()});
// Where a ray meets the ground (the ground is a function, so walk along the ray and close in on the crossing).
function groundRay(o,d,max=120){
 let t0=0;if(o[1]<groundAt(o[0],o[2]))return null;
 for(let t=.5;t<=max;t+=.5){if(o[1]+d[1]*t<groundAt(o[0]+d[0]*t,o[2]+d[2]*t)){let a=t0,b=t;for(let k=0;k<12;k++){const m=(a+b)/2;if(o[1]+d[1]*m<groundAt(o[0]+d[0]*m,o[2]+d[2]*m))b=m;else a=m;}
   return {t:b,point:[o[0]+d[0]*b,groundAt(o[0]+d[0]*b,o[2]+d[2]*b),o[2]+d[2]*b],normal:[0,1,0]};}t0=t;}
 return null;
}
// The first thing a ray meets: a standing cell (or, with mode 'full', an unfilled one) or the ground.
function aimHit(range=120,mode='present',ray=aimRay()){
 const s=F.raycast(world,ray.o,ray.d,range,mode),g=groundRay(ray.o,ray.d,range);
 if(s&&(!g||s.t<=g.t))return {...s,ground:false};return g?{...g,ground:true,id:0,cell:-1}:null;
}

/* ------------------------------------------------------------------ tools */
const tools=[],hud=document.getElementById('hud'),help=document.getElementById('help'),statusBox=document.getElementById('status'),toolBar=document.getElementById('tools'),optionBar=document.getElementById('options');
let active=0,statusUntil=0;
function status(text){statusBox.textContent=text;statusBox.classList.add('on');statusUntil=clock+1.6;}
function addTool(tool){tools.push(tool);renderBar();return tool;}
function selectTool(i){if(typeof i==='string')i=tools.findIndex(t=>t.id===i);if(i<0||i>=tools.length||i===active){renderBar();return;}tools[active]?.leave?.();active=i;tools[active].enter?.();renderBar();}
function renderBar(){
 toolBar.replaceChildren(...tools.map((t,i)=>{const b=document.createElement('button');b.innerHTML=`<small>${i<9?i+1:i===9?0:''}</small>${t.label}`;if(i===active)b.className='on';b.addEventListener('click',e=>{e.stopPropagation();selectTool(i);});return b;}));
 const options=tools[active]?.options?.()||[];
 optionBar.replaceChildren(...options.map(o=>{const b=document.createElement('button');b.textContent=o.label;if(o.on)b.className='on';b.addEventListener('click',e=>{e.stopPropagation();o.pick();renderBar();});return b;}));
 help.textContent=(tools[active]?.hint||'')+'\nClick to look · WASD move · Shift sprint · Space jump · C crouch\nE open/close gates · number keys or the bar pick a tool';
}
// Tracer for bullets: one line, shown for a moment.
const tracer=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(6),3)),new T.LineBasicMaterial({color:0xfff2c0,transparent:true,opacity:.8}));tracer.frustumCulled=false;tracer.visible=false;scene.add(tracer);let tracerUntil=0;
const counters={shots:0,hits:0,rockets:0,blasts:0};
const targets=[];   // other things a bullet can hit (siege attackers): fn(o,d,range) -> {t, point, hit(dmg)}
function shoot(o,d,dmg=34,range=200){
 counters.shots++;
 let struck=null;for(const fn of targets){const h=fn(o,d,range);if(h&&(!struck||h.t<struck.t))struck=h;}
 if(struck){const wall=F.raycast(world,o,d,struck.t);if(!wall){struck.hit(dmg);showTracer(o,d,struck.point);return null;}}
 const event=send({t:'hit',o,d,dmg,range,weapon:'rifle'});let end;
 if(event&&event.ok){counters.hits++;end=event.hit.point;}
 else if(event&&event.pending&&F.raycast(world,o,d,range))end=F.raycast(world,o,d,range).point;   // shared world: the server will answer
 else{const g=groundRay(o,d,range);if(g){end=g.point;fx.chips(end[0],end[1]+.02,end[2],0,1,0,'wood',4);}else end=[o[0]+d[0]*range,o[1]+d[1]*range,o[2]+d[2]*range];}
 showTracer(o,d,end);
 return event;
}
function showTracer(o,d,end){const a=tracer.geometry.attributes.position,r=[Math.cos(yaw),0,-Math.sin(yaw)];a.setXYZ(0,o[0]+d[0]*.6-r[0]*.14,o[1]+d[1]*.6-.12,o[2]+d[2]*.6-r[2]*.14);a.setXYZ(1,end[0],end[1],end[2]);a.needsUpdate=true;tracer.visible=true;tracerUntil=clock+.05;}
function explode(c,r=1,power=420,d=null,weapon=r>1.4?'c4':'rocket'){counters.blasts++;const event=send(d?{t:'blast',c,r,power,d,weapon}:{t:'blast',c,r,power,weapon});
 if(event&&!event.ok&&!event.pending){fx.flash(c[0],c[1],c[2],r);}return event;}
// Rockets: a visible round that flies, then blasts where it lands.
const rockets=[],rocketGeo=new T.CylinderGeometry(.05,.07,.55,8).rotateX(Math.PI/2),rocketMat=new T.MeshBasicMaterial({color:0x2e3238}),flameMat=new T.MeshBasicMaterial({color:0xffc878});
const ROCKET=G.FortCombat.ROCKET;
function fireRocket(o,d,speed=ROCKET.speed){
 const l=Math.hypot(d[0],d[1],d[2])||1,mesh=new T.Mesh(rocketGeo,rocketMat),flame=new T.Mesh(new T.SphereGeometry(.09,8,6),flameMat);flame.position.z=-.32;mesh.add(flame);scene.add(mesh);
 rockets.push({p:[o[0],o[1],o[2]],v:[d[0]/l*speed,d[1]/l*speed,d[2]/l*speed],mesh,age:0});counters.rockets++;
}
function updateRockets(dt){
 for(let i=rockets.length-1;i>=0;i--){const r=rockets[i],sp=Math.hypot(r.v[0],r.v[1],r.v[2]),d=[r.v[0]/sp,r.v[1]/sp,r.v[2]/sp],step=sp*dt;
  const hit=aimHit(step+.05,'present',{o:r.p,d});
  if(hit||r.age>6){scene.remove(r.mesh);rockets.splice(i,1);
   // The charge goes off a little inside what it struck, so the hole goes through a wall instead of scorching its face.
   if(hit){const inset=hit.ground?-.1:.2;explode([hit.point[0]+d[0]*inset,hit.point[1]+d[1]*inset,hit.point[2]+d[2]*inset],ROCKET.radius,ROCKET.power,hit.ground?null:d,'rocket');}continue;}
  r.p[0]+=r.v[0]*dt;r.p[1]+=r.v[1]*dt;r.p[2]+=r.v[2]*dt;r.v[1]-=ROCKET.drop*dt;r.age+=dt;
  r.mesh.position.set(r.p[0],r.p[1],r.p[2]);r.mesh.lookAt(r.p[0]+r.v[0],r.p[1]+r.v[1],r.p[2]+r.v[2]);fx.trail(r.p[0]-d[0]*.4,r.p[1]-d[1]*.4,r.p[2]-d[2]*.4);}
}
let gunCool=0,launchCool=0;
addTool({id:'gun',label:'Rifle',hint:'Rifle: hold fire to chip cells. Wood chips fast, stone slowly.',hold(){if(gunCool>0)return;gunCool=.11;const r=aimRay();shoot(r.o,r.d,34);pitch=Math.min(1.3,pitch+.004);}});
addTool({id:'rocket',label:'Rocket',hint:'Rocket launcher: a flying round that blows a hole about 2 m across in stone.',press(){if(launchCool>0)return;launchCool=ROCKET.interval;const r=aimRay(),right=[Math.cos(yaw),0,-Math.sin(yaw)];fireRocket([r.o[0]+r.d[0]*.7-right[0]*.2,r.o[1]+r.d[1]*.7-.15,r.o[2]+r.d[2]*.7-right[2]*.2],r.d);}});
addTool({id:'c4',label:'Charge',hint:'Charge: a large blast at the point you aim at. Put it on a support.',press(){if(launchCool>0)return;launchCool=.5;const h=aimHit(60);if(!h){status('Nothing in reach');return;}explode([h.point[0],h.point[1]+(h.ground?.3:0),h.point[2]],1.8,900,h.ground?null:[-h.normal[0],-h.normal[1],-h.normal[2]]);}});
function useKey(){const h=F.raycast(world,aimRay().o,aimRay().d,4,'full'),p=h&&world.pieces.get(h.id);if(p&&F.TYPES[p.type].hasLeaf){send({t:'toggle',id:p.id});status(p.open?'Closed':'Opened');}}

/* --------------------------------------------------------------- simulate */
let travelled=0,highest=0,wasPrimary=false;
function simulate(){
 tick++;clock=tick/60;keys.clear();for(const k of ['w','s','a','d','shift','space'])if(held.has(k))keys.add(k);movement.crouchHeld=held.has('c');
 const f=forward();aim.set(pos.x+f[0]*5,pos.y+f[1]*5,pos.z+f[2]*5);const bx=pos.x,bz=pos.z;
 if(edges&2){parkour.crouchPressed();if(movement.crouchHeld)movement.startSlide();}if(edges&1)movement.jump();
 movement.move(1/60,tick);movement.updateJump(1/60);movement.updateCrouch(1/60);movement.updateAir(1/60,Math.hypot(vel.x,vel.z),motion.inspect().airborne,tick);
 edges=0;travelled+=Math.hypot(pos.x-bx,pos.z-bz);highest=Math.max(highest,pos.y-1.75);
 gunCool-=1/60;launchCool-=1/60;const tool=tools[active];
 if(tool){if(input.primaryEdge)tool.press?.();if(input.primary)tool.hold?.(1/60);if(wasPrimary&&!input.primary&&!input.primaryEdge)tool.release?.();if(input.altEdge)tool.alt?.();if(input.turnEdge)tool.turn?.();}
 wasPrimary=input.primary||input.primaryEdge;input.primaryEdge=input.altEdge=input.turnEdge=false;
 for(const t of tools)t.update?.(1/60,t===tool);
 updateRockets(1/60);
 for(const fn of tickers)fn(1/60);
}
const tickers=[];

/* ------------------------------------------------------------------ input */
const KEY={KeyW:'w',KeyS:'s',KeyA:'a',KeyD:'d',ShiftLeft:'shift',ShiftRight:'shift',Space:'space',KeyC:'c',ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
addEventListener('keydown',e=>{
 if(e.target instanceof HTMLInputElement)return;
 const k=KEY[e.code];if(k&&!e.repeat){e.preventDefault();held.add(k);if(k==='space')edges|=1;if(k==='c')edges|=2;return;}
 if(e.repeat)return;
 if(/^Digit[0-9]$/.test(e.code)){const n=+e.code.slice(5);selectTool(n===0?9:n-1);return;}
 if(e.code==='KeyE')useKey();else if(e.code==='KeyR')input.turnEdge=true;else if(e.code==='KeyF'){selectTool('rocket');input.primaryEdge=true;}else if(e.code==='KeyG'){selectTool('c4');input.primaryEdge=true;}
 else tools[active]?.key?.(e.code);
});
addEventListener('keyup',e=>{const k=KEY[e.code];if(k)held.delete(k);});
const look=(dx,dy,s)=>{yaw-=dx*s;pitch=Math.max(-1.45,Math.min(1.45,pitch-dy*s));};
const canvas=renderer.domElement,locked=()=>document.pointerLockElement===canvas;
canvas.addEventListener('mousedown',e=>{if(phone)return;if(!locked()){canvas.requestPointerLock?.();return;}
 if(e.button===0){input.primary=true;input.primaryEdge=true;}else if(e.button===2)input.altEdge=true;});
addEventListener('mouseup',e=>{if(e.button===0)input.primary=false;});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(locked())look(e.movementX,e.movementY,.0024);});
addEventListener('wheel',e=>{if(locked())tools[active]?.wheel?.(Math.sign(e.deltaY));},{passive:true});
// Touch: the left half is a walking stick (push far to sprint), the right half looks around; round buttons act.
const touches=new Map();
const stick=()=>{for(const k of ['w','s','a','d','shift'])held.delete(k);for(const t of touches.values())if(t.left){const dx=t.x-t.x0,dy=t.y-t.y0;if(dy<-18)held.add('w');if(dy>18)held.add('s');if(dx<-18)held.add('a');if(dx>18)held.add('d');if(Math.hypot(dx,dy)>90)held.add('shift');}};
canvas.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches)touches.set(t.identifier,{left:t.clientX<innerWidth/2,x0:t.clientX,y0:t.clientY,x:t.clientX,y:t.clientY});},{passive:false});
canvas.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){const s=touches.get(t.identifier);if(!s)continue;if(!s.left)look(t.clientX-s.x,t.clientY-s.y,.005);s.x=t.clientX;s.y=t.clientY;}stick();},{passive:false});
const lift=e=>{for(const t of e.changedTouches)touches.delete(t.identifier);stick();};canvas.addEventListener('touchend',lift);canvas.addEventListener('touchcancel',lift);
for(const b of document.querySelectorAll('#pads button')){const kind=b.dataset.pad;
 const down=e=>{e.preventDefault();b.classList.add('down');if(kind==='use'){input.primary=true;input.primaryEdge=true;}else if(kind==='alt')input.altEdge=true;else if(kind==='turn')input.turnEdge=true;else if(kind==='jump'){held.add('space');edges|=1;}};
 const up=e=>{e.preventDefault();b.classList.remove('down');if(kind==='use')input.primary=false;if(kind==='jump')held.delete('space');};
 b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();fx.resize(innerHeight,camera.fov);}
addEventListener('resize',resize);resize();

/* ------------------------------------------------------------------- loop */
const frames=[];let last=performance.now(),acc=0,hudAt=0,frameCount=0,joltReady=false,freeCam=null,savedAt=0;
debris.ready.then(()=>{joltReady=true;});debris.prewarm(renderer,camera);
function cellTotal(){let n=0;for(const p of world.pieces.values())n+=F.popcount(p.mask);return n;}
function stats(){
 const f=[...frames].sort((a,b)=>a-b),avg=f.length?f.reduce((s,v)=>s+v,0)/f.length:0,info=renderer.info,c=colliders();
 return {fps:avg?1000/avg:0,frameMs:{avg,p95:f[Math.floor(f.length*.95)]||0,max:f[f.length-1]||0,count:f.length},drawCalls:info.render.calls,triangles:info.render.triangles,geometries:info.memory.geometries,textures:info.memory.textures,
  pieces:world.pieces.size,cells:cellTotal(),rev:world.rev,walls:c.walls.length,surfaces:c.surfaces.length,...debris.stats(),render:render.stats(),...counters,
  position:[pos.x,pos.y-1.75,pos.z],travelled,highest,phone,shadows:SHADOWS,pixelRatio:renderer.getPixelRatio(),size:[innerWidth,innerHeight],heapMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null};
}
function frame(now){
 requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);frames.push(now-last);if(frames.length>900)frames.shift();last=now;frameCount++;
 acc+=dt;let steps=0;while(acc>=1/60&&steps<5){simulate();acc-=1/60;steps++;}if(steps===5)acc=0;
 debris.update(dt,clock);fx.update(dt);render.flush();
 if(tracer.visible&&clock>tracerUntil)tracer.visible=false;
 if(statusUntil&&clock>statusUntil){statusBox.classList.remove('on');statusUntil=0;}
 blastLight.intensity*=Math.max(0,1-dt*9);shake=Math.max(0,shake-dt*2.4);
 if(freeCam){camera.position.set(freeCam[0],freeCam[1],freeCam[2]);camera.lookAt(freeCam[3],freeCam[4],freeCam[5]);}
 else{const s=shake*shake*.12;camera.position.set(pos.x+(Math.sin(now*.09)*s),pos.y+(Math.cos(now*.11)*s),pos.z);camera.lookAt(aim.x,aim.y+Math.sin(now*.13)*s*2,aim.z);}
 const lx=Math.round(pos.x/4)*4,lz=Math.round(pos.z/4)*4;sun.target.position.set(lx,groundAt(lx,lz),lz);sun.position.copy(sun.target.position).addScaledVector(SUN,120);
 for(const fn of drawers)fn(dt);
 renderer.render(scene,camera);
 if(saveDirty&&now-savedAt>1500){saveDirty=false;savedAt=now;save();}
 if(now-hudAt>400){hudAt=now;const s=stats();hud.textContent=`${s.fps.toFixed(0)} fps · worst ${s.frameMs.max.toFixed(0)} ms · ${s.drawCalls} draws · ${(s.triangles/1000).toFixed(1)}k tris\n${s.pieces} pieces · ${s.cells} cells · ${s.moving}/${s.budget} moving · ${s.rubble} rubble${s.physics==='jolt'?'':' · physics '+s.physics}`+hudExtra();}
}
const drawers=[],hudLines=[];const hudExtra=()=>hudLines.map(fn=>fn()).filter(Boolean).map(t=>'\n'+t).join('');

/* -------------------------------------------------------------- debugging */
const lab=window.fortLab={F,T,world,scene,camera,render,debris,fx,stats,pos,actor,phone,groundAt,
 get ready(){return joltReady&&frameCount>20;},
 resetFrames(){frames.length=0;highest=0;},
 shoot(x,y,z,dx,dy,dz,dmg=34){const l=Math.hypot(dx,dy,dz)||1,e=shoot([x,y,z],[dx/l,dy/l,dz/l],dmg);return e&&e.ok?{hit:e.hit,debris:e.debris.length}:null;},
 rocket(x,y,z,dx,dy,dz){fireRocket([x,y,z],[dx,dy,dz]);return rockets.length;},
 blast(x,y,z,r=1.8,power=900){const e=explode([x,y,z],r,power);return e&&e.ok?{debris:e.debris.length,deleted:e.del.length,changed:e.set.length}:null;},
 send,reset:resetWorld,save,
 teleport(x,z,toYaw=yaw,toPitch=pitch){pos.set(x,groundAt(x,z)+1.75,z);vel.set(0,0,0);motion.reset?.();yaw=toYaw;pitch=toPitch;},
 lookAt(x,y,z){const dx=x-pos.x,dy=y-pos.y,dz=z-pos.z;yaw=Math.atan2(dx,dz);pitch=Math.atan2(dy,Math.hypot(dx,dz));},
 set freeCam(v){freeCam=v;},get freeCam(){return freeCam;},
 hold(k,on=true){on?held.add(k):held.delete(k);},tool:selectTool,get activeTool(){return tools[active]?.id;},
 press(){input.primaryEdge=true;},holdUse(on=true){input.primary=on;if(on)input.primaryEdge=true;},alt(){input.altEdge=true;},turn(){input.turnEdge=true;},
 step(n=1){for(let i=0;i<n;i++)simulate();}};
// What plug-ins (building, shared worlds, sieges) get to work with.
const context={T,F,Q,world,scene,camera,render,debris,fx,phone,groundAt,pos,actor,lab,send,handle,addTool,selectTool,renderBar,status,aimRay,aimHit,groundRay,shoot,explode,fireRocket,
 setAuthority(fn){authority=fn;},onEvent(fn){listeners.push(fn);},onTick(fn){tickers.push(fn);},onDraw(fn){drawers.push(fn);},hudLine(fn){hudLines.push(fn);},
 colliders,parkour,motion,held,loadWorld,addTarget(fn){targets.push(fn);},get clock(){return clock;},get yaw(){return yaw;},get pitch(){return pitch;},resetWorld,forward};
for(const plug of G.fortLabPlugins||[])plug(context);
renderBar();
if(AUTO){
 // A short demolition, by itself: rifle on the hut, rockets into the wall and the hut, then charges under the tower.
 const script=[[1.5,()=>{lab.teleport(4,9);lab.lookAt(3,1.4,1);}],[2,()=>{for(let i=0;i<14;i++)setTimeout(()=>lab.shoot(4,1.6,9,-.15+i*.012,-.02,-1),i*90);}],
  [4,()=>{lab.lookAt(-4,1.5,-6);lab.rocket(2,1.7,8,-.42,-.01,-1);}],[5.5,()=>lab.rocket(-10,1.7,8,-.9,-.02,-1)],[7,()=>{lab.teleport(13.5,9);lab.lookAt(13.5,3,-4.5);}],
  [8,()=>lab.blast(13.5,.3,-4.5,2.3,900)]];
 for(const [at,fn] of script)setTimeout(fn,at*1000);
}
requestAnimationFrame(frame);
})();
