'use strict';
// DISCOVER: Nu Apple's own feed, charts and videos, opened from Eden's MENU, the phone menu or with U.
//   The street   short posts by the city's residents. Every one is made from something that is true of them in the
//                shared city now (nu-apple-society.js: what they remember, what they are doing, the city's news);
//                `voice` only puts it in the first person. Nothing is invented: no made-up likes, times or numbers.
//   Charts       the same city counted (`charts`), and your own records in the games on this browser.
//   Videos       music (assets/discover/videos.json: YouTube, a file, or a song over game footage cut to its beat,
//                `cutVideo`) and the Broadcast Room's index (assets/broadcast/channels.json), YouTube's own player.
// The city is asked only while Discover is open (/api/nu-apple/world); its last answer is kept for when it sleeps.
// The pure half (voice, posts, charts) has no DOM: tools/city/discover.test.mjs. Styles: discover.css.
(function(root){
 const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h^=h>>>15;h=Math.imul(h,2246822507);return (h^h>>>13)>>>0;};
 const pick=(list,key)=>list[hash(key)%list.length],cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
 const title=s=>/^[^a-z]+$/.test(s)?s.toLowerCase().replace(/(^|[\s-])([a-z])/g,(_,a,b)=>a+b.toUpperCase()):s;   // shop names are kept in capitals
 const handle=name=>'@'+String(name).toLowerCase().normalize('NFD').replace(/[^a-z ]/g,'').trim().replace(/ +/g,'.');
 // [what the city remembers, its tag, ways to say it]
 const MEMORY=[
  [/^lost (\d+) dollars somewhere near (.+)$/,'crime',m=>[`Down ${m[1]} dollars somewhere near ${m[2]}. If you found it, keep walking until you find me.`,`${m[1]} dollars. Gone. Near ${m[2]}. I had one hand on that pocket.`]],
  [/^lost my rent and my room$/,'life',()=>['No rent, no room. If you see me in a doorway, say hello.','Lost my room. Everything I own fits in one coat.']],
  [/^lost (.+)$/,'goodbye',m=>[`Goodnight, ${m[1]}. This street is quieter without you.`,`We lost ${m[1]}. Light in the window tonight.`,`Thinking about ${m[1]}. That's all.`]],
  [/^had ([\d.]+) dollars lifted by (.+)$/,'crime',m=>[`${m[2]} had ${Math.round(m[1])} dollars out of my pocket. I know your face now.`,`Watch your pockets round ${m[2]}. Cost me ${Math.round(m[1])} dollars to learn that.`,`${Math.round(m[1])} dollars, ${m[2]}. I counted. Did you?`]],
  [/^was arrested by Officer (.+)$/,'crime',m=>[`Officer ${m[1]} and I have met.`,`Yes, I was arrested. Officer ${m[1]} has cold hands.`]],
  [/^arrested (.+)$/,'crime',m=>[`${m[1]} is in the cells. Street's yours again.`,`Took ${m[1]} in. Mind how you go.`]],
  [/^found out (.+) is coloured water$/,'warning',m=>[`${m[1]} is coloured water. I drank the whole bottle to be sure.`,`Save your money. ${m[1]}: water, and a bit of colour.`]],
  [/^bought a bottle of (.+) from (.+)$/,'life',m=>[`${m[2]} swears by ${m[1]}. Bought a bottle. We'll see.`,`One bottle of ${m[1]}. Do not tell me it's water.`]],
  [/^(.+) gave a little$/,'thanks',m=>[`${m[1]} stopped. Most people don't.`,`Thank you, ${m[1]}. It all counts.`]],
  [/^(.+) took me in, off the street$/,'thanks',m=>[`${m[1]} gave me a room. I slept with the light on just to look at it.`,`I have a door again. ${m[1]} did that.`]],
  [/^took (.+) in$/,'life',m=>[`${m[1]} is staying with us now. Bring a chair.`]],
  [/^gave alms to (.+)$/,'life',m=>[`Gave what I had on me to ${m[1]}.`]],
  [/^(?:had to close) (.+)$/,'business',m=>[`We closed ${title(m[1])}. Thank you to everyone who came in out of the rain.`,`${title(m[1])} is shut. I still have the key.`]],
  [/^put my savings into (.+)$/,'business',m=>[`Every cent I had is now ${title(m[1])}. Come in.`]],
  [/^worked out (.+)$/,'discovery',m=>[`I've done it. ${cap(m[1])}. Nobody touch anything.`]],
  [/^started building (.+) on (.+)$/,'building',m=>[`We've started on ${title(m[1])}, ${m[2]}. Mind the ladder.`,`First bricks down for ${title(m[1])}. Come and see it go up.`]],
  [/^finished (.+) on (.+)$/,'building',m=>[`${cap(title(m[1]))} is finished. ${cap(m[2])}. I keep walking past it.`,`It's done. ${cap(title(m[1]))}. Come and see.`]],
  [/^(.+) blew up (.+), which I built$/,'crime',m=>[`${m[1]} blew up ${title(m[2])}. I built that. I'll build it again.`,`${cap(title(m[2]))} is rubble. ${m[1]} did it. Bring a shovel.`]],
  [/^(.+) chipped in for (.+), which I am building$/,'kindness',m=>[`${m[1]} put money in the box for ${title(m[2])}. We are laying faster already.`,`Found cash in the building fund box. ${m[1]}, thank you.`]],
  [/^(.+) paid for (another storey|a greenhouse) on (.+)$/,'kindness',m=>[`${m[1]} paid for ${m[2]} on ${title(m[3])}. I had better find my hammer.`,`${cap(title(m[3]))} is getting ${m[2]}, and ${m[1]} paid for it.`]],
  [/^(.+) paid to mend (.+), which I built$/,'kindness',m=>[`${m[1]} paid to mend ${title(m[2])}. That is decent.`,`${cap(title(m[2]))} will stand again. ${m[1]} paid for the repairs.`]],
  [/^(.+) blew up the house I live in$/,'crime',m=>[`${m[1]} blew up my house. I was only out for bread.`,`Has anyone seen my bed? ${m[1]} blew up the house around it.`]],
  [/^put the last piece on (.+)$/,'building',m=>[`Put the last piece on ${title(m[1])} today. My hands will never be clean.`]],
  [/^was elected mayor$/,'city',()=>['You voted, I counted. I\'m your mayor.','Mayor. Me. Somebody tell my mother.']],
  [/^was taken for a demigod$/,'city',()=>['People keep asking me to bless things. I am not going to argue.']],
  [/^stopped being taken for a demigod$/,'city',()=>['Back to being a person. The hours are better.']],
  [/^started following (.+)$/,'faith',m=>[`${m[1]} said something today and I haven't stopped thinking about it.`]],
  [/^stopped going to the sermons$/,'faith',()=>['I stopped going to the sermons. I sleep in now.']],
  [/^caught (.+) faking a trick$/,'warning',m=>[`It was up ${m[1]}'s sleeve. It is always up the sleeve.`]],
  [/^paid (.+) to be left alone$/,'crime',m=>[`Paid ${m[1]} so I could open my own door.`]],
  [/^took vows and joined the order/,'faith',()=>['I\'ve taken vows. You\'ll find me by the Sunken Gardens, not talking.']],
  [/^left the order$/,'faith',()=>['I left the order. First thing I did was sing.']],
  [/^started doing tricks on the street$/,'life',()=>['Pick a card. Any card. I\'m new at this.']],
  [/^went straight$/,'life',()=>['I went straight. Put your wallets away, I mean it kindly.']],
  [/^joined the police$/,'life',()=>['Got the badge. Please stop laughing.']],
  [/^joined (.+)$/,'life',m=>[`I'm with ${m[1]} now.`]],
  [/^was let out of the cells$/,'crime',()=>['Out. The air tastes of tram.']],
  [/^(\S+) told me (?:he|she) (saw|heard) (.+)$/,'warning',m=>[`${m[1]} ${m[2]} ${m[3]}. Lock up tonight.`]],
  [/^(saw|heard) (.+)$/,'warning',m=>[`I ${m[1]} ${m[2]}. I'm still shaking.`,`${cap(m[1])} ${m[2]}. Did anyone else?`]],
  [/^was hurt by (.+)$/,'crime',m=>[`${cap(m[1])} hurt me. I keep looking over my shoulder.`]],
  [/^(.+) gave me five dollars$/,'thanks',m=>[`${cap(m[1])} gave me five dollars and didn't want a thing.`]],
  [/^(.+) dragged me out of my own car$/,'crime',m=>[`${cap(m[1])} dragged me out of my own car. My own car.`]],
  [/^(.+) put my friend (\S+) in the clinic$/,'crime',m=>[`${m[2]} is in the clinic because of ${m[1]}. I won't forget it.`]]
 ];
 const DOING=[
  [/^eating at (.+)$/,m=>[`At ${title(m[1])}. Don't tell me what's in it.`,`Table by the window, ${title(m[1])}.`]],
  [/^asking for (?:spare change|alms)$/,()=>['Out here with my hat down. A little goes a long way.','Spare a coin? I\'ve got all night.']],
  [/^asleep in a doorway$/,()=>null],[/^asleep/,()=>null],[/^at home$/,()=>null],
  [/^out for a walk$/,()=>['Can\'t sleep. Walking.','The signs look better from the middle of the road.','Walking it off.']],
  [/^on the beat$/,()=>['On the beat. Quiet so far.','If you see me running, go the other way.']],
  [/^selling (.+) on the corner$/,m=>[`${m[1]}, on the corner, while it lasts. Cures most things.`]],
  [/^doing magic tricks for a crowd$/,()=>['Working a crowd. Watch my hands.']],
  [/^watching a show$/,()=>['There\'s a show on in the street. I think I know how it\'s done.']],
  [/^preaching to the street$/,()=>['I am speaking in the street now. Come and disagree with me.']],
  [/^working at (.+)$/,m=>[`On shift at ${title(m[1])}. Come and keep me company.`]],
  [/^building (.+)$/,m=>[`Up the scaffold at ${title(m[1])}. Good view.`,`Bricks all day at ${title(m[1])}.`]],
  [/^sweeping the street$/,()=>['Sweeping. You people drop a lot.']],
  [/^at work \(inventor\)$/,()=>['In the workshop. It hummed. It isn\'t supposed to hum.']],
  [/^queueing to vote$/,()=>['In the queue to vote. Bring a sandwich.']],
  [/^in the cells at the precinct$/,()=>['They let me write one thing from the cells. This is it.']],
  [/^in the clinic$/,()=>['In the clinic. The soup is terrible. I\'m fine.']],
  [/^giving a speech/,()=>['I\'m on a box, asking for your vote.']],
  [/^sitting in silence/,()=>['…']]
 ];
 function voice(text,key,table=MEMORY){for(const row of table){const m=String(text).match(row[0]);if(m){const say=row[row.length-1](m);if(!say)return null;const i=hash(key+text)%say.length;return {tag:row.length>2?row[1]:'now',text:say[i],line:row[0]+'#'+i};}}return null;}
 const NEWSTAG={people:'people',business:'business',crime:'crime',life:'life',discovery:'discovery',building:'building',age:'city',vote:'city',election:'city'};
 // The feed, newest news first with the residents between. The same city always gives the same feed; at most two posts a
 // person, one goodbye per person mourned and a few in all, so one bad day doesn't fill it.
 function posts(full){
  const out=[],mourned=new Set(),news=(full.news||[]).slice().reverse().filter((n,i,all)=>all.findIndex(o=>o.text===n.text)===i).map((n,i)=>({id:'n'+n.d+':'+n.h+':'+hash(n.text),by:null,tag:NEWSTAG[n.kind]||'city',text:n.text,when:n.d===full.day?`today, ${clock(n.h)}`:`day ${n.d}`,src:n.text}));
  // The same wording at most twice in a feed, the same words once, and one event told by two people, not ten.
  const said=[],used=new Map(),fresh=(v,src)=>{const keys=[[v.line,2],['='+v.text,1],[src.replace(/^\S+ told me (?:he|she) |^(?:saw|heard) /g,''),2]];if(keys.some(([k,n])=>(used.get(k)||0)>=n))return false;for(const [k] of keys)used.set(k,(used.get(k)||0)+1);return true;};let goodbyes=0;
  for(const p of [...(full.people||[])].sort((a,b)=>hash(a.id+':'+full.day)-hash(b.id+':'+full.day))){let n=0;
   const now=voice(p.doing,p.id+':'+full.day,DOING);if(now&&hash('now'+p.id+full.day)%3===0&&fresh(now,'now'+p.id)){said.push({id:p.id+':now:'+hash(p.doing),by:p,...now,when:'now',src:p.doing});n++;}
   for(const m of [...(p.mem||[])].reverse()){if(n>=2)break;const v=voice(m,p.id);if(!v)continue;if(v.tag!=='goodbye'&&!fresh(v,m))continue;
    if(v.tag==='goodbye'){const who=m.slice(5);if(mourned.has(who)||goodbyes>=5)continue;mourned.add(who);goodbyes++;}
    said.push({id:p.id+':'+hash(m),by:p,...v,when:'',src:m});n++;}}
  said.sort((a,b)=>hash(a.id)-hash(b.id));
  while(news.length||said.length){if(news.length)out.push(news.shift());out.push(...said.splice(0,news.length?3:said.length));}
  return out;
 }
 const clock=h=>{h=Math.floor(h)%24;return (h%12||12)+(h<12?' am':' pm');};
 // Each chart: rows {name, value, label?, note?, person?}, biggest first; `was` (the last visit's copy) gives the movement.
 function charts(full,was=null){
  const people=full.people||[],count=(f)=>{const m=new Map();for(const p of people)for(const k of [].concat(f(p)||[]))m.set(k,(m.get(k)||0)+1);return [...m];};
  const rows=(list,n=10)=>list.sort((a,b)=>b.value-a.value||String(a.name).localeCompare(b.name)).slice(0,n),byName=new Map(people.map(p=>[p.name,p]));
  const place=p=>{const m=p.doing.match(/^(?:eating|working) at (.+)$/);return m?title(m[1]):null;};
  const took=new Map();for(const p of people)for(const t of p.mem||[]){const m=t.match(/^had ([\d.]+) dollars lifted by (.+)$/);if(m){const x=took.get(m[2])||[0,0];x[0]+=+m[1];x[1]++;took.set(m[2],x);}}
  const kinds=[['Asleep',/^asleep/],['At home',/^(at home|having something to eat at home)/],['Working',/^(working|at work|on the beat|sweeping|driving)/],['Out and about',/^(out for a walk|eating at|meeting|watching|standing|queueing)/],['Getting by',/^(asking|selling|holding|loitering|looking over)/],['In trouble',/^(in the cells|in the clinic|running|chasing)/]];
  const doing=kinds.map(([name,re])=>({name,value:people.filter(p=>re.test(p.doing)).length})),rest=people.length-doing.reduce((a,r)=>a+r.value,0);if(rest)doing.push({name:'Something else',value:rest});
  const out=[
   {id:'fame',title:'Most talked about',about:'Fame in the city, out of 100',max:100,rows:rows(people.filter(p=>p.fame>0).map(p=>({name:p.name,value:p.fame,note:p.lifeName||p.jobName,person:p.id})))},
   {id:'friends',title:'Best connected',about:'How many residents count them as a close friend',unit:'friend',rows:rows(count(p=>p.friends).filter(([n])=>byName.has(n)).map(([name,value])=>({name,value,note:byName.get(name).jobName,person:byName.get(name).id})))},
   {id:'fingers',title:'Lightest fingers',about:'Dollars lifted, as remembered by the people they lifted them from',rows:rows([...took].map(([name,[d,n]])=>({name,value:Math.round(d),label:'$'+Math.round(d),note:n===1?'1 pocket':n+' pockets',person:byName.get(name)?.id})))},
   {id:'places',title:'Busiest doors',about:'People eating or working there right now',unit:'person',units:'people',rows:rows(count(place).map(([name,value])=>({name,value})),8)},
   {id:'homes',title:'Where people live',about:'Residents by home',unit:'person',units:'people',rows:rows(count(p=>p.homeName||'No home').map(([name,value])=>({name:cap(name),value})))},
   {id:'doing',title:'The city right now',about:`What ${people.length} residents are doing`,unit:'person',units:'people',rows:rows(doing.filter(r=>r.value))}
  ].filter(c=>c.rows.length);
  for(const c of out){const old=was?.[c.id];if(!old||['places','doing'].includes(c.id))continue;c.rows.forEach((r,i)=>{const j=old.indexOf(r.name);r.move=j<0?'new':j-i;});}
  return out;
 }
 const ranks=list=>Object.fromEntries(list.map(c=>[c.id,c.rows.map(r=>r.name)]));
 root.BtrDiscover={voice,posts,charts,ranks,handle,MEMORY,DOING};
 if(!root.document)return;

 // ------------------------------------------------------------------ the page
 const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
 const btn=(cls,text,fn)=>{const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,CITY='btr-discover-city',LIKES='btr-discover-hearts',RANKS='btr-discover-ranks';
 let dialog=null,tab='street',city=null,n=0,live=false,asked=false,timer=0,seen=new Set(),waiting=[],shown=[],filter='all',hearts=new Set(read(LIKES,[])),was=read(RANKS,null),library=null,playing=null,vfilter='music',limit=12,opener=null,run=0,misses=0;

 // A face in 12x12 pixels, always the same for the same person: skin, hair and clothes from their look, and what they
 // wear for what they are (police cap, magician's hat, the order's hood, a halo for the demigod).
 const faces=new Map();
 function face(p){const key=p?p.id+':'+p.look+':'+p.life+':'+p.job:'paper';if(faces.has(key))return faces.get(key);
  const c=document.createElement('canvas');c.width=c.height=12;const g=c.getContext('2d'),R=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h);};
  if(!p){R(0,0,12,12,'#efe6cf');R(3,4,6,6,'#b3201c');R(2,5,8,4,'#b3201c');R(6,2,1,2,'#3d2a17');R(7,2,2,1,'#3f7a34');R(3,5,2,2,'#e2665b');}
  else{const h=hash(p.look??p.id),of=(l,s)=>l[(h>>>s)%l.length],skin=of(['#f0c9a4','#dba878','#b98153','#8c5a37','#5f3b25'],0),old=p.age>60,hair=old?of(['#d8d5cd','#a9a69e'],3):of(['#1d1714','#3b2417','#6b4123','#a8762f','#7d2f1c'],3),coat=of(['#7a2f2c','#2f4a6b','#3f5a37','#6b5124','#4c3a63','#2b2b30'],7);
   R(0,0,12,12,of(['#25314a','#3a2a45','#22413c','#4a3320','#2d2d3a'],11));R(2,10,8,2,coat);R(5,9,2,2,skin);R(3,3,6,6,skin);R(3,2,6,2,hair);
   if(p.sex==='f'){R(2,3,1,6,hair);R(9,3,1,6,hair);}else if((h>>>14)%3===0)R(3,7,6,2,hair);
   R(4,5,1,1,'#14100c');R(7,5,1,1,'#14100c');R(5,7,2,1,p.traits?.includes('merry')?'#a33a34':'#7c4a3a');
   if(p.job==='cop'){R(2,1,8,2,'#1b2a4c');R(5,1,2,1,'#f0d27a');}else if(p.life==='magician'){R(3,0,6,2,'#101014');R(2,2,8,1,'#101014');}
   else if(p.life==='monk'){R(2,1,8,2,'#6b4a26');R(2,3,1,7,'#6b4a26');R(9,3,1,7,'#6b4a26');}else if(p.life==='demigod'){R(3,0,6,1,'#ffe27a');}
  }
  const url=c.toDataURL();faces.set(key,url);return url;}
 const avatar=(p,size)=>{const i=el('img','dv-face');i.src=face(p);i.alt='';i.width=i.height=size||44;return i;};
 const ICON={heart:'<path d="M3 3h3v1h1v1h2V4h1V3h3v1h1v4h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5v-1H4V9H3V8H2V4h1z"/>'};
 const icon=k=>`<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true" shape-rendering="crispEdges">${ICON[k]}</svg>`;

 // ---- the city
 async function ask(){clearTimeout(timer);if(!dialog?.open)return;const me=run;
  try{const r=await fetch(`/api/nu-apple/world?full=${n}&me=${read('btr-discover-me',null)||(()=>{const id=Array.from({length:12},()=>'abcdefghijklmnopqrstuvwxyz0123456789'[Math.random()*36|0]).join('');write('btr-discover-me',id);return id;})()}`,{cache:'no-store',signal:AbortSignal.timeout?.(8000)});
   if(!r.ok||!/json/.test(r.headers.get('content-type')||''))throw Error('no city');const j=await r.json();if(me!==run)return;
   const first=!asked;asked=true;const woke=!live;live=true;misses=0;
   if(j.full){n=j.n;const had=!!city&&!first&&shown.length;city=j.full;write(CITY,city);const next=posts(city);
    if(had&&tab==='street'){waiting=next.filter(p=>!seen.has(p.id));pill();}else{waiting=[];if(tab!=='videos')draw();}}
   else if(first&&tab!=='videos')draw();
   if(woke)status();
  }catch{if(me!==run)return;const first=!asked;asked=true;if(++misses>1||first)live=false;status();if(first&&tab!=='videos')draw();}
  if(dialog.open&&me===run)timer=setTimeout(ask,live?8000:30000);}
 function status(){const s=dialog.querySelector('.dv-status');s.classList.toggle('on',live);
  s.textContent=!asked?'Asking the city…':live&&city?`Live from Nu Apple · day ${city.day}`:city?`The city is asleep · last heard on day ${city.day}`:'The city is asleep';}

 // ---- posts
 function postCard(p){const a=el('article','dv-post');a.dataset.tag=p.tag;const who=p.by;
  const side=who?btn('dv-who','',()=>profile(who.id)):el('span','dv-who');side.append(avatar(who));if(who)side.setAttribute('aria-label','About '+who.name);
  const body=el('div','dv-say'),head=el('header'),name=who?btn('dv-name',who.name,()=>profile(who.id)):el('strong','dv-name','The Daily Apple');
  head.append(name);if(who?.id!=null&&who.id===city?.mayor?.id)head.append(el('b','dv-badge','Mayor'));
  head.append(el('span','dv-handle',who?`${handle(who.name)} · ${who.lifeName||who.jobName}`:'@thedailyapple · city desk'));
  const foot=el('footer');foot.append(el('span','dv-tag',p.tag));if(p.when)foot.append(el('time','',p.when));
  const on=hearts.has(p.id),h=btn('dv-heart','',()=>{const now=!hearts.has(p.id);now?hearts.add(p.id):hearts.delete(p.id);write(LIKES,[...hearts].slice(-400));h.setAttribute('aria-pressed',now);if(filter==='loved'&&!now)draw();});
  h.innerHTML=icon('heart');h.setAttribute('aria-pressed',on);h.setAttribute('aria-label','Heart this post');h.title='Heart (kept on this device)';foot.append(h);
  body.append(head,el('p','',p.text),foot);a.append(side,body);return a;}
 const FILTERS=[['all','Everything'],['news','The Daily Apple'],['crime','Trouble'],['life','Life'],['loved','Hearted']];
 const passes=p=>filter==='all'||(filter==='news'?!p.by:filter==='crime'?/crime|warning/.test(p.tag):filter==='life'?!!p.by&&/life|thanks|goodbye|faith|now/.test(p.tag):hearts.has(p.id));
 function chips(list,value,set,label){const row=el('div','dv-chips');row.setAttribute('role','group');row.setAttribute('aria-label',label);for(const [id,text] of list){const b=btn('',text,()=>set(id));b.setAttribute('aria-pressed',id===value);row.append(b);}return row;}
 function street(main){
  if(!city){main.append(empty());return;}
  main.append(chips(FILTERS,filter,id=>{filter=id;limit=12;draw();},'Show'));
  const all=posts(city);shown=all;for(const p of all)seen.add(p.id);
  const list=all.filter(passes),feed=el('div','dv-feed');main.append(feed);
  const more=()=>{for(const p of list.slice(feed.children.length,limit))feed.append(postCard(p));if(limit<list.length){const b=btn('dv-more','More from the street',()=>{limit+=12;const at=feed.children.length;b.remove();more();feed.children[at]?.querySelector('button')?.focus();});main.append(b);}};
  if(list.length)more();else feed.append(el('p','dv-none',filter==='loved'?'Nothing hearted yet. Tap the heart on a post to keep it here.':'Nothing like that on the street right now.'));}
 function pill(){dialog.querySelector('.dv-new')?.remove();if(!waiting.length)return;const b=btn('dv-new',waiting.length===1?'1 new post':waiting.length+' new posts',()=>{waiting=[];limit=12;draw();dialog.querySelector('.dv-scroll').scrollTop=0;});dialog.querySelector('.dv-scroll').prepend(b);}
 function empty(){const d=el('div','dv-none');d.append(el('strong','',asked?'The city is asleep':'Knocking on doors…'),el('p','',asked?'Nu Apple\'s residents live on a server that isn\'t answering just now. The videos and your own records still work.':'Finding out who is up.'));if(asked)d.append(btn('dv-more','Try again',()=>{asked=false;draw();ask();}));return d;}

 // ---- a person
 function profile(id){const p=city?.people.find(x=>x.id===id);if(!p)return;const back=document.activeElement,box=el('div','dv-person');box.setAttribute('role','group');box.setAttribute('aria-label',p.name);
  const shut=()=>{box.remove();dialog.classList.remove('has-person');back?.focus?.();};const top=el('header');const names=el('div');names.append(el('h3','',p.name),el('span','dv-handle',`${handle(p.name)} · ${p.age}`));
  const x=btn('dv-x','×',shut);x.setAttribute('aria-label','Close');top.append(avatar(p,72),names,x);
  const dl=el('dl'),row=(k,v)=>{if(v)dl.append(el('dt','',k),el('dd','',v));};
  row('Now',cap(p.doing));row('Work',cap(p.jobName)+(p.work?` at ${title(p.work)}`:''));row('Known as',p.lifeName&&cap(p.lifeName));row('Lives',p.homeName?cap(p.homeName):'Nowhere just now');row('Is',p.traits?.join(', '));row('Friends',p.friends?.join(', '));
  box.append(top,dl);const own=(p.mem||[]).slice().reverse().map(m=>voice(m,p.id)).filter(Boolean);
  if(own.length){box.append(el('h4','','Lately'));for(const o of own)box.append(el('p','dv-own',o.text));}
  dialog.querySelector('.dv-person')?.remove();dialog.append(box);dialog.classList.add('has-person');box.shut=shut;x.focus();}

 // ---- charts
 function mine(){const out=[],add=(name,value,label,note)=>{if(value>0)out.push({name,label:label??String(value),note});};
  const bl=read('breakline-record-v1',{}),ho=read('btr-hoops-v1',{}),cow=read('cowninja-best',{});
  add('BREAKLINE',bl.wins,bl.wins+(bl.wins===1?' win':' wins'),bl.bestKills?`best round-up: ${bl.bestKills} kills in a match`:'');add('The Orchard Court',ho.wins,ho.wins+(ho.wins===1?' win':' wins'),`${ho.rep||0} rep, best streak ${ho.best||0}`);add('COWNinja',cow.saved,cow.saved+(cow.saved===1?' cow saved':' cows saved'),cow.fullTime?'best full run '+Math.floor(cow.fullTime/60)+':'+String(Math.floor(cow.fullTime%60)).padStart(2,'0'):'');
  return out;}
 function chartCard(c){const s=el('section','dv-chart');s.append(el('h3','',c.title),el('p','dv-about',c.about));const ol=el('ol'),max=c.max||Math.max(...c.rows.map(r=>r.value));
  c.rows.forEach((r,i)=>{const li=el('li'),label=r.label||(c.unit?`${r.value} ${r.value===1?c.unit:c.units||c.unit+'s'}`:String(r.value));li.title=`${i+1}. ${r.name}: ${label}${r.note?` (${r.note})`:''}`;
   const no=el('span','dv-no',i+1),who=r.person!=null&&city?.people.find(p=>p.id===r.person);const line=el('div','dv-line');line.append(who?btn('dv-name',r.name,()=>profile(who.id)):el('span','dv-name',r.name));if(r.note)line.append(el('small','',r.note));
   if(r.move!=null&&r.move!==0){const m=el('i','dv-move',r.move==='new'?'new':(r.move>0?'▲':'▼')+Math.abs(r.move));m.setAttribute('aria-label',r.move==='new'?'new in the chart':r.move>0?`up ${r.move} since your last visit`:`down ${-r.move} since your last visit`);line.append(m);}
   line.append(el('span','dv-value',label));const bar=el('div','dv-bar'),fill=el('i');fill.style.width=Math.max(1.5,r.value/max*100)+'%';bar.append(fill);if(who)li.append(no,avatar(who,32));else{li.classList.add('plain');li.append(no);}const w=el('div','dv-row');w.append(line,bar);li.append(w);ol.append(li);});
  s.append(ol);return s;}
 function chartsTab(main){const own=mine();
  if(city){const mayor=city.people.find(p=>p.id===city.mayor?.id),open=(city.shops||[]).filter(s=>s.open).length,t=el('div','dv-tiles');
   for(const [k,v,fn] of [['Residents',city.people.length],['Doors open',`${open} of ${city.shops.length}`],['Mayor',mayor?.name||'Nobody',mayor&&(()=>profile(mayor.id))],['Discoveries',(city.finds||[]).length]]){const d=fn?btn('dv-tile','',fn):el('div','dv-tile');d.append(el('small','',k),el('strong','',v));t.append(d);}
   main.append(t);const list=charts(city,was),grid=el('div','dv-charts');for(const c of list)grid.append(chartCard(c));main.append(grid);if(live)write(RANKS,ranks(list));}
  else main.append(empty());
  const s=el('section','dv-chart dv-mine');s.append(el('h3','','Your numbers'),el('p','dv-about','Your records in the games, kept on this device'));
  if(own.length){const dl=el('dl');for(const r of own){dl.append(el('dt','',r.name));const dd=el('dd');dd.append(el('strong','',r.label));if(r.note)dd.append(el('small','',r.note));dl.append(dd);}s.append(dl);}else s.append(el('p','dv-none','Win a match, a game or a cow and it shows up here.'));
  main.append(s);}

 // ---- videos
 async function shelves(){if(library)return library;const get=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return r.json();};
  const [own,rooms]=await Promise.all([get('/assets/discover/videos.json').catch(()=>({music:[]})),get('/assets/broadcast/channels.json').catch(()=>({channels:[]}))]);
  const ok=id=>/^[\w-]{11}$/.test(id||'');
  library=[['music','Music',own.music.filter(v=>v.audio||v.file||ok(v.youtube))],...rooms.channels.map(c=>[c.handle,c.title,c.videos.filter(v=>ok(v[0])).map(([id,t,s])=>({id,title:t,artist:c.title,youtube:id,seconds:s}))])].filter(s=>s[2].length);return library;}
 const length=s=>s?`${s>=3600?Math.floor(s/3600)+':':''}${String(Math.floor(s%3600/60)).padStart(s>=3600?2:1,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`:'';
 function stop(){playing?.end?.();playing=null;}
 async function videosTab(main){const me=run,here=tab;main.append(el('p','dv-none','Tuning in…'));const lib=await shelves();if(tab!==here||me!==run)return;main.replaceChildren();
  if(!lib.some(s=>s[0]===vfilter))vfilter=lib[0]?.[0];const stage=el('div','dv-stage');stage.hidden=true;main.append(stage,chips(lib.map(s=>[s[0],s[1]]),vfilter,id=>{vfilter=id;limit=12;draw();},'Channel'));
  const list=lib.find(s=>s[0]===vfilter)?.[2]||[],grid=el('div','dv-videos');main.append(grid);
  const card=v=>{const b=btn('dv-video','',()=>play(v,stage,list,b)),pic=el('span','dv-pic'),img=el('img');img.loading='lazy';img.alt='';img.src=v.cover||(v.youtube?`https://i.ytimg.com/vi/${v.youtube}/mqdefault.jpg`:(v.scenes||[]).find(s=>/webp|jpg|png$/.test(s))||'/images/games/nu-apple.webp');
   img.onload=()=>{if(v.youtube&&img.naturalWidth<=120)b.remove();};img.onerror=()=>img.remove();pic.append(img);if(v.seconds)pic.append(el('time','',length(v.seconds)));b.append(pic,el('strong','',v.title),el('small','',v.artist||''));return b;};
  const more=()=>{for(const v of list.slice(grid.dataset.n||0,limit))grid.append(card(v));grid.dataset.n=limit;if(limit<list.length){const b=btn('dv-more','More',()=>{limit+=12;b.remove();more();});main.append(b);}};more();}
 function play(v,stage,list,from){stop();stage.replaceChildren();stage.hidden=false;const screen=el('div','dv-screen'),info=el('div','dv-info');const text=el('div');text.append(el('h3','',v.title),el('p','',v.about||v.artist||''));
  const next=btn('dv-more','Next',()=>{const i=list.indexOf(v);play(list[(i+1)%list.length],stage,list);}),off=btn('dv-more','Close',()=>{stop();stage.replaceChildren();stage.hidden=true;from?.focus?.();});info.append(text);if(list.length>1)info.append(next);info.append(off);stage.append(screen,info);
  if(v.youtube){const f=el('iframe');f.src=`https://www.youtube-nocookie.com/embed/${v.youtube}?autoplay=1&rel=0`;f.title=v.title;f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';screen.append(f);playing={v,end(){f.remove();}};}
  else if(v.file){const m=el('video');m.src=v.file;m.controls=true;m.autoplay=true;m.playsInline=true;if(v.cover)m.poster=v.cover;screen.append(m);playing={v,end(){m.pause();m.removeAttribute('src');}};}
  else playing=cutVideo(v,screen);
  stage.scrollIntoView({block:'nearest',behavior:reduced?'auto':'smooth'});}
 // A song over game footage: the picture is drawn small in a handful of inks with an ordered dither, changes scene every
 // two bars, pushes in on the beat and swells with the bass of what is really playing.
 const INKS={night:[[9,8,20],[43,27,74],[122,42,92],[232,120,62],[255,226,150]],gold:[[16,20,14],[44,64,38],[120,110,48],[214,168,72],[250,238,200]]};
 function cutVideo(v,screen){const W=240,H=135,c=el('canvas');c.width=W;c.height=H;c.setAttribute('role','img');c.setAttribute('aria-label',`${v.title} by ${v.artist}: game footage cut to the music`);const g=c.getContext('2d',{willReadFrequently:true}),cap=el('div','dv-credit');cap.append(el('strong','',v.title),el('span','',v.artist));
  const audio=el('audio');audio.src=v.audio;audio.controls=true;audio.loop=true;audio.preload='auto';screen.append(c,cap,audio);
  let ctx=null,an=null,bins=null,raf=0,done=false,last=0;const shots=[...new Set(v.scenes)].map(src=>{const film=/\.mp4$/.test(src),m=film?el('video'):new Image();if(film){m.muted=true;m.loop=true;m.playsInline=true;m.preload='auto';}m.src=src;return {src,film,m,ok:()=>film?m.readyState>=2:m.complete&&m.naturalWidth>0};}),of=src=>shots.find(s=>s.src===src);
  audio.onplay=()=>{if(!ctx)try{ctx=new (window.AudioContext||window.webkitAudioContext)();an=ctx.createAnalyser();an.fftSize=256;bins=new Uint8Array(an.frequencyBinCount);ctx.createMediaElementSource(audio).connect(an);an.connect(ctx.destination);}catch{an=null;}ctx?.resume?.();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);};
  const inks=INKS[v.tone]||INKS.night,B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(x=>(x+.5)/16-.5);
  function frame(now){if(done)return;raf=requestAnimationFrame(frame);if(document.hidden||now-last<40)return;last=now;const beat=audio.currentTime*(v.bpm||90)/60,bar=Math.floor(beat/8),src=v.scenes[bar%v.scenes.length],shot=of(src);
   for(const s of shots)if(s.film){if(s===shot){if(s.m.paused&&!audio.paused)s.m.play().catch(()=>{});}else if(!s.m.paused)s.m.pause();}
   if(!shot.ok())return;let low=0;if(an){an.getByteFrequencyData(bins);for(let i=1;i<7;i++)low+=bins[i];low/=6*255;}
   const w=shot.film?shot.m.videoWidth:shot.m.naturalWidth,h=shot.film?shot.m.videoHeight:shot.m.naturalHeight,part=beat%8/8,hit=reduced?0:Math.exp(-(beat%1)*5),z=Math.max(W/w,H/h)*((shot.film?1.06:1.3)+(reduced?0:part*.16)+hit*.025),dir=bar%2?1:-1;
   g.drawImage(shot.m,(W-w*z)/2+dir*(reduced?0:(part-.5)*10),(H-h*z)/2,w*z,h*z);
   const im=g.getImageData(0,0,W,H),d=im.data,N=inks.length-1,lift=low*.16;
   for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){let l=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255;l=(l-.42)*1.25+.45+lift;const k=Math.max(0,Math.min(N,Math.round(l*N+B[(y&3)*4+(x&3)]*.9))),q=inks[k];d[i]=q[0]*.78+d[i]*.22;d[i+1]=q[1]*.78+d[i+1]*.22;d[i+2]=q[2]*.78+d[i+2]*.22;}
   g.putImageData(im,0,0);if(an){g.fillStyle='rgb('+inks[N].join()+')';for(let i=0;i<24;i++){const t=Math.round(bins[2+i*2]/255*22);g.fillRect(6+i*4,H-6-t,3,t+1);}}
   cap.classList.toggle('on',beat%32<8);}
  audio.play().catch(()=>{});raf=requestAnimationFrame(frame);
  return {v,audio,canvas:c,end(){done=true;cancelAnimationFrame(raf);audio.pause();audio.removeAttribute('src');for(const s of shots)if(s.film){s.m.pause();s.m.removeAttribute('src');}ctx?.close?.();}};}

 // ---- the frame round it all
 const TABS=[['street','The street'],['charts','Charts'],['videos','Videos']];
 function build(){dialog=el('dialog');dialog.id='btr-discover';dialog.setAttribute('aria-labelledby','dv-title');
  const top=el('header','dv-top'),names=el('div'),h=el('h2','','Discover');h.id='dv-title';const st=el('p','dv-status');st.setAttribute('role','status');names.append(h,st);
  const nav=el('div','dv-tabs');nav.setAttribute('role','tablist');nav.setAttribute('aria-label','Discover');
  for(const [id,text] of TABS){const b=btn('',text,()=>go(id));b.id='dv-tab-'+id;b.setAttribute('role','tab');b.setAttribute('aria-controls','dv-main');nav.append(b);}
  nav.onkeydown=e=>{const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!d)return;e.preventDefault();const i=(TABS.findIndex(t=>t[0]===tab)+d+TABS.length)%TABS.length;go(TABS[i][0]);nav.children[i].focus();};
  const x=btn('dv-x','×',()=>dialog.close());x.setAttribute('aria-label','Close Discover');top.append(names,nav,x);
  const note=el('p','dv-match','The match goes on while you read.');note.hidden=true;const scroll=el('div','dv-scroll'),main=el('div','dv-main');main.id='dv-main';main.setAttribute('role','tabpanel');scroll.append(main);dialog.append(top,note,scroll);document.body.append(dialog);
  dialog.addEventListener('cancel',e=>{const p=dialog.querySelector('.dv-person');if(p){e.preventDefault();p.shut();}});
  dialog.addEventListener('close',()=>{run++;clearTimeout(timer);stop();dialog.querySelector('.dv-person')?.remove();dialog.classList.remove('has-person');was=read(RANKS,null);opener?.isConnected&&opener.focus?.();});
  // The game listens for keys on the document: nothing typed in here is a move.
  for(const type of ['keydown','keyup'])dialog.addEventListener(type,e=>{if(type==='keydown'&&e.key.toLowerCase()==='u'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)dialog.close();if(e.key!=='Escape')e.stopPropagation();});}
 function go(id){if(id===tab&&dialog.querySelector('.dv-main').children.length)return;tab=id;limit=12;draw();dialog.querySelector('.dv-scroll').scrollTop=0;}
 function draw(){stop();dialog.querySelector('.dv-new')?.remove();const main=dialog.querySelector('.dv-main');main.replaceChildren();main.dataset.tab=tab;main.setAttribute('aria-labelledby','dv-tab-'+tab);
  for(const [id] of TABS){const b=dialog.querySelector('#dv-tab-'+id);b.setAttribute('aria-selected',id===tab);b.tabIndex=id===tab?0:-1;}
  status();if(tab==='street')street(main);else if(tab==='charts')chartsTab(main);else videosTab(main);}
 function open(at){if(!dialog)build();if(at)tab=at;if(!city)city=read(CITY,null);if(document.pointerLockElement)document.exitPointerLock?.();opener=document.activeElement;let match=false;try{match=!!root.breakThyRuleShowroom?.battle?.()?.active?.();}catch{}
  dialog.querySelector('.dv-match').hidden=!match;run++;asked=false;live=false;if(!dialog.open)dialog.showModal();draw();dialog.querySelector('.dv-scroll').scrollTop=0;if(at)dialog.querySelector('#dv-tab-'+tab)?.focus({preventScroll:true});ask();return true;}
 root.btrDiscover={open,close:()=>dialog?.close(),inspect:()=>({open:!!dialog?.open,tab,live,day:city?.day??null,posts:shown.length,waiting:waiting.length,playing:playing?.v?.title||null,time:playing?.audio?.currentTime??null})};
})(typeof window==='undefined'?globalThis:window);
