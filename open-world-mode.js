'use strict';
// The Free World as a mode (open-world.js is the world itself): the loading screen with real progress, the title card,
// and the goal. The goal: every land (seed) hides the fourteen palaces of the night district on plazas in its far towns
// (world-chunks.js sitesIn). Find one of each. A tracker in the card and a pillar of light point to the nearest palace
// not yet found; each find raises your rank and lights a waystone you can travel back to (T).
// Each palace also has a lantern race round its walls; winning it opens the road (Travel) to the next palace, so the
// walk between them is a choice. Two side challenges
// (raze buildings, raise fort pieces) use what is already there. Progress is kept per seed in localStorage.
// Page only: never loaded by the server, so it may use the clock and the DOM.
(function(G){
const $=id=>document.getElementById(id),clamp=(v,a,b)=>v<a?a:v>b?b:v;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const km=m=>m<950?Math.round(m/10)*10+' m':(m/1000).toFixed(m<9950?1:0)+' km';

/* ---------------------------------------------------------------- loading */
// Parts of the load and how much of the bar each is worth. open-world.js reports them as fractions.
const PARTS={scripts:[.15,'Fetching the game'],district:[.1,'Raising the district'],art:[.35,'Bringing the palaces in'],land:[.3,'Laying out the land'],physics:[.1,'Waking the physics']};
function createLoader(){
 const el=$('world-loading'),bar=el?.querySelector('.wl-bar'),fill=bar?.querySelector('i'),pct=el?.querySelector('.wl-pct'),sub=el?.querySelector('.wl-sub');
 const have={scripts:1,district:0,art:0,land:0,physics:0};let shown=0,done=!el;
 function draw(){if(done)return;let k=0,slow=null;for(const [p,[w]] of Object.entries(PARTS)){k+=w*have[p];if(have[p]<1&&!slow)slow=p;}
  const n=Math.floor(Math.max(shown,k)*100);shown=n/100;fill.style.width=n+'%';bar.setAttribute('aria-valuenow',n);pct.textContent=n+'%';if(slow)sub.textContent=PARTS[slow][1];}
 G.__fwLoadStop?.();draw();
 return {
  set(part,v){if(done||!(part in have))return;have[part]=Math.max(have[part],clamp(+v||0,0,1));draw();},
  progress:()=>shown,get done(){return done;},
  finish(){if(done)return Promise.resolve();for(const p in have)have[p]=1;draw();done=true;
   return new Promise(r=>setTimeout(()=>{el.classList.add('out');el.classList.remove('in');setTimeout(()=>{el.hidden=true;r();},650);},250));},
  fail(message){if(!el)return;done=true;el.classList.add('fw-failed');el.querySelector('.wl-kicker').textContent='SOMETHING BROKE';el.querySelector('.wl-title').textContent=(G.OpenWorldHunt?.NAME||'The Free World')+' could not open';sub.textContent=message;}};
}

/* ------------------------------------------------------------------- mode */
G.createFreeWorldMode=function(){
 const loader=createLoader();
 let api=null,phase='loading';

 // Everything below needs the world: open-world.js calls start() once it stands.
 function start(o){
  api=o;const {T,seed,layout,gen,phone,world}=o,kinds=layout.landmarks,TOTAL=kinds.length,SAVE='free-world:goal:'+seed;
  const RANKS=[[0,'Wanderer'],[1,'Scout'],[3,'Surveyor'],[6,'Pathfinder'],[10,'Cartographer'],[TOTAL,'Keeper of the Fair']];
  const SIDE={razed:[5,'Wrecker','Bring down 5 buildings'],raised:[30,'Builder','Raise 30 fort pieces']};
  let book={found:{},races:{},road:false,razed:0,raised:0,earned:{}},first=null;// first: the opening's step, 'tower' then 'palace'
  try{const s=JSON.parse(localStorage.getItem(SAVE)||'null');if(s&&typeof s==='object')book={...book,...s,found:{...(s.found||{})},races:{...(s.races||{})},earned:{...(s.earned||{})}};}catch{}
  const save=()=>{try{localStorage.setItem(SAVE,JSON.stringify(book));}catch{}};
  const count=()=>Object.keys(book.found).length,won=()=>Object.keys(book.races).length,rank=(n=count())=>RANKS.filter(r=>n>=r[0]).pop()[1];
  const nameOf=kind=>kinds[kind]?.name||'A palace';

  /* ---- the card */
  const card=$('fw-goal'),pips=card.querySelector('.fw-g-pips'),arrow=card.querySelector('.fw-arrow');
  pips.innerHTML=kinds.map((k,i)=>`<i data-k="${i}" title=""></i>`).join('');
  card.querySelector('.fw-g-land').textContent='LAND '+seed;
  const travelBtn=card.querySelector('.fw-g-travel');travelBtn.querySelector('kbd').hidden=phone;
  travelBtn.addEventListener('click',e=>{e.preventDefault();toggleTravel(true);});
  function drawCard(){
   const n=count();card.querySelector('.fw-g-count').innerHTML=n+'<small>/'+TOTAL+'</small>';card.querySelector('.fw-g-rank').textContent=rank(n);
   for(const p of pips.children){const k=+p.dataset.k,f=book.found[k];p.classList.toggle('on',!!f);p.title=f?nameOf(k):'Not found yet';}
   card.querySelector('.fw-g-side').innerHTML=Object.entries(SIDE).map(([k,[need,title,what]])=>`<span class="${book[k]>=need?'done':''}" title="${esc(what)}">${k==='razed'?'Razed':'Raised'} <b>${Math.min(book[k],need)}/${need}</b></span>`)+(n?`<span class="${won()>=TOTAL?'done':''}" title="Win the lantern race at each palace">Races <b>${won()}/${n}</b></span>`:'').toString();
   travelBtn.hidden=false;
  }

  /* ---- palaces near and far */
  let near=[],nearAt={x:1e9,z:1e9},target=null,told=new Set();
  const REACH=3200;
  function survey(x,z){nearAt={x,z};near=gen.sitesIn(x-REACH,z-REACH,x+REACH,z+REACH);if(!near.some(s=>!book.found[s.kind]))near=near.concat(gen.sitesIn(x-REACH*2,z-REACH*2,x+REACH*2,z+REACH*2).filter(s=>Math.abs(s.x-x)>=REACH||Math.abs(s.z-z)>=REACH));}
  const edge=(s,x,z)=>Math.hypot(Math.max(s.x-s.w/2-1.5-x,0,x-s.x-s.w/2-1.5),Math.max(s.z-s.d/2-1.5-z,0,z-s.z-s.d/2-1.5));
  function pick(x,z){let best=null,bd=Infinity;for(const s of near){if(book.found[s.kind])continue;const d=Math.hypot(s.x-x,s.z-z);if(d<bd){bd=d;best=s;}}target=best;}
  function discover(s){
   if(book.found[s.kind]){if(!told.has(s.id)){told.add(s.id);o.status?.(nameOf(s.kind)+' again: already in your book');}return;}
   const before=rank();book.found[s.kind]={id:s.id,x:Math.round(s.x*10)/10,z:Math.round(s.z*10)/10,at:Date.now()};book.road=false;save();told.add(s.id);
   const n=count(),now=rank();
   banner(n===TOTAL?'EVERY PALACE · '+n+' OF '+TOTAL:'PALACE FOUND · '+n+' OF '+TOTAL,nameOf(s.kind),
    n===TOTAL?'The whole fair is yours again. You are Keeper of the Fair. Try another land from the title card.':(now!==before?'You are now a '+now+'. ':'')+'Now race its lanterns: win, and the road to the next palace opens.',n===TOTAL?'gold':'');
   o.sound?.('found');pick(api.pos.x,api.pos.z);drawCard();
  }
  function side(k,by=1){
   const [need,title]=SIDE[k];if(book[k]>=need&&book.earned[k]){book[k]+=by;save();return;}
   book[k]+=by;if(book[k]>=need&&!book.earned[k]){book.earned[k]=Date.now();banner('CHALLENGE DONE',title,k==='razed'?'Five buildings down. The land remembers every one.':'Thirty pieces raised. Out here, what you build stays.');}
   save();drawCard();
  }

  /* ---- the pillar of light over the palace being tracked */
  // Drawn no further out than the view reaches (fog off, so it shows through the haze); closer, it stands on the plaza.
  const beamTex=(()=>{const c=document.createElement('canvas');c.width=4;c.height=128;const g=c.getContext('2d'),r=g.createLinearGradient(0,128,0,0);
   r.addColorStop(0,'rgba(255,214,150,.95)');r.addColorStop(.25,'rgba(255,196,120,.45)');r.addColorStop(1,'rgba(255,180,100,0)');g.fillStyle=r;g.fillRect(0,0,4,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;})();
  const beam=new T.Mesh(new T.CylinderGeometry(1,1,1,16,1,true),new T.MeshBasicMaterial({map:beamTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,fog:false}));
  beam.name='Palace beacon';beam.renderOrder=5;beam.frustumCulled=false;beam.visible=false;world.add(beam);
  function placeBeam(px,pz){
   if(!target){beam.visible=false;return;}
   const dx=target.x-px,dz=target.z-pz,d=Math.hypot(dx,dz),reach=o.far*.72,k=d>reach?reach/d:1,x=px+dx*k,z=pz+dz*k,h=d>reach?180:120+target.h;
   beam.visible=d>18;beam.scale.set(d>reach?2.4*reach/240:2.2,h,d>reach?2.4*reach/240:2.2);beam.position.set(x,(d>reach?o.groundAt(x,z):target.base)+h/2-2,z);beam.updateMatrix();
   beam.material.opacity=clamp((d-18)/60,0,1)*.75;
  }

  /* ---- the lantern race: round a palace you have found, one lantern after the next, before they burn out */
  const race=(()=>{
   const N=8,ball=new T.SphereGeometry(.42,14,10),lit=new T.MeshBasicMaterial({color:0xffc46a,fog:false}),dim=new T.MeshBasicMaterial({color:0x7a4a1c}),lamps=[];
   for(let i=0;i<N;i++){const m=new T.Mesh(ball,dim);m.name='Race lantern';m.visible=false;world.add(m);lamps.push(m);}
   const shaft=new T.Mesh(beam.geometry,beam.material.clone());shaft.name='Race light';shaft.renderOrder=5;shaft.visible=false;world.add(shaft);
   let site=null,course=[],at=0,running=false,begun=0,limit=0,note='',noteAt=0;
   // A lantern every eighth of the way round, in and out from the walls by turns, wherever the ground is open.
   function plan(s){const out=[];for(let i=0;i<N;i++){const a=Math.PI/2+i/N*Math.PI*2,c=Math.cos(a),n=Math.sin(a),k=1/Math.max(Math.abs(c)/(s.w/2+1.5),Math.abs(n)/(s.d/2+1.5));
     for(let r=k+(i%2?11:5);r<k+34;r+=1.5){const x=s.x+c*r,z=s.z+n*r;if(o.clear(x,z,1.6)){out.push({x,z,y:o.groundAt(x,z)+1.5});break;}}}return out;}
   function show(){lamps.forEach((m,i)=>{const p=course[i];m.visible=!!p&&i>=at;if(p){m.position.set(p.x,p.y,p.z);m.material=i===at?lit:dim;m.scale.setScalar(i===at?1.25:.7);m.updateMatrix();}});}
   function stop(){site=null;course=[];running=false;for(const m of lamps)m.visible=false;shaft.visible=false;}
   function open(s){site=s;course=plan(s);at=0;running=false;if(course.length<5){const id=s.id;stop();skip.add(id);return;}let len=0;course.forEach((p,i)=>{if(i)len+=Math.hypot(p.x-course[i-1].x,p.z-course[i-1].z);});limit=Math.round(len/(5.4+.1*won())+3);/* a clean sprint covers about 7.5 m a second; each win tightens it */show();}
   const skip=new Set();
   function win(now){const t=Math.round((now-begun)/100)/10,more=count()<TOTAL;book.races[site.kind]=t;book.road=more;save();
    banner('RACE WON · '+t+' S',more?'The road is open':won()===TOTAL?'Every race won':nameOf(site.kind),more?(phone?'Tap Travel':'Press T')+' and choose the next palace.':won()+' of '+TOTAL+' lantern races won.','gold');
    o.sound?.('found');stop();drawCard();}
   // True while the race owns the card's arrow.
   function update(now,px,pz,yaw){
    if(!site){for(const s of near)if(book.found[s.kind]?.id===s.id&&!book.races[s.kind]&&!skip.has(s.id)&&edge(s,px,pz)<45){open(s);break;}if(!site)return false;}
    if(edge(site,px,pz)>(running?70:60)){stop();return false;}
    const p=course[at],d=Math.hypot(p.x-px,p.z-pz);
    if(d<3){if(!running){running=true;begun=now;note='';}at++;o.sound?.('lantern',at);if(at>=course.length){win(now);return false;}show();}
    const left=running?limit-(now-begun)/1000:0;
    if(running&&left<=0){running=false;at=0;note='Burned out. Try again';noteAt=now;o.sound?.('out');show();}
    const q=course[at],h=26;beam.visible=false;shaft.visible=true;shaft.scale.set(.5,h,.5);shaft.position.set(q.x,q.y+h/2,q.z);shaft.material.opacity=.7;shaft.updateMatrix();lamps[at].scale.setScalar(1.25+.12*Math.sin(now/140));lamps[at].updateMatrix();
    const turn0=-(Math.atan2(q.x-px,q.z-pz)-yaw),turn=turn0+Math.round((spin-turn0)/(2*Math.PI))*2*Math.PI;if(Math.abs(turn-spin)>.005){spin=turn;arrow.style.transform='rotate('+spin.toFixed(3)+'rad)';}arrow.hidden=false;
    if(now-last>100){last=now;const t=card.querySelector('.fw-g-track');t.querySelector('span').textContent=running?`Lantern ${at+1} of ${course.length}`:now-noteAt<3000&&note?note:'Race: bright lantern';t.querySelector('b').textContent=running?left.toFixed(1)+' s':km(Math.hypot(q.x-px,q.z-pz));card.classList.toggle('hurry',running&&left<6);}
    return true;
   }
   return {update,stop,state:()=>({site:site?.id||null,at,running,limit,course,left:running?limit-(performance.now()-begun)/1000:null})};
  })();

  /* ---- each frame, from open-world.js */
  let last=0,spin=0;
  function update(now,px,pz,yaw){
   if(Math.hypot(px-nearAt.x,pz-nearAt.z)>220){survey(px,pz);pick(px,pz);}
   if(O&&!settled)settle();
   if(first==='tower'){beam.visible=false;firstStep(now,px,pz,yaw);if(now-last<200)return;last=now;return;}
   if(race.update(now,px,pz,yaw))return;
   placeBeam(px,pz);
   // The arrow follows the view every frame, turning the short way round (its own angle carries on past ±π).
   if(target){let rel=Math.atan2(target.x-px,target.z-pz)-yaw,turn=-rel;turn+=Math.round((spin-turn)/(2*Math.PI))*2*Math.PI;if(Math.abs(turn-spin)>.005){spin=turn;arrow.style.transform='rotate('+spin.toFixed(3)+'rad)';}}
   if(now-last<200)return;last=now;
   for(const s of near)if(Math.abs(s.x-px)<120&&Math.abs(s.z-pz)<120&&edge(s,px,pz)<16)discover(s);
   const t=card.querySelector('.fw-g-track');
   if(!target){t.querySelector('span').textContent=count()===TOTAL?'Every palace found':'No palace within reach';t.querySelector('b').textContent='';arrow.hidden=true;return;}
   const d=Math.hypot(target.x-px,target.z-pz);
   arrow.hidden=false;t.querySelector('span').textContent=d<170?nameOf(target.kind):'Unknown palace';t.querySelector('b').textContent=km(d);
  }

  /* ---- the opening: something to do before the long walk */
  // First visit to a land: the card points at a watchtower down the lit path. A rocket (F) brings it down, and then
  // Travel carries you to the edge of the nearest palace instead of a kilometre of dark grass.
  let O=null,settled=false,count0=0,checkAt=0;
  function opening(o2){O=o2;}
  function settle(){const s=O.settled();if(!s)return;const mine=s==='own'&&!count()&&!book.earned.opening;settled=true;if(!mine)return;if(!O.standing())O.build();count0=O.standing();if(count0>20)first='tower';}
  function firstStep(now,px,pz,yaw){
   const s=O.spot,d=Math.hypot(s.x-px,s.z-pz),t=card.querySelector('.fw-g-track');
   let rel=Math.atan2(s.x-px,s.z-pz)-yaw,turn=-rel;turn+=Math.round((spin-turn)/(2*Math.PI))*2*Math.PI;spin=turn;arrow.hidden=false;arrow.style.transform='rotate('+spin.toFixed(3)+'rad)';
   if(now-checkAt<250)return;checkAt=now;
   t.querySelector('span').textContent=d>34?(G.openWorld?.dark?'Follow the posts':'Follow the lanterns'):phone?'Knock it down: Rocket':'Knock it down: press F';t.querySelector('b').textContent=km(d);
   if(d>300){first='palace';drawCard();}
   else if(O.standing()<=count0*.9){O.fall();first='palace';book.earned.opening=Date.now();save();o.sound?.('found');pick(px,pz);drawCard();
    banner('DOWN IT GOES','Your first palace is waiting',(phone?'Tap Travel':'Press T')+' to go to its gates. Everything out there can be built or broken.');}
  }
  const nearFirst=()=>{const s=(!count()||book.road)&&target;if(!s)return null;
   // Open ground around it with the longest clear walk straight to its door side.
   let best=null;for(let i=0;i<16;i++){const a=i/16*Math.PI*2,sx=Math.sin(a),sz=Math.cos(a);let r=20;while(r<74&&o.clear(s.x+sx*(s.w/2+r),s.z+sz*(s.d/2+r)))r+=2;r-=4;if(!best||r>best.r)best={r,x:s.x+sx*(s.w/2+r),z:s.z+sz*(s.d/2+r)};}
   return {name:count()?'The next palace':'The first palace',x:best.x,z:best.z,yaw:Math.atan2(s.x-best.x,s.z-best.z)};};

  /* ---- travel between waystones */
  const panel=$('fw-travel'),list=panel.querySelector('.fw-t-list');
  function stand(f){const s=near.find(q=>q.id===f.id)||gen.sitesIn(f.x-1,f.z-1,f.x+1,f.z+1)[0]||{x:f.x,z:f.z,d:30};return {x:s.x,z:s.z+s.d/2+8,yaw:Math.PI};}
  function toggleTravel(on=panel.hidden){
   if(on&&phase!=='play')return;
   if(!on){panel.hidden=true;phase='play';return;}
   const here=api.pos,spots=[{name:'The district doorway',x:o.door.x,z:o.door.z+7,yaw:0}];
   const ahead=nearFirst();if(ahead)spots.unshift(ahead);
   for(const [k,f] of Object.entries(book.found).sort((a,b)=>a[1].at-b[1].at))spots.push({name:nameOf(+k),...stand(f)});
   list.innerHTML=spots.map((s,i)=>`<li><button data-i="${i}"><span>${esc(s.name)}</span><b>${(d=>d<40?'here':km(d))(Math.hypot(s.x-here.x,s.z-here.z))}</b></button></li>`).join('');
   list.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{const s=spots[+b.dataset.i];toggleTravel(false);o.travel(s.x,s.z,s.yaw);o.status?.('You travel to '+s.name.replace(/^The /,'the '));survey(s.x,s.z);pick(s.x,s.z);}));
   panel.querySelector('.fw-t-sub').textContent=count()?count()+' waystone'+(count()>1?'s':'')+' lit. '+(book.road?'The road to the next palace is open.':'Win a palace’s lantern race to open the road to the next one.'):'The first palace is close by when you travel. Find it to light its waystone.';
   o.unlock?.();panel.hidden=false;phase='travel';panel.querySelector('button')?.focus();
  }
  panel.querySelector('.fw-t-close').addEventListener('click',()=>toggleTravel(false));

  /* ---- the title card */
  const title=$('fw-title');
  title.querySelector('.wl-kicker').textContent='BREAK THY RULE · LAND '+seed;
  const asked=new URLSearchParams(location.search),city=!!G.createOpenWorldApple&&asked.get('dark')!=='0'&&asked.get('city')!=='0';title.querySelector('.fw-pitch').textContent=(city?'A dead, silent city and one torch. Eight pages: five lie in the streets, the Masons carry three. Nobody troubles you until you fire a gun or lay a hand on one of them. Past four pages, something else comes. ':'')+'Beyond the district the land never ends. Find the '+(TOTAL===14?'fourteen':TOTAL)+' palaces hidden in its far towns, and build or break anything on the way.';
  title.querySelector('.fw-keys').innerHTML=(phone?[['Left thumb','walk · push far to run'],['Right thumb','look'],['JUMP · USE','the round buttons'],...(city?[['LIGHT','the torch'],['FIRE','strike, or shoot if you find a gun']]:[]),['Travel','in the palace card']]
   :[['W A S D','move'],['Shift','sprint'],['Space','jump'],['C','crouch · slide'],['Mouse','look · click to use'],...(city?[['V','torch'],['X','raise or lower your hands'],['F','take · open · break a door'],['1–9','what you carry, tools outside']]:[['1–9','tools'],['F · G','rocket · charge']]),['T','travel']]).map(([k,v])=>`<li><kbd>${esc(k)}</kbd><span>${esc(v)}</span></li>`).join('');
  const hunt=G.OpenWorldHunt||null;hunt?.title(title,phone);
  const go=$('fw-start');
  go.addEventListener('click',()=>begin(true));
  $('fw-newland').addEventListener('click',()=>{let n;do n=1+Math.floor(Math.random()*9998);while(n===seed);const q=new URLSearchParams(location.search);q.set('seed',n);location.search=q.toString();});
  function showTitle(){const n=count();title.querySelector('.fw-progress').innerHTML=`<b>${n}</b> of ${TOTAL} palaces found <span>·</span> ${esc(rank(n))}`;if(hunt)title.querySelector('.fw-progress').textContent=hunt.progress();
   title.hidden=false;void title.offsetWidth;title.classList.add('in');phase='title';setTimeout(()=>go.focus({preventScroll:true}),60);}
  function begin(fromClick){if(phase!=='title')return;if(document.body.classList.contains('fw-warming')){if(!title.classList.contains('waiting')){title.classList.add('waiting');go.textContent='Lighting the torch…';if(fromClick)o.lock?.();Promise.resolve(mode.warming).finally(()=>{title.classList.remove('waiting');go.textContent='START';begin(false);});}return;}
   title.classList.remove('in');setTimeout(()=>{title.hidden=true;},400);phase='play';card.hidden=false;if(fromClick)o.lock?.();}

  survey(api.pos.x,api.pos.z);pick(api.pos.x,api.pos.z);drawCard();
  Object.assign(mode,{update,discover,opening,opened:()=>first,play(){phase='play';card.hidden=false;},razed:()=>side('razed'),raised:()=>side('raised'),toggleTravel,showTitle,begin,
   race:()=>race.state(),state:()=>({phase,races:{...book.races},road:!!book.road,found:{...book.found},count:count(),total:TOTAL,rank:rank(),razed:book.razed,raised:book.raised,earned:{...book.earned},target:target&&{id:target.id,kind:target.kind,w:target.w,d:target.d,name:nameOf(target.kind),x:target.x,z:target.z,distance:Math.hypot(target.x-api.pos.x,target.z-api.pos.z)},near:near.length,beam:beam.visible}),
   reset(){race.stop();book={found:{},races:{},road:false,razed:0,raised:0,earned:{}};save();told.clear();pick(api.pos.x,api.pos.z);drawCard();}});
  return mode;
 }

 /* ---- banners: big news in the middle, then gone */
 let bannerTimer=0;
 function banner(kicker,name,sub,tone=''){
  const b=$('fw-banner');if(!b)return;b.querySelector('.wl-kicker').textContent=kicker;b.querySelector('.fw-b-name').textContent=name;b.querySelector('.fw-b-sub').textContent=sub;
  b.className=tone;b.hidden=false;void b.offsetWidth;b.classList.add('in');clearTimeout(bannerTimer);bannerTimer=setTimeout(()=>{b.classList.remove('in');setTimeout(()=>{if(!b.classList.contains('in'))b.hidden=true;},600);},5200);
 }

 // Keys the mode owns. Returns true when it used the key (the game then ignores it).
 function key(e){
  if(phase==='loading')return true;
  if(phase==='over'){if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&e.target?.tagName!=='A'){e.preventDefault();G.OpenWorldHunt?.again();}return true;}
  if(phase==='title'){if(e.code==='Enter'||e.code==='Space'){e.preventDefault();mode.begin(false);}return true;}
  if(phase==='travel'){if(e.code==='Escape'||e.code==='KeyT')mode.toggleTravel(false);return true;}
  if(e.code==='KeyT'&&!e.repeat&&api){mode.toggleTravel(true);return true;}
  return false;
 }
 // After the load: the title card, or straight into play (?title=0, ?auto=1 and the like).
 async function ready(skipTitle){await loader.finish();if(!api)return;if(skipTitle)mode.play();else mode.showTitle();}
 const mode={loader,start,key,ready,banner,update:()=>{},razed:()=>{},raised:()=>{},
  get phase(){return phase;},set phase(v){phase=v;},busy:()=>phase!=='play'};
 return mode;
};
})(window);
