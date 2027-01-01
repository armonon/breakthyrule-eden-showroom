// The product page's garment wall: every garment cut-out (site/data/garment-wall.json, written by
// tools/site/build-garment-wall.mjs) on one stage, no scrolling, arranged into a shape that changes: a sunflower
// spiral, the apple, a cross, the all-seeing eye and a washing line. The least colourful pieces take the middle
// of each shape and the rest run round it by colour, so every shape is also a colour wheel. Pieces float, swell
// under the pointer (or focus) with their name and price, and open their product page (archive pieces open
// their photograph). The shape turns over every few seconds while nobody is touching it; a shape button keeps
// it. Reduced motion: no float, no turning over, shapes change at once. Debug: window.btrGarmentWall.
const h=(tag,{dataset,...props}={},...kids)=>{const e=Object.assign(document.createElement(tag),props);if(dataset)Object.assign(e.dataset,dataset);for(const k of kids.flat())if(k!=null)e.append(k);return e;};

// Shapes as tests on a box of [-1,1] (y down), with how wide the box is drawn against its height.
const SHAPES={
 // An Archimedean spiral, three turns, pieces spaced evenly along it; `size` is the gap between pieces.
 spiral:{label:'Spiral',aspect:1.25,points:n=>{
  const turns=3,r0=.12,T=turns*Math.PI*2,at=t=>{const r=r0+(.97-r0)*t/T;return[Math.cos(t-Math.PI/2)*r,Math.sin(t-Math.PI/2)*r];};
  const steps=4000,len=[0];let prev=at(0);for(let k=1;k<=steps;k++){const q=at(T*k/steps);len.push(len[k-1]+Math.hypot(q[0]-prev[0],q[1]-prev[1]));prev=q;}
  const L=len[steps],out=[];let k=0;
  for(let i=0;i<n;i++){const want=L*(i+.5)/n;while(len[k]<want)k++;out.push(at(T*k/steps));}
  return{pts:out,spacing:Math.min(L/n,(.97-r0)/turns)*1.05,path:at,T};}},
 apple:{label:'Apple',aspect:1,inside:(x,y)=>{
  const body=((x+.31)**2+(y-.16)**2<.62**2||(x-.31)**2+(y-.16)**2<.62**2||(x*x/.75+(y-.12)**2/.55<1))&&y<.86&&!(x*x+(y+.62)**2<.2**2)&&!(x*x+(y-1.02)**2<.24**2);
  const stem=Math.abs(x+.02+(y+.6)*.25)<.07&&y>-.98&&y<-.45;
  const lx=x-.3,ly=y+.74,c=Math.cos(.45),s=Math.sin(.45),leaf=((lx*c+ly*s)/.27)**2+((ly*c-lx*s)/.11)**2<1;
  return body||stem||leaf;}},
 cross:{label:'Cross',aspect:.85,inside:(x,y)=>(Math.abs(x)<.21&&Math.abs(y)<.98)||(Math.abs(y+.32)<.2&&Math.abs(x)<.7)},
 eye:{label:'Eye',aspect:2,inside:(x,y)=>{
  const lid=x*x+(y-1.05)**2<1.5**2&&x*x+(y+1.05)**2<1.5**2,r=Math.hypot(x/.5,y);
  return lid&&!(r>.3&&r<.58);}},
 // A washing line: as many rows as suit the stage's shape, each string sagging a little.
 line:{label:'Line',stage:true,points:(n,aspect)=>{
  const rows=Math.max(3,Math.round(Math.sqrt(n/aspect)*.78)),per=Math.ceil(n/rows),out=[];
  for(let i=0;i<n;i++){const row=Math.floor(i/per),k=i%per,count=Math.min(per,n-row*per),x=count>1?-.94+1.88*k/(count-1):0;
   out.push([x,-.7+row*(1.5/(rows-1))+.1*(1-x*x)]);}
  return{pts:out,spacing:Math.min(1.88/(per-1)*1.15,1.5/(rows-1)*.62),rows,per};}},
};
const ORDER=['spiral','apple','cross','eye','line'];
// Looks: the stage's dressing, all in garment-wall-shape.css under [data-look]. The ghost behind the shape takes its
// colour and manner from the look's custom properties (--gw-ink "r g b", --gw-ghost fill|line, --gw-glow 0-1).
const LOOKS=[['night','Night'],['museum','Museum'],['altar','Altar'],['neon','Neon'],['scrapbook','Scrapbook'],['bitmap','Bitmap']];
const LOOK_KEY='btr-wardrobe-look';
// Views: whole other interfaces over the same pieces (site/garment-wall-views.mjs, fetched when first picked).
const VIEWS=[['reflect','Reflections','Mirror'],['arc','Arc','Mirror'],['tunnel','Tunnel','Mirror'],['neon','Wet street','Mirror'],['spot','Spotlight','Mirror'],['cinema','Cinema','Mirror'],['turntable','Turntable','Mirror'],['stack','Stack','Mirror'],['hall','Mirror hall','Mirror'],
 ['shapes','Shapes','Wall'],['carousel','Carousel','Wall'],['rack','Rack','Wall'],['deck','Deck','Wall'],['sheet','Contact sheet','Wall'],
 ['lookbook','Lookbook','Quiet'],['runway','Runway','Quiet'],['screen','Folding screen','Quiet'],['swatch','Swatch book','Quiet'],['stars','Constellation','Quiet'],['spectrum','Spectrum','Quiet'],['water','Still water','Quiet'],['catalogue','Catalogue','Quiet'],['atelier','Atelier','Quiet'],
['slots','Slot machine','Play'],['wheel','Wheel','Play'],['vending','Vending','Play'],['table','Polaroids','Play'],['dryer','Tumble dryer','Play'],['orbit','Orbit','Play'],['cleaner','Dry cleaner','Play'],['index','Index','Play'],['claw','Claw machine','Play'],['tarot','Tarot','Play'],
 ['salon','Salon hang','Salon'],['vitrines','Vitrines','Salon'],['carre','Carré','Salon'],['threads','Threads','Salon'],['scroll','Hand scroll','Salon'],['boutique','Boutique','Salon'],['clock','Clock','Salon'],['silhouettes','Silhouettes','Salon'],['blinds','Blinds','Salon'],['focus','Depth of field','Salon'],
 ['cube','White cube','Gallery'],['grid','Grid','Gallery'],['line','Line','Gallery'],['room','Room','Gallery'],['sequence','Sequence','Gallery'],['walltext','Wall text','Gallery'],['diptych','Diptych','Gallery'],['plan','Floor plan','Gallery'],['plinths','Plinths','Gallery'],['ledge','Ledge','Gallery']];
const VIEW_KEY='btr-wardrobe-view';

// Fill a shape with n points on a hex lattice: find the spacing that gives at least n, then thin evenly.
function fill(inside,n){
 const at=s=>{const out=[],dy=s*.866;for(let y=-1+dy/2,r=0;y<1;y+=dy,r++)for(let x=-1+(r%2?s:s/2);x<1;x+=s)if(inside(x,y))out.push([x,y]);return out;};
 let lo=.02,hi=.8;for(let k=0;k<26;k++){const mid=(lo+hi)/2;if(at(mid).length>=n)lo=mid;else hi=mid;}
 const pts=at(lo),drop=pts.length-n;if(drop<=0)return{pts,spacing:lo};
 const gone=new Set(Array.from({length:drop},(_,k)=>Math.floor((k+.5)*pts.length/drop)));
 return{pts:pts.filter((_,i)=>!gone.has(i)),spacing:lo};
}

// The wardrobe shows one view only, with no tabs (owner's choice, 2026-12). 'grid' lays the garments out like the
// gallery page (full-width rows, no gaps, every picture whole height in its row); 'cinema' was the one before.
// Set ONLY to '' to bring back every view, the tabs, the shapes and the looks; ?view=<key> still picks any view.
const ONLY='grid';

// The gallery page's layout (site/gallery-wall.js groupRecord): rows of 4,3,4,3 wide, 3,4 medium, pairs on phones;
// a row's summed aspect ratio gives every picture in it the same height.
function mountGrid(host,items,opts={}){
 // No title, no boxes (owner's choice, December 2026): the shirts themselves, in their 3D versions (item.still, item.piece). Under the
 // pointer a shirt comes alive and turns; on a touch screen the archive's pieces, which have no page, turn when pressed.
 // The products page shows every one (opts.full); a product page one row until it is pressed.
 const grid=h('div',{className:'gw-shirts'});
 const more=h('button',{type:'button',className:'gw-more',ariaExpanded:'false'});
 const foot=h('footer',{className:'gw-foot'},h('span',{className:'gw-hint'}),h('a',{href:'/gallery',textContent:'Full gallery ↗'}));
 // Under See all on a product page: the way to the Garment Lab (owner's request, 27 December 2026).
 const lab=opts.full?null:h('a',{className:'gw-more gw-lab',href:'/lab',textContent:'Garment Lab'});
 host.classList.add('gw-gridded','gw-bare');host.append(grid,more,...(lab?[lab]:[]),foot);
 const fine=matchMedia('(hover:hover) and (pointer:fine)'),still=matchMedia('(prefers-reduced-motion: reduce)');
 const cards=items.map(it=>{
  const pic=h('img',{alt:it.alt||it.name||'',loading:'lazy',decoding:'async',width:600,height:680,src:it.still||it.thumb});
  if(!it.still&&it.src&&it.src!==it.thumb){pic.srcset=`${it.thumb} 480w, ${it.src} 1200w`;pic.sizes='(max-width:640px) 30vw, 17vw';}
  if(it.turn&&!it.still)pic.style.setProperty('--gw-turn',`${+it.turn}deg`);
  if(it.still&&it.fit<1)pic.style.setProperty('--gw-fit',it.fit); // one scale for every piece (build-garment-wall.mjs `fit`)
  const kids=[h('span',{className:'gw-shirt-pic'+(it.light<.16?' is-dark':'')},pic),it.name?h('span',{className:'gw-shirt-name'},h('b',{textContent:it.name}),it.price?h('i',{textContent:it.price}):null):null];
  return it.href?h('a',{className:'gw-shirt',href:it.href},...kids):h('div',{className:'gw-shirt'},...kids);
 });
 grid.append(...cards);
 // Every shirt on screen turns where it hangs (owner's request, December 2026; before, one live viewer came up over the
 // shirt under the pointer); the one under the pointer turns 60% slower. One renderer draws them all in one go onto one canvas that
 // lies over the grid (as tall as the screen needs, moved by whole rows as the page scrolls), so nothing is copied and every shirt moves
 // at the screen's own rate. The garments are the light copies of the bodies (models/gallery/lite/), fetched when a shirt nears the
 // screen and given back when far gone. Where a device cannot keep up, the picture grows a little softer first (btrSteady).
 const TURN=9,SLOW=.4,coarse=matchMedia('(pointer:coarse)').matches,KEEP=coarse?18:36,AT_ONCE=coarse?1:2,sharp=Math.min(devicePixelRatio||1,2);
 const live=new Map(),near=new Set(),loading=new Set(),line=[];let engine=null,E=null,frame=0,hover=null,dead=false,stale=true,places=null,top=-1,tall=0;
 const can=()=>!dead&&!still.matches&&!window.btrSoftwareGL?.()&&!navigator.connection?.saveData&&!!window.THREE&&!!window.btrStudioLight;
 let steady=null;const pace=()=>{steady??=window.btrSteady?.(3,level=>{E?.renderer.setPixelRatio(sharp*[1,.75,.55][level]);});};   // made with the renderer: on the home page garment-stage.js comes after this file (site/later.js)
 const make=async()=>{pace();const T=window.THREE,m=await import('/site/recreations.mjs?v=13'),canvas=h('canvas',{className:'gw-turning',ariaHidden:'true'}),renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=m.LOOK.exposure;renderer.setPixelRatio(sharp*[1,.75,.55][steady?.level()??0]);
  await pause();const scene=new T.Scene(),light=window.btrStudioLight(scene,renderer);light.pool.visible=false;renderer.shadowMap.enabled=false;renderer.autoClear=false;
  const D=6,camera=new T.PerspectiveCamera(30,600/680,.5,20);camera.position.set(0,0,D);camera.lookAt(0,0,0);
  canvas.addEventListener('webglcontextlost',()=>{dead=true;for(const card of [...live.keys()])drop(card);canvas.remove();});
  grid.append(canvas);return E={T,m,canvas,renderer,scene,camera,tall:2*D*Math.tan(Math.PI/12)};};
 function rest3d(card){const e=live.get(card);if(!e)return;card.classList.remove('is-live');e.shown=false;e.angle=e.from;} // out of sight its still stands in, so it starts again as the still hangs
 function drop(card){const e=live.get(card);if(!e)return;rest3d(card);live.delete(card);e.spin.traverse(o=>o.material?.dispose());for(const t of e.maps.slice(0,e.own))t.dispose?.();}
 const wanted=card=>near.has(card)||ahead.has(card),pause=()=>new Promise(r=>requestAnimationFrame(r));
 function load(i){const card=cards[i];if(live.has(card)||loading.has(card)||!items[i].piece||!can())return;loading.add(card);line.push([card,items[i]]);next();}
 let busy=0;function next(){while(busy<AT_ONCE&&line.length){const [card,it]=line.shift();if(!wanted(card)){loading.delete(card);continue;}busy++;dress(card,it).catch(()=>{}).finally(()=>{loading.delete(card);busy--;next();});}}
 async function dress(card,it){
  await(engine||=make().catch(e=>{engine=null;dead=true;throw e;}));const T=E.T,root=await E.m.hanging(it.piece,coarse?384:512,true);
  // As large as its still (tools/site/build-remade-stills.cjs): 97% of the frame, whichever way it meets first.
  const box=new T.Box3().setFromObject(root),size=box.getSize(new T.Vector3()),held=new T.Group(),spin=new T.Group();root.position.sub(box.getCenter(new T.Vector3()));held.add(root);spin.add(held);
  spin.scale.setScalar(Math.min(E.tall*.94/size.y,E.tall*600/680*.94/size.x)*(it.fit||1));
  const maps=root.userData.maps||[],own=Math.max(0,maps.length-3),from=root.userData.backFirst?Math.PI:0; // own: its prints; the last three pictures (weave, crease, sewing) are shared between pieces
  const give=()=>{spin.traverse(o=>o.material?.dispose());for(const t of maps.slice(0,own))t.dispose?.();};
  for(const t of maps){if(dead||!wanted(card))return give();E.renderer.initTexture(t);await pause();} // a picture a frame onto the graphics chip
  await E.renderer.compileAsync?.(spin,E.camera,E.scene);if(dead||!wanted(card))return give();
  live.set(card,{spin,angle:from,from,shown:false,seen:performance.now(),maps,own});go();
  if(live.size>KEEP){const far=[...live.keys()].filter(c=>!near.has(c)).sort((a,b)=>live.get(a).seen-live.get(b).seen);for(const c of far.slice(0,live.size-KEEP))drop(c);}
 }
 function go(){if(!frame&&E&&near.size&&!document.hidden&&can())frame=requestAnimationFrame(draw);}
 // Where each shirt hangs in the grid; measured again only when the grid changes.
 function measure(){stale=false;places=new Map();const high=E.high=grid.clientHeight;let row=0;for(const card of cards){if(card.hidden)continue;const pic=card.firstChild;let x=0,y=0;for(let n=pic;n&&n!==grid;n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop;}places.set(card,[x,y,pic.offsetWidth,pic.offsetHeight]);row=Math.max(row,card.offsetHeight);}
  const need=Math.min(high,Math.ceil(Math.max(innerHeight,coarse?screen.height:0)+240+row*2)),wide=grid.clientWidth;if(wide!==E.wide||need!==tall){E.wide=wide;tall=need;E.renderer.setSize(wide,tall,false);E.canvas.style.height=tall+'px';}top=-1;}
 function draw(now){frame=0;if(document.hidden||!E||!can())return;
  const list=[...near].filter(card=>live.has(card)&&!card.hidden);if(!list.length){steady?.rest();E.renderer.setScissorTest(false);E.renderer.clear();return;}
  steady?.tick(now);if(stale)measure();
  let first=Infinity;for(const card of near){const p=places.get(card);if(p&&p[1]<first)first=p[1];}
  const at=Math.max(0,Math.min(first===Infinity?0:first,E.high-tall));if(at!==top){top=at;E.canvas.style.top=top+'px';}
  const {renderer,scene,camera}=E;renderer.setScissorTest(false);renderer.clear();renderer.setScissorTest(true);
  for(const card of list){const e=live.get(card),p=places.get(card);if(!p)continue;const [x,y,w,high]=p,dt=Math.min(.25,(now-e.seen)/1000);e.seen=now;if(dt>0)e.angle+=dt*Math.PI*2/TURN*(card===hover?SLOW:1);
   const up=tall-(y-top)-high;if(up+high<=0||up>=tall)continue;e.spin.rotation.y=e.angle;
   renderer.setViewport(x,up,w,high);renderer.setScissor(x,up,w,high);scene.add(e.spin);renderer.render(scene,camera);scene.remove(e.spin);
   if(!e.shown){e.shown=true;card.classList.add('is-live');}}
  if(!open&&!opts.full)for(const card of list)if(card!==hover&&live.has(card))pass(card,live.get(card));
  frame=requestAnimationFrame(draw);}
 // The one row of a product page shows other garments each time round (owner's request, 27 December 2026): a shirt that has turned
 // once changes places with the next one waiting out of sight, which was made ready while it turned. Never the one under the pointer.
 const ahead=new Set();let waiting=0;
 const nextUp=()=>{const n=cards.length;for(let k=0;k<n;k++){const j=cols+(waiting+k)%Math.max(1,n-cols);if(j<n&&items[j].piece&&cards[j].hidden)return j;}return -1;};
 function pass(card,e){const i=cards.indexOf(card);if(i<0||i>=cols)return;const done=e.angle-e.from;
  if(done>Math.PI&&!e.next){const j=nextUp();if(j<0)return;e.next=cards[j];waiting=(j-cols+1)%Math.max(1,cards.length-cols);ahead.add(e.next);e.next.querySelector('img').loading='eager';load(j);}
  if(done<Math.PI*2||!e.next)return;const other=e.next,j=cards.indexOf(other);if(!live.has(other)&&loading.has(other))return; // not ready yet: once more round
  e.next=null;ahead.delete(other);if(j<cols||!other.hidden)return;
  const mark=document.createComment('');card.replaceWith(mark);other.replaceWith(card);mark.replaceWith(other);[cards[i],cards[j]]=[other,card];[items[i],items[j]]=[items[j],items[i]];
  other.hidden=false;card.hidden=true;near.delete(card);near.add(other);rest3d(card);const o=live.get(other);if(o){o.angle=o.from;o.seen=performance.now();o.next=null;}e.angle=e.from;stale=true;watch.observe(other);}
 const watch=new IntersectionObserver(entries=>{for(const entry of entries){const card=entry.target,i=cards.indexOf(card);if(entry.isIntersecting&&!card.hidden){near.add(card);const e=live.get(card);if(e)e.seen=performance.now();else load(i);}else{near.delete(card);rest3d(card);}}go();},{rootMargin:'120px'});
 new ResizeObserver(()=>{stale=true;}).observe(grid);
 const begin=()=>{if(!can())return;cards.forEach((card,i)=>{if(items[i].piece)watch.observe(card);});};
 if(document.readyState==='complete')(window.requestIdleCallback||setTimeout)(begin);else addEventListener('load',()=>(window.requestIdleCallback||setTimeout)(begin),{once:true});
 document.addEventListener('visibilitychange',()=>{steady?.rest();for(const e of live.values())e.seen=performance.now();go();});
 cards.forEach(card=>{
  card.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')hover=card;});
  card.addEventListener('pointerleave',()=>{if(hover===card)hover=null;});
 });
 const rest=()=>{},wake=()=>{};
 let cols=0,open=!!opts.full;if(open){more.hidden=true;host.classList.add('gw-full');}
 function show(){
  cards.forEach((c,i)=>{c.hidden=!open&&i>=cols;});
  stale=true;host.classList.toggle('gw-shut',!open);more.setAttribute('aria-expanded',String(open));
  more.textContent=open?'Show fewer ↑':`See all ${items.length} garments ↓`;foot.querySelector('.gw-hint').textContent=`${items.length} garments`;
 }
 function lay(){const w=grid.clientWidth||host.clientWidth||innerWidth,n=w<=640?3:w<=900?4:w<=1040?5:6;if(n===cols)return;cols=n;grid.style.setProperty('--cols',n);show();}
 function expand(){if(open)return;open=true;show();if(!still.matches)cards.forEach((c,i)=>{if(i>=cols){c.style.setProperty('--d',Math.min(i-cols,24)*25+'ms');c.classList.add('gw-in');c.addEventListener('animationend',()=>c.classList.remove('gw-in'),{once:true});}});}
 function collapse(){open=false;rest();show();const top=host.getBoundingClientRect().top;if(top<0)scrollBy({top:top-90,behavior:still.matches?'auto':'smooth'});}
 more.addEventListener('click',()=>open?collapse():expand());
 lay();new ResizeObserver(lay).observe(host);
 window.btrGarmentWall={view:()=>{},views:()=>['grid'],open:expand,close:collapse,wake,state:()=>({view:'shirts',pieces:items.length,in3d:items.filter(i=>i.piece).length,cols,open,live:live.size,turning:[...near].filter(c=>live.has(c)).length,level:steady?.level()??0,hover:hover?cards.indexOf(hover):-1,angle:i=>live.get(cards[i])?.angle,shown:cards.filter(c=>!c.hidden).length})};
}

export async function mountGarmentWall(host,opts={}){
 if(!host)return;
 let items;
 try{const r=await fetch('/site/data/garment-wall.json');if(!r.ok)throw Error();items=(await r.json()).items||[];}catch{items=[];}
 if(!items.length){host.hidden=true;return;}
 host.className='garment-wall wrap';host.setAttribute('aria-label','Every Break Thy Rule garment');host.replaceChildren();
 if(ONLY==='grid'&&!VIEWS.some(v=>v[0]===new URLSearchParams(location.search).get('view')))return mountGrid(host,items,opts);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const buttons=ORDER.map(key=>h('button',{type:'button',textContent:SHAPES[key].label,ariaPressed:'false',onclick:()=>{auto=false;setShape(key);}}));
 const head=h('header',{className:'gw-head'},
  h('h2',{className:'gw-title'},h('span',{textContent:'The wardrobe'}),h('small',{textContent:`${items.length} garments, every one we have made`})),
  ONLY?null:h('div',{className:'gw-ctrl'},
   h('div',{className:'gw-views',role:'group',ariaLabel:'Way to browse'},[...new Set(VIEWS.map(v=>v[2]))].map(g=>h('div',{className:'gw-vgroup'},h('span',{textContent:g}),VIEWS.filter(v=>v[2]===g).map(([key,name])=>h('button',{type:'button',textContent:name,ariaPressed:'false',dataset:{view:key},onclick:()=>setView(key,true)}))))),
   h('div',{className:'gw-shapes',role:'group',ariaLabel:'Arrange the garments as'},buttons)));
 const stage=h('div',{className:'gw-stage'}),tag=h('div',{className:'gw-tag',ariaHidden:'true'});
 const foot=h('footer',{className:'gw-foot'},h('span',{textContent:ONLY?'Drag, swipe or use the arrow keys. Open the middle piece to buy it or see it worn.':'Point at a piece to see it. Open it to buy it or see it worn.'}),h('a',{href:'/gallery',textContent:'Full gallery ↗'}));
 host.append(head,stage,foot);
 const lookParam=new URLSearchParams(location.search).get('wall'),saved=(()=>{try{return localStorage.getItem(LOOK_KEY);}catch{return null;}})();
 let look=LOOKS.some(l=>l[0]===lookParam)?lookParam:LOOKS.some(l=>l[0]===saved)?saved:'night';
 const lookButtons=LOOKS.map(([key,name])=>h('button',{type:'button',textContent:name,ariaPressed:'false',onclick:()=>setLook(key,true)}));
 if(!ONLY)foot.prepend(h('div',{className:'gw-looks',role:'group',ariaLabel:'Look of the wall'},h('span',{textContent:'Look'}),lookButtons));
 function setLook(key,keep){look=key;host.dataset.look=key;lookButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(LOOKS[i][0]===key)));
  if(keep)try{localStorage.setItem(LOOK_KEY,key);}catch{}
  if(lastGhost)drawGhost(...lastGhost);}
 let lastGhost=null;
 const ghost=h('canvas',{className:'gw-ghost',ariaHidden:'true'});stage.append(ghost,tag);
 // Behind the pieces, the shape they make: a soft silhouette, the spiral's path or the washing lines.
 let ghostTimer=0;
 function drawGhost(S,made,cx,cy,ix,iy){
  const g=ghost.getContext('2d');if(!g)return;lastGhost=[S,made,cx,cy,ix,iy];
  ghost.classList.remove('on');clearTimeout(ghostTimer);
  ghostTimer=setTimeout(()=>{
   ghost.width=W;ghost.height=H;g.clearRect(0,0,W,H);
   const css=getComputedStyle(host),ink=(css.getPropertyValue('--gw-ink').trim()||'236 214 160').split(/[\s,]+/).map(Number),
    lineMode=css.getPropertyValue('--gw-ghost').trim()==='line',glow=Number(css.getPropertyValue('--gw-glow'))||1,colour=`rgb(${ink.join(',')})`;
   if(S.inside){
    const q=4,w=Math.ceil(W/q),hh=Math.ceil(H/q),small=document.createElement("canvas");
    small.width=w;small.height=hh;const sg=small.getContext('2d'),img=sg.createImageData(w,hh),gx=ix+size*.32,gy=iy+size*.32;
    const inside=new Uint8Array(w*hh);for(let y=0;y<hh;y++)for(let x=0;x<w;x++)inside[y*w+x]=S.inside((x*q-cx)/gx,(y*q-cy)/gy)?1:0;
    for(let y=0;y<hh;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!inside[i])continue;
     // In line mode only the edge: a cell inside with a neighbour outside.
     if(lineMode&&x>0&&y>0&&x<w-1&&y<hh-1&&inside[i-1]&&inside[i+1]&&inside[i-w]&&inside[i+w])continue;
     const o=i*4;img.data[o]=ink[0];img.data[o+1]=ink[1];img.data[o+2]=ink[2];img.data[o+3]=255;}
    sg.putImageData(img,0,0);g.imageSmoothingEnabled=true;
    if(lineMode){g.filter='blur(10px)';g.globalAlpha=.5*glow;g.drawImage(small,0,0,W,H);g.filter='blur(1.2px)';g.globalAlpha=.75*glow;g.drawImage(small,0,0,W,H);}
    else{g.filter='blur(18px)';g.globalAlpha=.16*glow;g.drawImage(small,0,0,W,H);g.filter='blur(2px)';g.globalAlpha=.10*glow;g.drawImage(small,0,0,W,H);}
    g.filter='none';g.globalAlpha=1;
   }else if(made.path){
    g.strokeStyle=colour;g.lineCap='round';
    for(const [width,alpha] of [[10,.06],[1.4,.35]]){g.lineWidth=width;g.globalAlpha=Math.min(1,alpha*glow*(lineMode?2:1));g.beginPath();
     for(let k=0;k<=600;k++){const [x,y]=made.path(made.T*k/600);k?g.lineTo(cx+x*ix,cy+y*iy):g.moveTo(cx+x*ix,cy+y*iy);}g.stroke();}
    g.globalAlpha=1;
   }else if(made.rows){
    g.strokeStyle=colour;g.lineWidth=1.2;g.globalAlpha=Math.min(1,.5*glow);
    for(let r=0;r<made.rows;r++){const y0=cy+(-.7+r*(1.5/(made.rows-1)))*iy-size*.4;g.beginPath();
     for(let k=0;k<=80;k++){const x=-1+2*k/80;const y=y0+.1*(1-x*x)*iy;k?g.lineTo(cx+x*(ix+size*.6),y):g.moveTo(cx+x*(ix+size*.6),y);}g.stroke();}
    g.globalAlpha=1;
   }
   ghost.classList.add('on');
  },reduced.matches?0:260);
 }

 // Big photograph for archive pieces that are not in the store.
 const dialog=h('dialog',{className:'gw-dialog',ariaLabel:'Garment photograph'}),big=h('img',{alt:''}),close=h('button',{type:'button',textContent:'Close ×'});
 dialog.append(close,big);document.body.append(dialog);close.onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
 dialog.addEventListener('close',()=>big.removeAttribute('src'));

 // Each piece: where it is (x,y in px), where it is going, how much it swells, its own float.
 const pieces=items.map((it,i)=>{
  const img=h('img',{alt:'',decoding:'async',loading:'lazy',draggable:false,width:480,height:480,src:it.thumb});
  const label=[it.name||'Archive piece',it.price].filter(Boolean).join(', ');
  const el=it.href?h('a',{className:'gw-item',href:it.href,ariaLabel:label},img):h('button',{type:'button',className:'gw-item',ariaLabel:label+', open photograph'},img);
  if(!it.href)el.onclick=()=>{big.src=it.src;big.alt=it.alt;dialog.showModal();};
  stage.append(el);
  const seed=Math.sin(i*12.9898)*43758.5453,f=seed-Math.floor(seed);
  return{it,el,x:0,y:0,tx:0,ty:0,grow:1,want:1,rot:(f-.5)*14,phase:f*6.283,delay:0,born:false};
 });
 // Who goes where: the plainest pieces in the middle (light to dark), the rest round the shape by colour.
 const plain=[...pieces].sort((a,b)=>(a.it.chroma??0)-(b.it.chroma??0)),core=Math.round(pieces.length*.38);
 const middle=plain.slice(0,core).sort((a,b)=>(b.it.light??0)-(a.it.light??0)),ring=plain.slice(core).sort((a,b)=>(a.it.hue??0)-(b.it.hue??0));

 let shown=false,W=0,H=0,size=60,shape='spiral',auto=true,visible=false,hover=null,focusEl=null,pointer=null,last=0,turnAt=0,frame=0;
 function layout(){
  const S=SHAPES[shape],n=pieces.length,aspect=S.stage?W/H:S.aspect,made=S.inside?fill(S.inside,n):S.points(n,W/H);
  const {pts,spacing}=made;
  // Fit the shape's box into the stage, keeping its own proportions.
  const pad=14,bw=W-pad*2,bh=H-pad*2,scale=Math.min(bw/2/aspect,bh/2),sx=scale*aspect,sy=scale;
  size=Math.max(30,Math.min(190,spacing*Math.min(sx,sy)*(S.inside?1.5:1.25)));
  const cx=W/2,cy=H/2,ix=Math.max(sx*.6,sx-size*.42),iy=Math.max(sy*.6,sy-size*.42),px=pts.map(([x,y])=>[cx+x*ix,cy+y*iy]);
  // Middle points by distance from the shape's own centre, the ring by angle round it.
  const mx=px.reduce((s,p)=>s+p[0],0)/px.length,my=px.reduce((s,p)=>s+p[1],0)/px.length;
  const byDist=px.map((p,i)=>[i,Math.hypot((p[0]-mx)/sx,(p[1]-my)/sy)]).sort((a,b)=>a[1]-b[1]).map(a=>a[0]);
  const inner=byDist.slice(0,middle.length),outer=byDist.slice(middle.length);
  const ang=i=>(Math.atan2(px[i][1]-my,px[i][0]-mx)+Math.PI*2.5)%(Math.PI*2);
  if(shape==='line'){ // a washing line reads left to right: light to dark, then by colour
   [...middle,...ring].forEach((p,k)=>{p.tx=px[k][0];p.ty=px[k][1];});
  }else{
   inner.forEach((i,k)=>{middle[k].tx=px[i][0];middle[k].ty=px[i][1];});
   outer.sort((a,b)=>ang(a)-ang(b)).forEach((i,k)=>{ring[k].tx=px[i][0];ring[k].ty=px[i][1];});
  }
  stage.style.setProperty('--gw-size',size+'px');
  drawGhost(S,made,cx,cy,ix,iy);
  const now=performance.now();
  pieces.forEach((p,k)=>{p.delay=now+(reduced.matches?0:(Math.hypot(p.tx-W/2,p.ty-H/2)/Math.hypot(W,H))*420+k*4);
   if(!p.born||reduced.matches){p.x=p.born?p.tx:W/2;p.y=p.born?p.ty:H/2;p.born=true;}});
  if(reduced.matches)pieces.forEach(p=>{p.x=p.tx;p.y=p.ty;});
  host.dataset.shape=shape;buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(ORDER[i]===shape)));
  turnAt=now+7000;wake();
 }
 function setShape(key){if(!SHAPES[key])return;shape=key;layout();}
 function measure(){
  const w=stage.clientWidth,phone=w<600;
  const want=phone?Math.round(w*1.12):Math.round(Math.min(Math.max(w*.62,480),innerHeight*.82,760));
  if(Math.abs(stage.clientHeight-want)>2)stage.style.height=want+'px';
  W=w;H=want;layout();alt?.resize();
 }
 function step(now){
  frame=0;const dt=Math.min(.05,(now-(last||now))/1000);last=now;
  const calm=reduced.matches,t=now/1000;let moving=false;
  if(view!=='shapes')return;
  if(auto&&!calm&&!hover&&!focusEl&&visible&&now>turnAt){shape=ORDER[(ORDER.indexOf(shape)+1)%ORDER.length];layout();}
  for(const p of pieces){
   if(shown&&now>=p.delay){const k=1-Math.exp(-dt*(calm?60:5.5));p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k;}
   // Swell towards the pointer like a loupe; the one under it (or focused) swells most.
   let want=1;
   if(pointer){const d=Math.hypot(p.x-pointer[0],p.y-pointer[1])/size;want=1+Math.max(0,.55-.32*d);}
   if(p.el===hover||p.el===focusEl)want=2.1;
   p.grow+=(want-p.grow)*(1-Math.exp(-dt*12));
   const bob=calm?0:Math.sin(t*1.1+p.phase)*size*.035,turn=calm?p.rot*.4:p.rot*.4+Math.sin(t*.7+p.phase)*2.2;
   const lift=p.grow>1.5?0:bob;
   p.el.style.transform=`translate3d(${(p.x-size/2).toFixed(1)}px,${(p.y-size/2+lift).toFixed(1)}px,0) rotate(${(p.grow>1.5?0:turn).toFixed(2)}deg) scale(${p.grow.toFixed(3)})`;
   p.el.style.zIndex=p.grow>1.05?String(Math.round(p.grow*10)):'';
   if(Math.abs(p.tx-p.x)>.3||Math.abs(p.ty-p.y)>.3||Math.abs(want-p.grow)>.004)moving=true;
  }
  const on=pieces.find(p=>p.el===(hover||focusEl));
  if(on){const it=on.it;tag.textContent=[it.name||'From the archive',it.price].filter(Boolean).join(' · ');tag.classList.add('on');
   const tx=Math.max(80,Math.min(W-80,on.x)),ty=on.y+size*1.08;tag.style.transform=`translate(${tx}px,${ty>H-28?on.y-size*1.1:ty}px) translate(-50%,0)`;}
  else tag.classList.remove('on');
  if(visible&&!document.hidden&&(!calm||moving))wake();
 }
 function wake(){if(!frame)frame=requestAnimationFrame(step);}
 stage.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const r=stage.getBoundingClientRect();pointer=[e.clientX-r.left,e.clientY-r.top];hover=e.target.closest?.('.gw-item')||null;wake();});
 stage.addEventListener('pointerleave',()=>{pointer=null;hover=null;turnAt=performance.now()+4000;wake();});
 stage.addEventListener('focusin',e=>{focusEl=e.target.closest('.gw-item');wake();});
 stage.addEventListener('focusout',()=>{focusEl=null;wake();});
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible&&!shown){shown=true;pieces.forEach(p=>{p.x=W/2;p.y=H/2;});layout();}if(visible){turnAt=Math.max(turnAt,performance.now()+5000);wake();}},{threshold:.2}).observe(stage);
 let width=0;new ResizeObserver(([e])=>{const w=Math.round(e.contentRect.width);if(w!==width){width=w;measure();}}).observe(stage);
 document.addEventListener('visibilitychange',()=>{wake();alt?.wake();});reduced.addEventListener('change',()=>{layout();});

 // The other views live in a layer over the stage; the shape's pieces hide while one is up.
 const viewParam=new URLSearchParams(location.search).get('view'),savedView=(()=>{try{return localStorage.getItem(VIEW_KEY);}catch{return null;}})();
 let view='shapes',alt=null,altRoot=null,cap=null,views=null,mirrorViews=null,want=0;
 const MIRROR=['arc','tunnel','neon','spot','cinema','turntable','stack','hall'];
 async function setView(key,keep){
  if(!VIEWS.some(v=>v[0]===key))return;
  if(keep)try{localStorage.setItem(VIEW_KEY,key);}catch{}
  const ticket=++want;view=key;host.dataset.view=key;
  head.querySelectorAll('.gw-views button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===key)));
  alt?.destroy();alt=null;altRoot?.remove();altRoot=null;cap?.remove();cap=null;
  if(key==='shapes'){stage.classList.remove('alt');turnAt=performance.now()+5000;wake();return;}
  // With one view only, fetch just its module (the Mirror set); any other ?view= fetches them all.
  let pool=null;
  if(ONLY&&!views&&MIRROR.includes(key))try{pool=mirrorViews??=await import('/site/garment-wall-mirror.mjs?v=1').then(m=>m.VIEWS);}catch{}
  if(!pool)try{pool=views??=await Promise.all([import('/site/garment-wall-views.mjs?v=2'),import('/site/garment-wall-more.mjs?v=1'),import('/site/garment-wall-elegant.mjs?v=1'),import('/site/garment-wall-salon.mjs?v=1'),import('/site/garment-wall-minimal.mjs?v=1'),import('/site/garment-wall-mirror.mjs?v=1')]).then(([a,b,c,d,e,f])=>({...a.VIEWS,...b.VIEWS,...c.VIEWS,...d.VIEWS,...e.VIEWS,...f.VIEWS}));}catch{views=null;}
  if(ticket!==want)return;
  if(!pool?.[key]){setView('shapes',false);return;}
  stage.classList.add('alt');
  altRoot=h('div',{className:'gv',tabIndex:0,ariaLabel:`${VIEWS.find(v=>v[0]===key)[1]} of every garment. Arrow keys to move, Enter to open.`});
  cap=h('div',{className:'gv-cap',ariaLive:'polite'});stage.append(altRoot);altRoot.after(cap);
  let lastCap='';
  alt=pool[key](altRoot,{items,size:()=>({W,H}),visible:()=>visible,reduced:()=>reduced.matches,
   open:it=>{if(it.href)location.href=it.href;else{big.src=it.src;big.alt=it.alt;dialog.showModal();}},
   caption:text=>{if(text!==lastCap){lastCap=text;cap.textContent=text;}}});
 }
 new IntersectionObserver(([e])=>{if(e.isIntersecting)alt?.wake();},{threshold:.2}).observe(stage);
 setLook(look,false);measure();setView(VIEWS.some(v=>v[0]===viewParam)?viewParam:(ONLY==='grid'?'':ONLY)||(VIEWS.some(v=>v[0]===savedView)?savedView:'reflect'),false);
 window.btrGarmentWall={view:k=>setView(k,true),views:()=>VIEWS.map(v=>v[0]),look:k=>setLook(k,true),looks:()=>LOOKS.map(l=>l[0]),shape:k=>{auto=false;setShape(k);},state:()=>({view,look,shape,size:Math.round(size),pieces:pieces.length,W,H,auto,visible})};
}
