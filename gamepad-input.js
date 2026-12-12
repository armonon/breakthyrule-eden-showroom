'use strict';
// Game controllers (the standard layout: Xbox, PlayStation, Switch Pro and most others in a browser).
// Left stick moves with an analog pace (player-movement.js reads analog()), right stick looks, and the buttons press
// the same keys the keyboard does, so every system that listens for keys (parkour, combat, menus) just works.
//
//   A / Cross        jump (Space)            B / Circle      crouch, slide, let go (C)
//   X / Square       use (E)                 Y / Triangle    reload (R)
//   LB / L1          grenade (G)             RB / R1         sprint while held (Shift)
//   LT / L2          aim                     RT / R2         fire
//   L3 (click)       sprint on until you stop  View / Select switch first and third person
//   Menu / Options   Escape                  D-pad           weapons 1, 2, 3
//
// Nothing here runs until a controller is used, and nothing in the shared simulation depends on it.
(function(root){
 root.createGamepadInput=function({key,look,fire,aim,third,ready=()=>true}){
  const DEAD=.14,held=new Map(),pressed=[];let analog=null,lastLook=-1e9,lastUse=-1e9,sprintLatch=false,last=0,raf=0,stopped=false;
  const now=()=>performance.now();
  const set=(k,down)=>{if(!!held.get(k)===down)return;held.set(k,down);key(k,down);};
  const curve=v=>{const a=Math.abs(v);if(a<DEAD)return 0;const t=(a-DEAD)/(1-DEAD);return Math.sign(v)*t*t*(.6+.4*t);};
  const BUTTONS={0:' ',1:'c',2:'e',3:'r',4:'g',9:'Escape',12:'1',14:'2',15:'3'};
  function releaseAll(){for(const [k,down] of held)if(down)key(k,false);held.clear();analog=null;sprintLatch=false;fire(false);aim(false);pressed.length=0;}
  function poll(){
   raf=requestAnimationFrame(poll);const t=now(),dt=Math.min(.05,last?(t-last)/1000:.016);last=t;
   const pads=navigator.getGamepads?.()||[];let g=null;for(const p of pads)if(p&&p.connected&&p.mapping==='standard'){g=p;break;}if(!g)for(const p of pads)if(p&&p.connected){g=p;break;}
   if(!g){if(held.size)releaseAll();return;}
   const b=i=>g.buttons[i]?.pressed||false,v=i=>g.buttons[i]?.value||0,ax=i=>g.axes[i]||0;
   const any=g.buttons.some(x=>x?.pressed)||g.axes.some(a=>Math.abs(a)>DEAD);if(any)lastUse=t;
   if(t-lastUse>60000&&!held.size)return;// a pad lying idle stays out of the way of the keyboard
   if(!ready()){if(held.size)releaseAll();return;}
   // Left stick: the exact direction and push for movement, plus the keys parkour reads for its direction.
   const lx=ax(0),ly=ax(1),m=Math.hypot(lx,ly);
   if(m>DEAD){analog={x:lx,z:-ly};}else analog=null;
   set('w',ly<-.35);set('s',ly>.35);set('a',lx<-.35);set('d',lx>.35);
   // Sprint: RB held, or a click of the left stick until you let it go.
   if(b(10)&&!pressed[10])sprintLatch=!sprintLatch;if(m<.25)sprintLatch=false;
   set('Shift',(b(5)||sprintLatch)&&m>.25);
   // Right stick: look, faster at the edge of its travel.
   const rx=curve(ax(2)),ry=curve(ax(3));if(rx||ry){lastLook=t;look(rx*760*dt,ry*560*dt);}
   for(const [i,k] of Object.entries(BUTTONS))set(k,b(+i));
   const trig=v(7)>.4,ads=v(6)>.35;if(trig!==!!held.get('#fire')){held.set('#fire',trig);fire(trig);}if(ads!==!!held.get('#aim')){held.set('#aim',ads);aim(ads);}
   if(b(8)&&!pressed[8])third();
   for(let i=0;i<g.buttons.length;i++)pressed[i]=b(i);
  }
  addEventListener('gamepadconnected',()=>{if(!raf&&!stopped)raf=requestAnimationFrame(poll);});
  addEventListener('gamepaddisconnected',()=>{if(held.size)releaseAll();});
  addEventListener('blur',()=>{if(held.size)releaseAll();});
  if((navigator.getGamepads?.()||[]).some(p=>p))raf=requestAnimationFrame(poll);
  return {
   // {x, z} in -1..1 (z forward) while the left stick is pushed, else null.
   analog:()=>analog&&now()-lastUse<1000?analog:null,
   // Seconds since the right stick last turned the view (the camera eases behind your run after a while).
   lookIdle:()=>(now()-lastLook)/1000,
   active:()=>now()-lastUse<5000,
   stop(){stopped=true;cancelAnimationFrame(raf);releaseAll();}
  };
 };
})(window);
