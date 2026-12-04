'use strict';
// Fruit Life Studios: a film lot in the free world, just south of the district's doorway. Every stage is a set from the
// cartoon: Eden's courtyard, the Dream Gallery, the island of the Sea-Kings, the garden at the end of the world, and a
// backlot. The ground is kept flat and clear by the world generator (openWorldStudio in open-world-config.js).
// Look: real CC0 surfaces (Poly Haven, /assets/fruitlife/textures) on simple shapes, projected by world position so
// they never stretch; marble and gold reflect a small night environment; marquee bulbs chase round the signs; warm
// pools of light, hazy beams and soft shadows. Simple shapes are merged into one mesh per material.
// The fruit, animals and Kenney props are GLB files in /assets/fruitlife/. Any piece named with SWAP is replaced by
// /assets/fruitlife/modly/<name>.glb once that file exists.
(function(root){
root.createStudioLot=function(T,parent,{studio,phone=false,assets=null,tint=null,renderer=null,onShadows=null}={}){
 const lot=new T.Group();lot.name='Fruit Life Studios';parent.add(lot);
 let clapNeedle=null;
 const walls=[],models=[],mixers=[],cast=[],swaps=[],searchlights=[],bulbs=[],X0=studio.minX,X1=studio.maxX,Z0=studio.minZ,Z1=studio.maxZ,MX=(X0+X1)/2;
 const dim=tint?tint.clone().multiplyScalar(phone?6.6:6.2):new T.Color(1,1,1);   // moonlight: a little below daylight, slightly blue
 const TEX='/assets/fruitlife/textures/';

 /* ------------------------------------------------------------- surfaces */
 // A small night environment for reflections: deep blue sky, warm lamp glow low down, a few bright windows.
 let env=null;
 if(renderer&&T.PMREMGenerator){try{
  const s=new T.Scene(),g=new T.SphereGeometry(10,24,12),c=document.createElement('canvas');c.width=16;c.height=128;const x=c.getContext('2d'),gr=x.createLinearGradient(0,0,0,128);
  gr.addColorStop(0,'#0c1530');gr.addColorStop(.45,'#1d2a4a');gr.addColorStop(.6,'#8a5a3a');gr.addColorStop(1,'#2a2018');x.fillStyle=gr;x.fillRect(0,0,16,128);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;s.add(new T.Mesh(g,new T.MeshBasicMaterial({map:t,side:T.BackSide})));
  for(let i=0;i<8;i++){const p=new T.Mesh(new T.PlaneGeometry(2,1.2),new T.MeshBasicMaterial({color:new T.Color(3,2.4,1.6),side:T.DoubleSide}));const a=i/8*Math.PI*2;p.position.set(Math.cos(a)*8,.6+(i%3)*.8,Math.sin(a)*8);p.lookAt(0,1,0);s.add(p);}
  const pm=new T.PMREMGenerator(renderer);env=pm.fromScene(s,.02).texture;pm.dispose();g.dispose();t.dispose();}catch(e){console.warn('Studio lot: no reflections',e);}}
 const loader=new T.TextureLoader(),texCache=new Map();
 const tex=(file,srgb)=>{let t=texCache.get(file);if(!t){t=loader.load(TEX+file);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=phone?1:8;if(srgb)t.colorSpace=T.SRGBColorSpace;texCache.set(file,t);}return t;};
 // tile = metres per repeat of the picture
 const SURF={
  marble:{t:'marble_01',tile:3,r:.22,c:'#f6f1e8',env:.9},cobble:{t:'cobblestone_01',tile:2.6,r:.75},asphalt:{t:'asphalt_02',tile:5,r:.92,c:'#9a9a9a'},
  deck:{t:'wood_floor_deck',tile:3,r:.6},plaster:{t:'clay_plaster',tile:4,r:.92,c:'#f4e6cc'},sandblock:{t:'large_sandstone_blocks',tile:3.2,r:.85},
  sandpave:{t:'red_sandstone_pavement',tile:3,r:.8},sandstone:{t:'old_sandstone_02',tile:2,r:.75},parquet:{t:'herringbone_parquet',tile:2.4,r:.5,env:.15,c:'#c9a27a'},
  velvet:{t:'velour_velvet',tile:1.6,r:.95,c:'#c23848'},seastone:{t:'seaworn_stone_tiles',tile:3,r:.6,env:.4},grass:{t:'aerial_grass_rock',tile:7,r:.95},
  bark:{t:'bark_brown_01',tile:1.6,r:.9},roof:{t:'clay_roof_tiles',tile:2,r:.75},plate:{t:'metal_plate',tile:2,r:.45,m:.7,c:'#c8ccd2',env:1},
  gold:{c:'#f0b848',r:.25,m:1,env:1.4},brass:{c:'#c9963a',r:.35,m:1,env:1.2},chrome:{c:'#d8dde4',r:.15,m:1,env:1.4},iron:{c:'#2c2f36',r:.5,m:.8,env:.8},
  water:{c:'#2f86d0',r:.04,m:.2,env:1.6,e:'#0a2a50'},redpaint:{c:'#b52e28',r:.45,env:.4},blackpaint:{c:'#141416',r:.35,env:.5},
 };
 const mats=new Map();
 function mat(spec,{glow=0}={}){
  const k=spec+':'+glow;let m=mats.get(k);if(m)return m;
  if(glow){m=new T.MeshBasicMaterial({color:new T.Color(spec).multiplyScalar(glow)});mats.set(k,m);return m;}
  const S=SURF[spec]||{c:spec,r:.7};
  m=new T.MeshStandardMaterial({color:new T.Color(S.c||'#ffffff').multiply(dim),roughness:S.r,metalness:S.m||0});
  if(S.t){m.map=tex(S.t+'_diff.jpg',true);m.normalMap=tex(S.t+'_nor.jpg',false);m.normalScale.set(.9,.9);m.userData.tile=S.tile;}
  if(env){m.envMap=env;m.envMapIntensity=S.env??.25;}
  if(S.e)m.emissive=new T.Color(S.e);
  mats.set(k,m);return m;}

 /* ---------------------------------------------------------- shape helpers */
 const statics=new T.Group();lot.add(statics);
 const put=(geo,m,x,y,z,ry=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.y=ry;statics.add(o);return o;};
 const box=(w,h,d,s,x,y,z,o={})=>put(new T.BoxGeometry(w,h,d),mat(s,o),x,y+h/2,z,o.ry||0);
 const cyl=(r0,r1,h,s,x,y,z,o={})=>put(new T.CylinderGeometry(r0,r1,h,o.seg||24),mat(s,o),x,y+h/2,z);
 const ball=(r,s,x,y,z,o={})=>put(o.facets?new T.IcosahedronGeometry(r,o.facets):new T.SphereGeometry(r,o.seg||20,14),mat(s,o),x,y,z);
 const solid=(x,z,w,d,top)=>walls.push([x,z,w,d,top]);
 const solidBox=(w,h,d,s,x,y,z,o={})=>{const m=box(w,h,d,s,x,y,z,o);const r=o.ry?Math.abs(Math.sin(o.ry)):0;solid(x,z,r>.5?d:w,r>.5?w:d,y+h);return m;};
 const canvasTex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=phone?1:8;return t;};
 // A sign: text painted on a canvas, lit from inside.
 function sign(text,w,h,{bg='#2a1a10',fg='#ffd98a',font='Georgia,serif',weight=700,glow=1}={}){
  const t=canvasTex(1024,Math.max(64,Math.round(1024*h/w)),(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);let size=H*.62;g.font=`${weight} ${size}px ${font}`;
   while(g.measureText(text).width>W*.9&&size>10){size*=.92;g.font=`${weight} ${size}px ${font}`;}
   g.textAlign='center';g.textBaseline='middle';g.shadowColor=fg;g.shadowBlur=H*.12;g.fillStyle=fg;g.fillText(text,W/2,H*.54);g.shadowBlur=0;g.fillText(text,W/2,H*.54);});
  return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,color:new T.Color(glow,glow,glow)}));}
 const placeSign=(text,w,h,x,y,z,ry=0,o)=>{const s=sign(text,w,h,o);s.position.set(x,y,z);s.rotation.y=ry;lot.add(s);return s;};
 // Marquee bulbs round a rectangle facing the way ry points; they chase in the update loop.
 function marquee(x,y,z,w,h,ry,gap=.42){const n=Math.max(2,Math.round(w/gap)),m=Math.max(2,Math.round(h/gap)),pts=[];
  for(let i=0;i<n;i++){const u=-w/2+i*w/(n-1);pts.push([u,h/2],[u,-h/2]);}for(let j=1;j<m-1;j++){const v=-h/2+j*h/(m-1);pts.push([-w/2,v],[w/2,v]);}
  const c=Math.cos(ry),s=Math.sin(ry);pts.forEach(([u,v],i)=>bulbs.push([x+u*c,y+v,z-u*s,i]));}
 // Pools of warm light on the ground, and hazy beams under stage lamps.
 const poolTex=canvasTex(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,214,150,.9)');r.addColorStop(.4,'rgba(255,190,120,.35)');r.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=r;g.fillRect(0,0,128,128);});
 const poolMat=new T.MeshBasicMaterial({map:poolTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2});
 const pools=[];const pool=(x,y,z,r,a=.55)=>pools.push([x,y,z,r,a]);
 const beamMat=new T.MeshBasicMaterial({color:0xffe3b8,transparent:true,opacity:phone?.035:.055,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
 const beam=(x,y,z,len,r)=>{if(phone)return;const b=new T.Mesh(new T.CylinderGeometry(.25,r,len,20,1,true),beamMat);b.position.set(x,y-len/2,z);lot.add(b);};
 const glowTex=canvasTex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,240,210,1)');r.addColorStop(.3,'rgba(255,205,140,.5)');r.addColorStop(1,'rgba(255,170,90,0)');g.fillStyle=r;g.fillRect(0,0,64,64);});
 const glows=[];const glow=(x,y,z)=>glows.push(x,y,z);

 /* ---------------------------------------------------------- the ground */
 box(X1-X0,.06,Z1-Z0,'asphalt',MX,0,(Z0+Z1)/2);
 const GZ=Z0+6;                 // the gate faces north, towards the district's doorway
 box(13,.08,Z1-GZ-6,'cobble',MX,0,(GZ+Z1)/2-2);
 box(4.4,.1,Z1-GZ-8,'#8c1a1f',MX,0,(GZ+Z1)/2-4);for(const s of [-1,1])box(.18,.12,Z1-GZ-8,'brass',MX+s*2.3,0,(GZ+Z1)/2-4);

 /* ------------------------------------------------------------ the gate */
 for(const s of [-1,1]){const x=MX+s*9;solidBox(3,11,3,'marble',x,.1,GZ);box(3.9,.9,3.9,'marble',x,0,GZ);box(3.4,.35,3.4,'gold',x,10.9,GZ);cyl(.9,1.1,.6,'marble',x,11.25,GZ);
  ball(1.2,'gold',x,12.9,GZ,{seg:32});for(const k of [-1,1])box(.18,10,.18,'gold',x+k*1.42,.9,GZ-1.42);pool(x,.12,GZ-3,4.5,.4);}
 box(22,2.6,2.8,'marble',MX,10.9,GZ);box(22.8,.45,3.3,'redpaint',MX,13.5,GZ);box(23,.18,3.4,'gold',MX,13.95,GZ);
 // the star on top
 {const st=new T.Shape();for(let i=0;i<10;i++){const r=i%2?1.1:2.4,a=i/10*Math.PI*2+Math.PI/2;i?st.lineTo(Math.cos(a)*r,Math.sin(a)*r):st.moveTo(Math.cos(a)*r,Math.sin(a)*r);}
  const g=new T.ExtrudeGeometry(st,{depth:.5,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:2});g.translate(0,0,-.25);put(g,mat('gold'),MX,16.6,GZ);solid(MX,GZ,22,3.3,14.2);}
 for(const s of [-1,1]){placeSign('FRUIT LIFE STUDIOS',17,1.9,MX,12.2,GZ-s*1.42,s>0?Math.PI:0,{bg:'#3a0e0c',fg:'#ffe6a8',glow:1.25});marquee(MX,12.2,GZ-s*1.52,18,2.5,s>0?Math.PI:0);}
 // a white picket fence with gold finials along the front of the lot, open at the gate
 for(const [a,b] of [[X0,MX-11],[MX+11,X1]]){const w=b-a,cx=(a+b)/2;box(w,.14,.12,'#f4efe2',cx,.55,GZ);box(w,.14,.12,'#f4efe2',cx,1,GZ);for(let x=a+.6;x<b;x+=1.2){box(.12,1.35,.08,'#f4efe2',x,0,GZ);}solid(cx,GZ,w,.4,1.3);}
 // ticket booths: round kiosks with domed roofs
 for(const s of [-1,1]){const x=MX+s*16,z=GZ-4;cyl(1.6,1.6,2.6,'#f7f1e4',x,0,z,{seg:32});cyl(1.75,1.75,.3,'gold',x,2.6,z,{seg:32});put(new T.SphereGeometry(1.75,32,12,0,Math.PI*2,0,Math.PI/2),mat('redpaint'),x,2.9,z);ball(.25,'gold',x,4.75,z);
  box(1.6,.9,.1,'#fff2c8',x,1.1,z-1.58,{glow:1.3});solid(x,z,3.3,3.3,3);placeSign(s<0?'TICKETS':'TOURS',2,.5,x,2.2,z-1.62,Math.PI,{bg:'#b8322a',fg:'#fff'});pool(x,.12,z-2.4,3.2,.5);}

 /* ------------------------------------------------------------ the street */
 for(let z=GZ+10;z<Z1-6;z+=16)for(const s of [-1,1]){const x=MX+s*6.2;
  box(.6,.5,.6,'iron',x,.08,z);cyl(.1,.14,4.4,'iron',x,.5,z,{seg:12});box(.9,.08,.08,'iron',x-s*.4,4.6,z);
  cyl(.28,.22,.55,'#fff1cc',x-s*.8,4.1,z,{glow:1.5,seg:12});cyl(.36,.36,.1,'iron',x-s*.8,4.42,z,{seg:12});glow(x-s*.8,4.1,z);pool(x-s*.8,.13,z,4.2,.45);solid(x,z,.5,.5,4.6);}

 /* ------------------------------------------------------- stage builder */
 // An open-air sound stage: a plank floor, plaster flats on three sides with a painted backdrop, a lighting truss
 // overhead with hazy beams, a marquee at the front.
 const STAGE_W=40,STAGE_D=36;
 function stage(n,title,cx,cz,facing,backdrop){
  const back=-facing*STAGE_W/2,wallH=9;
  box(STAGE_W,.5,STAGE_D,'deck',cx,0,cz);box(STAGE_W+.4,.18,STAGE_D+.4,'iron',cx,0,cz);
  solidBox(.6,wallH,STAGE_D,'plaster',cx+back,0,cz);for(const s of [-1,1])solidBox(STAGE_W*.7,wallH,.6,'plaster',cx+back*.3,0,cz+s*STAGE_D/2);
  // braces behind the flats, like a real film set
  for(let i=-2;i<=2;i++)box(.18,wallH*.8,.18,'#7a5a3a',cx+back-facing*1.2,0,cz+i*7);
  if(backdrop){const p=new T.Mesh(new T.PlaneGeometry(STAGE_D-1.2,wallH-.8),new T.MeshBasicMaterial({map:backdrop,color:new T.Color(.82,.82,.86)}));p.position.set(cx+back+facing*.32,wallH/2+.3,cz);p.rotation.y=facing>0?Math.PI/2:-Math.PI/2;lot.add(p);}
  // truss
  const tx=cx+facing*STAGE_W*.45,top=wallH+3;for(const s of [-1,1]){box(.5,top,.5,'iron',tx,0,cz+s*(STAGE_D/2-1));solid(tx,cz+s*(STAGE_D/2-1),.5,.5,top);}
  box(.6,.6,STAGE_D,'iron',tx,top,cz);for(const s of [-1,1])box(STAGE_W*.95,.45,.45,'iron',cx,top,cz+s*(STAGE_D/2-1));
  for(let i=0;i<5;i++)for(const s of [-1,1]){const x=cx+(-.4+i*.2)*STAGE_W,z=cz+s*(STAGE_D/2-1.2);
   cyl(.32,.48,.9,'blackpaint',x,top-1.2,z,{seg:14});cyl(.34,.34,.06,'#fff6dc',x,top-1.23,z,{glow:2,seg:14});glow(x,top-1.2,z);beam(x,top-1.25,z,top-1.4,2.6);pool(x,.52,z-s*1.8,5,.28);}
  if(!phone){const L=new T.PointLight(0xffdcae,1900,70,1.5);L.position.set(cx+facing*2,wallH+2,cz);lot.add(L);}
  // marquee at the street end
  const mx=cx+facing*(STAGE_W/2+1.5);solidBox(.9,7,.9,'iron',mx,0,cz-6.6);solidBox(.9,7,.9,'iron',mx,0,cz+6.6);box(1.2,2.8,14,'blackpaint',mx,7,cz);box(1.3,.2,14.2,'gold',mx,9.85,cz);
  const ry=facing>0?Math.PI/2:-Math.PI/2;placeSign('STAGE '+n+' · '+title,12.6,2.1,mx+facing*.63,8.4,cz,ry,{bg:'#160c08',fg:'#ffdc90',glow:1.3});marquee(mx+facing*.7,8.4,cz,13.6,2.6,ry);
  return {cx,cz,facing,back,inside:(dx,dz)=>[cx-facing*dx,0,cz+dz]};
 }
 // painted backdrops (canvas): Eden's sunny hills, the Sea-Kings' dolphin fresco
 const edenArt=canvasTex(1024,256,(g,W,H)=>{const sk=g.createLinearGradient(0,0,0,H);sk.addColorStop(0,'#5fa8e8');sk.addColorStop(1,'#cfe8f8');g.fillStyle=sk;g.fillRect(0,0,W,H);
  g.fillStyle='rgba(255,255,255,.9)';for(let i=0;i<7;i++){const x=i*150+40,y=40+(i%3)*18;for(let k=0;k<4;k++){g.beginPath();g.arc(x+k*22,y+(k%2)*8,18+(k%2)*6,0,7);g.fill();}}
  const hill=(y,c,a)=>{g.fillStyle=c;g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=8)g.lineTo(x,y+Math.sin(x/W*Math.PI*a)*22);g.lineTo(W,H);g.fill();};hill(170,'#7fbf5a',3);hill(195,'#5fa046',5);hill(225,'#4a8a3a',2);
  for(let i=0;i<9;i++){const x=60+i*110;g.fillStyle='#f4e1c0';g.fillRect(x,180+(i%3)*8,26,18);g.fillStyle='#c0503a';g.beginPath();g.moveTo(x-4,180+(i%3)*8);g.lineTo(x+13,166+(i%3)*8);g.lineTo(x+30,180+(i%3)*8);g.fill();}});
 const frescoArt=canvasTex(1024,256,(g,W,H)=>{g.fillStyle='#efe2c4';g.fillRect(0,0,W,H);g.fillStyle='#b8322a';g.fillRect(0,0,W,16);g.fillRect(0,H-16,W,16);g.fillStyle='#1e3a6a';g.fillRect(0,16,W,6);g.fillRect(0,H-22,W,6);
  g.strokeStyle='#3a7ac0';g.lineWidth=5;for(let r=0;r<3;r++){g.beginPath();for(let x=0;x<=W;x+=4)g.lineTo(x,190+r*14+Math.sin(x/30+r)*5);g.stroke();}
  for(let i=0;i<6;i++){const x=90+i*165,y=110+(i%2)*28;g.save();g.translate(x,y);g.rotate(-.2+(i%2)*.4);g.fillStyle='#3d6fb0';g.beginPath();g.ellipse(0,0,58,18,0,0,7);g.fill();
   g.beginPath();g.moveTo(-50,0);g.lineTo(-80,-16);g.lineTo(-76,14);g.fill();g.beginPath();g.moveTo(0,-14);g.lineTo(10,-36);g.lineTo(20,-12);g.fill();g.fillStyle='#e9e2d0';g.beginPath();g.ellipse(6,6,40,8,0,0,7);g.fill();g.fillStyle='#111';g.beginPath();g.arc(38,-3,3,0,7);g.fill();g.restore();}
  g.fillStyle='#e8b84a';for(let i=0;i<40;i++){g.beginPath();g.arc(20+i*26,60+(i%4)*6,4,0,7);g.fill();}});
 const sunsetArt=canvasTex(512,256,(g,W,H)=>{const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#2a1f5a');gr.addColorStop(.35,'#b8507a');gr.addColorStop(.6,'#ff9a50');gr.addColorStop(.7,'#ffd98a');gr.addColorStop(.71,'#3a5a8a');gr.addColorStop(1,'#1a2a4a');g.fillStyle=gr;g.fillRect(0,0,W,H);
  const s=g.createRadialGradient(W*.62,H*.66,0,W*.62,H*.66,90);s.addColorStop(0,'rgba(255,250,210,1)');s.addColorStop(.25,'rgba(255,220,140,.9)');s.addColorStop(1,'rgba(255,160,80,0)');g.fillStyle=s;g.fillRect(0,0,W,H);
  g.fillStyle='rgba(255,220,150,.6)';for(let i=0;i<14;i++)g.fillRect(W*.62-40+((i*37)%80),H*.73+i*4,30-i,2);});
 const SX=MX-30,EX=MX+30;
 const s1=stage(1,'EDEN',SX,Z0+44,1,edenArt),s2=stage(2,'THE DREAM GALLERY',EX,Z0+44,-1,null),s3=stage(3,'THE SEA-KINGS',SX,Z0+96,1,frescoArt),s4=stage(4,'THE END OF THE WORLD',EX,Z0+96,-1,sunsetArt);

 /* ------------------------------------------------- Stage 1: Eden courtyard */
 {const c=(dx,dz)=>s1.inside(dx,dz),[fx,,fz]=c(6,0);
  {const [qx,,qz]=c(3,0);cyl(15,15,.06,'sandpave',qx,.5,qz,{seg:48});}
  cyl(3.4,3.7,1,'sandstone',fx,.5,fz,{seg:40});cyl(3.05,3.05,.08,'water',fx,1.38,fz,{seg:40});cyl(.42,.58,2.6,'sandstone',fx,1.5,fz,{seg:20});cyl(1.4,.7,.6,'sandstone',fx,4,fz,{seg:28});cyl(1.25,1.25,.06,'water',fx,4.56,fz,{seg:28});
  const spout=new T.Mesh(new T.CylinderGeometry(.08,.3,1.2,12,1,true),new T.MeshBasicMaterial({color:0xbfe4ff,transparent:true,opacity:.45,depthWrite:false}));spout.position.set(fx,5.2,fz);lot.add(spout);
  solid(fx,fz,6.8,6.8,1.5);SWAP('eden-fountain',fx,.5,fz,2.2);
  const [tx,,tz]=c(15,-12);solidBox(4,16,4,'sandblock',tx,.5,tz);box(4.8,.6,4.8,'sandstone',tx,16.5,tz);for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]])box(.6,2.4,.6,'sandstone',tx+a*2.1,17.1,tz+b*2.1);
  put(new T.ConeGeometry(3.4,3.4,4),mat('roof'),tx,21.2,tz,Math.PI/4);cyl(.9,1.35,1.6,'brass',tx,17.4,tz,{seg:24});ball(.5,'gold',tx,23.2,tz);
  const [px,,pz]=c(-2,10);solidBox(5,1.1,1.6,'#9a6b3c',px,.5,pz);for(let i=0;i<4;i++)box(1.25,.1,3,i%2?'#f6f2ea':'#7a3d8c',px-1.9+i*1.25,3.2,pz-.6);for(const s of [-1,1])cyl(.08,.08,2.7,'#5a3a20',px+s*2.4,.5,pz-1.9,{seg:8});
  placeSign("PRUNE'S FACTS · 1 PENNY",4.6,.7,px,2.4,pz-.82,Math.PI,{bg:'#232323',fg:'#ffffff',font:'Chalkboard, Comic Sans MS, sans-serif'});SWAP('prune-stall',px,.5,pz,2.4);
  const [bx,,bz]=c(-4,-8);cyl(2.2,1.2,.9,'sandstone',bx,.55,bz,{seg:36});cyl(.5,.7,.6,'sandstone',bx,.5,bz);solid(bx,bz,4,4,1.6);SWAP('stone-fruit-bowl',bx,.5,bz,.6);
  for(const [dx,dz] of [[10,12],[10,-12]]){const [x,,z]=c(dx,dz);solidBox(4,.5,1.2,'sandstone',x,.9,z);box(.6,.9,1,'sandstone',x-1.6,.5,z);box(.6,.9,1,'sandstone',x+1.6,.5,z);}
  // lemon trees in pots
  for(const [dx,dz] of [[12,4],[12,-4],[-12,14]]){const [x,,z]=c(dx,dz);cyl(.7,.5,1,'#c06a3a',x,.5,z,{seg:20});cyl(.12,.16,1.8,'bark',x,1.5,z,{seg:8});ball(1.1,'#3f8a3a',x,3.6,z,{facets:1});for(let k=0;k<5;k++)ball(.14,'#ffd22a',x+Math.cos(k*1.3)*.9,3.4+(k%2)*.5,z+Math.sin(k*1.3)*.9,{seg:8});solid(x,z,1.3,1.3,1.5);}
  const cols=['#e84c3d','#f4c430','#3fae5a','#4a8fe0','#ff8ac0'];for(let i=0;i<22;i++){const t=i/21,[x,,z]=c(4,-16+t*32),y=8.2-Math.sin(Math.PI*t)*1.6;const f=new T.Mesh(new T.ConeGeometry(.45,.9,3),mat(cols[i%5]));f.position.set(x,y,z);f.rotation.z=Math.PI;statics.add(f);}
  fruitAt('apple',c(-1,-4),.95,0);fruitAt('fig',c(-6,-4.5),.6,.4);fruitAt('lemon',c(0,-11),.8,-.3);fruitAt('pear',c(3,8),.85,.6);fruitAt('prune',c(-2,12.5),.7,Math.PI);}

 /* ---------------------------------------------- Stage 2: the Dream Gallery */
 {const c=(dx,dz)=>s2.inside(dx,dz);
  box(STAGE_W-1,.04,STAGE_D-1,'parquet',s2.cx,.5,s2.cz);
  const back=s2.back+s2.cx+s2.facing*.32,face=s2.facing>0?Math.PI/2:-Math.PI/2;box(.05,8.2,STAGE_D-1.4,'velvet',back,.5,s2.cz);box(.2,.3,STAGE_D-1.2,'gold',back+s2.facing*.1,8.4,s2.cz);
  const names=['NIA','PEAR','JESTER','APPLE','LEMON','FIG','PRUNE'];
  names.forEach((n,i)=>{const z=s2.cz-13.5+i*4.5,gold=n==='APPLE',h=gold?4.4:3,w=gold?3.4:2.4,y=gold?2.4:3;
   box(.24,h,w,'gold',back+s2.facing*.12,y,z);box(.1,h-.6,w-.6,'#f2ead6',back+s2.facing*.26,y+.3,z);
   placeSign(n,1.5,.32,back+s2.facing*.33,y-.25,z,face,{bg:'#d9b25a',fg:'#2a1a10',weight:800,glow:.9});pool(back+s2.facing*2,.56,z,2.6,.35);
   if(!phone)beam(back+s2.facing*1.6,12,z,10,1.6);});
  SWAP('golden-frame-grand',back+s2.facing*.3,.5,s2.cz,1.6);
  // the Knowledge Tree: a bark trunk, low-poly canopy in many greens, glowing book-fruit
  const [kx,,kz]=c(-3,0);cyl(1.3,2.3,13,'bark',kx,.5,kz,{seg:16});for(let k=0;k<5;k++){const a=k*1.25;put(new T.CylinderGeometry(.35,.6,5,8),mat('bark'),kx+Math.cos(a)*1.8,11+k*.6,kz+Math.sin(a)*1.8).rotation.set(Math.sin(a)*.6,0,Math.cos(a)*.6);}solid(kx,kz,3.4,3.4,13);
  const greens=['#3f8a3a','#4f9d42','#2f7a36','#5aa84a','#38823c'];
  [[0,15,0,5.6],[4.2,13.2,2,4],[-4.2,13.6,-2,4.2],[2,17.4,-3,4],[-3,16.8,3,3.8],[3.5,15.5,-4,3.2],[-4,14.5,4,3.4],[0,19,0,3.2]].forEach(([ox,oy,oz,r],i)=>ball(r,greens[i%5],kx+ox,oy,kz+oz,{facets:1}));
  for(let i=0;i<22;i++){const a=i*2.4,r=3+((i*37)%5);ball(.45,i%5?'#ffcf4a':'#ff9a3a',kx+Math.cos(a)*r,11+((i*53)%9),kz+Math.sin(a)*r,{glow:1.5,seg:12});glow(kx+Math.cos(a)*r,11+((i*53)%9),kz+Math.sin(a)*r);}
  // the Clap-o-Meter: brass dial on a stand, needle swinging; and a velvet plinth
  const [cx,,cz]=c(8,-9);cyl(.18,.3,3,'brass',cx,.5,cz);box(1,.3,1,'brass',cx,.5,cz);const dial=new T.Mesh(new T.CylinderGeometry(1.45,1.45,.3,40),mat('brass'));dial.rotation.z=Math.PI/2;dial.rotation.y=face+Math.PI/2;dial.position.set(cx,4.6,cz);statics.add(dial);
  const meter=canvasTex(256,256,(g)=>{g.fillStyle='#fff6dc';g.beginPath();g.arc(128,128,120,0,7);g.fill();const seg=[['#3fae5a',-2.6,-1.6],['#f4c430',-1.6,-.5],['#ff8a30',-.5,.5],['#e03a2a',.5,1.6]];
   for(const [col,a0,a1] of seg){g.strokeStyle=col;g.lineWidth=26;g.beginPath();g.arc(128,140,92,a0-Math.PI/2,a1-Math.PI/2);g.stroke();}g.fillStyle='#2a1a10';g.font='bold 34px Georgia';g.textAlign='center';g.fillText('WOW',128,200);});
  const faceM=new T.Mesh(new T.CircleGeometry(1.3,40),new T.MeshBasicMaterial({map:meter}));faceM.position.set(cx+s2.facing*.17,4.6,cz);faceM.rotation.y=face;lot.add(faceM);
  const needle=new T.Mesh(new T.BoxGeometry(.06,1.05,.04),new T.MeshBasicMaterial({color:0x7a1a12}));needle.geometry.translate(0,.45,0);needle.position.set(cx+s2.facing*.2,4.45,cz);needle.rotation.y=face;lot.add(needle);clapNeedle=needle;
  SWAP('clap-o-meter',cx,.5,cz,1.8);
  const [vx,,vz]=c(8,9);solidBox(1.2,1.2,1.2,'marble',vx,.5,vz);box(1.05,.28,1.05,'velvet',vx,1.7,vz);box(1.25,.08,1.25,'gold',vx,1.66,vz);
  for(const s of [-1,1]){const [x,,z]=c(4,s*4.5);cyl(.06,.08,1,'brass',x,.5,z,{seg:10});ball(.1,'brass',x,1.55,z,{seg:10});}box(.08,.08,9,'velvet',c(4,0)[0],1.3,s2.cz);
  SWAP('plinth-velvet-cushion',vx,.5,vz,1.2);}

 /* ------------------------------------------- Stage 3: island of the Sea-Kings */
 {const c=(dx,dz)=>s3.inside(dx,dz);
  box(STAGE_W-1,.04,STAGE_D-1,'seastone',s3.cx,.5,s3.cz);
  const [wx,,wz]=c(10,0);box(16.6,.7,30.6,'sandstone',wx,.5,wz);box(16,.06,30,'water',wx,1.12,wz);solid(wx,wz,16.6,30.6,1.2);
  model('props/pirate/ship-large.glb',c(10,-2),{scale:2.2,ry:Math.PI/2,y:1.1});model('props/pirate/structure-platform-dock.glb',c(2,10),{scale:2,y:.5});
  for(let i=0;i<4;i++){const [x,,z]=c(-8,-12+i*8);cyl(.78,.5,6.5,'redpaint',x,.5,z,{seg:24});cyl(.62,.62,.25,'blackpaint',x,.5,z,{seg:24});cyl(1.05,1.05,.75,'blackpaint',x,7,z,{seg:24});box(2.3,.45,2.3,'blackpaint',x,7.75,z);solid(x,z,1.5,1.5,8);}
  box(1.3,.55,32,'#e9dcc0',c(-8,0)[0],8.2,s3.cz);for(let k=0;k<16;k++)box(1.32,.18,.9,k%2?'redpaint':'#1e3a6a',c(-8,0)[0],8.4,s3.cz-15+k*2);
  const [tx,,tz]=c(-15,0);solidBox(2.2,1,2,'sandstone',tx,.5,tz);const thr=new T.Shape();thr.moveTo(-1.1,0);thr.lineTo(1.1,0);for(let k=0;k<=8;k++){const u=1.1-k*.275;thr.lineTo(u,3.2+Math.sin(k*1.4)*.25);}thr.lineTo(-1.1,0);
  const tg=new T.ExtrudeGeometry(thr,{depth:.4,bevelEnabled:false});tg.translate(0,0,-.2);const tm=put(tg,mat('sandstone'),tx-s3.facing*.85,.5,tz,s3.facing>0?-Math.PI/2:Math.PI/2);SWAP('stone-throne',tx,.5,tz,1.6);
  for(const dz of [-6,6,-10,10]){const [x,,z]=c(-15,dz);const pts=[];for(let i=0;i<=16;i++){const t=i/16;pts.push(new T.Vector2(.3+Math.sin(t*Math.PI*.95)*.8+(i===16?.1:0),t*2.4));}const j=new T.Mesh(new T.LatheGeometry(pts,24),mat('#c87a3a'));j.position.set(x,.5,z);statics.add(j);
   for(const y of [.9,1.5])box(.02,.08,.02,'#7a3a1a',x,.5+y,z);solid(x,z,2,2,2.9);}
  model('animals/cow.glb',c(-2,-8),{scale:1.25,ry:Math.PI/2,animate:true});}

 /* ------------------------------------------ Stage 4: the end of the world */
 {const c=(dx,dz)=>s4.inside(dx,dz);
  box(STAGE_W-1,.05,STAGE_D-1,'grass',s4.cx,.5,s4.cz);
  const [gx,,gz]=c(-4,0);cyl(.75,1.25,7,'gold',gx,.5,gz,{seg:18});for(let k=0;k<4;k++){const a=k*1.6;put(new T.CylinderGeometry(.22,.4,3.5,8),mat('gold'),gx+Math.cos(a)*1.2,7.6,gz+Math.sin(a)*1.2).rotation.set(Math.sin(a)*.7,0,Math.cos(a)*.7);}solid(gx,gz,2,2,7);
  const greens=['#4f9a3a','#5fae46','#3f8a36','#6ab84f'];[[0,9.4,0,4],[2.9,8.4,1.6,2.8],[-2.7,8.8,-1.4,3],[1,10.8,-2,2.6],[-1.5,10.4,2.2,2.6]].forEach(([ox,oy,oz,r],i)=>ball(r,greens[i%4],gx+ox,oy,gz+oz,{facets:1}));
  for(let i=0;i<22;i++){const a=i*2.1,r=2+((i*29)%3),x=gx+Math.cos(a)*r,y=6.8+((i*41)%6)*.65,z=gz+Math.sin(a)*r;ball(.34,'#ffcf3a',x,y,z,{glow:1.6,seg:12});glow(x,y,z);}
  pool(gx,.56,gz,8,.6);SWAP('golden-apple-tree',gx,.5,gz,6);
  for(const [dx,dz,n,sc2] of [[-13,-13,'rocks-a',.55],[-15,11,'rocks-b',.6],[7,14,'rocks-c',.5],[11,-13,'rocks-a',.4]])model('props/pirate/'+n+'.glb',c(dx,dz),{scale:sc2,y:.5});
  for(let i=0;i<26;i++){const [x,,z]=c(-17+((i*7)%34),-15+((i*11)%30));if(Math.hypot(x-gx,z-gz)<3)continue;const f=new T.Mesh(new T.ConeGeometry(.07,.5+((i*3)%4)*.12,4),mat(i%3?'#5fae46':'#3f8a36'));f.position.set(x,.75,z);statics.add(f);ball(.12,['#ff8ac0','#ffd22a','#ffffff'][i%3],x,1.05,z,{seg:8});}
  model('animals/dragon.glb',c(-8,-9),{scale:2.6,ry:-s4.facing*Math.PI/2,animate:true});
  fruitAt('orange',c(2,-2),.8,0);}

 /* ------------------------------------------------------------ the backlot */
 {const bz=Z1-20;
  const [wx,wz]=[X1-24,bz];for(const [a,b] of [[-3,-3],[3,-3],[-3,3],[3,3]]){cyl(.3,.34,14,'iron',wx+a,0,wz+b,{seg:10});solid(wx+a,wz+b,.6,.6,14);}
  for(const y of [4,9])for(const r of [0,Math.PI/2]){const br=put(new T.BoxGeometry(8.5,.15,.15),mat('iron'),wx,y,wz);br.rotation.y=r;}
  cyl(5,5,6,'plate',wx,14,wz,{seg:40});box(10.6,.2,10.6,'iron',wx,13.9,wz);cyl(0,5.5,2.6,'redpaint',wx,20,wz,{seg:40});ball(.35,'gold',wx,22.8,wz);
  for(const ry of [0,Math.PI/2,Math.PI,-Math.PI/2]){const s=sign('FRUIT LIFE',7.2,1.5,{bg:'#e9ecef',fg:'#b8322a',glow:.75});s.position.set(wx+Math.sin(ry)*5.06,17,wz+Math.cos(ry)*5.06);s.rotation.y=ry;lot.add(s);}
  SWAP('studio-water-tower',wx,0,wz,14);
  // star trailers: chrome, rounded ends, little steps and a gold star
  for(let i=0;i<3;i++){const x=X0+16+i*12,z=bz+2;solidBox(4,3,8,'chrome',x,.6,z);for(const s of [-1,1]){const e=put(new T.CylinderGeometry(2,2,3,24,1,false,0,Math.PI),mat('chrome'),x,2.1,z+s*4);e.rotation.y=s>0?0:Math.PI;}
   box(4.05,.4,8,'redpaint',x,2.3,z);box(1,.25,.8,'iron',x+2.4,.3,z-2);box(.06,1.9,.95,'#2a2a30',x+2.03,.7,z-2);placeSign('★',.9,.9,x+2.05,3,z-2,Math.PI/2,{bg:'#e6b84a',fg:'#fff8e0'});pool(x+3,.12,z-2,2.6,.4);}
  // film cameras on tripods, aimed at the stages
  for(const [x,z,ry] of [[MX-12,Z0+70,Math.PI/2],[MX+12,Z0+70,-Math.PI/2],[MX-12,Z0+122,Math.PI/2],[MX+12,Z0+122,-Math.PI/2]]){
   for(let k=0;k<3;k++){const a=k*2.1,l=new T.Mesh(new T.CylinderGeometry(.04,.06,1.7,6),mat('#3a2a1a'));l.position.set(x+Math.cos(a)*.35,.85,z+Math.sin(a)*.35);l.rotation.z=Math.cos(a)*.22;l.rotation.x=-Math.sin(a)*.22;statics.add(l);}
   box(.6,.5,.9,'blackpaint',x,1.6,z,{ry});cyl(.14,.18,.5,'chrome',x+Math.sin(ry)*.6,1.85,z+Math.cos(ry)*.6);
   for(const d of [-.25,.25]){const r=new T.Mesh(new T.CylinderGeometry(.34,.34,.08,24),mat('blackpaint'));r.rotation.z=Math.PI/2;r.rotation.y=ry;r.position.set(x+Math.cos(ry)*d,2.45,z-Math.sin(ry)*d);statics.add(r);}
   solid(x,z,1,1,2.4);SWAP('film-camera-tripod',x,0,z,1.8);}
  // searchlights by the gate, sweeping the sky
  for(const s of [-1,1]){const x=MX+s*22,z=GZ+8;solidBox(1.8,1,2.6,'iron',x,0,z);cyl(.8,.8,1.2,'chrome',x,1,z,{seg:20});
   const b=new T.Mesh(new T.CylinderGeometry(.5,7,110,24,1,true),new T.MeshBasicMaterial({color:0xfff2c8,transparent:true,opacity:.06,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
   b.geometry.translate(0,55,0);b.position.set(x,1.8,z);lot.add(b);searchlights.push({beam:b,phase:s*1.3});}
  for(let i=0;i<10;i++){const x=i%2?X0+4:X1-4,z=Z0+16+i*17;model('props/pirate/'+(i%3?'palm-detailed-straight':'palm-detailed-bend')+'.glb',[x,0,z],{scale:3,ry:i});solid(x,z,.8,.8,6);pool(x,.12,z,3,.25);}
  for(let i=0;i<8;i++){const x=MX+(i%2?-9:9),z=bz-6+((i*7)%10);model('props/pirate/'+(i%3?'barrel':'crate')+'.glb',[x,0,z],{scale:1.6,ry:i*.7});solid(x,z,1.2,1.2,1.4);}
  model('props/watercraft/cargo-pile-a.glb',[X0+50,0,bz],{scale:2.4});}

 /* ------------------------------------------------- bulbs, pools and glows */
 const bulbMesh=(()=>{if(!bulbs.length)return null;const m=new T.InstancedMesh(new T.SphereGeometry(.085,8,6),new T.MeshBasicMaterial({color:0xffffff}),bulbs.length);const o=new T.Object3D(),c=new T.Color(1,.85,.55);
  bulbs.forEach(([x,y,z],i)=>{o.position.set(x,y,z);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c);});m.instanceMatrix.needsUpdate=true;lot.add(m);return m;})();
 {const geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);const m=new T.InstancedMesh(geo,poolMat,pools.length),o=new T.Object3D();
  pools.forEach(([x,y,z,r,a],i)=>{o.position.set(x,y,z);o.scale.set(r*2,1,r*2);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(a,a,a));});lot.add(m);}
 {const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(glows,3));lot.add(new T.Points(g,new T.PointsMaterial({map:glowTex,size:phone?3:4.5,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xffdcaa})));}

 /* ------------------------------------------------------------- loading */
 function url(p){return '/assets/fruitlife/'+p;}
 function model(path,[x,y0,z],{scale=1,ry=0,y=null,animate=false}={}){
  const holder=new T.Group();holder.position.set(x,y??(y0||0),z);holder.rotation.y=ry;holder.scale.setScalar(scale);lot.add(holder);models.push({path,holder,animate});return holder;}
 // Fruit stand in for themselves: they bob on the spot, and freeze stiff when you come close (they think you might eat them).
 function fruitAt(kind,[x,,z],height,ry){const h=model('cast/'+kind+'.glb',[x,.5,z],{scale:1,ry});cast.push({kind,holder:h,height,base:.5,ry,phase:x*.37+z*.11,frozen:0});return h;}
 function SWAP(name,x,y,z,size){swaps.push({name,x,y,z,size});}
 const load=assets?.model?((p)=>assets.model(p)):((p)=>new Promise((ok,no)=>{if(!T.GLTFLoader)return no(new Error('no GLTFLoader'));new T.GLTFLoader().load(p,ok,undefined,no);}));
 const shine=o=>o.traverse(n=>{if(n.isMesh){n.castShadow=!phone;n.receiveShadow=true;for(const m of [].concat(n.material))if(m&&m.isMeshStandardMaterial&&env&&!m.envMap){m.envMap=env;m.envMapIntensity=.5;}}});
 const ready=(async()=>{
  await Promise.all(models.map(async m=>{
   try{const gltf=await load(url(m.path)),s=gltf.scene;shine(s);
    const fr=cast.find(c=>c.holder===m.holder);if(fr){const b=new T.Box3().setFromObject(s),h=b.max.y-b.min.y;s.scale.setScalar(fr.height/h*2.2);s.position.y=-b.min.y*s.scale.y;}
    m.holder.add(s);
    if(m.animate&&gltf.animations?.length&&T.AnimationMixer){const mx=new T.AnimationMixer(s),clip=gltf.animations.find(a=>/idle/i.test(a.name))||gltf.animations[0];mx.clipAction(clip).play();mixers.push(mx);}
   }catch(e){console.warn('Studio lot: could not load',m.path,e?.message||e);}}));
  for(const s of swaps){try{const r=await fetch(url('modly/'+s.name+'.glb'),{method:'HEAD'});if(!r.ok)continue;const gltf=await load(url('modly/'+s.name+'.glb'));const o=gltf.scene,b=new T.Box3().setFromObject(o),h=b.max.y-b.min.y||1;
   o.scale.setScalar(s.size/h);o.position.set(s.x,s.y-b.min.y*o.scale.y,s.z);shine(o);lot.add(o);s.loaded=true;}catch{}}
  onShadows?.();
 })();
 merge();onShadows?.();
 // All the simple shapes become one mesh per material. Textured surfaces get UVs projected from world position
 // (top faces from x/z, sides from x/y or z/y), so a long wall and a small block show the same stone at the same size.
 function merge(){
  const byMat=new Map(),n=new T.Vector3();statics.updateMatrixWorld(true);
  for(const o of statics.children){if(!o.isMesh)continue;const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);
   for(const k of Object.keys(g.attributes))if(!['position','normal'].includes(k))g.deleteAttribute(k);(byMat.get(o.material)||byMat.set(o.material,[]).get(o.material)).push(g);o.geometry.dispose();}
  statics.clear();
  for(const [m,list] of byMat){let count=0;for(const g of list)count+=g.attributes.position.count;const pos=new Float32Array(count*3),nor=new Float32Array(count*3);let k=0;
   for(const g of list){pos.set(g.attributes.position.array,k*3);nor.set(g.attributes.normal.array,k*3);k+=g.attributes.position.count;g.dispose();}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));
   const tile=m.userData?.tile;if(tile){const uv=new Float32Array(count*2);
    for(let t=0;t<count;t+=3){let ax=0,ay=0,az=0;for(let v=0;v<3;v++){ax+=nor[(t+v)*3];ay+=nor[(t+v)*3+1];az+=nor[(t+v)*3+2];}
     const X=Math.abs(ax),Y=Math.abs(ay),Z=Math.abs(az);
     for(let v=0;v<3;v++){const i=(t+v)*3,x=pos[i],y=pos[i+1],z=pos[i+2];let u,w;if(Y>=X&&Y>=Z){u=x;w=z;}else if(X>=Z){u=z;w=y;}else{u=x;w=y;}uv[(t+v)*2]=u/tile;uv[(t+v)*2+1]=w/tile;}}
    geo.setAttribute('uv',new T.BufferAttribute(uv,2));}
   geo.computeBoundingSphere();const mesh=new T.Mesh(geo,m);mesh.receiveShadow=true;mesh.castShadow=!phone&&!m.isMeshBasicMaterial;statics.add(mesh);}
 }
 let last=0;const warm=new T.Color(1,.82,.5),dimBulb=new T.Color(.35,.22,.1),tmp=new T.Color();
 function update(t,player){
  const dt=last?Math.min(.1,t-last):0;last=t;for(const m of mixers)m.update(dt);
  for(const s of searchlights){s.beam.rotation.z=Math.sin(t*.4+s.phase)*.5;s.beam.rotation.x=Math.cos(t*.31+s.phase)*.35;}
  if(bulbMesh){const step=Math.floor(t*7);for(let i=0;i<bulbs.length;i++){const on=(bulbs[i][3]+step)%4!==0;bulbMesh.setColorAt(i,on?warm:dimBulb);}bulbMesh.instanceColor.needsUpdate=true;}
  if(clapNeedle)clapNeedle.rotation.x=Math.sin(t*1.3)*1.1;
  for(const f of cast){const near=player&&Math.hypot(player.x-f.holder.position.x,player.z-f.holder.position.z)<4.5;f.frozen+=(near?1:-1)*dt*4;f.frozen=Math.max(0,Math.min(1,f.frozen));
   const bob=(1-f.frozen)*Math.abs(Math.sin(t*2.2+f.phase))*.12;f.holder.position.y=f.base+bob;f.holder.scale.set(1+f.frozen*.03,1-f.frozen*.04,1+f.frozen*.03);
   f.holder.rotation.y=f.ry+(1-f.frozen)*Math.sin(t*.7+f.phase)*.25;}
 }
 const inLot=(x,z)=>x>X0&&x<X1&&z>Z0&&z<Z1;
 return {group:lot,walls,update,ready,inLot,inspect:()=>({walls:walls.length,models:models.length,cast:cast.length,mixers:mixers.length,bulbs:bulbs.length,pools:pools.length,swaps:swaps.filter(s=>s.loaded).map(s=>s.name),meshes:statics.children.length,textures:texCache.size,reflections:!!env})};
};
})(typeof window==='object'?window:globalThis);
