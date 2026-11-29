'use strict';
// An endless world made from a seed, one square chunk at a time.
// Pure data, no drawing: the same seed gives the same chunk on every machine, so a server can run this file too.
// Keep it deterministic: integer hashing, + - * / and sqrt only. No Math.random, no sin/cos, no clock, no DOM.
// Everything is axis-aligned because the game's movement only understands upright boxes.
(function(root){
const CHUNK=64,CELL=2,RES=CHUNK/CELL;          // a chunk is 64 m, its ground a 2 m lattice
const GRID=96,MAIN_EVERY=4;                     // road lines every 96 m; every fourth is a main road
const MAIN_HALF=5,MINOR_HALF=3.5,WALK=2.5;      // road half-widths and the pavement beside them
const FLOOR=3.2;

function hash(seed,x,y){let h=(seed^Math.imul(x|0,374761393)^Math.imul(y|0,668265263))|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296;}
const fade=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v,step=(a,b,v)=>fade(clamp((v-a)/(b-a),0,1));
function noise(seed,x,z){const ix=Math.floor(x),iz=Math.floor(z),fx=fade(x-ix),fz=fade(z-iz);
 return mix(mix(hash(seed,ix,iz),hash(seed,ix+1,iz),fx),mix(hash(seed,ix,iz+1),hash(seed,ix+1,iz+1),fx),fz);}
function fbm(seed,x,z,octaves){let sum=0,amp=.5,total=0;for(let i=0;i<octaves;i++){sum+=noise(seed+i*101,x,z)*amp;total+=amp;amp*=.5;x*=2.03;z*=2.03;}return sum/total;}
// A small seeded generator for the choices made inside one city block.
function stream(seed){let s=seed|0||1;return ()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)/4294967296;};}

root.createWorldGenerator=function({seed=1}={}){
 seed=seed|0;
 // How built-up a place is, 0 (wild) to 1 (downtown). Changes over about a kilometre.
 const urban=(x,z)=>step(.5,.7,fbm(seed+11,x/1100,z/1100,2));
 // The land: broad swells, with towns sitting on calmer ground.
 function height(x,z){
  const broad=fbm(seed+1,x/900,z/900,2),hills=fbm(seed+2,x/260,z/260,3),fine=noise(seed+3,x/36,z/36);
  const wild=4+broad*14+hills*22*step(.3,.75,broad)+fine*1.1,town=6+broad*10;
  return mix(wild,town,urban(x,z)*.92);
 }
 /* ---------------------------------------------------------------- roads */
 const main=i=>((i%MAIN_EVERY)+MAIN_EVERY)%MAIN_EVERY===0;
 // Where road line i runs. axis 0: a north-south road at this x. axis 1: an east-west road at this z.
 const line=(axis,i)=>i*GRID+(hash(seed+21+axis,i,7)-.5)*GRID*.36;
 const half=i=>main(i)?MAIN_HALF:MINOR_HALF;
 // Road line i is cut into 96 m stretches along its length; main roads always exist, side streets only in towns.
 function exists(axis,i,j){
  if(main(i))return true;
  const along=(j+.5)*GRID,across=line(axis,i),u=axis?urban(along,across):urban(across,along);
  return u>.3&&hash(seed+31+axis,i,j)<.35+u*.6;
 }
 /* ------------------------------------------------------------ buildings */
 const blocks=new Map();
 // The buildings of the block between road lines i..i+1 (x) and j..j+1 (z).
 function block(i,j){
  const key=i+','+j;let list=blocks.get(key);if(list)return list;
  list=[];
  const x0=line(0,i)+half(i)+WALK,x1=line(0,i+1)-half(i+1)-WALK,z0=line(1,j)+half(j)+WALK,z1=line(1,j+1)-half(j+1)-WALK;
  const u=urban((x0+x1)/2,(z0+z1)/2),rand=stream(Math.floor(hash(seed+41,i,j)*4294967296));
  if(u>.18&&x1-x0>14&&z1-z0>14){
   const target=mix(30,17,u);
   (function split(ax0,ax1,az0,az1,depth){
    const w=ax1-ax0,d=az1-az0;
    if(depth<6&&(w>target*1.6||d>target*1.6)){
     const cut=.38+rand()*.24;
     if(w>=d){const m=ax0+w*cut;split(ax0,m,az0,az1,depth+1);split(m,ax1,az0,az1,depth+1);}
     else{const m=az0+d*cut;split(ax0,ax1,az0,m,depth+1);split(ax0,ax1,m,az1,depth+1);}
     return;
    }
    const empty=rand(),inset=1+rand()*2.5,tall=rand(),tone=rand(),shrink=rand();
    if(empty>.25+u*.65||w<8||d<8)return;      // yards, car parks and squares
    let bx0=ax0+inset,bx1=ax1-inset,bz0=az0+inset,bz1=az1-inset;
    if(shrink<.4){if(bx1-bx0>bz1-bz0)bx1-=(bx1-bx0)*.25;else bz1-=(bz1-bz0)*.25;}
    if(bx1-bx0<5||bz1-bz0<5)return;
    const floors=Math.max(1,Math.round(1+tall*tall*mix(2,13,u*u)));
    const cx=(bx0+bx1)/2,cz=(bz0+bz1)/2;
    const base=Math.min(height(cx,cz),height(bx0,bz0),height(bx1,bz0),height(bx0,bz1),height(bx1,bz1));
    list.push({x0:bx0,x1:bx1,z0:bz0,z1:bz1,base,top:base+floors*FLOOR+.6,floors,tone});
   })(x0,x1,z0,z1,0);
  }
  if(blocks.size>400)blocks.delete(blocks.keys().next().value);
  blocks.set(key,list);return list;
 }
 /* --------------------------------------------------------------- chunks */
 function chunk(cx,cz){
  const x0=cx*CHUNK,z0=cz*CHUNK,x1=x0+CHUNK,z1=z0+CHUNK,n=RES+3;
  // Ground heights with one extra lattice row on every side, so normals match across chunk edges.
  const heights=new Float64Array(n*n);
  for(let r=0;r<n;r++)for(let c=0;c<n;c++)heights[r*n+c]=height(x0+(c-1)*CELL,z0+(r-1)*CELL);
  const roads=[],i0=Math.floor(x0/GRID)-1,i1=Math.floor(x1/GRID)+1,j0=Math.floor(z0/GRID)-1,j1=Math.floor(z1/GRID)+1;
  for(let i=i0;i<=i1;i++){const x=line(0,i),h=half(i);if(x+h<=x0||x-h>=x1)continue;
   for(let j=j0;j<=j1;j++){if(!exists(0,i,j))continue;const a=Math.max(z0,j*GRID),b=Math.min(z1,(j+1)*GRID);if(b>a)roads.push({x0:Math.max(x0,x-h),x1:Math.min(x1,x+h),z0:a,z1:b,main:main(i)});}}
  for(let j=j0;j<=j1;j++){const z=line(1,j),h=half(j);if(z+h<=z0||z-h>=z1)continue;
   for(let i=i0;i<=i1;i++){if(!exists(1,j,i))continue;const a=Math.max(x0,i*GRID),b=Math.min(x1,(i+1)*GRID);if(b>a)roads.push({x0:a,x1:b,z0:Math.max(z0,z-h),z1:Math.min(z1,z+h),main:main(j)});}}
  const buildings=[];
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++)for(const b of block(i,j)){const mx=(b.x0+b.x1)/2,mz=(b.z0+b.z1)/2;if(mx>=x0&&mx<x1&&mz>=z0&&mz<z1)buildings.push(b);}
  return {cx,cz,x0,z0,size:CHUNK,cell:CELL,res:RES,heights,roads,buildings,urban:urban(x0+CHUNK/2,z0+CHUNK/2)};
 }
 // Ground height at any point, on the same triangles the ground is drawn with.
 function surface(x,z,lattice=height){
  const ix=Math.floor(x/CELL),iz=Math.floor(z/CELL),fx=x/CELL-ix,fz=z/CELL-iz;
  const a=lattice(ix*CELL,iz*CELL),b=lattice((ix+1)*CELL,iz*CELL),c=lattice(ix*CELL,(iz+1)*CELL);
  if(fx+fz<=1)return a+(b-a)*fx+(c-a)*fz;
  const d=lattice((ix+1)*CELL,(iz+1)*CELL);return d+(c-d)*(1-fx)+(b-d)*(1-fz);
 }
 // What movement collides with in one chunk, in the shapes parkour.js takes: walls are [x, z, width, depth, top].
 const colliders=data=>({walls:data.buildings.map(b=>[(b.x0+b.x1)/2,(b.z0+b.z1)/2,b.x1-b.x0,b.z1-b.z0,b.top])});
 return {seed,CHUNK,CELL,RES,GRID,height,surface,urban,chunk,colliders,line,exists};
};
})(typeof window==='object'?window:globalThis);
