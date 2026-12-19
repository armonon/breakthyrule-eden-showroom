// Ten more ways through the product page's garment wall (with garment-wall-views.mjs, fetched when picked):
//  slots    a three-reel slot machine; pull the lever, tap a garment on a reel to open it
//  wheel    a prize wheel; spin it or drag it round, the pointer picks one
//  vending  a vending machine; key in a code (B4) or tap a slot, the coil turns and it drops into the tray
//  table    polaroids thrown on a table; drag and throw them, pile them up or lay them out
//  dryer    a tumble dryer; the garments tumble in the drum, stir them, change the speed
//  orbit    garments orbiting on tilted rings; hover one and time stops, drag to tilt the system
//  cleaner  a dry cleaner's conveyor; call a ticket number and the rail runs it to the counter
//  index    a typeset index of every name; a picture follows the pointer
//  claw     a claw machine; steer, drop, and maybe win one
//  tarot    a fan of face-down cards; draw three and see what you were, are and will wear
// Same contract as the other views: mount(root, ctx) -> {resize(), wake(), destroy()}.
import {h,clamp,label,img,jitter,loop,press} from '/site/garment-wall-views.mjs?v=2';
const TAU=Math.PI*2,wrap=(v,n)=>((v%n)+n)%n;
const seeded=s=>()=>{s=(s*16807)%2147483647;return(s-1)/2147483646;};
const shuffle=(n,rand=Math.random)=>{const a=[...Array(n).keys()];for(let i=n-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const nameOf=(it,i)=>it.name||`Archive piece no. ${i+1}`;
const ease=(v,t,k)=>v+(t-v)*k;
const pos=(root,e)=>{const r=root.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
const show=(el,on)=>{el.style.visibility=on?'visible':'hidden';};

// Discs under gravity that push each other apart; walls(b,dt) keeps them in. Held discs don't move.
function physics(bodies,walls,{g=1500,rest=.2}={}){
 return(dt,sub=3)=>{const d=dt/sub;
  for(let s=0;s<sub;s++){
   for(const b of bodies){if(b.held)continue;b.vy+=g*d;b.vx*=.9995;b.vy*=.9995;b.x+=b.vx*d;b.y+=b.vy*d;b.rot+=b.w*d;b.w*=.996;}
   for(let i=0;i<bodies.length;i++){const a=bodies[i];for(let j=i+1;j<bodies.length;j++){const b=bodies[j];
    const dx=b.x-a.x,dy=b.y-a.y,min=a.r+b.r,dd=dx*dx+dy*dy;if(dd>=min*min||dd<1e-6)continue;
    const ia=a.held?0:1,ib=b.held?0:1,tot=ia+ib;if(!tot)continue;
    const dist=Math.sqrt(dd),nx=dx/dist,ny=dy/dist,over=min-dist;
    a.x-=nx*over*ia/tot;a.y-=ny*over*ia/tot;b.x+=nx*over*ib/tot;b.y+=ny*over*ib/tot;
    const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
    if(rv<0){const imp=-(1+rest)*rv/tot;a.vx-=imp*nx*ia;a.vy-=imp*ny*ia;b.vx+=imp*nx*ib;b.vy+=imp*ny*ib;
     const tv=(b.vx-a.vx)*-ny+(b.vy-a.vy)*nx;a.w+=tv*.004*ia;b.w-=tv*.004*ib;}}}
   for(const b of bodies)if(!b.held)walls(b,d);
  }};
}

// 1. Slot machine.
function slots(root,ctx){
 root.classList.add('gv-slots');
 const its=ctx.items,n=its.length,R=3;
 const lights=h('div',{className:'gv-lights'},Array.from({length:16},()=>h('i')));
 const win=h('div',{className:'gv-reels'});
 const machine=h('div',{className:'gv-machine'},lights,win,h('div',{className:'gv-payline'}));
 const lever=h('button',{type:'button',className:'gv-lever',ariaLabel:'Pull the lever'},h('span',{className:'gv-knob'}));
 root.append(machine,lever);
 const reels=Array.from({length:R},(_,r)=>{const el=h('div',{className:'gv-reel'});win.append(el);
  const cells=shuffle(n,seeded(r*7919+101)).map(i=>{const c=h('div',{className:'gv-cell'},img(its[i]));el.append(c);return{i,el:c,on:false};});
  return{el,cells,pos:Math.floor(jitter(r+3)*n),from:0,to:0,t0:0,dur:1,spin:false};});
 let cell=120,result=null,pulled=false;
 function resize(){const {W,H}=ctx.size();cell=Math.floor(Math.min((H-130)/3,W*(W<600?.25:.2),180));machine.style.setProperty('--cell',cell+'px');view.wake();}
 const middle=r=>r.cells[wrap(Math.round(r.pos),n)];
 function pull(){if(reels.some(r=>r.spin))return;lever.classList.add('down');setTimeout(()=>lever.classList.remove('down'),450);
  const now=performance.now();result=null;pulled=true;machine.classList.remove('win');
  reels.forEach((r,k)=>{r.from=r.pos;r.to=Math.round(r.pos)+n+k*9+Math.floor(Math.random()*n);r.t0=now+k*90;r.dur=ctx.reduced()?1:1500+k*550;r.spin=true;});
  ctx.caption('…',null);view.wake();}
 lever.onclick=e=>{e.stopPropagation();pull();};
 press(win,{tap:e=>{const el=e.target.closest('.gv-cell');const hit=reels.flatMap(r=>r.cells).find(c=>c.el===el);if(hit)ctx.open(its[hit.i]);}});
 root.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();pull();}else if(e.key==='Enter')ctx.open(its[middle(reels[1]).i]);});
 const back=t=>{const s=1.1;t-=1;return t*t*((s+1)*t+s)+1;};
 const view=loop(ctx,()=>{
  const now=performance.now();let busy=false;
  for(const r of reels){
   if(r.spin){const p=clamp((now-r.t0)/r.dur,0,1);r.pos=r.from+(r.to-r.from)*back(p);if(p>=1){r.spin=false;r.pos=r.to;}busy=true;}
   r.cells.forEach((c,k)=>{const d=wrap(k-r.pos+n/2,n)-n/2,on=Math.abs(d)<2.2;
    if(on!==c.on){show(c.el,on);c.on=on;}if(!on)return;
    c.el.style.transform=`translateY(${(d*cell*.94).toFixed(1)}px) rotateX(${(-d*30).toFixed(1)}deg)`;
    c.el.style.opacity=(1-Math.min(1,Math.abs(d)/2.3)**2).toFixed(3);});
  }
  if(!busy&&pulled&&!result){result=reels.map(r=>its[middle(r).i]);machine.classList.add('win');
   ctx.caption((new Set(result).size<R?'A pair!  ':'')+result.map(label).join('   ·   '),result[1]);}
  return busy;
 });
 resize();ctx.caption('Pull the lever (or press Space)',null);
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 2. Prize wheel.
function wheel(root,ctx){
 root.classList.add('gv-wheelview');
 const its=ctx.items,n=its.length,step=TAU/n;
 const disc=h('div',{className:'gv-wheel'}),flap=h('div',{className:'gv-flap'}),spin=h('button',{type:'button',className:'gv-spin',textContent:'Spin'});
 disc.style.background=`conic-gradient(${its.map((_,k)=>`var(--gv-w${k%2}) ${(k*360/n).toFixed(2)}deg ${((k+1)*360/n).toFixed(2)}deg`).join(',')})`;
 const slotsEl=its.map(it=>{const s=h('div',{className:'gv-wslot'},img(it));disc.append(s);return s;});
 disc.append(h('div',{className:'gv-hub'}));root.append(disc,flap,spin);
 let W,H,cx,cy,r,ang=jitter(9)*TAU,vel=0,grab=null,top=-1,flapA=0,spun=false;
 function resize(){({W,H}=ctx.size());r=W<600?Math.min(H*.86,W):Math.min(H*.86,W*.48);cx=W/2;cy=62+r;
  const t=Math.min(TAU*r*.84/n*1.1,130);
  Object.assign(disc.style,{width:2*r+'px',height:2*r+'px',left:cx-r+'px',top:cy-r+'px'});
  slotsEl.forEach((s,k)=>{Object.assign(s.style,{width:t+'px',height:t+'px',margin:-t/2+'px 0 0 '+(-t/2)+'px',transform:`rotate(${((k+.5)*360/n).toFixed(2)}deg) translateY(${(-r*.84).toFixed(1)}px)`});});
  flap.style.left=cx+'px';view.wake();}
 const theta=(x,y)=>Math.atan2(x-cx,-(y-cy));
 disc.addEventListener('pointerdown',e=>{const [x,y]=pos(root,e);grab={last:theta(x,y),t:performance.now(),moved:0,id:e.pointerId};vel=0;});
 disc.addEventListener('pointermove',e=>{if(!grab||e.pointerId!==grab.id)return;const [x,y]=pos(root,e),th=theta(x,y);let d=th-grab.last;d=wrap(d+Math.PI,TAU)-Math.PI;
  const now=performance.now(),dt=Math.max(1,now-grab.t)/1000;grab.last=th;grab.t=now;grab.moved+=Math.abs(d);
  if(grab.moved>.03){try{disc.setPointerCapture(e.pointerId);}catch{}ang+=d;vel=vel*.5+d/dt*.5;view.wake();}});
 const up=e=>{if(!grab)return;const g=grab;grab=null;if(g.moved<=.03&&e.type==='pointerup'){const s=e.target.closest('.gv-wslot');const k=slotsEl.indexOf(s);if(k>=0)ctx.open(its[k]);}else{spun=true;view.wake();}};
 disc.addEventListener('pointerup',up);disc.addEventListener('pointercancel',up);
 spin.onclick=()=>{spun=true;if(ctx.reduced()){ang=Math.random()*TAU;vel=0;}else vel=7+Math.random()*6;view.wake();};
 root.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();spin.click();}else if(e.key==='Enter'&&top>=0)ctx.open(its[top]);});
 const view=loop(ctx,dt=>{
  if(!grab){ang+=vel*dt;vel*=Math.exp(-dt*.85);if(Math.abs(vel)<.05)vel=0;}
  const k=Math.floor(wrap(-ang,TAU)/step);
  if(k!==top){if(top>=0&&(vel||grab))flapA=-Math.sign(vel||1)*24;slotsEl[top]?.classList.remove('top');top=k;slotsEl[k].classList.add('top');}
  flapA=ease(flapA,0,1-Math.exp(-dt*14));
  disc.style.transform=`rotate(${ang.toFixed(4)}rad)`;flap.style.transform=`translateX(-50%) rotate(${flapA.toFixed(1)}deg)`;
  const still=!vel&&!grab;disc.classList.toggle('stopped',still&&spun);
  ctx.caption(still&&spun?`The wheel picks  ${label(its[top])}`:label(its[top]),its[top]);
  return !still||Math.abs(flapA)>.2;
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 3. Vending machine.
function vending(root,ctx){
 root.classList.add('gv-vendview');
 const its=ctx.items,n=its.length,L='ABCDEFGHIJ';
 const glass=h('div',{className:'gv-glass'}),screen=h('output',{className:'gv-screen',textContent:'CODE'}),keys=h('div',{className:'gv-keys'}),
  tray=h('div',{className:'gv-tray'},h('span',{textContent:'PUSH'})),panel=h('div',{className:'gv-panel'},screen,keys),body=h('div',{className:'gv-vend'},glass,panel,tray);
 root.append(body);
 const slots=its.map((it,i)=>{const el=h('button',{type:'button',className:'gv-vslot',ariaLabel:nameOf(it,i)},img(it),h('span',{className:'gv-coil'}),h('b'));glass.append(el);el.onclick=()=>vend(i);return el;});
 let cols=10,typed='',busy=false,fall=null,prize=null;
 const code=i=>`${L[Math.floor(i/cols)]}${i%cols+1}`;
 function resize(){const {W,H}=ctx.size(),phone=W<600;cols=phone?9:10;const rows=Math.ceil(n/cols);
  body.classList.toggle('phone',phone);glass.style.gridTemplateColumns=`repeat(${cols},1fr)`;
  const gw=phone?W-28:Math.min(W*.66,(H-150)/rows*cols*1.05),cellH=Math.min(gw/cols*(phone?1.25:1.05),(H-(phone?118:140))/rows);
  glass.style.width=gw+'px';glass.style.setProperty('--row',cellH+'px');
  slots.forEach((s,i)=>s.querySelector('b').textContent=code(i));
  keys.replaceChildren(...[...L.slice(0,rows)].map(c=>key(c)),...Array.from({length:Math.min(cols,9)},(_,k)=>key(String(k+1))),...(cols>9?[key('0')]:[]),key('CLR'));}
 const key=c=>h('button',{type:'button',textContent:c,onclick:()=>type(c)});
 function type(c){if(c==='CLR'){typed='';screen.textContent='CODE';return;}
  if(/[A-J]/.test(c)){typed=c;}else if(typed.length===1){const k=(c==='0'?10:+c)-1,row=L.indexOf(typed),i=row*cols+k;typed='';if(i>=0&&i<n&&k<cols){vend(i);return;}screen.textContent='SOLD OUT';return;}
  screen.textContent=typed||'CODE';}
 root.addEventListener('keydown',e=>{const c=e.key.toUpperCase();if(/^[A-J0-9]$/.test(c)){e.preventDefault();type(c);}else if(e.key==='Backspace')type('CLR');else if(e.key==='Enter'&&prize!=null)ctx.open(its[prize]);});
 function vend(i){if(busy)return;busy=true;screen.textContent=code(i);const s=slots[i];s.classList.add('turn');prize=null;tray.querySelector('.gv-won')?.remove();
  ctx.caption(`${code(i)}  ·  ${label(its[i])}`,its[i]);
  setTimeout(()=>{const a=s.getBoundingClientRect(),R=root.getBoundingClientRect(),t=tray.getBoundingClientRect(),pic=s.querySelector('img');
   const el=h('div',{className:'gv-falling'},img(its[i]));root.append(el);pic.style.opacity=0;s.classList.remove('turn');
   fall={i,el,x:a.left-R.left+a.width*.1,y:a.top-R.top+a.height*.05,w:a.width*.8,vy:0,rot:0,floor:t.top-R.top+t.height*.5-a.width*.4,bounced:0,src:pic};
   el.style.width=el.style.height=fall.w+'px';view.wake();},ctx.reduced()?0:700);}
 const view=loop(ctx,dt=>{
  if(!fall)return false;
  fall.vy+=2600*dt;fall.y+=fall.vy*dt;fall.rot+=fall.vy*dt*.02;
  if(fall.y>=fall.floor){fall.y=fall.floor;if(fall.bounced<1&&fall.vy>300){fall.vy*=-.28;fall.bounced++;}else{
   const f=fall;fall=null;f.el.remove();busy=false;prize=f.i;screen.textContent='TAKE IT';
   const won=h('button',{type:'button',className:'gv-won',ariaLabel:`Open ${nameOf(its[f.i],f.i)}`},img(its[f.i]),h('span',{textContent:'Open ↗'}));won.onclick=()=>ctx.open(its[f.i]);tray.append(won);
   setTimeout(()=>{f.src.style.opacity='';},2500);return false;}}
  fall.el.style.transform=`translate3d(${fall.x.toFixed(1)}px,${fall.y.toFixed(1)}px,0) rotate(${(Math.sin(fall.rot)*14).toFixed(1)}deg)`;
  return true;
 });
 resize();ctx.caption('Key in a code, or tap a garment',null);
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 4. Polaroids on a table.
function table(root,ctx){
 root.classList.add('gv-table');
 const its=ctx.items,n=its.length;
 const bar=h('div',{className:'gv-bar'});root.append(bar);
 const cards=its.map((it,i)=>{const el=h('div',{className:'gv-polaroid'},img(it),h('b',{textContent:it.name?it.name.replace(/\s+(Tee|Shirt|Hoodie|Crewneck|Longsleeve)$/i,''):'archive'}));root.append(el);
  return{it,el,i,x:0,y:0,rot:0,vx:0,vy:0,vr:0,z:i,goal:null};});
 let W,H,cw=110,ch=130,topZ=n,drag=null,picked=null;
 const tool=(t,f)=>h('button',{type:'button',textContent:t,onclick:e=>{e.stopPropagation();f();view.wake();}});
 bar.append(tool('Throw',scatter),tool('Pile',pile),tool('Lay out',lay));
 function resize(){({W,H}=ctx.size());cw=clamp(Math.sqrt(W*(H-40)/n)*1.08,58,150);ch=cw*1.2;
  cards.forEach(c=>Object.assign(c.el.style,{width:cw+'px',height:ch+'px',padding:`${(cw*.06).toFixed(1)}px ${(cw*.06).toFixed(1)}px 0`}));if(!cards[0].x)scatter(true);view.wake();}
 function scatter(first){const rand=first?seeded(77):Math.random;cards.forEach(c=>{const x=cw*.6+rand()*(W-cw*1.2),y=ch*.6+rand()*(H-50-ch*1.2);
  if(first||ctx.reduced()){c.x=x;c.y=y;c.rot=(rand()-.5)*40;c.goal=null;}else{c.goal=null;c.vx=(x-c.x)*2.6;c.vy=(y-c.y)*2.6;c.vr=(rand()-.5)*300;}});}
 function pile(){cards.forEach((c,k)=>{c.goal=[W/2+(jitter(k)-.5)*cw*.5,(H-40)/2+(jitter(k+50)-.5)*ch*.4,(jitter(k+9)-.5)*30];});}
 function lay(){const cols=Math.ceil(Math.sqrt(n*W/(H-50)*ch/cw)),rows=Math.ceil(n/cols),gx=W/cols,gy=(H-50)/rows,s=Math.min(gx/cw,gy/ch)*.92;
  cards.forEach((c,k)=>{c.goal=[gx*(k%cols+.5),gy*(Math.floor(k/cols)+.5)+6,0];c.z=k;});if(s<1)root.style.setProperty('--gv-s',s);}
 root.addEventListener('pointerdown',e=>{const el=e.target.closest('.gv-polaroid');const c=cards.find(c=>c.el===el);if(!c)return;
  const [x,y]=pos(root,e);drag={c,ox:x-c.x,oy:y-c.y,lx:x,ly:y,t:performance.now(),moved:false,id:e.pointerId};c.z=++topZ;c.goal=null;c.vx=c.vy=0;root.style.setProperty('--gv-s',1);view.wake();});
 root.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const [x,y]=pos(root,e);
  if(!drag.moved&&Math.hypot(x-drag.ox-drag.c.x,y-drag.oy-drag.c.y)>6){drag.moved=true;try{root.setPointerCapture(e.pointerId);}catch{}}
  if(!drag.moved)return;const c=drag.c,now=performance.now(),dt=Math.max(1,now-drag.t)/1000;
  c.vx=c.vx*.5+(x-drag.lx)/dt*.5;c.vy=c.vy*.5+(y-drag.ly)/dt*.5;c.x=x-drag.ox;c.y=y-drag.oy;c.rot+=(x-drag.lx)*.12;drag.lx=x;drag.ly=y;drag.t=now;view.wake();});
 const up=e=>{if(!drag)return;const d=drag;drag=null;if(!d.moved&&e.type==='pointerup'){if(picked===d.c)ctx.open(d.c.it);else{picked=d.c;}}else picked=d.c;
  ctx.caption(label(picked.it)+(picked===d.c&&!d.moved?'  ·  tap again to open':''),picked.it);d.c.vr=d.c.vx*.15;view.wake();};
 root.addEventListener('pointerup',up);root.addEventListener('pointercancel',up);
 root.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();scatter();view.wake();}else if(e.key==='Enter'&&picked)ctx.open(picked.it);});
 const view=loop(ctx,dt=>{let moving=!!drag;
  for(const c of cards){
   if(drag?.c!==c){
    if(c.goal){const k=1-Math.exp(-dt*(ctx.reduced()?60:7));c.x=ease(c.x,c.goal[0],k);c.y=ease(c.y,c.goal[1],k);c.rot=ease(c.rot,c.goal[2],k);
     if(Math.abs(c.x-c.goal[0])+Math.abs(c.y-c.goal[1])>.5)moving=true;}
    else{c.x+=c.vx*dt;c.y+=c.vy*dt;c.rot+=c.vr*dt;const f=Math.exp(-dt*3.2);c.vx*=f;c.vy*=f;c.vr*=Math.exp(-dt*4);
     if(c.x<cw*.4){c.x=cw*.4;c.vx=Math.abs(c.vx)*.5;}if(c.x>W-cw*.4){c.x=W-cw*.4;c.vx=-Math.abs(c.vx)*.5;}
     if(c.y<ch*.4){c.y=ch*.4;c.vy=Math.abs(c.vy)*.5;}if(c.y>H-40-ch*.3){c.y=H-40-ch*.3;c.vy=-Math.abs(c.vy)*.5;}
     if(Math.abs(c.vx)+Math.abs(c.vy)+Math.abs(c.vr)>4)moving=true;}}
   const lift=drag?.c===c&&drag.moved;
   c.el.style.transform=`translate3d(${(c.x-cw/2).toFixed(1)}px,${(c.y-ch/2).toFixed(1)}px,0) rotate(${c.rot.toFixed(1)}deg) scale(${lift?1.08:'var(--gv-s,1)'})`;
   c.el.style.zIndex=String(c.z);c.el.classList.toggle('lift',lift);c.el.classList.toggle('picked',picked===c);
  }
  return moving;});
 resize();ctx.caption('Drag and throw them; tap one, tap again to open',null);
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 5. Tumble dryer.
function dryer(root,ctx){
 root.classList.add('gv-dryerview');
 const its=ctx.items,n=its.length,SPEEDS=[['Off',0],['Low',1.5],['High',2.6]];
 const drum=h('div',{className:'gv-drum'}),door=h('div',{className:'gv-door'},drum,h('div',{className:'gv-pane'}));
 const dial=h('button',{type:'button',className:'gv-dial',ariaLabel:'Drum speed'},h('i')),dialLabel=h('span',{className:'gv-dlabel'});
 const body=h('div',{className:'gv-dryer'},h('div',{className:'gv-dtop'},h('span',{className:'gv-brand',textContent:'BREAK THY RULE · WASH & TUMBLE'}),dial,dialLabel),door);
 root.append(body);
 let speed=ctx.reduced()?0:1,R=200,turn=0,pointer=null,hover=null,stir=null;
 const balls=its.map((it,i)=>{const el=h('div',{className:'gv-sock'},img(it));drum.append(el);return{it,i,el,x:0,y:0,vx:0,vy:0,r:10,rot:jitter(i)*360,w:0};});
 const lifters=[0,1,2].map(()=>{const l=h('i',{className:'gv-lifter'});drum.append(l);return l;});
 const om=()=>SPEEDS[speed][1];
 const sim=physics(balls,(b)=>{const d=Math.hypot(b.x,b.y),lim=R-b.r;if(d<=lim)return;const nx=b.x/d,ny=b.y/d;b.x=nx*lim;b.y=ny*lim;
  const vn=b.vx*nx+b.vy*ny;if(vn>0){b.vx-=vn*nx*1.25;b.vy-=vn*ny*1.25;}
  const tx=-ny,ty=nx,vt=b.vx*tx+b.vy*ty,want=om()*R,dv=(want-vt)*.3;b.vx+=dv*tx;b.vy+=dv*ty;b.w+=(want-vt)/b.r*.05;},{g:1500,rest:.15});
 function setSpeed(k){speed=k;dialLabel.textContent=SPEEDS[k][0];dial.style.setProperty('--a',(k*70-70)+'deg');view.wake();}
 dial.onclick=()=>setSpeed((speed+1)%SPEEDS.length);
 function resize(){const {W,H}=ctx.size();R=Math.min(W*(W<600?.42:.3),(H-130)*.5);
  door.style.width=door.style.height=2*R+'px';const r=R*Math.sqrt(.4/n);
  balls.forEach((b,k)=>{b.r=r;b.el.style.width=b.el.style.height=r*2.5+'px';if(!b.x&&!b.y){const a=jitter(k)*Math.PI,q=R*(.35+.55*jitter(k+7));b.x=Math.cos(a)*q;b.y=Math.sin(a)*q;}});
  view.wake();}
 drum.addEventListener('pointermove',e=>{const r=drum.getBoundingClientRect(),x=e.clientX-r.left-R,y=e.clientY-r.top-R;
  if(pointer&&e.buttons){stir=[x,y,x-pointer[0],y-pointer[1]];}pointer=[x,y];view.wake();});
 drum.addEventListener('pointerleave',()=>{pointer=null;hover=null;});
 press(drum,{tap:()=>{if(hover)ctx.open(hover.it);}});
 root.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();setSpeed((speed+1)%SPEEDS.length);}else if(e.key==='Enter'&&hover)ctx.open(hover.it);});
 const view=loop(ctx,(dt)=>{
  turn+=om()*dt;
  if(stir){const [x,y,dx,dy]=stir;for(const b of balls)if(Math.hypot(b.x-x,b.y-y)<b.r*3){b.vx+=dx*40;b.vy+=dy*40;}stir=null;}
  sim(dt,om()>2?4:3);
  // Lifters ride the drum and kick what is on them.
  lifters.forEach((l,k)=>{const a=turn+k*TAU/3;l.style.transform=`translate(${R}px,${R}px) rotate(${a}rad) translateY(${-R}px)`;
   const lx=Math.sin(a)*(R-8),ly=-Math.cos(a)*(R-8);for(const b of balls){if(Math.hypot(b.x-lx,b.y-ly)<b.r+10){const tx=Math.cos(a),ty=Math.sin(a);b.vx+=tx*om()*R*.08;b.vy+=ty*om()*R*.08;}}});
  hover=null;if(pointer){let best=1e9;for(const b of balls){const d=Math.hypot(b.x-pointer[0],b.y-pointer[1]);if(d<b.r*1.3&&d<best){best=d;hover=b;}}}
  let moving=om()>0||!!stir;
  for(const b of balls){const s=b.r*2.5;b.el.style.transform=`translate3d(${(b.x+R-s/2).toFixed(1)}px,${(b.y+R-s/2).toFixed(1)}px,0) rotate(${b.rot.toFixed(1)}deg)${b===hover?' scale(1.5)':''}`;
   b.el.style.zIndex=b===hover?'5':'';if(Math.abs(b.vx)+Math.abs(b.vy)>6)moving=true;}
  ctx.caption(hover?label(hover.it):`Drum: ${SPEEDS[speed][0]}  ·  point at a garment, tap to open`,hover?.it);
  return moving||!!pointer;
 });
 setSpeed(speed);resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 6. Orbit.
function orbit(root,ctx){
 root.classList.add('gv-orbit');
 const its=ctx.items,n=its.length,RINGS=[.3,.52,.76,1],sum=RINGS.reduce((a,b)=>a+b,0);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('gv-paths');
 const paths=RINGS.map(()=>{const e=document.createElementNS(svg.namespaceURI,'ellipse');svg.append(e);return e;});
 const sunImg=h('img',{alt:''}),sun=h('button',{type:'button',className:'gv-sun',ariaLabel:'Open the garment in the middle'},sunImg);
 root.append(svg,sun);
 const order=[...its.keys()].sort((a,b)=>(its[a].chroma??0)-(its[b].chroma??0));
 let counts=RINGS.map(w=>Math.round(n*w/sum));counts[3]+=n-counts.reduce((a,b)=>a+b,0);
 const planets=[];let at=0;
 RINGS.forEach((w,ring)=>{for(let k=0;k<counts[ring];k++){const i=order[at++],el=h('button',{type:'button',className:'gv-planet',ariaLabel:nameOf(its[i],i)},img(its[i]));
  root.append(el);el.onclick=()=>ctx.open(its[i]);planets.push({i,el,ring,ph:k/counts[ring]*TAU+ring*.7,grow:1});}});
 let W,H,A=300,tilt=.34,clock=0,scale=1,focus=null,size=50,drag=null,sunFor=-1;
 function resize(){({W,H}=ctx.size());view.wake();}
 planets.forEach(p=>{p.el.addEventListener('pointerenter',()=>{focus=p;view.wake();});p.el.addEventListener('pointerleave',()=>{if(focus===p)focus=null;view.wake();});
  p.el.addEventListener('focus',()=>{focus=p;view.wake();});p.el.addEventListener('blur',()=>{if(focus===p)focus=null;});});
 sun.onclick=()=>{if(sunFor>=0)ctx.open(its[sunFor]);};
 root.addEventListener('pointerdown',e=>{if(e.target.closest('.gv-planet,.gv-sun'))return;drag={x:e.clientX,y:e.clientY,tilt,clock};});
 root.addEventListener('pointermove',e=>{if(!drag)return;tilt=clamp(drag.tilt+(e.clientY-drag.y)/400,.12,.9);clock=drag.clock-(e.clientX-drag.x)/150;view.wake();});
 addEventListener('pointerup',()=>{drag=null;});
 const view=loop(ctx,(dt,t)=>{
  scale=ease(scale,focus||ctx.reduced()?0:1,1-Math.exp(-dt*6));clock+=dt*scale*.35;
  const cx=W/2,cy=(H-34)/2;A=Math.min(W*.46,(H-70)/2/tilt*.9,W);size=clamp(A*.16,34,84);
  RINGS.forEach((w,k)=>{const e=paths[k];e.setAttribute('cx',cx);e.setAttribute('cy',cy);e.setAttribute('rx',A*w);e.setAttribute('ry',A*w*tilt);});
  let front=null;
  for(const p of planets){const a=A*RINGS[p.ring],th=p.ph+clock*Math.pow(1/RINGS[p.ring],1.5)*(p.ring%2?-1:1),depth=(Math.sin(th)+1)/2;
   const x=cx+a*Math.cos(th),y=cy+a*tilt*Math.sin(th);p.grow=ease(p.grow,p===focus?1.7:1,1-Math.exp(-dt*12));
   const s=size*(.62+.5*depth)*p.grow;
   p.el.style.transform=`translate3d(${(x-s/2).toFixed(1)}px,${(y-s/2).toFixed(1)}px,0)`;p.el.style.width=p.el.style.height=s.toFixed(1)+'px';
   p.el.style.zIndex=String(p===focus?300:Math.round(depth*200));p.el.style.opacity=(.45+.55*depth).toFixed(2);
   if(p.ring===0&&(!front||depth>front.d))front={p,d:depth};}
  const sunS=size*1.9;Object.assign(sun.style,{width:sunS+'px',height:sunS+'px',left:cx-sunS/2+'px',top:cy-sunS/2+'px'});
  const pick=(focus||front?.p);if(pick&&pick.i!==sunFor){sunFor=pick.i;sunImg.src=its[pick.i].thumb;}
  ctx.caption(focus?label(its[focus.i]):'Point at a garment to stop time  ·  drag to tilt',focus?its[focus.i]:null);
  return !ctx.reduced()||!!drag||Math.abs(scale)>.01;
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 7. Dry cleaner's conveyor.
function cleaner(root,ctx){
 root.classList.add('gv-cleaner');
 const its=ctx.items,n=its.length,step=TAU/n;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('gv-paths');const rail=document.createElementNS(svg.namespaceURI,'ellipse');svg.append(rail);
 const input=h('input',{type:'number',min:1,max:n,placeholder:'No.',ariaLabel:'Ticket number',inputMode:'numeric'});
 const call=h('button',{type:'submit',textContent:'Call'}),prev=h('button',{type:'button',textContent:'‹',ariaLabel:'Previous ticket'}),next=h('button',{type:'button',textContent:'›',ariaLabel:'Next ticket'});
 const counter=h('form',{className:'gv-counter'},h('span',{textContent:'Ticket'}),input,call,prev,next);
 root.append(svg,counter);
 const coats=its.map((it,i)=>{const el=h('div',{className:'gv-coat'},h('span',{className:'gv-hanger'}),img(it),h('em',{className:'gv-ticket',textContent:String(i+1)}));root.append(el);return{it,i,el};});
 let W,H,a=300,b=40,cy=100,gs=120,belt=0,goal=null,vel=0,quiet=0,drag=null;
 const front=()=>wrap(Math.round(belt/step),n);
 function bring(i){i=wrap(i,n);let d=i*step-belt;d=wrap(d+Math.PI,TAU)-Math.PI;goal=belt+d;quiet=performance.now();view.wake();}
 counter.onsubmit=e=>{e.preventDefault();const v=+input.value;if(v>=1&&v<=n)bring(v-1);input.select();};
 prev.onclick=()=>bring(front()-1);next.onclick=()=>bring(front()+1);
 function resize(){({W,H}=ctx.size());const phone=W<600;a=W*(phone?.36:.38);b=Math.min(H*.09,a*.2);cy=Math.max(70,H*.2);gs=Math.min(H*(phone?.4:.5),W*(phone?.36:.2));
  rail.setAttribute('cx',W/2);rail.setAttribute('cy',cy);rail.setAttribute('rx',a);rail.setAttribute('ry',b);coats.forEach(c=>{c.el.style.width=gs+'px';c.el.style.height=gs*1.25+'px';});view.wake();}
 root.addEventListener('pointerdown',e=>{if(e.target.closest('.gv-counter'))return;drag={x:e.clientX,belt,moved:false,t:e.target.closest('.gv-coat')};});
 root.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>6)drag.moved=true;if(drag.moved){goal=null;belt=drag.belt-dx/a;quiet=performance.now();view.wake();}});
 root.addEventListener('pointerup',()=>{const d=drag;drag=null;if(!d)return;if(d.moved){bring(front());return;}
  const c=coats.find(c=>c.el===d.t);if(!c)return;if(c.i===front()&&goal==null)ctx.open(c.it);else bring(c.i);});
 root.addEventListener('keydown',e=>{if(e.target===input)return;if(e.key==='ArrowLeft'){e.preventDefault();bring(front()-1);}else if(e.key==='ArrowRight'){e.preventDefault();bring(front()+1);}else if(e.key==='Enter'){e.preventDefault();ctx.open(its[front()]);}});
 const view=loop(ctx,(dt,t)=>{
  const idle=performance.now()-quiet>4000&&!ctx.reduced()&&!drag;
  if(goal!=null){const d=goal-belt,want=clamp(d*4,-2.4,2.4);vel=ease(vel,want,1-Math.exp(-dt*6));belt+=vel*dt;if(Math.abs(d)<.0015){belt=goal;goal=null;vel=0;}}
  else if(idle)belt+=.05*dt;
  for(const c of coats){const th=c.i*step-belt,z=Math.cos(th),x=W/2+a*Math.sin(th),y=cy+b*z,s=.42+.58*((z+1)/2)**1.4;
   const face=Math.abs(wrap(th+Math.PI,TAU)-Math.PI)<step*.6;
   c.el.style.transform=`translate3d(${(x-gs/2).toFixed(1)}px,${(y-gs*.05).toFixed(1)}px,0) scale(${s.toFixed(3)}) perspective(${gs*5}px) rotateY(${(-th*180/Math.PI*.55).toFixed(1)}deg)`;
   c.el.style.zIndex=String(Math.round((z+1)*100));c.el.classList.toggle('on',face);c.el.style.filter=`brightness(${(.45+.55*(z+1)/2).toFixed(2)})`;}
  const f=front();ctx.caption(`Ticket ${f+1}  ·  ${label(its[f])}`,its[f]);
  return goal!=null||idle||!!drag;
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 8. Index.
function index(root,ctx){
 root.classList.add('gv-indexview');
 const its=ctx.items,n=its.length,touch=matchMedia('(hover: none)').matches;
 const list=h('ol',{className:'gv-index'}),peek=h('div',{className:'gv-peek',ariaHidden:'true'}),pic=h('img',{alt:''});peek.append(pic);root.append(list,peek);
 let archive=0;
 const rows=its.map((it,i)=>{const nm=it.name||`Archive piece ${++archive}`;
  const el=h('li',{},h('button',{type:'button',className:'gv-row'},h('span',{className:'gv-no',textContent:String(i+1).padStart(2,'0')}),h('span',{className:'gv-nm',textContent:nm}),h('span',{className:'gv-pr',textContent:it.price||'—'})));
  list.append(el);return{it,i,el,btn:el.firstChild};});
 let on=null,px=0,py=0,x=0,y=0,vx=0,W,H;
 function resize(){({W,H}=ctx.size());const cols=W>1000?3:2,per=Math.ceil(n/cols),rowH=(H-56)/per;
  list.style.gridTemplateRows=`repeat(${per},${rowH.toFixed(1)}px)`;list.style.setProperty('--fs',clamp(rowH*.56,10,30).toFixed(1)+'px');
  peek.style.setProperty('--pk',Math.min(H*.55,W*.32,340)+'px');}
 const set=r=>{if(on===r)return;on?.el.classList.remove('on');on=r;root.classList.toggle('peeking',!!r);if(r){r.el.classList.add('on');pic.src=r.it.thumb;ctx.caption(label(r.it),r.it);}};
 rows.forEach(r=>{r.btn.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')set(r);});r.btn.addEventListener('focus',()=>{set(r);const b=r.btn.getBoundingClientRect(),R=root.getBoundingClientRect();px=b.left-R.left+b.width*.7;py=b.top-R.top;view.wake();});
  r.btn.onclick=()=>{if(touch&&on!==r){set(r);px=W/2;py=H*.4;view.wake();return;}ctx.open(r.it);};});
 root.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;[px,py]=pos(root,e);if(!e.target.closest('.gv-row'))set(null);view.wake();});
 root.addEventListener('pointerleave',()=>{if(!touch)set(null);});
 const view=loop(ctx,dt=>{const k=1-Math.exp(-dt*(ctx.reduced()?60:9)),nx=ease(x,px,k);vx=(nx-x)/Math.max(dt,1e-3);x=nx;y=ease(y,py,k);
  const s=parseFloat(peek.style.getPropertyValue('--pk'))||300,left=x+40+s>W?x-40-s:x+40;
  peek.style.transform=`translate3d(${left.toFixed(1)}px,${clamp(y-s*.5,0,H-s-30).toFixed(1)}px,0) rotate(${clamp(vx*.012,-12,12).toFixed(2)}deg)`;
  return Math.abs(px-x)+Math.abs(py-y)>.5;});
 resize();ctx.caption(touch?'Tap a name to see it, tap again to open':'Point at a name',null);
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 9. Claw machine.
function claw(root,ctx){
 root.classList.add('gv-clawview');
 const its=ctx.items,n=its.length;
 const box=h('div',{className:'gv-cab'}),chute=h('div',{className:'gv-chute'},h('span',{textContent:'PRIZE'})),gantry=h('div',{className:'gv-gantry'});
 const cable=h('i',{className:'gv-cable'}),head=h('div',{className:'gv-claw'},h('i',{className:'gv-prong l'}),h('i',{className:'gv-prong r'}));
 const drop=h('button',{type:'button',className:'gv-drop',textContent:'Drop'}),prize=h('div',{className:'gv-prize',hidden:true});
 box.append(chute,gantry,cable,head);root.append(box,drop,prize);
 let BW=600,BH=400,cw=100,wallTop=0,clawX=300,aimX=300,depth=0,grip=0,phase='idle',held=null,slipAt=-1,timer=0,won=null;
 const balls=its.map((it,i)=>{const el=h('div',{className:'gv-plush'},img(it));box.append(el);return{it,i,el,x:0,y:0,vx:0,vy:0,r:20,rot:(jitter(i)-.5)*60,w:0,held:false};});
 const walls=b=>{const r=b.r;if(b.x<r){b.x=r;b.vx=Math.abs(b.vx)*.3;}if(b.x>BW-r){b.x=BW-r;b.vx=-Math.abs(b.vx)*.3;}
  if(b.y>BH-r){b.y=BH-r;b.vy=-Math.abs(b.vy)*.2;b.vx*=.9;b.w*=.9;}
  if(b.y+r>wallTop&&Math.abs(b.x-cw)<r){if(b.y>wallTop){b.x=b.x<cw?cw-r:cw+r;b.vx*=-.3;}else{const d=Math.hypot(b.x-cw,b.y-wallTop);if(d<r){const nx=(b.x-cw)/d,ny=(b.y-wallTop)/d;b.x=cw+nx*r;b.y=wallTop+ny*r;}}}};
 const sim=physics(balls,walls,{g:1700,rest:.1});
 const tipY=()=>26+depth+34;
 function resize(){const {W,H}=ctx.size();BW=Math.min(W-(W<600?24:200),900);BH=H-(W<600?110:70);cw=BW*.2;wallTop=BH*.6;
  Object.assign(box.style,{width:BW+'px',height:BH+'px'});chute.style.width=cw+'px';chute.style.top=wallTop+'px';
  const r=Math.sqrt((BW-cw)*BH*.36/n/Math.PI);
  balls.forEach((b,k)=>{b.r=r;b.el.style.width=b.el.style.height=r*2.3+'px';if(!b.x){b.x=cw+r+jitter(k)*(BW-cw-2*r);b.y=BH-r-jitter(k+30)*BH*.6;}});
  if(!balls.settled){for(let k=0;k<160;k++)sim(1/60,2);balls.settled=true;}
  clawX=aimX=clamp(clawX,cw*.5,BW-30);view.wake();}
 const local=e=>{const r=box.getBoundingClientRect();return e.clientX-r.left;};
 box.addEventListener('pointermove',e=>{if(phase==='idle'){aimX=clamp(local(e),cw*.5,BW-30);view.wake();}});
 box.addEventListener('click',e=>{if(phase==='idle'){aimX=clamp(local(e),cw*.5,BW-30);go();}});
 drop.onclick=()=>go();
 function go(){if(phase!=='idle')return;phase='down';prize.hidden=true;ctx.caption('…',null);view.wake();}
 root.addEventListener('keydown',e=>{if(phase!=='idle')return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();aimX=clamp(aimX+(e.key==='ArrowLeft'?-40:40),cw*.5,BW-30);view.wake();}else if(e.key===' '||e.key==='Enter'){e.preventDefault();go();}});
 function award(b){won=b;b.el.style.visibility='hidden';prize.replaceChildren(img(b.it),h('b',{textContent:label(b.it)}),
  h('button',{type:'button',textContent:'Open it ↗',onclick:()=>ctx.open(b.it)}),h('button',{type:'button',textContent:'Play again',onclick:again}));prize.hidden=false;ctx.caption(`You won  ${label(b.it)}`,b.it);}
 function again(){if(won){won.x=cw+won.r+Math.random()*(BW-cw-2*won.r);won.y=-won.r;won.vx=won.vy=0;won.el.style.visibility='';won=null;}prize.hidden=true;phase='idle';ctx.caption('Move the claw, then drop it',null);view.wake();}
 const view=loop(ctx,(dt)=>{
  const fast=ctx.reduced()?4:1;
  if(phase==='idle'||phase==='carry'){const want=phase==='carry'?cw*.5:aimX;clawX=ease(clawX,want,1-Math.exp(-dt*(phase==='carry'?3:8)*fast));
   if(phase==='carry'&&Math.abs(clawX-want)<2){phase='open';timer=0;}}
  else if(phase==='down'){depth+=380*dt*fast;const under=balls.filter(b=>!b.held&&b!==won&&Math.abs(b.x-clawX)<b.r*.9).reduce((m,b)=>Math.min(m,b.y-b.r),BH);
   if(tipY()>=under-4||tipY()>=BH-6){phase='close';timer=0;}}
  else if(phase==='close'){grip=Math.min(1,grip+dt*3*fast);if(grip>=1){const tip=[clawX,tipY()];let best=null,bd=1e9;
    for(const b of balls){if(b===won)continue;const d=Math.hypot(b.x-tip[0],b.y-tip[1]);if(d<b.r*1.6&&d<bd){bd=d;best=b;}}
    held=best;if(held){held.held=true;slipAt=Math.random()<.3?Math.random()*.7:-1;}phase='up';}}
  else if(phase==='up'){depth=Math.max(0,depth-280*dt*fast);if(held&&slipAt>=0&&depth<(1-slipAt)*BH*.7){held.held=false;held.vy=-60;held=null;ctx.caption('So close…',null);}
   if(depth<=0)phase=held?'carry':'idle';if(phase==='idle'){grip=0;ctx.caption('Nothing. Try again',null);}}
  else if(phase==='open'){grip=Math.max(0,grip-dt*3);timer+=dt;if(held&&grip<.6){held.held=false;held.vx=0;held.vy=0;const b=held;held=null;setTimeout(()=>award(b),700);}
   if(grip<=0&&!held){phase='won';}}
  if(held){held.x=clawX;held.y=tipY()+held.r*.55;held.vx=held.vy=0;}
  sim(dt,2);
  cable.style.transform=`translateX(${clawX.toFixed(1)}px) scaleY(${(26+depth).toFixed(1)})`;
  head.style.transform=`translate3d(${clawX.toFixed(1)}px,${(26+depth).toFixed(1)}px,0)`;head.style.setProperty('--grip',grip.toFixed(3));
  let moving=phase!=='idle'&&phase!=='won';
  for(const b of balls){const s=b.r*2.3;b.el.style.transform=`translate3d(${(b.x-s/2).toFixed(1)}px,${(b.y-s/2).toFixed(1)}px,0) rotate(${b.rot.toFixed(1)}deg)`;if(Math.abs(b.vx)+Math.abs(b.vy)>5)moving=true;}
  return moving||Math.abs(clawX-aimX)>.5;
 });
 resize();ctx.caption('Move the claw, then drop it',null);
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 10. Tarot.
function tarot(root,ctx){
 root.classList.add('gv-tarot');
 const its=ctx.items,n=its.length,NAMES=['What you were','What you are','What you will wear'],ROMAN=['I','II','III'];
 const labels=NAMES.map(t=>{const l=h('div',{className:'gv-tlabel',textContent:t});root.append(l);return l;});
 const again=h('button',{type:'button',className:'gv-again',textContent:'Shuffle',hidden:true});root.append(again);
 const cards=Array.from({length:n},(_,k)=>{const face=h('div',{className:'gv-tface'}),el=h('button',{type:'button',className:'gv-tcard',ariaLabel:'Draw a card'},h('div',{className:'gv-tin'},h('div',{className:'gv-tback'}),face));
  root.append(el);return{k,el,face,x:0,y:0,rot:0,s:1,flip:0,lift:0,slot:-1,item:-1};});
 let W,H,fw=60,fh=96,sw=1,pile=shuffle(n),drawn=[],hover=null;
 function resize(){({W,H}=ctx.size());const phone=W<600;fw=phone?W*.12:Math.min(W*.07,72);fh=fw*1.62;sw=Math.min(W*(phone?.27:.16),(H*.52)/1.62)/fw;
  cards.forEach(c=>{c.el.style.width=fw+'px';c.el.style.height=fh+'px';});
  labels.forEach((l,k)=>{l.style.left=W*(.2+.3*k)+'px';l.style.top=Math.max(8,H*.32-fh*sw/2-30)+'px';});again.style.top=(H*.32+fh*sw/2+12)+'px';view.wake();}
 function home(c){const R=Math.max(W*.62,420),spread=2*Math.asin(Math.min(1,W*.44/R)),a=-spread/2+spread*c.k/(n-1),px=W/2,py=H-44-fh*.55+R;
  const lift=c.lift*fh*.35;return[px+(R+lift)*Math.sin(a),py-(R+lift)*Math.cos(a),a*180/Math.PI,1,0];}
 function draw(c){if(c.slot>=0)return;if(drawn.length>=3){c.el.animate?.([{transform:c.el.style.transform+' translateX(-4px)'},{transform:c.el.style.transform+' translateX(4px)'}],{duration:120,iterations:2});return;}
  c.slot=drawn.length;c.item=pile.pop();drawn.push(c);c.el.ariaLabel=`${NAMES[c.slot]}: ${nameOf(its[c.item],c.item)}`;
  c.face.replaceChildren(h('span',{textContent:ROMAN[c.slot]}),img(its[c.item]),h('b',{textContent:nameOf(its[c.item],c.item)}));
  ctx.caption(`${NAMES[c.slot]}  ·  ${label(its[c.item])}`,its[c.item]);if(drawn.length===3)again.hidden=false;view.wake();}
 again.onclick=()=>{drawn.forEach(c=>{c.slot=-1;c.item=-1;c.el.ariaLabel='Draw a card';});drawn=[];pile=shuffle(n);again.hidden=true;ctx.caption('Draw three cards',null);view.wake();};
 cards.forEach(c=>{c.el.onclick=()=>{if(c.slot>=0)ctx.open(its[c.item]);else draw(c);};
  c.el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hover=c;view.wake();}});c.el.addEventListener('pointerleave',()=>{if(hover===c)hover=null;view.wake();});});
 root.addEventListener('keydown',e=>{if(e.key===' '){e.preventDefault();const free=cards.filter(c=>c.slot<0);draw(free[Math.floor(Math.random()*free.length)]);}});
 const view=loop(ctx,dt=>{const k=1-Math.exp(-dt*(ctx.reduced()?60:8));let moving=false;
  for(const c of cards){c.lift=ease(c.lift,hover===c&&c.slot<0?1:0,k);
   const g=c.slot>=0?[W*(.2+.3*c.slot),H*.32,0,sw,(Math.hypot(c.x-W*(.2+.3*c.slot),c.y-H*.32)<40?180:0)]:home(c);
   c.x=ease(c.x||g[0],g[0],k);c.y=ease(c.y||g[1],g[1],k);c.rot=ease(c.rot,g[2],k);c.s=ease(c.s,g[3],k);c.flip=ease(c.flip,g[4],1-Math.exp(-dt*(ctx.reduced()?60:6)));
   c.el.style.transform=`translate3d(${(c.x-fw/2).toFixed(1)}px,${(c.y-fh/2).toFixed(1)}px,0) rotate(${c.rot.toFixed(2)}deg) scale(${c.s.toFixed(3)})`;
   c.el.firstChild.style.transform=`rotateY(${c.flip.toFixed(1)}deg)`;c.el.style.zIndex=String(c.slot>=0?500+c.slot:c.k+(hover===c?200:0));
   if(Math.abs(c.x-g[0])+Math.abs(c.y-g[1])+Math.abs(c.flip-g[4])+Math.abs(c.s-g[3])*50>.6)moving=true;}
  return moving;});
 resize();ctx.caption('Draw three cards',null);
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

export const VIEWS={slots,wheel,vending,table,dryer,orbit,cleaner,index,claw,tarot};
