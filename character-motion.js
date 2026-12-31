'use strict';
// Motion for the shared rig combines authored animation layers with a procedural base: a speed-matched gait plants
// the feet, springs add weight and follow-through, and two-bone IK puts hands and feet on targets chosen by layers
// (arm swing, guard, waving, wall contact, grabbing, punches). Hits kick springs on the spine, head and pelvis.
(function(root){
 const clamp=(n,l,h)=>Math.max(l,Math.min(h,n)),smooth=(l,h,n)=>{const t=clamp((n-l)/(h-l),0,1);return t*t*(3-2*t);};
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 const traversalClips=new Set(['slideStart','slideLoop','climbUp','dash','sprint','pkLeap','pkVault','pkClimb','pkScramble','pkHang','pkShimmyL','pkShimmyR','pkWallRun','pkWallRunR','pkLadder','pkLadderEnter','pkLadderExit','pkHopL','pkHopR','pkHopUp','pkHangDrop','pkRoll']);
 const freeLegClips=new Set([...traversalClips,'roll','getUp','slideExit','stealthAssassin','stealthVictim']);
 // Natural-motion features, each switchable so the same build can be compared side by side (?natural=0 turns all off).
 const naturalOff=typeof location==='object'&&/[?&]natural=0(&|$)/.test(location.search||'');
 const natural={feet:!naturalOff,hands:!naturalOff,weight:!naturalOff,blend:!naturalOff,net:!naturalOff,camera:!naturalOff,life:!naturalOff};
 let lifeSeed=0;
 // Loud things (a shot, a blast: window.edenNoise, the channel combat.js and battle-arena.js already call) make every body
 // in earshot start: the shoulders jump, the knees give a little and the head snaps round to where it came from.
 const startles=[];let startleN=0;
 function startle(p,kind){if(!p||!natural.life)return;startles.push({x:p.x,y:p.y,z:p.z,r:kind==='blast'?40:18,k:kind==='blast'?1:.55,n:++startleN});if(startles.length>6)startles.shift();}
 if(!root.edenNoise){const listeners=[];const noise=function(p,kind,meta){for(let i=0;i<listeners.length;i++){try{listeners[i](p,kind,meta);}catch(e){}}};noise.listeners=listeners;noise.on=f=>{listeners.push(f);return()=>{const i=listeners.indexOf(f);if(i>=0)listeners.splice(i,1);};};root.edenNoise=noise;}
 root.edenNoise.on?.((p,kind)=>startle(p,kind));
 function create(T,model,{reduced=false,canonical=false}={}){
  const bone=name=>model.skeleton.getBoneByName(name),group=model.root;
  const pelvis=bone('root'),spineLow=bone('spine03'),spineHigh=bone('spine01'),neck=bone('neck01'),head=bone('head');
  for(const b of model.skeleton.bones)b.quaternion.identity();
  group.updateMatrixWorld(true);
  const local=b=>group.worldToLocal(b.getWorldPosition(new T.Vector3()));
  const pelvisRest=pelvis.position.clone(),headRest=local(head);
  model.userData??={};model.userData.animBindHipY=pelvisRest.y;
  const v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),dir=new T.Vector3(),bend=new T.Vector3(),mid=new T.Vector3(),end=new T.Vector3();
  const q1=new T.Quaternion(),q2=new T.Quaternion(),m=new T.Matrix4(),e=new T.Euler();
  const ikA=new T.Vector3(),ikB=new T.Vector3(),ikC=new T.Vector3(),worldUp=new T.Vector3(0,1,0),worldPosition=new T.Vector3(),movingLocal=new T.Vector3(),headingLocal=new T.Vector3();
  // Two-bone IK in world space: place the middle joint in the plane of the pole, then aim each bone at its joint.
  // Every reader below follows an update of the bones it reads, so it reads the matrix as it stands: Three's getWorldPosition
  // and getWorldQuaternion work out the whole chain up to the scene again on each call (thousands a frame with a dozen bodies).
  const wm=new T.Matrix4(),wt3=new T.Vector3(),ws3=new T.Vector3(),worldPos=(b,out)=>out.setFromMatrixPosition(b.matrixWorld),worldQuat=(b,out)=>{b.matrixWorld.decompose(wt3,out,ws3);return out;};
  const follow=b=>b.matrixWorld.multiplyMatrices(b.parent.matrixWorld,b.matrix);
  // link: the two bones after b, when the next step works out everything under b anyway, so only they are needed until then.
  function aim(b,origin,from,to,link=null){v1.subVectors(from,origin).normalize();v2.subVectors(to,origin).normalize();q1.setFromUnitVectors(v1,v2);worldQuat(b,q2).premultiply(q1);worldQuat(b.parent,q1).invert();b.quaternion.copy(q1.multiply(q2));
   if(link){b.updateMatrix();follow(b);follow(link.lower);follow(link.end);}else b.updateMatrixWorld(true);}
  function solve(limb,target,pole){
   const a=worldPos(limb.upper,ikA),b=worldPos(limb.lower,ikB),c=worldPos(limb.end,ikC);limb.chain??=limb.upper.children.length===1&&limb.upper.children[0]===limb.lower&&limb.end.parent===limb.lower;
   const l1=a.distanceTo(b),l2=b.distanceTo(c);dir.subVectors(target,a);const d=clamp(dir.length(),Math.abs(l1-l2)+1e-4,(l1+l2)*.999);dir.normalize();
   const cos=(l1*l1+d*d-l2*l2)/(2*l1*d),sin=Math.sqrt(Math.max(0,1-cos*cos));
   bend.copy(pole).addScaledVector(dir,-pole.dot(dir));if(bend.lengthSq()<1e-8)bend.set(0,0,1);bend.normalize();
   mid.copy(a).addScaledVector(dir,l1*cos).addScaledVector(bend,l1*sin);aim(limb.upper,a,b,mid,limb.chain&&limb.upper.children.length===1?limb:null);
   worldPos(limb.lower,b);worldPos(limb.end,c);end.copy(a).addScaledVector(dir,d);aim(limb.lower,b,c,end);
  }
  // A basis (forward, palm) turned into a world rotation for the hand or foot.
  const basis=(x,y)=>{const z=v3.crossVectors(x,y).normalize();y=v2.crossVectors(z,x).normalize();return q1.setFromRotationMatrix(m.makeBasis(x.clone().normalize(),y,z)).clone();};
  function orient(b,world){worldQuat(b.parent,q2).invert();b.quaternion.copy(q2.multiply(world));b.updateMatrixWorld(true);}
  // Damped springs, substepped so stiff ones stay stable through long frames.
  const steps=(dt,w)=>Math.min(24,Math.max(1,Math.ceil(dt*w*4)));
  const spring=(s,target,dt,hz,zeta)=>{const w=2*Math.PI*hz,n=steps(dt,w),h=dt/n;for(let i=0;i<n;i++){s.v.addScaledVector(v1.subVectors(target,s.x).multiplyScalar(w*w),h).addScaledVector(s.v,-2*zeta*w*h);s.x.addScaledVector(s.v,h);}return s.x;};
  const scalar=(s,target,dt,hz,zeta)=>{const w=2*Math.PI*hz,n=steps(dt,w),h=dt/n;for(let i=0;i<n;i++){s.v+=(w*w*(target-s.x)-2*zeta*w*s.v)*h;s.x+=s.v*h;}return s.x;};
  const sides=[['L',1],['R',-1]].map(([name,sign])=>{
   const arm={upper:bone('upperarm01.'+name),lower:bone('lowerarm01.'+name),end:bone('wrist.'+name)},leg={upper:bone('upperleg01.'+name),lower:bone('lowerleg01.'+name),end:bone('foot.'+name)};
   const shoulder=local(arm.upper),elbow=local(arm.lower),wrist=local(arm.end),hip=local(leg.upper),ankle=local(leg.end);
   const reach=shoulder.distanceTo(elbow)+elbow.distanceTo(wrist);
   // The bind pose is an A-pose: remember which way the hand points in it so reaches can turn the palm.
   const finger=wrist.clone().sub(elbow).normalize(),palm=new T.Vector3(-sign,-.35,0).addScaledVector(finger,-new T.Vector3(-sign,-.35,0).dot(finger)).normalize();
   const handRest=shoulder.clone().add(new T.Vector3(sign*.16*reach,-.92*reach,.08*reach));
   // Fingers (when the rig has them) curl about the axis that swings each finger towards the palm.
   // The palm faces the side of the knuckle plane the thumb sits on.
   const fingers=['thumb','index','middle','ring','pinky'].map(f=>[1,2,3].map(k=>bone(f+k+'.'+name))).filter(c=>c.every(Boolean));
   const inPalm=fingers.length===5?local(fingers[1][0]).sub(local(fingers[4][0])).cross(local(fingers[2][0]).sub(wrist)).normalize():palm.clone();
   if(fingers.length===5&&inPalm.dot(local(fingers[0][2]).sub(wrist))<0)inPalm.negate();
   // Each finger also knows how far it is splayed from the middle finger, so a fist can pull them together.
   const flat=v=>v.addScaledVector(inPalm,-v.dot(inPalm)).normalize(),toward=k=>fingers.length===5?flat(local(fingers[k][1]).sub(local(fingers[k][0]))):null,middle=toward(2),index=toward(1);
   const curlers=fingers.map(chain=>{const d=local(chain[1]).sub(local(chain[0])).normalize(),thumb=chain[0].name.startsWith('thumb'),f=flat(d.clone());
    const aim=thumb?index:middle,spread=aim?Math.atan2(f.clone().cross(aim).dot(inPalm),f.dot(aim))*(thumb?.5:1):0;
    // The thumb folds over the fingers by swinging about the hand's long axis, towards the palm.
    const long=middle?middle.clone():d.clone(),wrapSign=long.clone().cross(d).dot(inPalm)>0?-1:1;
    return {chain,thumb,axis:d.clone().cross(inPalm).normalize(),spread,across:inPalm.clone(),long,wrapSign};});
   return {name,sign,arm,leg,shoulder,hip,ankle,reach,handRest,bindHand:basis(finger,inPalm.clone()).invert(),fingers:curlers,curl:{x:.3,v:0},
    contactTarget:new T.Vector3(),contactPole:new T.Vector3(),contactRotation:new T.Quaternion(),footTarget:new T.Vector3(),footPole:new T.Vector3(),footRotation:new T.Quaternion(),
    hand:{x:handRest.clone(),v:new T.Vector3()},foot:{x:ankle.clone(),v:new T.Vector3()},touch:null,touchWeight:{x:0,v:0},punch:null};
  });
  // Ragdoll: Verlet particles at the joints, held by distance constraints, a braced torso, knee and elbow stops,
  // ground contact and friction. While it runs it drives the bones by aiming each one at its particles; afterwards
  // the pose blends back into the procedural animation as the character gets up.
  const ragdoll=(()=>{
   const order=['root','spine03','spine02','spine01','neck01','head','clavicle.L','upperarm01.L','lowerarm01.L','wrist.L','clavicle.R','upperarm01.R','lowerarm01.R','wrist.R','upperleg01.L','lowerleg01.L','foot.L','upperleg01.R','lowerleg01.R','foot.R'].map(bone).filter(Boolean);
   const at=b=>order.indexOf(b),P=[],Q=[],links=[],stops=[];let active=false,clock=0,ground=0,acc=0,recover=0,snapshot=null,launched=false,snapPelvis=new T.Vector3(),recoverTime=1.1;
   // Leaf bones get a tip particle so their direction is simulated too.
   const tips=new Map();
   for(const b of order){const child=order.find(c=>c.parent===b);if(child)continue;const t=b.name.startsWith('head')?new T.Vector3(0,.22,.02):b.name.startsWith('wrist')?local(b).sub(local(b.parent)).setLength(.17):b.name.startsWith('foot')?new T.Vector3(0,-.04,.17):new T.Vector3(0,.1,0);tips.set(b,{local:t,index:order.length+tips.size});}
   const endOf=b=>{const child=order.find(c=>c.parent===b);return child?at(child):tips.get(b).index;};
   const tipWorld=(b)=>{const t=tips.get(b);return b.localToWorld(v1.copy(t.local)).clone();};
   const pick=n=>at(bone(n));
   const bind={};
   const capture=()=>{order.forEach((b,i)=>{P[i]=b.getWorldPosition(new T.Vector3());});for(const [b,t] of tips)P[t.index]=tipWorld(b);};
   let stayDown=false,lieFor=0,landedAt=0;
   // Pinned (a tackle turned into a ground hold): the body keeps simulating but does not get up until released.
   // While pinned it is an active ragdoll: springs pull the wrists up over the face (a guard that weakens with each
   // blow), the hips buck a little, and each strike is an impulse on the particles it lands on, so blows read as
   // physics rather than a canned flinch. All of it runs on simulation time only (the server shares this file).
   let pinned=false,guard=0;
   // stay: a death; the body never gets back up (and stops simulating once it has settled).
   // launch (m/s, optional): a blast throws the whole body that fast, tumbling, before it falls back as a ragdoll.
   // drop (m): the body starts that far above where it stands and falls to it (the museum's end door, museum-fall.js);
   // lie (s): once a launched body is down, it lies that long before it may get up.
   function start(impulse,strength,stay=false,launch=null,carry=null,{drop=0,lie=0}={}){stayDown=stay;pinned=false;guard=0;lieFor=lie;landedAt=0;
    group.updateMatrixWorld(true);capture();Q.length=0;
    const up=new T.Vector3(0,1,0);P.forEach((p,i)=>{const h=clamp((p.y-group.getWorldPosition(v2).y)/1.6,0,1);Q[i]=p.clone().addScaledVector(impulse,-(.007+.02*h)*strength).addScaledVector(up,-.008*strength*h);if(carry)Q[i].addScaledVector(carry,-1/90);/* a body that was running keeps going as it falls */});
    links.length=0;stops.length=0;const add=(a,b,list=links)=>{if(a>=0&&b>=0)list.push([a,b,P[a].distanceTo(P[b])]);};
    order.forEach((b,i)=>{if(order.includes(b.parent))add(at(b.parent),i);});for(const [b,t] of tips)add(at(b),t.index);
    const L=pick('upperarm01.L'),R=pick('upperarm01.R'),hl=pick('upperleg01.L'),hr=pick('upperleg01.R'),chest=pick('spine01'),neck=pick('neck01'),hd=pick('head'),root=pick('root');
    for(const [a,b] of [[L,R],[hl,hr],[L,hl],[R,hr],[L,hr],[R,hl],[neck,L],[neck,R],[hd,L],[hd,R],[chest,hl],[chest,hr],[root,L],[root,R],[tips.get(bone('head'))?.index,neck],[tips.get(bone('head'))?.index,chest]])add(a,b);
    for(const [a,b] of [[pick('upperleg01.L'),pick('foot.L')],[pick('upperleg01.R'),pick('foot.R')],[pick('upperarm01.L'),pick('wrist.L')],[pick('upperarm01.R'),pick('wrist.R')]])if(a>=0&&b>=0)stops.push([a,b,P[a].distanceTo(P[b])*.55]);
    ground=group.getWorldPosition(v2).y;active=true;clock=0;acc=0;recover=0;launched=false;
    if(launch&&launch.lengthSq()>1){launched=true;const h=1/90,c=P[at(order[0])]||P[0],axis=new T.Vector3(launch.z,0,-launch.x);if(axis.lengthSq()<1e-6)axis.set(1,0,0);axis.normalize();
     const spin=(4+Math.random()*4)*(Math.random()<.5?-1:1);
     P.forEach((p,i)=>{const r=v1.subVectors(p,c),w=v2.crossVectors(axis,r).multiplyScalar(spin);Q[i].addScaledVector(launch,-h).addScaledVector(w,-h);});}
    if(drop>0)P.forEach((p,i)=>{p.y+=drop;Q[i].y+=drop;});
   }
   function step(dt){
    clock+=dt;acc+=dt;const h=1/90;let n=0;
    while(acc>=h&&n++<8){acc-=h;
     P.forEach((p,i)=>{const prev=Q[i],drag=launched&&p.y>ground+.35?.9997:.995,vx=(p.x-prev.x)*drag,vy=(p.y-prev.y)*drag,vz=(p.z-prev.z)*drag;prev.copy(p);p.x+=vx;p.y+=vy-9.8*h*h;p.z+=vz;});
     for(let k=0;k<10;k++){
      for(const [a,b,len] of links){const d=v1.subVectors(P[b],P[a]),l=d.length()||1e-6,c=(l-len)/l*.5;P[a].addScaledVector(d,c);P[b].addScaledVector(d,-c);}
      for(const [a,b,min] of stops){const d=v1.subVectors(P[b],P[a]),l=d.length()||1e-6;if(l<min){const c=(l-min)/l*.5;P[a].addScaledVector(d,c);P[b].addScaledVector(d,-c);}}
      if(pinned&&k===0)activeHold(h);
      P.forEach((p,i)=>{const floor=ground+.05;if(p.y<floor){p.y=floor;Q[i].x+=(p.x-Q[i].x)*.35;Q[i].z+=(p.z-Q[i].z)*.35;}});
     }
     // Walls and props: a joint that would enter something solid stays where it was across the floor plan.
     const solid=root.GardenCharacterMotion.solid;
     if(solid)P.forEach((p,i)=>{if(p.y<ground+2.2&&solid(p)&&!solid(Q[i])){p.x=Q[i].x;p.z=Q[i].z;}});
    }
   }
   // The pinned body fights back: hands come up to cover the face, the hips twist under the weight.
   function activeHold(h){
    const hd=pick('head'),root=pick('root');if(hd<0)return;
    if(guard>0)for(const name of ['wrist.L','wrist.R']){const w=pick(name);if(w<0)continue;const side=name.endsWith('L')?1:-1;
     v1.copy(P[hd]).sub(root>=0?P[root]:P[hd]).setY(0);const len=v1.length()||1;
     // Over the face, a hand's width off the centre line and up off the ground.
     v2.set(P[hd].x+(-v1.z/len)*side*.09,P[hd].y+.16,P[hd].z+(v1.x/len)*side*.09);
     P[w].lerp(v2,.045*guard);}
    if(root>=0){const buck=Math.sin(clock*6.3)*Math.max(0,Math.sin(clock*1.7))*.0009;P[root].y+=Math.max(0,buck);}
   }
   // A blow on the pinned (or any ragdolled) body: an impulse on the named joint and a share on its neighbours.
   function strike(name,impulse){
    // The joint is shoved at once (a snap the eye can catch) and carries on with the impulse's velocity; the tip of a
    // leaf bone (the face) is struck harder so the head turns rather than just slides.
    const i=pick(name);if(i<0)return;const add=(index,k)=>{if(index<0||!Q[index])return;P[index].addScaledVector(impulse,.022*k);Q[index].copy(P[index]).addScaledVector(impulse,-k/90);};
    add(i,1);const tip=tips.get(order[i]);if(tip)add(tip.index,1.7);
    if(name==='head'){add(pick('neck01'),.45);add(pick('spine01'),.18);}else{add(pick('spine02'),.5);add(pick('root'),.25);}
    guard=Math.max(0,guard-.24);clock=Math.min(clock,1.2);
   }
   // Pelvis and chest take their full orientation from a left-right pair and an up direction; limbs just aim.
   const basisFrom=(xa,xb,ya,yb)=>basis(P[xa].clone().sub(P[xb]),P[ya].clone().sub(P[yb]));
   const bindBasis=(xa,xb,ya,yb)=>basis(local(order[xa]).sub(local(order[xb])),(order[ya]?local(order[ya]):new T.Vector3()).sub(local(order[yb])));
   for(const b of model.skeleton.bones)b.quaternion.identity();group.updateMatrixWorld(true);
   const frames={root:[pick('upperleg01.L'),pick('upperleg01.R'),pick('spine03'),pick('root')],spine01:[pick('upperarm01.L'),pick('upperarm01.R'),pick('neck01'),pick('spine01')]};
   for(const [name,f] of Object.entries(frames))if(f.every(i=>i>=0))bind[name]=bindBasis(...f).invert();
   function pose(){
    for(const b of model.skeleton.bones)b.quaternion.identity();
    const root=order[0];root.position.copy(group.worldToLocal(P[0].clone()));group.updateMatrixWorld(true);
    for(const [i,b] of order.entries()){
     const f=frames[b.name];
     if(f&&bind[b.name]){orient(b,basisFrom(...f).multiply(bind[b.name]));continue;}
     const e=endOf(b),from=e<order.length?order[e].getWorldPosition(new T.Vector3()):tipWorld(b);
     aim(b,b.getWorldPosition(new T.Vector3()),from,P[e]);
    }
    for(const s of sides)for(const f of s.fingers)f.chain.forEach((b,j)=>b.quaternion.setFromAxisAngle(f.axis,.5*(f.thumb?.4:1)));
   }
   return {
    get active(){return active;},get recovering(){return recover>0;},get pinned(){return pinned;},start,strike,reset(){active=false;recover=0;clock=0;acc=0;stayDown=false;pinned=false;guard=0;snapshot=null;},
    // Hold the body down (on) or let it go: released, it gets up within about half a second.
    pin(on){if(!active||stayDown)return false;pinned=!!on;guard=on?1:0;if(!on)clock=Math.max(clock,3.9);return true;},
    point(name){const i=pick(name);return i>=0&&P[i]?P[i].clone():null;},
    update(dt){if(stayDown&&clock>6)return; // a settled corpse keeps its last pose
     step(dt);pose();
     // Lie still for a moment, then get up: the procedural pose takes over from the ragdoll over about a second.
     const still=Q.every((q,i)=>q.distanceToSquared(P[i])<1e-7);
     if(launched&&P.every(p=>p.y<ground+.6)){launched=false;landedAt=clock;} // landed: back to ordinary ragdoll drag
     if(!stayDown&&!pinned&&!launched&&clock>2.2&&clock-landedAt>=lieFor&&(still||clock>4.5)){active=false;recover=1;snapshot=model.skeleton.bones.map(b=>b.quaternion.clone());snapPelvis.copy(order[0].position);}},
    blend(dt){recover=Math.max(0,recover-dt/recoverTime);const k=smooth(0,1,1-recover);model.skeleton.bones.forEach((b,i)=>b.quaternion.slerpQuaternions(snapshot[i],b.quaternion.clone(),k));order[0].position.lerpVectors(snapPelvis,order[0].position.clone(),k);},
    get recoverLeft(){return recover;},
    // Getting up with the get-up animation (api.onGetUp set): the body is first moved to where it actually lies, then the
    // ragdoll pose hands over to the clip in a third of a second instead of floating upright for a second.
    standFromHere(){const pelvis=P[0];if(!pelvis)return null;group.updateMatrixWorld(true);const origin=group.getWorldPosition(new T.Vector3()),off=pelvis.clone().sub(origin).setY(0);
     const local=group.worldToLocal(origin.clone().add(off)).sub(group.worldToLocal(origin.clone()));snapPelvis.sub(local);recoverTime=.35;return off;},
    endQuickly(){recoverTime=1.1;},
    inspect:()=>active?'down':recover>0?'getting up':'standing'
   };
  })();
  const view={first:0,firstTarget:0,sprint:0,sprintTarget:0,yaw:0,pitch:0,yawTarget:0,pitchTarget:0,enabled:true,bob:true,sway:true},loco=[];
  let wasFlying=false;
  const state={time:null,phase:0,speed:0,weight:0,velocity:new T.Vector3(),last:new T.Vector3(),lastYaw:null,yawRate:0,walkHold:0,
   lean:{x:0,v:0},bank:{x:0,v:0},hitPitch:{x:0,v:0},hitRoll:{x:0,v:0},headPitch:{x:0,v:0},stumble:{x:new T.Vector3(),v:new T.Vector3()},
   guard:{x:0,v:0},guardTarget:0,wave:{x:0,v:0},wade:{x:0,v:0},look:null,lookYaw:{x:0,v:0},lookPitch:{x:0,v:0},airborne:false,treadmill:0,punches:0,hold:{x:0,v:0},held:null,aimPoint:null,layers:[],locoK:0,idleK:0};
  let getUpLeft=0,getUpTotal=1;
  const requiredState=Object.keys(state),allowedState=new Set([...requiredState,'_t','crouch','crouchTarget','hits','flinch']);
  const rigKey=JSON.stringify({scale:group.scale.toArray(),joints:model.skeleton.bones.map(b=>[b.name,b.parent?.name||null,...b.position.toArray()])});
  const sideFields=['hand','foot','curl','touch','touchWeight','touchTarget','punch'];
  const codec=()=>root.createMovementStateCodec({T});
  if(root.GardenAnim&&!root.GardenAnim.ready())setTimeout(()=>root.GardenAnim.load(),3000);
  const toLocal=p=>group.worldToLocal(v3.copy(p)).clone(),toWorld=p=>group.localToWorld(p.clone());
  const frameV=Array.from({length:260},()=>new T.Vector3()),frameQ=Array.from({length:32},()=>new T.Quaternion());let vi=0,qi=0;
  // Natural-motion extras for this character. They live outside `state`, so saved checkpoints keep their exact shape.
  const plants=[0,1].map(()=>({on:false,point:new T.Vector3(),yaw:0,release:new T.Vector3(),releasing:false,step:-1,from:new T.Vector3(),to:new T.Vector3(),target:new T.Vector3(),pitch:0}));
  const nat={drop:{x:0,v:0},vy:0,lastY:null,fallVy:0,accel:0,lastSpeed:0,bob:0,dip:0,sig:'',inert:null,inertP:new T.Vector3(),inertT:9,rest:null,restP:new T.Vector3()};
  // Life: what a body does when nothing tells it to do anything. Breathing that deepens and quickens with exertion (and
  // a tired hunch after a long sprint), weight settling onto one leg and changing over while standing, eyes that lead a
  // turn and glance about, a fold at the waist on a hard landing. All of it is added after the clips, on top of whatever
  // plays, and never for the canonical pose. Its chance comes from a seeded generator per body, so two bodies differ and
  // a test run repeats. Owners switch parts off through `motion.life` (the camera's own body keeps its head still).
  const lifeRand=(seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;})(Math.imul(++lifeSeed,2654435761));
  const life={ex:0,breath:lifeRand(),rate:.9+lifeRand()*.25,shift:{x:0,v:0},side:lifeRand()<.5?-1:1,shiftT:1+lifeRand()*4,gy:{x:0,v:0},gp:{x:0,v:0},gazeYaw:0,gazePitch:0,gazeT:1+lifeRand()*3,gazing:false,fold:{x:0,v:0},fall:0,air:false,seen:startleN,st:null,shrug:{x:0,v:0},n1:lifeRand()*6.28,n2:lifeRand()*6.28};
  const clavL=bone('clavicle.L'),clavR=bone('clavicle.R'),armL=bone('upperarm01.L'),armR=bone('upperarm01.R'),axX=new T.Vector3(1,0,0),axZ=new T.Vector3(0,0,1),ql=new T.Quaternion();
  const turnOn=(b,axis,a)=>{if(b&&a)b.quaternion.premultiply(ql.setFromAxisAngle(axis,a));};
  function liveliness(dt,{gait,w,run,crouch,focus}){
   const L=life,tune=api.life,k=1-clamp(view.first,0,1),busy=state.layers.some(l=>!l.out&&l.mask==='full'&&l.w>.2);
   // Exertion: sprinting fills it in about eleven seconds, standing or walking empties it in about twenty.
   L.ex=clamp(L.ex+dt*(smooth(2.6,6.2,gait)*.09+(state.airborne?.02:0)-(1-smooth(.8,3,gait))*.05),0,1);
   const ex=L.ex;
   if(tune.breath){L.breath=(L.breath+dt*L.rate*(.24+.8*ex))%1;const p=L.breath*Math.PI*2,b=Math.sin(p+.4*Math.sin(p)),amp=(.011*(1-.7*w)+.05*ex)*k,up=Math.max(0,b)*amp;
    turnOn(spineLow,axX,b*amp*.35);turnOn(spineHigh,axX,-b*amp);turnOn(neck,axX,b*amp*.45);
    turnOn(clavL,axZ,up*.9);turnOn(clavR,axZ,-up*.9);turnOn(armL,axZ,-up*.9);turnOn(armR,axZ,up*.9);
    // Out of breath and stopped: the chest hangs forward and the head with it.
    const hunch=ex*ex*(1-w)*(1-crouch)*k;turnOn(spineLow,axX,.1*hunch);turnOn(spineHigh,axX,.07*hunch);turnOn(head,axX,.06*hunch);}
   // Standing: the weight settles on one leg, the other hip drops, the spine straightens back over it; now and then it changes over.
   const still=!state.airborne&&w<.08&&crouch<.3&&!busy&&Math.abs(state.yawRate)<.6&&state.wade.x<.2;
   if(still){L.shiftT-=dt;if(L.shiftT<=0){L.side=-L.side;L.shiftT=4+lifeRand()*8;}}else L.shiftT=Math.min(L.shiftT,.6+lifeRand()*.2);
   scalar(L.shift,still&&tune.shift?L.side:0,dt,still?.5:1.6,1);
   const sh=L.shift.x;if(Math.abs(sh)>.002){pelvis.position.x+=sh*pelvisRest.y*.03;pelvis.position.y-=Math.abs(sh)*pelvisRest.y*.007;turnOn(pelvis,axZ,sh*.04);turnOn(spineLow,axZ,-sh*.03);turnOn(spineHigh,axZ,-sh*.025);turnOn(head,axZ,sh*.012);}
   // Eyes: with nothing to look at, the head leads into a turn while moving and glances about while standing or strolling.
   let gy=0,gp=0,quick=false;
   if(L.seen<startleN){for(const e of startles){if(e.n<=L.seen)continue;const dx=e.x-worldPosition.x,dz=e.z-worldPosition.z,d=Math.hypot(dx,dz);
     if(tune.startle&&d>1.2&&d<e.r){const s=e.k*Math.sqrt(1-d/e.r)*(state.hold.x>.5?.3:1);L.st={p:new T.Vector3(e.x,e.y,e.z),until:(state.time||0)+.9+lifeRand()*1.6,armed:state.hold.x>.5};L.shrug.v+=7*s;if(!state.airborne&&!busy)L.fold.v+=1.5*s;}}
    L.seen=startleN;}
   scalar(L.shrug,0,dt,2.6,.6);const sg=clamp(L.shrug.x,-.2,1)*k;if(Math.abs(sg)>.003){turnOn(clavL,axZ,sg*.22);turnOn(clavR,axZ,-sg*.22);turnOn(armL,axZ,-sg*.16);turnOn(armR,axZ,sg*.16);turnOn(neck,axX,sg*.12);}
   if(L.st&&(state.time||0)>L.st.until)L.st=null;
   if(L.st&&!L.st.armed&&!focus&&tune.gaze){const t=localTemp(L.st.p).sub(headRest),a=Math.atan2(t.x,t.z);gy=clamp(a,-1.15,1.15);gp=clamp(-Math.atan2(t.y,Math.hypot(t.x,t.z)),-.4,.4);quick=true;}
   else if(tune.gaze&&!focus&&!busy&&!state.airborne){
    gy=clamp(state.yawRate*.2,-.5,.5)*w;
    L.gazeT-=dt;if(L.gazeT<=0){L.gazing=!L.gazing&&run<.5;
     if(L.gazing){const far=lifeRand();L.gazeYaw=(lifeRand()<.5?-1:1)*(.2+.55*far)*(1-.5*w);L.gazePitch=(lifeRand()-.6)*.22;L.gazeT=.7+lifeRand()*(far>.6?2.4:1.3);}
     else{L.gazeYaw=(lifeRand()-.5)*.12;L.gazePitch=(lifeRand()-.5)*.06;L.gazeT=(1.6+lifeRand()*4.5)*(1+w);}}
    gy+=L.gazeYaw;gp+=L.gazePitch;
    const t=state.time||0,m=(1-w)*.012;gy+=m*(Math.sin(t*.73+L.n1)+.6*Math.sin(t*1.31+L.n2));gp+=m*.6*Math.sin(t*.57+L.n2);}
   scalar(L.gy,gy,dt,quick?4.5:2.4,.92);scalar(L.gp,gp,dt,quick?4.5:2.4,.92);
   const yy=L.gy.x*k,pp=L.gp.x*k;if(Math.abs(yy)+Math.abs(pp)>.001){turnOn(spineHigh,worldUp,yy*.18);turnOn(neck,worldUp,yy*.34);turnOn(head,worldUp,yy*.48);turnOn(neck,axX,pp*.4);turnOn(head,axX,pp*.6);}
   // A hard landing folds the body at the waist and it straightens over the next second; a roll takes the fall instead.
   // Leaving the ground under its own push, the body stretches out before it tucks.
   if(state.airborne){if(!L.air&&tune.land&&nat.vy>1.5&&!busy)L.fold.v-=1.1;L.fall=L.air?Math.min(L.fall,nat.vy):nat.vy;L.air=true;}
   else if(L.air){L.air=false;if(tune.land&&!api.playing('roll')&&!api.playing('pkRoll'))L.fold.v+=clamp(-L.fall-5,0,9)*.85;L.fall=0;}
   scalar(L.fold,0,dt,1.25,.62);const f=clamp(L.fold.x,-.14,.55)*k;
   if(Math.abs(f)>.002){turnOn(spineLow,axX,f*.6);turnOn(spineHigh,axX,f*.45);turnOn(head,axX,-f*.4);pelvis.position.y-=Math.max(0,f)*pelvisRest.y*.05;}
  }
  const legBones=new Set(['upperleg01.L','lowerleg01.L','foot.L','toes.L','upperleg01.R','lowerleg01.R','foot.R','toes.R'].map(bone).filter(Boolean));
  const armBones=new Set(model.skeleton.bones.filter(b=>/(clavicle|upperarm|lowerarm|wrist|thumb|index|middle|ring|pinky)/.test(b.name)));
  const tempV=(x=0,y=0,z=0)=>frameV[vi++].set(x,y,z),copyV=v=>frameV[vi++].copy(v),tempQ=()=>frameQ[qi++].identity();
  const localTemp=p=>copyV(p).applyMatrix4(wm),worldTemp=p=>copyV(p).applyMatrix4(group.matrixWorld);// wm: the way back into the body's own frame, worked out as each step starts
  const gaitOffsets=[0,0],animList=[],animEntries=Array.from({length:80},()=>({})),locoEntries=Array.from({length:16},()=>({}));let animCount=0,locoCount=0,travelMask=null;
  const addAnim=(id,t,weight,mask,loop,blend=null)=>{const e=animEntries[animCount++];e.id=id;e.t=t;e.weight=weight;e.mask=mask;e.loop=loop;e.blend=blend;animList.push(e);};
  const api={
   tune:{guardLift:0,wadeLift:0},
   // Captured before posing; callers receive the fitted world height, never the current crouched pelvis.
   bindHipHeight:()=>pelvisRest.y*group.scale.y,
   // Local-player-only view presentation. It never changes the root or the aim.
   presentation({firstPerson=0,sprint=0,lookYawRate=0,lookPitchRate=0,effects=null}={}){if(canonical)return;view.firstTarget=clamp(firstPerson,0,1);view.sprintTarget=clamp(sprint,0,1);view.yawTarget=clamp(lookYawRate,-6,6);view.pitchTarget=clamp(lookPitchRate,-6,6);view.enabled=effects?!!effects.cameraEffects:!reduced;view.bob=effects?.bob!==false;view.sway=effects?.sway!==false;},
   // A layer asks for a hand on a world point; weight 0 lets the hand go back to swinging.
   touch(side,point,normal=null,weight=1,kind='press'){const s=sides[side==='L'?0:1];if(weight>0&&point){s.touch??={point:new T.Vector3(),normal:null,kind};s.touch.point.copy(point);s.touch.normal=normal?(s.touch.normal||new T.Vector3()).copy(normal):null;s.touch.kind=kind;}s.touchTarget=weight;},
   lookAt(point){state.look=point?(state.look||new T.Vector3()).copy(point):null;},
   guard(weight){state.guardTarget=clamp(weight,0,1);},
   airborne(value){state.airborne=!!value;},
   // 0 standing .. 1 full crouch: the pelvis drops and the torso leans in; the leg IK bends the knees.
   crouch(value){state.crouchTarget=clamp(value,0,1);},
   // Hold a weapon in both hands (mesh: a model whose barrel points down its -z; kind: its weapon id) and point it at
   // aimAt's world point. The mesh lives beside the character (in its parent) and follows the right hand every frame.
   hold(mesh,kind=null){if(state.held?.mesh&&state.held.mesh!==mesh)state.held.mesh.parent?.remove(state.held.mesh);state.held=mesh?{mesh,kind}:null;if(mesh){mesh.traverse(n=>{n.userData.noHit=true;n.raycast=()=>{};});mesh.visible=false;}},
   holdKind(kind=null){if(!canonical)throw Error('Mesh-free held items require a canonical pose.');if(kind!==null&&typeof kind!=='string')throw Error('Invalid held item.');state.held=kind?{mesh:null,kind}:null;},
   held:()=>state.held,
   aimAt(point){state.aimPoint=point?(state.aimPoint||new T.Vector3()).copy(point):null;},
   // Authored clips (character-anim.js) layered over the procedural pose. mask: 'full' | 'upper' | 'torso' | 'arms';
   // arms: true lets the clip move the arms even while they hold a gun or grip something; hold: stay on the last frame.
   play(id,{fade=.15,speed=1,loop=null,mask='full',weight=1,arms=false,hold=false,start=0}={}){
    const A=root.GardenAnim;if(!A?.ready()||!A.has(id))return null;state.layers=state.layers.filter(L=>L.id!==id||L.out);
    const L={id,t:start,speed,fade,loop:loop??A.clip(id).loop,mask,weight,arms,hold,w:0,out:false,dur:A.duration(id)};state.layers.push(L);return L;},
   stop(id=null,fade=.2){for(const L of state.layers)if(!id||L.id===id){L.out=true;L.fade=fade;}},
   playing:id=>state.layers.some(L=>L.id===id&&!L.out),
   animTune:{loco:true},
   // Traversal is driven by the movement clock, not by a one-frame input edge.
   // Late-loaded/replaced rigs therefore join the move already in progress.
   // Active layers already live in the canonical snapshot; no second clock.
   traversal(move){
    const A=root.GardenAnim;if(!A?.ready())return;
    const kind=move?.kind,duration=Number.isFinite(move?.duration)?Math.max(0,move.duration):0;
    const style=move?.styleProfile,clock=Math.max(0,Number.isFinite(move?.time)?move.time:0);
    // Ease the body through contact without moving either end of the physical action.
    const u=duration?clamp(clock/duration,0,1):0;
    const t=style?duration?clock+duration*style.lead*.01*Math.sin(Math.PI*u):clock*(1+style.lead*.01):clock;
    const blend=style?style.blend*.001:.16;
    const pick=(...ids)=>ids.find(i=>A.has(i));
    let id=null,loop=false,speed=1,start=0,synced=false;
    const timed=(i,lp=false)=>{id=i;loop=lp;speed=duration&&!lp?A.duration(i)/duration:1;start=lp?0:Math.min(t*speed,A.duration(i));synced=!lp;};
    const climbing=()=>{
     const vertical=Number.isFinite(move.vertical)?clamp(move.vertical,-1,1):1,lateral=Number.isFinite(move.lateral)?clamp(move.lateral,-1,1):0;
     const previous=state.layers.find(L=>L.traversal&&!L.out&&['pkScramble','pkLadder','pkShimmyL','pkShimmyR','pkHang','climbUp'].includes(L.id));
     const travel=(kind==='pipe'||kind==='rope')&&Number.isFinite(move.travelSpeed)?Math.max(0,move.travelSpeed):null;
     const stationary=move.moving===false||Math.abs(vertical)+Math.abs(lateral)<.01||travel===0;
     id=stationary?previous?.id||pick(kind==='wallclimb'?'pkScramble':'pkLadder','pkHang','climbUp'):
      Math.abs(lateral)>.01?pick(lateral<0?'pkShimmyL':'pkShimmyR','pkHang'):pick(kind==='wallclimb'?'pkScramble':'pkLadder','climbUp');
     loop=true;speed=stationary?0:Math.abs(lateral)>.01?Math.abs(lateral):vertical;
     // The ladder source rises .474849 bind-hip heights in .766667 seconds. Match its contact cycle to real
     // controller displacement, so avatar height, blocked travel and faster game modes do not cause foot skating.
     if(travel!==null)speed=Math.sign(speed)*clamp(travel/Math.max(.001,api.bindHipHeight()*(.474849/.766667)),0,8);
     else speed*=Number.isFinite(move.speed)?clamp(move.speed,0,8):1;
     start=stationary?A.duration(id)*.25:t*speed;
    };
    if(kind==='slide'){id=t<.12?'slideStart':'slideLoop';loop=id==='slideLoop';speed=id==='slideStart'?A.duration(id)/.12:1;start=loop?t-.12:t*speed;synced=true;}
    else if(kind==='dive'||kind==='dash'){id='dash';speed=1.3;start=t*speed;synced=true;}
    else if(kind==='roll')timed(pick('pkRoll','roll'));
    else if(kind==='warp')timed(pick(({hopLeft:'pkHopL',hopRight:'pkHopR',hopUp:'pkHopUp'})[move.action],'pkLeap','dash'));
    else if(kind==='vault'){timed(pick('pkVault','climbUp'));if(id==='pkVault'){const lead=.2,span=Math.max(.01,A.duration(id)-lead);speed=duration?span/duration:1;start=lead+Math.min(t*speed,span);}}
    else if(kind==='climb')timed(pick('pkClimb','climbUp'));
    else if(kind==='ladderExit')timed(pick('pkLadderExit','pkClimb','climbUp'));
    else if(kind==='ladderEnter'||kind==='pipe'&&move.phase==='enter')timed(pick('pkLadderEnter','climbUp'));
    else if(kind==='wallclimb'||kind==='pipe'||kind==='rope')climbing();
    else if(kind==='scramble'){timed(pick('pkScramble','climbUp'),true);speed=Number.isFinite(move.speed)?clamp(move.speed,0,8):1;start=t*speed;}
    else if(kind==='hangdrop'){id=pick('pkHangDrop','jumpLoop');start=Math.min(t,A.duration(id));synced=true;}
    else if(kind==='hang'||kind==='bar'){const sh=move.shimmy||0;id=pick(sh<0?'pkShimmyL':sh>0?'pkShimmyR':'pkHang','climbUp');loop=true;speed=Number.isFinite(move.speed)?clamp(move.speed,0,8):1;start=t*speed;}
    // Keep the authored first strides, then leave its push-off tuck for a banked sprint loop.
    else if(kind==='wallrun'){const w=pick(...(move.side>0?['pkWallRunR','pkWallRun']:['pkWallRun']));if(w&&t<.6){id=w;start=Math.min(t,A.duration(w));synced=true;}else{id='sprint';loop=true;speed=1.15;start=Math.max(0,t-.6)*speed;}}
    const sliding=api.playing('slideStart')||api.playing('slideLoop');
    // Explicit play('pkRoll') calls remain independent; only controller-owned rolls stop with their traversal.
    for(const L of state.layers)if((L.traversal||traversalClips.has(L.id)&&L.id!=='pkRoll')&&L.id!==id){L.out=true;L.fade=.16;}
    if(id){
     api.stop('slideExit',.16);api.stop('jumpStart',.12);api.stop('jumpLand',.12);
     let L=state.layers.find(L=>L.id===id&&!L.out);
     if(!L){
      // Reversing input during a fade reuses its layer instead of adding another copy of the same clip.
      L=state.layers.find(L=>L.id===id&&L.traversal&&L.out);
      if(L){L.out=false;L.fade=.16;}
      else L=api.play(id,{fade:blend,mask:'full',weight:style?style.commit*.01:.92,loop,speed,start,hold:!loop});
     }
     if(L){L.traversal=true;L.speed=speed;L.loop=loop;L.hold=!loop;if(synced)L.syncTime=start;else delete L.syncTime;}
    }else if(sliding&&!state.airborne)api.play('slideExit',{fade:.16,speed:1.5,mask:'full',weight:.8});
   },
   // Jab with the hand furthest back; returns the seconds until the fist lands.
   punch(target){const s=sides[state.punches++%2];s.punch={t:0,target:target?toLocal(target):s.shoulder.clone().add(new T.Vector3(-s.sign*.08,.02,.62))};return .12;},
   // fall:false (light gunfire): a run of hits rocks the body but does not knock it over; only a hard hit (strength >= 1.8) does.
   hit(direction,strength=1,{zone='chest',fall=true}={}){const d=direction.clone().applyQuaternion(group.getWorldQuaternion(new T.Quaternion()).invert());d.y=0;if(d.lengthSq()>1e-6)d.normalize();
    state.hits=(state.hits||[]).filter(t=>state.time-t<1.3);state.hits.push(state.time);if(!canonical&&!ragdoll.active&&!root.GardenCharacterMotion.serverDecides&&(strength>=1.8||fall&&state.hits.length>=3)){state.hits=[];api.knockdown(direction,Math.max(strength,1.4));return 'down';}
    state.flinch=state.time+2.5;state.hitPitch.v+=d.z*9.5*strength;state.hitRoll.v-=d.x*9.5*strength;state.headPitch.v+=d.z*(zone==='head'?26:9)*strength;if(zone==='leg'){state.crouch??={x:0,v:0};state.crouch.v+=4*strength;}if(zone==='arm')state.hitRoll.v+=4*strength;state.stumble.v.addScaledVector(d,.9*strength);return 'hit';},
   // Knocked down: an explicit call, a hard hit, or the third hit in quick succession.
   // 1 while knocked down, falling to 0 as the character gets up; 0 when standing.
   downAmount:()=>ragdoll.active?1:ragdoll.recovering?Math.max(ragdoll.recoverLeft,.01):getUpLeft>0?Math.max(.01,getUpLeft/getUpTotal*.99):0,
   // Ground hold (a tackle you stay on): pin(true) keeps a knocked-down body down; strike() lands a blow on it.
   pin(on=true){return !canonical&&ragdoll.pin(on);},
   pinned:()=>ragdoll.active&&ragdoll.pinned,
   strike(part,impulse){if(!canonical&&ragdoll.active)ragdoll.strike(part,impulse);},
   // Where a joint of the ragdolled body is in the world (null while standing).
   ragdollPoint:name=>ragdoll.active?ragdoll.point(name):null,
   knockdown(direction,strength=1.5,{stay=false,launch=null,carry=null,drop=0,lie=0}={}){if(canonical)throw Error('Canonical knockdown belongs to the authoritative physics actor.');if(ragdoll.active&&!stay)return;const d=direction.clone().setY(0);if(d.lengthSq()<1e-6)d.set(0,0,-1);d.normalize();ragdoll.start(d,strength,stay,launch,carry,{drop,lie});},
   update(dt,options={}){
    dt=clamp(dt||0,0,1/20);
    if(ragdoll.active){state.time=(state.time||0)+dt;ragdoll.update(dt);if(state.held)state.held.mesh.visible=false;
     // It has stopped moving and will get up: from where it lies, with the get-up clip, if the owner asked for that.
     if(!ragdoll.active&&!canonical&&api.onGetUp){const off=ragdoll.standFromHere();if(off){api.onGetUp(off);const len=root.GardenAnim?.duration?.('getUp')||0;if(len>0){api.play('getUp',{fade:.12,mask:'full',speed:1.2});getUpTotal=getUpLeft=len/1.2;}}}
     return;}
    if(getUpLeft>0)getUpLeft=Math.max(0,getUpLeft-dt);
    api.procedural(dt,options);
    if(ragdoll.recovering)ragdoll.blend(dt);
   },
   procedural(dt,{velocity=null,treadmill=0,wave=false,wade=0,flow=null}={}){
    vi=qi=0;
    const scale=group.scale.x||1;
    // Measured motion in the character's own frame, so network smoothing or player input both drive the gait.
    const at=group.getWorldPosition(worldPosition);wm.copy(group.matrixWorld).invert();
    if(velocity)state.velocity.copy(velocity);else if(dt>0&&state.time!==null&&at.distanceTo(state.last)<1.5)state.velocity.subVectors(at,state.last).divideScalar(dt);else state.velocity.set(0,0,0); // a jump in position is a teleport, not a sprint
    if(state.velocity.length()>9)state.velocity.setLength(9);
    if(nat.lastY!==null&&dt>0&&Math.abs(at.y-nat.lastY)<2)nat.vy=(at.y-nat.lastY)/dt;nat.lastY=at.y;if(state.airborne)nat.fallVy=Math.min(nat.fallVy,nat.vy);
    state.last.copy(at);state.time=(state.time||0)+dt;
    const yaw=group.rotation.y;if(state.lastYaw!==null&&dt>0)state.yawRate+=(wrap(yaw-state.lastYaw)/dt-state.yawRate)*(1-Math.exp(-10*dt));state.lastYaw=yaw;
    const moving=movingLocal.copy(state.velocity).setY(0).applyAxisAngle(worldUp,-yaw).divideScalar(scale);
    if(treadmill>0&&moving.lengthSq()<.04)moving.set(0,0,treadmill/scale);
    const speed=moving.length(),turning=Math.abs(state.yawRate)*.45;
    state.speed+=(Math.max(speed,turning)-state.speed)*(1-Math.exp(-8*dt));
    const gait=state.speed,w=smooth(.04,.5,gait);state.weight=w;
    const heading=headingLocal.copy(moving);if(speed>.05)heading.normalize();else heading.set(0,0,0);
    // Orientation warping: the body keeps facing where it looks, so the hips turn towards the way the feet travel and the
    // spine turns the chest back. One forward walk, jog or sprint then covers every direction; past about 115 degrees the
    // hips face the other way and the stride plays backwards (a backpedal). Off for the canonical pose and ?natural=0.
    // With the 8-way set loaded (assets/anim: kWalk*, kRun*, kSprint*) the legs play a real strafe or backpedal, so the
    // hips stay square to the look and nothing is warped. Bodies with their own gait (a zombie's shamble, an agent's formal
    // walk) use the same set: their own clip replaces the forward loop it stands for (see `styled` below).
    const A0=root.GardenAnim,dirSet=!canonical&&natural.feet&&api.animTune.loco&&api.animTune.dir!==false&&!!A0?.ready?.()&&A0.has('kWalkL');
    nat.warp??={x:0,v:0};let travel=0,warpTarget=0;const warping=!canonical&&natural.feet&&!state.airborne&&!dirSet;
    if(warping&&speed>.25){travel=Math.atan2(heading.x,heading.z);
     if(nat.reverse){if(Math.abs(travel)<1.75)nat.reverse=false;}else if(Math.abs(travel)>2.05)nat.reverse=true;
     warpTarget=clamp(nat.reverse?wrap(travel-Math.PI):travel,-1.3,1.3)*smooth(.25,1.1,speed);}
    else if(speed<=.25||!warping)nat.reverse=false;
    scalar(nat.warp,warpTarget,dt,3.4,.95);const warp=warping||Math.abs(nat.warp.x)>.002?nat.warp.x:0;
    // How well the stride lines up with the hips (1: the feet travel the way the hips face, or straight back in a backpedal).
    const strideFit=dirSet?1:warping?speed>.25?smooth(.2,.85,(nat.reverse?-1:1)*Math.cos(travel-warp)):1:smooth(.2,.85,heading.z);
    const stance=T.MathUtils.lerp(.62,.42,smooth(3,6,gait)),cycle=Math.min(1.15+.22*gait,.85/stance),stride=stance*cycle;
    // Turning on the spot takes quicker, shorter steps than walking at the same measured speed.
    const turnSteps=!canonical&&natural.feet&&speed<.5?clamp(Math.abs(state.yawRate)*.75,0,1.6):0;
    if(!reduced)state.phase=(state.phase+Math.max(gait,turnSteps)*dt/cycle)%1;
    const run=smooth(3.5,5.5,gait),offsets=gaitOffsets;
    const shotLayer=state.layers.find(L=>L.id==='pistolShoot'&&!L.out),reloadLayer=state.layers.find(L=>L.id==='pistolReload'&&!L.out),reachLayer=state.layers.find(L=>(['pickup','interact','chestOpen'].includes(L.id))&&!L.out);
    const shot=shotLayer&&shotLayer.t<.22?Math.sin(shotLayer.t/.22*Math.PI)*shotLayer.w:0,reload=reloadLayer?Math.sin(clamp(reloadLayer.t/reloadLayer.dur,0,1)*Math.PI)*reloadLayer.w:0,reach=reachLayer?Math.sin(clamp(reachLayer.t/reachLayer.dur,0,1)*Math.PI)*reachLayer.w:0;
    const viewEase=1-Math.exp(-10*dt);view.first+=(view.firstTarget-view.first)*viewEase;view.sprint+=(view.sprintTarget-view.sprint)*viewEase;view.yaw+=(view.yawTarget-view.yaw)*viewEase;view.pitch+=(view.pitchTarget-view.pitch)*viewEase;
    // Airborne legs can use the authored tuck; grounded contact is restored below.
    // Landing weight: the landing clip and an extra sink into the knees both scale with how fast the body came down,
    // so a hop barely dips and a long drop sinks deep before standing up again.
    let landWeight=.85;if(!canonical&&natural.hands&&wasFlying&&!state.airborne){const fall=clamp(-nat.fallVy,0,14);landWeight=clamp(.18+fall*.07,.18,.9);state.crouch??={x:0,v:0};state.crouch.v+=clamp(fall-1.5,0,12)*1.4;nat.fallVy=0;}
    if(state.airborne!==wasFlying){api.stop(state.airborne?'jumpLand':'jumpStart',.1);if(!state.layers.some(L=>L.traversal&&!L.out)&&!state.layers.some(L=>!L.out&&['stealthAssassin','stealthVictim'].includes(L.id))&&(state.airborne||!api.playing('jumpLand')&&!api.playing('roll')&&!api.playing('pkRoll')))api.play(state.airborne?'jumpStart':'jumpLand',{fade:.08,speed:2.2,mask:'full',weight:state.airborne?.85:landWeight});wasFlying=state.airborne;}
    pelvis.position.copy(pelvisRest);for(const b of model.skeleton.bones)b.quaternion.identity();
    // Pelvis: drop on each footfall, shift over the planted foot, twist with the stride. Springs keep it heavy.
    const ph=state.phase*Math.PI*2,bob=-(.018+.03*run)*w*(.5+.5*Math.cos(2*ph)),sway=.02*w*(1-run)*Math.sin(ph);
    const breath=reduced?0:Math.sin(state.time*1.6)*.004*(1-w);
    spring(state.stumble,v3.set(0,0,0),dt,2.2,.82);
    state.crouch??={x:0,v:0};scalar(state.crouch,state.crouchTarget||0,dt,9,.95);
    const rollWeight=state.layers.reduce((w,L)=>['roll','pkRoll'].includes(L.id)?Math.max(w,L.w*L.weight):w,0);
    const crouch=clamp(state.crouch.x,0,1)*(1-clamp(rollWeight,0,1));
    pelvis.position.add(v3.set(sway+state.stumble.x.x,bob+breath+(state.airborne?.06:0)-pelvisRest.y*.34*crouch,state.stumble.x.z+pelvisRest.y*.06*crouch));
    nat.bob=bob*scale;nat.dip=Math.max(0,crouch-(state.crouchTarget||0))*pelvisRest.y*.34*scale;
    pelvis.rotation.set(0,.13*w*Math.sin(ph)*(1-.4*run),0);
    // Reaching for something beyond arm's length bends the whole torso towards it.
    let reachLean=0;for(const s of sides)if(s.touch&&s.touchWeight.x>.01){const t=localTemp(s.touch.point);reachLean=Math.max(reachLean,clamp((t.distanceTo(s.shoulder)-s.reach*.92)*1.6,0,.45)*clamp(s.touchWeight.x,0,1)*smooth(0,.2,t.z-s.shoulder.z));}
    const weighty=!canonical&&natural.weight;if(weighty&&dt>0){nat.accel+=((speed-nat.lastSpeed)/dt-nat.accel)*(1-Math.exp(-8*dt));}nat.lastSpeed=speed;
    scalar(state.lean,clamp(moving.z*.035+run*.08,-.12,.22)+reachLean+(weighty?clamp(nat.accel*.03,-.16,.14):0),dt,2.5,weighty?.5:.7);
    {const alive=!canonical&&natural.life,k=alive?.05+.045*run:.05,lim=alive?.12+.09*run:.12;scalar(state.bank,clamp(-state.yawRate*k*w,-lim,lim),dt,2,.8);}
    // A blow rocks the body and it comes back to rest without wobbling round (well damped: it used to overshoot like a bobblehead).
    scalar(state.hitPitch,0,dt,2.4,.74);scalar(state.hitRoll,0,dt,2.4,.74);scalar(state.headPitch,0,dt,3.2,.7);
    scalar(state.guard,Math.max(state.guardTarget,state.time<(state.flinch||0)?1:0),dt,4,.9);
    scalar(state.wave,wave?1:0,dt,3,.9);scalar(state.hold,state.held&&state.held.kind!=='axe'&&state.held.kind!=='c4'?1:0,dt,4,.9);
    // Holding a gun: the chest and head follow the aim.
    const aimLocal=state.aimPoint&&state.hold.x>.01?localTemp(state.aimPoint):null;scalar(state.wade,clamp(wade,0,1),dt,2.2,.8);
    let twist=0;
    for(const s of sides)if(s.punch){const t=s.punch.t;twist+=-s.sign*.42*(t<.06?-t/.06*.3:t<.2?Math.sin((t-.06)/.14*Math.PI/2):Math.max(0,1-(t-.2)/.18));}
    spineLow.rotation.set(state.lean.x+state.hitPitch.x*.6+.38*clamp(state.crouch.x,0,1),-pelvis.rotation.y*1.6+twist*.4,state.bank.x+state.hitRoll.x*.6);
    // Head and chest share the turn towards whatever the character is looking at.
    let lookYaw=0,lookPitch=0;
    // Without a set target, glance at the local player when they come close and stand in front.
    let focus=aimLocal?state.aimPoint:state.look;const near=canonical?null:root.GardenCharacterMotion.attention;
    if(!focus&&near){const d=localTemp(near).sub(headRest);const r=Math.hypot(d.x,d.z)*scale;if(r>.6&&r<4.5&&d.z>0)focus=near;}
    if(focus){const t=localTemp(focus).sub(headRest);lookYaw=clamp(Math.atan2(t.x,t.z),-1.1,1.1);lookPitch=clamp(-Math.atan2(t.y,Math.hypot(t.x,t.z)),-.6,.6);if(Math.abs(Math.atan2(t.x,t.z))>1.9)lookYaw=lookPitch=0;}
    scalar(state.lookYaw,lookYaw,dt,1.6,.85);scalar(state.lookPitch,lookPitch,dt,1.6,.85);
    spineHigh.rotation.set(state.lookPitch.x*(.2+.25*state.hold.x)+state.hitPitch.x*.4+breath*2,state.lookYaw.x*(.25+.35*state.hold.x)+twist*.6,state.hitRoll.x*.4);
    neck.rotation.set(state.lookPitch.x*.35,state.lookYaw.x*.3,0);
    head.rotation.set(state.lookPitch.x*.45+state.headPitch.x,state.lookYaw.x*.45,0);
    // Legs: each foot moves back at walking speed while planted and arcs forward while lifted, so it never slides.
    // Natural feet: a planted foot is pinned to its spot on the ground in the world (turns, speed changes and network
    // smoothing cannot drag it), feet follow the ground's height and slope, the pelvis drops for the lower foot, and a
    // standing turn takes small steps instead of spinning on the spot.
    const G=!canonical&&natural.feet&&!state.airborne&&!ragdoll.recovering?root.GardenCharacterMotion.ground:null,rootY=at.y;
    const groundAt=(x,z)=>{const g=G(x,z,rootY+.55);return Number.isFinite(g)&&g>rootY-.4&&g<rootY+.5?g:rootY;};
    let lowest=0;const fwdW=tempV(Math.sin(yaw),0,Math.cos(yaw));
    for(const [i,s] of sides.entries()){
     const p=(state.phase+i*.5)%1;let offset,lift,swingT=-1;
     if(p<stance){offset=stride*(.5-p/stance);lift=0;}else{swingT=(p-stance)/(1-stance);offset=stride*(smooth(0,1,swingT)-.5);lift=Math.sin(swingT*Math.PI)*(.07+.05*run);}
     offsets[i]=offset*w;
     const target=plants[i].target.copy(s.ankle);if(warp)target.applyAxisAngle(worldUp,warp);target.addScaledVector(heading,offset*w).add(v3.set(0,lift*w,0));
     if(state.airborne)target.add(v3.set(0,.16,.05+i*.06));
     const P=plants[i];P.pinned=false;P.pitch=0;
     if(!G){P.on=false;P.step=-1;continue;}
     const wt=worldTemp(target),ground=groundAt(wt.x,wt.z),ankleUp=s.ankle.y;
     const pin=(x,z,g)=>{P.on=true;P.point.set(x,g,z);P.yaw=yaw;};
     const pinnedLocal=()=>{const l=localTemp(P.point);l.y+=ankleUp;return l;};
     if(w>.04){
      P.step=-1;
      if(swingT<0){if(!P.on)pin(wt.x,wt.z,ground);const l=pinnedLocal();if(l.distanceTo(target)>.45/scale)pin(wt.x,wt.z,ground);else{target.copy(l);P.pinned=true;}}
      else{if(P.on){P.release.copy(P.point);P.releasing=true;P.on=false;}
       target.y+=(ground-rootY)/scale;
       if(P.releasing){const k=smooth(0,.4,swingT);if(k>=1)P.releasing=false;else{const l=localTemp(P.release);l.y+=ankleUp+lift*w;target.lerp(l,1-k);}}}
     }else{
      // Standing: feet stay put; a foot left behind by a turn or a drift steps back under the body, one at a time.
      const rest=copyV(target);rest.y+=(ground-rootY)/scale;
      if(!P.on&&P.step<0)pin(wt.x,wt.z,ground);
      if(P.step>=0){P.step=Math.min(1,P.step+dt/.26);const k=smooth(0,1,P.step);const a=localTemp(P.from),b=localTemp(P.to);a.y+=ankleUp;b.y+=ankleUp;target.copy(a).lerp(b,k);target.y+=Math.sin(k*Math.PI)*.06;if(P.step>=1){P.step=-1;pin(P.to.x,P.to.z,P.to.y);}}
      else{const l=pinnedLocal(),other=plants[1-i];if((l.distanceTo(rest)>.16/scale||Math.abs(wrap(yaw-P.yaw))>.55)&&other.step<0){P.step=0;P.from.copy(P.point);P.to.set(wt.x,ground,wt.z);}target.copy(l);P.pinned=true;}
     }
     if(swingT<0||w<=.04){const a=copyV(wt).addScaledVector(fwdW,.12),b=copyV(wt).addScaledVector(fwdW,-.12);P.pitch=-Math.atan2(groundAt(a.x,a.z)-groundAt(b.x,b.z),.24);}
     lowest=Math.min(lowest,target.y-ankleUp-lift*w);
    }
    scalar(nat.drop,G?clamp(-lowest*scale,0,.3):0,dt,10,.9);
    if(nat.drop.x>1e-4)pelvis.position.y-=nat.drop.x/scale;
    if(pelvis.parent===group)pelvis.updateMatrixWorld(true);else group.updateMatrixWorld(true);// the bones, once, now that the hips are settled
    for(const [i,s] of sides.entries()){
     const p=(state.phase+i*.5)%1,P=plants[i],target=P.target;
     if(P.pinned){s.foot.x.copy(target);s.foot.v.set(0,0,0);}else spring(s.foot,target,dt,14,.9);
     s.footTarget.copy(worldTemp(s.foot.x));s.footPole.copy(v3.set(s.sign*.15,0,1).applyAxisAngle(worldUp,warp).add(s.hip).applyMatrix4(group.matrixWorld).sub(worldTemp(s.hip)));
     solve(s.leg,s.footTarget,s.footPole);
     e.set(-Math.sin(p<stance?0:((p-stance)/(1-stance))*Math.PI)*.35*w*(P.pinned?0:1)+P.pitch,0,0);
     s.footRotation.copy(worldQuat(group,tempQ()));if(warp)s.footRotation.multiply(tempQ().setFromAxisAngle(worldUp,warp));s.footRotation.multiply(tempQ().setFromEuler(e));orient(s.leg.end,s.footRotation);
    }
    // Arms: swing opposite the legs, then blend towards guard, wave, touch and punch targets.
    for(const [i,s] of sides.entries()){
     const swing=-offsets[i]*.55*(1+run*.4);
     const target=copyV(s.handRest).add(v3.set(-s.sign*.03*run,.12*run+.18*Math.max(0,swing),swing+.05*run));
     if(state.airborne)target.add(v3.set(s.sign*.12,.2,0));
     const lift=api.tune.guardLift;target.lerp(copyV(s.shoulder).add(v3.set(-s.sign*.08,.02+lift+(i?0:.03),.3+lift*.6)),state.guard.x);
     // Wading through brush: hands rise to the chest and sweep outwards in time with the stride, parting the leaves.
     if(state.wade.x>.001){const sweep=Math.sin((state.phase+i*.5)*Math.PI*2);const lift=api.tune.wadeLift;target.lerp(copyV(s.shoulder).add(v3.set(s.sign*(.27+.1*sweep)*(1-lift*1.5),-.03+lift+.05*Math.max(0,-sweep),.17+lift*1.4+.07*sweep)),state.wade.x*.85);}
     if(s.sign<0&&state.wave.x>.001)target.lerp(copyV(s.shoulder).add(v3.set(-.34,.42+.04*Math.sin(state.time*9),.08+.07*Math.sin(state.time*7))),state.wave.x);
     scalar(s.touchWeight,s.touchTarget||0,dt,3.2,.85);
     let pose=null,hz=6,zeta=.72;
     // Gun grip: right hand on the grip under the right shoulder, left hand forward on the barrel (a pistol is held out
     // in both hands), both turned up or down to the aim's pitch.
     if(state.hold.x>.01){const R=sides[1],pistol=state.held?.kind==='pistol',sh=R.shoulder;
      const off=pistol?(s===R?v3.set(.06,-.1,.44):v3.set(.1,-.12,.4)):(s===R?v3.set(.04,-.16,.26):v3.set(.2,-.15,.56));
      let pitch=0;if(aimLocal){const d=copyV(aimLocal).sub(sh);pitch=clamp(Math.atan2(d.y,Math.hypot(d.x,d.z)),-.9,.9);}
      const y=off.y*Math.cos(pitch)+off.z*Math.sin(pitch),z=off.z*Math.cos(pitch)-off.y*Math.sin(pitch);
      target.lerp(bend.set(sh.x+off.x,sh.y+y,sh.z+z),state.hold.x);
      // Lower and tuck the launcher on a sprint, then settle back to the aimed grip.
      // The world rig's normal grip sits below a level first-person view. Raise
      // and extend it only for that view, with a smaller sprint tuck to keep hands visible.
      target.y+=view.first*.22-view.sprint*(.13-.055*view.first);target.z+=view.first*.16-view.sprint*(.09-.04*view.first);target.x-=view.sprint*.035;
      target.y+=(shot*.055-reload*.035);target.z-=(shot*.085+reload*.05);
      if(s!==R){target.x+=reload*.12;target.y+=reload*.065;target.z-=reload*.16;}
      if(s===R){target.z+=reach*.16;target.y-=reach*.12;}
      hz=10;zeta=.8;}
     // Visible first-person hands have their own small stride / look lag. Touch,
     // punch and authored action layers still win, so contact and reloads remain intact.
     if(view.first>.001){
      if(s.sign<0){target.z+=reach*.12*view.first;target.y+=reach*.06*view.first;}
      if(state.hold.x<.95)target.lerp(copyV(s.shoulder).add(v3.set(-s.sign*.025,-.28+swing*.22,.23+swing*.45)),view.first*(.32+.3*run)*(1-state.hold.x));
      if(view.enabled){target.x+=(view.sway?(Math.sin(ph)*.012*w-view.yaw*.009)*view.first:0);target.y+=(view.bob?(Math.cos(ph*2)*.009*w-view.pitch*.012)*view.first:0);}
     }
     if(s.touch&&s.touchWeight.x>.001){const t=localTemp(s.touch.point);target.lerp(t,clamp(s.touchWeight.x,0,1));pose=s.touch;hz=8;}
     if(s.punch){
      const t=s.punch.t,guardPos=copyV(s.shoulder).add(v3.set(-s.sign*.07,.1+api.tune.guardLift,.24+api.tune.guardLift*.6));
      const out=t<.06?0:t<.2?smooth(0,1,(t-.06)/.14):1-smooth(.2,.38,t);
      target.copy(guardPos).lerp(s.punch.target,out);hz=t<.2?16:9;zeta=t<.2?.55:.8;pose={kind:'punch'};
      s.punch.t+=dt;if(s.punch.t>.4)s.punch=null;
     }
     // Counter-swing the opposite arm, open on descent, sweep back when absorbing impact.
     s.strideWeight=0;
     if(flow&&!canonical&&!reduced&&!pose&&!s.punch&&state.guard.x<.02&&state.hold.x<.01&&state.wade.x<.05){
      const {drive,rise,brace,compress,brake,bank}=flow;
      const pump=clamp(-offsets[i]*2,-1,1),lead=s.sign*Math.cos(ph);
      const weight=clamp(drive*.74+rise+brace+compress+brake*.6,0,1);
      if(weight>.001){
       const x=s.sign*(.04+.29*brace+.11*brake)+bank*.06;
       const y=-.26+view.first*(.13*drive+.12*brace+.1*rise)+.21*pump*drive+.14*rise*(1+lead)+.15*brace-.13*compress;
       const z=.18+.08*view.first+.30*pump*drive+.18*rise*lead+.21*brace-.32*compress+.12*brake;
       target.lerp(copyV(s.shoulder).add(v3.set(x,y,z)),weight);
       s.strideWeight=weight;
      }
     }
     spring(s.hand,target,dt,hz,zeta);
     // Elbows trail behind in a swing but drop under the hands when they come up to guard, punch or touch.
     const up=Math.max(state.guard.x,s.punch?1:0,clamp(s.touchWeight.x,0,1)*.7,state.hold.x);
     const pole=v2.set(s.sign*.5,-.2,-1).lerp(bend.set(s.sign*.45,-1,-.1),up).lerp(bend.set(s.sign,-.3,-.3),state.wade.x*(1-up));
     s.contactTarget.copy(worldTemp(s.hand.x));s.contactPole.copy(v3.copy(pole).add(s.shoulder).applyMatrix4(group.matrixWorld).sub(worldTemp(s.shoulder)));
     solve(s.arm,s.contactTarget,s.contactPole);
     // Turn the palm to suit the contact: flat on a wall, reaching into a grab, knuckles forward in a punch.
     if(!pose&&state.guard.x>.05)pose={kind:'guard'};
     if(pose){
      const rootQ=worldQuat(group,tempQ());let finger,palm;
      if(pose.kind==='press'&&pose.normal){const n=copyV(pose.normal).normalize();finger=tempV(0,1,0).addScaledVector(n,-n.y);if(finger.lengthSq()<1e-4)finger.set(0,0,1);finger.normalize().applyAxisAngle(n,s.sign*.35);palm=copyV(n).negate();}
      else if(pose.kind==='guard'){finger=tempV(0,.8,.6).applyQuaternion(rootQ);palm=tempV(-s.sign,0,-.25).applyQuaternion(rootQ);}
      else{const from=worldTemp(s.shoulder),to=worldTemp(s.hand.x);finger=to.sub(from).normalize();palm=tempV(0,-1,0).applyQuaternion(rootQ);if(pose.kind!=='punch')palm.lerp(tempV(-s.sign,0,0).applyQuaternion(rootQ),.6);}
      const wq=basis(finger,palm.addScaledVector(finger,-palm.dot(finger)).normalize()).multiply(s.bindHand);
      const weight=pose.kind==='punch'?1:pose.kind==='guard'?clamp(state.guard.x,0,1):clamp(s.touchWeight.x,0,1);
      orient(s.arm.end,worldQuat(s.arm.end,tempQ()).slerp(wq,weight));
     }
     worldQuat(s.arm.end,s.contactRotation);
     // Fists for guard and punches, a half grip when reaching to grab, flat palms on walls, relaxed otherwise.
     const kind=s.touch&&s.touchWeight.x>.3?s.touch.kind:null;
     const curl=kind==='press'?.03:kind==='grab'?.6:state.hold.x>.5?1.15:s.punch||state.guard.x>.5?1.45:state.wade.x>.4?.12:s.sign<0&&state.wave.x>.5?.08:.25;
     scalar(s.curl,curl,dt,s.punch?10:5,.85);
     // A fist closes the splay and folds the thumb across; a flat hand on a wall keeps the fingers apart.
     const close=clamp((s.curl.x-.3)/1.1,0,1);
     for(const f of s.fingers)f.chain.forEach((b,j)=>{b.quaternion.setFromAxisAngle(f.axis,s.curl.x*(f.thumb?[.55,.6,.5][j]:[1.55,1.1,.7][j]));
      if(j===0&&close>0){b.quaternion.premultiply(q1.setFromAxisAngle(f.across,f.spread*.9*close));if(f.thumb)b.quaternion.premultiply(q1.setFromAxisAngle(f.long,f.wrapSign*.85*close));}});
     if(s.touchWeight.x<.002&&!s.touchTarget)s.touch=null;
    }
    // Blend authored movement with directional footwork. A forward sprint clip
    // cannot drive sideways/backward feet: that made strafing twist and skate.
    const A=root.GardenAnim;
    if(A?.ready()){
     const busy=state.hold.x>.05||sides.some(s=>s.touchWeight.x>.05||s.punch)||state.guard.x>.08;
     let full=0,traversalFull=0;for(const L of state.layers){if(Number.isFinite(L.syncTime)){L.t=L.syncTime;delete L.syncTime;}else L.t+=dt*L.speed;if(!L.loop&&L.t>=L.dur){if(L.hold)L.t=L.dur;else L.out=true;}
      const target=L.out?0:1,rate=dt/Math.max(.01,L.fade);L.w=target>L.w?Math.min(target,L.w+rate):Math.max(target,L.w-rate);/* settle on the target: at w=1 the old else-branch faded a held layer out every other frame */if(L.mask==='full'){if(L.traversal)traversalFull+=L.w*L.weight;else full=Math.max(full,L.w*L.weight);}}
     full=Math.max(full,Math.min(1,traversalFull));
     let layerCount=0;for(const L of state.layers)if(!(L.out&&L.w<=0))state.layers[layerCount++]=L;state.layers.length=layerCount;
     const M=A.masks(),noArms=k=>{const key=k+'-noarms';M[key]??=M[k].map((v,i)=>M.arms[i]?0:v);return M[key];},list=animList;list.length=0;animCount=locoCount=0;
     loco.length=0;
     if(api.animTune.loco){const gait=state.weight,jog=smooth(2.7,4.3,state.speed),sprint=smooth(4.5,6.3,state.speed),grounded=state.airborne?0:1;
      state.locoK+=(gait*grounded-state.locoK)*(1-Math.exp(-9*dt));state.idleK+=((1-gait)*grounded-state.idleK)*(1-Math.exp(-6*dt));
      travelMask??=M.full.slice();
      const forwardBlend=strideFit,baseMask=busy?noArms('full'):M.full;
      for(let i=0;i<travelMask.length;i++)travelMask[i]=baseMask[i]*(state.airborne?1:i===0?.2:!M.upper[i]?.35*forwardBlend:1);
      const mask=travelMask;
      const add=(id,weight,walking=false)=>{const swap=api.gait?.[id];if(swap&&A.has(swap))id=swap;/* a per-body gait (battle-arena.js enemies: an agent's formal walk, a zombie's shamble) */weight*=1-full;if(weight<=.005||!A.has(id))return;const entry=locoEntries[locoCount++];entry.id=id;entry.weight=Math.round(weight*1000)/1000;loco.push(entry);addAnim(id,walking?(((nat.reverse?(stance-state.phase+1)%1:state.phase)+A.phase0(id))%1)*A.duration(id):(state.time||0)%A.duration(id),weight,mask);};
      // Adjacent gaits crossfade at one shared footfall phase instead of popping.
      const mmDb=dirSet&&api.animTune.mm!==false&&root.GardenMotionMatch?root.GardenMotionMatch.build(A):null;nat.mmOn=!!mmDb;
      if(mmDb){
       // Motion matching (motion-match.js): every tenth of a second once a clip has played for 0.3 s
       // (at once when the body starts or stops, or a turn clip nears its end), the frame of
       // the locomotion set that best fits the pose playing now and the path predicted for the next 0.6 s takes over.
       // Directional loops run on the procedural footfall clock (so the planted feet and the clip agree, and the playback
       // speed follows the ground speed); a switch between loops keeps the phase, a start from standing or a turn takes
       // the matched frame's phase, so the first step is the foot that is ready. Idle and turns run on their own clocks
       // (a turn at the body's turn rate). The switch itself is smoothed by the inertial blend below.
       const hipY=pelvisRest.y||1,vx=moving.x/hipY,vz=moving.z/hipY,mm=nat.mm??={id:null,t:0,next:0,vx:0,vz:0,ax:0,az:0,switches:0};
       if(dt>0){const k=1-Math.exp(-4*dt);mm.ax+=((vx-mm.vx)/dt-mm.ax)*k;mm.az+=((vz-mm.vz)/dt-mm.az)*k;}mm.vx=vx;mm.vz=vz;if(Math.hypot(vx,vz)>.3){mm.dx=vx;mm.dz=vz;}else if(state.idleK>.9){mm.dx=mm.dz=0;}
       const info=id=>A.clip(id),isLoop=id=>/^k(Walk|Run|Sprint)/.test(id||''),turnRate=id=>{const c=info(id);return Math.abs((c?.turn||1.571)/(c?.duration||1));};
       if(mm.id&&!isLoop(mm.id)){const d=A.duration(mm.id);mm.t+=dt*(/^kTurn/.test(mm.id)?clamp(Math.abs(state.yawRate)/turnRate(mm.id),.8,1.9):1);if(info(mm.id)?.loop)mm.t%=d;}
       if(isLoop(mm.id))mm.t=((state.phase+A.phase0(mm.id))%1)*A.duration(mm.id);
       mm.next-=dt;mm.held=(mm.held||0)+dt;const ending=mm.id&&!isLoop(mm.id)&&!info(mm.id)?.loop&&mm.t>A.duration(mm.id)-.2;
       const startStop=mm.id&&(mm.id==='kIdle')!==(Math.hypot(vx,vz)<.3);
       if(!mm.id||ending||mm.next<=0&&(mm.held>=.3||startStop)){mm.next=.1;const r=root.GardenMotionMatch.search(mmDb,{vx,vz,ax:mm.ax,az:mm.az,dx:mm.dx??vx,dz:mm.dz??vz,yawRate:state.yawRate},mm.id?{id:mm.id,t:mm.t}:null,{exclude:ending&&info(mm.id)?.path?mm.id:null,paths:!api.gait?.set});/* a body with its own set (a zombie) moves only on that set: the people's recorded starts and stops carry their posture *//* a recorded start, stop or turn that has run out does not start itself over */
        if(r&&(!r.stay||ending)){if(isLoop(r.id)){if(!isLoop(mm.id))state.phase=((r.t/r.duration-r.phase0)%1+1)%1;mm.t=((state.phase+r.phase0)%1)*r.duration;}else mm.t=r.t;if(mm.id!==r.id){mm.switches++;mm.held=0;}mm.id=r.id;mm.cost=r.cost;}}
       // A recorded clip pulls the footfall clock towards its own (in about a sixth of a second, so a switch never jumps the
       // feet), so the procedural feet plant when its feet do.
       if(info(mm.id)?.path){const ph=root.GardenMotionMatch.phaseAt(mmDb,mm.id,mm.t);if(ph!=null){let e=ph-state.phase;e-=Math.round(e);state.phase=((state.phase+e*Math.min(1,dt*6))%1+1)%1;}}
       const ww=(.85*state.locoK+.55*state.idleK)*(1-crouch)*(1-full);
       // A body with its own gait (battle-enemies.js: gait {walk, jog, sprint, upper, set}) keeps its character. With a
       // `set` (the zombies' 'z': zWalk*, zRun*, zIdle, baked from 100STYLE by tools/animation/bake-100style.cjs) every
       // directional loop and the idle the matcher picks plays as that set's own: forwards, backwards, sideways (diagonals
       // as the nearer of forwards or backwards; a sprint as its run). Otherwise its clip plays in place of the
       // straight-ahead loop of that pace. Loops stay on the footfall clock. `upper` (a zombie's arms) lies over the torso
       // and arms of whatever still plays as the people's: recorded starts, stops and turns, turns on the spot.
       const style=api.gait,pace={Walk:'walk',Run:'jog',Sprint:'sprint'},AXIS={F:'F',FL:'F',FR:'F',L:'L',R:'R',B:'B',BL:'B',BR:'B'};
       const styled=id=>{if(!style||!id)return id;
        if(style.set){const m=/^k(Walk|Run|Sprint|Idle)(F|FL|FR|L|R|B|BL|BR)?$/.exec(id);if(m){const z=style.set+(m[1]==='Idle'?'Idle':m[1]==='Walk'?'Walk':'Run')+(m[2]?AXIS[m[2]]:'');if(A.has(z))return z;}}
        const m=/^k(Walk|Run|Sprint)F$/.exec(id),s=m&&style[pace[m[1]]];return s&&A.has(s)?s:id;};
       const play=styled(mm.id),playT=play===mm.id?mm.t:isLoop(mm.id)?((state.phase+A.phase0(play))%1)*A.duration(play):(state.time||0)%A.duration(play);/* the idle on its own steady clock */
       if(mm.id&&ww>.005){const entry=locoEntries[locoCount++];entry.id=play;entry.weight=Math.round(ww*1000)/1000;loco.push(entry);// A recorded start, stop or turn gives the torso, arms and lean (and a little of the hips); its legs stepped on
        // another clock and a straighter path than ours, so the planted feet keep the legs.
        if(info(mm.id)?.path){nat.pathMask??=mask.slice();for(let i=0;i<mask.length;i++)nat.pathMask[i]=M.upper[i]||i===0?mask[i]:0;}
        addAnim(play,playT,ww,isLoop(mm.id)?mask:info(mm.id)?.path?nat.pathMask:baseMask,play!==mm.id||info(mm.id)?.loop);
        if(style?.upper&&play===mm.id&&A.has(style.upper)){const u=style.upper,uw=ww*.9;const entry2=locoEntries[locoCount++];if(entry2){entry2.id=u;entry2.weight=Math.round(uw*1000)/1000;loco.push(entry2);}
         addAnim(u,((state.phase+A.phase0(u))%1)*A.duration(u),uw,busy?noArms('upper'):M.upper,true);}}
      }else if(dirSet){
       // Eight-way blend: the two clips either side of the travel direction (in the body's own frame), per gait, all on
       // the forward clip's footfall phase so neighbours cross-fade without crossing their feet. Sprints have no backward
       // set: past the side the run takes over.
       const th0=speed>.05?Math.atan2(heading.x,heading.z):0,th=th0,lw=.85*state.locoK*(1-crouch);
       const blend=(gait,dirs,weight,th=th0)=>{if(weight<=.005)return;const ph0=A.phase0('k'+gait+'F'),n=dirs.length;let i=0;while(i<n-1&&!(th>=dirs[i][1]&&th<dirs[i+1][1]))i++;
        let a=dirs[i],b=dirs[(i+1)%n],span=b[1]-a[1];if(span<=0)span+=Math.PI*2;let u=th-a[1];if(u<0)u+=Math.PI*2;u=clamp(u/span,0,1);
        for(const [suffix,k] of [[a[0],1-u],[b[0],u]]){const id='k'+gait+suffix,ww=weight*k*(1-full);if(ww<=.005||!A.has(id))continue;const entry=locoEntries[locoCount++];if(!entry)break;entry.id=id;entry.weight=Math.round(ww*1000)/1000;loco.push(entry);addAnim(id,((state.phase+ph0)%1)*A.duration(id),ww,mask);}};
       const D8=[['B',-Math.PI],['BR',-2.356],['R',-1.571],['FR',-.785],['F',0],['FL',.785],['L',1.571],['BL',2.356]],D5=[['R',-1.571],['FR',-.785],['F',0],['FL',.785],['L',1.571]];
       const side=smooth(1.35,1.75,Math.abs(th)),sp=sprint*(1-side);
       blend('Walk',D8,lw*(1-jog));blend('Run',D8,lw*jog*(1-sp));if(sp>0)blend('Sprint',D5,lw*jog*sp,clamp(th,-1.57,1.57));
      }else{add('walk',.85*state.locoK*(1-crouch)*(1-jog),true);add('jog',.85*state.locoK*(1-crouch)*jog*(1-sprint),true);add('sprint',.85*state.locoK*(1-crouch)*sprint,true);}
      add('crouchWalk',.7*state.locoK*crouch,true);if(!mmDb)add(dirSet&&A.has('kIdle')?'kIdle':'idle',.55*state.idleK*(1-crouch));add('crouchIdle',.65*state.idleK*crouch);
      // In the air: the tuck of a jump, or after a long fall (falling past 7 m/s) the flailing fall loop.
      if(state.airborne){const long=dirSet&&A.has('kFall')?smooth(6,9,-nat.vy):0;add('jumpLoop',.85*(1-long));if(long>0)add('kFall',.85*long);}}
     // Motion selection (trajectory matched): standing still while the body is turned quickly is a turn on the spot, so
     // the feet step round with it (kTurnL / kTurnR, baked with their own turn taken out); the predicted turn over the next
     // half second decides the side and how fast the steps go. Starting to move again cuts it short.
     if(dirSet&&!nat.mmOn&&!state.airborne&&A.has('kTurnL')){const turning=speed<.35&&Math.abs(state.yawRate)>1.3,id=state.yawRate>0?'kTurnL':'kTurnR',other=id==='kTurnL'?'kTurnR':'kTurnL';
      if(turning&&!api.playing(id)&&!state.layers.some(L=>L.traversal&&!L.out)){api.stop(other,.1);api.play(id,{fade:.12,mask:'full',weight:.9,speed:clamp(Math.abs(state.yawRate)*.5/ (Math.abs(A.clip(id)?.turn||1.571)/A.duration(id)),.8,1.9)});}
      else if(!turning&&speed>.6){if(api.playing('kTurnL'))api.stop('kTurnL',.15);if(api.playing('kTurnR'))api.stop('kTurnR',.15);}}
     for(const L of state.layers){let mask=busy&&!L.arms?noArms(L.mask):M[L.mask];
      // Preserve visible camera-space grips for local actions; the same authored
      // action still drives the torso, and progressively regains arms in third person.
      if(view.first>.001&&['pistolShoot','pistolReload','pickup','interact'].includes(L.id)){L.viewMask??=mask.slice();for(let i=0;i<mask.length;i++)L.viewMask[i]=mask[i]*(M.arms[i]?1-view.first:1);mask=L.viewMask;}
      addAnim(L.id,L.t,L.w*L.weight,mask,L.loop,L.traversal?'traversal':null);}
     A.apply(T,model,list);
     // The warp goes on after the clips (they would overwrite it): hips towards travel, chest back towards the look.
     if(warp){pelvis.quaternion.premultiply(q2.setFromAxisAngle(worldUp,warp));spineLow.quaternion.premultiply(q2.setFromAxisAngle(worldUp,-warp*.5));spineHigh.quaternion.premultiply(q2.setFromAxisAngle(worldUp,-warp*.5));}
     if(!canonical&&natural.life&&!reduced&&dt>0)liveliness(dt,{gait,w,run,crouch,focus});
     // Cosmetic torso/clip layers must not detach solved world contacts. Reuse
     // this frame's targets; do not advance gait, springs or action time twice.
     group.updateMatrixWorld(true);
     const freeLegs=state.layers.some(L=>L.mask==='full'&&L.w>.01&&(L.legs||freeLegClips.has(L.id)));
     for(const [i,s] of sides.entries()){
      if(!state.airborne&&!freeLegs){
       // Keep planted feet fixed, but retain the clip's knee lift on the swing.
       // Previously solving both legs at weight 1 erased every new leg animation.
       const phase=(state.phase+i*.5)%1,contact=phase<stance?1:1-smooth(0,.15,(phase-stance)/(1-stance))*smooth(1,.85,(phase-stance)/(1-stance));
       // Keep most of the continuous IK trajectory during the swing as well;
       // releasing it fully let retargeted ankles jump at the contact boundary.
       const blend=1-state.weight*(1-contact)*.35*strideFit;
       const a=copyV(worldPos(s.leg.end,v3)),q=tempQ().copy(worldQuat(s.leg.end,tempQ()));
       a.lerp(s.footTarget,blend);q.slerp(s.footRotation,blend);
       solve(s.leg,a,s.footPole);orient(s.leg.end,q);
      }
      if(s.strideWeight>0&&s.touchWeight.x<=.05&&state.hold.x<=.05){
       const wrist=copyV(worldPos(s.arm.end,v3)).lerp(s.contactTarget,s.strideWeight);
       solve(s.arm,wrist,s.contactPole);
      }
      if((s.touchWeight.x>.05||state.hold.x>.05)&&(canonical||!natural.blend)){solve(s.arm,s.contactTarget,s.contactPole);orient(s.arm.end,s.contactRotation);}
     }
    }
    // Natural blend: when the set of clips changes (a jump starts, a slide ends, a climb hands back) the last frame's pose
    // carries into the new one and the difference fades in about a fifth of a second (inertialization), so nothing pops.
    // Planted legs and hands holding something keep their solved contacts.
    if(!canonical&&natural.blend){
     const bones=model.skeleton.bones,sig=(state.airborne?'a:':'g:')+(nat.reverse?'r:':'')+(nat.mmOn&&nat.mm?.id?nat.mm.id+':':'')+state.layers.filter(L=>!L.out&&L.mask==='full').map(L=>L.id).join(',');
     // Only a change that happens as time passes blends; a zero-time evaluation (a pose sample, a restore) is exact.
     if(dt>0&&nat.rest&&nat.sig&&sig!==nat.sig){nat.inert??=bones.map(()=>new T.Quaternion());bones.forEach((b,i)=>nat.inert[i].copy(nat.rest[i]).multiply(q1.copy(b.quaternion).invert()));nat.inertP.copy(nat.restP).sub(pelvis.position);nat.inertT=0;}
     nat.sig=sig;
     if(dt>0&&nat.inertT<.5){nat.inertT+=dt;const k=Math.exp(-nat.inertT/.065),grounded=!state.airborne,holding=sides.some(s=>s.touchWeight.x>.05)||state.hold.x>.05;
      bones.forEach((b,i)=>{if(grounded&&legBones.has(b)||holding&&armBones.has(b))return;b.quaternion.premultiply(q2.identity().slerp(nat.inert[i],k));});
      if(!grounded)pelvis.position.addScaledVector(nat.inertP,k);}
     // Blending the spine can shift the shoulder. Solve the hand once here,
     // after that shift, refreshing only the bones on the path to the wrist.
     if(A?.ready())for(const s of sides)if(s.touchWeight.x>.05||state.hold.x>.05){
      s.arm.end.updateWorldMatrix(true,false);
      solve(s.arm,s.contactTarget,s.contactPole);orient(s.arm.end,s.contactRotation);
     }
     nat.rest??=bones.map(()=>new T.Quaternion());bones.forEach((b,i)=>nat.rest[i].copy(b.quaternion));nat.restP.copy(pelvis.position);
    }
    // The held weapon follows the right hand: a gun points from the grip at the aim, the axe hangs from the hand.
    if(state.held?.mesh){const m=state.held.mesh,par=group.parent;if(par){if(m.parent!==par)par.add(m);m.visible=true;group.updateMatrixWorld(true);
     const hand=sides[1].arm.end.getWorldPosition(tempV()),fwd=tempV(0,0,1).applyQuaternion(worldQuat(group,tempQ()));
     m.position.copy(par.worldToLocal(copyV(hand)));
     if(state.hold.x>.01){const aim=state.aimPoint&&state.aimPoint.distanceTo(hand)>1.2?state.aimPoint:copyV(hand).addScaledVector(fwd,10);m.lookAt(aim);m.rotateY(Math.PI);if(view.first>.001){m.rotateX(-shot*.12*view.first);m.rotateZ(reload*.3*view.first);}}
     else{m.quaternion.copy(worldQuat(group,tempQ()));if(par.parent)m.quaternion.premultiply(par.getWorldQuaternion(tempQ()).invert());m.rotateX(-1.2);m.position.y-=.05;}}}
   },
   // The old animate(t, stride, waving) signature: callers that only know "walking or not" still get a full gait.
   animate(t,stride=0,waving=false){
    const dt=api._t===undefined?0:t-api._t;api._t=t;
    if(Math.abs(stride)>.015)state.walkHold=.3;else state.walkHold=Math.max(0,state.walkHold-Math.max(0,dt));
    api.update(dt>0?dt:0,{treadmill:state.walkHold>0?1.45:0,wave:waving});
   },
   captureState(){
    if(ragdoll.active||ragdoll.recovering)throw Error('Legacy visual knockdown cannot be checkpointed as authoritative physics.');
    return {version:1,canonical,reduced,rigKey,wasFlying,animateAt:api._t??null,state:codec().encode({...state,held:state.held?{kind:state.held.kind}:null}),view:{...view},tune:{...api.tune},animTune:{...api.animTune},loco:loco.map(v=>({...v})),
     sides:sides.map(s=>codec().encode(Object.fromEntries(sideFields.map(k=>[k,s[k]??(k==='touchTarget'?0:null)])))),
     root:{p:group.position.toArray(),q:group.quaternion.toArray(),order:group.rotation.order,scale:group.scale.toArray()},bones:model.skeleton.bones.map(b=>({name:b.name,p:b.position.toArray(),q:b.quaternion.toArray(),order:b.rotation.order,scale:b.scale.toArray()}))};
   },
   validateState(input){
    // Own the entire value before validation. Accessors or caller mutations must
    // not be observed a second time halfway through committing live state.
    const value=structuredClone(input);
    const fail=()=>{throw Error('Invalid character motion checkpoint.');},num=v=>Number.isFinite(v)&&Math.abs(v)<1e8,tuple=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(num),vector=v=>v instanceof T.Vector3&&[v.x,v.y,v.z].every(num),scalar=s=>s&&typeof s==='object'&&Object.keys(s).length===2&&num(s.x)&&num(s.v),spring=s=>s&&typeof s==='object'&&Object.keys(s).length===2&&vector(s.x)&&vector(s.v);
    if(!value||value.version!==1||value.canonical!==canonical||value.reduced!==reduced||value.rigKey!==rigKey||typeof value.wasFlying!=='boolean'||value.animateAt!==null&&!num(value.animateAt))fail();
    const next=codec().decode(value.state),limbs=value.sides?.map(v=>codec().decode(v));
    if(!next||Object.keys(next).some(k=>!allowedState.has(k))||requiredState.some(k=>!Object.hasOwn(next,k))||!vector(next.velocity)||!vector(next.last)||!spring(next.stumble)||!['lean','bank','hitPitch','hitRoll','headPitch','guard','wave','wade','lookYaw','lookPitch','hold'].every(k=>scalar(next[k]))||next.crouch&&!scalar(next.crouch)||!['phase','speed','weight','yawRate','walkHold','guardTarget','treadmill','punches','locoK','idleK'].every(k=>num(next[k]))||next.time!==null&&!num(next.time)||next.lastYaw!==null&&!num(next.lastYaw)||typeof next.airborne!=='boolean'||!['look','aimPoint'].every(k=>next[k]===null||vector(next[k])))fail();
    if(next.crouch!==undefined&&!scalar(next.crouch)||!Number.isSafeInteger(next.punches)||next.punches<0||next.phase<0||next.phase>=1||next.speed<0||next.weight<0||next.weight>1)fail();
    for(const k of ['_t','crouchTarget','flinch'])if(next[k]!==undefined&&!num(next[k]))fail();
    if(next.hits!==undefined&&(!Array.isArray(next.hits)||next.hits.length>128||!next.hits.every(num)))fail();
    if(next.held!==null&&(!next.held||Object.keys(next.held).some(k=>k!=='kind')||next.held.kind!==null&&typeof next.held.kind!=='string'))fail();
    if(!Array.isArray(next.layers)||next.layers.length>64)fail();
    for(const l of next.layers)if(!root.GardenAnim?.has(l.id)||l.dur!==root.GardenAnim.duration(l.id)||!['t','speed','fade','weight','w'].every(k=>num(l[k]))||!['loop','arms','hold','out'].every(k=>typeof l[k]==='boolean')||!['full','upper','torso','arms'].includes(l.mask)||l.traversal!==undefined&&typeof l.traversal!=='boolean'||l.syncTime!==undefined&&!num(l.syncTime))fail();
    if(!Array.isArray(limbs)||limbs.length!==2)fail();for(const s of limbs){if(!s||Object.keys(s).some(k=>!sideFields.includes(k))||!spring(s.hand)||!spring(s.foot)||!scalar(s.curl)||!scalar(s.touchWeight)||!num(s.touchTarget)||s.touch!==null&&(!vector(s.touch.point)||s.touch.normal!==null&&!vector(s.touch.normal)||!['grab','press'].includes(s.touch.kind))||s.punch!==null&&(!num(s.punch.t)||!vector(s.punch.target)))fail();}
    if(!value.view||Object.keys(value.view).length!==Object.keys(view).length||!Object.keys(view).every(k=>typeof view[k]==='boolean'?typeof value.view[k]==='boolean':num(value.view[k])))fail();
    if(canonical&&['first','firstTarget','sprint','sprintTarget','yaw','pitch','yawTarget','pitchTarget'].some(k=>value.view[k]!==0))fail();
    if(!value.tune||Object.keys(value.tune).length!==2||!num(value.tune.guardLift)||!num(value.tune.wadeLift)||!value.animTune||Object.keys(value.animTune).length!==1||typeof value.animTune.loco!=='boolean'||!Array.isArray(value.loco)||value.loco.length>16||value.loco.some(v=>!root.GardenAnim?.has(v.id)||!num(v.weight)))fail();
    const transform=v=>v&&tuple(v.p,3)&&tuple(v.q,4)&&Math.abs(Math.hypot(...v.q)-1)<1e-5&&['XYZ','YXZ','ZXY','ZYX','YZX','XZY'].includes(v.order)&&tuple(v.scale,3)&&v.scale.every(n=>n>0);
    if(!transform(value.root)||value.root.scale.some((n,i)=>n!==group.scale.toArray()[i])||!Array.isArray(value.bones)||value.bones.length!==model.skeleton.bones.length||value.bones.some((b,i)=>b.name!==model.skeleton.bones[i].name||!transform(b)))fail();
    if(canonical&&value.bones.some(b=>b.scale.some(n=>n!==1)))fail();
    return {next,limbs,snapshot:value};
   },
   revive(value=restPose){if(canonical)throw Error('Canonical recovery belongs to authoritative physics.');ragdoll.reset();api.restoreState(value);},
   restoreState(value){
    if(ragdoll.active||ragdoll.recovering)throw Error('Cannot replace active legacy knockdown.');
    const {next,limbs,snapshot}=api.validateState(value),mesh=state.held?.mesh||null;value=snapshot;
    for(const k of Object.keys(state))delete state[k];Object.assign(state,next,{held:next.held?{kind:next.held.kind,mesh}:null});
    sides.forEach((s,i)=>Object.assign(s,limbs[i]));Object.assign(view,value.view);Object.assign(api.tune,value.tune);Object.assign(api.animTune,value.animTune);wasFlying=value.wasFlying;loco.splice(0,loco.length,...value.loco.map(v=>({...v})));
    if(value.animateAt===null)delete api._t;else api._t=value.animateAt;
    group.position.fromArray(value.root.p);group.rotation.order=value.root.order;group.quaternion.fromArray(value.root.q);value.bones.forEach((v,i)=>{const b=model.skeleton.bones[i];b.position.fromArray(v.p);b.rotation.order=v.order;b.quaternion.fromArray(v.q);b.scale.fromArray(v.scale);});group.updateMatrixWorld(true);
   },
   // Vertical bob of the body's own stride and landings (metres), for a first-person camera that moves with the body.
   bob:()=>nat.bob-nat.dip,
   // Life switches for this body, how out of breath it is (0..1), and a way to tire it from outside (a sprint the rig did not see).
   life:{breath:true,shift:true,gaze:true,land:true,startle:true},exertion:()=>life.ex,exert(v){life.ex=clamp(life.ex+v,0,1);},
   feet:()=>plants.map(P=>({pinned:!!P.pinned,stepping:P.step>=0})),
   inspect:()=>({locomotion:loco.map(L=>({...L})),match:nat.mmOn&&nat.mm?{id:nat.mm.id,t:+nat.mm.t.toFixed(3),cost:+(nat.mm.cost||0).toFixed(3),switches:nat.mm.switches}:null,actions:state.layers.filter(L=>!L.out).map(L=>L.id),presentation:{firstPerson:+view.first.toFixed(3),sprint:+view.sprint.toFixed(3),lookLag:view.enabled&&view.sway},phase:+state.phase.toFixed(3),speed:+state.speed.toFixed(2),weight:+state.weight.toFixed(2),guard:+state.guard.x.toFixed(2),ragdoll:ragdoll.inspect(),wade:+state.wade.x.toFixed(2),hit:+state.hitPitch.x.toFixed(2),touch:sides.map(s=>+s.touchWeight.x.toFixed(2)),punching:sides.some(s=>s.punch)})
  };
  // Each asynchronous replacement rig owns its own compatible spawn pose.
  const restPose=canonical?null:api.captureState();
  return api;
 }
 // bodies: every rigged character alive, so interactions can find who is within reach.
 // solid(point): optional floor-plan collision the world provides, so ragdolls stop at walls and props.
 // applyHit: play a hit that arrived from the network on the visitor it names (a server-decided outcome wins).
 function applyHit(visitorId,direction,{strength=1.2,knockdown=false}={}){
  for(const body of root.GardenCharacterMotion.bodies)if(body.root.userData.visitorId===visitorId){const d=body.root.position.clone().set(direction.x,0,direction.z);
   return knockdown?(body.motion.knockdown(d,Math.max(strength,1.4)),'down'):body.motion.hit(d,Math.min(strength,1.7));}
  return null;
 }
 // serverDecides: true while a live server judges knockdowns, so local hits only flinch.
 // Shared unswayed body policy, used by the visible player and authoritative rig.
 function turnBody(yaw,turning,view,speed,dt){if(yaw===null)yaw=view;const diff=wrap(view-yaw);if(speed>.3||Math.abs(diff)>.75)turning=true;else if(Math.abs(diff)<.04)turning=false;if(turning)yaw=wrap(yaw+diff*(1-Math.exp(-(speed>.3?11:6)*dt)));return {yaw,turning};}
 function traverseBody(T,model,{hands,handRise,handsOn,pose,dt,probe=new T.Vector3()}){
  const shoulder=model.byName['upperarm01.L'],at=shoulder&&model.skeleton.boneInverses[model.skeleton.bones.indexOf(shoulder)]?.elements;
  const shoulderUp=at?-at[13]*model.root.scale.y:1.4,riseTo=hands?Math.max(0,Math.min(.7,hands[0].y-.33-(model.root.position.y+shoulderUp))):0;
  handRise+=(riseTo-handRise)*(1-Math.exp(-14*dt));model.root.position.y+=handRise;
  const tr=pose?.traversal,push=natural.hands&&['climb','ladderExit'].includes(tr?.kind)&&tr.duration>0&&tr.time/tr.duration>.5,upward=traverseBody.up||(traverseBody.up=new T.Vector3(0,1,0));
  let wallTouch=false;
  if(hands){const swap=shoulder?.getWorldPosition(probe).distanceToSquared(hands[0])>probe.distanceToSquared(hands[1]);model.motion.touch('L',hands[swap?1:0],push?upward:null,1,push?'press':'grab');model.motion.touch('R',hands[swap?0:1],push?upward:null,1,push?'press':'grab');handsOn=true;}
  else if(natural.hands&&tr?.kind==='wallrun'&&tr.normal){
   // Wall run: the hand nearest the wall is laid flat on its face. The point is picked on the face where the arm can
   // reach it from where the shoulder is now (a little below and ahead of it), with the wrist a palm's thickness off the
   // face so the palm, not the wrist, meets the wall. Terrain walls without a face use an estimated distance.
   const n=probe.set(tr.normal[0],0,tr.normal[1]).normalize(),side=(tr.side||1)>0?'R':'L',other=side==='R'?'L':'R',fw=new T.Vector3(Math.sin(model.root.rotation.y),0,Math.cos(model.root.rotation.y));
   const gap=Number.isFinite(tr.wall)?tr.wall:.45,body=model.root.position.clone();if(model.root.parent)model.root.parent.localToWorld(body);
   const plane=body.clone().addScaledVector(n,-(gap-.035)),sh=model.byName[`upperarm01.${side}`],el=model.byName[`lowerarm01.${side}`],wr=model.byName[`wrist.${side}`];
   let at;
   if(sh&&el&&wr){const S=sh.getWorldPosition(new T.Vector3()),E=el.getWorldPosition(new T.Vector3()),reach=(S.distanceTo(E)+E.distanceTo(wr.getWorldPosition(new T.Vector3())))*.92;
    // A steady spot at chest height a little ahead, pulled towards the shoulder only as far as the arm needs.
    at=plane.clone().addScaledVector(fw,.2);at.y+=1.2*model.root.scale.y;
    const foot=S.clone().addScaledVector(n,-S.clone().sub(plane).dot(n)),far=at.distanceTo(S);
    if(far>reach){const k=at.clone().sub(foot),room=Math.sqrt(Math.max(0,reach*reach-foot.distanceToSquared(S)));at.copy(foot).addScaledVector(k,Math.min(1,room/Math.max(1e-4,k.length())));}}
   else{at=plane.clone().addScaledVector(fw,.18);at.y+=1.42*model.root.scale.y;}
   // The body runs a little closer in, feet near the wall, as the lean builds.
   model.root.position.addScaledVector(n,-Math.max(0,Math.min(.15,gap-.22))*clamp(Math.abs(model.root.rotation.z)/.18,0,1));
   wallTouch=true;model.motion.touch(side,at,n.clone(),1,'press');model.motion.touch(other,null,null,0);handsOn=true;}
  else if(natural.hands&&tr?.kind==='vault'&&tr.plant&&tr.duration>0){
   // Vault: both palms come down on the obstacle's real top as the body goes over, then push off. The clip brings the
   // arms there; the reach pins them to the surface so they do not float above it or sink into it.
   const u=tr.time/tr.duration,w=smooth(.06,.2,u)*(1-smooth(.46,.64,u)),[x,y,z,dx,dz]=tr.plant,pts=traverseBody.plants||(traverseBody.plants=[new T.Vector3(),new T.Vector3()]);
   pts[0].set(x-dz*.17,y+.02,z+dx*.17);pts[1].set(x+dz*.17,y+.02,z-dx*.17);
   const swap=shoulder?shoulder.getWorldPosition(probe).distanceToSquared(pts[0])>probe.distanceToSquared(pts[1]):false;
   // Transfer load to the second palm without shifting the world-space contacts.
   const lag=pose?.verticalSpeed!==undefined&&!pose.comfort?(root.BTRPass?.vault?.plant||0)*.001/tr.duration:0;
   const trail=lag?smooth(.06+lag,.2+lag,u)*(1-smooth(.46,.64,u)):w;
   model.motion.touch('L',pts[swap?1:0],upward,w,'press');model.motion.touch('R',pts[swap?0:1],upward,trail,'press');handsOn=true;}
  else if(natural.hands&&!tr&&(pose?.balance||pose?.skim)){
   const fw=new T.Vector3(Math.sin(model.root.rotation.y),0,Math.cos(model.root.rotation.y)),body=model.root.position.clone(),sc=model.root.scale.y;if(model.root.parent)model.root.parent.localToWorld(body);
   const shL=model.byName['upperarm01.L'],shR=model.byName['upperarm01.R'],nearer=pt=>shL&&shR?(shL.getWorldPosition(probe).distanceToSquared(pt)<=shR.getWorldPosition(new T.Vector3()).distanceToSquared(pt)?'L':'R'):'R';
   if(pose.balance){// a plank or a beam: arms out to the sides at shoulder height, see-sawing a little as you go
    const B=pose.balance,sd=new T.Vector3(fw.z,0,-fw.x),sw=Math.sin(B.t*2.1)*.09,a=body.clone().addScaledVector(sd,.8*sc).addScaledVector(fw,.06),c=body.clone().addScaledVector(sd,-.8*sc).addScaledVector(fw,.06);a.y+=(1.3+sw)*sc;c.y+=(1.3-sw)*sc;
    const sa=nearer(a),sc2=sa==='L'?'R':'L';// with a gun in the right hand only the left arm goes out
    if(!B.armed||sa==='L')model.motion.touch(sa,a,null,B.k,'grab');if(!B.armed||sc2==='L')model.motion.touch(sc2,c,null,B.k,'grab');}
   else{// running close past a wall: the near hand brushes its face
    const k=pose.skim,n=new T.Vector3(k.normal[0],0,k.normal[1]),at=body.clone().addScaledVector(n,-(k.wall-.035)).addScaledVector(fw,.25);at.y+=1.2*sc;
    const sa=nearer(at);if(!(k.armed&&sa==='R'))model.motion.touch(sa,at,n,.8,'press');model.motion.touch(sa==='L'?'R':'L',null,null,0);}// the gun hand stays on the gun
   handsOn=true;}
  else if(handsOn){model.motion.touch('L',null,null,0);model.motion.touch('R',null,null,0);handsOn=false;}
  const styleProfile=pose?.verticalSpeed!==undefined&&!pose.comfort&&tr&&['wallrun','vault','climb','roll'].includes(tr.kind)
   ?root.BTRPass?.[tr.kind]||{blend:108,commit:96,lead:0,lean:100}:null;
  if(styleProfile)root.BTRTraversal={kind:tr.kind,time:tr.time,profile:styleProfile};
  model.motion.traversal?.(styleProfile?{...tr,styleProfile}:tr);
  // The vault clip rises over the obstacle by itself (its hip track); drop the model by the controller's lift so the
  // planted hand lands on the top instead of floating a ledge-height above it.
  if(pose?.traversal?.kind==='vault'&&pose.traversal.lift>0&&root.GardenAnim?.has?.('pkVault'))model.root.position.y-=pose.traversal.lift;
  const phase=tr?.duration?Math.min(1,tr.time/tr.duration):0;
  const arc=Math.sin(phase*Math.PI),amount=styleProfile?styleProfile.lean*.01:1;
  // The wall foot loads just after contact. Transfer weight over the ledge before the hips clear it.
  const load=styleProfile&&tr.kind==='wallrun'?Math.sin(2*Math.PI*(tr.stepPhase??0))*smooth(0,.14,tr.time):0;
  const press=styleProfile&&tr.kind==='climb'?smooth(.12,.56,phase)*(1-smooth(.63,.97,phase)):0;
  // Cross the shoulder early, then unwind more slowly onto the running foot.
  const rollPhase=phase+.14*Math.sin(Math.PI*phase);
  const bank=tr?.kind==='wallrun'?-(tr.side||1)*((wallTouch?.18:.28)+.033*load)*amount:
   styleProfile?amount*(tr.kind==='vault'?.115*arc:tr.kind==='roll'?.14*Math.sin(rollPhase*2*Math.PI):0):0;// A hand on the wall leans out less, so the arm reaches.
  model.root.rotation.z+=(bank-model.root.rotation.z)*(1-Math.exp(-12*dt));
  // A landing roll already carries its full-body tuck. Prone clearance remains in the controller, not in an extra visual dive.
  const authoredRoll=pose?.traversal?.kind==='roll';
  model.root.rotation.order='YXZ';const pitchTo=pose&&!authoredRoll?(pose.dive||0)*1.25-(pose.slide||0)*.32+(pose.windup||0)*.2:0;if(pose?.windup)model.root.position.y-=.13*pose.windup*model.root.scale.y;// the gather before a leap
  if(pose?.verticalSpeed!==undefined){const transfer=styleProfile?amount*(tr.kind==='climb'?.16*press:tr.kind==='vault'?.10*arc:tr.kind==='wallrun'?.06+.024*load:0):0;
   model.root.rotation.x+=(pitchTo+transfer-model.root.rotation.x)*(1-Math.exp(-10*dt));if(pose?.dive&&!authoredRoll)model.root.position.y+=.35*pose.dive;}
  return {handRise,handsOn};
 }
 root.GardenCharacterMotion={startle,create,applyHit,turnBody,traverseBody,natural,ground:null,attention:null,bodies:new Set(),solid:null,serverDecides:false};
})(typeof window==='object'?window:globalThis);
