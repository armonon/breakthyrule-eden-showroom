'use strict';
// Fort sound: a plug-in for the fort layer (fort-layer.js) in the fort lab and the open world.
// The layer says what happened and where (ctx.onSound: shot, impact, launch, blast, crack, crash, topple) and what was
// built (ctx.onEvent). This file turns that into sound: the combat bank's recorded rifle and bullet-impact samples
// (assets/audio/combat, the same files combat-audio.js plays) where they fit, everything else synthesised in WebAudio
// (filtered noise bursts, pitched thumps, inharmonic partials for metal, a delay-feedback room instead of a convolver).
// Positions are in the layer's parent-group space, so distance and pan come from ctx.pos and ctx.yaw, not from the
// camera's world position (the open world moves that group to rebase its origin).
// The AudioContext starts on the first pointerdown/keydown/touchstart. M mutes, as does ?mute=1. Phones get fewer
// voices. ctx.lab.audio has the counts for tests (heard and played per name, dropped, culled).
(function(root){
 const SAMPLE_URL='/assets/audio/combat/',SAMPLE_GROUPS=['rifle-shot','rifle-tail','rifle-distant','stone','wood','metal','dirt'];
 // Per sound: reference distance (metres for half loudness), priority when voices run short, level.
 const KIND={shot:{ref:9,pri:2,vol:.75},impact:{ref:4,pri:1,vol:.6,gap:.02},launch:{ref:8,pri:3,vol:.7},blast:{ref:30,pri:4,vol:1},crack:{ref:10,pri:2,vol:.6},
  crash:{ref:12,pri:3,vol:.75,gap:.04},topple:{ref:90,pri:5,vol:1},build:{ref:5,pri:1,vol:.5},hurt:{ref:2,pri:4,vol:.7},swing:{ref:6,pri:1,vol:.55,gap:.05}};
 // How each material sounds: band centre and Q for its noise, the body thump, ring time, and metal partials.
 const MAT={thatch:{f:3800,q:.7,body:0,bodyF:0,ring:.06,noise:.5,hp:900},wood:{f:1100,q:2.2,body:.55,bodyF:190,ring:.12,noise:.55,hp:250},
  stone:{f:2600,q:1.4,body:.4,bodyF:95,ring:.07,noise:.8,hp:400},metal:{f:3200,q:4,body:.15,bodyF:140,ring:.55,noise:.35,hp:600,partials:[1,2.76,5.4,8.93]}};
 const mats=m=>MAT[m]||MAT.stone;
 (root.fortLabPlugins=root.fortLabPlugins||[]).push(function(ctx){
  const phone=!!ctx.phone,MAX=phone?10:24,MAX_WHOOSH=phone?2:4;
  const heard={},played={},last={},stats={heard,played,dropped:0,merged:0,culled:0,muted:0,stolen:0,samples:0,whooshes:0};
  let ac=null,master=null,mute=null,room=null,white=null,brown=null,muted=ctx.Q?.get?.('mute')==='1';
  const samples=new Map(),slots=[];for(let i=0;i<MAX;i++)slots.push({end:0,pri:0,out:null});
  const whooshes=[];
  const bump=(o,k)=>{o[k]=(o[k]||0)+1;};
  const rnd=(a,b)=>a+Math.random()*(b-a);

  /* --------------------------------------------------------------- setup */
  function noiseBuffer(seconds,brownian){
   const n=Math.floor(ac.sampleRate*seconds),b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let last=0;
   for(let i=0;i<n;i++){const w=Math.random()*2-1;if(brownian){last=(last+.02*w)/1.02;d[i]=last*3.5;}else d[i]=w;}
   return b;
  }
  function start(){
   if(ac){if(ac.state==='suspended')ac.resume().catch(()=>{});return;}
   const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return;
   try{ac=new AC({latencyHint:'interactive'});}catch{return;}
   const comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.knee.value=8;comp.ratio.value=5;comp.attack.value=.003;comp.release.value=.25;
   mute=ac.createGain();mute.gain.value=muted?0:1;master=ac.createGain();master.gain.value=.8;master.connect(comp).connect(mute).connect(ac.destination);
   // A room without a convolver: three delays feeding back through a lowpass.
   room=ac.createGain();const wet=ac.createGain();wet.gain.value=phone?.3:.42;wet.connect(master);
   for(const [t,fb] of [[.047,.42],[.071,.38],[.113,.34]]){const d=ac.createDelay(.2),f=ac.createBiquadFilter(),g=ac.createGain();d.delayTime.value=t;f.type='lowpass';f.frequency.value=2200;g.gain.value=fb;
    room.connect(d);d.connect(f).connect(g).connect(d);f.connect(wet);}
   white=noiseBuffer(2,false);brown=noiseBuffer(3,true);
   if(ac.state==='suspended')ac.resume().catch(()=>{});
   loadSamples();
  }
  async function loadSamples(){
   try{const r=await fetch(SAMPLE_URL+'manifest.json');if(!r.ok)return;const manifest=await r.json();
    await Promise.all(SAMPLE_GROUPS.map(async key=>{const names=manifest.groups?.[key]||[],list=[];
     for(const name of names){try{const f=await fetch(SAMPLE_URL+name);if(!f.ok)continue;list.push(await ac.decodeAudioData(await f.arrayBuffer()));stats.samples++;}catch{}}
     if(list.length)samples.set(key,list);}));
   }catch(error){console.warn('Fort audio: recorded samples unavailable, synthesising.',error);}
  }
  for(const type of ['pointerdown','keydown','touchstart'])root.addEventListener(type,start,{capture:true,passive:true});
  document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden)ac.suspend().catch(()=>{});else ac.resume().catch(()=>{});});
  function setMuted(on){muted=!!on;if(mute)mute.gain.setTargetAtTime(muted?0:1,ac.currentTime,.02);if(muted)for(const w of whooshes)endWhoosh(w);ctx.status?.(muted?'Sound off (M)':'Sound on');}
  root.addEventListener('keydown',e=>{if(e.code!=='KeyM'||e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;setMuted(!muted);});

  /* ------------------------------------------------------ where and voices */
  const where={d:0,pan:0};
  function locate(p){
   const pos=ctx.pos,dx=p[0]-pos.x,dy=p[1]-pos.y,dz=p[2]-pos.z,d=Math.hypot(dx,dy,dz),yaw=ctx.yaw;
   // Both hosts look along (sin yaw, cos yaw), so the right ear is (-cos yaw, sin yaw).
   const side=dx*-Math.cos(yaw)+dz*Math.sin(yaw);where.d=d;where.pan=Math.max(-1,Math.min(1,side/(d+.6)))*.85;return where;
  }
  const level=(k,d)=>k.vol*k.ref/(k.ref+d);
  // A voice: lowpass (darker with distance) -> gain -> pan -> master, plus a send to the room. Sources connect to v.in.
  function voice(name,kind,p,{scale=1,len=1,send=.25,travel=true}={}){
   bump(heard,name);
   if(!ac||ac.state!=='running')return null;
   if(muted){stats.muted++;return null;}
   const at=locate(p||[ctx.pos.x,ctx.pos.y,ctx.pos.z]),g=level(kind,at.d)*scale;
   if(g<.008){stats.culled++;return null;}
   const now=ac.currentTime;
   // Debris breaking up all at once is one sound, not thirty.
   if(kind.gap&&now-(last[name]??-1)<kind.gap){stats.merged++;return null;}last[name]=now;let slot=null,weakest=null;
   for(const s of slots){if(s.end<=now){slot=s;break;}if(!weakest||s.pri<weakest.pri||(s.pri===weakest.pri&&s.end<weakest.end))weakest=s;}
   if(!slot){if(weakest.pri>kind.pri){stats.dropped++;return null;}
    try{weakest.out.gain.cancelScheduledValues(now);weakest.out.gain.setTargetAtTime(0,now,.015);}catch{}slot=weakest;stats.stolen++;}
   const t=now+.005+(travel&&at.d>15?at.d/343:0);
   const lp=ac.createBiquadFilter(),out=ac.createGain(),pan=ac.createStereoPanner();
   lp.type='lowpass';lp.frequency.value=Math.max(450,18000/(1+at.d*.05));out.gain.value=g;pan.pan.value=at.pan;
   lp.connect(out).connect(pan).connect(master);
   const sendAmt=Math.min(.9,send*(1+at.d/40));if(sendAmt>.01){const s=ac.createGain();s.gain.value=sendAmt;pan.connect(s).connect(room);}
   slot.end=t+len;slot.pri=kind.pri;slot.out=out;bump(played,name);
   // Let the graph go once everything has rung out.
   const stopAt=t+len+.3;setTimeout(()=>{try{pan.disconnect();}catch{}},(stopAt-now)*1000+200);
   return {t,in:lp,d:at.d};
  }
  function env(g,at,peak,attack,decay){g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(peak,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+attack+decay);}
  // Filtered noise: type/f/q, optional sweep to f2, envelope attack/decay.
  function noise(v,{at=0,gain=1,attack=.002,decay=.1,type='bandpass',f=1000,q=1,f2=0,buf=white}){
   const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),g=ac.createGain(),t=v.t+at,len=attack+decay+.05;
   s.buffer=buf;fl.type=type;fl.frequency.setValueAtTime(f,t);if(f2)fl.frequency.exponentialRampToValueAtTime(f2,t+attack+decay);fl.Q.value=q;
   env(g,t,gain,attack,decay);s.loop=true;s.connect(fl).connect(g).connect(v.in);s.start(t,Math.random()*buf.duration*.9);s.stop(t+len);
  }
  function tone(v,{at=0,gain=1,attack=.002,decay=.15,f=100,f2=0,type='sine'}){
   const o=ac.createOscillator(),g=ac.createGain(),t=v.t+at;o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+attack+decay);
   env(g,t,gain,attack,decay);o.connect(g).connect(v.in);o.start(t);o.stop(t+attack+decay+.05);
  }
  function sample(v,key,{at=0,gain=1,rate=1}={}){
   const list=samples.get(key);if(!list)return false;const s=ac.createBufferSource(),g=ac.createGain();
   s.buffer=list[Math.floor(Math.random()*list.length)];s.playbackRate.value=rate*rnd(.95,1.05);g.gain.value=gain;s.connect(g).connect(v.in);s.start(v.t+at);return true;
  }

  /* -------------------------------------------------------- the sounds */
  // One knock on a material: the core of impacts, placing, repairs and crashes.
  function knock(v,mat,{at=0,gain=1,heavy=0}){
   const m=mats(mat);
   noise(v,{at,gain:gain*m.noise,decay:m.ring*(1+heavy),f:m.f*(1-heavy*.35)*rnd(.9,1.1),q:m.q});
   if(m.body)tone(v,{at,gain:gain*m.body*(1+heavy),decay:.08+heavy*.12,f:m.bodyF*(1-heavy*.3)*rnd(.92,1.08),f2:m.bodyF*.55});
   if(m.partials&&!(phone&&heavy<.2)){const base=rnd(380,460)*(1-heavy*.3);for(let i=0;i<(phone?2:m.partials.length);i++)tone(v,{at,gain:gain*.22/(i+1),decay:m.ring*(1.2-i*.2)*(1+heavy),f:base*m.partials[i],type:'sine'});}
   if(mat==='thatch')noise(v,{at:at+.01,gain:gain*.35,attack:.01,decay:.16,type:'highpass',f:m.hp});
  }
  // Rubble settling: a run of small knocks.
  function crumble(v,mat,n,spread,gain){for(let i=0;i<n;i++)knock(v,mat,{at:Math.pow(Math.random(),1.6)*spread,gain:gain*rnd(.25,.7),heavy:rnd(0,.3)});}

  const sounds={
   shot(p){
    const v=voice('shot',KIND.shot,p,{len:.9,send:.3});if(!v)return;
    const far=v.d>40;
    if(sample(v,far?'rifle-distant':'rifle-shot',{gain:.9})){if(!far)sample(v,'rifle-tail',{at:.07,gain:.2});return;}
    noise(v,{gain:far?.5:1,decay:far?.18:.07,type:'highpass',f:far?500:1400,q:.5});
    noise(v,{gain:.7,decay:.22,type:'lowpass',f:900,f2:200,buf:brown});tone(v,{gain:.5,decay:.1,f:150,f2:55});
   },
   impact(p,o={}){
    const mat=o.mat||'stone',v=voice('impact',KIND.impact,p,{len:mats(mat).ring+.3,send:.15,scale:o.strike?1.3:1});if(!v)return;
    const recorded=!o.strike&&mat!=='thatch'&&sample(v,samples.has(mat)?mat:'dirt',{gain:.8,rate:mat==='metal'?1:rnd(.9,1.1)});
    knock(v,mat,{gain:recorded?.45:1,heavy:o.strike?.6:0});
    if(o.broke)crumble(v,mat,phone?2:4,.25,.6);
   },
   launch(p,o={}){
    const v=voice('launch',KIND.launch,p,{len:.8,send:.25});
    if(v){tone(v,{gain:.8,decay:.18,f:110,f2:45});noise(v,{gain:.8,attack:.01,decay:.5,type:'bandpass',f:700,f2:2400,q:.8});noise(v,{gain:.5,decay:.08,type:'highpass',f:2000});}
    if(o.rocket)startWhoosh(o.rocket);
   },
   blast(p,o={}){
    const r=o.r||1,big=Math.min(2.2,r),v=voice('blast',KIND.blast,p,{scale:.7+big*.3,len:2.6,send:.5});if(!v)return;
    noise(v,{gain:1,decay:.12,type:'highpass',f:900,q:.4});
    tone(v,{gain:1.1,attack:.004,decay:.9+big*.3,f:90/big+20,f2:26});
    noise(v,{gain:1.2,attack:.01,decay:1.2+big*.5,type:'lowpass',f:1200,f2:90,buf:brown});
    if(!phone)noise(v,{at:.05,gain:.35,attack:.05,decay:1.5,type:'bandpass',f:500,f2:180,q:.6});
    if(v.d<30)crumble(v,'stone',phone?3:7,1.1,.35);
   },
   crack(p,o={}){
    const n=o.cells||1,v=voice('crack',KIND.crack,p,{scale:Math.min(1.4,.6+Math.log10(1+n)*.4),len:.9,send:.3});if(!v)return;
    for(let i=0;i<(phone?3:6);i++)noise(v,{at:i*rnd(.04,.09),gain:rnd(.4,.9),decay:.025,f:rnd(1500,4000),q:3});
    tone(v,{at:.02,gain:.35,attack:.12,decay:.5,f:rnd(60,80),f2:40,type:'triangle'});
   },
   crash(p,o={}){
    const mat=o.mat||'stone',n=o.cells||1,speed=Math.max(2,o.speed||0),size=Math.log10(1+n),m=mats(mat);
    const v=voice('crash',KIND.crash,p,{scale:Math.min(1.6,(.35+size*.45)*Math.min(1.4,.6+speed*.06)),len:1.2+size*.5+(mat==='metal'?.6:0),send:.35});if(!v)return;
    const heavy=mat==='stone'||mat==='metal';
    noise(v,{gain:heavy?1:.6,attack:.004,decay:.3+size*.35,type:'lowpass',f:heavy?700:1400,f2:120,buf:brown});
    tone(v,{gain:mat==='thatch'?.25:.6,decay:.2+size*.15,f:(m.bodyF||120)*.7,f2:35});
    knock(v,mat,{gain:.8,heavy:.5});
    crumble(v,mat,Math.min(phone?3:9,2+Math.round(n/6)),.25+size*.35,.7);
   },
   // The player hurt: a dull thud close by (nothing spoken), harder for bigger blows.
   hurt(p,o={}){
    const a=Math.min(1,(o.amount||10)/60),v=voice('hurt',KIND.hurt,p,{len:.5,send:.05,scale:.6+a*.6});if(!v)return;
    tone(v,{gain:.9,decay:.18+a*.15,f:95,f2:40});noise(v,{gain:.5+a*.4,decay:.12,type:'lowpass',f:600,f2:150,buf:brown});
   },
   // Siege attackers: an axe or ram swinging at someone, an attacker shot, one going down, a charge being set.
   'siege-swing'(p,o={}){const v=voice('swing',KIND.swing,p,{len:.4,send:.15});if(!v)return;noise(v,{gain:.6,attack:.02,decay:.12,type:'bandpass',f:900,f2:300,q:1.2});if(o.kind==='ram')tone(v,{at:.1,gain:.6,decay:.2,f:80,f2:40});},
   'siege-hit'(p){const v=voice('swing',KIND.swing,p,{len:.3,send:.1});if(!v)return;tone(v,{gain:.45,decay:.09,f:140,f2:70});noise(v,{gain:.35,decay:.06,type:'lowpass',f:900});},
   'siege-kill'(p){const v=voice('swing',KIND.swing,p,{len:.7,send:.2});if(!v)return;tone(v,{gain:.6,decay:.3,f:90,f2:45});crumble(v,'wood',2,.3,.4);},
   'siege-plant'(p){const v=voice('swing',KIND.swing,p,{len:.5,send:.15});if(!v)return;for(let i=0;i<3;i++)tone(v,{at:i*.12,gain:.25,decay:.04,f:1800,type:'square'});},
   topple(p,o={}){
    const h=o.h||10,v=voice('topple',KIND.topple,p,{scale:Math.min(1.4,.7+h/40),len:6.5,send:.55});if(!v)return;
    noise(v,{gain:1.2,attack:.3,decay:5,type:'lowpass',f:380,f2:70,buf:brown});
    tone(v,{gain:.8,attack:.4,decay:4.5,f:48,f2:24});
    noise(v,{at:.1,gain:.5,attack:.6,decay:3.5,type:'bandpass',f:900,f2:300,q:.5});
    for(let i=0;i<(phone?4:10);i++){const at=.2+Math.pow(Math.random(),.8)*4.2;knock(v,'stone',{at,gain:rnd(.3,.7),heavy:rnd(.3,.8)});}
   },
  };
  // Building: what was placed, mended, upgraded, removed or swung open.
  const matOf=e=>e.add?.[0]?.[2]||e.set?.[0]?.[2]||e.debris?.[0]?.mat||'wood';
  function build(e){
   const t=e.t,mat=matOf(e);
   if(t==='place'||t==='fill'||t==='fillNear'){const v=voice('place',KIND.build,e.origin,{len:.6,send:.15});if(!v)return;knock(v,mat,{gain:.9,heavy:.35});
    if(mat==='stone')noise(v,{at:.03,gain:.35,attack:.02,decay:.18,type:'bandpass',f:1800,f2:900,q:1});
    else if(mat==='thatch')noise(v,{gain:.5,attack:.03,decay:.25,type:'highpass',f:1500});
    else if(mat==='metal')knock(v,'metal',{at:.09,gain:.4});return;}
   if(t==='repair'){const v=voice('repair',KIND.build,e.origin,{len:.6,send:.15});if(!v)return;for(let i=0;i<3;i++)knock(v,mat==='thatch'?'wood':mat,{at:i*.13,gain:i===2?1:.6});return;}
   if(t==='upgrade'){const v=voice('upgrade',KIND.build,e.origin,{len:.9,send:.2});if(!v)return;knock(v,mat,{gain:.8,heavy:.2});tone(v,{at:.05,gain:.25,attack:.05,decay:.4,f:330,f2:660,type:'triangle'});knock(v,mat,{at:.3,gain:.7});return;}
   if(t==='remove'){const v=voice('remove',KIND.build,e.origin,{len:.7,send:.2});if(!v)return;knock(v,mat,{gain:.7,heavy:.6});crumble(v,mat,phone?2:4,.3,.5);return;}
   if(t==='toggle'){const v=voice('toggle',KIND.build,e.origin,{len:1,send:.2});if(!v)return;const open=(e.set?.[0]?.[9]&1)===1;
    // A gate: a creak that rises when it opens and falls when it shuts, then the latch.
    noise(v,{gain:.45,attack:.08,decay:.55,type:'bandpass',f:open?420:900,f2:open?900:380,q:9});
    if(mat==='metal')tone(v,{gain:.15,attack:.05,decay:.5,f:open?180:260,f2:open?260:170,type:'sawtooth'});
    knock(v,mat,{at:.62,gain:.8,heavy:.4});}
  }

  /* ------------------------------------------------------ rocket whoosh */
  function startWhoosh(rocket){
   if(!ac||ac.state!=='running'||muted||whooshes.length>=MAX_WHOOSH)return;
   const s=ac.createBufferSource(),bp=ac.createBiquadFilter(),g=ac.createGain(),pan=ac.createStereoPanner();
   s.buffer=white;s.loop=true;bp.type='bandpass';bp.Q.value=1.4;bp.frequency.value=1400;g.gain.value=0;
   s.connect(bp).connect(g).connect(pan).connect(master);s.start(ac.currentTime,Math.random()*1.5);
   whooshes.push({rocket,s,bp,g,pan,done:false});stats.whooshes++;
  }
  function endWhoosh(w){if(w.done)return;w.done=true;const t=ac.currentTime;w.g.gain.cancelScheduledValues(t);w.g.gain.setTargetAtTime(0,t,.03);try{w.s.stop(t+.2);}catch{}w.s.onended=()=>{try{w.pan.disconnect();}catch{}};}
  ctx.onDraw?.(()=>{
   if(!whooshes.length)return;const t=ac.currentTime;
   for(let i=whooshes.length-1;i>=0;i--){const w=whooshes[i];
    if(w.done||!ctx.rockets.includes(w.rocket)){endWhoosh(w);whooshes.splice(i,1);continue;}
    const at=locate(w.rocket.p),k=KIND.launch,g=.5*level(k,at.d)*Math.min(1,w.rocket.age*6);
    w.g.gain.setTargetAtTime(g,t,.03);w.pan.pan.setTargetAtTime(at.pan,t,.03);w.bp.frequency.setTargetAtTime(Math.max(500,2600/(1+at.d*.05)),t,.05);}
  });

  /* ---------------------------------------------------------- listeners */
  ctx.onSound(function(name,p,o){const fn=sounds[name];if(fn)fn(p,o);else bump(heard,name);});
  ctx.onEvent?.(function(e){if(e&&e.ok&&e.origin&&/^(place|fill|fillNear|repair|upgrade|remove|toggle)$/.test(e.t))build(e);});

  const api={stats,heard,played,
   get state(){return ac?ac.state:'waiting for a gesture';},get muted(){return muted;},set muted(v){setMuted(v);},
   get active(){if(!ac)return 0;let n=0;for(const s of slots)if(s.end>ac.currentTime)n++;return n;},
   get voices(){return MAX;},get whooshing(){return whooshes.length;},
   start,toggle(){setMuted(!muted);return muted;},
   inspect(){return {state:api.state,muted,active:api.active,voices:MAX,whooshing:whooshes.length,samples:stats.samples,heard:{...heard},played:{...played},dropped:stats.dropped,merged:stats.merged,culled:stats.culled,stolen:stats.stolen,mutedSkips:stats.muted,whooshes:stats.whooshes};}};
  if(ctx.lab)ctx.lab.audio=api;
  ctx.audio=api;
 });
})(typeof window!=='undefined'?window:globalThis);
