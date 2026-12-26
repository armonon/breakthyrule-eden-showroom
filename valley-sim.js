'use strict';
// Thy Valley: the simulation (valley.html). Followers (npc-brain.js), their work and buildings, faith earned through love
// or fear, the powers, the rival god and the arc from the first fire to the temple. Pure logic on valley-land.js: no
// THREE, no DOM, no clock, no Math.random; the same seed and the same casts give the same valley (tools/valley/sim-test.mjs).
//
//   const sim = ValleySim.create({seed, saved});  sim.tick(dt);  sim.cast('lightning', x, z);  sim.pour('rain', x, z, dt);
//   sim.grab(id) / sim.carry(x, y, z) / sim.drop(vx, vz);  sim.events (drained by the view each frame);  sim.save()
//
// Who lives here is valley-folk.js (trades, character, memories, families); what they build and where is their own council's
// business (valley-works.js). sim.minds = true lets outside minds answer a few slow questions: an 'ask' event goes out,
// sim.reply(id, answer) or sim.refuse(id) comes back, and after its deadline the built-in answer is used. Every answer is
// checked here; with minds off nothing is asked and the valley plays the same.
//
// Love and fear: both feed faith when someone prays. Love is slow, lasts, brings travellers and festivals, and loved people
// work faster. Fear pays at once and prays longer, but it stops work, keeps travellers away, fades within a day and leaves
// a grudge that eats love. Whoever has little of either drifts at dusk to the Quiet One, the god of the ignored.
(function(root){
 const L=root.ValleyLand,Brain=root.NpcBrain,Folk=root.ValleyFolk,Works=root.ValleyWorks,KINDS=Works.KINDS,TRADES=Folk.TRADES;
 const DAY=240,HPS=24/DAY,VERSION=1;
 const clamp=(n,l=0,h=100)=>n<l?l:n>h?h:n,dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
 // cost: faith for one cast, or per second while held (pour). r: reach in metres. stage: when it is learned.
 const POWERS={
  hand:{cost:0,r:0,stage:0,name:'Hand'},
  rain:{cost:4,r:9,stage:0,pour:true,name:'Rain'},
  sun:{cost:4,r:9,stage:0,pour:true,name:'Sun'},
  growth:{cost:14,r:8,stage:0,name:'Growth'},
  bless:{cost:18,r:6,stage:1,name:'Bless'},
  lightning:{cost:16,r:2.4,stage:1,name:'Lightning'},
  miracle:{cost:36,r:12,stage:2,name:'Miracle'},
  quake:{cost:34,r:18,stage:2,name:'Earthquake'},
  plague:{cost:26,r:7,stage:3,name:'Plague'}
 };
 const STAGES=['First Fire','Hamlet','Village','Temple Works','The Temple'];
 const COST=Object.fromEntries(Object.entries(KINDS).map(([k,q])=>[k,q.cost[0]]));
 const NAMES='Ona Teo Mira Sol Adan Neri Yara Ilo Cass Bram Suri Odo Lia Pell Ruta Enzo Hana Tam Vesna Koa Ines Juno Rafi Dara Milo Zia Oren Nell Iko Bea Sami Alma Rune Tova Kit Noor Dov Wren Lio Esme Arlo Maya Finn Orla Beno Ada Remy Lux Ansa Bodil Cato Dunya Eska Faro Gita Hilde Ivo Jora Kesi Lorcan Mabel Nuri Osk Petra Quill Runa Sela Tavi Ulla Vito Wim Xenia Ylva Zeno Amaro Birta Corin Delia Emre Fenna Gus Hedda Isko Janna Karel Lumi Matteo Nadia Olan Pia Rolf Signe'.split(' ');
 const PEOPLE=['harbor','garden','midnight','sunset','boulevard','marina','coast','riviera'];
 const SCHEDULE=[[0,'sleep'],[6,'eat'],[7,'work'],[12,'eat'],[13,'work'],[17,'pray'],[19,'social'],[22,'sleep']];
 const PRAYERS={rain:'Rain for the field',food:'We are hungry',heal:'Heal the sick',sign:'Show us you are there',light:'Drive off the grey mist'};

 function create({seed=7,saved=null}={}){
  let s=(seed>>>0)||7;const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;},pick=a=>a[Math.floor(rnd()*a.length)],between=(a,b)=>a+(b-a)*rnd();
  const open=Uint8Array.from(L.grid().open),CELLS=L.N*L.N,near_=new Uint8Array(CELLS),holds=new Map(),blocked=new Uint8Array(CELLS),wear=new Uint8Array(CELLS),paved=new Uint8Array(CELLS);
  const events=[],emit=(type,data={})=>{const e={type,...data};events.push(e);raid?.rec.event(e);};
  const S={version:VERSION,seed,t:0,faith:34,cap:100,stage:0,food:34,wood:12,stone:0,nextId:1,followers:[],buildings:[],farms:[],trees:[],graves:[],mists:[],fires:[],pours:[],clouds:[],prayers:[],
   rival:{power:12,asleep:0,known:false},weather:{kind:'clear',wet:0},last:{day:0,arrive:0,festival:0},totals:{casts:0,love:0,fear:0,saved:0,lost:0,dead:0,arrived:0},temple:null,learned:{},over:null,won:false,festival:0,testament:[],cradle:[],chronicle:[],facts:[],war:null,raid:null};let folk=null,works=null,raid=null,learning=null,society=null;
  const brains=new Map(),mind=Brain.group({near:34,far:75,budget:8});
  let focus={x:0,z:8},held=null,step=0;
  const now=()=>S.t,hour=()=>(S.t/DAY*24+6.5)%24,day=()=>Math.floor((S.t/DAY*24+6.5)/24)+1;
  const ctx={get hour(){return hour();},hoursPerSecond:HPS};
  const mine=()=>S.followers.filter(f=>f.god==='you'),quiet=()=>S.followers.filter(f=>f.god==='quiet');
  const love=f=>f.brain().feelings.love,fear=f=>f.brain().feelings.fear;
  const note=(text,tone='')=>{S.testament.push({d:day(),h:Math.floor(hour()),text,tone});if(S.testament.length>60)S.testament.shift();emit('note',{text,tone});};
  const byId=id=>S.followers.find(f=>f.id===id),building=id=>S.buildings.find(b=>b.id===id),one=kind=>S.buildings.find(b=>b.kind===kind&&b.done);
  const height=(x,z)=>L.height(x,z);
  const foot=b=>KINDS[b.kind]?.foot?KINDS[b.kind].foot+(b.kind==='hut'&&b.tier>2?.5:0):0;
  // Ground you can walk to from the hearth. A finished bridge opens the far bank.
  function survey(){const B=root.ValleyWalls.BRIDGE,base=L.grid().open;open.set(base);if(S.buildings.some(b=>b.kind==='bridge'&&b.done))for(let x=B.x0-2;x<=B.x1+2;x+=.5)for(const z of [-.9,.9]){const c=L.index(x,B.z+z);if(c>=0)open[c]=1;}
   near_.fill(0);const q=[L.index(L.HEARTH.x,L.HEARTH.z)];near_[q[0]]=1;while(q.length){const c=q.pop();for(const d of [1,-1,L.N,-L.N]){const n=c+d;if(n>=0&&n<CELLS&&open[n]&&!near_[n]){near_[n]=1;q.push(n);}}}}
  // holds: which piece of wall or gate stands on a cell, for whoever has to break it
  function reblock(){blocked.fill(0);holds.clear();for(const b of S.buildings){if(b.ends){if(b.done)for(const c of works.walls.cells(b)){if(b.kind==='wall'||!holds.has(c))holds.set(c,b);if(b.kind==='wall')blocked[c]=1;}continue;}const r=foot(b);if(!r)continue;for(let z=b.z-r;z<=b.z+r;z+=1)for(let x=b.x-r;x<=b.x+r;x+=1){if(dist(x,z,b.x,b.z)>r)continue;const c=L.index(x,z);if(c>=0)blocked[c]=1;}}
   // a gate keeps its own ground free, whatever stands beside it
   for(const b of S.buildings)if(b.kind==='gate'&&b.done)for(const [k,u] of [[0,0],[0,.9],[0,-.9]]){const c=L.index(b.x+Math.cos(b.yaw)*u,b.z-Math.sin(b.yaw)*u);if(c>=0){blocked[c]=0;holds.set(c,b);}void k;}}
  const cost=c=>blocked[c]?Infinity:paved[c]?.55:wear[c]>90?.7:wear[c]>35?.85:1;
  // Feelings as one measure: how strongly someone holds to you.
  const devotion=f=>love(f)+fear(f)*.78-(f.doubt||0)*.12+(f.spouse?4:0)+Math.min(6,(f.kids?.length||0)*3);

  // ------------------------------------------------------------------ moving
  function walk(f,x,z,run=false){const p=L.route(f.x,f.z,x,z,cost,open);if(!p)return false;f.path=p;f.run=run;return true;}
  // To a building: its door or the side asked for, and if a wall or a neighbour has cut that off, the next side round.
  function walkTo(f,b,yaw,r,run=false){for(const k of [0,1,-1,2,-2,3,-3,4])if(walk(f,b.x+Math.sin(yaw+k*.785)*r,b.z+Math.cos(yaw+k*.785)*r,run))return true;return false;}
  const spot=(x,z,r0,r1)=>{for(let k=0;k<12;k++){const a=rnd()*6.283,r=between(r0,r1),px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,c=L.index(px,pz);if(c>=0&&open[c]&&!blocked[c])return [px,pz];}return [x,z];};
  const arrived=f=>!f.path||!f.path.length;
  function move(f,dt){
   if(!f.path?.length||f.held||f.fall)return;
   const sick=f.sick>0?.55:1,v=(f.run?4.6:2.05)*sick*(f.pace||1);let left=v*dt;
   while(left>0&&f.path.length){const [x,z]=f.path[0],d=dist(x,z,f.x,f.z);
    if(d>.05)f.yaw=turn(f.yaw,Math.atan2(x-f.x,z-f.z),dt*7);
    if(d<=left+.12){f.x=x;f.z=z;left-=d;f.path.shift();}else{f.x+=(x-f.x)/d*left;f.z+=(z-f.z)/d*left;left=0;}}
   const c=L.index(f.x,f.z);if(c>=0&&c!==f.cell){f.cell=c;if(wear[c]<250)wear[c]+=2;}
   if(!f.path.length)f.run=false;
  }
  const turn=(a,b,m)=>{let d=(b-a)%6.2832;if(d>3.1416)d-=6.2832;if(d<-3.1416)d+=6.2832;return a+Math.max(-m,Math.min(m,d));};
  const face=(f,x,z)=>{f.yaw=Math.atan2(x-f.x,z-f.z);};

  // ------------------------------------------------------------------ what followers do (npc-brain.js actions)
  const you=b=>b.f.god==='you',other=b=>b.f.god==='quiet';
  const holy=()=>one('temple')||one('shrine')||{...L.HEARTH,kind:'hearth'};
  const hearthSpot=(r0=2.4,r1=6.5)=>spot(L.HEARTH.x,L.HEARTH.z,r0,r1);
  // A building under way, or one being raised a tier: its own record of work and what has been carried to it.
  const rec=q=>q.up||q,costOf=q=>KINDS[q.kind].cost[(q.up?.tier||q.tier||1)-1];
  const ready=q=>{const c=costOf(q),w=rec(q),have=Math.min(c.wood?(w.woodIn||0)/c.wood:1,c.stone?(w.stoneIn||0)/c.stone:1);return have>=1||w.work/c.work<have;};
  const coming=(id,res)=>S.followers.reduce((n,f)=>n+(f.load?.to===id&&f.load.k===res?f.load.n:f.task?.kind==='haul'&&f.task.id===id&&f.task.res===res?f.task.n:0),0);
  const short=(q,res)=>(costOf(q)[res]||0)-(rec(q)[res+'In']||0);
  function needs(){let wood=0,stone=0;for(const q of works.unfinished()){wood+=Math.max(0,short(q,'wood')-coming(q.id,'wood'));stone+=Math.max(0,short(q,'stone')-coming(q.id,'stone'));}return {wood:wood-S.wood,stone:stone-S.stone};}
  // Where things are kept: the nearest finished store, or the open pile by the fire.
  const PILE={x:L.HEARTH.x+6.2,z:L.HEARTH.z+4.4};
  function stock(x,z){let best=PILE,bd=dist(x,z,PILE.x,PILE.z);for(const b of S.buildings)if(b.kind==='store'&&b.done){const d=dist(x,z,b.x,b.z);if(d<bd+4){bd=d;best={x:b.x+Math.sin(b.yaw)*3.6,z:b.z+Math.cos(b.yaw)*3.6};}}return best;}
  const cap=k=>{let n=k==='food'?70:46;for(const b of S.buildings)if(b.kind==='store'&&b.done)n+=[60,130,240][(b.tier||1)-1];return Math.round(n*(society?.boost('store')||1));};
  const gain=(k,n)=>{S[k]=Math.max(S[k],Math.min(cap(k),S[k]+n));};
  const stow=f=>{if(f.load){gain(f.load.k,f.load.n);f.load=null;}};
  const LOAD={wood:5,stone:6};
  function job(b){
   const f=b.f,jobs=[],near=(x,z)=>-dist(f.x,f.z,x,z)*.012,wanted=f.duty&&f.duty.until>now()?f.duty:null,TS=TRADES[f.trade]?.skill,sk=k=>folk.skill(f,k)*.004+(TS===k?.5:0),m=mine(),at=(kind,id)=>m.filter(o=>o!==f&&o.task?.kind===kind&&(id===undefined||o.task.id===id)).length;
   if(f.load){const q=f.load.to&&building2(f.load.to);if(q&&(!q.done||q.up)&&short(q,f.load.k)>0)return {kind:'deliver',id:q.id,x:q.x,z:q.z,v:9};f.load.to=0;const p=stock(f.x,f.z);return {kind:'deliver',id:0,x:p.x,z:p.z,v:9};}
   const fire=S.fires.find(q=>q.kind!=='tree');if(fire)jobs.push({kind:'douse',x:fire.x,z:fire.z,id:fire.id,v:3});
   works.unfinished().forEach((q,i)=>{
    for(const res of ['wood','stone']){const n=Math.min(LOAD[res],short(q,res)-coming(q.id,res));if(n>0&&S[res]>=1){const p=stock(f.x,f.z);jobs.push({kind:'haul',id:q.id,res,n:Math.min(n,Math.floor(S[res])),x:p.x,z:p.z,v:1.72-i*.08-at('haul',q.id)*.14+sk('build')*.5+near(p.x,p.z)});}}
    if(ready(q))jobs.push({kind:'build',id:q.id,x:q.x,z:q.z,v:1.5-i*.06-at('build',q.id)*(q.kind==='temple'?.07:.22)+sk('build')+near(q.x,q.z)});});
   // for a day after raiders, mending comes before nearly everything
   const urge=S.mendUntil>now();for(const q of S.buildings)if(q.done&&!q.up&&q.hp<(urge?99:90))jobs.push({kind:'mend',id:q.id,x:q.x,z:q.z,v:1.35+(urge?1.2:0)-at('mend',q.id)*.5+sk('build')+near(q.x,q.z)});
   const hungry=S.food<m.length*3;
   for(const q of S.farms){if(!q.done)continue;const crew=m.filter(o=>o!==f&&o.task?.id===q.id&&(o.task.kind==='tend'||o.task.kind==='harvest')).length;
    if(q.grow>=1)jobs.push({kind:'harvest',id:q.id,x:q.x,z:q.z,v:1.9-crew*.6+sk('farm')+near(q.x,q.z)});
    else jobs.push({kind:'tend',id:q.id,x:q.x,z:q.z,v:(hungry?1.15:.7)+(q.wet<.28?.55:0)-crew*.6-q.care*.25+sk('farm')+near(q.x,q.z)});}
   const lack=needs(),thrift=works.law('trees')?.7:0;
   const tree=lack.wood>0||S.wood<cap('wood')*.6?nearestTree(f.x,f.z):null;if(tree)jobs.push({kind:'chop',tree:S.trees.indexOf(tree),x:tree.x,z:tree.z,v:(lack.wood>0?1.4:.55-thrift)-at('chop')*.28+sk('wood')});
   if(lack.stone>0||S.stone<cap('stone')*.5&&S.stage>0)jobs.push({kind:'quarry',x:L.QUARRY.x,z:L.QUARRY.z,v:(lack.stone>0?1.55:.45)-at('quarry')*.16+sk('stone')});
   if(S.food<m.length*4)jobs.push({kind:'forage',x:0,z:0,v:(S.food<m.length*1.5?1.4:.6)-at('forage')*.35+sk('farm')*.3});
   for(const q of S.buildings)if(q.kind==='orchard'&&q.done&&(q.ripe||0)>=1)jobs.push({kind:'pick',id:q.id,x:q.x,z:q.z,v:1.3-at('pick',q.id)+sk('farm')});
   if(f.trade==='guard'&&folk.adult(f)){const t=S.buildings.filter(q=>q.kind==='tower'&&q.done),q=t.length?t[Math.floor(rnd()*t.length)]:null,a=rnd()*6.283;const x=q?q.x:Math.cos(a)*24,z=q?q.z:8+Math.sin(a)*24;jobs.push({kind:'patrol',id:q?.id||0,x,z,v:1.35-at('patrol')*.3});}
   if(f.trade==='healer'){const ill=m.find(o=>o!==f&&(o.sick>0||o.health<55)&&!o.held);if(ill)jobs.push({kind:'heal',who:ill.id,x:ill.x,z:ill.z,v:2.6-at('heal')});}
   const shed=one('workshop');if(shed&&(f.trade==='smith'||folk.has(f,'curious')))jobs.push({kind:'forge',id:shed.id,x:shed.x,z:shed.z,v:(f.trade==='smith'?1.55:.5)-at('forge')*.8+sk('craft')*.4-(S.tools>now()+DAY*.5?1:0)});
   if(wanted)for(const j of jobs)if(j.kind===wanted.kind||j.id===wanted.id&&wanted.id)j.v+=2;
   jobs.sort((a,c)=>c.v-a.v);return jobs[0]||null;
  }
  const SKILL_OF={tend:'farm',harvest:'farm',forage:'farm',pick:'farm',chop:'wood',quarry:'stone',build:'build',mend:'build',haul:'build',forge:'craft',patrol:'fight',heal:'heal'};
  // Set off for a job: where exactly to stand for it.
  function setOff(b,j){const f=b.f;f.task=j;b.data.t=0;let p;const q=j.id?building2(j.id):null;
   if(j.kind==='forage')p=spot(between(-26,6),between(34,52),0,6);else if(j.kind==='tend'||j.kind==='harvest'||q?.kind==='farm')p=[j.x+between(-2.6,2.6),j.z+between(-2,2)];else if(j.kind==='pick')p=spot(j.x,j.z,1,3.4);
   else if(j.kind==='chop'){const a=rnd()*6.28;p=[j.x+Math.cos(a)*1.3,j.z+Math.sin(a)*1.3];}else if(j.kind==='quarry')p=spot(j.x,j.z,.5,3.5);else if(j.kind==='heal')p=spot(j.x,j.z,.9,1.4);
   else if(j.kind==='haul'||j.kind==='deliver'&&!q)p=spot(j.x,j.z,.3,1.7);
   else{const at=q&&works.walls.stand(q,rnd);if(at)return walk(f,...at,false);const r=(q?foot(q)||1.2:2)+(j.kind==='patrol'?2.2:1.1),a=j.kind==='deliver'||j.kind==='build'?Math.atan2(f.z-j.z,f.x-j.x)+between(-1,1):rnd()*6.28;p=[j.x+Math.cos(a)*r,j.z+Math.sin(a)*r];const c=L.index(...p);if(c<0||!open[c]||blocked[c])p=spot(j.x,j.z,r,r+2.5);}
   return walk(f,...p,j.kind==='douse');}
  const nearestTree=(x,z)=>{let best=null,bd=1e9;for(const t of S.trees){if(t.grow<.7||t.burn)continue;const d=dist(x,z,t.x,t.z)+dist(0,8,t.x,t.z)*.5;if(d<bd&&!S.followers.some(f=>f.task?.kind==='chop'&&S.trees[f.task.tree]===t)){bd=d;best=t;}}return best;};
  const workRate=(f,k)=>(love(f)>60?1.25:1)*(fear(f)>55?.75:1)*(f.sick>0?.3:1)*(S.temple==='mercy'?1.1:1)*(.72+folk.skill(f,k||'build')*.008)*folk.weigh(f,'work')*(1+.1*works.tierOf('workshop'))*(S.tools>now()?1.12:1)*(works.law('labour')?1.22:1)*(folk.adult(f)?1:.5)*(1+(learning?learning.art(k||'build'):0));
  const ACTIONS=[
   {id:'sleep',block:'sleep',need:'energy',keep:1.6,can:b=>you(b)&&b.needs.energy>12,
    start(b){const f=b.f,h=building(f.home);stow(f);const ok=h?.done?walkTo(f,h,h.yaw,3.4):walk(f,...hearthSpot(3,6));b.data.home=h?.done?h.id:0;return ok;},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;if(b.data.home){const h=building(b.data.home);if(!h)return 'fail';f.inside=h.id;}else f.pose='sit';
     b.satisfy('energy',dt*(b.data.home?1.75:1.1));if(b.needs.energy<=0&&(c.hour>5.6&&c.hour<20))return 'done';},
    stop(b){b.f.inside=0;b.f.pose='';}},
   {id:'eat',block:'eat',need:'hunger',can:b=>you(b)&&b.needs.hunger>22&&S.food>=1,
    start(b){const p=hearthSpot(2.2,5);return walk(b.f,...p);},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;f.pose='sit';face(f,L.HEARTH.x,L.HEARTH.z);b.data.t=(b.data.t||0)+dt;if(b.data.t<6)return;if(S.food<1)return 'fail';S.food--;b.satisfy('hunger',70);return 'done';},stop(b){b.f.pose='';}},
   {id:'work',block:'work',base:.12,can:b=>you(b)&&b.f.sick<=0&&folk.age(b.f)>=12,score:()=>works.law('labour')?.5:0,
    start(b){const j=job(b);return j?setOff(b,j):false;},
    step(b,c,dt){const f=b.f,j=f.task;if(!j)return 'fail';
     if(j.kind==='heal'){const o=byId(j.who);if(!o)return 'done';if(arrived(f)&&dist(f.x,f.z,o.x,o.z)>2.4&&!o.inside){walk(f,...spot(o.x,o.z,.9,1.4));return;}}
     if(!arrived(f))return;const k=SKILL_OF[j.kind],w=dt*workRate(f,k);b.data.t+=w;f.pose='work';if(k)folk.learn(f,k,dt*.26);
     // side by side: the better hand teaches, and people grow used to each other
     if(rnd()<dt*.03){const o=mine().find(q=>q!==f&&q.task&&q.task.kind===j.kind&&dist(q.x,q.z,f.x,f.z)<6);if(o){if(!folk.teach(f,o))folk.bond(f,o,1.4);}}
     if(j.kind==='haul'){const q=building2(j.id),n=q?Math.min(j.n,Math.floor(S[j.res]),short(q,j.res)):0;if(n<1)return 'fail';if(b.data.t<1.2)return;S[j.res]-=n;f.load={k:j.res,n,to:q.id};f.pose='';return setOff(b,{kind:'deliver',id:q.id,x:q.x,z:q.z})?undefined:'fail';}
     if(j.kind==='deliver'){if(b.data.t<.8)return;const q=j.id&&building2(j.id),l=f.load;if(!l)return 'done';if(q&&(!q.done||q.up)){const n=Math.min(l.n,short(q,l.k)),r=rec(q);if(n>0){r[l.k+'In']=(r[l.k+'In']||0)+n;l.n-=n;emit('laid',{id:q.id,res:l.k});}}
      if(l.n>0){if(l.k!=='food'||j.id)gain(l.k,l.n);else{gain('food',l.n);emit('gain',{x:f.x,z:f.z,text:'+'+l.n+' food'});}}f.load=null;return 'done';}
     if(j.kind==='tend'){const q=building2(j.id);if(!q)return 'fail';q.care=Math.min(1,q.care+w*.03);if(q.wet<.5)q.wet+=w*.03;if(b.data.t>14)return 'done';return;}
     if(j.kind==='harvest'){const q=building2(j.id);if(!q||q.grow<1)return 'done';if(b.data.t>7){const n=Math.round((q.bless>now()?26:15)*q.health*((q.tier||1)>1?1.3:1)*(society?.boost('farm')||1));q.grow=0;q.care=0;q.health=Math.min(1,q.health+.3);emit('harvest',{x:q.x,z:q.z,n});f.load={k:'food',n,to:0};f.pose='';return 'done';}return;}
     if(j.kind==='pick'){const q=building2(j.id);if(!q||(q.ripe||0)<1)return 'done';if(b.data.t>6){q.ripe=0;f.load={k:'food',n:6,to:0};return 'done';}return;}
     if(j.kind==='forage'){if(b.data.t>13){f.load={k:'food',n:4,to:0};return 'done';}return;}
     if(j.kind==='patrol'){f.pose='look';if(b.data.t>9)return 'done';return;}
     if(j.kind==='heal'){const o=byId(j.who);face(f,o.x,o.z);o.health=Math.min(100,o.health+dt*2.4);if(o.sick>0)o.sick-=dt*(2+folk.skill(f,'heal')*.06);if(o.sick<=0&&o.health>80||b.data.t>26){folk.bond(f,o,12);folk.remember(o,`${f.name} nursed me back.`,6);folk.remember(f,`I pulled ${o.name} through.`,5);return 'done';}return;}
     if(j.kind==='forge'){if(b.data.t>16){S.tools=Math.max(S.tools||0,now())+DAY*.35;emit('gain',{x:f.x,z:f.z,text:'new tools'});return 'done';}return;}
     face(f,j.x,j.z);
     if(j.kind==='chop'){const t=S.trees[j.tree];if(!t||t.x!==j.x||t.grow<.7)return 'fail';if(b.data.t>9){t.grow=.12;emit('fell',{x:t.x,z:t.z,tree:j.tree});f.load={k:'wood',n:Math.round(5*(society?.boost('haul')||1)),to:wants('wood')};return 'done';}return;}
     if(j.kind==='quarry'){if(b.data.t>10){f.load={k:'stone',n:Math.round(6*(society?.boost('haul')||1)),to:wants('stone')};return 'done';}return;}
     if(j.kind==='douse'){const q=S.fires.find(o=>o.id===j.id);if(!q)return 'done';q.left-=w*1.6;return;}
     const q=building2(j.id);if(!q)return 'fail';
     if(j.kind==='mend'){q.hp=Math.min(100,q.hp+w*3);if(q.hp>=100){return 'done';}return;}
     if(j.kind==='build'){if(q.done&&!q.up)return 'done';if(!ready(q))return 'done';const r=rec(q);r.work+=w*(society?.boost('build')||1);r.hands??={};r.hands[f.id]=(r.hands[f.id]||0)+w;if(r.work>=costOf(q).work)finish(q);if(b.data.t>18)return 'done';return;}
     return 'fail';},
    stop(b,c,why){b.f.task=null;b.f.pose='';if(b.f.duty&&b.f.duty.until<now())b.f.duty=null;}},
   // a seat at the council fire; a lesson in the open; a quarrel; children at play; the road out
   {id:'council',reaction:true,start(b){const a=b.data.seat/b.data.of*6.283+.6;return walk(b.f,L.HEARTH.x+Math.sin(a)*3.1,L.HEARTH.z+Math.cos(a)*3.1);},step(b){const f=b.f;if(!arrived(f))return;face(f,L.HEARTH.x,L.HEARTH.z);const C=S.council;if(!C)return 'done';const who=C.step>=3?C.head:C.step>=1?C.options[Math.min(C.step,C.options.length)-1]?.by:0;f.pose=who===f.id?'talk':'sit';},stop(b){b.f.pose='';}},
   {id:'argue',reaction:true,start(b){b.f.path=null;return true;},step(b){const o=byId(b.data.with);if(o)face(b.f,o.x,o.z);b.f.pose='talk';},stop(b){b.f.pose='';}},
   {id:'preach',block:'social',keep:1.5,can:b=>you(b)&&b.f.trade==='priest'&&b.f.sick<=0&&(b.f.preached||-99)<now()-DAY*.35,score:()=>.3,start(b){const h=holy();b.data.heard={};return walk(b.f,...spot(h.x,h.z+1,h.kind==='temple'?13:h.kind==='shrine'?4.4:2.6,h.kind==='temple'?15:6));},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;f.pose=(b.data.t||0)%9<6?'talk':'cheer';b.data.t=(b.data.t||0)+dt;const s=.5+folk.skill(f,'speak')*.012;folk.learn(f,'speak',dt*.12);
     for(const o of mine())if(o!==f&&!o.inside&&dist(o.x,o.z,f.x,f.z)<10){o.doubt=clamp(o.doubt-dt*.5*s);o.brain().feel('love',dt*.22*s);b.data.heard[o.id]=1;}
     if(b.data.t>18){f.preached=now();const n=Object.keys(b.data.heard).length;if(n>2){folk.remember(f,`${n} people came to hear me speak of you.`,3);emit('preached',{id:f.id,n});}return 'done';}},stop(b){b.f.pose='';}},
   {id:'play',base:.35,can:b=>you(b)&&!folk.adult(b.f)&&b.f.sick<=0,start(b){const o=mine().find(q=>q!==b.f&&!folk.adult(q)&&!q.inside);return walk(b.f,...(o?spot(o.x,o.z,1,4):spot(L.HEARTH.x,L.HEARTH.z,4,13)),true);},step(b,c,dt){const f=b.f;if(!arrived(f))return;const o=mine().find(q=>q!==f&&!folk.adult(q)&&dist(q.x,q.z,f.x,f.z)<5);f.pose=o?'dance':'look';if(o&&rnd()<dt*.1)folk.bond(f,o,2);b.data.t=(b.data.t||0)+dt;if(b.data.t>7)return 'done';},stop(b){b.f.pose='';}},
   {id:'leave',keep:4,can:b=>you(b)&&b.f.leaving,score:()=>3.4,start(b){stow(b.f);return walk(b.f,L.PASS.x,L.PASS.z);},step(b){const f=b.f;if(love(f)>40){f.leaving=false;folk.remember(f,'I was at the pass when the god called me back.',7,'god');note(f.name+' turned back at the pass.','love');return 'done';}if(arrived(f)){S.totals.left=(S.totals.left||0)+1;fact('left',f.name);drop1(f);note(f.name+' has left the valley.','cold');return 'done';}},stop(){}},
   {id:'pray',block:'pray',base:.02,keep:1.4,can:b=>you(b)&&b.f.rested<now(),score:b=>b.feelings.fear*.006+(S.festival>0?.1:0),
    start(b){const h=holy();b.data.h=h.kind;let p;if(h.kind==='temple')p=[h.x+between(-7,7),h.z+between(12.5,17)];else p=spot(h.x,h.z+1,h.kind==='shrine'?4.2:2.8,h.kind==='shrine'?7.5:6);return walk(b.f,...p);},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;const h=holy();face(f,h.x,h.z);f.pose='kneel';b.data.t=(b.data.t||0)+dt;
     const lf=b.feelings.love/100,ff=b.feelings.fear/100,place=h.kind==='temple'?1.7:h.kind==='shrine'?1.3:1,shade=quiet().length>=mine().length&&quiet().length>2?.5:1;
     const gain=dt*place*shade*(lf*.13+ff*.2+.015);faith(gain,lf*.13>=ff*.2?'love':'fear');b.data.sum=(b.data.sum||0)+gain;
     if(b.data.t>(16+ff*16)){emit('prayed',{id:f.id,n:b.data.sum});return 'done';}},
    stop(b){b.f.pose='';b.f.rested=now()+DAY*.22;}},
   {id:'chat',block:'social',base:.06,can:you,
    start(b){const p=hearthSpot(2.4,7);return walk(b.f,...p);},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;if(S.festival>0){f.pose='dance';face(f,L.HEARTH.x,L.HEARTH.z);}else{const o=mine().filter(q=>q!==f&&arrived(q)&&dist(q.x,q.z,f.x,f.z)<3.5)[0];if(o)face(f,o.x,o.z);else face(f,L.HEARTH.x,L.HEARTH.z);f.pose=o?'talk':'idle';
      // talk spreads feelings a little, and sickness
      if(o&&rnd()<dt*.05){const d=(o.brain().feelings.love-b.feelings.love)*.12;b.feel('love',d);}
      if(o&&rnd()<dt*.16){if(rnd()<.35&&folk.teach(f,o)){}else if(folk.talk(f,o)==='friendly'){if(learning.list.length&&rnd()<.5)learning.pass(f,o);chatter(f,o);}}}
     b.data.t=(b.data.t||0)+dt;if(b.data.t>12)return 'done';},stop(b){b.f.pose='';}},
   {id:'stroll',base:.05,can:you,start(b){return walk(b.f,...spot(L.HEARTH.x,L.HEARTH.z,4,16));},step(b,c,dt){if(!arrived(b.f))return;b.f.pose='look';b.data.t=(b.data.t||0)+dt;if(b.data.t>5)return 'done';},stop(b){b.f.pose='';}},
   {id:'rest',need:'energy',can:b=>you(b)&&b.f.sick>0,score:()=>2.2,start(b){const h=building(b.f.home);return h?.done?walk(b.f,h.x+Math.sin(h.yaw)*4,h.z+Math.cos(h.yaw)*4):walk(b.f,...hearthSpot());},step(b){if(!arrived(b.f))return;b.f.pose='ill';if(b.f.sick<=0)return 'done';},stop(b){b.f.pose='';}},
   // the walk to the Quiet One: anyone who still holds you dear by the time they arrive turns back
   {id:'drift',keep:3,can:b=>you(b)&&b.f.drift,score:()=>3.5,start(b){const p=quietSpot();return walk(b.f,...p);},
    step(b){const f=b.f;if(devotion(f)>threshold()+9){f.drift=false;emit('return',{id:f.id,x:f.x,z:f.z});note(f.name+' turned back on the road.','love');return 'done';}if(arrived(f)){leave(f);return 'done';}},stop(){}},
   {id:'stand',base:.5,can:other,start(b){return walk(b.f,...quietSpot());},step(b,c,dt){const f=b.f;if(!arrived(f))return;face(f,L.QUIET.x,L.QUIET.z);f.pose=(b.data.k??=rnd())<.5?'kneel':'still';b.data.t=(b.data.t||0)+dt;if(b.data.t>40)return 'done';},stop(b){b.f.pose='';}},
   {id:'flee',reaction:true,start(b){const f=b.f,d=b.data,a=Math.atan2(f.x-d.x,f.z-d.z)+between(-.5,.5);for(const r of [20,13,7]){const x=f.x+Math.sin(a)*r,z=f.z+Math.cos(a)*r,c=L.index(x,z);if(c>=0&&open[c]&&!blocked[c]&&walk(f,x,z,true))return true;}return true;},step(b){if(arrived(b.f))b.f.pose='cower';},stop(b){b.f.pose='';b.f.path=null;b.f.run=false;}},
   {id:'cower',reaction:true,start(b){b.f.path=null;return true;},step(b){b.f.pose='cower';},stop(b){b.f.pose='';}},
   {id:'cheer',reaction:true,start(b){b.f.path=null;return true;},step(b){face(b.f,b.data.x??b.f.x,b.data.z??b.f.z+1);b.f.pose=b.data.dance?'dance':'cheer';},stop(b){b.f.pose='';}},
   {id:'gaze',reaction:true,start(b){b.f.path=null;return true;},step(b){face(b.f,b.data.x,b.data.z);b.f.pose='look';},stop(b){b.f.pose='';}},
   {id:'mourn',reaction:true,start(b){return walk(b.f,...spot(b.data.x,b.data.z,1.2,2.4));},step(b){if(arrived(b.f)){face(b.f,b.data.x,b.data.z);b.f.pose='kneel';}},stop(b){b.f.pose='';}},
   {id:'lie',reaction:true,start(b){b.f.path=null;return true;},step(b){b.f.pose='lie';},stop(b){b.f.pose='';}}
  ],BOOK=new Map(ACTIONS.map(a=>[a.id,a]));
  // The nearest site still short of something, for a load fresh from the axe or the quarry.
  const wants=res=>works.unfinished().find(q=>short(q,res)-coming(q.id,res)>0)?.id||0;
  const building2=id=>S.farms.find(q=>q.id===id)||building(id);
  const quietSpot=()=>spot(L.QUIET.x,L.QUIET.z,3.2,5.5+quiet().length*.25);
  const threshold=()=>S.rival.asleep>now()?-1:11+Math.min(30,S.rival.power*.32);

  function enlist(f){
   Object.defineProperty(f,'brain',{value:()=>brains.get(f.id),enumerable:false,configurable:true});
   const b=Brain.create({id:f.id,seed:seed*31+f.id*977,needs:{hunger:{rate:5.4,start:between(10,30)},energy:{rate:4.6,start:8}},schedule:SCHEDULE,actions:BOOK,offset:between(-.6,.6),
    feelings:{love:{decay:.3,rest:0,start:f.love0??46},fear:{decay:2.3,rest:0,start:f.fear0??6}},state:f.mind||null});
   // the more someone already loves you, the less one more kindness adds
   const feel=b.feel;b.feel=(k,d)=>feel(k,k==='love'&&d>0?d*Math.max(.12,1.15-b.feelings.love/100)*(1-(f.doubt||0)*.003)*(folk?folk.weigh(f,'love'):1):d);
   delete f.mind;delete f.love0;delete f.fear0;b.f=f;brains.set(f.id,b);mind.add(b,()=>dist(f.x,f.z,focus.x,focus.z));return b;
  }
  const freshName=()=>{const used=new Set([...S.followers.map(f=>f.name),...S.cradle.map(c=>c.name)]),k=Math.floor(rnd()*NAMES.length);for(let i=0;i<NAMES.length;i++){const n=NAMES[(i+k)%NAMES.length];if(!used.has(n))return n;}return 'Pilgrim '+S.nextId;};
  function person(x,z,{love0=46,fear0=6,name:given='',life={}}={}){
   const id=S.nextId++,used=new Set(S.followers.map(f=>f.name)),name=NAMES.find((n,i)=>!used.has(NAMES[(i+id*7)%NAMES.length]))?NAMES.map((n,i)=>NAMES[(i+id*7)%NAMES.length]).find(n=>!used.has(n)):'Pilgrim '+id;
   const f={id,name,body:(id-1)%PEOPLE.length,tint:Math.floor(rnd()*6),x,z,y:0,yaw:rnd()*6.28,pose:'',path:null,run:false,task:null,god:'you',health:100,sick:0,home:0,inside:0,drift:false,rested:0,held:false,fall:null,pace:between(.92,1.1),love0,fear0,seen:now(),grudge:0};
   if(given)f.name=given;S.followers.push(f);enlist(f);folk.settle(f,life);return f;
  }
  function faith(n,how){if(n<=0)return;S.faith=Math.min(S.cap,S.faith+n);S.totals[how==='fear'?'fear':'love']+=n;}

  // ------------------------------------------------------------------ the village plans and builds for itself
  function place(kind,x,z,extra={}){
   const b={id:S.nextId++,kind,tier:1,x,z,yaw:Math.atan2(L.HEARTH.x-x,L.HEARTH.z-z),work:0,done:false,hp:100,woodIn:0,stoneIn:0,...extra};
   // trees on the spot are felled first, and their wood is not wasted
   for(const t of [...S.trees])if((extra.ends?root.ValleyWalls.toSegment(t.x,t.z,extra.ends.slice(0,2),extra.ends.slice(2))<1.3:dist(t.x,t.z,x,z)<KINDS[kind].span+.8)&&kind!=='orchard'&&kind!=='bridge'){S.trees.splice(S.trees.indexOf(t),1);if(t.grow>.5){gain('wood',3);emit('fell',{x:t.x,z:t.z});}}
   if(kind==='farm'){Object.assign(b,{yaw:0,wet:.62,grow:0,care:0,health:1,bless:0,blight:0});S.farms.push(b);}else{if(kind==='shrine'||kind==='temple'||kind==='bridge')b.yaw=0;S.buildings.push(b);reblock();}
   emit('site',{id:b.id});return b;
  }
  function remove(b){const list=b.kind==='farm'?S.farms:S.buildings,i=list.indexOf(b);if(i<0)return;list.splice(i,1);for(const f of S.followers){if(f.home===b.id){f.home=0;f.inside=0;}if(f.task?.id===b.id){f.task=null;f.path=null;f.pose='';}}reblock();}
  function finish(q){const r=rec(q),up=q.up,K=KINDS[q.kind],hands=Object.entries(r.hands||{}).sort((a,b)=>b[1]-a[1]).map(([id])=>byId(+id)).filter(Boolean);
   if(up){q.tier=up.tier;q.up=null;q.raised=up.card;}q.done=true;q.hp=100;q.builders=hands.slice(0,3).map(f=>f.name);const name=K.name[(q.tier||1)-1],card=up?.card||q.card;
   if(q.kind==='bridge')survey();reblock();emit('built',{id:q.id,kind:q.kind,x:q.x,z:q.z,tier:q.tier||1});
   // a stretch of wall is one piece of news, when its last piece is up
   if(q.run&&S.buildings.some(b=>b.run===q.run&&(!b.done||b.up)))return;
   for(const f of hands.slice(0,5)){folk.remember(f,`I helped raise the ${name.toLowerCase()}${card?.by&&card.by!==f.name?' that '+card.by+' wanted':''}.`,3);for(const o of hands.slice(0,5))if(o.id>f.id)folk.bond(f,o,4);}
   const by=card&&byId(card.byId);if(by){folk.remember(by,`My ${name.toLowerCase()} stands.`,6);by.brain().feel('love',3);}
   fact('built',card?.by||hands[0]?.name||'',q.builders[0]||'',q.kind+':'+(q.tier||1));
   const crew=q.builders.length?` ${q.builders.slice(0,2).join(' and ')} did most of it.`:'';
   if(q.kind==='shrine'){S.cap=Math.max(S.cap,160);note('The shrine is raised. Prayers carry further now.','love');for(const f of mine())f.brain().feel('love',6);}
   else if(q.kind==='temple'){q.waiting=true;note('The temple waits for its god. Consecrate it with a Miracle, or with Lightning.','big');emit('consecrate',{x:q.x,z:q.z});}
   else note(`${up?'Now it is ':'It is up: '}${/^[AEIOU]/.test(name)?'an':'a'} ${name.toLowerCase()}.${crew}`,'');}
  const beds=()=>S.buildings.reduce((n,b)=>n+(b.kind==='hut'&&b.done?KINDS.hut.beds[(b.tier||1)-1]:0),0);
  // After the temple the most-walked paths are paved, a few cells a day's hour.
  function pave(){if(S.stage<4)return;let best=-1,bv=70;for(let c=0;c<CELLS;c++){if(paved[c]||!open[c]||blocked[c]||wear[c]<=bv)continue;const [x,z]=L.centre(c);if(Math.hypot(x,z-2)>46)continue;bv=wear[c];best=c;}if(best>=0){paved[best]=1;emit('road',{cell:best});}}

  // ------------------------------------------------------------------ growth of the village and its stages
  function stages(){
   const n=mine().length,q=S.buildings,st=one('temple')&&S.temple?4:q.some(b=>b.kind==='temple')?3:one('shrine')?2:n>=6&&q.filter(b=>b.kind==='hut'&&b.done).length>=2?1:0;
   if(st>S.stage){S.stage=st;emit('stage',{stage:st,name:STAGES[st],powers:Object.keys(POWERS).filter(k=>POWERS[k].stage===st)});}
  }
  const CAME=['I walked four days because a man swore the rain here listens.','Our well went dry. I came over the pass with one bag.','I heard there was a god here who looks back.','I left a place where nobody knew my name.','I came to see if it was true. I have not decided.','My brother would not come. I think of him at night.'];
  function welcome(){
   const h=hour();if(!(h>7&&h<18)||now()<S.last.arrive)return;const n=mine().length;if(n>=48)return;
   const warm=avg('love'),grim=avg('fear'),room=beds()+3-n;if(room<=0||S.food<n*.8){S.last.arrive=now()+12;return;}
   S.last.arrive=now()+between(32,50)*(n>18?1.8:1)*(grim>40?2.4:1)*(S.temple==='mercy'?.7:S.temple==='dread'?1.25:1)/(warm>58?1.5:1);
   // strangers come for the stories, and a god who does nothing has none
   const still=(now()-(S.last.wonder||0))/DAY-3;if(still>0){S.last.arrive+=still*DAY*.14;if(still>7)return;}
   if(n>0&&warm<22&&grim<30)return;
   if(works.law('welcome'))S.last.arrive=now()+(S.last.arrive-now())*.6;const k=warm>62&&room>2&&n>6?2:1;for(let i=0;i<k;i++){const f=person(L.PASS.x+between(-2,2),L.PASS.z+between(-2,2),{love0:between(38,50),fear0:grim*.3});f.newcomer=true;folk.remember(f,pick(CAME),3);S.totals.arrived++;emit('arrive',{id:f.id,x:f.x,z:f.z});fact('arrived',f.name,'',f.trade);note(`${f.name}, a ${TRADES[f.trade].name}, came over the pass to see if the stories are true.`);}
  }
  const avg=k=>{const m=mine();return m.length?m.reduce((a,f)=>a+f.brain().feelings[k],0)/m.length:0;};
  function homes(){const full=new Map(),room=b=>KINDS.hut.beds[(b.tier||1)-1]-(full.get(b.id)||0),into=(f,b)=>{f.home=b.id;full.set(b.id,(full.get(b.id)||0)+1);};
   for(const f of mine()){const h=building(f.home);if(!h?.done){f.home=0;continue;}full.set(h.id,(full.get(h.id)||0)+1);}
   for(const f of mine())if(!f.home){const free=S.buildings.filter(b=>b.kind==='hut'&&b.done&&room(b)>0);if(!free.length)return;const kinOf=[f.spouse,...f.parents,...f.kids].map(byId).filter(Boolean);
     into(f,free.find(b=>kinOf.some(o=>o.home===b.id))||free.sort((a,b)=>mate(f,b)-mate(f,a))[0]);}}
  const mate=(f,b)=>mine().reduce((n,o)=>n+(o.home===b.id?folk.tie(f,o)*.02+.1:0),0);

  // ------------------------------------------------------------------ prayers: what they ask, and whether you answered
  function beg(kind,x,z,extra={}){if(S.prayers.length>=3||S.prayers.some(p=>p.kind===kind&&(kind==='sign'||dist(p.x,p.z,x,z)<8)))return;
   const who=mine().filter(f=>!f.inside&&!f.drift).sort((a,b)=>dist(a.x,a.z,x,z)-dist(b.x,b.z,x,z))[0];if(!who)return;
   const p={id:S.nextId++,kind,x,z,who:who.id,until:now()+DAY*.5,...extra};S.prayers.push(p);emit('prayer',{...p,name:who.name,text:PRAYERS[kind]});}
  function answer(kind,x,z,r,power){for(const p of [...S.prayers]){const f=byId(p.who),near=dist(p.x,p.z,x,z)<r+5||f&&dist(f.x,f.z,x,z)<r+5;if(!near||p.kind!==kind&&p.kind!=='sign')continue;
    S.prayers.splice(S.prayers.indexOf(p),1);S.totals.saved++;const grim=power==='lightning'||power==='quake'||power==='plague';
    for(const q of mine())if(q.id===p.who||dist(q.x,q.z,x,z)<26)q.brain().feel(grim?'fear':'love',q.id===p.who?22:9);if(f)folk.remember(f,`I prayed, and was answered.`,8,'god');for(const q of mine())q.doubt=clamp(q.doubt-(q.id===p.who?25:6));
    faith(grim?8:10,grim?'fear':'love');emit('answered',{id:p.id,x,z,grim,kind:p.kind});note((f?.name||'They')+' prayed, and you answered.',grim?'fear':'love');}}
  // While nobody is watching (the page was shut) the village keeps itself: nobody can answer a prayer, so none is sent and
  // nobody is forgotten; they carry water to their own fields, and the rival god sleeps until the player is back.
  let keeping=false;
  function keep(v){if(keeping===!!v)return;keeping=!!v;for(const p of S.prayers.splice(0))emit('ignored',{id:p.id});S.raidAt=0;for(const f of mine()){f.seen=now();f.drift=false;}S.mists.length=0;S.rival.asleep=now()+DAY*(v?.1:.75);}
  function tending(){S.rival.asleep=now()+DAY*.1;S.mists.length=0;S.last.wonder=Math.max(S.last.wonder||0,now()-DAY*2.5);for(const q of S.farms)if(q.done&&q.wet<.5)q.wet=.6;for(const f of mine()){f.seen=now();f.doubt=Math.max(0,f.doubt-.05);}}
  function petitions(){if(keeping)return;
   for(const p of [...S.prayers])if(p.until<now()){S.prayers.splice(S.prayers.indexOf(p),1);const f=byId(p.who);if(f){f.brain().feel('love',-4);f.doubt=clamp(f.doubt+8);folk.remember(f,`I prayed: ${PRAYERS[p.kind].toLowerCase()}. Nothing came.`,-6,'god');}for(const q of mine())q.doubt=clamp(q.doubt+.7);for(const q of mine())q.brain().feel('love',-.12);note('A prayer went unanswered: '+PRAYERS[p.kind].toLowerCase()+'.','cold');emit('ignored',{id:p.id});}
   const dry=S.farms.find(q=>q.done&&q.wet<.24&&q.grow<1);if(dry)beg('rain',dry.x,dry.z,{farm:dry.id});
   const mist=S.mists[0];if(mist)beg('light',mist.x,mist.z);
   const ill=mine().find(f=>f.sick>0);if(ill&&S.stage>=2)beg('heal',ill.x,ill.z);
   if(S.food<mine().length*.6){const q=S.farms.find(o=>o.done);if(q)beg('food',q.x,q.z);}
   const cold=mine().find(f=>now()-f.seen>DAY*.9&&devotion(f)<threshold()+18);if(cold)beg('sign',cold.x,cold.z);
  }

  // ------------------------------------------------------------------ the Quiet One
  function leave(f){stow(f);fact('lost',f.name);f.god='quiet';f.drift=false;f.home=0;f.duty=null;S.totals.lost++;S.rival.known=true;emit('lost',{id:f.id,x:f.x,z:f.z});note(f.name+' has gone to the Quiet One.','cold');
   // the hollow only holds so many: the first to come move on into the dark
   const q=quiet();if(q.length>24)drop1(q[0]);}
  function win(f,l=34,fr=0){if(f.god!=='quiet')return;f.god='you';f.drift=false;const b=f.brain();b.feelings.love=Math.max(b.feelings.love,l);b.feel('fear',fr);f.seen=now();if(!b.held())b.think(ctx);fact('won',f.name);f.doubt=Math.min(f.doubt,30);folk.remember(f,'I stood with the Quiet One, and the god came for me.',8,'god');emit('won',{id:f.id,x:f.x,z:f.z});note(f.name+' comes back to you.','love');}
  // Raids: on some nights the Quiet One sends its flock, and those who left you come with them. Never two nights running.
  function menace(){const d=day(),h=hour(),R=S.rival;if(S.raid||R.asleep>now()||d<6||mine().length<9)return;
   if(h>18.2&&h<19.5&&S.last.omen!==d){S.last.omen=d;const gap=d-(S.last.raid||0);S.raidAt=gap>=3&&R.power>20&&rnd()<(gap>4?.9:.6)?d:0;if(S.raidAt&&(S.buildings.some(b=>b.kind==='tower'&&b.done))){const g=mine().find(f=>f.trade==='guard')||mine().find(folk.adult);note(`${g?.name||'Somebody'} sees torches being lit in the hollow.`,'cold');emit('omen',{x:L.QUIET.x,z:L.QUIET.z});}}
   if(S.raidAt===d&&h>21.4&&h<23.4)raidNow();}
  function raidNow(){const R=S.rival,n=mine().length,held=S.attacks.filter(a=>!a.lost).length,size=Math.round(clamp(.8+R.power/34+n/8+held*.5,2,12)),lost=quiet().filter(f=>!f.held&&f.sick<=0&&folk.age(f)>=16).slice(0,Math.ceil(size/2)),army=[];
   for(let i=0;i<size;i++){const f=lost[i],kind=i%4===1&&size>3?'breaker':i%4===3?'slinger':'taker';army.push(f?{who:f.id,name:f.name,body:f.body,tint:f.tint,kind,strong:1+folk.skill(f,'fight')*.004}:{kind,body:Math.floor(rnd()*8),tint:Math.floor(rnd()*6),strong:.85+held*.03});}
   // out of the hollow the first time; after that wherever the village looks easiest from outside
   const home=Math.atan2(L.QUIET.x-L.HEARTH.x,L.QUIET.z-L.HEARTH.z);let angle=home;if(S.attacks.length)for(let i=0,best=1e9;i<4;i++){const a=i?home+between(-1.9,1.9):home+.2,c=S.buildings.filter(b=>b.done&&(b.ends||b.kind==='tower')).reduce((v,b)=>{let q=Math.abs(((Math.atan2(b.x-L.HEARTH.x,b.z-L.HEARTH.z)-a)%6.2832+9.4248)%6.2832-3.1416);return v+(q<.6?(b.kind==='tower'?3:1)*(b.tier||1):0);},0)+rnd()*2;if(c<best){best=c;angle=a;}}
   S.raidAt=0;return raid.begin({by:'rival',army,angle,share:.35,recordStart:save()});}
  function raidOver(sum,recording){if(held?.raider)held=null;if(sum.by==='rival'){S.mendUntil=now()+DAY;S.attacks.push({d:sum.d,x:sum.x,z:sum.z,side:sum.side,lost:sum.lost});if(S.attacks.length>14)S.attacks.shift();S.rival.power=clamp(S.rival.power+(sum.lost?5:-12));
    fact('raid','','',sum.side);fact(sum.lost?'sacked':'held');const took=Object.entries(sum.taken).filter(([,n])=>n>0).map(([k,n])=>n+' '+k).join(', ');
    note(sum.lost?`The raiders are gone, and so is ${took||'a night’s sleep'}.${sum.broke.length?' They broke '+(sum.broke.length>1?sum.broke.length+' things':'a '+sum.broke[0])+'.':''}`:`The village held. ${sum.fell} of ${sum.size} raiders went down${took?', and the rest got away with '+took:''}.`,sum.lost?'fear':'big');
    const m=mine();for(const f of m){f.seen=Math.max(f.seen,now()-DAY);const fought=sum.heroes.includes(f.name);folk.remember(f,sum.lost?`Raiders came from the ${sum.side} and took what they wanted.`:fought?`I stood at the front the night they came from the ${sum.side}.`:`They came from the ${sum.side}, and we held.`,sum.lost?-7:fought?8:4);
     if(sum.helped){f.brain().feel('love',5);f.doubt=clamp(f.doubt-12);folk.remember(f,'When the raiders came, the god fought beside us.',8,'god');}else{f.doubt=clamp(f.doubt+(sum.lost?4:0));}}
    const h=sum.heroes.map(n=>m.find(f=>f.name===n)).filter(Boolean);for(const a of h)for(const b of h)if(a.id<b.id)folk.bond(a,b,10);react(m.filter(f=>!f.inside),sum.lost?'raid':'held');}
   emit('raidDone',{sum,recording});}
  // While you were away another player's people came; the game server fought it out with a copy of this village. What it cost.
  function suffer(r){const took=[];for(const k of ['food','wood','stone']){const n=Math.min(Math.max(0,Math.floor(r.taken?.[k]||0)),Math.floor(S[k]*.2+.5));if(n>0){S[k]-=n;took.push(n+' '+k);}}const x=+r.x||0,z=+r.z||0;S.mendUntil=now()+DAY;S.attacks.push({d:day(),x,z,side:r.side,lost:!!r.lost});if(S.attacks.length>14)S.attacks.shift();
   const hit=S.buildings.filter(b=>b.done&&b.ends).sort((a,b)=>dist(a.x,a.z,x,z)-dist(b.x,b.z,x,z)).slice(0,Math.min(4,r.broke?.length||0));for(const b of hit)b.hp=Math.min(b.hp,30);
   // what they brought down stands again when you come back, but badly knocked about: nothing is lost for good while you are away
   const down=S.buildings.filter(b=>b.done&&!b.ends&&!['temple','shrine','bridge','trap'].includes(b.kind)).sort((a,b)=>dist(a.x,a.z,x,z)-dist(b.x,b.z,x,z)).slice(0,Math.min(8,Math.max(0,Math.floor(+r.razed||0))));for(const b of down)b.hp=Math.min(b.hp,32);
   fact('raid','','',r.side);fact(r.lost?'sacked':'held');note(`People from ${r.who} came from the ${r.side}. ${took.length?'They took '+took.join(', ')+'.':'They went home with nothing.'}`,r.lost?'fear':'big');
   for(const f of mine()){const front=r.heroes?.includes(f.name);folk.remember(f,r.lost?`${r.who} robbed us, and the god was elsewhere.`:front?`I stood at the front when ${r.who} came.`:`${r.who} came, and we held.`,r.lost?-6:front?8:4);if(r.lost)f.doubt=clamp(f.doubt+4);if(front)folk.learn(f,'fight',3);if(r.hurt?.includes(f.name))f.health=Math.min(f.health,55);}return took;}
  // Your own people come home from a raid. Some are proud of it and some are not.
  function plunder(r,went){for(const k of ['food','wood','stone'])S[k]=Math.min(Math.max(S[k],cap(k)),S[k]+Math.max(0,Math.floor(r.taken?.[k]||0)));const got=(r.taken?.food||0)+(r.taken?.wood||0)+(r.taken?.stone||0);fact('raidout');note(got?`They come home from ${r.who} with ${got} on their shoulders.`:`They come home from ${r.who} with nothing.`,got?'big':'cold');
   for(const f of mine()){const out=went.includes(f.name),soft=folk.has(f,'kind')||folk.has(f,'timid')||folk.has(f,'devout')&&!S.laws.includes('watch');if(out){folk.learn(f,'fight',2);folk.remember(f,got?`I went to ${r.who} and carried home what was theirs.`:`I went to ${r.who} and came home with bruises.`,soft?-5:got?6:-3);if(r.fallen?.includes(f.name))f.health=Math.min(f.health,45);}else if(soft&&got)folk.remember(f,`We are eating what ${r.who} grew.`,-4);if(soft&&got){f.brain().feel('love',-3);f.doubt=clamp(f.doubt+3);}else if(got&&(folk.has(f,'brave')||folk.has(f,'proud')))f.brain().feel('love',3);}}
  // one step of a raid on somebody else's village, and nothing else: no days, no councils, no weather. Always the same dt.
  function battle(dt){focus.x=L.HEARTH.x;focus.z=L.HEARTH.z;S.t+=dt;step++;mind.tick(dt,ctx);for(const f of S.followers)move(f,dt);if(S.raid)raid.tick(dt);}
  function rival(dt){
   const R=S.rival,q=quiet();menace();if(S.raid)return;
   if(R.asleep>now())return;if(R.asleep){R.asleep=0;R.power=14;note('In the hollow, the Quiet One opens its eye again.','cold');}
   R.power=clamp(R.power+dt/DAY*(day()>1?5+Math.min(9,q.length*.7):0));
   const h=hour();
   // at dusk those who hold to you least set out for the hollow, one or two an evening
   if(day()>=2&&h>19.5&&h<21&&S.last.lure!==day()){S.last.lure=day();const weak=mine().filter(f=>!f.held&&f.sick<=0&&devotion(f)<threshold()).sort((a,b)=>devotion(a)-devotion(b)).slice(0,1+Math.floor(R.power/34));
    if(day()<5&&mine().length-weak.length<1)weak.pop();
    for(const f of weak){f.drift=true;f.brain().think(ctx);emit('drift',{id:f.id,x:f.x,z:f.z});note(f.name+' feels forgotten, and is walking to the hollow.','cold');}}
   // at night a grey mist creeps into a field or over a hut
   if(day()>=2&&h>0&&h<4&&S.last.mist!==day()&&R.power>16){S.last.mist=day();const t=pick([...S.farms.filter(o=>o.done&&o.bless<now()),...S.buildings.filter(o=>o.kind==='hut'&&o.done)]);if(t){S.mists.push({id:S.nextId++,x:t.x,z:t.z,r:6+R.power*.04,left:DAY*.7});R.known=true;emit('mist',{x:t.x,z:t.z});note('A grey mist has come up from the hollow.','cold');}}
   for(const m of [...S.mists]){m.left-=dt;if(m.left<=0){S.mists.splice(S.mists.indexOf(m),1);continue;}
    for(const o of S.farms)if(dist(o.x,o.z,m.x,m.z)<m.r&&o.bless<now()){o.wet=Math.max(0,o.wet-dt*.004);o.health=Math.max(.3,o.health-dt*.0018);}
    for(const f of mine())if(dist(f.x,f.z,m.x,m.z)<m.r)f.brain().feel('love',-dt*.09);}
  }
  function wound(n,x=L.QUIET.x,z=L.QUIET.z){const R=S.rival;if(R.asleep>now())return;R.power=clamp(R.power-n);emit('wound',{n,x,z});if(R.power<=0){R.asleep=now()+DAY*2;S.mists.length=0;note('The Quiet One falls silent. Its flock blinks in the light.','big');for(const f of quiet())win(f,30,0);emit('asleep');}}

  // ------------------------------------------------------------------ harm
  function burn(kind,o,x,z){if(S.fires.some(q=>q.ref===o.id&&q.kind===kind))return;if(S.fires.length<10)S.fires.push({id:S.nextId++,kind,ref:o.id??S.trees.indexOf(o),x,z,left:kind==='tree'?16:30});emit('fire',{x,z});}
  function hurt(f,n,how){f.health-=n;if(f.health<=0)die(f,how);}
  function drop1(f){const i=S.followers.indexOf(f);if(i<0)return false;if(held===f)held=null;stow(f);S.followers.splice(i,1);mind.remove(brains.get(f.id));const o=f.spouse&&byId(f.spouse);if(o)o.spouse=0;return true;}
  function die(f,how){const kin=[f.spouse,...(f.kids||[]),...(f.parents||[])].map(byId).filter(Boolean),pals=folk.friends(f),lived=Math.floor(folk.age(f));if(!drop1(f))return;S.totals.dead++;fact('died',f.name,'',how+':'+lived);
   S.graves.push({x:f.x,z:f.z,name:f.name,body:f.body,tint:f.tint,t:now(),how,age:lived,trade:f.trade,life:{age:lived,trade:f.trade,parents:f.parents},mind:{traits:f.traits,skills:f.skills,memories:f.memories,bonds:f.bonds,kids:f.kids,taste:f.taste,knows:f.knows,calling:f.calling,pages:f.pages}});if(S.graves.length>24)S.graves.shift();
   emit('die',{id:f.id,x:f.x,z:f.z,body:f.body,tint:f.tint,yaw:f.yaw,name:f.name});note(`${f.name} is dead at ${lived}: ${how}.`,'cold');learning.died(f);
   const yours=/struck|heaven|earth opened/.test(how);for(const o of new Set([...kin,...pals])){if(o===f)continue;const close=kin.includes(o);folk.remember(o,`${f.name} died. ${how==='old age'?'It was time, and still.':yours?'You did it.':'You could have stopped it.'}`,close?-10:-6,yours?'god':'grief');o.brain().feel('love',how==='old age'?0:yours?(close?-26:-12):close?-9:-4);o.doubt=clamp(o.doubt+(how==='old age'?3:close?16:7));delete o.bonds[f.id];}
   const calm=how==='old age';let k=0;for(const o of mine()){if(dist(o.x,o.z,f.x,f.z)>22)continue;o.brain().feel('love',calm?-1:-7);if(k++<3&&how!=='struck by lightning'&&!o.inside)o.brain().react('mourn',{for:14,power:2,x:f.x,z:f.z},ctx);}brains.delete(f.id);}
  const tough=b=>KINDS[b.kind].tough?.[(b.tier||1)-1]||[1,1.35,1.9][(b.tier||1)-1];
  function raze(b,n){b.hp-=n/tough(b);emit('shake',{id:b.id});if(b.hp<=0){if(b.kind==='temple'||b.kind==='shrine'||b.kind==='bridge'){b.hp=12;return;}if(b.seg>=0){// they put a broken wall back up without asking anybody
    const c=KINDS[b.kind].cost[(b.tier||1)-1];Object.assign(b,{done:false,up:null,hp:100,work:c.work*.3,woodIn:Math.floor((c.wood||0)*.35),stoneIn:Math.floor((c.stone||0)*.35),hands:{}});reblock();emit('razed',{id:b.id,x:b.x,z:b.z,wall:true,kind:b.kind,tier:b.tier||1,yaw:b.yaw||0,len:b.len||4});return;}remove(b);const name=KINDS[b.kind].name[(b.tier||1)-1].toLowerCase(),by=b.card&&byId(b.card.byId);if(by)folk.remember(by,`They pulled down my ${name}.`,-6);fact('fell',b.card?.by||'','',b.kind);emit('razed',{id:b.id,x:b.x,z:b.z,kind:b.kind,tier:b.tier||1,yaw:b.yaw||0});note(`The ${name}${b.card?.by?' that '+b.card.by+' asked for':''} has fallen.`,'cold');}}
  const witnesses=(x,z,r)=>S.followers.filter(f=>!f.inside&&!f.held&&dist(f.x,f.z,x,z)<r);
  const touch=f=>{f.seen=now();};
  // Everyone who sees a wonder doubts less, and may remember it. Then one of them is asked what they make of it.
  function awe(list,text,w,less=9){for(const f of list){if(f.god!=='you')continue;f.doubt=clamp(f.doubt-less*(folk.has(f,'doubter')?.7:1));if(text)folk.remember(f,text,w,'god');}}
  function react(list,key){const f=list.filter(o=>o.god==='you'&&!o.held&&folk.age(o)>=8).sort((a,b)=>(b.words?b.words.at<now()-40:1)-(a.words?a.words.at<now()-40:1)||a.id-b.id)[0];if(!f||now()-(S.last.react||-99)<14)return;S.last.react=now();const plain=()=>{if(byId(f.id))folk.speak(f,folk.line(key));};
   ask('reaction',{who:f.id,event:key},14,a=>{const E=FEEL[a.feeling];if(!E||!byId(f.id))return false;f.brain().feel('love',E[0]);f.brain().feel('fear',E[1]);f.doubt=clamp(f.doubt+E[2]);folk.speak(f,a.say,{ai:true,for:7});folk.remember(f,`I said: “${a.say}”`,2);return true;},plain);}

  // ------------------------------------------------------------------ the powers
  const knows=id=>S.stage>=POWERS[id].stage||!!S.learned[id];
  function can(id){const p=POWERS[id];return !p?'unknown':!knows(id)?'locked':S.faith<p.cost?'faith':null;}
  // Rain and sun are poured for as long as you hold: dt seconds of it at (x,z).
  function pour(id,x,z,dt){
   const p=POWERS[id];if(!p?.pour)return {ok:false,why:'unknown'};const c=p.cost*dt;if(S.faith<c)return {ok:false,why:'faith'};S.faith-=c;
   let q=S.pours.find(o=>o.id===id);if(!q){q={id,x,z,t:0,fresh:true,first:now()};S.pours.push(q);S.last.wonder=now();S.totals.casts++;S.learned['used_'+id]=(S.learned['used_'+id]||0)+1;emit('pour',{id,x,z});}
   q.x=x;q.z=z;q.hold=.35;return {ok:true};
  }
  function pouring(dt){for(const q of [...S.pours]){q.hold-=dt;q.t+=dt;if(q.hold<=0){S.pours.splice(S.pours.indexOf(q),1);emit('poured',{id:q.id});continue;}
    const r=POWERS[q.id].r,{x,z}=q;if(S.raid)raid.power(q.id,x,z,dt);
    if(q.id==='rain'){
     for(const o of S.farms)if(dist(o.x,o.z,x,z)<r+2){const thirsty=o.wet<.45;o.wet=Math.min(1.25,o.wet+dt*.13);if(thirsty)q.kind=true;if(o.wet>1.08)o.health=Math.max(.35,o.health-dt*.03);if(o.wet>.45)answer('rain',x,z,r,'rain');}
     if(q.kind&&q.t>1.4&&!q.told){q.told=true;const m=witnesses(x,z,r+9);awe(m,'Rain came to the field when it was dying.',6,12);fact('rain');if(m.length)react(m,'rain');}
     for(const f of S.fires)if(dist(f.x,f.z,x,z)<r+1)f.left-=dt*9;
     for(const t of S.trees)if(dist(t.x,t.z,x,z)<r&&!t.burn)t.grow=Math.min(1,t.grow+dt*.025);
     for(const f of witnesses(x,z,r+9)){touch(f);const soaked=S.farms.some(o=>o.wet>1.1&&dist(o.x,o.z,x,z)<r+2);if(f.god==='you')f.brain().feel('love',dt*(soaked?-1.2:q.kind?1.5:.45));if(q.kind&&q.t>1.4&&!f.brain().reacting()&&rnd()<dt*.5)f.brain().react(rnd()<.6?'cheer':'gaze',{for:between(3,5),power:1,x,z,dance:rnd()<.6},ctx);}
     if(q.t>2)answer('rain',x,z,0,'rain');
    }else{
     const night=hour()<5.5||hour()>20;
     for(const o of S.farms)if(dist(o.x,o.z,x,z)<r+2){o.wet=Math.max(0,o.wet-dt*.035);if(o.wet>.2)o.grow=Math.min(1,o.grow+dt*.035);else o.health=Math.max(.3,o.health-dt*.03);}
     for(const m of [...S.mists])if(dist(m.x,m.z,x,z)<r+m.r){m.left-=dt*DAY*.12;if(m.left<=0){S.mists.splice(S.mists.indexOf(m),1);emit('cleared',{x:m.x,z:m.z});note('Your light burned the mist away.','love');wound(5);answer('light',m.x,m.z,r,'sun');}}
     if(q.t>7&&rnd()<dt*.25){const t=S.trees.find(o=>!o.burn&&o.grow>.5&&dist(o.x,o.z,x,z)<r*.7);if(t)ignite(t);}
     for(const f of witnesses(x,z,r+7)){touch(f);f.brain().feel('love',dt*(night?1.7:.6));if(f.god==='quiet'){f.brain().feel('love',dt*2);if(f.brain().feelings.love>44)win(f,44);}if(q.t>.8&&!f.brain().reacting()&&rnd()<dt*.4)f.brain().react('gaze',{for:4,power:1,x,z},ctx);}
     if(dist(L.QUIET.x,L.QUIET.z,x,z)<r+2)wound(dt*2.2);
     if(q.t>2)answer('light',x,z,0,'sun');
    }}}
  const ignite=t=>{t.burn=14;burn('tree',t,t.x,t.z);};
  function cast(id,x,z){
   const p=POWERS[id],why=can(id);if(why)return {ok:false,why};if(id==='hand')return {ok:false,why:'hand'};
   if(p.pour){const r=pour(id,x,z,.1);const q=S.pours.find(o=>o.id===id);if(q)q.hold=2;return r;}
   if(S.raid)raid.power(id,x,z);S.faith-=p.cost;S.last.wonder=now();S.totals.casts++;S.learned['used_'+id]=(S.learned['used_'+id]||0)+1;const r=p.r,out={ok:true,x,z,hit:[]},temple=one('temple');
   if(id==='growth'){
    for(const o of S.farms)if(o.done&&dist(o.x,o.z,x,z)<r+2){if(o.wet>.15){o.grow=Math.min(1,o.grow+.5);o.health=Math.min(1,o.health+.25);}else o.grow=Math.min(1,o.grow+.15);o.blight=0;out.hit.push(o.id);}
    let k=0;for(const t of S.trees)if(dist(t.x,t.z,x,z)<r&&!t.burn){t.grow=Math.min(1,t.grow+.6);t.s=Math.min(1.55,t.s+.08);k++;}
    for(let i=0;i<3&&S.trees.length<190&&!out.hit.length;i++){const [tx,tz]=spot(x,z,1,r*.8);if(!S.buildings.some(b=>dist(b.x,b.z,tx,tz)<6)&&dist(tx,tz,0,8)>11&&!S.trees.some(t=>dist(t.x,t.z,tx,tz)<2.6)&&L.height(tx,tz)>.7){S.trees.push({x:tx,z:tz,s:between(.7,1),k:rnd(),grow:.35,burn:0});k++;}}
    emit('growth',{x,z,r});awe(witnesses(x,z,r+12),out.hit.length?'The field ripened while I watched.':'Trees stood up out of the ground.',4);for(const f of witnesses(x,z,r+12)){touch(f);f.brain().feel('love',8);f.brain().react('cheer',{for:between(2.5,4),power:1,x,z},ctx);}answer('food',x,z,r,id);
   }else if(id==='bless'){
    const o=S.farms.filter(q=>q.done).find(q=>dist(q.x,q.z,x,z)<r),h=S.buildings.find(q=>q.done&&q.kind==='hut'&&dist(q.x,q.z,x,z)<r);
    if(o){o.bless=now()+DAY*2;o.health=1;o.blight=0;o.wet=Math.max(o.wet,.5);out.hit.push(o.id);}else if(h){h.bless=now()+DAY*2;h.hp=100;for(const f of mine())if(f.home===h.id){f.brain().feel('love',14);f.health=100;touch(f);}out.hit.push(h.id);}
    for(const m of [...S.mists])if(dist(m.x,m.z,x,z)<r+3){S.mists.splice(S.mists.indexOf(m),1);emit('cleared',{x:m.x,z:m.z});answer('light',x,z,r,id);}
    emit('bless',{x,z,r});awe(witnesses(x,z,r+10),o?'Gold light lay on the field, and nothing harmed it.':h?'Our house was blessed.':'The god blessed the ground by me.',5);for(const f of witnesses(x,z,r+10)){touch(f);f.brain().feel('love',10);f.brain().feel('fear',-6);f.brain().react('gaze',{for:4,power:1,x,z},ctx);}answer('food',x,z,r,id);
   }else if(id==='lightning'){
    emit('lightning',{x,z});for(const t of S.trees)if(t.grow>.3&&dist(t.x,t.z,x,z)<r+1){ignite(t);break;}
    const slain=[];let blood=false;for(const f of [...S.followers])if(!f.inside&&dist(f.x,f.z,x,z)<1.5){if(f.god==='you'){blood=true;slain.push(f.name);}out.hit.push(f.id);hurt(f,130,'struck by lightning');}
    for(const b of [...S.buildings])if(dist(b.x,b.z,x,z)<(foot(b)||2)+.8){if(b===temple&&b.waiting){consecrate('dread');continue;}raze(b,b.kind==='temple'?14:44);if(b.kind==='hut')burn('hut',b,b.x,b.z);blood=true;}
    for(const o of S.farms)if(dist(o.x,o.z,x,z)<4){o.health=Math.max(.3,o.health-.35);}
    const there=dist(L.QUIET.x,L.QUIET.z,x,z)<7;if(there)wound(15);
    const seen=witnesses(x,z,34);for(const f of seen){touch(f);const d=dist(f.x,f.z,x,z),b=f.brain();if(there&&f.god==='you'){b.feel('love',3);b.feel('fear',10);b.react('gaze',{for:4,power:2,x,z},ctx);}
     else{b.feel('fear',clamp(34-d*.6,8,34));b.feel('love',blood?-11:-3);b.react(d<15?'flee':'cower',{for:between(4,7),power:3,x,z},ctx);if(f.drift&&b.feelings.fear>22)f.drift=false;if(f.god==='quiet'&&rnd()<.42)win(f,14,26);}}
    awe(seen,slain.length?`The god struck ${slain[0]} dead in front of us.`:there?'Lightning fell on the black stone, and we cheered.':'Lightning fell close enough to smell.',slain.length?-9:there?5:-4,12);fact(slain.length?'struck':'lightning',slain[0]||'');if(seen.length)react(seen,'lightning');
    faith(seen.length*1.3,'fear');answer('sign',x,z,12,id);
   }else if(id==='miracle'){
    emit('miracle',{x,z,r});{const m=witnesses(x,z,r);awe(m,'I stood in the light, and everything stopped hurting.',9,24);awe(witnesses(x,z,40).filter(f=>!m.includes(f)),'I saw the light come down.',6,12);fact('miracle');if(m.length)react(m,'miracle');}
    for(const f of S.followers){const d=dist(f.x,f.z,x,z);if(d<r){touch(f);if(f.sick>0)f.sick=0;f.health=100;f.brain().feel('love',26);f.brain().feel('fear',-22);f.drift=false;if(f.god==='quiet')win(f,52);if(!f.inside&&!f.held)f.brain().react('cheer',{for:between(5,8),power:4,x,z,dance:rnd()<.5},ctx);}else if(d<40&&f.god==='you'){touch(f);f.brain().feel('love',9);f.brain().react('gaze',{for:4,power:1,x,z},ctx);}}
    for(const b of S.buildings)if(dist(b.x,b.z,x,z)<r+3){b.hp=100;if(b.waiting)consecrate('mercy');}for(const f of [...S.fires])if(dist(f.x,f.z,x,z)<r)f.left=0;
    for(const m of [...S.mists])if(dist(m.x,m.z,x,z)<r+m.r){S.mists.splice(S.mists.indexOf(m),1);emit('cleared',{x:m.x,z:m.z});}
    for(const o of S.farms)if(dist(o.x,o.z,x,z)<r){o.health=1;o.blight=0;}
    const g=[...S.graves].filter(o=>dist(o.x,o.z,x,z)<r&&now()-o.t<DAY*.5).sort((a,b)=>dist(a.x,a.z,x,z)-dist(b.x,b.z,x,z))[0];if(g){S.graves.splice(S.graves.indexOf(g),1);const f=person(g.x,g.z,{love0:95,fear0:20,name:g.name,life:g.life||{}});f.body=g.body;f.tint=g.tint;if(g.mind)Object.assign(f,g.mind);f.doubt=0;folk.remember(f,'I was dead. Then I was standing here again.',10,'god');awe(witnesses(g.x,g.z,30),`${g.name} was dead, and got up.`,9,40);fact('risen',g.name);f.brain().react('gaze',{for:5,power:5,x,z:z+1},ctx);emit('risen',{id:f.id,x:g.x,z:g.z});note(g.name+' was dead, and stands.','big');for(const o of witnesses(g.x,g.z,30))o.brain().feel('love',15);}
    if(dist(L.QUIET.x,L.QUIET.z,x,z)<r)wound(16);for(const k of ['heal','light','food'])answer(k,x,z,r,id);
   }else if(id==='quake'){
    emit('quake',{x,z,r});{const m=witnesses(x,z,44);awe(m,'The ground opened under us.',-7,10);fact('quake');if(m.length)react(m,'quake');}
    for(const b of [...S.buildings]){const d=dist(b.x,b.z,x,z);if(d<r+2)raze(b,(1-d/(r+3))*(b.kind==='temple'?38:72)+8);}
    for(const f of [...S.followers]){const d=dist(f.x,f.z,x,z);if(d>44||f.held)continue;touch(f);const b=f.brain();if(f.inside&&d<r){f.inside=0;}b.feel('fear',d<r?38:18);b.feel('love',d<r?-13:-4);if(d<r){hurt(f,between(8,26),'the earth opened');if(S.followers.includes(f))b.react(rnd()<.4?'lie':'flee',{for:between(4,8),power:4,x,z},ctx);}else b.react('cower',{for:5,power:3},ctx);if(f.god==='quiet'&&d<r&&rnd()<.35&&S.followers.includes(f))win(f,10,30);}
    for(const t of S.trees)if(dist(t.x,t.z,x,z)<r*.7&&rnd()<.35)t.grow=Math.min(t.grow,.2);
    const hill=L.height(x,z)>6||dist(x,z,L.QUARRY.x,L.QUARRY.z)<14;if(hill){S.stone+=16;emit('gain',{x,z,text:'+16 stone'});note('The hill split, and gave up its stone.');out.stone=16;}
    if(dist(L.QUIET.x,L.QUIET.z,x,z)<r)wound(24);faith(witnesses(x,z,44).length*1.5,'fear');answer('sign',x,z,14,id);
   }else if(id==='plague'){
    emit('plague',{x,z,r});{const m=witnesses(x,z,28);awe(m,'The god sent a sickness on us.',-8,6);fact('plague');if(m.length)react(m,'plague');}
    for(const f of S.followers)if(dist(f.x,f.z,x,z)<r&&!f.held){f.sick=Math.max(f.sick,DAY*.7);touch(f);out.hit.push(f.id);f.brain().feel('love',f.god==='you'?-18:0);f.brain().feel('fear',24);if(!f.inside)f.brain().react('cower',{for:4,power:3},ctx);}
    for(const f of witnesses(x,z,28))if(!out.hit.includes(f.id)){f.brain().feel('fear',22);f.brain().feel('love',-5);touch(f);f.brain().react('flee',{for:5,power:2,x,z},ctx);}
    for(const o of S.farms)if(dist(o.x,o.z,x,z)<r+2&&o.bless<now()){o.blight=DAY*.8;o.health=Math.max(.3,o.health-.3);}
    if(dist(L.QUIET.x,L.QUIET.z,x,z)<r+3)wound(13);faith(witnesses(x,z,28).length*1.4,'fear');answer('sign',x,z,12,id);
   }
   return out;
  }
  function consecrate(how){const t=one('temple');if(!t?.waiting)return;t.waiting=false;S.temple=how;t.how=how;S.cap=300;S.faith=Math.min(S.cap,S.faith+80);S.won=true;stages();emit('temple',{how,x:t.x,z:t.z});
   note(how==='mercy'?'The temple is filled with light. They name it the House of Mercy.':'Fire falls on the temple and does not burn it. They name it the House of Dread.','big');for(const f of mine())f.brain().feel(how==='mercy'?'love':'fear',30);S.festival=how==='mercy'?DAY*.22:0;if(how==='mercy')emit('festival');}

  // ------------------------------------------------------------------ the hand
  function grab(id){const foe=S.raid?.by==='rival'&&!held&&raid.find(id);if(foe){if(foe.gone||foe.down||foe.fall)return false;held=foe;foe.held=true;foe.path=null;foe.pose='held';foe.y=height(foe.x,foe.z);S.learned.used_hand=(S.learned.used_hand||0)+1;emit('grab',{id});return true;}
   const f=byId(id);if(!f||held||f.away)return false;if(f.inside)f.inside=0;f.brain().hold(true,ctx);f.held=true;f.path=null;f.task=null;f.pose='held';f.fall=null;held=f;f.y=height(f.x,f.z);touch(f);f.brain().feel('fear',love(f)>55?3:9);f.doubt=clamp(f.doubt-20);stow(f);f.leaving=false;folk.remember(f,'A hand came out of the sky and lifted me.',5,'god');S.learned.used_hand=(S.learned.used_hand||0)+1;emit('grab',{id});return true;}
  function carry(x,y,z){if(!held)return;const r=Math.hypot(x,z),k=r>L.REACH+4?(L.REACH+4)/r:1;held.x=x*k;held.z=z*k;held.y=y;}
  // Let go: how it lands depends on height and throw (metres above ground, metres a second).
  function drop(vx=0,vz=0){const f=held;if(!f)return null;held=null;f.held=false;f.fall={vx,vz,vy:0,from:f.y-Math.max(0,height(f.x,f.z)),speed:Math.hypot(vx,vz)};f.pose='fall';emit('release',{id:f.id});return f.id;}
  function falling(f,dt){const q=f.fall;q.vy-=14*dt;f.x+=q.vx*dt;f.z+=q.vz*dt;f.y+=q.vy*dt;const r=Math.hypot(f.x,f.z);if(r>L.REACH+6){f.x*=.98;f.z*=.98;q.vx=q.vz=0;}
   const g=Math.max(L.WATER-.4,height(f.x,f.z));if(f.y>g)return;f.y=g;f.fall=null;f.pose='';const wet=height(f.x,f.z)<0,force=Math.max(0,-q.vy*.9+q.speed*.8-8.5),b=f.brain();b.hold(false);
   if(wet){emit('splash',{x:f.x,z:f.z});b.feel('fear',14);b.feel('love',-6);const c=L.nearest(f.x,f.z,null,open);if(c>=0){const [x,z]=L.centre(c);f.x=x;f.z=z;}f.brain().react('cower',{for:5,power:3},ctx);return landed(f,'water');}
   if(force>0){emit('thud',{x:f.x,z:f.z,force});b.feel('love',-12-force);b.feel('fear',12+force*2);for(const o of witnesses(f.x,f.z,22))if(o!==f){o.brain().feel('fear',9);o.brain().feel('love',-4);o.brain().react('gaze',{for:3,power:1,x:f.x,z:f.z},ctx);}
    folk.remember(f,'The god threw me away like a stone.',-9,'god');fact('thrown',f.name);hurt(f,force*9,'dropped from heaven');if(!S.followers.includes(f))return;b.react('lie',{for:4+force*.3,power:5},ctx);return landed(f,'hurt');}
   b.feel('love',3);landed(f,'gentle');}
  function landed(f,how){const b=f.brain(),x=f.x,z=f.z,off=L.index(x,z);if(off>=0&&(!open[off]||blocked[off])){const c=L.nearest(x,z,cost,open);if(c>=0){[f.x,f.z]=L.centre(c);}}
   let where='';const sh=one('shrine'),tp=one('temple');
   if(f.god==='quiet'){if(dist(x,z,0,2)<30||sh&&dist(x,z,sh.x,sh.z)<14){win(f,30,10);where='home';}else if(how==='gentle')b.think(ctx);emit('landed',{id:f.id,how,where});return;}
   if(f.drift&&how!=='hurt'&&dist(x,z,0,2)<34){f.drift=false;b.feel('love',14);where='home';}
   if(how==='gentle'){
    const farm=S.farms.find(q=>dist(q.x,q.z,x,z)<4.6),site=S.buildings.find(q=>!q.done&&dist(q.x,q.z,x,z)<(foot(q)||3)+4),hut=S.buildings.find(q=>q.kind==='hut'&&q.done&&dist(q.x,q.z,x,z)<5),flock=quiet().filter(q=>dist(q.x,q.z,x,z)<9);
    if(flock.length&&love(f)>45){where='mission';const o=flock[Math.floor(rnd()*flock.length)];if(rnd()<love(f)/110){win(o,38);}else note(f.name+' spoke of you in the hollow. Nobody answered.');}
    else if(farm){f.duty={kind:farm.grow>=1?'harvest':'tend',id:farm.id,until:now()+DAY};where='farm';}
    else if(site){f.duty={kind:'build',id:site.id,until:now()+DAY};where='site';}
    else if(dist(x,z,L.QUARRY.x,L.QUARRY.z)<10){f.duty={kind:'quarry',until:now()+DAY};where='quarry';}
    else if(sh&&dist(x,z,sh.x,sh.z)<8||tp&&dist(x,z,tp.x,tp.z)<16){f.rested=0;where='shrine';b.think(ctx);if(f.sick<=0)b.react('gaze',{for:.4,power:1,x:(sh||tp).x,z:(sh||tp).z},ctx);f.pious=now()+20;}
    else if(hut){where='hut';if(!f.home)f.home=hut.id;}
    else if(S.trees.some(t=>t.grow>.7&&dist(t.x,t.z,x,z)<3.5)){f.duty={kind:'chop',until:now()+DAY};where='tree';}
    if(f.duty&&f.sick<=0){b.hold(false);const h=hour();if(h>5.5&&h<21&&b.needs.hunger<75)f.eager=now()+18;}
    if(S.learned.taught_hand===undefined&&where)S.learned.taught_hand=1;S.learned['put_'+where]=1;
   }
   b.think(ctx);emit('landed',{id:f.id,how,where});}

  // ------------------------------------------------------------------ questions for an outside mind
  const FEEL={awe:[4,2,-10],gratitude:[7,-3,-6],terror:[-2,8,-4],anger:[-7,0,5],doubt:[-2,0,9],grief:[-3,0,3],pride:[4,0,-3]},asks=new Map();let outside=false;
  // who somebody is, in the words server/valley-mind.mjs knows: nothing typed by a player is ever in here
  const card=f=>f&&{name:f.name,age:Math.floor(folk.age(f)),trade:f.trade||'child',traits:f.traits,love:Math.round(love(f)),fear:Math.round(fear(f)),doubt:Math.round(f.doubt)};
  function ask(kind,data,secs=15,take,plain){if(!outside){plain?.();return 0;}const id=S.nextId++,q={kind,until:now()+secs,take,plain,ref:data.id};const out={...data};delete out.id;
   if(kind==='council'){out.head=card(byId(data.head));out.options=data.options.map(o=>({...o,by:byId(o.by)?.name||''}));out.land={people:mine().length,beds:beds(),food:Math.floor(S.food),wood:Math.floor(S.wood),stone:Math.floor(S.stone),day:day(),laws:[...S.laws],raids:S.attacks.length};}
   else if(data.who!==undefined)out.who=card(byId(data.who));
   asks.set(id,q);emit('ask',{id,kind,data:out,secs});return id;}
  const waiting=ref=>[...asks.values()].some(q=>q.ref===ref);
  // text from outside is trimmed, must be plain, and is dropped if it is anything else
  const plainText=(t,n)=>typeof t==='string'&&(t=t.replace(/\s+/g,' ').trim()).length>2&&t.length<=n&&!/[<>{}\[\]\\@#|]|https?:|www\./i.test(t)?t:null;
  function reply(id,a){const q=asks.get(id);if(!q)return false;asks.delete(id);const say=a&&plainText(a.say,q.kind==='chronicle'?320:150);let ok=false;
   if(q.kind==='council')ok=works.answer(q.ref,{choice:a?.choice,say},true);else if(say&&q.take)ok=q.take({...a,say})!==false;if(!ok)q.plain?.();return ok;}
  function refuse(id){const q=asks.get(id);if(q){asks.delete(id);q.plain?.();}}
  // two people talking: a line now and then, from what is on their minds
  function chatter(f,o){if(now()-(S.last.chat||-99)<16||dist(f.x,f.z,focus.x,focus.z)>24)return;S.last.chat=now();const lesson=learning.list.length&&rnd()<.4?learning.line(f):null;if(lesson){folk.speak(f,lesson.l.t,{book:{n:lesson.n,key:lesson.key},for:8});return;}// never reworded by the AI model: it was tried, and it turned meanings round
   const key=folk.tie(f,o)>50&&rnd()<.4?'friend':folk.tie(f,o)<-30?'grudge':folk.mood(f);
   ask('aloud',{who:f.id,to:o.name,topic:key,recall:f.memories.length?'':''},12,a=>{if(!byId(f.id))return false;folk.speak(f,a.say,{ai:true});return true;},()=>{if(byId(f.id))folk.speak(f,folk.line(key));});}
  // what somebody thinks of you, when you bend down to look at them
  function thoughts(id){const f=byId(id);if(!f)return null;if(!f.mindOf||f.mindOf.until<now()){f.mindOf={t:folk.view(f),ai:false,until:now()+DAY*.35};const m=folk.dear(f).find(q=>q.k==='god');ask('view',{who:id,recall:WONDER.find(k=>m&&Folk.WONDERS[k].test(m.t))||''},16,a=>{if(byId(id))f.mindOf={t:a.say,ai:true,until:now()+DAY*.6};return true;});}return f.mindOf;}
  const WONDER=Object.keys(Folk.WONDERS);
  // ------------------------------------------------------------------ the chronicle: one entry a day, from what happened
  function fact(k,a='',b='',x=''){const w=Folk.FACTS[k];if(!w)return;const same=S.facts.find(q=>q.k===k&&(q.a===a||!a));if(same&&['built','died','wed','born','arrived','lost'].indexOf(k)<0){same.n=(same.n||1)+1;return;}if(S.facts.length<40)S.facts.push({k,a,b,x:String(x)});}
  function chronicle(d){const f=[...S.facts].sort((a,b)=>Folk.FACTS[b.k].w-Folk.FACTS[a.k].w).slice(0,4);S.facts=[];const e={d,t:f.length?f.slice(0,3).map(q=>Folk.tell(q)).join(' '):'Nothing happened, and people were glad of it.',ai:false,people:mine().length};S.chronicle.push(e);if(S.chronicle.length>80)S.chronicle.shift();
   if(f.length)ask('chronicle',{day:d,people:mine().length,facts:f},40,a=>{e.t=a.say;e.ai=true;emit('chronicle',{d});return true;});emit('chronicle',{d});}
  // ------------------------------------------------------------------ a word to one person
  function praise(id,kind){const f=byId(id);if(!f||f.god!=='you')return {ok:false,why:'gone'};if(S.faith<3)return {ok:false,why:'faith'};S.faith-=3;touch(f);const b=f.brain(),what=doing(f).what,k=SKILL_OF[f.task?.kind];f.doubt=clamp(f.doubt-14);
   if(kind==='praise'){b.feel('love',12);f.pace=Math.min(1.25,f.pace+.02);if(k)folk.learn(f,k,5);folk.remember(f,`The god was pleased with me, ${what}.`,7,'god');for(const o of witnesses(f.x,f.z,12))if(o!==f&&o.god==='you'){if(folk.has(o,'jealous'))folk.bond(o,f,-6);else o.brain().feel('love',2);}}
   else{b.feel('fear',16);b.feel('love',-4);folk.remember(f,`The god warned me, ${what}.`,-5,'god');if(f.leaving||f.drift){f.leaving=f.drift=false;}for(const o of witnesses(f.x,f.z,12))if(o!==f)o.brain().feel('fear',4);if(!f.inside)b.react('cower',{for:2.5,power:2},ctx);}
   emit(kind,{id,x:f.x,z:f.z});return {ok:true};}
  // What somebody is doing, and the reason, in words.
  function doing(f){const a=f.brain().current,j=f.task,q=j?.id?building2(j.id):null,w=q&&rec(q),name=q?KINDS[q.kind].name[(q.up?.tier||q.tier||1)-1].toLowerCase():'',of=w?.card?.by||q?.card?.by,its=of?of===f.name?'their own '+name:`${of}’s ${name}`:'the '+name,why=(q?.up?.card||q?.card)?.why;const R=(what,why='')=>({what,why});
   if(f.held)return R('in your hand');if(f.fall)return R('falling');if(f.sick>0)return R('ill');if(f.god==='quiet')return R('standing with the Quiet One');if(f.leaving)return R('walking out over the pass','too many quarrels, too little faith');if(f.drift)return R('walking to the hollow','they feel forgotten');
   if(a==='work'&&j)switch(j.kind){case 'haul':return R(`fetching ${j.res} for ${its}`,why);case 'deliver':return R(f.load?`carrying ${f.load.k==='food'?'food':f.load.k}${q?' to '+its:' to the store'}`:'putting down a load',why);case 'build':return R(`building ${its}`,why);case 'mend':return R('mending '+its);case 'tend':return R('tending a field',S.food<mine().length*2?'food is short':'');case 'harvest':return R('bringing in the harvest');case 'pick':return R('picking fruit');case 'forage':return R('looking for food','the stores are low');case 'chop':return R('cutting wood',needs().wood>0?'a building is waiting for it':'');case 'quarry':return R('cutting stone',needs().stone>0?'a building is waiting for it':'');case 'patrol':return R('keeping watch',S.attacks.length?'they remember the raid':'');case 'heal':return R('nursing '+(byId(j.who)?.name||'someone'));case 'forge':return R('making tools');case 'douse':return R('fighting the fire');}
   return R({sleep:f.inside?'asleep':'going to bed',rest:'resting',eat:'eating',pray:'praying',chat:S.festival>0?'at the feast':'with the others',stroll:'out walking',preach:'preaching',read:f.book?`reading “${learning.reading(f)?.title||'a book'}”`:'fetching a book',tell:'telling a whole book by the fire',listen:'listening to a book',trial:'trying out something from a book',play:'playing',council:'at the council',argue:'quarrelling',cheer:'giving thanks',cower:'cowering',flee:'running',gaze:'looking up',mourn:'mourning',lie:'lying hurt',defend:f.up?'shooting from the tower':'fighting the raiders',hide:'hiding from the raiders',rescue:'going back for a friend',shore:f.pose==='work'?'shoring up the wall':'waiting to mend the wall'}[a]||'idle');}

  // ------------------------------------------------------------------ the world goes on
  function farming(dt){const w=S.weather;for(const q of S.buildings)if(q.kind==='orchard'&&q.done)q.ripe=Math.min(1,(q.ripe||0)+dt/DAY*1.6);for(const q of S.farms){if(!q.done)continue;const sunny=hour()>6&&hour()<19;
    q.wet=clamp(q.wet-dt/DAY*(w.kind==='dry'?.75:w.kind==='grey'?.1:.5)*(q.bless>now()?.5:1)*((q.tier||1)>1?.45:1)+(w.kind==='grey'?dt/DAY*.35:0),0,1.25);
    if(q.blight>0)q.blight-=dt;
    const water=q.wet<.12?0:q.wet<.3?.45:q.wet>1.05?.5:1;
    if(q.wet<.08)q.health=Math.max(.3,q.health-dt/DAY*.8);else if(q.wet>.3&&q.wet<1&&q.blight<=0)q.health=Math.min(1,q.health+dt/DAY*.5);
    if(q.grow<1&&q.blight<=0)q.grow=Math.min(1,q.grow+dt/DAY*(sunny?1.25:.2)*water*(.55+.45*q.care)*(q.bless>now()?1.5:1));
    q.care=Math.max(0,q.care-dt/DAY*.8);}}
  function fires(dt){for(const q of [...S.fires]){q.left-=dt;if(q.kind==='hut'){const b=building(q.ref);if(b&&q.left>0)b.hp-=dt*1.1;if(b&&b.hp<=0)raze(b,1);if(!b)q.left=0;}if(q.left<=0)S.fires.splice(S.fires.indexOf(q),1);}
   for(const t of S.trees){if(t.burn>0){t.burn-=dt;if(t.burn<=0){t.burn=0;t.grow=.08;t.black=now();}}else if(t.grow<1)t.grow=Math.min(1,t.grow+dt/DAY*.22);}}
  function bodies(dt){const infected=S.followers.filter(f=>f.sick>0);
   for(const f of [...S.followers]){const b=f.brain();if(f.sick>0){f.sick-=dt;hurt(f,dt*.22*(f.god==='you'?1:1.3),'the sickness');if(!S.followers.includes(f))continue;}
    else if(infected.length&&!f.inside&&infected.some(o=>dist(o.x,o.z,f.x,f.z)<2)&&rnd()<dt*.012/(society?.boost('health')||1))f.sick=DAY*.55;
    else if(b.needs.hunger>96&&f.god==='you')hurt(f,dt*.32,'hunger');else f.health=Math.min(100,f.health+dt*.25);
    // a grudge: part of every fear that fades turns into lost love
    if(f.god==='you'){const now2=b.feelings.fear;if(f.fearWas>now2&&now2>2&&S.temple!=='dread')b.feel('love',-(f.fearWas-now2)*.3);f.fearWas=now2;b.feel('love',-dt/DAY*(b.feelings.love*.16+(now()-f.seen>DAY*1.5?4.5:0)));
     // a full belly, a bed and company: they thank you for it whether or not it was your doing, up to a point
     const ease=(b.needs.hunger<60?9:-5)+(f.home?5.5:-1)+(f.spouse?2:0)+(one('shrine')?2.5:0)+(one('temple')?2.5:0);if(ease<0||b.feelings.love<(keeping?60:44))b.feelings.love=clamp(b.feelings.love+dt/DAY*ease*(1-f.doubt*.005));}
   }}
  function daily(){const d=day();if(d===S.last.day)return;if(S.last.day)chronicle(S.last.day);S.last.day=d;folk.daily();folk.births(beds()+2-mine().length);if(works.law('labour'))for(const f of mine()){f.brain().feel('love',-3.5);}const r=rnd();S.weather.kind=d===1?'clear':d===2?'dry':r<.26?'dry':r<.44?'grey':'clear';emit('day',{day:d,weather:S.weather.kind});
   if(d>1){const m=mine();if(S.stage>=2&&S.food>m.length*2.2&&avg('love')>52&&d-S.last.festival>=(S.buildings.some(b=>b.kind==='table'&&b.done)?2:3)){S.last.festival=d;S.festivalAt=d;}}}
  function festivals(dt){if(S.festival>0){S.festival-=dt;for(const f of mine())f.brain().feel('love',dt*.12);faith(dt*.12*(S.stage>=4?1.6:1),'love');if(S.festival<=0)emit('festivalEnd');}
   else if(S.festivalAt===day()&&hour()>18.6&&hour()<21){S.festivalAt=0;S.festival=DAY*.15;S.food=Math.max(0,S.food-Math.ceil(mine().length*.5));emit('festival');fact('feast');for(const f of mine())folk.remember(f,'We feasted and sang, and nobody counted the bread.',3);note('They are holding a feast in your name.','love');}}
  function judge(){const m=mine().length,q=quiet().length;if(S.over)return;
   if(m===0&&S.t>5){S.over='forgotten';emit('over',{why:q?'All your people have gone to the Quiet One.':'Nobody is left to say your name.'});}
   if(q>m&&q>2&&!S.learned.shadow){S.learned.shadow=1;note('The Quiet One has more followers than you. Your prayers are worth half.','cold');}if(q<m)delete S.learned.shadow;}

  // tick(dt, true) is the catch-up after time away: steps of up to half a second, and the slow round (councils, petitions,
  // tending...) still comes round once a second of valley time, as it does at the usual tenth of a second.
  function tick(dt,away){
   if(S.over)return;dt=Math.min(dt,.5);S.t+=dt;const was=step;step+=away?Math.max(1,Math.round(dt*10)):1;const every=n=>Math.floor(step/n)!==Math.floor(was/n);
   // gentle income so nobody is ever stuck without faith
   S.faith=Math.min(S.cap,S.faith+dt*(.16+S.stage*.03));
   if(held){held.pose='held';}
   for(const f of S.followers){if(f.fall){falling(f,dt);if(!S.followers.includes(f))continue;}}
   for(const [id,q] of asks)if(q.until<now())refuse(id);
   if(S.raid)raid.tick(dt);
   pouring(dt);mind.tick(dt,ctx);for(const f of S.followers)move(f,dt);
   for(const f of S.followers){if(f.eager>now()&&!f.brain().reacting()&&f.brain().current!=='work'&&f.duty){f.eager=0;f.brain().react('work',{for:24,power:1},ctx);}if(f.pious>now()&&!f.brain().reacting()&&f.brain().current!=='pray'){f.pious=0;f.brain().react('pray',{for:22,power:1},ctx);}if(f.newcomer&&dist(f.x,f.z,0,8)<14)f.newcomer=false;}
   farming(dt);fires(dt);bodies(dt);rival(dt);festivals(dt);daily();
   if(every(10)){works.tick();learning.tick();society.tick();homes();stages();welcome();judge();if(S.stage>=4&&every(40))pave();}
   if(every(20))petitions();if(keeping&&every(10))tending();
  }
  // A view needs to know about changes in bulk after loading.
  function save(){const raided=S.raid?Object.fromEntries(['food','wood','stone'].map(k=>[k,S[k]+S.raid.raiders.reduce((n,r)=>n+(r.load?.k===k?r.load.n:0),0)])):{};return JSON.stringify({...S,...raided,council:null,raid:null,s,wear:pack(wear),paved:pack(paved),followers:S.followers.map(f=>({...f,path:null,task:null,mindOf:null,held:false,fall:null,pose:'',book:0,inside:0,away:false,up:0,mind:f.brain().toJSON(),y:0})),pours:[]});}
  const pack=a=>{let o='';for(let i=0;i<a.length;i++)o+=String.fromCharCode(a[i]);return btoa(o);},unpack=(str,a)=>{const o=atob(str);for(let i=0;i<a.length;i++)a[i]=o.charCodeAt(i)||0;};
  function valid(d){return d&&d.version===VERSION&&Array.isArray(d.followers)&&Array.isArray(d.buildings)&&Array.isArray(d.trees)&&Number.isFinite(d.t)&&Number.isFinite(d.faith);}

  const W={S,rnd,between,pick,day,hour,now,emit,note,ctx,DAY,mine,love,fear,byId,building,building2,one,beds,cap,place,remove,person,freshName,die,ask,waiting,fact,open,blocked,holds,wear,foot,cost,KINDS,PILE,walk,walkTo,move,spot,raze,tough,win,raidOver,reachable:c=>!!near_[c]};
  const learn=()=>{learning=W.learning=root.ValleyLearning.create(W);for(const a of learning.ACTIONS)BOOK.set(a.id,a);W.devotion=devotion;society=W.society=root.ValleySociety.create(W);for(const a of society.ACTIONS)BOOK.set(a.id,a);};
  if(valid(saved)){const {s:rs,wear:w,paved:p,...rest}=saved;Object.assign(S,rest);s=rs>>>0||7;unpack(w,wear);unpack(p,paved);S.followers=S.followers.slice(0,80);folk=W.folk=Folk.create(W);learn();works=W.works=Works.create(W);raid=root.ValleyRaid.create(W);for(const a of raid.ACTIONS)BOOK.set(a.id,a);for(const f of S.followers)enlist(f);for(const f of S.followers)folk.settle(f);
   // a save from before villagers had lives and buildings had tiers: what was paid for stays paid for
   for(const b of [...S.buildings,...S.farms]){b.tier??=1;if(!b.done&&b.kind!=='shrine'&&b.kind!=='temple'&&b.woodIn===undefined)b.woodIn=COST[b.kind]?.wood||0;}S.council=null;S.raid=null;survey();reblock();}
  else{survey();folk=W.folk=Folk.create(W);learn();works=W.works=Works.create(W);raid=root.ValleyRaid.create(W);for(const a of raid.ACTIONS)BOOK.set(a.id,a);
   for(const [x,z,size,k] of L.trees())S.trees.push({x,z,s:size,k,grow:1,burn:0});
   const h=place('hut',-11,3);h.done=true;h.work=COST.hut.work;const q=place('farm',14,4);q.done=true;q.grow=.34;q.wet=.34;
   for(let i=0;i<4;i++){const [x,z]=spot(0,8,3,6);person(x,z,{love0:between(42,54)});}S.last.arrive=34;homes();
   {const four=mine();for(const a of four)for(const b of four)if(a.id<b.id)folk.bond(a,b,between(4,34));for(const f of four)folk.remember(f,'We stopped here because the river was clean, and because we were tired.',4);}
   note('Four people have stopped at a fire, and one of them has said your name.','big');
  }
  return {get society(){return society;},state:S,events,tick,keep,cast,pour,can,knows,grab,carry,drop,save,hour,day,mine,quiet,love,fear,devotion,threshold,avg,wear,paved,beds,needs,byId,building,one,COST,
   folk,works,learning,books:l=>learning.shelf(l),doing,thoughts,praise,reply,refuse,cap,foot,rec,costOf,short,building2,wake(v){outside=!!v;if(!v)for(const id of [...asks.keys()])refuse(id);},battle,suffer,plunder,setWar(levels){S.war=levels?{...levels}:null;},raid:()=>raid,raidNow,raider:id=>S.raid&&raid.find(id),get minds(){return outside;},get council(){return S.council;},held:()=>held,focus:(x,z)=>{focus.x=x;focus.z=z;},consecrate,wound,person,minds:()=>mind.stats(),route:(a,b,c,d)=>L.route(a,b,c,d,cost,open),open,blocked,holds,_win:win,_leave:leave,_win:win};
 }
 root.ValleySim={create,POWERS,STAGES,COST,PEOPLE,PRAYERS,NAMES,DAY,VERSION};
})(typeof window!=='undefined'?window:globalThis);
