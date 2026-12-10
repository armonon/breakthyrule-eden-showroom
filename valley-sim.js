'use strict';
// Thy Valley: the simulation (valley.html). Followers (npc-brain.js), their work and buildings, faith earned through love
// or fear, the powers, the rival god and the arc from the first fire to the temple. Pure logic on valley-land.js: no
// THREE, no DOM, no clock, no Math.random; the same seed and the same casts give the same valley (tools/valley/sim-test.mjs).
//
//   const sim = ValleySim.create({seed, saved});  sim.tick(dt);  sim.cast('lightning', x, z);  sim.pour('rain', x, z, dt);
//   sim.grab(id) / sim.carry(x, y, z) / sim.drop(vx, vz);  sim.events (drained by the view each frame);  sim.save()
//
// Love and fear: both feed faith when someone prays. Love is slow, lasts, brings travellers and festivals, and loved people
// work faster. Fear pays at once and prays longer, but it stops work, keeps travellers away, fades within a day and leaves
// a grudge that eats love. Whoever has little of either drifts at dusk to the Quiet One, the god of the ignored.
(function(root){
 const L=root.ValleyLand,Brain=root.NpcBrain;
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
 const COST={hut:{wood:8,work:42},farm:{wood:2,work:22},shrine:{wood:6,stone:8,work:80},temple:{wood:24,stone:44,work:330}};
 const NAMES='Ona Teo Mira Sol Adan Neri Yara Ilo Cass Bram Suri Odo Lia Pell Ruta Enzo Hana Tam Vesna Koa Ines Juno Rafi Dara Milo Zia Oren Nell Iko Bea Sami Alma Rune Tova Kit Noor Dov Wren Lio Esme Arlo Maya Finn Orla Beno Ada Remy Lux'.split(' ');
 const PEOPLE=['harbor','garden','midnight','sunset','boulevard','marina','coast','riviera'];
 const SCHEDULE=[[0,'sleep'],[6,'eat'],[7,'work'],[12,'eat'],[13,'work'],[17,'pray'],[19,'social'],[22,'sleep']];
 const PRAYERS={rain:'Rain for the field',food:'We are hungry',heal:'Heal the sick',sign:'Show us you are there',light:'Drive off the grey mist'};

 function create({seed=7,saved=null}={}){
  let s=(seed>>>0)||7;const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;},pick=a=>a[Math.floor(rnd()*a.length)],between=(a,b)=>a+(b-a)*rnd();
  const {open}=L.grid(),CELLS=L.N*L.N,blocked=new Uint8Array(CELLS),wear=new Uint8Array(CELLS),paved=new Uint8Array(CELLS);
  const events=[],emit=(type,data={})=>{events.push({type,...data});};
  const S={version:VERSION,seed,t:0,faith:34,cap:100,stage:0,food:26,wood:12,stone:0,nextId:1,followers:[],buildings:[],farms:[],trees:[],graves:[],mists:[],fires:[],pours:[],clouds:[],prayers:[],
   rival:{power:12,asleep:0,known:false},weather:{kind:'clear',wet:0},last:{day:0,arrive:0,festival:0},totals:{casts:0,love:0,fear:0,saved:0,lost:0,dead:0,arrived:0},temple:null,learned:{},over:null,won:false,festival:0,testament:[]};
  const brains=new Map(),mind=Brain.group({near:34,far:75,budget:8});
  let focus={x:0,z:8},held=null,step=0;
  const now=()=>S.t,hour=()=>(S.t/DAY*24+6.5)%24,day=()=>Math.floor((S.t/DAY*24+6.5)/24)+1;
  const ctx={get hour(){return hour();},hoursPerSecond:HPS};
  const mine=()=>S.followers.filter(f=>f.god==='you'),quiet=()=>S.followers.filter(f=>f.god==='quiet');
  const love=f=>f.brain().feelings.love,fear=f=>f.brain().feelings.fear;
  const note=(text,tone='')=>{S.testament.push({d:day(),h:Math.floor(hour()),text,tone});if(S.testament.length>60)S.testament.shift();emit('note',{text,tone});};
  const byId=id=>S.followers.find(f=>f.id===id),building=id=>S.buildings.find(b=>b.id===id),one=kind=>S.buildings.find(b=>b.kind===kind&&b.done);
  const height=(x,z)=>L.height(x,z);
  const FOOT={hut:3,shrine:3.2,temple:10.6,farm:0};
  function reblock(){blocked.fill(0);for(const b of S.buildings){const r=FOOT[b.kind];if(!r)continue;for(let z=b.z-r;z<=b.z+r;z+=1)for(let x=b.x-r;x<=b.x+r;x+=1){if(dist(x,z,b.x,b.z)>r)continue;const c=L.index(x,z);if(c>=0)blocked[c]=1;}}}
  const cost=c=>blocked[c]?Infinity:paved[c]?.55:wear[c]>90?.7:wear[c]>35?.85:1;
  // Feelings as one measure: how strongly someone holds to you.
  const devotion=f=>love(f)+fear(f)*.6;

  // ------------------------------------------------------------------ moving
  function walk(f,x,z,run=false){const p=L.route(f.x,f.z,x,z,cost);if(!p)return false;f.path=p;f.run=run;return true;}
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
  function job(b){
   const f=b.f,jobs=[],near=(x,z)=>-dist(f.x,f.z,x,z)*.012,wanted=f.duty&&f.duty.until>now()?f.duty:null;
   const fire=S.fires.find(q=>q.kind!=='tree');if(fire)jobs.push({kind:'douse',x:fire.x,z:fire.z,id:fire.id,v:3});
   for(const q of S.buildings){const crew=mine().filter(o=>o!==f&&o.task?.id===q.id).length;
    if(!q.done&&ready(q))jobs.push({kind:'build',id:q.id,x:q.x,z:q.z,v:1.5-crew*(q.kind==='temple'?.07:.3)+near(q.x,q.z)});
    else if(q.done&&q.hp<90)jobs.push({kind:'mend',id:q.id,x:q.x,z:q.z,v:1.25-crew*.5+near(q.x,q.z)});}
   for(const q of S.farms){const crew=mine().filter(o=>o!==f&&o.task?.id===q.id).length;
    if(!q.done){jobs.push({kind:'build',id:q.id,x:q.x,z:q.z,v:1.45-crew*.4+near(q.x,q.z)});continue;}
    if(q.grow>=1)jobs.push({kind:'harvest',id:q.id,x:q.x,z:q.z,v:1.9-crew*.6+near(q.x,q.z)});
    else jobs.push({kind:'tend',id:q.id,x:q.x,z:q.z,v:(S.food<mine().length*3?1.15:.7)-crew*.6+near(q.x,q.z)});}
   const lack=needs();
   const chop=mine().filter(o=>o!==f&&o.task?.kind==='chop').length,quarry=mine().filter(o=>o!==f&&o.task?.kind==='quarry').length,gather=mine().filter(o=>o!==f&&o.task?.kind==='forage').length;
   const tree=lack.wood>0||S.wood<10?nearestTree(f.x,f.z):null;if(tree)jobs.push({kind:'chop',tree:S.trees.indexOf(tree),x:tree.x,z:tree.z,v:(lack.wood>0?1.35:.55)-chop*.32});
   if(lack.stone>0)jobs.push({kind:'quarry',x:L.QUARRY.x,z:L.QUARRY.z,v:1.4-quarry*.22});
   if(S.food<mine().length*4)jobs.push({kind:'forage',x:0,z:0,v:(S.food<mine().length*1.5?1.4:.6)-gather*.35});
   if(wanted)for(const j of jobs)if(j.kind===wanted.kind||j.id===wanted.id&&wanted.id)j.v+=2;
   jobs.sort((a,c)=>c.v-a.v);return jobs[0]||null;
  }
  const ready=q=>{const c=COST[q.kind];return q.kind!=='temple'&&q.kind!=='shrine'||q.work/c.work<=Math.min((q.woodIn||0)/(c.wood||1),(q.stoneIn||0)/(c.stone||1))+.001;};
  function needs(){let wood=0,stone=0;for(const q of S.buildings){if(q.done)continue;const c=COST[q.kind];wood+=(c.wood||0)-(q.woodIn||0);stone+=(c.stone||0)-(q.stoneIn||0);}return {wood:wood-S.wood,stone:stone-S.stone};}
  const nearestTree=(x,z)=>{let best=null,bd=1e9;for(const t of S.trees){if(t.grow<.7||t.burn)continue;const d=dist(x,z,t.x,t.z)+dist(0,8,t.x,t.z)*.5;if(d<bd&&!S.followers.some(f=>f.task?.kind==='chop'&&S.trees[f.task.tree]===t)){bd=d;best=t;}}return best;};
  const workRate=f=>(love(f)>60?1.25:1)*(fear(f)>55?.6:1)*(f.sick>0?.3:1)*(S.temple==='mercy'?1.1:1);
  const ACTIONS=[
   {id:'sleep',block:'sleep',need:'energy',keep:1.6,can:b=>you(b)&&b.needs.energy>12,
    start(b){const f=b.f,h=building(f.home);const ok=h?.done?walk(f,h.x+Math.sin(h.yaw)*3.4,h.z+Math.cos(h.yaw)*3.4):walk(f,...hearthSpot(3,6));b.data.home=h?.done?h.id:0;return ok;},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;if(b.data.home){const h=building(b.data.home);if(!h)return 'fail';f.inside=h.id;}else f.pose='sit';
     b.satisfy('energy',dt*(b.data.home?1.75:1.1));if(b.needs.energy<=0&&(c.hour>5.6&&c.hour<20))return 'done';},
    stop(b){b.f.inside=0;b.f.pose='';}},
   {id:'eat',block:'eat',need:'hunger',can:b=>you(b)&&b.needs.hunger>22&&S.food>=1,
    start(b){const p=hearthSpot(2.2,5);return walk(b.f,...p);},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;f.pose='sit';face(f,L.HEARTH.x,L.HEARTH.z);b.data.t=(b.data.t||0)+dt;if(b.data.t<6)return;if(S.food<1)return 'fail';S.food--;b.satisfy('hunger',70);return 'done';},stop(b){b.f.pose='';}},
   {id:'work',block:'work',base:.12,can:b=>you(b)&&b.f.sick<=0,
    start(b){const f=b.f,j=job(b);if(!j)return false;f.task=j;b.data.t=0;let p;
     if(j.kind==='forage'){p=spot(between(-26,6),between(34,52),0,6);}else if(j.kind==='tend'||j.kind==='harvest')p=[j.x+between(-2.6,2.6),j.z+between(-2,2)];
     else if(j.kind==='chop'){const a=rnd()*6.28;p=[j.x+Math.cos(a)*1.3,j.z+Math.sin(a)*1.3];}else if(j.kind==='quarry')p=spot(j.x,j.z,.5,3.5);
     else{const r=(FOOT[building(j.id)?.kind]||2)+1.1,a=rnd()*6.28;p=[j.x+Math.cos(a)*r,j.z+Math.sin(a)*r];if(j.kind==='build'&&building(j.id)?.kind==='farm')p=[j.x+between(-2,2),j.z+between(-2,2)];}
     return walk(f,...p,j.kind==='douse');},
    step(b,c,dt){const f=b.f,j=f.task;if(!j)return 'fail';if(!arrived(f))return;const w=dt*workRate(f);b.data.t+=w;f.pose='work';
     if(j.kind==='tend'){const q=building2(j.id);if(!q)return 'fail';q.care=Math.min(1,q.care+w*.03);if(b.data.t>14)return 'done';return;}
     if(j.kind==='harvest'){const q=building2(j.id);if(!q||q.grow<1)return 'done';if(b.data.t>7){const n=Math.round((q.bless>now()?26:15)*q.health);S.food+=n;q.grow=0;q.care=0;q.health=Math.min(1,q.health+.3);emit('harvest',{x:q.x,z:q.z,n});f.carry='grain';return 'done';}return;}
     if(j.kind==='forage'){if(b.data.t>13){S.food+=3;emit('gain',{x:f.x,z:f.z,text:'+3 food'});return 'done';}return;}
     face(f,j.x,j.z);
     if(j.kind==='chop'){const t=S.trees[j.tree];if(!t||t.grow<.7)return 'fail';if(b.data.t>10){t.grow=.12;S.wood+=5;emit('fell',{x:t.x,z:t.z,tree:j.tree});return 'done';}return;}
     if(j.kind==='quarry'){if(b.data.t>11){S.stone+=4;emit('gain',{x:f.x,z:f.z,text:'+4 stone'});return 'done';}return;}
     if(j.kind==='douse'){const q=S.fires.find(o=>o.id===j.id);if(!q)return 'done';q.left-=w*1.6;return;}
     const q=building2(j.id);if(!q)return 'fail';
     if(j.kind==='mend'){q.hp=Math.min(100,q.hp+w*3);if(q.hp>=100){return 'done';}return;}
     if(j.kind==='build'){if(q.done)return 'done';supply(q);if(!ready(q))return 'fail';q.work+=w;if(q.work>=COST[q.kind].work)finish(q);if(b.data.t>20)return 'done';return;}
     return 'fail';},
    stop(b,c,why){b.f.task=null;b.f.pose='';if(b.f.duty&&b.f.duty.until<now())b.f.duty=null;}},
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
      if(o&&rnd()<dt*.05){const d=(o.brain().feelings.love-b.feelings.love)*.12;b.feel('love',d);}}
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
  const building2=id=>S.farms.find(q=>q.id===id)||building(id);
  const quietSpot=()=>spot(L.QUIET.x,L.QUIET.z,3.2,5.5+quiet().length*.25);
  const threshold=()=>S.rival.asleep>now()?-1:11+Math.min(30,S.rival.power*.32);

  function enlist(f){
   Object.defineProperty(f,'brain',{value:()=>brains.get(f.id),enumerable:false,configurable:true});
   const b=Brain.create({id:f.id,seed:seed*31+f.id*977,needs:{hunger:{rate:5.4,start:between(10,30)},energy:{rate:4.6,start:8}},schedule:SCHEDULE,actions:BOOK,offset:between(-.6,.6),
    feelings:{love:{decay:.3,rest:0,start:f.love0??46},fear:{decay:2.3,rest:0,start:f.fear0??6}},state:f.mind||null});
   // the more someone already loves you, the less one more kindness adds
   const feel=b.feel;b.feel=(k,d)=>feel(k,k==='love'&&d>0?d*Math.max(.12,1.15-b.feelings.love/100):d);
   delete f.mind;delete f.love0;delete f.fear0;b.f=f;brains.set(f.id,b);mind.add(b,()=>dist(f.x,f.z,focus.x,focus.z));return b;
  }
  function person(x,z,{love0=46,fear0=6}={}){
   const id=S.nextId++,used=new Set(S.followers.map(f=>f.name)),name=NAMES.find((n,i)=>!used.has(NAMES[(i+id*7)%NAMES.length]))?NAMES.map((n,i)=>NAMES[(i+id*7)%NAMES.length]).find(n=>!used.has(n)):'Pilgrim '+id;
   const f={id,name,body:(id-1)%PEOPLE.length,tint:Math.floor(rnd()*6),x,z,y:0,yaw:rnd()*6.28,pose:'',path:null,run:false,task:null,god:'you',health:100,sick:0,home:0,inside:0,drift:false,rested:0,held:false,fall:null,pace:between(.92,1.1),love0,fear0,seen:now(),grudge:0};
   S.followers.push(f);enlist(f);return f;
  }
  function faith(n,how){if(n<=0)return;S.faith=Math.min(S.cap,S.faith+n);S.totals[how==='fear'?'fear':'love']+=n;}

  // ------------------------------------------------------------------ the village plans and builds for itself
  function place(kind,x,z,extra={}){
   const b={id:S.nextId++,kind,x,z,yaw:Math.atan2(L.HEARTH.x-x,L.HEARTH.z-z),work:0,done:false,hp:100,...extra};
   if(kind==='farm'){Object.assign(b,{yaw:0,wet:.62,grow:0,care:0,health:1,bless:0,blight:0});S.farms.push(b);}else{if(kind!=='hut')b.yaw=0;S.buildings.push(b);reblock();}
   emit('site',{id:b.id});return b;
  }
  function supply(q){const c=COST[q.kind];if(q.kind==='hut'||q.kind==='farm')return;const w=Math.min(S.wood,(c.wood||0)-(q.woodIn||0)),st=Math.min(S.stone,(c.stone||0)-(q.stoneIn||0));S.wood-=w;S.stone-=st;q.woodIn=(q.woodIn||0)+w;q.stoneIn=(q.stoneIn||0)+st;}
  function finish(q){q.done=true;q.hp=100;emit('built',{id:q.id,kind:q.kind,x:q.x,z:q.z});
   if(q.kind==='hut')note('A hut stands finished.');if(q.kind==='farm')note('New ground is broken for a field.');
   if(q.kind==='shrine'){S.cap=160;note('The shrine is raised. Prayers carry further now.','love');for(const f of mine())f.brain().feel('love',6);}
   if(q.kind==='temple'){q.waiting=true;note('The temple waits for its god. Consecrate it with a Miracle, or with Lightning.','big');emit('consecrate',{x:q.x,z:q.z});}}
  const beds=()=>S.buildings.filter(b=>b.kind==='hut'&&b.done).length*3;
  function plan(){
   const n=mine().length,open1=S.buildings.filter(b=>!b.done).length+S.farms.filter(b=>!b.done).length,huts=S.buildings.filter(b=>b.kind==='hut').length,farms=S.farms.length;
   for(const q of S.buildings)if(!q.done)supply(q);
   const free=(kind,list)=>list.find(([x,z])=>!list2(kind).some(b=>dist(b.x,b.z,x,z)<3)),list2=kind=>kind==='farm'?S.farms:S.buildings;
   if(!S.buildings.some(b=>b.kind==='shrine')&&n>=6&&huts>=2){place('shrine',L.SHRINE.x,L.SHRINE.z);note('They have begun a shrine to you.','love');return;}
   if(one('shrine')&&!S.buildings.some(b=>b.kind==='temple')&&n>=12){place('temple',L.TEMPLE.x,L.TEMPLE.z);note('They dream larger: foundations for a temple on the hill.','big');return;}
   if(open1>=(n>9?3:2))return;
   if(farms<Math.min(L.PLOTS.farm.length,Math.ceil(n/3.2))&&S.wood>=COST.farm.wood){const p=free('farm',L.PLOTS.farm);if(p){S.wood-=COST.farm.wood;place('farm',...p);return;}}
   if(beds()<=n&&huts<L.PLOTS.hut.length&&S.buildings.filter(b=>b.kind==='hut'&&!b.done).length<2&&S.wood>=COST.hut.wood){const p=free('hut',L.PLOTS.hut);if(p){S.wood-=COST.hut.wood;place('hut',...p);}}
  }
  // After the temple the most-walked paths are paved, a few cells a day's hour.
  function pave(){if(S.stage<4)return;let best=-1,bv=70;for(let c=0;c<CELLS;c++){if(paved[c]||!open[c]||blocked[c]||wear[c]<=bv)continue;const [x,z]=L.centre(c);if(Math.hypot(x,z-2)>46)continue;bv=wear[c];best=c;}if(best>=0){paved[best]=1;emit('road',{cell:best});}}

  // ------------------------------------------------------------------ growth of the village and its stages
  function stages(){
   const n=mine().length,q=S.buildings,st=one('temple')&&S.temple?4:q.some(b=>b.kind==='temple')?3:one('shrine')?2:n>=6&&q.filter(b=>b.kind==='hut'&&b.done).length>=2?1:0;
   if(st>S.stage){S.stage=st;emit('stage',{stage:st,name:STAGES[st],powers:Object.keys(POWERS).filter(k=>POWERS[k].stage===st)});}
  }
  function welcome(){
   const h=hour();if(!(h>7&&h<18)||now()<S.last.arrive)return;const n=mine().length;if(n>=48)return;
   const warm=avg('love'),grim=avg('fear'),room=beds()+3-n;if(room<=0||S.food<n*.8){S.last.arrive=now()+12;return;}
   S.last.arrive=now()+between(32,50)*(n>18?1.8:1)*(grim>40?2.4:1)*(S.temple==='mercy'?.7:S.temple==='dread'?1.25:1)/(warm>58?1.5:1);
   if(n>0&&warm<22&&grim<30)return;
   const k=warm>62&&room>2&&n>6?2:1;for(let i=0;i<k;i++){const f=person(L.PASS.x+between(-2,2),L.PASS.z+between(-2,2),{love0:between(38,50),fear0:grim*.3});f.newcomer=true;S.totals.arrived++;emit('arrive',{id:f.id,x:f.x,z:f.z});note(f.name+' came over the pass to see if the stories are true.');}
  }
  const avg=k=>{const m=mine();return m.length?m.reduce((a,f)=>a+f.brain().feelings[k],0)/m.length:0;};
  function homes(){const full=new Map();for(const f of mine()){const h=building(f.home);if(!h?.done){f.home=0;continue;}full.set(h.id,(full.get(h.id)||0)+1);}
   for(const f of mine())if(!f.home){const h=S.buildings.find(b=>b.kind==='hut'&&b.done&&(full.get(b.id)||0)<3);if(h){f.home=h.id;full.set(h.id,(full.get(h.id)||0)+1);}}}

  // ------------------------------------------------------------------ prayers: what they ask, and whether you answered
  function ask(kind,x,z,extra={}){if(S.prayers.length>=3||S.prayers.some(p=>p.kind===kind&&dist(p.x,p.z,x,z)<8))return;
   const who=mine().filter(f=>!f.inside&&!f.drift).sort((a,b)=>dist(a.x,a.z,x,z)-dist(b.x,b.z,x,z))[0];if(!who)return;
   const p={id:S.nextId++,kind,x,z,who:who.id,until:now()+DAY*.5,...extra};S.prayers.push(p);emit('prayer',{...p,name:who.name,text:PRAYERS[kind]});}
  function answer(kind,x,z,r,power){for(const p of [...S.prayers]){const f=byId(p.who),near=dist(p.x,p.z,x,z)<r+5||f&&dist(f.x,f.z,x,z)<r+5;if(!near||p.kind!==kind&&p.kind!=='sign')continue;
    S.prayers.splice(S.prayers.indexOf(p),1);S.totals.saved++;const grim=power==='lightning'||power==='quake'||power==='plague';
    for(const q of mine())if(q.id===p.who||dist(q.x,q.z,x,z)<26)q.brain().feel(grim?'fear':'love',q.id===p.who?22:9);
    faith(grim?8:10,grim?'fear':'love');emit('answered',{id:p.id,x,z,grim,kind:p.kind});note((f?.name||'They')+' prayed, and you answered.',grim?'fear':'love');}}
  function petitions(){
   for(const p of [...S.prayers])if(p.until<now()){S.prayers.splice(S.prayers.indexOf(p),1);const f=byId(p.who);if(f)f.brain().feel('love',-9);for(const q of mine())q.brain().feel('love',-3);note('A prayer went unanswered: '+PRAYERS[p.kind].toLowerCase()+'.','cold');emit('ignored',{id:p.id});}
   const dry=S.farms.find(q=>q.done&&q.wet<.24&&q.grow<1);if(dry)ask('rain',dry.x,dry.z,{farm:dry.id});
   const mist=S.mists[0];if(mist)ask('light',mist.x,mist.z);
   const ill=mine().find(f=>f.sick>0);if(ill&&S.stage>=2)ask('heal',ill.x,ill.z);
   if(S.food<mine().length*.6){const q=S.farms.find(o=>o.done);if(q)ask('food',q.x,q.z);}
   const cold=mine().find(f=>now()-f.seen>DAY*.9&&devotion(f)<threshold()+18);if(cold)ask('sign',cold.x,cold.z);
  }

  // ------------------------------------------------------------------ the Quiet One
  function leave(f){f.god='quiet';f.drift=false;f.home=0;f.duty=null;S.totals.lost++;S.rival.known=true;emit('lost',{id:f.id,x:f.x,z:f.z});note(f.name+' has gone to the Quiet One.','cold');}
  function win(f,l=34,fr=0){if(f.god!=='quiet')return;f.god='you';f.drift=false;const b=f.brain();b.feelings.love=Math.max(b.feelings.love,l);b.feel('fear',fr);f.seen=now();if(!b.held())b.think(ctx);emit('won',{id:f.id,x:f.x,z:f.z});note(f.name+' comes back to you.','love');}
  function rival(dt){
   const R=S.rival,q=quiet();
   if(R.asleep>now())return;if(R.asleep){R.asleep=0;R.power=14;note('In the hollow, the Quiet One opens its eye again.','cold');}
   R.power=clamp(R.power+dt/DAY*(day()>1?7+q.length*1.5:0));
   const h=hour();
   // at dusk those who hold to you least set out for the hollow, one or two an evening
   if(day()>=2&&h>19.5&&h<21&&S.last.lure!==day()){S.last.lure=day();const weak=mine().filter(f=>!f.held&&f.sick<=0&&devotion(f)<threshold()).sort((a,b)=>devotion(a)-devotion(b)).slice(0,1+Math.floor(R.power/34));
    if(day()<5&&mine().length-weak.length<1)weak.pop();
    for(const f of weak){f.drift=true;f.brain().think(ctx);emit('drift',{id:f.id,x:f.x,z:f.z});note(f.name+' feels forgotten, and is walking to the hollow.','cold');}}
   // at night a grey mist creeps into a field or over a hut
   if(day()>=2&&h>0&&h<4&&S.last.mist!==day()&&R.power>16){S.last.mist=day();const t=pick([...S.farms.filter(o=>o.done&&o.bless<now()),...S.buildings.filter(o=>o.kind==='hut'&&o.done)]);if(t){S.mists.push({id:S.nextId++,x:t.x,z:t.z,r:6+R.power*.04,left:DAY*.7});R.known=true;emit('mist',{x:t.x,z:t.z});note('A grey mist has come up from the hollow.','cold');}}
   for(const m of [...S.mists]){m.left-=dt;if(m.left<=0){S.mists.splice(S.mists.indexOf(m),1);continue;}
    for(const o of S.farms)if(dist(o.x,o.z,m.x,m.z)<m.r&&o.bless<now()){o.wet=Math.max(0,o.wet-dt*.004);o.health=Math.max(.3,o.health-dt*.0018);}
    for(const f of mine())if(dist(f.x,f.z,m.x,m.z)<m.r)f.brain().feel('love',-dt*.22);}
  }
  function wound(n,x=L.QUIET.x,z=L.QUIET.z){const R=S.rival;if(R.asleep>now())return;R.power=clamp(R.power-n);emit('wound',{n,x,z});if(R.power<=0){R.asleep=now()+DAY*2;S.mists.length=0;note('The Quiet One falls silent. Its flock blinks in the light.','big');for(const f of quiet())win(f,30,0);emit('asleep');}}

  // ------------------------------------------------------------------ harm
  function burn(kind,o,x,z){if(S.fires.some(q=>q.ref===o.id&&q.kind===kind))return;if(S.fires.length<10)S.fires.push({id:S.nextId++,kind,ref:o.id??S.trees.indexOf(o),x,z,left:kind==='tree'?16:30});emit('fire',{x,z});}
  function hurt(f,n,how){f.health-=n;if(f.health<=0)die(f,how);}
  function die(f,how){const i=S.followers.indexOf(f);if(i<0)return;if(held===f)held=null;S.followers.splice(i,1);mind.remove(brains.get(f.id));S.totals.dead++;S.graves.push({x:f.x,z:f.z,name:f.name,body:f.body,tint:f.tint,t:now(),how});if(S.graves.length>24)S.graves.shift();
   emit('die',{id:f.id,x:f.x,z:f.z,body:f.body,tint:f.tint,yaw:f.yaw,name:f.name});note(f.name+' is dead: '+how+'.','cold');
   let k=0;for(const o of mine()){if(dist(o.x,o.z,f.x,f.z)>22)continue;o.brain().feel('love',-7);if(k++<3&&how!=='struck by lightning')o.brain().react('mourn',{for:14,power:2,x:f.x,z:f.z},ctx);}brains.delete(f.id);}
  function raze(b,n){b.hp-=n;emit('shake',{id:b.id});if(b.hp<=0){if(b.kind==='temple'||b.kind==='shrine'){b.hp=12;return;}S.buildings.splice(S.buildings.indexOf(b),1);for(const f of S.followers)if(f.home===b.id){f.home=0;f.inside=0;}reblock();emit('razed',{id:b.id,x:b.x,z:b.z});note('A hut has fallen.','cold');}}
  const witnesses=(x,z,r)=>S.followers.filter(f=>!f.inside&&!f.held&&dist(f.x,f.z,x,z)<r);
  const touch=f=>{f.seen=now();};

  // ------------------------------------------------------------------ the powers
  const knows=id=>S.stage>=POWERS[id].stage||!!S.learned[id];
  function can(id){const p=POWERS[id];return !p?'unknown':!knows(id)?'locked':S.faith<p.cost?'faith':null;}
  // Rain and sun are poured for as long as you hold: dt seconds of it at (x,z).
  function pour(id,x,z,dt){
   const p=POWERS[id];if(!p?.pour)return {ok:false,why:'unknown'};const c=p.cost*dt;if(S.faith<c)return {ok:false,why:'faith'};S.faith-=c;
   let q=S.pours.find(o=>o.id===id);if(!q){q={id,x,z,t:0,fresh:true,first:now()};S.pours.push(q);S.totals.casts++;S.learned['used_'+id]=(S.learned['used_'+id]||0)+1;emit('pour',{id,x,z});}
   q.x=x;q.z=z;q.hold=.35;return {ok:true};
  }
  function pouring(dt){for(const q of [...S.pours]){q.hold-=dt;q.t+=dt;if(q.hold<=0){S.pours.splice(S.pours.indexOf(q),1);emit('poured',{id:q.id});continue;}
    const r=POWERS[q.id].r,{x,z}=q;
    if(q.id==='rain'){
     for(const o of S.farms)if(dist(o.x,o.z,x,z)<r+2){const thirsty=o.wet<.45;o.wet=Math.min(1.25,o.wet+dt*.13);if(thirsty)q.kind=true;if(o.wet>1.08)o.health=Math.max(.35,o.health-dt*.03);if(o.wet>.45)answer('rain',x,z,r,'rain');}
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
   S.faith-=p.cost;S.totals.casts++;S.learned['used_'+id]=(S.learned['used_'+id]||0)+1;const r=p.r,out={ok:true,x,z,hit:[]},temple=one('temple');
   if(id==='growth'){
    for(const o of S.farms)if(o.done&&dist(o.x,o.z,x,z)<r+2){if(o.wet>.15){o.grow=Math.min(1,o.grow+.5);o.health=Math.min(1,o.health+.25);}else o.grow=Math.min(1,o.grow+.15);o.blight=0;out.hit.push(o.id);}
    let k=0;for(const t of S.trees)if(dist(t.x,t.z,x,z)<r&&!t.burn){t.grow=Math.min(1,t.grow+.6);t.s=Math.min(1.55,t.s+.08);k++;}
    for(let i=0;i<3&&S.trees.length<190&&!out.hit.length;i++){const [tx,tz]=spot(x,z,1,r*.8);if(!S.buildings.some(b=>dist(b.x,b.z,tx,tz)<6)&&dist(tx,tz,0,8)>11&&!S.trees.some(t=>dist(t.x,t.z,tx,tz)<2.6)&&L.height(tx,tz)>.7){S.trees.push({x:tx,z:tz,s:between(.7,1),k:rnd(),grow:.35,burn:0});k++;}}
    emit('growth',{x,z,r});for(const f of witnesses(x,z,r+12)){touch(f);f.brain().feel('love',8);f.brain().react('cheer',{for:between(2.5,4),power:1,x,z},ctx);}answer('food',x,z,r,id);
   }else if(id==='bless'){
    const o=S.farms.filter(q=>q.done).find(q=>dist(q.x,q.z,x,z)<r),h=S.buildings.find(q=>q.done&&q.kind==='hut'&&dist(q.x,q.z,x,z)<r);
    if(o){o.bless=now()+DAY*2;o.health=1;o.blight=0;o.wet=Math.max(o.wet,.5);out.hit.push(o.id);}else if(h){h.bless=now()+DAY*2;h.hp=100;for(const f of mine())if(f.home===h.id){f.brain().feel('love',14);f.health=100;touch(f);}out.hit.push(h.id);}
    for(const m of [...S.mists])if(dist(m.x,m.z,x,z)<r+3){S.mists.splice(S.mists.indexOf(m),1);emit('cleared',{x:m.x,z:m.z});answer('light',x,z,r,id);}
    emit('bless',{x,z,r});for(const f of witnesses(x,z,r+10)){touch(f);f.brain().feel('love',10);f.brain().feel('fear',-6);f.brain().react('gaze',{for:4,power:1,x,z},ctx);}answer('food',x,z,r,id);
   }else if(id==='lightning'){
    emit('lightning',{x,z});for(const t of S.trees)if(t.grow>.3&&dist(t.x,t.z,x,z)<r+1){ignite(t);break;}
    let blood=false;for(const f of [...S.followers])if(!f.inside&&dist(f.x,f.z,x,z)<1.5){if(f.god==='you')blood=true;out.hit.push(f.id);hurt(f,130,'struck by lightning');}
    for(const b of [...S.buildings])if(dist(b.x,b.z,x,z)<(FOOT[b.kind]||2)+.8){if(b===temple&&b.waiting){consecrate('dread');continue;}raze(b,b.kind==='temple'?14:44);if(b.kind==='hut')burn('hut',b,b.x,b.z);blood=true;}
    for(const o of S.farms)if(dist(o.x,o.z,x,z)<4){o.health=Math.max(.3,o.health-.35);}
    const there=dist(L.QUIET.x,L.QUIET.z,x,z)<7;if(there)wound(15);
    const seen=witnesses(x,z,34);for(const f of seen){touch(f);const d=dist(f.x,f.z,x,z),b=f.brain();if(there&&f.god==='you'){b.feel('love',3);b.feel('fear',10);b.react('gaze',{for:4,power:2,x,z},ctx);}
     else{b.feel('fear',clamp(34-d*.6,8,34));b.feel('love',blood?-11:-3);b.react(d<15?'flee':'cower',{for:between(4,7),power:3,x,z},ctx);if(f.drift&&b.feelings.fear>22)f.drift=false;if(f.god==='quiet'&&rnd()<.42)win(f,14,26);}}
    faith(seen.length*1.3,'fear');answer('sign',x,z,12,id);
   }else if(id==='miracle'){
    emit('miracle',{x,z,r});for(const f of S.followers){const d=dist(f.x,f.z,x,z);if(d<r){touch(f);if(f.sick>0)f.sick=0;f.health=100;f.brain().feel('love',26);f.brain().feel('fear',-22);f.drift=false;if(f.god==='quiet')win(f,52);if(!f.inside&&!f.held)f.brain().react('cheer',{for:between(5,8),power:4,x,z,dance:rnd()<.5},ctx);}else if(d<40&&f.god==='you'){touch(f);f.brain().feel('love',9);f.brain().react('gaze',{for:4,power:1,x,z},ctx);}}
    for(const b of S.buildings)if(dist(b.x,b.z,x,z)<r+3){b.hp=100;if(b.waiting)consecrate('mercy');}for(const f of [...S.fires])if(dist(f.x,f.z,x,z)<r)f.left=0;
    for(const m of [...S.mists])if(dist(m.x,m.z,x,z)<r+m.r){S.mists.splice(S.mists.indexOf(m),1);emit('cleared',{x:m.x,z:m.z});}
    for(const o of S.farms)if(dist(o.x,o.z,x,z)<r){o.health=1;o.blight=0;}
    const g=[...S.graves].reverse().find(o=>dist(o.x,o.z,x,z)<r&&now()-o.t<DAY*.5);if(g){S.graves.splice(S.graves.indexOf(g),1);const f=person(g.x,g.z,{love0:95,fear0:20});f.name=g.name;f.body=g.body;f.tint=g.tint;f.brain().react('gaze',{for:5,power:5,x,z:z+1},ctx);emit('risen',{id:f.id,x:g.x,z:g.z});note(g.name+' was dead, and stands.','big');for(const o of witnesses(g.x,g.z,30))o.brain().feel('love',15);}
    if(dist(L.QUIET.x,L.QUIET.z,x,z)<r)wound(16);for(const k of ['heal','light','food'])answer(k,x,z,r,id);
   }else if(id==='quake'){
    emit('quake',{x,z,r});for(const b of [...S.buildings]){const d=dist(b.x,b.z,x,z);if(d<r+2)raze(b,(1-d/(r+3))*(b.kind==='temple'?38:72)+8);}
    for(const f of [...S.followers]){const d=dist(f.x,f.z,x,z);if(d>44||f.held)continue;touch(f);const b=f.brain();if(f.inside&&d<r){f.inside=0;}b.feel('fear',d<r?38:18);b.feel('love',d<r?-13:-4);if(d<r){hurt(f,between(8,26),'the earth opened');if(S.followers.includes(f))b.react(rnd()<.4?'lie':'flee',{for:between(4,8),power:4,x,z},ctx);}else b.react('cower',{for:5,power:3},ctx);if(f.god==='quiet'&&d<r&&rnd()<.35&&S.followers.includes(f))win(f,10,30);}
    for(const t of S.trees)if(dist(t.x,t.z,x,z)<r*.7&&rnd()<.35)t.grow=Math.min(t.grow,.2);
    const hill=L.height(x,z)>6||dist(x,z,L.QUARRY.x,L.QUARRY.z)<14;if(hill){S.stone+=16;emit('gain',{x,z,text:'+16 stone'});note('The hill split, and gave up its stone.');out.stone=16;}
    if(dist(L.QUIET.x,L.QUIET.z,x,z)<r)wound(24);faith(witnesses(x,z,44).length*1.5,'fear');answer('sign',x,z,14,id);
   }else if(id==='plague'){
    emit('plague',{x,z,r});for(const f of S.followers)if(dist(f.x,f.z,x,z)<r&&!f.held){f.sick=Math.max(f.sick,DAY*.7);touch(f);out.hit.push(f.id);f.brain().feel('love',f.god==='you'?-18:0);f.brain().feel('fear',24);if(!f.inside)f.brain().react('cower',{for:4,power:3},ctx);}
    for(const f of witnesses(x,z,28))if(!out.hit.includes(f.id)){f.brain().feel('fear',22);f.brain().feel('love',-5);touch(f);f.brain().react('flee',{for:5,power:2,x,z},ctx);}
    for(const o of S.farms)if(dist(o.x,o.z,x,z)<r+2&&o.bless<now()){o.blight=DAY*.8;o.health=Math.max(.3,o.health-.3);}
    if(dist(L.QUIET.x,L.QUIET.z,x,z)<r+3)wound(13);faith(witnesses(x,z,28).length*1.4,'fear');answer('sign',x,z,12,id);
   }
   return out;
  }
  function consecrate(how){const t=one('temple');if(!t?.waiting)return;t.waiting=false;S.temple=how;t.how=how;S.cap=300;S.faith=Math.min(S.cap,S.faith+80);S.won=true;stages();emit('temple',{how,x:t.x,z:t.z});
   note(how==='mercy'?'The temple is filled with light. They name it the House of Mercy.':'Fire falls on the temple and does not burn it. They name it the House of Dread.','big');for(const f of mine())f.brain().feel(how==='mercy'?'love':'fear',30);S.festival=how==='mercy'?DAY*.22:0;if(how==='mercy')emit('festival');}

  // ------------------------------------------------------------------ the hand
  function grab(id){const f=byId(id);if(!f||held)return false;if(f.inside)f.inside=0;f.brain().hold(true,ctx);f.held=true;f.path=null;f.task=null;f.pose='held';f.fall=null;held=f;f.y=height(f.x,f.z);touch(f);f.brain().feel('fear',love(f)>55?3:9);S.learned.used_hand=(S.learned.used_hand||0)+1;emit('grab',{id});return true;}
  function carry(x,y,z){if(!held)return;const r=Math.hypot(x,z),k=r>L.REACH+4?(L.REACH+4)/r:1;held.x=x*k;held.z=z*k;held.y=y;}
  // Let go: how it lands depends on height and throw (metres above ground, metres a second).
  function drop(vx=0,vz=0){const f=held;if(!f)return null;held=null;f.held=false;f.fall={vx,vz,vy:0,from:f.y-Math.max(0,height(f.x,f.z)),speed:Math.hypot(vx,vz)};f.pose='fall';emit('release',{id:f.id});return f.id;}
  function falling(f,dt){const q=f.fall;q.vy-=14*dt;f.x+=q.vx*dt;f.z+=q.vz*dt;f.y+=q.vy*dt;const r=Math.hypot(f.x,f.z);if(r>L.REACH+6){f.x*=.98;f.z*=.98;q.vx=q.vz=0;}
   const g=Math.max(L.WATER-.4,height(f.x,f.z));if(f.y>g)return;f.y=g;f.fall=null;f.pose='';const wet=height(f.x,f.z)<0,force=Math.max(0,-q.vy*.9+q.speed*.8-8.5),b=f.brain();b.hold(false);
   if(wet){emit('splash',{x:f.x,z:f.z});b.feel('fear',14);b.feel('love',-6);const c=L.nearest(f.x,f.z);if(c>=0){const [x,z]=L.centre(c);f.x=x;f.z=z;}f.brain().react('cower',{for:5,power:3},ctx);return landed(f,'water');}
   if(force>0){emit('thud',{x:f.x,z:f.z,force});b.feel('love',-12-force);b.feel('fear',12+force*2);for(const o of witnesses(f.x,f.z,22))if(o!==f){o.brain().feel('fear',9);o.brain().feel('love',-4);o.brain().react('gaze',{for:3,power:1,x:f.x,z:f.z},ctx);}
    hurt(f,force*9,'dropped from heaven');if(!S.followers.includes(f))return;b.react('lie',{for:4+force*.3,power:5},ctx);return landed(f,'hurt');}
   b.feel('love',3);landed(f,'gentle');}
  function landed(f,how){const b=f.brain(),x=f.x,z=f.z,off=L.index(x,z);if(off>=0&&(!open[off]||blocked[off])){const c=L.nearest(x,z,cost);if(c>=0){[f.x,f.z]=L.centre(c);}}
   let where='';const sh=one('shrine'),tp=one('temple');
   if(f.god==='quiet'){if(dist(x,z,0,2)<30||sh&&dist(x,z,sh.x,sh.z)<14){win(f,30,10);where='home';}else if(how==='gentle')b.think(ctx);emit('landed',{id:f.id,how,where});return;}
   if(f.drift&&how!=='hurt'&&dist(x,z,0,2)<34){f.drift=false;b.feel('love',14);where='home';}
   if(how==='gentle'){
    const farm=S.farms.find(q=>dist(q.x,q.z,x,z)<4.6),site=S.buildings.find(q=>!q.done&&dist(q.x,q.z,x,z)<(FOOT[q.kind]||3)+4),hut=S.buildings.find(q=>q.kind==='hut'&&q.done&&dist(q.x,q.z,x,z)<5),flock=quiet().filter(q=>dist(q.x,q.z,x,z)<9);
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

  // ------------------------------------------------------------------ the world goes on
  function farming(dt){const w=S.weather;for(const q of S.farms){if(!q.done)continue;const sunny=hour()>6&&hour()<19;
    q.wet=clamp(q.wet-dt/DAY*(w.kind==='dry'?.85:w.kind==='grey'?.1:.5)*(q.bless>now()?.5:1)+(w.kind==='grey'?dt/DAY*.35:0),0,1.25);
    if(q.blight>0)q.blight-=dt;
    const water=q.wet<.12?0:q.wet<.3?.45:q.wet>1.05?.5:1;
    if(q.wet<.08)q.health=Math.max(.3,q.health-dt/DAY*.8);else if(q.wet>.3&&q.wet<1&&q.blight<=0)q.health=Math.min(1,q.health+dt/DAY*.5);
    if(q.grow<1&&q.blight<=0)q.grow=Math.min(1,q.grow+dt/DAY*(sunny?1.25:.2)*water*(.55+.45*q.care)*(q.bless>now()?1.5:1));
    q.care=Math.max(0,q.care-dt/DAY*.8);}}
  function fires(dt){for(const q of [...S.fires]){q.left-=dt;if(q.kind==='hut'){const b=building(q.ref);if(b&&q.left>0)b.hp-=dt*1.1;if(b&&b.hp<=0)raze(b,1);if(!b)q.left=0;}if(q.left<=0)S.fires.splice(S.fires.indexOf(q),1);}
   for(const t of S.trees){if(t.burn>0){t.burn-=dt;if(t.burn<=0){t.burn=0;t.grow=.08;t.black=now();}}else if(t.grow<1)t.grow=Math.min(1,t.grow+dt/DAY*.22);}}
  function bodies(dt){const infected=S.followers.filter(f=>f.sick>0);
   for(const f of [...S.followers]){const b=f.brain();if(f.sick>0){f.sick-=dt;hurt(f,dt*.22*(f.god==='you'?1:1.3),'the sickness');if(!S.followers.includes(f))continue;}
    else if(infected.length&&!f.inside&&infected.some(o=>dist(o.x,o.z,f.x,f.z)<2)&&rnd()<dt*.012)f.sick=DAY*.55;
    else if(b.needs.hunger>96&&f.god==='you')hurt(f,dt*.32,'hunger');else f.health=Math.min(100,f.health+dt*.25);
    // a grudge: part of every fear that fades turns into lost love
    if(f.god==='you'){const now2=b.feelings.fear;if(f.fearWas>now2&&now2>2&&S.temple!=='dread')b.feel('love',-(f.fearWas-now2)*.3);f.fearWas=now2;b.feel('love',-dt/DAY*(b.feelings.love*.16+(now()-f.seen>DAY?9:0)));}
   }}
  function daily(){const d=day();if(d===S.last.day)return;S.last.day=d;const r=rnd();S.weather.kind=d===1?'clear':d===2?'dry':r<.26?'dry':r<.44?'grey':'clear';emit('day',{day:d,weather:S.weather.kind});
   if(d>1){const m=mine();if(S.stage>=2&&S.food>m.length*2.2&&avg('love')>52&&d-S.last.festival>=2){S.last.festival=d;S.festivalAt=d;}}}
  function festivals(dt){if(S.festival>0){S.festival-=dt;for(const f of mine())f.brain().feel('love',dt*.12);faith(dt*.12*(S.stage>=4?1.6:1),'love');if(S.festival<=0)emit('festivalEnd');}
   else if(S.festivalAt===day()&&hour()>18.6&&hour()<21){S.festivalAt=0;S.festival=DAY*.15;S.food=Math.max(0,S.food-Math.ceil(mine().length*.5));emit('festival');note('They are holding a feast in your name.','love');}}
  function judge(){const m=mine().length,q=quiet().length;if(S.over)return;
   if(m===0&&S.t>5){S.over='forgotten';emit('over',{why:q?'All your people have gone to the Quiet One.':'Nobody is left to say your name.'});}
   if(q>m&&q>2&&!S.learned.shadow){S.learned.shadow=1;note('The Quiet One has more followers than you. Your prayers are worth half.','cold');}if(q<m)delete S.learned.shadow;}

  function tick(dt){
   if(S.over)return;dt=Math.min(dt,.5);S.t+=dt;step++;
   // gentle income so nobody is ever stuck without faith
   S.faith=Math.min(S.cap,S.faith+dt*(.16+S.stage*.03));
   if(held){held.pose='held';}
   for(const f of S.followers){if(f.fall){falling(f,dt);if(!S.followers.includes(f))continue;}}
   pouring(dt);mind.tick(dt,ctx);for(const f of S.followers)move(f,dt);
   for(const f of S.followers){if(f.eager>now()&&!f.brain().reacting()&&f.brain().current!=='work'&&f.duty){f.eager=0;f.brain().react('work',{for:24,power:1},ctx);}if(f.pious>now()&&!f.brain().reacting()&&f.brain().current!=='pray'){f.pious=0;f.brain().react('pray',{for:22,power:1},ctx);}if(f.newcomer&&dist(f.x,f.z,0,8)<14)f.newcomer=false;}
   farming(dt);fires(dt);bodies(dt);rival(dt);festivals(dt);daily();
   if(step%10===0){plan();homes();stages();welcome();judge();if(S.stage>=4&&step%40===0)pave();}
   if(step%20===0)petitions();
  }
  // A view needs to know about changes in bulk after loading.
  function save(){return JSON.stringify({...S,s,wear:pack(wear),paved:pack(paved),followers:S.followers.map(f=>({...f,path:null,task:null,held:false,fall:null,pose:'',inside:0,mind:f.brain().toJSON(),y:0})),pours:[]});}
  const pack=a=>{let o='';for(let i=0;i<a.length;i++)o+=String.fromCharCode(a[i]);return btoa(o);},unpack=(str,a)=>{const o=atob(str);for(let i=0;i<a.length;i++)a[i]=o.charCodeAt(i)||0;};
  function valid(d){return d&&d.version===VERSION&&Array.isArray(d.followers)&&Array.isArray(d.buildings)&&Array.isArray(d.trees)&&Number.isFinite(d.t)&&Number.isFinite(d.faith);}

  if(valid(saved)){const {s:rs,wear:w,paved:p,...rest}=saved;Object.assign(S,rest);s=rs>>>0||7;unpack(w,wear);unpack(p,paved);S.followers=S.followers.slice(0,80);for(const f of S.followers)enlist(f);reblock();}
  else{
   for(const [x,z,size,k] of L.trees())S.trees.push({x,z,s:size,k,grow:1,burn:0});
   const h=place('hut',...L.PLOTS.hut[0]);h.done=true;h.work=COST.hut.work;const q=place('farm',...L.PLOTS.farm[0]);q.done=true;q.grow=.34;q.wet=.34;
   for(let i=0;i<4;i++){const [x,z]=spot(0,8,3,6);person(x,z,{love0:between(42,54)});}S.last.arrive=34;homes();
   note('Four people have stopped at a fire, and one of them has said your name.','big');
  }
  return {state:S,events,tick,cast,pour,can,knows,grab,carry,drop,save,hour,day,mine,quiet,love,fear,devotion,threshold,avg,wear,paved,beds,needs,byId,building,one,COST,
   held:()=>held,focus:(x,z)=>{focus.x=x;focus.z=z;},consecrate,wound,person,minds:()=>mind.stats(),route:(a,b,c,d)=>L.route(a,b,c,d,cost),_win:win,_leave:leave};
 }
 root.ValleySim={create,POWERS,STAGES,COST,PEOPLE,PRAYERS,DAY,VERSION};
})(typeof window!=='undefined'?window:globalThis);
