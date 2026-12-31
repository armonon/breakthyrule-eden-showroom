import {soundSwitch} from './breeze.mjs'
import {sign} from './eden.mjs'
export function compass(branches,choose,subjects,desk){
 const bar=document.createElement('nav'),map=document.createElement('dialog')
 bar.id='realm-bar';bar.setAttribute('aria-label','Explorer tools')
 bar.innerHTML='<button data-board>All subjects</button><button aria-haspopup="dialog">✧ Map</button><button>Pictures</button>'
 const [all,atlas,album]=bar.children
 for(const [el,area,title] of [[all,'old-world','All subjects'],[atlas,'forgotten-places','Map'],[album,'hidden-history','Pictures']]){
  el.innerHTML=sign({area},true)+title
 }
 all.onclick=subjects;album.onclick=desk;atlas.onclick=()=>map.showModal()
 bar.append(soundSwitch());document.querySelector('.kt-bar').after(bar)
 const pocket=document.createElement('button')
 pocket.className='pocket-map';pocket.textContent='✧ Map';pocket.hidden=true
 pocket.setAttribute('aria-haspopup','dialog');pocket.onclick=atlas.onclick
 document.querySelector('.kt-bar .nav').before(pocket)
 new IntersectionObserver(([entry])=>{pocket.hidden=entry.isIntersecting}).observe(bar)
 map.id='eden-atlas';map.setAttribute('aria-label','Subject map')
 map.innerHTML='<header><b>Map of the tree</b><button autofocus>Close ×</button></header><div class="paths"></div><small>◆ Visited · Follow a sign to a subject</small>'
 map.querySelector('button').onclick=()=>map.close()
 const seen=new Set()
 try{for(const a of JSON.parse(localStorage.getItem('eden-seen')||'[]'))seen.add(a)}catch{}
 branches.forEach((b,i)=>{
  const el=document.createElement('button');el.innerHTML=sign(b)
  el.classList.toggle('visited',seen.has(b.area))
  el.onclick=()=>{map.close();choose(i)}
  map.querySelector('.paths').append(el)
 })
 document.body.append(map)
 return i=>{
  if(i>=0){
   seen.add(branches[i].area)
   try{localStorage.setItem('eden-seen',JSON.stringify([...seen]))}catch{}
  }
  map.querySelectorAll('.paths button').forEach((el,k)=>{
   el.setAttribute('aria-current',String(i===k));el.classList.toggle('visited',seen.has(branches[k].area))
  })
 }
}
