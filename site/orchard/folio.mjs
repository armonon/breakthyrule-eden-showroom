import {togglePrint,collected} from './journal.mjs'
import pictures from './folio.json'
import css from './folio.css'

export function mountFolio({haven,bindings,readExcerpt,readPicture,esc,icon}){
 const plates=pictures.filter(p=>bindings.has(p.slug))
 if(!plates.length)return
 const style=document.createElement('style')
 style.textContent=css;document.head.append(style)
 const gallery=document.createElement('section')
 gallery.id='eden-gallery'
 gallery.setAttribute('aria-labelledby','gallery-title')
 gallery.innerHTML=`<header><h2 id="gallery-title">Look inside a book</h2><small>${new Set(plates.map(a=>a.slug)).size} books · <output aria-live="polite" aria-atomic="true"></output></small></header>
 <div class="folio-case"><i class="lamp" aria-hidden="true"></i><i class="ink" aria-hidden="true"></i>
  <div class="folio-spread"><button type="button" class="eden-print"></button></div>
  <div class="folio-controls">
   <button type="button" data-prev>${icon('arrow-right')} Previous</button>
   <button type="button" data-passage>Read passage</button>
   <button type="button" data-more>Next ${icon('arrow-right')}</button>
  </div>
 <button data-collect>Save picture</button></div>`
 const one=s=>gallery.querySelector(s)
 const spread=one('.folio-spread'),open=one('.eden-print'),status=one('output')
 const src=a=>window.koPlates?.[a.src]||a.src
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 let index=0,busy=false,drag=null,suppress=false
 function pages(i){
  const a=plates[i],entry=bindings.get(a.slug)
  const title=entry.title.split(/: |; or, /)[0],credit=[entry.author,entry.year].filter(Boolean).join(' · ')
  const page=side=>{
   const el=document.createElement('span');el.className='folio-page '+side;return el
  }
  const left=page('print'),right=page('source')
  left.innerHTML='<span class="folio-number">Plate '+String(i+1).padStart(2,'0')+'</span><span class="folio-frame"></span><span class="folio-caption">'+esc(a.cap)+'</span>'
  const img=new Image()
  img.alt='';img.loading=i===0&&spread.getBoundingClientRect().top>innerHeight?'lazy':'eager';img.decoding='async';img.draggable=false
  img.onerror=()=>{img.replaceWith(document.createTextNode(a.cap))}
  img.src=src(a);left.querySelector('.folio-frame').append(img)
  if(title.length>33)right.classList.add('lengthy')
  const excerpt=a.excerpt+(/[.?!]$/.test(a.excerpt)?'':'…')
  right.innerHTML='<strong>'+esc(title)+'</strong><span class="folio-by">'+esc(credit)+'</span><q class="folio-excerpt">'+esc(excerpt)+'</q><span class="folio-read">'+icon('book-open')+'Open book '+icon('arrow-right')+'</span>'
  return [left,right]
 }
 const save=one('[data-collect]')
 function sync(){
  const yes=collected(plates[index]);save.setAttribute('aria-pressed',String(yes));save.textContent=yes?'✓ Picture saved':'Save picture'
 }
 save.onclick=()=>togglePrint(plates[index])
 document.addEventListener('eden:prints',sync)
 document.addEventListener('eden:trail',e=>{
  const next=plates.indexOf(pictures[e.detail]);if(next<0||busy)return
  requestAnimationFrame(()=>{render(next,pages(next));one('.folio-case').scrollIntoView({block:'start'});save.focus({preventScroll:true})})
 })
 function render(i,leaves){
  if(i!==index)document.dispatchEvent(new Event('eden:turn'))
  index=i;sync()
  open.replaceChildren(...leaves)
  const a=plates[i]
  open.setAttribute('aria-label','Open '+bindings.get(a.slug).title+' at '+a.cap+'. '+a.excerpt)
  status.innerHTML=(i+1)+' / '+plates.length+'<span class="folio-sr"> · '+esc(a.cap)+'</span>'
 }
 function turn(dir,manual=false){
  if(busy)return
  const next=(index+dir+plates.length)%plates.length,leaves=pages(next)
  if(reduced.matches||!spread.animate){render(next,leaves);return}
  busy=true
  const forward=dir>0
  // The outside page becomes the front of the turning leaf. The reverse
  // carries the new facing page. Both rotate about the stitched gutter.
  const leaf=document.createElement('div')
  leaf.className='folio-turn '+(forward?'forward':'backward')
  leaf.setAttribute('aria-hidden','true')
  leaf.append(open.children[forward?1:0].cloneNode(true),leaves[forward?0:1].cloneNode(true))
  for(const img of leaf.querySelectorAll('img'))img.loading='eager'
  spread.append(leaf)
  const original=[...open.children]
  open.children[forward?1:0].replaceWith(leaves[forward?1:0])
  const sign=forward?-1:1
  const duration=640, timing={duration,easing:manual?'linear':'cubic-bezier(.28,.02,.22,1)',fill:'both'}
  const moving=leaf.animate([
   {transform:'rotateY(0deg)'},
   {transform:'rotateY('+(sign*76)+'deg) skewY('+(sign*3)+'deg)',offset:.46},
   {transform:'rotateY('+(sign*180)+'deg)'}
  ],timing)
  // Shading the two faces separately keeps the leaf's 3D transform intact.
  const animations=[moving,...[...leaf.children].map(face=>face.animate([
   {filter:'brightness(1)'},{filter:'brightness(.71)',offset:.46},{filter:'brightness(1)'}
  ],timing))]
  if(manual)for(const a of animations){a.pause();a.currentTime=0}
  function finish(commit){
   if(manual)for(const a of animations){
    a.playbackRate=commit?1.4:-1.8
    a.currentTime=Math.min(duration-1,Math.max(1,a.currentTime))
    a.play()
   }
   moving.finished.catch(()=>{}).then(()=>{
    if(commit)render(next,leaves)
    else open.replaceChildren(...original)
    leaf.remove();busy=false
   })
  }
  if(!manual){finish(true);return}
  return {dir,finish,seek:f=>{for(const a of animations)a.currentTime=duration*Math.max(0,Math.min(1,f))}}
 }
 one('[data-prev]').onclick=()=>turn(-1)
 one('[data-more]').onclick=()=>turn(1)
 gallery.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
  e.preventDefault();turn(e.key==='ArrowRight'?1:-1)
 }
 open.onclick=e=>{if(!suppress||e.detail===0)visit(readPicture)}
 one('[data-passage]').onclick=()=>visit(readExcerpt)
 function visit(action){
  if(busy)return
  document.addEventListener('btr:reader-closed',()=>requestAnimationFrame(()=>{
   if(gallery.getClientRects().length)one('.folio-case').scrollIntoView({block:'start',behavior:'instant'})
  }),{once:true})
  action(plates[index])
 }
 open.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||busy)return
  suppress=false;drag={x:e.clientX,y:e.clientY,id:e.pointerId,width:open.clientWidth}
  open.setPointerCapture(e.pointerId)
 }
 open.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||reduced.matches||!spread.animate)return
  const dx=drag.x-e.clientX
  if(!drag.leaf&&Math.abs(dx)>12&&Math.abs(dx)>Math.abs(e.clientY-drag.y)*1.3){
   drag.leaf=turn(Math.sign(dx),true)
  }
  drag.leaf?.seek(drag.leaf.dir*dx/(drag.width*.65))
 }
 open.onpointercancel=open.onlostpointercapture=e=>{
  if(drag?.id!==e.pointerId)return
  drag.leaf?.finish(false);drag=null
 }
 open.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=drag.x-e.clientX,dy=e.clientY-drag.y
  const swipe=Math.abs(dx)>36&&Math.abs(dx)>Math.abs(dy)*1.3
  suppress=!!drag.leaf||Math.hypot(dx,dy)>12
  if(drag.leaf)drag.leaf.finish(swipe&&drag.leaf.dir===Math.sign(dx))
  else if(swipe)turn(Math.sign(dx))
  drag=null
 }
 haven.append(gallery);render(0,pages(0))
}
