'use strict';
// Parkour: a vertical world and the moves to get around it.
//
// The world is the district's box colliders, each with a height (night-district.js walls: [x, z, w, d, height]),
// plus its walkable surfaces (roofs) and crate staircases. Everything is an axis-aligned box, so floors, walls and
// ledges are answered exactly with a little arithmetic instead of raycasts.
//
// Moves (first person, Mirror's Edge; climbing after the MIT-licensed Dynamic Parkour System by Eric Canela, rebuilt
// for this procedural, box-based world):
//   wall-run   jump alongside a tall wall while running: you run along it; jump again to kick off.
//   scramble   jump straight at a wall too tall to grab: you run up it and grab the top if it is in reach.
//   grab       in the air, moving into a ledge within reach: holding W climbs straight up, else you hang.
//   hang       A / D shimmy along the ledge, W or Space climbs up, S or C drops; Space + A / D leaps to a ledge to that
//              side, Space + S kicks off backwards (to a ledge behind you, if there is one).
//   climb      a wall too tall to reach the top of: keep holding W at the top of a scramble and you take hold of it and
//              climb, hand over hand, as far as the wall goes. W / S up and down, A / D along it and round its corners,
//              Shift climbs faster, Space leaps to the next hold (up, or to the A / D side), Space + S (or looking away
//              from the wall) kicks off it, C lets go. S from a hang climbs down the wall under the ledge.
//   faith      off a height with a leaf cart below and ahead (parkour-grips.js `hay`): the fall is carried into it, unhurt.
//   drop       walk off an edge holding C and you catch it and hang.
//   leap       jump towards a ledge or roof across a gap and the jump is guided onto it (jump prediction).
//   roll       press C just before landing from a height to roll out of it at speed; land hard without it and you
//              stagger (and in the match, a long fall hurts).
//
// Host hooks (app.js): createParkour({T, walls:()=>[...], surfaces:()=>[...], ground(x,z), player:{pos, aim, vel,
//   motion, keys, crouchHeld(), sway, footsteps, surface(), requestDraw, onFall(damage)}})
(function(root){
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>t*t*(3-2*t);
 const EYE=1.75,STEP=.45,REACH=2.25,MANTLE=1.35,HANG_EYE=.3;
 root.createParkour=function({T,walls,surfaces,ground,player,freerun=false,revision=()=>null,assist=()=>true}){// assist: jump assist on (a player setting; the server keeps the default)
  const P=player,up=new T.Vector3(0,1,0);
  let lastUpdateTick=null;
  const codec=()=>root.createMovementStateCodec({T,boxes:()=>{refresh();return boxes;},fields:()=>{refresh();return fields;}});
  // Momentum from player-movement.js (0..1) and the wall-jump chain since the last landing.
  let mom=0,chain=0,bonus=0,dropAt=null,airAssists=0,airAssistAt=-9;/* (air assists: a debug count only, not in the snapshot) */const CHAIN_MAX=6;
  let boxes=[],fields=[],sig='',state=null,cool={wallrun:0,grab:0,walljump:0,grip:0,auto:0,climb:0},crouchAt=-9,clock=0,lean=0,fov=0,lift=0,stats={wallruns:0,scrambles:0,grabs:0,climbs:0,hangs:0,leaps:0,drops:0,rolls:0,hard:0,walljumps:0,grips:0,auto:0,wallclimbs:0,faiths:0,assists:0,descents:0},faith=null;

  const profile=()=>P.bodyDimensions?.()||root.playerBodyProfile?.(root.GardenPlayerCharacter)||{height:1.75,radius:.26,crouch:1.19};
  const clearance=root.createBodyClearance?.({boxes:()=>{refresh();return boxes;},fields:()=>{refresh();return fields;}});
  const bodyFits=(p,height=profile().height,radius=profile().radius)=>clearance?clearance.fits(p,height,radius):!solid(p.x,p.z,p.y,p.y+height,radius);
  const bodySweep=(a,b,height=profile().height,radius=profile().radius)=>clearance?clearance.fraction(a,b,height,radius):(bodyFits(b,height,radius)?1:0);
  const raycast=(o,d,n)=>clearance?.ray(o,d,n)||null;
  /* ---------------------------------------------------------------- world */
  let cells=new Map();const NONE=[];
  const boxesAt=(x,z,m)=>m>1?boxes:cells.get(Math.floor(x/4)*65536+Math.floor(z/4))||NONE;
  function refresh(){
   const w=walls()||[],s=surfaces()||[],gb=root.parkourGrips?.boxes||[],k=String(revision()??'legacy')+':'+w.length+':'+s.length+(gb.length?':g'+gb.length:'');if(k===sig)return;sig=k;
   boxes=w.map(([x,z,bw,bd,h=99,b=-1])=>({minX:x-bw/2,maxX:x+bw/2,minZ:z-bd/2,maxZ:z+bd/2,top:h,bottom:b,wall:true})) // b: a hole under it (blown through, night-district.js)
    .concat(s.filter(b=>!b.field).map(b=>({...b})),gb.map(b=>({...b})));
   // Measured rooftops of the building models (assets/roof-heights.js): 1 m height maps.
   fields=s.filter(b=>b.field).map(b=>({...b.field,foot:b.foot||null}));
   // A 4 m grid of the boxes (each listed 1 m beyond its edges), in their original order, for queries at a point.
   cells=new Map();for(const b of boxes){const x0=Math.floor((b.minX-1)/4),x1=Math.floor((b.maxX+1)/4),z0=Math.floor((b.minZ-1)/4),z1=Math.floor((b.maxZ+1)/4);
    for(let cx=x0;cx<=x1;cx++)for(let cz=z0;cz<=z1;cz++){const k=cx*65536+cz,list=cells.get(k);if(list)list.push(b);else cells.set(k,[b]);}}
  }
  function fieldH(F,x,z){const c=Math.floor((x-F.minX)/F.cell),r=Math.floor((z-F.minZ)/F.cell);if(c<0||r<0||c>=F.cols||r>=F.rows)return null;return F.h[r*F.cols+c];}
  const snap=d=>Math.abs(d.x)>Math.abs(d.z)?new T.Vector3(Math.sign(d.x),0,0):new T.Vector3(0,0,Math.sign(d.z));
  const inside=(b,x,z,m=0)=>x>b.minX-m&&x<b.maxX+m&&z>b.minZ-m&&z<b.maxZ+m;
  // Highest walkable top under (x, z) no higher than maxTop (the terrain counts too).
  function floorAt(x,z,maxTop=Infinity,m=.08){refresh();let f=ground(x,z);for(const b of boxesAt(x,z,m))if(b.top<=maxTop+1e-4&&b.top>f&&inside(b,x,z,m))f=b.top;
   for(const F of fields){const h=fieldH(F,x,z);if(h!=null&&h>0&&h<=maxTop+1e-4&&h>f)f=h;}return f;}
  function supportAt(x,z,maxTop=Infinity,radius=profile().radius){let h=floorAt(x,z,maxTop);for(const dx of [-radius,0,radius])for(const dz of [-radius,0,radius])h=Math.max(h,floorAt(x+dx,z+dz,maxTop));return h;}
  // Is there something solid at (x, z) between feet and head (anything taller than a step)?
  function solid(x,z,feet,head,m=.25){refresh();for(const b of boxesAt(x,z,m))if(inside(b,x,z,m)&&b.top>feet+STEP&&b.bottom<head)return b;
   // Once you are off the ground (on crates, walls or roofs) the measured building is solid wherever it stands taller
   // than you: its facade, and towers and domes up on the roof. At street level the layout walls keep doing the job,
   // so porches and doorways stay open.
   if(feet>ground(x,z)+.6)for(const F of fields)for(const [dx,dz] of [[0,0],[m,0],[-m,0],[0,m],[0,-m]]){const h=fieldH(F,x+dx,z+dz);if(h!=null&&h>feet+STEP)return {field:F,top:h};}
   return null;}
  // Outward face normal of box b seen from point p (axis-aligned).
  function faceNormal(b,p){const dx=p.x<b.minX?b.minX-p.x:p.x>b.maxX?p.x-b.maxX:0,dz=p.z<b.minZ?b.minZ-p.z:p.z>b.maxZ?p.z-b.maxZ:0;
   if(dx>=dz)return new T.Vector3(p.x<(b.minX+b.maxX)/2?-1:1,0,0);return new T.Vector3(0,0,p.z<(b.minZ+b.maxZ)/2?-1:1);}
  // Where a horizontal ray from p along dir first enters box b (t along dir), or null.
  function entry(b,p,dir){let t0=0,t1=Infinity;for(const [o,d,mn,mx] of [[p.x,dir.x,b.minX,b.maxX],[p.z,dir.z,b.minZ,b.maxZ]]){if(Math.abs(d)<1e-6){if(o<=mn||o>=mx)return null;continue;}let a=(mn-o)/d,c=(mx-o)/d;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>t1)return null;}return t0;}
  // A ledge ahead: the lowest box top between feet+minUp and feet+maxUp within `far` metres along dir, with room to
  // stand on it. Returns the grab point on its edge, the face normal, the top and a standing spot.
  function ledgeAhead(p,feet,dir,minUp,maxUp,far=1.1){
   refresh();let best=null;
   for(const b of boxes){if(inside(b,p.x,p.z)||b.top<feet+minUp||b.top>feet+maxUp)continue;const t=entry(b,p,dir);if(t==null||t>far)continue;
    const edge=p.clone().addScaledVector(dir,t);edge.y=b.top;const n=faceNormal(b,p.clone().addScaledVector(dir,t-.02));
    const stand=edge.clone().addScaledVector(n,-.45);if(!inside(b,stand.x,stand.z))continue;
    if(floorAt(stand.x,stand.z,b.top+.05)<b.top-.05)continue;if(!bodyFits(stand))continue;
    if(!best||b.top<best.top)best={box:b,point:edge,normal:n,top:b.top,stand,t};}
   // The measured rooftops: march along dir for a step up into reach (a roof edge, a ledge on the facade).
   for(const F of fields){let prev=fieldH(F,p.x,p.z)??-1;for(let k=.15;k<=far+.01;k+=.15){const q=p.clone().addScaledVector(dir,k),h=fieldH(F,q.x,q.z);if(h==null){prev=-1;continue;}
     if(h>=feet+minUp&&h<=feet+maxUp&&h-Math.max(prev,feet)>.3){const st=q.clone().addScaledVector(dir,.4),hs=fieldH(F,st.x,st.z);if(hs==null||Math.abs(hs-h)>.35)break;
      const point=p.clone().addScaledVector(dir,k-.08);point.y=h;const n=snap(dir).negate();const stand=st.clone();stand.y=h;if(!bodyFits(stand))break;
      if(!best||h<best.top)best={box:{field:F,top:h},point,normal:n,top:h,stand,t:k};break;}
     if(h>feet+maxUp)break;prev=h;}}
   return best;
  }
  // A tall wall beside you (side: 1 right, -1 left of `right`).
  function wallBeside(p,feet,right,side){refresh();const q=p.clone().addScaledVector(right,side*.62);
   for(const b of boxes)if(b.wall&&inside(b,q.x,q.z)&&b.top>feet+2&&b.bottom<=feet+.3){const n=faceNormal(b,p);if(Math.abs(n.dot(right))>.7)return {box:b,normal:n};}
   for(const F of fields){const h=fieldH(F,q.x,q.z),here=fieldH(F,p.x,p.z);if(h!=null&&h>feet+2&&(here==null||here<feet+.6))return {box:{field:F,top:h,wall:true},normal:snap(right.clone().multiplyScalar(-side))};}return null;}
  // How far the player stands from the face of the wall they run along (null for terrain walls with no face).
  function wallGap(s){const b=s.box,n=s.normal;if(!b||b.field||!n||b.minX===undefined)return null;
   const d=n.x>.5?P.pos.x-b.maxX:n.x<-.5?b.minX-P.pos.x:n.z>.5?P.pos.z-b.maxZ:n.z<-.5?b.minZ-P.pos.z:null;return d===null?null:Math.max(0,d);}
  function wallAhead(p,feet,dir){refresh();const q=p.clone().addScaledVector(dir,.6);for(const b of boxes)if(inside(b,q.x,q.z)&&b.top>feet+STEP&&b.bottom<=feet+1){const n=faceNormal(b,p);if(n.dot(dir)<-.6)return {box:b,normal:n,top:b.top};}
   for(const F of fields){const h=fieldH(F,q.x,q.z),here=fieldH(F,p.x,p.z);if(h!=null&&h>feet+STEP&&(here==null||here<feet+.6))return {box:{field:F,top:h},normal:snap(dir).negate(),top:h};}return null;}

  /* ---------------------------------------------------------------- helpers */
  const feetOf=()=>P.pos.y-EYE,hangFeet=top=>top-HANG_EYE-EYE;
  const flat=v=>{const d=v.clone();d.y=0;return d.lengthSq()>1e-6?d.normalize():d;};
  function view(){const f=flat(P.aim.clone().sub(P.pos));return {f,r:new T.Vector3().crossVectors(f,up)};}
  function wish(){const {f,r}=view(),k=P.keys,z=(k.has('w')||k.has('arrowup')?1:0)-(k.has('s')||k.has('arrowdown')?1:0),x=(k.has('d')||k.has('arrowright')?1:0)-(k.has('a')||k.has('arrowleft')?1:0);return {z,x,dir:f.clone().multiplyScalar(z).addScaledVector(r,x)};}
  // Move the player (and the look target with them) to a feet position.
  function place(x,feet,z){const d=new T.Vector3(x,feet+EYE,z).sub(P.pos);P.pos.add(d);P.aim.add(d);}
  // Leave a state into free motion: falling from where you are with this velocity.
  function release(vel=null,vy=0){const f=feetOf(),fl=floorAt(P.pos.x,P.pos.z,f+STEP);P.motion.set(Math.max(0,f-fl),vy);if(f<fl)place(P.pos.x,fl,P.pos.z);if(vel)P.vel.copy(vel);state=null;}
  function stand(){P.motion.reset();state=null;chain=0;}
  function safePlace(x,y,z){const from={x:P.pos.x,y:feetOf(),z:P.pos.z},to={x,y,z};
   if(bodySweep(from,to)<1){release(P.vel.clone().multiplyScalar(.5),0);cool.grab=clock+.35;return false;}
   place(x,y,z);return true;
  }

  /* ---------------------------------------------------------------- moves */
  function startHang(ledge,from='grab'){
   dropAt=null;
   const n=ledge.normal,tan=new T.Vector3(n.z,0,-n.x);state={kind:'hang',ledge:{...ledge,tangent:tan},t:0,from};
   P.motion.reset();P.vel.set(0,0,0);place(ledge.point.x+n.x*.38,hangFeet(ledge.top),ledge.point.z+n.z*.38);
   stats.hangs++;P.sway.bump(.45,0);P.footsteps?.land('stone',.35);P.requestDraw();
  }
  function startClimb(ledge,quick){
   const style=state?.kind==='pipe'?'ladderExit':null;dropAt=null;
   state={kind:'climb',t:0,dur:style?1.1:quick?.38:.72,from:P.pos.clone().setY(feetOf()),ledge,quick,style,entry:Math.hypot(P.vel.x,P.vel.z)};P.motion.reset();P.vel.set(0,0,0);stats.climbs++;P.footsteps?.land('stone',.3);P.requestDraw();
  }
  function startWarp(to,{dur,arc,then,ledge=null,action='leap'}){dropAt=null;state={kind:'warp',t:0,dur,arc,from:P.pos.clone().setY(feetOf()),to:to.clone(),then,ledge,action,entry:Math.hypot(P.vel.x,P.vel.z)};P.motion.reset();stats.leaps++;P.sway.bump(.35,0);P.requestDraw();}

  // Jump pressed. Returns true if parkour took it.
  function onJump({late=false}={}){
   const f=feetOf(),w=wish(),{f:fwd}=view(),air=P.motion.inspect().airborne&&!late;
   if(state&&['bar','pipe','rope','zip'].includes(state.kind)){if(state.t>.12)gripJump();return true;}
   if(state?.kind==='hang'){hangJump(w);return true;}
   if(state?.kind==='wallclimb'){wallClimbJump();return true;}
   if(state?.kind==='wallrun'){if(chain>=CHAIN_MAX)return true;const s=state;const v=s.tangent.clone().multiplyScalar(s.speed*.9).addScaledVector(s.normal,4.8+1.2*mom);state=null;release(v,(6.3+1.6*mom)*Math.pow(.94,chain));chain++;bonus+=.06;stats.walljumps++;cool.wallrun=clock+.2;cool.walljump=clock+.15;P.sway.bump(.5,s.side);P.footsteps?.step(P.surface(),7);return true;}
   if(state)return true;if(air)return wallKick(f,w,fwd);
   {const hit=findGrip(true);if(hit){startGrip(hit);return true;}}
   const dir=w.dir.lengthSq()>.01?w.dir.clone().normalize():fwd;
   // A wall right in front: climb onto it if the top is in reach, else run up it.
   const wall=wallAhead(P.pos,f,dir);
   if(wall&&w.z>0){const ledge=ledgeAhead(P.pos,f,dir,STEP,REACH+.2,.9);if(ledge){startClimb(ledge,ledge.top-f<=MANTLE);return true;}
    if(wall.top>f+REACH){state={kind:'scramble',t:0,vy:5.2+2.4*mom,normal:wall.normal};P.motion.reset();stats.scrambles++;P.footsteps?.step(P.surface(),6);return true;}}
   // Jump prediction: across a gap to a roof or a ledge, guide the jump onto it.
   const speed=Math.hypot(P.vel.x,P.vel.z);
   if(speed>2.5&&w.z>0){const mid=P.pos.clone().addScaledVector(dir,1.3);if(floorAt(mid.x,mid.z,f+STEP)<f-.6){
    // The first thing to land on along a line: a roof, a ledge top or a plank across the gap (not the street below).
    const along=d0=>{for(let d=2;d<=6.5;d+=.5){const q=P.pos.clone().addScaledVector(d0,d),top=floorAt(q.x,q.z,f+REACH);
      if(top<f-4||top-ground(q.x,q.z)<.8)continue;
      if(top<=f+1){const q2=q.clone().addScaledVector(d0,.3);if(Math.abs(floorAt(q2.x,q2.z,f+REACH)-top)<.1)q.copy(q2);return bodyFits({x:q.x,y:top,z:q.z})?{d,q,top}:null;}
      const ledge=ledgeAhead(P.pos,f,d0,1,REACH+.4,d+.5);return ledge?{d,ledge}:null;}return null;};
    // Straight on first, then a little either side: a jump aimed roughly at a roof lands on it.
    for(const a of assist()?[0,.17,-.17,.34,-.34]:[0]){const d0=a?dir.clone().applyAxisAngle(up,a):dir,r=along(d0);if(!r)continue;
     const dur=clamp(r.d/Math.max(speed,4.5),.32,.9);if(a)stats.assists++;
     if(r.ledge){const L=r.ledge;startWarp(new T.Vector3(L.point.x+L.normal.x*.38,hangFeet(L.top),L.point.z+L.normal.z*.38),{dur,arc:.7,then:'hang',ledge:L});return true;}
     startWarp(new T.Vector3(r.q.x,r.top,r.q.z),{dur,arc:Math.max(.9,r.top-f+.9),then:'land'});return true;}}}
   return false;
  }
  /* ---------------------------------------------------------------- free running (one button, AC-style) */
  function autoRun(){
   const w=wish();if(w.z<=0)return false;const speed=Math.hypot(P.vel.x,P.vel.z);if(speed<2.2)return false;
   const f=feetOf(),dir=w.dir.lengthSq()>.01?w.dir.clone().normalize():view().f,go=k=>{cool.auto=clock+k;stats.auto++;return true;};
   // Something to get over in front, or a drop to leap across: the same moves as pressing jump.
   const wall=wallAhead(P.pos,f,dir),mid=P.pos.clone().addScaledVector(dir,.9);
   if((wall&&wall.top>f+STEP+.05||!P.crouchHeld()&&floorAt(mid.x,mid.z,f+STEP)<f-.6)&&onJump())return go(.4);
   // A tall wall alongside at a run: hop onto it, and air() takes it into a wall-run.
   if(speed>4.2&&clock>cool.wallrun){const {r}=view();for(const side of [1,-1]){const wb=wallBeside(P.pos,f,r,side);if(!wb)continue;
    const tan=new T.Vector3(wb.normal.z,0,-wb.normal.x);if(Math.abs(tan.dot(flat(P.vel)))>.6){P.motion.set(.02,4.2);return go(.6);}}}
   return false;
  }
  /* ---------------------------------------------------------------- bars, pipes, ropes (parkour-grips.js) */
  const BAR_EYE=.42,GRIP_REACH=.62,V=a=>new T.Vector3(a[0],a[1],a[2]),gripOf=id=>root.parkourGrips?.grips?.[id]||null;
  function findGrip(onlyPipes=false){const list=root.parkourGrips?.grips;if(!list)return null;const h=new T.Vector3(P.pos.x,P.pos.y+.4,P.pos.z),f=feetOf();let best=null,bd=1e9;
   for(const g of list){
    if(g.type==='bar'&&!onlyPipes){const a=V(g.a),ab=V(g.b).sub(a),t=clamp(h.clone().sub(a).dot(ab)/ab.lengthSq(),.06,.94),pt=a.clone().addScaledVector(ab,t),d=pt.distanceTo(h);if(d<GRIP_REACH&&h.y>pt.y-.35&&d<bd){bd=d;best={g,t};}}
    else if(g.type==='zip'){const a=V(g.a),ab=V(g.b).sub(a),t=clamp(h.clone().sub(a).dot(ab)/ab.lengthSq(),.02,.9),pt=a.clone().addScaledVector(ab,t),d=pt.distanceTo(h);if(d<GRIP_REACH+.2&&h.y>pt.y-.45&&d<bd){bd=d;best={g,t};}}
    else if(g.type==='pipe'){const d=Math.hypot(P.pos.x-g.x,P.pos.z-g.z);if(d<.75&&f<g.y1-1.05&&d<bd){bd=d;best={g,y:clamp(f,g.y0-.2,g.y1-1.05)};}}
    else if(g.type==='rope'&&!onlyPipes){const d=Math.hypot(P.pos.x-g.x,P.pos.z-g.z);if(d<.7&&h.y>g.top-g.len+.2&&h.y<g.top-.4&&d<bd){bd=d;best={g,s:clamp(g.top-h.y,.5,g.len-.1)};}}
   }
   return best;}
  function startGrip(hit){
   const g=hit.g,v=P.vel.clone().setY(0),groundEntry=!P.motion.inspect().airborne;dropAt=null;P.motion.reset();stats.grips++;P.sway.bump(.35,0);P.footsteps?.land('stone',.3);
   if(g.type==='bar'){const ab=V(g.b).sub(V(g.a)).setY(0).normalize(),n=new T.Vector3(ab.z,0,-ab.x);if(v.dot(n)<0)n.negate();state={kind:'bar',id:g.id,t:0,u:hit.t,n,ang:0,av:clamp(v.dot(n)/1.5,0,3.2)*(1+.25*mom),cReady:false};}
   else if(g.type==='zip'){const dir=V(g.b).sub(V(g.a)).normalize();state={kind:'zip',style:'bar',id:g.id,t:0,u:hit.t,sp:clamp(v.dot(dir)+2,2.5,9),cReady:false};P.footsteps?.whoosh?.(.4);}
   else if(g.type==='pipe'){state={kind:'pipe',id:g.id,t:0,y:hit.y,n:new T.Vector3(g.n[0],0,g.n[1]),step:0,cReady:false,groundEntry};P.vel.set(0,0,0);}
   else{const L=hit.s+.9;state={kind:'rope',id:g.id,t:0,s:hit.s,qx:0,qz:0,wx:clamp(v.x/L,-2.5,2.5),wz:clamp(v.z/L,-2.5,2.5),cReady:false};}
   P.vel.set(0,0,0);P.requestDraw();
  }
  function gripJump(){
   const s=state,g=gripOf(s.id),{f,r}=view(),w=wish(),k=1+.25*mom;let vel,vy;
   if(s.kind==='zip'){const d=V(g.b).sub(V(g.a)).normalize();vel=d.clone().setY(0).normalize().multiplyScalar(s.sp*.85).addScaledVector(f,1.2);vy=4.2+d.y*s.sp*.3;}
   else if(s.kind==='bar'){const L=1.5,tv=s.av*L;vel=s.n.clone().multiplyScalar(Math.cos(s.ang)*tv).addScaledVector(f,1.6);vy=Math.sin(s.ang)*tv+3.6;}
   else if(s.kind==='pipe'){vel=s.n.clone().multiplyScalar(4.2+1.2*mom).addScaledVector(r,w.x*2);vy=5.4+1.2*mom;}
   else{const L=s.s+.9;vel=new T.Vector3(s.wx*L,0,s.wz*L).addScaledVector(f,1.8);vy=4.6+Math.max(0,new T.Vector3(s.wx,0,s.wz).dot(f))*1.2;}
   vel.multiplyScalar(k);vy=Math.min(vy*k,7.5+1.5*mom);if(vel.length()>8+2*mom)vel.setLength(8+2*mom);state=null;release(vel,vy);chain=Math.min(CHAIN_MAX,chain+1);bonus+=.04;cool.grip=clock+.22;cool.grab=clock+.15;P.sway.bump(.45,0);P.footsteps?.step(P.surface(),6);P.requestDraw();
  }
  function letGo(){const s=state;state=null;const g=s.kind==='zip'?gripOf(s.id):null;release(s.kind==='pipe'?s.n.clone().multiplyScalar(.8):g?V(g.b).sub(V(g.a)).setY(0).normalize().multiplyScalar(s.sp*.8):new T.Vector3(),0);cool.grip=clock+.5;}
  function updateGrip(dt){
   const s=state,g=gripOf(s.id);if(!g){release(null,0);return;}const w=wish(),{f,r}=view();
   if(!P.crouchHeld())s.cReady=true;if(P.crouchHeld()&&s.cReady&&s.t>.2){letGo();return;}
   // Zip line: hang from the cable and slide down it, gathering speed with the fall and losing a little to drag; at the
   // low end you drop off running. Space jumps off, C lets go.
   if(s.kind==='zip'){
    const a=V(g.a),ab=V(g.b).sub(a),len=ab.length(),dir=ab.clone().divideScalar(len||1);
    s.sp=clamp(s.sp+(9.8*Math.max(.1,-dir.y)*1.6-.03*s.sp*s.sp)*dt,2,14);s.u+=s.sp*dt/(len||1);
    s.whir=(s.whir||0)+dt*s.sp;if(s.whir>6){s.whir=0;P.footsteps?.step('stone',2);}
    if(s.u>=.97){const v=dir.clone().setY(0).normalize().multiplyScalar(Math.min(s.sp*.75,7));state=null;release(v,1.5);cool.grip=clock+.6;P.footsteps?.land(P.surface(),.4);P.sway.bump(.35,0);return;}
    const pt=a.clone().addScaledVector(ab,s.u);
    // Near either end the legs are tucked up over the roof (no sweep there: the cable's own posts stand on it).
    // Over a roof (near either end) the legs lift clear of it; something higher than that in the way knocks you off.
    const fl=supportAt(pt.x,pt.z,pt.y-.3,profile().radius+.05);let feet=pt.y-BAR_EYE-.1-EYE;const tuck=feet<fl+.12;if(tuck)feet=fl+.12;
    if(tuck&&feet<=pt.y-EYE+.25)place(pt.x,feet,pt.z);
    else if(!safePlace(pt.x,feet,pt.z)){const v=dir.clone().setY(0).normalize().multiplyScalar(s.sp*.5);state=null;release(v,0);cool.grip=clock+.6;}
    return;
   }
   if(s.kind==='bar'){
    const a=V(g.a),b=V(g.b),ab=b.clone().sub(a);
    if(w.x){const dir=Math.sign(ab.clone().normalize().dot(r)*w.x);s.u=clamp(s.u+dir*1.3*dt/ab.length(),.06,.94);}
    // A pendulum about the bar; W / S pump it like a playground swing (toward where you face, or away).
    const L=1.5,face=Math.sign(f.dot(s.n))||1;let acc=-(15/L)*Math.sin(s.ang)-.3*s.av;
    // Holding W pumps in time with the swing (energy every half-swing, up to the bar's height); S brakes it.
    if(w.z>0)acc+=(4.2+1.8*mom)*(Math.abs(s.av)<.2?face:Math.sign(s.av))*(Math.abs(s.ang)<1.45?1:0);else if(w.z<0)acc-=s.av*2.4;
    s.av+=acc*dt;s.ang+=s.av*dt;if(Math.abs(s.ang)>1.65){s.ang=Math.sign(s.ang)*1.65;s.av*=-.2;}
    const pt=a.clone().addScaledVector(ab,s.u),x=pt.x+s.n.x*Math.sin(s.ang)*.75,z=pt.z+s.n.z*Math.sin(s.ang)*.75,eye=pt.y-BAR_EYE*Math.cos(s.ang);
    safePlace(x,eye-EYE,z);return;
   }
   if(s.kind==='pipe'){
    const up=w.z>0?1:w.z<0?-1:0,floor=floorAt(g.x+g.n[0]*.45,g.z+g.n[1]*.45,s.y+STEP);
    const previousY=s.y;
    s.y=clamp(s.y+up*(2.1+1.4*mom)*dt,Math.max(g.y0-.2,floor),g.y1-1.05);
    s.travelSpeed=dt>0?Math.abs(s.y-previousY)/dt:0;
    if(up){s.step+=dt;if(s.step>.32){s.step=0;P.footsteps?.step('stone',3);}}
    if(!safePlace(g.x+g.n[0]*.45,s.y,g.z+g.n[1]*.45))return;
    // At the top, climb over onto whatever the pipe runs up (the tower roof).
    if(up>0&&s.y>=g.y1-1.06){const ledge=ledgeAhead(P.pos,feetOf(),s.n.clone().negate(),.25,REACH+.4,1.4);if(ledge){startClimb(ledge,false);return;}}
    if(up<0&&s.y<=floor+.02){stand();return;}
    return;
   }
   // Rope: a two-axis pendulum from the anchor. W / S climb; Shift pumps toward where you look, A / D to the side.
   const previousLength=s.s;
   s.s=clamp(s.s-(w.z>0?1:w.z<0?-1:0)*(1.5+1*mom)*dt,.5,g.len-.1);
   s.travelSpeed=dt>0?Math.abs(s.s-previousLength)/dt:0;
   // Pumping adds energy along the chosen direction in time with the swing (from rest it starts toward that way).
   const L=s.s+.9,dirP=f.clone().multiplyScalar(P.keys.has('shift')?1:0).addScaledVector(r,w.x),pk=(3.6+1.6*mom)*(Math.hypot(s.qx,s.qz)<1.1?1:0);
   let px=0,pz=0;if(dirP.lengthSq()>.01){dirP.normalize();const along=s.wx*dirP.x+s.wz*dirP.z,sg=Math.abs(along)<.2?1:Math.sign(along);px=dirP.x*sg*pk;pz=dirP.z*sg*pk;}
   s.wx+=(-(15/L)*Math.sin(s.qx)-.22*s.wx+px)*dt;s.wz+=(-(15/L)*Math.sin(s.qz)-.22*s.wz+pz)*dt;
   s.qx=clamp(s.qx+s.wx*dt,-1.2,1.2);s.qz=clamp(s.qz+s.wz*dt,-1.2,1.2);
   const q=Math.min(1.3,Math.hypot(s.qx,s.qz)),hx=g.x+s.s*Math.sin(s.qx),hz=g.z+s.s*Math.sin(s.qz),hy=g.top-s.s*Math.cos(q);
   if(!safePlace(hx,hy-.42-EYE,hz))return;
   if(w.z<0&&s.s>=g.len-.11&&feetOf()-floorAt(P.pos.x,P.pos.z,feetOf()+STEP)<.6)letGo();
  }
  /* ---------------------------------------------------------------- free climbing (a wall taller than you can reach) */
  const CLIMB_TOP=60,stand0=()=>Math.max(.38,profile().radius+.07);
  // Is there building at this point? The layout's boxes anywhere; the measured models only above their
  // eaves: lower down, the space under an overhanging roof is open air the height map cannot tell from a wall.
  function massAt(x,y,z){for(const b of boxesAt(x,z,0))if(inside(b,x,z)&&b.bottom<=y&&b.top>y&&b.top<CLIMB_TOP)return true;
   for(const F of fields)if(y>(F.eave??3.2)){const h=fieldH(F,x,z);if(h!=null&&h>y&&h<CLIMB_TOP)return true;}return false;}
  // Distance from p to the wall's face, straight into it (against its normal n) at height y; null if there is none.
  function faceGap(x,y,z,n,far=1.3){if(massAt(x,y,z))return 0;for(let d=.1;d<=far+1e-6;d+=.1)if(massAt(x-n.x*d,y,z-n.z*d)){let a=d-.1,b=d;for(let i=0;i<5;i++){const m=(a+b)/2;if(massAt(x-n.x*m,y,z-n.z*m))b=m;else a=m;}return b;}return null;}
  function startWallClimb(n){
   refresh();const f=feetOf(),y=f+1.15,g=faceGap(P.pos.x,y,P.pos.z,n);if(g===null)return false;
   // Room for both hands: not a post or a pipe.
   for(const k of [-.2,.2])if(faceGap(P.pos.x+n.z*k,y,P.pos.z-n.x*k,n)===null)return false;
   dropAt=null;faith=null;state={kind:'wallclimb',t:0,normal:n.clone(),hop:0,hx:0,hy:0,step:0,up:0,side:0,moved:0,cReady:!P.crouchHeld(),turn:null};
   P.motion.reset();P.vel.set(0,0,0);stats.wallclimbs++;P.sway.bump(.25,0);P.footsteps?.land('stone',.3);P.requestDraw();return true;
  }
  function wallJumpOff(s){const {f,r}=view(),w=wish(),out=f.dot(s.normal)>.1?f.clone():s.normal.clone();
   const v=out.multiplyScalar(4.8+1.4*mom).addScaledVector(s.normal,1).addScaledVector(r,w.x*1.2);state=null;release(v,5.2+1.2*mom);chain=Math.min(CHAIN_MAX,chain+1);bonus+=.04;cool.climb=clock+.45;cool.grab=clock+.2;cool.walljump=clock+.18;P.sway.bump(.5,0);P.footsteps?.step(P.surface(),7);P.requestDraw();}
  // Space on the wall: a leap to the next hold up (or along), or off the wall when you pull back or look away from it.
  function wallClimbJump(){const s=state,w=wish();if(s.turn)return;
   if(w.z<0||view().f.dot(s.normal)>.35){wallJumpOff(s);return;}
   if(s.hop>0)return;const tan=new T.Vector3(s.normal.z,0,-s.normal.x),sd=w.x?Math.sign(w.x)*(tan.dot(view().r)>0?1:-1):0;
   s.hop=.42;s.hx=sd*5.2;s.hy=sd?(w.z>0?3.4:1.2):5.4+1.2*mom;P.sway.bump(.35,w.x);P.footsteps?.step('stone',6);P.requestDraw();}
  // The way over the top from here, when no plain ledge is in reach: an eave to reach out past, a sloping or stepped roof.
  // Straight up (from the wall, or from a little further out), then in over the edge to the first spot you can stand on.
  function topOut(f,n){
   const gap=faceGap(P.pos.x,f+.6,P.pos.z,n)??stand0(),r=profile().radius;
   for(const out of [0,.5,.9,1.3,1.7]){
    const x0=P.pos.x+n.x*out,z0=P.pos.z+n.z*out;if(out&&bodySweep({x:P.pos.x,y:f,z:P.pos.z},{x:x0,y:f,z:z0})<1)return null;
    for(const from of out?[.45,-.5]:[.45])for(let d=from;d<=(from>0?2.4:.4);d+=.15){/* inside the edge, else on the canopy overhead */const x=P.pos.x-n.x*(gap+d),z=P.pos.z-n.z*(gap+d),top=supportAt(x,z,f+REACH+.75,r);if(top<f+.25)continue;
     if(!bodyFits({x,y:top,z})||bodySweep({x:x0,y:f,z:z0},{x:x0,y:top+.02,z:z0})<1||bodySweep({x:x0,y:top+.02,z:z0},{x,y:top+.02,z})<1)continue;
     const at=fields.find(F=>Math.abs((fieldH(F,x,z)??-9)-top)<.01),box=at?{field:at,top}:boxes.find(b=>inside(b,x,z,r+.01)&&Math.abs(b.top-top)<.01)||(fields[0]&&{field:fields[0],top});if(!box)continue;
     const o=Math.max(.3,r+.04);return {box,point:new T.Vector3(x0-n.x*o,top,z0-n.z*o),normal:n.clone(),top,stand:new T.Vector3(x,top,z),t:out};}}
   return null;}
  function startTopOut(f,n){if(clock<(state.look||0))return false;state.look=clock+.2;const L=topOut(f,n);if(!L)return false;startClimb(L,false);if(L.t){state.out=true;state.dur=1;}return true;}
  function updateWallClimb(dt){
   const s=state,n=s.normal,w=wish(),f=feetOf(),tan=new T.Vector3(n.z,0,-n.x),off=stand0();s.moved=0;s.up=0;s.side=0;
   if(!P.crouchHeld())s.cReady=true;else if(s.cReady&&s.t>.15){cool.climb=clock+.6;cool.grab=clock+.5;dropAt=clock;release(n.clone().multiplyScalar(.9),0);return;}
   if(s.turn){// round a corner: out along the old face, then in to the new one
    const c=s.turn;c.t+=dt;const k=Math.min(1,c.t/.42),a=k<.5?c.from:c.via,b=k<.5?c.via:c.to,u=k<.5?k*2:k*2-1,x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u;
    if(!safePlace(x,f,z))return;s.side=c.side;s.moved=1.6;if(k>=1){s.normal=c.n.clone();s.turn=null;}return;}
   const quick=P.keys.has('shift');let vy=0,vx=0;
   if(s.hop>0){s.hop=Math.max(0,s.hop-dt);const k=s.hop/.42;vy=s.hy*k;vx=s.hx*k;}
   else{
    // Hand over hand: each reach pulls, then eases while the next hand goes up.
    const pull=1+.38*Math.sin(s.step*Math.PI*2);
    vy=w.z>0?(quick?2.7:1.75)*(1+.25*mom)*pull:w.z<0?-(quick?4.2:2.1)*pull:0;
    if(w.x)vx=Math.sign(w.x)*(tan.dot(view().r)>0?1:-1)*(quick?2.2:1.5)*(vy?.75:1)*pull;
   }
   const hopping=s.hop>0;
   if(vx){const sd=Math.sign(vx),nx=P.pos.x+tan.x*vx*dt,nz=P.pos.z+tan.z*vx*dt,y=f+1.15;
    const ahead=faceGap(P.pos.x+tan.x*sd*.02,y,P.pos.z+tan.z*sd*.02,tan.clone().multiplyScalar(-sd),off+.02);
    if(ahead!==null){// an inside corner: the wall ahead is the next one to climb
     const m=tan.clone().multiplyScalar(-sd);s.normal=m;s.hop=0;s.side=sd;return;}
    if(faceGap(nx+tan.x*sd*.16,y,nz+tan.z*sd*.16,n)===null){// an outside corner
     const m=tan.clone().multiplyScalar(sd),via=P.pos.clone().addScaledVector(m,off+.2),to=via.clone().addScaledVector(n,-(off+.34));
     const g=faceGap(to.x,y,to.z,m);
     if(g!==null&&g<1.1){to.addScaledVector(m,off-g);if(bodySweep({x:P.pos.x,y:f,z:P.pos.z},{x:via.x,y:f,z:via.z})>=1&&bodySweep({x:via.x,y:f,z:via.z},{x:to.x,y:f,z:to.z})>=1){s.turn={t:0,from:P.pos.clone(),via,to,n:m,side:sd};s.hop=0;return;}}
     vx=0;s.hop=0;}
    else if(bodySweep({x:P.pos.x,y:f,z:P.pos.z},{x:nx,y:f,z:nz})<1){vx=0;}
    else{place(nx,f,nz);s.side=sd;s.moved=Math.abs(vx);}}
   if(vy){const ny=f+vy*dt,p=P.pos;
    if(vy>0){
     // The top within reach: over it, the run carrying on.
     const L=ledgeAhead(p,f,n.clone().negate(),.25,1.75,1.4);if(L&&L.normal.dot(n)>.7&&faceGap(p.x,L.top+.35,p.z,n,.95)===null){const o=Math.max(.3,profile().radius+.04),x=L.point.x+L.normal.x*o,z=L.point.z+L.normal.z*o;
      if(bodySweep({x:p.x,y:f,z:p.z},{x,y:f,z})>=1&&bodySweep({x,y:f,z},{x,y:L.top,z})>=1){startClimb(L,L.top-f<=MANTLE);return;}
      if(startTopOut(f,n))return;}
     if(bodySweep({x:p.x,y:f,z:p.z},{x:p.x,y:ny,z:p.z})<1){s.hop=0;if(startTopOut(f,n))return;vy=0;}
     else if(faceGap(p.x,ny+1.15,p.z,n)===null){s.hop=0;if(startTopOut(f,n))return;vy=0;}
    }else{const floor=supportAt(p.x,p.z,f+.1);
     if(ny<=floor+.02){place(p.x,floor,p.z);stand();cool.climb=clock+.4;return;}
     // Parkour down: near the bottom you push off and drop the last of it, landing ready to run.
     if(f-floor<1.9&&f-floor>.7&&s.t>.3){stats.descents++;cool.climb=clock+.6;cool.grab=clock+.5;dropAt=clock;release(n.clone().multiplyScalar(1.6),0);P.sway.bump(.2,0);return;}
     if(bodySweep({x:p.x,y:f,z:p.z},{x:p.x,y:ny,z:p.z})<1||faceGap(p.x,ny+1.15,p.z,n)===null)vy=0;}
    if(vy){place(p.x,ny,p.z);s.up=Math.sign(vy);s.moved=Math.max(s.moved,Math.abs(vy));}}
   // Keep to the face where it steps in and out (bays, buttresses, the measured models).
   {const g=faceGap(P.pos.x,feetOf()+1.15,P.pos.z,n);if(g===null){release(null,0);cool.climb=clock+.3;return;}
    const d=clamp(g-off,-3*dt,3*dt);if(Math.abs(d)>1e-3){const x=P.pos.x-n.x*d,z=P.pos.z-n.z*d,y=feetOf();if(bodySweep({x:P.pos.x,y,z:P.pos.z},{x,y,z})>=1)place(x,y,z);}}
   if(s.moved&&!hopping){const was=s.step;s.step+=dt*(quick?1.9:1.35);if(Math.floor(s.step*2)!==Math.floor(was*2)){P.footsteps?.step('stone',quick?4:3);P.sway.bump(.05,Math.floor(s.step*2)%2?1:-1);}if(s.step>=1)s.step-=1;}
   P.vel.set(0,0,0);
  }
  // Where each hand holds the wall: it stays planted while the body passes it, then goes on to the next hold.
  function climbHands(s){const n=s.normal,tan=new T.Vector3(n.z,0,-n.x),f=feetOf(),g=faceGap(P.pos.x,f+1.5,P.pos.z,n)??stand0(),L=.62,M=.3,along=P.pos.x*tan.x+P.pos.z*tan.z;
   const hold=(v,len,ph)=>{const u=v/len+ph,k=Math.floor(u),r=u-k;return (k+smooth(clamp((r-.62)/.38,0,1))-ph)*len-v;};
   return [1,-1].map((sd,i)=>{const dy=hold(f,L,i*.5),da=hold(along,M,i*.5);return new T.Vector3(P.pos.x-n.x*(g-.07)+tan.x*(sd*.2+da+M*.25),f+EYE+.36+dy,P.pos.z-n.z*(g-.07)+tan.z*(sd*.2+da+M*.25));});}
  /* ---------------------------------------------------------------- leap of faith */
  // Falling from a height with a leaf cart ahead and below: the fall is carried into it. Only ever into a cart the jump
  // could have reached, in the direction you are already going.
  const pileAt=(x,z,m=0)=>{for(const h of root.parkourGrips?.hay||[])if(Math.abs(x-h.x)<h.w/2+m&&Math.abs(z-h.z)<h.d/2+m)return h;return null;};
  // Narrow footing (a plank, a beam, a wall top): ground falls away on both sides within half a metre.
  function narrow(x,z,feet){const top=floorAt(x,z,feet+.1);if(Math.abs(top-feet)>.12||top-ground(x,z)<1.2)return false;
   for(const b of boxesAt(x,z,0))if(b.walk&&inside(b,x,z,.05)&&Math.abs(b.top-feet)<.12)return true;
   const low=(dx,dz)=>floorAt(x+dx,z+dz,feet+.1)<feet-1.2;return low(.5,0)&&low(-.5,0)||low(0,.5)&&low(0,-.5);}
  // Walking a timber walkway (parkour-grips.js walks): moving roughly along it, your steps keep to its middle, as a
  // freerunner's do on a beam. Returns the wished velocity bent along the plank, or null where there is no plank.
  function beamPull(x,z,feet,vx,vz){const sp=Math.hypot(vx,vz);if(sp<.3)return null;let best=null;
   for(const w of root.parkourGrips?.walks||[]){const dx=w[3]-w[0],dz=w[5]-w[2],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,t=(x-w[0])*ux+(z-w[2])*uz;if(t<-.3||t>L+.3)continue;
    const off=(x-w[0])*-uz+(z-w[2])*ux;if(Math.abs(off)>.45)continue;const y=w[1]+(w[4]-w[1])*clamp(t/L,0,1);if(Math.abs(y-feet)>.6)continue;if(!best||Math.abs(off)<Math.abs(best.off))best={ux,uz,off};}
   if(!best)return null;const along=(vx*best.ux+vz*best.uz)/sp;if(Math.abs(along)<.6)return null;// stepping off on purpose
   const s=Math.sign(along),side=clamp(-best.off*3,-.6,.6)*sp;return {x:best.ux*s*sp+-best.uz*side,z:best.uz*s*sp+best.ux*side};}
  // A wall alongside a run, close enough to put a hand on: its side, outward normal and distance.
  function skim(){if(state)return null;const v=P.vel,sp=Math.hypot(v.x,v.z);if(sp<4)return null;const f=feetOf(),ux=v.x/sp,uz=v.z/sp;
   for(const side of [1,-1]){const rx=-uz*side,rz=ux*side;for(let d=.42;d<=.8;d+=.12){const x=P.pos.x+rx*d+ux*.25,z=P.pos.z+rz*d+uz*.25;if(solid(x,z,f+1,f+1.5,.05))return {side,normal:[-rx,-rz],wall:d};}}
   return null;}
  function stepFaith(mv){
   const f=feetOf();if(mv.velocity>.5)return;
   if(!faith){const v=P.vel,sp=Math.hypot(v.x,v.z),dir=sp>.8?flat(v):view().f;let best=null,bd=1e9;
    for(const h of root.parkourGrips?.hay||[]){const dx=h.x-P.pos.x,dz=h.z-P.pos.z,d=Math.hypot(dx,dz),drop=f-h.top;if(drop<3||d>13||d>1&&(dx*dir.x+dz*dir.z)/d<.5)continue;
     const t=(mv.velocity+Math.sqrt(mv.velocity*mv.velocity+2*21.75*drop))/21.75;if(d/t>Math.max(8.5,sp+2))continue;
     const to={x:h.x,y:f,z:h.z};if(bodySweep({x:P.pos.x,y:f,z:P.pos.z},to)<1)continue;if(d<bd){bd=d;best=h;}}
    if(!best)return;faith={x:best.x,z:best.z,top:best.top,t:0};stats.faiths++;P.sway.bump(.3,0);}
   const drop=Math.max(.05,f-faith.top),t=Math.max(.06,(mv.velocity+Math.sqrt(mv.velocity*mv.velocity+2*21.75*drop))/21.75),dx=faith.x-P.pos.x,dz=faith.z-P.pos.z,d=Math.hypot(dx,dz),want=Math.min(d/t,11);
   if(d>1e-3)P.vel.set(dx/d*want,0,dz/d*want);
  }
  function ropePose(){const s=state;if(s?.kind!=='rope')return null;return {id:s.id,dx:Math.sin(s.qx),dz:Math.sin(s.qz)};}

  // Wall jump: in the air against a wall, kick off it; chains wall to wall until you land (each kick a little weaker).
  function wallKick(f,w,fwd){
   if(clock<cool.walljump||chain>=CHAIN_MAX)return false;
   const v=P.vel,dir=Math.hypot(v.x,v.z)>.8?flat(v):w.dir.lengthSq()>.01?w.dir.clone().normalize():fwd,{r}=view();
   let wall=wallAhead(P.pos,f,dir);if(wall&&wall.top<f+.8)wall=null;
   if(!wall)for(const side of [1,-1]){const b=wallBeside(P.pos,f,r,side);if(b){wall=b;break;}}
   if(!wall)return false;
   const n=wall.normal,out=v.clone().setY(0),into=out.dot(n);if(into<0)out.addScaledVector(n,-into);
   out.multiplyScalar(.85).addScaledVector(n,4.8+1.5*mom);
   const h=P.motion.inspect().height;P.motion.set(h,(6+1.4*mom)*Math.pow(.92,chain));P.vel.copy(out);
   chain++;bonus+=.05;stats.walljumps++;cool.walljump=clock+.18;cool.wallrun=clock+.12;
   P.sway.bump(.55,Math.sign(n.dot(r))||0);P.footsteps?.step(P.surface(),7);P.requestDraw();return true;
  }
  function hangJump(w){
   const L=state.ledge;
   if(w.x){// leap sideways to a ledge along the wall (or another wall at a similar height)
    const s=Math.sign(w.x)*(L.tangent.dot(view().r)>0?1:-1),dir=L.tangent.clone().multiplyScalar(s);
    for(let d=1;d<=3.6;d+=.2){const q=L.point.clone().addScaledVector(dir,d).addScaledVector(L.normal,-.12);refresh();
     for(const b of boxes)if(b!==L.box&&inside(b,q.x,q.z)&&Math.abs(b.top-L.top)<1.6){
      const pt=new T.Vector3(q.x,b.top,q.z).addScaledVector(L.normal,.12);const ledge={box:b,point:pt,normal:L.normal.clone(),top:b.top,stand:pt.clone().addScaledVector(L.normal,-.45)};
      startWarp(new T.Vector3(pt.x+L.normal.x*.38,hangFeet(b.top),pt.z+L.normal.z*.38),{dur:.56,arc:.5,then:'hang',ledge,action:w.x<0?'hopLeft':'hopRight'});return;}}
    P.sway.bump(.2,s);return;}
   if(w.z<0){// kick off backwards, onto a ledge or roof behind you if there is one
    const back=L.normal.clone(),f=feetOf(),ledge=ledgeAhead(P.pos,f,back,-1,1.8,5);
    if(ledge){startWarp(new T.Vector3(ledge.point.x+ledge.normal.x*.38,hangFeet(ledge.top),ledge.point.z+ledge.normal.z*.38),{dur:.55,arc:1,then:'hang',ledge});return;}
    state=null;release(back.multiplyScalar(4.6),4.2);return;}
   // Space + forward reaches the next handhold when one is above the current ledge.
   // The same swept, collision-checked path is used by the client and server.
   if(w.z>0){const f=feetOf(),upper=ledgeAhead(P.pos,f,L.normal.clone().negate(),L.top-f+.4,L.top-f+1.6,1.2);
    if(upper){const to=new T.Vector3(upper.point.x+upper.normal.x*.38,hangFeet(upper.top),upper.point.z+upper.normal.z*.38);
     if(bodyFits(to)){startWarp(to,{dur:.65,arc:.35,then:'hang',ledge:upper,action:'hopUp'});return;}}}
   tryClimb();
  }
  function tryClimb(){const L=state.ledge;if(!bodyFits(L.stand)){P.sway.bump(.15,0);return;}startClimb(L,false);}

  // Every frame in the air (outside a state): grab ledges, start wall-runs.
  function air(dt){
   if(state)return;if(clock>cool.grip){const hit=findGrip();if(hit){startGrip(hit);return;}}
   const f=feetOf(),w=wish(),v=P.vel,speed=Math.hypot(v.x,v.z),mv=P.motion.inspect();
   if(faith)faith.t+=dt;stepFaith(mv);if(faith)return;
   const dir=speed>.8?flat(v):view().f;
   // Grab: moving into a ledge that the hands can reach.
   if(clock>cool.grab&&(w.z>0||speed>2)){const reach=REACH+(mv.velocity<0?.25:0),lookDir=view().f;let ledge=ledgeAhead(P.pos,f,dir,.25,reach,.75);if(!ledge&&w.z>0&&lookDir.dot(dir)<.98)ledge=ledgeAhead(P.pos,f,lookDir,.25,reach,.75);
    if(ledge&&!(ledge.top-f<MANTLE&&mv.velocity>2)){stats.grabs++;cool.grab=clock+.4;if(ledge.top-f<=MANTLE||w.z>0)startClimb(ledge,ledge.top-f<=MANTLE);else startHang(ledge);return;}}
   // Wall-run: holding forward at speed with a tall wall beside you, running roughly along it.
   if(clock>cool.wallrun&&w.z>0&&speed>4.2){const {r}=view();for(const side of [1,-1]){const wall=wallBeside(P.pos,f,r,side);if(!wall)continue;
    const tan=new T.Vector3(wall.normal.z,0,-wall.normal.x);if(tan.dot(v)<0)tan.negate();if(tan.dot(flat(v))<.6)continue;
    state={kind:'wallrun',t:0,normal:wall.normal,tangent:tan,speed:Math.max(speed,6.2),vy:freerun?clamp(mv.velocity*.32+1.1,.65,2.65):Math.max(1.6,mv.velocity*.5+1.6),side,box:wall.box,step:0};P.motion.reset();stats.wallruns++;P.sway.bump(.3,side);P.footsteps?.step(P.surface(),7);return;}}
   // Free climbing: sprint held into the face of a wall, out of a jump or a fall, and you take hold of it.
   if(clock>cool.climb&&w.z>0&&P.keys.has('shift')&&mv.velocity<3){const wall=wallAhead(P.pos,f,view().f);if(wall&&wall.top>f+REACH&&wall.normal.dot(view().f)<-.7)startWallClimb(wall.normal);}
   if(!state)airAssist(dt,mv);
  }
  // Jump assist in the air: an arc that would come down in a gap, just short of or beside a roof, a ledge top or a
  // plank you were plainly going for, is bent onto it (only a little, and never past what the jump could reach). Pulling
  // back or holding C (going down) leaves the jump alone. Nothing is kept between frames: it is worked out afresh.
  function airAssist(dt,mv){
   const v=P.vel,sp=Math.hypot(v.x,v.z),w=wish();if(sp<2.2||w.z<0||P.crouchHeld()||!assist())return;
   const f=feetOf(),G=P.motion.gravityAt||(u=>u>1.3?15:u>-1.3?9:21.75),ys=[];
   let x=P.pos.x,z=P.pos.z,y=f,vy=mv.velocity,land=null;
   for(let i=1;i<=42;i++){const h=1/30,g=G(vy);y+=vy*h-g*h*h/2;vy-=g*h;x+=v.x*h;z+=v.z*h;ys.push({t:i*h,y,vy});if(!land&&vy<0){const fl=floorAt(x,z,y+.05);if(y<=fl)land={x,z,top:fl};}}
   if(!land||land.top>f-1.2)return;// comes down about where it took off: nothing to mend
   const ux=v.x/sp,uz=v.z/sp;let best=null,bd=1e9;
   for(let a=-.8;a<=1.61;a+=.4)for(let b=-1.2;b<=1.21;b+=.4){const cx=land.x+ux*a-uz*b,cz=land.z+uz*a+ux*b,top=floorAt(cx,cz,f+.3);
    if(!(top>land.top+1.2)||top<f-3.5||top-ground(cx,cz)<.8)continue;
    const s=ys.find(s=>s.vy<0&&s.y<=top+.15);if(!s)continue;const D=Math.hypot(cx-P.pos.x,cz-P.pos.z),want=D/s.t;
    if(want>sp+2.2||want<sp*.5||!bodyFits({x:cx,y:top,z:cz}))continue;const cost=a*a+b*b*1.5;if(cost<bd){bd=cost;best={x:cx,z:cz,want};}}
   if(!best)return;if(clock-airAssistAt>.2)airAssists++;airAssistAt=clock;
   const D=Math.hypot(best.x-P.pos.x,best.z-P.pos.z)||1,k=1-Math.exp(-7*dt);P.vel.x+=(best.x-P.pos.x)/D*best.want*k-P.vel.x*k;P.vel.z+=(best.z-P.pos.z)/D*best.want*k-P.vel.z*k;
  }
  // Walk off an edge with C held: catch it and hang.
  function dropToHang(from,to,feet){
   refresh();const radius=profile().radius,dir=flat(to.clone().sub(from));
   if(!clearance||dir.lengthSq()<1e-8||supportAt(to.x,to.z,feet+STEP,radius)>=feet-.4)return false;
   const samples=[];for(const dx of [-radius,0,radius])for(const dz of [-radius,0,radius])samples.push({x:from.x+dx,z:from.z+dz});
   const candidates=[];
   for(const b of boxes)if(Math.abs(b.top-feet)<.12&&samples.some(p=>inside(b,p.x,p.z,.08)))candidates.push({box:b,shape:b});
   for(const F of fields){const seen=new Set();for(const p of samples){
    const col=Math.floor((p.x-F.minX)/F.cell),row=Math.floor((p.z-F.minZ)/F.cell);
    if(col<0||row<0||col>=F.cols||row>=F.rows)continue;
    const id=row*F.cols+col,h=F.h[id];if(seen.has(id)||!(h>0)||Math.abs(h-feet)>.15)continue;seen.add(id);
    const x=F.minX+col*F.cell,z=F.minZ+row*F.cell;
    candidates.push({box:{field:F,top:h},shape:{minX:x,maxX:x+F.cell,minZ:z,maxZ:z+F.cell,bottom:h-.2,top:h}});
   }}
   // Cell bounds are projection geometry only; snapshots retain the registered field.
   for(const c of candidates){const b=c.shape;c.point=new T.Vector3(clamp(to.x,b.minX,b.maxX),b.top,clamp(to.z,b.minZ,b.maxZ));c.normal=faceNormal(b,to);}
   candidates.sort((a,b)=>a.point.distanceToSquared(to)-b.point.distanceToSquared(to));
   for(const {box,shape:b,point:pt,normal:n} of candidates){
    if(n.dot(dir)<=0)continue;
    const supported=p=>box.field?Math.abs((fieldH(box.field,p.x,p.z)??-Infinity)-b.top)<.15:inside(b,p.x,p.z);
    const tangent=new T.Vector3(n.z,0,-n.x),inset=pt.clone().addScaledVector(n,-.05),stand=pt.clone().addScaledVector(n,-.45);
    if(!supported(stand)||!supported(inset.clone().addScaledVector(tangent,.19))||!supported(inset.clone().addScaledVector(tangent,-.19)))continue;
    if(floorAt(pt.x+n.x*.6,pt.z+n.z*.6,b.top-1)>b.top-2.3)continue;
    // Match startHang's placement; clear the lip at feet height before descending.
    const hang={x:pt.x+n.x*.38,y:hangFeet(b.top),z:pt.z+n.z*.38},outside={...hang,y:feet},start={x:from.x,y:feet,z:from.z};
    if(!bodyFits(stand)||!bodyFits(hang)||bodySweep(start,outside)<1||bodySweep(outside,hang)<1)continue;
    const face=n.clone().negate(),d=P.aim.clone().sub(P.pos),pitch=Math.atan2(d.y,Math.hypot(d.x,d.z));
    stats.drops++;startHang({box,point:pt,normal:n,top:b.top,stand},'drop');
    P.aim.copy(P.pos).add(new T.Vector3(face.x*Math.cos(pitch),Math.sin(pitch),face.z*Math.cos(pitch)).multiplyScalar(5));return true;
   }
   return false;
  }
  // Landing from a fall of `height` metres.
  function land(height,speed){
   chain=0;dropAt=null;const pile=pileAt(P.pos.x,P.pos.z,.35);if(faith||pile){const soft=!!pile&&height>1.6;faith=null;if(soft){P.vel.multiplyScalar(.15);P.sway.bump(.9,0);P.footsteps?.land('grass',1);return {kind:'soft'};}}
   // Deliberate tuck on a running drop. Ordinary jumps retain the normal landing.
   const runningDrop=freerun&&height>=1.65&&Math.hypot(P.vel.x,P.vel.z)>2.8&&clock-crouchAt<.3;
   if(!runningDrop&&height<2.2+1.2*mom)return null;
   if(clock-crouchAt<.38){stats.rolls++;P.sway.bump(.6,stats.rolls%2?-1:1);P.footsteps?.land(P.surface(),.6);return {kind:'roll'};}
   // Up to about four metres the legs take it (a jolt through the view, no stop); only a real drop stuns and slows you.
   // Coming down from a good height while moving across the way you face (sideways, backwards) is awkward: a stumble.
   if(height<4.2+1.2*mom){const v=Math.hypot(P.vel.x,P.vel.z),f=view().f;if(height>2.6&&v>2.5&&(P.vel.x*f.x+P.vel.z*f.z)/v<.35){P.vel.multiplyScalar(.7);P.sway.bump(.55,(P.vel.x*f.z-P.vel.z*f.x)>0?1:-1);P.footsteps?.land(P.surface(),.8);return {kind:'stumble'};}return null;}
   stats.hard++;stats.lastFall=+height.toFixed(2);P.sway.bump(Math.min(1.6,.6+height*.15),0);P.footsteps?.land(P.surface(),1);P.vel.multiplyScalar(height<6?.6:.3);
   if(height>5.5)P.onFall?.(Math.round((height-5.5)*10));return {kind:'hard',stun:Math.min(.6,.15+(height-4.2)*.08)};
  }

  /* ---------------------------------------------------------------- state update */
  function update(dt,tick=null){
   if(tick!==null&&lastUpdateTick===tick)return false;lastUpdateTick=tick;
   clock+=dt;
   if(dropAt!==null&&clock-dropAt>=.4)dropAt=null;
   lean+=((state?.kind==='wallrun'?-state.side*.17:0)-lean)*(1-Math.exp(-10*dt));
   fov+=((state?.kind==='wallrun'?7:state?.kind==='warp'?5:0)+(Math.hypot(P.vel.x,P.vel.z)>4?mom*6:0)-fov)*(1-Math.exp(-8*dt));
   // First person, the eye rises towards a ledge you hold so your hands on it are in view; it settles again as you climb.
   const wantLift=state?.kind==='hang'?.2:state?.kind==='climb'&&state.ledge?(1-clamp(state.t/state.dur/.6,0,1))*(state.from.y<state.ledge.top-1.4?.2:0):0;lift+=(wantLift-lift)*(1-Math.exp(-12*dt));
   // Free running: hold sprint and forward, and the ground moves (vault, climb, gap leap, wall-run) fire on their own.
   if(!state&&P.keys.has('shift')&&clock>cool.auto&&!P.motion.inspect().airborne&&autoRun())return true;
   if(!state)return false;const s=state;s.t+=dt;
   if(s.kind==='wallclimb'){updateWallClimb(dt);P.requestDraw();return true;}
   if(s.kind==='wallrun'){
    // The first moments along the wall are nearly flat; then the run sinks.
    s.vy-=5.5*(1-.4*mom)*(s.t<.4?.45:1)*dt;const f=feetOf()+s.vy*dt,nx=P.pos.x+s.tangent.x*s.speed*dt,nz=P.pos.z+s.tangent.z*s.speed*dt;
    // The wall is looked for from its own face, not the view, so you can look anywhere while running along it.
    const wall=wallBeside(new T.Vector3(nx,P.pos.y,nz),f,s.normal.clone().multiplyScalar(-s.side),s.side),fl=floorAt(nx,nz,f+STEP);
    if(solid(nx,nz,f,f+1.7,.2)&&!wall){release(s.tangent.clone().multiplyScalar(s.speed*.5),s.vy);return true;}
    if(!safePlace(nx,Math.max(f,fl),nz))return true;
    const interval=freerun?clamp(1.32/s.speed,.15,.25):.2;
    s.step+=dt;if(s.step>interval){s.step=freerun?s.step-interval:0;P.footsteps?.step('stone',7);}
    if(fl>=f-.02){stand();P.vel.copy(s.tangent).multiplyScalar(s.speed*.8);return true;}
    if(!wall||s.t>1.25+1.1*mom||wish().z<0){release(s.tangent.clone().multiplyScalar(s.speed),s.vy);cool.wallrun=clock+.3;}
    P.requestDraw();return true;
   }
   if(s.kind==='scramble'){
    s.vy-=7*(1-.3*mom)*dt;const f=feetOf()+s.vy*dt;if(!safePlace(P.pos.x,f,P.pos.z))return true;
    const ledge=ledgeAhead(P.pos,f,s.normal.clone().negate(),.25,REACH,.8);
    if(ledge){startClimb(ledge,ledge.top-f<=MANTLE);return true;}
    // Out of run: with W still held you take hold and climb on.
    if((s.vy<1.6||s.t>.7+.45*mom)&&wish().z>0&&startWallClimb(s.normal))return true;
    if(s.vy<.6||s.t>.7+.45*mom){release(s.normal.clone().multiplyScalar(2.2),s.vy);cool.grab=clock+.25;}
    P.requestDraw();return true;
   }
   if(s.kind==='climb'){
    const k=Math.min(1,s.t/s.dur),L=s.ledge,a=s.from,e=smooth(k);
    // Up the face first (hands on the edge), then over onto the top.
    // Past an overhang (s.out) it is out first, then up.
    const upK=s.out?smooth(clamp((k-.24)/.38,0,1)):smooth(Math.min(1,k/.6)),outK=s.out?smooth(Math.min(1,k/.22)):Math.min(1,upK*1.3),overK=smooth(clamp((k-.62)/.38,0,1));
    // Keep the torso outside the face until its feet clear the lip. Wide
    // characters need more than the default 30 cm offset.
    const faceOffset=Math.max(.3,profile().radius+.04),wallX=L.point.x+L.normal.x*faceOffset,wallZ=L.point.z+L.normal.z*faceOffset;
    const x=a.x+(wallX-a.x)*outK+(L.stand.x-wallX)*overK,z=a.z+(wallZ-a.z)*outK+(L.stand.z-wallZ)*overK;
    const feet=a.y+(L.top-a.y)*upK;if(!bodyFits(L.stand)||!safePlace(x,feet,z))return true;
    if(k>=1){place(L.stand.x,L.top,L.stand.z);stand();P.vel.copy(L.normal).multiplyScalar(-Math.max(2,s.entry*(s.quick?.95:freerun?.81:.7)));/* the run goes on over the top */P.footsteps?.step(P.surface(),3);}
    P.requestDraw();return true;
   }
   if(s.kind==='hang'){
    const L=s.ledge,w=wish();
    // Let go: S, or a fresh press of C (holding C from walking off the edge does not drop you).
    if(!P.crouchHeld())s.cReady=true;
    // S climbs down the wall under the ledge, where there is one; otherwise it lets go.
    if(w.z<0&&s.t>.25&&feetOf()-supportAt(P.pos.x,P.pos.z,feetOf()+.1)>.5&&startWallClimb(L.normal))return true;
    if(w.z<0&&s.t>.25||P.crouchHeld()&&s.cReady&&s.t>.25){cool.grab=clock+.5;dropAt=clock;release(L.normal.clone().multiplyScalar(.6),0);return true;}
    // Climb on a fresh press of W (so holding W while dropping onto a ledge does not climb straight back up).
    const held=P.keys.has('w')||P.keys.has('arrowup');if(!held)s.wReady=true;
    if(w.z>0&&s.t>.3&&s.wReady){tryClimb();return true;}
    // Shimmy along the edge, as long as there is edge.
    if(w.x){const s2=Math.sign(w.x)*(L.tangent.dot(view().r)>0?1:-1),np=L.point.clone().addScaledVector(L.tangent,s2*1.5*dt),q=np.clone().addScaledVector(L.normal,-.1);
     if((L.box.field?Math.abs((fieldH(L.box.field,q.x,q.z)??-9)-L.top)<.4:inside(L.box,q.x,q.z))||boxes.some(b=>Math.abs(b.top-L.top)<.15&&inside(b,q.x,q.z))){if(!safePlace(np.x+L.normal.x*.38,hangFeet(L.top),np.z+L.normal.z*.38))return true;L.point.copy(np);L.stand.addScaledVector(L.tangent,s2*1.5*dt);s.shimmy=(s.shimmy||0)+dt;if(s.shimmy>.4){s.shimmy=0;P.footsteps?.step('stone',2);}}}
    P.requestDraw();return true;
   }
   if(['bar','pipe','rope','zip'].includes(s.kind)){updateGrip(dt);P.requestDraw();return true;}
   if(s.kind==='warp'){
    // Even pace across (a leap keeps its speed; easing in and out stopped you dead in the air), the height eased.
    const k=Math.min(1,s.t/s.dur),e=smooth(k),p=s.from.clone().lerp(s.to,k);p.y=s.from.y+(s.to.y-s.from.y)*e+Math.sin(k*Math.PI)*s.arc;if(!safePlace(p.x,p.y,p.z))return true;
    if(k>=1){if(s.then==='hang'&&s.ledge)startHang(s.ledge,'leap');else{stand();const d=flat(s.to.clone().sub(s.from));P.vel.copy(d).multiplyScalar(Math.max(4,s.entry*.9));P.footsteps?.land(P.surface(),.5);}}
    P.requestDraw();return true;
   }
   return false;
  }
  // The hands on the ledge (third-person body), or null.
  function hands(){const s=state;if(!s)return null;
   if(s.kind==='bar'){const g=gripOf(s.id);if(!g)return null;const a=V(g.a),ab=V(g.b).sub(a),pt=a.clone().addScaledVector(ab,s.u),d=ab.normalize().multiplyScalar(.19);return [pt.clone().add(d),pt.clone().sub(d)];}
   if(s.kind==='zip'){const g=gripOf(s.id);if(!g)return null;const a=V(g.a),ab=V(g.b).sub(a),pt=a.clone().addScaledVector(ab,s.u),d=ab.normalize().multiplyScalar(.12);return [pt.clone().add(d),pt.clone().sub(d)];}
   if(s.kind==='pipe'){const g=gripOf(s.id);if(!g)return null;return [new T.Vector3(g.x,s.y+EYE+.35,g.z),new T.Vector3(g.x,s.y+EYE-.05,g.z)];}
   if(s.kind==='rope'){const g=gripOf(s.id);if(!g)return null;const q=Math.min(1.3,Math.hypot(s.qx,s.qz)),k=x=>new T.Vector3(g.x+x*Math.sin(s.qx),g.top-x*Math.cos(q),g.z+x*Math.sin(s.qz));return [k(s.s-.05),k(s.s+.22)];}
   if(s.kind==='wallclimb')return climbHands(s);
   const L=s.ledge;if(s.kind==='hang'||s.kind==='climb'&&s.t/s.dur<.85){const tan=L.tangent||new T.Vector3(L.normal.z,0,-L.normal.x);return [L.point.clone().addScaledVector(tan,.19),L.point.clone().addScaledVector(tan,-.19)];}return null;}

  function captureState(){refresh();return codec().encode({version:1,sig,state,cool,crouchAt,clock,lean,fov,lift,stats,lastUpdateTick,mom,chain,bonus,dropAt,faith});}
  function validateState(value){refresh();const s=codec().decode(value);
   if(s.version!==1||s.sig!==sig||!['crouchAt','clock','lean','fov','lift'].every(k=>Number.isFinite(s[k]))||!s.cool||!Number.isFinite(s.cool.wallrun)||!Number.isFinite(s.cool.grab)||s.state&&!['hang','climb','warp','scramble','wallrun','bar','pipe','rope','wallclimb','zip'].includes(s.state.kind))throw Error('Incompatible parkour snapshot.');
   if(s.lastUpdateTick!==null&&(!Number.isSafeInteger(s.lastUpdateTick)||s.lastUpdateTick<0)||s.clock<0||!s.stats||['wallruns','scrambles','grabs','climbs','hangs','leaps','drops','rolls','hard'].some(k=>!Number.isSafeInteger(s.stats[k])||s.stats[k]<0))throw Error('Invalid parkour counters.');
   if(s.mom!==undefined&&(!Number.isFinite(s.mom)||s.mom<0||s.mom>1)||s.chain!==undefined&&(!Number.isSafeInteger(s.chain)||s.chain<0||s.chain>CHAIN_MAX)||s.bonus!==undefined&&(!Number.isFinite(s.bonus)||s.bonus<0||s.bonus>1)||s.cool.walljump!==undefined&&(!Number.isFinite(s.cool.walljump)||s.cool.walljump<0)||s.stats.walljumps!==undefined&&(!Number.isSafeInteger(s.stats.walljumps)||s.stats.walljumps<0))throw Error('Invalid parkour momentum snapshot.');
   if(s.cool.grip!==undefined&&(!Number.isFinite(s.cool.grip)||s.cool.grip<0)||s.stats.grips!==undefined&&(!Number.isSafeInteger(s.stats.grips)||s.stats.grips<0))throw Error('Invalid grip counters.');
   if(s.cool.auto!==undefined&&(!Number.isFinite(s.cool.auto)||s.cool.auto<0)||s.stats.auto!==undefined&&(!Number.isSafeInteger(s.stats.auto)||s.stats.auto<0))throw Error('Invalid free-run counters.');
   if(s.cool.climb!==undefined&&(!Number.isFinite(s.cool.climb)||s.cool.climb<0)||['wallclimbs','faiths','assists','descents'].some(k=>s.stats[k]!==undefined&&(!Number.isSafeInteger(s.stats[k])||s.stats[k]<0)))throw Error('Invalid climbing counters.');
   if(s.faith!=null&&!['x','z','top','t'].every(k=>Number.isFinite(s.faith[k])))throw Error('Invalid leap of faith.');
   if(s.dropAt!=null&&(!Number.isFinite(s.dropAt)||s.dropAt<0||s.dropAt>s.clock))throw Error('Invalid ledge release clock.');
   const v=s.state,vec=p=>p?.isVector3&&[p.x,p.y,p.z].every(Number.isFinite),nums=(o,ks)=>ks.every(k=>Number.isFinite(o[k]));
   const ledge=L=>L&&L.box&&vec(L.point)&&vec(L.normal)&&vec(L.stand)&&Number.isFinite(L.top)&&(!L.tangent||vec(L.tangent));
   if(v){if(!Number.isFinite(v.t)||v.t<0)throw Error('Invalid parkour timer.');
    if(['hang','climb'].includes(v.kind)&&!ledge(v.ledge))throw Error('Invalid ledge snapshot.');
    if(v.kind==='hang'&&(typeof v.from!=='string'||v.cReady!==undefined&&typeof v.cReady!=='boolean'||v.wReady!==undefined&&typeof v.wReady!=='boolean'))throw Error('Invalid hang snapshot.');
    if(v.kind==='climb'&&(!vec(v.from)||!nums(v,['dur','entry'])||v.dur<=0||typeof v.quick!=='boolean'))throw Error('Invalid climb snapshot.');
    if(v.kind==='climb'&&v.style!=null&&v.style!=='ladderExit'||v.kind==='pipe'&&v.groundEntry!==undefined&&typeof v.groundEntry!=='boolean')throw Error('Invalid ladder presentation.');
    if(v.kind==='warp'&&(!vec(v.from)||!vec(v.to)||!nums(v,['dur','arc','entry'])||v.dur<=0||!['hang','land'].includes(v.then)||v.then==='hang'&&!ledge(v.ledge)))throw Error('Invalid leap snapshot.');
    if(v.kind==='warp'&&v.action!==undefined&&!['leap','hopLeft','hopRight','hopUp'].includes(v.action))throw Error('Invalid ledge hop presentation.');
    if(v.kind==='wallclimb'&&(!vec(v.normal)||!nums(v,['hop','hx','hy','step','up','side','moved'])||v.hop<0||v.hop>.42||typeof v.cReady!=='boolean'||v.turn!==null&&(!v.turn||!vec(v.turn.from)||!vec(v.turn.via)||!vec(v.turn.to)||!vec(v.turn.n)||!nums(v.turn,['t','side']))))throw Error('Invalid wall climb snapshot.');
    if(v.kind==='scramble'&&(!vec(v.normal)||!nums(v,['vy'])))throw Error('Invalid scramble snapshot.');
    if(v.kind==='zip'){const g=gripOf(v.id);if(!Number.isSafeInteger(v.id)||!g||g.type!=='zip'||typeof v.cReady!=='boolean'||!nums(v,['u','sp'])||v.u<0||v.u>1||v.sp<0||v.sp>14||v.whir!==undefined&&!Number.isFinite(v.whir))throw Error('Invalid zip snapshot.');}
    if(['bar','pipe','rope'].includes(v.kind)){
     const g=gripOf(v.id);
     if(v.travelSpeed!==undefined&&(!Number.isFinite(v.travelSpeed)||v.travelSpeed<0))throw Error('Invalid grip presentation speed.');
     if(!Number.isSafeInteger(v.id)||!g||g.type!==v.kind||typeof v.cReady!=='boolean'||v.kind==='bar'&&(!vec(v.n)||!nums(v,['ang','av','u'])||v.u<.06||v.u>.94||Math.abs(v.ang)>1.65)||v.kind==='pipe'&&(!vec(v.n)||!nums(v,['y','step'])||v.y<g.y0-.2||v.y>g.y1-1.05||v.step<0)||v.kind==='rope'&&(!nums(v,['s','qx','qz','wx','wz'])||v.s<.5||v.s>g.len-.1||Math.abs(v.qx)>1.2||Math.abs(v.qz)>1.2))throw Error('Invalid grip snapshot.');
    }
    if(v.kind==='wallrun'&&(!vec(v.normal)||!vec(v.tangent)||!nums(v,['speed','vy','side','step'])||!v.box))throw Error('Invalid wallrun snapshot.');
   }
   return s;
  }
  function restoreState(value){const s=validateState(value);
   ({state,cool,crouchAt,clock,lean,fov,lift,stats,lastUpdateTick}=s);cool.walljump??=0;cool.grip??=0;cool.auto??=0;cool.climb??=0;stats.wallclimbs??=0;stats.faiths??=0;stats.assists??=0;stats.descents??=0;faith=s.faith??null;stats.walljumps??=0;stats.grips??=0;stats.auto??=0;
   mom=s.mom??0;chain=s.chain??0;bonus=s.bonus??0;dropAt=s.dropAt??null;
  }
  function presentation(){
   if(!state&&faith)return {kind:'warp',action:'leap',time:faith.t,duration:1.1,faith:true};
   if(state?.kind==='wallclimb'){const s=state,hop=s.hop>0?.42-s.hop:-1,sd=Math.sign(s.side);// the body faces the wall: the tangent is its own right
    if(hop>=0&&(s.hy||s.hx))return {kind:'warp',action:Math.abs(s.hx)>.1?(s.hx>0?'hopRight':'hopLeft'):'hopUp',time:hop,duration:.42,face:[s.normal.x,s.normal.z]};
    return {kind:'wallclimb',time:s.t,duration:0,side:0,vertical:s.side&&!s.up?0:s.up,lateral:s.up?0:sd,moving:s.moved>0,speed:clamp(s.moved/.95,.4,4),face:[s.normal.x,s.normal.z]};}
   if(!state)return dropAt!==null&&P.motion.inspect().airborne?{kind:'hangdrop',time:clock-dropAt,duration:.4}:null;
   const s=state,enter=s.kind==='pipe'&&s.groundEntry&&s.t<.7;
   if(s.kind==='zip'){const g=gripOf(s.id),d=g?V(g.b).sub(V(g.a)).setY(0).normalize():new T.Vector3(0,0,1);return {kind:'bar',time:s.t,duration:0,side:0,zip:true,speed:s.sp,face:[-d.x,-d.z]};}
   return {kind:s.style||s.kind,time:s.t||0,duration:enter?.7:s.dur||0,side:s.side||0,normal:s.kind==='wallrun'&&s.normal?[s.normal.x,s.normal.z]:null,
    stepPhase:s.kind==='wallrun'?clamp(s.step/(freerun?clamp(1.32/s.speed,.15,.25):.2),0,1):undefined,wall:s.kind==='wallrun'?wallGap(s):null,face:s.ledge&&s.kind!=='warp'?[s.ledge.normal.x,s.ledge.normal.z]:s.kind==='scramble'||s.kind==='pipe'?[s.normal?.x??s.n.x,s.normal?.z??s.n.z]:undefined,shimmy:s.kind==='hang'?wish().x:0,vertical:['pipe','rope'].includes(s.kind)?wish().z:undefined,travelSpeed:['pipe','rope'].includes(s.kind)?s.travelSpeed:undefined,
    phase:s.kind==='pipe'?(enter?'enter':'loop'):undefined,action:s.kind==='warp'?s.action||'leap':undefined,landing:s.then||null};
  }
  return {ropePose,setMomentum(v){mom=clamp(+v||0,0,1);},takeMomentumBonus(){const b=bonus;bonus=0;return b;},chain:()=>chain,captureState,restoreState,validateState,updated:tick=>tick!==null&&lastUpdateTick===tick,wallBeside,wallAhead,floorAt,supportAt,solid,ledgeAhead,bodyFits,bodySweep,raycast,update,onJump,air,land,dropToHang,hands,
   crouchPressed(){crouchAt=clock;},active:()=>!!state,busy:()=>['climb','warp','scramble'].includes(state?.kind),kind:()=>state?.kind||null,lean:()=>lean,fov:()=>fov,lift:()=>lift,handsFull:()=>['hang','climb','wallclimb','scramble','bar','pipe','rope','zip'].includes(state?.kind),
   presentation,narrow,skim,beamPull,board:(x,z,feet)=>{refresh();return boxesAt(x,z,0).some(b=>b.walk&&inside(b,x,z,.05)&&Math.abs(b.top-feet)<.15);},
   reset(){state=null;dropAt=null;faith=null;},soft:(x,z)=>!!pileAt(x,z,.35),climbHop:()=>state?.kind==='wallclimb'&&state.hop>0,faith:()=>faith,inspect:()=>({state:state?.kind||null,boxes:boxes.length,fields:fields.length,stats:{...stats},airAssists})};
 };
})(window);
