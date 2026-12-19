// A second set of quiet ways through the product page's garment wall (fetched when picked):
//  salon        a salon hang: gilt frames of every size fitted edge to edge on a damask wall
//  vitrines     museum cases on plinths with brass labels; the row pans as you move along it
//  carre        a silk square: rings of pieces turning round a medallion that shows the one you hold
//  threads      the pieces threaded on hanging strings, turning slowly, swaying in the air you move
//  scroll       a hand scroll unrolled between two rollers, each piece with a red seal and its name
//  boutique     a boutique wall of wooden cubbies, a price tag on each
//  clock        a clock face with a piece for every mark; the hand moves on and you can set it
//  silhouettes  shadows on a lit paper screen; the one you point at steps into colour
//  blinds       one piece at a time behind venetian blinds that turn to the next
//  focus        a corridor in depth; only the piece at the focus is sharp
// Same contract as the other views: mount(root, ctx) -> {resize(), wake(), destroy()}.
import {h,clamp,label,img,jitter,loop,press} from '/site/garment-wall-views.mjs?v=2';
const TAU=Math.PI*2,wrap=(v,n)=>((v%n)+n)%n,ease=(v,t,k)=>v+(t-v)*k;
const seeded=s=>()=>{s=(s*16807)%2147483647;return(s-1)/2147483646;};
const nameOf=it=>it.name||'From the archive';
const no=i=>String(i+1).padStart(2,'0');
const pos=(root,e)=>{const r=root.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top];};
const byColour=its=>[...its.keys()].sort((a,b)=>{const A=its[a],B=its[b];if(!!A.colour!==!!B.colour)return A.colour?-1:1;return A.colour?(A.hue-B.hue):(B.light-A.light);});
const link=(it,ctx)=>{const a=h('a',{className:'ge-go',href:it.href||'#',textContent:it.href?'View the piece':'See the photograph'});a.onclick=e=>{if(!it.href){e.preventDefault();ctx.open(it);}};return a;};
// Point at, focus or tap an element to name it; click opens it.
const hover=(el,it,ctx,root,cls='dim')=>{const on=()=>{root.classList.add(cls);el.classList.add('on');ctx.caption(label(it),it);},off=()=>{root.classList.remove(cls);el.classList.remove('on');};
 el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')on();});el.addEventListener('pointerleave',off);el.addEventListener('focus',on);el.addEventListener('blur',off);};

// 1. Salon hang.
function salon(root,ctx){
 root.classList.add('gs-salon');
 const its=ctx.items,n=its.length;
 const frames=its.map(it=>{const el=h('button',{type:'button',className:'gs-frame',ariaLabel:nameOf(it)},h('span',{className:'gs-mat'},img(it)),h('i',{className:'gs-lamp'}));root.append(el);el.onclick=()=>ctx.open(it);hover(el,it,ctx,root);return el;});
 function resize(){const {W,H}=ctx.size(),rand=seeded(1893),cells=[],pad=W<600?8:18;
  const split=(x,y,w,hh,c)=>{if(c===1){cells.push([x,y,w,hh]);return;}const k=clamp(Math.round(c*(.36+rand()*.28)),1,c-1);
   if(w/hh>(W<600?.8:1.15)){const w1=w*k/c;split(x,y,w1,hh,k);split(x+w1,y,w-w1,hh,c-k);}else{const h1=hh*k/c;split(x,y,w,h1,k);split(x,y+h1,w,hh-h1,c-k);}};
  split(pad,pad,W-2*pad,H-40-pad,n);
  frames.forEach((el,i)=>{const [x,y,w,hh]=cells[i],m=Math.min(w,hh),g=m<60?1.5:Math.max(3,m*.05),b=clamp(m*.06,2,12);
   Object.assign(el.style,{left:x+g+'px',top:y+g+'px',width:w-2*g+'px',height:hh-2*g+'px',borderWidth:b+'px'});el.firstChild.style.padding=m*(m<60?.04:.08)+'px';});}
 resize();ctx.caption('',null);
 return{resize,wake(){},destroy(){}};
}

// 2. Vitrines.
function vitrines(root,ctx){
 root.classList.add('gs-vitrines');
 const its=ctx.items,n=its.length;
 const cases=its.map((it,i)=>{const el=h('button',{type:'button',className:'gs-case',ariaLabel:nameOf(it)},h('span',{className:'gs-glass'},img(it)),h('span',{className:'gs-plinth'},h('span',{className:'gs-label'},h('b',{textContent:`No. ${no(i)}`}),h('em',{textContent:nameOf(it)}))));
  root.append(el);el.onclick=()=>{if(!drag.active)ctx.open(it);};hover(el,it,ctx,root,'lit');return{el,i};});
 let W,H,cw=180,sp=240,off=0,goal=0,from=0,pointer=null;
 const total=()=>n*sp+sp*.4,bound=v=>clamp(v,Math.min(0,W-total()),0);
 function resize(){({W,H}=ctx.size());cw=Math.min((H-60)*.48,W<600?W*.42:210);sp=cw*1.32;cases.forEach(c=>{c.el.style.width=cw+'px';c.el.style.height=(H-44)+'px';});goal=off=bound(off);view.wake();}
 root.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;pointer=pos(root,e)[0];goal=bound(-(clamp((pointer-W*.08)/(W*.84),0,1))*(total()-W));view.wake();});
 const drag=press(root,{down:()=>{from=off;},move:dx=>{goal=off=bound(from+dx);view.wake();},end:vx=>{goal=bound(off+vx*.35);view.wake();}});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();goal=bound(goal+(e.key==='ArrowRight'?-sp:sp));view.wake();}});
 const view=loop(ctx,dt=>{off=ease(off,goal,1-Math.exp(-dt*(ctx.reduced()?60:5)));
  for(const c of cases){const x=sp*.2+c.i*sp+off;const out=x<-cw||x>W;c.el.style.visibility=out?'hidden':'visible';if(out)continue;
   c.el.style.transform=`translate3d(${x.toFixed(1)}px,0,0)`;c.el.style.setProperty('--gs-par',((x+cw/2-W/2)/W).toFixed(3));}
  return Math.abs(goal-off)>.3||drag.active;});
 resize();ctx.caption(matchMedia('(hover: none)').matches?'Drag along the cases':'Move along the cases',null);
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 3. Carré: a silk square.
function carre(root,ctx){
 root.classList.add('gs-carre');
 const its=ctx.items,order=byColour(its),RINGS=[[8,.21,.12],[15,.33,.095],[26,.445,.074]];
 const scarf=h('div',{className:'gs-scarf'}),medal=h('button',{type:'button',className:'gs-medal',ariaLabel:'Open the piece in the middle'}),medalImg=h('img',{alt:''}),medalName=h('span');
 medal.append(medalImg,medalName);scarf.append(h('i',{className:'gs-rose'}),medal);root.append(scarf);
 const pcs=[];let at=1;
 RINGS.forEach(([count],r)=>{for(let k=0;k<count&&at<order.length;k++,at++){const it=its[order[at]],el=h('button',{type:'button',className:'gs-motif',ariaLabel:nameOf(it)},img(it));scarf.append(el);
  el.onclick=()=>ctx.open(it);el.addEventListener('pointerenter',()=>show(it));el.addEventListener('focus',()=>show(it));pcs.push({el,r,k,count});}});
 let S=400,spin=0,cur=null;
 function show(it){if(cur===it)return;cur=it;medal.classList.remove('in');void medal.offsetWidth;medalImg.src=it.thumb;medalName.textContent=nameOf(it);medal.classList.add('in');medal.onclick=()=>ctx.open(it);ctx.caption(label(it),it);}
 function resize(){const {W,H}=ctx.size();S=Math.min(W*.96,H-44);Object.assign(scarf.style,{width:S+'px',height:S+'px'});view.wake();}
 const view=loop(ctx,dt=>{if(!ctx.reduced())spin+=dt*.035;
  for(const p of pcs){const [,rad,sz]=RINGS[p.r],a=p.k/p.count*TAU+(p.r%2?-spin:spin)*(1+p.r*.3)-Math.PI/2,s=S*sz,x=S/2+Math.cos(a)*S*rad,y=S/2+Math.sin(a)*S*rad;
   p.el.style.width=p.el.style.height=s+'px';p.el.style.transform=`translate3d(${(x-s/2).toFixed(1)}px,${(y-s/2).toFixed(1)}px,0) rotate(${(a+Math.PI/2).toFixed(3)}rad)`;}
  return !ctx.reduced();});
 show(its[order[0]]);resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 4. Threads: strings of pieces hanging from a rail, turning and swaying.
function threads(root,ctx){
 root.classList.add('gs-threads');
 const its=ctx.items,order=byColour(its),n=order.length;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('gs-strings');root.append(svg,h('i',{className:'gs-rail'}));
 let m=8,per=7,strands=[],W,H,d=60,s=50,pointer=null,pv=[0,0],held=null;
 const nodes=order.map((i,k)=>{const it=its[i],el=h('button',{type:'button',className:'gs-bead',ariaLabel:nameOf(it)},img(it));root.append(el);el.onclick=()=>ctx.open(it);
  el.addEventListener('pointerenter',()=>{held=N;ctx.caption(label(it),it);});el.addEventListener('pointerleave',()=>{if(held===N)held=null;});const N={it,el,k,u:0,v:0,ph:jitter(k)*TAU,face:0};return N;});
 function resize(){({W,H}=ctx.size());m=W<600?5:8;per=Math.ceil(n/m);d=(H-70)/per;s=Math.min(d*.95,W/m*.78);
  strands=Array.from({length:m},(_,j)=>{const line=document.createElementNS(svg.namespaceURI,'polyline');return{x:W*(j+.5)/m,line,nodes:[]};});
  svg.replaceChildren(...strands.map(t=>t.line));nodes.forEach((N,k)=>{strands[k%m].nodes.push(N);N.el.style.width=N.el.style.height=s+'px';});view.wake();}
 root.addEventListener('pointermove',e=>{const p=pos(root,e);if(pointer)pv=[p[0]-pointer[0],p[1]-pointer[1]];pointer=p;view.wake();});
 root.addEventListener('pointerleave',()=>{pointer=null;});
 const view=loop(ctx,(dt,t)=>{const calm=ctx.reduced(),K=38,C=3.2,sub=3,h1=dt/sub;
  for(const st of strands){const L=st.nodes;
   for(let q=0;q<sub;q++)L.forEach((N,j)=>{const up=j?L[j-1].u:0,down=j<L.length-1?L[j+1].u:N.u;
    let a=K*(up-N.u)+K*.5*(down-N.u)-C*N.v-6*N.u*(j?0:1);
    if(!calm)a+=Math.sin(t*.6+st.x*.01)*14*(j+1)/L.length;
    if(pointer){const y=30+(j+1)*d,dist=Math.hypot(st.x+N.u-pointer[0],y-pointer[1]);if(dist<s*1.4)a+=pv[0]*60/(1+dist*.05);}
    N.v+=a*h1;N.u+=N.v*h1;});
   const pts=[`${st.x},14`];
   L.forEach((N,j)=>{const x=st.x+N.u,y=30+(j+.5)*d;pts.push(`${x.toFixed(1)},${(y-s*.42).toFixed(1)}`,`${x.toFixed(1)},${(y+s*.42).toFixed(1)}`);
    N.face=ease(N.face,N===held?1:0,1-Math.exp(-dt*8));const turn=calm?0:Math.sin(t*.35+N.ph)*55*(1-N.face);
    N.el.style.transform=`translate3d(${(x-s/2).toFixed(1)}px,${(y-s/2).toFixed(1)}px,0) rotate(${(N.u*.08).toFixed(2)}deg) perspective(${(s*6).toFixed(0)}px) rotateY(${turn.toFixed(1)}deg) scale(${(1+N.face*.35).toFixed(3)})`;
    N.el.style.zIndex=N===held?'9':'';});
   st.line.setAttribute('points',pts.join(' '));}
  pv=[pv[0]*.8,pv[1]*.8];if(!held)ctx.caption('Move through the threads',null);
  return true;});
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 5. Hand scroll.
function scroll(root,ctx){
 root.classList.add('gs-scroll');
 const its=ctx.items,n=its.length;
 const paper=h('div',{className:'gs-paper'}),lr=h('i',{className:'gs-roller l'}),rr=h('i',{className:'gs-roller r'});root.append(paper,lr,rr);
 const items=its.map((it,i)=>{const el=h('button',{type:'button',className:'gs-sitem',ariaLabel:nameOf(it)},img(it),h('span',{className:'gs-seal',textContent:no(i)}),h('span',{className:'gs-vert',textContent:nameOf(it)}));paper.append(el);el.onclick=()=>{if(!drag.active)ctx.open(it);};return el;});
 let W,H,sp=200,off=0,goal=0,vel=0,from=0,quiet=0;
 const total=()=>n*sp+sp,bound=v=>clamp(v,Math.min(0,W-total()),0);
 function resize(){({W,H}=ctx.size());const ph=Math.min(H-70,W<600?H*.7:H*.76);sp=ph*.62;paper.style.height=ph+'px';paper.style.top=(H-34-ph)/2+'px';paper.style.width=total()+'px';
  items.forEach((el,i)=>{Object.assign(el.style,{left:sp*.5+i*sp+'px',width:sp*.86+'px',height:ph+'px'});});[lr,rr].forEach(r=>{r.style.top=(H-34-ph)/2-10+'px';r.style.height=ph+20+'px';});goal=off=bound(off);view.wake();}
 const drag=press(root,{down:()=>{from=off;vel=0;quiet=performance.now();},move:dx=>{goal=off=bound(from+dx);quiet=performance.now();view.wake();},end:vx=>{vel=vx;quiet=performance.now();view.wake();}});
 root.addEventListener('wheel',e=>{const dx=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:0;if(!dx)return;e.preventDefault();goal=bound(goal-dx);quiet=performance.now();view.wake();},{passive:false});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();goal=bound(goal+(e.key==='ArrowRight'?-sp:sp));quiet=performance.now();view.wake();}});
 let dir=-1;
 const view=loop(ctx,dt=>{const idle=performance.now()-quiet>4000&&!ctx.reduced();
  if(!drag.active){if(Math.abs(vel)>5){goal=bound(goal+vel*dt);vel*=Math.exp(-dt*3);}
   if(idle){goal=goal+dir*14*dt;if(goal<=W-total()){dir=1;}if(goal>=0)dir=-1;goal=bound(goal);}
   off=ease(off,goal,1-Math.exp(-dt*(ctx.reduced()?60:8)));}
  paper.style.transform=`translate3d(${off.toFixed(1)}px,0,0)`;lr.style.backgroundPositionY=rr.style.backgroundPositionY=(off*.6).toFixed(1)+'px';
  const k=clamp(Math.round((W/2-off-sp*.5-sp*.43)/sp),0,n-1);ctx.caption(label(its[k]),its[k]);
  return idle||Math.abs(goal-off)>.3||Math.abs(vel)>5||drag.active;});
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 6. Boutique wall.
function boutique(root,ctx){
 root.classList.add('gs-boutique');
 const its=ctx.items,n=its.length,wall=h('div',{className:'gs-wall'});root.append(wall);
 its.forEach((it,i)=>{const el=h('button',{type:'button',className:'gs-cubby',ariaLabel:nameOf(it)},img(it),h('span',{className:'gs-tag',textContent:it.price||'Archive'}));el.style.setProperty('--sw',((jitter(i)-.5)*12).toFixed(1)+'deg');wall.append(el);el.onclick=()=>ctx.open(it);hover(el,it,ctx,root);});
 function resize(){const {W,H}=ctx.size(),cols=W<600?5:10,rows=Math.ceil(n/cols),c=Math.min((W-36)/cols,(H-60)/rows);wall.style.gridTemplateColumns=`repeat(${cols},${Math.floor(c)}px)`;wall.style.gridAutoRows=Math.floor(c)+'px';}
 resize();ctx.caption('',null);
 return{resize,wake(){},destroy(){}};
}

// 7. Clock.
function clock(root,ctx){
 root.classList.add('gs-clock');
 const its=ctx.items,n=its.length,step=TAU/n;
 const dial=h('div',{className:'gs-dial'}),hand=h('i',{className:'gs-hand'}),pin=h('i',{className:'gs-pin'}),face=h('button',{type:'button',className:'gs-face',ariaLabel:'Open the piece the hand points to'}),faceImg=h('img',{alt:''}),faceName=h('span');
 face.append(faceImg,faceName);dial.append(face,hand,pin);root.append(dial);
 const marks=its.map((it,i)=>{const el=h('button',{type:'button',className:'gs-mark',ariaLabel:nameOf(it)},img(it));dial.append(el);el.onclick=()=>{setTo(i);ctx.open(it);};el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')setTo(i);});return el;});
 let D=400,ang=0,goal=0,cur=-1,quiet=0;
 function setTo(i){let g=i*step,d=wrap(g-goal+Math.PI,TAU)-Math.PI;goal+=d;quiet=performance.now();view.wake();}
 function resize(){const {W,H}=ctx.size();D=Math.min(W*.94,H-44);dial.style.width=dial.style.height=D+'px';const s=D*.075;
  marks.forEach((el,i)=>{const a=i*step-Math.PI/2,x=D/2+Math.cos(a)*D*.43,y=D/2+Math.sin(a)*D*.43;Object.assign(el.style,{width:s+'px',height:s+'px',transform:`translate3d(${(x-s/2).toFixed(1)}px,${(y-s/2).toFixed(1)}px,0)`});});view.wake();}
 face.onclick=()=>ctx.open(its[cur]);
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setTo(wrap(cur+(e.key==='ArrowRight'?1:-1),n));}else if(e.key==='Enter')ctx.open(its[cur]);});
 const timer=setInterval(()=>{if(ctx.visible()&&!document.hidden&&!ctx.reduced()&&performance.now()-quiet>6000){goal+=step;view.wake();}},2600);
 const view=loop(ctx,dt=>{ang=ease(ang,goal,1-Math.exp(-dt*(ctx.reduced()?60:9)));hand.style.transform=`rotate(${ang.toFixed(4)}rad)`;
  const k=wrap(Math.round(ang/step),n);if(k!==cur){marks[cur]?.classList.remove('on');cur=k;marks[k].classList.add('on');face.classList.remove('in');void face.offsetWidth;faceImg.src=its[k].thumb;faceName.textContent=nameOf(its[k]);face.classList.add('in');ctx.caption(label(its[k]),its[k]);}
  return Math.abs(goal-ang)>.0005;});
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();clearInterval(timer);}};
}

// 8. Silhouettes on a lit screen.
function silhouettes(root,ctx){
 root.classList.add('gs-shadows');
 const its=ctx.items,order=byColour(its),n=order.length;
 const tag=h('div',{className:'gs-shname'});root.append(tag);
 const els=order.map((i,k)=>{const it=its[i],el=h('button',{type:'button',className:'gs-shade',ariaLabel:nameOf(it)},img(it));root.append(el);el.onclick=()=>ctx.open(it);
  const on=()=>{root.classList.add('lit');el.classList.add('on');tag.textContent=nameOf(it)+(it.price?`  ·  ${it.price}`:'');const r=el.getBoundingClientRect(),R=root.getBoundingClientRect();tag.style.left=(r.left-R.left+r.width/2)+'px';tag.style.top=(r.bottom-R.top+4)+'px';tag.classList.add('on');ctx.caption('',it);};
  const off=()=>{root.classList.remove('lit');el.classList.remove('on');tag.classList.remove('on');};
  el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')on();});el.addEventListener('pointerleave',off);el.addEventListener('focus',on);el.addEventListener('blur',off);return{el,k};});
 function resize(){const {W,H}=ctx.size(),rows=W<600?7:5,per=Math.ceil(n/rows),rh=(H-60)/rows,base=Math.min(rh*1.05,W/per*1.25);
  els.forEach(({el,k})=>{const r=Math.floor(k/per),c=k%per,cnt=Math.min(per,n-r*per),sz=base*(.82+jitter(k)*.32),x=W*(c+.5)/cnt+(jitter(k+3)-.5)*base*.2,y=20+rh*(r+.5)+(jitter(k+7)-.5)*rh*.18;
   Object.assign(el.style,{width:sz+'px',height:sz+'px',left:x-sz/2+'px',top:y-sz/2+'px'});});}
 resize();ctx.caption('',null);
 return{resize,wake(){},destroy(){}};
}

// 9. Venetian blinds.
function blinds(root,ctx){
 root.classList.add('gs-blinds');
 const its=ctx.items,n=its.length,M=12;
 const box=h('div',{className:'gs-box'}),info=h('div',{className:'gs-binfo'}),ticks=h('div',{className:'gs-ticks'});root.append(box,info,ticks);
 const slats=Array.from({length:M},(_,j)=>{const f=h('i',{className:'f'}),b=h('i',{className:'b'}),el=h('div',{className:'gs-slat'},f,b);el.style.transitionDelay=(j*45)+'ms';box.append(el);return{el,f,b,a:0};});
 const tk=its.map((_,i)=>{const t=h('button',{type:'button',ariaLabel:`Piece ${i+1}`});t.onclick=()=>go(i,true);ticks.append(t);return t;});
 let S=300,cur=-1,touched=0;
 const pic=it=>`url("${it.src||it.thumb}")`;
 function paint(face,it,j){face.style.backgroundImage=pic(it);face.style.backgroundSize=`${S*.9}px ${S*.9}px`;face.style.backgroundPosition=`${S*.05}px ${S*.05-j*S/M}px`;}
 function go(i,user){i=wrap(i,n);if(i===cur)return;if(user)touched=performance.now();const it=its[i],first=cur<0;tk[cur]?.classList.remove('on');cur=i;tk[i].classList.add('on');
  slats.forEach((s,j)=>{const showingFront=wrap(s.a/180,2)===0;if(first){paint(s.f,it,j);return;}paint(showingFront?s.b:s.f,it,j);s.a+=180;s.el.style.transform=`rotateX(${s.a}deg)`;});
  info.classList.remove('in');void info.offsetWidth;info.replaceChildren(h('span',{className:'ge-no',textContent:`${no(i)} — ${n}`}),h('h3',{className:'ge-nm',textContent:nameOf(it)}),h('span',{className:'ge-pr',textContent:it.price||'Archive, not for sale'}),link(it,ctx));info.classList.add('in');ctx.caption('',it);}
 function resize(){const {W,H}=ctx.size(),phone=W<600;S=Math.min(phone?W*.8:W*.42,H-(phone?150:80));box.style.width=box.style.height=S+'px';root.classList.toggle('phone',phone);
  slats.forEach((s,j)=>{s.el.style.height=S/M+'px';const it=its[cur<0?0:cur];paint(wrap(s.a/180,2)===0?s.f:s.b,it,j);});}
 let dx=0;press(box,{move:d=>{dx=d;},end:vx=>{if(Math.abs(dx)>40||Math.abs(vx)>400)go(cur+(dx<0||vx<0?1:-1),true);dx=0;},tap:()=>ctx.open(its[cur])});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();go(cur+1,true);}else if(e.key==='ArrowLeft'){e.preventDefault();go(cur-1,true);}else if(e.key==='Enter')ctx.open(its[cur]);});
 const timer=setInterval(()=>{if(ctx.visible()&&!document.hidden&&!ctx.reduced()&&performance.now()-touched>9000)go(cur+1,false);},5000);
 resize();go(0,false);
 return{resize,wake(){},destroy(){clearInterval(timer);}};
}

// 10. Depth of field.
function focus(root,ctx){
 root.classList.add('gs-focus');
 const its=ctx.items,n=its.length,LANES=[-1,.15,1,-.35,.6,-.8,.3];
 const pcs=its.map((it,i)=>{const el=h('button',{type:'button',className:'gs-dof',ariaLabel:nameOf(it)},img(it));root.append(el);el.onclick=()=>{if(drag.active)return;if(i===Math.round(c))ctx.open(it);else{goal=i;view.wake();}};return{el,i,lane:LANES[i%LANES.length]};});
 let W,H,s=260,D=300,c=0,goal=0,from=0,quiet=0;
 function resize(){({W,H}=ctx.size());s=Math.min(H*.5,W*(W<600?.6:.3));D=s*1.3;root.style.perspective=Math.round(s*2.6)+'px';pcs.forEach(p=>{p.el.style.width=p.el.style.height=s+'px';});view.wake();}
 const drag=press(root,{down:()=>{from=c;quiet=performance.now();},move:(dx,dy)=>{goal=c=clamp(from-(dx+dy)/(s*.6),0,n-1);quiet=performance.now();view.wake();},end:(vx,vy)=>{goal=clamp(Math.round(c-(vx+vy)/(s*.6)*.25),0,n-1);view.wake();}});
 root.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();goal=clamp(Math.round(goal+Math.sign(e.deltaX)),0,n-1);quiet=performance.now();view.wake();},{passive:false});
 root.addEventListener('keydown',e=>{if(/Arrow(Right|Up|Left|Down)/.test(e.key)){e.preventDefault();goal=clamp(Math.round(goal)+(/Right|Up/.test(e.key)?1:-1),0,n-1);quiet=performance.now();view.wake();}else if(e.key==='Enter')ctx.open(its[Math.round(c)]);});
 const timer=setInterval(()=>{if(ctx.visible()&&!document.hidden&&!ctx.reduced()&&performance.now()-quiet>7000){goal=goal>=n-1?0:Math.round(goal)+1;view.wake();}},3200);
 const view=loop(ctx,dt=>{if(!drag.active)c=ease(c,goal,1-Math.exp(-dt*(ctx.reduced()?60:3.2)));
  for(const p of pcs){const rel=p.i-c;if(rel<-1.2||rel>8){p.el.style.visibility='hidden';continue;}p.el.style.visibility='visible';
   const x=W/2+p.lane*W*.26*Math.min(1,Math.abs(rel)*.8+.25)*(rel<0?1.6:1)-s/2,y=(H-34)/2-s/2;
   p.el.style.transform=`translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${(-rel*D).toFixed(1)}px)`;
   p.el.style.filter=`blur(${Math.min(9,Math.abs(rel)*2.6).toFixed(1)}px) brightness(${(1-Math.min(.6,Math.max(0,rel)*.09)).toFixed(2)})`;
   p.el.style.opacity=(rel<0?Math.max(0,1+rel*.9):1-Math.max(0,rel-6)/2).toFixed(3);p.el.style.zIndex=String(1000-Math.round(rel*10));}
  const k=Math.round(c);ctx.caption(label(its[k]),its[k]);
  return Math.abs(goal-c)>.001||drag.active;});
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();clearInterval(timer);}};
}

export const VIEWS={salon,vitrines,carre,threads,scroll,boutique,clock,silhouettes,blinds,focus};
