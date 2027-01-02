import {frameSearch} from './desk.mjs'
import studyDesk from './writing.css'
import night from './night.css'
import {compass} from './realm.mjs'
import {level} from './journal.mjs'
import realm from './realm.css'
import timber from './timber.css'
import {createBoard} from './eden.mjs'
import {journeys} from './discovery.mjs'
import {desk} from '../research-store.mjs'
import artwork from './artwork.json'
import '../../books.js'
import {binding as drawnBinding,wood,loadFonts,CLOTHS,motifFor,seeded} from '../bookcase-art.mjs'
import shelvesCSS from './shelves.css'
import {openFromPage,route} from '../reader.mjs'
import topics from './topics.json'
import {place,starred,toggleStar} from '../reading-store.mjs'
import {cover} from '../reading-ui.mjs'
import {books as catalogEntries,book as edition} from '../reading-data.mjs'
import readerCSS from '../reading-room.css'
import {research} from './research.mjs'
import scans from './scans.json'

const forest='/site/orchard/forest.webp'

import {scene} from './scene.mjs'
import css from './orchard.css'
import design from './study.css'
const $=s=>document.querySelector(s),make=(tag,props={})=>Object.assign(document.createElement(tag),props)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const read=(key,d)=>{try{return JSON.parse(localStorage.getItem('ko-'+key))??d}catch{return d}}
function store(key,v){try{localStorage.setItem('ko-'+key,JSON.stringify(v));return true}catch{return false}}
const base=new URL('./',document.baseURI),address=u=>new URL(u,base).href
async function start(){
 const original=$('#tree'),index=window.koIndex||await fetch(address('search.json')).then(r=>r.json())
 const entries=await catalogEntries()
 try{if(globalThis.llMigration&&!localStorage.getItem('ll-resection-complete'))restoreLocations(globalThis.llMigration)}catch{}
 const additions=entries.filter(e=>e.slug.startsWith('ll-pg-'))
 for(const e of additions){
  const u='books/'+e.slug+'/'
  index.push({k:'Book',t:e.title+' — '+e.author,a:e.area,u})
  e.chapters.forEach((t,j)=>index.push({k:'Chapter',t,a:e.area,u:u+(j+1)+'.html'}))
 }
 const counts=original.parentElement.querySelectorAll('.figures b')
 if(counts.length>=2){
  counts[0].textContent=entries.length
  counts[1].textContent=entries.reduce((sum,e)=>sum+e.chapters.length,0)
  if(additions.length)counts[1].parentElement.lastChild.textContent=' sections'
 }
 // Display short titles on narrow controls while keeping full titles searchable.
 const shortTitles={'ll-pg-1727':'The Odyssey','ll-pg-19347':'The Myths of the New World','ll-pg-13575':'How to Observe in Archaeology','ll-pg-15489':'Dream Psychology'}
 const bindings=new Map(entries.map(e=>[e.slug,e]))
 const keys=[...original.querySelectorAll('.tree-key button')],books=index.filter(x=>x.k==='Book'),chapters=index.filter(x=>x.k==='Chapter')
 const branches=keys.map((key,i)=>{
  let b=index.find(x=>x.k==='Branch'&&x.u==='areas/'+key.dataset.branch+'/')
  return {...b,h:key.style.getPropertyValue('--h'),name:b.t,area:key.dataset.branch,topics:topics[key.dataset.branch],books:books.filter(x=>x.a===b.t)}
 })
 books.forEach(b=>{b.ch=chapters.filter(x=>x.u.startsWith(b.u)).sort((a,c)=>parseInt(a.u.split('/').pop())-parseInt(c.u.split('/').pop()));[b.name,b.by]=b.t.split(' — ');const e=bindings.get(b.u.split('/')[1]);if(e?.slug.startsWith('ll-pg-')){b.name=shortTitles[e.slug]||e.title;b.by=e.author}})
 let marks=read('marks',{}),saved=read('saved',[]),recent=read('last','')
 const slug=b=>b.u.split('/')[1]
 const record=b=>({slug:slug(b),title:b.name,author:b.by,url:'/archive#read/'+slug(b)})
 const favorite=b=>starred(record(b))||saved.includes(b.u)
 function star(b){
  const old=saved.includes(b.u)
  if(old){saved=saved.filter(u=>u!==b.u);store('saved',saved)}
  if(!old||starred(record(b)))toggleStar(record(b))
  return favorite(b)
 }
 const wrap=make('section',{id:'orchard'})
 document.head.append(make('style',{textContent:css}))
 document.documentElement.dataset.archiveTheme='night'
 wrap.innerHTML='<div id="ko-side" aria-label="Explore branches" role="region"></div><div class="ko-world"><div id="ko-stage"></div><div class="ko-tools">'+[['left','↶','Rotate left'],['out','−','Zoom out'],['home','Reset','Reset tree'],['in','+','Zoom in'],['right','↷','Rotate right'],['motion','Ⅱ','Pause breeze']].map(([op,t,a])=>'<button data-op="'+op+'" aria-label="'+a+'">'+t+'</button>').join('')+'</div></div>'
 const haven=make('div',{id:'ko-haven'}),hero=$('#main .hero')
 original.before(haven);original.hidden=true
 haven.append(hero,wrap)
 // Independent composited streams. Keep the reader and controls above the rain.
 const rain=make('div',{className:'eden-rain',ariaHidden:'true'})
 const blessings=[
  'GOD.IS.LOVE','TRUST_IN_GOD()','WALK_BY_FAITH()','GOD.GIVES.PEACE',
  'LOVE_ONE_ANOTHER()','GOD.IS.GOOD','PRAY_WITH_HOPE()','GOD.GIVES.GRACE',
  'FAITH.GROW()','GOD.IS.WITH_YOU','LIGHT.SHINE()','GIVE_THANKS()',
  'GOD.IS.FAITHFUL','CHOOSE_MERCY()','GOD.HEALS','LOVE_YOUR_NEIGHBOR()'
 ]
 for(let i=0;i<48;i++){
  const line='01·'+blessings[i%blessings.length]+'·10'
  const strip=make('span',{textContent:line})
  strip.style.left=(i*61.8034%100)+'%'
  strip.style.animationDuration=(11+i*7%13)+'s'
  strip.style.animationDelay=-(i*7.41%21)+'s'
  strip.style.opacity=.38+(i*11%8)*.055
  rain.append(strip)
 }
 document.body.prepend(rain)
 hero.querySelector('h1').textContent='The Knowledge Tree'
 hero.querySelector('.hero-text').prepend(make('div',{className:'library-kicker',textContent:'Digital Eden'}))
 document.head.append(make('style',{textContent:readerCSS.replaceAll('#archive-market','body.ko-library')}))
 document.head.append(make('style',{textContent:design}))
 document.body.classList.add('ko-library');document.body.style.setProperty('--ko-forest','url('+forest+')')
 const navigation=$('.kt-bar .nav')
 navigation.innerHTML=['Explore','Library','Search','My desk'].map((label,i)=>'<a href="#'+['tree','library','search','projects'][i]+'" data-page="'+i+'">'+label+'</a>').join('')
 const icons=['M12 22V4m0 12C6 16 3 12 3 7c6 0 9 4 9 9Zm0-4c6 0 9-4 9-9-6 0-9 4-9 9Z','M3 4h4v16H3zM9 4h4v16H9zM15 5l4-1 3 15-4 1z','M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6','M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14']
 for(const [i,a] of [...navigation.children].entries())a.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i]+'"/></svg>')
 const navLinks=[...navigation.children]
 const dock=navigation.cloneNode(true);dock.className='ko-dock';dock.setAttribute('aria-label','Library navigation')
 document.body.append(dock)
 let page=0,study,restoring=true,lastBrowse=''
 const destinations=['tree','library','search','projects']
 function remember(path){
  if(restoring||!study)return
  const hash='#'+path
  if(hash===location.hash)return
  history.pushState({browse:true},'',new URL(hash,location.href).href)
  lastBrowse=hash
 }
 function restore(){
  if(location.hash.startsWith('#read/')||lastBrowse===location.hash&&study)return
  restoring=true
  const [name,area,number]=location.hash.slice(1).split('/')
  const i=branches.findIndex(b=>b.u==='areas/'+area+'/')
  if(i>=0){
   display(0);pick(i)
   if(branches[i].topics[Number(number)])topic(Number(number))
   if(name==='library')navigate(1)
  }
  else{
   if(name==='library'){active=-1;topicContext=null}
   if((!name||name==='tree')&&grove){display(0);returnGrove()}else navigate(Math.max(0,destinations.indexOf(name)))
  }
  lastBrowse=location.hash;restoring=false
 }
 function display(n,current=n){
  document.body.dataset.section=['grove','shelf','research','desk'][n]
  page=n
  haven.hidden=n!==0;catalog.hidden=n!==1
  study.root.hidden=n<2
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)(n===0?haven:n===1?catalog:study.root).animate([{opacity:.25,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'})
  for(const a of [...navLinks,...dock.children]){if(+a.dataset.page===current)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
  if(!n)document.dispatchEvent(new Event('ko-wake'))
 }
 function navigate(n){
  display(n)
  if(n!==1)remember(destinations[n])
  if(n===0){grove=null;resumeGrove=null;list()}
  if(n===1){if(topicContext?.refs.length||topicContext?.pdf)topicContext.shelf();else if(active>=0&&!branches[active].books.length)scope(active,[...new Set(branches[active].topics.flatMap(t=>t.refs.map(r=>r[0])))]);else scope(active)}
  if(n===2)study.search()
  if(n===3)study.show('Projects')
  window.scrollTo({top:0,behavior:'instant'})
 }
 for(const bar of [navigation,dock])bar.onclick=e=>{
  const a=e.target.closest('[data-page]');if(!a)return
  e.preventDefault()
  if(page===0&&a.dataset.page!=='0'){
   const branch=active,pose=tree?.snapshot(),y=scrollY,prior=grove
   resumeGrove=()=>{
    display(0);grove=prior
    if(branch>=0)pick(branch);else list()
    if(pose)tree?.restore(pose)
    window.scrollTo({top:y,behavior:'instant'})
   }
  }
  if(a.dataset.page==='0'&&page!==0&&resumeGrove){
   const resume=resumeGrove;resumeGrove=null;resume();return
  }
  if(a.dataset.page==='1'){active=-1;topicContext=null}
  navigate(+a.dataset.page)
 }
 const continuation=make('button',{className:'ko-cont',hidden:true})
 wrap.after(continuation)
 continuation.onclick=()=>{const b=books.find(b=>b.u===recent);if(b)readBook(b)}
 const hint=make('small',{textContent:matchMedia('(pointer:coarse)').matches?'Tap an apple to peek · Drag to spin':'Pick an apple to read · Drag to spin'})
 // Older portable editions can still contain the previous footer and directory.
 document.querySelectorAll('body > .foot,body > .site-foot,#main > details.ll-index').forEach(el=>el.remove())
 const brand=$('.kt-bar .brand')
 if(brand){
  brand.replaceChildren(make('img',{src:'/assets/brand/logo-night-480.webp',alt:'Break Thy Rule',className:'ll-logo'}))
  brand.setAttribute('aria-label','Break Thy Rule · Open splash screen')
  brand.href='https://breakthyrule.com/?splash'
 }
 document.querySelectorAll('template[id^="kt-br-"]').forEach(template=>{
  for(const label of template.content.querySelectorAll('.eyebrow,.muted'))if(!label.children.length){
   label.textContent=label.textContent.replace(/(\d+) read/g,'$1 available').replace('Waiting next · water one to vote','Reading queue')
  }
 })

 document.querySelectorAll('#hook, #tvn, .spark-of-day, #areas, .adult-toggle, #adultNote, #whatsnew, .hero .lede, .figures li:nth-child(3)').forEach(el=>el.remove())

 const catalog=$('#ko-catalog')||make('section',{id:'ko-catalog'})
 if(!catalog.isConnected)$('#main>section:last-of-type').replaceWith(catalog)
 const pdfs=window.showroomBooks||[]
 document.head.append(make('style',{textContent:shelvesCSS}))
 catalog.innerHTML=`<div class="ko-catalog-head"><h2>Library</h2><div class="ko-actions"><button data-layout="case" aria-pressed="true">Bookcase</button><button data-layout="list" aria-pressed="false">List</button></div></div>
 <div class="ko-context"></div>
 <button class="ko-current" hidden></button>
 <input type="search" aria-label="Search titles, authors, subjects and chapter headings" placeholder="Title, author, subject or chapter heading">
 <div class="ko-summary"><span role="status"></span><a href="/archive.html#read">Archive ↗</a></div>
 <div class="grid" hidden></div>`
 const find=catalog.querySelector('input'),grid=catalog.querySelector('.grid')
 find.placeholder='Search titles, authors or topics'
 frameSearch(find)

 const items=[...pdfs.map((b,i)=>({key:'pdf-'+i,title:b.title,by:b.author,area:b.tag,pdf:b.url})),...books.map((b,i)=>({key:b.u.split('/')[1],title:b.name,by:b.by,area:b.a,i}))]
 function binding(x,content,attr=''){
  const label=esc((bindings.get(x.key)?.title||x.title)+' — '+x.by+(x.pdf?' · PDF ↗':''))
  const tag=x.pdf?'a':'button'
  return '<'+tag+(x.pdf?' target="_blank" rel="noopener" href="'+esc(x.pdf)+'"':' type="button" data-ref="'+x.i+'"')+' aria-label="'+label+'" title="'+label+'" '+attr+'>'+content+'</'+tag+'>'
 }
 const moreBooks=make('section',{className:'ll-more'})
 const ordered=make('select',{'ariaLabel':'Arrange library'})
 for(const text of ['Subject','Title','Author','Unread'])ordered.append(make('option',{textContent:text}))
 const toolbar=make('div',{className:'ll-arrange'}),shelves=make('div',{className:'ll-cabinets'})
 const jump=make('select',{ariaLabel:'Jump to a shelf'})
 const labelSelect=(text,node)=>{
  const label=make('label',{textContent:text})
  label.append(node)
  return label
 }
 toolbar.append(labelSelect('Jump to',jump),labelSelect('Sort by',ordered))
 moreBooks.append(toolbar,shelves);grid.before(moreBooks)
 let scoped=null,columns=0,lanes=[]
 const volumes=new Map(),pending=new Map()
 // Reuse the Archive's gilt designs and walnut grain. Render only nearby bindings,
 // one at a time, and shrink their textures for the phone instead of starting more WebGL scenes.
 let preparing=false,ready=false
 const idle=fn=>window.requestIdleCallback?requestIdleCallback(fn,{timeout:210}):setTimeout(fn,18)
 function finishBinding(){
  const next=pending.entries().next()
  if(next.done){preparing=false;return}
  const [node,x]=next.value
  pending.delete(node)
  if(node.isConnected&&node.getClientRects().length){
   const canvas=make('canvas',{width:272,height:408,ariaHidden:'true'})
   const book={key:x.key,title:x.title,author:x.by||'',cloth:node.style.getPropertyValue('--cloth'),motif:motifFor(x.title+' '+x.area)}
   const maps=drawnBinding(book,'cover',12,18)
   canvas.getContext('2d').drawImage(maps.color,0,0,272,408)
   for(const map of Object.values(maps))map.width=0
   node.replaceChildren(canvas)
   nearby.unobserve(node)
  }
  idle(finishBinding)
 }
 const nearby=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(isIntersecting)pending.set(target,items.find(x=>x.key===target.dataset.key))
   else pending.delete(target)
  }
  if(!pending.size||preparing)return
  preparing=true
  if(ready){idle(finishBinding);return}
  ready=true
  const fonts=location.protocol==='file:'?Promise.resolve():loadFonts()
  idle(()=>{
   fonts.then(()=>idle(finishBinding))
  })
 },{rootMargin:'380px 0px'})
 function volume(x){
  if(volumes.has(x.key))return volumes.get(x.key)
  const item=make('div',{innerHTML:binding(x,'<b>'+esc(x.title)+'</b><small>'+esc(x.by||'')+(x.pdf?' · PDF ↗':'')+'</small>')}).firstChild
  item.dataset.volume=x.key
  const stage=make('span',{className:'ll-stage',ariaHidden:'true'}),book=make('span',{className:'ll-bound'}),front=make('span',{className:'ll-board'})
  const random=seeded(x.key),cloths=Object.values(CLOTHS).flat(),cloth=cloths[Math.floor(random()*cloths.length)]
  book.style.setProperty('--cloth',cloth)
  book.style.setProperty('--depth',Math.round(16+random()*11)+'px')
  book.style.setProperty('--size',.9+random()*.1)
  front.dataset.key=x.key
  front.style.setProperty('--cloth',cloth)
  const src=x.pdf?pdfs[+x.key.slice(4)].cover:bindings.get(x.key)?.cover
  if(src){
   const image=make('img',{alt:'',loading:'lazy',decoding:'async'})
   image.onerror=()=>{frontend();nearby.observe(front)}
   image.src=src;front.append(image)
  }else{frontend();nearby.observe(front)}
  function frontend(){front.textContent=x.title}
  book.append(front);stage.append(book);item.prepend(stage)
  volumes.set(x.key,item)
  return item
 }
 function fillRows(){
  if(!shelves.clientWidth)return
  columns=Math.min(8,Math.max(2,Math.floor((shelves.clientWidth-24)/145)))
  for(const {lane,list} of lanes){
   const frame=make('div',{className:'ll-frame'})
   // Balance short final rows without shrinking hit targets.
   const across=Math.ceil(list.length/Math.ceil(list.length/columns))
   for(let offset=0;offset<list.length;offset+=across){
    const shelf=make('div',{className:'ll-row'})
    shelf.style.setProperty('--across',columns)
    shelf.append(...list.slice(offset,offset+across).map(volume))
    frame.append(shelf)
   }
   if(lane.lastElementChild.matches('.ll-frame'))lane.lastElementChild.replaceWith(frame)
   else lane.append(frame)
  }
 }
 new ResizeObserver(()=>{
  if(!shelves.clientWidth||columns===Math.min(8,Math.max(2,Math.floor((shelves.clientWidth-24)/145))))return
  fillRows()
 }).observe(shelves)
 function arrange(){
  const groups=new Map(),kind=ordered.value
  for(const x of items){
   if(scoped&&!scoped.includes(x.key))continue
   const label=x.pdf?'PDF editions':kind==='Subject'?x.area:kind==='Unread'?place(x.key)?'Opened':'Unread':'Books'
   if(!groups.has(label))groups.set(label,[])
   groups.get(label).push(x)
  }
  shelves.replaceChildren();lanes=[]
  jump.replaceChildren(make('option',{textContent:'Choose a shelf',value:''}))
  for(const [name,list] of [...groups].sort(([a],[b])=>Number(a==='PDF editions')-Number(b==='PDF editions')||(kind==='Subject'?groups.get(b).length-groups.get(a).length:0)||a.localeCompare(b))){
   const lane=make('section',{className:'ll-lane'}),title=make('h3',{textContent:name,tabIndex:-1})
   lane.style.setProperty('--tone',Math.round(seeded(name)()*330))
   title.append(make('span',{textContent:list.length}))
   jump.append(make('option',{textContent:name,value:String(lanes.length)}))
   lane.append(title)
   list.sort((a,b)=>(kind==='Author'?a.by||'':a.title).localeCompare(kind==='Author'?b.by||'':b.title))
   lanes.push({lane,list,title})
   shelves.append(lane)
  }
  jump.parentElement.hidden=lanes.length<2
  columns=0;fillRows()
 }
 jump.onchange=()=>{
  if(!jump.value)return
  const title=lanes[+jump.value].title
  title.focus({preventScroll:true})
  title.scrollIntoView({block:'start'})
  jump.value=''
 }
 ordered.onchange=arrange
 function scope(i,keys,label){
  remember(i<0?'library':'library/'+branches[i].u.split('/')[1]+(topicContext?'/'+topicContext.k:''))
  scoped=keys|| (i>=0?branches[i].books.map(slug):null)
  if(!scoped?.length)scoped=null
  const context=catalog.querySelector('.ko-context')
  context.innerHTML=scoped?'<button data-return>← '+esc(label||branches[i].name)+'</button><button data-clear>All titles</button>':''
  catalog.classList.toggle('filtered',!!scoped);find.value='';layout(false)
 }
 function filterShelf(){
  const terms=find.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const matches=text=>terms.every(t=>text.toLowerCase().includes(t))
  const rows=[]
  for(const x of items.slice().sort((a,b)=>a.title.localeCompare(b.title))){
   if(scoped&&!scoped.includes(x.key))continue
   const meta=[x.title,bindings.get(x.key)?.title,x.by,x.area,x.pdf?'PDF':''].join(' ')
   if(matches(meta))rows.push(binding(x,'<b>'+esc(x.title)+'</b><small>'+esc(x.by)+' · '+esc(x.area)+(x.pdf?' · PDF ↗':'')+'</small>','class="ko-result"'))
   else if(!x.pdf)books[x.i].ch.forEach((c,n)=>{
    const heading=c.t.split(' — ')[0]
    if(matches(meta+' '+heading))rows.push('<button class="ko-result" data-ref="'+x.i+'" data-chapter="'+n+'"><b>'+esc(heading)+'</b><small>'+esc(x.title)+' · '+esc(x.by)+'</small></button>')
   })
  }
  grid.innerHTML=rows.join('')
  moreBooks.hidden=!grid.hidden
  if(grid.hidden)arrange()
  catalog.querySelector('[role=status]').textContent=terms.length?(rows.length?rows.length+' result'+(rows.length===1?'':'s'):'No books found. Try a shorter word or a name.'):scoped?scoped.length+' matching titles':(books.length+' books · '+pdfs.length+' PDFs')
 }
 function layout(list){
  grid.hidden=!list
  for(const button of catalog.querySelectorAll('[data-layout]'))button.setAttribute('aria-pressed',String(list===(button.dataset.layout==='list')))
  filterShelf()
 }
 find.onkeydown=e=>{
  if(e.key!=='Enter'||e.isComposing||!find.value.trim())return
  const hits=grid.querySelectorAll('.ko-result')
  if(hits.length===1)hits[0].click()
  else hits[0]?.focus()
 }
 find.oninput=()=>layout(!!find.value.trim())
 catalog.onclick=e=>{
  if(e.target.closest('[data-clear]')){active=-1;topicContext=null;scope(-1);return}
  if(e.target.closest('[data-return]')){if(topicContext){topic(topicContext.k)}else{display(0);pick(active)};return}
  const option=e.target.closest('[data-layout]')
  if(option){if(option.dataset.layout==='case')find.value='';layout(option.dataset.layout==='list');return}
  const ref=e.target.closest('[data-ref]')
  if(ref)readBook(books[+ref.dataset.ref],ref.dataset.chapter==null?null:+ref.dataset.chapter)
 }
 layout(false)
 wrap.querySelector('.ko-world').prepend(hint)
 const preview=make('div',{id:'ko-preview',hidden:true})
 document.body.append(preview)
 document.addEventListener('pointerdown',e=>{if(!preview.contains(e.target))preview.hidden=true},true)
 document.addEventListener('keydown',e=>{if(e.key==='Escape')preview.hidden=true})
 window.addEventListener('scroll',()=>preview.hidden=true,{passive:true})
 function showPreview(i,j,e,touch=false){
  preview.hidden=i===undefined
  if(preview.hidden)return
  const b=branches[i].books[j]
  preview.innerHTML='<small>'+esc(branches[i].name)+'</small><strong>'+esc(b.name)+'</strong><span>'+esc(b.by)+' · '+level(slug(b))+'</span>'
  preview.style.pointerEvents=touch?'auto':'none'
  if(touch){
   const go=make('button',{textContent:'Read book →'}),close=make('button',{textContent:'Close'})
   go.onclick=()=>{preview.hidden=true;pick(i,j,{x:e.clientX,y:e.clientY})}
   close.onclick=()=>preview.hidden=true
   preview.append(go,close)
  }
  const x=e?.clientX??innerWidth/2,y=e?.clientY??innerHeight/2
  preview.style.left=Math.max(6,Math.min(innerWidth-preview.offsetWidth-6,x-preview.offsetWidth/2))+'px'
  preview.style.top=Math.max(4,Math.min(innerHeight-preview.offsetHeight-8,y>preview.offsetHeight+85?y-preview.offsetHeight-24:y+24))+'px'
 }


 let topicContext=null,previousView=null,tree,active=-1,chosen=null
 const side=$('#ko-side'),mobile=()=>matchMedia('(max-width:820px)').matches
 function resume(){
  const b=books.find(x=>x.u===recent)
  continuation.hidden=!b
  const current=catalog.querySelector('.ko-current')
  current.hidden=!b
  if(b){
   current.innerHTML='<span>Continue reading</span><b>'+esc(b.name)+'</b><span>Resume →</span>'
   current.onclick=continuation.onclick
  }
  if(b)continuation.innerHTML='<span>Last opened</span><b>'+esc(b.name)+'</b><small>Resume →</small>'
 }
 function reveal(){
  side.scrollTop=0
  const behavior=matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
  if(mobile())window.scrollTo({top:0,behavior:'instant'})
  else if(wrap.getBoundingClientRect().top<0||side.getBoundingClientRect().bottom>innerHeight) wrap.scrollIntoView({block:'start',behavior})
 }
 const back=t=>'<button data-back>← '+t+'</button>'
 let grove=null,resumeGrove=null
 function bookmark(directory=false){
  grove={pose:tree?.snapshot(),y:scrollY,directory,focus:document.activeElement}
 }
 function returnGrove(){
  const saved=grove;list()
  if(!saved)return reveal()
  if(saved.pose)tree?.restore(saved.pose)
  if(saved.directory)saved.focus?.focus({preventScroll:true})
  window.scrollTo({top:saved.y,behavior:'instant'})
  grove=null
 }
 const mark=compass(branches,i=>{navigate(0);pick(i)},()=>{navigate(0);board.directory()},()=>{
  navigate(3);$('[data-drawer=Pictures]')?.click()
 })
 document.addEventListener('eden:trail',()=>navigate(0))
 const board=createBoard({branches,haven,esc,bindings,
  readExcerpt:a=>openFromPage(a.slug,a.chapter,a.block,{find:a.excerpt}),
  readPicture:a=>openFromPage(a.slug,a.c,Math.max(0,a.b),{picture:a.src}),
  highlight:i=>tree?.highlight(i),
  onTree(i){bookmark(true);pick(i);side.querySelector('[data-back]')?.focus({preventScroll:true})},
  onShelf(i){bookmark(true);active=i;topicContext=null;navigate(1)},
  onTopic(i,k){bookmark(true);active=i;topic(k)}
 })
 function list(){
  remember('tree')
  topicContext=null;active=-1;chosen=null;tree?.focus(-1);wrap.removeAttribute('data-detail')
  mark(-1);board.start(side)
  side.scrollTop=0
 }
 const card=b=>'<button class="ko-book" data-book="'+books.indexOf(b)+'"><span aria-hidden="true" class="ko-jacket" style="--cover:'+((books.indexOf(b)*53+138)%360)+'">❦</span>'+esc(b.name)+'<small>'+esc(b.by)+'</small><small>'+level(slug(b))+' · '+(marks[b.u]?'Resume':b.ch.length+' chapters')+(favorite(b)?' · Saved':'')+'</small></button>'
 function pick(i,j,origin){
  const b=branches[i]

  if(j!==undefined){
   if(origin?.inspect){book(b.books[j]);return}
   const from=tree.snapshot(),old=chosen,branch=active,oldY=scrollY
   chosen=b.books[j];tree.focus(i,j)
   previousView=()=>{chosen=old;active=branch;tree.restore(from);window.scrollTo({top:oldY,behavior:'instant'})}
   return bound(origin)
  }
  if(active<0&&!grove?.directory)bookmark()
  mark(i)
  remember('subject/'+b.u.split('/')[1])
  topicContext=null;active=i;chosen=null;tree?.focus(i)
  original.hidden=true
  wrap.dataset.detail=''
  const first=b.books.find(x=>x.u===recent)||b.books.find(x=>marks[x.u])||b.books[0]
  const browse=make('button',{className:'ko-shelf-link',textContent:b.books.length===1?'See on bookshelf →':b.books.length?'See all '+b.books.length+' books →':'See related books →'})
  browse.dataset.related=''
  side.innerHTML=back(grove?.directory?'All subjects':'Tree')+'<h2>'+esc(b.t)+'</h2><div class="ko-topics">'+b.topics.map((t,k)=>'<button data-topic="'+k+'">'+esc(t.name)+'<span>›</span></button>').join('')+'</div>'+b.books.filter(x=>x!==first).map(card).join('')
  side.querySelector('h2').after(browse)
  if(first){
   const entry=bindings.get(slug(first))
   const start=make('button',{className:'eden-read'})
   const label=make('span',{textContent:shortTitles[slug(first)]||first.name})
   label.prepend(make('strong',{textContent:marks[first.u]?'Continue reading':'Start reading'}))
   if(entry)start.append(cover(entry,'rr-cover-s'))
   label.append(make('small',{textContent:level(slug(first))}))
   start.append(label,make('span',{textContent:'→'}))
   start.onclick=()=>readBook(first)
   browse.before(start)
  }
  const art=artwork[b.area]
  if(art){
   const visual=make('button',{className:'ko-plate',title:art.title})
   const img=make('img',{src:window.koPlates?.[art.src]||art.src,alt:art.cap})
   visual.append(img,make('span',{textContent:art.cap}))
   visual.onclick=()=>openFromPage(art.slug,art.c,Math.max(0,art.b))
   side.append(visual)
  }
  if(!art&&!first){
   const entry=bindings.get(b.books.length?slug(b.books[0]):b.topics.find(t=>t.refs.length)?.refs[0][0])
   if(entry){
    const figure=make('button',{className:'ko-plate ko-source'})
    figure.append(cover(entry,'rr-cover-s'),make('span',{textContent:entry.title+' · '+entry.year}))
    figure.onclick=()=>openFromPage(entry.slug)
    side.querySelector('h2').after(figure)
   }
  }
  for(const button of side.querySelectorAll('[data-book]')){
   const entry=bindings.get(slug(books[+button.dataset.book]))
   if(entry)button.querySelector('.ko-jacket').replaceWith(cover(entry,'rr-cover-s'))
  }
  reveal()
 }
 function topic(k){
  mark(active)
  const branch=branches[active],t=branch.topics[k]
  const keys=[...new Set(t.refs.map(r=>r[0]))]
  const pdf=t.name==="World's Fairs"?pdfs.find(x=>x.file.includes('worlds-fairs')):null
  if(pdf)keys.unshift('pdf-'+pdfs.indexOf(pdf))
  remember('subject/'+branch.u.split('/')[1]+'/'+k)
  topicContext={...t,k,pdf,subject:branch.name,
   back:()=>{display(0);pick(active)},
   shelf:()=>{display(1);scope(active,keys,t.name);window.scrollTo(0,0)}}
  display(2,0);study.topic(topicContext);window.scrollTo(0,0)
 }
 const pins=read('pins',{})
 function sync(){
  let last=0
  for(const b of books){
   const saved=place(b.u.split('/')[1])
   if(saved?.c>=0){marks[b.u]={n:saved.c,b:saved.b};if(saved.at>last){last=saved.at;recent=b.u}}
  }
  if(recent){store('last',recent);store('marks',marks)}
  resume()
 }
 function readBook(b,n=null,block=0){
  const slug=b.u.split('/')[1],m=place(slug)
  const ref=topicContext?.refs.find(r=>r[0]===slug)
  if(ref&&n==null&&scoped?.includes(slug)&&!catalog.hidden)return openFromPage(slug,ref[1],ref[2],{subject:topicContext.name,find:ref[3][0]})
  // Gutenberg front matter remains available via the chapter selector.
  const titles=bindings.get(slug)?.chapters||[]
  const start=slug.startsWith('ll-pg-')&&titles[0]==='Opening pages'
   ?Math.max(0,titles.findIndex((t,i)=>i>0&&!/^(table of )?contents$/i.test(t.trim()))):0
  return openFromPage(slug,n??m?.c??marks[b.u]?.n??start,n==null?m?.b||0:block,{resumePage:n==null})
 }
 function bound(origin){
  readBook(chosen)
  if(origin&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const root=$('#btr-reader')
   if(root)root.animate([{opacity:0,transform:'scale(.55)',transformOrigin:origin.x+'px '+origin.y+'px'},{opacity:1,transform:'scale(1)'}],{duration:380,easing:'cubic-bezier(.2,.7,.2,1)'})
  }
 }
 async function open(n,restore=false,pin=null){
  const b=chosen
  if(!pin)return readBook(b,restore?null:n)
  const ch=(await edition(b.u.split('/')[1])).chapters[n]
  readBook(b,n,Math.max(0,ch.b.findIndex(row=>row[0]==='p'&&row[1].includes(pin.text.slice(0,38)))))
 }
 document.addEventListener('btr:reader-closed',()=>{
  sync();if(page===3)study.show('Projects');previousView?.();previousView=null;document.dispatchEvent(new Event('ko-wake'))
 })

 function book(b){
  chosen=b;wrap.dataset.detail=''
  active=branches.findIndex(x=>x.books.includes(b));tree?.focus(active,branches[active].books.indexOf(b))
  let m=marks[b.u],yes=favorite(b)
  side.innerHTML='<div class="ko-actions">'+back(branches[active].name)+'<button data-save aria-pressed="'+yes+'">'+(yes?'Saved ✓':'Save')+'</button></div><h2>'+esc(b.name)+'</h2><p>'+esc(b.by)+'</p><button class="ko-primary" data-start>'+(m?'Resume':'Start reading')+' →</button><p>'+esc(b.a)+'</p><a rel="noopener" target="_blank" href="'+scans[b.u]+'">Original scan ↗</a><div class="ko-head">'+b.ch.length+' chapters</div>'+b.ch.map((c,n)=>'<button class="ko-ch" data-ch="'+n+'">'+(m?.n===n?'◆ ':'')+esc(c.t.split(' — ')[0])+'</button>').join('')
  if(pins[b.u]?.length){
   const section=make('div',{innerHTML:'<div class="ko-head">Marked passages</div>'+pins[b.u].map(({n,text},k)=>'<button class="ko-ch" data-pin="'+k+'"><small>'+esc(bindings.get(slug(b)).chapters[n])+'</small><br>'+esc(text)+'…</button>').join('')})
   side.querySelector('[data-start]').after(section)
  }
  reveal()
 }
 wrap.onclick=e=>{
  let a=e.target.closest('button');if(!a)return
  const d=a.dataset
  if(d.op){if(d.op==='home')list();else tree?.control(d.op)}
  else if(d.i!=null)pick(+d.i)
  else if(d.book!=null)book(books[+d.book])
  else if(d.topic!=null)topic(+d.topic)
  else if('related'in d){
   const b=branches[active];display(1)
   scope(active,b.books.length?null:[...new Set(b.topics.flatMap(t=>t.refs.map(r=>r[0])))])
   window.scrollTo(0,0)
  }
  else if('back'in d){if(chosen)pick(active);else returnGrove()}
  else if('save'in d){
   const yes=star(chosen)
   let ok=store('saved',saved);a.setAttribute('aria-pressed',yes);a.textContent=yes?(ok?'Saved ✓':'Saved this session'):'Save'
  }else if(d.pin!=null){let pin=pins[chosen.u][+d.pin];open(pin.n,false,pin)}
  else if(d.ch!=null)open(+d.ch)
  else if('start'in d)open(marks[chosen.u]?.n||0,true)
 }
 try{tree=scene($('#ko-stage'),branches,pick,showPreview)}catch(error){
  console.warn('3D unavailable',error);wrap.querySelector('.ko-world').hidden=true;wrap.style.display='block'
 }
 list();sync()
 study=research(catalog,{entries,branches,artwork,topic(name){
  const i=branches.findIndex(a=>a.topics.some(t=>t.name===name))
  if(i<0)return
  display(0);pick(i);topic(branches[i].topics.findIndex(t=>t.name===name))
 },home:()=>navigate(0),projects:()=>navigate(3),favorite:entry=>favorite(books.find(b=>slug(b)===entry.slug)),star:entry=>star(books.find(b=>slug(b)===entry.slug)),personal:()=>books.filter(b=>favorite(b)||place(slug(b))).sort((a,b)=>(place(slug(b))?.at||0)-(place(slug(a))?.at||0)).map(b=>({entry:bindings.get(slug(b)),name:b.name,by:b.by,chapter:place(slug(b))?.c,saved:favorite(b),open:()=>readBook(b),star:()=>star(b)}))})
 document.head.append(make('style',{textContent:night}),make('style',{textContent:timber}),make('style',{textContent:realm}),make('style',{textContent:studyDesk}))
 idle(()=>{
  const grain=wood(512,128)
  document.body.style.setProperty('--walnut','url("'+grain.color.toDataURL('image/jpeg',.91)+'")')
 })
 const thread=make('details',{className:'ll-thread'})
 navigation.before(thread)
 function refreshThread(){
  const d=desk(),project=d.projects[d.current]
  const path=journeys().find(t=>t.project?t.project===project.name:!d.current)
  thread.hidden=!path;thread.open=false;thread.replaceChildren()
  if(!path)return
  const title=path.subject||shortTitles[path.steps[0].slug]||path.steps[0].title
  const label=make('summary',{textContent:title,title})
  const menu=make('div')
  const link=(text,fn)=>{
   const b=make('button',{textContent:text})
   b.onclick=()=>{thread.open=false;fn()};menu.append(b)
  }
  menu.append(make('small',{textContent:project.name}))
  for(const x of path.steps)link([x.via&&x.via!==title?'“'+x.via+'”':'',x.title].filter(Boolean).join(' → '),()=>openFromPage(x.slug,x.c,x.b,{tripId:path.id,subject:path.subject,find:x.find,seen:path.steps.map(s=>s.slug)}))
  link('Research map',()=>{navigate(3);study.drawMap(path,'Projects')})
  link('My desk',()=>navigate(3))
  thread.append(label,menu)
 }
 refreshThread()
 document.addEventListener('btr:reader-closed',refreshThread)
 document.addEventListener('btr:research',refreshThread)
 document.addEventListener('pointerdown',e=>{if(!thread.contains(e.target))thread.open=false})
 thread.onkeydown=e=>{if(e.key==='Escape'){thread.open=false;thread.querySelector('summary')?.focus()}}
 lastBrowse=null
 if(location.hash.startsWith('#read/')){navigate(0);restoring=false}
 else restore()
 addEventListener('popstate',restore)
 route()
 const deep=new URLSearchParams(location.search).get('read')
 if(deep){
  const b=books.find(x=>x.u.split('/')[1]===deep.split('/')[0])
  if(b){book(b);let n=b.ch.findIndex(x=>x.u==='books/'+deep);open(n<0?marks[b.u]?.n||0:n,n<0)}
 }
}
start().catch(console.error)

// Move saved passage positions only for editions whose text order was checked during resectioning.
function restoreLocations(tables){
 function visit(v,slug){
  if(!v||typeof v!=='object')return
  const s=v.slug||slug
  if(s&&tables[s]&&Number.isInteger(v.c)){
   const pair=tables[s][v.c+'/'+(v.b||0)]
   if(pair){
    if(Array.isArray(v.done))v.done=[...new Set(v.done.map(c=>tables[s][c+'/0']?.[0]).filter(Number.isInteger))]
    ;[v.c,v.b]=pair
   }
  }
  for(const [k,value] of Object.entries(v)){
   if(['key','parent'].includes(k)&&typeof value==='string'){
    const [sl,c,b]=value.split('/'),next=tables[sl]?.[c+'/'+b]
    if(next)v[k]=sl+'/'+next.join('/')
   }else visit(value,k.startsWith('ll-pg-')?k:null)
  }
 }
 try{
  for(const k of Object.keys(localStorage)){
   if(!['btr-reading-v1','btr-trails-v1','btr-research-v1'].includes(k)&&!k.startsWith('btr-map:'))continue
   const flag='ll-resection-2/'+k
   if(localStorage.getItem(flag))continue
   const old=localStorage.getItem(k),v=JSON.parse(old)
   visit(v)
   if(JSON.stringify(v)!==old){
    localStorage.setItem(flag,old)
    try{localStorage.setItem(k,JSON.stringify(v))}catch(e){localStorage.removeItem(flag);throw e}
   }else localStorage.setItem(flag,'1')
  }
  localStorage.setItem('ll-resection-complete','1')
 }catch{}
}
