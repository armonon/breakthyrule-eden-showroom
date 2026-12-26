import {prepareFeaturedGarment, loadGraphic, reads} from './featured-garment-materials.mjs?v=3';

// The three FW27 cards: one clock and one renderer. Each turn every piece takes another graphic from the archive on its front and a cloth it can
// be read on; the back is always the eye sun. To add a graphic, put its archive id (images/breakthyrule/graphics/) in this list.
// Taken out at the owner's request: House of Horus, the crosses (nu-cross, cross-2, cross-of-avalon) and Defy Gravity (gravity).
const GRAPHICS = [
  'illuminti diamond-body divide war god-loves-u american-flagger angel-copy angel-crying angel-patch app avant-garde bad-angels',
  'baphomet black-nuns buzzin-like-a-bee cool-stuff casting-spells centaur chrism crazy-face cult-leader destroy devoted dove',
  'dreams-r-nitemares-2 everything-pada explore-1 eye-see-you faith feel-the-flame flowers-1 flowers-of-avalon-1 fruit',
  'gatekeeper-green glory god-is-a-tree gods-chariot grace head i-am-light i-speak-desire i-stand-with-the-people',
  'jester-of-avalon jesus-and-birds jesus-pass-it-on keep-going-png layer-3 lets-make lion logic love-doves love-doves-1',
  'love-gives-wings mind-control mirrors momentous music-is-my-savior no-satan nomad owl-of-avalon pari peace-p2 prem-chaos',
  'primal-mystical project-project quartine red-heart red-squaler repent-copy sara-la-kali satan-has-no-rights',
  'save-it-for-a-sunny-day see-through-stay-quiet shhh shoota-clean silver-angel spiritual-athlete spiritual-scientist-1',
  'spiritual-warfare star-of-judah star-power stay-weird the-hand-of-god the-haze-of-love the-walker the-work-force they-all-p-2',
  'this-is-love to-avalon underground-market walk-on-water war-lord what-in-the-world white-dove world-wide-connection',
  'world-wide-spirtual'
].join(' ').split(' ');
const KINDS = ['tee','hoodie','crewneck'];
const LABELS = {tee:'FW27 Crew Tee',hoodie:'FW27 Crew Hoodie',crewneck:'FW27 Crewneck'};
const PRICES = {tee:'$30–$85',hoodie:'$50–$180',crewneck:'$40–$150'};
const COLORS = ['#f2efe7','#35353b','#903c48','#4b62a1','#819477','#baa2c9','#bda45c'];
const TURN_SECONDS = 4.8, TRANSITION_SECONDS = 1.2, TAU = Math.PI * 2;
const sample = list => list[Math.floor(Math.random()*list.length)];

function mount() {
  const hosts = [...document.querySelectorAll('[data-featured-garment]')].slice(0,3);
  if (hosts.length !== 3 || !window.THREE) return;
  const T=window.THREE, reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const cards=hosts.map((host,i)=>{
    const canvas=document.createElement('canvas'); canvas.width=480; canvas.height=600;
    canvas.setAttribute('aria-hidden','true'); host.append(canvas);
    return {host,canvas,ctx:canvas.getContext('2d'),article:host.closest('article'),kind:KINDS[i],from:new T.Color(COLORS[i]),to:new T.Color(COLORS[i])};
  });
  const visible=new Set(), models=new Map();
  let renderer,scene,camera,frame=0,last=0,started=false,ready=false,failed=false,angle=0,pass=0,blend=1;
  let nextLook=null, pendingNext=false, alive=true, held=false, pageSleeping=false;
  const hovered=new Set(),focused=new Set();
  const settled=new Promise(resolve=>{const idle=()=>window.requestIdleCallback?requestIdleCallback(()=>resolve(),{timeout:1500}):setTimeout(resolve,300);if(document.readyState==='complete')idle();else addEventListener('load',idle,{once:true});});
  const active=()=>alive && !pageSleeping && (window.showroomPageActive?.() ?? !document.hidden) && visible.size>0;
  // Every graphic comes up once before any comes back.
  let bag=[];
  function nextGraphic(){
    if(!bag.length) bag=GRAPHICS.filter(id=>!cards.some(card=>card.graphic?.id===id));
    return bag.splice(Math.floor(Math.random()*bag.length),1)[0];
  }
  // One look for each card. A picture that cannot be fetched is passed over for the next one.
  async function look(card){
    for(let i=0;;i++) try{
      const art=await loadGraphic(nextGraphic()),was='#'+card.to.getHexString(),fit=COLORS.map(color=>[color,reads(art.ink,color)]).sort((a,b)=>b[1]-a[1]);
      const good=fit.filter(([color,share])=>share>.72&&color!==was);
      return {art,color:good.length?sample(good)[0]:fit[0][0]};
    }catch(error){if(i>3)throw error;}
  }
  function publish(){
    for(const card of cards){
      const label=LABELS[card.kind],url='/product?item=core-'+card.kind;
      card.host.href=url;
      card.host.setAttribute('aria-label',`${label}. Explore this garment.`);
      Object.assign(card.host.dataset,{featuredKind:card.kind,featuredGraphic:card.graphic?.id||'',featuredTurn:String(pass),featuredColor:card.to.getHexString()});
      const title=card.article.querySelector('h3 a'),price=card.article.querySelector('.core-card-price');
      if(title){title.textContent=label; title.href=url;}
      if(price){price.textContent=PRICES[card.kind];price.setAttribute('aria-label',`${PRICES[card.kind]}, Random to Cut and Sew`);}
      const fallback=card.host.querySelector('img');
      if(fallback) fallback.alt=label+' garment preview';
    }
  }
  async function prepareNext(){
    if(pendingNext||nextLook||!alive||reduced.matches)return;
    pendingNext=true;
    try{
      const looks=await Promise.all(cards.map(look));
      if(alive)nextLook=looks;
    }catch{
      // Keep the current complete design if the archive is out of reach for a moment.
      nextLook=cards.map(card=>({art:card.graphic,color:'#'+card.to.getHexString()}));
    }finally{pendingNext=false;request();}
  }
  function wear(card,art){
    if(card.graphic===art)return;
    const old=card.graphic;card.graphic=art;models.get(card.kind).material.setGraphic(art);old?.texture.dispose();
  }
  function commitLook(){
    if(!nextLook)return false;
    pass++; blend=0;
    for(let i=0;i<cards.length;i++){
      const card=cards[i];card.from.copy(card.to);card.to.set(nextLook[i].color);wear(card,nextLook[i].art);
    }
    nextLook=null;publish();prepareNext();return true;
  }
  async function start(){
    if(started||!active())return; started=true;
    // Wait for the page to finish loading: while it lays out, everything above is briefly short and these
    // cards count as on screen, which used to fetch three garment models before the first paint was done.
    await settled;
    if(!active()){started=false;return;}
    if(window.btrSoftwareGL?.()){failed=true;hosts.forEach(host=>host.dataset.previewState='fallback');return;}
    try{
      renderer=new T.WebGLRenderer({canvas:document.createElement('canvas'),antialias:true,alpha:true});
      window.showroomEnableKTX2?.(renderer);
      renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.26; // as the remade shirts are shown (LOOK in recreations.mjs)
      renderer.setPixelRatio(1);renderer.setSize(480,600,false);
      scene=new T.Scene();
      const studio=window.btrStudioLight(scene,renderer);studio.pool.visible=false;studio.key.shadow.mapSize.set(1024,1024);
      camera=new T.PerspectiveCamera(30,.8,.05,40);camera.position.set(0,.05,4.4);camera.lookAt(0,0,0);
      const first=await Promise.all(cards.map(look));
      for(const [i,kind] of KINDS.entries()){
        const material=await prepareFeaturedGarment(kind);
        if(!alive)return;
        const bounds=new T.Box3().setFromObject(material.model),size=bounds.getSize(new T.Vector3());
        const centered=new T.Group();centered.add(material.model);material.model.position.sub(bounds.getCenter(new T.Vector3()));
        const model=new T.Group();model.add(centered);
        models.set(kind,{model,material,fit:Math.min(2.05/size.y,1.78/Math.max(size.x,size.z))});
        cards[i].to.set(first[i].color);cards[i].from.copy(cards[i].to);wear(cards[i],first[i].art);
      }
      // One scale for all three (the widest sets it), so the tee is the same size as the hoodie and the crewneck
      // beside it; each fitted to its own frame, the tee came out a third larger.
      const scale=Math.min(...[...models.values()].map(entry=>entry.fit));for(const entry of models.values())entry.model.scale.setScalar(scale);
      ready=true;publish();draw(0);
      cards.forEach(card=>card.host.classList.add('core-model-ready'));
      prepareNext();request();
    }catch(error){failed=true;hosts.forEach(host=>host.dataset.previewState='fallback');console.warn('Featured garment previews unavailable; showing garment images.',error);}
  }
  function request(){if(active()&&ready&&!frame&&!failed)frame=requestAnimationFrame(draw);}
  function draw(time){
    frame=0;if(!active()||!ready){last=0;return;}
    if(last&&time-last<32){request();return;}
    const dt=Math.min((time-(last||time))/1000,.08);last=time;
    if(!reduced.matches){
      // A card under the pointer (or holding the keyboard) turns 60% slower; let go, it catches the others up.
      for(const card of cards){const slow=hovered.has(card.article)||focused.has(card.article);card.lag=slow?(card.lag||0)+dt*TAU/TURN_SECONDS*.6:Math.max(0,(card.lag||0)-dt*TAU/TURN_SECONDS*.5);}
      angle+=dt*TAU/TURN_SECONDS;blend=Math.min(1,blend+dt/TRANSITION_SECONDS);
      if(angle>=TAU){if(commitLook())angle-=TAU;else angle=TAU;}
    }
    for(const card of cards){
      // All three state changes happen before any visible card is painted.
      const entry=models.get(card.kind);
      entry.material.setColors(card.from,card.to,reduced.matches?1:blend);
      if(!visible.has(card))continue;
      entry.model.rotation.y=angle-(card.lag||0);
      scene.add(entry.model);renderer.render(scene,camera);scene.remove(entry.model);
      card.ctx.clearRect(0,0,480,600);card.ctx.drawImage(renderer.domElement,0,0);
      card.host.dataset.previewState='ready';
    }
    if(!reduced.matches&&(angle<TAU||nextLook||cards.some(card=>card.lag)))request();
  }
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){const card=cards.find(card=>card.host===entry.target);if(entry.isIntersecting)visible.add(card);else visible.delete(card);}
    last=0;if(active()){start();request();}else{cancelAnimationFrame(frame);frame=0;}
  },{rootMargin:'80px'});
  cards.forEach(card=>observer.observe(card.host));
  const visibility=()=>{last=0;if(active()){start();request();}else{cancelAnimationFrame(frame);frame=0;}};
  document.addEventListener('visibilitychange',visibility);document.addEventListener('btr:page-visibility',visibility);
  reduced.addEventListener('change',()=>{last=0;if(!reduced.matches)prepareNext();request();});
  // The whole card counts, its title link too (it slows that card, see draw). Pointer and keyboard holds
  // are independent, so leaving with the pointer cannot release keyboard focus.
  function syncHold(){
    const next=!!(hovered.size||focused.size);if(next===held)return;
    held=next;last=0;request();
  }
  for(const {article} of cards){
    article.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch'){hovered.add(article);syncHold();}});
    article.addEventListener('pointerleave',()=>{hovered.delete(article);syncHold();});
    article.addEventListener('focusin',()=>{focused.add(article);syncHold();});
    article.addEventListener('focusout',event=>{if(!article.contains(event.relatedTarget)){focused.delete(article);syncHold();}});
  }
  window.addEventListener('pagehide',()=>{pageSleeping=true;last=0;cancelAnimationFrame(frame);frame=0;});
  window.addEventListener('pageshow',()=>{
    pageSleeping=false;hovered.clear();focused.clear();
    for(const {article} of cards)if(article.contains(document.activeElement))focused.add(article);
    syncHold();visibility();
  });
  window.btrFeatured={angles:()=>cards.map(card=>+(angle-(card.lag||0)).toFixed(3)),held:()=>held};
  // Navigation uses the currently displayed silhouette; full product pages remain editable.
  publish();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
