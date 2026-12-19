// Other ways through the product page's garment wall, each its own interface over the same pieces
// (loaded by garment-wall-shape.mjs only when picked):
//  carousel  rings of garments turning in 3D; drag, flick or the arrow keys spin them, the front one is named
//  rack      a clothes rail seen edge-on; moving along it parts the garments and the one at the gap turns to face you
//  deck      a pile of cards; flick the top one away (or the arrows) to see the next, tap it to open it
//  sheet     a photographer's contact sheet; a loupe magnifies under the pointer, a pick is circled in grease pencil
// Each view is mount(root, ctx) -> {resize(), wake(), destroy()}; ctx has items, size(), visible(), reduced(),
// open(item) and caption(text). All of them run on one requestAnimationFrame loop that sleeps when nothing moves.
const h=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);for(const k of kids.flat())if(k!=null)e.append(k);return e;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const label=it=>[it.name||'From the archive',it.price].filter(Boolean).join(' · ');
const img=it=>h('img',{src:it.thumb,alt:'',draggable:false,decoding:'async',loading:'lazy',width:480,height:480});
const jitter=i=>{const s=Math.sin(i*78.233+1.7)*43758.5453;return s-Math.floor(s);};

function loop(ctx,fn){
 let id=0,last=0,alive=true;
 const tick=now=>{id=0;if(!alive)return;const dt=Math.min(.05,(now-(last||now))/1000);last=now;
  const more=fn(dt,now/1000);if(more&&ctx.visible()&&!document.hidden)id=requestAnimationFrame(tick);else last=0;};
 return{wake(){if(!id&&alive)id=requestAnimationFrame(tick);},stop(){alive=false;cancelAnimationFrame(id);}};
}
// A press that may turn into a drag: tap(e) when it barely moved, otherwise move(dx,dy,e) and end(vx,vy) (px/s).
function press(el,{down,move,end,tap}){
 let p=null;
 el.addEventListener('pointerdown',e=>{if(e.button)return;p={x:e.clientX,y:e.clientY,t:performance.now(),moved:false,vx:0,vy:0,lx:e.clientX,ly:e.clientY,id:e.pointerId};down?.(e);});
 el.addEventListener('pointermove',e=>{if(!p||e.pointerId!==p.id)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;
  if(!p.moved&&Math.hypot(dx,dy)>7){p.moved=true;try{el.setPointerCapture(e.pointerId);}catch{}}
  if(p.moved){const now=performance.now(),dt=Math.max(1,now-p.t);p.vx=p.vx*.6+(e.clientX-p.lx)/dt*400;p.vy=p.vy*.6+(e.clientY-p.ly)/dt*400;p.t=now;p.lx=e.clientX;p.ly=e.clientY;move?.(dx,dy,e);}});
 const up=e=>{if(!p||e.pointerId!==p.id)return;const q=p;p=null;if(q.moved)end?.(q.vx,q.vy,e);else if(e.type==='pointerup')tap?.(e);else end?.(0,0,e);};
 el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
 return{get active(){return!!p&&p.moved;}};
}

// Carousel: two or three rings (phones) of garments on the inside of a turning cylinder.
function carousel(root,ctx){
 root.classList.add('gv-carousel');
 const world=h('div',{className:'gv-world'});root.append(world);
 const cards=ctx.items.map((it,i)=>{const el=h('div',{className:'gv-card'},img(it));world.append(el);return{it,el,row:0,k:0,i};});
 let rows=2,per=25,iw=120,r=400,turn=0,vel=0,quiet=-1e9,hover=null,W=0,H=0,dragFrom=0;
 function resize(){
  ({W,H}=ctx.size());const phone=W<600;rows=phone?3:2;per=Math.ceil(cards.length/rows);
  iw=Math.min(phone?82:160,(H-40)/rows*.7,W/7);r=iw*per/(2*Math.PI)*1.12;
  root.style.perspective=Math.round(r*2.6)+'px';
  cards.forEach((c,i)=>{c.row=i%rows;c.k=Math.floor(i/rows);const y=(H-34)*(c.row+.5)/rows-iw/2;
   Object.assign(c.el.style,{width:iw+'px',height:iw+'px',left:(W/2-iw/2)+'px',top:y+'px'});});
  view.wake();
 }
 const step=()=>2*Math.PI/per,angle=c=>(c.row%2?-1:1)*turn+c.k*step()+(c.row%2)*step()/2;
 const front=row=>cards.filter(c=>c.row===row).reduce((best,c)=>Math.cos(angle(c))>Math.cos(angle(best))?c:best);
 const drag=press(root,{down:()=>{dragFrom=turn;vel=0;quiet=performance.now();},
  move:dx=>{turn=dragFrom-dx/r;quiet=performance.now();view.wake();},
  end:vx=>{vel=-vx/r;quiet=performance.now();view.wake();},
  tap:e=>{const c=cards.find(c=>c.el===e.target.closest('.gv-card'));if(c)ctx.open(c.it);}});
 root.addEventListener('pointerover',e=>{hover=cards.find(c=>c.el===e.target.closest?.('.gv-card'))||null;view.wake();});
 root.addEventListener('pointerleave',()=>{hover=null;view.wake();});
 root.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();turn+=e.deltaX/r;quiet=performance.now();view.wake();},{passive:false});
 root.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();vel+=(e.key==='ArrowRight'?1:-1)*step()*4.2;quiet=performance.now();view.wake();}
  else if(e.key==='Enter'){ctx.open((hover||front(0)).it);}});
 const view=loop(ctx,(dt,t)=>{
  const calm=ctx.reduced(),idle=performance.now()-quiet>3500;
  if(!drag.active){turn+=vel*dt;vel*=Math.exp(-dt*2.2);if(idle&&!calm&&!hover)vel+=(.09-vel)*Math.min(1,dt*.8);}
  for(const c of cards){const a=angle(c),cos=Math.cos(a),lit=(cos+1)/2;
   c.el.style.transform=`translateZ(${(-r).toFixed(1)}px) rotateY(${a.toFixed(4)}rad) translateZ(${r.toFixed(1)}px)${c===hover?' scale(1.12)':''}`;
   c.el.style.opacity=(.14+.86*lit**1.6).toFixed(3);c.el.style.zIndex=String(Math.round(lit*100));}
  const f=hover||front(0);ctx.caption(label(f.it),f.it);
  return drag.active||Math.abs(vel)>.002||(!calm&&!hover)||!idle;
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// Rack: garments on hangers along a rail, edge-on; where you point the rack parts and that one faces you.
function rack(root,ctx){
 root.classList.add('gv-rack');
 const rail=h('div',{className:'gv-rail'});root.append(rail);
 const n=ctx.items.length;
 const hangs=ctx.items.map((it,i)=>{const el=h('div',{className:'gv-hang'},h('span',{className:'gv-hanger'}),img(it));root.append(el);return{it,el,i,swing:0,sv:0};});
 let W=0,H=0,gw=180,span=0,pad=0,railY=0,A=10,fi=n/2,aim=n/2,pointerAt=null,lastFi=n/2,quiet=-1e9;
 function resize(){
  ({W,H}=ctx.size());pad=Math.max(16,W*.04);span=W-pad*2;
  railY=Math.max(26,H*.07);gw=Math.min(W<600?W*.44:340,(H-railY-48)/1.3,span/3);
  A=Math.max(3,(0.95*gw*n-span)/Math.max(30,span-1.85*gw));
  rail.style.top=railY+'px';
  hangs.forEach(p=>Object.assign(p.el.style,{width:gw+'px',height:gw*1.3+'px'}));
  view.wake();
 }
 const toIndex=x=>clamp((x-pad)/span*(n-1),0,n-1);
 root.addEventListener('pointermove',e=>{const r=root.getBoundingClientRect();pointerAt=e.clientX-r.left;quiet=performance.now();view.wake();});
 root.addEventListener('pointerleave',()=>{pointerAt=null;quiet=performance.now();view.wake();});
 root.addEventListener('click',()=>ctx.open(hangs[Math.round(fi)].it));
 root.addEventListener('keydown',e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();pointerAt=null;aim=clamp(Math.round(aim)+(e.key==='ArrowRight'?1:-1),0,n-1);quiet=performance.now()+1e9;view.wake();}
  else if(e.key==='Enter')ctx.open(hangs[Math.round(fi)].it);});
 const view=loop(ctx,(dt,t)=>{
  const calm=ctx.reduced(),idle=performance.now()-quiet>2500;
  if(pointerAt!=null)aim=toIndex(pointerAt);
  else if(idle&&!calm)aim=(n-1)*(.5+.46*Math.sin(t*.16));
  fi+=(aim-fi)*(calm?1:1-Math.exp(-dt*(pointerAt!=null?9:3)));
  const speed=(fi-lastFi)/Math.max(dt,1e-3);lastFi=fi;
  // Widths: everyone a sliver, the one at the gap (and a little its neighbours) a whole garment.
  const w=hangs.map(p=>1+A*Math.exp(-(((p.i-fi)/1.15)**2))),total=w.reduce((s,v)=>s+v,0);let run=0;
  for(const p of hangs){
   const x=pad+(run+w[p.i]/2)/total*span;run+=w[p.i];
   const d=p.i-fi,ang=clamp(d*58,-78,78);
   // The garments the gap passes get a push and swing on their hangers.
   if(!calm){p.sv+=(-speed*Math.exp(-d*d)*.9-p.swing*38-p.sv*5.5)*dt;p.swing+=p.sv*dt*60;p.swing=clamp(p.swing,-14,14);}else p.swing=0;
   p.el.style.transform=`translate3d(${(x-gw/2).toFixed(1)}px,${railY-gw*.06}px,0) perspective(${Math.round(gw*5)}px) rotateZ(${p.swing.toFixed(2)}deg) rotateY(${ang.toFixed(2)}deg)`;
   p.el.style.zIndex=String(200-Math.round(Math.abs(d)*3));
   p.el.classList.toggle('on',Math.abs(d)<.5);
  }
  ctx.caption(label(hangs[Math.round(fi)].it),hangs[Math.round(fi)].it);
  return Math.abs(aim-fi)>.002||hangs.some(p=>Math.abs(p.swing)>.05||Math.abs(p.sv)>.05)||(idle&&!calm);
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// Deck: a pile of garment cards; the top one is flung away to show the next and goes to the bottom.
function deck(root,ctx){
 root.classList.add('gv-deck');
 const n=ctx.items.length,order=ctx.items.map((_,i)=>i);
 const cards=ctx.items.map((it,i)=>{const el=h('div',{className:'gv-dcard'},img(it),h('b',{textContent:it.name||'From the archive'}),h('i',{textContent:it.price||'Archive'}));root.append(el);
  return{it,el,i,x:0,y:0,rot:0,s:1,op:0,tilt:(jitter(i)-.5)*12,fling:null};});
 const prev=h('button',{type:'button',className:'gv-nav gv-prev',ariaLabel:'Previous garment',textContent:'‹'}),next=h('button',{type:'button',className:'gv-nav gv-next',ariaLabel:'Next garment',textContent:'›'});
 root.append(prev,next);
 let W=0,H=0,cw=260,ch=330,drag={x:0,y:0},quiet=0;
 function resize(){({W,H}=ctx.size());cw=Math.min(W*.66,(H-70)/1.27,360);ch=cw*1.27;
  cards.forEach(c=>Object.assign(c.el.style,{width:cw+'px',height:ch+'px'}));view.wake();}
 const top=()=>cards[order[0]];
 function away(dir,vx=0,vy=0){const c=top();c.fling={x:dir*(W*.75+cw),y:vy*.25,rot:dir*28,until:performance.now()+360};order.push(order.shift());view.wake();}
 function back(){const c=cards[order.pop()];order.unshift(c.i);c.x=W*.75+cw;c.rot=24;c.op=1;view.wake();}
 prev.onclick=e=>{e.stopPropagation();back();};next.onclick=e=>{e.stopPropagation();away(-1);};
 const p=press(root,{move:(dx,dy)=>{drag={x:dx,y:dy};view.wake();},
  end:(vx,vy)=>{const fast=Math.abs(vx)>700;if(Math.abs(drag.x)>cw*.38||fast)away(Math.sign(drag.x||vx),vx,vy);drag={x:0,y:0};view.wake();},
  tap:e=>{if(e.target.closest('.gv-nav'))return;if(e.target.closest('.gv-dcard')===top().el)ctx.open(top().it);}});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();away(-1);}else if(e.key==='ArrowLeft'){e.preventDefault();back();}else if(e.key==='Enter')ctx.open(top().it);});
 const view=loop(ctx,dt=>{
  const calm=ctx.reduced(),k=calm?1:1-Math.exp(-dt*11),now=performance.now();let moving=false;
  order.forEach((idx,rank)=>{const c=cards[idx];let tx,ty,tr,ts,to;
   if(c.fling&&now<c.fling.until){tx=c.fling.x;ty=c.fling.y;tr=c.fling.rot;ts=1;to=1;}
   else{c.fling=null;const r=Math.min(rank,7);
    tx=rank===0&&p.active?drag.x:0;ty=(rank===0&&p.active?drag.y*.3:0)-r*5;tr=rank===0?(p.active?drag.x*.06:0):c.tilt*Math.min(1,r*.6);ts=1-r*.025;to=rank<7?1:0;}
   c.x+=(tx-c.x)*k;c.y+=(ty-c.y)*k;c.rot+=(tr-c.rot)*k;c.s+=(ts-c.s)*k;c.op+=(to-c.op)*k;
   c.el.style.transform=`translate3d(${(W/2-cw/2+c.x).toFixed(1)}px,${(H/2-ch/2-16+c.y).toFixed(1)}px,0) rotate(${c.rot.toFixed(2)}deg) scale(${c.s.toFixed(3)})`;
   c.el.style.opacity=c.op.toFixed(3);c.el.style.zIndex=String(c.fling?500:300-rank);c.el.style.visibility=c.op<.01?'hidden':'';
   if(Math.abs(tx-c.x)>.4||Math.abs(tr-c.rot)>.05||Math.abs(to-c.op)>.005||c.fling)moving=true;});
  ctx.caption(`${label(top().it)}  ·  ${top().i+1} of ${n}`,top().it);
  return moving||p.active;
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// Contact sheet: every garment a frame on strips of film; a loupe magnifies where you point, a pick is circled.
function sheet(root,ctx){
 root.classList.add('gv-sheet');
 const grid=h('div',{className:'gv-grid'}),loupe=h('div',{className:'gv-loupe',ariaHidden:'true'}),lens=h('img',{alt:''});loupe.append(lens);root.append(grid,loupe);
 const frames=ctx.items.map((it,i)=>{const el=h('div',{className:'gv-frame'},img(it),h('span',{textContent:`${i+1}`}),h('em',{textContent:`${i+1}A`}));grid.append(el);return{it,el,i};});
 let picked=null,on=null,touch=false;
 function resize(){const {W,H}=ctx.size(),n=frames.length,hh=H-78;let best=null;
  for(let cols=3;cols<=14;cols++){const rows=Math.ceil(n/cols),cell=Math.min((W-28)/cols,hh/rows/1.18);if(!best||cell>best.cell)best={cols,rows,cell};}
  grid.style.setProperty('--gv-cell',Math.floor(best.cell)+'px');grid.style.gridTemplateColumns=`repeat(${best.cols},var(--gv-cell))`;}
 function show(f,x,y){on=f;if(!f){loupe.classList.remove('on');return;}
  const r=f.el.getBoundingClientRect(),R=root.getBoundingClientRect(),L=loupe.offsetWidth||200,zoom=Math.max(2.6,L/r.width*1.25);
  if(lens.dataset.i!==String(f.i)){lens.src=f.it.thumb;lens.dataset.i=f.i;}
  const fx=x==null?.5:clamp((x-r.left)/r.width,0,1),fy=y==null?.5:clamp((y-r.top)/r.height,0,1),iw=r.width*zoom;
  lens.style.width=iw+'px';lens.style.transform=`translate(${(L/2-fx*iw).toFixed(1)}px,${(L/2-fy*iw).toFixed(1)}px)`;
  const cx=(x??r.left+r.width/2)-R.left,cy=(y??r.top+r.height/2)-R.top;
  loupe.style.transform=`translate(${clamp(cx-L/2,-L*.3,R.width-L*.7).toFixed(1)}px,${clamp(cy-L*.5,-L*.3,R.height-L*.7).toFixed(1)}px)`;
  loupe.classList.add('on');ctx.caption(label(f.it),f.it);}
 const frameOf=e=>frames.find(f=>f.el===e.target.closest?.('.gv-frame'))||null;
 root.addEventListener('pointerdown',e=>{touch=e.pointerType!=='mouse';});
 root.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;show(frameOf(e),e.clientX,e.clientY);});
 root.addEventListener('pointerleave',()=>{if(!touch)show(null);});
 root.addEventListener('click',e=>{const f=frameOf(e);if(!f)return;
  if(touch&&picked!==f){pick(f);show(f,e.clientX,e.clientY);return;}
  pick(f);ctx.open(f.it);});
 function pick(f){picked?.el.classList.remove('picked');picked=f;f.el.classList.add('picked');}
 let key=0;root.addEventListener('keydown',e=>{const cols=getComputedStyle(grid).gridTemplateColumns.split(' ').length,m={ArrowRight:1,ArrowLeft:-1,ArrowDown:cols,ArrowUp:-cols}[e.key];
  if(m){e.preventDefault();key=clamp(key+m,0,frames.length-1);pick(frames[key]);show(frames[key]);}else if(e.key==='Enter'&&picked)ctx.open(picked.it);});
 resize();ctx.caption(matchMedia('(hover: none)').matches?'Tap a frame for the loupe, tap again to open it':'Point at a frame to look through the loupe',null);
 return{resize,wake(){},destroy(){}};
}

export const VIEWS={carousel,rack,deck,sheet};
export {h,clamp,label,img,jitter,loop,press};
