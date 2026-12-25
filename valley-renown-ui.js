'use strict';
// Thy Valley: the War screens (valley.html). One place for everything about raiding: your rank and spoils at the top, then the
// Road, other villages, the War Table, deeds and the songs; what a raid won you; the small crest in the corner; and what
// shows at the armory. It only draws and calls: valley-neighbours.js talks to the server and runs the fight, and the rules are
// valley-renown.js. createValleyRenownUi(game, net) -> {screen, result, changed, say, crest}
window.createValleyRenownUi=function(game,net){
 const R=window.ValleyRenown,el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;},ui=()=>game.battle.ui,num=n=>Math.round(Number(n)||0),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),many=(n,one,more)=>`${n} ${n===1?one:more}`;
 const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,sound=(n,q)=>game.sound?.play(n,q);
 // ---------------------------------------------------------------- crests, drawn for this game: each rank adds to the one before
 const SHIELD='M24 5L39 10V23C39 33 32.5 40 24 44C15.5 40 9 33 9 23V10Z',RIM='M24 9.500L35 13.200V23C35 30.500 30.500 35.800 24 39.300C17.500 35.800 13 30.500 13 23V13.200Z',
  FLAME='M24 14C29.500 19.500 31.500 23.500 30.500 28C29.700 31.500 27 34 24 34C21 34 18.300 31.800 17.700 28.600C17.200 25.700 18.700 23.400 20.500 22C20.500 24.300 21.500 25.600 22.700 26C21.800 21.300 22.600 17.500 24 14Z',
  SPRIG='M8 39C2.500 32 1.500 23 4.500 14M4.500 14C1.500 13 .5 10.500 1.500 8C4.500 9 5.500 11.500 4.500 14ZM3 22C0 21.500-1.500 19.500-1.500 17C1.500 17.500 3 19.500 3 22ZM3.500 29C.5 29.500-1.500 28-2.500 25.500C.5 25 2.800 26.500 3.500 29ZM6 35.500C3.500 37 1 36.500-1 34.500C1.500 33 4.500 33.500 6 35.500Z',
  SPRIG2='M40 39C45.500 32 46.500 23 43.500 14M43.500 14C46.500 13 47.500 10.500 46.500 8C43.500 9 42.500 11.500 43.500 14ZM45 22C48 21.500 49.500 19.500 49.500 17C46.500 17.500 45 19.500 45 22ZM44.500 29C47.500 29.500 49.500 28 50.500 25.500C47.500 25 45.200 26.500 44.500 29ZM42 35.500C44.500 37 47 36.500 49 34.500C46.500 33 43.500 33.500 42 35.500Z',
  CROSS='M4 4L44 44M44 4L4 44M2 9L9 2M39 2L46 9',SPARKS='M24-5l2 3.500-2 3.500-2-3.500zM13-2l1.700 3-1.700 3-1.700-3zM35-2l1.700 3-1.700 3-1.700-3z',
  RAYS=Array.from({length:16},(_,i)=>{const a=i*Math.PI/8,p=r=>(24+Math.sin(a)*r).toFixed(1)+' '+(23-Math.cos(a)*r).toFixed(1);return `M${p(18)}L${p(i%2?26:30)}`;}).join('');
 const TINT=['#a39c8f','#d29560','#dcc79c','#f0c873','#f58e5e','#c6d8ff','#ffe58f'],FIELD=['#2b261e','#3a2a1b','#3d3421','#453217','#541f13','#243252','#6b4a10'],CLOTH=['#6d675d','#8a5a34','#9a8458','#b8862f','#a23a24','#38528f','#d9a62e'];
 function layers(rank){const n=clamp(rank|0,0,6),c=TINT[n],L=[],add=(d,fill,stroke,w=1.8)=>L.push({d,fill,stroke,w});
  if(n>=6)add(RAYS,null,c,1.6);if(n===4)add(CROSS,null,c,2.2);if(n>=2)add(SPRIG+SPRIG2,c,c,1.3);add(SHIELD,FIELD[n],c,n?2.4:2);if(n>=1)add(RIM,null,c,1);
  if(n===1)add('M24 18l6 6-6 6-6-6z',c,null);if(n===2)add('M17 27l7-7 7 7M17 33l7-7 7 7',null,c,2.6);if(n>=3)add(FLAME,c,null);if(n>=5)add(SPARKS,c,null);return L;}
 const crest=(rank,cls='crest')=>`<svg class="${cls}" viewBox="-6 -8 60 58" aria-hidden="true">${layers(rank).map(l=>`<path d="${l.d}" style="fill:${l.fill||'none'};stroke:${l.stroke||'none'};stroke-width:${l.w}"/>`).join('')}</svg>`;
 // the same drawing onto a canvas, for the banner at the armory
 function paint(g,rank,x,y,size){g.save();g.translate(x,y);g.scale(size/60,size/60);g.translate(-24,-21);g.lineJoin=g.lineCap='round';for(const l of layers(rank)){const p=new Path2D(l.d);if(l.fill){g.fillStyle=l.fill;g.fill(p);}if(l.stroke){g.strokeStyle=l.stroke;g.lineWidth=l.w;g.stroke(p);}}g.restore();}
 // ---------------------------------------------------------------- icons
 const svg=(d,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
 const I={spoils:'<path d="M12 2.500l8.500 5v9L12 21.500l-8.500-5v-9z"/><path d="M12 8l4 4-4 4-4-4z" style="fill:currentColor"/>',
  road:'<path d="M7 21c0-4 10-5 10-9S7 7.500 7 3"/><circle cx="7" cy="3.500" r="1.500"/><circle cx="7" cy="20.500" r="1.500"/>',villages:'<path d="M3 20v-7l5-4.500 5 4.500v7zM13 20v-9l4-3.500 4 3.500v9z"/>',table:'<path d="M3 9h18M5 9v11M19 9v11M8 9l1-5h6l1 5"/>',deeds:'<circle cx="12" cy="9" r="6"/><path d="M8.500 14L7 21.500l5-3 5 3-1.500-7.500"/>',songs:'<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>',
  lock:'<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>',close:'<path d="M6 6l12 12M18 6L6 18"/>',
  taker:'<path d="M9 7.500h6M9.500 4l1.500 3.500M14.500 4L13 7.500M9 7.500C6 10 4.500 13.500 5 17c.3 2 2 3 4 3h6c2 0 3.700-1 4-3 .5-3.500-1-7-4-9.500"/>',breaker:'<path d="M9 7.500L13.500 3 21 10.500 16.500 15zM12.800 11.200L4 20"/>',slinger:'<circle cx="17" cy="7" r="3.500"/><path d="M14 9C10.500 12 6 15 4 20M19 10c-1 5-6.500 9-15 10"/>',
  bomber:'<path d="M7 9.500h10c1.500 3 1.500 7.500 0 10.500H7c-1.500-3-1.500-7.500 0-10.500zM6 13h12M6 17h12M12 9.500C12 6 14 5 16.500 5.500M19 3v2M21 6.500h-2"/>',muster:'<circle cx="12" cy="7" r="3"/><path d="M7 20c0-4.500 2-7 5-7s5 2.500 5 7M5 13c-2 .8-3 3-3 6M19 13c2 .8 3 3 3 6"/><circle cx="5" cy="9.500" r="1.800"/><circle cx="19" cy="9.500" r="1.800"/>',
  watch:'<path d="M7 21l1.500-11h7L17 21M6 10V4h3v2h2V4h2v2h2V4h3v6zM11 21v-5h2v5"/>',stake:'<path d="M4 21V8l2-4 2 4v13M10 21V8l2-4 2 4v13M16 21V8l2-4 2 4v13M2 15h20"/>',pit:'<path d="M2 8h4l3 12h6l3-12h4M10 20l1-6 1 6M13 20l1-5 1 5"/>',heart:'<path d="M12 20C5 15.500 3 12 3 8.800 3 6 5 4 7.500 4c2 0 3.500 1 4.500 2.800C13 5 14.500 4 16.500 4 19 4 21 6 21 8.800c0 3.200-2 6.700-9 11.200z"/>'};
 const icon=(n,cls)=>svg(I[n],cls),html=(e,h)=>{e.innerHTML=h;return e;},button=(text,fn,cls)=>ui().button(text,fn,cls);
 const starRow=(n,cls='war-stars')=>{const s=el('span',cls);s.setAttribute('role','img');s.setAttribute('aria-label',`${n} of 3 stars`);for(let i=0;i<3;i++)s.append(el('i',i<n?'got':'',i<n?'★':'☆'));return s;};

 // ---------------------------------------------------------------- what the screen knows
 const st=()=>net.rec()?.standing||null;
 const TABS=[['road','The Road'],['villages','Villages'],['table','War Table'],['deeds','Deeds'],['songs','Songs']];
 let tab='road',view=null,road=null,songs=null,roadErr='',songsErr='',villagesErr='',bought='',shownSpoils=null,msgAt=0;
 const live=()=>view&&view.body.isConnected&&!document.querySelector('#panel').hidden;
 function say(text){if(!live())return ui().toast(text,'cold');const n=++msgAt;view.msg.textContent=text;view.msg.hidden=false;setTimeout(()=>{if(n===msgAt&&view)view.msg.hidden=true;},5000);}
 // ---------------------------------------------------------------- the screen
 function screen(b,first){b.className='war';if(first)tab=first;bought='';
  const head=el('header','war-head'),tabs=el('div','war-tabs'),msg=el('p','war-msg'),body=el('div','war-body'),foot=el('footer','war-foot');msg.hidden=true;msg.setAttribute('role','status');tabs.setAttribute('role','tablist');
  b.append(head,tabs,msg,body,foot);view={box:b,head,tabs,msg,body,foot};header();
  foot.append(button('Build defences',()=>ui().open(x=>{ui().heading(x,'Build defences');game.ui.village.defences(x,true);const m=el('div','menu');m.append(button('Back to War',()=>ui().open(q=>screen(q)),'quiet'));x.append(m);}),'war-build'));
  if(!net.local){tabs.hidden=true;body.append(el('p','war-lead','Raiding other players’ villages needs the game server. This copy of the page has none, so here only the Quiet One comes.'));net.home(body);return;}
  if(!net.on()){tabs.hidden=true;shut(body);return;}
  for(const [id,name] of TABS){const q=el('button','war-tab');q.type='button';q.dataset.tab=id;q.setAttribute('role','tab');q.innerHTML=icon(id)+`<span>${name}</span><i hidden></i>`;q.onclick=()=>{tab=id;view.msg.hidden=true;bought='';draw();view.body.scrollTop=0;load();};tabs.append(q);}
  draw();load();refresh();b.querySelector(`.war-tab[data-tab="${tab}"]`)?.focus({preventScroll:true});}
 function header(){if(!view)return;const h=view.head,s=net.local?st():null,x=el('button','x war-x');x.type='button';x.setAttribute('aria-label','Close');x.innerHTML=icon('close');x.onclick=ui().closePanels;
  h.replaceChildren();const mid=el('div','war-rank'),title=el('h2','',s?s.rankName:'War');title.id='panel-title';
  if(!s){mid.append(title,el('p','war-sub','Raids, ranks and spoils'));h.append(html(el('div','war-crest'),crest(0)),mid,x);return;}
  const next=R.RANKS[s.rank+1],from=R.RANKS[s.rank].at,bar=el('div','war-bar'),fill=el('i');fill.style.width=(next?clamp((s.renown-from)/(next.at-from),0,1)*100:100)+'%';bar.append(fill);
  mid.append(title,bar,el('p','war-sub',next?`${num(s.renown)} renown · ${next.at-s.renown} to ${next.name}`:`${num(s.renown)} renown · the highest rank`));
  const purse=el('div','war-spoils');purse.innerHTML=icon('spoils')+'<b></b><small>spoils</small>';const n=purse.querySelector('b');n.textContent=num(shownSpoils??s.spoils);if(shownSpoils!==null&&shownSpoils!==s.spoils){count(n,shownSpoils,s.spoils,600,v=>v,'tick_spoils');}shownSpoils=s.spoils;
  h.append(html(el('div','war-crest'),crest(s.rank)),mid,purse,x);}
 function count(node,from,to,ms,text,tick){if(calm()||from===to){node.textContent=text(to);return;}const t0=performance.now();let last=0;const step=()=>{if(node.dataset.done)return;const now=performance.now(),k=clamp((now-t0)/ms,0,1);node.textContent=text(Math.round(from+(to-from)*(1-(1-k)*(1-k))));if(now-last>85&&k<1){last=now;if(tick)sound(tick);}if(k<1)setTimeout(step,30);};step();}
 // before the gates are open
 function shut(body){const rec=net.rec(),s=st(),list=el('ul','war-intro');
  if(rec&&s){body.append(el('p','war-lead','Your gates are shut.'),el('p','',`Your ${s.renown} renown, ${s.spoils} spoils and War Table levels are kept. Open again to raid.`));}
  else{for(const [i,t] of [['road','Raid other villages, and the twelve strongholds of the Road.'],['heart','Others can raid yours while you are away. Nobody dies, and at most a fifth of the stores can go.'],['deeds','Win renown to rise in rank, and spoils to buy lasting strength.']])list.append(html(el('li'),icon(i)+`<span>${t}</span>`));body.append(list);}
  const go=button('Open the gates',async()=>{go.disabled=true;go.textContent='Opening the gates…';try{await net.openGates();tab='road';road=songs=null;ui().open(q=>screen(q));}catch(x){go.disabled=false;go.textContent='Open the gates';sound('locked');say(x.message);}},'main war-wide');
  body.append(go,el('p','fine','This puts a copy of your village on the game server: buildings, stores, and the villagers’ names from the game’s own list. Nothing about you. You can close the gates again: the copy is deleted, and your renown, spoils and levels are kept.'));net.home(body);}
 // ask the server about yourself, and draw again with the answer
 async function refresh(){villagesErr='';try{await net.sync(false);}catch(e){villagesErr=e.message;say(e.message);}if(!live())return;if(!net.on())return ui().open(q=>screen(q));header();if(tab!=='road'&&tab!=='songs'||view.body.querySelector('.war-wait:not(.error)'))draw(true);else dots();}
 async function load(){if(tab==='road'){roadErr='';try{const a=await net.ask('road');road={at:performance.now(),rungs:a.rungs};}catch(e){roadErr=e.message;}if(live()&&tab==='road')draw(true);}
  else if(tab==='songs'){songsErr='';try{songs=await net.ask('songs');}catch(e){songsErr=e.message;}if(live()&&tab==='songs')draw(true);}}
 const strikes=()=>(net.last()?.reports||[]).filter(r=>r.back),affordable=s=>s?R.LINES.filter(l=>!R.canBuy(s,l.id)):[];
 function dots(){const d={villages:strikes().length,table:affordable(st()).length};for(const q of view.tabs.children){const i=q.querySelector('i'),id=q.dataset.tab,on=q.dataset.tab===tab;q.classList.toggle('on',on);q.setAttribute('aria-selected',on);i.hidden=!d[id];if(d[id])q.title=id==='villages'?'Somebody to strike back at':'Something you can buy';}}
 function draw(keep){const body=view.body,at=body.scrollTop;body.replaceChildren();body.dataset.tab=tab;dots();if(!st())return waiting(body,villagesErr,refresh);PAGE[tab](body);if(keep&&tab!=='road')body.scrollTop=at;else if(keep){if(at)body.scrollTop=at;else toNext();}}
 function waiting(box,err,again){if(!err){const w=el('div','war-wait');w.append(el('i'),el('i'),el('i'),el('p','','Asking the server…'));box.append(w);return;}const w=el('div','war-wait error');w.append(el('p','',err),button('Try again',()=>{again();draw();},''));box.append(w);}

 // ---------------------------------------------------------------- the road
 const left=k=>road?Math.max(0,road.rungs[k-1].wait-(performance.now()-road.at)):0,time=ms=>ms>=59500?`${Math.ceil(ms/60000)} min`:`${Math.max(1,Math.ceil(ms/1000))} s`;
 const facts=q=>[many(q.people,'person','people'),q.walls?many(q.walls,'wall','walls'):'no wall',q.towers?many(q.towers,'tower','towers'):'no tower'].join(' · ');
 // the markers wind from side to side down the page
 const LANE=[20,40,52,40,20,12,28,48,52,34,16,28];
 function toNext(){const n=view?.body.querySelector('.stop.next')||view?.body.querySelector('.stop.beaten:last-of-type');if(n)view.body.scrollTop=Math.max(0,n.offsetTop-view.body.offsetTop-70);}
 const PAGE={
  road(body){if(!road)return waiting(body,roadErr,load);if(roadErr)body.append(el('p','war-err',roadErr));
   const stars=road.rungs.reduce((n,q)=>n+q.best,0),top=el('p','war-note',`Twelve strongholds that belong to nobody. ${stars} of 36 stars.`),list=el('ol','road');body.append(top,list);
   road.rungs.forEach((q,i)=>{const beaten=q.best>0,next=q.open&&!beaten,state=beaten?'beaten':next?'next':'locked',li=el('li','stop '+state+(q.ready?'':' unraised')),x=LANE[i],a=i?(LANE[i-1]+x)/2:x,z=i<11?(x+LANE[i+1])/2:x;li.dataset.rung=q.rung;
    const way=el('div','way');way.innerHTML=`<svg viewBox="0 0 64 100" preserveAspectRatio="none" aria-hidden="true">${i?`<path d="M${a} 0C${a} 25 ${x} 25 ${x} 50"/>`:''}${i<11?`<path d="M${x} 50C${x} 75 ${z} 75 ${z} 100"/>`:''}</svg>`;const dot=el('span','mark');dot.style.left=x/64*100+'%';if(state==='locked')dot.innerHTML=icon('lock');else dot.textContent=q.rung;way.append(dot);
    const card=el('div','card'),t=el('div','t'),h=el('div','h');h.append(el('b','',q.name),starRow(q.best));t.append(h);
    t.append(el('span','facts',q.ready?facts(q):'The server is still building this one.'));
    const pays=R.gain({kind:'road',stars:1,rung:q.rung,best:0});if(q.best<3&&q.open&&q.ready)t.append(el('span','pays',`Each new star: +${pays.spoils} spoils, +${pays.renown} renown`));
    card.append(t);
    if(!q.open)card.append(el('span','state',`Win a star at ${road.rungs[i-1]?.name||'the stop before'}`));
    else if(!q.ready)card.append(el('span','state','Not raised yet'));
    else if(left(q.rung)){const w=el('span','state countdown',`Again in ${time(left(q.rung))}`);w.dataset.rung=q.rung;card.append(w);}
    else card.append(button('Look',()=>net.scout({id:q.id,rung:q.rung,name:q.name}),next?'main':''));
    li.append(way,card);list.append(li);});
   if(road.rungs.some(q=>!q.ready))again();tick();},
  villages(body){const a=net.last(),box=el('section','near');body.append(box);
   if(!a){waiting(box,villagesErr,refresh);net.home(box);return;}if(villagesErr)box.append(el('p','war-err',villagesErr));
   const h=a.shield/3600e3;box.append(el('p','war-note',`Others know your village as ${a.name}. ${h>0?`Nobody can raid it for ${h>=1.5?Math.round(h)+' hours':h>=.9?'an hour':Math.ceil(h*60)+' minutes'}${a.targets.length?'; going out yourself ends that':''}.`:'It has no shield right now.'}${net.armed()?' Your armory adds fighters and powder.':''}`));
   const back=strikes();if(back.length){box.append(el('h3','','Strike back'));const l=el('div','raids');for(const r of back.slice(0,3)){const q=el('article','owed'),t=el('div');const got=Object.entries(r.taken||{}).filter(([,n])=>n).map(([k,n])=>n+' '+k).join(', ');t.append(el('b','',r.who),el('span','',`Raided you${got?` and took ${got}`:''}. Win a star back and it pays 50% more.`));q.append(t,strike(r));l.append(q);}box.append(l);}
   box.append(el('h3','','Villages in reach'));const l=el('div','raids war-targets');box.append(l);if(!a.targets.length)l.append(el('p','war-empty','Nobody is within reach at the moment. Villages show up here when their shield has run out. The Road is always open.'));
   for(const v of a.targets){const q=el('article'),t=el('div'),who=el('b','',v.name);if(v.grown)who.append(el('em','',' grown by the game'));t.append(who,el('span','rankline',`${R.RANKS[v.rank??0].name} · ${num(v.renown)} renown`),el('span','',`Day ${v.day} · ${facts(v)}`),el('span','take',`Up to ${v.worth} to take`));
    q.append(html(el('div','mini'),crest(v.rank)),t,button('Look',()=>net.scout(v),'main'));l.append(q);}
   if(a.reports.length){box.append(el('h3','','What happened'));const o=el('div','raids');for(const r of a.reports){const q=el('article'),t=el('div'),in_=r.way==='in',got=Object.entries(r.taken||{}).filter(([,n])=>n).map(([k,n])=>n+' '+k).join(', ')||'nothing';
      t.append(el('b','',in_?`${r.who} raided you`:`You raided ${r.who}`),el('span','',(in_?(r.lost?'They took ':'You held. They took '):(r.lost?'You took ':'They held. You took '))+got));if(r.stars!==undefined){const m=el('span','marks');m.append(starRow(r.stars),document.createTextNode(` ${num(r.ruin)}% ruined${r.rung?' · the Road':''}`));t.append(m);}
      const acts=el('div','acts');if(r.tape)acts.append(button('Watch',()=>{ui().closePanels();net.watch(r);},'small'));if(r.back&&!back.slice(0,3).includes(r))acts.append(strike(r));q.append(t);if(acts.childElementCount)q.append(acts);o.append(q);}box.append(o);}
   net.home(box);const m=el('div','menu');const c=button('Close the gates',async()=>{c.disabled=true;try{await net.closeGates();ui().open(q=>screen(q));}catch(e){c.disabled=false;say(e.message);}},'quiet');m.append(c,el('p','fine','The copy of your village is deleted. Your renown, spoils and levels are kept.'));box.append(m);},
  table(body){const s=st();for(const [side,title,note] of [['attack','Attack','For the raids you lead.'],['defence','Defence','Works at home, and when others raid you.']]){body.append(el('h3','',title),el('p','war-note',note));const l=el('div','lines');body.append(l);
     for(const q of R.LINES.filter(q=>q.side===side)){const lvl=s.war[q.id]||0,why=R.canBuy(s,q.id),cost=R.cost(q.id,lvl+1),card=el('article','line'+(why?'':' can')+(why==='max'?' full':''));card.dataset.line=q.id;
      const t=el('div','t'),pips=el('span','pips');pips.setAttribute('role','img');pips.setAttribute('aria-label',`Level ${lvl} of ${q.max}`);for(let i=0;i<q.max;i++)pips.append(el('i',i<lvl?'on'+(bought===q.id&&i===lvl-1?' new':''):''));
      t.append(el('b','',q.name),el('span','',q.text),pips);card.append(html(el('div','glyph'),icon(q.id)),t);
      const act=el('div','buy');if(why==='max')act.append(el('span','done','Complete'));else{const buy=button('',()=>spend(q,buy),why?'':'main');buy.innerHTML=`Buy ${icon('spoils')}<b>${cost}</b>`;buy.setAttribute('aria-label',`Buy ${q.name} for ${cost} spoils`);if(why)buy.disabled=true;act.append(buy);
       if(why)act.append(el('small','',why==='rank'?`Needs rank ${R.RANKS[lvl]?.name||''}`:why==='spoils'?`Needs ${cost-s.spoils} more spoils`:'Not yet'));}
      card.append(act);l.append(card);}}},
  deeds(body){const s=st(),done=new Set(s.deeds),earned=R.DEEDS.filter(d=>done.has(d.id)).reduce((n,d)=>n+d.spoils,0);body.append(el('p','war-note',`${done.size} of ${R.DEEDS.length} done · ${earned} spoils from deeds. Each pays once.`));const l=el('div','deeds');body.append(l);
   for(const d of [...R.DEEDS].sort((a,b)=>done.has(b.id)-done.has(a.id))){const on=done.has(d.id),c=el('article','deed'+(on?' done':'')),t=el('div','t');c.dataset.deed=d.id;t.append(el('b','',d.name),el('span','',d.text));const p=!on&&progress(d.id,s);if(p){const bar=el('div','war-bar'),i=el('i');i.style.width=clamp(p[0]/p[1],0,1)*100+'%';bar.append(i);t.append(bar,el('small','',`${p[0]} of ${p[1]} ${p[2]}`));}
    const pay=el('span','pay');pay.innerHTML=(on?'✓ ':'+')+icon('spoils')+d.spoils;pay.setAttribute('aria-label',on?`Done, paid ${d.spoils} spoils`:`Pays ${d.spoils} spoils`);c.append(html(el('div','medal'),icon('deeds')),t,pay);l.append(c);}},
  songs(body){if(!songs)return waiting(body,songsErr,load);if(songsErr)body.append(el('p','war-err',songsErr));body.append(el('p','war-note','The villages most sung about, by renown.'));const l=el('ol','songs');body.append(l);
   const row=(v,place)=>{const li=el('li',v.me?'me':''),t=el('div','t');t.append(el('b','',v.name+(v.me?' (you)':'')),el('span','',`${v.rankName} · ${num(v.stars)} ★ on the Road`));const n=el('span','n');n.append(el('b','',String(num(v.renown))),el('small','','renown'));li.append(el('span','place',String(place)),html(el('div','mini'),crest(v.rank)),t,n);return li;};
   if(!songs.top?.length)body.append(el('p','war-empty','No songs yet. Win a raid and be the first.'));songs.top?.forEach((v,i)=>l.append(row(v,i+1)));
   if(songs.place>(songs.top?.length||0)){const s=st(),mine=el('ol','songs');mine.append(row({name:net.last()?.name||net.rec().name,rank:s.rank,rankName:s.rankName,renown:s.renown,stars:Object.values(s.road).reduce((a,c)=>a+c,0),me:true},songs.place));body.append(el('p','war-note',`Your place: ${songs.place} of ${songs.of}`),mine);}else if(songs.of>1)body.append(el('p','war-note',`Your place: ${songs.place} of ${songs.of}`));}};
 const strike=r=>{const b=button('Strike back +50%',()=>net.scout({back:r.id,name:r.who}),'strike');return b;};
 function progress(id,s){const t=s.tally,rung=Math.max(0,...Object.entries(s.road).filter(q=>q[1]>0).map(q=>+q[0])),stars=Object.values(s.road).reduce((a,c)=>a+c,0),of=(n,m,w)=>[Math.min(num(n),m),m,w];
  return {rubble1:of(t.razed,25,'buildings'),rubble2:of(t.razed,100,'buildings'),rubble3:of(t.razed,400,'buildings'),haul:of(t.loot,500,'carried home'),door1:of(t.held,1,'attacks thrown back'),door2:of(t.held,5,'attacks thrown back'),door3:of(t.held,20,'attacks thrown back'),
   mile1:of(rung,3,'strongholds along'),mile2:of(rung,6,'strongholds along'),mile3:of(rung,9,'strongholds along'),mile4:of(rung,12,'strongholds along'),whole:of(stars,36,'stars'),named:of(s.peak,R.RANKS[2].at,'renown'),feared:of(s.peak,R.RANKS[4].at,'renown'),undying:of(s.peak,R.RANKS[6].at,'renown')}[id];}
 async function spend(q,b){b.disabled=true;try{await net.spend(q.id);bought=q.id;sound('buy');}catch(e){sound('locked');say(e.message);}if(live()){header();draw(true);}}
 // the countdowns on the road, and the strongholds still being built
 let ticking=0,asking=0;
 function tick(){if(ticking)return;ticking=setInterval(()=>{if(!live()||tab!=='road'){clearInterval(ticking);ticking=0;return;}let over=false;for(const w of view.body.querySelectorAll('.countdown')){const ms=left(+w.dataset.rung);if(ms)w.textContent=`Again in ${time(ms)}`;else over=true;}if(over)draw(true);},1000);}
 function again(){if(asking)return;asking=setTimeout(()=>{asking=0;if(live()&&tab==='road')load();},6000);}

 // ---------------------------------------------------------------- what a raid won you, a step at a time
 function result(b,a,ctx){b.className='war-result';const s=a.sum,g=a.gain,now=a.standing,n=s.taken.food+s.taken.wood+s.taken.stone,waits=[],ends=[];let finished=false;
  const later=(ms,fn)=>{if(calm())return fn();let ran=false;const run=()=>{if(!ran){ran=true;fn();}};waits.push(setTimeout(run,ms));ends.push(run);};
  const show=(node,ms,fn)=>{node.classList.add('soon');b.append(node);later(ms,()=>{node.classList.remove('soon');fn?.();});return node;};
  ui().heading(b,s.lost?(n?'They come home loaded':'They come home dusty'):'They come home tired');
  const won=el('p','won raid-end');won.setAttribute('aria-label',`${s.stars} of 3 stars`);for(let i=0;i<3;i++){const star=el('span',i<s.stars?'got':'',i<s.stars?'★':'☆');star.style.animationDelay=(.25+i*.34)+'s';won.append(star);}b.append(won);sound('stars',s.stars);
  b.append(el('p','war-say',s.lost?(n?`Your people took what they came for from ${s.who}.`:`Your people knocked ${s.who} about badly.`):`${s.who} held. Your people got away with ${n||'nothing'}.`));
  // renown, counting into the bar of your rank
  const was=Math.max(0,now.renown-g.renown),oldRank=R.rankOf(was),frame=rank=>({from:R.RANKS[rank].at,next:R.RANKS[rank+1]||null}),part=(v,rank)=>{const f=frame(rank);return (f.next?clamp((v-f.from)/(f.next.at-f.from),0,1):1)*100;};
  const box=el('div','gain renown'+(g.renown<0?' down':g.renown?'':' none')),badge=html(el('div','war-crest'),crest(oldRank)),mid=el('div'),big=el('b','big'),sub=el('small'),bar=el('div','war-bar'),fill=el('i'),sign=v=>(v<0?'−':'+')+Math.abs(v)+' renown',under=(v,rank)=>{const f=frame(rank);return f.next?`${R.RANKS[rank].name} · ${f.next.at-v} to ${f.next.name}`:R.RANKS[rank].name;};
  big.textContent=sign(0);sub.textContent=under(was,oldRank);fill.style.width=part(was,oldRank)+'%';bar.append(fill);mid.append(big,bar,sub);box.append(badge,mid);
  show(box,1200,()=>{count(big,0,g.renown,650,sign,'tick_renown');if(g.rankUp!=null){fill.style.width='100%';}else{if(R.rankOf(now.renown)!==oldRank){badge.innerHTML=crest(now.rank);}fill.style.width=part(now.renown,now.rank)+'%';sub.textContent=under(now.renown,now.rank);}});
  const spoil=el('div','gain spoils'),sv=el('b','big'),st_=el('small','',`${num(now.spoils)} to spend`);sv.textContent='+0 spoils';spoil.append(html(el('div','glyph'),icon('spoils')),sv,st_);show(spoil,1950,()=>count(sv,0,g.spoils,500,v=>`+${v} spoils`,'tick_spoils'));
  if(g.back)show(el('p','war-back','You struck back: 50% more.'),2300);
  if(g.rung&&g.newStars){const r=el('div','gain road-gain'),t=el('div');t.append(el('b','',`${s.who}: ${many(g.newStars,'new star','new stars')}`),el('small','',`The Road, stronghold ${g.rung} of 12`));r.append(starRow(now.road[g.rung]||s.stars),t);show(r,2500);}
  g.deeds.forEach((id,i)=>{const d=R.DEEDS.find(q=>q.id===id);if(!d)return;const c=el('article','deed done new'),t=el('div','t');t.append(el('small','','Deed done'),el('b','',d.name),el('span','',d.text));const pay=el('span','pay');pay.innerHTML='+'+icon('spoils')+d.spoils;c.append(html(el('div','medal'),icon('deeds')),t,pay);show(c,2700+i*Math.min(220,500/g.deeds.length),()=>sound('deed'));});
  // a new rank is its own moment
  if(g.rankUp!=null){const up=el('div','rank-up'),name=R.RANKS[g.rankUp].name;up.style.setProperty('--c',TINT[g.rankUp]);up.append(html(el('div','war-crest'),crest(g.rankUp)),el('small','','A new rank'),el('b','',name),el('p','',`They now call your village ${name}.`));
   show(up,3200,()=>{sound('rankup');badge.innerHTML=crest(g.rankUp);fill.style.width=part(now.renown,g.rankUp)+'%';sub.textContent=under(now.renown,g.rankUp);up.scrollIntoView({block:'nearest',behavior:calm()?'auto':'smooth'});});}
  else if(now.rank<oldRank)show(el('p','war-say',`You are now called ${now.rankName}.`),2200);
  const l=el('dl'),add=(k,v)=>l.append(el('dt','',k),el('dd','',v));add('Ruined',s.ruin+'%');add('Buildings brought down',String(s.razed));add('Brought home',Object.entries(s.taken).filter(([,n])=>n).map(([k,n])=>n+' '+k).join(', ')||'Nothing');add('Yours knocked down',`${s.fell} of ${s.size}`);if(s.hurt.length)add('Theirs knocked down',String(s.hurt.length));b.append(l);
  const can=affordable(now),m=el('div','menu result-acts');if(can.length)m.append(el('p','war-can',`You can now afford ${can[0].name}${can.length>1?` and ${can.length-1} more`:''}.`));
  m.append(button('Back to the valley',ui().closePanels,'main'));const row=el('div','row');if(g.rung||s.grown&&g.newStars)row.append(button('The Road',()=>ui().open(q=>screen(q,'road'))));if(can.length)row.append(button('War Table',()=>ui().open(q=>screen(q,'table'))));row.append(button('Watch it again',ctx.watch,'quiet'));m.append(row);b.append(m);
  // a tap anywhere finishes the telling at once
  const skip=()=>{if(finished)return;finished=true;for(const t of waits)clearTimeout(t);for(const f of ends)f();for(const [node,text] of [[big,sign(g.renown)],[sv,`+${g.spoils} spoils`]]){node.dataset.done='1';node.textContent=text;}b.classList.add('skipped');};
  b.onpointerdown=e=>{if(!e.target.closest('button'))skip();};setTimeout(()=>{finished=true;},4300);}

 // ---------------------------------------------------------------- the crest in the corner, and the honours at the armory
 const chip=el('button');chip.id='war-chip';chip.type='button';chip.hidden=true;document.querySelector('#side').prepend(chip);chip.onclick=()=>{ui().open(b=>screen(b));};
 let chipKey='';
 function changed(){const s=st(),on=net.on()&&!!s;chip.hidden=!on;document.body.classList.toggle('has-war',on);
  if(on){const can=affordable(s).length,back=strikes().length,key=[s.rank,s.spoils,!!can,back].join();if(key!==chipKey){chipKey=key;chip.innerHTML=crest(s.rank)+icon('spoils')+`<b>${num(s.spoils)}</b>`+(can||back?`<i class="${back?'back':''}"></i>`:'');chip.setAttribute('aria-label',`War: ${s.rankName}, ${s.spoils} spoils.${back?' Somebody to strike back at.':''}${can?' Something can be bought.':''}`);}}
  game.build.honours?.(s?{rank:s.rank,road:s.road,cloth:CLOTH[s.rank]||CLOTH[0],paint:(g,x,y,size)=>paint(g,s.rank,x,y,size),own:()=>game.own.state}:null);}
 return {screen,result,changed,say,crest,live,get tab(){return tab;}};
};
