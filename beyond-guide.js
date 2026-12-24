'use strict';
// Beyond Eden's hunt, made readable and frightening (expedition.js drives it; the rules stay in solo-expedition.js):
// a line at the top that says where to go next, a glow over pages close by, a card when one is taken, a heartbeat that
// quickens as the Attendant nears, which side he is on, and how the night went when it ends.
window.createBeyondGuide=function({T,scene,layout,host,fairOf=()=>null}){
 const el=(tag,id)=>{const n=document.createElement(tag);n.id=id;return n;};
 const line=el('div','night-guide');line.hidden=true;line.innerHTML='<i aria-hidden="true">➤</i><span></span><b></b>';
 const card=el('div','night-page');card.setAttribute('role','status');card.innerHTML='<img alt="" hidden><small></small><strong></strong><p></p>';const face=card.querySelector('img');host.append(line,card);
 const [arrow,label,far]=['i','span','b'].map(s=>line.querySelector(s));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,SAVE='beyond-eden-best',set=(e,v)=>{if(e.textContent!==v)e.textContent=v;};
 const tex=(()=>{const c=document.createElement('canvas');c.width=32;c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(16,64,1,16,64,16);r.addColorStop(0,'rgba(255,226,160,1)');r.addColorStop(1,'rgba(255,190,90,0)');g.scale(1,1);g.fillStyle=r;g.setTransform(1,0,0,4,0,-192);g.fillRect(0,0,32,128);return new T.CanvasTexture(c);})();
 const glows=new Map();let spin=0,cardT=0,caughtT=0,ctx=null,beatAt=0,ended=false,taken=null,close=false;
 function glow(p){let s=glows.get(p.id);if(!s){s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));s.name='Page glow';s.userData.noHit=true;s.scale.set(.55,3.2,1);scene.add(s);glows.set(p.id,s);}return s;}
 function thump(volume,at=0,f=62){const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+at;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(34,t+.13);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.22);}
 function show(kicker,title,text){const [a,b,c]=['small','strong','p'].map(s=>card.querySelector(s));a.textContent=kicker;b.textContent=title;c.textContent=text;card.classList.add('show');clearTimeout(cardT);cardT=setTimeout(()=>card.classList.remove('show'),6500);}
 const siteOf=p=>layout.landmarks.find(l=>l.id===layout.pages.find(q=>q.id===p.id)?.site);
 function clear(){line.hidden=true;for(const s of glows.values())s.visible=false;taken=null;ended=false;close=false;card.classList.remove('show');}
 // Where to go: the bell, then the building of the nearest page (the page itself once you are close), then the pyramid.
 function goal(state,pose){
  if(!state.huntStarted)return {x:state.bell.x,z:state.bell.z,name:state.countdownUntil?'Get ready':'Ring the Moon Temple bell'};
  const left=state.pages.filter(p=>!state.collected.includes(p.id));if(!left.length)return {x:layout.exit[0],z:layout.exit[1],name:'Run to the pyramid'};
  const p=left.reduce((a,b)=>Math.hypot(a.x-pose.x,a.z-pose.z)<Math.hypot(b.x-pose.x,b.z-pose.z)?a:b),d=Math.hypot(p.x-pose.x,p.z-pose.z),site=siteOf(p);
  return d<15||!site?{x:p.x,z:p.z,name:(p.y||0)-(pose.y||0)>2?'A page, above you':'A page is close'}:{x:site.x,z:site.z,name:'Search '+site.name};
 }
 return {
  clear,
  update({state,self,pose,dir,threat,live,sound,time}){
   if(!state||!self)return clear();
   if(taken===null)taken=state.collected.length;
   if(state.collected.length>taken){const id=state.collected[state.collected.length-1],p=layout.pages.find(q=>q.id===id),n=taken=state.collected.length;
    const got=window.edenBag?.collect(fairOf?.(id));face.hidden=!got;if(got)face.src=got.src;
    show(`PAGE ${n} OF 8`+(got?` · ${got.fresh?'new in':'already in'} your bag, ${got.n} of ${got.total}`:''),got?.page.title||p?.title||'A lost page',(p?.text||'')+(n===8?' That is all of them. Run.':n===5?' He is done watching. Now he hunts.':''));}
   for(const p of state.pages){const s=glow(p),d=Math.hypot(p.x-pose.x,p.z-pose.z);s.visible=live&&state.huntStarted&&!state.collected.includes(p.id)&&d<30;if(s.visible){s.position.set(p.x,(p.y||0)+1.7,p.z);s.material.opacity=(1-d/30)*Math.min(1,Math.max(0,(d-1.6)/6))*(.55+(reduced?0:.15*Math.sin(time*2+p.id)));}}
   line.hidden=!live;
   if(live){const g=goal(state,pose),d=Math.hypot(g.x-pose.x,g.z-pose.z),yaw=Math.atan2(dir.x,dir.z);let turn=yaw-Math.atan2(g.x-pose.x,g.z-pose.z);turn+=Math.round((spin-turn)/(2*Math.PI))*2*Math.PI;spin=turn;arrow.style.transform='rotate('+(spin-Math.PI/2).toFixed(3)+'rad)';arrow.hidden=d<2;set(label,g.name);set(far,d<2?'':Math.round(d)+' m');}
   // The heart: silent when he is far, two beats at a time and faster as he comes.
   if(live&&sound&&threat>.12&&!document.hidden){try{ctx??=new (window.AudioContext||window.webkitAudioContext)();const now=performance.now()/1000;if(now>beatAt){const v=.05+threat*.3;thump(v);thump(v*.7,.19,54);beatAt=now+1.25-threat*.72;}
     if(threat>.7&&!close){close=true;thump(.4,0,110);thump(.35,.05,78);}else if(threat<.4)close=false;}catch{}}
   // The end of the night, once.
   if((state.phase==='won'||state.phase==='lost')&&!ended){ended=true;const won=self.status==='escaped',n=state.collected.length,sec=Math.round(state.elapsed||0),clock=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
    let best={};try{best=JSON.parse(localStorage.getItem(SAVE)||'{}')||{};}catch{}
    const better=won?!best.time||sec<best.time:n>(best.pages||0);if(won&&better)best.time=sec;best.pages=Math.max(best.pages||0,n);try{localStorage.setItem(SAVE,JSON.stringify(best));}catch{}
    const out=document.getElementById('night-outcome-title');if(out){let p=document.getElementById('night-outcome-line');if(!p){p=el('p','night-outcome-line');out.after(p);}
     p.textContent=`${n} of 8 pages · ${clock}`+(better&&n?' · your best yet':best.time?` · best escape ${Math.floor(best.time/60)}:${String(best.time%60).padStart(2,'0')}`:best.pages?` · your best: ${best.pages} pages`:'')+(won?'':n<3?' · He slows while you look at him, but not for long. A flare drives him off.':'');}}
  },
  // Taken: the last thing you see is him. The view snaps round to his face, a step back so that he fills it.
  caught({self,w,place,sound,solid}){
   let dx=self.x-w.x,dz=self.z-w.z,d=Math.hypot(dx,dz);if(d<.05){dx=Math.sin(w.yaw||0);dz=Math.cos(w.yaw||0);d=1;}dx/=d;dz/=d;
   let r=2.7;while(r>Math.max(1.1,d)&&solid(w.x+dx*r,w.z+dz*r))r-=.2;r=Math.max(r,Math.min(d,2.7));
   place(w.x+dx*r,w.z+dz*r,w.x,w.z,self.y||0,2.55);
   const him=scene.getObjectByName('The Attendant');if(him){him.position.set(w.x,w.y||0,w.z);w.yaw=Math.atan2(dx,dz);}
   document.body.classList.add('night-caught');clearTimeout(caughtT);caughtT=setTimeout(()=>document.body.classList.remove('night-caught'),2400);
   if(sound)try{ctx??=new (window.AudioContext||window.webkitAudioContext)();thump(.5,0,120);thump(.45,.04,70);for(const f of [311,329,466,493])
    {const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime;o.type='sawtooth';o.frequency.setValueAtTime(f,t);o.frequency.linearRampToValueAtTime(f*.93,t+1.3);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+1.4);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+1.45);}}catch{}
  },
  // Which side he is on, for the warning line.
  side(pose,dir,w){const a=Math.atan2(w.x-pose.x,w.z-pose.z)-Math.atan2(dir.x,dir.z),k=Math.atan2(Math.sin(a),Math.cos(a));return Math.abs(k)<.7?'AHEAD':Math.abs(k)>2.3?'BEHIND YOU':k>0?'ON YOUR LEFT':'ON YOUR RIGHT';},
  dispose(){clear();for(const s of glows.values()){scene.remove(s);s.material.dispose();}tex.dispose();line.remove();card.remove();ctx?.close?.();}
 };
};
