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
 const KINDS={raider:{hp:60,speed:2.7,every:.8,strike:45,banner:2,weapon:'axe'},ram:{hp:170,speed:1.9,every:1.4,strike:120,banner:6,weapon:'ram'},sapper:{hp:45,speed:3.1,every:2.2,strike:0,banner:3,weapon:'c4'}};
 function create({F,world,send,groundAt=()=>0,seed=1,waves=5,rest=12,onChange=()=>{}}){
  const S={phase:'idle',wave:0,waves,timer:0,banner:0,bannerHp:100,bannerMax:100,attackers:[],killed:0,strikes:0,charges:0,clock:0,nextId:1,result:null};
  let ox=0,oz=0,fieldRev=-1,fieldAt=-9;const blocked=new Uint16Array(SIZE*SIZE),dist=new Float32Array(SIZE*SIZE);
  const cellOf=(x,z)=>{const i=Math.floor((x-ox)/STEP)+HALF,j=Math.floor((z-oz)/STEP)+HALF;return i<0||j<0||i>=SIZE||j>=SIZE?-1:i+j*SIZE;};
  const centre=c=>[(c%SIZE-HALF+.5)*STEP+ox,(Math.floor(c/SIZE)-HALF+.5)*STEP+oz];
  const bannerPiece=()=>world.pieces.get(S.banner)||null;
  function findBanner(){for(const id of world.banners){const p=world.pieces.get(id);if(p&&F.popcount(p.mask)){S.banner=id;return p;}}S.banner=0;return null;}
  // Which cells are blocked between knee and shoulder (attackers duck through a 1.5 m gap), and the price of
  // breaking through what blocks them.
  function scan(){
   blocked.fill(0);const b=bannerPiece();
   for(const p of world.pieces.values()){if(p===b)continue;const price=BREACH[p.mat];
    for(const q of F.colliders(world,p).boxes){const g=groundAt((q[0]+q[3])/2,(q[2]+q[5])/2);if(q[4]<g+.5||q[1]>=g+1.5)continue;
     const i0=Math.max(0,Math.floor((q[0]-ox-.2)/STEP)+HALF),i1=Math.min(SIZE-1,Math.floor((q[3]-ox+.2-1e-6)/STEP)+HALF),j0=Math.max(0,Math.floor((q[2]-oz-.2)/STEP)+HALF),j1=Math.min(SIZE-1,Math.floor((q[5]-oz+.2-1e-6)/STEP)+HALF);
     for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=i+j*SIZE;if(blocked[c]<price)blocked[c]=price;}}}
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
  function start(){
   const b=findBanner();if(!b)return false;const box=F.pieceBox(b);ox=Math.round((box[0]+box[3])/2);oz=Math.round((box[2]+box[5])/2);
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
   for(let n=S.attackers.length-1;n>=0;n--){const a=S.attackers[n],def=KINDS[a.kind];
    if(a.hp<=0){S.attackers.splice(n,1);continue;}
    a.cool-=dt;a.y=groundAt(a.x,a.z);
    if(a.state==='fuse'){a.fuse-=dt;if(a.fuse<=0){S.charges++;send({t:'blast',c:a.target,r:1.1,power:420,weapon:'c4'});blastAt(a.target,1.1,a);a.hp=0;onChange('charge',a);}continue;}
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
    if(d2<.36&&d2>1e-6&&p.state==='walk'&&q.state==='walk'){const d=Math.sqrt(d2),push=(.6-d)/2;p.x-=dx/d*push;p.z-=dz/d*push;q.x+=dx/d*push;q.z+=dz/d*push;}}
   if(!S.attackers.some(a=>a.hp>0)){S.attackers.length=0;if(S.wave>=S.waves){end('won');return;}S.phase='rest';S.timer=rest;onChange('cleared');}
  }
  // A bullet against the attackers: the nearest one whose body (a 0.35 m wide, 1.8 m tall column) the ray passes.
  function hitRay(o,d,range=200){
   let best=null;
   for(const a of S.attackers){if(a.hp<=0)continue;const px=a.x-o[0],pz=a.z-o[2],hl=d[0]*d[0]+d[2]*d[2];if(hl<1e-9)continue;
    const t=(px*d[0]+pz*d[2])/hl;if(t<0||t>range)continue;const cx=o[0]+d[0]*t-a.x,cz=o[2]+d[2]*t-a.z,y=o[1]+d[1]*t;
    if(cx*cx+cz*cz<=.35*.35&&y>=a.y-.05&&y<=a.y+1.85&&(!best||t<best.t))best={attacker:a,t,point:[o[0]+d[0]*t,y,o[2]+d[2]*t],head:y>a.y+1.5};}
   return best;
  }
  function blastAt(c,r,except=null){for(const a of S.attackers){if(a===except||a.hp<=0)continue;const dx=a.x-c[0],dy=a.y+.9-c[1],dz=a.z-c[2],d=Math.sqrt(dx*dx+dy*dy+dz*dz),reach=r*3.2;if(d<reach)hurt(a,220*(1-d/reach));}}
  return {state:S,start,stop,tick,hitRay,hurt,blastAt,kinds:KINDS,
   debug:{flow,dist:(x,z)=>{const c=cellOf(x,z);return c<0?Infinity:dist[c];},blocked:(x,z)=>{const c=cellOf(x,z);return c<0?0:blocked[c];}}};
 }
 const api={create,KINDS};
 root.FortSiege=api;
 if(typeof module!=='undefined'&&module.exports)module.exports=api;

 /* ---------------------------------------------------------- lab plug-in */
 if(typeof window==='undefined')return;
 (window.fortLabPlugins=window.fortLabPlugins||[]).push(function(ctx){
  const {F,T,world,scene,fx}=ctx,box=document.getElementById('wave');
  if(ctx.Q.get('room')){ctx.addTool({id:'siege',label:'Siege',hint:'Sieges run in single-player worlds for now.',press(){ctx.status('Sieges run in single-player worlds for now');}});return;}
  const COLOR={raider:0x7a2f2a,ram:0x3d3a36,sapper:0xb8762a},meshes=new Map(),body=new T.CapsuleGeometry(.3,1.1,4,10),ramGeo=new T.CylinderGeometry(.13,.13,1.5,8).rotateX(Math.PI/2),chargeGeo=new T.BoxGeometry(.3,.22,.2);
  const siege=create({F,world,groundAt:ctx.groundAt,seed:world.seed^0x51E6E,send:ctx.send,onChange(what,a,h){
   if(what==='wave')ctx.status('Wave '+siege.state.wave+' is coming');else if(what==='cleared')ctx.status('Wave beaten. Repair while you can');
   else if(what==='won')ctx.status('The fort held!');else if(what==='lost')ctx.status('The banner has fallen');
   else if(what==='kill')fx.puff(a.x,a.y+1,a.z,.9,'wood');else if(what==='banner'){const b=world.pieces.get(siege.state.banner);if(b){const c=F.cellCentre(b,2);fx.chips(c[0],c[1],c[2],0,1,0,'wood',4);}}}});
  // Bullets and blasts reach the attackers too.
  ctx.addTarget((o,d,range)=>{const h=siege.hitRay(o,d,range);return h&&{t:h.t,point:h.point,hit(dmg){siege.hurt(h.attacker,h.head?dmg*2:dmg);fx.chips(h.point[0],h.point[1],h.point[2],-d[0],.3,-d[2],'wood',5);}};});
  ctx.onEvent(e=>{if(e.t==='blast')siege.blastAt(e.origin,e.r||1);});
  ctx.onTick(dt=>siege.tick(dt));
  ctx.onDraw(()=>{
   const s=siege.state,seen=new Set();
   for(const a of s.attackers){if(a.hp<=0)continue;seen.add(a.id);let m=meshes.get(a.id);
    if(!m){m=new T.Mesh(body,new T.MeshLambertMaterial({color:COLOR[a.kind]}));if(a.kind==='ram'){const r=new T.Mesh(ramGeo,new T.MeshLambertMaterial({color:0x6b4a2c}));r.position.set(0,.1,.55);m.add(r);}
     if(a.kind==='sapper'){const c=new T.Mesh(chargeGeo,new T.MeshLambertMaterial({color:0xc9c2a5}));c.position.set(0,.2,.36);m.add(c);}scene.add(m);meshes.set(a.id,m);}
    const swing=a.state==='attack'?Math.max(0,a.cool)*.25:0;m.position.set(a.x-a.dx*swing,a.y+.85,a.z-a.dz*swing);m.rotation.y=Math.atan2(a.dx,a.dz);
    if(a.state==='fuse'&&Math.floor(a.fuse*8)%2===0)fx.trail(a.target[0],a.target[1]+.2,a.target[2]);}
   for(const [id,m] of meshes)if(!seen.has(id)){scene.remove(m);m.material.dispose();meshes.delete(id);}
   if(s.phase==='idle'){box.style.display='none';return;}
   box.style.display='block';const alive=s.attackers.filter(a=>a.hp>0).length,hp=Math.round(s.bannerHp/s.bannerMax*100);
   box.textContent=s.phase==='won'?`The fort held · ${s.killed} attackers beaten`:s.phase==='lost'?`The banner fell on wave ${s.wave} of ${s.waves}`:
    s.phase==='rest'?`Wave ${s.wave+1} of ${s.waves} in ${Math.ceil(s.timer)} s · banner ${hp}%`:`Wave ${s.wave} of ${s.waves} · ${alive} attackers · banner ${hp}%`;
  });
  function begin(){
   if(!world.banners.size){const p=ctx.pos,q=F.snap('banner',0,p.x,ctx.groundAt(p.x,p.z),p.z-2);ctx.send({t:'place',type:'banner',mat:'wood',x:q.x,y:q.y,z:q.z,rot:0,filled:true});}
   if(siege.start())ctx.status('Hold the banner');else ctx.status('Place a banner first (Build → Banner)');ctx.renderBar();
  }
  ctx.addTool({id:'siege',label:'Siege',hint:'Siege: waves of attackers come for your banner. Shoot them, repair between waves.',
   options:()=>[{label:siege.state.phase==='idle'||siege.state.result?'Start a siege':'Restart',pick:begin},{label:'Call it off',pick(){siege.stop();}}],
   press(){if(siege.state.phase==='idle'||siege.state.result)begin();else{const r=ctx.aimRay();ctx.shoot(r.o,r.d,34);}}});
  ctx.lab.siege=siege;
  if(ctx.Q.get('siege')==='1')setTimeout(begin,600);
 });
})(typeof window!=='undefined'?window:globalThis);
