'use strict';
(run=>window.btrLater?run():document.addEventListener('DOMContentLoaded',run))(()=>{
 const old=[...document.querySelectorAll('#metal-grid .equipment-card')].find(c=>c.querySelector('h3')?.textContent==='Belts');
 if(!old)return;const link=document.createElement('a');link.className=old.className+' btr-belt-category';link.href='/belts.html';link.innerHTML=old.innerHTML;
 const art=link.querySelector('.equipment-art');art.querySelector('svg')?.remove();const image=document.createElement('img');image.src='/btr-belts/posters/neon-shamrock.webp';image.alt='Neon Shamrock belt';image.loading='lazy';art.prepend(image);
 link.querySelector('.slot-status').textContent='Explore 21 designs';old.replaceWith(link);
});
