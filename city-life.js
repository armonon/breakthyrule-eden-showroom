'use strict';
// City life in Beyond Eden, the city of Nu Apple: traffic, people on foot, and the chaos you can start.
//
// Roads: a two-lane road along the district's north edge past the plaza that bends into an avenue down its west side,
// and a boulevard in from the east edge that ends in a turning circle just east of the garden door. Cars come in from past the edge of the walkable map and leave the same
// way (spawned and removed only out of sight), queue behind each other, take turns at the junction, stop for people and
// for you, and honk when you stand in the road. A car park east of the Observatory holds parked cars.
// People: every one is one of the game's own characters (a random roll of the character creator) who find their way round the
// buildings on a Recast navmesh made from a 1 m grid and walk as one Detour crowd (city-nav.js; the grid's own A* if that cannot load), cross the roads where they must, and gather at the plaza on the boulevard, where the
// Corvette with the chaos-star rims is parked between two crowds: women with chaos-star signs on one side, the bald street
// preacher and the PRAISE GOD crowd on the other, under a pink NOW OPEN sign.
// Chaos: gunfire makes people scream and run (some freeze and cower first) and drivers floor it; shot people fall; shot
// cars smoke, catch fire and explode, flinging people and setting off the next car; a fast car knocks people flying. After
// enough of it a police cruiser comes down the boulevard with its siren going.
//
// Hooks the host wires (app.js): shotHook (bullets, fists and the axe on people), onImpact (bullets on cars),
// onExplosion (grenades, rockets, C4). Everything here is visual and local: no lights are added (each scene light costs
// every material), nothing joins the shared movement simulation, and the city runs beside the open match (it rests only
// while an online expedition is on).
window.createCityLife=function(T,parent,o={}){
 const {district,props=null,layout=window.nightLayout,mobile=false,reduced=false}=o;
 const groundAt=o.groundAt||(()=>0),enabled=o.enabled||(()=>true),cameraOf=o.camera||(()=>window.edenCamera);
 const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
 const angleTo=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d;};
 const root=new T.Group();root.name='City life (Nu Apple)';parent.add(root);
 const sfx=(key,pos,gain=.6)=>{try{return window.btrSfx?.(key,{pos,gain})||false;}catch{return false;}};
 const host=()=>window.cityLifeHost||{};
 // The city's residents (nu-apple-residents.js): with a game server, the people on foot are named people the server
 // lives for everybody; each walker here is one of them, drawn where the server says they are. Without one, random walkers.
 const residents=()=>{const R=window.nuAppleResidents;return R&&R.ready()?R:null;};
 const resReport=(kind,x,z,victim=null)=>{try{window.nuAppleResidents?.report?.(kind,{x,z,victim});}catch{}};
 // The far crowd (nu-apple-life.js): one population with the people here. Near you its people become walkers with full
 // bodies (adopted, or the same resident), dressed as their baked selves; they cross-dissolve at the hand-over distance.
 const farCrowd=()=>{const F=window.nuAppleLife?.handover;return F&&F.ready()?F:null;};
 const seeded=(seed,fn)=>{if(seed==null)return fn();const was=Math.random;let s=seed>>>0||1;Math.random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};try{return fn();}finally{Math.random=was;}};// one resident, one look, on every screen
 let now=0,heat=0,lastScream=-9,phys=null,physTried=false;// phys: Rapier (city-physics.js); until it is ready (or with none) the arcade code below does it all

 function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
 const logo=new Image();logo.src='/assets/city/chaos-star.png?v=1';const onLogo=[];logo.onload=()=>onLogo.forEach(f=>f());

 /* ------------------------------------------------------------ the map */
 // The district's north edge carries two roads that never meet: the gap between them is the garden door, where the sky's
 // backstage booth, the Fool's toll and the firing range stand. West: one road along the north edge past the plaza that
 // bends south at the corner into the west avenue. East: a boulevard in from the east edge that ends in a turning circle.
 const NORTH={z:-24.6,x0:-100,x1:117},WEST={x:-30,z0:-24.6,z1:-118.4},SIDE={x:51.2,z:-56,r:4.6},EAST={x0:27.5},BULB={x:27.5,z:-26.9,r:5.6},LANE=1.4,HALF=2.9;
 const roadRects=[[(NORTH.x0+WEST.x+HALF)/2,NORTH.z,WEST.x+HALF-NORTH.x0,HALF*2],[WEST.x,(NORTH.z-HALF+WEST.z1)/2,HALF*2,NORTH.z-HALF-WEST.z1],[(EAST.x0+NORTH.x1)/2,NORTH.z,NORTH.x1-EAST.x0,HALF*2],
  // a side street off the boulevard, down past the Observatory to a turning circle by the car park
  [SIDE.x,(NORTH.z-HALF+SIDE.z)/2,HALF*2,NORTH.z-HALF-SIDE.z]];
 const CROSS=[[WEST.x,-40,HALF*2,3.2],[-46,NORTH.z,4,HALF*2],[60,NORTH.z,4,HALF*2],[-74,NORTH.z,4,HALF*2]];
 const PLAZA={x:-66,z:-32};
 const inRect=(x,z,[cx,cz,w,d],m=0)=>Math.abs(x-cx)<w/2+m&&Math.abs(z-cz)<d/2+m;
 const onRoad=(x,z,m=0)=>roadRects.some(r=>inRect(x,z,r,m))||Math.hypot(x-BULB.x,z-BULB.z)<BULB.r+m||Math.hypot(x-SIDE.x,z-SIDE.z)<SIDE.r+m;
 const onCrossing=(x,z)=>CROSS.some(r=>inRect(x,z,r));
 const solids=[];// parked and wrecked cars, the lamp posts and the neon sign's frame: [x,z,halfW,halfD]
 const walls=()=>district?.walls||[];
 function blocked(x,z,m=0){
  for(const w of walls())if(Math.abs(x-w[0])<w[2]/2+m&&Math.abs(z-w[1])<w[3]/2+m)return true;
  return !!props?.covers?.(x,z,m);
 }

 /* ------------------------------------------------------------ road surfaces */
 const asphalt=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#3a3b3d';g.fillRect(0,0,w,h);
  for(let i=0;i<26000;i++){const v=40+Math.random()*40|0,a=Math.random()*.5;g.fillStyle=`rgba(${v},${v},${v+2},${a})`;g.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*2,1+Math.random()*2);}
  g.strokeStyle='rgba(20,20,22,.55)';g.lineWidth=1.2;for(let i=0;i<14;i++){g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);for(let k=0;k<6;k++){x+=rand(-30,30);y+=rand(-30,30);g.lineTo(x,y);}g.stroke();}
  for(let i=0;i<10;i++){const x=Math.random()*w,y=Math.random()*h,r=rand(20,60),gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(15,15,18,.35)');gr.addColorStop(1,'rgba(15,15,18,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}});
 asphalt.wrapS=asphalt.wrapT=T.RepeatWrapping;
 const roadMat=new T.MeshStandardMaterial({map:asphalt,color:0x8a8c90,roughness:.82,metalness:.05,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 const paintMat=new T.MeshStandardMaterial({color:0xd9d6c8,roughness:.6,emissive:0x2a2a26,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
 const yellowMat=paintMat.clone();yellowMat.color.set(0xd8b13a);yellowMat.emissive.set(0x2a2208);
 const surfaces=new T.Group();surfaces.name='Nu Apple streets';root.add(surfaces);
 for(const [cx,cz,w,d] of roadRects){const g=new T.PlaneGeometry(w,d,Math.max(1,Math.round(w/4)),Math.max(1,Math.round(d/4)));const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/9,uv.getY(i)*d/9);g.rotateX(-Math.PI/2);g.translate(cx,0,cz);const pa=g.attributes.position;for(let i=0;i<pa.count;i++)pa.setY(i,groundAt(pa.getX(i),pa.getZ(i))+.035);g.computeVertexNormals();g.computeBoundingSphere();const m=new T.Mesh(g,roadMat);m.receiveShadow=true;m.userData.noHit=true;surfaces.add(m);}
 {const g=new T.CircleGeometry(BULB.r,40);const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*BULB.r*2/9,uv.getY(k)*BULB.r*2/9);g.rotateX(-Math.PI/2);g.translate(BULB.x,groundAt(BULB.x,BULB.z)+.037,BULB.z);const m=new T.Mesh(g,roadMat);m.receiveShadow=true;m.userData.noHit=true;surfaces.add(m);}
 {const g=new T.CircleGeometry(SIDE.r,40);const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*SIDE.r*2/9,uv.getY(k)*SIDE.r*2/9);g.rotateX(-Math.PI/2);g.translate(SIDE.x,groundAt(SIDE.x,SIDE.z)+.037,SIDE.z);const m=new T.Mesh(g,roadMat);m.receiveShadow=true;m.userData.noHit=true;surfaces.add(m);}
 // Markings: dashed white lanes, solid yellow down the middle near the junction, white edge lines and zebra crossings.
 {const marks=[],yellow=[],unit=new T.PlaneGeometry(1,1);unit.rotateX(-Math.PI/2);
  const add=(list,x,z,w,d)=>{if(x-w/2<-83||x+w/2>106){const a=Math.max(x-w/2,-83),b=Math.min(x+w/2,106);if(b<=a)return;x=(a+b)/2;w=b-a;}list.push([x,z,w,d]);};
  const gap=x=>CROSS.some(r=>Math.abs(x-r[0])<3.5&&r[1]===NORTH.z);
  for(let x=NORTH.x0;x<WEST.x-4;x+=6)if(!gap(x))add(marks,x,NORTH.z,3,.13);
  for(let x=EAST.x0+7;x<NORTH.x1;x+=6)if(!gap(x))add(marks,x,NORTH.z,3,.13);
  for(let z=NORTH.z-HALF-3;z>WEST.z1;z-=6){if(Math.abs(z+40)<3)continue;add(marks,WEST.x,z,.13,3);}
  for(const [a,b] of [[NORTH.x0,WEST.x+HALF],[EAST.x0+BULB.r-.4,NORTH.x1]])add(marks,(a+b)/2,NORTH.z+HALF-.25,b-a,.12);
  for(const [a,b] of [[NORTH.x0,WEST.x-HALF],[EAST.x0+BULB.r-.4,NORTH.x1]])add(marks,(a+b)/2,NORTH.z-HALF+.25,b-a,.12);
  add(marks,WEST.x-HALF+.25,(NORTH.z-HALF+WEST.z1)/2,.12,NORTH.z-HALF-WEST.z1);add(marks,WEST.x+HALF-.25,(NORTH.z+HALF+WEST.z1)/2,.12,NORTH.z+HALF-WEST.z1);
  // the side street: dashes down the middle, edge lines, a stop line where it comes out onto the boulevard
  const raw=(list,x,z,w,d)=>list.push([x,z,w,d]);const zt=NORTH.z-HALF,zb=SIDE.z+SIDE.r-.6;
  for(let z=zt-3;z>zb+2;z-=6)raw(marks,SIDE.x,z,.13,3);
  for(const sx of [-1,1])raw(marks,SIDE.x+sx*(HALF-.25),(zt+zb)/2,.12,zt-zb);
  raw(marks,SIDE.x-LANE,zt-1,HALF-.3,.35);
  for(const [cx,cz,w,d] of CROSS){const along=w<d;for(let k=-2;k<=2;k++){const off=k*1.05;if(along)add(marks,cx+off*.5,cz,.5,d-.8);else add(marks,cx,cz+off*.5,w-.8,.5);}}
  for(const [a,b] of [[EAST.x0+5,SIDE.x-HALF-1.2],[SIDE.x+HALF+1.2,NORTH.x1]])add(yellow,(a+b)/2,NORTH.z,b-a,.12);
  for(const [list,mat] of [[marks,paintMat],[yellow,yellowMat]]){const im=new T.InstancedMesh(unit,mat,list.length),d=new T.Object3D();list.forEach(([x,z,w,dd],i)=>{d.position.set(x,.045,z);d.scale.set(w,1,dd);d.updateMatrix();im.setMatrixAt(i,d.matrix);});im.computeBoundingSphere();im.userData.noHit=true;im.raycast=()=>{};surfaces.add(im);}
 }
 // Street lamps (no scene lights: a lit head and a soft pool of light on the ground).
 const poolTex=canvasTex(128,128,(g,w,h)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,214,150,.9)');gr.addColorStop(.35,'rgba(255,190,120,.35)');gr.addColorStop(1,'rgba(255,170,100,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});
 const poolMat=new T.MeshBasicMaterial({map:poolTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.42,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});
 const lampSpots=[];
 for(let x=NORTH.x0+20;x<NORTH.x1-12;x+=22){if(x>WEST.x-5&&x<EAST.x0+8)continue;for(const z of [NORTH.z-HALF-.9,NORTH.z+HALF+.9]){if(!blocked(x,z,.6)&&Math.hypot(x-PLAZA.x,z-PLAZA.z)>6){lampSpots.push([x,z,z<NORTH.z?1:-1]);break;}}}
 for(let z=NORTH.z-HALF-14;z>-112;z-=22)for(const x of [WEST.x+HALF+.9,WEST.x-HALF-.9]){if(!blocked(x,z,.6)){lampSpots.push([x,z,x>WEST.x?-2:2]);break;}}
 for(const z of [-36,-48])for(const x of [SIDE.x+HALF+.9,SIDE.x-HALF-.9])if(!blocked(x,z,.6)){lampSpots.push([x,z,x>SIDE.x?-2:2]);break;}
 // Joins shapes into one, so a cast piece of street furniture is a single draw.
 function cast(list){const parts=list.map(g=>g.index?g.toNonIndexed():g),out=new T.BufferGeometry();for(const [k,n] of [['position',3],['normal',3],['uv',2]]){const all=new Float32Array(parts.reduce((a,g)=>a+g.attributes[k].array.length,0));let at=0;for(const g of parts){all.set(g.attributes[k].array,at);at+=g.attributes[k].array.length;}out.setAttribute(k,new T.BufferAttribute(all,n));}parts.forEach(g=>g.dispose());return out;}
 // One iron casting: a stepped foot and turned post, a swan neck with a scroll under it, and a bell shade over the glass.
 {const turned=(pts,n)=>new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),n),tube=(pts,r,n)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([y,z])=>new T.Vector3(0,y,z))),n,r,6,false);
  const parts=[turned([[.25,0],[.25,.12],[.21,.16],[.2,.5],[.13,.62],[.12,.95],[.155,1],[.155,1.08],[.085,1.16],[.07,3.2],[.1,3.24],[.1,3.32],[.066,3.38],[.055,5.5],[.095,5.54],[.095,5.62],[.05,5.68],[.04,5.95],[.0,6.02]],12),
   tube([[5.6,0],[6.1,.08],[6.45,.4],[6.5,.8],[6.32,1.12],[6.16,1.2]],.036,20),tube([[5.2,.05],[5.45,.34],[5.8,.42],[5.98,.27],[5.86,.14],[5.74,.22]],.02,18),
   turned([[.05,6.2],[.07,6.12],[.1,6.08],[.16,6.05],[.26,5.98],[.31,5.88],[.3,5.875],[.14,6.03],[0,6.04]],14).translate(0,0,1.2)];
  const pole=cast(parts);
  const head=new T.SphereGeometry(.17,12,8);head.scale(1,.8,1);head.translate(0,5.9,1.2);
  const metal=new T.MeshStandardMaterial({color:0x2b2f33,metalness:.6,roughness:.5,side:T.DoubleSide}),bulb=new T.MeshBasicMaterial({color:0xffdcaa,toneMapped:false});
  const P=new T.InstancedMesh(pole,metal,lampSpots.length),H=new T.InstancedMesh(head,bulb,lampSpots.length),G=new T.InstancedMesh(new T.PlaneGeometry(10,10).rotateX(-Math.PI/2),poolMat,lampSpots.length),d=new T.Object3D();
  lampSpots.forEach(([x,z,facing],i)=>{const yaw=facing===1?0:facing===-1?Math.PI:facing===2?Math.PI/2:-Math.PI/2;d.position.set(x,0,z);d.rotation.set(0,yaw,0);d.scale.set(1,1,1);d.updateMatrix();P.setMatrixAt(i,d.matrix);H.setMatrixAt(i,d.matrix);
   d.position.set(x+Math.sin(yaw)*1.6,.05,z+Math.cos(yaw)*1.6);d.rotation.set(0,0,0);d.updateMatrix();G.setMatrixAt(i,d.matrix);solids.push([x,z,.15,.15]);});
  for(const m of [P,H,G]){m.computeBoundingSphere();root.add(m);}G.userData.noHit=true;G.raycast=()=>{};
 }
 // The club front: a pink NOW OPEN sign over the plaza on the old cathedral's north face, and its glow on the paving.
 {const tex=canvasTex(512,128,(g,w,h)=>{g.fillStyle='#120610';g.fillRect(0,0,w,h);g.strokeStyle='#ff4fb8';g.lineWidth=6;g.shadowColor='#ff3fae';g.shadowBlur=18;g.strokeRect(10,10,w-20,h-20);
   g.font='bold 72px "Arial Rounded MT Bold",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=5;g.strokeText('NOW OPEN',w/2,h/2+4);g.fillStyle='#ffd9f0';g.shadowBlur=8;g.fillText('NOW OPEN',w/2,h/2+4);});
  const sign=new T.Mesh(new T.PlaneGeometry(4.6,1.15),new T.MeshBasicMaterial({map:tex,toneMapped:false}));sign.position.set(PLAZA.x-2,4.6,-38.55);root.add(sign);
  const glow=new T.Mesh(new T.PlaneGeometry(9,5).rotateX(-Math.PI/2),poolMat.clone());glow.material.color.set(0xff5fc0);glow.material.opacity=.5;glow.position.set(PLAZA.x-2,.05,-35.5);glow.userData.noHit=true;glow.raycast=()=>{};root.add(glow);}

 /* ------------------------------------------------------------ effects (sprites, no lights) */
 const fireTex=canvasTex(64,64,(g)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,250,220,1)');gr.addColorStop(.25,'rgba(255,190,70,.9)');gr.addColorStop(.6,'rgba(230,80,20,.45)');gr.addColorStop(1,'rgba(120,20,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);});
 const smokeTex=canvasTex(64,64,(g)=>{for(let i=0;i<9;i++){const x=20+Math.random()*24,y=20+Math.random()*24,r=12+Math.random()*12,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);}});
 const fx=[],fxRoot=new T.Group();fxRoot.name='City effects';fxRoot.userData.noHit=true;root.add(fxRoot);
 const fireMat=new T.SpriteMaterial({map:fireTex,blending:T.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false}),smokeMat=new T.SpriteMaterial({map:smokeTex,depthWrite:false,transparent:true,color:0x2a2826,opacity:.6});
 const bloodMat=new T.MeshStandardMaterial({color:0x2a0303,roughness:.25,metalness:.1,transparent:true,opacity:.9,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8});
 const bloodGeo=new T.CircleGeometry(.5,14).rotateX(-Math.PI/2);
 function puff(kind,x,y,z,{size=1,grow=1,life=1,vx=0,vy=1,vz=0,alpha=1}={}){
  if(fx.length>(mobile?50:110))return;const s=new T.Sprite((kind==='fire'?fireMat:smokeMat).clone());s.position.set(x,y,z);s.scale.setScalar(size);s.material.rotation=Math.random()*TAU;fxRoot.add(s);
  fx.push({s,kind,age:0,life,size,grow,v:new T.Vector3(vx,vy,vz),alpha});
 }
 function updateFx(dt){for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.age+=dt;const k=f.age/f.life;if(k>=1){fxRoot.remove(f.s);f.s.material.dispose();fx.splice(i,1);continue;}
  f.s.position.addScaledVector(f.v,dt);f.v.multiplyScalar(1-dt*.8);f.s.scale.setScalar(f.size*(1+k*f.grow));f.s.material.opacity=(f.kind==='fire'?1-k:(.6*(1-k)))*f.alpha*(f.kind==='fire'?1:Math.min(1,f.age*4));}}
 const pools=[];function bloodPool(x,z){const m=new T.Mesh(bloodGeo,bloodMat);m.position.set(x,.05,z);m.scale.setScalar(.2);m.userData.noHit=true;m.raycast=()=>{};root.add(m);pools.push({m,age:0});if(pools.length>24){const old=pools.shift();root.remove(old.m);}}

 /* ------------------------------------------------------------ cars: models */
 const glassMat=new T.MeshStandardMaterial({color:0x0b1016,metalness:.9,roughness:.08,transparent:true,opacity:.5,depthWrite:false});// see-through enough to show who is driving
 const trimMat=new T.MeshStandardMaterial({color:0x101113,roughness:.55,metalness:.4});
 const chromeMat=new T.MeshStandardMaterial({color:0xb9bec4,roughness:.22,metalness:1});
 const lightMat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const burntMat=new T.MeshStandardMaterial({color:0x151312,roughness:1,metalness:.2});
 const beamTex=canvasTex(64,128,(g,w,h)=>{const gr=g.createLinearGradient(0,h,0,0);gr.addColorStop(0,'rgba(255,240,210,.55)');gr.addColorStop(1,'rgba(255,240,210,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);const sx=g.createLinearGradient(0,0,w,0);sx.addColorStop(0,'rgba(0,0,0,1)');sx.addColorStop(.5,'rgba(0,0,0,0)');sx.addColorStop(1,'rgba(0,0,0,1)');g.globalCompositeOperation='destination-out';g.fillStyle=sx;g.fillRect(0,0,w,h);});
 const beamMat=new T.MeshBasicMaterial({map:beamTex,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,side:T.DoubleSide,opacity:.55});
 function mergeGeos(list){// [{g,m:Matrix4,c:Color?}] -> one non-indexed geometry (position, normal, uv, color)
  const P=[],N=[],U=[],C=[];for(const {g,m,c} of list){const q=(g.index?g.toNonIndexed():g.clone());if(m)q.applyMatrix4(m);const p=q.attributes.position,n=q.attributes.normal,u=q.attributes.uv;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));U.push(u?u.getX(i):0,u?u.getY(i):0);const col=c||{r:1,g:1,b:1};C.push(col.r,col.g,col.b);}}
  const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(P,3));out.setAttribute('normal',new T.Float32BufferAttribute(N,3));out.setAttribute('uv',new T.Float32BufferAttribute(U,2));out.setAttribute('color',new T.Float32BufferAttribute(C,3));out.computeBoundingSphere();return out;}
 const M4=(x=0,y=0,z=0,sx=1,sy=1,sz=1)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion(),new T.Vector3(sx,sy,sz));
 const cube=new T.BoxGeometry(1,1,1);
 function profile(points,width){// side profile (forward, up) extruded across the car, centred, forward = +z
  const s=new T.Shape();points.forEach(([u,v],i)=>i?s.lineTo(u,v):s.moveTo(u,v));s.closePath();
  const g=new T.ExtrudeGeometry(s,{depth:width,bevelEnabled:true,bevelThickness:.04,bevelSize:.035,bevelSegments:2,curveSegments:4});
  g.applyMatrix4(new T.Matrix4().set(0,0,-1,width/2, 0,1,0,0, 1,0,0,0, 0,0,0,1));return g;}
 const TYPES={
  sedan:{L:4.6,W:1.8,r:.34,wb:1.42,body:[[-2.3,.3],[2.25,.3],[2.33,.45],[2.3,.72],[1.15,.82],[-1.85,.86],[-2.3,.82],[-2.35,.5]],cabin:[[1.15,.8],[.35,1.36],[-1.1,1.4],[-1.85,.84]],roof:[[.33,1.34],[-1.08,1.38],[-1.1,1.44],[.3,1.4]]},
  vette:{L:4.5,W:1.86,r:.35,wb:1.38,tw:.3,body:[[-2.25,.28],[2.2,.28],[2.32,.42],[2.28,.58],[.55,.78],[-1.6,.82],[-2.25,.8],[-2.3,.48]],cabin:[[.7,.76],[-.12,1.12],[-1,1.14],[-1.72,.83]],roof:[[-.13,1.1],[-.98,1.12],[-.99,1.17],[-.14,1.15]]},
  muscle:{L:4.8,W:1.9,r:.36,wb:1.5,tw:.28,body:[[-2.4,.3],[2.35,.3],[2.43,.46],[2.4,.76],[.9,.84],[-1.9,.88],[-2.4,.84],[-2.45,.5]],cabin:[[.9,.83],[.1,1.28],[-1,1.3],[-1.85,.88]],roof:[[.08,1.26],[-.98,1.28],[-1,1.34],[.06,1.32]]},
  van:{L:5,W:2,r:.36,wb:1.6,body:[[-2.5,.3],[2.45,.3],[2.52,.5],[2.48,1.02],[1.62,1.22],[1.02,2.04],[-2.45,2.1],[-2.52,1.9]],cabin:[[1.66,1.25],[1.08,2.02],[.98,2.02],[1.52,1.25]]},
  // Nu Apple's ages (nu-apple-society.js): the low two-tone coupe once it is invented, and the electric tram
  coupe:{L:4.7,W:1.88,r:.35,wb:1.45,tw:.3,body:[[-2.35,.27],[2.3,.27],[2.42,.4],[2.36,.62],[.8,.74],[-1.75,.78],[-2.35,.74],[-2.4,.45]],cabin:[[.78,.72],[.05,1.08],[-1.05,1.1],[-1.7,.78]],roof:[[.03,1.06],[-1.03,1.08],[-1.05,1.13],[.01,1.11]]},
  tram:{L:9.2,W:2.3,r:.4,wb:3.1,body:[[-4.6,.35],[4.6,.35],[4.65,.55],[4.65,1.3],[-4.65,1.3],[-4.65,.55]],cabin:[[4.6,1.3],[4.5,2.35],[-4.5,2.35],[-4.6,1.3]],roof:[[4.55,2.3],[4.4,2.72],[-4.4,2.72],[-4.55,2.3]]},
 };
 TYPES.taxi=TYPES.sedan;TYPES.cop=TYPES.sedan;
 // what the shared city has found so far (empty without the game server)
 let ageT=-9,ageNow={era:0,finds:new Set()};
 function cityAge(){if(now-ageT<2&&now>=ageT)return ageNow;ageT=now;const f=window.nuAppleResidents?.ready?.()&&window.nuAppleResidents.city?.();ageNow={era:f?.era||0,finds:new Set(f?.finds||[])};return ageNow;}
 const geoCache={};
 function carGeometry(type){
  if(geoCache[type])return geoCache[type];const t=TYPES[type],W=t.W;
  const body=profile(t.body,W-.08),glass=profile(t.cabin,W-.22),trim=[],lights=[],chrome=[];
  const roof=t.roof?profile(t.roof,W-.26):null;
  const paint=roof?mergeGeos([{g:body},{g:roof}]):mergeGeos([{g:body}]);
  const half=t.L/2;
  trim.push({g:cube,m:M4(0,.38,half+.06,W-.04,.16,.12)},{g:cube,m:M4(0,.38,-half-.06,W-.04,.16,.12)},{g:cube,m:M4(0,.16,0,W-.3,.16,t.L-1.2)});
  for(const s of [-1,1]){
   lights.push({g:cube,m:M4(s*(W/2-.32),type==='van'?.82:.6,half+.01,.34,.12,.06),c:new T.Color(1,.96,.85)},{g:cube,m:M4(s*(W/2-.28),type==='van'?1.1:.66,-half-.03,.36,.11,.05),c:new T.Color(.9,.06,.04)});}
  if(type==='van'){for(const s of [-1,1])trim.push({g:cube,m:M4(s*(W/2+.0),1.62,1.1,.04,.55,.9)});}
  if(type==='taxi')lights.push({g:cube,m:M4(0,1.52,-.35,.7,.18,.26),c:new T.Color(1,.8,.15)});
  if(type==='cop'){lights.push({g:cube,m:M4(-.3,1.5,-.35,.5,.12,.22),c:new T.Color(1,.08,.05)},{g:cube,m:M4(.3,1.5,-.35,.5,.12,.22),c:new T.Color(.1,.25,1)});for(const s of [-1,1])chrome.push({g:cube,m:M4(s*(W/2-.02),.6,.15,.04,.34,1.9)});}
  if(type==='vette')chrome.push({g:cube,m:M4(0,.4,half+.1,W*.6,.05,.05)});
  if(type==='coupe')for(const s of [-1,1])chrome.push({g:cube,m:M4(s*(W/2-.01),.5,0,.04,.07,t.L-.8)});
  if(type==='tram'){trim.push({g:cube,m:M4(0,2.95,-1.2,.1,.5,.1)},{g:cube,m:M4(0,3.2,-2.6,.05,.05,2.9)});lights.push({g:cube,m:M4(0,2.2,half+.02,1.2,.22,.05),c:new T.Color(1,.85,.5)});}
  const beams=[];{const cone=new T.PlaneGeometry(1.6,9);cone.rotateX(Math.PI/2);for(const s of [-1,1])beams.push({g:cone,m:new T.Matrix4().makeTranslation(s*.5,.12,half+4.6)});}
  return geoCache[type]={paint,glass,trim:mergeGeos(trim),lights:mergeGeos(lights),chrome:chrome.length?mergeGeos(chrome):null,beam:mergeGeos(beams)};
 }
 // Wheels: one geometry per axle (both wheels turn together), tyre and rim from one atlas so each axle is one draw.
 function wheelTex(kind){return canvasTex(256,128,(g)=>{
  g.fillStyle='#0d0d0e';g.fillRect(0,0,256,128);g.fillStyle='#1b1b1d';for(let y=0;y<128;y+=8)g.fillRect(128,y,128,3);
  const draw=()=>{g.save();g.beginPath();g.rect(0,0,128,128);g.clip();g.fillStyle='#0d0d0e';g.fillRect(0,0,128,128);
   g.beginPath();g.arc(64,64,62,0,TAU);g.fillStyle='#111';g.fill();g.beginPath();g.arc(64,64,47,0,TAU);g.fillStyle=kind==='logo'?'#c8ccd1':'#9aa0a6';g.fill();
   g.beginPath();g.arc(64,64,43,0,TAU);g.fillStyle=kind==='logo'?'#0c0c0c':'#5b6066';g.fill();
   if(kind==='logo'&&logo.complete&&logo.naturalWidth){g.drawImage(logo,64-41,64-41,82,82);}
   else{g.strokeStyle='#b8bdc2';g.lineWidth=6;for(let i=0;i<5;i++){const a=i/5*TAU;g.beginPath();g.moveTo(64,64);g.lineTo(64+Math.cos(a)*40,64+Math.sin(a)*40);g.stroke();}}
   g.beginPath();g.arc(64,64,9,0,TAU);g.fillStyle='#d6dadf';g.fill();g.restore();};
  draw();if(kind==='logo'&&!logo.complete)onLogo.push(()=>{draw();logoWheel.needsUpdate=true;});},true);}
 let logoWheel=null;
 const plainWheelMat=new T.MeshStandardMaterial({map:wheelTex('plain'),roughness:.6,metalness:.35});
 const logoWheelMat=new T.MeshStandardMaterial({map:(logoWheel=wheelTex('logo')),roughness:.45,metalness:.45});
 function axleGeometry(t){const key='axle'+t.r+(t.tw||.24)+t.W;if(geoCache[key])return geoCache[key];
  const c=new T.CylinderGeometry(t.r,t.r,t.tw||.24,20,1);const uv=c.attributes.uv,idx=c.index;
  for(const grp of c.groups){const seen=new Set();for(let i=grp.start;i<grp.start+grp.count;i++){const v=idx.getX(i);if(seen.has(v))continue;seen.add(v);const u=uv.getX(v),w=uv.getY(v);if(grp.materialIndex===0)uv.setXY(v,.5+u*.5,w);else uv.setXY(v,u*.5,w);}}
  c.rotateZ(Math.PI/2);const half=t.W/2-.12;
  return geoCache[key]=mergeGeos([{g:c,m:M4(half,0,0)},{g:c,m:new T.Matrix4().makeRotationY(Math.PI).setPosition(-half,0,0)}]);}
 const PALETTE=[0xd8d2c0,0x2a5a8c,0x8c1c1c,0x2c6e4f,0xe3e3e0,0x1b1b1d,0x6d4a8f,0xc77d2e,0x7a7f86,0x2a9d8f,0xe58fb0,0x3d2b1f,0x98b4c8];
 const cars=[];let carIds=0;
 function makeCar(type,{color,hero=false}={}){
  const t=TYPES[type],geo=carGeometry(type),g=new T.Group();g.name='City car ('+type+')';
  const paint=new T.MeshStandardMaterial({color:color??pick(PALETTE),metalness:.55,roughness:.3});
  if(type==='tram')paint.color.set(0x9c2b22);if(type==='coupe')paint.color.set(pick([0xf3e7d3,0x7fd1c7,0xe85d75,0xf2b134,0x5a7bd6]));
  if(type==='taxi')paint.color.set(0xf2c31b);if(type==='cop')paint.color.set(0x111216);if(hero){paint.color.set(0x050506);paint.roughness=.18;paint.metalness=.7;}
  const body=new T.Mesh(geo.paint,paint),glass=new T.Mesh(geo.glass,glassMat),trim=new T.Mesh(geo.trim,trimMat),lights=new T.Mesh(geo.lights,lightMat);
  const parts=[body,glass,trim,lights];if(geo.chrome)parts.push(new T.Mesh(geo.chrome,type==='cop'?(copChrome??=new T.MeshStandardMaterial({color:0xe8e8e8,roughness:.4})):chromeMat));
  const axles=[t.wb,-t.wb].map(z=>{const m=new T.Mesh(axleGeometry(t),hero?logoWheelMat:plainWheelMat);m.position.set(0,t.r,z);return m;});
  const beam=new T.Mesh(geo.beam,beamMat);beam.userData.noHit=true;beam.raycast=()=>{};beam.renderOrder=2;
  for(const m of [...parts,...axles]){m.castShadow=false;m.receiveShadow=true;g.add(m);}g.add(beam);
  const car={id:++carIds,type,t,g,body,glass,paint,axles,beam,lamps:lights,lane:null,s:0,v:0,vmax:rand(9,12.5),mode:'drive',hp:type==='tram'?220:type==='van'?140:100,x:0,z:0,y:0,yaw:0,pitch:0,off:0,offGoal:0,
   spin:0,wait:0,honk:-9,smokeT:0,fireT:0,burning:false,wreck:false,alarm:false,hero,next:null,inJunction:false,passed:false,age:0,cop:type==='cop'};
  if(kitReady)dressKit(car);
  g.traverse(m=>{if(m.isMesh)m.userData.cityCar=car;});
  root.add(g);cars.push(car);return car;
 }
 let copChrome=null;
 function setLamps(c,on){if(c.kit)c.paint.userData.u.uLamp.value=on?1:0;else if(c.lamps)c.lamps.visible=on;}
 function removeCar(c){unseat(c);phys?.remove(c);root.remove(c.g);c.paint.dispose();const i=cars.indexOf(c);if(i>=0)cars.splice(i,1);junction.delete(c);const k=solids.indexOf(c.solid);if(k>=0){solids.splice(k,1);if(gridReady)markSolid(...c.solid,false);}}

 /* ------------------------------------------------------------ cars: the models (nu-apple-cars.js) */
 // Every car but the tram wears one of nu-apple-cars.js's bodies: real metres, one body and four wheels on one material whose
 // uniforms repaint it, darken it as it is shot and switch its lamps. The plain stand-ins above stay only if that file is missing.
 const KIT_FILES={sedan:['sedan','sedan','suv','hatchback-sports'],muscle:['hatchback-sports','sedan-sports'],vette:['sedan-sports'],coupe:['sedan-sports','hatchback-sports'],van:['van','delivery','van','van','ambulance'],taxi:['taxi'],cop:['police']};
 const KIT_TINT={sedan:1,suv:1,'hatchback-sports':1,'sedan-sports':1,van:1,delivery:1},KIT_PAINT={taxi:0xf2b91b,police:0x0d0e12,ambulance:0xe4e2da};
 const carArt=window.nuAppleCarModels?.(T)||null,kit=carArt?.kit||{},kitReady=!!carArt;
 const kitMaterial=(tint,name)=>carArt.material(tint,{two:name==='police',stripe:name==='ambulance'});
 function dressKit(c){
  if(c.type==='tram')return;// no kit tram: it keeps its own box body
  const name=c.kitName||(c.kitName=c.hero?'sedan-sports':pick(KIT_FILES[c.type]||KIT_FILES.sedan));if(!kit[name])return;
  const info=kit[name].userData.own,old=c.t;
  for(const m of [...c.g.children])if(m!==c.beam&&m.name!=='Nu Apple driver')c.g.remove(m);
  const tint=c.hero?0x08080a:KIT_TINT[name]?c.paint.color.getHex():KIT_PAINT[name];
  c.paint.dispose();const mat=c.paint=kitMaterial(tint,name);
  const v=kit[name].userData.build().clone(true);v.name='Car model ('+name+')';
  const front=[],wheels=[];let body=null;
  v.traverse(o=>{if(o.isMesh){o.material=mat;o.castShadow=false;o.receiveShadow=true;}
   if(o.name==='body')body=o;
   if(/^wheel-(front|back)-(left|right)$/.test(o.name))wheels.push(o);});
  // each wheel in a pivot that carries the steering; the wheel only spins
  for(const o of wheels){const pv=new T.Group();pv.name=o.name+' pivot';pv.position.copy(o.position);o.parent.add(pv);pv.add(o);o.position.set(0,0,0);o.userData.pivot=pv;if(o.name.startsWith('wheel-front'))front.push(pv);}
  if(c.hero)for(const o of wheels){const hub=new T.Mesh(hubGeo,hubMat);const left=o.userData.pivot.position.x>0;hub.position.set(left?.126:-.126,0,0);hub.rotation.y=left?Math.PI/2:-Math.PI/2;o.add(hub);}
  c.g.add(v);
  c.t={...old,L:info.L,W:info.W,wb:info.wb,r:info.r};c.body=body||v;c.glass=new T.Object3D();c.wheels=wheels;c.front=front;c.axles=[];c.kit=v;
  c.seat=info.seat;
  for(const m of c.g.children)if(m.name==='Nu Apple driver')m.position.set(...c.seat);
  if(c.solid){// parked before the kit arrived: its footprint follows the new size
   const k=solids.indexOf(c.solid);if(gridReady)markSolid(...c.solid,false);const y=c.yaw,ns=[c.x,c.z,Math.abs(Math.sin(y))*c.t.L/2+Math.abs(Math.cos(y))*c.t.W/2,Math.abs(Math.cos(y))*c.t.L/2+Math.abs(Math.sin(y))*c.t.W/2];
   if(k>=0)solids[k]=ns;c.solid=ns;if(gridReady)markSolid(...ns,true);}
  {const k=clamp(1-c.hp/(c.type==='van'?140:100),0,1);mat.userData.u.uDirt.value=k*.42;c.shedAt=[.35,.65].filter(t=>t>k);}
  if(c.mode==='parked'||c.wreck)mat.userData.u.uLamp.value=0;
  c.beam.position.z=(info.L-TYPES[c.type].L)/2;
 }
 // our logo rims for the hero car: a disc on the outside of each wheel
 const hubGeo=new T.CircleGeometry(.222,24);
 const hubMat=new T.MeshStandardMaterial({map:canvasTex(128,128,(g)=>{const draw=()=>{g.clearRect(0,0,128,128);g.beginPath();g.arc(64,64,63,0,TAU);g.fillStyle='#c8ccd1';g.fill();g.beginPath();g.arc(64,64,57,0,TAU);g.fillStyle='#0c0c0c';g.fill();
   if(logo.complete&&logo.naturalWidth)g.drawImage(logo,64-54,64-54,108,108);g.beginPath();g.arc(64,64,8,0,TAU);g.fillStyle='#d6dadf';g.fill();};draw();if(!logo.complete)onLogo.push(()=>{draw();hubMat.map.needsUpdate=true;});}),roughness:.4,metalness:.5,transparent:true,alphaTest:.5});
 // bits that come off a shot-up car
 const debris=[];let debrisMat=null;
 function shed(c,at){if(!c.kit||debris.length>14)return;
  const kind=c.wheels.some(w=>w.visible)&&Math.random()<.3?'tire':pick(['door','bumper','door']);const src=kit['debris-'+kind];if(!src)return;
  const d=src.clone(true);d.traverse(o=>{if(o.isMesh){o.material=(debrisMat??=kitMaterial(null));o.raycast=()=>{};}});
  const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),side=Math.random()<.5?-1:1;
  let ox=Math.cos(c.yaw)*side*c.t.W*.55,oz=-Math.sin(c.yaw)*side*c.t.W*.55;
  if(kind==='bumper'){const e=Math.random()<.5?1:-1;ox=fx*e*c.t.L*.5;oz=fz*e*c.t.L*.5;}
  if(kind==='tire'){const w=pick(c.wheels.filter(w=>w.visible));w.visible=false;c.roll=(w.userData.pivot.position.x>0?-1:1)*.07;c.tilt=(w.name.includes('front')?.04:-.04);}
  d.position.set(c.x+ox,c.y+.6,c.z+oz);d.rotation.y=c.yaw;root.add(d);
  const out=Math.hypot(ox,oz)||1;debris.push({d,vx:ox/out*rand(2,5)+(c.vx||0)*.4,vy:rand(3,6),vz:oz/out*rand(2,5),sx:rand(-6,6),sz:rand(-6,6),age:0,rest:false});{const b=debris[debris.length-1];if(phys?.ready)b.ph=phys.debris(d,{...b,kind});}
  sfx('metal-clang',new T.Vector3(c.x,1,c.z),.5);}
 function updateDebris(dt){for(let i=debris.length-1;i>=0;i--){const b=debris[i];b.age+=dt;
  if(b.ph){if(b.age>40){phys.dropDebris(b.ph);root.remove(b.d);debris.splice(i,1);}continue;}// Rapier carries it (city-physics.js)
  if(!b.rest){b.vy-=18*dt;b.d.position.x+=b.vx*dt;b.d.position.y+=b.vy*dt;b.d.position.z+=b.vz*dt;b.d.rotation.x+=b.sx*dt;b.d.rotation.z+=b.sz*dt;
   const gy=groundAt(b.d.position.x,b.d.position.z);if(b.d.position.y<gy+.05){b.d.position.y=gy+.05;if(Math.abs(b.vy)<2.5){b.rest=true;b.d.rotation.x=Math.round(b.d.rotation.x/(Math.PI/2))*Math.PI/2;b.d.rotation.z=Math.round(b.d.rotation.z/(Math.PI/2))*Math.PI/2;}else{b.vy*=-.35;b.vx*=.6;b.vz*=.6;b.sx*=.5;b.sz*=.5;}}}
  if(b.age>40){root.remove(b.d);debris.splice(i,1);}}}

 /* ------------------------------------------------------------ cars: lanes */
 const lanes={};
 function lane(id,pts,{spawn=false,end=false,limit=12}={}){const L={id,pts:pts.map(([x,z])=>({x,z})),next:[],spawn,end,limit,cum:[0]};
  for(let i=1;i<L.pts.length;i++)L.cum.push(L.cum[i-1]+Math.hypot(L.pts[i].x-L.pts[i-1].x,L.pts[i].z-L.pts[i-1].z));L.len=L.cum[L.cum.length-1];return lanes[id]=L;}
 function connect(a,b,id){// a curve across the junction from the end of lane a to the start of lane b
  const A=a.pts[a.pts.length-1],A0=a.pts[a.pts.length-2],B=b.pts[0],B1=b.pts[1];
  const da={x:A.x-A0.x,z:A.z-A0.z},db={x:B1.x-B.x,z:B1.z-B.z},la=Math.hypot(da.x,da.z),lb=Math.hypot(db.x,db.z);da.x/=la;da.z/=la;db.x/=lb;db.z/=lb;
  const cross=da.x*db.z-da.z*db.x;let C;
  if(Math.abs(cross)<.01)C={x:(A.x+B.x)/2,z:(A.z+B.z)/2};
  else{const t=((B.x-A.x)*db.z-(B.z-A.z)*db.x)/cross;C={x:A.x+da.x*t,z:A.z+da.z*t};}
  const pts=[];for(let i=0;i<=10;i++){const t=i/10,u=1-t;pts.push([u*u*A.x+2*u*t*C.x+t*t*B.x,u*u*A.z+2*u*t*C.z+t*t*B.z]);}
  const c=lane(id,pts,{limit:7});c.junction=true;c.from=a;c.next=[b];a.next.push(c);return c;}
 const N=NORTH.z,J=HALF+1.2,SX=SIDE.x;
 // north-west corner: in from the west edge and down the west avenue, or up it and out west
 const E1=lane('E1',[[NORTH.x0,N+LANE],[WEST.x-J,N+LANE]],{spawn:true}),W2=lane('W2',[[WEST.x-J,N-LANE],[NORTH.x0,N-LANE]],{end:true});
 const S1=lane('S1',[[WEST.x+LANE,N-J],[WEST.x+LANE,WEST.z1]],{end:true}),N1=lane('N1',[[WEST.x-LANE,WEST.z1],[WEST.x-LANE,N-J]],{spawn:true});
 // the east boulevard, cut at the side street; round the turning circle by the garden door and back
 const W1=lane('W1',[[NORTH.x1,N-LANE],[SX+J,N-LANE]],{spawn:true}),W1b=lane('W1b',[[SX-J,N-LANE],[BULB.x+5,N-LANE]]);
 const E2a=lane('E2a',[[BULB.x+5,N+LANE],[SX-J,N+LANE]]),E2=lane('E2',[[SX+J,N+LANE],[NORTH.x1,N+LANE]],{end:true});
 const turn=(cx,cz,r,a0,a1,head,tail)=>{const pts=[head];for(let a=a0;a>=a1;a-=15){const q=a*Math.PI/180;pts.push([cx+Math.cos(q)*r,cz+Math.sin(q)*r]);}pts.push(tail);return pts;};
 const U=lane('U',turn(BULB.x,BULB.z,3.6,-20,-320,[BULB.x+5,N-LANE],[BULB.x+5,N+LANE]),{limit:5.5});U.noPass=true;W1b.next.push(U);U.next.push(E2a);
 // the side street: down on its east lane, round the circle, back up on its west lane
 const ZC=SIDE.z+SIDE.r+.8,SD=lane('SD',[[SX+LANE,N-J],[SX+LANE,ZC]],{limit:9}),SUp=lane('SUp',[[SX-LANE,ZC],[SX-LANE,N-J]],{limit:9});
 const UC=lane('UC',turn(SX,SIDE.z,3,62,-242,[SX+LANE,ZC],[SX-LANE,ZC]),{limit:5});UC.noPass=true;SD.next.push(UC);UC.next.push(SUp);
 const C=(a,b)=>connect(a,b,a.id+'>'+b.id);
 const conns=[C(E1,S1),C(N1,W2),C(W1,W1b),C(W1,SD),C(E2a,E2),C(E2a,SD),C(SUp,W1b),C(SUp,E2)];
 for(const a of conns){a.conflicts=new Set();for(const b of conns){if(a===b||a.from===b.from)continue;let near=false;for(const p of a.pts)for(const q of b.pts)if(Math.hypot(p.x-q.x,p.z-q.z)<2.2)near=true;if(near)a.conflicts.add(b);}}
 const junction=new Set();
 const spawnLanes=[E1,W1,N1,W1,E1];
 const roamLanes=[S1,N1,W1b,E2a,SD,SUp,E1,W1,E2];// filled out of sight when the city starts, so the streets are never empty
 // Traffic lights where the side street meets the boulevard: the boulevard and the side street take turns.
 const signals=[];
 function signal(id,x,z,through,side){const ctl={id,x,z,t:Math.random()*20,phase:0,through,side,heads:[]};
  for(const L of through)L.signal={ctl,group:0};for(const L of side)L.signal={ctl,group:1};signals.push(ctl);return ctl;}
 const PHASES=[[0,'green',12],[0,'amber',3],[-1,'red',1.5],[1,'green',7],[1,'amber',3],[-1,'red',1.5]];
 function lightOf(ctl,group){const [g,col]=PHASES[ctl.phase];return g===group?col:'red';}
 function mayGo(L,left,v){const sg=L.signal;if(!sg)return true;const col=lightOf(sg.ctl,sg.group);if(col==='green')return true;if(col==='amber')return v*v/(2*6)>left-1;return false;}
 signal('Observatory corner',SX,N,[W1,E2a],[SUp]);
 // The pole, the soft-edged housing on its white-rimmed backing plate, three hoods and the crossing button: one iron
 // casting and one rim; only the lenses are apart, as they change.
 {const plate=(w,h,d,r,bevel)=>{const q=new T.Shape(),a=w/2,b=h/2;q.moveTo(-a+r,-b);q.lineTo(a-r,-b);q.quadraticCurveTo(a,-b,a,-b+r);q.lineTo(a,b-r);q.quadraticCurveTo(a,b,a-r,b);q.lineTo(-a+r,b);q.quadraticCurveTo(-a,b,-a,b-r);q.lineTo(-a,-b+r);q.quadraticCurveTo(-a,-b,-a+r,-b);return new T.ExtrudeGeometry(q,{depth:d,bevelEnabled:!!bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:5});};
  const LY=i=>3.33-i*.29,ring=(y,z)=>new T.TorusGeometry(.118,.012,6,20).translate(0,y,z);
  const body=cast([new T.LatheGeometry([[.17,0],[.17,.05],[.12,.09],[.105,.42],[.075,.5],[.06,.56],[.052,2.5],[.085,2.53],[.085,2.58],[.05,2.6],[.05,3.5],[.075,3.52],[.05,3.58],[0,3.63]].map(([r,y])=>new T.Vector2(r,y)),14).translate(0,0,-.13),
   plate(.3,.92,.14,.07,.018).translate(0,3.04,-.03),plate(.5,1.16,.012,.1,0).translate(0,3.04,-.06),new T.BoxGeometry(.1,.05,.1).translate(0,2.72,-.08),new T.BoxGeometry(.1,.05,.1).translate(0,3.36,-.08),
   plate(.12,.19,.06,.02,.006).translate(0,1.02,-.08),
   ...[0,1,2].flatMap(i=>[ring(LY(i),.133),new T.CylinderGeometry(.122,.128,.19,18,1,true,Math.PI*.5+.15,Math.PI-.3).rotateX(Math.PI/2).translate(0,LY(i),.22)])]);
  const edge=plate(.52,1.18,.006,.11,0).translate(0,3.04,-.064),lens=new T.SphereGeometry(.22,18,5,0,TAU,0,.5).rotateX(Math.PI/2).translate(0,0,-.193);
  const metal=new T.MeshStandardMaterial({color:0x24282a,metalness:.45,roughness:.55,side:T.DoubleSide}),rim=new T.MeshStandardMaterial({color:0xc9c4b2,roughness:.7});
  const COL={red:0xff2a1a,amber:0xffa21a,green:0x2dff7a};
  for(const ctl of signals){ctl.mats=[0,1].map(()=>({red:new T.MeshBasicMaterial({color:COL.red,toneMapped:false}),amber:new T.MeshBasicMaterial({color:COL.amber,toneMapped:false}),green:new T.MeshBasicMaterial({color:COL.green,toneMapped:false})}));
   for(const [group,list] of [[0,ctl.through],[1,ctl.side]])for(const L of list){const P=L.pts[L.pts.length-1],Q=L.pts[L.pts.length-2],dl=Math.hypot(P.x-Q.x,P.z-Q.z),dx=(P.x-Q.x)/dl,dz=(P.z-Q.z)/dl,ox=-dz,oz=dx;
    const g=new T.Group();g.name='Traffic light ('+ctl.id+')';const off=HALF-LANE+.75;g.position.set(P.x+ox*off-dx*.4,groundAt(P.x,P.z),P.z+oz*off-dz*.4);g.rotation.y=Math.atan2(-dx,-dz);
    g.add(new T.Mesh(body,metal),new T.Mesh(edge,rim));
    ['red','amber','green'].forEach((col,i)=>{const l=new T.Mesh(lens,ctl.mats[group][col]);l.position.set(0,LY(i),.128);l.raycast=()=>{};g.add(l);});
    root.add(g);solids.push([g.position.x,g.position.z,.12,.12]);}}}
 function updateSignals(dt){for(const ctl of signals){ctl.t+=dt;while(ctl.t>PHASES[ctl.phase][2]){ctl.t-=PHASES[ctl.phase][2];ctl.phase=(ctl.phase+1)%PHASES.length;}
  for(const g of [0,1]){const on=lightOf(ctl,g),m=ctl.mats[g];for(const k of ['red','amber','green'])m[k].color.setHex(k===on?(k==='red'?0xff2a1a:k==='amber'?0xffa21a:0x2dff7a):(k==='red'?0x2a0806:k==='amber'?0x2a1a05:0x062a12));}}}
 function sample(L,s,out){s=clamp(s,0,L.len);let i=1;while(i<L.cum.length-1&&L.cum[i]<s)i++;const a=L.pts[i-1],b=L.pts[i],k=(s-L.cum[i-1])/((L.cum[i]-L.cum[i-1])||1);out.x=a.x+(b.x-a.x)*k;out.z=a.z+(b.z-a.z)*k;out.yaw=Math.atan2(b.x-a.x,b.z-a.z);return out;}
 const tmp={x:0,z:0,yaw:0};

 /* ------------------------------------------------------------ people: models */
 const faceTex=canvasTex(128,64,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,128,64);
  g.fillStyle='#1d1310';g.fillRect(15,20,9,6);g.fillRect(40,20,9,6);g.fillStyle='rgba(40,25,20,.85)';g.fillRect(12,14,15,3);g.fillRect(37,14,15,3);
  g.fillStyle='rgba(120,70,60,.45)';g.fillRect(29,26,6,14);g.fillStyle='#5a2a24';g.fillRect(22,46,20,4);g.fillStyle='rgba(0,0,0,.08)';g.fillRect(0,56,64,8);});
 const headGeo=new T.BoxGeometry(.21,.25,.23);{const uv=headGeo.attributes.uv;for(let f=0;f<6;f++)for(let k=0;k<4;k++){const v=f*4+k,u=uv.getX(v),w=uv.getY(v);uv.setXY(v,f===4?u*.5:.75+u*.2,f===4?w:.5);}}
 const pivotTop=(w,h,d)=>{const g=new T.BoxGeometry(w,h,d);g.translate(0,-h/2,0);return g;};
 const bodyMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.82});
 const headMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.75,map:faceTex});
 const MAXP=mobile?14:48;// everyone on the street wears a real body, so the crowd is sized to what the frame can carry
 const PART={
  torso:[new T.BoxGeometry(.38,.5,.21),1],chest:[new T.BoxGeometry(.4,.15,.23),1],pelvis:[new T.BoxGeometry(.37,.2,.22),1],head:[headGeo,1,headMat],
  hair:[new T.BoxGeometry(.225,.07,.245),1],hairBack:[pivotTop(.22,.34,.07),1],
  upperArm:[pivotTop(.1,.3,.11),2],foreArm:[pivotTop(.09,.27,.1),2],hand:[new T.BoxGeometry(.085,.09,.085),2],
  thigh:[pivotTop(.15,.46,.16),2],shin:[pivotTop(.13,.42,.14),2],foot:[new T.BoxGeometry(.12,.07,.25),2],
  stick:[new T.BoxGeometry(.035,1.15,.035),1],cup:[new T.CylinderGeometry(.04,.035,.11,8),1],
 };
 const meshes={};for(const [k,[g,n,mat]] of Object.entries(PART)){const m=new T.InstancedMesh(g,mat||bodyMat,MAXP*n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.count=MAXP*n;m.name='City people: '+k;
  for(let i=0;i<MAXP*n;i++){m.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));m.setColorAt(i,new T.Color(1,1,1));}m.userData.noHit=true;m.raycast=()=>{};meshes[k]=m;root.add(m);
  if(k!=='stick'&&k!=='cup')m.visible=false;}// the old blocky figures are never drawn: only the props they carry (sticks, cups) are
 // Protest signs: one instanced board per design.
 const SIGNS=[
  {id:'praise',draw:(g,w,h)=>{g.fillStyle='#efe9dc';g.fillRect(0,0,w,h);g.font='bold 62px "Comic Sans MS","Chalkboard SE",sans-serif';g.textAlign='center';g.fillStyle='#c41f1f';g.fillText('PRAISE',w/2,86);g.fillStyle='#1f3fb8';g.fillText('GOD!',w/2,160);}},
  {id:'repent',draw:(g,w,h)=>{g.fillStyle='#f4f1e6';g.fillRect(0,0,w,h);g.font='bold 66px Impact,"Arial Black",sans-serif';g.textAlign='center';g.fillStyle='#b01515';g.fillText('REPENT',w/2,84);g.font='bold 30px Impact,"Arial Black",sans-serif';g.fillStyle='#111';g.fillText('JESUS SAVES',w/2,140);}},
  {id:'satan',draw:(g,w,h)=>{g.fillStyle='#fffbe8';g.fillRect(0,0,w,h);g.font='bold 34px "Arial Black",sans-serif';g.textAlign='center';g.fillStyle='#111';g.fillText('JESUS',w/2,56);g.fillStyle='#b81414';g.fillText('DEFEATED',w/2,104);g.fillStyle='#111';g.fillText('SATAN',w/2,152);}},
  {id:'star-pink',hue:'#ff3fa0',bg:['#f7e9a6','#f2a35e']},{id:'star-teal',hue:'#20c5b5',bg:['#1c1946','#3b2d7a']},{id:'star-blue',hue:'#3d7bff',bg:['#f6d8e8','#d9b8f2']},{id:'star-gold',hue:null,bg:['#2a2a2a','#5a5a5a']},
 ];
 const signBoard=new T.BoxGeometry(.72,.52,.025);{const uv=signBoard.attributes.uv;for(let v=0;v<uv.count;v++){const f=v/4|0;if(f!==4&&f!==5)uv.setXY(v,.01,.01);}}
 for(const S of SIGNS){const tex=canvasTex(256,192,(g,w,h)=>{
   if(S.draw)S.draw(g,w,h);else{const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,S.bg[0]);gr.addColorStop(1,S.bg[1]);g.fillStyle=gr;g.fillRect(0,0,w,h);}
   g.strokeStyle='rgba(0,0,0,.25)';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);});
  if(!S.draw){const paint=()=>{const c=tex.image,g=c.getContext('2d');const s=170;const off=document.createElement('canvas');off.width=off.height=s;const og=off.getContext('2d');og.drawImage(logo,0,0,s,s);
    if(S.hue){og.globalCompositeOperation='source-atop';og.globalAlpha=.85;og.fillStyle=S.hue;og.fillRect(0,0,s,s);}g.save();g.translate(128,96);g.rotate(rand(-.5,.5));g.drawImage(off,-s/2,-s/2);g.restore();tex.needsUpdate=true;};
   if(logo.complete&&logo.naturalWidth)paint();else onLogo.push(paint);}
  S.mat=new T.MeshStandardMaterial({map:tex,roughness:.8});S.mesh=new T.InstancedMesh(signBoard,S.mat,24);S.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);S.mesh.frustumCulled=false;S.mesh.userData.noHit=true;S.mesh.raycast=()=>{};
  for(let i=0;i<24;i++)S.mesh.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));S.used=0;root.add(S.mesh);}

 const SKIN=[0xf1c8a6,0xe0ac85,0xc68a62,0x9c6440,0x6e4428,0x4a2c1a,0xf5d6c0],HAIR=[0x14100d,0x2b1c12,0x5a3a1e,0x8a6a3a,0xc9a46a,0x6b2416,0x1a1a1a,0xe8e2d6];
 const SHIRT=[0x2b3a55,0x55302b,0x3b4a2c,0x6b6b6b,0x1e1e22,0x8c7a5a,0x445c78,0x7a2d4a,0xb59b6a,0x3a3a3a,0x9a3b2a,0x2c5f5a,0xd9d4c5];
 const PANTS=[0x1f2a3d,0x2c2c2e,0x3d3326,0x4a5560,0x1a1a1a,0x5c4a36,0x273a52];
 const people=[];let pedIds=0;
 const slots=[];for(let i=MAXP-1;i>=0;i--)slots.push(i);
 function outfit(kind){
  const female=kind==='dancer'?true:kind==='preacher'?false:Math.random()<.48;const skin=pick(SKIN);
  const c={skin,hair:pick(HAIR),top:pick(SHIRT),sleeve:null,pants:pick(PANTS),shoes:pick([0x111111,0x2a1d14,0xdddddd,0x3a2a1a]),chest:null,longHair:female&&Math.random()<.75,bald:false,shortSleeve:Math.random()<.4};
  if(kind==='dancer'){const b=pick([0xe8e4dc,0x111111,0x9fd3e6,0xd94f8a,0xc8b8a8,0x6a1a2a]);Object.assign(c,{top:skin,chest:b,pants:b,legs:skin,shoes:pick([0xe8e4dc,0x111111,0xc02a5a]),shortSleeve:true,longHair:Math.random()<.8});if(Math.random()<.35){c.legs=0x151515;}}
  if(kind==='preacher')Object.assign(c,{top:0xe9e6e0,sleeve:0x151312,chest:null,jacket:0x151312,pants:0x3a5a86,shoes:0x3a2a1a,bald:true,hair:skin,longHair:false,shortSleeve:false});
  if(kind==='believer'){c.top=pick([0x2d3b2a,0x1f2430,0x4a4036,0x2b2b2b,0x5a2a2a,0x3a4a5a]);c.shortSleeve=false;}
  if(kind==='cop')Object.assign(c,{top:0x1e2a44,pants:0x1a2236,shoes:0x0a0a0a,shortSleeve:false,longHair:false,hair:0x14100d});
  c.legs??=c.pants;c.sleeve??=c.shortSleeve?c.skin:c.top;
  return {female,c,scale:female?rand(.9,1):rand(.96,1.08),bulk:female?rand(.86,.96):rand(.98,1.15)};
 }
 function setColors(p){const i=p.slot,c=p.look.c,col=new T.Color();
  const set=(k,idx,hex)=>{meshes[k].setColorAt(idx,col.setHex(hex));meshes[k].instanceColor.needsUpdate=true;};
  set('torso',i,c.jacket&&!p.jacketOpen?c.jacket:c.top);set('chest',i,c.chest??c.jacket??c.top);set('pelvis',i,c.pants);set('head',i,c.skin);set('hair',i,c.hair);set('hairBack',i,c.hair);
  for(const s of [0,1]){set('upperArm',i*2+s,c.jacket||c.top===c.skin?(c.jacket||c.skin):c.top);set('foreArm',i*2+s,c.jacket||c.sleeve);set('hand',i*2+s,c.skin);set('thigh',i*2+s,c.legs);set('shin',i*2+s,c.legs);set('foot',i*2+s,c.shoes);}
  set('stick',i,0x8a6a44);set('cup',i,0xf2efe6);}

 /* ------------------------------------------------------------ people: the walking grid */
 const GX0=-78,GZ0=-111,GW=180,GH=91,cells=new Uint8Array(GW*GH);// 0 blocked, 1 open, 2 road (walkable, avoided), 3 crossing
 const cellOf=(x,z)=>{const gx=Math.floor(x-GX0),gz=Math.floor(z-GZ0);return gx<0||gz<0||gx>=GW||gz>=GH?-1:gx+gz*GW;};
 const cx=i=>GX0+(i%GW)+.5,cz=i=>GZ0+Math.floor(i/GW)+.5;
 let gridReady=false,gridRow=0;const goals={walk:[],side:[],court:[],door:[]};
 const fronts=(layout?.landmarks||[]).map(s=>[s.x,s.z+s.d/2+2.5]);
 function gridStep(rows){// built a few rows per frame so it never lands as one long stall
  const ws=walls(),fp=(layout?.landmarks||[]).map(s=>[s.x,s.z,s.w/2+.4,s.d/2+.4]);
  for(let r=0;r<rows&&gridRow<GH;r++,gridRow++){for(let gx=0;gx<GW;gx++){const i=gx+gridRow*GW,x=cx(i),z=cz(i);let v=1;
    for(const [lx,lz,hw,hd] of fp)if(Math.abs(x-lx)<hw&&Math.abs(z-lz)<hd){v=0;break;}
    if(v)for(const w of ws)if(Math.abs(x-w[0])<w[2]/2+.3&&Math.abs(z-w[1])<w[3]/2+.3){v=0;break;}
    if(v&&(props?.covers?.(x,z,.25)||window.parkourGrips?.onCart?.(x,z,.35)))v=0;
    if(v&&onRoad(x,z))v=onCrossing(x,z)?3:2;
    cells[i]=v;}}
  if(gridRow<GH)return false;
  for(const [x,z,hw,hd] of solids)markSolid(x,z,hw,hd,true);
  for(let i=0;i<cells.length;i++){if(cells[i]!==1)continue;const x=cx(i),z=cz(i);goals.walk.push(i);if(onRoad(x,z,2.2))goals.side.push(i);const r=Math.hypot(x-12,z+62);if(r>11&&r<27)goals.court.push(i);if(fronts.some(([fx,fz])=>Math.abs(fx-x)<3&&Math.abs(fz-z)<2))goals.door.push(i);}
  gridReady=true;return true;
 }
 function markSolid(x,z,hw,hd,on){nav?.solid(x,z,hw,hd,on);for(let gz=Math.floor(z-hd-GZ0-.3);gz<=Math.floor(z+hd-GZ0+.3);gz++)for(let gx=Math.floor(x-hw-GX0-.3);gx<=Math.floor(x+hw-GX0+.3);gx++){if(gx<0||gz<0||gx>=GW||gz>=GH)continue;const i=gx+gz*GW;if(on){if(cells[i]===1)cells[i]=4;}else if(cells[i]===4)cells[i]=1;}}
 const walkable=i=>i>=0&&cells[i]!==0&&cells[i]!==4;
 // Recast/Detour (city-nav.js) takes over routes and steering once its navmesh is built from this grid; until then, or if it
 // cannot load (or ?nav=grid), the A* below does it all. Parked cars reach it through markSolid, wrecks through wrecks().
 const nav=window.createCityNav&&!/[?&]nav=grid\b/.test(globalThis.location?.search||'')?window.createCityNav({GX0,GZ0,GW,GH,cells,mobile,maxAgents:MAXP+4,
  carNear:(x,z)=>cars.some(c=>!c.wreck&&c.mode!=='parked'&&c.v>2&&Math.hypot(c.x-x,c.z-z)<c.v*2.4+4),
  wrecks:()=>cars.filter(c=>c.wreck&&!c.solid&&Math.abs(c.v)<.3&&!c.hopV).map(c=>({id:c.id,x:c.x,z:c.z,hw:c.t.W/2,hd:c.t.L/2,yaw:c.yaw}))}):null;
 const costOf=i=>cells[i]===2?7:1;
 // A* on the grid (octile, no corner cutting), then string-pulled so people walk straight where they can.
 const gScore=new Float32Array(GW*GH),from=new Int32Array(GW*GH),stamp=new Uint32Array(GW*GH),closed=new Uint32Array(GW*GH);let gen=1;
 const heap=[],heapF=[],fOf=new Float32Array(GW*GH);
 function hpush(i){const f=fOf[i];heap.push(i);heapF.push(f);let k=heap.length-1;while(k>0){const p=(k-1)>>1;if(heapF[p]<=f)break;heap[k]=heap[p];heapF[k]=heapF[p];k=p;}heap[k]=i;heapF[k]=f;}
 function hpop(){const top=heap[0],last=heap.pop(),lf=heapF.pop(),n=heap.length;if(n){let k=0;for(;;){const l=k*2+1;if(l>=n)break;const r=l+1,c=r<n&&heapF[r]<heapF[l]?r:l;if(heapF[c]>=lf)break;heap[k]=heap[c];heapF[k]=heapF[c];k=c;}heap[k]=last;heapF[k]=lf;}return top;}
 function findPath(a,b,limit=6000){
  if(!walkable(a)||!walkable(b))return null;gen++;heap.length=0;heapF.length=0;const bx=b%GW,bz=b/GW|0;
  const h=i=>{const dx=Math.abs(i%GW-bx),dz=Math.abs((i/GW|0)-bz);return Math.max(dx,dz)+.414*Math.min(dx,dz);};
  gScore[a]=0;stamp[a]=gen;from[a]=-1;fOf[a]=h(a);hpush(a);let n=0;
  while(heap.length&&n++<limit){const i=hpop();if(i===b)break;if(closed[i]===gen)continue;closed[i]=gen;const x=i%GW,z=i/GW|0;
   for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const nx=x+dx,nz=z+dz;if(nx<0||nz<0||nx>=GW||nz>=GH)continue;const j=nx+nz*GW;if(!walkable(j)||closed[j]===gen)continue;
    if(dx&&dz&&(!walkable(x+dx+z*GW)||!walkable(x+nz*GW)))continue;const g=gScore[i]+(dx&&dz?1.414:1)*costOf(j);
    if(stamp[j]!==gen||g<gScore[j]){stamp[j]=gen;gScore[j]=g;from[j]=i;fOf[j]=g+h(j);hpush(j);}}}
  if(stamp[b]!==gen)return null;const raw=[];for(let i=b;i!==-1;i=from[i])raw.push(i);raw.reverse();
  const road=[0];for(const c of raw)road.push(road[road.length-1]+(cells[c]===2?1:0));
  const out=[];let k=0;while(k<raw.length-1){let far=k+1;for(let j=Math.min(raw.length-1,k+40);j>k+1;j--){if(clearLine(raw[k],raw[j],road[j+1]-road[k]>0)){far=j;break;}}out.push({x:cx(raw[far])+rand(-.3,.3),z:cz(raw[far])+rand(-.3,.3)});k=far;}
  return out;
 }
 function clearLine(a,b,roadOk){let x0=a%GW,z0=a/GW|0;const x1=b%GW,z1=b/GW|0,dx=Math.abs(x1-x0),dz=Math.abs(z1-z0),sx=x0<x1?1:-1,sz=z0<z1?1:-1;let e=dx-dz;
  for(;;){const i=x0+z0*GW;if(!walkable(i)||(!roadOk&&cells[i]===2))return false;if(x0===x1&&z0===z1)return true;const e2=e*2;if(e2>-dz){e-=dz;x0+=sx;}if(e2<dx){e+=dx;z0+=sz;}}}

 /* ------------------------------------------------------------ people: life */
 function freeSlot(){// the farthest walker out of sight gives up their place (officers and carjacked drivers must appear)
  let best=null,bd=-1;for(const p of people){if(p.spot||p.role!=='walker'||p.mode==='arrest')continue;const d=Math.hypot(p.x-viewer.x,p.z-viewer.z);if(d>bd&&!seen(p.x,1,p.z,1.2)){bd=d;best=p;}}
  if(best)freePerson(best);return !!best;}
 function spawnPerson(kind,x,z,extra={}){
  if(!slots.length&&(kind==='cop'||extra.urgent))freeSlot();
  if(!slots.length)return null;const look=seeded(extra.seed,()=>outfit(extra.look||kind));if(extra.female!=null)look.female=extra.female;if(extra.nu)look.female=extra.nu.female;const p={id:'citizen-'+(++pedIds),kind:'civilian',role:kind,res:extra.res??null,seed:extra.seed??null,lookRole:extra.look||null,nu:extra.nu||null,ped:extra.ped||null,slot:slots.pop(),look,x,z,y:0,yaw:extra.yaw??rand(0,TAU),v:0,mode:'idle',t:rand(0,3),
   path:null,pi:0,phase:rand(0,TAU),hp:kind==='cop'?160:70,alive:true,deaths:0,sign:-1,spot:extra.spot||null,calm:0,fly:null,pitch:0,roll:0,lie:0,dead:0,fear:0,flee:null,anim:0,sway:rand(0,TAU),pending:false,wantGoal:true};
  if(extra.sign!=null){const S=SIGNS[extra.sign];S.free??=[];const slot=S.free.length?S.free.pop():S.used<24?S.used++:-1;if(slot>=0){p.sign=extra.sign;p.signSlot=slot;}}
  if(p.spot){p.mode='protest';p.wantGoal=false;}
  setColors(p);people.push(p);return p;
 }
 function freePerson(p){if(p.hand){p.hand=null;window.nuAppleLife?.handover?.release(p.ped||p.res,{dead:!p.alive});}if(p.flyH){phys?.release?.(p.flyH);p.flyH=null;}nav?.drop(p);dropBody(p);hide(p);slots.push(p.slot);if(p.sign>=0)SIGNS[p.sign].free.push(p.signSlot);const i=people.indexOf(p);if(i>=0)people.splice(i,1);}
 const ZERO=new T.Matrix4().makeScale(0,0,0);
 let partList=null;
 // A batch with everyone in it put away (they all have full bodies, or nobody carries a sign) is neither sent nor drawn.
 function sendBatch(m){const a=m.instanceMatrix.array;let any=false;for(let i=0;i<a.length&&!any;i+=16)any=!!(a[i]||a[i+1]||a[i+2]||a[i+5]);if(any||m.visible)m.instanceMatrix.needsUpdate=true;m.visible=any;}
 function hide(p){for(const [k,[,n]] of (partList??=Object.entries(PART)))for(let s=0;s<n;s++)meshes[k].setMatrixAt(p.slot*n+s,ZERO);if(p.sign>=0)SIGNS[p.sign].mesh.setMatrixAt(p.signSlot,ZERO);}
 const pathQueue=[];
 function goBack(p){p.mode='return';p.calm=0;const g=cellOf(p.spot.x,p.spot.z);if(Math.hypot(p.spot.x-p.x,p.spot.z-p.z)<4||g<0||!walkable(g)){p.path=[{x:p.spot.x,z:p.spot.z}];p.pi=0;}else wantPath(p,g);}
 function wantPath(p,goal){if(nav?.ready&&nav.want(p,goal,p.mode==='return'?p.spot:null)){if(p.pending){p.pending=false;const i=pathQueue.indexOf(p);if(i>=0)pathQueue.splice(i,1);}return;}if(p.pending){p.goal=goal;return;}p.pending=true;p.goal=goal;pathQueue.push(p);}
 // Whoever is about lends a hand where something is being built again (nu-apple-ruin.js): crew(id, [{x,z,yaw}...]) sends
 // the nearest calm walkers to stand and work at those places, crew(id, null) lets them go. Frightened ones run, and are
 // replaced once it is quiet; where nobody is about, builders come walking in from out of sight.
 const crews=new Map();let crewT=0;
 function crew(id,spots){for(const s of crews.get(id)||[])s.off=true;crews.delete(id);if(spots)crews.set(id,spots.filter(s=>walkable(cellOf(s.x,s.z))).map(s=>({...s,by:null,since:now})));}
 function sendCrews(){if(!crews.size||now<crewT)return;crewT=now+1.2;for(const spots of crews.values())for(const s of spots){if(s.by&&s.by.crew===s&&s.by.alive&&people.includes(s.by))continue;if(s.by){s.by=null;s.since=now;}let best=null,bd=45;
   for(const p of people){if(p.crew||p.spot||p.bound||p.role!=='walker'||!p.alive||p.fly||p.calm>2||!['idle','walk','res'].includes(p.mode))continue;const d=Math.hypot(p.x-s.x,p.z-s.z);if(d<bd){bd=d;best=p;}}
   if(best){s.by=best;best.crew=s;best.mode='crew';best.path=null;best.asked=0;best.crewClip=null;break;}
   if(now-s.since>5&&Math.hypot(s.x-viewer.x,s.z-viewer.z)<70&&slots.length>1&&people.filter(p=>p.hired&&p.crew).length<(mobile?2:4)){const p=hire(s);if(p){s.by=p;break;}}}}
 function hire(s){for(let k=0;k<30;k++){const i=pick(goals.walk);if(i==null)return null;const x=cx(i),z=cz(i),d=Math.hypot(x-s.x,z-s.z);if(d<12||d>48||Math.hypot(x-viewer.x,z-viewer.z)<(seen(x,1,z,1.2)?45:9))continue;
   const seed=1+Math.floor(Math.random()*9000),female=Math.random()<.35,p=spawnPerson('walker',x,z,{seed,female,nu:farCrowd()?.lookFor(seed,female)});if(p){p.hired=true;p.crew=s;p.mode='crew';p.asked=0;}return p;}return null;}
 function randomGoal(p){const r=Math.random(),list=r<.45?goals.side:r<.7?goals.court:r<.85&&goals.door.length?goals.door:goals.walk;
  for(let k=0;k<6;k++){const i=pick(list);if(i==null)break;const d=Math.hypot(cx(i)-p.x,cz(i)-p.z);if(d>8&&d<70)return i;}return pick(goals.walk);}
 function fleeGoal(p,ox,oz){let best=null,bs=-1e9;const away=Math.atan2(p.x-ox,p.z-oz);
  for(let k=0;k<18;k++){const i=pick(goals.walk);if(i==null)break;const x=cx(i),z=cz(i),d=Math.hypot(x-ox,z-oz),dp=Math.hypot(x-p.x,z-p.z);if(dp<10||dp>60)continue;const a=Math.abs(angleTo(away,Math.atan2(x-p.x,z-p.z)));const s=d-a*12-dp*.2;if(s>bs){bs=s;best=i;}}
  return best;}
 function panic(x,z,radius,{scream=true,cause='shot'}={}){
  for(const p of people){if(!p.alive||p.fly)continue;const d=Math.hypot(p.x-x,p.z-z);if(d>radius)continue;
   p.fear=Math.max(p.fear,1-d/radius*.5);p.calm=rand(14,26);if(p.role==='cop')continue;
   if(p.mode==='flee'&&p.flee&&Math.hypot(p.flee.x-x,p.flee.z-z)<6)continue;
   p.flee={x,z};const cower=d<radius*.6&&Math.random()<.18&&p.mode!=='flee';
   p.mode=cower?'cower':'flee';p.t=cower?rand(1.5,3.5):0;p.path=null;
   if(p.sign>=0)p.dropSign=true;
   if(!cower){const g=fleeGoal(p,x,z);if(g!=null)wantPath(p,g);}
   if(scream&&now-lastScream>.28&&d<radius*.8&&Math.random()<.5){lastScream=now;sfx(p.look.female?'scream-f':'scream-m',new T.Vector3(p.x,1.6,p.z),.55);}}
  for(const c of cars){if(c.wreck||c.mode==='parked'||!c.lane)continue;const d=Math.hypot(c.x-x,c.z-z);if(d<radius*.9){if(c.mode!=='panic'){c.mode='panic';c.vmax=rand(17,22);if(c.v>4)sfx('vice-car-skid',new T.Vector3(c.x,.5,c.z),.45);}c.panicT=rand(8,14);}}
 }
 function kill(p,{dir=null,force=0,up=0,shot=true,blame=true}={}){
  if(!p.alive)return;p.alive=false;p.deaths++;p.hp=0;p.dead=0;p.path=null;p.mode='dead';if(blame){heat+=p.role==='cop'?2:1;dropCash(p.x,p.z,p.role==='cop'?Math.round(rand(60,110)):p.spot?Math.round(rand(5,15)):Math.round(rand(15,50)));}
  if(p.sign>=0)p.dropSign=true;
  if(force>0&&dir){p.fly={vx:dir.x*force,vy:up,vz:dir.z*force,spin:rand(-6,6),tumble:rand(4,9)*(Math.random()<.5?-1:1)};}
  else{p.fallDir=dir?Math.atan2(dir.x,dir.z):p.yaw+Math.PI;p.fall=0;}
  panic(p.x,p.z,shot?32:22,{scream:true});
 }

 /* ------------------------------------------------------------ the scene at the plaza */
 const protest=[],roster=[];
 function enlist(kind,x,z,opts,flags={}){const r={kind,x,z,opts,flags,p:null};roster.push(r);fill(r);}
 function fill(r){const p=spawnPerson(r.kind,r.x,r.z,{...r.opts,spot:{x:r.x,z:r.z,yaw:r.opts.yaw}});if(!p)return;Object.assign(p,r.flags);r.p=p;const i=protest.indexOf(r.old);if(i>=0)protest.splice(i,1);protest.push(p);r.old=p;}
 function stageProtest(){
  placeHero();
  const dancers=[[-71.5,-31],[-70.2,-32.6],[-72.6,-33.2],[-69,-30.6],[-73.6,-31.2],[-70.8,-34.4]].slice(0,mobile?3:6);// phones carry fewer bodies
  dancers.forEach(([x,z],k)=>enlist('dancer',x,z,{yaw:Math.PI/2+rand(-.3,.3),sign:k<4?3+k:null},{dance:true}));
  enlist('preacher',-57.8,-31.2,{yaw:-Math.PI/2},{preach:true,cup:true});
  const believers=[[-56.4,-29.6,0],[-55.6,-31.8,1],[-56.8,-33.4,2],[-54.6,-30.4,0],[-54.2,-32.8,1],[-53.4,-31.4,0],[-58.6,-33.6,1],[-52.8,-29.6,2]].slice(0,mobile?4:8);
  believers.forEach(([x,z,s])=>{if(!blocked(x,z,.2))enlist('believer',x,z,{yaw:-Math.PI/2+rand(-.35,.35),sign:s});});
  // a few onlookers at the edges
  for(const [x,z] of [[-64,-34.6],[-61.5,-35.2],[-66.5,-35.4],[-75.5,-29.4]].slice(0,mobile?1:4)){if(!blocked(x,z,.2))enlist('walker',x,z,{yaw:Math.atan2(PLAZA.x+4-x,-30-z)},{watch:true});}
 }
 let heroCar=null;function placeHero(){heroCar=makeCar('vette',{hero:true});park(heroCar,PLAZA.x+4.2,-29.9,Math.PI/2);}
 function park(c,x,z,yaw){c.mode='parked';c.beam.visible=false;setLamps(c,false);c.x=x;c.z=z;c.yaw=yaw;c.v=0;c.y=groundAt(x,z);c.solid=[x,z,Math.abs(Math.sin(yaw))*c.t.L/2+Math.abs(Math.cos(yaw))*c.t.W/2,Math.abs(Math.cos(yaw))*c.t.L/2+Math.abs(Math.sin(yaw))*c.t.W/2];solids.push(c.solid);if(gridReady)markSolid(...c.solid,true);placeCar(c,0);}
 function stageParking(){for(let x=57;x<=75;x+=5.4){const z=-59;if(blocked(x,z,1.4)||Math.hypot(x-SIDE.x,z-SIDE.z)<SIDE.r+3.5)continue;if(Math.random()<.2)continue;const c=makeCar(pick(['sedan','sedan','muscle','van','taxi']));park(c,x,z+rand(-.2,.2),Math.PI*(Math.random()<.5?0:1)+rand(-.06,.06));}}

 /* ------------------------------------------------------------ traffic */
 const CAR_MAX=mobile?8:18,PED_MAX=mobile?4:26;
 const viewer={x:0,z:0,y:0},frustum=new T.Frustum(),projM=new T.Matrix4(),sph=new T.Sphere();
 function seen(x,y,z,r=3){sph.center.set(x,y,z);sph.radius=r;return frustum.intersectsSphere(sph);}
 function spawnCar(fill=false){
  const roam=fill||Math.random()<.3,L=pick(roam?roamLanes:spawnLanes),s0=roam?rand(4,L.len-8):0;sample(L,s0,tmp);if(cars.some(c=>Math.hypot(c.x-tmp.x,c.z-tmp.z)<14))return;
  const d=Math.hypot(tmp.x-viewer.x,tmp.z-viewer.z);if(d<35||(d<90&&seen(tmp.x,1,tmp.z,4)))return;
  const A=cityAge(),bag=['sedan','sedan','sedan','taxi','muscle','van','sedan','muscle'];if(A.finds.has('coupe'))bag.push('coupe','coupe','vette');
  const tram=A.finds.has('tram')&&cars.filter(c=>c.type==='tram'&&!c.wreck).length<(mobile?1:2)&&Math.random()<.35;
  if(tram&&cars.some(c=>Math.hypot(c.x-tmp.x,c.z-tmp.z)<22))return;
  const type=tram?'tram':pick(bag);
  const c=makeCar(type);if(tram)c.vmax=rand(7,8.5);c.lane=L;c.s=s0;c.v=rand(6,10);if(c.cop){c.vmax=17;c.mode='panic';c.panicT=999;c.siren=0;heat=Math.max(0,heat-3);}
  placeCar(c,0);
 }
 function chooseNext(c){const L=c.lane;if(!L.next.length)return null;return pick(L.next);}
 function placeCar(c,dt){
  if(c.lane){sample(c.lane,c.s,tmp);const r={x:Math.cos(tmp.yaw),z:-Math.sin(tmp.yaw)};c.off+=(c.offGoal-c.off)*Math.min(1,dt*1.6);c.x=tmp.x+r.x*c.off;c.z=tmp.z+r.z*c.off;
   const turn=angleTo(c.yaw,tmp.yaw);c.yaw+=turn*Math.min(1,dt*9+(dt===0?1:0));}
  const t=c.t;if(!phys?.owns(c)){const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),yf=groundAt(c.x+fx*t.wb,c.z+fz*t.wb),yb=groundAt(c.x-fx*t.wb,c.z-fz*t.wb);// a car Rapier carries is posed by it
  c.y=(yf+yb)/2;c.pitch=-Math.atan2(yf-yb,t.wb*2);
  c.g.position.set(c.x,c.y+(c.hop||0),c.z);c.g.rotation.set(c.pitch+(c.tilt||0),c.yaw,c.roll||0,'YXZ');}
  const spin=c.v*dt/t.r;for(const a of c.axles)a.rotation.x+=spin;
  if(c.wheels){for(const w of c.wheels)w.rotation.x+=spin;const st=c.lane?clamp(angleTo(c.yaw,tmp.yaw)*4,-.45,.45):clamp((c.steer||0)*.75,-.5,.5);for(const w of c.front)w.rotation.y=st;}
  if(c.kit&&c.cop){const on=!c.wreck&&(c.mode==='pursuit'||c.mode==='panic'||c.deployed),f=Math.floor(now*7)%2;c.paint.userData.u.uFlash.value.set(on?(f?.15:1.6):1,on?(f?1.6:.15):.4);}
 }
 function obstacleGap(c){// distance to the nearest thing in this car's path, and whether it is a person or you
  const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),half=c.t.L/2;let gap=1e9,who=null;
  const look=(x,z,len,wid,kind,extra=0)=>{const dx=x-c.x,dz=z-c.z,a=dx*fx+dz*fz,l=dx*fz-dz*fx;if(a<0||a>40)return;if(Math.abs(l)>c.t.W/2+wid+(kind==='car'?.1:.35))return;const g=a-half-len-extra;if(g<gap){gap=g;who=kind;}};
  for(const o of cars){if(o===c)continue;
   if((o.wreck||o.mode==='parked')&&c.passing===o)continue;look(o.x,o.z,o.t.L/2,o.t.W/2,o.wreck||o.mode==='parked'?'static':'car');}
  for(const p of people){if(p.dead>3&&!p.fly)continue;look(p.x,p.z,.3,.3,'ped');}
  if(!car)look(you.x,you.z,.35,.35,'you');
  return {gap,who};
 }
 function updateCar(c,dt){
  c.age+=dt;
  if(c.burning){c.fireT-=dt;if(Math.random()<dt*14)puff('fire',c.x+rand(-.4,.4),c.y+1+rand(0,.3),c.z+rand(-.4,.4),{size:rand(.6,1.1),grow:.6,life:rand(.4,.8),vy:rand(1.2,2.2)});if(Math.random()<dt*6)puff('smoke',c.x,c.y+1.6,c.z,{size:1.2,grow:2.5,life:rand(2.5,4),vy:rand(1.6,2.6),vx:rand(-.3,.3)});if(c.fireT<=0&&!c.wreck)explodeCar(c);}
  else if(c.hp<55&&!c.wreck&&Math.random()<dt*4)puff('smoke',c.x+Math.sin(c.yaw)*c.t.L*.35,c.y+1,c.z+Math.cos(c.yaw)*c.t.L*.35,{size:.6,grow:2,life:rand(1.5,2.5),vy:1.4});
  if(c!==car&&phys?.owns(c)){physCar(c,dt);return;}
  if(c.wreck){c.v=Math.max(0,c.v-dt*10);if(c.hopV!=null){c.hopV-=dt*18;c.hop=Math.max(0,(c.hop||0)+c.hopV*dt);if(c.hop===0)c.hopV=null;}if(c.lane)c.s+=c.v*dt;placeCar(c,dt);return;}
  if(c.mode==='parked'){placeCar(c,0);return;}
  if(c===car){if(phys?.ready)placeCar(c,dt);else drive(c,playerInput(),dt);return;}// with Rapier the inputs go in during its step
  if(c.cop&&c.mode!=='loose'){c.siren=(c.siren||0)+dt;if(c.siren>3&&Math.hypot(c.x-viewer.x,c.z-viewer.z)<70){c.siren=0;sfx('vice-police-siren',new T.Vector3(c.x,1,c.z),.5);}}
  if(c.mode==='pursuit'){pursue(c,dt);c.g.visible=Math.hypot(c.x-viewer.x,c.z-viewer.z)<130;return;}
  if(c.mode==='loose'){drive(c,{throttle:0,steer:0,brake:true},dt);if(Math.hypot(c.vx,c.vz)<.15){c.vx=c.vz=0;park(c,c.x,c.z,c.yaw);}return;}
  if(!c.lane){drive(c,{throttle:0,steer:0,brake:true},dt);return;}// off the lanes and nobody at the wheel: it rolls to a stop
  if(c.mode==='panic'){c.panicT-=dt;if(c.panicT<=0){c.mode='drive';c.vmax=rand(9,12.5);}}
  // the crossing ahead: pick it early, wait at the line until no crossing car conflicts with it
  let limit=Math.min(c.vmax,c.lane.limit+(c.mode==='panic'?(c.lane.limit<8?3:7):0)),stopAt=1e9;
  if(!c.lane.junction&&c.lane.next.length){c.next??=chooseNext(c);const left=c.lane.len-c.s;
   if(left<14&&c.next?.junction){const clash=[...junction].some(o=>o!==c&&o.lane?.junction&&c.next.conflicts.has(o.lane))||cars.some(o=>o!==c&&o.id<c.id&&o.lane&&!o.lane.junction&&o.next?.junction&&o.lane.len-o.s<6&&o.v>.3&&c.next.conflicts.has(o.next));/* one already about to cross has it */if(clash&&c.mode!=='panic')stopAt=left-.6;}
   if(left<40&&c.lane.signal&&c.mode!=='panic'&&!mayGo(c.lane,left,c.v))stopAt=Math.min(stopAt,left-.6);}
  const {gap,who}=obstacleGap(c);let blockedBy=gap<9?who:null;
  c.carWait=who==='car'&&c.v<.3&&gap<4?(c.carWait||0)+dt:0;
  // a wreck or parked car in the lane: after a moment, go round it on the other side of the road
  if(blockedBy==='static'&&c.v<1&&!c.lane.noPass){c.wait+=dt;if(c.wait>2.5){c.offGoal=-2.7;const o=cars.find(o=>(o.wreck||o.mode==='parked')&&Math.hypot(o.x-c.x,o.z-c.z)<c.t.L+o.t.L);c.passing=o||null;}}
  else if(c.passing&&Math.hypot(c.passing.x-c.x,c.passing.z-c.z)>c.t.L+4){c.passing=null;c.offGoal=0;}
  let want=limit;
  const room=Math.min(gap-(who==='you'||who==='ped'?2.2:1.6),stopAt);
  if(room<40)want=Math.min(want,Math.sqrt(Math.max(0,2*6*room)));
  if(c.mode==='panic'&&who==='ped'&&gap<6&&c.v>7)want=c.v;// a fleeing driver does not stop for anyone on foot
  const before=c.v;c.v=want>c.v?Math.min(want,c.v+dt*(c.mode==='panic'?5:2.6)):Math.max(want,c.v-dt*9);
  if(before-c.v>dt*8&&before>9&&Math.random()<.3)sfx('vice-car-skid',new T.Vector3(c.x,.5,c.z),.35);
  if((who==='you'||who==='ped')&&gap<8&&c.v<.5){c.wait+=dt;if(c.wait>1.3&&now-c.honk>3.5){c.honk=now;sfx('vice-car-horn',new T.Vector3(c.x,1,c.z),.55);}if(who==='ped'&&c.wait>2.2)nudge(c);}else if(blockedBy!=='static')c.wait=Math.max(0,c.wait-dt);
  // move along the lane, into the next one at its end
  c.s+=c.v*dt;
  while(c.s>c.lane.len){const L=c.lane;if(L.junction)junction.delete(c);
   if(!L.next.length){if(!seen(c.x,1,c.z,3)||Math.hypot(c.x-viewer.x,c.z-viewer.z)>95){removeCar(c);return;}c.s=L.len;c.v=0;break;}
   const nx=L.junction?L.next[0]:(c.next||chooseNext(c));c.s-=L.len;c.lane=nx;c.next=null;if(nx.junction)junction.add(c);}
  knockPeople(c);
  // a passing whoosh close to you
  const dv=Math.hypot(c.x-viewer.x,c.z-viewer.z);if(dv<8&&c.v>7&&!c.passed){c.passed=true;sfx(Math.random()<.3?'vice-muscle-car':'car-pass',new T.Vector3(c.x,.8,c.z),.5);}else if(dv>14)c.passed=false;
  placeCar(c,dt);c.g.visible=Math.hypot(c.x-viewer.x,c.z-viewer.z)<130;
 }
 function damageCar(c,amount,{at=null,blast=false}={}){
  if(c.wreck)return;c.hp-=amount;
  if(c.mode==='parked'&&!c.alarm&&!c.hero){c.alarm=true;sfx('vice-car-alarm',new T.Vector3(c.x,1,c.z),.45);}
  if(c.mode==='drive'&&c.lane){c.mode='panic';c.vmax=rand(17,21);c.panicT=rand(6,10);}
  if(at&&Math.random()<.25)sfx('bullet-hit-glass',at,.4);
  if(c.kit){const max=c.type==='van'?140:100,k=clamp(1-c.hp/max,0,1);c.paint.userData.u.uDirt.value=Math.max(c.paint.userData.u.uDirt.value,k*.42);
   c.shedAt??=[.35,.65];while(c.shedAt.length&&k>=c.shedAt[0]){c.shedAt.shift();shed(c,at);}}
  if(c.hp<=0&&!c.burning){if(blast)explodeCar(c);else{c.burning=true;c.fireT=rand(3.5,6);sfx('fire-whoosh',new T.Vector3(c.x,1,c.z),.5);}}
 }
 function explodeCar(c){
  if(c.wreck)return;c.wreck=true;c.burning=true;c.fireT=rand(14,22);c.hopV=6.5;c.hop=0;c.tilt=rand(-.12,.12);c.roll=rand(-.18,.18);if(c.blame)heat+=2;
  if(c.kit){c.paint.userData.u.uDirt.value=.86;c.paint.userData.u.uOn.value=0;c.paint.userData.u.uLamp.value=0;shed(c);shed(c);}else{c.body.material=burntMat;c.glass.visible=false;setLamps(c,false);}c.beam.visible=false;junction.delete(c);
  const at=new T.Vector3(c.x,c.y+1,c.z);sfx('explosion',at,1);sfx('glass-break',at,.6);
  for(let i=0;i<14;i++)puff('fire',c.x+rand(-1,1),c.y+.8+rand(0,1),c.z+rand(-1,1),{size:rand(1.6,3),grow:1.4,life:rand(.5,1),vx:rand(-3,3),vy:rand(1,5),vz:rand(-3,3)});
  puff('fire',c.x,c.y+1.2,c.z,{size:6,grow:.6,life:.35});
  for(let i=0;i<10;i++)puff('smoke',c.x+rand(-1,1),c.y+1.5,c.z+rand(-1,1),{size:2,grow:3,life:rand(3,5),vx:rand(-1,1),vy:rand(2,4),vz:rand(-1,1)});
  blast(c.x,c.z,6.5,c);
  host().shake?.(at,1.2);
 }
 function blast(x,z,radius,source=null){const blame=source?!!source.blame:true;
  for(const p of people){const d=Math.hypot(p.x-x,p.z-z);if(d>radius*1.5)continue;const dir=new T.Vector3(p.x-x,0,p.z-z).normalize();
   if(d<radius){if(p.alive)kill(p,{dir,force:(1-d/radius)*12+4,up:5+(1-d/radius)*5,shot:false,blame});else if(!p.fly)p.fly={vx:dir.x*6,vy:4,vz:dir.z*6,spin:rand(-5,5),tumble:rand(4,8)};}
   else if(p.alive){p.fly={vx:dir.x*4,vy:2.5,vz:dir.z*4,spin:rand(-3,3),tumble:rand(3,5),getUp:true};}}
  for(const c of cars){if(c===source||c.wreck)continue;const d=Math.hypot(c.x-x,c.z-z);if(d<radius+1.5){if(d<radius*.7)setTimeout(()=>{if(cars.includes(c)&&root.visible){c.blame=c.blame||blame;damageCar(c,999,{blast:true});}},rand(250,700));else{if(blame)c.blame=true;damageCar(c,60);}}}
  if(phys?.ready){for(const c of cars)if(c!==car&&Math.hypot(c.x-x,c.z-z)<radius+1.5)freeCar(c);phys.blast(x,z,radius);}// thrown about for real
  panic(x,z,70,{scream:true,cause:'blast'});
 }

 /* ------------------------------------------------------------ people: update and pose */
 const mRoot=new T.Matrix4(),mA=new T.Matrix4(),mB=new T.Matrix4(),mC=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),v3=new T.Vector3(),one=new T.Vector3(1,1,1),sc=new T.Vector3();
 function local(m,x,y,z,rx=0,ry=0,rz=0,s=1){e.set(rx,ry,rz,'YXZ');q.setFromEuler(e);v3.set(x,y,z);sc.set(s,s,s);return m.compose(v3,q,sc);}
 function put(k,idx,m){meshes[k].setMatrixAt(idx,m);}
 const ring=Array.from({length:40},()=>new T.Matrix4());let ringAt=0;const NM=()=>ring[ringAt++%40];
 // Shouldering through a crowd: brush past someone at a jog and they stagger aside with a grunt and you lose a little
 // pace; hit them at a full sprint and they go down (and get up and leave), and it costs you more of your run.
 function shoulder(a,nx,nz){const sp=host().speed?.()||0;if(sp<2.2||a.fly||a.mode==='arrest'||a.mode==='down'||now-(a.shoved||-9)<1.2)return;a.shoved=now;
  const hard=sp>5.2&&host().knockDown?.()!==false;sfx(a.look?.female?'grunt-effort-f':'grunt-effort-m',new T.Vector3(a.x,1.5,a.z),.4);sfx('cloth-move',new T.Vector3(a.x,1.2,a.z),.5);
  if(hard){a.pitch=a.pitch||0;a.fly={vx:nx*3.4,vz:nz*3.4,vy:2.2,spin:rand(-2,2),tumble:rand(4,6)*(Math.random()<.5?-1:1),getUp:true};a.fear=Math.min(1,(a.fear||0)+.5);}
  else if(!a.dodge)a.dodge={x:nx,z:nz,t:.4,calm:true};
  host().shoulder?.(hard,nx,nz);}
 function separate(){// keep people from walking through each other or you
  for(let i=0;i<people.length;i++){const a=people[i];if(!a.alive||a.fly)continue;
   if(!nav?.ready)for(let j=i+1;j<people.length;j++){const b=people[j];if(!b.alive||b.fly)continue;const dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz;if(d2<.36&&d2>1e-6){const d=Math.sqrt(d2),k=(.6-d)*.5/d;const am=a.mode==='protest'?0:1,bm=b.mode==='protest'?0:1;if(!am&&!bm)continue;a.x-=dx*k*am;a.z-=dz*k*am;b.x+=dx*k*bm;b.z+=dz*k*bm;}}
   if(car)continue;const dx=a.x-you.x,dz=a.z-you.z,d2=dx*dx+dz*dz;if(d2<.5&&d2>1e-6&&viewer.y<a.y+2.4){const d=Math.sqrt(d2),k=(.71-d)/d;if(a.mode!=='protest'||d<.45){a.x+=dx*k;a.z+=dz*k;}a.bumped=now;shoulder(a,dx/d,dz/d);}}
 }
 function stepPerson(p,dt){
  // flying from a car or a blast: arc, tumble, land
  if(p.fly){const f=p.fly;
   // with Rapier the flight is a real body (city-physics.js); it hands back here once they come to rest
   if(phys?.ready&&f.ph===undefined){if(p.flyH)phys.release(p.flyH);p.flyH=f.ph=phys.fling(p,f);}
   if(f.ph){if(!f.ph.done)return;phys.release(f.ph);p.flyH=null;f.ph=false;p.y=0;f.vx=f.vz=0;f.vy=-.1;p.x=clamp(p.x,GX0+1,GX0+GW-1);p.z=clamp(p.z,GZ0+1,GZ0+GH-1.5);}// land inside the walking grid
   f.vy-=dt*14;p.x+=f.vx*dt;p.z+=f.vz*dt;p.y+=f.vy*dt;p.yaw+=f.spin*dt;p.pitch+=f.tumble*dt;
   const ci=cellOf(p.x,p.z);if(ci>=0&&cells[ci]===0){p.x-=f.vx*dt*1.2;p.z-=f.vz*dt*1.2;f.vx*=-.3;f.vz*=-.3;}
   if(p.y<=0&&f.vy<0){p.y=0;if(Math.hypot(f.vx,f.vz)>2.5&&Math.abs(f.vy)>3){f.vy=-f.vy*.25;f.vx*=.5;f.vz*=.5;f.tumble*=.4;sfx('body-fall',new T.Vector3(p.x,0,p.z),.4);}
    else{p.fly=null;const flat=Math.round(p.pitch/Math.PI);p.pitch=0;p.lieSide=Math.abs(flat)%2?1:-1;
     if(f.getUp&&p.alive&&p.hp>0){p.mode='down';p.t=rand(1.2,2);p.lie=1;}else{if(p.alive){kill(p,{shot:false});}p.lie=1;p.fall=1;p.fallDir=p.yaw;bloodPool(p.x,p.z);}}}
   return;}
  if(!p.alive){p.dead+=dt;if(p.fall<1){p.fall=Math.min(1,(p.fall||0)+dt*2.6);if(p.fall>=1&&!p.pooled){p.pooled=true;bloodPool(p.x+Math.sin(p.fallDir)*.6,p.z+Math.cos(p.fallDir)*.6);sfx('body-fall',new T.Vector3(p.x,0,p.z),.45);}}return;}
  if(p.mode==='down'){p.t-=dt;if(p.t<=0&&p.role==='cop'&&stars()>0){p.lie=0;p.mode='arrest';p.repath=0;p.shootT=rand(.6,1.2);return;}if(p.t<=0){p.lie=0;p.mode='flee';const g=fleeGoal(p,p.flee?.x??p.x,p.flee?.z??p.z);if(g!=null)wantPath(p,g);}return;}
  p.calm=Math.max(0,p.calm-dt);p.fear=Math.max(0,p.fear-dt*.05);
  if(p.dodge){const D=p.dodge,sp=D.calm?1.5:5.5;D.t-=dt;const nx=p.x+D.x*sp*dt,nz=p.z+D.z*sp*dt,ni=cellOf(nx,nz);if(ni<0||cells[ni]!==0){p.x=nx;p.z=nz;}p.v=D.calm?1.3:5;p.phase+=dt*(D.calm?4.6:16);
   if(D.t<=0){p.dodge=null;if(p.mode!=='arrest'&&!D.calm){p.flee={x:you.x,z:you.z};p.mode='flee';p.calm=15;const g=fleeGoal(p,you.x,you.z);if(g!=null)wantPath(p,g);}}return;}
  if(p.mode==='arrest'&&arrest(p,dt))return;
  if(p.mode==='cower'){p.t-=dt;if(p.flee)p.yaw+=angleTo(p.yaw,Math.atan2(p.flee.x-p.x,p.flee.z-p.z))*Math.min(1,dt*4);if(p.t<=0){p.mode='flee';const g=fleeGoal(p,p.flee?.x??p.x,p.flee?.z??p.z);if(g!=null)wantPath(p,g);}p.v=0;return;}
  if(p.mode==='crew'){const s=p.crew;if(!s||s.off){p.crew=null;p.mode='idle';p.t=rand(.3,1.5);return;}const d=Math.hypot(s.x-p.x,s.z-p.z);if(d<.7){p.path=null;p.v=Math.max(0,p.v-dt*5);p.yaw+=angleTo(p.yaw,s.yaw)*Math.min(1,dt*4);return;}
   if(!p.path||!p.path[p.pi]){p.path=[{x:s.x,z:s.z}];p.pi=0;if(!p.asked||now-p.asked>4){p.asked=now;const g=cellOf(s.x,s.z);if(walkable(g))wantPath(p,g);}}}
  else if(p.crew){p.crew.by=null;p.crew=null;}// frightened off the job
  if(p.res!=null&&!p.bound&&(p.mode==='idle'||p.mode==='walk'||p.mode==='res')&&resStep(p,dt))return;
  if(p.mode==='protest'){p.v=0;const s=p.spot,d=Math.hypot(s.x-p.x,s.z-p.z);if(d>.6){goBack(p);}else p.yaw+=angleTo(p.yaw,s.yaw)*Math.min(1,dt*3);return;}
  if(p.mode==='idle'){p.v=Math.max(0,p.v-dt*4);p.t-=dt;if(p.spot&&p.calm<=0&&p.t<=0){goBack(p);return;}if(p.t<=0&&gridReady){p.mode='walk';const g=randomGoal(p);if(g!=null)wantPath(p,g);else p.t=2;}return;}
  // walking, running away, or going back to the protest
  const run=p.mode==='flee'||p.mode==='arrest',speed=p.mode==='arrest'?4.5:run?(p.role==='dancer'?3.6:rand(4.2,4.4)):p.calm>0?1.75:p.role==='cop'?1.6:1.35;
  if(!p.path){p.v=Math.max(0,p.v-dt*5);if(!p.pending&&p.mode!=='arrest'){p.t-=dt;if(p.t<-1.5){p.mode='idle';p.t=rand(1,3);}}return;}
  const w=p.path[p.pi];if(!w){p.path=null;if(p.mode==='arrest')return;
   if(p.mode==='flee'){p.mode='idle';p.t=p.spot?Math.max(p.calm,rand(3,6)):rand(3,6);}
   else if(p.mode==='return'){p.mode='protest';p.x=p.spot.x;p.z=p.spot.z;if(p.sign>=0)p.dropSign=false;}
   else if(p.mode!=='crew'){p.mode='idle';p.t=rand(1.5,6);}return;}
  if(nav?.ready&&nav.drive(p,w,dt,speed,run))return;// the crowd steers (city-nav.js); below, the grid's straight-line step
  const dx=w.x-p.x,dz=w.z-p.z,d=Math.hypot(dx,dz);
  if(d<.45){p.pi++;return;}
  const want=Math.atan2(dx,dz);p.yaw+=angleTo(p.yaw,want)*Math.min(1,dt*(run?9:5));
  p.v+=(speed-p.v)*Math.min(1,dt*(run?5:3));
  // step off the kerb only when no car is about to come through
  const nx=p.x+Math.sin(p.yaw)*p.v*dt,nz=p.z+Math.cos(p.yaw)*p.v*dt,ni=cellOf(nx,nz);
  if(!run&&ni>=0&&cells[ni]>=2&&cells[ni]!==4&&cells[cellOf(p.x,p.z)]===1){if(cars.some(c=>!c.wreck&&c.mode!=='parked'&&c.v>2&&Math.hypot(c.x-nx,c.z-nz)<c.v*2.4+4)){p.v=0;return;}}
  if(ni>=0&&!walkable(ni)&&!(p.mode==='return'&&Math.hypot(p.spot.x-nx,p.spot.z-nz)<4)){p.path=null;p.t=0;return;}
  p.x=nx;p.z=nz;
 }
 function posePerson(p){
  ringAt=0;const s=p.look.scale,b=p.look.bulk,i=p.slot,L=p.look;
  // root: standing, or lying where they fell
  let rx=p.pitch,ry=p.yaw,rz=0,y=p.y,low=0;
  if(!p.alive&&!p.fly){const k=p.fall??1,face=Math.sin(p.id.length+p.slot)>0?1:-1;ry=p.fallDir??p.yaw;rx=lerp(0,face*Math.PI/2,k*k);y=lerp(0,.12,k);}
  else if(p.mode==='down'){rx=Math.PI/2*(p.lieSide||1);y=.12;}
  const t=now+p.sway,walk=p.v,ph=p.phase;
  const run=p.mode==='flee'&&walk>2.6,cower=p.mode==='cower';
  if(!p.alive||p.fly||p.mode==='down'){}else if(cower)low=.42;
  else y+=Math.abs(Math.sin(ph))*Math.min(.05,walk*.012);
  local(mRoot,p.x,y-low,p.z,rx,ry,rz,s);
  const A=Math.min(1,walk/(run?4:1.3)),swing=(run?.95:.5)*A,knee=(run?1.4:.75)*A;
  let lean=run?.28:0,legL=-Math.sin(ph)*swing,legR=Math.sin(ph)*swing,kneeL=Math.max(0,Math.sin(ph-1.3))*knee+.05,kneeR=Math.max(0,Math.sin(ph+Math.PI-1.3))*knee+.05;
  let armL=Math.sin(ph)*swing*.85,armR=-Math.sin(ph)*swing*.85,elbowL=run?-1.3:-.15,elbowR=run?-1.3:-.15,armSideL=.08,armSideR=.08,hip=0,twist=0,head=0;
  if(p.fly||!p.alive&&p.fall<1){const f=t*9;legL=Math.sin(f)*.8;legR=Math.sin(f+2)*.8;armL=-2+Math.sin(f*1.3)*1.2;armR=-2+Math.cos(f*1.1)*1.2;armSideL=armSideR=.6;}
  else if(!p.alive){legL=.1;legR=-.15;armL=-.4;armR=-2.6;armSideL=.5;armSideR=.9;kneeL=.3;kneeR=.1;}
  else if(cower){legL=legR=-1.7;kneeL=kneeR=2.4;armL=armR=-2.7;elbowL=elbowR=-2.2;armSideL=armSideR=.35;lean=.5;head=.4;}
  else if(p.mode==='protest'&&walk<.1){
   if(p.dance){hip=Math.sin(t*3.2)*.18;twist=Math.sin(t*1.6)*.25;if(p.sign>=0&&!p.dropSign){armL=armR=-2.75+Math.sin(t*4)*.1;elbowL=elbowR=-.3;armSideL=armSideR=-.12;}else{armL=-2.6+Math.sin(t*3.2)*.4;armR=-.3+Math.sin(t*3.2+1)*.3;armSideR=.4;elbowR=-1.2;}legL=Math.sin(t*3.2)*.12;legR=-legL;kneeL=.15+Math.max(0,Math.sin(t*3.2))*.25;kneeR=.15+Math.max(0,-Math.sin(t*3.2))*.25;}
   else if(p.preach){const g=Math.sin(t*2.3);armR=-1.6-Math.max(0,g)*.9;elbowR=-.3;armSideR=.15;armL=-.6;elbowL=-1.6;armSideL=.1;head=-.1+Math.sin(t*1.7)*.08;twist=Math.sin(t*1.1)*.18;}
   else if(p.sign>=0&&!p.dropSign){const pump=Math.max(0,Math.sin(t*3.6))*.18;armL=armR=-2.7-pump;elbowL=elbowR=-.25;armSideL=armSideR=-.1;head=-.05;}
   else if(p.watch){armL=armR=.05;elbowL=elbowR=-1.5;armSideL=armSideR=.25;head=Math.sin(t*.7)*.2;}
   else{armL=armR=0;}}
  else if(walk<.1){armL=Math.sin(t*1.2)*.04;armR=-armL;head=Math.sin(t*.5)*.25;}
  if(p.mode!=='protest'&&p.sign>=0&&!p.dropSign&&walk>.1&&!run){armR=-2.6;elbowR=-.2;}
  if(p.cup&&!run){elbowL=Math.min(elbowL,-1.5);}
  const aiming=p.aim&&p.alive&&!p.fly&&p.mode==='arrest';if(aiming){armR=-1.55-(p.recoil||0)*.35;elbowR=0;armSideR=-.1;armL=-1.42;elbowL=-.3;armSideL=-.38;}
  const torsoH=.95,chestY=.27;
  // pelvis and legs
  local(mA,0,torsoH,0,0,0,hip*.4,1);mB.multiplyMatrices(mRoot,mA);
  put('pelvis',i,NM().multiplyMatrices(mB,local(mA,0,-.02,0,0,0,0,1).scale(sc.set(b,1,1))));
  for(const [side,leg,kn] of [[0,legL,kneeL],[1,legR,kneeR]]){const sx=side?-.1:.1;const thigh=NM().multiplyMatrices(mB,local(mC,sx*b,-.02,0,leg,0,0,1));put('thigh',i*2+side,thigh);
   const shin=NM().multiplyMatrices(thigh,local(mC,0,-.46,0,kn,0,0,1));put('shin',i*2+side,shin);
   put('foot',i*2+side,NM().multiplyMatrices(shin,local(mC,0,-.45,.05,-kn*.5,0,0,1)));}
  // torso, head, arms
  const torso=NM().multiplyMatrices(mB,local(mA,0,.02,0,lean,twist,-hip*.6,1));
  put('torso',i,NM().multiplyMatrices(torso,local(mA,0,chestY,0,0,0,0,1).scale(sc.set(b,1,b))));
  const showChest=L.c.chest!=null||L.c.jacket;put('chest',i,showChest?NM().multiplyMatrices(torso,local(mA,0,chestY+.12,0,0,0,0,1).scale(sc.set(b*(L.c.jacket?1.04:1),L.c.jacket?3.2:1,b*1.02))):ZERO);
  const headM=NM().multiplyMatrices(torso,local(mA,0,chestY+.4,.01,head,0,0,1));put('head',i,headM);
  put('hair',i,L.c.bald?ZERO:NM().multiplyMatrices(headM,local(mA,0,.14,-.005,0,0,0,1)));
  put('hairBack',i,L.c.longHair?NM().multiplyMatrices(headM,local(mA,0,.12,-.1,0,0,0,1)):ZERO);
  let handR=null;
  for(const [side,arm,elbow,out] of [[0,armL,elbowL,armSideL],[1,armR,elbowR,armSideR]]){const sx=side?-1:1;
   const up=NM().multiplyMatrices(torso,local(mA,sx*.245*b,chestY+.22,0,arm,0,sx*out,1));put('upperArm',i*2+side,up);
   const fore=NM().multiplyMatrices(up,local(mA,0,-.3,0,elbow,0,0,1));put('foreArm',i*2+side,fore);
   const hand=NM().multiplyMatrices(fore,local(mA,0,-.31,0,0,0,0,1));put('hand',i*2+side,hand);if(side===1)handR=hand;if(side===0&&p.cup&&!run)put('cup',i,NM().multiplyMatrices(hand,local(mA,0,-.02,.03,0,0,0,1)));}
  if(!p.cup||run)put('cup',i,ZERO);
  // the sign: held up in both hands at a protest, over the shoulder walking, dropped when they run
  if(p.sign>=0){const S=SIGNS[p.sign];
   if(p.dropSign||!p.alive||p.fly||cower||run){put('stick',i,ZERO);S.mesh.setMatrixAt(p.signSlot,ZERO);}
   else{const raise=p.mode==='protest'?1:0,pump=raise?Math.max(0,Math.sin((now+p.sway)*3.6))*.18:0;
    const at=NM().multiplyMatrices(torso,local(mA,0,chestY+.55+raise*.42+pump,.28,raise?0:.25,0,raise?Math.sin(t*1.3)*.08:0,1));
    put('stick',i,NM().multiplyMatrices(at,local(mB,0,0,0,0,0,0,1)));S.mesh.setMatrixAt(p.signSlot,NM().multiplyMatrices(at,local(mB,0,.62,.02,0,0,0,1)));}}
  else put('stick',i,p.role==='cop'&&p.alive&&!p.fly&&handR?NM().multiplyMatrices(handR,local(mA,0,-.07,.03,0,0,0,1).scale(sc.set(1.5,.17,2.4))):ZERO);
 }

 /* ------------------------------------------------------------ the city's people at large */
 function spawnWalker(far=true){
  if(!gridReady||!goals.walk.length)return;
  for(let k=0;k<10;k++){const i=pick(Math.random()<.6?goals.side:goals.walk);if(i==null)return;const x=cx(i),z=cz(i),d=Math.hypot(x-viewer.x,z-viewer.z);
   if(far&&(d<30||(d<70&&seen(x,1,z,1.2))))continue;const p=spawnPerson('walker',x,z);if(p){p.mode='idle';p.t=rand(0,2);}return;}
 }
 const walkersAlive=()=>people.filter(p=>p.alive&&!p.spot).length;
 // residents: the nearest of the server's people out of doors get a walker each; the rest are nu-apple-life.js's far crowd
 const RES_NEAR=mobile?22:35,resOf=new Map();
 const RES_CLIP={talk:'idleTalk',work:'interact',sit:'sitIdle',sleep:'sitIdle',pray:'crouchIdle',cheer:'cheer',preach:'talk',trick:'interact',beg:'sitIdle',sweep:'interact',call:'wave',fold:'foldArms',dance:'dance',cower:'crouchIdle',clap:'clap'};
 function syncResidents(R){
  // the plaza's preacher is the city's preacher while he preaches (same name, same card); off duty he walks about like anyone
  const full=R.city(),preaching=full?.preacher!=null&&R.at(full.preacher)?.act==='preach',skip=new Set(preaching?[full.preacher]:[]);
  for(const p of protest)if(p.preach){if(preaching){p.res=full.preacher;p.bound=true;}else if(p.bound){p.res=null;p.bound=false;}}
  const want=R.nearest(viewer.x,viewer.z,RES_NEAR,PED_MAX,skip),wanted=new Set(want);resOf.clear();
  for(const p of [...people]){if(p.bound||p.spot||p.crew&&p.res==null)continue;
   if(p.res==null){if(p.role==='walker'&&p.alive&&!p.fly&&p.mode!=='arrest'&&(!seen(p.x,1,p.z,1.2)||Math.hypot(p.x-viewer.x,p.z-viewer.z)>30))freePerson(p);continue;}// the random walkers make way
   resOf.set(p.res,p);hand(p);// (a resident made before the far crowd stood is handed over now, so it never draws them twice)
   if(!p.alive||p.fly)continue;
   if(wanted.has(p.res)){p.leaving=false;continue;}
   if(p.mode==='res'||p.mode==='idle'){const s=R.at(p.res);if(!s){freePerson(p);resOf.delete(p.res);continue;}// indoors: gone from both layers
    // out of reach (or out of sight): fade back into the far crowd, which takes them on from where they are
    if(Math.hypot(p.x-viewer.x,p.z-viewer.z)>RES_NEAR+6||!seen(p.x,1,p.z,1.2))p.leaving=true;}}
  const F=farCrowd();
  for(const id of want){if(resOf.has(id)||slots.length<=(mobile?2:4))continue;const s=R.at(id),who=R.person(id);if(!s||!who)continue;
   const female=who.sex==='f',cop=who.job==='cop';
   const p=spawnPerson('walker',s.x,s.z,{res:id,seed:who.look,female,look:cop?'cop':null,yaw:s.yaw,nu:cop?null:F?.lookFor(who.look??id,female)});if(p){p.mode='res';resOf.set(id,p);hand(p);}}
 }
 // Without a game server: the far crowd's own people. The nearest of them (up to PED_MAX) are adopted as walkers here, in
 // their look, carrying on with what they were doing; out of reach again they fade back to the far crowd where they stand.
 function adoptFar(F){
  let n=0;
  for(const p of [...people]){if(p.spot||p.bound||p.res!=null||p.crew&&!p.ped)continue;
   if(!p.ped){if(p.role==='walker'&&p.alive&&!p.fly&&p.mode!=='arrest'&&(!seen(p.x,1,p.z,1.2)||Math.hypot(p.x-viewer.x,p.z-viewer.z)>30))freePerson(p);continue;}// this layer's own random walkers make way
   n++;if(!p.alive||p.fly||p.mode==='arrest')continue;
   const d=Math.hypot(p.x-viewer.x,p.z-viewer.z);if(d>RES_NEAR+6)p.leaving=true;else if(d<RES_NEAR)p.leaving=false;}
  if(n>=PED_MAX)return;
  for(const ped of F.near(viewer.x,viewer.z,RES_NEAR,PED_MAX-n)){if(slots.length<=(mobile?2:4))break;
   const p=spawnPerson('walker',ped.x,ped.z,{seed:ped.seed,nu:F.lookOf(ped),ped,yaw:ped.yaw});if(!p)break;
   if(ped.state==='flee'||ped.state==='cower'||ped.state==='gawk'){p.flee={x:ped.from?.[0]??ped.x,z:ped.from?.[1]??ped.z};p.calm=rand(8,14);p.fear=.6;
    if(ped.state==='flee'){p.mode='flee';p.v=3;const g=fleeGoal(p,p.flee.x,p.flee.z);if(g!=null)wantPath(p,g);}else{p.mode='cower';p.t=rand(1,2.5);}}
   else if(ped.state==='walk'&&ped.path?.length){const w=ped.path[ped.path.length-1],g=cellOf(w[0],w[1]);if(walkable(g)){p.mode='walk';p.v=Math.min(1.35,Math.hypot(ped.vx||0,ped.vz||0));wantPath(p,g);}else{p.mode='idle';p.t=rand(.5,2);}}
   else{p.mode='idle';p.t=clamp(ped.wait||rand(1,3),.5,8);}
   hand(p);}
 }
 // a resident's step: follow where the server has them, steering round what only this screen has (parked cars, wrecks, you)
 function resStep(p,dt){const R=residents(),s=R&&R.at(p.res);if(!s)return false;
  p.mode='res';p.rpose=s.pose;p.ract=s.act;
  const dx=s.x-p.x,dz=s.z-p.z,d=Math.hypot(dx,dz);
  if(d>14&&!seen(p.x,1,p.z,1.5)){p.x=s.x;p.z=s.z;p.path=null;return true;}// far behind and out of sight: catch up
  if(d<.35&&!p.path){p.v=Math.max(0,p.v-dt*5);p.yaw+=angleTo(p.yaw,s.yaw)*Math.min(1,dt*3);return true;}
  const run=s.run||d>4,speed=run?clamp(2.8+d*.3,2.8,5):clamp(1.3+(d-.8)*.6,.7,2.8);// a slow frame slows this screen's clock: whoever falls behind hurries
  if(!p.path||!p.path[p.pi]||Math.hypot(p.path[p.pi].x-s.x,p.path[p.pi].z-s.z)>1.5){p.path=[{x:s.x,z:s.z}];p.pi=0;}
  const w=p.path[p.pi];
  // this screen's clock stops at 0.05 s a frame, so on a slow frame the server's people would draw away: whoever is behind walks on real time
  const rt=performance.now(),rdt=Math.min(.25,Math.max(dt,(rt-(p.resAt||rt))/1000));p.resAt=rt;if(d>2.5&&rdt>dt*1.3)dt=rdt;
  if(d<=2.5&&nav?.ready&&nav.drive(p,w,dt,speed,run)){if(!p.path||!p.path[p.pi]){p.path=null;p.mode='res';}return true;}
  const wd=Math.hypot(w.x-p.x,w.z-p.z);if(wd<.3){p.path=null;return true;}
  p.yaw+=angleTo(p.yaw,Math.atan2(w.x-p.x,w.z-p.z))*Math.min(1,dt*6);p.v+=(speed-p.v)*Math.min(1,dt*4);
  const nx=p.x+(w.x-p.x)/wd*p.v*dt,nz=p.z+(w.z-p.z)/wd*p.v*dt,ni=cellOf(nx,nz);if(ni<0||walkable(ni)){p.x=nx;p.z=nz;}else p.v=0;
  return true;}

 /* ------------------------------------------------------------ you at the wheel */
 // E next to a car gets you in (a driver in traffic is pulled out and runs), E again gets you out. W/S throttle and
 // reverse, A/D steer, Space the handbrake (the back steps out). Cars hit walls, each other and people; a car taken by
 // force or a run-over pedestrian is a crime like any other. The same arcade physics drives the police cruisers.
 // the camera cannot follow past x -78..101.7 or south of z -111 (garden.js limits), so neither can you at the wheel
 const BOUND={x0:-78,x1:101.5,z0:-110.5,z1:-21.9},DOOR_STRIP=[-2.5,-26,49.5,8.4];
 let car=null,driveLook=0,lookIdle=9,camYaw=0,camAt=null,skidT=0,crashT=0;
 const you={x:0,z:0},carSolids=new Set();
 function driveBlocked(x,z,self){
  if(x<BOUND.x0||x>BOUND.x1||z<BOUND.z0||z>BOUND.z1||inRect(x,z,DOOR_STRIP))return true;
  if(blocked(x,z,0))return true;
  for(const s of solids){if(carSolids.has(s)||s===self?.solid)continue;if(Math.abs(x-s[0])<s[2]&&Math.abs(z-s[1])<s[3])return true;}
  return false;
 }
 function bodyHits(c,x,z,yaw){const fx=Math.sin(yaw),fz=Math.cos(yaw),hl=c.t.L/2,hw=c.t.W/2;
  for(const a of [hl,0,-hl])for(const l of [-hw,hw])if(driveBlocked(x+fx*a+fz*l,z+fz*a-fx*l,c))return true;return false;}
 const topSpeed=c=>c.hero?34:c.type==='muscle'?31:c.type==='van'?21:c.cop?30:26;
 function drive(c,inp,dt){// arcade physics for a car someone is steering (you, a cruiser, or a car rolling free)
  const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),rx=-fz,rz=fx;// forward and right
  let vf=c.vx*fx+c.vz*fz,vr=c.vx*rx+c.vz*rz;const top=topSpeed(c);
  if(inp.throttle>0)vf+=(vf<-.5?20:12*(1-Math.max(0,vf)/top*.75))*inp.throttle*dt;
  else if(inp.throttle<0)vf=Math.max(-9,vf-(vf>.5?20:7)*-inp.throttle*dt);
  else vf-=Math.sign(vf)*Math.min(Math.abs(vf),(1.6+Math.abs(vf)*.06)*dt);
  if(inp.brake)vf-=Math.sign(vf)*Math.min(Math.abs(vf),7*dt);
  vf=Math.min(vf,top);
  const steerMax=lerp(.62,.17,clamp(Math.abs(vf)/top,0,1));c.steer=(c.steer||0)+(inp.steer*steerMax-(c.steer||0))*Math.min(1,dt*7);
  vr*=Math.exp(-(inp.brake?1.1:7.5)*dt);
  c.yaw-=vf/(c.t.wb*2)*Math.tan(c.steer)*(inp.brake?1.45:1)*dt;
  const gx=Math.sin(c.yaw),gz=Math.cos(c.yaw),acc=(vf-(c.lastVf??vf))/(dt||1);c.lastVf=vf;c.vx=gx*vf+(-gz)*vr;c.vz=gz*vf+gx*vr;c.v=vf;c.slip=vr;
  // the body leans out of a turn and dips under braking
  const latG=vf*vf/(c.t.wb*2)*Math.tan(c.steer||0)/9.8;c.roll=lerp(c.roll||0,clamp(latG*.035,-.07,.07),Math.min(1,dt*6));c.tilt=lerp(c.tilt||0,clamp(-acc*.004,-.04,.04),Math.min(1,dt*5));
  // move, sliding along walls where it can
  const nx=c.x+c.vx*dt,nz=c.z+c.vz*dt;let hit=false;
  if(!bodyHits(c,nx,nz,c.yaw)){c.x=nx;c.z=nz;}
  else if(!bodyHits(c,nx,c.z,c.yaw)){c.x=nx;c.vz*=.4;hit=Math.abs(c.vz)>4;}
  else if(!bodyHits(c,c.x,nz,c.yaw)){c.z=nz;c.vx*=.4;hit=Math.abs(c.vx)>4;}
  else{hit=true;const sp=Math.hypot(c.vx,c.vz);if(sp>7)crash(c,(sp-7)*5);c.vx*=-.3;c.vz*=-.3;c.v=c.vx*gx+c.vz*gz;}
  if(bodyHits(c,c.x,c.z,c.yaw)){c.yaw+=c.steer>0?.02:-.02;}// turned into a wall: give the nose back
  if(hit&&now-crashT>.5&&Math.hypot(c.vx,c.vz)>3){crashT=now;sfx('metal-clang',new T.Vector3(c.x,.8,c.z),.4);}
  carContacts(c);
  if(c===car&&Math.abs(vf)>6)scare(c,vf);
  knockPeople(c);
  if(Math.abs(c.slip)>3.5&&Math.abs(vf)>6){if(now-skidT>.45&&c===car){skidT=now;sfx('vice-car-skid',new T.Vector3(c.x,.5,c.z),.4);}if(Math.random()<dt*20)puff('smoke',c.x-gx*c.t.L*.4,c.y+.2,c.z-gz*c.t.L*.4,{size:.5,grow:2.2,life:1.2,vy:.5});}
  placeCar(c,dt);
 }
 function crash(c,amount){if(now-(c.crashAt||-9)<.4)return;c.crashAt=now;sfx('vice-car-crash',new T.Vector3(c.x,.8,c.z),Math.min(1,.4+amount/60));damageCar(c,amount);if(c===car)host().shake?.(new T.Vector3(c.x,1,c.z),Math.min(1.4,amount/25));}
 function carContacts(c){// two cars touching: push apart, trade speed, dent both
  const ca=[-1,0,1].map(k=>({x:c.x+Math.sin(c.yaw)*k*c.t.L*.33,z:c.z+Math.cos(c.yaw)*k*c.t.L*.33}));
  for(const o of cars){if(o===c||phys?.owns(o)||Math.abs(o.x-c.x)>7||Math.abs(o.z-c.z)>7)continue;/* Rapier handles contacts with the cars it carries */const R=c.t.W/2+o.t.W/2+.05;
   for(const p of ca)for(let k=-1;k<=1;k++){const qx=o.x+Math.sin(o.yaw)*k*o.t.L*.33,qz=o.z+Math.cos(o.yaw)*k*o.t.L*.33,dx=p.x-qx,dz=p.z-qz,d=Math.hypot(dx,dz);
    if(d>=R||d<1e-4)continue;const nx=dx/d,nz=dz/d,push=R-d;
    const moving=o.mode==='loose'||o.mode==='pursuit'||o===car;const share=moving?.5:1;
    if(!bodyHits(c,c.x+nx*push*share,c.z+nz*push*share,c.yaw)){c.x+=nx*push*share;c.z+=nz*push*share;}
    const ov=o.vx!=null&&o.lane==null?{x:o.vx,z:o.vz}:{x:Math.sin(o.yaw)*o.v,z:Math.cos(o.yaw)*o.v};
    const rel=(c.vx-ov.x)*nx+(c.vz-ov.z)*nz;if(rel>=0)continue;
    c.vx-=rel*nx*(moving?.6:1.2);c.vz-=rel*nz*(moving?.6:1.2);
    if(o.mode==='parked'&&!o.wreck&&-rel>6)loosen(o);
    if(o.mode==='loose'||o.mode==='pursuit'){o.vx+=rel*nx*.6;o.vz+=rel*nz*.6;}else if(o.lane){o.v=Math.max(0,o.v+rel*.5);o.wait=Math.max(o.wait,1.5);if(o.mode!=='panic'&&!o.wreck){o.mode='panic';o.vmax=rand(14,19);o.panicT=rand(5,8);}}
    if(-rel>5){crash(c,(-rel-5)*4);if(c===car)o.blame=true;if(!o.wreck)damageCar(o,(-rel-5)*4);if(c===car&&o.cop&&!o.wreck)heat+=.4;}
    return;}}
 }
 function loosen(c){// a parked car shoved hard enough rolls free (it parks again where it stops)
  const k=solids.indexOf(c.solid);if(k>=0){solids.splice(k,1);if(gridReady)markSolid(...c.solid,false);}c.solid=null;c.mode='loose';c.vx=c.vx||0;c.vz=c.vz||0;c.lane=null;
 }
 function nudge(c){// someone standing in the road in front of a waiting car steps out of the way (no scream: it is only a horn)
  const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
  for(const p of people){if(!p.alive||p.fly||p.dodge||p.mode==='protest'||p.mode==='arrest'||p.mode==='down')continue;const dx=p.x-c.x,dz=p.z-c.z,a=dx*fx+dz*fz,l=dx*fz-dz*fx;
   if(a<0||a>c.t.L/2+9||Math.abs(l)>c.t.W/2+1)continue;const side=l>=0?1:-1;p.dodge={x:fz*side,z:-fx*side,t:1.8,calm:true};p.yaw=Math.atan2(p.dodge.x,p.dodge.z);if(p.mode==='idle')p.t=0;}
 }
 function scare(c,vf){// someone in your path dives aside (most of them: a few freeze)
  const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),sg=Math.sign(vf),reach=Math.abs(vf)*1.1+3;
  for(const p of people){if(!p.alive||p.fly||p.dodge||p.mode==='down'||p.frozeAt>now-2)continue;const dx=p.x-c.x,dz=p.z-c.z,a=(dx*fx+dz*fz)*sg,l=dx*fz-dz*fx;
   if(a<c.t.L/2||a>reach||Math.abs(l)>c.t.W/2+1.1)continue;
   if(Math.random()<.18){p.frozeAt=now;continue;}
   const side=l>=0?1:-1;p.dodge={x:fz*side,z:-fx*side,t:.5};p.yaw=Math.atan2(p.dodge.x,p.dodge.z);if(p.sign>=0)p.dropSign=true;
   if(now-lastScream>.3){lastScream=now;sfx(p.look.female?'scream-f':'scream-m',new T.Vector3(p.x,1.6,p.z),.5);}}
 }
 function knockPeople(c){
  const sp=Math.abs(c.v);if(sp<2.5)return;const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),sg=Math.sign(c.v);
  for(const p of people){if(p.fly||(!p.alive&&p.dead>1)||(c.cop&&p.role==='cop'))continue;const dx=p.x-c.x,dz=p.z-c.z,a=dx*fx+dz*fz,l=dx*fz-dz*fx;if(Math.abs(a)<c.t.L/2+.25&&Math.abs(l)<c.t.W/2+.25){
   const dir=new T.Vector3(fx*sg+l*.15,0,fz*sg).normalize();sfx('punch-face',new T.Vector3(p.x,1,p.z),.7);sfx('body-fall',new T.Vector3(p.x,0,p.z),.5);
   const was=p.alive;if(sp>5.5||!p.alive)kill(p,{dir,force:sp*.9,up:2+sp*.25,shot:false,blame:c===car||!c.lane&&!c.cop});else{p.fly={vx:dir.x*sp*.8,vy:2.2,vz:dir.z*sp*.8,spin:rand(-3,3),tumble:rand(3,6),getUp:true};p.hp-=25;panic(p.x,p.z,18);}
   if(c===car&&was){heat+=p.role==='cop'?1.5:.3;if(p.res!=null&&!p.bound)resReport(sp>5.5?'runover':'hurt',p.x,p.z,p.res);if(sp>8)host().shake?.(new T.Vector3(c.x,1,c.z),.5);}
   if(c.vx!=null&&c.lane==null){c.vx*=.88;c.vz*=.88;}else c.v*=.85;}}
 }
 function nearestCar(x,z,r=3.4){let best=null,bd=r;for(const c of cars){if(c.wreck||c.burning||c===car)continue;const d=Math.hypot(c.x-x,c.z-z)-c.t.W/2;if(d<bd){bd=d;best=c;}}return best;}
 function enterCar(c){
  if(c.lane){// carjack: the driver gets out and runs
   const side=Math.cos(c.yaw),sx=c.x-side*(c.t.W/2+.7),sz=c.z+Math.sin(c.yaw)*(c.t.W/2+.7);const p=spawnPerson('walker',sx,sz,{urgent:true});if(p){p.flee={x:c.x,z:c.z};p.mode='flee';p.calm=20;const g=fleeGoal(p,c.x,c.z);if(g!=null)wantPath(p,g);sfx(p.look.female?'scream-f':'scream-m',new T.Vector3(sx,1.6,sz),.6);}
   junction.delete(c);c.vx=Math.sin(c.yaw)*c.v;c.vz=Math.cos(c.yaw)*c.v;c.lane=null;heat+=1;panic(c.x,c.z,16,{scream:false});resReport('carjack',c.x,c.z);}
  else{const k=solids.indexOf(c.solid);if(k>=0){solids.splice(k,1);if(gridReady)markSolid(...c.solid,false);}c.solid=null;c.vx=c.vx||0;c.vz=c.vz||0;if(c.cop)heat+=1.5;}
  c.mode='you';c.alarm=true;c.beam.visible=true;setLamps(c,true);car=c;camYaw=c.yaw;driveLook=0;{const cp=cameraOf()?.position;camAt=cp&&cp.z<-22.6&&Math.hypot(cp.x-c.x,cp.z-c.z)<14?{x:cp.x,y:cp.y,z:cp.z}:null;}enterT=0;chaseCamera(0);
  engineSound(true,c);sfx('vice-car-door',new T.Vector3(c.x,1,c.z),.6);setTimeout(()=>sfx(c.type==='muscle'||c.hero?'vice-muscle-car':'car-pass',new T.Vector3(c.x,1,c.z),.5),350);
  return true;
 }
 function exitCar(){
  const c=car;if(!c)return null;car=null;engineSound(false);const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
  let spot=null;for(const [a,l] of [[.3,-1],[.3,1],[-c.t.L/2-1,0],[c.t.L/2+1,0]]){const side=l*(c.t.W/2+.75),x=c.x+fx*a-fz*side,z=c.z+fz*a+fx*side;if(z<-22.6&&!driveBlocked(x,z,c)&&!blocked(x,z,.3)){spot={x,z};break;}}
  spot??={x:c.x-fz*(c.t.W/2+.8),z:Math.min(-22.6,c.z+fx*(c.t.W/2+.8))};
  c.mode=c.wreck?c.mode:'loose';if(!c.wreck){c.beam.visible=false;}sfx('vice-car-door',new T.Vector3(c.x,1,c.z),.6);
  return {x:spot.x,z:spot.z,lx:spot.x+fx*5,lz:spot.z+fz*5};
 }
 function playerInput(){const k=host().keys?.()||new Set(),has=(...a)=>a.some(x=>k.has(x));
  return {throttle:(has('w','arrowup')?1:0)-(has('s','arrowdown')?1:0),steer:(has('d','arrowright')?1:0)-(has('a','arrowleft')?1:0),brake:has('space')};}
 const camPos=new T.Vector3(),camAim=new T.Vector3(),seatAt=new T.Vector3();
 let enterT=9;
 function chaseCamera(dt){
  const c=car;lookIdle+=dt;if(lookIdle>1.4)driveLook*=Math.exp(-dt*2.5);
  const sp=Math.abs(c.v),moveYaw=c.v<-1?c.yaw+Math.PI:c.yaw;camYaw+=angleTo(camYaw,sp>1.5?moveYaw:camYaw)*Math.min(1,dt*(2.5+sp*.12));
  const yaw=camYaw+driveLook,back=6.4+sp*.06,fx=Math.sin(yaw),fz=Math.cos(yaw),gy=groundAt(c.x,c.z);
  let room=back;for(let k=1.5;k<=back;k+=.5){const x=c.x-fx*k,z=c.z-fz*k;if(blocked(x,z,.2)){room=k-.6;break;}}
  const want={x:c.x-fx*room,z:c.z-fz*room,y:gy+2.3+room*.08};
  // never across the garden door (z -21.5): the view would carry you home. Squeezed there, it rises over the car instead.
  const DOOR_Z=-22.6;if(want.z>DOOR_Z){want.y+=(want.z-DOOR_Z)*.7;want.z=DOOR_Z;}
  if(!camAt)camAt={...want};enterT+=dt;// a short swing from your eyes out behind the car as you get in
  const f=Math.min(1,dt*(enterT<.9?3:10));camAt.x+=(want.x-camAt.x)*f;camAt.z+=(want.z-camAt.z)*f;camAt.y+=(want.y-camAt.y)*f;
  camAt.z=Math.min(camAt.z,-22.6);camPos.set(camAt.x,camAt.y,camAt.z);camAim.set(c.x+fx*4,gy+1.1,c.z+fz*4);
 }

 /* ------------------------------------------------------------ real physics (city-physics.js, Rapier) */
 // Loaded once the city is up. Until it is ready (or if it never loads) everything above runs as it always did.
 // With it, your car, parked cars, cars left rolling and wrecks are Rapier bodies; lane traffic and cruisers stay on
 // city-life's own driving and are copied into the physics world each frame.
 function startPhysics(){physTried=true;phys=window.createCityPhysics?.(T,{groundAt,walls,props:()=>props?.props||window.worldPropsLayout?.props||[],statics:()=>solids.filter(s=>!cars.some(c=>c.solid===s)),
  bounds:BOUND,door:DOOR_STRIP,mobile,player:()=>car,input:playerInput,onImpact:physImpact,onRecover:c=>sfx('metal-clang',new T.Vector3(c.x,.6,c.z),.3)})||null;}
 function freeCar(c,hitter=null){// off the lanes for good: physics carries it from here
  if(c===car||!phys?.ready||phys.owns(c))return;if(c.lane||c.mode==='pursuit'){c.vx=Math.sin(c.yaw)*c.v;c.vz=Math.cos(c.yaw)*c.v;}
  junction.delete(c);c.lane=null;c.freed=true;if(c.mode!=='parked')c.mode='loose';phys.free(c,hitter);}
 function physCar(c,dt){// a car Rapier carries that nobody drives: it parks where it comes to rest, and a shove unparks it
  if(c.wreck){c.hopV=null;c.hop=0;if(c.solid)loosen(c);}// physics carries the wreck: no arcade hop, and it no longer blocks the spot it was parked in
  else if(c.mode==='loose'&&phys.resting(c)){park(c,c.x,c.z,c.yaw);c.restAt=now;}else if(c.mode==='parked'&&c.solid&&Math.hypot(c.x-c.solid[0],c.z-c.solid[1])>.5)loosen(c);
  placeCar(c,dt);}
 function physImpact(c,o,dv,edge){// Rapier saw a car's speed change all at once: a crash, against o (a car) or a wall (null)
  if(dv>3&&now-crashT>.35&&(c===car||o===car)){crashT=now;sfx('metal-clang',new T.Vector3(c.x,.8,c.z),Math.min(.8,.25+dv/40));}
  if(dv>8&&!(edge&&!o))crash(c,(dv-8)*4);// the invisible edge of the map stops you without wrecking you
  if(!o)return;
  if(c===car){o.blame=true;if(o.cop&&!o.wreck&&dv>5)heat+=.4;}else if(o===car)c.blame=true;
  if(phys.owns(o))return;// a car physics carries reports its own share
  if(dv>5&&!o.wreck)damageCar(o,(dv-5)*4);
  if(o.lane){o.wait=Math.max(o.wait,1.5);if(!o.wreck&&o.mode!=='panic'){o.mode='panic';o.vmax=rand(14,19);o.panicT=rand(5,8);}}
  if((dv>9&&!o.cop)||o.wreck)freeCar(o,c);// hit hard: it leaves the lanes and tumbles
 }
 function afterPhys(){for(const c of cars){if(!phys.owns(c))continue;const sp=Math.abs(c.v);
  if(c===car&&sp>6)scare(c,c.v);
  if(sp>2.5){const vx=c.vx;knockPeople(c);if(c.vx!==vx)phys.slow(c,.88);}
  if(c===car&&Math.abs(c.slip)>3.5&&sp>6){if(now-skidT>.45){skidT=now;sfx('vice-car-skid',new T.Vector3(c.x,.5,c.z),.4);}if(Math.random()<.33)puff('smoke',c.x-Math.sin(c.yaw)*c.t.L*.4,c.y+.2,c.z-Math.cos(c.yaw)*c.t.L*.4,{size:.5,grow:2.2,life:1.2,vy:.5});}}}

 /* ------------------------------------------------------------ the police */
 // Crimes raise your heat; heat shows as wanted stars. One star sends a cruiser after you, more stars send more. A
 // cruiser rams you while you drive; when you are on foot it pulls up and two officers get out, run at you and shoot.
 // Get out of their sight for a while and the stars fade; die and they forget you.
 const stars=()=>heat<.9?0:Math.min(5,1+Math.floor((heat-.9)/1.6));
 let lastSeen=-99,lastStars=0,radioT=0,lastHeat=0;
 function spawnCruiser(){// on a road out of your sight, as near as that allows
  let best=null,bd=1e9;
  for(const L of Object.values(lanes)){if(L.junction)continue;for(let at=6;at<L.len-4;at+=8){sample(L,at,tmp);const d=Math.hypot(tmp.x-you.x,tmp.z-you.z);
   if(d<42||d>130||(d<95&&seen(tmp.x,1,tmp.z,4)))continue;if(tmp.x<BOUND.x0+4||tmp.x>BOUND.x1-4||tmp.z<BOUND.z0+4)continue;if(cars.some(c=>Math.hypot(c.x-tmp.x,c.z-tmp.z)<8))continue;
   if(d<bd){const to=Math.atan2(you.x-tmp.x,you.z-tmp.z),yaw=Math.abs(angleTo(tmp.yaw,to))<Math.PI/2?tmp.yaw:tmp.yaw+Math.PI;bd=d;best={x:tmp.x,z:tmp.z,yaw};}}}
  if(!best)return null;
  const c=makeCar('cop');c.mode='pursuit';c.x=best.x;c.z=best.z;c.yaw=best.yaw;c.vx=Math.sin(c.yaw)*8;c.vz=Math.cos(c.yaw)*8;c.v=8;c.siren=2.5;c.path=null;c.repath=0;c.stuck=0;c.reverseT=0;c.deployed=false;
  if(bodyHits(c,c.x,c.z,c.yaw)){removeCar(c);return null;}placeCar(c,0);return c;
 }
 function lineClear(x0,z0,x1,z1,self){const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d/2);const px=-(z1-z0)/(d||1),pz=(x1-x0)/(d||1);
  for(let i=1;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;if(driveBlocked(x+px*1.1,z+pz*1.1,self)||driveBlocked(x-px*1.1,z-pz*1.1,self))return false;}return true;}
 function nearWalkable(x,z){let i=cellOf(x,z);if(i>=0&&walkable(i))return i;for(let r=1;r<5;r++)for(const [ox,oz] of [[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,-r],[r,-r],[-r,r]]){i=cellOf(x+ox,z+oz);if(i>=0&&walkable(i))return i;}return -1;}
 // The road network as a small graph (corners, junctions, the edges of the map): the fallback route when the walking grid has no path.
 const RN=[[WEST.x,NORTH.z],[WEST.x,-110],[-78,NORTH.z],[BULB.x,NORTH.z],[SIDE.x,NORTH.z],[SIDE.x,SIDE.z],[101,NORTH.z]].map(([x,z])=>({x,z}));
 const RE=[[0,1],[0,2],[3,4],[4,6],[4,5]];
 const RD=(()=>{const n=RN.length,d=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?0:Infinity));for(const [a,b] of RE){d[a][b]=d[b][a]=Math.hypot(RN[a].x-RN[b].x,RN[a].z-RN[b].z);}
  for(let k=0;k<n;k++)for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(d[i][k]+d[k][j]<d[i][j])d[i][j]=d[i][k]+d[k][j];return d;})();
 function nearestEdge(x,z){let best=null,bd=1e9;for(const [a,b] of RE){const A=RN[a],B=RN[b],vx=B.x-A.x,vz=B.z-A.z,t=clamp(((x-A.x)*vx+(z-A.z)*vz)/(vx*vx+vz*vz),0,1),px=A.x+vx*t,pz=A.z+vz*t,d=Math.hypot(x-px,z-pz);if(d<bd){bd=d;best={a,b,px,pz,d};}}return best;}
 function roadRoute(x,z,tx,tz){const e=nearestEdge(x,z),g=nearestEdge(tx,tz);if(!e||!g)return {x:tx,z:tz};
  if((e.a===g.a&&e.b===g.b)||e.d>9)return e.d>9?{x:e.px,z:e.pz}:{x:tx,z:tz};
  let best=null,bc=1e9;for(const s of [e.a,e.b])for(const f of [g.a,g.b]){const cost=Math.hypot(RN[s].x-x,RN[s].z-z)+RD[s][f]+Math.hypot(RN[f].x-tx,RN[f].z-tz);if(cost<bc){bc=cost;best=s;}}
  if(best==null)return {x:tx,z:tz};// the far side of the garden door: no road joins them
  const n=RN[best];if(Math.hypot(n.x-x,n.z-z)<7){// at the corner: head along the next road toward the goal
   let nb=null,nc=1e9;for(const [a,b] of RE){const o=a===best?b:b===best?a:-1;if(o<0)continue;for(const f of [g.a,g.b]){const cost=RD[best][o]+RD[o][f]+Math.hypot(RN[f].x-tx,RN[f].z-tz);if(cost<nc){nc=cost;nb=o;}}}
   if(g.a===best||g.b===best)return {x:tx,z:tz};if(nb!=null)return RN[nb];}
  return n;}
 function pursue(c,dt){
  const d=Math.hypot(you.x-c.x,you.z-c.z);
  if(c.deployed&&car&&d>25){c.deployed=false;c.bestD=null;c.stallT=0;}// you drove off: the cruiser comes after you again
  // no road brings it closer (you are off among the buildings): once it stops gaining on you, the officers go on foot
  if(d<(c.bestD??1e9)-1.5){c.bestD=d;c.stallT=0;}else c.stallT=(c.stallT||0)+dt;const stalled=!car&&d<70&&c.stallT>4;
  if(c.deployed){drive(c,{throttle:0,steer:0,brake:true},dt);return;}
  if(!car&&(d<15||stalled)&&Math.abs(c.v)<6&&people.filter(p=>p.mode==='arrest'&&p.alive).length<Math.min(4,stars()*2)){// pull up: two officers get out
   drive(c,{throttle:0,steer:0,brake:true},dt);
   if(Math.abs(c.v)<1.5){c.deployed=true;let out=0;const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
    for(const s of [-1,1]){const x=c.x-fz*s*(c.t.W/2+.7),z=c.z+fx*s*(c.t.W/2+.7);if(blocked(x,z,.2))continue;const p=spawnPerson('cop',x,z,{yaw:Math.atan2(you.x-x,you.z-z)});if(p){p.mode='arrest';p.shootT=rand(.8,1.6);p.repath=0;p.calm=0;out++;}}
    if(!out)c.deployed=false;
    sfx('vice-police-megaphone',new T.Vector3(c.x,1.5,c.z),.6);}
   return;}
  // where to: straight at you if the way is clear, otherwise along a walking path round the buildings
  let tx=you.x,tz=you.z;
  c.losT=(c.losT||0)-dt;if(c.losT<=0){c.losT=.25;c.los=d<45&&lineClear(c.x,c.z,tx,tz,c);}
  if(!c.los){c.repath-=dt;
   if(c.repath<=0||!c.path||c.pi>=c.path.length){c.repath=1.2;const a=nearWalkable(c.x,c.z),b=nearWalkable(you.x,you.z);c.path=a>=0&&b>=0?findPath(a,b,9000):null;c.pi=0;}
   if(c.path){while(c.pi<c.path.length-1&&Math.hypot(c.path[c.pi].x-c.x,c.path[c.pi].z-c.z)<3.5)c.pi++;const w=c.path[c.pi];if(w){tx=w.x;tz=w.z;}}
   else{const w=roadRoute(c.x,c.z,you.x,you.z);tx=w.x;tz=w.z;}}// no walking path: follow the roads
  else c.path=null;
  const want=Math.atan2(tx-c.x,tz-c.z),turn=angleTo(c.yaw,want);
  let inp={throttle:Math.abs(turn)>1.1?.45:1,steer:clamp(-turn*2.2,-1,1),brake:Math.abs(turn)>1.4&&Math.abs(c.v)>9};
  if(!car&&d<22)inp.throttle=Math.min(inp.throttle,Math.max(0,(d-12)/10));
  // stuck against something: back out with the wheel the other way
  if(c.reverseT>0){c.reverseT-=dt;inp={throttle:-1,steer:-clamp(-turn*2.2,-1,1),brake:false};}
  else if(Math.abs(c.v)<1.2&&inp.throttle>.3){c.stuck+=dt;if(c.stuck>1.1){c.stuck=0;c.reverseT=1.1;}}else c.stuck=Math.max(0,c.stuck-dt);
  drive(c,inp,dt);
 }
 function copShoot(p){
  const hx=p.x+Math.sin(p.yaw)*.5,hz=p.z+Math.cos(p.yaw)*.5,at=new T.Vector3(hx,1.35,hz);
  sfx('pistol-shot',at,.55);puff('fire',hx,1.35,hz,{size:.35,grow:.4,life:.07});p.recoil=1;
  const d=Math.hypot(you.x-p.x,you.z-p.z),chance=clamp(.42-d*.02-(car?Math.abs(car.v)*.02:0),.08,.38)+stars()*.02;
  if(car){if(Math.random()<.6)damageCar(car,5,{at:new T.Vector3(car.x,1,car.z)});if(Math.random()<chance*.3)host().hurt?.(rand(5,9),at);}
  else if(Math.random()<chance)host().hurt?.(rand(4,7)+stars(),at);
 }
 function arrest(p,dt){// an officer on foot: run at you, stop in range, shoot while they can see you
  const d=Math.hypot(you.x-p.x,you.z-p.z);
  if(stars()===0){p.mode='idle';p.t=rand(1,3);p.aim=false;return true;}
  const i0=cellOf(p.x,p.z),i1=cellOf(you.x,you.z),sees=d<26&&(i0<0||i1<0||clearLine(i0,i1,true));
  if(sees)lastSeen=now;
  p.shootT-=dt;p.recoil=Math.max(0,(p.recoil||0)-dt*6);p.aim=sees&&d<20;
  if(p.aim){p.yaw+=angleTo(p.yaw,Math.atan2(you.x-p.x,you.z-p.z))*Math.min(1,dt*8);if(p.shootT<=0){p.shootT=rand(1,1.7)-stars()*.08;copShoot(p);}}
  const takeIn=stars()<=2&&!car;
  if(takeIn&&d<9){p.path=null;const ux=(you.x-p.x)/(d||1),uz=(you.z-p.z)/(d||1);if(d>1.3){const nx=p.x+ux*2.2*dt,nz=p.z+uz*2.2*dt,ni=cellOf(nx,nz);if(ni<0||walkable(ni)){p.x=nx;p.z=nz;}p.v=2.2;}else p.v=0;p.yaw+=angleTo(p.yaw,Math.atan2(ux,uz))*Math.min(1,dt*8);p.shootT=Math.max(p.shootT,.5);return true;}
  if(p.aim&&d<11&&!takeIn){p.v=Math.max(0,p.v-dt*8);p.path=null;return true;}
  p.repath-=dt;if(p.repath<=0||!p.path){p.repath=1.1;const g=nearWalkable(you.x,you.z);if(g>=0)wantPath(p,g);}
  return false;
 }
 function updatePolice(dt){
  if(heat>lastHeat+.01)lastSeen=now;lastHeat=heat;// a crime: they know where you are
  const s=stars();if(s>lastStars){sfx('vice-stinger-wanted',null,.35);}lastStars=s;
  const cruisers=cars.filter(c=>c.mode==='pursuit'&&!c.wreck);
  for(const c of cruisers)if(Math.hypot(c.x-you.x,c.z-you.z)<40)lastSeen=now;
  for(const p of people)if(p.mode==='arrest'&&p.alive&&Math.hypot(p.x-you.x,p.z-you.z)<40){lastSeen=now;break;}// an officer on foot with eyes on you
  const want=s===0?0:Math.min(mobile?2:3,s>=5?3:s>=3?2:1);
  for(const c of cruisers)if(c.deployed&&Math.hypot(c.x-you.x,c.z-you.z)>70&&!seen(c.x,1,c.z,3))removeCar(c);// left behind
  if(cruisers.filter(c=>!c.deployed).length<want&&cruisers.length<want+(s>=3?1:0)&&Math.random()<dt*.6)spawnCruiser();
  if(s>0){radioT-=dt;if(radioT<=0){radioT=rand(9,15);const c=cruisers[0];if(c&&Math.hypot(c.x-you.x,c.z-you.z)<45)sfx('vice-police-radio',new T.Vector3(c.x,1.2,c.z),.3);}}
  if(s===0)for(const c of cruisers){c.mode='loose';}// the chase is off: the cruiser rolls to a stop and stays
  if(now-lastSeen>12)heat=Math.max(0,heat-dt*.15);
  if(host().dead?.()){heat=0;}
  updateHeli(dt,s);
  hud(s);
 }
 // the wanted stars and the get-in prompt (a button too, for touch screens)
 let hudEl=null,promptEl=null,shownStars=-1,shownPrompt='';
 let hudAt=0,hudWatch=null;
 function hudOff(){for(const el of [hudEl,promptEl,cashPop])if(el){if(el===cashPop)el.style.opacity='0';else el.style.display='none';}shownStars=-1;shownPrompt='';if(engine)engineSound(false);}
 function hud(s){
  if(typeof document==='undefined')return;hudAt=performance.now();
  hudWatch??=setInterval(()=>{if(performance.now()-hudAt>600)hudOff();},500);// the garden stopped calling us (you went home, a tab was hidden)
  if(!hudEl){hudEl=document.createElement('div');hudEl.className='city-wanted';hudEl.setAttribute('aria-live','polite');Object.assign(hudEl.style,{position:'fixed',top:'14px',right:'18px',zIndex:40,font:'700 26px/1 system-ui,sans-serif',letterSpacing:'3px',color:'#f4c430',textShadow:'0 0 2px #000,0 2px 0 #000,2px 0 0 #000,-2px 0 0 #000,0 -2px 0 #000',pointerEvents:'none',display:'none'});document.body.appendChild(hudEl);
   promptEl=document.createElement('button');promptEl.className='city-car-prompt';promptEl.type='button';Object.assign(promptEl.style,{position:'fixed',left:'50%',bottom:'22%',transform:'translateX(-50%)',zIndex:40,font:'600 15px/1 system-ui,sans-serif',color:'#fff',background:'rgba(10,10,14,.72)',border:'1px solid rgba(255,255,255,.35)',borderRadius:'999px',padding:'10px 16px',display:'none',cursor:'pointer'});promptEl.onclick=e=>{e.preventDefault();host().toggleCar?.();};document.body.appendChild(promptEl);}
  if(s!==shownStars){shownStars=s;hudEl.style.display=s?'block':'none';hudEl.textContent='★'.repeat(s)+'☆'.repeat(5-s);hudEl.setAttribute('aria-label',s+' wanted stars');}
  const near=!car&&root.visible?nearestCar(you.x,you.z):null,touch=!!host().touch?.();
  const text=car?(touch?'Get out':'E  Get out'):near?(touch?'Get in':'E  '+(near.lane?'Take the car':'Get in')):'';
  const show=!!text&&(touch||!car||Math.abs(car.v)<1);promptEl.style.bottom=touch?'34%':document.getElementById('btr-caption')?.classList.contains('on')?'calc(17% + 78px)':'22%';// above the touch buttons, and clear of a spoken line
  if(text!==shownPrompt||promptEl.style.display!==(show?'block':'none')){shownPrompt=text;promptEl.textContent=text;promptEl.style.display=show?'block':'none';}
 }

 /* ------------------------------------------------------------ our own characters */
 // The people near you are the game's own characters (GardenCharacter, the same rig and creator the player and the match
 // use), each one a random roll of the character creator: one of the eight base people, every slider and colour, and a
 // body build (slim, average, athletic, heavy, tall, short). Everyone gets one: nobody on the street is a stand-in.
 // Until a body is ready the person is simply not drawn; bodies far away or behind you animate less often. The simulation underneath
 // (paths, panic, hits) does not change: a body only shows what its person is doing, with the shared animation clips.
 const GC=()=>window.GardenCharacter,SCHEMA=()=>window.GardenCharacterSchema;
 const BODY_MAX=MAXP,BODY_NEAR=mobile?44:200,BODY_FAR=mobile?52:BODY_NEAR,bodies=new Map();let bodyT=0;
 // ---- the far crowd's look on a near body (p.nu, from nuAppleLife.handover): the coat, trousers and hood in the shader
 // (character-rocketbox.js look nuCoat), the hat as one instanced draw for everybody, and the cross-dissolve (b.a).
 const FADE=2.5;// per second: 0.4 s from one layer to the other
 let hats=null;const HAT_KINDS=['fedora','bowler','top','cap','cloche','hood','long','short'],HAT_R=.1,HIP_X=.205,HIP_Z=.15;
 function makeHats(F){
  const P=[],N=[],K=[],I=[],prof=F.hats(HAT_R);
  const add=(x,y,z,nx,ny,nz,k)=>{P.push(x,y,z);const l=Math.hypot(nx,ny,nz)||1;N.push(nx/l,ny/l,nz/l);K.push(k);return P.length/3-1;};
  const lathe=(pr,k,R=20)=>{const ring=pr.map(([r,y])=>{const row=[];for(let j=0;j<=R;j++){const a=j/R*TAU,si=Math.sin(a),co=Math.cos(a);row.push(add(si*r,y,co*r,si,.3,co,k));}return row;});
   for(let j=0;j<ring.length-1;j++)for(let i=0;i<R;i++){const a=ring[j][i],b=ring[j+1][i],c=ring[j][i+1],d=ring[j+1][i+1];I.push(a,c,b,c,d,b);}};
  for(const h of ['fedora','bowler','top','cloche','cap'])lathe(prof[h],HAT_KINDS.indexOf(h));
  {const k=3,r=HAT_R,R=8,a0=[],a1=[];for(let j=0;j<=R;j++){const a=(j/R-.5)*2.2,si=Math.sin(a),co=Math.cos(a);a0.push(add(si*r*1.04,-.004,co*r*1.04,0,1,0,k));a1.push(add(si*(r+.02),-.016,co*(r+.075),0,1,0,k));}
   for(let j=0;j<R;j++)I.push(a0[j],a1[j],a0[j+1],a0[j+1],a1[j],a1[j+1]);}
  {const g=new T.SphereGeometry(HAT_R+.035,18,12,Math.PI/2+.95,TAU-1.9,0,Math.PI*.66);g.scale(1,1.12,1.08);g.translate(0,-.045,-.012);// the hood, open at the face
   const gp=g.attributes.position,gn=g.attributes.normal,o=P.length/3;for(let i=0;i<gp.count;i++)add(gp.getX(i),gp.getY(i),gp.getZ(i),gn.getX(i),gn.getY(i),gn.getZ(i),5);for(let i=0;i<g.index.count;i++)I.push(o+g.index.getX(i));g.dispose();}
  // the coat's skirt from the hips (nu-apple-life.js bakes the same rings), long to below the knee or short to the seat
  for(const [k,yb,R,rxb,rzb] of [[6,.33,7,.31,.29],[7,.74,2,HIP_X+.025,HIP_Z+.02]]){const ring=[];
   for(let j=0;j<=R;j++){const t=j/R,e=Math.pow(t,.85),y=1.06+(yb-1.06)*t,rx=HIP_X+(rxb-HIP_X)*e,rz=HIP_Z+(rzb-HIP_Z)*e,row=[];
    for(let i=0;i<=22;i++){const a=i/22*TAU;row.push(add(Math.sin(a)*rx,y,Math.cos(a)*rz,Math.sin(a),.12,Math.cos(a),k));}ring.push(row);}
   for(let j=0;j<R;j++)for(let i=0;i<22;i++){const a=ring[j][i],b=ring[j+1][i],c=ring[j][i+1],d=ring[j+1][i+1];I.push(a,b,c,c,b,d);}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));geo.setAttribute('aKind',new T.Float32BufferAttribute(K,1));geo.setIndex(I);
  const nuHat=new T.InstancedBufferAttribute(new Float32Array(BODY_MAX*4),2);nuHat.setUsage(T.DynamicDrawUsage);geo.setAttribute('nuHat',nuHat);
  const mat=new T.MeshStandardMaterial({roughness:.86,metalness:0,side:T.DoubleSide});
  mat.onBeforeCompile=sh=>{sh.vertexShader='attribute float aKind;attribute vec2 nuHat;varying float vNuA;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvNuA=nuHat.y;if(abs(aKind-nuHat.x)>.5)transformed=vec3(0.);');
   sh.fragmentShader='varying float vNuA;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n{float nuH=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(vNuA<.999&&nuH>=vNuA)discard;}');};
  mat.customProgramCacheKey=()=>'nu-apple-near-hats';
  const m=new T.InstancedMesh(geo,mat,BODY_MAX*2);m.name='Nu Apple hats and skirts (near)';m.count=0;m.frustumCulled=false;m.castShadow=false;m.userData.noHit=true;m.raycast=()=>{};m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(let i=0;i<BODY_MAX*2;i++)m.setColorAt(i,new T.Color(1,1,1));root.add(m);return {m,nuHat,n:0};
 }
 const hatM=new T.Matrix4(),hatS=new T.Matrix4();
 // The coats, hats and skirts have shaders of their own, seven of them, and the first person near enough to wear one had them all
 // compiled in that frame (over 100 ms on a phone). They are made ready off to the side; until then nobody hands over to a body
 // and the far crowd goes on drawing them.
 let coats=null;
 function readyCoats(b){
  if(coats)return;const S=window.breakThyRuleShowroom,r=S?.renderer?.(),sc=S?.scene?.(),cam=cameraOf(),F=farCrowd();coats={ready:!r?.compileAsync||!sc||!cam};if(coats.ready)return;
  const done=()=>{coats.ready=true;};
  try{const list=[b.g];if(F){hats??=makeHats(F);list.push(hats.m);}
   Promise.all(list.map(o=>r.compileAsync(o,cam,sc))).then(done,done);setTimeout(done,5000);}catch{done();}
 }
 function dress(b){// the coat and trousers ride on the body's own geometry, which is new whenever the body is (re)built
  const p=b.p,m=b.model.root.children.find(c=>c.isSkinnedMesh);if(!p.nu||!m||b.dressed===m.geometry)return;
  const c=new T.Color(p.nu.coat),l=new T.Color(p.nu.legs);
  b.coatA=new T.InstancedBufferAttribute(new Float32Array([c.r,c.g,c.b,(p.nu.long?1:0)+(p.nu.hood?2:0)+(p.nu.hat?(farCrowd()?.heads?.[p.nu.id]?.line||0)/10:0)]),4);b.legsA=new T.InstancedBufferAttribute(new Float32Array([l.r,l.g,l.b,b.a]),4);
  m.geometry.setAttribute('nuCoat',b.coatA);m.geometry.setAttribute('nuLegs',b.legsA);b.dressed=m.geometry;
  const S=window.breakThyRuleShowroom,sc=S?.scene?.();if(sc)m.onBeforeRender(S.renderer?.(),sc);// straight into its night materials: a body starts in the day ones, with shaders of their own, and changes over once drawn
  readyCoats(b);}
 // one hand-over step for a person shared with the far crowd: fade the body in (or out when leaving), tell the far crowd
 // where they are and how whole the body is, put the hat on; true when they have gone back to the far crowd
 function nuStep(p,b,dt){
  if(p.leaving&&!p.alive)p.leaving=false;
  if(b){const wait=!!b.dressed&&!coats?.ready;b.g.visible=!wait;if(wait)dt=0;b.a=clamp((b.a??0)+(p.leaving?-dt:dt)*FADE,0,1);if(b.legsA&&b.legsA.array[3]!==b.a){b.legsA.array[3]=b.a;b.legsA.needsUpdate=true;}}
  const a=b?b.a:0;if(p.leaving&&a<=0){freePerson(p);return true;}
  const h=p.hand;h.x=p.x;h.z=p.z;h.yaw=p.yaw;h.v=p.alive&&!p.fly?p.v:0;h.run=p.mode==='flee'||p.mode==='arrest';h.a=a;
  return false;}
 function nuHat(p,b){// after the body is posed this frame: the hat (or hood) on the head bone, the coat's skirt on the hips
  const nu=p.nu,a=b.a,by=b.model?.byName||{},hb=by.head,rb=by.root,F=nu&&a>0&&hb&&rb?farCrowd():null,hd=F?.heads?.[nu.id];if(!hd)return;
  hats??=makeHats(F);if(hats.n>BODY_MAX*2-2)return;
  const put=(kind,bone,x,y,z,sx,sy,sz,c)=>{const i=hats.n++;hatM.multiplyMatrices(bone.matrixWorld,hatS.makeTranslation(x,y,z)).multiply(hatS.makeScale(sx,sy,sz));hats.m.setMatrixAt(i,hatM);hats.m.setColorAt(i,col.set(c));hats.nuHat.array[i*2]=kind;hats.nuHat.array[i*2+1]=a;};
  hb.updateWorldMatrix(true,false);
  if(nu.hat||nu.hood){const s=nu.hood?1:hd.r/HAT_R,sz=nu.hood?1:hd.rz/HAT_R;put(nu.hood?5:HAT_KINDS.indexOf(nu.hat),hb,hd.x,hd.y,hd.z,s,1,sz,nu.hood?nu.coat:nu.hatC);}
  const h=hd.hip;if(h)put(nu.long?6:7,rb,h.x,h.y,h.z,h.rx/HIP_X,1,h.rz/HIP_Z,nu.coat);}
 const col=new T.Color();
 function hand(p){const F=farCrowd();if(!F||p.hand)return;p.hand={x:p.x,z:p.z,yaw:p.yaw,v:0,run:false,a:0};F.hold(p.ped||p.res,p.hand);}
 const WOMEN=['riviera','marina','garden','sunset'],MEN=['boulevard','harbor','midnight','coast'];
 const BUILDS={// height (cm), weight (kg) and the creator's body sliders
  slim:{n:3,h:[166,186],w:[52,64],build:[.1,.3],shoulders:[.86,.98],waist:[.78,.9],hips:[.85,1]},
  average:{n:4,h:[166,184],w:[64,80],build:[.3,.5],shoulders:[.95,1.05],waist:[.92,1.05],hips:[.95,1.05]},
  athletic:{n:3,h:[172,192],w:[72,90],build:[.7,.95],shoulders:[1.1,1.25],waist:[.82,.95],hips:[.9,1]},
  heavy:{n:2,h:[164,186],w:[95,125],build:[.3,.55],shoulders:[1,1.15],waist:[1.15,1.3],hips:[1.1,1.3]},
  tall:{n:1,h:[190,202],w:[72,92],build:[.35,.6],shoulders:[1,1.12],waist:[.9,1],hips:[.95,1.05]},
  short:{n:1,h:[150,162],w:[50,68],build:[.25,.5],shoulders:[.9,1],waist:[.9,1.05],hips:[.95,1.1]}};
 const buildBag=Object.entries(BUILDS).flatMap(([k,v])=>Array(v.n).fill(k));
 const lum=h=>{const c=parseInt(String(h).slice(1),16);return ((c>>16)&255)*.3+((c>>8)&255)*.59+(c&255)*.11;};
 const darkest=k=>{const sw=SCHEMA()?.colors?.[k]?.swatches;return sw?.length?[...sw].sort((a,b)=>lum(a)-lum(b))[0]:undefined;};
 const lightest=k=>{const sw=SCHEMA()?.colors?.[k]?.swatches;return sw?.length?[...sw].sort((a,b)=>lum(b)-lum(a))[0]:undefined;};
 function citizenLook(p){
  const s=SCHEMA(),a={},female=p.look.female,role=p.lookRole||p.role;
  if(s){for(const [k,v] of Object.entries(s.numbers||{}))a[k]=rand(v.min,v.max);for(const [k,v] of Object.entries(s.colors||{}))a[k]=pick(v.swatches||[v.default]);for(const [k,v] of Object.entries(s.choices||{}))a[k]=pick(Object.keys(v.options));
   // faces stay inside the middle of each slider: the ends are for people making a caricature on purpose
   for(const k of ['faceWidth','faceHeight','jawWidth','chinLength','cheekWidth','eyeSpacing','eyeSize','noseWidth','noseLength','mouthWidth','browHeight','lipFullness','browWeight'])if(s.numbers?.[k]){const v=s.numbers[k];a[k]=lerp(v.min,v.max,rand(.3,.7));}}
  a.character=pick(female?WOMEN:MEN);
  const B=BUILDS[role==='dancer'?pick(['slim','athletic','average']):role==='cop'?pick(['athletic','average','heavy']):pick(buildBag)];
  a.height=rand(...B.h)-(female?9:0);a.weight=rand(...B.w)-(female?8:0);a.build=rand(...B.build);a.shoulders=rand(...B.shoulders)*(female?.94:1);a.waist=rand(...B.waist);a.hips=rand(...B.hips)*(female?1.06:1);
  a.age=rand(0,.75);a.legLength=rand(.96,1.04);
  a.hairStyle=female?pick(['bob','long','bun','ponytail','curls','locs','side']):pick(['none','crop','crop','side','slick','quiff','curls','locs']);
  a.facialHair=female?'none':pick(['none','none','mustache','beard']);a.eyewear=Math.random()<.15?pick(['aviators','wayfarers']):'none';
  if(role==='dancer'){a.outfit='sleeveless';a.hairStyle=pick(['long','ponytail','curls']);a.age=rand(0,.3);}
  if(role==='preacher'){a.hairStyle='none';a.facialHair='none';a.outfit='longsleeve';a.shirtColor=darkest('shirtColor');a.age=rand(.35,.6);a.weight=rand(84,100);}
  if(role==='believer'){a.outfit=pick(['tee','longsleeve','resort']);a.shirtColor=lightest('shirtColor')??a.shirtColor;}
  // residents dress for the city's age: plain and dark in the gaslight years, sharp once tailoring is found, loud in the bright nights
  if(p.res!=null&&role!=='cop'&&role!=='preacher'){const A=cityAge();
   if(A.era===0&&Math.random()<.6){a.outfit='longsleeve';a.shirtColor=darkest('shirtColor')??a.shirtColor;}
   if(A.finds.has('tailoring')&&Math.random()<.55){a.outfit='longsleeve';a.shirtColor=Math.random()<.5?darkest('shirtColor')??a.shirtColor:lightest('shirtColor')??a.shirtColor;a.pantsColor=darkest('pantsColor')??a.pantsColor;if(!female&&Math.random()<.45)a.hairStyle='slick';if(Math.random()<.3)a.eyewear=pick(['aviators','wayfarers']);}
   if(A.era>=4&&Math.random()<.35)a.outfit='resort';}
  if(role==='cop'){a.outfit='longsleeve';a.shirtColor=darkest('shirtColor');a.pantsColor=darkest('pantsColor');a.hairStyle=female?'bun':'crop';a.facialHair='none';a.eyewear=Math.random()<.3?'aviators':'none';}
  // one of the far crowd's people: their base person, height and night clothes (the sliders still make them their own)
  if(p.nu){a.character=p.nu.id;a.height=175*p.nu.scale;a.look='nuCoat';}
  p.look.scale=a.height/175;// the hit capsule follows the body
  return a;
 }
 function addBody(p){
  let model=null;try{model=GC().create(T,p.cLook??=seeded(p.seed,()=>citizenLook(p)));}catch{return null;}
  const g=new T.Group();g.name='Nu Apple citizen';g.add(model.root);root.add(g);
  model.root.traverse(n=>{n.userData.noHit=true;n.castShadow=false;if(n.isMesh)n.raycast=()=>{};});
  const b={p,g,model,clip:null,tick:Math.random()*4|0,a:p.nu&&(p.ped||p.res!=null)?0:1};bodies.set(p,b);hide(p);dress(b);return b;
 }
 function dropBody(p){const b=bodies.get(p);if(!b)return;bodies.delete(p);try{GC().dispose(b.model);}catch{}root.remove(b.g);}
 function assignBodies(dt){
  bodyT-=dt;if(bodyT>0||!GC()?.create)return;bodyT=mobile?.25:.12;
  // nearest first, but people in view count as half as far, so the slots go to who you can see
  const list=people.map(p=>{const d=Math.hypot(p.x-viewer.x,p.z-viewer.z);return [p,d,d*(seen(p.x,1,p.z,1)?1:2.2)+(p.alive?0:12)];}).sort((a,b)=>a[2]-b[2]);
  const want=new Set();for(const [p,d] of list){if(want.size>=BODY_MAX)break;if(d<(bodies.has(p)?BODY_FAR:BODY_NEAR)-(mobile?6*(window.edenShed||0):0))want.add(p);}
  for(const p of [...bodies.keys()])if(!want.has(p))dropBody(p);
  let made=0;for(const p of want)if(!bodies.has(p)&&made<(mobile?1:2)){if(addBody(p))made++;}
 }
 function bodyClip(p){// what the body should be doing besides walking: {id, hold, mask}
  if(p.fly||p.mode==='down')return {id:'knockback',hold:true};
  if(!p.alive)return {id:p.deathClip??=pick(['death','deathB']),hold:true};
  if(p.dodge)return null;
  if(p.mode==='cower')return {id:'crouchIdle'};
  if(p.mode==='arrest'&&p.aim)return {id:p.recoil>.5?'pistolShoot':'pistolAim',mask:'upper'};
  if(p.mode==='protest'&&p.v<.1){
   if(p.dance)return {id:p.danceClip??=pick(['dance','danceCool'])};
   if(p.preach)return {id:'talk'};
   if(p.sign>=0&&!p.dropSign)return {id:'cheer'};
   if(p.watch)return {id:p.watchClip??=pick(['foldArms','lookAround','clap'])};
   return {id:'idleTalk'};}
  if(p.mode==='crew'&&p.v<.15)return {id:p.crewClip??=pick(['interact','interact','lookAround'])};
  if(p.mode==='res'&&p.v<.15&&RES_CLIP[p.rpose])return {id:RES_CLIP[p.rpose]};
  return null;
 }
 const wL=new T.Vector3(),wR=new T.Vector3(),mid=new T.Vector3();
 function poseBody(b,d){
  const p=b.p,g=b.g,gy=groundAt(p.x,p.z);
  g.position.set(p.x,gy+(p.fly?p.y:0),p.z);
  g.rotation.set(p.fly?p.pitch*.6:0,!p.alive&&!p.fly?(p.fallDir??p.yaw)+Math.PI:p.yaw,0,'YXZ');
  const want=bodyClip(p),id=want?.id||null,mo=b.model.motion,live=b.model.handle?.motion||null;
  if(live!==b.live){b.live=live;b.clip=null;dress(b);}// the real body arrived and brought a fresh motion: start the clip again
  if(id!==b.clip&&mo?.play){if(b.clip)mo.stop(b.clip,.2);
   if(id){const A=window.GardenAnim,dur=A?.duration?.(id)||1;const L=mo.play(id,{fade:.2,mask:want.mask||'full',arms:!!want.mask,hold:!!want.hold,loop:!want.hold,start:!p.alive&&p.lie?dur*.97:0});if(!L&&!A?.ready?.())return;}
   b.clip=id;}
  // the match's rule: nearer bodies animate every frame, far ones and those behind you less often
  const behind=(p.x-viewer.x)*camFwd.x+(p.z-viewer.z)*camFwd.z<-2&&d>4,every=mobile?(behind?8:(d>30?5:d>16?3:2)+(window.edenShed||0)):behind?(d>30?6:4):d>45?5:d>26?3:d>10||p.mode==='protest'?2:1;// the crowd at the plaza only chants and waves: every other frame is plenty
  if(++b.tick%every===0)b.model.animate?.(now,id?0:clamp(p.v/4.2,0,1));
  // The scene's matrix pass (static-freeze) stops updating whatever stood still and sees a step only later in the frame, and
  // updateWorldMatrix does not carry a parent's move down to a frozen child: hats, skirts, signs and pistols placed below
  // would trail behind a walking body. Both groups above the bones are brought up to date here.
  g.updateMatrix();b.model.root.updateMatrix();
  // a sign in both hands, a pistol in the right
  hide(p);const i=p.slot,by=b.model.byName||{};
  const hl=by['wrist.L'],hr=by['wrist.R'];
  if(p.sign>=0&&!p.dropSign&&p.alive&&!p.fly&&p.mode!=='cower'&&hl&&hr){const S=SIGNS[p.sign];hl.getWorldPosition(wL);hr.getWorldPosition(wR);mid.addVectors(wL,wR).multiplyScalar(.5);
   const raised=p.mode==='protest';if(!raised){mid.copy(wR);mid.y+=.35;}
   const at=NM().compose(mid,q.setFromEuler(e.set(raised?0:.25,p.yaw,0,'YXZ')),one);
   put('stick',i,at);S.mesh.setMatrixAt(p.signSlot,NM().multiplyMatrices(at,local(mB,0,.62,.02,0,0,0,1)));}
  else if(p.role==='cop'&&p.alive&&!p.fly&&hr){hr.getWorldPosition(wR);put('stick',i,NM().compose(wR,q.setFromEuler(e.set(Math.PI/2,p.yaw,0,'YXZ')),sc.set(1.5,.17,2.4)));}
 }
 const camFwd=new T.Vector3();
 // Drivers: the nearest moving cars get someone at the wheel (a seated character, rolled like everyone else; yours
 // wears your own character). Parked and wrecked cars are empty.
 const DRIVER_MAX=mobile?2:6,DRIVER_NEAR=mobile?22:38,SEAT={sedan:[.4,.08,-.42],taxi:[.4,.08,-.42],cop:[.4,.08,-.42],vette:[.42,.02,-.6],muscle:[.42,.06,-.5],van:[.45,.5,1.1]};
 let driverT=0;const bench=[];
 function wantsDriver(c){return !c.wreck&&c.mode!=='parked'&&c.mode!=='loose'&&!(c.cop&&c.deployed);}
 function seatDriver(c){
  let look=c===car?host().appearance?.():null;
  const kind=look?'you':c.cop?'cop':'walker',st=c.seat||SEAT[c.type]||SEAT.sedan;
  // Someone who has just left a wheel takes the next one: making a new person costs a phone about 25 ms in one frame.
  const at=kind==='you'?-1:bench.findIndex(d=>d.kind===kind);
  if(at>=0){const d=bench.splice(at,1)[0];d.g.position.set(st[0],st[1],st[2]);c.g.add(d.g);c.driver=d;return;}
  if(!look)look=c.dLook??=citizenLook({look:{female:Math.random()<.4,scale:1},role:kind});
  let model=null;try{model=GC().create(T,look);}catch{return;}
  const g=new T.Group();g.name='Nu Apple driver';g.add(model.root);g.position.set(st[0],st[1],st[2]);g.scale.setScalar(.92*175/(look.height||175));c.g.add(g);
  model.root.traverse(n=>{n.userData.noHit=true;n.castShadow=false;if(n.isMesh)n.raycast=()=>{};});
  c.driver={g,model,kind,live:null,you:c===car,tick:0};
 }
 function unseat(c){const d=c.driver;if(!d)return;c.driver=null;if(d.kind!=='you'&&bench.length<DRIVER_MAX){d.g.removeFromParent();bench.push(d);return;}try{GC().dispose(d.model);}catch{}d.g.removeFromParent();}
 function updateDrivers(dt){
  driverT-=dt;if(driverT<=0&&GC()?.create){driverT=.5;
   const list=cars.filter(wantsDriver).map(c=>[c,Math.hypot(c.x-viewer.x,c.z-viewer.z)]).filter(([c,d])=>d<DRIVER_NEAR||c===car).sort((a,b)=>(a[0]===car?-1:0)-(b[0]===car?-1:0)||a[1]-b[1]).slice(0,DRIVER_MAX).map(x=>x[0]);
   for(const c of cars)if(c.driver&&(!list.includes(c)||c.driver.you!==(c===car)))unseat(c);
   let made=0;for(const c of list)if(!c.driver&&made<1){seatDriver(c);made++;}}
  for(const c of cars){const d=c.driver;if(!d)continue;const mo=d.model.motion,live=d.model.handle?.motion||null;
   if(live!==d.live){d.live=live;mo?.play?.('sitIdle',{fade:0,loop:true,mask:'full'});}
   if(++d.tick%2===0)d.model.animate?.(now,0);}
 }

 /* ------------------------------------------------------------ the engine */
 // A synthesised engine (no recording loops cleanly): two detuned saws through a low-pass, pitch rising through the gears.
 let engine=null;
 function engineSound(on,c){
  try{
   if(on&&!engine){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const ctx=engine?.ctx||new AC();
    const out=ctx.createGain();out.gain.value=0;const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;lp.Q.value=4;
    const a=ctx.createOscillator(),b=ctx.createOscillator(),sub=ctx.createOscillator();a.type='sawtooth';b.type='sawtooth';sub.type='square';
    const sg=ctx.createGain();sg.gain.value=.35;a.connect(lp);b.connect(lp);sub.connect(sg);sg.connect(lp);lp.connect(out);out.connect(ctx.destination);
    for(const o of [a,b,sub])o.start();engine={ctx,out,lp,a,b,sub};if(ctx.state==='suspended')ctx.resume().catch(()=>{});}
   if(!engine)return;const t=engine.ctx.currentTime;
   if(!on){engine.out.gain.setTargetAtTime(0,t,.15);const e=engine;engine=null;setTimeout(()=>{try{e.ctx.close();}catch{}},900);return;}
   const sp=Math.abs(c.v),top=topSpeed(c),gears=[0,.22,.42,.62,.82,1.01],rel=sp/top;let g=1;while(g<gears.length-1&&rel>gears[g])g++;
   const rpm=clamp((rel-gears[g-1])/(gears[g]-gears[g-1]),0,1),thr=playerInput().throttle!==0;
   const base=(c.type==='muscle'||c.hero?38:c.type==='van'?30:46)*(1+rpm*1.6+(sp<.5?0:.15));
   engine.a.frequency.setTargetAtTime(base,t,.05);engine.b.frequency.setTargetAtTime(base*1.505,t,.05);engine.sub.frequency.setTargetAtTime(base/2,t,.05);
   engine.lp.frequency.setTargetAtTime(380+rpm*900+(thr?500:0),t,.08);
   const vol=window.edenSettings?.get?.('sfxVolume')??1;engine.out.gain.setTargetAtTime((thr?.075:.045)*vol*(document.hidden?0:1),t,.1);
  }catch{}
 }

 /* ------------------------------------------------------------ cash */
 // What falls out of people you take down: a green bill that spins where they fell. It goes in the same wallet the
 // match pays into (EdenWallet), so it buys at the black market.
 const billTex=canvasTex(64,32,(g,w,h)=>{g.fillStyle='#2f7d3a';g.fillRect(0,0,w,h);g.strokeStyle='#bfe7b0';g.lineWidth=3;g.strokeRect(3,3,w-6,h-6);g.fillStyle='#e9ffe0';g.font='bold 24px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('$',w/2,h/2+1);});
 const billMat=new T.MeshBasicMaterial({map:billTex,side:T.DoubleSide}),billGeo=new T.PlaneGeometry(.5,.25),bills=[];
 let cashPop=null,cashPopT=0;
 function dropCash(x,z,amount){if(bills.length>24){root.remove(bills[0].m);bills.shift();}const m=new T.Mesh(billGeo,billMat);m.userData.noHit=true;m.raycast=()=>{};root.add(m);bills.push({m,x,z,amount,age:0,spin:rand(0,TAU)});}
 function updateCash(dt){
  for(let i=bills.length-1;i>=0;i--){const b=bills[i];b.age+=dt;b.spin+=dt*3;const y=groundAt(b.x,b.z)+.45+Math.sin(b.age*3)*.08;b.m.position.set(b.x,y,b.z);b.m.rotation.set(0,b.spin,0);
   const d=Math.hypot(b.x-you.x,b.z-you.z);
   if(d<(car?2.6:1.3)){root.remove(b.m);bills.splice(i,1);window.EdenWallet?.add?.(b.amount,'city');sfx('vice-cash-count',new T.Vector3(b.x,1,b.z),.4);showCash('+$'+b.amount);continue;}
   if(b.age>45){root.remove(b.m);bills.splice(i,1);}}
  if(cashPop&&cashPopT>0){cashPopT-=dt;if(cashPopT<=0)cashPop.style.opacity='0';}
 }
 function showCash(t){if(typeof document==='undefined')return;hud(stars());if(!cashPop){cashPop=document.createElement('div');Object.assign(cashPop.style,{position:'fixed',top:'48px',right:'20px',zIndex:40,font:'700 20px/1 system-ui,sans-serif',color:'#7dff8a',textShadow:'0 0 2px #000,0 2px 0 #000',pointerEvents:'none',transition:'opacity .4s'});document.body.appendChild(cashPop);}
  cashPop.textContent=t+'   '+(window.EdenWallet?.format?.(window.EdenWallet.get())||'');cashPop.style.opacity='1';cashPopT=2.4;}

 /* ------------------------------------------------------------ busted */
 // At one or two stars the police would rather take you in: an officer walks up with the gun on you, and if you stand
 // still within arm's reach for a moment you are BUSTED. The stars go, and so does a tenth of your cash.
 let bustT=0,bannerEl=null,bannerT=0;const lastYou={x:0,z:0};
 function banner(text,color){if(typeof document==='undefined')return;if(!bannerEl){bannerEl=document.createElement('div');Object.assign(bannerEl.style,{position:'fixed',inset:'0',display:'flex',alignItems:'center',justifyContent:'center',zIndex:45,pointerEvents:'none',font:'900 clamp(48px,11vw,128px)/1 Impact,"Arial Black",sans-serif',letterSpacing:'4px',textShadow:'0 0 3px #000,0 4px 0 #000,4px 0 0 #000,-4px 0 0 #000,0 -4px 0 #000',background:'radial-gradient(ellipse at center,rgba(0,0,0,.15),rgba(0,0,0,.55))',opacity:'0',transition:'opacity .5s'});document.body.appendChild(bannerEl);}
  bannerEl.textContent=text;bannerEl.style.color=color;bannerEl.style.opacity='1';bannerT=3;}
 function updateBust(dt){
  const moved=Math.hypot(you.x-lastYou.x,you.z-lastYou.z)/(dt||1);lastYou.x=you.x;lastYou.z=you.z;
  if(bannerT>0){bannerT-=dt;if(bannerT<=0&&bannerEl)bannerEl.style.opacity='0';}
  const s=stars();if(car||!s||s>2){bustT=0;return;}
  const near=people.some(p=>p.alive&&!p.fly&&p.mode==='arrest'&&Math.hypot(p.x-you.x,p.z-you.z)<1.9);
  bustT=near&&moved<1.2?bustT+dt:Math.max(0,bustT-dt*2);
  if(bustT>1.6){bustT=0;heat=0;lastStars=0;const W=window.EdenWallet;if(W){const fine=Math.floor(W.get()*.1);if(fine)W.add(-fine,'busted');}
   banner('BUSTED','#7fb2ff');sfx('vice-stinger-fail',null,.5);for(const p of people)if(p.mode==='arrest'){p.mode='idle';p.t=rand(2,4);p.aim=false;}}
 }

 /* ------------------------------------------------------------ the helicopter */
 // Four stars and up: a police helicopter circles over you with a searchlight. Being in the light keeps the stars on,
 // and a marksman in the door takes the odd shot.
 let heli=null;
 function makeHeli(){
  const g=new T.Group(),dark=new T.MeshStandardMaterial({color:0x14171c,roughness:.5,metalness:.4}),white=new T.MeshStandardMaterial({color:0xd8dde2,roughness:.6}),glass=new T.MeshStandardMaterial({color:0x223344,roughness:.1,metalness:.6});
  const add=(geo,mat,x,y,z,rx=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.x=rx;m.userData.noHit=true;g.add(m);return m;};
  add(new T.BoxGeometry(1.7,1.5,3.4),dark,0,0,0);add(new T.BoxGeometry(1.72,.5,3.42),white,0,-.3,0);add(new T.BoxGeometry(1.5,1.1,1.1),glass,0,.05,1.9);
  add(new T.BoxGeometry(.35,.4,4.2),dark,0,.35,-3.6);add(new T.BoxGeometry(.12,1.2,.8),dark,0,.85,-5.5);
  for(const s of [-1,1]){add(new T.BoxGeometry(.08,.08,3.6),white,s*.8,-1.15,0);add(new T.BoxGeometry(.06,.5,.06),white,s*.8,-.9,.9);add(new T.BoxGeometry(.06,.5,.06),white,s*.8,-.9,-.9);}
  const rotor=new T.Group();rotor.position.y=.95;g.add(rotor);for(const a of [0,Math.PI/2]){const b=new T.Mesh(new T.BoxGeometry(9,.04,.28),dark);b.rotation.y=a;rotor.add(b);}
  const disc=new T.Mesh(new T.CircleGeometry(4.5,24),new T.MeshBasicMaterial({color:0x111111,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide}));disc.rotation.x=-Math.PI/2;rotor.add(disc);
  const tail=new T.Mesh(new T.BoxGeometry(.04,1.4,.14),dark);tail.position.set(.12,.85,-5.5);g.add(tail);
  const glow=canvasTex(128,128,(c,w,h)=>{const gr=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,248,220,1)');gr.addColorStop(.6,'rgba(255,240,200,.35)');gr.addColorStop(1,'rgba(255,240,200,0)');c.fillStyle=gr;c.fillRect(0,0,w,h);});
  const cone=new T.Mesh(new T.ConeGeometry(3.2,1,24,1,true),new T.MeshBasicMaterial({color:0xfff1c8,transparent:true,opacity:.05,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));cone.userData.noHit=true;cone.raycast=()=>{};
  const pool=new T.Mesh(new T.CircleGeometry(3.6,32),new T.MeshBasicMaterial({map:glow,transparent:true,opacity:.3,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6}));pool.rotation.x=-Math.PI/2;pool.userData.noHit=true;pool.raycast=()=>{};
  const blink=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff2020,blending:T.AdditiveBlending,depthWrite:false}));blink.scale.setScalar(.8);blink.position.set(0,-.8,-1.4);g.add(blink);
  g.traverse(m=>{if(m.isMesh){m.raycast=()=>{};}});
  root.add(g,cone,pool);g.visible=cone.visible=pool.visible=false;
  return {g,rotor,cone,pool,blink,x:you.x+60,z:you.z,y:40,ang:0,lx:you.x,lz:you.z,on:false,leave:0,shootT:4,soundT:0};
 }
 const upV=new T.Vector3(0,1,0),dirV=new T.Vector3();
 function updateHeli(dt,s){
  if(s<4&&(!heli||!heli.on))return;heli??=makeHeli();const H=heli;
  if(s>=4&&!H.on){H.on=true;H.leave=0;H.x=you.x+70;H.z=you.z-40;H.y=45;}
  if(s<4&&H.on){H.leave+=dt;if(H.leave>12){H.on=false;H.g.visible=H.cone.visible=H.pool.visible=false;return;}}
  H.ang+=dt*.25;const gy=groundAt(you.x,you.z),leaving=H.leave>0;
  const tx=leaving?H.x+40:you.x+Math.cos(H.ang)*16,tz=leaving?H.z-40:you.z+Math.sin(H.ang)*16,ty=leaving?H.y+8:gy+26;
  const k=Math.min(1,dt*.8);H.x+=(tx-H.x)*k;H.z+=(tz-H.z)*k;H.y+=(ty-H.y)*k;
  H.g.position.set(H.x,H.y,H.z);H.g.rotation.set(.12,Math.atan2(you.x-H.x,you.z-H.z),Math.sin(now*.7)*.05,'YXZ');H.rotor.rotation.y+=dt*28;H.blink.visible=(now*1.6%1)<.15;
  // the light trails you a little
  const lk=Math.min(1,dt*1.6);H.lx+=(you.x-H.lx)*lk;H.lz+=(you.z-H.lz)*lk;const ly=groundAt(H.lx,H.lz);
  dirV.set(H.x-H.lx,H.y-.8-ly,H.z-H.lz);const len=dirV.length();dirV.normalize();
  H.cone.position.set((H.x+H.lx)/2,(H.y-.8+ly)/2,(H.z+H.lz)/2);H.cone.scale.set(1,len,1);H.cone.quaternion.setFromUnitVectors(upV,dirV);H.pool.position.set(H.lx,ly+.06,H.lz);
  const lit=!leaving&&Math.hypot(you.x-H.lx,you.z-H.lz)<3.4;H.cone.visible=H.pool.visible=!leaving;H.g.visible=true;
  if(lit)lastSeen=now;
  H.soundT-=dt;if(H.soundT<=0){H.soundT=5.5;sfx('vice-chopper',new T.Vector3(H.x,H.y,H.z),.55);}
  H.shootT-=dt;if(lit&&H.shootT<=0){H.shootT=rand(3,5);const at=new T.Vector3(H.x,H.y-.5,H.z);sfx('rifle-shot',at,.5);
   if(car){damageCar(car,8,{at:new T.Vector3(car.x,1,car.z)});}else if(Math.random()<.45)host().hurt?.(rand(7,11),at);}
 }

 /* ------------------------------------------------------------ frame */
 // A car body takes a phone about 35 ms to shape. They are made ahead, one a frame while the city lays itself out behind the
 // curtain, not when the first van or taxi turns up in the street.
 const unbuilt=Object.values(kit).filter(g=>g?.userData?.build);let buildT=0;
 let built=false,last=null,spawnT=0,crowdT=6,lastGun=-9,resT=0,gunToldAt=-99;
 function update(time,camera){
  if(!enabled()){if(car)exitCar();root.visible=false;last=time;hudOff();return;}root.visible=true;
  if(car&&host().dead?.())exitCar();// down in the match: the car rolls on without you
  const dt=last==null?0:Math.min(.05,Math.max(0,time-last));last=time;now=time;
  const cam=camera||cameraOf();if(cam){viewer.x=cam.position.x;viewer.z=cam.position.z;viewer.y=cam.position.y-1.75;cam.updateMatrixWorld();projM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);frustum.setFromProjectionMatrix(projM);}
  if(car){you.x=car.x;you.z=car.z;}else{const pl=host().player?.();you.x=pl?pl.x:viewer.x;you.z=pl?pl.z:viewer.z;}
  carSolids.clear();for(const c of cars)if(c.solid)carSolids.add(c.solid);
  if(gridReady)nav?.step();
  sendCrews();resT-=dt;if(resT<=0&&gridReady){resT=.4;const R=residents(),F=!R&&farCrowd();if(F)adoptFar(F);if(R){syncResidents(R);const Y=R.you();if(Y&&Y.wanted>=1&&stars()<Math.min(5,Math.round(Y.wanted)))heat=Math.max(heat,.95+(Math.min(5,Math.round(Y.wanted))-1)*1.6);}}
  if(unbuilt.length&&(!gridReady||(buildT-=dt)<=0)){buildT=.5;unbuilt.pop().userData.build();}
  if(!gridReady){gridStep(mobile?6:window.edenLoadingHidden?.()?40:12);if(gridReady&&!built){built=true;stageProtest();stageParking();if(!residents()&&!farCrowd())for(let k=0;k<PED_MAX*.7;k++)spawnWalker(false);for(let k=0;k<CAR_MAX*3&&cars.filter(c=>c.lane&&!c.wreck).length<CAR_MAX;k++)spawnCar(true);}}
  // one or two paths a frame
  for(let k=0;k<2&&pathQueue.length;k++){const p=pathQueue.shift();p.pending=false;if(!people.includes(p)||!p.alive)continue;const a=cellOf(p.x,p.z);let start=a;if(!walkable(start)){for(let r=1;r<4&&!walkable(start);r++)for(const [ox,oz] of [[r,0],[-r,0],[0,r],[0,-r]]){const j=cellOf(p.x+ox,p.z+oz);if(walkable(j)){start=j;break;}}}
   const path=findPath(start,p.goal);if(path&&path.length){p.path=path;p.pi=0;}else if(p.mode==='return'){p.path=[{x:p.spot.x,z:p.spot.z}];p.pi=0;}else{p.path=null;p.t=0;if(p.mode==='walk')p.mode='idle';}}
  // traffic
  spawnT-=dt;if(spawnT<=0){spawnT=rand(1.2,3);if(cars.filter(c=>c.lane&&!c.wreck).length<CAR_MAX)spawnCar();if(gridReady&&!residents()&&!farCrowd()&&walkersAlive()<PED_MAX&&slots.length>(mobile?4:8))spawnWalker(true);}
  if(built&&!physTried)startPhysics();
  for(const c of [...cars])updateCar(c,dt);
  if(phys?.ready){phys.step(dt,cars);afterPhys();}
  if(car){if(car.wreck){const spot=exitCar();host().hurt?.(45,new T.Vector3(spot.x,1,spot.z));host().eject?.(spot);}else{you.x=car.x;you.z=car.z;chaseCamera(dt);engineSound(true,car);}}else if(engine)engineSound(false);
  updateSignals(dt);updatePolice(dt);updateCash(dt);updateBust(dt);
  for(const c of [...cars]){if(c.wreck&&c.fireT<=0&&c.burning){c.burning=false;}
   if((c.wreck&&!c.burning&&c.age>60)||(c.lane&&c.mode!=='parked'&&(c.wait>25||c.carWait>45))||(c.cop&&c.mode==='parked'&&c!==car)||(c.freed&&c.mode==='loose'&&c.age>90)||(c.freed&&c.mode==='parked'&&c!==car&&now-(c.restAt??now)>40)){if(!seen(c.x,1,c.z,3)&&Math.hypot(c.x-viewer.x,c.z-viewer.z)>30)removeCar(c);}}
  // the cop car's light bar
  // people
  for(const p of people){if(p.alive&&!p.fly)p.phase+=dt*p.v*(p.mode==='flee'?3.1:4.6);stepPerson(p,dt);
}
  nav?.update(dt,people,{x:you.x,z:you.z,on:!car&&viewer.y<2});
  separate();
  if(cam)cam.getWorldDirection(camFwd);assignBodies(dt);updateDrivers(dt);
  for(const p of [...people]){if(!p.alive&&p.dead>45&&!seen(p.x,.5,p.z,1.2)){freePerson(p);continue;}if(!p.spot&&p.alive&&Math.hypot(p.x-viewer.x,p.z-viewer.z)>110&&!seen(p.x,1,p.z,1)){freePerson(p);continue;}
   const dd=Math.hypot(p.x-viewer.x,p.z-viewer.z),bd=bodies.get(p);if(p.hand&&nuStep(p,bd,dt))continue;if(bd){poseBody(bd,dd);if(p.nu)nuHat(p,bd);continue;}hide(p);}// no body yet: not drawn at all (the far crowd still draws them)
  if(hats){hats.m.count=hats.n;hats.n=0;hats.m.instanceMatrix.needsUpdate=true;hats.nuHat.needsUpdate=true;if(hats.m.instanceColor)hats.m.instanceColor.needsUpdate=true;}
  for(const k in meshes)sendBatch(meshes[k]);for(const S of SIGNS)sendBatch(S.mesh);
  // the two crowds at the plaza answer each other
  crowdT-=dt;if(crowdT<=0){crowdT=rand(5,9);const d=Math.hypot(PLAZA.x-viewer.x,PLAZA.z-viewer.z);const calm=protest.filter(p=>p.alive&&p.mode==='protest').length;
   if(d<45&&calm>4){const side=Math.random()<.5;sfx(side?pick(['crowd-cheer','cheer-f']):pick(['crowd-boo','crowd-roar']),new T.Vector3(side?PLAZA.x-5:PLAZA.x+9,1.6,PLAZA.z),.35);}}
  updateFx(dt);updateDebris(dt);for(const pl of pools){pl.age+=dt;pl.m.scale.setScalar(Math.min(1.6,.2+pl.age*.5));}
  heat=Math.max(0,heat-dt*.02);
  if(built&&Math.hypot(PLAZA.x-viewer.x,PLAZA.z-viewer.z)>60&&!seen(PLAZA.x,1,PLAZA.z,10)){for(const r of roster)if(!r.p||!people.includes(r.p))fill(r);if(heroCar&&heroCar!==car&&((heroCar.wreck&&!heroCar.burning)||(!heroCar.wreck&&Math.hypot(heroCar.x-PLAZA.x-4.2,heroCar.z+29.9)>2))&&Math.hypot(heroCar.x-you.x,heroCar.z-you.z)>40&&!seen(heroCar.x,1,heroCar.z,3)){removeCar(heroCar);placeHero();}}
 }

 /* ------------------------------------------------------------ combat hooks */
 const melee=new Set(['melee','axe','fists']);
 function rayCapsule(o,d,a,b,r){// distance along the ray to a capsule a-b, or null
  const ba=v3.subVectors(b,a),oa=new T.Vector3().subVectors(o,a),baba=ba.dot(ba),bard=ba.dot(d),baoa=ba.dot(oa),rdoa=d.dot(oa),oaoa=oa.dot(oa);
  let A=baba-bard*bard,B=baba*rdoa-baoa*bard,C=baba*oaoa-baoa*baoa-r*r*baba,h=B*B-A*C;
  if(h>=0){const t=(-B-Math.sqrt(h))/A,y=baoa+t*bard;if(y>0&&y<baba&&t>0)return t;const oc=y<=0?oa:new T.Vector3().subVectors(o,b);B=d.dot(oc);C=oc.dot(oc)-r*r;h=B*B-C;if(h>0){const t2=-B-Math.sqrt(h);if(t2>0)return t2;}}
  return null;}
 function shotHook(origin,dir,maxDist,meta={}){
  if(!root.visible||!enabled())return null;
  if(meta.player&&meta.weapon&&!melee.has(meta.weapon)&&now-lastGun>.12){lastGun=now;panic(origin.x,origin.z,38,{scream:true});if(now-gunToldAt>8){gunToldAt=now;resReport('gunfire',origin.x,origin.z);}}
  let best=null;const a=new T.Vector3(),b=new T.Vector3();
  for(const p of people){if(p.fly)continue;const dx=p.x-origin.x,dz=p.z-origin.z;if(dx*dx+dz*dz>(maxDist+2)**2)continue;const s=p.look.scale;
   let t,head=false;
   if(!p.alive||p.mode==='down'){a.set(p.x-Math.sin(p.fallDir||p.yaw)*.2,.15,p.z-Math.cos(p.fallDir||p.yaw)*.2);b.set(p.x+Math.sin(p.fallDir||p.yaw)*1.4,.15,p.z+Math.cos(p.fallDir||p.yaw)*1.4);t=rayCapsule(origin,dir,a,b,.25);}
   else{const low=p.mode==='cower'?.42:0;a.set(p.x,.2,p.z);b.set(p.x,(1.42-low)*s,p.z);t=rayCapsule(origin,dir,a,b,.27);a.set(p.x,(1.62-low)*s,p.z);b.set(p.x,(1.66-low)*s,p.z);const th=rayCapsule(origin,dir,a,b,.14);if(th!=null&&(t==null||th<t)){t=th;head=true;}}
   if(t!=null&&t<maxDist&&(!best||t<best.distance))best={distance:t,p,head};}
  if(!best)return null;const p=best.p,point=origin.clone().addScaledVector(dir,best.distance);
  return {c:p,distance:best.distance,head:best.head,point,zone:best.head?'head':'chest',apply(dmg,m={}){
   if(!p.alive){if(!melee.has(m.weapon||meta.weapon))p.pitch+=0;return {killed:false};}
   p.hp-=dmg*(best.head?1.6:1);const flat=dir.clone().setY(0).normalize();
   if(meta.player&&p.res!=null&&!p.bound&&(p.hp<=0||!p.told)){p.told=true;resReport(p.hp<=0?'kill':'hurt',p.x,p.z,p.res);}
   if(p.hp<=0){const isMelee=m.melee||melee.has(meta.weapon);kill(p,{dir:flat,force:isMelee?(m.knockdown?5:3):0,up:isMelee?2.5:0});return {killed:true};}
   if(p.role==='cop'){heat+=.5;if(p.mode!=='arrest'){p.mode='arrest';p.shootT=rand(.4,.9);p.repath=0;}if(m.melee||melee.has(meta.weapon))p.fly={vx:flat.x*3,vy:2,vz:flat.z*3,spin:rand(-2,2),tumble:rand(3,5),getUp:true};return {killed:false};}
   if(m.melee||melee.has(meta.weapon)){if(m.knockdown||dmg>30){p.fly={vx:flat.x*4,vy:2.4,vz:flat.z*4,spin:rand(-2,2),tumble:rand(3,5),getUp:true};}p.flee={x:origin.x,z:origin.z};p.mode='flee';p.calm=20;const g=fleeGoal(p,origin.x,origin.z);if(g!=null)wantPath(p,g);}
   else panic(p.x,p.z,20);
   return {killed:false};}};
 }
 function onImpact(hit,dir,power=1){
  if(!root.visible)return;const c=hit?.object?.userData?.cityCar;if(!c)return;if(c!==car)c.blame=true;damageCar(c,(power||1)*11,{at:hit.point});panic(hit.point.x,hit.point.z,22,{scream:false});
 }
 function onExplosion(p,radius=6,dmg=100){
  if(!root.visible||!p)return;for(const c of cars){const d=Math.hypot(c.x-p.x,c.z-p.z);if(d<radius+1.5&&c!==car)c.blame=true;if(d<radius+1.5)damageCar(c,d<radius*.6?999:dmg*.9,{blast:d<radius*.6});}
  blast(p.x,p.z,radius,null);
 }

 return {root,update,shotHook,onImpact,onExplosion,panic,crew,crews:()=>[...crews].map(([id,s])=>({id,spots:s.length,sent:s.filter(q=>q.by).length,there:s.filter(q=>q.by&&Math.hypot(q.by.x-q.x,q.by.z-q.z)<1).length})),
  _people:()=>people,// for checks (tools/movement)
  driving:()=>!!car&&root.visible,
  toggleDrive(at){if(!root.visible||!enabled())return null;if(car)return exitCar();const c=nearestCar(at.x,at.z);if(!c)return null;enterCar(c);return {enter:true};},
  canEnter:at=>!car&&root.visible&&!!nearestCar(at.x,at.z),
  leaveCar(){if(car){const s=exitCar();return s;}return null;},
  driveCamera:()=>car?{pos:camPos,aim:camAim}:null,
  anchor:()=>car?seatAt.set(car.x,groundAt(car.x,car.z)+1.75,car.z):seatAt,
  driveLookBy(dx){driveLook=clamp(driveLook-dx,-2.8,2.8);lookIdle=0;},
  stars,
  nav,navigation:()=>nav?.inspect()??{state:'grid'},
  covers:(x,z,m=0)=>onRoad(x,z,m+.6)||Math.hypot(x-PLAZA.x,z-PLAZA.z)<9||lampSpots.some(([lx,lz])=>Math.hypot(x-lx,z-lz)<1),
  get busy(){return root.visible&&(cars.length>0||people.length>0);},
  residents:()=>people.filter(p=>p.res!=null).map(p=>({res:p.res,x:+p.x.toFixed(1),z:+p.z.toFixed(1),mode:p.mode,pose:p.rpose,act:p.ract,bound:!!p.bound,body:bodies.has(p)})),
  inspect:()=>({grid:gridReady,cars:cars.length,moving:cars.filter(c=>c.lane&&!c.wreck).length,wrecks:cars.filter(c=>c.wreck).length,parked:cars.filter(c=>c.mode==='parked').length,people:people.length,bodies:bodies.size,unbodied:people.filter(p=>!bodies.has(p)).length,alive:people.filter(p=>p.alive).length,fleeing:people.filter(p=>p.mode==='flee').length,protest:protest.filter(p=>p.alive&&p.mode==='protest').length,heat:+heat.toFixed(2),stars:stars(),driving:car?{type:car.type,v:+car.v.toFixed(1),x:+car.x.toFixed(1),z:+car.z.toFixed(1),hp:car.hp}:null,cruisers:cars.filter(c=>c.mode==='pursuit').map(c=>({x:+c.x.toFixed(1),z:+c.z.toFixed(1),v:+c.v.toFixed(1),deployed:c.deployed})),officers:people.filter(p=>p.mode==='arrest').length,junction:[...junction].map(c=>c.id),fx:fx.length,lanes:Object.keys(lanes).length,physics:phys?phys.inspect():null}),
  debug:{fade:p=>bodies.has(p)?bodies.get(p).a??1:null,get phys(){return phys;},get bills(){return bills.length;},get heli(){return heli?{on:!!heli.on,visible:!!heli.g?.visible}:null;},get engine(){return !!engine;},get banner(){return bannerEl&&bannerEl.style.opacity==='1'?bannerEl.textContent:'';},freeCar,moveCar(c,x,z,yaw){c.x=x;c.z=z;c.yaw=yaw;c.vx=c.vz=0;c.v=0;phys?.place?.(c,x,z,yaw);},obstacleGap,signals,blocked,setHeat:h=>{heat=h;},spawnCruiser,enterCar,get car(){return car;},cars,people,lanes,cells,explodeCar,damageCar,blast,cellOf,walkable,findPath,spawnCar,spawnWalker,PLAZA}};
};
