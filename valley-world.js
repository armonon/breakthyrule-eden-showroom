'use strict';
// Watching the shared valley (valley.html): one village that lives on the game server (server/valley-world.mjs), the
// same for everybody at the same moment. Nobody is its god; you watch, follow people and read what they think.
// The page does not run its rules: every half second it is told where everybody is and what happened, and it moves
// them smoothly in between; now and then it is sent the whole valley and starts from that. Your own valley waits.
// Only where the game server serves the page; on the static site the button is not shown.
//   const world = createValleyWorld(game, {store, shelf})   world.watch() / world.stop() / world.on
(function(){
 window.createValleyWorld=function(game,{store,shelf=[]}){
  const Sim=window.ValleySim,$=s=>document.querySelector(s),api='/api/valley/world';
  const me=(()=>{let id=sessionStorage.getItem('valley-watcher');if(!id){id=Math.random().toString(36).slice(2,12);sessionStorage.setItem('valley-watcher',id);}return id;})();
  let on=null,n=0,lastK=0,timer=0,fails=0,bar=null,info=null,live=false;
  // is there a shared valley here at all? (not on the static site)
  // generous: on a slow phone the page is still busy building the valley when the answer comes; one more try after a failure
  const peek=()=>fetch(api+'?peek=1',{cache:'no-store',signal:AbortSignal.timeout(15000)}).then(r=>r.ok?r.json():null).catch(()=>null);
  const there=peek().then(v=>v||new Promise(r=>setTimeout(r,4000)).then(peek));
  there.then(v=>{if(!v)return;live=true;offer(v);});
  function offer(v){// a button on the first screen, next to "Become their god"
   const go=$('#veil-go');if(!go)return;const add=()=>{if(go.querySelector('.world-go')||!go.children.length)return false;const b=document.createElement('button');b.type='button';b.className='btn quiet world-go';b.textContent='Watch the shared valley';
    const s=document.createElement('small');s.className='world-note';s.textContent=`One valley everybody watches together, live. Day ${v.day}${v.watching?`, ${v.watching} watching`:''}.`;b.onclick=()=>{$('#veil').dataset.state='gone';game.begin();watch();};go.append(b,s);return true;};
   if(!add()){const o=new MutationObserver(()=>{if(add())o.disconnect();});o.observe(go,{childList:true});}}
  function guest(sim){return {sim,world:true,tick,can:()=>'watching',cast:()=>({ok:false,why:'watching'}),leave:stop};}
  function build(full,old){const sim=Sim.create({seed:1,saved:full});sim.books(shelf);
   // nothing here thinks: what people are doing comes from the server
   sim.doing=f=>f._doing||{what:f.life==='vagrant'?'sitting about':'going about the day',why:''};
   if(old)for(const f of sim.state.followers){const o=old.byId(f.id);if(o)for(const k of ['x','z','y','yaw','pose','_doing','_tx','_tz','_fx','_fz','_a'])f[k]=o[k];}
   return sim;}
  async function poll(){timer=0;if(!on)return;
   if(document.hidden){timer=setTimeout(poll,1500);return;}
   try{const r=await fetch(`${api}?full=${n}&me=${me}`,{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error(r.status);const d=await r.json();if(!on)return;fails=0;apply(d);}
   catch{fails++;}
   show();timer=setTimeout(poll,fails?Math.min(8000,1000*fails):500);}
  function apply(d){
   if(d.full){const sim=build(d.full,on.sim);n=d.n;on.sim=sim;const g=guest(sim);on.g=g;game.visit(g);document.body.classList.add('world');}
   info=d;const F=d.frame,S=on.sim.state;on.t=F.t;
   for(const k of ['faith','food','wood','stone','stage','festival','weather'])S[k]=F[k];
   if(S.society)S.society.era=F.era;
   S.buildings=F.b;S.farms=F.f;S.fires=F.fires;S.pours=F.pours;S.clouds=F.clouds;S.mists=F.mists;
   const seen=new Set();let missing=false;
   for(const [id,x,z,y,yaw,pose,fl,carry,book,up,pace,dest,doing] of F.p){const f=on.sim.byId(id);seen.add(id);if(!f){missing=true;continue;}
    f._fx=f.x;f._fz=f.z;f._tx=x;f._tz=z;f._a=0;if(Math.hypot(x-f.x,z-f.z)>12){f.x=x;f.z=z;f._fx=x;f._fz=z;}
    f.y=y;f.yaw=yaw;f.pose=pose;f.run=!!(fl&1);f.inside=!!(fl&2);f.away=!!(fl&4);f.path=fl&8?[dest||[x,z]]:null;f.held=!!(fl&16);f.drift=!!(fl&32);f.sick=fl&64?1:0;f.carry=carry||0;f.book=book||0;f.up=up||0;f.pace=pace||1;if(doing)f._doing=doing;}
   if(missing||S.followers.some(f=>!seen.has(f.id))){S.followers=S.followers.filter(f=>seen.has(f.id));if(missing)n=0;}// someone new: ask for the whole valley
   for(const e of F.events)if(e.k>lastK){lastK=e.k;if(lastK&&on.started)on.sim.events.push(e);}
   on.started=true;}
  function tick(dt){if(!on?.sim)return;const S=on.sim.state;S.t+=dt;if(on.t!==undefined&&Math.abs(on.t-S.t)>1.5)S.t=on.t;else if(on.t!==undefined)S.t+=(on.t-S.t)*Math.min(1,dt*.5);
   for(const f of S.followers){if(f._tx===undefined)continue;f._a=Math.min(1,(f._a||0)+dt/.5);f.x=f._fx+(f._tx-f._fx)*f._a;f.z=f._fz+(f._tz-f._fz)*f._a;}}
  function show(){if(!bar){bar=document.createElement('section');bar.id='world-bar';bar.innerHTML='<div><b>The shared valley</b><span></span></div><button type="button" class="btn">Leave</button>';bar.querySelector('button').onclick=stop;document.body.append(bar);}
   bar.hidden=!on;if(!on)return;const t=bar.querySelector('span'),S=on.sim?.state;
   t.textContent=fails>2?'The server is not answering. Trying again…':S?`Day ${on.sim.day()}, ${on.sim.society?.eraName?.()||''}. ${on.sim.mine().length} people. ${info?.watching||1} watching, live.`.replace(', .','.'):'Waking it up…';}
  async function watch(){if(on)return;on={};lastK=0;n=0;show();await poll();}
  function stop(){if(!on)return;clearTimeout(timer);const was=on;on=null;show();document.body.classList.remove('world');if(was.g)game.leave();}
  if(new URLSearchParams(location.search).has('world'))there.then(v=>{if(v){const go=()=>{$('#veil').dataset.state='gone';game.begin();watch();};game.allReady?go():setTimeout(function wait(){game.allReady?go():setTimeout(wait,300);},300);}});
  return {watch,stop,get on(){return !!on;},get live(){return live;},there};
 };
})();
