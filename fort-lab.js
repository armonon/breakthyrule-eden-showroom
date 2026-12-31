'use strict';
// Fort lab: a test room for building and destruction. Not part of the game; it answers "does this feel and run well?"
// A stone curtain wall with a gate, a wooden hut and a three-storey stone tower, all made of fort-rules.js cells,
// walked with the game's own movement (player-movement.js + parkour.js, untouched).
//
//   ?auto=1      plays a short demolition by itself        ?phone=1|0   force the phone or desktop tier
//   ?shadows=0|1 live sun shadow (off on phones)           ?scene=empty start with bare ground
//   ?fresh=1     ignore the saved world                    ?seed=7
//   ?room=CODE   join a shared world (fort-net.js)         ?siege=1     start a siege at once (fort-siege.js)
//
// The mode is meant to sit inside a generated world later, so the ground is a function and outside colliders are
// passed in: set window.fortHost = {groundAt(x,z), colliders:()=>({walls,surfaces,rev})} before this script runs.
// Other files plug in through window.fortLabPlugins (functions called with the lab's context).
(function(){
const T=window.THREE,G=window,F=G.FortRules,Q=new URLSearchParams(location.search);
const phone=Q.has('phone')?Q.get('phone')==='1':(matchMedia('(pointer:coarse)').matches||innerWidth<=760);
const SHADOWS=Q.has('shadows')?Q.get('shadows')!=='0':!phone,AUTO=Q.get('auto')==='1',EMPTY=Q.get('scene')==='empty';
const hostWorld=G.fortHost||{},groundAt=hostWorld.groundAt||(()=>0),outside=hostWorld.colliders||(()=>({walls:[],surfaces:[],rev:0}));

/* ------------------------------------------------------------------ scene */
// The film chain and pace-keeper (btr-film.js): HDR with ambient occlusion, bloom, tone mapping, a grade and FXAA, held at
// 60 fps by a ladder (ambient occlusion first, then pixels, then shadow detail). ?film=0 draws plainly at a fixed size.
const FILM=!/[?&]film=0\b/.test(location.search)&&!!window.createBtrFilm,RATIO=phone?1:Math.min(devicePixelRatio||1,1.5);
const host=document.getElementById('scene'),renderer=new T.WebGLRenderer({antialias:!phone&&!FILM,powerPreference:'high-performance'});
renderer.setPixelRatio(RATIO);renderer.setSize(innerWidth,innerHeight);host.append(renderer.domElement);
const SKY=0xa9c4dc,scene=new T.Scene();scene.background=new T.Color(SKY);scene.fog=new T.Fog(SKY,70,460);
const camera=new T.PerspectiveCamera(70,innerWidth/innerHeight,.12,700);
scene.add(new T.HemisphereLight(0xdcebff,0x6b6a55,1.25));
const sun=new T.DirectionalLight(0xfff0d8,2.3),SUN=new T.Vector3(.5,.78,.38).normalize();scene.add(sun,sun.target);
if(SHADOWS){renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.05;
 Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:260});sun.shadow.camera.updateProjectionMatrix();}
{const land=new T.Mesh(new T.PlaneGeometry(600,600,64,64),new T.MeshLambertMaterial());land.rotation.x=-Math.PI/2;land.position.y=groundAt(0,0);land.receiveShadow=SHADOWS;land.matrixAutoUpdate=false;land.updateMatrix();land.frustumCulled=false;scene.add(land);var groundPlane=land;}
/* ----------------------------------------------------------------- player */
// The game's real movement, given this world's ground and boxes. Collision is rebuilt only when cells or rubble change.
const profile=G.playerBodyProfile({height:176,shoulders:1});
const start=(Q.get('at')||'0,9').split(',').map(Number);
const pos=new T.Vector3(start[0],groundAt(start[0],start[1])+1.75,start[1]),aim=pos.clone().add(new T.Vector3(0,0,-5)),vel=new T.Vector3(),keys=new Set(),motion=G.createPlayerMotion();
let movement,yaw=Math.PI,pitch=0,tick=0,clock=0;const noop=()=>{},sway={bump:noop},footsteps={step:noop,land:noop,slide:noop};
const colliders=()=>layer.colliders();
const parkour=G.createParkour({T,walls:()=>colliders().walls,surfaces:()=>colliders().surfaces,ground:groundAt,revision:()=>'fort'+layer.world.rev+':'+layer.debris.colliders().rev,
 player:{pos,aim,vel,motion,keys,bodyDimensions:()=>profile,crouchHeld:()=>movement.crouchHeld,sway,footsteps,surface:()=>'stone',requestDraw:noop,onFall:noop}});
const shiftHeight=d=>{pos.y+=d;aim.y+=d;};
movement=G.createPlayerMovement({momentumEnabled:()=>true,T,targetPosition:pos,targetAim:aim,walkVelocity:vel,motion,keys,bodyDimensions:()=>profile,sway,footsteps,surfaceAt:()=>'stone',puff:noop,hitStop:noop,kick:noop,requestDraw:noop,
 obstacle:()=>false,groundHeight:p=>groundAt(p.x,p.z),
 prepareWalking(){const h=motion.inspect().height,floor=parkour.supportAt(pos.x,pos.z,pos.y-1.75-h+.45,profile.radius);shiftHeight(1.75+floor+h-pos.y);},
 shiftHeight,state:{ready:true},modalOpen:()=>false,fistsEngaged:()=>false,parkour:()=>parkour,pk:()=>parkour,parkourOn:()=>true,garden:{constrain:p=>p},expedition:{canMove:()=>true,constrain:noop},now:()=>tick*1000/60,playerBody:{downed:()=>false,anim:noop}});
const held=new Set();let edges=0;
const forward=()=>[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
/* ------------------------------------------------------------- the fort */
// Building, weapons, debris and the plug-ins live in fort-layer.js; this page is their scene and player.
const layer=G.createFortLayer({T,parent:scene,camera,renderer,phone,shadows:SHADOWS,Q,seed:+(Q.get('seed')||7),groundAt,ruleGround:hostWorld.groundAt||null,outside,
 player:{pos,vel,yaw:()=>yaw,pitch:()=>pitch,nudgePitch:d=>{pitch=Math.min(1.3,pitch+d);},parkour,motion,held,
  respawn(){const d=new T.Vector3(start[0]-pos.x,groundAt(start[0],start[1])+1.75-pos.y,start[1]-pos.z);pos.add(d);aim.add(d);vel.set(0,0,0);}},
 saveKey:Q.get('fresh')==='1'||AUTO||Q.get('room')?null:'fort-lab-world-v1',ui:{help:document.getElementById('help'),status:document.getElementById('status'),tools:document.getElementById('tools'),options:document.getElementById('options')}});
const {world,render,debris,fx,actor}=layer;
{const map=render.groundTexture();map.repeat.set(90,90);groundPlane.material.map=map;groundPlane.material.needsUpdate=true;}
// The country round the test room: a painted sky with drifting cloud and the sun where the light comes from, rings of
// hills and a belt of trees. Three draws, nothing solid, all of it further out than anybody builds.
const NOISE=`float gh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}
float gf(vec2 p){return gn(p)*.5+gn(p*2.03+17.)*.27+gn(p*4.1+41.)*.15+gn(p*8.3+73.)*.08;}`;
groundPlane.material.onBeforeCompile=sh=>{      // broad lush and dry patches over the repeating grass, so it stops reading as tiles
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vGW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGW=(modelMatrix*vec4(transformed,1.)).xz;');
 sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vGW;\n'+NOISE).replace('#include <map_fragment>',`#include <map_fragment>
{float b=gf(vGW*.035),m=gf(vGW*.21+60.);
 vec3 g=diffuseColor.rgb;float dirt=smoothstep(-.02,.05,g.r-g.g),keep=smoothstep(.56,.7,gf(vGW*.06+130.));   // the picture's bare spots repeat: most grow over
 g=mix(g,mix(vec3(g.g*.62,g.r*.86,g.b*.8),g*vec3(.82,.92,1.),keep),dirt);diffuseColor.rgb=g;
 diffuseColor.rgb*=mix(vec3(.66,.68,.62),vec3(1.24,1.04,.86),smoothstep(.25,.75,b))*(.8+.4*m);}`);};
groundPlane.material.customProgramCacheKey=()=>'fort-lab-ground-2';
const skyTime={value:0},country=new T.Group();country.name='Fort lab country';
if(!G.fortHost&&!/[?&]country=0\b/.test(location.search)){
 const sky=new T.Mesh(new T.SphereGeometry(600,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
  uniforms:{uT:skyTime,uSun:{value:SUN},uLow:{value:new T.Color(SKY)}},
  vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:NOISE+`uniform float uT;uniform vec3 uSun,uLow;varying vec3 vD;
void main(){vec3 d=normalize(vD);float h=max(d.y,0.),s=max(dot(d,uSun),0.);
 vec3 c=mix(uLow,vec3(.07,.2,.5),pow(smoothstep(0.,.75,h),.62));
 c+=vec3(1.,.8,.5)*(pow(s,12.)*.12+pow(s,220.)*.6)+vec3(1.,.93,.8)*smoothstep(.9994,.9997,s)*5.;
 vec2 p=d.xz/(h+.16)*1.15+vec2(uT*.006,uT*.002);float n=gf(p+gf(p*1.7)*.5),cover=smoothstep(.52,.78,n)*smoothstep(.015,.16,h);
 float lit=clamp((n-gf(p+uSun.xz*.22+gf((p+uSun.xz*.22)*1.7)*.5))*3.+.55,0.,1.);                          // the side towards the sun is thinner, so brighter
 c=mix(c,mix(vec3(.46,.53,.64),vec3(1.05,1.,.93),lit),cover*.92);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`}));sky.name='Fort lab sky';sky.renderOrder=-10;sky.frustumCulled=false;sky.onBeforeRender=(r,sc,cam)=>{sky.position.copy(cam.position);sky.updateMatrixWorld();sky.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse,sky.matrixWorld);};country.add(sky);
 const h2=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);},base=groundAt(0,0);
 const pos=[],col=[],idx=[],SEG=120,ROWS=[[185,-.5,0],[215,.16,.2],[255,.55,.5],[300,1,.8],[360,.8,1],[430,1.35,1.2]];
 ROWS.forEach(([r,k,far],j)=>{for(let i=0;i<SEG;i++){const a=i/SEG*Math.PI*2,w=.5+.26*Math.sin(a*3+j*1.3)+.16*Math.sin(a*7+j*2.1)+.08*Math.sin(a*17+j),y=k<0?k:k*26*Math.max(.12,w);
   pos.push(Math.sin(a)*r,base+y,Math.cos(a)*r);const v=.82+.3*h2(i,j);col.push((.13+.05*far)*v,(.24+.015*far)*v,(.075+.05*far)*v);}});
 for(let j=0;j<ROWS.length-1;j++)for(let i=0;i<SEG;i++){const a=j*SEG+i,b=j*SEG+(i+1)%SEG,c=a+SEG,d=b+SEG;idx.push(a,c,b,b,c,d);}
 const hg=new T.BufferGeometry();hg.setAttribute('position',new T.Float32BufferAttribute(pos,3));hg.setAttribute('color',new T.Float32BufferAttribute(col,3));hg.setIndex(idx);hg.computeVertexNormals();
 const hills=new T.Mesh(hg,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));hills.name='Fort lab hills';hills.matrixAutoUpdate=false;country.add(hills);
 // Trees: one lumpy crown shape, instanced, thicker in some directions than others.
 const crown=new T.IcosahedronGeometry(1,2),cp=crown.attributes.position;for(let i=0;i<cp.count;i++){const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i),k=.84+.2*Math.sin(x*5+y*3)*Math.cos(z*4-y*2)+.08*Math.sin(y*11+x*7);cp.setXYZ(i,x*k,y*k*1.15,z*k);}crown.computeVertexNormals();
 const N=phone?170:420,trees=new T.InstancedMesh(crown,new T.MeshLambertMaterial({color:0xffffff}),N),m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),tc=new T.Color();
 for(let i=0;i<N;i++){const clump=Math.floor(h2(i,1)*26),a=h2(clump,2)*6.283+(h2(i,3)-.5)*.34,r=150+h2(clump,4)*45+h2(i,5)*22,k=2.6+h2(i,6)*3.6;
  m.compose(new T.Vector3(Math.sin(a)*r,base+k*.82,Math.cos(a)*r),q.setFromAxisAngle(up,h2(i,7)*6.283),new T.Vector3(k,k*(1+h2(i,8)*.5),k));trees.setMatrixAt(i,m);const v=.75+h2(i,9)*.5;trees.setColorAt(i,tc.setRGB(.085*v+h2(i,10)*.05,.18*v,.05*v));}
 trees.name='Fort lab trees';trees.frustumCulled=false;trees.matrixAutoUpdate=false;country.add(trees);scene.add(country);
}
function put(type,mat,x,y,z,rot=0){const e=F.apply(world,{t:'place',type,mat,x,y,z,rot,filled:true},actor);if(!e.ok)console.warn('demo piece refused',type,x,y,z,e.why);return e.id;}
const wallCells=keep=>{const out=[];for(let v=0;v<6;v++)for(let u=0;u<6;u++)if(!keep(u,v))out.push(u+6*v);return out;};
function buildDemo(){
 // Curtain wall with a gate, and stairs up to its walk.
 for(const x of [-18,-12,-6,6,12,18])put('wall','stone',x,0,-12);
 put('gate','stone',0,0,-12);put('stairs','stone',6,0,-11);
 // Three-storey stone tower with a doorway and battlements.
 const tx=24,tz=-12;
 for(let s=0;s<3;s++){const y=s*7,south=put('wall','stone',tx,y,tz+5);put('wall','stone',tx,y,tz);put('wall','stone',tx,y,tz,1);put('wall','stone',tx+5,y,tz,1);put('floor','stone',tx,y+6,tz);
  if(s===0)F.apply(world,{t:'carve',id:south,cells:[2,3].flatMap(u=>[0,1,2,3].map(v=>u+6*v))},actor);
  else F.apply(world,{t:'carve',id:south,cells:[2+6*2,2+6*3,3+6*2,3+6*3]},actor);}
 for(const [dx,dz,rot] of [[0,0,0],[0,5,0],[0,0,1],[5,0,1]]){const id=put('wall','stone',tx+dx,21,tz+dz,rot);F.apply(world,{t:'carve',id,cells:wallCells((u,v)=>v<2&&(u<=1||u>=4))},actor);}
 // Wooden hut with a thatched roof, a door and a window.
 const hx=-30,hz=-12;put('wall','wood',hx,0,hz);put('wall','wood',hx+6,0,hz);
 const door=put('wall','wood',hx,0,hz+5),win=put('wall','wood',hx+6,0,hz+5);put('wall','wood',hx,0,hz,1);put('wall','wood',hx+11,0,hz,1);
 F.apply(world,{t:'carve',id:door,cells:[2,3].flatMap(u=>[0,1,2,3].map(v=>u+6*v))},actor);F.apply(world,{t:'carve',id:win,cells:[2+6*2,3+6*2,2+6*3,3+6*3]},actor);
 put('roof','thatch',hx,6,hz,1);put('roof','thatch',hx+6,6,hz,1);
 // The banner the fort is held for, behind the curtain wall.
 put('banner','wood',2,0,-22);
 // A free-standing wall to shoot at, close to where you start.
 put('wall','stone',-9,0,2);put('wall','wood',6,0,2);
}

layer.setDemo(buildDemo);
if(!layer.loadSaved()&&!EMPTY)buildDemo();
render.rebuildAll();render.syncOutlines();
const hud=document.getElementById('hud');
/* --------------------------------------------------------------- simulate */
let travelled=0,highest=0;
function simulate(){
 tick++;clock=tick/60;keys.clear();for(const k of ['w','s','a','d','shift','space'])if(held.has(k))keys.add(k);movement.crouchHeld=held.has('c');
 const f=forward();aim.set(pos.x+f[0]*5,pos.y+f[1]*5,pos.z+f[2]*5);const bx=pos.x,bz=pos.z;
 if(edges&2){parkour.crouchPressed();if(movement.crouchHeld)movement.startSlide();}if(edges&1)movement.jump();
 movement.move(1/60,tick);movement.updateJump(1/60);movement.updateCrouch(1/60);movement.updateAir(1/60,Math.hypot(vel.x,vel.z),motion.inspect().airborne,tick);
 edges=0;travelled+=Math.hypot(pos.x-bx,pos.z-bz);highest=Math.max(highest,pos.y-1.75);
 layer.simulate();
}


/* ------------------------------------------------------------------ input */
const KEY={KeyW:'w',KeyS:'s',KeyA:'a',KeyD:'d',ShiftLeft:'shift',ShiftRight:'shift',Space:'space',KeyC:'c',ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
addEventListener('keydown',e=>{
 if(e.target instanceof HTMLInputElement)return;
 const k=KEY[e.code];if(k&&!e.repeat){e.preventDefault();held.add(k);if(k==='space')edges|=1;if(k==='c')edges|=2;return;}
 if(e.repeat)return;
 layer.controls.key(e.code);
});
addEventListener('keyup',e=>{const k=KEY[e.code];if(k)held.delete(k);});
const look=(dx,dy,s)=>{yaw-=dx*s;pitch=Math.max(-1.45,Math.min(1.45,pitch-dy*s));};
const canvas=renderer.domElement,locked=()=>document.pointerLockElement===canvas;
canvas.addEventListener('mousedown',e=>{if(phone)return;if(!locked()){canvas.requestPointerLock?.();return;}
 if(e.button===0)layer.controls.press();else if(e.button===2)layer.controls.alt();});
addEventListener('mouseup',e=>{if(e.button===0)layer.controls.release();});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{if(locked())look(e.movementX,e.movementY,.0024);});
addEventListener('wheel',e=>{if(locked())layer.controls.wheel(Math.sign(e.deltaY));},{passive:true});
// Touch: the left half is a walking stick (push far to sprint), the right half looks around; round buttons act.
const touches=new Map();
const stick=()=>{for(const k of ['w','s','a','d','shift'])held.delete(k);for(const t of touches.values())if(t.left){const dx=t.x-t.x0,dy=t.y-t.y0;if(dy<-18)held.add('w');if(dy>18)held.add('s');if(dx<-18)held.add('a');if(dx>18)held.add('d');if(Math.hypot(dx,dy)>90)held.add('shift');}};
canvas.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches)touches.set(t.identifier,{left:t.clientX<innerWidth/2,x0:t.clientX,y0:t.clientY,x:t.clientX,y:t.clientY});},{passive:false});
canvas.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){const s=touches.get(t.identifier);if(!s)continue;if(!s.left)look(t.clientX-s.x,t.clientY-s.y,.005);s.x=t.clientX;s.y=t.clientY;}stick();},{passive:false});
const lift=e=>{for(const t of e.changedTouches)touches.delete(t.identifier);stick();};canvas.addEventListener('touchend',lift);canvas.addEventListener('touchcancel',lift);
for(const b of document.querySelectorAll('#pads button')){const kind=b.dataset.pad;
 const down=e=>{e.preventDefault();b.classList.add('down');if(kind==='use')layer.controls.press();else if(kind==='alt')layer.controls.alt();else if(kind==='turn')layer.controls.turn();else if(kind==='jump'){held.add('space');edges|=1;}};
 const up=e=>{e.preventDefault();b.classList.remove('down');if(kind==='use')layer.controls.release();if(kind==='jump')held.delete('space');};
 b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);}
const film=FILM?window.createBtrFilm(T,renderer,{mobile:phone,settings:{dof:0,exposure:1.16,aoRadius:.8,aoStrength:1.5,aoFar:90,bloom:.05,glow:.35,glowAt:1.4,vignette:.2,saturation:1.2,contrast:1.05}}):null;
const LADDER=[[1,1,1],[1,0,1],[.85,0,1],[.72,0,1],[.72,0,.5],[.6,0,.5]];
const pace=film&&window.createBtrPace?window.createBtrPace({levels:LADDER.length,remember:phone?'btr-pace-fort':null,apply(i){const [r,ao,sh]=LADDER[i];if(renderer.getPixelRatio()!==Math.max(.6,RATIO*r))renderer.setPixelRatio(Math.max(.6,RATIO*r));film.set({ao:ao&&!phone?1:0,levels:i>3?3:5});
 if(SHADOWS){const m=2048*sh;if(sun.shadow.mapSize.x!==m){sun.shadow.mapSize.set(m,m);sun.shadow.map?.dispose();sun.shadow.map=null;}}}}):null;
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();fx.resize(innerHeight,camera.fov);}
addEventListener('resize',resize);resize();

/* ------------------------------------------------------------------- loop */
const sunAt=[NaN,NaN];let shadowKey=-1;if(SHADOWS)renderer.shadowMap.autoUpdate=false;
const frames=[];let last=performance.now(),acc=0,hudAt=0,frameCount=0,joltReady=false,freeCam=null;
debris.ready.then(()=>{joltReady=true;});debris.prewarm(renderer,camera);
function stats(){
 const f=[...frames].sort((a,b)=>a-b),avg=f.length?f.reduce((s,v)=>s+v,0)/f.length:0,info=renderer.info;
 return {fps:avg?1000/avg:0,frameMs:{avg,p95:f[Math.floor(f.length*.95)]||0,max:f[f.length-1]||0,count:f.length},drawCalls:info.render.calls,triangles:info.render.triangles,geometries:info.memory.geometries,textures:info.memory.textures,
  ...layer.stats(),position:[pos.x,pos.y-1.75,pos.z],travelled,highest,phone,shadows:SHADOWS,pixelRatio:renderer.getPixelRatio(),size:[innerWidth,innerHeight],heapMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null};
}
function frame(now){
 requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);frames.push(now-last);if(frames.length>900)frames.shift();last=now;frameCount++;
 acc+=dt;let steps=0;while(acc>=1/60&&steps<5){simulate();acc-=1/60;steps++;}if(steps===5)acc=0;
 layer.frame(dt,now);const shake=layer.shake;
 if(freeCam){camera.position.set(freeCam[0],freeCam[1],freeCam[2]);camera.lookAt(freeCam[3],freeCam[4],freeCam[5]);}
 else{const s=shake*shake*.12;camera.position.set(pos.x+(Math.sin(now*.09)*s),pos.y+(Math.cos(now*.11)*s),pos.z);camera.lookAt(aim.x,aim.y+Math.sin(now*.13)*s*2,aim.z);}
 const lx=Math.round(pos.x/4)*4,lz=Math.round(pos.z/4)*4;
 if(lx!==sunAt[0]||lz!==sunAt[1]){sunAt[0]=lx;sunAt[1]=lz;sun.target.position.set(lx,groundAt(lx,lz),lz);sun.position.copy(sun.target.position).addScaledVector(SUN,120);shadowKey=-1;
  // The ground follows in whole tiles of its texture (3 x 6.67 m), so its far edge is never walked up to.
  const gx=Math.round(pos.x/20)*20,gz=Math.round(pos.z/20)*20;if(gx!==groundPlane.position.x||gz!==groundPlane.position.z){groundPlane.position.x=gx;groundPlane.position.z=gz;groundPlane.updateMatrix();}}
 // The sun's shadow map is redrawn only when a caster changed (cells, falling pieces, rubble) or the sun moved, with a
 // refresh twice a second as insurance: a standing fort costs no shadow draws at all.
 if(SHADOWS){const k=render.rev()*4096+debris.moved();if(k!==shadowKey||sun.shadow.map===null||frameCount%30===0){shadowKey=k;renderer.shadowMap.needsUpdate=true;}}
 if(film)film.render(scene,camera);else renderer.render(scene,camera);pace?.frame(now);
 if(now-hudAt>400){hudAt=now;const s=stats();hud.textContent=`${s.fps.toFixed(0)} fps · worst ${s.frameMs.max.toFixed(0)} ms · ${s.drawCalls} draws · ${(s.triangles/1000).toFixed(1)}k tris\n${s.cells} cells · `+layer.hudText();}
}

/* -------------------------------------------------------------- debugging */
// defineProperties, not Object.assign: assign would read the getters once instead of copying them.
const lab=window.fortLab=Object.defineProperties(layer.lab,Object.getOwnPropertyDescriptors({film,pace,scene,camera,stats,pos,phone,
 get ready(){return joltReady&&frameCount>20;},
 resetFrames(){frames.length=0;highest=0;},
 teleport(x,z,toYaw=yaw,toPitch=pitch){pos.set(x,groundAt(x,z)+1.75,z);vel.set(0,0,0);motion.reset?.();yaw=toYaw;pitch=toPitch;},
 lookAt(x,y,z){const dx=x-pos.x,dy=y-pos.y,dz=z-pos.z;yaw=Math.atan2(dx,dz);pitch=Math.atan2(dy,Math.hypot(dx,dz));},
 set freeCam(v){freeCam=v;},get freeCam(){return freeCam;},
 hold(k,on=true){on?held.add(k):held.delete(k);},
 step(n=1){for(let i=0;i<n;i++)simulate();}}));
layer.plug();
if(AUTO){
 // A short demolition, by itself: rifle on the hut, rockets into the wall and the hut, then charges under the tower.
 const script=[[1.5,()=>{lab.teleport(4,9);lab.lookAt(3,1.4,1);}],[2,()=>{for(let i=0;i<14;i++)setTimeout(()=>lab.shoot(4,1.6,9,-.15+i*.012,-.02,-1),i*90);}],
  [4,()=>{lab.lookAt(-4,1.5,-6);lab.rocket(2,1.7,8,-.42,-.01,-1);}],[5.5,()=>lab.rocket(-10,1.7,8,-.9,-.02,-1)],[7,()=>{lab.teleport(13.5,9);lab.lookAt(13.5,3,-4.5);}],
  [8,()=>lab.blast(13.5,.3,-4.5,2.3,900)]];
 for(const [at,fn] of script)setTimeout(fn,at*1000);
}
requestAnimationFrame(frame);
})();
