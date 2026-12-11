'use strict';
/*
 * Match objectives for the open match in the night district (battle-arena.js).
 *
 * One short objective at a time, rotating every few minutes, each with a reward in cash (EdenWallet) and loot:
 *  - HOLD:          a zone before a landmark (a ring on the ground and a beam you see across the map). Stand in it with
 *                   no enemy inside for `need` seconds. Rivals come to take it; if they hold it long enough first, it fails.
 *  - SUPPLY DROP:   a crate falls under a parachute at a random clear spot, its smoke beam up the sky. First to reach and
 *                   open it wins; a rival who gets there first takes it (and the loot lies there for whoever kills him).
 *  - BRING IT DOWN: a named landmark is marked; take it apart with rockets, charges and grenades (counted from the
 *                   breaker's own inspect data: strikes, or the share of cells gone). Rivals guard it.
 * Time running out fails any of them. Everything is local to this page (the match is offline); nothing is sent anywhere.
 *
 * battle-arena.js builds it with createMatchObjectives(ctx) and calls update(dt), steer(bot, pos) from the bot brain,
 * opened(chest, by) when a crate is opened, reset() on a new match and clear() when the match is cleared.
 * Debug handle: window.matchObjectives (.state(), .force(kind, opts), .land(), .skip(seconds), .complete(), .fail()).
 *
 * Cost: at most five draws (ring, beam, canopy, its lines, and the crate itself), DOM touched four times a second,
 * one breaker.inspect() a second while a landmark is marked.
 */
(function(root){
 const TAU=Math.PI*2,rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const FIRST=40,GAP=45;
 const KINDS={
  hold:{label:'HOLD',color:0x7fe3ff,css:'#7fe3ff',time:120,need:30,r:6,cash:600,score:25,reward:'$600 · GRENADES · ARMOR'},
  supply:{label:'SUPPLY DROP',color:0xffd27a,css:'#ffd27a',time:100,cash:400,score:20,reward:'$400 · RARE GUN · GRENADES'},
  bringdown:{label:'BRING IT DOWN',color:0xff5a4a,css:'#ff6a5a',time:200,cash:1500,score:40,reward:'$1,500 · ROCKETS'}
 };
 const ORDER=['hold','supply','bringdown'];
 // The breaker's building comes down at 10 strikes; a building that has lost this share of its cells is down too.
 const STRIKES=10,LOST=.45;

 function createMatchObjectives(ctx){
  const {T}=ctx;
  let cur=null,nextAt=FIRST,turn=0,order=ORDER.slice().sort(()=>Math.random()-.5),lastUi=-1,mats=null,el=null,history=[];
  const now=()=>ctx.clock;
  const fmt=n=>window.EdenWallet?.format?.(n)||'$'+n;
  const landmark=id=>ctx.layout.landmarks.find(l=>l.id===id);
  const dist2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const enemies=()=>ctx.bots.filter(b=>b.alive&&!b.hall&&!b.frozen);
  const noHit=g=>{g.traverse(n=>{n.userData.noHit=true;n.raycast=()=>{};n.castShadow=false;n.receiveShadow=false;});return g;};

  /* ------------------------------------------------------------------ visuals */
  function materials(){
   if(mats)return mats;const M=ctx.materials();
   const add=(map,color,opacity,side=T.FrontSide)=>new T.MeshBasicMaterial({map,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,side,fog:false});
   mats={add,M};return mats;
  }
  // A ring on the ground and a beam up the sky: two draws.
  function marker(pos,r,color,height=60){
   const {add,M}=materials(),g=new T.Group();g.position.set(pos.x,ctx.groundY(pos.x,pos.z)+.05,pos.z);
   const ring=new T.Mesh(new T.PlaneGeometry(r*2.2,r*2.2),add(M.ring,color,.85));ring.rotation.x=-Math.PI/2;ring.renderOrder=2;g.add(ring);
   // The beam is a card turned to the camera every frame (as the loot beams are), so it reads the same from every side.
   const beam=new T.Mesh(new T.PlaneGeometry(Math.min(3.2,r*.5),height),add(M.beam,color,.5,T.DoubleSide));beam.position.y=height/2;beam.frustumCulled=false;g.add(beam);
   g.userData.ring=ring;g.userData.beam=beam;ctx.root.add(noHit(g));return g;
  }
  // The parachute: a canopy and its lines (two draws), hung over the crate while it falls.
  function parachute(){
   const g=new T.Group(),canopy=new T.Mesh(new T.SphereGeometry(1.7,14,6,0,TAU,0,Math.PI*.42),new T.MeshStandardMaterial({color:0xd8462e,roughness:.85,side:T.DoubleSide,emissive:0x3a0d06}));canopy.position.y=3.2;canopy.scale.y=.7;g.add(canopy);
   const pts=[];for(let i=0;i<8;i++){const a=i/8*TAU;pts.push(0,.55,0,Math.cos(a)*1.35,3.2+.25,Math.sin(a)*1.35);}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0xcfc7b8,transparent:true,opacity:.7})));
   return noHit(g);
  }
  // Markers and the parachute own their geometry and materials (the textures are the match's, and stay).
  function dispose(g){if(!g)return;g.parent?.remove(g);g.traverse(n=>{n.geometry?.dispose?.();for(const m of [].concat(n.material||[]))m.dispose?.();});}

  /* ------------------------------------------------------------------ HUD */
  function ui(){
   if(el)return el;const host=ctx.hudHost||document.body;
   el=document.createElement('div');el.id='match-objective';el.setAttribute('aria-live','polite');
   el.innerHTML=`<div class="mo-card" hidden><div class="mo-head"><small class="mo-kicker"></small><b class="mo-time"></b></div><strong class="mo-title"></strong>
    <div class="mo-bar"><i class="mo-you"></i><i class="mo-them"></i></div><div class="mo-line"><span class="mo-status"></span><span class="mo-dir"><i class="mo-arrow" aria-hidden="true"></i><em class="mo-dist"></em></span></div>
    <div class="mo-reward"></div></div>
    <div class="mo-banner" role="status"><small></small><strong></strong><span></span></div><div class="mo-flash" aria-hidden="true"></div>`;
   host.appendChild(el);return el;
  }
  const q=s=>ui().querySelector(s);
  const text=(s,v)=>{const n=q(s),t=String(v);if(n.textContent!==t)n.textContent=t;};
  let bannerT=0;
  function banner(kind,kicker,title,line,css){
   const b=q('.mo-banner'),f=q('.mo-flash');b.dataset.kind=kind;f.dataset.kind=kind;b.style.setProperty('--mo',css||'#7fe3ff');f.style.setProperty('--mo',css||'#7fe3ff');
   b.querySelector('small').textContent=kicker;b.querySelector('strong').textContent=title;b.querySelector('span').textContent=line||'';
   for(const n of [b,f]){n.classList.remove('show');void n.offsetWidth;n.classList.add('show');}
   clearTimeout(bannerT);bannerT=setTimeout(()=>{b.classList.remove('show');},kind==='win'?3600:2800);
  }
  function drawUi(){
   const card=q('.mo-card');
   if(!cur){if(!card.hidden)card.hidden=true;return;}
   if(card.hidden)card.hidden=false;const K=KINDS[cur.kind];card.style.setProperty('--mo',K.css);card.dataset.kind=cur.kind;
   const left=Math.max(0,cur.until-now());text('.mo-kicker','OBJECTIVE · '+K.label);text('.mo-time',`${Math.floor(left/60)}:${String(Math.floor(left)%60).padStart(2,'0')}`);
   q('.mo-time').classList.toggle('low',left<15);
   text('.mo-title',cur.title);text('.mo-reward','REWARD · '+K.reward);
   let you=0,them=0,status='';
   if(cur.kind==='hold'){you=cur.mine/cur.need;them=cur.theirs/cur.need;status=cur.state==='holding'?`HOLDING · ${Math.ceil(cur.need-cur.mine)}s`:cur.state==='contested'?'CONTESTED · CLEAR THE ZONE':cur.state==='taking'?`${cur.taker} IS TAKING IT`:`GET IN THE RING · ${Math.ceil(cur.need)}s TO HOLD`;}
   else if(cur.kind==='supply'){you=cur.chest?.dropping?1-clamp((cur.chest.group.position.y-cur.chest.pos.y)/cur.drop,0,1):1;status=cur.chest?.dropping?'INBOUND · GET THERE FIRST':cur.racer?`${cur.racer} IS GOING FOR IT`:'LANDED · OPEN IT';}
   else{you=cur.progress;status=cur.progress>0?`${Math.round(cur.progress*100)}% DOWN · KEEP HITTING IT`:'ROCKETS, CHARGES, GRENADES';}
   q('.mo-you').style.width=(clamp(you,0,1)*100).toFixed(1)+'%';q('.mo-them').style.width=(clamp(them,0,1)*100).toFixed(1)+'%';
   q('.mo-card').classList.toggle('contested',cur.state==='contested'||cur.state==='taking');
   text('.mo-status',status);
   // Where it is: an arrow turned by the camera, and how far.
   const p=ctx.player?.alive?ctx.posOf(ctx.player):null;
   if(p&&cur.pos){const dx=cur.pos.x-p.x,dz=cur.pos.z-p.z,d=Math.hypot(dx,dz),f=ctx.camera.getWorldDirection(new T.Vector3());
    const a=Math.atan2(dx,-dz)-Math.atan2(f.x,-f.z);q('.mo-arrow').style.transform=`rotate(${a.toFixed(3)}rad)`;text('.mo-dist',d<(cur.r||3)?'HERE':Math.round(d)+' m');}
   else text('.mo-dist','');
  }

  /* ------------------------------------------------------------------ picking places */
  const near=()=>ctx.layout.landmarks.filter(l=>Math.hypot(l.x-ctx.CENTER.x,l.z-ctx.CENTER.z)<70);
  function clearSpot(x,z,r=1.6){const v=new T.Vector3();for(let i=0;i<9;i++){const a=i/8*TAU,k=i?r:0;v.set(x+Math.cos(a)*k,0,z+Math.sin(a)*k);if(ctx.blocked(v))return false;}const B=ctx.B;return x>B[0]+4&&x<B[1]-4&&z>B[2]+4&&z<B[3]-4;}
  function front(lm){return new T.Vector3(lm.x,0,lm.z+lm.d/2+6);}
  function supplySpot(){
   const p=ctx.player?.alive?ctx.posOf(ctx.player):ctx.CENTER,B=ctx.B;
   for(let i=0;i<120;i++){const x=rand(B[0]+8,B[1]-8),z=rand(B[2]+8,B[3]-8),d=Math.hypot(x-p.x,z-p.z);if(d<25||d>(i<80?75:120))continue;if(Math.hypot(x-ctx.CENTER.x,z-ctx.CENTER.z)>80)continue;if(clearSpot(x,z,2))return new T.Vector3(x,0,z);}
   const lm=pick(near());return front(lm);
  }
  function siteFor(){
   const b=ctx.breaker?.();if(!b)return null;let sites;try{sites=b.inspect().sites;}catch{return null;}
   const p=ctx.player?.alive?ctx.posOf(ctx.player):ctx.CENTER;
   const ok=sites.filter(s=>s.ready&&s.cells>0&&s.gone/s.cells<.12&&s.strikes<2&&landmark(s.id)).map(s=>({s,lm:landmark(s.id)})).filter(({lm})=>Math.hypot(lm.x-p.x,lm.z-p.z)<110);
   if(!ok.length)return null;ok.sort((a,b)=>Math.hypot(a.lm.x-p.x,a.lm.z-p.z)-Math.hypot(b.lm.x-p.x,b.lm.z-p.z));return pick(ok.slice(0,4));
  }

  /* ------------------------------------------------------------------ objectives */
  function begin(kind,opts={}){
   end(null);const K=KINDS[kind];if(!K)return false;
   const o={kind,started:now(),until:now()+(opts.time??K.time),state:'',contenders:[],pickAt:0};
   if(kind==='hold'){
    const lm=opts.landmark?landmark(opts.landmark):pick(near().filter(l=>{const f=front(l);return clearSpot(f.x,f.z,2);}).concat([]))||pick(near());
    o.lm=lm;o.pos=front(lm);o.r=K.r;o.need=opts.need??K.need;o.mine=0;o.theirs=0;o.title='HOLD '+lm.name.toUpperCase();o.mark=marker(o.pos,o.r,K.color,50);
   }else if(kind==='supply'){
    const at=opts.at?new T.Vector3(opts.at[0],0,opts.at[1]):supplySpot();o.pos=at;o.r=1.5;o.drop=48;
    const c=ctx.makeChest(at.x,at.z,rand(0,TAU));c.supply=true;c.objective=true;c.dropping=true;c.restockAt=Infinity;c.group.position.y=c.pos.y+o.drop;o.chest=c;
    o.chute=parachute();c.group.add(o.chute);o.mark=marker(at,1.4,K.color,70);o.mark.userData.ring.visible=false;
    o.title='SUPPLY DROP · '+nearestName(at);ctx.snd('supply-plane',null,.5);
   }else if(kind==='bringdown'){
    const pickd=opts.landmark?{lm:landmark(opts.landmark),s:null}:siteFor();if(!pickd?.lm)return false;
    o.lm=pickd.lm;o.site=o.lm.id;o.pos=new T.Vector3(o.lm.x,0,o.lm.z);o.r=Math.max(o.lm.w,o.lm.d)/2+1;o.progress=0;o.base=readSite(o.site);
    o.title='BRING DOWN '+o.lm.name.toUpperCase();o.mark=marker(o.pos,o.r,K.color,o.lm.h+40);
    // A demolition kit by its door: a launcher and rockets, so it can be done from a standing start.
    const f=front(o.lm);ctx.dropItem(ctx.rollItem({weapon:'rocket',variant:null}),f.x-1.2,f.z+2);ctx.dropItem(ctx.rollItem({ammo:'rocket'}),f.x+1.2,f.z+2);ctx.dropItem(ctx.rollItem({ammo:'rocket'}),f.x,f.z+2.8);
   }
   cur=o;ctx.snd('quest-new',null,.45);ctx.snd('vice-stinger-mission',null,.3,{optional:true});
   banner('new','NEW OBJECTIVE · '+K.label,o.title,(kind==='hold'?`HOLD IT ${o.need}s WITH NO ENEMY INSIDE`:kind==='supply'?'FIRST TO OPEN IT TAKES IT':'TOPPLE IT BEFORE TIME RUNS OUT')+' · '+K.reward,K.css);
   // The broadcast (announcer.js) already has lines for these two, keyed by the landmark's name.
   ctx.announce(kind==='hold'?'HOLD THE HILL · '+o.lm.name.toUpperCase():kind==='supply'?'SUPPLY DROP INBOUND · '+nearest(o.pos).name.toUpperCase():o.title);lastUi=-1;return true;
  }
  function nearest(p){let best=null,bd=1e9;for(const l of ctx.layout.landmarks){const d=Math.hypot(l.x-p.x,l.z-p.z);if(d<bd){bd=d;best=l;}}return best||{name:'the district'};}
  function nearestName(p){return 'BY '+nearest(p).name.toUpperCase();}
  function readSite(id){try{const s=ctx.breaker?.()?.inspect().sites.find(s=>s.id===id);return s?{strikes:s.strikes,gone:s.gone,cells:s.cells,ready:s.ready}:null;}catch{return null;}}
  function end(result,by){
   if(!cur)return;const o=cur;cur=null;nextAt=now()+GAP;
   dispose(o.mark);if(o.chute)dispose(o.chute);
   // An unopened crate goes when its objective does; an opened one stays a little while, then goes.
   if(o.chest){const c=o.chest;const gone=()=>{const i=ctx.chests.indexOf(c);if(i>=0)ctx.chests.splice(i,1);c.group.parent?.remove(c.group);};if(!c.open)gone();else setTimeout(gone,20000);}
   for(const b of o.contenders)if(b.objectiveLed){b.objectiveLed=false;if(b.state!=='fight'){b.goal=null;b.path=[];b.state='roam';}}
   if(result)history.push({kind:o.kind,result,by:by||null,t:+now().toFixed(1)});
   if(result==='win')reward(o);
   else if(result==='fail'){ctx.snd('vice-stinger-fail',null,.4,{optional:true});ctx.snd('power-down',null,.35);banner('fail','OBJECTIVE FAILED',o.title,by?`${by} GOT THERE FIRST`:'TIME RAN OUT');ctx.announce('OBJECTIVE FAILED');}
   lastUi=-1;drawUi();
  }
  // The big moment: cash, score, loot at your feet, a fanfare, a gold flash round the screen.
  function reward(o){
   const K=KINDS[o.kind],W=window.EdenWallet,pl=ctx.player;
   if(W)W.add(K.cash,'objective');if(pl){pl.score=(pl.score||0)+K.score;pl.objectives=(pl.objectives||0)+1;}
   const p=pl?.alive?ctx.posOf(pl):o.pos,items=[];
   if(o.kind==='hold')items.push({explosive:'frag'},'armor','medkit',{ammo:pick(['rifle','smg','shells'])});
   else if(o.kind==='supply'){const cls=pick(Object.keys(ctx.combat.variants||{}).filter(k=>k!=='c4'&&k!=='axe'&&(ctx.combat.variants[k]||[]).length));items.push(cls?{weapon:cls,variant:pick(ctx.combat.variants[cls]).id}:{weapon:'rifle'},{explosive:'frag'},{explosive:'frag'},'medkit');}
   else items.push({ammo:'rocket'},{ammo:'rocket'},{explosive:'frag'},'armor','medkit');
   for(const spec of items){const it=ctx.rollItem(spec);if(!it)continue;const a=rand(0,TAU),l=ctx.dropItem(it,p.x+Math.cos(a)*1.4,p.z+Math.sin(a)*1.4,new T.Vector3(Math.cos(a)*1.5,3.4,Math.sin(a)*1.5));if(l){l.y=(l.y||0)+.4;l.group.position.y=l.y;}}
   ctx.snd('quest-complete',null,.55);ctx.snd('cash',null,.4,{delay:.35});ctx.snd('vice-stinger-cash',null,.3,{delay:.2,optional:true});ctx.snd('crowd-cheer',null,.22,{delay:.6});
   ctx.hud()?.cash?.(`+${fmt(K.cash)} · OBJECTIVE`);
   banner('win','OBJECTIVE COMPLETE',o.title,`+${fmt(K.cash)} · +${K.score} SCORE · LOOT AT YOUR FEET`);ctx.announce('OBJECTIVE COMPLETE');
   ctx.onImpact?.(o.pos,.35);ctx.hud()?.update?.();
  }

  /* ------------------------------------------------------------------ per frame */
  let tick=0,siteTick=0;
  function update(dt){
   if(ctx.phase!=='live')return;
   if(!cur){if(now()>=nextAt&&ctx.player){const kind=order[turn++%order.length];if(!begin(kind))begin(order[turn++%order.length])||(nextAt=now()+10);}if(Math.floor(now()*4)!==lastUi){lastUi=Math.floor(now()*4);drawUi();}return;}
   const o=cur,t=now();
   // Beam and ring breathe.
   const pulse=.5+.5*Math.sin(t*3);if(o.mark){o.mark.userData.beam.material.opacity=.32+.2*pulse;o.mark.userData.ring.material.opacity=o.state==='contested'?.5+.5*Math.sin(t*12):.65+.25*pulse;o.mark.userData.ring.rotation.z+=dt*.25;const c=ctx.camera.position,bm=o.mark.userData.beam;bm.lookAt(c.x,o.mark.position.y+bm.position.y,c.z);}
   if(o.kind==='supply'){const c=o.chest;
    if(c.dropping){const g=c.group.position;g.y=Math.max(c.pos.y,g.y-dt*(g.y-c.pos.y>8?5.2:3.2));c.group.rotation.y+=dt*.5;c.group.rotation.z=Math.sin(t*1.7)*.06;
     if(g.y<=c.pos.y){c.dropping=false;c.group.rotation.z=0;o.landedAt=t;o.mark.userData.ring.visible=true;ctx.onImpact?.(c.pos,.6);ctx.snd('body-fall',c.pos,.8);ctx.announce('THE SUPPLY DROP HAS LANDED');}}
    else if(o.chute&&o.chute.parent){const k=clamp((t-o.landedAt)/1.2,0,1);o.chute.scale.set(1+k*.4,1-k*.95,1+k*.4);o.chute.position.x=k*1.5;if(k>=1){dispose(o.chute);o.chute=null;}}
    if(c.open&&cur===o)end('fail',ctx.nameOf(o.openedBy||{name:'A RIVAL'}));}
   tick+=dt;
   if(tick>=.25){const step=tick;tick=0;
    if(o.kind==='hold'){const p=ctx.player?.alive&&!ctx.player.soul?ctx.posOf(ctx.player):null,me=!!p&&dist2(p,o.pos)<o.r&&Math.abs(p.y-o.mark.position.y)<4;
     const them=enemies().filter(b=>dist2(b.root.position,o.pos)<o.r);
     if(me&&!them.length){o.mine+=step;o.state='holding';}
     else if(me){o.state='contested';}
     else if(them.length){o.theirs+=step*.75;o.state='taking';o.taker=them[0].name;}
     else o.state='';
     if(o.mine>=o.need){end('win');return;}
     if(o.theirs>=o.need){end('fail',o.taker);return;}}
    if(o.kind==='supply'&&!o.chest.dropping){const r=o.contenders.filter(b=>b.alive).sort((a,b)=>dist2(a.root.position,o.pos)-dist2(b.root.position,o.pos))[0];o.racer=r&&dist2(r.root.position,o.pos)<30?r.name:null;}}
   if(o.kind==='bringdown'){siteTick+=dt;if(siteTick>=1){siteTick=0;const s=readSite(o.site);
    if(s&&s.ready&&s.cells){if(o.base&&s.strikes+.01<o.base.strikes&&s.gone<o.base.gone){end('fail','THE REBOOT');return;}o.progress=clamp(Math.max(s.strikes/STRIKES,(s.gone/s.cells)/LOST),0,1);}
    if(o.progress>=.999){end('win');return;}}}
   if(t>o.until){end('fail');return;}
   // Pick the rivals who care: the three nearest who are not in a fight (then the nearest), every eight seconds.
   if(t>=o.pickAt){o.pickAt=t+8;const was=o.contenders;o.contenders=ctx.bots.filter(b=>b.alive&&!b.hall&&(b.kind||'rival')==='rival').sort((a,b)=>(a.state==='fight')-(b.state==='fight')||dist2(a.root.position,o.pos)-dist2(b.root.position,o.pos)).slice(0,o.kind==='bringdown'?2:3);for(const b of was)if(!o.contenders.includes(b))b.objectiveLed=false;}
   if(Math.floor(t*4)!==lastUi){lastUi=Math.floor(t*4);drawUi();}
  }
  // From the bot brain (rivals, when not fighting): send the contenders to the objective. True when it took the bot.
  function steer(b,p){
   const o=cur;if(!o||!o.contenders.includes(b))return false;
   const far=dist2(p,o.pos);if(far>140)return false;
   if(o.kind==='supply'){if(o.chest.open)return false;const g=o.chest.pos;if(b.goal!==g){b.goal=g;b.path=ctx.findPath(p,g);}b.state='loot';b.objectiveLed=true;return true;}
   // Hold and guard: a spot inside the ring (or round the marked building), a new one now and then.
   const r=o.kind==='hold'?o.r*.6:o.r+3;
   const inside=b.goal&&b.objectiveLed&&dist2(b.goal,o.pos)<r+1;
   if(!inside||(far<r+1&&Math.random()<.04)){
    let g=null;for(let i=0;i<6&&!g;i++){const a=rand(0,TAU),k=o.kind==='hold'?rand(0,r):r,v=new T.Vector3(o.pos.x+Math.cos(a)*k,0,o.pos.z+Math.sin(a)*k);if(!ctx.blocked(v))g=v;}
    if(g){b.goal=g;b.path=ctx.findPath(p,g);}}
   b.state='roam';b.objectiveLed=true;return true;
  }
  function opened(c,by){
   if(!cur||cur.kind!=='supply'||cur.chest!==c)return;cur.openedBy=by;
   if(by===ctx.player)end('win');else end('fail',ctx.nameOf(by));
  }
  function reset(){clear();nextAt=FIRST;turn=0;order=ORDER.slice().sort(()=>Math.random()-.5);history=[];}
  function clear(){if(cur){const o=cur;cur=null;dispose(o.mark);if(o.chute)dispose(o.chute);}if(el){q('.mo-card').hidden=true;q('.mo-banner').classList.remove('show');}}

  const api={update,steer,opened,reset,clear,enabled:true,
   active:()=>cur?.kind||null,
   state:()=>({kind:cur?.kind||null,title:cur?.title||null,state:cur?.state||'',left:cur?+(cur.until-now()).toFixed(1):null,next:cur?null:+(nextAt-now()).toFixed(1),
    pos:cur?.pos?[+cur.pos.x.toFixed(1),+cur.pos.z.toFixed(1)]:null,r:cur?.r||null,mine:cur?.mine!=null?+cur.mine.toFixed(2):null,theirs:cur?.theirs!=null?+cur.theirs.toFixed(2):null,need:cur?.need||null,
    progress:cur?.progress!=null?+cur.progress.toFixed(3):null,dropping:cur?.chest?!!cur.chest.dropping:null,chest:cur?.chest?[+cur.chest.pos.x.toFixed(2),+cur.chest.pos.z.toFixed(2)]:null,site:cur?.site||null,
    contenders:cur?cur.contenders.map(b=>b.name):[],contenderStates:cur?cur.contenders.map(b=>[b.state,b.alive,+dist2(b.root.position,cur.pos).toFixed(1),b.target?(b.target.name||'YOU'):null]):[],led:ctx.bots.filter(b=>b.objectiveLed).map(b=>b.name),history:history.slice(),
    card:el?{shown:!q('.mo-card').hidden,title:q('.mo-title').textContent,kicker:q('.mo-kicker').textContent,time:q('.mo-time').textContent,status:q('.mo-status').textContent,reward:q('.mo-reward').textContent,banner:q('.mo-banner').classList.contains('show')?q('.mo-banner strong').textContent+' · '+q('.mo-banner small').textContent:''}:null}),
   force:(kind,opts={})=>begin(kind,opts),
   land(){if(cur?.chest?.dropping)cur.chest.group.position.y=cur.chest.pos.y+.01;},
   skip(s=0){if(cur)cur.until-=s;else nextAt-=s;},
   complete(){if(cur)end('win');},fail(){if(cur)end('fail');}
  };
  root.matchObjectives=api;
  return api;
 }
 root.createMatchObjectives=createMatchObjectives;
})(window);
