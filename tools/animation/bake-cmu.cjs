// Offline bake of starts, stops and turns from the CMU motion capture database into the shared library
// (assets/anim/clips.json), for motion matching (motion-match.js). The packs we have only loop; these are the
// transitions between their loops.
//
// Source: the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu; "The data used in this project was obtained
// from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."), BVH conversion by cgspeed,
// FBX conversion by RancidMilk (rancidmilk.itch.io/free-character-animations). Free to use, modify and redistribute;
// not to be sold as animations. The FBX files stay in the git-ignored .anim-work/packs/cmu; only the baked clips are
// committed. CMU's trial descriptions: .anim-work/packs/cmu/index.tsv (from mocap.cs.cmu.edu/search.php).
//
// node tools/animation/bake-cmu.cjs            bake and merge
// node tools/animation/bake-cmu.cjs --analyze  print each take's speed and turn profile and the chosen window
//
// Each take is raw capture (it walks in from somewhere and wanders off), so the window is found from the root's own
// motion: a stop is the second before the root's speed falls under a tenth of its cruise and the moment after; a start
// the moment before it rises over a tenth and the second after; a turn the time round its fastest change of heading.
// The heading (the hips' facing, smoothed over a quarter second so the stride's own twist stays) is taken out of every
// bone, because the game turns the body itself; what the root did instead goes into `path`: per frame [left, forward,
// heading] relative to the clip's first frame (hip heights ×1000, radians ×5000, int16, base64). motion-match.js reads
// it for the clip's trajectory. A short smoothing pass takes out capture jitter.
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const ROOT=path.join(__dirname,'../..'),OUT=path.join(ROOT,'assets/anim/clips.json'),DIR=path.join(ROOT,'.anim-work/packs/cmu/Anims_Only_FBX_V1/FBX');
const THREE=path.join(ROOT,'.anim-work/node_modules/three'),importFile=f=>import(pathToFileURL(f).href);
// [id, take, kind]; kind: stop | start | turnL | turnR | turn180
const TAKES=[
 ['cStopWalk','16_33','stop'],['cStopWalk2','16_34','stop'],['cStopJog','16_08','stop'],['cStopJog2','16_57','stop'],['cStopJog3','104_09','stop'],
 ['cStopRun','104_56','stop'],
 ['cStartWalk','16_31','start'],['cStartWalk2','16_32','start'],['cStartWalk3','69_01','start'],['cStartJog','104_06','start'],['cStartJog2','104_08','start'],['cStartRun','104_53','start'],['cStartRun2','143_03','start'],
 ['cTurnWalkL','16_17','turnL'],['cTurnWalkR','16_19','turnR'],['cTurnJogL','16_41','turnL'],['cTurnJogR','16_43','turnR'],['cTurnRunL','16_51','turnL'],['cTurnRunR','16_53','turnR'],
 ['cTurnWalk180','47_01','turn180']];
const analyze=process.argv.includes('--analyze');
(async()=>{
 const T=await importFile(path.join(THREE,'build/three.module.js'));
 const {FBXLoader}=await importFile(path.join(THREE,'examples/jsm/loaders/FBXLoader.js'));
 const {createBaker}=await importFile(path.join(__dirname,'bake-core.mjs'));
 const {mergeLibrary}=await importFile(path.join(__dirname,'mixamo-postprocess.mjs'));
 const load=async file=>{const b=fs.readFileSync(file);return new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),path.dirname(file)+'/');};
 const file=take=>path.join(DIR,take+'.fbx');for(const [,take] of TAKES)if(!fs.existsSync(file(take)))throw Error('Missing source: '+file(take));
 // The root's track in our axes (x = left, z = forward at rest) at 30 fps: position and heading.
 const track=async take=>{
  const sc=await load(file(take)),by=new Map();sc.traverse(o=>by.set(o.name.toLowerCase(),o));sc.updateMatrixWorld(true);
  const W=n=>by.get(n).getWorldPosition(new T.Vector3()),Q=n=>by.get(n).getWorldQuaternion(new T.Quaternion());
  const up=W('head').sub(W('hip')).normalize(),left=W('lshldr').sub(W('rshldr'));left.addScaledVector(up,-left.dot(up)).normalize();const fwd=new T.Vector3().crossVectors(left,up).normalize();
  const Mq=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(left,up,fwd)),Mi=Mq.clone().invert(),rest=Q('hip').invert();
  const hipH=W('hip').applyQuaternion(Mi).y-Math.min(W('lfoot').applyQuaternion(Mi).y,W('rfoot').applyQuaternion(Mi).y)+.04*W('hip').distanceTo(W('head'));
  const clip=sc.animations[0],mixer=new T.AnimationMixer(sc),act=mixer.clipAction(clip);act.setLoop(T.LoopOnce,1);act.clampWhenFinished=true;act.play();
  const n=Math.floor(clip.duration*30)+1,pos=[],raw=[];let prev=null,acc=0;
  for(let f=0;f<n;f++){mixer.setTime(Math.min(clip.duration,f/30));sc.updateMatrixWorld(true);
   const p=W('hip').applyQuaternion(Mi);pos.push([p.x/hipH,p.z/hipH]);
   // Facing: the hips' forward (rest forward turned by the change since rest), flattened.
   const d=Mi.clone().multiply(Q('hip')).multiply(rest).multiply(Mq),f3=new T.Vector3(0,0,1).applyQuaternion(d);const yaw=Math.atan2(f3.x,f3.z);
   if(prev!==null){let dy=yaw-prev;dy=Math.atan2(Math.sin(dy),Math.cos(dy));acc+=dy;}else acc=yaw;prev=yaw;raw.push(acc);}
  const half=4,heading=raw.map((_,f)=>{let s=0,k=0;for(let j=-half;j<=half;j++){const i=Math.min(n-1,Math.max(0,f+j));s+=raw[i];k++;}return s/k;});
  const speed=pos.map((_,f)=>{const a=pos[Math.max(0,f-2)],b=pos[Math.min(n-1,f+2)],dt=(Math.min(n-1,f+2)-Math.max(0,f-2))/30;return Math.hypot(b[0]-a[0],b[1]-a[1])/dt;});
  const turn=heading.map((_,f)=>{const a=heading[Math.max(0,f-3)],b=heading[Math.min(n-1,f+3)];return (b-a)/((Math.min(n-1,f+3)-Math.max(0,f-3))/30);});
  return {n,pos,heading,speed,turn,duration:clip.duration,hipH};
 };
 const window=(t,kind)=>{const {n,speed,turn,heading}=t,sorted=[...speed].sort((a,b)=>a-b),cruise=sorted[Math.floor(n*.9)],low=cruise*.1;
  if(kind==='stop'){let last=-1;for(let f=0;f<n;f++)if(speed[f]>cruise*.6)last=f;let end=last;while(end<n-1&&speed[end]>low)end++;return [Math.max(0,end-36),Math.min(n-1,end+20)];}
  if(kind==='start'){let first=0;while(first<n-1&&speed[first]<cruise*.6)first++;let s=first;while(s>0&&speed[s]>low)s--;return [Math.max(0,s-10),Math.min(n-1,s+36)];}
  const sign=kind==='turnR'?-1:1;let best=0,bv=-1e9;for(let f=0;f<n;f++){const v=kind==='turn180'?Math.abs(turn[f]):turn[f]*sign;if(v>bv){bv=v;best=f;}}
  // Out to where the turn has settled: the heading within 0.15 rad of where it ends up.
  let a=best,b=best;const span=kind==='turn180'?60:30;a=Math.max(0,best-span);b=Math.min(n-1,best+span);return [a,b];};
 const tracks=new Map();for(const [,take] of TAKES)if(!tracks.has(take))tracks.set(take,await track(take));
 const plan=TAKES.map(([id,take,kind])=>{const t=tracks.get(take),[a,b]=window(t,kind);return {id,take,kind,a,b,t};});
 for(const p of plan){const {t,a,b}=p,cr=[...t.speed].sort((x,y)=>x-y)[Math.floor(t.n*.9)];
  console.log(p.id.padEnd(14),p.take.padEnd(7),p.kind.padEnd(8),`frames ${a}-${b} of ${t.n}`,`cruise ${cr.toFixed(2)} hh/s`,`speed ${t.speed[a].toFixed(2)}→${t.speed[b].toFixed(2)}`,`turned ${(t.heading[b]-t.heading[a]).toFixed(2)} rad`);}
 if(analyze)return;
 // Bake each window, then take the heading out and add the path.
 const bake=createBaker(T,load);
 const baked=await bake(plan.map(p=>({id:p.id,src:'cmu',url:file(p.take),clip:null,loop:false,startTime:p.a/30,maxDur:(p.b-p.a)/30})),{},30);
 const dec=s=>{const b=Buffer.from(s,'base64');return new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));},enc=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
 const B=baked.bones.length,qa=new T.Quaternion(),qb=new T.Quaternion(),yq=new T.Quaternion(),Y=new T.Vector3(0,1,0);
 for(const p of plan){const c=baked.clips[p.id],q=dec(c.q),n=c.n,{t,a}=p;
  const h0=t.heading[a],p0=t.pos[a],pth=new Int16Array(n*3);
  for(let f=0;f<n;f++){const g=Math.min(t.n-1,a+f),h=t.heading[g];yq.setFromAxisAngle(Y,-h);
   for(let i=0;i<B;i++){const o=(f*B+i)*4;qa.set(q[o]/32767,q[o+1]/32767,q[o+2]/32767,q[o+3]/32767).normalize().premultiply(yq);if(qa.w<0)qa.set(-qa.x,-qa.y,-qa.z,-qa.w);q.set([qa.x,qa.y,qa.z,qa.w].map(v=>Math.round(v*32767)),o);}
   const dx=t.pos[g][0]-p0[0],dz=t.pos[g][1]-p0[1],c0=Math.cos(-h0),s0=Math.sin(-h0),x=dx*c0+dz*s0,z=-dx*s0+dz*c0;
   const v=[x*1000,z*1000,(h-h0)*5000].map(Math.round);if(v.some(u=>Math.abs(u)>32767))throw Error('Path out of range in '+p.id);pth.set(v,f*3);}
  // Jitter: each frame becomes the normalised mean of itself and its neighbours (twice).
  for(let pass=0;pass<2;pass++){const src=Int16Array.from(q);for(let f=1;f<n-1;f++)for(let i=0;i<B;i++){const o=(f*B+i)*4,m=[0,0,0,0];
   for(const g of [f-1,f,f+1]){const r=(g*B+i)*4;const s=(src[r]*src[o]+src[r+1]*src[o+1]+src[r+2]*src[o+2]+src[r+3]*src[o+3])<0?-1:1;for(let k=0;k<4;k++)m[k]+=s*src[r+k]*(g===f?2:1);}
   const l=Math.hypot(...m)||1;q.set(m.map(v=>Math.round(v/l*32767)),o);}}
  baked.clips[p.id]={...c,q:enc(q),path:enc(pth),rootMotion:'path',kind:p.kind,take:p.take};}
 const lib=JSON.parse(fs.readFileSync(OUT,'utf8')),merged=mergeLibrary(lib,baked);fs.writeFileSync(OUT,JSON.stringify(merged));
 const sha=require('node:crypto').createHash('sha256').update(fs.readFileSync(OUT)).digest('hex');
 const mf=path.join(ROOT,'assets/anim/mixamo-manifest.json'),m=JSON.parse(fs.readFileSync(mf,'utf8'));m.runtimeSha256=sha;fs.writeFileSync(mf,JSON.stringify(m,null,2)+'\n');
 const cf=path.join(ROOT,'assets/anim/CREDITS.txt');fs.writeFileSync(cf,fs.readFileSync(cf,'utf8').replace(/animation library — \d+ clips/,'animation library — '+Object.keys(merged.clips).length+' clips').replace(/Runtime clips\.json SHA-256: [a-f0-9]+/,'Runtime clips.json SHA-256: '+sha));
 console.log('library',Object.keys(merged.clips).length,'clips,',(fs.statSync(OUT).size/1e6).toFixed(2),'MB');
})().catch(e=>{console.error('CMU bake failed:',e.stack||e.message);process.exitCode=1;});
