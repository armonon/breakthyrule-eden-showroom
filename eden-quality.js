'use strict';
// A phone stays a phone in landscape. Share this decision across the renderer,
// scenery and lighting instead of relying on the current canvas width alone.
window.edenRenderProfile=function({width=innerWidth,coarse=matchMedia('(pointer:coarse)').matches,dpr=devicePixelRatio}={}){
 const mobile=coarse||width<=760;
 return {mobile,antialias:!mobile,max:Math.min(dpr,mobile?1:1.5),min:mobile?.5:.75,targetFps:mobile?60:null,warmupFrames:mobile?90:240,pressureFrames:mobile?24:1};
};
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
// Adaptive resolution. Learns the display's frame interval (the shortest one seen), then lowers the render pixel
// ratio a step when frames keep arriving late and raises it again after several seconds of smooth frames. Only
// consecutive frames count, so the idle/on-demand pauses in the render loop never read as slowness.
// When frames are still late at the lowest pixel ratio, onFloor() is called (at most every 2.5 s) so the host can
// diagnose pressure or adjust reversible rendering cost without overwriting artistic settings.
window.createAdaptiveResolution=function(renderer,{max=Math.min(devicePixelRatio,1.5),min=.75,step=.25,targetFps=null,warmupFrames=240,pressureFrames=1,onChange=()=>{},onFloor=()=>{}}={}){
 // An explicit gameplay budget avoids mistaking consistently slow rendering for a slow display.
 const target=Number.isFinite(targetFps)&&targetFps>0?1000/Math.min(240,Math.max(15,targetFps)):null;
 const RATES=[30,48,50,60,75,90,100,120,144,165,240];
 let ratio=max,vsync=target||1000/60,shortest=Infinity,average=0,smoothSince=0,lastChange=0,last=0,frames=0,slowFrames=0;
 // Every resolution change reallocates the canvas and every post-processing target: a visible hitch. To stop a
 // borderline machine bouncing between two ratios, each drop doubles the calm time needed before climbing again
 // (8 s, 30 s, 60 s ... 5 min), and after three drops in one session it stays where it settled.
 let resumed=false,drops=0,climbWait=8000,trial=null,cpuBound=false,missed=0,strikes=0,strikeFrom=null;
 renderer.setPixelRatio(ratio);
 function set(next,time){
  next=Math.max(min,Math.min(max,Math.round(next/step)*step));if(next===ratio)return;
  ratio=next;lastChange=time;smoothSince=time;average=0;slowFrames=0;renderer.setPixelRatio(ratio);onChange(ratio);
 }
 return {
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
    if(helped)strikes=0;else if(++strikes>=2){cpuBound=true;set(strikeFrom??trial.ratio,time);strikes=0;}else strikeFrom=trial.ratio;
    trial=null;return;}
   if(pressured){if(slowFrames<pressureFrames)return;if(ratio>min&&!cpuBound){const before=average,from=ratio,was=missed;if(!strikes)strikeFrom=null;set(ratio-step,time);trial={at:time,before,ratio:from,missed:was};drops++;climbWait=Math.min(300000,climbWait<30000?30000:climbWait*2);}else{lastChange=time;average=vsync;slowFrames=0;onFloor();}}
   else if(average<budget*1.03){if(!smoothSince)smoothSince=time;else if(drops<3&&time-smoothSince>climbWait&&ratio<max)set(ratio+step,time);}
   else smoothSince=0;
  },
  pause(){resumed=true;last=0;smoothSince=0;average=0;slowFrames=0;},
  // The graphics setting moves the ceiling; the current ratio follows it down at once, or climbs to it later.
  setMax(next){max=next;if(ratio>max){ratio=max;renderer.setPixelRatio(ratio);onChange(ratio);}},
  inspect:()=>({pixelRatio:ratio,cpuBound,max,min,frameMs:+average.toFixed(1),drops,climbWaitS:Math.round(climbWait/1000),vsyncMs:+vsync.toFixed(1),targetFps:target?+(1000/target).toFixed(2):null})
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

// Small-object culling for phones. Anything whose bounding radius is under `ratio` of its distance from the eye
// (a few pixels across on a phone screen, and mostly lost in the night fog) is left out of the draw. It works inside
// the frustum test, so visibility, layers and raycasts are untouched: bullets still hit what is not drawn.
// Skinned bodies, instanced batches and anything under the `keep` roots (muzzle flashes, tracers) always draw.
window.createSmallCull=function(T,{ratio=.006,keep=[]}={}){
 const proto=T.Frustum.prototype,base=proto.intersectsObject,eye=new T.Vector3(),k2=ratio*ratio,keepSet=new Set(keep);let on=false,culled=0;
 const exempt=o=>{if(o.__smallCull!==undefined&&o.__smallCullParent===o.parent)return o.__smallCull;let skip=!!(o.isSkinnedMesh||o.isInstancedMesh||o.userData?.alwaysDraw);
  for(let p=o.parent;p&&!skip;p=p.parent)if(keepSet.has(p.name))skip=true;o.__smallCull=skip;o.__smallCullParent=o.parent;return skip;};
 proto.intersectsObject=function(o){
  if(on&&o.geometry){const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();const e=o.matrixWorld.elements,
    s2=Math.max(e[0]*e[0]+e[1]*e[1]+e[2]*e[2],e[4]*e[4]+e[5]*e[5]+e[6]*e[6],e[8]*e[8]+e[9]*e[9]+e[10]*e[10]),r2=g.boundingSphere.radius*g.boundingSphere.radius*s2,
    c=g.boundingSphere.center,dx=e[0]*c.x+e[4]*c.y+e[8]*c.z+e[12]-eye.x,dy=e[1]*c.x+e[5]*c.y+e[9]*c.z+e[13]-eye.y,dz=e[2]*c.x+e[6]*c.y+e[10]*c.z+e[14]-eye.z;
   if(r2<k2*(dx*dx+dy*dy+dz*dz)&&!exempt(o)){culled++;return false;}}
  return base.call(this,o);};
 return {set(next){on=!!next;},eye(v){eye.copy(v);culled=0;},inspect:()=>({on,ratio,culled})};
};
