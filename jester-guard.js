'use strict';
// THE JESTER GUARDS THE MUSEUM. He walks a round in front of its door. If he sees you near it he comes to stand in the way and
// puts you back every time you try the door. Two ways in: behind his back (he sees only in front of him, and hears you
// close by unless you crouch), or over his body (knock him out). Whoever has been inside is left alone until they have
// walked well away from the door again.
// Only the decisions live here: no THREE, DOM, clock or chance (test: tools/world/jester-guard.test.mjs).
// fist-combat.js moves him, shoves you and speaks.
(function(root){
 const TUNE={range:9,cone:Math.cos(62*Math.PI/180),hearWalk:1.9,hearRun:5,crouchRange:6,notice:.45,mind:8.5,area:12,leave:10,forget:5,near:6.5,
  porch:3.4,wide:2.3,knockout:12,grace:40};
 // door: the middle of the threshold; out: the way it faces (a unit vector).
 function create({door,out,tune={}}){
  const K={...TUNE,...tune};let state='calm',notice=0,passUntil=-1,visiting=false,lostAt=-1;
  // Metres out from the threshold and to the side of it.
  const frame=p=>({d:(p.x-door.x)*out.x+(p.z-door.z)*out.z,s:-(p.x-door.x)*out.z+(p.z-door.z)*out.x});
  const point=(d,s)=>({x:door.x+out.x*d-out.z*s,z:door.z+out.z*d+out.x*s});
  const sees=(j,p,clear)=>{
   const x=p.x-j.x,z=p.z-j.z,far=Math.hypot(x,z);if(far<.5)return true;
   if(far<(p.crouch?0:p.speed>4.6?K.hearRun:p.speed>.4?K.hearWalk:0))return true;
   if(far>(p.crouch?K.crouchRange:K.range))return false;
   return (Math.sin(j.yaw)*x+Math.cos(j.yaw)*z)/far>K.cone&&(!clear||clear(j,p));
  };
  return {
   // jester {x,z,yaw}; player {x,z,crouch,speed} or null; inside: the player is in the museum. awake: he is on his feet;
   // busy: he is dancing; fight: he is fighting you, so he knows exactly where you are.
   update({t,dt,jester,player,inside=false,awake=true,busy=false,fight=false,clear=null}){
    const r={state,event:'',block:false,post:null};
    if(inside){visiting=true;notice=0;state=r.state='calm';return r;}
    if(!player||!jester){notice=0;state=r.state='calm';return r;}
    const at=frame(player),far=Math.hypot(at.d,at.s);
    if(visiting&&far>K.area)visiting=false;
    if(!awake||visiting||t<passUntil){notice=0;state=r.state='calm';return r;}
    const seen=fight||far<(state==='calm'?K.mind:K.area)&&sees(jester,player,busy?()=>false:clear);
    if(state==='calm'){
     const was=notice;notice=Math.max(0,Math.min(1,notice+(seen?dt/K.notice:-dt*.6)));
     if(fight||notice>=1){state='alert';lostAt=-1;r.event=fight?'':'seen';}
     else if(seen&&was<.3&&notice>=.3)r.event='curious';
    }else{
     // Close to the door he keeps you in mind whether he can see you or not.
     if(seen||far<K.near)lostAt=-1;else if(lostAt<0)lostAt=t;
     if(far>K.leave||lostAt>=0&&t-lostAt>K.forget){state='calm';notice=0;r.event='gone';}
    }
    r.state=state;
    if(state==='alert'){
     r.post=point(2.35,Math.max(-.55,Math.min(.55,at.s*.4)));
     r.block=at.d>-1&&at.d<K.porch&&Math.abs(at.s)<K.wide;
    }
    return r;
   },
   knockedOut(t){passUntil=t+K.grace;state='calm';notice=0;},
   door,out,tune:K,inspect:t=>({state,notice:+notice.toFixed(2),pass:visiting||t<passUntil})
  };
 }
 root.createJesterGuard=create;
 if(typeof module!=='undefined')module.exports={create,TUNE};
})(typeof window!=='undefined'?window:globalThis);
