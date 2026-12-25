'use strict';
// The Watcher's body (the Attendant who guards the lost pages in night-district.js): a tall, thin alien figure
// (assets/enemies/watcher.glb, converted from the Alien Male HQ pack by repeatloader with Blender; the raw pack stays
// out of the repo) in place of the robed stand-in made of primitives.
//
// The model keeps its own skeleton (Character Creator names, CC_Base_*). On load its bones are renamed to the shared
// rig's names and their rest rotations flattened to identity, with the bind inverses rebuilt so the skin does not move.
// That is the contract character-anim.js expects, so the same clips the people use (kWalkF, kRunF, kIdle) drive it,
// with GardenAnim's rest-direction correction taking care of its A-pose arms. Bones the clips do not name (twists,
// fingers, face) just follow their parents.
//
// It animates itself from how its group moves and turns, by motion matching over the people's locomotion set (walks,
// runs and sprints in every direction, turns on the spot, recorded starts, stops and turns). While the group sinks (a stun), it hunches. The primitive stand-in stays as the fallback until the model
// arrives, and if it never does.
(function(root){
 const URL='/assets/enemies/watcher.glb?v=1',HEIGHT=3.1;
 const MAP={CC_Base_Hip:'root',CC_Base_Waist:'spine03',CC_Base_Spine01:'spine02',CC_Base_Spine02:'spine01',CC_Base_NeckTwist01:'neck01',CC_Base_Head:'head'};
 for(const [s,c] of [['L','L'],['R','R']])Object.assign(MAP,{[`CC_Base_${s}_Clavicle`]:`clavicle.${c}`,[`CC_Base_${s}_Upperarm`]:`upperarm01.${c}`,[`CC_Base_${s}_Forearm`]:`lowerarm01.${c}`,
  [`CC_Base_${s}_Hand`]:`wrist.${c}`,[`CC_Base_${s}_Mid1`]:`middle1.${c}`,[`CC_Base_${s}_Thigh`]:`upperleg01.${c}`,[`CC_Base_${s}_Calf`]:`lowerleg01.${c}`,[`CC_Base_${s}_Foot`]:`foot.${c}`,[`CC_Base_${s}_ToeBase`]:`toes.${c}`});
 const sources={};
 function fetchModel(URL){
  const Loader=root.ShowroomGLTFLoader||root.THREE?.GLTFLoader;if(!Loader)return Promise.reject(Error('No glTF loader.'));
  return sources[URL]??=fetch(URL).then(r=>{if(!r.ok)throw Error('Watcher model HTTP '+r.status);return r.arrayBuffer();}).then(data=>new Loader().parseAsync(data,new root.URL('.',new root.URL(URL,location.href)).href));
 }
 // Identity rest rotations, same skin: every bone sits at its rest position with no rotation, and its bind inverse
 // becomes inverse(new rest world) × old rest world × old bind inverse.
 function flatten(T,scene,mesh){
  scene.updateMatrixWorld(true);const sk=mesh.skeleton,bones=sk.bones;
  const oldRest=bones.map((b,i)=>b.matrixWorld.clone().multiply(sk.boneInverses[i])),pos=bones.map(b=>b.getWorldPosition(new T.Vector3()));
  for(const b of bones){if(MAP[b.name])b.name=MAP[b.name];else b.name=b.name.replace(/^(clavicle|upperarm01|lowerarm01|wrist|upperleg01|lowerleg01|foot|toes|f\d[abc])([LR])$/,'$1.$2');/* the loader drops the dots */b.quaternion.identity();b.scale.set(1,1,1);}
  // Parents first: the bone array is not guaranteed to be in hierarchy order.
  const done=new Set(),place=b=>{if(done.has(b))return;done.add(b);const p=b.parent;if(p?.isBone)place(p);
   if(p){p.updateMatrixWorld(true);b.position.copy(p.worldToLocal(pos[bones.indexOf(b)].clone()));}else b.position.copy(pos[bones.indexOf(b)]);b.updateMatrixWorld(true);};
  bones.forEach(place);scene.updateMatrixWorld(true);
  bones.forEach((b,i)=>sk.boneInverses[i].copy(b.matrixWorld).invert().multiply(oldRest[i]));
  return bones.map((b,i)=>({bone:b,rest:b.position.clone(),y:pos[i].y}));
 }
 // url, slim, material(mesh) and pose({bone,seen,dt,t,body}) let another figure on the same rig use this (open-world-stalker.js):
 // slim is its width against its height, pose runs after the clips each frame. stride: true walks on one loop and the
 // idle, timed by the ground it covers, instead of motion matching: an even, unbroken walk with its feet on the ground.
 function dress(T,group,{height=HEIGHT,url=URL,slim=.86,material=null,pose=null,rate=1,stride=false}={}){
  if(!T||!group||group.userData.watcherBody)return;group.userData.watcherBody='loading';
  const fallback=[...group.children];
  root.GardenAnim?.load?.();
  fetchModel(url).then(gltf=>{
   if(!root.GardenAnim)throw Error('No animation library.');
   // Its own copy of the scene (clone keeps skins bound to their own bones), so two worlds can each have one.
   const scene=root.THREE?.SkeletonUtils?.clone?root.THREE.SkeletonUtils.clone(gltf.scene):gltf.scene;
   let mesh=null;scene.traverse(n=>{if(n.isSkinnedMesh&&!mesh)mesh=n;});if(!mesh)throw Error('Watcher model has no skin.');
   const rest=flatten(T,scene,mesh),hip=rest.find(r=>r.bone.name==='root'),top=Math.max(...rest.map(r=>r.y))+.12;
   scene.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=false;n.frustumCulled=false;n.userData.noHit=true;n.raycast=()=>{};if(material){material(n);return;}
    const m=n.material;if(m){m.side=T.FrontSide;if(m.color)m.color.multiplyScalar(.82);m.roughness=.62;m.metalness=0;}}});
   const body=new T.Group();body.name='Watcher body';{const k=height/top;body.scale.set(k*slim,k,k*slim);}// thinner than it is tall: Slender's build
   body.add(scene);group.add(body);
   for(const n of fallback)n.visible=false;
   const model={skeleton:mesh.skeleton,userData:{animBindHipY:hip?.y||1}},head=mesh.skeleton.getBoneByName('head'),neck=mesh.skeleton.getBoneByName('neck01'),spine=mesh.skeleton.getBoneByName('spine01');
   const A=root.GardenAnim,last=new T.Vector3(),seen={t:0,speed:0,idle:0,hunch:0,baseY:null,yaw:null,yawRate:0,vx:0,vz:0,ax:0,az:0,dx:0,dz:0};let first=true;
   const tmp=new T.Quaternion(),ax=new T.Vector3(1,0,0),az=new T.Vector3(0,0,1),wq=new T.Quaternion(),fwd=new T.Vector3(),d=new T.Vector3();
   // Motion matching (motion-match.js, the same database and search the people use): every tenth of a second once a
   // clip has played for 0.3 s, the locomotion frame that best fits the pose playing now and the path predicted from how
   // the group moves and turns takes over, crossfaded over a quarter second. With no planted-foot solver here, every clip
   // drives the whole body: a recorded start, stop or turn steps with its own legs. Loops play at the group's speed.
   const MM=root.GardenMotionMatch,mm={id:null,t:0,next:0,held:0,prev:null,fade:1,switches:0},SPEED=.85/.95;
   const isLoop=id=>/^k(Walk|Run|Sprint)/.test(id||''),clipSpeed=id=>{const c=A.clip(id);return c?.vel?Math.hypot(c.vel[0],c.vel[1])*SPEED:0;};
   const turnRate=id=>{const c=A.clip(id);return Math.abs((c?.turn||1.571)/(c?.duration||1));};
   const rateOf=(id,qs)=>isLoop(id)?T.MathUtils.clamp(qs/Math.max(.05,clipSpeed(id)),.6,1.5):/^kTurn/.test(id)?T.MathUtils.clamp(Math.abs(seen.yawRate)/turnRate(id),.8,1.9):1;
   group.userData.watcherMotion=()=>({id:mm.id,t:+mm.t.toFixed(3),switches:mm.switches,speed:+seen.speed.toFixed(2)});
   // One walk. Its phase is the ground covered over the length of a stride; faster than the recorded pace, the stride grows
   // before the legs hurry. Then the hips settle so that the lower foot stands on the ground.
   const gait={phase:0,move:0,long:1,drop:0,feet:null,hipY:0},foot=new T.Vector3(),turnQ=new T.Quaternion(),lengthen=(b,k)=>{const q=b.quaternion;if(q.w<0){q.x*=-1;q.y*=-1;q.z*=-1;q.w*=-1;}const a=2*Math.acos(Math.min(1,q.w)),s=Math.sin(a/2);if(s<1e-4)return;ax2.set(q.x/s,q.y/s,q.z/s);q.setFromAxisAngle(ax2,a*k);},ax2=new T.Vector3();
   // How fast the standing foot sweeps back at each moment of the loop (hip heights per second of clip): the phase is moved
   // on by exactly as much as holds that foot still.
   const N=48;let sweep=null;
   function measure(){const c=A.clip('kWalkF'),z=[],y=[],toes=['toes.L','toes.R'].map(n=>mesh.skeleton.getBoneByName(n)),hipY=hip?.y||1;if(!toes[0]||!toes[1])return sweep=[];
    for(let i=0;i<N;i++){for(const r of rest){r.bone.quaternion.identity();r.bone.position.copy(r.rest);}A.apply(T,model,[{id:'kWalkF',t:i/N*c.duration,loop:true,weight:1,blend:'w'}]);scene.updateMatrixWorld(true);
     const rx=hip.bone.getWorldPosition(new T.Vector3());scene.worldToLocal(rx);z.push(toes.map(b=>scene.worldToLocal(b.getWorldPosition(foot)).z-rx.z));y.push(toes.map(b=>scene.worldToLocal(b.getWorldPosition(foot)).y));}
    const raw=[];for(let i=0;i<N;i++){const a=(i+N-1)%N,b=(i+1)%N,lo=Math.min(...y[i]);let s=0,w=0;for(const f of [0,1]){const k=Math.exp(-(y[i][f]-lo)/(hipY*.012));s+=k*(z[a][f]-z[b][f]);w+=k;}raw.push(s/w/hipY/(2*c.duration/N));}
    const mean=raw.reduce((a,b)=>a+b)/N;sweep=raw.map((v,i)=>{let s=0;for(let k=-2;k<=2;k++)s+=raw[(i+k+N)%N];return T.MathUtils.clamp(s/5,mean*.72,mean*1.4);});sweep.mean=mean;
    for(const r of rest){r.bone.quaternion.identity();r.bone.position.copy(r.rest);}}
   function walk(qs,dt){
    if(!sweep)measure();
    const c=A.clip('kWalkF'),pace=Math.max(.2,sweep.length?sweep[Math.floor(gait.phase/c.duration*N)%N]:clipSpeed('kWalkF')),mean=sweep.mean||pace,turning=Math.min(1,Math.abs(seen.yawRate)/2.2)*(qs<.25?.5:0);
    const want=Math.max(T.MathUtils.smoothstep(qs,.05,.34),turning);gait.move+=(want-gait.move)*(1-Math.exp(-dt*(want>gait.move?7:4.5)));
    gait.long+=(T.MathUtils.clamp(qs/(mean*1.12),1,1.5)-gait.long)*(1-Math.exp(-dt*3));gait.phase=(gait.phase+dt*Math.max(turning*.8,qs/(pace*gait.long)))%c.duration;
    A.apply(T,model,[{id:'kIdle',t:seen.idle*.6,loop:true,weight:1-gait.move,blend:'w'},{id:'kWalkF',t:gait.phase,loop:true,weight:gait.move,blend:'w'}]);
    mm.id='stride';mm.t=gait.phase;const root0=hip.bone,L=mesh.skeleton.getBoneByName('foot.L'),R=mesh.skeleton.getBoneByName('foot.R'),k=1+(gait.long-1)*gait.move;
    if(k>1.01)for(const n of ['upperleg01.L','upperleg01.R'])lengthen(mesh.skeleton.getBoneByName(n),k);
    if(L&&R){gait.feet??=Math.min(rest.find(r=>r.bone===L).y,rest.find(r=>r.bone===R).y);let low=1e9;for(const f of [L,R]){f.updateWorldMatrix(true,false);f.getWorldPosition(foot);scene.worldToLocal(foot);low=Math.min(low,foot.y);}
     const d=T.MathUtils.clamp(gait.feet+.012-low,-.22,.08);gait.drop+=(d-gait.drop)*(1-Math.exp(-dt*16));root0.position.y+=gait.drop;}
    plant(dt);
   }
   // The foot that carries him stays where it came down: the whole leg swings a degree or two at the hip to hold it there,
   // and lets go smoothly when the other foot takes over.
   const feet=['L','R'].map(s=>({s,at:new T.Vector3(),e:new T.Vector3(),on:false,p:new T.Vector3()})),legV=new T.Vector3(),legW=new T.Vector3(),hipV=new T.Vector3(),legQ=new T.Quaternion(),parQ=new T.Quaternion();
   function plant(dt){
    if(root.edenPlantFeet===false)return;for(const f of feet){f.toe??=mesh.skeleton.getBoneByName('toes.'+f.s);f.leg??=mesh.skeleton.getBoneByName('upperleg01.'+f.s);if(!f.toe||!f.leg)return;f.toe.updateWorldMatrix(true,false);f.toe.getWorldPosition(f.p);}
    const low=feet[0].p.y<feet[1].p.y+(feet[0].on?.012:-.012)?0:1;
    feet.forEach((f,i)=>{const hold=i===low&&gait.move>.25;
     if(hold&&!f.on)f.at.copy(f.p).add(f.e);f.on=hold;
     if(hold){legV.copy(f.at).sub(f.p);legV.y=0;if(legV.length()>.30){f.at.copy(f.p).add(f.e);legV.copy(f.e);}f.e.copy(legV);}else f.e.multiplyScalar(Math.exp(-dt*9));
     if(f.e.lengthSq()<1e-7)return;f.leg.getWorldPosition(hipV);legV.copy(f.p).sub(hipV);legW.copy(legV).add(f.e).normalize();legV.normalize();legQ.setFromUnitVectors(legV,legW);f.leg.parent.getWorldQuaternion(parQ);f.leg.quaternion.premultiply(parQ.clone().invert().multiply(legQ).multiply(parQ));f.leg.updateWorldMatrix(false,true);});
   }
   function frame(now){
    if(!group.parent){group.userData.watcherBody=null;return;}
    root.requestAnimationFrame(frame);
    if(!group.visible||!A.ready())return;
    const t=now/1000,dt=Math.min(.1,Math.max(0,t-(seen.t||t)));seen.t=t;
    group.getWorldPosition(tmpV);group.getWorldQuaternion(wq);fwd.set(0,0,1).applyQuaternion(wq);const yaw=Math.atan2(fwd.x,fwd.z);
    if(first){first=false;last.copy(tmpV);seen.yaw=yaw;return;}
    // The group bobs and sinks by itself (battle-arena.js): a drop of more than 20 cm under its usual height is a stun.
    seen.baseY=seen.baseY==null?tmpV.y:Math.max(tmpV.y,seen.baseY-dt*.6);const sunk=Math.max(0,seen.baseY-tmpV.y);
    // Velocity in its own frame (x = left, z = forward, in hip heights per second) and the turn rate, both eased a little.
    d.set(tmpV.x-last.x,0,tmpV.z-last.z);last.copy(tmpV);if(dt<=0||d.length()>4)d.set(0,0,0);
    const hipW=Math.max(.1,(hip?.y||1)*body.scale.y);d.applyQuaternion(wq.invert()).divideScalar(Math.max(dt,1e-3)*hipW);
    const k=Math.min(1,dt*8),vx=seen.vx+(d.x-seen.vx)*k,vz=seen.vz+(d.z-seen.vz)*k;
    if(dt>0){const ka=1-Math.exp(-4*dt);seen.ax+=((vx-seen.vx)/dt-seen.ax)*ka;seen.az+=((vz-seen.vz)/dt-seen.az)*ka;}seen.vx=vx;seen.vz=vz;
    let dy=yaw-seen.yaw;dy-=Math.round(dy/(Math.PI*2))*Math.PI*2;seen.yaw=yaw;if(dt>0)seen.yawRate+=(T.MathUtils.clamp(dy/dt,-6,6)-seen.yawRate)*k;
    const qs=Math.hypot(vx,vz);if(qs>.3){seen.dx=vx;seen.dz=vz;}seen.speed=qs*hipW;
    seen.idle+=dt;seen.hunch+=((sunk>.2?1:0)-seen.hunch)*Math.min(1,dt*5);
    for(const r of rest){r.bone.quaternion.identity();r.bone.position.copy(r.rest);}
    const db=stride?null:MM?.build(A);
    if(stride)walk(qs,dt);
    else if(!db){// No database (motion-match.js missing): the old idle / walk / run blend on one clock.
     const move=T.MathUtils.smoothstep(seen.speed,.15,.6);A.apply(T,model,[{id:'kIdle',t:seen.idle,loop:true,weight:1-move,blend:'w'},{id:'kWalkF',t:seen.idle,loop:true,weight:move,blend:'w'}]);
    }else{
     if(mm.id){const c=A.clip(mm.id);mm.t+=dt*rateOf(mm.id,qs);if(c?.loop)mm.t%=c.duration;}
     if(mm.prev){const c=A.clip(mm.prev.id);mm.prev.t+=dt*mm.prev.rate;if(c?.loop)mm.prev.t%=c.duration;}
     mm.fade=Math.min(1,mm.fade+dt/.25);mm.next-=dt;mm.held+=dt;
     const c=A.clip(mm.id),ending=mm.id&&!c?.loop&&mm.t>A.duration(mm.id)-.2,startStop=mm.id&&(mm.id==='kIdle')!==(qs<.3);
     if(!mm.id||ending||mm.next<=0&&(mm.held>=.3||startStop)){mm.next=.1;
      const r=MM.search(db,{vx,vz,ax:seen.ax,az:seen.az,dx:seen.dx||vx,dz:seen.dz||vz,yawRate:seen.yawRate},mm.id?{id:mm.id,t:mm.t}:null,ending&&c?.path?{exclude:mm.id}:undefined);
      if(r&&(!r.stay||ending)&&r.id!==mm.id){if(mm.id)mm.prev={id:mm.id,t:mm.t,rate:rateOf(mm.id,qs)};mm.fade=mm.id?0:1;mm.id=r.id;mm.t=r.t;mm.held=0;mm.switches++;}}
     const layers=[];if(mm.prev&&mm.fade<1)layers.push({id:mm.prev.id,t:mm.prev.t,loop:A.clip(mm.prev.id)?.loop,weight:1-mm.fade,blend:'w'});
     if(mm.id)layers.push({id:mm.id,t:mm.t,loop:A.clip(mm.id)?.loop,weight:mm.prev&&mm.fade<1?mm.fade:1,blend:'w'});
     if(mm.fade>=1)mm.prev=null;A.apply(T,model,layers);
    }
    // A head held a little to one side and forward, and a hunch when stunned.
    if(head&&!pose)head.quaternion.premultiply(tmp.setFromAxisAngle(az,.16+Math.sin(t*.37)*.05));
    if(neck&&!pose)neck.quaternion.premultiply(tmp.setFromAxisAngle(ax,.12+seen.hunch*.35));
    if(pose){pose({bone:n=>bones[n]??=mesh.skeleton.getBoneByName(n),seen,dt,t,body,mesh});return;}
    if(spine&&seen.hunch>.01)spine.quaternion.premultiply(tmp.setFromAxisAngle(ax,seen.hunch*.5));
   }
   const bones={},tmpV=new T.Vector3();group.userData.watcherBody='ready';root.requestAnimationFrame(frame);
  }).catch(e=>{group.userData.watcherBody='failed';console.warn('Watcher model unavailable; keeping the stand-in.',e);});
 }
 root.EdenWatcherBody={dress,url:URL};
})(typeof window==='object'?window:globalThis);
