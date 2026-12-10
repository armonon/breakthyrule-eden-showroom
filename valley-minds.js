'use strict';
// Thy Valley: carries questions from the simulation to the game server's small language model and brings the answers back
// (server/valley-mind.mjs). One at a time, only the newest worth asking, and never waited for: without a server, with the
// switch off, or when the model is slow or wrong, valley-sim.js uses its own rules and written lines and nothing stops.
// createValleyMinds(game) -> {event(e), set(on), state: 'on' | 'off' | 'none', count}
window.createValleyMinds=function(game){
 const URL_='/api/valley/mind',WEIGHT={council:5,chronicle:4,reaction:3,view:3,aloud:1},local=window.showroomDeployment?.mode==='local';
 const api={state:'none',count:0,failed:0,event,set,onchange:null};let busy=false,queue=[],pauseUntil=0,available=false;
 const change=s=>{if(api.state===s)return;api.state=s;game.own.wake(s==='on');api.onchange?.(s);};
 async function look(){if(!local)return;try{const r=await fetch(URL_,{cache:'no-store'}),j=await r.json();available=!!j.on;api.model=j.model||'';}catch{available=false;}change(!available?'none':game.prefs.minds===false?'off':'on');}
 function set(on){game.prefs.minds=on;if(available)change(on?'on':'off');if(!on){for(const q of queue)game.own.refuse(q.id);queue=[];}}
 function event(e){if(e.type!=='ask')return;if(api.state!=='on'||performance.now()<pauseUntil){game.own.refuse(e.id);return;}
  queue.push({id:e.id,kind:e.kind,data:e.data,until:game.own.state.t+e.secs});queue.sort((a,b)=>WEIGHT[b.kind]-WEIGHT[a.kind]);while(queue.length>3)game.own.refuse(queue.pop().id);next();}
 async function next(){if(busy)return;const q=queue.shift();if(!q)return;if(q.until<game.own.state.t){game.own.refuse(q.id);return next();}busy=true;const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),14000);let used=false;
  try{const r=await fetch(URL_,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:q.kind,data:q.data}),signal:stop.signal}),a=await r.json();
   if(a.ok){used=game.own.reply(q.id,a.answer);if(used)api.count++;}else{if(a.why==='off'||a.why==='limit'||a.why==='busy')pauseUntil=performance.now()+(a.why==='busy'?4000:20000);api.failed++;}}catch{api.failed++;pauseUntil=performance.now()+15000;}
  if(!used)game.own.refuse(q.id);clearTimeout(timer);busy=false;next();}
 look();setInterval(()=>{if(!document.hidden)look();},90000);return api;
};
