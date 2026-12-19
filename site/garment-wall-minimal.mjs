// Minimal gallery ways through the product page's garment wall (fetched when picked): white walls, hairlines, small type.
//  cube      one piece on a white wall with its label; Previous / Next, swipe, arrows, or it moves on by itself
//  grid      a strict grid with numbers; the one you point at stays, the rest fade
//  line      every piece small on one hairline; the ones near the pointer grow like a magnifier
//  room      a white room in one-point perspective with pieces hung on three walls; the view leans with the pointer
//  sequence  a single row of pieces with wide spaces, scrolled sideways, each with a caption
//  walltext  the name in huge pale letters across the wall, the piece over it
//  diptych   pieces hung in pairs, each with its opposite in colour
//  plan      a floor plan of five rooms; each dot on a wall is a piece, shown beside the plan
//  plinths   rows of white plinths going back in depth, a piece on each
//  ledge     picture ledges with the pieces leaning on them, overlapping
// Same contract as the other views: mount(root, ctx) -> {resize(), wake(), destroy()}.
import {h,clamp,label,img,jitter,loop,press} from '/site/garment-wall-views.mjs?v=2';
const wrap=(v,n)=>((v%n)+n)%n,ease=(v,t,k)=>v+(t-v)*k;
const nameOf=it=>it.name||'Untitled';
const no=i=>String(i+1).padStart(2,'0');
const byColour=its=>[...its.keys()].sort((a,b)=>{const A=its[a],B=its[b];if(!!A.colour!==!!B.colour)return A.colour?-1:1;return A.colour?(A.hue-B.hue):(B.light-A.light);});
const link=(it,ctx)=>{const a=h('a',{className:'gm-go',href:it.href||'#',textContent:it.href?'View':'See it'});a.onclick=e=>{if(!it.href){e.preventDefault();ctx.open(it);}};return a;};
const tagKids=(it,i,ctx)=>[h('span',{className:'gm-no',textContent:no(i)}),h('b',{className:'gm-nm',textContent:nameOf(it)}),h('span',{className:'gm-pr',textContent:it.price||'Archive, not for sale'}),link(it,ctx)];
const hover=(el,it,ctx,root,cls='dim')=>{const on=()=>{root.classList.add(cls);el.classList.add('on');ctx.caption(label(it),it);},off=()=>{root.classList.remove(cls);el.classList.remove('on');ctx.caption('',null);};
 el.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')on();});el.addEventListener('pointerleave',off);el.addEventListener('focus',on);el.addEventListener('blur',off);};
// One at a time: swipe, arrow keys, Previous / Next, and a slow turn on its own when left alone.
function stepper(root,ctx,count,show,every=6000){
 let cur=-1,touched=0,dx=0;
 const go=(i,user)=>{i=wrap(i,count);if(i===cur)return;if(user)touched=performance.now();cur=i;show(i);};
 const p=press(root,{move:d=>{dx=d;},end:vx=>{if(Math.abs(dx)>40||Math.abs(vx)>400)go(cur+(dx<0||vx<0?1:-1),true);dx=0;}});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();go(cur+1,true);}else if(e.key==='ArrowLeft'){e.preventDefault();go(cur-1,true);}});
 const t=setInterval(()=>{if(ctx.visible()&&!document.hidden&&!ctx.reduced()&&performance.now()-touched>every*1.6)go(cur+1,false);},every);
 return{go,get cur(){return cur;},get active(){return p.active;},stop(){clearInterval(t);}};
}
function navBar(root){
 const count=h('span',{className:'gm-count'}),prev=h('button',{type:'button',className:'gm-btn',textContent:'Previous'}),next=h('button',{type:'button',className:'gm-btn',textContent:'Next'});
 root.append(h('div',{className:'gm-nav'},prev,count,next));
 return{count,bind(st){prev.onclick=()=>st.go(st.cur-1,true);next.onclick=()=>st.go(st.cur+1,true);}};
}

// 1. White cube.
function cube(root,ctx){
 root.classList.add('gm-cube');
 const its=ctx.items,n=its.length,work=h('button',{type:'button',className:'gm-work',ariaLabel:'Open this piece'}),a=h('img',{alt:''}),b=h('img',{alt:''}),card=h('div',{className:'gm-label'});
 work.append(a,b);root.append(work,card);const nav=navBar(root);let front=a;
 const st=stepper(root,ctx,n,i=>{const it=its[i],back=front===a?b:a;back.src=it.src||it.thumb;back.classList.add('on');front.classList.remove('on');front=back;
  card.classList.remove('in');void card.offsetWidth;card.replaceChildren(...tagKids(it,i,ctx));card.classList.add('in');nav.count.textContent=`${no(i)} / ${n}`;ctx.caption('',it);});
 nav.bind(st);work.onclick=()=>{if(!st.active)ctx.open(its[st.cur]);};
 st.go(0,false);
 return{resize(){},wake(){},destroy(){st.stop();}};
}

// 2. Grid.
function grid(root,ctx){
 root.classList.add('gm-grid');
 const its=ctx.items,order=byColour(its),cells=h('div',{className:'gm-cells'}),line=h('div',{className:'gm-status'});root.append(cells,line);
 const idle=()=>{line.textContent=`${its.length} works`;};
 order.forEach((k,j)=>{const it=its[k],el=h('button',{type:'button',className:'gm-cell',ariaLabel:nameOf(it)},img(it),h('small',{textContent:no(j)}));cells.append(el);el.onclick=()=>ctx.open(it);
  const on=()=>{root.classList.add('dim');el.classList.add('on');line.textContent=`${no(j)}   ${nameOf(it)}   ${it.price||'Archive'}`;},off=()=>{root.classList.remove('dim');el.classList.remove('on');idle();};
  el.addEventListener('pointerenter',on);el.addEventListener('pointerleave',off);el.addEventListener('focus',on);el.addEventListener('blur',off);});
 function resize(){const {W,H}=ctx.size(),phone=W<600,cols=phone?5:10,rows=Math.ceil(its.length/cols),gap=phone?10:22,c=Math.floor(Math.min((W*.86-gap*(cols-1))/cols,(H-80-gap*(rows-1))/rows));
  cells.style.gridTemplateColumns=`repeat(${cols},${c}px)`;cells.style.gridAutoRows=c+'px';cells.style.gap=gap+'px';root.classList.toggle('phone',phone);}
 idle();resize();ctx.caption('',null);
 return{resize,wake(){},destroy(){}};
}

// 3. Line.
function line(root,ctx){
 root.classList.add('gm-linev');
 const its=ctx.items,order=byColour(its),n=order.length,rule=h('i',{className:'gm-rule'}),txt=h('div',{className:'gm-under'});root.append(rule,txt);
 const els=order.map((k,j)=>{const it=its[k],el=h('button',{type:'button',className:'gm-bead',ariaLabel:nameOf(it)},img(it));root.append(el);el.onclick=()=>ctx.open(it);el.addEventListener('focus',()=>{at=j;px=null;view.wake();});return{el,it,j,s:1};});
 let W=0,H=0,px=null,at=-1,base=10,y=0;
 function resize(){({W,H}=ctx.size());base=W*.9/n;y=(H-40)*.62;rule.style.top=y+'px';view.wake();}
 const point=e=>{px=e.clientX-root.getBoundingClientRect().left;at=-1;view.wake();};
 root.addEventListener('pointermove',point);root.addEventListener('pointerdown',point);
 root.addEventListener('pointerleave',()=>{px=null;view.wake();});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();at=clamp((at<0?Math.floor(n/2):at)+(e.key==='ArrowRight'?1:-1),0,n-1);px=null;view.wake();}else if(e.key==='Enter'&&at>=0)ctx.open(els[at].it);});
 const view=loop(ctx,dt=>{const R=base*(W<600?7:6),grow=W<600?6:5.5,x0=W*.05,aim=px??(at>=0?x0+base*(at+.5):null);let moving=false,tot=0,best=null;
  for(const e of els){const d=aim==null?1e9:Math.abs(x0+base*(e.j+.5)-aim),t=d<R?1+(Math.cos(d/R*Math.PI)+1)/2*grow:1;e.s=ease(e.s,t,1-Math.exp(-dt*(ctx.reduced()?60:12)));if(Math.abs(e.s-t)>.003)moving=true;tot+=base*e.s;if(!best||e.s>best.s)best=e;}
  let x=W/2-tot/2;
  for(const e of els){const w=base*e.s;e.el.style.width=e.el.style.height=w.toFixed(1)+'px';e.el.style.transform=`translate3d(${x.toFixed(1)}px,${(y-w).toFixed(1)}px,0)`;if(e===best)txt.style.left=(x+w/2)+'px';x+=w;}
  if(best&&best.s>2){if(txt.dataset.k!==String(best.j)){txt.dataset.k=best.j;txt.replaceChildren(h('span',{textContent:no(best.j)}),h('b',{textContent:nameOf(best.it)}),h('span',{textContent:best.it.price||'Archive'}));}txt.classList.add('on');}else txt.classList.remove('on');
  return moving;});
 resize();ctx.caption('',null);
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 4. Room.
function room(root,ctx){
 root.classList.add('gm-room');
 const its=ctx.items,n=its.length,box=h('div',{className:'gm-box'}),back=h('div',{className:'gm-wall back'}),L=h('div',{className:'gm-wall left'}),R=h('div',{className:'gm-wall right'}),floor=h('div',{className:'gm-floor'}),ceil=h('div',{className:'gm-ceil'});
 box.append(floor,ceil,back,L,R);root.append(box);
 const side=Math.floor(n*.3),nb=n-2*side;
 const pcs=its.map((it,i)=>{const el=h('button',{type:'button',className:'gm-hung',ariaLabel:nameOf(it)},img(it));el.onclick=()=>ctx.open(it);hover(el,it,ctx,root);
  const wall=i<side?L:i<side+nb?back:R,k=i<side?i:i<side+nb?i-side:i-side-nb;wall.append(el);return{el,wall,k};});
 let W=0,H=0,ox=50,oy=45,tx=50,ty=45;
 function resize(){({W,H}=ctx.size());const BW=W,BH=H-30,D=W*(W<600?1.6:.8);root.style.perspective=Math.round(W*(W<600?1.2:.9))+'px';
  Object.assign(box.style,{width:BW+'px',height:BH+'px'});
  Object.assign(back.style,{width:BW+'px',height:BH+'px',transform:`translateZ(${-D}px)`});
  Object.assign(L.style,{width:D+'px',height:BH+'px',left:'0px',transformOrigin:'0 0',transform:'rotateY(90deg)'});
  Object.assign(R.style,{width:D+'px',height:BH+'px',left:BW-D+'px',transformOrigin:'100% 0',transform:'rotateY(-90deg)'});
  Object.assign(floor.style,{width:BW+'px',height:D+'px',top:BH+'px',transformOrigin:'0 0',transform:'rotateX(-90deg)'});
  Object.assign(ceil.style,{width:BW+'px',height:D+'px',top:'0px',transformOrigin:'0 0',transform:'rotateX(-90deg)'});
  const bc=Math.ceil(nb/2),bs=Math.min(BW*.82/bc,BH*.24)*.8,sc=Math.ceil(side/2),ss=Math.min(D*.84/sc,BH*.24)*.8;
  for(const p of pcs){const isBack=p.wall===back,cols=isBack?bc:sc,s=isBack?bs:ss,span=isBack?BW*.82:D*.84,row=Math.floor(p.k/cols),col=p.k%cols;
   let x=(isBack?BW:D)/2-span/2+span*(col+.5)/cols;if(p.wall===R)x=D-x;
   Object.assign(p.el.style,{width:s+'px',height:s+'px',left:x-s/2+'px',top:BH*(row?.6:.36)-s/2+'px'});}
  view.wake();}
 root.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=root.getBoundingClientRect();tx=50-((e.clientX-r.left)/r.width-.5)*24;ty=45-((e.clientY-r.top)/r.height-.5)*14;view.wake();});
 root.addEventListener('pointerleave',()=>{tx=50;ty=45;view.wake();});
 const view=loop(ctx,dt=>{const k=1-Math.exp(-dt*(ctx.reduced()?60:4));ox=ease(ox,tx,k);oy=ease(oy,ty,k);root.style.perspectiveOrigin=`${ox.toFixed(2)}% ${oy.toFixed(2)}%`;return Math.abs(ox-tx)+Math.abs(oy-ty)>.02;});
 resize();ctx.caption('',null);
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// 5. Sequence.
function sequence(root,ctx){
 root.classList.add('gm-seq');
 const its=ctx.items,sc=h('div',{className:'gm-scroller'});root.append(sc);let moved=false,from=0,S=300;
 its.forEach((it,i)=>{const pic=h('button',{type:'button',className:'gm-pic',ariaLabel:nameOf(it)},img(it));pic.onclick=()=>{if(!moved)ctx.open(it);};
  sc.append(h('figure',{className:'gm-fig'},pic,h('figcaption',{},h('span',{textContent:no(i)}),h('b',{textContent:nameOf(it)}),h('span',{textContent:it.price||'Archive'}))));});
 function resize(){const {W,H}=ctx.size();S=Math.floor(Math.min(W*(W<600?.66:.3),H-120));sc.style.setProperty('--s',S+'px');sc.style.paddingInline=(W-S)/2+'px';}
 press(sc,{down:e=>{moved=false;from=sc.scrollLeft;if(e.pointerType==='mouse')sc.classList.add('grab');},move:(dx,dy,e)=>{if(e.pointerType!=='mouse')return;moved=true;sc.style.scrollSnapType='none';sc.scrollLeft=from-dx;},
  end:(vx,vy,e)=>{sc.classList.remove('grab');if(e?.pointerType==='mouse'){sc.style.scrollSnapType='';sc.scrollBy({left:-vx*.25,behavior:ctx.reduced()?'auto':'smooth'});}}});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();sc.scrollBy({left:(e.key==='ArrowRight'?1:-1)*S*1.35,behavior:ctx.reduced()?'auto':'smooth'});}});
 resize();ctx.caption('',null);
 return{resize,wake(){},destroy(){}};
}

// 6. Wall text.
function walltext(root,ctx){
 root.classList.add('gm-walltext');
 const its=ctx.items,n=its.length,word=h('div',{className:'gm-word',ariaHidden:'true'}),pic=h('button',{type:'button',className:'gm-wpic',ariaLabel:'Open this piece'}),im=h('img',{alt:''}),meta=h('div',{className:'gm-label'});
 pic.append(im);root.append(word,pic,meta);const nav=navBar(root);
 function fit(){const {W,H}=ctx.size(),len=Math.max(5,...word.textContent.split(/\s+/).map(w=>w.length));word.style.fontSize=Math.floor(Math.min(H*.28,W*.9/(len*.66)))+'px';}
 const st=stepper(root,ctx,n,i=>{const it=its[i];for(const e of [word,pic,meta])e.classList.remove('in');void root.offsetWidth;
  word.textContent=nameOf(it);im.src=it.src||it.thumb;meta.replaceChildren(...tagKids(it,i,ctx));fit();for(const e of [word,pic,meta])e.classList.add('in');nav.count.textContent=`${no(i)} / ${n}`;ctx.caption('',it);},6500);
 nav.bind(st);pic.onclick=()=>{if(!st.active)ctx.open(its[st.cur]);};
 st.go(0,false);
 return{resize:fit,wake(){},destroy(){st.stop();}};
}

// 7. Diptych.
function diptych(root,ctx){
 root.classList.add('gm-diptych');
 const its=ctx.items,order=byColour(its),half=Math.ceil(order.length/2),pairs=Array.from({length:half},(_,k)=>[order[k],order[k+half]].filter(v=>v!=null));
 const panes=[0,1].map(()=>{const im=h('img',{alt:''}),b=h('button',{type:'button',className:'gm-dpic'},im),cap=h('div',{className:'gm-dcap'});const f=h('figure',{className:'gm-dfig'},b,cap);return{f,b,im,cap};});
 root.append(h('div',{className:'gm-pair'},...panes.map(p=>p.f)));const nav=navBar(root);
 const st=stepper(root,ctx,pairs.length,k=>{const pr=pairs[k];panes.forEach((p,j)=>{const idx=pr[j];p.f.classList.remove('in');void p.f.offsetWidth;p.f.style.visibility=idx==null?'hidden':'';if(idx==null)return;const it=its[idx];
  p.im.src=it.src||it.thumb;p.b.ariaLabel=nameOf(it);p.b.onclick=()=>{if(!st.active)ctx.open(it);};p.cap.replaceChildren(h('span',{textContent:no(idx)}),h('b',{textContent:nameOf(it)}),h('span',{textContent:it.price||'Archive'}));p.f.classList.add('in');});
  nav.count.textContent=`${no(k)} / ${pairs.length}`;ctx.caption('',null);},7000);
 nav.bind(st);st.go(0,false);
 return{resize(){},wake(){},destroy(){st.stop();}};
}

// 8. Floor plan.
function plan(root,ctx){
 root.classList.add('gm-plan');
 const its=ctx.items,n=its.length,map=h('div',{className:'gm-map'}),pv=h('button',{type:'button',className:'gm-pv',ariaLabel:'Open this piece'}),pim=h('img',{alt:''}),meta=h('div',{className:'gm-label'});
 pv.append(pim);root.append(map,pv,meta);
 const ROOMS=[[0,0,.5,.46],[.5,0,.5,.46],[0,.46,.34,.54],[.34,.46,.33,.54],[.67,.46,.33,.54]],DOORS=[[.5,.23,'v'],[.17,.46,'h'],[.5,.46,'h'],[.83,.46,'h'],[.34,.73,'v'],[.67,.73,'v'],[.5,1,'h']];
 ROOMS.forEach(([x,y,w,hh])=>map.append(h('i',{className:'gm-rm',style:`left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${hh*100}%`})));
 DOORS.forEach(([x,y,o])=>map.append(h('i',{className:'gm-door '+o,style:`left:${x*100}%;top:${y*100}%`})));
 const per=Math.ceil(n/ROOMS.length);let cur=-1;
 const dots=its.map((it,i)=>{const [x,y,w,hh]=ROOMS[Math.floor(i/per)],k=i%per,cnt=Math.min(per,n-Math.floor(i/per)*per),e=.05,iw=w-2*e*.66,ih=hh-2*e,P=2*(iw+ih);
  let t=((k+.5)/cnt)*P,px,py;if(t<iw){px=t;py=0;}else if((t-=iw)<ih){px=iw;py=t;}else if((t-=ih)<iw){px=iw-t;py=ih;}else{t-=iw;px=0;py=ih-t;}
  const d=h('button',{type:'button',className:'gm-dot',ariaLabel:nameOf(it),style:`left:${(x+e*.66+px)*100}%;top:${(y+e+py)*100}%`},h('small',{textContent:no(i)}));map.append(d);
  d.addEventListener('pointerenter',()=>show(i));d.addEventListener('focus',()=>show(i));d.onclick=()=>{if(cur===i&&matchMedia('(hover: hover)').matches)ctx.open(it);else show(i);};return d;});
 function show(i){if(i===cur)return;dots[cur]?.classList.remove('on');cur=i;dots[i].classList.add('on');const it=its[i];pim.classList.remove('in');void pim.offsetWidth;pim.src=it.src||it.thumb;pim.classList.add('in');meta.replaceChildren(...tagKids(it,i,ctx));ctx.caption('',it);}
 pv.onclick=()=>ctx.open(its[cur]);
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(wrap(cur+(e.key==='ArrowRight'?1:-1),n));}else if(e.key==='Enter')ctx.open(its[cur]);});
 function resize(){const {W}=ctx.size();root.classList.toggle('phone',W<600);}
 resize();show(0);
 return{resize,wake(){},destroy(){}};
}

// 9. Plinths.
function plinths(root,ctx){
 root.classList.add('gm-plinths');
 const its=ctx.items,order=byColour(its),n=order.length;
 const pcs=order.map((k,j)=>{const it=its[k],pic=h('span',{className:'gm-onp'},img(it)),base=h('span',{className:'gm-block'}),el=h('button',{type:'button',className:'gm-stand',ariaLabel:nameOf(it)},pic,base);el.onclick=()=>ctx.open(it);hover(el,it,ctx,root);return{el,pic,base,j};});
 function resize(){const {W,H}=ctx.size(),rows=W<600?5:3,per=Math.ceil(n/rows),floorY=H-40;
  root.replaceChildren(...pcs.map(p=>p.el));
  pcs.forEach(p=>{const r=Math.floor(p.j/per),c=p.j%per,cnt=Math.min(per,n-r*per),t=rows>1?r/(rows-1):1,sc=.5+.5*t,span=W*.94*sc,s=span/per*.86,
   bh=s*(.5+jitter(p.j)*.7),base=H*.34+(floorY-H*.34)*t,x=W/2-span/2+span*(c+.5+(cnt<per?(per-cnt)/2:0))/per+(r%2?span/per*.25:0);
   Object.assign(p.el.style,{left:x-s/2+'px',top:base-bh-s+'px',width:s+'px',height:bh+s+'px',zIndex:String(10+r)});
   p.pic.style.height=s+'px';p.base.style.height=bh+'px';p.base.style.width=s*.72+'px';});}
 resize();ctx.caption('',null);
 return{resize,wake(){},destroy(){}};
}

// 10. Ledge.
function ledge(root,ctx){
 root.classList.add('gm-ledge');
 const its=ctx.items,order=byColour(its),n=order.length;
 const pcs=order.map((k,j)=>{const it=its[k],el=h('button',{type:'button',className:'gm-lean',ariaLabel:nameOf(it)},img(it));el.style.setProperty('--tilt',((jitter(j)-.5)*7).toFixed(1)+'deg');el.onclick=()=>ctx.open(it);hover(el,it,ctx,root);root.append(el);return{el,j};});
 let shelves=[];
 function resize(){const {W,H}=ctx.size(),rows=W<600?4:2,per=Math.ceil(n/rows),rowH=(H-40)/rows,s=Math.min(W*.92/per*1.65,rowH*.8),step=(W*.92-s)/(per-1);
  shelves.forEach(e=>e.remove());shelves=Array.from({length:rows},(_,r)=>{const e=h('i',{className:'gm-shelf',style:`top:${rowH*(r+1)-8}px`});root.prepend(e);return e;});
  pcs.forEach(p=>{const r=Math.floor(p.j/per),c=p.j%per;Object.assign(p.el.style,{width:s+'px',height:s+'px',left:W*.04+step*c+'px',top:rowH*(r+1)-8-s+'px',zIndex:String(1+Math.round(jitter(p.j+11)*20))});});}
 resize();ctx.caption('',null);
 return{resize,wake(){},destroy(){}};
}

export const VIEWS={cube,grid,line,room,sequence,walltext,diptych,plan,plinths,ledge};
