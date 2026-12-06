// Offline bake of the zombie locomotion set from the 100STYLE motion capture dataset into the shared library
// (assets/anim/clips.json): zombie walk and run forwards, backwards and sidestepping both ways, and a zombie idle.
// battle-enemies.js gives the zombies `gait.set:'z'`, and character-motion.js plays these in place of the people's
// directional loops that motion matching (motion-match.js) picks.
//
// Source: 100STYLE (Ian Mason, Sebastian Starke, Taku Komura, "Real-Time Style Modelling of Human Locomotion via
// Feature-Wise Transformations and Local Motion Phases", 2022; ianxmason.github.io/100style), CC BY 4.0. The style
// "Zombie": Zombie_FW / FR / BW / BR / SW / SR / ID.bvh, downloaded one by one into the git-ignored
// .anim-work/packs/100style; only the baked clips are committed. Credited in assets/anim/CREDITS.txt.
//
// node tools/animation/bake-100style.cjs            bake and merge
// node tools/animation/bake-100style.cjs --analyze  print each chosen loop
//
// Every file is one long take (the actor crosses the stage, turns round, crosses back). For each clip the bake looks
// for a stretch of steady travel the expected way (straight, at an even speed), and inside it the window of about one
// stride cycle whose first and last poses match best, so the loop closes on itself. The heading drift over the window
// is taken out (the game turns the body), the seam is eased shut and the hip's height drift removed (processClip
// 'cycle'), and the travel is measured as `vel` ([left, forward] in hip heights per second).
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const ROOT=path.join(__dirname,'../..'),OUT=path.join(ROOT,'assets/anim/clips.json'),DIR=path.join(ROOT,'.anim-work/packs/100style');
const THREE=path.join(ROOT,'.anim-work/node_modules/three'),importFile=f=>import(pathToFileURL(f).href);
// [id, file, travel: F | B | L | R | idle, cycle length range in seconds]
const CLIPS=[['zWalkF','Zombie_FW','F',[.5,1.8]],['zWalkB','Zombie_BW','B',[.8,1.8]],['zWalkL','Zombie_SW','L',[.8,1.8]],['zWalkR','Zombie_SW','R',[.8,1.8]],
 ['zRunF','Zombie_FR','F',[.3,1.2]],['zRunB','Zombie_BR','B',[.3,1.2]],['zRunL','Zombie_SR','L',[.3,1.2]],['zRunR','Zombie_SR','R',[.3,1.2]],['zIdle','Zombie_ID','idle',[2.5,4.5]]];
const analyze=process.argv.includes('--analyze'),FPS=30;
(async()=>{
 const T=await importFile(path.join(THREE,'build/three.module.js'));
 const {BVHLoader}=await importFile(path.join(THREE,'examples/jsm/loaders/BVHLoader.js'));
 const {createBaker}=await importFile(path.join(__dirname,'bake-core.mjs'));
 const {processClip,mergeLibrary}=await importFile(path.join(__dirname,'mixamo-postprocess.mjs'));
 const cache=new Map();
 const load=async file=>{if(cache.has(file))return cache.get(file);const r=new BVHLoader().parse(fs.readFileSync(file,'utf8')),g=new T.Group();g.add(r.skeleton.bones[0]);g.animations=[r.clip];g.userData.rest=r.skeleton.bones.map(b=>b.quaternion.clone());cache.set(file,g);return g;};
 const file=name=>path.join(DIR,name+'.bvh');for(const [,f] of CLIPS)if(!fs.existsSync(file(f)))throw Error('Missing source: '+file(f));
 // The take at 30 fps: hip position and heading in our axes (x = left, z = forward at rest), and each bone's local
 // rotation (for comparing poses: below the hips they do not depend on where the actor faces).
 const tracks=new Map();
 const track=async name=>{if(tracks.has(name))return tracks.get(name);
  const sc=await load(file(name)),by=new Map();sc.traverse(o=>by.set(o.name,o));sc.updateMatrixWorld(true);
  const W=n=>by.get(n).getWorldPosition(new T.Vector3()),Q=n=>by.get(n).getWorldQuaternion(new T.Quaternion());
  const up=W('Head').sub(W('Hips')).normalize(),left=W('LeftShoulder').sub(W('RightShoulder'));left.addScaledVector(up,-left.dot(up)).normalize();const fwd=new T.Vector3().crossVectors(left,up).normalize();
  const Mq=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(left,up,fwd)),Mi=Mq.clone().invert(),rest=Q('Hips').invert();
  const hipH=W('Hips').applyQuaternion(Mi).y-Math.min(W('LeftAnkle').applyQuaternion(Mi).y,W('RightAnkle').applyQuaternion(Mi).y)+.04*W('Hips').distanceTo(W('Head'));
  const bones=[];sc.traverse(o=>{if(o.isBone&&o.name!=='ENDSITE'&&o.name!=='Hips')bones.push(o);});
  const clip=sc.animations[0],mixer=new T.AnimationMixer(sc),act=mixer.clipAction(clip);act.setLoop(T.LoopOnce,1);act.clampWhenFinished=true;act.play();
  const n=Math.floor(clip.duration*FPS)+1,pos=[],raw=[],local=[],hipY=[],feetW=[];let prev=null,acc=0;
  for(let f=0;f<n;f++){mixer.setTime(Math.min(clip.duration,f/FPS));sc.updateMatrixWorld(true);
   const p=W('Hips').applyQuaternion(Mi);pos.push([p.x/hipH,p.z/hipH]);hipY.push(p.y/hipH);{const d=W('LeftAnkle').sub(W('RightAnkle')).applyQuaternion(Mi);feetW.push([d.x/hipH,d.z/hipH]);}
   const d=Mi.clone().multiply(Q('Hips')).multiply(rest).multiply(Mq),f3=new T.Vector3(0,0,1).applyQuaternion(d);const yaw=Math.atan2(f3.x,f3.z);
   if(prev!==null){let dy=yaw-prev;dy=Math.atan2(Math.sin(dy),Math.cos(dy));acc+=dy;}else acc=yaw;prev=yaw;raw.push(acc);
   const l=new Float32Array(bones.length*4);bones.forEach((b,i)=>b.quaternion.toArray(l,i*4));local.push(l);}
  mixer.stopAllAction();mixer.uncacheRoot(sc);sc.traverse(o=>{if(o.isBone)o.quaternion.identity();});// back to the BVH's zero pose, the rest the bake measures
  const half=8,heading=raw.map((_,f)=>{let s=0,k=0;for(let j=-half;j<=half;j++){s+=raw[Math.min(n-1,Math.max(0,f+j))];k++;}return s/k;});
  // Velocity over ±0.25 s, turned into the body's own frame (x = left, z = forward).
  const vel=pos.map((_,f)=>{const a=Math.max(0,f-8),b=Math.min(n-1,f+8),dt=(b-a)/FPS,dx=(pos[b][0]-pos[a][0])/dt,dz=(pos[b][1]-pos[a][1])/dt,h=-heading[f],c=Math.cos(h),s=Math.sin(h);return [dx*c+dz*s,-dx*s+dz*c];});
  const turn=heading.map((_,f)=>{const a=Math.max(0,f-6),b=Math.min(n-1,f+6);return (heading[b]-heading[a])/((b-a)/FPS);});
  // Left ankle minus right ankle in the body's own frame: one full stride brings it back where it was.
  const feet=feetW.map((d,f)=>{const h=-heading[f],c=Math.cos(h),s=Math.sin(h);return [d[0]*c+d[1]*s,-d[0]*s+d[1]*c];});
  const t={n,pos,heading,vel,turn,local,hipY,hipH,feet,boneCount:bones.length};tracks.set(name,t);return t;
 };
 const poseDiff=(t,a,b)=>{const A=t.local[a],B=t.local[b];let s=0;for(let i=0;i<t.boneCount;i++){const o=i*4,d=Math.abs(A[o]*B[o]+A[o+1]*B[o+1]+A[o+2]*B[o+2]+A[o+3]*B[o+3]);s+=1-Math.min(1,d);}return s+Math.abs(t.hipY[a]-t.hipY[b])*.5+Math.hypot(t.feet[a][0]-t.feet[b][0],t.feet[a][1]-t.feet[b][1]);};
 const plan=[];
 for(const [id,name,dir,[lo,hi]] of CLIPS){const t=await track(name),{n}=t;
  // A sidestep goes in pulses (step, draw the other foot in): judge it on the velocity averaged over most of a stride.
  const side=dir==='L'||dir==='R',w=side?24:dir==='idle'?0:12,avg=(arr,f)=>{if(!w)return arr[f];const a=Math.max(0,f-w),b=Math.min(n-1,f+w);let x=0,z=0;for(let g=a;g<=b;g++){x+=arr[g][0];z+=arr[g][1];}return [x/(b-a+1),z/(b-a+1)];};
  const vel=t.vel.map((_,f)=>avg(t.vel,f)),turn=w?t.turn.map((_,f)=>{const a=Math.max(0,f-w),b=Math.min(n-1,f+w);return (t.heading[b]-t.heading[a])/((b-a)/FPS);}):t.turn;
  const along=f=>dir==='F'?vel[f][1]:dir==='B'?-vel[f][1]:dir==='L'?vel[f][0]:dir==='R'?-vel[f][0]:0,across=f=>dir==='F'||dir==='B'?Math.abs(vel[f][0]):Math.abs(vel[f][1]);
  // Steady: travelling the expected way at 75-125% of the take's typical speed that way, hardly turning (for the idle:
  // hardly moving at all).
  let ok,typical=0;
  if(dir==='idle')ok=f=>Math.hypot(...vel[f])<.12&&Math.abs(turn[f])<.3;
  else{const sp=[];for(let f=0;f<n;f++)if(along(f)>.15)sp.push(along(f));sp.sort((a,b)=>a-b);typical=sp[Math.floor(sp.length*.5)]||0;
   /* a zombie's sidestep drifts forwards as it shuffles */ok=f=>{const v=along(f);return v>typical*(side?.65:.75)&&v<typical*(side?1.4:1.25)&&across(f)<typical*(side?.9:.45)&&Math.abs(turn[f])<(side?.4:.35);};}
  // The stride period: the lag (within the clip's range) at which the feet come back to where they were, over the
  // steady frames; the shortest lag within a fifth of the best, so two strides never pass for one.
  let L0=Math.round(lo*FPS),L1=Math.round(hi*FPS);
  if(dir!=='idle'){const err=[];for(let L=L0;L<=L1;L++){let e2=0,k=0;for(let f=0;f+L<n;f+=2)if(along(f)>typical*.5&&along(f+L)>typical*.5){const a=t.feet[f],b=t.feet[f+L];e2+=(a[0]-b[0])**2+(a[1]-b[1])**2;k++;}err.push(k>10?e2/k:Infinity);}
   const m=Math.min(...err),P=L0+err.findIndex(v=>v<=m*1.2+1e-6);if(process.env.DEBUG_STY)console.log(id,'period',P,err.map(v=>v.toFixed(3)).join(' '));L0=Math.max(L0,P-2);L1=Math.min(L1,P+2);}
  let best=null;
  for(let s=10;s<n-L0-10;s+=2){if(!ok(s))continue;
   for(let e=s+L0;e<=Math.min(n-10,s+L1);e++){if(!ok(e))continue;
    // Steady across the window (all of it walking forwards or back; four frames in five of a sidestep, which
    // wavers), and the loop closing: first and last pose alike.
    const c=poseDiff(t,s,e);if(!best||c<best.c){let k=0,m=0;for(let f=s;f<=e;f++){m++;if(ok(f))k++;}if(k>=m*.9)best={s,e,c};}}}
  if(!best)throw Error('No steady loop found for '+id);
  const {s,e}=best,dur=(e-s)/FPS,h=t.heading[s],dx=t.pos[e][0]-t.pos[s][0],dz=t.pos[e][1]-t.pos[s][1],c=Math.cos(-h),sn=Math.sin(-h);
  const v=[(dx*c+dz*sn)/dur,(-dx*sn+dz*c)/dur].map(x=>+x.toFixed(3));
  plan.push({id,name,dir,s,e,dur,cost:best.c,vel:dir==='idle'?[0,0]:v,turned:t.heading[e]-t.heading[s]});
  console.log(id.padEnd(8),name.padEnd(11),`frames ${s}-${e} of ${n}`,`${dur.toFixed(2)}s`,`seam ${best.c.toFixed(3)}`,`vel ${v.join(',')} hh/s`,`turned ${(t.heading[e]-t.heading[s]).toFixed(3)} rad`);}
 if(analyze)return;
 const bake=createBaker(T,load);
 const baked=await bake(plan.map(p=>({id:p.id,src:'sty',url:file(p.name),clip:null,loop:true,startTime:p.s/FPS,maxDur:p.dur})),{},FPS);
 const dec=s=>{const b=Buffer.from(s,'base64');return new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));},enc=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64');
 const B=baked.bones.length,qa=new T.Quaternion(),yq=new T.Quaternion(),Y=new T.Vector3(0,1,0);
 for(const p of plan){const c=baked.clips[p.id],q=dec(c.q),n=c.n,t=tracks.get(p.name);
  // Take out the facing: the heading at each frame, less its straight drift across the window, so a loop that ends
  // turned a little does not snap back at the seam.
  const h0=t.heading[p.s],h1=t.heading[p.e];
  for(let f=0;f<n;f++){const g=Math.min(t.n-1,p.s+f),k=f/(n-1),h=h0+(h1-h0)*k;yq.setFromAxisAngle(Y,-h);
   for(let i=0;i<B;i++){const o=(f*B+i)*4;qa.set(q[o]/32767,q[o+1]/32767,q[o+2]/32767,q[o+3]/32767).normalize().premultiply(yq);if(qa.w<0)qa.set(-qa.x,-qa.y,-qa.z,-qa.w);q.set([qa.x,qa.y,qa.z,qa.w].map(v=>Math.round(v*32767)),o);}}
  baked.clips[p.id]={...processClip(T,{...c,q:enc(q)},'cycle',B),vel:p.vel,style:'zombie',take:p.name};}
 const lib=JSON.parse(fs.readFileSync(OUT,'utf8')),merged=mergeLibrary(lib,baked);fs.writeFileSync(OUT,JSON.stringify(merged));
 const sha=require('node:crypto').createHash('sha256').update(fs.readFileSync(OUT)).digest('hex');
 const mf=path.join(ROOT,'assets/anim/mixamo-manifest.json'),m=JSON.parse(fs.readFileSync(mf,'utf8'));m.runtimeSha256=sha;fs.writeFileSync(mf,JSON.stringify(m,null,2)+'\n');
 const cf=path.join(ROOT,'assets/anim/CREDITS.txt');fs.writeFileSync(cf,fs.readFileSync(cf,'utf8').replace(/animation library — \d+ clips/,'animation library — '+Object.keys(merged.clips).length+' clips').replace(/Runtime clips\.json SHA-256: [a-f0-9]+/,'Runtime clips.json SHA-256: '+sha));
 console.log('library',Object.keys(merged.clips).length,'clips,',(fs.statSync(OUT).size/1e6).toFixed(2),'MB');
})().catch(e=>{console.error('100STYLE bake failed:',e.stack||e.message);process.exitCode=1;});
