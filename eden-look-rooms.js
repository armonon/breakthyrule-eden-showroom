// The look: furnished rooms for the 13 night-district landmarks (on unless ?look=off; &rooms=off skips it).
// Each landmark is a palace kept from one exposition (eden-look-lore.js tells it); this fills its interior with the
// models listed in docs/look/landmark-rooms.md, built by hand in three.js (no downloads). The models join
// window.edenLookModels so any building can reuse them.
//
// Placement is worked out at run time, like the lore lecterns: every item says which wall it wants (back, left, right,
// front, or the middle) and its footprint; the first spot along that wall that is clear of district.walls, raised
// floors, the lore lecterns and souvenirs, the door lanes and the items already placed is taken. Solid items join
// district.walls. Still parts are merged per room (one draw per material); moving parts (spinning wheels, the geyser,
// the projector beam, water) tick only when the player is near. Two shared warm lights follow the player between rooms.
// Debug: edenLookRooms.state() (placed and skipped items per landmark).
(function(){
 'use strict';
 // Phones furnish a room when somebody walks up to it, a few milliseconds at a time, and give its pictures and shapes
 // back to the graphics chip's memory once it is far behind; computers furnish all thirteen in idle time.
 const phone=!!window.edenRenderProfile?.().mobile,AHEAD=26,FORGET=70;
 if(/[?&]look=off\b/.test(location.search)||/[?&]rooms=off\b/.test(location.search)){window.edenLookRooms={state:()=>({ready:false,skipped:'off',wrecked:[]})};return;}
 const st={ready:false,step:'wait',placed:{},skipped:[],walls:0,error:null};
 window.edenLookRooms={state:()=>st};
 const wait=(f,ms=500)=>new Promise(ok=>{(function w(){let v=null;try{v=f();}catch{}if(v)ok(v);else setTimeout(w,ms);})();});
 const PI=Math.PI;

 // ================= MODELS =================
 const lathe=(T,pts,seg=16)=>new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),seg);
 function tex(T,w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
 // a builder kit: boxes, cylinders, lathes, spheres and tori added to one group (origin on the floor, front toward +z)
 function kit(T,name){const g=new T.Group();g.name='Model '+name;
  const at=(o,x=0,y=0,z=0,rx=0,ry=0,rz=0,par=g)=>{o.position.set(x,y,z);o.rotation.set(rx,ry,rz);par.add(o);return o;};
  const k={g,at,
   B:(m,x,y,z,w,h,d,rx=0,ry=0,rz=0,par)=>at(new T.Mesh(new T.BoxGeometry(w,h,d),m),x,y,z,rx,ry,rz,par),
   C:(m,x,y,z,r1,r2,h,seg=12,rx=0,ry=0,rz=0,par)=>at(new T.Mesh(new T.CylinderGeometry(r1,r2,h,seg),m),x,y,z,rx,ry,rz,par),
   L:(m,pts,x,y,z,seg=16,par)=>at(new T.Mesh(lathe(T,pts,seg),m),x,y,z,0,0,0,par),
   S:(m,x,y,z,r,sx=1,sy=1,sz=1,par)=>{const o=at(new T.Mesh(new T.SphereGeometry(r,12,9),m),x,y,z,0,0,0,par);o.scale.set(sx,sy,sz);return o;},
   O:(m,x,y,z,R,r,arc=PI*2,rx=0,ry=0,rz=0,par)=>at(new T.Mesh(new T.TorusGeometry(R,r,6,32,arc),m),x,y,z,rx,ry,rz,par),
   P:(m,x,y,z,w,h,rx=0,ry=0,rz=0,par)=>at(new T.Mesh(new T.PlaneGeometry(w,h),m),x,y,z,rx,ry,rz,par),
   sub:(x=0,y=0,z=0,par=g)=>{const s=new T.Group();s.position.set(x,y,z);par.add(s);return s;}};
  return k;}
 const live=o=>{o.traverse(c=>{if(c.isMesh)c.userData.keepSeparate=true;});return o;};
 let MM=null;
 function mats(T){if(MM)return MM;const base=window.edenLookModels.mats(T),M=o=>new T.MeshStandardMaterial({alphaTest:1e-4,...o});
  const tile=tex(T,256,256,(g,w)=>{g.fillStyle='#f1e4c2';g.fillRect(0,0,w,w);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=i*64,y=j*64;g.fillStyle=(i+j)%2?'#1f4f8c':'#d9a62c';g.beginPath();g.moveTo(x+32,y+4);g.lineTo(x+60,y+32);g.lineTo(x+32,y+60);g.lineTo(x+4,y+32);g.fill();g.fillStyle='#f1e4c2';g.beginPath();g.arc(x+32,y+32,9,0,7);g.fill();}g.strokeStyle='#8d7a5a';g.lineWidth=2;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,w);g.moveTo(0,i*64);g.lineTo(w,i*64);g.stroke();}});
  tile.wrapS=tile.wrapT=T.RepeatWrapping;
  MM={...base,
   brass:M({color:0xc39a4c,metalness:.9,roughness:.28,name:'room brass'}),tin:M({color:0xb9bcc0,metalness:.95,roughness:.3,name:'room organ tin'}),
   stone:M({color:0xcfc8b8,roughness:.85,name:'room statue stone'}),plaster:M({color:0xeee8dc,roughness:.95,name:'room plaster'}),
   redwood:M({color:0x6b2e1c,roughness:.65,name:'room redwood'}),oak:M({color:0x7a5531,roughness:.7,name:'room oak'}),
   char:M({color:0x1a1411,roughness:1,name:'room charred timber'}),ash:M({color:0x5a534c,roughness:1,name:'room ash'}),
   canvas:M({color:0xcdbf9e,roughness:.95,side:T.DoubleSide,name:'room canvas'}),burnt:M({color:0x6e5a44,roughness:1,side:T.DoubleSide,name:'room scorched canvas'}),
   green:M({color:0x2f4a2e,roughness:.85,name:'room green velvet'}),blue:M({color:0x24365a,roughness:.9,name:'room blue velvet'}),
   leaf:M({color:0x3d5e2a,roughness:.8,side:T.DoubleSide,name:'room palm leaf'}),terracotta:M({color:0x9a5534,roughness:.9,name:'room terracotta'}),
   cotton:M({color:0xe9e4d8,roughness:1,name:'room cotton'}),marble:M({color:0xe8e1d2,roughness:.4,name:'room marble'}),slate:M({color:0x2b2e30,roughness:.6,name:'room slate'}),
   mirror:M({color:0x9fa8ad,metalness:1,roughness:.04,name:'room mirror'}),tile:M({map:tile,roughness:.35,name:'room tile'}),
   water:new T.MeshStandardMaterial({color:0x1f4a55,emissive:0x0a2024,metalness:0,roughness:.12,name:'room water'}),
   jet:new T.MeshBasicMaterial({color:0xd8eef5,transparent:true,opacity:.35,depthWrite:false,alphaTest:1e-4,name:'room water jet'}),
   beam:new T.MeshBasicMaterial({color:0xfff1c8,transparent:true,opacity:.09,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,alphaTest:1e-4,name:'room projector beam'}),
   glassG:new T.MeshStandardMaterial({color:0x6fa58c,roughness:.1,transparent:true,opacity:.55,alphaTest:1e-4,name:'room green glass'}),
   smoke:new T.MeshStandardMaterial({color:0x4a4a44,roughness:.1,metalness:.3,transparent:true,opacity:.45,side:T.DoubleSide,alphaTest:1e-4,name:'room smoked glass'})};
  window.edenMatrix?.patch?.(T,MM.water,'water'); // ripples over a tiled floor (matrix-world.js)
  // realism: a wood-grain map (seeded, so every visit draws the same grain) and the Poly Haven plaster and tile maps;
  // userData.world = repeats per metre, laid in world space by worldUV() before the still parts merge
  let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const grain=tex(T,512,512,(g,w)=>{g.fillStyle='#f4f4f4';g.fillRect(0,0,w,w);
   for(let i=0;i<240;i++){const y=rnd()*w,a=.04+rnd()*.15,ph=rnd()*6.3,amp=1+rnd()*5;g.strokeStyle=`rgba(70,44,20,${a.toFixed(3)})`;g.lineWidth=.6+rnd()*2.6;g.beginPath();for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x/w*PI*4+ph)*amp);g.stroke();}
   for(let i=0;i<6;i++){const x=rnd()*w,y=rnd()*w;for(let j=1;j<6;j++){g.strokeStyle=`rgba(60,36,16,${(.25-j*.035).toFixed(3)})`;g.lineWidth=1.2;g.beginPath();g.ellipse(x,y,j*8,j*2.6,0,0,7);g.stroke();}}});
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.userData.world=1.1;
  const ld=new T.TextureLoader(),img=(f,srgb,per)=>{const t=ld.load('/assets/look-pilot/rooms/'+f);if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.userData.world=per;return t;};
  const plCol=img('plaster_col.jpg',true,.45),plNor=img('plaster_nor.jpg',false,.45),tiles=img('tiles_col.jpg',true,1.6);
  // the grain's own normal map (Sobel over its brightness), so lamplight catches the figure in the wood
  const grainNor=(()=>{const src=grain.image,w=src.width,h=src.height,d=src.getContext('2d').getImageData(0,0,w,h).data,c=document.createElement('canvas');c.width=w;c.height=h;
   const g=c.getContext('2d'),o=g.createImageData(w,h),L=(x,y)=>d[(((y+h)%h)*w+((x+w)%w))*4]/255;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(L(x+1,y)-L(x-1,y))*3.2,dy=(L(x,y+1)-L(x,y-1))*3.2,n=Math.hypot(dx,dy,1),i=(y*w+x)*4;o.data[i]=(-dx/n*.5+.5)*255;o.data[i+1]=(dy/n*.5+.5)*255;o.data[i+2]=(1/n*.5+.5)*255;o.data[i+3]=255;}
   g.putImageData(o,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.userData.world=grain.userData.world;return t;})();
  const woody=(mt,nm)=>{const c=mt.clone();c.map=grain;c.normalMap=grainNor;c.normalScale=new T.Vector2(.55,.55);c.roughness=Math.min(c.roughness,.55);c.userData.varnish=true;c.name=nm;return c;};
  Object.assign(MM,{wood:woody(base.wood,'room wood'),darkwood:woody(base.darkwood,'room dark wood'),oak:woody(MM.oak,'room oak'),redwood:woody(MM.redwood,'room redwood')});
  MM.plaster.map=plCol;MM.plaster.normalMap=plNor;MM.plaster.normalScale=new T.Vector2(.7,.7);
  MM.stone.map=plCol;MM.stone.normalMap=plNor;MM.stone.normalScale=new T.Vector2(.5,.5);
  MM.kerb=new T.MeshStandardMaterial({map:tiles,color:0xd8d2c4,roughness:.5,alphaTest:1e-4,name:'room tiled kerb'});
  const mbCol=img('marble_col.jpg',true,.6),mbNor=img('marble_nor.jpg',false,.6),mbRough=img('marble_rough.jpg',false,.6);
  const trCol=img('travertine_col.jpg',true,.5),trNor=img('travertine_nor.jpg',false,.5),trRough=img('travertine_rough.jpg',false,.5);
  Object.assign(MM.marble,{map:mbCol,normalMap:mbNor,roughnessMap:mbRough,roughness:.6});MM.marble.userData.varnish=true;
  Object.assign(MM.stone,{map:trCol,normalMap:trNor,roughnessMap:trRough,roughness:1,normalScale:new T.Vector2(.8,.8)});
  // velvet with sheen: the pile lights up at grazing angles, as real velvet does
  const plush=(c,sh,nm)=>new T.MeshPhysicalMaterial({color:c,roughness:.9,sheen:1,sheenColor:new T.Color(sh),sheenRoughness:.6,alphaTest:1e-4,name:nm});
  Object.assign(MM,{velvet:plush(0x4a0d14,0x8a3a44,'room velvet'),blue:plush(0x141f3a,0x3e5080,'room blue velvet'),green:plush(0x1e331e,0x55704f,'room green velvet')});
  return MM;}
 const decalMat=(T,t,glow=0)=>new T.MeshStandardMaterial({map:t,roughness:.8,emissive:glow?0xffffff:0,emissiveMap:glow?t:null,emissiveIntensity:glow,alphaTest:1e-4,side:T.DoubleSide});
 const label=(T,txt,{w=512,h=128,bg='#2b2118',fg='#e9d4a0',font='bold 54px Georgia'}={})=>tex(T,w,h,(g)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=fg;g.lineWidth=6;g.strokeRect(8,8,w-16,h-16);g.fillStyle=fg;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,h/2+3);});

 const MOD={
  // --- the Observatory
  armillary(T,m){const k=kit(T,'armillary sphere');k.L(m.brass,[[0,0],[.3,0],[.3,.05],[.12,.12],[.07,.3],[.1,.5],[.05,.7],[.09,.82],[.04,.86],[0,.86]],0,0,0,18);
   const s=k.sub(0,1.55,0),R=.68;k.O(m.brass,0,0,0,R,.022,PI*2,0,0,0,s);k.O(m.brass,0,0,0,R,.022,PI*2,PI/2,0,0,s);
   const e=k.sub(0,0,0,s);e.rotation.z=.41;k.O(m.brass,0,0,0,R*.96,.03,PI*2,PI/2,0,0,e);k.O(m.brass,0,0,0,R*.9,.012,PI*2,0,PI/2,0,e);
   k.C(m.brass,0,0,0,.01,.01,1.6,6,0,0,.41,s);k.S(m.blue,0,0,0,.14,1,1,1,s);k.O(m.gold,0,0,0,.2,.008,PI*2,PI/2,0,0,s);
   k.O(m.brass,0,-.18,0,R+.05,.02,PI,0,0,PI,k.g).position.y=1.55;
   return {group:k.g,tick:(t)=>{s.rotation.y=t*.12;},live:s};},
  telescope(T,m){const k=kit(T,'telescope');for(let i=0;i<3;i++){const a=i*PI*2/3;k.C(m.oak,Math.sin(a)*.32,.62,Math.cos(a)*.32,.025,.03,1.32,6,Math.cos(a)*-.28,0,Math.sin(a)*.28);}
   k.C(m.brass,0,1.28,0,.08,.1,.12,12);const t=k.sub(0,1.38,0);t.rotation.x=-.62;k.C(m.brass,0,0,0,.075,.095,2.5,18,PI/2,0,0,t);k.C(m.black,0,0,-1.27,.1,.1,.08,18,PI/2,0,0,t);
   for(const z of [-.9,0,.9])k.C(m.gold,0,0,z,.1,.1,.03,18,PI/2,0,0,t);k.C(m.brass,0,0,1.32,.025,.025,.2,8,PI/2,0,0,t);k.C(m.brass,.12,.08,-.3,.025,.025,.6,8,PI/2,0,0,t);return k.g;},
  desk(T,m,{w=1.5,d=.75,book=true,lamp=true,chair=true,wood}={}){const k=kit(T,'desk'),W=wood||m.wood;k.B(W,0,.74,0,w,.05,d);k.B(m.darkwood,0,.62,-.02,w-.1,.18,d-.08);
   for(const sx of [-1,1])for(const sz of [-1,1])k.L(W,[[0,0],[.03,0],[.022,.05],[.03,.2],[.02,.5],[.03,.6],[.03,.72],[0,.72]],sx*(w/2-.06),0,sz*(d/2-.06),8);
   for(const x of [-w/4,w/4]){k.B(m.wood,x,.62,d/2-.03,w/2-.1,.13,.01);k.S(m.brass,x,.62,d/2-.02,.014);}
   if(book){const c=new T.MeshStandardMaterial({color:0x3b1a12,roughness:.7,alphaTest:1e-4});for(const s of [-1,1]){k.B(c,s*.14,.77,.05,.28,.012,.36,0,0,s*.04);k.B(m.paper,s*.135,.778,.05,.26,.01,.34,0,0,s*.04);}}
   if(lamp){k.L(m.brass,[[0,0],[.07,0],[.07,.02],[.03,.05],[.06,.1],[.04,.14],[0,.14]],w/2-.22,.765,-.15,12);k.L(m.glassG,[[.03,0],[.05,.05],[.03,.12],[.025,.2],[0,.2]],w/2-.22,.905,-.15,12);const f=k.S(m.lamp,w/2-.22,.97,-.15,.025,1,1.6,1);f.name='Model lamp flame';}
   if(chair){const c=k.sub(0,0,d/2+.35);k.B(W,0,.45,0,.44,.04,.42,0,0,0,c);for(const sx of [-1,1])for(const sz of [-1,1])k.C(W,sx*.19,.22,sz*.18,.018,.018,.45,6,0,0,0,c);
    for(const sx of [-1,1])k.C(W,sx*.19,.7,.19,.018,.018,.52,6,0,0,0,c);k.B(W,0,.88,.19,.42,.12,.03,0,0,0,c);k.B(m.green,0,.48,0,.4,.03,.38,0,0,0,c);}
   return k.g;},
  cabinet(T,m,{w=1,h=1.2,d=.5,kind='drawers',wood}={}){const k=kit(T,'cabinet'),W=wood||m.wood;k.B(W,0,h/2,0,w,h,d);k.B(m.darkwood,0,h+.03,0,w+.06,.06,d+.06);k.B(m.darkwood,0,.04,0,w+.02,.08,d+.02);
   if(kind==='drawers'){const n=Math.max(3,Math.round(h/.14));for(let i=0;i<n;i++){const y=.12+(i+.5)*(h-.16)/n;k.B(m.darkwood,0,y,d/2+.005,w-.08,(h-.16)/n-.02,.01);k.B(m.brass,0,y,d/2+.015,.12,.015,.012);}}
   else if(kind==='wardrobe'){for(const s of [-1,1]){k.B(m.darkwood,s*w/4,h/2+.05,d/2+.005,w/2-.06,h-.3,.01);k.S(m.brass,s*.05,h/2,d/2+.02,.015);}k.B(m.darkwood,0,h-.08,d/2+.01,w-.04,.08,.02);}
   else if(kind==='pigeon'){const r=Math.round(h/.16),c=Math.round(w/.16);for(let i=0;i<=r;i++)k.B(m.darkwood,0,.1+i*(h-.15)/r,d/2-.02,w-.04,.012,.06);for(let j=0;j<=c;j++)k.B(m.darkwood,-w/2+.02+j*(w-.04)/c,h/2+.02,d/2-.02,.012,h-.15,.06);
    for(let i=0;i<r;i++)for(let j=0;j<c;j++)if((i*7+j*3)%4)k.B(m.paper,-w/2+.02+(j+.5)*(w-.04)/c,.13+i*(h-.15)/r,d/2-.03,(w-.04)/c-.04,.03,.04);}
   return k.g;},
  fragment(T,m){const k=kit(T,'palace fragment');k.B(m.iron,0,.1,0,1.5,.2,.5);k.C(m.iron,-.55,1.6,0,.09,.11,2.8,10);k.L(m.iron,[[.09,0],[.18,.06],[.2,.14],[.13,.18],[0,.18]],-.55,3,0,10);
   k.B(m.iron,.25,.22,0,1.1,.05,.06);k.B(m.iron,.78,1.3,0,.05,2.2,.06);k.B(m.iron,-.28,1.3,0,.05,2.2,.06);k.O(m.iron,.25,2.4,0,.53,.025,PI);k.B(m.iron,.25,1.3,0,1.06,.03,.05);
   const s=new T.Shape();s.moveTo(-.53,0);s.lineTo(.53,0);s.lineTo(.53,2.18);s.absarc(0,2.18,.53,0,PI,false);s.closePath();k.at(new T.Mesh(new T.ShapeGeometry(s,16),m.smoke),.25,.22,0);
   for(let i=0;i<5;i++)k.B(m.glassG,-.3+i*.35,.28,.35+((i*37)%5)*.06,.18,.02,.12,0,i,0);return k.g;},
  // --- the Playhouse
  stage(T,m,{w=8,d=3,h=.6,title='THE MIDWAY · LIVING PICTURES'}={}){const k=kit(T,'stage');k.B(m.wood,0,h/2,0,w,h,d);k.B(m.gold,0,h-.02,d/2+.01,w,.04,.03);
   for(let i=0;i<9;i++)k.B(m.darkwood,-w/2+(i+.5)*w/9,h/2,d/2+.006,w/9-.08,h-.16,.01);
   for(const s of [-1,1]){k.B(m.blue,s*(w/2-.4),2.3,-d/2+.2,.8,3.4,.12);k.B(m.gold,s*(w/2-.4),4.05,-d/2+.2,.9,.14,.16);}
   k.B(m.blue,0,3.85,-d/2+.2,w-1.6,.6,.12);
   const t=label(T,title,{w:1024,h:96,font:'bold 46px Georgia'});k.P(decalMat(T,t,.25),0,3.85,-d/2+.27,w-1.8,.5);
   // a painted backcloth: the Midway by night
   const bc=tex(T,1024,384,(g,W,H)=>{const sk=g.createLinearGradient(0,0,0,H);sk.addColorStop(0,'#0c1426');sk.addColorStop(1,'#3a3354');g.fillStyle=sk;g.fillRect(0,0,W,H);
    g.strokeStyle='#e7c77a';g.lineWidth=5;g.beginPath();g.arc(W*.7,H*.55,H*.36,0,7);g.stroke();for(let i=0;i<16;i++){const a=i*PI/8;g.beginPath();g.moveTo(W*.7,H*.55);g.lineTo(W*.7+Math.cos(a)*H*.36,H*.55+Math.sin(a)*H*.36);g.stroke();g.fillStyle='#f5d891';g.beginPath();g.arc(W*.7+Math.cos(a)*H*.36,H*.55+Math.sin(a)*H*.36,7,0,7);g.fill();}
    for(let i=0;i<9;i++){g.fillStyle=i%2?'#8b2c2c':'#e8dcc0';g.beginPath();g.moveTo(40+i*60,H);g.lineTo(70+i*60,H*.62);g.lineTo(100+i*60,H);g.fill();}g.fillStyle='rgba(255,220,140,.8)';for(let i=0;i<60;i++)g.fillRect((i*97)%W,H*.92+(i%3)*4,4,4);});
   k.P(decalMat(T,bc,.3),0,2.1,-d/2+.08,w-1.7,3.3);return k.g;},
  barker(T,m){const k=kit(T,'barker stand');const st=tex(T,256,64,(g,w,h)=>{for(let i=0;i<16;i++){g.fillStyle=i%2?'#a82a22':'#efe2c2';g.fillRect(i*16,0,16,h);}});st.wrapS=T.RepeatWrapping;
   k.C(new T.MeshStandardMaterial({map:st,roughness:.8,alphaTest:1e-4}),0,.55,0,.5,.55,1.1,20);k.C(m.wood,0,1.12,0,.56,.56,.05,20);k.C(m.gold,0,1.08,0,.57,.57,.03,20);
   k.C(m.brass,0,1.4,0,.025,.025,.55,8);const mg=k.C(m.brass,0,1.68,.18,.03,.18,.55,16,PI/2-.25,0,0);mg.material=m.brass;
   const s=label(T,'HURRY! HURRY!',{w:512,h:128,bg:'#efe2c2',fg:'#a82a22',font:'bold 64px Georgia'});k.P(decalMat(T,s,.2),0,.65,.56,.9,.24);return k.g;},
  ticketBox(T,m,{text='TICKETS'}={}){const k=kit(T,'ticket box');k.B(m.wood,0,.55,0,1,1.1,.9);k.B(m.marble,0,1.12,.05,1.06,.04,1);
   for(const x of [-.47,.47])k.C(m.wood,x,1.6,.4,.03,.03,1,8);k.B(m.wood,0,1.6,-.42,1,1,.06);k.B(m.darkwood,0,2.15,0,1.2,.1,1.1);
   k.L(m.gold,[[0,0],[.08,0],[.03,.12],[0,.2]],0,2.2,0,8);k.P(decalMat(T,label(T,text),.3),0,1.95,.46,.9,.22);
   for(let i=0;i<7;i++)k.C(m.brass,-.36+i*.12,1.55,.4,.006,.006,.5,4);k.B(m.darkwood,0,.55,.452,.8,.8,.01);return k.g;},
  // --- the Hotel
  frontDesk(T,m){const k=kit(T,'front desk');k.B(m.oak,0,.55,0,3,1.1,.6);k.B(m.marble,0,1.12,.02,3.1,.05,.68);
   for(let i=0;i<5;i++){k.B(m.darkwood,-1.2+i*.6,.55,.305,.5,.8,.01);k.B(m.gold,-1.2+i*.6,.95,.31,.5,.02,.01);}
   // the key board behind: hooks and keys, one hook empty
   const kb=k.sub(0,0,-.9);k.B(m.darkwood,0,1.75,0,2.4,1.2,.06,0,0,0,kb);k.B(m.gold,0,2.38,.02,2.5,.06,.08,0,0,0,kb);
   const tags=new T.MeshStandardMaterial({color:0x8a2a1c,roughness:.8,alphaTest:1e-4});
   for(let r=0;r<4;r++)for(let c=0;c<10;c++){const x=-1.05+c*.233,y=2.15-r*.27;k.C(m.brass,x,y,.05,.006,.006,.05,4,PI/2,0,0,kb);if(r===2&&c===7)continue;k.B(m.brass,x,y-.06,.04,.012,.08,.004,0,0,0,kb);k.B(tags,x,y-.13,.04,.04,.06,.006,0,0,0,kb);}
   k.P(decalMat(T,label(T,'ROOM 237 · ASK AT THE DESK',{w:512,h:64,font:'bold 26px Georgia'}),.2),0,1.06,-.88,1.4,.18,0,0,0,kb);
   k.L(m.brass,[[0,0],[.05,0],[.05,.01],[.035,.025],[.02,.05],[.008,.06],[0,.065]],.9,1.145,.1,12);
   const c=new T.MeshStandardMaterial({color:0x2a3b22,roughness:.7,alphaTest:1e-4});for(const s of [-1,1]){k.B(c,-.6+s*.15,1.152,.1,.3,.012,.4,0,0,s*.03);k.B(m.paper,-.6+s*.145,1.16,.1,.28,.01,.38,0,0,s*.03);}
   return k.g;},
  trolley(T,m){const k=kit(T,'luggage trolley');k.B(m.oak,0,.18,0,1.1,.05,.6);for(const x of [-.45,.45])for(const z of [-.24,.24])k.C(m.iron,x,.08,z,.08,.08,.04,14,0,0,PI/2);
   for(const x of [-.52,.52]){k.C(m.brass,x,.75,-.27,.02,.02,1.1,8);k.C(m.brass,x,.75,.27,.02,.02,1.1,8);}k.O(m.brass,-.52,1.3,0,.27,.02,PI,0,PI/2,0);k.O(m.brass,.52,1.3,0,.27,.02,PI,0,PI/2,0);k.C(m.brass,0,1.57,0,.02,.02,1.04,8,0,0,PI/2);
   const tr=[[0x5a2e1a,.95,.35,.55],[0x2e3a4a,.8,.3,.5],[0x6b5a3a,.6,.25,.4]];let y=.2;tr.forEach(([c,w,h,d],i)=>{const mt=new T.MeshStandardMaterial({color:c,roughness:.7,alphaTest:1e-4});k.B(mt,(i-1)*.04,y+h/2,0,w,h,d,0,i*.08,0);for(const s of [-1,1])k.B(m.brass,(i-1)*.04+s*w*.3,y+h/2,0,.04,h+.01,d+.01,0,i*.08,0);y+=h;});return k.g;},
  armchair(T,m,{mat}={}){const k=kit(T,'armchair'),V=mat||m.green;k.B(V,0,.32,.02,.7,.24,.7);k.B(V,0,.47,.05,.52,.1,.58);k.B(V,0,.7,-.28,.7,.6,.16,-.12,0,0);
   for(const s of [-1,1]){k.B(V,s*.31,.5,.02,.12,.3,.7);k.C(V,s*.31,.66,.02,.07,.07,.7,10,PI/2,0,0);}for(const sx of [-1,1])for(const sz of [-1,1])k.C(m.darkwood,sx*.3,.1,sz*.3,.03,.025,.2,6);return k.g;},
  palm(T,m,{tub=false}={}){const k=kit(T,'palm');if(tub){k.C(m.oak,0,.3,0,.36,.3,.6,12);for(const y of [.1,.5])k.O(m.iron,0,y,0,.33+y*.06,.015,PI*2,PI/2,0,0);}
   else{k.L(m.terracotta,[[0,0],[.22,0],[.25,.05],[.3,.4],[.36,.5],[.34,.55],[0,.55]],0,0,0,16);k.L(m.gold,[[.31,0],[.37,.01],[.37,.04],[.31,.05]],0,.44,0,16);}
   const top=tub?.6:.55;k.C(m.oak,0,top+.6,0,.05,.08,1.2,8,0,0,.05);const s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(.16,.35,.02,.95);s.quadraticCurveTo(-.12,.35,0,0);
   const lg=new T.ShapeGeometry(s,6);const pos=lg.attributes.position;for(let i=0;i<pos.count;i++){const y=pos.getY(i);pos.setZ(i,-y*y*.55);}lg.computeVertexNormals();
   for(let i=0;i<9;i++){const a=i*PI*2/9;const l=new T.Mesh(lg,m.leaf);l.position.set(.04,top+1.18,0);l.rotation.set(-.9+(i%3)*.15,a,0,'YXZ');k.g.add(l);}return k.g;},
  bed(T,m){const k=kit(T,'brass bed');k.B(m.wood,0,.35,0,1.4,.12,2);k.B(m.paper,0,.48,0,1.34,.16,1.94);k.B(new T.MeshStandardMaterial({color:0x6a2430,roughness:.9,alphaTest:1e-4}),0,.57,.25,1.38,.05,1.4);k.B(m.paper,0,.6,-.78,1,.12,.32);
   for(const [z,h] of [[-1,1.3],[1,.95]]){for(const x of [-.7,.7]){k.C(m.brass,x,h/2,z,.025,.025,h,8);k.S(m.brass,x,h+.03,z,.04);}k.C(m.brass,0,h-.05,z,.02,.02,1.4,8,0,0,PI/2);k.C(m.brass,0,.45,z,.02,.02,1.4,8,0,0,PI/2);for(let i=1;i<6;i++)k.C(m.brass,-.7+i*.233,(h+.45)/2-.03,z,.01,.01,h-.5,6);}return k.g;},
  washstand(T,m){const k=kit(T,'washstand');k.B(m.oak,0,.4,0,.8,.8,.45);k.B(m.marble,0,.82,0,.86,.04,.5);k.B(m.marble,0,1.0,-.23,.86,.32,.03);
   k.L(m.paper,[[0,0],[.14,.02],[.2,.1],[.2,.11],[.13,.04],[0,.03]],0,.84,.02,18);k.L(m.paper,[[0,0],[.06,0],[.08,.06],[.05,.18],[.06,.24],[.08,.26],[0,.26]],.18,.84,-.08,14);return k.g;},
  // --- the Sunken Gardens
  urn(T,m){const k=kit(T,'urn');k.B(m.stone,0,.5,0,.5,1,.5);k.B(m.stone,0,1.03,0,.6,.06,.6);k.B(m.stone,0,.04,0,.6,.08,.6);
   k.L(m.stone,[[0,0],[.12,0],[.1,.06],[.08,.12],[.22,.24],[.27,.38],[.24,.48],[.3,.55],[.28,.58],[0,.56]],0,1.06,0,18);for(const s of [-1,1])k.O(m.stone,s*.26,1.48,0,.07,.018,PI,0,0,s*PI/2);return k.g;},
  geyser(T,m){const k=kit(T,'geyser basin');k.L(m.stone,[[1.1,0],[1.2,0],[1.2,.4],[1.1,.45],[1.0,.4],[1.0,.1],[0,.1]],0,0,0,32);const w=k.C(m.water,0,.3,0,1.0,1.0,.02,32);
   k.L(m.bronze,[[0,0],[.25,0],[.22,.1],[.1,.2],[.06,.5],[.09,.55],[.03,.6],[0,.6]],0,.1,0,14);for(let i=0;i<8;i++){const a=i*PI/4;k.B(m.stone,Math.cos(a)*1.15,.47,Math.sin(a)*1.15,.3,.06,.18,0,-a,0);}
   const jet=k.sub(0,.7,0);const j1=k.C(m.jet,0,1.2,0,.03,.12,2.4,12,0,0,0,jet),j2=k.C(m.jet,0,.8,0,.1,.25,1.6,12,0,0,0,jet);
   const drops=[];for(let i=0;i<24;i++){const d=k.S(m.jet,0,0,0,.04,1,1,1,jet);drops.push(d);}
   return {group:k.g,live:jet,tick:(t)=>{const p=.75+.25*Math.sin(t*1.3)+(Math.sin(t*.21)>.92?.6:0);jet.scale.set(1,p,1);drops.forEach((d,i)=>{const u=((t*.6+i/24)%1),a=i*2.4;d.position.set(Math.cos(a)*u*.8,2.4*p*(1-u)*(.5+u)+.2,Math.sin(a)*u*.8);});}};},
  bench(T,m){const k=kit(T,'garden bench');const s=new T.Shape();s.moveTo(-.3,0);s.lineTo(-.24,0);s.quadraticCurveTo(-.16,.25,-.2,.42);s.lineTo(.22,.42);s.quadraticCurveTo(.15,.25,.26,0);s.lineTo(.32,0);s.quadraticCurveTo(.2,.25,.28,.46);
   s.lineTo(.25,.9);s.quadraticCurveTo(.3,.98,.2,.95);s.lineTo(.22,.48);s.lineTo(-.26,.48);s.quadraticCurveTo(-.22,.25,-.3,0);const eg=new T.ExtrudeGeometry(s,{depth:.04,bevelEnabled:false,curveSegments:6});
   for(const x of [-.75,.75])k.at(new T.Mesh(eg,m.iron),x-.02,0,0,0,-PI/2,0);for(let i=0;i<5;i++)k.B(m.oak,0,.47,-.22+i*.1,1.6,.03,.07);for(let i=0;i<3;i++)k.B(m.oak,0,.6+i*.12,.24+i*.01,1.6,.07,.03,-.15,0,0);return k.g;},
  figure(T,m,{mat,dress=true,pose='stand',hat='none'}={}){const parts=[],MX=(x,y,z,rx=0,ry=0,rz=0,s=[1,1,1])=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(...s));
   const add=(geo,mx)=>parts.push({geo,mx});
   // Cloth hangs in folds: a turned profile whose rim waves in and out, deepest at the hem and gone at the waist.
   const draped=(prof,seg,folds,deep,mx)=>{const g=lathe(T,prof,seg),P=g.attributes.position,top=prof.reduce((a,b)=>Math.max(a,b[1]),0),low=prof.reduce((a,b)=>Math.min(a,b[1]),9);
    for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i),r=Math.hypot(x,z);if(r<1e-4)continue;const a=Math.atan2(z,x),f=1-(P.getY(i)-low)/(top-low),k=1+deep*f*(Math.cos(a*folds)+.4*Math.cos(a*(folds*2+1)+1));P.setX(i,x*k);P.setZ(i,z*k);}
    g.computeVertexNormals();add(g,mx);};
   if(dress){draped([[0,.02],[.33,.02],[.335,.05],[.3,.22],[.25,.45],[.2,.7],[.15,.93],[.125,1.02]],48,9,.085,MX(0,0,0,0,0,0,[1,1,.9]));
    add(new T.CylinderGeometry(.132,.138,.05,20),MX(0,1.02,0,0,0,0,[1,1,.85]));
    add(lathe(T,[[.125,1.03],[.15,1.12],[.172,1.22],[.17,1.3],[.185,1.36],[.13,1.43],[.06,1.47],[.048,1.5]],20),MX(0,0,0,0,0,0,[1.08,1,.74]));
    add(new T.TorusGeometry(.062,.014,6,16),MX(0,1.485,0,PI/2));}
   else{for(const s of [-1,1]){add(new T.CylinderGeometry(.088,.062,.8,12),MX(s*.088,.47,0));add(new T.CapsuleGeometry(.045,.13,3,8),MX(s*.092,.055,.045,PI/2,0,0,[1,1,.8]));}
    // a frock coat, open at the front below the waist, with a collar and lapels
    draped([[.235,.62],[.2,.82],[.165,1.0],[.185,1.15],[.2,1.28],[.2,1.35],[.13,1.44],[.055,1.48]],32,5,.05,MX(0,0,-.01,0,0,0,[1.12,1,.76]));add(new T.SphereGeometry(.15,14,8),MX(0,.86,0,0,0,0,[1.05,.7,.75]));
    for(const s of [-1,1])add(new T.BoxGeometry(.055,.26,.014),MX(s*.05,1.28,.148,-.12,s*.25,s*.3));for(let i=0;i<4;i++)add(new T.SphereGeometry(.011,6,4),MX(.0,1.0+i*.055,.142));
    add(new T.CylinderGeometry(.06,.072,.05,14,1,true),MX(0,1.475,0));}
   // head: skull, jaw, nose, brow and ears
   add(new T.SphereGeometry(.098,18,14),MX(0,1.65,-.008,0,0,0,[.86,1.02,1.02]));add(new T.SphereGeometry(.07,14,10),MX(0,1.592,.022,0,0,0,[.86,.95,.95]));
   add(new T.ConeGeometry(.017,.05,6),MX(0,1.632,.098,-.22));add(new T.SphereGeometry(.016,8,6),MX(0,1.612,.1,0,0,0,[1,.7,.8]));add(new T.CapsuleGeometry(.011,.085,3,6),MX(0,1.668,.083,0,0,PI/2));add(new T.CapsuleGeometry(.008,.03,2,6),MX(0,1.578,.084,0,0,PI/2));
   for(const s of [-1,1])add(new T.SphereGeometry(.02,8,6),MX(s*.086,1.632,-.005,0,0,0,[.4,1.2,.8]));
   add(new T.CylinderGeometry(.043,.052,.12,12),MX(0,1.52,-.004));
   // hair: rolled and pinned up, or cut short
   add(new T.SphereGeometry(.106,16,10,0,PI*2,0,PI*.55),MX(0,1.66,-.018,-.45,0,0,[.9,1,1]));if(dress&&hat!=='veil')add(new T.SphereGeometry(.052,12,8),MX(0,1.7,-.105,0,0,0,[1,.9,.8]));
   // the round slab a statue is cut with
   if(!mat)add(lathe(T,[[0,0],[.4,0],[.4,.03],[.37,.055],[0,.055]],28),MX(0,-.02,0));
   const arm=(s,sh,el)=>{const up=new T.CapsuleGeometry(.045,.24,3,8),fo=new T.CapsuleGeometry(.04,.22,3,8),hand=new T.SphereGeometry(.045,8,6);
    const S=new T.Matrix4().compose(new T.Vector3(s*.21,1.4,0),new T.Quaternion().setFromEuler(new T.Euler(sh[0],0,sh[1]*s)),new T.Vector3(1,1,1));
    add(up,S.clone().multiply(MX(0,-.16,0)));const E=S.clone().multiply(MX(0,-.32,0,el,0,0));add(fo,E.clone().multiply(MX(0,-.14,0)));add(hand,E.clone().multiply(MX(0,-.3,0)));};
   if(pose==='weep'){arm(-1,[-1.9,-.35],-2.1);arm(1,[-1.9,-.35],-2.1);}else if(pose==='wave'){arm(-1,[0,.08],0);arm(1,[-.3,2.5],-.4);}else if(pose==='point'){arm(-1,[0,.08],0);arm(1,[-1.4,.1],-.1);}else{arm(-1,[0,.08],-.3);arm(1,[0,.08],-.3);}
   if(hat==='bonnet'){add(new T.SphereGeometry(.13,12,8,0,PI*2,0,PI/2),MX(0,1.64,-.02,-.3,0,0,[1,.9,1.1]));add(new T.CylinderGeometry(.17,.17,.015,16),MX(0,1.66,.03,-.45));}
   else if(hat==='top'){add(new T.CylinderGeometry(.09,.09,.2,14),MX(0,1.79,0));add(new T.CylinderGeometry(.15,.15,.012,16),MX(0,1.7,0));}
   else if(hat==='veil')add(lathe(T,[[0,.3],[.12,.28],[.16,.1],[.2,-.2],[.21,-.25]],14),MX(0,1.42,-.01));
   const g=new T.Group();g.name='Model figure';g.add(new T.Mesh(window.edenLookModels.join(T,parts),mat||m.stone));return g;},
  // --- the False Gate
  tiledFountain(T,m){const k=kit(T,'tiled fountain');const o=new T.CylinderGeometry(1.5,1.55,.55,8,1,true);k.at(new T.Mesh(o,m.tile),0,.275,0);m.tile.map.repeat.set(4,1);
   k.L(m.stone,[[1.4,.55],[1.62,.55],[1.62,.61],[1.4,.61],[1.4,.55]],0,0,0,8);k.C(m.stone,0,.06,0,1.45,1.45,.1,8);k.C(m.water,0,.48,0,1.42,1.42,.02,8);k.L(m.tile,[[0,0],[.22,0],[.16,.2],[.12,.6],[.18,.7],[.6,.85],[.62,.9],[.12,.95],[.1,1.2],[.18,1.3],[0,1.36]],0,.5,0,16);
   k.C(m.water,0,1.33,0,.58,.58,.02,16);const jet=k.sub(0,1.86,0);k.C(m.jet,0,.15,0,.02,.06,.3,8,0,0,0,jet);for(let i=0;i<8;i++){const a=i*PI/4;k.C(m.jet,Math.cos(a)*.6,-.35,Math.sin(a)*.6,.015,.03,.75,6,0,0,0,jet);}
   return {group:k.g,live:jet,tick:(t)=>{jet.children[0].scale.y=.9+.15*Math.sin(t*3);}};},
  stall(T,m,{sign='CURIOS',color='#a82a22',burnt=false}={}){const k=kit(T,burnt?'burnt stall':'stall');const W=burnt?m.char:m.wood;
   for(const x of [-.95,.95])for(const z of [-.45,.45])k.B(W,x,1.15,z,.08,2.3,.08,0,0,burnt&&x>0&&z>0?.08:0);k.B(W,0,.85,.3,1.9,.06,.5);k.B(W,0,.42,.45,1.9,.84,.04);k.B(W,0,2.32,0,2.0,.08,1.0);
   const aw=tex(T,256,64,(g,w,h)=>{for(let i=0;i<10;i++){g.fillStyle=i%2?color:'#efe2c2';g.fillRect(i*w/10,0,w/10,h);}if(burnt){g.fillStyle='rgba(20,14,10,.75)';for(let i=0;i<30;i++){g.beginPath();g.arc((i*53)%w,(i*29)%h,8+(i%4)*6,0,7);g.fill();}}});
   const awm=new T.MeshStandardMaterial({map:aw,roughness:.9,side:T.DoubleSide,alphaTest:1e-4});const a=k.P(awm,0,2.1,.85,2.05,.9,-1.0,0,0);if(burnt){a.scale.x=.7;a.position.x=-.3;a.rotation.z=.12;}
   const sb=label(T,sign,{w:512,h:128,bg:burnt?'#2a201a':'#efe2c2',fg:burnt?'#6f6050':color,font:'bold 62px Georgia'});k.P(decalMat(T,sb,burnt?0:.15),0,2.52,.5,1.7,.36,0,0,burnt?.05:0);
   for(let i=0;i<3;i++){const c=k.B(burnt?m.char:m.oak,-.6+i*.55,.2+(i===1?.0:0),.95+(i%2)*.12,.42,.4,.4,0,i*.4,0);if(i===2)k.B(burnt?m.ash:m.oak,-.6+i*.55,.6,.95,.36,.36,.36,0,.7,0);}
   if(burnt){for(let i=0;i<6;i++)k.B(m.char,-.7+i*.3,.04,-.2+(i%3)*.25,.6,.06,.08,0,i*1.1,0);k.P(new T.MeshStandardMaterial({color:0x111,roughness:1,transparent:true,opacity:.6,alphaTest:1e-4}),0,.005,.2,2.6,2,-PI/2);}
   return k.g;},
  lantern(T,m){const k=kit(T,'wall lantern');k.B(m.iron,0,0,-.02,.12,.24,.04);k.C(m.iron,0,.05,.22,.012,.012,.46,6,PI/2,0,0);const s=new T.Shape();s.moveTo(0,0);s.quadraticCurveTo(.2,0,.25,-.18);s.lineTo(.23,-.18);s.quadraticCurveTo(.18,-.02,0,-.03);
   k.at(new T.Mesh(new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false,curveSegments:6}),m.iron),0,.05,0,0,-PI/2,0);
   k.L(m.iron,[[0,0],[.12,0],[.06,.08],[0,.12]],0,-.12,.44,6).rotation.y=PI/4;k.C(m.glass,0,-.3,.44,.1,.08,.3,6);k.C(m.iron,0,-.47,.44,.06,.09,.05,6);const b=k.S(m.lamp,0,-.3,.44,.05,1,1.4,1);b.name='Model lantern flame';return k.g;},
  turnstile(T,m){const k=kit(T,'turnstile');k.L(m.brass,[[0,0],[.12,0],[.1,.05],[.06,.1],[.06,.85],[.09,.9],[.05,.98],[0,.98]],0,0,0,12);const r=k.sub(0,.9,0);
   for(let i=0;i<3;i++){const a=i*PI*2/3;k.C(m.brass,Math.cos(a)*.3,0,Math.sin(a)*.3,.02,.02,.6,6,0,-a,PI/2,r);}k.B(m.wood,-.55,.5,0,.06,1,1.2);k.B(m.wood,.55,.5,0,.06,1,1.2);k.B(m.gold,-.55,1.01,0,.08,.03,1.22);k.B(m.gold,.55,1.01,0,.08,.03,1.22);
   return {group:k.g,live:r,tick:(t)=>{r.rotation.y=Math.floor(t/7)*PI*2/3+Math.min(1,(t%7)*2)*PI*2/3;}};},
  // --- the Palace of Mirrors
  mirror(T,m){const k=kit(T,'gilt mirror');const o=new T.Shape(),W=.6,H=2.4;o.moveTo(-W,0);o.lineTo(W,0);o.lineTo(W,H);o.quadraticCurveTo(W,H+.45,0,H+.55);o.quadraticCurveTo(-W,H+.45,-W,H);o.closePath();
   const i=new T.Path(),w=W-.1,h=H;i.moveTo(-w,.1);i.lineTo(w,.1);i.lineTo(w,h);i.quadraticCurveTo(w,h+.35,0,h+.43);i.quadraticCurveTo(-w,h+.35,-w,h);i.closePath();o.holes.push(i);
   k.at(new T.Mesh(new T.ExtrudeGeometry(o,{depth:.08,bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelSegments:2,curveSegments:12}),m.gold),0,.1,-.06);
   const gs=new T.Shape();gs.moveTo(-w,.1);gs.lineTo(w,.1);gs.lineTo(w,h);gs.quadraticCurveTo(w,h+.35,0,h+.43);gs.quadraticCurveTo(-w,h+.35,-w,h);gs.closePath();k.at(new T.Mesh(new T.ShapeGeometry(gs,12),m.mirror),0,.1,-.02);
   k.S(m.gold,0,H+.72,0,.08,1,1.3,.6);for(const s of [-1,1])k.S(m.gold,s*W,H+.1,.02,.06);k.B(m.gold,0,.05,0,1.3,.1,.16);return k.g;},
  projector(T,m){const k=kit(T,'projector');k.C(m.iron,0,.6,0,.05,.06,1.1,10);for(let i=0;i<3;i++){const a=i*PI*2/3;k.B(m.iron,Math.sin(a)*.25,.04,Math.cos(a)*.25,.08,.06,.55,0,a,0);}
   k.B(m.iron,0,1.3,0,.36,.34,.6);k.C(m.black,0,1.3,.38,.05,.06,.2,14,PI/2,0,0);k.C(m.brass,0,1.3,.5,.065,.065,.05,14,PI/2,0,0);k.C(m.iron,0,1.35,-.42,.13,.13,.3,14,PI/2,0,0);k.C(m.iron,0,1.6,-.42,.04,.04,.25,8);
   const reels=k.sub();for(const [y,z] of [[1.75,.12],[1.75,-.22]]){const r=k.C(m.iron,0,y,z,.24,.24,.03,20,0,0,PI/2,reels);for(let i=0;i<4;i++)k.B(m.brass,0,y,z,.035,.4,.03,i*PI/4,0,0,reels);}
   const beam=new T.Mesh(new T.ConeGeometry(1.4,9,24,1,true),m.beam);beam.rotation.x=PI/2;beam.position.set(0,1.3,.55+4.5);beam.name='Model projector beam';const bg=k.sub();bg.add(beam);
   const lens=k.S(m.lamp,0,1.3,.53,.05,1,1,.3);
   return {group:k.g,live:k.sub(),tick:(t)=>{m.beam.opacity=.07+.03*Math.sin(t*23)*Math.sin(t*7);reels.children.forEach((c,i)=>{c.rotation.x=t*3;});},beam:bg,reels};},
  stanchion(T,m){const k=kit(T,'stanchion');k.L(m.brass,[[0,0],[.16,0],[.16,.02],[.06,.05],[.025,.08],[.025,.9],[.05,.94],[.04,1.0],[0,1.02]],0,0,0,14);return k.g;},
  // --- the Redwood Chapel and the Rose Window
  pew(T,m,{w=2.6,wood}={}){const W=wood||m.redwood,J=window.edenLookModels.join,MX=(x,y,z,rx=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,0,0)),new T.Vector3(1,1,1));
   const end=(()=>{const s=new T.Shape();s.moveTo(-.25,0);s.lineTo(.25,0);s.lineTo(.27,.95);s.quadraticCurveTo(.27,1.05,.17,1.05);s.quadraticCurveTo(.05,1.05,.05,.8);s.lineTo(-.22,.6);s.lineTo(-.25,0);const g=new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false,curveSegments:6});g.rotateY(-PI/2);return g;})();
   return [{mat:W,geo:J(T,[{geo:end,mx:MX(-w/2,0,0)},{geo:end,mx:MX(w/2+.05,0,0)},{geo:new T.BoxGeometry(w,.05,.42),mx:MX(0,.45,-.02)},{geo:new T.BoxGeometry(w,.5,.04),mx:MX(0,.75,.22,.12)},{geo:new T.BoxGeometry(w,.04,.12),mx:MX(0,.85,.32)},{geo:new T.BoxGeometry(w,.3,.03),mx:MX(0,.25,-.18)}])}];},
  bibleStand(T,m){const k=kit(T,'bible stand');k.L(m.redwood,[[0,0],[.25,0],[.25,.06],[.08,.1],[.06,.4],[.09,.7],[.06,1.0],[.1,1.05],[0,1.05]],0,0,0,12);const top=k.sub(0,1.12,0);top.rotation.x=.45;
   k.B(m.redwood,0,0,0,.6,.04,.45,0,0,0,top);const c=new T.MeshStandardMaterial({color:0x2a120c,roughness:.6,alphaTest:1e-4});for(const s of [-1,1]){k.B(c,s*.15,.035,0,.3,.03,.4,0,0,s*.06,top);k.B(m.paper,s*.145,.055,0,.28,.025,.38,0,0,s*.06,top);}
   k.C(new T.MeshStandardMaterial({color:0x7a1018,roughness:.8,alphaTest:1e-4}),0,-.08,.16,.006,.006,.25,4,0,0,0,top);return k.g;},
  bellFrame(T,m,{n=1,r=.5}={}){const k=kit(T,'bell frame');const span=n>1?2.2:1.3,H=n>1?2.0:2.4;for(const x of [-span/2,span/2]){k.B(m.oak,x,H/2,-.3,.14,H,.14,.15,0,0);k.B(m.oak,x,H/2,.3,.14,H,.14,-.15,0,0);k.B(m.oak,x,.1,0,.16,.16,1.0);}
   k.B(m.oak,0,H,0,span+.3,.16,.16);const bells=[];for(let i=0;i<n;i++){const x=n>1?(i-1)*.72:0,rr=n>1?[.32,.42,.28][i]:r,b=k.sub(x,H-.08,0);
    k.B(m.oak,0,0,0,.18,.14,.3,0,0,0,b);k.L(m.bronze,[[0,-.05],[rr*.45,-.06],[rr*.55,-.25*rr*2],[rr*.62,-.55*rr*2],[rr*.9,-.85*rr*2],[rr,-.95*rr*2],[rr*.95,-.98*rr*2],[0,-.9*rr*2]],0,0,0,20,b);k.S(m.iron,0,-1.7*rr,0,.05*rr*2,1,1,1,b);k.C(m.iron,0,-1.2*rr,0,.012,.012,rr,6,0,0,0,b);bells.push(b);}
   return {group:k.g,live:k.sub(),bells,tick:(t)=>{bells.forEach((b,i)=>{b.rotation.x=Math.sin(t*.9+i*1.7)*.05;});}};},
  weddingArch(T,m){const k=kit(T,'wedding arch');for(const x of [-.9,.9])k.C(m.oak,x,.95,0,.04,.05,1.9,8);k.O(m.oak,0,1.9,0,.9,.04,PI);const cols=[0xb98a6a,0xd7c49a,0x9a6b7a,0xc9b27a,0x8a7a5a,0x7a8a5a],fl=cols.map(c=>new T.MeshStandardMaterial({color:c,roughness:.9,alphaTest:1e-4}));
   let i=0;const put=(x,y)=>{k.S(fl[i%6],x+Math.sin(i*7)*.05,y,Math.cos(i*5)*.06,.05+(i%3)*.015);i++;};for(let y=.3;y<1.9;y+=.12){put(-.9,y);put(.9,y);}for(let a=0;a<=PI;a+=.08)put(Math.cos(a)*.9,1.9+Math.sin(a)*.9);return k.g;},
  // --- the First Cathedral
  hymnBoard(T,m,{nums=['1876','1904','1915','8']}={}){const k=kit(T,'hymn board');k.B(m.oak,0,1.2,0,.8,1.3,.05);k.O(m.oak,0,1.85,0,.4,.04,PI);const t=tex(T,256,384,(g,w,h)=>{g.fillStyle='#1b1410';g.fillRect(0,0,w,h);nums.forEach((n,i)=>{g.fillStyle='#e9e2d0';g.fillRect(20,20+i*90,w-40,74);g.fillStyle='#1b1410';g.font='bold 60px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText(n,w/2,58+i*90);});});
   k.P(decalMat(T,t,.15),0,1.2,.03,.7,1.15);k.C(m.oak,0,.3,0,.03,.03,.6,6);k.B(m.oak,0,.02,0,.4,.04,.3);return k.g;},
  choirStall(T,m){const W=m.oak,J=window.edenLookModels.join,MX=(x,y,z,rx=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,0,0)),new T.Vector3(1,1,1));const w=1.8;
   const arch=(()=>{const s=new T.Shape();s.moveTo(-.25,0);s.lineTo(.25,0);s.lineTo(.25,.3);s.absarc(0,.3,.25,0,PI,false);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false,curveSegments:8});return g;})();
   const parts=[{geo:new T.BoxGeometry(w,.05,.45),mx:MX(0,.45,0)},{geo:new T.BoxGeometry(w,.45,.42),mx:MX(0,.22,0)},{geo:new T.BoxGeometry(w,1.6,.05),mx:MX(0,1.25,.24)},{geo:new T.BoxGeometry(w+.1,.08,.4),mx:MX(0,2.08,.1)},{geo:new T.BoxGeometry(w,.9,.04),mx:MX(0,.45,-.7)},{geo:new T.BoxGeometry(w,.04,.25),mx:MX(0,.92,-.65,-.2)}];
   for(let i=0;i<3;i++)parts.push({geo:arch,mx:MX(-.6+i*.6,1.2,.2)});for(const x of [-w/2,w/2])parts.push({geo:new T.BoxGeometry(.05,1.0,.5),mx:MX(x,.5,0)});return [{mat:W,geo:J(T,parts)}];},
  cornerstone(T,m){const k=kit(T,'cornerstone');k.B(m.stone,0,.3,0,.9,.6,.6);k.B(m.black,0,.6,0,.5,.02,.32);const cu=new T.MeshStandardMaterial({color:0x8a5a3a,metalness:.8,roughness:.4,alphaTest:1e-4});
   k.B(cu,0,.58,0,.46,.06,.28);k.B(cu,0,.75,-.18,.46,.02,.3,-1.2,0,0);const paper=tex(T,256,256,(g,w,h)=>{g.fillStyle='#e8dcbc';g.fillRect(0,0,w,h);g.fillStyle='#2a1e12';g.font='bold 26px Georgia';g.textAlign='center';g.fillText('THE DAILY APPLE',w/2,38);g.font='16px Georgia';g.fillText('CENTENNIAL EDITION · 1876',w/2,62);g.fillRect(16,72,w-32,2);for(let i=0;i<18;i++)g.fillRect(16+(i%2)*120,88+Math.floor(i/2)*18,100,6);});
   k.P(decalMat(T,paper),-.05,.62,.02,.32,.22,-PI/2,0,.1);k.C(m.gold,.14,.625,.06,.03,.03,.008,16);k.B(m.paper,.12,.623,-.06,.1,.004,.05,0,.4,0);
   k.P(decalMat(T,label(T,'A.D. 1876',{bg:'#cfc8b8',fg:'#3d3020'})),0,.3,.302,.6,.15);return k.g;},
  candleStand(T,m){const k=kit(T,'candle stand');k.L(m.brass,[[0,0],[.2,0],[.2,.03],[.06,.08],[.03,.3],[.06,.36],[.025,.4],[.02,1.2],[.05,1.25],[.09,1.3],[.03,1.33],[0,1.33]],0,0,0,14);k.C(m.wax,0,1.45,0,.03,.03,.24,10);const f=k.S(m.lamp,0,1.6,0,.022,1,1.8,1);f.name='Model candle flame';return k.g;},
  engine(T,m){const k=kit(T,'engine model');k.B(m.slate,0,.15,0,2.4,.3,1);k.B(m.iron,-.5,.5,0,1.2,.4,.3);k.C(m.iron,-.75,.75,0,.22,.22,.7,18,0,0,PI/2);k.C(m.brass,-.75,.75,0,.23,.23,.04,18,0,0,PI/2).position.x=-1.1;
   k.C(m.brass,-.15,.75,0,.025,.025,.5,8,0,0,PI/2);for(const z of [-.32,.32])k.B(m.iron,.65,.55,z,.2,.5,.08);k.C(m.iron,.65,.85,0,.04,.04,.9,8,PI/2,0,0);
   const wh=k.sub(.65,.85,.42);k.O(m.iron,0,0,0,.62,.05,PI*2,0,0,0,wh);k.C(m.iron,0,0,0,.09,.09,.12,12,PI/2,0,0,wh);for(let i=0;i<8;i++)k.B(m.iron,0,0,0,.035,1.2,.035,0,0,i*PI/8,wh);
   const rod=k.sub(.1,.75,0);k.B(m.brass,.15,0,0,.55,.03,.03,0,0,0,rod);const gov=k.sub(-.2,1.15,0);k.C(m.brass,0,0,0,.012,.012,.3,6,0,0,0,gov);for(const s of [-1,1])k.S(m.brass,s*.09,-.05,0,.035,1,1,1,gov);
   return {group:k.g,live:k.sub(),parts:[wh,rod,gov],tick:(t)=>{wh.rotation.z=-t*1.2;rod.position.x=.1+Math.cos(t*1.2)*.12;gov.rotation.y=t*2.4;}};},
  // --- the Campanile
  bale(T,m){const k=kit(T,'cotton bale');const b=k.B(m.cotton,0,.5,0,.7,1.0,1.2);for(let i=0;i<4;i++)k.B(m.iron,0,.5,-.45+i*.3,.72,1.02,.03);k.B(m.canvas,0,.5,.61,.62,.9,.01);return k.g;},
  // --- the High Tower
  switchboard(T,m){const k=kit(T,'switchboard');k.B(m.iron,0,1.1,-.05,3.1,2.2,.08);k.B(m.marble,0,1.15,0,3,1.9,.05);k.B(m.oak,0,2.3,0,3.2,.12,.18);
   const dial=tex(T,128,128,(g,w)=>{g.fillStyle='#f0e8d4';g.beginPath();g.arc(64,64,60,0,7);g.fill();g.strokeStyle='#2a1e12';g.lineWidth=3;for(let i=0;i<11;i++){const a=PI*.8+i*PI*1.4/10;g.beginPath();g.moveTo(64+Math.cos(a)*44,64+Math.sin(a)*44);g.lineTo(64+Math.cos(a)*54,64+Math.sin(a)*54);g.stroke();}g.lineWidth=4;g.strokeStyle='#8a1c12';g.beginPath();g.moveTo(64,64);g.lineTo(64+Math.cos(PI*1.9)*46,64+Math.sin(PI*1.9)*46);g.stroke();});
   const dm=decalMat(T,dial,.15);for(let i=0;i<6;i++){const x=-1.25+i*.5;k.C(m.brass,x,1.82,.03,.17,.17,.04,20,PI/2,0,0);k.P(dm,x,1.82,.052,.3,.3);}
   const names=['TEMPLE','COURT OF HONOR','LAGOON','MIDWAY','ELECTRIC TOWER','CASCADES','PLAYHOUSE','HOTEL','GARDENS','OBSERVATORY','CHAPEL','ARCHES'];
   const lbl=tex(T,1024,64,(g,w,h)=>{g.fillStyle='#e8e0cc';g.fillRect(0,0,w,h);g.fillStyle='#2a1e12';g.font='bold 15px Georgia';g.textAlign='center';names.forEach((n,i)=>g.fillText(n,(i+.5)*w/12,38));});
   k.P(decalMat(T,lbl,.1),0,.66,.03,2.8,.14);const levers=[];
   for(let i=0;i<12;i++){const x=-1.28+i*.233,l=k.sub(x,1.1,.05);k.B(m.slate,x,1.1,.035,.12,.3,.02);k.C(m.brass,0,0,0,.012,.012,.06,6,0,0,PI/2,l);const arm=k.sub(0,0,0,l);k.B(m.brass,0,.13,0,.02,.26,.02,0,0,0,arm);k.S(m.black,0,.27,0,.022,1,1,1,arm);arm.rotation.x=i===0?.9:(i%3?-.35:.35);levers.push(arm);}
   // the temple lever, tied down with string
   k.C(new T.MeshStandardMaterial({color:0xb02a20,roughness:.9,alphaTest:1e-4}),-1.28,.98,.17,.006,.006,.28,4,-.5,0,0);k.B(m.oak,0,.4,.25,3,.06,.4);return k.g;},
  dynamo(T,m){const k=kit(T,'dynamo');k.B(m.slate,0,.12,0,2.2,.24,1.2);for(const x of [-.55,.55]){k.C(m.iron,x,.85,0,.42,.42,.35,20,0,0,PI/2);}
   k.B(m.iron,0,.55,0,1.6,.3,.5);for(const x of [-.95,.95])k.B(m.iron,x,.7,0,.15,.9,.25);const arm=k.sub(0,.85,0);k.C(m.brass,0,0,0,.28,.28,.7,24,0,0,PI/2,arm);for(let i=0;i<12;i++){const a=i*PI/6;k.B(new T.MeshStandardMaterial({color:0x8a4a2a,metalness:.7,roughness:.4,alphaTest:1e-4}),0,Math.cos(a)*.285,Math.sin(a)*.285,.66,.03,.04,a,0,0,arm);}
   k.C(m.iron,0,0,0,.04,.04,2.1,8,0,0,PI/2,arm);const pul=k.sub(1.1,.85,0);k.C(m.oak,0,0,0,.25,.25,.15,20,0,0,PI/2,pul);
   return {group:k.g,live:k.sub(),parts:[arm,pul],tick:(t)=>{arm.rotation.x=t*6;pul.rotation.x=t*6;}};},
  lens(T,m){const k=kit(T,'great lamp');// an oak cabinet to stand on: iron foot, cornice, a raised panel and brass beading on every side
   k.B(m.iron,0,.06,0,1.1,.12,1.1);k.B(m.oak,0,.51,0,.94,.8,.94);k.B(m.oak,0,.95,0,1.08,.1,1.08);k.B(m.iron,0,.9,0,1,.03,1);
   for(let i=0;i<4;i++){const s=k.sub(0,.51,0);s.rotation.y=i*PI/2;k.B(m.darkwood,0,0,.475,.66,.54,.02,0,0,0,s);k.B(m.oak,0,0,.49,.5,.38,.02,0,0,0,s);for(const y of [-.28,.28])k.B(m.brass,0,y,.485,.68,.015,.02,0,0,0,s);for(const x of [-.335,.335])k.B(m.brass,x,0,.485,.015,.56,.02,0,0,0,s);}
   k.L(m.brass,[[.55,0],[.6,0],[.6,.06],[.52,.08]],0,1,0,24);const core=k.S(m.lamp,0,1.75,0,.18);core.name='Model great lamp core';
   for(let i=0;i<9;i++){const y=1.12+i*.13,r=.62-Math.abs(i-4)*.06;k.at(new T.Mesh(new T.TorusGeometry(r,.05,4,28),m.glass),0,y,0,PI/2);}
   k.L(m.brass,[[0,0],[.6,0],[.45,.2],[.12,.3],[.06,.45],[0,.5]],0,2.3,0,16);for(let i=0;i<6;i++){const a=i*PI/3;k.C(m.brass,Math.cos(a)*.64,1.65,Math.sin(a)*.64,.015,.015,1.3,6);}return {group:k.g,core};},
  reel(T,m){const k=kit(T,'cable reel');for(const z of [-.25,.25])k.C(m.oak,0,.45,z,.45,.45,.05,20,PI/2,0,0);k.C(new T.MeshStandardMaterial({color:0x2a2420,roughness:.7,alphaTest:1e-4}),0,.45,0,.32,.32,.45,20,PI/2,0,0);return k.g;},
  toolChest(T,m){const k=kit(T,'tool chest');k.B(new T.MeshStandardMaterial({color:0x3a4a3a,roughness:.7,alphaTest:1e-4}),0,.3,0,.9,.6,.45);k.B(m.iron,0,.62,0,.92,.04,.47);for(const s of [-1,1])k.B(m.brass,s*.47,.4,0,.03,.04,.2);
   for(let i=0;i<5;i++)k.L(m.glassG,[[0,0],[.05,0],[.06,.04],[.03,.1],[.035,.14],[0,.15]],-.3+i*.15,.64,0,10);return k.g;},
  // --- the Three Arches
  easel(T,m,{picture}={}){const k=kit(T,'easel');k.C(m.oak,-.35,.85,.1,.02,.025,1.75,6,-.08,0,-.18);k.C(m.oak,.35,.85,.1,.02,.025,1.75,6,-.08,0,.18);k.C(m.oak,0,.85,-.35,.02,.025,1.75,6,.3,0,0);k.B(m.oak,0,.75,.18,.9,.04,.08);
   k.B(m.darkwood,0,1.25,.15,.9,.7,.03,-.08,0,0);if(picture)k.P(decalMat(T,picture,.12),0,1.25,.17,.8,.6,-.08,0,0);return k.g;},
  bollard(T,m){const k=kit(T,'lagoon lamp');k.L(m.iron,[[0,0],[.14,0],[.12,.05],[.07,.1],[.06,.6],[.09,.66],[0,.68]],0,0,0,10);const b=k.S(m.lamp,0,.78,0,.1);b.name='Model bollard globe';return k.g;},
  // --- the Rose Window
  glazierBench(T,m){const k=kit(T,'glazier bench');k.B(m.oak,0,.85,0,2,.06,.9);for(const x of [-.9,.9])for(const z of [-.38,.38])k.B(m.oak,x,.42,z,.07,.84,.07);k.B(m.oak,0,.2,0,1.9,.04,.8);
   const cart=tex(T,512,512,(g,w)=>{g.fillStyle='#e8dcbc';g.fillRect(0,0,w,w);g.strokeStyle='#2a1e12';g.lineWidth=4;g.beginPath();g.arc(w/2,w/2,w*.45,0,7);g.stroke();for(let i=0;i<12;i++){const a=i*PI/6;g.beginPath();g.arc(w/2+Math.cos(a)*w*.28,w/2+Math.sin(a)*w*.28,w*.13,0,7);g.stroke();g.beginPath();g.moveTo(w/2,w/2);g.lineTo(w/2+Math.cos(a)*w*.45,w/2+Math.sin(a)*w*.45);g.stroke();}g.beginPath();g.arc(w/2,w/2,w*.1,0,7);g.stroke();});
   k.P(decalMat(T,cart),-.35,.885,0,.8,.8,-PI/2);const cols=[0x8a1c22,0x1f3f8a,0xc9a23a,0x2a6a3a,0x6a2a7a];cols.forEach((c,i)=>{const gm=new T.MeshStandardMaterial({color:c,roughness:.1,transparent:true,opacity:.6,emissive:c,emissiveIntensity:.15,alphaTest:1e-4,side:T.DoubleSide});k.P(gm,.55,1.2,-.38+i*.04,.6,.7,-.12,0,0);});
   k.B(m.oak,.55,.9,-.3,.7,.04,.25);for(let i=0;i<8;i++)k.B(m.iron,.2+i*.06,.89,.3,.012,.008,.4);k.B(m.iron,-.1,.9,.3,.25,.03,.04);return k.g;},
  castDrum(T,m){const k=kit(T,'column drum');const g=new T.CylinderGeometry(.42,.42,.7,24);const p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getZ(i),p.getX(i)),r=Math.hypot(p.getX(i),p.getZ(i));if(r>.3){const f=1-.06*Math.pow(Math.abs(Math.cos(a*10)),.5);p.setX(i,Math.cos(a)*r*f);p.setZ(i,Math.sin(a)*r*f);}}g.computeVertexNormals();
   k.at(new T.Mesh(g,m.plaster),0,.35,0);return k.g;},
  castFrieze(T,m){const k=kit(T,'frieze block');k.B(m.plaster,0,.45,0,1.4,.9,.35);const t=tex(T,512,256,(g,w,h)=>{g.fillStyle='#eee8dc';g.fillRect(0,0,w,h);g.fillStyle='#b8b0a0';for(let i=0;i<4;i++){const x=40+i*120;g.beginPath();g.ellipse(x+40,150,46,26,0,0,7);g.fill();g.fillRect(x+10,170,8,60);g.fillRect(x+64,170,8,60);g.beginPath();g.moveTo(x+80,140);g.lineTo(x+110,80);g.lineTo(x+100,140);g.fill();g.beginPath();g.arc(x+40,98,14,0,7);g.fill();g.fillRect(x+34,110,12,30);}});
   const mt=new T.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:3,roughness:.95,alphaTest:1e-4});k.P(mt,0,.45,.177,1.36,.86);k.B(m.plaster,0,.95,0,1.3,.1,.3,0,0,.04);return k.g;},
  castHead(T,m){const k=kit(T,'plaster head');k.B(m.plaster,0,.5,0,.4,1,.4);k.C(m.plaster,0,1.08,0,.06,.07,.16,10);k.S(m.plaster,0,1.28,0,.13,.9,1.15,1);k.S(m.plaster,0,1.25,.1,.05,.6,1.2,.6);k.S(m.plaster,0,1.39,-.02,.13,1,.6,1.05);return k.g;},
  // --- the Organ Tower
  organConsole(T,m){const k=kit(T,'organ console');k.B(m.darkwood,0,.55,-.1,2.6,1.1,1.0);k.B(m.darkwood,0,1.5,-.45,2.6,1.4,.3);k.O(m.gold,0,2.2,-.3,1.3,.03,PI);
   const keys=tex(T,512,32,(g,w,h)=>{g.fillStyle='#efe8d6';g.fillRect(0,0,w,h);g.fillStyle='#1a1410';for(let i=0;i<61;i++){g.fillRect(i*w/61,0,1,h);if([1,3,6,8,10].includes(i%12))g.fillRect(i*w/61+3,0,w/61*.6,h*.6);}});const km=new T.MeshStandardMaterial({map:keys,roughness:.4,alphaTest:1e-4});
   for(let i=0;i<5;i++){const y=.82+i*.11,z=.38-i*.12;k.B(m.darkwood,0,y-.025,z,1.7,.04,.2);k.P(km,0,y,z+.02,1.6,.16,-PI/2+.08);}
   const stopCols=[0xf3ecd8,0x2a1a10,0x8a1c22,0x2a3b6a].map(c=>new T.MeshStandardMaterial({color:c,roughness:.4,alphaTest:1e-4}));for(const s of [-1,1]){k.B(m.darkwood,s*1.08,1.25,.0,.4,1.0,.7,0,s*.35,0);for(let r=0;r<6;r++)for(let c=0;c<4;c++){const mt=stopCols[(r+c)%4];
    const sx=s*(.98+c*.06),sz=.25-c*.05+(s>0?0:0);k.C(mt,sx-s*.0,.9+r*.13,sz+.12,.022,.022,.06,8,PI/2,s*.35,0);}}
   k.B(m.wood,0,1.6,.0,.9,.36,.03,-.2,0,0);k.B(m.darkwood,0,.03,.6,1.9,.06,.8);for(let i=0;i<30;i++)k.B(i%12<7&&![1,3,6,8,10].includes(i%12)?m.oak:m.black,-.87+i*.06,.08,.55+(i%3)*.04,.04,.03,.6,0,(i-15)*.012,0);
   k.B(m.oak,0,.52,1.05,1.8,.06,.38);for(const x of [-.8,.8])k.B(m.oak,x,.26,1.05,.06,.5,.38);k.L(m.brass,[[0,0],[.05,0],[.025,.05],[0,.08]],.95,1.1,.2,8);return k.g;},
  musicStand(T,m,{score}={}){const k=kit(T,'music stand');k.C(m.iron,0,.6,0,.012,.015,1.15,6);for(let i=0;i<3;i++){const a=i*PI*2/3;k.C(m.iron,Math.sin(a)*.15,.08,Math.cos(a)*.15,.01,.01,.35,4,Math.cos(a)*.9,0,-Math.sin(a)*.9);}
   const d=k.sub(0,1.2,0);d.rotation.x=-.35;k.B(m.iron,0,0,0,.5,.36,.01,0,0,0,d);k.B(m.iron,0,-.18,.03,.5,.02,.06,0,0,0,d);if(score)k.P(decalMat(T,score,.12),0,.0,.01,.46,.32,0,0,0,d);return k.g;},
 };
 // organ pipes for instancing: one geometry (foot cone, body, mouth), unit height scaled per instance
 function pipeGeo(T){const J=window.edenLookModels.join,MX=(y,sy=1)=>new T.Matrix4().compose(new T.Vector3(0,y,0),new T.Quaternion(),new T.Vector3(1,sy,1));
  const foot=new T.ConeGeometry(1,.12,10,1,true);foot.rotateX(PI);return J(T,[{geo:foot,mx:MX(.06)},{geo:new T.CylinderGeometry(1,1,.88,12,1,true),mx:MX(.56)},{geo:new T.CylinderGeometry(1.06,1.06,.012,12),mx:MX(.125)}]);}

 window.edenLookModels&&Object.assign(window.edenLookModels,MOD);

 // ================= ROOMS =================
 // at: back | front | left | right | side (left or right) | wall (back, left, right) | middle; w,d: footprint (before turning);
 // solid: collision height (0 = walk through); y: lift (for wall-hung things); grid: rows of instanced copies.
 // Each room: a list of items. Placement: at = back | front | left | right | side | wall | middle; w,d footprint; solid =
 // collision height (0 walk through); hang = on a wall at height y; upper = on the gallery (second storey); fixed(D) = exact
 // spots from the room's inner size D={iw,id,h,top}; h = how tall it stands (kept out from under galleries when too tall).
 // Wording on banners, placards and Chronicle placards follows The Daily Apple's Exposition Chronicle (the fairs PDF).
 const ROOMS=(T,m)=>{const X=window.edenLookModels;
  const banner=(id,text,sub,at='wall',o={})=>({id,make:()=>X.banner(T,m,{text,sub,...o}),w:1.4,d:.12,at,y:o.y??4.4,h:4.4,hang:true,solid:0,side:true,...o.it});
  const placard=(id,text,sub,at='wall',o={})=>({id,make:()=>X.placard(T,m,{text,sub,w:o.w||1.8,h:o.h||.5}),w:(o.w||1.8)+.2,d:.1,at,y:o.y??2.3,h:2.6,hang:true,solid:0,...o.it});
  const chron=(id,kind,title,caption,at='middle',near)=>({id,make:()=>X.chronicle(T,m,{kind,title,caption}),w:.95,d:.6,at,near,solid:0,h:1.9});
  const model=(id,kind,label,at='middle',near)=>({id,make:()=>X.scaleModel(T,m,{kind,label}),w:1.7,d:1.2,at,near,solid:1,h:1.6});
  const poster=(id,title,sub,kind,bg,at='wall')=>({id,make:()=>X.poster(T,m,{title,sub,kind,bg}),w:1,d:.1,at,y:1.9,h:2.6,hang:true,solid:0});
  const trusses=(n)=>({id:'trusses',fixed:D=>{const a=[];for(let i=0;i<n;i++)a.push({x:0,y:D.h-2.6,z:-D.id+1.5+i*(2*D.id-3)/(n-1),ry:0,make:()=>X.truss(T,m,{span:2*D.iw+.2,rise:1.6})});return a;}});
  const R={
  observatory:[
   model('crystal','crystal','The Crystal Palace, 1853','middle',[3.5,-3]),
   chron('chron','crystal','The Crystal Palace, New York','Reservoir Square, now Bryant Park. The Crystal Palace no longer stands.','middle',[-3.5,3.5]),
   banner('banner','Exhibition of the Industry of All Nations','New York, 1853–54','back'),
   placard('square','Reservoir Square','now Bryant Park','side'),
   {id:'vitrine1',make:()=>X.vitrine(T,m),w:1.4,d:.7,at:'wall',solid:1.35},{id:'vitrine2',make:()=>X.vitrine(T,m),w:1.4,d:.7,at:'wall',solid:1.35},
   {id:'armillary',make:()=>MOD.armillary(T,m),w:1.6,d:1.6,at:'middle',solid:1.2,near:[0,4]},
   {id:'telescope',make:()=>MOD.telescope(T,m),w:1.4,d:2.4,at:'middle',solid:1.2,near:[-4,-3]},
   {id:'desk',make:()=>MOD.desk(T,m,{}),w:1.6,d:1.6,at:'side',solid:.8},
   {id:'chartcabinet',make:()=>MOD.cabinet(T,m,{w:1.1,h:1.25,d:.55}),w:1.1,d:.6,at:'wall',solid:1.3},
   {id:'fragment',make:()=>MOD.fragment(T,m),w:1.6,d:.6,at:'wall',solid:3},{id:'fragment2',make:()=>MOD.fragment(T,m),w:1.6,d:.6,at:'wall',solid:3}],
  playhouse:[
   {id:'stage',make:()=>MOD.stage(T,m,{w:5.4,d:2.6,title:'MIDWAY PLAISANCE · CHICAGO 1893'}),w:5.4,d:2.6,at:'back',solid:.6,lane:false},
   {id:'statue',make:()=>X.fairStatue(T,m),w:1.2,d:1.2,at:'middle',near:[-5,-4],solid:3.4,h:3.6},
   model('court','court','The Court of Honor, 1893','middle',[5,-4]),
   chron('chron','court','World’s Columbian Exposition, 1893','The Court of Honor: a water axis between facing palaces. The Palace of Fine Arts survives, altered, as a museum of science.','front'),
   banner('banner1','Court of Honor','Jackson Park','side'),banner('banner2','Midway Plaisance','Chicago, 1893','side'),
   poster('poster','Midway Plaisance','World’s Columbian Exposition','court','#5a1a1e'),
   {id:'seats',grid:{make:'seat',mat:m.blue,cols:10,rows:5,dx:.6,dz:1.0,aisle:2},w:7,d:5,at:'middle',near:[0,1.5],solid:0},
   {id:'barker',make:()=>MOD.barker(T,m),w:1.2,d:1.2,at:'front',solid:1.1},
   {id:'ticketbox',make:()=>MOD.ticketBox(T,m,{text:'ADMIT ONE'}),w:1.1,d:1,at:'front',solid:2.2}],
  hotel:[
   {id:'gallery',gallery:{side:'back',depth:5,top:3.4,stair:{center:true,width:2.6}}},
   {id:'balloon',fixed:D=>[{x:-D.iw*.45,y:D.h-.6,z:D.id*.25,ry:0,make:()=>X.balloon(T,m)}]},
   placard('terrace','Lakeview Terrace','over Guild’s Lake','back',{it:{upper:true},y:1.6}),
   {id:'bed',make:()=>MOD.bed(T,m),w:1.5,d:2.1,at:'back',solid:0,upper:true},{id:'washstand',make:()=>MOD.washstand(T,m),w:.9,d:.5,at:'back',solid:0,upper:true},
   {id:'wardrobe',make:()=>MOD.cabinet(T,m,{w:1.2,h:2.1,d:.6,kind:'wardrobe'}),w:1.3,d:.65,at:'back',solid:0,upper:true},
   {id:'armchairU',make:()=>MOD.armchair(T,m,{mat:m.blue}),w:.8,d:.8,at:'back',solid:0,upper:true},
   {id:'frontdesk',make:()=>MOD.frontDesk(T,m),w:3.2,d:1.8,at:'side',solid:1.15,h:2.5},
   model('gate','gate','The Colonnade Entrance, 1905','middle',[4.5,4]),
   chron('chron','gate','Lewis and Clark Exposition, Portland 1905','The Grand Stairway, and Lakeview Terrace lit at night over Guild’s Lake. The lake was filled in.','front'),
   poster('chutes','Shooting the Chutes','Lewis and Clark Exposition','geyser','#1f4a5a'),poster('japan','Fair Japan','On the Trail','bandstand','#5a2a1a'),
   {id:'trolley',make:()=>MOD.trolley(T,m),w:1.2,d:.7,at:'front',solid:1},
   {id:'armchair1',make:()=>MOD.armchair(T,m),w:.8,d:.8,at:'side',solid:.5},{id:'armchair2',make:()=>MOD.armchair(T,m),w:.8,d:.8,at:'side',solid:.5},
   {id:'palm1',make:()=>MOD.palm(T,m),w:.8,d:.8,at:'front',solid:.6},{id:'palm2',make:()=>MOD.palm(T,m),w:.8,d:.8,at:'middle',near:[-2.5,-3],solid:.6}],
  gardens:[
   {id:'geyser',make:()=>MOD.geyser(T,m),w:2.5,d:2.5,at:'middle',solid:.45},
   {id:'lights',festoon:D=>[[-D.iw,3.2,-D.id],[0,3.6,-D.id*.3],[D.iw,3.2,-D.id],[D.iw,3.2,D.id-1],[0,3.6,D.id*.3],[-D.iw,3.2,D.id-1],[-D.iw,3.2,-D.id]]},
   model('geyserModel','geyser','Geyser Basin and Rainier Vista','middle',[-5,-3]),
   chron('chron','geyser','Alaska-Yukon-Pacific Exposition, Seattle 1909','The Geyser Basin on the Rainier Vista axis; the Agriculture Building, illuminated at night. The basin survives as a fountain.','middle',[5,-3]),
   placard('basin','Geyser Basin','Rainier Vista','wall',{y:2.0}),placard('agri','Agriculture Building','illuminated at night','wall',{y:2.0}),
   ...[0,1,2,3].map(i=>({id:'urn'+i,make:()=>MOD.urn(T,m),w:.6,d:.6,at:i%2?'left':'right',solid:1.6})),
   ...[0,1,2].map(i=>({id:'bench'+i,make:()=>MOD.bench(T,m),w:1.7,d:.6,at:i<1?'back':'side',solid:.45})),
   {id:'fairgoer1',make:()=>MOD.figure(T,m,{dress:true,hat:'bonnet',pose:'stand'}),w:.6,d:.6,at:'middle',near:[-3,2],solid:1.8},
   {id:'fairgoer2',make:()=>MOD.figure(T,m,{dress:false,hat:'top',pose:'point'}),w:.6,d:.6,at:'middle',near:[3,2],solid:1.8},
   {id:'fairgoer3',make:()=>MOD.figure(T,m,{dress:true,hat:'none',pose:'wave'}),w:.6,d:.6,at:'middle',near:[0,-3],solid:1.8}],
  girard:[
   {id:'arcade',make:()=>X.arcade(T,m,{n:2,span:1.9,h:3.2}),w:4.1,d:.5,at:'wall',solid:0,inset:.05,lane:false,h:3.3},
   {id:'fountain',make:()=>MOD.tiledFountain(T,m),w:3.2,d:3.2,at:'middle',solid:.55},
   {id:'lights',festoon:D=>[[-D.iw,3.4,0],[-D.iw*.3,3.8,-D.id*.6],[D.iw*.3,3.8,-D.id*.6],[D.iw,3.4,0]]},
   model('quad','quadrangle','The California Quadrangle','middle',[5.5,1.5]),
   chron('chron','quadrangle','Panama-California Exposition, San Diego 1915–16','The California Quadrangle and El Prado. For 1916 it was renamed the Panama-California International Exposition.','middle',[-5.5,1.5]),
   placard('quadP','California Quadrangle','north-east entrance','side'),placard('westgate','West Gate','1916','side'),
   {id:'stall1',make:()=>MOD.stall(T,m,{sign:'CURIOS',color:'#1f4f8c'}),w:2.1,d:1.4,at:'side',solid:.9},
   {id:'stall2',make:()=>MOD.stall(T,m,{sign:'POSTCARDS',color:'#a82a22'}),w:2.1,d:1.4,at:'side',solid:.9},
   {id:'gatedesk',make:()=>MOD.desk(T,m,{w:1.3,book:true,lamp:true}),w:1.4,d:1.5,at:'front',solid:.8},
   {id:'turnstile',make:()=>MOD.turnstile(T,m),w:1.2,d:1.2,at:'front',solid:1},
   ...[0,1,2,3].map(i=>({id:'lantern'+i,make:()=>MOD.lantern(T,m),w:.3,d:.5,at:['left','right'][i%2],y:2.6,solid:0,hang:true}))],
  latheatre:[
   {id:'gallery',gallery:{side:'front',depth:3.2,top:3.4,stair:{width:1.3}}},
   {id:'projector',make:()=>MOD.projector(T,m),w:.8,d:.9,at:'front',solid:0,upper:true,face:'in'},
   placard('booth','Projection Booth','','front',{it:{upper:true},y:1.7,w:1.4}),
   {id:'lagoon',water:true,w:5,d:3,at:'middle',near:[0,-4],solid:0},
   ...[0,1,2,3,4,5,6,7].map(i=>({id:'mirror'+i,make:()=>MOD.mirror(T,m),w:1.3,d:.25,at:i%2?'left':'right',solid:3,h:3.2})),
   model('rotunda','rotunda','The Palace of Fine Arts, 1915','middle',[3,1]),
   chron('chron','rotunda','Panama-Pacific Exposition, San Francisco 1915','The Palace of Fine Arts beside its lagoon: rotunda and colonnades. Substantially reconstructed.','middle',[-3,1]),
   placard('pfa','Palace of Fine Arts','rotunda, colonnades and lagoon','back'),
   {id:'weeper1',make:()=>MOD.figure(T,m,{dress:true,hat:'veil',pose:'weep'}),w:.7,d:.7,at:'back',solid:1.8},
   {id:'weeper2',make:()=>MOD.figure(T,m,{dress:true,hat:'veil',pose:'weep'}),w:.7,d:.7,at:'back',solid:1.8},
   {id:'ropes',rope:6,w:5,d:.4,at:'middle',near:[0,-1.2],solid:0}],
  stjames:[
   {id:'pews',grid:{make:'pew',cols:2,rows:4,dx:3.4,dz:1.15},w:6.2,d:4.5,at:'middle',near:[0,2.5],solid:0,pewWalls:true},
   model('bandstand','bandstand','The Marble Bandstand, 1910','middle',[4,-4]),
   chron('chron','bandstand','Appalachian Exposition, Knoxville 1910','Chilhowee Park and its lake. The marble bandstand remains.','middle',[-4,-4]),
   banner('banner','Appalachian Exposition','Knoxville, 1910','side'),placard('park','Chilhowee Park','the marble bandstand remains','side'),
   {id:'bible',make:()=>MOD.bibleStand(T,m),w:.7,d:.7,at:'back',solid:1.1},
   {id:'bell',make:()=>MOD.bellFrame(T,m,{n:1,r:.5}),w:1.6,d:1.2,at:'wall',solid:2.4},
   {id:'arch',make:()=>MOD.weddingArch(T,m),w:2.1,d:.5,at:'back',solid:0},
   {id:'wardrobe',make:()=>MOD.cabinet(T,m,{w:1.1,h:2,d:.6,kind:'wardrobe',wood:m.redwood}),w:1.2,d:.65,at:'side',solid:2.1}],
  vibiana:[
   {id:'gallery',gallery:{side:'back',depth:3.2,top:3.6,stair:{width:1.3}}},
   {id:'hymn1',make:()=>MOD.hymnBoard(T,m),w:.9,d:.4,at:'back',solid:0,upper:true},{id:'hymn2',make:()=>MOD.hymnBoard(T,m,{nums:['1853','1893','1901','8']}),w:.9,d:.4,at:'back',solid:0,upper:true},
   {id:'candleU1',make:()=>MOD.candleStand(T,m),w:.45,d:.45,at:'back',solid:0,upper:true},{id:'candleU2',make:()=>MOD.candleStand(T,m),w:.45,d:.45,at:'back',solid:0,upper:true},
   banner('motto','Then is not always now','The Exposition Chronicle','back',{it:{upper:true},y:3.2}),
   {id:'stalls',grid:{make:'choir',cols:3,rows:1,dx:1.9,dz:1},w:5.8,d:1,at:'left',solid:2.1,inset:.4},
   {id:'stalls2',grid:{make:'choir',cols:3,rows:1,dx:1.9,dz:1},w:5.8,d:1,at:'right',solid:2.1,inset:.4},
   model('memorial','memorial','Memorial Hall, Fairmount Park','middle',[3.5,2.5]),
   chron('chron','memorial','Centennial International Exhibition, Philadelphia 1876','Memorial Hall: a dome, arched openings and a parapet. It still stands in West Fairmount Park.','middle',[-3.5,2.5]),
   {id:'cornerstone',make:()=>MOD.cornerstone(T,m),w:1,d:.7,at:'middle',near:[0,5],solid:.6},
   {id:'engine',make:()=>MOD.engine(T,m),w:2.5,d:1.3,at:'middle',near:[0,1],solid:1.5},
   ...[0,1,2,3].map(i=>({id:'candle'+i,make:()=>MOD.candleStand(T,m),w:.45,d:.45,at:'middle',near:[i%2?2.2:-2.2,-1+i*1.6],solid:0}))],
  methodist:[
   {id:'gallery',gallery:{side:'U',depth:2.4,top:3.0,stair:{width:1.2}}},
   trusses(5),
   {id:'bells',make:()=>MOD.bellFrame(T,m,{n:3}),w:2.6,d:1.2,at:'back',solid:0,upper:true},
   placard('galleries','North Aisle and Galleries','Main Building','side',{it:{upper:true},y:1.6}),
   {id:'fountain',make:()=>X.icicleFountain(T,m),w:3,d:3,at:'middle',near:[0,1],solid:.5},
   model('main','mainbuilding','The Main Building, 1884','middle',[-3.5,5.5]),
   chron('chron','mainbuilding','World’s Industrial and Cotton Centennial, New Orleans 1884–85','The Main Building’s north aisle and galleries under an exposed roof; the icicle fountain. The grounds are now Audubon Park.','middle',[3.5,5.5]),
   placard('oaks','Live Oak Avenue','','side'),placard('hort','Horticultural Hall','','side'),
   ...[0,1,2,3].map(i=>({id:'palm'+i,make:()=>MOD.palm(T,m,{tub:true}),w:.8,d:.8,at:i<2?'left':'right',solid:.6})),
   ...[0,1,2].map(i=>({id:'bale'+i,make:()=>MOD.bale(T,m),w:.8,d:1.3,at:'middle',near:[i-1,-4.5],solid:1}))],
  immanuel:[
   {id:'lights',festoon:D=>[[-D.iw,5,-D.id],[D.iw,5,-D.id*.4],[-D.iw,5,D.id*.2],[D.iw,5,D.id*.8]],sag:.6},
   {id:'switchboard',make:()=>MOD.switchboard(T,m),w:3.3,d:.8,at:'back',solid:2.3},
   {id:'dynamo',make:()=>MOD.dynamo(T,m),w:2.3,d:1.3,at:'middle',solid:1.3},
   {id:'lens',make:()=>MOD.lens(T,m),w:1.2,d:1.2,at:'middle',near:[0,4],solid:2.8},
   model('nystate','nystate','The New York State Building','middle',[-4,-4]),
   chron('chron','nystate','Pan-American Exposition, Buffalo 1901','The New York State Building, seen across the water. Now the Buffalo History Museum.','middle',[4,-4]),
   banner('banner','Pan-American Exposition','Buffalo, 1901','side'),placard('nys','New York State Building','now the Buffalo History Museum','side'),
   {id:'reel1',make:()=>MOD.reel(T,m),w:1,d:.6,at:'side',solid:.9},{id:'chest',make:()=>MOD.toolChest(T,m),w:1,d:.5,at:'wall',solid:.65}],
  baptist:[
   {id:'teahouse',make:()=>X.teahouse(T,m),w:2.7,d:2.6,at:'wall',solid:.5,h:3.2},
   {id:'aquarium',make:()=>X.aquarium(T,m),w:3.8,d:.8,at:'side',solid:2,h:4.3},
   {id:'lights',festoon:D=>[[-D.iw,4.2,-D.id],[D.iw,4.2,-D.id],[D.iw,4.2,D.id-1],[-D.iw,4.2,D.id-1],[-D.iw,4.2,-D.id]],sag:.5},
   {id:'lagoon',ring:10,w:6,d:6,at:'middle',solid:0},
   model('court','grandcourt','The Grand Court, Illuminated','middle',[-5,4]),
   chron('chron','grandcourt','Trans-Mississippi Exposition, Omaha 1898','The Grand Court illuminated at night; fire on the Midway; the Japanese Tea Garden. The lagoon has vanished.','middle',[5,4]),
   placard('fire','Fire on the Midway','','wall'),placard('tea','Japanese Tea Garden','','wall'),
   ...[0,1].map(i=>({id:'burnt'+i,make:()=>MOD.stall(T,m,{sign:['MIDWAY BAZAAR','MIDWAY'][i],burnt:true}),w:2.1,d:1.4,at:'wall',solid:.9}))],
  christian:[
   {id:'pews',grid:{make:'pew',cols:2,rows:4,dx:3.4,dz:1.15,wood:m.oak},w:6.2,d:4.5,at:'middle',near:[0,2],solid:0,pewWalls:true},
   model('parthenon','parthenon','The Parthenon, Centennial Park','middle',[4,-4.5]),
   chron('chron','parthenon','Tennessee Centennial Exposition, Nashville 1897','The Parthenon in Centennial Park: the temporary fair building, rebuilt in permanent form.','middle',[-4,-4.5]),
   placard('park','Centennial Park','','side'),banner('banner','Tennessee Centennial','Nashville, 1897','side'),
   {id:'bench',make:()=>MOD.glazierBench(T,m),w:2.1,d:1,at:'side',solid:.9},
   {id:'drum',make:()=>MOD.castDrum(T,m),w:.9,d:.9,at:'wall',solid:.7},{id:'frieze',make:()=>MOD.castFrieze(T,m),w:1.4,d:.4,at:'wall',solid:1},
   {id:'head',make:()=>MOD.castHead(T,m),w:.45,d:.45,at:'wall',solid:1.4},
   {id:'moonpool',pool:true,w:2.4,d:2.4,at:'middle',near:[0,-1.5],solid:0}],
  firstcong:[
   {id:'gallery',gallery:{side:'back',depth:3.8,top:3.6,stair:{width:1.3}}},
   {id:'pipesL',pipes:{n:54},w:5.6,d:1.1,at:'back',solid:0,upper:true,inset:.1},{id:'pipesR',pipes:{n:54},w:5.6,d:1.1,at:'back',solid:0,upper:true,inset:.1},
   {id:'console',make:()=>MOD.organConsole(T,m),w:2.8,d:1.6,at:'back',solid:0,upper:true,inset:1.4,lane:false},
   {id:'stand',make:()=>MOD.musicStand(T,m,{score:tex(T,256,180,(g,w,h)=>{g.fillStyle='#ece2c8';g.fillRect(0,0,w,h);g.strokeStyle='#2a1e12';g.fillStyle='#2a1e12';g.font='bold 13px Georgia';g.textAlign='center';g.fillText('Cascade Hymn · Festival Hall, 1904',w/2,18);
     for(let s=0;s<4;s++){for(let l=0;l<5;l++){g.beginPath();g.moveTo(10,34+s*38+l*5);g.lineTo(w-10,34+s*38+l*5);g.stroke();}for(let n=0;n<14;n++){g.beginPath();g.ellipse(24+n*16,34+s*38+((n*s*3+n)%8)*2.5,3.5,2.6,-.4,0,7);g.fill();}}})}),w:.6,d:.6,at:'middle',near:[2.5,1],solid:0},
   {id:'cascade',cascade:true,w:3,d:4,at:'side',solid:0},
   {id:'monument',make:()=>X.monument(T,m),w:1.5,d:1.5,at:'middle',near:[-3,3],solid:4.5,h:5},
   {id:'tower',make:()=>X.lattice(T,m,{h:5.2}),w:.9,d:.9,at:'wall',solid:5.2,h:5.8},
   model('festival','festival','Festival Hall and the Cascades','middle',[3,4]),
   chron('chron','festival','Louisiana Purchase Exposition, St. Louis 1904','Festival Hall over its Cascades and the Grand Basin; the view from DeForest Tower. The Art Museum survives.','middle',[0,6]),
   placard('fh','Festival Hall and Cascades','','side'),placard('basin','Grand Basin','','side')],
 };return R;};

 // grain and plaster maps are laid in world space (box projection) on still parts before they merge, so the grain runs
 // at one scale across a 16 m gallery and a 40 cm drawer alike; decals and canvas labels keep their own UVs.
 function worldUV(T,root){root.updateMatrixWorld(true);const p=new T.Vector3(),n=new T.Vector3(),nm=new T.Matrix3();
  root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;const s=o.material?.map?.userData?.world;if(!s||!o.geometry.attributes.normal)return;
   const g=o.geometry.clone(),P=g.attributes.position,N=g.attributes.normal;let uv=g.attributes.uv;if(!uv){uv=new T.BufferAttribute(new Float32Array(P.count*2),2);g.setAttribute('uv',uv);}nm.getNormalMatrix(o.matrixWorld);
   for(let i=0;i<P.count;i++){p.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);n.fromBufferAttribute(N,i).applyMatrix3(nm);const ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);
    if(ax>=ay&&ax>=az)uv.setXY(i,p.z*s,p.y*s);else if(ay>=az)uv.setXY(i,p.x*s,p.z*s);else uv.setXY(i,p.x*s,p.y*s);}
   uv.needsUpdate=true;o.geometry=g;});}

 (async function(){
  try{
   const S=await wait(()=>window.breakThyRuleShowroom?.garden?.()?.district&&window.breakThyRuleShowroom);
   await wait(()=>window.edenLookModels?.gallery&&window.THREE);
   await wait(()=>window.edenLookLore?.state?.()?.ready||window.edenLookLore?.state?.()?.errors?.length||/[?&]lore=off\b/.test(location.search),700);
   const T=window.THREE,district=S.garden().district,root=district.root,m=mats(T),LM=window.edenLookModels,X=LM,Y=new T.Vector3(0,1,0);
   const layout=district.layout||await fetch('/night-layout.json').then(r=>r.json());
   const walls=()=>district.walls;
   const spots=window.edenLookLore?.state?.()?.placed||{};
   const ground=(x,z)=>{const f=window.GardenCharacterMotion?.ground?.(x,z,1.2);return Number.isFinite(f)?f:0;};
   // a room's walls join the district together when it is done, so the bots plan their ways anew once, not per chair
   const pending=[];let near=null;// the walls about the room being furnished: the search for spots asks thousands of times
   // free of district walls taller than minTop (upstairs only the room's own walls and pillars count)
   const free=(x,z,mg,minTop=.3)=>{for(const list of [near||walls(),pending])for(const w of list)if((w[4]??9)>minTop&&Math.abs(x-w[0])<w[2]/2+mg&&Math.abs(z-w[1])<w[3]/2+mg)return false;return true;};
   const ticks=[],rooms=[];
   // one warm light follows the player between rooms (it was two: every light costs every lit shader)
   // the warm light is a lamp worked into the look's own materials (edenLookModels.lamps, slot 0), not a PointLight
   const lamp=LM.lamps,light={position:new T.Vector3(),intensity:0};
   const lamps=new Set([m.lamp]);
   // realism: an interior reflection map (warm walls, dark floor, lamp glints) for metals, glass, marble and varnish only,
   // so brass reads as brass at night instead of black; the street keeps the district's own environment
   st.step='env';{const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
    gr.addColorStop(0,'#1a120c');gr.addColorStop(.35,'#6a4a2c');gr.addColorStop(.5,'#8a6440');gr.addColorStop(.62,'#3a2818');gr.addColorStop(1,'#0c0806');g.fillStyle=gr;g.fillRect(0,0,512,256);
    for(let i=0;i<9;i++){const x=(i+.5)*512/9,y=40+(i%3)*14,rg=g.createRadialGradient(x,y,1,x,y,26);rg.addColorStop(0,'#fff2d0');rg.addColorStop(.25,'rgba(255,200,130,.7)');rg.addColorStop(1,'rgba(255,180,100,0)');g.fillStyle=rg;g.fillRect(x-30,y-30,60,60);}
    for(let i=0;i<4;i++){g.fillStyle='rgba(150,170,200,.35)';g.fillRect(40+i*128,96,30,44);}
    const t=new T.CanvasTexture(c);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace;
    const rd=S.renderer?.();if(rd){const pm=new T.PMREMGenerator(rd);const env=pm.fromEquirectangular(t).texture;pm.dispose();t.dispose();st.env=true;
     const shine=mt=>{if(!mt||mt.envMap)return;const metal=mt.metalness>.5,glass=mt.transparent&&mt.opacity<.7;if(!metal&&!glass&&!mt.userData?.varnish&&!/gold|brass|bronze|crystal|mirror|tin|marble|glass/i.test(mt.name||''))return;
      mt.envMap=env;mt.envMapIntensity=metal?1.1:glass?.9:.35;mt.needsUpdate=true;};
     for(const mt of Object.values(m))shine(mt);window.edenLookRooms.shine=shine;
     // the temple's interior metals too, once it has built
     const temple=()=>{let n=0;district.root.traverse(o=>{if(o.isMesh&&/^shrine (gold|dome|iron|cream)|model (gold|bronze|crystal|brass|iron|marble)/.test(o.material?.name||'')){shine(o.material);n++;}});return n;};
     wait(()=>window.edenLookShrine?.state?.()?.ready,1000).then(()=>{st.templeShine=temple();});}}
   // an alphaMap reads brightness, not transparency: without the black under it every shadow was a hard disc
  const blobTex=tex(T,128,128,(g,w)=>{g.fillStyle='#000';g.fillRect(0,0,w,w);const rg=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);rg.addColorStop(0,'rgba(255,255,255,1)');rg.addColorStop(.55,'rgba(255,255,255,.6)');rg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg;g.fillRect(0,0,w,w);});
   blobTex.colorSpace=T.NoColorSpace;const blobMat=new T.MeshBasicMaterial({color:0x000000,alphaMap:blobTex,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,name:'room contact shadow'});
   const blobGeo=new T.PlaneGeometry(1,1).rotateX(-PI/2);
   const R=ROOMS(T,m);st.step='build';st.galleries={};st.surfaces=0;
   // one room per idle slice, so the build never lands as one long stall in the middle of a match
   const idle=()=>new Promise(r=>(window.requestIdleCallback||setTimeout)(r,{timeout:400}));
   let since=0;const pace=async what=>{if(!phone)return;const ran=performance.now()-since;if(ran>8)(st.slow??=[]).push([what,Math.round(ran)]);if(ran<5)return;await idle();since=performance.now();};
   async function furnish(L){const items=R[L.id];if(!items)return;await idle();since=performance.now();
    near=walls().filter(w=>Math.abs(w[0]-L.x)<(L.w+w[2])/2+4&&Math.abs(w[1]-L.z)<(L.d+w[3])/2+4);
    const hw=L.w/2,hd=L.d/2,rects=[],hrects=[],urects=[],lows=[],ups=[],G=new T.Group();G.name='Look room: '+L.id;G.position.set(L.x,0,L.z);G.visible=false;root.add(G);
    const still=new T.Group(),mov=new T.Group();G.add(still,mov);const placed=[];st.placed[L.id]=placed;
    const sp=Object.values(spots[L.id]||{}).filter(a=>Array.isArray(a)).map(a=>[a[0]-L.x,a[2]-L.z]);
    const wall=(x,z,ex,ez,top)=>{const e=[L.x+x,L.z+z,ex,ez,top];e.room=L.id;e.extra=true;pending.push(e);st.walls++;};
    const surface=(x0,x1,z0,z1,top,bottom)=>{district.surfaces.push({minX:L.x+x0,maxX:L.x+x1,minZ:L.z+z0,maxZ:L.z+z1,top,bottom,id:'room-'+L.id});st.surfaces++;};
    const over=(a,b,mg=0)=>Math.abs(a[0]-b[0])<(a[2]+b[2])/2+mg&&Math.abs(a[1]-b[1])<(a[3]+b[3])/2+mg;
    // the room's inner size: scan in from the outer edge until clear of the landmark's own walls
    let iw=hw,id=hd;{const a=[],b=[];for(const f of [-.3,.3]){for(let u=hw;u>0;u-=.05)if(free(L.x+u,L.z+hd*f,0)&&free(L.x-u,L.z+hd*f,0)){a.push(u);break;}
      const xs=hw*.5*(f<0?-1:1);for(let u=hd;u>0;u-=.05)if(free(L.x+xs,L.z+u,0)&&free(L.x+xs,L.z-u,0)){b.push(u);break;}}
     if(a.length)iw=Math.max(hw-2,Math.min(...a)-.05);if(b.length)id=Math.max(hd-2,Math.min(...b)-.05);}
    const D={iw,id,h:L.h,top:0};
    // ---- second storey: a gallery on oak joists and turned columns, with a straight stair whose treads are walkable
    const g0=items.find(i=>i.gallery);
    if(g0){const gd=g0.gallery,top=gd.top,dp=gd.depth,sw=gd.stair?.width||1.3,U=gd.side==='U',sg=gd.side==='front'?1:-1,dir=-sg;D.top=top;
     const N=Math.ceil(top/.283),rise=top/N,tread=.36,run=N*tread,edge=sg*(id-dp);
     // the stair takes the first line clear of the lore lecterns and pillars (centre first for a grand stair, else a side wall)
     const zF0=edge+dir*run,zMid=edge+dir*run/2,side0=U?-iw+dp+sw/2+.12:-iw+sw/2+.06;
     const okX=x=>{for(const [lx,lz] of sp)if(Math.abs(lx-x)<sw/2+.9&&(lz-Math.min(edge,zF0+dir*1.4))*(lz-Math.max(edge,zF0+dir*1.4))<=0)return false;
      for(let u=-sw/2;u<=sw/2;u+=.3)for(let v=0;v<=run+1.2;v+=.3)if(!free(L.x+x+u,L.z+edge+dir*v,.05))return false;return true;};
     const sx=(gd.stair?.center?[0,2.4,-2.4,4.2,-4.2,side0,-side0]:[side0,-side0,side0+1,-side0-1]).find(okX)??side0,gap=[sx-sw/2-.06,sx+sw/2+.06];
     const slab=(cx,cz,w,d,ry,open)=>{const o=X.gallery(T,m,{w,d,top,open});o.group.position.set(cx,0,cz);o.group.rotation.y=ry;still.add(o.group);
      for(const [x,z] of o.cols){const v=new T.Vector3(x,0,z).applyAxisAngle(Y,ry);wall(cx+v.x,cz+v.z,.32,.32,top-.26);}
      const turn=Math.abs(Math.sin(ry))>.5,r=[cx,cz,turn?d:w,turn?w:d];lows.push(r);ups.push(r);surface(cx-r[2]/2,cx+r[2]/2,cz-r[3]/2,cz+r[3]/2,top,top-.24);};
     // rail segments along the open edge, in the slab's own x (a front gallery is turned round, so its x runs the other way)
     const segs=(a,b,flip)=>{const g=flip?[-gap[1],-gap[0]]:gap,out=[];if(g[0]-a>.3)out.push(['front',a,g[0]]);if(b-g[1]>.3)out.push(['front',g[1],b]);return out;};
     if(gd.side==='back')slab(0,-id+dp/2,2*iw,dp,0,segs(-iw,iw,false));
     else if(gd.side==='front')slab(0,id-dp/2,2*iw,dp,PI,segs(-iw,iw,true));
     else{slab(0,-id+dp/2,2*iw,dp,0,segs(-iw+dp,iw-dp,false));const len=2*id-dp,cz=dp/2;
      slab(-iw+dp/2,cz,dp,len,0,['right']);slab(iw-dp/2,cz,dp,len,0,['left']);}
     // the stair: masonry steps with oak treads and an iron handrail on its open side, rising toward the gallery edge
     await pace(L.id+' gallery');const k=kit(T,'gallery stair');
     for(let i=1;i<=N;i++){const y=i*rise,z=edge+dir*(run-(i-.5)*tread);k.B(m.plaster,sx,y/2,z,sw,y,tread);k.B(m.oak,sx,y-.025,z+dir*.02,sw+.04,.05,tread+.04);surface(sx-sw/2,sx+sw/2,z-tread/2,z+tread/2,y,y-.12);}
     const zFoot=edge+dir*run,zTop=edge,len=Math.hypot(run,top),ang=Math.atan2(top,run)*dir;
     for(const s of (gd.stair?.center?[-1,1]:[sx<=0?1:-1])){const x=sx+s*(sw/2-.04),r=k.sub(x,top/2+.9,(zFoot+zTop)/2);r.rotation.x=ang;k.B(m.iron,0,0,0,.05,.05,len+.1,0,0,0,r);k.B(m.iron,0,-.45,0,.02,.02,len,0,0,0,r);
      for(let i=1;i<=N;i+=2){const y=i*rise,z=edge+dir*(run-(i-.5)*tread);k.C(m.iron,x,y+.45,z,.012,.012,.9,4);}
      k.C(m.darkwood,x,.55,zFoot-dir*.1,.07,.08,1.1,10);k.S(m.brass,x,1.14,zFoot-dir*.1,.07);}
     still.add(k.g);await pace(L.id+' stair');
     // under the high steps a low wall turns walkers on the floor away; on the treads it is below a step and does not block
     const z3=edge+dir*(run-2*tread);wall(sx,(z3+zTop)/2,sw,Math.abs(z3-zTop),.7);
     const sr=[sx,(zFoot+zTop)/2,sw+.3,run+.3],foot=[sx,zFoot+dir*.6,sw,1.2];sr.keep=foot.keep=true;rects.push(sr,foot);hrects.push(sr);
     const head=[sx,edge-dir*.7,sw+.4,1.4];head.keep=true;urects.push(head);// keep the stairhead clear upstairs
     st.galleries[L.id]={top,depth:dp,side:gd.side,steps:N,stair:[+(L.x+sx).toFixed(2),+(L.z+zFoot).toFixed(2),+(L.z+zTop).toFixed(2)]};placed.push('gallery');}
    // is a rectangle (local centre cx,cz, extents ex,ez) free? Floor items keep tall things out from under the gallery;
    // upper items must sit wholly on a gallery; hung items only clash with other hung items.
    const clear=(cx,cz,ex,ez,it)=>{const r=[cx,cz,ex,ez];if(Math.abs(cx)+ex/2>hw-.3||Math.abs(cz)+ez/2>hd-.3)return false;
     const nxs=Math.max(1,Math.ceil(ex/.3)),nzs=Math.max(1,Math.ceil(ez/.3));
     if(it.upper){if(!ups.some(u=>Math.abs(cx-u[0])+ex/2<=u[2]/2-.12&&Math.abs(cz-u[1])+ez/2<=u[3]/2-.12))return false;for(const q of urects)if(over(r,q,.25))return false;
      for(let i=0;i<=nxs;i++)for(let j=0;j<=nzs;j++)if(!free(L.x+cx-ex/2+ex*i/nxs,L.z+cz-ez/2+ez*j/nzs,.06,D.top+.45))return false;return true;}
     for(const q of (it.hang?hrects:rects))if(over(r,q,.3))return false;
     const tall=it.hang?it.y+.2:(it.h??Math.max(it.solid||0,1.6));if(D.top&&tall>D.top-.35)for(const q of lows)if(over(r,q,.15))return false;
     for(const [sx,sz] of sp){const dx=Math.max(0,Math.abs(sx-cx)-ex/2),dz=Math.max(0,Math.abs(sz-cz)-ez/2);if(Math.hypot(dx,dz)<1.0)return false;}
     if(it.lane!==false){const nx=Math.max(0,Math.abs(cx)-ex/2),inLane=nx<1.7;if(inLane&&(cz+ez/2>hd-3.2||cz-ez/2<-hd+3.2))return false;}
     for(let i=0;i<=nxs;i++)for(let j=0;j<=nzs;j++){const x=L.x+cx-ex/2+ex*i/nxs,z=L.z+cz-ez/2+ez*j/nzs;if(!free(x,z,.08)||ground(x,z)>.3)return false;}return true;};
    // candidate spots for a placement kind, best first: [x,z,ry]
    function* cands(it){const step=.4,out=n=>{const a=[0];for(let k=1;k<=n;k++)a.push(k*step,-k*step);return a;};const i0=it.inset??.35,i1=it.upper?6.5:3.2;
     const wallC=function*(side){for(let inset=i0;inset<i1;inset+=.3){
       if(side==='back')for(const u of out(Math.ceil(hw/step)))yield [u,-hd+inset+it.d/2,0];
       if(side==='front')for(const u of out(Math.ceil(hw/step)))yield [u,hd-inset-it.d/2,PI];
       if(side==='left')for(const u of out(Math.ceil(hd/step)))yield [-hw+inset+it.d/2,u,PI/2];
       if(side==='right')for(const u of out(Math.ceil(hd/step)))yield [hw-inset-it.d/2,u,-PI/2];}};
     const kinds={back:['back'],front:['front'],left:['left'],right:['right'],side:['left','right'],wall:['back','left','right']}[it.at];
     if(kinds){// alternate between the listed walls so 'side' items spread to both sides
      const gens=kinds.map(k=>wallC(k));let live=gens.length;while(live){live=0;for(const g of gens){const n=g.next();if(!n.done){live++;yield n.value;}}}return;}
     const [nx,nz]=it.near||[0,0],pts=[];for(let x=-hw;x<=hw;x+=.4)for(let z=-hd;z<=hd;z+=.4)pts.push([x,z,Math.hypot(x-nx,z-nz)]);pts.sort((a,b)=>a[2]-b[2]);
     for(const [x,z] of pts)yield [x,z,it.face==='in'?PI:0];}
    async function spot(it){let tried=0;for(const [x,z,ry] of cands(it)){if(phone&&!(++tried%20))await pace(L.id+' spot '+it.id);const turn=Math.abs(Math.sin(ry))>.5,ex=turn?it.d:it.w,ez=turn?it.w:it.d;if(clear(x,z,ex,ez,it))return {x,z,ry,ex,ez};}return null;}
    for(const it of items){if(it.gallery)continue;await pace(L.id+' before '+it.id);
     if(it.fixed){for(const f of it.fixed(D)){const o=f.make(),g=o.group||o;g.position.set(f.x,f.y,f.z);g.rotation.y=f.ry||0;if(o.tick){mov.add(g);live(g);ticks.push({L,f:o.tick});}else still.add(g);}placed.push(it.id);continue;}
     if(it.festoon){const g=X.festoon(T,m,{pts:it.festoon(D),sag:it.sag??.4,per:it.per??10});mov.add(g);placed.push(it.id);continue;}
     const p=await spot(it);if(!p){st.skipped.push(L.id+':'+it.id);continue;}(it.upper?urects:it.hang?hrects:rects).push([p.x,p.z,p.ex,p.ez]);placed.push(it.id);
     const y0=it.upper?D.top:0,hold=new T.Group();hold.position.set(p.x,y0+(it.y||0),p.z);hold.rotation.y=p.ry;
     if(it.make){const o=it.make(),g=o.group||o;hold.add(g);if(o.tick){mov.add(hold);live(hold);ticks.push({L,f:o.tick});}else still.add(hold);
      if(o.core)lamps.add(o.core.material);
      if(it.hang){// flat to the wall it hangs on
       const back=new T.Vector3(0,0,-1).applyAxisAngle(Y,p.ry);hold.position.addScaledVector(back,it.d/2-.05);}
      if(it.solid&&!it.upper)wall(p.x,p.z,p.ex*.9,p.ez*.9,it.solid);}
     else if(it.grid){const gd=it.grid,parts=gd.make==='seat'?LM.seat(T,{velvet:gd.mat||m.velvet}):gd.make==='pew'?MOD.pew(T,m,{wood:gd.wood}):MOD.choirStall(T,m);const xs=[];
      if(gd.make==='seat'){for(let c=0;c<gd.cols;c++){const half=gd.cols/2,o=c<half?-(gd.aisle/2+(half-1-c)*gd.dx+gd.dx/2):(gd.aisle/2+(c-half)*gd.dx+gd.dx/2);xs.push(o);}}
      else for(let c=0;c<gd.cols;c++)xs.push((c-(gd.cols-1)/2)*gd.dx);
      const n=xs.length*gd.rows,o3=new T.Object3D();
      for(const {geo,mat} of parts){const im=new T.InstancedMesh(geo,mat,n);let k=0;for(let r=0;r<gd.rows;r++)for(const x of xs){o3.position.set(x,0,-it.d/2+.5+r*gd.dz);o3.rotation.y=gd.make==='choir'?PI:0;o3.updateMatrix();im.setMatrixAt(k++,o3.matrix);}im.receiveShadow=true;hold.add(im);}
      mov.add(hold);
      if(it.pewWalls)for(let r=0;r<gd.rows;r++)for(const x of xs){const lp=new T.Vector3(x,0,-it.d/2+.5+r*gd.dz).applyAxisAngle(Y,p.ry);wall(p.x+lp.x,p.z+lp.z,Math.abs(Math.cos(p.ry))>.5?2.7:.5,Math.abs(Math.cos(p.ry))>.5?.5:2.7,.85);}
      if(gd.make==='choir')wall(p.x,p.z,p.ex*.95,p.ez*.95,2.1);}
     else if(it.pipes){// a flat of organ pipes in three ranks, tallest in the middle, on a carved case; scaled to clear the ceiling
      const n=it.pipes.n,geo=pipeGeo(T),im=new T.InstancedMesh(geo,m.tin,n),o3=new T.Object3D();let k=0;const fit=Math.min(1,(L.h-y0-1.1-.6)/7.2);const ranks=[[.45,.09,7.2*fit],[.15,.065,5.2*fit],[-.15,.045,3.4*fit]];const per=Math.floor(n/3);
      for(const [z,r,hmax] of ranks)for(let i=0;i<per;i++){const u=(i+.5)/per-.5,h=hmax*(.55+.45*Math.cos(u*PI)),x=u*(it.w-.4);o3.position.set(x,1.1,z);o3.scale.set(r,h,r);o3.updateMatrix();im.setMatrixAt(k++,o3.matrix);}
      im.count=k;hold.add(im);const cs=kit(T,'organ case');cs.B(m.darkwood,0,.55,0,it.w,1.1,it.d);cs.B(m.gold,0,1.1,it.d/2,it.w,.05,.04);for(let i=0;i<6;i++)cs.B(m.wood,-it.w/2+(i+.5)*it.w/6,.55,it.d/2+.01,it.w/6-.12,.8,.01);hold.add(cs.g);
      mov.add(hold);if(it.solid&&!it.upper)wall(p.x,p.z,p.ex,p.ez,it.solid);}
     else if(it.rope){// velvet rope on brass posts across the hall
      const k=kit(T,'rope line'),n=it.rope;for(let i=0;i<n;i++){const x=-it.w/2+i*it.w/(n-1);k.g.add(MOD.stanchion(T,m).translateX(x));
       if(i){const x0=x-it.w/(n-1),c=new T.QuadraticBezierCurve3(new T.Vector3(x0,.92,0),new T.Vector3((x0+x)/2,.68,0),new T.Vector3(x,.92,0));k.at(new T.Mesh(new T.TubeGeometry(c,10,.022,6),m.velvet));}}hold.add(k.g);still.add(hold);}
     else if(it.ring){const n=it.ring;for(let i=0;i<n;i++){const a=i*PI*2/n,b=MOD.bollard(T,m);b.position.set(Math.cos(a)*it.w/2*.9,0,Math.sin(a)*it.d/2*.7);hold.add(b);}
      const pool=new T.Mesh(new T.CircleGeometry(1,40),m.water);pool.scale.set(it.w/2*.8,it.d/2*.6,1);pool.rotation.x=-PI/2;pool.position.y=.02;hold.add(pool);still.add(hold);}
     else if(it.water){// a lagoon: a low tiled kerb round still water (the Palace of Fine Arts' lagoon, in little)
      const k=kit(T,'lagoon'),w=it.w,d=it.d;for(const [x,z,a,b] of [[0,-d/2,w+.3,.3],[0,d/2,w+.3,.3],[-w/2,0,.3,d],[w/2,0,.3,d]]){k.B(m.kerb,x,.16,z,a,.32,b);k.B(m.marble,x,.335,z,a+.04,.03,b+.04);}
      k.B(m.slate,0,.02,0,w-.3,.04,d-.3);k.P(m.water,0,.22,0,w-.3,d-.3,-PI/2);hold.add(k.g);still.add(hold);wall(p.x,p.z,p.ex,p.ez,.34);}
     else if(it.pool){const t=tex(T,256,256,(g,w)=>{const gr=g.createRadialGradient(w/2,w/2,10,w/2,w/2,w/2);gr.addColorStop(0,'rgba(230,236,255,.75)');gr.addColorStop(.6,'rgba(200,214,255,.3)');gr.addColorStop(1,'rgba(200,214,255,0)');g.fillStyle=gr;g.beginPath();g.arc(w/2,w/2,w/2,0,7);g.fill();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(w/2+40,w/2-20,w*.4,0,7);g.fill();});
      const pm=new T.Mesh(new T.PlaneGeometry(it.w,it.d),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending,alphaTest:1e-4}));pm.rotation.x=-PI/2;pm.position.y=.03;hold.add(pm);mov.add(hold);}
     else if(it.cascade){// water steps: four stone weirs falling into a basin, the water sheets ripple
      const k=kit(T,'cascade');const sheets=[];for(let i=0;i<4;i++){const y=.9-i*.22,z=-it.d/2+.5+i*.8;k.B(m.stone,0,y/2,z,it.w,y,.8);const sh=k.P(m.water,0,y+.01,z,it.w-.2,.78,-PI/2);sheets.push(sh);k.B(m.stone,0,y-.08,z+.42,it.w,.16,.05);}
      k.B(m.stone,0,.15,it.d/2-.4,it.w+.2,.3,.8);k.P(m.water,0,.25,it.d/2-.4,it.w-.1,.7,-PI/2);hold.add(k.g);mov.add(hold);live(hold);
      ticks.push({L,f:t=>{sheets.forEach((s,i)=>{s.position.y=.9-i*.22+.01+Math.sin(t*3+i)*.006;});}});wall(p.x,p.z,p.ex,p.ez,.9);}
    }
    // contact shadows: a soft dark pool under everything that stands on a floor or gallery (one instanced draw per room)
    {const fp=[...rects.filter(r=>!r.keep).map(r=>[r[0],.012,r[1],r[2],r[3]]),...urects.filter(r=>!r.keep).map(r=>[r[0],D.top+.012,r[1],r[2],r[3]])];
     if(fp.length){const im=new T.InstancedMesh(blobGeo,blobMat,fp.length),o3=new T.Object3D();fp.forEach(([x,y,z,a,b],i)=>{o3.position.set(x,y,z);o3.scale.set(a*1.3+.25,1,b*1.3+.25);o3.updateMatrix();im.setMatrixAt(i,o3.matrix);});im.renderOrder=-1;im.name='Look room contact shadows';mov.add(im);}}
    // performance: the interiors cast no shadows (the district's shadow lamps redraw every caster in up to 25 passes a
    // frame); they still receive them. Then world-space grain, then one merge per material.
    await pace(L.id+' last item');if(phone){const all=[];still.updateMatrixWorld(true);still.traverse(o=>{if(o.isMesh)all.push(o);});for(const o of all){worldUV(T,o);await pace(L.id+' grain');}}else worldUV(T,still);
    still.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});mov.traverse(o=>{if(o.isMesh)o.castShadow=false;});
    // a phone joins one material at a time, with a pause between
    if(phone&&window.mergeStatic){const kinds=new Set();still.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material))kinds.add(o.material);});for(const k of kinds){await pace(L.id+' join');window.mergeStatic(T,still,{filter:o=>o.material===k});}}
    else window.mergeStatic?.(T,still);
    LM.lamps?.patch(T,G);
    if(phone)try{await S.renderer?.()?.compileAsync?.(G,window.edenCamera,window.edenScene);}catch{}
    district.walls.push(...pending.splice(0));
    rooms.push({id:L.id,L,G,cx:L.x,cz:L.z,r:Math.max(hw,hd)+10,y:D.top?D.top-.6:Math.min(L.h*.6,3.6)});
   }
   if(!phone)for(const L of layout.landmarks)await furnish(L);
   // per frame: moving parts tick near the player; the warm light takes the nearest room; rooms draw only near
   const clock=new T.Clock();
   // dust in the lamplight: 360 motes in a box round the warm light, drifting and turning (one draw)
   const DN=phone?120:360,dp=new Float32Array(DN*3),seedD=[];for(let i=0;i<DN;i++){seedD.push([Math.random()*2-1,Math.random(),Math.random()*2-1,Math.random()*6.3]);}
   const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(dp,3));
   const dustTex=tex(T,32,32,(g,w)=>{const rg=g.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);rg.addColorStop(0,'rgba(255,240,210,1)');rg.addColorStop(1,'rgba(255,240,210,0)');g.fillStyle=rg;g.fillRect(0,0,w,w);});
   const dust=new T.Points(dg,new T.PointsMaterial({map:dustTex,color:0xffd9a0,size:.035,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending,name:'room dust'}));dust.name='Look room dust';dust.frustumCulled=false;dust.visible=false;root.add(dust);
   // what a room far behind holds on the graphics chip is let go; it goes up again by itself when the room is next drawn
   const shared=new Set(Object.values(m)),forget=r=>{r.held=false;st.released=(st.released||0)+1;r.G.traverse(o=>{if(!o.isMesh)return;o.geometry.dispose();if(!shared.has(o.material))o.material.map?.dispose();});};
   (function tick(){requestAnimationFrame(tick);try{const t=clock.getElapsedTime(),p=S._player?.()?.targetPosition;if(!p)return;
    let best=null,bd=1e9;for(const r of rooms){const d=Math.hypot(p.x-r.cx,p.z-r.cz);r.G.visible=d<r.r&&!r.wrecked;if(phone){if(r.G.visible)r.held=true;else if(r.held&&d>FORGET)forget(r);}if(d<bd){bd=d;best=r;}}
    if(best&&bd<22){light.position.set(best.cx,best.y,best.cz);light.intensity=10*(1-Math.max(0,bd-10)/12);}else light.intensity=0;lamp?.set(0,light.position.x,light.position.y,light.position.z,light.intensity);window.edenMatrix?.lamp?.(light.position.x,light.position.y,light.position.z,best?.wrecked?0:light.intensity,best?.cx,best?.cz,(best?.L.w||0)/2,(best?.L.d||0)/2);
    dust.visible=!!best&&bd<best.r-6;if(dust.visible){const hw=best.L.w/2-1.2,hd=best.L.d/2-1.2,hh=Math.min(best.L.h-1,6);for(let i=0;i<DN;i++){const q=seedD[i],a=t*.07+q[3];
     dp[i*3]=best.cx+q[0]*hw+Math.sin(a)*.4;dp[i*3+1]=.4+((q[1]*hh+t*.04*(1+q[3]%1))%hh);dp[i*3+2]=best.cz+q[2]*hd+Math.cos(a*1.3)*.4;}dg.attributes.position.needsUpdate=true;}
    for(const k of ticks){if(Math.hypot(p.x-k.L.x,p.z-k.L.z)<30)k.f(t);}}catch(e){if(!st.tickError){st.tickError=String(e?.stack||e).slice(0,300);console.warn('look rooms tick',e);}}})();
   // Destruction: a room goes with its building. Once the landmark topples or loses about 40% of itself, its furniture,
   // galleries and their walls and floors are gone (the rubble covers the floor); the reboot brings them back.
   const breaker=district.breaker;st.wrecked=[];
   const follow=id=>{const r=rooms.find(x=>x.id===id);if(!r||!breaker)return;const site=breaker.inspect().sites.find(x=>x.id===id),now=!!site&&(site.toppled||breaker.lostFraction(id)>.4);
    if(now===!!r.wrecked)return;r.wrecked=now;
    if(now){r.kept={walls:district.walls.filter(w=>w.room===id),surfaces:district.surfaces.filter(x=>x.id==='room-'+id)};
     for(const [list,gone] of [[district.walls,r.kept.walls],[district.surfaces,r.kept.surfaces]])for(let i=list.length-1;i>=0;i--)if(gone.includes(list[i]))list.splice(i,1);}
    else if(r.kept){district.walls.push(...r.kept.walls.filter(w=>!district.walls.includes(w)));district.surfaces.push(...r.kept.surfaces.filter(x=>!district.surfaces.includes(x)));r.kept=null;}
    district.walls.revision=(district.walls.revision||0)+1;st.wrecked=rooms.filter(x=>x.wrecked).map(x=>x.id);};
   district.onDamage?.(follow);for(const r of rooms)follow(r.id);window.edenLookRooms.follow=follow;
   st.rooms=rooms.length;st.ready=true;st.step='done';
   if(phone){const todo=layout.landmarks.filter(L=>R[L.id]);
    while(todo.length){await new Promise(ok=>setTimeout(ok,500));const p=S._player?.()?.targetPosition;if(!p)continue;
     const far=L=>Math.max(Math.abs(p.x-L.x)-L.w/2,Math.abs(p.z-L.z)-L.d/2);todo.sort((a,b)=>far(a)-far(b));if(far(todo[0])>AHEAD)continue;
     const L=todo.shift(),t0=performance.now();try{await furnish(L);}catch(e){pending.length=0;st.error=L.id+': '+String(e?.stack||e).slice(0,300);console.warn('look rooms',e);}
     follow(L.id);st.rooms=rooms.length;(st.took??={})[L.id]=Math.round(performance.now()-t0);}}
  }catch(e){st.error=st.step+': '+String(e?.stack||e).slice(0,400);console.warn('look rooms',e);}
 })();
})();
