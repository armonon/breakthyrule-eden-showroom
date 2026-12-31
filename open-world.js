'use strict';
// Beyond Eden, open: the real night district in the middle of an endless generated land.
// The district is the same code and art the expedition uses (expedition-scene.js). Around it, world-chunks.js makes
// land from a seed, world-worker.js turns it into meshes on a background thread, and this file streams it.
// Movement is the game's own (player-movement.js + parkour.js) through an adapter; no shared file is changed.
//   ?seed=7  ?radius=4 (chunks drawn each way)  ?at=x,z  ?auto=1 (runs by itself)  ?fly=30 (glides, m/s)
//   ?worker=0 (build chunks on the page's thread)  ?plain=1 (skip the night post-processing)  ?district=0
//   ?dark=0 (the old moonlit look, without the torch and the Hollow Man)  ?hollow=0 (dark, but alone)
//   ?title=0 (no title card; also skipped with ?auto, ?fly and ?at)  ?debug (frame numbers in the corner)
// The mode around it (loading screen, title card, the palaces to find) is open-world-mode.js.
(async function(){
const T=window.THREE,G=window,Q=new URLSearchParams(location.search),$=id=>document.getElementById(id);
const mode=G.createFreeWorldMode?.()||null,load=(part,v)=>mode?.loader.set(part,v);
const fail=e=>{console.error(e);$('hud').textContent='The open world could not load: '+e.message;$('hud').style.display='block';mode?.loader.fail(e.message);};
try{
const phone=!!G.edenRenderProfile?.().mobile||matchMedia('(pointer:coarse)').matches||innerWidth<=760;
const seed=+(Q.get('seed')||7),RADIUS=Math.max(1,Math.min(8,+(Q.get('radius')||(phone?2:4))));
const FLY=+(Q.get('fly')||0),AUTO=Q.get('auto')==='1'||FLY>0,USE_WORKER=Q.get('worker')!=='0'&&!!G.Worker,PLAIN=Q.get('plain')==='1',DISTRICT=Q.get('district')!=='0';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,noop=()=>{};
// The Free World is a dead city at night: the torch is the only light (open-world-dark.js), and one other thing walks in it.
const HUNT=G.OpenWorldHunt||null;// DimintorMan (open-world-hunt.js, ?hunt=1): you and him in the city, and the land outside shut
const DARK=!PLAIN&&Q.get('dark')!=='0'&&!!G.createOpenWorldDark;let dark=null,hollow=null,apple=null;
load('scripts',1);
const layout=await (await fetch('/night-layout.json?v=3')).json();G.nightLayout=layout;
const genOptions=G.openWorldOptions(layout,seed),CORE=genOptions.core,coreMid={x:12,z:-94};
const gen=G.createWorldGenerator(genOptions),C=gen.CHUNK,CELL=gen.CELL,RES=gen.RES,N=RES+3;
const LANDMARK_URL={temple:'moon-temple',observatory:'shrine-observatory',playhouse:'mayan-theatre',hotel:'citadel-hotel',gardens:'egyptian-gardens',girard:'girard-gate',latheatre:'palace-of-mirrors',stjames:'redwood-chapel',vibiana:'first-cathedral',methodist:'campanile',immanuel:'high-tower',baptist:'three-arches',christian:'rose-window',firstcong:'organ-tower'};

/* ------------------------------------------------------------------ scene */
const stage=$('scene'),renderer=G.edenCreateRenderer(T,{antialias:!phone,ratio:Math.min(devicePixelRatio||1,phone?1:1.25),mobile:phone});
stage.append(renderer.domElement);G.showroomEnableKTX2?.(renderer);
const scene=new T.Scene(),FAR=RADIUS*C+120,camera=new T.PerspectiveCamera(62,innerWidth/innerHeight,.05,DARK?Math.min(FAR,phone?110:150):FAR);G.edenCamera=camera;
const {hemi,sun}=G.edenLightRig(T,scene);
G.edenBaked=PLAIN?null:G.createEdenBakedLight?.(T,{onShadowChange:()=>{renderer.shadowMap.needsUpdate=true;}});G.edenBaked?.setWorld('beyond');

/* --------------------------------------------------------------- district */
let garden=null,pyramidGate=null,districtParts=[],districtShown=true;
if(DISTRICT){
 const before=new Set(scene.children);
 garden=G.createExpeditionScene(T,scene,{layout,reduced,mobile:phone,onChange:noop,prepareModel:null,hunt:HUNT});
 pyramidGate=G.createPyramidCollision({unlocked:()=>!!garden.pyramid.inspect().unlocked});
 scene.attach(garden.sky);
 districtParts=[...garden.root.children,...scene.children.filter(c=>!before.has(c)&&c!==garden.root&&c!==garden.sky&&!c.isLight)];
 garden.sky.scale.setScalar(Math.max(1,(FAR-30)/160));
}else{scene.background=new T.Color(0x0b1618);scene.fog=new T.FogExp2(0xc7d9b8,.016);}
let fogIn=scene.fog.density;const FOG_OUT=1.5/(RADIUS*C);        // out in the open the air clears to the draw distance
let lighting=null,post=null,atmosphere=null,quality=null,paced=false;
if(!PLAIN&&G.createEdenLighting&&G.createEdenPost){
 lighting=G.createEdenLighting(T,renderer,scene,{sun,hemi,camera,mobile:phone,getNight:()=>1});post=G.createEdenPost(T,renderer,scene,camera,{enabled:true});G.edenFollowStyle?.(post);
 post.setLights({sky:garden?.sky,lamps:()=>garden?.district.lamps||[]});
 atmosphere=G.createEdenAtmosphere?.(T,scene,camera,{getNight:()=>post.night(),getLamps:()=>garden?.district.lamps||[],isGarden:()=>false,reduced})||null;
 const q=G.edenGraphics.levels[phone?'low':'medium'];post.set({...G.edenGraphics.land,samples:phone?0:2,motionBlur:reduced?0:q.motionBlur});
 if(DARK)post.set({rays:0,flare:0,glare:0,haze:0});/* nothing in the dead city shines for them to work on */
 atmosphere?.set({dust:0,fireflies:DARK?0:q.air,cones:DARK?0:q.air,life:DARK?0:q.air});lighting.set({shadowSize:q.shadow});renderer.shadowMap.needsUpdate=true;
 // The same automatic quality control as the expedition: resolution steps down first, then the costly effects go.
 quality=G.createAdaptiveResolution?.(renderer,{targetFps:60,max:Math.min(devicePixelRatio||1,phone||DARK?1:1.25)/* by torchlight nobody sees the difference, and nothing has to be resized in play */,...(phone?{min:.5,warmupFrames:90,pressureFrames:24,remember:'btr-sharpness',place:'openworld'}:{}),onFloor(){G.edenGraphics.shedNext(post,atmosphere);}})||null;
}

/* -------------------------------------------------------- generated land */
// Everything generated hangs off one root that is moved so the player stays near the drawing origin.
const world=new T.Group();world.name='Endless land';scene.add(world);const origin={x:0,z:0};
function windowMaps(){
 const size=phone?256:512,cell=size/8,a=document.createElement('canvas'),b=document.createElement('canvas');a.width=a.height=b.width=b.height=size;const g=a.getContext('2d'),e=b.getContext('2d');
 g.fillStyle='#fff';g.fillRect(0,0,size,size);e.fillStyle='#000';e.fillRect(0,0,size,size);let s=9173;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
 for(let r=0;r<8;r++)for(let c=0;c<8;c++){const x=c*cell+cell*.22,y=r*cell+cell*.2,w=cell*.56,h=cell*.58,lit=rnd();
  g.fillStyle='#2c3a48';g.fillRect(x,y,w,h);g.fillStyle='#46596c';g.fillRect(x,y,w,h*.3);g.fillStyle='#d9d4c8';g.fillRect(x-cell*.04,y+h,w+cell*.08,cell*.05);
  if(lit<.3){e.fillStyle=lit<.06?'#9fb4c8':lit<.18?'#ffd79a':'#ffb766';e.fillRect(x,y,w,h);e.fillStyle='rgba(0,0,0,.35)';e.fillRect(x,y+h*.55,w,h*.45);}}
 // The first texel stays blank wall: roofs, plinths and stair huts sample it.
 g.fillStyle='#fff';g.fillRect(0,size-2,2,2);
 const maps=[a,b].map(c=>{const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=phone?1:4;return t;});return maps;}
const [winMap,litMap]=windowMaps();
// Night tint: the land is painted in daylight colours and dimmed here to sit beside the district's moonlit stone.
// LAND is that tint for the ground and the towns: lifted so the kilometre to the nearest town can be walked by eye.
const NIGHT=new T.Color(.15,.19,.2),LAND=NIGHT.clone().multiplyScalar(5.2),landMat=new T.MeshLambertMaterial({vertexColors:true,color:LAND}),builtMat=new T.MeshLambertMaterial({vertexColors:true,color:LAND,map:winMap,emissive:0xffffff,emissiveMap:litMap,emissiveIntensity:.5});
// The land's surface detail, worked out per pixel from where it is in the world (no textures, no extra draws): broad
// patches of lusher and drier grass, mown-looking streaks that follow the ground, fine blade grain up close that fades
// with distance, bare earth on steep ground, and grit on roads and plazas. Vertex colour still says what the ground is.
landMat.onBeforeCompile=sh=>{sh.uniforms.uWorld={value:world.position};      // the live origin shift, so the pattern stays put when the world is moved under the player
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLandW;varying float vLandUp;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLandW=(modelMatrix*vec4(transformed,1.)).xyz;vLandUp=normalize(mat3(modelMatrix)*normal).y;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vLandW;varying float vLandUp;uniform vec3 uWorld;
float lh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ln(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+vec2(1,1)),f.x),f.y);}
float lf(vec2 p){return ln(p)*.5+ln(p*2.07+17.)*.3+ln(p*4.3+41.)*.2;}`).replace('#include <color_fragment>',`#include <color_fragment>
{vec2 w=vLandW.xz-uWorld.xz;float dist=length(vLandW-cameraPosition),near=1.-smoothstep(6.,38.,dist),mid=1.-smoothstep(60.,260.,dist);
 float green=clamp((diffuseColor.g-max(diffuseColor.r,diffuseColor.b))*9.,0.,1.);
 float broad=lf(w*.021),patch2=lf(w*.09+90.),streak=ln(vec2(w.x*.9+ln(w*.05)*6.,w.y*.07)),blade=ln(w*7.)*.6+ln(w*19.)*.4;
 vec3 grass=diffuseColor.rgb*mix(vec3(.62,.72,.5),vec3(1.22,1.16,.82),broad);          // lush to dry
 grass*=mix(1.,.8+.4*patch2,mid);grass*=mix(1.,.9+.2*streak,mid);grass*=mix(1.,.72+.56*blade,near);
 grass=mix(grass,grass*vec3(1.5,1.32,.7),smoothstep(.72,.9,lf(w*.05+200.))*.55*mid);  // drifts of flowers and seed heads
 vec3 earth=vec3(.3,.24,.17)*(dot(diffuseColor.rgb,vec3(.4))+.25)*(.8+.4*patch2);
 grass=mix(earth,grass,smoothstep(.72,.93,vLandUp+(.06*blade-.03)));                    // steep ground wears bare
 vec3 hard=diffuseColor.rgb*(mix(1.,.86+.28*ln(w*1.7),mid))*mix(1.,.8+.4*ln(w*11.),near);
 // trees and walls share this material. Foliage is broken into clumps of leaf and shadow, darker underneath and inside
 vec3 q=(vLandW-uWorld)*vec3(1.9,2.6,1.9);float leaf=ln(q.xz+q.y*.7)*.55+ln(q.xz*3.1-q.y*1.9)*.45,tuft=smoothstep(.3,.75,leaf);
 vec3 tree=diffuseColor.rgb*mix(vec3(.42,.5,.45),vec3(1.35,1.3,.85),tuft)*(.75+.35*smoothstep(-.2,.6,vLandUp));
 vec3 other=mix(diffuseColor.rgb,tree,green*mid);
 diffuseColor.rgb=mix(other,mix(hard,grass,green),smoothstep(.5,.6,vLandUp));}`);          // trees and walls share this material: only ground is dressed
 // Phones: the same look from fewer noise reads (two octaves for the broad patches, no flower drifts), as this covers most of the screen.
 if(phone)sh.fragmentShader=sh.fragmentShader.replace('return ln(p)*.5+ln(p*2.07+17.)*.3+ln(p*4.3+41.)*.2;','return ln(p)*.62+ln(p*2.6+17.)*.38;').replace(/ grass=mix\(grass,grass\*vec3\(1\.5,1\.32,\.7\)[^\n]*\n/,'\n');
};
landMat.customProgramCacheKey=()=>'land-detail-5'+(phone?'p':'');
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,236,200,1)');r.addColorStop(.25,'rgba(255,200,130,.55)');r.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
const lampMat=new T.PointsMaterial({map:glowTex,size:4.5,sizeAttenuation:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xffd9a6});

if(DARK){
 lighting?.set({environment:false});scene.environment=null;atmosphere?.set({fireflies:0,cones:0,life:0,dust:0});
 post?.setLights({lamps:()=>[]});post?.set({exposure:0,haze:0,rays:0,flare:0,grain:.045,bloom:.26,vignette:.34,murk:HUNT?.SIGHT||0});
 // Nothing writes itself out of green light in a dead city, and no code runs on its walls: palaces are simply there (matrix-world.js).
 if(G.edenMatrix){const M=G.edenMatrix,run=M.update;Object.assign(M,{form(){},unform(t,o,{onDone}={}){if(o)o.visible=false;onDone?.();},update:t=>run(t,0)});}
 dark=G.createOpenWorldDark({T,scene,camera,renderer,garden,phone,reduced,lights:[hemi,sun,...scene.children.filter(l=>l.isLight&&l!==hemi&&l!==sun)],landMats:[landMat,builtMat,lampMat]});
}

// The saved differences from the seed, per chunk. Everything else is regenerated.
const SAVE='open-world:'+seed,key=(cx,cz)=>cx+','+cz;let edits={};try{edits=JSON.parse(localStorage.getItem(SAVE)||'{}')||{};}catch{}
// dirty: chunks changed on this page that the server has not taken yet. Only those are sent.
const dirty=new Set(),saveEdits=k=>{if(k)dirty.add(k);try{localStorage.setItem(SAVE,JSON.stringify(edits));}catch{}sync.push();};
const dataCache=new Map(),live=new Map(),pending=new Map();
function dataOf(cx,cz){const k=key(cx,cz);let d=dataCache.get(k);if(!d){d=gen.chunk(cx,cz,edits[k]);dataCache.set(k,d);if(dataCache.size>200)dataCache.delete(dataCache.keys().next().value);}return d;}
function chunkSurface(d,x,z){const lx=(x-d.x0)/CELL,lz=(z-d.z0)/CELL,ix=Math.min(RES-1,Math.max(0,Math.floor(lx))),iz=Math.min(RES-1,Math.max(0,Math.floor(lz))),fx=lx-ix,fz=lz-iz,h=d.heights;
 const a=h[(iz+1)*N+ix+1],b=h[(iz+1)*N+ix+2],c=h[(iz+2)*N+ix+1];if(fx+fz<=1)return a+(b-a)*fx+(c-a)*fz;const e=h[(iz+2)*N+ix+2];return e+(c-e)*(1-fx)+(b-e)*(1-fz);}
const groundAt=(x,z)=>chunkSurface(dataOf(Math.floor(x/C),Math.floor(z/C)),x,z);
const timing={build:[],frames:[],attach:[],built:0,dropped:0},note=(list,v,max)=>{list.push(v);if(list.length>max)list.shift();};
const attr=(a,n)=>new T.BufferAttribute(a,n);
function attach(m){
 const t=performance.now(),k=key(m.cx,m.cz),old=live.get(k),group=new T.Group();group.position.set(m.x0,0,m.z0);
 const g=new T.BufferGeometry();g.setAttribute('position',attr(m.land.position,3));g.setAttribute('normal',attr(m.land.normal,3));g.setAttribute('color',attr(m.land.color,3));g.setIndex(attr(m.land.index,1));g.computeBoundingSphere();
 const land=new T.Mesh(g,landMat);land.receiveShadow=true;group.add(land);
 if(m.built){const b=new T.BufferGeometry();for(const [n,s] of [['position',3],['normal',3],['color',3],['uv',2]])b.setAttribute(n,attr(m.built[n],s));b.setIndex(attr(m.built.index,1));b.computeBoundingSphere();const mesh=new T.Mesh(b,builtMat);mesh.receiveShadow=true;group.add(mesh);}
 if(m.lamps){const p=new T.BufferGeometry();p.setAttribute('position',attr(m.lamps,3));p.computeBoundingSphere();group.add(new T.Points(p,lampMat));}
 group.updateMatrix();group.matrixAutoUpdate=false;for(const o of group.children){o.matrixAutoUpdate=false;o.updateMatrix();}
 if(old)drop(k,old);world.add(group);group.updateMatrixWorld(true);live.set(k,{cx:m.cx,cz:m.cz,group,triangles:m.triangles,sites:m.sites||[]});
 timing.built++;note(timing.build,m.ms||0,240);note(timing.attach,performance.now()-t,240);for(const s of m.sites||[])sites.add(s);
}
function drop(k,c){world.remove(c.group);for(const o of c.group.children)o.geometry.dispose();live.delete(k);for(const s of c.sites)sites.remove(s);}
// Chunk meshes come from a background worker; without one they are built here, a few milliseconds a frame.
let worker=null,job=0;const inFlight=new Map();
if(USE_WORKER)try{worker=new Worker('/world-worker.js?v=1');worker.postMessage({init:genOptions});
 worker.onmessage=e=>{const m=e.data,want=inFlight.get(m.id);inFlight.delete(m.id);if(want&&pending.get(want.k)===m.id){pending.delete(want.k);if(wanted(m.cx,m.cz))attach(m);}};
 worker.onerror=e=>{console.warn('World worker failed; building on the page instead.',e.message);worker=null;for(const {k} of inFlight.values())pending.delete(k);inFlight.clear();plan(centre.cx,centre.cz,true);};}catch{worker=null;}
let centre={cx:1e9,cz:1e9},queue=[];
const wanted=(x,z)=>(x-centre.cx)**2+(z-centre.cz)**2<=(RADIUS+1.5)**2;
function plan(cx,cz,force=false){
 if(!force&&cx===centre.cx&&cz===centre.cz)return;centre={cx,cz};queue=[];
 for(let x=cx-RADIUS;x<=cx+RADIUS;x++)for(let z=cz-RADIUS;z<=cz+RADIUS;z++){const d2=(x-cx)**2+(z-cz)**2,k=key(x,z);if(d2<=(RADIUS+.5)**2&&!live.has(k)&&!pending.has(k))queue.push([d2,x,z]);}
 queue.sort((a,b)=>a[0]-b[0]);
 for(const [k,c] of live)if(!wanted(c.cx,c.cz)){drop(k,c);timing.dropped++;}
}
function request(x,z){const k=key(x,z);if(worker){const id=++job;pending.set(k,id);inFlight.set(id,{k});worker.postMessage({id,cx:x,cz:z,edits:edits[k]||null});}
 else{const t=performance.now(),m=G.buildWorldChunkMesh(gen,gen.chunk(x,z,edits[k]));m.ms=performance.now()-t;attach(m);}}
function stream(budget){
 const start=performance.now();
 while(queue.length){if(worker&&inFlight.size>=3)break;const [,x,z]=queue.shift(),k=key(x,z);if(live.has(k)||pending.has(k))continue;request(x,z);if(!worker&&performance.now()-start>budget)break;}
}
function rebuild(cx,cz){const k=key(cx,cz);dataCache.delete(k);pending.delete(k);request(cx,cz);collision.cx=1e9;}

/* -------------------------------------------- landmarks far from the centre */
// The generator reserves plazas in distant towns; the hand-made landmark models stand on them. A plain block
// stands in until the player is near, and only one model is fetched at a time.
const sites=(()=>{
 const known=new Map(),shellMat=new T.MeshLambertMaterial({color:0xbdb7a8});let loading=false;
 function add(s){if(known.has(s.id))return;const L=layout.landmarks[s.kind],shell=new T.Mesh(new T.BoxGeometry(s.w,s.h,s.d),shellMat.clone());shell.material.color.set(L.color);shell.position.set(s.x,s.base+s.h/2,s.z);shell.receiveShadow=true;world.add(shell);known.set(s.id,{s,L,shell,model:null,state:'shell'});}
 function remove(s){const e=known.get(s.id);if(!e)return;release(e);world.remove(e.shell);e.shell.geometry.dispose();e.shell.material.dispose();known.delete(s.id);}
 function release(e){if(!e.model)return;world.remove(e.model);e.model.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();for(const m of [].concat(o.material)){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}});e.model=null;e.state='shell';e.shell.visible=true;}
 function update(p){
  for(const e of known.values()){const d=Math.hypot(p.x-e.s.x,p.z-e.s.z);
   if(e.state==='model'&&d>260)release(e);
   else if(e.state==='shell'&&d<170&&!loading&&G.showroomAssets?.model){loading=true;e.state='loading';const url='/assets/night/'+LANDMARK_URL[e.L.id]+'.glb';
    G.showroomAssets.model(url).then(gltf=>{loading=false;if(!known.has(e.s.id)){return;}const m=gltf.scene;if(phone)G.shrinkModelTextures?.(m,512,256);m.position.set(e.s.x,e.s.base,e.s.z);m.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.frustumCulled=true;}});world.add(m);m.updateMatrixWorld(true);e.model=m;e.state='model';e.shell.visible=false;})
     .catch(()=>{loading=false;e.state='failed';});}}
 }
 return {add,remove,update,inspect:()=>[...known.values()].map(e=>({id:e.s.id,landmark:e.L.id,x:e.s.x,z:e.s.z,state:e.state}))};
})();

/* --------------------------------------------------------------- doorway */
// The district is its own place: a lit stone doorway on its south side opens onto the free world, where anything can
// be built and broken. Building stays outside the district (fort-layer's noBuild); crossing the threshold says so.
const DOOR={x:layout.spawn[0],z:CORE.maxZ-4,open:7,h:6.2,post:1.4};
const doorWalls=[[DOOR.x-(DOOR.open+DOOR.post)/2,DOOR.z,DOOR.post,DOOR.post,DOOR.h+1],[DOOR.x+(DOOR.open+DOOR.post)/2,DOOR.z,DOOR.post,DOOR.post,DOOR.h+1]];
const inDistrict=(x,z)=>x>CORE.minX&&x<CORE.maxX&&z>CORE.minZ&&z<DOOR.z;
const doorway=(()=>{
 const g=new T.Group();g.name='Doorway to the free world';
 const stone=new T.MeshLambertMaterial({color:new T.Color(0x9a8f7c).multiply(NIGHT).multiplyScalar(4.2)});
 const glow=new T.MeshBasicMaterial({color:0xffc98a});
 const veil=new T.MeshBasicMaterial({color:0xffd9a8,transparent:true,opacity:.12,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending});
 const box=(w,h,d,x,y,z,m=stone)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o;};
 const side=(DOOR.open+DOOR.post)/2;
 for(const s of [-1,1]){box(DOOR.post,DOOR.h,DOOR.post,DOOR.x+s*side,DOOR.h/2,DOOR.z);box(DOOR.post+.5,.5,DOOR.post+.5,DOOR.x+s*side,.25,DOOR.z);
  box(.12,DOOR.h-1.2,.12,DOOR.x+s*(DOOR.open/2+.07),DOOR.h/2-.2,DOOR.z,glow);}
 box(DOOR.open+DOOR.post*2+.8,1.1,DOOR.post+.3,DOOR.x,DOOR.h+.55,DOOR.z);box(DOOR.open,.12,.12,DOOR.x,DOOR.h-.07,DOOR.z,glow);
 box(DOOR.open,DOOR.h-.1,.02,DOOR.x,(DOOR.h-.1)/2,DOOR.z,veil);
 // Over the opening: where it leads, on each face.
 const sign=text=>{const c=document.createElement('canvas');c.width=1024;c.height=128;const x=c.getContext('2d');
  x.fillStyle='#1d1914';x.fillRect(0,0,1024,128);x.fillStyle='#ffd7a0';x.font='600 74px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,512,68);
  const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c)});m.map.colorSpace=T.SRGBColorSpace;return m;};
 for(const s of [-1,1]){const m=new T.Mesh(new T.PlaneGeometry(DOOR.open+1.6,(DOOR.open+1.6)/8),sign(s<0?'THE FREE WORLD':'THE DISTRICT'));m.position.set(DOOR.x,DOOR.h+.55,DOOR.z+s*(DOOR.post/2+.16));if(s<0)m.rotation.y=Math.PI;g.add(m);}
 if(HUNT)g.visible=false;// there is no way out of that city
 world.add(g);return g;})();

/* ----------------------------------------------------------------- player */
const collision={walls:[],rev:0,cx:1e9,cz:1e9,near:null};let wasInside=null;
const nearCore=(x,z,m)=>x>CORE.minX-m&&x<CORE.maxX+m&&z>CORE.minZ-m&&z<CORE.maxZ+m;
function collide(cx,cz){
 const near=!!garden&&nearCore(pos.x,pos.z,40);if(cx===collision.cx&&cz===collision.cz&&near===collision.near)return;collision.cx=cx;collision.cz=cz;collision.near=near;
 const walls=[];for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz+1;z++)walls.push(...gen.colliders(dataOf(x,z)).walls);
 if(near)walls.push(...garden.district.walls,...(HUNT?[]:doorWalls));collision.walls=walls;collision.rev++;}
function findStart(){
 if(Q.get('at')){const [x,z]=Q.get('at').split(',').map(Number);if(Number.isFinite(x)&&Number.isFinite(z))return [x,z];}
 // Inside the district, a few steps from the doorway and facing it (yaw 0 looks south, to +z).
 return garden?[DOOR.x,HUNT?layout.spawn[1]:DOOR.z-14]:[gen.line(0,0),0];
}
const [sx,sz]=findStart(),profile=G.playerBodyProfile({height:176,shoulders:1});
const pos=new T.Vector3(sx,groundAt(sx,sz)+1.75,sz),aim=pos.clone().add(new T.Vector3(0,0,garden&&!Q.get('at')?5:-5)),vel=new T.Vector3(),keys=new Set(),motion=G.createPlayerMotion();
let tick=0,movement,yaw=garden&&!Q.get('at')&&!HUNT?0:Math.PI,pitch=0;const sway={bump:noop},footsteps=DARK&&G.createFootsteps?.()||{step:noop,land:noop,slide:noop};// in a silent city your own steps are the loudest thing
const underfoot=p=>inDistrict(p?.x??pos.x,p?.z??pos.z)||motion.inspect?.().height>1.2?'stone':'grass';
if(Q.get('yaw'))yaw=+Q.get('yaw');
collide(Math.floor(sx/C),Math.floor(sz/C));
const noSurfaces=[];
// The Sky Realm (sky-realm.js): a floating island each for you and the lords. Its tops are ground to the fort's rules.
const realmAt={x:Math.round(DOOR.x),z:Math.round(DOOR.z+230)},realm=!HUNT&&Q.get('realm')!=='0'&&G.createSkyRealm&&G.SkyPlans?G.createSkyRealm({T,seed,phone,Q,home:{...realmAt,y:gen.surface(realmAt.x,realmAt.z)}}):null;
const skyGround=realm?(x,z)=>realm.top(x,z)??groundAt(x,z):groundAt,skyRule=realm?(x,z)=>realm.top(x,z)??gen.surface(x,z):gen.surface;
let skySurfaces=null,skyWith=null;
let fort=null;      // the fort layer (fort-layer.js), made below; it merges these boxes with fort pieces and rubble
const hostSurfaces=()=>{const base=collision.near?garden.district.surfaces:noSurfaces;if(!realm)return base;if(skyWith!==base||skySurfaces.length!==base.length+realm.surfaces.length){skyWith=base;skySurfaces=base.concat(realm.surfaces);}return skySurfaces;};
const parkour=G.createParkour({T,walls:()=>fort?fort.colliders().walls:collision.walls,surfaces:()=>fort?fort.colliders().surfaces:hostSurfaces(),ground:groundAt,
 revision:()=>'open'+collision.rev+(fort?':'+fort.world.rev+':'+fort.debris.colliders().rev:''),
 player:{pos,aim,vel,motion,keys,bodyDimensions:()=>profile,crouchHeld:()=>movement.crouchHeld,sway,footsteps,surface:underfoot,requestDraw:noop,onFall:d=>apple?.fallDamage(d)}});
const shiftHeight=d=>{pos.y+=d;aim.y+=d;};
const constrain=(next,previous,feet=0,body=null)=>{if(collision.near){if(pyramidGate.blocks(next))next.copy(previous);else if(!body&&garden.district.blocks(next,feet))next.copy(previous);}return next;};
movement=G.createPlayerMovement({momentumEnabled:()=>true,T,targetPosition:pos,targetAim:aim,walkVelocity:vel,motion,keys,bodyDimensions:()=>profile,sway,footsteps,surfaceAt:underfoot,puff:noop,hitStop:noop,kick:noop,requestDraw:noop,
 obstacle:()=>false,groundHeight:p=>groundAt(p.x,p.z),
 prepareWalking(){const h=motion.inspect().height,floor=parkour.supportAt(pos.x,pos.z,pos.y-1.75-h+.45,profile.radius);shiftHeight(1.75+floor+h-pos.y);},
 shiftHeight,state:{ready:true},modalOpen:()=>false,fistsEngaged:()=>false,parkour:()=>parkour,pk:()=>parkour,parkourOn:()=>true,garden:{constrain},expedition:{canMove:()=>true,constrain:noop},now:()=>tick*1000/60,playerBody:{downed:()=>false,anim:noop}});
const held=new Set();let edges=0,travelled=0,stuck=0,taken=false,stride=0;
function simulate(){
 if(taken||HUNT?.over||apple?.dead()){edges=0;return;}
 tick++;keys.clear();for(const k of ['w','s','a','d','shift','space'])if(held.has(k))keys.add(k);movement.crouchHeld=held.has('c');
 aim.copy(pos).add(new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5));
 const bx=pos.x,bz=pos.z;
 if(FLY){pos.x+=Math.sin(yaw)*FLY/60;pos.z+=Math.cos(yaw)*FLY/60;pos.y=groundAt(pos.x,pos.z)+38;}
 else{if(edges&2){parkour.crouchPressed();if(movement.crouchHeld)movement.startSlide();}if(edges&1)movement.jump();
  movement.move(1/60,tick);movement.updateJump(1/60);movement.updateCrouch(1/60);movement.updateAir(1/60,Math.hypot(vel.x,vel.z),motion.inspect().airborne,tick);}
 if(HUNT&&garden&&HUNT.edge(pos,CORE,DOOR.z)){vel.x=vel.z=0;}
 edges=0;const moved=Math.hypot(pos.x-bx,pos.z-bz);travelled+=moved;
 if(DARK&&!FLY&&!motion.inspect().airborne&&moved<1){stride+=moved;const v=moved*60;if(stride>(v>4.5?1.75:1.25)){stride=0;footsteps.step(underfoot(pos),v);}}
 fort?.simulate();
 if(AUTO&&!FLY){stuck=moved<.01?stuck+1:0;if(stuck>60){yaw+=Math.PI/2;stuck=0;}}
 collide(Math.floor(pos.x/C),Math.floor(pos.z/C));
}

/* --------------------------------------------- changing the world, and saving it */
// The first kind of saved difference: a generated building knocked down. It stays down for everyone on this seed.
function buildingAhead(range=70){
 const o={x:pos.x,y:pos.y,z:pos.z},d={x:Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:Math.cos(yaw)*Math.cos(pitch)};let best=null,bt=range;
 const cx=Math.floor(pos.x/C),cz=Math.floor(pos.z/C);
 for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz+1;z++)for(const b of dataOf(x,z).buildings){let t0=0,t1=bt,hit=true;
  for(const [p,v,lo,hi] of [[o.x,d.x,b.x0,b.x1],[o.y,d.y,b.base-3,b.tier?b.tier.top:b.top],[o.z,d.z,b.z0,b.z1]]){if(Math.abs(v)<1e-9){if(p<lo||p>hi){hit=false;break;}}else{const a=(lo-p)/v,e=(hi-p)/v;t0=Math.max(t0,Math.min(a,e));t1=Math.min(t1,Math.max(a,e));if(t0>t1){hit=false;break;}}}
  if(hit&&t0<bt){bt=t0;best={id:b.id,cx:x,cz:z,distance:t0};}}
 return best;
}
function demolish(target=buildingAhead()){if(!target)return null;const k=key(target.cx,target.cz),e=edits[k]||(edits[k]={gone:[]});if(!e.gone.includes(target.id))e.gone.push(target.id);saveEdits(k);rebuild(target.cx,target.cz);return target;}
function applyEdits(next){const changed=new Set([...Object.keys(edits),...Object.keys(next)].filter(k=>JSON.stringify(edits[k])!==JSON.stringify(next[k])));edits=next;try{localStorage.setItem(SAVE,JSON.stringify(edits));}catch{}
 for(const k of changed){dataCache.delete(k);if(live.has(k)){const [x,z]=k.split(',').map(Number);rebuild(x,z);}}}
function resetEdits(){dirty.clear();applyEdits({});sync.reset();}
const unionGone=(a,b)=>{const s=new Set([...(a?.gone||[]),...(b?.gone||[])]);return s.size?{gone:[...s].sort()}:null;};
// An answer from the server, merged with what this page changed and the server has not taken yet: a pull that lands
// in the middle of a change (or was sent before it) never brings back a building just knocked down here.
// partial: only the chunks changed since the version this page had; otherwise the whole world (after a reset, say).
function fromServer(data,first){
 const next=data.partial?{...edits}:{};
 for(const [k,e] of Object.entries(data.edits||{}))if(e?.gone?.length)next[k]={gone:[...e.gone]};
 // The first answer: what was knocked down on this device while no server answered goes up now.
 if(first)for(const [k,e] of Object.entries(edits))if(e?.gone?.some(id=>!next[k]?.gone?.includes(id)))dirty.add(k);
 for(const k of dirty){const u=unionGone(next[k],edits[k]);if(u)next[k]=u;}
 applyEdits(next);
}
// A world server, when one answers, keeps the differences for everyone (server/open-world.mjs). Without it they stay on this device.
const sync=(()=>{const social=G.showroomDeployment?.socialApi||'/api/social/',base=(G.showroomDeployment?.openWorldApi||social.replace(/social\/$/,'open-world/'))+encodeURIComponent(seed);let online=false,version=-1,timer=0;
 // No server at all (the static site) answers 404 and is left alone; a slow or briefly missing one is tried again.
 let gaveUp=false,retry=5000;
  // Answers older than what this page already has are dropped (a slow pull overtaken by a push).
 function accept(data){if(typeof data?.version!=='number'||data.version<version&&data.partial)return;const first=version<0;
  if(data.version!==version||data.partial&&Object.keys(data.edits||{}).length||first)fromServer(data,first);version=data.version;if(dirty.size)push();}
 async function pull(){if(gaveUp)return;try{const r=await fetch(base+(version>=0?'?since='+version:''),{signal:AbortSignal.timeout(8000)});if(r.status===404||r.status===405){gaveUp=true;online=false;return;}if(!r.ok)throw 0;const data=await r.json();online=true;retry=5000;accept(data);}
  catch{online=false;setTimeout(pull,retry);retry=Math.min(60000,retry*2);}}
 // Only the chunks changed here go up, with the version this page has, so the answer is just what is new to it.
 let sending=false;
 function push(){if(!online||!dirty.size)return;clearTimeout(timer);timer=setTimeout(send,300);}
 async function send(){if(sending){push();return;}const keys=[...dirty],body={};for(const k of keys)if(edits[k])body[k]=edits[k];sending=true;
  try{const r=await fetch(base,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({edits:body,since:version})});
   if(r.ok){const data=await r.json();for(const k of keys)if(JSON.stringify(edits[k])===JSON.stringify(body[k]))dirty.delete(k);accept(data);}
   else if(r.status===400||r.status===409)for(const k of keys)dirty.delete(k);      // never accepted (another world's file): stop sending it
  }catch{}finally{sending=false;}}
 async function reset(){if(!online)return;try{const r=await fetch(base,{method:'DELETE'});if(r.ok)version=(await r.json()).version;}catch{}}
 // Both sides generate the starting chunk and compare fingerprints: a mismatch means the page and server files are out of step.
 async function agree(cx,cz){try{const r=await fetch(base+'/chunk/'+cx+','+cz,{signal:AbortSignal.timeout(8000)});if(!r.ok)return null;return (await r.json()).fingerprint===fingerprint(gen.chunk(cx,cz,edits[key(cx,cz)]));}catch{return null;}}
 if(Q.get('server')!=='0'){pull();setInterval(()=>{if(online&&!document.hidden)pull();},5000);}
 return {push,pull,reset,agree,get online(){return online;},get version(){return version;},get dirty(){return [...dirty];}};})();

function fingerprint(data){let h=2166136261;const eat=v=>{h^=v;h=Math.imul(h,16777619);};for(let i=0;i<data.heights.length;i+=7)eat(Math.round(data.heights[i]*1000)|0);
 for(const b of data.buildings){eat(Math.round(b.x0*100)|0);eat(Math.round(b.z1*100)|0);eat(Math.round(b.top*100)|0);}for(const p of data.props)eat(Math.round(p.x*100)|0);eat(data.roads.length);eat(data.sites.length);return (h>>>0).toString(16);}
/* ------------------------------------------------- building and destruction */
// The fort layer (fort-layer.js) brings fort-rules.js building, the weapons, falling debris, sieges and shared fort
// worlds. Here it gets this world's ground, its solid boxes, and the generated buildings as things a rocket can hit.
const NEAR=[-1,0,1];
function nearBuildings(x,z,fn){const cx=Math.floor(x/C),cz=Math.floor(z/C);for(const a of NEAR)for(const b of NEAR){const d=dataOf(cx+a,cz+b);for(const bl of d.buildings)fn(bl,cx+a,cz+b);}}
const boxesOf=b=>{const out=[[b.x0,b.base-3,b.z0,b.x1,b.top,b.z1]];if(b.tier)out.push([b.tier.x0,b.top-.1,b.tier.z0,b.tier.x1,b.tier.top,b.tier.z1]);if(b.hut)out.push([b.hut.x0,b.top-.1,b.hut.z0,b.hut.x1,b.hut.top,b.hut.z1]);return out;};
function rayBox(o,d,q,max){let t0=0,t1=max,axis=-1,sign=0;for(let k=0;k<3;k++){const lo=q[k],hi=q[k+3];if(Math.abs(d[k])<1e-9){if(o[k]<lo||o[k]>hi)return null;continue;}
 let a=(lo-o[k])/d[k],b=(hi-o[k])/d[k],s=-1;if(a>b){const t=a;a=b;b=t;s=1;}if(a>t0){t0=a;axis=k;sign=s;}t1=Math.min(t1,b);if(t0>t1)return null;}
 if(axis<0)return null;const n=[0,0,0];n[axis]=sign;return {t:t0,normal:n};}
// What a shot or a rocket meets that is not a fort piece: generated buildings (which can be destroyed) and the district's walls (which cannot).
function outsideRay(o,d,range){
 let best=null;
 nearBuildings(o[0],o[2],(b,cx,cz)=>{for(const q of boxesOf(b)){const h=rayBox(o,d,q,best?best.t:range);if(h&&(!best||h.t<best.t))best={t:h.t,normal:h.normal,building:b,cx,cz};}});
 if(collision.near)for(const [x,z,w,dd,top] of garden.district.walls){const h=rayBox(o,d,[x-w/2,-1,z-dd/2,x+w/2,top,z+dd/2],best?best.t:range);if(h&&(!best||h.t<best.t))best={t:h.t,normal:h.normal,building:null};}
 if(best)best.point=[o[0]+d[0]*best.t,o[1]+d[1]*best.t,o[2]+d[2]*best.t],best.mat='stone';
 return best;
}
// Generated buildings take damage from blasts and come down when it is enough: a house to a few rockets, a tower to many.
const damage=new Map(),hpOf=b=>{const h=(b.tier?b.tier.top:b.top)-b.base;return 500+(b.x1-b.x0)*(b.z1-b.z0)*h*.6;};
const falling=[];
function harm(b,cx,cz,amount){
 if(edits[key(cx,cz)]?.gone?.includes(b.id))return;
 const total=(damage.get(b.id)||0)+amount,hp=hpOf(b);damage.set(b.id,total);
 if(total>=hp){damage.delete(b.id);topple(b,cx,cz);}else fort?.status('Building '+Math.round(total/hp*100)+'% down');
}
function onBlast(c,r,power){
 let any=false;
 nearBuildings(c[0],c[2],(b,cx,cz)=>{let d=Infinity;for(const q of boxesOf(b)){const dx=Math.max(q[0]-c[0],0,c[0]-q[3]),dy=Math.max(q[1]-c[1],0,c[1]-q[4]),dz=Math.max(q[2]-c[2],0,c[2]-q[5]);d=Math.min(d,Math.hypot(dx,dy,dz));}
  if(d<=r+.6){any=true;harm(b,cx,cz,power*(d<.3?1:.6));}});
 return any;
}
const shellMat=new T.MeshLambertMaterial({color:NIGHT.clone().multiplyScalar(2.2),map:winMap});
// A building coming down: the saved difference first (so it stays down for everyone), then the show. Its shell sinks
// into a rising cloud of dust while real fragments tumble off the top, and what is left is a low pile to climb.
function topple(b,cx,cz){
 demolish({id:b.id,cx,cz});mode?.razed();for(let i=0;i<3;i++)fort?.debris.dropSolid('b:'+b.id+(i?':'+i:''));
 const top=b.tier?b.tier.top:b.top,h=top-b.base,w=b.x1-b.x0,dp=b.z1-b.z0,mx=(b.x0+b.x1)/2,mz=(b.z0+b.z1)/2;
 const geo=new T.BoxGeometry(w,h,dp),shell=new T.Mesh(geo,shellMat);shell.position.set(mx,b.base+h/2,mz);world.add(shell);
 falling.push({shell,geo,b,h,t:0,mx,mz,w,dp});
 const fx=fort?.fx,debris=fort?.debris;fort?.sound?.('topple',[mx,b.base,mz],{h,w,d:dp});
 if(fx){fx.flash(mx,b.base+2,mz,2.4);for(let k=0;k<(phone?4:10);k++)fx.puff(b.x0+Math.random()*w,b.base+.5,b.z0+Math.random()*dp,3.2,'stone',phone?1:2);}
 if(debris){debris.groundNear(mx,mz,Math.max(w,dp)/2+12);const n=phone?16:70,seedB=(Math.imul(cx,73856093)^Math.imul(cz,19349663))>>>0;
  for(let k=0;k<n;k++){const u=Math.random(),v=Math.random(),y=b.base+h*(.55+.45*Math.random()),x=b.x0+u*w,z=b.z0+v*dp,ox=(u-.5)*2,oz=(v-.5)*2;
   debris.fragment('stone',x,y,z,ox*3,Math.random()*2,oz*3,seedB,k);}}
 const dist=Math.hypot(mx-pos.x,mz-pos.z);fort?.status(dist<160?'It is coming down':'A building came down');
}
function updateFalling(dt){
 for(let i=falling.length-1;i>=0;i--){const f=falling[i];f.t+=dt;const k=Math.min(1,f.t/2.6),drop=k*k*f.h;
  f.shell.position.y=f.b.base+f.h/2-drop;f.shell.rotation.z=Math.sin(f.t*9)*.012*(1-k);f.shell.rotation.x=Math.sin(f.t*7.3)*.01*(1-k);
  if(fort&&Math.random()<dt*(phone?6:18))fort.fx.puff(f.b.x0+Math.random()*f.w,f.b.base+.3+Math.random()*2,f.b.z0+Math.random()*f.dp,3.5,'stone',1);
  // Standing on it or beside it while it comes down: falling stone and the roof going from under your feet.
  if(fort&&k<.85&&pos.x>f.b.x0-2&&pos.x<f.b.x1+2&&pos.z>f.b.z0-2&&pos.z<f.b.z1+2&&pos.y<f.b.base+f.h+3)fort.hurt(dt*48,'debris');
  if(k>=1){world.remove(f.shell);f.geo.dispose();falling.splice(i,1);}}
}
function hostSolids(x,z,r){const out=[];nearBuildings(x,z,b=>{if(Math.abs((b.x0+b.x1)/2-x)>r+40||Math.abs((b.z0+b.z1)/2-z)>r+40)return;boxesOf(b).forEach((q,i)=>out.push({id:'b:'+b.id+(i?':'+i:''),box:q}));});return out;}
const fortCode=((seed>>>0)&0xffffff).toString(16).toUpperCase().padStart(6,'0'),worldApi=(G.showroomDeployment?.openWorldApi||(G.showroomDeployment?.socialApi||'/api/social/').replace(/social\/$/,'open-world/'))+encodeURIComponent(seed);
fort=G.createFortLayer({T,parent:world,camera,renderer,phone,shadows:false,Q,seed,groundAt:skyGround,ruleGround:skyRule,flatGround:false,tint:NIGHT.clone().multiplyScalar(4.6),
 outside:()=>({walls:collision.walls,surfaces:hostSurfaces(),rev:collision.rev}),outsideRay,hostSolids,onBlast,
 onOutsideHit(hit){if(hit.building)fort.status('Bullets barely mark it. Rockets and charges bring it down.');},
 player:{pos,vel,yaw:()=>yaw,pitch:()=>pitch,nudgePitch:d=>{pitch=Math.min(1.3,pitch+d);},parkour,motion,held,
  respawn(){if(realm){realm.goHome();return;}const y=groundAt(sx,sz)+1.75,d=new T.Vector3(sx-pos.x,y-pos.y,sz-pos.z);pos.add(d);aim.add(d);vel.set(0,0,0);}},
 saveKey:()=>fort?.lab.net&&fort.lab.net.state!=='local'?null:'open-world-fort:'+seed,
 fortApi:worldApi+'/fort',autoRoom:realm||Q.get('server')==='0'||Q.get('fort')==='local'?null:fortCode,   // the sky realm is each visitor's own: its islands are not ground to a shared server

 noBuild:(()=>{const no=(x,z,op)=>{if(garden&&inDistrict(x*.5,z*.5)/* pieces count in half-metre cells */){no.why='No building in the district. Go through the doorway to the free world.';return true;}if(realm?.noBuild(x,z,op)){no.why=realm.noBuild.why;return true;}return false;};return garden||realm?no:null;})(),
 ui:{help:$('help'),status:$('status'),tools:$('tools'),options:$('options')}});
fort.setHelpTail('\nClick to look · WASD move · Shift sprint · Space jump · C crouch\nE gates · F rocket · G charge · number keys or the bar pick a tool'+(dark?'\nV torch':'')+(realm?'\nH your island · B buildings, traps and altars · L the lords':''));
fort.loadSaved();fort.render.rebuildAll();fort.render.syncOutlines();
fort.plug();
realm?.start({fort,parent:world,pos,tint:NIGHT.clone().multiplyScalar(4.6),teleport(x,y,z,face){const d=new T.Vector3(x-pos.x,y+1.75-pos.y,z-pos.z);pos.add(d);aim.add(d);vel.set(0,0,0);motion.reset?.();if(face!==undefined){yaw=face;pitch=0;}}});
fort.debris.ready.then(()=>fort.prewarm(scene,[new T.Mesh(new T.BoxGeometry(1,1,1),shellMat)]));

/* ------------------------------------------------------------------ input */
const KEY={KeyW:'w',KeyS:'s',KeyA:'a',KeyD:'d',ShiftLeft:'shift',ShiftRight:'shift',Space:'space',KeyC:'c',ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
addEventListener('keydown',e=>{const city=apple?.on&&!mode?.busy();if(!city&&mode?.key(e))return;if(e.code==='KeyV'&&dark){if(!e.repeat)torchSwitch();return;}if(!city&&realm?.key(e)){e.preventDefault();return;}const k=KEY[e.code];if(k&&!e.repeat){e.preventDefault();held.add(k);if(k==='space')edges|=1;if(k==='c')edges|=2;return;}if(!e.repeat&&!k&&!city)fort.controls.key(e.code);});
addEventListener('keyup',e=>{const k=KEY[e.code];if(k)held.delete(k);});
const look=(dx,dy,s)=>{yaw-=dx*s;pitch=Math.max(-1.3,Math.min(1.3,pitch-dy*s));};
const canvas=renderer.domElement,locked=()=>document.pointerLockElement===canvas;
canvas.addEventListener('mousedown',e=>{if(phone||mode?.busy())return;if(!locked()){canvas.requestPointerLock?.();return;}if(apple?.on)return;if(e.button===0){if(!realm?.press())fort.controls.press();}else if(e.button===2)fort.controls.alt();});
addEventListener('mouseup',e=>{if(e.button===0)fort.controls.release();});canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(locked()&&!apple?.on)fort.controls.wheel(Math.sign(e.deltaY));},{passive:true});
for(const b of document.querySelectorAll('#pads button')){const kind=b.dataset.pad;
 const down=e=>{e.preventDefault();b.classList.add('down');if(kind==='use')fort.controls.press();else if(kind==='alt')fort.controls.alt();else if(kind==='turn')fort.controls.turn();else if(kind==='light')torchSwitch();else if(kind==='jump'){held.add('space');edges|=1;}};
 const up=e=>{e.preventDefault();b.classList.remove('down');if(kind==='use')fort.controls.release();if(kind==='jump')held.delete('space');};
 b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);}
addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement&&!apple?.armed())look(e.movementX,e.movementY,.0024);});
// Touch: the left half is a walking stick (push far to sprint), the right half looks around, two fingers on the right jump.
const touches=new Map();
const stick=()=>{for(const k of ['w','s','a','d','shift'])held.delete(k);for(const t of touches.values())if(t.left){const dx=t.x-t.x0,dy=t.y-t.y0;if(dy<-18)held.add('w');if(dy>18)held.add('s');if(dx<-18)held.add('a');if(dx>18)held.add('d');if(Math.hypot(dx,dy)>90)held.add('shift');}};
renderer.domElement.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches)touches.set(t.identifier,{left:t.clientX<innerWidth/2,x0:t.clientX,y0:t.clientY,x:t.clientX,y:t.clientY});if([...touches.values()].filter(t=>!t.left).length>1)edges|=1;},{passive:false});
renderer.domElement.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){const s=touches.get(t.identifier);if(!s)continue;if(!s.left){if(apple?.armed())apple.touchLook(t.clientX-s.x,t.clientY-s.y);else look(t.clientX-s.x,t.clientY-s.y,.005);}s.x=t.clientX;s.y=t.clientY;}stick();},{passive:false});
const lift=e=>{for(const t of e.changedTouches)touches.delete(t.identifier);stick();};renderer.domElement.addEventListener('touchend',lift);renderer.domElement.addEventListener('touchcancel',lift);
function torchSwitch(){if(!dark||taken)return;hollow?.sound.click(!dark.on);dark.toggle();for(const b of document.querySelectorAll('#pad-light,[data-city=light]'))b.classList.toggle('off',!dark.on);}
if(!dark)$('pad-light')?.remove();
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();fort.fx.resize(innerHeight,camera.fov);}
addEventListener('resize',resize);resize();
if(AUTO){held.add('w');held.add('shift');}

/* ---------------------------------------------------------------- loading */
// What the loading bar waits for: the district's textures, its landmark models (the ones the expedition also waits
// for; never more than 40 s of them), the first chunks of land around the player, and the physics for debris.
const loadStart=performance.now();let districtReady=!garden,physicsReady=false,loadDone=false,firstChunks=0;
// Nobody is looking yet: the loaders may decode and upload in long runs (asset-loader.js, night-district.js, world-props.js).
if(mode)G.edenLoadingHidden??=()=>!loadDone||document.body.classList.contains('fw-warming');
garden?.ready.then(()=>{districtReady=true;},()=>{districtReady=true;});
fort.debris.ready.then(()=>{physicsReady=true;},()=>{physicsReady=true;});
function loading(now){
 if(loadDone||!mode)return;
 load('district',districtReady?1:Math.min(.9,(now-loadStart)/9000));
 let art=1;if(garden){const m=garden.district.inspect().models,ids=garden.warmupLandmarks,req=garden.requiredLandmarks;
  const settled=id=>m[id]==='model'||m[id]==='fallback',reqDone=req.every(settled),warm=ids.filter(settled).length/Math.max(1,ids.length);
  art=reqDone&&(warm>=1||now-loadStart>40000)?1:Math.min(.98,warm);}
 load('art',art);
 firstChunks=Math.max(firstChunks,live.size+queue.length+pending.size);load('land',G.openWorld?.ready?1:live.size/Math.max(9,firstChunks));
 load('physics',physicsReady?1:.3);
 if(districtReady&&art>=1&&G.openWorld?.ready&&physicsReady||now-loadStart>90000){loadDone=true;const straight=AUTO||Q.get('title')==='0'||!!Q.get('at'),warm=warmCity();mode.warming=warm;if(straight)warm.finally(()=>mode.ready(true));else mode.ready(false);}
}

// The first look at anything costs a freeze: its shader is built, its pictures are copied to the graphics card, its first
// draw is prepared. So behind the title card (which is opaque meanwhile) the city is finished and looked at once from
// every side: people and guns made, every picture uploaded, then the eye is carried round the district (`tour`).
let tour=null,remains=null;
async function warmCity(){
 if(!apple||!dark||Q.get('warm')==='0'){apple?.begin();dark?.walkAll();return;}
 document.body.classList.add('fw-warming');const t0=performance.now(),steps=warmCity.steps={},mark=n=>{steps[n]=Math.round(performance.now()-t0);},beat=()=>new Promise(r=>setTimeout(r,0)),limit=(p,ms)=>Promise.race([Promise.resolve(p).catch(()=>{}),new Promise(r=>setTimeout(r,ms))]);
 try{
  if(G.createRemains&&Q.get('remains')!=='0'){remains=G.createRemains({T,scene,walls:garden.district.walls,core:CORE,ground:groundAt,seed,phone,keep:[[11.7,-30,5],[-12,-34,6],[11.7,-108,8],[DOOR.x,DOOR.z,7]]});districtParts.push(remains.group);collision.rev++;}
  await limit(Promise.all([apple.begin(),remains?.ready]),15000);mark('city');dark.walkAll();mark('dark');await limit(post?.warm?.(),4000);mark('post');await limit(apple.combat.primeViewAsync(),6000);mark('hands');apple.combat.primeView();await beat();mark('hands drawn');
  // The sound engines are made now, asleep; the click on START only wakes them.
  footsteps.prime?.();await beat();hollow?.sound.wake();await beat();fort.lab?.audio?.start?.();await beat();G.btrSfx?.('');await beat();
  const seen=new Set(),take=t=>{if(t?.isTexture&&!t.isRenderTargetTexture&&!t.isVideoTexture&&t.image&&!seen.has(t))seen.add(t);};
  scene[phone?'traverseVisible':'traverse'](q=>{for(const m of [].concat(q.material||[])){for(const v of Object.values(m))take(v);for(const u of Object.values(m.uniforms||{}))[].concat(u?.value||[]).forEach(take);}});
  let t=performance.now();for(const x of seen){try{G.edenUploadPacer?.release(x);renderer.initTexture(x);}catch{}if(performance.now()-t>24){await beat();t=performance.now();}}
  mark('pictures '+seen.size);const y=1.75,spots=(phone?[[12,-30],[12,-62],[-20,-60],[50,-62]]:[[12,-30],[12,-62],[-20,-60],[50,-62],[12,-100],[-62,-62],[86,-62],[50,-105],[-40,-105]]);tour=[];
  for(const [x,z] of spots)for(let k=0;k<4;k++)for(let n=0;n<(phone?2:3);n++)tour.push([x,z,k*Math.PI/2+Math.PI,y]);
  // He is looked at too, close by, so his first appearance is not a stumble.
  hollow?.show?.(true);await limit(new Promise(r=>{tour.done=r;}),14000);mark('looked');
  // The sharpness this machine can hold is found now, with the title still up: changing it in play is a stumble of its own.
  for(let i=0;i<(phone?2:1)&&quality;i++){tour=Array.from({length:48},()=>[12,-62,Math.PI,y]);await limit(new Promise(r=>{tour.done=r;}),3000);
   const f=timing.frames.slice(-36).sort((a,b)=>a-b),mid=f[f.length>>1],r=renderer.getPixelRatio();steps['frame at '+r]=+mid.toFixed(1);if(mid<20||r<=.75)break;quality.setMax(r-.25);}
 }catch(e){console.warn('Warm-up cut short',e);}
 finally{tour=null;mark('tour');hollow?.show?.(false);document.body.classList.remove('fw-warming');quality?.pause?.();warmCity.ms=Math.round(performance.now()-t0);}
}

/* ------------------------------------------------------------------- loop */
const viewer={position:new T.Vector3()};
const hud=$('hud');let last=performance.now(),acc=0,hudAt=0,rebases=0,gripsView=null,failed=false,nightSet=false,errors=0;
// Frame and draw-call numbers are for developers (?debug); players see where they are and what they have done.
const debugHud=Q.get('debug')!==null;if(debugHud||!mode)hud.style.display='block';
const outside=(x,z)=>Math.hypot(Math.max(CORE.minX-x,0,x-CORE.maxX),Math.max(CORE.minZ-z,0,z-CORE.maxZ));
function showDistrict(on){if(on===districtShown)return;districtShown=on;for(const p of districtParts){if(on)p.visible=p.userData.openWasVisible??true;else{p.userData.openWasVisible=p.visible;p.visible=false;}}renderer.shadowMap.needsUpdate=true;}
function stats(){
 const f=[...timing.frames].sort((a,b)=>a-b),avg=l=>l.length?l.reduce((s,v)=>s+v,0)/l.length:0,info=renderer.info;
 return {fps:f.length?1000/avg(f):0,frameMs:{avg:avg(f),p95:f[Math.floor(f.length*.95)]||0,max:f[f.length-1]||0},chunks:live.size,waiting:queue.length+pending.size,built:timing.built,dropped:timing.dropped,
  buildMs:{avg:avg(timing.build),max:timing.build.length?Math.max(...timing.build):0},attachMs:{avg:avg(timing.attach),max:timing.attach.length?Math.max(...timing.attach):0},
  drawCalls:info.render.calls,triangles:info.render.triangles,geometries:info.memory.geometries,textures:info.memory.textures,walls:collision.walls.length,position:[pos.x,pos.y-1.75,pos.z],travelled,rebases,
  radius:RADIUS,phone,worker:!!worker,post:!!post,pixelRatio:renderer.getPixelRatio(),district:!!garden&&districtShown,fog:scene.fog.density,sites:sites.inspect(),edits:Object.values(edits).reduce((n,e)=>n+(e.gone?.length||0),0),server:sync.online,
  fort:fort.stats(),heapMB:performance.memory?performance.memory.usedJSHeapSize/1048576:null};
}
function frame(now){
 if(failed)return;requestAnimationFrame(frame);
 if(HUNT&&document.getElementById('eden-bag')?.open){held.clear();edges=0;acc=0;last=now;return;}
 try{
 // Once the first ring of land stands, later first texture uploads are spread over frames (asset-loader.js).
 if(!paced&&live.size>=9&&!queue.length&&!pending.size){paced=true;G.edenUploadPacer?.attach(renderer);}G.edenUploadPacer?.tick();
 loading(now);
 const dt=Math.min(.1,(now-last)/1000);note(timing.frames,now-last,600);if(Q.get('adapt')!=='0'&&!document.body.classList.contains('fw-warming'))quality?.frame(now,now-last<250);last=now;
 acc+=dt;let steps=0;while(acc>=1/60&&steps<5){simulate();acc-=1/60;steps++;}if(steps===5)acc=0;
 const cx=Math.floor(pos.x/C),cz=Math.floor(pos.z/C);plan(cx,cz);stream(live.size<9?40:4);
 // The district is drawn at its true coordinates, so the drawing origin stays at zero anywhere near it.
 const away=Math.hypot(pos.x-coreMid.x,pos.z-coreMid.z);
 if(away<800){if(origin.x||origin.z){origin.x=origin.z=0;world.position.set(0,0,0);world.updateMatrixWorld(true);rebases++;}}
 else if(away>900&&(Math.abs(pos.x-origin.x)>256||Math.abs(pos.z-origin.z)>256)){origin.x=cx*C;origin.z=cz*C;world.position.set(-origin.x,0,-origin.z);world.updateMatrixWorld(true);rebases++;}
 if(garden){const inside=inDistrict(pos.x,pos.z);if(inside!==wasInside){if(wasInside!==null)fort.status(inside?'The district: no building here':'The free world: build anything, break anything');wasInside=inside;}}
 fort.frame(dt,now);updateFalling(dt);const sh=fort.shake*fort.shake*.12+(apple?.shake||0)**2*.09;
 camera.position.set(pos.x-origin.x+Math.sin(now*.09)*sh,pos.y+Math.cos(now*.11)*sh,pos.z-origin.z);camera.lookAt(aim.x-origin.x,aim.y+Math.sin(now*.13)*sh*2,aim.z-origin.z);
 if(tour){const v=tour.shift();if(v){camera.position.set(v[0],groundAt(v[0],v[1])+v[3],v[1]);camera.lookAt(v[0]+Math.sin(v[2])*5,camera.position.y-.3,v[1]+Math.cos(v[2])*5);hollow?.pose_at?.(v[0]+Math.sin(v[2])*6,v[1]+Math.cos(v[2])*6);}else if(tour.done){tour.done();tour=null;}}
 const out=outside(pos.x,pos.z),t=Math.min(1,out/220);
 if(garden){if(!nightSet){nightSet=true;garden.update(now/1000,camera);fogIn=scene.fog.density;}      // one pass sets the moonlight and fog, wherever the player starts
  showDistrict(out<420&&!origin.x&&!origin.z);
  if(districtShown){garden.update(now/1000,camera);fogIn=scene.fog.density;if(camera.position.z>=0){viewer.position.copy(camera.position);viewer.position.z=-.01;garden.district.update(now/1000,viewer,1);}gripsView??=G.parkourGrips?.mount(T,scene,{getPose:()=>parkour?.ropePose?.()})||null;gripsView?.update();if(gripsView&&!districtParts.includes(scene.children.find(c=>c.name==='Parkour grips'))){const g=scene.children.find(c=>c.name==='Parkour grips');if(g)districtParts.push(g);}}
  else garden.sky.position.copy(camera.position);}
 scene.fog.density=fogIn+(Math.min(fogIn,FOG_OUT)-fogIn)*t*t*(3-2*t);
 if(apple){const z=pos.z,x=pos.x,inside=x>CORE.minX&&x<CORE.maxX&&z>CORE.minZ&&z<DOOR.z+(apple.on?1.2:-1.2)&&pos.y<60;if((!mode?.busy()||tour)&&!taken)apple.set(inside);apple.update(dt,now);}
 if(dark){dark.update(dt,{speed:taken?0:Math.hypot(vel.x,vel.z),airborne:motion.inspect().airborne});if(HUNT)post?.setMurk(dark.beam,dark.level,reduced?0:now/1000);hollow?.update(dt,now);}
 sites.update(pos);if(!HUNT)mode?.update(now,pos.x,pos.z,yaw);else if(!mode?.busy())HUNT.tick(dt);if(HUNT?.over&&mode&&mode.phase==='play'){held.clear();mode.phase='over';}
 if(lighting)lighting.update();atmosphere?.update(now/1000);
 if(post)post.render();else renderer.render(scene,camera);apple?.render();
 if(now-hudAt>400&&hud){hudAt=now;const s=stats(),home=Math.hypot(pos.x-layout.spawn[0],pos.z-layout.spawn[1]);
  if(debugHud||!mode)hud.textContent=(debugHud?`${s.fps.toFixed(0)} fps · worst ${s.frameMs.max.toFixed(0)} ms · ${s.chunks} chunks · ${s.drawCalls} draws · ${(s.triangles/1000).toFixed(0)}k triangles\n`:'')+`${home<1000?home.toFixed(0)+' m':(home/1000).toFixed(2)+' km'} from the district gate · ${(travelled/1000).toFixed(2)} km travelled${s.edits?' · '+s.edits+' buildings down':''}${s.server?' · shared':''}`+'\n'+fort.hudText();}
 errors=0;}catch(e){if(++errors>=30){failed=true;fail(e);}else console.error('Open world frame failed; carrying on.',e);}
}
plan(Math.floor(sx/C),Math.floor(sz/C));
// The district's baked light, exactly as the expedition applies it.
if(garden&&G.edenBaked){garden.ready.then(()=>G.edenBaked.loadBeyond?.()??G.edenBaked.beyondReady).then(()=>{for(const c of scene.children)if(['Garden of Eden','Beyond Eden / the old civilization','Parkour grips','Pyramid at the end of the road'].includes(c.name))G.edenBaked.registerStatic(c);renderer.shadowMap.needsUpdate=true;}).catch(e=>console.warn('Baked light unavailable',e));}
// Nu Apple's match under the dead city's rules (open-world-apple.js), while you are in the district.
if(dark&&garden&&Q.get('city')!=='0'&&G.createOpenWorldApple)apple=G.createOpenWorldApple({T,scene,camera,renderer,garden,layout,dark,phone,reduced,pos,aim,vel,motion,movement,parkour,held,yaw:()=>yaw,pitch:()=>pitch,busy:()=>!!mode?.busy()||taken,
 setLook(y,p){yaw=y;pitch=Math.max(-1.35,Math.min(1.35,p));aim.copy(pos).add(new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5));},
 floor:(x,z)=>groundAt(x,z),wallsChanged(){collision.cx=1e9;},sound:{play:(...a)=>hollow?.sound.play(...a),rustle:o=>hollow?.sound.rustle(o)},
 pad(k,down){if(k==='jump'){if(down){held.add('space');edges|=1;}else held.delete('space');}else if(k==='crouch'){if(down){held.add('c');edges|=2;}else held.delete('c');}else if(k==='light'&&down)torchSwitch();}});
// The Hollow Man (open-world-stalker.js). He keeps out of the title card, the travel list and your island in the sky.
if(dark&&Q.get('hollow')!=='0'&&G.createHollowMan){
 const eyeAt=new T.Vector3();
 hollow=G.createHollowMan({T,world,origin,camera,dark,pos,phone,reduced,yaw:()=>yaw,eye:()=>eyeAt.copy(camera.position),walls:()=>fort.colliders().walls,speed:()=>Math.hypot(vel.x,vel.z),first:Q.get('hollow')?+Q.get('hollow'):undefined,
  ground:(x,z,y)=>inDistrict(x,z)?parkour.supportAt(x,z,y+.7,.2):groundAt(x,z),
  roofs(){const out=[];nearBuildings(pos.x,pos.z,b=>{if(!edits[key(Math.floor(b.x0/C),Math.floor(b.z0/C))]?.gone?.includes(b.id))out.push([b.x0,b.z0,b.z1,b.x1,b.top]);});return out;},
  safe:()=>!!mode?.busy()||pos.y-1.75>groundAt(pos.x,pos.z)+45||!!apple?.inHall()||!!apple?.dead(),pages:()=>apple?.pages()||0,
  flashed:n=>apple?.note(n===1?'HE HAS FOUND YOU':'HE IS STILL HERE',n===1?'Run':'Once more and he takes you','GET OUT OF THIS NEIGHBOURHOOD'),lost:()=>!HUNT?.over&&apple?.note('YOU OUTRAN HIM','For now','HE WANTS THE PAGES'),
  hold(on){taken=on;vel.set(0,0,0);if(on)for(const k of [...held])held.delete(k);},
  face(p,dt){const dx=p.x-pos.x,dy=p.y-pos.y,dz=p.z-pos.z,k=1-Math.exp(-dt*9);let a=Math.atan2(dx,dz)-yaw;a-=Math.round(a/(2*Math.PI))*2*Math.PI;yaw+=a*k;pitch+=(Math.min(1.1,Math.atan2(dy,Math.hypot(dx,dz)))-pitch)*k;aim.copy(pos).add(new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5));},
  // Taken: before the lodge, in the pyramid, without your pages (open-world-apple.js).
  caught(){apple?.taken();}});
}
G.openWorld={get remains(){return remains;},get warmed(){return warmCity.steps;},get post(){return post;},dark,hollow,apple,held,garden,fort:fort.lab,topple,damage,hpOf,outsideRay,clearTimings(){timing.frames.length=timing.build.length=timing.attach.length=0;},stats,gen,groundAt,demolish,buildingAhead,resetEdits,sync,sites,scene,camera,renderer,garden,pos,live,collision,edits:()=>edits,
 teleport(x,z){pos.set(x,groundAt(x,z)+1.75,z);vel.set(0,0,0);motion.reset?.();},turn(a,p=pitch){yaw=a;pitch=p;},
 lookAt(x,y,z){const dx=x-pos.x,dy=y-pos.y,dz=z-pos.z;yaw=Math.atan2(dx,dz);pitch=Math.atan2(dy,Math.hypot(dx,dz));},hold(k,on=true){on?held.add(k):held.delete(k);},
 get ready(){return live.size>=9&&!queue.length&&!pending.size;},get fortReady(){return fort.debris.stats().physics!=='loading';},mode,realm,lock(){if(!phone&&!locked())try{canvas.requestPointerLock?.()?.catch?.(()=>{});}catch{}},unlock(){if(locked())document.exitPointerLock?.();}};
// Chimes for the goal: a palace found or a race won, each lantern a step up the scale, and a lantern gone out.
let bells=null;function chime(kind,n=0){try{bells??=new (G.AudioContext||G.webkitAudioContext)();const t=bells.currentTime,ring=(f,at,len,v)=>{const osc=bells.createOscillator(),g=bells.createGain();osc.type='triangle';osc.frequency.value=f;g.gain.setValueAtTime(.0001,t+at);g.gain.exponentialRampToValueAtTime(v,t+at+.015);g.gain.exponentialRampToValueAtTime(.0001,t+at+len);osc.connect(g).connect(bells.destination);osc.start(t+at);osc.stop(t+at+len+.02);};
 const scale=[0,2,4,7,9,12,14,16,19];if(kind==='lantern')ring(392*2**((scale[n]??0)/12),0,.5,.09);else if(kind==='out'){ring(220,0,.35,.07);ring(165,.16,.5,.07);}else [0,4,7,12].forEach((s,i)=>ring(392*2**(s/12),i*.11,.9,.08));}catch{}}
// The goal (open-world-mode.js): palaces to find, waystones to travel between, buildings razed and fort pieces raised.
mode?.start({T,seed,layout,gen,phone,world,pos,far:FAR,groundAt,door:DOOR,status:t=>fort.status(t),
 clear(x,z,r=1.2){for(const [wx,wz,w,d,h=9] of gen.colliders(dataOf(Math.floor(x/C),Math.floor(z/C))).walls)if(h>1&&Math.abs(x-wx)<w/2+r&&Math.abs(z-wz)<d/2+r)return false;return true;},
 sound:chime,
 travel(x,z,face){G.openWorld.teleport(x,z);yaw=face;pitch=0;},
 lock(){if(!phone&&!locked())try{canvas.requestPointerLock?.()?.catch?.(()=>{});}catch{}},unlock(){if(locked())document.exitPointerLock?.();}});
fort.context.onEvent(e=>{if(e.t==='place'&&e.origin&&Math.hypot(e.origin[0]-pos.x,e.origin[2]-pos.z)<40&&!realm?.lordWork)mode?.raised();});
// The first minute (first visit to a land): a lit path from the doorway to a wooden watchtower to knock down.
// Placed after the listener above, and far from the start, so it never counts as something you raised.
const STARTER={x:Math.round(DOOR.x),z:Math.round(DOOR.z+46)};
HUNT?.start({note:(...a)=>apple?.note(...a),lock:()=>G.openWorld.lock(),unlock:()=>G.openWorld.unlock(),
 async again(){held.clear();hollow?.hide();await apple?.again();G.openWorld.teleport(DOOR.x,layout.spawn[1]);yaw=Math.PI;pitch=0;mode.phase='play';}});
if(garden&&!HUNT){
 const spots=[];for(let i=1;i<=9;i++)for(const s of [-1,1]){const x=DOOR.x+s*3.2,z=DOOR.z+i*4.4;spots.push(x,groundAt(x,z)+1.1,z);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(spots,3));const pathMat=lampMat.clone();pathMat.size=1.5;pathMat.color.setHex(0xc98a48);const path=new T.Points(g,pathMat);path.name='Path lanterns';world.add(path);
 const postMat=new T.MeshLambertMaterial({color:LAND}),posts=new T.InstancedMesh(new T.CylinderGeometry(.05,.07,1.1,6),postMat,spots.length/3),m4=new T.Matrix4();
 for(let i=0;i<spots.length/3;i++)posts.setMatrixAt(i,m4.makeTranslation(spots[i*3],spots[i*3+1]-.55,spots[i*3+2]));posts.name='Path lantern posts';world.add(posts);
 mode?.opening?.({spot:STARTER,
  build(){let n=0;const K=1/fort.F.CELL,cx=Math.round(STARTER.x*K),cz=Math.round(STARTER.z*K),base=Math.floor(groundAt(STARTER.x,STARTER.z)*K);// the fort counts in cells
   const put=(type,mat,dx,dy,dz,rot=0)=>{const e=(realm?realm.free:f=>f())(()=>fort.send({t:'place',type,mat,x:cx+dx,y:base+dy,z:cz+dz,rot,filled:true}));if(e?.ok!==false)n++;return e;};
   for(let s=0;s<2;s++){put('wall','wood',-3,s*7,-3);put('wall','wood',-3,s*7,2);put('wall','wood',-3,s*7,-3,1);put('wall','wood',2,s*7,-3,1);put('floor','wood',-3,s*7+6,-3);}
   return n;},
  // Hit hard enough, the rest comes down with it: charges along its foot, half a beat apart.
  fall(){const y=groundAt(STARTER.x,STARTER.z)+1;[[-1.5,-1.5],[1,1],[1,-1.5],[-1.5,1]].forEach(([x,z],i)=>setTimeout(()=>fort.context.explode([STARTER.x+x,y,STARTER.z+z],2.6,1400),120+i*140));},
  // Only a world of your own: on a shared server the ground by the doorway belongs to everyone.
  settled:()=>{const net=fort.lab.net?.state;return !net||net==='local'?'own':/connect|join|pend|wait/.test(net)?'':'shared';},
  // How much of it is up, in cells.
  standing:()=>{let n=0;for(const q of fort.world.pieces.values())if(Math.hypot(q.x*fort.F.CELL-STARTER.x,q.z*fort.F.CELL-STARTER.z)<14)for(let v of q.mask){v>>>=0;while(v){v&=v-1;n++;}}return n;}});

}
requestAnimationFrame(frame);
}catch(e){fail(e);}
})();
