'use strict';
/*
 * The generated sound library (assets/audio/sfx, made by tools/audio/elevenlabs.mjs) for everything that is not a
 * positioned combat sound (those go through combat.js: window.btrSfx). window.btrSound plays a group by name, loading
 * its takes the first time; this file also hooks the library to the game by watching it:
 *  ambience    a looping bed per place (the garden, the night district, other worlds) and now and then a far-off
 *              one-shot that suits it (a crow, a bell, a howl, a siren, thunder).
 *  movement    jumps, climbs, wall-runs, rolls, bars and ropes, a scream on a long fall, effort grunts.
 *  body        a heartbeat and hard breathing when badly hurt.
 *  interface   clicks on buttons, Escape, the story's milestones, money spent.
 *  vintage 80s the vice-* groups: far-off city life, tape and synth between places, arcade blips, cash.
 * Follows the garden's sound toggle (localStorage 'eden-effects-muted'). ?sfx=0 switches this file off.
 */
(function(root){
 const URL='/assets/audio/sfx/',off=new URLSearchParams(root.location?.search||'').get('sfx')==='0';
 let ctx=null,master=null,manifest=null,loadingManifest=null,bed=null;
 const groups=new Map(),lastTake={},lastAt={};
 const muted=()=>{try{return localStorage.getItem('eden-effects-muted')==='1';}catch{return false;}};
 const pick=a=>a[Math.random()*a.length|0],rand=(a,b)=>a+Math.random()*(b-a);
 function audio(){
  if(ctx||off)return ctx;
  try{const A=root.AudioContext||root.webkitAudioContext;if(!A)return null;ctx=new A();master=ctx.createGain();master.gain.value=1;master.connect(ctx.destination);}catch{return null;}
  return ctx;
 }
 const unlock=e=>{if(!e.isTrusted)return;const c=audio();if(c?.state==='suspended')c.resume().catch(()=>{});};
 if(!off){document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true);}
 function load(key){
  if(groups.has(key))return groups.get(key);
  const p=(async()=>{
   manifest??=await (loadingManifest??=fetch(URL+'manifest.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{groups:{}}).then(m=>m.groups||{}));
   const out=[];for(const name of manifest[key]||[]){try{const r=await fetch(URL+name);if(r.ok)out.push(await ctx.decodeAudioData(await r.arrayBuffer()));}catch{}}return out;
  })().catch(()=>[]);
  groups.set(key,p);return p;
 }
 // play('jump',{gain,rate,delay,cool}): cool = seconds before the same group may play again.
 function play(key,{gain=.4,rate=1,delay=0,cool=0}={}){
  const c=audio();if(!c||c.state!=='running'||muted()||document.hidden)return false;
  const t=c.currentTime;if(cool&&t-(lastAt[key]??-1e9)<cool)return false;lastAt[key]=t;
  load(key).then(list=>{if(!list.length)return;let i=Math.random()*list.length|0;if(list.length>1&&i===lastTake[key])i=(i+1)%list.length;lastTake[key]=i;
   const src=c.createBufferSource(),g=c.createGain();src.buffer=list[i];src.playbackRate.value=rate*(.96+Math.random()*.08);g.gain.value=gain;src.connect(g).connect(master);src.onended=()=>{src.disconnect();g.disconnect();};src.start(c.currentTime+delay);});
  return true;
 }
 // One looping bed at a time, cross-faded.
 function ambience(key,gain=.2){
  const c=audio();if(!c||c.state!=='running')return;if(muted())key=null;
  if(bed?.key===key)return;
  if(bed){const old=bed;old.gain.gain.setTargetAtTime(0,c.currentTime,.8);setTimeout(()=>{try{old.src?.stop();}catch{}old.gain.disconnect();},4000);}
  bed=null;if(!key)return;
  const mine=bed={key,gain:c.createGain(),src:null};mine.gain.gain.value=0;mine.gain.connect(master);
  load(key).then(list=>{if(bed!==mine||!list.length)return;const src=c.createBufferSource();src.buffer=pick(list);src.loop=true;src.connect(mine.gain);src.start();mine.src=src;mine.gain.gain.setTargetAtTime(gain,c.currentTime,1.5);});
 }
 root.btrSound={play,ambience,inspect:()=>({off,audio:ctx?.state||null,bed:bed?.key||null,loaded:[...groups.keys()]})};
 if(off)return;

 // ---- the hooks
 const FAR={
  eden:[['crow',.12],['wind-gust',.14],['church-bell',.1],['holy-light',.08],['vice-palm-wind',.1],['vice-seagulls',.07]],
  arena:[['wolf-howl',.14],['dog-bark',.1],['siren',.1],['wind-gust',.16],['crow',.1],['thunder',.16],['helicopter',.1],['car-pass',.1],['zombie-horde',.12],['cult-bell',.12],['cult-drum',.1],['ghost-whisper',.1],
   // the vintage 80s set: a city that is still awake somewhere
   ['vice-police-siren',.1],['vice-chopper',.1],['vice-muscle-car',.12],['vice-motorbike',.1],['vice-car-horn',.08],['vice-car-skid',.1],['vice-car-crash',.1],['vice-car-alarm',.08],['vice-car-door',.08],['vice-police-radio',.09],['vice-police-megaphone',.09],['vice-boombox',.08],['vice-radio-tune',.08],['vice-radio-jingle',.07],['vice-payphone',.08],['vice-neon-buzz',.08],['vice-crowd-disco',.07],['vice-speedboat',.07]],
  world:[['ghost-whisper',.14],['cult-bell',.12],['demon-growl',.1],['wind-gust',.1],['vice-tv-static',.08],['vice-vhs',.09],['vice-synth-pad',.1],['vice-typewriter',.07],['vice-radio-static',.07]]
 };
 const MOVE={wallrun:['wall-run',.4],climb:['climb-grab',.4],scramble:['climb-grab',.4],hang:['climb-grab',.35],bar:['rope-swing',.3],rope:['rope-swing',.35],pipe:['ladder-step',.4],roll:['roll',.4],dive:['roll',.4],vault:['jump',.4],slide:['cloth-move',.3]};
 let place=null,strip=false,nextFar=0,state='ground',airAt=0,screamed=false,beatAt=0,breathAt=0;
 function tick(){
  const S=root.breakThyRuleShowroom;if(!S||document.getElementById('loading')?.hidden!==true)return;
  const c=audio();if(!c||c.state!=='running')return;const t=c.currentTime;
  let arena=false,world='eden',hurt=0,move=null,voice='m';
  try{const b=S.battle?.();arena=!!b?.active?.();hurt=arena?b.lowHealth?.()||0:0;world=S.worlds?.()?.world?.()||'eden';move=S._player?.().movement?.state?.()||null;voice=root.btrPlayerVoice?.()||'m';}catch{}
  // The place.
  const now=arena?'arena':world==='eden'?'eden':'world';
  // Changing place: a tape clunk between worlds, a synth rise into the arena; the arena's bed is the night city or the 80s strip.
  if(now!==place){if(place)play(now==='arena'?'vice-synth-rise':now==='world'?'vice-vhs':'vice-cassette',{gain:.28});if(now==='arena')strip=Math.random()<.5;place=now;nextFar=t+rand(12,25);}
  ambience(now==='arena'?(strip?'vice-amb-strip':'amb-night-city'):now==='eden'?'amb-garden':'amb-cave',now==='eden'?.14:.2);
  if(t>nextFar){nextFar=t+rand(22,50);const [key,gain]=pick(FAR[now]);play(key,{gain});}
  // The body in motion.
  if(move&&move!==state){
   const m=MOVE[move];
   if(m){play(m[0],{gain:m[1],cool:.5});if(['climb','scramble','vault','wallrun'].includes(move)&&Math.random()<.5)play('grunt-effort-'+voice,{gain:.3,cool:1.5});}
   else if(move==='air'&&(state==='ground'||state==='crouch')){airAt=t;screamed=false;play('jump',{gain:.3,cool:.3});if(Math.random()<.25)play('grunt-effort-'+voice,{gain:.25,cool:2});}
   state=move;
  }
  if(move==='air'&&!screamed&&t-airAt>1.7){screamed=true;play('scream-fall',{gain:.4});}
  // Badly hurt.
  if(hurt>.45){if(t>beatAt){beatAt=t+2.9;play('heartbeat',{gain:.25+hurt*.3});}if(hurt>.7&&t>breathAt){breathAt=t+6;play('breath-heavy',{gain:.3});}}
 }
 setInterval(tick,200);
 // The interface.
 document.addEventListener('click',e=>{if(!e.isTrusted||document.pointerLockElement)return;if(e.target.closest?.('button,[role=button],a,summary,select,input[type=checkbox]'))play('ui-click',{gain:.18,cool:.05});},true);
 document.addEventListener('keydown',e=>{if(e.isTrusted&&e.key==='Escape')play('ui-close',{gain:.16,cool:.3});},true);
 document.addEventListener('change',e=>{if(e.isTrusted&&e.target.matches?.('select,input[type=range],input[type=checkbox],input[type=radio]'))play('vice-arcade-blip',{gain:.14,cool:.08});},true);
 const late=()=>{
  root.edenStory?.on?.(m=>{if(typeof m==='string'&&m!=='sync'&&m!=='reset'){play('quest-complete',{gain:.35});play('holy-choir',{gain:.2,delay:.4});play('vice-stinger-mission',{gain:.25,delay:1.4});}});
  root.EdenWallet?.onChange?.((cash,n)=>{if(n<0){play('coin',{gain:.3});play('vice-cash-count',{gain:.2,delay:.1,cool:2});}else if(n>0)play('vice-arcade-coin',{gain:.22,cool:1});});
 };
 if(document.readyState==='complete')late();else root.addEventListener('load',late);
})(window);
