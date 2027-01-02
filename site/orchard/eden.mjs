import {mountFolio} from './folio.mjs'
import icons from './eden-icons.json'
import css from './eden.css'

// Lucide icons, see LUCIDE-LICENSE.txt. Only static paths are inserted as SVG.
export function icon(name){
 const tags=icons[name].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>')
 return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">'+tags.join('')+'</svg>'
}
const labels={
 'hidden-orders':['Mysteries','eye','#d5befd'],
 'forgotten-places':['Lost cities','compass','#ffa784'],
 'hidden-history':['History','scroll-text','#f7cf76'],
 'old-world':['Buildings','castle','#96d9ff'],
 'old-technologies':['Inventions','zap','#ffe08e'],
 'sun-sky':['Sun & stars','telescope','#a2caff'],
 'sacred-spaces':['Pyramids & mazes','pyramid','#ffb9b4'],
 dreams:['Dreams','moon-star','#c9bafa'],
 'growing-crafts':['Plants & crafts','sprout','#a9df9e'],
 'body-food':['Food & the body','wheat','#ffbd82'],
 'personal-growth':['Big ideas','brain','#f9bcd8'],
 'symbols-myth':['Myths','orbit','#89e3d1'],
 'power-society':['People & power','scale','#b6d1ff']
}
export function sign(b,short=false){
 const [name,glyph]=labels[b.area]||[b.name,'book-open']
 return icon(glyph)+(short?'':name)
}
const featured=['dreams','forgotten-places','sun-sky','old-technologies','symbols-myth','growing-crafts']
export function createBoard({branches,haven,esc,bindings,readExcerpt,readPicture,onTree,onShelf,onTopic,highlight}){
 const style=document.createElement('style');style.textContent=css;document.head.append(style)
 const board=document.createElement('section')
 board.id='eden-board'
 board.setAttribute('aria-label','Subject directory')
 const ordered=[...new Set(featured.concat(branches.map(b=>b.area)))]
 const total=branches.reduce((n,b)=>n+b.topics.length,0)
 const tile=(id,small=false)=>{
  const i=branches.findIndex(b=>b.area===id),b=branches[i]
  if(!b)return ''
  const [label,symbol,tint]=labels[id]||[b.name,'book-open','#abe7ce']
  const attrs='style="--tint:'+tint+'"'
  if(small)return '<button data-i="'+i+'" '+attrs+'>'+icon(symbol)+esc(label)+'</button>'
  return '<article class="eden-tile" data-branch="'+i+'" '+attrs+'>'+
   '<h3><button class="eden-open" aria-expanded="false" aria-controls="eden-choices-'+i+'">'+
   icon(symbol)+'<span>'+esc(label)+'<small>'+esc(b.name)+'</small></span>'+icon('chevron-down')+'</button></h3>'+
   '<div class="eden-choices" hidden id="eden-choices-'+i+'">'+
    '<div><button data-visit>Explore</button><button data-shelf>'+icon('book-open')+(b.books.length?'Books · '+b.books.length:'Find books')+'</button></div>'+
    b.topics.map((t,k)=>'<button data-topic="'+k+'">'+esc(t.name)+icon('arrow-right')+'</button>').join('')+
   '</div></article>'
 }
 mountFolio({haven,bindings,readExcerpt,readPicture,esc,icon})
 board.innerHTML='<button class="eden-directory" aria-expanded="false" aria-controls="eden-list">'+icon('layout-grid')+'All subjects <small>'+branches.length+' subjects · '+total+' topics</small>'+icon('chevron-down')+'</button><div id="eden-list" hidden><header><h2 id="eden-heading" tabindex="-1">All subjects</h2><button data-all>Expand all</button></header><div class="eden-tiles">'+ordered.map(id=>tile(id)).join('')+'</div></div>'
 const directory=board.querySelector('.eden-directory'),directoryList=board.querySelector('#eden-list')
 function directoryOpen(on){
  directory.setAttribute('aria-expanded',String(on));directoryList.hidden=!on
  directory.hidden=on
  if(on){
   board.querySelector('h2').focus({preventScroll:true})
   scroll(board)
  }else directory.focus({preventScroll:true})
 }
 board.querySelector('header').insertAdjacentHTML('beforeend','<button data-close>Close</button>')
 haven.append(board)
 const toggles=[...board.querySelectorAll('.eden-open')],all=board.querySelector('[data-all]')
 function expand(el,on){
  el.setAttribute('aria-expanded',String(on))
  document.getElementById(el.getAttribute('aria-controls')).hidden=!on
 }
 const sync=()=>{all.textContent=toggles.every(t=>t.getAttribute('aria-expanded')==='true')?'Collapse all':'Expand all'}
 const scroll=el=>el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'start'})
 board.onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  if(btn===directory||btn.hasAttribute('data-close'))return directoryOpen(btn===directory)
  if(btn===all){
   const on=all.textContent==='Expand all'
   toggles.forEach(t=>expand(t,on));sync();return
  }
  const i=+btn.closest('.eden-tile').dataset.branch
  if(btn.matches('.eden-open')){
   const on=btn.getAttribute('aria-expanded')!=='true'
   expand(btn,on);sync()
   if(on&&btn.closest('article').getBoundingClientRect().bottom>innerHeight-86)scroll(btn)
  }else if(btn.hasAttribute('data-visit'))onTree(i)
  else if(btn.hasAttribute('data-shelf'))onShelf(i)
  else onTopic(i,+btn.dataset.topic)
 }
 const bag=[]
 function surprise(){
  if(!bag.length)branches.forEach((b,i)=>b.topics.forEach((t,k)=>{
   if(t.refs.length&&/birds|maps|architecture|engineering|invent|dream journals|aviation|labyrinth|garden|equinox|astronomy|seed|cities|libraries|mythology|artwork|symbols/i.test(t.name))bag.push([i,k])
  }))
  if(!bag.length)return
  onTopic(...bag.splice(Math.floor(Math.random()*bag.length),1)[0])
 }
 const shortcuts='<div class="eden-picks"><h2>Pick a subject</h2><div>'+featured.map(id=>tile(id,true)).join('')+'</div></div>'+
  '<div class="eden-jump"><button data-look>'+icon('book-open')+'Look inside</button><button data-random>'+icon('dices')+'Surprise me</button></div>'
 return {directory:()=>directoryOpen(true),start(side){
  side.innerHTML=shortcuts
  side.querySelector('[data-look]').onclick=()=>scroll(haven.querySelector('.folio-case'))
  side.querySelector('[data-random]').onclick=surprise
  for(const btn of side.querySelectorAll('[data-i]')){
   btn.onpointerenter=btn.onfocus=()=>highlight(+btn.dataset.i)
   btn.onpointerleave=btn.onblur=()=>highlight(-1)
  }
 }}
}
