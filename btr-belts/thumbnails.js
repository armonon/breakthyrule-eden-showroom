import { nextFinish, tintPreview, changeFinish, paintCard, paintBelt, finishLink, METAL_COLOR_ADD_CENTS } from '/site/metal-color.mjs?v=colors-2';
document.addEventListener('DOMContentLoaded',()=>{
 // The home category is upgraded by home.js at DOMContentLoaded; run after it.
 queueMicrotask(()=>{
  const cards=[];
  for(const link of document.querySelectorAll('.belt-card-image,.btr-belt-category')){
   const url=new URL(link.href,location.href),id=url.searchParams.get('item');
   const slug=id?.startsWith('belt-')?id.slice(5):link.classList.contains('btr-belt-category')?'neon-shamrock':null;if(!slug)continue;
   const target=link.classList.contains('btr-belt-category')?link.querySelector('.equipment-art'):link;
   const canvas=document.createElement('canvas');canvas.className='belt-thumb-canvas';canvas.setAttribute('aria-hidden','true');canvas.dataset.beltSlug=slug;target.append(canvas);
   const card=link.closest('.belt-card');
   let finish=nextFinish(true), lastPass=0;
   if(card)paintCard(card,id,finish);
   cards.push({canvas,slug,url:'/btr-belts/models/'+slug+'.glb',finishForPass(root,pass){
    const changing=pass!==lastPass;
    if(changing){
     lastPass=pass;finish=nextFinish(true,finish);
     if(card)paintCard(card,id,finish);
    }
    changeFinish(root,finish,changing);
    return finish;
   }});
  }
  const stage=document.getElementById('belt-collection-stage');
  if(stage){
   const link=document.getElementById('featured-belt-link');
   let finish,turn=0;
   const show=(belt,root)=>{
    finish=nextFinish(true,finish);
    link.href=finishLink('/product?item='+belt.id,finish);
    document.querySelector('.belt-feature-copy .fine').textContent='$'+(belt.price+METAL_COLOR_ADD_CENTS/100)+' USD · buckle and strap included.';
    paintBelt(stage.querySelector('.belt-poster'),belt.id,finish);
    changeFinish(root,finish);
   };
   let belt=BTR_BELTS.find(b=>b.designSlug==='neon-shamrock');
   const media=window.mountBeltMedia(stage,belt.designSlug,{baseURL:new URL('/btr-belts/',location.href),onFrame(yaw){
    const pass=Math.floor(yaw/(2*Math.PI));
    if(media.viewer.isAuto()&&pass>turn)show(belt,media.viewer.model());
    turn=pass;
   }});
   const display=(item,ready)=>{
    belt=item;turn=0;
    show(item,null);
    const selected=finish;
    ready.then(ok=>{if(ok&&selected===finish){tintPreview(media.viewer.model(),finish);media.viewer.redraw();}});
   };
   display(belt,media.ready);
   document.querySelectorAll('[data-preview-belt]').forEach(button=>button.addEventListener('click',()=>{
    const item=BTR_BELTS.find(b=>b.designSlug===button.dataset.previewBelt);
    document.getElementById('featured-belt-name').textContent=item.name;
    display(item,media.load(item.designSlug));
    document.querySelectorAll('[data-preview-belt]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    stage.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
   }));
  }
  const carousel=window.createBeltGarmentCarousel?.(cards);if(!carousel)return;
  const shelf=document.querySelector('.belt-grid')?.closest('section');
  if(shelf){const bar=document.createElement('div'),button=document.createElement('button');bar.className='belt-preview-motion';button.type='button';button.className='ghost';const sync=()=>{button.textContent=carousel.isAuto()?'Pause previews':'Play previews';button.setAttribute('aria-pressed',String(carousel.isAuto()));};button.addEventListener('click',()=>{carousel.setAuto(!carousel.isAuto());sync();});sync();bar.append(button);shelf.querySelector('.belt-grid').before(bar);}
  window.addEventListener('pagehide',event=>{if(!event.persisted)carousel.destroy();});
 });
});
