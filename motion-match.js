'use strict';
// Motion matching for locomotion (used by character-motion.js).
//
// A database of every frame of the locomotion clips (walk and run in eight directions, sprint in five, idle, turns on
// the spot; assets/anim, baked by tools/animation/bake-packs.cjs), each described by a feature vector:
//   pose        both feet relative to the hips and their velocities (forward kinematics of the clip's own rotations
//               over its source skeleton's rest directions, in hip heights), the hip velocity;
//   trajectory  where the body will be 0.2, 0.4 and 0.6 s from now and which way it will face, in its own frame.
// Each group is divided by a reference size, then weighted. A query is the pose of the frame playing now
// plus the trajectory predicted from the body's velocity, acceleration and turn rate; the nearest frame wins (brute
// force: about 600 frames of 26 numbers, a few microseconds). Staying on the clip that is playing costs a quarter less (at most
// 0.6 less, so a clip that has stopped fitting at all is left at once), so the choice does not flicker, and the last 0.2 s of a one-shot (a turn) is never a candidate, so it cannot get stuck at
// its end.
//
// Units: x = the character's left, z = forward (the rig's axes), distances in hip heights, speeds in hip heights per
// second. Clip speeds come from the clips' measured `vel`, scaled by SPEED so the run matches the game's 3.4 m/s jog.
// Deterministic and DOM-free: the same database and query give the same answer anywhere.
(function(root){
 const IDS=['kIdle','kTurnL','kTurnR'];for(const g of ['Walk','Run'])for(const d of ['F','FL','FR','L','R','B','BL','BR'])IDS.push('k'+g+d);for(const d of ['F','FL','FR','L','R'])IDS.push('kSprint'+d);
 const FUT=[.2,.4,.6],DIM=26,SPEED=.72/.95; // clip `vel` × .72 = metres per second; ÷ .95 m of hip height
 const W={feet:.2,footVel:.2,hipVel:1.2,traj:1.6,dir:1.5};
 const REF={feet:.25,footVel:2.5,hipVel:1.5,traj:.8,dir:.6};
 const GROUPS=[['feet',0,6],['footVel',6,12],['hipVel',12,14],['traj',14,20],['dir',20,26]];
 let db=null;
 // World rotation q of a bone (relative to the source's rest) applied to its rest direction.
 const rot=(q,v)=>{const [x,y,z,w]=q,[vx,vy,vz]=v,ix=w*vx+y*vz-z*vy,iy=w*vy+z*vx-x*vz,iz=w*vz+x*vy-y*vx,iw=-x*vx-y*vy-z*vz;
  return [ix*w+iw*-x+iy*-z-iz*-y,iy*w+iw*-y+iz*-x-ix*-z,iz*w+iw*-z+ix*-y-iy*-x];};
 function build(A){
  if(db)return db;if(!A?.ready?.()||!A.bones())return null;
  const B=A.bones(),bi=n=>B.indexOf(n),need=['root','upperleg01.L','lowerleg01.L','upperleg01.R','lowerleg01.R'].map(bi);if(need.some(i=>i<0))return null;
  const ids=IDS.filter(id=>A.has(id));if(!ids.some(id=>id.startsWith('kWalk')))return null;
  const frames=[],feat=[];
  for(const id of ids){
   const c=A.clip(id),src=A.source(c.src);if(!c||!src)continue;const dirs=src.dirs,nB=B.length,loop=!!c.loop;
   const q=(f,i)=>{const a=(f*nB+i)*4;return [c.q[a]/32767,c.q[a+1]/32767,c.q[a+2]/32767,c.q[a+3]/32767];};
   const feet=f=>{const out=[];for(const s of ['L','R']){const r=q(f,need[0]),ul=bi('upperleg01.'+s),ll=bi('lowerleg01.'+s);
     const h=rot(r,[s==='L'?.11:-.11,-.06,0]),t=rot(q(f,ul),dirs['upperleg01.'+s]||[0,-1,0]),k=rot(q(f,ll),dirs['lowerleg01.'+s]||[0,-1,0]);
     out.push(h[0]+(t[0]+k[0])*.47,h[1]+(t[1]+k[1])*.47,h[2]+(t[2]+k[2])*.47);}return out;};
   const v=c.vel?[c.vel[0]*SPEED,c.vel[1]*SPEED]:[0,0],turnRate=c.turn?c.turn/c.duration:0;
   const last=loop?c.n-1:Math.max(1,c.n-1-Math.round(.2*c.fps)),step=id==='kIdle'?3:1;
   for(let f=0;f<last;f+=step){
    const a=feet(f),b=feet(loop?(f+1)%(c.n-1):Math.min(c.n-1,f+1)),x=new Float32Array(DIM);
    for(let i=0;i<6;i++)x[i]=a[i];x[6]=(b[0]-a[0])*c.fps;x[7]=(b[1]-a[1])*c.fps;x[8]=(b[2]-a[2])*c.fps;x[9]=(b[3]-a[3])*c.fps;x[10]=(b[4]-a[4])*c.fps;x[11]=(b[5]-a[5])*c.fps;
    x[12]=v[0];x[13]=v[1];
    FUT.forEach((s,j)=>{x[14+j*2]=v[0]*s;x[15+j*2]=v[1]*s;const yaw=turnRate*s;x[20+j*2]=Math.sin(yaw);x[21+j*2]=Math.cos(yaw);});
    frames.push({id,t:f/c.fps,loop,phase0:c.phase0||0,duration:c.duration,speed:Math.hypot(v[0],v[1]),turn:c.turn||0});feat.push(x);}
  }
  // Each group divided by a fixed reference size (not its spread over the database: almost every frame faces straight
  // ahead, so the facing's spread is tiny and would drown everything else), then weighted.
  const scale=new Float32Array(DIM);for(const [name,a,b] of GROUPS)for(let i=a;i<b;i++)scale[i]=W[name]/REF[name];
  const data=new Float32Array(feat.length*DIM);feat.forEach((x,k)=>{for(let i=0;i<DIM;i++)data[k*DIM+i]=x[i]*scale[i];});
  const first=new Map();frames.forEach((f,k)=>{if(!first.has(f.id))first.set(f.id,k);});
  db={frames,data,scale,first,count:frames.length};return db;
 }
 // The database frame nearest to clip `id` at time t (its pose stands in for the pose playing now).
 function frameOf(d,id,t){const k0=d.first.get(id);if(k0==null)return -1;let best=k0,bd=1e9;for(let k=k0;k<d.count&&d.frames[k].id===id;k++){const f=d.frames[k];let dt=Math.abs(f.t-t);if(f.loop)dt=Math.min(dt,f.duration-dt);if(dt<bd){bd=dt;best=k;}}return best;}
 // query: {vx, vz (hip heights/s, character frame), ax, az (acceleration), dx, dz (the last way it travelled),
 // yawRate (rad/s, + = left)}; current: {id, t}
 const Q=new Float32Array(DIM);
 function search(d,query,current,{bonus=.15,keep=.75}={}){
  const cur=current?frameOf(d,current.id,current.t):-1,S=d.scale;
  if(cur>=0)for(let i=0;i<12;i++)Q[i]=d.data[cur*DIM+i];else for(let i=0;i<12;i++)Q[i]=0;
  Q[12]=query.vx*S[12];Q[13]=query.vz*S[13];
  // Predicted path: the velocity eases (a critically damped spring, half-life about 0.12 s) towards where the acceleration
  // is taking it, and turns with the body. Braking never predicts going backwards: a target past standstill is
  // standstill, judged against the way the body last travelled (query.dx, dz), since by the time it stops its velocity
  // is already nothing.
  let tx=query.vx+(query.ax||0)*.15,tz=query.vz+(query.az||0)*.15;const dx=query.dx??query.vx,dz=query.dz??query.vz;
  if(tx*dx+tz*dz<0||(query.ax||0)*dx+(query.az||0)*dz<0&&Math.hypot(tx,tz)>Math.hypot(query.vx,query.vz)){tx=0;tz=0;}
  const top=Math.hypot(query.vx,query.vz)*1.25+.8,tl=Math.hypot(tx,tz);if(tl>top){tx*=top/tl;tz*=top/tl;}
  let px=0,pz=0,vx=query.vx,vz=query.vz,yaw=0,t=0;const yr=Math.max(-4,Math.min(4,query.yawRate||0)),h=.05,ease=1-Math.exp(-h*5.8);
  for(let j=0;j<FUT.length;j++){while(t<FUT[j]-1e-6){vx+=(tx-vx)*ease;vz+=(tz-vz)*ease;{const c=Math.cos(yr*h),s=Math.sin(yr*h),nx=tx*c+tz*s,nz=-tx*s+tz*c;tx=nx;tz=nz;}const c=Math.cos(yr*h),s=Math.sin(yr*h),nx=vx*c+vz*s,nz=-vx*s+vz*c;vx=nx;vz=nz;yaw+=yr*h;px+=vx*h;pz+=vz*h;t+=h;}
   Q[14+j*2]=px*S[14+j*2];Q[15+j*2]=pz*S[15+j*2];Q[20+j*2]=Math.sin(yaw)*S[20+j*2];Q[21+j*2]=Math.cos(yaw)*S[21+j*2];}
  let best=-1,bc=Infinity;const data=d.data;
  const curId=cur>=0?d.frames[cur].id:null;
  for(let k=0;k<d.count;k++){const same=d.frames[k].id===curId,o=k*DIM;let c=0;
   // Early out once a frame cannot win (not for the playing clip: its bonus comes off the finished sum).
   for(let i=0;i<DIM;i++){const e=data[o+i]-Q[i];c+=e*e;if(!same&&c>=bc)break;}
   if(same)c-=Math.min(.6,bonus+c*(1-keep));if(c<bc){bc=c;best=k;}}
  return best<0?null:{...d.frames[best],index:best,cost:bc,stay:cur>=0&&d.frames[best].id===d.frames[cur].id};
 }
 root.GardenMotionMatch={build,search,frameOf,ids:IDS,reset(){db=null;},get db(){return db;}};
})(typeof window==='object'?window:globalThis);
