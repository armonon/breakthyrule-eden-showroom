'use strict';
(function(root){
 function createPlayerMotion(){
  let height=0,velocity=0;
  const gravity=15,impulse=5.4,APEX=1.3,APEX_G=.6,FALL_G=1.45;
  const gravityAt=v=>v>APEX?gravity:v>-APEX?gravity*APEX_G:gravity*FALL_G;
  function validateState(s){if(!s||s.version!==1||!Number.isFinite(s.height)||s.height<0||s.height>1000||!Number.isFinite(s.velocity)||Math.abs(s.velocity)>1000)throw Error('Invalid vertical motion snapshot.');return s;}
  return {
   validateState,captureState:()=>({version:1,height,velocity}),restoreState(s){validateState(s);height=s.height;velocity=s.velocity;},
   impulse,
   speed:sprinting=>sprinting?6:3.4,
   jump(v=impulse){if(velocity||height)return false;velocity=v;return true;},
   // The arc is not symmetric: a short hang at the top, then a fall heavier than the rise (the rise keeps the old gravity,
   // so every jump still reaches the same height). Integrated in slices of at most 1/120 s so any frame rate gives the
   // same arc.
   step(dt){if(!Number.isFinite(dt)||dt<=0)return height;
    for(let left=dt;left>1e-9;){const h=Math.min(left,1/120);left-=h;const g=gravityAt(velocity);height+=velocity*h-g*h*h/2;velocity-=g*h;if(height<=1e-8){height=0;velocity=0;break;}}
    return height;},
   gravityAt,
   reset(){height=0;velocity=0;},
   // Parkour hands control back: falling from h metres above the floor at vertical speed v.
   set(h,v=0){height=Math.max(0,h);velocity=v;},
   inspect:()=>({height,velocity,airborne:height>0||velocity>0})
  };
 }
 root.createPlayerMotion=createPlayerMotion;
 if(typeof module==='object'&&module.exports)module.exports={createPlayerMotion};
})(typeof window==='object'?window:globalThis);
