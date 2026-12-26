'use strict';
// Raids between players' villages of Thy Valley: the part the browser and the game server share, so both fight the same fight.
//   ValleySiege.pack(sim)      a village as plain numbers and words from the game's own lists (about 10 KB): what a raid needs
//   ValleySiege.check(pack)    the same, checked field by field and held to what a village can really be; null if it is nonsense
//   ValleySiege.saved(pack, Sim, seed)   a save that ValleySim.create({saved}) opens
//   ValleySiege.army(pack, levels)   who goes out to raid from there: their bravest, named (levels: War Table, muster)
//   ValleySiege.create({village, army, side, seed, war?}, Sim) -> {sim, n, step(), cast(id,x,z), order(o), log, result}
//   ValleySiege.run(plan, log, Sim)      the whole raid from what the attacker did; this is what counts (server/valley-raids.mjs)
// A raid runs in steps of a tenth of a second and every position is rounded after each, so the same list of
// [step, what, x, z] gives the same raid. Nobody who defends can die, and at most a fifth of the stores can be taken.
(function(root){
 const R=root.ValleyRaid,L=root.ValleyLand,STEP=.1,SHARE=.2,HOUR=16.6,SIDES=['north','north-east','east','south-east','south','south-west','west','north-west'],ANGLE={south:0,'south-east':.785,east:1.571,'north-east':2.356,north:3.1416,'north-west':3.927,west:4.712,'south-west':5.498};
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),r1=n=>Math.round(n*10)/10,r3=n=>Math.round(n*1000)/1000,
  // a point the attacker picked, as it will reach the server: a tenth, and never minus nought (JSON loses the sign, and atan2 does not)
  point=n=>r1(n)+0;
 const MOST={hut:34,store:5,armory:1,workshop:3,tower:9,wall:40,gate:8,trap:12,bridge:1,library:1,shrine:1,temple:1,table:2,monument:3,orchard:6};

 function pack(sim){const S=sim.state,w=sim.works.walls;void w;return {v:1,day:sim.day(),stage:S.stage,temple:S.temple||'',stores:[S.food,S.wood,S.stone].map(n=>Math.floor(Math.max(0,n))),laws:[...S.laws],
  ring:S.ring?{pts:S.ring.pts.map(p=>[r1(p[0]),r1(p[1])]),gates:[...S.ring.gates],none:[...S.ring.none]}:null,
  b:S.buildings.map(b=>{const o=[b.kind,b.tier||1,r1(b.x),r1(b.z),r3(b.yaw||0),b.done?1:0,Math.round(b.hp)];if(b.ends)o.push(b.seg,r1(b.len),...b.ends.map(r1));return o;}),
  f:S.farms.map(f=>[f.tier||1,r1(f.x),r1(f.z),f.done?1:0,Math.round((f.grow||0)*100)]),
  p:sim.mine().filter(f=>!f.away).map(f=>[f.name,f.body,f.tint,Math.floor(sim.folk.age(f)),f.trade||'',f.traits.slice(0,3),['farm','wood','stone','build','craft','fight','heal','speak'].map(k=>Math.round(sim.folk.skill(f,k))),Math.round(sim.love(f)),Math.round(sim.fear(f)),Math.round(f.health),S.buildings.findIndex(b=>b.id===f.home)]),
  t:S.trees.slice(0,200).map(t=>[r1(t.x),r1(t.z),Math.round(t.s*100),Math.round((t.k||0)*100),Math.round(t.grow*100)])};}

 function check(p){try{
  const Folk=root.ValleyFolk,K=root.ValleyWorks.KINDS,NAMES=new Set(root.ValleySim.NAMES),num=(v,a,b)=>{if(typeof v!=='number'||!Number.isFinite(v))throw 0;return clamp(v,a,b);},int=(v,a,b)=>Math.round(num(v,a,b)),list=(v,most)=>{if(!Array.isArray(v)||v.length>most)throw 0;return v;},one=(v,o)=>{if(typeof v!=='string'||!Object.hasOwn(o,v))throw 0;return v;};
  if(!p||p.v!==1)return null;const count={},rows=list(p.b,160);let towers=0;void towers;
  const b=rows.map(q=>{list(q,13);const kind=one(q[0],K);if(kind==='farm')throw 0;count[kind]=(count[kind]||0)+1;if(count[kind]>(MOST[kind]||6))throw 0;const o=[kind,int(q[1],1,K[kind].name.length),r1(num(q[2],-74,74)),r1(num(q[3],-74,74)),r3(num(q[4],-20,20)),q[5]?1:0,int(q[6],1,100)];
   if(kind==='wall'||kind==='gate'){if(q.length!==13)throw 0;const e=q.slice(9,13).map(v=>r1(num(v,-74,74))),len=Math.hypot(e[2]-e[0],e[3]-e[1]);if(len<1||len>16||Math.abs((e[0]+e[2])/2-o[2])>.3||Math.abs((e[1]+e[3])/2-o[3])>.3)throw 0;o.push(int(q[7],0,60),r1(num(q[8],.5,20)),...e);}return o;});
  if(!b.length)return null;const stores=list(p.stores,3).map(v=>int(v,0,1200));if(stores.length!==3)throw 0;
  // a store cannot hold more than the village has room for
  let room=70;for(const q of b)if(q[0]==='store'&&q[5])room+=[60,130,240][q[1]-1];stores[0]=Math.min(stores[0],room);stores[1]=Math.min(stores[1],room);stores[2]=Math.min(stores[2],room);
  let ring=null;if(p.ring){const pts=list(p.ring.pts,40).map(q=>[r1(num(q[0],-74,74)),r1(num(q[1],-74,74))]);if(pts.length<6)throw 0;ring={pts,gates:list(p.ring.gates,12).map(v=>int(v,0,pts.length-1)),none:list(p.ring.none,40).map(v=>int(v,0,pts.length-1))};}
  const people=list(p.p,80).map(q=>{list(q,11);if(!(NAMES.has(q[0])||/^Pilgrim \d{1,6}$/.test(q[0])))throw 0;return [q[0],int(q[1],0,7),int(q[2],0,5),int(q[3],3,110),q[4]?one(q[4],Folk.TRADES):'',list(q[5],3).map(t=>one(t,Folk.TRAITS)),list(q[6],8).map(v=>int(v,0,100)),int(q[7],0,100),int(q[8],0,100),int(q[9],1,100),int(q[10],-1,b.length-1)];});if(people.length<4||people.some(q=>q[6].length!==8))return null;
  return {v:1,day:int(p.day,1,9999),stage:int(p.stage,0,4),temple:['mercy','dread'].includes(p.temple)?p.temple:'',stores,laws:list(p.laws,2).map(k=>one(k,root.ValleyWorks.LAWS)),ring,b,f:list(p.f,24).map(q=>[int(q[0],1,3),r1(num(q[1],-74,74)),r1(num(q[2],-74,74)),q[3]?1:0,int(q[4],0,100)]),p:people,t:list(p.t,200).map(q=>[r1(num(q[0],-110,110)),r1(num(q[1],-110,110)),int(q[2],20,160),int(q[3],0,100),int(q[4],0,100)])};}catch{return null;}}

 let blank=null;
 function saved(p,Sim,seed=1){blank??=Sim.create({seed:11}).save();const s=JSON.parse(blank),day=Sim.DAY,t=(p.day-1)*day+(HOUR-6.5)/24*day,keys=['farm','wood','stone','build','craft','fight','heal','speak'],like=s.followers[0];let id=1;
  Object.assign(s,{seed:seed%100000+1,s:seed>>>0||7,t,stage:p.stage,temple:p.temple||null,won:!!p.temple,food:p.stores[0],wood:p.stores[1],stone:p.stores[2],laws:[...p.laws],prayers:[],testament:[],chronicle:[],facts:[],mists:[],clouds:[],fires:[],graves:[],attacks:[],cradle:[],weather:{...s.weather,kind:'fair',until:t+9999},council:null,wish:null});
  s.buildings=p.b.map(q=>{const b={id:id++,kind:q[0],tier:q[1],x:q[2],z:q[3],yaw:q[4],done:!!q[5],hp:q[6],work:q[5]?9999:0,woodIn:0,stoneIn:0};if(q.length>7)Object.assign(b,{seg:q[7],len:q[8],ends:q.slice(9,13),run:1});if(q[0]==='temple')b.how=p.temple||undefined;return b;});
  s.farms=p.f.map(q=>({id:id++,kind:'farm',tier:q[0],x:q[1],z:q[2],yaw:0,work:q[3]?9999:0,done:!!q[3],hp:100,woodIn:0,stoneIn:0,wet:.5,grow:q[4]/100,care:1,health:1,bless:0,blight:0}));
  s.ring=p.ring?{...p.ring,day:1}:null;s.trees=p.t.map(q=>({x:q[0],z:q[1],s:q[2]/100,k:q[3]/100,grow:q[4]/100,burn:0}));
  s.followers=p.p.map((q,i)=>{const home=s.buildings[q[10]],a=i*2.399,d=3+Math.sqrt(i)*2.1,x=home?home.x+Math.sin(home.yaw)*(4.6+i%3*.7):L.HEARTH.x+Math.sin(a)*d,z=home?home.z+Math.cos(home.yaw)*(4.6+i%3*.7):L.HEARTH.z+Math.cos(a)*d;return {...like,id:id++,name:q[0],body:q[1],tint:q[2],x:r3(x),z:r3(z),yaw:r3(a%6.28),age0:q[3],born:t,trade:q[4]||null,traits:[...q[5]],skills:Object.fromEntries(keys.map((k,j)=>[k,q[6][j]])),health:q[9],sick:0,home:home?home.id:0,bonds:{},memories:[],parents:[],kids:[],spouse:0,doubt:20,words:null,love0:q[7],fear0:q[8],pace:r3(.94+(i*7%10)/60),seen:t,mind:{needs:{hunger:15,energy:10},feelings:{love:q[7],fear:q[8]},offset:0}};});
  s.nextId=id+10;return s;}

 // the bravest grown-ups; the strongest of them carry the heavy hammers, the timid throw from a distance. The village's trades
 // show: masons and builders put weight behind the hammers, each guard (two at most) brings one more, a smith sharpens everybody
 function army(p,war){const w=p.b.filter(b=>b[0]==='workshop'&&b[5]).reduce((m,b)=>Math.max(m,b[1]),0),hall=p.b.filter(b=>b[0]==='armory'&&b[5]).reduce((m,b)=>Math.max(m,b[1]),0),brave={brave:.5,proud:.2,curious:.15,timid:-.8,lazy:-.1,kind:-.25,devout:0,doubter:0},score=q=>q[6][5]*.014+(q[4]==='guard'?.6:0)+q[5].reduce((s,t)=>s+(brave[t]||0),0)+(q[3]<18||q[3]>55?-2:0)+(q[9]<50?-2:0)+q[7]*.002;
  const grown=(...t)=>p.p.filter(q=>q[3]>=16&&t.includes(q[4])).length;
  const l=p.p.map((q,i)=>[score(q),i,q]).filter(a=>a[0]>-1).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).slice(0,clamp(Math.round(p.p.length*.34)+2+hall,3,12+hall)+Math.min(2,grown('guard'))+clamp(Math.floor(war?.muster||0),0,3));const hammer=Math.min(.2,grown('mason','builder')*.04),edge=grown('smith')?.05:0;let kegs=hall*2;
  // with an armory some carry powder; the more it has grown, the more of them and the better everybody is armed
  return l.map(([,,q],i)=>{const kind=kegs>0&&i%3===2&&kegs--?'bomber':i%4===1?'breaker':i%4===3?'slinger':'taker';return {kind,name:q[0],body:q[1],tint:q[2],strong:r3(1+q[6][5]*.005+w*.1+hall*.12),power:r3(1+edge+(kind==='breaker'?hammer:0))};});}

 function create(plan,Sim){const village=saved(plan.village,Sim,plan.seed),snap=JSON.stringify(village),sim=Sim.create({saved:village}),raid=sim.raid(),log=[],api={sim,n:0,log,result:null,recording:null,step,cast,order,drop,get reserve(){return sim.state.raid?.reserve||[];},get purse(){return sim.state.raid?.purse||0;}};
  raid.begin({by:'player',army:plan.army,angle:ANGLE[plan.side]??0,share:SHARE,recordStart:snap,led:true,war:plan.war||null});
  function step(){if(api.result)return false;sim.battle(STEP);api.n++;const f=n=>Math.round(n*1e4)/1e4;for(const q of sim.state.followers){q.x=f(q.x);q.z=f(q.z);q.yaw=f(q.yaw);}for(const q of sim.state.raid?.raiders||[]){q.x=f(q.x);q.z=f(q.z);q.yaw=f(q.yaw);q.hp=f(q.hp);}
   for(const e of sim.events)if(e.type==='raidDone'){api.result={...e.sum,d:plan.village.day};api.recording=e.recording;}if(api.n>(R.LIMIT+20)/STEP&&!api.result)throw Error('a raid that never ends');return true;}
  function cast(id,x,z){x=point(x);z=point(z);const r=raid.cast(id,x,z);if(r.ok)log.push([api.n,id,x,z]);return r;}
  function order(o){if(!raid.order(o))return false;log.push([api.n,o,0,0]);return true;}
  function drop(kind,x,z){x=point(x);z=point(z);const r=raid.drop(kind,x,z);if(r.ok)log.push([api.n,'drop-'+kind,x,z]);return r;}
  return api;}
 // what the attacker sent is a wish list: anything impossible is simply refused by the raid itself
 function run(plan,log,Sim){const s=create(plan,Sim);let i=0;while(!s.result){while(i<log.length&&log[i][0]<=s.n){const [,w,x,z]=log[i++];if(R.ORDERS.includes(w))s.order(w);else if(w.startsWith('drop-'))s.drop(w.slice(5),x,z);else s.cast(w,x,z);}s.step();s.sim.events.length=0;}return s;}
 const checkLog=l=>Array.isArray(l)&&l.length<=160&&l.every((q,i)=>Array.isArray(q)&&q.length===4&&Number.isInteger(q[0])&&q[0]>=(i?l[i-1][0]:0)&&q[0]<2000&&typeof q[1]==='string'&&(R.ORDERS.includes(q[1])||Object.hasOwn(R.COST,q[1])||q[1].startsWith('drop-')&&R.TROOPS.includes(q[1].slice(5)))&&Math.abs(q[2])<=90&&Math.abs(q[3])<=90);
 // what a raid could carry off at most; a village with less than this is left in peace
 const worth=p=>Math.floor((p.stores[0]+p.stores[1]+p.stores[2])*SHARE);
 const strength=p=>Math.round(p.p.length*2+p.b.reduce((s,b)=>s+(b[5]?{wall:1.2,gate:1.2,tower:7,trap:3,armory:6}[b[0]]||0:0)*b[1],0));
 root.ValleySiege={pack,check,checkLog,saved,army,create,run,strength,worth,SIDES,ANGLE,STEP,SHARE};
})(typeof window!=='undefined'?window:globalThis);
