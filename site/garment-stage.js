'use strict';
// Rotating 3D garments for the public site.
// One hidden WebGL renderer draws every visible card in turn and copies the frame into
// that card's 2D canvas, so a grid of 40 garments never needs 40 WebGL contexts.
(()=>{
 const T=window.THREE;
 function lights(scene){
  if(window.showroomProductLights)return window.showroomProductLights(scene);
  scene.add(new T.HemisphereLight(0xffffff,0x8d8583,2));
  const key=new T.DirectionalLight(0xffffff,2.6);key.position.set(-3,5,5);scene.add(key);
  const fill=new T.DirectionalLight(0xe6e9ff,1.2);fill.position.set(4,1,-4);scene.add(fill);
 }
 function centre(gltfScene,card=false){
  const box=new T.Box3().setFromObject(gltfScene),size=box.getSize(new T.Vector3());
  gltfScene.position.sub(box.getCenter(new T.Vector3()));
  const root=new T.Group();root.add(gltfScene);// Fit height and turning width, so wide pieces (hats, gloves) stay inside a portrait frame.
  root.scale.setScalar(Math.min((card?2.16:1.75)/size.y,(card?1.76:1.4)/Math.max(size.x,size.z)));return root;
 }
 // A photographer's studio for one garment (the gallery's remade pieces): a big soft light from the left, a cool rim from
 // behind, a warm bounce off the floor, and shadows the cloth throws on itself and on the floor below it.
 function studioLight(scene,renderer){
  const set=new T.Scene(),panel=(w,h,x,y,z,c,k)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);set.add(m);};
  const shell=new T.Mesh(new T.SphereGeometry(12,24,16),new T.MeshBasicMaterial({color:new T.Color(0x9a9894).multiplyScalar(.62),side:T.BackSide}));set.add(shell);
  panel(6,6,-6,5,5,0xfff6ea,3.4);panel(3,7,7,1,3,0xeaf1ff,1.1);panel(3,8,6,3,-6,0xdfe9ff,3.2);panel(3,8,-7,3,-5,0xffffff,1.8);panel(12,12,0,-7,1,0xc9b8a4,.35);panel(9,5,0,9,0,0xffffff,1.5);
  const pm=new T.PMREMGenerator(renderer),env=pm.fromScene(set,.03);pm.dispose();set.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
  scene.environment=env.texture;scene.environmentIntensity=.62;
  const phone=matchMedia('(pointer:coarse)').matches,key=new T.DirectionalLight(0xfff5e8,2.1);key.position.set(-2.6,3.1,3.2);key.castShadow=true;key.shadow.mapSize.set(phone?1024:2048,phone?1024:2048);
  Object.assign(key.shadow.camera,{left:-1.35,right:1.35,top:1.35,bottom:-1.35,near:1,far:9});key.shadow.bias=-.0006;key.shadow.normalBias=.012;key.shadow.radius=phone?3:5;scene.add(key,key.target);
  const rim=new T.DirectionalLight(0xdce8ff,.9);rim.position.set(3.4,2.2,-3);scene.add(rim);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  // the floor's shadow: a soft pool, darkest where the piece hangs lowest
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,2,64,64,64);r.addColorStop(0,'rgba(20,14,8,.62)');r.addColorStop(.45,'rgba(20,14,8,.26)');r.addColorStop(1,'rgba(20,14,8,0)');g.fillStyle=r;g.fillRect(0,0,128,128);
  const pool=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false}));pool.rotation.x=-Math.PI/2;scene.add(pool);
  return{pool,key,detail:phone?1024:2048,stand(model){model.rotation.set(0,0,0);model.updateMatrixWorld(true);const b=new T.Box3().setFromObject(model),s=b.getSize(new T.Vector3());pool.position.set(0,b.min.y-.11,0);pool.scale.set(s.x*1.25,Math.max(.8,s.z*2.6),1);},dispose(){env.dispose();pool.geometry.dispose();pool.material.map.dispose();pool.material.dispose();}};
 }
 function makeRenderer(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  window.showroomEnableKTX2?.(renderer);
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
  return renderer;
 }
 // Keeps a picture moving evenly: when frames run late for most of a second it asks for the next, lighter level (0 is the full picture).
 // Two steps that do not help mean something else holds the frames back (a phone saving its battery draws 30 a second whatever is
 // asked of it), so the full picture comes back and stays. tick(time) goes at the start of every drawn frame, before drawing.
 window.btrSteady=(levels,apply)=>{let level=0,last=0,sum=0,count=0,slow=0,quiet=0,done=levels<2;
  return{level:()=>level,rest(){last=0;},tick(time){const gap=last?time-last:0;last=time;if(done||!gap||gap>120)return;if(quiet>0){quiet-=gap;return;}
   sum+=gap;if(++count<45)return;const mean=sum/count;sum=count=0;if(mean<19.5)return;
   if(level&&mean>slow*.93){if(level>1||levels<3){level=0;done=true;apply(0);return;}}
   if(level>=levels-1){done=true;return;}slow=mean;apply(++level);quiet=250;}};};
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),reduced=motion.matches;
 const pageActive=()=>window.showroomPageActive?.()??!document.hidden;

 // Cards: [{canvas, url, fallback}] → spins whichever are on screen.
 window.createGarmentCarousel=function(cards){
  // WebGL on the CPU (site/gpu.js): the cards keep their photographs.
  if(!T||!window.ShowroomGLTFLoader||!cards.length||window.btrSoftwareGL?.())return null;
  let renderer=null;const W=400,H=500;
  function ensureRenderer(){if(renderer)return true;try{renderer=makeRenderer(document.createElement('canvas'));renderer.setPixelRatio(1);renderer.setSize(W,H,false);return true;}catch{return false;}}
  const scene=new T.Scene();lights(scene);
  const camera=new T.PerspectiveCamera(30,W/H,.05,40);camera.position.set(0,.1,4.6);camera.lookAt(0,0,0);
  const visible=new Set(),queue=[],loading=new Set();let frame=0,last=0;
  const state=cards.map((card,i)=>({...card,i,model:null,failed:false,angle:card.angle??(.6+i*.37),speed:.5,lastSeen:0,ctx:card.canvas.getContext('2d')}));
  for(const s of state){s.canvas.width=W;s.canvas.height=H;
   s.canvas.parentElement.addEventListener('pointerenter',()=>s.speed=.12);
   s.canvas.parentElement.addEventListener('pointerleave',()=>s.speed=.5);}
  function disposeCard(s){if(!s.model)return;const geometries=new Set(),materials=new Set(),textures=new Set();s.model.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of(Array.isArray(o.material)?o.material:[o.material]))if(m){materials.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t);}});textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());s.model=null;}
  function trimCards(){const loaded=state.filter(s=>s.model),stale=loaded.filter(s=>!visible.has(s)).sort((a,b)=>a.lastSeen-b.lastSeen);let count=loaded.length;while(count>Math.max(8,visible.size)&&stale.length){disposeCard(stale.shift());count--;}}
  function pump(){
   if(pageActive()&&queue.length&&!ensureRenderer())return;
   while(pageActive()&&loading.size<3&&queue.length){
    const s=queue.shift();if(s.model||s.failed||loading.has(s)||!visible.has(s))continue;loading.add(s);
    showroomAssets.model(s.url,{priority:'low'}).then(gltf=>{s.model=centre(gltf.scene,true);s.canvas.classList.add('live');s.onReady?.();trimCards();request();})
     .catch(()=>{s.failed=true;}).finally(()=>{loading.delete(s);pump();});
   }
  }
  const io=new IntersectionObserver(entries=>{for(const e of entries){const s=state[Number(e.target.dataset.i)];
   if(e.isIntersecting){visible.add(s);s.lastSeen=performance.now();if(!s.model&&!s.failed&&!loading.has(s)&&!queue.includes(s)){queue.push(s);pump();}}else{visible.delete(s);s.lastSeen=performance.now();}trimCards();}request();},{rootMargin:'200px'});
  state.forEach((s,i)=>{s.canvas.dataset.i=i;io.observe(s.canvas);});
  function request(){if(!frame&&visible.size&&pageActive())frame=requestAnimationFrame(draw);}
  function draw(time){
   frame=0;if(!pageActive()||!visible.size){last=0;return;}if(time-last<30){request();return;}// ~30 fps is plenty for a slow turn
   const dt=Math.min((time-(last||time))/1000,.05);last=time;let any=false;
   for(const s of visible){if(!s.model)continue;any=true;
    if(!reduced)s.angle+=dt*s.speed;s.model.rotation.y=s.angle-.28*Math.sin(2*s.angle);
    scene.add(s.model);renderer.render(scene,camera);scene.remove(s.model);
    s.ctx.clearRect(0,0,W,H);s.ctx.drawImage(renderer.domElement,0,0);}
   if(any&&!reduced)request();else last=0;
  }
  const visibility=()=>{last=0;if(!pageActive()){cancelAnimationFrame(frame);frame=0;}else{pump();request();}};
  document.addEventListener('visibilitychange',visibility);document.addEventListener('btr:page-visibility',visibility);
  return {request};
 };

 // Single draggable viewer for the product page.
 window.createGarmentViewer=function(element,{wheelZoom=false,onFrame=null,spin=.45,cacheLimit=3,exposure=null,trueColour=false,studio=false,floorShadow=true,foot=0,smooth=false}={}){// foot: pixels at the bottom covered by buttons; the piece stands above them. smooth: a flick carries on, Front and Back turn there, and the picture grows lighter where a device cannot keep up (the product page)
  if(!T||!window.ShowroomGLTFLoader)return null;
  // Asked before the studio light is drawn: afterwards the answer waits until the graphics chip has finished that, and the page with it.
  const soft=!!window.btrSoftwareGL?.();
  const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');element.append(canvas);
  let renderer;try{renderer=makeRenderer(canvas);}catch{canvas.remove();return null;}
  if(exposure!=null)renderer.toneMappingExposure=exposure;// a dyed blank (the Lab) reads its true depth a little darker
  if(trueColour)renderer.toneMapping=studio?T.NeutralToneMapping:T.LinearToneMapping;// no film curve: a remade gallery piece shows the cloth's photographed colour
  const sharp=Math.min(devicePixelRatio,matchMedia('(pointer:coarse)').matches?1.25:1.75);renderer.setPixelRatio(sharp);
  const scene=new T.Scene(),room=studio?studioLight(scene,renderer):(lights(scene),null);const camera=new T.PerspectiveCamera(30,1,.05,40);
  if(room)room.pool.visible=floorShadow;
  // WebGL on the CPU (site/gpu.js): the piece turns only when dragged, never on its own.
  let model=null,yaw=.5,pitch=0,auto=!motion.matches&&!soft,drag=null,frame=0,last=0,zoom=1,onScreen=true,enabled=true,dead=false,loadId=0,pending=null;
  let coast=0,goal=null,trail=[];// smooth: the speed a flick left behind, and the angle being turned to
  const steady=smooth?window.btrSteady(3,level=>{renderer.setPixelRatio(sharp*[1,.8,.64][level]);if(room){const size=room.key.shadow.mapSize;size.setScalar(level?1024:room.detail);room.key.shadow.map?.dispose();room.key.shadow.map=null;}}):null;
  const graphicsListeners=new Set();
  const roots=new Map(),disposed=new WeakSet(),limit=Math.max(1,cacheLimit);
  function dispose(root){if(!root||disposed.has(root))return;disposed.add(root);const geometries=new Set(),materials=new Set(),textures=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of(Array.isArray(o.material)?o.material:[o.material]))if(m){materials.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t);}});textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());}
  function trim(){for(const [url,entry] of roots){if(roots.size<=limit)break;if(!entry.root||entry.root===model||url===pending)continue;roots.delete(url);dispose(entry.root);}}
  function fetchRoot(url){
   if(dead)return Promise.reject(new Error('The viewer is closed.'));
   if(roots.has(url)){const entry=roots.get(url);roots.delete(url);roots.set(url,entry);return entry.promise;}
   const entry={root:null,promise:null};roots.set(url,entry);
   entry.promise=showroomAssets.model(url).then(g=>{const root=entry.root=centre(g.scene);if(dead){dispose(root);return root;}trim();return root;}).catch(error=>{if(roots.get(url)===entry)roots.delete(url);throw error;});return entry.promise;
  }
  let studioShot=false;// pictures and videos (shoot below) draw at a size of their own
  function resize(){const w=element.clientWidth,h=element.clientHeight;if(!w||!h||dead||studioShot)return;renderer.setSize(w,h,false);camera.aspect=w/h;if(foot)camera.setViewOffset(w,h,0,foot/2,w,h);else camera.updateProjectionMatrix();request();}
  function active(){return !dead&&!studioShot&&enabled&&onScreen&&pageActive();}
  function request(){if(!frame&&active())frame=requestAnimationFrame(draw);}
  function draw(time){frame=0;if(!active()){last=0;steady?.rest();return;}const dt=Math.min((time-(last||time))/1000,.05);last=time;if(auto)yaw+=dt*spin;
   if(goal!==null){yaw+=(goal-yaw)*(1-Math.exp(-dt*9));pitch*=Math.exp(-dt*9);if(Math.abs(goal-yaw)<.002){yaw=goal;goal=null;pitch=0;}}
   else if(coast){yaw+=coast*dt;coast*=Math.exp(-dt*3.4);if(Math.abs(coast)<.03)coast=0;}
   const going=auto||goal!==null||coast;if(going)steady?.tick(time);else steady?.rest();
   if(model)model.rotation.set(pitch,yaw,0);const d=Math.max(4.4,2.2/Math.tan(15*Math.PI/180)/camera.aspect/2.4)/zoom;
   camera.position.set(0,.1,d);camera.lookAt(0,0,0);onFrame?.(yaw);renderer.render(scene,camera);for(const listener of graphicsListeners)listener();if(going&&model)request();else last=0;}
  const settle=()=>{coast=0;goal=null;};
  // Upload a new piece's textures one per frame and compile its shaders off the main thread where the browser can,
  // so its first frame doesn't stall the page (it was one 0.4-1.6 s task on a product page).
  const warmed=new WeakSet();
  async function warm(root){if(warmed.has(root))return;warmed.add(root);const textures=new Set();
   root.traverse(o=>{for(const m of(Array.isArray(o.material)?o.material:[o.material]))if(m)for(const v of Object.values(m))if(v&&v.isTexture)textures.add(v);});
   for(const t of textures){if(dead)return;try{renderer.initTexture(t);}catch{}await new Promise(r=>requestAnimationFrame(()=>r()));}
   if(renderer.compileAsync){try{await renderer.compileAsync(root,camera,scene);}catch{}}}
  const handlers=[];function listen(type,handler,options){element.addEventListener(type,handler,options);handlers.push([type,handler,options]);}
  listen('pointerdown',e=>{if(e.button!==0||e.target.closest('button,a'))return;settle();drag={x:e.clientX,y:e.clientY,yaw,pitch,auto};auto=false;trail=[[e.timeStamp,yaw]];element.setPointerCapture(e.pointerId);});
  listen('pointermove',e=>{if(!drag)return;yaw=drag.yaw+(e.clientX-drag.x)*.009;pitch=Math.max(-.4,Math.min(.4,drag.pitch+(e.clientY-drag.y)*.006));if(smooth){trail.push([e.timeStamp,yaw]);while(trail.length>2&&e.timeStamp-trail[0][0]>90)trail.shift();}request();});
  listen('pointerup',e=>{if(drag&&smooth&&!motion.matches&&!soft&&trail.length>1){const [t0,y0]=trail[0],[t1,y1]=trail.at(-1);if(e.timeStamp-t1<60&&t1-t0>8)coast=Math.max(-9,Math.min(9,(y1-y0)/(t1-t0)*1000));request();}drag=null;});
  // A finger that turned out to be scrolling the page leaves the piece turning as it was.
  listen('pointercancel',()=>{if(drag&&smooth&&drag.auto&&!motion.matches){auto=true;yaw=drag.yaw;pitch=drag.pitch;last=0;request();}drag=null;});
  // wheelZoom 'pinch': only a pinch (or Ctrl + wheel) zooms, so the wheel over the garment still scrolls the page.
  if(wheelZoom)listen('wheel',e=>{if(wheelZoom==='pinch'&&!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom=Math.max(.8,Math.min(2.4,zoom*(e.deltaY>0?.92:1.08)));request();},{passive:false});
  listen('keydown',e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(k){e.preventDefault();auto=false;coast=0;if(smooth&&!motion.matches&&!soft)goal=(goal??yaw)+k*Math.PI/8;else yaw+=k*Math.PI/8;request();}});
  const ro=new ResizeObserver(resize);ro.observe(element);
  function visibility(){last=0;if(!active()){cancelAnimationFrame(frame);frame=0;}else request();}
  const io=new IntersectionObserver(([e])=>{onScreen=e.isIntersecting;visibility();});io.observe(element);
  const motionChange=()=>{if(motion.matches)auto=false;visibility();};
  document.addEventListener('visibilitychange',visibility);document.addEventListener('btr:page-visibility',visibility);motion.addEventListener('change',motionChange);
  return {
   steady:()=>steady?.level()??0,programs:()=>renderer.info.programs.length,
   async load(url){const id=++loadId;pending=url;try{const root=await fetchRoot(url);if(dead||id!==loadId)return false;await warm(root);if(dead||id!==loadId)return false;if(model)scene.remove(model);model=root;scene.add(model);room?.stand(model);pending=null;trim();resize();request();return true;}finally{if(id===loadId){pending=null;trim();}}},
   // warm: also upload its textures and compile its shaders now (idle time), so showing it later is instant.
   preload(url,{warm:w=false}={}){const p=fetchRoot(url);return w?p.then(async root=>{await warm(root);return root;}):p;},yaw:()=>yaw,
   // A picture a frame onto the graphics chip, before anything wears it.
   async upload(textures){for(const t of textures){if(dead)return;try{renderer.initTexture(t);}catch{}await new Promise(r=>{const late=setTimeout(r,60);requestAnimationFrame(()=>{clearTimeout(late);r();});});}},
   setVisible(value){enabled=!!value;visibility();},
   setSpinRate(rate){spin=rate;},
   setAuto(v){auto=!!v;if(!v&&goal!==null)yaw=goal;settle();last=0;request();return auto;},isAuto:()=>auto,
   view(side,now=false){auto=false;coast=0;const to=side==='back'?Math.PI:0;if(smooth&&!now&&!motion.matches&&!soft&&model)goal=to+Math.round((yaw-to)/(Math.PI*2))*Math.PI*2;else{goal=null;yaw=to;pitch=0;}request();},
   // The garment turned to an exact angle, and drawn at an exact size for a picture or a video: shoot(w,h) returns the
   // function that draws one frame and hands back the canvas (to be copied at once); endShoot() puts the viewer back.
   turn(y,p=0){auto=false;settle();yaw=y;pitch=p;request();},
   shoot(w,h,z=1){studioShot=true;auto=false;cancelAnimationFrame(frame);frame=0;const ratio=renderer.getPixelRatio();renderer.setPixelRatio(1);renderer.setSize(w,h,false);camera.aspect=w/h;camera.clearViewOffset();camera.updateProjectionMatrix();this.endShoot=()=>{if(!studioShot)return;studioShot=false;renderer.setPixelRatio(ratio);resize();};
    return(y,p=0)=>{if(!model||dead)return null;model.rotation.set(p,y,0);const d=Math.max(4.4,2.2/Math.tan(15*Math.PI/180)/camera.aspect/2.4)/z;camera.position.set(0,.1,d);camera.lookAt(0,0,0);renderer.render(scene,camera);return canvas;};},endShoot(){},
   graphicsCamera:()=>camera,graphicsCanvas:canvas,onGraphicsFrame(fn){graphicsListeners.add(fn);return()=>graphicsListeners.delete(fn);},
   model:()=>model,stand(){if(model)room?.stand(model);},setZoom(z){zoom=Math.max(.8,Math.min(2.4,z));request();},redraw:request,
   destroy(){if(dead)return;dead=true;++loadId;cancelAnimationFrame(frame);ro.disconnect();io.disconnect();document.removeEventListener('visibilitychange',visibility);document.removeEventListener('btr:page-visibility',visibility);motion.removeEventListener('change',motionChange);handlers.forEach(([type,handler,options])=>element.removeEventListener(type,handler,options));roots.forEach(entry=>entry.promise.then(dispose).catch(()=>{}));roots.clear();dispose(model);room?.dispose();renderer.dispose();canvas.remove();}
  };
 };
 window.btrStudioLight=studioLight;
 window.createGarmentViewer.trueColour=true;window.createGarmentViewer.studio=true;
})();
