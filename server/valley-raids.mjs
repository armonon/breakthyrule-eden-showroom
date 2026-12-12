// Raids between players' villages of Thy Valley (valley.html). A player who opens their gates leaves a copy of their village
// here; others may raid the copy while they are away, and its own villagers defend it. POST /api/valley/raids {op, ...}:
//
//   open     {village}                     open the gates -> {id, secret, name, shield}
//   look     {id, secret, village?}        bring the copy up to date; -> {name, shield, reports, targets}
//   begin    {id, secret, target}          -> {raid, village, army, seed, name}; the target waits for this raid and no other
//   end      {id, secret, raid, side, log} the server plays the raid again from what the attacker did; its result is the result
//   replay   {id, secret, report}          the recording of a raid on or by you
//   seen     {id, secret, reports}         you have read these
//   close    {id, secret}                  shut the gates: the copy and its reports are deleted
//
// What is trusted: nothing but the list of moves, and that is only a list of wishes. The army comes from the attacker's own
// stored village, the defenders from the stored copy, and the fight from valley-siege.js run here in a worker thread.
// What is not checked: whether a village was built honestly. Its economy lives in the owner's browser, so a village is only
// held to what a village can be (ValleySiege.check). Nothing a visitor typed is stored; names come from the game's lists.
// Rules: at most a fifth of the stores, nobody dies, a shield after every raid, raiding others ends your own shield, and the
// same village cannot be raided twice by the same player within a day. EDEN_VALLEY_RAIDS=0 turns all of it off.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import {Worker} from 'node:worker_threads';
import {openFortStorage} from './fort-storage.mjs';
for(const f of ['npc-brain','valley-land','valley-folk','valley-walls','valley-raid','valley-learning','valley-society','valley-works','valley-sim','valley-siege'])await import(`../${f}.js`);
const {ValleySiege:Siege}=globalThis,HOUR=3600e3;
const FIRST=['Amber','Ash','Barley','Birch','Clay','Copper','Crow','Dew','Elder','Ember','Fern','Flint','Hazel','Heron','Honey','Lark','Linden','Moss','Otter','Reed','Rowan','Salt','Slate','Thistle','Willow','Wren'],LAST=['brook','field','ford','gate','hollow','mere','rest','ridge','stead','well'];
const GROWN=[[41,6],[19,8],[67,11],[28,15],[53,21]];
class No extends Error{constructor(status,why){super(why);this.status=status;this.why=why;}}

// A server that was killed leaves its lock behind. If that process is gone from this computer, the lock means nothing.
function openStore(dir){const lock=path.join(dir,'writer.lock');try{const q=JSON.parse(fs.readFileSync(lock,'utf8'));if(q.host===os.hostname()&&q.pid!==process.pid){let alive=true;try{process.kill(q.pid,0);}catch(e){alive=e.code!=='ESRCH';}if(!alive)fs.unlinkSync(lock);}}catch{}return openFortStorage(dir);}

export function createValleyRaids({dir,enabled=process.env.EDEN_VALLEY_RAIDS!=='0',clock=Date.now,grown=GROWN,maxVillages=1500,keepDays=45,raidMinutes=9,work=null}={}){
 let store=null,tapes=null,opened=false,why='';const villages=new Map(),raids=new Map(),limits=new Map();let queue=Promise.resolve(),waiting=0,growing=null;
 const hash=s=>crypto.createHash('sha256').update(s).digest('hex'),fresh=has=>{let id;do id=crypto.randomBytes(3).toString('hex').toUpperCase();while(has(id));return id;};
 function ready(){if(!enabled)throw new No(503,'off');if(opened){if(!store)throw new No(503,'off');return;}opened=true;try{store=openStore(path.join(dir,'villages'));tapes=openStore(path.join(dir,'recordings'));}catch(e){why=e.message;store?.close();store=null;console.warn('Valley raids are off:',e.message);throw new No(503,'off');}
  for(const id of store.list()){try{const v=store.read(id);if(v?.v!==1||!Siege.check(v.village)||!v.grown&&clock()-v.at>keepDays*24*HOUR){drop(id,v);continue;}villages.set(id,v);}catch{}}growing=grow();}
 const write=v=>store.write(v.id,v);
 function drop(id,v){villages.delete(id);for(const r of v?.reports||[])forget(r.tape);try{fs.unlinkSync(path.join(dir,'villages',id+'.json'));}catch{}}
 // a recording is kept while anybody still has a report that points at it
 function forget(tape){if(!tape)return;for(const v of villages.values())if(v.reports.some(r=>r.tape===tape))return;try{fs.unlinkSync(path.join(dir,'recordings',tape+'.json'));}catch{}}
 const nameOf=()=>{for(let i=0;i<60;i++){const n=FIRST[crypto.randomInt(FIRST.length)]+LAST[crypto.randomInt(LAST.length)];if(![...villages.values()].some(v=>v.name===n))return n;}return 'Far'+LAST[crypto.randomInt(LAST.length)];};
 // a few villages that belong to nobody, so there is always somebody over the hill; the game says which they are
 async function grow(){for(const [seed,days] of grown){if([...villages.values()].some(v=>v.grown===seed))continue;try{const {village}=await job({grow:{seed,days}});if(!village||!store)continue;const v={v:1,id:fresh(i=>villages.has(i)),name:nameOf(),grown:seed,at:clock(),shield:0,village,reports:[],raided:{}};villages.set(v.id,v);write(v);}catch(e){console.warn('A village did not grow:',e.message);}}}
 // one raid at a time is worked out, off the main thread, and none may take longer than twenty seconds
 function job(data){if(work)return work(data);if(waiting>=6)return Promise.reject(new No(503,'busy'));waiting++;const run=queue.then(()=>new Promise((yes,no)=>{const w=new Worker(new URL('./valley-raid-worker.mjs',import.meta.url),{workerData:data,resourceLimits:{maxOldGenerationSizeMb:256}}),t=setTimeout(()=>{w.terminate();no(Error('too slow'));},data.grow?60000:20000);t.unref?.();w.once('message',m=>{clearTimeout(t);w.terminate();yes(m);});w.once('error',e=>{clearTimeout(t);no(e);});w.once('exit',()=>{clearTimeout(t);no(Error('the worker ended'));});})).finally(()=>{waiting--;});queue=run.catch(()=>{});return run;}
 function limit(key,count,span){const t=clock();let b=limits.get(key);if(!b||t>=b.until)limits.set(key,b={n:0,until:t+span});if(limits.size>4000)for(const [k,q] of limits)if(t>=q.until)limits.delete(k);if(++b.n>count)throw new No(429,'slow');}
 function owner(q){const v=typeof q.id==='string'&&villages.get(q.id);if(!v||v.grown||typeof q.secret!=='string'||q.secret.length>80||!crypto.timingSafeEqual(Buffer.from(hash(q.secret)),Buffer.from(v.key)))throw new No(403,'who');return v;}
 const village=p=>{const v=Siege.check(p);if(!v)throw new No(400,'village');return v;};
 const busy=v=>[...raids.values()].some(r=>r.target===v.id&&r.until>clock());
 const face=v=>({id:v.id,name:v.name,grown:!!v.grown,day:v.village.day,people:v.village.p.length,walls:v.village.b.filter(b=>b[5]&&(b[0]==='wall'||b[0]==='gate')).length,towers:v.village.b.filter(b=>b[5]&&b[0]==='tower').length,worth:Siege.worth(v.village),strength:Siege.strength(v.village)});
 function targets(me){const mine=Siege.strength(me.village),t=clock(),ok=[...villages.values()].filter(v=>v!==me&&v.shield<t&&!busy(v)&&Siege.worth(v.village)>=8&&!(me.raided[v.id]>t-24*HOUR));
  // people before grown ones, the nearest in strength first
  return ok.sort((a,b)=>(a.grown?1:0)-(b.grown?1:0)||Math.abs(Siege.strength(a.village)-mine)-Math.abs(Siege.strength(b.village)-mine)).slice(0,6).map(face);}
 const told=v=>v.reports.map(({tape,...r})=>({...r,tape:!!tape}));
 function report(v,r){v.reports.unshift(r);while(v.reports.length>12){const old=v.reports.pop();forget(old.tape);}}

 const OPS={
  open(q,ip){limit('open:'+ip,6,HOUR);if(villages.size>=maxVillages)throw new No(503,'full');const p=village(q.village),secret=crypto.randomBytes(24).toString('hex'),v={v:1,id:fresh(i=>villages.has(i)),key:hash(secret),name:nameOf(),at:clock(),shield:clock()+HOUR,village:p,reports:[],raided:{}};villages.set(v.id,v);write(v);return {id:v.id,secret,name:v.name,shield:v.shield-clock()};},
  look(q,ip){limit('look:'+ip,80,600e3);const v=owner(q);if(q.village!==undefined&&!busy(v)){const p=village(q.village);if(clock()-(v.wrote||0)>15000||JSON.stringify(p.stores)!==JSON.stringify(v.village.stores)){v.village=p;v.at=v.wrote=clock();write(v);}}return {name:v.name,shield:Math.max(0,v.shield-clock()),reports:told(v),targets:targets(v)};},
  begin(q,ip){limit('begin:'+ip,20,HOUR);const me=owner(q),v=villages.get(q.target),t=clock();for(const [k,r] of raids)if(r.until<t||r.by===me.id)raids.delete(k);if(!v||v===me)throw new No(404,'gone');if(v.shield>t)throw new No(409,'shield');if(busy(v))throw new No(409,'busy');if(me.raided[v.id]>t-24*HOUR)throw new No(409,'again');if(Siege.worth(v.village)<8)throw new No(409,'poor');
   const raid=crypto.randomBytes(18).toString('hex'),plan={village:v.village,army:Siege.army(me.village),seed:crypto.randomInt(1,1e9)};raids.set(raid,{by:me.id,target:v.id,until:t+raidMinutes*60e3,plan});return {raid,name:v.name,...plan};},
  async end(q,ip){limit('end:'+ip,30,HOUR);const me=owner(q),r=typeof q.raid==='string'&&raids.get(q.raid);if(!r||r.by!==me.id||r.until<clock())throw new No(404,'gone');if(!Siege.SIDES.includes(q.side)||!Siege.checkLog(q.log))throw new No(400,'bad');raids.delete(q.raid);const v=villages.get(r.target);if(!v)throw new No(404,'gone');
   const hold=crypto.randomUUID();raids.set(hold,{by:me.id,target:v.id,until:clock()+60e3});let out;try{out=await job({plan:{...r.plan,side:q.side},log:q.log});}finally{raids.delete(hold);}
   const s=out.result,t=clock(),tape=fresh(i=>tapes.has(i));tapes.write(tape,{z:zlib.gzipSync(JSON.stringify(out.recording)).toString('base64')});
   // what was carried away is gone from the copy as well; the owner's own village pays when they come back
   ['food','wood','stone'].forEach((k,i)=>{v.village.stores[i]=Math.max(0,v.village.stores[i]-s.taken[k]);});
   const base={at:t,side:q.side,day:s.d,size:s.size,fell:s.fell,taken:s.taken,share:s.share,broke:s.broke,hurt:s.hurt,heroes:s.heroes,lost:s.lost,x:s.x,z:s.z,tape};
   if(v.grown){v.shield=t+2*HOUR;['food','wood','stone'].forEach((k,i)=>{v.village.stores[i]+=s.taken[k];});}else{v.shield=t+(s.lost?12:5)*HOUR;report(v,{id:crypto.randomUUID(),way:'in',who:me.name,seen:false,...base});}
   me.raided[v.id]=t;for(const k in me.raided)if(me.raided[k]<t-24*HOUR)delete me.raided[k];me.shield=0;report(me,{id:crypto.randomUUID(),way:'out',who:v.name,grown:!!v.grown,seen:true,...base});write(v);write(me);return {sum:{...s,who:v.name,grown:!!v.grown},report:me.reports[0].id};},
  replay(q,ip){limit('replay:'+ip,40,600e3);const r=owner(q).reports.find(r=>r.id===q.report);if(!r?.tape||!tapes.has(r.tape))throw new No(404,'gone');const {tape,...rest}=r;return {report:rest,recording:JSON.parse(zlib.gunzipSync(Buffer.from(tapes.read(tape).z,'base64')))};},
  seen(q,ip){limit('look:'+ip,80,600e3);const v=owner(q),ids=new Set(Array.isArray(q.reports)?q.reports.slice(0,20):[]);for(const r of v.reports)if(ids.has(r.id))r.seen=true;write(v);return {};},
  close(q){const v=owner(q);for(const [k,r] of raids)if(r.by===v.id||r.target===v.id)raids.delete(k);drop(v.id,v);return {};}};

 async function command(q,ip=''){if(!q||typeof q!=='object'||typeof q.op!=='string'||!Object.hasOwn(OPS,q.op))throw new No(400,'bad');ready();return OPS[q.op](q,ip);}
 async function handle(req,res,address,{readBody,send,ip}){if(address.pathname!=='/api/valley/raids')return false;const json=(s,v)=>send(res,s,JSON.stringify(v),{'Content-Type':'application/json'});if(req.method!=='POST'){json(405,{ok:false,why:'method'});return true;}
  let q;try{q=JSON.parse(await readBody(req,65536));}catch(e){json(e.status||400,{ok:false,why:'bad'});return true;}
  try{json(200,{ok:true,...await command(q,ip)});}catch(e){if(!(e instanceof No)){console.warn('Valley raids:',e.message);json(500,{ok:false,why:'broken'});}else json(e.status,{ok:false,why:e.why});}return true;}
 return {command,handle,villages,raids,get grown(){return growing;},get why(){return why;},close(){try{store?.close();}catch{}try{tapes?.close();}catch{}store=tapes=null;}};
}
