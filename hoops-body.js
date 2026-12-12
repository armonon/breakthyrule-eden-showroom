'use strict';
// How a body moves at the Orchard Court (used by hoops-game.js, which owns where people are, the arms and the ball).
//
//   captured moves   dribbling, crossovers, spins, drives, pivots, slides and jump shots from motion capture
//                    (assets/anim/hoops.json, baked by tools/animation/bake-hoops.cjs), each driven by the clock of the
//                    move being played, so the body is always where the ball is, and mirrored for the left hand;
//   planted feet     while the capture says a foot is on the floor, it stays where it came down and the leg is solved
//                    to it, whatever speed the body is really going;
//   springs          lean, sway, twist and crouch swing past their mark and settle, as weight does;
//   physics          a fall is fourteen bodies (ragdoll-jolt.js) thrown with the speed the man had, muscles loosely
//                    chasing a braced pose; a stumble or a hard bump is the same with the muscles winning. Getting up
//                    blends from however he landed. Without physics the authored fall plays instead.
// View only: nothing here feeds back into hoops-sim.js.
window.createHoopsBody=function createHoopsBody({T,S,C}){
 const {MOVES,SHOOT}=S,clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,hyp=Math.hypot,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);},damp=(r,dt)=>1-Math.exp(-r*dt);
 const A=()=>window.GardenAnim;let ready=false,job=null;
 function load(){return job??=(async()=>{const tag=document.querySelector('script[src^="/hoops-body.js"]'),v=tag?.getAttribute('src').split('?')[1]||'';await A()?.load();const r=await fetch('/assets/anim/hoops.json'+(v?'?'+v:''));if(!r.ok)throw Error('HTTP '+r.status);ready=A().add(await r.json(),{mirror:true});return ready;})().catch(e=>{job=null;console.warn('Court motion unavailable; keeping the walk cycle.',e.message);return false;});}

 // ------------------------------------------------------------------ which captured move, and where in it
 // [clip, from, to (share of it), which way the capture went: 1 left, -1 right, 0 neither]
 const CLIP={cross:['hFeint',0,1,-1],double:['hFeint2',0,1,1],killer:['hDance2',.1,.9,1],inout:['hFeint2',0,.8,1],hesi:['hHesi',0,.8,0],size:['hLegs',0,1,0],dance:['hLegs2',0,1,-1],legs:['hLegs2',.1,.9,-1],tween:['hLegs',0,1,0],
  behind:['hBehind',0,1,1],wrap:['hDance',0,1,1],lure:['hHesi',.1,1,0],spin:['hSpin',0,1,1],half:['hZig',0,1,-1],step:['hStop',.35,1,1],snatch:['hStop',.2,1,1],slide:['hCross',.1,.8,1],pump:['hPump',0,.8,0],jab:['hDrive',0,.5,0],stop:['hStop',.5,1,1]};
 const through=(t,marks)=>{let i=1;while(i<marks.length-1&&t>marks[i][0])i++;const [a,x]=marks[i-1],[b,y]=marks[i];return x+(y-x)*clamp((t-a)/Math.max(1e-3,b-a),0,1);};
 function choose(v,p,own,def,live,dt){
  const a=p.act,sp=hyp(p.vx,p.vz),f={x:Math.sin(p.yaw),z:Math.cos(p.yaw)},ahead=p.vx*f.x+p.vz*f.z,side=p.vx*f.z-p.vz*f.x,out=[];
  const once=(id,t,w=1)=>out.push([id,t,w]),cycle=(id,rate,w)=>out.push([id,null,w,rate]);
  if(a&&CLIP[a.k]&&(a.k!=='jab'||a.t<a.d*.5)){const [id,x,y,way]=CLIP[a.k],lat=a.k==='spin'||a.k==='half'?p.hand:-p.hand;if(v.moveA!==a.k||a.t<(v.moveT||0)){v.moveFlip=way?way!==lat:p.hand<0;}v.moveA=a.k;v.moveT=a.t;const k=clamp(a.t/a.d,0,1);once(id+(v.moveFlip?'~':''),lerp(x,y,k)*A().duration(id),a.k==='stop'?.8:.92);return out;}
  v.moveA=null;v.moveT=0;
  if(a?.k==='jumper'&&a.type!=='hook'){const lift=a.lift??(a.ideal||.56)*.7,up=2*(a.vy||3)/9.81,id=p.form==='hitch'||a.type==='catch'?'hShot2':'hShot',m=id==='hShot'?[[0,.2],[lift*.6,.45],[lift,.72],[lift+up*.5,.95],[lift+up,1.2],[lift+up+.3,1.4]]:[[0,.1],[lift*.55,.45],[lift,.72],[lift+up*.5,.9],[lift+up,1.1],[lift+up+.3,1.45]];
   once(id,through(a.t,m),.9);return out;}
  if(a&&!['catch','hop','pass','reach'].includes(a.k)||p.y>.04)return out;
  if(own&&!p.hold&&!p.post&&!a&&weightClip(p,once))return out;
  if(own&&!p.hold&&!p.post&&!a){// on the dribble: walking it up, backing it out, side-stepping, or standing on it
   const flip=p.hand<0?'~':'',lat=Math.abs(side),still=1-smooth(.25,.9,sp),across=smooth(.35,.9,lat)*(1-smooth(2.2,3,sp))*smooth(.45,.8,lat/(sp+.01)),walk=smooth(.25,.9,ahead)*(1-smooth(2.2,3.1,sp))*(1-across),back=smooth(.3,.9,-ahead)*(1-smooth(1.6,2.4,sp))*(1-across);
   cycle('hStand'+flip,.8,still*.9);cycle('hWalk'+flip,pace(v,'hWalk',ahead),walk*.8);cycle('hBack'+flip,pace(v,'hBack',-ahead),back*.8);cycle('hSideD'+(side<0?'~':''),pace(v,'hSideD',lat),across*.8);
  }else if(def&&live&&(p.guard||p.lock>.3)){// in front of him: a low stance that slides and never crosses its feet; two defenders, two styles
   const two=alt(v)?'2':'',lat=Math.abs(side),slide=smooth(.5,1.1,lat)*(1-smooth(3.8,4.6,sp))*smooth(.35,.75,lat/(sp+.01)),still=1-smooth(.3,.9,sp),back=smooth(.45,1,-ahead)*(1-smooth(3.2,4.2,sp))*(1-slide);
   cycle('hStance'+two,.8,still*.9);cycle('hSlide'+two+((v.slideL=lat>.4?side>0:v.slideL)?'~':''),pace(v,'hSlide'+two,lat),slide*.92);cycle('hBack'+(two?'~':''),pace(v,'hBack',-ahead),back*.85);// giving ground: a back-pedal
  }else if(!a&&sp<.5&&!p.guard&&!p.set&&!p.box&&!p.post){// off the ball and standing: each person idles in his own way, and not forever the same way
   const id=idleOf(v,dt);if(id)cycle(id,1,(1-smooth(.15,.5,sp))*.8);
  }
  return out;
 }
 // A loop played at the speed its feet would really go: the capture's travel per cycle against the speed asked for.
 function pace(v,id,speed){const c=A().clip(id);if(!c?.travel)return 1;const hip=.52*(v.model.height||1.8),per=hyp(c.travel[0],c.travel[1])*hip/Math.max(.1,c.duration);return clamp(speed/Math.max(.2,per),.55,1.8);}
 const alt=v=>v.alt??=[...String(v.id)].reduce((s,c)=>s*31+c.charCodeAt(0)|0,7)&1;
 // Standing about: the garden's own idles, one at a time, changed every eight to fourteen seconds.
 const IDLES=['idleM','lookAround','idle','idleF'];
 function idleOf(v,dt){const list=v.idles??=IDLES.filter(id=>A().has?.(id));if(!list.length)return null;v.idleT=(v.idleT??(alt(v)?4:9))-dt;
  if(v.idleT<=0||!v.idleId){v.idleN=(v.idleN??alt(v)*2)+1;v.idleId=list[(v.idleN*3+alt(v))%list.length];v.idleT=8+(v.idleN*5%7);}return v.idleId;}
 // Weight with the ball (hoops-sim.js FEEL): a skid and a plant are the captured stop, a hard cut the zigzag's first
 // plant, a first step the drive's first stride. Each runs on the sim's own timer, mirrored like the moves.
 function weightClip(p,once){
  const d=id=>A().duration(id),m=(id,way)=>id+((way?way!==-p.hand:p.hand<0)?'~':'');
  if(p.skid>0){const q=clamp((p.skT||0)/((p.skT||0)+p.skid),0,1);once(m('hStop',1),lerp(.3,.85,q)*d('hStop'),.88);return true;}
  if(p.plant>0){const q=1-clamp(p.plant/.26,0,1);if(p.pk===2)once(m('hZig',-1),lerp(0,.4,q)*d('hZig'),.85);else once(m('hStop',1),lerp(.35,.7,q)*d('hStop'),.85);return true;}
  if(p.go>0){const q=1-clamp(p.go/S.FEEL.first.t,0,1);once(m('hDrive',0),lerp(0,.3,q)*d('hDrive'),.8);return true;}
  return false;
 }
 // Before the body is animated: the layers this frame wants, eased in and out. Returns how much of the body they own.
 function before(v,p,dt,{own,def,live}){
  if(!ready)return 0;const mo=v.model.motion,lay=v.lay||=new Map();if(v.layM!==mo){lay.clear();v.layM=mo;}
  const want=p.act?.k==='fall'||p.act?.k==='stumble'?[]:choose(v,p,own,def,live,dt);for(const l of lay.values())l.to=0;
  for(const [id,t,w,rate] of want){if(w<.02&&!lay.has(id))continue;let l=lay.get(id);if(!l){l={w:0,t:rate?Math.random()*A().duration(id):0,L:null};lay.set(id,l);}l.to=w;l.once=t!==null;if(rate)l.t+=dt*rate;else l.t=t;}
  let sum=0,top=null;
  for(const [id,l] of lay){l.w+=(l.to-l.w)*damp(l.to?l.once?18:9:10,dt);/* in quickly enough to keep up with the move, out slowly enough not to pop */if(!l.to&&l.w<.02){mo.stop?.(id,.01);lay.delete(id);continue;}
   if(!l.L||l.L.out||!mo.playing(id))l.L=mo.play(id,{fade:.001,mask:'full',arms:true,hold:true,loop:!l.once});if(!l.L)continue;l.L.legs=true;l.L.weight=l.w;l.L.syncTime=l.t;sum=1-(1-sum)*(1-l.w);if(!top||l.w>top.w)top={id,w:l.w,t:l.t,loop:!l.once};}
  v.top=top;return v.cw=sum;
 }

 // ------------------------------------------------------------------ weight the clips do not carry
 // Small offsets added to the trunk springs in hoops-game.js pose(): crouch (cr), lean (tl), twist (tw), bend (bd), all
 // radians or crouch shares. A catch gives at the knees and the chest takes the ball back; breathing is always there and
 // heavier when tired, and a tired body hangs forward; after a basket the scorer's side bounces and the other side sags.
 function flavor(v,p,dt,{own,party,clock}){
  const a=p.act,out={cr:0,tl:0,tw:0,bd:0},sp=hyp(p.vx,p.vz),ground=p.y<.04,tired=smooth(.78,.4,p.stam??1),t=clock||0,ph=alt(v)*1.7;
  if(a?.k==='catch'||a?.k==='hop'&&own){const q=clamp(a.t/Math.max(.1,a.d||.3),0,1),g=Math.sin(Math.PI*Math.min(1,q*1.4));out.cr=.32*g;out.tl=-.07*g;out.bd=.1*g;}
  v.caught=own?(v.caught||0)+dt:0;if(own&&v.caught<.3&&!a){const g=Math.sin(Math.PI*v.caught/.3);out.cr=Math.max(out.cr,.22*g);out.bd+=.06*g;}// the ball arrives with weight
  if(ground&&!a){const rate=lerp(1.5,3.1,tired),deep=lerp(.018,.06,tired);out.bd+=deep*Math.sin(t*rate*Math.PI*2/2+ph);if(sp<2.6)out.bd+=tired*(sp<.4?.34:.16);if(sp<.4)out.cr=Math.max(out.cr,tired*.32);}
  if(party&&ground&&sp<2.2){const q=t-party.from,g=smooth(0,.2,q)*(1-smooth(party.end-party.from-.3,party.end-party.from,q));
   if(['flex','roof','wings','pound'].includes(party.k)){out.cr=Math.max(out.cr,g*.2*Math.abs(Math.sin(q*6.2)));out.tl-=.07*g;out.bd-=.06*g;}
   else if(party.k==='hips'){out.bd+=.2*g;out.cr=Math.max(out.cr,.12*g);}}
  return out;
 }

 // ------------------------------------------------------------------ feet that stay where they are put
 const H=new T.Vector3(),K=new T.Vector3(),F=new T.Vector3(),D=new T.Vector3(),P=new T.Vector3(),N=new T.Vector3(),U=new T.Vector3(),q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),qf=new T.Quaternion();
 const aim=(bone,from,to)=>{q0.setFromUnitVectors(U.copy(from).normalize(),N.copy(to).normalize());bone.getWorldQuaternion(q1).premultiply(q0);bone.parent.getWorldQuaternion(q2).invert();bone.quaternion.copy(q2.multiply(q1));bone.updateWorldMatrix(false,true);};
 function leg(b,s,to){const th=b['upperleg01.'+s],sh=b['lowerleg01.'+s],ft=b['foot.'+s];th.getWorldPosition(H);sh.getWorldPosition(K);ft.getWorldPosition(F);ft.getWorldQuaternion(qf);const l1=H.distanceTo(K),l2=K.distanceTo(F);D.subVectors(to,H);const d=clamp(D.length(),Math.abs(l1-l2)+.03,(l1+l2)*.997);D.normalize();
  const c=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1);P.subVectors(K,H);P.addScaledVector(D,-P.dot(D));if(P.lengthSq()<1e-5)return;P.normalize();const knee=H.clone().addScaledVector(D,l1*c).addScaledVector(P,l1*Math.sqrt(1-c*c)),end=H.clone().addScaledVector(D,d);
  aim(th,K.clone().sub(H),knee.clone().sub(H));sh.getWorldPosition(K);ft.getWorldPosition(F);aim(sh,F.clone().sub(K),end.sub(K));ft.parent.getWorldQuaternion(q2).invert();ft.quaternion.copy(q2.multiply(qf));ft.updateWorldMatrix(false,true);}
 function feet(v,p,dt){
  const b=v.model.byName,lock=v.lock||={L:{on:false,x:0,z:0,ox:0,oz:0},R:{on:false,x:0,z:0,ox:0,oz:0}},top=v.top,cw=v.cw||0,c=top&&cw>.55&&p.y<.03?A().clip(top.id):null;if(!b['foot.L']||!b['foot.R'])return;
  // Which feet are down. A court clip that owns the body says so itself (or, an idle with no marks, both while standing).
  // Under it, any court layer at all switches the garden's own planting off (character-motion.js freeLegs), so its gait
  // clock still says which foot is in stance and the pins here hold that foot; before, nobody held them in between.
  let bits=0;if(c?.contact){const n=c.n-1,f=Math.round(top.loop?((top.t*c.fps)%n+n)%n:Math.min(n,top.t*c.fps));bits=+c.contact[f]||0;}
  else if(c)bits=hyp(p.vx,p.vz)<.35?3:0;
  else if(cw>.01&&p.y<.03){const g=v.model.motion.feet?.();if(g)bits=(g[0]?.pinned?1:0)|(g[1]?.pinned?2:0);}
  const id=top?.id||'gait',loop=top?top.loop:true;
  const floor=v.model.root.position.y+(v.ankle??=b['foot.L']&&v.model.skeleton?(()=>{const i=v.model.skeleton.bones.indexOf(b['foot.L']);return -v.model.skeleton.boneInverses[i].elements[13]*v.model.root.scale.y;})():.08);
  v.model.root.updateWorldMatrix(true,true);
  for(const [s,bit] of [['L',1],['R',2]]){const l=lock[s];b['foot.'+s].getWorldPosition(F);const x=F.x,z=F.z,y=F.y,held=!!(bits&bit)&&!((l.free=(l.free||0)-dt)>0);
   if(held&&l.id!==id&&l.on)l.id=id;
   if(held&&!l.on){l.on=true;l.x=x+l.ox;l.z=z+l.oz;}else if(!held)l.on=false;
   if(l.on){l.ox=l.x-x;l.oz=l.z-z;const d=hyp(l.ox,l.oz);if(d>.28){if(d>.6)l.ox=l.oz=0;l.on=false;l.free=.16;/* left behind: it takes a quick step and plants again */}else if(loop){const k=1-Math.exp(-2.2*dt);l.x-=l.ox*k;l.z-=l.oz*k;}}else{const k=Math.exp(-13*dt);l.ox*=k;l.oz*=k;}
   const up=c?Math.max(0,floor-.015-y):0;if(hyp(l.ox,l.oz)>.004||up>.004)leg(b,s,new T.Vector3(x+l.ox,y+up,z+l.oz));}
 }

 // ------------------------------------------------------------------ springs
 // One number with weight behind it: f turns a second, z below 1 swings past the mark before it settles.
 function spring(o,key,target,f,z,dt){const s=o[key]||=[target,0],w=f*Math.PI*2,n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;for(let i=0;i<n;i++){s[1]+=((target-s[0])*w*w-2*z*w*s[1])*h;s[0]+=s[1]*h;}if(!Number.isFinite(s[0])){s[0]=target;s[1]=0;}return s[0];}

 // ------------------------------------------------------------------ physics
 const STEP=1/60;let J=null,world=null,jobJ=null,acc=0;const rigs=new Map(),live=new Map(),blendTime=.34;
 function physics(){return jobJ??=import('/ragdoll-jolt.js?v=20261121-push2').then(async m=>{J=m;world=await m.createJoltWorld();world.box([C.x,-.5,C.z-7],[26,.5,26]);return true;}).catch(e=>{console.warn('Court physics unavailable; falls are played instead.',e.message);return false;});}
 function rigOf(model){let e=rigs.get(model);if(e&&e.sk!==model.skeleton){e.rig.dispose();e=null;}if(!e){e={rig:J.createRagdoll(world,T,model),sk:model.skeleton};rigs.set(model,e);}return e.rig;}
 const rest=s=>{s.blend={t:0,q:s.model.skeleton.bones.map(b=>b.quaternion.clone()),at:s.model.byName.root.getWorldPosition(new T.Vector3())};s.rig.end();};
 // kind 'fall': he goes down for `time` seconds. 'reel': thrown off balance, the muscles win it back.
 function start(v,kind,{velocity,impulse,time,k,rise}){
  const model=v.model;if(!world||!model?.skeleton||!model.byName?.root)return false;const was=live.get(model);if(was){if(was.kind==='fall'&&!was.blend)return true;if(!was.blend&&kind==='reel'){was.rig.push(impulse);was.k=Math.min(was.k,k);return true;}if(!was.blend)was.rig.end();live.delete(model);}
  if(kind==='reel'&&live.size>2)return false;
  try{const rig=rigOf(model);model.root.updateMatrixWorld(true);rig.start({impulse,velocity,dt:STEP,active:true});live.set(model,{v,model,rig,kind,t:0,time,k,rise,blend:null,sk:model.skeleton,tv:new T.Vector3()});return true;}catch(e){console.warn('Court physics:',e.message);return false;}
 }
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 // Legs gone from under him: the feet keep going the way he was wrongly sliding, the chest turns after the ball.
 function fall(v,p,a){const dx=a.dx||0,dz=a.dz||0,r=(v.id.charCodeAt(v.id.length-1)%5-2)*.12;return start(v,'fall',{velocity:V(p.vx,0,p.vz),time:1.12,k:.07,rise:.13,
  impulse:a.hard?y=>V(-dx*(y>.9?3.3:.5),y>.9?1.2:.3,-dz*(y>.9?3.3:.5)):y=>y<.55?V(-dx*2.7,.5,-dz*2.7):V(dx*(y>1?1.5:.3)+dz*r,-.7,dz*(y>1?1.5:.3)-dx*r)});}
 const stumble=(v,p,a)=>start(v,'reel',{velocity:V(p.vx,0,p.vz),time:.6,k:.72,rise:.9,impulse:y=>y<.55?V(-(a.dx||0)*1.9,0,-(a.dz||0)*1.9):y>1?V((a.dx||0)*1.9,0,(a.dz||0)*1.9):V(0,0,0)});
 const bump=(v,p,d,strength)=>start(v,'reel',{velocity:V(p.vx,0,p.vz),time:.3,k:.55,rise:1.6,impulse:y=>{const w=Math.exp(-(((y-1.2)/.4)**2));return V(d.x*strength*(.2+1.5*w),0,d.z*strength*(.2+1.5*w));}});
 // After everybody is posed for the frame: their bones are what the muscles aim at.
 function update(dt){
  if(!live.size)return;
  for(const [m,s] of [...live])if(m.skeleton!==s.sk||!m.root.visible){if(!s.blend&&m.skeleton===s.sk)s.rig.end();live.delete(m);}
  acc+=Math.min(dt,.1);const on=[...live.values()].filter(s=>!s.blend);let n=0;
  while(acc>=STEP&&n++<6){acc-=STEP;for(const s of on){s.k=Math.min(s.kind==='fall'?.3:1,s.k+s.rise*STEP);const p=s.v.sim;s.tv.set(p?.vx||0,0,p?.vz||0);s.rig.drive(s.k,s.tv);}if(on.length)world.step(STEP);}
  for(const [m,s] of [...live]){s.t+=dt;
   if(s.blend){s.blend.t+=dt;const k=smooth(0,s.kind==='fall'?blendTime:.2,s.blend.t),root=m.byName.root;m.skeleton.bones.forEach((b,i)=>b.quaternion.slerpQuaternions(s.blend.q[i],b.quaternion.clone(),k));
    m.root.updateMatrixWorld(true);const at=root.getWorldPosition(new T.Vector3());at.lerpVectors(s.blend.at,at.clone(),k);root.position.copy(root.parent.worldToLocal(at));m.root.updateMatrixWorld(true);if(k>=1)live.delete(m);continue;}
   s.rig.apply();m.root.updateMatrixWorld(true);if(!Number.isFinite(m.byName.root.position.x+m.byName.root.quaternion.x)){s.rig.end();live.delete(m);continue;}
   if(s.t>=s.time||s.kind==='fall'&&s.v.sim?.act?.k!=='fall')rest(s);}
 }
 const down=v=>{const s=live.get(v.model);return !!s&&s.kind==='fall'&&!s.blend;},reeling=v=>live.has(v.model);
 function clear(){for(const s of live.values())if(!s.blend)s.rig.end();live.clear();acc=0;for(const [m,e] of [...rigs])if(!m.root.visible){e.rig.dispose();rigs.delete(m);}}
 return {load,physics,before,flavor,feet,spring,fall,stumble,bump,update,down,reeling,clear,inspect:()=>({ready,physics:!!world,live:[...live.values()].map(s=>({k:s.kind,t:+s.t.toFixed(2),blend:!!s.blend})),rigs:rigs.size})};
};
