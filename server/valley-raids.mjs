// Raids between players' villages of Thy Valley (valley.html). A player who opens their gates leaves a copy of their village
// here; others may raid the copy while they are away, and its own villagers defend it. POST /api/valley/raids {op, ...}:
//
//   open     {village}                     open the gates -> {id, secret, name, shield}
//   look     {id, secret, village?}        bring the copy up to date; -> {name, shield, reports, targets, standing}
//   begin    {id, secret, target|back}     look: -> {raid, village, army, seed:0, war, name}; free, and the village is held three minutes
//   go       {id, secret, raid}            commit to it: -> {seed, until}; the dice are thrown now and the raid's clock starts
//   end      {id, secret, raid, side, log} the server plays the raid again from what the attacker did; its result is the result
//   road     {id, secret}                  -> {rungs}: the twelve strongholds, which are open to you and your best on each
//   spend    {id, secret, line}            buy one level at the War Table with spoils -> {standing}
//   songs    {id, secret}                  -> {top, place, of}: the villages most sung about
//   replay   {id, secret, report}          the recording of a raid on or by you
//   seen     {id, secret, reports}         you have read these
//   close    {id, secret}                  shut the gates: the copy and its reports are deleted, what you have earned is kept
//   open     {id, secret, village}         open closed gates again, with everything you had earned
//
// Renown, spoils, War Table levels and deeds live only here, on the village's record, and only a raid this server has played
// again moves them (the rules are valley-renown.js). The browser is told; it is never asked. There is no walking away: a raid
// on a player that was committed with go and never ended counts as one that won nothing. Only looking costs nothing.
//
// What is trusted: nothing but the list of moves, and that is only a list of wishes. The army comes from the attacker's own
// stored village, the defenders from the stored copy, and the fight from valley-siege.js run here in a worker thread.
// What is not checked: whether a village was built honestly. Its economy lives in the owner's browser, so a village is only
// held to what a village can be (ValleySiege.check). Nothing a visitor typed is stored; names come from the game's lists.
// Rules: at most a fifth of the stores, nobody dies, a shield after every raid on a player, raiding others ends your own shield,
// and the same village cannot be raided twice by the same player within a day, except to strike back at who raided you. The
// strongholds of the road are never shielded or changed, and each may be raided again after twenty minutes. EDEN_VALLEY_RAIDS=0 turns all of it off.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {Worker} from 'node:worker_threads';
import {openFortStorage} from './fort-storage.mjs';
for(const f of ['npc-brain','valley-land','valley-folk','valley-walls','valley-raid','valley-learning','valley-society','valley-works','valley-sim','valley-siege','valley-renown'])await import(`../${f}.js`);
const {ValleySiege:Siege,ValleyRenown:Renown}=globalThis,HOUR=3600e3,KEPT=12;
const FIRST=['Amber','Ash','Barley','Birch','Clay','Copper','Crow','Dew','Elder','Ember','Fern','Flint','Hazel','Heron','Honey','Lark','Linden','Moss','Otter','Reed','Rowan','Salt','Slate','Thistle','Willow','Wren'],LAST=['brook','field','ford','gate','hollow','mere','rest','ridge','stead','well'];
class No extends Error{constructor(status,why){super(why);this.status=status;this.why=why;}}

export function createValleyRaids({dir,enabled=process.env.EDEN_VALLEY_RAIDS!=='0',clock=Date.now,grown=[],road=Renown.ROAD,maxVillages=1500,keepDays=45,raidMinutes=9,lookMinutes=3,work=null}={}){
 let store=null,tapes=null,opened=false,why='';const villages=new Map(),raids=new Map(),limits=new Map();let queue=Promise.resolve(),waiting=0,growing=null,sowing=false;const working=new Set(),rungs=new Map();
 const hash=s=>crypto.createHash('sha256').update(s).digest('hex'),fresh=has=>{let id;do id=crypto.randomBytes(3).toString('hex').toUpperCase();while(has(id));return id;};
 function ready(){if(!enabled)throw new No(503,'off');if(opened){if(!store)throw new No(503,'off');return;}opened=true;try{store=openFortStorage(path.join(dir,'villages'));tapes=openFortStorage(path.join(dir,'recordings'));}catch(e){why=e.message;store?.close();store=null;console.warn('Valley raids are off:',e.message);throw new No(503,'off');}
  for(const id of store.list()){try{const v=store.read(id),old=!v?.grown&&clock()-v?.at>keepDays*24*HOUR;if(v?.v!==1||old||!v.closed&&!Siege.check(v.village)||v.rung&&(v.made!==Renown.VERSION||!road[v.rung-1]||rungs.has(v.rung))){drop(id,v);continue;}villages.set(id,keep(v));if(v.rung)rungs.set(v.rung,id);}catch{}}sow();}
 const write=v=>store.write(v.id,v);
 // what a record holds besides the village itself; records from before there was any renown get it here
 function keep(v){v.renown??=0;v.peak??=v.renown;v.spoils??=0;v.war??={};v.road??={};v.roadAt??={};v.deeds??=[];v.tally??={};v.reports??=[];v.raided??={};return v;}
 function drop(id,v){villages.delete(id);for(const r of v?.reports||[])forget(r.tape);try{fs.unlinkSync(path.join(dir,'villages',id+'.json'));}catch{}}
 // a recording is kept while anybody still has a report that points at it
 function forget(tape){if(!tape)return;for(const v of villages.values())if(v.reports.some(r=>r.tape===tape))return;try{fs.unlinkSync(path.join(dir,'recordings',tape+'.json'));}catch{}}
 const nameOf=()=>{for(let i=0;i<60;i++){const n=FIRST[crypto.randomInt(FIRST.length)]+LAST[crypto.randomInt(LAST.length)];if(![...villages.values()].some(v=>v.name===n))return n;}return 'Far'+LAST[crypto.randomInt(LAST.length)];};
 // a few villages that belong to nobody, so there is always somebody over the hill; the game says which they are
 async function grow(){for(const [seed,days] of grown){if([...villages.values()].some(v=>v.grown===seed&&!v.rung))continue;try{const {village}=await job({grow:{seed,days}});if(!village||!store)continue;const v=keep({v:1,id:fresh(i=>villages.has(i)),name:nameOf(),grown:seed,at:clock(),shield:0,village});villages.set(v.id,v);write(v);}catch(e){console.warn('A village did not grow:',e.message);}}
  // then the road, the first stronghold first, one at a time through the same queue so that raids are worked out in between
  for(const q of road){if(!store)return;if(rungs.has(q.rung))continue;try{const {village}=await job({grow:{seed:q.seed,days:q.days,rung:q.rung}});if(!village||!store)continue;const v=keep({v:1,id:fresh(i=>villages.has(i)),name:q.name,grown:q.seed,rung:q.rung,made:Renown.VERSION,at:clock(),shield:0,village,war:{...q.war}});villages.set(v.id,v);rungs.set(q.rung,v.id);write(v);}catch(e){console.warn('A stronghold did not grow:',q.name,e.message);}}}
 // anything that failed to grow is tried again the next time somebody looks down the road
 function sow(){if(sowing)return;sowing=true;growing=grow().finally(()=>{sowing=false;});}
 // one raid at a time is worked out, off the main thread, and none may take longer than twenty seconds
 function job(data){if(work)return work(data);if(waiting>=6)return Promise.reject(new No(503,'busy'));waiting++;const run=queue.then(()=>new Promise((yes,no)=>{const w=new Worker(new URL('./valley-raid-worker.mjs',import.meta.url),{workerData:data,resourceLimits:{maxOldGenerationSizeMb:256}}),t=setTimeout(()=>{w.terminate();no(Error('too slow'));},data.grow?data.grow.rung?300000:60000:20000);t.unref?.();w.once('message',m=>{clearTimeout(t);w.terminate();yes(m);});w.once('error',e=>{clearTimeout(t);no(e);});w.once('exit',()=>{clearTimeout(t);no(Error('the worker ended'));});})).finally(()=>{waiting--;});queue=run.catch(()=>{});return run;}
 function limit(key,count,span){const t=clock();let b=limits.get(key);if(!b||t>=b.until)limits.set(key,b={n:0,until:t+span});if(limits.size>4000)for(const [k,q] of limits)if(t>=q.until)limits.delete(k);if(++b.n>count)throw new No(429,'slow');}
 const holds=(v,secret)=>typeof secret==='string'&&secret.length<=80&&crypto.timingSafeEqual(Buffer.from(hash(secret)),Buffer.from(v.key));
 function owner(q){const v=typeof q.id==='string'&&villages.get(q.id);if(!v||v.grown||v.closed||!holds(v,q.secret))throw new No(403,'who');return v;}
 const village=p=>{const v=Siege.check(p);if(!v)throw new No(400,'village');return v;};
 const busy=v=>[...raids.values()].some(r=>r.target===v.id&&r.until>clock());
 // a raid on a player that was committed and never ended: the attacker lost it (one only looked at has no seed, and is just dropped). It happens once, since the raid leaves the list
 // first. Strongholds and villages nobody owns cost nothing, and the village that was not raided hears nothing of it
 function settle(k){const r=raids.get(k);raids.delete(k);if(r?.kind!=='player'||!r.plan.seed)return;const me=villages.get(r.by);if(!me||me.closed)return;
  me.renown=Math.max(0,me.renown+Renown.gain({kind:'player',stars:0,mine:me.renown,theirs:r.theirs}).renown);me.raided[r.target]=Math.max(me.raided[r.target]||0,r.at);me.tally.raids=(me.tally.raids||0)+1;
  const owedFor=r.back&&me.reports.find(q=>q.id===r.back);if(owedFor)owedFor.struck=true;write(me);}
 const lapsed=by=>{const t=clock();for(const [k,r] of raids)if(r.until<t&&(!by||r.by===by))settle(k);};
 const face=v=>({id:v.id,name:v.name,grown:!!v.grown,day:v.village.day,people:v.village.p.length,walls:v.village.b.filter(b=>b[5]&&(b[0]==='wall'||b[0]==='gate')).length,towers:v.village.b.filter(b=>b[5]&&b[0]==='tower').length,worth:Siege.worth(v.village),strength:Siege.strength(v.village),renown:v.renown,rank:Renown.rankOf(v.renown)});
 function targets(me){const mine=Siege.strength(me.village),t=clock(),ok=[...villages.values()].filter(v=>v!==me&&!v.closed&&!v.rung&&v.shield<t&&!busy(v)&&Siege.worth(v.village)>=8&&!(me.raided[v.id]>t-24*HOUR));
  // people before grown ones, then those about as well known as you (in steps of fifty renown), the nearest in strength first
  const far=v=>Math.floor(Math.abs(v.renown-me.renown)/50);return ok.sort((a,b)=>(a.grown?1:0)-(b.grown?1:0)||far(a)-far(b)||Math.abs(Siege.strength(a.village)-mine)-Math.abs(Siege.strength(b.village)-mine)).slice(0,6).map(face);}
 // a raid on you by a player can be answered for a day, once, while their gates are still open
 const owed=r=>r.way==='in'&&!!r.by&&!r.struck&&clock()-r.at<Renown.PAY.backHours*HOUR&&villages.has(r.by)&&!villages.get(r.by).closed;
 const shown=({tape,struck,...r})=>({...r,...(owed({...r,struck})?{back:true}:{})});
 const told=v=>v.reports.map(r=>({...shown(r),tape:!!r.tape}));
 // the oldest reports go first, but not one that can still be answered
 function report(v,r){v.reports.unshift(r);while(v.reports.length>KEPT){let i=v.reports.length-1;while(i>0&&owed(v.reports[i]))i--;const [old]=v.reports.splice(i||v.reports.length-1,1);forget(old.tape);}}
 const stand=v=>Renown.standing(v),wait=(me,k)=>Math.max(0,(me.roadAt[k]||0)+Renown.PAY.wait-clock()),unlocked=(me,k)=>k===1||me.road[k-1]>=1;

 const OPS={
  open(q,ip){limit('open:'+ip,6,HOUR);const t=clock(),had=typeof q.id==='string'?villages.get(q.id):null;
   // your own old record, closed or not: the same id and everything on it
   if(had&&!had.grown){if(!holds(had,q.secret))throw new No(403,'who');const p=village(q.village);if(!busy(had)){had.village=p;had.at=had.wrote=t;}
    // gates shut and opened again give no new shield, unless they stood shut for a day
    if(had.closed){had.shield=Math.max(had.shield||0,t-had.closed>24*HOUR?t+HOUR:0);delete had.closed;had.village=p;had.at=t;}write(had);return {id:had.id,secret:q.secret,name:had.name,shield:Math.max(0,had.shield-t),standing:stand(had)};}
   if(villages.size-rungs.size>=maxVillages)throw new No(503,'full');const p=village(q.village),secret=crypto.randomBytes(24).toString('hex'),v=keep({v:1,id:fresh(i=>villages.has(i)),key:hash(secret),name:nameOf(),at:t,shield:t+HOUR,village:p});villages.set(v.id,v);write(v);return {id:v.id,secret,name:v.name,shield:v.shield-t,standing:stand(v)};},
  look(q,ip){limit('look:'+ip,80,600e3);const v=owner(q);lapsed(v.id);if(q.village!==undefined&&!busy(v)){const p=village(q.village);if(clock()-(v.wrote||0)>15000||JSON.stringify(p.stores)!==JSON.stringify(v.village.stores)){v.village=p;v.at=v.wrote=clock();write(v);}}return {name:v.name,shield:Math.max(0,v.shield-clock()),reports:told(v),targets:targets(v),standing:stand(v)};},
  begin(q,ip){limit('begin:'+ip,20,HOUR);const me=owner(q),t=clock();if(working.has(me.id))throw new No(409,'busy');lapsed();
   // striking back names the report; the village is whoever it says raided you
   let back=null;if(q.back!==undefined){back=me.reports.find(r=>r.id===q.back&&r.way==='in'&&r.by);if(!back)throw new No(404,'gone');if(q.target!==undefined&&q.target!==back.by)throw new No(400,'bad');}
   // looking somewhere else lets go of the last place you only looked at; a raid you committed to stays until it ends or runs out
   const v=villages.get(back?back.by:q.target);for(const [k,r] of raids)if(r.by===me.id&&r.plan&&!r.plan.seed)raids.delete(k);if(back&&!owed(back))throw new No(409,'again');if(!v||v===me||v.closed)throw new No(404,'gone');
   if(v.rung){if(!unlocked(me,v.rung))throw new No(409,'locked');if(wait(me,v.rung))throw new No(409,'again');}
   else{if(!back&&v.shield>t)throw new No(409,'shield');if(busy(v))throw new No(409,'busy');if(!back&&me.raided[v.id]>t-24*HOUR)throw new No(409,'again');if(Siege.worth(v.village)<8)throw new No(409,'poor');}
   const war={attack:Renown.split(me.war).attack,defence:Renown.split(v.war).defence},raid=crypto.randomBytes(18).toString('hex'),plan={village:v.village,army:Siege.army(me.village,war.attack),seed:0,war};raids.set(raid,{by:me.id,target:v.id,until:t+lookMinutes*60e3,kind:v.grown?'':'player',plan,back:back?.id});return {raid,name:v.name,...plan};},
  go(q,ip){limit('go:'+ip,20,HOUR);const me=owner(q);if(working.has(me.id))throw new No(409,'busy');lapsed();const r=typeof q.raid==='string'&&raids.get(q.raid);if(!r?.plan||r.by!==me.id)throw new No(404,'gone');if(r.plan.seed)return {seed:r.plan.seed,until:r.until};
   const v=villages.get(r.target),t=clock(),back=r.back&&me.reports.find(q=>q.id===r.back);if(!v||v.closed)throw new No(404,'gone');
   // committing to one raid gives up any other you had committed to
   for(const [k,o] of raids)if(o!==r&&o.by===me.id)settle(k);
   // what may have changed while you were looking
   if(v.rung?wait(me,v.rung):r.back?!(back&&owed(back)):me.raided[v.id]>t-24*HOUR){raids.delete(q.raid);throw new No(409,'again');}
   if(back){back.struck=true;write(me);}Object.assign(r,{at:t,until:t+raidMinutes*60e3,theirs:v.renown});r.plan.seed=crypto.randomInt(1,1e9);return {seed:r.plan.seed,until:r.until};},
  async end(q,ip){limit('end:'+ip,30,HOUR);const me=owner(q);lapsed(me.id);const r=typeof q.raid==='string'&&raids.get(q.raid);if(!r?.plan||r.by!==me.id)throw new No(404,'gone');if(!r.plan.seed)throw new No(409,'go');if(!Siege.SIDES.includes(q.side)||!Siege.checkLog(q.log))throw new No(400,'bad');raids.delete(q.raid);const v=villages.get(r.target);if(!v||v.closed)throw new No(404,'gone');
   // while it is being worked out nobody else may have that village, and you may not start another
   const hold=crypto.randomUUID();if(!v.rung)raids.set(hold,{by:me.id,target:v.id,until:clock()+400e3});working.add(me.id);let out;try{out=await job({plan:{...r.plan,side:q.side},log:q.log});}finally{raids.delete(hold);working.delete(me.id);}
   if(villages.get(me.id)!==me||me.closed||villages.get(v.id)!==v||v.closed)throw new No(404,'gone');
   const s=out.result,t=clock(),tape=fresh(i=>tapes.has(i));tapes.write(tape,{z:zlib.gzipSync(JSON.stringify(out.recording)).toString('base64')});
   const kind=v.rung?'road':v.grown?'grown':'player',was={renown:me.renown,spoils:me.spoils,rank:Renown.rankOf(me.renown)},best=v.rung?me.road[v.rung]||0:0,answered=r.back&&me.reports.find(q=>q.id===r.back);
   const g=Renown.gain({kind,stars:s.stars,ruin:s.ruin,mine:me.renown,theirs:v.renown,back:!!r.back,rung:v.rung,best});
   const base={at:t,side:q.side,day:s.d,size:s.size,fell:s.fell,taken:s.taken,share:s.share,broke:s.broke,hurt:s.hurt,heroes:s.heroes,lost:s.lost,ruin:s.ruin,razed:s.razed,stars:s.stars,x:s.x,z:s.z,tape};
   // what was carried away is gone from a player's copy as well; the owner's own village pays when they come back. A village
   // that belongs to nobody is left as it was
   if(!v.grown)['food','wood','stone'].forEach((k,i)=>{v.village.stores[i]=Math.max(0,v.village.stores[i]-s.taken[k]);});
   me.renown=Math.max(0,me.renown+g.renown);me.peak=Math.max(me.peak,me.renown);me.spoils+=g.spoils;
   const T=me.tally,add=(k,n)=>{T[k]=(T[k]||0)+n;};add('raids',1);add('stars',s.stars);add('razed',s.razed);add('loot',s.taken.food+s.taken.wood+s.taken.stone);if(s.stars===3){add('three',1);if(!s.fell)add('clean',1);}
   if(v.rung){me.road[v.rung]=Math.max(best,s.stars);me.roadAt[v.rung]=t;}
   else{me.raided[v.id]=t;me.shield=0;if(v.grown)v.shield=t+2*HOUR;else{
     const sent=out.sent??q.log.filter(w=>String(w[1]).startsWith('drop-')).length,d=Renown.defend(g.renown,s.stars,sent,s.size);v.renown=Math.max(0,v.renown+d.renown);v.spoils+=d.spoils;if(d.held)v.tally.held=(v.tally.held||0)+1;Renown.earn(v);
     v.shield=Math.max(v.shield,t+(s.lost?12:5)*HOUR);report(v,{id:crypto.randomUUID(),way:'in',who:me.name,by:me.id,seen:false,...(r.back?{struck:true}:{}),...base});}}
   for(const k in me.raided)if(me.raided[k]<t-24*HOUR)delete me.raided[k];if(answered)answered.struck=true;
   const deeds=Renown.earn(me),rank=Renown.rankOf(me.renown);me.at=t;
   report(me,{id:crypto.randomUUID(),way:'out',who:v.name,grown:!!v.grown,...(v.rung?{rung:v.rung}:{}),seen:true,...base});if(!v.rung)write(v);write(me);
   return {sum:{...s,who:v.name,grown:!!v.grown},report:me.reports[0].id,standing:stand(me),gain:{renown:me.renown-was.renown,spoils:me.spoils-was.spoils,stars:s.stars,newStars:g.newStars,rung:v.rung||0,rankUp:rank>was.rank?rank:null,deeds,back:g.back}};},
  road(q,ip){limit('road:'+ip,80,600e3);const me=owner(q);sow();return {rungs:road.map(w=>{const v=villages.get(rungs.get(w.rung)),k=w.rung,open=unlocked(me,k),o={rung:k,name:w.name,ready:!!v,open,best:me.road[k]||0,wait:wait(me,k)};if(!v)return o;const {id,...f}=face(v);return {...f,...o,...(open?{id}:{})};})};},
  spend(q,ip){limit('spend:'+ip,60,600e3);const v=owner(q),why=Renown.canBuy(stand(v),q.line);if(why)throw new No(why==='line'?400:409,why);const n=Renown.clean(v.war)[q.line]+1;v.spoils-=Renown.cost(q.line,n);v.war[q.line]=n;v.at=clock();write(v);return {standing:stand(v)};},
  songs(q,ip){limit('songs:'+ip,40,600e3);const me=owner(q),stars=v=>Object.values(v.road).reduce((s,n)=>s+n,0),all=[...villages.values()].filter(v=>!v.grown).sort((a,b)=>b.renown-a.renown||stars(b)-stars(a)||(a.name<b.name?-1:a.name>b.name?1:a.id<b.id?-1:1)),line=v=>{const rank=Renown.rankOf(v.renown);return {name:v.name,rank,rankName:Renown.RANKS[rank].name,renown:v.renown,stars:stars(v),...(v===me?{me:true}:{})};};return {top:all.slice(0,20).map(line),place:all.indexOf(me)+1,of:all.length};},
  replay(q,ip){limit('replay:'+ip,40,600e3);const r=owner(q).reports.find(r=>r.id===q.report);if(!r?.tape||!tapes.has(r.tape))throw new No(404,'gone');const {tape,...rest}=r;return {report:shown(rest),recording:JSON.parse(zlib.gunzipSync(Buffer.from(tapes.read(tape).z,'base64')))};},
  seen(q,ip){limit('look:'+ip,80,600e3);const v=owner(q),ids=new Set(Array.isArray(q.reports)?q.reports.slice(0,20):[]);for(const r of v.reports)if(ids.has(r.id))r.seen=true;write(v);return {};},
  // the village, its reports and their recordings go; who you were is kept, so that shutting your gates throws nothing away
  // (not while a raid of yours is being worked out, and shutting the gates gives up any you left open)
  close(q){const v=owner(q);if(working.has(v.id))throw new No(409,'busy');lapsed();for(const [k,r] of raids)if(r.by===v.id)settle(k);else if(r.target===v.id)raids.delete(k);const old=v.reports;v.reports=[];delete v.village;delete v.wrote;v.closed=v.at=clock();write(v);for(const r of old)forget(r.tape);return {};}};

 async function command(q,ip=''){if(!q||typeof q!=='object'||typeof q.op!=='string'||!Object.hasOwn(OPS,q.op))throw new No(400,'bad');ready();return OPS[q.op](q,ip);}
 async function handle(req,res,address,{readBody,send,ip}){if(address.pathname!=='/api/valley/raids')return false;const json=(s,v)=>send(res,s,JSON.stringify(v),{'Content-Type':'application/json'});if(req.method!=='POST'){json(405,{ok:false,why:'method'});return true;}
  let q;try{q=JSON.parse(await readBody(req,65536));}catch(e){json(e.status||400,{ok:false,why:'bad'});return true;}
  try{json(200,{ok:true,...await command(q,ip)});}catch(e){if(!(e instanceof No)){console.warn('Valley raids:',e.message);json(500,{ok:false,why:'broken'});}else json(e.status,{ok:false,why:e.why});}return true;}
 return {command,handle,villages,raids,get grown(){return growing;},get why(){return why;},close(){try{store?.close();}catch{}try{tapes?.close();}catch{}store=tapes=null;}};
}
