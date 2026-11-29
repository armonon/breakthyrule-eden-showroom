'use strict';
// Fort renderer: turns the cell masks of fort-rules.js into meshes.
//
// Cells are never drawn as cubes. Each piece type has a lattice of corner points, one per cell corner, pushed about
// by a fixed hash: neighbouring cells share their corners, so the chunks interlock exactly, and corners on the
// outside of a piece only slide along its surface, so pieces still sit flush. An undamaged piece shows only its
// outer skin with a texture laid over it by world position, so no cell lines are visible. Where a cell is missing,
// its neighbours show a rough broken face across the wall's thickness.
//
// Standing pieces are merged into one mesh per material per 12 m tile and rebuilt only when a piece in the tile
// changes. Falling groups get their own closed mesh (groupMesh). Dust, chips and flashes are one Points object.
(function(root){
root.createFortRenderer=function({T,scene,world,phone=false,shadows=false}){
 const F=root.FortRules,CELL=F.CELL,TILE=24,JITTER=.36,UV=1/2.6;
 const rng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};

 /* --------------------------------------------------------------- textures */
 const SIZE=phone?256:512;
 function canvas(){const c=document.createElement('canvas');c.width=c.height=SIZE;return c;}
 function finish(c){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=phone?1:4;return t;}
 // Rubble masonry: small irregular stones (a wrapped Voronoi pattern, flattened so they lie in rough beds) with thin
 // mortar between, so it tiles and has no courses to line up with the cells.
 function stoneTexture(){
  const c=canvas(),g=c.getContext('2d'),img=g.createImageData(SIZE,SIZE),d=img.data,GX=9,GY=15,r=rng(11),sx=[],sy=[],tone=[],warm=[];
  for(let i=0;i<GX*GY;i++){sx.push((i%GX+.1+r()*.8)/GX);sy.push((Math.floor(i/GX)+.15+r()*.7)/GY);tone.push(.84+r()*.2);warm.push(r()*.07-.035);}
  const TAU=Math.PI*2;
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
   const u=x/SIZE,v=y/SIZE,cx=Math.floor(u*GX),cy=Math.floor(v*GY);let d1=9,d2=9,id=0;
   for(let oy=-2;oy<=2;oy++)for(let ox=-1;ox<=1;ox++){const i=((cy+oy+GY)%GY)*GX+(cx+ox+GX)%GX;let dx=sx[i]-u,dy=sy[i]-v;dx-=Math.round(dx);dy-=Math.round(dy);
    const dd=dx*dx+dy*dy*2.4;if(dd<d1){d2=d1;d1=dd;id=i;}else if(dd<d2)d2=dd;}
   const edge=Math.sqrt(d2)-Math.sqrt(d1),m=edge<.004?0:edge<.016?(edge-.004)/.012:1;
   const grain=((F.hash(x,y,5,1)&255)/255-.5)*.13+((F.hash(x>>2,y>>2,6,2)&255)/255-.5)*.07;
   const weather=.05*Math.sin(TAU*(u+v*.5))*Math.sin(TAU*(v*2-u))+.04*Math.sin(TAU*(u*3+.2))*Math.sin(TAU*v);
   const t=(tone[id]+grain+weather-Math.sqrt(d1)*.5)*(.6+.4*m),o=(y*SIZE+x)*4,w=warm[id];
   d[o]=Math.min(255,158*t*(1+w));d[o+1]=Math.min(255,153*t);d[o+2]=Math.min(255,143*t*(1-w));d[o+3]=255;}
  g.putImageData(img,0,0);return finish(c);
 }
 function woodTexture(){
  const c=canvas(),g=c.getContext('2d'),r=rng(23),S=SIZE;g.fillStyle='#6b4a2c';g.fillRect(0,0,S,S);
  let x=0;while(x<S){const w=Math.min(S-x,S*(.1+r()*.1)),l=34+r()*16;
   g.fillStyle=`hsl(${24+r()*10},${38+r()*14}%,${l}%)`;g.fillRect(x,0,w,S);
   for(let k=0;k<26;k++){const gx=x+r()*w;g.strokeStyle=`rgba(${r()<.5?30:210},${r()<.5?18:170},${r()<.5?8:120},${.05+r()*.12})`;g.lineWidth=.6+r()*1.6;
    g.beginPath();g.moveTo(gx,0);g.bezierCurveTo(gx+r()*6-3,S*.3,gx+r()*6-3,S*.7,gx,S);g.stroke();}
   if(r()<.6){const ky=r()*S,kx=x+w*(.25+r()*.5),kr=3+r()*5;g.fillStyle='rgba(40,24,12,.55)';g.beginPath();g.ellipse(kx,ky,kr*.7,kr,0,0,6.3);g.fill();}
   const ey=r()*S;g.fillStyle='rgba(20,12,6,.6)';g.fillRect(x,ey,w,Math.max(1.5,S/256));
   g.fillStyle='rgba(18,10,5,.75)';g.fillRect(x+w-Math.max(1.5,S/200),0,Math.max(1.5,S/200),S);x+=w;}
  return finish(c);
 }
 function thatchTexture(){
  const c=canvas(),g=c.getContext('2d'),r=rng(37),S=SIZE;g.fillStyle='#a58a4a';g.fillRect(0,0,S,S);
  for(let band=0;band<4;band++){const y0=band*S/4,grad=g.createLinearGradient(0,y0,0,y0+S/4);grad.addColorStop(0,'rgba(40,28,10,.5)');grad.addColorStop(.3,'rgba(40,28,10,0)');g.fillStyle=grad;g.fillRect(0,y0,S,S/4);}
  for(let k=0;k<(phone?1600:5200);k++){const x=r()*S,y=r()*S,len=S*(.05+r()*.11);g.strokeStyle=`hsla(${38+r()*14},${40+r()*25}%,${38+r()*34}%,${.35+r()*.4})`;g.lineWidth=.7+r()*1.3;
   g.beginPath();g.moveTo(x,y);g.lineTo(x+r()*5-2.5,y+len);g.stroke();if(y+len>S){g.beginPath();g.moveTo(x,y-S);g.lineTo(x,y+len-S);g.stroke();}}
  return finish(c);
 }
 function metalTexture(){
  const c=canvas(),g=c.getContext('2d'),r=rng(51),S=SIZE;g.fillStyle='#5b6068';g.fillRect(0,0,S,S);
  for(let k=0;k<900;k++){g.strokeStyle=`rgba(${r()<.5?255:0},${r()<.5?255:0},${r()<.5?255:0},${.02+r()*.05})`;g.lineWidth=.6;const x=r()*S,y=r()*S;g.beginPath();g.moveTo(x,y);g.lineTo(x+r()*40-20,y+r()*6-3);g.stroke();}
  for(let k=0;k<26;k++){const x=r()*S,y=r()*S,rad=S*(.02+r()*.07),grad=g.createRadialGradient(x,y,0,x,y,rad);grad.addColorStop(0,`rgba(${120+r()*40},${58+r()*20},24,.5)`);grad.addColorStop(1,'rgba(120,60,24,0)');g.fillStyle=grad;g.fillRect(x-rad,y-rad,rad*2,rad*2);}
  for(let i=0;i<2;i++){const q=i*S/2;g.fillStyle='rgba(15,17,20,.75)';g.fillRect(q,0,Math.max(2,S/170),S);g.fillRect(0,q,S,Math.max(2,S/170));g.fillStyle='rgba(255,255,255,.14)';g.fillRect(q+Math.max(2,S/170),0,1,S);g.fillRect(0,q+Math.max(2,S/170),S,1);
   for(let k=0;k<8;k++){const p=(k+.5)*S/8;for(const [x,y] of [[q+S*.03,p],[p,q+S*.03]]){g.fillStyle='#2b2e33';g.beginPath();g.arc(x,y,S/110,0,6.3);g.fill();g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(x-S/400,y-S/400,S/260,0,6.3);g.fill();}}}
  return finish(c);
 }
 function groundTexture(){
  const c=canvas(),g=c.getContext('2d'),img=g.createImageData(SIZE,SIZE),d=img.data;
  // Smooth wrapped noise: random values on a coarse grid, blended between.
  const layer=(cells,salt)=>{const out=new Float32Array(SIZE*SIZE),step=SIZE/cells,val=(i,j)=>(F.hash((i+cells)%cells,(j+cells)%cells,salt,8)&1023)/1023;
   for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const fx=x/step,fy=y/step,i=Math.floor(fx),j=Math.floor(fy);let a=fx-i,b=fy-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
    out[y*SIZE+x]=(val(i,j)*(1-a)+val(i+1,j)*a)*(1-b)+(val(i,j+1)*(1-a)+val(i+1,j+1)*a)*b;}return out;};
  const big=layer(5,1),mid=layer(17,2),small=layer(61,3);
  for(let i=0;i<SIZE*SIZE;i++){const fine=(F.hash(i%SIZE,Math.floor(i/SIZE),1,4)&255)/255,dirt=Math.max(0,Math.min(1,(big[i]*.6+mid[i]*.4-.56)*7)),t=.7+small[i]*.3+fine*.14+mid[i]*.12,o=i*4;
   d[o]=(84+dirt*38)*t;d[o+1]=(112-dirt*18)*t;d[o+2]=(56+dirt*10)*t;d[o+3]=255;}
  g.putImageData(img,0,0);return finish(c);
 }
 const maps={stone:stoneTexture(),wood:woodTexture(),thatch:thatchTexture(),metal:metalTexture()};
 const materials={};
 for(const name of F.MATERIAL_NAMES)materials[name]=new T.MeshLambertMaterial({map:maps[name],vertexColors:true});
 // The colour a broken face is multiplied by: the inside of the material, paler and drier than its weathered skin.
 const CORE={stone:[.9,.88,.85],wood:[1.3,1.16,.92],thatch:[1.1,1.05,.8],metal:[1.45,1.45,1.5]};
 const DUST={stone:[.72,.7,.66],wood:[.62,.48,.32],thatch:[.74,.66,.4],metal:[.5,.5,.53]};

 /* ---------------------------------------------------------------- lattice */
 const lattices=new Map();
 function lattice(t){
  let L=lattices.get(t.name);if(L)return L;
  const W1=t.W+1,H1=t.H+1,D1=t.D+1;L=new Float32Array(W1*H1*D1*3);
  for(let k=0;k<D1;k++)for(let j=0;j<H1;j++)for(let i=0;i<W1;i++){
   const h=F.hash(t.index*131+7,i,j,k),h2=F.hash(t.index*17+3,k,i,j);let u=i,v=j,w=k;
   // On a slope the corners stay in line along the run, so the sloping face is one clean plane.
   if(i>0&&i<t.W&&!t.slope)u+=((h&1023)/1023-.5)*2*JITTER;if(j>0&&j<t.H)v+=(((h>>>10)&1023)/1023-.5)*2*JITTER;if(k>0&&k<t.D)w+=((h2&1023)/1023-.5)*2*JITTER;
   if(t.slope){const plane=t.slope.rise*u+t.slope.lift,top=Math.min(t.H,plane),bottom=t.slope.thick?Math.max(0,plane-t.slope.thick):0;v=Math.max(bottom,Math.min(top,v));}
   const o=(i+W1*(j+H1*k))*3;L[o]=u;L[o+1]=v;L[o+2]=w;}
  lattices.set(t.name,L);return L;
 }
 // Faces of a cell: neighbour offset and its four corners, counter-clockwise seen from outside.
 const FACES=[
  [1,0,0,[1,0,0,1,1,0,1,1,1,1,0,1]],[-1,0,0,[0,0,0,0,0,1,0,1,1,0,1,0]],
  [0,1,0,[0,1,0,0,1,1,1,1,1,1,1,0]],[0,-1,0,[0,0,0,1,0,0,1,0,1,0,0,1]],
  [0,0,1,[0,0,1,1,0,1,1,1,1,0,1,1]],[0,0,-1,[0,0,0,0,1,0,1,1,0,1,0,0]]];
 const newBuffer=()=>({pos:[],nor:[],uv:[],col:[],idx:[]});
 const bufferFor=(bufs,mat)=>bufs[mat]||(bufs[mat]=newBuffer());
 function pushVertex(b,p,n,r,g,bl){
  b.pos.push(p[0],p[1],p[2]);b.nor.push(n[0],n[1],n[2]);b.col.push(r,g,bl);
  const ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]),wx=p[0]+b.ox,wy=p[1]+b.oy,wz=p[2]+b.oz;
  if(ay>=ax&&ay>=az)b.uv.push(wx*UV,wz*UV);else if(ax>=az)b.uv.push(wz*UV,wy*UV);else b.uv.push(wx*UV,wy*UV);
 }
 const A=[0,0,0],B=[0,0,0],N=[0,0,0],M=[0,0,0];
 function normalOf(p0,p1,p2,out){A[0]=p1[0]-p0[0];A[1]=p1[1]-p0[1];A[2]=p1[2]-p0[2];B[0]=p2[0]-p0[0];B[1]=p2[1]-p0[1];B[2]=p2[2]-p0[2];
  out[0]=A[1]*B[2]-A[2]*B[1];out[1]=A[2]*B[0]-A[0]*B[2];out[2]=A[0]*B[1]-A[1]*B[0];const l=Math.hypot(out[0],out[1],out[2]);if(l<1e-7)return 0;out[0]/=l;out[1]/=l;out[2]/=l;return l;}
 // shade: one number, or four (one per corner) so damage fades across cells instead of outlining them.
 const ONE=[1,1,1,1];
 function skinFace(b,p0,p1,p2,p3,shade){
  const q=typeof shade==='number'?(ONE[0]=ONE[1]=ONE[2]=ONE[3]=shade,ONE):shade;
  // Two triangles; when a slope has squashed one of them flat, the other still draws.
  for(const [a,c,e,i,j,k] of [[p0,p1,p2,0,1,2],[p0,p2,p3,0,2,3]]){if(normalOf(a,c,e,N)<1e-5)continue;const s=b.pos.length/3;
   pushVertex(b,a,N,q[i],q[i],q[i]);pushVertex(b,c,N,q[j],q[j],q[j]);pushVertex(b,e,N,q[k],q[k],q[k]);b.idx.push(s,s+1,s+2);}
 }
 function brokenFace(b,p0,p1,p2,p3,core,seed){
  if(normalOf(p0,p1,p2,M)<1e-5&&normalOf(p0,p2,p3,M)<1e-5)return;
  // A fan round a centre point pushed in or out, so the break is faceted instead of a flat cut
  // (mostly into the standing cell: a break is a hollow, and openings stay clear).
  const h=F.hash(seed,91,17,3),push=.03-((h&255)/255)*.17,tone=.72+((h>>>8)&255)/255*.36;
  const c=[(p0[0]+p1[0]+p2[0]+p3[0])/4+M[0]*push,(p0[1]+p1[1]+p2[1]+p3[1])/4+M[1]*push,(p0[2]+p1[2]+p2[2]+p3[2])/4+M[2]*push],ring=[p0,p1,p2,p3];
  for(let k=0;k<4;k++){const a=ring[k],e=ring[(k+1)&3];if(normalOf(a,e,c,N)<1e-5)continue;const s=b.pos.length/3,t=tone*(.9+((h>>>(16+k*3))&7)/7*.2);
   pushVertex(b,a,N,core[0]*t,core[1]*t,core[2]*t);pushVertex(b,e,N,core[0]*t,core[1]*t,core[2]*t);pushVertex(b,c,N,core[0]*t*.9,core[1]*t*.9,core[2]*t*.9);b.idx.push(s,s+1,s+2);}
 }
 function boxInto(b,desc,u0,v0,w0,u1,v1,w1,origin,r,g,bl){
  const q=F.localBox(desc,u0,v0,w0,u1,v1,w1),x0=q[0]-origin[0],y0=q[1]-origin[1],z0=q[2]-origin[2],x1=q[3]-origin[0],y1=q[4]-origin[1],z1=q[5]-origin[2];
  const P=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
  for(const f of [[1,2,6,5],[0,4,7,3],[3,7,6,2],[0,1,5,4],[4,5,6,7],[0,3,2,1]]){normalOf(P[f[0]],P[f[1]],P[f[2]],N);const s=b.pos.length/3;
   for(const i of f)pushVertex(b,P[i],N,r,g,bl);b.idx.push(s,s+1,s+2,s,s+2,s+3);}
 }
 const TEAM={red:[2.2,.35,.3],blue:[.35,.6,2.3],green:[.4,1.9,.5],gold:[2.3,1.8,.4]};
 // Append a set of cells of one piece to per-material buffers. desc = {type, mat, x, y, z, rot, dmg, open, team}.
 // closed: draw every face that has no neighbour in `mask` (a loose group); otherwise faces on the ground are dropped.
 function buildCells(desc,mask,bufs,origin,closed=false){
  const t=F.TYPES[desc.type],W1=t.W+1,H1=t.H+1;
  for(const b of Object.values(bufs)){b.ox=origin[0];b.oy=origin[1];b.oz=origin[2];}
  const fresh=mat=>{const b=bufferFor(bufs,mat);b.ox=origin[0];b.oy=origin[1];b.oz=origin[2];return b;};
  if(desc.type==='ladder'){const b=fresh(desc.mat);
   for(let i=0;i<t.n;i++){if(!F.has(mask,i))continue;const u=t.cu[i],v=t.cv[i];
    boxInto(b,desc,u?1.72:.1,v,.36,u?1.9:.28,v+1,.64,origin,.9,.9,.9);boxInto(b,desc,u?1:.28,v+.42,.42,u?1.72:1,v+.58,.58,origin,1,1,1);}
   return;}
  if(desc.type==='banner'){const b=fresh('wood'),c=TEAM[desc.team]||[1.6,1.5,1.3];let top=false;
   for(let i=0;i<t.n;i++){if(!F.has(mask,i))continue;const v=t.cv[i];boxInto(b,desc,.3,v,.3,.7,v+1,.7,origin,.8,.8,.8);if(v===5)top=true;}
   if(top)boxInto(fresh('thatch'),desc,.7,3.4,.44,4.4,5.8,.56,origin,c[0],c[1],c[2]);
   return;}
  const L=lattice(t),hp=F.MATERIALS[desc.mat].hp,leafMat=desc.mat==='metal'?'metal':'wood',P=new Float32Array(L.length);
  let draw=mask;if(desc.open&&t.hasLeaf&&!closed)draw=mask.map((v,i)=>v&~t.leaf[i]);
  const px=desc.x,py=desc.y,pz=desc.z;
  for(let o=0;o<L.length;o+=3){const u=L[o],w=L[o+2];let X,Z;
   switch(desc.rot){case 0:X=u;Z=w;break;case 1:X=t.D-w;Z=u;break;case 2:X=t.W-u;Z=t.D-w;break;default:X=w;Z=t.W-u;}
   P[o]=(px+X)*CELL-origin[0];P[o+1]=(py+L[o+1])*CELL-origin[1];P[o+2]=(pz+Z)*CELL-origin[2];}
  const corner=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],shades=[1,1,1,1];
  // Damage per lattice corner: the worst of the cells that meet there, so cracks darken in soft patches.
  let hurt=null;
  if(desc.dmg){hurt=new Float32Array(L.length/3);
   for(let i=0;i<t.n;i++){const dm=desc.dmg[i];if(!(dm>0)||!F.has(draw,i))continue;const f=Math.min(1,dm/hp),u=t.cu[i],v=t.cv[i],w=t.cw[i];
    for(let c=0;c<8;c++){const o=(u+(c&1))+W1*((v+((c>>1)&1))+H1*(w+(c>>2)));if(f>hurt[o])hurt[o]=f;}}}
  for(let i=0;i<t.n;i++){if(!F.has(draw,i))continue;
   const u=t.cu[i],v=t.cv[i],w=t.cw[i],leaf=t.hasLeaf&&F.has(t.leaf,i),mat=leaf?leafMat:desc.mat,b=fresh(mat),core=CORE[mat];
   const base=leaf?.82:1;
   for(let f=0;f<6;f++){const face=FACES[f],nu=u+face[0],nv=v+face[1],nw=w+face[2],inside=nu>=0&&nv>=0&&nw>=0&&nu<t.W&&nv<t.H&&nw<t.D,j=inside?nu+t.W*(nw+t.D*nv):-1;
    if(inside&&F.has(draw,j))continue;
    if(!closed&&f===3&&py+v<=0)continue;
    const c=face[3];for(let k=0;k<4;k++){const o=((u+c[k*3])+W1*((v+c[k*3+1])+H1*(w+c[k*3+2])))*3;corner[k][0]=P[o];corner[k][1]=P[o+1];corner[k][2]=P[o+2];shades[k]=hurt?base*(1-.5*hurt[o/3]):base;}
    const whole=!inside||!F.has(t.full,j)||(desc.open&&F.has(t.leaf,j)&&!closed);
    if(whole)skinFace(b,corner[0],corner[1],corner[2],corner[3],shades);
    else brokenFace(b,corner[0],corner[1],corner[2],corner[3],core,F.hash(desc.id|0,i,f,t.index));}
  }
 }
 function geometryOf(b){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.nor,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(b.col,3));
  g.setIndex(b.pos.length/3>65535?new T.Uint32BufferAttribute(b.idx,1):new T.Uint16BufferAttribute(b.idx,1));g.computeBoundingSphere();g.computeBoundingBox();return g;
 }

 /* ------------------------------------------------------------------ tiles */
 const group=new T.Group();group.name='fort';scene.add(group);
 const cache=new Map(),tiles=new Map(),dirty=new Set();let rebuilt=0;
 const tileOf=p=>Math.floor(p.x/TILE)+','+Math.floor(p.z/TILE);
 function tile(key){let t=tiles.get(key);if(!t){const [tx,tz]=key.split(',').map(Number);t={key,origin:[tx*TILE*CELL,0,tz*TILE*CELL],ids:new Set(),meshes:new Map()};tiles.set(key,t);}return t;}
 // Tell the renderer which pieces changed (ids from an event's add, set and del lists).
 function changed(ids){
  for(const id of ids){const p=world.pieces.get(id),old=cache.get(id);
   if(!p){if(old){tile(old.tile).ids.delete(id);dirty.add(old.tile);cache.delete(id);}continue;}
   const key=tileOf(p);if(old&&old.tile!==key){tile(old.tile).ids.delete(id);dirty.add(old.tile);}
   const tl=tile(key),bufs={};buildCells(p,p.mask,bufs,tl.origin);
   cache.set(id,{tile:key,bufs});tl.ids.add(id);dirty.add(key);}
 }
 function rebuildAll(){for(const id of [...cache.keys()])if(!world.pieces.has(id))changed([id]);changed([...world.pieces.keys()]);}
 function flush(){
  for(const key of dirty){const tl=tiles.get(key),merged={};
   for(const id of tl.ids){const bufs=cache.get(id).bufs;for(const mat in bufs){const s=bufs[mat];if(!s.idx.length)continue;const m=merged[mat]||(merged[mat]=newBuffer()),base=m.pos.length/3;
    for(let i=0;i<s.pos.length;i++)m.pos.push(s.pos[i]);for(let i=0;i<s.nor.length;i++)m.nor.push(s.nor[i]);for(let i=0;i<s.uv.length;i++)m.uv.push(s.uv[i]);for(let i=0;i<s.col.length;i++)m.col.push(s.col[i]);
    for(let i=0;i<s.idx.length;i++)m.idx.push(s.idx[i]+base);}}
   for(const [mat,mesh] of tl.meshes){mesh.geometry.dispose();if(!merged[mat]){group.remove(mesh);tl.meshes.delete(mat);}}
   for(const mat in merged){let mesh=tl.meshes.get(mat);const g=geometryOf(merged[mat]);
    if(mesh)mesh.geometry=g;else{mesh=new T.Mesh(g,materials[mat]);mesh.position.set(tl.origin[0],0,tl.origin[2]);mesh.castShadow=mesh.receiveShadow=shadows;mesh.matrixAutoUpdate=false;mesh.updateMatrix();tl.meshes.set(mat,mesh);group.add(mesh);}}
   rebuilt++;}
  dirty.clear();
 }
 // A closed mesh of some cells of a piece, positioned at their middle, plus that middle (metres).
 function groupMesh(d){
  const t=F.TYPES[d.type],mask=F.newMask(t.n);let sx=0,sy=0,sz=0;
  for(const i of d.cells){mask[i>>>5]|=1<<(i&31);const c=F.cellCentre(d,i);sx+=c[0];sy+=c[1];sz+=c[2];}
  const centre=[sx/d.cells.length,sy/d.cells.length,sz/d.cells.length],bufs={};buildCells(d,mask,bufs,centre,true);
  const holder=new T.Group();
  for(const mat in bufs)if(bufs[mat].idx.length){const m=new T.Mesh(geometryOf(bufs[mat]),materials[mat]);m.castShadow=shadows;holder.add(m);}
  holder.position.set(centre[0],centre[1],centre[2]);
  const boxes=F.mergeCells(t,mask).map(b=>F.localBox(d,b[0],b[1],b[2],b[3],b[4],b[5]));
  return {object:holder,centre,boxes,dispose(){for(const m of holder.children)m.geometry.dispose();}};
 }
 // Loose chunks, used for every flying and resting fragment: a rough rock for stone, a splintered board for wood,
 // a bent plate for metal and a flat tuft for thatch. `half` is the box physics uses for it.
 function chunkGeometry(mat){
  const b=newBuffer();b.ox=b.oy=b.oz=0;const jig=(i,k,amount)=>((F.hash(i,k,F.MATERIALS[mat].index,61)&255)/255-.5)*2*amount;
  if(mat==='stone'){
   const ico=new T.IcosahedronGeometry(.27,0),pos=ico.attributes.position,seen=new Map(),P=[];
   // Shared corners must move together, so key each by where it started.
   for(let i=0;i<pos.count;i++){const key=[pos.getX(i),pos.getY(i),pos.getZ(i)].map(v=>Math.round(v*100)).join(',');let q=seen.get(key);
    if(!q){const k=seen.size,scale=1+jig(k,1,.3);q=[pos.getX(i)*scale,pos.getY(i)*scale*.78,pos.getZ(i)*scale];seen.set(key,q);}P.push(q);}
   for(let i=0;i<P.length;i+=3){if(normalOf(P[i],P[i+1],P[i+2],N)<1e-6)continue;const s2=b.pos.length/3,tone=.86+((F.hash(i,3,9,2)&255)/255)*.2;
    for(let k=0;k<3;k++)pushVertex(b,P[i+k],N,tone,tone,tone*.98);b.idx.push(s2,s2+1,s2+2);}
   ico.dispose();return {geometry:geometryOf(b),half:[.2,.17,.2]};
  }
  const size=mat==='wood'?[.09,.3,.15]:mat==='metal'?[.24,.035,.2]:[.22,.06,.2],P=[];
  for(let i=0;i<8;i++)P.push([((i&1)?1:-1)*size[0]*(1+jig(i,1,.25)),((i&2)?1:-1)*size[1]*(1+jig(i,2,.22)),((i&4)?1:-1)*size[2]*(1+jig(i,3,.25))]);
  const faces=[[1,3,7,5],[0,4,6,2],[2,6,7,3],[0,1,5,4],[4,5,7,6],[0,2,3,1]],core=CORE[mat];
  faces.forEach((f,k)=>{const end=mat==='wood'&&(k===2||k===3);
   if(end)brokenFace(b,P[f[0]],P[f[1]],P[f[2]],P[f[3]],core,k+5);else skinFace(b,P[f[0]],P[f[1]],P[f[2]],P[f[3]],1);});
  return {geometry:geometryOf(b),half:size};
 }

 /* --------------------------------------------------------------- outlines */
 // Unfinished pieces show the edges of their full shape, so builders see what is left to fill.
 const outlines=new Map(),lineMat={green:new T.LineBasicMaterial({color:0x7dff9a}),yellow:new T.LineBasicMaterial({color:0xffd75e}),red:new T.LineBasicMaterial({color:0xff6a5e}),plain:new T.LineBasicMaterial({color:0xe8f2ff,transparent:true,opacity:.7})};
 function edgeBox(p){const b=F.pieceBox(p),g=new T.EdgesGeometry(new T.BoxGeometry(b[3]-b[0],b[4]-b[1],b[5]-b[2]));const m=new T.LineSegments(g,lineMat.plain);m.position.set((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2);return m;}
 function syncOutlines(){
  for(const [id,m] of outlines)if(!world.pieces.has(id)||F.isFull(world.pieces.get(id))){group.remove(m);m.geometry.dispose();outlines.delete(id);}
  for(const p of world.pieces.values())if(!outlines.has(p.id)&&!F.isFull(p)&&(p.outline||F.popcount(p.mask)===0)){const m=edgeBox(p);outlines.set(p.id,m);group.add(m);}
 }
 // The placement ghost: the full shape of a piece, tinted by how well it would be supported.
 const ghostMat={green:new T.MeshBasicMaterial({color:0x58e07c,transparent:true,opacity:.42,depthWrite:false}),yellow:new T.MeshBasicMaterial({color:0xf2c94c,transparent:true,opacity:.45,depthWrite:false}),red:new T.MeshBasicMaterial({color:0xef5350,transparent:true,opacity:.45,depthWrite:false})};
 let ghostMesh=null,ghostKey='';
 function ghost(op,level){
  if(!op){if(ghostMesh)ghostMesh.visible=false;return;}
  const key=op.type+op.rot;
  if(key!==ghostKey){if(ghostMesh){scene.remove(ghostMesh);ghostMesh.geometry.dispose();}
   const bufs={},d={type:op.type,mat:'stone',x:0,y:0,z:0,rot:op.rot,id:0};buildCells(d,F.TYPES[op.type].full,bufs,[0,0,0],true);
   const all=newBuffer();for(const b of Object.values(bufs)){const base=all.pos.length/3;all.pos.push(...b.pos);all.nor.push(...b.nor);all.uv.push(...b.uv);all.col.push(...b.col);for(const i of b.idx)all.idx.push(i+base);}
   ghostMesh=new T.Mesh(geometryOf(all),ghostMat.green);ghostMesh.renderOrder=5;scene.add(ghostMesh);ghostKey=key;}
  ghostMesh.visible=true;ghostMesh.material=ghostMat[level]||ghostMat.red;ghostMesh.position.set(op.x*CELL,op.y*CELL+.004,op.z*CELL);
 }
 // A highlight box round one piece or one cell (the tool's target).
 const marker=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1,1,1)),new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthTest:false}));marker.visible=false;marker.renderOrder=6;scene.add(marker);
 function mark(box,color=0xffffff){if(!box){marker.visible=false;return;}marker.visible=true;marker.material.color.setHex(color);marker.position.set((box[0]+box[3])/2,(box[1]+box[4])/2,(box[2]+box[5])/2);marker.scale.set(box[3]-box[0]+.03,box[4]-box[1]+.03,box[5]-box[2]+.03);}

 /* -------------------------------------------------------------- particles */
 const MAXP=phone?160:520,pp=new Float32Array(MAXP*3),ps=new Float32Array(MAXP),pt=new Float32Array(MAXP*4),parts=[];let cursor=0;
 for(let i=0;i<MAXP;i++){parts.push({life:0,max:1,vx:0,vy:0,vz:0,g:0,s0:0,s1:0,a:0,drag:0});pp[i*3+1]=-999;}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('size',new T.BufferAttribute(ps,1));pg.setAttribute('tint',new T.BufferAttribute(pt,4));
 const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:400}},
  vertexShader:'attribute float size;attribute vec4 tint;varying vec4 vTint;uniform float scale;void main(){vTint=tint;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(size*scale/max(.1,-mv.z),512.);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'varying vec4 vTint;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.25,d)*vTint.a;if(a<.004)discard;gl_FragColor=vec4(vTint.rgb,a);\n#include <colorspace_fragment>\n}'});
 const points=new T.Points(pg,pm);points.frustumCulled=false;points.renderOrder=4;scene.add(points);
 function particle(x,y,z,vx,vy,vz,life,s0,s1,r,g,b,a,gravity=0,drag=1.5){
  const i=cursor;cursor=(cursor+1)%MAXP;const p=parts[i];p.life=p.max=life;p.vx=vx;p.vy=vy;p.vz=vz;p.g=gravity;p.s0=s0;p.s1=s1;p.a=a;p.drag=drag;
  pp[i*3]=x;pp[i*3+1]=y;pp[i*3+2]=z;pt[i*4]=r;pt[i*4+1]=g;pt[i*4+2]=b;pt[i*4+3]=a;ps[i]=s0;
 }
 const fxRandom=rng(99);
 const fx={
  // A cloud of dust in the material's colour.
  puff(x,y,z,size=1,mat='stone',n=1){const c=DUST[mat]||DUST.stone;for(let k=0;k<n;k++)particle(x+(fxRandom()-.5)*size*.5,y+(fxRandom()-.5)*size*.4,z+(fxRandom()-.5)*size*.5,(fxRandom()-.5)*.8,.25+fxRandom()*.5,(fxRandom()-.5)*.8,1.1+fxRandom()*1.1,size*.6,size*2.3,c[0],c[1],c[2],.42,0,1.2);},
  // Small pieces thrown off a bullet hit.
  chips(x,y,z,nx,ny,nz,mat='stone',n=6){const c=DUST[mat]||DUST.stone;for(let k=0;k<n;k++)particle(x,y,z,nx*(1.5+fxRandom()*2.5)+(fxRandom()-.5)*2.4,ny*2+fxRandom()*2.6,nz*(1.5+fxRandom()*2.5)+(fxRandom()-.5)*2.4,.5+fxRandom()*.5,.07+fxRandom()*.06,.05,c[0]*.8,c[1]*.8,c[2]*.8,1,9.8,.4);
   particle(x+nx*.05,y+ny*.05,z+nz*.05,nx*.5,.2,nz*.5,.55,.18,.7,c[0],c[1],c[2],.5,0,2);},
  // The flash, fire and smoke of an explosion of radius r.
  flash(x,y,z,r=1){particle(x,y,z,0,0,0,.12,r*3.2,r*4.4,1,.9,.6,1,0,0);
   for(let k=0;k<(phone?4:9);k++)particle(x+(fxRandom()-.5)*r,y+(fxRandom()-.5)*r,z+(fxRandom()-.5)*r,(fxRandom()-.5)*4*r,fxRandom()*3*r,(fxRandom()-.5)*4*r,.28+fxRandom()*.22,r*1.2,r*2.4,1,.55+fxRandom()*.25,.15,.9,0,3);
   for(let k=0;k<(phone?5:12);k++)particle(x+(fxRandom()-.5)*r*1.4,y+(fxRandom()-.3)*r,z+(fxRandom()-.5)*r*1.4,(fxRandom()-.5)*2.4*r,.6+fxRandom()*1.6,(fxRandom()-.5)*2.4*r,1.6+fxRandom()*1.6,r*1.3,r*3.6,.2,.19,.18,.5,0,1.4);},
  trail(x,y,z){particle(x,y,z,(fxRandom()-.5)*.4,.2,(fxRandom()-.5)*.4,.7,.16,.7,.82,.8,.78,.4,0,1);},
  update(dt){let live=0;
   for(let i=0;i<MAXP;i++){const p=parts[i];if(p.life<=0)continue;p.life-=dt;if(p.life<=0){pp[i*3+1]=-999;pt[i*4+3]=0;continue;}live++;
    const k=1-p.life/p.max,f=Math.max(0,1-p.drag*dt);p.vx*=f;p.vz*=f;p.vy=p.vy*f-p.g*dt;pp[i*3]+=p.vx*dt;pp[i*3+1]+=p.vy*dt;pp[i*3+2]+=p.vz*dt;
    if(p.g&&pp[i*3+1]<.03){pp[i*3+1]=.03;p.vy*=-.3;p.vx*=.5;p.vz*=.5;}
    ps[i]=p.s0+(p.s1-p.s0)*k;pt[i*4+3]=p.a*(1-k)*(k<.08?k/.08:1);}
   pg.attributes.position.needsUpdate=pg.attributes.size.needsUpdate=pg.attributes.tint.needsUpdate=true;return live;},
  resize(height,fov){pm.uniforms.scale.value=height/(2*Math.tan(fov*Math.PI/360));}
 };

 return {materials,maps,groundTexture,changed,rebuildAll,flush,groupMesh,chunkGeometry,syncOutlines,ghost,mark,fx,DUST,group,
  stats:()=>({tiles:tiles.size,meshes:[...tiles.values()].reduce((n,t)=>n+t.meshes.size,0),rebuilt,outlines:outlines.size})};
};
})(typeof window!=='undefined'?window:globalThis);
