'use strict';
// The One World's land and architecture (one-world.html): pure functions shared by the server's simulation
// (one-world-sim.js) and the picture (one-world-view.js). No THREE, no DOM. Metres; y up; north is -z.
//
//   OneWorldShape.land(seed)            -> {height(x,z), wet(x,z), slope(x,z), wood(x,z)}  a land without an edge
//   OneWorldShape.first(rnd, use)       -> a design: the genes of a kind of building
//   OneWorldShape.mutate(d, rnd, arts)  -> its child, a little (sometimes very) different
//   OneWorldShape.parts(d, b)           -> what to draw for one building of that design: a list of simple solids
//   OneWorldShape.work(raw, limit)      -> a landmark somebody dreamed up, made safe and made to stand; or null
//
// Nobody draws these buildings by hand. A design is about twenty numbers. Children of a design differ from it, people
// copy the ones they like, and towns that rarely meet drift apart, so what the cities look like is not decided anywhere.
(function(root){
 const clamp=(n,a=0,b=1)=>n<a?a:n>b?b:n,mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
 const rng=s=>{let a=s>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};};

 // ------------------------------------------------------------------ the land
 function land(seed){
  const s1=(seed*48271)%2147483647|0;
  const hash=(x,z)=>{let h=(Math.imul(x|0,374761393)^Math.imul(z|0,668265263)^s1)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
  const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b);};
  const fbm=(x,z,o)=>{let s=0,a=.5,t=0;for(let k=0;k<o;k++){s+=a*noise(x,z);t+=a;a*=.5;x=x*2.03+17.1;z=z*2.03-9.7;}return s/t;};
  function raw(x,z){
   const roll=fbm(x/190+3,z/190+8,3),far=fbm(x/820-5,z/820+2,2),high=smooth(.6,.8,far);
   let h=4.2+(roll-.5)*13+(noise(x/34,z/34)-.5)*1.1;
   h+=high*(14+70*Math.pow(1-Math.abs(fbm(x/260+40,z/260,4)*2-1),2.2));// mountains, where there are any
   h-=smooth(.4,.27,far)*17;// and seas
   const bend=(noise(x/120+70,z/120)-.5)*.09,r=Math.abs(fbm(x/560+20,z/560-31,2)-.5+bend)*2;// a river wherever this comes to nothing
   return mix(-2.6,h,smooth(.018,.075,r+high*.05));
  }
  // the first fire is lit somewhere good: gentle ground, with water in reach
  let ox=0,oz=0,best=-1e9;
  for(let k=0;k<220;k++){const a=k*2.399963,d=46*Math.sqrt(k),x=Math.cos(a)*d*3,z=Math.sin(a)*d*3;let s=0,wetNear=0;
   for(let i=0;i<24;i++){const q=i*.2618,h=raw(x+Math.cos(q)*70,z+Math.sin(q)*70),g=raw(x+Math.cos(q)*30,z+Math.sin(q)*30),f=raw(x+Math.cos(q)*190,z+Math.sin(q)*190);if(h<0)wetNear++;if(g<1)s-=5;if(g>9)s-=2;s-=Math.abs(g-4)*.2;if(f<0||f>22)s-=.8;}
   s+=wetNear>1&&wetNear<9?9:0;if(raw(x,z)<1.6)s-=60;if(s>best){best=s;ox=x;oz=z;}}
  const height=(x,z)=>raw(x+ox,z+oz);
  return {height,wet:(x,z)=>height(x,z)<.35,slope:(x,z)=>Math.hypot(height(x+2,z)-height(x-2,z),height(x,z+2)-height(x,z-2))/4,wood:(x,z)=>smooth(.47,.62,fbm((x+ox)/95+200,(z+oz)/95,3)),noise:(x,z)=>noise(x+ox,z+oz)};
 }

 // ------------------------------------------------------------------ designs
 const PLANS=['long house','round house','six-sided house','cross','court','corner house','terrace'];
 const ROOFS=['flat','gable','hip','dome','cone','tiers','spire','garden','vault','sawtooth','crown'];
 const MATS=['timber','clay','stone','brick','iron','glass','concrete','living wall','lightstone'];
 // colours people can make at the start; more come with the arts
 const EARTH=[[.78,.66,.48],[.86,.79,.66],[.62,.5,.38],[.7,.42,.3],[.55,.53,.49],[.9,.86,.78],[.47,.36,.27]];
 const ROOF=[[.66,.5,.28],[.5,.33,.2],[.62,.3,.19],[.38,.36,.35],[.44,.29,.2]];
 const NEEDS={dome:'dome',vault:'arch',garden:'garden',sawtooth:'iron',spire:'stone',crown:'crown',tiers:'joinery'},MATNEED=['','','stone','brick','iron','glass','concrete','garden','light'];
 const pick=(a,r)=>a[Math.floor(r()*a.length)];
 const hsl=(h,s,l)=>{h=((h%1)+1)%1;const f=n=>{const k=(n+h*12)%12;return l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1));};return [f(0),f(8),f(4)];};
 const r2=n=>Math.round(n*100)/100,col=c=>c.map(v=>r2(clamp(v)));
 function first(r,use='home'){
  return {use,plan:r()<.6?0:1,w:r2(mix(5,7.5,r())),d:r2(mix(5,8,r())),fh:2.7,taper:0,step:0,twist:0,roof:r()<.6?1:4,rh:r2(mix(.5,1,r())),eave:r2(mix(.2,.7,r())),mat:r()<.5?0:1,c:[col(pick(EARTH,r)),col(pick(EARTH,r)),col(pick(ROOF,r).map(v=>v*mix(.85,1.15,r())))],posts:0,porch:r()<.3?1:0,turret:0,chim:r()<.5?1:0,balc:0,win:r2(mix(.2,.45,r())),band:0,fin:0,gen:0};
 }
 // the most of each gene the arts allow
 function limits(arts){const h=k=>arts?.[k]||0;return {plans:h('stone')?7:h('joinery')?4:2,size:9+4*(h('arch')?1:0)+4*(h('iron')?1:0)+Math.min(14,2*h('span')),taper:h('stone')?.5:.12,twist:h('steel')?.09+.02*Math.min(6,h('twist')):0,colour:h('dye')||0};}
 function mutate(p,r,arts={}){
  const d={...p,c:p.c.map(c=>c.slice()),gen:(p.gen||0)+1},L=limits(arts),n=1+Math.floor(r()*3)+(r()<.12?4:0),can=k=>!k||arts[k];
  const roofs=ROOFS.map((_,i)=>i).filter(i=>can(NEEDS[ROOFS[i]])),mats=MATS.map((_,i)=>i).filter(i=>can(MATNEED[i]));
  for(let k=0;k<n;k++)switch(Math.floor(r()*17)){
   case 0:d.plan=Math.floor(r()*L.plans);break;
   case 1:d.w=r2(clamp(d.w*mix(.75,1.4,r()),4,L.size));break;
   case 2:d.d=r2(clamp(d.d*mix(.75,1.4,r()),4,L.size));break;
   case 3:d.fh=r2(clamp(d.fh+mix(-.4,.6,r()),2.4,4.6));break;
   case 4:d.taper=r2(clamp(d.taper+mix(-.15,.22,r()),-.1,L.taper));break;
   case 5:d.step=arts.stone?Math.floor(r()*6):0;break;
   case 6:d.twist=r2(clamp(d.twist+mix(-.05,.06,r()),-L.twist,L.twist));break;
   case 7:case 8:d.roof=pick(roofs,r);break;
   case 9:d.rh=r2(clamp(d.rh*mix(.6,1.6,r()),.25,arts.iron?2.6:1.5));d.eave=r2(clamp(d.eave+mix(-.4,.5,r()),0,1.6));break;
   case 10:d.mat=pick(mats,r);break;
   case 11:{const i=Math.floor(r()*3),old=d.c[i];d.c[i]=L.colour?col(hsl(r(),mix(.08,.2+.075*Math.min(5,L.colour),r()),mix(.32,.85,r()))):col(old.map((v,j)=>mix(v,pick(EARTH,r)[j],.5)));break;}
   case 12:d.posts=r()<.5?0:1+Math.floor(r()*3);break;
   case 13:d.porch=r()<.5?0:1;d.chim=r()<.5?0:1;break;
   case 14:d.turret=arts.joinery?Math.floor(r()*5):0;break;
   case 15:d.balc=arts.joinery?Math.floor(r()*3):0;d.win=r2(clamp(d.win+mix(-.2,.3,r()),.12,.9));break;
   case 16:d.band=Math.floor(r()*4);d.fin=arts.iron?Math.floor(r()*4):0;break;
  }
  return d;
 }
 const footprint=(d,s=1)=>({w:d.plan===6?d.w*1.7*s:d.w*s,d:d.d*s});

 // what one building is made of. A part: [solid, x,y,z, w,h,d, yaw, material, r,g,b, windows]. y is the underside. The heaviest
 // parts come first, so a far building can be drawn with the first two or three.
 const BOX=0,CYL=1,CONE=2,PYR=3,GABLE=4,DOME=5,BALL=6,RING=7,ARCH=8,HEX=9,SOLIDS=['box','cylinder','cone','pyramid','gable','dome','ball','ring','arch','hexagon'];
 function parts(d,b){
  if((b.f|0)>6&&d.mat<2)d={...d,mat:d.mat?6:3};// nobody trusts timber that high
  const r=rng((b.s||1)*7919+13),out=[],[A,B,C]=d.c,F=Math.max(1,b.f|0),W=b.w||d.w,D=b.d||d.d,H=F*d.fh;
  const jit=(c,k=.07)=>{const l=1+(r()-.5)*k*3;return c.map(v=>clamp(v*l*(1+(r()-.5)*k*2)));},wall=jit(A),trim=jit(B),roof=jit(C),tall=F>5;
  const add=(s,x,y,z,w,h,e,yaw,m,c,win=0)=>out.push([s,r2(x),r2(y),r2(z),r2(w),r2(h),r2(e),r2(yaw),m,r2(c[0]),r2(c[1]),r2(c[2]),win]);
  const body=d.plan===1?CYL:d.plan===2?HEX:BOX;
  // the body goes up in stages: each one a little narrower (taper), set back (step) or turned (twist)
  const stages=F<=2&&!d.twist?1:clamp(Math.ceil(F/(d.step>1?d.step:d.twist||Math.abs(d.taper)>.05?3:F)),1,14),per=F/stages;let top=[W,D,0];
  const one=(cx,cz,w,e,hh,face)=>{let y=0;for(let k=0;k<stages;k++){const q=k/Math.max(1,stages),s=Math.max(.3,1-d.taper*q-(d.step>1?.09*k:0)),fl=per*(hh/H)*d.fh,yaw=d.twist*k*per;
    add(body,cx,y,cz,w*s,fl,e*s,yaw,d.mat,wall,d.win);if(d.band&&(stages>1||d.band>1))add(body,cx,y+fl-.22,cz,w*s+.3,.22,e*s+.3,yaw,2,trim);y+=fl;top=[w*s,e*s,yaw];}return y;};
  const lid=(cx,cz,w,e,y,yaw,small)=>{const o=d.eave*2,m=Math.min(w,e),rr=d.rh*m*.55,R=ROOFS[d.roof];
   if(R==='flat'){add(body,cx,y,cz,w+o*.4,.35,e+o*.4,yaw,2,trim);if(tall&&!small)add(BOX,cx+w*.15,y+.3,cz,w*.3,1.8,e*.3,yaw,6,trim);}
   else if(R==='gable'){if(body===BOX)add(GABLE,cx,y,cz,w+o,rr,e+o,yaw,0,roof);else add(CONE,cx,y,cz,w+o,rr*1.2,e+o,yaw,0,roof);}
   else if(R==='hip')add(body===BOX?PYR:CONE,cx,y,cz,w+o,rr,e+o,yaw,0,roof);
   else if(R==='cone')add(body===BOX?PYR:CONE,cx,y,cz,w+o,rr*1.5,e+o,yaw,0,roof);
   else if(R==='dome'){add(DOME,cx,y,cz,w*.96,m*.5*Math.max(.6,d.rh),e*.96,yaw,d.mat===5?5:2,roof);if(!small)add(CONE,cx,y+m*.48*Math.max(.6,d.rh),cz,.5,1.6,.5,0,4,trim);}
   else if(R==='tiers'){let yy=y;const n=2+Math.round(d.rh);for(let k=0;k<n;k++){const s=1-k*.24;add(body===BOX?PYR:CONE,cx,yy,cz,(w+o+.8)*s,rr*.6,(e+o+.8)*s,yaw,0,roof);yy+=rr*.42;}}
   else if(R==='spire'){add(PYR,cx,y,cz,w*.8,m*(.9+d.rh*1.3),e*.8,yaw,4,roof);}
   else if(R==='garden'){add(body,cx,y,cz,w+.4,.6,e+.4,yaw,2,trim);for(let k=0;k<(small?1:4);k++)add(BALL,cx+(r()-.5)*w*.6,y+.4,cz+(r()-.5)*e*.6,1.3+r(),1.3+r(),1.3+r(),0,7,[.34+r()*.08,.46+r()*.09,.26]);}
   else if(R==='vault')add(CYL,cx,y-m*.25,cz,m*.99,Math.max(w,e),m*.99,yaw+(w>e?0:1.5708),d.mat===5?5:4,roof,-1);// lying down
   else if(R==='sawtooth'){const n=Math.max(2,Math.round(e/4));for(let k=0;k<n;k++)add(GABLE,cx,y,cz+(k+.5)/n*e-e/2,w,1.4,e/n,yaw,k%2?5:4,roof);}
   else if(R==='crown'){const n=8;for(let k=0;k<n;k++){const a=k/n*6.283;add(PYR,cx+Math.cos(a)*w*.42,y,cz+Math.sin(a)*e*.42,1,m*.35*d.rh+1,1,a,8,roof);}}
   return y;};
  if(d.plan===3){one(0,0,W,D*.42,H);const y=one(0,0,W*.42,D,H);lid(0,0,W,D*.42,y,0,true);lid(0,0,W*.42,D,y,0);}
  else if(d.plan===4){const t=Math.min(W,D)*.27;one(0,-D/2+t/2,W,t,H);one(0,D/2-t/2,W,t,H*.8);one(-W/2+t/2,0,t,D-t*2,H*.9);one(W/2-t/2,0,t,D-t*2,H*.9);lid(0,-D/2+t/2,W,t,H,0);lid(0,D/2-t/2,W,t,H*.8,0,true);add(BALL,0,0,0,2.4,2.8,2.4,0,7,[.26,.45,.22]);}
  else if(d.plan===5){const y=one(-W*.22,0,W*.56,D,H);one(W*.26,-D*.22,W*.48,D*.56,H*.72);lid(-W*.22,0,W*.56,D,y,0);lid(W*.26,-D*.22,W*.48,D*.56,H*.72,1.5708*0,true);}
  else if(d.plan===6){const n=3,w=W/n;for(let k=0;k<n;k++){const hh=H*(1-.12*((b.s+k)%3)),y=one(-W/2+w*(k+.5),0,w*.98,D,hh);lid(-W/2+w*(k+.5),0,w*.98,D,y,0,k>0);}}
  else{const y=one(0,0,W,D,H);lid(0,0,top[0],top[1],y,top[2]);}
  if(d.posts){const n=2+d.posts*2,h=Math.min(H,d.fh*(1+(d.posts>1&&F>1?1:0)));for(let k=0;k<n;k++)add(CYL,-W/2+(k+.5)/n*W,0,D/2+1.1,.42,h,.42,0,2,trim);add(BOX,0,h,D/2+.8,W+.4,.35,2,0,2,trim);}
  else if(d.porch)add(GABLE,0,Math.min(H,d.fh)*.86,D/2+.7,Math.min(3.4,W*.6),.8,1.8,0,0,roof);
  for(let k=0;k<d.turret&&k<4;k++){const sx=k%2?1:-1,sz=k<2?1:-1,h=H*(1.05+.12*k);add(CYL,sx*W*.47,0,sz*D*.47,2.1,h,2.1,0,d.mat,wall,d.win*.5);add(CONE,sx*W*.47,h,sz*D*.47,2.7,2.4*Math.max(.6,d.rh),2.7,0,0,roof);}
  if(d.balc&&F>1)for(let k=1;k<Math.min(F,8);k+=d.balc>1?1:2)add(BOX,0,k*d.fh-.1,D/2+.5,W*.7,.22,1.1,0,2,trim);
  if(d.fin&&F>3)for(let k=0;k<d.fin+1;k++)add(BOX,-W/2+(k+.5)/(d.fin+1)*W,0,D/2+.1,.25,H,.5,0,4,trim);
  if(d.chim&&!tall)add(BOX,W*.26,H*.6,-D*.2,.7,H*.4+d.rh*Math.min(W,D)*.5+.5,.7,0,3,trim);
  return out;
 }
 const tall=(d,b)=>Math.max(...parts(d,b).map(p=>p[2]+p[5]));

 // ------------------------------------------------------------------ landmarks
 // `raw` comes from a mind (server/one-world-mind.mjs) or from dream(). Nothing in it is trusted: numbers are clamped, words
 // trimmed, and any part that neither stands on the ground nor on another part is let down until it does.
 const words=(s,n)=>String(s||'').replace(/[^\p{L}\p{N} ,.'’;:!?()-]/gu,'').replace(/\s+/g,' ').trim().slice(0,n);
 function work(raw,limit={}){
  if(!raw||typeof raw!=='object'||!Array.isArray(raw.parts))return null;
  const R=limit.r||13,HH=limit.h||24,out=[];
  for(const p of raw.parts.slice(0,48)){
   if(!p||typeof p!=='object')continue;let s=SOLIDS.indexOf(String(p.solid||p.s||'box').toLowerCase());if(s<0)s=0;
   const N=(v,d,a,b)=>{v=Number(v);return r2(clamp(Number.isFinite(v)?v:d,a,b));};
   const w=N(p.w,3,.3,R*2),h=N(p.h,3,.2,HH),d=N(p.d??p.w,w,.3,R*2),x=N(p.x,0,-R+w/2>0?0:-R+w/2,R-w/2<0?0:R-w/2),z=N(p.z,0,-R+d/2>0?0:-R+d/2,R-d/2<0?0:R-d/2),y=N(p.y,0,0,HH-.2);
   let m=MATS.indexOf(String(p.material||'').toLowerCase());if(m<0)m=2;
   let c=p.colour||p.color;if(typeof c==='string'&&/^#?[0-9a-f]{6}$/i.test(c)){const n=parseInt(c.replace('#',''),16);c=[(n>>16)/255,(n>>8&255)/255,(n&255)/255];}
   if(!Array.isArray(c)||c.length<3||c.some(v=>!Number.isFinite(+v)))c=[.76,.72,.64];
   out.push([s,x,y,z,w,Math.min(h,HH-y),d,N(p.turn,0,-3.15,3.15),m,...col(c.map(Number)),p.windows?.4:0]);
  }
  if(out.length<3)return null;
  const held=[];out.sort((a,b)=>a[2]-b[2]);
  for(const p of out){let under=0;for(const q of held)if(Math.abs(p[1]-q[1])<(p[4]+q[4])/2&&Math.abs(p[3]-q[3])<(p[6]+q[6])/2)under=Math.max(under,Math.min(p[2],q[2]+q[5]*(q[0]===RING||q[0]===ARCH||q[0]===DOME||q[0]===BALL?.94:1)));if(p[2]>under+.05)p[2]=r2(under);held.push(p);}
  const high=Math.max(...held.map(p=>p[2]+p[5])),wide=Math.max(...held.map(p=>Math.max(Math.abs(p[1])+p[4]/2,Math.abs(p[3])+p[6]/2)));
  if(high<3)return null;
  held.sort((a,b)=>b[4]*b[5]*b[6]-a[4]*a[5]*a[6]);
  return {name:words(raw.name,44)||'The Unnamed Work',what:words(raw.what||raw.purpose,120),why:words(raw.why||raw.story,220),parts:held,h:r2(high),r:r2(Math.min(R,wide))};
 }
 // a landmark from no mind but chance: a symmetry, some tiers, a motif, a crown
 function dream(r,limit={},palette){
  const R=limit.r||12,H=limit.h||20,n=pick([3,4,5,6,8,12],r),tiers=1+Math.floor(r()*4),P=[],cs=palette||[[.8,.76,.68],[.6,.55,.5],[.75,.5,.3]],mat=()=>pick(['stone','brick','timber',...(limit.mats||[])],r),m1=mat(),m2=mat();
  const put=(solid,x,y,z,w,h,d,c,material=m1,turn=0)=>P.push({solid,x,y,z,w,h,d,turn,material,colour:c});
  let y=0,w=R*mix(.9,1.9,r());const base=pick(['cylinder','box','hexagon'],r);
  for(let k=0;k<tiers;k++){const h=mix(.5,H*.16,r());put(base,0,y,0,w,h,w,cs[k%2],m1,r()<.3?k*.4:0);y+=h;w*=mix(.55,.88,r());}
  const motif=pick(['pillars','arches','spires','petals','stair','balls'],r),rad=w*.42,ph=H*mix(.2,.5,r());
  for(let k=0;k<n;k++){const a=k/n*6.2832,x=Math.cos(a)*rad,z=Math.sin(a)*rad;
   if(motif==='pillars')put('cylinder',x,y,z,.8,ph,.8,cs[1],m2);
   else if(motif==='arches')put('arch',x,y,z,rad*4/n+1,ph*.8,.8,cs[1],m2,1.5708-a);
   else if(motif==='spires')put('pyramid',x,y,z,1.4,ph*(k%2?1:.6),1.4,cs[2],m2,a);
   else if(motif==='petals')put('box',x,y,z,.5,ph,rad*3.6/n,cs[1],m2,-a);
   else if(motif==='stair')put('box',x,y,z,1.8,ph*(k+1)/n,1.8,cs[1],m2,-a);
   else put('ball',x,y,z,1.8,1.8,1.8,cs[2],m2);}
  if(motif==='pillars'){put(base,0,y+ph,0,w*1.05,.7,w*1.05,cs[0],m1);y+=ph+.7;}
  const crown=pick(['dome','cone','pyramid','ball','ring','tower'],r),q=Math.max(1.6,rad*mix(.7,1.5,r()));
  if(crown==='tower'){const t=H*mix(.3,.6,r());put('cylinder',0,y,0,q,t,q,cs[0],m1);put('cone',0,y+t,0,q*1.3,q*1.5,q*1.3,cs[2],m2);}
  else put(crown,0,y,0,q*1.4,crown==='dome'?q*.8:q*1.5,crown==='ring'?1:q*1.4,cs[2],m2);
  return {parts:P};
 }
 root.OneWorldShape={land,first,mutate,parts,footprint,limits,work,dream,tall,rng,hsl,words,PLANS,ROOFS,MATS,SOLIDS,clamp,mix,smooth};
})(typeof window!=='undefined'?window:globalThis);
