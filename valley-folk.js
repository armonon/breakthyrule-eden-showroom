'use strict';
// The people of Thy Valley as people (valley.html): trades, character, skills, age, family, friendships and grudges, what
// each remembers, and what each thinks of you. valley-sim.js owns bodies and work and calls in here; valley-works.js asks
// what each of them wants built. Pure logic: no THREE, no DOM, no clock, no Math.random. All of it runs without any AI;
// server/valley-mind.mjs uses the same word lists to voice the same people.
//
//   const folk = ValleyFolk.create(W)        W is the world valley-sim.js hands over (state, seeded chance, notes, bonds)
//   folk.settle(f)                           give a follower a life (or complete one from an older save)
//   folk.remember(f, text, weight)           a memory: weight -10..10, negative hurts; the weakest is forgotten first
//   folk.bond(a, b, d)                       friendship moves by d, -100 (a grudge) to 100
//   folk.daily() / folk.talk(a, b) / folk.teach(a, b) / folk.view(f)
(function(root){
 const YEARS=2;// the years run fast here: a day in the valley is two years of a life
 const TRADES={farmer:{skill:'farm',name:'farmer'},woodcutter:{skill:'wood',name:'woodcutter'},mason:{skill:'stone',name:'mason'},builder:{skill:'build',name:'builder'},smith:{skill:'craft',name:'smith'},guard:{skill:'fight',name:'guard'},healer:{skill:'heal',name:'healer'},priest:{skill:'speak',name:'preacher'}};
 const SKILLS=['farm','wood','stone','build','craft','fight','heal','speak'],TRADE_OF=Object.fromEntries(Object.entries(TRADES).map(([k,t])=>[t.skill,k]));
 // What a character does to a life. wants: pull towards kinds of building; friend/temper: how bonds grow and break;
 // work, learn: pace; brave: stands or runs; love, doubt, obey: how they take you; home: where they like to live.
 const TRAITS={
  kind:{wants:{hut:.35,orchard:.25},friend:1.35,temper:.5,home:'centre'},proud:{wants:{monument:.6,temple:.2,hall:.25},temper:1.5,obey:.6,home:'hill'},
  timid:{wants:{wall:.5,tower:.35},brave:-.4,home:'centre'},brave:{wants:{tower:.2,trap:.15},brave:.45,home:'edge'},
  lazy:{wants:{table:.5},work:.82,home:'centre'},diligent:{wants:{workshop:.3,farm:.2,store:.15},work:1.2,home:'fields'},
  curious:{wants:{workshop:.35,bridge:.5},learn:1.6,home:'river'},jealous:{wants:{store:.2},friend:.7,temper:1.9,home:'edge'},
  devout:{wants:{shrine:.6,temple:.5,monument:.25},love:1.3,doubt:.45,obey:1.4,home:'hill'},doubter:{wants:{store:.35,wall:.15},love:.8,doubt:1.9,obey:.45,home:'woods'},
  merry:{wants:{table:.65,orchard:.2},friend:1.45,temper:.7,home:'centre'},stern:{wants:{wall:.35,store:.3},friend:.8,temper:1.15,home:'edge'},
  generous:{wants:{store:.25,hut:.3},friend:1.25,temper:.7,home:'fields'},restless:{wants:{bridge:.35,tower:.15},friend:.95,home:'woods'}};
 const APART=[['brave','timid'],['lazy','diligent'],['devout','doubter'],['merry','stern'],['kind','jealous'],['generous','jealous']];
 const clamp=(n,l=0,h=100)=>n<l?l:n>h?h:n;
 const RANK=n=>n>=72?'master':n>=45?'skilled':n>=20?'learning':'new to it';

 // ------------------------------------------------------------------ words: what they say when no AI is at home
 const SAY={
  council:{hut:['Nobody should sleep by the fire in the rain.','There are more of us than beds.','A roof first. Then we can argue.'],farm:['An empty pot teaches nobody anything.','We eat faster than we sow.','Give me ground and I will give you bread.'],store:['The grain is rotting in the open.','What we cannot keep, we did not earn.'],library:['Books do not like rain. Neither do I.','We read by the fire and burn the corners. Give the books a roof.'],workshop:['Good tools build twice.','We are making a village with our bare hands. Stop it.'],armory:['I will not fight them with a hoe again.','A spear on a wall beats a spear still in the tree.','Somewhere dry for the shields. We will want them.'],
   tower:['I want to see them before they see us.','Somebody should be awake.'],shrine:['We ask and ask, and have nowhere to stand when we do it.','Our god deserves better than a fire pit.'],temple:['Let us build something our grandchildren cannot finish arguing about.'],monument:['One tall stone, so nobody forgets.','Let the hills know whose valley this is.'],orchard:['Plant now. Somebody will thank us.','I miss fruit.'],table:['We should eat together more. Long table, loud songs.','All this work and nowhere to sit.'],
   wall:['Wood between us and the dark. I ask for no more.','They walked straight in. Never again.'],trap:['Let the ground do some of the fighting.'],bridge:['There is good land over there and I am tired of looking at it.'],upgrade:['It leaks. Let us do it properly.','Good enough is not good enough.']},
  oppose:['That can wait.','Again? Always your idea.','And who will carry the stone? Me.','I said the same last week and nobody listened.'],
  love:['They hear us. I am sure of it.','I slept well. I have not done that in years.','Somebody up there likes this field.'],fear:['Do not look up. Just work.','I count the clouds now.','Keep your voice down.'],doubt:['Was it the god, or was it weather?','I prayed. Then I fetched the water myself.','Show me once more and I will believe it.'],
  hungry:['My stomach is louder than you.'],tired:['One more load and I lie down here.'],grief:['I still set out two cups.'],merry:['Who hid my other shoe?','If the roof holds, it was my work. If not, it was yours.'],friend:['Sit. You have done enough.','You again. Good.'],grudge:['I have nothing to say to you.','Give me back my axe.'],child:['Can I hold the hammer?','When I am big I will live in the tower.'],
  miracle:['I saw it. I was standing right here.'],lightning:['It could have been me.'],quake:['The ground itself is angry.'],plague:['What did we do?'],rain:['Rain. On our field, not on the hill. On our field.'],risen:['You were dead. I carried you.'],raid:['They will be back.'],saved:['I was falling behind and the light came down.']};

 // ------------------------------------------------------------------ the chronicle's facts, told plainly (w: how much it matters)
 const A=n=>n||'Somebody',KIND=x=>{const [k,t]=String(x).split(':'),K=root.ValleyWorks?.KINDS[k];return K?K.name[(+t||1)-1].toLowerCase():'building';};
 const FACTS={life:{w:4,t:q=>q.x==='outcast'?`${A(q.a)} was put out for stealing.`:q.x?`${A(q.a)} became ${/^[aeiou]/.test(q.x)?'an':'a'} ${({mage:'magician',vagrant:'wanderer with no roof'})[q.x]||q.x}.`:''},found:{w:7,t:q=>`${A(q.a)} found ${(root.ValleySociety?.FINDS.find(f=>f.id===q.x)?.name||'something new').toLowerCase()}.`},era:{w:8,t:q=>`The valley became a ${(root.ValleySociety?.ERAS[+q.x]?.name||'town').toLowerCase()}.`},built:{w:5,t:q=>`The ${KIND(q.x)} is up${q.a?`, as ${q.a} wanted`:''}${q.b&&q.b!==q.a?`; ${q.b} did most of the work`:''}.`},wed:{w:6,t:q=>`${A(q.a)} married ${A(q.b)}.`},born:{w:6,t:q=>`${A(q.a)} and ${A(q.b)} had a child.`},died:{w:8,t:q=>{const [how,age]=q.x.split(':');return `${A(q.a)} died at ${age||'no great age'}, ${how==='killed by raiders'?how:`of ${/^the (sick|fall)/.test(how)||how==='hunger'||how==='old age'?how:how==='the earth opened'?'the earthquake':'being '+how}`}.`;}},arrived:{w:2,t:q=>`${A(q.a)} the ${TRADES[q.x]?.name||'stranger'} came over the pass.`},left:{w:5,t:q=>`${A(q.a)} walked out of the valley.`},lost:{w:6,t:q=>`${A(q.a)} went to the Quiet One.`},won:{w:5,t:q=>`${A(q.a)} came back from the Quiet One.`},
  feast:{w:4,t:()=>'They held a feast.'},rain:{w:3,t:()=>'Rain came when it was needed.'},lightning:{w:4,t:q=>`Lightning fell${q.n>1?' more than once':''}.`},struck:{w:9,t:q=>`The god struck ${A(q.a)} dead.`},miracle:{w:7,t:()=>'A light came down and healed whoever stood in it.'},risen:{w:10,t:q=>`${A(q.a)} was dead and got up.`},quake:{w:8,t:()=>'The earth shook.'},plague:{w:8,t:()=>'A sickness went through the houses.'},thrown:{w:7,t:q=>`The hand of the god threw ${A(q.a)}.`},fell:{w:6,t:q=>`The ${KIND(q.x)} fell.`},
  book:{w:9,t:q=>`${A(q.a)} and the others finished a book, “${root.ValleyLearning?.title(q.x)||'an old one'}”, every page of it.`},trial:{w:4,t:q=>`${A(q.a)} tried something out of a book, and it ${q.x==='yes'?'worked in the end':'could not be done'}.`},calling:{w:5,t:q=>`People began to call ${A(q.a)} the ${root.ValleyLearning?.CALLINGS[q.x]?.name||'reader'}.`},
  quarrel:{w:2,t:q=>`${A(q.a)} and ${A(q.b)} quarrelled.`},law:{w:5,t:()=>'The god gave a new commandment.'},forbid:{w:5,t:q=>`The god forbade the ${KIND(q.x)}.`},raid:{w:9,t:q=>`Raiders came from the ${q.x||'dark'}.`},raidout:{w:7,t:()=>'Some of them went over the hill and robbed another village.'},held:{w:9,t:()=>'The village held.'},sacked:{w:9,t:()=>'The raiders took what they wanted.'}};
 const tell=q=>FACTS[q.k]?FACTS[q.k].t(q):'';
 // the wonders somebody can remember, as keys an AI mind can be told
 const WONDERS={rain:/^Rain came/,growth:/ripened|stood up out/,blessing:/Gold light|blessed/,killing:/struck .* dead/,lightning:/Lightning/,miracle:/light/,risen:/was dead/,quake:/ground opened/,plague:/sickness/,hand:/hand came/,thrown:/threw me/,answered:/was answered/,silence:/Nothing came/,forbidden:/said no/,praised:/pleased/,warned:/warned me/};

 function create(W){
  const {S,rnd,between,pick,day,now,emit,note}=W;
  const has=(f,t)=>f.traits?.includes(t),weigh=(f,k,base=1)=>{let v=base;for(const t of f.traits||[])if(TRAITS[t]?.[k]!==undefined)v*=TRAITS[t][k];return v;},courage=f=>(f.traits||[]).reduce((s,t)=>s+(TRAITS[t]?.brave||0),0);
  const wants=(f,kind)=>{let v=0;for(const t of f.traits||[])v+=TRAITS[t]?.wants?.[kind]||0;return v;};
  const age=f=>f.age0+(now()-f.born)/W.DAY*YEARS,adult=f=>age(f)>=16,old=f=>age(f)>=60,size=f=>{const a=age(f);return a>=16?1:.5+.5*Math.max(0,a-3)/13;};
  const skill=(f,k)=>f.skills[k]||0,trade=f=>TRADES[f.trade],learn=(f,k,n)=>{const a=skill(f,k),b=clamp(a+n*weigh(f,'learn')*(1-a/115));f.skills[k]=b;if(Math.floor(a/72)<Math.floor(b/72)&&adult(f)){remember(f,`I became a master ${TRADES[TRADE_OF[k]].name}.`,7);note(`${f.name} is a master ${TRADES[TRADE_OF[k]].name} now.`,'');emit('master',{id:f.id,skill:k});}};

  function traitsFor(){const all=Object.keys(TRAITS),a=pick(all);let b=pick(all);for(let i=0;i<9&&(b===a||APART.some(p=>p.includes(a)&&p.includes(b)));i++)b=pick(all);return b===a?[a]:[a,b];}
  // What the village lacks most decides the trade of somebody who has none.
  const share={farmer:.3,builder:.16,woodcutter:.16,mason:.13,guard:.09,smith:.06,healer:.05,priest:.05};
  function tradeFor(f){const m=W.mine().filter(o=>o!==f&&adult(o)),n=m.length+1,best=Object.keys(TRADES).map(k=>{const c=m.filter(o=>o.trade===k).length,s=TRADES[k].skill;
    let v=share[k]*n-c+skill(f,s)/60+(k==='guard'&&S.attacks?.length?.6:0)-(n<5&&!['farmer','builder','woodcutter'].includes(k)?2:0);if(k==='guard')v+=courage(f);if(k==='priest')v+=has(f,'devout')?.7:has(f,'doubter')?-2:0;if(k==='smith')v+=has(f,'curious')?.3:0;if(k==='healer')v+=has(f,'kind')?.4:0;return [v,k];}).sort((a,b)=>b[0]-a[0]);return best[0][1];}
  function settle(f,{age:years,parents,trade:t}={}){
   f.born??=now();f.age0??=years??Math.floor(rnd()<.8?between(17,30):between(30,52));f.traits??=traitsFor();f.skills??=Object.fromEntries(SKILLS.map(k=>[k,Math.floor(between(2,14))]));f.bonds??={};f.memories??=[];f.parents??=parents||[];f.kids??=[];f.spouse??=0;f.doubt??=Math.round(between(10,26)*weigh(f,'doubt'));f.load??=null;f.words??=null;
   if(!f.trade&&age(f)>=12){f.trade=t||tradeFor(f);f.skills[TRADES[f.trade].skill]=Math.max(skill(f,TRADES[f.trade].skill),Math.floor(between(18,46)));}
   if(!f.taste){for(const q of f.traits)f.taste??=TRAITS[q].home;f.taste??='centre';}
   return f;}

  // ------------------------------------------------------------------ memory
  function remember(f,text,weight=3,kind=''){if(!f.memories)return;const same=f.memories.find(m=>m.t===text);if(same){same.d=day();same.w=clamp(same.w+Math.sign(weight),-10,10);return;}
   f.memories.push({d:day(),t:text,w:clamp(weight,-10,10),k:kind});if(f.memories.length>12){let i=0,low=1e9;f.memories.forEach((m,j)=>{const v=Math.abs(m.w)*2-(day()-m.d)*.5;if(j<f.memories.length-1&&v<low){low=v;i=j;}});f.memories.splice(i,1);}}
  const dear=f=>[...f.memories].sort((a,b)=>Math.abs(b.w)-(day()-b.d)*.25-(Math.abs(a.w)-(day()-a.d)*.25));

  // ------------------------------------------------------------------ bonds
  const tie=(a,b)=>a.bonds[b.id]||0;
  function bond(a,b,d){if(a===b||!a.bonds||!b.bonds)return;const up=d>0?Math.sqrt(weigh(a,'friend')*weigh(b,'friend')):Math.sqrt(weigh(a,'temper')*weigh(b,'temper')),v=clamp(tie(a,b)+d*up,-100,100),was=tie(a,b);
   for(const [p,q] of [[a,b],[b,a]]){p.bonds[q.id]=Math.round(v*10)/10;const keys=Object.keys(p.bonds);if(keys.length>14){const weak=keys.filter(k=>+k!==p.spouse&&!p.kids.includes(+k)).sort((x,y)=>Math.abs(p.bonds[x])-Math.abs(p.bonds[y]))[0];delete p.bonds[weak];}}
   if(was<40&&v>=40){remember(a,`${b.name} became my friend.`,4);remember(b,`${a.name} became my friend.`,4);}if(was>-35&&v<=-35){remember(a,`I will not forget what ${b.name} said.`,-5);remember(b,`${a.name} and I are done talking.`,-5);note(`${a.name} and ${b.name} have fallen out.`,'');}}
  const kin=(a,b)=>a.parents.includes(b.id)||b.parents.includes(a.id)||a.parents.some(p=>b.parents.includes(p));
  const people=(f,test)=>Object.entries(f.bonds).map(([id,v])=>[W.byId(+id),v]).filter(([o,v])=>o&&test(v,o)).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).map(([o])=>o);
  const friends=f=>people(f,v=>v>=40),grudges=f=>people(f,v=>v<=-35);

  function talk(a,b){const common=a.traits.filter(t=>b.traits.includes(t)).length,clash=a.traits.filter(t=>APART.some(p=>p.includes(t)&&b.traits.some(q=>q!==t&&p.includes(q)))).length;
   const row=tie(a,b)<-15?.22:.028,angry=rnd()<row*weigh(a,'temper')*weigh(b,'temper')+clash*.05;if(angry)return quarrel(a,b);
   const courting=adult(a)&&adult(b)&&!a.spouse&&!b.spouse&&tie(a,b)>12;bond(a,b,(courting?5.2:3.4)+common*2-clash*1.5+(a.trade===b.trade?.8:0));
   // talk carries opinions of you
   const da=a.doubt,db=b.doubt,voice=(p,q)=>.08+skill(p,'speak')*.0016+Math.max(0,tie(q,p))*.0008;a.doubt=clamp(da+(db-da)*voice(b,a));b.doubt=clamp(db+(da-db)*voice(a,b));
   if(adult(a)&&adult(b)&&!a.spouse&&!b.spouse&&!a.vow&&!b.vow&&!kin(a,b)&&tie(a,b)>=44&&Math.abs(age(a)-age(b))<18&&Math.min(age(a),age(b))>=18)marry(a,b);
   return 'friendly';}
  function quarrel(a,b,about=''){bond(a,b,-between(14,27));const what=about||pick(['an axe','whose turn it was','a goat that was not there','the loud singing','who saw it first','the last of the bread']);remember(a,`${b.name} and I quarrelled over ${what}.`,-3);remember(b,`${a.name} shouted at me over ${what}.`,-3);W.fact('quarrel',a.name,b.name);emit('quarrel',{a:a.id,b:b.id,x:(a.x+b.x)/2,z:(a.z+b.z)/2});for(const [p,q] of [[a,b],[b,a]])if(!p.inside&&!p.held&&Math.hypot(a.x-b.x,a.z-b.z)<8)p.brain().react('argue',{for:5,power:.6,with:q.id},W.ctx);
   // somebody kind steps in
   const peace=W.mine().find(o=>o!==a&&o!==b&&(has(o,'kind')||has(o,'generous'))&&Math.hypot(o.x-a.x,o.z-a.z)<14);if(peace&&rnd()<.6){bond(a,b,8);bond(peace,a,3);bond(peace,b,3);remember(a,`${peace.name} made peace between me and ${b.name}.`,3);}return 'quarrel';}
  function marry(a,b){a.spouse=b.id;b.spouse=a.id;bond(a,b,30);remember(a,`I married ${b.name}.`,9);remember(b,`I married ${a.name}.`,9);for(const f of [a,b]){const k=f.brain();k.feel('love',5);}if(a.home&&b.home&&a.home!==b.home)b.home=0;if(a.home&&!b.home)b.home=a.home;emit('wed',{a:a.id,b:b.id,x:a.x,z:a.z});W.fact('wed',a.name,b.name);note(`${a.name} and ${b.name} are married.`,'love');}
  function teach(a,b){const k=TRADES[a.trade]?.skill;if(!k||skill(a,k)<skill(b,k)+12)return false;learn(b,k,2.4);learn(a,'speak',.5);bond(a,b,1.6);const t=`${a.name} taught me ${({farm:'the fields',wood:'the axe',stone:'to read stone',build:'to raise a roof',craft:'the forge',fight:'to hold a spear',heal:'the herbs',speak:'to speak so people listen'})[k]}.`;remember(b,t,4);
   if(!b.trade||skill(b,k)>skill(b,TRADES[b.trade].skill)+6&&W.mine().filter(o=>o.trade===b.trade).length>1){b.trade=a.trade;}return true;}

  // ------------------------------------------------------------------ children, age, leaving
  function births(room){for(const c of [...S.cradle])if(now()>=c.at){S.cradle.splice(S.cradle.indexOf(c),1);const p=c.parents.map(W.byId).filter(Boolean);if(!p.length)continue;const h=W.building(p[0].home)||{...root.ValleyLand.HEARTH},f=W.person(h.x+2.6,h.z+2.6,{love0:W.love(p[0])*.6+25,fear0:W.fear(p[0])*.4,name:c.name,life:{age:4,parents:c.parents}});f.home=p[0].home;
     f.traits=[pick(pick(p).traits),pick(Object.keys(TRAITS))].filter((t,i,a)=>a.indexOf(t)===i);f.taste=null;settle(f);for(const q of p){q.kids.push(f.id);f.bonds[q.id]=70;q.bonds[f.id]=70;}for(const s of W.mine())if(s!==f&&s.parents.some(x=>c.parents.includes(x))){s.bonds[f.id]=45;f.bonds[s.id]=45;}emit('child',{id:f.id,x:f.x,z:f.z});}
   if(room<=0||S.food<W.mine().length*1.2)return;
   for(const f of W.mine()){const o=f.spouse&&W.byId(f.spouse);if(!o||o.id<f.id||!W.building(f.home)?.done||Math.min(age(f),age(o))>44||Math.max(age(f),age(o))>60||f.kids.length>=3||S.cradle.some(c=>c.parents.includes(f.id)))continue;if(rnd()<.65){const name=W.freshName();S.cradle.push({at:now()+W.DAY*1.8,parents:[f.id,o.id],name});remember(f,`Our child ${name} was born.`,9);remember(o,`Our child ${name} was born.`,9);note(`A child is born to ${f.name} and ${o.name}. They call the child ${name}.`,'love');W.fact('born',f.name,o.name);emit('born',{x:f.x,z:f.z});return;}}}
  function daily(){
   for(const f of [...W.mine()]){const a=age(f);
    if(!f.trade&&a>=12){f.trade=null;const p=f.parents.map(W.byId).find(q=>q?.trade);const t=p&&rnd()<.6?p.trade:undefined;settle(f,{trade:t});remember(f,`I began to learn the work of a ${TRADES[f.trade].name}.`,4);note(`${f.name} is old enough to work, and means to be a ${TRADES[f.trade].name}.`,'');}
    if(a>66&&rnd()<(a-64)*.022){W.die(f,'old age');continue;}
    // doubt grows in silence and shrinks when you are seen (valley-sim.js lowers it at each wonder)
    const seen=now()-f.seen<W.DAY;f.doubt=clamp(f.doubt+(seen?-3:3.2*weigh(f,'doubt')));
    for(const k in f.bonds){const v=f.bonds[k];if(Math.abs(v)<30)f.bonds[k]=v*.97;}
    // nobody has to stay: the bitter and unbelieving walk out over the pass
    if(adult(f)&&W.mine().length>7&&!f.spouse&&!f.kids.length&&f.doubt>78&&W.love(f)<22&&W.fear(f)<30&&grudges(f).length&&rnd()<.3){f.leaving=true;note(`${f.name} has had enough, of the quarrels and of you, and packs for the pass.`,'cold');}
   }
   // somebody whose trade nobody needs, while another has no hands at all, changes over
   const m=W.mine().filter(adult),n=m.length;if(n>=5)for(const k of ['farmer','builder','woodcutter','mason','guard']){if(m.some(f=>f.trade===k)||k==='guard'&&n<9&&!S.attacks?.length)continue;const c=m.filter(f=>m.filter(o=>o.trade===f.trade).length>1).sort((a,b)=>skill(b,TRADES[k].skill)+wants(b,k)*20-skill(a,TRADES[k].skill)-wants(a,k)*20)[0];if(c){const was=TRADES[c.trade].name;c.trade=k;remember(c,`I put down my tools as a ${was}, because nobody else was a ${TRADES[k].name}.`,3);note(`${c.name} turns ${TRADES[k].name}: somebody has to.`,'');}break;}
  }

  // ------------------------------------------------------------------ what somebody would say now, without any AI
  const line=(key,sub)=>{const l=sub?SAY[key][sub]:SAY[key];return l?pick(l):'';};
  function mood(f){const b=f.brain();return !adult(f)?'child':f.memories.some(m=>m.k==='grief'&&day()-m.d<2)?'grief':b.needs.hunger>70?'hungry':b.needs.energy>78?'tired':W.fear(f)>48?'fear':f.doubt>58?'doubt':has(f,'merry')&&rnd()<.6?'merry':W.love(f)>45?'love':'doubt';}
  function speak(f,text,{ai=false,for:secs=5.5,aloud=true,book=null}={}){if(!text)return;f.words={t:text,ai:!!ai,at:now()};if(aloud)emit('say',{id:f.id,text,ai:!!ai,for:secs,...(book?{book}:{})});}
  // Their view of you in one sentence, from what they feel and what they remember of you.
  function view(f){const l=W.love(f),r=W.fear(f),m=dear(f).find(q=>q.k==='god');const head=f.god==='quiet'?'You did not answer, and the stone does not pretend to.':r>45&&l>45?'You are terrible, and you are ours.':r>45?'I do what you want so that you look elsewhere.':l>70?'I would build you a house with my own hands.':f.doubt>62?'I am not sure anyone is up there.':l>45?'I think you mean us well.':l>25?'You come and go.':'I have nearly forgotten your name.';return m?`${head} ${m.t}`:head;}

  return {settle,remember,dear,tie,bond,kin,friends,grudges,talk,quarrel,marry,teach,births,daily,age,adult,old,size,skill,learn,trade,wants,weigh,has,courage,line,mood,speak,view,tradeFor};
 }
 root.ValleyFolk={create,FACTS,tell,WONDERS,TRADES,TRAITS,SKILLS,SAY,RANK,YEARS};
})(typeof window!=='undefined'?window:globalThis);
