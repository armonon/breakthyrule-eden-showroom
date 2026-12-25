'use strict';
// Fort debris: what the player sees when cells come away. The rules decide what falls; this stages it.
//
//   chips and blast cells   fly off as single fragments
//   falling groups          hang in place until their delay is up, drop as one rigid body, and break into their
//                           cells when they hit something
//   fragments that rest     become fixed rubble: one instanced mesh per material, plus low boxes the player can
//                           stand on and later debris lands on
//
// Physics is the game's vendored Jolt (through ragdoll-jolt.js, loaded on demand). There is a budget of moving
// bodies (40 on phones, 300 on desktop); cells beyond it turn to dust. Everything random comes from the event's
// seed, so every player sees the same fall.
(function(root){
root.createFortDebris=function({T,scene,render,world,phone=false,shadows=false,groundAt=()=>0,flatGround=true,hostSolids=null,sound=()=>{},maxMoving=phone?40:300,maxRubble=phone?240:1000}){
 const F=root.FortRules,fx=render.fx;
 let J=null,Jolt=null,bodies=null,jv,jw,jr,jq,failed=null,initMs=0;
 const statics=new Map(),pending=[],groups=[],fragments=[],later=[];
 const chunks={},shapes={},flying={},rubble={},dummy=new T.Object3D();
 for(const mat of F.MATERIAL_NAMES){
  const chunk=(chunks[mat]=render.chunkGeometry(mat)).geometry;
  const a=new T.InstancedMesh(chunk,render.materials[mat],maxMoving);a.count=0;a.visible=false;a.frustumCulled=false;a.castShadow=shadows;scene.add(a);flying[mat]=a;
  const b=new T.InstancedMesh(chunk,render.materials[mat],maxRubble);b.count=0;b.visible=false;b.castShadow=b.receiveShadow=shadows;scene.add(b);rubble[mat]={mesh:b,items:[],next:0,box:new T.Box3()};
  // Lying rubble is culled like anything else: its bounds are a box that grows with each piece that comes to rest
  // (never recomputed over the pile), so a heap behind the camera or outside the sun's view costs no draw.
  b.boundingSphere=new T.Sphere(new T.Vector3(0,-1e4,0),0);
 }
 let moveRev=0;          // goes up whenever anything this file draws has moved: a host that redraws shadows on demand reads it
 let rubbleCount=0,colliderRev=0,collidersDirty=false,publishedAt=0,surfaces=[],dusted=0,spawned=0,shattered=0;
 const rand=(seed,a,b,c)=>(F.hash(seed,a,b,c)&0xffff)/0xffff;

 const ready=import('/ragdoll-jolt.js').then(m=>m.createJoltWorld()).then(w=>{
  J=w;Jolt=w.Jolt;bodies=w.bodies;initMs=w.initMs;jv=new Jolt.Vec3();jw=new Jolt.Vec3();jr=new Jolt.RVec3();jq=new Jolt.Quat();
  for(const mat of F.MATERIAL_NAMES){const h=chunks[mat].half;jv.Set(h[0],h[1],h[2]);shapes[mat]=new Jolt.BoxShape(jv,.02);shapes[mat].AddRef();}
  // The ground under the test room. Inside a generated world this becomes that world's own ground bodies.
  if(flatGround)J.box([0,groundAt(0,0)-10,0],[600,10,600]);
  syncStatics([...world.pieces.keys()]);for(const k of pendingGround.splice(0))groundNear(...k);return true;
 }).catch(error=>{failed=error;console.warn('Fort debris physics unavailable; rubble will be dust only.',error);return false;});

 /* ---------------------------------------------------------------- statics */
 // Standing pieces as fixed boxes, so debris lands on floors and piles against walls.
 function syncStatics(ids){
  if(!J)return;
  for(const id of ids){const old=statics.get(id);if(old){for(const h of old)h.remove();statics.delete(id);}
   const p=world.pieces.get(id);if(!p)continue;const list=[];
   for(const b of F.colliders(world,p).boxes)list.push(J.box([(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2],[(b[3]-b[0])/2,(b[4]-b[1])/2,(b[5]-b[2])/2]));
   if(list.length)statics.set(id,list);}
 }

 /* ----------------------------------------------------------------- ground */
 // Uneven ground (a generated world): debris lands on 2 m tiles laid along it, made only where something may fall.
 // Each tile's top is the highest of its corners and middle, so nothing sinks into a slope; at most 3,000 are kept.
 const TILE=2,tiles=new Map(),solids=new Map(),pendingGround=[];
 function groundNear(x,z,radius){
  if(flatGround)return;if(!J){pendingGround.push([x,z,radius]);return;}const r=Math.ceil(radius/TILE),ix=Math.floor(x/TILE),iz=Math.floor(z/TILE);
  for(let a=ix-r;a<=ix+r;a++)for(let b=iz-r;b<=iz+r;b++){const k=a+','+b;if(tiles.has(k)){const t=tiles.get(k);tiles.delete(k);tiles.set(k,t);continue;}
   const x0=a*TILE,z0=b*TILE,top=Math.max(groundAt(x0,z0),groundAt(x0+TILE,z0),groundAt(x0,z0+TILE),groundAt(x0+TILE,z0+TILE),groundAt(x0+TILE/2,z0+TILE/2));
   tiles.set(k,J.box([x0+TILE/2,top-2,z0+TILE/2],[TILE/2,2,TILE/2]));
   if(tiles.size>3000){const [old,h]=tiles.entries().next().value;h.remove();tiles.delete(old);}}
  // The host's own solid boxes nearby (generated buildings), so debris piles against them instead of passing through.
  if(hostSolids)for(const b of hostSolids(x,z,radius)){if(solids.has(b.id))continue;solids.set(b.id,J.box([(b.box[0]+b.box[3])/2,(b.box[1]+b.box[4])/2,(b.box[2]+b.box[5])/2],[(b.box[3]-b.box[0])/2,(b.box[4]-b.box[1])/2,(b.box[5]-b.box[2])/2]));
   if(solids.size>400){const [old,h]=solids.entries().next().value;h.remove();solids.delete(old);}}
 }
 // A host box that has gone (a building knocked down) leaves the physics too.
 function dropSolid(id){const h=solids.get(id);if(h){h.remove();solids.delete(id);}}
 /* ----------------------------------------------------------------- bodies */
 function addBody(shape,x,y,z,q,vx,vy,vz,wx,wy,wz){
  jr.Set(x,y,z);jq.Set(q[0],q[1],q[2],q[3]);
  const make=new Jolt.BodyCreationSettings(shape,jr,jq,Jolt.EMotionType_Dynamic,1);make.mFriction=.8;make.mRestitution=.08;make.mAngularDamping=.25;make.mLinearDamping=.03;
  let body;try{body=bodies.CreateBody(make);}finally{Jolt.destroy(make);}
  if(!body||!Jolt.getPointer(body))return null;
  const id=new Jolt.BodyID(body.GetID().GetIndexAndSequenceNumber());bodies.AddBody(id,Jolt.EActivation_Activate);
  jv.Set(vx,vy,vz);jw.Set(wx,wy,wz);bodies.SetLinearAndAngularVelocity(id,jv,jw);return id;
 }
 function dropBody(id){bodies.RemoveBody(id);bodies.DestroyBody(id);Jolt.destroy(id);}
 const movingCount=()=>fragments.length+groups.length;
 // Make room by settling the oldest fragment that has nearly stopped.
 function makeRoom(){
  for(let i=0;i<fragments.length;i++){const f=fragments[i];if(f.age>1.2&&f.speed<1.2){settle(f);fragments.splice(i,1);return true;}}
  return false;
 }
 function fragment(mat,x,y,z,vx,vy,vz,seed,k){
  if(!J||(movingCount()>=maxMoving&&!makeRoom())){dusted++;if((dusted&1)===0||!phone)fx.puff(x,y,z,.7,mat);return;}
  const q=[rand(seed,k,1,5)-.5,rand(seed,k,2,5)-.5,rand(seed,k,3,5)-.5,rand(seed,k,4,5)+.2],l=Math.hypot(q[0],q[1],q[2],q[3]);for(let i=0;i<4;i++)q[i]/=l;
  const id=addBody(shapes[mat],x,y,z,q,vx,vy,vz,(rand(seed,k,6,5)-.5)*9,(rand(seed,k,7,5)-.5)*9,(rand(seed,k,8,5)-.5)*9);
  if(!id){dusted++;fx.puff(x,y,z,.7,mat);return;}
  fragments.push({id,mat,age:0,still:0,speed:9,sx:.85+rand(seed,k,9,5)*.3,sy:.85+rand(seed,k,10,5)*.3,sz:.85+rand(seed,k,11,5)*.3});spawned++;
 }
 function settle(f){
  const p=bodies.GetPosition(f.id),r=bodies.GetRotation(f.id),x=p.GetX(),y=p.GetY(),z=p.GetZ(),q=[r.GetX(),r.GetY(),r.GetZ(),r.GetW()];
  dropBody(f.id);
  if(y<groundAt(x,z)-1)return;
  const store=rubble[f.mat];let item;
  if(store.items.length<maxRubble){item={index:store.items.length};store.items.push(item);store.mesh.count=store.items.length;store.mesh.visible=true;rubbleCount++;}
  else{item=store.items[store.next];store.next=(store.next+1)%maxRubble;item.handle?.remove();}
  dummy.position.set(x,y,z);dummy.quaternion.set(q[0],q[1],q[2],q[3]);dummy.scale.set(f.sx,f.sy,f.sz);dummy.updateMatrix();store.mesh.setMatrixAt(item.index,dummy.matrix);store.mesh.instanceMatrix.needsUpdate=true;
  store.box.expandByPoint(dummy.position);store.box.getBoundingSphere(store.mesh.boundingSphere).radius+=.6;moveRev++;
  item.x=x;item.y=y;item.z=z;item.handle=J.box([x,y,z],[.2,.18,.2]);collidersDirty=true;
 }

 /* ----------------------------------------------------------------- groups */
 function shapeOf(g){
  const c=g.centre,boxes=g.boxes;
  if(boxes.length>1&&boxes.length<=24){
   let settings=null,result=null;const temp=[];
   try{settings=new Jolt.StaticCompoundShapeSettings();
    for(const b of boxes){const pos=new Jolt.Vec3((b[0]+b[3])/2-c[0],(b[1]+b[4])/2-c[1],(b[2]+b[5])/2-c[2]),rot=new Jolt.Quat(0,0,0,1),half=new Jolt.Vec3(Math.max(.05,(b[3]-b[0])/2-.01),Math.max(.05,(b[4]-b[1])/2-.01),Math.max(.05,(b[5]-b[2])/2-.01));
     temp.push(pos,rot,half);settings.AddShape(pos,rot,new Jolt.BoxShapeSettings(half,.02),0);}
    result=settings.Create();if(result.HasError())throw Error(result.GetError().c_str());
    const shape=result.Get();shape.AddRef();return {shape,release(){shape.Release();}};
   }catch(error){console.warn('Compound debris shape failed; using its bounding box.',error);}
   finally{result?.Clear();if(settings)Jolt.destroy(settings);for(const t of temp)Jolt.destroy(t);}
  }
  let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
  for(const b of boxes){x0=Math.min(x0,b[0]);y0=Math.min(y0,b[1]);z0=Math.min(z0,b[2]);x1=Math.max(x1,b[3]);y1=Math.max(y1,b[4]);z1=Math.max(z1,b[5]);}
  // A single box round the group, centred on the mesh origin as nearly as it can be.
  const hx=Math.max(.06,Math.min(c[0]-x0,x1-c[0])-.01),hy=Math.max(.06,Math.min(c[1]-y0,y1-c[1])-.01),hz=Math.max(.06,Math.min(c[2]-z0,z1-c[2])-.01);
  jv.Set(hx,hy,hz);const shape=new Jolt.BoxShape(jv,.02);shape.AddRef();return {shape,release(){shape.Release();}};
 }
 function release(p,now){
  const d=p.d,g=p.g,c=g.centre,o=p.origin,seed=p.seed;
  if(!J||movingCount()>=maxMoving&&!makeRoom()){breakUp(d,g,[c[0],c[1],c[2]],[0,0,0,1],[0,-1,0],seed);return;}
  // A nudge away from the break and a slow tumble, so sections lean out instead of dropping dead straight.
  let dx=c[0]-o[0],dz=c[2]-o[2];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  const s=shapeOf(g),push=.5+rand(seed,d.id,d.cells[0],1)*1.1,id=addBody(s.shape,c[0],c[1],c[2],[0,0,0,1],dx*push,-.4,dz*push,dz*(.25+rand(seed,d.id,2,1)*.5),(rand(seed,d.id,3,1)-.5)*.5,-dx*(.25+rand(seed,d.id,4,1)*.5));
  s.release();
  if(!id){breakUp(d,g,[c[0],c[1],c[2]],[0,0,0,1],[0,-1,0],seed);return;}
  groups.push({id,d,g,seed,age:0,speed:0,peak:0,startY:c[1]});
 }
 // Turn a group into its cells at the given pose: fragments while the budget lasts, dust for the rest.
 function breakUp(d,g,pos,q,vel,seed){
  const quat=new T.Quaternion(q[0],q[1],q[2],q[3]),v=new T.Vector3();
  for(let k=0;k<d.cells.length;k++){const i=d.cells[k],c=F.cellCentre(d,i);v.set(c[0]-g.centre[0],c[1]-g.centre[1],c[2]-g.centre[2]).applyQuaternion(quat);
   fragment(d.mat,pos[0]+v.x,pos[1]+v.y,pos[2]+v.z,vel[0]*.5+(rand(seed,d.id,i,21)-.5)*3,vel[1]*.3+rand(seed,d.id,i,22)*1.5,vel[2]*.5+(rand(seed,d.id,i,23)-.5)*3,seed,d.id*131+i);}
  fx.puff(pos[0],pos[1],pos[2],Math.min(3,.8+d.cells.length*.06),d.mat,phone?1:3);sound('crash',pos,{mat:d.mat,cells:d.cells.length,speed:Math.hypot(vel[0],vel[1],vel[2])});
  scene.remove(g.object);g.dispose();shattered++;
 }

 /* ------------------------------------------------------------------ stage */
 // Stage an event from the rules. `now` is the page's clock in seconds.
 function stage(event,now){
  if(!event.debris?.length)return;
  const o=event.origin,seed=event.seed,r=event.r||1,dir=event.dir;
  if(!flatGround){let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for(const d of event.debris)for(const i of d.cells){const c=F.cellCentre(d,i);x0=Math.min(x0,c[0]);x1=Math.max(x1,c[0]);z0=Math.min(z0,c[2]);z1=Math.max(z1,c[2]);}
   if(x0<=x1)groundNear((x0+x1)/2,(z0+z1)/2,Math.min(40,Math.max(x1-x0,z1-z0)/2+10));}
  for(const d of event.debris){
   if(d.kind==='fall'||d.kind==='piece'){
    if(d.cells.length<=2&&d.kind==='fall'){for(const i of d.cells){const c=F.cellCentre(d,i);fragment(d.mat,c[0],c[1],c[2],0,0,0,seed,d.id*131+i);}continue;}
    const g=render.groupMesh(d);scene.add(g.object);pending.push({d,g,at:now+d.delay,seed,origin:o});continue;}
   // Cells crushed by something falling onto them come away when it lands.
   if(d.kind==='crush'&&d.delay>0){later.push({at:now+d.delay,d,seed});continue;}
   const n=event.hit?.normal;
   for(const i of d.cells){const c=F.cellCentre(d,i);
    if(d.kind==='blast'){let dx=c[0]-o[0],dy=c[1]-o[1],dz=c[2]-o[2];const l=Math.hypot(dx,dy,dz)||1,speed=(2+rand(seed,d.id,i,31)*4.5)*Math.min(1.4,r);dx/=l;dy/=l;dz/=l;
     // Thrown outwards, and mostly onwards the way the charge was going, so a breach empties out the far side.
     const on=dir?2.5+rand(seed,d.id,i,37)*5:0,k=dir?.45:1;
     fragment(d.mat,c[0],c[1],c[2],dx*speed*k+(dir?dir[0]*on:0),dy*speed*k+1.5+rand(seed,d.id,i,32)*2.5+(dir?dir[1]*on:0),dz*speed*k+(dir?dir[2]*on:0),seed,d.id*131+i);}
    else if(d.kind==='chip'&&n)fragment(d.mat,c[0],c[1],c[2],-n[0]*1.5+(rand(seed,d.id,i,33)-.5),1,-n[2]*1.5+(rand(seed,d.id,i,34)-.5),seed,d.id*131+i);
    else fragment(d.mat,c[0],c[1],c[2],(rand(seed,d.id,i,35)-.5)*1.2,.4,(rand(seed,d.id,i,36)-.5)*1.2,seed,d.id*131+i);}
  }
 }

 /* ----------------------------------------------------------------- update */
 const counts={};
 function update(dt,now){
  for(let i=later.length-1;i>=0;i--)if(now>=later[i].at){const {d,seed}=later[i];later.splice(i,1);
   for(const k of d.cells){const c=F.cellCentre(d,k);fragment(d.mat,c[0],c[1],c[2],(rand(seed,d.id,k,38)-.5)*2,-.5,(rand(seed,d.id,k,39)-.5)*2,seed,d.id*131+k);}
   const c=F.cellCentre(d,d.cells[0]);fx.puff(c[0],c[1],c[2],1.2,d.mat,phone?1:2);sound('crash',c,{mat:d.mat,cells:d.cells.length,speed:6});}
  for(let i=pending.length-1;i>=0;i--)if(now>=pending[i].at){const p=pending[i];pending.splice(i,1);release(p,now);}
  if(!J)return;
  if(groups.length||fragments.length){J.step(Math.min(dt,1/30));moveRev++;}
  for(let i=groups.length-1;i>=0;i--){const g=groups[i],p=bodies.GetPosition(g.id),r=bodies.GetRotation(g.id),v=bodies.GetLinearVelocity(g.id);
   const x=p.GetX(),y=p.GetY(),z=p.GetZ(),q=[r.GetX(),r.GetY(),r.GetZ(),r.GetW()],vx=v.GetX(),vy=v.GetY(),vz=v.GetZ(),speed=Math.hypot(vx,vy,vz);
   g.age+=dt;g.peak=Math.max(g.peak,speed);
   // It has hit something when it loses speed it had gathered, or stops, or has simply been falling too long.
   const hit=(g.peak>2.2&&speed<g.peak*.62)||(g.age>.5&&speed<.25)||g.age>5||y<groundAt(x,z)-3;
   if(hit){dropBody(g.id);groups.splice(i,1);breakUp(g.d,g.g,[x,y,z],q,[vx,vy,vz],g.seed);continue;}
   g.speed=speed;g.x=x;g.y=y;g.z=z;g.g.object.position.set(x,y,z);g.g.object.quaternion.set(q[0],q[1],q[2],q[3]);}
  for(const mat of F.MATERIAL_NAMES)counts[mat]=0;
  for(let i=fragments.length-1;i>=0;i--){const f=fragments[i],p=bodies.GetPosition(f.id),r=bodies.GetRotation(f.id),v=bodies.GetLinearVelocity(f.id);
   const x=p.GetX(),y=p.GetY(),z=p.GetZ();f.age+=dt;f.speed=Math.hypot(v.GetX(),v.GetY(),v.GetZ());f.still=f.speed<.18?f.still+dt:0;
   if(f.still>.45||f.age>7||!bodies.IsActive(f.id)||y<groundAt(x,z)-3){settle(f);fragments.splice(i,1);continue;}
   f.x=x;f.y=y;f.z=z;const mesh=flying[f.mat],n=counts[f.mat]++;dummy.position.set(x,y,z);dummy.quaternion.set(r.GetX(),r.GetY(),r.GetZ(),r.GetW());dummy.scale.set(f.sx,f.sy,f.sz);dummy.updateMatrix();mesh.setMatrixAt(n,dummy.matrix);}
  for(const mat of F.MATERIAL_NAMES){const mesh=flying[mat];if(mesh.count||counts[mat]){mesh.count=counts[mat];mesh.visible=counts[mat]>0;mesh.instanceMatrix.needsUpdate=true;}}
  // Rubble the player can stand on: published a few times a second at most, and only when the pile changed.
  if(collidersDirty&&now-publishedAt>.35){collidersDirty=false;publishedAt=now;surfaces=[];
   for(const mat of F.MATERIAL_NAMES)for(const it of rubble[mat].items)surfaces.push({minX:it.x-.24,maxX:it.x+.24,minZ:it.z-.24,maxZ:it.z+.24,top:it.y+.19,bottom:it.y-.22,rubble:true});
   colliderRev++;}
 }
 // What is flying at a body standing at (x, z) from feet to head: the damage it takes. Each piece of debris hurts once.
 const WEIGHT={thatch:.15,wood:.5,stone:1.4,metal:1.8};
 function danger(x,feet,head,z){
  let total=0;
  for(const f of fragments){if(f.hurt||f.speed<4.5||f.y===undefined)continue;const dx=f.x-x,dz=f.z-z;if(dx*dx+dz*dz>.42*.42||f.y<feet-.2||f.y>head+.2)continue;f.hurt=true;total+=f.speed*2.2*WEIGHT[f.mat];}
  for(const g of groups){if(g.hurt||g.speed<2.5||g.y===undefined)continue;const n=g.d.cells.length,r=.35+Math.cbrt(n)*.28,dx=g.x-x,dz=g.z-z;
   if(dx*dx+dz*dz>r*r||g.y<feet-r||g.y>head+r)continue;g.hurt=true;total+=Math.min(400,n*WEIGHT[g.d.mat]*g.speed*1.6);}
  return total;
 }
 function clear(){
  for(const p of pending){scene.remove(p.g.object);p.g.dispose();}pending.length=0;later.length=0;
  if(J){for(const g of groups){dropBody(g.id);scene.remove(g.g.object);g.g.dispose();}for(const f of fragments)dropBody(f.id);}
  groups.length=fragments.length=0;
  for(const mat of F.MATERIAL_NAMES){for(const it of rubble[mat].items)it.handle?.remove();rubble[mat].items.length=0;rubble[mat].next=0;rubble[mat].mesh.count=0;rubble[mat].mesh.visible=false;rubble[mat].box.makeEmpty();flying[mat].count=0;flying[mat].visible=false;}
  rubbleCount=0;surfaces=[];colliderRev++;moveRev++;
 }
 // Draw one of everything once, so the first shot does not wait for shaders to compile.
 // root: the scene to compile (the host's whole scene, when these meshes live in a group inside it).
 function prewarm(renderer,camera,root=scene){
  dummy.position.set(0,-50,0);dummy.updateMatrix();
  for(const mat of F.MATERIAL_NAMES)for(const mesh of [flying[mat],rubble[mat].mesh]){mesh.setMatrixAt(0,dummy.matrix);mesh.count=1;mesh.visible=true;}
  const restore=()=>{for(const mat of F.MATERIAL_NAMES){flying[mat].count=0;flying[mat].visible=false;rubble[mat].mesh.count=rubble[mat].items.length;rubble[mat].mesh.visible=rubble[mat].items.length>0;}};
  // Inside a bigger scene, compile in the background where the browser can (no frame waits for it); alone, at once.
  if(root!==scene&&renderer.compileAsync)return renderer.compileAsync(root,camera).catch(()=>{}).then(restore);
  renderer.compile(root,camera);if(root===scene)renderer.render(scene,camera);restore();return Promise.resolve();
 }
 return {ready,stage,update,syncStatics,clear,danger,prewarm,groundNear,dropSolid,fragment:(mat,x,y,z,vx,vy,vz,seed,k)=>fragment(mat,x,y,z,vx,vy,vz,seed,k),
  colliders:()=>({surfaces,rev:colliderRev}),moved:()=>moveRev+pending.length,
  stats:()=>({moving:movingCount(),fragments:fragments.length,groups:groups.length,pending:pending.length,rubble:rubbleCount,dusted,spawned,shattered,budget:maxMoving,
   physics:J?'jolt':failed?'failed':'loading',joltInitMs:Math.round(initMs),joltHeapMB:J&&J.heapBytes()?Math.round(J.heapBytes()/1048576):null,staticBodies:[...statics.values()].reduce((n,l)=>n+l.length,0),groundTiles:tiles.size})};
};
})(typeof window!=='undefined'?window:globalThis);
