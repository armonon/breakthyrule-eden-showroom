// Quieter ways through the product page's garment wall (with garment-wall-views.mjs, fetched when picked):
//  lookbook   an editorial spread: one piece large, its name set in serif, an index strip beneath
//  runway     the pieces walk a lit runway towards you one after another and pause at the end
//  reflect    a row on black lacquer, the middle piece flat and the rest turned away, each reflected
//  screen     a folding screen of tinted panels, one per piece, that opens where you point
//  swatch     a swatch book fanned open from one pin, a colour chip at the head of every blade
//  stars      a night sky: each piece a star, seen only where your light falls, joined to its neighbours
//  spectrum   one line of pieces in colour order on a wash that takes the colour of the one you hold
//  water      the pieces float on still water and ripple where you move
//  catalogue  a printed catalogue whose pages turn, one piece a page
//  atelier    a quiet grid; a piece opens into a full page with its name and price
// Same contract as the other views: mount(root, ctx) -> {resize(), wake(), destroy()}.
import {h,clamp,label,img,jitter,loop,press} from '/site/garment-wall-views.mjs?v=2';
const TAU=Math.PI*2,wrap=(v,n)=>((v%n)+n)%n,ease=(v,t,k)=>v+(t-v)*k;
const nameOf=it=>it.name||'From the archive';
const pos=(root,e)=>{const r=root.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
const tint=(it,l=.86,s=.3)=>`hsl(${Math.round((it.hue??0)*360)} ${Math.round((it.colour?s:.05)*100)}% ${Math.round(l*100)}%)`;
const big=it=>h('img',{src:it.src||it.thumb,alt:'',draggable:false,decoding:'async'});
const no=i=>String(i+1).padStart(2,'0');
// Colour order: coloured pieces round the wheel, then the plain ones light to dark.
const byColour=its=>[...its.keys()].sort((a,b)=>{const A=its[a],B=its[b];if(!!A.colour!==!!B.colour)return A.colour?-1:1;return A.colour?(A.hue-B.hue):(B.light-A.light);});
const link=(it,ctx,text='View the piece')=>{const a=h('a',{className:'ge-go',href:it.href||'#',textContent:it.href?text:'See the photograph'});a.onclick=e=>{if(!it.href){e.preventDefault();ctx.open(it);}};return a;};

// 1. Lookbook.
function lookbook(root,ctx){
 root.classList.add('ge-lookbook');
 const its=ctx.items,n=its.length;
 const photo=h('div',{className:'ge-photo'}),info=h('div',{className:'ge-info'}),strip=h('div',{className:'ge-strip'});
 const prev=h('button',{type:'button',className:'ge-arrow',textContent:'←',ariaLabel:'Previous piece'}),next=h('button',{type:'button',className:'ge-arrow',textContent:'→',ariaLabel:'Next piece'});
 root.append(photo,info,strip);
 const thumbs=its.map((it,i)=>{const t=h('button',{type:'button',className:'ge-th',ariaLabel:nameOf(it)},img(it));t.onclick=()=>show(i,true);strip.append(t);return t;});
 let cur=-1,touched=0;
 function show(i,user){i=wrap(i,n);if(i===cur)return;if(user)touched=performance.now();
  const it=its[i],pic=big(it),old=photo.lastElementChild;pic.className='ge-layer';photo.append(pic);
  requestAnimationFrame(()=>requestAnimationFrame(()=>pic.classList.add('on')));if(old)setTimeout(()=>old.remove(),1100);
  thumbs[cur]?.classList.remove('on');cur=i;thumbs[i].classList.add('on');
  info.classList.remove('in');void info.offsetWidth;
  info.replaceChildren(h('span',{className:'ge-no',textContent:`${no(i)} — ${n}`}),h('h3',{className:'ge-nm',textContent:nameOf(it)}),
   h('span',{className:'ge-pr',textContent:it.price||'Archive, not for sale'}),h('hr'),link(it,ctx),h('div',{className:'ge-arrows'},prev,next));
  info.classList.add('in');ctx.caption('',it);}
 prev.onclick=()=>show(cur-1,true);next.onclick=()=>show(cur+1,true);
 let dx=0;press(photo,{move:d=>{dx=d;},end:vx=>{if(Math.abs(dx)>40||Math.abs(vx)>400)show(cur+(dx<0||vx<0?1:-1),true);dx=0;},tap:()=>ctx.open(its[cur])});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();show(cur+1,true);}else if(e.key==='ArrowLeft'){e.preventDefault();show(cur-1,true);}else if(e.key==='Enter')ctx.open(its[cur]);});
 const timer=setInterval(()=>{if(ctx.visible()&&!document.hidden&&!ctx.reduced()&&performance.now()-touched>9000)show(cur+1,false);},5200);
 show(0,false);
 return{resize(){},wake(){},destroy(){clearInterval(timer);}};
}

// 2. Runway.
function runway(root,ctx){
 root.classList.add('ge-runway');
 const its=ctx.items,n=its.length,WALK=3.4,POSE=2,EXIT=1.3,EVERY=2.5;
 root.append(h('div',{className:'ge-floor'},h('i'),h('i')),h('div',{className:'ge-spot'}));
 const models=its.map((it,i)=>{const el=h('div',{className:'ge-model'},img(it));el.style.visibility='hidden';root.append(el);el.onclick=()=>ctx.open(it);return{it,i,el};});
 let W,H,gs=300,walkers=[],nextAt=0,seq=0,clock=0,posing=null;
 function resize(){({W,H}=ctx.size());gs=Math.min(H*.6,W*(W<600?.6:.34));models.forEach(m=>{m.el.style.width=m.el.style.height=gs+'px';});view.wake();}
 const view=loop(ctx,dt=>{
  const calm=ctx.reduced();clock+=dt;
  if(clock>=nextAt){walkers.push({m:models[seq%n],t:calm?WALK:0,side:seq%2?1:-1});seq++;nextAt=clock+(calm?WALK+POSE:EVERY);}
  posing=null;const hor=H*.2,front=H-46;
  for(const w of walkers){w.t+=dt;const t=w.t,el=w.m.el;let s,x=W/2,op=1,turn=0;
   if(t<WALK){s=t/WALK;}else if(t<WALK+POSE){s=1;posing=w;turn=Math.sin((t-WALK)/POSE*Math.PI)*12;}
   else{s=1;const p=(t-WALK-POSE)/EXIT;x+=w.side*p*p*W*.45;op=1-p;turn=w.side*30*p;}
   const f=Math.pow(s,1.35),sc=.16+.84*f,feet=hor+(front-hor)*f,walking=t<WALK||t>WALK+POSE;
   const bob=walking&&!calm?Math.abs(Math.sin(t*5.2))*gs*sc*.018:0,sway=walking&&!calm?Math.sin(t*5.2)*1.6:0;
   el.style.visibility='visible';el.style.opacity=op.toFixed(3);el.style.zIndex=String(Math.round(f*100)+(w===posing?50:0));
   el.style.transform=`translate3d(${(x-gs/2).toFixed(1)}px,${(feet-gs-bob).toFixed(1)}px,0) scale(${sc.toFixed(3)}) rotate(${sway.toFixed(2)}deg) rotateY(${turn.toFixed(1)}deg)`;
   el.style.filter=`brightness(${(.3+.7*f+(w===posing?.12:0)).toFixed(2)})`;}
  walkers=walkers.filter(w=>{if(w.t>WALK+POSE+EXIT){w.m.el.style.visibility='hidden';return false;}return true;});
  root.classList.toggle('posing',!!posing);
  ctx.caption(posing?label(posing.m.it):'',posing?.m.it);
  return true;
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 3. Reflections: one row on black lacquer, turned like covers on a shelf.
function reflect(root,ctx){
 root.classList.add('ge-reflect');
 const its=ctx.items,n=its.length;
 const covers=its.map((it,i)=>{const el=h('div',{className:'ge-cover'},img(it));root.append(el);return{it,i,el};});
 let W,H,cw=260,f=Math.floor(n/2),goal=f,from=0;
 function resize(){({W,H}=ctx.size());cw=Math.min((H-90)*.62,W*(W<600?.52:.28));root.style.perspective=Math.round(cw*4.5)+'px';covers.forEach(c=>{c.el.style.width=c.el.style.height=cw+'px';});view.wake();}
 const drag=press(root,{down:()=>{from=f;},move:dx=>{f=goal=clamp(from-dx/(cw*.3),0,n-1);view.wake();},
  end:vx=>{goal=clamp(Math.round(f-vx/(cw*.3)*.3),0,n-1);view.wake();},
  tap:e=>{const c=covers.find(c=>c.el===e.target.closest('.ge-cover'));if(!c)return;if(c.i===Math.round(f))ctx.open(c.it);else{goal=c.i;view.wake();}}});
 root.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();goal=clamp(Math.round(goal+Math.sign(e.deltaX)),0,n-1);view.wake();},{passive:false});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();goal=clamp(Math.round(goal)+(e.key==='ArrowRight'?1:-1),0,n-1);view.wake();}else if(e.key==='Enter')ctx.open(its[Math.round(f)]);});
 const view=loop(ctx,dt=>{
  if(!drag.active)f=ease(f,goal,1-Math.exp(-dt*(ctx.reduced()?60:7)));
  const y=(H-34)*.44-cw/2;
  for(const c of covers){const d=c.i-f,ad=Math.abs(d),side=Math.sign(d);
   if(ad>9){c.el.style.visibility='hidden';continue;}c.el.style.visibility='visible';
   const x=W/2+side*(Math.min(ad,1)*cw*.66+Math.max(0,ad-1)*cw*.19);
   c.el.style.transform=`translate3d(${(x-cw/2).toFixed(1)}px,${y.toFixed(1)}px,${(-Math.min(ad,1)*cw*.5).toFixed(1)}px) rotateY(${(-clamp(d,-1,1)*62).toFixed(2)}deg)`;
   c.el.style.zIndex=String(1000-Math.round(ad*20));c.el.style.opacity=(1-Math.max(0,ad-6)/3).toFixed(3);}
  const k=Math.round(f);ctx.caption(label(its[k]),its[k]);
  return Math.abs(goal-f)>.001||drag.active;
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 4. Folding screen: a panel per piece, tinted by its colour; where you point it opens.
function screen(root,ctx){
 root.classList.add('ge-screen');
 const its=ctx.items,order=byColour(its),n=order.length;
 const panels=order.map((i,k)=>{const it=its[i],el=h('div',{className:'ge-panel'},h('div',{className:'ge-pic'},img(it)),h('span',{className:'ge-vname',textContent:nameOf(it)}));
  el.style.background=`linear-gradient(180deg,${tint(it,.9,.35)},${tint(it,.74,.4)})`;root.append(el);return{it,el,k};});
 let W,H,A=10,open=420,fi=n/2,aim=n/2,pointer=null,quiet=-1e9;
 function resize(){({W,H}=ctx.size());open=Math.min(W*(W<600?.6:.32),440);A=Math.max(4,(open*n-W)/Math.max(40,W-2.48*open));
  panels.forEach(p=>{p.el.firstChild.style.width=open*.9+'px';});view.wake();}
 root.addEventListener('pointermove',e=>{pointer=pos(root,e)[0];quiet=performance.now();view.wake();});
 root.addEventListener('pointerleave',()=>{pointer=null;quiet=performance.now();view.wake();});
 root.addEventListener('click',()=>ctx.open(panels[Math.round(fi)].it));
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();pointer=null;quiet=performance.now()+1e9;aim=clamp(Math.round(aim)+(e.key==='ArrowRight'?1:-1),0,n-1);view.wake();}else if(e.key==='Enter')ctx.open(panels[Math.round(fi)].it);});
 const view=loop(ctx,(dt,t)=>{
  const idle=performance.now()-quiet>3000&&!ctx.reduced();
  if(pointer!=null)aim=clamp(pointer/W*(n-1),0,n-1);else if(idle)aim=(n-1)*(.5+.47*Math.sin(t*.12));
  fi=ease(fi,aim,1-Math.exp(-dt*(ctx.reduced()?60:pointer!=null?8:2.5)));
  const w=panels.map(p=>1+A*Math.exp(-(((p.k-fi)/1.4)**2))),total=w.reduce((s,v)=>s+v,0);let x=0;
  panels.forEach((p,k)=>{const pw=w[k]/total*W,near=Math.exp(-(((k-fi)/.8)**2));
   p.el.style.transform=`translate3d(${x.toFixed(2)}px,0,0)`;p.el.style.width=(pw+.6).toFixed(2)+'px';x+=pw;
   p.el.lastChild.style.opacity=Math.abs(k-fi)<.5?Math.min(1,near*1.2).toFixed(3):'0';p.el.classList.toggle('on',near>.6);});
  const it=panels[Math.round(fi)].it;ctx.caption(label(it),it);
  return Math.abs(aim-fi)>.002||idle;
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 5. Swatch book.
function swatch(root,ctx){
 root.classList.add('ge-swatch');
 const its=ctx.items,order=byColour(its),n=order.length;
 const blades=order.map((i,k)=>{const it=its[i],el=h('div',{className:'ge-blade'},h('span',{className:'ge-chip'}),img(it),h('b',{textContent:nameOf(it)}),h('em',{textContent:`No. ${no(i)}`}));
  el.querySelector('.ge-chip').style.background=tint(it,it.colour?.52:.4+.5*(it.light??.5),it.colour?.55:0);root.append(el);el.onclick=()=>ctx.open(it);return{it,el,k,lift:0,push:0};});
 let W,H,L=400,bw=80,px=0,py=0,openness=0,want=.92,hov=-1,spread=160;
 function resize(){({W,H}=ctx.size());L=Math.min(H-70,W*(W<600?.46:.42));bw=L*.24;px=W/2;py=H-40;spread=W<600?120:168;
  blades.forEach(b=>{Object.assign(b.el.style,{width:bw+'px',height:L+'px',left:px-bw/2+'px',top:py-L+'px'});});view.wake();}
 root.addEventListener('pointermove',e=>{const [x,y]=pos(root,e),th=Math.atan2(x-px,-(y-py))*180/Math.PI,sp=spread*openness;
  hov=Math.hypot(x-px,y-py)<L*1.1&&Math.abs(th)<sp/2+3?Math.round((th+sp/2)/sp*(n-1)):-1;view.wake();});
 root.addEventListener('pointerleave',()=>{hov=-1;view.wake();});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();hov=clamp((hov<0?n/2|0:hov)+(e.key==='ArrowRight'?1:-1),0,n-1);view.wake();}else if(e.key==='Enter'&&hov>=0)ctx.open(blades[hov].it);});
 const view=loop(ctx,dt=>{
  const k=1-Math.exp(-dt*(ctx.reduced()?60:6));openness=ease(openness,want,k*.6);const sp=spread*openness;let moving=Math.abs(want-openness)>.002;
  for(const b of blades){const d=hov<0?99:b.k-hov,a=-sp/2+sp*b.k/(n-1)+(hov<0||d===0?0:Math.sign(d)*Math.exp(-(((Math.abs(d)-1)/2.2)**2))*5);
   b.lift=ease(b.lift,d===0?1:0,k);b.push=ease(b.push,a,k);if(Math.abs(b.push-a)>.02)moving=true;
   b.el.style.transform=`rotate(${b.push.toFixed(2)}deg) translateY(${(-b.lift*L*.14).toFixed(1)}px)`;b.el.style.zIndex=String(d===0?999:b.k);}
  const it=hov>=0?blades[hov].it:null;ctx.caption(it?label(it):'Point along the fan',it);
  return moving;
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 6. Constellation.
function stars(root,ctx){
 root.classList.add('ge-stars');
 const its=ctx.items,n=its.length,rand=(s=>()=>{s=(s*16807)%2147483647;return(s-1)/2147483646;})(4242);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('ge-lines');root.append(svg);
 const tag=h('div',{className:'ge-starname'});root.append(tag);
 // Spread evenly: each next star is the best of 12 candidates, the one furthest from those placed.
 const at=[];for(let i=0;i<n;i++){let best=null,bd=-1;for(let c=0;c<12;c++){const p=[.06+.88*rand(),.08+.78*rand()];const d=at.reduce((m,q)=>Math.min(m,Math.hypot((p[0]-q[0])*1.6,p[1]-q[1])),9);if(d>bd){bd=d;best=p;}}at.push(best);}
 const st=its.map((it,i)=>{const el=h('div',{className:'ge-star'},h('i'),img(it));root.append(el);return{it,i,el,u:at[i][0],v:at[i][1],r:0,ph:jitter(i)*TAU};});
 const pairs=new Set(),edges=[];
 st.forEach(a=>{st.filter(b=>b!==a).sort((p,q)=>Math.hypot(p.u-a.u,p.v-a.v)-Math.hypot(q.u-a.u,q.v-a.v)).slice(0,2).forEach(b=>{const key=Math.min(a.i,b.i)+'-'+Math.max(a.i,b.i);
  if(!pairs.has(key)){pairs.add(key);const l=document.createElementNS(svg.namespaceURI,'line');svg.append(l);edges.push({a,b,l});}});});
 let W,H,s=90,R=150,light=null,pointer=null,near=null;
 function resize(){({W,H}=ctx.size());s=Math.min(W,H)*.19;R=Math.min(W,H)*.3;st.forEach(p=>{p.x=p.u*W;p.y=p.v*(H-30);p.el.style.width=p.el.style.height=s+'px';p.el.style.transform=`translate3d(${(p.x-s/2).toFixed(1)}px,${(p.y-s/2).toFixed(1)}px,0)`;});
  edges.forEach(e=>{e.l.setAttribute('x1',e.a.x);e.l.setAttribute('y1',e.a.y);e.l.setAttribute('x2',e.b.x);e.l.setAttribute('y2',e.b.y);});light=light||[W/2,H/2];view.wake();}
 root.addEventListener('pointermove',e=>{pointer=pos(root,e);view.wake();});
 root.addEventListener('pointerleave',()=>{pointer=null;});
 root.addEventListener('click',e=>{const [x,y]=pos(root,e);const hit=st.reduce((b,p)=>{const d=Math.hypot(p.x-x,p.y-y);return d<s*.6&&(!b||d<b.d)?{p,d}:b;},null);if(hit)ctx.open(hit.p.it);});
 const view=loop(ctx,(dt,t)=>{
  const calm=ctx.reduced(),goal=pointer||(calm?[W/2,H*.45]:[W*(.5+.38*Math.sin(t*.13)),H*(.45+.28*Math.sin(t*.21+1))]);
  light[0]=ease(light[0],goal[0],1-Math.exp(-dt*(pointer?10:1.5)));light[1]=ease(light[1],goal[1],1-Math.exp(-dt*(pointer?10:1.5)));
  near=null;let nd=1e9;
  for(const p of st){const d=Math.hypot(p.x-light[0],p.y-light[1]);p.r=clamp(1-d/R,0,1);if(d<nd){nd=d;near=p;}
   const tw=calm?1:.55+.45*Math.sin(t*(1.3+p.ph*.3)+p.ph);
   p.el.firstChild.style.opacity=((1-p.r*.85)*tw).toFixed(3);const pic=p.el.lastChild;pic.style.opacity=(p.r**1.4).toFixed(3);pic.style.transform=`scale(${(.45+.6*p.r).toFixed(3)})`;}
  for(const e of edges)e.l.style.strokeOpacity=(.07+Math.min(e.a.r,e.b.r)*.55).toFixed(3);
  const show=near&&nd<s*.7?near:null;
  if(show){tag.textContent=nameOf(show.it)+(show.it.price?`  ·  ${show.it.price}`:'');tag.style.transform=`translate3d(${clamp(show.x+s*.45,8,W-200).toFixed(0)}px,${(show.y-8).toFixed(0)}px,0)`;tag.classList.add('on');}else tag.classList.remove('on');
  ctx.caption(show?'':'Move your light across the sky',show?.it);
  return !calm||!!pointer;
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 7. Spectrum.
function spectrum(root,ctx){
 root.classList.add('ge-spectrum');
 const its=ctx.items,order=byColour(its),n=order.length;
 const wash=h('div',{className:'ge-wash'}),title=h('div',{className:'ge-title'});root.append(wash,title);
 const dots=order.map((i,k)=>{const it=its[i],el=h('div',{className:'ge-sp'},img(it));root.append(el);el.onclick=()=>ctx.open(it);return{it,el,k};});
 let W,H,base=40,fi=n/2,aim=n/2,pointer=null,quiet=-1e9,shown=-1,A=6;
 function resize(){({W,H}=ctx.size());base=Math.max(18,W/n*1.4);A=W<600?10:7;view.wake();}
 root.addEventListener('pointermove',e=>{pointer=pos(root,e)[0];quiet=performance.now();view.wake();});
 root.addEventListener('pointerleave',()=>{pointer=null;quiet=performance.now();});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();quiet=performance.now()+1e9;pointer=null;aim=clamp(Math.round(aim)+(e.key==='ArrowRight'?1:-1),0,n-1);view.wake();}else if(e.key==='Enter')ctx.open(dots[Math.round(fi)].it);});
 const view=loop(ctx,(dt,t)=>{
  const idle=performance.now()-quiet>3000&&!ctx.reduced(),pad=W*.05;
  if(pointer!=null)aim=clamp((pointer-pad)/(W-2*pad)*(n-1),0,n-1);else if(idle)aim=(n-1)*(.5+.46*Math.sin(t*.1));
  fi=ease(fi,aim,1-Math.exp(-dt*(ctx.reduced()?60:pointer!=null?9:2)));
  const w=dots.map(d=>1+A*Math.exp(-(((d.k-fi)/1.8)**2))),total=w.reduce((s,v)=>s+v,0);let x=pad;
  dots.forEach((d,k)=>{const span=w[k]/total*(W-2*pad),cx=x+span/2;x+=span;const g=Math.exp(-(((k-fi)/1.6)**2)),sz=base*(1+2.6*g);
   const cy=(H-34)*.42+Math.sin(k/n*TAU*1.25+(ctx.reduced()?0:t*.35))*(H*.07)*(1-g*.8);
   d.el.style.transform=`translate3d(${(cx-sz/2).toFixed(1)}px,${(cy-sz/2).toFixed(1)}px,0)`;d.el.style.width=d.el.style.height=sz.toFixed(1)+'px';d.el.style.zIndex=String(Math.round(g*100));});
  const k=Math.round(fi);if(k!==shown){shown=k;const it=dots[k].it;wash.style.backgroundColor=tint(it,.32,.5);
   title.classList.remove('in');void title.offsetWidth;title.replaceChildren(h('b',{textContent:nameOf(it)}),h('span',{textContent:it.price||'Archive'}));title.classList.add('in');ctx.caption('',it);}
  return Math.abs(aim-fi)>.002||idle;
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 8. Still water.
function water(root,ctx){
 root.classList.add('ge-water');
 const its=ctx.items,n=its.length,canvas=h('canvas',{className:'ge-ripples'});root.append(canvas);
 const fl=its.map((it,i)=>{const el=h('div',{className:'ge-float'},img(it),h('img',{className:'ge-refl',alt:'',draggable:false,loading:'lazy',src:it.thumb}));root.append(el);el.onclick=()=>ctx.open(it);
  el.addEventListener('pointerenter',()=>{hover=F;view.wake();});const F={it,i,el,x:0,y:0,lift:0,ph:jitter(i)*TAU,dy:0};el.addEventListener('pointerleave',()=>{if(hover===F)hover=null;});return F;});
 let W,H,s=80,rip=[],last=0,hover=null,g=canvas.getContext('2d');
 function resize(){({W,H}=ctx.size());canvas.width=W;canvas.height=H;const cols=Math.ceil(Math.sqrt(n*W/(H-40)*1.1)),rows=Math.ceil(n/cols);s=Math.min(W/cols,(H-40)/rows)*1.0;
  fl.forEach((f,k)=>{const r=Math.floor(k/cols),c=k%cols,off=r%2?.5:0;f.x=(c+.5+off*.6)*W/(cols+.3)+(jitter(k)-.5)*s*.25;f.y=(r+.5)*(H-40)/rows+(jitter(k+9)-.5)*s*.15;f.el.style.width=s*.82+'px';f.el.style.height=s*.82+'px';});view.wake();}
 root.addEventListener('pointermove',e=>{const now=performance.now();if(now-last>140&&!ctx.reduced()){last=now;const [x,y]=pos(root,e);rip.push({x,y,t:0});if(rip.length>14)rip.shift();}view.wake();});
 root.addEventListener('pointerdown',e=>{const [x,y]=pos(root,e);rip.push({x,y,t:0,big:1});view.wake();});
 const view=loop(ctx,(dt,t)=>{
  const calm=ctx.reduced();g.clearRect(0,0,W,H);
  for(const r of rip){r.t+=dt;const rad=r.t*(r.big?150:110),a=Math.max(0,1-r.t/(r.big?3:2.2));
   for(const k of [0,.22]){const rr=rad-k*120;if(rr<=0)continue;g.beginPath();g.ellipse(r.x,r.y,rr,rr*.38,0,0,TAU);g.strokeStyle=`rgba(220,235,240,${(a*(k?.12:.22)).toFixed(3)})`;g.lineWidth=1.2;g.stroke();}}
  rip=rip.filter(r=>r.t<(r.big?3:2.2));
  for(const f of fl){let dy=0;for(const r of rip){const rad=r.t*(r.big?150:110),d=Math.hypot(f.x-r.x,(f.y-r.y)/.38);dy+=Math.exp(-(((d-rad)/26)**2))*(r.big?7:4)*Math.max(0,1-r.t/2.5);}
   f.lift=ease(f.lift,f===hover?1:0,1-Math.exp(-dt*10));const drift=calm?0:Math.sin(t*.6+f.ph)*s*.03;
   f.el.style.transform=`translate3d(${(f.x-s*.41+drift).toFixed(1)}px,${(f.y-s*.41-dy-f.lift*10+(calm?0:Math.sin(t*.9+f.ph)*2)).toFixed(1)}px,0) scale(${(1+f.lift*.14).toFixed(3)}) rotate(${(calm?0:Math.sin(t*.5+f.ph)*2).toFixed(2)}deg)`;
   f.el.style.zIndex=f===hover?'50':'';}
  ctx.caption(hover?label(hover.it):'Move across the water',hover?.it);
  return !calm||rip.length>0||!!hover;
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 9. Catalogue: a book, one piece a page, pages that turn.
function catalogue(root,ctx){
 root.classList.add('ge-catalogue');
 const its=ctx.items,n=its.length;
 const pages=['title',...its.keys(),'end'];if(pages.length%2)pages.push('blank');
 const book=h('div',{className:'ge-book'}),left=h('div',{className:'ge-page l'}),right=h('div',{className:'ge-page r'});book.append(left,right);
 const prev=h('button',{type:'button',className:'ge-turn l',ariaLabel:'Previous page',textContent:'←'}),next=h('button',{type:'button',className:'ge-turn r',ariaLabel:'Next page',textContent:'→'});
 root.append(book,prev,next);
 let s=0,busy=false;const spreads=pages.length/2;
 function content(p,folio){
  if(p==='title')return[h('div',{className:'ge-titlepage'},h('small',{textContent:'Break Thy Rule'}),h('h3',{textContent:'The Wardrobe'}),h('hr'),h('p',{textContent:`${n} garments, every one we have made`}),h('small',{textContent:'Turn the page →'}))];
  if(p==='end')return[h('div',{className:'ge-titlepage'},h('p',{textContent:'Fin.'}),h('small',{textContent:'breakthyrule.com'}))];
  if(p==='blank')return[];
  const it=its[p],pic=img(it);pic.onclick=e=>{e.stopPropagation();ctx.open(it);};
  return[h('span',{className:'ge-plate',textContent:`Plate ${no(p)}`}),h('div',{className:'ge-frame'},pic),h('h4',{textContent:nameOf(it)}),h('span',{className:'ge-pr',textContent:it.price||'Archive, not for sale'}),h('span',{className:'ge-folio',textContent:String(folio)})];}
 const fill=(el,k)=>el.replaceChildren(...content(pages[k],k+1));
 function draw(){fill(left,2*s);fill(right,2*s+1);prev.disabled=s===0;next.disabled=s===spreads-1;
  const p=[pages[2*s],pages[2*s+1]].find(x=>typeof x==='number');ctx.caption(`${s+1} of ${spreads}`,p!=null?its[p]:null);}
 function turn(dir){const to=s+dir;if(busy||to<0||to>=spreads)return;busy=true;
  const fwd=dir>0,leaf=h('div',{className:'ge-leaf '+(fwd?'r':'l')}),front=h('div',{className:'ge-page face '+(fwd?'r':'l')}),back=h('div',{className:'ge-page face back '+(fwd?'l':'r')});
  leaf.append(front,back);
  if(fwd){fill(front,2*s+1);fill(back,2*to);fill(right,2*to+1);}else{fill(front,2*s);fill(back,2*to+1);fill(left,2*to);}
  book.append(leaf);
  const a=leaf.animate([{transform:'rotateY(0deg)'},{transform:`rotateY(${fwd?-180:180}deg)`}],{duration:ctx.reduced()?1:950,easing:'cubic-bezier(.45,.05,.2,1)',fill:'forwards'});
  a.finished.then(()=>{s=to;leaf.remove();draw();busy=false;});}
 prev.onclick=()=>turn(-1);next.onclick=()=>turn(1);
 left.onclick=()=>turn(-1);right.onclick=()=>turn(1);
 let dx=0;press(book,{move:d=>{dx=d;},end:()=>{if(Math.abs(dx)>40)turn(dx<0?1:-1);dx=0;}});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();turn(1);}else if(e.key==='ArrowLeft'){e.preventDefault();turn(-1);}});
 function resize(){const {W,H}=ctx.size(),ph=Math.min(H-70,(W*(W<600?.47:.4))*1.36),pw=ph/1.36;book.style.setProperty('--pw',pw+'px');book.style.setProperty('--ph',ph+'px');}
 resize();draw();
 return{resize,wake(){},destroy(){}};
}

// 10. Atelier: a quiet grid; a piece opens into a page of its own.
function atelier(root,ctx){
 root.classList.add('ge-atelier');
 const its=ctx.items,n=its.length;
 const grid=h('div',{className:'ge-grid'}),detail=h('div',{className:'ge-detail',hidden:true});root.append(grid,detail);
 const tiles=its.map((it,i)=>{const t=h('button',{type:'button',className:'ge-tile',ariaLabel:nameOf(it)},img(it),h('span',{textContent:no(i)}),h('b',{textContent:nameOf(it)}));grid.append(t);t.onclick=()=>openAt(i);
  t.addEventListener('pointerenter',()=>{root.classList.add('dim');t.classList.add('on');ctx.caption(label(it),it);});t.addEventListener('pointerleave',()=>{root.classList.remove('dim');t.classList.remove('on');});return t;});
 let cur=-1;
 function resize(){const {W,H}=ctx.size(),hh=H-50;let best=null;for(let cols=4;cols<=13;cols++){const rows=Math.ceil(n/cols),cell=Math.min((W-40)/cols,hh/rows/1.16);if(!best||cell>best.cell)best={cols,cell};}
  grid.style.gridTemplateColumns=`repeat(${best.cols},${Math.floor(best.cell)}px)`;grid.style.setProperty('--cell',Math.floor(best.cell)+'px');}
 function openAt(i){i=wrap(i,n);const it=its[i],from=tiles[i].getBoundingClientRect(),R=root.getBoundingClientRect(),first=cur<0;cur=i;
  const pic=big(it),close=h('button',{type:'button',className:'ge-close',textContent:'Close',ariaLabel:'Close'}),pv=h('button',{type:'button',className:'ge-arrow',textContent:'←',ariaLabel:'Previous piece'}),nx=h('button',{type:'button',className:'ge-arrow',textContent:'→',ariaLabel:'Next piece'});
  close.onclick=shut;pv.onclick=()=>openAt(cur-1);nx.onclick=()=>openAt(cur+1);
  const box=h('div',{className:'ge-dpic'},pic);
  detail.replaceChildren(box,h('div',{className:'ge-dinfo'},h('span',{className:'ge-no',textContent:`${no(i)} — ${n}`}),h('h3',{className:'ge-nm',textContent:nameOf(it)}),h('span',{className:'ge-pr',textContent:it.price||'Archive, not for sale'}),h('hr'),link(it,ctx),h('div',{className:'ge-arrows'},pv,nx)),close);
  detail.hidden=false;ctx.caption('',it);
  if(first&&!ctx.reduced()){requestAnimationFrame(()=>{const to=box.getBoundingClientRect(),sx=from.width/to.width,sy=from.height/to.height;
   box.animate([{transform:`translate(${from.left-to.left}px,${from.top-to.top}px) scale(${sx},${sy})`,opacity:.6},{transform:'none',opacity:1}],{duration:520,easing:'cubic-bezier(.2,.8,.2,1)'});
   detail.animate([{backgroundColor:'transparent'},{}],{duration:400});});}
  close.focus({preventScroll:true});}
 function shut(){detail.hidden=true;const t=tiles[cur];cur=-1;t?.focus({preventScroll:true});ctx.caption('',null);}
 root.addEventListener('keydown',e=>{if(cur<0)return;if(e.key==='Escape'){e.preventDefault();shut();}else if(e.key==='ArrowRight'){e.preventDefault();openAt(cur+1);}else if(e.key==='ArrowLeft'){e.preventDefault();openAt(cur-1);}});
 resize();ctx.caption('',null);
 return{resize,wake(){},destroy(){}};
}

export const VIEWS={lookbook,runway,reflect,screen,swatch,stars,spectrum,water,catalogue,atelier};
