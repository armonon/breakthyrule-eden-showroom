'use strict';
// The One World: a single world that everybody watches and nobody steers, lived by the game server (server/one-world.mjs).
// It starts as one fire and a few people on a land without an edge, and it does not stop. No THREE, no DOM, no clock of its
// own: a beat is ten seconds, and the same seed, the same beats and the same dreams always give the same world. So when the
// server has been off, the beats it missed are lived again on waking, and no time is lost.
//
//   const w=OneWorldSim.create({seed, names, saved});
//   w.beat()                         ten seconds go by
//   w.wish() / w.give(id, raw)       the landmark somebody is trying to imagine / what a mind imagined for them
//   w.now(since) w.region(key) w.save()
//
//   time     144 beats are a day (24 minutes), 60 days a year: a year goes by in one real day
//   towns    lay their own streets, each by its own habits; when one is full, some of its people walk off and found another
//   houses   are built from designs with genes (one-world-shape.js); children differ, towns copy what they like
//   arts     are found one after another: some thirty known ones, then ones nobody has a list of
//   pages    with create({pages}) (one-world-pages.js) somebody now and then reads a page of an old book, and their town
//            builds what it tells of; neighbours may copy a house they like, and its children drift like any other design
//   people   a few in each town are known by name: they invent, lead, grow old, and leave children with half their taste
(function(root){
 const G=root.OneWorldShape,{clamp,mix}=G,VERSION=1,DAY=144,YEAR=DAY*60,CELL=32,REGION=128;
 // per: people for each one of them; at: how big a town must be; need: an art
 const USES={
  home:{name:'house',size:1,fl:1},field:{name:'field'},
  workshop:{name:'workshop',at:9,per:44,size:1.15,fl:.6},hall:{name:'hall',at:14,per:700,size:1.7,fl:.6},granary:{name:'granary',at:18,per:190,size:1.2,fl:.5},shrine:{name:'shrine',at:22,per:300,size:1.25,fl:.6},
  market:{name:'market',at:30,per:210,size:1.7,fl:.35},inn:{name:'inn',at:42,per:320,size:1.3,fl:1},school:{name:'school',at:55,per:300,size:1.6,fl:.6},garden:{name:'garden',at:70,per:240},
  tower:{name:'watchtower',at:85,per:900,size:.8,fl:2.4},bath:{name:'bath house',at:110,per:700,size:1.6,fl:.35,need:'arch'},library:{name:'library',at:140,per:1500,size:1.8,fl:.8,need:'press'},
  theatre:{name:'theatre',at:190,per:1600,size:2.1,fl:.5},hospital:{name:'hospital',at:240,per:1500,size:2,fl:1},observatory:{name:'observatory',at:320,per:5200,size:1.5,fl:1,need:'glass'},
  factory:{name:'works',at:260,per:560,size:2.3,fl:.5,need:'iron'},station:{name:'station',at:420,per:4200,size:2.5,fl:.4,need:'rail'},office:{name:'counting house',at:520,per:380,size:1.7,fl:1.5,need:'steel'}};
 // [key, name, what it does]. The key is what the shapes look at; found again (span, high, dye, twist, light) it goes further.
 const ARTS=[['joinery','Joinery','beams pegged into frames: bigger plans, balconies, corner towers'],['dye','Dyes','walls in colours the ground does not have'],['stone','Cut stone','walls that stand higher, and stages set back one above another'],['wheel','The wheel','carts on the streets'],['brick','Fired brick','clay that does not melt in the rain'],['arch','The arch','wider rooms, vaults, bath houses'],['press','The press','libraries, and arts found sooner'],['dome','The dome','a roof with nothing under it'],['glass','Window glass','light indoors; observatories'],['lamp','Street lamps','streets lit after dark'],['garden','Roof gardens','trees where the rain falls'],['iron','Iron frames','works, fins and sawtooth roofs'],['high','The hoist','houses two floors higher'],['crown','Crowned roofs','points of lightstone round the top'],['rail','Rails','stations'],['concrete','Concrete','stone that can be poured'],['steel','Steel','towers, and counting houses to fill them'],['light','Lightstone','walls that keep the day and give it back at night'],['twist','The turning frame','towers that turn as they rise'],['high','The lift','nobody minds the stairs'],['span','Long spans','rooms as wide as squares'],['dye','Glazes','colours that do not fade']];
 const MORE={high:['higher towers',['lift','frame','pier','mast']],span:['wider halls',['truss','shell','net','cable']],dye:['new colours',['glaze','enamel','stain','lustre']],twist:['stranger towers',['frame','joint','spiral','hinge']],light:['brighter nights',['lamp','lens','thread','mirror']]};
 const HOWS=['folded','hanging','breathing','woven','floating','singing','silent','braided','hollow','living','patient','mirrored','salt','wind','tide','cold','double','leaning','river','star'];
 const STREETS={grid:'straight streets that cross',ring:'rings round the first fire',wander:'streets that wander',land:'streets that follow the ground'};
 const TASTES=['high','round','wide','bright','ornate','open'],TASTE_WORDS={high:'height',round:'round things',wide:'wide rooms',bright:'colour',ornate:'ornament',open:'light and windows'};
 const JOBS=['builder','mason','carpenter','weaver','teacher','healer','farmer','singer','potter','smith','stargazer','cook'];
 const A1=['Am','Bel','Cor','Da','El','Fen','Gal','Ha','Is','Jo','Ka','Lu','Mar','Na','Or','Pa','Qui','Ro','Sa','Ta','Ul','Ve','Wil','Ya','Zo','Im','Ne','Ti','Ra','Mi'],A2=['a','an','ara','el','en','eth','ia','ila','in','io','ira','is','o','ola','on','or','us','una','ya','em','ett','une','ien','os'];
 const T1=['Ash','Bright','Cold','Deep','Early','Far','Green','High','Iron','Kind','Lantern','Long','Low','Many','New','Old','Open','Quiet','Red','River','Salt','Second','Slow','Stone','Sun','Tall','Three','White','Wide','Wind'],T2=['bank','bridge','brook','court','dale','doors','ferry','field','fires','ford','gate','grove','harbour','hearth','hill','hollow','landing','market','meadow','mills','rest','ridge','roofs','steps','stones','wells','wharf','yard'];

 function create({seed=1,names=[],saved=null,pages=null}={}){
  const S=saved&&saved.v===VERSION?JSON.parse(JSON.stringify(saved)):{v:VERSION,seed,rng:(seed*2654435761)>>>0||7,beat:0,id:1,cities:[],roads:[],b:[],d:[],people:[],works:[],arts:{},found:[],know:0,dreams:{},news:[],story:[],stats:{built:0,raised:0,lost:0,dead:0},nextWork:Math.round(YEAR*.12),wish:null};
  const L=G.land(S.seed),rnd=()=>{let a=S.rng=(S.rng+0x6D2B79F5)>>>0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};
  const pick=a=>a[Math.floor(rnd()*a.length)],dist=(a,b,c,d)=>Math.hypot(a-c,b-d),cap=s=>s[0].toUpperCase()+s.slice(1),year=(b=S.beat)=>Math.floor(b/YEAR)+1;
  const wpick=(a,w)=>{let t=0;for(const x of a)t+=Math.max(0,w(x));if(t<=0)return null;t*=rnd();for(const x of a){t-=Math.max(0,w(x));if(t<=0)return x;}return a[a.length-1];};

  // ---------------------------------------------------------------- where everything is (rebuilt on loading, never saved)
  const cells=new Map(),streets=new Map(),regions=new Map(),byB=new Map(),byD=new Map(),byP=new Map(),byC=new Map(),byW=new Map();
  const ck=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL),rk=(x,z)=>Math.floor(x/REGION)+','+Math.floor(z/REGION);
  const region=k=>{let r=regions.get(k);if(!r)regions.set(k,r={v:0,b:new Set(),r:[]});return r;},touch=(x,z)=>{region(rk(x,z)).v=S.beat+1;};
  const into=(m,k,o)=>{const a=m.get(k);if(a)a.push(o);else m.set(k,[o]);},near=(m,x,z,R)=>{const out=[];for(let i=Math.floor((x-R)/CELL);i<=Math.floor((x+R)/CELL);i++)for(let j=Math.floor((z-R)/CELL);j<=Math.floor((z+R)/CELL);j++){const a=m.get(i+','+j);if(a)out.push(...a);}return out;};
  const indexB=b=>{byB.set(b.i,b);into(cells,ck(b.x,b.z),b);const r=region(rk(b.x,b.z));r.b.add(b);r.v=Math.max(r.v,b.v||0);};
  const indexR=s=>{const n=Math.ceil(dist(s.a,s.b,s.c,s.d)/CELL)*2,seen=new Set();for(let k=0;k<=n;k++){const key=ck(mix(s.a,s.c,k/n),mix(s.b,s.d,k/n));if(!seen.has(key)){seen.add(key);into(streets,key,s);}}const r=region(rk((s.a+s.c)/2,(s.b+s.d)/2));r.r.push(s);r.v=Math.max(r.v,s.t+1);};
  for(const b of S.b)indexB(b);for(const s of S.roads)indexR(s);for(const d of S.d)byD.set(d.i,d);for(const p of S.people)byP.set(p.i,p);for(const c of S.cities)byC.set(c.i,c);for(const w of S.works)byW.set(w.i,w);
  for(const k in S.rv||{})region(k).v=S.rv[k];delete S.rv;
  const making=new Set(S.b.filter(b=>!b.in&&b.st===0));
  const dropB=b=>{byB.delete(b.i);making.delete(b);if(b.st===0){const c=byC.get(b.c);if(c){if(c.count[b.u])c.count[b.u]--;if(b.in)c.beds-=bedsIn(b);}}const a=cells.get(ck(b.x,b.z));a?.splice(a.indexOf(b),1);region(rk(b.x,b.z)).b.delete(b);touch(b.x,b.z);const i=S.b.indexOf(b);if(i>=0){S.b[i]=S.b[S.b.length-1];S.b.pop();}};
  const change=b=>{b.v=S.beat+1;touch(b.x,b.z);};

  // two turned boxes; and a street against a box
  const boxes=(p,q,gap)=>{const dx=q.x-p.x,dz=q.z-p.z,rr=Math.hypot(p.w,p.d)/2+Math.hypot(q.w,q.d)/2+gap;if(dx*dx+dz*dz>rr*rr)return false;
   for(const [m,n] of [[p,q],[q,p]]){const c=Math.cos(m.y),s=Math.sin(m.y),k=n.y-m.y,cc=Math.abs(Math.cos(k)),ss=Math.abs(Math.sin(k)),lx=Math.abs(dx*c-dz*s),lz=Math.abs(dx*s+dz*c);if(lx>m.w/2+(n.w*cc+n.d*ss)/2+gap||lz>m.d/2+(n.w*ss+n.d*cc)/2+gap)return false;}return true;};
  const crosses=(s,b,gap)=>{const c=Math.cos(b.y),n=Math.sin(b.y),f=(x,z)=>[(x-b.x)*c-(z-b.z)*n,(x-b.x)*n+(z-b.z)*c],p=f(s.a,s.b),q=f(s.c,s.d),h=[b.w/2+gap+s.w/2,b.d/2+gap+s.w/2];let t0=0,t1=1;
   for(let k=0;k<2;k++){const d=q[k]-p[k];if(Math.abs(d)<1e-6){if(Math.abs(p[k])>h[k])return false;}else{let a=(-h[k]-p[k])/d,e=(h[k]-p[k])/d;if(a>e)[a,e]=[e,a];t0=Math.max(t0,a);t1=Math.min(t1,e);if(t0>t1)return false;}}return true;};
  // may this box stand here? Fields give way, and are handed back to be ploughed under.
  function room(o,gap=.9,own=null,low=0){const R=Math.hypot(o.w,o.d)/2,under=[];
   for(const [a,b] of [[0,0],[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){const c=Math.cos(o.y),s=Math.sin(o.y),x=o.x+a*o.w*c+b*o.d*s,z=o.z-a*o.w*s+b*o.d*c;const h=L.height(x,z);if(h<.9||h>60||L.slope(x,z)>.42)return null;}
   for(const b of near(cells,o.x,o.z,R+40))if(b!==own&&boxes(o,b,b.u==='field'?0:gap)){if(b.u==='field'&&o.u!=='field'&&o.u!=='garden')under.push(b);else if(low&&b.f<=low&&!b.wk&&b.in&&b.c===own?.c&&(b.u==='home'||b.st))under.push(b);else return null;}
   for(const s of near(streets,o.x,o.z,R+8))if(crosses(s,o,.5))return null;return under;}

  // ---------------------------------------------------------------- telling
  function tell(text,x,z,big=0,kind=''){const e={k:++S.id,t:S.beat,text,x:Math.round(x),z:Math.round(z),big,kind};S.news.push(e);if(S.news.length>70)S.news.shift();if(big){S.story.push(e);if(S.story.length>1500){const i=S.story.findIndex((q,n)=>n>40&&q.big<2);S.story.splice(i<0?40:i,1);}}}

  // ---------------------------------------------------------------- people known by name
  const nameUsed=n=>S.people.some(p=>p.n===n);
  function newName(){for(let k=0;k<30;k++){const n=pick(A1)+pick(A2);if(!nameUsed(n))return n;}return pick(A1)+pick(A2)+' the Younger';}
  function person(c,{name,parents=[],age=18+rnd()*22}={}){const t={};for(const k of TASTES){const h=parents.length?parents.reduce((s,p)=>s+p.t[k],0)/parents.length:0;t[k]=Math.round(clamp(h*.75+(rnd()*2-1)*(parents.length?.6:.9),-1,1)*100)/100;}
   const p={i:++S.id,n:name||newName(),c:c.i,born:S.beat-Math.round(age*YEAR),dies:0,job:pick(JOBS),t,made:0,kin:parents[0]?.n||''};p.dies=p.born+Math.round((58+rnd()*38)*YEAR);if(p.dies<S.beat+YEAR*4)p.dies=S.beat+Math.round((4+rnd()*22)*YEAR);S.people.push(p);byP.set(p.i,p);return p;}
  const folk=c=>S.people.filter(p=>p.c===c.i),age=p=>Math.floor((S.beat-p.born)/YEAR);
  const likes=p=>{const k=TASTES.slice().sort((a,b)=>Math.abs(p.t[b])-Math.abs(p.t[a]))[0];return (p.t[k]>0?'loves ':'has no time for ')+TASTE_WORDS[k];};

  // ---------------------------------------------------------------- towns
  function townName(){for(let k=0;k<60;k++){const n=pick(T1)+pick(T2);if(!S.cities.some(c=>c.n===n))return n;}return 'New '+pick(S.cities).n;}
  function town(x,z,from,name){const plan=from&&rnd()<.4?from.plan:pick(Object.keys(STREETS)),a=rnd()*6.283;
   const c={i:++S.id,n:name||townName(),x:Math.round(x),z:Math.round(z),t:S.beat,from:from?.i||0,plan,a,pop:0,beds:0,luck:.4,tips:[],lots:[],cat:{},mayor:0,sent:S.beat,count:{},peak:0,dead:0,works:0};
   if(from)for(const u in from.cat)c.cat[u]=from.cat[u].slice(-2);
   S.cities.push(c);byC.set(c.i,c);const n=plan==='grid'?4:3+Math.floor(rnd()*3);for(let k=0;k<n;k++)c.tips.push({x:c.x+Math.cos(a+k/n*6.283)*5,z:c.z+Math.sin(a+k/n*6.283)*5,a:a+k/n*6.283,n:0,turn:0});return c;}
  // places to build along a street: [x, z, 0, side, times refused, the street's direction]
  function lots(c,s){const l=dist(s.a,s.b,s.c,s.d),dx=(s.c-s.a)/l,dz=(s.d-s.b)/l,r=(n,k)=>Math.round(n*k)/k;for(let q=5;q<l-3;q+=6+rnd()*2)for(const e of [1,-1])c.lots.push([r(s.a+dx*q,10),r(s.b+dz*q,10),0,e,0,r(dx,1000),r(dz,1000)]);}
  function pave(c,x0,z0,x1,z1,w,kind=''){const s={i:++S.id,a:Math.round(x0*10)/10,b:Math.round(z0*10)/10,c:Math.round(x1*10)/10,d:Math.round(z1*10)/10,w,o:c.i,t:S.beat,k:kind};
   for(const b of near(cells,(x0+x1)/2,(z0+z1)/2,dist(x0,z0,x1,z1)/2+40).slice())if(crosses(s,b,.3)){if(b.u==='field'||b.u==='garden')dropB(b);else return null;}
   S.roads.push(s);indexR(s);region(rk((x0+x1)/2,(z0+z1)/2)).v=S.beat+1;if(kind!=='bridge'&&kind!=='way')lots(c,s);return s;}
  const meet=(p,q)=>{const d=(p.c-p.a)*(q.d-q.b)-(p.d-p.b)*(q.c-q.a);if(Math.abs(d)<1e-6)return null;const t=((q.a-p.a)*(q.d-q.b)-(q.b-p.b)*(q.c-q.a))/d,u=((q.a-p.a)*(p.d-p.b)-(q.b-p.b)*(p.c-p.a))/d;return t>.02&&t<1&&u>=0&&u<=1?t:null;};
  // one more length of street
  function extend(c){
   for(let tries=0;tries<14;tries++){
    if(!c.tips.length){const own=S.roads.filter(s=>s.o===c.i&&s.k==='');if(!own.length)return false;const s=wpick(own,q=>12+dist(q.a,q.b,c.x,c.z))||own[0],a=Math.atan2(s.d-s.b,s.c-s.a)+(rnd()<.5?1.5708:-1.5708),m=.3+rnd()*.4;c.tips.push({x:mix(s.a,s.c,m),z:mix(s.b,s.d,m),a,n:1,turn:0,src:s.i});}
    const i=c.tips.indexOf(wpick(c.tips,t=>1/(12+dist(t.x,t.z,c.x,c.z)))),t=c.tips[i];c.tips.splice(i,1);const len=16+rnd()*13;let a=t.a+t.turn*len;
    if(c.plan==='wander')a+=(rnd()+rnd()-1)*.75;else if(c.plan==='grid')a=t.a;else if(c.plan==='ring'&&!t.turn)a+=(rnd()-.5)*.12;
    if(c.plan==='land'){const h=L.height(t.x,t.z);let best=1e9,ba=a;for(let k=-3;k<=3;k++){const q=a+k*.2,s=Math.abs(L.height(t.x+Math.cos(q)*len,t.z+Math.sin(q)*len)-h)+Math.abs(k)*.12;if(s<best){best=s;ba=q;}}a=ba;}
    let x=t.x+Math.cos(a)*len,z=t.z+Math.sin(a)*len,kind='',end=false;
    if(L.height(x,z)<1.1||L.height((x+t.x)/2,(z+t.z)/2)<1.1){// water: somebody may bridge it
     if(!S.arts.joinery||rnd()<.5||L.height(t.x,t.z)<1)continue;let hit=0;for(let q=len;q<96;q+=6)if(L.height(t.x+Math.cos(a)*q,t.z+Math.sin(a)*q)>1.5){hit=q+5;break;}if(!hit)continue;x=t.x+Math.cos(a)*hit;z=t.z+Math.sin(a)*hit;if(L.height(x,z)<1.3||near(streets,(t.x+x)/2,(t.z+z)/2,75).some(s=>s.k==='bridge'))continue;kind='bridge';}
    else if(L.slope(x,z)>.36||L.height(x,z)>46)continue;
    const probe={a:t.x,b:t.z,c:x,d:z,w:4},around=[...new Set(near(streets,(t.x+x)/2,(t.z+z)/2,len+14))];let cut=1;
    for(const s of around){const m=meet(probe,s);if(m!=null&&m*len>2&&m<cut)cut=m;}
    if(cut<1){if(kind)continue;x=t.x+(x-t.x)*cut;z=t.z+(z-t.z)*cut;end=true;if(cut*len<7)continue;}
    else for(const s of around)for(const [px,pz] of [[s.a,s.b],[s.c,s.d]])if(dist(px,pz,x,z)<9&&dist(px,pz,t.x,t.z)>9){x=px;z=pz;end=true;}
    // not right alongside a street that is there already
    if(!kind&&around.some(s=>{if(s.i===t.src)return false;const joins=dist(s.a,s.b,t.x,t.z)<1.5||dist(s.c,s.d,t.x,t.z)<1.5;const vx=s.c-s.a,vz=s.d-s.b,l=vx*vx+vz*vz||1,off=(mx,mz)=>{const q=clamp(((mx-s.a)*vx+(mz-s.b)*vz)/l);return dist(s.a+vx*q,s.b+vz*q,mx,mz);};
     return joins?off(x,z)<10&&!end:off(mix(t.x,x,.55),mix(t.z,z,.55))<(end?9:15)||!end&&off(x,z)<12;}))continue;
    const s=pave(c,t.x,t.z,x,z,t.n<5&&!t.turn?5:3.6,kind);if(!s)continue;if(kind)tell(`${c.n} has bridged the water.`,x,z,1,'bridge');
    if(!end){if(rnd()>.03+t.n*.008)c.tips.push({x,z,a,n:t.n+1,turn:t.turn});
     const side=c.plan==='wander'?.34:c.plan==='grid'?.62:.42;for(const e of [1,-1])if(rnd()<side&&t.n>0){const R=dist(x,z,c.x,c.z),ring=c.plan==='ring'&&!t.turn;c.tips.push({x,z,a:ring?Math.atan2(z-c.z,x-c.x)+e*1.5708:a+e*(1.5708+(c.plan==='grid'?0:(rnd()-.5)*.5)),n:t.n+1,turn:ring?e/Math.max(14,R):0});}}
    if(c.tips.length>160)c.tips.splice(Math.floor(rnd()*80),30);
    return true;}
   return false;}

  // ---------------------------------------------------------------- designs: made, liked, copied
  const suits=(d,t)=>t.high*(d.fh-2.8)*.8+t.high*(d.taper<.1?.2:-.1)+t.round*(d.plan===1||d.plan===2||[4,5].includes(d.roof)?.9:-.2)+t.wide*((d.w+d.d)/18-.8)+t.bright*(Math.max(...d.c[0])-Math.min(...d.c[0]))*2.2+t.ornate*((d.turret+d.balc+d.posts+d.band+d.fin)*.16-.2)+t.open*(d.win-.35)*2;
  const taste=c=>{const f=folk(c),m=byP.get(c.mayor),t={};for(const k of TASTES)t[k]=(f.reduce((s,p)=>s+p.t[k],0)/(f.length||1))*.6+(m?m.t[k]*.6:0);return t;};
  function keep(d){d.i=++S.id;S.d.push(d);byD.set(d.i,d);return d;}
  function design(c,use){const mine=(c.cat[use]||[]).map(i=>byD.get(i)).filter(Boolean),t=taste(c);let from=null,d=null,how='';
   const fond=q=>Math.exp(suits(q,t))*(q.pg||q.pr?2.6:1);// what came from a page is new to them, and they try it
   if(mine.length&&rnd()<.8)return wpick(mine,fond)||mine[0];
   if(S.cities.length>1&&rnd()<.4){// somebody saw it on the road
    const o=wpick(S.cities.filter(q=>q!==c&&!q.dead&&q.cat[use]?.length),q=>1/(200+dist(q.x,q.z,c.x,c.z)));if(o){const q=byD.get(pick(o.cat[use]));if(q&&!mine.includes(q)&&suits(q,t)>(mine[0]?suits(mine[0],t):-1)-.3){d=q;how='copied';if(rnd()<.25)tell(`${c.n} is building ${plural(use)} the way they do in ${o.n}.`,c.x,c.z,0,'copy');}}}
   if(!d){from=mine.length?wpick(mine,fond):null;if(!from&&c.cat.home)from=byD.get(pick(c.cat.home));const make=()=>{const k=from?G.mutate({...from,use},rnd,S.arts):G.first(rnd,use);if(k.pg){k.pr=k.pg;delete k.pg;delete k.told;}return k;};// a child of a page is the town's own, and remembers the page
    const kids=[make(),make(),make(),make()],who=wpick(folk(c).filter(p=>age(p)>15),p=>1+(p.job==='builder'||p.job==='mason'||p.job==='carpenter'?2:0)+p.made*.05),tt=who?who.t:t;d=kids.sort((a,b)=>suits(b,tt)-suits(a,tt))[0];
    d.by=who?.n||'';d.o=c.i;d.t=S.beat;d.from=from?.i||0;keep(d);if(who)who.made++;
    if(who&&rnd()<.3)tell(`${who.n} of ${c.n} has thought of a new kind of ${USES[use].name}: ${look(d)}.`,c.x,c.z,0,'design');}
   const a=c.cat[use]||(c.cat[use]=[]);a.push(d.i);if(a.length>(use==='home'?9:4)){const w=a.map(i=>byD.get(i)).sort((p,q)=>suits(p,t)-suits(q,t))[0];a.splice(a.indexOf(w.i),1);if(w===d&&!a.includes(d.i))a.push(d.i);}
   return d;}
  const plural=u=>{const n=USES[u].name;return n.endsWith('s')?n:n.endsWith('y')?n.slice(0,-1)+'ies':n+'s';};
  const look=d=>`${d.turret?`${d.turret} corner tower${d.turret>1?'s':''}, `:''}a ${G.PLANS[d.plan]} in ${G.MATS[d.mat]}${Math.abs(d.twist)>.02?', turning as it rises':''}${d.taper>.15?', narrowing to the top':d.taper<-.04?', wider above than below':''}, under ${({flat:'a flat roof',gable:'a gable',hip:'a hipped roof',dome:'a dome',cone:'a pointed roof',tiers:'roofs in tiers',spire:'a spire',garden:'a roof garden',vault:'a vault',sawtooth:'a sawtooth roof',crown:'a crown of lightstone'})[G.ROOFS[d.roof]]}`;

  // ---------------------------------------------------------------- building
  const floorsMost=()=>{const a=S.arts;return 1+(a.joinery?1:0)+(a.stone?1:0)+(a.arch?1:0)+(a.iron?2:0)+(a.concrete?2:0)+(a.steel?5:0)+Math.round(2.4*Math.pow(a.high||0,.92));};
  function floors(c,x,z,use){const R=18+3.1*Math.sqrt(c.pop),q=Math.exp(-dist(x,z,c.x,c.z)/R*1.5),f=1+(floorsMost()-1)*q*Math.min(1,c.pop/420)*(.35+rnd()*.85)*(USES[use].fl||1);return Math.max(1,Math.round(f*(1+taste(c).high*.25)));}
  // how many floors a foot this wide can carry
  const slim=(o,d)=>Math.max(1,Math.floor(Math.min(o.w,o.d)*(S.arts.steel?6.2:S.arts.iron?4.6:3.2)/(d?.fh||2.8)));
  const bedsIn=b=>b.u==='home'?Math.max(2,Math.round(b.w*b.d*b.f/13)):0;
  const live=b=>b.st===0&&b.in;
  function wants(c){let best='home',most=.16;for(const u in USES){const U=USES[u];if(!U.at||c.pop<U.at||U.need&&!S.arts[U.need])continue;const have=c.count[u]||0,lack=(c.pop/U.per+.55-have)/(have+1);if(lack>most&&rnd()<.75){most=lack;best=u;}}
   if(best==='home'&&(c.count.field||0)<Math.min(26,c.pop/9)&&rnd()<.4)best='field';return best;}
  // a crowded town pulls down what is small near the middle, and builds higher there
  function higher(c){const use='home';const old=S.b.length?near(cells,c.x+(rnd()+rnd()-1)*Math.sqrt(c.pop)*2.4,c.z+(rnd()+rnd()-1)*Math.sqrt(c.pop)*2.4,20).filter(b=>b.c===c.i&&b.st===0&&!b.wk&&b.u!=='field'&&b.u!=='garden'&&b.e<S.beat-YEAR*.7):[];
    const b=old.sort((p,q)=>p.f-q.f)[0];if(b){const f=floors(c,b.x,b.z,b.u);if(f>b.f+1){const d=design(c,b.u);if(d.pg)return null;// what a page tells of is built as it says, or not at all
     // a tall house wants a wide foot, and takes the plots of low ones beside it for that
     let to=null;for(const k of f>5?[2.1,1.7,1.35]:[1.25]){const o={x:b.x,z:b.z,y:b.y,u:b.u,w:Math.round(Math.min(30,b.w*k)*10)/10,d:Math.round(Math.min(28,b.d*k)*10)/10},under=room(o,.7,b,Math.floor(f/2.5));if(under&&under.length<7){for(const q of under)dropB(q);to=o;break;}}
     const F=Math.min(f,slim(to||b,d));if(F>b.f+1||to){b.o=(b.o||[]).concat([[b.g,b.f,b.b,b.w,b.d]]);if(b.o.length>3)b.o.splice(1,1);// the first is never forgotten
     c.beds-=bedsIn(b);if(to){b.w=to.w;b.d=to.d;}b.g=d.i;b.f=Math.max(1,F);b.b=S.beat;b.e=S.beat+span(b,d);b.in=0;making.add(b);b.p=builder(c);S.stats.raised++;change(b);if(b.f>S.top){S.top=b.f;tell(`${c.n} is raising the tallest ${USES[b.u].name} anyone has seen: ${b.f} floors.`,b.x,b.z,1,'high');}return b;}}}return null;}
  function build(c){const use=wants(c);
   if(c.pop>150&&rnd()<clamp(.1+c.pop/9000,0,.5)){const b=higher(c);if(b)return b;}
   const U=USES[use],open=use==='field'||use==='garden',d=open?null:design(c,use),page=d&&d.pg,grow=1+clamp((floorsMost()-7)/18)*.8*rnd(),F=d&&G.footprint(d,U.size*grow),w=use==='field'?13+rnd()*7:use==='garden'?14+rnd()*10:page?d.w:clamp(F.w,4,34),dd=use==='field'?15+rnd()*9:use==='garden'?14+rnd()*10:page?d.d:clamp(F.d,4,30);
   for(let k=0;k<26&&c.lots.length;k++){
    let l=null,ls=1e9;for(let q=0;q<5;q++){const o=pick(c.lots),s=dist(o[0],o[1],c.x,c.z)*(use==='field'?-1:1)*(.7+rnd()*.6);if(s<ls){ls=s;l=o;}}
    const e=l[3],nx=-l[6]*e,nz=l[5]*e,back=2.9+dd/2,o={x:Math.round((l[0]+nx*back)*10)/10,z:Math.round((l[1]+nz*back)*10)/10,w:Math.round(w*10)/10,d:Math.round(dd*10)/10,y:Math.round(Math.atan2(-nx,-nz)*1000)/1000,u:use};
    if(dist(o.x,o.z,c.x,c.z)<5+Math.hypot(o.w,o.d)/2)continue;// the first fire keeps its place
    const under=page&&!level(o)?null:room(o,open?.3:.8);if(!under){if(++l[4]>(open?6:2))c.lots.splice(c.lots.indexOf(l),1);continue;}
    c.lots.splice(c.lots.indexOf(l),1);
    for(const f of under)dropB(f);
    if(page&&!d.told){d.told=1;tell(`${c.n} is building a second house the way page ${shelf?.get(d.pg)?.page||''} tells it: ${shelf?.get(d.pg)?.what||'a house'}.`,o.x,o.z,1,'page');}
    return raise(c,o,d,open||page?1:Math.min(floors(c,o.x,o.z,use),slim(o,d)));}
   return null;}
  const span=(b,d)=>Math.round(clamp((14+b.w*b.d*b.f*.085*(d?.turret?1.2:1))/(S.arts.wheel?1.15:1),14,420)*(.8+rnd()*.4));
  function builder(c){const p=wpick(folk(c).filter(q=>age(q)>14),q=>q.job==='builder'?3:1);return p?p.n:'';}
  function raise(c,o,d,f,extra={}){const b={i:++S.id,x:o.x,z:o.z,y:o.y,w:o.w,d:o.d,f,g:d?.i||0,u:o.u,c:c.i,b:S.beat,e:0,s:Math.floor(rnd()*99991),st:0,p:builder(c),...extra};b.e=b.e||S.beat+(d?span(b,d):16);S.b.push(b);indexB(b);making.add(b);change(b);c.count[b.u]=(c.count[b.u]||0)+1;S.stats.built++;
   if(c.count[b.u]===1&&b.u!=='home'&&USES[b.u]?.at)tell(`${c.n} is building its first ${USES[b.u].name}.`,b.x,b.z,c.from?0:1,'first');return b;}

  // ---------------------------------------------------------------- landmarks: somebody imagines one, the town builds it
  const REASONS=[c=>'for everyone who walked here before there was a road',c=>'because the winter did not take them',c=>'so that the children would have something to be from',c=>`in memory of ${S.lastDead||'the first who died here'}`,c=>'to find their way home by',c=>'to thank the rain',c=>'because the hill looked unfinished',c=>'to hear what the wind sounds like through it',c=>'for a promise made at the first fire',c=>'to watch the stars from',c=>'because another town said it could not be done',c=>'so that strangers would know someone lives here'];
  const WHAT=['a gathering place','a place to be quiet','a clock that needs no hands','a house for the wind','a beacon','a place to leave names','a stair that goes up to look','a hall for songs','a garden wall for the moon','a gate with no fence'];
  const limit=c=>({r:Math.round(clamp(6+Math.sqrt(c.pop)*.26+(S.arts.span||0)*.8,7,26)),h:Math.round(clamp(8+Math.sqrt(c.pop)*.45+floorsMost()*2.1,9,160)),mats:G.MATS.filter((m,i)=>i>1&&S.arts[['','','stone','brick','iron','glass','concrete','garden','light'][i]])});
  function newWish(){const c=wpick(S.cities.filter(q=>q.pop>34),q=>Math.sqrt(q.pop)/(1+q.works));if(!c)return;const p=wpick(folk(c).filter(q=>age(q)>16),q=>1+q.made*.1+Math.abs(q.t.ornate));if(!p)return;
   S.wish={i:++S.id,c:c.i,p:p.i,what:pick(WHAT),why:pick(REASONS)(c),by:S.beat+90,limit:limit(c)};tell(`${p.n} of ${c.n} is trying to imagine something: ${S.wish.what}, ${S.wish.why}.`,c.x,c.z,0,'wish');}
  function site(c,r){for(let k=0;k<150;k++){const l=k<90&&c.lots.length?pick(c.lots):null,a=rnd()*6.283,q=20+rnd()*(30+Math.sqrt(c.pop)*4+k),x=l?l[0]-l[6]*l[3]*(r+4):c.x+Math.cos(a)*q,z=l?l[1]+l[5]*l[3]*(r+4):c.z+Math.sin(a)*q,o={x:Math.round(x*10)/10,z:Math.round(z*10)/10,w:r*2,d:r*2,y:0,u:'work'};const under=room(o,.8);if(under){for(const f of under)dropB(f);return o;}}return null;}
  function realise(){const w=S.wish;S.wish=null;S.nextWork=S.beat+Math.round(YEAR*(.17+rnd()*.2));const c=byC.get(w.c),p=byP.get(w.p);if(!c)return;const raw=S.dreams[w.i];S.dreams={};
   let W=raw?G.work(raw,w.limit):null;const mind=!!W;if(!W)W=G.work(G.dream(rnd,w.limit,S.arts.dye?[0,1,2].map(()=>G.hsl(rnd(),.15+rnd()*.35,.4+rnd()*.35)):undefined),w.limit);if(!W)return;
   if(!mind){const how=pick(HOWS);W.name=`The ${cap(how)} ${pick(['Stair','House','Gate','Crown','Lantern','Hall','Ring','Garden','Tower','Table','Bell','Steps'])}`;W.what=w.what;W.why=w.why;}
   const o=site(c,W.r+1);if(!o)return;const k={i:++S.id,n:W.name,what:W.what||w.what,why:W.why||w.why,by:p?.n||'',c:c.i,t:S.beat,parts:W.parts,h:W.h,mind};S.works.push(k);byW.set(k.i,k);c.works++;if(p)p.made+=3;
   raise(c,o,null,1,{wk:k.i,u:'work',e:S.beat+Math.round(clamp(W.parts.length*9+W.h*5,160,1100))});tell(`${c.n} has begun ${W.name}${p?`, imagined by ${p.n}`:''}: ${k.what.replace(/[.!?]+$/,'')}.`,o.x,o.z,2,'work');}

  // ---------------------------------------------------------------- pages: somebody reads how others built, and the town tries it
  const shelf=pages?new Map(pages.map(p=>[p.id,p])):null;
  // a page building keeps its size, so the ground must suit it: near enough flat, and dry, all the way across
  function level(o){let lo=1e9,hi=-1e9;const n=Math.max(2,Math.ceil(Math.max(o.w,o.d)/7)),c=Math.cos(o.y),s=Math.sin(o.y);for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const a=(i/n-.5)*o.w,b=(j/n-.5)*o.d,h=L.height(o.x+a*c+b*s,o.z-a*s+b*c);lo=Math.min(lo,h);hi=Math.max(hi,h);}return lo>1&&hi-lo<1.3+Math.max(o.w,o.d)*.025;}
  function pageSite(c,P){for(let k=0;k<260;k++){let x,z,y;const l=k<150&&c.lots.length?pick(c.lots):null;
    if(l){const nx=-l[6]*l[3],nz=l[5]*l[3],back=3.2+P.d/2;x=l[0]+nx*back;z=l[1]+nz*back;y=Math.atan2(-nx,-nz);}else{const a=rnd()*6.283,q=16+Math.max(P.w,P.d)*.6+rnd()*(24+Math.sqrt(c.pop)*3.4+k*.35);x=c.x+Math.cos(a)*q;z=c.z+Math.sin(a)*q;y=Math.atan2(c.x-x,c.z-z);}
    const o={x:Math.round(x*10)/10,z:Math.round(z*10)/10,y:Math.round(y*1000)/1000,w:P.w,d:P.d,u:'work'};if(dist(o.x,o.z,c.x,c.z)<6+Math.hypot(o.w,o.d)/2||!level(o))continue;const under=room(o,1);if(under){for(const f of under)dropB(f);return o;}}return null;}
  function reading(){const R=S.read||(S.read={next:S.beat+30,done:[]});if(S.beat<R.next)return;R.next=S.beat+Math.round(YEAR*(.09+rnd()*.09));
   for(let t=0;t<4;t++){const c=wpick(S.cities.filter(q=>!q.dead&&q.pop>=20),q=>Math.sqrt(q.pop)/(1+(q.read||0)*.5));if(!c)return;const P=wpick(pages.filter(p=>!R.done.includes(p.id)&&p.pop<=c.pop&&p.needs.every(a=>S.arts[a])),()=>1);if(!P)continue;const o=pageSite(c,P);if(!o)continue;
    const p=wpick(folk(c).filter(q=>age(q)>11),q=>1+(q.job==='teacher'||q.job==='stargazer'?3:0));R.done.push(P.id);c.read=(c.read||0)+1;if(p)p.made++;
    const k={i:++S.id,n:P.name,what:P.what,why:`from page ${P.page} of “${P.title}”`,by:p?.n||'',c:c.i,t:S.beat,pg:P.id,h:P.h,mind:false};S.works.push(k);byW.set(k.i,k);
    raise(c,o,null,1,{wk:k.i,u:'work',e:S.beat+Math.round(clamp(40+o.w*o.d*.7+P.h*9,60,900))});tell(`${p?`${p.n} of ${c.n} has read`:`In ${c.n} somebody has read`} page ${P.page} of “${P.title}”, and the town is building what it tells of: ${P.what}.`,o.x,o.z,2,'page');return;}}
  // a house from a page that is standing can be walked round, and so copied
  function learn(k,c){const P=shelf?.get(k.pg);if(!P?.genes||!c)return;const d=keep({...JSON.parse(JSON.stringify(P.genes)),pg:P.id,by:k.by,o:c.i,t:S.beat,from:0}),a=c.cat.home||(c.cat.home=[]),t=taste(c);if(a.length>8){const w=a.map(i=>byD.get(i)).filter(Boolean).sort((p,q)=>suits(p,t)-suits(q,t))[0];if(w)a.splice(a.indexOf(w.i),1);}a.push(d.i);}

  // ---------------------------------------------------------------- setting out: a road over the hills to somewhere better
  function way(x0,z0,x1,z1){const q=22,key=(i,j)=>i+','+j,si=Math.round(x0/q),sj=Math.round(z0/q),ti=Math.round(x1/q),tj=Math.round(z1/q),G0=new Map([[key(si,sj),0]]),from=new Map(),done=new Set(),open=[[0,si,sj]];let n=0;
   while(open.length&&n++<5000){let m=0;for(let k=1;k<open.length;k++)if(open[k][0]<open[m][0])m=k;const [,i,j]=open[m];open[m]=open[open.length-1];open.pop();const k0=key(i,j);if(done.has(k0))continue;done.add(k0);
    if(i===ti&&j===tj){const out=[];let k=k0;while(k){out.push(k.split(',').map(v=>v*q));k=from.get(k);}out.reverse();out[0]=[x0,z0];out[out.length-1]=[x1,z1];return out;}
    for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){if(!a&&!b)continue;const u=i+a,v=j+b,k1=key(u,v);if(done.has(k1))continue;const h=L.height(u*q,v*q),h0=L.height(i*q,j*q);const g=G0.get(k0)+Math.hypot(a,b)*(1+(h<1.2?7:0)+Math.max(0,h-24)*.12+Math.abs(h-h0)*.35);if(g<(G0.get(k1)??1e9)){G0.set(k1,g);from.set(k1,k0);open.push([g+Math.hypot(ti-u,tj-v),u,v]);}}}
   return null;}
  function settle(c){let best=null;for(let k=0;k<46;k++){const a=rnd()*6.283,r=230+Math.sqrt(c.pop)*5+rnd()*(260+S.cities.length*4),x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r,h=L.height(x,z);if(h<1.6||h>26||L.slope(x,z)>.2)continue;if(S.cities.some(q=>dist(q.x,q.z,x,z)<200+Math.sqrt(q.pop)*4.5))continue;
    let s=rnd()*2-h*.05,wet=0;for(let i=0;i<10;i++){const g=L.height(x+Math.cos(i*.628)*55,z+Math.sin(i*.628)*55);if(g<0)wet++;s-=Math.abs(g-h)*.13;}s+=wet&&wet<5?3:wet?-4:0;if(!best||s>best.s)best={x,z,s};}
   if(!best||best.s<-6)return false;const path=way(c.x,c.z,best.x,best.z);if(!path)return false;const t=town(best.x,best.z,c),go=wpick(folk(c).filter(p=>p.i!==c.mayor&&age(p)>17),()=>1),n=Math.min(26,Math.round(c.pop*.12)+5);
   c.pop=Math.max(4,c.pop-n);t.pop=n;if(go){go.c=t.i;t.mayor=go.i;}for(let k=0;k<2;k++)person(t);
   let wet=null;for(let k=1;k<path.length;k++){const [ax,az]=path[k-1],[bx,bz]=path[k],over=L.height((ax+bx)/2,(az+bz)/2)<1.2||L.height(bx,bz)<1.2||L.height(ax,az)<1.2;
    if(over){wet=wet||[ax,az];if(k<path.length-1&&L.height(bx,bz)<1.2)continue;pave(c,wet[0],wet[1],bx,bz,4,'bridge');wet=null;}else pave(c,ax,az,bx,bz,4,'way');}
   c.sent=S.beat;tell(`${go?go.n+' and ':''}${n-(go?1:0)} others have left ${c.n} and lit a fire at a place they call ${t.n}.`,t.x,t.z,2,'town');return true;}

  // ---------------------------------------------------------------- a day, a season, a year
  function find(){const n=S.found.length,cost=700+150*n;if(S.know<cost)return;S.know-=cost;let k,name,does;if(n<ARTS.length)[k,name,does]=ARTS[n];
   else{k=wpick(Object.keys(MORE),q=>1/(1+(S.arts[q]||0)));for(let t=0;t<40;t++){name=`The ${pick(HOWS)} ${pick(MORE[k][1])}`;if(!S.found.some(f=>f.n===name))break;}does=MORE[k][0];}
   S.arts[k]=(S.arts[k]||0)+1;const c=wpick(S.cities,q=>q.pop)||S.cities[0],p=wpick(folk(c).filter(q=>age(q)>13),q=>1+(q.job==='smith'||q.job==='stargazer'||q.job==='teacher'?2:0));S.found.push({n:name,k,t:S.beat,by:p?.n||'',c:c.i,does});if(p)p.made+=2;
   tell(`${p?p.n+' of '+c.n:c.n} has found something new: ${name.toLowerCase()}. ${cap(does)}.`,c.x,c.z,2,'art');}
  function daily(){
   for(const p of S.people.slice()){if(S.beat<p.dies)continue;const c=byC.get(p.c);S.people.splice(S.people.indexOf(p),1);byP.delete(p.i);S.stats.dead++;if(p.made>2||c?.mayor===p.i){S.lastDead=p.n;tell(`${p.n} of ${c?.n||'nowhere'} has died, aged ${age(p)}${p.made?`. ${p.made>1?`${p.made} things here were`:'One thing here was'} their idea`:''}.`,c?.x||0,c?.z||0,1,'death');}}
   for(const c of S.cities){if(c.dead)continue;
    const f=folk(c),want=Math.min(16,3+Math.round(Math.sqrt(c.pop)/4));if(f.length<want&&c.pop>2&&rnd()<.3){const grown=f.filter(p=>age(p)>17),a=pick(grown.length?grown:[null]),b=grown.length>1?pick(grown):null;person(c,{parents:[a,b].filter(Boolean),age:a?15+rnd()*2:20+rnd()*20});}
    // somebody walks the old streets and marks out what has fallen free
    if(c.lots.length<70){const old=[...new Set(near(streets,c.x+(rnd()+rnd()-1)*Math.sqrt(c.pop)*3,c.z+(rnd()+rnd()-1)*Math.sqrt(c.pop)*3,24))].filter(q=>q.o===c.i&&q.k==='');for(let k=0;k<4&&old.length;k++)lots(c,old.splice(Math.floor(rnd()*old.length),1)[0]);}
    const m=byP.get(c.mayor);if(c.pop>12&&(!m||m.c!==c.i||(c.chosen||0)<S.beat-YEAR*4)){const old=m,p=wpick(f.filter(q=>age(q)>20&&q!==old),q=>1+q.made);if(p){c.mayor=p.i;c.chosen=S.beat;
      if(rnd()<.35){const plan=pick(Object.keys(STREETS));if(plan!==c.plan){c.plan=plan;tell(`${c.n} has chosen ${p.n} to lead, who wants ${STREETS[plan]}.`,c.x,c.z,1,'mayor');}}else tell(`${c.n} has chosen ${p.n} to lead, who ${likes(p)}.`,c.x,c.z,0,'mayor');}}
    // luck wanders; long bad luck empties houses, and grass takes them
    c.luck=clamp(c.luck*.985+(rnd()-.47)*.24,-1,1);
    if(c.luck<-.45&&c.pop>70&&rnd()<.2){const own=near(cells,c.x+(rnd()-.5)*Math.sqrt(c.pop)*8,c.z+(rnd()-.5)*Math.sqrt(c.pop)*8,26).filter(b=>b.c===c.i&&live(b)&&!b.wk&&b.u==='home');for(const b of own.slice(0,1+Math.floor(rnd()*3))){b.st=1;b.sb=S.beat;c.beds-=bedsIn(b);c.count.home--;S.stats.lost++;change(b);}if(own.length&&!c.sad){c.sad=1;tell(`Hard years in ${c.n}: houses at the edge are standing empty.`,c.x,c.z,1,'hard');}}
    if(c.sad&&c.luck>.1){c.sad=0;tell(`${c.n} is filling up again.`,c.x,c.z,1,'good');}
    if(c.pop>60&&rnd()<.0035*(S.arts.brick?.5:1)*(S.arts.concrete?.6:1)){const a0=rnd()*6.283,r0=rnd()*Math.sqrt(c.pop)*4;const b0=pick(near(cells,c.x+Math.cos(a0)*r0,c.z+Math.sin(a0)*r0,30).filter(b=>b.c===c.i&&live(b)&&!b.wk&&b.u!=='field'&&b.u!=='garden').concat([null]));if(b0){let n=0;for(const b of near(cells,b0.x,b0.z,24).filter(b=>live(b)&&!b.wk&&b.u!=='field'&&b.u!=='garden'&&dist(b.x,b.z,b0.x,b0.z)<24))if(rnd()<.7&&n<12){b.st=2;b.sb=S.beat;const q=byC.get(b.c);if(q){q.beds-=bedsIn(b);q.count[b.u]--;}S.stats.lost++;n++;change(b);}tell(`Fire in ${c.n}: ${n===1?'one building has':n+' buildings have'} burned.`,b0.x,b0.z,n>3?1:0,'fire');}}
    if(c.pop>95&&c.sent<S.beat-YEAR*(.25+S.cities.length*.02)&&rnd()<(.05+.0002*Math.min(900,c.pop))/(1+Math.max(0,S.cities.length-4)*.22))settle(c);
     if(!c.dead&&c.pop<7&&S.beat-c.t>YEAR*2.5&&S.cities.length>1){c.dead=S.beat;c.lots=[];c.tips=[];for(const b of near(cells,c.x,c.z,160))if(b.c===c.i&&!b.st){if(b.in)c.beds-=bedsIn(b);b.st=1;b.sb=S.beat;change(b);}for(const p of folk(c)){const q=wpick(S.cities.filter(o=>!o.dead),o=>1/(100+dist(o.x,o.z,c.x,c.z)));if(q)p.c=q.i;}c.pop=0;c.mayor=0;tell(`The last fire in ${c.n} has gone out. Its people have moved on.`,c.x,c.z,2,'gone');continue;}
   for(const m of [100,500,1000,5000,10000,50000,100000,500000,1e6])if(c.pop>=m&&c.peak<m){c.peak=m;tell(`${c.n} has ${m.toLocaleString('en')} people.`,c.x,c.z,m>400?2:1,'size');}
   }
   // ruins are cleared after a while
   for(let k=0;k<Math.ceil(S.b.length/60);k++){const b=pick(S.b);if(b&&b.st&&S.beat-b.sb>YEAR*(b.st===2?.05:.5)){const c=byC.get(b.c);dropB(b);if(c&&!c.dead)for(const s of [...new Set(near(streets,b.x,b.z,30))].filter(q=>q.o===c.i&&q.k==='').slice(0,3))lots(c,s);}}
   if(S.beat%YEAR===0)tell(`Year ${year()} begins. ${people().toLocaleString('en')} people, ${S.cities.filter(c=>!c.dead).length} towns, ${S.stats.built.toLocaleString('en')} things built.`,S.cities[0].x,S.cities[0].z,1,'year');}
  const people=()=>Math.round(S.cities.reduce((s,c)=>s+c.pop,0));

  // hands: how many things are started in an hour, all over the world. Quick at the first fire, then steady; never none.
  const hands=()=>{const h=S.beat/360;return 20+52*Math.exp(-h/7)+Math.min(14,S.cities.length*.7);};
  function beat(){S.beat++;
   for(const c of S.cities){if(c.dead)continue;c.pop+=(Math.max(3,c.beds)-c.pop)*.006*(1+c.luck*.4);if(c.pop<0)c.pop=0;}
   if(rnd()<hands()/360){const c0=wpick(S.cities,q=>q.dead?0:Math.pow(q.pop+30,.6)*(1.15+q.luck)*(q.t>S.beat-YEAR*.5?1.7:1));if(c0){for(let k=0,c=c0;k<3&&c;k++,c=wpick(S.cities,q=>q.dead?0:Math.pow(q.pop+30,.6))){if(c.lots.length<16+Math.sqrt(c.pop)*1.2||rnd()<.05)extend(c);if(build(c)||extend(c)&&build(c)||higher(c)||higher(c))break;}}}
   finish();
   S.know+=.12+Math.log10(1+people())*.2*(S.arts.press?1.25:1);if(S.beat%6===0)find();
   if(pages)reading();
   if(!S.wish&&S.beat>=S.nextWork)newWish();else if(S.wish&&(S.dreams[S.wish.i]||S.beat>S.wish.by))realise();
   if(S.beat%DAY===0)daily();}
  // houses that are done take people in
  function finish(){for(const b of making){if(b.st){making.delete(b);continue;}if(b.e>S.beat)continue;making.delete(b);b.in=1;const c=byC.get(b.c);if(c)c.beds+=bedsIn(b);
   if(b.wk){const k=byW.get(b.wk);tell(`${k.n} is finished in ${c.n}. It was built ${k.why.replace(/[.!?]+$/,'')}.`,b.x,b.z,2,'work');if(k.pg)learn(k,c);}change(b);}}

  if(!saved||saved.v!==VERSION){const c=town(0,0,null,'Firstfire'),list=names.map(n=>G.words(n,16)).filter(Boolean).slice(0,9);c.pop=Math.max(7,list.length);S.top=3;S.lastDead='';for(let k=0;k<c.pop;k++)person(c,{name:list[k]});c.mayor=S.people[0].i;c.chosen=0;tell(`${S.people.slice(0,3).map(p=>p.n).join(', ')} and ${c.pop-3} others stop walking, and light a fire.`,0,0,2,'town');for(let k=0;k<5;k++)extend(c);}

  // ---------------------------------------------------------------- what is sent
  const wireB=b=>[b.i,b.x,b.z,b.y,b.w,b.d,b.f,b.g,b.u,b.c,b.b,b.e,b.s,b.st,b.st?b.sb:0,b.p||'',b.wk||0,b.o||0];
  function sendRegion(key){const r=regions.get(key);if(!r)return null;const d={},w={};const B=[...r.b].map(b=>{if(b.g)d[b.g]=byD.get(b.g);for(const q of b.o||[])if(q[0])d[q[0]]=byD.get(q[0]);if(b.wk)w[b.wk]=byW.get(b.wk);return wireB(b);});return {key,v:r.v,b:B,r:r.r.map(s=>[s.a,s.b,s.c,s.d,s.w,s.t,s.k]),d,w};}
  function now(since=0){const c=S.cities.map(q=>[q.i,q.n,q.x,q.z,Math.round(q.pop),q.t,byP.get(q.mayor)?.n||'',q.plan,Math.round(q.luck*100)/100,q.works,q.from,q.dead||0]);
   const act=[...making].sort((a,b)=>(b.wk?1e9:0)+b.b-(a.wk?1e9:0)-a.b).slice(0,24).map(b=>[b.i,b.x,b.z,b.u,b.c,b.b,b.e,b.wk?byW.get(b.wk).n:'',b.p]);
   const reg=[];for(const [k,r] of regions)if(r.v>since&&(r.b.size||r.r.length))reg.push([k,r.v,r.b.size]);
   return {seed:S.seed,beat:S.beat,year:year(),people:people(),built:S.stats.built,standing:S.b.length,cities:c,making:act,news:S.news.slice(-40),regions:reg,arts:S.found.length,last:S.found[S.found.length-1]||null,wish:S.wish?{what:S.wish.what,why:S.wish.why,by:byP.get(S.wish.p)?.n,c:S.wish.c}:null};}
  const story=()=>({story:S.story,arts:S.found,works:S.works.map(w=>({i:w.i,n:w.n,what:w.what,why:w.why,by:w.by,c:w.c,t:w.t,h:w.h,mind:w.mind,...(w.pg?{pg:w.pg}:{}),...(q=>q?{x:q.x,z:q.z}:{})(S.b.find(b=>b.wk===w.i))})),people:S.people.map(p=>({n:p.n,c:p.c,age:age(p),job:p.job,made:p.made,kin:p.kin,lead:byC.get(p.c)?.mayor===p.i,likes:likes(p)}))});
  function wish(){const w=S.wish;if(!w||S.dreams[w.i])return null;const c=byC.get(w.c),p=byP.get(w.p);if(!c||!p)return null;return {id:w.i,town:c.n,people:Math.round(c.pop),by:p.n,job:p.job,likes:likes(p),what:w.what,why:w.why,limit:w.limit,year:year(),arts:S.found.slice(-6).map(a=>a.n),style:c.cat.home?.length?look(byD.get(c.cat.home[c.cat.home.length-1])):'',others:S.works.slice(-6).map(q=>q.n)};}
  const give=(id,raw)=>{if(S.wish?.i!==id||!G.work(raw,S.wish.limit))return false;S.dreams[id]=raw;return true;};
  // Carry on from create({saved}) after saving (the worker does): then a world that is woken from this save and lives the same
  // beats again meets everything in the same order, and nothing that somebody has already seen comes out differently.
  function save(){if(S.d.length>2500){const used=new Set();for(const b of S.b){used.add(b.g);for(const q of b.o||[])used.add(q[0]);}for(const c of S.cities)for(const u in c.cat)for(const i of c.cat[u])used.add(i);S.d=S.d.filter(d=>used.has(d.i));}
   const rv={};for(const [k,r] of regions)rv[k]=r.v;return JSON.stringify({...S,rv});}
  return {beat,now,region:sendRegion,story,wish,give,save,state:S,land:L,regions,people,year,extend,settle,room,boxes,look,floorsMost,DAY,YEAR};
 }
 root.OneWorldSim={create,VERSION,USES,ARTS,DAY,YEAR,REGION,STREETS};
})(typeof window!=='undefined'?window:globalThis);
