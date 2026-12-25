'use strict';
// The look, stage 2 (on unless ?look=off or &shrine=off): the Moon Temple rebuilt as a Moorish revival hall in the spirit of the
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
 if(/[?&]look=off\b/.test(location.search)||/[?&]shrine=off\b/.test(location.search))return;
 const BASE='/assets/look-pilot/shrine/',KEY='edenLookTemple.v1';
 const st={ready:false,step:'waiting',walls:0,surfaces:0,removed:0,meshes:0,found:[],errors:[]};
 const wait=(f,ms=400)=>new Promise(ok=>{(function w(){let v=null;try{v=f();}catch{}if(v)ok(v);else setTimeout(w,ms);})();});
 const fail=(what,e)=>{st.errors.push(what+': '+(e?.message||e));console.warn('look shrine',what,e);};
 let api={};window.edenLookShrine={state:()=>JSON.parse(JSON.stringify(st)),reset:()=>api.reset?.(),grantAll:()=>api.grantAll?.(),api:()=>st.ready?api:null};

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

 // ---- the lodge: the Crescent Order was a masonic order with a hermetic inner circle. Symbols round the building and
 // grounds carry readable cards; a cipher over the stage door leads to the Chamber of Reflection and the eighth find.
 const LODGE=[
  {id:'pillars',title:'The Two Pillars',at:[-3.65,1.2,9.6],bare:true,
   text:'Two bronze pillars stand at the porch, as they stand in every lodge of the Order. The left is lettered B, the right J: strength, and establishment.\n\nOne carries a globe of the heavens, the other a globe of the earth.\n\nThe space between them is the threshold. The Order swore that whatever crosses it is weighed, and that the scales are kept inside.'},
  {id:'compasses',title:'The Square and Compasses',at:[0,1.2,9.7],bare:true,
   text:'Over the portal: the compasses, which draw the circle a man must keep within, laid across the square, which tries his work.\n\nInitiates were told the letter between them stood for Geometry.\n\nThe Attendant, asked once, said it stood for Guests.'},
  {id:'planets',title:'The Seven Planets',at:[3.65,1.2,9.6],bare:true,
   text:'Seven medallions along the cornice: Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn. Gold, silver, quicksilver, copper, iron, tin, lead.\n\nThe old hermetic teaching: every soul comes down to earth through the seven spheres, taking a metal from each, and must climb back up through them to get home.\n\nSeven guests had tickets. Seven tokens were struck, one in each metal.'},
  {id:'pavement',title:'The Mosaic Pavement',at:[1.4,.06,5.3],face:0,flat:true,
   text:'Black and white squares, as in every lodge: day and night, light and dark, the living and the other guests.\n\nThe Order taught that you walk this floor all your life and never step off it.\n\nCount the rows from the door to the arches. There are eight.'},
  {id:'tracing',title:'The Tracing Board',at:[-1.65,1.2,4.75],bare:true,
   text:'A painted board for teaching the newly made: the two pillars, a ladder of seven rungs climbing to a star, the sun and the moon on either side of the Eye.\n\nAlong the bottom runs the Order\'s cipher key, the old pigpen grid that masons scratched in the margins of their books.\n\nSomeone has gone over the key in pencil, many times.'},
  {id:'stair',title:'The Winding Stair',at:[-2.24,.3,6.75],face:0,flat:true,
   text:'Eleven steps. The old lodges counted three, then five, then seven, and the Order added them wrong on purpose.\n\nFellows climbed to the middle chamber to be paid their wages.\n\nThe balcony is the middle chamber. Wages were paid in crescent tokens.'},
  {id:'eye',title:'The Eye in the Lantern',at:[0,1,.4],bare:true,
   text:'Look up. In the lantern of the dome, the Eye in its triangle, ringed by the twelve signs of the zodiac.\n\nThe builders set it so that from one seat in the house the Eye looks straight back at you: Row H, Seat 8.\n\nThere is no Row H down here.'},
  {id:'cipher',title:'Over the Stage Door',at:[0,1.2,-9.3],bare:true,
   text:'Carved over the stage door in the Order\'s cipher: angles, boxes and dots, in two lines.\n\nThe key hangs in the lobby, on the tracing board.'},
  {id:'chamber',title:'The Chamber of Reflection',at:[-6,1.2,-12.4],bare:true,
   text:'A small black room where a candidate waited alone before he was made, as in the old Rosicrucian rites: a skull, an hourglass, bread, salt, sulphur, quicksilver, a cockerel on the wall, and one word.\n\nV.I.T.R.I.O.L. Visit the interior of the earth; by setting it right you will find the hidden stone.\n\nCandidates wrote their last testament here. Eight are on file for the night of the Moon Exposition.'},
  {id:'emerald',title:'The Emerald Tablet',at:[-9.8,1.2,-10.3],bare:true,
   text:'On the needle in the Order\'s garden, the oldest words of the hermetic art: that which is below is as that which is above, and that which is above is as that which is below, to work the miracle of the one thing.\n\nCut more roughly underneath, in a later hand:\n\nTHE GUESTS WENT UP. SOMETHING CAME DOWN.'},
 ];
 const STONE={id:'stone',title:'The Stone',
  text:'A red stone, warm as a hand, hidden behind the skull.\n\nThe alchemists called it the eighth thing: not a metal, but what the seven metals become when the Great Work is finished.\n\nThe Order did the Work with guests instead of metals. Seven climbed up through the spheres, one for each token.\n\nThis is what was left in the eighth seat. It is still warm.'};
 const PLANET={tower:'Saturn, in lead',balcony:'the Sun, in gold',booth:'Mercury, in quicksilver',eastbox:'Jupiter, in tin',stage:'Venus, in copper',fly:'the Moon, in silver',rowh:'Mars, in iron'};

 (async()=>{
  const S=await wait(()=>window.breakThyRuleShowroom);
  await wait(()=>S.getState?.().district?.models?.temple==='model');
  const site=await wait(()=>S.garden().district.breaker?.site('temple')?.scene&&S.garden().district.breaker.site('temple'));
  const T=window.THREE,district=S.garden().district,root=district.root;
  const L=(district.layout?.landmarks||[]).find(l=>l.id==='temple')||{x:-12,z:-43,w:16,d:16,h:7};
  const CX=L.x,CZ=L.z;
  const G=new T.Group();G.name='Look shrine';G.position.set(CX,0,CZ);root.add(G);
  const still=new T.Group();still.name='Look shrine (static)';G.add(still);
  const live=new T.Group();live.name='Look shrine (live)';G.add(live);let inner=null,yardGroup=null;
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
  const oldInside=w=>Math.abs(w[0]-CX)<7.65&&Math.abs(w[1]-CZ)<7.65&&!w.shrine&&!w.extra;
  if(district.dropWalls)st.removed+=district.dropWalls(oldInside);
  else for(let i=district.walls.length-1;i>=0;i--)if(oldInside(district.walls[i])){district.walls.splice(i,1);st.removed++;}
  // the old roof (a height field shaped like the old dome) gives way to a flat roof round the new drum
  for(let i=district.surfaces.length-1;i>=0;i--)if(district.surfaces[i].id==='temple'){district.surfaces.splice(i,1);st.removed++;}
  const wall=(x,z,w,d,top)=>{const e=[CX+x,CZ+z,w,d,top];e.shrine=true;e.extra=true;district.walls.push(e);st.walls++;return e;};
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
    // a mosque lamp: a ribbed cap, eight slim bars round the lit glass, a dished foot with a drop
    const gilt=[new T.LatheGeometry([[0,.14],[.03,.12],[.04,.08],[.1,.05],[.17,-.02],[.18,-.05],[.15,-.05]].map(([r,y])=>new T.Vector2(r,y)),16),new T.LatheGeometry([[.13,-.36],[.16,-.36],[.15,-.4],[.07,-.46],[.03,-.49],[.035,-.53],[0,-.57]].map(([r,y])=>new T.Vector2(r,y)),16)];
    for(let k=0;k<8;k++){const a=k*Math.PI/4;gilt.push(new T.CylinderGeometry(.007,.007,.33,5).translate(Math.cos(a)*.152,-.205,Math.sin(a)*.152));}gilt.push(new T.TorusGeometry(.153,.008,5,20).rotateX(Math.PI/2).translate(0,-.2,0));
    for(const g of gilt)put(g,mat.gold,0,0,0,0,l);
    const glow=put(new T.LatheGeometry([[.06,-.05],[.11,-.12],[.128,-.22],[.1,-.32],[.05,-.37]].map(([r,y])=>new T.Vector2(r,y)),16),mat.lamp,0,0,0,0,l);glow.raycast=()=>{};window.mergeStaticMeshes?.(T,l);}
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
   let attendant=null,counted=false;const LM=window.edenLookModels,LMM={velvet:mat.velvet,iron:mat.iron,wood:mat.wood,gold:mat.gold,lamp:mat.lamp,marble:mat.cream};
   wall(6.25,5.62,1.5,.5,1.06);wall(5.5,6.7,.12,2.1,2.6);
   if(LM){const b=LM.booth(T,LMM);b.position.set(6.25,0,5.62);still.add(b);box(mat.wood,5.5,1.3,6.7,.1,2.6,2.1);
    // the Attendant behind his counter, counting (a post keeps players from walking through him)
    attendant=LM.attendant(T,LMM);attendant.group.position.set(6.2,0,6.42);attendant.group.rotation.y=Math.PI;live.add(attendant.group);wall(6.2,6.42,.5,.4,1.8);}
   else{box(mat.wood,6.25,.53,5.62,1.5,1.06,.5);box(mat.cream,6.25,1.08,5.62,1.62,.05,.62);box(mat.wood,5.5,1.3,6.7,.1,2.6,2.1);box(mat.lattice,6.6,2.35,5.42,2.2,.5,.04).userData.keepSeparate=true;}
   // the house: 84 seats in six rows, an aisle down the middle (seven seats each side of it)
   {const rows=[2.6,1.6,.6,-.4,-1.4,-2.4],xs=[];for(let i=0;i<7;i++){xs.push(1.0+i*.6);xs.push(-1.0-i*.6);}
    const n=rows.length*xs.length,o=new T.Object3D();
    if(LM){// shaped seats: velvet cushion and back, cast-iron scrolled standards, wooden arms (one draw per material)
     for(const {geo,mat:m} of LM.seat(T,LMM)){const im=new T.InstancedMesh(geo,m,n);let k=0;for(const z of rows)for(const x of xs){o.position.set(x,.055,z);o.updateMatrix();im.setMatrixAt(k++,o.matrix);}im.name='Look shrine seats';im.castShadow=false;im.receiveShadow=true;G.add(im);}}
    else{const seat=new T.InstancedMesh(new T.BoxGeometry(.5,.12,.48),mat.velvet,n),back=new T.InstancedMesh(new T.BoxGeometry(.5,.62,.1),mat.velvet,n),leg=new T.InstancedMesh(new T.BoxGeometry(.46,.36,.06),mat.iron,n);
     let k=0;for(const z of rows)for(const x of xs){o.position.set(x,.45,z);o.updateMatrix();seat.setMatrixAt(k,o.matrix);o.position.set(x,.72,z+.25);o.rotation.x=-.12;o.updateMatrix();back.setMatrixAt(k,o.matrix);o.rotation.x=0;o.position.set(x,.2,z);o.updateMatrix();leg.setMatrixAt(k,o.matrix);k++;}
     for(const im of [seat,back,leg]){im.name='Look shrine seats';G.add(im);}}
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
   let crystal=null;
   if(LM){const c=LM.chandelier(T,LMM);chand.add(c.group);crystal=c.crystal;}
   else{put(new T.CylinderGeometry(.015,.015,1.5,4),mat.iron,0,.75,0,0,chand);
   for(const [r,y,n] of [[1.55,0,28],[.95,.35,18],[.45,.62,10]]){put(new T.TorusGeometry(r,.045,6,48),mat.gold,0,y,0,0,chand).rotation.x=Math.PI/2;
    for(let i=0;i<n;i++){const a=i*Math.PI*2/n;const b=put(new T.SphereGeometry(.055,8,6),mat.lamp,Math.cos(a)*r,y+.07,Math.sin(a)*r,0,chand);b.raycast=()=>{};
     if(i%2===0){const s=put(new T.CylinderGeometry(.008,.008,.5,3),mat.glass,Math.cos(a)*r,y-.25,Math.sin(a)*r,0,chand);s.raycast=()=>{};}}}
   put(lathe([[.02,-.6],[.3,-.45],[.5,-.2],[.55,0]],1,1,16),mat.gold,0,0,0,0,chand);}
   // the chandelier's warm light: a lamp in the look's own materials (edenLookModels.lamps, slot 1), not a PointLight
   const light={intensity:0};
   const fill={intensity:0};// the fill light went in the performance pass (each light costs every lit shader)

   // ---- the readables and the tokens
   st.step='lore';
   const plaqueTex=(p)=>canvas(512,320,(g,w,h)=>{g.fillStyle=p.flat?'#e7dcc3':'#2b2118';g.fillRect(0,0,w,h);g.strokeStyle=p.flat?'#8b6f45':'#b18a45';g.lineWidth=10;g.strokeRect(12,12,w-24,h-24);
    g.fillStyle=p.flat?'#3a2a1a':'#e9d4a0';g.textAlign='center';g.font='bold 34px Georgia';g.fillText(p.title.toUpperCase().slice(0,26),w/2,80);g.font='22px Georgia';
    const words=p.text.replace(/\n+/g,' ').split(' ');let line='',y=130;for(const wd of words){if((line+wd).length>34){g.fillText(line,w/2,y);y+=30;line='';if(y>h-30)break;}line+=wd+' ';}if(y<=h-30)g.fillText(line,w/2,y);});
   const readables=[];
   function addPlaque(p,visible=true){const mesh=p.bare?new T.Object3D():new T.Mesh(new T.PlaneGeometry(p.flat?.42:.85,p.flat?.28:.55),new T.MeshStandardMaterial({map:plaqueTex(p),roughness:.6,emissive:0xffffff,emissiveIntensity:.06,alphaTest:1e-4}));
    mesh.position.set(...p.at);if(p.flat){mesh.rotation.x=-Math.PI/2;mesh.rotation.z=-p.face;mesh.position.y+=.012;}else mesh.rotation.y=p.face;mesh.name='Look shrine plaque: '+p.id;mesh.visible=visible;live.add(mesh);
    const r={p,mesh,pos:new T.Vector3(CX+p.at[0],p.at[1],CZ+p.at[2])};readables.push(r);return r;}
   PLAQUES.forEach(p=>addPlaque(p));const finale=addPlaque(FINALE,false);
   const saved=(()=>{try{return new Set(JSON.parse(localStorage.getItem(KEY)||'[]'));}catch{return new Set();}})();
   const tokenGeo=new T.TorusGeometry(.17,.05,8,20,Math.PI*1.35),tokenMat=M({color:0xe4c070,metalness:.9,roughness:.25,emissive:0xffb44a,emissiveIntensity:.9,alphaTest:1e-4});
   const tokens=TOKENS.map(t=>{const m=new T.Mesh(tokenGeo,tokenMat);m.position.set(...t.at);m.name='Look shrine token: '+t.id;m.visible=!saved.has(t.id);live.add(m);
    const halo=new T.Mesh(new T.SphereGeometry(.32,12,8),new T.MeshBasicMaterial({color:0xffc56a,transparent:true,opacity:.12,depthWrite:false}));halo.raycast=()=>{};m.add(halo);
    return {t,m,pos:new T.Vector3(CX+t.at[0],t.at[1],CZ+t.at[2])};});
   st.found=[...saved];
   const count=()=>TOKENS.filter(t=>saved.has(t.id)).length;
   // ================= THE LODGE =================
   st.step='lodge';
   const MA=o=>M({alphaTest:1e-4,...o});
   const decal=(tex,w,h,x,y,z,ry=0,{rx=0,glow=.15,parent=live,cut=.4}={})=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),MA({map:tex,alphaTest:cut,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:glow,roughness:.5,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');m.raycast=()=>{};parent.add(m);return m;};
   const GOLD='#d6ad5c';
   function compasses(g,w,col=GOLD){g.strokeStyle=col;g.fillStyle=col;g.lineCap='round';g.lineWidth=w*.055;
    g.beginPath();g.moveTo(w*.2,w*.8);g.lineTo(w*.5,w*.12);g.lineTo(w*.8,w*.8);g.stroke();g.beginPath();g.arc(w*.5,w*.12,w*.045,0,7);g.fill();
    g.lineWidth=w*.07;g.beginPath();g.moveTo(w*.14,w*.5);g.lineTo(w*.5,w*.9);g.lineTo(w*.86,w*.5);g.stroke();
    g.font='bold '+Math.round(w*.24)+'px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText('G',w*.5,w*.56);}
   function drawEye(g,w,col=GOLD){g.strokeStyle=col;g.fillStyle=col;g.lineWidth=w*.012;
    for(let i=0;i<32;i++){const a=i*Math.PI/16;g.beginPath();g.moveTo(w/2+Math.cos(a)*w*.3,w*.56+Math.sin(a)*w*.3);g.lineTo(w/2+Math.cos(a)*w*.49,w*.56+Math.sin(a)*w*.49);g.stroke();}
    g.lineWidth=w*.03;g.beginPath();g.moveTo(w*.5,w*.2);g.lineTo(w*.2,w*.74);g.lineTo(w*.8,w*.74);g.closePath();g.stroke();
    g.beginPath();g.moveTo(w*.36,w*.58);g.quadraticCurveTo(w*.5,w*.44,w*.64,w*.58);g.quadraticCurveTo(w*.5,w*.7,w*.36,w*.58);g.stroke();g.beginPath();g.arc(w*.5,w*.58,w*.045,0,7);g.fill();}
   function pigpen(g,ch,x,y,s){const i=ch.charCodeAt(0)-65;if(i<0||i>25)return;g.beginPath();
    if(i<18){const k=i%9,r=Math.floor(k/3),c=k%3;if(c<2){g.moveTo(x+s,y);g.lineTo(x+s,y+s);}if(c>0){g.moveTo(x,y);g.lineTo(x,y+s);}if(r<2){g.moveTo(x,y+s);g.lineTo(x+s,y+s);}if(r>0){g.moveTo(x,y);g.lineTo(x+s,y);}
     g.stroke();if(i>=9){g.beginPath();g.arc(x+s/2,y+s/2,s*.09,0,7);g.fill();}}
    else{const k=(i-18)%4,cx=x+s/2,cy=y+s/2;if(k===0){g.moveTo(x,y);g.lineTo(cx,y+s);g.lineTo(x+s,y);}if(k===1){g.moveTo(x,y);g.lineTo(x+s,cy);g.lineTo(x,y+s);}if(k===2){g.moveTo(x+s,y);g.lineTo(x,cy);g.lineTo(x+s,y+s);}if(k===3){g.moveTo(x,y+s);g.lineTo(cx,y);g.lineTo(x+s,y+s);}
     g.stroke();if(i>=22){const d=[[cx,y+s*.3],[x+s*.3,cy],[x+s*.7,cy],[cx,y+s*.7]][k];g.beginPath();g.arc(d[0],d[1],s*.09,0,7);g.fill();}}}
   // the cipher key as masons drew it: two grids and two crosses with the letters in their places
   function pigKey(g,x,y,s){g.font='bold '+Math.round(s*.22)+'px Georgia';g.textAlign='center';g.textBaseline='middle';const c=s/3;
    for(const [n,ox] of [[0,0],[9,s*1.2]]){for(const k of [1,2]){g.beginPath();g.moveTo(x+ox+k*c,y);g.lineTo(x+ox+k*c,y+s);g.moveTo(x+ox,y+k*c);g.lineTo(x+ox+s,y+k*c);g.stroke();}
     for(let k=0;k<9;k++){const px=x+ox+(k%3+.5)*c,py=y+(Math.floor(k/3)+.5)*c;g.fillText(String.fromCharCode(65+n+k),px-(n?c*.18:0),py);if(n){g.beginPath();g.arc(px+c*.22,py,s*.025,0,7);g.fill();}}}
    for(const [n,ox] of [[18,s*2.4],[22,s*3.6]]){g.beginPath();g.moveTo(x+ox,y);g.lineTo(x+ox+s,y+s);g.moveTo(x+ox+s,y);g.lineTo(x+ox,y+s);g.stroke();
     [[.5,.18],[.18,.5],[.82,.5],[.5,.82]].forEach(([u,v],k)=>{g.fillText(String.fromCharCode(65+n+k),x+ox+u*s,y+v*s);if(n===22){g.beginPath();g.arc(x+ox+u*s+(k===1?s*.1:k===2?-s*.1:0),y+v*s+(k===0?s*.1:k===3?-s*.1:0)+(k===1||k===2?0:0),s*.022,0,7);g.fill();}});}}
   // 1. the two pillars at the porch, with their globes and letters
   const bronze=MA({color:0x6e4b2a,metalness:.85,roughness:.42,name:'lodge bronze'});
   const celestial=canvas(512,256,(g,w,h)=>{g.fillStyle='#14284a';g.fillRect(0,0,w,h);g.fillStyle='#e8cf8a';for(let i=0;i<180;i++){star(g,(i*331)%w,(i*97)%h,1.5+(i%4));g.fill();}g.strokeStyle='#d6ad5c';g.lineWidth=3;g.beginPath();for(let x=0;x<=w;x+=8)g.lineTo(x,h/2+Math.sin(x/w*Math.PI*2)*h*.2);g.stroke();});
   const terrestrial=canvas(512,256,(g,w,h)=>{g.fillStyle='#2d4d5a';g.fillRect(0,0,w,h);g.fillStyle='#8f7a4c';for(let i=0;i<14;i++){g.beginPath();g.ellipse((i*173)%w,(i*71)%h,30+(i%5)*14,18+(i%3)*12,i,0,7);g.fill();}g.strokeStyle='rgba(230,210,160,.5)';for(let x=0;x<w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}});
   for(const side of [-1,1]){const x=side*3.65,z=8.9;
    box(mat.cream,x,.3,z,.82,.6,.82);box(bronze,x,.66,z,.62,.12,.62);put(new T.CylinderGeometry(.25,.28,3.6,20),bronze,x,2.52,z);
    if(LM){const c=LM.capital(T,{bronze});c.position.set(x,4.3,z);still.add(c);}else put(lathe([[.26,0],[.38,.25],[.42,.45],[.3,.6]],1,1,16),bronze,x,4.3,z);put(new T.SphereGeometry(.3,16,12),bronze,x,5.1,z);
    const globe=put(new T.SphereGeometry(.34,24,16),MA({map:side<0?celestial:terrestrial,metalness:.3,roughness:.5,emissive:0xffffff,emissiveMap:side<0?celestial:terrestrial,emissiveIntensity:.08}),x,5.62,z);globe.userData.keepSeparate=true;live.add(globe);
    if(side<0){const ring=put(new T.TorusGeometry(.42,.018,6,40),bronze,x,5.62,z);ring.rotation.x=1.1;}
    wall(x,z,.82,.82,6);
    decal(canvas(128,128,(g)=>{g.fillStyle='#2a1f15';g.fillRect(0,0,128,128);g.fillStyle=GOLD;g.font='bold 92px Georgia';g.textAlign='center';g.textBaseline='middle';g.fillText(side<0?'B':'J',64,70);}),.44,.44,x,.32,z+.42,0,{cut:0,glow:.12});}
   // 2. the square and compasses over the portal; 3. the seven planets along the cornice
   decal(canvas(512,512,(g,w)=>compasses(g,w)),1.0,1.0,0,6.7,8.33,0,{glow:.35});
   ['☉','☽','☿','♀','♂','♃','♄'].forEach((p,i)=>{decal(canvas(128,128,(g,w)=>{g.fillStyle=GOLD;g.beginPath();g.arc(64,64,60,0,7);g.fill();g.strokeStyle='#5a3f1c';g.lineWidth=5;g.beginPath();g.arc(64,64,50,0,7);g.stroke();g.fillStyle='#3a2a14';g.font='bold 70px Georgia, serif';g.textAlign='center';g.textBaseline='middle';g.fillText(p,64,68);}),.6,.6,-4.8+i*1.6,8.55,8.33,0,{glow:.3});});
   // 4. the mosaic pavement in the lobby
   {const t=canvas(128,128,(g)=>{g.fillStyle='#e9e0cc';g.fillRect(0,0,128,128);g.fillStyle='#161210';g.fillRect(0,0,64,64);g.fillRect(64,64,64,64);});t.repeat.set(15.4/1.1,3.2/1.1);
    const f=new T.Mesh(new T.PlaneGeometry(15.4,3.2),MA({map:t,roughness:.35,name:'lodge pavement'}));f.rotation.x=-Math.PI/2;f.position.set(0,.054,6.08);f.receiveShadow=true;f.raycast=()=>{};live.add(f);
    box(mat.gold,0,.056,4.5,15.4,.01,.06);}
   // 5. the tracing board on the lobby side of the arches, with the cipher key along its foot
   {const t=canvas(512,768,(g,w,h)=>{g.fillStyle='#16233d';g.fillRect(0,0,w,h);g.strokeStyle=GOLD;g.fillStyle=GOLD;g.lineWidth=8;g.strokeRect(10,10,w-20,h-20);
     g.save();g.translate(w/2-60,60);drawEye(g,120);g.restore();g.beginPath();g.arc(80,110,34,0,7);g.fill();g.fillStyle='#16233d';g.beginPath();g.arc(w-80+12,104,30,0,7);g.fill();g.fillStyle=GOLD;g.beginPath();g.arc(w-80,110,34,-1.2,1.2,true);g.arc(w-80+14,106,28,1.3,-1.3,false);g.fill();
     for(const x of [90,w-90]){g.fillRect(x-22,250,44,250);g.beginPath();g.arc(x,236,26,0,7);g.fill();}g.font='bold 30px Georgia';g.textAlign='center';g.fillStyle='#16233d';g.fillText('B',90,390);g.fillText('J',w-90,390);g.fillStyle=GOLD;
     g.lineWidth=5;g.beginPath();g.moveTo(w/2-34,500);g.lineTo(w/2-20,200);g.moveTo(w/2+34,500);g.lineTo(w/2+20,200);for(let i=0;i<7;i++){const y=470-i*42;g.moveTo(w/2-32+i*2,y);g.lineTo(w/2+32-i*2,y);}g.stroke();star(g,w/2,175,20);g.fill();
     for(let i=0;i<8;i++)for(let j=0;j<3;j++)if((i+j)%2){g.fillRect(40+i*54,520+j*22,54,22);}g.strokeRect(40,520,432,66);
     g.lineWidth=3;pigKey(g,34,616,88);});
    box(mat.gold,-1.65,1.45,4.465,1.1,1.55,.03);decal(t,1.0,1.45,-1.65,1.45,4.49,0,{cut:0,glow:.18});}
   // 6. the Eye in the lantern of the dome, ringed by the zodiac
   decal(canvas(512,512,(g,w)=>drawEye(g,w,'#f2d48a')),1.7,1.7,0,10.38,0,0,{rx:Math.PI/2,glow:.7});
   {const t=canvas(2048,128,(g,w,h)=>{g.fillStyle='#0f1d33';g.fillRect(0,0,w,h);g.strokeStyle=GOLD;g.lineWidth=4;g.strokeRect(0,6,w,h-12);g.fillStyle='#e9c779';g.font='70px Georgia, serif';g.textAlign='center';g.textBaseline='middle';
     '♈♉♊♋♌♍♎♏♐♑♒♓'.split('').forEach((c,i)=>{g.fillText(c,(i+.5)*w/12,h/2+4);star(g,(i+1)*w/12,h/2,8);g.fill();});});
    const band=new T.Mesh(new T.CylinderGeometry(3.55,3.55,.55,48,1,true),MA({map:t,side:T.BackSide,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.3,roughness:.6}));band.position.set(0,7.25,0);band.raycast=()=>{};live.add(band);}
   // 7. the cipher over the stage door, outside: SEEK THE STONE / BEHIND THE SKULL
   {const t=canvas(1024,320,(g,w,h)=>{g.fillStyle='#cdbb98';g.fillRect(0,0,w,h);g.strokeStyle='#5a4630';g.lineWidth=10;g.strokeRect(8,8,w-16,h-16);g.strokeStyle='#2a1e12';g.fillStyle='#2a1e12';g.lineWidth=6;g.lineCap='square';
     ['SEEK THE STONE','BEHIND THE SKULL'].forEach((line,row)=>{const s=46,gap=14,wg=34;let width=0;for(const ch of line)width+=ch===' '?wg:s+gap;let x=(w-width)/2;for(const ch of line){if(ch===' '){x+=wg;continue;}pigpen(g,ch,x,48+row*130,s);x+=s+gap;}});});
    decal(t,3.4,1.06,0,5.15,-8.31,Math.PI,{cut:0,glow:.1});}
   // 8. the Chamber of Reflection in the garden behind, and 9. the hermetic needle beside the path
   {const cx=-6,cz=-13,black=MA({color:0x0b0a09,roughness:1,name:'lodge black'}),bone=MA({color:0xd9ccb0,roughness:.7}),wax=MA({color:0xe8dcc0,roughness:.6});
    const W2=(x,z,w,d,h=3.2)=>{box(mat.stucco,cx+x,h/2,cz+z,w,h,d);wall(cx+x,cz+z,w,d,h);};
    W2(0,-2.1,4.4,.3);W2(-2.05,0,.3,4.4);W2(2.05,0,.3,4.4);W2(-1.4,2.05,1.6,.3);W2(1.4,2.05,1.6,.3);box(mat.stucco,cx,2.75,cz+2.05,1.2,.9,.3);
    voussoirs(still,cx,2.0,.6,.82,.3,cz+2.2,0,9);box(mat.tile,cx,3.0,cz+2.21,4.4,.3,.04);
    for(const [x,z,w,d] of [[0,-1.93,3.8,.04],[-1.88,0,.04,3.8],[1.88,0,.04,3.8],[-1.28,1.88,1.25,.04],[1.28,1.88,1.25,.04]])box(black,cx+x,1.5,cz+z,w,3,d);
    box(black,cx,.03,cz,3.8,.02,3.8);box(black,cx,3.12,cz,3.8,.04,3.8);box(mat.cream,cx,3.3,cz,4.7,.2,4.7);surface(cx-2.35,cx+2.35,cz-2.35,cz+2.35,3.4,.3);
    put(lathe(ONION,1.1,1.7,14),mat.dome,cx,3.4,cz);crescent(still,cx,5.0,cz,.55);
    // inside: the table with the skull, the hourglass, bread, the three dishes and a candle; the wall with the word
    box(mat.wood,cx,.4,cz-1.45,2.6,.8,.7);wall(cx,cz-1.45,2.6,.7,.8);
    if(LM){const at=(o,x,z,ry=0)=>{o.position.set(cx+x,.8,cz+z);o.rotation.y=ry;live.add(o);return o;};
     at(LM.skull(T,LMM),-.35,-1.3,.15);at(LM.hourglass(T,LMM),.35,-1.35);at(LM.candle(T,LMM),.9,-1.4);
     // bread on a board, and the three dishes: salt, sulphur, quicksilver
     box(mat.wood,cx-.85,.81,cz-1.3,.34,.02,.2);{const loaf=put(new T.SphereGeometry(.09,14,10),MA({color:0xb8874e,roughness:.9}),cx-.85,.86,cz-1.3);loaf.scale.set(1.5,.6,.8);}
     [[0xf2f0ea,-.2,0],[0xd8c23a,.05,0],[0xb9bec4,.6,.9]].forEach(([c,x,mt])=>at(LM.dish(T,LMM,MA({color:c,roughness:mt?.15:.8,metalness:mt})),x,-1.15));}
    else{const skull=new T.Group();skull.position.set(cx-.35,.8,cz-1.3);live.add(skull);
    put(new T.SphereGeometry(.13,16,12),bone,0,.15,0,0,skull).scale.set(1,.95,1.15);put(new T.BoxGeometry(.13,.07,.11),bone,0,.05,.06,0,skull);
    for(const s of [-1,1])put(new T.SphereGeometry(.033,8,6),black,s*.048,.16,.125,0,skull);put(new T.ConeGeometry(.02,.04,3),black,0,.11,.14,0,skull).rotation.x=Math.PI;
    const glass=MA({color:0xcfe2e8,roughness:.1,metalness:.2});put(new T.ConeGeometry(.08,.16,12),glass,cx+.35,.98,cz-1.35).rotation.x=Math.PI;put(new T.ConeGeometry(.08,.16,12),glass,cx+.35,.88,cz-1.35);box(mat.wood,cx+.35,1.07,cz-1.35,.2,.02,.2);box(mat.wood,cx+.35,.81,cz-1.35,.2,.02,.2);
    box(MA({color:0xb8874e,roughness:.9}),cx-.85,.86,cz-1.3,.26,.1,.13);
    [[0xf2f0ea,-.2],[0xd8c23a,.05],[0xb9bec4,.6]].forEach(([c,x])=>{put(new T.CylinderGeometry(.07,.05,.04,12),mat.wood,cx+x,.82,cz-1.15);put(new T.CylinderGeometry(.055,.055,.02,12),MA({color:c,roughness:.4,metalness:c===0xb9bec4?.9:0}),cx+x,.845,cz-1.15);});
    put(new T.CylinderGeometry(.03,.03,.22,10),wax,cx+.9,.91,cz-1.4);{const fl=put(new T.SphereGeometry(.025,8,6),mat.lamp,cx+.9,1.05,cz-1.4);fl.scale.y=1.8;live.add(fl);}}
    decal(canvas(512,256,(g,w,h)=>{g.fillStyle='#0b0a09';g.fillRect(0,0,w,h);g.fillStyle='#e9e2d0';g.font='bold 44px Georgia';g.textAlign='center';g.fillText('V.I.T.R.I.O.L.',w/2,64);g.font='italic 18px Georgia';g.fillText('Visita Interiora Terrae Rectificando Invenies Occultum Lapidem',w/2,100);
     g.strokeStyle='#e9e2d0';g.lineWidth=4;g.beginPath();g.ellipse(w/2,180,44,30,0,0,7);g.moveTo(w/2+40,165);g.quadraticCurveTo(w/2+60,130,w/2+52,112);g.moveTo(w/2-40,172);g.quadraticCurveTo(w/2-90,130,w/2-70,200);g.moveTo(w/2-44,168);g.quadraticCurveTo(w/2-100,150,w/2-80,215);g.stroke();
     g.beginPath();g.arc(w/2+56,104,12,0,7);g.stroke();g.fillStyle='#a8322a';g.beginPath();g.moveTo(w/2+48,94);g.lineTo(w/2+54,80);g.lineTo(w/2+60,92);g.lineTo(w/2+66,82);g.lineTo(w/2+66,96);g.fill();g.fillStyle='#e9e2d0';g.beginPath();g.moveTo(w/2+68,104);g.lineTo(w/2+80,108);g.lineTo(w/2+68,110);g.fill();
     g.beginPath();g.moveTo(w/2-10,208);g.lineTo(w/2-14,240);g.moveTo(w/2+12,208);g.lineTo(w/2+14,240);g.stroke();}),2.8,1.4,cx,1.95,cz-1.9,0,{cut:0,glow:.25});
    // the needle: a small obelisk with the Emerald Tablet cut in it
    const nx=-9.8,nz=-11.2;box(mat.cream,nx,.2,nz,1.1,.4,1.1);put(new T.CylinderGeometry(.2,.36,3.2,4),mat.cream,nx,2.0,nz).rotation.y=Math.PI/4;put(new T.ConeGeometry(.2,.35,4),mat.gold,nx,3.77,nz).rotation.y=Math.PI/4;wall(nx,nz,1.1,1.1,4);
    decal(canvas(128,512,(g,w,h)=>{g.fillStyle='rgba(0,0,0,0)';g.clearRect(0,0,w,h);g.fillStyle='#3d3020';g.font='bold 15px Georgia';g.textAlign='center';['AS ABOVE','SO','BELOW','·','AS','BELOW','SO','ABOVE','·','☿'].forEach((s,i)=>g.fillText(s,w/2,40+i*46));}),.36,1.45,nx,1.9,nz+.31,0,{glow:.05});}
   // the eighth find: the Stone, behind the skull
   const stoneMat=MA({color:0x9c1c16,emissive:0xff3a1a,emissiveIntensity:.6,roughness:.3,metalness:.1});
   const stone={m:put(new T.IcosahedronGeometry(.075,1),stoneMat,-6.35,.88,-14.6),pos:new T.Vector3(CX-6.35,.88,CZ-14.6)};live.add(stone.m);stone.m.visible=!saved.has('stone');
   LODGE.forEach(p=>addPlaque(p));

   // ---- a small reader and prompt (the game's own E handler stays in charge everywhere else)
   const css=document.createElement('style');css.textContent=`
#shrine-prompt{position:fixed;left:50%;bottom:21%;transform:translateX(-50%);z-index:40;padding:9px 16px;border-radius:999px;background:rgba(18,13,9,.82);color:#f1dfb6;font:600 14px/1.2 Georgia,serif;letter-spacing:.04em;border:1px solid rgba(214,177,108,.55);cursor:pointer;display:none}
#shrine-prompt{transition:bottom .2s}body:has(#btr-caption.on) #shrine-prompt{bottom:calc(17% + 78px)} /* clear of a spoken line */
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
   function show(r){open=r;card.querySelector('h3').textContent=r.p.title;card.querySelector('p').textContent=r.p.text;card.querySelector('small').textContent=(fine?'E or Esc to close':'Tap to close')+' · Crescent tokens '+count()+'/7';card.style.display='block';}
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
   // shared with eden-look-lore.js: the other landmarks register their cards and relics with this reader
   const relics=[];
   api.register=(p,pos)=>{readables.push({p,mesh:new T.Object3D(),pos:new T.Vector3(...pos)});return true;};
   api.relic=def=>{const r={...def,pos:new T.Vector3(...def.pos)};r.mesh.visible=!saved.has('relic:'+def.id);relics.push(r);return r.mesh.visible;};
   api.relicCount=()=>[relics.filter(r=>saved.has('relic:'+r.id)).length,relics.length];api.say=(t,ms)=>say(t,ms);api.show=(p,pos)=>show({p,pos:new T.Vector3(...pos)});
   api.reset=()=>{saved.clear();save();tokens.forEach(k=>k.m.visible=true);stone.m.visible=true;relics.forEach(r=>r.mesh.visible=true);setFinale(false,true);return 'reset';};
   api.grantAll=()=>{TOKENS.forEach(t=>saved.add(t.id));save();tokens.forEach(k=>k.m.visible=false);setFinale(true);return 'granted';};
   if(count()>=TOKENS.length)setFinale(true,true);

   // ---- per frame: tokens spin and are picked up, the nearest readable is offered, the lights follow night and finale
   const clock=new T.Clock();
   (function tick(){requestAnimationFrame(tick);try{frame();}catch(e){if(!st.tickError){st.tickError=String(e?.stack||e).slice(0,300);console.warn('look shrine tick',e);}}})();
   function frame(){const dt=Math.min(.1,clock.getDelta()),t=clock.elapsedTime,p=eye();if(!p)return;st.f=+finaleT.toFixed(2);
    const near=Math.hypot(p.x-CX,p.z-CZ)<40,n=night();
    live.visible=near&&!st.wrecked;if(inner)inner.visible=Math.abs(p.x-CX)<10&&Math.abs(p.z-CZ)<10;
    for(const k of tokens){if(!k.m.visible||st.wrecked)continue;k.m.rotation.y=t*1.6;k.m.position.y=k.t.at[1]+Math.sin(t*2+k.pos.x)*.06;
     const feet=p.y-1.75;if(Math.hypot(p.x-k.pos.x,p.z-k.pos.z)<1.1&&Math.abs(feet-(k.t.at[1]-.4))<1.5){k.m.visible=false;saved.add(k.t.id);save();
      const n=count();say(n<TOKENS.length?'The token of '+PLANET[k.t.id]+' · '+n+'/7':'Seven metals, seven spheres, seven guests. Listen: the curtain is rising.',4600);
      if(n>=TOKENS.length)setTimeout(()=>setFinale(true),1200);}}
    for(const r of relics){if(!r.mesh.visible)continue;r.mesh.rotation.y=t*1.2;if(Math.hypot(p.x-r.pos.x,p.z-r.pos.z)<1.2&&Math.abs(p.y-1.75-(r.pos.y-.6))<1.5){r.mesh.visible=false;saved.add('relic:'+r.id);save();show({p:r.p,pos:r.pos});r.onPick?.(...api.relicCount());}}
    if(stone.m.visible){stone.m.rotation.y=t*.7;stoneMat.emissiveIntensity=.45+Math.sin(t*1.7)*.2;if(Math.hypot(p.x-stone.pos.x,p.z-stone.pos.z)<1.2&&Math.abs(p.y-1.75-.5)<1.5){stone.m.visible=false;saved.add('stone');save();show({p:STONE,pos:stone.pos});}}
    let best=null,bd=2.3;for(const r of readables){if(!r.mesh.visible)continue;const d=Math.hypot(p.x-r.pos.x,p.z-r.pos.z),dy=Math.abs(p.y-1.2-r.pos.y);if(d<bd&&dy<2.2){bd=d;best=r;}}
    focus=best;if(open&&(!best||best!==open)&&Math.hypot(p.x-open.pos.x,p.z-open.pos.z)>3.5)hide();
    const label=best?('READ · '+best.p.title+(fine?'  (E)':'')):'';if(prompt.textContent!==label)prompt.textContent=label;prompt.style.display=best&&!open?'block':'none';
    finaleT=Math.max(0,Math.min(1,finaleT+(finaleOn?dt*.35:-dt)));const f=finaleT*finaleT*(3-2*finaleT);
    halves.forEach((h,i)=>{h.position.x=(i?1:-1)*f*4.6;h.scale.x=1-f*.55;});
    const inside=Math.abs(p.x-CX)<8&&Math.abs(p.z-CZ)<8;
    light.intensity=near?(6+f*34)*(inside?1:.7):0;fill.intensity=near?3:0;LM?.lamps?.set(1,CX,5.2,CZ+.4,light.intensity);
    mat.lamp.emissiveIntensity=1.4+f*1.6;mat.glass.emissiveIntensity=.25+.75*n;mat.lattice.emissiveIntensity=.25+.9*n;
    tokenMat.emissiveIntensity=.7+Math.sin(t*3)*.3;if(crystal)crystal.emissiveIntensity=.2+f*.9+Math.sin(t*5)*.04;
    // the Attendant counts. Come close and he looks up, and counts you too.
    if(attendant&&near){const lx=p.x-CX,lz=p.z-CZ,d=Math.hypot(lx-6.2,lz-6.42),close=d<3.4&&p.y<4;
     attendant.update(t,close?{x:lx,y:p.y-.1,z:lz}:null);attendant.setCount(close?9:8);
     if(close&&!counted){counted=true;say('Click. The Attendant has counted you: 9.',4200);}if(d>7)counted=false;}}

   // Performance: the hall's furnishings (plaques, decals, globes, the booth and the Attendant, the chandelier, the
   // curtain and its backdrop, tokens) are a hundred or so draws, each in every pass, and they are seen only from inside.
   // They go into `inner`, drawn only while the player is in the hall or at its walls; the facade's lattices and glass and
   // the dome stay in live, drawn within 40 m.
   {inner=new T.Group();inner.name='Look shrine (inside)';live.add(inner);const bb=new T.Box3(),c=new T.Vector3();G.updateMatrixWorld(true);
    for(const o of live.children.filter(o=>o!==inner)){bb.setFromObject(o);if(bb.isEmpty())continue;bb.getCenter(c);c.x-=CX;c.z-=CZ;if(Math.abs(c.x)<7.4&&Math.abs(c.z)<7.4&&c.y<6.6)inner.attach(o);}
    st.inner=inner.children.length;
    // What stays outside (lattices, window glass, lanterns, globes, the chamber behind) is still dozens of small meshes
    // sharing a handful of materials: join them per material (glass included, which mergeStatic leaves alone), keeping
    // apart what moves or comes and goes (the stone, plaques, tokens) and what bullets pass through.
    const groups=new Map(),inv=new T.Matrix4().copy(live.matrixWorld).invert(),skip=o=>{for(let q=o;q&&q!==live;q=q.parent)if(q===inner||q===stone.m||/plaque|token/.test(q.name))return true;return false;};
    live.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||Array.isArray(o.material)||!o.visible||skip(o))return;const g=o.geometry,k=[o.material.uuid,Object.prototype.hasOwnProperty.call(o,'raycast'),o.renderOrder,o.castShadow,o.receiveShadow,Object.keys(g.attributes).sort().join(','),!!g.index].join('|');(groups.get(k)||groups.set(k,[]).get(k)).push(o);});
    let joined=0;for(const list of groups.values()){if(list.length<2)continue;
     const geos=list.map(o=>o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))),out=new T.BufferGeometry();
     for(const name of Object.keys(geos[0].attributes)){const a0=geos[0].attributes[name],arr=new Float32Array(geos.reduce((n,g)=>n+g.attributes[name].count,0)*a0.itemSize);let at=0;for(const g of geos){const a=g.attributes[name];for(let i=0;i<a.count;i++)for(let c=0;c<a.itemSize;c++)arr[at++]=a.getComponent(i,c);}out.setAttribute(name,new T.BufferAttribute(arr,a0.itemSize,false));}
     if(geos[0].index){const n=geos.reduce((x,g)=>x+g.index.count,0),idx=new Uint32Array(n);let o=0,base=0;for(const g of geos){for(let i=0;i<g.index.count;i++)idx[o++]=g.index.getX(i)+base;base+=g.attributes.position.count;}out.setIndex(new T.BufferAttribute(idx,1));}
     out.computeBoundingSphere();out.computeBoundingBox();geos.forEach(g=>g.dispose());
     const first=list[0],m=new T.Mesh(out,first.material);m.name='Look shrine joined: '+(first.material.name||'parts');m.renderOrder=first.renderOrder;m.castShadow=first.castShadow;m.receiveShadow=first.receiveShadow;
     if(Object.prototype.hasOwnProperty.call(first,'raycast'))m.raycast=first.raycast;
     for(const o of list){for(const c of [...o.children])live.attach(c);o.removeFromParent();}live.add(m);joined+=list.length;}
    st.joined=joined;}
   // The Chamber of Reflection, the obelisk and the rest of the garden behind stand apart from the hall: they go in
   // their own still group, so the breaker's hall is the building alone (its ground floor is what tips it over).
   {const yard=new T.Group();yard.name='Look shrine (yard)';G.add(yard);const bb=new T.Box3(),c=new T.Vector3();G.updateMatrixWorld(true);
    for(const o of [...still.children]){bb.setFromObject(o);if(bb.isEmpty())continue;bb.getCenter(c);c.x-=CX;c.z-=CZ;if(Math.abs(c.z)>10.5||Math.abs(c.x)>11)yard.attach(o);}
    st.yard=yard.children.length;yardGroup=yard;}
   // world-space UVs (box projection) so scans tile at a real size on every part, then one draw per material
   {const scale=new Map([[mat.stucco,.42],[mat.stuccoIn,.42],[mat.red,.42],[mat.cream,.5],[mat.floor,.45],[mat.tile,1.6],[mat.wood,.8]]);
    still.updateMatrixWorld(true);const inv=new T.Matrix4().copy(still.matrixWorld).invert(),m4=new T.Matrix4(),n3=new T.Matrix3(),v=new T.Vector3(),n=new T.Vector3();
    const uvs=o=>{if(!o.isMesh||!scale.has(o.material))return;const k=scale.get(o.material);o.geometry=o.geometry.clone();const g=o.geometry,pos=g.attributes.position,nor=g.attributes.normal,uv=g.attributes.uv;if(!uv||!nor)return;
     m4.multiplyMatrices(inv,o.matrixWorld);n3.getNormalMatrix(m4);
     for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m4);n.fromBufferAttribute(nor,i).applyMatrix3(n3);const ax=Math.abs(n.x),ay=Math.abs(n.y),az=Math.abs(n.z);
      if(ay>=ax&&ay>=az)uv.setXY(i,v.x*k,v.z*k);else if(ax>=az)uv.setXY(i,v.z*k,v.y*k);else uv.setXY(i,v.x*k,v.y*k);}uv.needsUpdate=true;};still.traverse(uvs);yardGroup?.traverse(uvs);}
   // one draw per material for the still parts; leave the live ones alone
   LM?.lamps?.patch(T,G);
   if(yardGroup)window.mergeStatic?.(T,yardGroup);const merged=window.mergeStatic?.(T,still);st.meshes=0;G.traverse(o=>{if(o.isMesh)st.meshes++;});st.merged=merged;
   // Destruction: the hall is the temple now. The breaker takes its still parts in place of the hidden model (blasts
   // so far are replayed on it), so it is the hall that breaks, falls and topples. still moves up to the district's root
   // (same place in the world) because the breaker keeps its rubble beside the building, in the building's parent.
   // What the breaker cannot cut (instanced seats, unindexed parts, the live group) and the hall's own walls and floors
   // go when the hall is wrecked (toppled, or nearly half gone) and come back with the reboot.
   st.step='breakable';
   try{const B=district.breaker;if(B?.adopt){root.attach(still);B.adopt('temple',still);
    const loose=G.children.filter(c=>c!==live&&c!==yardGroup);still.traverse(o=>{if(o.isMesh&&(o.isInstancedMesh||o.isSkinnedMesh||!o.geometry?.index))loose.push(o);});st.loose=loose.length;
    let wrecked=false,kept=null;
    const follow=id=>{if(id!=='temple')return;const s=B.inspect().sites.find(x=>x.id==='temple'),lost=B.lostFraction('temple'),now=!!s&&(s.toppled||lost>.45);st.lost=+lost.toFixed(2);if(now===wrecked)return;wrecked=now;st.wrecked=now;
     for(const o of [live,...loose])o.visible=!now;
     if(now){kept={walls:district.walls.filter(w=>w.shrine),surfaces:district.surfaces.filter(x=>x.id==='temple-shrine')};
      for(const [list,gone] of [[district.walls,kept.walls],[district.surfaces,kept.surfaces]])for(let i=list.length-1;i>=0;i--)if(gone.includes(list[i]))list.splice(i,1);}
     else if(kept){district.walls.push(...kept.walls.filter(w=>!district.walls.includes(w)));district.surfaces.push(...kept.surfaces.filter(x=>!district.surfaces.includes(x)));kept=null;}
     district.walls.revision=(district.walls.revision||0)+1;};
    district.onDamage?.(follow);api.follow=()=>follow('temple');setTimeout(()=>follow('temple'),4000);st.breakable=true;}}catch(e){fail('breakable',e);}
   st.ready=true;st.step='done';
  }catch(e){fail(st.step,e);}
 })();
})();
