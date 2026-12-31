'use strict';
// NU APPLE CHIP: cash earned in Nu Apple can go into what its residents are building. A collecting box stands by every
// building site, and by every finished work that can still get bigger (nu-apple-models.js `fund`, nu-apple-works.js `box`).
//   createNuAppleChip({T, build, city, life, name})   (app.js; window.nuAppleChip)
//     build()  nu-apple-build.js     city()  nu-apple-residents.js or null     life()  city-life.js     name()  the visitor's
//   .offer(p)  what F does where the visitor stands: {text, ok, what, w, cost} or null; asked by battle-arena.js
//   .pay(offer)     .update(t, dt, p)     .alone()  no shared city, so .city is this visitor's own
// What a payment does: 'work' is a quarter of the building laid at once, 'grow' pays for its next storey or greenhouse,
// 'mend' brings a bigger crew to one that was blown up. In the shared city the game host does it and people remember it;
// on a page without one, the same rules run on a city of the visitor's own, kept in this browser (btr-nu-apple-works).
(function(root){
root.createNuAppleChip=function({T,build=()=>null,city=()=>null,life=()=>null,name=()=>''}){
 const W=root.NuAppleWorks,KEY='btr-nu-apple-works',REACH=1.9,V=(x,y,z)=>new T.Vector3(x,y,z);
 let saved=null;try{saved=JSON.parse(root.localStorage?.getItem(KEY)||'null');}catch{}
 const tidy=()=>String(name()||'').replace(/[^\p{L}\p{N} ._'-]/gu,'').replace(/\s+/g,' ').trim().slice(0,20),own=W.local(saved,tidy),keep=()=>{try{root.localStorage?.setItem(KEY,own.save());}catch{}};
 const alone=()=>{const c=city();return !c||!c.available()&&!c.city();};
 const money=n=>root.EdenWallet?.format?.(n)||'$'+n,sfx=(k,x,y,z,gain)=>{try{root.btrSfx?.(k,{pos:V(x,y,z),gain});}catch{}};
 let busy=false,wait=0,clock=0,hinted=false,saveAt=0,lookAt=0,knock=0,crewed=null;
 const title=w=>w.name||'the '+W.KINDS[w.kind].name;
 function offer(p){const B=build(),d=B?.day();if(d==null||busy||!root.EdenWallet)return null;
  for(const w of B.list()){const s=W.site(w.site),y=s.y||0,feet=p.y;if(Math.abs(feet-y)>1.6)continue;
   if(B.ruin?.at(w.site)){if(B.ruin.hurt(w.site)&&Math.abs(p.x-s.x)<s.w/2+3&&Math.abs(p.z-s.z)<s.d/2+3){const cost=W.price(w,'work');return {text:`Help rebuild · ${money(cost)}`,ok:root.EdenWallet.get()>=cost,what:'mend',w,cost};}continue;}
   const b=W.box(w);if(Math.hypot(p.x-b.x,p.z-b.z)>REACH)continue;const what=W.offer(w,d);if(!what)continue;
   // (paid for to the last brick, and still being laid: the next storey is not sold by the same quick presses)
   if(B.active()?.w.id===w.id&&what!=='work')return {text:'All paid for. Watch it go up',ok:false,what:'paid'};
   if(what==='paid')return {text:'Paid for. The crew comes here next',ok:false,what};
   if(what==='work'&&B.active()?.w.id!==w.id)return {text:'The crew is on its way',ok:false,what:'paid'};
   const cost=W.price(w,what);return {text:what==='work'?`Chip in ${money(cost)} · built sooner`:`Pay for ${w.kind==='garden'?'a greenhouse':'another storey'} · ${money(cost)}`,ok:root.EdenWallet.get()>=cost,what,w,cost};}
  return null;}
 async function pay(o){const announce=t=>city()?.toast?.(t,3600);if(busy||clock<wait&&clock>wait-5||!o||o.what==='paid')return false;const L=root.EdenWallet,{w,what,cost}=o,s=W.site(w.site),C=city();
  if(L.get()<cost){announce(`That takes ${money(cost)}. You have ${money(L.get())}.`);return false;}
  let heard=null;busy=true;try{
   if(what==='mend'){if(!build()?.ruin?.help(w.site))return false;if(!alone())heard=C.report('chip',{x:s.x,z:s.z,work:w.id,what});}
   else if(alone()){if(!own.chip(w.id,what,cost))return false;keep();}
   else{heard=await C.report('chip',{x:s.x,z:s.z,work:w.id,what});if(!heard?.ok){announce('The box is shut just now. Try again soon.');return false;}}
   L.spend(cost,'chip');wait=clock+(what==='work'?.35:1.2);
   announce(what==='mend'?'The crew is on its way. Stand back and let them work.':what==='grow'?`${w.kind==='garden'?'A greenhouse':'Another storey'} for ${title(w)} is paid for. Here comes the crew.`:`You chipped in for ${title(w)}. The builders pick up the pace.`);
   const b=W.box(w);sfx('build-place',b.x,(s.y||0)+1,b.z,.4);if(what!=='mend')build()?.follow();
  }finally{busy=false;}
  if(alone()&&what!=='mend'&&!tidy()&&!hinted){hinted=true;setTimeout(()=>C?.toast?.('The plate thanks “a stranger”. Write your name in Settings to change it.',6000),3800);}
  heard=await heard;if(heard?.witnesses)C?.toast?.(`${heard.witnesses===1?'Somebody':heard.witnesses+' people'} saw you put money in the box.`,3600);
  return true;}
 // Builders at the site going up while you are near enough to see them, and the sound of their hammers.
 function crew(p){const B=build(),A=B?.active(),w=A?.w,s=w&&W.site(w.site),near=s&&!s.lm&&!B.ruin?.at(w.site)&&Math.hypot(p.x-s.x,p.z-s.z)<45,id=near?'site:'+w.site:null;
  if(id!==crewed){const L=life();if(!L?.crew)return;if(crewed)L.crew(crewed,null);crewed=id;if(id){const c=Math.cos(s.face),q=Math.sin(s.face),b=W.box(w);L.crew(id,[[-b.lx,b.lz+.35],[-.2*b.lx,b.lz+.55]].map(([x,z])=>({x:s.x+x*c+z*q,z:s.z-x*q+z*c,yaw:s.face+Math.PI})));}}}
 function update(t,dt,p){clock=t;
  if(alone()){if(own.tick(Math.min(.25,dt)))build()?.follow();if(t>saveAt||t<saveAt-90){if(saveAt)keep();saveAt=t+60;}}
  if(t>lookAt||t<lookAt-5){lookAt=t+1;crew(p);if(alone()&&own.rename()){keep();build()?.follow();}}
  const A=build()?.active();if(A&&(t>knock||t<knock-20)){const s=W.site(A.w.site),fast=W.progress(A.w,build().day())-A.at>.004,d=Math.hypot(p.x-s.x,p.z-s.z);knock=t+(fast?.4+Math.random()*.9:3+Math.random()*6);
   if(d<40&&!build().ruin?.at(A.w.site))sfx(Math.random()<.8?'build-hammer':'build-place',s.x,(s.y||0)+1.5,s.z,fast?.42:.24);}}
 return {offer,pay,update,alone,city:own,inspect:()=>({alone:alone(),day:own.clock(),crew:crewed,active:build()?.active()&&{site:build().active().w.site,at:build().active().at}})};};
})(window);
