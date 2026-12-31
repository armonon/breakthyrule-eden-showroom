'use strict';
// Watching the One World (one-world.html): asks the game server what has changed (server/one-world.mjs), keeps the squares
// of land near the camera, moves the camera, and says in words what is going on. Everybody sees the same world at the same
// moment, and nobody can touch it. one-world-view.js draws it.
//   Left alone, the camera goes from one building site to the next by itself. A finger takes over; "Follow" gives it back.
//   "From the first fire" runs the history of everything that still stands, from the first night to now.
(function(){
 const T=window.THREE,$=s=>document.querySelector(s),{clamp,mix}=window.OneWorldShape,DAY=144,YEAR=8640,query=new URLSearchParams(location.search);
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;},n0=n=>Math.round(n).toLocaleString('en'),plural=(n,w,ws)=>`${n0(n)} ${n===1?w:ws||w+'s'}`;
 const store={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
 const me=(()=>{let id;try{id=sessionStorage.getItem('one-world-me');if(!id){id=Math.random().toString(36).slice(2,14);sessionStorage.setItem('one-world-me',id);}}catch{id=Math.random().toString(36).slice(2,14);}return id;})();
 const mobile=matchMedia('(pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<560,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const veil=$('#veil'),fail=t=>{veil.dataset.state='failed';$('#veil-note').textContent=t;};

 // ------------------------------------------------------------------ the server
 // A browser may be refused the game host itself (its owner's private network): then it is asked through this site.
 let base=window.showroomDeployment?.cityApi||'',sure=!base,now=null,offset=0,story=null,since=0;const known=new Map(),have=new Map();
 async function ask(what,ms=12000){const go=()=>fetch(`${base}/api/one-world/${what}`,{signal:AbortSignal.timeout?.(ms)}).then(r=>{if(!r.ok||!/json/.test(r.headers.get('content-type')||''))throw Error('the world did not answer ('+r.status+')');return r.json();});
  try{const j=await go();sure=true;return j;}catch(e){if(sure)throw e;base='';sure=true;return go();}}
 async function poll(){const t=Date.now(),j=await ask(`now?since=${since}&me=${me}`);const off=j.at-(t+Date.now())/2;offset=now?mix(offset,off,.25):off;
  if(now&&j.beat<now.beat-30){location.reload();return;}for(const [k,v,n] of j.regions)known.set(k,{v,n});since=j.beat;now=j;view?.fires(j.cities.map(c=>[c[2],c[3],c[5],c[11]?1:0]));ui();return j;}
 const beatNow=()=>now?Math.min(now.beat+1.6,(Date.now()+offset-now.began)/now.ms):0;
 let fails=0;function loop(){setTimeout(async()=>{if(!document.hidden)try{await poll();fails=0;$('#lost').hidden=true;}catch{if(++fails>2)$('#lost').hidden=false;}loop();},fails?Math.min(30000,4000*fails):8000);}
 async function history(){try{story=await ask('story');if(view?.arts(story.arts))for(const k of have.keys())have.set(k,-1);}catch{}return story;}

 // the buildings somebody there read out of old books: their parts, and the words of the page (one-world-pages.json)
 const pagesOf=()=>fetch('/one-world-pages.json').then(r=>r.ok?r.json():[]).catch(()=>[]);
 let view=null,renderer,scene,camera,film,pace;const cam={x:0,z:0,y:0,dist:120,yaw:.6,pitch:.62},want={...cam};
 const reach=()=>clamp(cam.dist*1.7+150,260,mobile?900:2100);
 let loading=0;const retry=new Map();
 function squares(){if(!now||!view)return;const R=reach(),list=[];for(const [k,q] of known){const [a,b]=k.split(',').map(Number),d=Math.hypot(a*128+64-cam.x,b*128+64-cam.z);if(d<R+90){if(have.get(k)!==q.v&&(retry.get(k)||0)<Date.now())list.push([d,k,q.v]);}else if(d>R*1.4+300&&have.has(k)){view.drop(k);have.delete(k);}}
  list.sort((a,b)=>a[0]-b[0]);for(const [,k,v] of list){if(loading>=(mobile?4:8))break;loading++;retry.set(k,Date.now()+6000);ask(`region?k=${k}&v=${v}`).then(j=>{have.set(k,v);view.region(j);retry.delete(k);}).catch(()=>{}).finally(()=>{loading--;});}
  return list.length;}

 // ------------------------------------------------------------------ the hand on the camera
 const canvas=$('#world'),touches=new Map();let gesture=null,auto=true,idle=0,moved=0,replay=null;
 const mine=()=>{if(auto){auto=false;ui();}idle=0;if(replay&&!replay.held)replay.free=true;};
 function slide(dx,dy){const k=want.dist/innerHeight*1.15,c=Math.cos(want.yaw),s=Math.sin(want.yaw);want.x-=(dx*c+dy*s)*k;want.z-=(-dx*s+dy*c)*k;}
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY,turn:e.button===2||e.shiftKey});moved=touches.size>1?99:0;gesture=null;});
 canvas.addEventListener('pointermove',e=>{const p=touches.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(touches.size===1){moved+=Math.hypot(dx,dy);if(moved>5){mine();if(p.turn){want.yaw-=dx*.006;want.pitch=clamp(want.pitch+dy*.005,.12,1.45);}else slide(dx,dy);}p.x=e.clientX;p.y=e.clientY;return;}
  p.x=e.clientX;p.y=e.clientY;const [a,b]=[...touches.values()],g={x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y),a:Math.atan2(b.y-a.y,b.x-a.x)};if(gesture){mine();want.dist=clamp(want.dist*gesture.d/Math.max(20,g.d),14,5200);let t=g.a-gesture.a;t=Math.atan2(Math.sin(t),Math.cos(t));want.yaw+=t;want.pitch=clamp(want.pitch+(g.y-gesture.y)*.0045,.12,1.45);slide(g.x-gesture.x,0);}gesture=g;});
 const lift=e=>{const was=touches.size;touches.delete(e.pointerId);gesture=null;if(was===1&&moved<=5&&e.type==='pointerup')tap(e.clientX,e.clientY);};canvas.addEventListener('pointerup',lift);canvas.addEventListener('pointercancel',lift);canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('wheel',e=>{e.preventDefault();mine();want.dist=clamp(want.dist*Math.exp(clamp(e.deltaY,-120,120)*.0016),14,5200);},{passive:false});
 const keys=new Set();addEventListener('keydown',e=>{if(/^(INPUT|TEXTAREA)$/.test(e.target.tagName))return;if(e.key==='Escape'){shut();return;}keys.add(e.key.toLowerCase());});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());
 function keyed(dt){let x=0,y=0;const k=(...a)=>a.some(q=>keys.has(q));if(k('arrowleft','a'))x=1;if(k('arrowright','d'))x=-1;if(k('arrowup','w'))y=1;if(k('arrowdown','s'))y=-1;if(x||y){mine();slide(x*dt*650,y*dt*650);}if(k('q'))mine(),want.yaw+=dt*1.2;if(k('e'))mine(),want.yaw-=dt*1.2;if(k('+','='))mine(),want.dist=clamp(want.dist*(1-dt),14,5200);if(k('-'))mine(),want.dist=clamp(want.dist*(1+dt),14,5200);}
 function fly(x,z,dist,o={}){Object.assign(want,{x,z,dist},o);if(Math.hypot(x-cam.x,z-cam.z)>Math.max(1200,cam.dist*6)){cam.x=x+(cam.x-x)*.02;cam.z=z+(cam.z-z)*.02;}}
 const ray=new T.Raycaster(),P2=new T.Vector2(),V=new T.Vector3();
 function tap(px,py){if(!view)return;P2.set(px/innerWidth*2-1,1-py/innerHeight*2);ray.setFromCamera(P2,camera);const h=view.pick(ray.ray);if(h?.b){mine();building(h.b);}else shut();}

 // ------------------------------------------------------------------ going from place to place by itself
 let stop=null,stopFor=0;const seen=[];
 function tour(dt){if(!auto||!now||replay)return;stopFor-=dt;if(!calm)want.yaw+=dt*.028;
  if(stop?.id&&stopFor>5&&!now.making.some(m=>m[0]===stop.id))stopFor=5;if(stopFor>0)return;
  const act=now.making.filter(m=>!seen.includes(m[0])),wide=Math.random()<.27,big=act.find(m=>m[7]);
  if(!wide&&act.length||big){const m=big||act.sort((a,b)=>Math.hypot(a[1]-cam.x,a[2]-cam.z)-Math.hypot(b[1]-cam.x,b[2]-cam.z)+(Math.random()-.5)*300)[0];seen.push(m[0]);if(seen.length>9)seen.shift();stop={id:m[0]};stopFor=m[7]?40:26;fly(m[1],m[2],m[7]?95:mix(38,62,Math.random()),{pitch:mix(.34,.6,Math.random())});}
  else{const live=now.cities.filter(c=>!c[11]&&c[4]>5),c=live[Math.floor(Math.pow(Math.random(),1.7)*live.length)]||now.cities[0];seen.shift();stop={city:c[0]};stopFor=24;fly(c[2],c[3],clamp(60+Math.sqrt(c[4])*5.5,80,620),{pitch:mix(.42,.72,Math.random())});}
  aimed=0;ui();}
 // once the houses there have come, turn to where they do not stand in the way
 let aimed=1;function aim(){if(aimed||!auto||replay||stopFor>30||!view)return;if(Math.hypot(cam.x-want.x,cam.z-want.z)>want.dist*.6)return;aimed=1;let best=1e9,b=null;for(let p=0;p<4;p++)for(let k=0;k<10;k++){const yaw=want.yaw+k*.628,pitch=clamp(want.pitch+p*.2,.3,1.15),n=view.hidden(want.x,want.z,want.dist,yaw,pitch)+p*1.1+Math.min(k,10-k)*.12;if(n<best){best=n;b=[yaw,pitch];}}if(b){const t=Math.atan2(Math.sin(b[0]-want.yaw),Math.cos(b[0]-want.yaw));want.yaw+=t;want.pitch=b[1];}}

 // ------------------------------------------------------------------ in words
 const NAMES={home:'house',field:'field',workshop:'workshop',hall:'hall',granary:'granary',shrine:'shrine',market:'market',inn:'inn',school:'school',garden:'garden',tower:'watchtower',bath:'bath house',library:'library',theatre:'theatre',hospital:'hospital',observatory:'observatory',factory:'works',station:'station',office:'counting house',work:'landmark'};
 const a_=w=>(/^[aeiou]/.test(w)?'an ':'a ')+w,city=id=>now?.cities.find(c=>c[0]===id),when=t=>{const y=Math.floor(t/YEAR)+1,q=Math.floor(t%YEAR/2160);return `${['spring','summer','autumn','winter'][q]} of year ${n0(y)}`;};
 const real=beats=>{const m=beats*10/60;return m<1.5?'a minute':m<90?`${Math.round(m)} minutes`:m<2880?`${Math.round(m/60)} hours`:`${Math.round(m/1440)} days`;};
 const set=(q,t)=>{const e=$(q);if(e.textContent!==t)e.textContent=t;};
 function ui(){if(!now)return;const c=now.cities.filter(q=>!q[11]);set('#year',`Year ${n0(now.year)}`);set('#season',when(now.beat).split(' ')[0]);set('#count',`${plural(now.people,'person','people')} · ${plural(c.length,'town')}`);set('#standing',` · ${plural(now.standing,'building')}`);set('#eyes',now.watching>1?`${n0(now.watching)} watching`:'live');
  $('#follow').setAttribute('aria-pressed',auto&&!replay);document.body.classList.toggle('auto',auto);
  const big=now.news.filter(e=>e.kind!=='copy').slice(-1)[0];if(big&&big.k!==ui.k){ui.k=big.k;const t=$('#ticker');t.textContent='';const b=el('button','news',big.text);b.type='button';b.onclick=()=>{mine();fly(big.x,big.z,big.big>1?170:90);};t.append(b);}
  if(!card.hidden&&card.show)card.show();}
 function caption(b){let t='';if(replay)t='';else if(auto&&stop?.id){const m=now.making.find(q=>q[0]===stop.id);if(m){const k=clamp((b-m[5])/(m[6]-m[5]));t=m[7]?`${m[7]} is going up in ${city(m[4])?.[1]} · ${Math.round(k*100)}%`:`${m[8]||'Somebody'} is building ${a_(NAMES[m[3]]||m[3])} in ${city(m[4])?.[1]} · ${Math.round(k*100)}%`;}else t='Finished.';}
  else if(auto&&stop?.city){const c=city(stop.city);if(c)t=`${c[1]} · ${plural(c[4],'person','people')}`;}set('#caption',t);}
 const card=$('#card');function shut(){card.hidden=true;card.show=null;document.body.classList.remove('open');$('#panel').hidden=true;}
 function open(show){$('#panel').hidden=true;card.show=show;card.hidden=false;document.body.classList.add('open');show();}
 const line=(k,v)=>{const d=el('div','row');d.append(el('span','',k),el('b','',v));return d;};
 function building(b0){open(()=>{const b=view.byId.get(b0.i)||b0,box=$('#card-body');box.textContent='';const c=city(b.c),beat=beatNow(),k=clamp((beat-b.b)/Math.max(1,b.e-b.b)),d=b.des,G=window.OneWorldShape;
   box.append(el('h2','',b.work?b.work.n:b.page?.name?b.page.name:`${(NAMES[b.u]||b.u).replace(/^./,q=>q.toUpperCase())}${b.f>3?`, ${b.f} floors`:''}`));
   const pg=b.page;if(pg?.quote){// what somebody read, in the page's own words
    box.append(el('p','lead',`${pg.what.replace(/^./,q=>q.toUpperCase())}.`),el('blockquote','',`“${pg.quote}”`),el('p','small',`${pg.by}. ${pg.title}, page ${pg.page}. ${pg.where}.`));
    if(b.work)box.append(el('p','',`${b.work.by?`${b.work.by} read it`:'Somebody read it'}, and the town built it. A small AI on our own computer drew it from the page. What the page leaves out is its guess.`));else box.append(el('p','',`Copied from the one ${d?.by||'somebody'} read about.`));
    box.append(line('Size',`${n0(pg.w/.3048)} by ${n0(pg.d/.3048)} feet, ${n0(pg.h/.3048)} high`));}
   else if(b.work){const w=b.work;box.append(el('p','lead',`${w.what.replace(/[.]$/,'').replace(/^./,q=>q.toUpperCase())}.`));if(w.by)box.append(el('p','',`${w.by} imagined it ${/^(because|so |for |to |in )/i.test(w.why)?w.why.replace(/^./,q=>q.toLowerCase()):'because '+w.why}`.replace(/\.?$/,'.')));if(w.mind)box.append(el('p','small','The design was dreamed up by a small AI on our own computer, from what this person wanted.'));}
   else if(d){box.append(el('p','lead',`A ${G.PLANS[d.plan]} in ${G.MATS[d.mat]}${d.gen>2?`, ${d.gen} steps on from the first of its line`:''}.`));if(d.pr&&view.pageBook.get(d.pr))box.append(el('p','',`Its line began with a page: ${view.pageBook.get(d.pr).name.replace(/^The /,'the ').replace(/^./,q=>q.toLowerCase())}, in ${view.pageBook.get(d.pr).title}.`));if(d.by)box.append(el('p','',`The design is ${d.by}’s${d.o&&city(d.o)&&d.o!==b.c?`, from ${city(d.o)[1]}`:''}. ${d.t?`First built in the ${when(d.t)}.`:''}`));}
   if(b.st)box.append(el('p','warn',b.st===2?'It burned. It will be cleared and built on again.':'It stands empty. Grass is taking it.'));
   if(k<1){const bar=el('div','bar'),i=el('i');i.style.width=k*100+'%';bar.append(i);box.append(bar,el('p','small',`Being built${b.p||b.by?` by ${b.by}`:''}. Done in about ${real(b.e-beat)}.`));}
   else box.append(line('Built',when(b.b)),...(b.by&&!b.work?[line('By',b.by)]:[]));
   if(b.old)box.append(line('At first',`${plural(b.old[0][1],'floor')}, from the ${when(b.old[0][2])}`));if(c){const r=line('Town',c[1]);r.classList.add('go');r.onclick=()=>town(c[0]);box.append(r);}});}
 const PLAN={grid:'straight streets that cross',ring:'rings round the first fire',wander:'streets that wander',land:'streets that follow the ground'};
 function town(id,go=true){const c=city(id);if(!c)return;if(go){mine();fly(c[2],c[3],clamp(70+Math.sqrt(c[4])*5.5,90,700),{pitch:.62});}
  open(()=>{const c=city(id),box=$('#card-body');box.textContent='';box.append(el('h2','',c[1]),el('p','lead',c[11]?`Abandoned in the ${when(c[11])}.`:`${plural(c[4],'person','people')}. ${c[8]>.45?'Good years.':c[8]<-.45?'Hard years.':'Ordinary years.'}`),line('First fire',when(c[5])));if(c[10]&&city(c[10])){const r=line('Its people came from',city(c[10])[1]);r.classList.add('go');r.onclick=()=>town(c[10]);box.append(r);}if(c[6])box.append(line('Led by',c[6]));box.append(line('It builds',PLAN[c[7]]||c[7]));if(c[9])box.append(line('Landmarks',n0(c[9])));
   const folk=(story?.people||[]).filter(p=>p.c===id).sort((a,b)=>b.made-a.made).slice(0,6);if(folk.length){box.append(el('h3','','Known by name'));for(const p of folk)box.append(el('p','person',`${p.n}, ${p.age}, ${p.job}. ${p.likes.replace(/^./,q=>q.toUpperCase())}${p.made>1?`; ${p.made} ideas`:''}${p.kin?`. Child of ${p.kin}`:''}.`));}});if(!story)history().then(()=>card.show?.());}

 // the panel: towns, history, landmarks, discoveries
 let tab='towns';const panel=$('#panel'),list=$('#panel-list');
 function sheet(which=tab){tab=which;card.hidden=true;card.show=null;panel.hidden=false;document.body.classList.add('open');for(const b of document.querySelectorAll('#tabs button'))b.setAttribute('aria-selected',b.dataset.tab===tab);list.textContent='';list.scrollTop=0;
  const item=(title,sub,go)=>{const b=el(go?'button':'div','item');if(go){b.type='button';b.onclick=()=>{shut();mine();go();};}b.append(el('b','',title),el('span','',sub));list.append(b);};
  if(tab==='towns'){for(const c of now.cities.slice().sort((a,b)=>!!a[11]-!!b[11]||b[4]-a[4]))item(c[1],c[11]?`abandoned in the ${when(c[11])}`:`${plural(c[4],'person','people')} · since the ${when(c[5])}`,()=>town(c[0]));return;}
  const fill=()=>{if(!story){item('…','Asking.');return;}list.textContent='';
   if(tab==='story')for(const e of story.story.slice().reverse().slice(0,400))item(e.text,when(e.t),()=>fly(e.x,e.z,e.big>1?170:100));
   if(tab==='works'){const own=story.works.filter(w=>!w.pg);if(!own.length)item('None yet','Somebody will want to build something nobody has seen.');for(const w of own.reverse())item(w.n,`${w.what.replace(/[.]$/,'')} · ${city(w.c)?.[1]||''} · ${when(w.t)}`,w.x!=null?()=>{fly(w.x,w.z,Math.max(50,w.h*3),{pitch:.36});}:null);}
   if(tab==='pages'){const read=story.works.filter(w=>w.pg).reverse();if(!read.length)item('None yet','Somebody will open a book.');for(const w of read){const p=view.pageBook.get(w.pg);item(w.n,`${w.by?w.by+' read ':''}page ${p?.page||''} of ${p?.title||'an old book'} · ${city(w.c)?.[1]||''} · ${when(w.t)}`,w.x!=null?()=>{fly(w.x,w.z,Math.max(40,Math.max(p?.w||0,p?.d||0,w.h)*2.4),{pitch:.42});}:null);}}
   if(tab==='arts'){if(!story.arts.length)item('None yet','They have fire, and each other.');for(const a of story.arts.slice().reverse())item(a.n,`${a.does} · ${a.by?a.by+', ':''}${city(a.c)?.[1]||''} · ${when(a.t)}`);}};
  fill();history().then(()=>{if(!panel.hidden)fill();});}
 document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>sheet(b.dataset.tab));
 $('#open-list').onclick=()=>panel.hidden?sheet():shut();$('#panel-x').onclick=$('#card-x').onclick=shut;
 $('#follow').onclick=()=>{endReplay();auto=!auto;stopFor=0;stop=null;if(auto)shut();ui();};
 $('#share')?.addEventListener('click',async()=>{const url=location.origin+'/one-world.html';try{if(navigator.share)await navigator.share({title:'The One World',text:`Year ${now.year}. ${plural(now.people,'person','people')}. Come and look.`,url});else{await navigator.clipboard.writeText(url);set('#caption','Link copied.');}}catch{}});

 // ------------------------------------------------------------------ from the first fire to now
 const slider=$('#when');
 function startReplay(){if(!now)return;shut();auto=false;const main=now.cities[0],live=now.cities.filter(c=>c[0]===main[0]||Math.hypot(c[2]-cam.x,c[3]-cam.z)<want.dist),c=live.sort((a,b)=>Math.hypot(a[2]-cam.x,a[3]-cam.z)-Math.hypot(b[2]-cam.x,b[3]-cam.z))[0]||main;const from=c[5];
  replay={t:0,from,long:42,c,held:false,free:false,at:from,size:clamp(70+Math.sqrt(c[4])*5.5,90,640)};$('#replay').hidden=false;document.body.classList.add('replaying');fly(c[2],c[3],60,{pitch:.62});ui();}
 function endReplay(){if(!replay)return;replay=null;$('#replay').hidden=true;document.body.classList.remove('replaying');ui();}
 function running(dt){const r=replay,end=beatNow();if(!r.held){r.t+=dt;r.at=r.from+(end-r.from)*clamp(r.t/r.long)**1.25;slider.value=Math.round((r.at-r.from)/(end-r.from)*1000);}else r.at=r.from+(end-r.from)*slider.value/1000;
  if(!r.free&&!r.held){want.dist=mix(60,r.size,clamp(r.t/r.long)**.8);want.yaw+=dt*.05;}let n=0;for(const b of view.byId.values())if(b.b<=r.at&&b.c===r.c[0])n++;set('#when-is',`${r.c[1]}, ${when(r.at)} · ${plural(n,'building')} standing`);if(r.t>r.long+5&&!r.held){endReplay();auto=true;stopFor=6;}return r.at;}
 slider.addEventListener('input',()=>{if(replay)replay.held=true;});slider.addEventListener('change',()=>{if(replay&&+slider.value>=1000)endReplay();});$('#from-start').onclick=()=>replay?endReplay():startReplay();$('#replay-x').onclick=()=>endReplay();

 // ------------------------------------------------------------------ names over the towns
 const marks=$('#marks'),tags=new Map();
 function names(){const w=innerWidth,h=innerHeight,done=new Set(),put=[];if(now&&!replay&&cam.dist>95){for(const c of now.cities.slice().sort((a,b)=>b[4]-a[4])){if(c[11])continue;const g=view.ground(c[2],c[3]);V.set(c[2],Math.max(0,g)+16+Math.sqrt(c[4])*.5,c[3]);const d=V.distanceTo(camera.position);V.project(camera);if(V.z>1||Math.abs(V.x)>1.05||Math.abs(V.y)>1.05||d>7000)continue;const x=(V.x+1)/2*w,y=(1-V.y)/2*h;if(y<112||y>h-150)continue;if(put.some(p=>Math.abs(p[0]-x)<92&&Math.abs(p[1]-y)<34))continue;put.push([x,y]);if(put.length>(mobile?9:22))break;done.add(c[0]);let t=tags.get(c[0]);if(!t){t=el('button','tag');t.type='button';t.append(el('b'),el('span'));t.onclick=()=>town(c[0]);marks.append(t);tags.set(c[0],t);}const pop=n0(c[4]);if(t.firstChild.textContent!==c[1])t.firstChild.textContent=c[1];if(t.lastChild.textContent!==pop)t.lastChild.textContent=pop;t.style.transform=`translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;}}
  for(const [k,t] of tags)if(!done.has(k)){t.remove();tags.delete(k);}}

 // ------------------------------------------------------------------ the loop
 let ratio=1,maxRatio=1,sized='';// (setPixelRatio makes the canvas anew by itself: setting the same size again would do it twice)
 function resize(){const w=innerWidth,h=innerHeight;if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);if(sized!==w+'x'+h){sized=w+'x'+h;renderer.setSize(w,h,false);}camera.aspect=w/h;camera.fov=w<h?54:40;camera.updateProjectionMatrix();}
 let lift0=0,last=performance.now(),t=0,sq=0,first=false;const frames=[],focus=new T.Vector3();
 function frame(stamp){requestAnimationFrame(frame);const raw=Math.min(250,stamp-last);last=stamp;if(document.hidden)return;const dt=Math.min(.066,raw/1000),began=performance.now();t+=dt;
  keyed(dt);idle+=dt;if(!auto&&!replay&&idle>150&&card.hidden&&panel.hidden){auto=true;stopFor=0;ui();}tour(dt);
  let beat=beatNow();if(replay)beat=running(dt);
  const k=1-Math.exp(-dt*(auto||replay?1.15:9));for(const q of ['x','z','yaw','pitch'])cam[q]+=(want[q]-cam[q])*k;cam.dist*=Math.pow(want.dist/cam.dist,k);const g=Math.max(0,view.ground(cam.x,cam.z));cam.y+=(g-cam.y)*Math.min(1,dt*4);
  focus.set(cam.x,cam.y+Math.min(6,cam.dist*.05),cam.z);const c=Math.cos(cam.pitch),px=cam.x+Math.sin(cam.yaw)*c*cam.dist,pz=cam.z+Math.cos(cam.yaw)*c*cam.dist;const roof=view.topAt(px,pz,5)+4;lift0+=(Math.max(0,roof-focus.y-Math.sin(cam.pitch)*cam.dist)-lift0)*Math.min(1,dt*(3+(auto?0:3)));camera.position.set(px,Math.max(focus.y+Math.sin(cam.pitch)*cam.dist+lift0,Math.max(0,view.ground(px,pz))+3),pz);camera.lookAt(focus);const near=clamp(cam.dist*.03,.4,60);if(Math.abs(camera.near-near)>near*.05){camera.near=near;camera.far=near*400+7000;camera.updateProjectionMatrix();}camera.updateMatrixWorld();
  if((sq-=dt)<0){sq=.35;squares();aim();}
  view.frame({camera,target:focus,dist:cam.dist,beat,live:!replay,dt,making:now.making});
  if(film){film.set({focus:Math.max(6,camera.position.distanceTo(focus)),glow:.42+view.light.night*.4,dof:cam.dist<160?.6:0});film.render(scene,camera);}else renderer.render(scene,camera);
  names();caption(beat);frames.push([raw,performance.now()-began]);if(frames.length>600)frames.shift();if(pace&&first&&t>5)pace.frame(stamp);
  if(!first&&t>.6&&view.stats().waiting<4&&(have.size>=Math.min(6,[...known].length)||t>9)){first=true;veil.dataset.state='ready';setTimeout(()=>{veil.hidden=true;},900);document.body.classList.remove('waiting');}}

 async function start(){
  for(let k=0;;k++){try{await poll();break;}catch(e){if(k>=5){fail('The world is out of reach just now. It goes on without us: try again in a few minutes.');return;}$('#veil-note').textContent=k?'The world is waking up…':'Looking for the world…';await new Promise(r=>setTimeout(r,1500+k*1500));}}
  try{renderer=new T.WebGLRenderer({canvas,antialias:!window.createBtrFilm,powerPreference:'high-performance'});}catch{fail('This world needs WebGL 2, which this browser does not offer.');return;}
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;scene=new T.Scene();camera=new T.PerspectiveCamera(40,1,.5,9000);maxRatio=Math.min(devicePixelRatio||1,mobile?1.5:1.6);ratio=query.has('ratio')?+query.get('ratio'):maxRatio;
  film=query.get('film')==='0'?null:window.createBtrFilm?.(T,renderer,{mobile});film?.set({aoRadius:2.2,aoStrength:1.5});view=window.createOneWorldView(T,{renderer,scene,seed:now.seed,mobile,skins:window.createOneWorldSkins(T,{mobile})});addEventListener('resize',resize);resize();
  view.book(await pagesOf());const L=[[1,1,1],[1,0,1],[.85,0,1],[.72,0,1],[.72,0,.5],[.6,0,.5],[.5,0,.5]],full=view.sun.shadow.mapSize.x,cap=mobile?15000:52000;pace=query.has('ratio')?null:window.createBtrPace?.({levels:L.length,remember:mobile?'btr-pace-one-world':null,apply(i){const [r,ao,sh]=L[i];ratio=Math.max(.5,maxRatio*r);resize();film?.set({ao:ao&&!mobile?1:0});view.set({shadow:Math.max(512,full*sh),most:cap*(i<3?1:.6),leafy:[1,1,.8,.65,.5,.35,0][i],people:[1,1,.9,.75,.6,.45,.35][i]});}});
  const c=now.cities[0],m=now.making[0];Object.assign(cam,{x:c[2],z:c[3],dist:clamp(70+Math.sqrt(c[4])*7,90,520),yaw:.5,pitch:.5});Object.assign(want,cam);stop={city:c[0]};stopFor=14;if(query.has('at')){const [x,z,d,yw,p]=query.get('at').split(',').map(Number);Object.assign(cam,{x,z,dist:d||80,yaw:yw||.5,pitch:p||.5});Object.assign(want,cam);auto=false;}
  view.fires(now.cities.map(c=>[c[2],c[3],c[5],c[11]?1:0]));ui();history();setInterval(history,600000);loop();window.OneWorld={get now(){return now;},get story(){return story;},view,cam,want,renderer,film,pace,frames,scene,camera,fly,town,building,sheet,shut,startReplay,endReplay,get auto(){return auto;},set auto(v){auto=v;},beatNow,have,known,get replay(){return replay;},get ready(){return first;}};requestAnimationFrame(frame);}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&now)poll().catch(()=>{});});
 start();
})();
