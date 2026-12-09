'use strict';
// Navigation for the people of Nu Apple (city-life.js): Recast/Detour from recast-navigation (assets/recast.min.js, loaded
// only when the city first needs it), in place of the city's own grid A*.
//
// The navmesh is built from the city's own 1 m walking grid, not from the scene's geometry: the grid already holds the
// landmark footprints, the walls, the props (props.covers) and the road and crossing marks, all with the margins people
// keep, and the rest of city-life.js (kerbs, dodges, flying bodies) reads the same grid, so the two can never disagree.
// The open cells become flat quads (merged into rectangles), one Recast area per kind of cell: ground, road (a high
// cost, so people keep to the pavement) and crossing (ground cost). It is a TileCache (16 m tiles), built a few tiles per
// frame inside a time budget so it never lands as one long stall, and parked cars, lamp posts and wrecks are TileCache
// obstacles that come and go without a rebuild.
//
// People walk as agents of one DetourCrowd: the crowd plans each route (area costs per query filter: walkers avoid the
// roads except at the crossings, people running away and officers cut across them), steers everyone round each other and
// round you, and keeps them on the mesh. The person objects stay the truth for everything else: city-life.js still
// decides where each person wants to go (p.path holds the goal), and this file only moves them there, writing p.x, p.z,
// p.yaw and p.v back after the crowd steps. Anyone the game moves itself (a dodge from a car, an officer closing in, a
// body flying from a blast, a protester at their spot) is followed by their agent instead, so the others still see them.
// If the bundle or its WebAssembly fails to load, state() says 'failed' and city-life.js keeps its grid A* untouched.
window.createCityNav=function(o){
 const {GX0,GZ0,GW,GH,cells,mobile=false,maxAgents=64,carNear=()=>false,wrecks=()=>[],src='/assets/recast.min.js?v=0.44.0-1'}=o;
 const AREA={1:1,2:2,3:3,4:1},ROAD_COST=7,FLEE_ROAD=2,COP_ROAD=3;// cell kinds (0 blocked, 1 open, 2 road, 3 crossing, 4 under a car: an obstacle) to Recast areas
 const CS=.5,CH=.2,TILE=32,BORDER=3,Y0=-1,Y1=3;
 const ORIG=[GX0,Y0,GZ0],TW=Math.ceil(GW/CS/TILE),TH=Math.ceil(GH/CS/TILE);
 const TAU=Math.PI*2,angleTo=(a,b)=>{let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d;};
 let R=null,state='idle',error=null,phase=null,navMesh=null,tileCache=null,crowd=null,ctx=null,buildMs=0,started=0,tileAt=0,meshAt=0;
 let verts=null,tileTris=null,stats={rects:0,tris:0,tiles:0,layers:0};
 const solids=new Map();// key -> {x,z,hw,hd,yaw,ref}: obstacles wanted (car footprints, lamps, wrecks)
 const agents=new Map();// person -> agent record
 let frame=0,you=null,wreckT=0,obstacleDirty=false;

 /* ------------------------------------------------------------ loading */
 function load(){
  if(window.RecastNav)return window.RecastNav.ready();
  return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.async=true;
   s.onload=()=>window.RecastNav?res(window.RecastNav.ready()):rej(new Error('recast.min.js loaded without RecastNav'));
   s.onerror=()=>rej(new Error('recast.min.js did not load'));document.head.appendChild(s);});
 }
 function fail(e){if(state==='failed')return;state='failed';error=String(e?.message||e);console.warn('[city] navigation off, the walking grid takes over:',error);}

 /* ------------------------------------------------------------ the mesh from the grid */
 // Greedy rectangles of one kind of cell, shrunk a hair so a quad's edge never lands on a voxel boundary.
 function buildInput(){
  const kind=new Uint8Array(GW*GH),done=new Uint8Array(GW*GH);for(let i=0;i<kind.length;i++)kind[i]=AREA[cells[i]]||0;
  const P=[],rects=[];const e=.01;
  for(let z=0;z<GH;z++)for(let x=0;x<GW;x++){const i=x+z*GW,k=kind[i];if(!k||done[i])continue;
   let w=1;while(x+w<GW&&kind[i+w]===k&&!done[i+w])w++;
   let h=1;grow:while(z+h<GH){for(let j=0;j<w;j++){const n=x+j+(z+h)*GW;if(kind[n]!==k||done[n])break grow;}h++;}
   for(let a=0;a<h;a++)for(let j=0;j<w;j++)done[x+j+(z+a)*GW]=1;
   const x0=GX0+x+e,x1=GX0+x+w-e,z0=GZ0+z+e,z1=GZ0+z+h-e,v=P.length/3;P.push(x0,0,z0,x1,0,z0,x1,0,z1,x0,0,z1);rects.push([x0,z0,x1,z1,k,v]);}
  verts=new R.VerticesArray();verts.copy(P);
  // each tile's triangles (with the border it rasterises), counter-clockwise seen from above as Recast wants
  const tcs=TILE*CS,b=BORDER*CS;tileTris=[];
  for(let ty=0;ty<TH;ty++)for(let tx=0;tx<TW;tx++){const bx0=GX0+tx*tcs-b,bx1=GX0+(tx+1)*tcs+b,bz0=GZ0+ty*tcs-b,bz1=GZ0+(ty+1)*tcs+b,I=[],A=[];
   for(const [x0,z0,x1,z1,k,v] of rects){if(x1<bx0||x0>bx1||z1<bz0||z0>bz1)continue;I.push(v,v+2,v+1,v,v+3,v+2);A.push(k,k);}
   tileTris.push({tx,ty,I,A});}
  stats.rects=rects.length;stats.tris=rects.length*2;stats.verts=P.length/3;
 }
 function initCache(){
  ctx=new R.RecastBuildContext();
  const tcp=R.DetourTileCacheParams.create({orig:ORIG,cs:CS,ch:CH,width:TILE,height:TILE,walkableHeight:1.8,walkableRadius:0,walkableClimb:.4,maxSimplificationError:1,maxTiles:TW*TH*2,maxObstacles:256});
  // keep each polygon's area (ground, road, crossing) and give every one the walk flag
  const proc=new R.TileCacheMeshProcess((params,areas,flags)=>{for(let i=0;i<params.polyCount();i++)flags.set(i,areas.get(i)?1:0);});
  tileCache=new R.TileCache();if(!tileCache.init(tcp,new R.Raw.RecastLinearAllocator(64000),new R.Raw.RecastFastLZCompressor(),proc))throw new Error('tile cache init');
  const bits=Math.min(14,Math.ceil(Math.log2(TW*TH*2)));
  navMesh=new R.NavMesh();if(!navMesh.initTiled(R.NavMeshParams.create({orig:{x:ORIG[0],y:ORIG[1],z:ORIG[2]},tileWidth:TILE*CS,tileHeight:TILE*CS,maxTiles:1<<bits,maxPolys:1<<(22-bits)})))throw new Error('navmesh init');
 }
 function buildTile({tx,ty,I,A}){
  if(!I.length)return;
  const cfg=R.createRcConfig({cs:CS,ch:CH,tileSize:TILE,borderSize:BORDER,walkableHeight:Math.ceil(1.8/CH),walkableClimb:Math.floor(.4/CH),walkableRadius:0,walkableSlopeAngle:45});
  const w=TILE+BORDER*2,tcs=TILE*CS,b=BORDER*CS,bmin=[GX0+tx*tcs-b,Y0,GZ0+ty*tcs-b],bmax=[GX0+(tx+1)*tcs+b,Y1,GZ0+(ty+1)*tcs+b];
  const hf=R.allocHeightfield(),tris=new R.TrianglesArray(),areas=new R.TriangleAreasArray();let chf=null,lset=null;
  try{
   if(!R.createHeightfield(ctx,hf,w,w,bmin,bmax,CS,CH))throw new Error('heightfield');
   tris.copy(I);areas.copy(A);
   if(!R.rasterizeTriangles(ctx,verts,stats.verts,tris,areas,A.length,hf,cfg.walkableClimb))throw new Error('rasterize');
   R.filterLowHangingWalkableObstacles(ctx,cfg.walkableClimb,hf);R.filterLedgeSpans(ctx,cfg.walkableHeight,cfg.walkableClimb,hf);R.filterWalkableLowHeightSpans(ctx,cfg.walkableHeight,hf);
   chf=R.allocCompactHeightfield();if(!R.buildCompactHeightfield(ctx,cfg.walkableHeight,cfg.walkableClimb,hf,chf))throw new Error('compact');
   lset=R.allocHeightfieldLayerSet();if(!R.buildHeightfieldLayers(ctx,chf,BORDER,cfg.walkableHeight,lset))throw new Error('layers');
   for(let i=0;i<lset.nlayers();i++){const L=lset.layers(i),hd=new R.Raw.dtTileCacheLayerHeader();
    hd.magic=R.Detour.DT_TILECACHE_MAGIC;hd.version=R.Detour.DT_TILECACHE_VERSION;hd.tx=tx;hd.ty=ty;hd.tlayer=i;
    const mn=L.bmin(),mx=L.bmax();hd.set_bmin(0,mn.x);hd.set_bmin(1,mn.y);hd.set_bmin(2,mn.z);hd.set_bmax(0,mx.x);hd.set_bmax(1,mx.y);hd.set_bmax(2,mx.z);
    hd.width=L.width();hd.height=L.height();hd.minx=L.minx();hd.maxx=L.maxx();hd.miny=L.miny();hd.maxy=L.maxy();hd.hmin=L.hmin();hd.hmax=L.hmax();
    const H=R.getHeightfieldLayerHeights(L),Ar=R.getHeightfieldLayerAreas(L),C=R.getHeightfieldLayerCons(L),data=new R.TileCacheData();
    const st=R.buildTileCacheLayer(new R.Raw.RecastFastLZCompressor(),hd,H,Ar,C,data);R.Raw.destroy(hd);H.destroy();Ar.destroy();C.destroy();
    if(R.statusFailed(st)){data.destroy();continue;}
    if(R.statusFailed(tileCache.addTile(data).status))data.destroy();else stats.layers++;}
  }finally{tris.destroy();areas.destroy();R.freeHeightfield(hf);if(chf)R.freeCompactHeightfield(chf);if(lset)R.freeHeightfieldLayerSet(lset);}
  stats.tiles++;
 }
 function makeCrowd(){
  crowd=new R.Crowd(navMesh,{maxAgents,maxAgentRadius:.6});
  const q=crowd.navMeshQuery;q.defaultQueryHalfExtents={x:2.5,y:2,z:2.5};q.defaultFilter.includeFlags=1;
  // query filters: 0 walking (the road costs seven times the pavement), 1 running away, 2 officers
  // phones: a cheaper sampling of avoidance velocities
  if(mobile){const P=crowd.raw.getObstacleAvoidanceParams(0);P.adaptiveDivs=5;P.adaptiveRings=2;P.adaptiveDepth=2;crowd.raw.setObstacleAvoidanceParams(0,P);}
  [[0,ROAD_COST],[1,FLEE_ROAD],[2,COP_ROAD]].forEach(([i,road])=>{const f=crowd.getFilter(i);f.includeFlags=1;f.excludeFlags=0;f.setAreaCost(1,1);f.setAreaCost(2,road);f.setAreaCost(3,1);});
 }
 // One step of the build, inside a budget of milliseconds (called every frame from city-life.js once its grid is ready).
 function step(budget=mobile?2:3){
  if(state==='ready'||state==='failed')return;
  if(state==='idle'){state='loading';started=performance.now();load().then(r=>{R=r;state='building';phase='input';}).catch(fail);return;}
  if(state!=='building')return;
  const t0=performance.now();
  try{
   while(performance.now()-t0<budget){
    if(phase==='input'){buildInput();initCache();phase='tiles';}
    else if(phase==='tiles'){if(tileAt<tileTris.length)buildTile(tileTris[tileAt++]);else phase='meshes';}
    else if(phase==='meshes'){if(meshAt<tileTris.length){const T=tileTris[meshAt++];if(T.I.length)tileCache.buildNavMeshTilesAt(T.tx,T.ty,navMesh);}else{phase='crowd';}}
    else if(phase==='crowd'){makeCrowd();verts.destroy();verts=null;tileTris=null;state='ready';obstacleDirty=true;break;}
   }
  }catch(e){fail(e);}
  buildMs+=performance.now()-t0;
 }

 /* ------------------------------------------------------------ obstacles */
 const keyOf=(x,z,hw,hd)=>x.toFixed(2)+','+z.toFixed(2)+','+hw.toFixed(2)+','+hd.toFixed(2);
 // markSolid's twin: a footprint [x,z,halfW,halfD] (axis aligned, as city-life.js keeps them) turns on or off.
 function solid(x,z,hw,hd,on){const k=keyOf(x,z,hw,hd);
  if(on){if(!solids.has(k)){solids.set(k,{x,z,hw,hd,yaw:0,ref:null});obstacleDirty=true;}}
  else{const s=solids.get(k);if(s){solids.delete(k);if(s.ref&&tileCache)tileCache.removeObstacle(s.ref);obstacleDirty=true;}}}
 function syncObstacles(dt){
  if(state!=='ready')return;
  // wrecks are not in city-life.js's solids: follow them here once they come to rest
  wreckT-=dt;if(wreckT<=0){wreckT=.5;const seen=new Set();
   for(const c of wrecks()){const k='wreck'+c.id;seen.add(k);if(!solids.has(k)){solids.set(k,{x:c.x,z:c.z,hw:c.hw,hd:c.hd,yaw:c.yaw,ref:null});obstacleDirty=true;}}
   for(const [k,s] of solids)if(k.startsWith('wreck')&&!seen.has(k)){solids.delete(k);if(s.ref)tileCache.removeObstacle(s.ref);obstacleDirty=true;}}
  if(obstacleDirty){obstacleDirty=false;let added=0;
   for(const s of solids.values()){if(s.ref)continue;if(added>=24){obstacleDirty=true;break;}// the tile cache takes a limited number of requests per update
    const r=tileCache.addBoxObstacle({x:s.x,y:.5,z:s.z},{x:s.hw+.3,y:1.5,z:s.hd+.3},s.yaw);if(r.success){s.ref=r.obstacle;added++;}else{obstacleDirty=true;break;}}}
  const u=tileCache.update(navMesh);if(!u.upToDate)tileCache.update(navMesh);
 }

 /* ------------------------------------------------------------ the crowd */
 const UPDATE_FLAGS=mobile?(1|2|4|8):(1|2|4|8|16);// anticipate turns, avoid, keep apart, shortcut what is visible (and re-plan the corridor on desktop)
 // The visibility shortcut is a raycast, which sees area costs as nothing: a walker would cut across the road. Only people who
 // may cross anywhere (running away, officers) take it.
 const flagsFor=filter=>filter===0?UPDATE_FLAGS&~8:UPDATE_FLAGS;
 function filterFor(p){return p.role==='cop'?2:(p.mode==='flee'||p.mode==='arrest')?1:0;}
 function ensure(p){
  let a=agents.get(p);if(a){if(a.agent.state())return a;if(frame-(a.retry||0)>20){a.retry=frame;at.x=p.x;at.z=p.z;a.agent.teleport(at);}return a.agent.state()?a:null;}// off the mesh: try again now and then
  if(!crowd||agents.size>=maxAgents-2)return null;
  const agent=crowd.addAgent({x:p.x,y:0,z:p.z},{radius:.32,height:1.8,maxAcceleration:4,maxSpeed:1.4,collisionQueryRange:o.cqr??2.5,pathOptimizationRange:12,separationWeight:o.sep??.5,updateFlags:flagsFor(filterFor(p)),obstacleAvoidanceType:0,queryFilterType:filterFor(p)});
  if(agent.agentIndex<0){return null;}
  a={agent,raw:agent.raw,tgt:null,speed:1.4,acc:4,filter:filterFor(p),how:null,nx:p.x,nz:p.z,stall:0,driven:-1,tx:p.x,tz:p.z};agents.set(p,a);
  return agent.state()?a:null;
 }
 function drop(p){const a=agents.get(p);if(!a)return;agents.delete(p);try{crowd.removeAgent(a.agent);}catch{}}
 function setParams(a,speed,acc,filter){
  if(Math.abs(speed-a.speed)<.25&&acc===a.acc&&filter===a.filter)return;a.speed=speed;a.acc=acc;
  if(filter!==a.filter){a.filter=filter;a.tgt=null;}// a new filter means a new route
  a.agent.updateParameters({maxSpeed:speed,maxAcceleration:acc,queryFilterType:filter,updateFlags:flagsFor(filter)});
 }
 // city-life.js asks for a route: the goal cell (or an exact spot) becomes the person's one waypoint, the crowd finds the way.
 function want(p,goal,exact){
  if(state!=='ready')return false;const a=ensure(p);if(!a)return false;
  const x=exact?exact.x:GX0+(goal%GW)+.5+(Math.random()-.5)*.6,z=exact?exact.z:GZ0+Math.floor(goal/GW)+.5+(Math.random()-.5)*.6;
  p.path=[{x,z}];p.pi=0;a.tgt=null;a.stall=0;return true;
 }
 // Called from the person's step while they walk, run or go back: move them toward w (their current waypoint).
 // Returns false when they have no agent (off the mesh, the crowd full): the old straight-line step then runs.
 function drive(p,w,dt,speed,run){
  if(state!=='ready')return false;const a=ensure(p);if(!a)return false;
  a.driven=frame;
  setParams(a,speed,run?10:speed>1.6?5:3.2,filterFor(p));
  if(a.tgt!==w){if(!a.agent.requestMoveTarget({x:w.x,y:0,z:w.z})){p.pi++;return true;}a.tgt=w;a.how='target';a.stall=0;}
  const d=Math.hypot(w.x-p.x,w.z-p.z),last=p.pi>=p.path.length-1;
  if(d<(last?(run?.9:.5):1.2)){p.pi++;a.tgt=null;return true;}
  const ts=a.raw.targetState;
  if(ts===R.Detour.DT_CROWDAGENT_TARGET_FAILED){p.path=null;p.t=0;if(p.mode==='walk')p.mode='idle';a.tgt=null;return true;}
  // a route that ends short (the goal walled off by a parked car) or a jam: after a while, count it as arrived
  if(p.v<.2&&ts===R.Detour.DT_CROWDAGENT_TARGET_VALID){a.stall+=dt;if(a.stall>(run?1.2:2.5)){p.pi++;a.tgt=null;a.stall=0;return true;}}else a.stall=Math.max(0,a.stall-dt);
  // step off the kerb only when no car is about to come through (walking: someone running does not look)
  if(!run){const vx=a.raw.get_vel(0),vz=a.raw.get_vel(2),sp=Math.hypot(vx,vz);
   if(sp>.2){const nx=p.x+vx/sp*.9,nz=p.z+vz/sp*.9,here=cellAt(p.x,p.z),there=cellAt(nx,nz);
    if(here===1&&(there===2||there===3)&&carNear(nx,nz)){a.hold=true;setParams(a,0,8,a.filter);}}}
  return true;
 }
 const cellAt=(x,z)=>{const gx=Math.floor(x-GX0),gz=Math.floor(z-GZ0);return gx<0||gz<0||gx>=GW||gz>=GH?-1:cells[gx+gz*GW];};
 const V0={x:0,y:0,z:0},vel={x:0,y:0,z:0},at={x:0,y:0,z:0};
 // After everyone's step: agents for whoever stands on the street, the crowd steps, positions come back.
 // youAt: {x,z,on} (on: you are on foot at street level, so people steer round you).
 function update(dt,people,youAt){
  if(state!=='ready'||!dt)return;
  syncObstacles(dt);
  for(const p of people){
   if(!p.alive||p.fly){if(agents.has(p))drop(p);continue;}
   const a=ensure(p);if(!a)continue;
   const moved=Math.abs(p.x-a.nx)>1e-4||Math.abs(p.z-a.nz)>1e-4;
   if(a.driven===frame){// walking under the crowd's steering: if the game moved them (snapped to a spot, pushed by you), the agent jumps too
    if(moved){at.x=p.x;at.z=p.z;a.agent.teleport(at);a.tgt=null;if(p.path&&p.path[p.pi]){const w=p.path[p.pi];a.agent.requestMoveTarget({x:w.x,y:0,z:w.z});a.tgt=w;}}
    a.pin=false;}
   else{// standing, cowering, dodging, closing in: the game moves them; the agent follows at their speed so others see them coming
    vel.x=moved?(p.x-a.nx)/dt:0;vel.z=moved?(p.z-a.nz)/dt:0;
    if(moved||a.how!=='still'){a.agent.requestMoveVelocity(vel);a.how=moved?'follow':'still';a.tgt=null;}
    setParams(a,Math.max(1.4,Math.hypot(vel.x,vel.z)+.5),12,a.filter);
    a.pin=p.mode==='protest'||moved||p.mode==='down'||p.mode==='arrest'||!!p.dodge;
    if(Math.hypot(a.raw.get_npos(0)-p.x,a.raw.get_npos(2)-p.z)>.6){at.x=p.x;at.z=p.z;a.agent.teleport(at);}}
   if(a.hold&&a.driven!==frame)a.hold=false;
  }
  for(const [p,a] of agents)if(!people.includes(p))drop(p);
  // you: an agent pinned to where you stand, moving at your speed
  if(youAt?.on){if(!you){you=crowd.addAgent({x:youAt.x,y:0,z:youAt.z},{radius:.38,height:1.8,maxAcceleration:40,maxSpeed:12,collisionQueryRange:2,separationWeight:0,updateFlags:0});you.last={x:youAt.x,z:youAt.z};}
   const dx=youAt.x-you.last.x,dz=youAt.z-you.last.z;vel.x=dx/dt;vel.z=dz/dt;you.last.x=youAt.x;you.last.z=youAt.z;
   if(Math.hypot(you.raw.get_npos(0)-youAt.x,you.raw.get_npos(2)-youAt.z)>.15){at.x=youAt.x;at.z=youAt.z;you.teleport(at);}
   you.requestMoveVelocity(vel);}
  else if(you){crowd.removeAgent(you);you=null;}
  crowd.update(dt);
  for(const [p,a] of agents){
   if(a.hold){a.hold=false;a.speed=-1;}// held at the kerb for this frame only
   if(a.driven===frame||!a.pin){// read back: walkers move, people standing about get nudged aside
    const x=a.raw.get_npos(0),z=a.raw.get_npos(2);
    if(a.driven===frame){const vx=a.raw.get_vel(0),vz=a.raw.get_vel(2),sp=Math.hypot(vx,vz);p.v=sp;if(sp>.15){const run=p.mode==='flee'||p.mode==='arrest';p.yaw+=angleTo(p.yaw,Math.atan2(vx,vz))*Math.min(1,dt*(run?9:5));}}
    p.x=x;p.z=z;}
   a.nx=p.x;a.nz=p.z;}
  frame++;
 }

 /* ------------------------------------------------------------ debugging */
 let helper=null;
 function overlay(T,parent,on=true){
  if(helper){helper.removeFromParent();helper=null;}
  if(!on||state!=='ready'||!R?.NavMeshHelper)return false;
  helper=new R.NavMeshHelper(navMesh,{navMeshMaterial:new T.MeshBasicMaterial({color:0x22ddff,transparent:true,opacity:.35,depthWrite:false})});helper.position.y=.12;helper.renderOrder=5;helper.traverse(m=>{m.userData.noHit=true;m.raycast=()=>{};});parent.add(helper);return true;
 }
 // where the crowd would take someone from a to b (for checks): the straight path corners with the area of each step
 function route(ax,az,bx,bz,filterType=0){
  if(state!=='ready')return null;const q=crowd.navMeshQuery,f=crowd.getFilter(filterType);
  const r=q.computePath({x:ax,y:0,z:az},{x:bx,y:0,z:bz},{filter:f,halfExtents:{x:2.5,y:2,z:2.5}});
  return r.success?r.path.map(v=>({x:+v.x.toFixed(2),z:+v.z.toFixed(2),cell:cellAt(v.x,v.z)})):null;
 }
 return {step,solid,want,drive,update,drop,overlay,route,
  agentOf:p=>{const a=agents.get(p);return a?{state:a.agent.state(),target:a.raw.targetState,how:a.how,driven:a.driven===frame,speed:a.speed,x:+a.raw.get_npos(0).toFixed(2),z:+a.raw.get_npos(2).toFixed(2)}:null;},
  get ready(){return state==="ready";},state:()=>state,_navMesh:()=>navMesh,_crowd:()=>crowd,
  inspect:()=>({state,error,phase,buildMs:+buildMs.toFixed(1),wallMs:started?Math.round(performance.now()-started):0,...stats,agents:agents.size,you:!!you,obstacles:[...solids.values()].filter(s=>s.ref).length,wanted:solids.size,
   moving:[...agents.values()].filter(a=>a.how==='target').length})};
};
