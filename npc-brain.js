'use strict';
// NPC BRAIN: needs, a daily schedule, feelings, reactions and cheaper thinking for distant people. Pure logic: no THREE,
// no DOM, no clock, no Math.random, so it runs the same in a browser, on the server and in a test. The host owns bodies,
// paths and the world; the brain only decides what someone does next. First user: valley-sim.js (Thy Valley).
//
//   const brain = NpcBrain.create({id, seed, needs, schedule, actions, feelings, state});
//
//   needs     {hunger:{rate:8, start:20}, ...}      0 = content, 100 = desperate; `rate` is added per game hour.
//   schedule  [[0,'sleep'],[6,'eat'],[8,'work'],...] the block that starts at each hour. Blocks are only a pull, not an
//             order: a starving person eats during work. Shift one person's day with `offset` (hours, early or late riser).
//   feelings  {fear:{decay:6, rest:0}, ...}          0..100, easing back to `rest` by `decay` per game hour.
//   actions   shared by everyone, in a Map or array of:
//     {id,
//      block:'work'          the schedule block that calls for it (string or array), optional
//      need:'hunger'         the need it serves, optional: its urge grows with the square of that need
//      base:0                a constant pull, optional (an idle action needs a small one)
//      score(brain,ctx)      an extra pull, optional; return -Infinity to rule the action out
//      can(brain,ctx)        false rules it out, optional
//      start(brain,ctx)      set off (ask the host for a path...); return false if it turns out to be impossible
//      step(brain,ctx,dt)    called while it runs; return 'done' to finish, 'fail' to give up (it then rests a while)
//      stop(brain,ctx,why)   tidy up: 'done' | 'fail' | 'replaced' | 'reaction', optional
//      keep:1.2}             how hard it is to pull someone away from it (default 1.15)
//
//   brain.react(id, {for:4, power:1, ...data})  drop everything for an action of this id: flee, cower, cheer. A stronger
//                                               `power` replaces a weaker reaction; it ends after `for` seconds.
//   brain.calm()                                end a reaction early and think again.
//   brain.feel('fear', +20)                     change a feeling; brain.feelings.fear reads it.
//   brain.satisfy('hunger', 60)                 lower a need; brain.needs.hunger reads it.
//   brain.hold(true)                            no thinking at all (picked up, unconscious); hold(false) starts afresh.
//   brain.current / brain.data                  the running action's id and its scratch data.
//   brain.toJSON() / create({state})            needs, feelings and offset, for saving. The action itself starts again.
//
//   const mind = NpcBrain.group({near:30, far:70, budget:12});
//   mind.add(brain, () => distanceToCamera)     distance may be a function or left out (always near).
//   mind.tick(dt, ctx)                          ctx needs {hour:0..24, hoursPerSecond}; everything else is the host's.
//
// Levels of detail: near people step every tick and think twice a second; middle ones step 5 and think once; beyond `far`
// they step twice a second and think every 2.5 s. Skipped time is handed over in one larger dt, so far people still get
// hungry, work and arrive at the same pace. At most `budget` people think in one tick; the rest wait their turn. Reactions
// skip the queue.
(function(root){
 const clamp=(n,l=0,h=100)=>n<l?l:n>h?h:n;
 const LEVELS=[{step:0,think:.5},{step:.2,think:1},{step:.5,think:2.5}];
 function random(seed){let s=seed>>>0||1;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
 function blockAt(schedule,hour){let name=schedule[schedule.length-1][1];for(const [h,n] of schedule){if(hour>=h)name=n;else break;}return name;}

 function create({id,seed=1,needs={},schedule=[[0,'free']],actions,feelings={},offset=0,state=null}){
  const book=actions instanceof Map?actions:new Map(actions.map(a=>[a.id,a]));
  const brain={id,needs:{},feelings:{},offset:state?.offset??offset,data:{},current:null,random:random(seed),block:null,level:0};
  for(const [k,v] of Object.entries(needs))brain.needs[k]=state?.needs?.[k]??v.start??0;
  for(const [k,v] of Object.entries(feelings))brain.feelings[k]=state?.feelings?.[k]??v.start??v.rest??0;
  let reaction=null,held=false,tired=new Map();

  function end(ctx,why){const a=book.get(brain.current);brain.current=null;if(a?.stop)a.stop(brain,ctx,why);}
  function begin(a,ctx,data={}){brain.current=a.id;brain.data=data;if(a.start&&a.start(brain,ctx)===false){brain.current=null;tired.set(a.id,3);return false;}return true;}
  function pull(a,ctx){
   if(a.can&&!a.can(brain,ctx))return -Infinity;
   let s=a.base||0;
   if(a.need){const n=brain.needs[a.need]/100;s+=n*n*1.6;}
   if(a.block&&(Array.isArray(a.block)?a.block.includes(brain.block):a.block===brain.block))s+=1;
   if(a.score)s+=a.score(brain,ctx);
   return s;
  }
  brain.scores=ctx=>[...book.values()].map(a=>[a.id,pull(a,ctx)]).sort((a,b)=>b[1]-a[1]);// for a debug view
  brain.think=ctx=>{
   if(held||reaction)return;
   brain.block=blockAt(schedule,(ctx.hour+brain.offset+24)%24);
   const now=book.get(brain.current),options=[];
   for(const a of book.values()){if(a.reaction||tired.has(a.id))continue;const s=pull(a,ctx);if(s>-Infinity)options.push([s*(a===now?a.keep||1.15:1)+brain.random()*.04,a]);}
   options.sort((a,b)=>b[0]-a[0]);
   for(const [,a] of options){if(a===now)return;if(now&&brain.current)end(ctx,'replaced');if(begin(a,ctx))return;}
  };
  brain.react=(action,{for:seconds=4,power=1,...data}={},ctx={})=>{
   const a=book.get(action);if(!a||held||reaction&&reaction.power>power)return false;
   if(brain.current)end(ctx,'reaction');reaction={left:seconds,power};
   if(!begin(a,ctx,data)){reaction=null;return false;}
   return true;
  };
  brain.reacting=()=>reaction?brain.current:null;
  brain.calm=(ctx={})=>{if(reaction){end(ctx,'done');reaction=null;brain.think(ctx);}};
  brain.hold=(on,ctx={})=>{if(on&&brain.current)end(ctx,'reaction');held=!!on;reaction=null;if(!on)tired.clear();};
  brain.held=()=>held;
  brain.feel=(k,d)=>brain.feelings[k]=clamp((brain.feelings[k]||0)+d);
  brain.satisfy=(k,d)=>brain.needs[k]=clamp((brain.needs[k]||0)-d);
  brain.step=(ctx,dt)=>{
   const hours=dt*(ctx.hoursPerSecond||0);
   for(const [k,v] of Object.entries(needs))brain.needs[k]=clamp(brain.needs[k]+(v.rate||0)*hours);
   for(const [k,v] of Object.entries(feelings)){const rest=v.rest||0,f=brain.feelings[k],d=(v.decay||0)*hours;brain.feelings[k]=f>rest?Math.max(rest,f-d):Math.min(rest,f+d);}
   for(const [k,t] of tired){if(t<=dt)tired.delete(k);else tired.set(k,t-dt);}
   if(held)return;
   if(reaction&&(reaction.left-=dt)<=0){end(ctx,'done');reaction=null;brain.think(ctx);}
   const a=book.get(brain.current);if(!a)return;
   const r=a.step?.(brain,ctx,dt);
   if(r==='done'||r==='fail'){const was=reaction;end(ctx,r);reaction=null;if(r==='fail')tired.set(a.id,4);if(was||r==='done')brain.think(ctx);}
  };
  brain.toJSON=()=>({needs:{...brain.needs},feelings:{...brain.feelings},offset:brain.offset});
  return brain;
 }

 function group({near=30,far=70,budget=12}={}){
  const all=new Map();let turn=0;
  const mind={
   add(brain,distance=null){all.set(brain,{distance,wait:0,next:brain.random()*.5});return brain;},
   remove(brain){all.delete(brain);},
   size:()=>all.size,
   stats:()=>{const s=[0,0,0];for(const b of all.keys())s[b.level]++;return {near:s[0],middle:s[1],far:s[2]};},
   tick(dt,ctx){
    let thinks=budget;const list=[...all];if(!list.length)return;turn=(turn+1)%list.length;
    for(let i=0;i<list.length;i++){
     const [brain,e]=list[(i+turn)%list.length];if(!all.has(brain))continue;
     const d=typeof e.distance==='function'?e.distance():e.distance??0;brain.level=d<near?0:d<far?1:2;
     const L=LEVELS[brain.level];e.wait+=dt;e.next-=dt;
     if(e.wait<L.step&&!brain.reacting())continue;
     const span=e.wait;e.wait=0;
     if(e.next<=0&&thinks>0){thinks--;e.next=L.think*(.8+brain.random()*.4);brain.think(ctx);}
     brain.step(ctx,span);
    }
   }
  };
  return mind;
 }
 root.NpcBrain={create,group,blockAt};

})(typeof window!=='undefined'?window:globalThis);
