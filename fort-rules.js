'use strict';
// Fort rules: the one description of buildings, damage and collapse shared by the browser and the server.
//
// Every piece is a grid of half-metre cells. Which cells are present is a bitmask (an array of 32-bit integers, so it
// serialises to JSON as it is). Building, chipping, blasting and repairing all edit that mask; support and collapse
// are worked out from it. Nothing here uses Math.random, the clock, the DOM or trigonometry: integer hashing and
// + - * / sqrt only, so two machines given the same operations end with the same building.
//
// Units: piece positions are whole cells (1 cell = 0.5 m); x east, y up, z south. Points handed in by the game
// (ray origins, blast centres) and everything handed back for drawing or collision are metres.
//
//   const world = FortRules.createWorld({seed, groundAt:(x,z)=>metres});
//   const event = FortRules.apply(world, {t:'place', type:'wall', mat:'stone', x:0, y:0, z:0, rot:0, filled:true}, actor);
//   FortRules.applyEvent(otherWorld, event);      // a client that only follows the server
//
// Operations (op.t): place, fill, fillNear, carve, hit, strike, blast, repair, upgrade, remove, toggle.
// Every accepted operation returns an event {ok, n, t, seed, origin, add, set, del, debris}: `add`/`set` are whole
// piece snapshots, `del` piece ids, `debris` the ordered list of cell groups that come away (kind 'chip', 'blast',
// 'carve' or 'fall') with the delay in seconds at which each lets go, rippling out from the break.
(function(root){
 const CELL=.5,MAX_PIECES=3000,CLAIM_RADIUS=48,RIPPLE=9;
 const MATERIALS={
  thatch:{index:0,hp:16,support:4,blast:1.9},
  wood:{index:1,hp:60,support:6,blast:1.5},
  stone:{index:2,hp:220,support:10,blast:1},
  metal:{index:3,hp:520,support:14,blast:.7}};
 const MATERIAL_NAMES=['thatch','wood','stone','metal'],MAX_SUPPORT=14;

 /* ------------------------------------------------------------------ bits */
 function newMask(n){const m=new Array((n+31)>>>5);for(let i=0;i<m.length;i++)m[i]=0;return m;}
 const has=(m,i)=>(m[i>>>5]>>>(i&31))&1;
 const setBit=(m,i)=>{m[i>>>5]|=1<<(i&31);};
 const clearBit=(m,i)=>{m[i>>>5]&=~(1<<(i&31));};
 function popcount(m){let c=0;for(let k=0;k<m.length;k++){let v=m[k];v=v-((v>>>1)&0x55555555);v=(v&0x33333333)+((v>>>2)&0x33333333);c+=Math.imul((v+(v>>>4))&0x0F0F0F0F,0x01010101)>>>24;}return c;}
 const sameMask=(a,b)=>{for(let i=0;i<a.length;i++)if((a[i]|0)!==(b[i]|0))return false;return true;};
 const cellsOf=(m,n)=>{const out=[];for(let i=0;i<n;i++)if(has(m,i))out.push(i);return out;};
 function hash(a,b,c,d){let h=Math.imul(a|0,0x9E3779B1)^Math.imul(b|0,0x85EBCA6B)^Math.imul(c|0,0xC2B2AE35)^Math.imul(d|0,0x27D4EB2F);
  h^=h>>>15;h=Math.imul(h,0x2C1B3C6D);h^=h>>>12;h=Math.imul(h,0x297A2D39);h^=h>>>15;return h>>>0;}

 /* ----------------------------------------------------------------- types */
 // Local cell (u, v, w): u along the piece, v up, w through it. Index = u + W*(w + D*v).
 const TYPES={},TYPE_NAMES=[];
 function defType(name,W,H,D,o={}){
  const n=W*H*D,full=newMask(n),leaf=newMask(n),cu=new Int8Array(n),cv=new Int8Array(n),cw=new Int8Array(n);
  for(let v=0;v<H;v++)for(let w=0;w<D;w++)for(let u=0;u<W;u++){const i=u+W*(w+D*v);cu[i]=u;cv[i]=v;cw[i]=w;
   if(!o.has||o.has(u,v,w))setBit(full,i);if(o.leaf&&o.leaf(u,v,w))setBit(leaf,i);}
  const off=[];
  for(let r=0;r<4;r++){const a=new Int8Array(n*3);for(let i=0;i<n;i++){const u=cu[i],w=cw[i];
   a[i*3]=r===0?u:r===1?D-1-w:r===2?W-1-u:w;a[i*3+1]=cv[i];a[i*3+2]=r===0?w:r===1?u:r===2?D-1-w:W-1-u;}off.push(a);}
  TYPES[name]={name,index:TYPE_NAMES.length,W,H,D,n,full,count:popcount(full),leaf,hasLeaf:!!o.leaf,cu,cv,cw,off,
   slope:o.slope||null,solid:o.solid!==false,climb:!!o.climb,claim:!!o.claim};
  TYPE_NAMES.push(name);
 }
 defType('foundation',6,2,6);
 defType('wall',6,6,1);
 defType('floor',6,1,6);
 defType('pillar',1,6,1);
 defType('beam',6,1,1);
 // Slopes: `rise` is cells climbed per cell of run; `thick` (cells) makes a slab instead of a solid wedge.
  // The walked surface is the plane v = rise*u + lift; movement gets it as half-cell treads (see colliders).
 defType('stairs',6,6,3,{has:(u,v)=>v<=u,slope:{rise:1,thick:0,lift:0}});
 defType('ramp',6,3,3,{has:(u,v)=>v<=(u>>1),slope:{rise:.5,thick:0,lift:0}});
 defType('roof',6,3,6,{has:(u,v)=>v===(u>>1)||((u&1)===0&&v===(u>>1)-1),slope:{rise:.5,thick:1,lift:.5}});
 defType('gate',6,6,1,{leaf:(u,v)=>u>=1&&u<=4&&v<=4});
 defType('door',2,4,1,{leaf:()=>true});
 defType('ladder',2,6,1,{solid:false,climb:true});
 defType('banner',1,6,1,{claim:true});

 const worldDims=p=>{const t=TYPES[p.type];return (p.rot&1)?[t.D,t.H,t.W]:[t.W,t.H,t.D];};
 // Local index of the world cell (X, Y, Z) inside piece p, or -1 when it lies outside the piece's box.
 function localIndex(p,X,Y,Z){
  const t=TYPES[p.type],dx=X-p.x,dy=Y-p.y,dz=Z-p.z,odd=p.rot&1,wx=odd?t.D:t.W,wz=odd?t.W:t.D;
  if(dx<0||dy<0||dz<0||dx>=wx||dy>=t.H||dz>=wz)return -1;
  const r=p.rot,u=r===0?dx:r===1?dz:r===2?t.W-1-dx:t.W-1-dz,w=r===0?dz:r===1?t.D-1-dx:r===2?t.D-1-dz:dx;
  return u+t.W*(w+t.D*dy);
 }
 // A local box (in cells, fractions allowed) as a world box in metres: [x0,y0,z0,x1,y1,z1].
 function localBox(p,u0,v0,w0,u1,v1,w1){
  const t=TYPES[p.type],r=p.rot;let x0,x1,z0,z1;
  if(r===0){x0=u0;x1=u1;z0=w0;z1=w1;}else if(r===1){x0=t.D-w1;x1=t.D-w0;z0=u0;z1=u1;}
  else if(r===2){x0=t.W-u1;x1=t.W-u0;z0=t.D-w1;z1=t.D-w0;}else{x0=w0;x1=w1;z0=t.W-u1;z1=t.W-u0;}
  return [(p.x+x0)*CELL,(p.y+v0)*CELL,(p.z+z0)*CELL,(p.x+x1)*CELL,(p.y+v1)*CELL,(p.z+z1)*CELL];
 }
 const cellCentre=(p,i)=>{const o=TYPES[p.type].off[p.rot];return [(p.x+o[i*3]+.5)*CELL,(p.y+o[i*3+1]+.5)*CELL,(p.z+o[i*3+2]+.5)*CELL];};
 const pieceBox=p=>{const d=worldDims(p);return [p.x*CELL,p.y*CELL,p.z*CELL,(p.x+d[0])*CELL,(p.y+d[1])*CELL,(p.z+d[2])*CELL];};
 const isFull=p=>sameMask(p.mask,TYPES[p.type].full);
 const hpOf=p=>MATERIALS[p.mat].hp;

 /* ----------------------------------------------------------------- world */
 function createWorld({seed=1,groundAt=null,maxPieces=MAX_PIECES}={}){
  return {v:1,seed:seed>>>0,next:1,events:0,rev:0,maxPieces,pieces:new Map(),buckets:new Map(),banners:new Set(),ground:groundAt||(()=>0),flat:!groundAt,_colliders:null};
 }
 const bucketKey=(bx,bz)=>(bx+4096)*8192+(bz+4096);
 function eachBucket(p,pad,fn){const d=worldDims(p),x0=Math.floor((p.x-pad)/8),x1=Math.floor((p.x+d[0]-1+pad)/8),z0=Math.floor((p.z-pad)/8),z1=Math.floor((p.z+d[2]-1+pad)/8);
  for(let bx=x0;bx<=x1;bx++)for(let bz=z0;bz<=z1;bz++)fn(bucketKey(bx,bz));}
 function touchesGround(world,p,t,i){const o=t.off[p.rot],Y=p.y+o[i*3+1];
  if(world.flat)return Y<=0;
  return Y*CELL<=world.ground((p.x+o[i*3]+.5)*CELL,(p.z+o[i*3+2]+.5)*CELL)+.25;}
 // Contacts between two pieces: cells that share a face or occupy the same place. With `full`, counted on the complete
 // shapes (the nominal shared edge); otherwise on the present cells, per pair of connected components.
 const NEIGHBOURS=[[0,0,0,3],[1,0,0,1],[-1,0,0,1],[0,0,1,1],[0,0,-1,1],[0,1,0,0],[0,-1,0,2]];   // kind: 0 b above a, 1 beside, 2 b below a, 3 same place
 function contacts(world,a,b,full){
  const ta=TYPES[a.type],tb=TYPES[b.type],ma=full?ta.full:a.mask,mb=full?tb.full:b.mask,oa=ta.off[a.rot],bd=worldDims(b);
  const la=full?null:components(world,a).label,lb=full?null:components(world,b).label,map=full?null:new Map();let total=0,over=0;
  for(let i=0;i<ta.n;i++){if(!has(ma,i))continue;
   const X=a.x+oa[i*3],Y=a.y+oa[i*3+1],Z=a.z+oa[i*3+2],rx=X-b.x,ry=Y-b.y,rz=Z-b.z;
   if(rx<-1||ry<-1||rz<-1||rx>bd[0]||ry>bd[1]||rz>bd[2])continue;
   for(let k=0;k<7;k++){const nb=NEIGHBOURS[k],j=localIndex(b,X+nb[0],Y+nb[1],Z+nb[2]);if(j<0||!has(mb,j))continue;
    total++;if(nb[3]===3)over++;
    if(map){const key=la[i]*128+lb[j];let e=map.get(key);if(!e){e=[0,0,0,0];map.set(key,e);}e[nb[3]]++;}}
  }
  return full?{total,over}:map;
 }
 function addPiece(world,p){
  p.ver=p.ver||1;p._adj=new Map();p._c=null;p._col=null;p._gn=-1;
  world.pieces.set(p.id,p);
  const seen=new Set();
  eachBucket(p,1,key=>{const list=world.buckets.get(key);if(list)for(const q of list)seen.add(q);});
  const d=worldDims(p);
  for(const q of seen){const e=worldDims(q);
   if(q.x>p.x+d[0]||q.x+e[0]<p.x||q.y>p.y+d[1]||q.y+e[1]<p.y||q.z>p.z+d[2]||q.z+e[2]<p.z)continue;
   const a=p.id<q.id?p:q,b=a===p?q:p,nominal=contacts(world,a,b,true);
   if(nominal.total>0){const link={a,b,nominal:nominal.total,over:nominal.over,va:-1,vb:-1,map:null};p._adj.set(q.id,link);q._adj.set(p.id,link);}}
  eachBucket(p,0,key=>{let list=world.buckets.get(key);if(!list){list=[];world.buckets.set(key,list);}list.push(p);});
  if(TYPES[p.type].claim)world.banners.add(p.id);
  return p;
 }
 function removePiece(world,p){
  for(const id of p._adj.keys())world.pieces.get(id)?._adj.delete(p.id);
  eachBucket(p,0,key=>{const list=world.buckets.get(key);if(!list)return;const i=list.indexOf(p);if(i>=0)list.splice(i,1);if(!list.length)world.buckets.delete(key);});
  world.pieces.delete(p.id);world.banners.delete(p.id);
 }
 const touch=(world,p,cells=true)=>{p.ver++;if(cells){world.rev++;world._colliders=null;}};
 function makePiece(id,type,mat,x,y,z,rot){const t=TYPES[type];return {id,type,mat,x,y,z,rot,mask:newMask(t.n),dmg:null,open:false,team:'',ver:1};}

 /* ------------------------------------------------------------ components */
 // Connected groups of present cells inside one piece (cells joined face to face).
 function components(world,p){
  if(p._c&&p._c.ver===p.ver)return p._c;
  const t=TYPES[p.type],n=t.n,W=t.W,WD=t.W*t.D,label=new Int8Array(n).fill(-1),sizes=[],ground=[],stack=[];let count=0;
  for(let s=0;s<n;s++){if(!has(p.mask,s)||label[s]>=0)continue;
   label[s]=count;stack.push(s);let size=0,g=0;
   while(stack.length){const c=stack.pop();size++;if(touchesGround(world,p,t,c))g++;
    const u=t.cu[c],v=t.cv[c],w=t.cw[c];let m;
    if(u>0&&has(p.mask,m=c-1)&&label[m]<0){label[m]=count;stack.push(m);}
    if(u<W-1&&has(p.mask,m=c+1)&&label[m]<0){label[m]=count;stack.push(m);}
    if(w>0&&has(p.mask,m=c-W)&&label[m]<0){label[m]=count;stack.push(m);}
    if(w<t.D-1&&has(p.mask,m=c+W)&&label[m]<0){label[m]=count;stack.push(m);}
    if(v>0&&has(p.mask,m=c-WD)&&label[m]<0){label[m]=count;stack.push(m);}
    if(v<t.H-1&&has(p.mask,m=c+WD)&&label[m]<0){label[m]=count;stack.push(m);}}
   sizes.push(size);ground.push(g);count++;}
  if(p._gn<0){let g=0;for(let i=0;i<n;i++)if(has(t.full,i)&&touchesGround(world,p,t,i))g++;p._gn=g;}
  return p._c={ver:p.ver,label,sizes,ground,count};
 }

 /* --------------------------------------------------------------- support */
 // Valheim-style support. Every connected group of cells is a node. Groups standing on the ground start with their
 // material's full support; support passes to touching groups at a cost (resting on top 1, hanging beside 2, hanging
 // below 3). A link is measured against what it should be: the cells the two pieces could share, or the size of the
 // smaller group if that is less. Under half of that and it costs double; under a quarter and it carries nothing. The
 // ground works the same way: a group stands on it only if a quarter of its base (or of its own cells) still touches.
 // Groups left with no support fall.
 // `seeds` limits the work to the buildings those pieces belong to (everything joined to them through touching pieces).
 function cluster(world,seeds){
  if(!seeds)return [...world.pieces.values()];
  const list=[],seen=new Set();
  for(const p of seeds)if(world.pieces.get(p.id)===p&&!seen.has(p)){seen.add(p);list.push(p);}
  for(let i=0;i<list.length;i++)for(const id of list[i]._adj.keys()){const q=world.pieces.get(id);if(q&&!seen.has(q)){seen.add(q);list.push(q);}}
  return list;
 }
 function solve(world,seeds=null){
  const pieces=cluster(world,seeds);solve.pieces=pieces;
  let N=0;for(const p of pieces){p._n0=N;N+=components(world,p).count;}
  const S=new Int16Array(N),cap=new Int16Array(N),adj=new Array(N),levels=[];
  for(let s=0;s<=MAX_SUPPORT;s++)levels.push([]);
  for(const p of pieces){const c=p._c,max=MATERIALS[p.mat].support;
   for(let k=0;k<c.count;k++){const node=p._n0+k;cap[node]=max;adj[node]=null;
    if(c.ground[k]>0&&c.ground[k]*4>=Math.min(p._gn,c.sizes[k])){S[node]=max;levels[max].push(node);}}}
  for(const p of pieces)for(const link of p._adj.values()){
   if(link.a!==p)continue;const a=link.a,b=link.b;
   if(link.va!==a.ver||link.vb!==b.ver){link.map=contacts(world,a,b,false);link.va=a.ver;link.vb=b.ver;}
   for(const [key,e] of link.map){const n=e[0]+e[1]+e[2]+e[3],need=Math.min(link.nominal,a._c.sizes[key>>7],b._c.sizes[key&127]);if(n*4<need)continue;
    const mult=n*2>=need?1:2,na=a._n0+(key>>7),nb=b._n0+(key&127);
    const ab=mult*(e[3]||e[0]?1:e[1]?2:3),ba=mult*(e[3]||e[2]?1:e[1]?2:3);
    (adj[na]||(adj[na]=[])).push(nb,ab);(adj[nb]||(adj[nb]=[])).push(na,ba);}}
  for(let s=MAX_SUPPORT;s>1;s--){const list=levels[s];
   for(let i=0;i<list.length;i++){const node=list[i];if(S[node]!==s)continue;const e=adj[node];if(!e)continue;
    for(let k=0;k<e.length;k+=2){const m=e[k],v=Math.min(cap[m],s-e[k+1]);if(v>S[m]){S[m]=v;levels[v].push(m);}}}}
  return S;
 }
 // Remove everything unsupported and describe it as an ordered list of falling groups.
 function collapse(world,origin,seed,event,depth=0){
  const S=solve(world,event._seen||[]),falling=[],drops=[];
  for(const p of solve.pieces){const c=p._c;let lost=0,best=0;
   for(let k=0;k<c.count;k++){if(S[p._n0+k]>0){if(S[p._n0+k]>best)best=S[p._n0+k];continue;}lost++;}
   p.sup=best;if(lost)falling.push([p,lost]);}
  for(const [p,lost] of falling){
   const c=p._c,t=TYPES[p.type],whole=lost===c.count;
   for(let k=0;k<c.count;k++){if(S[p._n0+k]>0)continue;
    const cells=[];let sx=0,sy=0,sz=0;for(let i=0;i<t.n;i++)if(c.label[i]===k){cells.push(i);const q=cellCentre(p,i);sx+=q[0];sy+=q[1];sz+=q[2];}
    const dx=sx/cells.length-origin[0],dy=sy/cells.length-origin[1],dz=sz/cells.length-origin[2];
    const delay=Math.sqrt(dx*dx+dy*dy+dz*dz)/RIPPLE+(hash(seed,p.id,cells[0],7)%1000)/1000*.14;
    event.debris.push(debrisOf(p,cells,whole&&c.count===1?'piece':'fall',Math.floor(delay*1000)/1000));
    // Where the section will land: the lowest cell of each column it spans (a few columns at most).
    const low=new Map();for(const i of cells){const q=cellCentre(p,i),key=Math.floor(q[0]/CELL)+','+Math.floor(q[2]/CELL),o=low.get(key);if(!o||q[1]<o[1])low.set(key,q);}
    const cols=[...low.values()].sort((a,b)=>a[0]-b[0]||a[2]-b[2]),every=Math.max(1,Math.ceil(cols.length/8));
    drops.push({mat:p.mat,id:p.id,delay,cells:cells.length,cols:cols.filter((_,k)=>k%every===0)});}
  }
  for(const [p,lost] of falling){const c=p._c,t=TYPES[p.type];
   for(let i=0;i<t.n;i++)if(c.label[i]>=0&&S[p._n0+c.label[i]]<=0){clearBit(p.mask,i);if(p.dmg)p.dmg[i]=0;}
   touch(world,p);mark(world,event,p);}
  if(depth<3&&drops.length)crush(world,origin,seed,event,drops,depth);
  event.debris.sort((a,b)=>a.delay-b.delay||a.id-b.id||a.cells[0]-b.cells[0]);
 }
 // Falling sections land on what is below them: each column straight down to the first standing cell, which takes a
 // blow from the weight and the height of the fall (a stone floor dropped two storeys breaks the floor beneath it).
 // What that breaks may in turn fall: up to three rounds. The crushed cells come away when the section arrives.
 const DENSITY={thatch:.25,wood:.6,stone:2.4,metal:3.2};
 function crush(world,origin,seed,event,drops,depth){
  let broke=false;
  for(const d of drops){const per=d.cells/d.cols.length;
   for(const q of d.cols){const o=[q[0],q[1]-CELL/2-.01,q[2]],h=raycast(world,o,[0,-1,0],40);if(!h)continue;
    const g=world.flat?0:world.ground(q[0],q[2]);if(h.point[1]<g-.05)continue;
    const fall=o[1]-h.point[1];if(fall<1)continue;   // resting on it or a short drop, not falling onto it
    const p=world.pieces.get(h.id),amount=Math.min(5000,DENSITY[d.mat]*per*(fall+.5)*28),before=event.debris.length;
    if(!(amount>hpOf(p)*.08))continue;
    const t=TYPES[p.type],off=t.off[p.rot];
    if(damageCell(world,p,h.cell,amount,event,'crush'))broke=true;
    for(let k=1;k<7;k++){const nb=NEIGHBOURS[k],j=localIndex(p,p.x+off[h.cell*3]+nb[0],p.y+off[h.cell*3+1]+nb[1],p.z+off[h.cell*3+2]+nb[2]);if(j>=0&&damageCell(world,p,j,amount/3,event,'crush'))broke=true;}
    // Crushed cells let go when the falling section gets there.
    const at=Math.floor((d.delay+Math.sqrt(2*fall/9.8))*1000)/1000;for(let k=before;k<event.debris.length;k++)event.debris[k].delay=at;
    event.crushed=(event.crushed||0)+1;}}
  if(broke)collapse(world,origin,seed,event,depth+1);
 }
 const debrisOf=(p,cells,kind,delay)=>({id:p.id,type:p.type,mat:p.mat,x:p.x,y:p.y,z:p.z,rot:p.rot,cells,kind,delay});
 // Record a changed piece in the event; a piece with no cells left that was not an outline is deleted.
 function mark(world,event,p){
  if(!event._seen)Object.defineProperty(event,'_seen',{value:new Set(),enumerable:false});
  event._seen.add(p);
 }
 function finish(world,event){
  if(event._seen)for(const p of event._seen){
   if(!world.pieces.has(p.id))continue;
   if(!p.outline&&popcount(p.mask)===0){removePiece(world,p);event.del.push(p.id);event.add=event.add.filter(s=>s[0]!==p.id);}
   else if(!event.add.some(s=>s[0]===p.id))event.set.push(snapshot(p));}
  event.set.sort((a,b)=>a[0]-b[0]);event.del.sort((a,b)=>a-b);
  return event;
 }
 function newEvent(world,t,origin){world.events++;return {ok:true,n:world.events,t,seed:hash(world.seed,world.events,0x51ED,3),origin,add:[],set:[],del:[],debris:[]};}

 /* ------------------------------------------------------------- snapshots */
 // [id, type, material, x, y, z, rot, mask, damage pairs, flags (1 open, 2 outline), team]
 function snapshot(p){const d=[];if(p.dmg)for(let i=0;i<p.dmg.length;i++)if(p.dmg[i]>0)d.push(i,p.dmg[i]);
  return [p.id,p.type,p.mat,p.x,p.y,p.z,p.rot,p.mask.map(v=>v>>>0),d,(p.open?1:0)|(p.outline?2:0),p.team||''];}
 function validSnapshot(s){
  if(!Array.isArray(s)||s.length<10)return false;const t=TYPES[s[1]];
  if(!t||!MATERIALS[s[2]]||!Number.isSafeInteger(s[0])||s[0]<1)return false;
  for(let i=3;i<6;i++)if(!Number.isSafeInteger(s[i])||Math.abs(s[i])>30000)return false;
  if(![0,1,2,3].includes(s[6])||!Array.isArray(s[7])||s[7].length!==t.full.length||!Array.isArray(s[8])||s[8].length%2||s[8].length>t.n*2)return false;
  for(let i=0;i<s[7].length;i++){const v=s[7][i];if(!Number.isInteger(v)||v<0||v>0xffffffff||((v&~t.full[i])|0)!==0)return false;}
  for(let i=0;i<s[8].length;i+=2)if(!Number.isInteger(s[8][i])||s[8][i]<0||s[8][i]>=t.n||!Number.isFinite(s[8][i+1])||s[8][i+1]<0)return false;
  return Number.isInteger(s[9])&&(s[10]===undefined||(typeof s[10]==='string'&&s[10].length<=40));
 }
 function restore(world,s){
  if(!validSnapshot(s))throw Error('Invalid fort piece.');
  let p=world.pieces.get(s[0]);
  if(p&&(p.type!==s[1]||p.x!==s[3]||p.y!==s[4]||p.z!==s[5]||p.rot!==s[6])){removePiece(world,p);p=null;}
  const fresh=!p;if(fresh)p=makePiece(s[0],s[1],s[2],s[3],s[4],s[5],s[6]);
  const cells=fresh||!sameMask(p.mask,s[7])||p.open!==!!(s[9]&1);
  p.mat=s[2];p.mask=s[7].map(v=>v|0);p.dmg=null;
  if(s[8].length){p.dmg=new Array(TYPES[p.type].n).fill(0);for(let i=0;i<s[8].length;i+=2)p.dmg[s[8][i]]=s[8][i+1];}
  p.open=!!(s[9]&1);p.outline=!!(s[9]&2);p.team=s[10]||'';
  if(fresh)addPiece(world,p);
  p.ver++;if(cells){world.rev++;world._colliders=null;}
  return p;
 }
 function serialise(world){return {v:1,seed:world.seed,next:world.next,events:world.events,pieces:[...world.pieces.values()].sort((a,b)=>a.id-b.id).map(snapshot)};}
 function deserialise(data,options={}){
  if(!data||data.v!==1||!Array.isArray(data.pieces)||!Number.isSafeInteger(data.next)||!Number.isSafeInteger(data.events))throw Error('Invalid fort world.');
  const world=createWorld({...options,seed:data.seed});
  if(data.pieces.length>world.maxPieces)throw Error('Fort world has too many pieces.');
  for(const s of data.pieces){if(world.pieces.has(s?.[0]))throw Error('Duplicate fort piece.');restore(world,s);if(s[0]>=data.next)throw Error('Invalid fort piece id.');}
  world.next=data.next;world.events=data.events;return world;
 }
 // Follow the server: apply an event it broadcast. Returns the pieces that changed.
 function applyEvent(world,event){
  const changed=[];
  for(const id of event.del||[]){const p=world.pieces.get(id);if(p){removePiece(world,p);world.rev++;world._colliders=null;}}
  for(const s of event.add||[])changed.push(restore(world,s));
  for(const s of event.set||[])changed.push(restore(world,s));
  if(Number.isSafeInteger(event.n))world.events=Math.max(world.events,event.n);
  for(const s of event.add||[])if(s[0]>=world.next)world.next=s[0]+1;
  return changed;
 }

 /* -------------------------------------------------------------- claims */
 // A banner claims the ground around it for its team: inside, only that team builds. Damage is never restricted.
 function canBuild(world,team,X,Z){
  for(const id of world.banners){const b=world.pieces.get(id);if(!b||!b.team||b.team===(team||''))continue;
   const dx=X-b.x,dz=Z-b.z;if(dx*dx+dz*dz<=CLAIM_RADIUS*CLAIM_RADIUS)return false;}
  return true;
 }
 const centreCell=p=>{const d=worldDims(p);return [p.x+(d[0]>>1),p.z+(d[2]>>1)];};
 const mayEdit=(world,actor,p)=>{const c=centreCell(p);return canBuild(world,actor?.team,c[0],c[1]);};

 /* ------------------------------------------------------------ placement */
 // Snap a wished position (metres: the middle of the piece's footprint, its underside) to the building grid:
 // long sides to 1.5 m steps, thin sides flush against a 1.5 m grid line, heights to whole cells.
 function snap(type,rot,px,py,pz){
  const d=worldDims({type,rot});
  const axis=(v,size)=>{const lo=v/CELL-size/2;if(size>=3)return Math.round(lo/3)*3+0;
   const k=Math.round(lo/3)*3,options=[k,k+3-size,k-size];let best=options[0];for(const c of options)if(Math.abs(c-lo)<Math.abs(best-lo))best=c;return best;};
  return {x:axis(px,d[0])+0,y:Math.round(py/CELL)+0,z:axis(pz,d[2])+0};
 }
 function checkPlace(world,op,actor){
  const t=TYPES[op.type];
  if(!t||!MATERIALS[op.mat])return 'unknown';
  if(![op.x,op.y,op.z].every(Number.isSafeInteger)||Math.abs(op.x)>30000||Math.abs(op.z)>30000||op.y<-16||op.y>240||![0,1,2,3].includes(op.rot))return 'position';
  if(world.pieces.size>=world.maxPieces)return 'full';
  const probe={type:op.type,rot:op.rot,x:op.x,y:op.y,z:op.z},c=centreCell(probe);
  if(!canBuild(world,actor?.team,c[0],c[1]))return 'claimed';
  return null;
 }
 // What placing this piece would give: {ok, why, support, max, level}. Level colours the outline green, yellow or red.
 function preview(world,op,actor){
  const why=checkPlace(world,op,actor);if(why)return {ok:false,why,support:0,max:0,level:'red'};
  const p=makePiece(0,op.type,op.mat,op.x,op.y,op.z,op.rot);p.mask=TYPES[op.type].full.slice();
  addPiece(world,p);
  let over=0,same=false;for(const [id,link] of p._adj){over+=link.over;const q=world.pieces.get(id);if(q.type===p.type&&q.x===p.x&&q.y===p.y&&q.z===p.z&&q.rot===p.rot)same=true;}
  const S=solve(world,[p]),support=S[p._n0],max=MATERIALS[op.mat].support;
  removePiece(world,p);
  if(same||over*2>TYPES[op.type].count)return {ok:false,why:'overlap',support:0,max,level:'red'};
  if(support<=0)return {ok:false,why:'unsupported',support:0,max,level:'red'};
  return {ok:true,why:null,support,max,level:support*2>max?'green':'yellow'};
 }
 function place(world,op,actor){
  const check=preview(world,op,actor);if(!check.ok)return {ok:false,why:check.why};
  const p=makePiece(world.next++,op.type,op.mat,op.x,op.y,op.z,op.rot);
  if(op.filled)p.mask=TYPES[op.type].full.slice();else p.outline=true;
  if(TYPES[op.type].claim)p.team=String(actor?.team||'').slice(0,40);
  addPiece(world,p);if(op.filled){world.rev++;world._colliders=null;}
  const c=pieceBox(p),event=newEvent(world,'place',[(c[0]+c[3])/2,(c[1]+c[4])/2,(c[2]+c[5])/2]);
  event.add.push(snapshot(p));event.id=p.id;return event;
 }

 /* ------------------------------------------------------------- building */
 // Is this cell of the piece held by something: 2 the ground or a neighbouring piece, 1 the piece itself, 0 nothing.
 function anchored(world,p,i){
  const t=TYPES[p.type];if(touchesGround(world,p,t,i))return 2;
  const o=t.off[p.rot],X=p.x+o[i*3],Y=p.y+o[i*3+1],Z=p.z+o[i*3+2];let own=0;
  for(let k=0;k<7;k++){const nb=NEIGHBOURS[k],x=X+nb[0],y=Y+nb[1],z=Z+nb[2];
   if(k){const j=localIndex(p,x,y,z);if(j>=0&&has(p.mask,j))own=1;}
   for(const id of p._adj.keys()){const q=world.pieces.get(id),j=localIndex(q,x,y,z);if(j>=0&&has(q.mask,j))return 2;}}
  return own;
 }
 // Fill cells, then take back any that nothing holds up: building never drops rubble.
 function fillCells(world,p,cells,event){
  const t=TYPES[p.type],added=[];
  for(const i of cells)if(Number.isInteger(i)&&i>=0&&i<t.n&&has(t.full,i)&&!has(p.mask,i)){setBit(p.mask,i);added.push(i);}
  if(!added.length)return added;
  p.ver++;const S=solve(world,[p]),c=p._c,kept=[];
  for(const i of added){if(S[p._n0+c.label[i]]>0)kept.push(i);else clearBit(p.mask,i);}
  if(kept.length){p.outline=false;touch(world,p);mark(world,event,p);}else p.ver++;
  return kept;
 }
 function fill(world,op,actor){
  const p=world.pieces.get(op.id);if(!p)return {ok:false,why:'missing'};if(!mayEdit(world,actor,p))return {ok:false,why:'claimed'};
  if(!Array.isArray(op.cells)||op.cells.length>128)return {ok:false,why:'cells'};
  const event=newEvent(world,'fill',cellCentre(p,0)),kept=fillCells(world,p,op.cells,event);
  if(!kept.length){world.events--;return {ok:false,why:'unsupported'};}
  event.cells=kept;return finish(world,event);
 }
 // The hammer: fill up to n missing cells nearest a point, growing out from whatever already holds.
 function nearestMissing(world,p,n,point){
  // Order: cells that rest on the ground or on another piece first (so the joint is strong before the piece grows),
  // then the lowest, then the nearest to the hammer.
  const t=TYPES[p.type],picked=[];
  for(let round=0;round<n;round++){let best=-1,bd=Infinity;
   for(let i=0;i<t.n;i++){if(!has(t.full,i)||has(p.mask,i))continue;const hold=anchored(world,p,i);if(!hold)continue;
    const c=cellCentre(p,i),dx=c[0]-point[0],dy=c[1]-point[1],dz=c[2]-point[2],d=dx*dx+dy*dy+dz*dz+(hold===2?0:1e6)+t.cv[i]*1e3;
    if(d<bd){bd=d;best=i;}}
   if(best<0)break;setBit(p.mask,best);picked.push(best);}
  for(const i of picked)clearBit(p.mask,i);
  return picked;
 }
 function fillNear(world,op,actor){
  const p=world.pieces.get(op.id);if(!p)return {ok:false,why:'missing'};if(!mayEdit(world,actor,p))return {ok:false,why:'claimed'};
  if(!validPoint(op.p))return {ok:false,why:'point'};
  const cells=nearestMissing(world,p,Math.max(1,Math.min(36,op.n|0)),op.p);
  if(!cells.length)return {ok:false,why:isFull(p)?'complete':'unsupported'};
  return fill(world,{id:p.id,cells},actor);
 }
 function repair(world,op,actor){
  const p=world.pieces.get(op.id);if(!p)return {ok:false,why:'missing'};if(!mayEdit(world,actor,p))return {ok:false,why:'claimed'};
  const point=validPoint(op.p)?op.p:cellCentre(p,0),event=newEvent(world,'repair',point);
  let healed=false;if(p.dmg){for(let i=0;i<p.dmg.length;i++)if(p.dmg[i]>0){p.dmg[i]=0;healed=true;}p.dmg=null;}
  const kept=fillCells(world,p,nearestMissing(world,p,Math.max(0,Math.min(36,op.n===undefined?6:op.n|0)),point),event);
  if(!healed&&!kept.length){world.events--;return {ok:false,why:'complete'};}
  if(healed){p.ver++;mark(world,event,p);}
  event.cells=kept;return finish(world,event);
 }
 function upgrade(world,op,actor){
  const p=world.pieces.get(op.id);if(!p)return {ok:false,why:'missing'};if(!mayEdit(world,actor,p))return {ok:false,why:'claimed'};
  if(!MATERIALS[op.mat]||op.mat===p.mat)return {ok:false,why:'material'};
  const event=newEvent(world,'upgrade',cellCentre(p,0));p.mat=op.mat;p.dmg=null;p.ver++;mark(world,event,p);
  // A weaker material carries less: whatever it can no longer hold comes down.
  collapse(world,event.origin,event.seed,event);return finish(world,event);
 }
 function removeCells(world,p,cells,kind,event){
  const t=TYPES[p.type],gone=[];
  for(const i of cells)if(Number.isInteger(i)&&i>=0&&i<t.n&&has(p.mask,i)){clearBit(p.mask,i);if(p.dmg)p.dmg[i]=0;gone.push(i);}
  if(gone.length){event.debris.push(debrisOf(p,gone,kind,0));touch(world,p);mark(world,event,p);}
  return gone;
 }
 function carve(world,op,actor){
  const p=world.pieces.get(op.id);if(!p)return {ok:false,why:'missing'};if(!mayEdit(world,actor,p))return {ok:false,why:'claimed'};
  if(!Array.isArray(op.cells)||op.cells.length>128)return {ok:false,why:'cells'};
  const first=op.cells.find(i=>Number.isInteger(i)&&i>=0&&i<TYPES[p.type].n&&has(p.mask,i));if(first===undefined)return {ok:false,why:'empty'};
  const event=newEvent(world,'carve',cellCentre(p,first));
  removeCells(world,p,op.cells,'carve',event);collapse(world,event.origin,event.seed,event);return finish(world,event);
 }
 function remove(world,op,actor){
  const p=world.pieces.get(op.id);if(!p)return {ok:false,why:'missing'};if(!mayEdit(world,actor,p))return {ok:false,why:'claimed'};
  const b=pieceBox(p),event=newEvent(world,'remove',[(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2]);
  removeCells(world,p,cellsOf(p.mask,TYPES[p.type].n),'carve',event);
  if(world.pieces.has(p.id)){p.outline=false;mark(world,event,p);if(!popcount(p.mask)&&!event.debris.length){world.rev++;world._colliders=null;}}
  collapse(world,event.origin,event.seed,event);return finish(world,event);
 }
 function toggle(world,op){
  const p=world.pieces.get(op.id);if(!p||!TYPES[p.type].hasLeaf)return {ok:false,why:'missing'};
  const event=newEvent(world,'toggle',cellCentre(p,0));p.open=!p.open;touch(world,p);mark(world,event,p);return finish(world,event);
 }

 /* --------------------------------------------------------------- damage */
 const validPoint=p=>Array.isArray(p)&&p.length===3&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<20000);
 // The first cell a ray meets. mode 'present' (default) hits standing cells, 'full' also the empty cells of a
 // piece's shape (for aiming the hammer at an outline). Open gate and door leaves let rays through.
 function raycast(world,o,d,range=200,mode='present'){
  if(!validPoint(o)||!validPoint(d))return null;
  const len=Math.sqrt(d[0]*d[0]+d[1]*d[1]+d[2]*d[2]);if(len<1e-9)return null;
  const dir=[d[0]/len,d[1]/len,d[2]/len],O=[o[0]/CELL,o[1]/CELL,o[2]/CELL],R=range/CELL;let best=null;
  for(const p of world.pieces.values()){
   const dims=worldDims(p),lo=[p.x,p.y,p.z];let t0=0,t1=best?best.t/CELL:R,axis=-1,miss=false;
   for(let a=0;a<3;a++){const mn=lo[a],mx=lo[a]+dims[a];
    if(dir[a]>-1e-9&&dir[a]<1e-9){if(O[a]<=mn||O[a]>=mx){miss=true;break;}continue;}
    let ta=(mn-O[a])/dir[a],tb=(mx-O[a])/dir[a];if(ta>tb){const s=ta;ta=tb;tb=s;}
    if(ta>t0){t0=ta;axis=a;}if(tb<t1)t1=tb;if(t0>t1){miss=true;break;}}
   if(miss)continue;
   // Walk the cells along the ray inside this piece's box.
   const t=TYPES[p.type],mask=mode==='full'?t.full:p.mask,eps=1e-6,c=[0,0,0],step=[0,0,0],next=[0,0,0],delta=[0,0,0];
   for(let a=0;a<3;a++){const pos=O[a]+dir[a]*(t0+eps);c[a]=Math.max(lo[a],Math.min(lo[a]+dims[a]-1,Math.floor(pos)));
    if(dir[a]>1e-9){step[a]=1;next[a]=(c[a]+1-O[a])/dir[a];delta[a]=1/dir[a];}
    else if(dir[a]<-1e-9){step[a]=-1;next[a]=(c[a]-O[a])/dir[a];delta[a]=-1/dir[a];}
    else{step[a]=0;next[a]=Infinity;delta[a]=Infinity;}}
   let tt=t0,face=axis;
   for(let guard=0;guard<64;guard++){
    const i=localIndex(p,c[0],c[1],c[2]);if(i<0||tt>t1)break;
    if(has(mask,i)&&!(mode==='present'&&p.open&&has(t.leaf,i))){
     const normal=[0,0,0];if(face>=0)normal[face]=dir[face]>0?-1:1;else normal[1]=1;
     best={id:p.id,cell:i,t:tt*CELL,point:[(O[0]+dir[0]*tt)*CELL,(O[1]+dir[1]*tt)*CELL,(O[2]+dir[2]*tt)*CELL],normal};break;}
    const a=next[0]<=next[1]?(next[0]<=next[2]?0:2):(next[1]<=next[2]?1:2);
    tt=next[a];next[a]+=delta[a];c[a]+=step[a];face=a;}
  }
  return best;
 }
 // Damage one cell; when its strength is spent it breaks off. Returns true when the cell broke.
 function damageCell(world,p,i,amount,event,kind='chip'){
  if(!has(p.mask,i)||!(amount>0))return false;
  if(!p.dmg)p.dmg=new Array(TYPES[p.type].n).fill(0);
  p.dmg[i]+=amount;
  if(p.dmg[i]>=hpOf(p)){removeCells(world,p,[i],kind,event);return true;}
  p.ver++;mark(world,event,p);return false;
 }
 const clampDamage=v=>Math.max(0,Math.min(5000,Number(v)||0));
 function hit(world,op){
  const h=raycast(world,op.o,op.d,Math.max(1,Math.min(400,Number(op.range)||200)));if(!h)return {ok:false,why:'miss'};
  const p=world.pieces.get(h.id),event=newEvent(world,'hit',h.point);
  event.hit={id:h.id,cell:h.cell,point:h.point,normal:h.normal,mat:p.mat,broke:damageCell(world,p,h.cell,clampDamage(op.dmg),event)};
  if(event.hit.broke)collapse(world,event.origin,event.seed,event);
  return finish(world,event);
 }
 // A blow on a known cell (axe, pick, battering ram): the cell takes it all and its neighbours a third.
 function strike(world,op){
  const p=world.pieces.get(op.id);if(!p)return {ok:false,why:'missing'};const t=TYPES[p.type],i=op.cell;
  if(!Number.isInteger(i)||i<0||i>=t.n||!has(p.mask,i))return {ok:false,why:'empty'};
  const event=newEvent(world,'strike',cellCentre(p,i)),amount=clampDamage(op.dmg),o=t.off[p.rot];
  let broke=damageCell(world,p,i,amount,event);
  for(let k=1;k<7;k++){const nb=NEIGHBOURS[k],j=localIndex(p,p.x+o[i*3]+nb[0],p.y+o[i*3+1]+nb[1],p.z+o[i*3+2]+nb[2]);
   if(j>=0&&damageCell(world,p,j,amount/3,event))broke=true;}
  event.hit={id:p.id,cell:i,point:event.origin,normal:[0,1,0],mat:p.mat,broke};
  if(broke)collapse(world,event.origin,event.seed,event);
  return finish(world,event);
 }
 // An explosion: every cell whose middle lies inside the blast is gone, across every piece it reaches. The radius is
 // the one for stone; softer materials lose more (see MATERIALS.blast). A shell around the hole is cracked.
 function blast(world,op){
  if(!validPoint(op.c))return {ok:false,why:'point'};
  const r=Math.max(.2,Math.min(8,Number(op.r)||1)),power=clampDamage(op.power===undefined?400:op.power),c=op.c,reach=r*1.9+.9;
  const event=newEvent(world,'blast',[c[0],c[1],c[2]]);event.r=r;
  // Which way the charge was travelling (optional): only used to stage the debris.
  if(validPoint(op.d)){const l=Math.sqrt(op.d[0]*op.d[0]+op.d[1]*op.d[1]+op.d[2]*op.d[2]);if(l>1e-6)event.dir=[op.d[0]/l,op.d[1]/l,op.d[2]/l];}
  const pieces=[...world.pieces.values()].sort((a,b)=>a.id-b.id);
  for(const p of pieces){const b=pieceBox(p);
   if(c[0]<b[0]-reach||c[0]>b[3]+reach||c[1]<b[1]-reach||c[1]>b[4]+reach||c[2]<b[2]-reach||c[2]>b[5]+reach)continue;
   const t=TYPES[p.type],rm=r*MATERIALS[p.mat].blast,shell=rm+.8,gone=[],cracked=[];
   for(let i=0;i<t.n;i++){if(!has(p.mask,i))continue;const q=cellCentre(p,i),dx=q[0]-c[0],dy=q[1]-c[1],dz=q[2]-c[2],d2=dx*dx+dy*dy+dz*dz;
    if(d2<=rm*rm)gone.push(i);else if(d2<=shell*shell)cracked.push(i,1-(Math.sqrt(d2)-rm)/.8);}
   removeCells(world,p,gone,'blast',event);
   for(let k=0;k<cracked.length;k+=2)damageCell(world,p,cracked[k],power*.5*cracked[k+1],event,'blast');
  }
  collapse(world,event.origin,event.seed,event);
  return finish(world,event);
 }

 /* ------------------------------------------------------------ operations */
 const OPS={place,fill,fillNear,carve,hit,strike,blast,repair,upgrade,remove,toggle};
 // The single way in: validate an intent and apply it. actor = {team} decides who may build inside a claim.
 function apply(world,op,actor=null){
  if(!op||typeof op!=='object'||!Object.prototype.hasOwnProperty.call(OPS,op.t))return {ok:false,why:'unknown'};
  return OPS[op.t](world,op,actor);
 }

 /* ------------------------------------------------------------- colliders */
 // Fewest upright boxes covering a set of cells: grow each box along the piece, then through it, then upwards.
 function mergeCells(t,mask){
  const used=newMask(t.n),out=[],ok=(u,v,w)=>{const i=u+t.W*(w+t.D*v);return has(mask,i)&&!has(used,i);};
  for(let s=0;s<t.n;s++){if(!has(mask,s)||has(used,s))continue;
   const u0=t.cu[s],v0=t.cv[s],w0=t.cw[s];let u1=u0+1,w1=w0+1,v1=v0+1;
   while(u1<t.W&&ok(u1,v0,w0))u1++;
   grow:while(w1<t.D){for(let u=u0;u<u1;u++)if(!ok(u,v0,w1))break grow;w1++;}
   rise:while(v1<t.H){for(let w=w0;w<w1;w++)for(let u=u0;u<u1;u++)if(!ok(u,v1,w))break rise;v1++;}
   for(let v=v0;v<v1;v++)for(let w=w0;w<w1;w++)for(let u=u0;u<u1;u++)setBit(used,u+t.W*(w+t.D*v));
   out.push([u0,v0,w0,u1,v1,w1]);}
  return out;
 }
 // A piece's present cells as boxes for movement: `walls` [x, z, width, depth, top] for boxes standing on the ground,
 // `surfaces` {minX,maxX,minZ,maxZ,top,bottom} for the rest, and `boxes` [x0,y0,z0,x1,y1,z1] for everything.
 function colliders(world,p){
  if(p._col&&p._col.ver===p.ver)return p._col;
  const t=TYPES[p.type],boxes=[],walls=[],surfaces=[];
  if(t.solid){
   let mask=p.mask;
   if(p.open&&t.hasLeaf)mask=p.mask.map((v,i)=>v&~t.leaf[i]);
   if(t.slope){
    // Treads: each column whose top cell stands becomes two half steps at the height of the slope there, so the
    // game's 0.45 m step limit can climb it.
    const rest=mask.slice(),s=t.slope,top=newMask(t.W*t.D);
    for(let w=0;w<t.D;w++)for(let u=0;u<t.W;u++){let v=t.H-1;while(v>=0&&!has(t.full,u+t.W*(w+t.D*v)))v--;
     if(v<0||!has(mask,u+t.W*(w+t.D*v)))continue;setBit(top,u+t.W*w);
     for(let k=0;k<=v;k++){const i=u+t.W*(w+t.D*k);if(s.thick?k>=v-1:true)clearBit(rest,i);}}
    for(let u=0;u<t.W;u++){let w=0;while(w<t.D){if(!has(top,u+t.W*w)){w++;continue;}let w1=w+1;while(w1<t.D&&has(top,u+t.W*w1))w1++;
     for(let h=0;h<2;h++){const y1=Math.min(t.H,s.rise*(u+h/2+.25)+s.lift),y0=s.thick?Math.max(0,y1-s.thick):0;boxes.push(localBox(p,u+h/2,y0,w,u+(h+1)/2,y1,w1));}
     w=w1;}}
    for(const b of mergeCells(t,rest))boxes.push(localBox(p,b[0],b[1],b[2],b[3],b[4],b[5]));
   }else for(const b of mergeCells(t,mask))boxes.push(localBox(p,b[0],b[1],b[2],b[3],b[4],b[5]));
   for(const b of boxes){
    const cx=(b[0]+b[3])/2,cz=(b[2]+b[5])/2;
    if(b[1]<=world.ground(cx,cz)+.01)walls.push([cx,cz,b[3]-b[0],b[5]-b[2],b[4]]);
    else surfaces.push({minX:b[0],maxX:b[3],minZ:b[2],maxZ:b[5],top:b[4],bottom:b[1]});}
  }
  return p._col={ver:p.ver,boxes,walls,surfaces};
 }
 // Everything standing, for parkour.js. Rebuilt only when the set of cells changed (world.rev).
 function worldColliders(world){
  if(world._colliders&&world._colliders.rev===world.rev)return world._colliders;
  const walls=[],surfaces=[];
  for(const p of world.pieces.values()){const c=colliders(world,p);for(const w of c.walls)walls.push(w);for(const s of c.surfaces)surfaces.push(s);}
  return world._colliders={rev:world.rev,walls,surfaces};
 }
 // Support of every piece without changing anything (for drawing and for the build preview).
 function supportOf(world){const S=solve(world),out=new Map();
  for(const p of world.pieces.values()){let best=0;for(let k=0;k<p._c.count;k++)if(S[p._n0+k]>best)best=S[p._n0+k];p.sup=best;out.set(p.id,best);}return out;}

 const api={CELL,MAX_PIECES,CLAIM_RADIUS,MATERIALS,MATERIAL_NAMES,TYPES,TYPE_NAMES,
  createWorld,apply,applyEvent,preview,snap,raycast,colliders,worldColliders,supportOf,canBuild,
  serialise,deserialise,snapshot,restore,
  hash,has,popcount,newMask,cellsOf,isFull,worldDims,localIndex,localBox,cellCentre,pieceBox,mergeCells,components};
 root.FortRules=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
