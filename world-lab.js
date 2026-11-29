'use strict';
// Endless-world lab: streams world-chunks.js around the player and walks it with the game's own movement.
// A test page, not part of the game. It answers one question: does an endless generated map run smoothly?
//   ?seed=7  ?radius=5 (chunks drawn each way)  ?shadows=0|1  ?at=x,z (start there)  ?auto=1 (runs by itself)
//   ?fly=30 (glides at that many m/s, to stress loading)
(function(){
const T=window.THREE,G=window,Q=new URLSearchParams(location.search);
const phone=matchMedia('(pointer:coarse)').matches||innerWidth<=760;
const seed=+(Q.get('seed')||7),RADIUS=Math.max(1,Math.min(10,+(Q.get('radius')||(phone?3:5))));
const SHADOWS=Q.has('shadows')?Q.get('shadows')!=='0':!phone,FLY=+(Q.get('fly')||0),AUTO=Q.get('auto')==='1'||FLY>0;
const gen=G.createWorldGenerator({seed}),C=gen.CHUNK,CELL=gen.CELL,RES=gen.RES,N=RES+3;

/* ------------------------------------------------------------------ scene */
const host=document.getElementById('scene'),renderer=new T.WebGLRenderer({antialias:!phone,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,phone?1:1.5));renderer.setSize(innerWidth,innerHeight);host.append(renderer.domElement);
const SKY=0x9ec3e6,scene=new T.Scene();scene.background=new T.Color(SKY);scene.fog=new T.Fog(SKY,RADIUS*C*.45,RADIUS*C*.98);
const camera=new T.PerspectiveCamera(70,innerWidth/innerHeight,.3,RADIUS*C*1.1+80);
scene.add(new T.HemisphereLight(0xcfe4ff,0x56603f,1.15));
const sun=new T.DirectionalLight(0xfff1d6,2.1),SUN=new T.Vector3(.45,.8,.3).normalize();scene.add(sun,sun.target);
if(SHADOWS){renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;
 Object.assign(sun.shadow.camera,{left:-90,right:90,top:90,bottom:-90,near:1,far:420});sun.shadow.camera.updateProjectionMatrix();}
// Everything generated hangs off one root that is moved so the player stays near the drawing origin.
// Positions are kept as full-precision numbers; only this offset reaches the graphics card.
const world=new T.Group();scene.add(world);const origin={x:0,z:0};

function windowTexture(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,64,64);
 g.fillStyle='#39485a';g.fillRect(14,16,36,34);g.fillStyle='#5f7892';g.fillRect(14,16,36,10);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
const groundMat=new T.MeshLambertMaterial({vertexColors:true}),buildMat=new T.MeshLambertMaterial({vertexColors:true,map:windowTexture()});

/* ----------------------------------------------------------------- chunks */
const key=(cx,cz)=>cx+','+cz,dataCache=new Map(),live=new Map();
function dataOf(cx,cz){const k=key(cx,cz);let d=dataCache.get(k);if(!d){d=gen.chunk(cx,cz);dataCache.set(k,d);if(dataCache.size>600)dataCache.delete(dataCache.keys().next().value);}return d;}
// Ground height from a chunk's stored lattice, on the triangles it is drawn with.
function chunkSurface(d,x,z){const lx=(x-d.x0)/CELL,lz=(z-d.z0)/CELL,ix=Math.min(RES-1,Math.max(0,Math.floor(lx))),iz=Math.min(RES-1,Math.max(0,Math.floor(lz))),fx=lx-ix,fz=lz-iz,h=d.heights;
 const a=h[(iz+1)*N+ix+1],b=h[(iz+1)*N+ix+2],c=h[(iz+2)*N+ix+1];if(fx+fz<=1)return a+(b-a)*fx+(c-a)*fz;const e=h[(iz+2)*N+ix+2];return e+(c-e)*(1-fx)+(b-e)*(1-fz);}
const groundAt=(x,z)=>chunkSurface(dataOf(Math.floor(x/C),Math.floor(z/C)),x,z);

const GRASS=[new T.Color(0x5f8a3c),new T.Color(0x7d9a48)],PAVE=new T.Color(0x9a9a94),ROAD=new T.Color(0x3b3d40),MAINROAD=new T.Color(0x303236),tmp=new T.Color();
const WALLS=[0xd8cfc0,0xb9b2a6,0xc9b8a0,0xa9b4bd,0xd9d4cc,0x9c8f84,0xbfc6c9].map(c=>new T.Color(c));
function buildChunk(d){
 const pos=[],nor=[],col=[],idx=[],h=d.heights;
 const onRoad=(x,z)=>{for(const r of d.roads)if(x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1)return r;return null;};
 for(let r=0;r<=RES;r++)for(let c=0;c<=RES;c++){
  const wx=d.x0+c*CELL,wz=d.z0+r*CELL,i=(r+1)*N+c+1,y=h[i];pos.push(c*CELL,y,r*CELL);
  const nx=h[i-1]-h[i+1],nz=h[i-N]-h[i+N],len=Math.hypot(nx,2*CELL,nz);nor.push(nx/len,2*CELL/len,nz/len);
  const road=onRoad(wx,wz);
  if(road)tmp.copy(road.main?MAINROAD:ROAD);
  else{const u=gen.urban(wx,wz),v=((Math.imul(wx|0,73856093)^Math.imul(wz|0,19349663))>>>0)%1000/1000;tmp.copy(GRASS[0]).lerp(GRASS[1],v).lerp(PAVE,Math.min(1,Math.max(0,(u-.2)/.25)));}
  col.push(tmp.r,tmp.g,tmp.b);
 }
 for(let r=0;r<RES;r++)for(let c=0;c<RES;c++){const a=r*(RES+1)+c,b=a+1,e=a+RES+1,f=e+1;idx.push(a,e,b,b,e,f);}
 // Roads: a skin laid on the ground's own triangles, so it never sinks into or floats over the land.
 for(const road of d.roads){
  const cuts=(a,b)=>{const out=[a];for(let v=Math.ceil(a/CELL)*CELL;v<b;v+=CELL)if(v>a+1e-6)out.push(v);out.push(b);return out;};
  const xs=cuts(road.x0,road.x1),zs=cuts(road.z0,road.z1),base=pos.length/3,c=road.main?MAINROAD:ROAD;
  for(const z of zs)for(const x of xs){pos.push(x-d.x0,chunkSurface(d,x,z)+.07,z-d.z0);nor.push(0,1,0);col.push(c.r,c.g,c.b);}
  for(let r=0;r<zs.length-1;r++)for(let q=0;q<xs.length-1;q++){const a=base+r*xs.length+q,b=a+1,e=a+xs.length,f=e+1;idx.push(a,e,b,b,e,f);}
 }
 const group=new T.Group();group.position.set(d.x0,0,d.z0);
 const ground=new T.BufferGeometry();ground.setAttribute('position',new T.Float32BufferAttribute(pos,3));ground.setAttribute('normal',new T.Float32BufferAttribute(nor,3));ground.setAttribute('color',new T.Float32BufferAttribute(col,3));
 ground.setIndex(pos.length/3>65535?new T.Uint32BufferAttribute(idx,1):new T.Uint16BufferAttribute(idx,1));ground.computeBoundingSphere();
 const land=new T.Mesh(ground,groundMat);land.receiveShadow=true;group.add(land);let triangles=idx.length/3;
 if(d.buildings.length){
  const p=[],n=[],cc=[],uv=[],ix=[];
  const quad=(a,b,c2,e,normal,color,uvs)=>{const s=p.length/3;for(const v of [a,b,c2,e]){p.push(v[0]-d.x0,v[1],v[2]-d.z0);n.push(...normal);cc.push(color.r,color.g,color.b);}uv.push(...uvs);ix.push(s,s+1,s+2,s,s+2,s+3);};
  for(const b of d.buildings){
   const color=WALLS[Math.floor(b.tone*WALLS.length)%WALLS.length],y0=b.base-2,y1=b.top,w=(b.x1-b.x0)/3,dp=(b.z1-b.z0)/3,v0=-2/3.2,v1=(b.top-b.base)/3.2;
   quad([b.x0,y0,b.z1],[b.x1,y0,b.z1],[b.x1,y1,b.z1],[b.x0,y1,b.z1],[0,0,1],color,[0,v0,w,v0,w,v1,0,v1]);
   quad([b.x1,y0,b.z0],[b.x0,y0,b.z0],[b.x0,y1,b.z0],[b.x1,y1,b.z0],[0,0,-1],color,[0,v0,w,v0,w,v1,0,v1]);
   quad([b.x1,y0,b.z1],[b.x1,y0,b.z0],[b.x1,y1,b.z0],[b.x1,y1,b.z1],[1,0,0],color,[0,v0,dp,v0,dp,v1,0,v1]);
   quad([b.x0,y0,b.z0],[b.x0,y0,b.z1],[b.x0,y1,b.z1],[b.x0,y1,b.z0],[-1,0,0],color,[0,v0,dp,v0,dp,v1,0,v1]);
   tmp.copy(color).multiplyScalar(.55);quad([b.x0,y1,b.z1],[b.x1,y1,b.z1],[b.x1,y1,b.z0],[b.x0,y1,b.z0],[0,1,0],tmp,[.02,.02,.02,.02,.02,.02,.02,.02]);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(cc,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(p.length/3>65535?new T.Uint32BufferAttribute(ix,1):new T.Uint16BufferAttribute(ix,1));g.computeBoundingSphere();
  const m=new T.Mesh(g,buildMat);m.castShadow=m.receiveShadow=true;group.add(m);triangles+=ix.length/3;
 }
 group.updateMatrix();group.matrixAutoUpdate=false;for(const m of group.children){m.matrixAutoUpdate=false;m.updateMatrix();}
 return {group,triangles};
}
const timing={build:[],frames:[],built:0,dropped:0};
const note=(list,v,max)=>{list.push(v);if(list.length>max)list.shift();};
let centre={cx:1e9,cz:1e9},queue=[];
function plan(cx,cz){
 centre={cx,cz};queue=[];
 for(let x=cx-RADIUS;x<=cx+RADIUS;x++)for(let z=cz-RADIUS;z<=cz+RADIUS;z++){const d2=(x-cx)**2+(z-cz)**2;if(d2<=(RADIUS+.5)**2&&!live.has(key(x,z)))queue.push([d2,x,z]);}
 queue.sort((a,b)=>a[0]-b[0]);
 for(const [k,c] of live)if((c.cx-cx)**2+(c.cz-cz)**2>(RADIUS+1.5)**2){world.remove(c.group);for(const m of c.group.children)m.geometry.dispose();live.delete(k);timing.dropped++;}
}
// Build what is missing, nearest first, without holding a frame for more than a few milliseconds.
function stream(budget){
 const start=performance.now();
 while(queue.length){const [,x,z]=queue.shift(),k=key(x,z);if(live.has(k))continue;
  const t=performance.now(),made=buildChunk(dataOf(x,z));world.add(made.group);live.set(k,{cx:x,cz:z,...made});timing.built++;note(timing.build,performance.now()-t,240);
  if(performance.now()-start>budget)break;}
}

/* ----------------------------------------------------------------- player */
// The game's real movement (player-movement.js + parkour.js), given this world's ground and walls.
const collision={walls:[],surfaces:[],rev:0,cx:1e9,cz:1e9};
function collide(cx,cz){if(cx===collision.cx&&cz===collision.cz)return;collision.cx=cx;collision.cz=cz;collision.walls=[];
 for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz+1;z++)collision.walls.push(...gen.colliders(dataOf(x,z)).walls);collision.rev++;}
function findStart(){
 if(Q.get('at')){const [x,z]=Q.get('at').split(',').map(Number);if(Number.isFinite(x)&&Number.isFinite(z))return [x,z];}
 for(let r=0;r<120;r++)for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++)if(Math.max(Math.abs(x),Math.abs(z))===r&&gen.urban(x*C+32,z*C+32)>.9)return [gen.line(0,Math.round(x*C/gen.GRID/4)*4),z*C+32];
 return [gen.line(0,0),0];
}
const [sx,sz]=findStart(),profile=G.playerBodyProfile({height:176,shoulders:1});
const pos=new T.Vector3(sx,groundAt(sx,sz)+1.75,sz),aim=pos.clone().add(new T.Vector3(0,0,5)),vel=new T.Vector3(),keys=new Set(),motion=G.createPlayerMotion();
let tick=0,movement,yaw=0,pitch=0;const noop=()=>{},sway={bump:noop},footsteps={step:noop,land:noop,slide:noop};
collide(Math.floor(sx/C),Math.floor(sz/C));
const parkour=G.createParkour({T,walls:()=>collision.walls,surfaces:()=>collision.surfaces,ground:groundAt,revision:()=>'lab'+collision.rev,
 player:{pos,aim,vel,motion,keys,bodyDimensions:()=>profile,crouchHeld:()=>movement.crouchHeld,sway,footsteps,surface:()=>'grass',requestDraw:noop,onFall:noop}});
const shiftHeight=d=>{pos.y+=d;aim.y+=d;};
movement=G.createPlayerMovement({momentumEnabled:()=>true,T,targetPosition:pos,targetAim:aim,walkVelocity:vel,motion,keys,bodyDimensions:()=>profile,sway,footsteps,surfaceAt:()=>'grass',puff:noop,hitStop:noop,kick:noop,requestDraw:noop,
 obstacle:()=>false,groundHeight:p=>groundAt(p.x,p.z),
 prepareWalking(){const h=motion.inspect().height,floor=parkour.supportAt(pos.x,pos.z,pos.y-1.75-h+.45,profile.radius);shiftHeight(1.75+floor+h-pos.y);},
 shiftHeight,state:{ready:true},modalOpen:()=>false,fistsEngaged:()=>false,parkour:()=>parkour,pk:()=>parkour,parkourOn:()=>true,garden:{constrain:p=>p},expedition:{canMove:()=>true,constrain:noop},now:()=>tick*1000/60,playerBody:{downed:()=>false,anim:noop}});
const held=new Set();let edges=0,travelled=0,stuck=0;
function simulate(){
 tick++;keys.clear();for(const k of ['w','s','a','d','shift','space'])if(held.has(k))keys.add(k);movement.crouchHeld=held.has('c');
 aim.copy(pos).add(new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(5));
 const bx=pos.x,bz=pos.z;
 if(FLY){pos.x+=Math.sin(yaw)*FLY/60;pos.z+=Math.cos(yaw)*FLY/60;pos.y=groundAt(pos.x,pos.z)+38;}
 else{if(edges&2){parkour.crouchPressed();if(movement.crouchHeld)movement.startSlide();}if(edges&1)movement.jump();
  movement.move(1/60,tick);movement.updateJump(1/60);movement.updateCrouch(1/60);movement.updateAir(1/60,Math.hypot(vel.x,vel.z),motion.inspect().airborne,tick);}
 edges=0;const moved=Math.hypot(pos.x-bx,pos.z-bz);travelled+=moved;
 // Running by itself: turn away from whatever it has been pressed against for a second.
 if(AUTO&&!FLY){stuck=moved<.01?stuck+1:0;if(stuck>60){yaw+=Math.PI/2;stuck=0;}}
 collide(Math.floor(pos.x/C),Math.floor(pos.z/C));
}

/* ------------------------------------------------------------------ input */
const KEY={KeyW:'w',KeyS:'s',KeyA:'a',KeyD:'d',ShiftLeft:'shift',ShiftRight:'shift',Space:'space',KeyC:'c',ArrowUp:'w',ArrowDown:'s',ArrowLeft:'a',ArrowRight:'d'};
addEventListener('keydown',e=>{const k=KEY[e.code];if(!k||e.repeat)return;e.preventDefault();held.add(k);if(k==='space')edges|=1;if(k==='c')edges|=2;});
addEventListener('keyup',e=>{const k=KEY[e.code];if(k)held.delete(k);});
const look=(dx,dy,s)=>{yaw-=dx*s;pitch=Math.max(-1.3,Math.min(1.3,pitch-dy*s));};
renderer.domElement.addEventListener('click',()=>{if(!phone)renderer.domElement.requestPointerLock?.();});
addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement)look(e.movementX,e.movementY,.0024);});
// Touch: the left half is a walking stick (push far to sprint), the right half looks around, two fingers on the right jump.
const touches=new Map();
const stick=()=>{for(const k of ['w','s','a','d','shift'])held.delete(k);for(const t of touches.values())if(t.left){const dx=t.x-t.x0,dy=t.y-t.y0;if(dy<-18)held.add('w');if(dy>18)held.add('s');if(dx<-18)held.add('a');if(dx>18)held.add('d');if(Math.hypot(dx,dy)>90)held.add('shift');}};
renderer.domElement.addEventListener('touchstart',e=>{e.preventDefault();for(const t of e.changedTouches)touches.set(t.identifier,{left:t.clientX<innerWidth/2,x0:t.clientX,y0:t.clientY,x:t.clientX,y:t.clientY});if([...touches.values()].filter(t=>!t.left).length>1)edges|=1;},{passive:false});
renderer.domElement.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){const s=touches.get(t.identifier);if(!s)continue;if(!s.left)look(t.clientX-s.x,t.clientY-s.y,.005);s.x=t.clientX;s.y=t.clientY;}stick();},{passive:false});
const lift=e=>{for(const t of e.changedTouches)touches.delete(t.identifier);stick();};renderer.domElement.addEventListener('touchend',lift);renderer.domElement.addEventListener('touchcancel',lift);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();});
if(AUTO){held.add('w');held.add('shift');}

/* ------------------------------------------------------------------- loop */
const hud=document.getElementById('hud');let last=performance.now(),acc=0,hudAt=0,rebases=0;
function stats(){
 const f=[...timing.frames].sort((a,b)=>a-b),b=timing.build,avg=l=>l.length?l.reduce((s,v)=>s+v,0)/l.length:0,info=renderer.info;
 return {fps:f.length?1000/avg(f):0,frameMs:{avg:avg(f),p95:f[Math.floor(f.length*.95)]||0,max:f[f.length-1]||0},chunks:live.size,waiting:queue.length,built:timing.built,dropped:timing.dropped,
  buildMs:{avg:avg(b),max:b.length?Math.max(...b):0},drawCalls:info.render.calls,triangles:info.render.triangles,geometries:info.memory.geometries,walls:collision.walls.length,
  position:[pos.x,pos.y-1.75,pos.z],travelled,rebases,shadows:SHADOWS,radius:RADIUS,phone,heapMB:performance.memory?performance.memory.usedJSHeapSize/1048576:null};
}
function frame(now){
 requestAnimationFrame(frame);const dt=Math.min(.1,(now-last)/1000);note(timing.frames,now-last,600);last=now;
 acc+=dt;let steps=0;while(acc>=1/60&&steps<5){simulate();acc-=1/60;steps++;}if(steps===5)acc=0;
 const cx=Math.floor(pos.x/C),cz=Math.floor(pos.z/C);if(cx!==centre.cx||cz!==centre.cz)plan(cx,cz);
 stream(live.size<9?40:4);
 if(Math.abs(pos.x-origin.x)>256||Math.abs(pos.z-origin.z)>256){origin.x=cx*C;origin.z=cz*C;world.position.set(-origin.x,0,-origin.z);world.updateMatrixWorld(true);rebases++;}
 camera.position.set(pos.x-origin.x,pos.y,pos.z-origin.z);camera.lookAt(aim.x-origin.x,aim.y,aim.z-origin.z);
 const lx=Math.round((pos.x-origin.x)/8)*8,lz=Math.round((pos.z-origin.z)/8)*8,ly=groundAt(pos.x,pos.z);
 sun.target.position.set(lx,ly,lz);sun.position.set(lx,ly,lz).addScaledVector(SUN,200);
 renderer.render(scene,camera);
 if(now-hudAt>400&&hud){hudAt=now;const s=stats();hud.textContent=`${s.fps.toFixed(0)} fps · worst ${s.frameMs.max.toFixed(0)} ms · ${s.chunks} chunks (${s.waiting} waiting) · ${s.drawCalls} draws · ${(s.triangles/1000).toFixed(0)}k triangles\n${(pos.x/1000).toFixed(2)} km east, ${(pos.z/1000).toFixed(2)} km south · ${(travelled/1000).toFixed(2)} km travelled · chunk build ${s.buildMs.avg.toFixed(1)} ms`;}
}
plan(Math.floor(sx/C),Math.floor(sz/C));
window.worldLab={stats,gen,groundAt,teleport(x,z){pos.set(x,groundAt(x,z)+1.75,z);vel.set(0,0,0);motion.reset?.();},turn(a){yaw=a;},hold(k,on=true){on?held.add(k):held.delete(k);},pos,live,collision,get ready(){return live.size>=9&&!queue.length;}};
requestAnimationFrame(frame);
})();
