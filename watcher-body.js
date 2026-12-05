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
// It animates itself from how far its group moved since the last frame: idle when still, a long walk, a loping run when
// hunting. While the group sinks (a stun), it hunches. The primitive stand-in stays as the fallback until the model
// arrives, and if it never does.
(function(root){
 const URL='/assets/enemies/watcher.glb?v=1',HEIGHT=3.1;
 const MAP={CC_Base_Hip:'root',CC_Base_Waist:'spine03',CC_Base_Spine01:'spine02',CC_Base_Spine02:'spine01',CC_Base_NeckTwist01:'neck01',CC_Base_Head:'head'};
 for(const [s,c] of [['L','L'],['R','R']])Object.assign(MAP,{[`CC_Base_${s}_Clavicle`]:`clavicle.${c}`,[`CC_Base_${s}_Upperarm`]:`upperarm01.${c}`,[`CC_Base_${s}_Forearm`]:`lowerarm01.${c}`,
  [`CC_Base_${s}_Hand`]:`wrist.${c}`,[`CC_Base_${s}_Mid1`]:`middle1.${c}`,[`CC_Base_${s}_Thigh`]:`upperleg01.${c}`,[`CC_Base_${s}_Calf`]:`lowerleg01.${c}`,[`CC_Base_${s}_Foot`]:`foot.${c}`,[`CC_Base_${s}_ToeBase`]:`toes.${c}`});
 let source=null;
 function fetchModel(){
  const Loader=root.ShowroomGLTFLoader||root.THREE?.GLTFLoader;if(!Loader)return Promise.reject(Error('No glTF loader.'));
  return source??=fetch(URL).then(r=>{if(!r.ok)throw Error('Watcher model HTTP '+r.status);return r.arrayBuffer();}).then(data=>new Loader().parseAsync(data,new root.URL('.',new root.URL(URL,location.href)).href));
 }
 // Identity rest rotations, same skin: every bone sits at its rest position with no rotation, and its bind inverse
 // becomes inverse(new rest world) × old rest world × old bind inverse.
 function flatten(T,scene,mesh){
  scene.updateMatrixWorld(true);const sk=mesh.skeleton,bones=sk.bones;
  const oldRest=bones.map((b,i)=>b.matrixWorld.clone().multiply(sk.boneInverses[i])),pos=bones.map(b=>b.getWorldPosition(new T.Vector3()));
  for(const b of bones){if(MAP[b.name])b.name=MAP[b.name];b.quaternion.identity();b.scale.set(1,1,1);}
  // Parents first: the bone array is not guaranteed to be in hierarchy order.
  const done=new Set(),place=b=>{if(done.has(b))return;done.add(b);const p=b.parent;if(p?.isBone)place(p);
   if(p){p.updateMatrixWorld(true);b.position.copy(p.worldToLocal(pos[bones.indexOf(b)].clone()));}else b.position.copy(pos[bones.indexOf(b)]);b.updateMatrixWorld(true);};
  bones.forEach(place);scene.updateMatrixWorld(true);
  bones.forEach((b,i)=>sk.boneInverses[i].copy(b.matrixWorld).invert().multiply(oldRest[i]));
  return bones.map((b,i)=>({bone:b,rest:b.position.clone(),y:pos[i].y}));
 }
 function dress(T,group,{height=HEIGHT}={}){
  if(!T||!group||group.userData.watcherBody)return;group.userData.watcherBody='loading';
  const fallback=[...group.children];
  root.GardenAnim?.load?.();
  fetchModel().then(gltf=>{
   if(!root.GardenAnim)throw Error('No animation library.');
   // Its own copy of the scene (clone keeps skins bound to their own bones), so two worlds can each have one.
   const scene=root.THREE?.SkeletonUtils?.clone?root.THREE.SkeletonUtils.clone(gltf.scene):gltf.scene;
   let mesh=null;scene.traverse(n=>{if(n.isSkinnedMesh&&!mesh)mesh=n;});if(!mesh)throw Error('Watcher model has no skin.');
   const rest=flatten(T,scene,mesh),hip=rest.find(r=>r.bone.name==='root'),top=Math.max(...rest.map(r=>r.y))+.12;
   scene.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=false;n.frustumCulled=false;n.userData.noHit=true;n.raycast=()=>{};
    const m=n.material;if(m){m.side=T.FrontSide;if(m.color)m.color.multiplyScalar(.82);m.roughness=.62;m.metalness=0;}}});
   const body=new T.Group();body.name='Watcher body';{const k=height/top;body.scale.set(k*.86,k,k*.86);}// thinner than it is tall: Slender's buildbody.add(scene);group.add(body);
   for(const n of fallback)n.visible=false;
   const model={skeleton:mesh.skeleton,userData:{animBindHipY:hip?.y||1}},head=mesh.skeleton.getBoneByName('head'),neck=mesh.skeleton.getBoneByName('neck01'),spine=mesh.skeleton.getBoneByName('spine01');
   const A=root.GardenAnim,last=new T.Vector3(),seen={t:0,speed:0,walk:0,run:0,idle:0,hunch:0,baseY:null};let first=true;
   const natural=(id,fallbackSpeed)=>{const c=A.clip(id);return (c?.vel?Math.hypot(c.vel[0],c.vel[1]):fallbackSpeed)*(hip?.y||1)*body.scale.y;};
   const tmp=new T.Quaternion(),ax=new T.Vector3(1,0,0),az=new T.Vector3(0,0,1);
   function frame(now){
    if(!group.parent){group.userData.watcherBody=null;return;}
    root.requestAnimationFrame(frame);
    if(!group.visible||!A.ready())return;
    const t=now/1000,dt=Math.min(.1,Math.max(0,t-(seen.t||t)));seen.t=t;
    group.getWorldPosition(tmpV);
    if(first){first=false;last.copy(tmpV);return;}
    const moved=Math.hypot(tmpV.x-last.x,tmpV.z-last.z),speed=dt>0&&moved<4?moved/dt:0;
    // The group bobs and sinks by itself (battle-arena.js): a drop of more than 20 cm under its usual height is a stun.
    seen.baseY=seen.baseY==null?tmpV.y:Math.max(tmpV.y,seen.baseY-dt*.6);const sunk=Math.max(0,seen.baseY-tmpV.y);last.copy(tmpV);
    seen.speed+=(speed-seen.speed)*Math.min(1,dt*6);
    const walkV=natural('kWalkF',.9),runV=natural('kRunF',1.9),s=seen.speed,run=T.MathUtils.smoothstep(s,walkV*1.2,runV*.9),move=T.MathUtils.smoothstep(s,.15,.6);
    const rate=T.MathUtils.clamp(s/T.MathUtils.lerp(walkV,runV,run),.55,1.6);
    seen.walk+=dt*rate;seen.run+=dt*rate;seen.idle+=dt;seen.hunch+=((sunk>.2?1:0)-seen.hunch)*Math.min(1,dt*5);
    for(const r of rest){r.bone.quaternion.identity();r.bone.position.copy(r.rest);}
    const has=id=>A.has(id),walk=has('kWalkF')?'kWalkF':'walk',runId=has('kRunF')?'kRunF':walk,idle=has('kIdle')?'kIdle':'idle';
    A.apply(T,model,[{id:idle,t:seen.idle,loop:true,weight:1-move,blend:'w'},{id:walk,t:seen.walk,loop:true,weight:move*(1-run),blend:'w'},{id:runId,t:seen.run,loop:true,weight:move*run,blend:'w'}]);
    // A head held a little to one side and forward, and a hunch when stunned.
    if(head)head.quaternion.premultiply(tmp.setFromAxisAngle(az,.16+Math.sin(t*.37)*.05));
    if(neck)neck.quaternion.premultiply(tmp.setFromAxisAngle(ax,.12+seen.hunch*.35));
    if(spine&&seen.hunch>.01)spine.quaternion.premultiply(tmp.setFromAxisAngle(ax,seen.hunch*.5));
   }
   const tmpV=new T.Vector3();
   group.userData.watcherBody='ready';root.requestAnimationFrame(frame);
  }).catch(e=>{group.userData.watcherBody='failed';console.warn('Watcher model unavailable; keeping the stand-in.',e);});
 }
 root.EdenWatcherBody={dress,url:URL};
})(typeof window==='object'?window:globalThis);
