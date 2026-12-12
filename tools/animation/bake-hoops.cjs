// Offline bake of the Orchard Court's own motion set (assets/anim/hoops.json) from the CMU motion capture database:
// real dribbling, spins, feints, drives, pivots, jump shots and defensive slides (subjects 06 and 102). It is kept out of
// the shared clips.json because only the court needs it: hoops-body.js fetches it when a game starts.
//
// Source and terms as in bake-cmu.cjs (mocap.cs.cmu.edu, created with funding from NSF EIA-0196217; FBX conversion by
// RancidMilk). Raw files stay in the git-ignored .anim-work of any Eden checkout: set ANIM_WORK to point at one.
//
//   node tools/animation/bake-hoops.cjs
//
// Per clip: the heading (the hips' facing) is taken out, because the game turns the body itself; loops are closed at the
// frames that match best and eased over the seam; and `contact` marks, per frame, which feet are on the floor (bit 1 left,
// bit 2 right), so the page can pin them there. Left-handed twins are mirrored at run time (GardenAnim.add).
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const ROOT=path.join(__dirname,'../..'),WORK=process.env.ANIM_WORK||[path.join(ROOT,'.anim-work'),path.join(ROOT,'../breakthyrule-eden-showroom/.anim-work')].find(p=>fs.existsSync(path.join(p,'packs/cmu')));
if(!WORK)throw Error('No .anim-work with packs/cmu found; set ANIM_WORK.');
const DIR=path.join(WORK,'packs/cmu/Anims_Only_FBX_V1/FBX'),THREE=path.join(WORK,'node_modules/three'),imp=f=>import(pathToFileURL(f).href);
// [id, take, first frame, last frame (30 fps), loop: [shortest, longest] cycle to look for]
const CLIPS=[
 ['hSpin','102_15',4,31],['hCross','102_31',3,27],['hFeint','102_18',6,32],['hFeint2','102_19',3,29],['hDrive','102_30',8,32],
 ['hLegs','06_13',356,386],['hLegs2','06_13',440,470],['hBehind','06_13',616,646],['hLow','06_13',692,722],['hHesi','06_13',552,584],['hDance','06_13',388,418],['hDance2','06_13',840,880],
 ['hStop','102_24',36,60],['hPivot','102_29',18,48],['hShot','06_15',60,102],['hShot2','06_14',48,94],['hPump','102_20',48,92],['hZig','102_26',34,60],
 ['hStand','06_12',140,235,[24,60]],['hStance','102_24',48,81,[14,30]],['hSlide','102_27',4,40,[12,30]],
 // Second pass (animation): walking the ball up, backing it out, side dribble, and a second defender's stance and slide,
 // so two people guarding never move as one.
 ['hWalk','06_02',60,158,[26,50]],['hBack','06_06',10,98,[24,50]],['hSideD','06_08',20,83,[20,46]],
 ['hStance2','102_25',48,81,[14,30]],['hSlide2','102_28',4,40,[12,30]]];
(async()=>{
 const T=await imp(path.join(THREE,'build/three.module.js')),{FBXLoader}=await imp(path.join(THREE,'examples/jsm/loaders/FBXLoader.js')),{createBaker}=await imp(path.join(__dirname,'bake-core.mjs'));
 const load=async f=>{const b=fs.readFileSync(f);return new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),path.dirname(f)+'/');},file=t=>path.join(DIR,t+'.fbx');
 const track=async take=>{const sc=await load(file(take)),by=new Map();sc.traverse(o=>by.set(o.name.toLowerCase(),o));sc.updateMatrixWorld(true);const W=n=>by.get(n).getWorldPosition(new T.Vector3()),Q=n=>by.get(n).getWorldQuaternion(new T.Quaternion());
  const up=W('head').sub(W('hip')).normalize(),left=W('lshldr').sub(W('rshldr'));left.addScaledVector(up,-left.dot(up)).normalize();const fwd=new T.Vector3().crossVectors(left,up).normalize(),Mq=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(left,up,fwd)),Mi=Mq.clone().invert(),rest=Q('hip').invert();
  const P=n=>W(n).applyQuaternion(Mi),hipH=P('hip').y-Math.min(P('lfoot').y,P('rfoot').y)+.04*W('hip').distanceTo(W('head')),clip=sc.animations[0],mx=new T.AnimationMixer(sc);mx.clipAction(clip).play();
  const n=Math.floor(clip.duration*30),pos=[],feet=[[],[]],raw=[];let prev=null,acc=0;for(let f=0;f<n;f++){mx.setTime(f/30);sc.updateMatrixWorld(true);const h=P('hip');pos.push([h.x/hipH,h.z/hipH]);['lfoot','rfoot'].forEach((b,i)=>{const p=P(b);feet[i].push([p.x/hipH,p.y/hipH,p.z/hipH]);});
   const d=Mi.clone().multiply(Q('hip')).multiply(rest).multiply(Mq),v=new T.Vector3(0,0,1).applyQuaternion(d),y=Math.atan2(v.x,v.z);acc=prev===null?y:acc+Math.atan2(Math.sin(y-prev),Math.cos(y-prev));prev=y;raw.push(acc);}
  const heading=raw.map((_,f)=>{let s=0;for(let j=-4;j<=4;j++)s+=raw[Math.min(n-1,Math.max(1,f+j))];return s/9;});return {n,pos,feet,heading};};
 const tracks=new Map();for(const [,t] of CLIPS)if(!tracks.has(t))tracks.set(t,await track(t));
 const bake=createBaker(T,load),out=await bake(CLIPS.map(([id,take,a,b])=>({id,src:'cmu',url:file(take),clip:null,loop:false,startTime:a/30,maxDur:(b-a)/30})),{},30);
 const dec=s=>{const b=Buffer.from(s,'base64');return new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));},enc=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'),B=out.bones.length,qa=new T.Quaternion(),qb=new T.Quaternion(),yq=new T.Quaternion(),Y=new T.Vector3(0,1,0);
 for(const [id,take,a,b,cycle] of CLIPS){
  const c=out.clips[id],t=tracks.get(take);let q=dec(c.q),hip=dec(c.hip),n=c.n;
  for(let f=0;f<n;f++){yq.setFromAxisAngle(Y,-t.heading[Math.min(t.n-1,a+f)]);for(let i=0;i<B;i++){const o=(f*B+i)*4;qa.set(q[o]/32767,q[o+1]/32767,q[o+2]/32767,q[o+3]/32767).normalize().premultiply(yq);if(qa.w<0)qa.set(-qa.x,-qa.y,-qa.z,-qa.w);q.set([qa.x,qa.y,qa.z,qa.w].map(v=>Math.round(v*32767)),o);}}
  for(let pass=0;pass<2;pass++){const s=Int16Array.from(q);for(let f=1;f<n-1;f++)for(let i=0;i<B;i++){const o=(f*B+i)*4,m=[0,0,0,0];for(const g of [f-1,f,f+1]){const r=(g*B+i)*4,k=(s[r]*s[o]+s[r+1]*s[o+1]+s[r+2]*s[o+2]+s[r+3]*s[o+3])<0?-1:1;for(let j=0;j<4;j++)m[j]+=k*s[r+j]*(g===f?2:1);}const l=Math.hypot(...m)||1;q.set(m.map(v=>Math.round(v/l*32767)),o);}}
  // On the floor: low for this take, and hardly moving over it.
  const low=(i,g)=>{let m=9;for(let j=Math.max(2,g-18);j<=Math.min(t.n-1,g+18);j++)m=Math.min(m,t.feet[i][j][1]);return m;},contact=Array.from({length:n},(_,f)=>[0,1].reduce((m,i)=>{const g=Math.min(t.n-2,Math.max(2,a+f)),p=t.feet[i],v=Math.hypot(p[g+1][0]-p[g-1][0],p[g+1][2]-p[g-1][2])*15;return m|(p[g][1]-low(i,g)<.09&&v<1.3?1<<i:0);},0));
  let s=0,e=n-1;
  if(cycle){let best=1e9;const diff=(f,g)=>{let d=0;for(let i=0;i<B;i++){const x=(f*B+i)*4,y=(g*B+i)*4;d+=1-Math.abs(q[x]*q[y]+q[x+1]*q[y+1]+q[x+2]*q[y+2]+q[x+3]*q[y+3])/32767**2;}return d+Math.abs(hip[f]-hip[g])/4000;};
   for(let f=0;f<n-cycle[0];f++)for(let g=f+cycle[0];g<=Math.min(n-1,f+cycle[1]);g++){let d=diff(f,g);if(f>0&&g<n-1)d=(d+diff(f-1,g-1)+diff(f+1,g+1))/3;else d*=1.3;if(d<best){best=d;s=f;e=g;}}
   const ease=Math.min(6,(e-s)>>1);for(let j=1;j<=ease;j++){const f=e-ease+j,k=j/ease,kk=k*k*(3-2*k)*(j===ease?1:.5+.5*k);const g=s-(ease-j);for(let i=0;i<B;i++){const o=(f*B+i)*4,r=(Math.max(0,j===ease?s:g)*B+i)*4;qa.set(q[o],q[o+1],q[o+2],q[o+3]).normalize();qb.set(q[r],q[r+1],q[r+2],q[r+3]).normalize();qa.slerp(qb,j===ease?1:g<0?0:kk);q.set([qa.x,qa.y,qa.z,qa.w].map(v=>Math.round(v*32767)),o);}hip[f]=Math.round(hip[f]+(hip[Math.max(0,g)]-hip[f])*(g<0?0:kk));}
   console.log(id,'loop',a+s,a+e,'cost',best.toFixed(3));}
  // The game lifts the body off the floor itself, so a captured jump keeps its shape but not its height.
  q=q.slice(s*B*4,(e+1)*B*4);hip=hip.slice(s,e+1);hip=hip.map(v=>Math.min(v,200));n=e-s+1;const ct=contact.slice(s,e+1),p0=t.pos[a+s],p1=t.pos[Math.min(t.n-1,a+e)],h=t.heading[a+s],dx=p1[0]-p0[0],dz=p1[1]-p0[1];
  // How far and which way the capture travelled, in hip heights in its own starting frame: what a loop's speed stands for.
  const travel=[dx*Math.cos(h)-dz*Math.sin(h),dx*Math.sin(h)+dz*Math.cos(h)].map(v=>+v.toFixed(3));
  out.clips[id]={src:'cmu',loop:!!cycle,fps:30,n,duration:+((n-1)/30).toFixed(3),phase0:0,q:enc(q),hip:enc(hip),contact:ct.join(''),travel,turn:+(t.heading[Math.min(t.n-1,a+e)]-h).toFixed(2),take,kind:'hoops'};
  console.log(id.padEnd(8),take,a+s+'-'+(a+e),'n',n,'travel',travel.join(),'turn',out.clips[id].turn,'feet',ct.join(''));}
 const f=path.join(ROOT,'assets/anim/hoops.json');fs.writeFileSync(f,JSON.stringify(out));console.log((fs.statSync(f).size/1e3).toFixed(0)+' kB');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
