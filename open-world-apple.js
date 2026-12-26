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
 const note=(...a)=>battle.dead_city.note(...a),hunt=G.OpenWorldHunt||null;// Dementor Mad: you and him, nobody else
 const R={
  alone:!!hunt,
  onChaos(why){note('YOU WOKE THE CITY',why==='attack'?'They saw what you did':'They heard the shot','RUN, HIDE OR FIGHT · IT PASSES WHEN THEY LOSE YOU');shake=.3;h.sound?.play('bone-crack',{gain:.25});},
  onCalm(){note('THE CITY GOES QUIET','They have lost you','PUT THE GUN AWAY');},
  onBreakIn(){note('THE DOOR IS DOWN','Get inside','HE IS COMING');},
  onHome(){inTaken=false;h.home?.();if(hunt){hunt.end(true,8);return;}note('THE PAGES ARE HOME','The Moon Temple has all eight','+$1,500 · THE CITY HIDES THEM AGAIN');},
  onFree(){inTaken=false;gate(false);note('OUT AGAIN','They let you walk','THE PAGES ARE BACK IN THE CITY');}
 };
 const battle=G.createBattleArena({T,scene,camera,combat,garden,layout,deadCity:R,parkour:()=>parkour,hudHost:document.body,playerAnchor:()=>pos,requestDraw(){},placePlayer:place,setNight(){},
  canUse:()=>true,terrainY:null,movement:()=>({airborne:motion.inspect().airborne,momentum:movement.momentum?.()||0,velocity:vel,crouched:(movement.crouchAmount||0)>.5}),playerVelocity:()=>vel,
  onImpact(p,k=1){shake=Math.max(shake,Math.min(1,k*.5));},onHold(v){if(v)vel.set(0,0,0);},onDeath(){held.clear();vel.set(0,0,0);},
  onTakedown(stage,i={}){if(stage==='step'){pos.x=i.x;pos.z=i.z;vel.set(0,0,0);h.setLook(i.yaw,-.1);}}});
 const city=battle.dead_city;
 function gate(open){if(open===gateOpen)return;gateOpen=open;garden.pyramid.setPages(open?8:0);}
 // The temple's door is solid while it hangs.
 function doors(){const now=city.doors();if(now.length===doorsUp.length)return;const W=garden.district.walls;for(const w of doorsUp.splice(0)){const i=W.indexOf(w);if(i>=0)W.splice(i,1);}for(const w of now){w.extra=true;/* the door's, not the building's: a landmark that arrives late must not cut it up (night-district.js), or it stays shut for good */W.push(w);doorsUp.push(w);}W.revision=(W.revision||0)+1;h.wallsChanged();}
 async function begin(){if(started)return;if(!starting)starting=(async()=>{await battle.start({walkIn:true});combat.holster();started=true;if(phone)combat.setTouch(true);
   const fx=scene.getObjectByName('Combat effects');if(fx)fx.userData.selfLit=true;
   // Candles burn in the hall whatever the torch does; they are the only other light there is.
   scene.traverse(o=>{if(o.isMesh&&o.material?.color?.getHex?.()===0xffd599&&o.material.isMeshBasicMaterial)o.userData.selfLit=o.material.userData.selfLit=true;});
   })().catch(e=>{failed=e;console.error('The dead city could not start.',e);document.body.classList.remove('battle-on','dead-city');on=false;});return starting;}
 function set(v){
  if(v===on||failed)return;on=v;document.body.classList.toggle('dead-city',on);if(phone)document.body.classList.toggle('touch-play',on);if(pad)pad.hidden=!on||!phone;if(goal)goal.hidden=!on;held.clear();
  sheet.hide();clue.sheetAt=performance.now()+5000;if(on){if(!started)begin();else battle.enter().then(()=>combat.holster());}else if(started)battle.suspend();}
 function goalCard(){const n=city.held(),c=city.chaos(),hall=city.hall()!=='idle'&&inTaken;
  const line=hall?'Walk out through the gate':c>0?'They are after you':city.ramming()?(phone?'USE: break the door down':'F: break the door down'):n>=8?'Break into the Moon Temple':n>4?'He is looking for you':clue.d<13?(clue.masons?'He has a page on him':'Paper, very close'):clue.d<34?(clue.masons?'A Mason is near':'You can hear paper'):clue.masons?'The Masons carry the rest':'Follow the loose paper';
  const t=n+'|'+line+'|'+city.rammed();if(goal&&goal.dataset.t!==t){goal.dataset.t=t;goal.classList.toggle('hot',c>0||n>4);goal.innerHTML=`<div><b>PAGES</b><strong>${n}<small>/8</small></strong></div><p>${Array.from({length:8},(_,i)=>`<i class="${i<n?'have':''}"></i>`).join('')}</p><span>${line}</span>`;}
  if(n!==lastHeld){if(lastHeld>=0&&n>lastHeld){if(n===5)setTimeout(()=>on&&note('FIVE PAGES','Something has noticed you','WHEN THE SCREEN FLASHES, RUN'),2600);if(n===8)setTimeout(()=>on&&note('ALL EIGHT PAGES','Break into the Moon Temple','HE WILL NOT STOP NOW'),2600);}lastHeld=n;}}
 let cardAt=0;
 /* What leads to a page. Nothing points at one. But a page is paper, and paper moves: a dry rustle to the side where it
    lies, sooner and louder as you come near; your torch dips once when one is close; and from further off a loose sheet
    blows past you down the street, the way you would have to walk. When the five in the streets are gone, it is the
    Masons who rustle. */
 const clue={near:null,d:1e9,rustleAt:0,sheetAt:0,seen:0,walkAt:0,walk:0,walkTo:null};
 const sheet=(()=>{const W=9,H=12,g=new T.PlaneGeometry(.30,.42,4,5),c=document.createElement('canvas');c.width=192;c.height=256;const x=c.getContext('2d');x.fillStyle='#d9cdae';x.fillRect(0,0,192,256);x.fillStyle='#3a332a';x.fillRect(14,14,164,20);x.globalAlpha=.75;for(const q of [14,74,134])for(let y=48;y<244;y+=6)if(!(q===74&&y<120))x.fillRect(q,y,44-(y*7%13),2.4);x.fillRect(74,48,44,64);void W;void H;
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.Mesh(g,new T.MeshStandardMaterial({map:t,roughness:.95,metalness:0,side:T.DoubleSide,envMapIntensity:0}));m.name='Loose sheet';m.raycast=()=>{};m.userData.noHit=true;m.castShadow=!phone;m.visible=false;scene.add(m);
  const flat=g.attributes.position.array.slice();let path=null,len=0,s=0,life=0,wob=0;
  const at=(d,out)=>{let k=0;while(k<path.length-2&&d>path[k+1].s){k++;}const a=path[k],b=path[k+1],q=Math.max(0,Math.min(1,(d-a.s)/Math.max(.01,b.s-a.s)));out.set(a.x+(b.x-a.x)*q,0,a.z+(b.z-a.z)*q);return out;},p=new T.Vector3();
  return {mesh:m,get flying(){return !!path;},get lying(){return !path&&m.visible;},
   // It lifts off the ground before you, where you are looking, and goes along the way on foot to (x,z): on down the
   // street, or past your shoulder when the way is behind you. Where the wind drops it, it lies until the next gust.
   fly(x,z){const y=h.yaw();let r=null,a=null;if(m.visible&&Math.hypot(m.position.x-pos.x,m.position.z-pos.z)<7){const q=city.route(m.position.x,m.position.z,x,z);if(q&&q.length>2){r=q;a={x:m.position.x,z:m.position.z};}}if(!r)for(const [d,o] of [[5,0],[4,.35],[4,-.35],[2.6,0]]){const sx=pos.x+Math.sin(y+o)*d,sz=pos.z+Math.cos(y+o)*d,q=city.route(sx,sz,x,z);if(q&&q.length>2&&Math.hypot(q[0].x-sx,q[0].z-sz)<2&&city.route(pos.x,pos.z,sx,sz)?.length){r=q;a={x:sx,z:sz};break;}}
    if(!r){r=city.route(pos.x,pos.z,x,z);if(!r||r.length<3)return false;a={x:pos.x+Math.sin(y)*.8,z:pos.z+Math.cos(y)*.8};}path=[{...a,s:0}];for(const n of r){const l=path[path.length-1],d=Math.hypot(n.x-l.x,n.z-l.z);if(d<.5)continue;path.push({x:n.x,z:n.z,s:l.s+d});if(l.s+d>24)break;}
    if(path.length<3){path=null;return false;}len=path[path.length-1].s;s=0;life=0;wob=Math.random()*9;m.visible=true;return true;},
   update(dt){if(!path)return;life+=dt;const gust=.55+.45*Math.sin(life*1.7+wob)+.25*Math.sin(life*4.1);s+=dt*(1.6+2.6*Math.max(0,gust))*(len-s<3?.45:1)*Math.min(1,.12+life*.55)*Math.max(.06,Math.min(1,(14-Math.hypot(m.position.x-pos.x,m.position.z-pos.z))/6));/* fall behind and it dances on the spot until you come */if(s>=len-.1||life>20){path=null;m.position.y=h.floor(m.position.x,m.position.z)+.03;m.rotation.set(-Math.PI/2+.05,0,wob);return;}
    at(s,p);const lift=.06+.35*Math.max(0,1-life/2.2)*Math.min(1,life*2)+.75*Math.max(0,Math.sin(life*1.35+wob))**2+.12*Math.max(0,Math.sin(life*5));m.position.set(p.x+Math.sin(life*2.2+wob)*.35,h.floor(p.x,p.z)+lift,p.z+Math.cos(life*1.9+wob)*.3);
    m.rotation.set(-1.45+Math.sin(life*2.6)*.9*Math.min(1,lift*2),life*1.8+Math.sin(life*1.3)*1.4,Math.sin(life*3.3)*.7*Math.min(1,lift*2));const a=g.attributes.position.array;for(let i=0;i<a.length;i+=3)a[i+2]=Math.sin(flat[i+1]*9+life*13)*.022+Math.sin(flat[i]*11+life*9)*.014;g.attributes.position.needsUpdate=true;if(!(life*60&3))g.computeVertexNormals();},
   hide(){path=null;m.visible=false;}};})();
 function clues(dt,now){
  sheet.update(dt);if(now<clue.at)return;clue.at=now+200;
  if(city.held()>=8||city.hall()!=='idle'||city.chaos()>0||battle.dead()){clue.near=null;clue.d=1e9;return;}
  const lying=city.pageSpots();let list=lying.map(q=>({x:q[0],z:q[2]}));clue.masons=!list.length;if(clue.masons)list=city.lodge().filter(b=>b.pages>0&&!b.hall);
  let best=null,bd=1e9;for(const q of list){const d=Math.hypot(q.x-pos.x,q.z-pos.z);if(d<bd){bd=d;best=q;}}clue.near=best;if(!best){clue.d=1e9;return;}
  // How far on foot: a page behind a wall is not close, whatever the straight line says. Asked again once a second.
  if(bd<34&&(now>clue.walkAt||clue.walkTo!==best.x+best.z)){clue.walkAt=now+1000;clue.walkTo=best.x+best.z;clue.walk=bd;let w=0;for(const [dx,dz] of [[0,0],[1.8,0],[-1.8,0],[0,1.8],[0,-1.8]]){const r=city.route(pos.x,pos.z,best.x+dx,best.z+dz);if(r&&r.length>1){let l={x:pos.x,z:pos.z};for(const q of r){w+=Math.hypot(q.x-l.x,q.z-l.z);l=q;}break;}}clue.walk=Math.max(bd,w);}
  clue.d=bd<34?Math.max(bd,clue.walk>bd*1.6?clue.walk:bd):bd;
  const a=Math.atan2(best.x-pos.x,best.z-pos.z)-h.yaw(),pan=-Math.sin(a),k=Math.max(0,1-bd/34);
  if(k>0&&now>clue.rustleAt){clue.rustleAt=now+(5200-3900*k)*(.8+Math.random()*.4);h.sound?.rustle({gain:.05+.5*k*k,pan});if(bd<11&&!clue.masons)dark.shiver?.(.4+.5*(1-bd/11));}
  // A page tight against a wall has no way on foot to its very spot: then the ground round it is tried, then the next page.
  // Walk to where it lies and the wind takes it on, so one sheet can be followed all the way.
  if(sheet.lying&&Math.hypot(sheet.mesh.position.x-pos.x,sheet.mesh.position.z-pos.z)<4.5)clue.sheetAt=Math.min(clue.sheetAt,now+700);
  if(clue.d>13&&now>clue.sheetAt&&!sheet.flying){const n=clue.tries=(clue.tries||0)%27,ring=n%9,g=n<9?best:list.sort((p,q)=>Math.hypot(p.x-pos.x,p.z-pos.z)-Math.hypot(q.x-pos.x,q.z-pos.z))[Math.min(list.length-1,n/9|0)],b=ring*Math.PI/4,w=ring?1.8:0;
   if(sheet.fly(g.x+Math.sin(b)*w,g.z+Math.cos(b)*w)){clue.sheetAt=now+15000;clue.tries=0;clue.to=g;}else{clue.sheetAt=now+250;clue.tries++;}if(sheet.flying)h.sound?.rustle({gain:.22,pan:.3});}
 }
 function update(dt,now){
  shake=Math.max(0,shake-dt*2);if(!on||!started)return;if(!greeted&&!h.busy()){greeted=true;if(hunt)note(hunt.NAME.toUpperCase(),'Find the eight pages','HE IS IN HERE WITH YOU · LISTEN FOR PAPER');else note('THE DEAD CITY','Find the eight lost pages','THE WIND BLOWS THE WAY YOU MUST GO · LISTEN FOR PAPER');}battle.update(now/1000,dt);combat.update(now/1000,dt);clues(dt,now);
  if(now>cardAt){cardAt=now+150;goalCard();doors();if(pad&&phone)pad.classList.toggle('armed',combat.armed());document.body.classList.toggle('empty-hands',!combat.armed()&&!gun());}
 }
 const gun=()=>combat.arsenal.inspect?.()?.owned?.find(id=>id!=='axe')||null;
 // Phones: the buttons press what the keyboard presses.
 const tap=(code,key,type='keydown')=>document.dispatchEvent(new KeyboardEvent(type,{code,key,bubbles:true,cancelable:true}));
 if(pad)for(const b of pad.querySelectorAll('button')){const k=b.dataset.city;
  const down=e=>{e.preventDefault();e.stopPropagation();b.classList.add('down');if(k==='fire'){if(!combat.armed()&&started&&gun())combat.equip(gun());else combat.touchFire(true);}else if(k==='aim')combat.toggleZoom();else if(k==='use')tap('KeyF','f');else if(k==='swap')combat.cycle();else if(k==='bash')combat.touchMeleeDown();else if(k==='nade')tap('KeyG','g');else if(k==='reload')tap('KeyR','r');else if(k==='away')combat.holster();else h.pad(k,true);};
  const up=e=>{e.preventDefault();b.classList.remove('down');if(k==='fire')combat.touchFire(false);else if(k==='bash')combat.touchMeleeUp();else h.pad(k,false);};
  b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up);}
 // X puts the gun away; from empty hands it draws (combat.js only knows the first half).
 addEventListener('keydown',e=>{if(e.code==='KeyX'&&on&&started&&!e.repeat&&!combat.armed()&&!h.busy()){e.stopImmediatePropagation();combat.equip(gun()||'fists');}},true);
 return {set,begin,update,render(){if(on&&started)combat.render();},combat,battle,city,note,get on(){return on;},get ready(){return started;},get failed(){return failed;},get shake(){return shake;},armed:()=>on&&combat.armed(),touchLook:(x,y)=>combat.touchLook(x,y),
  dead:()=>on&&battle.dead(),pages:()=>started?city.held():0,inHall:()=>inTaken||started&&city.hall()!=='idle',
  // He took you: straight into the circle, wherever you were.
  async taken(){if(failed)return false;if(hunt){hunt.end(false,city.held());return true;}inTaken=true;if(!on)set(true);await begin();gate(true);city.taken();setTimeout(()=>on&&note('THE LODGE IS IN SESSION','He gave them your pages','THE GATE BEHIND YOU IS OPEN · WALK OUT'),2300);return true;},
   // Dementor Mad: the same city with the pages scattered afresh and the temple's door back on.
  async again(){if(failed)return;lastHeld=-1;greeted=false;sheet.hide();clue.near=null;clue.d=1e9;clue.sheetAt=performance.now()+5000;await battle.start({walkIn:true});combat.holster();h.wallsChanged();},
  fallDamage(d){if(on&&started)battle.fallDamage(d);},
  clue:()=>({d:clue.d,to:clue.to||null,tries:clue.tries||0,near:clue.near,masons:!!clue.masons,flying:sheet.flying,sheet:sheet.mesh.position.toArray()}),
  inspect:()=>({on,started,failed:failed?.message||null,held:city.held(),chaos:+city.chaos().toFixed(1),hall:city.hall(),gate:gateOpen,armed:combat.armed(),lodge:started?city.lodge():[],doors:doorsUp.length})};
};
})(window);
