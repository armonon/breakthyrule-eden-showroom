(()=>{
 'use strict';
 function start(){
  const title=document.querySelector('body[data-page="home"] #wearer-hero #wearer-title');
  if(!title)return;
  document.documentElement.dataset.btrScript='ballet';
  title.textContent='BreakThyRule';
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
