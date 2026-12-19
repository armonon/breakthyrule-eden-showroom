'use strict';
// The door at the far end of the museum's Gallery Two (museum.js buildEndDoor). Open it (E, the USE button, a tap on the
// door or its prompt) and the white gives way to sky: you fall out of it back into Eden over the spawn, tumbling as a
// ragdoll seen through your own eyes (app.js fallDown → character-motion.js knockdown with `drop` and `lie`, the camera
// riding the head in player-body.js), land on the lawn, lie there a moment and get up with control back. No damage.
// Reduced motion (or no body to ragdoll): a white fade and a short drop instead. Browser only, so Math.random is fine.
window.createMuseumFall=function createMuseumFall(T,h){
 // h: museum, stage, camera, targetPosition, targetAim, motion, walkVelocity, keys, viewport, reduced, finePointer,
 // playerBody, fallDown(dir,strength,opts), leave() (back to Eden's spawn, free view), landing() ({position,aim}),
 // groundHeight(Vector3), blocked(Vector3) (the walking obstacles), modalOpen(), canUse(), requestDraw.
 // FLIGHT: seconds of fall times the extra the topple adds, so the drift sideways ends near the spawn.
 const door=h.museum.endDoor,DROP=46,LIE=1.4,FLIGHT=5;
 let phase=null,t=0,landed=false,armTries=0;
 const prompt=document.createElement('button');prompt.id='museum-door-prompt';prompt.type='button';prompt.hidden=true;h.stage.after(prompt);
 prompt.onclick=()=>{open();h.stage.querySelector('canvas')?.focus?.({preventScroll:true});};
 const veil=document.createElement('div');veil.setAttribute('aria-hidden','true');
 veil.style.cssText='position:fixed;inset:0;background:#fff;pointer-events:none;z-index:40;opacity:0;transition:opacity .25s ease-in';document.body.append(veil);
 const sfx=(key,gain=1)=>{try{window.btrSfx?.(key,{gain});}catch{}};
 const near=()=>!!h.museum.inside(h.targetPosition)&&door.near(h.targetPosition);
 function open(){
  if(phase||!h.canUse()||!door.near(h.targetPosition,6))return false;
  phase='opening';t=0;landed=false;armTries=0;prompt.hidden=true;
  h.keys.clear();h.walkVelocity.set(0,0,0);sfx('door-open',.9);
  veil.style.transition='opacity .3s ease-in';veil.style.opacity='1';h.requestDraw();return true;
 }
 // Out of the museum by the ordinary road home (app.js go('spawn')): the pocket world hides and unloads as soon as the
 // camera is no longer in it. Then the capsule goes to where the fall will end (shifted back along the drift).
 let drift=new T.Vector3();
 function arrive(){
  h.leave();
  const {position,aim}=h.landing(),tumble=!h.reduced;
  // Sideways drift in a fan pointing away from the pond (east of the spawn), so an overshoot ends on open lawn.
  const a=Math.PI*.75+(Math.random()-.5)*2.1,speed=tumble?.4+Math.random()*.8:0;drift.set(Math.cos(a)*speed,0,Math.sin(a)*speed);
  const fall=tumble?FLIGHT:0,at=new T.Vector3(position.x-drift.x*fall,0,position.z-drift.z*fall);
  h.targetPosition.set(at.x,h.groundHeight(at)+1.75,at.z);h.targetAim.set(aim.x-position.x+at.x,aim.y,aim.z-position.z+at.z);
  h.camera.position.copy(h.targetPosition);h.motion.reset();h.walkVelocity.set(0,0,0);h.keys.clear();
  phase=tumble?'arm':'drop';t=0;if(!tumble)shortDrop();h.requestDraw();
 }
 function startTumble(){
  const m=h.playerBody?.model?.();
  if(!m?.root?.visible||m.root.position.distanceToSquared(new T.Vector3(h.targetPosition.x,h.targetPosition.y-1.75,h.targetPosition.z))>1)return false;
  const up=3+Math.random()*3,dir=drift.lengthSq()>1e-4?drift.clone():new T.Vector3(0,0,1);
  // A small toss up and the drift sideways; the launch's spin (4-8 rad/s, either way) does the tumbling.
  return h.fallDown(dir,.25+Math.random()*.35,{launch:new T.Vector3(drift.x,up,drift.z),drop:DROP,lie:LIE});
 }
 function shortDrop(){
  // A white fade over a short drop of a couple of metres, nothing turning.
  const lift=2.2;h.motion.set(lift,0);h.targetPosition.y+=lift;h.targetAim.y+=lift;h.camera.position.copy(h.targetPosition);
  veil.style.transition='opacity .9s ease-out';veil.style.opacity='0';
 }
 function update(dt){
  if(!phase){
   const show=near()&&h.canUse()&&!h.modalOpen();let point=null;
   if(show){point=door.point().project(h.camera);}
   const hidden=!show||point.z<-1||point.z>1||Math.abs(point.x)>.95||Math.abs(point.y)>.9;
   if(prompt.hidden!==hidden)prompt.hidden=hidden;
   if(!hidden){const label='OPEN THE DOOR'+(h.finePointer?'  (E)':'');if(prompt.textContent!==label)prompt.textContent=label;
    prompt.style.left=T.MathUtils.clamp((point.x+1)*h.viewport.width/2,110,h.viewport.width-110)+'px';prompt.style.top=Math.max(125,(1-point.y)*h.viewport.height/2-10)+'px';}
   return false;
  }
  t+=dt;h.requestDraw(); // keep frames coming (with reduced motion the loop otherwise sleeps when nothing moves)
  if(phase==='opening'){if(t>.32)arrive();return true;}
  if(phase==='arm'){
   if(startTumble()){phase='fall';t=0;veil.style.transition='opacity .7s ease-out';veil.style.opacity='0';sfx('scream-fall',.9);h.whoosh?.(1);}
   else if(++armTries>40){phase='drop';t=0;shortDrop();} // no body to throw (still loading): the gentle version
   return true;
  }
  if(phase==='drop'){
   if(t>1.2&&!h.motion.inspect().airborne)finish();return true;
  }
  if(phase==='fall'){
   // The head nears the lawn: the thump of landing (once), then lying there until the body gets itself up.
   if(!landed&&height()<.9){landed=true;sfx('body-fall',1);sfx('land-hard',.7);}
   if(t>.5&&!h.playerBody?.downed?.())finish();
   else if(t>16)finish();
   h.requestDraw();return true;
  }
  return false;
 }
 // How high the body's head is over the ground it is falling to (the camera is back on the capsule at this point of a frame).
 const headAt=new T.Vector3();
 function height(){const head=h.playerBody?.model?.()?.byName?.head;return head?head.getWorldPosition(headAt).y-(h.targetPosition.y-1.75):Infinity;}
 // Got up inside something (a planter, a bench): step out to the nearest clear spot so the walk is not stuck.
 function clear(){
  if(!h.blocked?.(h.targetPosition))return;const probe=new T.Vector3();
  for(let r=.3;r<=4;r+=.3)for(let i=0;i<16;i++){const a=i/16*Math.PI*2;probe.set(h.targetPosition.x+Math.cos(a)*r,h.targetPosition.y,h.targetPosition.z+Math.sin(a)*r);
   if(!h.blocked(probe)){const dx=probe.x-h.targetPosition.x,dz=probe.z-h.targetPosition.z;h.targetPosition.x+=dx;h.targetPosition.z+=dz;h.targetAim.x+=dx;h.targetAim.z+=dz;return;}}
 }
 function finish(){if(phase==='fall')clear();phase=null;t=0;h.keys.clear();h.walkVelocity.set(0,0,0);veil.style.opacity='0';h.requestDraw();}
 return {open,update,near,
  active:()=>!!phase,
  // The body is in the air: how high above the ground its eyes are, for other visitors (app.js bodyPose).
  air:()=>phase==='fall'&&!landed?Math.max(0,height()-1.5):0,
  inspect:()=>({phase,t:+t.toFixed(2),landed,near:near(),prompt:!prompt.hidden,drift:drift.toArray().map(v=>+v.toFixed(2)),camera:h.camera.position.toArray().map(v=>+v.toFixed(2)),feet:h.targetPosition.toArray().map(v=>+v.toFixed(2)),downed:!!h.playerBody?.downed?.(),inMuseum:!!h.museum.inside(h.camera.position),head:+Math.min(999,height()).toFixed(2)})};
};
