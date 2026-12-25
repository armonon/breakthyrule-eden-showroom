'use strict';
// The museum: a small white pavilion west of the library whose door opens onto a white gallery world, built like the
// black box's but hung with Break Thy Rule's own images. Hall A holds the art wall and the garment rack; a gallery
// corridor leads to Hall B, and from there a second gallery runs east until it fades into white. Hall B's west door
// opens onto the Broadcast Room (broadcast.js): walls of analog TVs looping three YouTube channels.
// Laid out in the doorway's frame (+x through the door, which faces east toward the library).
window.createMuseum=function createMuseum(T,pockets,{onChange=()=>{},camera=null,stage=null}={}){
 const width=2.2,height=3.4,m=.3,{rect}=pockets;
 const hallA={x0:.9,x1:9.6,z0:-4.45,z1:4.45,h:6},showroom=new T.Vector3(5.25,0,0); // the old pavilion layout, turned to face the door
 const galleryOne={x0:3.6,x1:6.6,z0:4.65,z1:44.65,h:4},hallB={x0:-4,x1:14,z0:44.85,z1:62.85,h:9},galleryTwo={x0:14.2,x1:262,z0:52.35,z1:55.35,h:4};
 // The far end of Gallery Two: a tall door left ajar, warm light round its edges (see buildEndDoor; museum-fall.js opens it).
 const endDoor={x:galleryTwo.x1,z0:53.25,z1:54.45,h:3,open:.38};
 const broadcastRoom={x0:-14.2,x1:-4.2,z0:49.35,z1:58.35,h:5},broadcastDoor={z0:51.85,z1:55.85,h:4};
 let broadcast=null,sculptures=null,sculptureLoading=false,sculptureRetryAt=0,exhibition=null,exhibitionLoading=false,exhibitionRetryAt=0,graffiti=null,graffitiLoading=false,graffitiRetryAt=0;
 const solids=[rect(showroom.x+3.1-.09-m,showroom.x+3.1+.09+m,-3.8-m,3.8+m),rect(showroom.x-4,showroom.x+3,hallA.z0,-2.6)];
 function loadSculptures(){
  if(sculptures||sculptureLoading||performance.now()<sculptureRetryAt)return;
  sculptureLoading=true;
  import('/museum-sculptures.js?v=warm-2').then(module=>{sculptures=module.createMuseumSculptures(T,{place,solids,onChange});onChange();})
   .catch(error=>{sculptureRetryAt=performance.now()+5000;console.warn('Museum sculpture display unavailable:',error.message);})
   .finally(()=>{sculptureLoading=false;});
 }
 function loadExhibition(){
  if(exhibition||exhibitionLoading||performance.now()<exhibitionRetryAt)return;
  exhibitionLoading=true;
  import('/museum-exhibition.js?v=warm-1').then(module=>module.createMuseumExhibition(T,{place,camera,stage,onChange}))
   .then(result=>{exhibition=result;onChange();})
   .catch(error=>{exhibitionRetryAt=performance.now()+5000;console.warn('Museum exhibition unavailable:',error.message);})
   .finally(()=>{exhibitionLoading=false;});
 }
 // The house art as graffiti along both hallways (museum-graffiti.js), streamed in as you walk.
 function loadGraffiti(){
  if(graffiti||graffitiLoading||performance.now()<graffitiRetryAt)return;
  graffitiLoading=true;
  import('/museum-graffiti.js?v=7').then(module=>{graffiti=module.createMuseumGraffiti(T,{place,onChange});onChange();})
   .catch(error=>{graffitiRetryAt=performance.now()+5000;console.warn('Museum graffiti unavailable:',error.message);})
   .finally(()=>{graffitiLoading=false;});
 }
 const body=rect(-1.25-m,4.5+m,-3-m,3+m),tunnel=rect(-2.5,1-.25,-width/2+m,width/2-m);
 const columns=[-2.55,-1.75,1.75,2.55].map(z=>new T.Vector3(-2.35,0,z));
 const place=pockets.place({name:'Museum',caption:['THE LOST EDEN ARCHIVE','MUSEUM / EXHIBITION, SCULPTURE & THE DAILY APPLE'],
  position:new T.Vector3(-9,0,-1),rotation:Math.PI,offset:new T.Vector3(-1000,0,0),width,height,beyond:1,behind:1.5,
  walk:[rect(-.7,1.2,-width/2+m,width/2-m),rect(hallA.x0+m,hallA.x1-m,hallA.z0+m,hallA.z1-m),
   rect(galleryOne.x0+m,galleryOne.x1-m,hallA.z1-.6,hallB.z0+.6),rect(hallB.x0+m,hallB.x1-m,hallB.z0+m,hallB.z1-m),
   rect(hallB.x1-.6,galleryTwo.x1-m,galleryTwo.z0+m,galleryTwo.z1-m),
   rect(broadcastRoom.x0+m,broadcastRoom.x1-m,broadcastRoom.z0+m,broadcastRoom.z1-m),rect(broadcastRoom.x1-.6,hallB.x0+.6,broadcastDoor.z0+m,broadcastDoor.z1-m),rect(34.3,45.7,67.3,76.7)],
  // the art wall and the garment rack (see adopt)
  solid:solids,
  blocksOutside:q=>(q.x>body[0]&&q.x<body[1]&&q.z>body[2]&&q.z<body[3]&&!(q.x>tunnel[0]&&q.x<tunnel[1]&&q.z>tunnel[2]&&q.z<tunnel[3]))||columns.some(c=>Math.hypot(q.x-c.x,q.z-c.z)<.19+m),
  enclosedOutside:q=>q.x>-1.25&&q.x<1&&Math.abs(q.z)<width/2,
  update:(camPos,inside)=>{
   // Walking up to the pavilion streams Hall A (pictures, its sculptures) as if you were standing just inside,
   // so crossing the threshold needs no loading screen and nothing arrives in front of you: within 40 m of the door it
   // starts (before the doorway draws the inside, at 30 m), beyond 55 m it lets go again. app.js compiles what arrives.
   // In another world (a Nu Apple match, whose streets lie within reach) the pavilion is hidden: nothing is streamed or kept.
   const r=place.toReal(camPos),door=Math.hypot(r.x,r.z);previewing=!inside&&place.real.visible&&door<(previewing?55:40)&&!document.body.classList.contains('fight-night');// nothing streams in during a bout
   // The graffiti (out of sight from the door) only in the last 12 m: Eden's spawn is inside the 40 m preview.
   const close=inside||previewing&&door<12;
   if(inside||previewing){loadSculptures();loadExhibition();}if(close)loadGraffiti();
   const at=previewing?entry():camPos;
   sculptures?.update(at,inside||previewing,inside);exhibition?.update(at,inside,previewing);graffiti?.update(at,close);broadcast?.update(camPos,inside);}});
 // A point just inside Hall A, in world space, for the walk-up preview.
 // Where the doorway stands in the garden and which way it faces (the jester guards it: jester-guard.js).
 const doorway={door:{x:-9,z:-1},out:{x:1,z:0},inside:()=>!!camera&&place.inside(camera.position)};
 let previewing=false;const entryPoint=new T.Vector3();
 function entry(){return place.far.localToWorld(entryPoint.set(3.2,1.7,0));}

 // Outside: plaster walls around a single doorway, a portico of four columns and a cornice.
 // Pale coursed stone, 2.4 m to the picture: every block is laid in metres (lay), so courses run on round the corners.
 const ashlar=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');let seed=41;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  g.fillStyle='#c9c7c0';g.fillRect(0,0,512,512);
  for(let row=0;row<6;row++)for(let i=0;i<3;i++){const w=512/3,h=512/6,x=i*w+(row%2)*w/2,y=row*h,v=236+rnd()*17|0;for(const at of [x,x-512]){g.fillStyle=`rgb(${v},${v-1},${v-5})`;g.fillRect(at+1.5,y+1.5,w-3,h-3);g.fillStyle='rgba(255,255,255,.7)';g.fillRect(at+1.5,y+1.5,w-3,1.5);g.fillStyle='rgba(120,116,104,.22)';g.fillRect(at+1.5,y+h-3.5,w-3,2);}}
  for(let i=0;i<5200;i++){const v=rnd()>.5?255:150;g.fillStyle=`rgba(${v},${v},${v-6},.13)`;g.fillRect(rnd()*512,rnd()*512,1+rnd()*3,1+rnd()*1.6);}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;})();
 const plaster=new T.MeshStandardMaterial({color:0xffffff,map:ashlar,roughness:1,emissive:0xffffff,emissiveMap:ashlar,emissiveIntensity:.3});
 function lay(g,x,y,z){const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;for(let i=0;i<P.count;i++){const X=P.getX(i)+x,Y=P.getY(i)+y,Z=P.getZ(i)+z,ax=Math.abs(N.getX(i)),ay=Math.abs(N.getY(i));U.setXY(i,(ay>.5?X:ax>.5?Z:X)/2.4,(ay>.5?Z:Y)/2.4);}return g;}
 const trim=new T.MeshStandardMaterial({color:0xf0ede4,roughness:.85,emissive:0xf0ede4,emissiveIntensity:.17});
 function block(x0,x1,y0,y1,z0,z1,material=plaster){
  const mesh=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),material);mesh.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  if(material===plaster)lay(mesh.geometry,mesh.position.x,mesh.position.y,mesh.position.z);
  mesh.castShadow=mesh.receiveShadow=true;place.real.add(mesh);return mesh;
 }
 // The building is solid apart from the short tunnel to the threshold (its white lining sits inside these blocks).
 block(-1.25,4.5,0,4.6,-3,-1.3);block(-1.25,4.5,0,4.6,1.3,3);block(-1.25,4.5,3.6,4.6,-1.3,1.3);block(1.2,4.5,0,3.6,-1.3,1.3);
 block(-2.75,4.7,4.6,4.85,-3.2,3.2,trim);block(-2.75,-1.25,4.45,4.6,-3.2,3.2,trim);block(-3,-1.25,0,.06,-3.2,3.2,trim);
 block(-1.32,-1.25,0,3.72,-1.42,-1.1,trim);block(-1.32,-1.25,0,3.72,1.1,1.42,trim);block(-1.32,-1.25,3.4,3.72,-1.42,1.42,trim);
 for(const c of columns){
  // Fluted: twenty hollows round the shaft.
  const round=new T.CylinderGeometry(.17,.19,4.2,80,1,true),rp=round.attributes.position,rn=round.attributes.normal;
  for(let i=0;i<rp.count;i++){const k=i%81%4,f=[1,.945,.92,.945][k],turn=[0,.5,0,-.5][k],nx=rn.getX(i),nz=rn.getZ(i);rp.setX(i,rp.getX(i)*f);rp.setZ(i,rp.getZ(i)*f);rn.setXYZ(i,nx+nz*turn,0,nz-nx*turn);}round.normalizeNormals();
  const shaft=new T.Mesh(round,trim);shaft.position.set(c.x,2.3,c.z);shaft.castShadow=true;place.real.add(shaft);
  block(c.x-.26,c.x+.26,4.33,4.45,c.z-.26,c.z+.26,trim);block(c.x-.25,c.x+.25,.06,.2,c.z-.25,c.z+.25,trim);
 }
 // The sides and the back: a plinth, pilasters, blind windows with a sill and a keystone, a string course, dentils under
 // the cornice and a low parapet. Drawn as two merged meshes; nothing stands out more than 14 cm, so the walls that stop you
 // are unchanged.
 {
  const light=[],shade=[];
  const add=(list,x0,x1,y0,y1,z0,z1)=>{const g=new T.BoxGeometry(x1-x0,y1-y0,z1-z0);g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);list.push(g.toNonIndexed());};
  // u runs along the wall, o stands out from it: one function for the two sides (z = ±3) and the back (x = 4.5)
  const walls=[(l,u0,u1,y0,y1,o)=>add(l,u0,u1,y0,y1,3,3+o),(l,u0,u1,y0,y1,o)=>add(l,u0,u1,y0,y1,-3-o,-3),(l,u0,u1,y0,y1,o)=>add(l,4.5,4.5+o,y0,y1,u0,u1)];
  const spans=[[-1.25,4.5],[-1.25,4.5],[-3,3]];
  walls.forEach((on,w)=>{const [a,b]=spans[w],bays=3,step=(b-a)/bays,side=w<2;
   on(light,a-(side?0:.09),b+(side?.09:0)+(side?0:.09),0,.42,.09);on(light,a,b,.42,.47,.06);on(light,a,b,4.02,4.12,.07);
   for(let i=0;i<=bays;i++){const c=Math.min(b-.2,Math.max(a+.2,a+i*step));on(light,c-.19,c+.19,.47,4.02,.06);on(light,c-.23,c+.23,.47,.62,.09);on(light,c-.24,c+.24,3.84,4.02,.1);}
   for(let i=0;i<bays;i++){const c=a+(i+.5)*step;on(shade,c-.42,c+.42,1.25,3.15,.004);
    on(light,c-.52,c-.42,1.2,3.15,.06);on(light,c+.42,c+.52,1.2,3.15,.06);on(light,c-.6,c+.6,1.08,1.2,.12);on(light,c-.58,c+.58,3.15,3.33,.08);on(light,c-.64,c+.64,3.33,3.4,.13);on(light,c-.09,c+.09,3.1,3.36,.12);
    on(light,c-.02,c+.02,1.2,3.15,.03);for(const y of [1.82,2.48])on(light,c-.42,c+.42,y-.02,y+.02,.03);}
   for(let u=a+.09;u<b-.05;u+=.27)on(light,u,u+.13,4.48,4.6,.12);
  });
  for(let z=-3.1;z<3.05;z+=.27)add(light,-2.83,-2.75,4.62,4.74,z,z+.13);
  add(light,-2.6,4.55,4.85,5.02,-3.05,-2.9);add(light,-2.6,4.55,4.85,5.02,2.9,3.05);add(light,4.4,4.55,4.85,5.02,-3.05,3.05);add(light,-2.6,-2.45,4.85,5.02,-3.05,3.05);
  // The glass: a still of what stands across the garden, sky over tree tops, with a slant of light.
  const pc=document.createElement('canvas');pc.width=128;pc.height=256;const pg=pc.getContext('2d'),sky=pg.createLinearGradient(0,0,0,256);sky.addColorStop(0,'#7fa3ab');sky.addColorStop(.55,'#a9bcb4');sky.addColorStop(1,'#6d7a68');pg.fillStyle=sky;pg.fillRect(0,0,128,256);
  for(let i=0;i<150;i++){const x=i*37%141-6,h=(Math.sin(x*.07)+Math.sin(x*.19+2))*13,y=150+h+(i*53%106);pg.fillStyle=['#3c4d3b','#4a5c44','#56694c'][i%3];pg.globalAlpha=.75;pg.beginPath();pg.arc(x,y,7+i%7,0,7);pg.fill();}
  pg.globalAlpha=.16;pg.fillStyle='#fff';pg.beginPath();pg.moveTo(0,150);pg.lineTo(128,30);pg.lineTo(128,82);pg.lineTo(0,202);pg.fill();pg.globalAlpha=1;
  const dim=pg.createLinearGradient(0,0,0,40);dim.addColorStop(0,'rgba(20,30,32,.55)');dim.addColorStop(1,'rgba(20,30,32,0)');pg.fillStyle=dim;pg.fillRect(0,0,128,40);
  {const small=document.createElement('canvas');small.width=14;small.height=28;const sg=small.getContext('2d');sg.imageSmoothingQuality='high';sg.drawImage(pc,0,0,14,28);pg.imageSmoothingEnabled=true;pg.globalAlpha=.85;pg.drawImage(small,0,0,128,256);pg.globalAlpha=1;}  // out of focus, as a reflection is
  const pane=new T.CanvasTexture(pc);pane.colorSpace=T.SRGBColorSpace;pane.anisotropy=4;
  const join=(list,material,name)=>{const g=new T.BufferGeometry();for(const key of ['position','normal','uv']){const size=key==='uv'?2:3,all=new Float32Array(list.reduce((n,b)=>n+b.attributes[key].array.length,0));let at=0;for(const b of list){all.set(b.attributes[key].array,at);at+=b.attributes[key].array.length;}g.setAttribute(key,new T.BufferAttribute(all,size));}
   const mesh=new T.Mesh(g,material);mesh.name=name;mesh.castShadow=material===trim;mesh.receiveShadow=true;place.real.add(mesh);};
  join(light,trim,'Museum mouldings');join(shade,new T.MeshStandardMaterial({map:pane,roughness:.5,emissive:0xffffff,emissiveMap:pane,emissiveIntensity:.12}),'Museum blind windows');
 }
 const sign=document.createElement('canvas');sign.width=1024;sign.height=128;
 const ink=sign.getContext('2d');ink.fillStyle='#4a4b48';ink.font='600 64px Georgia, serif';ink.textAlign='center';ink.textBaseline='middle';
 ink.letterSpacing='18px';ink.fillText('THE MUSEUM',512,66);
 const signTexture=new T.CanvasTexture(sign);signTexture.colorSpace=T.SRGBColorSpace;
 const plaque=new T.Mesh(new T.PlaneGeometry(3.6,.45),new T.MeshStandardMaterial({map:signTexture,transparent:true,roughness:1}));
 plaque.position.set(-1.33,4.08,0);plaque.rotation.y=-Math.PI/2;place.real.add(plaque);
 const here=pockets.white('Museum doorway',place.real);
 here.room(-1.05,1,-width/2,width/2,height,[{side:'w',from:-width/2,to:width/2}]);here.finish();

 // Inside: white rooms like the black box's.
 const there=place.white;
 there.room(-1,.7,-width/2,width/2,height,[{side:'e',from:-width/2,to:width/2}]);
 there.room(hallA.x0,hallA.x1,hallA.z0,hallA.z1,hallA.h,[{side:'w',from:-width/2,to:width/2,height},{side:'s',from:galleryOne.x0,to:galleryOne.x1,height:galleryOne.h}]);
 there.room(galleryOne.x0,galleryOne.x1,galleryOne.z0,galleryOne.z1,galleryOne.h,[{side:'n',from:galleryOne.x0,to:galleryOne.x1},{side:'s',from:galleryOne.x0,to:galleryOne.x1}]);
 there.room(hallB.x0,hallB.x1,hallB.z0,hallB.z1,hallB.h,[{side:'n',from:galleryOne.x0,to:galleryOne.x1,height:galleryOne.h},{side:'e',from:galleryTwo.z0,to:galleryTwo.z1,height:galleryTwo.h},{side:'w',from:broadcastDoor.z0,to:broadcastDoor.z1,height:broadcastDoor.h}]);
 there.room(galleryTwo.x0,galleryTwo.x1,galleryTwo.z0,galleryTwo.z1,galleryTwo.h,[{side:'w',from:galleryTwo.z0,to:galleryTwo.z1},{side:'e',from:endDoor.z0,to:endDoor.z1,height:endDoor.h}]);
 const endDoorApi=buildEndDoor();
 there.finish(); // the Broadcast Room builds its own shell (broadcast.js), so it can go dark
 if(camera&&stage&&window.createBroadcastRoom)broadcast=window.createBroadcastRoom(T,{place,room:broadcastRoom,door:broadcastDoor,camera,stage,fade:pockets.surface.uniforms,onChange});
 for(const area of broadcast?.solids||[])solids.push(rect(...area));

 // The art wall and garment rack move in from the old pavilion: Hall A is that pavilion, turned so the art wall faces
 // the door and the rack lines the north wall. The pavilion's camera views follow them.
 function adopt(room,rack){
  place.far.add(room);room.position.copy(showroom);room.rotation.set(0,-Math.PI/2,0);
  if(rack){room.add(rack);rack.position.set(-3.12,0,.5);rack.rotation.set(0,Math.PI/2,0);}
  room.updateMatrixWorld(true);
  // The new exhibition supplies this wall. Keep the garment rack and physical wall.
  room.traverse(node=>{if(node.userData.poster){node.parent.visible=false;node.raycast=()=>{};}});
 }
 const views=window.showroomCameraView,room=()=>place.far.getObjectByName('Break Thy Rule garden pavilion');
 window.showroomCameraView=function(aspect,view){
  const preset=views(aspect,view),hall=room();
  if(hall&&['approach','wall','lookbook','film'].includes(view)){const to=a=>hall.localToWorld(new T.Vector3(a[0]+10,a[1],a[2])).toArray();preset.position=to(preset.position);preset.aim=to(preset.aim);}
  return preset;
 };
 loadSculptures();
 loadExhibition();
 // The door at the end of the white: its leaf (a white-world piece on a hinge, so it shades and fades like the walls),
 // daylight behind it, a soft rim of that light round the frame and a wedge of it on the floor through the gap.
 // Everything warm fades into the white with distance like the rest of the gallery (pockets.surface's fade uniforms).
 function buildEndDoor(){
  const uniforms=pockets.surface.uniforms,fade='uniform float fadeNear,fadeFar;varying float vDist;varying vec2 vUv;';
  const glow=(fragment,extra={})=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{fadeNear:uniforms.fadeNear,fadeFar:uniforms.fadeFar,...extra},
   vertexShader:`${fade}void main(){vUv=uv;vec4 view=viewMatrix*modelMatrix*vec4(position,1.);vDist=length(view.xyz);gl_Position=projectionMatrix*view;}`,
   fragmentShader:`${fade}uniform vec2 rect;void main(){float far=smoothstep(fadeNear,fadeFar,vDist);${fragment}
    #include <colorspace_fragment>
   }`});
  const warm='vec3(1.,.72,.36)',{x,z0,z1,h,open}=endDoor,w=z1-z0,zc=(z0+z1)/2;
  // Daylight beyond: brightest low in the middle, like sun on a lawn outside.
  const beyond=new T.Mesh(new T.PlaneGeometry(w+.1,h+.1),glow(`vec3 c=mix(vec3(1.,.93,.78),${warm},smoothstep(.2,1.,vUv.y));gl_FragColor=vec4(mix(c,vec3(1.),far),1.);`));
  beyond.material.transparent=false;beyond.position.set(x+.21,h/2,zc);beyond.rotation.y=-Math.PI/2;place.far.add(beyond);
  // The rim: light leaking past the frame onto the wall, strongest at the opening's edge and along the latch side.
  const pad=.55,rim=new T.Mesh(new T.PlaneGeometry(w+pad*2,h+pad),glow(`vec2 p=vec2(vUv.x*rect.x,vUv.y*rect.y)-vec2(${pad.toFixed(2)},0.);
    vec2 o=max(vec2(-p.x,-p.y),p-vec2(${w.toFixed(2)},${h.toFixed(2)}));float d=max(max(o.x,o.y),0.);if(max(o.x,o.y)<0.)discard;
    float a=exp(-d*7.)*.85+exp(-d*2.2)*.3;a*=1.-far;gl_FragColor=vec4(${warm},a);`,{rect:{value:new T.Vector2(w+pad*2,h+pad)}}));
  rim.position.set(x-.012,(h+pad)/2,zc);rim.rotation.y=-Math.PI/2;rim.renderOrder=2;place.far.add(rim);
  // The leaf, hinged on the far (z1) jamb and swung a little into the gallery.
  const hinge=new T.Group();hinge.position.set(x+.06,0,z1);hinge.rotation.y=open;place.far.add(hinge);
  const leaf=pockets.white('Museum end door',hinge),leafBox=leaf.solid(0,.05,.01,h-.035,-w+.025,0);leaf.edges(leafBox);
  const handle=leaf.solid(-.07,0,1.02,1.08,-w+.16,-w+.1);leaf.edges(handle);leaf.solid(-.07,-.02,1.0,1.1,-w+.14,-w+.12);
  for(const y of [.45,1.75])leaf.outline(-.004,-.004,y,y+(y<1?.9:1.05),-w+.17,-.17);
  const leafMesh=leaf.finish();
  // The wedge of light on the floor through the gap on the latch side, spreading into the gallery.
  const reach=4.2,g=new T.BufferGeometry(),edgeX=x+.06-w*Math.sin(open),edgeZ=z1-w*Math.cos(open);
  g.setAttribute('position',new T.Float32BufferAttribute([x,.004,z0,edgeX,.004,edgeZ+.02,x-reach,.004,galleryTwo.z0+.03,x-reach*.92,.004,z0+.9],3));
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,0,1,1,0,1,1],2));g.setIndex([0,2,1,1,2,3]);
  const spill=new T.Mesh(g,glow(`float a=pow(1.-vUv.x,1.4)*smoothstep(0.,.35,vUv.y)*smoothstep(1.,.65,vUv.y)*.8*(1.-far);gl_FragColor=vec4(${warm},a);`));
  spill.renderOrder=2;place.far.add(spill);
  for(const m of [beyond,rim,spill])m.raycast=()=>{};
  const api={mesh:leafMesh,marker:new T.Vector3(),
   // World point in front of the door (for the prompt) and whether a player at `point` is close enough to open it.
   point(){return place.far.localToWorld(api.marker.set(x-.35,1.7,zc));},
   near(point,reach=3){const l=place.toFar(point);return l.x>x-reach&&Math.abs(l.z-zc)<1.6;}};
  leafMesh.userData.onPick=()=>museumApi.onEndDoor?.();
  return api;
 }
 async function prepare(position,progress=()=>{}){
  loadSculptures();loadExhibition();const until=performance.now()+6000;
  // A slow/failed download continues as ordinary nearby streaming, never an
  // unbounded loading screen. Updates and uploads are spread across frames.
  while(performance.now()<until){
   if(!place.inside(camera.position))break;
   sculptures?.update(position,true);exhibition?.update(position,true);onChange();
   const art=exhibition?.inspect(),stat=sculptures?.inspect();
   if(art&&stat&&!art.active&&!stat.active&&art.loaded>0)break;
   progress(Math.min(.9,1-(until-performance.now())/6000));
   await new Promise(resolve=>setTimeout(resolve,50));
  }
 }
 const museumApi=Object.assign(place,{doorway,endDoor:endDoorApi,onEndDoor:null,adopt,prepare,previewing:()=>previewing,ready:()=>{const a=exhibition?.inspect();return !!a&&a.loaded>0&&!a.active;},pickables:[...(broadcast?.pickables||[]),endDoorApi.mesh],broadcast:()=>broadcast,sculptures:()=>sculptures,exhibition:()=>exhibition,graffiti:()=>graffiti});
 return museumApi;
};
