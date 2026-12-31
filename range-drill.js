'use strict';
// STEEL RUN: the Firing Range's game. One plate lights up at a time; hit it before its lamp runs down. Points come from
// distance, speed and a settled shot (TRUE SHOT), multiplied by the streak; for the last stretch the steel slides about.
// combat.js owns the targets and the guns and tells this file about shots and hits. Bests stay in this browser.
window.createRangeDrill=function({T,targets,root,camera,weapon=()=>'',requestDraw=()=>{}}){
 const LENGTH=40,MOVING=14,SAVE='eden-steel-run',MEDALS=[[7500,'STEEL'],[5000,'GOLD'],[3000,'SILVER'],[1500,'BRONZE']];
 const plates=targets.filter(t=>t.kind==='plate'),homes=new Map(plates.map(t=>[t,t.root.position.x])),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 let phase='idle',time=0,lit=null,left=0,window_=3,score=0,streak=0,longest=0,hits=0,shots=0,pending=[],clock=0,last=null,shownAt=-9,beeped=0,on=false;
 let best={};try{best=JSON.parse(localStorage.getItem(SAVE)||'{}')||{};}catch{}
 const panel=document.createElement('div');panel.id='steel-run';panel.hidden=true;panel.setAttribute('role','status');
 panel.innerHTML='<small></small><strong></strong><span></span><i><b></b></i>';(document.getElementById('combat-hud')||document.body).append(panel);
 // Further steel is cut larger, so the last gong is a hard shot and not a speck.
 for(const t of plates){const z=Math.abs(t.root.position.z);t.size=z>60?2.2:z>45?1.7:z>38?1.4:1.15;t.root.scale.setScalar(t.size);}
 // Steel at rest is dark; the lit one burns, and goes from orange to red as its time runs down.
 for(const t of plates){t.face.material=t.face.material.clone();{const m=t.face.material;m.color?.setHex(0x20272c);m.map=null;m.metalness=0;m.roughness=1;m.clearcoat=0;m.envMapIntensity=0;}t.face.material.needsUpdate=true;}
 const paint=(t,k)=>{const m=t.face.material;if(!m.emissive)return;if(k==null){m.color.setHex(0x20272c);m.emissive.setHex(0);m.emissiveIntensity=0;}else{m.color.setHSL(.07*k,1,.45);m.emissive.copy(m.color);m.emissiveIntensity=.7;}};
 const [small,strong,line,bar]=['small','strong','span','b'].map(s=>panel.querySelector(s));
 const set=(e,v)=>{if(e.textContent!==v)e.textContent=v;};
 // The marker over the lit plate: a ring round it and an arrow above. Solid and depth-writing, or the haze pass (which
 // reads depth) would wash it out as if it hung far away.
 const glow=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.strokeStyle=g.fillStyle='#fff';g.lineWidth=9;g.beginPath();g.arc(64,72,46,0,7);g.stroke();g.beginPath();g.moveTo(44,0);g.lineTo(84,0);g.lineTo(64,24);g.fill();
  const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),alphaTest:.4,depthWrite:true,fog:false,toneMapped:false}));s.name='Lit steel';s.visible=false;s.userData.noHit=true;s.raycast=()=>{};root.add(s);return s;})();
 let ctx=null;function tone(f,dur=.09,gain=.05,slide=1){try{ctx??=new (window.AudioContext||window.webkitAudioContext)();const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type='triangle';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*slide,t+dur);g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+dur);}catch{}}
 const multiplier=()=>1+Math.min(4,Math.floor(streak/3))*.5,medal=s=>MEDALS.find(m=>s>=m[0])?.[1]||'';
 function light(t,seconds){if(lit&&lit!==t)paint(lit,null);lit=t;left=window_=seconds;glow.visible=!!t;}
 function next(){const pool=plates.filter(t=>t!==lit&&!t.down),t=pool[Math.floor(Math.random()*pool.length)];light(t,(3.4-1.5*clamp(1-time/LENGTH,0,1))+(camera.position.distanceTo(t.root.position)>24?.5:0));}
 function home(){for(const [t,x] of homes)t.root.position.x=x;}
 function idle(){phase='idle';home();light(plates[2]||plates[0],9);}
 function begin(){phase='count';time=3;beeped=4;score=streak=longest=hits=shots=0;pending=[];light(null,0);}
 function finish(){
  const gun=weapon()||'gun',was=best[gun]||0,record=score>was;if(record){best[gun]=score;try{localStorage.setItem(SAVE,JSON.stringify(best));}catch{}}
  last={score,record,was,medal:medal(score),hits,shots,longest,gun};shownAt=clock;tone(record?880:520,.5,.07,record?1.5:.7);idle();
 }
 return {
  shot(){if(phase!=='run')return;shots++;pending.push(clock);},
  hit(t,isTrue){
   if(!on||t!==lit)return;
   if(phase==='idle'){if(clock-shownAt>1.5)begin();return;}
   if(phase!=='run')return;
   pending=[];hits++;streak++;longest=Math.max(longest,streak);
   const gain=Math.round((camera.position.distanceTo(t.root.position)*4.5+50*left/window_)*(isTrue?1.4:1)*multiplier()/5)*5;
   score+=gain;tone(520+Math.min(12,streak)*55,.1,.05,1.3);next();
  },
  update(dt,active){
   if(active!==on){on=active;panel.hidden=!on;if(on)idle();else{phase='idle';home();light(null,0);}}
   if(!on)return;clock+=dt;
   if(phase==='count'){time-=dt;const n=Math.ceil(time);if(n<beeped&&n>0){beeped=n;tone(440);}if(time<=0){phase='run';time=LENGTH;tone(880,.25,.07);next();}}
   else if(phase==='run'){
    time-=dt;left-=dt;
    // A round that never found the lit steel ends the streak.
    if(pending.length&&clock-pending[0]>.4){pending=[];if(streak>2)tone(200,.18,.04,.6);streak=0;}
    if(time<MOVING)for(const [t,x] of homes)t.root.position.x=x+Math.sin(clock*1.5+x*3)*1.1*clamp((MOVING-time)/2,0,1);
    if(time<=0)finish();else if(left<=0){streak=0;tone(160,.2,.05,.6);next();}
   }
   if(lit){const p=lit.root.position,k=phase==='run'?clamp(left/window_,0,1):1;glow.position.set(p.x,p.y+1.4*lit.size,p.z+.08);const s=(1.35*lit.size)*(1+.06*Math.sin(clock*9));glow.scale.set(s,s,1);glow.material.color.setHSL(.07*k,1,.5);paint(lit,k);}
   requestDraw();
   const gun=weapon()||'gun';
   if(phase==='count'){set(small,'STEEL RUN');set(strong,String(Math.max(1,Math.ceil(time))));set(line,'HIT WHATEVER LIGHTS UP');}
   else if(phase==='run'){set(small,Math.ceil(time)+' S'+(time<MOVING?' · MOVING':''));set(strong,score.toLocaleString('en'));set(line,streak>2?`STREAK ${streak} · ×${multiplier()}`:'HIT THE LIT STEEL');}
   else if(last&&clock-shownAt<12){set(small,last.record?'NEW BEST WITH THIS GUN':'STEEL RUN OVER');set(strong,last.score.toLocaleString('en')+(last.medal?' · '+last.medal:''));set(line,`${last.hits} HITS OF ${last.shots} SHOTS · LONGEST STREAK ${last.longest} · SHOOT THE LIT STEEL TO GO AGAIN`);}
   else{const b=best[gun],goal=MEDALS.slice().reverse().find(m=>m[0]>(b||0));set(small,'STEEL RUN · 40 SECONDS');set(strong,'Shoot the lit steel');set(line,(b?'YOUR BEST '+b.toLocaleString('en')+' · ':'')+(goal?goal[1]+' AT '+goal[0].toLocaleString('en'):'EVERY MEDAL WON'));}
   bar.style.width=(phase==='run'?clamp(time/LENGTH,0,1)*100:0)+'%';panel.dataset.phase=phase;
  },
  inspect:()=>({on,phase,time,score,streak,hits,shots,lit:lit&&plates.indexOf(lit),best,last})
 };
};
