'use strict';
// A game at the Orchard Court as it is seen, heard and played: the people (the garden's own characters, their arms posed
// here to the ball), the camera behind the ball, buttons on keyboard, mouse and touch, the shot meter, the sound, and the
// rep and badges kept on this device. The rules, the ball and the bots live in hoops-sim.js; nothing here decides a play.
//
// While nobody plays, bots run a quiet pickup game for whoever walks past ("got next"), and stop when nobody is near.
window.createHoopsGame=function createHoopsGame(host,C,court){
 const {T,scene,camera,mobile,reduced}=host,S=window.HoopsSim,{COURT,HOOP,BALL,STEP,SHOOT,TIMED,FORMS,HANDLES,MOVES}=S;
 const clamp=T.MathUtils.clamp,lerp=T.MathUtils.lerp,smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);},hyp=Math.hypot,damp=(r,dt)=>1-Math.exp(-r*dt);
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),$=(s,r=ui)=>r.querySelector(s),el=(tag,cls,html)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(html!=null)n.innerHTML=html;return n;};

 // ================================================================== people
 const TEAMS=[{name:'SERPENTS',look:'courtSerpent',color:'#58b98a'},{name:'SERAPHS',look:'courtSeraph',color:'#f2d9a0'}];
 const {CAST,STYLES}=S;
 // Badges: three tiers each, earned by doing the thing. perk: what each tier adds (hoops-sim.js).
 const BADGES={
  longStem:{title:'Long Stem',text:'Twos made',at:[8,35,110],perk:{stem:.004}},
  sweetSpot:{title:'Sweet Spot',text:'Green releases',at:[12,55,170],perk:{window:.0028}},
  rugPull:{title:'Rug Pull',text:'Defenders sent the wrong way',at:[4,16,50],perk:{shake:.025}},
  firstBite:{title:'First Bite',text:'Steals',at:[4,18,55],perk:{hands:.03}},
  shadeTree:{title:'Shade Tree',text:'Blocked shots',at:[3,14,45],perk:{reach:.05}},
  fruitPicker:{title:'Fruit Picker',text:'Rebounds',at:[10,40,130],perk:{boards:.05}},
  shepherd:{title:'Good Shepherd',text:'Assists',at:[6,28,90],perk:{vision:.06}},
  highBranch:{title:'High Branch',text:'Dunks',at:[3,14,45],perk:{rise:.14}},
  deepRoots:{title:'Deep Roots',text:'Wins by five or more',at:[2,8,25],perk:{roots:.05}},
  lateHarvest:{title:'Late Harvest',text:'Game-winning shots',at:[1,6,20],perk:{wind:.12}}};
 const TIERS=['','SEED','BLOOM','GOLDEN'],RANKS=[[0,'Seed'],[300,'Sprout'],[900,'Branch'],[2000,'Bloom'],[4000,'Harvest'],[8000,'Legend of the Orchard']];
 const KEY='btr-hoops-v1',store=(()=>{const d={rep:0,games:0,wins:0,streak:0,best:0,badges:{},style:'conductor',size:2,level:'regular',form:'level',meter:'on',drills:{},pdef:'none'};try{Object.assign(d,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{}if(!STYLES[d.style])d.style='conductor';if(![2,3].includes(d.size))d.size=2;if(!S.LEVELS[d.level])d.level='regular';if(!FORMS[d.form])d.form='level';if(d.meter!=='off')d.meter='on';d.badges=d.badges&&typeof d.badges==='object'?d.badges:{};d.drills=d.drills&&typeof d.drills==='object'?d.drills:{};if(!['none','soft','on'].includes(d.pdef))d.pdef='none';return d;})();
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));}catch{}};
 // The climb: six crews who hold this court, easiest first; beat one and the next will play you. The last have never lost here.
 const CREWS=[{name:'SEEDLINGS',title:'The Seedlings',text:'New to the court. A good first win.',cast:['Fig','Wren','Juniper'],level:'rookie',up:0},
  {name:'HEDGE ROW',title:'Hedge Row',text:'Big bodies. They own the glass.',cast:['Boulder','Dune','Fig'],level:'rookie',up:.06},
  {name:'NIGHT SHIFT',title:'The Night Shift',text:'Quick hands, quicker feet. Protect the ball.',cast:['Cricket','Juniper','Wren'],level:'regular',up:0},
  {name:'LONG GRASS',title:'Long Grass',text:'Shooters. Leave one open and it is two.',cast:['Sable','Moss','Wren'],level:'regular',up:.06},
  {name:'STONE FRUIT',title:'Stone Fruit',text:'Hard to move and harder to score on.',cast:['Dune','Boulder','Cricket'],level:'legend',up:0},
  {name:'OLD GROWTH',title:'The Old Growth',text:'They have never lost here. The court is theirs until you take it.',cast:['Moss','Cricket','Boulder'],level:'legend',up:.1,boss:true}];
 // What a win on the climb gives you: a ball and a trail for your green releases. [id, title, colour, crew to beat]
 const BALLS=[['classic','Classic',0xffffff,-1],['moss','Moss',0xa6e8b0,0],['dusk','Dusk',0xc0aaff,1],['ember','Ember',0xffb27a,2],['frost','Frost',0xaee8ff,3],['gold','Golden',0xffdc66,5]],TRAILS=[['leaf','Leaf',[.42,1,.6],-1],['honey','Honey',[1,.84,.35],1],['river','River',[.45,.75,1],3],['petal','Petal',[1,.5,.72],4],['star','Starlight',[1,1,1],5]];
 store.ladder=Math.max(0,Math.min(CREWS.length,store.ladder|0));store.rec=store.rec&&typeof store.rec==='object'?store.rec:{};
 const has=g=>g[3]<store.ladder,ballOf=()=>BALLS.find(b=>b[0]===store.ball&&has(b))||BALLS[0],trailOf=()=>TRAILS.find(b=>b[0]===store.trail&&has(b))||TRAILS[0],gearFor=i=>[...BALLS.filter(b=>b[3]===i).map(b=>b[1]+' ball'),...TRAILS.filter(b=>b[3]===i).map(b=>b[1]+' trail')];
 // One small thing to chase each day, the same for everybody that day.
 const DAILY=[['Throw down 3 dunks in one game',st=>st.dunk>=3],['Hand out 4 assists in one game',st=>st.ast>=4],['Hit 5 green releases in one game',st=>st.sweet>=5],['Get 3 steals or blocks in one game',st=>st.stl+st.blk>=3],['Grab 6 rebounds in one game',st=>st.reb>=6],['Make 3 twos from behind the arc in one game',st=>st.two>=3],['Win a game with no more than 1 turnover',(st,won)=>won&&st.tov<=1]];
 const today=()=>{const d=new Date();return d.getFullYear()*372+d.getMonth()*31+d.getDate();},dailyOf=()=>DAILY[today()%DAILY.length],dailyDone=()=>store.daily?.day===today()&&store.daily.done;
 const RECS=[['pts','points'],['ast','assists'],['reb','rebounds'],['dunk','dunks'],['sweet','green releases']];let crewNow=null;
 const tierOf=id=>BADGES[id].at.filter(n=>(store.badges[id]||0)>=n).length,rankOf=rep=>RANKS.filter(([n])=>rep>=n).at(-1),nextRank=rep=>RANKS.find(([n])=>rep<n);
 const perks=()=>{const p={};for(const id in BADGES){const t=tierOf(id);if(t)for(const [k,v] of Object.entries(BADGES[id].perk))p[k]=(p[k]||0)+v*t;}return p;};

 // ------------------------------------------------------------------ arms
 // The garden's walk cycle owns the legs, hips and head. Arms are solved here, after it, straight onto the ball.
 const A=new T.Vector3(),B=new T.Vector3(),E=new T.Vector3(),D=new T.Vector3(),P=new T.Vector3(),M=new T.Vector3(),U=new T.Vector3(),Q=new T.Quaternion(),Q2=new T.Quaternion(),Q3=new T.Quaternion(),Q4=new T.Quaternion(),qLeg=new T.Quaternion(),m4=new T.Matrix4(),X1=new T.Vector3(),Y1=new T.Vector3(),Z1=new T.Vector3();
 const basis=(x,y,out)=>{X1.copy(x).normalize();Z1.crossVectors(X1,y).normalize();Y1.crossVectors(Z1,X1);return out.setFromRotationMatrix(m4.makeBasis(X1,Y1,Z1));};
 const turn=(bone,from,to,parent)=>{// rotate a bone in the world so the direction `from` becomes `to`
  Q.setFromUnitVectors(U.copy(from).normalize(),M.copy(to).normalize());bone.getWorldQuaternion(Q2);Q2.premultiply(Q);parent.getWorldQuaternion(Q3).invert();bone.quaternion.copy(Q3.multiply(Q2));bone.updateWorldMatrix(false,true);};
 function armOf(model,side){
  const s=side==='L'?1:-1,b=model.byName,sk=model.skeleton,up=b['upperarm01.'+side],lo=b['lowerarm01.'+side],hand=b['wrist.'+side];if(!up||!lo||!hand||!sk)return null;
  const rest=n=>{const i=sk.bones.indexOf(n);return new T.Vector3().setFromMatrixPosition(m4.copy(sk.boneInverses[i]).invert());},rl=rest(lo),rw=rest(hand),finger=rw.clone().sub(rl).normalize(),palm=new T.Vector3(-s,-.35,0);palm.addScaledVector(finger,-palm.dot(finger)).normalize();
  return {up,lo,hand,inv:basis(finger,palm,new T.Quaternion()).invert(),w:0,at:new T.Vector3(),seen:false,q:[new T.Quaternion(),new T.Quaternion(),new T.Quaternion()],s};}
 function solveArm(arm,want,rootQ,dt){
  // want: {p: wrist, palm, fingers, pole, w, hz} in the world
  const target=want?want.w:0;arm.w+=(target-arm.w)*damp(want?.snap||(target<arm.w?8:14),dt);/* letting go eases out */if(arm.w<.004){arm.w=0;arm.seen=false;return;}
  if(want){if(!arm.seen){arm.at.copy(want.p);arm.seen=true;}arm.fol=want.p;arm.palm=(arm.palm||new T.Vector3()).copy(want.palm);arm.fing=(arm.fing||new T.Vector3()).copy(want.fingers);arm.pole=(arm.pole||new T.Vector3()).copy(want.pole);
   // A hand whose mark jumps (a new job for it) travels there over a fifth of a second instead of arriving in one frame.
   if(arm.last&&arm.last.distanceToSquared(want.p)>.06)arm.bridge=.2;(arm.last||=new T.Vector3()).copy(want.p);arm.bridge=Math.max(0,(arm.bridge||0)-dt);arm.at.lerp(want.p,damp(arm.bridge>0?Math.min(want.hz||30,15):want.hz||30,dt));}
  if(!arm.palm)return;const {up,lo,hand}=arm;arm.q[0].copy(up.quaternion);arm.q[1].copy(lo.quaternion);arm.q[2].copy(hand.quaternion);
  up.quaternion.identity();lo.quaternion.identity();up.updateWorldMatrix(true,true);
  up.getWorldPosition(A);lo.getWorldPosition(B);hand.getWorldPosition(E);const l1=A.distanceTo(B),l2=B.distanceTo(E);D.subVectors(arm.at,A);const d=clamp(D.length(),Math.abs(l1-l2)+.02,(l1+l2)*.995);D.normalize();
  const cos=(l1*l1+d*d-l2*l2)/(2*l1*d),sin=Math.sqrt(Math.max(0,1-cos*cos));P.copy(arm.pole).addScaledVector(D,-arm.pole.dot(D));if(P.lengthSq()<1e-6)P.set(0,-1,0);P.normalize();
  const elbow=new T.Vector3().copy(A).addScaledVector(D,l1*cos).addScaledVector(P,l1*sin),wrist=new T.Vector3().copy(A).addScaledVector(D,d);
  turn(up,B.clone().sub(A),elbow.clone().sub(A),up.parent);lo.getWorldPosition(B);hand.getWorldPosition(E);turn(lo,E.clone().sub(B),wrist.sub(B),lo.parent);
  basis(arm.fing,arm.palm,Q).multiply(arm.inv);lo.getWorldQuaternion(Q3).invert();hand.quaternion.copy(Q3.multiply(Q));
  if(arm.w<.995){up.quaternion.slerpQuaternions(arm.q[0],up.quaternion.clone(),arm.w);lo.quaternion.slerpQuaternions(arm.q[1],lo.quaternion.clone(),arm.w);hand.quaternion.slerpQuaternions(arm.q[2],hand.quaternion.clone(),arm.w);}
  up.updateWorldMatrix(false,true);
  if(want){hand.getWorldPosition(E);arm.gap=(arm.gap||new T.Vector3()).subVectors(E,want.p);}
 }
 const pool=new Map();// persona -> model, kept for the visit
 const lookOf=(c,team)=>({version:1,character:c.character,height:c.height,weight:c.height>190?92:c.height<180?62:78,look:TEAMS[team].look});
 async function person(key,a){if(pool.has(key))return pool.get(key);await window.GardenCharacter.load(a).catch(()=>{});let m;try{m=window.GardenCharacter.create(T,a);}catch{m=window.GardenCharacter.create(T,{version:1,character:'harbor',height:182});}
  m.root.visible=false;m.root.userData.noHit=true;m.root.traverse(n=>{n.raycast=()=>{};});scene.add(m.root);pool.set(key,m);return m;}

 const views=new Map(),body=window.createHoopsBody({T,S,C});let people=[],fans=[];
 const ring=(()=>{const g=new T.RingGeometry(.45,.495,40,1).rotateX(-Math.PI/2),make=(color,o)=>{const m=new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity:o,depthWrite:false,toneMapped:false}));m.visible=false;m.renderOrder=2;m.raycast=()=>{};scene.add(m);return m;};return {me:make(0xffd77a,.95),call:make(0x8ff0c0,.8),foe:make(0xff6a4d,.55),mag:make(0xffc247,.7)};})();
 const energy=(()=>{const m=new T.Mesh(new T.RingGeometry(.53,.57,40,1,0,Math.PI*2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xfff4d8,transparent:true,opacity:.8,depthWrite:false,toneMapped:false}));m.visible=false;m.renderOrder=2;m.raycast=()=>{};scene.add(m);return m;})();
 function arrive(p,spec){const v={id:p.id,spec,model:null,arms:null,px:p.x,pz:p.z,py:p.y,pyaw:p.yaw,crouch:0,lean:0,side:0,clip:null,fall:0,look:new T.Vector3()};views.set(p.id,v);
  return person(spec.key,spec.appearance).then(m=>{if(views.get(p.id)!==v)return;v.model=m;m.root.visible=true;m.root.position.set(C.x+p.x,p.y,C.z+p.z);m.root.rotation.set(0,p.yaw,0);m.motion.stop?.(null,0);m.motion.airborne?.(false);if(m.motion.life)m.motion.life.gaze=m.motion.life.shift=false;});} // eyes and stance on the court belong to hoops-body.js; the breathing stays
 function clear(){for(const v of views.values())if(v.model)v.model.root.visible=false;body.clear();views.clear();for(const r of Object.values(ring))r.visible=false;energy.visible=false;}

 // The ball magnet (hoops-sim.js `magnetOf`, `lunge`): a jump that went for the ball leans into it, and hands in the air
 // reach further for it, as far as the sim lets them catch (MAGNET.reach, a person's).
 const MAGNET_REACH=.7+(S.MAGNET?.reach?.human??0)*1.1;let magMark=null;
 function magnetLean(v,p,x,z,y){
  const g=v.lunge,age=g?clock-g.at:9;if(!g||age>.95||y<.05||(p.act&&SHOOT.has(p.act.k)))return {f:0,s:0};
  const dx=C.x+g.x-x,dz=C.z+g.z-z,d=hyp(dx,dz);if(d<.1)return {f:0,s:0};const e=Math.sin(Math.PI*clamp(age/.95,0,1))*clamp(d/1.2,.35,1);
  return {f:.24*e*(dx*F.x+dz*F.z)/d,s:-.2*e*(dx*L.x+dz*L.z)/d};
 }
 // One person, one frame: where they stand, what the body does, where the hands go.
 const F=new T.Vector3(),L=new T.Vector3(),UP=new T.Vector3(0,1,0),BP=new T.Vector3(),wantL={p:new T.Vector3(),palm:new T.Vector3(),fingers:new T.Vector3(),pole:new T.Vector3(),w:0},wantR={p:new T.Vector3(),palm:new T.Vector3(),fingers:new T.Vector3(),pole:new T.Vector3(),w:0},hoopAt=new T.Vector3(C.x+HOOP.x,HOOP.y,C.z+HOOP.z);
 // Weight you can see (hoops-sim.js FEEL): the push-off of a first step, a skid to a stop, a foot planted to go back or
 // to cut. Each is short, so the view holds it a moment longer than the sim does, enough for the springs to show it.
 function weightPose(v,p,dt,cr,tl,ts){
  const w=v.wt||={go:0,skid:0,plant:0,side:0},F0=S.FEEL;
  if(p.go>0&&p.y<.05)w.go=Math.max(w.go,.26);if(p.skid>0)w.skid=Math.max(w.skid,.2);if(p.plant>0){w.plant=Math.max(w.plant,.18);w.cut=p.pk===2;const f={x:Math.sin(p.yaw),z:Math.cos(p.yaw)};w.side=Math.sign((p.gx||0)*f.z-(p.gz||0)*f.x)||w.side;}
  for(const k of ['go','skid','plant'])w[k]=Math.max(0,w[k]-dt);
  if(w.go>0){const q=1-w.go/.26,e=Math.sin(Math.PI*clamp(q*1.4,0,1));tl+=.26*e;cr=Math.max(cr,.22+.3*e);}
  if(w.skid>0||p.skid>0){const q=p.skid>0?clamp((p.skT||0)/((p.skT||0)+p.skid),0,1):1,e=p.skid>0?1:w.skid/.2;tl=Math.min(tl,-.3*e*(.6+.4*Math.sin(Math.PI*q)));cr=Math.max(cr,.62*e);}
  if(w.plant>0){const e=Math.min(1,w.plant/.1);cr=Math.max(cr,.58*e);if(w.cut)ts-=.3*e*w.side;else tl=Math.min(tl,-.24*e);}
  return {cr,tl,ts};
 }
 function pose(v,p,dt,k){
  const m=v.model;if(!m)return;const x=C.x+lerp(v.px,p.x,k),z=C.z+lerp(v.pz,p.z,k),y=lerp(v.py,p.y,k),yaw=v.pyaw+wrap(p.yaw-v.pyaw)*k,mo=m.motion,a=p.act,own=sess.ball.owner===p.id,state=sess.state,def=p.team!==state.offense,live=state.phase==='live';v.sim=p;
  m.root.position.set(x,y,z);F.set(Math.sin(yaw),0,Math.cos(yaw));L.set(F.z,0,-F.x);
  const sp=hyp(p.vx,p.vz),acf=(p.vx*F.x+p.vz*F.z),acs=(p.vx*L.x+p.vz*L.z);
  // Weight goes into the move: the body leans with its acceleration, deeper on a crossover.
  const lx=acf-(v.lf||0),ls=acs-(v.ls||0);v.lf=lerp(v.lf||0,acf,damp(7,dt));v.ls=lerp(v.ls||0,acs,damp(7,dt));let tl=clamp(lx*.085,-.27,.3)+(sp>3.4&&!a?.05:0)-(p.plant>0?.1:0),ts=clamp(-ls*.085,-.28,.28)-clamp(wrap(p.yaw-v.pyaw)/STEP*sp*.016,-.26,.26)*(a?.k==='spin'||a?.k==='half'||y>.05?0:1),cr=0,tw=0,bd=0;
  // Coming down, the knees take it; the harder the fall the deeper.
  if(y>.12)v.up=Math.max(v.up||0,y);else if(v.up&&y<.03){v.land=clamp(v.up*.75,.15,.8);v.up=0;}v.land=(v.land||0)*Math.exp(-5.5*dt);
  const held_=own&&p.hold&&(!a||['jab','stop','catch','hop'].includes(a.k));if(own&&!a)cr=sp<1?.3:.16;if(held_)cr=p.hold==='dead'?.24:.42;if(own&&p.post)cr=.68;if(p.set)cr=.34;if(p.box)cr=.62;if(p.guard&&!p.box)cr=p.lock>.4?.66:.5;if(p.plant>0)cr=Math.max(cr,.5);if(a?.k==='stop')cr=.85;if(a?.k==='jab'){cr=.55;tl+=.16*Math.sin(Math.PI*clamp(a.t/a.d,0,1));}if(own&&p.post&&!a)tl-=.1;if(a){if(['cross','legs','behind','inout','double','killer','tween','wrap','slide','snatch'].includes(a.k))cr=.5;else if(a.k==='size'||a.k==='dance')cr=.8;else if(a.k==='lure')cr=.6-.5*Math.sin(Math.PI*clamp(a.t/a.d,0,1));else if(a.k==='half')cr=.45;else if(a.k==='hesi')cr=.5-.62*Math.sin(Math.PI*clamp(a.t/a.d,0,1));else if(a.k==='spin')cr=.3;else if(a.k==='step')cr=.34;else if(a.k==='pump')cr=.3*Math.sin(Math.PI*clamp(a.t/a.d,0,1));else if(a.k==='jumper'&&!a.up)cr=({snap:.36,tall:.72,hitch:.42}[p.form]||.55)*smooth(0,(a.ideal||.56)*.26,a.t);else if(SHOOT.has(a.k)&&!a.up)cr=.3;else if(a.k==='reach')cr=.45;}
  // The fake is in the shoulders: they go with the ball first, then come back the other way.
  if(a&&MOVES.has(a.k)&&!['step','spin','half','snatch'].includes(a.k)){const q=clamp(a.t/a.d,0,1),s=p.hand>0?-1:1,back=HANDLES[a.k].swap?1:-1;ts+=a.k==='size'?.42*Math.sin(q*Math.PI*2)*s:a.k==='hesi'?0:s*back*.2*Math.sin(Math.PI*smooth(0,.5,q))*(q<.5?1:-.6);if(a.k==='hesi')tl-=.1*Math.sin(Math.PI*q);if(a.k==='size')tl+=.16;}
  // Wrong-footed: the weight goes back over the heels and to one side, the knees catch it, the feet scramble under.
  if(a?.k==='stumble'){const q=clamp(a.t/a.d,0,1),e=Math.sin(Math.PI*Math.pow(q,.6));cr=.75*e;tl=-.42*e;ts=.34*e*(p.hand>0?1:-1);}
  if(state.phase==='walk'||state.phase==='made')cr*=.4;if(y<.05)cr=Math.max(cr,Math.min(.85,v.land*1.15));
  const slam=a&&(a.k==='dunk'||a.k==='oop'),iron=slam?a.slam||(a.k==='oop'?S.OOP.slam:S.JAM.slam):0,st0=slam?a.t0||(a.k==='oop'?S.OOP.meet:.12):0,sq=slam?clamp((a.t-st0)/Math.max(.1,iron-st0),0,1):0,spun=slam?Math.abs(a.turn||0):0,reverse=spun>0&&Math.cos(spun)<0,hs=p.hand>0?-1:1;
  // The trunk: shoulders turn with the dribble, wind up for a pass, and arch and snap on the way to the iron.
  if(own&&!a&&!p.hold&&!p.post)tw=hs*(.12+.1*Math.sin((sess.ball.phase??clock*1.8)*Math.PI*2));
  if(a){const q=clamp(a.t/a.d,0,1);if(HANDLES[a.k]?.swap&&!['step','snatch'].includes(a.k))tw=hs*.34*Math.cos(Math.PI*smooth(.05,.85,q))*-1;else if(a.k==='pass'){const w=Math.sin(Math.PI*clamp(a.t/.3,0,1));if(a.style==='behind')tw=-hs*.6*w;else if(a.style==='over'||a.style==='lob')bd=lerp(-.16,.2,smooth(0,.16,a.t))*w;else bd=.16*w;}
   else if(slam&&!a.done){const e=a.style==='hammer'||a.style==='wheel';bd=lerp(e?-.4:-.16,e?.42:.28,smooth(.68,1,sq))*smooth(0,.3,sq);tw=a.style==='two'||a.style==='double'?0:a.style==='round'?hs*.5*Math.cos(sq*Math.PI*2):hs*(e?.55:.25)*lerp(-1,1,smooth(.55,1,sq))*-smooth(0,.3,sq);}
   else if(slam)bd=.3*(1-smooth(iron+.15,iron+.4,a.t));else if(a.k==='layup')tw=-hs*.3*smooth(.1,.45,a.t)*(1-smooth(.8,1.05,a.t));else if(a.k==='jumper')bd=a.type==='fade'?-.12:a.up?.04:.1*smooth(0,.2,a.t);}
  // The shoulders follow the hips round, they do not arrive with them; and everything swings a little past its mark.
  const spin=clamp(wrap(p.yaw-v.pyaw)/STEP,-9,9);if(y<.05&&!slam)tw-=clamp(spin*.045,-.3,.3);
  {const q=magnetLean(v,p,x,z,y);tl+=q.f;ts+=q.s;}// the ball magnet: the body goes after the ball it jumped for
  ({cr,tl,ts}=weightPose(v,p,dt,cr,tl,ts));
  {const f=body.flavor(v,p,dt,{own,party:v.party&&clock<v.party.end?v.party:null,clock});cr=Math.max(cr,f.cr);tl+=f.tl;tw+=f.tw;bd+=f.bd;}// catches, breath, tiredness, the body in a celebration (hoops-body.js)
  const cw=body.before(v,p,dt,{own,def,live}),give=1-.65*cw;tw*=give;bd*=1-.5*cw;ts*=1-.35*cw;const W=v.sway||={};
  v.crouch=clamp(body.spring(W,'cr',cr,3.4,.72,dt),0,1);v.lean=body.spring(W,'lean',tl,2.5,.58,dt);v.side=body.spring(W,'side',ts,2.5,.55,dt);v.tw=body.spring(W,'tw',tw,3.6,.6,dt);v.bd=body.spring(W,'bd',bd,4,.62,dt);mo.crouch?.(v.crouch);mo.airborne?.(y>.05&&a?.k!=='fall');m.root.rotation.order='YXZ';m.root.rotation.set(v.lean+(a?.k==='jumper'&&a.up?a.type==='fade'?-.2*smooth(.2,.45,a.t):-.05:0)+(slam&&a.done?.12:0),yaw,v.side);
  // Clips for what the walk cycle cannot say.
  const down=a?.k==='fall',reel=a?.k==='stumble'?Math.sin(Math.PI*Math.pow(clamp(a.t/a.d,0,1),.6)):0;if(a?.k==='stumble'&&v.reel!==a){v.reel=a;body.stumble(v,p,a);}if(down&&v.clip!==a){v.clip=a;v.rag=body.fall(v,p,a);mo.play?.('knockback',{fade:.07,mask:'full',speed:.95,hold:true,arms:true});}
  if(a?.k==='fall'&&a.t>1.02&&!v.rising){v.rising=true;mo.stop?.('knockback',.18);mo.play?.('getUp',{fade:.14,mask:'full',speed:1.45,arms:true});}if(a?.k!=='fall')v.rising=false;if(!down&&v.clip){if(v.clip.k==='fall'&&v.clip.t<1)mo.stop?.('knockback',.2);v.clip=null;}
  BP.set(ballAt.x,ballAt.y,ballAt.z);
  if(!down){const toHoop=own&&(a||sp<2)||a&&SHOOT.has(a.k),pal=v.party&&clock<v.party.end&&v.party.to&&views.get(v.party.to)?.model;v.look.lerp(pal?M.copy(pal.root.position).setY(1.6):a?.k==='pass'&&(a.style==='look'||a.style==='behind')?M.copy(m.root.position).addScaledVector(F,5).setY(1.5):toHoop?hoopAt:own?M.copy(m.root.position).addScaledVector(F,4).setY(1.5):BP,damp(8,dt));mo.lookAt?.(v.look);}else mo.lookAt?.(null);
  mo.update(dt,{});if(!down&&y<.05)body.feet(v,p,dt);
  if(!down&&(Math.abs(v.tw)>.01||Math.abs(v.bd)>.01)){const b=m.byName.spine02||m.byName.spine01;if(b){Q.setFromAxisAngle(UP,v.tw);Q4.setFromAxisAngle(L,v.bd);Q.multiply(Q4);b.getWorldQuaternion(Q2).premultiply(Q);b.parent.getWorldQuaternion(Q3).invert();b.quaternion.copy(Q3.multiply(Q2));b.updateWorldMatrix(false,true);}}
  // On the floor, not in it: the clip was made for another body, so lift this one until its lowest joint rests on top.
  if(body.down(v))v.lift=0;else if(down||v.lift>.002){let low=9;if(down){m.root.updateWorldMatrix(true,true);for(const b of v.flat??=['head','spine01','spine03','spine05','upperleg01.L','upperleg01.R','lowerleg01.L','lowerleg01.R'].map(n=>m.byName[n]).filter(Boolean)){b.getWorldPosition(E);low=Math.min(low,E.y);}}
   const need=down?clamp(.07-low,0,.5):0;v.lift=need>(v.lift||0)?need:lerp(v.lift||0,need,damp(14,dt));m.root.position.y+=v.lift;m.root.updateWorldMatrix(false,true);}
  // Hands.
  if(!v.arms||v.sk!==m.skeleton){v.sk=m.skeleton;v.arms=m.skeleton?{L:armOf(m,'L'),R:armOf(m,'R')}:null;}
  if(!v.arms?.L||!v.arms?.R)return;
  wantL.w=wantR.w=0;wantL.hz=wantR.hz=30;wantL.snap=wantR.snap=14;const H=p.hand>0?'R':'L',ws={L:wantL,R:wantR},main=ws[H],off=ws[H==='R'?'L':'R'],ms=H==='R'?-1:1,tall=(m.height||1.8)/1.82;
  const at=(w,side,ahead,h)=>w.p.copy(m.root.position).addScaledVector(L,side).addScaledVector(F,ahead).addScaledVector(UP,h*tall);
  const set=(w,weight,side,palm,fingers,pole)=>{w.w=weight;w.palm.copy(palm);w.fingers.copy(fingers);w.pole.copy(pole);};
  const dir=(f,s,u)=>new T.Vector3().addScaledVector(F,f).addScaledVector(L,s).addScaledVector(UP,u);
  // A hand on the ball's surface: from = which side of the ball it is on.
  const onBall=(w,from,fingers,weight,pole)=>{from.normalize();fingers.addScaledVector(from,-fingers.dot(from)).normalize();w.p.copy(BP).addScaledVector(from,BALL+.022).addScaledVector(fingers,-.085);set(w,weight,0,from.clone().negate(),fingers,pole);};
  const jumping=y>.05,air=a&&SHOOT.has(a.k);
  if(down){}
  else if(v.reb&&clock<v.reb.end&&(!a||a.k==='hop'||a.k==='catch'))boardHands(v,p,{at,set,dir,onBall,wantL,wantR,own});
  else if(reel>.02){for(const [w,s] of [[wantR,-1],[wantL,1]]){const c=Math.sin(a.t*15+(s>0?1.9:0));at(w,s*(.62+.06*c),.16+.2*c,1.3+.2*c*s);set(w,reel,0,dir(.3,0,-1),dir(.4,s*.7,.3),dir(-.5,s*.7,-.4));w.snap=20;}}
  else if(held_){
   // Both hands on it, elbows out: low at the hip while the dribble is alive, up at the chest once it is spent.
   const q=p.hold==='dead'?.15:.45;onBall(wantR,dir(-.35,-.95,ms<0?q:-.1),dir(.8,0,.45),1,dir(-.35,-1,-.2));onBall(wantL,dir(-.35,.95,ms>0?q:-.1),dir(.8,0,.45),1,dir(-.35,1,-.2));wantL.hz=wantR.hz=50;
  }else if(own&&p.post&&!a){
   // Back to the ring: the ball bounces away from him, the other arm is a bar behind.
   const hy=Math.max(BP.y,.62),keep=BP.y;BP.y=hy;onBall(main,dir(-.12,ms*.25,1),dir(1,-ms*.1,-.3),1,dir(-.5,ms*.8,-.4));BP.y=keep;main.hz=46;at(off,-ms*.46,-.02,1.02);set(off,.9,0,dir(-.9,-ms*.2,0),dir(.3,-ms*.3,-.7),dir(-1,-ms*.7,.25));
  }else if(!own&&!a&&p.set&&live){
   // A screen: feet wide, forearms crossed on the chest, and that is all.
   at(wantR,.1,.25,1.2);set(wantR,1,0,dir(-1,0,0),dir(.1,.75,.6),dir(0,-1,-.5));at(wantL,-.1,.3,1.14);set(wantL,1,0,dir(-1,0,0),dir(.1,-.75,.6),dir(0,1,-.5));
  }else if(!own&&!a&&p.box&&live){
   // Sealing him off: arms wide and back, backside low.
   for(const [w,s] of [[wantR,-1],[wantL,1]]){at(w,s*.62,-.02,1.22);set(w,.95,0,dir(.3,0,-1),dir(.1,s*.4,.9),dir(-.6,s*.5,-.4));}
  }else if(own&&!a||own&&(a?.k==='step'||a?.k==='snatch')){
   // Dribble: the hand rides the top of the ball down, lets it go, and is there when it comes back.
   const hy=Math.max(BP.y,.7),far=clamp((hy-BP.y)/.3,0,1);M.copy(BP).setY(hy);const keep=BP.clone();BP.copy(M);onBall(main,dir(-.12,ms*.22,1),dir(1,-ms*.1,-.12-.3*far),1,dir(-.6,ms*.8,-.4));BP.copy(keep);main.hz=46;
   at(off,-ms*.36,.3,1.02);set(off,.72,0,dir(.7,-ms*.5,-.2),dir(.35,ms*.25,.8),dir(-.3,-ms*.9,-.5));
  }else if(own&&['cross','legs','killer','slide'].includes(a.k)){
   // Out of one hand, under and into the other.
   const t=a.t/a.d,from=ws[H==='R'?'L':'R'],f=t<.45;const hy=Math.max(BP.y,.62);const keep=BP.y;BP.y=hy;const s=-ms;onBall(f?from:main,dir(-.05,(f?s:ms)*.75,.75),dir(.9,0,-.5),1,dir(-.5,(f?s:ms)*.8,-.4));BP.y=keep;const o=f?main:from,os=f?ms:s;at(o,os*.36,.38,f?.72:.86);set(o,.9,0,dir(.1,-os,.25),dir(.8,0,-.35),dir(-.4,os,-.4));main.hz=off.hz=40;
  }else if(own&&(a.k==='behind'||a.k==='wrap')){
   // Whipped round the back: one hand sends it, the other is already waiting there.
   const t=a.t/a.d,from=ws[H==='R'?'L':'R'],s=-ms,hy=Math.max(BP.y,.6),keep=BP.y;BP.y=hy;if(t<.5)onBall(from,dir(.1,s*.6,.75),dir(-.5,-s*.4,-.6),1,dir(-.7,s*.7,-.2));else onBall(main,dir(-.1,ms*.75,.6),dir(.6,0,-.6),1,dir(-.7,ms*.7,-.2));BP.y=keep;const o=t<.5?main:from,os=t<.5?ms:s;at(o,os*.44,t<.5?.05:.24,t<.5?.88:1);set(o,.85,0,dir(.1,-os*.6,.5),dir(.5,0,-.6),dir(-.6,os,-.3));main.hz=off.hz=40;
  }else if(own&&['double','tween','dance'].includes(a.k)){
   // Away and back: whichever hand it is nearer has it, the other waits low for the next one.
   const bs=(BP.x-x)*L.x+(BP.z-z)*L.z,w=bs>0?wantL:wantR,o=bs>0?wantR:wantL,s=bs>0?1:-1,hy=Math.max(BP.y,.56),keep=BP.y;BP.y=hy;onBall(w,dir(-.05,s*.6,.8),dir(.9,0,-.45),1,dir(-.5,s*.8,-.4));BP.y=keep;at(o,-s*.34,.4,.74);set(o,.9,0,dir(.1,s,.25),dir(.8,0,-.35),dir(-.4,-s,-.4));wantL.hz=wantR.hz=44;
  }else if(own&&['hesi','inout','size','lure'].includes(a.k)){
   // Same hand: over the top and round it. The free arm sells the stop.
   const hy=Math.max(BP.y,.6),keep=BP.y,in_=a.k==='inout'?Math.sin(Math.PI*clamp(a.t/a.d*1.25,0,1)):0;BP.y=hy;onBall(main,dir(-.12,ms*lerp(.2,.8,in_),1),dir(1,-ms*.15,-.3),1,dir(-.6,ms*.8,-.4));BP.y=keep;main.hz=46;at(off,-ms*.4,.34,a.k==='hesi'||a.k==='lure'?1.28:1);set(off,.85,0,dir(.8,-ms*.3,-.2),dir(.4,ms*.2,.8),dir(-.3,-ms*.9,-.5));
  }else if(own&&(a.k==='spin'||a.k==='half')){onBall(main,dir(-.1,ms*.9,.35),dir(.85,0,-.4),1,dir(-.5,ms*.8,-.3));at(off,-ms*.42,.1,1.1);set(off,.6,0,dir(.3,-ms,0),dir(.3,0,.8),dir(-.5,-ms,-.4));}
  else if(own&&(a.k==='jumper'||a.k==='pump')){
   const up=a.k==='jumper'?S.rise(p.form,a.ideal,a.t):Math.sin(Math.PI*clamp(a.t/a.d,0,1))*.6;
   onBall(wantR,dir(-.75,-.25,lerp(-.25,-.55,up)),dir(lerp(.5,-.2,up),0,1),1,dir(lerp(-.2,.55,up),-.55,-.6));onBall(wantL,dir(.05,.95,-.1),dir(.25,0,.95),1,dir(0,.8,-.6));wantL.hz=wantR.hz=60;
  }else if(air&&a.done&&a.k==='jumper'){
   // Hold the follow-through.
   const t=a.t-(v.relAt??=a.t);at(wantR,-.14,.36,1.98-.1*smooth(.3,.7,t));set(wantR,1-smooth(.55,.85,t),0,dir(.15,0,-1),dir(1,0,-.75*smooth(0,.1,t)),dir(.4,-.6,-.6));at(wantL,.24,.28,1.72);set(wantL,.85*(1-smooth(.2,.5,t)),0,dir(0,-1,0),dir(.2,0,1),dir(0,.8,-.6));wantR.snap=24;
  }else if(air&&a.k==='hook'){
   // Over the far shoulder: one long arm up and round, the other keeps the man off.
   if(own){onBall(main,dir(-.1,ms*.55,-.8),dir(.2,-ms*.1,1),1,dir(-.3,ms,-.3));main.hz=60;at(off,-ms*.46,.2,1.42);set(off,.85,0,dir(.2,-ms,0),dir(.5,0,.8),dir(-.2,-ms*.6,-.6));}
   else{const g=1-smooth(.7,.95,a.t);at(main,-ms*.08,.16,2.12);set(main,g,0,dir(0,-ms,-.6),dir(.1,-ms,-.2),dir(-.2,ms,-.3));at(off,-ms*.44,.2,1.25);set(off,.6*g,0,dir(.2,-ms,0),dir(.5,0,.7),dir(-.2,-ms*.6,-.6));}
  }else if(air&&a.k==='floater'){
   // Pushed up off the fingertips on the run.
   if(own){onBall(main,dir(-.5,ms*.2,-1),dir(.45,0,1),1,dir(.1,ms*.7,-.7));main.hz=60;const up=smooth(.04,.26,a.t);if(up<.6)onBall(off,dir(.1,-ms,0),dir(.5,0,.6),1-up*1.6,dir(0,-ms,-.5));else{at(off,-ms*.4,.3,1.2);set(off,.7,0,dir(.5,-ms*.5,0),dir(.4,0,.8),dir(-.2,-ms,-.4));}}
   else{const g=1-smooth(.62,.9,a.t);at(main,ms*.1,.46,1.96);set(main,g,0,dir(.3,0,-1),dir(1,0,.1),dir(.2,ms*.7,-.6));at(off,-ms*.42,.22,1.1);set(off,.5*g,0,dir(.3,-ms,0),dir(.6,0,.3),dir(-.3,-ms,-.4));}
  }else if(air&&a.k==='layup'){
   if(own){const up=smooth(.16,.46,a.t);onBall(main,dir(-.35,ms*.35,-1),dir(.75,0,.35),1,dir(.2,ms*.8,-.6));main.hz=60;const keep=a.style==='cradle'||a.style==='euro'?.85:.5;if(a.style==='glass')onBall(main,dir(-.9,ms*.3,-.3),dir(.1,0,1),1,dir(.2,ms*.8,-.6));main.hz=60;if(up<keep)onBall(off,dir(.2,-ms,.1),dir(.5,0,.6),1-up*(a.style==='glass'||a.style==='roll'?2:.9),dir(0,-ms,-.5));else{at(off,-ms*.4,.28,1.3);set(off,.8,0,dir(.5,-ms*.6,0),dir(.3,0,.9),dir(-.2,-ms,-.4));}}
   else{at(main,ms*.1,.42,2.0);set(main,1-smooth(.8,1.05,a.t),0,dir(.2,0,-1),dir(.9,0,.1),dir(.2,ms*.8,-.6));at(off,-ms*.42,.2,1.15);set(off,.5,0,dir(.3,-ms,0),dir(.6,0,.3),dir(-.3,-ms,-.4));}
  }else if(slam){
   const st=a.style,both=st==='two'||st==='double';
   if(own&&(st==='round'||st==='cradle'||st==='under')&&sq<.8){
    // Carried across: the hand on the ball's side has it, the other one comes to meet it.
    const bs=(BP.x-x)*L.x+(BP.z-z)*L.z,w=bs>0?wantL:wantR,o=bs>0?wantR:wantL,s=bs>0?1:-1,mid=1-smooth(.1,.3,Math.abs(bs));onBall(w,dir(-.2,s*.7,.1),dir(.5,0,-.6),1,dir(-.4,s,-.3));onBall(o,dir(-.2,-s*.7,.1),dir(.5,0,-.6),mid,dir(-.4,-s,-.3));if(mid<.1){at(o,-s*.6,.15,1.4);set(o,.8,0,dir(.3,s*.5,-.5),dir(.4,-s*.6,.4),dir(-.3,-s,-.3));}wantL.hz=wantR.hz=64;}
   else if(own){onBall(main,dir(-.5,ms*.5,-.25),dir(.35,0,.9),1,dir(.1,ms*.8,-.5));main.hz=64;
    if(both)onBall(off,dir(-.5,-ms*.5,-.25),dir(.35,0,.9),1,dir(.1,-ms*.8,-.5));
    else if(sq<.4&&a.k==='dunk')onBall(off,dir(-.1,-ms,0),dir(.35,0,.9),1-smooth(.15,.4,sq),dir(.1,-ms*.8,-.5));
    else{const w=st==='wheel'||st==='hammer';at(off,-ms*(w?.62:.42),w?.3:.28,w?1.6:1.4);set(off,.8,0,dir(.3,-ms*.5,-.5),dir(.5,-ms*.5,.5),dir(-.3,-ms,-.3));}off.hz=60;}
   else if(!a.done){// up after the lob, both hands wide open for it
    const g=smooth(0,.2,a.t);for(const [w,s] of [[wantR,-1],[wantL,1]]){at(w,s*.15,.26,lerp(1.2,2.02,g));const d=w.p.distanceTo(BP);if(d<.6)w.p.lerp(BP,.5);set(w,1,0,dir(.9,-s*.4,-.1),dir(.2,0,1),dir(.1,s*.8,-.5));w.hz=44;}}
   else{const g=1-smooth(iron+.22,iron+.4,a.t),near=Math.abs(m.root.position.x-hoopAt.x)<.8;for(const [w,s] of both?[[main,1],[off,-1]]:[[main,1]]){w.p.set(hoopAt.x+s*ms*L.x*(both?.16:0),HOOP.y+.02,hoopAt.z-HOOP.r);set(w,near?g:0,0,dir(.3,0,-1),dir(1,0,-.4),dir(.1,s*ms*.8,-.4));w.hz=60;}
    if(!both){at(off,-ms*.5,.2,1.35);set(off,.6*g,0,dir(.4,-ms,0),dir(.4,0,.8),dir(-.3,-ms,-.3));}}
  }else if(own&&(a.k==='catch'||a.k==='pass')||a?.k==='pass'){
   const st=a.style;
   if(own){onBall(wantR,dir(-.35,-.9,0),dir(.75,0,.55),1,dir(-.1,-.8,-.6));onBall(wantL,dir(-.35,.9,0),dir(.75,0,.55),1,dir(-.1,.8,-.6));}
   else{// Let go: the hands finish along the line of the ball, each kind of pass in its own way.
    const g=1-smooth(.2,.42,a.t),pt=v.pt||=new T.Vector3();if(a.t<.06||v.ptA!==a){v.ptA=a;pt.set(BP.x-x,0,BP.z-z);if(pt.lengthSq()<.01)pt.copy(F);pt.normalize();}
    const go=(w,d,h,s=0)=>w.p.copy(m.root.position).addScaledVector(pt,d).addScaledVector(L,s).addScaledVector(UP,h*tall),pf=dn=>new T.Vector3().copy(pt).addScaledVector(UP,dn).normalize();
    if(st==='behind'){// swept round the back and out the other side
     const q=smooth(0,.16,a.t);at(main,lerp(ms*.34,-ms*.3,q),lerp(-.22,-.34,q),lerp(.95,1.05,q));set(main,g,0,pf(.1),dir(-.1,-ms,.1),dir(-.9,ms*.6,.1));at(off,-ms*.4,.34,1.1);set(off,.7*g,0,dir(.5,ms*.4,0),dir(.6,0,.5),dir(-.3,-ms,-.4));main.hz=60;}
    else if(st==='look'||st==='drop'){go(main,.56,st==='drop'?1.02:1.25);set(main,g,0,pf(-.1),pf(st==='drop'?.5:.1),dir(-.3,ms,-.5));at(off,-ms*.36,.24,1.05);set(off,.6*g,0,dir(.4,ms*.3,0),dir(.7,0,.3),dir(-.3,-ms,-.4));}
    else{const h=st==='bounce'?.86:st==='over'?1.86:st==='lob'?2.0:1.3,o=st==='bounce'?.52:st==='lob'?.34:.6;for(const [w,s] of [[wantR,-1],[wantL,1]]){go(w,o,h,s*.14);set(w,g,0,dir(.3,s*.9,-.2),pf(st==='bounce'?-.7:st==='lob'?.5:-.15),dir(-.1,s*.8,-.6));}}}
   wantL.snap=wantR.snap=26;
  }else if(a?.k==='reach'){const s=(BP.x-x)*L.x+(BP.z-z)*L.z>0?'L':'R',w=ws[s],o=ws[s==='L'?'R':'L'],ss=s==='L'?1:-1,g=Math.sin(Math.PI*clamp(a.t/a.d,0,1));at(w,ss*.3,.45,.95);w.p.lerp(BP,clamp(g*1.2,0,1));set(w,1,0,dir(.2,-ss*.6,-.8),dir(1,0,0),dir(-.2,ss,-.4));w.snap=24;at(o,-ss*.5,.2,1.15);set(o,.8,0,dir(.6,-ss*.3,0),dir(.2,-ss*.6,.7),dir(-.4,-ss,-.5));}
  else if(sess.ball.pass?.to===p.id){const d=BP.distanceTo(m.root.position),g=smooth(5,2.2,d);for(const [w,s] of [[wantR,-1],[wantL,1]]){at(w,s*.13,.42,1.28);set(w,g,0,dir(.85,-s*.35,0),dir(.3,0,.95),dir(-.1,s*.8,-.6));}}
  else if(def&&live&&p.paw){const pw=p.paw,px=pw[0]+C.x,py=pw[1],pz=pw[2]+C.z,s=(px-x)*L.x+(pz-z)*L.z>=0?1:-1,w=s>0?wantL:wantR,o=s>0?wantR:wantL;
   w.p.set(px,py,pz);set(w,1,0,dir(.85,0,.3),dir(.15,0,1),dir(-.3,s*.8,-.5));w.snap=44;w.hz=60;
   if(py-y>1.95){at(o,-s*.26,.18,1.75);set(o,.85,0,dir(1,0,-.1),dir(.2,0,1),dir(0,-s,-.4));}else{at(o,-s*.5,.28,1.05);set(o,.8,0,dir(.9,s*.2,-.1),dir(.25,-s*.6,.6),dir(-.5,-s*.8,-.5));}}
  else if(jumping&&live){// up for a block or a board: one hand at the ball, the other follows
   for(const [w,s] of [[wantR,-1],[wantL,1]]){at(w,s*.16,.3,1.98);const d=w.p.distanceTo(BP);if(d<MAGNET_REACH)w.p.lerp(BP,lerp(.75,.35,clamp(d/MAGNET_REACH,0,1)));set(w,(s<0)===(H==='R')?1:.75,0,dir(1,0,-.15),dir(.25,0,1),dir(.1,s*.8,-.5));}}
  else if(sess.ball.pass?.lob&&def&&live&&p.hands>.9){for(const [w,s] of [[wantR,-1],[wantL,1]]){at(w,s*.24,.24,1.9);set(w,.9,0,dir(1,0,-.1),dir(.2,0,1),dir(0,s,-.4));}}
  else if(def&&live&&(p.guard||p.hands>.3)){const bs=(BP.x-x)*L.x+(BP.z-z)*L.z,hi=p.hands>.6&&BP.distanceTo(m.root.position)<2.6&&BP.y>1.05;for(const [w,s] of [[wantR,-1],[wantL,1]]){const raise=hi&&(bs>0)===(s>0);at(w,s*(raise?.34:.52),raise?.4:.3,raise?1.72:1.02+.04*Math.sin(clock*5+s));set(w,.86*Math.max(p.hands,p.guard?.8:0),0,dir(.9,-s*.2,-.1),dir(.25,s*(raise?.1:.65),raise?1:.6),dir(-.5,s*.8,-.5));}}
  else if(v.party&&clock<v.party.end)party(v,p,{at,set,dir,wantL,wantR,main,off,ms,x,z});
  else if(p.call>.1&&!def){const s=(BP.x-x)*L.x+(BP.z-z)*L.z>0?'L':'R',ss=s==='L'?1:-1,w=ws[s];at(w,ss*.3,.12,1.94+.04*Math.sin(clock*14));set(w,.95,0,dir(1,0,0),dir(0,ss*.15,1),dir(-.2,ss,-.4));}
  // While a captured move has the body, the arm without the ball is mostly its own.
  if(own&&cw>.05&&(!a||MOVES.has(a.k)&&!['cross','legs','killer','slide','behind','wrap','double','tween','dance'].includes(a.k)))off.w*=1-.7*cw;if(body.down(v))wantL.w=wantR.w=0;
  if(!air||!a.done)v.relAt=undefined;
  solveArm(v.arms.L,wantL.w>0?wantL:null,null,dt);solveArm(v.arms.R,wantR.w>0?wantR:null,null,dt);
  // The ball sits in the palm that is really there: an arm shorter than the plan brings the ball to itself.
  if(own&&(air&&!a.done||p.hold)){const g=v.arms[H].gap,g2=v.arms[H==='R'?'L':'R'].gap;if(g){tmp3.copy(g);if((a?.k==='jumper'||held_)&&g2)tmp3.lerp(g2,held_?.5:.3);if(tmp3.length()>.5)tmp3.setLength(.5);held3.lerp(tmp3,v.arms[H].w>.9?1:.5);}}
  // Legs in the air. The walk cycle has nothing to say up there, so each jump says it here: hip forward, knee bent.
  const lg=v.legs||={L:[0,0],R:[0,0]},O=H==='R'?'L':'R',Z={L:[0,0],R:[0,0]},set2=(o,h,kn)=>{Z[o][0]=h;Z[o][1]=kn;};
  set2('L',.1,.22);set2('R',.04,.26);const fly=y>.04&&!down;
  if(fly){const st=a?.style;let q=1;
   if(slam){if(st==='hammer'){set2('L',-.2,1.65);set2('R',.05,1.35);}else if(st==='wheel'){set2(O,1.05,.7);set2(H,-.5,.95);}else if(st==='two'){set2(O,1.4,2.05);set2(H,1,1.85);}else if(st==='double'){set2(O,.5,1.9);set2(H,.25,1.75);}
    // Under the legs: the near knee comes right up and out of the way, then the split closes.
    else if(st==='under'){const g=Math.sin(Math.PI*clamp(sq/.8,0,1));set2(O,lerp(.9,1.95,g),lerp(1.1,1.2,g));set2(H,-.4,.7);}else if(st==='round'){set2(O,.75,1.85);set2(H,.3,1.6);}else if(st==='cradle'){set2(O,1.25,1.2);set2(H,-.35,1.15);}
    else if(reverse){set2(O,1.2,1.35);set2(H,.02,.7);}else if(spun>1){set2(O,1.15,1.75);set2(H,.4,1.3);}else{set2(O,1.5,1.7);set2(H,-.15,.6);}
    // Off the iron: the legs are still going forward when the arms have stopped.
    if(a.done){const t=a.t-iron;set2('L',.55*Math.exp(-3*t)*Math.cos(t*7)+.12,.5);set2('R',.4*Math.exp(-3*t)*Math.cos(t*7-.4)+.05,.55);}
    q=a.done?1:smooth(S.JAM.up,S.JAM.up+.2,a.t);}
   else if(air&&a.k==='jumper'){if(a.type==='fade'){set2(O,.85,.95);set2(H,.05,.3);}else{set2('L',.14,.42);set2('R',.04,.5);}}
   else if(air){q=(a.k==='hook'?.7:1)*smooth(.14,.34,a.t)*(1-.75*smooth(.66,.9,a.t));set2(O,1.5,1.65);set2(H,-.1,.3);}
   else{set2('L',.28,.8);set2('R',.06,.6);}
   if(p.vy<-1.4)q*=.6;for(const o of ['L','R']){Z[o][0]=lerp(.08,Z[o][0],q);Z[o][1]=lerp(.24,Z[o][1],q);}}
  v.fly=lerp(v.fly||0,fly?smooth(.02,.16,y):0,damp(fly?30:14,dt));const kf=fly?3.4:3;
  for(const [o,sd] of [['L',1],['R',-1]]){const e=lg[o];e[0]=body.spring(W,'h'+o,Z[o][0],kf,.62,dt);e[1]=clamp(body.spring(W,'k'+o,Z[o][1],kf,.66,dt),0,2.3);if(v.fly<.02)continue;const th=m.byName['upperleg01.'+o],sh=m.byName['lowerleg01.'+o],ft=m.byName['foot.'+o];if(!th||!sh||!ft)continue;
   for(const [bone,end,an] of [[th,sh,e[0]],[sh,ft,e[0]-e[1]]]){bone.getWorldPosition(A);end.getWorldPosition(B);qLeg.copy(bone.quaternion);turn(bone,B.sub(A),dir(Math.sin(an),sd*.07,-Math.cos(an)),bone.parent);if(v.fly<.99){Q.copy(bone.quaternion);bone.quaternion.slerpQuaternions(qLeg,Q,v.fly);bone.updateWorldMatrix(false,true);}}}
 }
 // After a basket: what the arms have to say about it. `to` is the one it is said to.
 const SHOW=['flex','wings','pound','roof'];
 function celebrate(id,k,d=1.7,to=null,wait=0){const v=views.get(id);if(v)v.party={k,from:clock+wait,end:clock+wait+d,to};}
 // Rebounds. A two-hand board is snatched high and pulled down to the chin, elbows out; one hand flicks it on; in a
 // scrum both arms are up and wrestling for it. Set by happen() from the sim's grab, tip, tipin and scrum.
 function boardHands(v,p,{at,set,dir,onBall,wantL,wantR,own}){const r=v.reb,t=clock-r.t0,d=r.end-r.t0,two=[[wantR,-1],[wantL,1]];
  if((r.k==='two'||r.k==='one')&&own){const q=smooth(0,d*.8,t),lift=Math.max(0,r.y-BP.y)*(1-q);BP.y+=lift;ballAt.y+=lift;
   if(r.k==='one'&&t<d*.35){const w=r.side>0?wantL:wantR,o=r.side>0?wantR:wantL,s=r.side;onBall(w,dir(-.1,0,1),dir(.6,-s*.2,.1),1,dir(-.3,s,-.3));w.hz=60;at(o,-s*.3,.3,1.85);set(o,.9,0,dir(1,0,0),dir(.2,s*.2,1),dir(0,-s,-.4));return;}
   for(const [w,s] of two){onBall(w,dir(-.25,-s*.95,.15),dir(.25,0,1),1,dir(-.3,-s,-.25+.4*q));w.hz=60;w.snap=30;}return;}
  if(r.k==='tip'){const s=r.side,w=s>0?wantL:wantR,o=s>0?wantR:wantL,f=smooth(0,.12,t);at(w,s*.12,.3+.18*f,2.05+.12*f);set(w,1,0,dir(1,0,-.3+.6*f),dir(.3,0,1),dir(0,s,-.4));w.snap=40;w.hz=70;at(o,-s*.34,.2,1.55);set(o,.8,0,dir(.8,-s*.3,0),dir(.2,-s*.5,.8),dir(-.3,-s,-.5));return;}
  if(r.k==='scrum'){for(const [w,s] of two){const j=Math.sin(t*21+s*1.7),k=Math.sin(t*15+s);at(w,s*(.18+.07*j),.36+.06*k,1.92+.14*k*(1-t/d));set(w,1,0,dir(1,0,0),dir(.2,s*.25,1),dir(0,s,-.4));w.snap=28;w.hz=55;}return;}
 }
 // The sound of the glass being fought for, built from the court's own hits: a pop of two hands, a slap of one, a scrum.
 function boardSound(k,x,z){
  if(k==='two'){snd.catch(x,z);snd.slap(x,z);setTimeout(()=>snd.squeak(x,z),90);}
  else if(k==='one'){snd.slap(x,z);setTimeout(()=>snd.catch(x,z),120);}
  else if(k==='tip')snd.slap(x,z);
  else if(k==='scrum'){snd.slap(x,z);setTimeout(()=>snd.slap(x+.2,z),70);setTimeout(()=>snd.squeak(x,z),40);setTimeout(()=>snd.squeak(x-.3,z),160);snd.bounce(x,z,1.4);}
  else if(k==='box'){snd.bounce(x,z,1.1);snd.squeak(x,z);}
 }
 const rebAt=(id,k,d,side)=>{const v=views.get(id),p=sess.byId(id);if(!v||!p)return;v.reb={k,t0:clock,end:clock+d,y:sess.ball.y,side:side??((sess.ball.x-p.x)*Math.cos(p.yaw)-(sess.ball.z-p.z)*Math.sin(p.yaw)>0?1:-1)};};
 function party(v,p,{at,set,dir,wantL,wantR,main,off,ms,x,z}){
  const q=v.party,t=clock-q.from;if(t<0)return;const g=smooth(0,.14,t)*(1-smooth(q.end-q.from-.25,q.end-q.from,t)),two=[[wantR,-1],[wantL,1]];
  if(q.k==='point'||q.k==='five'){const o=views.get(q.to)?.model?.root.position;if(!o)return;const dx=o.x-x,dz=o.z-z,d=hyp(dx,dz)||1,T1=new T.Vector3(dx/d,0,dz/d),side=T1.dot(L)>0?1:-1,w=side>0?wantL:wantR;
   if(q.k==='five'){w.p.set(x+dx*.5,1.78+.1*Math.sin(Math.min(1,t/.2)*Math.PI),z+dz*.5);set(w,g,0,T1.clone(),dir(0,0,1),dir(-.2,side,-.5));w.hz=50;}
   else{w.p.copy(v.model.root.position).addScaledVector(T1,.62).addScaledVector(UP,1.42+.05*Math.sin(t*13));set(w,g,0,dir(0,0,-1),T1.clone().addScaledVector(UP,.12),dir(-.2,side,-.5));}return;}
  if(q.k==='flex'){const b=.05*Math.sin(t*11);for(const [w,s] of two){at(w,s*.4,.16,1.62+b);set(w,g,0,dir(-.5,-s*.8,0),dir(-.1,-s*.35,1),dir(.1,s,-.15));}}
  else if(q.k==='wings'){const b=.16*Math.sin(t*5.2);for(const [w,s] of two){at(w,s*.8,-.06,1.36+b*s);set(w,g,0,dir(0,0,-1),dir(0,s,.05),dir(-.5,0,-.6));}}
  else if(q.k==='pound'){const b=Math.abs(Math.sin(t*6.5));at(main,-ms*.05,.2+.16*b,1.34);set(main,g,0,dir(-1,0,0),dir(.1,-ms,.15),dir(.2,ms,-.5));at(off,-ms*.36,.06,.86);set(off,.5*g,0,dir(0,ms,0),dir(.2,0,-1),dir(-.5,-ms,0));}
  else if(q.k==='roof'){const b=.14*Math.sin(t*9);for(const [w,s] of two){at(w,s*.4,.16,1.78+b);set(w,g,0,dir(0,0,1),dir(.1,s*.8,.2),dir(.2,s,-.6));}}
  else if(q.k==='hips'){for(const [w,s] of two){at(w,s*.24,.02,1.02);set(w,.9*g,0,dir(0,-s,-.2),dir(.7,-s*.3,-.5),dir(-.5,s,.1));}}
 }

 // ------------------------------------------------------------------ the people watching
 const FANS=[{character:'garden',sit:0,z:-8.6},{character:'coast',sit:0,z:-7.7},{character:'riviera',sit:1,z:-5.2},{character:'harbor',stand:[-5.6,1],yaw:2.7},{character:'sunset',stand:[-4.8,1],yaw:3.2},{character:'marina',sit:1,z:-9.3},{character:'boulevard',sit:0,z:-10.4},{character:'midnight',sit:0,z:-6.5},{character:'coast',sit:1,z:-6.9},{character:'garden',stand:[-3.6,1],yaw:3},{character:'riviera',sit:0,z:-3.9}].slice(0,mobile?4:11);
 // Word gets round: the longer your winning run and the more games you have won here, the more people come to watch.
 const crowdSize=()=>Math.min(FANS.length,(mobile?2:4)+(store.streak||0)+(store.wins>4?1:0)+(store.wins>14?1:0)),showFans=()=>{const n=crowdSize();for(const [i,f] of fans.entries())f.m.root.visible=awake&&i<n;};
 let fansJob=null;
 function bringFans(){return fansJob??=(async()=>{for(const [i,f] of FANS.entries()){const a={version:1,character:f.character,height:172+i*3,weight:66+i*4},m=await person('fan'+i,a);const row=court.bleachers.rows[f.sit??0];
   if(f.stand)m.root.position.set(C.x+f.stand[0],0,C.z+Math.min(f.stand[1],.95));else m.root.position.set(C.x+row[0]-.06,row[1]-.5,C.z+f.z);m.root.rotation.y=f.stand?f.yaw:-Math.PI/2;fans.push({m,f,next:i*1.7,mood:0});m.root.visible=awake&&i<crowdSize();await new Promise(r=>setTimeout(r,30));}})().catch(()=>{});}
 function cheer(kind,team=null){for(const f of fans){if(Math.random()<.25)continue;f.next=clock+.1+Math.random()*.5;f.mood=kind==='big'?2:1;}}
 function watch(dt){for(const [i,f] of fans.entries()){if(!f.m.root.visible||i>4&&(frame+i)%2)continue;const mo=f.m.motion;mo.lookAt?.(ballV);
   if(clock>=f.next){const sitting=!f.f.stand;if(f.mood){const c=f.mood===2?'cheer':'clap';mo.play?.(c,{fade:.2,mask:sitting?'upper':'full',speed:1+Math.random()*.15});f.next=clock+2.4+Math.random();f.mood=0;}
     else{if(sitting){if(!mo.playing?.('sitIdle'))mo.play?.('sitIdle',{fade:.2,mask:'full',loop:true});}else if(Math.random()<.5)mo.play?.(['idleTalk','foldArms','nod','lookAround'][Math.random()*4|0],{fade:.3,mask:'upper'});f.next=clock+4+Math.random()*5;}}
   if(i>4)mo.update(dt*2,{});else if(!mobile||(frame+i)%2===0)mo.update(mobile?dt*2:dt,{});}}

 // ================================================================== sound, made here: bounce, iron, glass, cord, rubber
 const snd=(()=>{let ac=null,out=null,noise=null,quiet=false,at=0;
  const muted=()=>{const n=performance.now();if(n-at>500){at=n;try{quiet=localStorage.getItem('eden-effects-muted')==='1';}catch{}}return quiet;};
  const start=()=>{if(!ac){const K=window.AudioContext||window.webkitAudioContext;if(!K)return;ac=new K();out=ac.createGain();const c=ac.createDynamicsCompressor();c.threshold.value=-16;c.ratio.value=4;out.connect(c).connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);let s=1;for(let i=0;i<d.length;i++){s=(s*16807)%2147483647;d[i]=s/1073741823-1;}}if(ac.state==='suspended')ac.resume().catch(()=>{});};
  const ready=()=>ac&&ac.state==='running'&&!muted()&&!document.hidden;
  const bus=(x,z,g)=>{const d=hyp(camera.position.x-C.x-x,camera.position.z-C.z-z),q=ac.createGain(),vol=window.edenSettings?.get?.('sfxVolume')??1;q.gain.value=g*vol*clamp(7/(3+d),0,1);let last=q;if(ac.createStereoPanner){const p=ac.createStereoPanner(),r=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion);p.pan.value=clamp(((C.x+x-camera.position.x)*r.x+(C.z+z-camera.position.z)*r.z)/Math.max(3,d),-.7,.7);q.connect(p);last=p;}last.connect(out);return q;};
  const tone=(to,f0,f1,dur,g,type='sine',when=0)=>{const t=ac.currentTime+when,o=ac.createOscillator(),q=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(g,t+.003);q.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(q).connect(to);o.start(t);o.stop(t+dur+.02);};
  const hiss=(to,f,q0,dur,g,type='bandpass',f1=f,attack=.002,when=0)=>{const t=ac.currentTime+when,s=ac.createBufferSource(),b=ac.createBiquadFilter(),q=ac.createGain();s.buffer=noise;b.type=type;b.Q.value=q0;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(f1,t+dur);q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(g,t+attack);q.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(b).connect(q).connect(to);s.start(t,Math.random()*.6);s.stop(t+dur+.02);};
  // Music made here: a slow head-nod loop (drums, a bass line, a soft chord), nothing recorded. `music(level)` fades it.
  let mg=null,mTimer=0,mStep=0,mNext=0,mLevel=0,bed=null,hype=0;const BPM=86,S16=60/BPM/4,BASS=[55,0,0,55,0,0,65.4,0,49,0,0,49,0,58.3,0,0],KICK=[1,0,0,0,0,0,1,0,1,0,0,1,0,0,0,0],SNARE=[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,1],CH=[[220,261.6,329.6],[196,246.9,293.7],[174.6,220,261.6],[196,246.9,329.6]];
  const sched=()=>{if(!ac||ac.state!=='running'||!mg)return;while(mNext<ac.currentTime+.3){const w=Math.max(0,mNext-ac.currentTime),i=mStep%16,bar=(mStep>>4)%4;
    if(mLevel>0){if(KICK[i]){tone(mg,118,42,.22,.9,'sine',w);}if(SNARE[i]){hiss(mg,1900,.7,.13,.5,'bandpass',1200,.002,w);tone(mg,210,150,.08,.25,'triangle',w);}
     hiss(mg,7500,.8,i%4===2?.09:.035,i%2?.1:.17,'highpass',7000,.001,w+(i%2?S16*.12:0));/* a little swing */
     if(BASS[i]){const f=BASS[i]*(bar===2?.891:bar===3&&i>8?1.122:1);tone(mg,f,f,.3,.55,'triangle',w);tone(mg,f*2,f*2,.16,.12,'sawtooth',w);}
     if(i===0||i===10&&bar%2)for(const f of CH[bar])tone(mg,f,f,i?.5:1.3,.05,'triangle',w);}
    mStep++;mNext+=S16;}};
  const music=level=>{if(!ac)return;if(!mg){mg=ac.createGain();mg.gain.value=0;const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=5200;mg.connect(lp).connect(out);mNext=ac.currentTime+.1;mTimer=setInterval(sched,90);}
   mLevel=muted()?0:level;mg.gain.setTargetAtTime(mLevel*.32*(window.edenSettings?.get?.('sfxVolume')??1),ac.currentTime,.4);};
  // The people round the court: a murmur that rises with the game (`lift`) and settles again.
  const murmur=on=>{if(!ac)return;if(!bed&&on){const src=ac.createBufferSource(),f=ac.createBiquadFilter(),f2=ac.createBiquadFilter(),g=ac.createGain();src.buffer=noise;src.loop=true;f.type='bandpass';f.frequency.value=520;f.Q.value=.45;f2.type='lowpass';f2.frequency.value=1500;g.gain.value=0;src.connect(f).connect(f2).connect(g).connect(out);src.start();bed={g,f};}
   if(bed){hype*=.985;bed.g.gain.setTargetAtTime(on&&!muted()?(.012+.05*hype)*(window.edenSettings?.get?.('sfxVolume')??1):0,ac.currentTime,.25);bed.f.frequency.setTargetAtTime(520+500*hype,ac.currentTime,.3);}};
  const sting=k=>{if(!ready())return;const g=ac.createGain();g.gain.value=.1*(window.edenSettings?.get?.('sfxVolume')??1);g.connect(out);
   if(k==='big')for(const [f,w] of [[220,0],[277.2,0],[329.6,0],[440,.09],[554.4,.18]]){tone(g,f,f,.55-w,.5,'sawtooth',w);tone(g,f*2,f*2,.4-w,.2,'triangle',w);}
   else if(k==='point'){tone(g,392,392,.14,.5,'triangle');tone(g,587.3,587.3,.3,.5,'triangle',.11);}
   else if(k==='tense'){tone(g,110,220,1.1,.6,'sawtooth');hiss(g,400,1.2,1.1,.35,'bandpass',3200,.5);}
   else if(k==='bad'){tone(g,196,147,.35,.5,'triangle');tone(g,147,110,.4,.4,'triangle',.16);}};
  return {start,ready,music,murmur,sting,lift(n){hype=Math.min(1,hype+n);},close(){ac?.suspend?.().catch(()=>{});if(mg)mg.gain.value=0;},
   bounce(x,z,v){if(!ready())return;const g=clamp(v/5,.12,1),b=bus(x,z,g*.95),k=.96+Math.random()*.08;tone(b,175*k,72,.13,.8);tone(b,420*k,190,.05,.28,'triangle');hiss(b,900,.8,.035,.35);},
   rim(x,z,v){if(!ready())return;const b=bus(x,z,clamp(v/7,.15,.8));for(const [f,g,d] of [[412,.36,.5],[688,.24,.38],[1043,.16,.3],[1571,.1,.2]])tone(b,f*(1+Math.random()*.01),f*.995,d,g,'triangle');hiss(b,2400,1,.03,.4);},
   board(x,z,v){if(!ready())return;const b=bus(x,z,clamp(v/7,.2,.9));tone(b,128,92,.2,.8);tone(b,262,236,.16,.25,'triangle');hiss(b,600,.7,.06,.4);},
   net(x,z,swish){if(!ready())return;const b=bus(x,z,swish?1:.7);hiss(b,2600,.7,.24,.75,'bandpass',900,.02);hiss(b,5200,.6,.14,.3,'highpass',3000,.01,.03);},
   squeak(x,z){if(!ready())return;const b=bus(x,z,.16),f=1500+Math.random()*900;tone(b,f,f*1.3,.07,.5,'sawtooth');tone(b,f*1.3,f*.9,.05,.3,'sawtooth',.06);},
   slap(x,z){if(!ready())return;const b=bus(x,z,.8);hiss(b,1700,.8,.05,1);tone(b,240,110,.07,.5);},
   lunge(x,z){if(!ready())return;const b=bus(x,z,.3);hiss(b,500,.9,.2,.7,'bandpass',1600,.03);},
   catch(x,z){if(!ready())return;const b=bus(x,z,.32);hiss(b,700,.7,.045,.8);tone(b,190,120,.05,.4);},
   sweet(){if(!ready())return;const g=ac.createGain();g.gain.value=.11*(window.edenSettings?.get?.('sfxVolume')??1);g.connect(out);tone(g,1318,1318,.5,.5);tone(g,1976,1976,.6,.35,'sine',.05);},
   // A body into a body: a low thump, a slap of skin and shirt on top when it was hard.
   thud(x,z,v){if(!ready())return;const g=clamp(v/6,.2,1.2),b=bus(x,z,g),k=.94+Math.random()*.1;tone(b,105*k,42,.2,1);tone(b,62*k,34,.28,.7);hiss(b,320,.9,.09,.6,'lowpass',160);if(v>3.2)hiss(b,1500,.7,.05,.5*clamp((v-3)/3,0,1));},
   whistle(){if(!ready())return;const g=ac.createGain();g.gain.value=.07;g.connect(out);for(const w of [0,.2]){tone(g,2350,2300,.15,.5,'square',w);hiss(g,2400,6,.15,.6,'bandpass',2400,.01,w);}}};})();
 const crowd=(k,gain=.5)=>window.btrSfx?.(k,{gain,pos:new T.Vector3(C.x+8.5,1.4,C.z-7)});

 // ================================================================== a game running here
 // `sess` is what everything on screen reads: {players, ball, state, events, step, input, press}. Online it is the same
 // shape, filled from the server's snapshots (remote(), below).
 let sess=null,mode='idle',awake=false,clock=0,frame=0,acc=0,meId=null,paused=false,overAt=0,wonBy=0,online=null,bench=0;
 const tmp3=new T.Vector3(),held3=new T.Vector3();/* how far the drawn ball is moved into the hand */
 const ballAt=new T.Vector3(0,1,0),ballV=new T.Vector3(),ballPrev=new T.Vector3(),me=()=>meId&&sess?.byId(meId);
 const pick=n=>{const r=[...CAST].map(c=>[Math.random(),c]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);return r.slice(0,n);};
 function seat(session,specs){clear();showFans();if(REP.on)endReplay();REP.frames.length=0;REP.want=null;REP.last=-99;sess=session;acc=0;const jobs=[];for(const p of sess.players)jobs.push(arrive(p,specs.get(p.id)));snap();return Promise.all(jobs);}
 function snap(){for(const p of sess.players){const v=views.get(p.id);if(v){v.px=p.x;v.pz=p.z;v.py=p.y;v.pyaw=p.yaw;}}ballPrev.set(sess.ball.x,sess.ball.y,sess.ball.z);}
 const specBot=(c,team)=>({key:c.character+team,appearance:lookOf(c,team),name:c.name});
 function idleGame(){const size=2,cast=pick(size*2),specs=new Map(),players=cast.map((c,i)=>{const team=i<size?0:1,id='b'+i;specs.set(id,specBot(c,team));return {id,team,name:c.name,rate:c.rate,form:c.form,level:'regular'};});meId=null;mode='idle';return seat(S.create({size,seed:(Math.random()*1e9)|0,players,target:21}),specs);}
 // Nobody has made themselves yet: the blank white body is not a player. They get a regular's body in the home colours.
 const myLook=()=>{const a=host.appearance?.(),blank=!a||/^#f4f4f2$/i.test(a.skinTone||'');return blank?{version:1,character:'harbor',height:183,weight:78,look:'courtSerpent'}:structuredClone(a);};
 function soloGame(climb=false){const size=store.size,ci=climb?Math.min(store.ladder,CREWS.length-1):null,crew=climb?CREWS[ci]:null,foes=crew?crew.cast.slice(0,size).map(n=>CAST.find(c=>c.name===n)):null,cast=crew?[...pick(CAST.length).filter(c=>!foes.includes(c)).slice(0,size-1),...foes]:pick(size*2-1),specs=new Map(),mine=myLook(),key='me:'+JSON.stringify(mine).length+':'+(mine.character||mine.version);
  const players=[{id:'me',team:0,human:true,name:'You',rate:STYLES[store.style].rate,perk:perks(),wide:mobile,form:store.form,plain:store.meter==='off'}];specs.set('me',{key,appearance:mine.version===2?mine:{...mine,look:mine.look||'courtSerpent'},name:'You'});
  cast.forEach((c,i)=>{const team=i<size-1?0:1,id='b'+i;specs.set(id,specBot(c,team));players.push({id,team,name:c.name,rate:team&&crew?.up?Object.fromEntries(Object.entries(c.rate).map(([k,v])=>[k,Math.min(.95,v+crew.up)])):c.rate,form:c.form,level:team?crew?.level||store.level:'regular'});});
  crewNow=ci;TEAMS[1].name=crew?crew.name:'SERAPHS';{const sp=dom.board.querySelectorAll('.hp-t span');if(sp[1])sp[1].textContent=TEAMS[1].name;}court.sphere.material.color.setHex(ballOf()[2]);
  meId='me';mode='play';return seat(S.create({size,seed:(Math.random()*1e9)|0,players,level:crew?.level||store.level}),specs);}
 // Practice: you and a mate against two who mostly stand aside (hoops-sim.js `practice`): no clock, no score to reach,
 // and the ball always comes back to you. Who guards you is `store.pdef`, or what the drill asks for.
 function practiceGame(){const cast=pick(3),specs=new Map(),mine=myLook(),key='me:'+JSON.stringify(mine).length+':'+(mine.character||mine.version);
  const players=[{id:'me',team:0,human:true,name:'You',rate:STYLES[store.style].rate,perk:perks(),wide:mobile,form:store.form,plain:store.meter==='off'}];specs.set('me',{key,appearance:mine.version===2?mine:{...mine,look:mine.look||'courtSerpent'},name:'You'});
  cast.forEach((c,i)=>{const team=i<1?0:1,id='b'+i;specs.set(id,specBot(c,team));players.push({id,team,name:c.name,rate:c.rate,form:c.form,level:team?'rookie':'regular'});});
  meId='me';mode='practice';return seat(S.create({size:2,seed:(Math.random()*1e9)|0,players,level:'rookie',practice:{def:store.pdef}}),specs);}

 // ------------------------------------------------------------------ what happened, said and heard
 let trail=0,shake=0,msgT=0,jolt=[0,0,0];const counts=()=>{store.badges??={};},bump=(id,n=1)=>{if(mode!=='play'&&mode!=='online')return;counts();const was=tierOf(id);store.badges[id]=(store.badges[id]||0)+n;const t=tierOf(id);if(t>was){unlocked.push([id,t]);toast(`${BADGES[id].title} <em>${TIERS[t]}</em>`,'badge');window.btrSfx?.('level-up',{gain:.5});}};
 let unlocked=[];
 const FEED=['ON A PLATE','RIGHT ON TIME','WHAT A FEED','EYES EVERYWHERE'],ARMS={one:'one-hand slam',two:'two-hand slam',hammer:'the hammer',wheel:'the water wheel',under:'under the branch',round:'round the trunk',cradle:'the cradle',double:'double pump'},slamName=e=>{const n=Math.round((e.turn||0)/Math.PI),t=['','backwards','full turn','turn and a half'][n]||'';return !t?ARMS[e.style]||'slam':e.style==='one'||e.style==='two'?t:`${t}, ${ARMS[e.style]}`;},PASSES={behind:'ROUND THE BACK',look:'NO LOOK',lob:'LOB'};let feedN=0,slowT=0;
 const small=t=>{dom.combo.textContent=t;pulse(dom.combo);};
 function afterBasket(e){const big=e.kind==='dunk'||e.kind==='oop'||e.pts===2,shown=SHOW[(sess.state.score[0]*3+sess.state.score[1]*5+e.id.length)%SHOW.length];
  if(e.assist){celebrate(e.id,'point',1.5,e.assist,.35);celebrate(e.assist,'point',1.5,e.id,.1);}else if(big||Math.random()<.45)celebrate(e.id,shown,1.9,null,.35);
  for(const q of sess.players)if(q.team===e.team&&q.id!==e.id&&q.id!==e.assist&&Math.random()<.7)celebrate(q.id,big?'roof':'pound',1.4,null,.25);
  let best=null,bd=3.2;const s=sess.byId(e.id);for(const q of sess.players)if(q.team!==e.team&&s){const d=hyp(q.x-s.x,q.z-s.z);if(d<bd){bd=d;best=q;}}if(best)celebrate(best.id,'hips',1.6,null,.5);}
 const name=id=>id===meId?'You':sess.byId(id)?.name||'';
 // ------------------------------------------------------------------ contact you can feel (hoops-sim.js contact)
 // Every hit thuds by how hard it was; one that involves you kicks the camera the way it went and rumbles the pad.
 function contactHit(e,p,mine,more=1){
  const q=sess.byId(e.by),v=e.v||0,me_=mine||e.by===meId&&meId!==null;if(!p)return;
  snd.thud(p.x,p.z,v*more);
  if(!me_)return;const dx=q?p.x-q.x:0,dz=q?p.z-q.z:0,l=hyp(dx,dz)||1,k=clamp(v/7,.15,1)*more*(mine?1:.5);
  // In court coordinates; the camera code adds it on top of where it would be and lets it settle.
  jolt[0]+=dx/l*.16*k;jolt[1]-=.07*k;jolt[2]+=dz/l*.16*k;shake=Math.max(shake,.12+.2*k);
  buzz(clamp(.25+.6*k,0,1),clamp(.15+.45*k,0,1),Math.round(70+130*k));
 }
 // Staggers, lost handles and the calls, in the court's own words. The call names who and why; your own says what to do.
 function contactSeen(e,p,mine,play){
  const us=me()?.team,ours=t=>us!==undefined&&t===us,by=e.by===meId&&meId!==null;
  switch(e.e){
   case 'stagger':contactHit(e,p,mine,1.35);if(!play)break;if(mine)small('KNOCKED BACK');else if(by)small(`${name(e.id).toUpperCase()} KNOCKED BACK`);if(e.v>4.2)crowd('crowd-gasp',.3);break;
   case 'fumble':if(p)snd.slap(p.x,p.z);if(!play)break;crowd('crowd-gasp',.4);if(mine){say('LOST THE HANDLE','Grab it before they do');buzz(.85,.5,170);}else if(by)say('KNOCKED IT LOOSE','Go and get it');break;
   case 'foul':{snd.whistle();if(mine||e.on===meId)buzz(.5,.7,140);if(!play)break;const keep=TEAMS[e.keep]?.name||'',who=`${name(e.id)} on ${name(e.on)}`;let t;
    if(e.kind==='shot')t=e.id===meId?['YOUR FOUL',e.hand?'Your hand hit the ball in his hands: that was his arm. If it drops it counts one more':'You ran into the shooter. If it drops it counts one more']:e.on===meId?['FOULED','Make it and it counts one more, and the ball stays']:['FOUL ON THE SHOT',`${who} · one more if it drops`];
    else if(e.kind==='reach')t=e.id===meId?['REACH','You hit his arm. Reach from in front, at the ball']:e.on===meId?['HACKED','Your ball. Check it up top']:['REACH',`${who} · ${keep} keep it`];
    else if(e.kind==='charge')t=e.id===meId?['CHARGE','His feet were set. Go round him, or pull up']:e.on===meId?['YOU TOOK THE CHARGE','Feet set, chest up. Your ball']:['CHARGE',`${name(e.id)} ran over ${name(e.on)} · ${keep} ball`];
    else t=e.id===meId?['BODY FIRST','You hit him before you got the ball. The block does not count']:e.on===meId?['BODIED','The block does not count. Your ball']:['FOUL ON THE BLOCK',`${who} · ${keep} keep it`];
    say(...t);crowd('crowd-gasp',.25);break;}
   case 'foul-ball':snd.whistle();if(play)say(ours(e.team)?'STILL YOURS':'STILL THEIRS',ours(e.team)?'Fouled on the miss: check it up again':'Fouled on the miss: they keep it');break;
   case 'and-one':if(!play)break;cheer('big');crowd('crowd-roar',.55);if(mine||ours(sess.byId(e.id)?.team))buzz(.4,.8,220);say('PLUS ONE',ours(sess.byId(e.id)?.team)?'Fouled and it dropped: one more, and the ball stays':'Fouled and it dropped: they keep the ball');break;}
 }
 function happen(e){
  if(mode==='practice')practiceSaw(e);
  const p=e.id&&sess.byId(e.id),v=e.id&&views.get(e.id),mine=e.id===meId&&meId!==null,bx=sess.ball.x,bz=sess.ball.z,play=mode!=='idle';if(mode==='play')announceFor(e);
  switch(e.e){
   case 'dribble':if(p)snd.bounce(p.x,p.z,e.v);break;
   case 'bounce':snd.bounce(bx,bz,e.v);break;
   case 'rim':snd.rim(HOOP.x,HOOP.z,e.v);court.clang(e.v);break;
   case 'board':snd.board(HOOP.x,HOOP.z,e.v);break;
   case 'net':snd.net(HOOP.x,HOOP.z,e.swish);if(e.swish&&play)sfxAt('hoops-swish',.55);court.swish(e.v,0);break;
   case 'squeak':if(p)snd.squeak(p.x,p.z);break;
   case 'catch':if(p)snd.catch(p.x,p.z);break;
   case 'land':if(p&&Math.random()<.6)snd.squeak(p.x,p.z);break;
   case 'lunge':if(v)v.lunge={x:e.x,z:e.z,at:clock};if(p)snd.lunge(p.x,p.z);if(mine){magMark={x:e.x,z:e.z,at:clock};buzz(.15,.35,60);}break;
   case 'screen':{const q=sess.byId(e.on),w=views.get(e.on);if(q&&w?.model&&p)body.bump(w,q,new T.Vector3(q.x-p.x,0,q.z-p.z).normalize(),1.3);}if(mine||e.on===meId){shake=Math.max(shake,.3);buzz(.6,.3,110);}if(mine)say('GOOD SCREEN','Now roll to the ring');else if(e.on===meId)say('SCREENED','Go round, or trade men');snd.squeak(p.x,p.z);break;
   case 'screen-call':if(mine)say('SCREEN COMING','Wait for it, then run close past');break;
   case 'picked':if(mine)say('DRIBBLE SPENT','Pivot, pass or shoot');break;
   case 'bump':{let d=null,bd=1.3;for(const q of sess.players)if(q.team!==p.team){const l=hyp(q.x-p.x,q.z-p.z);if(l<bd){bd=l;d=q;}}const w=d&&views.get(d.id);if(w?.model&&e.v>2.8&&d.y<.05&&!d.act)body.bump(w,d,new T.Vector3(d.x-p.x,0,d.z-p.z).normalize(),Math.min(1.5,e.v*.26));}if(mine){shake=Math.max(shake,.25);buzz(.5,.3,90);}break;
   case 'hit':{const q=sess.byId(e.by),w=views.get(e.id);if(p&&q&&w?.model&&p.y<.05&&!p.act&&e.v>2)body.bump(w,p,new T.Vector3(p.x-q.x,0,p.z-q.z).normalize(),Math.min(1.4,e.v*.3));if(mine||e.by===meId){buzz(mine?.55:.3,mine?.25:.1,mine?110:60);if(mine)shake=Math.max(shake,Math.min(.3,e.v*.06));}if(e.v>2.6)snd.squeak(p?.x??0,p?.z??0);contactHit(e,p,mine);break;}
   case 'stagger':case 'fumble':case 'foul':case 'foul-ball':case 'and-one':contactSeen(e,p,mine,play);break;
   case 'thud':snd.bounce(bx,bz,Math.min(4,e.v));break;
   case 'tip':if(e.board){rebAt(e.id,'tip',.4);boardSound('tip',bx,bz);if(mine)small(e.to?'TAPPED TO A MATE':'TAPPED OUT');break;}snd.slap(bx,bz);if(mine)say('TIPPED','');else if(e.from===meId)say('TIPPED AWAY','Pass round the hands, not through them');break;
   case 'move':if(mine&&e.combo>1)combo(e.combo,e.k);if(mine)buzz(0,.25,30);break;
   case 'clear-first':if(mine)say('TAKE IT BACK','Past the arc before you shoot');break;
   case 'shot':if(mine){verdict(e);buzz(e.tag==='sweet'?.2:.1,e.tag==='sweet'?.9:.2,e.tag==='sweet'?130:50);if(e.tag==='sweet'){trail=1.4;snd.sweet();bump('sweetSpot');}}else if(e.tag==='sweet')trail=1;break;
   case 'break':snd.squeak(p.x,p.z);if(e.fall){window.btrSfx?.('body-fall',{gain:.4,pos:v?.model?.root.position});crowd('crowd-gasp',.6);cheer('big');}if(e.by===meId&&meId){bump('rugPull');say(e.fall?'ON THE FLOOR':'SHOOK',e.fall?`${name(e.id)} is on the floor`:'Clean look, take it');shake=.3;buzz(.7,.5,160);}else if(mine){say('BEATEN','Your weight was going the wrong way');buzz(.8,.2,220);}break;
   case 'steal':snd.slap(bx,bz);if(mine){bump('firstBite');say('STOLEN','');buzz(.6,.6,120);}else if(play&&e.from===meId)buzz(.9,.3,160),say('STRIPPED','Protect it: cross over or pass');break;
   case 'clank':snd.rim(HOOP.x,HOOP.z,7);court.clang(7);crowd('crowd-gasp',.45);if(mine)say('OFF THE IRON','Let go as you reach the rim: the flower has to be open');break;
   case 'fire':if(play){crowd('crowd-roar',.5);cheer('big');say('ON FIRE',`${name(e.id)} has three straight: a wider green until the next miss`);}break;
   case 'held':if(play&&(mine||e.by===meId))say(e.by===meId?'HOLDING GROUND':'NO ROOM',e.by===meId?'Stay square and he goes nowhere':'Go around him, or kick it out');break;
   case 'stuffed':snd.rim(HOOP.x,HOOP.z,9);court.clang(9);shake=Math.max(shake,.5);crowd('crowd-gasp',.5);if(mine)say('REJECTED BY THE RIM','Too many hands there');break;
   case 'block':snd.slap(bx,bz);shake=Math.max(shake,.4);crowd('crowd-gasp',.5);cheer('big');if(mine&&mode==='play'){REP.slowTo=clock+.3;}if(mine){bump('shadeTree');say('GET THAT OUT','');}else if(play&&e.from===meId)say('BLOCKED','Fake first, or find space');break;
   case 'grab':{const k=e.hands===2?'two':'one';rebAt(e.id,k,e.hands===2?.5:.55);boardSound(k,bx,bz);if(e.scrum)crowd('crowd-gasp',.35);if(mine){buzz(.35,.5,90);small(e.hands===2?(e.scrum?'WON THE SCRUM':'TWO HANDS'):'ONE-HANDED');}break;}
   case 'scrum':{for(const id of [e.id,e.with])rebAt(id,'scrum',.45);boardSound('scrum',bx,bz);shake=Math.max(shake,e.id===meId||e.with===meId?.3:.1);const q=sess.byId(e.with),wa=views.get(e.id),wb=views.get(e.with);if(p&&q){if(wa?.model&&p.y<.05)body.bump(wa,p,new T.Vector3(p.x-q.x,0,p.z-q.z).normalize(),.6);if(wb?.model&&q.y<.05)body.bump(wb,q,new T.Vector3(q.x-p.x,0,q.z-p.z).normalize(),.6);}
    if(play)small('LOOSE BALL');if(mine||e.with===meId)buzz(.5,.4,120);break;}
   case 'tipin':rebAt(e.id,'tip',.4);boardSound('tip',bx,bz);if(mine){small('TIP IT IN');buzz(.2,.4,60);}break;
   case 'boxout':{const q=sess.byId(e.on),w=views.get(e.on);if(e.id===meId||e.on===meId)boardSound('box',p?.x??bx,p?.z??bz);if(q&&p&&w?.model&&q.y<.05)body.bump(w,q,new T.Vector3(q.x-p.x,0,q.z-p.z).normalize(),.5);if(mine)small('SEALED');else if(e.on===meId&&play)say('BOXED OUT','Go round him, or get there first');break;}
   case 'rebound':if(mine){bump('fruitPicker');if(e.off)say('SECOND CHANCE','');}break;
   case 'turn':if(play&&mode!=='practice'&&!e.cleared&&sess.byId(sess.state.handler)?.id===meId)say('TAKE IT BACK','Past the arc');break;
   case 'pass':if(mine&&PASSES[e.k]&&play)small(PASSES[e.k]);if(e.k==='lob'){snd.squeak(p.x,p.z);if(play)crowd('crowd-gasp',.3);if(play&&e.to===meId)say('GO GET IT','');}break;
   case 'lob-off':if(play&&(mine||e.by===meId))say('JUST OFF','Lob it with more room');break;
   case 'cut':if(e.by===meId&&play)say('GOING','Pass as they get past their man');break;
   case 'five':snd.slap(p.x,p.z);for(const [a,b] of [[e.id,e.with],[e.with,e.id]])celebrate(a,'five',.55,b);break;
   case 'bloom':if(play&&sess.state.offense!==undefined){const us=me()?.team===e.team;setTimeout(()=>say(us?'IN BLOOM':'THEY ARE IN BLOOM',us?'Three off the pass. Everyone’s timing is easier':'Cut off the passing'),1600);if(us)window.btrSfx?.('level-up',{gain:.4});}break;
   case 'trick':if(mine||play&&e.n>1)small((mine?'':name(e.id)+': ')+slamName({style:e.arm,turn:e.turn}).toUpperCase()+(e.n>1?' ×'+e.n:''));if(mine)buzz(0,.4,40);break;
   case 'poster':if(play){if(mode==='play'&&(e.by===meId||e.id===meId)){REP.poster=clock;REP.slowTo=clock+.35;}if(e.by===meId)say('OVER THE TOP',`${name(e.id)} is on the floor`);else if(e.id===meId)say('PUT ON THE WALL','Get there earlier, or get out of the way');crowd('crowd-gasp',.6);cheer('big');}break;
   case 'dunk':if(play)sfxAt('hoops-slam',.7);snd.rim(HOOP.x,HOOP.z,8);court.clang(9);shake=.8;if(mine)buzz(1,.8,240);break;
   case 'score':{const s=sess.byId(e.id);const big=e.kind==='dunk'||e.kind==='oop';if(big||e.pts===2&&e.swish)cheer('big');else cheer('small');crowd(big?'crowd-roar':'crowd-cheer',(big?.45:.35)+.15*e.pts);afterBasket(e);{const win=e.score[s.team]>=sess.state.target&&e.score[s.team]-e.score[1-s.team]>=2,post=clock-(REP.poster||-9)<1.5;if(win)askReplay(e,'winner');else if(big&&post)askReplay(e,'poster');else if(big&&(mine||e.assist===meId)&&(e.kind==='oop'||e.tricks||e.turn))askReplay(e,'show');else if(big&&mine)askReplay(e,'dunk');}
    if(mine){if(e.pts===2)bump('longStem');if(big)bump('highBranch');if(e.score[s.team]>=sess.state.target)bump('lateHarvest');}if(e.assist===meId&&meId){bump('shepherd');buzz(.4,.6,180);}
    const fed=e.assist===meId&&meId,nA=fed?me().stats.ast:0;
    if(play)callout(`${mine?'YOU':fed?FEED[feedN++%FEED.length]:s.name.toUpperCase()} <b>+${e.pts+(e.plus||0)}</b>`,s.team,fed?`${s.name}, ${e.kind==='oop'?'off your lob':big?slamName(e):'off your pass'}${nA>1?` · ${nA} assists`:''}`:e.assist?`${big?(e.kind==='oop'?'off the lob, ':(slamName(e))+', '):''}from ${e.assist===meId?'you':name(e.assist)}`:big?slamName(e):e.swish?'nothing but net':'');board(true);break;}
   case 'whistle':snd.whistle();if(mode==='practice'){say(e.why==='out'?'OUT OF BOUNDS':'WHISTLE','The ball comes back to you');break;}if(play)say(e.why==='clock'?'SHOT CLOCK':'OUT OF BOUNDS',`${TEAMS[e.team].name} ball`);break;
   case 'ball-to':if(play&&e.why==='start')say('CHECK BALL',`${TEAMS[e.team].name} start · first to ${sess.state.target}, win by 2 · score and keep it`);break;
   case 'live':if(play){board(true);if(!mobile&&!padSeen&&(store.ratTip||0)<2&&e.id===meId){store.ratTip=(store.ratTip||0)+1;save();say('SWIPE TO DRIBBLE','Mouse or trackpad. Draw a circle to spin');}}break;
   case 'over':finish(e);break;}
 }

 // ================================================================== screen
 // The shot meter is a stem with a bud on it: the fill climbs, the bud opens while the moment is right.
 const STEM='M22 178C58 140 66 70 34 14';
 const ui=el('div','',`
  <div class="hp-board" aria-live="polite"><div class="hp-t t0"><em class="hp-flow"><i></i><i></i><i></i></em><span>${TEAMS[0].name}</span><b>0</b></div><div class="hp-mid"><small>SHOT</small><i class="hp-clock">18</i></div><div class="hp-t t1"><b>0</b><span>${TEAMS[1].name}</span><em class="hp-flow"><i></i><i></i><i></i></em></div><em class="hp-first">FIRST TO 11</em></div>
  <div class="hp-call"></div><div class="hp-say"><b></b><span></span></div><div class="hp-toasts"></div>
  <div class="hp-meter" aria-hidden="true"><svg viewBox="0 0 92 190"><defs><linearGradient id="hp-sap" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff3d2"/><stop offset=".55" stop-color="#ffd77a"/><stop offset=".8" stop-color="#8ff0a8"/></linearGradient></defs><path class="mt-back" d="${STEM}"/><path class="mt-track" d="${STEM}"/><path class="mt-band" pathLength="100" d="${STEM}"/><path class="mt-fill" pathLength="100" d="${STEM}"/><g class="mt-flower"><g class="mt-petals">${[0,1,2,3,4].map(i=>`<path transform="rotate(${i*72})" d="M0-3C-8-9-6.500-19 0-20 6.500-19 8-9 0-3Z"/>`).join('')}</g><circle class="mt-ring" r="10"/><circle class="mt-heart" r="4.200"/></g><g class="mt-tip"><circle r="8.500"/><path d="M-8.500 0H8.500M0-8.500V8.500M-6-6Q-1.500 0-6 6M6-6Q1.500 0 6 6"/></g></svg></div><div class="hp-verdict"><b></b><div class="hp-scale"><i></i><em></em></div><span></span></div>
  <div class="hp-ann" aria-live="off"><b>ON THE CALL</b><span></span></div><div class="hp-replay" aria-hidden="true"><i></i><b>REPLAY</b><span></span></div><div class="hp-combo"></div><div class="hp-keys"></div><div class="hp-rat" aria-hidden="true"><i></i><span></span></div>
  <button type="button" class="hp-pause" data-xb="start" aria-label="Pause">II</button>
  <div class="hp-touch"><div class="hp-stick"><i></i></div>
   <button type="button" class="tb shoot" data-xb="X" data-t="shoot"><b>SHOOT</b></button><button type="button" class="tb pass" data-xb="A" data-t="pass"><b>PASS</b></button><button type="button" class="tb cross" data-xb="RS" data-t="cross"><b>CROSS</b></button><button type="button" class="tb spin" data-xb="B" data-t="spin"><b>SPIN</b></button><button type="button" class="tb step screen" data-xb="LB" data-t="screen"><b>SCREEN</b><small>hold: cut</small></button></div>
  <div class="hp-drill" hidden aria-live="polite"></div>
  <div class="hp-sheet" role="dialog" aria-modal="true" aria-label="The Orchard Court"></div>`);ui.id='hoops';ui.hidden=true;document.body.append(ui);
 const dom={rat:$('.hp-rat'),ratKnob:$('.hp-rat i'),flow:[...ui.querySelectorAll('.hp-flow')],s:[...ui.querySelectorAll('.hp-t b')],clock:$('.hp-clock'),target:$('.hp-first'),board:$('.hp-board'),call:$('.hp-call'),say:$('.hp-say'),toasts:$('.hp-toasts'),meter:$('.hp-meter'),band:$('.mt-band'),fill:$('.mt-fill'),tip:$('.mt-tip'),flower:$('.mt-flower'),petals:$('.mt-petals'),verdict:$('.hp-verdict'),combo:$('.hp-combo'),keys:$('.hp-keys'),drill:$('.hp-drill'),rep:$('.hp-replay'),ann:$('.hp-ann'),sheet:$('.hp-sheet'),touch:$('.hp-touch'),stick:$('.hp-stick'),knob:$('.hp-stick i')};
 const pulse=(n,c='on')=>{n.classList.remove(c);void n.offsetWidth;n.classList.add(c);};
 // The court's announcer: one short line for what just happened, never two at once. Spoken aloud if you ask for it.
 const CALLS={dunk:['{n} throws it down!','Stand back from the ring! {n}!','{n} with the hammer!','Up, up, and DOWN. {n}!'],two:['{n} from the long grass!','Way out there, and it is good!','{n} from deep. Count two!'],swish:['Nothing but cord.','{n}. Clean as rain.','Did not touch a thing.'],make:['{n} scores.','{n} gets it to go.','Bucket for {n}.'],
  oop:['Up top to {n}! What a finish!','They threw it at the sky and {n} went and got it!'],assist:['Lovely feed from {a}. {n} finishes.','{a} finds {n}. Easy one.'],steal:['{n} picks the pocket!','Stolen by {n}!','{n} had that read all the way.'],block:['{n} sends it back!','Not in this garden! {n}!','{n} says no.'],
  break:['{n} left him on skates!','Somebody help {v} find his shoes.','{v} is still looking for {n}.'],poster:['{n} put {v} on a poster!','Oh my! {n} right over {v}!'],fire:['{n} is on fire. Somebody get a hose.','Three straight for {n}. Guard him!'],clank:['Off the iron! {n} let go too late.','{n} leaves it on the rim.'],stuffed:['{n} got met at the top!'],
  gp:['Game point. The next one could end it.','One basket from the end.'],tie:['All square at {s}.','Tied up at {s}. Anybody\'s court.'],lead:['{t} take the lead.','{t} go in front.'],run:['That is {k} straight for {t}.','{t} are on a {k} to nothing run.'],win:['{t} win it! The court is theirs.','That is the game. {t}!'],start:['Welcome to the Orchard Court. First to {g}, win by two.','Ball is checked. Here we go.']};
 const ANN={t:-9,pri:0,last:{},run:[null,0],lead:null};
 function announce(k,v={},pri=1){if(mode!=='play'&&mode!=='over'||store.announcer==='off')return;const L=CALLS[k];if(!L)return;if(clock-ANN.t<2.4&&pri<=ANN.pri)return;let i=Math.random()*L.length|0;if(i===ANN.last[k])i=(i+1)%L.length;ANN.last[k]=i;
  const line=L[i].replace(/\{(\w)\}/g,(m,c)=>v[c]??'');ANN.t=clock;ANN.pri=pri;dom.ann.querySelector('span').textContent=line;pulse(dom.ann);
}
 // The big moments are shouted by the arena announcer (recorded takes: assets/audio/announcer/hype/hoops.*, played by announcer.js).
 const shout=(id,priority=2,delay=.15)=>{if(store.announcer==='off'||mode!=='play'&&mode!=='over')return;window.btrAnnouncer?.say?.('hoops.'+id,{priority,delay,ttl:2.5,cool:4});},sfxAt=(k,gain=.6)=>window.btrSfx?.(k,{gain,pos:new T.Vector3(C.x+HOOP.x,2.6,C.z+HOOP.z)});
 function announceFor(e){const nm=id=>id===meId?'You':name(id),st=sess.state;
  switch(e.e){
   case 'score':{const big=e.kind==='dunk'||e.kind==='oop',t=sess.byId(e.id).team,sc=e.score,by=S.STREET?.by2||0;snd.lift(big?.7:.4);
    const mineS=e.id===meId,post=clock-(REP.poster||-9)<1.5;if(big&&!post)shout(mineS?'dunk':'dunk',mineS?2:1);else if(!big&&mineS&&e.swish&&(e.pts===2||Math.random()<.5))shout('swish',1,.35);
    if(sc[t]>=st.target&&sc[t]-sc[1-t]>=by){announce('win',{t:TEAMS[t].name},5);shout(t===me()?.team?'win':'lose',3,1.6);break;}
    ANN.run=ANN.run[0]===t?[t,ANN.run[1]+1]:[t,1];const lead=sc[0]===sc[1]?-1:sc[0]>sc[1]?0:1,was=ANN.lead;ANN.lead=lead;
    announce(e.kind==='oop'?'oop':big?'dunk':e.assist&&Math.random()<.5?'assist':e.pts===2?'two':e.swish?'swish':'make',{n:nm(e.id),a:e.assist?nm(e.assist):''},big?3:2);
    const gp=[0,1].some(q=>sc[q]+1>=st.target&&sc[q]+1-sc[1-q]>=by);
    setTimeout(()=>{if(mode!=='play')return;if(gp){announce('gp',{},4);snd.sting('tense');shout('gamepoint',2,0);}else if(lead===-1&&sc[0]>2)announce('tie',{s:sc[0]},3);else if(was!==null&&was!==lead&&lead>=0&&was!==undefined)announce('lead',{t:TEAMS[lead].name},3);else if(ANN.run[1]>=4)announce('run',{t:TEAMS[t].name,k:ANN.run[1]},3);},2500);
    snd.sting(big?'big':e.id===meId||t===me()?.team?'point':'bad');break;}
   case 'steal':announce('steal',{n:nm(e.id)},2);snd.lift(.3);if(e.id===meId)shout('steal',1);break;
   case 'block':announce('block',{n:nm(e.id)},3);snd.lift(.5);if(e.id===meId)shout('block',2);break;
   case 'break':if(e.fall){announce('break',{n:nm(e.by),v:nm(e.id)},3);if(e.id===meId){shout('broken',3);sfxAt('hoops-ooh',.7);}else if(e.by===meId){shout('breaker',3);sfxAt('hoops-ooh',.55);}}break;
   case 'poster':announce('poster',{n:nm(e.by),v:nm(e.id)},4);snd.lift(1);sfxAt('hoops-ooh',.8);if(e.id===meId)shout('dunkedOn',3);else if(e.by===meId)shout('poster',3);break;
   case 'fire':announce('fire',{n:nm(e.id)},3);if(e.id===meId)shout('fire',2,.8);break;
   case 'clank':announce('clank',{n:nm(e.id)},2);break;
   case 'stuffed':announce('stuffed',{n:nm(e.id)},2);break;
   case 'ball-to':if(e.why==='start'){ANN.run=[null,0];ANN.lead=null;announce('start',{g:st.target},2);shout('start',1,.4);}break;}}
 function say(a,b){dom.say.children[0].textContent=a;dom.say.children[1].textContent=b||'';pulse(dom.say);}
 function callout(html,team,sub){dom.call.innerHTML=html+(sub?`<small>${sub}</small>`:'');dom.call.style.setProperty('--team',TEAMS[team].color);pulse(dom.call);}
 function toast(html,cls=''){const n=el('div','hp-toast '+cls,html);dom.toasts.append(n);setTimeout(()=>n.remove(),4200);}
 function combo(n,k){dom.combo.textContent=HANDLES[k].title.toUpperCase()+' ×'+n;pulse(dom.combo);}
 // What the release was: how far off the moment (the tick on the scale), then the one thing that hurt the most.
 const WORDS={sweet:'GREEN LIGHT','bit-early':'SLIGHTLY EARLY','bit-late':'SLIGHTLY LATE',early:'EARLY',late:'LATE','very-early':'VERY EARLY','very-late':'VERY LATE'};
 const handWord=c=>c>.7?'smothered':c>.45?'contested':c>.2?'lightly contested':'wide open';
 function verdict(e){dom.meter.classList.add(e.tag==='sweet'?'bloomed':'spent');const d=dom.verdict,w=Math.min(.5,e.win/.2);d.className='hp-verdict '+(e.tag==='sweet'?'sweet':e.tag.startsWith('bit')?'good':'bad');d.children[0].textContent=WORDS[e.tag]||'';
  d.children[1].firstChild.style.cssText=`left:${50-w*50}%;width:${w*100}%`;d.children[1].lastChild.style.left=clamp(50+e.err/.2*50,2,98)+'%';
  d.children[2].textContent=handWord(e.c)+(e.bal<.72?', off balance':e.tired?', tired legs':'');pulse(d);}
 let shownScore='',shownClock='',shownFlow='',shownHot='';
 function board(flash){const s=sess.state,key=s.score.join()+s.target;if(key!==shownScore){shownScore=key;dom.s[0].textContent=s.score[0];dom.s[1].textContent=s.score[1];const by=S.STREET?.by2||0,gp=[0,1].map(t=>s.score[t]+1>=s.target&&s.score[t]+1-s.score[1-t]>=by),two=[0,1].map(t=>!gp[t]&&s.score[t]+2>=s.target&&s.score[t]+2-s.score[1-t]>=by);dom.target.textContent=gp[0]||gp[1]?'GAME POINT':two[0]||two[1]?'A TWO WINS IT':'FIRST TO '+s.target+(by?' · WIN BY '+by:'');dom.target.classList.toggle('gp',gp[0]||gp[1]||two[0]||two[1]);if(flash)pulse(dom.board,'hit');}{const hot=[0,1].map(t=>sess.players.some(p=>p.team===t&&(p.hot||0)>=(S.STREET?.fire||3))).join();if(hot!==shownHot){shownHot=hot;const h=hot.split(',');for(const i of [0,1])dom.board.children[i?2:0].classList.toggle('fire',h[i]==='true');}}const fl=(s.flow||[0,0]).join();if(fl!==shownFlow){shownFlow=fl;for(const i of [0,1]){dom.flow[i].dataset.n=s.flow[i];dom.flow[i].parentElement.classList.toggle('bloom',s.flow[i]>=S.FLOW);}}dom.board.dataset.ball=s.offense;const c=s.phase==='live'?String(Math.max(0,Math.ceil(s.clock))):'·';if(c!==shownClock){shownClock=c;dom.clock.textContent=c;dom.clock.classList.toggle('low',+c<=5&&c!=='·');}}

 // ------------------------------------------------------------------ the sheet: before, during and after
 const choice=(name,list,cur)=>`<div class="hp-choice" data-set="${name}" role="group">${list.map(([id,t,s])=>`<button type="button" data-v="${id}" aria-pressed="${String(id)===String(cur)}"><b>${t}</b>${s?`<span>${s}</span>`:''}</button>`).join('')}</div>`;
 const repBar=()=>{const r=rankOf(store.rep),n=nextRank(store.rep),k=n?(store.rep-r[0])/(n[0]-r[0]):1;return `<div class="hp-rep"><div><b>${r[1]}</b><span>${store.rep} rep${n?` · ${n[0]-store.rep} to ${n[1]}`:''}</span></div><i><em style="width:${(k*100).toFixed(1)}%"></em></i></div>`;};
 const badgeList=()=>`<ul class="hp-badges">${Object.entries(BADGES).map(([id,b])=>{const t=tierOf(id),n=store.badges[id]||0,next=b.at[t];return `<li class="tier${t}"><svg viewBox="-12 -13 24 25" aria-hidden="true"><path d="M0-6C-3-9-11-8-10.500 0-10 7-5 11-2 10Q0 9 2 10C5 11 10 7 10.500 0 11-8 3-9 0-6Z"/><path class="st" d="M0-6Q0-10 2.500-12"/></svg><div><b>${b.title}${t?` <em>${TIERS[t]}</em>`:''}</b><span>${b.text} · ${next?`${n} of ${next}`:n}</span></div></li>`;}).join('')}</ul>`;
 const LOW='Run and tap it: jump stop. Slow, with a defender on you near the ring: back him down, then shoot (a hook; lean away for a fade) or spin. Holding the ball: pivot with the stick.';
 const row=(k,t)=>`<dt>${k}</dt><dd>${t}</dd>`,kb=(...k)=>k.map(q=>`<kbd>${q}</kbd>`).join(' ');
 const handleHelp='Towards the ring: size-up. Across your body: crossover, between the legs when it is more forward, behind the back when it is more backward. To the ball’s side: hesitation, or in and out when it is more forward. Away from the ring: step-back. Before your first dribble a flick is a jab step.';
 const AIR='Keep flicking: across is the cradle, across and forward goes under the legs, across and back goes round the waist, to the ball’s side is the water wheel, up is the hammer, in and out is the double pump, back turns you round, a circle is a full turn. Up to three, and each one hangs you longer.';
 // Contact and the calls (hoops-sim.js contact), the same words on every controls list.
 const CONTACT='Bodies have weight: a hard hit knocks the lighter one back for a moment, and can knock the ball loose. Fouls are called the pickup way. Run into a shooter, or hit the ball in his hands: if it drops it counts one more and his side keeps the ball, and if it misses they keep it anyway. A reach that hits the arm: their ball. Run over a man whose feet are set: his ball. A block is clean when the hand gets the ball first; body first, it is a foul.';
 const TIGHT='Your feet follow him and your hands are up, so his window shrinks. It tires you, and you bite on fakes: ankles go sooner.';
 const COMBO='Two moves in rhythm become a new one. '+Object.entries(S.CHAIN).flatMap(([a,n])=>Object.entries(n).map(([b,k])=>[k,`${HANDLES[a].title.toLowerCase()} + ${HANDLES[b].title.toLowerCase()}`])).filter(([k],i,all)=>all.findIndex(q=>q[0]===k)===i).map(([k,t])=>`<b>${HANDLES[k].title}</b> ${t}`).join(' · ')+'.';
 const keysTable=()=>`<dl class="hp-help">${(padSeen?[[kb('LS')+' '+kb('RT'),'Move, sprint.'],[kb('X'),'Hold to shoot, let go at the right moment. A quick tap is a fake. Sprinting at the ring: you dunk it; let go at the top for a green. On defence: steal.'],['In the air',AIR],[kb('RS'),'Flick to dribble. '+handleHelp+' Roll the stick: spin.'],[kb('A'),'Pass, or call for it. When it says LOB, your mate goes up and puts it down. Without the ball and against you: sprint and cut him off.'],[kb('Y'),'Jump: block or rebound. With the ball, sprinting: go for a dunk from further out; press again to let go.'],[kb('LT'),'Low. Run and tap it: jump stop. Slow, with a defender on you near the ring: back him down, then shoot (a hook; lean away for a fade) or spin. Holding the ball: pivot with the stick. Without the ball: set a screen, or box out when a shot is up. On defence: stay in front, hands up.'],[kb('RT')+' on defence','Near the ball: right up on him. '+TIGHT],[kb('LB'),'Call a mate over for a screen.'],[kb('RB'),'Send a mate to the ring.'],['Contact',CONTACT],[kb('MENU'),'Pause.']]
  :mobile?[['Left thumb','Move. Push to the edge to sprint.'],['PASS','Goes towards where you are moving. When it says LOB, your mate goes up and puts it down.'],['SHOOT','Hold, let go at the right moment. A quick tap is a fake. Sprinting at the ring: you dunk it; let go at the top for a green. In the air, flick DRIBBLE for tricks.'],['DRIBBLE','Flick on the button. '+handleHelp+' Draw a curve: spin. Hold it still to go low: '+LOW],['SCREEN','With the ball, tap: call a mate over. Hold: send a mate to the ring. Without it: hold to set one, or to box out when a shot is up.'],['On defence','JUMP to block or rebound, STEAL to reach, hold GUARD to stay in front with a hand up. Push the stick to the edge near the ball to get right up on him. '+TIGHT],['In the air',AIR],['Combos',COMBO],['Contact',CONTACT],['Without the ball','CALL asks for the pass.']]
  :[[kb('W A S D'),`Move. ${kb('Shift')} sprints.`],[kb('Space'),'Hold, let go at the right moment. A quick tap is a fake. Sprinting at the ring: you take off and dunk it, and the meter shows: let go at the top, green always goes down (not sprinting, or too tired, and it is a lay-up). No fouls: score and you keep the ball, win by 2. '+kb('V')+' jumps for a dunk from further out.'],['In the air',AIR],['Mouse or trackpad','Your dribble stick. Swipe it, or two fingers on a trackpad. '+handleHelp+' Draw a circle: spin. Swipe straight back the other way to chain the next move.'],[kb('Q'),'The same moves by the direction you are running.'],[kb('R','F','X','Z'),'Between the legs, spin, hesitation, step-back. Start the next as one ends to chain them.'],[kb('C'),'Low. '+LOW+' Without the ball: set a screen, or box out when a shot is up.'],[kb('G','T'),'Call a mate over for a screen; send one to the ring.'],[kb('E'),'Pass towards where you are moving. When it says LOB, your mate goes up and puts it down. Off the ball: call for it, and run at the ring for a lob.'],['On defence',`${kb('Space')} jumps, ${kb('E')} reaches for the ball, hold ${kb('C')} to stay low in front with a hand up.`],[kb('Shift')+' on defence','Near the ball: right up on him. '+TIGHT],['Combos',COMBO],['Contact',CONTACT],['Mouse buttons','Hold the left one to shoot, right one passes. Escape pauses and frees the pointer.'],['Gamepad','Plug one in and press a button: this page then lists its controls.']]).map(q=>row(...q)).join('')}</dl>`;
 function sheet(html,cls=''){dom.sheet.className='hp-sheet on '+cls;dom.sheet.innerHTML=`<div class="hp-card">${html}</div>`;ui.classList.add('menu');unlock();release();if(!mobile)queueMicrotask(()=>dom.sheet.querySelector('.hp-go')?.focus({preventScroll:true}));}
 function hideSheet(){dom.sheet.className='hp-sheet';dom.sheet.innerHTML='';ui.classList.remove('menu');document.activeElement?.blur?.();}
 const shotTab=()=>`<label>Release</label>${choice('form',Object.entries(FORMS).map(([i,f])=>[i,f.title,f.text]),store.form)}<label>Shot meter</label>${choice('meter',[['on','Shown','Let go while the flower is open.'],['off','Hidden','Watch the body. The window is a little wider.']],store.meter)}<label>Music</label>${choice('music',[['on','On'],['off','Off']],store.music||'on')}<label>Announcer</label>${choice('announcer',[['text','On'],['off','Off']],store.announcer==='off'?'off':'text')}<label>Replays</label>${choice('replay',[['on','On'],['off','Off']],store.replay||'on')}<p class="hp-note">A green release always goes in. A hand in your face, tired legs and drifting feet make the green smaller, and a block still stops it.</p>`;
 const climbCard=()=>{const i=store.ladder,c=CREWS[Math.min(i,CREWS.length-1)],done=i>=CREWS.length,d=dailyOf();
  return `<div class="hp-climb${c.boss?' boss':''}"><small>THE CLIMB · ${done?'ALL SIX BEATEN':`CREW ${i+1} OF ${CREWS.length}`}</small><b>${c.title}</b><span>${done?'You run this court. They want it back.':c.text}</span><i>${CREWS.map((q,k)=>`<em class="${k<i?'won':k===i?'now':''}"></em>`).join('')}</i><button type="button" class="hp-go" data-do="climb">${done?'Defend the court':c.boss?'Take the court':'Challenge them'}</button></div>
   <p class="hp-daily${dailyDone()?' done':''}"><b>${dailyDone()?'DONE TODAY':'TODAY'}</b> ${d[0]} <em>+150 rep</em></p>`;};
 const lockerTab=()=>{const row=(name,list,cur)=>`<div class="hp-choice hp-gear" data-set="${name}" role="group">${list.map(g=>`<button type="button" data-v="${g[0]}" aria-pressed="${g[0]===cur}" ${has(g)?'':'disabled'}><i style="background:${Array.isArray(g[2])?`rgb(${g[2].map(v=>Math.round(v*255)).join(' ')})`:'#'+(((g[2]>>16&255)*.8|0)<<16|((g[2]>>8&255)*.5|0)<<8|((g[2]&255)*.35|0)).toString(16).padStart(6,'0')}"></i><b>${g[1]}</b><span>${has(g)?'Yours':'Beat '+CREWS[g[3]].title}</span></button>`).join('')}</div>`;
  return `<label>Ball</label>${row('ball',BALLS,ballOf()[0])}<label>Green release trail</label>${row('trail',TRAILS,trailOf()[0])}<p class="hp-note">Win on the climb to unlock more. ${store.ladder} of ${CREWS.length} crews beaten.</p>`;};
 function lobby(tab='play'){mode='lobby';paused=false;
  sheet(`<header><div><small>PICKUP BASKETBALL</small><h2>The Orchard Court</h2></div><button type="button" class="hp-x" data-do="leave" aria-label="Leave the court">✕</button></header>
   <nav>${[['play','Play'],['shot','Your shot'],['locker','Locker'],['badges','Badges'],['help','Controls']].map(([i,t])=>`<button type="button" data-tab="${i}" aria-pressed="${tab===i}">${t}</button>`).join('')}</nav>
   ${tab==='play'?`${repBar()}${climbCard()}<label>Players</label>${choice('size',[[2,'2 v 2'],[3,'3 v 3']],store.size)}<label>Your game</label>${choice('style',Object.entries(STYLES).map(([i,s])=>[i,s.title,s.text]),store.style)}<label>Opponents</label>${choice('level',[['rookie','Rookie'],['regular','Regular'],['legend','Legend']],store.level)}
   <footer><button type="button" class="hp-go" data-do="start">Check ball</button><button type="button" class="hp-alt" data-do="practice">Practice</button>${window.btrSolo?'':'<button type="button" class="hp-alt" data-do="online">Play online</button>'}</footer><p class="hp-note">${store.games?`${store.wins} won of ${store.games}${store.streak>1?` · ${store.streak} in a row`:''}`:'Ones inside the arc, twos behind it. First to eleven, win by two. No fouls. Score and you keep the ball.'}${store.rec.pts?` · best game ${store.rec.pts} points`:''}</p>`:tab==='shot'?shotTab():tab==='locker'?lockerTab():tab==='badges'?repBar()+badgeList():keysTable()}`,'lobby');}
 function pauseSheet(){if(mode==='lobby'||mode==='over')return;if(mode==='practice')return practiceSheet();paused=!online;sheet(`<header><div><small>${online?'THE GAME GOES ON':'PAUSED'}</small><h2>${sess.state.score.join(' – ')}</h2></div></header><footer><button type="button" class="hp-go" data-do="resume">Back to the game</button><button type="button" class="hp-alt" data-do="leave">Leave the court</button></footer>${keysTable()}`,'pause');}
 let last=null,lastClimb=false;
 function finish(e){if(mode!=='play'&&mode!=='online')return;const m=me(),won=m?.team===e.team;overAt=clock;wonBy=e.team;mode='over';release();snd.whistle();window.btrSfx?.(won?'victory':'defeat',{gain:.5});crowd(won?'crowd-roar':'crowd-cheer',.5);cheer('big');
  for(const p of sess.players){const v=views.get(p.id)?.model?.motion,w=p.team===e.team;v?.play?.(w?(Math.random()<.5?'danceCool':'cheer'):'lookAround',{fade:.35,mask:'full',loop:w});}
  const st=m.stats,margin=Math.abs(e.score[0]-e.score[1]),lv={rookie:.7,regular:1,legend:1.5}[store.level]||1,before=rankOf(store.rep)[1];
  const lines=[[won?'Win':'Played it out',won?100:35],['Points',st.pts*8],['Assists',st.ast*14],['Stops',(st.stl+st.blk)*12],['Rebounds',st.reb*4],['Green releases',st.sweet*6]].map(([a,n])=>[a,Math.round(n*lv)]).filter(q=>q[1]>0);let climbed=null;if(won&&crewNow!==null&&crewNow===store.ladder&&mode==='over'){store.ladder++;climbed={beat:CREWS[crewNow].title,next:CREWS[store.ladder]?.title||null,gear:gearFor(crewNow),boss:!!CREWS[crewNow].boss};lines.push([CREWS[crewNow].boss?'The court is yours':'Crew beaten',150+crewNow*60]);}
  if(!dailyDone()&&dailyOf()[1](st,won)){store.daily={day:today(),done:true};lines.push(['Daily challenge',150]);toast('Daily challenge done <em>+150 rep</em>','badge');}
  const records=[];for(const [k,t] of RECS){if(st[k]>(store.rec[k]||0)){if(store.games>0&&st[k]>1)records.push(`${st[k]} ${t}`);store.rec[k]=st[k];}}if(won&&margin>(store.rec.margin||0)){if(store.wins>0)records.push(`won by ${margin}`);store.rec.margin=margin;}
  const gain=lines.reduce((a,q)=>a+q[1],0);
  store.games++;if(won){store.wins++;store.streak++;store.best=Math.max(store.best||0,store.streak);if(margin>=5){const was=mode;mode='play';bump('deepRoots');mode=was;}}else store.streak=0;store.rep+=gain;save();last={won,score:e.score,gain,lines,before,team:m.team,records,climbed,climbNext:climbed?.next||null};
  const show=()=>{if(mode!=='over'||!last)return;if(REP.on||REP.want)setTimeout(show,300);else results();};setTimeout(show,reduced?600:2600);}
 function results(){const r=rankOf(store.rep)[1],box=sess.players.map(p=>`<tr class="${p.id===meId?'me':''} t${p.team}"><th>${p.id===meId?'You':p.name}</th><td>${p.stats.pts}</td><td>${p.stats.fg}/${p.stats.fga}</td><td>${p.stats.reb}</td><td>${p.stats.ast}</td><td>${p.stats.stl}</td><td>${p.stats.blk}</td></tr>`),half=sess.players.filter(p=>p.team===0).length,rows=[...sess.players].map((p,i)=>[p.team,box[i]]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]).join('');
  const val=p=>p.stats.pts*2+p.stats.ast*1.5+p.stats.reb+(p.stats.stl+p.stats.blk)*1.5+p.stats.dunk-p.stats.tov,star=[...sess.players].sort((a,b)=>val(b)-val(a))[0],st=star.stats,line=[[st.pts,'points'],[st.ast,'assists'],[st.reb,'rebounds'],[st.stl,'steals'],[st.blk,'blocks'],[st.dunk,'dunks']].filter(q=>q[0]>0).sort((a,b)=>b[0]-a[0]).slice(0,3).map(q=>q[0]+' '+(q[0]===1?q[1].slice(0,-1):q[1])).join(' · ');
  sheet(`<header><div><small>${last.won?'YOUR COURT NOW':'THEY KEEP THE COURT'}</small><h2>${last.won?'You won':'You lost'} <b>${last.score[last.team]} – ${last.score[1-last.team]}</b></h2></div></header>
   ${last.climbed?`<div class="hp-climbed"><small>${last.climbed.boss?'YOU RUN THIS COURT':'THE CLIMB'}</small><b>${last.climbed.beat} beaten</b><span>${last.climbed.gear.length?'Unlocked: '+last.climbed.gear.join(', ')+'. ':''}${last.climbed.next?'Next: '+last.climbed.next+'.':'Nobody is left above you.'}</span></div>`:''}
   <div class="hp-star t${star.team}"><small>PLAYER OF THE GAME</small><b>${star.id===meId?'You':star.name}</b><span>${line}</span></div>${last.records?.length?`<p class="hp-up">${last.records.map(r=>`New best: <b>${r}</b>`).join(' · ')}</p>`:''}
   <div class="hp-table"><table><thead><tr><th></th><td>PTS</td><td>SHOTS</td><td>REB</td><td>AST</td><td>STL</td><td>BLK</td></tr></thead><tbody>${rows}</tbody></table></div>
   <div class="hp-gain"><b>+${last.gain} rep</b><span>${last.lines.map(([a,n])=>`${a} ${n}`).join(' · ')}</span></div>${r!==last.before?`<p class="hp-up">New rank: <b>${r}</b></p>`:''}${repBar()}
   ${unlocked.length?`<p class="hp-up">${unlocked.map(([i,t])=>`${BADGES[i].title} <b>${TIERS[t]}</b>`).join(' · ')}</p>`:''}
   <footer><button type="button" class="hp-go" data-do="${online?'again-online':last.climbNext?'climb':'start'}" data-again="1">${last.climbNext?'Next crew: '+last.climbNext:'Run it back'}</button><button type="button" class="hp-alt" data-do="lobby">Change the game</button><button type="button" class="hp-alt" data-do="leave">Leave</button></footer>`,'over');}
 ui.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;snd.start();
  if(b.classList.contains('hp-pause'))return pauseSheet();if(b.dataset.tab)return lobby(b.dataset.tab);
  const set=b.parentElement?.dataset.set;if(set){store[set]=set==='size'?+b.dataset.v:b.dataset.v;save();for(const q of b.parentElement.children)q.setAttribute('aria-pressed',String(q===b));window.btrSfx?.('ui-click',{gain:.3});return;}
  if(['start','resume','online','again-online','practice','drill'].includes(b.dataset.do)&&e.detail)lock();
  switch(b.dataset.do){case 'start':begin(b.dataset.again?lastClimb:false);break;case 'climb':begin(true);break;case 'resume':paused=false;hideSheet();break;case 'leave':quit();break;case 'lobby':drillEnd();stopOnline();idleGame();lobby();break;case 'online':case 'again-online':goOnline();break;case 'practice':beginPractice();break;case 'drill':if(mode==='practice'){paused=false;hideSheet();setDrill(+b.dataset.v);}else beginPractice(+b.dataset.v);break;case 'def':setDef(b.dataset.v);if(ui.classList.contains('menu'))practiceSheet();break;case 'skip':nextDrill(1);break;}});

 // ================================================================== practice
 // PRACTICE (a choice next to a game and online): a shoot-around where the ball always comes back, and a short set of
 // drills, one move each, that tell you the real buttons for what you hold (keyboard and mouse, a gamepad or the touch
 // buttons; the same bindings as onKey, padTick and the .tb buttons above). Drills done are kept in `store.drills`. The
 // rules are hoops-sim.js `practice`: no clock, no end, and `def` says who guards you.
 const DEFS=['none','soft','on'],DEF_NAMES={none:'Nobody',soft:'Hands up',on:'Light defence'};
 const K=kb,stick='the stick',dribble={keys:`Swipe the mouse or trackpad (or ${K('R')} ${K('X')} ${K('Z')}; ${K('Q')} picks one by the way you run)`,pad:`Flick ${K('RS')}`,touch:'Flick across <b>DRIBBLE</b>; a tap is a crossover'};
 const mineE=e=>e.id===meId&&meId!==null;
 const DRILLS=[
  {id:'green',title:'Find the green',need:3,def:'none',text:'Hold shoot and let go while the flower on the meter is open. Green always goes in. Three greens.',c:{keys:`Hold ${K('Space')} (or the left mouse button), let go`,pad:`Hold ${K('X')}, let go`,touch:'Hold <b>SHOOT</b>, let go'},hit:e=>e.e==='shot'&&mineE(e)&&e.tag==='sweet',log:true},
  {id:'fake',title:'Sell the fake',need:1,def:'soft',text:'A quick tap of shoot shows him the ball and keeps it: a pump fake. Your dribble is spent after it, so pivot, pass or shoot.',c:{keys:`Tap ${K('Space')}`,pad:`Tap ${K('X')}`,touch:'Tap <b>SHOOT</b>'},hit:e=>e.e==='pump'&&mineE(e)},
  {id:'pass',title:'Find your mate',need:2,def:'none',text:'Pass to your mate; he gives it straight back. The pass goes the way you are moving. Two passes.',c:{keys:`${K('E')} or the right mouse button`,pad:K('A'),touch:'<b>PASS</b>'},hit:e=>e.e==='pass'&&mineE(e)},
  {id:'handles',title:'Three handles',need:3,distinct:true,def:'none',text:'Get a dribble going, then three different moves. Towards the ring is a size-up, across your body a crossover, to the ball’s side a hesitation, away from the ring a step-back.',c:dribble,hit:e=>e.e==='move'&&mineE(e)&&HANDLES[e.k]&&e.k},
  {id:'spin',title:'Spin',need:1,def:'none',text:'Spin away from where you were going.',c:{keys:`${K('F')}, or draw a circle with the mouse`,pad:`${K('B')}, or roll ${K('RS')}`,touch:'<b>SPIN</b>, or draw a curve on <b>DRIBBLE</b>'},hit:e=>e.e==='move'&&mineE(e)&&(e.k==='spin'||e.k==='half')},
  {id:'chain',title:'Two in rhythm',need:1,def:'none',text:'Start the next move just as one ends: two in rhythm become a new one. A crossover and straight back is a double cross.',c:{keys:'Swipe, then swipe straight back the other way',pad:`Flick ${K('RS')} one way, then back`,touch:'Two flicks on <b>DRIBBLE</b>, one straight after the other'},hit:e=>e.e==='move'&&mineE(e)&&!!HANDLES[e.k]?.chain},
  {id:'ankles',title:'Wrong-foot him',need:1,def:'soft',text:'Now he guards you. Get his weight going one way, then go the other. Close to him is where ankles go, and a move out of a chain sells best.',c:dribble,hit:e=>e.e==='break'&&e.by===meId},
  {id:'screen',title:'Use the screen',need:1,def:'soft',text:'Call your mate over. Wait for him to stand still, then run close past him: your man runs into him.',c:{keys:K('G'),pad:K('LB'),touch:'Tap <b>SCREEN</b>'},hit:e=>e.e==='screen'&&e.id!==meId&&sess.byId(e.id)?.team===me()?.team},
  {id:'lob',title:'Up top',need:1,def:'none',text:'Send your mate to the ring. When the pass button says LOB, pass: he goes up and puts it down.',c:{keys:`${K('T')}, then ${K('E')} on LOB`,pad:`${K('RB')}, then ${K('A')} on LOB`,touch:'Hold <b>SCREEN</b>, then <b>PASS</b> when it says LOB'},hit:e=>e.e==='pass'&&mineE(e)&&e.k==='lob'},
  {id:'post',title:'Back him down',need:1,def:'soft',text:'Near the ring with him on you, slow down and go low: you back him down. Then shoot it: a hook.',c:{keys:`Hold ${K('C')}, then ${K('Space')}`,pad:`Hold ${K('LT')}, then ${K('X')}`,touch:'Hold <b>DRIBBLE</b> still, then <b>SHOOT</b>'},hit:e=>e.e==='shot'&&mineE(e)&&e.kind==='hook'},
  {id:'dunk',title:'Take off',need:1,def:'none',text:'Sprint at the ring and hold shoot: you take off. Let go at the top for a green.',c:{keys:`${K('Shift')} + ${K('Space')}; ${K('V')} takes off from further out`,pad:`${K('RT')} + ${K('X')}; ${K('Y')} from further out`,touch:`Push ${stick} to the edge, hold <b>SHOOT</b>`},hit:e=>e.e==='shot'&&mineE(e)&&e.kind==='dunk',log:true},
  {id:'trick',title:'Hang time',need:1,def:'none',text:'On the way up for a dunk, flick the dribble: every trick keeps you up a little longer, up to three.',c:{keys:`Swipe the mouse in the air (or ${K('R')} ${K('F')} ${K('X')} ${K('Z')})`,pad:`Flick ${K('RS')} in the air`,touch:'Flick <b>DRIBBLE</b> in the air'},hit:e=>e.e==='trick'&&mineE(e)}];
 const PR={drill:-1,n:0,seen:new Set(),done:false,next:0,stats:{fga:0,fg:0,sweet:0,run:0,best:0},log:[],shown:''};
 const practiceDef=()=>sess?.state?.practice||store.pdef,how=()=>padSeen?'pad':mobile?'touch':'keys',doneCount=()=>DRILLS.filter(d=>store.drills[d.id]).length;
 const firstUndone=()=>DRILLS.findIndex(d=>!store.drills[d.id]);
 function setDef(d){if(!DEFS.includes(d)||mode!=='practice')return;if(PR.drill<0){store.pdef=d;save();}sess.practice?.(d);PR.shown='';small('GUARDED BY: '+DEF_NAMES[d].toUpperCase());}
 function setDrill(i){if(mode!=='practice')return;i=Number.isInteger(i)&&i>=0&&i<DRILLS.length?i:-1;Object.assign(PR,{drill:i,n:0,seen:new Set(),done:false,next:0,shown:''});const d=DRILLS[i];sess.practice?.(d?d.def:store.pdef);
  if(d)say(d.title.toUpperCase(),`Drill ${i+1} of ${DRILLS.length}`);else say('SHOOT-AROUND','The ball comes back after every shot');}
 function nextDrill(k=1){if(mode!=='practice')return;const n=DRILLS.length+1;setDrill((PR.drill+1+k+n)%n-1);}
 function drillEnd(){PR.drill=-1;PR.shown='';dom.drill.hidden=true;ui.classList.remove('practice');}
 async function beginPractice(i){drillEnd();stopOnline();hideSheet();unlocked=[];last=null;shownScore=shownClock=shownRole='';paused=false;dom.sheet.className='hp-sheet wait';const job=practiceGame();cam.cut=true;await job;dom.sheet.className='hp-sheet';
  ui.classList.add('practice');dom.drill.hidden=false;PR.stats={fga:0,fg:0,sweet:0,run:0,best:0};PR.log=[];setDrill(i===undefined?firstUndone():i);host.requestDraw();}
 function practiceKey(code){const n={Digit1:0,Digit2:1,Digit3:2}[code];if(n!==undefined)setDef(DEFS[n]);else if(code==='KeyN')nextDrill(1);}
 function practiceSaw(e){
  if(e.e==='shot'&&mineE(e)){PR.stats.fga++;if(e.tag==='sweet')PR.stats.sweet++;PR.log.unshift({tag:e.tag,err:e.err,win:e.win});if(PR.log.length>8)PR.log.length=8;PR.shown='';}
  else if(e.e==='score'&&mineE(e)){PR.stats.fg++;PR.stats.run++;PR.stats.best=Math.max(PR.stats.best,PR.stats.run);PR.shown='';}
  else if(e.e==='miss'&&e.by===meId||e.e==='block'&&e.from===meId){PR.stats.run=0;PR.shown='';}
  const d=DRILLS[PR.drill];if(!d||PR.done)return;const k=d.hit(e);if(!k)return;
  if(d.distinct){if(PR.seen.has(k))return;PR.seen.add(k);PR.n=PR.seen.size;}else PR.n++;PR.shown='';if(PR.n<d.need){buzz(0,.3,40);return;}
  PR.done=true;PR.next=clock+2.2;store.drills[d.id]=true;save();say('DRILL DONE',d.title);toast(`${d.title} <em>DONE</em>`);window.btrSfx?.('level-up',{gain:.45});snd.sweet();buzz(.3,.7,140);}
 // The card: what to do and with which buttons, how far along, and in a shoot-around (or a drill about the release)
 // where your last releases fell against the window.
 const ms_=s=>Math.round(Math.abs(s)*1000);
 function relLog(){const L=PR.log[0];if(!L)return `<div class="hp-rel"><div class="hp-scale wide"><i style="left:40%;width:20%"></i></div><span>Your releases show here: the green band is the window.</span></div>`;
  const w=Math.min(.5,L.win/.2);return `<div class="hp-rel"><div class="hp-scale wide"><i style="left:${50-w*50}%;width:${w*100}%"></i>${PR.log.map((q,j)=>`<em class="${j?'old':q.tag==='sweet'?'sweet':''}" style="left:${clamp(50+q.err/.2*50,2,98)}%;opacity:${j?Math.max(.18,.6-j*.07):1}"></em>`).reverse().join('')}</div>
   <span><b class="${L.tag==='sweet'?'sweet':L.tag.startsWith('bit')?'good':'bad'}">${WORDS[L.tag]||''}</b> ${L.tag==='sweet'?'inside the window':`${ms_(L.err)} ms ${L.err<0?'early':'late'}`} · window ±${ms_(L.win)} ms</span></div>`;}
 function drillCard(){
  if(PR.done&&clock>PR.next){const n=DRILLS.findIndex((d,j)=>j>PR.drill&&!store.drills[d.id]),m=n>=0?n:firstUndone();setDrill(m);if(m<0)toast('Every drill done. Shoot around, or pick one again from the menu');}
  const d=DRILLS[PR.drill],h=how(),df=practiceDef(),st=PR.stats,key=[PR.drill,PR.n,PR.done,h,df,st.fga,st.fg,st.run,doneCount()].join();if(key===PR.shown)return;PR.shown=key;
  const nextDef=DEFS[(DEFS.indexOf(df)+1)%3],hint=h==='keys'?`${K('1')} ${K('2')} ${K('3')} who guards you · ${K('N')} next drill · ${K('Esc')} menu`:h==='pad'?`D-pad ↑ ↓ who guards you · → next drill · ${K('MENU')} menu`:'';
  const pips=d?`<i class="hp-pips" aria-label="${PR.n} of ${d.need}">${Array.from({length:d.need},(_,j)=>`<i class="${j<PR.n?'on':''}"></i>`).join('')}</i>`:'';
  dom.drill.className='hp-drill'+(PR.done?' done':'');
  dom.drill.innerHTML=`<small>${d?`DRILL ${PR.drill+1} OF ${DRILLS.length}`:'SHOOT-AROUND'}<em>${doneCount()} of ${DRILLS.length} drills done</em></small>
   <b>${d?d.title:`${st.fg} of ${st.fga} made`}${pips}</b>
   ${d?`<p>${d.text}</p><div class="hp-dk">${d.c[h]}</div>`:`<p>Greens ${st.sweet} · in a row ${st.run} · best ${st.best}</p><div class="hp-dk">${DRILLS[0].c[h]}</div>`}
   ${!d||d.log?relLog():''}
   <nav><button type="button" data-do="def" data-v="${nextDef}"><span>Guarded by</span> ${DEF_NAMES[df]}</button><button type="button" data-do="skip">${d?'Next drill':'Drills'} ›</button></nav>${hint?`<footer>${hint}</footer>`:''}`;}
 function practiceSheet(){paused=true;const df=practiceDef();
  sheet(`<header><div><small>PRACTICE · ${doneCount()} OF ${DRILLS.length} DRILLS DONE</small><h2>The Orchard Court</h2></div><button type="button" class="hp-x" data-do="leave" aria-label="Leave the court">✕</button></header>
   <label>Drills</label><div class="hp-drills">${[-1,...DRILLS.keys()].map(i=>{const d=DRILLS[i],ok=d&&store.drills[d.id];return `<button type="button" data-do="drill" data-v="${i}" aria-pressed="${PR.drill===i}"><i class="${ok?'ok':''}">${d?ok?'✓':i+1:'∞'}</i><b>${d?d.title:'Shoot-around'}</b></button>`;}).join('')}</div>
   <label>Who guards you</label><div class="hp-choice" role="group">${DEFS.map(k=>`<button type="button" data-do="def" data-v="${k}" aria-pressed="${df===k}"><b>${DEF_NAMES[k]}</b><span>${{none:'Nobody on you. Shoot, dribble, pass.',soft:'In front, hands up. Never reaches or jumps.',on:'A rookie who plays it for real.'}[k]}</span></button>`).join('')}</div>
   <footer><button type="button" class="hp-go" data-do="resume">Back to practice</button><button type="button" class="hp-alt" data-do="start">Play a game</button><button type="button" class="hp-alt" data-do="leave">Leave</button></footer>
   <p class="hp-note">No clock and no score here, and the ball always comes back to you. Badges and rep come from games.</p>`,'pause practice');}
 const practiceInfo=()=>({drill:PR.drill,id:DRILLS[PR.drill]?.id||'shoot-around',n:PR.n,need:DRILLS[PR.drill]?.need||0,done:PR.done,def:practiceDef(),stats:{...PR.stats},log:PR.log.slice(),drills:{...store.drills},how:how()});

 // ================================================================== buttons
 const held={mx:0,mz:0,turbo:false,shoot:false,guard:false},keys=new Set();let stickId=null,stickAt=[0,0];
 function release(){keys.clear();Object.assign(held,{mx:0,mz:0,sx:0,sy:0,turbo:false,shoot:false,guard:false});Object.assign(padHeld,{turbo:false,shoot:false,guard:false,on:false});flick=rs=null;stickId=null;dom.knob.style.transform='';dom.stick.classList.remove('on');ui.querySelectorAll('.tb.on').forEach(b=>b.classList.remove('on'));}
 const playing=()=>mode!=='idle',inGame=()=>mode==='play'||mode==='online'||mode==='practice',active=()=>inGame()&&!paused&&!ui.classList.contains('menu');
 const role=()=>{const p=me();if(!p)return 'off';return sess.ball.owner===meId?'ball':p.team===sess.state.offense&&sess.ball.mode!=='loose'?'off':'def';};
 const press=k=>{if(active()&&meId){sess.press(meId,k);}};
 // A dribble by direction on the screen: up is towards the ring, and left or right is read against the hand the ball is in.
 function handle(x,y){const m=me();if(!m||role()!=='ball')return null;const k=hyp(x,y)<.3?'cross':S.flick(y,x*(m.hand>0?1:-1));press(k);return k;}
 const MOVE={KeyW:[0,1],ArrowUp:[0,1],KeyS:[0,-1],ArrowDown:[0,-1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
 function onKey(e){if(!playing())return;const down=e.type==='keydown';if(/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||'')||document.querySelector('dialog[open]'))return;if(e.ctrlKey||e.metaKey||e.altKey)return;if(/^F\d+$/.test(e.code))return;
  const menu=ui.classList.contains('menu');if(menu){if(e.code==='Escape'&&performance.now()-rat.freed<350){e.preventDefault();e.stopImmediatePropagation();return;}if(e.code==='Escape'&&down){e.preventDefault();e.stopImmediatePropagation();if(inGame()){paused=false;hideSheet();}else quit();return;}if(['Tab','Enter','Space'].includes(e.code)){e.stopImmediatePropagation();return;}e.stopImmediatePropagation();return;}
  e.preventDefault();e.stopImmediatePropagation();snd.start();if(REP.on){if(down&&!e.repeat&&REP.on.t>.4)endReplay();return;}
  if(down){if(e.repeat)return;if(padSeen){padSeen=false;shownRole='';}keys.add(e.code);switch(e.code){case 'Escape':case 'KeyP':pauseSheet();return;case 'KeyE':press(role()==='def'?'steal':'pass');break;case 'KeyQ':handle(held.sx||0,held.sy||0);break;case 'KeyR':press('legs');break;case 'KeyF':press('spin');break;case 'KeyX':press('hesi');break;case 'KeyZ':press('step');break;case 'KeyG':press('screen');break;case 'KeyT':press('cut');break;case 'KeyV':press('jump');break;}if(mode==='practice')practiceKey(e.code);}else keys.delete(e.code);
  axes();}
 function axes(){if(stickId!==null||padHeld.on&&!keys.size)return;let x=0,y=0;for(const k of keys){const m=MOVE[k];if(m){x+=m[0];y+=m[1];}}const l=hyp(x,y)||1;held.sx=x/l;held.sy=y/l;held.turbo=keys.has('ShiftLeft')||keys.has('ShiftRight');held.shoot=keys.has('Space')||keys.has('Mouse0');held.guard=keys.has('KeyC');}
 for(const t of ['keydown','keyup'])window.addEventListener(t,onKey,true);
 window.addEventListener('blur',()=>{if(playing())release();});
 ui.addEventListener('contextmenu',e=>e.preventDefault());
 ui.addEventListener('pointerdown',e=>{if(REP.on){if(REP.on.t>.4&&!e.target.closest?.('.hp-pause'))endReplay();return;}if(!active())return;snd.start();
  const b=e.target.closest?.('.tb');if(b){e.preventDefault();grab(b,e.pointerId);b.classList.add('on');b.pid=e.pointerId;const t=b.dataset.t,r=role();
   if(t==='shoot')held.shoot=true;else if(t==='pass')press(r==='def'?'steal':'pass');else if(t==='cross'){if(r==='ball')flick={id:e.pointerId,x:e.clientX,y:e.clientY,path:[[e.clientX,e.clientY]],low:setTimeout(()=>{if(flick&&hyp(flick.path.at(-1)[0]-flick.x,flick.path.at(-1)[1]-flick.y)<16){flick=null;held.guard=true;}},210)};else held.guard=true;}else if(t==='screen'&&r==='ball'){clearTimeout(b.hold);b.sent=false;b.hold=setTimeout(()=>{b.sent=true;press('cut');},240);}else if(r==='ball')press(t);return;}
  if(e.target.closest?.('button'))return;
  if(e.pointerType==='mouse'){lock();if(e.button===0)keys.add('Mouse0');else if(e.button===2)press(role()==='def'?'steal':'pass');axes();e.preventDefault();return;}
  if(stickId===null&&e.clientX<innerWidth*.55){stickId=e.pointerId;stickAt=[e.clientX,e.clientY];dom.stick.style.left=e.clientX+'px';dom.stick.style.top=e.clientY+'px';dom.stick.classList.add('on');grab(ui,e.pointerId);held.sx=held.sy=0;e.preventDefault();}});
 // ---- the mouse or the trackpad as the dribble stick
 // A swipe is a flick of the stick, a circle is a spin, and swiping straight back the other way starts the next move, so
 // left-right-left is three crossovers. Two fingers on a trackpad do the same. The pointer is held while you play, so it
 // never runs into the edge of the screen; Escape lets it go and pauses.
 const PULL=30,rat={x:0,y:0,len:0,bend:0,a:null,t:0,last:-1e9,done:false,ux:0,uy:0,back:0,mag:0,kx:0,ky:0,timer:0,freed:-1e9};
 const locked=()=>document.pointerLockElement===ui;
 const lock=()=>{if(mobile||padSeen||locked())return;try{ui.requestPointerLock?.()?.catch?.(()=>{});}catch{}},unlock=()=>{if(locked())document.exitPointerLock?.();};
 document.addEventListener('pointerlockchange',()=>{ui.classList.toggle('held',locked());if(!locked()&&active()){rat.freed=performance.now();pauseSheet();}});
 function strokeNew(now,x=0,y=0){Object.assign(rat,{x,y,len:hyp(x,y),bend:0,a:null,t:now,done:false,back:0,wide:0,spun:false});}
 function strokeDo(k,spin){clearTimeout(rat.timer);const l=hyp(rat.x,rat.y)||1;rat.ux=rat.x/l;rat.uy=rat.y/l;rat.done=true;rat.back=rat.wide=0;let m;if(spin){rat.spun=true;rat.wide=99;/* the rest of the circle says nothing more */press('spin');m='spin';}else m=handle(rat.ux,-rat.uy);
  if(m){if(['dunk','oop'].includes(me()?.act?.k))return;const lab=dom.rat.lastElementChild;lab.textContent=HANDLES[m].title;pulse(dom.rat);}}
 function ratMove(dx,dy,wheel=false){
  const up=['dunk','oop'].includes(me()?.act?.k);if(!active()||role()!=='ball'||held.shoot&&!up){strokeNew(0);rat.last=-1e9;return;}const now=performance.now(),l=hyp(dx,dy);if(!l)return;
  rat.kx=clamp(rat.kx+dx/PULL*.6,-1.6,1.6);rat.ky=clamp(rat.ky+dy/PULL*.6,-1.6,1.6);
  // A pause ends a stroke. On a trackpad two fingers glide on after they lift: only a fresh push counts as a new one.
  if(now-rat.last>90||wheel&&rat.done&&l>rat.mag*2.4+8)strokeNew(now);rat.last=now;rat.mag=lerp(rat.mag,l,.4);
  if(l>1.5){const a=Math.atan2(dy,dx);if(rat.a!==null)rat.bend+=clamp(wrap(a-rat.a),-1.2,1.2);rat.a=a;}
  if(rat.done){const along=(dx*rat.ux+dy*rat.uy)/l;if(Math.abs(along)<.64)rat.wide+=l;
   // Coming back: a sharp turn is the next swipe, a wide one is the rest of a circle.
   if(rat.wide>20){if(!rat.spun&&Math.abs(rat.bend)>2.4)strokeDo(null,true);return;}
   rat.back=along<0?rat.back-along*l:Math.max(0,rat.back-along*l);if(rat.back>14){const x=-rat.ux*rat.back,y=-rat.uy*rat.back;strokeNew(now,x,y);rat.a=Math.atan2(dy,dx);}return;}
  rat.x+=dx;rat.y+=dy;rat.len+=l;
  const far=hyp(rat.x,rat.y),age=now-rat.t;if(rat.len>PULL*2&&Math.abs(rat.bend)>2.1)return strokeDo(null,true);
  // Straight: at once. Already curving: wait a moment, it may be a circle.
  if(far>PULL&&(Math.abs(rat.bend)<.34?age>28||far>PULL*2.2:far>PULL*2.8&&Math.abs(rat.bend)<.9||age>(Math.abs(rat.bend)>.9?320:190)))return strokeDo();
  clearTimeout(rat.timer);rat.timer=setTimeout(()=>{if(!rat.done&&active()&&role()==='ball'&&hyp(rat.x,rat.y)>PULL*.5)strokeDo();},55);}
 ui.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!ui.classList.contains('menu'))ratMove(e.movementX||0,e.movementY||0);});
 ui.addEventListener('wheel',e=>{if(!active())return;e.preventDefault();if(e.ctrlKey)return;const k=e.deltaMode===1?18:1;ratMove(clamp(-e.deltaX*k,-60,60),clamp(-e.deltaY*k,-60,60),true);},{passive:false});
 // Flicks on the dribble button: a tap crosses over, a straight stroke picks the move, a curve spins.
 let flick=null;
 function flickMove(e){if(!flick||e.pointerId!==flick.id)return;flick.path.push([e.clientX,e.clientY]);}
 function flickEnd(e){if(!flick||e.pointerId!==flick.id)return;const P=flick.path,x=e.clientX-flick.x,y=e.clientY-flick.y;clearTimeout(flick.low);flick=null;let bend=0,len=0,was=null;for(let i=1;i<P.length;i++){const dx=P[i][0]-P[i-1][0],dy=P[i][1]-P[i-1][1],l=hyp(dx,dy);if(l<4){P[i]=P[i-1];continue;}len+=l;const a=Math.atan2(dy,dx);if(was!==null)bend+=wrap(a-was);was=a;}
  if(len>60&&Math.abs(bend)>1.9)press('spin');else if(hyp(x,y)<18)handle(0,0);else handle(x/hyp(x,y),-y/hyp(x,y));}
 ui.addEventListener('pointermove',e=>{flickMove(e);if(e.pointerId!==stickId)return;const R=52;let x=(e.clientX-stickAt[0])/R,y=(e.clientY-stickAt[1])/R,l=hyp(x,y);if(l>1.5){stickAt[0]+=(x-x/l*1.5)*R;stickAt[1]+=(y-y/l*1.5)*R;dom.stick.style.left=stickAt[0]+'px';dom.stick.style.top=stickAt[1]+'px';x=x/l*1.5;y=y/l*1.5;l=1.5;}const k=l>1?1/l:1;held.sx=l<.16?0:x*k;held.sy=l<.16?0:-y*k;held.turbo=l>1.08;dom.stick.classList.toggle('run',held.turbo);dom.knob.style.transform=`translate(${x*k*R*.8}px,${y*k*R*.8}px)`;});
 const up=e=>{flickEnd(e);if(e.pointerId===stickId){stickId=null;held.sx=held.sy=0;held.turbo=false;dom.stick.classList.remove('on','run');dom.knob.style.transform='';}for(const b of ui.querySelectorAll('.tb.on'))if(b.pid===e.pointerId){b.classList.remove('on');if(b.dataset.t==='shoot')held.shoot=false;if(b.dataset.t==='cross')held.guard=false;if(b.dataset.t==='screen'&&b.hold){clearTimeout(b.hold);b.hold=0;if(!b.sent&&e.type==='pointerup'&&role()==='ball')press('screen');}}if(e.pointerType==='mouse'&&e.button===0&&keys.delete('Mouse0'))axes();};
 for(const t of ['pointerup','pointercancel'])window.addEventListener(t,up,true);
 function grab(n,id){try{n.setPointerCapture(id);}catch{}}
 let shownRole='';
 let lobTo=null,lobBy=null;
 function labels(){const r=role();{const q=r==='ball'&&active()?sess.lobFor?.(meId)||null:null;if(q!==lobTo||shownRole!==r){lobTo=q;const b=ui.querySelector('.tb.pass');b.classList.toggle('lob',!!q);if(r==='ball')b.firstChild.textContent=q?'LOB':'PASS';const k=dom.keys.children[1];if(k&&shownRole===r){k.classList.toggle('lob',!!q);k.lastChild.textContent=q?'LOB':r==='ball'?'pass':k.lastChild.textContent;}if(q)buzz(0,.3,40);}}if(r===shownRole)return;shownRole=r;const b=ui.querySelectorAll('.tb'),set=(i,t,on=true,xb)=>{b[i].firstChild.textContent=t;if(xb)b[i].dataset.xb=xb;b[i].classList.toggle('off',!on);};ui.dataset.role=r;ui.classList.toggle('pad',padSeen);
  if(r==='ball'){set(0,'SHOOT',true,'X');set(1,'PASS',true,'A');set(2,'DRIBBLE',true,'RS');set(3,'SPIN');set(4,'SCREEN');}else if(r==='off'){set(0,'JUMP',true,'Y');set(1,'CALL',true,'A');set(2,'SCREEN',true,'LT');set(3,'',false);set(4,'',false);}else{set(0,'JUMP',true,'Y');set(1,'STEAL',true,'X');set(2,'GUARD',true,'LT');set(3,'',false);set(4,'',false);}
  if(!mobile)dom.keys.innerHTML=(padSeen?r==='ball'?[['X','shoot'],['A','pass'],['RS','dribble'],['RB','send a cutter'],['LB','screen'],['LT','low'],['RT','sprint']]:r==='off'?[['A','call for it'],['LT','screen / box out'],['Y','jump'],['RT','sprint']]:[['RT','hug your man'],['Y','jump to block'],['X','steal'],['LT','guard / box out']]:r==='ball'?[['Space','shoot'],['E','pass'],['Mouse','swipe to dribble'],['T','send a cutter'],['G','screen'],['C','low'],['Shift','sprint']]:r==='off'?[['E','call for it'],['C','screen / box out'],['Space','jump'],['Shift','sprint']]:[['Shift','hug your man'],['Space','jump to block'],['E','steal'],['C','guard / box out']]).map(([k,t])=>`<span><kbd>${k}</kbd>${t}</span>`).join('');}

 // ------------------------------------------------------------------ gamepad
 // Left stick moves, right stick handles the ball, the triggers and face buttons do the rest. Polled once a frame, and
 // only while a game or its menu is open.
 let padSeen=false,padWas=[],rs=null,padMove=false;
 const buzz=(strong,weak,ms)=>{const g=padSeen&&pad();try{if(g)g.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:strong,weakMagnitude:weak})?.catch?.(()=>{});else if(mobile&&strong>.4)navigator.vibrate?.(Math.min(40,ms));}catch{}};
 const pad=()=>{try{for(const g of navigator.getGamepads?.()||[])if(g&&g.connected&&g.axes.length>=2)return g;}catch{}return null;};
 function padTick(){
  const g=pad();if(!g)return;const B=g.buttons.map(b=>b.pressed||b.value>.45),hit=i=>B[i]&&!padWas[i],let_=i=>!B[i]&&padWas[i];const ax=i=>g.axes[i]||0,lx=ax(0),ly=-ax(1),rx=ax(2),ry=-ax(3);
  if(!padSeen){if(!B.some(Boolean)&&hyp(lx,ly)<.5&&hyp(rx,ry)<.5)return;padSeen=true;shownRole='';snd.start();}
  if(ui.classList.contains('menu')){const list=[...dom.sheet.querySelectorAll('button')],cur=list.indexOf(document.activeElement),go=n=>{const b=list[(cur+n+list.length)%list.length];b?.focus();b?.scrollIntoView?.({block:'nearest'});},ny=ly>.6?-1:ly<-.6?1:lx>.6?1:lx<-.6?-1:0;if(hit(12)||hit(14))go(-1);else if(hit(13)||hit(15))go(1);else if(ny&&!padMove)go(ny);padMove=!!ny;
   if(hit(0)){(cur>=0?list[cur]:dom.sheet.querySelector('.hp-go'))?.click();}else if(hit(1)||hit(9)&&inGame()){if(inGame()){paused=false;hideSheet();}else if(hit(1))quit();}padWas=B;rs=null;return;}
  if(!active()){padWas=B;return;}
  if(hit(9)){pauseSheet();padWas=B;return;}
  if(mode==='practice'){if(hit(12)||hit(13))setDef(DEFS[(DEFS.indexOf(practiceDef())+(hit(12)?2:1))%3]);if(hit(15))nextDrill(1);if(hit(14))nextDrill(-1);}
  const l=hyp(lx,ly),r=role();if(l>.16||padMove){padMove=l>.16;const k=l>1?1/l:1;held.sx=l>.16?lx*k:0;held.sy=l>.16?ly*k:0;}
  padHeld.turbo=B[7];padHeld.guard=B[6];padHeld.shoot=B[2]&&r!=='def'||B[3]&&r!=='ball';padHeld.on=padMove;
  if(hit(3)&&r==='ball')press('jump');if(hit(0))press(r==='def'?'steal':'pass');if(hit(2)&&r==='def')press('steal');if(hit(1)&&r==='ball')press('spin');if(hit(4)&&r==='ball')press('screen');if(hit(5)&&r==='ball')press('cut');
  // The right stick: a flick is read a few frames after it leaves the middle, so a roll can become a spin instead.
  const m=hyp(rx,ry),now=performance.now();if(m<.35)rs=null;else if(m>.6){const a=Math.atan2(ry,rx);if(!rs)rs={t:now,a,turn:0,done:false};else{rs.turn+=wrap(a-rs.a);rs.a=a;}
   if(!rs.done){if(Math.abs(rs.turn)>1.75){rs.done=true;if(r==='ball')press('spin');}else if(now-rs.t>(Math.abs(rs.turn)>.5?190:60)){rs.done=true;handle(rx/m,ry/m);}}}
  padWas=B;}
 const padHeld={turbo:false,shoot:false,guard:false,on:false};

 // ================================================================== camera
 const cam={p:new T.Vector3(),look:new T.Vector3(),dx:0,dz:1,fov:55,cut:true,pull:0},tmp=new T.Vector3(),tmp2=new T.Vector3();
 function view(dt){
  const wide=camera.aspect<1?clamp(1.35-camera.aspect*.35,1,1.3):1;let px,py,pz,lx,ly,lz,fov=camera.aspect<1?64:54,rate=7;
  const m=me();
  if(REP.on){const R=REP.on,q=sess.byId(R.who)||sess.players[0],u=clamp(R.i/(R.frames.length-1),0,1),b=sess.ball;
   if(R.cam==='rim'){const sd=R.side;px=HOOP.x+sd*lerp(5.6,3.9,u);py=lerp(.95,1.55,u);pz=HOOP.z-lerp(3.6,2.3,u);lx=lerp(q.x,HOOP.x,.55);ly=1.5+q.y*.7+.5*u;lz=lerp(q.z,HOOP.z,.55);fov=lerp(46,36,u);}
   else{const sd=R.side;px=lerp(R.from.x,HOOP.x,.35)+sd*5.2;py=1.7+u*.8;pz=lerp(R.from.z,HOOP.z,.5)-2.2;lx=lerp(q.x,b.x,smooth(.3,.7,u));ly=lerp(1.5,Math.max(1.6,b.y),smooth(.3,.7,u));lz=lerp(q.z,b.z,smooth(.3,.7,u));fov=42;}
   for(const o of sess.players){const ox=px-o.x,oz=pz-o.z,d=hyp(ox,oz);if(d<1.5&&d>.01){px+=ox/d*(1.5-d);pz+=oz/d*(1.5-d);}}/* never inside somebody */
   px=clamp(px,-9.2,8.6);rate=4;}
  else if(mode==='lobby'||!m){const a=clock*(reduced?0:.05)+.6;px=-5.9+Math.sin(a)*1.2;py=2.5;pz=-12.6;lx=mobile&&camera.aspect<1?.4:1.9;ly=1.35;lz=-3.2;rate=2.5;}
  else if(mode==='over'){const w=sess.players.filter(p=>p.team===wonBy),/* from the event: online it arrives a tick before the state names a winner */cx=w.reduce((a,p)=>a+p.x,0)/w.length,cz=w.reduce((a,p)=>a+p.z,0)/w.length,a=(clock-overAt)*.25+2.6;px=cx+Math.sin(a)*4.6;pz=clamp(cz+Math.cos(a)*4.6,-15,.4);py=1.9;lx=cx;ly=1.25;lz=cz;rate=2.6;}
  else{
   const mx=ms.x,mz=ms.z,bx=ballV.x-C.x,bz=ballV.z-C.z,own=sess.ball.owner===meId,apart=own?0:hyp(bx-mx,bz-mz),kb=own?0:(camera.aspect<1?.16:.3)+clamp((apart-3)*.045,0,.2);let fx=lerp(mx,bx,kb),fz=lerp(mz,bz,kb);const hx=HOOP.x-fx,hz=Math.max(1.6,HOOP.z+1.4-fz),hl=hyp(hx,hz),k=.62;let dx=hx/hl*k,dz=hz/hl*k+(1-k);const dl=hyp(dx,dz);dx/=dl;dz/=dl;const kd=damp(own?3.2:2.4,dt);if(cam.cut){cam.dx=dx;cam.dz=dz;}cam.dx+=(dx-cam.dx)*kd;cam.dz+=(dz-cam.dz)*kd;
   const far=(own?5.4:m.team===sess.state.offense?6.4:7.1)*wide+clamp((apart-4)*.5,0,3)+cam.pull,r=hyp(mx-HOOP.x,mz-HOOP.z),near=1-smooth(1,5,r);px=fx-cam.dx*(far+near*.9);pz=fz-cam.dz*(far+near*.9);py=2.55+near*.75+(own?0:.45)+(mobile?.25:0)+m.y*.35+cam.pull*.3+clamp((apart-4)*.12,0,.8);lx=fx+cam.dx*2.6;lz=fz+cam.dz*2.6;ly=1.3+near*.55+(sess.ball.mode==='shot'?.5:0);px=clamp(px,-9.2,8.6);if(own&&m.in?.turbo)fov+=2.5;
   if(m.act?.k==='dunk'||m.act?.k==='oop')fov-=3;fov-=5*slowT;}
  if(camera.aspect<1&&mode!=='lobby'){ly-=1.05;py+=.35;}// upright phones: lift the play clear of the buttons
  px+=C.x;pz+=C.z;lx+=C.x;lz+=C.z;if(!Number.isFinite(px+py+pz+lx+ly+lz))return;// never let a bad number into the camera: it would stay
  if(cam.cut){cam.p.set(px,py,pz);cam.look.set(lx,ly,lz);cam.fov=fov;cam.cut=false;host.cut?.();}
  if(cam.free){const q=cam.free;camera.position.set(C.x+q[0],q[1],C.z+q[2]);camera.up.set(0,1,0);camera.lookAt(C.x+q[3],q[4],C.z+q[5]);camera.fov=q[6]||40;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return;}// looking closely, from the console
  const k=damp(rate,dt);cam.p.lerp(tmp.set(px,py,pz),k);cam.look.lerp(tmp.set(lx,ly,lz),damp(rate*1.15,dt));cam.fov+=(fov-cam.fov)*damp(5,dt);
  // Whatever else is going on, you stay in the picture: an upright phone sees barely thirty degrees across.
  if(m&&inGame()){const half=Math.atan(Math.tan(cam.fov*Math.PI/360)*camera.aspect)*.62,ax=cam.look.x-cam.p.x,az=cam.look.z-cam.p.z,now=Math.atan2(ax,az),off=wrap(Math.atan2(C.x+ms.x-cam.p.x,C.z+ms.z-cam.p.z)-now),more=off-clamp(off,-half,half);if(more){const a=now+more,l=hyp(ax,az);cam.look.x=cam.p.x+Math.sin(a)*l;cam.look.z=cam.p.z+Math.cos(a)*l;}
   // And the ball: if it has left the picture, the camera backs off until it is in it again.
   {const bx=cam.look.x-cam.p.x,bz=cam.look.z-cam.p.z,o=Math.abs(wrap(Math.atan2(ballV.x-cam.p.x,ballV.z-cam.p.z)-Math.atan2(bx,bz))),out=o>half*1.5&&!REP.on&&mode!=='over';cam.pull=clamp(cam.pull+(out?4.5:-1.2)*dt,0,5);}}
  camera.position.copy(cam.p);if(shake>.01&&!reduced){const s=shake*.05;camera.position.x+=Math.sin(clock*61)*s;camera.position.y+=Math.sin(clock*73)*s;shake*=Math.exp(-7*dt);}
  {const j=jolt,q=Math.exp(-9*dt);if(!reduced){camera.position.x+=j[0];camera.position.y+=j[1];camera.position.z+=j[2];}j[0]*=q;j[1]*=q;j[2]*=q;}// a hit: the camera is knocked the way it went
  camera.up.set(0,1,0);camera.lookAt(cam.look);if(Math.abs(camera.fov-cam.fov)>.01){camera.fov=cam.fov;}camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
 }
 const ms=new T.Vector3();

 // ------------------------------------------------------------------ the shot meter
 // The band is the window as it is right now: it tightens as a hand comes up, so a late contest can be seen and felt.
 let meterOn=false,meterNow=false;
 const stem=(()=>{let pts=null;return k=>{if(!pts){const n=dom.fill,l=n.getTotalLength();pts=Array.from({length:41},(_,i)=>{const p=n.getPointAtLength(l*i/40);return [p.x,p.y];});}const f=clamp(k,0,1)*40,i=Math.min(39,Math.floor(f)),a=pts[i],b=pts[i+1];return [lerp(a[0],b[0],f-i),lerp(a[1],b[1],f-i)];};})();
 function meter(){const m=me(),a=m?.act,live=!!a&&TIMED.has(a.k)&&!a.done&&sess.ball.owner===meId&&active(),on=live&&store.meter==='on';
  if(on!==meterOn){meterOn=on;meterNow=false;dom.meter.classList.remove('now');if(on)dom.meter.classList.remove('bloomed','spent');dom.meter.classList.toggle('on',on);}
  const v=views.get(meId);if(!v?.model)return;if(on||dom.verdict.classList.contains('on')){tmp.copy(v.model.root.position);tmp.y=1.35;const r=tmp2.set(1,0,0).applyQuaternion(camera.quaternion);tmp.addScaledVector(r,.5).project(camera);const x=clamp((tmp.x*.5+.5)*innerWidth,20,innerWidth-190),y=clamp((-tmp.y*.5+.5)*innerHeight,120,innerHeight-150);if(on)dom.meter.style.transform=`translate(${x|0}px,${y|0}px)`;dom.verdict.style.setProperty('--x',(x|0)+'px');dom.verdict.style.setProperty('--y',(y|0)+'px');}
  if(on){const c=a.ideal||S.RELEASE[a.k],w=a.win||.04,span=c+.2,now=Math.abs(a.t-c)<=w,k=clamp(a.t/span,0,1),near=smooth(c-.3,c-w,a.t),len=Math.max(3,w*2/span*100),at=stem(c/span),tip=stem(k);if(now!==meterNow){meterNow=now;dom.meter.classList.toggle('now',now);}
   dom.band.setAttribute('stroke-dasharray',`0 ${((c-w)/span*100).toFixed(1)} ${len.toFixed(1)} 200`);dom.fill.setAttribute('stroke-dasharray',`${(k*100).toFixed(1)} 200`);dom.tip.setAttribute('transform',`translate(${tip[0].toFixed(1)} ${tip[1].toFixed(1)}) rotate(${(k*320)|0})`);
   // The bud: as big as the window is wide, opening as the moment comes, shut again once it is gone.
   const open=now?1:a.t<c?.28+.3*near:.2;dom.flower.setAttribute('transform',`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)}) scale(${clamp(.62+w*6,.7,1.15).toFixed(2)})`);dom.petals.setAttribute('transform',`rotate(${(near*40)|0}) scale(${open.toFixed(2)})`);}}

 // ------------------------------------------------------------------ a green trail behind a perfect release
 const TR=22,trailGeo=new T.BufferGeometry(),trailPos=new Float32Array(TR*2*3),trailCol=new Float32Array(TR*2*4);trailGeo.setAttribute('position',new T.BufferAttribute(trailPos,3));trailGeo.setAttribute('color',new T.BufferAttribute(trailCol,4));{const ix=[];for(let i=0;i<TR-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);trailGeo.setIndex(ix);}
 const trailMesh=new T.Mesh(trailGeo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false}));trailMesh.frustumCulled=false;trailMesh.visible=false;trailMesh.raycast=()=>{};scene.add(trailMesh);const trailPts=[];
 function drawTrail(dt){trail=Math.max(0,trail-dt);const on=trail>0&&(sess.ball.mode==='shot'||sess.ball.mode==='net');if(on)trailPts.unshift(ballV.clone());else trailPts.pop();if(trailPts.length>TR)trailPts.length=TR;trailMesh.visible=trailPts.length>2;if(!trailMesh.visible)return;
  for(let i=0;i<TR;i++){const p=trailPts[Math.min(i,trailPts.length-1)],q=trailPts[Math.min(i+1,trailPts.length-1)],w=.085*(1-i/TR);tmp.subVectors(p,q);tmp2.subVectors(camera.position,p).cross(tmp);if(tmp2.lengthSq()<1e-9)tmp2.set(0,1,0);tmp2.normalize().multiplyScalar(w);trailPos.set([p.x+tmp2.x,p.y+tmp2.y,p.z+tmp2.z,p.x-tmp2.x,p.y-tmp2.y,p.z-tmp2.z],i*6);const a=(1-i/TR)**2*.5*(i<trailPts.length?1:0);{const c=trailOf()[2];trailCol.set([c[0],c[1],c[2],a,c[0]*.6,c[1]*.85,c[2]*.7,a],i*8);}}trailGeo.attributes.position.needsUpdate=trailGeo.attributes.color.needsUpdate=true;}

 // ================================================================== coming, playing, going
 const BODY='hoops-playing';let returnTo=null;
 async function open(options={}){
  host.start?.();snd.start();window.btrSfx?.warm?.(['crowd-cheer','crowd-roar','crowd-gasp','victory','defeat','level-up','body-fall']);const p=host.position();returnTo={x:p.x,z:p.z};ui.hidden=false;document.body.classList.add(BODY);awake=true;body.physics();cam.cut=true;if(!sess)await idleGame();wake();
  if(options.practice){await beginPractice(Number.isInteger(options.drill)?options.drill:undefined);}else if(options.start){if(options.size)store.size=options.size;if(options.level)store.level=options.level;await begin();}else lobby();host.requestDraw();
 }
 async function begin(climb=lastClimb){lastClimb=!!climb;drillEnd();stopOnline();hideSheet();unlocked=[];last=null;shownScore=shownClock=shownRole='';paused=false;dom.sheet.className='hp-sheet wait';const job=soloGame(lastClimb);board();cam.cut=true;await job;dom.sheet.className='hp-sheet';window.btrSfx?.warm?.(['crowd-cheer','crowd-roar','crowd-gasp','hoops-swish','hoops-ooh','hoops-slam']);host.requestDraw();}
 function quit(){if(!playing())return;snd.music(0);snd.murmur(false);drillEnd();unlock();stopOnline();hideSheet();release();mode='idle';meId=null;ui.hidden=true;document.body.classList.remove(BODY);meterOn=false;dom.meter.classList.remove('on');idleGame();host.stand(C.x-7.6,C.z-9.2,C.x,C.z-3);camera.fov=60;camera.updateProjectionMatrix();host.cut?.();host.requestDraw();}
 function wake(){awake=true;for(const v of views.values())if(v.model)v.model.root.visible=true;showFans();bringFans();}
 function sleep(){if(playing())return;awake=false;for(const v of views.values())if(v.model)v.model.root.visible=false;for(const f of fans)f.m.root.visible=false;for(const r of Object.values(ring))r.visible=false;energy.visible=false;court.shadows([]);trailMesh.visible=false;}

 // ------------------------------------------------------------------ online (see server/hoops.mjs)
 // The same session shape, filled from the server. Everybody is drawn a few ticks in the past, between two snapshots;
 // you are drawn as of now, by running your own unanswered inputs on top of the last one (`S.ahead`), and your shot meter runs on your own clock from your own press, because
 // what the server judges is how long you held, which the trip there does not change.
 function remote(card){
  const players=card.roster.map(r=>({id:r.id,team:r.team,name:r.human?r.name:S.CAST[r.cast].name,human:r.human,form:r.form||'level',x:0,y:0,z:-11-r.team,yaw:0,vx:0,vz:0,hand:1,stam:1,guard:false,hands:0,call:0,act:null,bot:{assign:null},in:{turbo:false},stats:{pts:0,fg:0,fga:0,two:0,twoA:0,ast:0,reb:0,stl:0,blk:0,brk:0,tov:0,sweet:0,dunk:0}})),byId=new Map(players.map(p=>[p.id,p]));
  const ball={x:0,y:1,z:-9,vx:0,vy:0,vz:0,mode:'dead',owner:null,pass:null},state={phase:'walk',t:0,score:[0,0],offense:0,cleared:true,clock:S.CLOCK,target:card.target,size:card.size,handler:null,winner:null,flow:[0,0],time:0,tick:0},events=[],snaps=[];
  let head=0,wait=5,sent='',sentAt=0,pressAt=0,seq=0,shown=null;const sentLog=[],err={x:0,z:0,yaw:0};let errAt=0;const DELAY=5;
  const mix=(a,b,k)=>a+(b-a)*k;
  function show(s,n,k){
   const [phase,t,s0,s1,off,clr,clk,handler,winner]=s.s;Object.assign(state,{phase,t,offense:off,cleared:!!clr,clock:clk,handler,winner,tick:s.n});state.score[0]=s0;state.score[1]=s1;
   players.forEach((p,i)=>{const a=s.p[i],b=n.p[i];if(!a)return;const jump=hyp(a[0]-b[0],a[2]-b[2])>1.5?1:k;p.x=mix(a[0],b[0],jump);p.y=mix(a[1],b[1],jump);p.z=mix(a[2],b[2],jump);p.yaw=wrap(a[3]+wrap(b[3]-a[3])*k);p.vx=a[4];p.vz=a[5];p.hand=a[6];p.stam=a[7];p.guard=!!(a[8]&1);p.hold=a[8]&4?'dead':a[8]&2?'triple':null;p.post=!!(a[8]&8);p.set=!!(a[8]&16);p.box=!!(a[8]&32);p.hands=a[9];p.call=a[10]?.5:0;p.bot.assign=a[11];
    const q=a[12],w=b[12];if(!q)p.act=null;else{const same=p.act&&p.act.k===q[0]&&p.act.t<=q[1]+.35;if(!same)p.act={k:q[0],d:q[2]};p.act.t=w&&w[0]===q[0]&&w[1]>=q[1]?mix(q[1],w[1],k):q[1];p.act.up=!!(q[3]&1);p.act.done=!!(q[3]&2);p.act.win=q[4];p.act.ideal=q[5];p.act.type=q[6]||null;p.act.style=q[7]||null;p.act.hard=!!(q[3]&4);const m=q[8];if(m){if(SHOOT.has(q[0])){p.act.slam=m[0];p.act.turn=m[1];p.act.t0=m[2]||null;p.act.tricks=m[3];}else{p.act.dx=m[0];p.act.dz=m[1];}}}p.lock=a[8]&64?1:0;const pa=a[13],pb=b[13];p.paw=pa?pb?[mix(pa[0],pb[0],k),mix(pa[1],pb[1],k),mix(pa[2],pb[2],k)]:pa:null;});
   // Their feet: planted, skidding, a first step (hoops-sim.js `feet`), for the weight the view shows.
   if(s.f)players.forEach((p,i)=>Object.assign(p,S.unfeet(s.f[i])));
   const a=s.b,b=n.b,far=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])>2.2;const kk=far?0:k;ball.x=mix(a[0],b[0],kk);ball.y=mix(a[1],b[1],kk);ball.z=mix(a[2],b[2],kk);ball.mode=a[6];ball.owner=a[7];ball.pass=a[8]?{to:a[8],kind:a[9]||'chest',lob:a[9]==='lob'}:null;state.flow[0]=s.s[9]||0;state.flow[1]=s.s[10]||0;
   // You, as of now: the newest snapshot, and on top of it whatever you have pressed since that it cannot know yet. When
   // a newer one disagrees, the difference melts away over a few frames instead of showing as a jump.
   const m=byId.get(card.you),L=snaps.at(-1),i=players.indexOf(m);if(m&&L?.p[i]){const now=performance.now(),N=near(L,i,now);
    if(shown&&shown!==L){const O=near(shown,i,now);err.x+=O.x-N.x;err.z+=O.z-N.z;err.yaw=wrap(err.yaw+wrap(O.yaw-N.yaw));if(hyp(err.x,err.z)>1.6)err.x=err.z=err.yaw=0;}shown=L;
    const e=Math.exp(-11*Math.min(.1,(now-errAt)/1000));errAt=now;err.x*=e;err.z*=e;err.yaw*=e;const x=N.x+err.x,z=N.z+err.z,yaw=wrap(N.yaw+err.yaw);
    if(ball.owner===m.id){const c=Math.cos(yaw-m.yaw),q=Math.sin(yaw-m.yaw),dx=ball.x-m.x,dz=ball.z-m.z;ball.x=x+dx*c+dz*q;ball.z=z-dx*q+dz*c;}m.x=x;m.z=z;m.yaw=yaw;if(N.free){m.vx=N.vx;m.vz=N.vz;}
    if(m.act&&TIMED.has(m.act.k)&&!m.act.done&&pressAt)m.act.t=Math.max(m.act.t,(performance.now()-pressAt)/1000);}
  }
  function near(L,i,now){
   const c=L.p[i],y=L.y,from={x:c[0],z:c[2],yaw:c[3],vx:c[4],vz:c[5]};if(!y||!(y[2]&1)||state.phase!=='live'){const age=Math.min(.12,(now-L.at)/1000),k=c[12]&&(SHOOT.has(c[12][0])||c[12][0]==='fall'||c[12][0]==='stumble')?.5:1;from.x+=c[4]*age*k;from.z+=c[5]*age*k;return from;}
   let j=sentLog.length-1;while(j>0&&sentLog[j].q>y[0])j--;const s0=sentLog[j],T=s0?s0.q===y[0]?s0.at+y[1]*STEP*1000:L.at:now,n=clamp(Math.round((now-T)/1000/STEP),0,24),mine=L.b[7]===card.you,foe=L.p.filter((q,k)=>k!==i&&!(q[12]&&q[12][0]==='fall')).map(q=>[q[0],q[2]]);
   const ft=S.unfeet(L.f?.[i]),out=S.ahead({...from,plant:y[5],kick:y[6],...ft},[1,y[3],y[4],y[2]>>1&1,ft.grip||1],n,k=>{const t=T+k*STEP*1000;while(j<sentLog.length-1&&sentLog[j+1].at<=t)j++;return sentLog[j]||{x:0,z:0,f:0};},foe,mine);out.free=true;return out;}
  return {players,ball,state,events,byId:id=>byId.get(id),landing:()=>({x:ball.x,z:ball.z,t:0}),lobFor:()=>snaps.at(-1)?.y?.[7]||null,
   push(s){s.at=performance.now();if(snaps.length&&s.n<snaps.at(-1).n)return;snaps.push(s);if(snaps.length>40)snaps.shift();if(s.st)s.st.forEach((q,i)=>{if(players[i])players[i].pending=q;});if(head<s.n-40)head=s.n-DELAY;},
   step(){if(snaps.length<2)return;state.time+=STEP;const want=snaps.at(-1).n-DELAY,d=want-head;head+=d>25?d:d>3?1.25:d<-3?.5:1;head=Math.min(head,snaps.at(-1).n);
    let i=snaps.length-2;while(i>0&&snaps[i].n>head)i--;const s=snaps[i],n=snaps[i+1];for(const q of snaps)if(!q.told&&q.n<=head+1){q.told=true;if(q.st)q.st.forEach((z,j)=>{if(players[j])players[j].stats=z;});for(const e of q.e){if(e.e==='score')state.score=[...e.score];events.push(e);}}
    show(s,n,clamp((head-s.n)/Math.max(1,n.n-s.n),0,1));},
   input(id,v){const m=byId.get(id);if(m)m.in.turbo=!!v.turbo;const x=Math.round((v.mx||0)*50)/50,z=Math.round((v.mz||0)*50)/50,f=(v.turbo?1:0)|(v.shoot?2:0)|(v.guard?4:0),key=x+','+z+','+f,now=performance.now();if(v.shoot&&!this.held)pressAt=now;this.held=!!v.shoot;
    const buttons=sent.split(',')[2]!==String(f);if(key!==sent&&(buttons||now-sentAt>33)||now-sentAt>(x||z?200:2000)){sent=key;sentAt=now;seq++;sentLog.push({q:seq,at:now,x,z,f});if(sentLog.length>60)sentLog.shift();host.send({t:'hoops',a:'in',x,z,f,q:seq});}},
   press(id,k){host.send({t:'hoops',a:'k',k});}};
 }
 let heard=null,onlineWait=0;
 function lostOnline(text){stopOnline(true);idleGame();lobby();say('OFFLINE',text);toast(text);}
 function goOnline(){
  if(!host.online?.()){toast('The live server is not answering. Solo games still work.');return;}
  if(online&&mode==='over'){host.send({t:'hoops',a:'again'});hideSheet();toast('Waiting for the others. The next game starts in a few seconds.');return;}
  heard??=host.onLive?.(receive);online={room:null};unlocked=[];last=null;if(!host.send({t:'hoops',a:'join',size:store.size,style:store.style,form:store.form,plain:store.meter==='off'})){online=null;toast('The live server is not answering. Solo games still work.');return;}
  hideSheet();dom.sheet.className='hp-sheet wait';clearTimeout(onlineWait);onlineWait=setTimeout(()=>{if(online&&!online.room)lostOnline('The online court did not answer.');},6000);
 }
 function receive(m){
  if(m?.t!=='hoops'||!online)return;
  if(m.k==='full')return lostOnline('Every online court is taken. Try again in a minute.');
  if(m.k==='out')return lostOnline('You were away for a while, so a regular took your place.');
  if(m.k==='room'){
   clearTimeout(onlineWait);const fresh=online.room!==m.room||online.game!==m.game;online.room=m.room;online.game=m.game;online.card=m;const specs=new Map();
   for(const r of m.roster){const c=S.CAST[r.cast],mine=r.id===m.you,look=TEAMS[r.team].look,a=mine?myLook():r.human&&r.character?r.character:null;specs.set(r.id,a?{key:'p:'+r.id+':'+r.team+':'+JSON.stringify(a).length+(a.character||''),appearance:a.version===2?a:{...a,look:a.look||look}}:specBot(c,r.team));}
   if(fresh){hideSheet();last=null;unlocked=[];shownScore=shownClock=shownRole='';dom.sheet.className='hp-sheet';paused=false;meId=m.you;mode='online';const s=remote(m);cam.cut=true;seat(s,specs);board();toast(m.roster.filter(r=>r.human).length>1?`On court with ${m.roster.filter(r=>r.human&&r.id!==m.you).map(r=>String(r.name).replace(/[<>&]/g,'')).join(', ')}`:'You have the court. Others can join at any time.');}
   else for(const r of m.roster){const p=sess.byId(r.id);if(!p)continue;const was=p.human;p.human=r.human;p.form=r.form||'level';p.name=r.human?r.name:S.CAST[r.cast].name;if(was!==r.human){toast(`${String(p.name).replace(/[<>&]/g,'')} ${r.human?'joined':'takes the empty place'}`);const v=views.get(r.id);if(v?.model)v.model.root.visible=false;arrive(p,specs.get(r.id));}}
   return;}
  if(m.k==='s'&&m.g===online.game&&sess?.push)sess.push(m);
 }
 function stopOnline(){if(online){host.send({t:'hoops',a:'leave'});online=null;clearTimeout(onlineWait);}}

 // ------------------------------------------------------------------ instant replay and big moments
 // The last few seconds are kept as plain copies of the players and ball; a big play is shown again, slowed, from a low
 // camera by the ring, while the game waits (alone only: online the clock is everybody's). Any key or tap skips it.
 const REP={keep:230,frames:[],on:null,want:null,last:-99,slowTo:0};
 function recFrame(){const b=sess.ball;REP.frames.push({ps:sess.players.map(p=>({...p,act:p.act&&{...p.act},in:{...p.in}})),ball:{...b,pass:b.pass&&{...b.pass},shot:b.shot&&{...b.shot}},state:{...sess.state}});if(REP.frames.length>REP.keep)REP.frames.shift();}
 function askReplay(e,why){if(mode!=='play'&&mode!=='over'||reduced||store.replay==='off'||REP.on||REP.frames.length<90)return;const must=why!=='dunk';if(!must&&clock-REP.last<40)return;REP.want={id:e.id,at:clock+(why==='winner'?1.1:.7),why,cam:e.kind==='dunk'||e.kind==='oop'?'rim':'ball'};}
 function startReplay(){const w=REP.want;REP.want=null;const frames=REP.frames.slice(-200);if(frames.length<60)return;const ids=new Map();
  const fake={players:frames[0].ps,ball:frames[0].ball,state:frames[0].state,events:[],byId:id=>fake.players.find(p=>p.id===id),landing:()=>({x:fake.ball.x,z:fake.ball.z,t:0}),lobFor:()=>null,input(){},step(){},press(){}};
  // The moment itself: the last frame the scorer still had the ball, or the ball left his hands.
  let key=frames.length-1;for(let i=frames.length-1;i>=0;i--){const f=frames[i];if(f.ball.owner===w.id||f.ball.mode==='shot'&&f.ball.shot?.t<.05){key=i;break;}}
  const who=frames[key].ps.find(p=>p.id===w.id)||frames[key].ps[0],side=who.x>=0?1:-1;
  REP.on={frames,i:0,acc:0,t:0,fake,key,who:w.id,side:Math.sign(side)||1,cam:w.cam,why:w.why,real:sess,from:{x:who.x,z:who.z}};REP.last=clock;release();cam.cut=true;ui.classList.add('replay');dom.rep.querySelector('span').textContent=mobile?'tap to skip':'any key skips';dom.rep.querySelector('b').textContent=w.why==='winner'?'GAME WINNER':w.why==='poster'?'POSTER':'REPLAY';}
 function endReplay(){if(!REP.on)return;REP.on=null;acc=0;cam.cut=true;ui.classList.remove('replay');slowT=0;snap();}
 function replayFrame(dt){const R=REP.on,real=sess,F=R.frames;R.t+=dt;
  const near=Math.abs(R.i-R.key),sp=near<26?.3:near<50?.55:1;R.acc+=dt*sp;sess=R.fake;const set=()=>{const f=F[R.i];R.fake.players=f.ps;R.fake.ball=f.ball;R.fake.state=f.state;};set();
  let n=0;while(R.acc>=STEP&&n++<4&&R.i<F.length-1){snap();R.i++;set();R.acc-=STEP;}
  const k=clamp(R.acc/STEP,0,1),b=sess.ball,step=dt*sp;ballAt.set(C.x+lerp(ballPrev.x,b.x,k),lerp(ballPrev.y,b.y,k),C.z+lerp(ballPrev.z,b.z,k));ballV.copy(ballAt);
  const before=held3.clone();for(const p of sess.players){const v=views.get(p.id);if(v)pose(v,p,step,k);}body.update(step);if(held3.equals(before))held3.multiplyScalar(Math.exp(-14*step));ballAt.add(held3);ballV.copy(ballAt);
  court.ball({x:ballAt.x-C.x,y:ballAt.y,z:ballAt.z-C.z,mode:b.mode,owner:b.owner},step);watch(step);for(const r of Object.values(ring))r.visible=false;energy.visible=false;
  view(dt);drawTrail(step||.0001);{const list=[];for(const v of views.values())if(v.model?.root.visible)list.push(v.model.root.children.filter(c=>c.isSkinnedMesh));list.push([court.sphere]);court.shadows(list);}
  sess=real;if(R.i>=F.length-1&&R.t>1)endReplay();}
 const ready=Promise.all([idleGame(),body.load()]).then(()=>{});
 function update(time,dt,d){
  if(!sess)return;if(!playing()){if(d>30){if(awake)sleep();return;}if(!awake)wake();}
  frame++;dt=Math.min(dt,.05);clock+=dt;
  const on=playing();if(on&&document.body.classList.contains('eden-mobile-explore')!==undefined&&ui.hidden)ui.hidden=false;
  if(on)padTick();
  if(REP.want&&clock>=REP.want.at&&!paused){if(mode==='play'&&sess.state.phase==='made'||mode==='over')startReplay();else REP.want=null;}
  if(REP.on){if(paused||mode!=='play'&&mode!=='over')endReplay();else{replayFrame(dt);board();return;}}
  if(!paused){
   const m=me();if(m&&active()){const sx=held.sx||0,sy=held.sy||0;sess.input(meId,{mx:sx*-cam.dz+sy*cam.dx,mz:sx*cam.dx+sy*cam.dz,turbo:held.turbo||padHeld.turbo,shoot:held.shoot||padHeld.shoot,guard:held.guard||padHeld.guard});if(!mobile||keys.size)axes();}else if(m&&on)sess.input(meId,{mx:0,mz:0});
   // A big finish hangs for a moment. Only alone: online the clock is everybody's.
   if((mode==='play'||mode==='practice')&&!reduced){const q=sess.players.find(q=>q.act&&(q.act.k==='oop'&&(q.id===meId||sess.ball.last===meId||q.act.got&&lobBy===meId)||q.act.k==='dunk'&&q.id===meId)),a=q?.act,oop=a?.k==='oop',end=a?.slam||S.OOP.slam,sh=sess.ball.mode==='shot'&&sess.ball.shot,sc=sess.state.score,last=!!sh&&mode==='play'&&sh.make&&!sh.blocked&&sh.pts&&sc[sh.team]+sh.pts>=sess.state.target&&sc[sh.team]+sh.pts-sc[1-sh.team]>=2&&sh.t>sh.flight-.5,/* the shot that ends it */on=a&&a.t>end-.26&&a.t<end+.1||last||clock<REP.slowTo;slowT+=((on?1:0)-slowT)*damp(on?22:9,dt);}else slowT=0;
   if(sess.ball.pass?.lob)lobBy=sess.ball.pass.by||null;
   acc+=dt*(1-.58*slowT);let n=0;while(acc>=STEP&&n++<4){snap();sess.step();acc-=STEP;if(mode==='play')recFrame();}if(n>4)acc=0;
   if(online?.room&&frame%120===0&&!host.online?.())lostOnline('The connection dropped.');
   if(sess.events.length){const list=sess.events.splice(0);for(const e of list)happen(e);}
   if(mode==='idle'&&sess.state.phase==='over'&&sess.state.t>7)idleGame();
  }
  const k=paused?1:clamp(acc/STEP,0,1),b=sess.ball;ballAt.set(C.x+lerp(ballPrev.x,b.x,k),lerp(ballPrev.y,b.y,k),C.z+lerp(ballPrev.z,b.z,k));ballV.copy(ballAt);
  const step=paused?0:dt*(1-.58*slowT),before=held3.clone();for(const p of sess.players){const v=views.get(p.id);if(v)pose(v,p,step,k);}
  body.update(step);
  if(held3.equals(before))held3.multiplyScalar(Math.exp(-14*step));ballAt.add(held3);ballV.copy(ballAt);
  court.ball({x:ballAt.x-C.x,y:ballAt.y,z:ballAt.z-C.z,mode:b.mode,owner:b.owner},step);if(!paused)watch(step);
  // Floor marks: you, whoever calls for it, and the man you guard.
  const m=me(),mv=meId&&views.get(meId);ring.me.visible=energy.visible=!!(mv?.model&&on&&mode!=='over');if(ring.me.visible){const r=mv.model.root.position;ms.set(r.x-C.x,0,r.z-C.z);ring.me.position.set(r.x,.02,r.z);energy.position.copy(ring.me.position);const s=clamp(m.stam,.02,1);energy.geometry.setDrawRange(0,Math.max(6,Math.round(40*s)*6));energy.material.color.setHex(s<.25?0xff6a4d:0xfff4d8);}
  const call=on&&mode!=='over'?sess.byId(lobTo||sess.ball.pass?.lob&&sess.ball.pass.to)||sess.players.find(p=>p.call>.1&&p.id!==meId&&p.team===m?.team):null,cv=call&&views.get(call.id);ring.call.visible=!!cv?.model;if(cv?.model){const hot=!!(lobTo||sess.ball.pass?.lob);ring.call.position.set(cv.model.root.position.x,.02,cv.model.root.position.z);ring.call.material.color.setHex(hot?0xffc247:0x8ff0c0);ring.call.scale.setScalar(hot?1.25+.12*Math.sin(clock*12):1);}
  const foe=on&&m&&active()&&m.team!==sess.state.offense?sess.players.find(p=>p.id===m.bot?.assign):null,fv=foe&&views.get(foe.id);ring.foe.visible=!!fv?.model;if(fv?.model)ring.foe.position.set(fv.model.root.position.x,.02,fv.model.root.position.z);
  {const age=magMark?clock-magMark.at:9;ring.mag.visible=on&&age<.7&&!!m&&m.y>.02;if(ring.mag.visible){ring.mag.position.set(C.x+magMark.x,.025,C.z+magMark.z);ring.mag.material.opacity=.7*(1-age/.7);ring.mag.scale.setScalar(.55+.5*age);}}// where your jump is going for the ball
  if(frame%20===0){const want=on&&store.music!=='off'?(mode==='lobby'||ui.classList.contains('menu')?.8:mode==='over'?.9:.5):0;snd.music(want);snd.murmur(on&&mode!=='lobby');}
  if(on){if(!mobile&&!padSeen){const z=Math.exp(-9*dt),kl=hyp(rat.kx,rat.ky),c=kl>1?1/kl:1;rat.kx*=z;rat.ky*=z;dom.ratKnob.style.transform=`translate(${(rat.kx*c*26).toFixed(1)}px,${(rat.ky*c*26).toFixed(1)}px)`;}view(dt);board();labels();meter();ui.classList.toggle('touching',mobile);if(mode==='practice')drillCard();}
  drawTrail(step||.0001);
  if(!(mobile&&frame%2)){const list=[];for(const v of views.values())if(v.model?.root.visible)list.push(v.model.root.children.filter(c=>c.isSkinnedMesh));list.push([court.sphere]);court.shadows(list);}
 }
 return {ready,open,quit,update,sleep,playing,busy:()=>awake,receive,
  pose:()=>{const m=me(),v=meId&&views.get(meId);return playing()&&m&&v?.model?{x:v.model.root.position.x,z:v.model.root.position.z,yaw:m.yaw,y:m.y}:null;},
  inspect:()=>({mode,paused,awake,me:meId,practice:mode==='practice'?practiceInfo():null,state:sess&&{...sess.state},ball:sess&&{...sess.ball},people:views.size,fans:fans.length,store:structuredClone(store)}),
  get session(){return sess;},body,views,held,keys,cam,store,practice:{set:setDrill,def:setDef,next:nextDrill,DRILLS}};
};
