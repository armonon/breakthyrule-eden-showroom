'use strict';
(function(root){
 function createSoloExpedition({layout,pathfinding=root.NightPathfinding,clock=()=>performance.now()/1000,random=Math.random}){
  if(!pathfinding)throw Error('The night navigation assets did not load. Reload and try again.');
  const [minX,maxX,minZ,maxZ]=layout.bounds,walls=[];
  for(const s of layout.landmarks){
   if(s.id==='gardens')continue;
   for(const side of [-1,1]){
    walls.push([s.x+side*s.w/2,s.z,.5,s.d]);
    for(const end of [-1,1])walls.push([s.x+side*(s.w/4+.9),s.z+end*s.d/2,s.w/2-1.8,.5]);
   }
  }
  const blocked=(x,z,margin=.3)=>walls.some(([a,b,w,d])=>Math.abs(x-a)<w/2+margin&&Math.abs(z-b)<d/2+margin);
  function clear(a,b,margin=.3){
   // Exact segment/AABB clipping avoids skipping a thin wall corner on a long sightline.
   for(const [x,z,w,d] of walls){
    const lo=[x-w/2-margin,z-d/2-margin],hi=[x+w/2+margin,z+d/2+margin];
    let enter=0,exit=1,hit=true;
    for(let axis=0;axis<2;axis++){
     const delta=b[axis]-a[axis];
     if(Math.abs(delta)<1e-9){if(a[axis]<=lo[axis]||a[axis]>=hi[axis]){hit=false;break;}}
     else{const first=(lo[axis]-a[axis])/delta,last=(hi[axis]-a[axis])/delta;enter=Math.max(enter,Math.min(first,last));exit=Math.min(exit,Math.max(first,last));if(exit<=enter){hit=false;break;}}
    }
    if(hit&&exit>enter)return false;
   }
   return true;
  }
  const grid=new pathfinding.Grid(maxX-minX+1,maxZ-minZ+1),walkable=[];
  for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++){
   const open=!blocked(x,z,.48);grid.setWalkableAt(x-minX,z-minZ,open);if(open)walkable.push([x,z]);
  }
  const finder=new pathfinding.AStarFinder();
  function nearest(point){
   const x=Math.round(point[0]),z=Math.round(point[1]);
   if(x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ&&grid.isWalkableAt(x-minX,z-minZ))return [x,z];
   let best=walkable[0],distance=Infinity;
   for(const p of walkable){const d=(p[0]-point[0])**2+(p[1]-point[1])**2;if(d<distance){distance=d;best=p;}}
   return best;
  }
  function pathBetween(a,b){
   const start=nearest(a),end=nearest(b);
   return finder.findPath(start[0]-minX,start[1]-minZ,end[0]-minX,end[1]-minZ,grid.clone()).map(([x,z])=>[x+minX,z+minZ]);
  }
  const temple=layout.landmarks.find(s=>s.id==='temple');
  const bell={x:temple?.x??-12,z:temple?temple.z+temple.d/2+2.5:-32.5};
  const flareRules={capacity:3,range:14,duration:4,cooldown:6};
  let room=null,started=0,lastTick=0,path=[],repath=0,contact=0,budget=.5,budgetAt=0;
  function snapshot(){
   if(!room)return null;
   return structuredClone({...room,serverTime:clock(),elapsed:room.huntStarted?Math.max(0,Math.floor(clock()-started)):0});
  }
  function tick(){
   if(!room)return null;
   const now=clock(),dt=Math.min(.2,Math.max(0,now-lastTick));lastTick=now;
   if(room.phase!=='playing')return snapshot();
   const p=room.players[0],w=room.watcher,count=room.collected.length;
   if(!room.huntStarted){w.state='waiting';return snapshot();}
   if(now<w.repelledUntil){
    w.state='repelled';contact=0;p.dread=Math.max(0,p.dread-dt*.3);
    const dx=w.x-p.x,dz=w.z-p.z,distance=Math.hypot(dx,dz);
    if(distance>.01){
     const x=w.x+dx/distance*dt*2,z=w.z+dz/distance*dt*2;
     if(x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ&&clear([w.x,w.z],[x,z],.48)){w.x=x;w.z=z;}
    }
    path=[];repath=now;return snapshot();
   }
   if(now-started<14){w.state='waiting';return snapshot();}
   const dx=w.x-p.x,dz=w.z-p.z,distance=Math.hypot(dx,dz);
   const sees=distance<30&&distance>.01&&(Math.sin(p.yaw)*dx+Math.cos(p.yaw)*dz)/distance>.87&&clear([p.x,p.z],[w.x,w.z]);
   p.dread=sees?Math.min(1,p.dread+dt*.2):Math.max(0,p.dread-dt*.14);
   const watched=sees&&p.dread<.8;
   w.state=watched?'observed':count>=5?'hunting':'stalking';
   if(clear([w.x,w.z],[p.x,p.z],.48))path=[[p.x,p.z]];
   else if(now>=repath){
    repath=now+.7;path=pathBetween([w.x,w.z],[p.x,p.z]);
    // Keep the grid anchor at doorway corners; skip it only with a clear next segment.
    if(path.length>1&&clear([w.x,w.z],path[1],.48))path.shift();
   }
   let remaining=(.7+count*.25)*(watched?.22:1)*dt;
   while(path.length&&remaining>0){
    const next=path[0],d=Math.hypot(next[0]-w.x,next[1]-w.z);
    if(d<.01){path.shift();continue;}
    const travel=Math.min(d,remaining),x=w.x+(next[0]-w.x)/d*travel,z=w.z+(next[1]-w.z)/d*travel;
    if(!clear([w.x,w.z],[x,z],.48)){path=[];repath=now;break;}
    w.yaw=Math.atan2(next[0]-w.x,next[1]-w.z);w.x=x;w.z=z;remaining-=travel;
    if(travel===d)path.shift();
   }
   contact=Math.hypot(w.x-p.x,w.z-p.z)<1.25&&clear([w.x,w.z],[p.x,p.z])?contact+dt:0;
   if(contact>=.65){p.status='caught';room.phase='lost';room.message='You were taken by the Attendant.';}
   return snapshot();
  }
  function command(data){
   if(data.action==='solo'){
    const now=clock(),pages=layout.pages.map(p=>{const s=p.sockets[Math.floor(random()*p.sockets.length)];return {id:p.id,title:p.title,site:p.site,x:s[0],z:s[1]};});
    started=lastTick=budgetAt=now;path=[];repath=0;contact=0;budget=.5;
    room={code:'SOLO',solo:true,phase:'playing',selfId:'wanderer',host:'wanderer',pages,collected:[],chat:[],huntStarted:false,huntStartedAt:null,bell,flareRules,message:'Explore safely. Ring the bell outside the Moon Temple to begin the hunt.',players:[{id:'wanderer',name:'Wanderer',character:null,x:layout.spawn[0],z:layout.spawn[1],yaw:Math.PI,status:'alive',dread:0,seq:-1,flares:flareRules.capacity,flareReadyAt:0,flareFiredAt:null}],watcher:{x:11.7,z:-82,yaw:0,state:'waiting',repelledUntil:0}};
    return {token:'browser-solo',...snapshot()};
   }
   if(!room)throw Error('Enter the night district first.');
   if(data.action==='leave'){room=null;return {ok:true};}
   tick();
   const p=room.players[0],now=clock();
   if(data.action==='pose'){
    if(p.status==='alive'&&room.phase==='playing'){
     const pose=data.pose;
     if(!pose||!['x','z','yaw'].every(k=>typeof pose[k]==='number'&&Number.isFinite(pose[k]))||!Number.isInteger(data.seq))throw Error('Invalid position.');
     if(data.seq>p.seq){
      p.seq=data.seq;budget=Math.min(1.8,budget+Math.max(0,now-budgetAt)*6.3);budgetAt=now;
      const d=Math.hypot(pose.x-p.x,pose.z-p.z);
      if(d<=budget&&pose.x>=minX&&pose.x<=maxX&&pose.z>=minZ&&pose.z<=maxZ&&clear([p.x,p.z],[pose.x,pose.z])){p.x=pose.x;p.z=pose.z;budget-=d;}
      p.yaw=((pose.yaw%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
      if(room.collected.length===8&&Math.abs(p.x-layout.exit[0])<1.35&&p.z<layout.exit[1]+1.1){p.status='escaped';room.phase='won';room.message='The ceremony has begun.';}
     }
    }
   }else if(data.action==='ring-bell'){
    if(room.phase!=='playing'||p.status!=='alive')throw Error('This expedition has ended.');
    if(room.huntStarted)throw Error('The bell has already sounded.');
    if(Math.hypot(p.x-bell.x,p.z-bell.z)>2.5||!clear([p.x,p.z],[bell.x,bell.z]))throw Error('Move closer to the Moon Temple bell.');
    room.huntStarted=true;room.huntStartedAt=started=now;contact=0;
    room.message='The bell has sounded. Find eight pages, then reach the pyramid. G fires a flare.';
   }else if(data.action==='flare'){
    if(room.phase!=='playing'||p.status!=='alive'||!room.huntStarted)throw Error('Flares are reserved for the hunt.');
    if(p.flares<=0)throw Error('No flares remaining.');
    if(now<p.flareReadyAt)throw Error('The flare launcher is cooling down.');
    p.flares--;p.flareReadyAt=now+flareRules.cooldown;p.flareFiredAt=now;
    const w=room.watcher,dx=w.x-p.x,dz=w.z-p.z,distance=Math.hypot(dx,dz);
    const aimed=distance<.01||(Math.sin(p.yaw)*dx+Math.cos(p.yaw)*dz)/distance>=.65;
    if(distance<=flareRules.range&&aimed&&clear([p.x,p.z],[w.x,w.z])){
     w.repelledUntil=now+flareRules.duration;w.state='repelled';contact=0;path=[];
     room.message='The Attendant recoils from the light. Run. '+p.flares+' flares left.';
    }else room.message='Flare spent. Face the Attendant within 14 metres with a clear view. '+p.flares+' left.';
   }else if(data.action==='collect'){
    if(!room.huntStarted)throw Error('Ring the Moon Temple bell before collecting pages.');
    const page=room.pages.find(q=>q.id===data.page);
    if(room.phase!=='playing'||p.status!=='alive'||!page||Math.hypot(p.x-page.x,p.z-page.z)>2.5||!clear([p.x,p.z],[page.x,page.z]))throw Error('Move closer to the page.');
    if(!room.collected.includes(page.id)){room.collected.push(page.id);room.message=room.collected.length===8?'Eight pages. The pyramid is open.':'You found '+page.title+'.';}
   }else throw Error('Shared parties need the multiplayer server.');
   return snapshot();
  }
  return {command,tick,snapshot,pathBetween};
 }
 root.createSoloExpedition=createSoloExpedition;
 if(typeof module==='object'&&module.exports)module.exports=createSoloExpedition;
})(typeof window==='object'?window:globalThis);
