'use strict';
// Raids on a village of Thy Valley (valley.html): who comes, what they are after, how the people who live there answer, and
// a recording of it. One engine for both kinds: the rival's raiders in your own valley, and another player's people in a
// copy of somebody's saved village, which the game server plays again from the same inputs to check it
// (server/valley-raids.mjs). Pure logic: no THREE, no DOM, no clock, no Math.random.
//
//   const raid = ValleyRaid.create(W)          W is the world valley-sim.js hands over
//   raid.begin({by:'rival'|'player', army:[{kind,name,...}], angle, food})      raid.tick(dt)      raid.power(id, x, z)
//   raid.ACTIONS                               what villagers do in a raid: defend, hide, rescue (npc-brain.js actions)
//   W.S.raid                                   the raid under way: raiders, what was taken, who was hurt, the recording
//
// A raider walks to what they want by the easiest way, breaks the wall if that is shorter than going round, carries off
// what one person can carry and leaves by the way they came. They give up when most have fallen or at first light.
// Villagers fight, hide or pull friends out of it by who they are: trade, courage, age, and whether you told them to watch.
(function(root){
 const L=root.ValleyLand,clamp=(n,a=0,b=1)=>n<a?a:n>b?b:n,dist=(a,b,c,d)=>Math.hypot(a-c,b-d);
 // hp, pace (of a run of 4.6 m/s), blow to people, blow to walls and houses, reach, load
 const KINDS={taker:{name:'taker',hp:74,pace:.8,hit:11,smash:4,reach:1.6,load:8},breaker:{name:'breaker',hp:170,pace:.56,hit:19,smash:10,reach:1.7,load:4},slinger:{name:'slinger',hp:60,pace:.64,hit:12,smash:2,reach:11,load:5},bomber:{name:'bomber',hp:52,pace:.74,hit:0,smash:0,reach:1.6,load:0}};
 const ORDERS=['stores','walls','home'],NEAR=5,SHORE=1.2,HZ=4,LIMIT=150,POSES=['','walk','run','work','talk','look','lie','cower','sit','kneel','cheer','fall','dance','still','ill'];
 // what a raid on another player's village may cost; the rival is paid in faith that grows on its own
 // a raid somebody leads is against a mended village with its towers manned: their people are hardier and their hammers bite
 const LED={hp:1.4,fell:1.6};
 // the War Table (valley-renown.js), as numbers; with no levels every one of these changes nothing
 const PLAIN_KIND={hp:1,smash:1,aim:1,reach:0,load:0},PLAIN={kind:{},blast:1,tower:1,range:0,wall:1,hold:0,bite:1,heart:1,nerve:0,stay:false},tuned=w=>root.ValleyRenown?root.ValleyRenown.tune(w):PLAIN;
 const FIGHT=.72,COST={lightning:16,bless:14,growth:10,quake:30,bomb:20},PURSE=60,TROOPS=['taker','breaker','slinger','bomber'];

 function create(W){
  const {S,rnd,between,emit,now,day,hour,folk,open,blocked,holds}=W,R=()=>S.raid;
  const raiders=()=>R()?.raiders||[],live=()=>raiders().filter(r=>!r.down&&!r.gone),find=id=>raiders().find(r=>r.id===id);
  // in a raid: the levels it was begun with; at home between raids: the mirror the server's answer left in S.war
  let home=null,homeOf;const lv=()=>R()?.tune||(homeOf===S.war&&home||(homeOf=S.war,home=tuned({defence:S.war}))),up=kind=>lv().kind[kind]||PLAIN_KIND;
  const cell=(x,z)=>L.index(x,z),ground=(x,z)=>{const c=cell(x,z);return c>=0&&open[c];};
  // a wall costs as many steps as it takes blows to bring down; a house cannot be walked through at all
  const way=c=>{const b=holds.get(c);return b?3+b.hp*W.tough(b)*.13:blocked[c]?Infinity:1;};
  const go=(r,x,z)=>{const p=L.route(r.x,r.z,x,z,way,open);r.path=p;r.next=now()+between(2.5,4.5);return !!p;};

  // ------------------------------------------------------------------ the start
  function entry(angle){// out at the edge of the land you can walk on, in that direction
   for(let k=0;k<14;k++){const a=angle+(k%2?1:-1)*Math.ceil(k/2)*.16;for(let d=66;d>38;d-=2){const x=L.HEARTH.x+Math.sin(a)*d,z=L.HEARTH.z+Math.cos(a)*d,c=cell(x,z);if(c>=0&&open[c]&&W.reachable(c)&&!blocked[c]&&Math.hypot(x,z)<72)return {x,z};}}return {x:L.PASS.x,z:L.PASS.z};}
  function begin({by='rival',army,angle,share=.35,recordStart=null,led=false,war=null}){
   const tune=tuned(by==='rival'?{defence:S.war}:war);
   const at=entry(angle),id=S.nextId++,hold={};for(const k of ['food','wood','stone'])hold[k]=Math.floor(S[k]);
   S.raid={id,by,tune,t:0,at:now(),from:at,angle,side:W.works.side(at.x,at.z),phase:'coming',seen:false,order:'stores',purse:PURSE,had:hold,cap:Math.max(by==='rival'?6:3,Math.floor((hold.food+hold.wood+hold.stone)*share)),taken:{food:0,wood:0,stone:0},broke:[],hurt:[],dead:[],fell:0,helped:0,heroes:{},size:army.length,raiders:[],shots:0,home:0,razed:0,spent:0,stood:S.buildings.filter(b=>b.done&&!b.ends&&b.kind!=='trap'&&b.kind!=='bridge').length,kit:{bomb:army.some(a=>a.kind==='bomber')},reserve:led?army.map(a=>({...a})):null};
   if(!led)army.forEach((q,i)=>spawn(q,i,at,by));
   S.last.raid=day();rec.start(recordStart);emit('raid',{id,by,side:S.raid.side,x:at.x,z:at.z,n:army.length});return S.raid;}
  function spawn(q,i,at,by){{const K=KINDS[q.kind]||KINDS.taker,a=i*2.4,d=1+Math.sqrt(i)*1.1;let x=at.x+Math.cos(a)*d,z=at.z+Math.sin(a)*d;if(!ground(x,z)){x=at.x;z=at.z;}
    const r={id:S.nextId++,raider:true,kind:q.kind,name:q.name||'',who:q.who||0,body:q.body??(i*3+1)%8,tint:q.tint??i%6,x,z,y:0,yaw:0,hp:Math.round(K.hp*(q.strong||1)*(by==='player'?LED.hp:1)*up(q.kind).hp),path:null,run:true,pace:K.pace,pose:'',load:null,god:by==='rival'?'quiet':'raid',strike:between(0,1),power:q.power||1,next:0,held:false,fall:null,inside:0,stun:0,down:0,size:1,from:{x:at.x,z:at.z}};r.max=r.hp;S.raid.raiders.push(r);
    if(q.who){const f=W.byId(q.who);if(f){f.away=true;f.inside=-1;f.path=null;f.brain().hold(true,W.ctx);}}return r;}}
  // in a raid you lead, your people wait beyond the hills until you say where each goes in: at the edge of the land, on the
  // side of the village you point to
  function drop(kind,x,z){const q=R();if(!q||q.over||!q.reserve?.length||q.phase==='going')return {ok:false,why:'gone'};const i=q.reserve.findIndex(a=>a.kind===kind);if(i<0)return {ok:false,why:'locked'};
   const at=entry(Math.atan2(x-L.HEARTH.x,z-L.HEARTH.z)),n=raiders().length,r=spawn(q.reserve.splice(i,1)[0],n%5,at,q.by);if(!n){q.from=at;q.side=W.works.side(at.x,at.z);}emit('drop',{id:r.id,kind,x:r.x,z:r.z});return {ok:true,x:r.x,z:r.z};}

  // ------------------------------------------------------------------ the village wakes
  function alarm(){const q=R();if(q.seen)return;q.seen=true;q.phase='on';q.woke=q.t;emit('alarm',{x:q.from.x,z:q.from.z,side:q.side});
   if(q.by==='rival')W.note(`Raiders from the ${q.side}! ${W.S.buildings.some(b=>b.kind==='tower'&&b.done)?'The lookout wakes everybody.':'Somebody screams, and then everybody is awake.'}`,'fear');
   const posts=S.buildings.filter(b=>b.kind==='tower'&&b.done).sort((a,b)=>dist(a.x,a.z,q.from.x,q.from.z)-dist(b.x,b.z,q.from.x,q.from.z));
   const m=W.mine().filter(f=>!f.held&&!f.fall&&!f.away).sort((a,b)=>nerve(b)-nerve(a));let k=0;
   q.waking=[];for(const f of m){const slow=W.S.buildings.some(b=>b.kind==='tower'&&b.done&&dist(b.x,b.z,f.x,f.z)<30)?3:7;q.waking.push({id:f.id,at:q.t+(W.works.law('watch')?.5:1.2)+rnd()*slow,post:nerve(f)>FIGHT?posts[k++]?.id||0:0});}}
  function rouse(){const q=R();if(!q.waking?.length)return;q.waking=q.waking.filter(w=>{if(w.at>q.t)return true;const f=W.byId(w.id);if(!f||f.held||f.away||f.health<=10)return false;f.drift=false;f.load=null;f.brain().react(role(f),{for:LIMIT+40,power:6,post:w.post},W.ctx);return false;});}
  const nerve=f=>{const a=folk.age(f);if(a<16||f.sick>0||f.health<45)return -1;return lv().nerve+(f.trade==='guard'?.7:0)+folk.skill(f,'fight')*.012+folk.courage(f)*.8+(W.works.law('watch')?.3:0)+W.works.tierOf('armory')*.1+(W.love(f)>60?.12:0)+(a>60?-.4:.18)+((f.id*37)%10)*.026;};
  // who does what when raiders come: the brave fight, builders and masons who will not fight shore up the walls, the rest hide.
  // duty() says the same thing in words, from the same rules
  const mender=f=>(f.trade==='builder'||f.trade==='mason')&&folk.age(f)>=16&&!(f.sick>0)&&f.health>=45&&S.buildings.some(b=>b.ends&&b.done);
  const role=f=>nerve(f)>FIGHT?'defend':mender(f)?'shore':'hide';
  function duty(f){const r=role(f);if(r==='shore')return 'Mends the wall';if(r==='hide')return folk.age(f)<16?'Hides indoors':'Hides with the children';
   const k=W.mine().filter(o=>!o.held&&!o.fall&&!o.away&&nerve(o)>FIGHT).sort((a,b)=>nerve(b)-nerve(a)).indexOf(f);if(k>=0&&k<S.buildings.filter(b=>b.kind==='tower'&&b.done).length)return 'Mans the tower';return S.buildings.some(b=>b.kind==='gate'&&b.done)?'Fights at the gate':'Goes out to fight';}

  // ------------------------------------------------------------------ what a villager does about it
  const face=(f,x,z)=>{f.yaw=Math.atan2(x-f.x,z-f.z);},arrived=f=>!f.path||!f.path.length;
  const refuge=f=>{const own=W.building(f.home);const all=S.buildings.filter(b=>b.done&&['hut','store','shrine','temple'].includes(b.kind));let best=own?.done?own:null,bd=best?dist(f.x,f.z,own.x,own.z)-6:1e9;for(const b of all){const near=Math.min(99,...live().map(r=>dist(r.x,r.z,b.x,b.z))),d=dist(f.x,f.z,b.x,b.z)+(near<14?30:0)+(b.kind==='temple'?-4:0);if(d<bd){bd=d;best=b;}}return best;};
  function blow(f,r,n){if(r.down||r.gone)return;r.hp-=n;emit('hit',{x:r.x,z:r.z,raider:true});if(f){R().heroes[f.id]=(R().heroes[f.id]||0)+n;folk.learn(f,'fight',.35);}if(r.hp<=0)fallen(r,f);}
  function fallen(r,f){const q=R();r.down=q.t;r.path=null;r.pose='lie';r.held=false;q.fell++;if(r.load){give(r.load);r.load=null;}emit('felled',{id:r.id,x:r.x,z:r.z,who:r.who});if(f&&r.who)r.by=f.name;}
  const give=l=>{S[l.k]+=l.n;R().taken[l.k]-=l.n;};
  const ACTIONS=[
   {id:'defend',reaction:true,start(b){const f=b.f,p=b.data.post&&W.building(b.data.post);f.inside=0;f.load=null;f.up=0;b.data.next=0;if(p)W.walk(f,p.x+Math.sin(p.yaw)*2.5,p.z+Math.cos(p.yaw)*2.5,true);return true;},
    step(b,c,dt){const f=b.f,q=R(),D=b.data;if(!q)return 'done';D.wait=(D.wait||0)-dt;const post=D.post&&W.building(D.post);
     if(f.health<26){return flee(b);}
     if(D.post){if(!post?.done){D.post=0;f.up=0;return;}if(!arrived(f))return;
      if(!f.up){f.x=post.x;f.z=post.z;f.up=[3.95,5.3,6.5][(post.tier||1)-1];f.cell=-1;}
      const T=post.tier||1,range=15+T*3.5+lv().range;let best=null,bd=range;for(const r of live()){const d=dist(f.x,f.z,r.x,r.z);if(d<bd){bd=d;best=r;}}f.pose='look';if(!best)return;face(f,best.x,best.z);if(D.wait<=0){D.wait=2.5-T*.25;shoot(f,best,(7+T*2.5+W.works.tierOf('armory')+folk.skill(f,'fight')*.09)*(best.kind==='breaker'?.8:1)*lv().tower*lv().heart,(.62+folk.skill(f,'fight')*.004)*lv().heart);}return;}
     let best=null,bd=1e9;for(const r of live()){if(!q.seen)break;const d=dist(f.x,f.z,r.x,r.z)-(r.load?10:0);if(d<bd){bd=d;best=r;}}
     if(!best){f.pose='look';if(arrived(f)&&now()>D.next){D.next=now()+6;const t=q.from;W.walk(f,L.HEARTH.x+(t.x-L.HEARTH.x)*.28+between(-3,3),L.HEARTH.z+(t.z-L.HEARTH.z)*.28+between(-3,3),true);}return;}
     const d=dist(f.x,f.z,best.x,best.z);if(d<1.75){f.path=null;f.pose='work';face(f,best.x,best.z);if(D.wait<=0){D.wait=1.25;blow(f,best,(8+folk.skill(f,'fight')*.1+(f.trade==='guard'?5:0)+W.works.tierOf('workshop')*1.5+W.works.tierOf('armory')*2.5+(S.emboldened>now()?5:0))*lv().heart);}}
     else if(now()>D.next||arrived(f)){D.next=now()+between(.6,1);// wait behind the wall for those still outside it, unless they are close
      if(W.S.ring&&W.works.walls.inside(f.x,f.z)&&!W.works.walls.inside(best.x,best.z)&&!best.load&&d>7&&W.works.walls.missing()<8){if(d<40&&arrived(f)){const k=Math.max(0,(d-9)/d);W.walk(f,f.x+(best.x-f.x)*Math.min(k,.4),f.z+(best.z-f.z)*Math.min(k,.4),true);}f.pose='look';face(f,best.x,best.z);}else W.walk(f,best.x,best.z,true);}},
    stop(b){const f=b.f;if(f.up){f.up=0;const p=W.spot(f.x,f.z,2.6,3.6);f.x=p[0];f.z=p[1];}f.pose='';f.path=null;f.run=false;}},
   {id:'hide',reaction:true,start(b){const f=b.f;if(f.inside)return true;const h=refuge(f);b.data.h=h?.id||0;if(!h){f.path=null;return true;}const a=Math.atan2(f.x-h.x,f.z-h.z),r=h.kind==='temple'?12:4;W.walkTo(f,h,a,r,true);return true;},
    step(b){const f=b.f,q=R();if(!q)return 'done';if(f.inside){const h=W.building(f.inside);if(!h)f.inside=0;return;}if(arrived(f)){if(b.data.h&&W.building(b.data.h))f.inside=b.data.h;else f.pose='cower';}},stop(b){b.f.inside=0;b.f.pose='';b.f.run=false;}},
   // shore up the nearest struck wall from the village side; run from any raider who comes close, indoors when there is nothing to do
   {id:'shore',reaction:true,start(b){b.f.load=null;b.f.inside=0;b.f.path=null;b.data.next=0;return true;},
    step(b,c,dt){const f=b.f,q=R(),D=b.data;if(!q)return 'done';if(f.health<26)return flee(b);const close=(x,z)=>live().some(r=>dist(r.x,r.z,x,z)<NEAR);
     let w=D.wall&&W.building(D.wall);const danger=!f.inside&&close(f.x,f.z);if(danger||!w||!w.done||w.hp>=100||close(D.x,D.z)){D.wall=0;w=null;}
     if(!w&&!danger){let bd=1e9;for(const o of S.buildings){if(!o.ends||!o.done||o.hp>=100)continue;const p=behind(o,f.id);if(!p||close(p[0],p[1]))continue;const d=dist(f.x,f.z,p[0],p[1]);if(d<bd){bd=d;w=o;D.x=p[0];D.z=p[1];}}if(w){D.wall=w.id;f.inside=0;D.next=0;}}
     if(w){if(dist(f.x,f.z,D.x,D.z)<1.2){f.path=null;f.pose='work';face(f,w.x,w.z);w.hp=Math.min(100,w.hp+dt*(SHORE+folk.skill(f,'build')*.012));folk.learn(f,'build',dt*.2);}else if(now()>D.next||arrived(f)){D.next=now()+1;f.pose='';W.walk(f,D.x,D.z,true);}return;}
     if(f.inside){if(!W.building(f.inside))f.inside=0;return;}const h=refuge(f);if(!h){f.pose='cower';return;}
     if(dist(f.x,f.z,h.x,h.z)<(h.kind==='temple'?13:5.5)&&arrived(f)){f.inside=h.id;f.pose='';}else if(now()>D.next){D.next=now()+1.5;f.pose='';W.walkTo(f,h,Math.atan2(f.x-h.x,f.z-h.z),h.kind==='temple'?12:4,true);}},
    stop(b){b.f.inside=0;b.f.pose='';b.f.path=null;b.f.run=false;}},
   {id:'rescue',reaction:true,start(b){const o=W.byId(b.data.who);return !!o&&W.walk(b.f,o.x,o.z,true);},step(b){const f=b.f,o=W.byId(b.data.who),q=R();if(!o||!q)return 'done';if(dist(f.x,f.z,o.x,o.z)<1.9){o.health=Math.max(o.health,30);q.saved=(q.saved||0)+1;folk.remember(o,`${f.name} pulled me out of the raid.`,8);folk.remember(f,`I went back for ${o.name}.`,6);folk.bond(f,o,24);emit('rescued',{id:o.id,by:f.id,x:o.x,z:o.z});o.brain().calm(W.ctx);o.brain().react('hide',{for:LIMIT,power:8},W.ctx);b.data.who=0;f.brain().react('hide',{for:LIMIT,power:6.5},W.ctx);return;}if(arrived(f))W.walk(f,o.x,o.z,true);},stop(b){b.f.run=false;b.f.pose='';}}];
  // where to stand behind a piece of wall: the village side only
  function behind(b,n){const [x0,z0,x1,z1]=b.ends;for(const t of [0,1,2].map(i=>[.5,.3,.7][(i+n)%3]))for(const d of [1.9,2.8]){const x=x0+(x1-x0)*t-Math.sin(b.yaw)*d,z=z0+(z1-z0)*t-Math.cos(b.yaw)*d,c=cell(x,z);if(c>=0&&open[c]&&!blocked[c])return [x,z];}return null;}
  function flee(b){b.react('hide',{for:LIMIT,power:6.5},W.ctx);}
  // a stone or an arrow: it flies, and then it lands or it does not
  function shoot(f,r,n,luck){const hit=rnd()<luck;emit('shot',{x:f.x,z:f.z,up:f.up||0,tx:r.x+(hit?0:between(-1.5,1.5)),tz:r.z+(hit?0:between(-1.5,1.5)),hit});flying.push({at:now()+dist(f.x,f.z,r.x,r.z)/22,f:f.raider?0:f.id,r:r.id,back:!!f.raider,n:hit?n:0});}
  const flying=[];
  function wounded(f,n,r){if(f.held||f.away)return;const q=R();f.health-=n;emit('hit',{x:f.x,z:f.z});f.brain().feel('fear',2);if(f.health>10)return;
   if(f.brain().reacting()==='lie')return;if(f.up){f.up=0;}
   if(q.by==='rival'&&q.dead.length<(q.size>7?2:1)&&W.mine().length>9&&rnd()<.14){q.dead.push(f.name);W.die(f,'killed by raiders');return;}
   f.health=10;if(!q.hurt.includes(f.name))q.hurt.push(f.name);f.brain().react('lie',{for:LIMIT,power:7},W.ctx);emit('downed',{id:f.id,x:f.x,z:f.z});folk.remember(f,'I went down in the raid and lay there listening.',-6);
   const near=W.mine().filter(o=>o!==f&&!o.held&&!o.away&&folk.adult(o)&&o.health>40&&!o.up&&o.brain().reacting()!=='lie').map(o=>[folk.tie(o,f)+(o.trade==='healer'?45:0)+(folk.has(o,'kind')?20:0)+(o.spouse===f.id?60:0)+folk.courage(o)*40-dist(o.x,o.z,f.x,f.z)*.7,o]).sort((a,b)=>b[0]-a[0])[0];
   if(near&&near[0]>8){if(near[1].inside)near[1].inside=0;near[1].brain().react('rescue',{for:40,power:6.4,who:f.id},W.ctx);}}

  // ------------------------------------------------------------------ what a raider does
  const loose=()=>{const q=R();return q.taken.food+q.taken.wood+q.taken.stone<q.cap;};
  function aim(r){const q=R(),spots=[];
   const out=r.from||q.from;if(r.load||q.phase==='going'||q.order==='home')return {kind:'out',x:out.x,z:out.z};
   if(r.kind==='bomber'){const b=S.buildings.filter(b=>b.done&&b.kind!=='temple'&&b.kind!=='shrine'&&b.kind!=='trap'&&b.kind!=='bridge').map(b=>[dist(b.x,b.z,r.x,r.z)-(b.kind==='tower'?16:b.ends?8:0),b]).sort((a,c)=>a[0]-c[0])[0];return b?{kind:'bomb',id:b[1].id,x:b[1].x,z:b[1].z}:{kind:'out',x:out.x,z:out.z};}
   if(r.kind==='breaker'||q.order==='walls'){const b=S.buildings.filter(b=>b.done&&(b.hp>26||q.by==='player')&&b.kind!=='temple'&&b.kind!=='shrine'&&b.kind!=='trap'&&b.kind!=='bridge'&&(q.order==='walls'?b.ends:!b.ends)).map(b=>[dist(b.x,b.z,r.x,r.z)-(b.kind==='tower'?14:0)-(b.kind==='store'?6:0),b]).sort((a,c)=>a[0]-c[0])[0];if(b&&(q.by!=='rival'||q.broke.length<3))return {kind:'smash',id:b[1].id,x:b[1].x,z:b[1].z};}
   if(r.kind==='slinger'){const f=W.mine().filter(f=>!f.inside&&!f.away&&f.health>12).map(f=>[dist(f.x,f.z,r.x,r.z),f]).sort((a,b)=>a[0]-b[0])[0];if(f&&f[0]<26)return {kind:'harry',id:f[1].id,x:f[1].x,z:f[1].z};}
   if(!loose()){// enough is in somebody's hands: walk beside whoever carries the most
    const m=raiders().filter(o=>o.load&&!o.gone&&!o.down).sort((a,b)=>dist(a.x,a.z,q.from.x,q.from.z)-dist(b.x,b.z,q.from.x,q.from.z))[0];return m&&dist(m.x,m.z,q.from.x,q.from.z)>16?{kind:'guard',x:m.x,z:m.z}:{kind:'out',x:out.x,z:out.z};}
   for(const b of S.buildings)if(b.kind==='store'&&b.done)spots.push([b.x+Math.sin(b.yaw)*3.6,b.z+Math.cos(b.yaw)*3.6]);spots.push([W.PILE.x,W.PILE.z]);for(const f of S.farms)if(f.done&&f.grow>=.9)spots.push([f.x,f.z,f.id]);
   const p=spots.map(s=>[dist(s[0],s[1],r.x,r.z)+((r.id*53+spots.indexOf(s)*31)%17),s]).sort((a,b)=>a[0]-b[0])[0][1];return {kind:'take',x:p[0],z:p[1],farm:p[2]||0};}
  function act(r,dt){const q=R(),K=KINDS[r.kind];
   if(r.fall||r.held)return;if(r.stun>0){r.stun-=dt;r.pose='cower';r.path=null;return;}r.strike-=dt;
   // whoever bars the way gets hit first
   const U=up(r.kind),reach=K.reach+U.reach;let foe=null,fd=reach;for(const f of W.mine()){if(f.inside||f.away||f.up||f.health<=10||f.held)continue;const d=dist(f.x,f.z,r.x,r.z);if(d<fd){fd=d;foe=f;}}
   if(foe&&(r.kind==='slinger'?!r.load:fd<1.7)&&r.strike<=0){r.strike=r.kind==='slinger'?2.6:1.35;face(r,foe.x,foe.z);if(r.kind==='slinger')shoot(r,foe,K.hit*r.power,.5*U.aim);else{r.pose='work';wounded(foe,K.hit*r.power*between(.8,1.2)*(1-folk.skill(foe,'fight')*.0035),r);}}
   if(foe&&fd<1.7&&!r.load&&r.kind!=='taker'){r.path=null;r.pose='work';return;}
   // a trap: once each, until somebody resets it
   for(const t of S.buildings)if(t.kind==='trap'&&t.done&&t.hp>=90&&dist(t.x,t.z,r.x,r.z)<1.35){t.hp=30;r.stun=(t.tier>1?2.5:4)+lv().hold;emit('trapped',{x:t.x,z:t.z,id:r.id});blow(null,r,(t.tier>1?48:22)*lv().bite);return;}
   if(!r.goal||now()>r.next||arrived(r)){const g=aim(r);if(!r.goal||g.kind!==r.goal.kind||g.id!==r.goal.id||dist(g.x,g.z,r.goal.x,r.goal.z)>2||!r.path?.length){r.goal=g;const b=g.id&&W.building(g.id);let x=g.x,z=g.z;if(b&&!b.ends){const a=Math.atan2(r.x-b.x,r.z-b.z),d=(W.foot(b)||1.5)+1;x=b.x+Math.sin(a)*d;z=b.z+Math.cos(a)*d;}if(dist(r.x,r.z,x,z)>1.2&&!(g.kind==='harry'&&dist(r.x,r.z,g.x,g.z)<reach-1))go(r,x,z);else r.path=null;}r.next=now()+between(1.2,2.4);}
   // a wall in the way
   if(r.path?.length){const [px,pz]=r.path[0],d=dist(px,pz,r.x,r.z)||1;for(const s of [.7,1.5]){const k=Math.min(1,s/d),b=holds.get(cell(r.x+(px-r.x)*k,r.z+(pz-r.z)*k));if(b&&b!==r.through){if(!b.done){continue;}r.pose='work';face(r,b.x,b.z);if(r.kind==='bomber')fuse(r,dt);else smash(r,b,K);r.halt=true;return;}}r.halt=false;r.pose='';return;}
   const g=r.goal;if(!g)return;
   if(g.kind==='out'){if(dist(r.x,r.z,g.x,g.z)<5||now()>r.next+12){r.gone=true;if(r.load)q.home+=r.load.n;else q.empty=(q.empty||0)+1;emit('escaped',{id:r.id,x:r.x,z:r.z,n:r.load?.n||0,k:r.load?.k||''});}return;}
   if(g.kind==='bomb'){const b=W.building(g.id);if(!b||!b.done){r.goal=null;return;}face(r,b.x,b.z);fuse(r,dt);return;}
   if(g.kind==='smash'){const b=W.building(g.id);if(!b||!b.done){r.goal=null;return;}face(r,b.x,b.z);r.pose='work';smash(r,b,K);return;}
   if(g.kind==='take'){r.pose='work';r.busy=(r.busy||0)+dt;if(r.busy<1.6)return;r.busy=0;const farm=g.farm&&W.building2(g.farm),left=q.cap-(q.taken.food+q.taken.wood+q.taken.stone);
     if(farm){if(farm.grow<.9){r.goal=null;return;}farm.grow=Math.max(0,farm.grow-.5);const n=Math.min(6+U.load,left);if(n>0){q.taken.food+=n;r.load={k:'food',n};}}
     else{const k=['food','wood','stone'].sort((a,b)=>(S[b]-(b==='food'?-8:0))-(S[a]-(a==='food'?-8:0)))[0],n=Math.min(K.load+U.load,Math.floor(S[k]),left);if(n>0){S[k]-=n;q.taken[k]+=n;r.load={k,n};emit('took',{x:r.x,z:r.z,k,n});}}
     r.pose='';const o=r.from||q.from;r.goal=r.load?null:{kind:'out',x:o.x,z:o.z};if(!r.load)go(r,o.x,o.z);}}
  // a keg of black powder: set down, lit, and whoever carried it runs the other way for good
  function fuse(r,dt){r.pose='kneel';r.path=null;r.lit=(r.lit||0)+dt;if(r.lit<1.1)return;r.gone=true;R().spent++;const P=lv().blast;blast(r.x,r.z,5.2*P,170*P,95*P,20*P);}
  function blast(x,z,rad,wall,house,hurt){const q=R();emit('blast',{x,z,r:rad});for(const b of [...S.buildings]){if(!b.done||b.kind==='temple'||b.kind==='shrine'||b.kind==='bridge')continue;const d=b.ends?root.ValleyWalls.toSegment(x,z,b.ends.slice(0,2),b.ends.slice(2)):Math.max(0,dist(b.x,b.z,x,z)-(W.foot(b)||1.5));if(d>rad)continue;const k=1-.6*d/rad;if(b.kind==='trap'){b.hp=30;continue;}fell(b,(b.ends?wall:house)*k);}
   for(const f of W.mine())if(!f.inside&&!f.away&&!f.held&&dist(f.x,f.z,x,z)<rad*.8)wounded(f,hurt);for(const r of live())if(dist(r.x,r.z,x,z)<rad*.5/lv().blast){r.stun=Math.max(r.stun,1.5);}}
  // a blow to a building, counted
  function fell(b,n){const q=R(),was=b.done,name=W.KINDS[b.kind].name[(b.tier||1)-1].toLowerCase(),wall=!!b.ends;W.raze(b,n*LED.fell/(wall?lv().wall:1));if(was&&(!b.done||!W.building(b.id))){q.broke.push(name);if(!wall)q.razed++;}}
  function smash(r,b,K){if(r.strike>0)return;r.strike=1.3;const was=b.done,name=W.KINDS[b.kind].name[(b.tier||1)-1].toLowerCase();void was;void name;if(R().by==='replay')return;const hard=K.smash*r.power*up(r.kind).smash;if(R().by==='rival')W.raze(b,hard/(b.ends?lv().wall:1));else fell(b,hard*(b.ends?1:1.6));if(R().by==='rival'&&was&&(!b.done||!W.building(b.id)))R().broke.push(name);}

  // ------------------------------------------------------------------ the god takes a hand
  function power(id,x,z,dt=0){const q=R();if(!q)return;let n=0;const ghosts=q.by==='rival';for(const r of raiders()){if(r.gone||r.down&&!(id==='miracle'&&r.who))continue;const d=dist(r.x,r.z,x,z);
    if(id==='lightning'&&ghosts){if(d<3.2){blow(null,r,120);n++;}else if(d<10){r.stun=Math.max(r.stun,4.5);n++;}}
    if(id==='quake'&&ghosts&&d<18){r.stun=Math.max(r.stun,5);blow(null,r,34);n++;}
    if(id==='plague'&&ghosts&&d<8){blow(null,r,42);r.pace*=.7;n++;}
    if(id==='miracle'&&ghosts&&d<12){if(r.who)back(r);else blow(null,r,80);n++;}
    if(id==='sun'&&ghosts&&d<9.5){blow(null,r,dt*9);n++;}
    if(id==='rain'&&ghosts&&d<9.5)r.wet=now()+6;
    if(id==='growth'&&ghosts&&d<8.5){r.stun=Math.max(r.stun,7);n++;}
    if(id==='bless'&&!ghosts&&d<7){r.hp=Math.min(r.max,r.hp+40);n++;}}
   if(ghosts){if(id==='bless')for(const f of W.mine())if(dist(f.x,f.z,x,z)<7){f.health=100;S.emboldened=now()+30;n++;}if(n)q.helped+=dt?dt*.2:1;}
   else{if(id==='growth')for(const f of W.mine())if(!f.inside&&dist(f.x,f.z,x,z)<8.5){if(!f.up)f.brain().react('cower',{for:6,power:9},W.ctx);n++;}
    if(id==='lightning'){for(const f of W.mine())if(!f.inside&&dist(f.x,f.z,x,z)<4){wounded(f,55);n++;}for(const b of [...S.buildings])if(b.done&&(b.ends?root.ValleyWalls.toSegment(x,z,b.ends.slice(0,2),b.ends.slice(2))<2:dist(b.x,b.z,x,z)<(W.foot(b)||2)+1)){if(b.ends)W.raze(b,60/lv().wall);else b.hp=Math.max(26,b.hp-40/W.tough(b));emit('shake',{id:b.id});n++;}}
    if(id==='quake')for(const b of [...S.buildings])if(b.done&&dist(b.x,b.z,x,z)<11){if(b.ends)W.raze(b,95/lv().wall);else b.hp=Math.max(26,b.hp-18/W.tough(b));n++;}}
   return n;}
  // in a raid on another village you have a small purse of faith and four powers; everything goes through here, so a list of
  // [step, power, x, z] plays the raid again exactly
  function cast(id,x,z){const q=R();if(!q||q.over)return {ok:false,why:'gone'};if(!COST[id]||id==='bomb'&&!q.kit?.bomb)return {ok:false,why:'locked'};if(q.purse<COST[id])return {ok:false,why:'faith'};q.purse-=COST[id];if(id==='bomb'){const P=lv().blast;blast(x,z,4.4*P,150*P,80*P,26*P);return {ok:true};}emit(id==='growth'?'growth':id,{x,z,r:{lightning:2.4,bless:6,growth:8,quake:11}[id]});power(id,x,z);return {ok:true};}
  function order(o){const q=R();if(!q||!ORDERS.includes(o))return false;q.order=o;if(o==='home'&&q.reserve)q.reserve.length=0;for(const r of live()){r.goal=null;r.next=0;}emit('order',{o});return true;}
  // a lost one who wakes up among their own people
  function back(r){const f=W.byId(r.who);r.gone=true;r.who=0;if(!f)return;f.away=false;f.inside=0;f.x=r.x;f.z=r.z;f.brain().hold(false);W.win(f,36,6);f.health=Math.max(30,f.health);R().won=[...(R().won||[]),f.name];folk.remember(f,`I came back at night to rob my own people.${r.by?` ${r.by} knocked me down.`:''}`,-7);f.brain().react('lie',{for:6,power:5},W.ctx);}

  // ------------------------------------------------------------------ the hand can pick a raider up, too
  function tumble(r,dt){const q=r.fall;q.vy-=14*dt;r.x+=q.vx*dt;r.z+=q.vz*dt;r.y+=q.vy*dt;const g=Math.max(-.4,L.height(r.x,r.z));if(r.y>g)return;r.y=g;r.fall=null;r.pose='';r.goal=null;const wet=L.height(r.x,r.z)<0,force=Math.max(0,-q.vy*.9+q.speed*.8-8.5);
   if(wet){emit('splash',{x:r.x,z:r.z});r.gone=true;if(r.who)back(r);R().fell++;if(r.load){give(r.load);r.load=null;}return;}if(force>0){emit('thud',{x:r.x,z:r.z,force});blow(null,r,force*9);R().helped+=.5;}if(!r.down)r.stun=2.5;
   const c=L.nearest(r.x,r.z,way,open);if(c>=0&&(!ground(r.x,r.z)||blocked[cell(r.x,r.z)])){[r.x,r.z]=L.centre(c);}}

  // ------------------------------------------------------------------ the recording: enough to show it again, not to play it again
  const rec={data:null,wait:0,
   start(snapshot){this.data={v:1,hz:HZ,frames:0,who:{},ev:[],snap:snapshot};this.wait=0;this.last=new Map();this.seen=0;},
   add(dt){const d=this.data;if(!d)return;this.wait-=dt;if(this.wait>0)return;this.wait+=1/HZ;const k=d.frames++;
    const put=f=>{let w=d.who[f.id];if(!w){w=d.who[f.id]={n:f.name,b:f.body,c:f.tint,g:f.raider?f.god==='raid'?3:2:f.god==='quiet'?1:0,k:f.raider?f.kind:'',s:f.raider?1:Math.round(folk.size(f)*100)/100,d:[]};}
     const hid=f.inside||f.gone||f.away?1:0,pose=f.path?.length&&!f.halt?(f.run?2:1):Math.max(0,POSES.indexOf(f.pose)),a=hid?[0,0,0,0,1,0]:[Math.round(f.x*10),Math.round(f.z*10),Math.round((((f.yaw%6.2832)+6.2832)%6.2832)*10),pose,0,Math.round((f.up||Math.max(0,f.y-Math.max(0,L.height(f.x,f.z)))*(f.held||f.fall?1:0))*10)+(f.load?1000:0)],s=a.join();if(this.last.get(f.id)!==s){this.last.set(f.id,s);w.d.push(k,...a);}};
    for(const f of S.followers)put(f);for(const r of raiders())put(r);},
   event(e){const d=this.data;if(!d||!KEEP.has(e.type))return;const o={f:d.frames};for(const q in e)if(typeof e[q]!=='object')o[q]=typeof e[q]==='number'?Math.round(e[q]*10)/10:e[q];d.ev.push(o);}};
  const KEEP=new Set(['raid','alarm','shot','hit','felled','downed','rescued','trapped','razed','shake','took','escaped','lightning','quake','growth','bless','miracle','plague','splash','thud','die','order','say','raidEnd','won','blast','drop']);

  // ------------------------------------------------------------------ every step of it
  function tick(dt){const q=R();if(!q)return false;q.t+=dt;
   if(!q.seen){const eyes=S.buildings.some(b=>b.kind==='tower'&&b.done)?1:0;for(const r of live()){if(q.t>26||W.works.lookout(r.x,r.z)||W.mine().some(f=>!f.inside&&!f.away&&dist(f.x,f.z,r.x,r.z)<15)||!eyes&&dist(r.x,r.z,L.HEARTH.x,L.HEARTH.z)<24){alarm();break;}}}
   rouse();
   for(let i=flying.length-1;i>=0;i--){const s=flying[i];if(s.at>now())continue;flying.splice(i,1);if(!s.n)continue;if(s.back){const f=W.byId(s.r);if(f&&!f.inside)wounded(f,s.n);}else{const r=find(s.r);if(r)blow(W.byId(s.f),r,s.n);}}
   for(const r of raiders()){if(r.gone)continue;if(r.fall){tumble(r,dt);continue;}if(r.down){if(q.t-r.down>3.5){if(r.who)back(r);else{r.gone=true;emit('faded',{x:r.x,z:r.z});}}continue;}act(r,dt);if(!r.halt&&!r.stun){const wet=r.wet>now()?.7:1,run=r.load?.9:1,p=r.pace;r.pace=p*wet*run;W.move(r,dt);r.pace=p;}}
   const up=live(),lost=1-up.length/q.size,waiting=q.reserve?.length&&q.phase!=='going'&&q.t<LIMIT-40;
   if(q.phase!=='going'&&(q.fell>=Math.ceil((q.size-q.spent)*.62)&&!waiting||q.t>LIMIT-35||q.home>=q.cap&&!lv().stay||q.by==='rival'&&hour()>5&&hour()<12)){q.phase='going';for(const r of up){r.goal=null;r.next=0;}emit('retreat',{});}void lost;
   rec.add(dt);if(!raiders().some(r=>!r.gone)&&!waiting||q.t>LIMIT)finish();return true;}
  function finish(){const q=R();for(const r of raiders())if(r.who){const f=W.byId(r.who);if(f){f.away=false;f.inside=0;f.brain().hold(false);f.brain().think(W.ctx);}}
   flying.length=0;const n=q.taken.food+q.taken.wood+q.taken.stone,ruin=q.stood?Math.round(Math.min(1,q.razed/q.stood)*100):0,lost=q.by==='player'?n>q.cap*.6||ruin>=50:n>q.cap*.6||q.broke.filter(b=>!/wall|palis|gate/i.test(b)).length>0,heroes=Object.entries(q.heroes).sort((a,b)=>b[1]-a[1]).map(([id])=>W.byId(+id)?.name).filter(Boolean).slice(0,3);
   const sum={id:q.id,by:q.by,d:day(),side:q.side,x:Math.round(cross.x),z:Math.round(cross.z),size:q.size,fell:q.fell,taken:{...q.taken},share:q.cap?Math.round(n/q.cap*100):0,ruin,razed:q.razed,stars:q.by==='player'?(ruin>=40?1:0)+(ruin>=75?1:0)+(n>=q.cap*.6?1:0):0,broke:q.broke.slice(0,8),hurt:q.hurt.slice(0,12),dead:q.dead,won:q.won||[],heroes,saved:q.saved||0,lost,helped:q.helped>0,fallen:q.by==='player'?raiders().filter(r=>r.down).map(r=>r.name):[],t:Math.round(q.t)};
   emit('raidEnd',{sum});const recording=rec.data;rec.data=null;S.raid=null;for(const f of W.mine())if(['defend','hide','shore','rescue','lie'].includes(f.brain().reacting()))f.brain().calm(W.ctx);W.raidOver(sum,recording);}
  // where they came through: the place raiders first came within reach of the houses; next time the village looks there
  const cross={get x(){const q=R();return L.HEARTH.x+(q.from.x-L.HEARTH.x)*.42;},get z(){const q=R();return L.HEARTH.z+(q.from.z-L.HEARTH.z)*.42;}};
  return {begin,tick,power,cast,order,drop,find,live,nerve,duty,ACTIONS,rec};
 }
 // A recording shown again: a village from the snapshot whose own clock never runs; its people are moved from the frames.
 //   const p = ValleyRaid.player(recording, saved => ValleySim.create({saved}));  p.to(seconds) -> events since the last call
 function player(rec,make){
  const W=7,length=rec.frames/rec.hz;let sim=null,at=0,ev=0,list=[];
  function reset(){sim=make(JSON.parse(rec.snap));const S=sim.state;at=0;ev=0;list=[];S.raid={by:'replay',t:0,raiders:[],taken:{food:0,wood:0,stone:0},from:{x:0,z:0},seen:false,size:0,fell:0};
   for(const id in rec.who){const w=rec.who[id];let f=sim.byId(+id);if(w.g>=2){f={id:+id,raider:true,name:w.n,body:w.b,tint:w.c,god:w.g===3?'raid':'quiet',kind:w.k,x:0,z:0,y:0,yaw:0,pose:'',path:null,hp:1,max:1,load:null,inside:0,gone:true,size:1,pace:KINDS[w.k]?.pace||1};S.raid.raiders.push(f);S.raid.size++;}if(f)list.push({f,d:w.d,i:-W});}
   const shown=new Set(list.map(q=>q.f.id));for(const f of S.followers)if(!shown.has(f.id))f.inside=-1;api.sim=sim;apply(0);}
  const WALK=[[0,0]];
  function apply(k){for(const q of list){const {f,d}=q;while(q.i+W<d.length&&d[q.i+W]<=k)q.i+=W;const i=q.i;if(i<0){if(f.raider)f.gone=true;else f.inside=-1;continue;}
    const hid=d[i+5];if(f.raider)f.gone=!!hid;else f.inside=hid?-1:0;if(hid)continue;const j=i+W,next=j<d.length&&!d[j+5]?d[j]:0,m=next&&k>next-1?Math.min(1,k-(next-1)):0;
    f.x=(d[i+1]+(m?(d[j+1]-d[i+1])*m:0))/10;f.z=(d[i+2]+(m?(d[j+2]-d[i+2])*m:0))/10;f.yaw=d[i+3]/10;const pose=d[i+4],e=d[i+6];f.path=pose===1||pose===2?WALK:null;f.run=pose===2;f.pose=POSES[pose]||'';f.up=(e%1000)/10;f.load=e>=1000?{k:'food',n:3}:null;}}
  function change(e){const S=sim.state,q=S.raid;if(e.type==='razed'){const b=sim.building(e.id);if(b){if(e.wall){b.done=false;b.work=sim.costOf(b).work*.3;b.woodIn=b.stoneIn=0;}else S.buildings.splice(S.buildings.indexOf(b),1);}}
   else if(e.type==='took'){q.taken[e.k]+=e.n;S[e.k]=Math.max(0,S[e.k]-e.n);}else if(e.type==='felled')q.fell++;else if(e.type==='raid'){q.side=e.side;q.from={x:e.x,z:e.z};}else if(e.type==='alarm')q.seen=true;}
  function to(sec){sec=clamp(sec,0,length);const out=[];if(sec<at-.01)reset();const jump=sec-at>2;sim.state.t+=sec-at;sim.state.raid.t=sec;at=sec;const k=sec*rec.hz;while(ev<rec.ev.length&&rec.ev[ev].f<=k){const e=rec.ev[ev++];change(e);if(!jump)out.push(e);}apply(k);return out;}
  const api={sim:null,length,to,get at(){return at;}};reset();return api;
 }
 root.ValleyRaid={create,player,KINDS,COST,PURSE,ORDERS,TROOPS,LIMIT,HZ,POSES};
})(typeof window!=='undefined'?window:globalThis);
