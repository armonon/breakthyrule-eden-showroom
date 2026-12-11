'use strict';
// Authored animation clips for the shared rig, layered under the procedural motion (character-motion.js).
//
// assets/anim/clips.json combines Quaternius' Universal Animation Libraries (CC0), Microsoft Rocketbox (MIT),
// and Mixamo exports (see assets/anim/CREDITS.txt and tools/animation/README.md). It stores each bone's world rotation relative to the
// source skeleton's rest pose, in the rig's axes (x = the character's left, y = up, z = forward), plus each source
// bone's rest direction. For a given character this file corrects for the difference between those rest directions
// and the character's own (a T-pose arm against an A-pose arm), then turns world rotations into the rig's local
// rotations. character-motion.js blends the result over its procedural pose with body masks, so hands on ledges,
// guns on target, planted feet and ragdolls stay procedural.
// A page that needs only a pose can point root.GardenAnimURL at a smaller library before this loads (the Lab:
// assets/anim/lab-clips.json, tools/lab/bake-lab-clips.mjs).
(function(root){
 let data=null,loading=null;const decoded=new Map();
 const b64=(s,Type)=>{const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Type(u.buffer);};
 function validate(j){
  if(!Array.isArray(j?.bones)||!j.bones.length||j.bones.length>128||new Set(j.bones).size!==j.bones.length||j.bones.some(n=>typeof n!=='string')||!j.sources||!j.clips||!Object.keys(j.clips).length)throw Error('Invalid animation library.');
  const encoded=(s,bytes)=>typeof s==='string'&&s.length===4*Math.ceil(bytes/3)&&/^[A-Za-z0-9+/]*={0,2}$/.test(s)&&s.length/4*3-(s.endsWith('==')?2:s.endsWith('=')?1:0)===bytes;
  for(const source of Object.values(j.sources)){
   if(!source?.dirs||Object.values(source.dirs).some(v=>!Array.isArray(v)||v.length!==3||v.some(n=>!Number.isFinite(n))))throw Error('Invalid animation source directions.');
  }
  for(const [id,c] of Object.entries(j.clips)){
   if(!c||!Object.hasOwn(j.sources,c.src)||!Number.isInteger(c.n)||c.n<2||c.n>36000||!Number.isFinite(c.fps)||c.fps<=0||c.fps>240||!Number.isFinite(c.duration)||c.duration<=0||!encoded(c.q,c.n*j.bones.length*8)||!encoded(c.hip,c.n*2)||c.rootXZ!==undefined&&!encoded(c.rootXZ,c.n*4))throw Error('Invalid animation clip: '+id);
  }
  return j;
 }
 async function request(){
  for(let attempt=0;attempt<2;attempt++){
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
   try{
    const response=await fetch(root.GardenAnimURL||'/assets/anim/clips.json?v=20261206-scratch',{signal:controller.signal});
    if(!response.ok){const error=Error('Animation library HTTP '+response.status);error.retry=response.status>=500||response.status===429;throw error;}
    return validate(await response.json());
   }catch(error){
    if(attempt||!(error.retry||error.name==='AbortError'||error instanceof TypeError))throw error;
   }finally{clearTimeout(timer);}
   await new Promise(resolve=>setTimeout(resolve,750));
  }
 }
 function load(){
  if(data)return Promise.resolve(data);
  loading??=request().then(j=>{data=j;return j;}).catch(e=>{console.warn('Animation clips unavailable; keeping procedural movement.',e);loading=null;});
  return loading;
 }
 // A second library for one part of the game (the basketball court's own motion set), on the same bones. mirror: every
 // clip also gets a twin, id+'~', with left and right swapped. Adding the same clips twice does nothing.
 function add(j,{mirror=false}={}){
  if(!data)return false;validate(j);if(j.bones.join()!==data.bones.join())throw Error('Extra animation library uses other bones.');
  const B=j.bones,swap=n=>n.replace(/\.([LR])$/,(_,s)=>s==='L'?'.R':'.L'),to=B.map(n=>B.indexOf(swap(n)));
  for(const [id,src] of Object.entries(j.sources)){const key='+'+id;data.sources[key]??=src;if(mirror)data.sources[key+'~']??={dirs:Object.fromEntries(Object.entries(src.dirs).map(([n,v])=>[swap(n),[-v[0],v[1],v[2]]]))};}
  for(const [id,c] of Object.entries(j.clips)){if(data.clips[id])continue;data.clips[id]={...c,src:'+'+c.src};if(!mirror)continue;const a=clip(id),q=new Int16Array(a.q.length);
   for(let f=0;f<a.n;f++)for(let i=0;i<B.length;i++){const s=(f*B.length+i)*4,d=(f*B.length+to[i])*4;q[d]=a.q[s];q[d+1]=-a.q[s+1];q[d+2]=-a.q[s+2];q[d+3]=a.q[s+3];}
   const twin={...a,src:'+'+c.src+'~',q,contact:a.contact?.replace(/[12]/g,m=>m==='1'?'2':'1'),travel:a.travel&&[-a.travel[0],a.travel[1]],turn:-(a.turn||0)};data.clips[id+'~']=twin;decoded.set(id+'~',twin);}
  return true;}
 function clip(id){if(!data?.clips[id])return null;let c=decoded.get(id);if(!c){const s=data.clips[id];c={...s,q:b64(s.q,Int16Array),hip:b64(s.hip,Int16Array),...(s.rootXZ?{rootXZ:b64(s.rootXZ,Int16Array)}:{})};decoded.set(id,c);}return c;}
 // Paired actions opt into root translation explicitly; normal movement remains controller-owned.
 // Offsets are in bind-hip-height units, x = character left and z = forward. The caller scales and rotates
 // them into world space, subtracting the starting sample when playing a cropped segment.
 function rootOffset(id,time,out={x:0,z:0}){
  const c=clip(id);out.x=0;out.z=0;if(!c?.rootXZ)return out;
  const f=Math.min(c.n-1,Math.max(0,(Number.isFinite(time)?time:0)*c.fps)),a=Math.floor(f),b=Math.min(c.n-1,a+1),k=f-a;
  out.x=(c.rootXZ[a*2]*(1-k)+c.rootXZ[b*2]*k)/10000;out.z=(c.rootXZ[a*2+1]*(1-k)+c.rootXZ[b*2+1]*k)/10000;return out;
 }
 const MASKS={};
 function masks(){if(MASKS.full)return MASKS;const B=data.bones;
  MASKS.full=B.map(()=>1);
  MASKS.upper=B.map(n=>/^(spine|neck|head|clavicle|upperarm|lowerarm|wrist)/.test(n)?1:0);
  MASKS.torso=B.map(n=>/^(spine|neck|head)/.test(n)?1:0);
  MASKS.arms=B.map(n=>/^(clavicle|upperarm|lowerarm|wrist)/.test(n)?1:0);
  return MASKS;}

 // Per character: the rig bones in clip order, their mapped parents and the rest-direction corrections per source.
 function rig(T,model){
  if(model.userData?.animRig)return model.userData.animRig;
  const bone=n=>model.skeleton.getBoneByName(n),B=data.bones,bones=B.map(bone),set=new Set(bones.filter(Boolean));
  const parent=bones.map(b=>{let p=b?.parent;while(p&&!set.has(p)&&p.isBone)p=p.parent;return p&&set.has(p)?bones.indexOf(p):-1;});
  // Our rest direction: towards the child the bake used (in rest every rig bone is unrotated, so local = world axes).
  const CH={root:'spine03',spine03:'spine02',spine02:'spine01',spine01:'neck01',neck01:'head'};for(const s of 'LR')Object.assign(CH,{[`clavicle.${s}`]:`upperarm01.${s}`,[`upperarm01.${s}`]:`lowerarm01.${s}`,[`lowerarm01.${s}`]:`wrist.${s}`,[`wrist.${s}`]:`middle1.${s}`,[`upperleg01.${s}`]:`lowerleg01.${s}`,[`lowerleg01.${s}`]:`foot.${s}`,[`foot.${s}`]:`toes.${s}`});
  // Retarget from immutable bind inverses. First use can happen during a bob,
  // jump or restored pose; current bone positions are not the bind pose then.
  const worldRest=new Map();const wr=b=>{if(!b)return new T.Vector3();if(worldRest.has(b))return worldRest.get(b);const i=model.skeleton.bones.indexOf(b),inverse=model.skeleton.boneInverses[i];const v=inverse?new T.Vector3().setFromMatrixPosition(inverse.clone().invert()):(b.parent?.isBone?wr(b.parent):new T.Vector3()).clone().add(b.position);worldRest.set(b,v);return v;};
  const ours=B.map((n,i)=>{const b=bones[i],c=CH[n]&&bone(CH[n]);if(!b||!c)return null;const d=wr(c).clone().sub(wr(b));return d.lengthSq()>1e-10?d.normalize():null;});
  const corr={},fix=src=>corr[src]??=B.map((n,i)=>{const s=data.sources[src].dirs[n],o=ours[i];if(!s||!o)return new T.Quaternion();return new T.Quaternion().setFromUnitVectors(o,new T.Vector3(...s));});
  for(const src of Object.keys(data.sources))fix(src);
  const pelvis=bone('root'),r={bones,parent,corr,fix,hipY:model.userData?.animBindHipY??(pelvis?pelvis.position.y:1),pelvis,q:B.map(()=>new T.Quaternion()),l:B.map(()=>new T.Quaternion()),mixed:B.map(()=>new T.Quaternion()),mass:new Float64Array(B.length)};
  model.userData||(model.userData={});model.userData.animRig=r;return r;
 }
 // Pose one clip at time t (seconds): world rotations into r.q, returns the hip offset in metres.
 const tmpA=[0,0,0,0];
 function poseWorld(T,r,c,t,loop=c.loop){
  const n=c.n,f=loop?((t*c.fps)%(n-1)+(n-1))%(n-1):Math.min(n-1,Math.max(0,t*c.fps)),f0=Math.floor(f),f1=Math.min(n-1,f0+1),k=f-f0,B=r.bones.length,corr=r.corr[c.src]||r.fix(c.src);
  for(let i=0;i<B;i++){const a=(f0*B+i)*4,b=(f1*B+i)*4,q=r.q[i];
   q.set(c.q[a]/32767,c.q[a+1]/32767,c.q[a+2]/32767,c.q[a+3]/32767);
   if(k>1e-3){const q2=r.l[i].set(c.q[b]/32767,c.q[b+1]/32767,c.q[b+2]/32767,c.q[b+3]/32767);q.slerp(q2,k);}
   q.normalize().multiply(corr[i]);}
  return ((c.hip[f0]*(1-k)+c.hip[f1]*k)/10000)*r.hipY;
 }
 // Ordinary layers remain ordered overlays. Layers with the same `blend` key form one normalized crossfade:
 // two half-weight traversal poses produce one complete pose, rather than attenuating each other against the gait.
 function apply(T,model,layers){
  if(!data||!layers.length)return;const r=rig(T,model),B=r.bones.length,done=new Set();
  for(const L of layers){
   if(L.blend){
    if(done.has(L.blend))continue;done.add(L.blend);r.mass.fill(0);let hip=0,hipMass=0;
    for(const entry of layers){if(entry.blend!==L.blend||entry.weight<=.001)continue;const c=clip(entry.id);if(!c)continue;
     const h=poseWorld(T,r,c,entry.t,entry.loop),mask=entry.mask||masks().full;
     for(let i=0;i<B;i++){if(!r.bones[i])continue;const weight=entry.weight*mask[i];if(!(weight>0))continue;const parent=r.parent[i];
      const local=parent<0?r.l[i].copy(r.q[i]):r.l[i].copy(r.q[parent]).invert().multiply(r.q[i]);
      const total=r.mass[i]+weight;if(!r.mass[i])r.mixed[i].copy(local);else r.mixed[i].slerp(local,weight/total);r.mass[i]=total;
     }
     hip+=h*entry.weight*mask[0];hipMass+=entry.weight*mask[0];
    }
    for(let i=0;i<B;i++)if(r.bones[i]&&r.mass[i]>0)r.bones[i].quaternion.slerp(r.mixed[i],Math.min(1,r.mass[i]));
    if(r.pelvis&&hipMass>0)r.pelvis.position.y+=hip/Math.max(1,hipMass);
    continue;
   }
   const c=clip(L.id);if(!c||L.weight<=.001)continue;const hip=poseWorld(T,r,c,L.t,L.loop),m=L.mask||masks().full;
   for(let i=0;i<B;i++){const b=r.bones[i];if(!b||!m[i])continue;const p=r.parent[i];
    const local=p<0?r.l[i].copy(r.q[i]):r.l[i].copy(r.q[p]).invert().multiply(r.q[i]);b.quaternion.slerp(local,L.weight*m[i]);}
   if(m[0]&&r.pelvis)r.pelvis.position.y+=hip*L.weight*m[0];
  }
 }
 root.GardenAnim={load,add,ready:()=>!!data,clip,rootOffset,masks:()=>data?masks():null,apply,duration:id=>data?.clips[id]?.duration||0,phase0:id=>data?.clips[id]?.phase0||0,has:id=>!!data&&Object.hasOwn(data.clips,id),bones:()=>data?.bones||null,ids:()=>data?Object.keys(data.clips):[],source:id=>data?.sources[id]||null};
})(window);
