'use strict';
// THE TEN RULES: the garden's game. An old sheet of paper with ten commandments, and the point is to break them all. Each one is
// a clue to something the garden already hides (eden-secrets.js, eden-extras.js keep that progress; this file reads it).
// Pick a rule on the page and an arrow leads you to where it can be broken.
window.createEdenRules=function({T,secrets,garden,getPlayer,stage,theater,camera,reduced=false,busy=()=>false}){
 const world=stage.closest('#world')||stage.parentElement,door=garden.skybox.door,court=window.edenCourt&&{x:window.edenCourt.x??window.edenCourt.center?.x,z:window.edenCourt.z??window.edenCourt.center?.z},P=secrets.progress,SAVE='eden-rules-v1';
 let own={};try{own=JSON.parse(localStorage.getItem(SAVE)||'{}')||{};}catch{}own.broken??=[];
 const save=()=>{try{localStorage.setItem(SAVE,JSON.stringify(own));}catch{}};
 const coarse=matchMedia('(pointer:coarse)').matches&&!matchMedia('(any-pointer:fine)').matches,use=coarse?'tap it':'press E';
 // broken(): already done. at: where the arrow leads. clue: what to do there.
 const RULES=[
  {id:'fruit',rule:'Thou shalt not take from the oldest tree.',clue:'Something glows up in its branches. Click it.',at:[1.75,-6.2],broken:()=>P.found.includes('tree')},
  {id:'fool',rule:'Thou shalt not strike the Fool.',clue:'Ring the bell at the theatre and knock him down.',at:[theater.x+5.6,theater.z+4.4],broken:()=>!!P.jesterBeaten},
  {id:'sky',rule:'Thou shalt not doubt the sky.',clue:'Look up and wait. It slips about twice a minute.',broken:()=>P.glitches.length>0,skip:reduced},
  {id:'height',rule:'Thou shalt not climb above thy station.',clue:'Get your feet higher than a rooftop. Walls and ledges can be climbed.',broken:()=>!!own.height},
  {id:'door',rule:'Thou shalt not open the door in the sky.',clue:'It is stitched into the north wall. Find the seam and open it.',at:[door.x,door.z+1],broken:()=>!!P.doorOpened},
  {id:'weather',rule:'Thou shalt not touch the weather.',clue:'The crew who run the sky left a red lever by the north wall. Pull it.',at:[3,-18.2],broken:()=>!!P.lever},
  {id:'curtain',rule:'Thou shalt not steal from the crew.',clue:'Something glows on the crate beside their lever. Click it.',at:[.7,-19.4],broken:()=>P.found.includes('backstage')},
  {id:'answer',rule:'Thou shalt not answer a fool.',clue:'He keeps a toll booth on the way to the sky door. Answer his riddle.',at:[door.x-3.2,-12],broken:()=>!!P.toll},
  {id:'road',rule:'Thou shalt not covet what the Fool hides.',clue:'Answer his riddle first. Then look to the right of the sky door.',at:[door.x+3.4,-17.5],broken:()=>P.found.includes('road')},
  {id:'play',rule:'Thou shalt not play in holy places.',clue:'There is a basketball court behind the garden. Start a game.',at:court?[court.x,court.z]:null,broken:()=>!!own.play}
 ].filter(r=>!r.skip);
 const NUM=['I','II','III','IV','V','VI','VII','VIII','IX','X'],done=()=>own.broken.length,rule=id=>RULES.find(r=>r.id===id);
 const make=(tag,id,html='')=>{const e=document.createElement(tag);e.id=id;e.innerHTML=html;return e;};
 const chip=make('button','eden-rules','<i aria-hidden="true"></i><span></span><b></b>');chip.type='button';chip.setAttribute('aria-haspopup','dialog');chip.hidden=true;
 const card=make('dialog','eden-tablet','<div class="rules-paper"><header><small>The law of the garden</small><h2>Ten rules. Break them all.</h2></header><ol></ol><p></p><button type="button" class="tablet-close">Back to the garden</button></div>');card.setAttribute('aria-label','The rules of Eden');
 card.querySelector('h2').textContent=(RULES.length===10?'Ten':'Nine')+' rules. Break them all.';
 const news=make('div','eden-broken','<small></small><strong></strong><span></span>');news.setAttribute('role','status');world.append(chip,news);document.body.append(card);
 const [arrow,label,far]=['i','span','b'].map(s=>chip.querySelector(s)),set=(e,v)=>{if(e.textContent!==v)e.textContent=v;};
 let ctx=null,newsT=0,checked=0,spin=0,from=null,queue=[];
 // Old paper tearing, then a low knock.
 function crack(){try{ctx??=new (window.AudioContext||window.webkitAudioContext)();const t=ctx.currentTime,n=ctx.createBuffer(1,ctx.sampleRate*.5,ctx.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/d.length*7)*(Math.random()<.35?1:.25);
   const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=n;f.type='bandpass';f.Q.value=.6;f.frequency.setValueAtTime(1900,t);f.frequency.linearRampToValueAtTime(4200,t+.35);g.gain.value=.35;s.connect(f).connect(g).connect(ctx.destination);s.start(t);
   const o=ctx.createOscillator(),k=ctx.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(42,t+.3);k.gain.setValueAtTime(.4,t);k.gain.exponentialRampToValueAtTime(.001,t+.4);o.connect(k).connect(ctx.destination);o.start(t);o.stop(t+.42);}catch{}}
 function draw(){
  const list=card.querySelector('ol');list.replaceChildren(...RULES.map((r,i)=>{const gone=own.broken.includes(r.id),li=document.createElement('li'),b=document.createElement('button');b.type='button';b.className=gone?'gone':own.pick===r.id?'picked':'';b.disabled=gone;
    const n=document.createElement('i'),s=document.createElement('span'),c=document.createElement('small');n.textContent=NUM[i];s.textContent=r.rule;c.textContent=gone?'Broken':own.pick===r.id?r.clue:'';b.append(n,s,c);
    b.onclick=()=>{own.pick=own.pick===r.id?null:r.id;save();draw();list.children[i].firstChild.focus();};li.append(b);return li;}));
  card.querySelector('p').textContent=done()===RULES.length?'There are no rules left. The garden is yours.':'Pick a rule for a clue'+(own.pick&&rule(own.pick)?.at?'. The arrow will lead you there.':'.');
  card.classList.toggle('all',done()===RULES.length);chip.classList.toggle('all',done()===RULES.length);
 }
 function open(){if(document.pointerLockElement)document.exitPointerLock();own.seen=true;save();draw();chip.classList.remove('new');if(!card.open)card.showModal();}
 chip.onclick=open;card.querySelector('.tablet-close').onclick=()=>card.close();card.addEventListener('click',e=>{if(e.target===card)card.close();});
 function announce(){
  if(newsT||!queue.length)return;const r=queue.shift(),all=done()===RULES.length&&!queue.length,[a,b,c]=news.children;
  a.textContent=all?'EVERY RULE IS BROKEN':`RULE BROKEN · ${done()-queue.length} OF ${RULES.length}`;b.textContent=r.rule;c.textContent=all?'You are the Rulebreaker. The garden is yours.':'';news.classList.toggle('all',all);
  news.classList.add('show');crack();newsT=setTimeout(()=>{news.classList.remove('show');newsT=setTimeout(()=>{newsT=0;announce();},700);},all?7000:4200);
 }
 function check(){
  for(const r of RULES)if(!own.broken.includes(r.id)&&r.broken()){own.broken.push(r.id);if(own.pick===r.id)own.pick=null;save();
    // What was already done before the page existed is ticked off quietly.
    if(own.started)queue.push(r);}
  if(!own.started){own.started=true;save();}
  document.body.classList.toggle('rulebreaker',done()===RULES.length);announce();
 }
 const dir=new T.Vector3();
 function update(){
  if(!own.play&&document.body.classList.contains('hoops-playing')){own.play=true;save();}
  const p=getPlayer(),off=!p||busy();if(chip.hidden!==off)chip.hidden=off;if(off)return false;
  const t=performance.now(),q=p.position;from??=q.clone();
  if(!document.body.classList.contains('eden-walked')&&Math.hypot(q.x-from.x,q.z-from.z)>5){document.body.classList.add('eden-walked');if(!own.seen)chip.classList.add('new');}
  if(q.y-1.75>4.5&&!own.height){own.height=true;save();}
  if(t-checked>400){checked=t;check();}
  const r=own.pick&&rule(own.pick);arrow.hidden=!r?.at;
  if(r?.at){camera.getWorldDirection(dir);let a=Math.atan2(dir.x,dir.z)-Math.atan2(r.at[0]-q.x,r.at[1]-q.z);a+=Math.round((spin-a)/(2*Math.PI))*2*Math.PI;spin=a;arrow.style.transform='rotate('+a.toFixed(2)+'rad)';set(label,r.rule.replace(/^Thou shalt not /,'').replace(/\.$/,'').replace(/^./,c=>c.toUpperCase()));set(far,Math.round(Math.hypot(r.at[0]-q.x,r.at[1]-q.z))+' m');}
  else{set(label,r?r.rule.replace(/^Thou shalt not /,'').replace(/\.$/,'').replace(/^./,c=>c.toUpperCase()):'Rules broken');set(far,r?'':done()+'/'+RULES.length);}
  return false;
 }
 return {update,open,inspect:()=>({broken:[...own.broken],pick:own.pick||null,total:RULES.length})};
};
