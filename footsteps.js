'use strict';
// Footsteps and landings, synthesised with Web Audio (no audio files): grass is a soft low brush, stone a crisp tap,
// brick a tap with more grit; a landing is a low thud plus a short burst of the surface. Shares the garden sound
// toggle's setting (localStorage 'eden-effects-muted', button #garden-effects).
(function(root){
 root.createFootsteps=function(){
  let context=null,noise=null,lastStep=0,disposed=false;
  const muted=()=>{try{return localStorage.getItem('eden-effects-muted')==='1';}catch{return false;}};
  function ready(){
   if(disposed||muted())return null;
   try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return null;context ||= new Audio();if(context.state==='suspended')context.resume().catch(()=>{});}catch{return null;}
   if(context.state!=='running')return null;
   loadSamples(context);
   if(!noise){noise=context.createBuffer(1,Math.ceil(context.sampleRate*.4),context.sampleRate);const d=noise.getChannelData(0);let seed=12345;for(let i=0;i<d.length;i++){seed=(seed*1664525+1013904223)>>>0;d[i]=seed/2147483648-1;}}
   return context;
  }
  // Unlocking needs a real user gesture.
  const unlock=event=>{if(event.isTrusted)ready();};
  document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true);
  // Through the room's acoustics (eden-acoustics.js) when present: steps echo in halls, not on the lawn.
  const out=ac=>window.edenAcoustics?.input(ac)||ac.destination;
  // Recorded takes (assets/audio/sfx: step-grass, step-stone, step-wood, land-hard, slide) once they have loaded;
  // until then, and for anything missing, the synthesised sound below.
  const GROUPS={grass:'step-grass',stone:'step-stone',brick:'step-stone',wood:'step-wood'},samples={},lastTake={};let fetching=false;
  function loadSamples(ac){
   if(fetching)return;fetching=true;const url='/assets/audio/sfx/';
   (async()=>{const r=await fetch(url+'manifest.json',{cache:'no-cache'});if(!r.ok)return;const groups=(await r.json()).groups||{};
    for(const g of ['step-grass','step-stone','step-wood','land-hard','slide','cloth-move','breath-heavy'])for(const name of groups[g]||[]){try{const f=await fetch(url+name);if(f.ok)(samples[g]??=[]).push(await ac.decodeAudioData(await f.arrayBuffer()));}catch{}}})().catch(()=>{});
  }
  function sample(ac,group,level,when=ac.currentTime){
   const list=samples[group];if(!list?.length)return false;let i=Math.random()*list.length|0;if(list.length>1&&i===lastTake[group])i=(i+1)%list.length;lastTake[group]=i;
   const src=ac.createBufferSource(),gain=ac.createGain();src.buffer=list[i];src.playbackRate.value=.94+Math.random()*.12;gain.gain.value=level;src.connect(gain);gain.connect(out(ac));src.start(when);return true;
  }
  const SURFACES={
   grass:{freq:900,q:.7,decay:.11,gain:.07,type:'lowpass',click:0},
   stone:{freq:2600,q:1.1,decay:.055,gain:.09,type:'bandpass',click:.05},
   brick:{freq:1700,q:.9,decay:.075,gain:.1,type:'bandpass',click:.035},
   wood:{freq:520,q:1.4,decay:.09,gain:.1,type:'bandpass',click:.06}
  };
  function burst(ac,surface,when,level,length=1){
   const s=SURFACES[surface]||SURFACES.grass,src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();
   src.buffer=noise;src.playbackRate.value=.85+Math.random()*.3;filter.type=s.type;filter.frequency.value=s.freq*(.9+Math.random()*.2);filter.Q.value=s.q;
   const peak=s.gain*level,decay=s.decay*length;gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(peak,when+.006);gain.gain.exponentialRampToValueAtTime(.0005,when+decay);
   src.connect(filter);filter.connect(gain);gain.connect(out(ac));src.start(when,Math.random()*.25,decay+.05);
   if(s.click){const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=s.freq*.55;g.gain.setValueAtTime(s.click*level,when);g.gain.exponentialRampToValueAtTime(.0001,when+.025);o.connect(g);g.connect(out(ac));o.start(when);o.stop(when+.03);}
  }
  // Cloth and kit: a short filtered rustle of the clothes, and with a weapon slung a couple of dull metal ticks.
  function rustle(ac,when,level){
   if(sample(ac,'cloth-move',.12*level,when))return;
   const src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();src.buffer=noise;f.type='bandpass';f.frequency.value=2400+Math.random()*900;f.Q.value=.6;
   g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(.035*level,when+.02);g.gain.exponentialRampToValueAtTime(.0003,when+.14);src.connect(f).connect(g).connect(out(ac));src.start(when,Math.random()*.2,.18);
  }
  function rattle(ac,when,level){
   for(let i=0;i<2;i++){const t=when+i*(.03+Math.random()*.03),o=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter();o.type='square';o.frequency.value=1700+Math.random()*1300;f.type='bandpass';f.frequency.value=3200;f.Q.value=4;
    g.gain.setValueAtTime(.012*level,t);g.gain.exponentialRampToValueAtTime(.0001,t+.03);o.connect(f).connect(g).connect(out(ac));o.start(t);o.stop(t+.035);}
  }
  // Wind past the ears: a long noise loop through a band-pass that opens and rises with speed (running, sliding,
  // falling). Below a jog it is silent.
  let wind=null,windNoise=null,sprintFor=0,blownAt=-9,lastMotion=0,kit=false;
  function windLoop(ac){
   if(wind)return wind;
   if(!windNoise){const n=Math.ceil(ac.sampleRate*3);windNoise=ac.createBuffer(1,n,ac.sampleRate);const d=windNoise.getChannelData(0);let seed=777,b=0;for(let i=0;i<n;i++){seed=(seed*1664525+1013904223)>>>0;b=b*.97+(seed/2147483648-1)*.03;d[i]=b*6;}
    const fade=Math.ceil(ac.sampleRate*.05);for(let i=0;i<fade;i++){const k=i/fade;d[i]*=k;d[n-1-i]*=k;}}
   const src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();src.buffer=windNoise;src.loop=true;f.type='bandpass';f.Q.value=.5;f.frequency.value=300;g.gain.value=0;
   src.connect(f).connect(g).connect(ac.destination);src.start();return wind={src,f,g};
  }
  return {
   // speed in m/s: louder and brighter when running.
   // The engine itself, made ahead of the first gesture (it stays asleep until then): making one costs up to 0.15 s.
   prime(){ready();},
   step(surface,speed=3.4){const ac=ready();if(!ac)return;const t=ac.currentTime;if(t-lastStep<.16)return;lastStep=t;
    // At a run the clothes and the kit move with every stride.
    if(speed>4.8){const k=Math.min(1,(speed-4.8)/3);rustle(ac,t+.01,.6+k);if(kit)rattle(ac,t+.02,.5+k);}
    if(sample(ac,GROUPS[surface]||'step-grass',Math.min(.7,.22+speed*.05)))return;burst(ac,surface,t,Math.min(1.4,.55+speed*.12));},
   // Every frame from the game: speed in m/s on the ground, fall speed (m/s, positive down), momentum 0..1.
   motion({speed=0,fall=0,momentum=0,sprinting=false,armed=false,dt=.016}={}){
    kit=!!armed;const ac=ready();
    if(!ac){if(wind){wind.g.gain.value=0;}return;}
    const t=ac.currentTime,w=windLoop(ac),v=Math.hypot(speed,Math.max(0,fall)*1.2),k=Math.max(0,Math.min(1,(v-4.2)/8));
    const level=k*k*(.09+.05*momentum),freq=320+k*1300+momentum*250;
    w.g.gain.setTargetAtTime(document.hidden?0:level,t,.12);w.f.frequency.setTargetAtTime(freq,t,.2);
    // A long sprint leaves you blowing: a breath or two once you stop, more the longer you ran.
    if(sprinting)sprintFor+=dt;else{if(sprintFor>4&&t-blownAt>8){blownAt=t;const n=sprintFor>9?2:1;for(let i=0;i<n;i++)sample(ac,'breath-heavy',.12+Math.min(.12,sprintFor*.008),t+.25+i*1.6);}sprintFor=Math.max(0,sprintFor-dt*2);}
    lastMotion=t;
   },
   // A body moving fast through the air: vaults, rolls, flips. k 0..1.
   whoosh(k=.6){const ac=ready();if(!ac)return;const t=ac.currentTime,src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),d=.32+k*.12;
    src.buffer=noise;src.loop=true;f.type='bandpass';f.Q.value=1.4;f.frequency.setValueAtTime(380,t);f.frequency.exponentialRampToValueAtTime(1500+k*900,t+d*.45);f.frequency.exponentialRampToValueAtTime(420,t+d);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.05+.07*k,t+d*.4);g.gain.exponentialRampToValueAtTime(.0001,t+d);src.connect(f).connect(g).connect(out(ac));src.start(t);src.stop(t+d+.05);rustle(ac,t+.03,1);},
   // strength 0..1 from the fall.
   land(surface,strength=.5){
    const ac=ready();if(!ac)return;rustle(ac,ac.currentTime+.015,.8+strength);if(kit)rattle(ac,ac.currentTime+.03,.7+strength);if(sample(ac,'land-hard',.3+strength*.5)){lastStep=ac.currentTime;return;}const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();
    o.type='sine';o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(42,t+.16);
    g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.32*strength+.08,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.22);
    o.connect(g);g.connect(out(ac));o.start(t);o.stop(t+.25);burst(ac,surface,t,.9+strength,1.6);lastStep=t;
   },
   // Slides scrape the surface for their whole length.
   slide(surface,duration=.7){const ac=ready();if(!ac)return;if(sample(ac,'slide',.45))return;burst(ac,surface,ac.currentTime,1.1,duration/.08);},
   dispose(){if(disposed)return;disposed=true;try{wind?.src.stop();}catch{}wind=null;document.removeEventListener('pointerdown',unlock,true);document.removeEventListener('keydown',unlock,true);context?.close().catch(()=>{});context=null;noise=null;}
  };
 };
})(window);
