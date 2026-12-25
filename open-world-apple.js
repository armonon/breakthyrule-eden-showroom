'use strict';
// Nu Apple inside the Free World's dead city: the guns (combat.js), the open match (battle-arena.js) with its loot,
// chests, armour, cash, the Refiner's Fire and falling landmarks, run here on this page's own movement and camera, under
// the match's dead-city rules (o.deadCity): the lodge's brothers and hooded walk about and mind their own business; only a
// shot, a blast or a hand laid on one of them wakes the city. Eight pages: five lie about, three are carried by the
// Masons. open-world-stalker.js reads how many you hold; when he takes you, taken() puts you before the lodge.
// open-world.js makes one of these with the torch night; it is switched on inside the district and off outside it,
// where the building tools are.
(function(G){
const $=id=>document.getElementById(id);
G.createOpenWorldApple=function(h){
 const {T,scene,camera,renderer,garden,layout,dark,phone=false,reduced=false,pos,aim,vel,motion,movement,parkour,held}=h;
 if(!G.createCombat||!G.createBattleArena||!garden)return null;
 let on=false,started=false,greeted=false,starting=null,shake=0,failed=null,inTaken=false,lastHeld=-1,gateOpen=false,hintAt=0;const doorsUp=[];
 const pad=$('city-pads'),goal=$('city-goal');
 G.edenControls?.setContext(()=>on?'battle':'fort');
 const forward=new T.Vector3();
 const place=(x,z,lx,lz)=>{const y=h.floor(x,z)+1.75,d=new T.Vector3(x-pos.x,y-pos.y,z-pos.z);pos.add(d);aim.add(d);vel.set(0,0,0);motion.reset?.();h.setLook(Math.atan2(lx-x,lz-z),0);};
 const combat=G.createCombat({T,scene,camera,renderer,stage:$('scene'),reduced,mobile:phone,requestDraw(){},aimTargets:()=>battle?.aimTargets?.()||[],
  groundAt:(x,z,y)=>on?parkour.floorAt(x,z,y):null,canAct:()=>on&&!h.busy()&&battle.canAct(),
  onAction(a){if(a==='shoot'){dark.flash(1);battle.dead_city.provoke('shot');}},
  onExplosion:(...a)=>{dark.flash(2.4);shake=Math.max(shake,.8);battle.dead_city.provoke('shot');battle.onExplosion(...a);},
  shotHook:(...a)=>battle.shotHook(...a),heldStrike:(...a)=>battle.heldStrike(...a),holding:()=>!!battle.hold(),
  // This page's look is measured from south, the guns' from north.
  getLook:()=>({yaw:Math.PI-h.yaw(),pitch:h.pitch()}),setLook:(y,p)=>h.setLook(Math.PI-y,p),placePlayer:place,
  movement(){const m=motion.inspect(),c=[...held];return {sprinting:held.has('shift')&&held.has('w'),airborne:m.airborne,crouch:movement.crouchAmount||0,slide:movement.slide?.kind==='slide'?1:0,momentum:movement.momentum?.()||0,move:movement.traversal?.()?.kind||null};},
  keepLock:()=>!phone,hitStop(){},
  // The gun is lit by the torch beside it, and by nothing when that is off.
  viewLight(o){const k=dark.level;o.sky.setRGB(.10,.095,.085).multiplyScalar(.12+k);o.ground.setRGB(.07,.06,.05).multiplyScalar(.12+k);o.key.setRGB(1,.92,.8).multiplyScalar(.85*k);camera.getWorldDirection(forward);o.keyDir.copy(forward).negate();o.keyDir.y+=.5;o.rim.setRGB(.3,.28,.25).multiplyScalar(k*.5);o.rimDir.copy(forward);o.env=.02+.09*k;return true;}});
 const note=(...a)=>battle.dead_city.note(...a);
 const R={
  onChaos(why){note('YOU WOKE THE CITY',why==='attack'?'They saw what you did':'They heard the shot','RUN, HIDE OR FIGHT · IT PASSES WHEN THEY LOSE YOU');shake=.3;h.sound?.play('bone-crack',{gain:.25});},
  onCalm(){note('THE CITY GOES QUIET','They have lost you','PUT THE GUN AWAY');},
  onBreakIn(){note('THE DOOR IS DOWN','Get inside','HE IS COMING');},
  onHome(){inTaken=false;h.home?.();note('THE PAGES ARE HOME','The Moon Temple has all eight','+$1,500 · THE CITY HIDES THEM AGAIN');},
  onFree(){inTaken=false;gate(false);note('OUT AGAIN','They let you walk','THE PAGES ARE BACK IN THE CITY');}
 };
 const battle=G.createBattleArena({T,scene,camera,combat,garden,layout,deadCity:R,parkour:()=>parkour,hudHost:document.body,playerAnchor:()=>pos,requestDraw(){},placePlayer:place,setNight(){},
  canUse:()=>true,terrainY:null,movement:()=>({airborne:motion.inspect().airborne,momentum:movement.momentum?.()||0,velocity:vel,crouched:(movement.crouchAmount||0)>.5}),playerVelocity:()=>vel,
  onImpact(p,k=1){shake=Math.max(shake,Math.min(1,k*.5));},onHold(v){if(v)vel.set(0,0,0);},onDeath(){held.clear();vel.set(0,0,0);},
  onTakedown(stage,i={}){if(stage==='step'){pos.x=i.x;pos.z=i.z;vel.set(0,0,0);h.setLook(i.yaw,-.1);}}});
 const city=battle.dead_city;
 function gate(open){if(open===gateOpen)return;gateOpen=open;garden.pyramid.setPages(open?8:0);}
 // The temple's door is solid while it hangs.
 function doors(){const now=city.doors();if(now.length===doorsUp.length)return;const W=garden.district.walls;for(const w of doorsUp.splice(0)){const i=W.indexOf(w);if(i>=0)W.splice(i,1);}for(const w of now){W.push(w);doorsUp.push(w);}W.revision=(W.revision||0)+1;h.wallsChanged();}
 async function begin(){if(started)return;if(!starting)starting=(async()=>{await battle.start({walkIn:true});combat.holster();started=true;if(phone)combat.setTouch(true);
   const fx=scene.getObjectByName('Combat effects');if(fx)fx.userData.selfLit=true;
   // Candles burn in the hall whatever the torch does; they are the only other light there is.
   scene.traverse(o=>{if(o.isMesh&&o.material?.color?.getHex?.()===0xffd599&&o.material.isMeshBasicMaterial)o.userData.selfLit=o.material.userData.selfLit=true;});
   })().catch(e=>{failed=e;console.error('The dead city could not start.',e);document.body.classList.remove('battle-on','dead-city');on=false;});return starting;}
 function set(v){
  if(v===on||failed)return;on=v;document.body.classList.toggle('dead-city',on);if(phone)document.body.classList.toggle('touch-play',on);if(pad)pad.hidden=!on||!phone;if(goal)goal.hidden=!on;held.clear();
  if(on){if(!started)begin();else battle.enter().then(()=>combat.holster());}else if(started)battle.suspend();}
 function goalCard(){const n=city.held(),c=city.chaos(),hall=city.hall()!=='idle'&&inTaken;
  const line=hall?'Walk out through the gate':c>0?'They are after you':city.ramming()?(phone?'USE: break the door down':'F: break the door down'):n>=8?'Break into the Moon Temple':n>4?'He is looking for you':'Find the pages';
  const t=n+'|'+line+'|'+city.rammed();if(goal&&goal.dataset.t!==t){goal.dataset.t=t;goal.classList.toggle('hot',c>0||n>4);goal.innerHTML=`<div><b>PAGES</b><strong>${n}<small>/8</small></strong></div><p>${Array.from({length:8},(_,i)=>`<i class="${i<n?'have':''}"></i>`).join('')}</p><span>${line}</span>`;}
  if(n!==lastHeld){if(lastHeld>=0&&n>lastHeld){if(n===5)setTimeout(()=>on&&note('FIVE PAGES','Something has noticed you','WHEN THE SCREEN FLASHES, RUN'),2600);if(n===8)setTimeout(()=>on&&note('ALL EIGHT PAGES','Break into the Moon Temple','HE WILL NOT STOP NOW'),2600);}lastHeld=n;}}
 let cardAt=0;
 function update(dt,now){
  shake=Math.max(0,shake-dt*2);if(!on||!started)return;if(!greeted&&!h.busy()){greeted=true;note('THE DEAD CITY','Find the eight lost pages','FIVE LIE IN THE STREETS · THE MASONS CARRY THREE · THE MOON TEMPLE WANTS THEM ALL');}battle.update(now/1000,dt);combat.update(now/1000,dt);
  if(now>cardAt){cardAt=now+150;goalCard();doors();const near=dressNear();if(pad&&phone)pad.classList.toggle('armed',combat.armed());void near;}
 }
 function dressNear(){return null;}
 // Phones: the buttons press what the keyboard presses.
 const tap=(code,key,type='keydown')=>document.dispatchEvent(new KeyboardEvent(type,{code,key,bubbles:true,cancelable:true}));
 if(pad)for(const b of pad.querySelectorAll('button')){const k=b.dataset.city;
  const down=e=>{e.preventDefault();e.stopPropagation();b.classList.add('down');if(k==='fire'){if(!combat.armed()&&started)combat.equip('pistol');else combat.touchFire(true);}else if(k==='aim')combat.toggleZoom();else if(k==='use')tap('KeyF','f');else if(k==='swap')combat.cycle();else if(k==='bash')combat.touchMeleeDown();else if(k==='nade')tap('KeyG','g');else if(k==='reload')tap('KeyR','r');else if(k==='away')combat.holster();else h.pad(k,true);};
  const up=e=>{e.preventDefault();b.classList.remove('down');if(k==='fire')combat.touchFire(false);else if(k==='bash')combat.touchMeleeUp();else h.pad(k,false);};
  b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);}
 // X puts the gun away; from empty hands it draws (combat.js only knows the first half).
 addEventListener('keydown',e=>{if(e.code==='KeyX'&&on&&started&&!e.repeat&&!combat.armed()&&!h.busy()){e.stopImmediatePropagation();combat.equip('pistol');}},true);
 return {set,begin,update,render(){if(on&&started)combat.render();},combat,battle,city,note,get on(){return on;},get ready(){return started;},get failed(){return failed;},get shake(){return shake;},armed:()=>on&&combat.armed(),touchLook:(x,y)=>combat.touchLook(x,y),
  dead:()=>on&&battle.dead(),pages:()=>started?city.held():0,inHall:()=>inTaken||started&&city.hall()!=='idle',
  // He took you: straight into the circle, wherever you were.
  async taken(){if(failed)return false;inTaken=true;if(!on)set(true);await begin();gate(true);city.taken();setTimeout(()=>on&&note('THE LODGE IS IN SESSION','He gave them your pages','THE GATE BEHIND YOU IS OPEN · WALK OUT'),2300);return true;},
  fallDamage(d){if(on&&started)battle.fallDamage(d);},
  inspect:()=>({on,started,failed:failed?.message||null,held:city.held(),chaos:+city.chaos().toFixed(1),hall:city.hall(),gate:gateOpen,armed:combat.armed(),lodge:started?city.lodge():[],doors:doorsUp.length})};
};
})(window);
