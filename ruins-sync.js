'use strict';
// Shared ruins, client side (server/ruins.mjs): blasts at Beyond Eden's landmarks go to the server and come back from
// everyone else, so all players see the same holes and the same buildings down. On connecting, the server's list since
// the last reboot is replayed quietly (no flying pieces). The reboot runs on a shared clock: at every quarter hour of
// server time (local time when offline) the buildings form again out of the code rain, wherever you are.
//   window.edenRuins = createRuinsSync({T, multiplayer:()=>mp, breaker:()=>b, scene});
//   edenRuins.share({x,y,z,r,p,s});  edenRuins.msToReboot();  addEventListener('eden-reboot', …)
(function(root){
 root.createRuinsSync=function({T,multiplayer,breaker,scene}){
  let offset=0,period=15*60e3,cycle=null,hooked=null,pendingState=null;
  const now=()=>Date.now()+offset,cycleNow=()=>Math.floor(now()/period);
  cycle=cycleNow();
  const at=b=>new T.Vector3(b.x,b.y,b.z);
  function replay(state){
   const b=breaker();if(!b){pendingState=state;return;}pendingState=null;
   b.reset();for(const x of state.blasts||[])b.blast(at(x),x.r,x.p,{strike:x.s,quiet:true});
  }
  function onLive(m){
   if(m.t==='ruins'){offset=m.now-Date.now();period=m.rebootMs||period;cycle=m.cycle;replay(m);return;}
   if(m.t==='ruin'&&m.cycle===cycle){const b=breaker();if(b)b.blast(at(m.blast),m.blast.r,m.blast.p,{strike:m.blast.s});}
  }
  function hook(){const mp=multiplayer?.();if(!mp?.onLive||hooked===mp)return;hooked=mp;mp.onLive(onLive);}
  function reboot(){
   const b=breaker();cycle=cycleNow();if(!b)return;const scenes=b.reset();
   for(const sc of scenes)root.edenMatrix?.form(T,sc,{duration:3.2,scene:scene||sc.parent});
   root.dispatchEvent?.(new CustomEvent('eden-reboot',{detail:{rebuilt:scenes.length}}));
  }
  setInterval(()=>{hook();if(pendingState&&breaker())replay(pendingState);if(cycleNow()!==cycle)reboot();},1000);
  hook();
  return {
   share(blast){hook();const mp=multiplayer?.();return !!mp?.send?.({t:'ruin',blast});},
   msToReboot:()=>period-(now()%period),
   period:()=>period,
   rebootNow:reboot,
   inspect:()=>({cycle,offset,period,connected:!!hooked,toReboot:Math.round((period-(now()%period))/1000)}),
  };
 };
})(typeof window!=='undefined'?window:globalThis);
