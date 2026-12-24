'use strict';
// The fort layer: building and destruction, ready to drop into any scene that has a player.
// It owns the fort world (fort-rules.js), its meshes (fort-render.js), falling debris (fort-debris.js), the weapons
// and tools, rockets, and the plug-ins (fort-build.js, fort-net.js, fort-siege.js). The host owns the renderer,
// the camera, the player's movement and the input devices, and calls three things: simulate() at 60 Hz, frame() once a
// frame, and the input methods. Two hosts use it: fort-lab.js (the test room) and open-world.js (the endless world).
//
//   flatGround  false when the ground is not one flat plane: falling debris then lands on tiles that follow it
//   parent      where the meshes go (a Group the host may move, for a world that rebases its drawing origin)
//   player      {pos, yaw(), pitch(), nudgePitch(d)}         groundAt(x,z)    the ground, as a function
//   outside()   {walls, surfaces, rev}: the host's own solid boxes, merged into the collision the layer hands back
//   outsideRay(o,d,range) -> {t, point, normal, ...} | null: the host's own things a shot or a rocket can hit
//   onOutsideHit(hit, dmg, kind) / onBlast(c, r, power): what the host does when they are struck
(function(root){
root.createFortLayer=function({T,parent,camera,renderer,phone=false,shadows=false,Q=new URLSearchParams(),seed=7,groundAt=()=>0,ruleGround=null,flatGround=true,
 outside=()=>({walls:[],surfaces:[],rev:0}),outsideRay=null,hostSolids=null,onOutsideHit=null,onBlast=null,player,saveKey=null,ui={},fortApi='/api/fort',autoRoom=null,tint=null,noBuild=null}){
 const F=root.FortRules,G=root;
 // ruleGround: the ground the rules support pieces on (null: flat at 0). A shared world's server must use the same one.
 const world=F.createWorld({seed,groundAt:ruleGround});
 const render=G.createFortRenderer({T,scene:parent,world,phone,shadows}),fx=render.fx;
 if(tint)for(const m of Object.values(render.materials))m.color.multiply(tint);
 // Sounds: the layer says what happened and where (fort-audio.js listens); onSound(fn) adds a listener.
 const soundFns=[],sound=(name,p,o)=>{for(const fn of soundFns)try{fn(name,p,o);}catch(error){console.warn('Fort sound failed',error);}};
 const debris=G.createFortDebris({T,scene:parent,render,world,phone,shadows,groundAt,flatGround,hostSolids,sound});
 const blastLight=new T.PointLight(0xffb060,0,26,1.6);parent.add(blastLight);
 const {pos}=player;

 /* ------------------------------------------------------------- the world */
 const actor={team:Q.get('team')||'red',id:'local'};
 let clock=0,tick=0,saveDirty=false,shake=0,savedAt=0;
 // Everything that changes the building goes through send(): applied here when playing alone, or sent to the server
 // by fort-net.js, which then calls handle() with what the server decided.
 const localAuthority=op=>handle(F.apply(world,op,actor));
 let authority=localAuthority;
 // noBuild(x,z,op): where the host forbids new pieces (the open world's district); its .why is what the player is told.
 const send=op=>op.t==='place'&&noBuild?.(op.x,op.z,op)?{ok:false,why:noBuild.why||'No building here'}:authority(op);
 const listeners=[];
 function handle(event){
  if(!event||!event.ok)return event;
  const ids=[];for(const s of event.add)ids.push(s[0]);for(const s of event.set)ids.push(s[0]);for(const id of event.del)ids.push(id);
  render.changed(ids);debris.syncStatics(ids);debris.stage(event,clock);render.syncOutlines();saveDirty=true;
  if(event.t==='hit'||event.t==='strike'){const h=event.hit;if(h)sound('impact',h.point,{mat:h.mat,broke:h.broke,strike:event.t==='strike'});if(h)fx.chips(h.point[0],h.point[1],h.point[2],h.normal[0],h.normal[1],h.normal[2],h.mat,h.broke?10:5);}
  if(event.t==='blast'){flash(event.origin,event.r||1);blastHurts(event.origin,event.r||1);}
  if(event.debris?.some(d=>d.kind==='fall'||d.kind==='piece'))sound('crack',event.origin,{cells:event.debris.reduce((n,d)=>n+d.cells.length,0)});
  for(const fn of listeners)fn(event);
  return event;
 }
 function flash(c,r){fx.flash(c[0],c[1],c[2],r);sound('blast',c,{r});blastLight.position.set(c[0],c[1]+.4,c[2]);blastLight.intensity=260*r;
  const d=Math.hypot(c[0]-pos.x,c[1]-pos.y,c[2]-pos.z);shake=Math.max(shake,Math.min(1,r*5/(d+2)));}
 // saveKey: a localStorage key, or a function giving one (or null, while a shared world holds the building).
 const keyNow=()=>typeof saveKey==='function'?saveKey():saveKey;
 function loadSaved(){
  const saveKey=keyNow();if(!saveKey)return false;
  try{const text=localStorage.getItem(saveKey);if(!text)return false;const saved=F.deserialise(JSON.parse(text),{groundAt:world.groundAt||null});
   F.applyEvent(world,{add:saved.pieces.size?[...saved.pieces.values()].map(F.snapshot):[],set:[],del:[]});world.next=saved.next;world.events=saved.events;return world.pieces.size>0;}
  catch(error){console.warn('Saved fort could not be read; starting fresh.',error);return false;}
 }
 function save(){const saveKey=keyNow();if(!saveKey)return;try{localStorage.setItem(saveKey,JSON.stringify(F.serialise(world)));}catch(error){console.warn('Fort could not be saved.',error);}}
 function emptyWorld(){const old=[...world.pieces.keys()];F.applyEvent(world,{del:old});world.next=1;debris.clear();return old;}
 let demo=()=>{};
 function resetWorld(withDemo=true){const old=emptyWorld();if(withDemo)demo();render.rebuildAll();debris.syncStatics(old.concat([...world.pieces.keys()]));render.syncOutlines();saveDirty=true;}
 // Replace the whole world with a serialised one (a shared world's snapshot).
 function loadWorld(data){
  const old=emptyWorld();F.applyEvent(world,{add:data.pieces,set:[],del:[]});world.next=data.next;world.events=data.events;world.seed=data.seed>>>0;
  render.rebuildAll();debris.syncStatics(old.concat([...world.pieces.keys()]));render.syncOutlines();
 }

 /* ---------------------------------------------------------------- health */
 // The player's health: blasts, falling debris and siege attackers wear it down; it comes back after a few quiet
 // seconds. At nothing the player is carried back to where they started (or to the host's respawn()).
 const spawn=[pos.x,pos.y,pos.z],health={hp:100,max:100,downs:0,lastHurt:-9,by:{}};
 let healthBox=ui.health||null,hurtFlash=null;
 if(!healthBox&&typeof document!=='undefined'){healthBox=document.createElement('div');healthBox.id='fort-health';
  healthBox.style.cssText='position:fixed;left:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 74px);width:150px;height:8px;border-radius:4px;background:rgba(0,0,0,.45);overflow:hidden;pointer-events:none;z-index:6';
  healthBox.innerHTML='<i style="display:block;height:100%;width:100%;background:#e8e2d2;transition:width .15s"></i>';document.body.appendChild(healthBox);
  hurtFlash=document.createElement('div');hurtFlash.style.cssText='position:fixed;inset:0;pointer-events:none;box-shadow:inset 0 0 120px rgba(170,20,10,.85);opacity:0;transition:opacity .25s;z-index:5';document.body.appendChild(hurtFlash);}
 function showHealth(){const bar=healthBox?.firstChild;if(bar){bar.style.width=Math.max(0,health.hp/health.max*100)+'%';bar.style.background=health.hp<35?'#d9463e':'#e8e2d2';}}
 function hurt(amount,why='hit'){
  if(!(amount>0.5)||health.hp<=0)return false;health.hp=Math.max(0,health.hp-amount);health.lastHurt=clock;health.by[why]=(health.by[why]||0)+amount;
  sound('hurt',[pos.x,pos.y,pos.z],{amount,why});if(hurtFlash){hurtFlash.style.opacity=String(Math.min(1,.25+amount/60));setTimeout(()=>{hurtFlash.style.opacity='0';},120);}
  shake=Math.max(shake,Math.min(.6,amount/80));
  if(health.hp<=0){health.downs++;status(why==='debris'?'Crushed. Back to the start.':why==='blast'?'Caught in the blast. Back to the start.':'Knocked down. Back to the start.');
   if(player.respawn)player.respawn();else{pos.set(spawn[0],spawn[1],spawn[2]);player.vel?.set(0,0,0);}
   health.hp=health.max;}
  showHealth();return true;
 }
 function blastHurts(c,r){const dx=pos.x-c[0],dy=pos.y-.8-c[1],dz=pos.z-c[2],d=Math.sqrt(dx*dx+dy*dy+dz*dz),reach=r*3.4;if(d<reach)hurt(130*r*(1-d/reach)*(1-d/reach)+8,'blast');}
 function updateHealth(dt){
  const feet=pos.y-1.72,danger=debris.danger?.(pos.x,feet,pos.y+.1,pos.z)||0;if(danger>0)hurt(danger,'debris');
  if(health.hp<health.max&&clock-health.lastHurt>4){health.hp=Math.min(health.max,health.hp+dt*14);showHealth();}
 }

 /* ------------------------------------------------------------- collision */
 // Fort cells, resting rubble and the host's own boxes, rebuilt only when one of them changes.
 let combined={walls:[],surfaces:[]},combinedKey='';
 function colliders(){
  const rub=debris.colliders(),out=outside(),key=world.rev+':'+rub.rev+':'+(out.rev||0);
  if(key!==combinedKey){combinedKey=key;const c=F.worldColliders(world);combined={walls:c.walls.concat(out.walls||[]),surfaces:c.surfaces.concat(rub.surfaces,out.surfaces||[])};}
  return combined;
 }

 /* ------------------------------------------------------------------ aim */
 const forward=()=>{const yaw=player.yaw(),pitch=player.pitch();return [Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];};
 const aimRay=()=>({o:[pos.x,pos.y,pos.z],d:forward()});
 // Where a ray meets the ground (the ground is a function, so walk along the ray and close in on the crossing).
 function groundRay(o,d,max=120){
  let t0=0;if(o[1]<groundAt(o[0],o[2]))return null;
  for(let t=.5;t<=max;t+=.5){if(o[1]+d[1]*t<groundAt(o[0]+d[0]*t,o[2]+d[2]*t)){let a=t0,b=t;for(let k=0;k<12;k++){const m=(a+b)/2;if(o[1]+d[1]*m<groundAt(o[0]+d[0]*m,o[2]+d[2]*m))b=m;else a=m;}
    return {t:b,point:[o[0]+d[0]*b,groundAt(o[0]+d[0]*b,o[2]+d[2]*b),o[2]+d[2]*b],normal:[0,1,0]};}t0=t;}
  return null;
 }
 // The first thing a ray meets: a standing cell (or, with mode 'full', an unfilled one), the host's own things, or the ground.
 function aimHit(range=120,mode='present',ray=aimRay()){
  const s=F.raycast(world,ray.o,ray.d,range,mode);let best=s?{...s,ground:false}:null;
  const g=groundRay(ray.o,ray.d,best?best.t:range);if(g&&(!best||g.t<best.t))best={...g,ground:true,id:0,cell:-1};
  const h=outsideRay?.(ray.o,ray.d,best?best.t:range);if(h&&(!best||h.t<best.t))best={...h,ground:true,outside:true,id:0,cell:-1};
  return best;
 }

 /* ------------------------------------------------------------------ tools */
 const tools=[],help=ui.help,statusBox=ui.status,toolBar=ui.tools,optionBar=ui.options;
 let active=0,statusUntil=0;
 function status(text){if(!statusBox)return;statusBox.textContent=text;statusBox.classList.add('on');statusUntil=clock+1.6;}
 function addTool(tool){tools.push(tool);renderBar();return tool;}
 function selectTool(i){if(typeof i==='string')i=tools.findIndex(t=>t.id===i);if(i<0||i>=tools.length||i===active){renderBar();return;}tools[active]?.leave?.();active=i;tools[active].enter?.();renderBar();}
 let helpTail='\nClick to look · WASD move · Shift sprint · Space jump · C crouch\nE open/close gates · number keys or the bar pick a tool';
 function renderBar(){
  if(toolBar)toolBar.replaceChildren(...tools.map((t,i)=>{const b=document.createElement('button');b.innerHTML=`<small>${i<9?i+1:i===9?0:''}</small>${t.label}`;if(i===active)b.className='on';b.addEventListener('click',e=>{e.stopPropagation();selectTool(i);});return b;}));
  const options=tools[active]?.options?.()||[];
  if(optionBar)optionBar.replaceChildren(...options.map(o=>{const b=document.createElement('button');b.textContent=o.label;if(o.on)b.className='on';b.addEventListener('click',e=>{e.stopPropagation();o.pick();renderBar();});return b;}));
  if(help)help.textContent=(tools[active]?.hint||'')+helpTail;
 }
 // Tracer for bullets: one line, shown for a moment.
 const tracer=new T.Line(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(6),3)),new T.LineBasicMaterial({color:0xfff2c0,transparent:true,opacity:.8}));tracer.frustumCulled=false;tracer.visible=false;parent.add(tracer);let tracerUntil=0;
 const counters={shots:0,hits:0,rockets:0,blasts:0,outsideHits:0};
 const targets=[];   // other things a bullet can hit (siege attackers): fn(o,d,range) -> {t, point, hit(dmg)}
 function shoot(o,d,dmg=34,range=200){
  counters.shots++;sound('shot',o);
  let struck=null;for(const fn of targets){const h=fn(o,d,range);if(h&&(!struck||h.t<struck.t))struck=h;}
  const other=outsideRay?.(o,d,struck?struck.t:range);
  if(struck&&!(other&&other.t<struck.t)){const wall=F.raycast(world,o,d,struck.t);if(!wall){struck.hit(dmg);showTracer(o,d,struck.point);return null;}}
  const cell=F.raycast(world,o,d,other?other.t:range);
  if(other&&!cell){counters.outsideHits++;const p=other.point,n=other.normal||[0,1,0];fx.chips(p[0],p[1],p[2],n[0],n[1],n[2],other.mat||'stone',5);sound('impact',p,{mat:other.mat||'stone'});onOutsideHit?.(other,dmg,'bullet');showTracer(o,d,p);return null;}
  const event=send({t:'hit',o,d,dmg,range,weapon:'rifle'});let end;
  if(event&&event.ok){counters.hits++;end=event.hit.point;}
  else if(event&&event.pending&&cell)end=cell.point;   // shared world: the server will answer
  else{const g=groundRay(o,d,range);if(g){end=g.point;fx.chips(end[0],end[1]+.02,end[2],0,1,0,'wood',4);}else end=[o[0]+d[0]*range,o[1]+d[1]*range,o[2]+d[2]*range];}
  showTracer(o,d,end);
  return event;
 }
 function showTracer(o,d,end){const yaw=player.yaw(),a=tracer.geometry.attributes.position,r=[Math.cos(yaw),0,-Math.sin(yaw)];a.setXYZ(0,o[0]+d[0]*.6-r[0]*.14,o[1]+d[1]*.6-.12,o[2]+d[2]*.6-r[2]*.14);a.setXYZ(1,end[0],end[1],end[2]);a.needsUpdate=true;tracer.visible=true;tracerUntil=clock+.05;}
 function explode(c,r=1,power=420,d=null,weapon=r>1.4?'c4':'rocket'){counters.blasts++;
  // The host's own things (generated buildings) feel every blast, whether or not a fort piece is in reach.
  if(onBlast&&onBlast(c,r,power))flash(c,r);
  const event=send(d?{t:'blast',c,r,power,d,weapon}:{t:'blast',c,r,power,weapon});
  if(event&&!event.ok&&!event.pending)flash(c,r);return event;}
 // Rockets: a visible round that flies, then blasts where it lands.
 const rockets=[],rocketGeo=new T.CylinderGeometry(.05,.07,.55,8).rotateX(Math.PI/2),rocketMat=new T.MeshBasicMaterial({color:0x2e3238}),flameMat=new T.MeshBasicMaterial({color:0xffc878}),flameGeo=new T.SphereGeometry(.09,8,6);
 const ROCKET=G.FortCombat.ROCKET;
 function fireRocket(o,d,speed=ROCKET.speed){
  const l=Math.hypot(d[0],d[1],d[2])||1,mesh=new T.Mesh(rocketGeo,rocketMat),flame=new T.Mesh(flameGeo,flameMat);flame.position.z=-.32;mesh.add(flame);parent.add(mesh);
  const r={p:[o[0],o[1],o[2]],v:[d[0]/l*speed,d[1]/l*speed,d[2]/l*speed],mesh,age:0};rockets.push(r);counters.rockets++;sound('launch',o,{rocket:r});
 }
 function updateRockets(dt){
  for(let i=rockets.length-1;i>=0;i--){const r=rockets[i],sp=Math.hypot(r.v[0],r.v[1],r.v[2]),d=[r.v[0]/sp,r.v[1]/sp,r.v[2]/sp],step=sp*dt;
   const hit=aimHit(step+.05,'present',{o:r.p,d});
   if(hit||r.age>6){parent.remove(r.mesh);rockets.splice(i,1);
    // The charge goes off a little inside what it struck, so the hole goes through a wall instead of scorching its face.
    if(hit){const inset=hit.ground&&!hit.outside?-.1:.2;explode([hit.point[0]+d[0]*inset,hit.point[1]+d[1]*inset,hit.point[2]+d[2]*inset],ROCKET.radius,ROCKET.power,hit.ground?null:d,'rocket');}continue;}
   r.p[0]+=r.v[0]*dt;r.p[1]+=r.v[1]*dt;r.p[2]+=r.v[2]*dt;r.v[1]-=ROCKET.drop*dt;r.age+=dt;
   r.mesh.position.set(r.p[0],r.p[1],r.p[2]);r.mesh.lookAt(r.p[0]+r.v[0],r.p[1]+r.v[1],r.p[2]+r.v[2]);fx.trail(r.p[0]-d[0]*.4,r.p[1]-d[1]*.4,r.p[2]-d[2]*.4);}
 }
 let gunCool=0,launchCool=0;
 addTool({id:'gun',label:'Rifle',hint:'Rifle: hold fire to chip cells. Wood chips fast, stone slowly.',hold(){if(gunCool>0)return;gunCool=.11;const r=aimRay();shoot(r.o,r.d,34);player.nudgePitch?.(.004);}});
 addTool({id:'rocket',label:'Rocket',hint:'Rocket launcher: a flying round that blows a hole about 2 m across in stone.',press(){if(launchCool>0)return;launchCool=ROCKET.interval;const yaw=player.yaw(),r=aimRay(),right=[Math.cos(yaw),0,-Math.sin(yaw)];fireRocket([r.o[0]+r.d[0]*.7-right[0]*.2,r.o[1]+r.d[1]*.7-.15,r.o[2]+r.d[2]*.7-right[2]*.2],r.d);}});
 addTool({id:'c4',label:'Charge',hint:'Charge: a large blast at the point you aim at. Put it on a support.',press(){if(launchCool>0)return;launchCool=.5;const h=aimHit(60);if(!h){status('Nothing in reach');return;}explode([h.point[0],h.point[1]+(h.ground&&!h.outside?.3:0),h.point[2]],1.8,900,h.ground&&!h.outside?null:[-h.normal[0],-h.normal[1],-h.normal[2]]);}});
 function use(){const h=F.raycast(world,aimRay().o,aimRay().d,4,'full'),p=h&&world.pieces.get(h.id);if(p&&F.TYPES[p.type].hasLeaf){send({t:'toggle',id:p.id});status(p.open?'Closed':'Opened');return true;}return false;}

 /* --------------------------------------------------------------- simulate */
 const input={primary:false,primaryEdge:false,altEdge:false,turnEdge:false};let wasPrimary=false;
 const tickers=[],drawers=[],hudLines=[];
 function simulate(){
  tick++;clock=tick/60;gunCool-=1/60;launchCool-=1/60;const tool=tools[active];
  if(tool){if(input.primaryEdge)tool.press?.();if(input.primary)tool.hold?.(1/60);if(wasPrimary&&!input.primary&&!input.primaryEdge)tool.release?.();if(input.altEdge)tool.alt?.();if(input.turnEdge)tool.turn?.();}
  wasPrimary=input.primary||input.primaryEdge;input.primaryEdge=input.altEdge=input.turnEdge=false;
  for(const t of tools)t.update?.(1/60,t===tool);
  updateRockets(1/60);
  for(const fn of tickers)fn(1/60);
 }
 function frame(dt,now){
  debris.update(dt,clock);updateHealth(dt);fx.update(dt);render.flush();
  if(tracer.visible&&clock>tracerUntil)tracer.visible=false;
  if(statusUntil&&clock>statusUntil){statusBox?.classList.remove('on');statusUntil=0;}
  blastLight.intensity*=Math.max(0,1-dt*9);shake=Math.max(0,shake-dt*2.4);
  for(const fn of drawers)fn(dt);
  if(saveDirty&&now-savedAt>1500){saveDirty=false;savedAt=now;save();}
 }
 function cellTotal(){let n=0;for(const p of world.pieces.values())n+=F.popcount(p.mask);return n;}
 function stats(){const c=colliders();return {pieces:world.pieces.size,cells:cellTotal(),rev:world.rev,walls:c.walls.length,surfaces:c.surfaces.length,...debris.stats(),render:render.stats(),...counters};}
 const hudText=()=>{const s=debris.stats();return `${world.pieces.size} pieces · ${s.moving}/${s.budget} moving · ${s.rubble} rubble${s.physics==='jolt'?'':' · physics '+s.physics}`+hudLines.map(fn=>fn()).filter(Boolean).map(t=>'\n'+t).join('');};

 /* ------------------------------------------------------------------ input */
 const controls={
  press(){input.primary=true;input.primaryEdge=true;},release(){input.primary=false;},alt(){input.altEdge=true;},turn(){input.turnEdge=true;},
  wheel(d){tools[active]?.wheel?.(d);},
  // Returns true when the layer used the key.
  key(code){
   if(/^Digit[0-9]$/.test(code)){const n=+code.slice(5);selectTool(n===0?9:n-1);return true;}
   if(code==='KeyE')return use();if(code==='KeyR'){input.turnEdge=true;return true;}
   if(code==='KeyF'){selectTool('rocket');input.primaryEdge=true;return true;}if(code==='KeyG'){selectTool('c4');input.primaryEdge=true;return true;}
   return !!tools[active]?.key?.(code);
  }};

 const lab={F,T,world,render,debris,fx,actor,groundAt,
  shoot(x,y,z,dx,dy,dz,dmg=34){const l=Math.hypot(dx,dy,dz)||1,e=shoot([x,y,z],[dx/l,dy/l,dz/l],dmg);return e&&e.ok?{hit:e.hit,debris:e.debris.length}:null;},
  rocket(x,y,z,dx,dy,dz){fireRocket([x,y,z],[dx,dy,dz]);return rockets.length;},
  blast(x,y,z,r=1.8,power=900){const e=explode([x,y,z],r,power);return e&&e.ok?{debris:e.debris.length,deleted:e.del.length,changed:e.set.length}:null;},
  send,reset:resetWorld,save,tool:selectTool,health,hurt,get activeTool(){return tools[active]?.id;},
  press(){input.primaryEdge=true;},holdUse(on=true){input.primary=on;if(on)input.primaryEdge=true;},alt(){input.altEdge=true;},turn(){input.turnEdge=true;}};
 // What plug-ins (building, shared worlds, sieges) get to work with. `scene` is the layer's parent group.
 const context={T,F,Q,world,scene:parent,camera,render,debris,fx,phone,groundAt,pos,actor,lab,send,handle,addTool,selectTool,renderBar,status,aimRay,aimHit,groundRay,shoot,explode,fireRocket,fortApi,autoRoom,
  setAuthority(fn){authority=fn;},onEvent(fn){listeners.push(fn);},onSound(fn){soundFns.push(fn);},sound,rockets,onTick(fn){tickers.push(fn);},onDraw(fn){drawers.push(fn);},hudLine(fn){hudLines.push(fn);},localAuthority,
  colliders,health,hurt,hostSolids,parkour:player.parkour,motion:player.motion,held:player.held,loadWorld,addTarget(fn){targets.push(fn);},get clock(){return clock;},get yaw(){return player.yaw();},get pitch(){return player.pitch();},resetWorld,forward};
 // Compile every material the fort may need before it is first needed, so the first shot does not wait for shaders.
 function prewarm(root,extra=[]){
  const temp=[new T.Mesh(rocketGeo,rocketMat),new T.Mesh(flameGeo,flameMat),...extra];for(const m of temp){m.position.set(pos.x,-500,pos.z);parent.add(m);}
  let done;try{done=debris.prewarm(renderer,camera,root);}catch(error){console.warn('Fort prewarm skipped',error);}
  return Promise.resolve(done).finally(()=>{for(const m of temp)parent.remove(m);});
 }
 return {F,world,render,debris,fx,actor,context,lab,controls,sound,health,hurt,prewarm,simulate,frame,stats,hudText,colliders,send,handle,save,loadSaved,resetWorld,loadWorld,aimHit,aimRay,status,renderBar,
  // Plug-ins run after the host has finished its own setup, so they can add to what it already offers.
  plug(list=G.fortLabPlugins||[]){for(const fn of list)fn(context);renderBar();},
  setDemo(fn){demo=fn;},setHelpTail(text){helpTail=text;renderBar();},
  get clock(){return clock;},get shake(){return shake;},get saveDirty(){return saveDirty;},set saveDirty(v){saveDirty=v;}};
};
})(typeof window!=='undefined'?window:globalThis);
