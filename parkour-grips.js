'use strict';
// Bars, pipes and ropes in Beyond Eden, and the frames, towers and walls that hold them up.
//
// Pure data (district coordinates, metres, y up from the street), so the same props exist wherever parkour.js runs:
// the showroom, the expedition page and the authoritative server (server/expedition-runtime.mjs loads this file
// before parkour.js). parkour.js reads `grips` for the moves and `boxes` for collisions; mount() adds the meshes
// on clients only.
//   bar   {a:[x,y,z], b:[x,y,z]}       horizontal: hang, shimmy (A/D), swing (W/S pump), jump to let go and fly
//   pipe  {x, z, y0, y1, n:[nx,nz]}    vertical, standing off a face whose outward normal is n: climb W/S, jump off
//   rope  {x, z, top, len}             hanging from (x, top, z): climb W/S, swing (W/S pump toward where you look)
// Boxes are [x, z, w, d, top] like night-district walls (bottom at the street).
// `hay`: carts heaped with leaves and petals under the high roofs: a fall steered into one is a soft landing (parkour.js,
// the leap of faith). Each has open air above it and a roof 10 to 30 m up within a leap; off the roads and the doors.
(function(root){
 // Monkey bars across the road's east verge, a high swing bar beside them.
 const east={
  grips:[...[0,1,2,3,4,5].map(i=>({type:'bar',a:[17.6,2.75,-31.6-i*1.35],b:[20.2,2.75,-31.6-i*1.35]})),
   {type:'bar',a:[23,3.05,-35.5],b:[25.6,3.05,-35.5]}],
  boxes:[[17.5,-31,.16,.16,2.9],[20.3,-31,.16,.16,2.9],[17.5,-38.9,.16,.16,2.9],[20.3,-38.9,.16,.16,2.9],[22.9,-35.5,.16,.16,3.2],[25.7,-35.5,.16,.16,3.2]],
  beams:[[17.5,2.85,-31,17.5,2.85,-38.9],[20.3,2.85,-31,20.3,2.85,-38.9]]
 };
 // West verge: a tower with a drainpipe up its face, and two ropes from a gantry to swing between.
 const west={
  grips:[{type:'pipe',x:1.78,z:-33,y0:.2,y1:4.15,n:[1,0]},{type:'rope',x:4.4,z:-34.6,top:6.4,len:5.3},{type:'rope',x:4.4,z:-38.4,top:6.4,len:5.3}],
  boxes:[[.6,-33,2.2,2.2,4.2],[4.4,-32.6,.2,.2,6.6],[4.4,-40.4,.2,.2,6.6]],
  beams:[[4.4,6.5,-32.6,4.4,6.5,-40.4]]
 };
 // The Yard (east of the road, behind the Observatory): a wall-jump chimney, a pipe tower, a swing-bar run and ropes.
 const yard={
  grips:[{type:'pipe',x:66,z:-67.82,y0:.2,y1:7.9,n:[0,-1]},
   ...[0,1,2].map(i=>({type:'bar',a:[62.6+i*3.1,4.1,-79.6],b:[62.6+i*3.1,4.1,-77.4]})),
   {type:'rope',x:69.4,z:-71.6,top:7.6,len:5.6},{type:'rope',x:69.4,z:-75.4,top:7.6,len:5.6}],
  boxes:[
   [59,-71,.6,6,6],[62.8,-71,.6,6,6],[57.4,-71,2.6,6,6],           // chimney walls, and a roof to climb out onto
   [66,-66.6,2.2,2.2,8],                                              // pipe tower
   [62.6,-79.7,.16,.16,4.25],[62.6,-77.3,.16,.16,4.25],[65.7,-79.7,.16,.16,4.25],[65.7,-77.3,.16,.16,4.25],[68.8,-79.7,.16,.16,4.25],[68.8,-77.3,.16,.16,4.25],
   [71.4,-78.5,2.2,3,3],                                              // landing deck after the bars
   [69.4,-69.8,.2,.2,7.8],[69.4,-77.2,.2,.2,7.8]                      // rope gantry posts
  ],
  beams:[[69.4,7.7,-69.8,69.4,7.7,-77.2],[62.6,4.15,-79.7,68.8,4.15,-79.7],[62.6,4.15,-77.3,68.8,4.15,-77.3]]
 };
 // Over the rooftops of Nu Apple (found by measuring the roofs: tools/movement/roof-routes.js): narrow timber walkways
 // across the gaps between roofs, and zip lines from a high roof down to a lower one ([high end], [low end], the cable
 // 2.3 m over the high roof and 1.9 m over the low one, so you can reach up and grab it).
 const walks=[[-73.5,10.5,-73.5,-73.5,11.45,-60.5],[-24.5,11.45,-65.5,-39.5,12,-65.5],[-14.5,8.8,-92.5,-14.5,11.45,-65.5],[-60.5,9.6,-73.5,-53.5,7,-44.5]];
 const zips=[[-51.5,14.3,-76.5,-23.5,8.9,-104.5],[-68.5,15.1,-73.5,-45.5,8.9,-44.5],[-13.5,13.75,-65.5,-37.5,8.9,-38.5],[63.5,15.8,-65.5,44.5,10.9,-37.5],[86.5,32.3,-49.5,69.5,27.9,-32.5]];
 const roofs={grips:zips.map(z=>({type:'zip',a:z.slice(0,3),b:z.slice(3)})),boxes:[],beams:[]};
 const sets=[east,west,yard,roofs];
 const grips=sets.flatMap(s=>s.grips).map((g,i)=>Object.freeze({...g,id:i}));
 const boxes=sets.flatMap(s=>s.boxes).map(([x,z,w,d,top])=>Object.freeze({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,top,bottom:-1,wall:true,grip:true}));
 const beams=sets.flatMap(s=>s.beams);
 // A walkway is a row of small boards (boxes with a bottom, so the street stays open beneath), each a little higher
 // or lower than the last, run 0.6 m onto each roof.
 const walkLine=w=>{const [ax,ay,az,bx,by,bz]=w,L=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/L,uz=(bz-az)/L;return {a:[ax-ux*.6,ay,az-uz*.6],b:[bx+ux*.6,by,bz+uz*.6],L:L+1.2,ux,uz};};
 for(const w of walks){const l=walkLine(w),n=Math.ceil(l.L/.35);for(let i=0;i<=n;i++){const t=i/n,x=l.a[0]+(l.b[0]-l.a[0])*t,z=l.a[2]+(l.b[2]-l.a[2])*t,y=l.a[1]+(l.b[1]-l.a[1])*t;
  boxes.push(Object.freeze({minX:x-.27,maxX:x+.27,minZ:z-.27,maxZ:z+.27,top:y,bottom:y-.3,wall:false,grip:true,walk:true}));}}
 // The zip lines' iron posts, standing on the roofs.
 for(const z of zips)for(const [x,y,zz,lift] of [[z[0],z[1],z[2],2.3],[z[3],z[4],z[5],1.9]]){boxes.push(Object.freeze({minX:x-.09,maxX:x+.09,minZ:zz-.09,maxZ:zz+.09,top:y+.35,bottom:y-lift,wall:true,grip:true}));}
 // [x, z, turned a quarter]
 const hay=[[-23.5,-42.5,1],[44.5,-30.5,0],[50.5,-71.5,1],[-23.5,-88.5,0],[-37.5,-30.5,0],[-35.5,-56.5,1],[-52.5,-84.5,0],[-54.5,-53.5,1],[-68.5,-67.5,0],[63.5,-56.5,0],[56.5,-61.5,0],[54.5,-86.5,0],[81.5,-45.5,1]]
  .map(([x,z,turn])=>Object.freeze({x,z,w:turn?1.8:2.8,d:turn?2.8:1.8,top:.8,turn:!!turn}));
 for(const h of hay)boxes.push(Object.freeze({minX:h.x-h.w/2,maxX:h.x+h.w/2,minZ:h.z-h.d/2,maxZ:h.z+h.d/2,top:h.top,bottom:-1,hay:true}));
 const onCart=(x,z,m=0)=>hay.some(h=>Math.abs(x-h.x)<h.w/2+m&&Math.abs(z-h.z)<h.d/2+m);
 // The carts: weathered planks on four spoked wheels, a lumpy heap, and loose leaves and petals over it (one draw call).
 function buildCarts(T){
  const g=new T.Group();g.name='Leaf carts';let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  const tex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;};
  const plank=tex(256,256,c=>{for(let i=0;i<5;i++){c.fillStyle=['#6b4a2c','#74522f','#5f4127','#7a5835','#694829'][i];c.fillRect(0,i*51.2,256,50);for(let k=0;k<26;k++){c.strokeStyle=`rgba(${rnd()<.5?'30,18,8':'150,112,70'},${.1+rnd()*.2})`;c.beginPath();const y=i*51.2+rnd()*50;c.moveTo(0,y);c.bezierCurveTo(80,y+rnd()*6-3,170,y+rnd()*6-3,256,y);c.stroke();}c.fillStyle='#1c1109';c.fillRect(0,i*51.2+49,256,3);}});
  const litter=tex(256,256,c=>{c.fillStyle='#39431f';c.fillRect(0,0,256,256);for(let i=0;i<1500;i++){c.fillStyle=['#5d6d2c','#7d8437','#9a8a3a','#46572a','#8d5f2c','#a8343c','#2d381b'][i%7];c.save();c.translate(rnd()*256,rnd()*256);c.rotate(rnd()*6.3);c.beginPath();c.ellipse(0,0,4+rnd()*6,1.8+rnd()*2.4,0,0,6.3);c.fill();c.restore();}});
  const wood=new T.MeshStandardMaterial({map:plank,roughness:.9}),iron=new T.MeshStandardMaterial({color:0x2a2622,roughness:.6,metalness:.6}),heap=new T.MeshStandardMaterial({map:litter,roughness:1}),leafM=new T.MeshStandardMaterial({color:0xffffff,roughness:.85,side:T.DoubleSide});
  for(const m of [wood,iron,heap,leafM]){m.userData.mxKind='form';m.userData.mxWash=false;}// matrix-world.js: no scanned stone over them
  const cube=new T.BoxGeometry(1,1,1),rim=new T.TorusGeometry(.4,.035,6,24),hub=new T.CylinderGeometry(.07,.07,.14,10),leaf=new T.CircleGeometry(.075,5);leaf.scale(1.5,.7,1);
  {const p=leaf.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,-Math.abs(p.getY(i))*.5);leaf.computeVertexNormals();}
  const moundH=(u,v)=>{const e=Math.max(0,1-Math.pow(Math.abs(u),3.2))*Math.max(0,1-Math.pow(Math.abs(v),3.2));return .62+e*(.5+.12*Math.sin(u*5+v*3)+.09*Math.sin(v*7-u*4));};
  const N=230,leaves=new T.InstancedMesh(leaf,leafM,N*hay.length),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),SC=new T.Vector3(),col=new T.Color();leaves.name='Cart leaves';let n=0;
  for(const h of hay){
   const c=new T.Group();c.position.set(h.x,0,h.z);if(h.turn)c.rotation.y=Math.PI/2;g.add(c);
   const part=(mat,x,y,z,sx,sy,sz)=>{const m=new T.Mesh(cube,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;c.add(m);return m;};
   part(wood,0,.42,0,2.7,.08,1.5);for(const s of [-1,1]){part(wood,0,.66,s*.75,2.8,.42,.06);part(wood,s*1.37,.62,0,.06,.36,1.5);for(const k of [-1.3,0,1.3])part(wood,k,.66,s*.8,.08,.56,.06);part(wood,-1.95,.5,s*.5,1.2,.07,.07);}
   for(const wx of [-.85,.85]){part(iron,wx,.4,0,.06,.06,1.8);for(const s of [-1,1]){const r=new T.Mesh(rim,wood);r.position.set(wx,.4,s*.88);r.castShadow=true;c.add(r);const b=new T.Mesh(hub,iron);b.position.copy(r.position);b.rotation.x=Math.PI/2;c.add(b);for(let k=0;k<4;k++){const sp=part(wood,wx,.4,s*.88,.76,.045,.035);sp.rotation.z=k*Math.PI/4;}}}
   const geo=new T.PlaneGeometry(2.66,1.44,18,10);geo.rotateX(-Math.PI/2);{const p=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<p.count;i++){p.setY(i,moundH(p.getX(i)/1.33,p.getZ(i)/.72));uv.setXY(i,uv.getX(i)*2.4,uv.getY(i)*1.3);}geo.computeVertexNormals();}
   const m=new T.Mesh(geo,heap);m.castShadow=m.receiveShadow=true;c.add(m);c.updateMatrixWorld(true);
   for(let i=0;i<N;i++){let u=rnd()*2-1,v=rnd()*2-1,y;const spill=i>N-34;if(spill){const a=rnd()*6.3,r=1+rnd()*.8;u=Math.cos(a)*r*1.25;v=Math.sin(a)*r*1.9;y=.02;}else y=moundH(u,v)+.02;
    V.set(u*1.33,y,v*.72).applyMatrix4(c.matrixWorld);E.set(-Math.PI/2+(rnd()-.5)*(spill?.3:1.3),(rnd()-.5)*(spill?.3:1.1),rnd()*6.3);Q.setFromEuler(E);const s=.75+rnd()*.8;SC.set(s,s,s);leaves.setMatrixAt(n,M.compose(V,Q,SC));
    const k=rnd();col.set(k<.36?0x6d7d30:k<.6?0x93923c:k<.76?0xb08a35:k<.9?0xb5323f:0xe0b9ae);leaves.setColorAt(n++,col);}
  }
  leaves.frustumCulled=false;leaves.receiveShadow=true;leaves.raycast=()=>{};g.add(leaves);
  root.mergeStaticMeshes?.(T,g,{skip:o=>o===leaves});
  g.traverse(o=>{if(o.isMesh){o.updateMatrix();o.matrixAutoUpdate=false;}});return g;
 }

 // Client visuals, in the old civilization's own materials (night-district.js): grained sage plaster bodies on cream
 // marble plinths and cornices with a charcoal band, fluted marble columns with capitals, carved lintels, brass bars
 // with finials, a verdigris copper drainpipe on brass collars, hemp ropes on brass rings, and amber lanterns.
 // Static meshes are frozen (no per-frame matrix work); only held ropes move.
 function mount(T,scene,{getPose=null}={}){
  if(!T||!scene||scene.getObjectByName('Parkour grips'))return null;
  const group=new T.Group();group.name='Parkour grips';
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const pc=canvas.getContext('2d');pc.fillStyle='#d9dbd5';pc.fillRect(0,0,256,256);
  for(let i=0;i<9000;i++){const shade=185+(i*17%55);pc.fillStyle=`rgba(${shade},${shade},${shade},.18)`;pc.fillRect((i*71)%256,(i*131+Math.floor(i/256)*7)%256,1+(i%3),1+(i%2));}
  const grain=new T.CanvasTexture(canvas);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.colorSpace=T.SRGBColorSpace;
  const plaster=new T.MeshStandardMaterial({map:grain,color:0xbec5bd,roughness:.94,bumpMap:grain,bumpScale:.018});
  const marble=plaster.clone();marble.color.set(0xd9d8c5);marble.roughness=.63;
  const charcoal=new T.MeshStandardMaterial({color:0x151d20,roughness:.92});
  const brass=new T.MeshStandardMaterial({color:0x948455,metalness:.72,roughness:.38});
  const copper=new T.MeshStandardMaterial({color:0x6a9c93,emissive:0x1e3432,emissiveIntensity:.3,metalness:.3,roughness:.49});
  const glow=new T.MeshStandardMaterial({color:0xe6cd9e,emissive:0xffb34f,emissiveIntensity:.9,roughness:.45});
  const steel=new T.MeshStandardMaterial({color:0x8e979b,metalness:.7,roughness:.42});
  const hemp=new T.MeshStandardMaterial({color:0x7d6a48,roughness:.97});
  const mats=[plaster,marble,charcoal,brass,copper,glow,hemp,steel];
  const cube=new T.BoxGeometry(1,1,1),fluted=new T.CylinderGeometry(1,1,1,16),round=new T.CylinderGeometry(1,1,1,10),ball=new T.SphereGeometry(1,14,10),ring=new T.TorusGeometry(1,.18,8,18);
  const geos=[cube,fluted,round,ball,ring];
  const add=(geo,mat,x,y,z,sx,sy,sz,parent=group)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
  const rod=(a,b,r,mat,geo=round)=>{const A=new T.Vector3(a[0],a[1],a[2]),B=new T.Vector3(b[0],b[1],b[2]),m=add(geo,mat,0,0,0,r,A.distanceTo(B),r);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return m;};
  const lantern=(x,y,z)=>{add(cube,brass,x,y+.02,z,.2,.04,.2);add(cube,glow,x,y+.16,z,.12,.22,.12);add(cube,brass,x,y+.3,z,.22,.04,.22);add(ball,brass,x,y+.37,z,.04,.04,.04);};
  for(const b of boxes){if(b.hay||b.walk||b.bottom>-1)continue;// carts, walkways and zip posts are drawn on their own
   const w=b.maxX-b.minX,d=b.maxZ-b.minZ,x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2,h=b.top;
   if(w<.3&&d<.3){// a fluted marble column: base, shaft, capital; tall gantry columns carry a lantern, bar posts a finial
    const r=Math.max(w,d)/2+.015;add(cube,marble,x,.08,z,r*3.4,.16,r*3.4);add(fluted,marble,x,(h-.12)/2+.08,z,r,h-.28,r);add(cube,marble,x,h-.07,z,r*3.2,.14,r*3.2);
    if(h>5)lantern(x,h,z);else add(ball,brass,x,h+.05,z,.06,.06,.06);continue;}
   // a plastered block on a marble plinth, a charcoal band two-thirds up, a marble cornice; tall ones get pilasters
   add(cube,marble,x,.17,z,w+.14,.34,d+.14);add(cube,plaster,x,.34+(h-.5)/2,z,w,h-.5,d);
   add(cube,charcoal,x,h*.66,z,w+.02,.09,d+.02);add(cube,marble,x,h-.08,z,w+.2,.16,d+.2);add(cube,marble,x,h-.19,z,w+.08,.06,d+.08);
   if(h>=5)for(const [px,pz] of [[b.minX,b.minZ],[b.minX,b.maxZ],[b.maxX,b.minZ],[b.maxX,b.maxZ]])add(cube,marble,px,.34+(h-.6)/2,pz,.16,h-.6,.16);
   if(h>=7)lantern(x,h,z);
  }
  // carved marble lintels between columns, with a charcoal groove underneath
  for(const [x1,y1,z1,x2,y2,z2] of beams){const alongX=Math.abs(x2-x1)>Math.abs(z2-z1),len=Math.hypot(x2-x1,z2-z1)+.3,x=(x1+x2)/2,z=(z1+z2)/2,y=(y1+y2)/2;
   add(cube,marble,x,y+.04,z,alongX?len:.22,.18,alongX?.22:len);add(cube,charcoal,x,y-.06,z,alongX?len-.2:.1,.03,alongX?.1:len-.2);}
 // Timber walkways: a plank on joists, with iron brackets where it rests on the roofs.
  const oak=document.createElement('canvas');oak.width=512;oak.height=128;{const c=oak.getContext('2d');let seed=23;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;c.fillStyle='#7b5a3a';c.fillRect(0,0,512,128);
   for(let i=0;i<170;i++){const y=rnd()*128,x=rnd()*400-60,l=60+rnd()*420,w=rnd()*5-2.5;c.strokeStyle=rnd()<.62?`rgba(36,22,12,${.08+rnd()*.26})`:`rgba(196,158,112,${.06+rnd()*.16})`;c.lineWidth=.6+rnd()*1.5;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+l*.3,y+w,x+l*.7,y-w,x+l,y+w);c.stroke();}
   for(let i=0;i<4;i++){const x=40+rnd()*430,y=14+rnd()*100;for(let k=5;k>0;k--){c.strokeStyle=`rgba(34,19,9,${.5-k*.07})`;c.lineWidth=1.2;c.beginPath();c.ellipse(x,y,k*3.4,k*1.5,0,0,7);c.stroke();}}}
  const boards=new T.CanvasTexture(oak);boards.wrapS=boards.wrapT=T.RepeatWrapping;boards.colorSpace=T.SRGBColorSpace;boards.anisotropy=4;
  const timber=new T.MeshStandardMaterial({map:boards,roughness:.88});mats.push(timber);
  for(const m of [timber,hemp,steel,charcoal]){m.userData.mxKind='form';m.userData.mxWash=false;}// matrix-world.js: no scanned stone over wood, rope and iron
  let cut=0;// a board's own geometry: the grain runs along it in metres, a different stretch of the picture for each
  for(const w of walks){const l=walkLine(w),A=new T.Vector3(...l.a),B=new T.Vector3(...l.b),long=A.distanceTo(B),m=new T.Object3D();m.position.copy(A).add(B).multiplyScalar(.5);m.position.y-=.035;m.lookAt(B.x,B.y-.035,B.z);
   const part=(mat,x,y,z,sx,sy,sz)=>{let g=cube;if(mat===timber){g=cube.clone();geos.push(g);cut++;const across=sx>sz,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const X=p.getX(i)*sx,Y=p.getY(i)*sy,Z=p.getZ(i)*sz,along=across?X:Z,side=Math.abs(n.getY(i))>.5?(across?Z:X):Y;uv.setXY(i,along/1.7+cut*.37,side/.42+cut*.23);}}
    const o=add(g,mat,0,0,0,sx,sy,sz);o.position.copy(m.position);o.quaternion.copy(m.quaternion);o.translateX(x);o.translateY(y);o.translateZ(z);return o;};
   // two boards laid side by side in lengths, their joints staggered, on battens and joists; an iron strap over each end
   for(const s of [-1,1]){const cuts=[-long/2];for(let at=-long/2+(s>0?2.6:1.5);at<long/2-.8;at+=2.6)cuts.push(at);cuts.push(long/2);for(let i=1;i<cuts.length;i++)part(timber,s*.107,(i%2?0:-.006),(cuts[i-1]+cuts[i])/2,.2,.07,cuts[i]-cuts[i-1]-.012);}
   for(let at=-long/2+.45;at<long/2-.2;at+=1.3)part(timber,0,-.055,at,.5,.045,.1);
   for(const e of [-1,1]){part(charcoal,0,.04,e*(long/2-.22),.44,.012,.07);for(const s of [-1,1])part(brass,s*.12,.05,e*(long/2-.22),.026,.014,.026);}
   for(const s of [-1,1]){part(timber,s*.19,-.135,0,.06,.12,long);}
   for(const P of [A,B])add(cube,charcoal,P.x,P.y-.12,P.z,.5,.1,.5);}
  // Zip lines: a steel cable between two iron posts. A post stands on a bolted plate, two stays lean against the pull of
  // the cable from behind, and at its head the cable runs over a grooved wheel held between two cheeks.
  for(const g of grips)if(g.type==='zip'){rod(g.a,g.b,.022,steel);
   for(const [e,o,lift] of [[g.a,g.b,2.3],[g.b,g.a,1.9]]){
    const n=Math.hypot(o[0]-e[0],o[2]-e[2])||1,dx=(o[0]-e[0])/n,dz=(o[2]-e[2])/n,foot=e[1]-lift,at=(f,u,v)=>[e[0]+dx*f-dz*u,e[1]+v,e[2]+dz*f+dx*u];
    rod([e[0],foot,e[2]],[e[0],e[1]+.35,e[2]],.055,charcoal);add(ball,brass,e[0],e[1]+.38,e[2],.07,.07,.07);
    add(fluted,charcoal,e[0],foot+.025,e[2],.24,.05,.24);add(fluted,charcoal,e[0],foot+.12,e[2],.085,.16,.085);
    for(let k=0;k<6;k++){const a=k*Math.PI/3;add(round,brass,e[0]+Math.cos(a)*.18,foot+.06,e[2]+Math.sin(a)*.18,.02,.03,.02);}
    for(const v of [-.32,.2])add(fluted,brass,e[0],e[1]+v,e[2],.072,.05,.072);
    for(const u of [-1,1]){rod(at(-.03,u*.03,-.32),at(-.75,u*.42,.03-lift),.024,charcoal);const q=at(-.75,u*.42,.02-lift);add(fluted,charcoal,q[0],q[1],q[2],.09,.04,.09);
     rod(at(0,u*.06,0),at(.3,u*.06,0),.022,charcoal);}
    const c=at(.22,0,-.075);rod(at(.22,-.09,-.075),at(.22,.09,-.075),.016,brass);
    const wheel=add(ring,brass,c[0],c[1],c[2],.075,.075,.13);wheel.rotation.y=Math.atan2(-dz,dx);rod(at(.22,-.012,-.075),at(.22,.012,-.075),.07,charcoal);}}
  const ropes=[];
  for(const g of grips){
   if(g.type==='bar'){rod(g.a,g.b,.034,brass);for(const e of [g.a,g.b])add(ball,brass,e[0],e[1],e[2],.055,.055,.055);}
   else if(g.type==='pipe'){const out=[g.n[0],g.n[1]];rod([g.x,g.y0-.25,g.z],[g.x,g.y1+.08,g.z],.055,copper);add(ball,copper,g.x,g.y1+.1,g.z,.07,.05,.07);
    for(let y=g.y0+.5;y<g.y1;y+=1.1){add(round,brass,g.x,y,g.z,.075,.07,.075);add(cube,charcoal,g.x-out[0]*.13,y,g.z-out[1]*.13,Math.abs(out[1])>.5?.05:.2,.05,Math.abs(out[0])>.5?.05:.2);}}
   else if(g.type==='rope'){const holder=new T.Group();holder.userData.dynamicShadow=true;holder.position.set(g.x,g.top,g.z);group.add(holder);
    const ringM=add(ring,brass,g.x,g.top+.02,g.z,.08,.08,.08);ringM.rotation.x=Math.PI/2;
    add(round,hemp,0,-g.len/2,0,.032,g.len,.032,holder);for(let y=.9;y<g.len-.3;y+=1.1)add(ring,hemp,0,-y,0,.045,.045,.045,holder).rotation.x=Math.PI/2;
    add(ball,hemp,0,-g.len,0,.08,.09,.08,holder);ropes.push({g,m:holder});}
  }
  // One mesh per material for everything that never moves (222 draw calls -> a handful, in the main and shadow pass).
  root.mergeStaticMeshes?.(T,group,{skip:o=>ropes.some(r=>r.m===o)});
  group.traverse(o=>{if(o.isMesh&&!ropes.some(r=>r.m===o.parent)){o.updateMatrix();o.matrixAutoUpdate=false;}});
  scene.add(group);
  // Beyond Eden (not the expedition page): the blocks take the scanned walls and their dirt instead of bare white.
  if(!document.body?.classList.contains('expedition-entry'))window.edenMatrix?.surface(T,group,{kind:'stone'});
  // The carts keep their own wood and leaves.
  group.add(buildCarts(T));
  const tmp=new T.Vector3(),down=new T.Vector3(0,-1,0);
  return {group,update(){const pose=getPose?.();for(const {g,m} of ropes){if(pose&&pose.id===g.id){tmp.set(pose.dx,-1,pose.dz).normalize();m.quaternion.setFromUnitVectors(down,tmp);}else if(m.quaternion.w<1)m.quaternion.identity();}},
   dispose(){scene.remove(group);geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());grain.dispose();boards.dispose();}};
 }
 root.parkourGrips=Object.freeze({version:1,grips,boxes,hay,onCart,walks,mount});
})(typeof window==='object'?window:globalThis);
