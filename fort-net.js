'use strict';
// Shared fort worlds for the lab: with ?room=new or ?room=CODE the building lives on the fort server
// (server/fort-server.mjs). This page then only sends intents and follows what the server broadcasts: changed
// pieces and collapse events, whose debris it stages itself from the event's seed.
//   ?room=new|CODE   &name=Ada   &team=red|blue|green|gold   &key=team key
// A team can be locked with a key (K, or the first join with &key=): then only players who give the key join it.
// The key is remembered on this device for that world.
(window.fortLabPlugins=window.fortLabPlugins||[]).push(function(ctx){
 // A host can ask to join a world by itself (the open world joins its seed's fort world): ctx.autoRoom. If that fails
 // (no server: the static site), the page quietly goes on building on its own.
 const wanted=ctx.Q.get('room')||ctx.autoRoom;if(!wanted)return;
 const auto=!ctx.Q.get('room'),API=ctx.fortApi||'/api/fort';
 const {F,T,world,scene}=ctx,net={state:'connecting',code:null,id:null,team:null,players:[],locked:[],events:0,resyncs:0,refused:0,error:null};
 const handlers={};net.on=(type,fn)=>{(handlers[type]||(handlers[type]=[])).push(fn);};
 let token=null,stopped=false;
 const WHY={unsupported:'Nothing holds it up there',overlap:'Something is already there',claimed:'Another team has claimed this ground',full:'This world is full',complete:'Nothing left to do'};
 async function post(body){
  const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),v=await r.json().catch(()=>({error:'Bad reply'}));
  if(!r.ok)throw Object.assign(Error(v.error||'Request failed'),{status:r.status});return v;
 }
 // Intents: sent to the server; the answer comes back on the stream for everyone, this page included.
 ctx.setAuthority(op=>{
  if(!token){if(net.state==='local')return ctx.localAuthority(op);ctx.status('Not connected yet');return {ok:false,pending:true};}
  post({action:'op',token,op}).then(r=>{if(!r.ok){net.refused++;if(r.why!=='miss'&&r.why!=='complete')ctx.status(WHY[r.why]||r.why);}}).catch(e=>{net.refused++;ctx.status(e.message);});
  return {ok:false,pending:true};
 });
 function takeWorld(message){
  net.locked=message.locked||net.locked;net.code=message.code;net.id=message.you;net.team=message.team;net.players=message.players;ctx.actor.team=message.team;ctx.actor.id=message.you;
  ctx.loadWorld(message.world);
 }
 async function resync(){net.resyncs++;try{takeWorld(await post({action:'sync',token}));}catch(e){net.error=e.message;}}
 function receive(message){
  if(message.type==='world')takeWorld(message);
  else if(message.type==='players')net.players=message.players;
  else if(message.type==='locked')net.locked=message.locked;
  else if(message.type==='event'){
   // A gap means this page missed something: take the whole world again rather than guess.
   if(message.event.n!==world.events+1){resync();return;}
   F.applyEvent(world,message.event);net.events++;ctx.handle(message.event);}
  else for(const fn of handlers[message.type]||[])fn(message);
 }
 async function listen(){
  while(!stopped){
   try{
    const r=await fetch(API+'/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token})});
    if(!r.ok)throw Object.assign(Error('Stream refused'),{status:r.status});
    net.state='online';const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='';
    for(;;){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});
     let i;while((i=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,i);buffer=buffer.slice(i+1);if(line)receive(JSON.parse(line));}}
   }catch(e){net.error=e.message;if(e.status===401){net.state='expired';ctx.status('Connection expired. Reload to join again.');return;}}
   net.state='reconnecting';await new Promise(r=>setTimeout(r,1500));
  }
 }
 function keyStore(code,value){try{const k='fort-team-key:'+code;if(value===undefined)return localStorage.getItem(k)||'';localStorage.setItem(k,value);}catch{return '';}}
 net.post=body=>post({...body,token});
 // Lock this player's team with a key, or change it.
 net.lock=async key=>{const r=await post({action:'lock',token,key});keyStore(net.code,key);ctx.status('Team '+r.team+' is locked. Give friends the key.');return r;};
 addEventListener('keydown',e=>{if(e.code!=='KeyK'||e.repeat||!token||e.target?.tagName==='INPUT')return;
  const key=prompt('Lock team '+net.team+' with a key. Friends need it to join your team:','');if(key)net.lock(key).catch(err=>ctx.status(err.message));});
 async function start(){
  try{
   const remembered=wanted==='new'?'':keyStore(wanted);
   const base={name:ctx.Q.get('name')||'',team:ctx.Q.get('team')||undefined,key:ctx.Q.get('key')||remembered||undefined};
   let entry;
   try{entry=await post(wanted==='new'?{action:'create',...base}:{action:'join',code:wanted,...base});}
   catch(e){
    // A locked team: ask for its key once (or offer an open team).
    if(e.status!==403||typeof prompt!=='function')throw e;
    const key=prompt(e.message+'\nTeam key (leave empty to join an open team):','');
    if(key===null)throw e;entry=await post({action:'join',code:wanted,name:base.name,team:key?base.team:undefined,key:key||undefined});base.key=key;}
   if(base.key)keyStore(entry.code,base.key);
   token=entry.token;takeWorld(entry);
   if(wanted==='new'){const url=new URL(location.href);url.searchParams.set('room',entry.code);history.replaceState(null,'',url);}
   await sendPose();listen();
  }catch(e){net.error=e.message;if(auto&&ctx.localAuthority){net.state='local';ctx.setAuthority(ctx.localAuthority);return;}net.state='failed';ctx.status(e.message);}
 }
 const sendPose=()=>post({action:'pose',token,p:[ctx.pos.x,ctx.pos.y,ctx.pos.z],yaw:ctx.yaw}).catch(()=>{});
 setInterval(()=>{if(token&&net.state==='online')sendPose();},100);
 addEventListener('pagehide',()=>{stopped=true;if(token)navigator.sendBeacon?.(API,new Blob([JSON.stringify({action:'leave',token})],{type:'application/json'}));});

 // Other players: a walking figure in their team colour, eased towards where the server last said they were.
 const COLOR={red:0xd9463e,blue:0x3e7bd9,green:0x49b35c,gold:0xd9b23e},bodies=new Map();
 ctx.onDraw(dt=>{
  const seen=new Set();
  for(const p of net.players){if(p.id===net.id||!p.online||!p.p)continue;seen.add(p.id);let f=bodies.get(p.id);
   if(!f){f=window.createFortFigure(T,{kind:'player',color:COLOR[p.team]||0xcccccc,skin:parseInt(p.id.slice(0,2),16)||0});f.object.position.set(p.p[0],p.p[1]-1.75,p.p[2]);f.last=[p.p[0],p.p[2]];scene.add(f.object);bodies.set(p.id,f);}
   const o=f.object.position,k=Math.min(1,dt*12);o.x+=(p.p[0]-o.x)*k;o.y+=(p.p[1]-1.75-o.y)*k;o.z+=(p.p[2]-o.z)*k;f.object.rotation.y=p.yaw||0;
   const speed=Math.hypot(o.x-f.last[0],o.z-f.last[1])/Math.max(dt,1e-3);f.last[0]=o.x;f.last[1]=o.z;f.update(dt,{speed,state:'walk'});}
  for(const [id,f] of bodies)if(!seen.has(id)){scene.remove(f.object);f.dispose();bodies.delete(id);}
 });
 ctx.hudLine(()=>net.state==='local'?'building on this device (no world server)':net.code?`world ${net.code} · ${net.players.filter(p=>p.online).length} here · team ${net.team}${net.locked.includes(net.team)?' (locked)':' · K locks it'} · ${net.state}`:`shared world: ${net.state}${net.error?' ('+net.error+')':''}`);
 ctx.lab.net=net;
 start();
});
