'use strict';
/*
 * BREAK THY RULE: ARENA (offline prototype)
 * Loaded as battle-arena.js; arena.js is the online PvP sword-and-crossbow arena.
 *
 * 8 combatants (the player + 7 test bots) spawn on a ring around The Commons, a clearing in the
 * middle of a Beyond Eden where it is always night. The centre holds chests with armour (pieces from the collection),
 * heals and C4; guns there are rare (pistol ~8%, SMG ~3%). Real weapons lie around the landmarks:
 * the Hotel holds the sniper, the Observatory the rifle, the Temple the SMG and pump, the Playhouse
 * pistols and C4. Night closes in from the edges in phases; standing in the dark drains health.
 *
 * Host hooks (app.js): createBattleArena({T,scene,camera,combat,garden,layout,requestDraw,placePlayer,
 *                                  setNight,canUse,onExit,openShop})
 */
(function(root){
 const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a);
 const pick=a=>a[Math.random()*a.length|0];
 const EYE=1.62,PLAYER_EYE=1.75;

 // Loot tables. Weights are relative. Guns in the centre are deliberately rare.
 // The dead city: you start with a torch and your fists. Two guns lie somewhere in it, and a chest holds one now and then.
 const DEAD_TABLE=[[5,'bandage'],[2,'medkit'],[2.4,'armor'],[.9,{weapon:'pistol'}],[.35,{weapon:'pump'}]];
 const CENTER_TABLE=[
  [30,'armor'],[18,'bandage'],[10,'medkit'],[14,'c4'],[24,{explosive:'frag'}],[8,'ammo'],
  [8,{weapon:'pistol'}],[3,{weapon:'smg'}],[9,'nothing']
 ];
 const AMMO_FOR={pistol:['pistol',24],smg:['smg',60],rifle:['rifle',60],sniper:['sniper',10],pump:['shells',12],rocket:['rocket',2]};
 const AMMO_LABEL={pistol:'9MM',smg:'.45 ACP',rifle:'7.62',sniper:'.308',shells:'12GA',rocket:'ROCKET'};
 const RARITY={common:0xe9e6dc,uncommon:0x7fd18b,rare:0x64a8ff,epic:0xc183ff};
 const GUN_RARITY={pistol:'uncommon',pump:'uncommon',smg:'rare',rifle:'rare',sniper:'epic',rocket:'epic'};
 // Landmark loot: guaranteed racks + random floor spots. Every landmark has grenades.
 const LANDMARK_LOOT={
  hotel:[{weapon:'sniper'},{explosive:'frag'},{ammo:'sniper'},{ammo:'sniper'},'armor','medkit'],
  observatory:[{weapon:'rifle'},{explosive:'frag'},{ammo:'rifle'},{ammo:'rifle'},'armor','bandage'],
  temple:[{weapon:'smg'},{explosive:'frag'},{weapon:'pump'},{ammo:'smg'},{ammo:'shells'},'bandage'],
  playhouse:[{weapon:'pistol'},{explosive:'frag'},{weapon:'pistol'},{ammo:'pistol'},'c4','c4','armor'],
  gardens:[{weapon:'pump'},{explosive:'frag'},{weapon:'rifle'},{ammo:'shells'},{ammo:'rifle'},'medkit','armor']
 };
 // The night closes in slowly: about seven minutes from the first wait to full dark, and the dark only nibbles at first.
 // Recharging shields over 100 health: the player's matches a full health bar, the bots' is half that.
 const SHIELD_PLAYER=100,SHIELD_BOT=50,SHIELD_DELAY=4;
 // Power: every kill makes you stronger (+12% damage and +10 shield a level, up to 8). From level 3 you glow red for
 // everyone (an aura, and a pulsing dot on every map) and bots hunt you first. Whoever kills you takes all of it.
 const POWER_MAX=8,POWER_GLOW=3,POWER_DMG=.12,POWER_SHIELD=10;
 // The forever match: no rounds and no night zone. Dying puts you back in after a few seconds; kills, headshots and
 // pages add to your score; weapon pads and chests restock. The one objective is finding the lost pages.
 const RESPAWN_PLAYER=3,SPAWN_PROTECT=4,ARRIVE_PROTECT=8,PAD_RESTOCK=30,ROCKET_RESTOCK=90,CHEST_RESTOCK=60;
 const POINTS={kill:10,head:3,page:15,ceremony:50,finisher:8};
 // The eight lost pages are the heart of the match. They always lie somewhere in the district; whoever carries the
 // most is pinged to everyone every PING_EVERY seconds; a dropped page left alone PAGE_RESET seconds (or one nobody
 // collects for PAGE_SHUFFLE) goes back to a page spot. The Moon Temple only takes pages at night; when all eight
 // are in, whoever delivered most wins the ceremony and the pages scatter again.
 // PAGE_COUNT pages in the temple hold the ceremony; PAGE_TOTAL lie about the district, so there are always more than you need.
 const PAGE_COUNT=8,PAGE_TOTAL=20,PAGE_RESET=120,PAGE_SHUFFLE=120,PING_EVERY=20,PING_SHOW=8,SOUL_TIME=9;
 // Day and night (seconds): night brings the Attendant and opens the temple.
 // The Watcher: drawn to the pages. He hunts whoever carries them (a hit makes them drop everything), picks up
 // pages that have been moved and carries them back to where they belong, and otherwise walks between the page spots.
 // Slower by day, faster and far more dangerous at night; he cannot reach the rooftops.
 const WATCHER={day:2.4,night:3.7,carry:3,hitDay:22,hitNight:55,every:1.4,hunt:60};
 const CYCLE={day:180,dusk:20,night:120,dawn:20},NIGHT_MAX=1,ATTENDANT={speed:3.9,hit:55,every:1.4,stun:150,stunFor:8};
 // The rocket launcher (JERICHO) lies at random spots on the map (see the pads in start);
 // bots never carry or pick one up (see botWants).
 const STREAKS={2:'DOUBLE KILL',3:'TRIPLE KILL',4:'OVERKILL'},SPREES={5:'KILLING SPREE',10:'RAMPAGE',15:'UNTOUCHABLE'};
 const ZONE_PHASES=[{wait:70,shrink:60,r:52,dps:1},{wait:50,shrink:50,r:32,dps:2},{wait:40,shrink:40,r:16,dps:4},{wait:30,shrink:36,r:6,dps:7},{wait:20,shrink:30,r:0,dps:12}];
 const BOT_NAMES=['ADAM','LILITH','SERAPH','JUBAL','NAAMAH','ENOCH','ZILLAH','TUBAL','ADAH','IRAD','METHUSA'];

 function armorFromGarment(item){
  const n=item.name.toLowerCase();
  if(/gloves|beanie|mask/.test(n))return null;
  const tier=/hoodie|jacket|thermal/.test(n)?{armor:70,rarity:'rare'}:/crewneck|longsleeve|crop/.test(n)?{armor:45,rarity:'uncommon'}:{armor:25,rarity:'common'};
  return {...tier,name:item.name,id:item.id,image:item.images?.[0],price:item.price};
 }

 function createArena(o){
  // The dead city (the Free World, open-world-apple.js hands in o.deadCity). The same match with other rules: nobody is
  // anybody's enemy until you fire a gun or lay a hand on one of the lodge. Then the city wakes (chaos) and comes for you
  // alone, until you have been quiet and out of sight for a while. Eight pages: five lie about, three are carried by the
  // Masons. The temple is locked; with all eight you break its door in. Without o.deadCity nothing here changes.
  const DEAD=o.deadCity||null,ALONE=!!DEAD?.alone/* Dementor Mad (open-world-hunt.js): nobody else, no guns, every page in the street */,DEAD_PAGES=8,DEAD_HELD=3;let chaosUntil=-1,wasChaos=false,ram=0,ramAt=-9,shutHint=-99;
  const chaos=()=>!!DEAD&&clock<chaosUntil;
  function arm(b,on){if(!on)b.model.motion?.hold?.(null);else if(!b.K?.unarmed)setBotWeapon(b,b.weapon);b.model.motion?.aimAt?.(null);}
  function sleepBot(b){b.alive=false;b.asleep=true;b.retire=false;b.respawnAt=Infinity;b.root.visible=false;b.target=null;b.goal=null;b.path=[];}
  function provoke(why='shot',secs=70){
   if(!DEAD||ALONE||!active||hall.state!=='idle'||!player?.alive)return false;const was=chaos();chaosUntil=Math.max(chaosUntil,clock+secs);if(was)return true;
   wasChaos=true;player.protectUntil=0;for(const b of bots){if(b.asleep){b.asleep=false;respawnBot(b);}else if(b.alive){b.retire=false;arm(b,true);b.goal=null;b.think=rand(.1,.9);b.aimT=1;}}
   DEAD.onChaos?.(why);return true;}
  function calmDown(quiet=false){chaosUntil=-1;if(!wasChaos)return;wasChaos=false;for(const b of bots){if(!b.alive)continue;b.state='roam';b.target=null;b.seen=null;b.goal=null;b.path=[];b.restUntil=0;arm(b,false);if(b.sleeper)b.retire=true;}if(!quiet)DEAD.onCalm?.();}
  // Calm: from one landmark's door to another at a slow walk, standing a while at each. Chaos: straight to you.
  function deadRoam(b,p){
   b.state='roam';if(chaos()){const q=player?.alive?posOf(player):null;
    // Three at a time come at you; the rest close the ring and wait their turn.
    if(q&&p.distanceTo(q)<(b.ring??=rand(6,10))&&los(eyeOf(b),eyeOf(player))){b.goal=null;b.path=[];b.heading=Math.atan2(q.x-p.x,q.z-p.z);return;}
    if(q&&(!b.goal||b.goal.distanceTo(q)>4)){b.goal=q.clone().setY(0);b.path=findPath(p,b.goal);}return;}
   const lead=b.kind==='order'&&b.leader?.alive&&b.leader!==b?b.leader:null;
   if(lead){const g=lead.root.position.clone().add(b.slot.clone().applyAxisAngle(new T.Vector3(0,1,0),lead.root.rotation.y));if(g.distanceTo(p)>1.3){b.goal=g;b.path=findPath(p,g);}else{b.path=[];b.heading=lead.root.rotation.y;}return;}
   if(b.goal&&p.distanceTo(b.goal)<2.5){b.goal=null;b.path=[];b.restUntil=clock+rand(5,16);}
   if(!b.goal&&clock>(b.restUntil||0))for(let i=0;i<8;i++){const lm=pick(layout.landmarks),g=new T.Vector3(lm.x+rand(-6,6),0,lm.z+lm.d/2+rand(3,8));if(!blocked(g)&&g.distanceTo(p)<75){b.goal=g;b.path=findPath(p,g);break;}}}
  // The Masons carry what does not lie about. dealt again with every new hunt, and after you have been taken.
  function dealToMasons(){let held=pages.filter(pg=>pg.state==='carried'&&pg.carrier?.kind==='mason').length;
   for(const b of bots){if(b.kind!=='mason'||!b.alive||held>=DEAD_HELD||pagesOf(b))continue;const pg=pick(pages.filter(x=>x.state==='home'));if(!pg)break;if(pg.loot)removeLoot(pg.loot);Object.assign(pg,{loot:null,state:'carried',carrier:b,since:clock});held++;}}
  const lockedDoor=d=>!!DEAD&&d.lm.id==='temple'&&!d.leaves.every(l=>l.gone);
  function ramDoor(){const n=pagesOf(player),q=posOf(player),d=doors.filter(lockedDoor).sort((a,b)=>Math.hypot(a.x-q.x,a.z-q.z)-Math.hypot(b.x-q.x,b.z-q.z))[0];
   if(!d||Math.hypot(d.x-q.x,d.z-q.z)>3.2)return false;if(n<DEAD_PAGES)return true;if(clock-ramAt<.55)return true;if(clock-ramAt>6)ram=0;ramAt=clock;ram++;
   if(ram>=4){smashDoor(d,new T.Vector3(0,0,-Math.sign(q.z-d.z)||1),8);ram=0;DEAD.onBreakIn?.();}
   else{snd('door-smash',new T.Vector3(d.x,1,d.z),.55);for(const l of d.leaves)l.v+=l.side*d.end*3;o.onImpact?.(new T.Vector3(d.x,1,d.z),.45);}return true;}
  function deadTemple(){
   const n=pagesOf(player),q=posOf(player),lm=layout.landmarks.find(l=>l.id==='temple');player.ramming=false;if(!player.alive)return;
   if(Math.abs(q.x-lm.x)<lm.w/2-.4&&Math.abs(q.z-lm.z)<lm.d/2-.5&&n>=DEAD_PAGES){
    for(const pg of pages)if(pg.carrier===player){pg.state='delivered';pg.carrier=null;}snd('page-deliver',null,.7);snd('holy-choir',null,.45);player.score=(player.score||0)+POINTS.ceremony;window.EdenWallet?.add?.(1500,'pages');hud.showCash?.();
    calmDown(true);DEAD.onHome?.();pages=[];scatterPages();for(const b of bots)if(b.kind==='mason'&&!b.alive)respawnBot(b);dealToMasons();return;}
   const d=doors.find(x=>lockedDoor(x)&&Math.hypot(x.x-q.x,x.z-q.z)<3.2);
   if(d){if(n>=DEAD_PAGES)player.ramming=true;else if(clock-shutHint>9){shutHint=clock;hud.note('THE MOON TEMPLE IS LOCKED',`${n} of ${DEAD_PAGES} pages`,'IT IS ONLY WORTH BREAKING INTO WITH ALL EIGHT');}}}
  // He has you (open-world-stalker.js, the third time): every page goes back into the city and you stand in the circle
  // of the lodge, in the pyramid. They look. Walk out through the gate and they let you.
  function taken(){
   if(!DEAD||!player)return false;calmDown(true);for(const pg of pages)if(pg.carrier===player)placePage(pg,pageSpot(pg.i));
   if(hall.state!=='idle'){release();hall.state='idle';}for(const b of bots)if((b.kind==='mason'||b.kind==='order')&&!b.alive){b.asleep=false;respawnBot(b);}dealToMasons();
   player.protectUntil=clock+5;bloodHit=0;combat.holster();gather('taken');const g=SOUL_SPOT();o.placePlayer(g.x,g.z,g.x,g.z-12);combat.syncLook();hud.update();return true;}
  function dressCarrier(b){const has=b.alive&&!b.hall&&pagesOf(b)>0;if(has&&!b.sheet){b.sheet=pageSheet(12,.3);b.sheet.position.set(.27,1.02,.2);b.sheet.rotation.set(-.25,.25,.12);b.sheet.traverse(n=>{n.userData.noHit=true;n.raycast=()=>{};});b.root.add(b.sheet);}if(b.sheet)b.sheet.visible=has;}
  const BOT_MELEE={botBash:{windup:.22,recover:1.1,reach:2.6,damage:45,tier:'heavy'},botChop:{windup:.35,recover:.75,reach:2.2,damage:44,tier:'heavy'}};
  const botMove=id=>window.EdenMelee?.move(id)||BOT_MELEE[id];
  const {T,scene,camera,combat,garden,layout}=o;
  const A=layout.arena,CENTER=new T.Vector3(A.x,0,A.z);
  const B=layout.bounds; // [minX,maxX,minZ,maxZ]
  let godMode=false,built=false,active=false,phase='idle',clock=0,countdown=0,ended=null,matchStart=0;
  let player=null,bots=[],chests=[],loot=[],feed=[],zone=null,hud=null,root=null,grid=null,finder=null;
  let pads=[],suspended=false,entering=false,savedArsenal=null;
  let doors=[],pages=[],pinged=null,pingAt=0,pingUntil=0,beacon=null,templeRing=null,round=1,bloodHit=0;
  const garments=(window.showroomCollection||[]).map(armorFromGarment).filter(Boolean);

  /* ---------------------------------------------------------------- helpers */
  // Ground heights are sampled once per 1 m cell (a full-scene raycast per bot per frame is far too slow).
  const groundCache=new Map();
  // A bot's feet: the highest floor no more than a step above where it stands now (so walking past a crate, a barrier or a
  // wall never lifts it onto the top in one frame), on a quarter-metre grid.
  const feetY=(x,z,from)=>{const k=(Math.round(x*4)*8192+Math.round(z*4))*64+Math.round((from+8)*2);let y=feetCache.get(k);if(y===undefined){try{y=combat.groundAt(x,z,from+.5)??0;}catch{y=0;}if(!Number.isFinite(y)||Math.abs(y)>6)y=0;if(feetCache.size>40000)feetCache.clear();feetCache.set(k,y);}return y;};
  const feetCache=new Map();
  const groundY=(x,z)=>{const k=Math.round(x)*4096+Math.round(z);let y=groundCache.get(k);if(y===undefined){try{y=combat.groundAt(Math.round(x),Math.round(z),DEAD?2.2:8)??0;}catch{y=0;}if(Math.abs(y)>6)y=0;groundCache.set(k,y);}return y;};
  // Line of sight against building footprints (analytic, 2D slab test). Buildings are taller than anyone.
  const walls=()=>garden.district?.walls||[];
  function segBlocked(a,b){
   const dx=b.x-a.x,dz=b.z-a.z;
   const W=walls();for(let i=0;i<W.length;i++){const x=W[i][0],z=W[i][1],w=W[i][2],d=W[i][3],minX=x-w/2,maxX=x+w/2,minZ=z-d/2,maxZ=z+d/2;let t0=0,t1=1;
    for(let k=0;k<2;k++){const p=k?a.z:a.x,dd=k?dz:dx,mn=k?minZ:minX,mx=k?maxZ:maxX;if(Math.abs(dd)<1e-9){if(p<mn||p>mx){t0=2;break;}}else{let u=(mn-p)/dd,v=(mx-p)/dd;if(u>v){const sw=u;u=v;v=sw;}t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)break;}}
    if(t0<=t1&&t0<1&&t1>0)return t0;}
   return null;
  }
  const blocked=p=>garden.district?.blocks(p)||false;
  const noLoot=p=>blocked(p)||!!window.NuAppleWorks?.covers(p.x,p.z);// nothing to pick up where the residents may build
  function los(a,b){return segBlocked(a,b)===null;}
  function weighted(table){const tot=table.reduce((s,[w])=>s+w,0);let r=Math.random()*tot;for(const [w,v] of table){if((r-=w)<0)return v;}return table[0][1];}
  function rollItem(spec){
   if(spec==='nothing')return null;
   if(spec==='armor'){const g=pick(garments);return g?{type:'armor',armor:g.armor,garment:g,rarity:g.rarity,label:g.name.toUpperCase()+' · '+g.armor+' ARMOR'}:null;}
   if(spec==='bandage')return {type:'heal',heal:'bandage',count:2,rarity:'common',label:'BANDAGES ×2'};
   if(spec==='medkit')return {type:'heal',heal:'medkit',count:1,rarity:'uncommon',label:'MEDKIT'};
   // The explosives slot: C4 (remote), or a frag grenade or pipe bomb (thrown, on a fuse); grenades turn up most.
   if(spec==='c4'||spec?.explosive!==undefined){const variant=spec==='c4'?pick([null,'frag','frag','frag','frag','pipe']):spec.explosive,count=variant==='frag'?3:variant?2:1;return {type:'c4',variant,count,rarity:variant==='frag'?'common':'uncommon',label:(variant&&combat.gunLabel?combat.gunLabel('c4',variant).split(' · ')[1]:'C4 CHARGE')+(count>1?' ×'+count:'')};}
   if(spec==='ammo'){const k=pick(Object.keys(AMMO_FOR));return rollItem({ammo:AMMO_FOR[k][0]});}
   if(spec.ammo){const [type,n]=Object.values(AMMO_FOR).find(([t])=>t===spec.ammo)||[spec.ammo,20];return {type:'ammo',ammo:type,count:n,rarity:'common',label:AMMO_LABEL[type]+' AMMO ×'+n};}
   if(spec.anyWeapon)return rollItem({weapon:pick(Object.keys(AMMO_FOR))});
   if(spec.weapon){const W=combat.weapons.find(w=>w.id===spec.weapon);
    // Any gun of the class can turn up: its own model or one of its variants, equally often.
    const pool=[null,...(combat.variants?.[spec.weapon]||[]).map(v=>v.id)],variant=spec.variant!==undefined?spec.variant:pick(pool);
    return {type:'weapon',weapon:spec.weapon,variant,loaded:W.mag,rarity:GUN_RARITY[spec.weapon]||'uncommon',label:combat.gunLabel?combat.gunLabel(spec.weapon,variant):W.name+' · '+W.kind};}
   return null;
  }

  /* ---------------------------------------------------------------- visuals */
  function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
  let MAT=null;
  function materials(){
   if(MAT)return MAT;
   const wood=canvasTex(256,128,(x,w,h)=>{x.fillStyle='#6b4527';x.fillRect(0,0,w,h);for(let i=0;i<70;i++){x.strokeStyle=`rgba(${Math.random()<.5?30:150},${Math.random()<.5?18:95},10,${rand(.08,.25)})`;x.lineWidth=rand(.5,2);x.beginPath();const y=Math.random()*h;x.moveTo(0,y);for(let k=0;k<=w;k+=16)x.lineTo(k,y+Math.sin(k*.05+i)*2);x.stroke();}for(let i=0;i<4;i++){x.fillStyle='rgba(20,12,6,.5)';x.fillRect(0,(i+1)*h/5,w,1.5);}});
   const ring=canvasTex(128,128,(x)=>{const g=x.createRadialGradient(64,64,30,64,64,62);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.75,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);});
   const beam=canvasTex(32,128,(x)=>{const g=x.createLinearGradient(0,128,0,0);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,128);const s=x.createLinearGradient(0,0,32,0);s.addColorStop(0,'rgba(0,0,0,1)');s.addColorStop(.5,'rgba(0,0,0,0)');s.addColorStop(1,'rgba(0,0,0,1)');x.globalCompositeOperation='destination-out';x.fillStyle=s;x.fillRect(0,0,32,128);});
   const phoneDoors=!!window.edenRenderProfile?.().mobile;
   MAT={
    wood:new T.MeshStandardMaterial({map:wood,roughness:.8}),
    // Beyond Eden's match doors: weathered boards (matrix-world.js 'planks'); the expedition page keeps the plain wood.
    ...(document.body?.classList.contains('expedition-entry')||!window.edenMatrix?{}:{door:(()=>{
     // Phones have no boards scan, so theirs are drawn; the scan is so dark that a computer's doors need a paler stain and
     // a breath of light of their own, or a shut pair at night is a black hole.
     const drawn=phoneDoors?canvasTex(256,256,(x,w,h)=>{for(let i=0;i<6;i++){const l=108+(i*37%5)*9,bx=i*w/6;x.fillStyle=`rgb(${l+18},${l-6},${l-28})`;x.fillRect(bx,0,w/6,h);for(let k=0;k<16;k++){x.strokeStyle=`rgba(${k%3?'30,20,12':'220,190,150'},${.08+(k*7%5)*.03})`;x.lineWidth=.6+(k*3%4)*.4;const gx=bx+3+((k*29+i*13)%36);x.beginPath();x.moveTo(gx,0);x.bezierCurveTo(gx+(k%5)-2,h*.3,gx-(k%4)+1,h*.7,gx,h);x.stroke();}x.fillStyle='rgba(14,9,6,.85)';x.fillRect(bx,0,2.5,h);x.fillStyle='rgba(255,225,185,.16)';x.fillRect(bx+2.5,0,1.5,h);}}):null;if(drawn)drawn.wrapS=drawn.wrapT=T.RepeatWrapping;
     const m=new T.MeshStandardMaterial(drawn?{map:drawn,color:0xc9b8a4,roughness:.85}:{color:0xb58d69,emissive:0x6e5440,emissiveIntensity:.012,roughness:.85});window.edenMatrix.patch(T,m,'planks');return m;})(),doorIron:new T.MeshStandardMaterial({color:0x232425,metalness:.7,roughness:.6})}),
    iron:new T.MeshStandardMaterial({color:0x2c2b28,metalness:.8,roughness:.45}),
    brass:new T.MeshStandardMaterial({color:0xb8913e,metalness:1,roughness:.3}),
    ring,beam,
    white:new T.MeshStandardMaterial({color:0xeeeeea,roughness:.6}),
    red:new T.MeshStandardMaterial({color:0xb4231c,roughness:.5}),
    gauze:new T.MeshStandardMaterial({color:0xe6dfcf,roughness:.95}),
    ammo:{pistol:0x6d6a3d,smg:0x4a5a6a,rifle:0x5b4a32,sniper:0x3e4a3a,shells:0x7a2c22}
   };
   return MAT;
  }
  function box(w,h,d,m,parent,x=0,y=0,z=0){const b=new T.Mesh(new T.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;parent.add(b);return b;}

  function makeChest(x,z,rot){
   const M=materials(),g=new T.Group(),y=groundY(x,z);g.position.set(x,y,z);g.rotation.y=rot;root.add(g);
   box(.92,.46,.56,M.wood,g,0,.23,0);
   for(const sx of [-.38,.38])box(.05,.48,.58,M.iron,g,sx,.24,0);
   const lidPivot=new T.Group();lidPivot.position.set(0,.46,-.28);g.add(lidPivot);
   const lid=new T.Mesh(new T.CylinderGeometry(.28,.28,.92,20,1,false,0,Math.PI),M.wood);lid.rotation.z=Math.PI/2;lid.position.set(0,0,.28);lid.castShadow=true;lidPivot.add(lid);
   for(const sx of [-.38,.38]){const band=new T.Mesh(new T.CylinderGeometry(.29,.29,.05,20,1,true,0,Math.PI),M.iron);band.rotation.copy(lid.rotation);band.position.set(sx,0,.28);lidPivot.add(band);}
   box(.08,.1,.03,M.brass,g,0,.4,.29);
   const glow=new T.Mesh(new T.PlaneGeometry(2.2,2.2),new T.MeshBasicMaterial({map:M.ring,color:0xffd27a,transparent:true,opacity:.2,depthWrite:false,blending:T.AdditiveBlending}));glow.rotation.x=-Math.PI/2;glow.position.y=.03;g.add(glow);
   g.traverse(n=>n.userData.noHit=false);
   // Body and lid each one draw per material (the lid still opens).
   if(window.mergeStatic){window.mergeStatic(T,g,{filter:m=>{for(let p=m;p;p=p.parent)if(p===lidPivot)return false;return true;}});window.mergeStatic(T,lidPivot);}
   // Distance detail (update): past 45 m only the wooden body, its iron bands and the wooden lid are drawn; the lock, the
   // lid's bands and the glow on the ground go (21 chests were 126 draw calls a frame).
   const detail=[];g.traverse(n=>{if(n.isMesh&&(n.material===M.brass||n.material===M.iron&&n.parent===lidPivot))detail.push(n);});
   const c={group:g,lidPivot,glow,detail,far:false,open:false,openT:0,pos:new T.Vector3(x,y,z)};chests.push(c);if(window.edenTwins){let i=0;g.traverse(n=>{if(n.isMesh)window.edenTwins.add('chest '+i++,n);});}window.edenMatrix?.form(T,g,{duration:1.4});return c;
  }

  // Guns out in the world (in bots' hands, on the ground): the first-person gun's steel, blued darker, with the studio
  // reflection turned well down so the scene lights it. What is left of the reflection is dimmed by place by the bake
  // (eden-baked-light.js), and the lamps and muzzle flashes put real highlights on it. One copy per source material.
  const worldSteel=new Map(),BLUED=new T.Color(.42,.45,.53);
  function worldGun(g){
   // In the world a gun is culled like anything else (the first-person copy it came from never is).
   g?.traverse(n=>{if(n.isMesh)n.frustumCulled=true;if(!n.isMesh||Array.isArray(n.material)||!n.material)return;const src=n.material;let m=worldSteel.get(src);
    if(!m){m=src.clone();m.onBeforeCompile=src.onBeforeCompile;m.customProgramCacheKey=src.customProgramCacheKey;
     if(m.metalness>.5){m.color.multiply(BLUED);m.envMapIntensity=src.envMapIntensity*.2;}else m.envMapIntensity=src.envMapIntensity*.45;
     worldSteel.set(src,m);}
    n.material=m;});
   return g;
  }
  // Squared distances for ground loot detail (ring / item / beam): phones keep the ring to 9 m, the item to 20 m and the beam to 34 m.
  const LOOT_LOD=window.edenRenderProfile?.().mobile?[81,400,1156]:[676,1600,12100];
  // A lost page is a real sheet of the World's Fairs book (eden-bag.js).
  // Diamond armour, for whoever found every page: on at every start, never dropped for others to take.
  function diamondOn(){const d=window.edenBag?.armour();if(d&&player){player.garment=d;player.armor=player.armorMax=d.armor;}}
  window.addEventListener('eden-armour',()=>{if(active&&player?.alive){diamondOn();hud?.update();}});
  function pageSheet(fair,h){return window.edenBag&&fair!=null?window.edenBag.sheet(T,fair,h):new T.Mesh(new T.PlaneGeometry(h/1.4,h),new T.MeshStandardMaterial({color:0xe0cfa2,roughness:.95,side:T.DoubleSide}));}
  function itemVisual(item){
   const M=materials(),g=new T.Group(),later=load=>{(g.userData.loads??=[]).push(load);};// a variant's model is fetched when somebody is near enough to see it
   if(item.type==='weapon'){const m=worldGun(combat.weaponModel(item.weapon,item.variant,worldGun,later));if(m){m.rotation.set(0,0,Math.PI/2);m.position.y=.05;const s=new T.Group();s.add(m);g.add(s);}else box(.5,.08,.12,M.iron,g);}
   else if(item.type==='armor'){const t=item.garment.image?new T.TextureLoader().load(item.garment.image,()=>o.requestDraw()):null;if(t)t.colorSpace=T.SRGBColorSpace;
    const fold=new T.Mesh(new T.BoxGeometry(.42,.07,.34),[M.white,M.white,new T.MeshStandardMaterial({map:t,color:t?0xffffff:0xdddddd,roughness:.9}),M.white,M.white,M.white]);fold.position.y=.04;fold.castShadow=true;g.add(fold);}
   else if(item.type==='heal'){if(item.heal==='medkit'){box(.34,.2,.24,M.white,g,0,.1,0);box(.2,.21,.06,M.red,g,0,.1,0);box(.06,.21,.2,M.red,g,0,.1,0);}else{for(const dx of [-.07,.07]){const r=new T.Mesh(new T.CylinderGeometry(.06,.06,.1,16),M.gauze);r.rotation.z=Math.PI/2;r.position.set(dx,.06,0);g.add(r);}}}
   else if(item.type==='ammo'){box(.26,.16,.16,new T.MeshStandardMaterial({color:M.ammo[item.ammo]||0x555555,roughness:.6}),g,0,.08,0);box(.27,.03,.17,M.iron,g,0,.17,0);}
   else if(item.type==='c4'){const m=combat.weaponModel('c4',item.variant,null,later);if(m){m.position.y=item.variant?.06:.04;if(item.variant)m.rotation.z=Math.PI/2;g.add(m);}}
   else if(item.type==='page'){const m=pageSheet(item.fair,.62);m.position.y=1.05;m.rotation.x=-.12;g.add(m);}
   const col=RARITY[item.rarity]||RARITY.common;
   const ring=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:M.ring,color:col,transparent:true,opacity:.6,depthWrite:false,blending:T.AdditiveBlending}));ring.rotation.x=-Math.PI/2;ring.position.y=.02;g.add(ring);
   const beam=new T.Mesh(new T.PlaneGeometry(.18,item.rarity==='epic'?3.2:item.rarity==='rare'?2.4:1.4),new T.MeshBasicMaterial({map:M.beam,color:col,transparent:true,opacity:.55,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));beam.position.y=beam.geometry.parameters.height/2;g.add(beam);
   g.userData.beam=beam;g.userData.ring=ring;g.traverse(n=>{n.userData.noHit=true;});
   return g;
  }
  function dropItem(item,x,z,vel=null){
   if(!item)return null;const g=itemVisual(item),y=groundY(x,z);g.position.set(x,y,z);root.add(g);if(active)window.edenMatrix?.form(T,g,{duration:1});
   const l={item,group:g,pos:new T.Vector3(x,y,z),vel:vel?vel.clone():null,phase:Math.random()*TAU,y};loot.push(l);return l;
  }
  function removeLoot(l){loot.splice(loot.indexOf(l),1);l.group.parent?.remove(l.group);}

  /* ---------------------------------------------------------------- night zone */
  function buildZone(){
   const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0}},
    vertexShader:'varying vec2 vUv;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`uniform float time;varying vec2 vUv;varying vec3 vW;
     float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
     float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
     void main(){float y=vUv.y;float s=n(vec2(vUv.x*60.,y*6.-time*.25))*.5+n(vec2(vUv.x*140.,y*14.-time*.6))*.25;
      float a=(1.-smoothstep(.05,1.,y))*(.55+s*.45);vec3 c=mix(vec3(.02,.04,.07),vec3(.09,.16,.22),s);
      float edge=smoothstep(.0,.03,y)*(1.-smoothstep(.0,.02,abs(y-.004)))*0.;gl_FragColor=vec4(c+edge,a*.86);}`});
   const wall=new T.Mesh(new T.CylinderGeometry(1,1,40,96,1,true),mat);wall.position.y=20;wall.renderOrder=3;wall.userData.noHit=true;wall.frustumCulled=false;
   const g=new T.Group();g.add(wall);root.add(g);
   return {group:g,wall,mat,center:CENTER.clone(),r:95,from:{c:CENTER.clone(),r:95},to:{c:CENTER.clone(),r:95},phase:-1,t:0,state:'wait'};
  }
  function nextZoneTarget(cur,r){
   // Final circles drift toward a random landmark so the end fight lands somewhere new.
   const lm=layout.landmarks[(Math.random()*layout.landmarks.length)|0];
   const want=new T.Vector3(lm.x,0,lm.z+lm.d/2+4);const dir=want.clone().sub(cur);const maxMove=Math.max(0,zone.r-r);
   if(dir.length()>maxMove)dir.setLength(maxMove*rand(.5,.95));return cur.clone().add(dir);
  }
  function updateZone(dt){
   if(phase!=='live'||!zone)return;
   const P=ZONE_PHASES[Math.max(0,zone.phase)];
   zone.t+=dt;
   if(zone.phase<0){zone.phase=0;zone.state='wait';zone.t=0;zone.to={c:nextZoneTarget(zone.center,ZONE_PHASES[0].r),r:ZONE_PHASES[0].r};zone.from={c:zone.center.clone(),r:zone.r};}
   const ph=ZONE_PHASES[zone.phase];
   if(zone.state==='wait'&&zone.t>=ph.wait){zone.state='shrink';zone.t=0;zone.from={c:zone.center.clone(),r:zone.r};announce('NIGHT IS CLOSING IN');}
   if(zone.state==='shrink'){const k=clamp(zone.t/ph.shrink,0,1),e=k*k*(3-2*k);zone.center.lerpVectors(zone.from.c,zone.to.c,e);zone.r=lerp(zone.from.r,zone.to.r,e);
    if(k>=1&&zone.phase<ZONE_PHASES.length-1){zone.phase++;zone.state='wait';zone.t=0;const n=ZONE_PHASES[zone.phase];zone.to={c:nextZoneTarget(zone.center,n.r),r:n.r};}}
   zone.wall.scale.set(Math.max(.01,zone.r),1,Math.max(.01,zone.r));zone.group.position.set(zone.center.x,groundY(zone.center.x,zone.center.z)-2,zone.center.z);zone.mat.uniforms.time.value=clock;
  }
  const outside=p=>zone?Math.hypot(p.x-zone.center.x,p.z-zone.center.z)-zone.r:-999;
  const zoneDps=()=>zone?ZONE_PHASES[Math.max(0,zone.phase)].dps:0;

  /* ---------------------------------------------------------------- combatants */
  function randomCharacter(){
   const s=window.GardenCharacterSchema,a={};
   if(s){for(const [k,v] of Object.entries(s.numbers||{}))a[k]=rand(v.min,v.max);for(const [k,v] of Object.entries(s.colors||{}))a[k]=pick(v.swatches||[v.default]);for(const [k,v] of Object.entries(s.choices||{}))a[k]=pick(Object.keys(v.options));}
   a.height=rand(165,192);a.weight=rand(60,92);a.eyewear='none';return a;
  }
  const ENEMY=()=>window.EdenEnemies,KIND=k=>ENEMY()?.KINDS[k]||{cash:100,points:10};
  function makeBot(i,pos,face,kind='rival'){
   const K=KIND(kind),look=kind!=='rival'&&ENEMY()?ENEMY().appearance(kind,randomCharacter()):randomCharacter();
   let model=null;try{model=window.GardenCharacter.create(T,look);}catch(e){model=window.GardenCharacter.create(T,{},true);}
   const r=new T.Group();r.add(model.root);r.position.copy(pos);r.rotation.y=face;root.add(r);
   model.root.traverse(n=>{n.castShadow=true;n.userData.noHit=true;});
   const hand=new T.Group();hand.position.set(-.2,1.28,.32);r.add(hand);
   const b={id:'bot'+i,name:BOT_NAMES[i%BOT_NAMES.length],bot:true,root:r,model,hand,hp:100,shield:SHIELD_BOT,shieldMax:SHIELD_BOT,dodgeT:0,lastFlinch:-9,bashT:0,armor:0,garment:null,alive:true,kills:0,
    weapons:{axe:{loaded:0}},weapon:'axe',reserve:{},heals:{bandage:0,medkit:0},
    state:'rush',target:null,goal:null,path:[],repath:0,think:rand(0,.3),fireT:0,reloadT:0,aimT:0,strafe:Math.random()<.5?1:-1,strafeT:0,stride:0,
    skill:rand(.42,.68),reaction:rand(.35,.7),seen:null,deathT:0,lastHurt:-9,heading:face,healT:0};
   b.kind=kind;b.K=K;b.team=K.team||null;if(K.names)b.name=K.names[i%K.names.length];if(K.skill)b.skill=rand(...K.skill);if(K.reaction)b.reaction=rand(...K.reaction);
   b.hpMax=K.hp||100;b.hp=b.hpMax;b.shieldMax=b.shield=K.shield??SHIELD_BOT;
   setBotWeapon(b,'axe');bots.push(b);formBot(b);return b;
  }
  function formBot(b){b.model.root.traverse(n=>{if(n.isMesh)for(const m of [].concat(n.material||[]))window.edenMatrix?.patch(T,m,'form');});window.edenMatrix?.form(T,b.root,{duration:1.5,cloud:true});}
  function setBotWeapon(b,id){
   // The gun is gripped in both hands and aimed (character-motion.js hold/aimAt); b.hand stays as the muzzle marker.
   b.weapon=id;b.shadowNear=null;b.hand.clear();const m=worldGun(combat.weaponModel(id));
   if(m){m.traverse(n=>{n.userData.noHit=true;n.castShadow=true;});if(b.model.motion?.hold)b.model.motion.hold(m,id);else{m.rotation.set(0,Math.PI,0);b.hand.add(m);}}
  }
  const W=id=>combat.weapons.find(w=>w.id===id);
  function botBestWeapon(b){const order=['sniper','rifle','smg','pump','pistol','axe'];for(const id of order){if(b.weapons[id]&&(id==='axe'||b.weapons[id].loaded>0||(b.reserve[W(id).ammo]||0)>0))return id;}return 'axe';}

  function combatants(){return [player,...bots].filter(c=>c&&c.alive);}
  function posOf(c){if(c.bot)return c.root.position;const p=o.playerAnchor?.()||camera.position;return new T.Vector3(p.x,p.y-PLAYER_EYE,p.z);}
  function eyeOf(c){const p=posOf(c);return new T.Vector3(p.x,p.y+(c.bot?EYE:PLAYER_EYE),p.z);}

  // Ray vs capsule (body) and sphere (head), analytic.
  function rayCapsule(o2,d,a,b,r){
   const ba=b.clone().sub(a),oa=o2.clone().sub(a);const baba=ba.dot(ba),bard=ba.dot(d),baoa=ba.dot(oa),rdoa=d.dot(oa),oaoa=oa.dot(oa);
   const A=baba-bard*bard,Bq=baba*rdoa-baoa*bard,C=baba*oaoa-baoa*baoa-r*r*baba,h=Bq*Bq-A*C;
   if(h>=0){const t=(-Bq-Math.sqrt(h))/A,y=baoa+t*bard;if(y>0&&y<baba&&t>0)return t;}
   for(const c of [a,b]){const oc=o2.clone().sub(c),bb=oc.dot(d),cc=oc.dot(oc)-r*r,hh=bb*bb-cc;if(hh>0){const t=-bb-Math.sqrt(hh);if(t>0)return t;}}
   return null;
  }
  const boneAt=(c,name)=>{const b=c.model.byName?.[name];return b?b.getWorldPosition(new T.Vector3()):null;};
  function downHit(c,origin,dir){
   const head=boneAt(c,'head'),chest=boneAt(c,'spine01'),pelvis=boneAt(c,'root')||c.root.position.clone(),fl=boneAt(c,'foot.L'),fr=boneAt(c,'foot.R'),kl=boneAt(c,'lowerleg01.L'),kr=boneAt(c,'lowerleg01.R');
   let best=null;const take=(t,h)=>{if(t!=null&&(!best||t<best.distance))best={distance:t,head:h};};
   if(head)take(raySphere(origin,dir,head,.15),true);
   for(const [a,b,r] of [[chest||head,pelvis,.25],[head,chest,.17],[pelvis,kl,.15],[pelvis,kr,.15],[kl,fl,.12],[kr,fr,.12]])if(a&&b)take(rayCapsule(origin,dir,a,b,r),false);
   return best;
  }
  function raySphere(o2,d,c,r){const oc=o2.clone().sub(c),b=oc.dot(d),cc=oc.dot(oc)-r*r,h=b*b-cc;if(h<0)return null;const t=-b-Math.sqrt(h);return t>0?t:null;}
  function hitTest(origin,dir,maxDist,exclude){
   let best=null;
   for(const c of combatants()){if(c===exclude)continue;const p=posOf(c),scale=c.bot?1:1.02;
    // On the ground or getting up the body is not a standing capsule: test it where its bones are.
    if(c.bot&&(c.model.motion?.downAmount?.()||0)>0){const t=downHit(c,origin,dir);if(t&&t.distance<maxDist&&(!best||t.distance<best.distance))best={c,distance:t.distance,head:t.head};continue;}
    // Bots are hit where their body is (a crouch, a flinch, a lean, a stride), from the bones; others by the standing capsule.
    let th,tb;const hb=c.bot&&boneAt(c,'head'),cb=hb&&boneAt(c,'spine01'),pb=cb&&boneAt(c,'root');
    if(pb){hb.y+=.08;th=raySphere(origin,dir,hb,.15);const top=cb.clone().lerp(hb,.25);tb=rayCapsule(origin,dir,top,pb,.26);const knee=new T.Vector3(pb.x,Math.min(pb.y-.1,p.y+.28),pb.z),tl=rayCapsule(origin,dir,pb,knee,.2);if(tl!=null&&(tb==null||tl<tb))tb=tl;}
    else{const head=new T.Vector3(p.x,p.y+(c.bot?1.6:1.62),p.z);th=raySphere(origin,dir,head,.15);
    tb=rayCapsule(origin,dir,new T.Vector3(p.x,p.y+.3,p.z),new T.Vector3(p.x,p.y+1.38*scale,p.z),.27);}
    let t=null,headHit=false;if(th!=null&&(tb==null||th<=tb+.05)){t=th;headHit=true;}else t=tb;
    if(t!=null&&t<maxDist&&(!best||t<best.distance))best={c,distance:t,head:headHit};}
   if(!best)return null;best.point=origin.clone().addScaledVector(dir,best.distance);return best;
  }

  // Halo-style shields: hits drain the recharging shield first, then armour soaks part of the rest, then health.
  // The night zone ignores shields and armour. After SHIELD_DELAY seconds without damage the shield refills.
  // A generated sound (assets/audio/sfx) by group name; false when it has not been recorded.
  // The vintage 80s set (assets/audio/sfx, vice-*) rides on top of the match's big moments: [group, gain x, delay].
  const VICE={victory:['vice-arcade-win',.8,1.1],defeat:['vice-stinger-fail',.8,.9],'quest-new':['vice-stinger-mission',.7,.15],'supply-plane':['vice-chopper',.7,.4],'stinger-spree':['vice-guitar-lick',.8,.5],'stinger-night':['vice-stinger-wanted',.8,.8],'watcher-roar':['vice-stinger-wanted',.6,1.2],'countdown-go':['vice-drum-fill',.9,.05],'countdown-beep':['vice-arcade-blip',.6,0],'chest-open':['vice-briefcase',.9,.1],cash:['vice-cash-count',.7,.15],'page-deliver':['vice-stinger-cash',.7,.35],'level-up':['vice-synth-rise',.8,0],'power-down':['vice-arcade-lose',.6,.1],'crowd-roar':['vice-sax-lick',.8,.6]};
  const snd=(key,pos=null,gain=1,opts={})=>{const v=VICE[key];if(v)window.btrSfx?.(v[0],{pos,gain:gain*v[1],...opts,delay:(opts.delay||0)+v[2],optional:true});return window.btrSfx?.(key,{pos,gain,...opts})||false;};let sndDark=null;
  function chime(freqs,gain=.08,step=.07){try{const ac=chime.ac||=new (window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')return;const t=ac.currentTime;
   freqs.forEach((f,i)=>{const o2=ac.createOscillator(),g=ac.createGain();o2.type='triangle';o2.frequency.value=f;g.gain.setValueAtTime(0,t+i*step);g.gain.linearRampToValueAtTime(gain,t+i*step+.01);g.gain.exponentialRampToValueAtTime(.0001,t+i*step+.22);o2.connect(g);g.connect(ac.destination);o2.start(t+i*step);o2.stop(t+i*step+.25);});}catch{}}
  // How hard a killing or heavy blow throws a body, by weapon.
  // Small arms drop a body where it stands; only the shotgun, the sniper and a blast throw one.
  const FORCE={sniper:3.9,pump:4,rifle:2,smg:1.6,pistol:1.5,axe:3.4,melee:3.1,c4:6.2,rocket:6.2};
  function blowDirection(target,attacker,meta){if(meta.dir)return meta.dir.clone().setY(0).normalize();const from=attacker&&attacker!==target?posOf(attacker):null;const d=from?posOf(target).clone().sub(from).setY(0):new T.Vector3(0,0,1);return d.lengthSq()>1e-6?d.normalize():new T.Vector3(0,0,1);}
  // Bots flash when hit: cyan off the shield, white on the body.
  const FLASH={shield:new T.Color(0x45d6ff),body:new T.Color(0xffffff),warn:new T.Color(0xff9a2e)};
  // Melee hit reactions by where the blow came from (the bot's own frame): a stagger step along the blow, a lean
  // from character-motion's procedural hit, and a clip chosen by side: from the front a heavy rocks it back
  // (knockback), from behind it lurches forward (hitHead), from the side it twists (hitChest). Slams, cleaves and
  // combo finishers knock it down outright along the blow.
  function meleeReaction(b,dir,meta){
   const h=b.root.rotation.y,fwd=new T.Vector3(Math.sin(h),0,Math.cos(h)),right=new T.Vector3(fwd.z,0,-fwd.x);
   const side=dir.dot(right),along=dir.dot(fwd),motion=b.model.motion;
   b.lastFlinch=clock;
   if(meta.knockdown||meta.finisher){b.stagger=null;b.stunT=0;motion?.knockdown?.(dir,meta.finisher?2.8:2.1);return;}
   const heavy=meta.tier==='heavy';
   stagger(b,dir,heavy?.95:.35,heavy?.45:.22);
   const zone=meta.zone||(Math.abs(side)>.6?'arm':'chest');
   if(physicalHit(b,dir,heavy?1.9:.95,zone))motion?.hit?.(dir,heavy?1:.6,{zone});else motion?.hit?.(dir,heavy?1.5:.8,{zone});
   const clip=Math.abs(side)>.6?'hitChest':along<-.3?(heavy?'knockback':'hitChest'):'hitHead';
   motion?.play?.(clip,clip==='knockback'?{fade:.05,speed:1.15}:{mask:'upper',fade:.04,speed:1.2});
   if(heavy){b.stunT=Math.max(b.stunT||0,.7);b.lunge=null;}
  }
  // Physical hit reactions (jolt-hit-reactions.js, loaded with the arena): the body takes the blow as an active ragdoll
  // whose motors pull it back to the animated pose, and falls for real if the blow beats them. The procedural flinch in
  // character-motion.js still layers on the pose the motors chase. Light hits push at most every 0.22 s, so a spray
  // jostles rather than topples. Returns false (the caller keeps the procedural reaction) when it is unavailable.
  let reactions=null;
  // Your own body takes blows the same way, in a world of its own: it is posed later in the frame than the bots (in the
  // page's draw, player-body.js), so it is stepped there (afterPlayerPose) and never shares a step with them.
  let playerReactions=null;
  function playerPhysicalHit(dir,amount,meta){
   const pm=o.playerModel?.();if(!playerReactions||!pm||!dir||!pm.root.visible||clock-(player.lastPhysical??-9)<.3)return;
   // In first person the arms and head are folded away (scaled to nothing); the rig must start from the full body.
   const folded=['upperarm01.L','upperarm01.R','neck01'].map(n=>pm.byName?.[n]).filter(b=>b&&b.scale.x<.5),was=folded.map(b=>b.scale.x);
   try{folded.forEach(b=>b.scale.setScalar(1));pm.root.updateMatrixWorld(true);
    if(playerReactions.hit(pm,{direction:dir,strength:Math.min(1.1,.3+amount/60),zone:meta.zone||(meta.head?'head':'chest'),velocity:o.playerVelocity?.()||null,fall:false}))player.lastPhysical=clock;}
   catch(error){console.warn('Player hit reactions stopped.',error);try{playerReactions.clear();}catch{}playerReactions=null;}
   finally{folded.forEach((b,i)=>b.scale.setScalar(was[i]));pm.root.updateMatrixWorld(true);}
  }
  // Blasts throw people: up and away, harder the closer they stood (near the charge, three seconds or so in the air),
  // a tumbling ragdoll the whole way (character-motion.js); bots get up where they come down, corpses stay there.
  function launch(c,dir,near,scale=1){
   const k=Math.max(0,Math.min(1,near))*scale;if(k<.08)return;
   // A person is thrown a few metres, not across the district: about 1.5 m up and 6 m out right beside the charge.
   const up=(2.2+3.2*k)*rand(.9,1.1),out=(2.4+4.6*k)*rand(.85,1.15);
   // You: far from the blast it only shoves you (a stagger, feet on the ground); close in it takes you off your feet.
   if(c===player){if(!player.alive)return;playerReactions?.release?.(o.playerModel?.());const kp=Math.min(1,k);o.onBlastLaunch?.(new T.Vector3(dir.x*(2+3*kp),kp<.45?0:2.4+1.6*kp,dir.z*(2+3*kp)),kp);return;}
   const motion=c.model?.motion;if(!motion?.knockdown)return;
   reactions?.release?.(c.model);c.stagger=null;c.stunT=0;c.lunge=null;
   motion.knockdown(dir,3,{stay:!c.alive,launch:new T.Vector3(dir.x*out,up,dir.z*out)});
  }
  function physicalHit(b,dir,strength,zone){
   const light=strength<1.2;
   if(!reactions||(light&&clock-(b.lastPhysical??-9)<.5))return false;
   if(!reactions.hit(b.model,{direction:dir,strength,zone,velocity:b.vel,fall:!light}))return false;
   b.lastPhysical=clock;return true;
  }
  function loadReactions(){
   if(loadReactions.started)return;loadReactions.started=true;
   import('/jolt-hit-reactions.js?v=20261224-hit12').then(m=>m.createHitReactions({T,groundY,walls,onFall:model=>{const b=bots.find(x=>x.model===model);if(b){b.stagger=null;b.stunT=0;b.lunge=null;}}}))
    .then(r=>{reactions=r;}).catch(error=>console.warn('Physical hit reactions unavailable; keeping procedural ones.',error));
   import('/jolt-hit-reactions.js?v=20261224-hit12').then(m=>m.createHitReactions({T,groundY,walls,max:1})).then(r=>{playerReactions=r;}).catch(()=>{});
  }
  // A bullet that gets through the shield: a step back with it, a leg that gives for a moment, an arm whose aim is thrown off,
  // and, when several land close together, a moment folded over. Each has its own rest, so a spray cannot hold a bot still.
  function wound(b,dir,meta,through){
   if(!b.bot||through<=0)return;
   if(clock-(b.lastStep??-9)>.6&&!b.stagger){b.lastStep=clock;stagger(b,dir,.08+Math.min(.08,through/250),.2);}
   if(meta.zone==='leg'&&clock-(b.lastLeg??-9)>1.6){b.lastLeg=clock;b.limpT=Math.max(b.limpT||0,1.1);}
   if(meta.zone==='arm'&&clock-(b.lastArm??-9)>.9){b.lastArm=clock;b.fireT=Math.max(b.fireT,.3);b.aimT=Math.max(b.aimT,.18);}
   b.hurtSum=(clock-(b.hurtAt??-9)<1.1?b.hurtSum||0:0)+through;b.hurtAt=clock;
   if(b.hurtSum>42&&clock-(b.lastFold??-9)>2.6){b.lastFold=clock;b.hurtSum=0;b.stunT=Math.max(b.stunT||0,.35);b.model.motion?.play?.('hitChest',{mask:'upper',fade:.05,speed:.85});b.model.motion?.hit?.(dir,1,{zone:'leg',fall:false});}
  }
  // The reaction clip by zone and by where the shot came from in the bot's own frame: from the front the head snaps
  // back (hitHead) or the chest takes it (hitChest), from behind or a heavy blow the body is pushed through (knockback).
  function hitClip(b,dir,meta,heavy){
   const h=b.root.rotation.y,along=dir.x*Math.sin(h)+dir.z*Math.cos(h),head=meta.head||meta.zone==='head';
   const clip=heavy&&along<-.2?'knockback':head?'hitHead':'hitChest';
   b.model.motion?.play?.(clip,clip==='knockback'?{fade:.05,speed:1.1}:{mask:'upper',fade:.04,speed:heavy?1:1.25});
  }
  function stagger(b,dir,distance,duration){b.stagger={dir:dir.clone().setY(0).normalize(),distance,duration,t:0};}
  // Bot melee: before the blow lands the bot telegraphs it (an amber glow, a glint at its weapon, a ring you can
  // hear, and a wind-up slowed to fill the windup), so you can read it and dodge, block or parry.
  const glints=[];let glintMat=null;
  // Where in each clip the blow lands (fraction of its length): the wind-up is timed so it lands as the hit does.
  const CONTACT={zScratch:.32};
  function telegraph(b,m,clip){
   b.model.motion?.play?.(clip,{mask:'upper',arms:true,fade:.06,speed:Math.max(.45,Math.min(1.3,(window.GardenAnim?.duration?.(clip)||.8)*(CONTACT[clip]??.45)/m.windup))});
   flashBot(b,'warn',m.windup);
   const d=b.root.position.distanceTo(posOf(player||b));if(d<28)window.EdenMelee?.sound('glint',Math.max(.15,1-d/28));
   if(!glintMat){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffd27a');g.addColorStop(1,'rgba(255,160,40,0)');x.fillStyle=g;x.fillRect(0,0,64,64);x.fillStyle='#fff';x.fillRect(30,2,4,60);x.fillRect(2,30,60,4);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;glintMat=new T.SpriteMaterial({map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false});}
   let s=glints.find(g=>!g.visible);if(!s){s=new T.Sprite(glintMat);s.renderOrder=30;scene.add(s);glints.push(s);}
   s.userData={bot:b,t:0,dur:m.windup};s.visible=true;
  }
  function updateGlints(dt){
   for(const s of glints){if(!s.visible)continue;const u=s.userData;u.t+=dt;const b=u.bot;if(u.t>=u.dur||!b.alive||!active){s.visible=false;continue;}
    const k=u.t/u.dur;b.hand.getWorldPosition(s.position);s.position.y+=.15;s.material.rotation=k*2;const d=s.position.distanceTo(camera.position),size=Math.min(.12+.38*Math.sin(Math.min(1,k*1.15)*Math.PI*.5)**2,Math.max(.001,d-.25)*.3);/* a glint, never the whole view: hands swing within inches of the lens */s.scale.set(size,size,1);}
  }
  // The blow arrives. If the bot is still in reach it meets the target's guard (melee-core.js): parried, the bot is
  // thrown off balance and a counter opens; blocked, only chip damage gets through; a guard that gives way takes it all.
  function botStrike(b,m,weapon){
   if(!b.alive||!b.target?.alive||phase!=='live')return;
   const tp=posOf(b.target);if(tp.distanceTo(b.root.position)>m.reach)return;if(b.kind==='zombie'||b.kind==='order')snd(b.kind+'-attack',b.root.position,.8);
   const meta={weapon,tier:m.tier,dir:tp.clone().sub(b.root.position).setY(0).normalize()};
   if(b.target!==player){damage(b.target,m.damage,b,meta);return;}
   const M=window.EdenMelee,g=combat.guard?.(),look=camera.getWorldDirection(new T.Vector3()).setY(0).normalize();
   const facing=look.dot(meta.dir.clone().negate())>Math.cos(1.2);
   const outcome=M&&g?M.defend(g,{tier:m.tier,facing}):'hit',hs=ms=>o.hitStop?.(ms);
   if(outcome==='parried'){M.land('parried',{hitStop:hs});parriedBot(b,meta.dir);return;}
   if(outcome==='blocked'){M.land('blocked',{hitStop:hs,combo:false});damage(player,m.damage*M.GUARD.chip,b,{...meta,guarded:true});return;}
   if(outcome==='broken'){M.land('broken',{hitStop:hs,combo:false});damage(player,m.damage,b,{...meta,guarded:true});o.onGuardBroken?.(meta.dir);return;}
   damage(player,m.damage,b,meta);
  }
  // A parried bot reels back, can't attack for a moment and is open to the counter.
  function parriedBot(b,dir){
   const away=dir.clone().negate();stagger(b,away,.8,.35);b.model.motion?.hit?.(away,1.4);b.model.motion?.play?.('hitHead',{mask:'upper',fade:.04,speed:1.1});
   b.stunT=1.1;b.fireT=Math.max(b.fireT,1.5);b.bashT=Math.max(b.bashT,1.8);b.lunge=null;flashBot(b,'shield',.3);
  }
  function flashBot(b,kind,dur=.14){
   if(!b.flashMats){b.flashMats=[];b.model.root.traverse(n=>{for(const m of n.isMesh?(Array.isArray(n.material)?n.material:[n.material]):[])if(m?.emissive&&!b.flashMats.includes(m)){m.userData.baseEmissive??=m.emissive.clone();b.flashMats.push(m);}});}
   b.flashT=dur;b.flashDur=dur;b.flashColor=FLASH[kind];b.flashRamp=kind==='warn';
   // Footage has no white hit flash: in the body camera's view a body hit only darkens a moment's glint, shields still glow.
   // The wind-up's warning is held down there too: the sensor lifts the dark street, and a full glow painted attackers
   // flat orange and white. The glint, its sound and the swing itself still tell.
   b.flashGain=(kind==='body'||kind==='warn')&&window.bodycam?.active?.()?.18:1;
  }
  function updateFlash(b,dt){
   if(!(b.flashT>0))return;b.flashT=Math.max(0,b.flashT-dt);const f=b.flashT/(b.flashDur||.14),k=b.flashT<=0?0:b.flashRamp?(1-f)*.7:f; // a warning builds toward the strike, then clears
   // A body that fills the view glows far less than one across the street: at arm's length the full glow whited out the
   // picture, and the body camera's exposure kept it that way for seconds.
   const near=lerp(.3,1,Math.min(1,Math.max(0,(b.root.position.distanceTo(camera.position)-1.6)/2.6)));
   for(const m of b.flashMats)m.emissive.copy(m.userData.baseEmissive).lerp(b.flashColor,k*.85*(b.flashGain??1)*near);
  }
  const aimList=[];
  function damage(target,amount,attacker,meta={}){
   if(!active||!target?.alive||phase==='ended')return {killed:false};
   // Gathering: untouchable while dissolving out of the district, and while watching, by anyone but you.
   if(target.bot&&target.frozen&&!target.root.visible)return {killed:false};
   if(target.hall&&target.watch&&attacker!==player)return {killed:false};
   if(attacker===player&&target.hall&&target.watch)betray('shot');
   if(phase==='countdown')return {killed:false};
   if(DEAD&&attacker===player&&target.bot&&!target.hall)provoke('attack');
   if(!target.bot&&godMode)return {killed:false};
   if(target===player&&clock<(player.protectUntil||0))return {killed:false};
   // Striking anyone ends your own protection: it is there to look around in, not to fight from.
   if(attacker===player&&target!==player&&player)player.protectUntil=0;
   // Finisher: melee on a bot that is down (tackled, knocked over) hits twice as hard.
   const finisher=!meta.pinned&&target.bot&&attacker===player&&['melee','axe'].includes(meta.weapon)&&(target.model.motion?.downAmount?.()||0)>.3;if(finisher){amount*=2;meta={...meta,finisher:true};window.EdenMelee?.pop('FINISHER','ko');}
   // A bot's melee blow lands on you with the same weight as yours land on them (melee-core.js), and breaks your combo.
   if(target===player&&attacker?.bot&&['melee','axe'].includes(meta.weapon)&&!meta.guarded)window.EdenMelee?.land(meta.tier||'heavy',{hitStop:ms=>o.hitStop?.(ms),combo:false,pop:false});
   if(target.K?.headMul&&!meta.kind&&!meta.pinned)amount*=meta.head||meta.zone==='head'?target.K.headMul:(target.K.bodyMul||1);
   if(attacker&&attacker!==target&&attacker.power)amount*=1+POWER_DMG*Math.min(POWER_MAX,attacker.power);
   let a=amount,shielded=0;
   const raw=meta.kind==='zone'||meta.kind==='attendant'||meta.kind==='fall';
   if(target.shield>0&&!raw){shielded=Math.min(target.shield,a);target.shield-=shielded;a-=shielded;if(target===player)hud?.shieldHit?.(shielded/40+(target.shield<=0?.5:0));if(target.shield<=0&&target===player){chime([520,330,196],.09,.05);hud?.shieldBroken?.();}}
   if(target.bot&&meta.kind!=='zone')flashBot(target,shielded>0&&a<=0?'shield':'body');
   if(target.armor>0&&!raw&&a>0){const absorb=Math.min(target.armor,a*.65);target.armor-=absorb;a-=absorb;}
   // Some hits hurt but never finish anyone (an explosive round's burst): they leave at least 1 health.
   if(meta.nonlethal&&target.hp-a<1)a=Math.max(0,target.hp-1);
   target.hp-=a;target.lastHurt=clock;
   if(target===player&&!godMode)bloodHit=Math.min(1,bloodHit+a/45+shielded/160+(a>0?.12:0));
   if(target.bot){target.seen=attacker&&attacker!==target?attacker:target.seen;if(target.state!=='fight'&&attacker&&attacker!==target){target.state='fight';target.target=attacker;target.aimT=target.reaction*.5;}
    // Hit reactions: heavy blows knock the bot down into a ragdoll (it gets back up); light ones flinch it, at most
    // every 0.7 s so a spray cannot pin it down. Either way it side-steps out of the line of fire.
    // Melee blows say their own tier (a quick axe chop only flinches; a bash, slam or cleave knocks the bot down).
    if(target.hp>0&&meta.kind!=='zone'&&!meta.pinned){const heavy=meta.tier?meta.tier!=='light':meta.blast||['sniper','axe','melee'].includes(meta.weapon)||(meta.weapon==='pump'&&amount>=30)||amount>=45;
     const dir=blowDirection(target,attacker,meta);
     if(meta.tier)meleeReaction(target,dir,meta);
     // One reaction per hit, not five stacked: the hit clip for the zone is what the body does, and the physical body
     // (jolt-hit-reactions.js) chases it with the blow's weight. Only without physics does the procedural flinch stand in.
     else if(heavy){const force=meta.blast?2.8:meta.weapon==='sniper'?2.6:meta.weapon==='pump'?2.1:2;hitClip(target,dir,meta,true);if(!physicalHit(target,dir,force,meta.zone))target.model.motion?.hit?.(dir,1.6,{zone:meta.zone});}
     else{wound(target,dir,meta,a);const physical=physicalHit(target,dir,meta.head?.9:.6,meta.zone);if(clock-target.lastFlinch>.45){target.lastFlinch=clock;hitClip(target,dir,meta,false);if(!physical)target.model.motion?.hit?.(dir,meta.head?1:.6,{zone:meta.zone,fall:false});}}
     if(clock-(target.lastDodge??-9)>(target.K?.dodge?1.2:2.2)&&Math.random()<(target.K?.dodge??.45)){target.lastDodge=clock;target.dodgeT=.32;target.strafe=Math.random()<.5?1:-1;}}}
   else{combat.hurt(attacker&&attacker!==target?eyeOf(attacker):null,a+(amount-a)*.4+shielded*.55);
    if(!meta.kind&&!meta.blast&&a+shielded>0&&target.hp-0>0)playerPhysicalHit(meta.dir?meta.dir.clone().setY(0).normalize():attacker&&attacker!==target?blowDirection(target,attacker,meta):null,a+shielded*.5,meta);
    if(meta.kind!=='zone'&&meta.kind!=='attendant')o.onPlayerHurt?.(meta.dir||(attacker&&attacker!==target?blowDirection(target,attacker,meta):null),a+shielded*.5,{blast:!!meta.blast,head:!!meta.head||meta.zone==='head',melee:['melee','axe'].includes(meta.weapon),fall:meta.kind==='fall'});if(meta.kind==='zone')combat.hurt(null,a*.4);hud.update();}
   if(target.hp<=0){kill(target,attacker,meta);return {killed:true};}
   return {killed:false};
  }
  function kill(target,attacker,meta){
   target.alive=false;target.hp=0;target.deathT=clock;
   if(attacker&&attacker!==target){
    if(attacker.bot&&Math.random()<.35)setTimeout(()=>{if(attacker.alive&&attacker.state!=='fight')attacker.model.motion?.play?.(pick(['cheer','nod','clap']),{fade:.2,mask:'upper'});},600);
    attacker.kills++;attacker.score=(attacker.score||0)+(target.K?.points??POINTS.kill)+(meta.head?POINTS.head:0)+(meta.finisher?POINTS.finisher:0);if(meta.finisher&&attacker===player)setTimeout(()=>announce(`FINISHER · +${POINTS.finisher}`),700);
    attacker.multi=clock-(attacker.lastKillT??-9)<4?(attacker.multi||1)+1:1;attacker.lastKillT=clock;attacker.streak=(attacker.streak||0)+1;
    const call=SPREES[attacker.streak]||STREAKS[Math.min(4,attacker.multi)];
    // Blows and blasts bring the victim's own death sound (bullets do in combat.js); a stinger under the big calls.
    if(target.bot&&(meta.tier||meta.blast||meta.weapon==='axe'||meta.weapon==='melee'||meta.weapon==='takedown')){const p=posOf(target);snd(target.kind==='zombie'?'zombie-death':target.kind==='order'?'order-death':'death-m',p,.9);if(meta.weapon==='axe')snd('axe-hit',p,.8);}
    if(attacker===player&&target.kind==='order'&&Math.random()<.35)snd('holy-light',null,.3,{delay:.3});
    if(meta.blast)snd('rock-crumble',posOf(target),.5,{delay:.5,optional:true});
    if(target.bot)snd('body-fall',posOf(target),.55,{delay:.45,optional:true});
    if(attacker===player){if(SPREES[attacker.streak]){snd('stinger-spree',null,.45);snd('crowd-roar',null,.3,{delay:.3});}else if(attacker.multi>=2)snd('stinger-kill',null,.35);}
    if(attacker===player)window.btrAnnouncer?.kill({multi:attacker.multi,streak:attacker.streak,head:!!meta.head,finisher:!!meta.finisher,kind:target.kind||'rival',weapon:meta.weapon});
    if(call){if(attacker===player)announce(call);else if(SPREES[attacker.streak])pushFeed(`${nameOf(attacker)} <i>${call}</i>`);}
    // A kill that matters gets the set-piece camera (cine-camera.js): a finisher, a triple kill or more, a spree.
    if(attacker===player&&target.bot&&meta.weapon!=='takedown'&&(meta.finisher||attacker.multi>=3||SPREES[attacker.streak])){const q=target.root.position;o.onKill?.({x:q.x,y:q.y,z:q.z},posOf(player));}
   }
   // Power changes hands: the killer takes the victim's power plus a level for the kill; other deaths lose it.
   if(attacker===player&&target.bot)payKill(target,meta);
   {const had=target.power||0;
    if(attacker&&attacker!==target&&!target.K?.noPower){const before=attacker.power||0;setPower(attacker,before+1+had);
     if(had>=2)pushFeed(`${nameOf(attacker)} <i>TOOK ${had} POWER FROM</i> ${nameOf(target)}`);
     if(attacker===player&&had>=2)announce(`YOU TOOK ${nameOf(target)}'S POWER · LEVEL ${attacker.power}`);
     else if(target===player&&had>=2)setTimeout(()=>announce(`${nameOf(attacker)} TOOK YOUR POWER`),900);
     else if(attacker===player&&attacker.power>=POWER_GLOW&&before<POWER_GLOW)setTimeout(()=>announce('YOU GLOW RED · EVERYONE CAN SEE YOU'),700);}
    else if(had>=2&&target===player)setTimeout(()=>announce('YOUR POWER IS LOST'),900);
    setPower(target,0);}
   target.deaths=(target.deaths||0)+1;target.streak=0;target.multi=0;
   const how=meta.kind==='fall'?'THE FALL':meta.kind==='attendant'?'THE WATCHER':meta.kind==='zone'?'THE NIGHT':meta.weapon?W(meta.weapon)?.name||meta.weapon.toUpperCase():'';
   pushFeed(attacker&&attacker!==target?`${nameOf(attacker)} <i>${how}${meta.head?' · HEAD':''}</i> ${nameOf(target)}`:`${nameOf(target)} <i>${how||'FELL'}</i>`);
   // Drop what they carried.
   const p=posOf(target);let k=0;const spot=()=>{const a=k++*1.3;return [p.x+Math.cos(a)*.7,p.z+Math.sin(a)*.7];};
   if(target.bot){
    for(const id of Object.keys(target.weapons)){if(id==='axe')continue;const [x,z]=spot();const it=rollItem({weapon:id});it.loaded=target.weapons[id].loaded;dropItem(it,x,z);}
    for(const [type,n] of Object.entries(target.reserve)){if(n>0&&type!=='c4'){const [x,z]=spot();dropItem({type:'ammo',ammo:type,count:n,rarity:'common',label:AMMO_LABEL[type]+' AMMO ×'+n},x,z);}}
    if(target.garment){const [x,z]=spot();dropItem({type:'armor',armor:target.garment.armor,garment:target.garment,rarity:target.garment.rarity,label:target.garment.name.toUpperCase()+' · '+target.garment.armor+' ARMOR'},x,z);}
    target.hand.clear();target.model.motion?.hold?.(null);
    // Every death is a ragdoll from the pose it was in: the physical flinch lets go first (two bodies never drive the bones),
    // and the fall keeps the run the bot was in as well as the shot's push.
    reactions?.release?.(target.model);target.stagger=null;
    target.model.motion?.knockdown?.(blowDirection(target,attacker,meta),meta.kind==='zone'?1.3:meta.pinned?.8:(FORCE[meta.weapon]||(meta.kind==='attendant'?5.2:2.4))*(meta.head?1.15:1),{stay:true,carry:target.vel?target.vel.clone().setY(0).multiplyScalar(.85):null});
   }else{
    combat.holster();hud?.prompt(null);player.focus=null;player.killedBy=attacker&&attacker!==target?nameOf(attacker):null;
    // Die at night and your soul is taken to the Gathering inside the pyramid; you rise again at its gate, a long
    // way from the temple.
    player.soul=!DEAD&&nightLevel()>.5&&hall.state==='idle';player.respawnAt=clock+(player.soul?SOUL_TIME:RESPAWN_PLAYER);
    snd(player.soul?'demon-laugh':Math.random()<.2?'sad-trombone':'crowd-gasp',null,.35,{delay:.6});
    announce(player.soul?'YOUR SOUL IS TAKEN':player.killedBy?`TAKEN BY ${player.killedBy}`:'YOU FELL');try{playerReactions?.clear?.();}catch{}o.onDeath?.();
    if(player.soul)setTimeout(()=>{if(active&&player&&!player.alive&&player.soul){const g=SOUL_SPOT();o.placePlayer(g.x,g.z,g.x,g.z-12);combat.syncLook();bloodHit=0;o.onSoul?.(true);announce('THE GATHERING · YOUR SOUL WAITS');}},1100);
   }
   dropPages(target);
   if(target.bot)target.respawnAt=target.hall?Infinity:clock+(target.K?.respawn?rand(...target.K.respawn):rand(6,10));
   if(target.bot&&target.hall)hallFell(target);
   hud?.update();
  }
  const nameOf=c=>c===player?'YOU':c.name;
  function setPower(c,v){if(!c)return;if(c===player&&active){const was=c.power||0;if(v>was)snd(v>=POWER_GLOW&&was<POWER_GLOW?'level-up':'power-up',null,.35,{delay:.5});else if(v<was&&was>=2)snd('power-down',null,.35);}if(c.aura&&v<POWER_GLOW)c.aura.visible=false;c.power=Math.min(POWER_MAX*3,Math.max(0,v));const lv=Math.min(POWER_MAX,c.power);c.shieldMax=(c===player?SHIELD_PLAYER:(c.K?.shield??SHIELD_BOT))+POWER_SHIELD*lv;if(c.alive)c.shield=Math.min(c.shieldMax,(c.shield||0)+POWER_SHIELD);hud?.update();}
  // The red glow: a ground ring and a column of red light around anyone at POWER_GLOW or more, stronger with power.
  function aura(){const M=materials(),g=new T.Group();
   const ring=new T.Mesh(new T.PlaneGeometry(2.6,2.6),new T.MeshBasicMaterial({map:M.ring,color:0xff2a1a,transparent:true,opacity:.7,depthWrite:false,blending:T.AdditiveBlending}));ring.rotation.x=-Math.PI/2;ring.position.y=.04;g.add(ring);
   const beam=new T.Mesh(new T.CylinderGeometry(.55,.75,2.4,20,1,true),new T.MeshBasicMaterial({map:M.beam,color:0xff2a1a,transparent:true,opacity:.35,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));beam.position.y=1.2;g.add(beam);
   g.traverse(n=>{n.userData.noHit=true;n.raycast=()=>{};});g.visible=false;root.add(g);return g;}
  function updateAura(c){
   const on=c.alive&&(c.power||0)>=POWER_GLOW;if(!c.aura&&!on)return;c.aura||=aura();c.aura.visible=on;if(!on)return;
   const p=posOf(c),k=Math.min(1,((c.power||0)-POWER_GLOW+1)/(POWER_MAX-POWER_GLOW+1)),pulse=.75+.25*Math.sin(clock*(4+k*4));
   c.aura.position.set(p.x,p.y,p.z);c.aura.children[0].material.opacity=(.45+.4*k)*pulse;c.aura.children[0].scale.setScalar(1+k*.6);
   // In first person your own column would sit on the camera: only the ring for you (the screen glows instead).
   c.aura.children[1].visible=c!==player||(o.thirdPerson?.()||0)>.5;c.aura.children[1].material.opacity=(.18+.3*k)*pulse;c.aura.children[1].scale.set(1+k*.3,1+k*.6,1+k*.3);c.aura.children[1].position.y=1.2*(1+k*.6);
  }
  // A bot with less power goes after whoever glows brightest (power 4 or more, within 110 m).
  function huntStrongest(b,p){const top=strongest();if(!top||top===b||(top.power||0)<4||(b.power||0)>=top.power)return false;const tp=posOf(top);if(tp.distanceTo(p)>110)return false;if(!b.goal||b.goal.distanceTo(tp)>6){b.goal=tp.clone();b.path=findPath(p,b.goal);b.state='roam';}return true;}
  const strongest=()=>combatants().filter(c=>(c.power||0)>=POWER_GLOW).sort((a,b)=>(b.power||0)-(a.power||0))[0]||null;
  const pagesOf=c=>pages.filter(pg=>pg.carrier===c).length;

  /* ---------------------------------------------------------------- pathfinding */
  function buildGrid(){
   const PF=root_PF();if(!PF)return;
   const w=Math.ceil(B[1]-B[0]),h=Math.ceil(B[3]-B[2]);const g=new PF.Grid(w,h);const p=new T.Vector3();
   for(let x=0;x<w;x++)for(let z=0;z<h;z++){p.set(B[0]+x+.5,0,B[2]+z+.5);if(blocked(p))g.setWalkableAt(x,z,false);}
   // The courtyard's models: bots path round anything too tall to step over.
   for(const s of garden.district?.surfaces||[])if(s.prop&&s.wall&&s.bottom<1)for(let x=Math.floor(s.minX-B[0]-.2);x<=Math.floor(s.maxX-B[0]+.2);x++)for(let z=Math.floor(s.minZ-B[2]-.2);z<=Math.floor(s.maxZ-B[2]+.2);z++)if(x>=0&&z>=0&&x<w&&z<h){const px=B[0]+x+.5,pz=B[2]+z+.5;if(px>s.minX-.35&&px<s.maxX+.35&&pz>s.minZ-.35&&pz<s.maxZ+.35)g.setWalkableAt(x,z,false);}
   grid=g;gridWalls=wallsKey();finder=new PF.AStarFinder({diagonalMovement:PF.DiagonalMovement.OnlyWhenNoObstacles});
  }
  // Walls added or taken away after the match began (props placed late, the altar shown or hidden): plan on the new layout.
  // The walls change without changing in number when a landmark is cut down (night-district.js bumps walls.revision).
  let gridWalls=-1;const wallsKey=()=>{const w=garden.district?.walls;return w?w.length+':'+(w.revision||0):-1;};
  function root_PF(){return window.NightPathfinding;}
  // The same search as the library's A* (eight ways, no cutting corners, octile estimate) on flat arrays: nothing to
  // clear and nothing allocated between searches. Connected areas are labelled once per grid, so a goal that cannot be
  // reached (inside a wall, a shut court) is known at once: the library explored the whole map first (up to 70 ms).
  let flat=null;
  function flatGrid(){
   if(flat?.src===grid)return flat;const w=grid.width,h=grid.height,n=w*h,open=new Uint8Array(n),area=new Int32Array(n),queue=new Int32Array(n);let areas=0;
   for(let y=0;y<h;y++)for(let x=0;x<w;x++)open[y*w+x]=grid.isWalkableAt(x,y)?1:0;
   for(let s=0;s<n;s++){if(!open[s]||area[s])continue;area[s]=++areas;let a=0,b=0;queue[b++]=s;
    while(a<b){const c=queue[a++],x=c%w;for(const q of [x>0?c-1:-1,x<w-1?c+1:-1,c-w,c+w])if(q>=0&&q<n&&open[q]&&!area[q]){area[q]=areas;queue[b++]=q;}}}
   return flat={src:grid,w,h,n,open,area,g:new Float32Array(n),f:new Float32Array(n),from:new Int32Array(n),mark:new Uint32Array(n),shut:new Uint32Array(n),at:new Int32Array(n),heap:new Int32Array(n+1),run:0};
  }
  function searchPath(ax,ay,bx,by){
   const F=flatGrid(),{w,h,n,open,area,g,f,from,mark,shut,at,heap}=F,start=ay*w+ax,goal=by*w+bx;if(start===goal)return [[ax,ay]];if(!open[goal])return [];
   const A=area[goal],near=q=>q>=0&&q<n&&area[q]===A;if(open[start]?area[start]!==A:!((ax>0&&near(start-1))||(ax<w-1&&near(start+1))||near(start-w)||near(start+w)))return [];
   const run=++F.run,D=Math.SQRT2,est=c=>{const dx=Math.abs(c%w-bx),dy=Math.abs((c/w|0)-by);return dx<dy?(D-1)*dx+dy:(D-1)*dy+dx;};let size=0;
   const up=i=>{const c=heap[i],k=f[c];while(i>1){const p=i>>1,q=heap[p];if(f[q]<=k)break;heap[i]=q;at[q]=i;i=p;}heap[i]=c;at[c]=i;};
   const down=i=>{const c=heap[i],k=f[c];for(;;){let m=i*2;if(m>size)break;if(m<size&&f[heap[m+1]]<f[heap[m]])m++;if(f[heap[m]]>=k)break;heap[i]=heap[m];at[heap[i]]=i;i=m;}heap[i]=c;at[c]=i;};
   const visit=(c,q,cost)=>{if(shut[q]===run)return;const v=g[c]+cost;if(mark[q]===run){if(v<g[q]){g[q]=v;f[q]=v+est(q);from[q]=c;up(at[q]);}return;}mark[q]=run;g[q]=v;f[q]=v+est(q);from[q]=c;heap[++size]=q;at[q]=size;up(size);};
   mark[start]=run;g[start]=0;f[start]=est(start);from[start]=-1;heap[++size]=start;at[start]=1;
   while(size){const c=heap[1];if(--size){heap[1]=heap[size+1];at[heap[1]]=1;down(1);}shut[c]=run;
    if(c===goal){const path=[];for(let q=c;q>=0;q=from[q])path.push([q%w,q/w|0]);return path.reverse();}
    const x=c%w,y=c/w|0,L=x>0&&open[c-1],R=x<w-1&&open[c+1],U=y>0&&open[c-w],N=y<h-1&&open[c+w];
    if(U)visit(c,c-w,1);if(R)visit(c,c+1,1);if(N)visit(c,c+w,1);if(L)visit(c,c-1,1);
    if(L&&U&&open[c-w-1])visit(c,c-w-1,D);if(R&&U&&open[c-w+1])visit(c,c-w+1,D);if(R&&N&&open[c+w+1])visit(c,c+w+1,D);if(L&&N&&open[c+w-1])visit(c,c+w-1,D);}
   return [];
  }
  function findPath(from,to,every=3){
   if(grid&&wallsKey()!==gridWalls)buildGrid();
   if(!grid)return [to.clone()];
   const c=v=>[clamp(Math.floor(v.x-B[0]),0,grid.width-1),clamp(Math.floor(v.z-B[2]),0,grid.height-1)];
   const [ax,az]=c(from),[bx,bz]=c(to);
   try{const path=searchPath(ax,az,bx,bz);if(!path.length)return [to.clone()];
    const out=[];for(let i=every-1;i<path.length;i+=every)out.push(new T.Vector3(B[0]+path[i][0]+.5,0,B[2]+path[i][1]+.5));out.push(to.clone());return out;}catch{return [to.clone()];}
  }

  /* ---------------------------------------------------------------- bot brain */
  function botWants(b,l){
   const it=l.item;
   if(it.type==='page')return l.pos.y-(o.terrainY?o.terrainY(l.pos.x,l.pos.z):0)>1?0:5;
   if(it.type==='weapon'){if(it.weapon==='rocket')return 0;const cur=['axe','pistol','pump','smg','rifle','sniper'].indexOf(b.weapon);return !b.weapons[it.weapon]&&['axe','pistol','pump','smg','rifle','sniper'].indexOf(it.weapon)>cur-1?3:0;}
   if(it.type==='armor')return it.armor>b.armor+5?2.5:0;
   if(it.type==='ammo')return Object.keys(b.weapons).some(id=>W(id)?.ammo===it.ammo)?1.5:0;
   if(it.type==='heal')return (b.heals.bandage+b.heals.medkit<3)?1:0;
   return 0;
  }
  function botTake(b,l){
   const it=l.item;
   if(it.type==='page'){takePage(b,l);return;}
   if(it.type==='weapon'){b.weapons[it.weapon]={loaded:it.loaded};const [t,n]=AMMO_FOR[it.weapon]||[];if(t)b.reserve[t]=(b.reserve[t]||0)+Math.round(n*.5);setBotWeapon(b,botBestWeapon(b));}
   else if(it.type==='armor'){b.armor=it.armor;b.garment=it.garment;tintBot(b);}
   else if(it.type==='ammo')b.reserve[it.ammo]=(b.reserve[it.ammo]||0)+it.count;
   else if(it.type==='heal')b.heals[it.heal]+=it.count;
   removeLoot(l);
  }
  function tintBot(b){/* garments read as a colour band on the torso */const col=new T.Color().setHSL(Math.random(),.35,.5);b.model.root.traverse(n=>{if(n.isMesh&&n.material?.name==='shirt'){n.material=n.material.clone();n.material.color.copy(col);}});}

  function openChest(c,by){
   if(c.open)return;snd('chest-open',c.pos,.8);snd('lock-click',c.pos,.6);if(by===player)o.onPlayerAction?.('chestOpen');c.open=true;c.openT=clock;
   const n=1+(Math.random()<.55?1:0);let any=false;
   c.restockAt=clock+CHEST_RESTOCK;
   for(let i=0;i<n;i++){const it=rollItem(weighted(DEAD?DEAD_TABLE:CENTER_TABLE));if(!it)continue;any=true;const a=c.group.rotation.y+rand(-.8,.8)+Math.PI/2;
    const l=dropItem(it,c.pos.x+Math.cos(a)*.15,c.pos.z+Math.sin(a)*.15,new T.Vector3(Math.cos(a)*rand(1.2,2),3.2,Math.sin(a)*rand(1.2,2)));l.y=c.pos.y+.5;l.group.position.y=l.y;}
   if(!any)dropItem(rollItem('bandage'),c.pos.x+.8,c.pos.z);
   c.glow.visible=false;
  }

  // Animation level of detail: bots far away or behind the camera pose every 2nd to 4th frame (the rig works out its
  // own elapsed time, so the motion is unchanged, just sampled less often). Simulation and aim stay every frame.
  const lodTo=new T.Vector3(),lodFwd=new T.Vector3(),lodPhone=!!window.edenRenderProfile?.().mobile;
  function animateNow(b){if(reactions?.reacting(b.model))return true;lodTo.copy(b.root.position).sub(camera.position);const d=lodTo.length();camera.getWorldDirection(lodFwd);
   const behind=lodTo.dot(lodFwd)<-2&&d>4,every=behind?(lodPhone?8:4):lodPhone?(d>45?5:d>28?4:d>16?3:d>9?2:1)+(d>9?window.edenShed||0:0):d>40?3:d>20?2:1;b.animTick=(b.animTick||0)+1;const now=b.animTick%every===0;if(lodPhone){hold(b,now?0:behind?2:1,every>1);farLook(b,d*Math.tan(camera.fov*Math.PI/360)/.767);}return now;}
  // On phones a fighter some thirty metres off (nearer through a scope) is twenty pixels tall: the layer of hair cards and
  // lashes, the belt gear and the soft shadow under the feet are each a draw of their own and no longer seen.
  const unseen=new T.MeshBasicMaterial({visible:false});
  function farLook(b,d){const F=b.__far||(b.__far={on:false,skins:[],hid:[]}),want=F.on?d>28:d>32;if(want===F.on)return;F.on=want;
   if(want)b.root.traverse(o=>{if(o.isSkinnedMesh&&Array.isArray(o.material)&&o.material.some(m=>/opacity/.test(m?.name||''))){const own=o.material,far=own.map(m=>/opacity/.test(m?.name||'')?unseen:m);o.material=far;F.skins.push([o,own,far]);}
    else if(o.visible&&(o.name==='Enemy gear'||o.name==='Blob shadow')){o.visible=false;F.hid.push(o);}});
   else{for(const [o,own,far] of F.skins)if(o.material===far)o.material=own;for(const o of F.hid)o.visible=true;F.skins.length=F.hid.length=0;}}
  // On phones a body that is not posed this frame keeps its bones: one behind you is left alone (nobody sees it), one in
  // front is moved along whole (eden-quality.js createBodyHold).
  function hold(b,mode,thin){if(!b.body&&window.createBodyHold)b.body=window.createBodyHold(T,b.root);if(b.body){b.body.mode=mode;b.body.thin=thin;b.body.loose=false;if(!mode)b.body.due=true;}}
  // The way up to a player on a roof: straight towards them to the first wall at body height; the foot of the wall a
  // step back from it, the roof's top just inside it (within reach of where they stand).
  let climbStarts=0,routes=0;
  function climbPlan(P,p,q){const dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);if(d<.4)return null;const ux=dx/d,uz=dz/d;
   for(let k=.5;k<Math.min(d+1.5,40);k+=.4){const x=p.x+ux*k,z=p.z+uz*k;if(!P.solid(x,z,p.y+.4,p.y+1.6,.3))continue;
    for(const s of [.5,.9,1.4]){const ix=x+ux*s,iz=z+uz*s,top=P.floorAt(ix,iz,q.y+1);if(top>p.y+2.5&&Math.abs(top-q.y)<2.2&&!P.solid(ix,iz,top+.3,top+1.7,.3)&&!P.solid(x-ux*.6,z-uz*.6,p.y+.3,top-.3,.25))return {phase:'run',t:0,fx:x-ux*.6,fz:z-uz*.6,ix,iz,top,ux,uz};}
    return null;}
   return null;}
  // A way on from this roof to where the player went: a timber walkway whose near end is on this roof and whose far
  // end is nearer the player, or a zip line starting here that the player is riding or got off at the bottom of.
  function roofRoute(P,p,q){const G=globalThis.parkourGrips;if(!G)return null;const dq=(x,z)=>Math.hypot(q.x-x,q.z-z);let best=null,bd=1e9;
   for(const w of G.walks||[])for(const s of [0,1]){const A=s?w.slice(3):w.slice(0,3),B=s?w.slice(0,3):w.slice(3);
    if(Math.abs(A[1]-p.y)>.8||Math.abs(B[1]-q.y)>2.2)continue;const da=Math.hypot(A[0]-p.x,A[2]-p.z),db=dq(B[0],B[2]);if(da>30||db>25||db>=dq(A[0],A[2]))continue;if(da+db<bd){bd=da+db;best={via:[A,B]};}}
   const riding=P.inspect?.().state==='zip';
   for(const g of G.grips||[]){if(g.type!=='zip')continue;const ry=g.a[1]-2.3,ly=g.b[1]-1.9;if(Math.abs(ry-p.y)>.8)continue;
    const hx=g.b[0]-g.a[0],hz=g.b[2]-g.a[2],L=Math.hypot(hx,hz),ux=hx/L,uz=hz/L,t=Math.max(0,Math.min(L,(q.x-g.a[0])*ux+(q.z-g.a[2])*uz)),off=Math.hypot(g.a[0]+ux*t-q.x,g.a[2]+uz*t-q.z);
    const on=riding&&off<2.5,below=Math.abs(q.y-ly)<2.2&&dq(g.b[0],g.b[2])<20;if(!on&&!below)continue;
    const st=[g.a[0]+ux*.7,ry,g.a[2]+uz*.7],da=Math.hypot(st[0]-p.x,st[2]-p.z);if(da>30)continue;const cost=da+(on?0:dq(g.b[0],g.b[2]));if(cost<bd){bd=cost;best={zip:g,start:st};}}
   return best;}
  // Can the bot walk straight to the player across the roofs (no drop, no step too tall, nothing in the way)?
  function roofLine(P,p,q){const d=Math.hypot(q.x-p.x,q.z-p.z),n=Math.ceil(d/.5);let y=p.y;for(let i=1;i<=n;i++){const k=i/n,x=p.x+(q.x-p.x)*k,z=p.z+(q.z-p.z)*k,f=P.floorAt(x,z,y+.6);
    if(!Number.isFinite(f)||Math.abs(f-y)>.65||P.solid(x,z,f+.3,f+1.6,.2))return false;y=f;}return true;}
  // The nearest edge of the roof the bot stands on, to jump down from when the player has gone.
  function roofEdge(P,p){let best=null;for(let i=0;i<16;i++){const a=i/16*Math.PI*2,ux=Math.sin(a),uz=Math.cos(a);let last=0;
    for(let s=.4;s<=12;s+=.4){const x=p.x+ux*s,z=p.z+uz*s,y=P.floorAt(x,z,p.y+.6);if(!Number.isFinite(y)||y<p.y-2){if(!best||last<best.s)best={s:last,x:p.x+ux*last,z:p.z+uz*last,ux,uz};break;}if(Math.abs(y-p.y)>.65||P.solid(x,z,y+.3,y+1.6,.28))break;last=s;}}
   return best;}
  // Where a bot's feet go: the street, or the roof it is chasing you across (a knock or a fall there keeps it up).
  function botFloor(b,x,z,y){if(b.climb){const f=o.parkour?.()?.floorAt(x,z,y+.6);if(Number.isFinite(f)&&Math.abs(f-y)<.7)return f;return y;}return feetY(x,z,y);}
  function roofStep(next,p){const P=o.parkour?.();if(!P)return false;const y=P.floorAt(next.x,next.z,p.y+.6);return Number.isFinite(y)&&Math.abs(y-p.y)<.65&&!P.solid(next.x,next.z,y+.3,y+1.6,.28);}
  function updateBot(b,dt){
   if(DEAD){if(b.asleep)return;if(b.kind==='mason')dressCarrier(b);if(b.retire&&b.alive&&(!player||posOf(player).distanceTo(b.root.position)>30)){sleepBot(b);return;}if(!b.alive&&b.sleeper&&!chaos()&&clock-b.deathT>12){sleepBot(b);return;}}
   // After a fall the body gets up where it lies, with the get-up clip (character-motion.js); the bot goes with it.
   if(b.model.motion&&!b.model.motion.onGetUp)b.model.motion.onGetUp=off=>{const q=b.root.position,n=q.clone().add(off);if(!blocked(n)){q.x=n.x;q.z=n.z;q.y=botFloor(b,q.x,q.z,q.y);}};
   const nearShadow=!window.edenBaked?.dynamicShadowOnly()||b.root.position.distanceToSquared(camera.position)<22*22;
   if(nearShadow!==b.shadowNear){b.shadowNear=nearShadow;b.root.traverse(n=>{if(n.isMesh)n.castShadow=nearShadow;});b.model.motion?.held()?.mesh?.traverse(n=>{if(n.isMesh)n.castShadow=nearShadow;});}

   if(b.K?.gait&&b.model.motion&&b.model.motion.gait!==b.K.gait)b.model.motion.gait=b.K.gait;
   if(b.K?.look&&!b.dressed)ENEMY()?.dress(T,b);
   updateFlash(b,dt);
   const p=b.root.position;
   if(!b.alive){if(b.respawnAt&&clock>=b.respawnAt){respawnBot(b);return;}if(b.model.motion?.downAmount?.()>0){b.model.animate?.(clock,0);return;}const k=clamp((clock-b.deathT)/.6,0,1);b.root.rotation.x=-k*k*Math.PI/2*.96;b.root.position.y=groundY(p.x,p.z)+k*.15;return;}
   // In the pyramid, watching: face you, follow you with the eyes, nod now and then. Nothing else.
   if(b.hall&&b.watch&&!b.frozen){const q=player?.alive?posOf(player):null;if(q){b.heading=Math.atan2(q.x-p.x,q.z-p.z);b.model.motion?.lookAt?.(eyeOf(player));}
    p.y=hall.floorY;const dw=((b.heading-b.root.rotation.y+Math.PI*3)%TAU)-Math.PI;b.root.rotation.y+=dw*Math.min(1,dt*5);
    if(clock>(b.nodT||0)){b.nodT=clock+rand(6,12);if(Math.random()<.45)b.model.motion?.play?.('nod',{mask:'upper',fade:.2});}
    b.model.animate?.(clock,0);return;}
   if(b.frozen||b.takedown||clock<(b.riseUntil||0)){b.model.animate?.(clock,0);return;}
   // Zone damage
   if(phase==='live'&&!b.hall&&outside(p)>0){b.zoneTick=(b.zoneTick||0)+dt;if(b.zoneTick>=1){b.zoneTick=0;damage(b,zoneDps(),null,{kind:'zone'});if(!b.alive)return;}}
   if(b.model.motion?.downAmount?.()>0){if(b.climb){b.climb=null;b.climbCd=clock+3;}b.model.animate?.(clock,0);return;}
   // A stagger slides the bot along the blow, fast at first then settling; while stunned it can't act.
   if(b.stagger){const st=b.stagger,k=Math.max(0,1-st.t/st.duration),step=st.distance/st.duration*2*k*dt,next=p.clone().addScaledVector(st.dir,step);
    if(b.climb?roofStep(next,p):!blocked(next)){p.x=next.x;p.z=next.z;p.y=botFloor(b,p.x,p.z,p.y);}st.t+=dt;if(st.t>=st.duration)b.stagger=null;}
   if(b.stunT>0){b.stunT-=dt;b.fireT=Math.max(b.fireT,.2);b.bashT=Math.max(b.bashT,.2);b.model.animate?.(clock,0);return;}
   if(clock-b.lastHurt>SHIELD_DELAY&&b.shield<b.shieldMax)b.shield=Math.min(b.shieldMax,b.shield+30*dt);
   b.think-=dt;b.fireT-=dt;b.reloadT-=dt;b.aimT-=dt;b.strafeT-=dt;b.repath-=dt;b.dodgeT-=dt;b.bashT-=dt;
   if(phase==='countdown'){b.model.animate?.(clock,0);return;}
   const eye=eyeOf(b);
   // Perception: closest visible enemy (staggered).
   if(b.think<=0){b.think=rand(.22,.38);
    let best=null,bd=1e9;const sight=b.weapon==='sniper'?120:b.weapon==='rifle'?70:45;
    const attacked=b.seen&&b.seen.alive&&clock-b.lastHurt<4?b.seen:null;
    let reach=b.state==='rush'?4.5:b.weapon==='axe'?9:sight;if(b.K?.sight)reach=lerp(b.K.sight[0],b.K.sight[1],nightLevel());
    for(const c of combatants()){if(c===b||(b.team&&c.team===b.team)||DEAD&&(c!==player||!chaos()&&!b.hall))continue;const raw=posOf(c).distanceTo(p),d=raw/(1+Math.min(POWER_MAX,c.power||0)*.25),glow=(c.power||0)>=POWER_GLOW;if(c===player&&(clock<(player.protectUntil||0)||c!==attacked&&(crowded(b)||!glow&&!noticesPlayer(b,raw))))continue;if((d<reach*(glow?1.6:1)||c===attacked&&d<sight)&&d<bd&&(b.kind==='zombie'&&d<6||los(eye,eyeOf(c)))){best=c;bd=d;}}
    if(best&&chaos())chaosUntil=Math.max(chaosUntil,clock+14);// while one of them sees you it is not over
    if(best&&(b.state!=='fight'||b.target!==best)){if(b.target!==best)b.aimT=b.reaction;b.target=best;b.state='fight';}
    if(b.kind==='rival'&&b.state==='fight'&&b.target&&!attacked&&b.weapon==='axe'&&posOf(b.target).distanceTo(p)>12){b.state='loot';b.target=null;b.goal=null;}
    if(!best&&b.state==='fight'&&(!b.target?.alive||DEAD&&!b.hall&&crowded(b)||b.target===player&&clock<(player.protectUntil||0)||posOf(b.target).distanceTo(p)>60)){b.state='roam';b.target=null;b.goal=null;}
    if(b.kind!=='rival'||DEAD){if(b.state!=='fight')kindRoam(b,p);}else{
    // Heal when safe
    if(b.state!=='fight'&&b.hp<60&&(b.heals.medkit||b.heals.bandage)&&clock-b.lastHurt>4){if(b.heals.medkit){b.heals.medkit--;b.hp=Math.min(100,b.hp+60);}else{b.heals.bandage--;b.hp=Math.min(75,b.hp+15);}}
    // Zone pressure
    if(zone&&phase==='live'&&b.state!=='fight'&&(outside(p)>-4||(zone.state==='shrink'&&Math.hypot(p.x-zone.to.c.x,p.z-zone.to.c.z)>zone.to.r-3))){b.state='zone';b.goal=zone.state==='shrink'?zone.to.c.clone():zone.center.clone();b.goal.x+=rand(-3,3);b.goal.z+=rand(-3,3);b.path=findPath(p,b.goal);}
    // Pages: carriers head for the temple once it opens; the rest hunt whoever was pinged.
    if(b.state!=='fight'){const mine=pagesOf(b);
     if(mine&&nightLevel()>.5){const t=temple();if(!b.goal||b.goal.distanceTo(t)>1){b.goal=t;b.path=findPath(p,t);}b.state='roam';}
     else if(huntStrongest(b,p)){}
     else if(pinged&&pinged!==b&&pinged.alive&&clock<pingUntil&&(b.id.charCodeAt(b.id.length-1)+round)%3<2){const tp=posOf(pinged);if(tp.distanceTo(p)<90&&(!b.goal||b.goal.distanceTo(tp)>6)){b.goal=tp.clone();b.path=findPath(p,b.goal);b.state='roam';}}}
    // Loot decisions
    if(b.state==='rush'){const c=chests.filter(c=>!c.open).sort((x,y)=>x.pos.distanceTo(p)-y.pos.distanceTo(p))[0];if(c){if(b.goal!==c.pos){b.goal=c.pos;b.path=[c.pos.clone()];}}else b.state='loot';}
    if(b.state==='loot'||b.state==='roam'){
     const want=loot.map(l=>({l,s:botWants(b,l)/(1+l.pos.distanceTo(p)*.08)})).filter(x=>x.s>.05&&x.l.pos.distanceTo(p)<70).sort((x,y)=>y.s-x.s)[0];
     if(want){if(b.goal!==want.l.pos){b.goal=want.l.pos;b.path=findPath(p,want.l.pos);}b.state='loot';}
     else if(!b.goal||p.distanceTo(b.goal)<2.5){const lp=pages.find(pg=>pg.loot&&(b.id.charCodeAt(3)+pg.i)%4===0);if(lp){b.goal=lp.loot.pos;b.path=findPath(p,b.goal);b.state='roam';}else{const lm=pick(layout.landmarks);b.goal=new T.Vector3(lm.x+rand(-3,3),0,lm.z+lm.d/2+3+rand(-2,2));if(phase==='live'&&outside(b.goal)>-3)b.goal=zone.center.clone();b.path=findPath(p,b.goal);b.state='roam';}}
    }
    }
   }
   // Interact
   if(b.state==='rush'||b.state==='loot'){
    for(const c of chests)if(!c.open&&c.pos.distanceTo(p)<1.4){openChest(c,b);b.model.motion?.play?.('chestOpen',{speed:1.6,fade:.1});b.goal=null;b.state='loot';}
    for(const l of loot.slice())if(!l.vel&&l.pos.distanceTo(p)<1.3&&botWants(b,l)>0){botTake(b,l);b.model.motion?.play?.('pickup',{speed:1.8,fade:.08,mask:'upper'});}
   }
   // Movement + combat
   let move=new T.Vector3(),speed=3.6;
   if(b.state==='fight'&&b.target?.alive){
    const tp=posOf(b.target),to=tp.clone().sub(p);to.y=0;const dist=to.length();to.normalize();
    b.heading=Math.atan2(to.x,to.z);b.model.motion?.aimAt?.(eyeOf(b.target).add(new T.Vector3(0,-.3,0)));
    const id=b.weapon,w=W(id);
    // Bot melee uses the shared moves: the swing is telegraphed for its windup, then lands if you are still in reach.
    if(id==='axe'){move.copy(to);const claw=!!b.K?.unarmed;speed=claw?(dist<3?3.3:1.6):5;const m=claw?{...botMove('botBash'),damage:b.K.hit,reach:1.75}:botMove('botChop');if(dist<1.8&&b.fireT<=0){b.fireT=m.windup+m.recover+(claw?.35:0);telegraph(b,m,claw?(window.GardenAnim?.has?.('zScratch')?'zScratch':pick(['hook','swingA'])):Math.random()<.5?'swingA':'swingB');setTimeout(()=>botStrike(b,m,claw?'melee':'axe'),m.windup*1000);}}
    else{
     let ideal=id==='pump'?6:id==='smg'?12:id==='pistol'?14:id==='sniper'?45:24;
     if(b.target===player&&player.shield<=0)ideal*=.55; // smells blood: closes in while your shield is down
     if(b.strafeT<=0){b.strafeT=rand(.35,1.1);b.strafe*=Math.random()<.6?-1:1;}
     if(dist<2.2&&b.bashT<=0){const m=botMove('botBash');b.bashT=m.windup+m.recover;telegraph(b,m,'hook');setTimeout(()=>botStrike(b,m,'melee'),m.windup*1000);}
     // Smelling blood (you are reloading or your shield is down) and close: the bot charges in for a tackle.
     if(b.target===player&&!b.lunge&&dist>1.8&&dist<6&&Math.abs(tp.y-p.y)<1.2&&clock>(b.lungeCd||0)&&(player.shield<=0||combat.inspect().action==='reload')&&Math.random()<dt*1.2){b.lunge={t:0,dir:to.clone()};b.lungeCd=clock+7;b.model.motion?.play?.('dash',{fade:.06,speed:1.3});}
     if(b.lunge){b.lunge.t+=dt;move.copy(b.lunge.dir);speed=9;b.heading=Math.atan2(b.lunge.dir.x,b.lunge.dir.z);
      if(dist<1.15){const dir=b.lunge.dir.clone();b.lunge=null;
       const M=window.EdenMelee,g=combat.guard?.(),look=camera.getWorldDirection(new T.Vector3()).setY(0).normalize();
       const guarded=M&&g&&!o.dodging?.()?M.defend(g,{kind:'tackle',facing:look.dot(dir.clone().negate())>Math.cos(1.2)}):'hit';
       if(o.dodging?.()){announce('DODGED');b.model.motion?.knockdown?.(dir,1.5);b.tackledUntil=clock+2;chime([660,880],.06,.05);}
       // Parried, the charge is turned and the bot goes down; blocked, it bounces off with your gun still in hand.
       else if(guarded==='parried'){M.land('parried',{hitStop:ms=>o.hitStop?.(ms)});b.model.motion?.knockdown?.(dir.clone().negate().add(dir.clone().multiplyScalar(.2)),1.7);b.tackledUntil=clock+2.4;}
       else if(guarded==='blocked'){M.land('blocked',{hitStop:ms=>o.hitStop?.(ms),combo:false});damage(player,4,b,{weapon:'melee',dir:dir.clone(),guarded:true});stagger(b,dir.clone().negate(),1,.35);b.stunT=.8;}
       else{if(guarded==='broken')M.land('broken',{hitStop:ms=>o.hitStop?.(ms),combo:false});tackled(b,dir);}}
      else if(b.lunge.t>.7)b.lunge=null;}
     const side=new T.Vector3(to.z,0,-to.x).multiplyScalar(b.strafe);if(!b.lunge){move.copy(side).addScaledVector(to,dist>ideal+4?1:dist<ideal-4?-.7:0);speed=dist>ideal+10?4.8:2.6;}
     if(b.dodgeT>0&&!b.lunge){move.copy(side).multiplyScalar(1.6).addScaledVector(to,.2);speed=4.6;}
     const gun=b.weapons[id];
     if(gun.loaded<=0&&b.reloadT<=0){const r=b.reserve[w.ammo]||0;if(r>0){b.reloadT=id==='pump'?2.4:2;b.pendingReload=true;b.model.motion?.play?.('pistolReload',{mask:'upper',arms:true,fade:.12,speed:1.67/(id==='pump'?2.4:2)});}else{delete b.weapons[id];setBotWeapon(b,botBestWeapon(b));}}
     if(b.pendingReload&&b.reloadT<=0){const r=b.reserve[w.ammo]||0,take=Math.min(w.mag-gun.loaded,r);gun.loaded+=take;b.reserve[w.ammo]=r-take;b.pendingReload=false;}
     if(b.aimT<=0&&b.fireT<=0&&gun.loaded>0&&b.reloadT<=0&&dist<(w.range||80)){
      b.fireT=Math.max(w.interval,id==='sniper'?2.2:id==='pump'?1:w.auto?w.interval*1.6:.42)*rand(1,1.4);gun.loaded--;botShoot(b,b.target,w,dist);}
    }
   }else if(b.path.length){b.model.motion?.aimAt?.(null);
    const wp=b.path[0];const to=wp.clone().sub(p);to.y=0;if(to.length()<.8){b.path.shift();}else{move.copy(to.normalize());b.heading=Math.atan2(move.x,move.z);}
    speed=b.state==='rush'||b.state==='zone'?5:3.6;
   }else if(b.goal&&b.state!=='fight'){b.path=findPath(p,b.goal);}
   // Chases over the rooftops: with you up on a roof, the bot hunting you runs to the wall below you, climbs it hand
   // over hand, pulls itself over the edge and keeps after you across that roof; if you leave the roof it goes back to
   // its edge and jumps down. (No climbing in the pyramid hall or for the dead.)
   {const P=o.parkour?.();if(P&&!b.hall){const q=b.target===player&&player?.alive?posOf(player):null;
    if(!b.climb&&q&&b.state==='fight'&&q.y-p.y>3&&clock>(b.climbCd||0)&&Math.hypot(q.x-p.x,q.z-p.z)<35){b.climbCd=clock+1.5;b.climb=climbPlan(P,p,q);if(b.climb)climbStarts++;}
    const c=b.climb;
    if(c){c.t+=dt;
     if(c.phase==='run'){if(!q||q.y-p.y<2||c.t>9){b.climb=null;b.climbCd=clock+4;}else{const dx=c.fx-p.x,dz=c.fz-p.z,d=Math.hypot(dx,dz);if(d<.5){c.phase='up';c.t=0;b.heading=Math.atan2(c.ux,c.uz);b.mv?.set(0,0,0);p.x=c.fx;p.z=c.fz;}else{move.set(dx/d,0,dz/d);speed=5.4;b.heading=Math.atan2(dx,dz);b.path=[];}}}
     if(c.phase==='leave'){const dx=c.ix-p.x,dz=c.iz-p.z,d=Math.hypot(dx,dz);if(d<.5||c.t>8){c.phase='down';c.t=0;c.ix=p.x;c.iz=p.z;}else{move.set(dx/d,0,dz/d);speed=4.6;b.heading=Math.atan2(dx,dz);}}
     if(c.phase==='up'||c.phase==='over'||c.phase==='zip'||c.phase==='down'||c.phase==='fall'){b.fireT=Math.max(b.fireT,.3);b.aimT=Math.max(b.aimT,.2);b.model.motion?.aimAt?.(null);
      if(c.phase==='up'){p.y=Math.min(c.top-1.2,p.y+2.7*dt);b.model.motion?.traversal?.({kind:'wallclimb',time:c.t,duration:0,vertical:1,lateral:0,moving:true,speed:2.4});if(p.y>=c.top-1.2-1e-3){c.phase='over';c.t=0;c.from=p.clone();}}
      else if(c.phase==='over'){const k=Math.min(1,c.t/.55),e=k*k*(3-2*k);p.x=c.from.x+(c.ix-c.from.x)*e;p.z=c.from.z+(c.iz-c.from.z)*e;p.y=c.from.y+(c.top-c.from.y)*Math.min(1,k*1.6);b.model.motion?.traversal?.({kind:'climb',time:c.t,duration:.55});if(k>=1){c.phase='roof';c.t=0;p.y=c.top;b.model.motion?.traversal?.(null);}}
      else if(c.phase==='zip'){const g=c.zip,dx=g.b[0]-g.a[0],dy=g.b[1]-g.a[1],dz=g.b[2]-g.a[2],L=Math.hypot(dx,dy,dz);
       c.sp=Math.max(2,Math.min(14,c.sp+(9.8*Math.max(.1,-dy/L)*1.6-.03*c.sp*c.sp)*dt));c.u=Math.min(.97,c.u+c.sp*dt/L);
       const x=g.a[0]+dx*c.u,y=g.a[1]+dy*c.u,z=g.a[2]+dz*c.u,fl=P.floorAt(x,z,y-.3);let feet=y-2.27;if(Number.isFinite(fl)&&feet<fl+.12)feet=fl+.12;p.set(x,feet,z);b.heading=Math.atan2(dx,dz);
       b.model.motion?.traversal?.({kind:'bar',time:c.t,duration:0,moving:true,speed:1});
       if(c.u>=.97){b.model.motion?.traversal?.(null);const f=P.floorAt(x,z,feet+.6);c.via=null;c.lost=0;if(Number.isFinite(f)&&feet-f<1.5){p.y=f;c.phase='roof';c.t=0;b.model.motion?.play?.('jumpLand',{fade:.06,speed:1.3});}else{c.phase='fall';c.t=0;c.vy=0;b.model.motion?.play?.('jumpLoop',{fade:.1});}}}
      else if(c.phase==='down'){const k=Math.min(1,c.t/.3);if(k<=dt/.3+1e-6){c.ox=c.fx-c.ux*.5;c.oz=c.fz-c.uz*.5;c.sx=p.x;c.sz=p.z;b.heading=Math.atan2(-c.ux,-c.uz);}p.x=c.sx+(c.ox-c.sx)*k;p.z=c.sz+(c.oz-c.sz)*k;if(k>=1){c.phase='fall';c.t=0;c.vy=2.2;b.model.motion?.play?.('jumpLoop',{fade:.1});}}
      else{c.vy-=21.75*dt;p.y+=c.vy*dt;const g=feetY(p.x,p.z,Math.min(p.y,5));if(p.y<=g){p.y=g;b.climb=null;b.climbCd=clock+3;b.model.motion?.play?.('jumpLand',{fade:.06,speed:1.3});}}
      const dh=((b.heading-b.root.rotation.y+Math.PI*3)%TAU)-Math.PI;b.root.rotation.y+=dh*Math.min(1,dt*10);b.model.animate?.(clock,0);return;}
     if(c.phase==='roof'){const near=q&&Math.abs(q.y-p.y)<2.2&&!c.via&&(Math.hypot(q.x-p.x,q.z-p.z)<7||roofLine(P,p,q));
      if(near)c.lost=0;else if(!c.via&&q&&clock>(c.look||0)){c.look=clock+.4;const r=roofRoute(P,p,q);if(r){c.lost=0;c.viaT=0;if(r.zip){c.phase='tozip';c.zip=r.zip;c.via=[r.start];}else c.via=r.via;routes++;}}
      if(!near&&!c.via){c.lost=(c.lost||0)+dt;if(c.lost>1.4){c.phase='leave';c.t=0;const e=roofEdge(P,p);if(e){c.ix=c.fx=e.x;c.iz=c.fz=e.z;c.ux=-e.ux;c.uz=-e.uz;}}}}
     if(c.via&&(c.phase==='roof'||c.phase==='tozip')){c.viaT=(c.viaT||0)+dt;const w=c.via[0],dx=w[0]-p.x,dz=w[2]-p.z,d=Math.hypot(dx,dz);
      if(d<.45){c.via.shift();if(!c.via.length){c.via=null;if(c.phase==='tozip'){c.phase='zip';c.t=0;c.u=.03;c.sp=3;}}}
      else if(c.viaT>14){c.via=null;c.phase='roof';}else{move.set(dx/d,0,dz/d);speed=5;b.heading=Math.atan2(dx,dz);b.path=[];}}
    }}}
   const roofing=b.climb&&(b.climb.phase==='roof'||b.climb.phase==='leave'||b.climb.phase==='tozip');
   // Steering + collisions (with separation so bots don't stack)
   for(const o2 of bots){if(o2===b||!o2.alive)continue;const dx=p.x-o2.root.position.x,dz=p.z-o2.root.position.z,d=Math.hypot(dx,dz);if(d<1.1&&d>1e-4){move.x+=dx/d*(1.1-d)*2.2;move.z+=dz/d*(1.1-d)*2.2;}}
   // Walking into a bot shoulders it aside; running into it staggers it.
   if(player?.alive){const q=posOf(player),dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);if(Math.abs(p.y-q.y)<1&&d<.9&&d>1e-4){const push=(.9-d)*(1+(player.speed||0)*.4);const np=p.clone();np.x+=dx/d*push*dt*6;np.z+=dz/d*push*dt*6;if(!blocked(np)){p.x=np.x;p.z=np.z;}
    if((player.speed||0)>4.8&&clock-b.lastFlinch>.9){b.lastFlinch=clock;b.model.motion?.hit?.(new T.Vector3(dx/d,0,dz/d),.9);}}}
   if(b.kind==='zombie'){if(b.state!=='fight')speed=Math.min(speed,1.1);}else if(b.K?.speed)speed*=b.K.speed*(b.K.nightSpeed?lerp(1,b.K.nightSpeed/b.K.speed,nightLevel()):1);
   if(DEAD&&!b.hall&&!chaos()&&b.state!=='fight')speed=Math.min(speed,b.kind==='order'&&b.leader!==b?1.5:1.25);
   if((b.limpT||0)>0){b.limpT-=dt;speed*=.62;} // a leg that was shot
   // Bodies have weight: the bot eases up to the speed and heading it wants (about a quarter second) and brakes a little
   // harder than it starts, so a change of mind or a strafe flip curves instead of snapping, and the legs read a steady pace.
   b.mv??=new T.Vector3();const want=move.lengthSq()>0?move.normalize().multiplyScalar(speed):move.set(0,0,0);
   {const reverse=b.mv.lengthSq()>.25&&want.lengthSq()>.25&&b.mv.dot(want)<0,rate=!want.lengthSq()?9:reverse?10:7;b.mv.lerp(want,1-Math.exp(-rate*dt));if(b.mv.lengthSq()<.0025)b.mv.set(0,0,0);}
   if(b.mv.lengthSq()>0){const next=p.clone().addScaledVector(b.mv,dt);
    if(roofing?roofStep(next,p):b.hall?!hallBlocked(next):(!blocked(next)||DEAD&&blocked(p))&&next.x>B[0]+1&&next.x<B[1]-1&&next.z>B[2]+1&&next.z<B[3]-1){p.x=next.x;p.z=next.z;}
    else{b.mv.multiplyScalar(.3);if(b.goal&&b.repath<=0){b.repath=1.5;b.path=findPath(p,b.goal,DEAD?1:3);/* every cell, from the middle of this one: off the corner it is caught on */}}}
   const pace=b.mv.length();b.stride=Math.min(1,pace/Math.max(.5,speed||3.6));
   if(b.hall)p.y=hall.floorY;else if(roofing){const y=o.parkour?.()?.floorAt(p.x,p.z,p.y+.6);if(Number.isFinite(y)&&Math.abs(y-p.y)<.7)p.y=y;}else{const y=feetY(p.x,p.z,p.y);p.y=y<p.y?Math.max(y,p.y-dt*9):y;} // steps up at once, falls off an edge rather than teleporting down
   // The body turns at a person's rate (at most about 9 rad/s), not in a snap.
   {const dh=((b.heading-b.root.rotation.y+Math.PI*3)%TAU)-Math.PI;b.root.rotation.y+=Math.sign(dh)*Math.min(Math.abs(dh)*Math.min(1,dt*8),9*dt);}
   if(animateNow(b))b.model.animate?.(clock,Math.min(1,pace/4.2));
  }
  // A bot's muzzle flash lights the bot and what stands beside it for a frame or two. One light, added once with the
  // arena (while Beyond Eden loads) and never removed; it rests at intensity 0 and the nearest shot takes it. It lives in
  // the arena group, not on the scene: worlds.js then draws it through its fixed pool of point lights (no change to the
  // light count, so no shader recompiles), and night-road.js, which re-levels the scene's own lights, leaves it alone.
  // As a point light it also takes the bake's lamp shadow in Beyond Eden (eden-baked-light.js).
  let muzzleLight=null,muzzleT=0,muzzlePeak=0,muzzleHold=0;const MUZZLE_LIFE=.06,MUZZLE_POWER={pistol:6,smg:6,rifle:7.5,sniper:9,pump:9};
  function botFlash(b,from,dir,w){
   if(!muzzleLight)return;const d=from.distanceTo(camera.position);if(d>45)return;
   // Another flash still burning nearer the camera keeps the light.
   if(muzzleT>0&&muzzleLight.userData.d<d)return;
   muzzleLight.position.copy(from).addScaledVector(dir,.7);muzzleLight.position.y+=.08; /* from is the grip: out past the muzzle, so the body is lit, not burnt */muzzleLight.userData.d=d;
   muzzlePeak=(MUZZLE_POWER[w.id]||6)*rand(.85,1.15);muzzleT=MUZZLE_LIFE;muzzleLight.intensity=muzzlePeak;muzzleLight.color.setHSL(.085+rand(-.01,.01),1,.62);
  }
  function updateMuzzle(dt){if(!muzzleLight||muzzleT<=0)return;if(muzzleHold>0){muzzleHold-=dt;return;}muzzleT=Math.max(0,muzzleT-dt);const k=muzzleT/MUZZLE_LIFE;muzzleLight.intensity=muzzlePeak*k*k;}
  function botShoot(b,target,w,dist){
   const held=b.model.motion?.held?.()?.mesh,from=(held?.parent?held:b.hand).getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.05,0));
   window.edenNoise?.(from,'shot');
   const aim=eyeOf(target);aim.y-=rand(.1,.55);
   const moving=target===player?(player.speed||0):target.stride*3.6;
   let p=b.skill*clamp(1.15-dist/((w.range||80)*.8),.12,1)*(1-clamp(moving/7,0,.45));
   if(w.id==='pump')p=clamp(1.2-dist/18,0,1)*.9;
   const hit=Math.random()<p;
   const dir=aim.clone().sub(from).normalize();
   if(!hit){const off=new T.Vector3(rand(-1,1),rand(-.5,1),rand(-1,1)).multiplyScalar(dist*.04+.3);dir.copy(aim.clone().add(off).sub(from).normalize());}
   botFlash(b,from,dir,w);
   const far=from.clone().addScaledVector(dir,w.range||120),wt=segBlocked(from,far),wallD=wt===null?999:wt*(w.range||120);
   const th=hit?hitTest(from,dir,wallD,b):null;
   if(th){const head=Math.random()<.12;const dmg=(w.botDmg??w.dmg)*(w.id==='pump'?clamp(1.3-dist/20,.3,1.2)*5:1)*(head?1.8:1);
    combat.remoteShot({from,to:th.point,weapon:w.id});damage(th.c,dmg,b,{weapon:w.id,head,dir});}
   else{const end=wt===null?from.clone().addScaledVector(dir,Math.min(60,dist+20)):from.clone().addScaledVector(dir,wallD);combat.remoteShot({from,to:end,weapon:w.id});}
  }

  /* ---------------------------------------------------------------- player */
  function playerTake(l){
   if(l.item.type!=='page'){o.onPlayerAction?.('pickup');snd('loot-pickup',null,.5);}
   const it=l.item;const ars=combat.arsenal;
   if(it.type==='page'){takePage(player,l);chime([784,1175],.07,.11);snd('page-pickup',null,.6);const n=pagesOf(player),inT=pages.filter(pg=>pg.state==='delivered').length;const got=window.edenBag?.collect(it.fair),carry=`${n} CARRIED · ${inT}/${PAGE_COUNT} IN THE TEMPLE`;hud?.pageNote(got?(got.fresh?'NEW PAGE':'PAGE')+' · '+got.n+' OF '+got.total+' IN YOUR BAG':'PAGE COLLECTED',(got?.page.title||infoOf(it.page)?.title||'A lost page').toUpperCase(),`${carry} · ${nightLevel()>.5?'THE TEMPLE IS OPEN':'THE TEMPLE OPENS WITH THE WATCH'}`,got?.src);hud.update();return;}
   if(it.type==='weapon'){
    const inv=ars.inspect();const guns=inv.owned.filter(id=>!['axe','c4'].includes(id));
    if(inv.owned.includes(it.weapon)&&(it.variant||null)!==(ars.variantOf?.(it.weapon)||null)){
     // Same class, different gun: trade the carried one (and what is in it) for this one.
     const old=ars.variantOf(it.weapon),loaded=ars.drop(it.weapon),d=rollItem({weapon:it.weapon,variant:old});d.loaded=loaded;d.droppedAt=clock;const p=posOf(player);dropItem(d,p.x+rand(-.5,.5),p.z+rand(-.5,.5));
     ars.give(it.weapon,it.loaded,it.variant);combat.equip(it.weapon);toast(it.label);removeLoot(l);hud.update();return;}
    if(inv.owned.includes(it.weapon)){ars.addAmmo(W(it.weapon).ammo,it.loaded);toast('+'+it.loaded+' '+AMMO_LABEL[W(it.weapon).ammo]);removeLoot(l);return;}
    if(guns.length>=2){const cur=combat.inspect().weapon;const swap=guns.includes(cur)?cur:guns[0];const old=ars.variantOf?.(swap)||null,loaded=ars.drop(swap);const d=rollItem({weapon:swap,variant:old});d.loaded=loaded;d.droppedAt=clock;const p=posOf(player);dropItem(d,p.x+rand(-.5,.5),p.z+rand(-.5,.5));}
    ars.give(it.weapon,it.loaded,it.variant);const [t,n]=AMMO_FOR[it.weapon]||[];if(t&&!(inv.reserve[t]>0))ars.addAmmo(t,Math.round(n*.5));combat.equip(it.weapon);
   }else if(it.type==='armor'){
    if(player.garment&&player.armor>0&&!player.garment.diamond){const p=posOf(player);dropItem({type:'armor',armor:Math.round(player.armor),garment:player.garment,rarity:player.garment.rarity,label:player.garment.name.toUpperCase()+' · '+Math.round(player.armor)+' ARMOR'},p.x+.6,p.z);}
    player.armor=it.armor;player.armorMax=Math.max(it.armor,player.garment?.armor||0);player.garment=it.garment;player.worn.add(it.garment);
   }else if(it.type==='ammo')ars.addAmmo(it.ammo,it.count);
   else if(it.type==='heal')player.heals[it.heal]+=it.count;
   else if(it.type==='c4'&&it.variant==='frag'&&ars.addGrenades){ars.addGrenades(it.count,9);}
   else if(it.type==='c4'){const inv=ars.inspect();if(!inv.owned.includes('c4'))ars.give('c4',0,it.variant);else if((it.variant||null)!==(ars.variantOf?.('c4')||null))ars.setVariant?.('c4',it.variant);ars.addAmmo('c4',it.count);}
   toast(it.label);removeLoot(l);hud.update();
  }
  function useHeal(){
   if(!player?.alive||player.healing)return;const kind=player.heals.medkit&&player.hp<70?'medkit':player.heals.bandage&&player.hp<75?'bandage':player.heals.medkit&&player.hp<100?'medkit':null;
   if(!kind){toast(player.hp>=100?'FULL HEALTH':'NOTHING TO HEAL WITH');return;}
   player.healing={kind,t:0,dur:kind==='medkit'?3.2:1.6};snd('heal',null,.6);
  }
  function updatePlayer(dt){
   if(!player.alive)return;
   const p=posOf(player);
   updateMomentumLanding(p,dt);
   if(clock-player.lastHurt>SHIELD_DELAY&&player.shield<player.shieldMax){if(!player.recharging){player.recharging=true;chime([392,523,659],.06);}player.shield=Math.min(player.shieldMax,player.shield+45*dt);hud.update();}else if(player.shield>=player.shieldMax)player.recharging=false;
   if(player.last){player.speed=Math.hypot(p.x-player.last.x,p.z-player.last.z)/Math.max(dt,1e-3);}player.last=p.clone();
   if(phase==='live'&&outside(p)>0){player.zoneTick=(player.zoneTick||0)+dt;if(player.zoneTick>=1){player.zoneTick=0;damage(player,zoneDps(),null,{kind:'zone'});}}
   if(player.healing){const h=player.healing;h.t+=dt;if(clock-player.lastHurt<.05&&h.t>.2){player.healing=null;toast('HEAL INTERRUPTED');}
    else if(h.t>=h.dur){player.heals[h.kind]--;player.hp=Math.min(h.kind==='medkit'?100:75,player.hp+(h.kind==='medkit'?60:15));player.healing=null;}}
   // Pages are picked up just by walking over them.
   for(const l of loot)if(l.item.type==='page'&&!l.vel&&Math.hypot(l.pos.x-p.x,l.pos.z-p.z)<1.1&&Math.abs(l.pos.y-p.y)<1.3){playerTake(l);break;}
   // No prompts on screen: walking over something useful takes it, and walking up to a chest opens it. F or E is only
   // needed to trade a gun you carry for the one at your feet.
   for(const c of chests)if(!c.open&&Math.hypot(c.pos.x-p.x,c.pos.z-p.z)<1.5&&Math.abs(c.pos.y-p.y)<1.4){openChest(c,player);break;}
   for(const l of loot){if(l.vel||l.item.type==='page'||l.item.droppedAt>clock-3||Math.hypot(l.pos.x-p.x,l.pos.z-p.z)>1.05||Math.abs(l.pos.y-p.y)>1.3)continue;const it=l.item,inv=combat.arsenal.inspect();if(!inv)break;
    if(it.type==='weapon'&&!inv.owned.includes(it.weapon)&&inv.owned.filter(id=>!['axe','c4'].includes(id)).length>=2)continue;
    if(it.type==='armor'&&it.armor<=player.armor)continue;
    playerTake(l);break;}
   // Chest + pickup prompts
   const fwd=new T.Vector3(0,0,-1).applyQuaternion(camera.quaternion);let best=null,bs=0;
   for(const c of chests){if(c.open)continue;const d=c.pos.distanceTo(p);if(d<2.2){const s=(2.2-d)+Math.max(0,fwd.dot(c.pos.clone().sub(camera.position).normalize()));if(s>bs){bs=s;best={chest:c};}}}
   // A gun in the air within reach can be caught.
   for(const l of loot){if(!l.vel||l.item.type==='page')continue;const g=l.group.position;const d=Math.hypot(g.x-p.x,g.z-p.z);if(d<2.4&&g.y>p.y+.4){const s=4+(2.4-d);if(s>bs){bs=s;best={loot:l,catch:true};}}}
   for(const l of loot){if(l.vel||Math.abs(l.pos.y-p.y)>1.4)continue;const d=Math.hypot(l.pos.x-p.x,l.pos.z-p.z);if(d<2){const s=(2-d)+Math.max(0,fwd.dot(l.pos.clone().sub(camera.position).normalize()))*1.2;if(s>bs){bs=s;best={loot:l};}}}
   if(forge&&!best?.catch){const fp=forge.pos;if(Math.hypot(fp.x-p.x,fp.z-p.z)<2.8){player.focus={forge:true};const off=forgeOffer();hud.prompt(off.text,off.ok?'epic':'rare');return;}}
   if(player.hold){player.focus=null;hud.prompt(holdPrompt(),'epic');return;}
   if(player.takedown){player.focus=null;hud.prompt(null);return;}
   {const td=takedownTarget();if(td){player.focus={takedown:td};hud.prompt('TAKE DOWN · '+td.name,'epic');return;}}
   // The collecting box of a building site (nu-apple-chip.js), when there is nothing nearer to pick up.
   if(!best){const c=DEAD?null:window.nuAppleChip?.offer(p);if(c){player.focus={chip:c};hud.prompt(c.text,c.ok?'epic':'rare',c.what==='paid'?'note':true);return;}}
   player.focus=best;hud.prompt(best?.catch?'CATCH '+best.loot.item.label:best?best.chest?'OPEN CHEST':(best.loot.item.type==='weapon'&&(combat.arsenal.inspect()?.owned||[]).filter(id=>!['axe','c4'].includes(id)).length>=2&&!(combat.arsenal.inspect()?.owned||[]).includes(best.loot.item.weapon)?'SWAP FOR ':'PICK UP ')+best.loot.item.label:null,best?.loot?.item.rarity);
  }
  function interact(){
   if(phase!=='live'||!player?.alive)return true;
   if(DEAD&&ramDoor())return true;
   if(atGate())return gather('gate'),true;const f=player.focus;if(!f)return false;
   if(f.forge){refineGun();return true;}
   if(f.chip){window.nuAppleChip?.pay(f.chip);hud.showCash?.();return true;}
   if(f.takedown){if(!startTakedown(f.takedown))announce('NO ROOM FOR A TAKEDOWN');return true;}
   if(f.chest)openChest(f.chest,player);else{if(f.catch){if(!loot.includes(f.loot))return;announce('CAUGHT · '+f.loot.item.label);chime([523,784],.06,.05);}playerTake(f.loot);}
   return true;
  }

  /* ---------------------------------------------------------------- enemies (battle-enemies.js) and cash */
  // Agents track you across the district; zombies drift about their horde's ground and come for anyone within 45 m;
  // the hooded walk behind their leader between the landmarks, and come for you from further away at night.
  function kindRoam(b,p){
   if(DEAD){deadRoam(b,p);return;}
   b.state='roam';const pp=player?.alive?posOf(player):null,dp=pp?pp.distanceTo(p):1e9;let goal=null;
   const wander=(c,r)=>{for(let i=0;i<6;i++){const g=new T.Vector3(c.x+rand(-r,r),0,c.z+rand(-r,r));if(!blocked(g)&&g.x>B[0]+2&&g.x<B[1]-2&&g.z>B[2]+2&&g.z<B[3]-2)return g;}return null;};
   const arrived=!b.goal||p.distanceTo(b.goal)<2.5;
   if(b.kind==='agent'){if(pp&&dp<(b.K.hunts||140))goal=pp;else if(arrived)goal=wander(CENTER,40);}
   else if(b.kind==='zombie'){if(pp&&dp<45)goal=pp;else if(arrived)goal=wander(hordeHome||p,12);}
   else if(b.kind==='order'){const lead=b.leader?.alive&&b.leader!==b?b.leader:null;
    if(lead&&!(pp&&dp<12)){goal=lead.root.position.clone().add(b.slot.clone().applyAxisAngle(new T.Vector3(0,1,0),lead.root.rotation.y));}
    else if(pp&&dp<(nightLevel()>.5?70:35))goal=pp;
    else if(arrived){const lm=pick(layout.landmarks);goal=new T.Vector3(lm.x+rand(-3,3),0,lm.z+lm.d/2+3+rand(-2,2));}}
   if(goal&&(!b.goal||b.goal.distanceTo(goal)>(b.kind==='order'?2:4))){b.goal=goal.clone();b.path=findPath(p,b.goal);}
  }
  let hordeHome=null;
  function spawnFor(b){
   if(b.kind==='zombie'&&hordeHome){for(let i=0;i<8;i++){const q=new T.Vector3(hordeHome.x+rand(-6,6),0,hordeHome.z+rand(-6,6));if(!blocked(q))return q;}}
   if(b.kind==='order'&&b.leader?.alive&&b.leader!==b){const l=b.leader.root.position,q=new T.Vector3(l.x+rand(-2,2),0,l.z+rand(-2,2));if(!blocked(q))return q;}
   return farSpawn();
  }
  // How many of each, by device: phones carry fewer bodies. ?enemies=0 turns the new kinds off (rivals only, as before).
  function lineup(){
   const lite=!!(typeof window.edenRenderProfile==='function'?window.edenRenderProfile():window.edenRenderProfile)?.mobile,off=/[?&]enemies=0/.test(location.search)||!window.EdenEnemies;
   if(ALONE)return [];if(DEAD)return (lite?[['mason',3],['order',2],['agent',1],['rival',2]]:[['mason',3],['order',4],['agent',2],['rival',3]]);
   return off?[['rival',7]]:[['rival',lite?4:5],['agent',2],['order',3],['zombie',lite?3:6]];
  }
  function payKill(target,meta){
   const W2=window.EdenWallet;if(!W2)return;snd('cash',null,.35,{delay:.25});const K=target.K||{},head=meta.head||meta.zone==='head';
   const pay=Math.round((K.cash||100)*(head?1.5:1))+(meta.finisher?25:0);W2.add(pay,'kill');
   hud?.cash?.(`+${W2.format(pay)}${K.label?' · '+K.label:''}${head?' · HEAD':''}`);
  }
  // The black market: spend cash on what the district hands out. Bought things land at your feet and are taken at once.
  const MARKET=[
   {id:'ammo',label:'AMMO · GUN IN HAND',price:60},{id:'bandage',label:'BANDAGES ×2',price:80},{id:'medkit',label:'MEDKIT',price:180},
   {id:'armor',label:'ARMOR PIECE',price:250},{id:'c4',label:'EXPLOSIVES',price:300},
   {id:'pump',label:'PUMP SHOTGUN',price:450},{id:'smg',label:'SMG',price:600},{id:'rifle',label:'RIFLE',price:900},{id:'sniper',label:'SNIPER RIFLE',price:1400}];
  function marketItem(id){
   if(id==='ammo'){const cur=combat.inspect().weapon,a=AMMO_FOR[cur];if(!a)return null;return {type:'ammo',ammo:a[0],count:a[1],rarity:'common',label:AMMO_LABEL[a[0]]+' AMMO ×'+a[1]};}
   if(['bandage','medkit','armor','c4'].includes(id))return rollItem(id);
   return rollItem({weapon:id});
  }
  function marketToggle(on){if(DEAD)return;
   const m=hud?.el.querySelector('.ar-market');if(!m)return;const open=on??m.hidden;
   if(open&&(!active||!player?.alive))return;m.hidden=!open;hud.el.classList.toggle('market-open',open);document.body.classList.toggle('market-open',open);
   if(open){document.exitPointerLock?.();hud.showCash();m.querySelector('.ar-market-list button:not(:disabled)')?.focus();}
  }
  function buy(id){
   const it=MARKET.find(m=>m.id===id),W2=window.EdenWallet;if(!it||!W2||!player?.alive||phase!=='live')return false;
   const item=marketItem(id);if(!item){toast('HOLD A GUN TO BUY ITS AMMO');return false;}
   if(!W2.spend(it.price,'market')){toast('NOT ENOUGH CASH');chime([220,180],.05,.06);return false;}
   const p=posOf(player),l=dropItem(item,p.x,p.z);if(l)playerTake(l);chime([660,990],.05,.05);hud?.market?.(true);return true;
  }
  /* ---------------------------------------------------------------- HUD */
  function buildHud(){
   const host=o.hudHost;const el=document.createElement('div');el.id='battle-hud';
   el.innerHTML=`<div class="ar-top"><b class="ar-alive">0</b><span class="ar-top-label">SCORE</span><em class="ar-zone"></em></div>
    <div class="ar-board" hidden></div>
    <canvas class="ar-map" width="180" height="160" aria-label="Arena map"></canvas>
    <div class="ar-feed" aria-live="polite"></div>
    <div class="ar-count" aria-live="assertive"></div>
    <div class="ar-announce"></div><div class="ar-page-note" role="status" aria-live="assertive"><i aria-hidden="true"></i><div><small></small><strong></strong><span></span></div></div><div class="ar-blood" aria-hidden="true"><i></i></div><div class="ar-pages" aria-live="polite"></div><div class="ar-power"></div><div class="ar-power-glow" aria-hidden="true"></div>
    <div class="ar-prompt"><kbd>F</kbd><span></span></div>
    <div class="ar-cash"><b></b><button class="ar-market-btn" type="button">BUY <kbd>M</kbd></button><span class="ar-cash-pop"></span></div>
    <div class="ar-market" hidden role="dialog" aria-label="Black market"><header><h3>Black Market</h3><p class="ar-market-cash"></p><button class="ar-market-close" type="button" aria-label="Close the market">×</button></header><p class="ar-market-poor" hidden>Take down enemies to win cash.</p><div class="ar-market-list"></div></div>
    <div class="ar-vitals"><div class="ar-shimmer"></div><div class="ar-bar ar-shield"><i></i><span></span></div><div class="ar-bar ar-armor"><i></i><span></span></div><div class="ar-bar ar-hp"><i></i><span></span></div><div class="ar-heals"></div><div class="ar-heal-progress"><i></i></div></div>
    <div class="ar-end" hidden><div class="ar-end-card"><span class="ar-end-kicker"></span><h2></h2><p class="ar-end-stats"></p><div class="ar-loadout"></div><div class="ar-end-actions"><button class="ar-again">PLAY AGAIN</button><button class="ar-leave">LEAVE ARENA</button></div></div></div>
    <button class="ar-exit" title="Leave the arena">LEAVE</button>`;
   host.appendChild(el);const nodes=new Map(),values=new WeakMap(),q=s=>{if(!nodes.has(s))nodes.set(s,el.querySelector(s));return nodes.get(s);};
   const html=(sel,value)=>{const n=q(sel);if(values.get(n)===value)return;values.set(n,value);n.innerHTML=value;for(const key of nodes.keys())if(key.startsWith(sel+' '))nodes.delete(key);};
   const text=(sel,value)=>{const n=q(sel),v=String(value);if(n.textContent!==v)n.textContent=v;};
   q('.ar-again').onclick=()=>{start();};
   q('.ar-market-btn').onclick=()=>marketToggle();q('.ar-market-close').onclick=()=>marketToggle(false);
   q('.ar-market-list').innerHTML=MARKET.map(m=>`<button type="button" data-id="${m.id}"><b>${m.label}</b><span>${window.EdenWallet?.format(m.price)||'$'+m.price}</span></button>`).join('');
   q('.ar-market-list').onclick=e=>{const btn=e.target.closest('button[data-id]');if(btn)buy(btn.dataset.id);};
   const showCash=()=>{const W2=window.EdenWallet;if(!W2)return;text('.ar-cash b',W2.format(W2.get()));text('.ar-market-cash','CASH '+W2.format(W2.get()));
    for(const btn of q('.ar-market-list').querySelectorAll('button'))btn.disabled=MARKET.find(m=>m.id===btn.dataset.id).price>W2.get();
    q('.ar-market-poor').hidden=MARKET.some(m=>m.price<=W2.get());};
   window.EdenWallet?.onChange(showCash);let popT=0;q('.ar-leave').onclick=q('.ar-exit').onclick=()=>exit();
   let toastT=0,annT=0,pageT=0,lastMap=-Infinity;const map=q('.ar-map').getContext('2d');
   const toMap=(x,z)=>[(x-B[0])/(B[1]-B[0])*180,(z-B[2])/(B[3]-B[2])*160];
   return {el,showCash,
    cash(t){showCash();const box=q('.ar-cash'),n=q('.ar-cash-pop');n.textContent=t||'';box.classList.add('show');clearTimeout(popT);popT=setTimeout(()=>box.classList.remove('show'),2600);},
    market(){this.cash('');},
    update(){
     const everyone=[player,...bots].filter(c=>c&&c.kind!=='zombie').sort((a,b)=>(b.score||0)-(a.score||0));
     text('.ar-alive',player?.score||0);text('.ar-top-label',player?`SCORE · #${everyone.indexOf(player)+1} OF ${everyone.length}`:'SCORE');
     const un=untilNight(),mm=x=>`${Math.floor(x/60)}:${String(Math.floor(x)%60).padStart(2,'0')}`;
     const open=templeOpen(),inT=pages.filter(pg=>pg.state==='delivered').length,mine=player?pagesOf(player):0;
     text('.ar-zone',(open?`MOON TEMPLE OPEN · CLOSES IN ${mm(Math.max(0,-un))}`:`TEMPLE OPENS IN ${mm(un)}`)+(window.edenStory?.has('pages')&&!window.edenStory.has('office')?' · THE OFFICE IS OPEN: THE PYRAMID':''));
     html('.ar-pages',Array.from({length:PAGE_COUNT},(_,k)=>`<i class="pg ${k<inT?'delivered':k<inT+mine?'carried mine':'home'}"></i>`).join('')+`<span>${mine?`<b>${mine}</b> CARRIED · `:''}${inT}/${PAGE_COUNT} IN THE TEMPLE · ${pages.filter(pg=>pg.state!=='delivered'&&!(pg.state==='carried')).length} ON THE MAP${pinged&&clock<pingUntil?` · <em>${pinged===player?'YOU ARE':nameOf(pinged)+' IS'} PINGED</em>`:''}</span>`);
     {const pw=player?.power||0,lv=Math.min(POWER_MAX,pw),top=strongest();html('.ar-power',(pw?`<b>POWER ${pw}</b><span>+${Math.round(lv*POWER_DMG*100)}% DAMAGE · +${lv*POWER_SHIELD} SHIELD${pw>=POWER_GLOW?' · <em>YOU GLOW RED</em>':''}</span>`:'')+(top&&top!==player?`<small>STRONGEST: ${nameOf(top)} · POWER ${top.power}</small>`:''));}
     const board=q('.ar-board');if(!board.hidden)board.innerHTML='<h3>NU APPLE · OPEN MATCH</h3><table><tr><th></th><th>SCORE</th><th>KILLS</th><th>PAGES</th><th>POWER</th><th>DEATHS</th></tr>'+everyone.map((c,i)=>`<tr class="${c===player?'me':''}"><td>${i+1}. ${nameOf(c)}${pinged===c&&clock<pingUntil?' ◉':''}</td><td>${c.score||0}</td><td>${c.kills||0}</td><td>${c.delivered||0}${pagesOf(c)?' +'+pagesOf(c):''}</td><td${(c.power||0)>=POWER_GLOW?' class="glow"':''}>${c.power||0}</td><td>${c.deaths||0}</td></tr>`).join('')+'</table>';
     if(player){const sh=Math.max(0,player.shield||0);q('.ar-shield i').style.width=(player.shieldMax?sh/player.shieldMax*100:0)+'%';text('.ar-shield span',sh>0?'SHIELD '+Math.ceil(sh):'SHIELD DOWN');q('.ar-shield').classList.toggle('down',sh<=0);
      const hp=Math.max(0,player.hp),ar=Math.max(0,player.armor);q('.ar-hp i').style.width=hp+'%';text('.ar-hp span',Math.ceil(hp)+' HP');
      q('.ar-armor i').style.width=(player.armorMax?ar/player.armorMax*100:0)+'%';text('.ar-armor span',player.garment?`${Math.ceil(ar)} · ${player.garment.name.toUpperCase()}`:'NO ARMOR');
      html('.ar-heals',`<kbd></kbd> BANDAGE ×${player.heals.bandage} · MEDKIT ×${player.heals.medkit}`);text('.ar-heals kbd',window.edenControls?.hint('heal')||'H');text('.ar-prompt kbd',document.body.classList.contains('touch-play')?'USE':window.edenControls?.hint('loot')||'F');
      q('.ar-heal-progress').style.opacity=player.healing?1:0;if(player.healing)q('.ar-heal-progress i').style.width=(player.healing.t/player.healing.dur*100)+'%';}
     if(zone){const ph=ZONE_PHASES[Math.max(0,zone.phase)],left=Math.max(0,(zone.state==='wait'?ph.wait:ph.shrink)-zone.t);
      text('.ar-zone',phase!=='live'?'':zone.state==='wait'?`NIGHT FALLS IN ${Math.floor(left/60)}:${String(Math.ceil(left)%60).padStart(2,'0')}`:`NIGHT CLOSING · ${Math.ceil(left)}s`);
      el.classList.toggle('in-dark',!!player?.alive&&outside(posOf(player))>0);}
     // Minimap samples at 10 Hz; damage and prompts above still update immediately.
     if(clock>=lastMap&&clock-lastMap<.1)return;lastMap=clock;
     map.clearRect(0,0,180,160);map.fillStyle='rgba(18,24,20,.55)';map.fillRect(0,0,180,160);
     map.fillStyle='rgba(230,226,214,.5)';for(const l of layout.landmarks){const [x,y]=toMap(l.x-l.w/2,l.z-l.d/2);map.fillRect(x,y,l.w/(B[1]-B[0])*180,l.d/(B[3]-B[2])*160);}
     map.strokeStyle='rgba(230,226,214,.25)';map.beginPath();const [rx1,ry1]=toMap(11.7,B[2]),[rx2,ry2]=toMap(11.7,B[3]);map.moveTo(rx1,ry1);map.lineTo(rx2,ry2);map.stroke();
     if(zone){const [zx,zy]=toMap(zone.center.x,zone.center.z),rr=zone.r/(B[1]-B[0])*180;map.save();map.fillStyle='rgba(4,8,16,.55)';map.beginPath();map.rect(0,0,180,160);map.arc(zx,zy,Math.max(0,rr),0,TAU,true);map.fill('evenodd');map.restore();
      map.strokeStyle='#e9e6dc';map.lineWidth=1.5;map.beginPath();map.arc(zx,zy,Math.max(0,rr),0,TAU);map.stroke();
      if(phase==='live'){const [tx,ty]=toMap(zone.to.c.x,zone.to.c.z);map.setLineDash([3,3]);map.strokeStyle='rgba(255,255,255,.7)';map.beginPath();map.arc(tx,ty,zone.to.r/(B[1]-B[0])*180,0,TAU);map.stroke();map.setLineDash([]);}}
     for(const c of chests){if(c.open)continue;const [x,y]=toMap(c.pos.x,c.pos.z);map.fillStyle='#ffd27a';map.fillRect(x-1.5,y-1.5,3,3);}
     {const t=temple(),[x,y]=toMap(t.x,t.z);map.strokeStyle=templeOpen()?'#ffd27a':'rgba(200,90,70,.8)';map.lineWidth=2;map.beginPath();map.arc(x,y,5,0,TAU);map.stroke();}
     for(const pg of pages){if(!pg.loot)continue;const [x,y]=toMap(pg.loot.pos.x,pg.loot.pos.z);map.fillStyle=pg.state==='loose'?'#fff':'#f3e6c4';map.fillRect(x-2,y-2.5,4,5);}
     if(pinged&&pinged.alive&&clock<pingUntil&&pinged!==player){const q2=posOf(pinged),[x,y]=toMap(q2.x,q2.z);map.strokeStyle='#ff5a4a';map.lineWidth=1.5;map.beginPath();map.arc(x,y,4+((clock*2)%1)*6,0,TAU);map.stroke();map.fillStyle='#ff5a4a';map.beginPath();map.arc(x,y,2.5,0,TAU);map.fill();}
     for(const c of combatants()){if(c===player||(c.power||0)<POWER_GLOW)continue;const q2=posOf(c),[x,y]=toMap(q2.x,q2.z),r0=2.5+Math.min(POWER_MAX,c.power)*.35;map.fillStyle=`rgba(255,42,26,${.55+.45*Math.sin(clock*7)})`;map.beginPath();map.arc(x,y,r0,0,TAU);map.fill();}
     if(window.edenStory?.has('pages')){const pg=garden.pyramid?.inspect?.();if(pg){const [x,y]=toMap(pg.x,pg.z+24);map.strokeStyle='#c183ff';map.lineWidth=2;map.strokeRect(x-4,y-4,8,8);}}
     if(attendant){const [x,y]=toMap(attendant.pos.x,attendant.pos.z);map.fillStyle='#b23cff';map.beginPath();map.arc(x,y,3.5+Math.sin(clock*8),0,TAU);map.fill();}
     if(player?.alive){const p=posOf(player),[x,y]=toMap(p.x,p.z);const f=new T.Vector3(0,0,-1).applyQuaternion(camera.quaternion);map.save();map.translate(x,y);map.rotate(Math.atan2(f.x,-f.z));map.fillStyle='#fff';map.beginPath();map.moveTo(0,-6);map.lineTo(4,4);map.lineTo(-4,4);map.fill();map.restore();}
    },
    prompt(text,rarity,plain=false){const p=q('.ar-prompt');p.classList.toggle('plain',!!text&&!!plain);p.classList.toggle('note',plain==='note');p.classList.toggle('show',!!text);if(text){p.querySelector('span').textContent=text;p.style.setProperty('--rar','#'+new T.Color(RARITY[rarity]||RARITY.common).getHexString());}},
    count(n){const c=q('.ar-count');c.textContent=n>0?n:'';c.classList.toggle('show',n>0);},
    announce(t){window.btrAnnouncer?.heard(t);const a=q('.ar-announce');a.textContent=t;a.classList.remove('show');requestAnimationFrame(()=>a.classList.add('show'));clearTimeout(annT);annT=setTimeout(()=>a.classList.remove('show'),2600);},
    toast(t){this.announce(t);},
    // A page card every time you pick up a lost page: number and title, what you carry (the chime plays at pickup).
    pageNote(kicker,title,line,picture){this.note(kicker,title,line,picture);},
    note(kicker,title,line,picture){const n=q('.ar-page-note');if(!n)return;{const i=n.querySelector('i');i.classList.toggle('photo',!!picture);i.style.backgroundImage=picture?`url("${picture}")`:'';}n.querySelector('small').textContent=kicker;n.querySelector('strong').textContent=title;n.querySelector('span').textContent=line;
     n.classList.remove('show');void n.offsetWidth;n.classList.add('show');clearTimeout(pageT);pageT=setTimeout(()=>n.classList.remove('show'),4200);},
    feed(){q('.ar-feed').innerHTML=feed.slice(-5).map(f=>`<div>${f.html}</div>`).join('');},
    end(won){
     const card=q('.ar-end');card.hidden=false;const place=won?1:combatants().length+1;
     text('.ar-end-kicker',won?'LAST ONE STANDING':'YOU FELL AT NIGHT');text('.ar-end h2',won?'#1 · EDEN IS YOURS':`#${place} OF 8`);
     text('.ar-end-stats',`${player.kills} ELIMINATIONS · ${Math.floor((clock-matchStart)/60)}:${String(Math.floor(clock-matchStart)%60).padStart(2,'0')} SURVIVED`);
     const worn=[...player.worn];q('.ar-loadout').innerHTML=worn.length?`<span>WORN THIS MATCH</span>`+worn.map(g=>`<button class="ar-garment" data-id="${g.id}">${g.image?`<img src="${g.image}" alt="">`:''}<b>${g.name}</b><small>${g.price||''} · SHOP</small></button>`).join(''):'<span>NO PIECES WORN · FIND ARMOR IN THE CHESTS</span>';
     q('.ar-loadout').querySelectorAll('button').forEach(b=>b.onclick=()=>o.openShop?.(b.dataset.id));
     document.exitPointerLock?.();
    },
    // Your shield taking a hit: a cyan shimmer around the edge of the screen, stronger with the damage.
    shieldHit(k){const el=q('.ar-shimmer');el.style.setProperty('--k',Math.min(1,.35+k).toFixed(2));replay(el,'on');},
    shieldBroken(){const bar=q('.ar-shield');replay(bar,'broke');},
    hideEnd(){q('.ar-end').hidden=true;},
    // Modern-warfare style damage: blood splashes in from the edges when you are hit, and while your health is low it
    // stays, pulsing with your heartbeat.
    blood(hit,low){const v=Math.max(hit,low*(.62+.18*Math.sin(clock*(5+low*4))));if(Math.abs(v-(this._b||0))<.01)return;this._b=v;const b=q('.ar-blood');b.style.opacity=Math.min(1,v).toFixed(3);b.style.setProperty('--low',low.toFixed(2));}
   };
  }
  // Plays a class's animation from the start by changing over to its twin (-b, same frames under another name). Taking the class
  // off and measuring to make the browser notice laid the whole page out in the middle of a frame, on every hit.
  function replay(el,name){const twin=el.classList.contains(name);el.classList.toggle(name,!twin);el.classList.toggle(name+'-b',twin);}
  function toast(t){hud?.toast(t);}
  function announce(t){hud?.announce(t);}
  // Ruins: rockets and charges break the landmarks apart (landmark-breaker.js, through the district). Every 15 minutes
  // the simulation reboots and every building forms again out of the code rain.
  let rebootWarned=0;const toReboot=()=>(window.edenRuins?.msToReboot?.()??9e5)/1000;
  const breaker=()=>garden.district?.breaker||null;
  // A blast at the landmarks: here, and (through ruins-sync.js) for everyone else in the world.
  function ruinBlast(p,radius,power,strike,player=false){const b=breaker();if(!b)return;b.blast(p,radius,power,{strike,player});window.edenRuins?.share({x:p.x,y:p.y,z:p.z,r:radius,p:power,s:strike});}
  function hookRuins(){const h=garden.district?.breakerHooks;if(!h||h.arena)return;h.arena=true;h.draw=()=>o.requestDraw?.();
   // Falling stone hurts whoever is under it when it lands.
   h.hurt=(x,y,z,r,amount)=>{if(!active)return;for(const c of combatants()){const p=posOf(c);if(Math.hypot(p.x-x,p.z-z)<r&&p.y<y+2.5){const dir=new T.Vector3(p.x-x,0,p.z-z);if(dir.lengthSq()<1e-4)dir.set(1,0,0);damage(c,amount,null,{kind:'debris',blast:true,dir:dir.normalize()});}}};
   h.sound=(name,p,opts={})=>{if(name==='topple'&&opts.whole&&active){announce((opts.name||'A BUILDING').toUpperCase()+' HAS FALLEN');o.onImpact?.(new T.Vector3(p[0],p[1],p[2]),1.6);}chime(name==='crash'?[96,64,44]:[72,50,34,26],name==='crash'?.12:.16,.06);o.onImpact?.(new T.Vector3(p[0],p[1],p[2]),name==='crash'?Math.min(1.1,.25+(opts.size||1)*.07):.9);};}
  // The reboot itself runs on the shared clock (ruins-sync.js), in or out of a match; the match only announces it.
  function reboot(){if(window.edenRuins)window.edenRuins.rebootNow();}
  addEventListener('eden-reboot',e=>{rebootWarned=0;if(active&&e.detail?.rebuilt)announce('THE SIMULATION REBOOTS');});
  function updateRuins(){const b=breaker();if(!b)return;hookRuins();const left=toReboot();
   if(left>61&&rebootWarned)rebootWarned=0;
   if(left<=60&&rebootWarned<1){rebootWarned=1;announce('REBOOT IN 60 SECONDS');}
   if(left<=10&&rebootWarned<2){rebootWarned=2;announce('REBOOT IN 10');}}
  function pushFeed(html){feed.push({html,t:clock});hud?.feed();}

  /* ---------------------------------------------------------------- forever match: spawns, kits, events */
  const DOOR_SPAWN=()=>new T.Vector3(11.7+rand(-1.5,1.5),0,-24.6);
  // The Gathering inside the pyramid at the end of the road, and its gate, where a taken soul rises again.
  const PYRAMID=()=>{const p=garden.pyramid?.inspect?.();return p?{x:p.x,z:p.z}:{x:11.7,z:-134.8};};
  /* ---------------------------------------------------------------- the gathering (after the eight pages) */
  // When the eight pages are in (delivered to the temple, or E at the pyramid gate once they have been), every bot
  // that isn't a zombie dissolves into glyphs and forms again inside the pyramid, in a ring round the altar, watching
  // you. One key lies on the altar (horror-chapter.js): take it and walk out, and they let you go. Shoot any of them,
  // or reach for more, and they all turn on you with the masked crowd; zombies stay outside. Each one that falls
  // leaves a key, and the crowd leaves the rest: 33 in all (horror-chapter.js).
  const hall={state:'idle',bots:[],floorY:0,announced:false,keyTaken:false,wasInside:false,gateNoteAt:-99,releaseAt:0};
  const inHall=q=>{const c=PYRAMID();return Math.abs(q.x-c.x)<17.2&&Math.abs(q.z-c.z)<17.2&&Math.hypot(q.x-c.x,q.z-c.z)>1.35;};
  const hallBlocked=q=>!inHall(q)||!!garden.pyramid?.blocks?.(q);
  const playerInHall=()=>!!garden.pyramid?.gathering?.inspect?.().inside;
  function atGate(){if(DEAD||hall.state!=='idle'||!window.edenStory?.has('pages')||!player?.alive)return false;const c=PYRAMID(),q=posOf(player);return Math.hypot(q.x-c.x,q.z-(c.z+24.3))<3.6;}
  function hallFloor(){let g=null;scene.traverse(n=>{if(!g&&n.name==='The masked gathering')g=n;});const c=PYRAMID();return g?g.getWorldPosition(new T.Vector3()).y:groundY(c.x,c.z);}
  function gather(why){
   if(hall.state!=='idle'||phase!=='live')return false;
   const list=bots.filter(b=>b.alive&&b.kind!=='zombie'&&!b.takedown);if(!list.length)return false;
   Object.assign(hall,{state:'gathering',bots:list,announced:false,keyTaken:false,wasInside:false,floorY:hallFloor()});
   const c=PYRAMID(),n=list.length,gap=.6;
   if(!DEAD)o.card?.('THEY ARE GATHERING',why==='gate'?'YOU CALLED THEM · EVERY FIGURE IN THE DISTRICT GOES TO THE PYRAMID':'THE PAGES ARE IN · EVERY FIGURE IN THE DISTRICT GOES TO THE PYRAMID','THE GATHERING',3800);
   list.forEach((b,i)=>{b.frozen=true;b.target=null;b.goal=null;b.path=[];b.lunge=null;b.stagger=null;
    setTimeout(()=>{if(!active||!b.alive||hall.state==='idle'){b.frozen=false;return;}if(!DEAD)dropPages(b);
     const leave=done=>window.edenMatrix?.unform?window.edenMatrix.unform(T,b.root,{duration:1.25,onDone:done}):(b.root.visible=false,done());
     leave(()=>{if(!b.alive){b.frozen=false;return;}
      // A ring between the candles and the masked guests, open toward the door so you can walk up to the altar.
      const a=gap+(TAU-2*gap)*(n>1?i/(n-1):.5),x=c.x+Math.sin(a)*7,z=c.z+Math.cos(a)*7;
      b.root.position.set(x,hall.floorY,z);b.heading=Math.atan2(c.x-x,c.z-z);b.root.rotation.set(0,b.heading,0);
      Object.assign(b,{hall:true,watch:true,frozen:false,state:'watch',target:null,goal:null,path:[],seen:null});b.root.visible=true;formBot(b);
      if(hall.bots.every(m=>!m.alive||m.hall))hall.state='watch';});
    },400+i*190);});
   return true;
  }
  function betray(why){
   if(hall.state!=='watch'&&hall.state!=='gathering')return;hall.state='fight';
   for(const b of hall.bots)if(b.alive){Object.assign(b,{watch:false,frozen:false,state:'fight',target:player,aimT:(b.reaction||.45)*.5,think:0});b.root.visible=true;}
   o.card?.('THEY ALL TURN',why==='greed'?'YOU WANTED MORE THAN ONE':'YOU FIRED ON THE GATHERING','THE GATHERING',2400);o.onBetray?.();
  }
  function hallFell(b){o.onHallKill?.(b.root.position.clone().setY(hall.floorY));
   if(hall.bots.every(m=>!m.alive)){hall.state='cleared';hall.releaseAt=clock+30;o.onHallCleared?.();}}
  // Let them go: dissolve the survivors out of the hall and back into the district.
  function release(){for(const b of hall.bots){if(b.alive&&b.hall){b.frozen=true;const back=()=>{b.frozen=false;respawnBot(b);formBot(b);};window.edenMatrix?.unform?window.edenMatrix.unform(T,b.root,{duration:1.1,onDone:back}):back();}else if(!b.alive){b.hall=false;b.respawnAt=clock+rand(4,8);}}hall.bots=[];}
  function updateHall(dt){
   if(hall.state==='idle'){if(atGate()&&clock-hall.gateNoteAt>12){hall.gateNoteAt=clock;hud?.note('THE PYRAMID GATE','PRESS E · CALL THEM ALL IN','THE EIGHT PAGES ARE IN · EVERY FIGURE WILL COME');}return;}
   const inside=playerInHall();
   if(hall.state==='watch'&&inside&&!hall.announced){hall.announced=true;if(!DEAD)o.card?.('THEY ARE ALL WATCHING','ONE OF YOU MAY TAKE THE KEY FROM THE ALTAR AND LEAVE','THE GATHERING',4600);}
   if(inside)hall.wasInside=true;
   if(DEAD&&hall.wasInside&&!inside&&player?.alive&&hall.state!=='gathering'){release();hall.state='idle';DEAD.onFree?.();return;}
   // Took the one key and walked out without a shot: they let you go.
   if(hall.state==='watch'&&hall.keyTaken&&hall.wasInside&&!inside){hall.state='done';o.card?.('YOU TOOK THE KEY AND LEFT','THEY LET YOU GO · IT OPENS THE BLACK CUBE IN THE GARDEN VALLEY','THE GATHERING',4200);release();hall.state='idle';}
   if(hall.state==='cleared'&&clock>=hall.releaseAt){release();hall.state='idle';}
   // Dying ends it too: they go back to the district.
   if((hall.state==='fight'||hall.state==='watch')&&!player?.alive){release();hall.state='idle';}
  }
  const SOUL_SPOT=()=>{const p=PYRAMID();return new T.Vector3(p.x+rand(-1,1),0,p.z+11);};
  const GATE_SPAWN=()=>{const p=PYRAMID();return new T.Vector3(p.x+rand(-1.5,1.5),0,p.z+27.5);};
  // Landmarks near the middle of the district: page spots and bot spawns.
  function nearLandmarks(){return layout.landmarks.filter(l=>Math.hypot(l.x-CENTER.x,l.z-CENTER.z)<65);}
  function farSpawn(){
   const others=combatants().map(posOf);let best=null,bestD=-1;
   for(let i=0;i<10;i++){const lm=pick(nearLandmarks()),p=new T.Vector3(lm.x+rand(-4,4),0,lm.z+lm.d/2+rand(4,8));if(blocked(p))continue;
    const d=others.length?Math.min(...others.map(o2=>o2.distanceTo(p))):99;if(d>bestD){bestD=d;best=p;}}
   return best||new T.Vector3(CENTER.x+rand(-6,6),0,CENTER.z+rand(-6,6));
  }
  function kitBot(b){
   const K=b.K||{};
   if(K.unarmed){b.weapons={axe:{loaded:0}};b.reserve={};b.weapon='axe';b.hand.clear();b.model.motion?.hold?.(null);return;}
   if(K.melee){b.weapons={axe:{loaded:0}};b.reserve={};setBotWeapon(b,'axe');return;}
   if(K.kit){b.weapons={axe:{loaded:0}};b.reserve={};for(const [id,v] of Object.entries(K.kit)){b.weapons[id]={loaded:v.loaded};b.reserve[W(id).ammo]=v.reserve;}setBotWeapon(b,Object.keys(K.kit)[0]);return;}
   b.weapons={axe:{loaded:0},pistol:{loaded:12}};b.reserve={pistol:24};setBotWeapon(b,'pistol');}
  // Everyone starts with grenades (G or NADE throws one without changing weapon); one comes back every few seconds
  // up to NADES, and grenade pickups add more, so there is nearly always one to throw.
  const NADES=3,NADE_BACK=6;let nadeT=0;
  function kitPlayer(){if(DEAD){combat.arsenal.set({owned:[],reserve:{frag:0},loaded:{}});combat.holster();return;}combat.arsenal.set({owned:['axe','pistol'],reserve:{pistol:24,frag:NADES},loaded:{pistol:12}});combat.equip('pistol');}
  // The clock only runs while you are short, so one comes back NADE_BACK seconds after a throw, never the instant after.
  function updateNades(dt){if(DEAD||!player?.alive)return;if((combat.arsenal.grenades?.()??NADES)>=NADES){nadeT=0;return;}nadeT+=dt;if(nadeT<NADE_BACK)return;nadeT=0;combat.arsenal.addGrenades?.(1,NADES);}
  function respawnBot(b){b.climb=null;
   b.hall=false;b.watch=false;b.frozen=false;b.root.visible=true;
   const spot=spawnFor(b);b.takedown=null;b.model.motion?.stop?.('stealthVictim',0);b.model.motion?.revive?.();b.root.position.set(spot.x,groundY(spot.x,spot.z),spot.z);b.root.rotation.set(0,rand(0,TAU),0);
   Object.assign(b,{mv:null,stagger:null,stunT:0,limpT:0,hurtSum:0,lastFold:-9,lastStep:-9,lastLeg:-9,lastArm:-9,hp:100,shield:SHIELD_BOT,shieldMax:SHIELD_BOT,armor:0,armorMax:0,garment:null,alive:true,respawnAt:0,lastHurt:-9,lastFlinch:-9,flinchT:0,dodgeT:0,bashT:0,deathT:0,target:null,goal:null,seen:null,healing:null,healT:0,fireT:0,reloadT:0,aimT:0,think:rand(0,.3),repath:0,strafeT:0,stride:0,heading:b.root.rotation.y,heals:{bandage:0,medkit:0},state:'roam'});
   b.hp=b.hpMax||100;b.shield=b.shieldMax=b.K?.shield??SHIELD_BOT;
   b.path.length=0;kitBot(b);if(DEAD&&!chaos())arm(b,false);formBot(b);rendererShadowDirty();
   // The dead rise: a zombie comes back lying on the ground and gets up (UAL2 LayToIdle), standing still until it is up.
   b.riseUntil=0;if(b.kind==='zombie'&&window.GardenAnim?.has?.('getUp')){const len=window.GardenAnim.duration('getUp')/.8;b.model.motion?.play?.('getUp',{fade:0,mask:'full',speed:.8});b.riseUntil=clock+len;}
  }
  function rendererShadowDirty(){const r=window.breakThyRuleShowroom?.renderer?.();if(r)r.shadowMap.needsUpdate=true;}
  function respawnPlayer(){
   const soul=player.soul,spot=soul?GATE_SPAWN():DOOR_SPAWN();snd(soul?'teleport':'respawn',null,.4);
   if(soul)o.onSoul?.(false);
   Object.assign(player,{runPoint:null,ramUntil:0,impactPoint:null,impactAir:false,impactCharge:false,impactUsed:false,soul:false,alive:true,hp:100,shield:SHIELD_PLAYER,shieldMax:SHIELD_PLAYER,armor:0,armorMax:0,garment:null,lastHurt:-9,healing:null,respawnAt:null,protectUntil:clock+SPAWN_PROTECT});diamondOn();
   o.placePlayer(spot.x,spot.z,spot.x,soul?spot.z+6:spot.z-6);combat.syncLook();kitPlayer();hud.count(0);hud.update();announce(soul?'YOUR SOUL RETURNS · THE PYRAMID GATE':'BACK IN · '+SPAWN_PROTECT+'s PROTECTED');
  }
  // The ring and low beam on the ground before the Moon Temple.
  function hillRing(pos){
   const M=materials(),g=new T.Group();g.position.set(pos.x,groundY(pos.x,pos.z)+.04,pos.z);
   const ring=new T.Mesh(new T.PlaneGeometry(13,13),new T.MeshBasicMaterial({map:M.ring,color:0x7fe3ff,transparent:true,opacity:.75,depthWrite:false,blending:T.AdditiveBlending}));ring.rotation.x=-Math.PI/2;g.add(ring);
   const beam=new T.Mesh(new T.CylinderGeometry(6,6,6,48,1,true),new T.MeshBasicMaterial({map:M.beam,color:0x7fe3ff,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));beam.position.y=3;g.add(beam);
   g.traverse(n=>{n.userData.noHit=true;n.raycast=()=>{};});root.add(g);return g;
  }
  // ---- night: the Attendant hunts and the lost pages scatter
  let attendant=null,lastNight=0,beatAt=0;
  const smooth01=t=>t*t*(3-2*t);
  // One independent clock: the day/night cycle runs on real time, the same for everyone and whether or not you are
  // in the match, so walking in never resets it.
  let worldOffset=0;const worldClock=()=>Date.now()/1000+worldOffset;
  function nightLevel(){if(DEAD)return 1;const total=CYCLE.day+CYCLE.dusk+CYCLE.night+CYCLE.dawn;let t=worldClock()%total;if(t<CYCLE.day)return 0;t-=CYCLE.day;if(t<CYCLE.dusk)return smooth01(t/CYCLE.dusk);t-=CYCLE.dusk;if(t<CYCLE.night)return 1;t-=CYCLE.night;return 1-smooth01(Math.min(1,t/CYCLE.dawn));}
  function untilNight(){const total=CYCLE.day+CYCLE.dusk+CYCLE.night+CYCLE.dawn,t=worldClock()%total;return t<CYCLE.day?CYCLE.day-t:t<CYCLE.day+CYCLE.dusk+CYCLE.night?-(CYCLE.day+CYCLE.dusk+CYCLE.night-t):total-t+CYCLE.day;}
  const temple=()=>{const lm=layout.landmarks.find(l=>l.id==='temple')||layout.landmarks[0];return new T.Vector3(lm.x,0,lm.z+lm.d/2+3);};
  // ---- the eight lost pages
  const PAGE_INFO=(layout.pages||[]).slice(0,PAGE_COUNT),infoOf=i=>PAGE_INFO[i%Math.max(1,PAGE_INFO.length)];
  // The dead city: the temple is locked until all eight are found, so none may lie behind its doors, nor anywhere you cannot walk to.
  function findable(v){if(!DEAD)return true;const t=layout.landmarks.find(l=>l.id==='temple');if(t&&Math.abs(v.x-t.x)<t.w/2+.6&&Math.abs(v.z-t.z)<t.d/2+.6)return false;
   return !grid||findPath(new T.Vector3(11.7,0,-32),v,1).length>2;}
  function pageSpot(i,avoid){
   // About a third of the time a page waits on the roof of its building: climb for it (bots cannot).
   const site=layout.landmarks.find(l=>l.id===infoOf(i)?.site);
   const F=site&&window.edenRoofs?.[site.id];
   if(F&&!DEAD&&Math.random()<.18){const cells=[];for(let r=1;r<F.rows-1;r++)for(let c=1;c<F.cols-1;c++){const h=F.h[r*F.cols+c];if(h>=F.eave-.3&&h<=F.eave+1.5&&Math.abs(F.h[r*F.cols+c+1]-h)<.5&&Math.abs(F.h[(r+1)*F.cols+c]-h)<.5)cells.push([r,c,h]);}
    if(cells.length){const [r,c,h]=pick(cells),v=new T.Vector3(F.minX+(c+.5)*F.cell,h,F.minZ+(r+.5)*F.cell);if((!avoid||v.distanceTo(avoid)>2)&&!pages.some(pg=>pg.loot&&pg.i!==i&&pg.loot.pos.distanceTo(v)<2.5))return v;}}
   const info=infoOf(i),sockets=(info?.sockets||[]).slice().sort(()=>Math.random()-.5),taken=v=>pages.some(pg=>pg.loot&&pg.i!==i&&pg.loot.pos.distanceTo(v)<2.5);
   for(const [x,z] of sockets){const v=new T.Vector3(x,0,z);if(!blocked(v)&&!taken(v)&&(!avoid||v.distanceTo(avoid)>2)&&findable(v))return v;}
   for(let k=0;k<(DEAD?60:16);k++){const lm=pick(nearLandmarks()),v=new T.Vector3(lm.x+rand(-lm.w/2,lm.w/2),0,lm.z+lm.d/2+rand(3,9));if(!blocked(v)&&!taken(v)&&findable(v))return v;}
   return CENTER.clone();
  }
  function placePage(pg,at,loose=false){
   if(pg.loot&&loot.includes(pg.loot))removeLoot(pg.loot);
   const title=window.edenBag?.page(pg.fair)?.title||infoOf(pg.i)?.title||'A LOST PAGE';
   pg.loot=dropItem({type:'page',page:pg.i,fair:pg.fair,rarity:'epic',label:`${title.toUpperCase()}${at.y>.5?' · ON THE ROOF':''}`},at.x,at.z);
   if(at.y>.5&&pg.loot){pg.loot.y=at.y;pg.loot.pos.y=at.y;pg.loot.group.position.y=at.y;}
   pg.state=loose?'loose':'home';pg.carrier=null;pg.since=clock;if(!loose)pg.home=at.clone();
  }
  function scatterPages(){
   if(attendant){attendant.page=null;attendant.fetch=null;attendant.think=0;}
   for(const pg of pages)if(pg.state!=='carried'&&pg.loot&&loot.includes(pg.loot))removeLoot(pg.loot);
   // Pages someone is still carrying stay theirs; everything else scatters again.
   const kept=pages.filter(pg=>pg.state==='carried'&&pg.carrier?.alive);pages=kept.slice();const fairs=window.edenBag?.deal((DEAD?DEAD_PAGES:PAGE_TOTAL)-kept.length,kept.map(pg=>pg.fair))||[];for(let i=0;i<(DEAD?DEAD_PAGES:PAGE_TOTAL);i++){if(kept.some(pg=>pg.i===i))continue;const pg={i,fair:fairs.pop(),state:'home',carrier:null,loot:null,since:clock,by:null};pages.push(pg);placePage(pg,pageSpot(i));}
   for(const c of [player,...bots])if(c)c.delivered=0;
  }
  function takePage(c,l){const pg=pages.find(pg=>pg.loot===l);removeLoot(l);if(!pg)return;pg.loot=null;pg.state='carried';pg.carrier=c;pg.since=clock;}
  function dropPages(c){
   const p=posOf(c);let k=0;
   for(const pg of pages)if(pg.carrier===c){const a=k++*2.1+rand(0,.5),at=new T.Vector3(p.x+Math.cos(a)*1.1,0,p.z+Math.sin(a)*1.1);placePage(pg,DEAD&&(blocked(at)||!findable(at))?new T.Vector3(p.x,0,p.z):at,true);}
  }
  const templeOpen=()=>nightLevel()>.5;
  function deliver(c){
   const mine=pages.filter(pg=>pg.carrier===c);if(!mine.length)return;snd('page-deliver',c===player?null:posOf(c),.7);
   for(const pg of mine){pg.state='delivered';pg.carrier=null;pg.by=c;}
   const k=mine.length,in_=pages.filter(pg=>pg.state==='delivered').length;
   c.score=(c.score||0)+k*POINTS.page;c.delivered=(c.delivered||0)+k;
   announce(`${nameOf(c)} ${c===player?'DELIVERED':'DELIVERED'} ${k} PAGE${k>1?'S':''} · ${in_}/${PAGE_COUNT} IN THE TEMPLE`);
   pushFeed(`${nameOf(c)} <i>DELIVERED ${k} PAGE${k>1?'S':''}</i>`);chime([523,659,784,1046],.07,.08);
   if(in_>=PAGE_COUNT){
    // The story's first milestone, locked for good: the office opens.
    snd('holy-choir',null,.4);if(window.edenStory?.set('pages')){setTimeout(()=>{announce('ALL EIGHT PAGES · THE OFFICE IS OPEN');o.onPagesComplete?.(true);},900);setTimeout(()=>announce('FOLLOW THE ROAD TO THE PYRAMID'),4200);}
    const best=[player,...bots].filter(Boolean).sort((a,b)=>(b.delivered||0)-(a.delivered||0))[0];
    best.score=(best.score||0)+POINTS.ceremony;round++;
    setTimeout(()=>{announce(`THE CEREMONY · ${best===player?'YOU WIN IT':nameOf(best)+' WINS IT'} · +${POINTS.ceremony} · THE PAGES SCATTER AGAIN`);pushFeed(`${nameOf(best)} <i>WON THE CEREMONY</i>`);},1800);
    scatterPages();
    if(hall.state==='idle')setTimeout(()=>gather('pages'),2600);
   }
   hud.update();
  }
  function updatePages(dt){
   // Pages left out too long go back to a page spot.
   for(const pg of pages){
    if(pg.state==='loose'&&clock-pg.since>PAGE_RESET){placePage(pg,pageSpot(pg.i));pushFeed(`<i>PAGE ${pg.i+1} RETURNED TO ITS PLACE</i>`);}
    else if(!DEAD&&pg.state==='home'&&clock-pg.since>PAGE_SHUFFLE){placePage(pg,pageSpot(pg.i,pg.loot?.pos));}
    else if(pg.state==='carried'&&!pg.carrier?.alive)placePage(pg,pageSpot(pg.i),true);
    // (state 'watcher': in the Watcher's hand on the way home)
   }
   // The Moon Temple: open (gold) at night, shut (dim red) by day.
   const open=DEAD?!!player&&pagesOf(player)>=DEAD_PAGES:templeOpen();
   if(templeRing){templeRing.children[0].material.color.set(open?0xffd27a:0x7a2c22);templeRing.children[0].material.opacity=open?.85:.35;templeRing.children[1].material.color.set(open?0xffd27a:0x7a2c22);templeRing.children[1].material.opacity=open?.2+.08*Math.sin(clock*3):.05;}
   if(DEAD){if(player)deadTemple();return;}
   for(const c of combatants()){if(!pagesOf(c)||posOf(c).distanceTo(temple())>6)continue;
    if(open)deliver(c);else if(c===player&&clock>(player.shutHint||0)){player.shutHint=clock+6;hud.prompt('THE MOON TEMPLE IS SHUT · IT OPENS WITH THE WATCH','epic');announce(`THE TEMPLE OPENS IN ${Math.ceil(untilNight())}s`);}}
   // Ping whoever carries the most pages.
   if(clock>=pingAt){pingAt=clock+PING_EVERY;
    const top=combatants().map(c=>[c,pagesOf(c)]).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1])[0];
    if(top){pinged=top[0];pingUntil=clock+PING_SHOW;announce(pinged===player?`YOU HOLD THE MOST PAGES (${top[1]}) · EVERYONE CAN SEE YOU`:`${nameOf(pinged)} HOLDS ${top[1]} PAGE${top[1]>1?'S':''} · PINGED`);chime([880,660,880],.06,.09);}
    else pinged=null;}
   if(beacon){const on=pinged&&pinged.alive&&clock<pingUntil&&pinged!==player;beacon.visible=!!on;if(on){const q=posOf(pinged);beacon.position.set(q.x,q.y,q.z);beacon.children[0].material.opacity=.35+.2*Math.sin(clock*8);}}
  }
  function makeBeacon(){
   const M=materials(),g=new T.Group();
   const beam=new T.Mesh(new T.CylinderGeometry(.5,.5,30,16,1,true),new T.MeshBasicMaterial({map:M.beam,color:0xff5a4a,transparent:true,opacity:.4,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));beam.position.y=15;g.add(beam);
   g.traverse(n=>{n.userData.noHit=true;n.raycast=()=>{};});g.visible=false;root.add(g);return g;
  }
  function updateNight(dt){
   if(DEAD)return;
   const n=nightLevel();o.setNight(NIGHT_MAX); // it is always night; the clock now only opens the temple and wakes the Watcher
   if(n>.5&&lastNight<=.5)announce('THE WATCH BEGINS · THE MOON TEMPLE IS OPEN · THE WATCHER GROWS BOLD');
   if(n<=.5&&lastNight>.5)announce('THE WATCH ENDS · THE TEMPLE CLOSES · HOLD ON TO YOUR PAGES');
   lastNight=n;
   updateWatcher(dt,n);
  }
  function watcherPageMesh(){const m=pageSheet(12,.46);m.userData.noHit=true;m.raycast=()=>{};m.visible=false;root.add(m);return m;}
  function updateWatcher(dt,n){
   const w=garden.district?.watcher;if(!w)return;
   if(!attendant){const spot=farSpawn();attendant={pos:spot,stunUntil:0,hurt:0,hitT:0,mode:'patrol',page:null,target:null,goal:null,think:0,patrolI:0,heldMesh:watcherPageMesh()};w.visible=true;}
   const a=attendant,night=n>.5,level=c=>{const q=posOf(c);return q.y-(o.terrainY?o.terrainY(q.x,q.z):0)<1.6;};
   w.visible=true;a.hitT-=dt;a.think-=dt;
   // Decide: carry a page home, hunt a carrier, fetch a moved page, or patrol the page spots.
   if(a.think<=0){a.think=.4;a.target=null;
    if(a.page){a.mode='return';a.goal=a.page.home||pageSpot(a.page.i);}
    else{let best=null,bs=-1e9;for(const c of combatants()){const k=pagesOf(c);if(!k||!level(c))continue;const d=posOf(c).distanceTo(a.pos);if(d>WATCHER.hunt)continue;const sc=k*12-d;if(sc>bs){bs=sc;best=c;}}
     if(best){a.mode='hunt';a.target=best;}
     else{let pg=null,bd=1e9;for(const x of pages){if(x.state!=='loose'||!x.loot)continue;const q=x.loot.pos;if(q.y-(o.terrainY?o.terrainY(q.x,q.z):0)>1)continue;const d=q.distanceTo(a.pos);if(d<bd){bd=d;pg=x;}}
      if(pg){a.mode='fetch';a.fetch=pg;a.goal=pg.loot.pos.clone();}
      else{a.mode='patrol';const homes=pages.filter(x=>x.home).map(x=>x.home);if(homes.length&&(!a.goal||a.goal.distanceTo(a.pos)<1.5)){a.patrolI=(a.patrolI+1+Math.floor(Math.random()*3))%homes.length;a.goal=homes[a.patrolI].clone();}}}}}
   const goal=a.mode==='hunt'&&a.target?.alive?posOf(a.target):a.goal;
   if(goal&&clock>=a.stunUntil){
    const to=goal.clone().sub(a.pos).setY(0),d=to.length(),sp=a.page?WATCHER.carry:night?WATCHER.night:WATCHER.day;
    if(d>1.1)a.pos.addScaledVector(to.normalize(),Math.min(d-1,sp*dt));
    if(d>.05)w.rotation.y=Math.atan2(to.x,to.z);
    if(a.mode==='hunt'&&a.target?.alive&&d<1.6&&a.hitT<=0&&level(a.target)){a.hitT=WATCHER.every;const t=a.target,dir=posOf(t).clone().sub(a.pos).setY(0).normalize();
     damage(t,night?WATCHER.hitNight:WATCHER.hitDay,null,{kind:'attendant',blast:true,dir});chime([62,41],.16,.09);snd('watcher-roar',a.pos,1);if(t===player)snd('jump-scare',null,.4);if(t===player)o.onImpact?.(a.pos,1.2);
     if(t.alive&&pagesOf(t)){dropPages(t);if(t===player)announce('THE WATCHER TORE THE PAGES FROM YOU');}}
    if(a.mode==='fetch'&&a.fetch&&d<1.3){const pg=a.fetch;if(pg.state==='loose'&&pg.loot){removeLoot(pg.loot);pg.loot=null;pg.state='watcher';pg.carrier=null;a.page=pg;a.think=0;}a.fetch=null;}
    if(a.mode==='return'&&a.page&&d<1.3){const pg=a.page;placePage(pg,pg.home&&!pages.some(o2=>o2!==pg&&o2.loot&&o2.loot.pos.distanceTo(pg.home)<2.5)?pg.home:pageSpot(pg.i));a.page=null;a.think=0;pushFeed(`<i>THE WATCHER RETURNED PAGE ${pg.i+1}</i>`);}
   }
   w.position.set(a.pos.x,groundY(a.pos.x,a.pos.z)+Math.sin(clock*1.7)*.06+(clock<a.stunUntil?-.4:0),a.pos.z);
   // The page he carries glows in his hand.
   const hm=a.heldMesh;hm.visible=!!a.page;if(a.page){hm.position.set(a.pos.x+Math.sin(w.rotation.y)*.55,w.position.y+1.7,a.pos.z+Math.cos(w.rotation.y)*.55);hm.rotation.y=w.rotation.y;}
   // A heartbeat that quickens as he closes in on you (always when he is hunting you).
   if(player?.alive){const d=posOf(player).distanceTo(a.pos);if((d<28||a.target===player&&d<45)&&clock>=beatAt){beatAt=clock+.35+Math.min(1,d/28)*1.2;chime([55,46],.13,.11);}}
  }
  function hurtAttendant(amount){
   const a=attendant;if(!a||clock<a.stunUntil)return;a.hurt+=amount;
   if(a.hurt>=ATTENDANT.stun){a.hurt=0;a.stunUntil=clock+ATTENDANT.stunFor;announce('THE WATCHER IS STUNNED');chime([330,247,185],.1,.06);}
  }
  function restock(){
   for(const pad of pads){if(loot.includes(pad.l))continue;if(!pad.respawnAt)pad.respawnAt=clock+(pad.spec?.weapon==='rocket'?ROCKET_RESTOCK:PAD_RESTOCK);else if(clock>=pad.respawnAt){pad.l=dropItem(rollItem(pad.spec),pad.x,pad.z);pad.respawnAt=0;}}
   for(const c of chests)if(c.open&&c.restockAt&&clock>=c.restockAt){c.open=false;c.lidPivot.rotation.x=0;c.glow.visible=!c.far;c.restockAt=0;}
  }

  // A slide or dive into someone: they go down (and get back up) and their weapon flies out of their hands.
  function disarm(b,dir){
   const id=b.weapon;if(!id||id==='axe'||!b.weapons[id])return null;
   const it=rollItem({weapon:id});it.loaded=b.weapons[id].loaded;delete b.weapons[id];setBotWeapon(b,botBestWeapon(b));
   const p=posOf(b),l=dropItem(it,p.x,p.z,new T.Vector3(dir.x*2.6+rand(-.6,.6),3.4,dir.z*2.6+rand(-.6,.6)));if(l){l.y=p.y+1.1;l.group.position.y=l.y;}
   return id;
  }
  // Doors in every building's front and back arch: pushed open by whoever walks through, smashed off their hinges by
  // anyone charging through (sprint, slide, dive) or by a blast; re-hung a minute later.
  /* ---------------------------------------------------------------- The Refiner's Fire */
  // An altar at the edge of the Commons where cash refines the gun in hand (combat.js refine): three tiers, the last
  // with a gift, laser shots or explosive rounds. "He is like a refiner's fire" (Malachi 3:2).
  const FORGE_COST=[500,1200,2500];let forge=null;
  // The altar is a stone plinth with an iron bowl of coals and a living fire: crossed sheets of a procedural flame (a
  // turbulent noise field shaped into licking tongues, white-hot at the root through gold and orange to red tips),
  // embers rising in the draught, and a warm glow on the paving. No real light: the light count is part of every
  // shader in the scene, and adding one would recompile them all. The fire grows with every gun given to it this
  // match: the gun goes into it as a stream of sparks, the blaze roars up, then settles bigger than before.
  const FLAME_VERT='varying vec2 vUv;varying float vCore;attribute float core;void main(){vUv=uv;vCore=core;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const FLAME_FRAG=`uniform float time,surge,heatGain;varying vec2 vUv;varying float vCore;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
   float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
   void main(){float x=(vUv.x-.5)*2.,y=vUv.y,t=time*(1.+surge*.6);
    vec2 q=vec2(x*1.3+vCore*3.1,y*1.7-t*1.5);
    vec2 w=vec2(fbm(q+vec2(0.,t*.35)),fbm(q*1.3+vec2(5.2,1.3)));
    float n=fbm(q*1.9+w*1.7-vec2(0.,t*.8));
    float sway=(w.x-.5)*.7*y*y+sin(t*1.9+y*4.+vCore*2.)*.05*y;
    float width=mix(mix(.85,.5,vCore),.02,pow(y,.85));
    float d=abs(x+sway)/width;
    float shape=1.-smoothstep(.3,1.,d);
    float tongues=smoothstep(.3,.7,n+.62-y*(1.05-surge*.2));
    float body=shape*tongues*smoothstep(0.,.07,y);
    float heat=clamp(body*(1.05-y*.85)*(1.1-d*.55)+vCore*.18*body,0.,1.);
    vec3 c=mix(vec3(.5,.05,0.),vec3(1.,.34,.03),smoothstep(.05,.35,heat));c=mix(c,vec3(1.,.68,.18),smoothstep(.35,.65,heat));c=mix(c,vec3(1.,.93,.72),smoothstep(.72,1.,heat));
    gl_FragColor=vec4(c*smoothstep(.02,.22,heat)*(.3+.7*heat)*heatGain*(1.-vCore*.35),1.);}`;
  const FORGE_EMBERS=90;
  function buildForge(){
   if(DEAD)return;// no fire burns in the dead city
   if(forge){forge.g.removeFromParent();forge.g.traverse(n=>{n.geometry?.dispose?.();});forge=null;}
   const spots=[[30,-62],[-6,-62],[12,-84],[12,-41],[34,-55]];let at=null;
   for(const [x,z] of spots){const q=new T.Vector3(x,0,z);if(!blocked(q)&&!blocked(q.clone().add(new T.Vector3(1.2,0,0)))&&!blocked(q.clone().add(new T.Vector3(-1.2,0,0)))){at=q;break;}}
   if(!at)at=new T.Vector3(spots[0][0],0,spots[0][1]);
   const g=new T.Group();g.name="The Refiner's Fire";g.position.set(at.x,groundY(at.x,at.z),at.z);
   const stone=new T.MeshStandardMaterial({color:0x48433d,roughness:.95}),dark=new T.MeshStandardMaterial({color:0x221f1c,roughness:1}),iron=new T.MeshStandardMaterial({color:0x3a332c,roughness:.6,metalness:.55,emissive:0x3a1000,emissiveIntensity:.2});
   const add=(geo,m,x,y,z)=>{const o2=new T.Mesh(geo,m);o2.position.set(x,y,z);g.add(o2);return o2;};
   // Plinth: a stepped stone base, then a tapering column.
   add(new T.CylinderGeometry(1.25,1.4,.28,10),dark,0,.14,0);add(new T.CylinderGeometry(.62,.85,.95,10),stone,0,.75,0);
   // The bowl: an iron dish turned on a lathe, lip rolled outward.
   const prof=[[0,0],[.35,.02],[.62,.12],[.8,.3],[.9,.44],[.96,.47],[.9,.5]].map(([x,y])=>new T.Vector2(x,y));
   const bowl=add(new T.LatheGeometry(prof,28),iron,0,1.2,0);bowl.material.side=T.DoubleSide;
   // Coals: a bed of embers that breathe with the fire.
   const cc=document.createElement('canvas');cc.width=cc.height=128;const cx=cc.getContext('2d');cx.fillStyle='#120804';cx.fillRect(0,0,128,128);
   for(let i=0;i<260;i++){const x=Math.random()*128,y=Math.random()*128,r=2+Math.random()*7,hot=Math.random();const gr=cx.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,hot>.6?'#ffd27a':hot>.25?'#ff6a10':'#7a1a02');gr.addColorStop(1,'rgba(20,6,2,0)');cx.fillStyle=gr;cx.fillRect(x-r,y-r,r*2,r*2);}
   const coalMap=new T.CanvasTexture(cc);coalMap.colorSpace=T.SRGBColorSpace;
   const coals=add(new T.CircleGeometry(.84,28),new T.MeshBasicMaterial({map:coalMap,color:0xffffff}),0,1.6,0);coals.rotation.x=-Math.PI/2;
   // The fire: three crossed sheets of flame and three narrower, hotter ones inside, one draw.
   const sheets=[];for(const core of [0,1])for(let k=0;k<3;k++){const w=core?.8:1.5,h=core?1.5:2.3,pl=new T.PlaneGeometry(w,h).translate(0,h/2,0).rotateY(k*Math.PI/3+(core?.5:0));pl.setAttribute('core',new T.Float32BufferAttribute(new Array(4).fill(core),1));sheets.push(pl);}
   const flameGeo=mergeGeos(sheets),flameMat=new T.ShaderMaterial({vertexShader:FLAME_VERT,fragmentShader:FLAME_FRAG,uniforms:{time:{value:0},surge:{value:0},heatGain:{value:1.05}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false});
   const flame=new T.Mesh(flameGeo,flameMat);flame.position.y=1.55;flame.renderOrder=3;g.add(flame);
   // Embers in the draught.
   const ec=document.createElement('canvas');ec.width=ec.height=32;const ex=ec.getContext('2d'),eg=ex.createRadialGradient(16,16,0,16,16,16);eg.addColorStop(0,'rgba(255,240,200,1)');eg.addColorStop(.35,'rgba(255,150,40,.8)');eg.addColorStop(1,'rgba(255,60,0,0)');ex.fillStyle=eg;ex.fillRect(0,0,32,32);
   const ePos=new Float32Array(FORGE_EMBERS*3),eCol=new Float32Array(FORGE_EMBERS*3),eGeo=new T.BufferGeometry();eGeo.setAttribute('position',new T.BufferAttribute(ePos,3).setUsage(T.DynamicDrawUsage));eGeo.setAttribute('color',new T.BufferAttribute(eCol,3).setUsage(T.DynamicDrawUsage));
   const embers=new T.Points(eGeo,new T.PointsMaterial({map:new T.CanvasTexture(ec),size:.09,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,sizeAttenuation:true}));embers.frustumCulled=false;embers.renderOrder=4;g.add(embers);
   const sparks=Array.from({length:FORGE_EMBERS},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0,age:1,stream:false}));
   // Warm light on the paving round it, breathing with the flame.
   const gc=document.createElement('canvas');gc.width=gc.height=128;const gx=gc.getContext('2d'),gg=gx.createRadialGradient(64,64,0,64,64,64);gg.addColorStop(0,'rgba(255,170,70,.55)');gg.addColorStop(.4,'rgba(255,110,30,.22)');gg.addColorStop(1,'rgba(255,80,10,0)');gx.fillStyle=gg;gx.fillRect(0,0,128,128);
   const glow=add(new T.PlaneGeometry(7,7),new T.MeshBasicMaterial({map:new T.CanvasTexture(gc),transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),0,.03,0);glow.rotation.x=-Math.PI/2;
   const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.fillStyle='rgba(14,8,4,.82)';x.fillRect(0,0,512,96);x.strokeStyle='rgba(255,170,70,.6)';x.lineWidth=3;x.strokeRect(6,6,500,84);x.fillStyle='#ffc070';x.font='600 44px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.fillText("THE REFINER'S FIRE",256,50);
   const sign=new T.Mesh(new T.PlaneGeometry(2.1,.4),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true}));sign.position.set(0,4.4,0);g.add(sign);
   g.traverse(n=>{n.userData.noHit=true;});root.add(g);
   forge={g,pos:at,flame,flameMat,coals,embers,ePos,eCol,sparks,glow,sign,iron,level:1,target:1,surge:0,next:0};
  }
  function mergeGeos(list){const out=new T.BufferGeometry(),names=['position','normal','uv','core'];let n=0,ni=0;for(const g of list){n+=g.attributes.position.count;ni+=g.index.count;}
   for(const a of names){const size=list[0].attributes[a].itemSize,arr=new Float32Array(n*size);let o=0;for(const g of list){arr.set(g.attributes[a].array,o);o+=g.attributes[a].array.length;}out.setAttribute(a,new T.BufferAttribute(arr,size));}
   const idx=new Uint16Array(ni);let o=0,base=0;for(const g of list){for(let i=0;i<g.index.count;i++)idx[o++]=g.index.getX(i)+base;base+=g.attributes.position.count;g.dispose();}out.setIndex(new T.BufferAttribute(idx,1));out.computeBoundingSphere();return out;}
  function emitSpark(s,stream,from){const f=forge;s.stream=!!stream;s.age=0;
   if(stream){s.p.copy(from).add(new T.Vector3((Math.random()-.5)*.3,(Math.random()-.5)*.2,(Math.random()-.5)*.3));s.life=.55+Math.random()*.35;s.v.set(0,0,0);}
   else{const a=Math.random()*6.283,r=Math.random()*.45*f.level;s.p.set(Math.cos(a)*r,1.6+Math.random()*.4,Math.sin(a)*r);s.v.set((Math.random()-.5)*.5,1.2+Math.random()*1.8*f.level,(Math.random()-.5)*.5);s.life=1.2+Math.random()*1.6;}}
  function updateForge(dt){if(!forge)return;const f=forge,t=clock;
   f.surge=Math.max(0,f.surge-dt*.55);f.level+=(f.target-f.level)*Math.min(1,dt*1.2);
   // Flicker: a few unrelated wobbles, so it never pulses in step.
   const flick=1+Math.sin(t*7.3)*.04+Math.sin(t*13.1+1.3)*.03+Math.sin(t*23.7+2.1)*.02,tall=f.level*(1+f.surge*.55)*flick,wide=(1+(f.level-1)*.35)*(1+f.surge*.15)*(.95+.05*flick);
   f.flame.scale.set(wide,tall,wide);f.flameMat.uniforms.time.value=t;f.flameMat.uniforms.surge.value=f.surge;f.flameMat.uniforms.heatGain.value=1.05+f.surge*.45;
   f.coals.material.color.setScalar(.75+.25*flick+f.surge*.4);f.iron.emissiveIntensity=.12+.08*flick*f.level+f.surge*.35;
   f.glow.material.opacity=.75+.25*flick;f.glow.scale.setScalar(.8+.25*f.level+f.surge*.4);f.sign.quaternion.copy(camera.quaternion);f.sign.position.y=1.6+2.4*f.level*.9+.6;
   // Embers: a steady trickle from the coals, more as it grows; a stream from the giver's hands while a gun goes in.
   f.next-=dt;const rate=.035/Math.max(.6,f.level*(1+f.surge*2));const local=new T.Vector3();
   for(const s of f.sparks){if(s.age>=s.life&&f.next<=0){emitSpark(s,false);f.next+=rate;}}
   if(f.streamUntil>t){local.copy(camera.position).add(new T.Vector3(.18,-.28,-.9).applyQuaternion(camera.quaternion));f.g.worldToLocal(local);
    let n=6;for(const s of f.sparks){if(n<=0)break;if(s.age>=s.life||!s.stream&&s.age>s.life*.6){emitSpark(s,true,local);n--;}}}
   const hearth=new T.Vector3(0,1.75,0);
   for(let i=0;i<f.sparks.length;i++){const s=f.sparks[i];s.age+=dt;const k=Math.min(1,s.age/s.life);
    if(s.stream){const u=Math.min(1,s.age/s.life);s.p.lerp(hearth,Math.min(1,dt*(2.5+u*6)));s.p.y+=Math.sin(u*Math.PI)*dt*1.2;}
    else{s.v.x+=Math.sin(t*3+i)*dt*.6;s.v.z+=Math.cos(t*2.6+i*1.7)*dt*.6;s.v.y-=dt*.25;s.p.addScaledVector(s.v,dt);}
    const live=s.age<s.life?(1-k)*(s.stream?1.6:1):0,hot=s.stream?1:1-k*.6;
    f.ePos[i*3]=s.p.x;f.ePos[i*3+1]=s.p.y;f.ePos[i*3+2]=s.p.z;f.eCol[i*3]=live;f.eCol[i*3+1]=live*(.35+.45*hot);f.eCol[i*3+2]=live*.12*hot;}
   f.embers.geometry.attributes.position.needsUpdate=true;f.embers.geometry.attributes.color.needsUpdate=true;
  }
  function forgeOffer(){
   const w=combat.inspect().weapon;if(!w||['fists','axe','c4'].includes(w))return {text:"THE REFINER'S FIRE · HOLD A GUN",ok:false};
   const r=combat.arsenal.refined?.(w);if(!r)return {text:"THE REFINER'S FIRE",ok:false};
   const name=(combat.weapons.find(x=>x.id===w)?.name||w.toUpperCase());
   if(r.tier>=r.max)return {text:name+' · FULLY REFINED'+(r.gift?' · '+(r.gift==='laser'?'LASER':'EXPLOSIVE ROUNDS'):''),ok:false};
   const cost=FORGE_COST[r.tier];return {text:'REFINE '+name+' · '+(window.EdenWallet?.format?.(cost)||'$'+cost)+(r.tier+1===r.max?' · A GIFT':''),ok:true,cost,w};
  }
  function refineGun(){
   const o2=forgeOffer();if(!o2.ok){announce(o2.text);return;}
   const W2=window.EdenWallet;if(!W2?.spend(o2.cost,'refine')){announce('NOT ENOUGH CASH · '+(W2?.format?.(o2.cost)||'$'+o2.cost));chime([220,180],.05,.06);return;}
   const r=combat.arsenal.refine(o2.w);if(!r)return;hud.showCash?.();
   // The gun goes into the fire as a stream of sparks; the blaze roars up, then settles bigger than before.
   forge.streamUntil=clock+.7;forge.surge=1;forge.target=Math.min(2,forge.target+.25);
   chime([131,165,196],.09,.05);setTimeout(()=>chime([523,659,784,1046],.07,.06),550);window.btrSound?.whoosh?.(.8);
   announce(r.gift?'REFINED · '+(r.gift==='laser'?'LASER SHOTS':'EXPLOSIVE ROUNDS'):'REFINED · TIER '+r.tier+' · +'+Math.round(r.tier*35)+'% DAMAGE');
  }

  // A ledged door: stiles and three rails nailed over the boards, iron straps from the hinge with studs, a ring to pull.
  // Every layer stands clear of the one under it, on both sides, so nothing flickers; it all joins the leaf's mesh.
  function dressLeaf(M,leaf,side){
   const timber=(w,h,x,y,s)=>{const b=box(w,h,.03,M.door,leaf,x,y,s*.05),P=b.geometry.attributes.position,U=b.geometry.attributes.uv,flat=w>h;for(let i=0;i<P.count;i++)U.setXY(i,flat?P.getY(i)/1.58+.03+y*.17:P.getX(i)/1.58+.09,flat?P.getX(i)/2.8+y:P.getY(i)/2.8);b.castShadow=false;};
   const iron=(w,h,d,x,y,z,m=M.doorIron)=>{box(w,h,d,m,leaf,x,y,z).castShadow=false;};
   for(const s of [1,-1]){
    for(const x of [-.715,.715])timber(.15,2.82,x,0,s);for(const [y,h] of [[-1.09,.64],[-.12,.2],[1.29,.24]])timber(1.28,h,0,y,s);
    for(const y of [-.92,1.29]){iron(1.22,.075,.014,side*.17,y,s*.074);iron(.05,.17,.016,-side*.46,y,s*.075);for(let k=0;k<4;k++)iron(.034,.034,.014,side*(.68-k*.33),y,s*.086);}
    if(side>0)iron(.11,2.8,.014,-.815,0,s*.0735,M.door);// the strip that covers the gap where the leaves meet
    iron(.1,.24,.014,-side*.7,-.12,s*.074);const ring=new T.Mesh(new T.TorusGeometry(.055,.011,6,16),M.brass);ring.position.set(-side*.7,-.15,s*.098);ring.rotation.x=s*.18;leaf.add(ring);iron(.03,.03,.03,-side*.7,-.095,s*.09,M.brass);
   }
  }
  function buildDoors(){
   const M=materials();doors=[];
   for(const lm of layout.landmarks){if(lm.id==='gardens')continue;
    for(const end of [-1,1]){const z=lm.z+end*lm.d/2,g=new T.Group();/* the sill, never the porch roof above it (which is there or not, as the models load) */let sill=0;try{sill=combat.groundAt(lm.x,z,1.6)??0;}catch{}g.position.set(lm.x,Math.min(groundY(lm.x,z),sill),z);root.add(g);
     const leaves=[-1,1].map(side=>{const pivot=new T.Group();pivot.position.set(side*1.62,0,0);g.add(pivot);const leaf=box(1.58,2.82,.07,M.door||M.wood,pivot,-side*.8,1.41,0);if(M.door)dressLeaf(M,leaf,side);else box(.06,.18,.12,M.brass,pivot,-side*1.45,1.15,0);return {pivot,leaf,side,a:0,v:0,gone:false};});
     g.traverse(n=>{n.userData.noHit=true;});
     // Panels and straps join their leaf (one or two draws a leaf, not eight); the leaf itself still swings and flies off.
     for(const l of leaves)if(l.leaf)window.mergeStatic?.(T,l.leaf,{into:true});
      if(window.edenTwins)for(const l of leaves){let i=0;l.pivot.traverse(n=>{if(n.isMesh)window.edenTwins.add('door '+l.side+' '+i++,n)/* a left and a right leaf are not the same shape */;});}
     doors.push({g,end,lm,leaves,x:lm.x,z,brokenAt:0});}}
  }
  function smashDoor(d,dir,force=6){
   if(d.leaves.every(l=>l.gone))return false;snd('door-smash',new T.Vector3(d.x,1,d.z),.9);
   for(const l of d.leaves){if(l.gone)continue;l.gone=true;const w=l.leaf.getWorldPosition(new T.Vector3());const q=l.leaf.getWorldQuaternion(new T.Quaternion());l.pivot.remove(l.leaf);root.add(l.leaf);l.leaf.position.copy(root.worldToLocal(w));l.leaf.quaternion.copy(q);
    l.debris={vel:dir.clone().setY(0).normalize().multiplyScalar(force*rand(.8,1.2)).add(new T.Vector3(l.side*rand(.5,1.5),rand(1.5,3),0)),spin:new T.Vector3(rand(-4,4),rand(-3,3),rand(-4,4)),t:0};}
   d.brokenAt=clock;chime([180,120,90],.12,.03);o.onImpact?.(new T.Vector3(d.x,0,d.z),.5);return true;
  }
  function updateDoors(dt){
   const people=combatants();
   for(const d of doors){
    // Re-hang a minute after a smash.
    if(d.brokenAt&&clock-d.brokenAt>60){for(const l of d.leaves){l.leaf.parent?.remove(l.leaf);l.leaf.position.set(-l.side*.8,1.41,0);l.leaf.rotation.set(0,0,0);l.pivot.add(l.leaf);l.gone=false;l.debris=null;l.a=0;l.v=0;}d.brokenAt=0;}
    let push=0;
    for(const c of people){const p=posOf(c),dx=p.x-d.x,dz=p.z-d.z;if(Math.abs(dx)>1.9||Math.abs(dz)>1.6)continue;
     if(lockedDoor(d)&&!(c===player&&(player.speed||0)>6.2&&pagesOf(player)>=DEAD_PAGES))continue;// the temple's own door gives way to a run only with all eight
     const sp=c===player?(player.speed||0):c.stride*3.6;
     if(c===player&&sp>6.2&&Math.abs(dz)<.9&&d.leaves.some(l=>!l.gone&&Math.abs(l.a)<.7)){const dir=new T.Vector3(0,0,-Math.sign(dz)||1);smashDoor(d,dir,sp);announce('SMASHED THROUGH');if(DEAD&&d.lm.id==='temple')DEAD.onBreakIn?.();continue;}
     push=-Math.sign(dz)*(1.45)*(1-Math.max(0,Math.abs(dz)-.6)/1);}
    for(const l of d.leaves){
     if(l.gone){if(l.debris&&l.debris.t<20){const b=l.debris;b.t+=dt;if(l.leaf.position.y>.06||b.vel.y>0){b.vel.y-=9.8*dt;l.leaf.position.addScaledVector(b.vel,dt);l.leaf.rotation.x+=b.spin.x*dt;l.leaf.rotation.y+=b.spin.y*dt;l.leaf.rotation.z+=b.spin.z*dt;if(l.leaf.position.y<.06){l.leaf.position.y=.06;b.vel.multiplyScalar(.3);b.vel.y=Math.abs(b.vel.y)>1.2?-b.vel.y*.3:0;b.spin.multiplyScalar(.4);}}}continue;}
     // Each leaf swings away from whoever pushes it (the end sign turns "outward" into the right rotation) and springs shut.
     const target=push*l.side*d.end;l.v+=((target-l.a)*40-l.v*7)*dt;l.a+=l.v*dt;if(Math.abs(target-l.a)<1e-4&&Math.abs(l.v)<1e-3){l.a=target;l.v=0;}/* shut is shut: a door still settling by a billionth was sent to the graphics card for ever */l.pivot.rotation.y=l.a;}
   }
  }
  // A bot tackles you: you go down, take a hit and your gun flies out (catch it in the air with F).
  function tackled(b,dir){
   if(!player?.alive||clock<(player.protectUntil||0))return;
   const cur=combat.inspect().weapon;let lost=null;
   if(cur&&!['axe','c4','fists'].includes(cur)){const old=combat.arsenal.variantOf?.(cur)||null,loaded=combat.arsenal.drop(cur);const it=rollItem({weapon:cur,variant:old});it.loaded=loaded;const p=posOf(player);const l=dropItem(it,p.x,p.z,new T.Vector3(dir.x*2.2+rand(-.5,.5),3.8,dir.z*2.2+rand(-.5,.5)));if(l){l.y=p.y+1.3;l.group.position.y=l.y;}lost=W(cur)?.name||cur;}
   damage(player,15,b,{weapon:'melee',dir:dir.clone()});o.onTackled?.(dir);
   announce(lost?`${b.name} TACKLED YOU · ${lost} KNOCKED LOOSE · ${window.edenControls?.hint('loot')||'F'} TO CATCH`:`${b.name} TACKLED YOU`);chime([120,80],.14,.05);
  }
  function tackle(feet,dir,speed){
   if(!active||!player?.alive)return null;
   for(const b of bots){if(!b.alive||clock<(b.tackledUntil||0))continue;const q=b.root.position,to=q.clone().sub(feet).setY(0),d=to.length();
    if(d>1.35||d<1e-3||to.normalize().dot(dir)<.25)continue;
    b.tackledUntil=clock+2.5;b.model.motion?.knockdown?.(dir.clone(),1.6+speed*.12);
    const lost=disarm(b,dir);damage(b,12,player,{weapon:'melee',dir:dir.clone()});tackledBot(b);
    b.state='fight';b.target=player;b.aimT=b.reaction+1.2;b.fireT=Math.max(b.fireT,1.4);
    announce(lost?`TACKLED ${b.name} · ${W(lost)?.name||lost.toUpperCase()} DROPPED`:`TACKLED ${b.name}`);chime([140,98],.12,.05);
    return {name:b.name,dropped:lost};}
   return null;
  }

  // Feet must cross the opponent's upper body while descending. Test the
  // swept segment so a fast frame cannot skip the hit, and never use the
  // third-person camera as the player's physical position.
  function landingCrossing(from,to,target,head=1.5,radius=.72){
   const top=target.y+head,drop=from.y-to.y;
   if(drop<=0||from.y<top||to.y>top)return null;
   const t=(from.y-top)/drop,x=from.x+(to.x-from.x)*t,z=from.z+(to.z-from.z)*t;
   return Math.hypot(x-target.x,z-target.z)<=radius?{x,y:top,z}:null;
  }
  function updateMomentumLanding(p,dt){
   const m=o.movement?.(),previous=player.impactPoint;
   if(!m)return;
   if(m.airborne&&!player.impactAir){player.impactCharge=m.momentum>=.9;player.impactUsed=false;}
   if(previous&&dt>0&&dt<=.1&&phase==='live'&&player.impactCharge&&!player.impactUsed&&
      (m.airborne||player.impactAir)&&Math.hypot(m.velocity.x,m.velocity.z)>=6&&previous.distanceTo(p)<2.5){
    for(const b of bots){
     if(!b.alive||clock<(b.tackledUntil||0)||b.model.motion?.downAmount?.()>0)continue;
     const cross=landingCrossing(previous,p,b.root.position);if(!cross)continue;
     const at=new T.Vector3(cross.x,cross.y+.1,cross.z),end=b.root.position.clone().add(new T.Vector3(0,1.35,0));
     if(!los(at,end))continue;
     player.impactUsed=true;player.stomps=(player.stomps||0)+1;b.tackledUntil=clock+2.5;
     const dir=m.velocity.clone().setY(0).normalize();
     damage(b,24,player,{weapon:'stomp',dir:dir.clone()});
     if(b.alive){b.model.motion?.knockdown?.(dir,2.4);tackledBot(b);}
     const lost=disarm(b,dir);b.aimT=b.reaction+1.2;b.fireT=Math.max(b.fireT,1.6);
     o.onMomentumLanding?.();announce('MOMENTUM TAKEDOWN · '+b.name+(lost?' · WEAPON DROPPED':''));chime([180,90],.12,.07);
     break; // one victim per jump, no repeated damage while overlapping
    }
   }
   player.impactAir=!!m.airborne;
   if(!m.airborne)player.impactCharge=false;
   (player.impactPoint??=new T.Vector3()).copy(p);
  }

  // A sprinting shoulder charge: no jump or crouch press needed. Sweep actual
  // feet before bot separation can push the victim out of the contact radius.
  function updateRunTackle(dt){
   const m=o.movement?.();if(!player?.alive||phase!=='live'||!m)return;
   const p=posOf(player),last=player.runPoint,speed=Math.hypot(m.velocity.x,m.velocity.z);
   const valid=last&&dt>0&&dt<=.1&&last.distanceTo(p)<2.5&&!m.airborne&&m.momentum>=.75&&speed>=6.8&&clock>=(player.ramUntil||0);
   if(valid){
    const dx=p.x-last.x,dz=p.z-last.z,len2=dx*dx+dz*dz,dir=m.velocity.clone().setY(0).normalize();
    for(const b of bots){
     if(!b.alive||clock<(b.tackledUntil||0)||b.model.motion?.downAmount?.()>0)continue;
     const q=b.root.position;if(Math.abs(q.y-p.y)>1)continue;
     const t=len2>1e-8?clamp(((q.x-last.x)*dx+(q.z-last.z)*dz)/len2,0,1):1;
     if(Math.hypot(q.x-last.x-dx*t,q.z-last.z-dz*t)>1.15||(q.x-p.x)*dir.x+(q.z-p.z)*dir.z<-.3)continue;
     if(!los(p.clone().add(new T.Vector3(0,1.1,0)),q.clone().add(new T.Vector3(0,1.1,0))))continue;
     player.ramUntil=clock+1.1;player.rams=(player.rams||0)+1;b.tackledUntil=clock+2.5;
     damage(b,28,player,{weapon:'ram',dir:dir.clone()});if(b.alive){b.model.motion?.knockdown?.(dir,2.6);tackledBot(b);}
     const lost=disarm(b,dir);b.aimT=b.reaction+1.2;b.fireT=Math.max(b.fireT,1.6);
     o.onRunTackle?.();announce('SPRINT TACKLE · '+b.name+(lost?' · WEAPON DROPPED':''));chime([160,85],.12,.07);break;
    }
   }
   (player.runPoint??=new T.Vector3()).copy(p);
  }

  // ---------- Stealth takedown ----------
  // Come up behind someone (or on one who is busy with someone else) and press F: you grab them from behind and put them
  // down quietly. It is the paired Mixamo assassination COWNinja uses (cowninja/main.js): assassin and victim sample one
  // clock, so the grab never drifts apart, and both authored paths are checked against walls before either one commits.
  // The view swings out to third person for it and back after. Getting shot does not stop it; you dying, or the victim
  // being killed by someone else, does (the victim then knows you are there).
  const TAKEDOWN={reach:1.9,behind:-.2,start:2,speed:1.45};
  // Bots see what is in front of them (a 160 degree view). Behind, they only hear you: a sprint carries, a walk less,
  // a crouch almost nothing. One already fighting you keeps track of you.
  // How many may come at you at once: one until your first kill, two until your fourth, then three. A zombie horde is a horde, and whoever you
  // hurt yourself always answers.
  function crowded(b){
   // The dead city: the nearest three have the turn. One who comes closer takes it from one stuck behind the ring.
   if(DEAD&&!b.hall&&player){const at=posOf(player),mine=b.root.position.distanceTo(at),on=b.state==='fight'&&b.target===player;let n=0;for(const q of bots)if(q!==b&&q.alive&&q.state==='fight'&&q.target===player&&q.root.position.distanceTo(at)<mine+(on?0:3)&&++n>=3)return true;return false;}
   if(b.kind==='zombie'||b.hall||b.target===player)return false;const most=player.kills>=4?3:player.kills?2:1;let n=0;for(const q of bots)if(q!==b&&q.alive&&q.kind!=='zombie'&&q.state==='fight'&&q.target===player&&++n>=most)return true;return false;}
  function noticesPlayer(b,raw){
   if(b.state==='fight'&&b.target===player)return true;
   if(DEAD&&chaos()&&raw<30)return true;// they are looking for you: in plain sight is seen (the caller checks the line)
   const q=b.root.position,pp=posOf(player),dx=pp.x-q.x,dz=pp.z-q.z,d=Math.hypot(dx,dz)||1,h=b.root.rotation.y;
   if((Math.sin(h)*dx+Math.cos(h)*dz)/d>.17)return true;
   const m=o.movement?.(),speed=m?Math.hypot(m.velocity.x,m.velocity.z):0,hear=m?.crouched?1.4:speed>5.5?14:speed>.6?4.5:2.2;
   return raw<hear;
  }
  // Paired-clip placement (same maths as cowninja/animation-path.js, which is an ES module this classic script cannot import).
  function hipScale(model){
   const h=model?.motion?.bindHipHeight?.();if(Number.isFinite(h)&&h>0)return h;
   const r=model?.skeleton?.bones?.findIndex(n=>n.name==='root'),inv=model?.skeleton?.boneInverses?.[r];
   return inv?Math.abs(inv.clone().invert().elements[13]*model.root.scale.y):1;
  }
  function clipPath(A,id,model,{x,z,yaw,start,end}){
   const base=A.rootOffset?.(id,start)||{x:0,z:0},k=hipScale(model),c=Math.cos(yaw),s=Math.sin(yaw);
   return {sample(progress){const time=start+clamp(progress,0,1)*(end-start),q=A.rootOffset?.(id,time)||base,dx=(q.x-base.x)*k,dz=(q.z-base.z)*k;return {x:x+c*dx+s*dz,z:z-s*dx+c*dz,time};}};
  }
  function pairedAnchor(A,attacker,victim,{x,z,yaw,start}){
   const a=A.rootOffset?.('stealthAssassin',start)||{x:0,z:0},v=A.rootOffset?.('stealthVictim',start)||{x:0,z:0},sa=hipScale(attacker),sv=hipScale(victim);
   const dx=v.x*sv-a.x*sa,dz=1.83*(sa+sv)/2+v.z*sv-a.z*sa;
   return {x:x-Math.cos(yaw)*dx-Math.sin(yaw)*dz,z:z+Math.sin(yaw)*dx-Math.cos(yaw)*dz};
  }
  function pathClear(path,from){
   const probe=new T.Vector3(),ok=(x,z)=>{probe.set(x,0,z);return !blocked(probe);};
   let at=from||path.sample(0);
   for(let i=0;i<=60;i++){const next=path.sample(i/60),n=Math.max(1,Math.ceil(Math.hypot(next.x-at.x,next.z-at.z)/.1));
    for(let j=1;j<=n;j++)if(!ok(at.x+(next.x-at.x)*j/n,at.z+(next.z-at.z)*j/n))return false;at=next;}
   return true;
  }
  function takedownTarget(){
   const A=window.GardenAnim;
   if(phase!=='live'||!player?.alive||player.hold||player.takedown||!A?.has?.('stealthAssassin')||!A.has('stealthVictim'))return null;
   if(o.movement?.()?.airborne)return null;
   const p=posOf(player);let best=null,bd=TAKEDOWN.reach;
   for(const b of bots){
    if(!b.alive||b.takedown||b.frozen||!b.model.motion?.play||b.model.motion.downAmount?.()>0)continue;
    const q=b.root.position;if(Math.abs(q.y-p.y)>.6)continue;
    const dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);if(d>=bd||d<.05)continue;
    const h=b.root.rotation.y,behind=(Math.sin(h)*dx+Math.cos(h)*dz)/d<TAKEDOWN.behind,unaware=!(b.state==='fight'&&b.target===player);
    if(!behind&&!unaware)continue;
    if(!los(p.clone().setY(p.y+1.1),q.clone().setY(q.y+1.1)))continue;
    best=b;bd=d;
   }
   return best;
  }
  function startTakedown(b){
   const A=window.GardenAnim,me=o.playerModel?.()||b.model;if(!b?.alive||b.takedown||player.takedown)return false;
   const end=Math.min(A.duration('stealthAssassin'),A.duration('stealthVictim')),start=Math.min(TAKEDOWN.start,end*.3),yaw=b.root.rotation.y,q=b.root.position;
   const victim=clipPath(A,'stealthVictim',b.model,{x:q.x,z:q.z,yaw,start,end}),at=pairedAnchor(A,me,b.model,{x:q.x,z:q.z,yaw,start});
   const path=clipPath(A,'stealthAssassin',me,{x:at.x,z:at.z,yaw,start,end}),from=posOf(player);
   if(!pathClear(victim)||!pathClear(path,{x:from.x,z:from.z}))return false;
   const motion=b.model.motion;motion.stop?.(null,.14);motion.guard?.(0);motion.hold?.(null);b.hand.clear();
   const layer=motion.play('stealthVictim',{fade:.18,speed:0,start,mask:'full',arms:true,weight:1,hold:true});
   if(!layer){setBotWeapon(b,b.weapon);return false;}
   b.takedown={layer,path:victim};b.stagger=null;b.fireT=Math.max(b.fireT,9);b.bashT=Math.max(b.bashT,9);
   const weapon=combat.armed?.()?combat.inspect().weapon:null;combat.holster?.();
   player.takedown={b,t:0,start,duration:(end-start)/TAKEDOWN.speed,path,from:{x:from.x,z:from.z},yaw,weapon,
    align:clamp(Math.hypot(at.x-from.x,at.z-from.z)/3,.16,.45)};
   o.onTakedown?.('start',{start,duration:player.takedown.duration+player.takedown.align,x:from.x,z:from.z,feet:feetY(from.x,from.z,b.root.position.y),yaw});chime([98,73],.08,.09);
   return true;
  }
  function updateTakedown(dt){
   const t=player?.takedown;if(!t)return;const b=t.b;
   if(!player.alive||phase!=='live'||!b.alive||!b.takedown){endTakedown();return;}
   t.t+=dt;
   const k=clamp(t.t/t.align,0,1),e=k*k*(3-2*k),progress=clamp((t.t-t.align)/t.duration,0,1);
   const v=b.takedown.path.sample(progress);b.takedown.layer.t=v.time;b.root.position.set(v.x,feetY(v.x,v.z,b.root.position.y),v.z);
   const a=t.path.sample(progress);
   o.onTakedown?.('step',{x:t.from.x+(a.x-t.from.x)*e,z:t.from.z+(a.z-t.from.z)*e,yaw:t.yaw,time:a.time,progress,feet:b.root.position.y});
   if(progress>=1){
    b.takedown=null;player.takedowns=(player.takedowns||0)+1;
    const dir=new T.Vector3(Math.sin(t.yaw),0,Math.cos(t.yaw)),res=damage(b,9999,player,{weapon:'takedown',pinned:true,dir});
    if(res?.killed){announce('SILENT TAKEDOWN · '+b.name);window.EdenMelee?.pop?.('TAKEDOWN','ko');}
    endTakedown();
   }
  }
  function endTakedown(){
   const t=player?.takedown;if(!t)return;player.takedown=null;const b=t.b;
   if(b.takedown){b.takedown=null;b.model.motion?.stop?.('stealthVictim',.18);
    if(b.alive){setBotWeapon(b,b.weapon);b.state='fight';b.target=player;b.aimT=b.reaction;b.fireT=Math.max(1,b.fireT-8);b.bashT=0;}}
   snd(Math.random()<.5?'neck-snap':'bone-crack',null,.5);o.onTakedown?.('end',{});
   if(player.alive&&t.weapon)combat.equip?.(t.weapon);
  }

  // ---------- Ground hold: a tackle you stay on ----------
  // Land a tackle (slide or dive, sprint shoulder, momentum landing) and stop moving within HOLD.window seconds while
  // the one you knocked down lies close: you keep hold of them, mounted on their chest, and they stay pinned. Punches
  // then land without aiming (F, or fire with empty hands, B or right click with a gun) and beat them down in a few
  // blows. With the axe out, the strike is a finisher instead. Walking off, jumping, or HOLD.max seconds (they throw
  // you off) ends the hold. The victim is an active ragdoll while pinned (character-motion.js pin/strike): it covers
  // its face, bucks, and every blow is an impulse on the joint it lands on.
  const HOLD={window:1.3,stop:1.8,reach:2.8,leave:1.2,max:6,punch:22,every:.28,punchLands:.11,finisherLands:.34};
  function tackledBot(b){if(player)player.tackleHold={b,at:clock};}
  function bodyPoint(b,name){return b.model.motion?.ragdollPoint?.(name)||b.root.position.clone().add(new T.Vector3(0,name==='head'?.25:.2,0));}
  function heldWeapon(){return combat.armed?.()?combat.inspect().weapon:null;}
  function startHold(b){
   if(!b.model.motion?.pin?.(true))return false;
   player.tackleHold=null;
   player.hold={b,t:0,start:clock,nextAt:clock+.1,hand:1,punches:0,anchor:null,pending:null,finishing:false};mountStep(player.hold,.6);
   b.state='fight';b.target=player;b.fireT=Math.max(b.fireT,HOLD.max);
   o.onHold?.(true,{point:bodyPoint(b,'head')});
   announce(`HOLDING ${b.name}`);chime([110,82],.1,.05);
   return true;
  }
  // Mount: settle astride the chest (the body may still be sliding from the tackle, so this eases in over the first
  // moments of the hold). The spot the player settles on becomes the anchor that walking away is measured from.
  function mountStep(h,k){
   const chest=bodyPoint(h.b,'spine01'),p=posOf(player),off=new T.Vector3(p.x-chest.x,0,p.z-chest.z);if(off.lengthSq()<1e-4)off.set(0,0,1);off.normalize();
   const move=new T.Vector3(chest.x+off.x*.28-p.x,0,chest.z+off.z*.28-p.z),dist=move.length()*k;
   if(dist>.01)o.mount?.({direction:move.normalize(),distance:dist});
   h.anchor=posOf(player);
  }
  function endHold(reason){
   const h=player?.hold;if(!h)return;player.hold=null;player.tackleHold=null;player.holdEnded={reason,t:+(clock-h.start).toFixed(2),punches:h.punches};
   if(h.b.alive){h.b.model.motion?.pin?.(false);h.b.tackledUntil=clock+1.6;h.b.fireT=Math.max(1.2,Math.min(h.b.fireT,1.2));if(reason==='escaped')announce(`${h.b.name} BROKE FREE`);}
   o.onHold?.(false,{reason});
  }
  // A strike pressed during a hold. input: 'f', 'fire', 'aim' or 'b'; weapon: what is drawn (null for empty hands).
  // Returns false when the hold does not take the input (a gun still shoots), 'swing' for the axe finisher (combat.js
  // plays the swing without its own hit test), 'bash' for a punch thrown with a gun in hand, or true.
  function heldStrike(input,weapon=heldWeapon()){
   if(player?.takedown)return true;
   const h=player?.hold;if(!h||!h.b.alive||phase!=='live'||!player.alive)return false;
   if(weapon&&weapon!=='axe'&&input==='fire')return false;
   if(weapon==='c4')return false;
   if(h.finishing||h.pending)return weapon==='axe'?'swing':true;
   const head=bodyPoint(h.b,'head');
   if(weapon==='axe'){
    h.finishing=true;h.pending={kind:'axe',at:clock+HOLD.finisherLands};
    window.EdenMelee?.sound('swoosh');window.EdenMelee?.slowMo(1.1,.3);
    o.onHoldStrike?.({kind:'axe',point:head});return 'swing';
   }
   if(clock<h.nextAt)return true;
   h.hand=-h.hand;h.nextAt=clock+HOLD.every;h.pending={kind:'punch',at:clock+HOLD.punchLands,hand:h.hand};
   window.EdenMelee?.sound('whoosh',.6);
   o.onHoldStrike?.({kind:'punch',point:head,hand:h.hand});
   return weapon?'bash':true;
  }
  function landHeldStrike(h){
   const b=h.b,s=h.pending;h.pending=null;if(!b.alive)return;
   const p=posOf(player),head=bodyPoint(b,'head'),toward=new T.Vector3(head.x-p.x,0,head.z-p.z);if(toward.lengthSq()<1e-4)toward.set(0,0,1);toward.normalize();
   const side=new T.Vector3(toward.z,0,-toward.x),M=window.EdenMelee,hitStop=ms=>o.hitStop?.(ms);
   if(s.kind==='axe'){
    b.model.motion?.strike?.('head',toward.clone().multiplyScalar(1.2).add(new T.Vector3(0,-6,0)));
    M?.sound('finisher');
    const res=damage(b,999,player,{weapon:'axe',pinned:true,finisher:true,head:true,tier:'heavy',dir:toward.clone()});
    M?.land('finisher',{hitStop,pop:false});M?.pop('AXE FINISHER','ko');
    if(res.killed)announce(`AXE FINISHER · ${b.name}`);
    o.onHoldStrike?.({kind:'axeLand',point:head});
    return;
   }
   // Hooks from alternating sides: the head snaps away from the fist and the body takes some of it.
   h.punches++;
   b.model.motion?.strike?.(h.punches%3===0?'spine01':'head',side.clone().multiplyScalar(-s.hand*2.8).addScaledVector(toward,.5).add(new T.Vector3(0,-1.1,0)));
   const res=damage(b,HOLD.punch,player,{weapon:'fist',pinned:true,dir:toward.clone()});
   M?.land(res.killed?'ko':h.punches%3===0?'heavy':'light',{hitStop,label:'GROUND & POUND'});
   o.onHoldStrike?.({kind:'punchLand',point:head,hand:s.hand,killed:res.killed});
   if(res.killed)announce(`BEATEN DOWN · ${b.name}`);
  }
  function updateHold(){
   if(!player)return;
   if(!player.alive||phase!=='live'){endHold(null);player.tackleHold=null;return;}
   const m=o.movement?.(),p=posOf(player),speed=m?Math.hypot(m.velocity.x,m.velocity.z):player.speed||0,t=player.tackleHold;
   if(!player.hold&&t){
    if(clock-t.at>HOLD.window||!t.b.alive)player.tackleHold=null;
    else if(speed<HOLD.stop&&!m?.airborne&&(t.b.model.motion?.downAmount?.()||0)>=1){const pelvis=bodyPoint(t.b,'root');if(Math.hypot(pelvis.x-p.x,pelvis.z-p.z)<HOLD.reach&&Math.abs(pelvis.y-p.y)<1.3)startHold(t.b);}
   }
   const h=player.hold;if(!h)return;
   h.t=clock-h.start;
   if(h.t<.6&&h.b.alive)mountStep(h,.35);
   if(h.pending&&clock>=h.pending.at)landHeldStrike(h);
   if(!h.b.alive){if(!h.pending){player.hold=null;o.onHold?.(false,{reason:'done'});}return;}
   if(m?.airborne||Math.hypot(p.x-h.anchor.x,p.z-h.anchor.z)>HOLD.leave)endHold('released');
   else if(h.t>HOLD.max&&!h.finishing)endHold('escaped');
  }
  function holdPrompt(){
   const h=player.hold,w=heldWeapon(),hint=(a,f)=>window.edenControls?.hint(a)||f;
   if(w==='axe')return `${h.b.name} PINNED · ${hint('fire','CLICK')} AXE FINISHER`;
   return `${h.b.name} PINNED · ${w?hint('bash','B'):hint('fire','CLICK')} / ${hint('loot','F')} PUNCH`;
  }

  /* ---------------------------------------------------------------- lifecycle */
  async function build(){
   if(built)return;built=true;loadReactions();
   root=new T.Group();root.name='Arena';scene.add(root);
   muzzleLight=new T.PointLight(0xffa452,0,9,2);muzzleLight.name='Bot muzzle flash';muzzleLight.castShadow=false;root.add(muzzleLight);
   if(!window.GardenCharacterSchema){try{const r=await fetch('/character-schema.json?v=4');if(r.ok)window.GardenCharacterSchema=await r.json();}catch{}}
   buildGrid();
   hud=buildHud();
   document.addEventListener('keydown',e=>{if(!active||e.repeat||(window.edenControls?.blockedModifiers(e)??(e.ctrlKey||e.metaKey||e.altKey||e.isComposing))||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(e.target?.tagName)||(window.edenControls?.modalOpen?.()??!!document.querySelector('dialog[open]')))return;const k=window.edenControls?.key(e)??e.key.toLowerCase();if(k==='f'){e.preventDefault();if(!heldStrike('f')&&!interact())combat.raiseFists?.();}if(['fire','aim','b'].includes(k)&&player?.hold&&!combat.armed?.()){e.preventDefault();heldStrike(k,null);}if(k==='h'){e.preventDefault();useHeal();}if(k==='market'){e.preventDefault();marketToggle();}if(k==='tab'){e.preventDefault();const b=hud.el.querySelector('.ar-board');b.hidden=false;hud.update();}});
   document.addEventListener('keydown',e=>{if(e.key==='Escape')marketToggle(false);});
   // Phones: the touch controls lie over the HUD, so a tap on BUY or the bag is caught here, before they take it.
   let buyTap=-1e9;const tapBuy=(e,x,y)=>{if(!active||document.querySelector('dialog[open]'))return;const on=b=>{if(!b||!b.offsetWidth||getComputedStyle(b).visibility==='hidden')return false;const r=b.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;};
    const bag=document.getElementById('bag-launcher'),hit=on(hud?.el.querySelector('.ar-market-btn'))?()=>marketToggle():on(bag)?()=>bag.click():null;
    if(!hit)return;e.preventDefault();e.stopImmediatePropagation();if(performance.now()-buyTap>400){buyTap=performance.now();hit();}};
   window.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')tapBuy(e,e.clientX,e.clientY);},{capture:true});
   window.addEventListener('touchstart',e=>{const t=e.changedTouches[0];if(t)tapBuy(e,t.clientX,t.clientY);},{capture:true,passive:false});
   document.addEventListener('keyup',e=>{if((window.edenControls?.key(e)??e.key.toLowerCase())==='tab'&&hud)hud.el.querySelector('.ar-board').hidden=true;});
   const hideScores=()=>{if(hud)hud.el.querySelector('.ar-board').hidden=true;};window.addEventListener('blur',hideScores);document.addEventListener('visibilitychange',()=>{if(document.hidden)hideScores();});window.edenControls?.onChange(hideScores);
  }
  function clearMatch(){
   for(const c of [player,...bots])c?.aura?.parent?.remove(c.aura);
   for(const b of bots)b.root.parent?.remove(b.root);bots=[];
   for(const c of chests)c.group.parent?.remove(c.group);chests=[];
   for(const l of loot)l.group.parent?.remove(l.group);loot=[];feed=[];
   if(zone){zone.group.parent?.remove(zone.group);zone=null;}
   attendant?.heldMesh?.parent?.remove(attendant.heldMesh);attendant=null;pages=[];pinged=null;templeRing?.parent?.remove(templeRing);templeRing=null;for(const d of doors){d.g.parent?.remove(d.g);for(const l of d.leaves)l.leaf.parent?.remove(l.leaf);}doors=[];beacon?.parent?.remove(beacon);beacon=null;lastNight=0;if(garden.district?.watcher)garden.district.watcher.visible=false;
  }
  // Beyond Eden is always on: walking through the hidden door starts the match (or picks it up where you left it),
  // walking back into the garden pauses it. walkIn: keep the player where they are instead of placing them.
  async function start({walkIn=false}={}){
   entering=true;
   try{
    await build();hud.el.classList.add('on');hud.hideEnd();hud.el.classList.add('loading');if(!DEAD)hud.announce('ENTERING NU APPLE…');
    await combat.ready();hud.el.classList.remove('loading');
    clearMatch();pads=[];active=true;suspended=false;phase='live';countdown=0;clock=0;ended=null;matchStart=0;
    o.setNight(NIGHT_MAX);combat.setHudMode('arena');document.body.classList.add('battle-on');
    // Centre cache: one chest before the altar, six around it; they restock a minute after being opened.
    if(!ALONE)makeChest(CENTER.x,CENTER.z+5.6,0);if(!ALONE)for(let i=0;i<6;i++){const a=i/6*TAU+.3;makeChest(CENTER.x+Math.cos(a)*6.4,CENTER.z+Math.sin(a)*6.4,-a+Math.PI/2);}
    // Weapon pads along each building's approach: whatever is taken comes back PAD_RESTOCK seconds later.
    if(!ALONE)for(const lm of layout.landmarks){const list=(LANDMARK_LOOT[lm.id]||['armor','bandage']).filter(s=>!DEAD||typeof s==='string'&&s!=='ammo'&&s!=='c4').slice(0,DEAD?1:99);list.forEach((spec,i)=>{const x=lm.x-lm.w/2+1.5+(i/(list.length-1||1))*(lm.w-3),z=lm.z+lm.d/2+2.2+(i%2)*.9;const p=new T.Vector3(x,0,z);if(!noLoot(p))pads.push({spec,x,z,l:dropItem(rollItem(spec),x,z),respawnAt:0});});}
    for(let i=0;i<(ALONE?0:DEAD?5:10);i++){const x=rand(B[0]+6,B[1]-6),z=rand(B[2]+6,B[3]-6),p=new T.Vector3(x,0,z);if(noLoot(p)||Math.hypot(x-CENTER.x,z-CENTER.z)<A.r)continue;dropItem(rollItem(pick(DEAD?['bandage','bandage','armor']:['ammo','armor','bandage','c4',{weapon:pick(['pistol','pump','smg','rifle','sniper'])}])),x,z);}
    // Every gun variant and both grenades have a spot of their own somewhere on the map, spread at least 9 m apart and
    // out of the centre ring; like the building pads, the same thing comes back PAD_RESTOCK seconds after it is taken.
    // So does every class's own gun, the rocket launcher included (two launchers, back after ROCKET_RESTOCK), and eight
    // spots give any weapon at all, rolled again each time they restock.
    {const specs=DEAD&&!ALONE?[{weapon:'pistol'},{weapon:'pump'}]:[];if(!DEAD){for(const [weapon,list] of Object.entries(combat.variants||{}))for(const v of list)specs.push(weapon==='c4'?{explosive:v.id}:{weapon,variant:v.id});
     for(const weapon of Object.keys(AMMO_FOR))specs.push({weapon,variant:null});specs.push({weapon:'rocket',variant:null});for(let i=0;i<8;i++)specs.push({anyWeapon:true});}
     const taken=pads.map(q=>[q.x,q.z]);
     for(const spec of specs.sort(()=>Math.random()-.5)){
      for(let tries=0;tries<200;tries++){const x=rand(B[0]+6,B[1]-6),z=rand(B[2]+6,B[3]-6),p=new T.Vector3(x,0,z);
       if(noLoot(p)||Math.hypot(x-CENTER.x,z-CENTER.z)<A.r+2||taken.some(([tx,tz])=>Math.hypot(tx-x,tz-z)<(tries<150?9:5)))continue;
       taken.push([x,z]);pads.push({spec,x,z,l:dropItem(rollItem(spec),x,z),respawnAt:0});break;}}}
    buildDoors();buildForge();templeRing=hillRing(temple());templeRing.scale.setScalar(.55);beacon=makeBeacon();pinged=null;pingAt=clock+PING_EVERY;round=1;
    player={alive:true,hp:100,shield:SHIELD_PLAYER,shieldMax:SHIELD_PLAYER,armor:0,armorMax:0,garment:null,worn:new Set(),heals:{bandage:0,medkit:0},kills:0,deaths:0,score:0,lastHurt:-9,protectUntil:ARRIVE_PROTECT};diamondOn();
    if(!walkIn){const spot=DOOR_SPAWN();o.placePlayer(spot.x,spot.z,spot.x,spot.z-6);combat.syncLook();}
    // One bot per task: building all seven characters at once was a half-second freeze on entering Beyond Eden.
    {const lm=pick(nearLandmarks());hordeHome=new T.Vector3(lm.x,0,lm.z+lm.d/2+8);let i=0,leader=null;
     for(const [kind,n] of lineup())for(let k=0;k<n;k++){if(!active)break;
      const proto={kind,leader},spot=spawnFor(proto),b=makeBot(i++,new T.Vector3(spot.x,groundY(spot.x,spot.z),spot.z),rand(0,TAU),kind);
      if(kind==='order'){if(!leader)leader=b;b.leader=leader;b.slot=new T.Vector3(k%2?1.4:-1.4,0,-1.6*Math.ceil(k/2));}
      kitBot(b);b.state='roam';b.score=0;b.deaths=0;if(DEAD){arm(b,false);if(kind==='agent'||kind==='rival'){b.sleeper=true;sleepBot(b);}}await new Promise(r=>setTimeout(r,16));}}
    window.btrSfx?.warm?.(['zombie-moan','zombie-attack','zombie-death','zombie-scream','order-chant','order-attack','order-death','agent-radio','agent-pain','pain-m','pain-f','death-m','death-f','scream-m','scream-f','punch-hit','punch-face','whoosh-punch','whoosh-axe','block-hit','tackle','body-fall','axe-hit','kick-hit','bone-crack','explosion','bullet-flyby','ricochet','bullet-hit-flesh','blood-splat','shell-drop','reload-mag','pump-rack','weapon-draw','weapon-switch','loot-pickup','page-pickup','cash','stinger-kill','grunt-attack-m','grunt-attack-f',...Object.values(VICE).map(v=>v[0])]);
    scatterPages();if(DEAD)dealToMasons();kitPlayer();hud.showCash();if(window.edenStory?.has('pages'))o.onPagesComplete?.(false);hud.update();hud.feed();hud.announce(DEAD?'':'NU APPLE · FIND THE 8 LOST PAGES');
    // The screen shows the weapons and nothing else, so what to do is said once, in the page card, soon after arriving.
    if(!DEAD&&!window.edenStory?.has('pages')){let tries=0;const tell=()=>{if(!active)return;if(document.querySelector('#world-loading:not([hidden])')&&tries++<60){setTimeout(tell,1000);return;}
     setTimeout(()=>{if(active&&player?.alive)hud.note('YOUR GOAL','Find eight lost pages','THEY GLOW ON THE GROUND AND THE ROOFS · TAKE THEM TO THE MOON TEMPLE');},1500);};tell();}
   }finally{entering=false;}
  }
  function suspend(){
   if(!active)return;marketToggle(false);endHold(null);reactions?.clear();try{playerReactions?.clear?.();}catch{}muzzleT=0;if(muzzleLight)muzzleLight.intensity=0;if(player){player.runPoint=null;player.ramUntil=0;player.impactPoint=null;player.impactAir=false;player.impactCharge=false;}active=false;suspended=true;savedArsenal=combat.arsenal.inspect();
   document.body.classList.remove('battle-on');hud?.el.classList.remove('on');o.setNight(null);combat.holster();if(garden.district?.watcher)garden.district.watcher.visible=false;combat.arsenal.set(null);combat.setHudMode('');
  }
  function resume(){
   active=true;suspended=false;hud.el.classList.add('on');document.body.classList.add('battle-on');combat.setHudMode('arena');o.setNight(NIGHT_MAX);
   combat.arsenal.set(savedArsenal&&savedArsenal.owned?.length?savedArsenal:{owned:['axe','pistol'],reserve:{pistol:24},loaded:{pistol:12}});
   if(player&&!player.alive)player.respawnAt=Math.min(player.respawnAt??clock,clock+1);
   hud.update();if(!DEAD)announce('BACK IN NU APPLE');
  }
  async function enter(){if(active||entering)return;if(suspended&&player){resume();return;}await start({walkIn:true});}
  function finish(won){if(phase==='ended')return;snd(won?'victory':'defeat',null,.5,{delay:.5});snd(won?'crowd-cheer':'crowd-boo',null,.3,{delay:.8});phase='ended';ended={won,at:clock};setTimeout(()=>hud.end(won),won?600:1400);}
  // LEAVE: back to the garden; the match waits there for you.
  function exit(){suspend();o.onExit?.();}

  function update(time,dt){
   if(!active)return;
   clock+=dt;
   if(phase==='countdown'){const was=Math.ceil(countdown);countdown-=dt;if(Math.ceil(countdown)!==was&&countdown>0)snd('countdown-beep',null,.35);hud.count(Math.ceil(countdown));if(countdown<=0){phase='live';matchStart=clock;hud.count(0);snd('countdown-go',null,.35);snd('air-horn',null,.3,{delay:.15});hud.announce('GO · THE CACHE IS OPEN');}}
   if(DEAD&&wasChaos&&(!chaos()||player&&!player.alive))calmDown(!!player&&!player.alive);// it passes, or they have had you
   updateZone(dt);updateNight(dt);updatePages(dt);updateHall(dt);updateDoors(dt);updateRuins();updateNades(dt);updateForge(dt);bloodHit=Math.max(0,bloodHit-dt*.9);
   if(Math.floor(clock)!==Math.floor(clock-dt))restock();
   // Once a second: something near you makes its noise (a zombie moans, the hooded chant, an agent's earpiece
   // crackles, the Watcher breathes), and night falls with a swell.
   if(player&&Math.floor(clock)!==Math.floor(clock-dt)){const q=posOf(player),near=bots.filter(b=>b.alive&&!b.hall&&['zombie','order','agent'].includes(b.kind)&&b.root.position.distanceToSquared(q)<1444);
    if(near.length&&(!DEAD||chaos())&&Math.random()<.28){const b=pick(near);snd(b.kind==='zombie'?(Math.random()<.2?'zombie-scream':'zombie-moan'):b.kind==='order'?pick(['order-chant','order-chant','cult-drum','cult-bell']):'agent-radio',b.root.position,b.kind==='agent'?.6:.85,{optional:true});}
    if(attendant&&attendant.pos.distanceTo(q)<30&&Math.random()<.12)snd(Math.random()<.4?'demon-growl':'watcher-near',attendant.pos,.9);
    const dark=nightLevel()>.5;if(sndDark===false&&dark)snd('stinger-night',null,.45);sndDark=dark;}
   // The announcers (announcer.js) get a look at the match once a second: where you are, how you are, who is near.
   if(window.btrAnnouncer&&player&&Math.floor(clock)!==Math.floor(clock-dt)){const q=posOf(player),f=camera.getWorldDirection(new T.Vector3());window.btrAnnouncer.arenaTick({x:q.x,z:q.z,fx:f.x,fz:f.z,hp:player.hp,alive:!!player.alive&&!player.soul,live:phase==='live',night:nightLevel(),carried:pagesOf(player),delivered:pages.filter(pg=>pg.state==='delivered').length,watcher:attendant?attendant.pos.distanceTo(q):null,threats:bots.filter(b=>b.alive&&!b.hall).map(b=>[b.kind||'rival',b.root.position.x,b.root.position.z])});}
   if(player&&!player.alive&&player.respawnAt!=null){const left=player.respawnAt-clock;if(left<=0)respawnPlayer();else hud.count(Math.ceil(left));}
   updateRunTackle(dt);
   updateHold();updateTakedown(dt);
   for(const b of bots){if(b.body){if(b.body.loose)b.body.due=true;b.body.loose=true;b.body.mode=0;}updateBot(b,dt);const p=b.root.position;if(dt>0)(b.vel??=new T.Vector3()).set((p.x-(b.px??p.x))/dt,0,(p.z-(b.pz??p.z))/dt);b.px=p.x;b.pz=p.z;}
   if(reactions)try{reactions.update(dt);}catch(error){console.warn('Physical hit reactions stopped; keeping procedural ones.',error);try{reactions.clear();}catch{}reactions=null;}
   updateGlints(dt);updateMuzzle(dt);
   if(player)updatePlayer(dt);
   // Loot physics + idle motion
   for(const l of loot){
    if(l.vel){l.vel.y-=9.8*dt;l.group.position.addScaledVector(l.vel,dt);const gy=groundY(l.group.position.x,l.group.position.z);if(l.group.position.y<=gy){l.group.position.y=gy;l.vel=null;l.pos.copy(l.group.position);l.y=gy;}}
    else{l.group.position.y=l.y+.08+Math.sin(clock*2+l.phase)*.04;l.group.children[0].rotation.y=l.item.type==='page'?Math.atan2(camera.position.x-l.group.position.x,camera.position.z-l.group.position.z)+Math.sin(clock*.9+l.phase)*.4:clock*.8+l.phase;// a page turns its print to you
     // Run, slide or dive through loot and you send it skittering.
     if(player?.alive&&(player.speed||0)>5.2&&l.item.type!=='page'){const q=posOf(player),dx=l.pos.x-q.x,dz=l.pos.z-q.z,d=Math.hypot(dx,dz);if(d<.75&&d>1e-3){const k=(player.speed||0)*.45;l.vel=new T.Vector3(dx/d*k+rand(-.4,.4),1.6+rand(0,.8),dz/d*k+rand(-.4,.4));l.y+=.05;}}}
    // Distance detail: up close the item, its ring and its beam; from 26 m only the item and beam; past 40 m just the
    // beam (the marker you see across the map); past 110 m nothing. 80 items were ~650 draw calls a frame.
    const U=l.group.userData,gp=l.group.position,dd=(gp.x-camera.position.x)**2+(gp.z-camera.position.z)**2,L=LOOT_LOD,lod=dd<L[0]?0:dd<L[1]?1:dd<L[2]?2:3;
    if(U.loads&&dd<L[1]*1.4){for(const load of U.loads)load();U.loads=null;}
    if(U.lod!==lod){U.lod=lod;l.group.visible=lod<3;for(const ch of l.group.children){ch.visible=ch===U.beam?lod<3:ch===U.ring?lod===0:lod<2;}}
    if(U.beam&&lod<3)U.beam.lookAt(camera.position.x,gp.y+U.beam.position.y,camera.position.z);
   }
   for(const c of chests){const far=c.pos.distanceToSquared(camera.position)>2025;if(far!==c.far){c.far=far;for(const n of c.detail)n.visible=!far;c.glow.visible=!far&&!c.open;}if(c.jolt>0){c.jolt=Math.max(0,c.jolt-dt*1.5);c.group.position.y=c.pos.y+Math.abs(Math.sin(c.jolt*18))*c.jolt*.5;c.group.rotation.z=Math.sin(c.jolt*23)*c.jolt*.25;if(!c.jolt){c.group.position.y=c.pos.y;c.group.rotation.z=0;}}if(c.open){const k=clamp((clock-c.openT)/.45,0,1);c.lidPivot.rotation.x=-k*1.9*(1-.08*Math.sin(k*9)*(1-k));}}
   if(Math.floor(clock*4)!==Math.floor((clock-dt)*4))hud.update();
   hud.blood(bloodHit,lowHealth());
   for(const c of [player,...bots])if(c)updateAura(c);
   hud.el.classList.toggle('powered',!!player?.alive&&(player.power||0)>=POWER_GLOW);
  }
  // 0 above 60 health, rising to 1 near death.
  function lowHealth(){return player?.alive&&!player.soul?clamp((60-player.hp)/50,0,1):0;}

  return {
   start,exit,update,enter,suspend,refreshShadows(){for(const b of bots)b.shadowNear=null;},
   // Build the arena ahead of time (prewarm.js, while the player is still in Eden); start() reuses it.
   prewarm:()=>build(),
   // Aim assist (combat.js): living enemies' head and chest points.
   aimTargets:()=>{aimList.length=0;if(!active)return aimList;for(const b of bots){if(!b.alive)continue;const p=b.root.position,s=b.root.scale?.y||1;const t=b.aimTarget||(b.aimTarget={c:b,head:new T.Vector3(),chest:new T.Vector3()});t.head.set(p.x,p.y+1.62*s,p.z);t.chest.set(p.x,p.y+1.22*s,p.z);aimList.push(t);}return aimList;},
   lowHealth:()=>active?Math.max(lowHealth(),bloodHit*.5):0,soul:()=>active&&!!player&&!player.alive&&!!player.soul,
   // Called by the page right after it has posed the player's body this frame (player-body.js afterPose).
   afterPlayerPose(dt){if(playerReactions&&active)try{playerReactions.update(dt);}catch(error){console.warn('Player hit reactions stopped.',error);try{playerReactions.clear();}catch{}playerReactions=null;}},playerReacting:()=>!!playerReactions?.reacting?.(o.playerModel?.()),
   announce:t=>announce(t),
   active:()=>active,busy:()=>active||entering,suspended:()=>suspended,dead:()=>active&&!!player&&!player.alive,
   canMove:()=>!active||phase==='live'||phase==='ended',
   canAct:()=>!active||(phase==='live'&&!!player?.alive&&!player.takedown),
   shotHook(origin,dir,maxDist,meta={}){if(!active)return null;const h=hitTest(origin,dir,maxDist,player);
    // Shots that pass by loot knock it about.
    if(meta.weapon&&meta.weapon!=='melee'&&meta.weapon!=='axe'){const lim=h?h.distance:maxDist;for(const l of loot){if(l.vel||l.item.type==='page')continue;const c=l.group.position.clone().add(new T.Vector3(0,.15,0)),t=c.clone().sub(origin).dot(dir);if(t<0||t>lim)continue;if(origin.clone().addScaledVector(dir,t).distanceTo(c)<.3){l.vel=dir.clone().setY(0).multiplyScalar(2.6).add(new T.Vector3(0,2.4,0));l.y+=.05;}}}
    if(attendant){const a=attendant.pos,t=rayCapsule(origin,dir,new T.Vector3(a.x,a.y+.5,a.z),new T.Vector3(a.x,a.y+3,a.z),.45);if(t!=null&&t<maxDist&&(!h||t<h.distance))return {c:null,distance:t,head:false,point:origin.clone().addScaledVector(dir,t),apply:dmg=>{hurtAttendant(dmg);return {killed:false};}};}
    if(!h)return null;const relativeY=(h.point.y-h.c.root.position.y)/(h.c.root.scale.y||1),dx=h.point.x-h.c.root.position.x,dz=h.point.z-h.c.root.position.z,side=dx*Math.cos(h.c.root.rotation.y)-dz*Math.sin(h.c.root.rotation.y);const zone=h.head?'head':relativeY<.8?'leg':Math.abs(side)>.24?'arm':'chest';
    return {...h,zone,apply:(dmg,meta)=>damage(h.c,dmg,player,{...meta,zone,dir:dir.clone()})};},
   // Something outside the match hurts you (the office crowd): ordinary damage, shields first.
   hurtPlayer(amount,from=null){if(!active||!player?.alive)return;const dir=from?posOf(player).clone().sub(from).setY(0).normalize():null;damage(player,amount,null,{weapon:'melee',...(dir?{dir}:{})});},
   fallDamage(d){if(active&&player?.alive&&d>0)damage(player,d,null,{kind:'fall'});},
   tackle,heldStrike,takedown:()=>player?.takedown?{name:player.takedown.b.name,t:+player.takedown.t.toFixed(2)}:null,takedowns:()=>player?.takedowns||0,takedownTarget:()=>takedownTarget()?.name||null,hold:()=>player?.hold?{name:player.hold.b.name,t:+player.hold.t.toFixed(2),punches:player.hold.punches,finishing:player.hold.finishing,pinned:!!player.hold.b.model.motion?.pinned?.()}:null,releaseHold:()=>endHold('released'),reactions:()=>reactions?.inspect()||null,holdEnded:()=>player?.holdEnded||null,doors:()=>doors.map(d=>({x:d.x,z:d.z,open:+Math.max(...d.leaves.map(l=>Math.abs(l.a))).toFixed(2),broken:d.leaves.every(l=>l.gone)})),smashDoor:i=>smashDoor(doors[i],new T.Vector3(0,0,1)),
   onExplosion(p,radius,dmg,opts={}){if(!active)return;dmg=opts.dmg??dmg;radius=opts.radius??radius;
    // The blast throws loot and jolts chests.
    for(const l of loot){if(l.item.type==='page')continue;const d=l.group.position.distanceTo(p);if(d<radius*1.3){const out=l.group.position.clone().sub(p).setY(0);if(out.lengthSq()<1e-4)out.set(rand(-1,1),0,rand(-1,1));out.normalize().multiplyScalar(6*(1-d/(radius*1.3))+1);l.vel=out.add(new T.Vector3(0,4+rand(0,2),0));l.y+=.05;}}
    for(const c of chests){const d=c.pos.distanceTo(p);if(d<radius){c.jolt=.5*(1-d/radius)+.15;}}
    // Rockets and C4 take buildings apart: ten rockets bring one down. A grenade knocks a chunk out (about 2 m) and
    // fourteen bring one down.
    if(opts.weapon==='grenade')ruinBlast(p,radius*.75,dmg*1.5,10/14,!!opts.player);else if(opts.weapon==='round')ruinBlast(p,radius*.8,240,0,!!opts.player);else ruinBlast(p,radius*.85,dmg*1.8,null,!!opts.player);
    for(const dr of doors){const dd=Math.hypot(dr.x-p.x,dr.z-p.z);if(dd<radius+1)smashDoor(dr,new T.Vector3(dr.x-p.x,0,dr.z-p.z),9*(1-dd/(radius+1))+3);}if(attendant&&attendant.pos.distanceTo(p)<radius)hurtAttendant(dmg);for(const c of combatants()){const direct=opts.weapon==='round'&&c===opts.target,d=direct?0:posOf(c).distanceTo(p);if(direct||d<radius&&los(p.clone().add(new T.Vector3(0,.4,0)),eyeOf(c))){const dir=posOf(c).clone().sub(p).setY(0);if(dir.lengthSq()<1e-4)dir.set(rand(-1,1),0,rand(-1,1));dir.normalize();
     // Explosive rounds (The Refiner's Fire): the burst hurts anyone in reach, the shooter too, but never kills; a
     // direct hit throws its target through the air.
     if(opts.weapon==='round'){if(direct&&opts.dir){dir.copy(opts.dir).setY(0);if(dir.lengthSq()<1e-4)dir.set(1,0,0);dir.normalize();}
      damage(c,dmg*(direct?1.4:Math.pow(1-d/radius,1.2)),player,{weapon:'c4',blast:true,dir:dir.clone(),nonlethal:true});launch(c,dir,direct?1:1-d/radius,direct?1.6:opts.throw??1);continue;}
     damage(c,dmg*Math.pow(1-d/radius,1.2),player,{weapon:opts.weapon==='rocket'?'rocket':'c4',blast:true,dir:dir.clone()});launch(c,dir,1-d/radius,opts.throw??1);}}},
   inspect:()=>({active,phase,clock:+clock.toFixed(1),alive:combatants().length,night:+nightLevel().toFixed(2),attendant:attendant&&{x:+attendant.pos.x.toFixed(1),z:+attendant.pos.z.toFixed(1),stunned:clock<attendant.stunUntil},pages:player?pagesOf(player):0,power:player?.power||0,pageState:pages.map(pg=>pg.state),delivered:pages.filter(pg=>pg.state==='delivered').length,pinged:pinged?nameOf(pinged):null,watcher:attendant&&{mode:attendant.mode,page:attendant.page?attendant.page.i:null,x:+attendant.pos.x.toFixed(1),z:+attendant.pos.z.toFixed(1)},templeOpen:templeOpen(),soul:!!player?.soul,pads:pads.length,player:player&&{alive:player.alive,stomps:player.stomps||0,rams:player.rams||0,score:player.score||0,deaths:player.deaths||0,hp:Math.round(player.hp),shield:Math.round(player.shield),armor:Math.round(player.armor),garment:player.garment?.name||null,heals:player.heals,kills:player.kills},
    cash:window.EdenWallet?.get(),bots:bots.map(b=>({kind:b.kind,dressed:!!b.dressed,name:b.name,score:b.score||0,kills:b.kills||0,alive:b.alive,hp:Math.round(b.hp),shield:Math.round(b.shield),down:+(b.model.motion?.downAmount?.()||0).toFixed(2),state:b.state,weapon:b.weapon,armor:b.armor,x:+b.root.position.x.toFixed(1),z:+b.root.position.z.toFixed(1)})),
    zone:zone&&{phase:zone.phase,state:zone.state,r:+zone.r.toFixed(1),x:+zone.center.x.toFixed(1),z:+zone.center.z.toFixed(1)},chests:chests.filter(c=>c.open).length+'/'+chests.length,loot:loot.length,arsenal:combat.arsenal.inspect()}),
   // The dead city (o.deadCity): see the top of createArena.
   dead_city:DEAD?{
    // For checks: how many lying pages could never be reached, over `n` fresh scatterings.
    lostPages(n=20){let bad=0;for(let k=0;k<n;k++){pages=[];scatterPages();dealToMasons();bad+=pages.filter(p=>p.loot&&!findable(p.loot.pos)).length;}return bad;},
    // The way on foot from here to there (points about every metre), for what the wind carries.
    route:(x,z,tx,tz)=>active?findPath(new T.Vector3(x,0,z),new T.Vector3(tx,0,tz),1):[],note:(...a)=>hud?.note(...a),provoke,taken,chaos:()=>chaos()?chaosUntil-clock:0,held:()=>player?pagesOf(player):0,need:DEAD_PAGES,ramming:()=>!!player?.ramming,rammed:()=>ram,hall:()=>hall.state,
    doors:()=>doors.filter(lockedDoor).map(d=>[d.x,d.z,3.3,1.1,3]),lodge:()=>bots.filter(b=>b.alive&&!b.asleep).map(b=>({kind:b.kind,x:b.root.position.x,z:b.root.position.z,pages:pagesOf(b),hall:!!b.hall})),pageSpots:()=>pages.filter(p2=>p2.loot).map(p2=>p2.loot.pos.toArray()),give(n=1){let k=0;for(const pg of pages.slice().sort((a,b)=>(a.state==='carried')-(b.state==='carried')))if(k<n&&pg.carrier!==player){if(pg.loot)removeLoot(pg.loot);Object.assign(pg,{loot:null,state:'carried',carrier:player,since:clock});k++;}return pagesOf(player);}}:null,
   gather:why=>gather(why||'debug'),betray:why=>betray(why||'debug'),hallKey(){hall.keyTaken=true;},hallGreed(){betray('greed');},
   hall:()=>({state:hall.state,count:hall.bots.length,alive:hall.bots.filter(b=>b.alive).length,watching:hall.bots.filter(b=>b.alive&&b.watch).length,keyTaken:hall.keyTaken}),
   _debug:{bot:(i=0)=>bots.filter(b=>b.alive&&!b.hall)[i],hunt:(i=0)=>{const b=bots.filter(b=>b.alive&&!b.hall)[i];if(!b)return null;b.state='fight';b.target=player;b.think=9;return {x:b.root.position.x,z:b.root.position.z,kind:b.kind};},botAt:(i,x,z)=>{const b=bots.filter(b=>b.alive&&!b.hall)[i];if(!b)return null;b.root.position.set(x,feetY(x,z,0),z);b.climb=null;b.path=[];return true;},climbs:()=>({started:climbStarts,routes,now:bots.filter(b=>b.alive&&b.climb).map(b=>({phase:b.climb.phase,x:+b.root.position.x.toFixed(2),y:+b.root.position.y.toFixed(2),z:+b.root.position.z.toFixed(2),top:b.climb.top}))}),pathCheck:(count=200)=>{const free=[],G=grid;for(let x=0;x<G.width;x++)for(let y=0;y<G.height;y++)free.push([x,y]);const len=p=>{let s=0;for(let i=1;i<p.length;i++)s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return s;};let same=0,bad=[],mine=0,lib=0,worst=0,none=0;for(let i=0;i<count;i++){const a=pick(free),b=pick(free);let t=performance.now();const p=searchPath(...a,...b);t=performance.now()-t;mine+=t;worst=Math.max(worst,t);t=performance.now();const q=finder.findPath(...a,...b,G.clone());lib+=performance.now()-t;if(!q.length)none++;if(!!p.length===!!q.length&&Math.abs(len(p)-len(q))<.01)same++;else bad.push([a,b,len(p),len(q)]);}return {count,same,none,mine:mine/count,worst,lib:lib/count,bad:bad.slice(0,3)};},path:(a,b)=>findPath(new T.Vector3(a[0],0,a[1]),new T.Vector3(b[0],0,b[1])).map(v=>[+v.x.toFixed(1),+v.z.toFixed(1)]),forge:()=>forge&&{x:forge.pos.x,z:forge.pos.z},refineGun:()=>refineGun(),forgeOffer:()=>forgeOffer(),reboot:()=>reboot(),rebootIn:()=>toReboot(),get bots(){return bots;},get muzzleLight(){return muzzleLight;},shoot(b,target=player,hold=0){if(!(b?.alive&&target))return;botShoot(b,target,W(b.weapon==='axe'?'pistol':b.weapon),posOf(b).distanceTo(posOf(target)));muzzleHold=hold;},/* hold: keep the flash lit that long, for stills */get reactions(){return reactions;},get player(){return player;},get loot(){return loot;},get chests(){return chests;},interact,damage,god(v=true){godMode=v;},place:(x,z,lx,lz,dp=0)=>{o.placePlayer(x,z,lx,lz);combat.syncLook(dp);},skip(t){countdown=0;clock+=t||0;},setZone(r){if(zone){zone.r=r;}},get pages(){return pages;},get watcher(){return attendant;},dropPages,deliver,placePage,setPower,night(){const total=CYCLE.day+CYCLE.dusk+CYCLE.night+CYCLE.dawn;worldOffset+=CYCLE.day+CYCLE.dusk+1-worldClock()%total;},blood(v){bloodHit=v;}}
  };
 }
 root.createBattleArena=createArena;
})(window);
