'use strict';
// Fist fighting for the garden: first-person fists, health, blocking and combos for the visitor;
// a goofy fight brain for the Violet Trickster (he hits back, tackles, laughs and breakdances);
// ragdoll knockouts; and hooks so visitors can trade punches through the shared room.
window.createFistCombat=function({T,scene,camera,residents,jesterId='violet-trickster',reduced=false,stage,getPlayer,blocked=()=>false,groundHeight=()=>0,knockPlayer=()=>{},canAct=()=>true,requestDraw=()=>{},hitStop=()=>{},turnTo=()=>{},museum=null}){
 const now=()=>performance.now()/1000,rand=(a,b)=>a+Math.random()*(b-a),pick=list=>list[Math.floor(Math.random()*list.length)];
 const clamp=T.MathUtils.clamp,tmp=new T.Vector3(),tmp2=new T.Vector3();
 // Timings, reach, damage and feel come from the shared melee core (melee-core.js); these are its fallback.
 const M=window.EdenMelee;
 const fromCore=(id,fallback)=>{const m=M?.move(id);return m?{damage:m.damage,impact:m.windup,recover:m.recover,reach:m.reach,power:m.force,tier:m.tier,label:m.label,stamina:m.stamina,move:id}:fallback;};
 const PUNCHES={
  jab:fromCore('jab',{damage:8,impact:.1,recover:.26,reach:1.75,power:1.6,tier:'light',label:'JAB',stamina:10}),
  cross:fromCore('cross',{damage:12,impact:.13,recover:.34,reach:1.8,power:2.2,tier:'light',label:'CROSS',stamina:14}),
  power:fromCore('haymaker',{damage:22,impact:.25,recover:.62,reach:1.9,power:4,tier:'heavy',label:'HAYMAKER',stamina:28})
 };
 // The bout's three rounds: how long he winds up, how he fights, and what he hits for. Outside the ring he is round 0.
 const ROUNDS=[
  {wind:.6,gap:[.55,1.2],hurt:1,guard:.2,tackle:.5,combo:0,feint:0,vanish:0},
  {wind:.74,gap:[.7,1.25],hurt:.62,guard:.14,tackle:0,combo:0,feint:0,vanish:0},
  {wind:.58,gap:[.5,1],hurt:1,guard:.24,tackle:.45,combo:.5,feint:0,vanish:0},
  {wind:.46,gap:[.4,.85],hurt:1.15,guard:.3,tackle:.4,combo:.6,feint:.25,vanish:.55}
 ];
 const LINES={
  open:['Whoa—!','Wh— where\'d you go?','My balance!','Uh oh!'],
  vanish:['Now you see me…','Behind you!','Ta-daaa!'],
  provoked:['Oh, it\'s ON!','Did you just boop me?','Square up, apple-eater!','Rude!!','You want a dance-off? FIGHT-off!'],
  hurt:['Ow!','Ha! Tickles!','My hat!!','Not the face!','Oof!','Hey, I bruise like a plum!'],
  landed:['Boop!','Pow-pow!','Jester jab!','Hehehe!','Bonk!'],
  tackle:['HUT HUT!','Incoming!!','TACKLE TIME!','Here comes the Fool!'],
  playerDown:['Get rekt!','Nap time!','The Fool wins again!','Ha-HA!','Stay down, sprout!'],
  ko:['...ow.','I meant to do that.','*sees stars*','Five more minutes...'],
  getup:['I\'m okay!','Totally fine!','Breakdance break!','Shake it off, shake it off!'],
  blocked:['Nope!','Too slow!','Denied!'],
  curious:['Hm?','Who goes there?','Did a leaf just giggle?'],
  seen:['Halt! The museum is shut to fools. I should know.','Aha! I see you, apple-eater!','Oi! Nobody gets past the Fool!'],
  blocked2:['Not past me!','Nope! Back you go!','Shoo!','No, no, no!','Out, out, out!'],
  gone:['And stay out!','Off you hop.','Ha! The Fool guards well.'],
  dance:['Watch this!','Spin to win!','Hat-spin, baby!']
 };
 // ---------- Sound (synthesised, no assets) ----------
 let audio=null;
 function sfx(kind){
  if(M)return M.sound(kind);
  try{
   audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();
   const t=audio.currentTime,out=audio.createGain();out.gain.value=.32;out.connect(window.edenAcoustics?.input(audio)||audio.destination);
   const noise=(duration,filterType,from,to,gain)=>{const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length);const src=audio.createBufferSource();src.buffer=buffer;const f=audio.createBiquadFilter();f.type=filterType;f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+duration);const g=audio.createGain();g.gain.value=gain;src.connect(f).connect(g).connect(out);src.start(t);};
   const tone=(type,from,to,duration,gain,delay=0)=>{const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(from,t+delay);o.frequency.exponentialRampToValueAtTime(to,t+delay+duration);g.gain.setValueAtTime(0,t+delay);g.gain.linearRampToValueAtTime(gain,t+delay+.012);g.gain.exponentialRampToValueAtTime(.001,t+delay+duration);o.connect(g).connect(out);o.start(t+delay);o.stop(t+delay+duration+.02);};
   if(kind==='whoosh')noise(.18,'bandpass',600,2600,.6);
   if(kind==='hit'){noise(.11,'lowpass',2400,300,1.4);tone('sine',140,48,.2,1);}
   if(kind==='heavy'){noise(.2,'lowpass',1800,120,1.8);tone('sine',110,38,.35,1.3);}
   if(kind==='block'){tone('square',1300,900,.06,.25);noise(.05,'highpass',3000,5000,.5);}
   if(kind==='thud'){tone('sine',80,30,.45,1.4);noise(.25,'lowpass',500,80,1.2);}
   if(kind==='laugh')for(let i=0;i<5;i++)tone('triangle',470-i*22+Math.random()*30,300-i*18,.13,.5,i*.16);
   if(kind==='boing')tone('sine',220,660,.3,.5);
  }catch{}
 }
 // ---------- DOM: HUD, vignette, knockout banner, touch pad ----------
 const world=stage.closest('#world')||stage.parentElement;
 const hud=document.createElement('div');hud.id='fight-hud';hud.hidden=true;
 hud.innerHTML='<div class="fight-bar fight-you"><span>YOU</span><div class="fight-meter"><i></i><b class="fight-stamina"></b></div></div><div class="fight-bar fight-foe" hidden><span>VIOLET TRICKSTER</span><div class="fight-meter"><i></i></div></div><p class="fight-keys">TAP F PUNCH · HOLD F OR G HAYMAKER · HOLD Q BLOCK (TAP TO PARRY) · DOUBLE-TAP A/D DODGE</p>';
 const pop=document.getElementById('fight-pop')||document.createElement('div');pop.id='fight-pop';pop.setAttribute('aria-live','polite');
 const vignette=document.createElement('div');vignette.id='fight-vignette';
 const ko=document.createElement('div');ko.id='fight-ko';ko.hidden=true;ko.innerHTML='<strong>KNOCKED OUT</strong><span></span><div class="fight-stars"><b>★</b><b>★</b><b>★</b></div><em class="fight-rise"><i></i></em>';
 const pad=document.createElement('div');pad.id='fight-pad';pad.setAttribute('aria-label','Fight controls');
 pad.innerHTML='<button data-xb="RT" data-fight="f" aria-label="Punch">PUNCH</button><button data-xb="LB" data-fight="g" aria-label="Haymaker">POWER</button><button data-xb="LT" data-fight="q" aria-label="Block">BLOCK</button><button data-xb="B" data-fight="c" aria-label="Dodge">DODGE</button>';
 world.append(hud,pop,vignette,ko,pad);
 for(const button of pad.querySelectorAll('button')){
  button.onpointerdown=event=>{event.preventDefault();button.setPointerCapture(event.pointerId);key(button.dataset.fight,true);};
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=()=>key(button.dataset.fight,false);
 }
 let popTimer=0;
 function shout(text,tone='hit'){if(M)return M.pop(text,tone);pop.textContent=text;pop.className='show '+tone;clearTimeout(popTimer);void pop.offsetWidth;popTimer=setTimeout(()=>{pop.className='';},700);}
 // ---------- 3D helpers: speech bubbles, KO stars, hit flashes ----------
 function canvasSprite(width,height,paint,scale){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,depthTest:false,fog:false,toneMapped:false}));sprite.renderOrder=20;sprite.scale.set(...scale,1);
  sprite.userData.draw=(...args)=>{const c=canvas.getContext('2d');c.clearRect(0,0,width,height);paint(c,...args);texture.needsUpdate=true;};return sprite;
 }
 const bubble=canvasSprite(640,200,(c,text)=>{
  c.fillStyle='#fffdf5';c.strokeStyle='#2b1d3d';c.lineWidth=7;c.beginPath();c.roundRect(10,10,620,140,44);c.fill();c.stroke();
  c.beginPath();c.moveTo(290,146);c.lineTo(320,190);c.lineTo(352,146);c.closePath();c.fill();c.stroke();c.fillStyle='#fffdf5';c.fillRect(296,138,52,14);
  c.fillStyle='#4a1d6e';c.font='700 52px "Comic Sans MS","Chalkboard SE",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,320,82,580);
 },[1.7,.53]);bubble.visible=false;scene.add(bubble);
 const starTexture=canvasSprite(64,64,c=>{c.fillStyle='#ffd84a';c.strokeStyle='#8a5a00';c.lineWidth=3;c.beginPath();for(let i=0;i<10;i++){const r=i%2?12:30,a=i*Math.PI/5-Math.PI/2;c.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r);}c.closePath();c.fill();c.stroke();},[.2,.2]);starTexture.userData.draw();
 const stars=new T.Group();for(let i=0;i<4;i++){const s=starTexture.clone();s.material=starTexture.material;stars.add(s);}stars.visible=false;scene.add(stars);
 // The telegraph: a ring that closes on him, gold for block, red for dodge; in the first round it says so in words.
 const cueRing=canvasSprite(256,256,(c,kind)=>{const red=kind==='dodge';c.lineWidth=20;c.strokeStyle='#0008';c.beginPath();c.arc(128,128,108,0,7);c.stroke();c.lineWidth=13;c.strokeStyle=red?'#ff4b4b':'#ffd45a';c.beginPath();c.arc(128,128,108,0,7);c.stroke();},[1,1]);
 const cueCore=canvasSprite(256,128,(c,kind,words)=>{const red=kind==='dodge';c.fillStyle=red?'#ff4b4b':'#ffd45a';c.strokeStyle='#1a0f24';c.lineWidth=12;c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';c.font='900 '+(words?52:84)+'px "Arial Black",Impact,sans-serif';const text=words?(red?'DODGE':'BLOCK'):red?'!':'●';c.strokeText(text,128,64);c.fillText(text,128,64);},[.62,.31]);
 cueRing.visible=cueCore.visible=false;cueRing.renderOrder=24;cueCore.renderOrder=25;scene.add(cueRing,cueCore);let cueDrawn='';
 function drawCue(t){const c=jester.cue,on=!!c&&t<c.at+.05&&!!jester.entry?.root&&!player.down;cueRing.visible=cueCore.visible=on;if(!on)return false;
  const words=jester.round<2,k=c.kind+words;if(k!==cueDrawn){cueDrawn=k;cueRing.userData.draw(c.kind);cueCore.userData.draw(c.kind,words);}
  const left=clamp((c.at-t)/(c.at-c.from),0,1),at=jester.entry.root.position;tmp2.set(camera.position.x-at.x,0,camera.position.z-at.z).normalize();
  // Between you and him at eye height, above your own fists, the same size on screen however near he is.
  cueRing.position.set(at.x,Math.min(at.y+1.72,camera.position.y-.02),at.z).addScaledVector(tmp2,.42);const d=Math.max(.5,camera.position.distanceTo(cueRing.position)),s=(.2+.62*left)*d;cueCore.position.copy(cueRing.position);cueCore.scale.set(.34*d,.17*d,1);cueRing.scale.set(s,s,1);cueRing.material.opacity=.55+.45*(1-left);return true;}
 const puffs=[],puffArt=canvasSprite(128,128,c=>{const g=c.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'#d9b3ff');g.addColorStop(.45,'#8b3fd6cc');g.addColorStop(1,'#4a1d6e00');c.fillStyle=g;c.fillRect(0,0,128,128);},[1,1]);puffArt.userData.draw();
 for(let i=0;i<12;i++){const s=new T.Sprite(puffArt.material.clone());s.material.depthTest=true;s.visible=false;s.userData={born:-9,v:new T.Vector3()};s.renderOrder=19;scene.add(s);puffs.push(s);}
 function smoke(){const at=jester.entry.root.position,t=now();for(const s of puffs){s.position.set(at.x+rand(-.25,.25),at.y+rand(.2,1.9),at.z+rand(-.25,.25));s.userData.v.set(rand(-1,1),rand(.1,.9),rand(-1,1));s.userData.born=t;}}
 // The ring: a harlequin mat under the fight, only while a bout is on.
 const ring={at:null,r:2.75,mesh:null};
 function layRing(at){
  if(!ring.mesh){const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d');x.beginPath();x.arc(512,512,508,0,7);x.clip();x.fillStyle='#efe3c4';x.fillRect(0,0,1024,1024);
   for(let i=-1;i<9;i++)for(let j=-1;j<13;j++){x.fillStyle=(i+j)%2?'#5a2390':'#efe3c4';const cx=i*128+(j%2?64:0)+64,cy=j*88;x.beginPath();x.moveTo(cx,cy-88);x.lineTo(cx+64,cy);x.lineTo(cx,cy+88);x.lineTo(cx-64,cy);x.closePath();if(j%2)x.fill();}
   const g=x.createRadialGradient(512,512,120,512,512,512);g.addColorStop(0,'#0000');g.addColorStop(1,'#1a0a2a88');x.fillStyle=g;x.fillRect(0,0,1024,1024);x.lineWidth=40;x.strokeStyle='#c9992e';x.beginPath();x.arc(512,512,488,0,7);x.stroke();x.lineWidth=8;x.strokeStyle='#5c3f0c';x.beginPath();x.arc(512,512,464,0,7);x.stroke();
   for(let i=0;i<900;i++){x.fillStyle=Math.random()<.5?'#0001':'#fff1';x.fillRect(Math.random()*1024,Math.random()*1024,rand(2,26),2);}
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;ring.mesh=new T.Mesh(new T.CircleGeometry(3.15,56),new T.MeshStandardMaterial({map,roughness:.92,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));ring.mesh.rotation.x=-Math.PI/2;ring.mesh.receiveShadow=true;ring.mesh.name='Fight Night mat';ring.mesh.raycast=()=>{};scene.add(ring.mesh);}
  let y=-9;for(let i=0;i<16;i++){const a=i/16*Math.PI*2;for(const q of [0,1.6,3.1])y=Math.max(y,groundHeight(at.x+Math.cos(a)*q,at.z+Math.sin(a)*q));}
  const mid=groundHeight(at.x,at.z);ring.at=at.clone();ring.mesh.position.set(at.x,(y-mid<.12?y:mid)+.02,at.z);ring.mesh.visible=true;
 }
 // Confetti for a win.
 let confetti=null;
 function cheer(){const n=220,at=jester.entry.root.position;if(!confetti){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));const col=new Float32Array(n*3),c=new T.Color();for(let i=0;i<n;i++){c.set(['#ffd45a','#b05cf0','#ef6bc4','#7fd36b','#fffdf5'][i%5]);c.toArray(col,i*3);}g.setAttribute('color',new T.BufferAttribute(col,3));confetti=new T.Points(g,new T.PointsMaterial({size:.07,vertexColors:true,transparent:true,depthWrite:false}));confetti.frustumCulled=false;confetti.userData.v=Array.from({length:n},()=>new T.Vector3());scene.add(confetti);}
  const P=confetti.geometry.attributes.position;for(let i=0;i<n;i++){P.setXYZ(i,at.x+rand(-3,3),at.y+rand(2.6,4.6),at.z+rand(-3,3));confetti.userData.v[i].set(rand(-.5,.5),rand(-.2,.6),rand(-.5,.5));}confetti.userData.born=now();confetti.visible=true;}
 function drawParty(t,dt){let on=false;
  for(const s of puffs){const age=t-s.userData.born;s.visible=age<.9;if(s.visible){on=true;s.position.addScaledVector(s.userData.v,dt);const k=age/.9;s.scale.setScalar(.6+k*1.3);s.material.opacity=(1-k)*.9;}}
  if(confetti?.visible){const age=t-confetti.userData.born,P=confetti.geometry.attributes.position;if(age>6)confetti.visible=false;else{on=true;for(let i=0;i<P.count;i++){const v=confetti.userData.v[i];v.y=Math.max(-1.1,v.y-dt*1.4);P.setXYZ(i,P.getX(i)+(v.x+Math.sin(t*5+i)*.5)*dt,P.getY(i)+v.y*dt,P.getZ(i)+(v.z+Math.cos(t*4+i)*.5)*dt);}P.needsUpdate=true;confetti.material.opacity=Math.min(1,(6-age)/1.5);}}
  return on;}
 const flashes=[];
 for(let i=0;i<5;i++){
  const words=['POW!','BAM!','BONK!','WHAP!','THWACK!'];
  const s=canvasSprite(256,256,(c,word)=>{c.translate(128,128);c.fillStyle='#ffe14d';c.strokeStyle='#d12f6d';c.lineWidth=8;c.beginPath();for(let k=0;k<24;k++){const r=k%2?70:118,a=k*Math.PI/12;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fill();c.stroke();c.rotate(-.18);c.fillStyle='#d12f6d';c.font='900 58px Impact,"Arial Black",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(word,0,4,200);},[.7,.7]);
  s.userData.draw(words[i]);s.visible=false;s.userData.born=-9;scene.add(s);flashes.push(s);
 }
 let flashIndex=0;
 function flash(position,big=false){const s=flashes[flashIndex++%flashes.length];s.position.copy(position);s.userData.born=now();s.userData.big=big;s.visible=true;}
 let bubbleUntil=0,bubbleText='';
 function say(group,force=false){if(!force&&now()<bubbleUntil-1.2)return;const text=typeof group==='string'&&!LINES[group]?group:pick(LINES[group]);if(text!==bubbleText)bubble.userData.draw(text);bubbleText=text;bubbleUntil=now()+2.1;}
 // ---------- First-person fists ----------
 if(!camera.parent)scene.add(camera);
 let arms;
 try{arms=window.createFistViewModel(T,camera,{reduced});}catch(error){console.warn('First-person arms unavailable',error);arms={update(){},setSkin(){},camera:()=>({yaw:0,roll:0,pitch:0,lunge:0}),inspect:()=>({visible:false})};}
 function setSkin(character){arms.setSkin(character);}
 // ---------- Player state ----------
 const stats={swings:0,landed:0,missed:0,last:null};
 const player={dodgeUntil:0,hp:100,landedAt:-9,downStart:0,downUntil:0,down:false,ko:false,blocking:false,attack:null,readyAt:0,nextHand:0,combo:0,comboUntil:0,flash:0,shake:0,rollSign:1,fightUntil:0,seq:0,lastHurt:-9,downs:0,count:null,stamina:100,blockStart:-9,dodgeStart:-9,dodgeSide:1,counterUntil:-9,tiredUntil:0};
 const listeners={};
 function emit(name,data){for(const fn of listeners[name]||[])try{fn(data);}catch(error){console.warn(error);}}
 function spend(amount){if(player.stamina<amount){player.tiredUntil=now()+1.2;shout('WINDED','block');return false;}player.stamina-=amount;return true;}
 let network=null;
 let invited=false;
 function fighting(){return now()<player.fightUntil||!['path','guard','return'].includes(jester.mode)||player.down;}
 function key(name,pressed,repeat=false){
  if(name==='q'){if(pressed&&(!canAct()||player.down))return true;if(pressed&&!player.blocking)player.blockStart=now();player.blocking=pressed;if(pressed){player.attack=null;player.fightUntil=now()+8;}requestDraw();return true;}
  if(name==='c'){if(pressed&&!repeat)dodge();return true;}
  // F: tap for a jab or cross, hold for the haymaker (the one melee input rule); G is still a straight haymaker.
  if(['f','g'].includes(name)&&player.down&&player.count){if(pressed&&!repeat)rise();return true;}
  if(name==='f'){if(repeat)return true;if(pressed)fHold.down();else fHold.up();return true;}
  if(!pressed||repeat)return name==='g';
  if(name==='g')punch('power');else return false;
  return true;
 }
 // On the canvas in the ring: every tap pulls you up a little; the count does not wait. Each time down it is harder.
 function rise(){const c=player.count;if(!c)return;c.pull=Math.min(1,c.pull+.105/(1+.55*(c.downs-1)));player.shake=.1;requestDraw();}
 const fHold=M?M.charge({light:()=>punch(player.nextHand?'cross':'jab'),heavy:()=>punch('power')}):{down:()=>punch(player.nextHand?'cross':'jab'),up(){},cancel(){}};
 function punch(kind){
  const t=now();if(!canAct()||player.down)return false;
  // Input buffer: a punch pressed in the last 0.3 s of recovery is thrown the moment it can be.
  if(t<player.readyAt){if(player.readyAt-t<.3&&!player.queued){player.queued=true;setTimeout(()=>{player.queued=false;punch(kind);},(player.readyAt-t)*1000+10);}return false;}
  if(player.attack&&!player.attack.resolved){player.attack.resolved=true;resolve(player.attack);}
  const spec=PUNCHES[kind],hand=kind==='jab'?0:1;player.nextHand=kind==='jab'?1:0;
  const tired=!spend(spec.stamina??{jab:10,cross:14,power:28}[kind]);
  lungeIn(spec);
  const attack={kind,spec,hand,start:t,resolved:false,tired};player.blocking=false;player.attack=attack;
  // Impact is timed, not frame-bound, so punches still land on slow devices.
  setTimeout(()=>{if(!attack.resolved){attack.resolved=true;resolve(attack);requestDraw();}},spec.impact*1000);player.readyAt=t+spec.recover*(tired?1.4:.85);player.fightUntil=t+8;player.seq++;
  sfx('whoosh');requestDraw();return true;
 }
 // Sidestep: a quick slip that briefly makes incoming punches and tackles miss.
 function dodge(side){
  const t=now(),p=getPlayer();if(!canAct()||player.down||!p||t-player.dodgeStart<.5)return false;if(!spend(jester.bout?8:16))return false;
  player.dodgeSide=side??(Math.random()<.5?-1:1);player.dodgeStart=t;player.fightUntil=t+8;player.blocking=false;
  const forward=forwardOf(p).clone(),right=new T.Vector3(-forward.z,0,forward.x);
  knockPlayer({direction:right.multiplyScalar(player.dodgeSide),distance:.85});sfx('whoosh');requestDraw();return true;
 }
 function forwardOf(p){return tmp2.copy(p.forward).setY(0).normalize();}
 // A target just beyond reach: step into it as the punch goes out (the shared melee lunge).
 function lungeIn(spec){
  const p=getPlayer();if(!M||!p)return;const forward=forwardOf(p).clone(),targets=[];
  const root=jester.entry?.root;if(root&&!jester.ragdoll?.active)targets.push(root.position);
  for(const target of network?.targets()||[])if(!target.ko)targets.push(target.root.position);
  const step=M.lunge(p.position,forward,targets,{reach:spec.reach});
  if(step)knockPlayer({direction:new T.Vector3(step.x,0,step.z),distance:step.distance});
 }
 function resolve(attack){
  const p=getPlayer();if(!p)return;const forward=forwardOf(p).clone(),feet=new T.Vector3(p.position.x,0,p.position.z);
  const t=now();if(t>player.comboUntil)player.combo=0;
  const countered=t<player.counterUntil,multiplier=(M?M.combo.multiplier():Math.min(1.6,1+player.combo*.15))*(countered||jester.mode==='open'?1.5:1)*(attack.tired?.55:1),damage=Math.round(attack.spec.damage*multiplier);if(countered)player.counterUntil=0;
  const candidates=[];
  const root=jester.entry?.root;
  if(root){const at=jester.ragdoll?.active?jester.ragdoll.pelvisPosition():root.position;const d=Math.hypot(at.x-feet.x,at.z-feet.z);candidates.push({type:'jester',at,d});}
  for(const target of network?.targets()||[])candidates.push({type:'visitor',id:target.id,name:target.name,at:target.root.position,d:Math.hypot(target.root.position.x-feet.x,target.root.position.z-feet.z),ko:target.ko});
  const hit=candidates.filter(c=>{if(c.d>attack.spec.reach+.35)return false;tmp.set(c.at.x-feet.x,0,c.at.z-feet.z);if(tmp.lengthSq()<.04)return true;return tmp.normalize().dot(forward)>Math.cos(.7);}).sort((a,b)=>a.d-b.d)[0];
  stats.swings++;if(!hit){stats.missed++;attack.missed=true;M?.whiff({shake:v=>{player.shake=Math.max(player.shake,v);}});stats.last={miss:candidates.map(c=>({type:c.type,d:+c.d.toFixed(2)}))};return;}
  const direction=tmp.set(hit.at.x-feet.x,0,hit.at.z-feet.z);if(direction.lengthSq()<1e-4)direction.copy(forward);direction.normalize();
  const contact=new T.Vector3(hit.at.x,(p.position.y-1.75)+1.45,hit.at.z).addScaledVector(direction,-.35);
  let outcome='hit';
  // Combo finisher: a heavy ending a chain of three hits lands half again as hard and knocks him over in slow motion.
  const finisher=!!M?.wouldFinish(attack.spec.tier||'light');
  if(hit.type==='jester'){outcome=jester.takeHit({damage:finisher?Math.round(damage*1.5):damage,direction:direction.clone(),kind:attack.kind,power:attack.spec.power,contact});if(finisher&&outcome==='hit')jester.knockdown(direction.clone(),contact);}
  else if(!hit.ko){network.hit({target:hit.id,kind:attack.kind,damage,direction:[direction.x,direction.z]});}
  else outcome='ragdoll';
  stats.landed++;stats.last={type:hit.type,outcome,damage};
  const shake=v=>{player.shake=Math.max(player.shake,v);};
  if(outcome==='blocked'){if(M)M.land('blocked',{hitStop,shake});else{sfx('block');shout('BLOCKED','block');hitStop(35);shake(.1);}player.combo=0;return;}
  player.combo++;player.comboUntil=t+1.15;attack.landed=true;attack.freeze=attack.kind==='power'||outcome==='ko'?.11:.065;player.landedAt=t;
  flash(contact,attack.kind==='power');
  // Impact: a short frame hold scaled to the blow, and a jolt through your own view (the shared melee tiers).
  if(M){if(finisher)M.sound('finisher');const landed=M.land(finisher?'finisher':outcome==='ko'?'ko':attack.spec.tier||'light',{hitStop,shake,label:countered?'COUNTER!':attack.spec.label});player.combo=landed.combo;}
  else{sfx(attack.kind==='power'||outcome==='ko'?'heavy':'hit');hitStop(outcome==='ko'?170:{jab:45,cross:65,power:110}[attack.kind]||50);shake(attack.kind==='power'||outcome==='ko'?.3:.14);
   shout(outcome==='ko'?'K.O.!':countered?'COUNTER!':player.combo>2?player.combo+' HIT COMBO':attack.spec.label,outcome==='ko'?'ko':'hit');}emit('landed',{kind:attack.kind,damage,outcome,target:hit.type});
 }
 function hurt({damage,direction,kind='jab',from='jester'}){
  if(player.down)return 'down';const t=now(),p=getPlayer();if(!p)return 'none';
  const forward=forwardOf(p);player.fightUntil=t+8;
  // Inside a dodge (double-tap A/D, or the touch button) the blow whiffs past.
  if(t<player.dodgeUntil||t-player.dodgeStart<.38){player.stamina=Math.min(100,player.stamina+22);sfx('whoosh');emit('dodged',{kind,from});if(from==='jester'&&kind!=='tackle'){player.counterUntil=t+1.4;jester.open(1.5);shout('OPEN!','hit');}else shout('SLIPPED!','block');return 'dodged';}
  const facing=forward.dot(direction)<-.2;
  // Parry: a block raised just before the blow lands deflects it and opens a counter.
  if(player.blocking&&kind!=='tackle'&&facing&&t-player.blockStart<.25){player.counterUntil=t+1.3;player.shake=.08;if(M)M.land('parried',{hitStop,label:'PARRY!'});else{sfx('block');shout('PARRY!','block');hitStop(60);}if(from==='jester')jester.parried();emit('parry',{from});return 'parried';}
  player.lastHurt=t;
  const heavyBlow=kind==='uppercut'||kind==='power'||kind==='tackle';
  // Guard break: every blocked blow spends stamina (heavies far more); a guard with nothing left gives way.
  let broken=false;
  if(player.blocking&&kind!=='tackle'&&facing){const cost=kind==='uppercut'?100:M?M.GUARD.cost[heavyBlow?'heavy':'light']:8;if(kind==='uppercut')damage*=.75;player.stamina=Math.max(0,player.stamina-cost);
   if(M&&player.stamina<=0){broken=true;player.blocking=false;player.tiredUntil=t+1.2;M.sound('guardbreak');}}
  if(player.blocking&&kind!=='tackle'&&facing&&!broken){damage*=.2;player.shake=.12;if(M)M.land('blocked',{combo:false});else{sfx('block');shout('BLOCKED','block');}}
  else if(broken){player.flash=1;player.shake=.6;M.land('broken',{hitStop,combo:false});}
  else{player.flash=1;player.shake=heavyBlow?.65:.38;if(M)M.land(heavyBlow?'heavy':'light',{hitStop,combo:false,pop:false,sound:kind==='tackle'?'thud':undefined});else{sfx(kind==='tackle'?'thud':'hit');hitStop(heavyBlow?120:70);}}
  player.hp=Math.max(0,player.hp-damage);
  knockPlayer({direction,distance:kind==='tackle'?1.4:kind==='uppercut'||kind==='power'?.8:.3});
  if(player.hp<=0&&jester.bout&&player.downs<2){player.downs++;knockDown(9.6,true);player.count={at:t,pull:0,downs:player.downs};emit('playerDown',{downs:player.downs});}
  else if(player.hp<=0)knockDown(5.5,true);else if(kind==='tackle')knockDown(2.4,false);
  updateHud();requestDraw();return player.down?'down':'hit';
 }
 function knockDown(duration,out){
  const t=now();player.down=true;player.ko=out;player.downStart=t;player.downUntil=t+duration;player.attack=null;player.blocking=false;player.rollSign=Math.random()<.5?-1:1;
  if(out){ko.hidden=false;sfx('thud');if(!(jester.bout&&player.downs&&player.hp<=0&&duration>9))emit('playerKO',{});}
  jester.onPlayerDown(out);
 }
 // ---------- The Violet Trickster's fight brain ----------
 const jester={entry:null,ragdoll:null,hp:100,mode:'path',since:0,layers:new Map(),current:'',lastProvoked:-99,attackReady:0,tackleReady:0,koUntil:0,afterKo:false,tackle:null,attack:null,push:new T.Vector3(),danceRound:-1,
  takeHit,onPlayerDown,
  // Knocked over without being knocked out (a combo finisher): he tumbles, then gets up on guard.
  knockdown(direction,contact){if(!jester.ragdoll||jester.ragdoll.active)return;jester.ragdoll.start({impulse:direction.clone().multiplyScalar(4.4),lift:2.6,at:contact,spin:rand(-1.5,1.5)});setMode('tumble');jester.koUntil=now()+1.8;say('hurt',true);},
  parried(){if(['engage','attack'].includes(jester.mode)){jester.push.set(0,0,0);jester.open(1.7);}},bout:false,round:0,cue:null,combo:0,lights:0,lightAt:-9,
  // Off balance: he cannot guard or swing, and everything you land counts for half as much again.
  open(seconds){if(!['engage','attack'].includes(jester.mode))return;jester.cue=null;jester.combo=0;setMode('open');jester.openUntil=now()+seconds;play(jester.entry.actions.Dizzy?'Dizzy':'Hit',{fade:.1});if(Math.random()<.6)say('open',true);}};
 function rules(){return ROUNDS[jester.bout?jester.round||1:0];}
 function ensureJester(){
  if(jester.entry?.root)return true;const entry=residents.get(jesterId);if(!entry?.root||!entry.moves)return false;
  jester.entry=entry;entry.controller={active:false,mode:'path',animation:''};
  try{jester.ragdoll=window.createRagdoll(T,{object:entry.root,rig:'jester',groundHeight:(x,z)=>groundHeight(x,z)});}catch(error){console.warn('Jester ragdoll unavailable',error);}
  return true;
 }
 function meta(name){return jester.entry.moves?.meta[name]||{loop:true,duration:jester.entry.actions[name]?.getClip().duration||1};}
 function setMode(mode){jester.mode=mode;jester.since=now();if(jester.entry){jester.entry.controller.mode=mode;jester.entry.controller.active=mode!=='path';}}
 function play(name,{fade=.18,speed=1,restart=true}={}){
  if(!jester.entry.actions[name])return;
  for(const layer of jester.layers.values())layer.target=0;
  let layer=jester.layers.get(name);if(!layer){layer={time:0,weight:0};jester.layers.set(name,layer);}
  if(restart)layer.time=0;Object.assign(layer,{target:1,fade:Math.max(.001,fade),speed});jester.current=name;jester.entry.controller.animation=name;
 }
 function clipTime(name){return jester.layers.get(name)?.time||0;}
 function animate(dt){
  const list=[];
  for(const [name,layer] of jester.layers){
   const info=meta(name);layer.time+=dt*(layer.speed??1);
   const step=dt/(layer.fade||.18);layer.weight=layer.target>layer.weight?Math.min(layer.target,layer.weight+step):Math.max(layer.target,layer.weight-step);
   if(layer.weight<=0&&layer.target===0){jester.layers.delete(name);continue;}
   const duration=info.duration||1,time=info.loop?layer.time%duration:Math.min(layer.time,duration-.001);list.push([name,time,layer.weight]);
  }
  residents.pose(jester.entry,list);
 }
 function activate(){
  if(jester.mode==='guard'){setMode('engage');play('Guard',{fade:.15});return;}
  if(jester.mode!=='path')return;jester.layers.clear();
  for(const [name,action] of Object.entries(jester.entry.actions)){const w=action.getEffectiveWeight();if(w>0)jester.layers.set(name,{time:action.time,weight:w,target:0,fade:.2,speed:1});}
  setMode('engage');play('Guard',{fade:.22});
 }
 function face(target,dt,rate=9){const root=jester.entry.root,yaw=Math.atan2(target.x-root.position.x,target.z-root.position.z);const delta=Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y));root.rotation.y+=clamp(delta,-rate*dt,rate*dt);return Math.abs(delta);}
 function stepJester(direction,distance){
  const root=jester.entry.root,next=root.position.clone().addScaledVector(direction,distance);
  next.x=clamp(next.x,-20,20);next.z=clamp(next.z,-19.6,25.6);
  if(jester.bout&&ring.at){const x=next.x-ring.at.x,z=next.z-ring.at.z,d=Math.hypot(x,z);if(d>ring.r){next.x=ring.at.x+x/d*ring.r;next.z=ring.at.z+z/d*ring.r;}}
  const tryAt=v=>{if(blocked(v))return false;root.position.x=v.x;root.position.z=v.z;return true;};
  if(!tryAt(next)&&!tryAt(new T.Vector3(next.x,0,root.position.z)))tryAt(new T.Vector3(root.position.x,0,next.z));
  root.position.y=groundHeight(root.position.x,root.position.z);
 }
 function headPosition(){const root=jester.entry.root;return jester.ragdoll?.active?jester.ragdoll.pelvisPosition().add(tmp.set(0,.75,0)):tmp.copy(root.position).setY(root.position.y+2.15);}
 function takeHit({damage,direction,kind,power,contact}){
  if(!ensureJester())return 'miss';const t=now();
  if(jester.ragdoll?.active){jester.ragdoll.push('spine',direction.clone().multiplyScalar(power*1.4).setY(1.2));if(Math.random()<.4)say('hurt');return 'ragdoll';}
  if(jester.mode==='getup')return 'blocked';
  // Fight Night: he takes twice the beating, and guards a third of your lighter punches.
  if(jester.bout)damage*=(jester.mode==='open'?.72:.36)/[1,1,1.3,1.65][jester.round||0];
  const fresh=['path','guard'].includes(jester.mode)||t-jester.lastProvoked>12;activate();jester.lastProvoked=t;
  // The jester's guard wears down too: each block costs a third of it, and once broken he can't block for a moment.
  // Mashing gets read: the more quick punches in a row, the more he guards, and a guarded flurry is answered.
  if(kind!=='power'){jester.lights=t-jester.lightAt<.9?jester.lights+1:1;jester.lightAt=t;}else jester.lights=0;
  const reads=Math.max(0,jester.lights-2)*(jester.bout?.3:.16);
  if(jester.mode==='attack'&&jester.attack?.heavy&&kind!=='power'&&damage<jester.hp){jester.hp=Math.max(1,jester.hp-Math.round(damage*.5));updateHud();return 'hit';}// a quick punch does not stop a wound-up uppercut
  if((jester.mode==='engage'||!jester.bout&&jester.mode==='attack')&&!fresh&&kind!=='power'&&t>(jester.guardBrokenUntil||0)&&Math.random()<Math.min(.82,rules().guard+reads)){
   jester.guard=(jester.guard??100)-34;
   if(jester.guard>0){jester.cue=null;setMode('engage');if(jester.lights>4)jester.attackReady=t+.12;play('Guard',{fade:.06});say('blocked');jester.hp-=Math.round(damage*.25);return 'blocked';}
   jester.guard=100;jester.guardBrokenUntil=t+2.5;window.EdenMelee?.land('broken',{hitStop});say('Whoa—!',true);}
  jester.hp-=damage;updateHud();
  jester.cue=null;
  if(jester.hp<=0){
   jester.hp=0;jester.afterKo=true;
   if(jester.ragdoll){jester.ragdoll.start({impulse:direction.clone().multiplyScalar(kind==='power'?4.6:3.2),lift:kind==='power'?3.4:1.8,at:contact,spin:rand(-1.5,1.5)});setMode('ko');jester.koUntil=t+(jester.bout?3:guard?guard.tune.knockout:4);}
   if(!jester.bout)guard?.knockedOut(t);
   say('ko',true);sfx('boing');emit('jesterKO',{kind});return 'ko';
  }
  if(jester.mode==='open'){play('Hit',{fade:.04});jester.hitInOpen=t;jester.push.copy(direction).multiplyScalar(kind==='power'?1:.3);if(Math.random()<.35)say('hurt');return 'hit';}
  if(jester.bout&&jester.lights>2&&kind!=='power'&&!fresh){if(jester.mode!=='attack'){play('Guard',{fade:.06});setMode('engage');jester.attackReady=Math.min(jester.attackReady,t+.1);}return 'hit';}// a third quick punch no longer holds him: he swings through it
  setMode('hit');play('Hit',{fade:.05});jester.push.copy(direction).multiplyScalar(kind==='power'?1.6:.7);
  if(fresh)say('provoked',true);else if(Math.random()<.45)say('hurt');
  return 'hit';
 }
 function onPlayerDown(out){
  if(jester.mode==='path'||jester.mode==='ko')return;
  jester.cue=null;if(jester.bout&&out){say('playerDown',true);sfx('laugh');if(!['tackle','tumble','getup'].includes(jester.mode)){setMode('engage');play('Taunt',{fade:.2});}return;}
  say('playerDown',true);sfx('laugh');
  if(['engage','attack','hit'].includes(jester.mode)){setMode('taunt');play('Taunt',{fade:.2});}
  if(out)jester.lastProvoked=-99;
 }
 // Every blow is wound up where you can see it, with a ring that closes on the moment it lands: gold can be blocked,
 // red (uppercut, tackle) has to be dodged. A feint winds up, stops, and swings a beat later.
 let cueId=0;
 function cue(kind,seconds){jester.cue={kind,id:++cueId,from:now(),at:now()+seconds};tell(kind);}
 function tell(kind){try{const c=M?.audio?.()||(audio??=new (window.AudioContext||window.webkitAudioContext)());if(c.state==='suspended')c.resume();const t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type=kind==='dodge'?'sawtooth':'triangle';o.frequency.setValueAtTime(kind==='dodge'?196:660,t);o.frequency.linearRampToValueAtTime(kind==='dodge'?392:880,t+.16);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(kind==='dodge'?.07:.09,t+.015);g.gain.exponentialRampToValueAtTime(.0005,t+.22);o.connect(g).connect(window.edenAcoustics?.input(c)||c.destination);o.start(t);o.stop(t+.25);}catch{}}
 function startAttack(next=false){
  const R=rules(),roll=Math.random(),name=next?(jester.attack?.name==='Jab'?'Cross':'Jab'):roll<.44?'Jab':roll<.74?'Cross':'Uppercut',info=meta(name),hit=info.hit??info.duration*.35;
  const wind=(next?R.wind*.55:R.wind)*(name==='Uppercut'?1.25:1),heavy=name==='Uppercut';
  setMode('attack');jester.attack={name,heavy,landed:false,wind,hit,feint:!next&&!heavy&&Math.random()<R.feint};play(name,{fade:.08});cue(heavy?'dodge':'block',wind+hit*.55);
 }
 function getUp(next){
  const info=jester.ragdoll.recover(),root=jester.entry.root,p=getPlayer();
  root.position.set(info.pelvis.x,groundHeight(info.pelvis.x,info.pelvis.z),info.pelvis.z);
  root.rotation.set(0,p?Math.atan2(p.position.x-root.position.x,p.position.z-root.position.z):info.yaw,0);root.updateMatrixWorld(true);
  jester.layers.clear();jester.layers.set(next,{time:0,weight:1,target:1,fade:.2,speed:1});jester.current=next;jester.entry.controller.animation=next;
  setMode('getup');jester.getupNext=next;
 }
 // The museum's guard (jester-guard.js decides). Out cold, dizzy or in the ring he guards nothing.
 let guard=null,door=null,watch=null,watchedAt=0,shovedAt=-9;
 const clearLine=(a,b)=>{const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.5);for(let i=1;i<n;i++)if(blocked(tmp2.set(a.x+(b.x-a.x)*i/n,0,a.z+(b.z-a.z)*i/n)))return false;return true;};
 function toDoor(look){const root=jester.entry.root,at=watch.post;root.position.set(at.x,groundHeight(at.x,at.z),at.z);root.rotation.y=Math.atan2(look.x-at.x,look.z-at.z);smoke();sfx('laugh');}
 function guardMuseum(t,p){
  // The museum is built after him.
  if(!guard&&(door=museum?.()||null)&&window.createJesterGuard)guard=window.createJesterGuard(door);
  if(!guard||jester.bout)return watch=null;const root=jester.entry.root,mode=jester.mode;
  const spent=Math.min(.3,t-watchedAt);watchedAt=t;// real time, so a slow phone does not make him slower to notice
  watch=guard.update({t,dt:spent,jester:{x:root.position.x,z:root.position.z,yaw:root.rotation.y},player:p&&canAct()?{x:p.position.x,z:p.position.z,crouch:!!p.crouch,speed:p.speed||0}:null,inside:!!door.inside?.(),
   awake:!player.down&&!jester.ragdoll?.active&&!['ko','tumble','getup','dizzy','celebrate'].includes(mode),busy:mode==='path'&&['Breakdance','Toprock'].includes(jester.entry.animation),
   fight:['engage','attack','hit','open','tackle','taunt'].includes(mode),clear:clearLine});
  if(watch.event==='curious')say('curious');
  if(watch.event==='seen'){say('seen',true);if(['path','return'].includes(mode)){activate();setMode('guard');play('Taunt',{fade:.2});emit('guardSeen',{});}}
  if(watch.event==='gone'&&mode==='guard'){say('gone',true);setMode('return');play('Walk',{fade:.3});}
  if(watch.block&&t-shovedAt>.35){
   shovedAt=t;const o=door.out,x=p.position.x,z=p.position.z;
   // Too far off to reach you in time? A puff of violet smoke, and he is in the doorway.
   if(Math.hypot(root.position.x-x,root.position.z-z)>2.4&&['guard','engage'].includes(jester.mode))toDoor(p.position);
   const depth=guard.tune.porch-((x-door.door.x)*o.x+(z-door.door.z)*o.z);
   knockPlayer({direction:new T.Vector3(o.x,0,o.z),distance:Math.min(4.4,depth+.9)});sfx('boing');say('blocked2',true);if(jester.mode==='guard')play('Tackle',{fade:.06,speed:2});emit('guardBlocked',{});
  }
 }
 function updateJester(t,dt){
  if(!ensureJester())return false;
  const entry=jester.entry,root=entry.root,p=getPlayer();
  const feet=p?new T.Vector3(p.position.x,0,p.position.z):null,toPlayer=feet?new T.Vector3(feet.x-root.position.x,0,feet.z-root.position.z):new T.Vector3(0,0,99),dist=toPlayer.length();
  const dir=dist>1e-4?toPlayer.clone().divideScalar(dist):new T.Vector3(0,0,1);
  guardMuseum(t,p);
  if(jester.mode==='path'){
   jester.hp=Math.min(100,jester.hp+dt*20);
   if(entry.animation==='Breakdance'&&dist<8){const round=residents.pathState(jesterId)?.round;if(round!==jester.danceRound){jester.danceRound=round;say('dance');}}
   return false;
  }
  const since=t-jester.since,mode=jester.mode;
  if(mode==='ko'||mode==='tumble'){
   jester.ragdoll.step(dt);
   if(t>jester.koUntil&&(jester.ragdoll.settled||t>jester.koUntil+2.5)){getUp(mode==='ko'?'Dizzy':'Guard');if(mode==='ko')say('getup',true);}
   return true;
  }
  // The ropes: step off the mat and you are walked back onto it.
  if(jester.bout&&ring.at&&feet&&!player.down&&t>(ring.push||0)){const x=ring.at.x-feet.x,z=ring.at.z-feet.z,d=Math.hypot(x,z);if(d>ring.r+.25){ring.push=t+.3;knockPlayer({direction:new T.Vector3(x/d,0,z/d),distance:Math.min(1.6,d-ring.r+.3)});}}
  animate(dt);
  if(mode==='getup'){
   jester.ragdoll.blend(since/.85);
   if(since>=.85){if(jester.bout&&jester.afterKo){jester.afterKo=false;setMode('rest');play('Taunt',{fade:.25});}else if(jester.afterKo){setMode('dizzy');}else if(jester.tackle?.landed){setMode('taunt');play('Taunt',{fade:.2});sfx('laugh');}else{setMode('engage');play('Guard');}}
   return true;
  }
  if(mode==='rest'){face(feet,dt,5);if(clipTime('Taunt')>=meta('Taunt').duration-.05&&jester.current==='Taunt')play('Guard',{fade:.2});return true;}
  if(mode==='dizzy'){if(since>2.2){setMode('celebrate');play('Breakdance',{fade:.3});jester.hp=100;jester.afterKo=false;jester.lastProvoked=-99;}return true;}
  if(mode==='celebrate'){
   if(clipTime('Breakdance')>=meta('Breakdance').duration-.05){setMode(t-jester.lastProvoked<6?'engage':'return');play(jester.mode==='engage'?'Guard':'Walk',{fade:.3});}
   return true;
  }
  if(mode==='taunt'){face(feet||root.position,dt,4);if(since>2.3){if(player.down&&player.ko){setMode('celebrate');play('Breakdance',{fade:.3});}else{setMode('engage');play('Guard');}}return true;}
  if(mode==='open'){
   const shove=jester.push.length(),h=t-(jester.hitInOpen||-9);if(h<.2&&shove>0)stepJester(jester.push.clone().divideScalar(shove),dt*shove*7*(.2-h));
   if(jester.current==='Hit'&&clipTime('Hit')>=meta('Hit').duration-.02&&jester.entry.actions.Dizzy)play('Dizzy',{fade:.1});
   if(t>jester.openUntil){setMode('engage');play('Guard',{fade:.15});jester.attackReady=t+rand(.35,.7);}
   return true;
  }
  // The King of Fools' last trick: a puff of violet smoke, and he is somewhere else.
  if(mode==='vanish'){
   if(since<.55){root.visible=false;return true;}
   if(!jester.back){jester.back=true;const f=forwardOf(p).clone(),side=Math.random()<.5?-1:1,a=side*rand(1.5,2.2),x=f.x*Math.cos(a)-f.z*Math.sin(a),z=f.x*Math.sin(a)+f.z*Math.cos(a);
    for(const k of [1,.7,-1]){const spot=new T.Vector3(feet.x+x*2*k,0,feet.z+z*2*k);if(!blocked(spot)&&(!ring.at||Math.hypot(spot.x-ring.at.x,spot.z-ring.at.z)<ring.r)){root.position.set(spot.x,groundHeight(spot.x,spot.z),spot.z);break;}}
    root.rotation.y=Math.atan2(feet.x-root.position.x,feet.z-root.position.z);root.visible=true;smoke();sfx('laugh');say('vanish',true);jester.sideHint=side;play('Guard',{fade:.01});}
   if(since>1.25){setMode('engage');jester.attackReady=t+.25;}
   return true;
  }
  if(mode==='hit'){
   const shove=jester.push.length();if(since<.25&&shove>0)stepJester(jester.push.clone().divideScalar(shove),dt*shove*8*(.25-since));
   if(clipTime('Hit')>=meta('Hit').duration-.02){setMode('engage');play('Guard',{fade:.15});}
   return true;
  }
  if(mode==='attack'){
   const a=jester.attack,info=meta(a.name);face(feet,dt,since<a.wind?7:2.5);
   // Coil slowly to just short of the punch, hold it, then let go at full speed.
   {const layer=jester.layers.get(a.name);if(layer)layer.speed=since<a.wind?a.hit*.45/a.wind:1;}
   if(a.feint&&since>=a.wind){a.feint=false;const keep=a.wind;setMode('attack');a.wind=keep*.7;const layer=jester.layers.get(a.name);if(layer)layer.time=0;say('Psych!',true);cue('block',a.wind+a.hit*.55);return true;}
   const time=clipTime(a.name);if(since<a.wind){if(dist>1.35)stepJester(dir,dt*1.1);return true;}
   if(info.source!=='procedural'&&time<.4)stepJester(dir,dt*1.2);
   if(!a.landed&&time>=(info.hit??info.duration*.35)){
    a.landed=true;jester.cue=null;const facing=new T.Vector3(Math.sin(root.rotation.y),0,Math.cos(root.rotation.y)).dot(dir);
    if(dist<1.9&&facing>.6&&!player.down){const result=hurt({damage:Math.round((a.name==='Uppercut'?20:a.name==='Cross'?12:9)*rules().hurt),direction:dir.clone(),kind:a.name==='Uppercut'?'uppercut':'jab'});if(result!=='down'||player.down){if(Math.random()<.35&&!player.down)say('landed');}}
    else{sfx('whoosh');if(!player.down&&dist<3.2){player.counterUntil=t+1.2;jester.open(1.2);shout('OPEN!','hit');return true;}}
    if(jester.mode!=='attack')return true;
   }
   if(time>=info.duration-.02){setMode('engage');play('Guard',{fade:.12});const R=rules();jester.combo=(jester.combo||0)+1;if(jester.combo<3&&dist<2&&Math.random()<R.combo&&!player.down){startAttack(true);return true;}jester.combo=0;jester.attackReady=t+rand(...R.gap);}
   return true;
  }
  if(mode==='tackle'){
   const k=jester.tackle,time=clipTime('Tackle'),info=meta('Tackle');
   {const layer=jester.layers.get('Tackle');if(layer)layer.speed=since<.42?.13/.42:1;}
   const speed=time<.14?0:time<.62?7.6:Math.max(0,7.6-(time-.62)*24);stepJester(k.direction,speed*dt);
   if(time>.75)jester.cue=null;
   if(!k.landed&&time>.16&&time<.75){const reach=Math.hypot(root.position.x+k.direction.x*.45-(feet?.x??999),root.position.z+k.direction.z*.45-(feet?.z??999));if(reach<1&&!player.down){k.landed=true;hurt({damage:18,direction:k.direction.clone(),kind:'tackle'});}}
   if(time>=info.duration-.02){
    if(jester.ragdoll){jester.ragdoll.start({impulse:k.direction.clone().multiplyScalar(k.landed?1.6:3.4),lift:.6,spin:rand(-2.5,2.5)});setMode('tumble');jester.koUntil=t+(k.landed?.9:1.6);if(!k.landed)say('Oof... missed!',true);}
    else{setMode('engage');play('Guard');}
   }
   return true;
  }
  // On guard: between you and the door, facing you, until you leave.
  if(mode==='guard'){
   if(!watch?.post){setMode('return');play('Walk',{fade:.3});return true;}
   const x=watch.post.x-root.position.x,z=watch.post.z-root.position.z,d=Math.hypot(x,z);
   if(jester.current==='Tackle'&&clipTime('Tackle')<.5){face(feet,dt);return true;}
   if(d>.35){const speed=Math.min(4.6,1.4+d*1.6);
    // A planter or a tree in his way: the same trick.
    if(!jester.nearest||d<jester.nearest-.15||jester.nearestAt<jester.since){jester.nearest=d;jester.nearestAt=t;}else if(t-jester.nearestAt>.8&&p){jester.nearest=0;toDoor(p.position);return true;}
    face(d>2?watch.post:feet,dt);stepJester(tmp2.set(x/d,0,z/d).clone(),Math.min(d,dt*speed));if(jester.current!=='Walk')play('Walk',{fade:.15,restart:false});jester.layers.get('Walk').speed=speed/1.2;}
   else{face(feet,dt);if(jester.current!=='Guard')play('Guard',{fade:.2});}
   return true;
  }
  if(mode==='return'){
   const path=residents.pathState(jesterId);if(!path){setMode('path');return false;}
   const to=new T.Vector3(path.position.x-root.position.x,0,path.position.z-root.position.z),d=to.length();
   if(d<.3||since>25){setMode('path');jester.layers.clear();return true;}
   face(path.position,dt,6);stepJester(to.normalize(),Math.min(d,dt*1.6));if(jester.current!=='Walk')play('Walk',{fade:.3,restart:false});jester.layers.get('Walk').speed=1.35;
   if(t-jester.lastProvoked<3){setMode('engage');play('Guard');}
   return true;
  }
  // engage
  if(!p&&jester.bout)return true;
  if(!p||(!jester.bout&&(dist>19||(t-jester.lastProvoked>15&&dist>5)))){setMode('return');play('Walk',{fade:.3});return true;}
  if(player.down){face(feet,dt,4);if(jester.current!=='Taunt')play('Taunt',{fade:.3});return true;}
  face(feet,dt);
  if(dist>2.6&&dist<7.5&&t>jester.tackleReady&&since>.8&&Math.random()<dt*rules().tackle){
   jester.tackleReady=t+rand(6,10);jester.tackle={direction:dir.clone(),landed:false};setMode('tackle');play('Tackle',{fade:.08});cue('dodge',Math.max(.35,dist/7.6)+.2);say('tackle',true);sfx('boing');return true;
  }
  if(jester.bout&&dist<3&&t>jester.attackReady&&t>(jester.vanishReady||0)&&Math.random()<rules().vanish){jester.vanishReady=t+rand(6,9);smoke();sfx('whoosh');jester.back=false;setMode('vanish');return true;}
  if(dist<1.55&&t>jester.attackReady){startAttack();return true;}
  if(dist>1.2){const speed=Math.min(3.6,1.1+dist*.7);stepJester(dir,dt*speed);if(jester.current!=='Walk')play('Walk',{fade:.18,restart:false});jester.layers.get('Walk').speed=speed/1.2;}
  else if(jester.current!=='Guard')play('Guard',{fade:.2});
  return true;
 }
 // ---------- HUD + view effects ----------
 function updateHud(){
  hud.querySelector('.fight-you i').style.width=player.hp+'%';
  hud.querySelector('.fight-you').classList.toggle('low',player.hp<30);hud.querySelector('.fight-stamina').style.width=player.stamina+'%';
  const foe=hud.querySelector('.fight-foe');foe.hidden=['path','guard','return'].includes(jester.mode);foe.querySelector('i').style.width=Math.max(0,jester.hp)+'%';
 }
 function updateFists(t,dt){
  // An invitation, once per approach, instead of squaring up on his own.
  {const p=getPlayer(),r=residents.get(jesterId)?.root,near=!!p&&!!r&&Math.hypot(p.position.x-r.position.x,p.position.z-r.position.z)<3.5;
   if(near&&!fighting()&&!invited&&!guard&&ensureJester()){invited=true;say('Fancy a round? Swing first — F.',true);}else if(!near)invited=false;}
  const a=player.attack;
  arms.update(t,dt,{show:fighting()&&!player.down&&canAct(),blocking:player.blocking,hurtAge:t-player.lastHurt,landedAge:t-player.landedAt,leadHand:0,
   attack:a&&{kind:a.kind,hand:a.hand,elapsed:t-a.start,impact:a.spec.impact,recover:a.spec.recover,freeze:a.freeze||0,landed:!!a.landed,missed:!!a.missed}});
 }
 function update(time,dt){
  const t=now();dt=Math.min(dt||.016,.05);let busy=false;
  // Halo-style recovery: five seconds without taking a hit and your health climbs back.
  if(!player.down&&player.hp<100&&t-player.lastHurt>5){player.hp=Math.min(100,player.hp+14*dt);updateHud();busy=true;}
  if(player.attack){const a=player.attack;if(!a.resolved&&t-a.start>=a.spec.impact){a.resolved=true;resolve(a);}if(t-a.start>a.spec.recover+(a.freeze||0))player.attack=null;busy=true;}
  if(player.count){const c=player.count;if(c.pull<1)c.pull=Math.max(0,c.pull-dt*.1);
   if(c.pull>=1){player.count=null;player.down=false;player.ko=false;player.hp=c.downs>1?38:52;player.stamina=100;player.lastHurt=t;ko.hidden=true;shout('BACK UP!','hit');emit('playerUp',{downs:c.downs});if(jester.mode==='taunt'||jester.mode==='engage'){setMode('engage');play('Guard',{fade:.2});}jester.attackReady=t+1.4;updateHud();}
   else if(t-c.at>=9){player.count=null;player.downUntil=t+2.2;emit('playerKO',{});}}
  if(player.down&&t>=player.downUntil){player.down=false;if(player.ko){player.ko=false;player.hp=100;}ko.hidden=true;updateHud();}
  if(player.down){{const c=player.count,strong=ko.querySelector('strong'),n=c?Math.min(9,1+Math.floor(t-c.at)):0;strong.textContent=c?String(n):'KNOCKED OUT';ko.classList.toggle('count',!!c);
    ko.querySelector('span').textContent=c?(matchMedia('(pointer: coarse)').matches?'TAP PUNCH TO GET UP':'TAP F TO GET UP'):player.ko?'Back up in '+Math.ceil(player.downUntil-t)+'…':'';ko.style.setProperty('--rise',c?c.pull:0);
    if(c&&n!==c.said){c.said=n;sfx('block');}}busy=true;}
  const regen=player.blocking?-6:t<player.tiredUntil?12:30;player.stamina=clamp(player.stamina+regen*dt,0,100);
  if(!player.down&&t-player.lastHurt>6&&player.hp<100){player.hp=Math.min(100,player.hp+dt*6);updateHud();busy=true;}
  player.flash=Math.max(0,player.flash-dt*2.2);player.shake=Math.max(0,player.shake-dt*1.8);
  vignette.style.opacity=String(Math.max(player.flash*.85,player.hp<30?.25+.1*Math.sin(t*6):0));
  busy=updateJester(t,dt)||busy;
  // In the ring your eyes follow him, except right after he vanishes: finding him is the trick.
  if(jester.bout&&!player.down&&jester.entry?.root&&jester.mode!=='vanish'&&jester.mode!=='rest'){const q=jester.ragdoll?.active?jester.ragdoll.pelvisPosition():jester.entry.root.position;turnTo(q.x,q.z,1-Math.exp(-dt*(jester.mode==='ko'?2:5.5)));}
  updateFists(t,dt);
  busy=drawCue(t)||busy;busy=drawParty(t,dt)||busy;
  // Speech bubble and KO stars ride the jester's head.
  if(jester.entry?.root&&t<bubbleUntil){bubble.visible=true;{const near=Math.min(1,Math.max(.42,camera.position.distanceTo(headPosition())/4));bubble.scale.set(1.7*near,.53*near,1);bubble.position.copy(headPosition()).y+=.16+.26*near;}/* nose to nose it would fill the screen */bubble.material.opacity=Math.min(1,(bubbleUntil-t)*3);busy=true;}else bubble.visible=false;
  stars.visible=!!jester.entry&&['ko','dizzy','open'].includes(jester.mode);
  if(stars.visible){const head=headPosition().clone();stars.children.forEach((s,i)=>{const a=t*3.2+i*Math.PI/2;s.position.set(head.x+Math.cos(a)*.3,head.y-.25+Math.sin(t*5+i)*.04,head.z+Math.sin(a)*.3);});}
  for(const s of flashes){const age=t-s.userData.born;s.visible=age<.32;if(s.visible){const k=age/.32,size=(s.userData.big?1:.7)*(.6+k*.8)*Math.min(1,Math.max(.4,camera.position.distanceTo(s.position)/3.2));s.scale.set(size,size,1);s.material.opacity=1-k*k;s.material.rotation=k*.3;busy=true;}}
  const visible=fighting()||player.hp<100;hud.hidden=!visible;if(visible)updateHud();
  world.classList.toggle('fighting',visible);
  return busy||fighting()||player.shake>0||player.flash>0;
 }
 function cameraEffect(){
  const t=now(),offset=new T.Vector3(),body=arms.camera();let drop=0,roll=body.roll,pitch=body.pitch,yaw=body.yaw;
  if(body.lunge)offset.addScaledVector(camera.getWorldDirection(tmp).setY(0).normalize(),body.lunge);
  if(player.shake>0&&!reduced)offset.add(tmp2.set(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(player.shake*.05));
  if(player.down){
   const fall=Math.min(1,(t-player.downStart)/.42),rise=Math.max(0,1-(player.downUntil-t)/.75);
   const bounce=fall<1?1-Math.pow(1-fall,3):1+Math.sin((t-player.downStart-.42)*14)*Math.exp(-(t-player.downStart-.42)*6)*.04;
   const amount=bounce*(1-rise*rise*(3-2*rise));drop=1.42*amount;roll+=.95*amount*player.rollSign;pitch+=.55*amount;
  }
  const slip=t-player.dodgeStart;if(slip<.38&&!reduced){const k=Math.sin(slip/.38*Math.PI);drop+=.22*k;roll-=player.dodgeSide*.13*k;}
  return {offset,drop,roll,pitch,yaw};
 }
 return {
  update,key,punch,hurt,cameraEffect,setSkin,
  setNetwork(adapter){network=adapter;},
  canMove:()=>!player.down,
  // A side-step: blows that land in the next 0.35 s miss.
  dodge(){if(player.down)return false;player.dodgeUntil=now()+.35;player.fightUntil=now()+8;sfx('whoosh');requestDraw();return true;},
  // Squaring up: a fight is on, or the jester is close enough to throw a punch at.
  // Squaring up is the player's choice: walking past the jester changes nothing until a punch is thrown (or he is
  // provoked). nearby() is the range where your first punch (F/G, or a click on him) starts the fight.
  engaged(){return fighting();},
  nearby(){const p=getPlayer(),r=residents.get(jesterId)?.root;return !!p&&!!r&&Math.hypot(p.position.x-r.position.x,p.position.z-r.position.z)<3.5;},
  receive(event){return hurt({damage:clamp(Number(event.damage)||0,0,25),direction:new T.Vector3(event.direction?.[0]||0,0,event.direction?.[1]||1).normalize(),kind:['jab','cross','power','tackle'].includes(event.kind)?event.kind:'jab',from:event.from});},
  netState:()=>({hp:Math.round(player.hp),down:player.down,ko:player.ko,block:player.blocking,punch:{seq:player.seq,hand:player.attack?.hand??player.nextHand,kind:player.attack?.kind||'jab'}}),
  inReach(id){if(id!==jesterId||!jester.entry?.root)return false;const p=getPlayer();return !!p&&Math.hypot(p.position.x-jester.entry.root.position.x,p.position.z-jester.entry.root.position.z)<2.3;},
  provoke(){if(ensureJester()){activate();jester.lastProvoked=now();say('provoked',true);requestDraw();}},
  on(name,fn){(listeners[name]??=[]).push(fn);},
  jesterSay(text){if(ensureJester()){say(text,true);requestDraw();}},
  jesterPosition:()=>jester.entry?.root?.position.clone()||null,
  // Ring bouts: the jester is moved to the ring, healed, and stays engaged until someone drops.
  startBout(at,yaw=0){
   if(!ensureJester()||jester.ragdoll?.active)return false;const root=jester.entry.root;
   if(jester.mode==='path')activate();root.visible=true;root.position.set(at.x,groundHeight(at.x,at.z),at.z);root.rotation.set(0,yaw,0);
   const p=getPlayer();if(p)layRing(new T.Vector3((at.x+p.position.x)/2,0,(at.z+p.position.z)/2));
   jester.hp=100;jester.afterKo=false;jester.bout=true;jester.round=1;jester.cue=null;jester.lights=0;jester.lastProvoked=now();setMode('engage');play('Guard',{fade:.1});jester.attackReady=now()+3;
   player.hp=100;player.stamina=100;player.downs=0;player.count=null;player.fightUntil=now()+10;updateHud();say('Ladies, gents and fools… FIGHT!',true);requestDraw();return true;
  },
  // The next round: he is back on his feet with new tricks, and you get some breath back.
  nextRound(n){jester.round=n;jester.hp=100;jester.guard=100;jester.cue=null;jester.lights=0;jester.lastProvoked=now();player.hp=Math.min(100,player.hp+45);player.stamina=100;player.fightUntil=now()+10;setMode('engage');play('Guard',{fade:.15});jester.attackReady=now()+2.4;say(n===2?'That was only the warm-up!':'Bow before the KING of Fools!',true);updateHud();requestDraw();},
  resting:()=>jester.mode==='rest',cheer(){if(jester.entry?.root)cheer();},
  endBout(){jester.bout=false;jester.round=0;jester.cue=null;jester.lastProvoked=-99;ring.at=null;if(ring.mesh)ring.mesh.visible=false;player.count=null;if(jester.entry?.root)jester.entry.root.visible=true;if(jester.mode==='rest'){setMode('return');play('Walk',{fade:.3});}},
  setWraps(on){arms.setWraps?.(on);},
  inspect:()=>({guard:guard?.inspect(now())||null,dist:(()=>{const p=getPlayer(),r=jester.entry?.root;return p&&r?+Math.hypot(p.position.x-r.position.x,p.position.z-r.position.z).toFixed(2):null;})(),ready:+(jester.attackReady-now()).toFixed(2),stats:{...stats},player:{stamina:Math.round(player.stamina),hp:Math.round(player.hp),down:player.down,ko:player.ko,blocking:player.blocking,combo:player.combo,attack:player.attack?.kind||null},jester:{bout:jester.bout,round:jester.round,cue:jester.cue&&{kind:jester.cue.kind,id:jester.cue.id,left:+(jester.cue.at-now()).toFixed(2)},mode:jester.mode,hp:Math.round(jester.hp),animation:jester.current,ragdoll:jester.ragdoll?.inspect()||null},bubble:bubble.visible?bubbleText:null,arms:arms.inspect()})
 };
};
