'use strict';
/*
 * Parkour context buttons for phones: small pills at the bottom middle of the screen that appear only in the parkour
 * state they belong to, and press the same keys the keyboard uses, through the page's own key and crouch hooks.
 *   On a wall (free climbing):  DOWN (hold: S + Shift, climb down quickly), KICK OFF (Space with S), LET GO (C).
 *   Hanging from a ledge, a bar, a pipe, a rope or a zip line: LET GO (C).
 *   Standing on a roof at its edge: HANG (hold: C held, walk or slide over the edge and you catch it; parkour down).
 * The leap of faith steers itself once you fall towards a leaf cart, so it needs no button.
 * createParkourTouch({host, shown(), read() -> {state, edge}, key(k, down), crouch(down)}) -> {element, sync, reset, inspect}
 * host may be a function: the buttons move into whichever touch layer is playing, so they stack and hide with it.
 * C has to be held for a moment before parkour.js lets go (a few tenths of a second), so a quick tap is held for 0.28 s.
 */
(function(root){
 root.createParkourTouch=function({host=document.body,shown=()=>false,read=()=>null,key,crouch}){
  const GRIPS=new Set(['hang','bar','pipe','rope','zip']);
  const el=document.createElement('div');el.id='parkour-touch';el.hidden=true;el.setAttribute('aria-label','Parkour moves');
  const make=(act,xb,label,aria)=>{const b=document.createElement('button');b.type='button';b.className='pt-btn pt-'+act;b.dataset.act=act;b.dataset.xb=xb;b.textContent=label;b.setAttribute('aria-label',aria);b.hidden=true;el.append(b);return b;};
  const btn={down:make('down','RB','DOWN','Hold to climb down the wall'),kick:make('kick','A','KICK OFF','Kick off the wall'),letgo:make('letgo','B','LET GO','Let go'),hang:make('hang','B','HANG','Hold, then walk over the edge to hang from it')};
  const hostNow=()=>(typeof host==='function'?host():host)||document.body;hostNow().append(el);
  const ends=new Map(),timers=new Set();let mode=null,on=false;
  const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);fn();},ms);timers.add(t);};
  // What each button does while held; each returns its release.
  const acts={
   down:()=>{key('s',true);key('shift',true);return()=>{key('s',false);key('shift',false);};},
   kick:()=>{key('s',true);key(' ',true);return()=>later(()=>{key(' ',false);key('s',false);},120);},
   letgo:()=>{const at=performance.now();crouch(true);return()=>later(()=>crouch(false),Math.max(0,280-(performance.now()-at)));},
   hang:()=>{crouch(true);return()=>crouch(false);}
  };
  for(const [act,b] of Object.entries(btn)){let pointer=null;
   const end=()=>{if(!ends.has(b))return;const fin=ends.get(b);ends.delete(b);b.classList.remove('on');pointer=null;fin?.();};
   b.addEventListener('pointerdown',e=>{if(ends.has(b)||e.button>0)return;e.preventDefault();e.stopPropagation?.();pointer=e.pointerId;try{b.setPointerCapture(pointer);}catch{}b.classList.add('on');ends.set(b,acts[act]());});
   for(const t of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,e=>{if(e.pointerId===pointer)end();});
   b.addEventListener('click',e=>{if(e.detail===0&&!ends.has(b)){ends.set(b,acts[act]());end();}});
   b.end=end;}
  function reset(){for(const b of Object.values(btn))b.end();}
  function sync(){
   const show=!!shown(),s=show?read()||{}:{},state=s.state||null;
   const want=!show?null:state==='wallclimb'?'wall':GRIPS.has(state)?'grip':!state&&s.edge?'edge':null;
   if(want!==mode){reset();mode=want;btn.down.hidden=btn.kick.hidden=want!=='wall';btn.letgo.hidden=want!=='wall'&&want!=='grip';btn.hang.hidden=want!=='edge';el.dataset.mode=want||'';}
   if(want){const h=hostNow();if(el.parentElement!==h)h.append(el);}
   const vis=!!want;if(vis!==on){on=vis;el.hidden=!vis;}
  }
  const timer=setInterval(sync,120);
  for(const t of ['blur','pagehide'])root.addEventListener(t,reset);
  return {element:el,sync,reset,inspect:()=>({mode,shown:on,buttons:Object.entries(btn).filter(([,b])=>!b.hidden).map(([k])=>k)}),
   dispose(){clearInterval(timer);for(const t of timers)clearTimeout(t);reset();el.remove();}};
 };
})(window);
