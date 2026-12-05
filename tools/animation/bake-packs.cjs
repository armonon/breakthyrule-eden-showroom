// Offline bake of the free motion packs into the shared library (assets/anim/clips.json), next to bake-mixamo.cjs.
// Sources live in .anim-work/packs (git-ignored: the packs' licences allow shipping them inside the game, not
// redistributing the files), see assets/anim/CREDITS.txt:
//   kevin/   Kevin Iglesias, Human Basic Motions FREE (8-way walk and run, 5-way sprint, turns, jump phases, idle)
//   humane/  Humane Basics (Mixamo motions: hit reactions, a death)
// npm install --prefix .anim-work three@0.158.0 --no-audit --no-fund
// node tools/animation/bake-packs.cjs
// Every locomotion loop is baked in place; its root-motion twin is measured for the velocity it travels at (`vel`,
// [left, forward] in hip heights per second), which character-motion.js and motion-matching.js use to pick clips.
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const ROOT=path.join(__dirname,'../..'),OUT=path.join(ROOT,'assets/anim/clips.json'),P=path.join(ROOT,'.anim-work/packs');
const THREE=path.join(ROOT,'.anim-work/node_modules/three'),importFile=f=>import(pathToFileURL(f).href);
const K=P+'/kevin/Animations/Male/Movement/',KM=P+'/kevin/Models/HumanM_Model.fbx';
const DIRS=[['F','Forward'],['FL','ForwardLeft'],['FR','ForwardRight'],['L','Left'],['R','Right'],['B','Backward'],['BL','BackwardLeft'],['BR','BackwardRight']];
const jobs=[];
for(const [gait,folder,dirs] of [['Walk','Walk',DIRS],['Run','Run',DIRS],['Sprint','Sprint',DIRS.slice(0,5)]])
 for(const [d,name] of dirs)jobs.push({id:`k${gait}${d}`,src:'ki',file:`${K}${folder}/HumanM@${gait}01_${name}.fbx`,rm:`${K}${folder}/RootMotion/HumanM@${gait}01_${name} [RM].fbx`,loop:true,policy:'cycle'});
jobs.push({id:'kTurnL',src:'ki',file:K+'Turn/HumanM@Turn01_Left.fbx',policy:'body',turn:true},{id:'kTurnR',src:'ki',file:K+'Turn/HumanM@Turn01_Right.fbx',policy:'body',turn:true},
 {id:'kJumpStart',src:'ki',file:K+'Jump/HumanM@Jump01 - Begin.fbx',policy:'body'},{id:'kJumpLand',src:'ki',file:K+'Jump/HumanM@Jump01 - Land.fbx',policy:'body'},
 {id:'kFall',src:'ki',file:K+'Jump/HumanM@Fall01.fbx',loop:true,policy:'cycle'},
 {id:'kIdle',src:'ki',file:P+'/kevin/Animations/Male/Idles/HumanM@Idle01.fbx',loop:true,policy:'cycle'},
 {id:'hitPunched',src:'mixamoH',file:P+'/humane/Get_Punched_1.fbx',policy:'body'},{id:'hitKicked',src:'mixamoH',file:P+'/humane/Get_Kicked.fbx',policy:'body'},
 {id:'deathB',src:'mixamoH',file:P+'/humane/Death.fbx',policy:'body'});
(async()=>{
 const T=await importFile(path.join(THREE,'build/three.module.js'));
 const {FBXLoader}=await importFile(path.join(THREE,'examples/jsm/loaders/FBXLoader.js'));
 const {createBaker}=await importFile(path.join(__dirname,'bake-core.mjs'));
 const {processClip,mergeLibrary}=await importFile(path.join(__dirname,'mixamo-postprocess.mjs'));
 const load=async file=>{const b=fs.readFileSync(file);return new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),path.dirname(file)+'/');};
 for(const j of jobs)for(const f of [j.file,j.rm].filter(Boolean))if(!fs.existsSync(f))throw Error('Missing source: '+f);
 const bake=createBaker(T,load),list=jobs.map(j=>({id:j.id,src:j.src,url:j.file,clip:null,loop:!!j.loop}));
 const baked=await bake(list,{ki:KM},30);
 // Velocity from the root-motion twins: the hip's travel over the clip, in our axes (left, forward), in hip heights per second.
 const velocity=async file=>{const sc=await load(file),by=new Map();sc.traverse(o=>{if(o.isBone)by.set(o.name,o);});
  sc.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.pose();});sc.updateMatrixWorld(true);const W=n=>by.get(n).getWorldPosition(new T.Vector3());
  const up=W('B-head').sub(W('B-hips')).normalize(),left=W('B-upperArmL').sub(W('B-upperArmR'));left.addScaledVector(up,-left.dot(up)).normalize();const fwd=new T.Vector3().crossVectors(left,up);
  const hipH=W('B-hips').sub(W('B-footL')).dot(up)+.08;
  const clip=sc.animations[0],mixer=new T.AnimationMixer(sc),act=mixer.clipAction(clip);act.setLoop(T.LoopOnce,1);act.clampWhenFinished=true;act.play();
  mixer.setTime(0);sc.updateMatrixWorld(true);const a=W('B-hips');mixer.setTime(clip.duration);sc.updateMatrixWorld(true);const d=W('B-hips').sub(a);
  return [+(d.dot(left)/hipH/clip.duration).toFixed(3),+(d.dot(fwd)/hipH/clip.duration).toFixed(3)];};
 const dec=s=>{const b=Buffer.from(s,'base64');return new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));};
 // Turns in place: the game turns the body itself, so the clip's own turn (the hips' twist about the vertical) is taken out
 // of every bone (the in-place version has little or none), leaving the stepping; `turn` (radians, + to the left) is the
 // authored quarter turn.
 const unturn=c=>{const q=dec(c.q),B=baked.bones.length,tw=new T.Quaternion(),b=new T.Quaternion();let first=null,last=0,prev=null,acc=0;
  for(let f=0;f<c.n;f++){const r=(f*B)*4;tw.set(0,q[r+1]/32767,0,q[r+3]/32767).normalize();let yaw=2*Math.atan2(tw.y,tw.w);if(prev!==null){let d=yaw-prev;d=Math.atan2(Math.sin(d),Math.cos(d));acc+=d;}prev=yaw;if(first===null)first=acc;last=acc;
   const inv=tw.clone().invert();for(let i=0;i<B;i++){const p=(f*B+i)*4;b.set(q[p]/32767,q[p+1]/32767,q[p+2]/32767,q[p+3]/32767).normalize().premultiply(inv);if(b.w<0)b.set(-b.x,-b.y,-b.z,-b.w);q.set([b.x,b.y,b.z,b.w].map(v=>Math.round(v*32767)),p);}}
  return {...c,q:Buffer.from(q.buffer,q.byteOffset,q.byteLength).toString('base64'),turn:+(last-first).toFixed(3)};};
 for(const j of jobs){let c=processClip(T,baked.clips[j.id],j.policy,baked.bones.length);if(j.rm)c={...c,vel:await velocity(j.rm)};if(j.turn){c=unturn(c);c.turn=j.id==='kTurnL'?1.571:-1.571;/* authored as quarter turns; the in-place version carries none of it */}baked.clips[j.id]=c;}
 const lib=JSON.parse(fs.readFileSync(OUT,'utf8')),merged=mergeLibrary(lib,baked);
 fs.writeFileSync(OUT,JSON.stringify(merged));
 // The library's hash lives in the Mixamo manifest and the credits; keep both in step with this write.
 const sha=require('node:crypto').createHash('sha256').update(fs.readFileSync(OUT)).digest('hex');
 const mf=path.join(ROOT,'assets/anim/mixamo-manifest.json'),m=JSON.parse(fs.readFileSync(mf,'utf8'));m.runtimeSha256=sha;fs.writeFileSync(mf,JSON.stringify(m,null,2)+'\n');
 const cf=path.join(ROOT,'assets/anim/CREDITS.txt');fs.writeFileSync(cf,fs.readFileSync(cf,'utf8').replace(/animation library — \d+ clips/,'animation library — '+Object.keys(merged.clips).length+' clips').replace(/Runtime clips\.json SHA-256: [a-f0-9]+/,'Runtime clips.json SHA-256: '+sha));
 for(const j of jobs){const c=baked.clips[j.id];console.log(j.id.padEnd(12),c.duration+'s',c.n+'f',c.vel?'vel '+c.vel.join(','):'',c.turn!=null?'turn '+c.turn:'',c.phase0);}
 console.log('library',Object.keys(merged.clips).length,'clips,',(fs.statSync(OUT).size/1e6).toFixed(2),'MB');
})().catch(e=>{console.error('Pack bake failed:',e.stack||e.message);process.exitCode=1;});
