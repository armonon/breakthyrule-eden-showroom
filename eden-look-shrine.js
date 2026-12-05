'use strict';
// Look pilot, stage 2 (?look=pilot only): the Moon Temple rebuilt as a Moorish revival hall in the spirit of the
// Shrine Auditorium (an original design, not a replica): two domed corner towers with crescent finials, a horseshoe-
// arch portal in a tiled frame, stepped merlons, a ribbed central dome, and a hall you can walk through and explore.
//   - inside: a lobby with the Attendant's booth, a stair to a horseshoe balcony, an auditorium of 84 seats under a
//     painted dome and a great chandelier, a stage behind a closed curtain, wings, a backstage and a fly gallery
//   - lore: seven readable plaques and notes (E to read) tell the temple's story, drawn from the city's expositions as
//     The Daily Apple's Exposition Chronicle records them (the Court of Honor, Festival Hall's cascades, the Geyser
//     Basin, the palace by the lagoon), and tie into the district's pages (the Attendant, the eighth guest)
//   - exploring: seven crescent tokens hidden around the building; finding all seven raises the curtain on a painted
//     night exposition and lights the chandelier in full (progress kept in localStorage)
//   - collision: the footprint walls stay; the old inner columns go; new walls, steps and balconies join
//     district.walls and district.surfaces, so players, parkour and bots see them
// The original temple model and its procedural stand-in are hidden while this is on.
// Debug handle: window.edenLookShrine.state(), .reset(), .grantAll()
(function(){
 if(!/[?&]look=pilot\b/.test(location.search)||/[?&]shrine=off\b/.test(location.search))return;
 const BASE='/assets/look-pilot/shrine/',KEY='edenLookTemple.v1';
 const st={ready:false,step:'waiting',walls:0,surfaces:0,removed:0,meshes:0,found:[],errors:[]};
 const wait=(f,ms=400)=>new Promise(ok=>{(function w(){let v=null;try{v=f();}catch{}if(v)ok(v);else setTimeout(w,ms);})();});
 const fail=(what,e)=>{st.errors.push(what+': '+(e?.message||e));console.warn('look shrine',what,e);};
 let api={};window.edenLookShrine={state:()=>JSON.parse(JSON.stringify(st)),reset:()=>api.reset?.(),grantAll:()=>api.grantAll?.()};

 // ---- the story: plaques (read with E) and the crescent tokens (picked up by walking over them)
 const PLAQUES=[
  {id:'cornerstone',title:'The Cornerstone',at:[-5.6,.66,8.3],face:0,
   text:'THE MOON TEMPLE · HALL OF THE CRESCENT ORDER\n\nRaised 1926 on the ashes of the first hall (1906–1920).\n\nBuilt from the last palace of the city\'s exposition: the one they forgot to tear down.\n\n"Seat every guest. Count every guest."'},
  {id:'ledger',title:'The Attendant\'s Ledger',at:[6.25,1.115,5.55],face:0,flat:true,
   text:'Night of the Moon Exposition. Doors at eight.\n\nTickets torn: 7\nGuests seated: 7\nGuests counted: 8\nCounted again: 8\n\nI am told to keep counting until the numbers agree.\n\nStill 8.\nStill 8.\nStill 8.'},
  {id:'clipping',title:'The Daily Apple, clipped and framed',at:[3.0,1.75,7.7],face:Math.PI,
   text:'EXPOSITION PALACES TO COME DOWN BY WINTER\n\nLike the white courts at Chicago and Omaha, the city\'s palaces are plaster over timber, built for one summer of lights. The wreckers have their orders.\n\nThe Crescent Order has bought one palace for itself, and will not say what for.'},
  {id:'programme',title:'Tonight\'s Programme',at:[-2.2,.53,.6],face:0,flat:true,
   text:'A PAGEANT OF THE FAIRS, in four tableaux\n\nI. The Court of Honor, lit all at once\nII. The Cascades of Festival Hall\nIII. The Geyser Basin\nIV. The Palace by the Lagoon\n\nFinale: the curtain rises to the moon mark.\n\nGuests are asked not to leave their seats.'},
  {id:'seatplate',title:'A Seat Plate, Scorched',at:[-6.9,3.215,-2.6],face:Math.PI/2,flat:true,
   text:'Brass, blackened by fire: BALCONY · ROW H · SEAT 8.\n\nIt came from the first hall, the one that burned during the ceremony of 1920. The fire report counts seven guests out.\n\nRow H only ever had seven seats.'},
  {id:'stagenote',title:'Stage Manager\'s Note',at:[0,1.45,-7.7],face:0,
   text:'Raise the curtain to the moon mark and no higher.\n\nDo not light the chandelier for the finale.\n\nIf the house applauds, do not bow. The applause is not for you.'},
  {id:'flynote',title:'Left in the Fly Gallery',at:[6.7,4.915,-7.35],face:0,flat:true,
   text:'From up here you can see every seat at once.\n\nSeven are empty. One is not, and nobody is in it.\n\nThe Attendant was never counting the guests coming in. He was counting the ones who stayed.'},
 ];
 const FINALE={id:'eighthseat',title:'The Eighth Seat',at:[0,1.3,-5.2],face:0,
  text:'Seven tokens for seven guests, and the curtain rises at last.\n\nEvery exposition left something behind when the lights went out: a palace, a lagoon, a fountain in a park.\n\nThe Moon Exposition left its audience.\n\nThe eighth seat is lit. Someone is still expected.'};
 const TOKENS=[
  {id:'tower',at:[-9.6,.55,5.1],hint:'Behind the west tower'},
  {id:'balcony',at:[0,3.6,5.6],hint:'The best seat in the house'},
  {id:'booth',at:[7.3,.5,6.9],hint:'Behind the Attendant\'s counter'},
  {id:'eastbox',at:[6.7,3.6,-3.4],hint:'The far end of the east balcony'},
  {id:'stage',at:[-3.6,1.35,-5.7],hint:'Behind the curtain'},
  {id:'fly',at:[5.7,5.3,-7.25],hint:'The fly gallery'},
  {id:'rowh',at:[4.6,.25,-2.4],hint:'Under the last seat'},
 ];

 (async()=>{
  const S=await wait(()=>window.breakThyRuleShowroom);
  await wait(()=>S.getState?.().district?.models?.temple==='model');
  const site=await wait(()=>S.garden().district.breaker?.site('temple')?.scene&&S.garden().district.breaker.site('temple'));
  const T=window.THREE,district=S.garden().district,root=district.root;
  const L=(district.layout?.landmarks||[]).find(l=>l.id==='temple')||{x:-12,z:-43,w:16,d:16,h:7};
  const CX=L.x,CZ=L.z;
  const G=new T.Group();G.name='Look shrine';G.position.set(CX,0,CZ);root.add(G);
  const still=new T.Group();still.name='Look shrine (static)';G.add(still);
  const live=new T.Group();live.name='Look shrine (live)';G.add(live);
  const night=()=>{try{return window.edenBaked?.nightStrength?.()??1;}catch{return 1;}};

  // ---- hide the old temple (its model, stand-in and the first pilot's window pools); re-checked as streaming toggles them
  st.step='hide';
  function hideOld(){
   // streaming sets .visible on these as the viewer moves, so pin it off
   const pin=o=>{if(!o||o.userData.shrineHidden)return;o.userData.shrineHidden=true;Object.defineProperty(o,'visible',{get:()=>false,set(){},configurable:true});};
   pin(site.scene);
   (root.parent||root).traverse(o=>{if(o.name==='The Moon Temple (procedural fallback)'||o.name==='The Moon Temple (modelled)'||o.name==='Look pilot window light')pin(o);
    else if(/^Workshop model /.test(o.name)){o.getWorldPosition(wp);if(Math.abs(wp.x-CX)<9.4&&Math.abs(wp.z-CZ)<9.4)pin(o);}});
  }
  const wp=new T.Vector3();hideOld();setInterval(hideOld,1500);
  // the old inner columns and corner piers leave the walls; the footprint walls (sides, front and back halves) stay
  for(let i=district.walls.length-1;i>=0;i--){const w=district.walls[i],dx=w[0]-CX,dz=w[1]-CZ;if(Math.abs(dx)<7.65&&Math.abs(dz)<7.65&&!w.shrine){district.walls.splice(i,1);st.removed++;}}
  // the old roof (a height field shaped like the old dome) gives way to a flat roof round the new drum
  for(let i=district.surfaces.length-1;i>=0;i--)if(district.surfaces[i].id==='temple'){district.surfaces.splice(i,1);st.removed++;}
  const wall=(x,z,w,d,top)=>{const e=[CX+x,CZ+z,w,d,top];e.shrine=true;district.walls.push(e);st.walls++;return e;};
  const surface=(x0,x1,z0,z1,top,thick=.25)=>{const s={minX:CX+x0,maxX:CX+x1,minZ:CZ+z0,maxZ:CZ+z1,top,bottom:top-thick,id:'temple-shrine'};district.surfaces.push(s);st.surfaces++;return s;};

  // ---- materials
  st.step='materials';
  const loader=new T.TextureLoader(),aniso=Math.min(8,S.renderer?.()?.capabilities?.getMaxAnisotropy?.()||4);
  const img=(f,srgb=true)=>{const t=loader.load(BASE+f);if(srgb)t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;return t;};
  const stuccoCol=img('stucco_col.jpg'),stuccoNor=img('stucco_nor.jpg',false),floorCol=img('floor_col.jpg'),floorNor=img('floor_nor.jpg',false),marbleCol=img('marble_col.jpg');
  const M=(o)=>new T.MeshStandardMaterial(o);
  const mat={
   stucco:M({map:stuccoCol,normalMap:stuccoNor,color:0xeedcbc,roughness:.92,name:'shrine stucco'}),
   stuccoIn:M({map:stuccoCol,normalMap:stuccoNor,color:0xc9a27a,roughness:.95,name:'shrine stucco inside'}),
   red:M({map:stuccoCol,normalMap:stuccoNor,color:0xa4553c,roughness:.9,name:'shrine red'}),
   cream:M({map:marbleCol,color:0xf1e6d0,roughness:.55,name:'shrine cream stone'}),
   floor:M({map:floorCol,normalMap:floorNor,color:0xd8c2a0,roughness:.6,name:'shrine floor'}),
   wood:M({color:0x3a2416,roughness:.7,name:'shrine wood'}),
   velvet:M({color:0x5c1119,roughness:.95,name:'shrine velvet'}),
   gold:M({color:0xb18a45,metalness:.85,roughness:.33,name:'shrine gold'}),
   dome:M({color:0x9b7d44,metalness:.75,roughness:.4,flatShading:true,name:'shrine dome'}),
   dark:M({color:0x15100c,roughness:1,name:'shrine shadow'}),
   iron:M({color:0x1d1a17,metalness:.6,roughness:.5,name:'shrine iron'}),
  };
  // canvas textures: zellige frieze, a glowing lattice, the painted dome and the backdrop
  function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;return t;}
  function star(g,x,y,r,a=0){g.beginPath();for(let i=0;i<16;i++){const rr=i%2?r*.62:r,an=a+i*Math.PI/8;g.lineTo(x+Math.cos(an)*rr,y+Math.sin(an)*rr);}g.closePath();}
  const zellige=canvas(256,256,(g,w)=>{g.fillStyle='#1d4a4e';g.fillRect(0,0,w,w);
   for(const [x,y] of [[0,0],[256,0],[0,256],[256,256],[128,128]]){star(g,x,y,70);g.fillStyle='#ece0c4';g.fill();star(g,x,y,46,Math.PI/16);g.fillStyle='#2c6a8c';g.fill();star(g,x,y,20);g.fillStyle='#c98f3a';g.fill();}
   for(const [x,y] of [[128,0],[0,128],[256,128],[128,256]]){g.save();g.translate(x,y);g.rotate(Math.PI/4);g.fillStyle='#7a2f22';g.fillRect(-18,-18,36,36);g.restore();}
   g.strokeStyle='rgba(20,14,10,.55)';g.lineWidth=3;g.strokeRect(0,0,w,w);});
  mat.tile=M({map:zellige,roughness:.35,metalness:.05,name:'shrine zellige'});
  const latticeTex=canvas(256,256,(g,w)=>{g.fillStyle='#ffb35a';g.fillRect(0,0,w,w);g.strokeStyle='#120b06';g.lineWidth=18;
   for(const [x,y] of [[0,0],[256,0],[0,256],[256,256],[128,128]]){star(g,x,y,78);g.stroke();}
   g.lineWidth=10;for(const [x,y] of [[128,0],[0,128],[256,128],[128,256]]){g.save();g.translate(x,y);g.rotate(Math.PI/4);g.strokeRect(-26,-26,52,52);g.restore();}});
  mat.lattice=M({map:latticeTex,emissive:0xffffff,emissiveMap:latticeTex,emissiveIntensity:.8,roughness:.8,side:T.DoubleSide,name:'shrine lattice'});
  mat.glass=M({color:0xffc27a,emissive:0xff9d48,emissiveIntensity:.7,roughness:.3,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide,name:'shrine window glass'});
  mat.lamp=M({color:0xffe2b0,emissive:0xffc074,emissiveIntensity:2.2,roughness:.4,name:'shrine lamp'});
  const domeTex=canvas(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#d9b35e');gr.addColorStop(.25,'#16304a');gr.addColorStop(1,'#0c1a2b');g.fillStyle=gr;g.fillRect(0,0,w,h);
   g.strokeStyle='#c9a253';g.lineWidth=5;for(let i=0;i<24;i++){const x=i*w/24;g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
   for(let r=0;r<5;r++){g.lineWidth=3;g.beginPath();g.moveTo(0,h*(.3+r*.14));g.lineTo(w,h*(.3+r*.14));g.stroke();}
   g.fillStyle='#f5dc9a';for(let i=0;i<260;i++){const x=(i*397)%w,y=h*.28+((i*131)%Math.floor(h*.7));star(g,x,y,2+(i%3));g.fill();}
   g.fillStyle='#c9a253';for(let i=0;i<24;i++){star(g,(i+.5)*w/24,h*.9,14);g.fill();}});
  // keep the district's matrix pass (garden.js surface()) off these: it skips materials with an alpha test
  const optOut=()=>{for(const m of Object.values(mat))if(!m.transparent)m.alphaTest=1e-4;};
  mat.domeIn=new T.MeshStandardMaterial({map:domeTex,side:T.BackSide,roughness:.6,metalness:.2,emissive:0x4a3a20,emissiveIntensity:.25,name:'shrine painted dome',alphaTest:1e-4});

  optOut();
  // ---- geometry helpers
  const box=(m,x,y,z,w,h,d,parent=still)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o;};
  const put=(geo,m,x,y,z,ry=0,parent=still)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.y=ry;parent.add(o);return o;};
  // a horseshoe arch outline (for holes and screens): jambs from y0 up to the springline, then an arc past the half circle
  function horseshoe(path,cx,y0,spring,r,th=.32){const jx=r*Math.cos(th),jy=spring-r*Math.sin(th);
   path.moveTo(cx-jx,y0);path.lineTo(cx-jx,jy);path.absarc(cx,spring,r,Math.PI+th,-th,true);path.lineTo(cx+jx,y0);path.closePath();return path;}
  const hole=(cx,y0,spring,r,th)=>horseshoe(new T.Path(),cx,y0,spring,r,th);
  // a wall panel w x h with holes, depth d, extruded along +z from z=0
  function panel(w,h,holes,d,m,x0=-w/2){const s=new T.Shape();s.moveTo(x0,0);s.lineTo(x0+w,0);s.lineTo(x0+w,h);s.lineTo(x0,h);s.closePath();s.holes.push(...holes);
   return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:14});}
  // striped (ablaq) voussoirs round a horseshoe arch, standing proud of a wall plane
  function voussoirs(parent,cx,spring,r0,r1,th,z,ry=0,n=15){const a0=Math.PI+th,a1=-th,step=(a0-a1)/n;
   const g=new T.Group();g.position.set(0,0,z);g.rotation.y=ry;parent.add(g);
   for(let i=0;i<n;i++){const s=new T.Shape(),a=a0-i*step,b=a-step;s.absarc(cx,spring,r1,a,b,true);s.absarc(cx,spring,r0,b,a,false);s.closePath();
    put(new T.ExtrudeGeometry(s,{depth:.14,bevelEnabled:false,curveSegments:3}),i%2?mat.red:mat.cream,0,0,0,0,g);}
   return g;}
  // a stepped merlon
  const merlonGeo=(()=>{const s=new T.Shape();const P=[[-.32,0],[.32,0],[.32,.32],[.2,.32],[.2,.56],[.08,.56],[.08,.74],[-.08,.74],[-.08,.56],[-.2,.56],[-.2,.32],[-.32,.32]];s.moveTo(...P[0]);for(const p of P.slice(1))s.lineTo(...p);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.26,bevelEnabled:false});g.translate(0,0,-.13);return g;})();
  function merlons(x0,x1,y,z,ry=0){const n=Math.max(1,Math.round((x1-x0)/.82));for(let i=0;i<n;i++){const u=x0+(i+.5)*(x1-x0)/n;
   const p=ry?new T.Vector3(z,y,u):new T.Vector3(u,y,z);put(merlonGeo,mat.stucco,p.x,p.y,p.z,ry);}}
  const lathe=(pts,R,H,seg)=>new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r*R,y*H)),seg);
  const ONION=[[1,0],[1.13,.14],[1.17,.29],[1.1,.44],[.92,.58],[.66,.71],[.4,.83],[.2,.92],[.08,.97],[.02,1]];
  const DOME=[[1,0],[1.02,.1],[.99,.28],[.9,.47],[.73,.65],[.5,.8],[.26,.92],[.1,.98],[.02,1]];
  function crescent(parent,x,y,z,s=1){const c=new T.Group();c.position.set(x,y,z);parent.add(c);
   put(new T.CylinderGeometry(.04*s,.06*s,.9*s,6),mat.gold,0,.45*s,0,0,c);put(new T.SphereGeometry(.12*s,10,8),mat.gold,0,.2*s,0,0,c);
   const t=put(new T.TorusGeometry(.28*s,.06*s,6,18,Math.PI*1.35),mat.gold,0,1.15*s,0,0,c);t.rotation.z=-Math.PI*.17;return c;}

  try{
   // ================= OUTSIDE =================
   st.step='outside';
   const W=8.25,H=7.6,FH=9.2;
   // front facade: a tall screen with the portal and two rows of horseshoe windows
   const winX=[-6.6,-4.6,4.6,6.6];
   const fHoles=[hole(0,0,3,1.8,.34)];for(const x of winX){fHoles.push(hole(x,1,2.1,.5));fHoles.push(hole(x,3.7,5.3,.6));}
   put(panel(2*W,FH,fHoles,.5,mat.stucco),mat.stucco,0,0,7.75);
   // portal: tiled alfiz frame, striped voussoirs, a glowing lattice in the arch head, lanterns
   voussoirs(still,0,3,1.8,2.55,.34,8.25,0,17);
   box(mat.tile,0,5.75,8.31,6.2,.5,.08);for(const s of [-1,1])box(mat.tile,s*2.85,2.9,8.31,.5,5.7,.08);
   box(mat.cream,0,6.1,8.36,6.6,.18,.22);for(const s of [-1,1])box(mat.cream,s*3.15,3.05,8.36,.18,6.1,.22);
   {const s=new T.Shape();horseshoe(s,0,3.25,3,1.8,.34);const g=new T.ShapeGeometry(s,14);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/.9,uv.getY(i)/.9);
    const m=put(g,mat.lattice,0,0,8.0);m.userData.keepSeparate=true;live.add(m);}
   for(const s of [-1,1]){const l=new T.Group();l.position.set(s*1.25,3.05,8.6);live.add(l);put(new T.CylinderGeometry(.005,.005,.7,4),mat.iron,0,.35,0,0,l);
    put(new T.CylinderGeometry(.17,.12,.42,8),mat.gold,0,-.2,0,0,l);const glow=put(new T.SphereGeometry(.13,12,8),mat.lamp,0,-.2,0,0,l);glow.raycast=()=>{};}
   // window hoods, glass and a second row of tile
   for(const x of winX){voussoirs(still,x,2.1,.5,.72,.32,8.25,0,9);voussoirs(still,x,5.3,.6,.84,.32,8.25,0,11);
    for(const [y0,sp,r] of [[1,2.1,.5],[3.7,5.3,.6]]){const s=new T.Shape();horseshoe(s,x,y0,sp,r);const m=put(new T.ShapeGeometry(s,10),mat.glass,0,0,8.0);m.raycast=()=>{};live.add(m);}
    box(mat.cream,x,.93,8.33,1.3,.1,.2);box(mat.cream,x,3.62,8.33,1.5,.1,.2);}
   box(mat.tile,0,7.45,8.29,2*W,.55,.08);box(mat.cream,0,7.85,8.36,2*W+.3,.22,.34);box(mat.cream,0,.18,8.35,2*W+.3,.36,.3);
   merlons(-W,W,FH,8.0);box(mat.cream,0,FH-.04,8.0,2*W,.1,.6);
   // side walls with real windows (light falls out of the hall; you can see in from outside)
   const sideZ=[-5.5,-2.75,0,2.75,5.5],sHoles=[];for(const z of sideZ){sHoles.push(hole(z,1,2.1,.5));sHoles.push(hole(z,3.7,5.3,.6));}
   for(const side of [-1,1]){const g=panel(16,H,sHoles,.5,mat.stucco,-8);put(g,mat.stucco,side*W,0,0,side>0?-Math.PI/2:Math.PI/2);
    for(const z of sideZ){voussoirs(still,z,2.1,.5,.72,.32,0,0,9).position.set(side*(W+.01),0,0);
     for(const [y0,sp,r] of [[1,2.1,.5],[3.7,5.3,.6]]){const s=new T.Shape();horseshoe(s,0,y0,sp,r);const gm=put(new T.ShapeGeometry(s,10),mat.glass,side*8,0,z,Math.PI/2);gm.raycast=()=>{};live.add(gm);}
     box(mat.cream,side*8.33,.93,z,.2,.1,1.3);box(mat.cream,side*8.33,3.62,z,.2,.1,1.5);}
    for(const z of [-6.9,-4.1,-1.4,1.4,4.1])box(mat.stucco,side*8.36,3.4,z,.22,6.8,.36);
    box(mat.tile,side*8.29,6.7,0,.08,.5,16);box(mat.cream,side*8.36,7.05,0,.34,.2,16.4);box(mat.cream,side*8.35,.18,0,.3,.36,16.4);merlons(-8,8,H,side*8,Math.PI/2);}
   // the voussoir groups above were built facing +z: turn the side ones to face out
   still.children.filter(o=>o.isGroup&&Math.abs(Math.abs(o.position.x)-(W+.01))<.02).forEach(o=>{o.rotation.y=o.position.x>0?Math.PI/2:-Math.PI/2;});
   // back wall with a plain stage door
   put(panel(2*W,H,[(()=>{const p=new T.Path();p.moveTo(-1.6,0);p.lineTo(1.6,0);p.lineTo(1.6,2.8);p.absarc(0,2.8,1.6,0,Math.PI,false);p.closePath();return p;})()],.5,mat.stucco),mat.stucco,0,0,-8.25);
   box(mat.tile,0,6.7,-8.29,2*W,.5,.08);box(mat.cream,0,7.05,-8.36,2*W+.3,.2,.34);merlons(-W,W,H,-8.0);
   for(const x of [-5,5])box(mat.dark,x,4.6,-8.28,.9,1.6,.05);
   // corner towers at the front: square shaft, tiled band, an open octagonal lantern, an onion dome, a crescent
   for(const side of [-1,1]){const tx=side*9,tz=7.2,tw=2.8,th=9.6;
    box(mat.stucco,tx,th/2,tz,tw,th,tw);wall(tx,tz,tw,tw,th);
    box(mat.cream,tx,.25,tz,tw+.2,.5,tw+.2);box(mat.tile,tx,8.85,tz,tw+.04,.5,tw+.04);box(mat.cream,tx,9.2,tz,tw+.3,.2,tw+.3);
    for(const y of [2.6,5.8]){box(mat.dark,tx,y,tz+tw/2+.01,.5,1.3,.02);const s=new T.Shape();horseshoe(s,0,y-.65,y+.25,.25);const gm=put(new T.ShapeGeometry(s,8),mat.glass,tx,0,tz+tw/2+.03);gm.raycast=()=>{};live.add(gm);
     voussoirs(still,tx,y+.25,.25,.4,.32,tz+tw/2+.01,0,7);}
    for(const s2 of [-1,1])for(const sx of [-1,1])box(mat.stucco,tx+sx*(tw/2+.16),th/2,tz+s2*(tw/2-.25),.16,th,.4);
    const oct=put(new T.CylinderGeometry(1.25,1.3,2,8,1,true),mat.stucco,tx,10.3,tz);oct.rotation.y=Math.PI/8;
    put(new T.CylinderGeometry(1.15,1.15,2,8),mat.dark,tx,10.3,tz).rotation.y=Math.PI/8;
    for(let i=0;i<8;i++){const a=i*Math.PI/4,cx=tx+Math.sin(a)*1.32,cz=tz+Math.cos(a)*1.32;const s=new T.Shape();horseshoe(s,0,0,.6,.3);const m=put(new T.ShapeGeometry(s,8),mat.lattice,cx,9.55,cz,a);m.userData.keepSeparate=true;live.add(m);}
    put(new T.CylinderGeometry(1.45,1.45,.12,16),mat.cream,tx,11.35,tz);
    put(lathe(ONION,1.18,2.5,20),mat.dome,tx,11.4,tz);crescent(still,tx,13.85,tz,.9);}
   // little domed turrets on the back corners
   for(const sx of [-1,1]){const x=sx*7.55,z=-7.55;put(new T.CylinderGeometry(.62,.62,2,10),mat.stucco,x,8,z);box(mat.tile,x,8.7,z,1.28,.3,1.28);
    put(lathe(ONION,.6,1.3,14),mat.dome,x,9,z);crescent(still,x,10.25,z,.45);}
   // the central dome: an octagonal drum with lattice windows, then the ribbed dome
   {const drum=put(new T.CylinderGeometry(4.05,4.2,1.9,8,1,true),mat.stucco,0,7.95,0);drum.rotation.y=Math.PI/8;
    const band=put(new T.CylinderGeometry(4.12,4.12,.4,8,1,true),mat.tile,0,8.7,0);band.rotation.y=Math.PI/8;
    for(let i=0;i<8;i++){const a=i*Math.PI/4,r=3.9;const s=new T.Shape();horseshoe(s,0,0,.55,.32);const m=put(new T.ShapeGeometry(s,8),mat.lattice,Math.sin(a)*r,7.3,Math.cos(a)*r,a);m.userData.keepSeparate=true;live.add(m);}
    put(new T.CylinderGeometry(4.25,4.25,.16,24),mat.cream,0,8.93,0);
    put(lathe(DOME,4.0,4.4,16),mat.dome,0,9,0);crescent(still,0,13.3,0,1.3);}
   // roof parapet over the hall
   {const s=new T.Shape();s.moveTo(-7.8,-7.8);s.lineTo(7.8,-7.8);s.lineTo(7.8,7.8);s.lineTo(-7.8,7.8);s.closePath();const h=new T.Path();h.absarc(0,0,3.7,0,Math.PI*2,true);s.holes.push(h);
    const r=put(new T.ShapeGeometry(s,32),mat.cream,0,7.03,0);r.rotation.x=-Math.PI/2;}

   // ================= INSIDE =================
   st.step='inside';
   box(mat.floor,0,.035,0,15.5,.03,15.5).receiveShadow=true;
   // dark wood wainscot and a tiled dado round the hall, sconces between the windows
   for(const side of [-1,1]){box(mat.wood,side*7.72,.6,0,.06,1.2,15.4);box(mat.tile,side*7.7,1.25,0,.04,.18,15.4);
    for(const z of [-4.1,-1.4,1.4,4.1]){box(mat.gold,side*7.6,2.2,z,.12,.3,.12);const g=put(new T.SphereGeometry(.09,10,8),mat.lamp,side*7.55,2.42,z);g.raycast=()=>{};}}
   for(const zz of [-7.72,7.72]){box(mat.wood,-4.9,.6,zz,5.7,1.2,.06);box(mat.wood,4.9,.6,zz,5.7,1.2,.06);}
   // ceiling with the painted dome over the house
   {const s=new T.Shape();s.moveTo(-7.75,-7.75);s.lineTo(7.75,-7.75);s.lineTo(7.75,7.75);s.lineTo(-7.75,7.75);s.closePath();const h=new T.Path();h.absarc(0,0,3.6,0,Math.PI*2,true);s.holes.push(h);
    const c=put(new T.ShapeGeometry(s,32),mat.wood,0,6.95,0);c.rotation.x=Math.PI/2;
    const sph=put(new T.SphereGeometry(3.6,32,16,0,Math.PI*2,0,Math.PI/2),mat.domeIn,0,6.95,0);sph.userData.keepSeparate=true;live.add(sph);
    put(new T.TorusGeometry(3.62,.09,6,48),mat.gold,0,6.93,0).rotation.x=Math.PI/2;
    for(let i=-6;i<=6;i+=2)for(const [u0,u1] of Math.abs(i)>=4?[[-7.75,7.75]]:[[-7.75,-3.7],[3.7,7.75]]){box(mat.gold,i,6.9,(u0+u1)/2,.06,.06,u1-u0);box(mat.gold,(u0+u1)/2,6.9,i,u1-u0,.06,.06);}}
   // lobby screen: three horseshoe arches between the lobby and the house, under the front balcony
   {const sh=[hole(-3.2,0,1.75,.9,.3),hole(0,0,1.85,1.0,.3),hole(3.2,0,1.75,.9,.3)];put(panel(10.4,2.95,sh,.3,mat.stuccoIn),mat.stuccoIn,0,0,4.15);
    for(const x of [-3.2,0,3.2])voussoirs(still,x,x?1.75:1.85,x?.9:1,x?1.12:1.22,.3,4.46,0,11);
    for(const s2 of [-1,1]){wall(s2*4.63,4.3,1.14,.3,2.95);wall(s2*1.65,4.3,1.39,.3,2.95);}}
   // the stair to the balconies, along the front wall west of the door (solid steps)
   const steps=11,run=4.1/steps,rise=3.2/steps;
   for(let i=0;i<steps;i++){const x=-2.05-run*(i+.5),top=rise*(i+1);box(mat.wood,x,top/2,7.08,run+.01,top,1.3);box(mat.cream,x,top+.01,7.08,run+.03,.04,1.32);wall(x,7.08,run,1.3,top);}
   box(mat.gold,-4.1,1.95+.9,6.38,4.2,.05,.05).rotation.z=Math.atan2(3.2,4.1);
   // balconies: the front over the lobby, both sides down to the proscenium, a landing at the stair head
   const BT=3.2;
   surface(-8.25,8.25,-8.25,8.25,7.05,.4);surface(-2.9,2.9,-2.9,2.9,8.9,1.8);
  surface(-7.75,7.75,4.3,6.4,BT);surface(-7.75,-6.12,6.4,7.75,BT);surface(-7.75,-5.2,-4,4.3,BT);surface(5.2,7.75,-4,4.3,BT);
   box(mat.wood,0,BT-.12,5.35,15.5,.24,2.1);box(mat.wood,-6.93,BT-.12,7.07,1.64,.24,1.36);
   for(const side of [-1,1]){box(mat.wood,side*6.47,BT-.12,.15,2.55,.24,8.3);
    // balcony fronts: velvet-topped rails with gilded panels, on slender columns
    box(mat.stuccoIn,side*5.22,BT+.42,.15,.12,.84,8.3);box(mat.velvet,side*5.22,BT+.88,.15,.22,.08,8.3);
    for(let z=-3.5;z<=3.8;z+=.9)box(mat.gold,side*5.15,BT+.42,z,.03,.5,.5);
    for(const z of [-3.6,0,3.6]){put(new T.CylinderGeometry(.12,.14,BT-.24,10),mat.cream,side*5.22,(BT-.24)/2,z);wall(side*5.22,z,.3,.3,BT-.25);}}
   box(mat.stuccoIn,0,BT+.42,4.3,10.3,.84,.12);box(mat.velvet,0,BT+.88,4.3,10.3,.08,.22);for(let x=-4.6;x<=4.7;x+=.9)box(mat.gold,x,BT+.42,4.24,.5,.5,.03);
   // the Attendant's booth at the east end of the lobby
   box(mat.wood,6.25,.53,5.62,1.5,1.06,.5);wall(6.25,5.62,1.5,.5,1.06);box(mat.cream,6.25,1.08,5.62,1.62,.05,.62);
   box(mat.wood,5.5,1.3,6.7,.1,2.6,2.1);wall(5.5,6.7,.12,2.1,2.6);box(mat.lattice,6.6,2.35,5.42,2.2,.5,.04).userData.keepSeparate=true;
   {const lamp=put(new T.SphereGeometry(.08,10,8),mat.lamp,7.2,1.25,5.6);lamp.raycast=()=>{};put(new T.CylinderGeometry(.1,.14,.12,8),mat.gold,7.2,1.15,5.6);}
   // the house: 84 seats in six rows, an aisle down the middle (seven seats each side of it)
   {const rows=[2.6,1.6,.6,-.4,-1.4,-2.4],xs=[];for(let i=0;i<7;i++){xs.push(1.0+i*.6);xs.push(-1.0-i*.6);}
    const n=rows.length*xs.length,seat=new T.InstancedMesh(new T.BoxGeometry(.5,.12,.48),mat.velvet,n),back=new T.InstancedMesh(new T.BoxGeometry(.5,.62,.1),mat.velvet,n),leg=new T.InstancedMesh(new T.BoxGeometry(.46,.36,.06),mat.iron,n);
    const o=new T.Object3D();let k=0;for(const z of rows)for(const x of xs){o.position.set(x,.45,z);o.updateMatrix();seat.setMatrixAt(k,o.matrix);o.position.set(x,.72,z+.25);o.rotation.x=-.12;o.updateMatrix();back.setMatrixAt(k,o.matrix);o.rotation.x=0;o.position.set(x,.2,z);o.updateMatrix();leg.setMatrixAt(k,o.matrix);k++;}
    for(const im of [seat,back,leg]){im.name='Look shrine seats';G.add(im);}
    // a red runner down the aisle
    box(mat.velvet,0,.055,1,1.3,.012,6.8);}
   // the stage: a raised platform behind a horseshoe proscenium, steps at the front and from both wings
   box(mat.wood,0,.45,-5.1,11,.9,3);wall(0,-5.1,11,3,.9);box(mat.gold,0,.88,-3.62,11,.04,.04);
   for(const [z,top] of [[-3.42,.6],[-3.07,.3]]){box(mat.wood,0,top/2,z,3.2,top,.35);wall(0,z,3.2,.35,top);}
   for(const side of [-1,1]){box(mat.wood,side*5.78,.225,-4.6,.56,.45,1.2);wall(side*5.78,-4.6,.56,1.2,.45);}
   {const p=new T.Path();p.moveTo(-5.4,0);p.lineTo(5.4,0);p.lineTo(5.4,3.9);p.absellipse(0,3.9,5.4,1.6,0,Math.PI,false);p.lineTo(-5.4,0);p.closePath();
    const wing=(s)=>{const q=new T.Path();q.moveTo(s*5.95,0);q.lineTo(s*7.45,0);q.lineTo(s*7.45,2.45);q.lineTo(s*5.95,2.45);q.closePath();return q;};
    put(panel(15.5,6.95,[p,wing(-1),wing(1)],.32,mat.stuccoIn),mat.stuccoIn,0,0,-3.98);
    const frame=new T.Shape();frame.absellipse(0,3.9,5.75,1.95,0,Math.PI,false);frame.lineTo(-5.75,0);frame.lineTo(-5.4,0);frame.lineTo(-5.4,3.9);frame.absellipse(0,3.9,5.4,1.6,Math.PI,0,true);frame.lineTo(5.4,0);frame.lineTo(5.75,0);frame.closePath();
    put(new T.ExtrudeGeometry(frame,{depth:.12,bevelEnabled:false,curveSegments:24}),mat.gold,0,0,-3.66);
    box(mat.tile,0,6.2,-3.62,15.5,.45,.06);
    for(const s of [-1,1])wall(s*5.68,-3.82,.56,.4,6.95);}
   // the curtain (closed until the seventh token): pleated velvet, solid while closed
   const curtain=new T.Group();curtain.name='Look shrine curtain';curtain.position.set(0,0,-3.75);live.add(curtain);
   const pleatGeo=new T.CylinderGeometry(.24,.24,5.4,10,1,true,-Math.PI/2,Math.PI),curtainMat=mat.velvet.clone();curtainMat.side=T.DoubleSide;
   const halves=[];for(const s of [-1,1]){const h=new T.Group();curtain.add(h);halves.push(h);
    for(let i=0;i<15;i++){const x=s*(.2+i*.36);const pleat=new T.Mesh(pleatGeo,curtainMat);pleat.position.set(x,2.7,0);h.add(pleat);}
    box(mat.gold,s*2.75,.18,0,5.5,.08,.12,h);}
   const curtainWall=wall(0,-3.75,10.8,.25,6.95);
   // the painted backdrop: the night exposition (hidden behind the curtain until the finale)
   {const tex=canvas(1024,512,(g,w,h)=>{const sky=g.createLinearGradient(0,0,0,h*.6);sky.addColorStop(0,'#070b1a');sky.addColorStop(1,'#26345a');g.fillStyle=sky;g.fillRect(0,0,w,h);
     g.fillStyle='rgba(255,236,190,.16)';for(const [x,a] of [[.3,-.5],[.72,.45]]){g.beginPath();g.moveTo(w*x,h*.55);g.lineTo(w*x+Math.sin(a-.05)*h,0);g.lineTo(w*x+Math.sin(a+.05)*h,0);g.closePath();g.fill();}
     g.fillStyle='#f3ead6';g.beginPath();g.arc(w*.82,h*.15,26,0,Math.PI*2);g.fill();g.fillStyle='#070b1a';g.beginPath();g.arc(w*.82+11,h*.15-6,23,0,Math.PI*2);g.fill();
     const hall=(x,bw,bh,dome)=>{g.fillStyle='#e9e1cf';g.fillRect(x-bw/2,h*.58-bh,bw,bh);if(dome){g.beginPath();g.ellipse(x,h*.58-bh,dome,dome*1.1,0,Math.PI,0);g.fill();}
      g.fillStyle='#ffd27d';for(let i=0;i<bw/10;i++)g.fillRect(x-bw/2+5+i*10,h*.58-bh-3,4,4);for(let i=0;i<bw/14;i++)g.fillRect(x-bw/2+6+i*14,h*.58-bh*.55,6,10);};
     hall(w*.5,260,120,70);hall(w*.2,200,80,0);hall(w*.8,200,80,0);hall(w*.07,120,60,30);hall(w*.93,120,60,30);
     const water=g.createLinearGradient(0,h*.58,0,h);water.addColorStop(0,'#1b2846');water.addColorStop(1,'#0a1022');g.fillStyle=water;g.fillRect(0,h*.58,w,h*.42);
     g.fillStyle='rgba(255,210,125,.35)';for(let i=0;i<220;i++){const x=(i*173)%w,y=h*.6+((i*61)%Math.floor(h*.38));g.fillRect(x,y,8+(i%5)*3,2);}
     g.fillStyle='#ffe3a6';for(let i=0;i<60;i++){g.beginPath();g.arc(i*w/60+8,h*.6,2.5,0,Math.PI*2);g.fill();}
     g.fillStyle='rgba(243,234,214,.8)';g.font='bold 22px Georgia';g.textAlign='center';g.fillText('THE MOON EXPOSITION · COURT OF HONOR BY NIGHT',w/2,h*.95);});
    const bd=put(new T.PlaneGeometry(11,5.6),new T.MeshStandardMaterial({map:tex,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.35,roughness:.9,alphaTest:1e-4}),0,3.7,-6.55);bd.userData.keepSeparate=true;live.add(bd);
    box(mat.dark,0,3.5,-6.62,11.4,7,.05);wall(0,-6.62,11.4,.12,6.95);}
   // backstage: ropes, a work light, crates; the fly gallery up the east wing (reached from the east balcony)
   for(const x of [-6.6,6.9])box(mat.wood,x,.4,-7.2,.8,.8,.8);wall(-6.6,-7.2,.8,.8,.8);
   for(let i=0;i<6;i++){const top=BT+(i+1)*.283,z=-4.0-(i+.5)*.367;box(mat.wood,7.1,top-.06,z,1.25,.12,.38);surface(6.48,7.72,z-.19,z+.19,top,.12);}
   surface(5.0,7.75,-7.75,-6.2,4.9);box(mat.wood,6.38,4.84,-6.98,2.75,.12,1.55);box(mat.iron,5.02,5.35,-6.98,.05,.9,1.55);box(mat.iron,5.02,5.8,-6.98,.06,.06,1.55);
   for(let x=-5;x<=5;x+=1.25)box(mat.iron,x,6.2,-5.6,.04,1.5,.04);box(mat.iron,0,6.85,-5.6,11,.06,.06);
   {const g=put(new T.SphereGeometry(.12,10,8),mat.lamp,-6.6,1.1,-7.2);g.raycast=()=>{};}

   // the chandelier: two gilded rings of lamps, crystal strands, one warm light (dimmed until the finale)
   const chand=new T.Group();chand.name='Look shrine chandelier';chand.position.set(0,5.45,.4);live.add(chand);
   put(new T.CylinderGeometry(.015,.015,1.5,4),mat.iron,0,.75,0,0,chand);
   for(const [r,y,n] of [[1.55,0,28],[.95,.35,18],[.45,.62,10]]){put(new T.TorusGeometry(r,.045,6,48),mat.gold,0,y,0,0,chand).rotation.x=Math.PI/2;
    for(let i=0;i<n;i++){const a=i*Math.PI*2/n;const b=put(new T.SphereGeometry(.055,8,6),mat.lamp,Math.cos(a)*r,y+.07,Math.sin(a)*r,0,chand);b.raycast=()=>{};
     if(i%2===0){const s=put(new T.CylinderGeometry(.008,.008,.5,3),mat.glass,Math.cos(a)*r,y-.25,Math.sin(a)*r,0,chand);s.raycast=()=>{};}}}
   const bowl=put(lathe([[.02,-.6],[.3,-.45],[.5,-.2],[.55,0]],1,1,16),mat.gold,0,0,0,0,chand);
   const light=new T.PointLight(0xffc68a,0,15,1.8);light.position.set(0,5.2,.4);G.add(light);
   const fill=new T.PointLight(0xffb070,0,9,2);fill.position.set(0,2.4,6);G.add(fill);

   // ---- the readables and the tokens
   st.step='lore';
   const plaqueTex=(p)=>canvas(512,320,(g,w,h)=>{g.fillStyle=p.flat?'#e7dcc3':'#2b2118';g.fillRect(0,0,w,h);g.strokeStyle=p.flat?'#8b6f45':'#b18a45';g.lineWidth=10;g.strokeRect(12,12,w-24,h-24);
    g.fillStyle=p.flat?'#3a2a1a':'#e9d4a0';g.textAlign='center';g.font='bold 34px Georgia';g.fillText(p.title.toUpperCase().slice(0,26),w/2,80);g.font='22px Georgia';
    const words=p.text.replace(/\n+/g,' ').split(' ');let line='',y=130;for(const wd of words){if((line+wd).length>34){g.fillText(line,w/2,y);y+=30;line='';if(y>h-30)break;}line+=wd+' ';}if(y<=h-30)g.fillText(line,w/2,y);});
   const readables=[];
   function addPlaque(p,visible=true){const mesh=new T.Mesh(new T.PlaneGeometry(p.flat?.42:.85,p.flat?.28:.55),new T.MeshStandardMaterial({map:plaqueTex(p),roughness:.6,emissive:0xffffff,emissiveIntensity:.06,alphaTest:1e-4}));
    mesh.position.set(...p.at);if(p.flat){mesh.rotation.x=-Math.PI/2;mesh.rotation.z=-p.face;mesh.position.y+=.012;}else mesh.rotation.y=p.face;mesh.name='Look shrine plaque: '+p.id;mesh.visible=visible;live.add(mesh);
    const r={p,mesh,pos:new T.Vector3(CX+p.at[0],p.at[1],CZ+p.at[2])};readables.push(r);return r;}
   PLAQUES.forEach(p=>addPlaque(p));const finale=addPlaque(FINALE,false);
   const saved=(()=>{try{return new Set(JSON.parse(localStorage.getItem(KEY)||'[]'));}catch{return new Set();}})();
   const tokenGeo=new T.TorusGeometry(.17,.05,8,20,Math.PI*1.35),tokenMat=M({color:0xe4c070,metalness:.9,roughness:.25,emissive:0xffb44a,emissiveIntensity:.9,alphaTest:1e-4});
   const tokens=TOKENS.map(t=>{const m=new T.Mesh(tokenGeo,tokenMat);m.position.set(...t.at);m.name='Look shrine token: '+t.id;m.visible=!saved.has(t.id);live.add(m);
    const halo=new T.Mesh(new T.SphereGeometry(.32,12,8),new T.MeshBasicMaterial({color:0xffc56a,transparent:true,opacity:.12,depthWrite:false}));halo.raycast=()=>{};m.add(halo);
    return {t,m,pos:new T.Vector3(CX+t.at[0],t.at[1],CZ+t.at[2])};});
   st.found=[...saved];

   // ---- a small reader and prompt (the game's own E handler stays in charge everywhere else)
   const css=document.createElement('style');css.textContent=`
#shrine-prompt{position:fixed;left:50%;bottom:21%;transform:translateX(-50%);z-index:40;padding:9px 16px;border-radius:999px;background:rgba(18,13,9,.82);color:#f1dfb6;font:600 14px/1.2 Georgia,serif;letter-spacing:.04em;border:1px solid rgba(214,177,108,.55);cursor:pointer;display:none}
#shrine-card{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:41;width:min(460px,86vw);max-height:76vh;overflow:auto;padding:26px 28px 22px;background:#efe3c8 linear-gradient(#f3e8d0,#e3d3b0);color:#2c2014;border-radius:6px;box-shadow:0 18px 60px rgba(0,0,0,.55);border:1px solid #b08a50;font:16px/1.55 Georgia,serif;display:none}
#shrine-card h3{margin:0 0 12px;font:700 19px/1.25 Georgia,serif;letter-spacing:.06em;text-transform:uppercase;color:#5a3a18}
#shrine-card p{margin:0;white-space:pre-line}#shrine-card small{display:block;margin-top:16px;color:#7a6040;font-size:12px;letter-spacing:.05em}
#shrine-toast{position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:41;padding:10px 18px;border-radius:8px;background:rgba(18,13,9,.85);color:#f4d98e;font:600 15px/1.3 Georgia,serif;opacity:0;transition:opacity .4s;pointer-events:none;text-align:center}`;
   document.head.appendChild(css);
   const prompt=document.createElement('button');prompt.id='shrine-prompt';document.body.appendChild(prompt);
   const card=document.createElement('div');card.id='shrine-card';card.innerHTML='<h3></h3><p></p><small></small>';document.body.appendChild(card);
   const toast=document.createElement('div');toast.id='shrine-toast';document.body.appendChild(toast);
   let toastT=0,open=null,focus=null;
   const say=(t,ms=3800)=>{toast.textContent=t;toast.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>toast.style.opacity=0,ms);};
   const fine=matchMedia('(pointer: fine)').matches;
   function show(r){open=r;card.querySelector('h3').textContent=r.p.title;card.querySelector('p').textContent=r.p.text;card.querySelector('small').textContent=(fine?'E or Esc to close':'Tap to close')+' · Crescent tokens '+saved.size+'/7';card.style.display='block';}
   function hide(){open=null;card.style.display='none';}
   card.addEventListener('click',hide);prompt.addEventListener('click',()=>{if(focus)show(focus);});
   document.addEventListener('keydown',e=>{const k=e.key?.toLowerCase();if(open&&(k==='e'||k==='escape')){e.preventDefault();e.stopImmediatePropagation();hide();return;}
    if(k==='e'&&focus&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();show(focus);}},true);
   const eye=()=>S._player?.()?.targetPosition;

   // ---- the finale: all seven tokens raise the curtain, light the backdrop and the chandelier
   let finaleOn=false,finaleT=0;
   function setFinale(on,instant=false){finaleOn=on;finale.mesh.visible=on;
    const i=district.walls.indexOf(curtainWall);if(on&&i>=0)district.walls.splice(i,1);if(!on&&i<0)district.walls.push(curtainWall);
    if(instant)finaleT=on?1:0;}
   function save(){try{localStorage.setItem(KEY,JSON.stringify([...saved]));}catch{}st.found=[...saved];}
   api.reset=()=>{saved.clear();save();tokens.forEach(k=>k.m.visible=true);setFinale(false,true);return 'reset';};
   api.grantAll=()=>{TOKENS.forEach(t=>saved.add(t.id));save();tokens.forEach(k=>k.m.visible=false);setFinale(true);return 'granted';};
   if(saved.size>=TOKENS.length)setFinale(true,true);

   // ---- per frame: tokens spin and are picked up, the nearest readable is offered, the lights follow night and finale
   const clock=new T.Clock();
   (function tick(){requestAnimationFrame(tick);try{frame();}catch(e){if(!st.tickError){st.tickError=String(e?.stack||e).slice(0,300);console.warn('look shrine tick',e);}}})();
   function frame(){const dt=Math.min(.1,clock.getDelta()),t=clock.elapsedTime,p=eye();if(!p)return;st.f=+finaleT.toFixed(2);
    const near=Math.hypot(p.x-CX,p.z-CZ)<40,n=night();
    live.visible=near;
    for(const k of tokens){if(!k.m.visible)continue;k.m.rotation.y=t*1.6;k.m.position.y=k.t.at[1]+Math.sin(t*2+k.pos.x)*.06;
     const feet=p.y-1.75;if(Math.hypot(p.x-k.pos.x,p.z-k.pos.z)<1.1&&Math.abs(feet-(k.t.at[1]-.4))<1.5){k.m.visible=false;saved.add(k.t.id);save();
      say(saved.size<TOKENS.length?'Crescent token '+saved.size+'/7 · "'+k.t.hint+'"':'Seven tokens for seven guests. Listen: the curtain is rising.',4600);
      if(saved.size>=TOKENS.length)setTimeout(()=>setFinale(true),1200);}}
    let best=null,bd=2.3;for(const r of readables){if(!r.mesh.visible)continue;const d=Math.hypot(p.x-r.pos.x,p.z-r.pos.z),dy=Math.abs(p.y-1.2-r.pos.y);if(d<bd&&dy<2.2){bd=d;best=r;}}
    focus=best;if(open&&(!best||best!==open)&&Math.hypot(p.x-open.pos.x,p.z-open.pos.z)>3.5)hide();
    const label=best?('READ · '+best.p.title+(fine?'  (E)':'')):'';if(prompt.textContent!==label)prompt.textContent=label;prompt.style.display=best&&!open?'block':'none';
    finaleT=Math.max(0,Math.min(1,finaleT+(finaleOn?dt*.35:-dt)));const f=finaleT*finaleT*(3-2*finaleT);
    halves.forEach((h,i)=>{h.position.x=(i?1:-1)*f*4.6;h.scale.x=1-f*.55;});
    const inside=Math.abs(p.x-CX)<8&&Math.abs(p.z-CZ)<8;
    light.intensity=near?(6+f*34)*(inside?1:.7):0;fill.intensity=near?3:0;
    mat.lamp.emissiveIntensity=1.4+f*1.6;mat.glass.emissiveIntensity=.25+.75*n;mat.lattice.emissiveIntensity=.25+.9*n;
    tokenMat.emissiveIntensity=.7+Math.sin(t*3)*.3;}

   // world-space UVs (box projection) so scans tile at a real size on every part, then one draw per material
   {const scale=new Map([[mat.stucco,.42],[mat.stuccoIn,.42],[mat.red,.42],[mat.cream,.5],[mat.floor,.45],[mat.tile,1.6],[mat.wood,.8]]);
    still.updateMatrixWorld(true);const inv=new T.Matrix4().copy(still.matrixWorld).invert(),m4=new T.Matrix4(),n3=new T.Matrix3(),v=new T.Vector3(),n=new T.Vector3();
    still.traverse(o=>{if(!o.isMesh||!scale.has(o.material))return;const k=scale.get(o.material);o.geometry=o.geometry.clone();const g=o.geometry,pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv;if(!uv||!nor)return;
     m4.multiplyMatrices(inv,o.matrixWorld);n3.getNormalMatrix(m4);
     for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m4);n.fromBufferAttribute(nor,i).applyMatrix3(n3);const ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);
      if(ay>=ax&&ay>=az)uv.setXY(i,v.x*k,v.z*k);else if(ax>=az)uv.setXY(i,v.z*k,v.y*k);else uv.setXY(i,v.x*k,v.y*k);}uv.needsUpdate=true;});}
   // one draw per material for the still parts; leave the live ones alone
   const merged=window.mergeStatic?.(T,still);st.meshes=0;G.traverse(o=>{if(o.isMesh)st.meshes++;});st.merged=merged;
   st.ready=true;st.step='done';
  }catch(e){fail(st.step,e);}
 })();
})();
