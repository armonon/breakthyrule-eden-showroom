import '../../books.js'
import {BOXES,planNow} from '../bookcase-still.mjs'
import repairs from './repairs.json'
import scans from './scans.json'
import {repair} from './transcription.mjs'
const forest='/site/orchard/forest.webp'
import {volume} from './volume.mjs'
import {scene} from './scene.mjs'
import css from './orchard.css'
const $=s=>document.querySelector(s),make=(tag,props={})=>Object.assign(document.createElement(tag),props)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const read=(key,d)=>{try{return JSON.parse(localStorage.getItem('ko-'+key))??d}catch{return d}}
function store(key,v){try{localStorage.setItem('ko-'+key,JSON.stringify(v));return true}catch{return false}}
const base=new URL('./',document.baseURI),address=u=>new URL(u,base).href
const compressed=async str=>new Response(new Blob([Uint8Array.from(atob(str),x=>x.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
async function start(){
 const original=$('#tree'),index=window.koIndex||await fetch(address('search.json')).then(r=>r.json())
 const keys=[...original.querySelectorAll('.tree-key button')],books=index.filter(x=>x.k==='Book'),chapters=index.filter(x=>x.k==='Chapter')
 const branches=keys.map((key,i)=>{
  let b=index.find(x=>x.k==='Branch'&&x.u==='areas/'+key.dataset.branch+'/')
  return {...b,h:key.style.getPropertyValue('--h'),name:key.lastChild.textContent.trim(),books:books.filter(x=>x.a===b.t)}
 })
 books.forEach(b=>{b.ch=chapters.filter(x=>x.u.startsWith(b.u)).sort((a,c)=>parseInt(a.u.split('/').pop())-parseInt(c.u.split('/').pop()));[b.name,b.by]=b.t.split(' — ')})
 let marks=read('marks',{}),saved=read('saved',[]),recent=read('last',''),size=read('size',1),light=read('light',false)
 const view=make('div',{id:'ko-view'}),wrap=make('section',{id:'orchard'}),dialog=make('dialog',{id:'ko-read'})
 document.head.append(make('style',{textContent:css}))
 view.innerHTML='<button data-mode="3d">3D tree</button><button data-mode="2d">2D tree</button><button data-shelf>My books</button><button data-resume hidden>Resume</button><small>Drag to turn · Pick an apple to open a book</small>'
 wrap.innerHTML='<div id="ko-side" aria-label="Explore branches" role="region"></div><div class="ko-world"><div id="ko-stage"></div><div class="ko-tools">'+[['left','↶','Rotate left'],['out','−','Zoom out'],['home','Reset','Reset tree'],['in','+','Zoom in'],['right','↷','Rotate right'],['motion','Ⅱ','Pause breeze']].map(([op,t,a])=>'<button data-op="'+op+'" aria-label="'+a+'">'+t+'</button>').join('')+'</div></div>'
 const haven=make('div',{id:'ko-haven'}),hero=$('#main .hero')
 original.before(haven)
 haven.append(hero,view,wrap)
 document.body.append(dialog)
 document.body.classList.add('ko-library');document.body.style.setProperty('--ko-forest','url('+forest+')')
 const navigation=$('.kt-bar .nav')
 const menu=make('button',{type:'button',className:'ko-menu',textContent:'Explore ▾'})
 navigation.before(menu)
 menu.setAttribute('aria-expanded','false')
 menu.onclick=()=>{const expanded=navigation.classList.toggle('ko-expanded');menu.setAttribute('aria-expanded',expanded);menu.textContent=expanded?'Close ×':'Explore ▾'}
 navigation.addEventListener('click',()=>{if(navigation.classList.contains('ko-expanded'))menu.click()})
 const continuation=make('button',{className:'ko-cont',hidden:true})
 wrap.after(continuation)
 continuation.onclick=()=>view.querySelector('[data-resume]').click()
 const hint=view.querySelector('small')
 // Bibliographic display. Additional analysis stays on the original site.
 const info=$('.foot')
 const brand=$('.kt-bar .brand')
 if(brand){
  brand.lastChild.textContent='Break Thy Rule'
  brand.href='https://breakthyrule.com/'
 }
 document.querySelectorAll('template[id^="kt-br-"]').forEach(template=>{
  for(const label of template.content.querySelectorAll('.eyebrow,.muted'))if(!label.children.length){
   label.textContent=label.textContent.replace(/(\d+) read/g,'$1 available').replace('Waiting next · water one to vote','Reading queue')
  }
 })

 document.querySelectorAll('#hook, #tvn, .spark-of-day, #areas, .adult-toggle, #adultNote, #whatsnew, .hero .lede, .figures li:nth-child(3)').forEach(el=>el.remove())
 for(const a of navigation.querySelectorAll('a'))if(!['./','areas.html','reading-list.html','timeline.html'].includes(a.getAttribute('href')))a.remove()
 const catalog=$('#ko-catalog')||make('section',{id:'ko-catalog'})
 if(!catalog.isConnected)$('#main>section:last-of-type').replaceWith(catalog)
 const pdfs=window.showroomBooks||[]
 const images={desk:'desk-1b7186f9eb',tablet:'tablet-5e8a0f8591',large:'large-a76104af52',phone:'phone-330a29dcda'}
 catalog.innerHTML=`<div class="ko-catalog-head"><h2>Library</h2><div class="ko-actions"><button data-layout="case" aria-pressed="true">Bookcase</button><button data-layout="list" aria-pressed="false">List</button></div></div>
 <button class="ko-current" hidden></button>
 <input type="search" aria-label="Search titles, authors, subjects and chapter headings" placeholder="Title, author, subject or chapter heading">
 <div class="ko-summary"><span role="status"></span><a href="/archive.html#read">Archive ↗</a></div>
 <div class="ko-case"><img alt="" loading="lazy"><div class="ko-bindings"></div></div><div class="grid" hidden></div>`
 const find=catalog.querySelector('input'),rack=catalog.querySelector('.ko-case'),grid=catalog.querySelector('.grid')
 const items=[...pdfs.map((b,i)=>({key:'pdf-'+i,title:b.title,by:b.author,area:b.tag,pdf:b.url})),...books.map((b,i)=>({key:b.u.split('/')[1],title:b.name,by:b.by,area:b.a,i}))]
 function binding(x,content,attr=''){
  const label=esc(x.title+' — '+x.by+(x.pdf?' · PDF ↗':''))
  const tag=x.pdf?'a':'button'
  return '<'+tag+(x.pdf?' target="_blank" rel="noopener" href="'+esc(x.pdf)+'"':' type="button" data-ref="'+x.i+'"')+' aria-label="'+label+'" title="'+label+'" '+attr+'>'+content+'</'+tag+'>'
 }
 let plan
 function drawShelf(){
  const next=planNow().name
  if(plan===next)return
  plan=next
  rack.querySelector('img').src=window.koShelf?.[plan]||'/images/bookcase/'+images[plan]+'.webp'
  rack.querySelector('.ko-bindings').innerHTML=items.map(x=>{
   const bounds=BOXES[plan][x.key]
   if(!bounds)return ''
   const [l,t,w,h]=bounds
   return binding(x,'','style="left:'+l+'%;top:'+t+'%;width:'+w+'%;height:'+h+'%"')
  }).join('')
 }
 drawShelf();addEventListener('resize',drawShelf)
 function filterShelf(){
  const terms=find.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
  const matches=text=>terms.every(t=>text.toLowerCase().includes(t))
  const rows=[]
  for(const x of items.slice().sort((a,b)=>a.title.localeCompare(b.title))){
   const meta=[x.title,x.by,x.area,x.pdf?'PDF':''].join(' ')
   if(matches(meta))rows.push(binding(x,'<b>'+esc(x.title)+'</b><small>'+esc(x.by)+' · '+esc(x.area)+(x.pdf?' · PDF ↗':'')+'</small>','class="ko-result"'))
   else if(!x.pdf)books[x.i].ch.forEach((c,n)=>{
    const heading=c.t.split(' — ')[0]
    if(matches(meta+' '+heading))rows.push('<button class="ko-result" data-ref="'+x.i+'" data-chapter="'+n+'"><b>'+esc(heading)+'</b><small>'+esc(x.title)+' · '+esc(x.by)+'</small></button>')
   })
  }
  grid.innerHTML=rows.join('')
  catalog.querySelector('[role=status]').textContent=terms.length?(rows.length?rows.length+' result'+(rows.length===1?'':'s'):'No matches in titles, authors, subjects or chapter headings.'):(books.length+' books · '+pdfs.length+' PDFs')
 }
 function layout(list){
  rack.hidden=list;grid.hidden=!list
  for(const button of catalog.querySelectorAll('[data-layout]'))button.setAttribute('aria-pressed',String(list===(button.dataset.layout==='list')))
  filterShelf()
 }
 find.oninput=()=>layout(!!find.value.trim())
 catalog.onclick=e=>{
  const option=e.target.closest('[data-layout]')
  if(option){if(option.dataset.layout==='case')find.value='';layout(option.dataset.layout==='list');return}
  const ref=e.target.closest('[data-ref]')
  if(ref){switchMode('3d');library=false;book(books[+ref.dataset.ref]);if('chapter'in ref.dataset)open(+ref.dataset.chapter)}
 }
 layout(false)
 if(info)info.innerHTML='<p>Public-domain editions · Automated transcription corrections · Original scans via Internet Archive</p><p><a href="https://breakthyrule.com/archive">Archive</a> · <a href="'+address('about.html')+'">About the collection</a></p>'
 document.querySelectorAll('.tree .blabel,.tree .bcount,.tree-key button').forEach(el=>{
  for(const node of el.childNodes)if(node.nodeType===3)node.textContent=node.textContent.replace(/(\d+) read/g,'$1 available')
 })
 wrap.querySelector('.ko-world').prepend(hint)
 const preview=make('div',{id:'ko-preview',hidden:true})
 wrap.querySelector('.ko-world').append(preview)
 function showPreview(i,j){
  preview.hidden=i===undefined
  if(preview.hidden)return
  const b=branches[i].books[j]
  preview.innerHTML='<small>'+esc(branches[i].name)+'</small><strong>'+esc(b.name)+'</strong><span>'+esc(b.by)+'</span>'
 }

 dialog.setAttribute('aria-label','Book reader')
 let previousView=null,tree,active=-1,mode='3d',chosen=null,library=false,tab=false,query='',chapter=0,loading=false,token=0
 const side=$('#ko-side'),mobile=()=>matchMedia('(max-width:820px)').matches
 function resume(){
  const b=books.find(x=>x.u===recent)
  view.querySelector('[data-resume]').hidden=continuation.hidden=!b
  const current=catalog.querySelector('.ko-current')
  current.hidden=!b
  if(b){
   current.innerHTML='<span>Continue reading</span><b>'+esc(b.name)+'</b><span>Chapter '+((marks[b.u]?.n||0)+1)+' →</span>'
   current.onclick=continuation.onclick
  }
  if(b)continuation.innerHTML='<span>Last opened</span><b>'+esc(b.name)+'</b><small>Chapter '+((marks[b.u]?.n||0)+1)+' →</small>'
 }
 function switchMode(m){
  mode=m;wrap.hidden=m!=='3d';original.hidden=m==='3d'
  view.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===m))
  haven.classList.toggle('flat',m==='2d')
  hint.textContent=matchMedia('(pointer:coarse)').matches?'Tap for book · Hold for details · Drag to rotate':'Apples open books · Numbers select branches'
  store('mode',m)
 }
 function reveal(){
  side.scrollTop=0
  const behavior=matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
  if(mobile())(library?side:wrap).scrollIntoView({block:'start',behavior})
  else if(view.getBoundingClientRect().top<0||side.getBoundingClientRect().bottom>innerHeight) view.scrollIntoView({block:'start',behavior})
 }
 const back=t=>'<button data-back>← '+t+'</button>'
 function list(){
  active=-1;chosen=null;library=false;tree?.focus(-1);wrap.removeAttribute('data-detail')
  side.innerHTML='<div class="ko-head">Branches <span>'+books.length+' books</span></div><div class="ko-grid">'+branches.map((b,i)=>'<button class="ko-row" data-i="'+i+'"><span class="ko-number" style="--h:'+b.h+'">'+(i+1)+'</span>'+esc(b.name)+'<small>'+b.books.length+'</small></button>').join('')+'</div>'
  side.scrollTop=0
  for(const el of side.querySelectorAll('[data-i]')){
   el.onpointerenter=()=>tree?.highlight(+el.dataset.i)
   el.onpointerleave=()=>tree?.highlight(-1)
   el.onfocus=el.onpointerenter;el.onblur=el.onpointerleave
  }
 }
 const card=b=>'<button class="ko-book" data-book="'+books.indexOf(b)+'"><span aria-hidden="true" class="ko-jacket" style="--cover:'+((books.indexOf(b)*53+138)%360)+'">❦</span>'+esc(b.name)+'<small>'+esc(b.by)+'</small><small>'+(marks[b.u]?'Resume · Chapter '+(marks[b.u].n+1):b.ch.length+' chapters')+(saved.includes(b.u)?' · Saved':'')+'</small></button>'
 function pick(i,j,origin){
  const b=branches[i]
  if(j!==undefined){
   if(origin?.inspect){library=false;book(b.books[j]);return}
   const from=tree.snapshot(),old=chosen,branch=active,oldY=scrollY
   chosen=b.books[j];tree.focus(i,j)
   previousView=()=>{chosen=old;active=branch;tree.restore(from);window.scrollTo({top:oldY,behavior:'instant'})}
   return bound(origin)
  }
  active=i;library=false;chosen=null;tree?.focus(i)
  wrap.dataset.detail=''
  side.innerHTML=back('All branches')+'<h2>'+esc(b.t)+'</h2><p>'+b.books.length+' books · '+b.books.reduce((total,x)=>total+x.ch.length,0)+' chapters</p>'+b.books.map(card).join('')
  reveal()
 }
 function results(){
  let hits=books.filter(b=>(!tab||saved.includes(b.u))&&[b.t,b.a].join(' ').toLowerCase().includes(query.toLowerCase()))
  $('#ko-results').innerHTML=hits.map(card).join('')||'<p>'+(query?'No matching books.':'No saved books.')+'</p>'
 }
 function shelf(){
  switchMode('3d');library=true;chosen=null;active=-1;tree?.focus(-1);wrap.dataset.detail=''
  side.innerHTML=back('Branches')+'<h2>Books</h2><div class="ko-actions"><button data-tab="all" aria-pressed="'+!tab+'">All books</button><button data-tab="saved" aria-pressed="'+tab+'">Saved ('+saved.length+')</button></div><input type="search" placeholder="Title, author or branch" aria-label="Find a book" value="'+esc(query)+'"><div id="ko-results"></div>'
  side.insertAdjacentHTML('beforeend','<a href="#ko-catalog">Bookcase ↓</a>')
  side.querySelector('a[href="#ko-catalog"]').onclick=e=>{e.preventDefault();catalog.scrollIntoView()}
  side.querySelector('input').oninput=e=>{query=e.target.value;results()};results();reveal()
 }
 async function load(c){
  return repair(await source(c),repairs[c.u])
 }
 async function source(c){
  if(window.koPages)return compressed(window.koPages[c.u])
  const res=await fetch(address(c.u));if(!res.ok)throw Error()
  const raw=await res.text()
  const body=raw.match(/<article class="chaptertext">([\s\S]*?)<\/article>/)
  if(!body)throw Error('Chapter missing')
  return body[1]
 }
 function bound(origin){
  const b=chosen,m=marks[b.u]
  const wake=()=>document.dispatchEvent(new Event('ko-wake'))
  const backToTree=previousView;previousView=null
  const track=(n,pos)=>{recent=b.u;marks[b.u]={n,pos,volume:true};save()}
  const plain=(n,pos)=>{wake();track(n,pos);open(n,true)}
  try{
   volume({book:b,n:m?.n||0,position:m?.pos||0,origin,load,onProgress:track,
    scroll:plain,leave(){wake();if(backToTree)backToTree();else book(b)}})
  }catch(err){console.warn(err);plain(m?.n||0,m?.pos||0)}
 }
 function book(b){
  chosen=b;wrap.dataset.detail=''
  active=branches.findIndex(x=>x.books.includes(b));tree?.focus(active,branches[active].books.indexOf(b))
  let m=marks[b.u],yes=saved.includes(b.u)
  side.innerHTML='<div class="ko-actions">'+back(library?'Books':branches[active].name)+'<button data-save aria-pressed="'+yes+'">'+(yes?'Saved ✓':'Save')+'</button></div><h2>'+esc(b.name)+'</h2><p>'+esc(b.by)+'</p><button class="ko-primary" data-start>'+(m?'Resume chapter '+(m.n+1):'Start reading')+' →</button><p>'+esc(b.a)+'</p><a rel="noopener" target="_blank" href="'+scans[b.u]+'">Original scan ↗</a><div class="ko-head">'+b.ch.length+' chapters</div>'+b.ch.map((c,n)=>'<button class="ko-ch" data-ch="'+n+'">'+(m?.n===n?'◆ ':'')+esc(c.t.split(' — ')[0])+'</button>').join('')
  const primary=side.querySelector('[data-start]')
  if(tree){
   primary.textContent='Scroll view'
   primary.className='ko-scroll'
   const pages=make('button',{className:'ko-primary',textContent:m?'Resume 3D book →':'Open 3D book →'})
   pages.onclick=e=>bound({x:e.clientX,y:e.clientY})
   primary.before(pages)
  }
  if(pins[b.u]?.length){
   const section=make('div',{innerHTML:'<div class="ko-head">Marked passages</div>'+pins[b.u].map(({n,text},k)=>'<button class="ko-ch" data-pin="'+k+'"><small>Chapter '+(n+1)+'</small><br>'+esc(text)+'…</button>').join('')})
   side.querySelector('[data-start]').after(section)
  }
  reveal()
 }
 document.querySelectorAll('.kt-bar a').forEach(link=>{
  const u=link.getAttribute('href'),b=books.find(x=>x.u===u),i=branches.findIndex(x=>x.u===u)
  if(!b&&i===-1&&u!=='./'&&u!=='reading-list.html'&&u!=='areas.html')return
  link.addEventListener('click',e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   e.preventDefault()
   if(u==='areas.html'){switchMode('3d');list();side.scrollIntoView({block:'start'});return}
   if(u==='reading-list.html'){find.focus({preventScroll:true});catalog.scrollIntoView({block:'start'});return}
   if(u==='./'){if(mode==='3d')list();view.scrollIntoView();return}
   switchMode('3d');library=false
   if(b)book(b);else pick(i)
  })
 })
 view.onclick=e=>{
  let a=e.target.closest('button');if(!a)return
  if(a.dataset.mode)switchMode(a.dataset.mode)
  if(a.hasAttribute('data-shelf')){query='';tab=false;shelf()}
  if(a.hasAttribute('data-resume')){switchMode('3d');library=false;book(books.find(b=>b.u===recent));if(marks[recent]?.volume&&tree)bound();else open(marks[recent]?.n||0,true)}
 }
 wrap.onclick=e=>{
  let a=e.target.closest('button');if(!a)return
  const d=a.dataset
  if(d.op){if(d.op==='home')list();else tree?.control(d.op)}
  else if(d.i!=null)pick(+d.i)
  else if(d.book!=null)book(books[+d.book])
  else if(d.tab){tab=d.tab==='saved';shelf()}
  else if('back'in d){if(chosen&&library)shelf();else if(chosen)pick(active);else{list();reveal()}}
  else if('save'in d){
   let u=chosen.u,yes=!saved.includes(u);saved=yes?[...saved,u]:saved.filter(x=>x!==u)
   let ok=store('saved',saved);a.setAttribute('aria-pressed',yes);a.textContent=yes?(ok?'Saved ✓':'Saved this session'):'Save'
  }else if(d.pin!=null){let pin=pins[chosen.u][+d.pin];open(pin.n,false,pin)}
  else if(d.ch!=null)open(+d.ch)
  else if('start'in d)open(marks[chosen.u]?.n||0,true)
 }
 let pending,quiet=false,lastScroll=0
 const pins=read('pins',{})
 function settle(on){
  if(!on)dialog.querySelector('.ko-toast').textContent=''
  quiet=on
  dialog.classList.toggle('quiet',on)
  dialog.querySelector('[data-do=quiet]').setAttribute('aria-pressed',String(on))
 }
 function togglePin(){
  if(loading)return
  const paras=[...dialog.querySelectorAll('article > p')]
  const p=paras.findIndex(el=>el.getBoundingClientRect().bottom>dialog.clientHeight*.28)
  if(p<0)return
  const id=chosen.u,list=pins[id]??=[],at=list.findIndex(q=>q.n===chapter&&q.p===p)
  const rect=paras[p].getBoundingClientRect()
  const within=Math.max(0,(dialog.clientHeight*.28-rect.top)/rect.height)
  const text=paras[p].textContent
  const start=Math.max(0,text.lastIndexOf(' ',Math.floor(text.length*within)))
  if(at<0)list.push({n:chapter,p,within,text:text.slice(start,start+85).trim()})
  else list.splice(at,1)
  paras[p].classList.toggle('ko-pinned',at<0)
  const msg=dialog.querySelector('.ko-toast')
  msg.textContent=(at<0?'Passage marked':'Mark removed')+(store('pins',pins)?'':' · this session')
  clearTimeout(msg.timer);msg.timer=setTimeout(()=>msg.textContent='',2300)
 }
 dialog.addEventListener('keydown',e=>{
  if(e.target.matches('select,input')||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key==='Tab')settle(false)
  if(e.key==='f')settle(!quiet)
  if(e.key==='ArrowRight'&&chapter<chosen.ch.length-1)open(chapter+1)
  if(e.key==='ArrowLeft'&&chapter>0)open(chapter-1)
 })

 function progress(){
  if(loading||!dialog.open||!chosen)return
  let pos=dialog.scrollTop/Math.max(1,dialog.scrollHeight-dialog.clientHeight)
  dialog.querySelector('progress').value=pos
  marks[chosen.u]={n:chapter,pos};recent=chosen.u
  clearTimeout(pending);pending=setTimeout(save,180)
 }
 function save(){if(recent){store('last',recent);store('marks',marks)}resume()}
 window.addEventListener('pagehide',save);dialog.onscroll=()=>{
  progress()
  if(loading)return
  const y=dialog.scrollTop
  if(y<8||dialog.scrollHeight-dialog.clientHeight-y<18||y<lastScroll-28){if(quiet)settle(false);lastScroll=y}
  else if(y>lastScroll+95){if(y>150)settle(true);lastScroll=y}
 }
 dialog.onclose=()=>{token++;save();book(chosen)}
 async function open(n,restore=false,passage=null){
  let b=chosen,c=b.ch[n];if(!c)return
  let id=++token;loading=true;chapter=n
  let fraction=restore&&marks[b.u]?.n===n?marks[b.u].pos:0
  dialog.classList.toggle('light',light);dialog.style.setProperty('--ko-size',size)
  dialog.classList.remove('quiet');quiet=false
  dialog.innerHTML='<header><button data-do="exit">← Book</button><select aria-label="Chapter">'+b.ch.map((x,j)=>'<option value="'+j+'" '+(n===j?'selected':'')+'>'+(j+1)+'. '+esc(x.t.split(' — ')[0])+'</option>').join('')+'</select><button data-do="smaller" aria-label="Smaller text">A−</button><button data-do="larger" aria-label="Larger text">A+</button><button data-do="theme">'+(light?'Dark':'Paper')+'</button><button data-do="mark" title="Mark or unmark the passage near the top of the page">Mark</button><button data-do="quiet" title="Hide controls · F" aria-pressed="false">Focus</button></header><progress aria-label="Chapter progress" max="1" value="0"></progress><div class="ko-toast" role="status"></div><div class="ko-paper"><div class="ko-title">'+esc(b.t)+'</div><div class="ko-meta"></div><h1>'+esc(c.t.split(' — ')[0])+'</h1><div class="ko-leaf" aria-hidden="true">❦</div><article class="chaptertext">Loading…</article><a href="'+address(c.u)+'">Original reader &amp; audio ↗</a></div><footer><button data-do="prev" '+(n?'':'disabled')+'>← Previous</button><span>'+(n+1)+' / '+b.ch.length+'</span><button data-do="next">'+(n===b.ch.length-1?'Back to book':'Next →')+'</button></footer>'
  if(!dialog.open)dialog.showModal()
  dialog.querySelector('select').onchange=e=>open(+e.target.value)
  const article=dialog.querySelector('article')
  article.after(make('a',{href:scans[b.u],textContent:'Original scan ↗',target:'_blank',rel:'noopener'}))
  try{
   const text=await load(c)
   if(token!==id)return
   article.innerHTML=text
   const first=article.querySelector('h3')
   if(first&&dialog.querySelector('h1').textContent.toLowerCase().startsWith(first.textContent.trim().toLowerCase()))first.hidden=true
   const paras=article.querySelectorAll(':scope > p')
   const opening=[...paras].find(el=>el.textContent.trim().length>90)
   if(opening)opening.classList.add('ko-drop')
   for(const pin of pins[b.u]||[])if(pin.n===n)paras[pin.p]?.classList.add('ko-pinned')
   const words=article.textContent.trim().split(/\s+/).length
   dialog.querySelector('.ko-meta').textContent='Chapter '+(n+1)+' of '+b.ch.length+'   ·   '+Math.max(1,Math.round(words/225))+' min read'
   dialog.querySelector('progress').value=0
   await Promise.race([document.fonts.ready,new Promise(done=>setTimeout(done,400))])
   if(token!==id)return
   dialog.scrollTop=fraction*(dialog.scrollHeight-dialog.clientHeight)
   if(passage&&paras[passage.p]){
    let rect=paras[passage.p].getBoundingClientRect()
    dialog.scrollTop+=rect.top+rect.height*(passage.within||0)-dialog.clientHeight*.28+1
   }
   lastScroll=dialog.scrollTop
   loading=false;progress();save()
  }catch{article.textContent='This chapter could not load. Open the original reader below.'}
 }
 dialog.onclick=e=>{
  let op=e.target.dataset.do
  if(op==='mark')togglePin()
  if(op==='quiet'){settle(true);const el=dialog.querySelector('.ko-toast');el.textContent='Tap the page to show controls';setTimeout(()=>el.textContent='',2000)}
  if(!op&&!e.target.closest('header,footer,a,button,select,details')&&!window.getSelection()?.toString())settle(!quiet)
  if(op==='exit'||op==='next'&&chapter===chosen.ch.length-1)dialog.close()
  if(op==='next'&&chapter<chosen.ch.length-1)open(chapter+1)
  if(op==='prev')open(chapter-1)
  if(op==='theme'){light=!light;dialog.classList.toggle('light',light);e.target.textContent=light?'Dark':'Paper';store('light',light)}
  if(op==='larger'||op==='smaller'){
   let ratio=dialog.scrollTop/Math.max(1,dialog.scrollHeight-dialog.clientHeight)
   size=Math.min(1.65,Math.max(.8,size+(op==='larger'?.1:-.1)));store('size',size);dialog.style.setProperty('--ko-size',size);dialog.scrollTop=ratio*(dialog.scrollHeight-dialog.clientHeight)
  }
 }
 try{tree=scene($('#ko-stage'),branches,pick,showPreview)}catch(error){
  console.warn('3D unavailable',error);wrap.querySelector('.ko-world').hidden=true;wrap.style.display='block';view.querySelector('[data-mode="3d"]').textContent='List'
 }
 list();resume();switchMode(tree?read('mode','3d'):'2d')
 const deep=new URLSearchParams(location.search).get('read')
 if(deep){
  const b=books.find(x=>x.u.split('/')[1]===deep.split('/')[0])
  if(b){switchMode('3d');book(b);let n=b.ch.findIndex(x=>x.u==='books/'+deep);open(n<0?marks[b.u]?.n||0:n,n<0)}
 }
}
start().catch(console.error)
