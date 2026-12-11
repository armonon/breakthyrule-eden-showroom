// Finds rooftop routes for parkour-grips.js (walkways and zip lines) by measuring the roofs of Nu Apple.
// Paste into the console in Nu Apple (window.S = breakThyRuleShowroom) as the body of an async function; it returns
// candidate walks (P) and zips (Z) as [x,y,z, x,y,z] to copy into parkour-grips.js after checking them in play.
const P=S.parkour(),X0=-75,X1=95,Z0=-108,Z1=-24,W=X1-X0+1,H=Z1-Z0+1;
const fl=new Float32Array(W*H);for(let i=0;i<W;i++)for(let j=0;j<H;j++)fl[i+j*W]=P.floorAt(X0+i+.5,Z0+j+.5,80);
const at=(i,j)=>i<0||j<0||i>=W||j>=H?0:fl[i+j*W];
// components of roof cells (>= 4.5 m), joined across small steps
const comp=new Int32Array(W*H).fill(-1);let nc=0;const size=[];
for(let s=0;s<W*H;s++){if(comp[s]>=0||fl[s]<4.5)continue;const q=[s];comp[s]=nc;let n=0;while(q.length){const c=q.pop();n++;const i=c%W,j=(c-i)/W;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=W||b>=H)continue;const k=a+b*W;if(comp[k]<0&&fl[k]>=4.5&&Math.abs(fl[k]-fl[c])<1.3){comp[k]=nc;q.push(k);}}}size.push(n);nc++;}
// flat standable cell: neighbours within 0.25
const flat=(i,j)=>{const h=at(i,j);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(Math.abs(at(i+a,j+b)-h)>.6)return false;return true;};
const edges=[];for(let i=0;i<W;i++)for(let j=0;j<H;j++){const k=i+j*W;if(comp[k]<0||size[comp[k]]<6||!flat(i,j))continue;const h=fl[k];
 for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){if(at(i+a*2,j+b*2)<h-3&&at(i+a,j+b)>h-.3){edges.push({i,j,x:X0+i+.5,z:Z0+j+.5,h,c:comp[k],nx:a,nz:b});break;}}}
const clearLine=(ax,ay,az,bx,by,bz,skip=1)=>{const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/.4);for(let s=0;s<=n;s++){const t=s/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t,y=ay+(by-ay)*t;const d=Math.min(t*L,(1-t)*L);if(d<skip)continue;if(P.solid(x,z,y-1.85,y+.1,.35))return false;}return true;};
const planks=[],zips=[];
for(const a of edges)for(const b of edges){if(a.c>=b.c)continue;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
 // plank: facing each other, straight across, roughly level
 if(d>=3&&d<=30&&Math.abs(a.h-b.h)<Math.max(1.5,d*.12)&&(a.nx*dx+a.nz*dz)/d>.75&&(b.nx*-dx+b.nz*-dz)/d>.75){
  let gap=true;for(let t=.25;t<=.75;t+=.1)if(P.floorAt(a.x+dx*t,a.z+dz*t,80)>Math.min(a.h,b.h)-3)gap=false;
  if(gap&&clearLine(a.x,a.h+1.75,a.z,b.x,b.h+1.75,b.z,.6))planks.push({a:[a.x,a.h,a.z],b:[b.x,b.h,b.z],d,ca:a.c,cb:b.c});}
 // zip: from the higher roof down to the lower, a fall of 1 in 8 to 1 in 2.5
 const hi=a.h>b.h?a:b,lo=a.h>b.h?b:a,drop=hi.h-lo.h;
 if(d>=12&&d<=48&&drop>=3&&drop/d>=.12&&drop/d<=.42&&(hi.nx*(lo.x-hi.x)+hi.nz*(lo.z-hi.z))/d>.7){
  const A=[hi.x,hi.h+2.3,hi.z],B=[lo.x,lo.h+1.9,lo.z];
  let open=true;for(let t=.15;t<=.85;t+=.1)if(P.floorAt(A[0]+(B[0]-A[0])*t,A[2]+(B[2]-A[2])*t,80)>A[1]+(B[1]-A[1])*t-4)open=false;
  if(open&&clearLine(A[0],A[1]-.45,A[2],B[0],B[1]-.45,B[2],1.2))zips.push({a:A,b:B,d,drop,ca:hi.c,cb:lo.c});}
}
// keep one link per pair of roofs, the shortest plank and the longest zip; then spread them out
const pick=(list,score,max,minSep)=>{const best=new Map();for(const l of list){const k=Math.min(l.ca,l.cb)+':'+Math.max(l.ca,l.cb);if(!best.has(k)||score(l)>score(best.get(k)))best.set(k,l);}
 const out=[];for(const l of [...best.values()].sort((p,q)=>score(q)-score(p))){const m=[(l.a[0]+l.b[0])/2,(l.a[2]+l.b[2])/2];if(out.some(o=>Math.hypot((o.a[0]+o.b[0])/2-m[0],(o.a[2]+o.b[2])/2-m[1])<minSep))continue;out.push(l);if(out.length>=max)break;}return out;};
const P2=pick(planks,l=>-l.d,18,8),Z2=pick(zips,l=>l.d,14,9);
const r=v=>+v.toFixed(2);
const pairs=new Set(zips.map(l=>l.ca+':'+l.cb)),pp=new Set(planks.map(l=>l.ca+':'+l.cb));return {pairs:pairs.size,pp:pp.size,big:size.filter(n=>n>=6).length,roofs:nc,edges:edges.length,planks:planks.length,zips:zips.length,P:P2.map(l=>[...l.a,...l.b].map(r)),Z:Z2.map(l=>[...l.a,...l.b].map(r))};
