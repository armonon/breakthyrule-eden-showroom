'use strict';
// A phone stays a phone in landscape. Share this decision across the renderer,
// scenery and lighting instead of relying on the current canvas width alone.
// Asked about the window as it is, the answer is kept until the window changes: reading innerWidth or a media query makes the
// browser settle the whole page's styles there and then (up to 17 ms on a phone, in the middle of a frame).
const edenProfileOf=function({width=innerWidth,coarse=matchMedia('(pointer:coarse)').matches,dpr=devicePixelRatio}={}){
 const mobile=coarse||width<=760;
 return {mobile,antialias:!mobile,max:Math.min(dpr,mobile?1:1.5),min:mobile?.5:.75,targetFps:mobile?60:null,warmupFrames:mobile?90:240,pressureFrames:mobile?24:1};
};
let edenProfileNow=null;
window.edenRenderProfile=options=>options?edenProfileOf(options):{...(edenProfileNow??=edenProfileOf())};
{const forget=()=>{edenProfileNow=null;};window.addEventListener?.('resize',forget);window.matchMedia?.('(pointer:coarse)').addEventListener?.('change',forget);}
// One engine for Eden, Nu Apple, Beyond Eden and the Free World: the renderer and the sky, sun and fill lights they all
// start from. A change to the base picture belongs here, once, not in the pages.
window.edenCreateRenderer=function(T,{alpha=false,antialias=true,ratio=1,width=innerWidth,height=innerHeight,mobile=false}={}){
 const renderer=new T.WebGLRenderer({alpha,antialias,powerPreference:'high-performance'});
 // Shader error checks read each program's log, which waits for compilation to finish there and then (seconds of
 // freeze entering a world, and a hitch each time a new material appears). ?debug turns them back on.
 renderer.debug.checkShaderErrors=/[?&]debug\b/.test(location.search);
 renderer.setPixelRatio(ratio);renderer.setSize(width,height);
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.AgXToneMapping;renderer.toneMappingExposure=1.5;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 // Phones: three.js shrinks any image texture larger than maxTextureSize as it uploads it. At a phone's 1x drawing
 // ratio a 512 px map is about screen-sized, and every texture here is uncompressed RGBA (about 1.4 MB at 512 px with
 // mips, 5.6 MB at 1024, 22 MB at 2048). Eden alone was ~650 MB of WebGL memory and Beyond Eden ~2 GB, far past what
 // iOS Safari allows a tab; this cap is the largest single saving. Shadow maps are sized separately and unaffected.
 if(mobile)renderer.capabilities.maxTextureSize=Math.min(renderer.capabilities.maxTextureSize,512);
 return renderer;
};
window.edenLightRig=function(T,scene){
 const hemi=new T.HemisphereLight(0xdceffc,0x5a6538,1.35),sun=new T.DirectionalLight(0xffe4ad,3.2),fill=new T.DirectionalLight(0xe4edff,.35);
 sun.position.set(-23,19,-48);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;sun.shadow.bias=-.00015;
 fill.position.set(10,9,18);scene.add(hemi,sun,fill);return {hemi,sun,fill};
};
// The graphics settings, once for every page. `levels`: LOW, MEDIUM, HIGH and PHOTOREAL. `night`: what the body camera
// adds in Nu Apple, by level, and `nightLight` how the baked night is seen there (eden-baked-light.js tune: a moonlit sky
// floor so shapes read about 10 m into an unlit lane, a soft roll-off of bright baked light, lamps that are small sources
// rather than points, and live lamp shadows dimming the baked lamp light too). `day` undoes the night in the garden.
// `shed`: what goes, in order, when frames are late at the lowest resolution. `exposure`: AgX's, by place.
window.edenGraphics={
 levels:{
  // samples: multisampling of the scene target. The temporal filter (TAA) already smooths every edge, and 4x MSAA on a
  // half-float target cost a quarter of the frame on the GPU, so only PHOTOREAL keeps it.
  // Realism extras: exposure/haze/clouds are near-free folds into the final pass; motion blur and depth of field run only
  // while sprinting or inspecting; wet ground (a half-resolution ray march) only on High and Photoreal at night.
  low:{label:'LOW',post:false,samples:0,ratio:1,shadow:1024,ao:0,bloom:0,rays:0,flare:0,glare:0,exposure:0,haze:0,clouds:0,wet:0,dof:0,motionBlur:0,air:0},
  medium:{label:'MEDIUM',post:true,samples:0,ratio:1.25,shadow:2048,ao:0,bloom:.26,rays:0,flare:.8,glare:.9,exposure:1,haze:.3,clouds:.3,wet:0,dof:.8,motionBlur:.3,air:1},
  high:{label:'HIGH',post:true,samples:0,ratio:1.5,shadow:4096,ao:.8,bloom:.26,rays:.7,flare:.8,glare:.9,photo:'lite',exposure:1,haze:.3,clouds:.3,wet:.8,dof:1,motionBlur:.4,air:1},
  // Real captured content (eden-photoreal.js), for strong GPUs. Only ever chosen by hand.
  photo:{label:'PHOTOREAL',post:true,samples:4,ratio:1.5,shadow:4096,ao:.8,bloom:.16,rays:.35,flare:.25,glare:.9,photo:'full',exposure:1,haze:.25,clouds:.3,wet:.8,dof:1,motionBlur:.4,air:1}
 },
 night:{
  low:{lens:0,chroma:0,air:0,grade:0,turnBlur:0,sensor:0,block:0,flashClip:0,exposureScene:0},
  medium:{haze:.45,lens:.045,chroma:.0016,air:1,cones:1,grade:1,bloom:.42,bloomThreshold:.72,grain:.04,aoRadius:1.1,exposure:1.3,exposureUp:2.2,exposureDown:.8,exposureAuto:.38,exposureKey:.16,exposureMin:.72,exposureMax:2.3,exposureScene:18,turnBlur:.55,sensor:.03,block:.4,flashClip:.8},
  high:{haze:.5,lens:.06,chroma:.0022,air:1,cones:1,grade:1,bloom:.5,bloomThreshold:.7,grain:.04,aoRadius:1.2,exposure:1.3,exposureUp:2.2,exposureDown:.8,exposureAuto:.38,exposureKey:.16,exposureMin:.72,exposureMax:2.3,exposureScene:18,turnBlur:.7,sensor:.036,block:.5,flashClip:1}},
 nightLight:{floor:.06,knee:.5,near:.9,shade:.7},
 day:{lens:0,chroma:0,air:0,cones:0,grade:0,aoRadius:.7,bloomThreshold:.9,exposureUp:.7,exposureDown:.7,exposureAuto:0,exposureKey:.18,exposureMin:.55,exposureMax:1.6,exposureScene:0,turnBlur:0,sensor:0,block:0,flashClip:0},
 shed:[{wet:0,motionBlur:0,turnBlur:0,dof:0,clouds:0,haze:0,exposure:0,air:0},{ao:0},{rays:0,flare:0,glare:0},{bloom:0}],
 exposure:{garden:1.5,lite:1.65,photo:1.8,night:2.25},
 // The Free World's open land under the same sky: Nu Apple's exposure and gain wash its grass out, so it keeps a plainer one.
 land:{enabled:true,ao:0,rays:.7,flare:.8,glare:.9,grain:.028,bloom:.2,exposure:1,haze:.3,clouds:0,dof:0,wet:0},
 // Nu Apple on a page of its own (Beyond Eden): the same picture as walking there from Eden.
 nightPicture({renderer,post,level='medium',reduced=false}){const q=this.levels[level]||this.levels.medium;post.shedStep=0;
  post.set({enabled:q.post,samples:q.samples,ao:q.ao,rays:q.rays,flare:q.flare,glare:q.glare,wet:q.wet,clouds:0,dof:0,motionBlur:reduced?0:q.motionBlur});
  post.set({...(this.night[level]||this.night.medium),...(reduced?{turnBlur:0}:{})});renderer.toneMappingExposure=this.exposure.night;window.edenBaked?.tune?.(this.nightLight);return q;},
 // One step of `shed`; true while there was one left to take.
 shedNext(post,atmosphere){const i=post.shedStep=(post.shedStep||0)+1,step=this.shed[i-1];if(!step)return false;post.set(step);if(i===1)atmosphere?.set({fireflies:0,cones:0,life:0});return true;}
};
window.edenGraphics.night.photo=window.edenGraphics.night.high;
// Adaptive resolution. Learns the display's frame interval (the shortest one seen), then lowers the render pixel
// ratio a step when frames keep arriving late and raises it again after several seconds of smooth frames. Only
// consecutive frames count, so the idle/on-demand pauses in the render loop never read as slowness.
// When frames are still late at the lowest pixel ratio, onFloor() is called (at most every 2.5 s) so the host can
// diagnose pressure or adjust reversible rendering cost without overwriting artistic settings.
window.createAdaptiveResolution=function(renderer,{max=Math.min(devicePixelRatio,1.5),min=.75,step=.25,targetFps=null,warmupFrames=240,pressureFrames=1,remember=null,place='',onChange=()=>{},onFloor=()=>{}}={}){
 // An explicit gameplay budget avoids mistaking consistently slow rendering for a slow display.
 const target=Number.isFinite(targetFps)&&targetFps>0?1000/Math.min(240,Math.max(15,targetFps)):null;
 const RATES=[30,48,50,60,75,90,100,120,144,165,240];
 let ratio=max,vsync=target||1000/60,shortest=Infinity,average=0,smoothSince=0,lastChange=0,last=0,frames=0,slowFrames=0;
 // Every resolution change reallocates the canvas and every post-processing target: a visible hitch. To stop a
 // borderline machine bouncing between two ratios, each drop doubles the calm time needed before climbing again
 // (8 s, 30 s, 60 s ... 5 min), and after three drops in one session it stays where it settled.
 let resumed=false,drops=0,climbWait=8000,trial=null,cpuBound=false,missed=0,strikes=0,strikeFrom=null;
 // Finding the sharpness a device can hold costs a freeze each time it changes (up to a quarter of a second on a phone), so
 // what it settled on is kept, by place, for three days (one, if it was the processor that was slow), and put back under the next loading screen (place()). With
 // `remember` (a storage key) only; a device that was fine is not written down.
 const KEEP=3*864e5;let where=place,opened=remember?recall():null;
 function recall(){try{const k=JSON.parse(localStorage.getItem(remember)||'{}')[where];return k&&Date.now()-k.at<(k.cpu?KEEP/3:KEEP)&&Number.isFinite(k.ratio)?k:null;}catch{return null;}}
 function note(){if(!remember)return;try{const all=JSON.parse(localStorage.getItem(remember)||'{}');if(ratio>=max&&!cpuBound)delete all[where];else all[where]={ratio,cpu:cpuBound,at:Date.now()};localStorage.setItem(remember,JSON.stringify(all));}catch{}}
 // (never lower than three quarters to begin with: half is blocky, and one bad evening must not bring it back every visit)
 const fit=k=>k?Math.min(max,Math.max(min,.75,k.ratio)):max;
 // A sharpness known to suit is only tried upwards after two minutes, and one that climbed and fell again stays down.
 let climbedAt=-1e9;const TRY=12e4;if(opened){ratio=fit(opened);cpuBound=!!opened.cpu;climbWait=TRY;}
 renderer.setPixelRatio(ratio);
 function set(next,time){
  next=Math.max(min,Math.min(max,Math.round(next/step)*step));if(next===ratio)return;
  ratio=next;lastChange=time;smoothSince=time;average=0;slowFrames=0;renderer.setPixelRatio(ratio);onChange(ratio);
 }
 // worked(ms), from hosts that time their own frame: when the game's own work already fills the refreshes a frame takes,
 // fewer pixels cannot make it shorter. Finding that out by trying costs three freezes (down, down again, back up).
 let work=0;const busy=budget=>work>budget*1.1&&average<Math.ceil(work/vsync)*vsync*1.15;
 return {
  worked(ms){if(ms>=0)work+=(Math.min(ms,60)-work)*(work?.08:1);},
  // Call once per rendered frame with the rAF timestamp; `consecutive` is false after an idle pause.
  frame(time,consecutive){
   if(!consecutive||!last){last=time;return;}
   const interval=time-last;last=time;if(interval<=0||interval>250)return;
   // Back from a pause (a loading screen, a hidden tab): four seconds of play before judging it, as a change is itself a hitch.
   if(resumed){resumed=false;trial=null;lastChange=Math.max(lastChange,time+1500);}
   if(++frames<warmupFrames)return; // let initial loading settle before measuring sustained frame pressure
   // Shortest interval seen, snapped to the nearest standard refresh rate (jitter must not lower the baseline).
   shortest=Math.min(shortest,Math.max(interval,4));vsync=target||1000/RATES.reduce((best,hz)=>Math.abs(1000/hz-shortest)<Math.abs(1000/best-shortest)?hz:best);
   // The budget is 60 frames a second (or the display's own rate below that, or the host's target): on a 60 Hz screen a
   // frame that takes 18 ms waits for the next refresh and shows for 33, so an average a fifth over budget is already
   // judder, and was left alone while it stayed under 1.6x (27 ms). A 120 Hz screen is not chased past 60.
   // One long frame (a load, a compile) is a hitch, not a slow GPU: it counts as only a little over budget, so a single
   // spike no longer costs sharpness for the rest of the session.
   // (A game slow from its first frame never shows the display's real rate, so no display is taken for slower than 48 Hz.)
   const budget=target||Math.min(1000/48,Math.max(vsync,1000/62));
   average=average?average+(Math.min(interval,budget*2.2)-average)*.08:interval;missed=missed+((interval>budget*1.25?1:0)-missed)*.05;
   const pressured=average>budget*1.18;slowFrames=pressured?slowFrames+1:0;if(pressured)smoothSince=0;
   if(time-lastChange<2500)return;
   // A drop that did not make frames faster means the slowness is not pixels (a busy CPU, usually on phones):
   // put the sharpness back and stop trading it away; the host's cheaper-rendering steps (onFloor) take over.
   // On a vsync'd display one step down can show no gain at all (33 ms frames that needed two steps to reach 16.7), so it
   // takes two unhelpful steps in a row (neither a faster average nor fewer missed refreshes) to decide it is the CPU.
   if(trial&&time-trial.at>=2500){const helped=average<trial.before*.93||missed<trial.missed-.15;
    if(helped){strikes=0;note();}else if(++strikes>=2){cpuBound=true;set(strikeFrom??trial.ratio,time);strikes=0;note();}else strikeFrom=trial.ratio;
    trial=null;return;}
   if(pressured){if(slowFrames<pressureFrames)return;if(ratio>min&&!cpuBound&&!busy(budget)){const before=average,from=ratio,was=missed;if(!strikes)strikeFrom=null;set(ratio-step,time);trial={at:time,before,ratio:from,missed:was};drops=remember&&time-climbedAt<15000?3:drops+1;climbWait=Math.min(300000,climbWait<30000?30000:climbWait*2);}else{lastChange=time;average=vsync;slowFrames=0;onFloor();}}
   else if(average<budget*1.03){if(!smoothSince)smoothSince=time;else if(drops<3&&time-smoothSince>climbWait&&ratio<max){set(ratio+step,time);climbedAt=time;note();}}
   else smoothSince=0;
  },
  // Another world, asked for while a loading screen covers the change: start there as it was left.
  place(name){if(!remember||name===where)return;where=name;const k=recall(),next=fit(k);cpuBound=!!k?.cpu;drops=0;climbWait=k?TRY:8000;climbedAt=-1e9;trial=null;strikes=0;strikeFrom=null;missed=0;
   if(next!==ratio){ratio=next;renderer.setPixelRatio(ratio);onChange(ratio);}},
  pause(){resumed=true;last=0;smoothSince=0;average=0;slowFrames=0;},
  // The graphics setting moves the ceiling; the current ratio follows it down at once, or climbs to it later.
  setMax(next){max=next;if(ratio>max){ratio=max;renderer.setPixelRatio(ratio);onChange(ratio);}},
  inspect:()=>({place:where,pixelRatio:ratio,workMs:+work.toFixed(1),cpuBound,max,min,frameMs:+average.toFixed(1),drops,climbWaitS:Math.round(climbWait/1000),vsyncMs:+vsync.toFixed(1),targetFps:target?+(1000/target).toFixed(2):null})
 };
};

// Static batching. Merges plain meshes that share a material (and shadow flags / attribute layout) into one mesh
// per group, removing hundreds of draw calls from hand-built scenery. Left alone: anything with userData (picking
// and interaction tags), children, skinning, instancing, morphs, multi-materials or hidden state. Materials stay
// shared, so material animation (lamp glow etc.) keeps working. `skip` stops the walk at subtrees that move.
window.mergeStaticMeshes=function(T,root,{skip=()=>false,minGroup=2,ignoreNames=false}={}){
 if(!root)return {merged:0,removed:0};
 root.updateMatrixWorld(true);
 const toRoot=new T.Matrix4().copy(root.matrixWorld).invert(),groups=new Map();
 (function visit(o,visible){
  if(o!==root&&skip(o))return;const shown=visible&&o.visible;
  for(const child of o.children)visit(child,shown);
  if(o===root||!shown||!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.children.length||Array.isArray(o.material)||Object.keys(o.userData).some(key=>!(ignoreNames&&key==='name')))return;
  const g=o.geometry;if(!g.attributes.position||!g.attributes.normal||Object.keys(g.morphAttributes).length||o.onBeforeRender!==T.Object3D.prototype.onBeforeRender)return;
  const key=[o.material.uuid,o.castShadow,o.receiveShadow,o.renderOrder,!!g.attributes.uv,!!g.attributes.color].join('|');
  if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);
 })(root,true);
 let merged=0,removed=0;const m=new T.Matrix4(),nm=new T.Matrix3(),v=new T.Vector3();
 for(const meshes of groups.values()){
  if(meshes.length<minGroup)continue;
  const first=meshes[0],hasUv=!!first.geometry.attributes.uv,hasColor=!!first.geometry.attributes.color,pos=[],nrm=[],uv=[],col=[],index=[];
  for(const mesh of meshes){
   const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,base=pos.length/3;
   m.multiplyMatrices(toRoot,mesh.matrixWorld);nm.getNormalMatrix(m);const flip=m.determinant()<0;
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);pos.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();nrm.push(v.x,v.y,v.z);
    if(hasUv)uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i));if(hasColor)col.push(g.attributes.color.getX(i),g.attributes.color.getY(i),g.attributes.color.getZ(i));}
   const ix=g.index?g.index.array:Array.from({length:p.count},(_,i)=>i);
   for(let t=0;t+2<ix.length;t+=3){if(flip)index.push(base+ix[t],base+ix[t+2],base+ix[t+1]);else index.push(base+ix[t],base+ix[t+1],base+ix[t+2]);}
  }
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('normal',new T.Float32BufferAttribute(nrm,3));
  if(hasUv)geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(hasColor)geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));
  geometry.setIndex(pos.length/3>65535?new T.Uint32BufferAttribute(index,1):new T.Uint16BufferAttribute(index,1));geometry.computeBoundingSphere();
  const batch=new T.Mesh(geometry,first.material);batch.name='Static batch: '+(first.material.name||first.name||'mesh');
  Object.assign(batch,{castShadow:first.castShadow,receiveShadow:first.receiveShadow,renderOrder:first.renderOrder});root.add(batch);
  for(const mesh of meshes)mesh.removeFromParent();merged++;removed+=meshes.length;
 }
 return {merged,removed};
};

// Identical props drawn together, for phones. Each prop keeps its own meshes (they still open, jolt, hide and stop
// bullets); the small-object cull below leaves them out of the draw and one instanced mesh per part draws them all.
// add(key, mesh) for every part; the same key means the same shape and material. sync() once a frame copies the parts
// that moved. A part that is hidden, or whose prop has left the scene, is drawn at no size and its place reused.
window.createTwins=function(T,scene,{max=64}={}){
 const batches=new Map(),zero=new T.Matrix4().makeScale(0,0,0);
 const shown=o=>{for(let p=o;p;p=p.parent){if(p===scene)return true;if(!p.visible)return false;}return false;};
 return {add(key,mesh){let b=batches.get(key);
   if(!b){const m=new T.InstancedMesh(mesh.geometry.clone(),mesh.material,max);m.name='Twins: '+key;m.count=0;m.frustumCulled=false;m.castShadow=mesh.castShadow;m.receiveShadow=mesh.receiveShadow;m.renderOrder=mesh.renderOrder;m.userData.noHit=true;m.raycast=()=>{};m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);b={m,slots:[]};batches.set(key,b);}
   let i=b.slots.findIndex(s=>!s);if(i<0)i=b.slots.length;if(i>=max)return false;b.slots[i]={mesh,on:false,e:new Float32Array(16)};b.m.setMatrixAt(i,zero);b.m.count=b.slots.length;b.m.instanceMatrix.needsUpdate=true;mesh.__twin=true;return true;},
  sync(){for(const {m,slots} of batches.values()){let dirty=false,any=false;
    for(let i=0;i<slots.length;i++){const s=slots[i];if(!s)continue;const on=shown(s.mesh);if(on)any=true;
     if(on){const a=s.mesh.matrixWorld.elements,e=s.e;let same=s.on;for(let k=0;same&&k<16;k++)if(e[k]!==Math.fround(a[k]))same=false;if(!same){e.set(a);m.setMatrixAt(i,s.mesh.matrixWorld);dirty=true;}}
     else if(s.on){m.setMatrixAt(i,zero);dirty=true;}
     s.on=on;if(!on){let top=s.mesh;while(top.parent)top=top.parent;if(top!==scene){s.mesh.__twin=false;slots[i]=null;}}}
    m.visible=any;if(dirty)m.instanceMatrix.needsUpdate=true;}},
  inspect:()=>[...batches].map(([k,b])=>[k,b.slots.filter(Boolean).length])};
};

// A body between two poses, for phones. A distant fighter is posed every few frames, but walks on in between: its fifty
// bones do not change among themselves, only the whole of it moves. So its matrices are worked out when it is posed, and in
// between everything it carries is moved by the one matrix the body itself moved by: the skin through its bind matrix
// (kept from the last pose, so the bones need not be read or sent to the graphics card again). The picture is the same.
// mode: 0 as Three does it, 1 hold the pose and follow the body, 2 leave it all (out of sight). A forced call, or asking a
// part for its world position, still gets the exact answer. thin: poses are being skipped, so remember each one. due: posed since
// the matrices were last worked out (a slow frame takes several steps, and only one of them may pose).
window.createBodyHold=function(T,root){
 const base=root.updateMatrixWorld,inv=new T.Matrix4(),move=new T.Matrix4(),parts=[],kids=[];let kept=false,held=false,fresh=true;
 const body={mode:0,thin:false,due:true,held:()=>held};
 function keep(){let n=0,k=0;root.traverse(o=>{kids[k++]=o;kids[k++]=o.children.length;if(o===root||o.isBone)return;const p=parts[n]||(parts[n]={o:null,w:new T.Matrix4()});p.o=o;p.w.copy(o.matrixWorld);n++;
   if(o.isSkinnedMesh&&o.skeleton&&!o.skeleton.__hold){const s=o.skeleton,update=s.update;s.__hold=true;s.update=function(){if(held&&!fresh)return;fresh=false;return update.call(this);};}});
  parts.length=n;kids.length=k;inv.copy(root.matrixWorld).invert();kept=true;}
 const same=()=>{for(let i=0;i<kids.length;i+=2)if(kids[i].children.length!==kids[i+1])return false;return true;};
 root.updateMatrixWorld=function(force){
  if(!force&&body.mode===2)return;
  if(!force&&body.mode===1&&!body.due&&kept&&same()){held=true;if(root.matrixAutoUpdate)root.updateMatrix();if(root.parent)root.matrixWorld.multiplyMatrices(root.parent.matrixWorld,root.matrix);else root.matrixWorld.copy(root.matrix);
   move.multiplyMatrices(root.matrixWorld,inv);for(const p of parts)p.o.matrixWorld.multiplyMatrices(move,p.w);return;}
  held=false;fresh=true;body.due=false;base.call(this,force);if(body.thin||body.mode===1)keep();else kept=false;};
 return body;
};

// What a phone leaves out when it cannot keep up. The resolution (createAdaptiveResolution) answers a slow graphics chip;
// this answers a slow processor: when the page's own work fills the frame, small and distant things go first (levels 0
// to 3). A level goes on after about a second of late frames and comes off only after ten easy seconds, so it does not
// flutter. A phone that keeps up never leaves level 0. window.edenShed is the level, for code that can do less of its own.
window.createLoadShed=function({onLevel=()=>{},late=18.5,busy=10.5,easy=6}={}){
 let level=0,gap=0,work=0,frames=0,calm=0,last=0;window.edenShed=0;
 const go=next=>{level=next;window.edenShed=level;calm=0;onLevel(level);};
 return {frame(now,spent){
   const step=now-last;last=now;if(!(step>0)||step>250){gap=work=frames=0;return;}
   gap+=step;work+=spent;if(++frames<50)return;const g=gap/frames,w=work/frames;gap=work=frames=0;
   if(g>late&&w>busy){if(level<3)go(level+1);else calm=0;}
   else if(w<easy&&level>0){calm+=g*50;if(calm>1e4)go(level-1);}
   else calm=0;},
  reset(){if(level)go(0);gap=work=frames=0;},inspect:()=>({level})};
};

// Small-object culling for phones. Anything whose bounding radius is under `ratio` of its distance from the eye
// (a few pixels across on a phone screen, and mostly lost in the night fog) is left out of the draw. It works inside
// the frustum test, so visibility, layers and raycasts are untouched: bullets still hit what is not drawn.
// Skinned bodies, instanced batches and anything under the `keep` roots (muzzle flashes, tracers) always draw.
window.createSmallCull=function(T,{ratio=.006,keep=[]}={}){
 const proto=T.Frustum.prototype,base=proto.intersectsObject,eye=new T.Vector3(),keepSet=new Set(keep);let on=false,culled=0,k2=ratio*ratio;
 const exempt=o=>{if(o.__smallCull!==undefined&&o.__smallCullParent===o.parent)return o.__smallCull;let skip=!!(o.isSkinnedMesh||o.isInstancedMesh||o.userData?.alwaysDraw);
  for(let p=o.parent;p&&!skip;p=p.parent)if(keepSet.has(p.name))skip=true;o.__smallCull=skip;o.__smallCullParent=o.parent;return skip;};
 proto.intersectsObject=function(o){
  if(o.isInstancedMesh&&!o.count)return false;// an empty batch still costs a whole draw's set-up
  if(on&&o.__twin)return false;// drawn by its shared batch (createTwins)
  // Glass seen from both sides is drawn twice, and Three prepares its material afresh for each half, every frame (about 0.1 ms
  // a pane on a slow phone). On phones one pass draws both sides.
  if(on){const m=o.material;if(m&&m.transparent===true&&m.side===2&&m.forceSinglePass===false)m.forceSinglePass=true;}
  if(on&&o.geometry){const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const e=o.matrixWorld.elements,
    s2=Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]),r2=g.boundingSphere.radius*g.boundingSphere.radius*s2,
    c=g.boundingSphere.center,dx=e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12]-eye.x,dy=e[1]*c.x+e[5]*c.y+e[9]*c.z+e[13]-eye.y,dz=e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14]-eye.z;
   if(r2<k2*(dx*dx+dy*dy+dz*dz)&&!exempt(o)){culled++;return false;}}
  return base.call(this,o);};
 return {set(next){on=!!next;},scale(times){k2=(ratio*times)**2;},eye(v){eye.copy(v);culled=0;},inspect:()=>({on,ratio,culled})};
};
