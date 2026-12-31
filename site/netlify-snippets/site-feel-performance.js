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
   const link=document.createElement('a');link.href='/showroom';link.textContent='Play with the apple ↗';
   link.setAttribute('aria-label','Play with the apple: all games');
   row.append(link);footer.append(row);
  }
  // Delegation works for rebuilt cards and filters without extra observers or timers.
  document.addEventListener('click',event=>{
   if(reduced.matches||document.hidden||event.button>0)return;
   const target=event.target instanceof Element?event.target:null;
   const control=target?.closest('.solid,.ghost,.chips button,.site-top .tabs a,.site-top .btr-about-link,.cart-button,.btr-feel-return a,.collection-more,.shop-more');
   if(!control||control.matches(':disabled,[aria-disabled=true]')||!control.animate)return;
   const animation=control.animate([{scale:'1'},{scale:'.96',offset:.24},{scale:'1.025',offset:.68},{scale:'1'}],{duration:300,easing:'cubic-bezier(.2,.75,.25,1)'});
   active.add(animation);const clean=()=>active.delete(animation);animation.addEventListener('finish',clean,{once:true});animation.addEventListener('cancel',clean,{once:true});
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
