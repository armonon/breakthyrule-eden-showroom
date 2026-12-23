// Fort worlds: the server owns every structure. Players send intents (place, fill, carve, hit, blast...); the server
// checks them, applies them with the same fort-rules.js the browser uses, and tells everyone in the world what
// changed: the changed pieces' masks and, for a collapse, the falling groups with their delays and a seed. Each
// device stages the debris itself from that.
//
// Transport-agnostic, like server/expedition.mjs: command() for requests, subscribe() for a member's event stream.
// A world is reached by its six-character code and outlives its players: it is saved to its own file and loaded
// again when someone joins with the code.
import crypto from 'node:crypto';
import '../fort-rules.js';
import '../fort-siege.js';
import {openFortStorage} from './fort-storage.mjs';

const F=globalThis.FortRules,Siege=globalThis.FortSiege;
export class FortError extends Error{constructor(status,message){super(message);this.status=status;}}
// What each weapon does is decided here, never by the client.
export const FORT_WEAPONS={rifle:{dmg:34,range:200},pistol:{dmg:22,range:120},smg:{dmg:16,range:120},pump:{dmg:14,range:40},sniper:{dmg:120,range:400},axe:{strike:70,reach:4},ram:{strike:160,reach:5},
  rocket:{r:1,power:420,reach:170,every:.5},c4:{r:1.8,power:900,reach:60,every:.4},frag:{r:1.2,power:500,reach:60,every:.4},pipe:{r:.9,power:380,reach:60,every:.4}};
const TEAMS=['red','blue','green','gold'];

export function createFortService({storageDir=null,storageAdapter=null,clock=()=>(performance.timeOrigin+performance.now())/1000,wallClock=()=>Date.now()/1000,
  grace=60,maxWorlds=32,maxPlayers=10,maxPieces=F.MAX_PIECES,idleUnload=300,groundAt=null,permanent=[],obstacles=null}={}){
  // obstacles(x, z, r) -> [[x0,y0,z0,x1,y1,z1]]: the host world's own solid boxes, which a siege's attackers walk round.
  // permanent: codes of worlds that always exist (an open world's one shared fort world); joining one creates it if needed.
  const storage=storageAdapter||(storageDir?openFortStorage(storageDir):null);
  const worlds=new Map(),sessions=new Map(),limits=new Map();let closed=false,lastPlayers=-Infinity;
  const fail=(status,message)=>{throw new FortError(status,message);};
  const digest=token=>crypto.createHash('sha256').update(token).digest('hex');
  function limit(key,count,period){const now=clock();let b=limits.get(key);if(!b||now>=b.until){b={count:0,until:now+period};limits.set(key,b);}if(++b.count>count)fail(429,'Slow down a little.');}
  const cleanName=v=>String(v||'').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,24);

  /* ----------------------------------------------------------------- worlds */
  function save(room,force=false){
    if(!storage||!room.dirty)return;const now=clock();if(!force&&now-room.savedAt<1)return;
    storage.write(room.code,{v:1,code:room.code,created:room.created,savedWall:wallClock(),keys:room.keys||{},world:F.serialise(room.world)});room.dirty=false;room.savedAt=now;
  }
  function load(code){
    let room=worlds.get(code);if(room)return room;
    const saved=storage?.read(code);if(!saved)return null;
    if(saved.v!==1||saved.code!==code)fail(500,'That fort world could not be read.');
    if(worlds.size>=maxWorlds)unloadIdle(true);
    if(worlds.size>=maxWorlds)fail(503,'Too many fort worlds are open. Try again shortly.');
    const keys={};if(saved.keys&&typeof saved.keys==='object')for(const t of TEAMS)if(typeof saved.keys[t]==='string'&&/^[a-f0-9]{64}$/.test(saved.keys[t]))keys[t]=saved.keys[t];
    room={code,world:F.deserialise(saved.world,{groundAt,maxPieces}),members:new Map(),created:saved.created,dirty:false,savedAt:clock(),emptySince:clock(),keys};
    worlds.set(code,room);return room;
  }
  function unloadIdle(force=false){
    const now=clock();
    for(const room of [...worlds.values()])if(!room.members.size&&storage&&(force||now-room.emptySince>idleUnload)){save(room,true);worlds.delete(room.code);}
  }
  const publicPlayers=room=>[...room.members.values()].map(m=>({id:m.id,name:m.name,team:m.team,p:m.pose,yaw:m.yaw,online:!!m.stream}));
  const snapshot=(room,member)=>({type:'world',code:room.code,you:member.id,team:member.team,locked:Object.keys(room.keys||{}),n:room.world.events,world:F.serialise(room.world),players:publicPlayers(room),limits:{pieces:room.world.maxPieces,players:maxPlayers}});
  function broadcast(room,message){for(const m of room.members.values())if(m.stream){try{m.stream.send(message);}catch{m.stream=null;}}}

  /* ---------------------------------------------------------------- members */
  function enter(room,data){
    if(room.members.size>=maxPlayers)fail(409,'This fort already has '+maxPlayers+' players.');
    const team=pickTeam(room,data),token=crypto.randomBytes(32).toString('hex');
    const member={id:crypto.randomBytes(6).toString('hex'),name:cleanName(data.name)||'Builder',team,token,tokenHash:digest(token),room,seen:clock(),stream:null,pose:[0,0,0],yaw:0,posed:false,cool:{}};
    room.members.set(member.tokenHash,member);sessions.set(member.tokenHash,member);room.emptySince=null;
    broadcast(room,{type:'players',players:publicPlayers(room)});
    return {token,...snapshot(room,member)};
  }
  // Team keys: a team's first player may lock it with a key; after that only those who give the key join it. Teams
  // stay open until someone locks them. Keys are stored only as hashes, salted with the world's code.
  const keyHash=(room,key)=>crypto.createHash('sha256').update('fort-team:'+room.code+':'+key).digest('hex');
  const cleanKey=v=>typeof v==='string'?v.trim().slice(0,64):'';
  const count=(room,team)=>[...room.members.values()].filter(m=>m.team===team).length;
  function pickTeam(room,data){
    room.keys||={};const key=cleanKey(data.key),hash=key?keyHash(room,key):null;
    if(TEAMS.includes(data.team)){const t=data.team;
      if(room.keys[t]&&room.keys[t]!==hash)fail(403,key?'That is not the key for team '+t+'.':'Team '+t+' is locked. Ask a friend on it for the key.');
      if(!room.keys[t]&&key){room.keys[t]=hash;room.dirty=true;}return t;}
    if(hash){const mine=TEAMS.find(t=>room.keys[t]===hash);if(mine)return mine;}
    const open=TEAMS.filter(t=>!room.keys[t]);if(!open.length)fail(403,'Every team here is locked. Ask a friend for their team key.');
    const t=open.reduce((a,b)=>count(room,b)<count(room,a)?b:a);if(hash){room.keys[t]=hash;room.dirty=true;}return t;
  }
  function drop(member){
    member.stream?.close?.();member.stream=null;member.room.members.delete(member.tokenHash);sessions.delete(member.tokenHash);
    if(!member.room.members.size){member.room.emptySince=clock();save(member.room,true);}
    else broadcast(member.room,{type:'players',players:publicPlayers(member.room)});
  }
  function authorize(token){
    if(closed)fail(503,'The fort service is unavailable.');
    const member=typeof token==='string'&&/^[a-f0-9]{64}$/.test(token)&&sessions.get(digest(token));
    if(!member||clock()-member.seen>grace&&!member.stream)fail(401,'This fort connection expired. Join again with the code.');
    member.seen=clock();return member;
  }

  /* -------------------------------------------------------------- intents */
  const point=v=>Array.isArray(v)&&v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<20000)?[v[0],v[1],v[2]]:null;
  const near=(member,p,reach)=>{const q=member.pose,dx=p[0]-q[0],dy=p[1]-q[1],dz=p[2]-q[2];return dx*dx+dy*dy+dz*dz<=reach*reach;};
  const centre=p=>{const b=F.pieceBox(p);return [(b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2];};
  // Rebuild the operation from the fields we accept, with every strength and radius chosen by the server.
  function sanitize(member,raw){
    if(!raw||typeof raw!=='object')fail(400,'Bad request.');
    const world=member.room.world,piece=()=>{const p=world.pieces.get(raw.id);if(!p)fail(404,'That piece is gone.');return p;};
    const reach=(p,metres,what='too far')=>{if(!member.posed||!near(member,p,metres))fail(403,'That is '+what+'.');};
    switch(raw.t){
      case 'place':{const op={t:'place',type:raw.type,mat:raw.mat,x:raw.x,y:raw.y,z:raw.z,rot:raw.rot,filled:raw.filled===true};
        if(!F.TYPES[op.type]||!F.MATERIALS[op.mat]||![op.x,op.y,op.z].every(Number.isSafeInteger)||![0,1,2,3].includes(op.rot))fail(400,'Bad request.');
        reach(centre({...op}),26);return op;}
      case 'fill':case 'carve':{const p=piece();if(!Array.isArray(raw.cells)||raw.cells.length>128||!raw.cells.every(Number.isInteger))fail(400,'Bad request.');reach(centre(p),12);return {t:raw.t,id:p.id,cells:raw.cells.slice()};}
      case 'fillNear':case 'repair':{const p=piece(),at=point(raw.p)||centre(p);reach(centre(p),12);return {t:raw.t,id:p.id,n:Math.max(1,Math.min(4,raw.n|0)),p:at};}
      case 'upgrade':{const p=piece();if(!F.MATERIALS[raw.mat])fail(400,'Bad request.');reach(centre(p),12);return {t:'upgrade',id:p.id,mat:raw.mat};}
      case 'remove':{const p=piece();reach(centre(p),12);return {t:'remove',id:p.id};}
      case 'toggle':{const p=piece();reach(centre(p),7);return {t:'toggle',id:p.id};}
      case 'hit':{const w=FORT_WEAPONS[raw.weapon||'rifle'],o=point(raw.o),d=point(raw.d);if(!w||!w.dmg||!o||!d)fail(400,'Bad request.');reach(o,3.5,'not where you are');return {t:'hit',o,d,dmg:w.dmg,range:w.range};}
      case 'strike':{const w=FORT_WEAPONS[raw.weapon||'axe'],p=piece();if(!w||!w.strike||!Number.isInteger(raw.cell))fail(400,'Bad request.');reach(F.cellCentre(p,Math.max(0,Math.min(F.TYPES[p.type].n-1,raw.cell))),w.reach);return {t:'strike',id:p.id,cell:raw.cell,dmg:w.strike};}
      case 'blast':{const w=FORT_WEAPONS[raw.weapon||'rocket'],c=point(raw.c),d=point(raw.d);if(!w||!w.r||!c)fail(400,'Bad request.');reach(c,w.reach);
        const now=clock(),key=raw.weapon||'rocket';if(now-(member.cool[key]||-9)<w.every)fail(429,'Slow down a little.');member.cool[key]=now;
        return d?{t:'blast',c,r:w.r,power:w.power,d}:{t:'blast',c,r:w.r,power:w.power};}
      default:fail(400,'Unknown fort operation.');
    }
  }
  function applyOp(room,op,actor){
    const event=F.apply(room.world,op,actor);if(!event.ok)return event;
    room.dirty=true;broadcast(room,{type:'event',by:actor.id,event:JSON.parse(JSON.stringify(event))});save(room);
    if(event.t==='blast'&&room.siege)room.siege.blastAt(event.origin,event.r||1);
    return event;
  }

  /* ----------------------------------------------------------------- sieges */
  // A shared world's siege runs here, once, for everyone: the attackers' moves go out ten times a second, their
  // blows on walls are ordinary operations, and a blow on a player goes to that player alone.
  const byId=(room,id)=>[...room.members.values()].find(m=>m.id===id);
  function siegeCommand(room,member,data){
    if(data.cmd==='stop'){room.siege?.stop();sendSiege(room,true);return {ok:true};}
    if(data.cmd!=='start')fail(400,'Bad request.');
    let banner=0,bd=Infinity;for(const id of room.world.banners){const p=room.world.pieces.get(id);if(!p||!F.popcount(p.mask))continue;const c=centre(p),d=Math.hypot(c[0]-member.pose[0],c[2]-member.pose[2]);if(d<bd){bd=d;banner=id;}}
    if(!banner)return {ok:false,why:'nobanner'};if(bd>60)return {ok:false,why:'farbanner'};
    room.siege=Siege.create({F,world:room.world,seed:(room.world.seed^0x51E6E)>>>0,groundAt:(x,z)=>room.world.ground(x,z),obstacles,
      send:op=>applyOp(room,op,{team:'siege',id:'siege'}),
      players:()=>[...room.members.values()].filter(m=>m.posed&&m.stream).map(m=>({id:m.id,x:m.pose[0],y:m.pose[1]-1.75,z:m.pose[2]})),
      onHurt(id,dmg,weapon){const m=byId(room,id);try{m?.stream?.send({type:'hurt',dmg,weapon});}catch{}},
      onChange(what){if(['wave','cleared','won','lost','start','stop','kill'].includes(what))broadcast(room,{type:'siegeNews',what});}});
    room.siegeAt=clock();room.siegeDone=0;room.siege.start(banner);sendSiege(room,true);return {ok:true};
  }
  function siegeHit(room,member,data){
    const w=FORT_WEAPONS[data.weapon||'rifle'],o=point(data.o),d=point(data.d);if(!w||!w.dmg||!o||!d)fail(400,'Bad request.');
    if(!member.posed||!near(member,o,3.5))fail(403,'That is not where you are.');
    const s=room.siege;if(!s)return {ok:true,hit:false};
    const h=Siege.hitRayOn(s.state.attackers,o,d,w.range);if(!h||F.raycast(room.world,o,d,h.t))return {ok:true,hit:false};
    s.hurt(h.attacker,h.head?w.dmg*2:w.dmg);return {ok:true,hit:true,id:h.attacker.id};
  }
  function sendSiege(room,force=false){const s=room.siege;if(!s)return;const phase=s.state.phase;
    if(phase==='idle'&&!force)return;broadcast(room,{type:'siege',s:s.wire()});
    room.siegeDone=phase==='idle'||phase==='won'||phase==='lost'?(room.siegeDone||0)+1:0;}
  function tickSieges(now){
    for(const room of worlds.values()){const s=room.siege;if(!s)continue;
      if(![...room.members.values()].some(m=>m.stream)){s.stop();room.siege=null;continue;}
      const dt=Math.min(.25,Math.max(0,now-(room.siegeAt||now)));room.siegeAt=now;
      for(let left=dt;left>1e-6;left-=1/30)s.tick(Math.min(1/30,left));
      if((room.siegeDone||0)<3)sendSiege(room);}
  }
  function command(data={},{ip='local'}={}){
    if(closed)fail(503,'The fort service is unavailable.');
    if(!data||typeof data!=='object'||Array.isArray(data))fail(400,'Bad request.');
    const action=data.action;
    if(action==='create'){limit('entry:'+ip,20,60);
      if(worlds.size>=maxWorlds)unloadIdle(true);if(worlds.size>=maxWorlds)fail(503,'Too many fort worlds are open. Try again shortly.');
      let code;do{code=crypto.randomBytes(4).toString('hex').slice(0,6).toUpperCase();}while(worlds.has(code)||storage?.has(code));
      const room={code,world:F.createWorld({seed:crypto.randomBytes(4).readUInt32LE(0),groundAt,maxPieces}),members:new Map(),created:wallClock(),dirty:true,savedAt:-Infinity,emptySince:null,keys:{}};
      worlds.set(code,room);save(room,true);return enter(room,data);}
    if(action==='join'){limit('entry:'+ip,20,60);
      const code=String(data.code||'').trim().toUpperCase();if(!/^[A-F0-9]{6}$/.test(code))fail(404,'That fort code was not found.');
      let room=load(code);
      if(!room&&permanent.includes(code)){room={code,world:F.createWorld({seed:parseInt(code,16)>>>0,groundAt,maxPieces}),members:new Map(),created:wallClock(),dirty:true,savedAt:-Infinity,emptySince:null,keys:{}};worlds.set(code,room);save(room,true);}
      if(!room)fail(404,'That fort code was not found.');return enter(room,data);}
    const member=authorize(data.token),room=member.room;
    if(action==='leave'){drop(member);return {ok:true};}
    if(action==='sync')return snapshot(room,member);
    if(action==='pose'){limit('pose:'+member.tokenHash,30,1);const p=point(data.p);if(!p)fail(400,'Bad request.');member.pose=p;member.yaw=Number.isFinite(data.yaw)?data.yaw:0;member.posed=true;return {ok:true};}
    if(action==='team'){if(!TEAMS.includes(data.team))fail(400,'Bad request.');limit('team:'+member.tokenHash,5,10);member.team=pickTeam(room,{team:data.team,key:data.key});broadcast(room,{type:'players',players:publicPlayers(room)});return {ok:true,team:member.team};}
    // Lock your own team with a key (or change it). Only someone already on the team can.
    if(action==='lock'){limit('team:'+member.tokenHash,5,10);const key=cleanKey(data.key);if(key.length<3)fail(400,'A team key needs at least 3 characters.');
      room.keys[member.team]=keyHash(room,key);room.dirty=true;save(room,true);broadcast(room,{type:'locked',locked:Object.keys(room.keys)});return {ok:true,team:member.team};}
    if(action==='siege'){limit('siege:'+member.tokenHash,4,5);return siegeCommand(room,member,data);}
    if(action==='siegeHit'){limit('op:'+member.tokenHash,40,1);return siegeHit(room,member,data);}
    if(action==='op'){limit('op:'+member.tokenHash,40,1);
      const event=applyOp(room,sanitize(member,data.op),{team:member.team,id:member.id});
      if(!event.ok)return {ok:false,why:event.why};return {ok:true,n:event.n};}
    fail(400,'Unknown fort action.');
  }
  // A member's stream: first the whole world, then every event and the player list as they happen.
  function subscribe(token,send,close=()=>{}){
    const member=authorize(token);member.stream?.close?.();
    const stream={send,close};member.stream=stream;send(snapshot(member.room,member));
    broadcast(member.room,{type:'players',players:publicPlayers(member.room)});
    return ()=>{if(member.stream===stream){member.stream=null;member.seen=clock();}};
  }
  function tick(){
    if(closed)return;const now=clock();tickSieges(now);
    for(const [key,b] of limits)if(now>=b.until)limits.delete(key);
    for(const member of [...sessions.values()])if(!member.stream&&now-member.seen>grace)drop(member);
    if(now-lastPlayers>=.1){lastPlayers=now;for(const room of worlds.values())if(room.members.size>1)broadcast(room,{type:'players',players:publicPlayers(room)});}
    for(const room of worlds.values())save(room);
    unloadIdle();
  }
  function close(){if(closed)return;for(const room of worlds.values())save(room,true);closed=true;for(const m of sessions.values()){m.stream?.close?.();m.stream=null;}storage?.close();worlds.clear();sessions.clear();}
  return {command,subscribe,tick,close,
    stats:()=>({worlds:worlds.size,players:sessions.size,online:[...sessions.values()].filter(m=>m.stream).length,saved:storage?storage.list().length:0}),
    available:()=>({available:!closed,maxPlayers,maxPieces,transport:'ndjson',durable:!!storage,teams:TEAMS}),
    _world:code=>worlds.get(code)?.world||null};
}
