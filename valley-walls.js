'use strict';
// How Thy Valley defends itself (valley.html): the ring of palisade, gates where the paths leave, traps, and the bridge to
// the land across the river. Pure logic, like valley-works.js, whose catalogue it adds to and whose council decides on it.
//
//   const walls = ValleyWalls.create(W)
//   walls.ring()        the ring, laid out once from where the houses stand: {pts:[[x,z]...], gates:[i...], none:[i...]}
//   walls.site()        the stretch they would raise next (up to four pieces side by side, facing the last attack)
//   walls.upTo(x,z,r)   how close a point comes to the ring, built or planned
//   walls.cells(b)      the ground cells a piece of wall stands on
//
// A piece of wall is an ordinary building of kind 'wall' or 'gate' between two posts of the ring (b.seg, b.len, b.yaw), so
// hauling, building, tiers, damage and mending are the same as for a house. Villagers walk round walls and through gates.
(function(root){
 const L=root.ValleyLand,clamp=(n,a=0,b=1)=>n<a?a:n>b?b:n,POSTS=24;
 const KINDS={
  wall:{name:['Palisade','Timber wall','Stone wall'],foot:0,span:1.4,max:POSTS,tough:[1,2,3.6],cost:[{wood:4,work:15},{wood:5,stone:4,work:24},{stone:12,work:38}]},
  gate:{name:['Gate','Barred gate','Gatehouse'],foot:0,span:1.4,max:4,tough:[.8,1.7,3.2],cost:[{wood:6,work:22},{wood:6,stone:6,work:34},{wood:4,stone:16,work:54}]},
  trap:{name:['Pit','Spiked pit'],foot:0,span:1.5,max:6,cost:[{wood:2,work:16},{wood:6,work:22}]},
  bridge:{name:['Footbridge','Stone bridge'],foot:0,span:1,max:1,cost:[{wood:18,work:84},{wood:4,stone:26,work:130}]}};
 const BRIDGE={x:26.4,z:-18,x0:19.6,x1:33.2,half:1.5};
 const deck=x=>{const t=clamp((x-BRIDGE.x0)/(BRIDGE.x1-BRIDGE.x0)),a=L.height(BRIDGE.x0,BRIDGE.z),b=L.height(BRIDGE.x1,BRIDGE.z);return a+(b-a)*t+Math.sin(t*Math.PI)*1.05+.12;};
 const onDeck=(x,z)=>x>BRIDGE.x0&&x<BRIDGE.x1&&Math.abs(z-BRIDGE.z)<BRIDGE.half;
 const dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
 function toSegment(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));return Math.hypot(a[0]+dx*t-x,a[1]+dz*t-z);}

 function create(W){
  const {S,open,now,day}=W,H=L.HEARTH;S.ring??=null;
  const piece=i=>S.buildings.find(b=>b.seg===i&&(b.kind==='wall'||b.kind==='gate')),segment=i=>[S.ring.pts[i],S.ring.pts[(i+1)%POSTS]];
  // what the ring has to keep clear of, as circles; the temple's ground is kept free from the start
  const things=()=>[...S.buildings.filter(b=>!b.seg&&b.seg!==0&&b.kind!=='temple'&&b.kind!=='trap'&&b.kind!=='bridge').map(b=>({x:b.x,z:b.z,r:(W.foot(b)||3)+1.3})),...S.farms.map(f=>({x:f.x,z:f.z,r:5.9})),{x:L.TEMPLE.x,z:L.TEMPLE.z,r:12.2}];
  const dry=(x,z)=>{const c=L.index(x,z);return c>=0&&W.reachable(c)&&L.height(x,z)>.5;};
  const clear=(a,b,list)=>{for(let i=0;i<=6;i++)if(!dry(a[0]+(b[0]-a[0])*i/6,a[1]+(b[1]-a[1])*i/6))return false;return !list.some(o=>toSegment(o.x,o.z,a,b)<o.r);};
  function lay(){
   const list=things(),r=Array(POSTS).fill(21),at=(i,d)=>[H.x+Math.sin(i/POSTS*6.2832)*d,H.z+Math.cos(i/POSTS*6.2832)*d];
   for(const o of list.slice(0,-1)){const d=dist(o.x,o.z,H.x,H.z);if(d>31)continue;const a=Math.atan2(o.x-H.x,o.z-H.z);for(let i=0;i<POSTS;i++){let q=Math.abs(((i/POSTS*6.2832-a)%6.2832+9.4248)%6.2832-3.1416);if(q*d<o.r+3.5)r[i]=Math.max(r[i],Math.min(37,d+o.r+1.8));}}
   // a line people would really build: no sudden teeth
   for(let k=0;k<3;k++)for(let i=0;i<POSTS;i++){const m=(r[(i+1)%POSTS]+r[(i+POSTS-1)%POSTS])/2;if(r[i]<m-1.5)r[i]=m-1.5;}
   for(let i=0;i<POSTS;i++){while(r[i]>15&&!dry(...at(i,r[i])))r[i]-=.75;}
   const pts=r.map((d,i)=>at(i,d)),none=[];
   for(let pass=0;pass<3;pass++)for(let i=0;i<POSTS;i++){const j=(i+1)%POSTS;if(clear(pts[i],pts[j],list))continue;let best=null;for(const a of [0,1.5,-1.5,3,-3,4.5,-4.5,6.5,-6.5,9,-9])for(const b of [0,1.5,-1.5,3,-3,4.5,-4.5,6.5,-6.5,9,-9]){const c=Math.abs(a)+Math.abs(b);if(best&&c>=best.c||r[i]+a<14||r[j]+b<14)continue;const p=at(i,r[i]+a),q=at(j,r[j]+b);if(clear(p,q,list)&&(clear(pts[(i+POSTS-1)%POSTS],p,list)||pass<2))best={a,b,c,p,q};}
     if(best){r[i]+=best.a;r[j]+=best.b;pts[i]=best.p;pts[j]=best.q;}}
   for(let i=0;i<POSTS;i++)if(!clear(pts[i],pts[(i+1)%POSTS],list))none.push(i);
   // gates where people leave: over the pass, to the quarry, to the river fields and the bridge, up to the temple
   const gates=[];for(const [x,z] of [[L.PASS.x,L.PASS.z],[L.QUARRY.x,L.QUARRY.z],[24,2],[L.TEMPLE.x+3,L.TEMPLE.z]]){const a=Math.atan2(x-H.x,z-H.z);let g=-1,bd=9;for(let i=0;i<POSTS;i++){if(none.includes(i)||gates.some(q=>Math.abs(q-i)<2||Math.abs(q-i)>POSTS-2))continue;const q=Math.abs((((i+.5)/POSTS*6.2832-a)%6.2832+9.4248)%6.2832-3.1416);if(q<bd){bd=q;g=i;}}if(g>=0)gates.push(g);}
   return gates.length>1&&none.length<9?{pts:pts.map(p=>p.map(v=>Math.round(v*100)/100)),gates,none,day:day()}:null;}
  const ring=()=>S.ring||=lay();
  const missing=()=>{if(!S.ring)return POSTS;let n=0;for(let i=0;i<POSTS;i++)if(!S.ring.none.includes(i)&&!piece(i))n++;return n;};
  function site(){const R=ring();if(!R)return null;const last=S.attacks.slice(-3),mid=i=>{const [a,b]=segment(i);return [(a[0]+b[0])/2,(a[1]+b[1])/2];},want=i=>!R.none.includes(i)&&!piece(i);
   let best=null;for(let i=0;i<POSTS;i++){if(!want(i))continue;const run=[];for(let k=0;k<4&&want((i+k)%POSTS);k++)run.push((i+k)%POSTS);const [x,z]=mid(run[run.length>>1]);let v=run.length*.2;
     for(const q of last)v+=clamp(1-dist(x,z,q.x,q.z)/34);if(!last.length)v+=clamp(1-dist(x,z,L.QUIET.x,L.QUIET.z)/90)*1.4;// join what stands already
     if(piece((i+POSTS-1)%POSTS)||piece((i+run.length)%POSTS))v+=.3;const w=S.wish;if(w&&w.until>now())v+=clamp(1-dist(x,z,w.x,w.z)/20)*1.5;if(!best||v>best.v)best={v,run,x,z};}
   return best;}
  function raise(o,card){const run=S.nextId++;let first=null;for(const i of o.run){const [a,b]=segment(i),gate=S.ring.gates.includes(i),len=dist(a[0],a[1],b[0],b[1]),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2,yaw=Math.atan2(x-H.x,z-H.z),along=Math.atan2(b[0]-a[0],b[1]-a[1]);let face=along-Math.PI/2;if(Math.cos(face-yaw)<0)face+=Math.PI;
    const q=W.place(gate?'gate':'wall',Math.round(x*100)/100,Math.round(z*100)/100,{seg:i,len:Math.round(len*100)/100,yaw:face,run,card,ends:[...a,...b]});first??=q;}return first;}
  // cells under a piece, from post to post without a gap
  function cells(b){const [x0,z0,x1,z1]=b.ends,out=new Set(),n=Math.ceil(b.len/.4);for(let i=0;i<=n;i++){const c=L.index(x0+(x1-x0)*i/n,z0+(z1-z0)*i/n);if(c>=0)out.add(c);}return out;}
  const upTo=(x,z)=>{if(!S.ring)return 99;let d=99;for(let i=0;i<POSTS;i++){if(S.ring.none.includes(i))continue;const [a,b]=segment(i);d=Math.min(d,toSegment(x,z,a,b));}return d;};
  const inside=(x,z)=>{if(!S.ring)return true;let c=false;const P=S.ring.pts;for(let i=0,j=POSTS-1;i<POSTS;j=i++)if((P[i][1]>z)!==(P[j][1]>z)&&x<(P[j][0]-P[i][0])*(z-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c;};
  // where somebody stands to work on it: the village side of a wall, the near bank of the bridge
  function stand(b,rnd){if(b.kind==='bridge')return [BRIDGE.x0-1.2-rnd(),BRIDGE.z+(rnd()-.5)*3];if(!b.ends)return null;const t=.15+rnd()*.7,x=b.ends[0]+(b.ends[2]-b.ends[0])*t,z=b.ends[1]+(b.ends[3]-b.ends[1])*t;for(const d of [1.9,2.8,3.7,-1.9,-2.8]){const p=[x-Math.sin(b.yaw)*d,z-Math.cos(b.yaw)*d],c=L.index(...p);if(c>=0&&open[c]&&!W.blocked[c])return p;}return null;}
  return {ring,missing,site,raise,cells,upTo,inside,stand,piece,segment,POSTS};
 }
 root.ValleyWalls={KINDS,BRIDGE,POSTS,create,deck,onDeck,toSegment};
})(typeof window!=='undefined'?window:globalThis);
