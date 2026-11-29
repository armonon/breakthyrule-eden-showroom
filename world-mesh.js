'use strict';
// Turns one chunk of world-chunks.js data into plain vertex arrays, ready to hand to the graphics card.
// No THREE and no DOM in here, so the same file runs on the page or in a background worker (world-worker.js).
// Two meshes per chunk keep draw calls low: `land` (ground, roads, trees, rocks, rubble, plinths, lamp posts;
// vertex colours only) and `built` (buildings; vertex colours times a window texture). `lamps` are glow points.
(function(root){
const lin=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);
const rgb=hex=>[lin((hex>>16&255)/255),lin((hex>>8&255)/255),lin((hex&255)/255)];
const mix3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t],scale3=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const clamp01=v=>v<0?0:v>1?1:v;
const GRASS=[rgb(0x58803a),rgb(0x789648)],WOOD=rgb(0x3d5a2c),PAVE=rgb(0x8f8f88),ROAD=rgb(0x5a5c5e),MAIN=rgb(0x4e5054),LINE=rgb(0xe6dfb8);
const BARK=rgb(0x4a3a2a),LEAF=[rgb(0x2f5a2a),rgb(0x44702f),rgb(0x5b7a34)],ROCK=[rgb(0x7c7b74),rgb(0x93907f)],RUBBLE=rgb(0x5d5750),PLINTH=rgb(0xcfcabb),POLE=rgb(0x2c2f31);
const WALLS=[0xd8cfc0,0xb9b2a6,0xc9b8a0,0xa9b4bd,0xd9d4cc,0x9c8f84,0xbfc6c9,0xb59d86].map(rgb);
const WIN=8;                                   // the window texture holds an 8 x 8 grid of windows
function ihash(a,b){let h=(Math.imul(a|0,374761393)^Math.imul(b|0,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}

root.buildWorldChunkMesh=function(gen,d){
 const CELL=d.cell,RES=d.res,N=RES+3,h=d.heights,X0=d.x0,Z0=d.z0,core=gen.core;
 const P=[],Nn=[],C=[],I=[];                     // land
 const inCore=(x,z)=>!!core&&x>=core.minX&&x<=core.maxX&&z>=core.minZ&&z<=core.maxZ;
 const ground=(x,z)=>{const lx=(x-X0)/CELL,lz=(z-Z0)/CELL,ix=Math.min(RES-1,Math.max(0,Math.floor(lx))),iz=Math.min(RES-1,Math.max(0,Math.floor(lz))),fx=lx-ix,fz=lz-iz;
  const a=h[(iz+1)*N+ix+1],b=h[(iz+1)*N+ix+2],c=h[(iz+2)*N+ix+1];if(fx+fz<=1)return a+(b-a)*fx+(c-a)*fz;const e=h[(iz+2)*N+ix+2];return e+(c-e)*(1-fx)+(b-e)*(1-fz);};
 // The hand-made core draws its own ground; ours sits just under it there.
 const sink=(x,z)=>inCore(x,z)?.14:0;
 const quad=(a,b,c,e,n,col)=>{const s=P.length/3;for(const v of [a,b,c,e]){P.push(v[0]-X0,v[1],v[2]-Z0);Nn.push(n[0],n[1],n[2]);C.push(col[0],col[1],col[2]);}I.push(s,s+1,s+2,s,s+2,s+3);};
 const tri=(a,b,c,col)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  const s=P.length/3;for(const v of [a,b,c]){P.push(v[0]-X0,v[1],v[2]-Z0);Nn.push(nx,ny,nz);C.push(col[0],col[1],col[2]);}I.push(s,s+1,s+2);};
 const boxOn=(x0,x1,z0,z1,y0,y1,col,top=col)=>{
  quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],col);quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],col);
  quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],col);quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],col);
  quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],top);};

 /* street lamps: on main roads in towns, every 32 m on alternating sides. Found first, so the ground can carry their light. */
 const spots=[],WARM=[1.9,1.35,.75];
 for(const road of d.roads){if(!road.main)continue;const alongZ=road.x1-road.x0<road.z1-road.z0,mid=alongZ?(road.x0+road.x1)/2:(road.z0+road.z1)/2,a0=alongZ?road.z0:road.x0,a1=alongZ?road.z1:road.x1;
  if((alongZ?road.x1-road.x0:road.z1-road.z0)<9.9)continue;
  for(let k=Math.ceil(a0/32);k*32<a1;k++){const s=k*32,side=k&1?1:-1,x=alongZ?mid+side*6.1:s,z=alongZ?s:mid+side*6.1;
   if(x<X0||x>=X0+d.size||z<Z0||z>=Z0+d.size||gen.urban(x,z)<.35)continue;spots.push({x,z,ax:alongZ?-side*1.6:0,az:alongZ?0:-side*1.6});}}
 // A pool of warm light painted into the ground's colours under each lamp: no real lights, so it costs nothing to draw.
 const lit=(col,x,z)=>{let k=0;for(const s of spots){const dx=x-s.x-s.ax,dz=z-s.z-s.az,q=dx*dx+dz*dz;if(q<121)k+=(1-q/121)*(1-q/121);}return k?[col[0]+WARM[0]*k*(.25+col[0]),col[1]+WARM[1]*k*(.25+col[1]),col[2]+WARM[2]*k*(.25+col[2])]:col;};
 /* ground lattice */
 const sites=d.sites||[];
 for(let r=0;r<=RES;r++)for(let c=0;c<=RES;c++){
  const wx=X0+c*CELL,wz=Z0+r*CELL,i=(r+1)*N+c+1;P.push(c*CELL,h[i]-sink(wx,wz),r*CELL);
  const nx=h[i-1]-h[i+1],nz=h[i-N]-h[i+N],len=Math.hypot(nx,2*CELL,nz);Nn.push(nx/len,2*CELL/len,nz/len);
  const u=gen.urban(wx,wz),f=gen.forest(wx,wz),v=ihash(wx,wz);
  let col=mix3(mix3(GRASS[0],GRASS[1],v),WOOD,f*.7);col=mix3(col,PAVE,clamp01((u-.2)/.25)*gen.beyond(wx,wz));
  for(const s of sites)if(wx>=s.x0&&wx<=s.x1&&wz>=s.z0&&wz<=s.z1)col=PAVE;
  col=lit(col,wx,wz);C.push(col[0],col[1],col[2]);
 }
 for(let r=0;r<RES;r++)for(let c=0;c<RES;c++){const a=r*(RES+1)+c,b=a+1,e=a+RES+1,f=e+1;I.push(a,e,b,b,e,f);}

 /* roads: a skin laid on the ground's own triangles, so it never sinks into or floats over the land */
 const lamps=[];
 for(const road of d.roads){
  const cuts=(a,b)=>{const out=[a];for(let v=Math.ceil(a/CELL)*CELL;v<b;v+=CELL)if(v>a+1e-6)out.push(v);out.push(b);return out;};
  const xs=cuts(road.x0,road.x1),zs=cuts(road.z0,road.z1),base=P.length/3,c=road.main?MAIN:ROAD;
  for(const z of zs)for(const x of xs){P.push(x-X0,ground(x,z)+.07,z-Z0);Nn.push(0,1,0);const k=lit(c,x,z);C.push(k[0],k[1],k[2]);}
  for(let r=0;r<zs.length-1;r++)for(let q=0;q<xs.length-1;q++){const a=base+r*xs.length+q,b=a+1,e=a+xs.length,f=e+1;I.push(a,e,b,b,e,f);}
  if(!road.main)continue;
  // Centre dashes.
  const alongZ=road.x1-road.x0<road.z1-road.z0,mid=alongZ?(road.x0+road.x1)/2:(road.z0+road.z1)/2,a0=alongZ?road.z0:road.x0,a1=alongZ?road.z1:road.x1;
  const wide=alongZ?road.x1-road.x0:road.z1-road.z0;if(wide<9.9)continue;      // a road cut by the chunk edge: the neighbour draws the middle
  for(let k=Math.ceil(a0/8);k*8+3<=a1;k++){const s=k*8,e=s+3;if(s<a0)continue;
   const p=alongZ?[[mid-.12,s],[mid+.12,s],[mid+.12,e],[mid-.12,e]]:[[s,mid+.12],[s,mid-.12],[e,mid-.12],[e,mid+.12]];
   quad(...p.map(([x,z])=>[x,ground(x,z)+.085,z]),[0,1,0],LINE);}
 }

 for(const sp of spots){const {x,z}=sp,y=ground(x,z),ax=sp.ax*.7,az=sp.az*.7;boxOn(x-.09,x+.09,z-.09,z+.09,y,y+5.4,POLE);
  boxOn(Math.min(x,x+ax)-.06,Math.max(x,x+ax)+.06,Math.min(z,z+az)-.06,Math.max(z,z+az)+.06,y+5.3,y+5.42,POLE);lamps.push(x+ax-X0,y+5.2,z+az-Z0);}
 /* trees, rocks, rubble, landmark plinths */
 for(const p of d.props||[]){
  if(p.kind==='tree'){
   const t=.16+p.h*.018,y=p.y-.3,ty=p.y+p.h*.42;boxOn(p.x-t,p.x+t,p.z-t,p.z+t,y,ty,BARK);
   const leaf=mix3(LEAF[Math.floor(p.tone*3)%3],LEAF[(Math.floor(p.tone*3)+1)%3],p.tone*3%1),turn=p.tone*6.283;
   for(const [y0,y1,rad,shade] of [[p.y+p.h*.3,p.y+p.h*.78,p.r,.82],[p.y+p.h*.52,p.y+p.h,p.r*.68,1]]){
    const col=scale3(leaf,shade),apex=[p.x,y1,p.z];
    for(let k=0;k<6;k++){const a=turn+k*1.0472,b=a+1.0472;tri([p.x+Math.cos(a)*rad,y0,p.z+Math.sin(a)*rad],apex,[p.x+Math.cos(b)*rad,y0,p.z+Math.sin(b)*rad],col);}
   }
  }else{
   const col=mix3(ROCK[0],ROCK[1],p.tone),r=p.r*.65,y0=p.y-.4,y1=p.y+p.h*.8,top=[p.x+(p.tone-.5)*r*.6,p.y+p.h,p.z+(.5-p.tone)*r*.5];
   const ring=[];for(let k=0;k<5;k++){const a=p.tone*6.283+k*1.2566,rr=r*(.8+ihash(k,p.x*7|0)*.4);ring.push([p.x+Math.cos(a)*rr,p.z+Math.sin(a)*rr]);}
   for(let k=0;k<5;k++){const a=ring[k],b=ring[(k+1)%5];tri([a[0],y0,a[1]],[a[0]*.8+p.x*.2,y1,a[1]*.8+p.z*.2],[b[0],y0,b[1]],scale3(col,.85));tri([b[0],y0,b[1]],[a[0]*.8+p.x*.2,y1,a[1]*.8+p.z*.2],[b[0]*.8+p.x*.2,y1,b[1]*.8+p.z*.2],scale3(col,.85));
    tri([a[0]*.8+p.x*.2,y1,a[1]*.8+p.z*.2],top,[b[0]*.8+p.x*.2,y1,b[1]*.8+p.z*.2],col);}
  }
 }
 for(const b of d.rubble||[]){
  boxOn(b.x0,b.x1,b.z0,b.z1,b.base-1.5,b.base+.9,RUBBLE,scale3(RUBBLE,.8));
  const w=b.x1-b.x0,dp=b.z1-b.z0;for(let k=0;k<7;k++){const u=ihash(k,b.x0*13|0),v=ihash(k+31,b.z0*13|0),s=.6+ihash(k+77,b.x1|0)*1.5,x=b.x0+1+u*(w-2-s),z=b.z0+1+v*(dp-2-s);boxOn(x,x+s,z,z+s,b.base+.8,b.base+.9+s*.7,scale3(RUBBLE,.9+u*.5));}
 }
 for(const s of sites)boxOn(s.x-s.w/2-1.5,s.x+s.w/2+1.5,s.z-s.d/2-1.5,s.z+s.d/2+1.5,s.low-1.5,s.base,scale3(PLINTH,.8),PLINTH);

 /* buildings */
 let built=null;
 if(d.buildings.length){
  const p=[],n=[],cc=[],uv=[],ix=[];
  const face=(a,b,c,e,nrm,col,u0,u1,v0,v1)=>{const s=p.length/3;for(const v of [a,b,c,e]){p.push(v[0]-X0,v[1],v[2]-Z0);n.push(nrm[0],nrm[1],nrm[2]);cc.push(col[0],col[1],col[2]);}uv.push(u0,v0,u1,v0,u1,v1,u0,v1);ix.push(s,s+1,s+2,s,s+2,s+3);};
  // Window columns are 3 m wide and floors 3.2 m tall; whole numbers of them, so no window is cut by a corner.
  const walls=(b,y0,y1,floors,col,ou,ov,blank)=>{
   const nx=Math.max(1,Math.round((b.x1-b.x0)/3)),nz=Math.max(1,Math.round((b.z1-b.z0)/3));
   const u=k=>blank?[.5/64,.5/64]:[ou,ou+k/WIN],v=blank?[.5/64,.5/64]:[ov,ov+floors/WIN];
   face([b.x0,y0,b.z1],[b.x1,y0,b.z1],[b.x1,y1,b.z1],[b.x0,y1,b.z1],[0,0,1],col,...u(nx),...v);
   face([b.x1,y0,b.z0],[b.x0,y0,b.z0],[b.x0,y1,b.z0],[b.x1,y1,b.z0],[0,0,-1],col,...u(nx),...v);
   face([b.x1,y0,b.z1],[b.x1,y0,b.z0],[b.x1,y1,b.z0],[b.x1,y1,b.z1],[1,0,0],col,...u(nz),...v);
   face([b.x0,y0,b.z0],[b.x0,y0,b.z1],[b.x0,y1,b.z1],[b.x0,y1,b.z0],[-1,0,0],col,...u(nz),...v);
   const roof=scale3(col,.5);face([b.x0,y1,b.z1],[b.x1,y1,b.z1],[b.x1,y1,b.z0],[b.x0,y1,b.z0],[0,1,0],roof,.5/64,.5/64,.5/64,.5/64);};
  for(const b of d.buildings){
   const col=WALLS[Math.floor(b.tone*WALLS.length)%WALLS.length],ou=Math.floor(b.lit*WIN)/WIN,ov=Math.floor(b.lit*WIN*WIN%WIN)/WIN;
   // The lowest strip is a blank plinth reaching below ground, so a building on a slope never shows a gap.
   walls({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1},b.base-3,b.base+.6,0,scale3(col,.7),0,0,true);
   walls(b,b.base+.6,b.top,b.floors,col,ou,ov,false);
   if(b.tier)walls(b.tier,b.top,b.tier.top,b.tier.floors,scale3(col,.92),ou,ov,false);
   if(b.hut)walls(b.hut,b.top,b.hut.top,0,scale3(col,.75),0,0,true);
  }
  built={position:new Float32Array(p),normal:new Float32Array(n),color:new Float32Array(cc),uv:new Float32Array(uv),index:p.length/3>65535?new Uint32Array(ix):new Uint16Array(ix)};
 }
 const land={position:new Float32Array(P),normal:new Float32Array(Nn),color:new Float32Array(C),index:P.length/3>65535?new Uint32Array(I):new Uint16Array(I)};
 return {cx:d.cx,cz:d.cz,x0:X0,z0:Z0,sites:d.sites||[],land,built,lamps:lamps.length?new Float32Array(lamps):null,triangles:I.length/3+(built?built.index.length/3:0)};
};
root.worldChunkTransfer=m=>{const out=[m.land.position.buffer,m.land.normal.buffer,m.land.color.buffer,m.land.index.buffer];if(m.built)out.push(m.built.position.buffer,m.built.normal.buffer,m.built.color.buffer,m.built.uv.buffer,m.built.index.buffer);if(m.lamps)out.push(m.lamps.buffer);return out;};
})(typeof window==='object'?window:globalThis);
