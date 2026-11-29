'use strict';
// Shared fort worlds for the lab: with ?room=new or ?room=CODE the building lives on the fort server
// (server/fort-server.mjs). This page then only sends intents and follows what the server broadcasts: changed
// pieces and collapse events, whose debris it stages itself from the event's seed.
//   ?room=new|CODE   &name=Ada   &team=red|blue|green|gold
(window.fortLabPlugins=window.fortLabPlugins||[]).push(function(ctx){
 // A host can ask to join a world by itself (the open world joins its seed's fort world): ctx.autoRoom. If that fails
 // (no server: the static site), the page quietly goes on building on its own.
 const wanted=ctx.Q.get('room')||ctx.autoRoom;if(!wanted)return;
 const auto=!ctx.Q.get('room'),API=ctx.fortApi||'/api/fort';
 const {F,T,world,scene}=ctx,net={state:'connecting',code:null,id:null,team:null,players:[],events:0,resyncs:0,refused:0,error:null};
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
  net.code=message.code;net.id=message.you;net.team=message.team;net.players=message.players;ctx.actor.team=message.team;ctx.actor.id=message.you;
  ctx.loadWorld(message.world);
 }
 async function resync(){net.resyncs++;try{takeWorld(await post({action:'sync',token}));}catch(e){net.error=e.message;}}
 function receive(message){
  if(message.type==='world')takeWorld(message);
  else if(message.type==='players')net.players=message.players;
  else if(message.type==='event'){
   // A gap means this page missed something: take the whole world again rather than guess.
   if(message.event.n!==world.events+1){resync();return;}
   F.applyEvent(world,message.event);net.events++;ctx.handle(message.event);}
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
 async function start(){
  try{
   const base={name:ctx.Q.get('name')||'',team:ctx.Q.get('team')||undefined};
   const entry=await post(wanted==='new'?{action:'create',...base}:{action:'join',code:wanted,...base});
   token=entry.token;takeWorld(entry);
   if(wanted==='new'){const url=new URL(location.href);url.searchParams.set('room',entry.code);history.replaceState(null,'',url);}
   await sendPose();listen();
  }catch(e){net.error=e.message;if(auto&&ctx.localAuthority){net.state='local';ctx.setAuthority(ctx.localAuthority);return;}net.state='failed';ctx.status(e.message);}
 }
 const sendPose=()=>post({action:'pose',token,p:[ctx.pos.x,ctx.pos.y,ctx.pos.z],yaw:ctx.yaw}).catch(()=>{});
 setInterval(()=>{if(token&&net.state==='online')sendPose();},100);
 addEventListener('pagehide',()=>{stopped=true;if(token)navigator.sendBeacon?.(API,new Blob([JSON.stringify({action:'leave',token})],{type:'application/json'}));});

 // Other players: a capsule in their team colour, eased towards where the server last said they were.
 const COLOR={red:0xd9463e,blue:0x3e7bd9,green:0x49b35c,gold:0xd9b23e},bodies=new Map(),shape=new T.CapsuleGeometry(.3,1.15,4,10);
 ctx.onDraw(dt=>{
  const seen=new Set();
  for(const p of net.players){if(p.id===net.id||!p.online||!p.p)continue;seen.add(p.id);let m=bodies.get(p.id);
   if(!m){m=new T.Mesh(shape,new T.MeshLambertMaterial({color:COLOR[p.team]||0xcccccc}));m.position.set(p.p[0],p.p[1]-.88,p.p[2]);const nose=new T.Mesh(new T.BoxGeometry(.18,.12,.3),new T.MeshLambertMaterial({color:0x222222}));nose.position.set(0,.6,.3);m.add(nose);scene.add(m);bodies.set(p.id,m);}
   const k=Math.min(1,dt*12);m.position.x+=(p.p[0]-m.position.x)*k;m.position.y+=(p.p[1]-.88-m.position.y)*k;m.position.z+=(p.p[2]-m.position.z)*k;m.rotation.y=p.yaw||0;}
  for(const [id,m] of bodies)if(!seen.has(id)){scene.remove(m);m.material.dispose();bodies.delete(id);}
 });
 ctx.hudLine(()=>net.state==='local'?'building on this device (no world server)':net.code?`world ${net.code} · ${net.players.filter(p=>p.online).length} here · team ${net.team} · ${net.state}`:`shared world: ${net.state}${net.error?' ('+net.error+')':''}`);
 ctx.lab.net=net;
 start();
});
