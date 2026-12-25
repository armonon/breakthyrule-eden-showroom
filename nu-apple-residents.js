'use strict';
// NU APPLE RESIDENTS (page side): the city's people as the game server lives them (server/nu-apple-world.mjs,
// nu-apple-society.js), so that every player in the open match sees the same person in the same place. This file only
// listens and draws nothing itself: city-life.js puts full bodies on the nearest residents (its near crowd), and
// nu-apple-life.js its cheap baked people on the ones further off; both ask here who is where.
//   window.nuAppleResidents = createNuAppleResidents({T, camera, mobile, active, stage})   (app.js)
//   .ready()                 true once the city has answered and two frames have come
//   .available()             false when no game server answers: the old random crowd stays. The static site asks the
//                            game host named in deployment.js (cityApi), so breakthyrule.com has the city while it is up
//   .nearest(x,z,r,n,skip)   ids of the residents out of doors within r of (x,z), nearest first
//   .at(id)                  {x,z,yaw,pose,act,run} where they are now (half a second behind the server, smoothed)
//   .person(id)              who they are: name, job, life, home, friends, memories (from the server's last full copy)
//   .report(kind,{x,z,victim})  carjack, gunfire, hurt, kill, runover, blast, wreck (with work: which building), kindness: the city hears what you did
//   .you()                   what the city thinks of you: wanted, each block's opinion, the people who have one
//   .city()                  the shops, the age and its discoveries, the mayor, the gangs, the news
//   .show(id) / .hide()      the card with a person's name, job and what they are doing
// Tapping someone (or walking up to them) shows their card. ?society=0 leaves all of it out.
(function(root){
 const POSES=['stand','walk','talk','work','sit','sleep','pray','cheer','preach','trick','beg','sweep','call','fold','dance','cower','clap','run'];
 const ACTS=['idle','home','sleep','eat','work','social','stroll','pray','vote','preach','sermon','meditate','alms','perform','watch','pickpocket','boost','hustle','beg','corner','bless','takein','campaign','jail','hospital','flee','chase','cab','gone'];
 const DELAY=.75;// seconds behind the newest frame: two frames always bracket the moment drawn
 function createNuAppleResidents({T=root.THREE,camera=null,mobile=false,active=()=>true,stage=null,base=root.showroomDeployment?.cityApi||'',name=()=>''}={}){
  if(/[?&]society=0\b/.test(root.location?.search||''))return null;
  let me='';try{me=localStorage.getItem('nu-apple-me')||'';if(!/^[a-z0-9]{12}$/.test(me)){me=Array.from({length:12},()=>'abcdefghijklmnopqrstuvwxyz0123456789'[Math.random()*36|0]).join('');localStorage.setItem('nu-apple-me',me);}}catch{me='x'+Math.random().toString(36).slice(2,13);}
  let direct=!!base,ok=null,fails=0,n=0,full=null,people=new Map(),frames=[],you=null,stopped=false,timer=0,busy=false,lastAt=0,offset=null;
  const clock=()=>performance.now()/1000;
  async function poll(){
   timer=0;if(stopped)return;
   if(!active()){hide();if(toastEl)toastEl.style.opacity='0';timer=setTimeout(poll,1000);return;}// out of the city: nobody's card follows you
   if(busy)return;busy=true;
   try{const r=await fetch(`${base}/api/nu-apple/world?full=${n}&me=${me}`,{cache:'no-store',signal:AbortSignal.timeout?.(8000)});// a stuck request must not stop the city for good
    if(!r.ok||!/json/.test(r.headers.get('content-type')||''))throw Error('no city here ('+r.status+')');
    const j=await r.json();fails=0;ok=true;
    if(j.full){full=j.full;n=j.n;people=new Map(full.people.map(p=>[p.id,p]));}
    you=j.you||null;
    const f=j.frame,map=new Map();for(const q of f.p)map.set(q[0],q);
    // the server's clock against ours, smoothed, so frames land where they belong in time
    const now=clock(),off=f.t-now;offset=offset==null||Math.abs(off-offset)>3?off:offset+(off-offset)*.1;
    if(!frames.length||f.t>frames[frames.length-1].t){frames.push({t:f.t,map,shows:f.shows||[],hour:f.hour,era:f.era});if(frames.length>6)frames.shift();}
    lastAt=now;
   }catch(e){fails++;
    // A browser on the game host's own private network may not call it from a public site (Chrome's local network rule):
    // ask through this site instead (netlify.toml passes /api/nu-apple/ on). Everybody else keeps the direct way.
    if(!ok&&direct){direct=false;base='';fails=0;busy=false;timer=setTimeout(poll,0);return;}
    if(!ok&&fails>=3){ok=false;stopped=true;console.info('[Nu Apple] no shared city on this server: the street crowd is local.',e.message);busy=false;return;}}
   busy=false;timer=setTimeout(poll,fails?Math.min(8000,1000*fails):500);
  }
  setTimeout(poll,0);// after the rest of this function has run: it closes the card, which is made below
  const ready=()=>ok===true&&!!full&&frames.length>=2&&clock()-lastAt<10;
  // where everybody is at the moment drawn: between the two frames around it
  let cacheAt=-1,cache=new Map();
  function sample(){const now=clock();if(Math.abs(now-cacheAt)<.004)return cache;cacheAt=now;cache=new Map();if(frames.length<2)return cache;
   const t=now+offset-DELAY;let i=frames.length-1;while(i>0&&frames[i-1].t>t)i--;const b=frames[Math.max(1,i)],a=frames[Math.max(1,i)-1];
   const k=Math.max(0,Math.min(1.25,(t-a.t)/Math.max(.05,b.t-a.t)));
   for(const [id,q] of b.map){const p=a.map.get(id);let x=q[1],z=q[2],yaw=q[3];if(p){x=p[1]+(q[1]-p[1])*k;z=p[2]+(q[2]-p[2])*k;const dy=Math.atan2(Math.sin(q[3]-p[3]),Math.cos(q[3]-p[3]));yaw=p[3]+dy*Math.min(1,k);}
    const pose=POSES[q[4]]||'stand';cache.set(id,{id,x,z,yaw,pose,act:ACTS[q[5]]||'idle',run:pose==='run',moving:!!p&&Math.hypot(q[1]-p[1],q[2]-p[2])>.05});}
   return cache;}
  const at=id=>ready()?sample().get(id)||null:null;
  function nearest(x,z,r,max,skip=null){if(!ready())return [];const out=[];for(const s of sample().values()){if(skip?.has(s.id))continue;const d=Math.hypot(s.x-x,s.z-z);if(d<r)out.push([s.id,d]);}out.sort((a,b)=>a[1]-b[1]);return out.slice(0,max).map(a=>a[0]);}
  function all(){return ready()?[...sample().values()]:[];}
  async function report(kind,{x=0,z=0,victim=null,work=null,what=null}={}){if(!ok)return null;
   try{const r=await fetch(`${base}/api/nu-apple/report`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({me,name:String(name()||'').slice(0,20),kind,x:+x.toFixed?.(1)||0,z:+z.toFixed?.(1)||0,victim,work,what})});return r.ok?await r.json():null;}catch{return null;}}

  // ------------------------------------------------------------------ the card: who someone is
  let card=null,cardId=null,pinned=false,cardT=0,toastEl=null,toastT=0;
  function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
  function ensureCard(){if(card)return card;
   const css=document.createElement('style');css.textContent=`
#nu-card{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:calc(96px + env(safe-area-inset-bottom));z-index:40;width:min(320px,calc(100vw - 24px));padding:12px 14px 12px;border-radius:14px;background:rgba(12,10,18,.86);color:#f4efe6;font:13px/1.4 system-ui,-apple-system,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.45);border:1px solid rgba(255,190,120,.25);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);pointer-events:auto;transition:opacity .2s;}
#nu-card[hidden]{display:none}
#nu-card .nm{font:600 16px/1.2 Georgia,serif;color:#ffd9a0;margin-right:24px}
#nu-card .jb{color:#cfc6b8;margin:2px 0 6px}
#nu-card .dg{color:#fff;margin-bottom:6px}
#nu-card .sm{color:#a89f92;font-size:12px}
#nu-card .op{margin-top:6px;font-size:12px}
#nu-card ul{margin:4px 0 0;padding-left:16px;color:#cfc6b8;font-size:12px}
#nu-card .x{position:absolute;top:6px;right:8px;width:28px;height:28px;border:0;background:none;color:#cfc6b8;font-size:18px;cursor:pointer}
#nu-card .give{margin-top:8px;min-height:36px;padding:6px 12px;border-radius:10px;border:1px solid rgba(255,190,120,.5);background:rgba(255,170,80,.14);color:#ffd9a0;font:600 13px system-ui,sans-serif;cursor:pointer}
#nu-toast{position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top));transform:translateX(-50%);z-index:40;max-width:min(520px,calc(100vw - 24px));padding:8px 14px;border-radius:999px;background:rgba(12,10,18,.8);color:#f4efe6;font:13px/1.35 system-ui,sans-serif;text-align:center;pointer-events:none;opacity:0;transition:opacity .4s}
@media (max-width:600px){#nu-card{bottom:calc(205px + env(safe-area-inset-bottom));font-size:12px}#nu-card .nm{font-size:15px}}`;document.head.appendChild(css);
   card=el('div');card.id='nu-card';card.hidden=true;card.setAttribute('role','dialog');card.setAttribute('aria-live','polite');document.body.appendChild(card);
   card.addEventListener('pointerdown',e=>e.stopPropagation());card.addEventListener('click',e=>e.stopPropagation());
   return card;}
  const OP=v=>v<=-60?'hates you':v<=-25?'is afraid of you':v<-5?'does not trust you':v>=40?'thinks well of you':v>5?'likes you':null;
  function drawCard(){const c=ensureCard(),p=people.get(cardId),s=at(cardId);if(!p){hide();return;}
   c.replaceChildren();const x=el('button','x','×');x.setAttribute('aria-label','Close');x.onclick=()=>hide();c.append(x);
   c.append(el('div','nm',p.name));
   const job=[p.lifeName&&p.life!=='follower'?p.lifeName:null,p.job!=='none'&&p.job!=='preacher'?p.jobName+(p.work?' at '+p.work:''):p.job==='none'&&!p.life?'out of work':null].filter(Boolean).join(' · ');
   c.append(el('div','jb',`${job||p.jobName}${p.age?', '+p.age:''}`));
   c.append(el('div','dg',cap(doingText(p,s))));
   const bits=[];if(p.homeName)bits.push('lives at '+p.homeName);else if(p.life==='homeless')bits.push('sleeps in doorways');if(p.life==='follower')bits.push('follows the street preacher');
   if(p.gang)bits.push('one of '+(full.gangs.find(g=>g.id===p.gang)?.name||'a gang'));if(full.mayor?.id===p.id)bits.push('mayor of Nu Apple');if(full.demigod===p.id)bits.push('people say more than a person');
   if(p.friends?.length)bits.push('friends with '+p.friends.join(', '));
   if(bits.length)c.append(el('div','sm',cap(bits.join('; '))+'.'));
   const v=you?.people?.[p.id];const o=v!=null&&OP(v);if(o){const e=el('div','op',`${p.name.split(' ')[0]} ${o}.`);e.style.color=v<0?'#ff9a8a':'#a8e6a0';c.append(e);}
   if(p.mem?.length){const ul=el('ul');for(const m of p.mem.slice(-3).reverse())ul.append(el('li',null,m));c.append(ul);}
   const w=root.EdenWallet;if(w&&!p.inside&&s&&(p.life==='homeless'||p.life==='monk'||s.act==='beg'||s.act==='alms')){const b=el('button','give',`Give ${w.format?.(5)||'$5'}`);b.onclick=async()=>{if(!w.spend?.(5,'gift')){toast('Not enough cash.');return;}b.disabled=true;b.textContent='Given';const r=await report('kindness',{x:s.x,z:s.z,victim:p.id});toast(r?.ok?`${p.name.split(' ')[0]} will remember that.`:'Given.');};c.append(b);}
   c.hidden=false;}
  const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
  function doingText(p,s){if(!s)return p.doing||'indoors';
   switch(s.act){case 'work':return p.work?`working at ${p.work}`:p.job==='cop'?'on the beat':p.job==='sweeper'?'sweeping the street':p.doing;
    case 'perform':{const sh=frames.at(-1)?.shows.find(x=>x[0]===p.id);return sh&&sh[4]?`doing magic: ${sh[4]}`:'doing magic tricks for a crowd';}
    case 'eat':return /^eating at /.test(p.doing||'')?p.doing:'getting something to eat';
    case 'hustle':return /^selling /.test(p.doing||'')?p.doing:'selling a cure on the corner';
    case 'corner':return /^holding /.test(p.doing||'')?p.doing:'holding the corner';
    default:return ({idle:'standing about',home:'on the way home',sleep:p.homeName?'asleep':'asleep in a doorway',social:'meeting a friend',stroll:'out for a walk',pray:'praying',vote:'queueing to vote at the Hotel on the Hill',
     preach:'preaching to the street',sermon:'listening to the preacher',meditate:'sitting in silence with the order',alms:'asking for alms',watch:'watching a street show',pickpocket:'loitering in the crowd',boost:'looking over the parked cars',
     beg:'asking for spare change',bless:'blessing people who come',takein:'helping someone off the street',campaign:'giving a speech: vote for me',flee:'running from trouble',chase:'chasing someone',cab:'driving'})[s.act]||'standing about';}}
  function show(id,{pin=true}={}){if(!people.has(id))return false;cardId=id;pinned=pin;cardT=0;drawCard();return true;}
  function hide(){cardId=null;pinned=false;if(card)card.hidden=true;}
  function toast(text,ms=3200){if(!toastEl){ensureCard();toastEl=el('div');toastEl.id='nu-toast';document.body.appendChild(toastEl);}toastEl.textContent=text;toastEl.style.opacity='1';clearTimeout(toastT);toastT=setTimeout(()=>{toastEl.style.opacity='0';},ms);}
  // tapping a person: the nearest head on screen within a finger's width of the tap
  let down=null;const v3=T?new T.Vector3():null;
  function pickAt(cx,cy){if(!camera||!v3||!ready())return null;const r=(stage||document.body).getBoundingClientRect();let best=null,bd=mobile?46:34;
   for(const s of sample().values()){const dx=s.x-camera.position.x,dz=s.z-camera.position.z;if(dx*dx+dz*dz>45*45)continue;v3.set(s.x,1.35,s.z).project(camera);if(v3.z>1||v3.z<-1)continue;
    const sx=r.left+(v3.x+1)/2*r.width,sy=r.top+(1-v3.y)/2*r.height;const d=Math.hypot(sx-cx,sy-cy);if(d<bd){bd=d;best=s.id;}}return best;}
  if(root.addEventListener){root.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,t:performance.now()};},true);
   root.addEventListener('pointerup',e=>{const d=down;down=null;if(!d||document.pointerLockElement||!active()||!ready())return;if(performance.now()-d.t>350||Math.hypot(e.clientX-d.x,e.clientY-d.y)>12)return;if(card&&card.contains(e.target))return;
    const id=pickAt(e.clientX,e.clientY);if(id!=null)show(id);else if(pinned&&e.target?.tagName==='CANVAS')hide();},true);}
  // every frame: walking up to someone shows who they are; the card follows what they are doing; a word when a block's mood changes
  let lastBlock=null,lastWanted=0,newsSeen=0;
  function update(dt,viewer){if(!active()){if(cardId!=null)hide();return;}
   if(!ready()){if(card&&!card.hidden&&!ok)hide();return;}
   cardT+=dt;
   if(viewer&&!pinned){let near=null,nd=2.4;for(const s of sample().values()){const d=Math.hypot(s.x-viewer.x,s.z-viewer.z);if(d<nd){nd=d;near=s.id;}}
    if(near!=null&&near!==cardId)show(near,{pin:false});else if(near==null&&cardId!=null&&cardT>2.5)hide();}
   if(cardId!=null&&cardT%1<dt)drawCard();
   if(pinned&&cardId!=null&&viewer){const s=at(cardId);if(!s&&cardT>4)hide();}
   if(viewer&&full){let b=null,bd=1e9;for(const k of full.blocks){const d=Math.hypot(k.x-viewer.x,k.z-viewer.z);if(d<bd){bd=d;b=k;}}
    if(b&&b.id!==lastBlock){lastBlock=b.id;const v=you?.blocks?.[b.id];const gang=full.gangs.find(g=>g.block===b.id);
     const mood=v==null?null:v<=-30?'they want you gone':v<=-8?'people here keep their distance':v>=25?'people here are glad to see you':v>=8?'people here nod as you pass':null;
     if(mood||gang)toast(`${b.name}${gang?' · '+cap(gang.name)+' hold this block':''}${mood?' · '+mood:''}`);}}
   const w=you?.wanted||0;if(w>=1&&lastWanted<1)toast('Somebody called the cops on you.');lastWanted=w;
   if(full?.news?.length){const last=full.news[full.news.length-1];const key=last.d*100+last.h+last.text.length;if(newsSeen&&key!==newsSeen&&!['people'].includes(last.kind)&&(!toastEl||toastEl.style.opacity!=='1'))toast(last.text,4200);newsSeen=key;}
  }
  // where someone's head is on screen (for checks): {x,y} in page pixels, or null when behind you
  function screenOf(id){const s=at(id);if(!s||!camera||!v3)return null;const r=(stage||document.body).getBoundingClientRect();v3.set(s.x,1.35,s.z).project(camera);if(v3.z>1||v3.z<-1)return null;return {x:r.left+(v3.x+1)/2*r.width,y:r.top+(1-v3.y)/2*r.height};}
  const api={screenOf,camera:()=>camera&&{x:camera.position.x,y:camera.position.y,z:camera.position.z},ready,available:()=>ok!==false,me:()=>me,nearest,at,all,person:id=>people.get(id)||null,people:()=>people,// the city's day with its fraction, by the server's clock (a city hour is 150 s, the first morning began at START)
   cityDay:()=>ok&&offset!=null?((clock()+offset)/root.NuAppleWorks.HOUR+root.NuAppleWorks.START_HOUR)/24:null,report,you:()=>you,city:()=>full,frames:()=>frames,show,hide,toast,update,
   stop(){stopped=true;clearTimeout(timer);hide();},inspect:()=>({ok,ready:ready(),n,people:people.size,frames:frames.length,out:frames.at(-1)?.map.size||0,era:full?.eraName,day:full?.day,mayor:full?.mayor?people.get(full.mayor.id)?.name:null,you,card:cardId,pinned})};
  return api;
 }
 root.createNuAppleResidents=createNuAppleResidents;
})(window);
