(()=>{
 'use strict';
 const html=document.documentElement;
 if(html.classList.contains('btr-playful-site'))return;
 html.classList.add('btr-playful-site');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const active=new Set();
 function settle(){for(const animation of active)animation.cancel();active.clear();}
 reduced.addEventListener('change',event=>{if(event.matches)settle();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)settle();});
 function start(){
  document.body.dataset.btrFeel=document.querySelector('.site-top')?'site':'world';
  const footer=document.querySelector('.site-foot');
  if(footer&&!footer.querySelector('.btr-feel-return')){
   const row=document.createElement('div');row.className='btr-feel-return';
   const line=document.createElement('p');line.textContent='Back to the beginning.';
   const link=document.createElement('a');link.href='/?cover';link.textContent='Play with the apple ↗';
   link.setAttribute('aria-label','Open the interactive apple cover');
   row.append(line,link);footer.append(row);
  }
  // Keep native button handlers and accessible names while fitting each cover label.
  function setupPosterNav(){
   const nav=document.querySelector('#btr-cover .btr-cover-nav');
   if(!nav)return false;
   const buttons=[...nav.querySelectorAll(':scope > .btr-btn')];
   let frame=0;
   for(const button of buttons){
    if(button.querySelector('.btr-poster-word'))continue;
    const word=document.createElement('span');word.className='btr-poster-word';
    while(button.firstChild)word.append(button.firstChild);
    button.append(word);
   }
   function fit(){
    frame=0;
    for(const button of buttons){
     const word=button.querySelector('.btr-poster-word');
     if(!button.clientWidth||!word?.offsetWidth)continue;
     const css=getComputedStyle(button);
     const room=button.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
     if(room>0)word.style.setProperty('--btr-poster-fit',String(room/word.offsetWidth));
    }
   }
   function schedule(){if(!frame)frame=requestAnimationFrame(fit);}
   const resize=new ResizeObserver(schedule);
   for(const button of buttons)resize.observe(button);
   document.fonts?.ready.then(schedule);
   document.fonts?.addEventListener('loadingdone',schedule);
   schedule();return true;
  }
  if(!setupPosterNav()){
   const pendingCover=new MutationObserver(()=>{if(setupPosterNav())pendingCover.disconnect();});
   pendingCover.observe(document.body,{childList:true,subtree:true});
  }
  // Delegation works for rebuilt cards and filters without extra observers or timers.
  document.addEventListener('click',event=>{
   if(reduced.matches||document.hidden||event.button>0)return;
   const target=event.target instanceof Element?event.target:null;
   const control=target?.closest('.solid,.ghost,.chips button,.site-top .tabs a,.site-top .btr-about-link,.cart-button,.btr-feel-return a,.collection-more,.shop-more');
   if(!control||control.closest('#btr-cover,.ct-postcard-gallery,.ct-enter-portal')||control.matches(':disabled,[aria-disabled=true]')||!control.animate)return;
   const animation=control.animate([{scale:'1'},{scale:'.96',offset:.24},{scale:'1.025',offset:.68},{scale:'1'}],{duration:300,easing:'cubic-bezier(.2,.75,.25,1)'});
   active.add(animation);const clean=()=>active.delete(animation);animation.addEventListener('finish',clean,{once:true});animation.addEventListener('cancel',clean,{once:true});
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();

/* Suspend the shop beneath the opaque cover without changing native navigation. */
(() => {
 'use strict';
 if (window.__btrPagePerformance) return;
 window.__btrPagePerformance = true;
 const html = document.documentElement;
 let suspended = false, savedX = 0, savedY = 0, watchedCover = null;
 const coverObserver = new MutationObserver(sync);
 function sync() {
  const cover = document.getElementById('btr-cover');
  if (cover !== watchedCover) {
   coverObserver.disconnect(); watchedCover = cover;
   if (cover) coverObserver.observe(cover, {attributes:true, attributeFilter:['hidden','class']});
  }
  // Only the public site's opaque cover hides a main document. Eden uses a different layout.
  const next = Boolean(cover && !cover.hidden && !cover.classList.contains('leaving') &&
   document.body.classList.contains('btr-cover-open') && document.querySelector('.site-top') && document.querySelector('body > main'));
  if (next === suspended) return;
  if (next) {
   savedX = window.scrollX; savedY = window.scrollY;
   suspended = true;
   html.classList.add('btr-main-suspended');
  } else {
   suspended = false;
   html.classList.remove('btr-main-suspended');
   // Restoring immediately leaves the original Shop handler's delayed scroll-to-products intact.
   window.scrollTo({left:savedX, top:savedY, behavior:'instant'});
  }
  window.dispatchEvent(new CustomEvent('btr:cover-performance-state', {detail:{open:suspended}}));
 }
 function start() {
  new MutationObserver(sync).observe(document.body, {attributes:true, attributeFilter:['class'], childList:true});
  window.addEventListener('pageshow', sync);
  sync();
 }
 // A deferred/bottom-of-body snippet can gate before the first IntersectionObserver delivery.
 if (document.body) start();
 else document.addEventListener('DOMContentLoaded', start, {once:true});
})();
