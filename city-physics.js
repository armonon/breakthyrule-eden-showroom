'use strict';
// Real physics for Nu Apple's cars and debris (city-life.js), on the Rapier engine (assets/rapier.min.js, loaded lazily
// the first time the city runs; ?physics=0 keeps it off). Until Rapier is ready, or if it never loads, city-life.js
// keeps its own hand-written arcade code, so nothing here is required.
//
// One rule decides who moves a car: cars that follow the lanes (and police cruisers on a chase) are kinematic bodies
// that copy where city-life puts them, so you shove into them like into a moving wall. Every other car is a dynamic
// body that physics moves and city-life reads back: yours, parked ones (asleep until something hits them), ones left
// rolling, and wrecks. A car that is wrecked, blown up or hit hard is handed over for good and never rejoins the lanes.
// Yours rides on Rapier's ray-cast vehicle controller, tuned to feel arcade (grippy, quick, a handbrake slide) with a
// low centre of mass, roll and pitch damping, a gentle self-righting torque and a reset if it ends up on its roof.
// Shed parts (doors, bumpers, tyres) are small dynamic boxes that bounce, settle and sleep.
// Cheap on purpose: a fixed 60 Hz step, at most two substeps a frame, sleeping on, colliders only around the streets.
window.createCityPhysics=function(T,o={}){
 try{if(new URLSearchParams(location.search).get('physics')==='0')return null;}catch{}
 const groundAt=o.groundAt||(()=>0),walls=o.walls||(()=>[]),props=o.props||(()=>[]),statics=o.statics||(()=>[]);
 const B=o.bounds,DOOR=o.door,onImpact=o.onImpact||(()=>{}),onRecover=o.onRecover||(()=>{});
 const AREA={x0:-112,x1:126,z0:-124,z1:-14};// statics and ground only here (the streets and a margin past their ends)
 const H=1/60,MAX_SUB=2,G=13;// a little more than real gravity: cars stay planted and land with weight
 // collision groups: membership << 16 | filter
 const GROUND=1,STATIC=2,BOUND=4,CAR=8,PLAYER=16,DEBRIS=32;
 const grp=(m,f)=>((m&0xffff)<<16)|(f&0xffff);
 const G_GROUND=grp(GROUND,0xffff),G_STATIC=grp(STATIC,CAR|PLAYER|DEBRIS),G_BOUND=grp(BOUND,PLAYER);
 const G_CAR=grp(CAR,GROUND|STATIC|CAR|PLAYER|DEBRIS),G_PLAYER=grp(PLAYER,GROUND|STATIC|BOUND|CAR|DEBRIS),G_DEBRIS=grp(DEBRIS,GROUND|STATIC|CAR|PLAYER|DEBRIS);
 const G_EDGE=grp(BOUND,CAR|PLAYER|DEBRIS);
 const G_WHEELS=grp(PLAYER,GROUND|STATIC);// what the tyres stand on
 const G_FLYER=grp(DEBRIS,GROUND|STATIC);// a person in the air meets walls and the ground, not the car that threw them
 let R=null,world=null,ready=false,failed=false,acc=0,alpha=1,stepMs=0,wallSig='',wallCols=[],steps=0;
 const owners=new Map(),cars=new Set(),debris=new Set(),bounds=new Set();// bounds: the invisible drive limits
 const clamp=(v,a,b)=>v<a?a:v>b?b:v,rand=(a,b)=>a+Math.random()*(b-a);
 const qa=new T.Quaternion(),qb=new T.Quaternion(),va=new T.Vector3(),vb=new T.Vector3(),vc=new T.Vector3(),UP=new T.Vector3(0,1,0);

 /* ------------------------------------------------------------ loading */
 const URL='/assets/rapier.min.js?v=0.21.0';
 function fail(e){failed=true;console.warn('[city physics] Rapier did not load; the city keeps its own car code',e);}
 function load(){
  if(window.RAPIER)return start();
  if(typeof document==='undefined')return fail('no document');
  const s=document.createElement('script');s.src=URL;s.async=true;s.onload=()=>window.RAPIER?start():fail('no RAPIER');s.onerror=fail;document.head.appendChild(s);
 }
 function start(){
  // init() warns about its argument form in some versions; the compat build needs no argument
  Promise.resolve(window.RAPIER.init()).then(()=>{R=window.RAPIER;build();ready=true;}).catch(fail);
 }

 /* ------------------------------------------------------------ the static world */
 function build(){
  world=new R.World({x:0,y:-G,z:0});world.timestep=H;
  // After every step the library looks through all its bodies and walls for new ones; everything here is made by this file.
  if(world.mapNewSoftBodies)world.mapNewSoftBodies=()=>{};
  // the ground: flat ground is one box; otherwise a 2 m heightfield sampled from groundAt
  let lo=1e9,hi=-1e9;for(let x=AREA.x0;x<=AREA.x1;x+=4)for(let z=AREA.z0;z<=AREA.z1;z+=4){const y=groundAt(x,z);if(y<lo)lo=y;if(y>hi)hi=y;}
  const cx=(AREA.x0+AREA.x1)/2,cz=(AREA.z0+AREA.z1)/2,W=AREA.x1-AREA.x0,D=AREA.z1-AREA.z0;
  const ground=world.createRigidBody(R.RigidBodyDesc.fixed());
  if(hi-lo<.04){world.createCollider(R.ColliderDesc.cuboid(W/2,1,D/2).setTranslation(cx,(lo+hi)/2-1,cz).setCollisionGroups(G_GROUND).setFriction(1),ground);}
  else{const step=2,nx=Math.round(W/step),nz=Math.round(D/step),h=new Float32Array((nx+1)*(nz+1));
   for(let j=0;j<=nx;j++)for(let i=0;i<=nz;i++)h[i+j*(nz+1)]=groundAt(AREA.x0+j*step,AREA.z0+i*step);
   world.createCollider(R.ColliderDesc.heightfield(nz,nx,h,{x:nx*step,y:1,z:nz*step}).setTranslation(AREA.x0+nx*step/2,0,AREA.z0+nz*step/2).setCollisionGroups(G_GROUND).setFriction(1),ground);}
  const fixed=world.createRigidBody(R.RigidBodyDesc.fixed());
  const box=(x,z,hw,hd,top,group=G_STATIC,bottom=null)=>{const y0=bottom??groundAt(x,z)-.5;const col=world.createCollider(R.ColliderDesc.cuboid(hw,(top-y0)/2,hd).setTranslation(x,(top+y0)/2,z).setCollisionGroups(group).setFriction(.25).setRestitution(.1),fixed);if(group!==G_STATIC)bounds.add(col.handle);return col;};
  const near=(x,z,m=0)=>x>AREA.x0-m&&x<AREA.x1+m&&z>AREA.z0-m&&z<AREA.z1+m;
  // props from the asset workshop (ground ones; boxes and round ones), lamp posts and signal poles
  for(const p of props()){if(!(p.p[1]<.1)||!near(p.p[0],p.p[2],2))continue;const top=groundAt(p.p[0],p.p[2])+Math.max(.8,p.s[1]);
   if(p.c==='round')world.createCollider(R.ColliderDesc.cylinder((top+.5)/2,p.hx).setTranslation(p.p[0],(top-.5)/2,p.p[2]).setCollisionGroups(G_STATIC).setFriction(.25),fixed);else box(p.p[0],p.p[2],p.hx,p.hz,top);}
  for(const [x,z,hw,hd] of statics())if(near(x,z))world.createCollider(R.ColliderDesc.cylinder(3.5,Math.max(hw,hd,.12)).setTranslation(x,groundAt(x,z)+3,z).setCollisionGroups(G_STATIC).setFriction(.25),fixed);
  // the drive bounds (the camera cannot follow past them) and the strip before the garden door: only your car meets them
  if(B){const t=8,y=groundAt((B.x0+B.x1)/2,(B.z0+B.z1)/2);
   box(B.x0-t,(B.z0+B.z1)/2,t,(B.z1-B.z0)/2+2*t,y+6,G_BOUND,y-3);box(B.x1+t,(B.z0+B.z1)/2,t,(B.z1-B.z0)/2+2*t,y+6,G_BOUND,y-3);
   box((B.x0+B.x1)/2,B.z0-t,(B.x1-B.x0)/2+2*t,t,y+6,G_BOUND,y-3);box((B.x0+B.x1)/2,B.z1+t,(B.x1-B.x0)/2+2*t,t,y+6,G_EDGE,y-3);}// the north edge holds every car and part: past it is the garden door
  if(DOOR){const [x,z,w,d]=DOOR;box(x,z,w/2,d/2,groundAt(x,z)+6,G_BOUND);}
  syncWalls(true);
 }
 // the district's walls change when a landmark is blown apart (landmark-breaker.js): rebuild them when the list does
 let wallCheck=0,wallBody=null;
 function syncWalls(force=false){
  const ws=walls();const sig=ws.length+':'+(ws[0]?.join(',')||'')+':'+(ws[ws.length-1]?.join(',')||'');if(!force&&sig===wallSig)return;wallSig=sig;
  for(const c of wallCols)world.removeCollider(c,false);wallCols=[];
  const fixed=wallBody??=world.createRigidBody(R.RigidBodyDesc.fixed());// one body for all the walls, reused at every rebuild
  for(const w of ws){const [x,z,ww,dd]=w;if(!(x>AREA.x0-ww&&x<AREA.x1+ww&&z>AREA.z0-dd&&z<AREA.z1+dd))continue;const g=groundAt(x,z),top=g+Math.max(1.2,(w[4]??6)-g);
   wallCols.push(world.createCollider(R.ColliderDesc.cuboid(ww/2,(top-g+.5)/2,dd/2).setTranslation(x,(top+g-.5)/2,z).setCollisionGroups(G_STATIC).setFriction(.25).setRestitution(.1),fixed));}
 }

 /* ------------------------------------------------------------ cars */
 const kinematicWanted=c=>!c.wreck&&!c.freed&&(!!c.lane||c.mode==='pursuit')&&c!==o.player?.();
 const heightOf=c=>c.type==='van'?2.05:c.type==='vette'?1.15:1.35;
 function colliders(c,ph){
  for(const k of ['col','low'])if(ph[k]){owners.delete(ph[k].handle);world.removeCollider(ph[k],false);ph[k]=null;}
  const L=c.t.L,W=c.t.W,Ht=heightOf(c),m=c.type==='van'?1800:c.type==='vette'?1150:1300,y0=.42,hy=(Ht-y0)/2;
  // most of the mass sits low (the centre of mass a little above the axles) and the roll and pitch inertia is padded,
  // so a kerb or a shove does not roll the car; a real crash still can
  const Ix=m/12*(Ht*Ht+L*L)*1.6,Iy=m/12*(W*W+L*L),Iz=m/12*(W*W+Ht*Ht)*2.2;
  const col=R.ColliderDesc.roundCuboid(W/2-.08,hy-.06,L/2-.08,.06).setTranslation(0,y0+hy,0).setFriction(.3).setRestitution(.12)
   .setMassProperties(m,{x:0,y:.1,z:0},{x:Ix,y:Iy,z:Iz},{x:0,y:0,z:0,w:1});
  ph.col=world.createCollider(col.setCollisionGroups(ph.player?G_PLAYER:G_CAR),ph.body);owners.set(ph.col.handle,c);
  // the wheels as a box, when no vehicle controller holds the car up (parked, rolling, wrecked)
  ph.low=world.createCollider(R.ColliderDesc.cuboid(W/2-.1,.22,L/2-.35).setTranslation(0,.25,0).setDensity(0).setFriction(.9).setRestitution(.05).setCollisionGroups(ph.player?G_PLAYER:G_CAR),ph.body);owners.set(ph.low.handle,c);
  ph.low.setEnabled(!ph.vc);ph.L=L;ph.W=W;ph.m=m;
 }
 function bodyFor(c,dyn){
  const p=c.g.position,q=c.g.quaternion;
  const desc=(dyn?R.RigidBodyDesc.dynamic():R.RigidBodyDesc.kinematicPositionBased()).setTranslation(p.x,p.y+(dyn?.02:0),p.z).setRotation({x:q.x,y:q.y,z:q.z,w:q.w});
  if(dyn)desc.setLinearDamping(.05).setAngularDamping(c.wreck?.25:.6).setLinvel(c.vx||0,0,c.vz||0);
  const ph={body:world.createRigidBody(desc),dyn,vc:null,player:false,pp:new T.Vector3().copy(p),pq:new T.Quaternion().copy(q),cp:new T.Vector3().copy(p),cq:new T.Quaternion().copy(q),kp:new T.Vector3().copy(p),kq:new T.Quaternion().copy(q),pre:{x:dyn?c.vx||0:0,y:0,z:dyn?c.vz||0:0},flipT:0,steer:0};
  c.ph=ph;colliders(c,ph);cars.add(c);return ph;
 }
 function dropBody(c){const ph=c.ph;if(!ph)return;if(ph.vc){world.removeVehicleController(ph.vc);ph.vc=null;}for(const k of ['col','low'])if(ph[k])owners.delete(ph[k].handle);world.removeRigidBody(ph.body);cars.delete(c);c.ph=null;}
 // hand a car to physics for good (from the lanes: hit hard, blown up, wrecked); `hitter` trades momentum with it
 function makeDynamic(c,hitter=null){
  if(c.ph?.dyn)return c.ph;
  const v0=c.lane||c.mode==='pursuit'?{x:Math.sin(c.yaw)*c.v,z:Math.cos(c.yaw)*c.v}:{x:c.vx||0,z:c.vz||0};
  if(c.ph)dropBody(c);c.vx=v0.x;c.vz=v0.z;const ph=bodyFor(c,true);
  if(hitter?.ph?.dyn){// the hit you just took bounced you off a kinematic car: share the blow as two equal-ish masses would
   const hb=hitter.ph.body,pre=hitter.ph.pre,n=va.set(c.g.position.x-hb.translation().x,0,c.g.position.z-hb.translation().z);if(n.lengthSq()<1e-6)n.set(pre.x,0,pre.z);n.normalize();
   const ma=hitter.ph.m,mb=ph.m,ua=pre.x*n.x+pre.z*n.z,ub=v0.x*n.x+v0.z*n.z,e=.25;
   if(ua>ub){const ua2=(ma*ua+mb*ub-mb*e*(ua-ub))/(ma+mb),ub2=(ma*ua+mb*ub+ma*e*(ua-ub))/(ma+mb),hv=hb.linvel();
    hb.setLinvel({x:pre.x+(ua2-ua)*n.x,y:hv.y,z:pre.z+(ua2-ua)*n.z},true);ph.body.setLinvel({x:v0.x+(ub2-ub)*n.x,y:.5,z:v0.z+(ub2-ub)*n.z},true);
    ph.body.applyTorqueImpulse({x:rand(-1,1)*mb*.4,y:(Math.random()<.5?-1:1)*mb*(ua-ub)*.08,z:rand(-1,1)*mb*.4},true);
    const v=ph.body.linvel();ph.pre.x=v.x;ph.pre.z=v.z;const w=hb.linvel();hitter.ph.pre.x=w.x;hitter.ph.pre.z=w.z;}}
  return ph;
 }
 function wantDynamic(c){return !kinematicWanted(c);}
 // the vehicle controller: on your car, and on a car you left until it rolls to a stop
 const WHEELS=[[1,1],[-1,1],[1,-1],[-1,-1]];// [side, front(1)/back(-1)]
 function attachVehicle(c){
  const ph=c.ph;if(ph.vc)return ph.vc;const vc=world.createVehicleController(ph.body);
  vc.indexUpAxis=1;vc.setIndexForwardAxis=2;
  const r=c.t.r||.4,half=c.t.W/2-.24,rest=.32,sag=.07;
  for(const [s,f] of WHEELS){const i=vc.numWheels();vc.addWheel({x:s*half,y:r+rest-sag-.02,z:f*c.t.wb},{x:0,y:-1,z:0},{x:-1,y:0,z:0},rest,r);
   vc.setWheelSuspensionStiffness(i,34);vc.setWheelSuspensionCompression(i,2.6);vc.setWheelSuspensionRelaxation(i,3.2);vc.setWheelMaxSuspensionTravel(i,.26);vc.setWheelMaxSuspensionForce(i,ph.m*40);
   vc.setWheelFrictionSlip(i,f>0?3.2:3.0);vc.setWheelSideFrictionStiffness(i,1);}
  ph.vc=vc;ph.low.setEnabled(false);return vc;
 }
 function detachVehicle(c){const ph=c.ph;if(!ph?.vc)return;world.removeVehicleController(ph.vc);ph.vc=null;ph.low.setEnabled(true);}
 const topSpeed=c=>c.hero?34:c.type==='muscle'?31:c.type==='van'?21:c.cop?30:26;
 // your inputs, applied every substep
 function driveSub(c,inp,h){
  const ph=c.ph,b=ph.body,vc=ph.vc;if(!vc)return;
  const rot=b.rotation();qa.set(rot.x,rot.y,rot.z,rot.w);const fwd=va.set(0,0,1).applyQuaternion(qa),right=vb.set(-1,0,0).applyQuaternion(qa),up=vu.set(0,1,0).applyQuaternion(qa);
  const lv=b.linvel(),vf=lv.x*fwd.x+lv.y*fwd.y+lv.z*fwd.z,top=topSpeed(c),m=ph.m;
  let grounded=0;for(let i=0;i<4;i++)if(vc.wheelIsInContact(i))grounded++;
  const hand=!!inp.brake,thr=inp.throttle||0;let engine=0,brake=0;
  if(thr>0){if(vf<-1)brake=m*.12;else engine=m*13*thr*clamp(1-Math.max(0,vf)/top,0,1)**.6;}
  else if(thr<0){if(vf>1)brake=m*.24;else engine=vf>-9?-m*7*-thr:0;}
  else brake=m*(Math.abs(vf)<1.5?.05:.012);// rolling resistance; a car left alone settles to a stop
  const steerMax=clamp(.6-Math.abs(vf)/top*.42,.17,.6),want=(inp.steer||0)*-steerMax;ph.steer+=(want-ph.steer)*Math.min(1,h*9);
  for(let i=0;i<4;i++){const front=WHEELS[i][1]>0;
   vc.setWheelSteering(i,front?ph.steer:0);vc.setWheelEngineForce(i,engine*(front?.4:.6)/2);
   vc.setWheelBrake(i,(hand&&!front?m*.018:0)+brake/4);
   vc.setWheelSideFrictionStiffness(i,hand&&!front&&Math.abs(vf)>4?.32:1);vc.setWheelFrictionSlip(i,hand&&!front?1.6:front?3.2:3.0);}
  // arcade help: downforce with speed, roll and pitch damped on the ground, a soft pull back to upright, a yaw nudge
  // under the handbrake so the back steps out on purpose
  if(grounded){b.applyImpulse({x:-up.x*m*.009*vf*vf*h,y:-up.y*m*.009*vf*vf*h,z:-up.z*m*.009*vf*vf*h},true);
   const w=b.angvel(),wr=w.x*fwd.x+w.y*fwd.y+w.z*fwd.z,wp=w.x*right.x+w.y*right.y+w.z*right.z,kr=Math.min(1,h*7),kp=Math.min(1,h*4);
   b.setAngvel({x:w.x-fwd.x*wr*kr-right.x*wp*kp,y:w.y-fwd.y*wr*kr-right.y*wp*kp,z:w.z-fwd.z*wr*kr-right.z*wp*kp},true);
   if(hand&&Math.abs(vf)>5&&inp.steer)b.applyTorqueImpulse({x:0,y:-(inp.steer)*Math.sign(vf)*m*.8*h*clamp(Math.abs(vf)/12,0,1),z:0},true);}
  const tilt=vt.set(up.z,0,-up.x);// axis that turns `up` back toward world up (up x Y), scaled by how far it leans
  if(up.y>.15){const k=m*(grounded?6:2.5)*h;b.applyTorqueImpulse({x:tilt.x*k,y:0,z:tilt.z*k},true);}
  if(thr||inp.steer||hand)b.wakeUp();
 }
 const vc_=new T.Vector3(),vu=new T.Vector3(),vt=new T.Vector3();
 function settleSub(c){// a car nobody drives that still has its controller: brakes on until it stops
  const vc=c.ph.vc;for(let i=0;i<4;i++){vc.setWheelEngineForce(i,0);vc.setWheelSteering(i,0);vc.setWheelBrake(i,c.ph.m*.06);vc.setWheelSideFrictionStiffness(i,1);}
 }

 /* ------------------------------------------------------------ debris */
 const debrisBox=new Map();
 function addDebris(obj,{vx=0,vy=0,vz=0,sx=0,sz=0,kind='door'}={}){
  if(!ready)return null;
  let info=debrisBox.get(kind);if(!info){const r=obj.quaternion.clone();obj.quaternion.identity();obj.updateMatrixWorld(true);const bb=new T.Box3().setFromObject(obj),s=bb.getSize(new T.Vector3()),ctr=bb.getCenter(new T.Vector3()).sub(obj.position);obj.quaternion.copy(r);obj.updateMatrixWorld(true);
   info={h:{x:Math.max(.04,s.x/2),y:Math.max(.04,s.y/2),z:Math.max(.04,s.z/2)},c:ctr};debrisBox.set(kind,info);}
  const p=obj.position,q=obj.quaternion;
  const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,p.y,p.z).setRotation({x:q.x,y:q.y,z:q.z,w:q.w}).setLinvel(vx,vy,vz).setAngvel({x:sx,y:rand(-3,3),z:sz}).setLinearDamping(.15).setAngularDamping(.35));
  const col=world.createCollider(R.ColliderDesc.cuboid(info.h.x,info.h.y,info.h.z).setTranslation(info.c.x,info.c.y,info.c.z).setMass(kind==='tire'?18:24).setFriction(.75).setRestitution(kind==='tire'?.45:.25).setCollisionGroups(G_DEBRIS),body);
  const d={obj,body,col,pp:p.clone(),pq:q.clone(),cp:p.clone(),cq:q.clone()};debris.add(d);return d;
 }
 function dropDebris(d){if(!d||!debris.has(d))return;debris.delete(d);world.removeRigidBody(d.body);}

 /* ------------------------------------------------------------ the frame */
 // Is anything moving that can be pushed, or a car in the lanes close enough to something asleep to wake it?
 const REACH=7,near2=(x,z)=>{for(const c of cars)if(!c.ph.dyn){const p=c.g.position,dx=p.x-x,dz=p.z-z;if(dx*dx+dz*dz<REACH*REACH)return true;}return false;};
 function stirring(){
  if(flyers.size)return true;
  for(const c of cars)if(c.ph.dyn&&(!c.ph.body.isSleeping()||near2(c.x,c.z)))return true;
  for(const d of debris)if(!d.body.isSleeping()||near2(d.obj.position.x,d.obj.position.z))return true;
  return false;
 }
 let resting=false;
 function step(dt,list){
  if(!ready)return;const t0=performance.now();
  wallCheck-=dt;if(wallCheck<=0){wallCheck=1;syncWalls();}
  const you=o.player?.()||null;
  // every car gets a body; kinematic ones take this frame's pose from city-life
  for(const c of list){
   if(!c.ph){bodyFor(c,wantDynamic(c));}
   else if(!c.ph.dyn&&wantDynamic(c))makeDynamic(c);
   const ph=c.ph;if(Math.abs(ph.L-c.t.L)>.01||Math.abs(ph.W-c.t.W)>.01){const had=!!ph.vc;if(had)detachVehicle(c);colliders(c,ph);if(had)attachVehicle(c);}// the kit model arrived and changed the size
   const isYou=c===you;if(ph.player!==isYou){ph.player=isYou;ph.col.setCollisionGroups(isYou?G_PLAYER:G_CAR);ph.low.setCollisionGroups(isYou?G_PLAYER:G_CAR);ph.body.enableCcd(isYou);}
   if(ph.dyn){if(isYou&&!c.wreck){attachVehicle(c);ph.body.wakeUp();}else if(c.wreck&&ph.vc){detachVehicle(c);ph.body.setAngularDamping(.25);}}
   else{ph.pp.copy(ph.kp);ph.pq.copy(ph.kq);ph.kp.copy(c.g.position);ph.kq.copy(c.g.quaternion);}
  }
  acc+=dt;let n=Math.floor(acc/H);if(n>MAX_SUB){n=MAX_SUB;acc=H*n+Math.min(acc-H*n,H*.999);}acc-=n*H;alpha=clamp(acc/H,0,1);
  // Everything that can be pushed is asleep and no car is near it: the steps would change nothing, so none are taken.
  // Before the next one, the cars in the lanes are put where they have driven to since.
  if(n&&!stirring()){n=0;resting=true;}
  else if(resting&&n){resting=false;for(const c of cars){const ph=c.ph;if(!ph.dyn){ph.body.setTranslation(ph.pp,false);ph.body.setRotation(ph.pq,false);}}}
  for(let k=0;k<n;k++){
   const f=(k+1)/n;
   for(const c of cars){const ph=c.ph,b=ph.body;
    if(!ph.dyn){va.lerpVectors(ph.pp,ph.kp,f);qa.slerpQuaternions(ph.pq,ph.kq,f);b.setNextKinematicTranslation({x:va.x,y:va.y,z:va.z});b.setNextKinematicRotation({x:qa.x,y:qa.y,z:qa.z,w:qa.w});continue;}
    if(b.isSleeping())continue;const lv=b.linvel();ph.pre.x=lv.x;ph.pre.y=lv.y;ph.pre.z=lv.z;
    if(ph.vc){if(c===you&&!c.wreck)driveSub(c,o.input?.()||{},H);else settleSub(c);}}
   for(const c of cars){const ph=c.ph;if(ph.vc&&!ph.body.isSleeping())ph.vc.updateVehicle(H,undefined,G_WHEELS);}
   if(k===n-1){for(const c of cars)if(c.ph.dyn){c.ph.pp.copy(c.ph.cp);c.ph.pq.copy(c.ph.cq);}for(const d of debris){d.pp.copy(d.cp);d.pq.copy(d.cq);}}
   world.step();steps++;
   if(k===n-1)for(const c of cars)if(c.ph.dyn){const t=c.ph.body.translation(),r=c.ph.body.rotation();c.ph.cp.set(t.x,t.y,t.z);c.ph.cq.set(r.x,r.y,r.z,r.w);}
   if(k===n-1)for(const d of debris){const t=d.body.translation(),r=d.body.rotation();d.cp.set(t.x,t.y,t.z);d.cq.set(r.x,r.y,r.z,r.w);}
   impacts();
  }
  // read back: dynamic cars into city-life's numbers and their models; debris models
  for(const c of cars){const ph=c.ph;if(!ph.dyn)continue;
   va.lerpVectors(ph.pp,ph.cp,alpha);qa.slerpQuaternions(ph.pq,ph.cq,alpha);
   c.g.position.copy(va);c.g.quaternion.copy(qa);
   const fwd=vb.set(0,0,1).applyQuaternion(qa),lv=ph.body.linvel();
   c.x=va.x;c.z=va.z;c.y=va.y;c.yaw=Math.atan2(fwd.x,fwd.z);c.vx=lv.x;c.vz=lv.z;
   const h=Math.hypot(fwd.x,fwd.z)||1;c.v=(lv.x*fwd.x+lv.z*fwd.z)/h;c.slip=(lv.z*fwd.x-lv.x*fwd.z)/h;c.steer=ph.vc?-ph.steer:0;
   ph.up=vc_.set(0,1,0).applyQuaternion(qa).y;
   // on its roof or side and nearly still: set it back on its wheels (yours only; wrecks may lie as they fell)
   if(c===you&&!c.wreck){if(ph.up<.35&&Math.hypot(lv.x,lv.z)<3)ph.flipT+=dt;else ph.flipT=0;
    if(ph.flipT>1.4){ph.flipT=0;recover(c);}}
   if(va.y<groundAt(va.x,va.z)-4)recover(c);// fell through something: put it back on the road
   else if(B&&va.z>B.z1-.4){const b=ph.body,t=b.translation();b.setTranslation({x:t.x,y:t.y,z:B.z1-2.6},true);b.setLinvel({x:lv.x,y:lv.y,z:Math.min(0,lv.z)},true);ph.cp.z=ph.pp.z=B.z1-2.6;}// squeezed past the north edge (a kinematic car can do that): back this side of it
   if(lv.x*lv.x+lv.y*lv.y+lv.z*lv.z>45*45)ph.body.setLinvel({x:lv.x*.5,y:lv.y*.5,z:lv.z*.5},true);
  }
  for(const d of [...debris]){if(!d.body.isSleeping()){const v=d.body.linvel(),w=d.body.angvel(),t=d.body.translation();
    // a part pinched between a kinematic car and the ground can be shot out at any speed: cap it, and let one that
    // escapes the streets go
    if(t.y<groundAt(t.x,t.z)-3||t.x<AREA.x0||t.x>AREA.x1||t.z<AREA.z0||t.z>AREA.z1){dropDebris(d);d.obj.visible=false;continue;}
    const sp=Math.hypot(v.x,v.y,v.z);if(sp>16)d.body.setLinvel({x:v.x*16/sp,y:v.y*16/sp,z:v.z*16/sp},true);d.still=v.x*v.x+v.y*v.y+v.z*v.z<.06&&w.x*w.x+w.y*w.y+w.z*w.z<.2?(d.still||0)+dt:0;if(d.still>.8)d.body.sleep();}// a part rocking on an edge: let it rest
   va.lerpVectors(d.pp,d.cp,alpha);qa.slerpQuaternions(d.pq,d.cq,alpha);d.obj.position.copy(va);d.obj.quaternion.copy(qa);}
  readFlyers(dt);
  stepMs=stepMs*.9+(performance.now()-t0)*.1;
 }
 function recover(c){const b=c.ph.body,t=b.translation();const y=groundAt(t.x,t.z)+.6;qa.setFromAxisAngle(UP,c.yaw);
  b.setTranslation({x:t.x,y,z:t.z},true);b.setRotation({x:qa.x,y:qa.y,z:qa.z,w:qa.w},true);b.setLinvel({x:0,y:0,z:0},true);b.setAngvel({x:0,y:0,z:0},true);
  c.ph.cp.set(t.x,y,t.z);c.ph.pp.copy(c.ph.cp);c.ph.cq.copy(qa);c.ph.pq.copy(qa);onRecover(c);}
 // a sudden change of a dynamic car's speed along the ground is a crash: tell city-life who it hit and how hard
 function impacts(){
  for(const c of cars){const ph=c.ph;if(!ph.dyn||ph.body.isSleeping())continue;const lv=ph.body.linvel(),dv=Math.hypot(lv.x-ph.pre.x,lv.z-ph.pre.z);
   if(dv<2.5)continue;let other=null,edge=false;
   for(const col of [ph.col,ph.low])if(!other)world.contactPairsWith(col,c2=>{if(other)return;const oc=owners.get(c2.handle);if(bounds.has(c2.handle))edge=true;else if(oc&&oc!==c)world.contactPair(col,c2,m=>{if(m.numContacts()>0)other=oc;});});
   onImpact(c,other,dv,edge);}// edge: it met an invisible drive limit, not something you can see
 }
 // an explosion: everything dynamic within reach is thrown out and up, and spun
 function blast(x,z,radius,power=1){
  if(!ready)return;
  const kick=(b,m,bx,by,bz,isCar)=>{const dx=bx-x,dz=bz-z,d=Math.hypot(dx,dz);if(d>radius*1.25)return;const k=clamp(1-d/(radius*1.25),0,1)*power,ux=d>.2?dx/d:rand(-.3,.3),uz=d>.2?dz/d:rand(-.3,.3);
   b.applyImpulse({x:ux*m*(isCar?5:8)*k,y:m*(isCar?4.2:6)*k+m*1.2,z:uz*m*(isCar?5:8)*k},true);b.applyTorqueImpulse({x:rand(-1,1)*m*(isCar?1.2:.4)*k,y:rand(-1,1)*m*(isCar?.6:.2)*k,z:rand(-1,1)*m*(isCar?1.2:.4)*k},true);};
  for(const c of cars){const ph=c.ph;if(!ph.dyn)continue;const t=ph.body.translation();kick(ph.body,ph.m,t.x,t.y,t.z,true);}
  for(const d of debris){const t=d.body.translation();kick(d.body,d.body.mass(),t.x,t.y,t.z,false);}
 }

 /* ------------------------------------------------------------ people knocked flying */
 // A person thrown by a car or a blast flies as a capsule: walls stop them and the ground rolls them, then city-life
 // takes them back where they came to rest (down, or dead).
 const flyers=new Set(),eu=new T.Euler();
 function fling(p,f){
  if(!ready)return null;const y=groundAt(p.x,p.z)+Math.max(0,p.y||0)+.9;qa.setFromEuler(eu.set(0,p.yaw||0,0));
  const hv=Math.hypot(f.vx,f.vz)||1,tum=f.tumble||4;
  const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x,y,p.z).setRotation({x:qa.x,y:qa.y,z:qa.z,w:qa.w}).setLinvel(f.vx,f.vy,f.vz)
   .setAngvel({x:f.vz/hv*tum,y:f.spin||0,z:-f.vx/hv*tum}).setLinearDamping(.05).setAngularDamping(.8).setCcdEnabled(true));
  const col=world.createCollider(R.ColliderDesc.capsule(.55,.25).setMass(70).setFriction(.9).setRestitution(.15).setCollisionGroups(G_FLYER),body);
  const h={p,body,col,age:0,done:false};flyers.add(h);return h;
 }
 function release(h){if(!h||!flyers.has(h))return;flyers.delete(h);world.removeRigidBody(h.body);}
 function readFlyers(dt){
  for(const h of flyers){if(h.done)continue;h.age+=dt;const b=h.body,t=b.translation(),r=b.rotation(),v=b.linvel(),p=h.p;
   if(t.x<AREA.x0||t.x>AREA.x1||t.z<AREA.z0||t.z>AREA.z1||t.y<groundAt(t.x,t.z)-3){h.done=true;continue;}
   const sp=Math.hypot(v.x,v.y,v.z);if(sp>30)b.setLinvel({x:v.x*30/sp,y:v.y*30/sp,z:v.z*30/sp},true);
   qa.set(r.x,r.y,r.z,r.w);const fw=va.set(0,0,1).applyQuaternion(qa),up=vb.set(0,1,0).applyQuaternion(qa);
   p.x=t.x;p.z=t.z;p.y=Math.max(0,t.y-groundAt(t.x,t.z)-.9);
   const yaw=Math.atan2(fw.x,fw.z);p.yaw=yaw;p.pitch=Math.atan2(up.x*Math.sin(yaw)+up.z*Math.cos(yaw),up.y);
   if((h.age>.5&&sp<.9)||h.age>5||b.isSleeping())h.done=true;}
 }

 load();
 return {
  get ready(){return ready;},get failed(){return failed;},
  owns:c=>!!(ready&&c.ph?.dyn),
  free:(c,hitter=null)=>ready?makeDynamic(c,hitter):null,
  remove:c=>{if(ready)dropBody(c);},
  resting:c=>!!(c.ph?.dyn&&c.ph.body.isSleeping()&&(c.ph.up??1)>.92),
  slow(c,k){if(!c.ph?.dyn)return;const b=c.ph.body,v=b.linvel();b.setLinvel({x:v.x*k,y:v.y,z:v.z*k},true);},
  place(c,x,z,yaw){if(!c.ph?.dyn)return false;qa.setFromAxisAngle(UP,yaw);const y=groundAt(x,z)+.05;c.ph.body.setTranslation({x,y,z},true);c.ph.body.setRotation({x:qa.x,y:qa.y,z:qa.z,w:qa.w},true);c.ph.body.setLinvel({x:0,y:0,z:0},true);c.ph.body.setAngvel({x:0,y:0,z:0},true);c.ph.cp.set(x,y,z);c.ph.pp.copy(c.ph.cp);c.ph.cq.copy(qa);c.ph.pq.copy(qa);return true;},// debug and tests
  step,blast,debris:addDebris,dropDebris,fling,release,
  inspect:()=>({ready,failed,bodies:world?world.bodies.len():0,colliders:world?world.colliders.len():0,cars:cars.size,dynamic:[...cars].filter(c=>c.ph.dyn).length,awake:[...cars].filter(c=>c.ph.dyn&&!c.ph.body.isSleeping()).length,debris:debris.size,debrisAwake:[...debris].filter(d=>!d.body.isSleeping()).length,steps,ms:+stepMs.toFixed(2)}),
  get world(){return world;},get R(){return R;}
 };
};
