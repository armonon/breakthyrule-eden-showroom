import icons from './eden-icons.json'
import css from './eden.css'

// Lucide icons, see LUCIDE-LICENSE.txt. Only static paths are inserted as SVG.
function icon(name){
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
const featured=['dreams','forgotten-places','sun-sky','old-technologies','symbols-myth','growing-crafts']
export function createBoard({branches,haven,esc,onTree,onShelf,onTopic,highlight}){
 const style=document.createElement('style');style.textContent=css;document.head.append(style)
 const board=document.createElement('section')
 board.id='eden-board'
 board.setAttribute('aria-labelledby','eden-heading')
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
 board.innerHTML='<header><div><div class="eden-label">'+branches.length+' subjects · '+total+' topics</div><h2 id="eden-heading" tabindex="-1">What are you curious about?</h2></div><button data-all>Expand all</button></header><div class="eden-tiles">'+ordered.map(id=>tile(id)).join('')+'</div>'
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
  '<div class="eden-jump"><button data-board>'+icon('layout-grid')+'All subjects</button><button data-random>'+icon('dices')+'Surprise me</button></div>'
 return {start(side){
  side.innerHTML=shortcuts
  side.querySelector('[data-board]').onclick=()=>{board.querySelector('h2').focus({preventScroll:true});scroll(board)}
  side.querySelector('[data-random]').onclick=surprise
  for(const btn of side.querySelectorAll('[data-i]')){
   btn.onpointerenter=btn.onfocus=()=>highlight(+btn.dataset.i)
   btn.onpointerleave=btn.onblur=()=>highlight(-1)
  }
 }}
}
