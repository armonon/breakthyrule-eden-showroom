'use strict';
// Thy Valley: raids on the screen (valley.html). What people hold when they fight, stones in the air, who is hurt; the line
// that says a raid is on; the card afterwards; and raids watched again from their recording (valley-raid.js decides and
// records everything; this only shows it). createValleyBattle(THREE, game, {height, store}) -> {event, update, screen, list, replay}
window.createValleyBattle=function(T,game,{height,store}){
 const $=s=>document.querySelector(s),el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;},clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),R=window.ValleyRaid,KEY='breakthyrule-valley-raids',KEEP=4;
 let ui=null;

 // ---------------------------------------------------------------- in the valley
 const MAX=64,group=new T.Group();group.name='Valley raid';game.scene.add(group);
 const inst=(geo,mat,n,shadow)=>{const m=new T.InstancedMesh(geo,mat,n);m.count=0;m.frustumCulled=false;m.castShadow=!!shadow;m.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(m);return m;};
 const join=list=>{const P=[],N=[],C=[],c=new T.Color();for(const [g,col,m] of list){const q=(g.index?g.toNonIndexed():g).applyMatrix4(m||new T.Matrix4());P.push(...q.attributes.position.array);N.push(...q.attributes.normal.array);c.set(col);for(let i=0;i<q.attributes.position.count;i++)C.push(c.r,c.g,c.b);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));return g;};
 const at=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1)),lit=()=>new T.MeshLambertMaterial({vertexColors:true});
 const spears=inst(join([[new T.CylinderGeometry(.018,.024,2.1,6),'#7c5a3a',at(0,.15,0)],[new T.ConeGeometry(.055,.26,6),'#b9bdc0',at(0,1.32,0)],[new T.CylinderGeometry(.03,.03,.1,6),'#3c2c1e',at(0,1.18,0)]]),lit(),MAX,true);
 const clubs=inst(join([[new T.CylinderGeometry(.055,.025,.85,7),'#5d4229',at(0,.3,0)],[new T.IcosahedronGeometry(.1,0),'#4b4a4c',at(0,.7,0)],[new T.CylinderGeometry(.062,.062,.05,7),'#8d8a84',at(0,.55,0)]]),lit(),MAX,true);
 const torches=inst(join([[new T.CylinderGeometry(.03,.02,.8,6),'#5d4229',at(0,0,0)],[new T.CylinderGeometry(.05,.035,.14,7),'#1c1613',at(0,.42,0)]]),lit(),MAX,false);
 const stones=inst(new T.IcosahedronGeometry(.17,0),new T.MeshLambertMaterial({color:'#c9c2b4',emissive:'#3a362f'}),120,false);
 // a powder keg set down and lit
 const kegs=inst(join([[new T.CylinderGeometry(.27,.27,.56,10),'#6e4a2c',at(0,.3,0)],[new T.CylinderGeometry(.31,.31,.2,10),'#7c5636',at(0,.3,0)],[new T.CylinderGeometry(.29,.29,.05,10),'#2a2622',at(0,.14,0)],[new T.CylinderGeometry(.29,.29,.05,10),'#2a2622',at(0,.46,0)],[new T.CylinderGeometry(.018,.018,.22,5),'#d8c9a0',at(.07,.66,0,0,0,-.45)]]),lit(),12,true),fused=new Set();
 // torchlight on the ground, drawn as light rather than lit: cheap, and it shows where they are from far off
 const glowMap=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.42)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
 const glows=inst(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:glowMap,color:'#ff9a4a',transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}),MAX);glows.renderOrder=3;
 const plane=new T.PlaneGeometry(1,1),flat=c=>new T.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:.92,toneMapped:false}),backs=inst(plane,flat('#15110c'),MAX),fills=inst(plane,flat('#ffffff'),MAX);backs.renderOrder=20;fills.renderOrder=21;fills.setColorAt(0,new T.Color());
 const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),S1=new T.Vector3(1,1,1),S2=new T.Vector3(),HEAD=new T.Vector3(),COL=new T.Color(),flying=[];
 function held(mesh,n,f,h,side,high,lean,swing){const s=Math.sin(f.yaw),c=Math.cos(f.yaw);E.set(lean+swing,f.yaw,0,'YXZ');M.compose(P.set(h.x-c*side+s*.18,h.y-2.05+high,h.z+s*side+c*.18),Q.setFromEuler(E),S1);mesh.setMatrixAt(n,M);}
 let clock=0;
 function draw(dt,night){const raid=game.sim.state.raid;clock+=dt;glows.material.opacity=.12+.42*night;let gl=0,sp=0,cl=0,to=0,ba=0,kg=0;if(!raid&&fused.size)fused.clear();
  const bar=(h,v,c)=>{if(ba>=MAX)return;const w=.95,cam=game.camera,k=clamp(h.distanceTo(cam.position)/34,.7,2.1);M.compose(P.set(h.x,h.y+.2*k,h.z),cam.quaternion,new T.Vector3(w*k,.15*k,1));backs.setMatrixAt(ba,M);P.set(-(1-v)*w*k*.5*.93,0,0).applyQuaternion(cam.quaternion);M.compose(P.add(new T.Vector3(h.x,h.y+.2*k,h.z)),cam.quaternion,new T.Vector3(Math.max(.01,w*k*v*.93),.085*k,1));fills.setMatrixAt(ba,M);fills.setColorAt(ba,COL.set(c));ba++;};
  if(raid){for(const r of raid.raiders){if(r.gone)continue;const h=game.people.headOf(r.id,HEAD);if(!h)continue;const lie=r.pose==='lie'||r.down;if(!lie&&!r.held&&!r.fall&&cl<MAX){const hit=r.pose==='work'?Math.sin(clock*7+r.id)*.8+.2:0;held(clubs,cl++,r,h,.36,.95,.35,hit);held(torches,to++,r,h,-.42,1.5,.12,0);const g=6.4+.5*Math.sin(clock*11+r.id);M.compose(P.set(h.x,h.y-1.9,h.z),Q.identity(),new T.Vector3(g,1,g));glows.setMatrixAt(gl++,M);}if(!lie&&r.hp<r.max)bar(h,clamp(r.hp/r.max,0,1),r.god==='raid'?'#f0c873':'#a9bcdc');
    if(r.kind==='bomber'&&r.pose==='kneel'&&kg<12){const x=r.x+Math.sin(r.yaw)*.6,z=r.z+Math.cos(r.yaw)*.6,y=Math.max(0,height(x,z));M.compose(P.set(x,y,z),Q.identity(),S1);kegs.setMatrixAt(kg++,M);if(dt>0){if(!fused.has(r.id)){fused.add(r.id);game.sound.event({type:'fuse',x,z},game.cam);}if(Math.random()<dt*22)game.war?.spark(x+.12,y+.78,z);}}}
   for(const f of game.sim.state.followers){if(f.inside||f.away)continue;const b=f.brain?.().reacting?.(),fights=b==='defend'||raid.by==='replay'&&(f.pose==='work'||f.up||f.run&&f.pose!=='lie'&&raid.seen);if(!fights&&f.health>60)continue;const h=game.people.headOf(f.id,HEAD);if(!h)continue;if(fights&&sp<MAX){const hit=f.pose==='work'?Math.sin(clock*7+f.id)*.45:0;held(spears,sp++,f,h,.34,.95,f.pose==='work'?.75:.1,hit);}if(raid.by!=='replay'&&f.health<60)bar(h,clamp(f.health/100,.04,1),f.health<30?'#e0603c':'#d9f0a0');}}
  let st=0;for(let i=flying.length-1;i>=0;i--){const q=flying[i];q.t+=dt/q.T;if(q.t>=1){flying.splice(i,1);game.war?.impact(q.tx,q.ty,q.tz);continue;}
   // the stone, and two fainter echoes behind it so that the arc can be followed
   for(let j=0;j<3&&st<120;j++){const k=q.t-j*.055;if(k<0)break;const n=1-j*.3;M.compose(P.set(q.x+(q.tx-q.x)*k,q.y+(q.ty-q.y)*k+q.up*4*k*(1-k),q.z+(q.tz-q.z)*k),Q.identity(),S2.set(n,n,n));stones.setMatrixAt(st++,M);}}
  for(const [m,n] of [[spears,sp],[clubs,cl],[torches,to],[stones,st],[kegs,kg],[glows,gl],[backs,ba],[fills,ba]]){m.count=n;m.visible=n>0;if(n)m.instanceMatrix.needsUpdate=true;}if(ba)fills.instanceColor.needsUpdate=true;}

 // ---------------------------------------------------------------- what happens
 const said={};
 function event(e){const ground=(x,z)=>Math.max(0,height(x,z));
  if(e.type==='shot'){const d=Math.hypot(e.tx-e.x,e.tz-e.z);let high=e.up;if(high===undefined){const b=game.sim.state.buildings.find(b=>b.kind==='tower'&&b.done&&Math.hypot(b.x-e.x,b.z-e.z)<2.5);high=b?[3.95,5.3,6.5][(b.tier||1)-1]:0;}
   if(flying.length<40)flying.push({x:e.x,y:ground(e.x,e.z)+1.6+high,z:e.z,tx:e.tx,ty:ground(e.tx,e.tz)+(e.hit===false?.1:1.1),tz:e.tz,up:.4+d*.12,t:0,T:Math.max(.28,d/19)});return;}
  if(e.type==='raid'&&!game.guest&&e.by==='rival'){game.setSpeed(1);bannerAt='';follow=false;}
  if(e.type==='alarm'&&!game.guest&&!game.dragging)game.fly(e.x*.5,e.z*.5+4,game.mobile?62:56);
  if(e.type==='took'&&ui)ui.float(e.x,e.z,`−${e.n} ${e.k}`);if(e.type==='felled'&&ui)ui.float(e.x,e.z,'Down','good');if(e.type==='downed'&&ui){const f=game.sim.byId(e.id);ui.float(e.x,e.z,(f?.name||'Somebody')+' is down');}if(e.type==='rescued'&&ui){const a=game.sim.byId(e.by),b=game.sim.byId(e.id);ui.float(e.x,e.z,`${a?.name||'Somebody'} has ${b?.name||'them'}`,'good');}
  if(e.type==='raidDone'&&!game.guest){if(e.recording)keep(e.sum,e.recording);game.save();setTimeout(()=>{if(!game.guest)card(e.sum);},900);}}

 // the last few raids stay in this browser, the newest first; an old one goes if there is no room
 const kept=()=>store.get(KEY)||[];
 function keep(sum,rec){let l=[{sum,rec},...kept()].slice(0,KEEP);while(l.length&&!store.set(KEY,JSON.stringify(l)))l.pop();}

 // ---------------------------------------------------------------- the line while it lasts
 const box=$('#raid');let bannerAt='',slow=0;
 function banner(){const q=game.sim.state.raid;if(game.guest?.banner)return game.guest.banner(box);if(!q||q.by!=='rival'){if(!box.hidden){box.hidden=true;bannerAt='';}return;}
  if(!q.seen){if(!box.hidden)box.hidden=true;return;}const up=q.raiders.filter(r=>!r.gone&&!r.down).length,n=q.taken.food+q.taken.wood+q.taken.stone,key=[up,n,q.phase,q.hurt.length,follow].join();if(key===bannerAt)return;bannerAt=key;box.hidden=false;box.className='';box.replaceChildren();const t=el('div');t.append(el('b','',q.phase==='going'?'They are running':`Raiders from the ${q.side}`),el('span','',`${up} of ${q.size} still up${n?`, ${n} taken`:''}${q.hurt.length?`, ${q.hurt.length} of yours down`:''}`));
  const b=ui.button(follow?'Following':'Follow',()=>{follow=!follow;track.id=0;bannerAt='';if(follow)game.want.dist=Math.min(game.want.dist,26);banner();},'small'+(follow?' on':''));box.append(t,b);}

 // ---------------------------------------------------------------- afterwards
 const listOf=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1),took=s=>Object.entries(s.taken).filter(([,n])=>n>0).map(([k,n])=>`${n} ${k}`);
 function facts(b,s){const l=el('dl'),add=(k,v)=>l.append(el('dt','',k),el('dd','',v));add('Raiders down',`${s.fell} of ${s.size}`);add('Taken',listOf(took(s))||'Nothing');if(s.stars!==undefined&&s.by!=='rival'){add('Their stars',`${s.stars} of 3`);add('Ruined',`${s.ruin}%`);}if(s.broke.length)add('Broken',listOf([...new Set(s.broke)].map(n=>{const c=s.broke.filter(q=>q===n).length;return (c>1?c+' × ':'')+n;})));if(s.heroes.length)add('At the front',listOf(s.heroes));if(s.hurt.length)add('Knocked down',listOf(s.hurt.slice(0,4)));if(s.won.length)add('Came back to you',listOf(s.won));if(s.dead.length)add('Dead',listOf(s.dead));b.append(l);}
 function card(s){if(game.sim.state.over||!$('#panel').hidden){bannerAt='';return;}ui.open(b=>{ui.heading(b,s.lost?'They got what they came for':'The village held');b.append(el('p','raid-end',s.lost?`They came from the ${s.side}. The village will remember that side when it next builds.`:s.helped?'Your people saw you fight beside them.':'They did it without you. Some of them noticed.'));facts(b,s);const r=el('div','menu');r.append(ui.button('Watch it again',()=>replay(s.id),'main'),ui.button('Back to the valley',ui.closePanels));b.append(r);});}
 function list(b){if(api.war)return api.war(b);ui.heading(b,'Raids');home(b);}
 // the raids on your own valley that this browser remembers
 function home(b){const l=el('div','raids'),all=kept();if(all.length)b.append(el('h3','','Raids on your valley'));if(!all.length)b.append(el('p','','Nobody has raided this valley yet. The Quiet One waits until you have something worth taking.'));for(const {sum:s} of all){const a=el('article'),t=el('div');t.append(el('b','',`Day ${s.d}, from the ${s.side}`),el('span','',s.lost?`Lost ${listOf(took(s))||'some sleep'}`:`Held. ${s.fell} of ${s.size} raiders down`));a.append(t,ui.button('Watch',()=>replay(s.id),'small'));l.append(a);}if(all.length)b.append(l);}

 // ---------------------------------------------------------------- watched again
 function replay(id,given){const q=given||kept().find(r=>r.sum.id===id);if(!q)return ui.toast('That recording is gone.','cold');ui.closePanels();let p;try{p=R.player(q.rec,saved=>window.ValleySim.create({saved}));}catch{return ui.toast('That recording cannot be read any more.','cold');}
  let t=0,on=true,rate=1,follow=true,made=false,pos,play;const first=p.sim.state.raid;
  const guest={get sim(){return p.sim;},can:()=>'locked',cast:()=>({ok:false,why:'locked'}),
   tick(dt){if(game.dragging)follow=false;if(on){t=Math.min(p.length,t+dt*rate);step();if(t>=p.length){on=false;label();}}if(pos&&!pos.matches(':active'))pos.value=t;if(follow){const l=p.sim.state.raid.raiders.filter(r=>!r.gone&&r.pose!=='lie');if(l.length){const x=l.reduce((s,r)=>s+r.x,0)/l.length,z=l.reduce((s,r)=>s+r.z,0)/l.length,k=1-Math.exp(-dt*1.1);game.want.x+=(x-game.want.x)*k;game.want.z+=(z-game.want.z)*k;}}},
   banner(b){if(made)return;made=true;b.hidden=false;b.className='replay';b.replaceChildren();const t1=el('div');t1.append(el('b','',q.title||`Day ${q.sum.d}, from the ${q.sum.side}`),el('span','',q.line||(q.sum.lost?'They got what they came for':'The village held')));play=ui.button('',()=>{if(!on&&t>=p.length-.05)seek(0);on=!on;label();},'small');pos=el('input');pos.type='range';pos.min=0;pos.max=p.length;pos.step=.25;pos.value=0;pos.setAttribute('aria-label','Where in the raid');pos.oninput=()=>seek(+pos.value);const fast=ui.button('1×',()=>{rate=rate===1?2:rate===2?4:1;fast.textContent=rate+'×';},'small');b.append(t1,play,pos,fast,ui.button('Leave',()=>{stop();q.after?.();},'small main'));label();}};
  const label=()=>{if(play)play.innerHTML=ui.icon(on?'pause':'play');play?.setAttribute('aria-label',on?'Pause':'Play');};
  function step(){const was=p.sim;for(const e of p.to(t))p.sim.events.push(e);if(p.sim!==was)game.visit(guest);}
  function seek(v){t=clamp(v,0,p.length);flying.length=0;step();}
  function stop(){flying.length=0;box.hidden=true;bannerAt='';game.leave();}
  document.body.classList.add('replaying');game.visit(guest);const f=q.rec.ev.find(e=>e.type==='raid')||first.from;Object.assign(game.want,{x:f.x*.8,z:f.z*.8,dist:game.mobile?46:38,lift:0});api.playing={seek,stop,get at(){return t;},length:p.length,player:p};}

 let follow=false;
 function track(dt){const q=game.sim.state.raid;if(!follow||!q||game.guest)return;if(game.dragging){follow=false;bannerAt='';return;}const l=q.raiders.filter(r=>!r.gone&&!r.down);if(!l.length)return;const a=l.find(r=>r.id===track.id)||l.sort((a,b)=>Math.hypot(a.x,a.z-8)-Math.hypot(b.x,b.z-8))[0];track.id=a.id;const k=1-Math.exp(-dt*2.2);game.want.x+=(a.x-game.want.x)*k;game.want.z+=(a.z-game.want.z)*k;}
 function update(dt,night=0){const m=game.paused&&!game.guest?0:dt*(game.guest?1:game.speed);draw(m,night);track(dt);if((slow-=dt)>0)return;slow=.2;if(ui)banner();}
 const api={event,update,list,home,card,replay,kept,facts,group,box,playing:null,war:null,screen(u){ui=u;api.ui=u;}};return api;
};
