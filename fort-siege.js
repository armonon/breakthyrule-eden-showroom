'use strict';
// Fort sieges: waves of computer-controlled attackers that walk to the fort and bring it down.
//
// The simulation (FortSiege.create) has no DOM and no randomness beyond integer hashing, so it runs the same in
// Node and in the browser. Attackers steer by one flow field over a half-metre grid round the banner: open ground
// is cheap, cells blocked by standing structure are passable at a price that depends on the material, so the field
// leads through gates and gaps first and otherwise to the weakest way in. Where an attacker's next step is
// blocked, it attacks the base of what blocks it: raiders with axes, rams with heavy blows, sappers by planting a
// charge. All damage goes through fort-rules.js operations (`send`), so supports fail and collapse like any other.
//
// The banner has health; attackers who reach it wear it down. Lose when it is gone, win by outlasting the waves.
// The second half of the file is the lab plug-in: drawing, the wave HUD and shooting attackers.
(function(root){
 const SIZE=144,HALF=SIZE/2,STEP=.5,BREACH={thatch:50,wood:110,stone:260,metal:420};
 const KINDS={raider:{hp:60,speed:2.7,every:.8,strike:45,banner:2,weapon:'axe',hit:14,reach:1.3},ram:{hp:170,speed:1.9,every:1.4,strike:120,banner:6,weapon:'ram',hit:24,reach:1.7},sapper:{hp:45,speed:3.1,every:2.2,strike:0,banner:3,weapon:'c4',hit:0,reach:1.6}};
 // Players close by and in plain sight are fought instead of the walls: AGGRO metres, eyes to feet within 2.2 m of height.
 const AGGRO=9;
 // players() -> [{id, x, y (feet), z}] for the defenders; onHurt(id, damage, weapon, attacker) when one is struck.
 function create({F,world,send,groundAt=()=>0,seed=1,waves=5,rest=12,onChange=()=>{},players=()=>[],onHurt=()=>{},obstacles=null}){
  // obstacles(x, z, r) -> [[x0,y0,z0,x1,y1,z1]]: the host's own solid boxes (generated buildings) that attackers walk round.
  const S={phase:'idle',wave:0,waves,timer:0,banner:0,bannerHp:100,bannerMax:100,attackers:[],killed:0,strikes:0,charges:0,clock:0,nextId:1,result:null};
  let ox=0,oz=0,fieldRev=-1,fieldAt=-9;const blocked=new Uint16Array(SIZE*SIZE),dist=new Float32Array(SIZE*SIZE);
  const cellOf=(x,z)=>{const i=Math.floor((x-ox)/STEP)+HALF,j=Math.floor((z-oz)/STEP)+HALF;return i<0||j<0||i>=SIZE||j>=SIZE?-1:i+j*SIZE;};
  const centre=c=>[(c%SIZE-HALF+.5)*STEP+ox,(Math.floor(c/SIZE)-HALF+.5)*STEP+oz];
  const bannerPiece=()=>world.pieces.get(S.banner)||null;
  // A clear line along the ground between two points: no blocked half-metre cell on the way.
  function clear(x0,z0,x1,z1){const dx=x1-x0,dz=z1-z0,n=Math.ceil(Math.sqrt(dx*dx+dz*dz)/STEP);for(let k=1;k<n;k++){const c=cellOf(x0+dx*k/n,z0+dz*k/n);if(c>=0&&blocked[c])return false;}return true;}
  function foeOf(a,list){let best=null,bd=AGGRO*AGGRO;
   for(const p of list){const dx=p.x-a.x,dz=p.z-a.z,d2=dx*dx+dz*dz;if(d2>=bd||Math.abs(p.y-a.y)>2.2)continue;if(!clear(a.x,a.z,p.x,p.z))continue;bd=d2;best=p;}
   return best;}
  function findBanner(prefer=0){const want=prefer&&world.pieces.get(prefer);if(want&&world.banners.has(prefer)&&F.popcount(want.mask)){S.banner=prefer;return want;}
   for(const id of world.banners){const p=world.pieces.get(id);if(p&&F.popcount(p.mask)){S.banner=id;return p;}}S.banner=0;return null;}
  // Which cells are blocked between knee and shoulder (attackers duck through a 1.5 m gap), and the price of
  // breaking through what blocks them.
  function scan(){
   blocked.fill(0);const b=bannerPiece();
   for(const p of world.pieces.values()){if(p===b)continue;const price=BREACH[p.mat];
    for(const q of F.colliders(world,p).boxes){const g=groundAt((q[0]+q[3])/2,(q[2]+q[5])/2);if(q[4]<g+.5||q[1]>=g+1.5)continue;
     const i0=Math.max(0,Math.floor((q[0]-ox-.2)/STEP)+HALF),i1=Math.min(SIZE-1,Math.floor((q[3]-ox+.2-1e-6)/STEP)+HALF),j0=Math.max(0,Math.floor((q[2]-oz-.2)/STEP)+HALF),j1=Math.min(SIZE-1,Math.floor((q[5]-oz+.2-1e-6)/STEP)+HALF);
     for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=i+j*SIZE;if(blocked[c]<price)blocked[c]=price;}}}
   if(obstacles)for(const q of obstacles(ox,oz,HALF*STEP)){const i0=Math.max(0,Math.floor((q[0]-ox-.2)/STEP)+HALF),i1=Math.min(SIZE-1,Math.floor((q[3]-ox+.2-1e-6)/STEP)+HALF),j0=Math.max(0,Math.floor((q[2]-oz-.2)/STEP)+HALF),j1=Math.min(SIZE-1,Math.floor((q[5]-oz+.2-1e-6)/STEP)+HALF);
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)blocked[i+j*SIZE]=60000;}
  }
  // Cost to reach the banner from every cell (Dijkstra outwards from it, on a binary heap).
  function flow(){
   scan();dist.fill(Infinity);const heap=[],b=bannerPiece();if(!b)return;
   const push=(c,d)=>{dist[c]=d;let i=heap.length;heap.push(c);while(i>0){const p=(i-1)>>1;if(dist[heap[p]]<=d)break;heap[i]=heap[p];i=p;}heap[i]=c;};
   const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){const d=dist[last];let i=0;for(;;){let k=i*2+1;if(k>=heap.length)break;if(k+1<heap.length&&dist[heap[k+1]]<dist[heap[k]])k++;if(dist[heap[k]]>=d)break;heap[i]=heap[k];i=k;}heap[i]=last;}return top;};
   const box=F.pieceBox(b),start=cellOf((box[0]+box[3])/2,(box[2]+box[5])/2);if(start<0)return;push(start,0);
   while(heap.length){const c=pop(),d=dist[c],i=c%SIZE,j=Math.floor(c/SIZE);
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=SIZE||nj>=SIZE)continue;const n=ni+nj*SIZE;
     // No squeezing diagonally between two blocked cells.
     if(di&&dj&&(blocked[i+nj*SIZE]||blocked[ni+j*SIZE]))continue;
     const nd=d+(di&&dj?1.414:1)+blocked[n];if(nd<dist[n]){if(dist[n]===Infinity)push(n,nd);else{dist[n]=nd;let k=heap.indexOf(n);while(k>0){const p=(k-1)>>1;if(dist[heap[p]]<=nd)break;heap[k]=heap[p];k=p;}heap[k]=n;}}}}
   fieldRev=world.rev;fieldAt=S.clock;
  }
  const rnd=(a,b,c)=>(F.hash(seed,a,b,c)&0xffff)/0xffff;
  function spawnWave(){
   S.wave++;const pieces=world.pieces.size,count=Math.min(40,3+S.wave*2+Math.floor(pieces/25));
   for(let k=0;k<count;k++){
    // A point on a square ring 27 to 33 m out, on a side chosen by hash (no trigonometry, so every machine agrees).
    const side=F.hash(seed,S.wave,k,1)&3,along=(rnd(S.wave,k,2)*2-1),r=27+rnd(S.wave,k,3)*6,x=ox+(side===0?r:side===1?-r:along*r),z=oz+(side===2?r:side===3?-r:along*r);
    const kind=S.wave>=2&&k%5===4?'sapper':k%4===3?'ram':'raider',def=KINDS[kind];
    S.attackers.push({id:S.nextId++,kind,x,z,y:groundAt(x,z),hp:def.hp,cool:rnd(S.wave,k,4)*def.every,state:'walk',fuse:0,target:null,dx:0,dz:1,stuck:0});}
   S.phase='wave';onChange('wave');
  }
  function start(bannerId=0){
   const b=findBanner(bannerId);if(!b)return false;const box=F.pieceBox(b);ox=Math.round((box[0]+box[3])/2);oz=Math.round((box[2]+box[5])/2);
   S.attackers.length=0;S.wave=0;S.bannerHp=S.bannerMax;S.killed=S.strikes=S.charges=0;S.result=null;S.phase='rest';S.timer=3;fieldRev=-1;fieldAt=-9;S.clock=0;onChange('start');return true;
  }
  function stop(){S.phase='idle';S.attackers.length=0;S.result=null;onChange('stop');}
  function hurt(a,amount){if(a.hp<=0)return;a.hp-=amount;if(a.hp<=0){S.killed++;onChange('kill',a);}}
  function end(result){S.phase=result;S.result=result;onChange(result);}
  function tick(dt){
   if(S.phase==='idle'||S.phase==='won'||S.phase==='lost')return;
   S.clock+=dt;const b=bannerPiece();
   if(!b||!F.popcount(b.mask)||S.bannerHp<=0){S.bannerHp=Math.max(0,b?S.bannerHp:0);end('lost');return;}
   if(S.phase==='rest'){S.timer-=dt;if(S.timer<=0)spawnWave();return;}
   if(fieldRev!==world.rev&&S.clock-fieldAt>.4)flow();
   const defenders=players();
   for(let n=S.attackers.length-1;n>=0;n--){const a=S.attackers[n],def=KINDS[a.kind];
    if(a.hp<=0){S.attackers.splice(n,1);continue;}
    a.cool-=dt;a.y=groundAt(a.x,a.z);
    if(a.state==='fuse'){a.fuse-=dt;if(a.fuse<=0){S.charges++;send({t:'blast',c:a.target,r:1.1,power:420,weapon:'c4'});blastAt(a.target,1.1,a);a.hp=0;onChange('charge',a);}continue;}
    // A defender close by and in sight: go for them instead.
    const foe=defenders.length?foeOf(a,defenders):null;
    if(foe){let dx=foe.x-a.x,dz=foe.z-a.z;const d=Math.sqrt(dx*dx+dz*dz)||1;dx/=d;dz/=d;a.dx=dx;a.dz=dz;a.foe=foe.id;
     if(d<=def.reach){a.state='fight';if(a.cool>0)continue;a.cool=def.every;
      if(a.kind==='sapper'){a.state='fuse';a.fuse=1.2;a.target=[a.x+dx*.5,a.y+.3,a.z+dz*.5];onChange('plant',a);continue;}
      onHurt(foe.id,def.hit,def.weapon,a);onChange('swing',a,foe);continue;}
     const nc=cellOf(a.x+dx*def.speed*dt,a.z+dz*def.speed*dt);
     if(nc<0||!blocked[nc]){a.state='chase';a.x+=dx*def.speed*dt;a.z+=dz*def.speed*dt;continue;}}
    a.foe=null;
    const c=cellOf(a.x,a.z);if(c<0){a.x+=Math.sign(ox-a.x)*def.speed*dt;a.z+=Math.sign(oz-a.z)*def.speed*dt;continue;}
    // At the banner: wear it down.
    if(dist[c]<=2.5){a.state='banner';if(a.cool<=0){a.cool=def.every;S.bannerHp=Math.max(0,S.bannerHp-def.banner);onChange('banner',a);}continue;}
    let best=-1,bd=dist[c];const i=c%SIZE,j=Math.floor(c/SIZE);
    for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ni=i+di,nj=j+dj;if(ni<0||nj<0||ni>=SIZE||nj>=SIZE)continue;
     if(di&&dj&&(blocked[i+nj*SIZE]||blocked[ni+j*SIZE]))continue;const m=ni+nj*SIZE;if(dist[m]<bd){bd=dist[m];best=m;}}
    if(best<0){a.stuck+=dt;continue;}
    const q=centre(best);let dx=q[0]-a.x,dz=q[1]-a.z;const l=Math.sqrt(dx*dx+dz*dz)||1;dx/=l;dz/=l;a.dx=dx;a.dz=dz;
    if(blocked[best]&&!blocked[c]){
     // Something stands in the way: hit it low, where it holds up what is above.
     a.state='attack';if(a.cool>0)continue;a.cool=def.every;
     const h=F.raycast(world,[a.x,a.y+.35,a.z],[dx,0,dz],1.8)||F.raycast(world,[a.x,a.y+.9,a.z],[dx,0,dz],1.8)||F.raycast(world,[a.x,a.y+1.4,a.z],[dx,0,dz],1.8);
     if(!h){fieldRev=-1;continue;}
     if(a.kind==='sapper'){a.state='fuse';a.fuse=2;a.target=[h.point[0]-dx*.1,h.point[1]+.1,h.point[2]-dz*.1];onChange('plant',a);continue;}
     // Axes bite wood and thatch; against stone and metal only the ram and the sappers' charges really count.
     const hard=world.pieces.get(h.id).mat,soft=a.kind==='raider'?(hard==='stone'?.3:hard==='metal'?.12:1):1;
     S.strikes++;send({t:'strike',id:h.id,cell:h.cell,dmg:def.strike*soft,weapon:def.weapon});onChange('strike',a,h);continue;}
    a.state='walk';a.x+=dx*def.speed*dt;a.z+=dz*def.speed*dt;
   }
   // Keep walkers from standing inside one another (those at work on a wall let others squeeze past).
   for(let m=0;m<S.attackers.length;m++)for(let n=m+1;n<S.attackers.length;n++){const p=S.attackers[m],q=S.attackers[n],dx=q.x-p.x,dz=q.z-p.z,d2=dx*dx+dz*dz;
    if(d2<.36&&d2>1e-6&&(p.state==='walk'||p.state==='chase')&&(q.state==='walk'||q.state==='chase')){const d=Math.sqrt(d2),push=(.6-d)/2;p.x-=dx/d*push;p.z-=dz/d*push;q.x+=dx/d*push;q.z+=dz/d*push;}}
   if(!S.attackers.some(a=>a.hp>0)){S.attackers.length=0;if(S.wave>=S.waves){end('won');return;}S.phase='rest';S.timer=rest;onChange('cleared');}
  }
  // A bullet against the attackers: the nearest one whose body the ray passes.
  const hitRay=(o,d,range=200)=>hitRayOn(S.attackers,o,d,range);
  function blastAt(c,r,except=null){for(const a of S.attackers){if(a===except||a.hp<=0)continue;const dx=a.x-c[0],dy=a.y+.9-c[1],dz=a.z-c[2],d=Math.sqrt(dx*dx+dy*dy+dz*dz),reach=r*3.2;if(d<reach)hurt(a,220*(1-d/reach));}}
  // The state as a short message for followers (a shared world's server sends it ten times a second).
  const STATES=['walk','attack','banner','fuse','chase','fight'],KIND_NAMES=Object.keys(KINDS);
  function wire(){const r=v=>Math.round(v*100)/100;
   return {phase:S.phase,wave:S.wave,waves:S.waves,timer:r(S.timer),bannerHp:r(S.bannerHp),bannerMax:S.bannerMax,banner:S.banner,killed:S.killed,result:S.result,
    a:S.attackers.filter(a=>a.hp>0).map(a=>[a.id,KIND_NAMES.indexOf(a.kind),r(a.x),r(a.y),r(a.z),r(a.dx),r(a.dz),Math.max(0,STATES.indexOf(a.state)),r(Math.max(0,a.cool)),r(a.fuse||0),a.hp>0?Math.ceil(a.hp):0])};}
  return {state:S,start,stop,tick,hitRay,hurt,blastAt,kinds:KINDS,wire,
   debug:{flow,dist:(x,z)=>{const c=cellOf(x,z);return c<0?Infinity:dist[c];},blocked:(x,z)=>{const c=cellOf(x,z);return c<0?0:blocked[c];}}};
 }
 // Followers: turn a wire message back into the shape the drawing code reads.
 function unwire(m){const K=Object.keys(KINDS),ST=['walk','attack','banner','fuse','chase','fight'];
  return {phase:m.phase,wave:m.wave,waves:m.waves,timer:m.timer,bannerHp:m.bannerHp,bannerMax:m.bannerMax,banner:m.banner,killed:m.killed,result:m.result,
   attackers:m.a.map(v=>({id:v[0],kind:K[v[1]],x:v[2],y:v[3],z:v[4],dx:v[5],dz:v[6],state:ST[v[7]],cool:v[8],fuse:v[9],hp:v[10],target:v[7]===3?[v[2]+v[5]*.5,v[3]+.3,v[4]+v[6]*.5]:null}))};}
 // A bullet against any list of attackers (the body: a 0.35 m wide, 1.8 m tall column).
 function hitRayOn(list,o,d,range=200){
  let best=null;
  for(const a of list){if(a.hp<=0)continue;const px=a.x-o[0],pz=a.z-o[2],hl=d[0]*d[0]+d[2]*d[2];if(hl<1e-9)continue;
   const t=(px*d[0]+pz*d[2])/hl;if(t<0||t>range)continue;const cx=o[0]+d[0]*t-a.x,cz=o[2]+d[2]*t-a.z,y=o[1]+d[1]*t;
   if(cx*cx+cz*cz<=.35*.35&&y>=a.y-.05&&y<=a.y+1.85&&(!best||t<best.t))best={attacker:a,t,point:[o[0]+d[0]*t,y,o[2]+d[2]*t],head:y>a.y+1.5};}
  return best;
 }
 const api={create,KINDS,unwire,hitRayOn};
 root.FortSiege=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;

 /* ---------------------------------------------------------- lab plug-in */
 if(typeof window==='undefined')return;
 const G=window;
 (window.fortLabPlugins=window.fortLabPlugins||[]).push(function(ctx){
  const {F,T,world,scene,fx}=ctx,box=document.getElementById('wave');
  // Alone, the siege runs here. In a shared world it runs on the server: this page draws what the server sends,
  // tells it about shots, and takes the blows the server says this player took.
  const net=()=>{const n=ctx.lab.net;return n&&n.code&&n.state!=='local'&&n.state!=='failed'?n:null;};
  let remote=null,remoteAt=0;
  const siege=create({F,world,groundAt:ctx.groundAt,seed:world.seed^0x51E6E,send:ctx.send,
   players:()=>[{id:'me',x:ctx.pos.x,y:ctx.pos.y-1.75,z:ctx.pos.z}],
   onHurt:(id,dmg)=>ctx.hurt?.(dmg,'siege'),
   obstacles:ctx.hostSolids?(x,z,r)=>ctx.hostSolids(x,z,r).map(b=>b.box):null,
   onChange:(what,a)=>news(what,a)});
  function news(what,a){
   const s=view();
   if(what==='wave')ctx.status('Wave '+s.wave+' is coming');else if(what==='cleared')ctx.status('Wave beaten. Repair while you can');
   else if(what==='won')ctx.status('The fort held!');else if(what==='lost')ctx.status('The banner has fallen');
   else if(what==='kill'&&a)fx.puff(a.x,a.y+1,a.z,.9,'wood');
   else if(what==='banner'){const b=world.pieces.get(s.banner);if(b){const c=F.cellCentre(b,2);fx.chips(c[0],c[1],c[2],0,1,0,'wood',4);}}
   if(what==='swing'||what==='kill'||what==='plant')ctx.sound?.('siege-'+what,a?[a.x,a.y+1,a.z]:[ctx.pos.x,ctx.pos.y,ctx.pos.z],{kind:a?.kind});
  }
  const view=()=>net()&&remote?remote:siege.state;
  // The server's messages (fort-net.js passes on the types it does not handle itself).
  let hooked=false;function hook(){const n=ctx.lab.net;if(hooked||!n?.on)return;hooked=true;
   n.on('siege',m=>{remote=unwire(m.s);remoteAt=ctx.clock;});
   n.on('siegeNews',m=>news(m.what));
   n.on('hurt',m=>ctx.hurt?.(m.dmg,'siege'));}
  // Bullets and blasts reach the attackers too.
  ctx.addTarget((o,d,range)=>{
   const shared=net(),list=view().attackers,h=hitRayOn(list,o,d,range);
   return h&&{t:h.t,point:h.point,hit(dmg){fx.chips(h.point[0],h.point[1],h.point[2],-d[0],.3,-d[2],'wood',5);ctx.sound?.('siege-hit',h.point,{});
    if(shared)shared.post({action:'siegeHit',o,d,weapon:'rifle'}).catch(()=>{});else siege.hurt(h.attacker,h.head?dmg*2:dmg);}};});
  ctx.onEvent(e=>{if(e.t==='blast'&&!net())siege.blastAt(e.origin,e.r||1);});
  ctx.onTick(dt=>{hook();if(!net())siege.tick(dt);});
  // Drawing: walking figures, eased towards the server's positions when shared.
  const COLOR={raider:0x7a2f2a,ram:0x3d3a36,sapper:0xb8762a},figures=new Map();
  ctx.onDraw(dt=>{
   const s=view(),seen=new Set(),shared=!!net();
   for(const a of s.attackers){if(a.hp<=0)continue;seen.add(a.id);let f=figures.get(a.id);
    if(!f){f=G.createFortFigure?G.createFortFigure(T,{kind:a.kind,color:COLOR[a.kind],skin:a.id}):null;if(!f)continue;f.object.position.set(a.x,a.y,a.z);f.last=[a.x,a.z];scene.add(f.object);figures.set(a.id,f);}
    const o=f.object.position,k=shared?Math.min(1,dt*10):1;o.x+=(a.x-o.x)*k;o.z+=(a.z-o.z)*k;o.y=ctx.groundAt(o.x,o.z);
    const speed=Math.hypot(o.x-f.last[0],o.z-f.last[1])/Math.max(dt,1e-3);f.last[0]=o.x;f.last[1]=o.z;
    f.object.rotation.y=Math.atan2(a.dx,a.dz);f.update(dt,{speed,state:a.state,cool:a.cool});
    if(a.state==='fuse'&&a.target&&Math.floor((a.fuse||0)*8)%2===0)fx.trail(a.target[0],a.target[1]+.2,a.target[2]);}
   for(const [id,f] of figures)if(!seen.has(id)){scene.remove(f.object);f.dispose();figures.delete(id);}
   if(shared&&remote&&ctx.clock-remoteAt>3&&remote.phase!=='idle')remote={...remote,attackers:[]};
   if(s.phase==='idle'){box.style.display='none';return;}
   box.style.display='block';const alive=s.attackers.filter(a=>a.hp>0).length,hp=Math.round(s.bannerHp/s.bannerMax*100);
   box.textContent=s.phase==='won'?`The fort held · ${s.killed} attackers beaten`:s.phase==='lost'?`The banner fell on wave ${s.wave} of ${s.waves}`:
    s.phase==='rest'?`Wave ${s.wave+1} of ${s.waves} in ${Math.ceil(s.timer)} s · banner ${hp}%`:`Wave ${s.wave} of ${s.waves} · ${alive} attackers · banner ${hp}%`;
  });
  const WHY={nobanner:'Place a banner first (Build → Banner)',farbanner:'Stand near your banner to start a siege'};
  function begin(){
   if(!world.banners.size){const p=ctx.pos,q=F.snap('banner',0,p.x,ctx.groundAt(p.x,p.z),p.z-2);ctx.send({t:'place',type:'banner',mat:'wood',x:q.x,y:q.y,z:q.z,rot:0,filled:true});}
   const shared=net();
   if(shared){
    // The banner may still be on its way to the server: try again a moment later if it has not arrived.
    const ask=(again)=>shared.post({action:'siege',cmd:'start'}).then(r=>{if(r.ok)ctx.status('Hold the banner. Everyone here is in it');else if(again&&r.why==='nobanner')setTimeout(()=>ask(false),700);else ctx.status(WHY[r.why]||r.why);}).catch(e=>ctx.status(e.message));
    ask(true);ctx.renderBar();return;}
   // Alone: the nearest banner is the one to hold.
   let best=0,bd=Infinity;for(const id of world.banners){const p=world.pieces.get(id);if(!p)continue;const b=F.pieceBox(p),d=Math.hypot((b[0]+b[3])/2-ctx.pos.x,(b[2]+b[5])/2-ctx.pos.z);if(d<bd){bd=d;best=id;}}
   if(siege.start(best))ctx.status('Hold the banner');else ctx.status(WHY.nobanner);ctx.renderBar();
  }
  function stop(){const shared=net();if(shared)shared.post({action:'siege',cmd:'stop'}).catch(()=>{});else siege.stop();}
  ctx.addTool({id:'siege',label:'Siege',hint:'Siege: waves of attackers come for your banner, and for you if they see you. Shoot them, repair between waves.',
   options:()=>{const s=view();return [{label:s.phase==='idle'||s.result?'Start a siege':'Restart',pick:begin},{label:'Call it off',pick:stop}];},
   press(){const s=view();if(s.phase==='idle'||s.result)begin();else{const r=ctx.aimRay();ctx.shoot(r.o,r.d,34);}}});
  ctx.lab.siege=siege;Object.defineProperty(ctx.lab,'siegeView',{get:view,configurable:true});
  if(ctx.Q.get('siege')==='1')setTimeout(begin,600);
 });
})(typeof window!=='undefined'?window:globalThis);
