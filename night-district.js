'use strict';
// The landmarks' files, nearest the door first, for app.js to download while somebody walks towards the door (the bytes
// only: nothing is unpacked, so the garden stays smooth). Keep in step with MODELS and BUILT_V below.
window.nightLandmarkFiles=()=>['moon-temple','shrine-observatory','mayan-theatre','citadel-hotel','girard-gate','high-tower','egyptian-gardens','palace-of-mirrors','redwood-chapel','first-cathedral','campanile','three-arches','rose-window','organ-tower'].flatMap(n=>['/assets/night/'+n+'.glb','/assets/night/built/'+n+'.glb?v=1']);
window.createNightDistrict=function(T,scene,{stone,leafMat,layout,reduced,prepareModel=null}){
 const root=new T.Group();root.name='Beyond Eden / the old civilization';scene.add(root);
 const cube=new T.BoxGeometry(1,1,1),shaft=new T.CylinderGeometry(1,1,1,12),orb=new T.SphereGeometry(1,24,16),dome=new T.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2);
 const plasterCanvas=document.createElement('canvas');plasterCanvas.width=plasterCanvas.height=256;const pc=plasterCanvas.getContext('2d');pc.fillStyle='#d9dbd5';pc.fillRect(0,0,256,256);for(let i=0;i<9000;i++){const shade=185+(i*17%55);pc.fillStyle=`rgba(${shade},${shade},${shade},.18)`;pc.fillRect((i*71)%256,(i*131+Math.floor(i/256)*7)%256,1+(i%3),1+(i%2));}const plasterMap=new T.CanvasTexture(plasterCanvas);plasterMap.colorSpace=T.SRGBColorSpace;plasterMap.wrapS=plasterMap.wrapT=T.RepeatWrapping;
 const plaster=new T.MeshStandardMaterial({map:plasterMap,color:0xbec5bd,roughness:.94,bumpMap:plasterMap,bumpScale:.018});
 // A landmark's stand-in is seen from across the district and close to while its model is on the way (phones: often),
 // so its walls are drawn at their real size: coursed stone with streaks and a damp foot and, where the building has no
 // window bays of its own, a storey of tall windows, two in four lit. All of it lives in two shared pictures (18 x 9 m,
 // laid out from the middle of each wall), so it costs no draw calls.
 const STAND_BAYS=new Set(['temple','observatory','playhouse','hotel']),standArt=new Map();
 function standFacade(windows){
  if(standArt.has(windows))return standArt.get(windows);
  const W=1024,H=512,k=W/18,canvas=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c;},c=canvas(),g=c.getContext('2d'),e=canvas(),l=e.getContext('2d');
  let seed=windows?7:3;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,Y=m=>H-m*k;
  g.fillStyle='#85837a';g.fillRect(0,0,W,H);l.fillStyle='#000';l.fillRect(0,0,W,H);
  for(let row=0;row<18;row++)for(let i=0;i<18;i++){const v=180+rnd()*56|0,x=(i+(row%2)*.5)*k,y=Y((row+1)*.5);g.fillStyle=`rgb(${v},${v-2},${v-9})`;for(const at of [x,x-W])g.fillRect(at+1.5,y+1.5,k-3,k*.5-3);}
  for(let i=0;i<5000;i++){const v=120+rnd()*120|0;g.fillStyle=`rgba(${v},${v},${v-6},.16)`;g.fillRect(rnd()*W,rnd()*H,1+rnd()*3,1+rnd()*2);}
  for(let i=0;i<46;i++){const x=rnd()*W,y=rnd()*H*.5,h=60+rnd()*200,f=g.createLinearGradient(0,y,0,y+h);f.addColorStop(0,'rgba(52,50,44,.3)');f.addColorStop(1,'rgba(52,50,44,0)');g.fillStyle=f;g.fillRect(x,y,2+rnd()*9,h);}
  const foot=g.createLinearGradient(0,Y(0),0,Y(1.6));foot.addColorStop(0,'rgba(38,38,32,.62)');foot.addColorStop(1,'rgba(38,38,32,0)');g.fillStyle=foot;g.fillRect(0,Y(1.6),W,1.6*k);
  // the base course: two rows of longer, darker stone under a weathered lip
  g.fillStyle='#4e4c45';g.fillRect(0,Y(1),W,k);for(let row=0;row<2;row++)for(let i=0;i<12;i++){const v=118+rnd()*34|0,x=(i+(row%2)*.5)*1.5*k;g.fillStyle=`rgb(${v},${v-3},${v-10})`;for(const at of [x,x-W])g.fillRect(at+1.5,Y((row+1)*.5)+1.5,1.5*k-3,.5*k-3);}
  g.fillStyle='rgba(30,29,24,.35)';g.fillRect(0,Y(.3),W,.3*k);g.fillStyle='#dcd9cb';g.fillRect(0,Y(1.05),W,.07*k);g.fillStyle='rgba(20,20,18,.5)';g.fillRect(0,Y(.98),W,.05*k);
  g.fillStyle='#e4e2d6';g.fillRect(0,Y(4.75),W,.2*k);g.fillStyle='rgba(20,20,18,.55)';g.fillRect(0,Y(4.55),W,.12*k);
  if(windows)for(let i=0;i<4;i++){const x=i*4.5*k,w=.62*k,top=Y(7.3),sill=Y(5.35),lit=i===1||i===2;
   for(const at of i?[x]:[0,W]){const shape=(q,o)=>{q.beginPath();q.moveTo(at-w-o,sill+o*.4);q.lineTo(at-w-o,top);q.arc(at,top,w+o,Math.PI,0);q.lineTo(at+w+o,sill+o*.4);q.closePath();q.fill();};
    g.fillStyle='#e6e3d6';shape(g,.17*k);g.fillStyle='#17191b';shape(g,.02*k);
    const pane=g.createLinearGradient(0,top-w,0,sill);pane.addColorStop(0,lit?'#b98d4c':'#2c3740');pane.addColorStop(1,lit?'#6d4a22':'#12171b');g.fillStyle=pane;shape(g,-.05*k);
    if(lit){const f=l.createLinearGradient(0,top-w,0,sill);f.addColorStop(0,'#c98f4a');f.addColorStop(1,'#5e3a18');l.fillStyle=f;shape(l,-.05*k);}
    for(const q of lit?[g,l]:[g]){q.fillStyle=q===l?'#000':'#1b1713';q.fillRect(at-2,top-w,4,sill-top+w);for(const y of [top,top+.65*k,top+1.3*k])q.fillRect(at-w,y-1.5,w*2,3);}
    g.fillStyle='#e6e3d6';g.fillRect(at-w-.25*k,sill,2*w+.5*k,.14*k);g.fillStyle='rgba(15,15,13,.5)';g.fillRect(at-w-.2*k,sill+.14*k,2*w+.4*k,.1*k);}}
  const map=new T.CanvasTexture(c),glowMap=windows?new T.CanvasTexture(e):null;for(const t of [map,glowMap])if(t){t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;}
  const art={map,glowMap};standArt.set(windows,art);return art;
 }
 // Lay those pictures on a stand-in's walls in metres, before its parts are joined (the walls are its direct children).
 function dressStandIn(s,shell,facade){
  const {map,glowMap}=standFacade(!STAND_BAYS.has(s.id));facade.map=map;facade.bumpMap=null;if(glowMap){facade.emissive.set(0xffffff);facade.emissiveMap=glowMap;facade.emissiveIntensity=.45;}
  const at=new T.Vector3(),n=new T.Vector3();for(const o of shell.children){if(o.material!==facade)continue;const g=o.geometry=o.geometry.clone(),P=g.attributes.position,N=g.attributes.normal,uv=g.attributes.uv;o.updateMatrix();
   for(let i=0;i<P.count;i++){at.fromBufferAttribute(P,i).applyMatrix4(o.matrix);n.fromBufferAttribute(N,i);uv.setXY(i,(Math.abs(n.x)>.7?at.z:at.x)/18,(Math.abs(n.y)>.7?at.z:at.y)/9);}}
 }
 const marble=plaster.clone();marble.color.set(0xd9d8c5);marble.roughness=.63;
 const charcoal=new T.MeshStandardMaterial({color:0x151d20,roughness:.92});
 const brass=new T.MeshStandardMaterial({color:0x948455,metalness:.72,roughness:.38});
 const copper=new T.MeshStandardMaterial({color:0x6a9c93,emissive:0x1e3432,emissiveIntensity:.3,metalness:.3,roughness:.49});
 const velvet=new T.MeshStandardMaterial({color:0x621f36,roughness:1});
 const glow=new T.MeshStandardMaterial({color:0xe6cd9e,emissive:0xffb34f,emissiveIntensity:.7,roughness:.45});
 const water=new T.MeshStandardMaterial({color:0x214f50,metalness:.65,roughness:.2});
 // Beyond Eden's own build (not the expedition page, which keeps its look): the architectural uplight washes only the
 // chosen facades (the temple's and theatre's fronts and the hotel's entrance), everything else is moonlit stone and
 // plaster. matrix-world.js honours a material's userData.mxWash over the wash its caller asks for.
 const OLD=!!document.body?.classList.contains('expedition-entry'),WASHED=new Set(['temple','playhouse','hotel']);
 // the Playhouse's stage: worn boards (it was a black sheet)
 const stageBoards=OLD?charcoal:new T.MeshStandardMaterial({color:0x7a5636,roughness:.8});if(!OLD){stageBoards.userData.mxKind='planks';stageBoards.userData.mxWash=false;}
 if(!OLD)for(const m of [plaster,marble,charcoal,brass,copper,velvet,glow,water])m.userData.mxWash=false;if(!OLD){velvet.userData.mxKind='cloth';water.userData.mxKind='water';}
 const walls=[],lamps=[],staticRoot=new T.Group(),surfaces=[],climbs=[];
 let gridOf=null;function wallGrid(){if(gridOf&&gridOf.n===walls.length&&gridOf.a===walls[0]&&gridOf.b===walls[walls.length-1])return gridOf;const cells=new Map();for(const W of walls){const m=.3,x0=Math.floor((W[0]-W[2]/2-m)/4),x1=Math.floor((W[0]+W[2]/2+m)/4),z0=Math.floor((W[1]-W[3]/2-m)/4),z1=Math.floor((W[1]+W[3]/2+m)/4);for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const k=x+','+z;let c=cells.get(k);if(!c)cells.set(k,c=[]);c.push(W);}}return gridOf={n:walls.length,a:walls[0],b:walls[walls.length-1],cells};}
 const ROOFS=window.edenRoofs||{},eaveOf=s=>ROOFS[s.id]?.eave??s.h;root.add(staticRoot);
 function mesh(parent,geometry,material,x,y,z,sx=1,sy=1,sz=1){const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.receiveShadow=true;parent.add(m);return m;}
 const box=(p,m,x,y,z,w,h,d)=>mesh(p,cube,m,x,y,z,w,h,d);
 // The paving round each landmark and the path to it. matrix-world.js lays scanned paving over it on a computer; a phone
 // has no room for that, so there it wears a drawn picture of worn flags, 3 m to a tile.
 const flags=!OLD&&!!window.edenRenderProfile?.().mobile;let paving=null;
 function slab(p,x,y,z,w,h,d){
  if(!flags)return box(p,marble,x,y,z,w,h,d);
  if(!paving){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');let seed=29;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;g.fillStyle='#34372f';g.fillRect(0,0,256,256);
   for(let r=0;r<5;r++)for(let i=0;i<4;i++){const v=104+rnd()*46|0,X=i*64+(r%2)*32,Y=r*51.2;g.fillStyle=`rgb(${v},${v},${v-8})`;for(const at of [X,X-256]){g.fillRect(at+1.5,Y+1.5,61,48.2);}}
   for(let i=0;i<4200;i++){const v=50+rnd()*130|0;g.fillStyle=`rgba(${v},${v},${v-6},.2)`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*2,1+rnd()*2);}
   for(let i=0;i<34;i++){const X=rnd()*256,Y=rnd()*256,R=8+rnd()*30,f=g.createRadialGradient(X,Y,0,X,Y,R);f.addColorStop(0,i%3?'rgba(34,36,28,.34)':'rgba(58,72,40,.4)');f.addColorStop(1,'rgba(34,36,28,0)');g.fillStyle=f;g.fillRect(X-R,Y-R,R*2,R*2);}
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;paving=marble.clone();paving.map=map;paving.bumpMap=null;paving.roughness=.95;}
  const m=box(p,paving,x,y,z,w,h,d),g=m.geometry=m.geometry.clone(),P=g.attributes.position,uv=g.attributes.uv;p.updateWorldMatrix(true,false);const at=new T.Vector3();m.updateMatrix();
  for(let i=0;i<P.count;i++){at.fromBufferAttribute(P,i).applyMatrix4(m.matrix).applyMatrix4(p.matrixWorld);uv.setXY(i,at.x/3,at.z/3);}
  return m;
 }
 function column(p,x,z,h=4,r=.3){mesh(p,shaft,marble,x,h/2,z,r,h,r);box(p,marble,x,.12,z,r*3,.24,r*3);box(p,marble,x,h,z,r*3,.28,r*3);mesh(p,shaft,brass,x,h-.22,z,r*1.1,.09,r*1.1);}
 function arch(p,x,y,z,r,material=marble){const m=mesh(p,new T.TorusGeometry(r,.17,6,20,Math.PI),material,x,y,z);return m;}
 function windowBay(p,x,y,z,w=1,h=1.8){box(p,charcoal,x,y,z,w+.2,h+.2,.13);box(p,glow,x,y,z+.08,w,h,.06);box(p,brass,x,y,z+.13,.065,h,.09);box(p,brass,x,y,z+.13,w,.055,.09);box(p,marble,x,y-h/2-.1,z+.12,w+.45,.16,.35);}
 // A cast lamp standard: a turned foot and post (heights as shares of y), a tapering glass between four bars, a hipped
 // cap with a finial. All of it joins the merged brass and glow meshes, so it costs no draw calls.
 const lampPost=new T.LatheGeometry([[.17,0],[.17,.02],[.145,.03],[.14,.06],[.09,.085],[.075,.13],[.095,.14],[.095,.155],[.05,.175],[.042,.5],[.062,.508],[.062,.522],[.041,.53],[.034,.85],[.06,.862],[.03,.88],[.085,.915],[.1,.92],[0,.921]].map(([r,h])=>new T.Vector2(r,h)),14);
 const lampGlass=new T.CylinderGeometry(.145,.085,.36,4,1).rotateY(Math.PI/4),lampCap=new T.CylinderGeometry(.03,.21,.13,4,1).rotateY(Math.PI/4),lampBar=new T.CylinderGeometry(.009,.009,1,5);
 function lantern(p,x,z,y=2.4){mesh(p,lampPost,brass,x,0,z,1,y,1);mesh(p,lampGlass,glow,x,y,z);box(p,brass,x,y-.185,z,.15,.02,.15);box(p,brass,x,y+.185,z,.3,.028,.3);mesh(p,lampCap,brass,x,y+.262,z);mesh(p,orb,brass,x,y+.35,z,.03,.04,.03);
  for(const a of [-1,1])for(const b of [-1,1]){const r=mesh(p,lampBar,brass,x+a*.083,y,z+b*.083,1,.38,1);r.rotation.set(b*.115,0,-a*.115);}
const v=new T.Vector3(x,y,z);p.localToWorld(v);lamps.push(v);}
 function glyphTexture(label){const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');g.fillStyle='#122328';g.fillRect(0,0,512,256);g.strokeStyle='#ac9564';g.lineWidth=3;g.strokeRect(10,10,492,236);g.beginPath();g.arc(256,87,31,0,Math.PI*2);g.moveTo(224,111);g.lineTo(256,40);g.lineTo(288,111);g.closePath();g.stroke();g.fillStyle='#e6d8b4';g.textAlign='center';let size=58;do{g.font='bold '+size+'px Georgia';size-=2;}while(size>24&&g.measureText(label.toUpperCase()).width>452);g.fillText(label.toUpperCase(),256,196,470);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
 // Modelled landmarks (scripted Blender, CC0 scans, sculpted reliefs, Modly statues; atlas-derived, original designs)
 // replace their procedural buildings once the GLB loads; until then, or if it fails, the procedural version stands in.
 // Footprint walls are identical either way; `blocks` adds collision for new solid parts (local [x,z,w,d]), `lanterns`
 // moves the two approach lanterns, `glow` adds pooled-light points (no scene lights: each one costs every material).
 const MODELS={
  playhouse:{url:'/assets/night/mayan-theatre.glb',keepInterior:true,glow:[[0,4.4,10.6]]},
  temple:{url:'/assets/night/moon-temple.glb',glow:[[0,4,0]],blocks:[...[[-7.4,-7.4],[7.4,-7.4],[-7.4,7.4],[7.4,7.4]].map(([x,z])=>[x,z,2,2]),...[0,1,2,3,4,5,6,7].map(i=>[Math.cos(Math.PI/8+i*Math.PI/4)*6.3,Math.sin(Math.PI/8+i*Math.PI/4)*6.3,.8,.8])]},
  observatory:{url:'/assets/night/shrine-observatory.glb',glow:[[0,3.2,-1]],blocks:[[-7.8,7.8,2.6,2.6],[7.8,7.8,2.6,2.6],[0,-1,2.4,2.4]]},
  hotel:{url:'/assets/night/citadel-hotel.glb',lanterns:[[-5.85,11.7],[5.85,11.7]],blocks:[...[[-8.2,-10.2],[8.2,-10.2],[-8.2,10.2],[8.2,10.2]].map(([x,z])=>[x,z,2.4,2.4]),[-3,10.9,2.8,1.9],[3,10.9,2.8,1.9],[-3,13.1,2,2.6],[3,13.1,2,2.6],...[-6,-2,2,6].flatMap(z=>[[-5.6,z,.9,.9],[5.6,z,.9,.9]])]},
  gardens:{url:'/assets/night/egyptian-gardens.glb',lanterns:[[-3,11.2],[3,11.2]],blocks:[[-6.1,8.2,7.4,2.6],[6.1,8.2,7.4,2.6],[-2.12,8.2,.65,2.2],[2.12,8.2,.65,2.2],[-10.4,0,.6,12.4],[10.4,0,.6,12.4],[0,-7.4,12,1.4],...[-5,-2.5,0,2.5,5].flatMap(z=>[[-9,z,1.1,1.1],[9,z,1.1,1.1]]),...[4.6,-2.6].flatMap(z=>[[-5.2,z,1.6,3],[5.2,z,1.6,3]])]},
  // the remaining atlas buildings (original designs after each atlas reading; see assets/night/SOURCE.md)
  girard:{url:'/assets/night/girard-gate.glb',blocks:[[-8.4,5,3.6,3.6],[8.4,5,3.6,3.6]]},
  latheatre:{url:'/assets/night/palace-of-mirrors.glb',glow:[[0,4.2,12.6]]},
  stjames:{url:'/assets/night/redwood-chapel.glb',blocks:[[-6.2,8,3.6,3.6]]},
  vibiana:{url:'/assets/night/first-cathedral.glb',blocks:[[9.7,9,4,4]]},
  methodist:{url:'/assets/night/campanile.glb',blocks:[[-9.8,8.8,4.2,4.2]]},
  immanuel:{url:'/assets/night/high-tower.glb',blocks:[[5.8,8.8,4.6,4.6]]},
  baptist:{url:'/assets/night/three-arches.glb',blocks:[[-11.6,7.2,3.6,3.6],[11.6,7.2,3.6,3.6],[-4,12.15,1.6,2.6],[4,12.15,1.6,2.6]]},
  christian:{url:'/assets/night/rose-window.glb',blocks:[[-9.4,8,4,4]]},
  firstcong:{url:'/assets/night/organ-tower.glb',lanterns:[[-4.6,16.6],[4.6,16.6]],blocks:[[-2.5,12.5,1.4,6.4],[2.5,12.5,1.4,6.4]]}
 },modelState={},pendingModels=[];
 for(const s of layout.landmarks){
  const p=new T.Group();p.name=s.name;p.position.set(s.x,0,s.z);staticRoot.add(p);p.updateWorldMatrix(true,false);
  const facade=plaster.clone();facade.color.set(s.color);if(!OLD)facade.userData.mxWash=WASHED.has(s.id);
  slab(p,0,-.07,0,s.w+3,.12,s.d+3);
  const model=MODELS[s.id];
  const shell=model?new T.Group():p,q=model&&!model.keepInterior?shell:p;
  if(model){shell.name=s.name+' (procedural fallback)';shell.userData.landmarkModel=true;shell.position.copy(p.position);root.add(shell);loadModel(s,model,shell);
   for(const [x,z,w,d] of model.blocks||[])walls.push([s.x+x,s.z+z,w,d,eaveOf(s)]);}
  // Physical walls and server collision use the same doorway dimensions.
  if(s.id!=='gardens'){
   for(const side of [-1,1]){
    box(shell,facade,side*s.w/2,s.h/2,0,.5,s.h,s.d);walls.push([s.x+side*s.w/2,s.z,.5,s.d,eaveOf(s)]);
    for(const end of [-1,1]){const x=side*(s.w/4+.9),z=end*s.d/2,w=s.w/2-1.8;box(shell,facade,x,s.h/2,z,w,s.h,.5);walls.push([s.x+x,s.z+z,w,.5,eaveOf(s)]);}
   }
   const spandrel=new T.Shape();spandrel.moveTo(-1.8,s.h);spandrel.lineTo(1.8,s.h);spandrel.lineTo(1.8,2.9);spandrel.lineTo(1.65,2.9);spandrel.absarc(0,2.9,1.65,0,Math.PI,false);spandrel.lineTo(-1.8,2.9);spandrel.closePath();const archWall=new T.ExtrudeGeometry(spandrel,{depth:.5,bevelEnabled:false,curveSegments:20});
   for(const end of [-1,1]){mesh(shell,archWall,facade,0,0,end*s.d/2-.25);arch(shell,0,2.9,end*(s.d/2+.28),1.65);}
   for(const y of [.35,s.h-.5,s.h]){box(shell,marble,0,y,s.d/2+.3,s.w+.7,.16,.5);box(shell,marble,0,y,-s.d/2-.3,s.w+.7,.16,.5);}
   for(let x=-s.w/2+.3;x<s.w/2;x+=.7)box(shell,marble,x,s.h-.24,s.d/2+.26,.23,.26,.34);
  }
  if(!model){const plaque=new T.Mesh(new T.PlaneGeometry(3.8,1.9),new T.MeshStandardMaterial({map:glyphTexture(s.name),roughness:.7,emissive:0x75654b,emissiveIntensity:.14}));plaque.position.set(-s.w/2+2.3,1.75,s.d/2+.32);p.add(plaque);}
  for(const [x,z] of model?.lanterns||[[-2.5,s.d/2+2],[2.5,s.d/2+2]])lantern(p,x,z);
  if(s.id==='temple'){
   mesh(q,shaft,marble,0,s.h+.9,0,5.7,1.8,5.7);mesh(q,dome,copper,0,s.h+1.8,0,5.6,5,5.6);mesh(q,shaft,brass,0,s.h+1.8,0,5.8,.2,5.8);
   mesh(q,orb,brass,0,14.5,0,.22,.22,.22);mesh(q,shaft,brass,0,14,0,.045,1.5,.045);
   for(const side of [-1,1]){const x=side*6.6;column(q,x,6.6,9,.55);mesh(q,dome,copper,x,9.2,6.6,.9,1.2,.9);for(let z=-5;z<=5;z+=5)column(q,side*5.7,z,4.1,.24);}
   for(let x=-6;x<=6;x+=3){if(Math.abs(x)<2)continue;arch(q,x,3.8,8.38,1);windowBay(q,x,2.75,8.3,1.2,1.8);}
   for(let x=-7.4;x<8;x+=.9){const m=box(q,brass,x,5.85,8.29,.42,.42,.06);m.rotation.z=Math.PI/4;}
   box(q,copper,0,.025,0,9,.05,10);for(let x=-4;x<=4;x+=2)for(let z=-4;z<=4;z+=2){const m=box(q,marble,x,.06,z,.75,.025,.75);m.rotation.y=Math.PI/4;}
  }else if(s.id==='observatory'){
   mesh(q,shaft,marble,0,s.h+1,-1,6.2,2,6.2);mesh(q,dome,copper,0,s.h+2,-1,6,4.8,6);mesh(q,shaft,brass,0,s.h+2,-1,6.25,.2,6.25);
   const slit=mesh(q,new T.TorusGeometry(5.95,.12,6,32,Math.PI/2),charcoal,0,s.h+2,-1);slit.rotation.y=Math.PI/2;
   for(const side of [-1,1]){column(q,side*6.3,7.6,6,.48);mesh(q,dome,copper,side*6.3,6.3,6,.95,1.2,.95);for(let x=3;x<=6;x+=3)windowBay(q,side*x,2.7,8.29,1.25,2.1);}
   column(q,0,-1,1.5,.45);const scope=mesh(q,shaft,brass,0,2.5,-1,.35,4,.35);scope.rotation.z=.9;
   for(const angle of [0,Math.PI/2]){const ring=mesh(q,new T.TorusGeometry(1.3,.055,8,48),brass,0,2.6,3);ring.rotation.y=angle;}mesh(q,orb,copper,0,2.6,3,.55,.55,.55);
   box(q,charcoal,0,.025,0,9,.04,10);for(let a=0;a<12;a++){const n=box(q,brass,Math.sin(a*Math.PI/6)*3,.065,Math.cos(a*Math.PI/6)*3,.08,.04,.4);n.rotation.y=a*Math.PI/6;}
  }else if(s.id==='playhouse'){
   for(const side of [-1,1])for(let z=-5;z<=5;z+=5){column(p,side*6.5,z,4.1,.24);arch(p,side*6.5,3.8,z,1.2);}
   for(let x=-7;x<=7;x+=2.8){if(Math.abs(x)<2)continue;windowBay(shell,x,4.8,8.3,1.3,1.6);}
   box(p,stageBoards,0,.025,-4,12,.05,5);box(p,velvet,0,5.4,-6.6,12,1.4,.5);
   for(const side of [-1,1])for(let i=0;i<7;i++)mesh(p,shaft,velvet,side*(4.4+i*.23),2.7,-6.5,.22,5.4,.2);
   for(const side of [-1,1]){box(p,marble,side*5.8,3.6,-1,4,.25,8);for(let z=-4;z<=2;z+=1)mesh(p,shaft,brass,side*3.9,4.15,z,.035,1,.035);box(p,brass,side*3.9,4.65,-1,.09,.09,8);}
   // the stand-in's plain seats; the furnished room (eden-look-rooms.js) has real ones
   for(const x of [-4,-2,2,4])for(const z of [-1,1.5,4]){const at=OLD?p:shell;box(at,velvet,x,.43,z,.85,.16,.8);box(at,velvet,x,.85,z+.38,.85,.9,.12);}
   box(shell,charcoal,0,6,8.7,10,.8,1.1);for(let x=-4.7;x<=4.7;x+=.4)mesh(shell,orb,glow,x,5.7,9.2,.065,.065,.065);
  }else if(s.id==='hotel'){
   box(q,charcoal,0,11.2,0,16.5,.5,20.5);
   const roof=mesh(q,new T.ConeGeometry(1,1,4),charcoal,0,14,0,11.4,5.5,14.2);roof.rotation.y=Math.PI/4;
   for(const side of [-1,1]){mesh(q,shaft,facade,side*6.5,6,8,1.6,12,1.6);mesh(q,new T.ConeGeometry(2.1,4,8),copper,side*6.5,14,8);for(let y=2.5;y<11;y+=2.6){for(const x of [-4,-2,2,4])windowBay(q,x,y,10.3,.9,1.65);windowBay(q,side*6.5,y,9.65,.8,1.5);}}
   box(q,brass,0,3.35,11.1,6,.18,3);box(q,velvet,0,.035,0,3.3,.05,20);
   box(q,charcoal,-4,.6,-5,4,1.2,1.4);box(q,brass,-4,1.25,-5,4.3,.1,1.6);
   for(const side of [-1,1])for(const z of [-4,2]){box(q,marble,side*5,.35,z,3.5,.7,2);box(q,velvet,side*5,.78,z,3.3,.15,1.8);}
   // A canopy of ivy grows on the wings but leaves the entrances clear.
   const ivy=leafMat.clone();ivy.color.set(0x758f65);ivy.emissiveIntensity=.08;const leaf=new T.PlaneGeometry(1,1);for(let i=0;i<160;i++){const side=i%2?1:-1;const m=mesh(q,leaf,ivy,side*(6.6+Math.sin(i*3.1)),.5+(i%24)*.4,10.5+Math.sin(i)*.12,.9,1.1,1);m.rotation.z=Math.sin(i*2.3)*.7;}
  }else if(s.id==='gardens'){
   box(q,charcoal,0,.02,0,7,.05,8);box(q,water,0,.07,0,6.5,.025,7.5);
   for(const side of [-1,1]){box(q,marble,side*3.5,.12,0,.35,.25,8.4);for(let z=-5;z<=5;z+=2.5){column(q,side*8,z,3.7,.26);}box(q,marble,side*8,3.95,0,.9,.35,12);}
   for(const z of [-4.2,4.2])box(q,marble,0,.12,z,7.4,.25,.35);
   for(const side of [-1,1]){column(q,side*5.8,-4,1.2,.5);mesh(q,shaft,marble,side*5.8,2,-4,.24,1.4,.42);mesh(q,orb,marble,side*5.8,2.95,-4,.25,.35,.25);}
  }
  // A pale approach is visible from the road and doubles as an escape route.
  const tx=11.7-s.x;slab(p,tx/2,-.012,s.d/2+3,Math.abs(tx),.04,1.8);
  // The stand-in shown until (and beyond the reach of) the real model: one draw per material (static-merge.js).
  if(model){if(!OLD)dressStandIn(s,shell,facade);window.mergeStatic?.(T,shell);}
 }
 function loadModel(s,model,shell){
  // Glow points (the theatre marquee, lit interiors) join the lamp pool, so a pooled light washes them when near.
  for(const [x,y,z] of model.glow||[])lamps.push(new T.Vector3(s.x+x,y,s.z+z));
  modelState[s.id]='waiting';pendingModels.push({s,model,shell});
 }
 // Stream one GLB at a time. A prepared district retains its bounded model set;
 // distant landmarks use the original architectural shells instead of being
 // decoded again on every return. Unprepared streams can still release at 130 m.
 const loadedModels=new Map(),priorityModels=new Set();let modelsInFlight=0,disposed=false,lodEnabled=true,retainPrepared=false;
 // Phones keep a smaller ring of landmarks resident (load within 60 m, release past 95 m) and shrink each model's
 // maps on arrival (colour 512 px, detail maps 256 px): all fourteen at full size were ~400 MB of textures, enough
 // for iOS to kill the tab on the way through the door. Desktop keeps every prepared landmark at full size.
 const phone=!!window.edenRenderProfile?.().mobile,LOAD_WITHIN=phone?60:75,RELEASE_PAST=phone?95:130;
 const renderer=window.breakThyRuleShowroom?.renderer?.(),camera=window.edenCamera;const warmup=!prepareModel&&renderer&&camera&&window.createRenderWarmup?.(renderer,camera,scene);
 function releaseModel(scene){breaker&&[...loadedModels.values()].forEach(e=>{if(e.scene===scene)breaker.detach(e.s.id,scene);});window.edenBaked?.unregisterStatic(scene);scene.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();for(const m of [].concat(o.material)){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}});}
 // A hidden stand-in leaves the scene graph too: raycasts (shots, hits, picking) do not test visibility, so a hidden
 // procedural wall a few centimetres in front of the model would still stop a bullet.
 function showShell(shell,on){shell.visible=on;if(on&&!shell.parent)root.add(shell);else if(!on&&shell.parent)shell.removeFromParent();}
 function streamModels(viewer){
  if(disposed)return;
  const distance=s=>Math.hypot(viewer.position.x-s.x,viewer.position.z-s.z);
  for(const [id,entry] of loadedModels)if(!retainPrepared&&distance(entry.s)>RELEASE_PAST){
   root.remove(entry.scene);releaseModel(entry.scene);showShell(entry.shell,true);loadedModels.delete(id);modelState[id]='waiting';pendingModels.push(entry);}
  // Its own note of near or far: scene.visible is also cleared by the phone's draw-distance pass (eden-quality.js), and reading it
  // here made such a building form afresh, over and over, measuring every one of its walls each time.
  for(const entry of loadedModels.values()){const d=distance(entry.s),high=!lodEnabled||d<(entry.high?82:72);if(high&&!entry.high)window.edenMatrix?.form(T,entry.scene,{duration:2.2,scene:root.parent});entry.high=high;entry.scene.visible=high;showShell(entry.shell,!high);}
  // One at a time in play; several while the loading screen hides the work (desktop: phones have not the memory).
  if(modelsInFlight>=(!phone&&window.edenLoadingHidden?.()?4:1))return;
  let next=pendingModels.findIndex(p=>priorityModels.has(p.s.id)),nearest=LOAD_WITHIN;
  if(next<0)pendingModels.forEach((p,i)=>{const d=distance(p.s);if(d<nearest){nearest=d;next=i;}});
  if(next<0)return;
  const [p]=pendingModels.splice(next,1);priorityModels.delete(p.s.id);fetchModel(p.s,p.model,p.shell);
 }
 // Models are prepared one at a time, but their files need not wait for that: download the wanted ones together.
 const builtUrl=url=>url.replace('/assets/night/','/assets/night/built/')+'?v='+BUILT_V;
 function prefetch(ids){const get=window.showroomPrefetchModel;if(!get)return;for(const id of ids){const p=pendingModels.find(p=>p.s.id===id);if(!p)continue;get(p.model.url);if(!OLD)get(builtUrl(p.model.url));}}
 // The landmark pass (tools/night/build-landmarks.sh) re-cut each building: bevelled edges, chipped corners, windows set
 // back with sills and lintels, drainpipes, weathering data on the walls. Its files (assets/night/built) hold geometry
 // and material names only; each material, textures and all, is taken by name from the original, which the expedition
 // page still draws as it is. '<name>@wash' is a washed copy of <name>. If the re-cut file fails, the original stands.
 const BUILT_V='1';
 async function built(s,model,original){
  let cut=null;try{cut=(await window.showroomAssets.model(builtUrl(model.url),{priority:'high'})).scene;}catch{}
  if(!cut)return original;
  const mats=new Map(),washed=new Map();original.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))mats.set(m.name,m);});
  cut.traverse(o=>{if(!o.isMesh)return;const own=o.material,base=own.name.replace(/@wash$/,'');let m=mats.get(base);if(!m)return;
   if(base!==own.name){m=washed.get(own.name)||washed.set(own.name,m.clone()).get(own.name);m.name=own.name;}o.material=m;own.dispose();});
  original.traverse(o=>{if(o.isMesh)o.geometry.dispose();});
  return cut;
 }
 // Which window every bit of glass belongs to: panes that touch, or are parted only by a glazing bar, are one window. The
 // window's middle (aPane) and half its width and height in metres (aPaneSize) let the shader put one room behind it.
 function panes(scene,mesh){
  const g=mesh.geometry,P=g.attributes.position;if(!P||g.attributes.aPane)return;scene.updateMatrixWorld(true);
  const n=P.count,m=new T.Matrix4().copy(scene.matrixWorld).invert().multiply(mesh.matrixWorld),v=new T.Vector3(),up=new Int32Array(n),w=new Float32Array(n*3),seen=new Map();
  const find=i=>{while(up[i]!==i){up[i]=up[up[i]];i=up[i];}return i;},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)up[b]=a;};
  for(let i=0;i<n;i++){up[i]=i;v.fromBufferAttribute(P,i).applyMatrix4(m).toArray(w,i*3);const key=[0,1,2].map(k=>Math.round(w[i*3+k]*200)).join();if(seen.has(key))join(seen.get(key),i);else seen.set(key,i);}
  const I=g.index;for(let i=0,c=I?I.count:n;i+2<c;i+=3){const a=I?I.getX(i):i;join(a,I?I.getX(i+1):i+1);join(a,I?I.getX(i+2):i+2);}
  const boxes=new Map();for(let i=0;i<n;i++){const r=find(i);let b=boxes.get(r);if(!b)boxes.set(r,b=new T.Box3());b.expandByPoint(v.fromArray(w,i*3));}
  let list=[...boxes].map(([r,b])=>({b,of:[r]}));const gap=new T.Box3();
  for(let again=list.length<600;again;){again=false;for(let i=0;i<list.length;i++)for(let j=list.length-1;j>i;j--)if(gap.copy(list[i].b).expandByScalar(.2).intersectsBox(list[j].b)){list[i].b.union(list[j].b);list[i].of.push(...list[j].of);list.splice(j,1);again=true;}}
  const mid=new Float32Array(n*3),size=new Float32Array(n*2),back=m.clone().invert(),c=new T.Vector3(),d=new T.Vector3(),whose=new Map();
  for(const l of list){l.b.getCenter(c).applyMatrix4(back);l.b.getSize(d);const e={c:c.toArray(),x:Math.max(d.x,d.z)/2,y:d.y/2};for(const r of l.of)whose.set(r,e);}
  for(let i=0;i<n;i++){const e=whose.get(find(i));mid.set(e.c,i*3);size[i*2]=e.x;size[i*2+1]=e.y;}
  g.setAttribute('aPane',new T.BufferAttribute(mid,3));g.setAttribute('aPaneSize',new T.BufferAttribute(size,2));mesh.userData.windows=list.length;
 }
 // The models came with rows of plain slab benches (a box for the seat, one for the back) that nobody could bump into and
 // that the furnished rooms (eden-look-rooms.js) stood through. Loose wooden parts no taller than a bench back, longer
 // than 3 m and standing on the floor inside the walls are left out.
 // The doorways, front and back, came with a black sheet across the opening that everybody walked straight through. Where
 // the walls leave the way open the sheet goes, so you see the hall from the street; where they do not (the end of the
 // Sunken Gardens, the cathedral's side doors) it stays and is drawn as a pair of closed doors (matrix-world.js 'door').
 const openWay=(x,z)=>!walls.some(w=>Math.abs(x-w[0])<w[2]/2+.3&&Math.abs(z-w[1])<w[3]/2+.3);
 function clearSlabs(s,scene){
  scene.updateMatrixWorld(true);
  scene.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!/_wood$|(^|_)shadow$/.test(o.material.name))return;const sheet=/shadow$/.test(o.material.name);
   const g=o.geometry,P=g.attributes.position,I=g.index,n=P.count,up=new Int32Array(n),v=new T.Vector3(),w=new Float32Array(n*3),seen=new Map();if(!I)return;
   const find=i=>{while(up[i]!==i){up[i]=up[up[i]];i=up[i];}return i;},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)up[b]=a;};
   for(let i=0;i<n;i++){up[i]=i;v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld).toArray(w,i*3);const key=[0,1,2].map(k=>Math.round(w[i*3+k]*200)).join();if(seen.has(key))join(seen.get(key),i);else seen.set(key,i);}
   for(let i=0;i<I.count;i+=3){join(I.getX(i),I.getX(i+1));join(I.getX(i),I.getX(i+2));}
   const boxes=new Map();for(let i=0;i<n;i++){const r=find(i);let b=boxes.get(r);if(!b)boxes.set(r,b=new T.Box3());b.expandByPoint(v.fromArray(w,i*3));}
   const slab=new Set();for(const [r,b] of boxes)if(sheet){if(b.min.y<.1&&b.max.y>3&&b.max.z-b.min.z<.08&&b.max.x-b.min.x>3&&openWay(s.x+(b.min.x+b.max.x)/2,s.z+(b.min.z+b.max.z)/2))slab.add(r);}
   else if(b.max.y<1.02&&b.max.x-b.min.x>3&&b.max.z-b.min.z<.65&&b.min.x>-s.w/2&&b.max.x<s.w/2&&b.min.z>-s.d/2&&b.max.z<s.d/2)slab.add(r);
   if(!slab.size)return;const keep=[];for(let i=0;i<I.count;i+=3)if(!slab.has(find(I.getX(i))))keep.push(I.getX(i),I.getX(i+1),I.getX(i+2));
   g.setIndex(new T.BufferAttribute(n>65535?new Uint32Array(keep):new Uint16Array(keep),1));o.userData[sheet?'sheets':'slabs']=slab.size;});
 }
 // What each material is to matrix-world.js: walls take the world-space scans (the layer below), timber the boards,
 // pipes rust, glass a room behind it. The wash follows the '@wash' copies.
 // 'own' keeps the building's own scan, laid in world space; the observatory's trowelled rings read as fake at any size.
 const FACADE={observatory:'plaster'};
 // How each landmark's wall is laid (matrix-world.js 'masonry'): height and length of a block in metres (0: no blocks,
 // the wall is rendered or its own scan already shows them), how far its scan's blotches are evened out, and the height of the base course it stands on.
 const MASON={baptist:[.62,1.5,.72,1.24],firstcong:[0,0,.3,1],christian:[0,0,.3,1],immanuel:[0,0,.3,1],vibiana:[0,0,.35,.9],hotel:[0,0,.3,.8],latheatre:[0,0,.25,.8],methodist:[0,0,.25,.9],girard:[0,0,.2,.8]};
 function dress(s,scene){
  const weather=new Map();
  scene.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material)){const n=m.name.replace(/@wash$/,'');m.userData.mxWash=/@wash$/.test(m.name);m.userData.mxFill=!m.userData.mxWash;
   if(/(_wall|_side|_stone)$|^concrete_brick_wall_001$|^large_sandstone_blocks/.test(n)){m.userData.mxKind='facade';m.userData.mxLayer=FACADE[s.id]||'own';if(/_wall$/.test(n)&&MASON[s.id])m.userData.mxMason=MASON[s.id];weather.set(m,(weather.get(m)??true)&&!!o.geometry.attributes._weather);}
   else if(/_wood$/.test(n))m.userData.mxKind='planks';
   else if(/_pipe$/.test(n))m.userData.mxKind='metal';
   else if(/_water$/.test(n))m.userData.mxKind='water';
   else if(/(^|_)shadow$/.test(n)){m.userData.mxKind='door';panes(scene,o);}
   // the bake reads the glass's emission: about what the rooms behind it give out on average
   else if(/_glass$/.test(n)){m.userData.mxKind='interior';m.emissiveIntensity=.3;panes(scene,o);}}});
  for(const [m,w] of weather)m.userData.mxWeather=w;
 }
 function fetchModel(s,model,shell){
  modelState[s.id]='loading';modelsInFlight++;
  // A slow device can run past the preparation's time limit. What it has uploaded and compiled is kept, so carry on
  // from there (three goes) before settling for the stand-in for the rest of the visit.
  const ready=async(scene,go=1)=>{try{if(prepareModel)await prepareModel(scene);else if(warmup)await warmup.prepare(scene);}catch(error){if(disposed||go>=3||!/timed out/.test(error?.message))throw error;await ready(scene,go+1);}};
  window.showroomAssets?.model(model.url,{priority:'high'}).then(async gltf=>{
   if(disposed){releaseModel(gltf.scene);return;}
   const scene=OLD?gltf.scene:await built(s,model,gltf.scene);if(disposed){releaseModel(scene);return;}
   if(!OLD){clearSlabs(s,scene);dress(s,scene);}scene.name=s.name+' (modelled)';scene.userData.landmarkModel=true;scene.position.set(s.x,0,s.z);
   scene.traverse(o=>{if(!o.isMesh)return;o.receiveShadow=true;o.castShadow=!/bulb|sign|relief|glass/.test(o.name+o.material?.name);});
   if(phone)window.shrinkModelTextures?.(scene,{maxTextureSize:512,detailSize:256});
   window.edenMatrix?.surface(T,scene,{kind:'model',wash:OLD});window.edenBaked?.registerStatic(scene);await ready(scene);if(disposed){releaseModel(scene);return;}
   showShell(shell,false);root.add(scene);window.edenMatrix?.form(T,scene,{duration:2.6,scene:root.parent});modelState[s.id]='model';loadedModels.set(s.id,{s,model,shell,scene,high:true});breaker?.attach(s,scene);if(breaker&&!breaker.warmed)setTimeout(()=>breaker.warm(window.breakThyRuleShowroom?.renderer?.(),window.edenCamera,root.parent),500);
  }).catch(error=>{if(disposed)return;modelState[s.id]='fallback';console.warn(s.name+' model unavailable; keeping the procedural building',error);})
   .finally(()=>{modelsInFlight--;});
 }
 // Parkour: every roof is a walkable surface (parkour.js), and each building has a staircase of stacked crates against
 // one side wall, each tier within a climb of the last, so any roof can be reached. Walls carry their height so you are
 // only blocked by walls taller than where your feet are.
 // The crate's picture is a face 2 m by 1.275: seven boards behind a nailed frame and one brace, shaded where they meet.
 {const cv=document.createElement('canvas');cv.width=512;cv.height=328;const g=cv.getContext('2d');let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const plank=(x,y,w,h,tone)=>{const [r,gr,b]=[124,90,57].map(v=>v*tone|0),along=w>h;g.fillStyle=`rgb(${r},${gr},${b})`;g.fillRect(x,y,w,h);
   for(let i=0;i<(along?h:w)*.9;i++){const d=rnd()<.6;g.fillStyle=d?`rgba(38,24,12,${.06+rnd()*.16})`:`rgba(206,166,116,${.04+rnd()*.1})`;const at=rnd(),len=.25+rnd()*.75,off=rnd()*(1-len);if(along)g.fillRect(x+off*w,y+at*h,len*w,1);else g.fillRect(x+at*w,y+off*h,1,len*h);}
   if(rnd()<.5){const kx=x+w*(.2+rnd()*.6),ky=y+h*(.3+rnd()*.4);g.fillStyle='rgba(44,26,12,.55)';g.beginPath();g.ellipse(kx,ky,along?7:4,along?4:7,0,0,7);g.fill();}
   g.fillStyle='rgba(225,190,140,.22)';g.fillRect(x,y,w,2);g.fillStyle='rgba(18,10,4,.55)';g.fillRect(x,y+h-2,w,2);g.fillRect(x+w-2,y,2,h);},nail=(x,y)=>{g.fillStyle='rgba(22,16,12,.9)';g.beginPath();g.arc(x,y,3,0,7);g.fill();g.fillStyle='rgba(190,180,165,.5)';g.fillRect(x-1,y-2,2,1);};
  g.fillStyle='#120b06';g.fillRect(0,0,512,328);for(let i=0;i<7;i++)plank(0,i*47+1,512,44,.66+rnd()*.24);
  g.save();g.translate(256,164);g.rotate(Math.atan2(328-84,512-84));g.shadowColor='rgba(0,0,0,.75)';g.shadowBlur=12;g.shadowOffsetY=5;g.fillStyle='#5d4229';g.fillRect(-262,-23,524,46);g.shadowColor='transparent';plank(-262,-23,524,46,.98);g.restore();
  for(const [x,y,w,h,t] of [[0,0,46,328,1.02],[466,0,46,328,.96],[0,0,512,44,1.08],[0,284,512,44,.94]]){g.save();g.shadowColor='rgba(0,0,0,.75)';g.shadowBlur=12;g.fillStyle='#5d4229';g.fillRect(x,y,w,h);g.restore();plank(x,y,w,h,t);}
  for(const x of [15,31,481,497])for(const y of [14,30,298,314])nail(x,y);for(const x of [23,489])for(const y of [84,132,180,228])nail(x,y);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;const crate=new T.MeshStandardMaterial({map:tex,roughness:.9});if(!OLD)crate.userData.mxKind='model';if(!OLD)crate.userData.mxWash=false;
  for(const s of layout.landmarks){
   const F=ROOFS[s.id],eave=eaveOf(s);
   if(F)surfaces.push({field:F,id:s.id,foot:{minX:s.x-s.w/2,maxX:s.x+s.w/2,minZ:s.z-s.d/2,maxZ:s.z+s.d/2}});else if(s.id!=='gardens')surfaces.push({minX:s.x-s.w/2,maxX:s.x+s.w/2,minZ:s.z-s.d/2,maxZ:s.z+s.d/2,top:s.h,bottom:s.h-.4,roof:true,id:s.id});
   // Crates go against the model's real facade: scan in from outside along the row for the first cell near the eave.
   const side=s.x<12?-1:1,step=2.55;const tops=[];let t=0;do{t+=step;tops.push(+t.toFixed(2));}while(eave-t>3.1);
   const facadeX=z=>{const wall=s.x+side*s.w/2;if(!F)return wall;const r=Math.floor((z-F.minZ)/F.cell);if(r<0||r>=F.rows)return wall;for(let k=0;k<F.cols;k++){const c=side<0?k:F.cols-1-k,h=F.h[r*F.cols+c];if(h>3)return F.minX+(c+(side<0?0:1))*F.cell;}return wall;};
   const z0=F?F.minZ+2.2:s.z-s.d/2+1.6,zMax=F?F.minZ+F.rows*F.cell-2.2:s.z+s.d/2-1;
   tops.forEach((top,i)=>{const z=z0+i*2.05;if(z+1>zMax)return;const a=facadeX(z-.9),b=facadeX(z+.9);if(a==null||b==null)return;const fx=side<0?Math.min(a,b):Math.max(a,b);const x=fx+side*1.02;
    const p=new T.Group();p.position.set(x,0,z);staticRoot.add(p);
    for(let y=0;y<top-.01;y+=1.275){const h=Math.min(1.275,top-y);box(p,crate,0,y+h/2,0,2,h,2);}
    walls.push([x,z,2,2,top]);climbs.push({x,z,top,id:s.id});});
  }}
 // The expedition begins deliberately at this bell, in the existing temple approach.
 const templeBell=new T.Group();templeBell.name='Moon Temple hunt bell';templeBell.position.set(-12,0,-32.5);root.add(templeBell);
 // A cast bell with a real wall and lip, hung by its crown from an oak headstock in an iron frame; the notice reads from both sides.
 const bellCast=new T.LatheGeometry([[.03,.36],[.13,.345],[.19,.29],[.215,.2],[.225,.06],[.25,-.08],[.3,-.2],[.385,-.3],[.43,-.33],[.42,-.355],[.37,-.35],[.27,-.19],[.2,.05],[.17,.24],[0,.29]].map(([r,h])=>new T.Vector2(r,h)),28),bellBand=new T.TorusGeometry(1,.035,5,28).rotateX(Math.PI/2),bellOak=new T.MeshStandardMaterial({color:0x5a3b23,roughness:.85});
 for(const x of [-.72,.72]){box(templeBell,charcoal,x,1.35,0,.1,2.7,.1);box(templeBell,charcoal,x,.04,0,.2,.08,.62);for(const z of [-1,1]){const stay=box(templeBell,charcoal,x,.42,z*.15,.05,.86,.05);stay.rotation.x=-z*.32;}mesh(templeBell,orb,brass,x,2.76,0,.075,.085,.075);}
 box(templeBell,bellOak,0,2.6,0,1.36,.17,.17);for(const x of [-.17,.17])box(templeBell,charcoal,x,2.6,0,.045,.19,.19);
 for(const x of [-.055,.055])box(templeBell,brass,x,2.49,0,.035,.12,.05);
 mesh(templeBell,bellCast,brass,0,2.1,0);for(const [r,y] of [[.222,2.27],[.232,2.14],[.345,1.84]])mesh(templeBell,bellBand,brass,0,y,0,r,.4,r);
 mesh(templeBell,lampBar,charcoal,0,1.95,0,1.6,.5,1.6);mesh(templeBell,orb,charcoal,0,1.7,0,.065,.075,.065);
 const bellMap=new T.MeshBasicMaterial({map:glyphTexture('RING TO BEGIN')});box(templeBell,charcoal,0,1.05,0,1.42,.74,.04);
 for(const s of [1,-1]){const bellSign=new T.Mesh(new T.PlaneGeometry(1.34,.67),bellMap);bellSign.position.set(0,1.05,s*.023);if(s<0)bellSign.rotation.y=Math.PI;templeBell.add(bellSign);}
 // Publish the same deterministic collision authority used by the expedition server.
 const authority=window.createExpeditionWorld?.({layout,roofs:ROOFS});
 if(authority){walls.splice(0,walls.length,...authority.walls);surfaces.splice(0,surfaces.length,...authority.surfaces);climbs.splice(0,climbs.length,...authority.climbs.map(c=>({x:c.x,z:c.z,top:c.y,id:c.id})));}
 // Destruction (landmark-breaker.js): the modelled buildings break apart. When one changes, its walls are cut into short
 // pieces and only the pieces still standing are kept, at the height of what stands; its roof drops where it has gone.
 // Everything is kept as it was, to put back on reset.
 // Walls tagged `extra` (added on top of the district by the look layers: furniture, the temple hall's own walls) are
 // never cut here and never put back from the copy: their owners follow the damage themselves through onDamage.
 const original={walls:null,roofs:new Map(),surfaces:new Map()},damageHooks=[];
 function followDamage(st){
  const s=st.site,inside=W=>Math.abs(W[0]-s.x)<s.w/2+.6&&Math.abs(W[1]-s.z)<s.d/2+.6;
  original.walls??=walls.filter(W=>!W.extra).map(W=>W.slice());
  const mine=original.walls.filter(W=>inside(W)&&!W.ruinOf),keep=walls.filter(W=>W.extra||(!inside(W)&&W.ruinOf!==s.id)),C=breaker.C,pieces=[];
  for(const W of mine){const long=W[2]>=W[3],len=long?W[2]:W[3],n=Math.max(1,Math.round(len/C));
   for(let i=0;i<n;i++){const t=-len/2+(i+.5)*len/n,x=W[0]+(long?t:0),z=W[1]+(long?0:t),col=breaker.column(s.id,x,z);
    // A hole blown through the foot of a wall is a way in: the piece starts above it (W[5], its bottom), so you can crawl
    // through a low hole and walk through a tall one.
    const g=col?.gone?breaker.gap?.(s.id,x,z,long):null,h=col?.gone?Math.min(W[4],g?g.top:col.top):W[4];if(h<.3)continue;const bottom=g&&g.bottom>.3&&g.bottom<h-.3?g.bottom:0;
    const P=long?[x,z,len/n,W[3],h]:[x,z,W[2],len/n,h];if(bottom)P.push(bottom);pieces.push(P);}}
  // Fallen sections are cover and footing: a wall to the height of each, and a surface on top to stand on.
  const lying=breaker.ruins?.(s.id)||[];
  for(const b of lying){const W=[(b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2,Math.max(.4,b.maxX-b.minX),Math.max(.4,b.maxZ-b.minZ),b.top];W.ruinOf=s.id;pieces.push(W);}
  for(let i=surfaces.length-1;i>=0;i--)if(surfaces[i].ruinOf===s.id)surfaces.splice(i,1);
  for(const b of lying)surfaces.push({minX:b.minX,maxX:b.maxX,minZ:b.minZ,maxZ:b.maxZ,top:b.top,bottom:b.top-.4,roof:true,id:s.id,ruinOf:s.id});
  walls.splice(0,walls.length,...keep,...pieces);walls.revision=(walls.revision||0)+1;
  const F=ROOFS[s.id];
  if(F){if(!original.roofs.has(s.id))original.roofs.set(s.id,F.h.slice());const h0=original.roofs.get(s.id);
   for(let r=0;r<F.rows;r++)for(let c=0;c<F.cols;c++){const i=r*F.cols+c,col=breaker.column(s.id,F.minX+(c+.5)*F.cell,F.minZ+(r+.5)*F.cell);F.h[i]=col?.gone?Math.min(h0[i],col.top):h0[i];}}
  for(const sf of surfaces)if(sf.id===s.id&&sf.roof&&!sf.field&&!sf.route){if(!original.surfaces.has(sf))original.surfaces.set(sf,[sf.top,sf.bottom]);const [t0,b0]=original.surfaces.get(sf),col=breaker.column(s.id,(sf.minX+sf.maxX)/2,(sf.minZ+sf.maxZ)/2);
   if(col?.gone&&col.top<t0-1){sf.top=-50;sf.bottom=-51;}else{sf.top=t0;sf.bottom=b0;}}
  for(const f of damageHooks)try{f(s.id,st);}catch(e){console.warn('landmark damage hook',e);}
 }
 const breaker=window.createLandmarkBreaker?.({T,phone,onChange:followDamage,hurt:(...a)=>breakerHooks.hurt?.(...a),sound:(...a)=>breakerHooks.sound?.(...a),draw:()=>breakerHooks.draw?.()})||null;
 const breakerHooks={};
 // Visible route decks use the exact same dimensions as the shared collision source.
 for(const b of authority?.routeSurfaces||[]){box(staticRoot,b.id==='observatory-challenge'?charcoal:marble,(b.minX+b.maxX)/2,(b.top+b.bottom)/2,(b.minZ+b.maxZ)/2,b.maxX-b.minX,b.top-b.bottom,b.maxZ-b.minZ);}
 for(const cue of authority?.routeCues||[]){const sign=new T.Mesh(new T.PlaneGeometry(2.2,.85),new T.MeshBasicMaterial({map:glyphTexture(cue.label),side:T.DoubleSide}));sign.position.set(cue.x,cue.y+1.25,cue.z);staticRoot.add(sign);box(staticRoot,brass,cue.x,cue.y+.45,cue.z,.05,.9,.05);box(staticRoot,copper,cue.x,cue.y+.025,cue.z,.5,.05,.65);}
 // Collapse repeated architecture to instanced batches, preserving real geometry at low draw cost.
 staticRoot.updateMatrixWorld(true);const batches=new Map();staticRoot.traverse(o=>{if(!o.isMesh)return;const key=o.geometry.uuid+o.material.uuid;if(!batches.has(key))batches.set(key,{geometry:o.geometry,material:o.material,matrices:[]});batches.get(key).matrices.push(o.matrixWorld.clone());});
 // Small pieces that share a material but not a shape (each paving slab has its own picture coordinates) are joined into one:
 // forty slabs were forty draws a frame.
 if(!OLD&&window.mergeStaticMeshes){const few=new T.Group();for(const [key,b] of [...batches])if(!b.material.transparent&&b.geometry.attributes.position.count*b.matrices.length<=4000){for(const matrix of b.matrices){const m=new T.Mesh(b.geometry,b.material);m.matrixAutoUpdate=false;m.matrix.copy(matrix);few.add(m);}batches.delete(key);}
  window.mergeStaticMeshes(T,few,{minGroup:1});for(const m of few.children){m.updateMatrix();batches.set(m.uuid,{geometry:m.geometry,material:m.material,matrices:[m.matrix.clone()]});}}
 root.remove(staticRoot);for(const batch of batches.values()){const m=new T.InstancedMesh(batch.geometry,batch.material,batch.matrices.length);batch.matrices.forEach((matrix,i)=>m.setMatrixAt(i,matrix));m.receiveShadow=true;m.computeBoundingSphere?.();root.add(m);}
 const nearest=[null,null,null],distances=[Infinity,Infinity,Infinity],watcherTarget=new T.Vector3();
 const lightPool=[0,1,2].map(()=>{const l=new T.PointLight(0xffc68c,0,13,1.7);l.name='District lamp';scene.add(l);return l;});
 // Live shadows from the nearest lamps (desktop High, setLampShadows(n)): the first n pooled lamps are lit by their own
 // shadow-casting lights instead (worlds.js mirrors plain point lights through its stable pool, which cannot cast). The
 // count only changes with the graphics setting, as it is part of every material's program. A shadowed lamp further
 // than SHADOW_REACH from you fades its shadow out and stops re-rendering it. The static world's lamp shadow is in the bake
 // (eden-baked-light.js), so only characters land in the cube maps: their shadow cameras see layer SHADOW_LAYER alone,
 // which is switched on for every skinned mesh (people, bots, you) every couple of seconds. That keeps the maps cheap,
 // nothing is darkened twice, and props or models that never registered with the bake cannot shade a lamp from inside
 // its own lantern.
 const SHADOW_REACH=16,SHADOW_LAYER=7,shadowPool=[],shadowRenderer=()=>window.breakThyRuleShowroom?.renderer?.();let castersAt=-1e9;
 function tagCasters(time){if(time-castersAt<2)return;castersAt=time;scene.traverse(o=>{if(o.isSkinnedMesh&&o.castShadow)o.layers.enable(SHADOW_LAYER);});}
 // Turning lamp shadows down (adaptive quality giving up) darkens the spare shadow lamps rather than removing them:
 // a change in the number of shadow-casting lights recompiles every lit shader on screen, a freeze of most of a second.
 let activeShadows=0;
 function setLampShadows(n){n=Math.max(0,Math.min(3,n|0));activeShadows=n;
  while(shadowPool.length<n){const l=new T.PointLight(0xffc68c,0,13,1.7);l.name='District lamp (shadow)';l.userData.nightLamp=true;l.castShadow=true;
   Object.assign(l.shadow,{bias:-.003,normalBias:.035,radius:2,autoUpdate:false});l.shadow.mapSize.set(512,512);l.shadow.camera.near=.2;l.shadow.camera.layers.set(SHADOW_LAYER);scene.add(l);shadowPool.push(l);castersAt=-1e9;}}
 setLampShadows(window.edenLampShadows);
 const pageRoot=new T.Group();root.add(pageRoot);const pages=new Map();
 const pageMat=new T.MeshStandardMaterial({color:0xe0cfa2,roughness:1,side:T.DoubleSide});let fairs=null,had=-1;
 // Each hunt hides eight random sheets of the World's Fairs book (eden-bag.js); they are dealt again when a new hunt begins.
 function setPages(list,collected){if(window.edenBag&&(!fairs||collected.length<had)){fairs=window.edenBag.deal(8);pages.forEach((p,id)=>{const s=p.getObjectByName('Lost page');if(s)s.material=window.edenBag.material(T,fairs[id%8]);});}had=collected.length;for(const item of list){let p=pages.get(item.id);if(!p){p=new T.Group();p.name='Lost page '+(item.id+1);const sheet=fairs?window.edenBag.sheet(T,fairs[item.id%8],.68):new T.Mesh(new T.PlaneGeometry(.48,.68),pageMat);sheet.position.set(0,1.25,0);p.add(sheet);sheet.rotation.x=-.17;box(p,charcoal,0,.45,0,.5,.9,.5);box(p,brass,0,.93,0,.65,.06,.65);pageRoot.add(p);pages.set(item.id,p);}p.position.set(item.x,0,item.z);p.visible=!collected.includes(item.id);}}
 const watcher=new T.Group();watcher.name='The Attendant';scene.add(watcher);watcher.visible=false;
 const robe=new T.MeshStandardMaterial({color:0x10151a,roughness:.87}),mask=new T.MeshStandardMaterial({color:0xe0dccc,roughness:.45});
 mesh(watcher,new T.CylinderGeometry(.21,.38,2.3,16),robe,0,1.48,0);mesh(watcher,orb,robe,0,2.72,0,.36,.25,.2);
 mesh(watcher,orb,mask,0,3.22,.02,.16,.3,.13);for(const side of [-1,1]){mesh(watcher,orb,charcoal,side*.065,3.26,.14,.035,.052,.016);mesh(watcher,shaft,robe,side*.16,.32,0,.065,.6,.075);}
 const arms=[];for(const side of [-1,1]){const arm=new T.Group();arm.position.set(side*.31,2.74,0);mesh(arm,shaft,robe,side*.08,-.75,0,.065,1.6,.065);mesh(arm,orb,mask,side*.08,-1.6,0,.055,.18,.055);arm.rotation.z=side*.10;watcher.add(arm);arms.push(arm);}
 box(watcher,brass,0,2.3,.245,.04,.75,.035);const sigil=mesh(watcher,new T.TorusGeometry(.12,.018,6,24),brass,0,2.61,.24);
 // The real body (watcher-body.js) takes over from this stand-in once its model has loaded.
 window.EdenWatcherBody?.dress(T,watcher);
 let snapshot=null;
 // The host registers the static root after its geometry-merging pass.
 return {root,watcher,walls,lamps,breaker,breakerHooks,
  // onDamage(fn): fn(landmarkId) after a landmark's walls follow a blast, a topple or the reboot (look layers use it).
  // dropWalls(test): take walls out for good (also from the copy the reboot puts back).
  fairOf:id=>fairs?.[id%8]??null,prefetch,onDamage(fn){damageHooks.push(fn);},dropWalls(test){let n=0;for(const list of [walls,original.walls])if(list)for(let i=list.length-1;i>=0;i--)if(test(list[i])){list.splice(i,1);if(list===walls)n++;}walls.revision=(walls.revision||0)+1;return n;},routes:authority?.routes||[],setPages,setLOD(on){lodEnabled=!!on;},setLampShadows(n){if((n|0)!==activeShadows&&!disposed)setLampShadows(n);},get lampShadows(){return activeShadows;},prepare(ids){if(disposed)return;if(ids.length>=layout.landmarks.length&&!phone)retainPrepared=true;for(const id of ids)if(modelState[id]==='waiting')priorityModels.add(id);},dispose(){disposed=true;snapshot=null;pendingModels.length=0;priorityModels.clear();for(const entry of loadedModels.values())releaseModel(entry.scene);loadedModels.clear();window.edenBaked?.unregisterStatic(root);for(const light of lightPool)scene.remove(light);setLampShadows(0);},setState(value){if(disposed)return;if(value&&value.code!==snapshot?.code)watcher.position.set(value.watcher.x,value.watcher.y||0,value.watcher.z);snapshot=value;watcher.visible=!!value&&(value.phase==='playing'||value.phase==='lost')&&value.huntStarted!==false;if(value)setPages(value.pages,value.collected);else pageRoot.visible=false;},
  // feet: the height of the player's feet, when known: walls lower than a step up from there do not block.
  // Same answer as testing every wall, through a 4 m grid of them (rebuilt when walls are added): called for every step.
  blocks(p,feet=null){if(feet==null&&window.parkourGrips?.onCart?.(p.x,p.z,.35))return true;/* bots, crowds and cars go round the leaf carts */const g=wallGrid();const list=g.cells.get(Math.floor(p.x/4)+','+Math.floor(p.z/4));if(!list)return false;for(let i=0;i<list.length;i++){const W=list[i],h=W[4]??99;if(Math.abs(p.x-W[0])<W[2]/2+.3&&Math.abs(p.z-W[1])<W[3]/2+.3&&(feet==null||h>feet+.45)&&!(W[5]>=(feet??0)+1.9))return true;}return false;},surfaces,climbs,
  clearGround(x,z){if(layout.arena&&Math.hypot(x-layout.arena.x,z-layout.arena.z)<layout.arena.r)return true;return layout.landmarks.some(s=>Math.abs(x-s.x)<s.w/2+3&&z-s.z>-s.d/2-4&&z-s.z<s.d/2+9)||layout.landmarks.some(s=>Math.abs(z-(s.z+s.d/2+3))<1.8&&x>Math.min(s.x,11.7)-1&&x<Math.max(s.x,11.7)+1);},
  update(time,viewer,night){if(disposed)return;if(breaker){breaker.update(Math.min(.1,Math.max(0,time-(breakerHooks.t??time))));breakerHooks.t=time;}root.visible=viewer.position.z<0;if(root.visible)streamModels(viewer);pageRoot.visible=!!snapshot;distances.fill(Infinity);nearest.fill(null);for(const p of lamps){const d=p.distanceToSquared(viewer.position);for(let i=0;i<3;i++)if(d<distances[i]){for(let j=2;j>i;j--){distances[j]=distances[j-1];nearest[j]=nearest[j-1];}distances[i]=d;nearest[i]=p;break;}}let shadowDirty=false;shadowPool.forEach((l,i)=>{if(i>=activeShadows){l.intensity=0;l.shadow.intensity=0;}});lightPool.forEach((pooled,i)=>{const own=i<activeShadows?shadowPool[i]:null,l=own||pooled;if(own)pooled.intensity=0;if(nearest[i])l.position.copy(nearest[i]);l.intensity=root.visible?night*(window.edenMatrix?(document.body?.classList.contains('expedition-entry')?16:22):10)*(1-(window.edenMatrix?.35:1)*(window.edenBaked?.nightStrength()||0)):0;
   if(own){const reach=Math.sqrt(distances[i]);l.shadow.intensity=1-T.MathUtils.smoothstep(reach,SHADOW_REACH-4,SHADOW_REACH);if(l.intensity>0&&l.shadow.intensity>0){l.shadow.needsUpdate=true;shadowDirty=true;}}});
   // The renderer only redraws shadow maps on request (app.js); a shadowed lamp in reach asks every frame, so moving
   // characters' shadows follow them (eden-lighting.js keeps the moon's map from redrawing with them).
   if(shadowDirty){tagCasters(time);const r=shadowRenderer();if(r){if('lampUpdate' in r.shadowMap)r.shadowMap.lampUpdate=true;else r.shadowMap.needsUpdate=true;}}if(snapshot){const w=snapshot.watcher;watcher.position.lerp(watcherTarget.set(w.x,w.y||0,w.z),.3);watcher.rotation.y=w.yaw;arms.forEach((a,i)=>{a.rotation.x=reduced?0:Math.sin(time*2+i*Math.PI)*.06;});sigil.material.emissive.set(0x503c22);sigil.material.emissiveIntensity=.2;}},
  inspect:()=>({lod:{enabled:lodEnabled,high:[...loadedModels.values()].filter(e=>e.scene.visible).length,low:[...loadedModels.values()].filter(e=>e.shell.visible).length},routes:(authority?.routes||[]).map(r=>({id:r.id,difficulty:r.difficulty,points:r.points.length})),routeDecks:authority?.routeSurfaces.length||0,landmarks:layout.landmarks.map(s=>({name:s.name,x:s.x,z:s.z})),batches:batches.size,theatre:modelState.playhouse==='model'?'model':'fallback',models:{...modelState},pages:pages.size,watcher:watcher.position.toArray()})
 };
};
