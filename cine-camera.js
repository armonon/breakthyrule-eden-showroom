'use strict';
// Set-piece camera: music-video framing for a few moments, laid over whatever view you are playing in.
//
// - Stealth takedown: a hard cut to a low, wide angle beside the pair with a slight Dutch tilt, a slow push in, the
//   clock slowing for the drop and a short freeze frame at the end before the cut back.
// - A kill that matters (a finisher, a triple kill or more, a spree): a low orbit round the one who fell, the clock at a
//   crawl for a moment.
//
// Like the shoulder camera and the view sway, the shot only exists while drawing: apply() puts the camera on the shot
// after the frame's view is built, remove() puts it back before the next frame's game logic, so aiming, interaction and
// movement never see it. Movement stays relative to where you face, not to the shot.
(function(root){
 function createCineCamera(T,{clockScale=1,reduced=false,enabled=()=>true,clear=null}={}){
  const UP=new T.Vector3(0,1,0),m4=new T.Matrix4(),qShot=new T.Quaternion(),qRoll=new T.Quaternion(),fwdAxis=new T.Vector3(0,0,-1);
  const saved={pos:new T.Vector3(),quat:new T.Quaternion(),fov:70,placed:false};
  const pose={pos:new T.Vector3(),look:new T.Vector3(),fov:60,roll:0};
  const tmp=new T.Vector3(),tmp2=new T.Vector3(),side=new T.Vector3(),fwd=new T.Vector3();
  let shot=null,wasShot=false,k=0,lastNow=0,cutPending=false,stats={takedowns:0,kills:0,lastShot:null};
  let killCool=0;
  const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  // Distance free along a ray (clear(origin,dir,far) → metres, Infinity when open).
  const room=(from,to)=>{if(!clear)return Infinity;tmp2.subVectors(to,from);const d=tmp2.length();if(d<1e-3)return Infinity;return clear(from.clone(),tmp2.divideScalar(d).clone(),d);};
  function placeShot(cam){
   m4.lookAt(pose.pos,pose.look,UP);qShot.setFromRotationMatrix(m4);
   if(pose.roll){qRoll.setFromAxisAngle(fwdAxis,pose.roll);qShot.multiply(qRoll);}
   if(k>=.999){cam.position.copy(pose.pos);cam.quaternion.copy(qShot);cam.fov=pose.fov;}
   else{cam.position.lerp(pose.pos,k);cam.quaternion.slerp(qShot,k);cam.fov+=(pose.fov-cam.fov)*k;}
  }
  // --- Takedown ---
  function takedownPose(s,p){
   const yaw=s.yaw;fwd.set(Math.sin(yaw),0,Math.cos(yaw));side.set(Math.cos(yaw),0,-Math.sin(yaw)).multiplyScalar(s.side);
   const c=tmp.set(s.x,s.feet,s.z).addScaledVector(fwd,.55);
   const push=ease(p),dist=2.7-.8*push;
   pose.pos.copy(c).addScaledVector(side,dist).addScaledVector(fwd,.9-.4*push).addScaledVector(UP,.32+.12*push);
   pose.look.copy(c).addScaledVector(UP,.95-.35*ease((p-.55)/.45));
   pose.fov=80-16*push;pose.roll=reduced?0:.075*s.side*(1-.4*push);
  }
  function takedown(stage,info={}){
   if(stage==='start'){
    if(!enabled()||reduced){shot=null;return false;}
    shot={kind:'takedown',t:0,dur:info.duration||3.5,game:0,x:info.x??0,z:info.z??0,feet:info.feet??0,yaw:info.yaw??0,side:1,ending:-1};
    // Pick the side with room for the lens; no room either side, no shot.
    const best=[1,-1].map(sd=>{shot.side=sd;takedownPose(shot,0);const head=new T.Vector3(shot.x,shot.feet+1.1,shot.z);return [sd,room(head,pose.pos)];}).sort((a,b)=>b[1]-a[1])[0];
    if(best[1]<2.2){shot=null;return false;}
    shot.side=best[0];k=1;cutPending=true;stats.takedowns++;stats.lastShot='takedown';return true;}
   if(!shot||shot.kind!=='takedown')return false;
   if(stage==='step'){shot.x=info.x;shot.z=info.z;shot.yaw=info.yaw;if(info.feet!=null)shot.feet=info.feet;if(info.progress!=null)shot.game=info.progress;}
   else if(stage==='end'&&shot.ending<0){shot.ending=0;}
   return true;
  }
  // --- Kill ---
  function kill(at,from){
   if(!enabled()||reduced||shot||killCool>0)return false;
   const v=new T.Vector3(at.x,at.y,at.z),dir=tmp.set(v.x-from.x,0,v.z-from.z);if(dir.lengthSq()<1e-4)dir.set(0,0,1);dir.normalize();
   const perp=new T.Vector3(-dir.z,0,dir.x);
   const s={kind:'kill',t:0,dur:1.35,v,dir:dir.clone(),perp,side:1};
   // The lens goes beside the fallen, either side, or back towards you at an angle; the first with room wins, pulled in
   // as close as 1.5 m when the street is tight.
   const chest=v.clone().addScaledVector(UP,.9);let best=null;
   for(const [sd,turn] of [[1,0],[-1,0],[1,.8],[-1,.8]]){const r=perp.clone().multiplyScalar(sd).applyAxisAngle(UP,turn*sd);const p=v.clone().addScaledVector(r,2.6).addScaledVector(dir,-.6).addScaledVector(UP,.55);const free=room(chest,p);if(free>=2.9){best=[sd,free,turn];break;}if(!best||free>best[1])best=[sd,free,turn];}
   if(best[1]<1.8)return false;
   s.radius=Math.min(2.6,best[1]-.3);s.turn=best[2];
   s.side=best[0];shot=s;k=1;cutPending=true;killCool=14;stats.kills++;stats.lastShot='kill';return true;
  }
  function killPose(s){
   const p=s.t/s.dur,a=(reduced?0:.6)*ease(p)*s.side;
   const r=tmp.copy(s.perp).multiplyScalar(s.side).applyAxisAngle(UP,s.turn*s.side+a*Math.min(1,s.radius/2.6));
   pose.pos.copy(s.v).addScaledVector(r,s.radius*(1-.2*ease(p))).addScaledVector(s.dir,-.6).addScaledVector(UP,.55+.2*p);
   pose.look.copy(s.v).addScaledVector(UP,.75-.35*ease(p));pose.fov=72-10*ease(p);pose.roll=-.05*s.side;
  }
  return {
   takedown,kill,
   // Per frame, after the game logic and before apply(): advances the shots on the real clock.
   update(){
    const now=performance.now(),dt=(lastNow?Math.min(.1,(now-lastNow)/1000):.016)*clockScale;lastNow=now;killCool=Math.max(0,killCool-dt);
    if(shot?.kind==='takedown'){shot.t+=dt;if(shot.ending>=0){shot.ending+=dt;if(shot.ending>.95)shot=null;}else if(shot.t>shot.dur*3+2)shot=null;}
    else if(shot?.kind==='kill'){shot.t+=dt;if(shot.t>=shot.dur)shot=null;}
    // Shots cut in and out.
    if(shot){k=1;wasShot=true;}
    else if(wasShot){wasShot=false;k=0;cutPending=true;}
   },
   apply(cam){
    saved.placed=false;if(!k)return false;
    if(shot?.kind==='takedown'){const p=shot.ending>=0?1:Math.min(1,shot.game||shot.t/shot.dur);takedownPose(shot,p);}
    else if(shot?.kind==='kill')killPose(shot);
    saved.pos.copy(cam.position);saved.quat.copy(cam.quaternion);saved.fov=cam.fov;saved.placed=true;
    placeShot(cam);cam.updateMatrixWorld(true);if(cam.fov!==saved.fov)cam.updateProjectionMatrix();return true;
   },
   remove(cam){if(!saved.placed)return;saved.placed=false;cam.position.copy(saved.pos);cam.quaternion.copy(saved.quat);if(cam.fov!==saved.fov){cam.fov=saved.fov;cam.updateProjectionMatrix();}cam.updateMatrixWorld(true);},
   // Game clock multiplier: the takedown slows for the drop and freezes on the last beat; a kill shot crawls then recovers.
   timeScale:()=>this_timeScale(),
   // True on the frame a hard cut happened (the frame history should be dropped).
   takeCut(){const c=cutPending;cutPending=false;return c;},
   active:()=>k>0,shot:()=>shot?.kind||null,
   // Whether your character's body needs to be shown (a shot is looking at you).
   wantsBody:()=>shot?.kind==='takedown',
   // Hand the view back at once (a menu opened, the match started, the view was toggled).
   cancel(){if(shot?.kind!=='takedown')shot=null;},
   busy:()=>k>0||!!shot,
   inspect:()=>({...stats,shot:shot?.kind||null,k:+k.toFixed(3),timeScale:+this_timeScale().toFixed(2)})
  };
  function this_timeScale(){if(shot?.kind==='takedown'){if(shot.ending>=0)return shot.ending<.55?.02:.25;return (shot.game||0)>.62?.42:1;}if(shot?.kind==='kill'){const p=shot.t/shot.dur;return p<.65?.22:.22+.78*ease((p-.65)/.35);}return 1;}
 }
 root.createCineCamera=createCineCamera;
})(window);
