'use strict';
// Thy Valley: other players' villages (valley.html). Opening your gates leaves a copy of your village on the game server
// (server/valley-raids.mjs) so that others can raid it while you are away; in return you may raid theirs. Here: the list,
// looking at a village before you go, leading the raid, and being told what happened while you were gone. The fight itself is
// valley-siege.js, the same on both sides; what the server makes of it is what counts.
// createValleyNeighbours(game, {store})
window.createValleyNeighbours=function(game,{store}){
// (on the public site the raid server is reached through the site's own address: netlify.toml; cityApi says there is one)
 const URL_='/api/valley/raids',GATE='breakthyrule-valley-gate',Siege=window.ValleySiege,Raid=window.ValleyRaid,Sim=window.ValleySim,B=game.battle,local=window.showroomDeployment?.mode==='local'||!!window.showroomDeployment?.cityApi,el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;},ui=()=>B.ui;
 let gate=store.get(GATE),last=null,pending=null,war=null;const keep=()=>store.set(GATE,JSON.stringify(gate));
 // gate: {id,secret,name,done,standing,closed}. Shutting the gates keeps it: the server keeps what you earned under it
 const on=()=>!!gate&&!gate.closed;
 const SAY={off:'The game server is not taking raids right now.',slow:'That was a lot of asking. Wait a little and try again.',shield:'They have a shield now.',busy:'Somebody else is there right now.',again:'You were there not long ago.',poor:'They have nothing worth taking.',gone:'That village, or that raid, is no longer there.',village:'The server could not read your village.',who:'The server does not know this village any more.',full:'The server has no room for more villages.',
  locked:'Win a star at the stronghold before it first.',spoils:'Not enough spoils yet.',rank:'That needs a higher rank.',max:'That is already complete.',line:'The War Table has no such thing.',bad:'The server did not accept that.',go:'That raid was never begun.',broken:'The game server had a fault. Try again.'};
 async function ask(op,data={}){let r;try{r=await fetch(URL_,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...(gate?{id:gate.id,secret:gate.secret}:{}),...data}),signal:AbortSignal.timeout(30000)});}catch{throw Error('The game server cannot be reached.');}const a=await r.json().catch(()=>({}));
  // 'who' on an ordinary call may only mean the gates are shut: keep the record and try to reopen it. Only a refused reopening drops it
  if(!a.ok){if(a.why==='who'&&gate){if(op==='open'){gate=null;store.drop(GATE);}else{gate.closed=true;keep();}war?.changed();}const e=Error(SAY[a.why]||'The game server did not answer properly.');e.why=a.why;throw e;}
  if(a.standing)stands(a.standing);return a;}
 // what the server says you are: kept with the gate, put to work at home (the defence levels), and shown
 function stands(s){if(!gate)return;const was=JSON.stringify(gate.standing?.war);gate.standing=s;keep();game.own.setWar(s.war);if(JSON.stringify(s.war)!==was)game.save();war?.changed();}
 const mine=()=>Siege.pack(game.own),ready=()=>!game.own.state.over&&!game.own.state.raid&&game.own.mine().length>=4;
 async function openGates(){if(!ready())throw Error('Not now: your village needs four people and some peace.');const old=gate;let a;
  try{a=await ask('open',{village:mine()});}catch(e){if(!old||e.why!=='who')throw e;a=await ask('open',{village:mine()});}
  gate={id:a.id,secret:a.secret,name:a.name,done:old?.id===a.id?old.done||[]:[]};last=null;stands(a.standing);game.save();}
 async function closeGates(){try{await ask('close');}catch(e){if(e.why==='busy')throw Error('Wait for your raid to be settled.');throw e;}gate.closed=true;last=null;keep();war?.changed();}

 // ---------------------------------------------------------------- while you were gone
 async function sync(quiet=true){if(!local||!on())return null;pending??=(async()=>{const a=await ask('look',ready()?{village:mine()}:{});last=a;gate.name=a.name;keep();war?.changed();const news=a.reports.filter(r=>r.way==='in'&&!r.seen&&!(gate.done||[]).includes(r.id));
    if(news.length&&!game.guest&&ready()){gate.done=[...(gate.done||[]),...news.map(r=>r.id)].slice(-30);keep();for(const r of [...news].reverse())game.own.suffer(r);game.save();ask('seen',{reports:news.map(r=>r.id)}).catch(()=>{});ask('look',{village:mine()}).then(q=>{last=q;war?.changed();}).catch(()=>{});told(news);}
    return a;})().finally(()=>{pending=null;});
  try{return await pending;}catch(e){if(!quiet)throw e;return null;}}
 function told(news){const r=news[0];setTimeout(()=>{if(game.guest||document.body.classList.contains('waiting')||!document.querySelector('#panel').hidden)return setTimeout(()=>told(news),2500);ui().open(b=>{ui().heading(b,'While you were away');b.append(el('p','',`${r.who} sent ${r.size} people over the hill, from the ${r.side}. ${r.lost?'They got what they came for.':'Your people held.'}${news.length>1?` There were ${news.length-1} more raids after that or before.`:''}`));B.facts(b,fit(r));const m=el('div','menu');if(r.tape)m.append(ui().button('Watch it',()=>watch(r),'main'));if(r.back)m.append(ui().button('Strike back +50%',()=>scout({back:r.id}),'strike'));m.append(ui().button('Back to the valley',ui().closePanels));b.append(m);});},1200);}
 const fit=r=>({won:[],dead:[],broke:[],hurt:[],heroes:[],...r});
 async function watch(r){try{const a=await ask('replay',{report:r.id});B.replay(0,{rec:a.recording,sum:fit(a.report),title:r.way==='in'?`${r.who} raids you`:`You raid ${r.who}`,line:r.lost?(r.way==='in'?'They got what they came for':'You got what you came for'):(r.way==='in'?'Your people held':'They held')});}catch(e){war.say(e.message);}}
 async function spend(line){await ask('spend',{line});game.save();}

 // ---------------------------------------------------------------- looking, then going
 const NAMES={lightning:'Lightning',quake:'Earthquake',growth:'Roots',bless:'Bless'},TELL={lightning:'Breaks a wall, scatters whoever stands there',quake:'Brings down walls all round',growth:'Roots hold their people fast for a while',bless:'Heals your people'},ORDERS={stores:'To the stores',walls:'Break the walls',home:'Come home'};
 const GIFTS=Object.keys(NAMES),WHO={taker:['carrier','carriers'],breaker:['hammer','hammers'],slinger:['slinger','slingers'],bomber:['powder carrier','powder carriers']};
 const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`,DRAW={
  taker:svg('<path d="M9 7.500h6M9.500 4l1.500 3.500M14.500 4L13 7.500M9 7.500C6 10 4.500 13.500 5 17c.3 2 2 3 4 3h6c2 0 3.700-1 4-3 .5-3.500-1-7-4-9.500"/>'),
  breaker:svg('<path d="M9 7.500L13.500 3 21 10.500 16.500 15zM12.800 11.200L4 20"/>'),
  slinger:svg('<circle cx="17" cy="7" r="3.500"/><path d="M14 9C10.500 12 6 15 4 20M19 10c-1 5-6.500 9-15 10"/>'),
  bomber:svg('<path d="M7 9.500h10c1.500 3 1.500 7.500 0 10.500H7c-1.500-3-1.500-7.500 0-10.500zM6 13h12M6 17h12M12 9.500C12 6 14 5 16.500 5.500M19 3v2M21 6.500h-2"/>'),
  bomb:svg('<circle cx="10.500" cy="14.500" r="6.500"/><path d="M15 10l2-2c.3-2 1.800-3 3.500-2M19.500 2v1.500M22.500 9H21"/>')};
 const many=(k,n)=>n+' '+WHO[k][n===1?0:1],bring=army=>Raid.TROOPS.map(k=>[k,army.filter(a=>a.kind===k).length]).filter(q=>q[1]).map(([k,n])=>many(k,n)).join(', ');
 const armed=()=>game.own.state.buildings.some(b=>b.kind==='armory'&&b.done);
 let asking=false;
 async function scout(v){if(asking||game.guest)return;asking=true;let plan;try{plan=await ask('begin',v.back?{back:v.back}:{target:v.id});}catch(e){game.sound.play('locked');return war.say(e.why==='again'?(v.rung?'You were there not long ago. Come back in a little while.':'You were there within the last day.'):e.message);}finally{asking=false;}ui().closePanels();
  let side=0,fight=null,left=0,key='',tallyKey='',pulse=0,ended=false,tool='',lastTroop='',spot=null,tally=null,leaving=false,note='',look=Sim.create({saved:Siege.saved(plan.village,Sim,plan.seed)});const H=window.ValleyLand.HEARTH,icon=n=>ui().icon(n),dir=()=>{const a=Siege.ANGLE[Siege.SIDES[side]];return [H.x+Math.sin(a)*40,H.z+Math.cos(a)*40,a];};
  const view=()=>{const [x,z,a]=dir();Object.assign(game.want,{x:x*.35,z:z*.35+4,yaw:a,dist:game.mobile?78:70,lift:.05});};
  const waiting=k=>fight.reserve.filter(a=>a.kind===k).length,nextKind=()=>Raid.TROOPS.find(waiting)||'',redraw=()=>{key='';guest.banner(B.box);};
  // one thing is in the hand at a time: who to send, the bomb, or one of the gifts (which lives in game.input.power)
  const take=id=>{if(game.input.power!=='hand')game.choose('hand');tool=id;if(id&&id!=='bomb')lastTroop=id;redraw();};
  const gift=id=>{if(game.input.power===id){game.choose('hand');tool=lastTroop&&waiting(lastTroop)?lastTroop:nextKind();}else if(game.choose(id))tool='';redraw();};
  const send=(x,z)=>{const r=fight.drop(tool,x,z);if(r.ok){game.view.mark?.(1,r.x,r.z,5,1,'#ffb35a',1.2);if(!waiting(tool))tool=lastTroop=nextKind();}return r.ok;};
  const guest={get sim(){return fight?fight.sim:look;},can:id=>!fight||!Raid.COST[id]?'locked':fight.purse<Raid.COST[id]?'faith':null,cast(id,x,z){const r=fight?fight.cast(id,x,z):{ok:false,why:'locked'};if(r.ok&&id!=='bomb'&&fight.purse<Raid.COST[id])game.choose('hand');key='';return r;},
   tap(x,z){if(!fight||fight.result||ended||game.input.power!=='hand'||!tool)return false;
    if(tool==='bomb'){if(guest.cast('bomb',x,z).ok)tool=lastTroop&&waiting(lastTroop)?lastTroop:nextKind();}else{spot=[x,z];send(x,z);}redraw();return true;},
   tick(dt){if(fight){left=Math.min(.6,left+dt);while(left>=Siege.STEP&&!fight.result){fight.step();left-=Siege.STEP;}if(fight.result&&!ended){ended=true;finish();}}else{left+=dt;while(left>.1){look.battle(.1);left-=.1;}look.events.length=0;if((pulse-=dt)<0){pulse=1.3;const [x,z]=dir();game.view.mark(1,x,z,9,1.3,'#ffb35a',1.2);}}},
   banner(b){const btn=ui().button;
    if(!fight){const k=['scout',side,note,leaving].join();if(k===key)return;key=k;b.hidden=false;b.className='scout';b.replaceChildren();const t=el('div');
     t.append(el('b','',`${plan.name}, day ${plan.village.day}`),el('span','',`${plan.army.length} of yours are ready: ${plan.army.slice(0,3).map(a=>a.name).join(', ')}${plan.army.length>3?' and others':''}`),el('span','bring',`You bring ${bring(plan.army)}.`));if(!armed())t.append(el('span','hint','An armory at home adds fighters and powder.'));
     const turn=el('div','turn'),go=d=>()=>{side=(side+d+8)%8;pulse=0;view();redraw();},l=btn('',go(1)),r=btn('',go(-1));l.innerHTML=icon('back');r.innerHTML=icon('back');r.classList.add('flip');l.setAttribute('aria-label','The next side');r.setAttribute('aria-label','The side before');turn.append(l,el('span','','From the '+Siege.SIDES[side]),r);const g=btn(leaving?'Setting out…':'Go',go_,'main');g.disabled=leaving;b.append(t,turn,g,btn('Leave',()=>{stop();ui().open(B.list);}));
     // looking costs nothing; against another player, going is the point of no return
     if(note)b.append(el('p','hint',note));if(!v.rung&&!v.grown)b.append(el('p','hint warn','Once you go, leaving counts as a loss.'));return;}
    if(ended){if(key==='over')return;key='over';b.replaceChildren();const t=el('div');t.append(el('b','','It is over'),el('span','','The server is going over it…'));b.append(t);return;}
    const q=fight.sim.state.raid;if(!q)return;const going=q.phase==='going',count=going?[]:Raid.TROOPS.map(waiting),left_=count.reduce((a,c)=>a+c,0),power=game.input.power;if(tool&&tool!=='bomb'&&(going||!waiting(tool)))tool=going?'':nextKind();
    // the controls are rebuilt only when they change, so that a finger is never on a button that has just been replaced
    const k=[count,q.purse,q.order,power,tool,going,!!q.raiders.length].join();
    if(k!==key){key=k;tallyKey='';b.hidden=false;b.className='siege';b.replaceChildren();tally=el('div','tally');b.append(tally);
     if(left_&&(!q.raiders.length||!tool&&power==='hand'))b.append(el('p','hint',!q.raiders.length&&tool&&tool!=='bomb'?'Tap the ground to send them in from that side.':'Pick who to send.'));else if(tool==='bomb')b.append(el('p','hint','Tap where the bomb should land.'));
     const row=el('div','troops');for(const [i,kind] of Raid.TROOPS.entries()){if(!count[i])continue;const c=el('button','troop'+(tool===kind?' on':''));c.type='button';c.dataset.kind=kind;c.innerHTML=DRAW[kind]+`<small>${count[i]}</small>`;c.title=WHO[kind][1];c.setAttribute('aria-label',`Send ${many(kind,count[i])}`);c.setAttribute('aria-pressed',tool===kind);c.onclick=()=>take(kind);row.append(c);}
     if(tool&&tool!=='bomb'){const all=btn('Send all',()=>{const [x,z]=spot||dir(),kind=tool;while(tool===kind&&waiting(kind)&&send(x,z));redraw();},'small all');all.setAttribute('aria-label',`Send all ${WHO[tool][1]}`);row.append(all);}
     if(q.kit.bomb){const cost=Raid.COST.bomb,c=el('button','troop bomb'+(tool==='bomb'?' on':'')+(q.purse<cost?' poor':''));c.type='button';c.dataset.kind='bomb';c.innerHTML=DRAW.bomb+`<small>${cost}</small>`;c.title='Throw a bomb';c.disabled=q.purse<cost;c.setAttribute('aria-label',`Bomb, ${cost} faith`);c.setAttribute('aria-pressed',tool==='bomb');c.onclick=()=>take(tool==='bomb'?(lastTroop&&waiting(lastTroop)?lastTroop:nextKind()):'bomb');row.append(c);}
     if(row.childElementCount)b.append(row);
     const p=el('div','gifts');p.append(el('b','purse',q.purse+' faith'));for(const id of GIFTS){const c=el('button','gift'+(power===id?' on':'')+(q.purse<Raid.COST[id]?' poor':''));c.type='button';c.innerHTML=icon(id)+`<small>${Raid.COST[id]}</small>`;c.style.setProperty('--c',game.fx.COLOUR[id]);c.title=TELL[id];c.setAttribute('aria-label',`${NAMES[id]}, ${Raid.COST[id]} faith. ${TELL[id]}`);c.setAttribute('aria-pressed',power===id);c.onclick=()=>gift(id);p.append(c);}
     const o=el('div','orders');for(const id in ORDERS){const c=btn(ORDERS[id],()=>{if(fight.sim.state.raid?.order!==id)fight.order(id);redraw();},'small'+(q.order===id?' on':''));c.setAttribute('aria-pressed',q.order===id);o.append(c);}b.append(p,o);}
    // the count of who is up, what is in hand and how much has fallen, worked out as the raid itself works them out
    const up=q.raiders.filter(r=>!r.gone&&!r.down).length,n=q.taken.food+q.taken.wood+q.taken.stone,ruin=q.stood?Math.round(Math.min(1,q.razed/q.stood)*100):0,got=(ruin>=40?1:0)+(ruin>=75?1:0)+(n>=q.cap*.6?1:0),soon=left_&&q.t>Raid.LIMIT-70?Math.max(0,Math.ceil(Raid.LIMIT-40-q.t)):0,tk=[up,left_,n,ruin,got,going,soon].join();
    if(tk===tallyKey)return;tallyKey=tk;const mark=el('span','stars');mark.setAttribute('role','img');mark.setAttribute('aria-label',`${got} of 3 stars`);mark.title='A star for 40% ruin, one for 75%, one for most of the loot';for(let i=0;i<3;i++)mark.append(el('i',i<got?'got':'',i<got?'★':'☆'));
    tally.replaceChildren(el('b','',going?`Coming home: ${up} still up`:left_?`${up} up, ${left_} waiting${soon?` (${soon} s)`:''}`:`${up} of ${q.size} still up`),mark,el('span','',`Loot ${n} of ${q.cap} · Ruin ${ruin}%`));}};
  // the server throws the dice only now: nothing about the fight is known while you are still looking
  async function go_(){if(leaving||fight)return;leaving=true;note='';redraw();let a;try{a=await ask('go',{raid:plan.raid});}catch(e){leaving=false;if(game.guest!==guest)return;game.sound.play('locked');
    // gone or used up: back to the War screen with the reason. Anything passing: stay, say it, and Go can be pressed again
    if(['gone','again','locked','who'].includes(e.why)){stop();ui().open(B.list);war.say(e.why==='gone'?'You looked for too long. Look again.':e.why==='again'?'That one is used up for now.':e.message);}else{note=e.message;redraw();}return;}
   if(game.guest!==guest)return;plan={...plan,seed:a.seed};begin_();}
  function begin_(){fight=Siege.create({...plan,side:Siege.SIDES[side]},Sim);look=null;left=0;key='';tool=lastTroop=nextKind();game.visit(guest);const [x,z]=dir();Object.assign(game.want,{x:x*.2,z:z*.2+6,dist:game.mobile?74:58});redraw();}
  function stop(){B.box.hidden=true;game.leave();}
  async function finish(){game.input.power='hand';tool='';key='';const log=fight.log;let a;try{a=await ask('end',{raid:plan.raid,side:Siege.SIDES[side],log});}catch(e){setTimeout(()=>{stop();ui().toast(e.message+' This raid does not count.','cold');},900);return;}
   setTimeout(()=>{stop();game.own.plunder(a.sum,plan.army.map(q=>q.name));game.save();sync();ui().open(b=>war.result(b,a,{watch:()=>watch({id:a.report,way:'out',who:a.sum.who,lost:a.sum.lost})}));},700);}
  // closing the page in the middle of a raid sends what was done so far: a real result is better than an abandoned one
  const left_behind=()=>{if(!fight||ended||!gate)return;ended=true;try{fetch(URL_,{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'end',id:gate.id,secret:gate.secret,raid:plan.raid,side:Siege.SIDES[side],log:fight.log})}).catch(()=>{});}catch{}};
  addEventListener('pagehide',left_behind,{once:true});
  game.visit(guest);view();api.going={guest,go:go_,get fight(){return fight;},get tool(){return tool;},plan,turn(n){side=n;view();}};}

 war=window.createValleyRenownUi(game,{local,ask,sync,scout,watch,spend,openGates,closeGates,on,armed,rec:()=>gate,last:()=>last,home:box=>B.home(box)});B.war=war.screen;
 let wait=0;setInterval(()=>{if(!document.hidden&&!game.guest&&!document.body.classList.contains('waiting')&&(wait+=10)>=(last?120:10)){wait=0;sync();}},10000);
 if(gate?.standing)war.changed();
 const api={sync,ask,scout,war,get gate(){return on()?gate:null;},get kept(){return gate;},going:null};return api;
};
