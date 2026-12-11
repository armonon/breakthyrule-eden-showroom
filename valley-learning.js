'use strict';
// What the people of Thy Valley read, learn and try (valley.html). The books are real: whole public-domain books, read page
// by page by an AI ahead of time (~/Projects/eden-library) and brought here by tools/valley/import-books.mjs
// as assets/valley/books/index.json. In the valley a few people share a book, each reading some of its pages; what they
// learn they pass on when they talk; when every page is read one of them puts it together and tells the whole of it by the
// fire; and whoever likes to tinker tries what a book suggests. Pure logic: no THREE, no DOM, no clock, no Math.random.
//
//   const learning = ValleyLearning.create(W)     W is the world valley-sim.js hands over
//   learning.shelf(books)     the finished books: {id, title, author, year, ia, reader, pages, short, lessons:[{i, p, k, t, no?}]}
//                             i: scan page, p: printed page, k: 'w' something to live by or 't' something to try, t: the words,
//                             no: for a thing known to be impossible, what happens when it is tried
//   learning.ACTIONS / tick() / pass(a, b) / line(f) / known(f) / art(skill) / wants(f, kind) / died(f)
//
// The valley forgets nothing it has read: S.lore keeps every lesson with the day and the name of whoever read it first, long
// after that person is gone, and the young can read it again. With an empty shelf nothing here ever runs, and the valley
// plays exactly as it did before there were books.
(function(root){
 const CALLINGS={'The Engineer':{name:'engineer',skill:'craft',trades:['smith','builder'],traits:['curious','diligent'],wants:{workshop:.3,bridge:.2}},'The Seed Keeper':{name:'seed keeper',skill:'farm',trades:['farmer'],traits:['generous','kind'],wants:{orchard:.35,farm:.15}},
  'The Monks':{name:'monk',skill:'speak',trades:['priest'],traits:['devout','stern'],wants:{shrine:.3,monument:.15}},'The Crowd Watcher':{name:'crowd watcher',skill:'speak',trades:['guard'],traits:['jealous','merry'],wants:{table:.3}},'The Water Warden':{name:'water warden',skill:'farm',trades:['farmer','mason'],traits:['diligent','stern'],wants:{farm:.2,bridge:.2}},
  'The Sky Watcher':{name:'sky watcher',skill:'craft',trades:['guard'],traits:['restless','curious'],wants:{tower:.3}},'The Code Maker':{name:'code maker',skill:'craft',trades:['smith'],traits:['jealous','curious'],wants:{library:.3}},'The Dream Keeper':{name:'dream keeper',skill:'heal',trades:['healer','priest'],traits:['timid','devout'],wants:{shrine:.2}},
  'The Cook':{name:'cook',skill:'farm',trades:['healer','farmer'],traits:['merry','generous'],wants:{table:.25,store:.15}},'The Temple Builder':{name:'temple builder',skill:'build',trades:['builder','mason'],traits:['proud','devout'],wants:{temple:.25,monument:.2}},'The Storyteller':{name:'storyteller',skill:'speak',trades:['priest'],traits:['merry','restless'],wants:{table:.3}},
  'The Mason':{name:'stone reader',skill:'stone',trades:['mason'],traits:['proud','stern'],wants:{monument:.3}},'The Doubter':{name:'sceptic',skill:'speak',trades:['guard','mason'],traits:['doubter','stern'],wants:{library:.2}}};
 const BOOKISH={curious:.5,doubter:.3,devout:.3,diligent:.2,timid:.1,stern:.1,proud:.1,jealous:0,kind:0,generous:0,brave:-.1,merry:-.1,restless:-.15,lazy:-.5};
 // what kind of work a thing to try would help with
 const FIELDS=[['farm',/\b(water|soil|seed|plant|grow|garden|crop|compost|bread|yeast|ferment|boil|cook|salt|milk|grain)/i],['heal',/\b(sleep|breath|herb|wash|pulse|wound|rest|bath|skin|eyes?)\b/i],['stone',/\b(stone|brick|clay|arch|mortar|lime|sand)\b/i],['build',/\b(staircase|beam|roof|bridge|rope|pulley|lever|roller|wall|ladder|joint)/i],['speak',/\b(message|letters?|word|sentence|signal|talk|listen|story|friend|question|sing)/i]];
 const titles=new Map(),fieldOf=t=>FIELDS.find(q=>q[1].test(t))?.[0]||'craft';
 const proper=b=>b&&typeof b.id==='string'&&/^[a-z0-9-]{1,80}$/.test(b.id)&&typeof b.title==='string'&&Number.isInteger(b.pages)&&b.pages>0&&Array.isArray(b.lessons);

 function create(W){
  const {S,rnd,between,pick,day,hour,now,note,emit,folk,fact,DAY}=W;let list=[],by=new Map();
  S.books??=[];S.lore??={};S.trials??=[];S.arts??={};S.bench??=null;S.telling??=-1;
  function shelf(books){list=(books||[]).filter(proper);by=new Map(list.map(b=>[b.id,b]));for(const b of list)titles.set(b.id,b.title);return list.length;}
  // S.books holds the books somebody has opened, in order; a lesson is known by that number and its own mark: "0:w62"
  const at=n=>by.get(S.books[n]?.id),mark=l=>l.k+l.i,find=key=>{const [n,m]=key.split(':'),b=at(+n),l=b?.lessons.find(q=>mark(q)===m);return l?{key,n:+n,b,l}:null;};
  const here=f=>f.god==='you'&&!f.inside&&!f.held&&!f.fall&&!f.drift&&!f.leaving&&f.sick<=0&&!f.away,free=f=>here(f)&&!f.brain().reacting()&&!f.load;
  const house=()=>W.one('library');
  const bookish=f=>.12+f.traits.reduce((s,t)=>s+(BOOKISH[t]||0),0)+(['smith','priest','healer'].includes(f.trade)?.25:0)+(f.calling?.6:0)+((f.id*37)%10)*.015;
  const suits=(f,b)=>{const C=CALLINGS[b.reader];return C?(C.trades.includes(f.trade)?.6:0)+f.traits.filter(t=>C.traits.includes(t)).length*.5+(f.calling===b.reader?1.2:0):0;};

  // ------------------------------------------------------------------ learning one thing
  function learn(f,n,l,from=null){const key=n+':'+mark(l);f.knows??=[];if(f.knows.includes(key))return false;f.knows.push(key);if(f.knows.length>60)f.knows.shift();
   const lore=S.lore[n]??={};lore[mark(l)]??=[day(),f.name];const C=CALLINGS[at(n).reader];folk.learn(f,l.k==='t'?fieldOf(l.t):C?.skill||'speak',from?.6:1.1);return true;}
  // Somebody who keeps reading one kind of book becomes known for it. One to a kind, or two in a big village.
  function called(f,b){if(f.calling||!folk.adult(f)||!CALLINGS[b.reader]||suits(f,b)+bookish(f)<.5)return;const n=W.mine().filter(o=>o.calling===b.reader).length;if(n>=(W.mine().length>24?2:1))return;f.calling=b.reader;const c=CALLINGS[b.reader].name;folk.remember(f,`They began to call me the ${c}, because of what I read.`,7);note(`${f.name} has read so much that people call them the ${c} now.`,'love');fact('calling',f.name,'',b.reader);emit('calling',{id:f.id,x:f.x,z:f.z});}

  // ------------------------------------------------------------------ reading: two books open at most, shared by whoever likes them
  function choose(f){const open=S.books.map((q,n)=>({q,n,b:at(n)})).filter(o=>o.b&&!o.q.done);let best=null;for(const o of open){const v=suits(f,o.b)+.3;if(!best||v>best.v)best={n:o.n,v};}
   if(open.length<2){const opened=new Set(S.books.map(q=>q.id)),next=list.filter(b=>!opened.has(b.id)).map(b=>({b,v:suits(f,b)})).sort((a,b)=>b.v-a.v)[0];if(next&&(!best||next.v>best.v+.5)){S.books.push({id:next.b.id,at:0,day:day(),done:0,by:'',hands:{}});const n=S.books.length-1;note(`${f.name} has opened a book: “${next.b.title}”, ${next.b.pages} pages.`,'love');return n;}}
   if(best)return best.n;
   // every book is read: learn again from what the valley has kept
   const old=S.books.map((q,n)=>n).filter(n=>at(n)&&at(n).lessons.some(l=>S.lore[n]?.[mark(l)]&&!f.knows?.includes(n+':'+mark(l))));return old.length?pick(old):-1;}
  const more=f=>list.length>S.books.length||S.books.some((q,n)=>at(n)&&(!q.done||(f.knows?.filter(k=>k.startsWith(n+':')).length||0)<Math.min(12,at(n).lessons.length)));
  const stint=()=>[12,18,26][house()?house().tier||1:0];
  function read(f,n){const q=S.books[n],b=at(n);if(!q||!b)return;f.readAt=now();let got=0;
   if(q.done){for(let i=0;i<3;i++){const l=pick(b.lessons);if(S.lore[n]?.[mark(l)]&&learn(f,n,l))got++;}if(got)emit('read',{id:f.id,n,again:true});if((f.knows?.filter(k=>k.startsWith(n+':')).length||0)>=9)called(f,b);return;}
   const from=q.at;q.at=Math.min(b.pages,q.at+Math.round(stint()*(folk.age(f)<16?.5:1)*(1+folk.weigh(f,'learn')*.1)));q.hands[f.name]=(q.hands[f.name]||0)+q.at-from;
   const found=b.lessons.filter(l=>l.i>=from&&l.i<q.at);for(const l of found)if(learn(f,n,l))got++;f.pages=(f.pages||0)+q.at-from;
   const wise=found.filter(l=>l.k==='w'&&l.t.length<130);if(wise.length&&rnd()<.5)folk.remember(f,`From a book: ${pick(wise).t}`,2,'book');
   emit('read',{id:f.id,n,from,to:q.at});if((q.hands[f.name]||0)>=Math.min(34,b.pages*.15))called(f,b);
   if(q.at>=b.pages)finish(n,f);}
  function finish(n,f){const q=S.books[n],b=at(n);q.done=day();const hands=Object.entries(q.hands).sort((a,c)=>c[1]-a[1]).map(([k])=>k),alive=hands.map(k=>W.mine().find(o=>o.name===k)).filter(Boolean),teller=alive[0]||f;q.by=teller.name;S.telling=n;
   for(const o of alive)folk.remember(o,`We read every page of “${b.title}”.`,6,'book');fact('book',teller.name,'',b.id);note(`Every page of “${b.title}” is read. ${teller.name} will put it together and tell it by the fire.`,'big');emit('finished',{n,id:teller.id});}
  // the evening somebody tells the whole book: whoever is free sits down and takes some of it home
  function gather(){const n=S.telling,b=at(n),q=S.books[n];if(n<0)return;if(!b||!q){S.telling=-1;return;}if(hour()<18.4||hour()>20.6||S.raid||S.council||S.festival>0)return;
   const teller=W.mine().filter(free).sort((a,c)=>(c.name===q.by)-(a.name===q.by)||(q.hands[c.name]||0)-(q.hands[a.name]||0))[0],sit=W.mine().filter(o=>o!==teller&&free(o)&&folk.age(o)>=6).slice(0,12);if(!teller||sit.length<2)return;
   S.telling=-1;q.by=teller.name;teller.brain().react('tell',{for:34,power:.6,n},W.ctx);sit.forEach((o,i)=>o.brain().react('listen',{for:34,power:.5,n,who:teller.id,seat:i,of:sit.length},W.ctx));emit('telling',{id:teller.id,n});note(`${teller.name} tells the whole of “${b.title}” by the fire.`,'love');}

  // ------------------------------------------------------------------ passing it on
  function pass(a,b){if(!a.knows?.length||!list.length||folk.age(b)<6)return null;const q=find(pick(a.knows));if(!q||!learn(b,q.n,q.l,a))return null;folk.bond(a,b,1);folk.learn(a,'speak',.3);return q;}
  function line(f){if(!f.knows?.length||!list.length)return null;for(let i=0;i<4;i++){const q=find(pick(f.knows));if(q&&q.l.k==='w'&&q.l.t.length<130)return q;}return null;}

  // ------------------------------------------------------------------ trying it: what works helps the whole village a little
  const trial=key=>S.trials.find(t=>t.key===key),open_=f=>(f.knows||[]).filter(k=>k.includes(':t')&&!(trial(k)?.end)&&find(k));
  const tinker=f=>folk.adult(f)&&(f.trade==='smith'||f.calling==='The Engineer'||folk.has(f,'curious')||folk.skill(f,'craft')>38);
  const art=k=>Math.min(.1,.02*(S.arts[k]||0));
  function attempt(f,key){const q=find(key);f.triedAt=now();if(!q)return;const t=trial(key)||(S.trials.push({key,by:f.name,n:0,d:day(),end:''}),S.trials.at(-1));t.n++;t.by=f.name;t.d=day();folk.learn(f,'craft',1.5);
   if(q.l.no){if(t.n<3){emit('tried',{id:f.id,x:f.x,z:f.z,ok:false});if(t.n===1)folk.remember(f,`I tried something from “${q.b.title}”. It stopped. I will try again.`,2);return;}t.end='no';folk.remember(f,`I tried it three times. ${q.l.no}`,7);note(`${f.name} tried it three times. ${q.l.no}`,'');fact('trial',f.name,'','no');emit('tried',{id:f.id,x:f.x,z:f.z,ok:false,end:true});return;}
   if(rnd()<.3+folk.skill(f,'craft')*.005+t.n*.15){t.end='yes';const k=fieldOf(q.l.t);S.arts[k]=(S.arts[k]||0)+1;f.brain().feel('love',2);folk.remember(f,`I tried something from “${q.b.title}” until it worked.`,6);note(`${f.name} tried something from “${q.b.title}”, p. ${q.l.p||q.l.i+1}, and has the way of it now.`,'love');fact('trial',f.name,'','yes');emit('tried',{id:f.id,x:f.x,z:f.z,ok:true,end:true});for(const o of W.mine())if(o!==f&&here(o)&&Math.hypot(o.x-f.x,o.z-f.z)<9)learn(o,q.n,q.l,f);}
   else emit('tried',{id:f.id,x:f.x,z:f.z,ok:false});}

  const H=root.ValleyLand.HEARTH,arrived=f=>!f.path||!f.path.length,face=(f,x,z)=>{f.yaw=Math.atan2(x-f.x,z-f.z);};
  const ACTIONS=[
   {id:'read',block:['social','eat'],keep:1.5,can:b=>list.length>0&&b.f.god==='you'&&!S.raid&&b.f.sick<=0&&folk.age(b.f)>=8&&(b.f.readAt??-999)<now()-DAY*(b.f.calling?.22:.4)&&b.needs.hunger<60&&S.festival<=0&&bookish(b.f)>.1&&more(b.f),score:b=>b.block==='social'?.1+Math.min(.5,bookish(b.f)*.5):-.75+Math.min(.5,bookish(b.f)*.5),
    start(b){const n=choose(b.f);if(n<0){b.f.readAt=now();return false;}b.data.n=n;b.data.t=0;const h=house();return h?W.walk(b.f,...W.spot(h.x+Math.sin(h.yaw)*4.4,h.z+Math.cos(h.yaw)*4.4,.3,2.2)):W.walk(b.f,...W.spot(H.x,H.z,3.4,7.5));},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;if(!b.data.sat){b.data.sat=1;const h=house();h?face(f,h.x+Math.sin(h.yaw)*9,h.z+Math.cos(h.yaw)*9):face(f,H.x,H.z);}f.pose='sit';f.book=b.data.n+1;if((b.data.t+=dt)<20)return;read(f,b.data.n);return 'done';},stop(b){b.f.pose='';b.f.book=0;}},
   {id:'tell',reaction:true,start(b){b.data.t=0;return W.walk(b.f,H.x+1.2,H.z+2.6);},step(b,c,dt){const f=b.f;if(!arrived(f))return;face(f,H.x-3,H.z+9);f.pose='talk';b.data.t+=dt;if(!b.data.said&&b.data.t>2){b.data.said=1;const q=line(f);if(q)folk.speak(f,q.l.t,{book:{n:q.n,key:q.key},for:9});}folk.learn(f,'speak',dt*.1);},stop(b){b.f.pose='';}},
   {id:'listen',reaction:true,start(b){const a=(b.data.seat/b.data.of-.5)*2.6;b.data.t=0;return W.walk(b.f,H.x-1+Math.sin(a)*(5.2+b.data.seat%2*1.3),H.z+3+Math.cos(a)*(4+b.data.seat%2*1.3));},step(b,c,dt){const f=b.f,o=W.byId(b.data.who);if(!arrived(f))return;if(o)face(f,o.x,o.z);f.pose='sit';b.data.t+=dt;},
    stop(b,c,why){const f=b.f;f.pose='';const B=at(b.data.n);if(!B||b.data.t<6||!B.lessons.length)return;let k=0;for(let i=0;i<9&&k<3;i++)if(learn(f,b.data.n,pick(B.lessons),true))k++;if(k)folk.remember(f,`I sat by the fire and heard the whole of “${B.title}”.`,3,'book');}},
   {id:'trial',block:'work',keep:1.6,can:b=>list.length>0&&b.f.god==='you'&&!S.raid&&b.f.sick<=0&&tinker(b.f)&&(b.f.triedAt??-999)<now()-DAY*.6&&S.food>W.mine().length*1.5&&!(S.bench?.who&&S.bench.who!==b.f.id&&S.bench.until>now())&&open_(b.f).length>0,score:()=>.45,
    start(b){const f=b.f,l=open_(f),key=l.find(k=>trial(k))||pick(l),w=W.one('workshop');b.data.key=key;b.data.t=0;if(!S.bench||S.bench.home!==(w?.id||0)){const [x,z]=w?W.spot(w.x+Math.sin(w.yaw)*5.4,w.z+Math.cos(w.yaw)*5.4,.4,2.4):W.spot(H.x,H.z,7,9.5);S.bench={x,z,home:w?.id||0};}Object.assign(S.bench,{who:f.id,key,until:now()+DAY*.35});return W.walk(f,...W.spot(S.bench.x,S.bench.z,1.1,1.5));},
    step(b,c,dt){const f=b.f;if(!arrived(f))return;face(f,S.bench.x,S.bench.z);f.pose='work';if((b.data.t+=dt)<15)return;attempt(f,b.data.key);return 'done';},stop(b){b.f.pose='';if(S.bench?.who===b.f.id){S.bench.who=0;S.bench.until=now()+DAY*.4;}}}];

  function tick(){if(!list.length)return;gather();if(S.bench&&!S.bench.who&&S.bench.until<now())S.bench.until=0;}
  const wants=(f,kind)=>(f.calling&&CALLINGS[f.calling]?.wants[kind])||0;
  function died(f){if(!list.length)return;const n=Object.values(S.lore).reduce((s,l)=>s+Object.values(l).filter(q=>q[1]===f.name).length,0);if(n>2)note(`${f.name} was the first here to read ${n} things the valley still knows.`,'');}
  // how much the village would like a house for its books
  const need=()=>!list.length||!S.books.length?0:.32+Math.min(.5,S.books.filter(q=>q.done).length*.14)+(S.books.some(q=>!q.done&&q.at>60)?.1:0)+Math.min(.5,Math.max(0,day()-(S.books.find(q=>q.done)?.done||day()))*.05);
  const known=f=>(f.knows||[]).map(find).filter(Boolean).reverse().map(q=>({...q,first:S.lore[q.n]?.[mark(q.l)]}));
  return {shelf,ACTIONS,tick,pass,line,known,find,at,trial,art,wants,died,need,bookish,called:f=>f.calling?CALLINGS[f.calling]?.name:'',get list(){return list;},reading:f=>f.book?at(f.book-1):null};
 }
 root.ValleyLearning={create,CALLINGS,fieldOf,proper,titles,title:id=>titles.get(id)||'a book'};
})(typeof window!=='undefined'?window:globalThis);
