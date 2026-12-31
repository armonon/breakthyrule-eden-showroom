// Look pilot: hand-built models for the landmark rooms (procedural three.js, no downloads). Loaded before
// eden-look-shrine.js; the Moon Temple uses them for its seats, chandelier, ticket booth, the Attendant, the Chamber of
// Reflection's table set and the bronze capitals. Every builder takes THREE and a materials object, so other landmarks
// can reuse them with their own materials (docs/look/landmark-rooms.md lists where).
//   window.edenLookModels.seat(T,m)        -> [{geo,mat}] per material, for InstancedMesh (faces -z, ~700 triangles)
//   .chandelier(T,m)                       -> {group,crystal}: sunburst crown, three tiers of arms and bulbs, crystal swags
//   .booth(T,m)                            -> Group: a carved ticket kiosk (counter, horseshoe grille, canopy, ledger)
//   .attendant(T,m)                        -> {group,head,hand,setCount(n),update(t,look)}: a uniformed figure, counting
//   .skull / .hourglass / .candle / .dish  -> Groups, table-top scale
//   .capital(T,m)                          -> Group: bowl capital with lily-work, net and two rows of pomegranates
(function(){
 'use strict';
 const V2=(T,pts)=>pts.map(([x,y])=>new T.Vector2(x,y));
 // join geometries (each with its own matrix) into one non-indexed geometry holding position, normal and uv
 function join(T,parts){
  const P=[],N=[],U=[],m3=new T.Matrix3(),v=new T.Vector3();
  for(const {geo,mx} of parts){const g=geo.index?geo.toNonIndexed():geo;if(!g.attributes.normal)g.computeVertexNormals();
   const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;m3.getNormalMatrix(mx);
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mx);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(m3).normalize();N.push(v.x,v.y,v.z);U.push(u?u.getX(i):0,u?u.getY(i):0);}}
  const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(P,3));out.setAttribute('normal',new T.Float32BufferAttribute(N,3));out.setAttribute('uv',new T.Float32BufferAttribute(U,2));
  out.computeBoundingSphere();return out;}
 const MX=(T,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
 const roundRect=(T,w,h,r)=>{const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;};
 const slab=(T,shape,depth,bevel,seg=2)=>{const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:seg});g.translate(0,0,-depth/2);return g;};
 const lathe=(T,pts,seg=16)=>new T.LatheGeometry(V2(T,pts),seg);
 const quiet=o=>{o.traverse(c=>{if(c.isMesh)c.raycast=()=>{};});return o;};
 // shared default materials (alphaTest keeps them out of the garden's matrix pass, like every look-pilot material)
 let base=null;
 function mats(T,m={}){
  if(!base){const M=o=>new T.MeshStandardMaterial({alphaTest:1e-4,...o});
   base={velvet:M({color:0x5c1119,roughness:.95,name:'model velvet'}),iron:M({color:0x1d1a17,metalness:.6,roughness:.5,name:'model iron'}),wood:M({color:0x3a2416,roughness:.7,name:'model wood'}),
    darkwood:M({color:0x24150c,roughness:.65,name:'model dark wood'}),gold:M({color:0xb18a45,metalness:.85,roughness:.33,name:'model gold'}),bronze:M({color:0x6e4b2a,metalness:.85,roughness:.42,name:'model bronze'}),
    marble:M({color:0xf1e6d0,roughness:.45,name:'model marble'}),lamp:M({color:0xffe2b0,emissive:0xffc074,emissiveIntensity:2.2,roughness:.4,name:'model lamp'}),
    crystal:M({color:0xf4f1ff,emissive:0xffd9a0,emissiveIntensity:.25,metalness:.15,roughness:.05,flatShading:true,name:'model crystal'}),
    bone:M({color:0xd8c9a8,roughness:.75,name:'model bone'}),black:M({color:0x0b0a09,roughness:1,name:'model black'}),wax:M({color:0xede2c6,roughness:.55,name:'model wax'}),
    paper:M({color:0xebe0c6,roughness:.9,name:'model paper'}),coat:M({color:0x4a1016,roughness:.8,name:'model uniform'}),navy:M({color:0x161a26,roughness:.85,name:'model trousers'}),
    skin:M({color:0xcdb9a2,roughness:.7,name:'model skin'}),glove:M({color:0xf1ece0,roughness:.8,name:'model glove'}),shoe:M({color:0x0d0b0a,metalness:.2,roughness:.35,name:'model shoe'}),
    glass:new T.MeshStandardMaterial({color:0xdfeef2,roughness:.05,metalness:.1,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide,name:'model glass'}),
    sand:M({color:0xc9a66b,roughness:1,name:'model sand'})};}
  return {...base,...m};}

 // ---- theatre seat: velvet cushion and back, cast-iron side standards with a scroll, wooden arm caps. Faces -z.
 function seat(T,m){m=mats(T,m);
  const cushion=slab(T,roundRect(T,.42,.4,.06),.07,.03);
  const back=(()=>{const s=new T.Shape();s.moveTo(-.21,-.28);s.lineTo(.21,-.28);s.lineTo(.21,.2);s.quadraticCurveTo(.21,.3,0,.31);s.quadraticCurveTo(-.21,.3,-.21,.2);s.closePath();return slab(T,s,.06,.025);})();
  // the side standard, drawn in (z,y) with u=-z so a quarter turn about y lays it along the seat's depth
  const side=(()=>{const s=new T.Shape(),P=(z,y)=>[-z,y];s.moveTo(...P(-.24,0));s.lineTo(...P(.3,0));s.lineTo(...P(.3,.035));s.quadraticCurveTo(...P(.17,.05),...P(.16,.2));s.quadraticCurveTo(...P(.15,.5),...P(.26,.64));
   s.lineTo(...P(.3,.68));s.lineTo(...P(-.22,.68));s.quadraticCurveTo(...P(-.27,.66),...P(-.22,.6));s.quadraticCurveTo(...P(-.1,.46),...P(-.14,.2));s.quadraticCurveTo(...P(-.17,.06),...P(-.24,.035));s.closePath();
   const h=new T.Path();h.absellipse(-.02,.36,.055,.11,0,Math.PI*2,true);s.holes.push(h);const h2=new T.Path();h2.absarc(-.08,.15,.03,0,Math.PI*2,true);s.holes.push(h2);
   return slab(T,s,.03,0,3);})();
  const arm=slab(T,roundRect(T,.06,.5,.025),.035,.008);
  const axle=new T.CylinderGeometry(.012,.012,.5,6);
  return [
   {mat:m.velvet,geo:join(T,[{geo:cushion,mx:MX(T,0,.44,-.03,-Math.PI/2+.06)},{geo:back,mx:MX(T,0,.8,.22,.14)}])},
   {mat:m.iron,geo:join(T,[{geo:side,mx:MX(T,-.265,0,0,0,Math.PI/2)},{geo:side,mx:MX(T,.265,0,0,0,Math.PI/2)},{geo:axle,mx:MX(T,0,.41,.08,0,0,Math.PI/2)},{geo:axle,mx:MX(T,0,.66,.27,0,0,Math.PI/2)}])},
   {mat:m.wood,geo:join(T,[{geo:arm,mx:MX(T,-.265,.71,.03,-Math.PI/2)},{geo:arm,mx:MX(T,.265,.71,.03,-Math.PI/2)}])}];}

 // ---- sunburst chandelier: origin at the lower ring; hangs from a rod 1.5 m up
 function chandelier(T,m){m=mats(T,m);const g=new T.Group();g.name='Model chandelier';
  const add=(geo,mt,mx)=>{const o=new T.Mesh(geo,mt);o.applyMatrix4(mx);g.add(o);return o;};
  const goldParts=[],bulbs=[],drops=[];
  goldParts.push({geo:new T.CylinderGeometry(.018,.018,1.5,5),mx:MX(T,0,1.75,0)});
  // the turned stem: knop, urn, collar, a long baluster, the top crown
  goldParts.push({geo:lathe(T,[[0,-.85],[.05,-.82],[.09,-.72],[.07,-.62],[.16,-.48],[.24,-.3],[.22,-.18],[.12,-.1],[.1,.05],[.14,.12],[.08,.2],[.06,.5],[.1,.62],[.07,.72],[.05,.92],[.14,1.0],[.06,1.04],[0,1.06]],20),mx:MX(T)});
  const tiers=[[1.55,0,16],[.98,.4,10],[.5,.72,6]];
  for(const [r,y,n] of tiers){
   goldParts.push({geo:new T.TorusGeometry(r,.035,6,64),mx:MX(T,0,y,0,Math.PI/2)});
   goldParts.push({geo:new T.TorusGeometry(r*.97,.012,4,64),mx:MX(T,0,y-.07,0,Math.PI/2)});
   for(let i=0;i<n;i++){const a=(i+.5)*Math.PI*2/n,c=Math.cos(a),s=Math.sin(a);
    // an S-curved arm from the stem out past the ring, ending in a candle cup, a candle and a flame bulb
    const reach=r+.12,curve=new T.CatmullRomCurve3([new T.Vector3(.1*c,y-.28,.1*s),new T.Vector3(r*.45*c,y-.36,r*.45*s),new T.Vector3(r*.85*c,y-.12,r*.85*s),new T.Vector3(reach*c,y+.04,reach*s)]);
    goldParts.push({geo:new T.TubeGeometry(curve,10,.02,5,false),mx:MX(T)});
    goldParts.push({geo:lathe(T,[[0,0],[.045,.01],[.06,.05],[.04,.06],[.035,.08]],8),mx:MX(T,reach*c,y+.03,reach*s)});
    bulbs.push(MX(T,reach*c,y+.2,reach*s,0,0,0,1,1.5,1));
    goldParts.push({geo:new T.CylinderGeometry(.018,.018,.1,6),mx:MX(T,reach*c,y+.12,reach*s)});
    // crystal swag to the next arm: drops hung on a sagging string
    const b=(i+1.5)*Math.PI*2/n;for(let k=1;k<7;k++){const u=k/7,aa=a+(b-a)*u,sag=Math.sin(u*Math.PI)*(.14+r*.05);drops.push(MX(T,Math.cos(aa)*r,y-.08-sag,Math.sin(aa)*r,0,aa,0,.022,.04,.022));}
    drops.push(MX(T,reach*c,y-.12,reach*s,0,0,0,.03,.07,.03));}}
  // the sunburst: alternating long and short rays round the crown, tilted up
  for(let i=0;i<28;i++){const a=i*Math.PI*2/28,L=i%2?.38:.72,tilt=.35;const ray=new T.ConeGeometry(.022,L,4);ray.translate(0,L/2,0);
   goldParts.push({geo:ray,mx:new T.Matrix4().makeTranslation(0,.98,0).multiply(new T.Matrix4().makeRotationY(-a)).multiply(new T.Matrix4().makeRotationZ(-(Math.PI/2-tilt)))});}
  // a cascade of long drops under the urn, and the pendant
  for(let i=0;i<12;i++){const a=i*Math.PI*2/12;for(let k=0;k<4;k++)drops.push(MX(T,Math.cos(a)*.2,-.35-k*.09,Math.sin(a)*.2,0,a,0,.02,.045,.02));}
  drops.push(MX(T,0,-1.0,0,0,0,0,.06,.14,.06));
  add(join(T,goldParts),m.gold,MX(T)).name='Model chandelier frame';
  const crystal=m.crystal.clone();crystal.name='model chandelier crystal';
  const di=new T.InstancedMesh(new T.OctahedronGeometry(1,0),crystal,drops.length);drops.forEach((x,i)=>di.setMatrixAt(i,x));g.add(di);
  const bi=new T.InstancedMesh(new T.SphereGeometry(.045,8,6),m.lamp,bulbs.length);bulbs.forEach((x,i)=>bi.setMatrixAt(i,x));g.add(bi);
  return {group:quiet(g),crystal,bulbCount:bulbs.length};}

 // ---- the ticket booth, built for the temple's east lobby corner: counter front along z=0 from x=-.75 to .75 (local),
 // the booth running back (+z) 2.35 m, its west wall at x=-.75. Origin on the floor at the counter's middle.
 function booth(T,m){m=mats(T,m);const g=new T.Group();g.name='Model ticket booth';
  const B=(mt,x,y,z,w,h,d)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mt);o.position.set(x,y,z);g.add(o);return o;};
  const P=(geo,mt,x,y,z,ry=0)=>{const o=new T.Mesh(geo,mt);o.position.set(x,y,z);o.rotation.y=ry;g.add(o);return o;};
  // the counter: plinth, body, three raised panels framed in gilt beads, a marble top with a brass nosing
  B(m.darkwood,0,.05,0,1.56,.1,.54);B(m.wood,0,.58,0,1.5,.96,.5);
  for(const x of [-.5,0,.5]){B(m.darkwood,x,.58,-.255,.4,.72,.02);B(m.wood,x,.58,-.27,.32,.62,.02);
   for(const [w,h,y] of [[.4,.02,.95],[.4,.02,.21]])B(m.gold,x,y,-.268,w,h,.012);for(const s of [-1,1])B(m.gold,x+s*.2,.58,-.268,.02,.76,.012);
   P(new T.SphereGeometry(.03,8,6),m.gold,x,.58,-.285);}
  B(m.marble,0,1.08,0,1.62,.05,.62);B(m.gold,0,1.05,-.31,1.62,.025,.02);
  // the grille window over the counter: turned posts, a horseshoe arch, brass bars, a speaking gap above the counter
  const post=lathe(T,[[0,0],[.05,0],[.05,.05],[.035,.08],[.03,.4],[.045,.46],[.03,.52],[.028,1.1],[.05,1.16],[.05,1.24],[0,1.24]],10);
  for(const x of [-.72,.72])P(post,m.wood,x,1.105,0);
  // (kept under 2.9 m: the front balcony's slab passes over the booth)
  const AR=.56,AC=1.82;
  {const s=new T.Shape();s.moveTo(-.78,0);s.lineTo(.78,0);s.lineTo(.78,.72);s.lineTo(-.78,.72);s.closePath();const h=new T.Path();h.moveTo(-AR,0);h.lineTo(-AR,.1);
   h.absarc(0,.1,AR,Math.PI,0,true);h.lineTo(AR,0);h.closePath();s.holes.push(h);
   const arch=new T.ExtrudeGeometry(s,{depth:.08,bevelEnabled:false,curveSegments:20});arch.translate(0,0,-.04);P(arch,m.wood,0,AC-.1,0);
   const trim=new T.TorusGeometry(AR,.018,5,28,Math.PI);P(trim,m.gold,0,AC,-.045);}
  const bar=new T.CylinderGeometry(.007,.007,1,5);
  for(let i=-5;i<=5;i++){const x=i*.1,top=AC+Math.sqrt(Math.max(0,AR*AR-x*x))-.02,bot=1.42,o=P(bar,m.gold,x,(top+bot)/2,0);o.scale.y=top-bot;}
  B(m.gold,0,1.42,0,1.36,.02,.03);B(m.gold,0,1.74,0,1.36,.015,.02);
  // the canopy over the whole booth: a deep cornice with a row of merlons and the sign
  B(m.darkwood,.375,2.5,1.05,2.4,.1,2.6);B(m.wood,.375,2.58,1.05,2.48,.08,2.68);B(m.gold,.375,2.54,-.25,2.48,.03,.03);
  for(let i=0;i<7;i++){const x=-.75+i*.32+.06;const mer=new T.Shape();mer.moveTo(-.1,0);mer.lineTo(.1,0);mer.lineTo(.1,.12);mer.quadraticCurveTo(.1,.22,0,.26);mer.quadraticCurveTo(-.1,.22,-.1,.12);mer.closePath();
   const mg=new T.ExtrudeGeometry(mer,{depth:.06,bevelEnabled:false,curveSegments:6});mg.translate(0,0,-.03);P(mg,m.wood,x+.1,2.62,-.24);}
  // the west wall: wainscot panels on the lobby side and inside, a gilt dado rail
  for(const s of [-1,1]){for(const z of [.35,1.05,1.75]){B(m.darkwood,-.75+s*.055,.6,z,.012,.8,.5);B(m.gold,-.75+s*.062,1.08,z,.008,.025,.56);}B(m.gold,-.75+s*.06,1.18,1.05,.01,.03,2.1);}
  // inside: a stool, a pigeonhole ticket rack on the wall, a roll of tickets, a brass bell, a lamp with a green shade
  P(lathe(T,[[0,0],[.16,0],[.16,.03],[.03,.05],[.03,.6],[.17,.62],[.17,.68],[0,.7]],12),m.darkwood,.1,0,.75);
  B(m.darkwood,-.7,1.75,1.1,.06,.7,1.0);for(let r=0;r<4;r++)for(let c=0;c<5;c++){B(m.paper,-.67,1.5+r*.16,.7+c*.19,.03,.06,.13);}
  for(let r=0;r<=4;r++)B(m.wood,-.66,1.42+r*.16,1.1,.04,.012,1.0);
  {const roll=P(new T.CylinderGeometry(.06,.06,.08,16),new T.MeshStandardMaterial({color:0xc94a34,roughness:.8,alphaTest:1e-4}),-.55,1.17,.1);roll.rotation.z=Math.PI/2;
   B(m.paper,-.55,1.108,-.06,.075,.004,.18);}
  P(lathe(T,[[0,0],[.06,0],[.06,.01],[.045,.03],[.03,.06],[.012,.075],[.012,.09],[0,.09]],14),m.gold,-.25,1.105,.15);
  P(lathe(T,[[0,0],[.06,0],[.05,.02],[.012,.03],[.012,.28],[0,.28]],12),m.gold,.58,1.105,.12);
  {const shade=new T.Mesh(lathe(T,[[.02,0],[.1,-.02],[.13,-.08],[.12,-.09],[.09,-.03],[.02,-.01]],16),new T.MeshStandardMaterial({color:0x1f5a3a,emissive:0x2a8a50,emissiveIntensity:.35,roughness:.3,side:T.DoubleSide,alphaTest:1e-4}));
   shade.position.set(.58,1.43,.12);g.add(shade);const bulb=P(new T.SphereGeometry(.04,10,8),m.lamp,.58,1.38,.12);bulb.name='Model booth bulb';}
  // the ledger: an open book under the temple's ledger plaque (the plaque is the page)
  {const cover=new T.MeshStandardMaterial({color:0x3b1a12,roughness:.7,alphaTest:1e-4});for(const s of [-1,1]){const c=B(cover,s*.118,1.108,-.07,.24,.008,.33);c.rotation.z=s*.03;const pg=B(m.paper,s*.112,1.114,-.07,.22,.008,.31);pg.rotation.z=s*.035;}}
  return g;}

 // ---- the Attendant: a figure in a frock-coat uniform and kepi, a brass tally counter in his right hand
 function counterTex(T,n){const c=document.createElement('canvas');c.width=128;c.height=48;const g=c.getContext('2d');g.fillStyle='#0d0c0a';g.fillRect(0,0,128,48);
  const s=String(n).padStart(4,'0');g.font='bold 34px monospace';g.textAlign='center';g.textBaseline='middle';for(let i=0;i<4;i++){g.fillStyle='#e8e0cc';g.fillRect(6+i*30,5,26,38);g.fillStyle=i===3?'#8a1c12':'#14110d';g.fillText(s[i],19+i*30,26);}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
 function attendant(T,m){m=mats(T,m);const g=new T.Group();g.name='Model attendant';
  const P=(geo,mt,x,y,z,par=g)=>{const o=new T.Mesh(geo,mt);o.position.set(x,y,z);par.add(o);return o;};
  // shoes and trousers, a gold stripe down each leg
  for(const s of [-1,1]){const sh=P(new T.CapsuleGeometry(.05,.14,4,8),m.shoe,s*.1,.05,.04);sh.rotation.x=Math.PI/2;sh.scale.set(1,1,.7);
   P(new T.CylinderGeometry(.062,.075,.84,10),m.navy,s*.1,.5,0);P(new T.BoxGeometry(.012,.8,.014),m.gold,s*.168,.5,0);}
  // the frock coat: a lathed body flattened front to back, with skirts to the knee
  const coat=P(lathe(T,[[0,.6],[.25,.62],[.23,.8],[.19,.98],[.18,1.06],[.2,1.22],[.215,1.36],[.2,1.44],[.12,1.5],[.07,1.53],[0,1.53]],18),m.coat,0,0,0);coat.scale.set(1.15,1,.82);
  P(new T.CylinderGeometry(.185,.185,.05,18),m.darkwood,0,1.0,0).scale.set(1.15,1,.82);
  {const bk=P(new T.BoxGeometry(.05,.04,.01),m.gold,0,1.0,.155);}
  for(const s of [-1,1])for(let i=0;i<5;i++)P(new T.SphereGeometry(.014,6,4),m.gold,s*.07,1.08+i*.075,.172-Math.max(0,(i-2))*.004);
  P(new T.CylinderGeometry(.075,.08,.09,14),m.coat,0,1.56,0);P(new T.TorusGeometry(.077,.008,4,16),m.gold,0,1.605,0).rotation.x=Math.PI/2;
  // epaulettes with a fringe
  for(const s of [-1,1]){const ep=P(new T.CylinderGeometry(.07,.07,.02,12),m.gold,s*.21,1.47,0);ep.scale.z=.8;for(let i=0;i<9;i++){const a=(i/8-.5)*2.4;P(new T.CylinderGeometry(.005,.005,.06,3),m.gold,s*(.21+Math.sin(a)*.0)+Math.cos(a+Math.PI/2)*.0+s*.06*Math.cos(a),1.43,Math.sin(a)*.055);}}
  // arms: shoulder pivots, so the right one can work the counter
  const arm=(s)=>{const sh=new T.Group();sh.position.set(s*.24,1.43,0);g.add(sh);const up=P(new T.CapsuleGeometry(.05,.24,4,8),m.coat,0,-.16,0,sh);
   const el=new T.Group();el.position.set(0,-.32,0);sh.add(el);P(new T.CapsuleGeometry(.045,.22,4,8),m.coat,0,-.14,0,el);P(new T.CylinderGeometry(.05,.05,.04,10),m.gold,0,-.27,0,el);
   const hand=new T.Group();hand.position.set(0,-.33,0);el.add(hand);const h=P(new T.SphereGeometry(.045,10,8),m.glove,0,0,0,hand);h.scale.set(.9,1.15,.7);return {sh,el,hand};};
  const L=arm(-1),R=arm(1);L.sh.rotation.z=-.06;R.sh.rotation.x=-.35;R.el.rotation.x=-1.25;R.sh.rotation.z=.12;
  // the tally counter in the right hand, its window facing up toward his eyes
  const tally=new T.Group();tally.position.set(0,-.02,.05);R.hand.add(tally);
  {const body=P(new T.CylinderGeometry(.04,.04,.028,20),m.gold,0,0,0,tally);body.rotation.x=Math.PI/2;
   const ring=P(new T.TorusGeometry(.022,.005,4,12),m.gold,0,-.052,0,tally);P(new T.CylinderGeometry(.008,.008,.03,8),m.gold,0,.05,0,tally);}
  const plunger=P(new T.CylinderGeometry(.011,.011,.012,8),m.gold,0,.068,0,tally);
  const face=new T.Mesh(new T.PlaneGeometry(.05,.019),new T.MeshBasicMaterial({map:counterTex(T,8)}));face.position.set(0,0,.0145);tally.add(face);
  // the head: pale, still, a clipped moustache, under a kepi with a crescent badge
  const head=new T.Group();head.position.set(0,1.62,0);g.add(head);
  P(new T.SphereGeometry(.105,18,14),m.skin,0,.06,0,head).scale.set(.92,1.12,1.0);
  P(new T.SphereGeometry(.05,10,8),m.skin,0,.0,.03,head).scale.set(1.25,.75,1.0);
  for(const s of [-1,1]){P(new T.SphereGeometry(.013,8,6),m.black,s*.036,.08,.093,head);P(new T.SphereGeometry(.022,6,4),m.skin,s*.098,.06,0,head).scale.set(.5,1,.8);
   P(new T.BoxGeometry(.04,.006,.01),m.black,s*.036,.104,.09,head).rotation.z=s*-.15;}
  P(new T.ConeGeometry(.014,.035,4),m.skin,0,.05,.105,head).rotation.x=Math.PI/2+.4;
  {const mo=P(new T.CapsuleGeometry(.008,.05,3,6),m.black,0,.017,.098,head);mo.rotation.z=Math.PI/2;}
  P(new T.CylinderGeometry(.1,.108,.1,20),m.coat,0,.19,-.005,head);P(new T.CylinderGeometry(.109,.109,.026,20),m.gold,0,.155,-.005,head);
  P(new T.CylinderGeometry(.101,.101,.012,20),m.navy,0,.245,-.005,head);
  {const visor=P(new T.CylinderGeometry(.075,.075,.008,16,1,false,-Math.PI/2,Math.PI),m.shoe,0,.145,.055,head);visor.rotation.x=.2;
   const badge=new T.Shape();badge.absarc(0,0,.022,0,Math.PI*2,false);const bh=new T.Path();bh.absarc(.009,.004,.019,0,Math.PI*2,true);badge.holes.push(bh);
   const bg=new T.ExtrudeGeometry(badge,{depth:.004,bevelEnabled:false,curveSegments:12});P(bg,m.gold,0,.2,.1,head);}
  quiet(g);g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  let shown=8,clickT=-9;
  return {group:g,head,hand:R.hand,
   setCount(n){if(n===shown)return;shown=n;face.material.map.dispose();face.material.map=counterTex(T,n);face.material.needsUpdate=true;clickT=performance.now()/1000;},
   // t: seconds; look: a local-space point to turn the head toward, or null to face ahead
   update(t,look){const since=t-clickT,press=since<.18?1:(Math.sin(t*4.4)>.96?1:0);plunger.position.y=.068-press*.007;R.el.rotation.x=-1.25-press*.03;
    let yaw=0,pitch=0;if(look){const dx=look.x-g.position.x,dz=look.z-g.position.z,a=Math.atan2(dx,dz)-g.rotation.y;yaw=Math.atan2(Math.sin(a),Math.cos(a));yaw=Math.max(-1.15,Math.min(1.15,yaw));
     pitch=Math.max(-.3,Math.min(.25,-Math.atan2((look.y??1.6)-1.68,Math.hypot(dx,dz))));}
    else pitch=.42;// counting: eyes down at the counter
    head.rotation.y+=(yaw-head.rotation.y)*.06;head.rotation.x+=(pitch-head.rotation.x)*.06;g.position.y=Math.sin(t*1.1)*.004;}};}

 // ---- the Chamber of Reflection's table set
 function skull(T,m){m=mats(T,m);const g=new T.Group();g.name='Model skull';const P=(geo,mt,x,y,z)=>{const o=new T.Mesh(geo,mt);o.position.set(x,y,z);g.add(o);return o;};
  P(new T.SphereGeometry(.1,20,16),m.bone,0,.135,-.03).scale.set(.82,.86,1.12);
  P(new T.SphereGeometry(.07,14,10),m.bone,0,.07,.05).scale.set(1.15,.85,.9);
  for(const s of [-1,1]){P(new T.SphereGeometry(.021,10,8),m.black,s*.033,.098,.088).scale.set(1,.85,.35);P(new T.SphereGeometry(.02,8,6),m.bone,s*.058,.068,.06).scale.set(.5,.6,1.1);}
  P(new T.ConeGeometry(.016,.035,3),m.black,0,.055,.112).rotation.x=Math.PI;
  P(new T.BoxGeometry(.075,.022,.04),m.bone,0,.026,.088);for(let i=0;i<8;i++){const a=(i-3.5)*.13;P(new T.BoxGeometry(.008,.014,.006),m.paper,Math.sin(a)*.04,.018,.105-Math.abs(a)*.03);}
  const jaw=P(new T.TorusGeometry(.045,.012,6,14,Math.PI),m.bone,0,.003,.06);jaw.rotation.x=Math.PI/2;jaw.rotation.z=Math.PI;
  return quiet(g);}
 function hourglass(T,m){m=mats(T,m);const g=new T.Group();g.name='Model hourglass';
  for(const y of [0,.24]){const d=new T.Mesh(new T.CylinderGeometry(.075,.075,.02,6),m.darkwood);d.position.y=y+.01;g.add(d);}
  const post=lathe(T,[[0,0],[.008,0],[.008,.03],[.012,.05],[.007,.1],[.011,.12],[.007,.14],[.012,.19],[.008,.21],[.008,.22],[0,.22]],6);
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3,o=new T.Mesh(post,m.darkwood);o.position.set(Math.cos(a)*.058,.02,Math.sin(a)*.058);g.add(o);}
  const bulb=new T.Mesh(lathe(T,[[.005,.02],[.04,.035],[.05,.07],[.03,.11],[.006,.13],[.03,.15],[.05,.19],[.04,.215],[.005,.23]],16),m.glass);g.add(bulb);
  const s1=new T.Mesh(new T.ConeGeometry(.038,.045,14),m.sand);s1.position.y=.045;g.add(s1);
  const s2=new T.Mesh(new T.ConeGeometry(.028,.025,14),m.sand);s2.position.y=.155;s2.rotation.x=Math.PI;g.add(s2);
  const stream=new T.Mesh(new T.CylinderGeometry(.0015,.0015,.09,4),m.sand);stream.position.y=.1;g.add(stream);
  return quiet(g);}
 function candle(T,m){m=mats(T,m);const g=new T.Group();g.name='Model candle';
  g.add(new T.Mesh(lathe(T,[[0,0],[.07,0],[.075,.008],[.05,.012],[.02,.02],[.018,.05],[.03,.06],[.026,.07],[0,.07]],16),m.gold));
  const c=new T.Mesh(new T.CylinderGeometry(.022,.024,.2,12),m.wax);c.position.y=.17;g.add(c);
  for(let i=0;i<5;i++){const a=i*1.3,d=new T.Mesh(new T.CapsuleGeometry(.006,.02+i%3*.02,3,5),m.wax);d.position.set(Math.cos(a)*.023,.23-i%3*.02,Math.sin(a)*.023);g.add(d);}
  const flame=new T.Mesh(new T.SphereGeometry(.018,8,6),m.lamp);flame.position.y=.3;flame.scale.y=1.9;flame.name='Model candle flame';g.add(flame);
  return quiet(g);}
 function dish(T,m,fill){m=mats(T,m);const g=new T.Group();g.name='Model dish';
  g.add(new T.Mesh(lathe(T,[[0,0],[.05,0],[.05,.008],[.03,.012],[.075,.04],[.08,.045],[.072,.045],[.03,.02],[0,.02]],18),m.darkwood));
  const f=new T.Mesh(new T.SphereGeometry(.06,14,8,0,Math.PI*2,0,Math.PI/2),fill);f.position.y=.022;f.scale.y=.35;g.add(f);return quiet(g);}

 // ---- bronze capital: a bowl wrapped in a net, a ring of lily petals above, two rows of pomegranates
 function capital(T,m){m=mats(T,m);const g=new T.Group();g.name='Model capital';const bz=m.bronze;
  const parts=[];
  parts.push({geo:lathe(T,[[.24,0],[.3,.03],[.29,.06],[.33,.12],[.42,.3],[.44,.42],[.41,.46],[.36,.5],[.38,.56],[.3,.6],[0,.6]],28),mx:MX(T)});
  for(let i=0;i<18;i++){const a=i*Math.PI*2/18;const k=new T.TorusGeometry(.4,.008,3,40,.5);parts.push({geo:k,mx:MX(T,0,.24,0,Math.PI/2,0,a).multiply(MX(T,0,0,0,.4))});}
  for(const y of [.14,.38])parts.push({geo:new T.TorusGeometry(y<.2?.35:.435,.014,4,40),mx:MX(T,0,y,0,Math.PI/2)});
  // lily petals round the top, leaning out
  for(let i=0;i<14;i++){const a=i*Math.PI*2/14;const s=new T.Shape();s.moveTo(-.05,0);s.quadraticCurveTo(-.07,.12,0,.2);s.quadraticCurveTo(.07,.12,.05,0);s.closePath();
   const pg=new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false,curveSegments:5});parts.push({geo:pg,mx:new T.Matrix4().makeRotationY(-a+Math.PI/2).multiply(MX(T,.0,.44,.38,.45))});}
  // pomegranates on the two rows
  const pom=lathe(T,[[0,-.05],[.03,-.045],[.05,-.02],[.05,.015],[.035,.04],[.015,.05],[.02,.07],[.008,.065],[0,.06]],10);
  for(const [r,y,n] of [[.37,.17,16],[.45,.36,20]])for(let i=0;i<n;i++){const a=(i+(n===20?.5:0))*Math.PI*2/n;parts.push({geo:pom,mx:MX(T,Math.cos(a)*r,y,Math.sin(a)*r,0,0,0,.9)});}
  g.add(new T.Mesh(join(T,parts),bz));return g;}

 // Warm lamps for the look's interiors without a real light. A PointLight added to the scene changes the light count
 // every lit shader in the game is built for, so all of them recompile (seconds of stall in a match), and each light
 // costs every lit pixel after that. These lamps are worked into the look's own materials only: slot 0 follows the
 // player between the furnished rooms, slot 1 is the temple's chandelier. Same falloff and shading as a PointLight.
 //   lamps.set(i, x, y, z, intensity)  (world, intensity 0 = off);  lamps.patch(rootOrMaterial)
 const lamps=(()=>{let U=null;const done=new WeakSet();
  const uniforms=T=>U||(U={lookLampPos:{value:[new T.Vector4(),new T.Vector4()]},lookLampRange:{value:[new T.Vector2(16,1.6),new T.Vector2(15,1.8)]},lookLampColor:{value:new T.Color(0xffc68a)}});
  const HEAD='uniform vec4 lookLampPos[2];uniform vec2 lookLampRange[2];uniform vec3 lookLampColor;\n';
  // Placed after the district's baked light (lights_fragment_maps), which shades whatever direct light it finds by how
  // open the spot is to the moon: indoors that is hardly at all, and it used to take the lamp away with it.
  const BODY=`#include <lights_fragment_maps>
  #if defined( RE_Direct )
   for(int li=0;li<2;li++){vec4 lp=lookLampPos[li];if(lp.w<=0.)continue;vec3 lv=(viewMatrix*vec4(lp.xyz,1.)).xyz-geometryPosition;float ld=max(length(lv),1e-4);
    IncidentLight lookL;lookL.direction=lv/ld;lookL.color=lookLampColor*lp.w*getDistanceAttenuation(ld,lookLampRange[li].x,lookLampRange[li].y);lookL.visible=true;
    RE_Direct(lookL,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
  #endif`;
  // A view of a material (static-freeze.js splitKinds, Object.create) already carries its base's lamp: twice does not compile.
  function one(T,m){if(!m||done.has(m)||m.btrLookLamp||!(m.isMeshStandardMaterial||m.isMeshLambertMaterial||m.isMeshPhongMaterial||m.isMeshToonMaterial))return;done.add(m);m.btrLookLamp=true;
   const before=m.onBeforeCompile,key=m.customProgramCacheKey,base=key!==T.Material.prototype.customProgramCacheKey?()=>key.call(m):()=>before.toString();
   m.onBeforeCompile=function(shader,r){before.call(this,shader,r);Object.assign(shader.uniforms,uniforms(T));
    if(shader.fragmentShader.includes('#include <lights_fragment_maps>'))shader.fragmentShader=HEAD+shader.fragmentShader.replace('#include <lights_fragment_maps>',BODY);};
   m.customProgramCacheKey=()=>'lookLamp|'+base();m.needsUpdate=true;}
  return {set(i,x,y,z,k){const v=U?.lookLampPos.value[i];if(v)v.set(x,y,z,Math.max(0,k));},
   patch(T,o){uniforms(T);if(o?.isMaterial){one(T,o);return;}o?.traverse?.(c=>{if(c.material)for(const m of [].concat(c.material))one(T,m);});},
   inspect:()=>U?U.lookLampPos.value.map(v=>v.toArray().map(x=>+x.toFixed(2))):null};})();

 window.edenLookModels={seat,chandelier,booth,attendant,skull,hourglass,candle,dish,capital,mats,join,lamps};
})();
