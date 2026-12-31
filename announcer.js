'use strict';
/*
 * The announcers (window.btrAnnouncer). Three voices, one speaking at a time:
 *  eden       the male narrator of Eden and the story: the welcome, "you are free to build your own world" once you have
 *             walked a while, lore now and then, the story's milestones.
 *  broadcast  the female voice of Beyond Eden, over a radio: the mission, where you are on the map, who has been spotted
 *             and on which side of you (zombies, the hooded, agents, rivals), night and day, events, your health.
 *  hype       the male arena announcer: kills, multi-kills, sprees, headshots, finishers.
 *
 * The words are in assets/audio/announcer/lines.json; the recordings are made from it by tools/audio/elevenlabs.mjs,
 * which writes manifest.json (the takes that exist). A line with no recording is skipped, so with an empty manifest
 * this file does nothing. ?voice=draft speaks missing lines with the browser's own voice (for writing and testing),
 * ?announcer=0 switches everything off. Captions: localStorage 'btr-captions' = '0' hides them. Follows the garden's
 * sound toggle (localStorage 'eden-effects-muted').
 *
 * Hooks: battle-arena.js calls heard(text) for every HUD announcement, kill(info) for the player's kills and
 * arenaTick(snapshot) once a second. Eden needs none: this file watches window.breakThyRuleShowroom.
 */
(function(root){
 const BASE='/assets/audio/announcer/',params=new URLSearchParams(root.location?.search||'');
 const off=params.get('announcer')==='0',draft=params.get('voice')==='draft';
 const now=()=>performance.now()/1000,pick=a=>a[Math.random()*a.length|0];
 let script=null,files={},loading=null,ctx=null,buses=null,noise=null;
 const buffers=new Map(),lastTake=new Map(),lastSaid=new Map(),log=[];
 let queue=[],current=null,lastEnd=0,captionEl=null,captionT=0;

 const muted=()=>{try{return localStorage.getItem('eden-effects-muted')==='1';}catch{return false;}};
 const captions=()=>{try{return localStorage.getItem('btr-captions')!=='0';}catch{return true;}};
 function load(){
  return loading??=(async()=>{
   const [a,b]=await Promise.all([fetch(BASE+'lines.json'),fetch(BASE+'manifest.json',{cache:'no-cache'})]);
   if(!a.ok)throw Error('announcer lines '+a.status);
   script=await a.json();files=b.ok?(await b.json()).files||{}:{};return true;
  })().catch(e=>{console.warn('Announcer unavailable.',e);return false;});
 }
 const has=id=>!!script?.lines[id]&&(draft||files[id]?.length>0);

 // ---- sound: one bus per voice
 function impulse(seconds,decay){const n=Math.ceil(ctx.sampleRate*seconds),b=ctx.createBuffer(2,n,ctx.sampleRate);let s=77;for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++){s=(s*1664525+1013904223)>>>0;d[i]=(s/2147483648-1)*Math.pow(1-i/n,decay);}}return b;}
 function curve(k){const n=1024,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=Math.tanh(x*k)/Math.tanh(k);}return c;}
 function audio(){
  if(ctx||off)return ctx;
  try{const A=root.AudioContext||root.webkitAudioContext;if(!A)return null;ctx=new A();}catch{return null;}
  const master=ctx.createGain();master.gain.value=.95;master.connect(ctx.destination);
  const hall=ctx.createConvolver();hall.buffer=impulse(2.4,2.6);hall.connect(master);
  const bus=(wet,build)=>{const input=ctx.createGain(),send=ctx.createGain();send.gain.value=wet;const tail=build?build(input):input;tail.connect(master);tail.connect(send).connect(hall);return input;};
  buses={
   // Eden: close and warm with a long quiet hall behind it.
   eden:bus(.2),
   // The arena announcer: pushed hard, with a stadium slap.
   hype:bus(.16,input=>{const drive=ctx.createWaveShaper(),comp=ctx.createDynamicsCompressor(),out=ctx.createGain(),slap=ctx.createDelay(.5),slapGain=ctx.createGain();drive.curve=curve(1.6);comp.threshold.value=-18;comp.ratio.value=6;slap.delayTime.value=.13;slapGain.gain.value=.2;input.connect(drive).connect(comp).connect(out);comp.connect(slap).connect(slapGain).connect(out);return out;}),
   // The broadcast: a radio. Narrow band, a little grit, squashed.
   broadcast:bus(.05,input=>{const hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter(),mid=ctx.createBiquadFilter(),drive=ctx.createWaveShaper(),comp=ctx.createDynamicsCompressor(),out=ctx.createGain();hp.type='highpass';hp.frequency.value=340;lp.type='lowpass';lp.frequency.value=3600;mid.type='peaking';mid.frequency.value=1900;mid.gain.value=5;drive.curve=curve(2.4);comp.threshold.value=-22;comp.ratio.value=8;out.gain.value=1.15;input.connect(hp).connect(lp).connect(mid).connect(drive).connect(comp).connect(out);return out;})
  };
  noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.3),ctx.sampleRate);{const d=noise.getChannelData(0);let s=4242;for(let i=0;i<d.length;i++){s=(s*1664525+1013904223)>>>0;d[i]=s/2147483648-1;}}
  return ctx;
 }
 // Radio squelch: a short burst of band-passed noise as the broadcast keys on and off.
 function squelch(at,length=.07,level=.11){const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=noise;f.type='bandpass';f.frequency.value=2400;f.Q.value=.8;g.gain.setValueAtTime(level,at);g.gain.exponentialRampToValueAtTime(.001,at+length);src.connect(f).connect(g).connect(buses.broadcast);src.start(at,Math.random()*.2,length+.02);}
 const unlock=e=>{if(!e.isTrusted)return;const c=audio();if(c?.state==='suspended')c.resume().catch(()=>{});};
 if(!off){document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true);}
 async function buffer(name){
  if(buffers.has(name))return buffers.get(name);
  const p=(async()=>{const r=await fetch(BASE+name);if(!r.ok)throw Error(name+' '+r.status);return ctx.decodeAudioData(await r.arrayBuffer());})().catch(e=>{console.warn('Announcer take missing:',e.message);return null;});
  buffers.set(name,p);return p;
 }

 // ---- captions
 function caption(label,text,seconds){
  if(!captions())return;
  if(!captionEl){
   const style=document.createElement('style');style.textContent='#btr-caption{position:fixed;left:50%;bottom:17%;transform:translateX(-50%);z-index:60;max-width:min(78vw,720px);padding:.5em .9em;background:rgba(8,8,10,.62);color:#f1ede2;font:500 15px/1.35 system-ui,sans-serif;letter-spacing:.02em;text-align:center;border-radius:4px;pointer-events:none;opacity:0;transition:opacity .25s}#btr-caption.on{opacity:1}#btr-caption b{font-weight:700;font-size:.72em;letter-spacing:.16em;opacity:.7;margin-right:.7em}#btr-caption[data-voice=hype]{font-weight:800;text-transform:uppercase;letter-spacing:.06em}#btr-caption[data-voice=broadcast] b{color:#ff8a7a}@media(max-width:700px){#btr-caption{font-size:13px;bottom:24%}}@media(pointer:coarse) and (orientation:portrait) and (max-width:700px){#btr-caption{bottom:calc(50% + 24px);width:max-content;max-width:calc(100% - 24px);box-sizing:border-box;font-size:12px!important;line-height:1.25;padding:.35em .7em}}@media(pointer:coarse) and (max-height:500px) and (orientation:landscape){#btr-caption{left:calc(50% - 20px);max-width:min(calc(100vw - 480px),720px);box-sizing:border-box;width:max-content;font-size:12px!important;line-height:1.25;padding:.4em .7em;bottom:12%}}';
   document.head.append(style);captionEl=document.createElement('div');captionEl.id='btr-caption';captionEl.setAttribute('aria-live','polite');document.body.append(captionEl);
  }
  captionEl.dataset.voice=label.v;captionEl.innerHTML='';const b=document.createElement('b');b.textContent=label.label;captionEl.append(b,text);captionEl.classList.add('on');
  clearTimeout(captionT);captionT=setTimeout(()=>captionEl.classList.remove('on'),seconds*1000+500);
 }

 // ---- draft voice: the browser's own speech, only with ?voice=draft
 function speak(v,text){
  return new Promise(done=>{
   const S=root.speechSynthesis;if(!S||!root.SpeechSynthesisUtterance)return setTimeout(done,900+text.length*55);
   const u=new SpeechSynthesisUtterance(text),all=S.getVoices().filter(x=>/^en/i.test(x.lang));
   const want=v==='broadcast'?/Samantha|Victoria|Karen|Zira|Female|Google US English/i:/Daniel|Alex|Aaron|David|Fred|Male/i;
   u.voice=all.find(x=>want.test(x.name))||all[0]||null;u.rate=v==='hype'?1.15:v==='eden'?.88:1.04;u.pitch=v==='hype'?.75:v==='eden'?.6:1.1;u.volume=v==='hype'?1:.9;
   const t=setTimeout(done,6000+text.length*90);u.onend=u.onerror=()=>{clearTimeout(t);done();};S.speak(u);
  });
 }

 // ---- saying things
 // say('id') or say(['id','id']) (played back to back as one message). priority: 3 interrupts anything lower, 2 events,
 // 1 callouts, 0 ambient (dropped if someone is speaking). cool: seconds before this line may be said again.
 // delay: seconds to wait first (a kill call lands after the shot). ttl: how long it may wait in the queue.
 function say(ids,{priority=1,cool=0,delay=0,ttl=3.5,group=null}={}){
  if(off||muted()||document.hidden)return false;
  ids=[].concat(ids).filter(Boolean);if(!ids.length)return false;
  // Before the script has loaded only the load is started: callers that poll (the welcome) ask again, and a line
  // asked for several times while loading must not be spoken several times.
  if(!script){load();return false;}
  ids=ids.filter(has);if(!ids.length)return false;
  const t=now(),key=ids[0];if(cool&&t-(lastSaid.get(key)??-1e9)<cool)return false;
  if(!draft){const c=audio();if(!c||c.state!=='running')return false;}
  lastSaid.set(key,t);
  const item={ids,priority,group,from:t+delay,until:t+delay+ttl};
  // group: a newer line replaces a waiting one of the same group (TRIPLE replaces a DOUBLE that has not started).
  if(group)queue=queue.filter(q=>q.group!==group);
  if(current&&priority>current.priority&&!delay)stop();
  if(current||delay||queue.length){if(priority===0&&(current||queue.length))return false;queue.push(item);queue.sort((a,b)=>b.priority-a.priority||a.from-b.from);queue.length=Math.min(queue.length,3);pump();return true;}
  play(item);return true;
 }
 function stop(){
  if(!current)return;const c=current;current=null;c.cancelled=true;
  if(c.source&&ctx){try{c.gain.gain.setTargetAtTime(0,ctx.currentTime,.02);c.source.stop(ctx.currentTime+.09);}catch{}}
  if(draft)root.speechSynthesis?.cancel();
 }
 let pumpT=0;
 function pump(){
  clearTimeout(pumpT);const t=now();queue=queue.filter(q=>q.until>t);
  // A waiting line starts when the speaker is free, or at once if it outranks whoever is speaking.
  const i=queue.findIndex(q=>q.from<=t&&(!current||q.priority>current.priority));if(i>=0){const q=queue.splice(i,1)[0];stop();play(q);return;}
  const later=queue.filter(q=>q.from>t);if(later.length)pumpT=setTimeout(pump,Math.max(30,(Math.min(...later.map(q=>q.from))-t)*1000));
 }
 async function play(item){
  current=item;
  try{
   for(let k=0;k<item.ids.length&&!item.cancelled;k++){
    const id=item.ids[k],line=script.lines[id],voice=script.voices[line.v],takes=line.t;
    let i=Math.random()*takes.length|0;if(takes.length>1&&i===lastTake.get(id))i=(i+1)%takes.length;lastTake.set(id,i);
    const text=takes[i],name=files[id]?.[i%(files[id]?.length||1)];
    log.push({t:+now().toFixed(1),id,voice:line.v,text});if(log.length>40)log.shift();
    if(name&&ctx?.state==='running'){
     const buf=await buffer(name);if(item.cancelled)break;if(!buf)continue;
     const radio=line.v==='broadcast',at=ctx.currentTime+(radio&&k===0?.09:.02),src=ctx.createBufferSource(),gain=ctx.createGain();
     if(radio&&k===0)squelch(ctx.currentTime+.01);
     src.buffer=buf;gain.gain.value=line.v==='hype'?1.1:1;src.connect(gain).connect(buses[line.v]||buses.eden);item.source=src;item.gain=gain;
     caption({v:line.v,label:voice.label},text,buf.duration);
     await new Promise(done=>{src.onended=done;src.start(at);});src.disconnect();gain.disconnect();
     if(radio&&k===item.ids.length-1&&!item.cancelled)squelch(ctx.currentTime+.02,.1,.08);
    }else if(draft){caption({v:line.v,label:voice.label},text,1.2+text.length*.06);await speak(line.v,text);}
   }
  }catch(e){console.warn('Announcer line failed.',e);}
  if(current===item){current=null;lastEnd=now();}
  pump();
 }
 const busy=()=>!!current||queue.length>0;

 // ---- Eden: the welcome, the walk, the lore, the story
 const SESSION='btr-announcer-session';
 let mode=null,ready=false,welcomed=false,walked=0,lastPos=null,saidFree=false,saidExplore=false,nextLore=0,firstArena=true,arenaSince=0;
 try{const s=JSON.parse(sessionStorage.getItem(SESSION)||'{}');welcomed=!!s.welcomed;saidFree=!!s.free;saidExplore=!!s.explore;firstArena=!s.arena;}catch{}
 const remember=()=>{try{sessionStorage.setItem(SESSION,JSON.stringify({welcomed,free:saidFree,explore:saidExplore,arena:!firstArena}));}catch{}};
 function setMode(next){
  if(next===mode)return;const before=mode;mode=next;
  if(next==='arena'){arenaSince=now();A.reset();say(firstArena?'bc.intro':'bc.back',{priority:2,delay:firstArena?1.2:.6,ttl:8});firstArena=false;remember();}
  else if(before==='arena'){queue=[];say('eden.return',{priority:2,delay:1.5,ttl:8});nextLore=now()+150;}
 }
 function edenTick(){
  const S=root.breakThyRuleShowroom;if(!S||off)return;
  let arena=false,world='eden';try{arena=!!S.battle?.()?.active?.();world=S.worlds?.()?.world?.()||'eden';}catch{}
  ready||=document.getElementById('loading')?.hidden===true;if(!ready)return;
  setMode(arena?'arena':world==='eden'?'eden':'world');
  if(mode!=='eden'){lastPos=null;return;}
  const t=now();
  if(!welcomed){let visits=0;try{visits=+localStorage.getItem('btr-visits')||0;}catch{}
   if(say(visits>0&&Math.random()<.6?'eden.welcomeBack':'eden.welcome',{priority:2,ttl:10})){welcomed=true;nextLore=t+140;try{localStorage.setItem('btr-visits',String(visits+1));}catch{}remember();}
   return;}
  let p=null;try{p=S._player?.().targetPosition;}catch{}
  if(p){if(lastPos){const d=Math.hypot(p.x-lastPos.x,p.z-lastPos.z);if(d<6)walked+=d;}lastPos={x:p.x,z:p.z};}
  if(!saidFree&&walked>45){if(say('eden.free',{priority:2,ttl:10})){saidFree=true;nextLore=t+120;remember();}}
  else if(!saidExplore&&walked>260){if(say('eden.explore',{priority:1,ttl:10})){saidExplore=true;nextLore=t+120;remember();}}
  else if(saidFree&&t>nextLore&&!busy()){nextLore=t+150+Math.random()*110;say(Math.random()<.45?'eden.wisdom':'eden.idle',{priority:0});}
 }
 if(!off){
  setInterval(edenTick,500);
  const story=()=>{const s=root.edenStory;if(!s?.on)return false;s.on(m=>{if(typeof m==='string'&&m!=='sync'&&m!=='reset'&&m!=='pages')say('story.'+m,{priority:2,delay:1.2,ttl:10});});return true;};
  if(!story())root.addEventListener('DOMContentLoaded',story);
  (root.requestIdleCallback||setTimeout)(()=>load(),{timeout:4000});
 }

 // ---- Beyond Eden: the broadcast and the arena announcer
 const SPREE={5:'hype.spree5',10:'hype.spree10',15:'hype.spree15',20:'hype.spree20',25:'hype.spree25'};
 const HEARD=[
  [/^GO · /,()=>say('hype.go',{priority:3,delay:.3})],
  [/NIGHT IS CLOSING IN/,()=>say('bc.zone',{priority:2})],
  [/^SUPPLY DROP INBOUND · (.+)/,m=>say(['bc.supply',A.at(m[1])],{priority:2,ttl:6})],
  [/SUPPLY DROP HAS LANDED/,()=>say('bc.supply.landed',{priority:1,ttl:6})],
  [/^HOLD THE HILL · (.+)/,m=>say(['bc.hill',A.at(m[1])],{priority:2,ttl:6})],
  [/BOUNTY ON YOU/,()=>say('bc.bounty.you',{priority:2,ttl:6})],
  [/^BOUNTY ON /,()=>say('bc.bounty',{priority:1,ttl:6})],
  [/^YOU CLAIMED THE BOUNTY/,()=>say('hype.bounty',{priority:2,delay:.8})],
  [/WATCHER TORE/,()=>say('bc.page.lost',{priority:2,ttl:6})],
  [/ALL EIGHT PAGES/,()=>say('bc.page.all',{priority:3,ttl:8})],
  [/YOUR SOUL IS TAKEN/,()=>say('bc.soul',{priority:2,delay:1,ttl:6})],
  [/^(YOU FELL|TAKEN BY )/,()=>say('hype.death',{priority:2,delay:1,ttl:5,cool:20})],
  [/^(BACK IN · |YOUR SOUL RETURNS)/,()=>say('bc.respawn',{priority:1,cool:30})],
  [/YOU GLOW RED/,()=>say('bc.glow',{priority:2,ttl:6})],
  [/^YOU TOOK .* POWER/,()=>say('hype.power',{priority:2,delay:.9,cool:20})],
  [/^FINISHER/,()=>say('hype.finisher',{priority:3})],
  [/(MOMENTUM TAKEDOWN|SPRINT TACKLE) · /,()=>say('hype.takedown',{priority:1,cool:8})]
 ];
 const A={
  kills:0,night:null,carried:0,delivered:0,here:null,hereAt:0,calloutAt:0,spokeAt:0,near:{},kindAt:{},names:null,
  reset(){this.kills=0;this.night=null;this.carried=0;this.delivered=0;this.here=null;this.hereAt=now();this.calloutAt=now()+6;this.spokeAt=now();this.near={};this.kindAt={};},
  landmarks:()=>root.nightLayout?.landmarks||[],
  at(name){this.names??=new Map(this.landmarks().map(l=>[l.name.toUpperCase(),l.id]));const id=this.names.get(String(name).trim().toUpperCase());return id?'bc.at.'+id:null;}
 };
 const RANGE={zombie:[28,3],order:[30,2],agent:[40,1],rival:[26,2]};
 function direction(s,dx,dz){const f=s.fx*dx+s.fz*dz,r=-s.fz*dx+s.fx*dz,a=Math.atan2(r,f)*180/Math.PI;return Math.abs(a)<45?'ahead':Math.abs(a)>135?'behind':a>0?'right':'left';}
 function arenaTick(s){
  if(off||mode!=='arena'||!s)return;const t=now();if(current||queue.length)A.spokeAt=t;
  // Night and day.
  const dark=s.night>=.5;if(A.night!=null&&dark!==A.night)say(dark?'bc.night':'bc.dawn',{priority:2,ttl:8});A.night=dark;
  // Pages.
  if(s.carried>A.carried)say(s.carried>=3&&Math.random()<.5?'bc.page.many':'bc.page.pick',{priority:1,delay:.5,cool:5});
  else if(s.delivered>A.delivered&&s.carried<A.carried)say('bc.page.delivered',{priority:2,delay:.6,ttl:6});
  A.carried=s.carried;A.delivered=s.delivered;
  if(!s.alive||!s.live)return;
  if(s.hp<35)say('bc.low',{priority:2,cool:50});
  if(s.watcher!=null&&s.watcher<22&&s.carried>0)say('bc.watcher',{priority:2,cool:45});
  // Who is close, and on which side. A group is called out when it first comes into range; anyone right behind you is urgent.
  const groups={};let behind=null;
  for(const [kind,x,z] of s.threats){const R=RANGE[kind]||RANGE.rival,dx=x-s.x,dz=z-s.z,d=Math.hypot(dx,dz);if(d>R[0])continue;const g=groups[kind]??={n:0,x:0,z:0,d:1e9};g.n++;g.x+=dx;g.z+=dz;g.d=Math.min(g.d,d);
   if(d<9&&d>1.5&&direction(s,dx,dz)==='behind'&&(!behind||d<behind.d))behind={kind,d};}
  if(behind&&say(['bc.spot.'+(RANGE[behind.kind]?behind.kind:'rival'),'bc.dir.behind'],{priority:2,cool:18})&&(A.kindAt[behind.kind]=t,A.calloutAt=t+14))return;
  for(const kind of Object.keys(RANGE)){const g=groups[kind],inRange=!!g&&g.n>=RANGE[kind][1];
   if(!inRange){if(!g&&A.near[kind]&&t-A.near[kind]>20)A.near[kind]=0;continue;}
   const fresh=!A.near[kind];A.near[kind]=t;
   if(fresh&&t>A.calloutAt&&t-(A.kindAt[kind]??-1e9)>45&&say(['bc.spot.'+kind,'bc.dir.'+direction(s,g.x,g.z)],{priority:1})){A.kindAt[kind]=t;A.calloutAt=t+10;
    // The arena announcer piles on after her: Satanists, Illuminati, the dead.
    if(Math.random()<.6)say('hype.alert.'+kind,{priority:1,delay:3.2,ttl:6,cool:60});return;}}
  // Where you are, when it is quiet.
  let here=null;for(const l of A.landmarks())if(Math.abs(s.x-l.x)<l.w/2+7&&Math.abs(s.z-l.z)<l.d/2+7){here=l.id;break;}
  if(here&&here!==A.here&&t-A.hereAt>50&&t-A.spokeAt>4&&!busy()&&say('bc.here.'+here,{priority:0})){A.here=here;A.hereAt=t;return;}
  if(!here)A.here=null;
  // The mission, if nobody has spoken for a while.
  if(t-A.spokeAt>80&&t-arenaSince>40&&say(Math.random()<.5?'hype.sermon':'bc.mission',{priority:0}))A.spokeAt=t;
 }
 function kill(k={}){
  if(off||mode!=='arena')return;A.kills++;const r=Math.random(),w=k.weapon;let id=null,priority=3;
  if(SPREE[k.streak])id=SPREE[k.streak];
  else if(k.multi>=5)id='hype.multi5';else if(k.multi===4)id='hype.quad';else if(k.multi===3)id='hype.triple';else if(k.multi===2)id='hype.double';
  else if(k.finisher)return; // the HUD's FINISHER line brings its own call
  else if(A.kills===1)id='hype.first';
  else{priority=1;
   if(k.head&&r<.6)id='hype.head';else if((w==='c4'||w==='rocket')&&r<.7)id='hype.blast';else if(w==='axe'&&r<.5)id='hype.axe';else if(w==='melee'&&r<.5)id='hype.melee';
   else if(['zombie','agent','order'].includes(k.kind)&&r<(k.kind==='order'?.7:.4))id='hype.'+k.kind;else if(r<.4)id=r<.2?'hype.kill':'hype.holy';}
  // A bigger multi-kill outranks the call before it, so TRIPLE cuts off DOUBLE.
  if(id)say(id,{priority:priority+(priority===3?Math.min(k.multi||1,8)*.1:0),delay:.35,ttl:2.5,group:'kill'});
 }
 function heard(text){if(off||mode!=='arena'||typeof text!=='string')return;for(const [re,f] of HEARD){const m=text.match(re);if(m){f(m);return;}}}

 root.btrAnnouncer={say,heard,kill,arenaTick,stop,
  // For the console: every line of a voice in turn, or the script's ids.
  ids:()=>Object.keys(script?.lines||{}),
  inspect:()=>({off,draft,mode,ready,loaded:!!script,recorded:Object.keys(files).length,lines:Object.keys(script?.lines||{}).length,audio:ctx?.state||null,speaking:current?.ids||null,queued:queue.map(q=>q.ids),walked:+walked.toFixed(1),welcomed,log:log.slice(-12)}),
  _test:{setMode,edenTick,A,get log(){return log;}}
 };
})(window);
