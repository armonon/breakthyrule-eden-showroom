/* Keep the requested advert out of all advert surfaces, without changing graphics or photographs. */
(()=>{
 'use strict';
 if(window.__btrAdvertCleanup)return;window.__btrAdvertCleanup=true;
 const excluded=ad=>String(ad?.id||'').toLowerCase()==='20-grape'||String(ad?.name||'').trim().toLowerCase()==='grape'||isExcludedSource(ad?.src);
 function pathOf(value){try{return new URL(value,location.origin).pathname;}catch{return '';}}
 function isExcludedSource(value){return /(?:^|\/)20-grape\.webp$/i.test(pathOf(value));}
 function safeSource(value){try{const url=new URL(value,location.origin);return url.origin===location.origin&&url.pathname.startsWith('/images/')?url.href:null;}catch{return null;}}
 async function start(){
  let boxes;
  try{
   const response=await fetch('/site/data/ad-boxes.json');if(!response.ok)return;
   const data=await response.json(),seen=new Set();
   boxes=(data.boxes||[]).filter(ad=>ad&&ad.id&&!excluded(ad)&&safeSource(ad.src)&&Number(ad.ratio)>0&&!seen.has(ad.id)&&(seen.add(ad.id),true)).map(ad=>({...ad,src:safeSource(ad.src),ratio:Number(ad.ratio)}));
  }catch{return;}
  if(!boxes.length)return;
  const allowedSources=new Set(boxes.map(ad=>ad.src));
  const nativeEntries=boxes.map(ad=>({id:ad.id,name:ad.name,thumb:ad.src,full:ad.src,ratio:1/ad.ratio}));
  const watchedRoots=new WeakSet(),watchedCovers=new WeakSet(),watchedGalleries=new WeakSet(),watchedLightboxes=new WeakSet();
  let resizeTimer=0;
  const srcOf=image=>{try{return new URL(image.getAttribute('src')||'',location.origin).href;}catch{return '';}};
  function repairAssets(){
   const adverts=window.breakthyruleAssets?.adverts;
   if(!Array.isArray(adverts))return false;
   if(adverts.length!==nativeEntries.length||adverts.some((ad,i)=>ad.id!==nativeEntries[i].id||ad.full!==nativeEntries[i].full)){
    // The native cover keeps this array by reference; replacing the property would leave old closures behind.
    adverts.splice(0,adverts.length,...nativeEntries);
   }
   return true;
  }
  function repairTrack(track){
   const rail=track.closest('.btr-rail');if(!rail)return;
   const width=rail.getBoundingClientRect().width||44;
   const halfHeight=boxes.reduce((sum,ad)=>sum+width/ad.ratio,0);
   const copies=Math.max(1,Math.ceil((Math.max(innerHeight,800)+120)/halfHeight));
   const signature=boxes.map(ad=>ad.id).join('|')+':'+copies;
   if(track.dataset.btrAllowedAds===signature)return;
   const list=rail.classList.contains('right')?boxes.slice().reverse():boxes;
   // A cover that is built but not shown (most visits) waits for its rail pictures until it opens (showRails).
   const waiting=!!track.closest('#btr-cover')?.hidden;
   const fragment=document.createDocumentFragment();
   // Both halves are identical, preserving the existing translateY(-50%) loop and direction.
   for(let half=0;half<2;half++)for(let repeat=0;repeat<copies;repeat++)for(const ad of list){
    const image=document.createElement('img');if(waiting)image.dataset.src=ad.src;else image.src=ad.src;image.alt='';image.draggable=false;image.loading='eager';image.decoding='async';image.width=Math.round(ad.ratio*100);image.height=100;image.dataset.adId=ad.id;fragment.append(image);
   }
   track.dataset.btrAllowedAds=signature;track.replaceChildren(fragment);
  }
  function showRails(cover){for(const image of cover.querySelectorAll('.btr-rail img[data-src]')){image.src=image.dataset.src;delete image.dataset.src;}}
  function repairCover(cover){
   if(!cover)return;
   repairAssets();cover.querySelectorAll('.btr-rail-track').forEach(repairTrack);
   if(!cover.hidden)showRails(cover);
   if(watchedCovers.has(cover))return;watchedCovers.add(cover);
   new MutationObserver(records=>{
    for(const record of records){
     if(record.type==='attributes'){if(!cover.hidden){cover.querySelectorAll('.btr-rail-track').forEach(repairTrack);showRails(cover);}continue;}
     for(const node of record.addedNodes)if(node.nodeType===1){if(node.matches('.btr-rail-track'))repairTrack(node);node.querySelectorAll('.btr-rail-track').forEach(repairTrack);}
    }
   }).observe(cover,{childList:true,attributes:true,attributeFilter:['hidden']});
  }
  function repairGallery(gallery){
   if(!gallery||!repairAssets())return;
   const tab=[...gallery.querySelectorAll('.btr-tabs [role="tab"]')].find(node=>/^ADVERTS(?:\s|\d|$)/.test(node.textContent.trim()));
   if(tab){
    const count=tab.querySelector('span');if(count&&count.textContent!==String(boxes.length))count.textContent=String(boxes.length);
    if(tab.getAttribute('aria-selected')==='true'){
     const pictures=[...gallery.querySelectorAll('.btr-grid.adverts img')];
     if(pictures.length!==boxes.length||pictures.some(image=>!allowedSources.has(srcOf(image))))tab.click();
    }
   }
   if(watchedGalleries.has(gallery))return;watchedGalleries.add(gallery);
   // This dialog changes only when a tab/image list changes, not with the apple animation.
   new MutationObserver(()=>repairGallery(gallery)).observe(gallery,{childList:true,subtree:true});
  }
  function repairLightbox(lightbox){
   if(!lightbox||!repairAssets())return;
   const kind=lightbox.querySelector('.btr-lb-caption small')?.textContent||'';
   const image=lightbox.querySelector('.btr-lb-stage img');
   const count=lightbox.querySelector('.btr-lb-count')?.textContent||'';
   if(lightbox.open&&/\/\s*ADVERT\s*$/.test(kind)&&(!image||!allowedSources.has(srcOf(image))||!count.endsWith('/ '+boxes.length))){
    window.breakthyruleGallery?.openLightbox?.(window.breakthyruleAssets.adverts,0,'adverts');
   }
   if(watchedLightboxes.has(lightbox))return;watchedLightboxes.add(lightbox);
   new MutationObserver(()=>repairLightbox(lightbox)).observe(lightbox,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
  }
  function repairBanner(banner){
   const image=banner.querySelector('img');if(!image||!isExcludedSource(image.getAttribute('src')))return;
   const used=new Set([...document.querySelectorAll('.ad-break img')].filter(other=>other!==image).map(srcOf));
   const ad=boxes.find(candidate=>!used.has(candidate.src))||boxes[0];
   image.removeAttribute('srcset');image.src=ad.src;image.width=Math.round(ad.ratio*100);image.height=100;image.dataset.adId=ad.id;
   banner.style.setProperty('--ar',(ad.ratio*1.4).toFixed(3));
   banner.setAttribute('aria-label',ad.name+' — enter the Garden of Eden');
  }
  function repairWorldCounts(root){
   const selector='button[aria-label^="Open the gallery:"][aria-label$=" adverts"]';
   const buttons=root.matches?.(selector)?[root]:[...root.querySelectorAll(selector)];
   for(const button of buttons){button.textContent='ADVERTS · '+boxes.length;button.setAttribute('aria-label','Open the gallery: '+boxes.length+' adverts');}
  }
  function scanContent(root){
   if(root.nodeType!==1)return;
   if(root.matches('.ad-break'))repairBanner(root);
   root.querySelectorAll('.ad-break').forEach(repairBanner);repairWorldCounts(root);
  }
  function watchMain(main){
   if(watchedRoots.has(main))return;watchedRoots.add(main);scanContent(main);
   new MutationObserver(records=>{
    for(const record of records)for(const node of record.addedNodes)scanContent(node);
   }).observe(main,{childList:true,subtree:true});
  }
  function inspectRoot(root){
   if(root.nodeType!==1)return;
   if(root.id==='btr-cover')repairCover(root);
   if(root.id==='btr-gallery')repairGallery(root);
   if(root.id==='btr-lightbox')repairLightbox(root);
   if(root.matches('main'))watchMain(root);
   root.querySelectorAll('main').forEach(watchMain);
   // Ad-breaks on pages without a main divider may be inserted directly before the footer.
   if(root.matches('.ad-break'))repairBanner(root);
   repairWorldCounts(root);
  }
  repairAssets();repairCover(document.getElementById('btr-cover'));repairGallery(document.getElementById('btr-gallery'));repairLightbox(document.getElementById('btr-lightbox'));
  document.querySelectorAll('main').forEach(watchMain);document.querySelectorAll('.ad-break').forEach(repairBanner);repairWorldCounts(document.body);
  // Direct body additions find delayed cover/dialog creation without observing every animated descendant.
  new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)inspectRoot(node);}).observe(document.body,{childList:true});
  window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>document.querySelectorAll('#btr-cover .btr-rail-track').forEach(repairTrack),180);},{passive:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();

(()=>{
 'use strict';
 if(window.__btrAdEntry)return;window.__btrAdEntry=true;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const safeSource=src=>{try{const u=new URL(src,location.origin);return u.origin===location.origin&&u.pathname.startsWith('/images/')?u.href:null;}catch{return null;}};
 const retiredAd=ad=>ad.id==='20-grape'||/^grape$/i.test(String(ad.name||'').trim())||/\/20-grape\.webp(?:[?#]|$)/i.test(String(ad.src||''));
 function mount(button,boxes){
  const cover=button.closest('#btr-cover');if(!cover||button.dataset.btrAds)return;
  button.dataset.btrAds='true';button.classList.add('btr-ad-enter');button.setAttribute('aria-label','Enter the 3D world');
  const wrap=document.createElement('div');wrap.className='btr-ad-entry';
  button.before(wrap);wrap.append(button);
  let image=document.createElement('img');image.alt='';image.decoding='async';
  const flashLayer=document.createElement('span');flashLayer.className='btr-ad-flash';flashLayer.setAttribute('aria-hidden','true');
  const message=document.createElement('span');message.className='btr-ad-message';message.textContent=boxes[0].name;
  const cta=document.createElement('span');cta.className='btr-ad-enter-label';cta.textContent='ENTER EDEN ↗';
  button.replaceChildren(image,message,cta,flashLayer);
  const tools=document.createElement('div');tools.className='btr-ad-entry-tools';tools.setAttribute('aria-label','Cover adverts');
  const count=document.createElement('span');count.className='btr-ad-count';count.setAttribute('aria-live','off');
  const previous=document.createElement('button');previous.type='button';previous.textContent='←';previous.setAttribute('aria-label','Previous advert');
  const pause=document.createElement('button');pause.type='button';
  const next=document.createElement('button');next.type='button';next.textContent='→';next.setAttribute('aria-label','Next advert');
  tools.append(count,previous,pause,next);wrap.append(tools);
  let index=0,timer=0,paused=reduced.matches,visible=!cover.hidden,epoch=0,accent=null;
  const cache=new Map();
  function load(i){
   const ad=boxes[i];if(cache.has(ad.id))return cache.get(ad.id);
   const promise=new Promise(resolve=>{const img=new Image();img.alt='';img.decoding='async';let settled=false;
    const finish=ok=>{if(settled)return;settled=true;clearTimeout(timeout);if(!ok)cache.delete(ad.id);resolve(ok?img:null);};
    const timeout=setTimeout(()=>finish(false),8000);// Retain the decoded node; cycling can display it without another decode.
    img.onload=()=>{if(img.decode)img.decode().then(()=>finish(true),()=>finish(true));else finish(true);};img.onerror=()=>finish(false);img.src=ad.src;
   });
   cache.set(ad.id,promise);return promise;
  }
  function label(){pause.textContent=reduced.matches?'Motion off':paused?'Play ads':'Pause ads';pause.disabled=reduced.matches;pause.setAttribute('aria-pressed',String(paused));}
  function running(){return !paused&&!reduced.matches&&!document.hidden&&visible&&!cover.hidden&&!document.querySelector('dialog[open]')&&!cover.classList.contains('leaving')&&!cover.classList.contains('ct-entering-cover');}
  function schedule(){clearTimeout(timer);timer=0;const play=running();wrap.dataset.adMotion=play?'running':'paused';if(!play)accent?.cancel();if(play)timer=setTimeout(()=>advance(1),700);}
  async function show(i,flash=true){
   const ticket=++epoch;clearTimeout(timer);timer=0;const decoded=await load(i),ok=!!decoded;
   if(ticket!==epoch)return;
   index=i;
   message.textContent=boxes[index].name;message.hidden=ok;
   if(ok){if(image!==decoded){image.replaceWith(decoded);image=decoded;}image.dataset.adId=boxes[index].id;image.hidden=false;}
   else{image.hidden=true;}
   count.textContent=`${index+1} / ${boxes.length} · ${boxes[index].name}`;
   if(flash&&running()){accent?.cancel();accent=flashLayer.animate([{opacity:.3},{opacity:0}],{duration:160,easing:'ease-out'});}
   load((index+1)%boxes.length);load((index+2)%boxes.length);schedule();
  }
  function advance(direction){show((index+direction+boxes.length)%boxes.length);}
  previous.addEventListener('click',()=>{advance(-1);});
  next.addEventListener('click',()=>{advance(1);});
  pause.addEventListener('click',()=>{paused=!paused;label();schedule();});
  // Opening the cover focuses ENTER EDEN; focus must not stop the advert loop.
  const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting&&!cover.hidden;schedule();});io.observe(wrap);
  new MutationObserver(schedule).observe(cover,{attributes:true,attributeFilter:['hidden','class']});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)accent?.cancel();schedule();});
  // A photo dialog pauses the sequence; closing it resumes at the same ad.
  document.addEventListener('toggle',schedule,true);
  reduced.addEventListener('change',()=>{if(reduced.matches){paused=true;accent?.cancel();}label();schedule();});
  window.addEventListener('pagehide',()=>{clearTimeout(timer);accent?.cancel();wrap.dataset.adMotion='paused';});
  window.addEventListener('pageshow',schedule);
  label();show(0,false);
 }
 async function init(){
  let boxes;
  try{const r=await fetch('/site/data/ad-boxes.json');if(!r.ok)return;const data=await r.json();const seen=new Set();boxes=(data.boxes||[]).filter(ad=>ad&&ad.id&&!retiredAd(ad)&&!seen.has(ad.id)&&safeSource(ad.src)&&(seen.add(ad.id),true)).map(ad=>({...ad,src:safeSource(ad.src)}));}catch{return;}
  if(!boxes.length)return;
  const apply=()=>{const button=document.querySelector('#btr-cover .btr-actions>.btr-btn.primary');if(!button)return false;mount(button,boxes);return true;};
  if(apply())return;
  const observer=new MutationObserver(()=>{if(apply())observer.disconnect();});observer.observe(document.body,{childList:true,subtree:true});setTimeout(()=>observer.disconnect(),20000);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

/* Optional postcard play mode. The existing full-frame wall and viewer stay authoritative. */
(()=>{
 'use strict';
 if(window.BTRPostcardShuffle)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const MAX=12, PERIOD=8400;
 let initialized=false,enabled=false,paused=false,hover=false,visible=true,drag=null,timer=0,resizeTimer=0;
 let wall,toolbar,toggle,section,board,pauseButton,dealButton,note,dialog,returnFocus;
 let cards=[],order=[],sourceKey='',lastFilter='',observer;
 const make=(tag,className,text)=>{const e=document.createElement(tag);if(className)e.className=className;if(text)e.textContent=text;return e;};
 const randomOrder=(length,previous=[])=>{
  const values=Array.from({length},(_,i)=>i);
  for(let i=length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[values[i],values[j]]=[values[j],values[i]];}
  if(length>1&&values.every((n,i)=>n===previous[i]))values.push(values.shift());
  return values;
 };
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 function currentFilter(){return window.BTRCollage?.current?.getState()?.filter||document.querySelector('#filters [aria-pressed="true"]')?.textContent||'all';}
 function updatePlayback(){
  clearTimeout(timer);timer=0;
  if(!initialized)return;
  const stopped=paused||reduced.matches;
  pauseButton.textContent=stopped?'Resume shuffle':'Pause shuffle';
  pauseButton.setAttribute('aria-pressed',String(stopped));
  pauseButton.disabled=reduced.matches;
  pauseButton.title=reduced.matches?'Automatic movement is off for reduced motion':'';
  if(!enabled||stopped||document.hidden||!visible||hover||drag||dialog?.open||board.contains(document.activeElement))return;
  timer=setTimeout(()=>{deal(false);updatePlayback();},PERIOD);
 }
 function layout(){
  if(!enabled||!cards.length)return;
  const w=board.clientWidth;
  const columns=w<540?2:w<850?3:4;
  const gap=w<540?17:28,pad=w<540?12:20;
  const width=(w-pad*2-gap*(columns-1))/columns;
  const height=width*1.17;
  board.style.height=(Math.ceil(cards.length/columns)*(height+gap)+pad*2)+'px';
  cards.forEach((card,i)=>{
   const slot=order[i]??i;
   card.x=pad+(slot%columns)*(width+gap);
   card.y=pad+Math.floor(slot/columns)*(height+gap)+6;
   card.width=width;card.height=height;
   card.node.style.width=width+'px';card.node.style.height=height+'px';
   card.node.style.transform=`translate(${card.x}px,${card.y}px) rotate(${card.angle}deg)`;
  });
 }
 function deal(announce=true){
  if(!enabled||drag||dialog?.open)return;
  order=randomOrder(cards.length,order);
  cards.forEach(card=>{card.angle=(Math.random()*7-3.5).toFixed(2);card.node.classList.remove('is-dragged');});
  layout();
  if(announce)note.textContent='Fresh arrangement. Tap a photo to look closer; drag to pause the shuffle.';
 }
 function pauseAfterInteraction(){paused=true;updatePlayback();note.textContent='Shuffle paused. Arrange a postcard, or choose Resume shuffle.';}
 function openPhoto(card){
  if(!enabled||!card.source||dialog?.open)return;
  returnFocus=card.node;
  // Uses the original button's existing listener, retaining its full-photo image and navigation.
  card.source.click();updatePlayback();
 }
 function wireCard(card){
  const node=card.node;
  node.addEventListener('click',event=>{if(card.suppressClick){card.suppressClick=false;event.preventDefault();return;}openPhoto(card);});
  node.addEventListener('pointerdown',event=>{
   if(event.button!==0||!event.isPrimary)return;
   drag={card,pointer:event.pointerId,x:event.clientX,y:event.clientY,moved:false,type:event.pointerType};
   clearTimeout(timer);timer=0;
   node.setPointerCapture?.(event.pointerId);
  });
  node.addEventListener('pointermove',event=>{
   if(!drag||drag.pointer!==event.pointerId||drag.card!==card)return;
   const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
   if(!drag.moved&&Math.hypot(dx,dy)<7)return;
   if(!drag.moved&&drag.type==='touch'&&Math.abs(dy)>Math.abs(dx)*1.25)return;
   if(!drag.moved){drag.moved=true;pauseAfterInteraction();node.classList.add('is-dragged');}
   drag.lastX=clamp(card.x+dx,0,board.clientWidth-card.width);drag.lastY=clamp(card.y+dy,0,board.clientHeight-card.height);
   node.style.transform=`translate(${drag.lastX}px,${drag.lastY}px) rotate(${card.angle}deg)`;
  });
  const end=event=>{
   if(!drag||drag.pointer!==event.pointerId||drag.card!==card)return;
   card.suppressClick=drag.moved&&event.type!=='pointercancel';
   if(drag.moved){card.x=drag.lastX;card.y=drag.lastY;}
   setTimeout(()=>{card.suppressClick=false;},100);
   if(node.hasPointerCapture?.(event.pointerId))node.releasePointerCapture(event.pointerId);
   drag=null;updatePlayback();
  };
  node.addEventListener('pointerup',end);node.addEventListener('pointercancel',end);
  node.addEventListener('keydown',event=>{
   const keys={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,-14],ArrowDown:[0,14]};
   if(!keys[event.key])return;
   event.preventDefault();pauseAfterInteraction();
   const [dx,dy]=keys[event.key];card.x=clamp(card.x+dx,0,board.clientWidth-card.width);card.y=clamp(card.y+dy,0,board.clientHeight-card.height);
   node.classList.add('is-dragged');node.style.transform=`translate(${card.x}px,${card.y}px) rotate(${card.angle}deg)`;
  });
 }
 function sync(){
  if(!enabled)return;
  const unique=new Set();
  const sources=[...wall.querySelectorAll('.btr-collage-card')].filter(source=>{
   const key=source.dataset.photoId||source.querySelector('img')?.src;
   if(!key||unique.has(key))return false;unique.add(key);return true;
  }).slice(0,MAX);
  if(!sources.length){setEnabled(false);return;}
  const key=sources.map(e=>(e.dataset.photoId||'')+':'+e.dataset.sequence).join('|');
  const filter=currentFilter();
  if(key===sourceKey&&filter===lastFilter){cards.forEach((card,i)=>card.source=sources[i]);return;}
  sourceKey=key;lastFilter=filter;
  cards=sources.map((source,i)=>{
   const photograph=source.querySelector('img');
   const node=make('button','btr-shuffle-card');node.type='button';
   node.setAttribute('aria-label',source.getAttribute('aria-label')||'Open photograph');
   node.setAttribute('aria-describedby','btr-shuffle-instructions');
   const image=make('img');image.src=photograph.currentSrc||photograph.src;image.alt=photograph.alt;image.draggable=false;image.loading=i<4?'eager':'lazy';image.decoding='async';
   node.append(image);
   const card={node,source,angle:(Math.random()*7-3.5).toFixed(2),x:0,y:0};wireCard(card);return card;
  });
  board.replaceChildren(...cards.map(c=>c.node));
  order=randomOrder(cards.length);layout();updatePlayback();
 }
 function setEnabled(value){
  if(!initialized||value===enabled)return;
  if(value){
   enabled=true;paused=reduced.matches;section.hidden=false;
   sync();if(!enabled)return;
   document.body.classList.add('btr-shuffle-active');
   toggle.textContent='Photo wall';toggle.setAttribute('aria-pressed','true');
   note.textContent='Tap to look closer. Drag a postcard to pause; arrow keys move the focused card.';
   layout();updatePlayback();
  }else{
   enabled=false;clearTimeout(timer);timer=0;drag=null;
   document.body.classList.remove('btr-shuffle-active');section.hidden=true;
   toggle.textContent='Shuffle postcards';toggle.setAttribute('aria-pressed','false');
   sourceKey='';cards=[];board.replaceChildren();
   // Hiding the wall makes its measured row heights zero. Rebuild the same filter on return.
   window.BTRCollage?.current?.setFilter(currentFilter());
   toggle.focus({preventScroll:true});
  }
 }
 function init(){
  if(initialized||document.body.dataset.page!=='gallery')return;
  wall=document.querySelector('#btr-collage');toolbar=document.querySelector('#btr-collage-toolbar');dialog=document.querySelector('dialog.btr-collage-viewer');
  if(!wall||!toolbar||!dialog||!wall.querySelector('.btr-collage-card'))return;
  initialized=true;
  toggle=make('button','btr-shuffle-toggle','Shuffle postcards');toggle.type='button';toggle.setAttribute('aria-pressed','false');toggle.setAttribute('aria-controls','btr-shuffle-section');toolbar.append(toggle);
  section=make('section','btr-shuffle-section');section.id='btr-shuffle-section';section.setAttribute('aria-label','Shuffle postcards');section.hidden=true;
  const head=make('div','btr-shuffle-head');
  const title=make('h2',null,'A little shuffle.');
  const controls=make('div','btr-shuffle-actions');
  dealButton=make('button',null,'Deal again ↻');dealButton.type='button';
  pauseButton=make('button',null,'Pause shuffle');pauseButton.type='button';
  controls.append(dealButton,pauseButton);head.append(title,controls);
  note=make('p','btr-shuffle-note');note.id='btr-shuffle-instructions';note.setAttribute('role','status');
  board=make('div','btr-shuffle-board');board.setAttribute('aria-label','Postcards from this photo wall');
  const foot=make('p','btr-shuffle-foot','A handful from this view. Choose Photo wall to keep exploring the whole gallery.');
  section.append(head,note,board,foot);wall.before(section);
  toggle.addEventListener('click',()=>setEnabled(!enabled));
  dealButton.addEventListener('click',()=>{deal();updatePlayback();});
  pauseButton.addEventListener('click',()=>{paused=!paused;note.textContent=paused?'Shuffle paused. Tap a photo or arrange the cards.':'Shuffle resumes when you move away from the cards.';updatePlayback();});
  section.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){hover=true;updatePlayback();}});
  section.addEventListener('pointerleave',()=>{hover=false;updatePlayback();});
  section.addEventListener('focusin',updatePlayback);section.addEventListener('focusout',()=>setTimeout(updatePlayback,0));
  dialog.addEventListener('close',()=>requestAnimationFrame(()=>{returnFocus?.isConnected&&returnFocus.focus({preventScroll:true});returnFocus=null;updatePlayback();}));
  window.addEventListener('btr:collagechange',()=>{sync();updatePlayback();});
  window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(layout,100);},{passive:true});
  document.addEventListener('visibilitychange',updatePlayback);
  window.addEventListener('pagehide',()=>{clearTimeout(timer);timer=0;});window.addEventListener('pageshow',updatePlayback);
  reduced.addEventListener('change',()=>{if(reduced.matches)paused=true;updatePlayback();});
  if('IntersectionObserver'in window){observer=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting!==false;updatePlayback();},{rootMargin:'100px'});observer.observe(section);}
  updatePlayback();
 }
 window.BTRPostcardShuffle={init,getState:()=>({initialized,enabled,paused:paused||reduced.matches,count:cards.length,filter:lastFilter,timer:!!timer})};
 window.addEventListener('btr:collagechange',init);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

(()=>{
 'use strict';
 if(window.__btrDiscoveryReady)return;window.__btrDiscoveryReady=true;
 // DISCOVERY_LOGIC_START
 const MOODS={
  Dreamy:['dance-to-your-vibration-tee','family-tank','pari-tee','every-kiss-tank','over-the-hill-tee','divine-mother-tee','atlantis-parlour-tank','007-tee','eternal-thermal','eternal-crewneck'],
  Loud:['war-witnesses-tee','blackmarket-baby-tee','divide-conquer-crewneck','project-star-gate-tee','wanted-jesus-tee','bulletproof-tee','spiritual-warfare-tank','warlord-longsleeve'],
  Sacred:['god-loves-you-tee','sacrificial-beanie','cross-tee','jesus-star-tee','sacred-masters-tee','adonai-tee','rosary-heart-tank','divine-mother-tee','gods-chariot-crop','oh-allah-tee','kiss-rosary-tee','jesus-health-insurance-hoodie','god-loves-you-v2-tee','jesus-companion-tee'],
  Strange:['all-seeing-tee','hermetic-hoodie','veil-crewneck','initiates-coach-jacket','illuminati-crewneck','green-eye-crewneck','project-star-gate-tee','cave-painting-tee','apple-gloves','atlantis-parlour-tank']
 };
 function shuffled(items,random=Math.random){const a=items.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
 function dealDeck(items,previousId,random=Math.random){
  const unique=[...new Map(items.map(x=>[x.id,x])).values()];
  const kinds=shuffled([...new Set(unique.map(x=>x.kind))],random),lead=[];
  for(const kind of kinds){const candidates=unique.filter(x=>x.kind===kind&&x.id!==previousId);const pool=candidates.length?candidates:unique.filter(x=>x.kind===kind);if(pool.length)lead.push(pool[Math.floor(random()*pool.length)]);}
  const used=new Set(lead.map(x=>x.id));let result=[...lead,...shuffled(unique.filter(x=>!used.has(x.id)),random)];
  if(result.length>1&&result[0].id===previousId){const other=result.findIndex(x=>x.id!==previousId);[result[0],result[other]]=[result[other],result[0]];}
  return result;
 }
 function moodsFor(slug){return Object.keys(MOODS).filter(mood=>MOODS[mood].includes(slug));}
 // DISCOVERY_LOGIC_END
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),active=new Set();
 const make=(tag,className,text)=>{const e=document.createElement(tag);if(className)e.className=className;if(text!=null)e.textContent=text;return e;};
 function animate(el,frames,options){if(motion.matches||document.hidden||!el.animate)return;const a=el.animate(frames,options);active.add(a);const clean=()=>active.delete(a);a.addEventListener('finish',clean,{once:true});a.addEventListener('cancel',clean,{once:true});}
 function settle(){for(const a of active)a.cancel();active.clear();}
 motion.addEventListener('change',e=>{if(e.matches)settle();});document.addEventListener('visibilitychange',()=>{if(document.hidden)settle();});window.addEventListener('pagehide',settle);
 function photoURL(src){try{const u=new URL(src,location.href);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch{return '';}}
 const fallbackGarments=[
  {slug:'war-witnesses-tee',name:'WAR / Witnesses Tee',photo:'/products/war-tee-front.webp',tagline:'Front: the theatre. Back: the witnesses.'},
  {slug:'god-loves-you-tee',name:'God Loves You Tee',photo:'/products/god-loves-you-tee.webp',tagline:'He has a great plan. Wear the proof.'},
  {slug:'dance-to-your-vibration-tee',name:'Dance To Your Vibration Tee',photo:'/products/dance-to-your-vibration-tee.webp',tagline:'Tune in. The whole world is already listening.'},
  {slug:'cross-tee',name:'Cross Tee',photo:'/products/000-6B49F5B5-3F27-4F32-B604-01645A7AE0CD.webp',tagline:'The mark that splits the world in two.'}
 ];
 const worlds=[
  {id:'world-library',kind:'world',title:'A detour to the library',description:'Step into the garden and visit the library.',href:'/showroom?discover=library',label:'Visit the library ↗',place:'LIBRARY',symbol:'✳'},
  {id:'world-gallery',kind:'world',title:'Meet the gallery wall',description:'See the photographs inside the 3D garden.',href:'/showroom?discover=gallery',label:'Visit the gallery wall ↗',place:'GALLERY',symbol:'✦'},
  {id:'world-music',kind:'world',title:'Follow the music',description:'Take a seat at the garden’s amphitheater.',href:'/showroom?discover=music',label:'Visit the amphitheater ↗',place:'MUSIC',symbol:'♫'}
 ];
 let poolPromise,deck=[],lastId='',dialog,deal,explore,body,status,lastTrigger;
 function loadPool(){
  if(poolPromise)return poolPromise;
  const garments=window.siteGarments?.()||[];
  const clothing=(garments.length?garments:fallbackGarments).filter(g=>g.slug&&(g.photo||g.images?.[0])).map(g=>({id:'garment-'+g.slug,kind:'garment',title:g.name,description:g.tagline||'A piece from the Break Thy Rule collection.',src:photoURL(g.photo||g.images[0]),alt:g.imageAlt||g.name,href:'/product?item='+encodeURIComponent(g.slug),label:'Explore this garment ↗'}));
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),8000);
  poolPromise=fetch('/site/data/gallery.json',{signal:abort.signal}).then(r=>r.ok?r.json():null).then(data=>(data?.items||[]).filter(x=>x.src).map(x=>({id:'photo-'+(x.id||x.src),kind:'photo',title:'A postcard from the archive',description:x.alt||'A photograph from the Break Thy Rule gallery.',src:photoURL(x.src),alt:x.alt||'',href:'/gallery?filter='+encodeURIComponent(['worn','garments','inspiration'].includes(x.category)?x.category:'all'),label:'Explore the gallery ↗'}))).catch(()=>[]).then(photos=>[...clothing,...photos.filter(x=>x.src),...worlds]).finally(()=>clearTimeout(timer));
  return poolPromise;
 }
 function createDialog(){
  if(dialog)return;
  dialog=make('dialog','btr-surprise-dialog');dialog.id='btr-surprise-dialog';dialog.setAttribute('aria-labelledby','btr-surprise-title');
  const head=make('header','btr-surprise-head');const eyebrow=make('p','','Surprise me');eyebrow.id='btr-surprise-title';const close=make('button','btr-surprise-close','×');close.type='button';close.setAttribute('aria-label','Close Surprise Me');close.addEventListener('click',()=>dialog.close());head.append(eyebrow,close);
  body=make('div','btr-surprise-body');const initialTitle=make('h2','','Dealing a little detour…');body.append(initialTitle);status=make('p','btr-surprise-status','Dealing your next discovery…');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const foot=make('footer','btr-surprise-actions');deal=make('button','btr-discovery-button','Deal another ↻');deal.type='button';deal.addEventListener('click',showNext);explore=make('a','btr-discovery-button btr-discovery-primary','Explore ↗');explore.hidden=true;foot.append(deal,explore);dialog.append(head,body,status,foot);document.body.append(dialog);
  dialog.addEventListener('close',()=>{settle();lastTrigger?.focus?.({preventScroll:true});});
  dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();});
 }
 async function showNext(){
  if(deal.disabled)return;deal.disabled=true;status.textContent='Dealing your next discovery…';
  const pool=await loadPool();if(!dialog.open){deal.disabled=false;return;}
  if(!deck.length)deck=dealDeck(pool,lastId);const item=deck.shift();lastId=item.id;
  const media=make('div','btr-surprise-media');
  if(item.src){const image=make('img');image.alt=item.alt||'';image.decoding='async';image.src=item.src;image.addEventListener('error',()=>{media.replaceChildren(make('span','btr-surprise-image-fallback',item.kind==='photo'?'ARCHIVE':'THE COLLECTION'));},{once:true});media.append(image);}
  else{media.classList.add('btr-surprise-world');const symbol=make('span','btr-surprise-symbol',item.symbol);symbol.setAttribute('aria-hidden','true');media.append(symbol,make('span','btr-surprise-place',item.place));}
  const copy=make('div','btr-surprise-copy');const kind=make('p','btr-surprise-kind',item.kind==='garment'?'From the collection':item.kind==='photo'?'From the gallery':'Inside the 3D world');const title=make('h2','',item.title);title.id='btr-discovery-result-title';copy.append(kind,title,make('p','btr-surprise-description',item.description));
  body.replaceChildren(media,copy);dialog.dataset.kind=item.kind;dialog.dataset.discoveryId=item.id;explore.href=item.href;explore.textContent=item.label;explore.hidden=false;deal.disabled=false;status.textContent='Found: '+item.title+'.';
  animate(body,[{opacity:0,transform:'translateY(18px) rotate(-3deg) scale(.97)'},{opacity:1,transform:'translateY(-3px) rotate(1deg) scale(1.01)',offset:.7},{opacity:1,transform:'none'}],{duration:430,easing:'cubic-bezier(.2,.8,.3,1)'});
 }
 function surpriseButton(){const b=make('button','btr-discovery-button btr-surprise-trigger','Surprise me ✦');b.type='button';b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls','btr-surprise-dialog');b.addEventListener('click',()=>{createDialog();lastTrigger=b;if(!dialog.open)dialog.showModal();showNext();});return b;}
 function setupSurprise(){
  const hero=document.querySelector('.hero-actions');if(hero&&!hero.querySelector('.btr-surprise-trigger'))hero.append(surpriseButton());
  const main=document.querySelector('main'),head=document.querySelector('.page-head');
  if(!hero&&head&&!head.querySelector('.btr-surprise-trigger')){const invite=make('div','btr-discovery-invite');invite.append(make('p','','Let chance choose your next stop.'),surpriseButton());head.append(invite);}
  const footer=document.querySelector('.site-foot');if(footer&&!footer.querySelector('.btr-surprise-trigger')){const invite=make('div','btr-discovery-footer');invite.append(make('span','','One more discovery?'),surpriseButton());footer.append(invite);}
 }
 function setupMoods(){
  const grid=document.querySelector('#product-grid');if(!grid)return;
  function mount(){
   const cards=[...grid.querySelectorAll('.product-card')];if(!cards.length||document.querySelector('.btr-mood-bar'))return false;
   const cardSlug=card=>{try{return new URL(card.href,location.href).searchParams.get('item');}catch{return '';}};
   const groups=Object.keys(MOODS).filter(mood=>cards.some(card=>moodsFor(cardSlug(card)).includes(mood)));
   if(!groups.length)return true;
   const bar=make('div','btr-mood-bar');bar.setAttribute('aria-label','Shop by mood');
   const intro=make('div','btr-mood-intro');intro.append(make('strong','','Shop by mood'),make('span','','Follow a feeling.'));
   const controls=make('div','btr-mood-controls');controls.setAttribute('role','group');controls.setAttribute('aria-label','Mood filters');
   const count=make('p','btr-mood-count');count.setAttribute('role','status');const more=document.querySelector('#collection-more'),nativeStatus=document.querySelector('#grid-status'),shelfNote=document.querySelector('#products .shelf-note');let saved=null;
   const buttons=[];
   function choose(mood){
    if(mood==='All'){
     if(saved){cards.forEach((card,i)=>card.hidden=saved.hidden[i]);if(more)more.hidden=saved.moreHidden;if(nativeStatus)nativeStatus.hidden=saved.statusHidden;if(shelfNote)shelfNote.hidden=saved.noteHidden;saved=null;}
     grid.classList.remove('btr-mood-filtering');count.textContent='All moods · '+cards.length+' pieces in the collection';
    }else{
     if(!saved)saved={hidden:cards.map(c=>c.hidden),moreHidden:more?.hidden,statusHidden:nativeStatus?.hidden,noteHidden:shelfNote?.hidden};
     let visible=0;for(const card of cards){const match=moodsFor(cardSlug(card)).includes(mood);card.hidden=!match;if(match)visible++;}
     if(more)more.hidden=true;if(nativeStatus)nativeStatus.hidden=true;if(shelfNote)shelfNote.hidden=true;grid.classList.add('btr-mood-filtering');count.textContent=mood+' · '+visible+' '+(visible===1?'piece':'pieces');
    }
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mood===mood)));
    animate(grid,[{opacity:.35,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:300,easing:'ease-out'});
   }
   for(const mood of ['All',...groups]){const b=make('button','btr-mood-button',mood);b.type='button';b.dataset.mood=mood;b.setAttribute('aria-controls','product-grid');b.setAttribute('aria-pressed',String(mood==='All'));b.addEventListener('click',()=>choose(mood));buttons.push(b);controls.append(b);}
   count.textContent='All moods · '+cards.length+' pieces in the collection';bar.append(intro,controls,count);grid.before(bar);return true;
  }
  if(mount())return;const observer=new MutationObserver(()=>{if(mount())observer.disconnect();});observer.observe(grid,{childList:true});const timer=setTimeout(()=>observer.disconnect(),15000);window.addEventListener('pagehide',()=>{clearTimeout(timer);observer.disconnect();},{once:true});
 }
 function worldDetour(){
  const place=new URLSearchParams(location.search).get('discover'),ids={library:'library-view',gallery:'wall-view',music:'amphitheater-view'};const id=ids[place];if(!id||!document.querySelector('#world'))return;
  let done=false;let observer,timer;const finish=()=>{observer?.disconnect();clearTimeout(timer);};
  const arrive=()=>{const b=document.getElementById(id);if(done||!b||b.disabled||typeof b.onclick!=='function')return;done=true;finish();b.click();};
  observer=new MutationObserver(arrive);observer.observe(document.querySelector('#world').parentElement,{attributes:true,subtree:true,attributeFilter:['disabled']});
  timer=setTimeout(finish,20000);window.addEventListener('load',arrive,{once:true});window.addEventListener('pagehide',finish,{once:true});arrive();
 }
 function start(){worldDetour();if(!document.querySelector('.site-top'))return;setupSurprise();setupMoods();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();

/* DOM-only Lab feedback and a photo detail layer; the live configurator owns its state. */
(()=>{
 'use strict';
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const running=new Map();
 let stampTimer=0;
 function stopMotion(){for(const a of running.values())a.cancel();running.clear();}
 function animate(el,frames,options={}){
  if(!el||!el.isConnected||motion.matches||document.hidden||!el.animate)return;
  running.get(el)?.cancel();
  const a=el.animate(frames,{duration:520,easing:'cubic-bezier(.2,.85,.2,1)',...options});running.set(el,a);
  const clear=()=>{if(running.get(el)===a)running.delete(el);};
  a.addEventListener('finish',clear,{once:true});a.addEventListener('cancel',clear,{once:true});
 }
 motion.addEventListener('change',e=>{if(e.matches)stopMotion();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMotion();});
 window.addEventListener('pagehide',stopMotion);
 const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;};
 function completedDesign(form){
  const review=document.getElementById('review-spec');
  const total=document.getElementById('total');
  return !!form.querySelector('input[name="size"]:checked')&&!!review?.children.length&&!review.querySelector('.pending')&&!!total?.textContent.trim()&&total.textContent.trim()!=='—';
 }
 function initLab(){
  const form=document.getElementById('lab-form'),stage=document.querySelector('body[data-page="lab"] .stage-frame');
  if(!form||!stage||stage.dataset.btrReactions)return;
  stage.dataset.btrReactions='true';stage.classList.add('btr-lab-reactive');
  const stamp=make('div','btr-lab-stamp');stamp.hidden=true;stamp.setAttribute('aria-hidden','true');stage.append(stamp);
  const status=make('p','btr-dynamic-sr');status.setAttribute('role','status');status.setAttribute('aria-live','polite');stage.after(status);
  let celebrated=completedDesign(form);
  const feedbackTasks=new Set();
  // Capture records the original input/tile before the native configurator replaces it.
  // A new task runs after all target and bubble listeners have rebuilt the review.
  // Microtasks may run between native event listeners, so they are too early here.
  function afterInteraction(fn){
   const timer=setTimeout(()=>{feedbackTasks.delete(timer);if(!document.hidden&&stage.isConnected)fn();},0);
   feedbackTasks.add(timer);
  }
  function clearFeedback(){for(const timer of feedbackTasks)clearTimeout(timer);feedbackTasks.clear();}
  window.addEventListener('pagehide',clearFeedback);
  function showStamp(label,src,complete=false){
   if(document.hidden)return;
   clearTimeout(stampTimer);stamp.replaceChildren();stamp.classList.toggle('is-complete',complete);
   if(src){const image=make('img');image.src=src;image.alt='';stamp.append(image);}
   stamp.append(make('span','',label));stamp.hidden=false;
   status.textContent=complete?'Design choices complete.':label+' selected.';
   animate(stamp,[{opacity:0,transform:'scale(1.6) rotate(-16deg)'},{opacity:1,transform:'scale(.94) rotate(-5deg)',offset:.6},{opacity:1,transform:'scale(1) rotate(-5deg)'}],{duration:480});
   stampTimer=setTimeout(()=>{stamp.hidden=true;},complete?2200:1250);
  }
  function checkComplete(){
   if(celebrated||!completedDesign(form))return;
   celebrated=true;stage.dataset.btrCelebrated='true';showStamp('YOUR DESIGN. YOUR RULES.',null,true);
   animate(stage,[{transform:'perspective(900px) rotateY(0) rotate(0)'},{transform:'perspective(900px) rotateY(12deg) rotate(-1deg)',offset:.28},{transform:'perspective(900px) rotateY(-8deg) rotate(1deg)',offset:.58},{transform:'perspective(900px) rotateY(3deg) rotate(-.3deg)',offset:.8},{transform:'perspective(900px) rotateY(0) rotate(0)'}],{duration:850});
  }
  form.addEventListener('change',event=>{
   const target=event.target;if(!(target instanceof Element))return;
   const name=target.getAttribute('name'),value=target.value;
   afterInteraction(()=>{
    if(name==='color'){
     const selected=form.querySelector('input[name="color"]:checked');
     animate(selected?.closest('.choice')?.querySelector('.swatch')||selected?.closest('.choice'),[{transform:'scale(1)'},{transform:'scale(.78)',offset:.25},{transform:'scale(1.18)',offset:.6},{transform:'scale(1)'}]);
     stage.dataset.btrColorReaction=value;
    }
    if(name==='artwork'){
     const selected=form.querySelector('input[name="artwork"]:checked');
     const title=selected?.closest('.choice')?.querySelector('.choice-title');
     const label=title?.firstChild?.textContent.trim()||'Artwork';
     if(value!=='pick'){showStamp(label);stage.dataset.btrArtReaction=value;}
    }
    checkComplete();
   });
  },true);
  form.addEventListener('click',event=>{
   const target=event.target instanceof Element?event.target:null;
   const tile=target?.closest('.pick-tile');
   const action=target?.closest('#redraw,#chaos,#keep-draw');
   if(tile){
    const src=tile.querySelector('img')?.getAttribute('src'),label=tile.querySelector('span')?.textContent.trim()||'Artwork',wasSelected=tile.getAttribute('aria-selected')==='true';
    afterInteraction(()=>{
     const selected=[...form.querySelectorAll('.pick-tile[aria-selected="true"]')].some(t=>t.querySelector('img')?.getAttribute('src')===src);
     if(!wasSelected&&selected){showStamp(label,src);stage.dataset.btrArtReaction=label;}
     checkComplete();
    });
   }else if(action){afterInteraction(()=>{showStamp('New artwork');stage.dataset.btrArtReaction='draw';checkComplete();});}
  },true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearFeedback();clearTimeout(stampTimer);stamp.hidden=true;}});
 }
 function initDetails(){
  const page=document.querySelector('.product-page'),info=page?.querySelector('.product-info'),viewer=page?.querySelector('#viewer');
  if(!info||!viewer||page.dataset.btrDetails)return;
  page.dataset.btrDetails='true';
  const launch=make('button','btr-look-launch','＋ Look closer');launch.type='button';launch.setAttribute('aria-haspopup','dialog');
  info.querySelector('#thumbs')?.after(launch);
  const hotspot=make('button','btr-look-hotspot','＋');hotspot.type='button';hotspot.setAttribute('aria-label','Look closer at garment photographs and story');hotspot.title='Look closer';viewer.append(hotspot);
  // Keep this button out of the existing drag-to-turn gesture.
  hotspot.addEventListener('pointerdown',event=>event.stopPropagation());
  const dialog=make('dialog','btr-look-dialog');dialog.id='btr-look-closer';dialog.setAttribute('aria-labelledby','btr-look-title');
  const header=make('header','btr-look-header'),heading=make('div'),eyebrow=make('p','btr-look-eyebrow','THE DETAILS'),title=make('h2');title.id='btr-look-title';heading.append(eyebrow,title);
  const close=make('button','btr-look-close','×');close.type='button';close.setAttribute('aria-label','Close garment details');header.append(heading,close);
  const body=make('div','btr-look-body'),visual=make('div','btr-look-visual'),photoWrap=make('div','btr-look-photo'),image=make('img');image.decoding='async';image.alt='';photoWrap.append(image);
  const markers=make('div','btr-look-markers');
  const details=[['Upper detail',50,30],['Centre detail',50,52],['Lower detail',50,75]];
  const markerButtons=details.map(([label,x,y],i)=>{const b=make('button','btr-look-point',String(i+1));b.type='button';b.style.left=x+'%';b.style.top=y+'%';b.setAttribute('aria-label','Zoom '+label.toLowerCase());b.setAttribute('aria-pressed','false');markers.append(b);return b;});
  photoWrap.append(markers);
  const toolbar=make('div','btr-look-toolbar'),overview=make('button','','Full photo'),zoomStatus=make('span','btr-look-zoom-label','Full photo');overview.type='button';overview.setAttribute('aria-pressed','true');zoomStatus.setAttribute('role','status');toolbar.append(overview,zoomStatus);
  const film=make('div','btr-look-film');film.setAttribute('aria-label','Choose a garment photograph');visual.append(photoWrap,toolbar,film);
  const story=make('aside','btr-look-story'),storyHeading=make('h3','','Behind the print'),tagline=make('p','btr-look-tagline'),description=make('p','btr-look-description'),note=make('p','btr-look-note','Tap the numbered points to inspect the photograph.');story.append(storyHeading,tagline,description,note);body.append(visual,story);dialog.append(header,body);document.body.append(dialog);
  let photos=[],index=0,lastTrigger=null;
  function zoom(detail){
   const target=detail==null?null:details[detail];
   image.style.transformOrigin=target?target[1]+'% '+target[2]+'%':'50% 50%';image.style.transform=target?'scale(2.25)':'scale(1)';
   photoWrap.classList.toggle('is-zoomed',!!target);zoomStatus.textContent=target?target[0]:'Full photo';overview.setAttribute('aria-pressed',String(!target));markerButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===detail)));
  }
  markerButtons.forEach((b,i)=>b.addEventListener('click',()=>zoom(i)));overview.addEventListener('click',()=>zoom(null));
  function showPhoto(n){
   index=(n+photos.length)%photos.length;const item=photos[index];if(!item)return;
   image.src=item.src;image.alt=(document.getElementById('name')?.textContent||'Garment')+' — '+item.label;
   [...film.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));zoom(null);
  }
  function open(trigger){
   const unique=new Set();photos=[];
   for(const thumb of page.querySelectorAll('#thumbs img')){const src=thumb.getAttribute('src');if(src&&!unique.has(src)){unique.add(src);photos.push({src,label:thumb.alt||'Photo '+(photos.length+1)});}}
   if(!photos.length){const photo=page.querySelector('#photo');if(photo?.getAttribute('src'))photos.push({src:photo.getAttribute('src'),label:'Original photograph'});}
   if(!photos.length)return;
   title.textContent=document.getElementById('name')?.textContent||'Look closer';tagline.textContent=document.getElementById('tagline')?.textContent||'';description.textContent=document.getElementById('description')?.textContent||'';
   storyHeading.hidden=!description.textContent.trim();description.hidden=!description.textContent.trim();tagline.hidden=!tagline.textContent.trim();
   film.replaceChildren(...photos.map((p,i)=>{const b=make('button','',p.label);b.type='button';b.setAttribute('aria-label','View '+p.label);b.addEventListener('click',()=>showPhoto(i));return b;}));film.hidden=photos.length<2;
   lastTrigger=trigger;showPhoto(0);dialog.showModal();close.focus();
   animate(body,[{opacity:0,transform:'translateY(16px) rotate(-1deg)'},{opacity:1,transform:'translateY(0) rotate(0)'}],{duration:260});
  }
  launch.addEventListener('click',()=>open(launch));hotspot.addEventListener('click',()=>open(hotspot));close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>{zoom(null);lastTrigger?.focus({preventScroll:true});});
  dialog.addEventListener('keydown',event=>{if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();showPhoto(index+(event.key==='ArrowRight'?1:-1));}});
  window.addEventListener('pagehide',()=>{if(dialog.open)dialog.close();});
 }
 function start(){initLab();initDetails();}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
