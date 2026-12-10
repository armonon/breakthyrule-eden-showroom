'use strict';
// The land of Thy Valley (valley.html): one deterministic height function and a 2 m walking grid, shared by the
// simulation (valley-sim.js) and the picture (valley-view.js). No THREE, no DOM. Metres; y up; north is -z.
(function(root){
 const WATER=0,REACH=76,CELL=2,N=80,HALF=N*CELL/2;
 const HEARTH={x:0,z:8},SHRINE={x:0,z:-5},TEMPLE={x:0,z:-29},QUIET={x:-50,z:-40},PASS={x:-26,z:68},QUARRY={x:-20,z:-57},LAKE={x:43,z:36,r:17};
 const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
 const hash=(x,z)=>{let h=Math.imul(x|0,374761393)^Math.imul(z|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
 const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b);};
 const fbm=(x,z,o=4)=>{let s=0,a=.5,t=0;for(let k=0;k<o;k++){s+=a*noise(x,z);t+=a;a*=.5;x=x*2.03+17.1;z=z*2.03-9.7;}return s/t;};
 const riverX=z=>33+9*Math.sin(z*.045+.3)+3*Math.sin(z*.11);
 const riverGap=(x,z)=>z<LAKE.z?Math.abs(x-riverX(z)):99;
 const lakeGap=(x,z)=>Math.hypot(x-LAKE.x,(z-LAKE.z)*1.15)-LAKE.r-3*(noise(x*.12+5,z*.12)-.5)*2;
 function height(x,z){
  const r=Math.hypot(x,z*.96),n=fbm(x*.028+40,z*.028+11),d=noise(x*.16,z*.16);
  let h=1.5+n*3.4+d*.35;
  h=mix(h,2.1+d*.12,1-smooth(26,44,Math.hypot(x-6,z-8)));// the village floor
  const tk=Math.hypot(x-TEMPLE.x,z-TEMPLE.z);h=mix(h,5.2,1-smooth(12.5,23,tk));// the temple knoll
  const q=Math.hypot(x-QUIET.x,z-QUIET.z);h=mix(h,1.1+d*.25,1-smooth(9,20,q));// the hollow
  // hills: gentle shoulders, then crags; a gap in the south-west where travellers come in, another where the river enters
  const ridge=1-Math.abs(fbm(x*.021-7,z*.021+3)*2-1),rock=fbm(x*.06,z*.06+90);
  let rim=smooth(60,118,r)*(20+ridge*34+rock*9)+smooth(54,74,r)*(2+rock*3);
  const pass=Math.abs((x+26)*.93+(z-60)*.35);if(z>20)rim*=mix(.1,1,smooth(5,22,pass));
  rim*=mix(.06,1,smooth(5,26,riverGap(x,z)));rim*=mix(.3,1,smooth(2,18,lakeGap(x,z)));
  rim*=mix(.12,1,smooth(9,27,q));rim*=mix(.25,1,smooth(5,13,Math.hypot(x-QUARRY.x,z-QUARRY.z-2)));
  h+=rim;
  h=mix(-1.9,h,smooth(1.6,8.5,riverGap(x,z)));h=mix(-2.6,h,smooth(-5,6.5,lakeGap(x,z)));
  return h;
 }
 const index=(x,z)=>{const i=Math.floor((x+HALF)/CELL),j=Math.floor((z+HALF)/CELL);return i<0||j<0||i>=N||j>=N?-1:j*N+i;};
 const centre=c=>[(c%N+.5)*CELL-HALF,((c/N|0)+.5)*CELL-HALF];
 let heights=null,open=null;
 function grid(){
  if(open)return {heights,open};
  heights=new Float32Array(N*N);open=new Uint8Array(N*N);
  for(let c=0;c<N*N;c++){const [x,z]=centre(c);heights[c]=height(x,z);}
  for(let c=0;c<N*N;c++){const [x,z]=centre(c),slope=Math.hypot(height(x+1,z)-height(x-1,z),height(x,z+1)-height(x,z-1))/2;
   open[c]=heights[c]>.2&&slope<.95&&Math.hypot(x,z)<REACH?1:0;}
  return {heights,open};
 }
 // `ground` replaces the grid's own open cells (a village with a bridge has more of them).
 // A* over the grid; `cost(cell)` is 1 for grass, less on roads, Infinity when built over. Returns points, or null.
 const G=new Float32Array(N*N),FROM=new Int32Array(N*N),MARK=new Int32Array(N*N);let stamp=0;
 function route(x0,z0,x1,z1,cost,ground){
  const open=ground||grid().open,a=nearest(x0,z0,cost,open),b=nearest(x1,z1,cost,open);if(a<0||b<0)return null;if(a===b)return [[x1,z1]];
  stamp++;const heap=[[0,a]],bx=b%N,bz=b/N|0;G[a]=0;FROM[a]=-1;MARK[a]=stamp;const closed=new Uint8Array(N*N);let found=false;
  const push=e=>{let i=heap.push(e)-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=e[0])break;heap[i]=heap[p];i=p;}heap[i]=e;};
  const pop=()=>{const top=heap[0],e=heap.pop();if(heap.length){let i=0;for(;;){let k=i*2+1;if(k>=heap.length)break;if(k+1<heap.length&&heap[k+1][0]<heap[k][0])k++;if(heap[k][0]>=e[0])break;heap[i]=heap[k];i=k;}heap[i]=e;}return top;};
  while(heap.length){
   const c=pop()[1];if(c===b){found=true;break;}if(closed[c])continue;closed[c]=1;const cx=c%N,cz=c/N|0;
   for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
    if(!dx&&!dz)continue;const nx=cx+dx,nz=cz+dz;if(nx<0||nz<0||nx>=N||nz>=N)continue;const n=nz*N+nx;if(!open[n]||closed[n])continue;
    const k=cost?cost(n):1;if(k===Infinity&&n!==b)continue;
    if(dx&&dz&&(!open[cz*N+nx]||!open[nz*N+cx]||cost&&(cost(cz*N+nx)===Infinity||cost(nz*N+cx)===Infinity)))continue;
    const g=G[c]+(dx&&dz?1.414:1)*(k===Infinity?1:k);if(MARK[n]===stamp&&g>=G[n])continue;
    MARK[n]=stamp;G[n]=g;FROM[n]=c;const ax=Math.abs(nx-bx),az=Math.abs(nz-bz);push([g+.5*(Math.max(ax,az)+.414*Math.min(ax,az)),n]);
   }
  }
  if(!found)return null;
  const cells=[];for(let c=b;c>=0;c=FROM[c])cells.push(c);cells.reverse();
  // Drop the points that lie on a straight run, then round the corners a little when walking (valley-sim.js).
  const out=[];for(let i=1;i<cells.length-1;i++){const d0=cells[i]-cells[i-1],d1=cells[i+1]-cells[i];if(d0!==d1)out.push(centre(cells[i]));}
  out.push([x1,z1]);return out;
 }
 function nearest(x,z,cost,ground){const open=ground||grid().open;let best=-1,bd=1e9;const c0=index(x,z);if(c0>=0&&open[c0]&&(!cost||cost(c0)<Infinity))return c0;
  for(let r=1;r<9&&best<0;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const c=index(x+i*CELL,z+j*CELL);if(c<0||!open[c]||cost&&cost(c)===Infinity)continue;const [px,pz]=centre(c),d=(px-x)**2+(pz-z)**2;if(d<bd){bd=d;best=c;}}
  return best;}
 // Where things may stand, fixed so that every village has room to grow: huts in two arcs, fields towards the river.
 const PLOTS={
  hut:[[-11,3],[-13,13],[-6,20],[8,21],[-20,7],[-20,18],[-13,24],[-3,29],[-21,-4],[-28,12],[-27,23],[-19,30],[-9,35],[4,36],[-29,1],[-35,18]],
  farm:[[14,4],[14,12.5],[23,8],[17,28],[23,-1],[25,18],[15,-5],[14,37]]
 };
 function trees(count=150){const out=[];let k=0;for(let i=0;i<6000&&out.length<count;i++){const a=hash(i,901)*6.2832,r=20+Math.sqrt(hash(i,77))*66,x=Math.cos(a)*r,z=Math.sin(a)*r;
   const h=height(x,z);if(h<.9||h>26)continue;if(Math.hypot(x-4,z-12)<36&&!(x>26&&z<0))continue;if(Math.hypot(x-TEMPLE.x,z-TEMPLE.z)<18||Math.hypot(x-QUIET.x,z-QUIET.z)<19||Math.hypot(x-QUARRY.x,z-QUARRY.z)<9)continue;
   if(Math.abs((x+26)*.93+(z-60)*.35)<5&&z>20)continue;if(noise(x*.06+3,z*.06)<.42)continue;if(out.some(t=>(t[0]-x)**2+(t[1]-z)**2<13))continue;out.push([x,z,.75+hash(i,5)*.55,hash(i,6)]);k++;}return out;}
 root.ValleyLand={WATER,REACH,CELL,N,HALF,HEARTH,SHRINE,TEMPLE,QUIET,PASS,QUARRY,LAKE,PLOTS,height,noise,fbm,hash,smooth,riverX,riverGap,lakeGap,index,centre,grid,route,nearest,trees};

})(typeof window!=='undefined'?window:globalThis);
