'use strict';
// What the people of Thy Valley build, and how they decide (valley.html): the catalogue with its tiers, a score for every
// piece of ground, and the council where they propose, argue and vote. Nothing is placed by the player: you set
// commandments, point at ground, or forbid. Pure logic: no THREE, no DOM, no clock, no Math.random.
//
//   const works = ValleyWorks.create(W)
//   works.tick()                 opens a council when hands are free, hears proposals, decides
//   works.answer(id, {choice, say}, ai)   a choice for the council's speaker from outside (an AI mind); checked, may be refused
//   works.forbid(id) / works.suggest(x, z) / works.command(law)
//
// Why two villages differ: each person scores every project by what the village lacks, by their own character and trade,
// by what they remember, and by how much they care what you command; and each has a taste in ground. The first elder to
// speak also settles the lay of the houses (round the fire, along a street, in family clusters, up the slopes).
(function(root){
 const L=root.ValleyLand,clamp=(n,a=0,b=1)=>n<a?a:n>b?b:n;
 // foot: blocked radius. span: room it needs around itself. Costs are for that tier alone, over the one before.
 const KINDS={
  hut:{name:['Hut','House','Great house'],foot:3,span:3.6,beds:[3,4,6],max:18,cost:[{wood:8,work:40},{wood:10,stone:8,work:64},{wood:14,stone:20,work:110}]},
  farm:{name:['Field','Watered field'],foot:0,span:5.3,max:12,cost:[{wood:2,work:22},{wood:4,stone:8,work:40}]},
  store:{name:['Grain store','Storehouse','Great barn'],foot:2.6,span:3.4,max:3,cost:[{wood:12,stone:2,work:54},{wood:12,stone:14,work:84},{wood:16,stone:26,work:130}]},
  armory:{name:['Armory','Great armory','War hall'],foot:3,span:3.8,max:1,cost:[{wood:16,stone:6,work:70},{wood:14,stone:22,work:110},{wood:18,stone:36,work:170}]},
  workshop:{name:['Work shed','Workshop','Forge hall'],foot:3,span:3.8,max:1,cost:[{wood:14,stone:4,work:60},{wood:12,stone:18,work:96},{wood:16,stone:30,work:150}]},
  tower:{name:['Lookout','Watchtower','Stone tower'],foot:1.7,span:2.6,max:6,cost:[{wood:12,work:48},{wood:14,stone:12,work:84},{wood:8,stone:36,work:140}]},
  orchard:{name:['Orchard'],foot:0,span:4.6,max:3,cost:[{wood:3,work:26}]},
  library:{name:['Reading room','Library'],foot:3,span:3.9,max:1,cost:[{wood:12,stone:4,work:56},{wood:14,stone:22,work:110}]},
  table:{name:['Long table'],foot:2.2,span:3.2,max:1,cost:[{wood:9,work:34}]},
  monument:{name:['Standing stone'],foot:1.2,span:2.4,max:4,cost:[{stone:10,work:44}]},
  shrine:{name:['Shrine'],foot:3.2,span:4.4,max:1,cost:[{wood:6,stone:8,work:80}]},
  temple:{name:['Temple'],foot:10.6,span:12,max:1,cost:[{wood:24,stone:36,work:310}]},...root.ValleyWalls.KINDS,...(root.ValleySociety?.KINDS||{})};
 const LAWS={
  grain:{name:'Fill the granary',text:'Fields and stores before all else.',wants:{farm:.75,store:.6,orchard:.35}},
  homes:{name:'A roof for everyone',text:'Nobody sleeps by the fire.',wants:{hut:.9,upgrade:.2}},
  watch:{name:'Keep watch',text:'Towers, walls, and eyes open at night.',wants:{tower:.8,wall:.95,trap:.6,gate:.6,armory:.8}},
  worship:{name:'Raise my name',text:'Shrine, temple and standing stones.',wants:{shrine:.8,temple:.8,monument:.7}},
  craft:{name:'Learn your crafts',text:'Workshops, better houses, teaching.',wants:{workshop:.85,upgrade:.6,bridge:.3}},
  welcome:{name:'Open the pass',text:'Strangers are to be fed and housed.',wants:{hut:.35,table:.5,orchard:.2}},
  labour:{name:'Work until dark',text:'More gets done. They will not thank you.',wants:{}},
  trees:{name:'Spare the trees',text:'No living tree is cut while stone will do.',wants:{monument:.2,orchard:.5}}};
 const STYLES={ring:'round the fire',street:'along one street',clusters:'in family clusters',terraces:'up on the slopes'};
 const SIDES=['north','north-east','east','south-east','south','south-west','west','north-west'];
 const side=(x,z)=>SIDES[Math.round((Math.atan2(x-L.HEARTH.x,-(z-L.HEARTH.z))+6.2832)/(Math.PI/4))%8];
 const where=(x,z)=>{const d=Math.hypot(x-L.HEARTH.x,z-L.HEARTH.z);return L.riverGap(x,z)<13?'by the river':d<12?'near the fire':L.height(x,z)>5?'on the high ground':`to the ${side(x,z)}`;};

 function create(W){
  const {S,rnd,now,day,hour,emit,note,folk,open}=W,walls=W.walls=root.ValleyWalls.create(W),SOLO=new Set(['wall','gate','trap','bridge']);
  S.laws??=[];S.plan??=null;S.council??=null;S.attacks??=[];S.wish??=null;S.banned??=[];
  const all=()=>[...S.buildings,...S.farms],count=(kind,t)=>(kind==='farm'?S.farms:S.buildings).filter(b=>b.kind===kind&&(!t||b.done)).length,tierOf=kind=>Math.max(0,...all().filter(b=>b.kind===kind&&b.done).map(b=>b.tier||1));
  const unfinished=()=>all().filter(b=>!b.done||b.up),works_=()=>new Set(unfinished().map(b=>b.run||b.id)).size,homely=()=>all().filter(b=>!SOLO.has(b.kind));
  const dist=(a,b,c,d)=>Math.hypot(a-c,b-d),reach=()=>20+Math.min(W.one('bridge')?46:30,homely().length*1.35);
  const law=k=>S.laws.includes(k),asks=kind=>S.laws.reduce((s,k)=>s+(LAWS[k].wants[kind]||0),0);

  // ------------------------------------------------------------------ what the village lacks, 0 to about 1.5
  function lack(kind){
   const n=W.mine().length,beds=W.beds(),c=count(kind);if(KINDS[kind]&&c>=KINDS[kind].max)return 0;
   switch(kind){
    case 'farm':{const room=n/3.3-c;return clamp(room*.62+(S.food<n*2?.35:0)-(S.food>n*9?.5:0),0,1.4);}
    case 'hut':{const pend=S.buildings.filter(b=>b.kind==='hut'&&!b.done).length*3,short=n+S.cradle.length+1-beds-pend;return short<=0?0:clamp(.28+short*.19,0,1.35);}
    case 'store':return c&&S.buildings.some(b=>b.kind==='store'&&!b.done)?0:clamp(n>=5?Math.max(S.food/W.cap('food'),S.wood/W.cap('wood'),S.stone/W.cap('stone'))*1.15-.35-c*.2:0,0,1.1);
    case 'workshop':return n>=6&&count('hut',true)>=2?.62:0;
    case 'armory':return n>=8&&count('hut',true)>=3?(law('watch')&&S.attacks?.length?.5:0):0;
    case 'tower':{const came=S.attacks.filter(a=>day()-a.d<6).length;return n<6?0:clamp((S.rival.known?.34:.1)+came*.35-c*(came?.24:.34),0,1.3);}
    case 'shrine':return n>=6&&count('hut',true)>=2?1.15:0;
    case 'temple':return W.one('shrine')&&n>=12?1.3:0;
    case 'monument':return n>=8&&W.one('shrine')&&S.food>n*1.4&&!S.buildings.some(b=>b.kind==='monument'&&!b.done)?.16-c*.12:0;
    case 'orchard':return n>=6?.2-c*.14:0;
    case 'table':return n>=8?.24:0;
    case 'library':return n>=6&&count('hut',true)>=2&&!c?W.learning?.need()||0:0;
    // walls cost the village a week of evenings; they want them once somebody has come over in the night
    case 'wall':{if(n<7||S.ring&&!walls.missing()||all().some(b=>b.seg>=0&&!b.done))return 0;const came=S.attacks.filter(a=>day()-a.d<7),part=S.ring?1-walls.missing()/walls.POSTS:0;return clamp((S.rival.known?.2:.04)+came.length*.3+came.filter(a=>a.lost).length*.25+(part>0?.22:0),0,1.35);}
    case 'trap':{const came=S.attacks.length;return came&&n>=7?clamp(.2+came*.12-c*.16,0,.8):0;}
    case 'cloister':case 'mill':case 'shack':return W.society?.need(kind)||0;
    case 'bridge':return n>=13&&tierOf('workshop')?clamp(.2+(n-13)*.03,0,.7):0;
   }return 0;}
  const LACK={armory:()=>S.attacks?.length?'they will come again, and we fight with hoes':'spears should hang somewhere dry',cloister:()=>'the monks need somewhere quiet',mill:()=>'the river can grind for us now',shack:()=>'we had nowhere else',farm:()=>S.food<W.mine().length*2?'the pots are nearly empty':'there are more mouths than fields',hut:()=>{const k=W.mine().length-W.beds();return k>0?`${k} of us sleep${k===1?'s':''} by the fire`:'more will come over the pass';},store:()=>'what we gather lies in the open',workshop:()=>'we build with bare hands',tower:()=>{const a=[...S.attacks].reverse()[0];return a?`they came from the ${a.side}`:'nobody watches the dark';},shrine:()=>'we have nowhere to pray but the fire pit',temple:()=>'we are enough, and owe you a house',monument:()=>'a stone outlasts us',orchard:()=>'children should have fruit',table:()=>'we never eat together',library:()=>'the books lie out in the rain',wall:()=>{const a=S.attacks.at(-1);return a?`they came from the ${a.side}, and nothing stood in the way`:'the dark has no door';},trap:()=>'the ground can fight too',bridge:()=>'there is good land on the other side',upgrade:()=>'the old one will not last'};

  // ------------------------------------------------------------------ ground
  function fits(kind,x,z,ignore){const K=KINDS[kind],r=K.span;if(Math.hypot(x,z)>60)return false;
   if(dist(x,z,L.HEARTH.x,L.HEARTH.z)<6.4+r*.55||dist(x,z,L.QUIET.x,L.QUIET.z)<24||dist(x,z,L.PASS.x,L.PASS.z)<9||dist(x,z,L.QUARRY.x,L.QUARRY.z)<9+r||kind!=='temple'&&dist(x,z,L.TEMPLE.x,L.TEMPLE.z)<12.5+r)return false;
   let lo=99,hi=-99;for(let a=0;a<8;a++){const px=x+Math.cos(a*.785)*r*.9,pz=z+Math.sin(a*.785)*r*.9,c=L.index(px,pz),h=L.height(px,pz);if(c<0||!open[c]||!W.reachable(c))return false;lo=Math.min(lo,h);hi=Math.max(hi,h);}
   if(hi-lo>(kind==='farm'?.85:kind==='tower'||kind==='monument'||kind==='trap'?1.9:1.15)||lo<.55)return false;
   if(S.ring&&walls.upTo(x,z)<(kind==='farm'?5.4:r+.9)||dist(x,z,root.ValleyWalls.BRIDGE.x0,root.ValleyWalls.BRIDGE.z)<r+3||dist(x,z,root.ValleyWalls.BRIDGE.x1,root.ValleyWalls.BRIDGE.z)<r+3)return false;
   for(const b of all()){if(b===ignore||b.seg>=0||b.kind==='bridge')continue;const gap=r+(KINDS[b.kind]?.span||3)+(kind==='farm'&&b.kind==='farm'?-1.1:.5);if(kind==='farm'&&b.kind==='farm'){if(Math.abs(b.x-x)<8.9&&Math.abs(b.z-z)<7.1)return false;}else if(dist(b.x,b.z,x,z)<gap)return false;}
   return true;}
  // How good this ground is for that, in the eyes of f. Roughly 0 to 2.
  function ground(kind,x,z,f){
   const H=L.HEARTH,d=dist(x,z,H.x,H.z),h=L.height(x,z),near=r=>clamp(1-d/r),river=L.riverGap(x,z);let v=0;
   for(const t of S.trees)if(dist(t.x,t.z,x,z)<KINDS[kind].span+.6)v-=.12;
   const taste=f?.taste;if(kind==='hut'||kind==='table'||kind==='monument'||kind==='orchard'){v+=taste==='centre'?near(30)*.4:taste==='hill'?clamp((h-2)/4)*.6:taste==='river'?clamp(1-Math.abs(river-13)/16)*.6:taste==='edge'?clamp(d/34)*.5:taste==='woods'?clamp(S.trees.filter(t=>dist(t.x,t.z,x,z)<11).length/5)*.6:taste==='fields'?clamp(1-Math.min(30,...S.farms.map(q=>dist(q.x,q.z,x,z)))/24)*.5:0;}
   if(kind==='hut'){const homes=S.buildings.filter(b=>b.kind==='hut'),P=S.plan||{style:'ring',angle:0};
    if(P.style==='ring'){const ring=homes.length<6?12.5:homes.length<13?20:27;v+=1-Math.abs(d-ring)/9;}
    else if(P.style==='street'){const s=Math.sin(P.angle),c=Math.cos(P.angle),along=(x-H.x)*s+(z-H.z)*c,off=Math.abs((x-H.x)*c-(z-H.z)*s);v+=1.1-Math.abs(off-5.6)/5-Math.abs(along)*.014;}
    else if(P.style==='clusters'){const own=f&&homes.filter(b=>W.mine().some(o=>o.home===b.id&&(folk.tie(f,o)>25||folk.kin(f,o)))),q=(own?.length?own:homes).map(b=>dist(b.x,b.z,x,z)).sort((a,b)=>a-b),crowd=homes.filter(b=>dist(b.x,b.z,x,z)<11).length;v+=(q.length?1-Math.abs(q[0]-8)/8:near(30))-(crowd>2?.9:0)+near(50)*.4;}
    else v+=clamp((h-1.6)/3.5)*1.1+near(46)*.6;
    for(const q of S.attacks)v-=clamp(1-dist(x,z,q.x,q.z)/13)*.35;}
   else if(kind==='farm')v+=clamp(1-Math.abs(river-11)/22)*.8+near(44)*.8+(S.farms.some(q=>dist(q.x,q.z,x,z)<10)?.25:0)-clamp((h-3)/3)*.6;
   else if(kind==='store')v+=near(26)*.8+clamp(1-Math.min(40,...S.farms.map(q=>dist(q.x,q.z,x,z)))/26)*.6;
   else if(kind==='library')v+=near(32)*1.2+near(75)*1.6;
   else if(W.society?.KINDS[kind])v+=W.society.score(kind,{x,z,d,river,near});
   else if(kind==='workshop')v+=near(30)*.8+clamp(1-dist(x,z,L.QUARRY.x,L.QUARRY.z)/70)*.5;
   else if(kind==='tower'){v+=clamp(1-Math.abs(d-25)/16)*.7+clamp((h-2)/6)*.5;const t=S.buildings.filter(b=>b.kind==='tower').map(b=>dist(b.x,b.z,x,z));if(t.length)v+=clamp(Math.min(...t)/34)*.8-.4;const q=S.attacks.slice(-5);if(q.length)v+=q.reduce((s,a)=>s+clamp(1-dist(x,z,a.x,a.z)/30),0)/q.length*1.2;else v+=clamp(1-dist(x,z,L.QUIET.x,L.QUIET.z)/70)*.5;}
   else if(kind==='shrine')v+=clamp(1-Math.abs(d-13)/9)*.9+clamp((h-1.8)/3)*.5+clamp((H.z-z)/24)*.35;
   else if(kind==='monument')v+=clamp((h-2)/5)*.8+clamp(1-Math.abs(d-24)/20)*.5;
   else if(kind==='orchard')v+=clamp(1-Math.abs(d-22)/18)*.6;else if(kind==='table')v+=clamp(1-Math.abs(d-11)/10);
   else if(kind==='trap'){const out=walls.inside(x,z)?-.6:0,u=S.ring?walls.upTo(x,z):Math.abs(d-26);v+=out+clamp(1-Math.abs(u-4)/9)*.7;const q=S.attacks.slice(-4);if(q.length)v+=q.reduce((s,a)=>s+clamp(1-dist(x,z,a.x,a.z)/22),0)/q.length*1.5;}
   if(S.ring&&kind!=='trap'&&kind!=='farm'&&!walls.inside(x,z))v-=kind==='tower'?.3:.7;
   const w=S.wish;if(w&&w.until>now()&&(!w.kind||w.kind===kind)){const q=dist(x,z,w.x,w.z);if(q<12)v+=(1-q/12)*2.2*(f?folk.weigh(f,'obey'):1);}
   for(const b of S.banned)if(b.until>now()&&dist(x,z,b.x,b.z)<9)v-=4;
   return v;}
  function site(kind,f,tries=70){if(kind==='temple')return {x:L.TEMPLE.x,z:L.TEMPLE.z,v:1};if(kind==='wall')return walls.site();if(kind==='bridge')return {x:root.ValleyWalls.BRIDGE.x,z:root.ValleyWalls.BRIDGE.z,v:1};if(kind==='mill'&&W.society){const q=W.society.bank(fits);if(q)return q;}const R=reach();let best=null;const w=S.wish&&S.wish.until>now()?S.wish:null;
   for(let i=0;i<tries;i++){let x,z;if(w&&i%3===0){const a=rnd()*6.283,r=rnd()*8;x=w.x+Math.cos(a)*r;z=w.z+Math.sin(a)*r;}else{const a=rnd()*6.283,r=7+Math.sqrt(rnd())*R;x=L.HEARTH.x+Math.cos(a)*r;z=L.HEARTH.z+Math.sin(a)*r;}if(!fits(kind,x,z))continue;const v=ground(kind,x,z,f)+rnd()*.12;if(!best||v>best.v)best={x:Math.round(x*4)/4,z:Math.round(z*4)/4,v};}
   return best&&fits(kind,best.x,best.z)?best:null;}

  // ------------------------------------------------------------------ what one person wants most, and why
  function rate(f,kind,q){
   const lean=S.food<W.mine().length*1.4&&kind!=='farm'&&kind!=='orchard'?.5:1,need=lean*(kind==='upgrade'?(q?clamp(.22+(W.one('workshop')?.16:0)+(S.stone>W.cap('stone')*.5?.16:0)+clamp((day()-7)*.045,0,.45)-(q.kind==='hut'&&W.mine().some(o=>!o.home)?.3:0),0,1.15):0):lack(kind));if(need<=0)return null;
   // once there are beds and bread for most, they ask for what they dream of
  const settled=count('hut',true)>2&&count('farm',true)>1,own=(folk.wants(f,kind)+(W.learning?.wants(f,kind)||0))*(settled?1.05:.55)*lean,trade=({farmer:{farm:.25,store:.12,orchard:.1},woodcutter:{tower:.08,hut:.06},mason:{monument:.25,shrine:.1,temple:.15,upgrade:.2},builder:{hut:.12,upgrade:.22,workshop:.1},smith:{workshop:.35,upgrade:.1},guard:{tower:.4,wall:.35,trap:.3},healer:{hut:.15,orchard:.2,library:.1},priest:{library:.2,shrine:.35,temple:.3,monument:.25}})[f.trade]?.[kind]||0;
   const faith=clamp((W.love(f)*.8+W.fear(f)-f.doubt*.35)/70,.1,1.25)*folk.weigh(f,'obey'),bidden=asks(kind)*.7*faith+(S.wish?.until>now()&&S.wish.kind===kind?.5*faith:0);
   const u=need+own+trade+bidden,why=bidden>need*.75&&bidden>own?'you commanded it':own>.2&&own>need*.8?({monument:'it should be seen from the pass',table:'a village needs a table',library:'I want to read where it is dry',cloister:'I want somewhere quiet to sit',mill:'I want to see the river do the work',shack:'we need a roof',wall:'I do not sleep well',tower:'I want eyes on the hills',shrine:'you should have a house here',temple:'you should have a house here',workshop:'I want to see how it could be done',store:'I trust what I can count',orchard:'it would be good to plant something',trap:'let them watch their feet',bridge:'I want to know what is over there',hut:'nobody should be cold',farm:'honest work feeds people'})[kind]||LACK[kind]():trade>.2&&trade>need*.7?`I am a ${root.ValleyFolk.TRADES[f.trade].name}, I know what is missing`:LACK[kind]();
   return {u,why,need};}
  const PLAIN=Object.keys(KINDS).filter(k=>k!=='gate');
  function propose(f,taken=[]){
   let best=null;const put=(kind,r,q)=>{if(!r||taken.includes(q?'up'+q.id:kind))return;const u=r.u+rnd()*.14;if(!best||u>best.u)best={kind,u,why:r.why,target:q?.id||0,by:f.id};};
   for(const k of PLAIN){if(S.banned.some(b=>b.kind===k&&b.until>now()&&b.hard))continue;put(k,rate(f,k));}
   const shed=tierOf('workshop');if(shed&&W.mine().length>=7){const cand=all().filter(b=>b.done&&!b.up&&b.hp>70&&(b.tier||1)<KINDS[b.kind].cost.length&&((b.tier||1)<=shed-(b.kind==='workshop'?0:0)||b.kind==='workshop')&&!S.banned.some(q=>q.id===b.id&&q.until>now()));cand.sort((a,b)=>(a.tier||1)-(b.tier||1)+((a.seg>=0)-(b.seg>=0))*(S.attacks.some(q=>day()-q.d<4)?-.6:.6)+((b.id===f.home)-(a.id===f.home))*.5);if(cand[0])put('upgrade',rate(f,'upgrade',cand[0]),cand[0]);}
   return best;}
  const nameOf=o=>{if(o.kind==='upgrade'){const b=W.building2(o.target);return b?KINDS[b.kind].name[b.tier||1]:'Better building';}return KINDS[o.kind].name[0];};

  // ------------------------------------------------------------------ the council
  const weight=f=>folk.skill(f,'speak')*.5+Math.min(60,folk.age(f))*.45+(folk.old(f)?14:0)+folk.friends(f).length*4+(f.trade==='priest'?8:0);
  const limit=()=>{const n=W.mine().length;return n>22?4:n>9?3:n>5?2:1;};
  function convene(){
   const n=W.mine().length,m=W.mine().filter(f=>folk.adult(f)&&f.sick<=0&&!f.held&&!f.fall&&!f.drift&&!f.leaving&&!f.inside&&!f.brain().reacting()&&!f.load).sort((a,b)=>weight(b)-weight(a));if(!m.length)return;
   // the elders, and whoever else has the strongest wish
   const voices=[],seen=[];for(const f of m.slice(0,9)){const p=propose(f,seen);if(p){p.f=f;voices.push(p);}}if(!voices.length)return;
   voices.sort((a,b)=>b.u-a.u);const options=[];for(const p of voices){if(options.length>=3)break;if(options.some(o=>o.kind===p.kind&&(o.kind!=='upgrade'||o.target===p.target)))continue;let at;if(p.kind==='upgrade'){const b=W.building2(p.target);at={x:b.x,z:b.z,v:1};}else at=site(p.kind,p.f);if(!at)continue;options.push({key:'ABC'[options.length],kind:p.kind,target:p.target,x:at.x,z:at.z,run:at.run||0,by:p.by,u:p.u,why:p.why,name:nameOf(p),where:where(at.x,at.z),votes:[]});}
   if(!options.length)return;
   if(!S.plan){const f=m[0],t=f.taste,style=t==='hill'||t==='woods'?'terraces':t==='river'||t==='fields'?'street':t==='edge'?'clusters':'ring';S.plan={style,by:f.name,angle:rnd()*3.1416};note(`${f.name} says the houses should stand ${STYLES[style]}, and nobody objects.`,'');}
   const speakers=[...new Set(options.map(o=>o.by))],sit=[...speakers,...m.map(f=>f.id).filter(id=>!speakers.includes(id))].slice(0,Math.min(n,n>14?6:n>7?4:3)),head=sit.map(W.byId).sort((a,b)=>weight(b)-weight(a))[0];
   S.council={id:S.nextId++,at:now(),options,sit,head:head.id,step:0,until:now()+30};
   sit.forEach((id,i)=>{const f=W.byId(id);f.brain().react('council',{for:34,power:.5,seat:i,of:sit.length},W.ctx);});
   emit('council',{id:S.council.id});
   W.ask('council',{head:head.id,options:options.map(o=>({key:o.key,kind:o.kind,name:o.name,where:o.where,why:o.why,by:o.by})),id:S.council.id},25);}
  function vote(C){
   for(const o of C.options)o.votes=[];
   for(const id of C.sit){const f=W.byId(id);if(!f)continue;let best=null,bv=-9;for(const o of C.options){if(o.no)continue;const q=o.kind==='upgrade'?W.building2(o.target):null,r=rate(f,o.kind,q),by=W.byId(o.by),v=(r?.u||0)+(by&&by!==f?folk.tie(f,by)*.005:.35);if(v>bv){bv=v;best=o;}}if(best)best.votes.push(id);}}
  function disband(C){S.council=null;S.last.council=now();for(const id of C.sit){const f=W.byId(id);if(f?.brain().reacting()==='council')f.brain().calm(W.ctx);}emit('decided',{id:C.id,none:true});}
  function decide(C){
   S.council=null;S.last.council=now();const live=C.options.filter(o=>!o.no&&W.byId(o.by)&&(o.kind!=='upgrade'||W.building2(o.target)?.done)&&(o.kind==='upgrade'||SOLO.has(o.kind)&&o.kind!=='trap'||(o.kind==='mill'&&W.society?W.society.bankOk(o.x,o.z):fits(o.kind,o.x,o.z))));
   for(const id of C.sit){const f=W.byId(id);if(f?.brain().reacting()==='council')f.brain().calm(W.ctx);}
   if(!live.length){emit('decided',{id:C.id,none:true});return;}
   vote(C);live.sort((a,b)=>b.votes.length-a.votes.length||b.u-a.u);let win=live[0],mind='rule';
   // the speaker's own choice carries, unless the others think it far worse
   if(C.choice){const o=live.find(q=>q.key===C.choice);if(o&&(o===win||o.u>=win.u*.45)){win=o;mind=C.ai?'ai':'rule';}else C.refused=true;}
   const by=W.byId(win.by),lost=live.filter(o=>o!==win);
   for(const o of lost){const f=W.byId(o.by);if(f&&f!==by){folk.remember(f,`I asked for ${a_(o.name)}. They chose ${a_(win.name)}.`,-2);folk.bond(f,by,-between(2,6));if(folk.has(f,'proud')||folk.has(f,'jealous')||rnd()<.12)folk.quarrel(f,by,`the ${win.name.toLowerCase()}`);}}
   for(const id of win.votes){const f=W.byId(id);if(f&&f!==by)folk.bond(f,by,2);}
   folk.remember(by,`The council chose my ${win.name.toLowerCase()} ${win.where}.`,5);
   begin(win,{mind,votes:win.votes.length,of:C.sit.length,head:C.head});emit('decided',{id:C.id,name:win.name,where:win.where,by:by.name,votes:win.votes.length,of:C.sit.length,mind,refused:!!C.refused});}
  const a_=s=>(/^[AEIOU]/.test(s)?'an ':'a ')+s.toLowerCase(),between=(a,b)=>a+(b-a)*rnd();
  function begin(o,{mind='rule',votes=0,of=0}={}){
   const by=W.byId(o.by),card={by:by?.name||'',byId:o.by,why:o.why,votes,of,mind,day:day(),bid:o.why==='you commanded it'};
   if(o.kind==='upgrade'){const b=W.building2(o.target);for(const q of b.run?S.buildings.filter(q=>q.run===b.run&&q!==b&&q.done&&!q.up&&(q.tier||1)===(b.tier||1)):[]){q.up={tier:(q.tier||1)+1,work:0,woodIn:0,stoneIn:0,card};emit('site',{id:q.id});}b.up={tier:(b.tier||1)+1,work:0,woodIn:0,stoneIn:0,card};emit('site',{id:b.id});note(`${by.name} wins them over: the ${KINDS[b.kind].name[(b.tier||1)-1].toLowerCase()} ${where(b.x,b.z)} is to become ${a_(KINDS[b.kind].name[b.tier||1])}.`,'');return b;}
   let yaw;if(o.kind==='hut'&&S.plan?.style==='street'){const s=Math.sin(S.plan.angle),c=Math.cos(S.plan.angle),off=(o.x-L.HEARTH.x)*c-(o.z-L.HEARTH.z)*s;yaw=Math.atan2(-Math.sign(off)*c,Math.sign(off)*s);}
   const b=o.kind==='wall'?walls.raise(o,card):W.place(o.kind,o.x,o.z,{card,...(yaw!==undefined?{yaw}:{})});
   if(S.wish&&S.wish.until>now()&&dist(o.x,o.z,S.wish.x,S.wish.z)<12){S.wish=null;emit('wished',{id:b.id});}
   const t=o.kind==='shrine'?`${by.name} asks for a shrine to you, and they begin.`:o.kind==='temple'?`${by.name} speaks of a temple on the hill, and nobody laughs.`:`${by.name} wins them over: ${a_(o.name)} ${o.where}, because ${o.why==='you commanded it'?'you commanded it':/^I\b/.test(o.why)?`“${o.why}”`:o.why}.`;note(t,o.kind==='temple'?'big':o.kind==='shrine'?'love':'');return b;}
  function tick(){
   const C=S.council;if(S.raid){if(C)disband(C);return;}
   if(C){const t=now()-C.at;
    if(C.step===0&&t>6){C.step=1;vote(C);emit('heard',{id:C.id});const o=C.options[0],f=W.byId(o.by);if(f)folk.speak(f,folk.line('council',o.kind));}
    if(C.step===1&&t>10){C.step=2;const o=C.options[1],f=o&&W.byId(o.by);if(f)folk.speak(f,rnd()<.4?folk.line('oppose'):folk.line('council',o.kind));}
    if(C.step===2&&t>14.5&&(C.choice||!W.waiting(C.id)||now()>C.until)){C.step=3;const f=W.byId(C.head);if(f&&C.say)folk.speak(f,C.say,{ai:C.ai,for:7});C.until=now()+3.5;}
    if(C.step===3&&now()>C.until)decide(C);return;}
   const h=hour();if(h<6.6||h>18.4||S.festival>0||S.raid||now()-(S.last.council||-99)<30)return;
   if(works_()>=limit())return;convene();}
  function answer(id,{choice,say},ai){const C=S.council;if(!C||C.id!==id||C.step>2)return false;if(!C.options.some(o=>o.key===choice&&!o.no))return false;C.choice=choice;C.say=say||'';C.ai=!!ai;return true;}

  // ------------------------------------------------------------------ your part in it
  function forbid(id){// a council option ('A'..'C') or a building not yet finished
   const C=S.council;if(typeof id==='string'){const o=C?.options.find(q=>q.key===id);if(!o||o.no)return {ok:false,why:'gone'};if(S.faith<5)return {ok:false,why:'faith'};S.faith-=5;o.no=true;ban(o.kind,o.x,o.z,o.target);hurtPride(W.byId(o.by),o.name);emit('forbidden',{id});return {ok:true};}
   const b=W.building2(id);if(!b||b.done&&!b.up)return {ok:false,why:'gone'};if(S.faith<8)return {ok:false,why:'faith'};S.faith-=8;const by=W.byId((b.up||b).card?.byId),name=KINDS[b.kind].name[(b.up?.tier||b.tier||1)-1];
   const w=b.up||b;S.wood+=Math.floor((w.woodIn||0)*.7);S.stone+=Math.floor((w.stoneIn||0)*.7);if(b.run){for(const q of S.buildings.filter(q=>q.run===b.run)){if(q.up)q.up=null;else if(!q.done)W.remove(q);}ban(b.done?'upgrade':'wall',b.x,b.z,b.id);}else if(b.up){b.up=null;ban('upgrade',b.x,b.z,b.id);}else{ban(b.kind,b.x,b.z,0);W.remove(b);}hurtPride(by,name);note(`You forbade the ${name.toLowerCase()}. They have put down their tools.`,'fear');W.fact('forbid','','',b.kind);emit('forbidden',{id,x:b.x,z:b.z});return {ok:true};}
  // seen from a lookout: further from a better one, and further still when you commanded them to watch
  const lookout=(x,z)=>S.buildings.some(b=>b.kind==='tower'&&b.done&&dist(b.x,b.z,x,z)<28+6*(b.tier||1)+(law('watch')?9:0));
  function ban(kind,x,z,id){S.banned.push({kind,x,z,id,hard:true,until:now()+W.DAY*1.5});if(S.banned.length>8)S.banned.shift();}
  function hurtPride(f,name){if(!f)return;f.brain().feel('love',-6);f.brain().feel('fear',7);f.seen=now();folk.remember(f,`I asked for ${a_(name)}, and the god said no.`,-5,'god');}
  function suggest(x,z,kind=null){if(S.faith<4)return {ok:false,why:'faith'};const c=L.index(x,z);if(c<0||!open[c]||!W.reachable(c))return {ok:false,why:'ground'};S.faith-=4;S.wish={x,z,kind,until:now()+W.DAY*1.2};note(`A sign on the ground ${where(x,z)}. They are talking about what you mean by it.`,'love');emit('wish',{x,z});for(const f of W.mine())if(dist(f.x,f.z,x,z)<24){f.seen=now();}return {ok:true};}
  // Defences are the one thing the god places outright: a tower, a pit or the armory, exactly where the finger points. It costs
  // faith; the wood, the stone and the work are still the village's own.
  const DECREE={tower:10,trap:5,armory:12,wall:8};
  function decree(kind,x,z){const cost=DECREE[kind];if(!cost)return {ok:false,why:'kind'};if(W.mine().length<5)return {ok:false,why:'few'};if(kind==='wall')return rampart(x,z,cost);if(count(kind)>=KINDS[kind].max)return {ok:false,why:'most'};if(S.faith<cost)return {ok:false,why:'faith'};
   // a finger is not a surveyor: the nearest ground that will take it, within a few paces of where they pointed
   if(!fits(kind,x,z)){let hit=null;for(let r=1.5;r<=9&&!hit;r+=1.5)for(let i=0;i<12;i++){const px=x+Math.sin(i*.5236)*r,pz=z+Math.cos(i*.5236)*r;if(fits(kind,px,pz)){hit=[px,pz];break;}}if(!hit)return {ok:false,why:'ground'};[x,z]=hit;}
   S.faith-=cost;const b=W.place(kind,x,z,{card:{by:'',byId:0,why:'you commanded it',votes:0,of:0,mind:'rule',day:day(),bid:true}});note(`You point ${where(x,z)}: ${a_(KINDS[kind].name[0])} is to stand there. Nobody argues.`,'big');emit('site',{id:b.id});emit('wish',{x,z});for(const f of W.mine())if(dist(f.x,f.z,x,z)<30)f.seen=now();return {ok:true,id:b.id};}
  // A wall is not put down where the finger is: the finger picks a side, and the stretch of the ring nearest it is laid out,
  // up to four pieces side by side, with a gate wherever the ring has one
  function rampart(x,z,cost){if(S.ring&&!walls.missing())return {ok:false,why:'most'};if(S.faith<cost)return {ok:false,why:'faith'};const had=!!S.ring,R=walls.ring();if(!R)return {ok:false,why:'ground'};
   const P=walls.POSTS,want=i=>!R.none.includes(i)&&!walls.piece(i),off=i=>root.ValleyWalls.toSegment(x,z,...walls.segment(i)),first=[...Array(P).keys()].filter(want).sort((a,b)=>off(a)-off(b))[0];
   const [a,b]=first===undefined?[[0,0],[0,0]]:walls.segment(first),turn=Math.atan2((a[0]+b[0])/2-L.HEARTH.x,(a[1]+b[1])/2-L.HEARTH.z)-Math.atan2(x-L.HEARTH.x,z-L.HEARTH.z);
   // nothing left to raise within a sixth of a turn of where they pointed
   if(first===undefined||Math.abs(((turn%6.2832)+9.4248)%6.2832-3.1416)>1.05){if(!had)S.ring=null;return {ok:false,why:'most'};}
   const run=[first];let lo=first,hi=first;while(run.length<4){const l=(lo+P-1)%P,r=(hi+1)%P,cl=want(l)&&!run.includes(l),cr=want(r)&&!run.includes(r);if(!cl&&!cr)break;if(cl&&(!cr||off(l)<=off(r))){run.unshift(l);lo=l;}else{run.push(r);hi=r;}}
   S.faith-=cost;const q=walls.raise({run},{by:'',byId:0,why:'you commanded it',votes:0,of:0,mind:'rule',day:day(),bid:true});note(`You point ${where(x,z)}: a wall is to stand there. Nobody argues.`,'big');for(const o of S.buildings)if(o.run===q.run)emit('site',{id:o.id});emit('wish',{x,z});for(const f of W.mine())if(dist(f.x,f.z,x,z)<30)f.seen=now();return {ok:true,id:q.id,n:run.length};}
  function command(k){if(!LAWS[k])return false;const i=S.laws.indexOf(k);if(i>=0){S.laws.splice(i,1);note(`You take back the commandment “${LAWS[k].name}”.`,'');}else{if(S.laws.length>=2)S.laws.shift();S.laws.push(k);const m=W.mine().filter(folk.adult),stub=m.find(f=>folk.has(f,'doubter')||folk.has(f,'proud'));note(`A new commandment: “${LAWS[k].name}”.${stub?` ${stub.name} is not impressed.`:''}`,'big');for(const f of m)f.seen=now();}W.fact('law');emit('law',{k});return true;}
  return {walls,lookout,tick,answer,forbid,suggest,decree,DECREE,command,law,lack,site,fits,ground,propose,unfinished,count,tierOf,weight,begin,nameOf,limit,where,side};
 }
 root.ValleyWorks={SIDES,create,KINDS,LAWS,STYLES,side,where};
})(typeof window!=='undefined'?window:globalThis);
