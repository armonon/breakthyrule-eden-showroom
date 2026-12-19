// Variations on Reflections (garment-wall-elegant.mjs `reflect`): one piece large in the middle, the rest
// turned in depth, every piece mirrored in a dark glossy floor; drag, flick, scroll sideways, arrows, tap.
//  arc       the row bends into a curve round you
//  tunnel    the next pieces wait one behind another; each comes forward and passes you
//  neon      a wet street at night: blurred reflections and a glow in the colour of the piece in front
//  spot      the pieces at the sides stand dark as silhouettes; only the middle one is lit
//  cinema    wide screen: the middle piece big and sharp, the others flat and out of focus, the name as a subtitle
//  turntable the middle piece turns slowly on its stand, the others close in at the sides
//  stack     the piece in front stands to the left, the next ones lined up behind it to the right
//  hall      a hall of mirrors: reflected in the floor and the ceiling
// Reflections are drawn as a flipped, faded second copy (so they also show in browsers without box-reflect).
import {h,clamp,label,img,loop,press} from '/site/garment-wall-views.mjs?v=2';
const ease=(v,t,k)=>v+(t-v)*k,DEG=180/Math.PI;
const nameOf=it=>it.name||'From the archive';
const hsl=(it,s,l)=>it.colour?`hsl(${Math.round(it.hue)} ${Math.round(s*100)}% ${Math.round(l*100)}%)`:`hsl(40 8% ${Math.round(l*100)}%)`;

// The flow of Reflections, kept as one engine; each variation places a piece by its distance d from the middle.
function flow(root,ctx,o){
 root.classList.add('gf',o.cls);
 const its=ctx.items,n=its.length;
 const covers=its.map((it,i)=>{const front=img(it),down=img(it);down.classList.add('gf-rf');const el=h('div',{className:'gf-cover'},front,down);
  if(o.ceiling){const up=img(it);up.classList.add('gf-rf','up');el.append(up);}root.append(el);return{it,i,el};});
 const info=o.info?h('div',{className:'gf-info'}):null;if(info)root.append(info);
 let W=0,H=0,cw=260,f=Math.floor(n/2),goal=f,from=0,shown=-1;
 function resize(){({W,H}=ctx.size());cw=o.size?o.size(W,H):Math.min((H-90)*.62,W*(W<600?.52:.28));root.style.perspective=Math.round(cw*(o.persp||4.5))+'px';
  covers.forEach(c=>{c.el.style.width=c.el.style.height=cw+'px';});view.wake();}
 const step=()=>cw*(o.drag||.3);
 const drag=press(root,{down:()=>{from=f;},move:dx=>{f=goal=clamp(from-dx/step(),0,n-1);view.wake();},
  end:vx=>{goal=clamp(Math.round(f-vx/step()*.3),0,n-1);view.wake();},
  tap:e=>{const c=covers.find(c=>c.el===e.target.closest('.gf-cover'));if(!c)return;if(c.i===Math.round(f))ctx.open(c.it);else{goal=c.i;view.wake();}}});
 root.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)<=Math.abs(e.deltaY))return;e.preventDefault();goal=clamp(Math.round(goal+Math.sign(e.deltaX)),0,n-1);view.wake();},{passive:false});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();goal=clamp(Math.round(goal)+(e.key==='ArrowRight'?1:-1),0,n-1);view.wake();}else if(e.key==='Enter')ctx.open(its[Math.round(f)]);});
 const view=loop(ctx,(dt,t)=>{
  if(!drag.active)f=ease(f,goal,1-Math.exp(-dt*(ctx.reduced()?60:7)));
  const env={W,H,cw,t,still:ctx.reduced()||drag.active||Math.abs(goal-f)>.02,y:(H-34)*(o.horizon||.44)};
  for(const c of covers){const d=c.i-f,p=o.place(d,env);
   if(!p){c.el.style.visibility='hidden';continue;}c.el.style.visibility='visible';
   c.el.style.transform=`translate3d(${(p.x-cw/2).toFixed(1)}px,${((p.y??env.y)-cw/2).toFixed(1)}px,${(p.z||0).toFixed(1)}px) rotateY(${(p.ry||0).toFixed(2)}deg) scale(${(p.s??1).toFixed(3)})`;
   c.el.style.zIndex=String(p.zi??1000-Math.round(Math.abs(d)*20));c.el.style.opacity=clamp(p.op??1,0,1).toFixed(3);c.el.style.filter=p.filter||'';}
  const k=Math.round(f),it=its[k];ctx.caption(info&&getComputedStyle(info).display!=='none'?'':label(it),it);
  if(k!==shown){shown=k;o.focus?.(it,root);if(info){info.classList.remove('in');void info.offsetWidth;
   const go=h('a',{className:'gf-go',href:it.href||'#',textContent:it.href?'View the piece':'See the photograph'});go.onclick=e=>{if(!it.href){e.preventDefault();ctx.open(it);}};
   info.replaceChildren(h('span',{className:'gf-no',textContent:`${String(k+1).padStart(2,'0')} / ${n}`}),h('b',{className:'gf-nm',textContent:nameOf(it)}),h('span',{className:'gf-pr',textContent:it.price||'Archive, not for sale'}),go);info.classList.add('in');}}
  return Math.abs(goal-f)>.001||drag.active||(o.alive&&!ctx.reduced());
 });
 resize();
 return{resize,wake:view.wake,destroy(){view.stop();}};
}

// Reflections' own layout: flat in the middle, turned 62° at the sides, the far ones packed close.
const side=(d,cw,W,near=.66,far=.19,turn=62)=>{const ad=Math.abs(d),sd=Math.sign(d);
 return{x:W/2+sd*(Math.min(ad,1)*cw*near+Math.max(0,ad-1)*cw*far),z:-Math.min(ad,1)*cw*.5,ry:-clamp(d,-1,1)*turn};};

const arc=(root,ctx)=>flow(root,ctx,{cls:'gf-arc',persp:3.6,place(d,{W,cw}){const a=d*.34;if(Math.abs(a)>1.6)return null;const R=cw*2.3;
 return{x:W/2+Math.sin(a)*R,z:(Math.cos(a)-1)*R,ry:-a*DEG,op:1-Math.max(0,Math.abs(a)-1.2)/.4};}});

const tunnel=(root,ctx)=>flow(root,ctx,{cls:'gf-tunnel',persp:3,drag:.5,horizon:.48,place(d,{W,H,cw}){
 if(d<-1||d>14)return null;
 if(d<0)return{x:W/2,z:-d*cw*1.6,op:1+d*1.4,zi:2000};
 return{x:W/2+d*cw*.34,y:(H-34)*.48-d*cw*.05,z:-d*cw*.6,ry:-Math.min(d,1)*16,op:1-Math.max(0,d-9)/5,zi:1000-Math.round(d*20),filter:d>.5?`brightness(${(1-Math.min(.55,d*.06)).toFixed(2)})`:''};}});

const neon=(root,ctx)=>flow(root,ctx,{cls:'gf-neon',place:(d,{W,cw})=>Math.abs(d)>9?null:{...side(d,cw,W),op:1-Math.max(0,Math.abs(d)-6)/3},
 focus(it,root){root.style.setProperty('--gf-glow',hsl(it,.9,.55));root.style.setProperty('--gf-glow2',hsl(it,.7,.22));}});

const spot=(root,ctx)=>flow(root,ctx,{cls:'gf-spot',place(d,{W,cw}){const ad=Math.abs(d);if(ad>9)return null;
 return{...side(d,cw,W,.7,.21),op:1-Math.max(0,ad-6)/3,filter:ad>.02?`brightness(${(1-Math.min(ad,1)*.86).toFixed(2)})`:''};}});

const cinema=(root,ctx)=>flow(root,ctx,{cls:'gf-cinema',info:true,horizon:.46,persp:6,drag:.55,size:(W,H)=>Math.min((H-120)*.78,W*(W<600?.7:.36)),place(d,{W,cw}){const ad=Math.abs(d),sd=Math.sign(d);if(ad>5)return null;
 return{x:W/2+sd*(Math.min(ad,1)*cw*.86+Math.max(0,ad-1)*cw*.5),s:1-Math.min(ad,1)*.42,filter:ad>.02?`blur(${Math.min(6,ad*4).toFixed(1)}px) brightness(${(1-Math.min(ad,1)*.5).toFixed(2)})`:'',op:1-Math.max(0,ad-3)/2};}});

const turntable=(root,ctx)=>flow(root,ctx,{cls:'gf-turn',alive:true,place(d,{W,cw,t,still}){const ad=Math.abs(d);if(ad>9)return null;const p=side(d,cw,W,.62,.15,70);
 if(ad<1){const spin=still?0:Math.sin(t*.8)*24*(1-ad);p.ry+=spin;}return{...p,op:1-Math.max(0,ad-6)/3};}});

const stack=(root,ctx)=>flow(root,ctx,{cls:'gf-stack',info:true,drag:.4,size:(W,H)=>Math.min((H-90)*.66,W*(W<600?.56:.3)),place(d,{W,cw}){const x0=W<600?W/2:W*.44;
 if(d<-.7||d>13)return null;
 if(d<0)return{x:x0+d*cw*.6,op:1+d*1.6,ry:d*-20};
 return{x:x0+Math.min(d,1)*cw*.7+Math.max(0,d-1)*cw*.15,z:-Math.min(d,1)*cw*.45-Math.max(0,d-1)*cw*.06,ry:-Math.min(d,1)*66,op:1-Math.max(0,d-9)/4};}});

const hall=(root,ctx)=>flow(root,ctx,{cls:'gf-hall',ceiling:true,horizon:.5,size:(W,H)=>Math.min((H-110)*.48,W*(W<600?.48:.25)),place:(d,{W,cw})=>Math.abs(d)>9?null:{...side(d,cw,W),op:1-Math.max(0,Math.abs(d)-6)/3}});

export const VIEWS={arc,tunnel,neon,spot,cinema,turntable,stack,hall};
