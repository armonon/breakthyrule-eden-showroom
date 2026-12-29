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
 view.innerHTML='<button data-mode="3d">3D tree</button><button data-mode="2d">Original tree</button><button data-shelf>Books</button><button data-resume hidden>Resume</button><small>Drag to turn · Pick an apple to read</small>'
 wrap.innerHTML='<div id="ko-side" aria-label="Explore branches" role="region"></div><div class="ko-world"><div id="ko-stage"></div><div class="ko-tools">'+[['left','↶','Rotate left'],['out','−','Zoom out'],['home','Reset','Reset tree'],['in','+','Zoom in'],['right','↷','Rotate right']].map(([op,t,a])=>'<button data-op="'+op+'" aria-label="'+a+'">'+t+'</button>').join('')+'</div></div>'
 original.before(view,wrap);document.body.append(dialog)
 dialog.setAttribute('aria-label','Book reader')
 let tree,active=-1,mode='3d',chosen=null,library=false,tab=false,query='',chapter=0,loading=false,token=0
 const side=$('#ko-side'),mobile=()=>matchMedia('(max-width:820px)').matches
 function resume(){view.querySelector('[data-resume]').hidden=!books.some(b=>b.u===recent)}
 function switchMode(m){
  mode=m;wrap.hidden=m!=='3d';original.hidden=m==='3d'
  view.querySelectorAll('[data-mode]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.mode===m))
  view.querySelector('small').textContent=m==='3d'?(tree?'Drag to turn · Pick an apple to read':'Choose a branch to read'):'Select a branch or a book on the tree'
  store('mode',m)
 }
 function reveal(){
  side.scrollTop=0
  if(mobile())wrap.scrollIntoView({block:'start'})
  else if(view.getBoundingClientRect().top<0||side.getBoundingClientRect().bottom>innerHeight) view.scrollIntoView({block:'start'})
 }
 const back=t=>'<button data-back>← '+t+'</button>'
 function list(){
  active=-1;chosen=null;library=false;tree?.focus(-1);wrap.removeAttribute('data-detail')
  side.innerHTML='<div class="ko-head">Branches <span>'+books.length+' books</span></div><div class="ko-grid">'+branches.map((b,i)=>'<button class="ko-row" data-i="'+i+'"><span class="ko-number" style="--h:'+b.h+'">'+(i+1)+'</span>'+esc(b.name)+'<small>'+b.books.length+'</small></button>').join('')+'</div>'
  side.scrollTop=0
 }
 const card=b=>'<button class="ko-book" data-book="'+books.indexOf(b)+'">'+esc(b.name)+'<small>'+esc(b.by)+'</small><small>'+(marks[b.u]?'Resume · Chapter '+(marks[b.u].n+1):b.ch.length+' chapters')+(saved.includes(b.u)?' · Saved':'')+'</small></button>'
 function pick(i,j){
  const b=branches[i];active=i;library=false;chosen=null;wrap.dataset.detail='';tree?.focus(i,j)
  if(j!==undefined)return book(b.books[j])
  side.innerHTML=back('All branches')+'<h2>'+esc(b.t)+'</h2><p>'+esc(b.x.split('?')[0])+'?</p>'+ (b.books.map(card).join('')||'<p>No books have been published on this branch yet.</p>')+'<a href="'+address(b.u)+'">Questions and waiting books ↗</a>'
  reveal()
 }
 function results(){
  let hits=books.filter(b=>(!tab||saved.includes(b.u))&&[b.t,b.a].join(' ').toLowerCase().includes(query.toLowerCase()))
  $('#ko-results').innerHTML=hits.map(card).join('')||'<p>'+(query?'No matching books.':'Select Save on a book to keep it here.')+'</p>'
 }
 function shelf(){
  switchMode('3d');library=true;chosen=null;active=-1;tree?.focus(-1);wrap.dataset.detail=''
  side.innerHTML=back('Branches')+'<h2>Books</h2><div class="ko-actions"><button data-tab="all" aria-pressed="'+!tab+'">All books</button><button data-tab="saved" aria-pressed="'+tab+'">Saved ('+saved.length+')</button></div><input type="search" placeholder="Title, author or branch" aria-label="Find a book" value="'+esc(query)+'"><div id="ko-results"></div>'
  side.querySelector('input').oninput=e=>{query=e.target.value;results()};results();reveal()
 }
 function book(b){
  chosen=b;wrap.dataset.detail=''
  active=branches.findIndex(x=>x.books.includes(b));tree?.focus(active,branches[active].books.indexOf(b))
  let m=marks[b.u],yes=saved.includes(b.u)
  side.innerHTML='<div class="ko-actions">'+back(library?'Books':branches[active].name)+'<button data-save aria-pressed="'+yes+'">'+(yes?'Saved ✓':'Save')+'</button></div><h2>'+esc(b.name)+'</h2><p>'+esc(b.by)+'</p><button class="ko-primary" data-start>'+(m?'Resume chapter '+(m.n+1):'Start reading')+' →</button><p>'+esc(b.x.split(/(?<=[.!?]) (?=[A-Z])/)[0])+'</p><a href="'+address(b.u)+'">Full notes &amp; analysis ↗</a><div class="ko-head">'+b.ch.length+' chapters</div>'+b.ch.map((c,n)=>'<button class="ko-ch" data-ch="'+n+'">'+(m?.n===n?'◆ ':'')+esc(c.t.split(' — ')[0])+'</button>').join('')
  reveal()
 }
 document.querySelectorAll('.kt-bar a,.card.book,.card.area').forEach(link=>{
  const u=link.getAttribute('href'),b=books.find(x=>x.u===u),i=branches.findIndex(x=>x.u===u)
  if(!b&&i===-1&&u!=='./')return
  link.addEventListener('click',e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   e.preventDefault()
   if(u==='./'){if(mode==='3d')list();view.scrollIntoView();return}
   switchMode('3d');library=false
   if(b)book(b);else pick(i)
  })
 })
 view.onclick=e=>{
  let a=e.target.closest('button');if(!a)return
  if(a.dataset.mode)switchMode(a.dataset.mode)
  if(a.hasAttribute('data-shelf')){query='';tab=false;shelf()}
  if(a.hasAttribute('data-resume')){switchMode('3d');library=false;book(books.find(b=>b.u===recent));open(marks[recent]?.n||0,true)}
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
  }else if(d.ch!=null)open(+d.ch)
  else if('start'in d)open(marks[chosen.u]?.n||0,true)
 }
 let pending
 function progress(){
  if(loading||!dialog.open||!chosen)return
  let pos=dialog.scrollTop/Math.max(1,dialog.scrollHeight-dialog.clientHeight)
  dialog.querySelector('progress').value=pos
  marks[chosen.u]={n:chapter,pos};recent=chosen.u
  clearTimeout(pending);pending=setTimeout(save,180)
 }
 function save(){if(recent){store('last',recent);store('marks',marks)}resume()}
 window.addEventListener('pagehide',save);dialog.onscroll=progress
 dialog.onclose=()=>{token++;save();book(chosen)}
 async function open(n,restore=false){
  let b=chosen,c=b.ch[n];if(!c)return
  let id=++token;loading=true;chapter=n
  let fraction=restore&&marks[b.u]?.n===n?marks[b.u].pos:0
  dialog.classList.toggle('light',light);dialog.style.setProperty('--ko-size',size)
  dialog.innerHTML='<header><button data-do="exit">← Book</button><select aria-label="Chapter">'+b.ch.map((x,j)=>'<option value="'+j+'" '+(n===j?'selected':'')+'>'+(j+1)+'. '+esc(x.t.split(' — ')[0])+'</option>').join('')+'</select><button data-do="smaller" aria-label="Smaller text">A−</button><button data-do="larger" aria-label="Larger text">A+</button><button data-do="theme">'+(light?'Dark':'Paper')+'</button><progress max="1" value="0"></progress></header><div class="ko-paper"><div class="ko-title">'+esc(b.t)+'</div><h1>'+esc(c.t.split(' — ')[0])+'</h1><article class="chaptertext">Opening chapter…</article><a href="'+address(c.u)+'">Original reader &amp; audio ↗</a></div><footer><button data-do="prev" '+(n?'':'disabled')+'>← Previous</button><span>'+(n+1)+' / '+b.ch.length+'</span><button data-do="next">'+(n===b.ch.length-1?'Back to book':'Next →')+'</button></footer>'
  if(!dialog.open)dialog.showModal()
  dialog.querySelector('select').onchange=e=>open(+e.target.value)
  const article=dialog.querySelector('article')
  try{
   let text
   if(window.koPages)text=await compressed(window.koPages[c.u])
   else{
    const res=await fetch(address(c.u));if(!res.ok)throw Error()
    text=new DOMParser().parseFromString(await res.text(),'text/html').querySelector('article.chaptertext').innerHTML
   }
   if(token!==id)return
   article.innerHTML=text
   await Promise.race([document.fonts.ready,new Promise(done=>setTimeout(done,400))])
   if(token!==id)return
   dialog.scrollTop=fraction*(dialog.scrollHeight-dialog.clientHeight)
   loading=false;progress();save()
  }catch{article.textContent='This chapter could not load. Open the original reader below.'}
 }
 dialog.onclick=e=>{
  let op=e.target.dataset.do
  if(op==='exit'||op==='next'&&chapter===chosen.ch.length-1)dialog.close()
  if(op==='next'&&chapter<chosen.ch.length-1)open(chapter+1)
  if(op==='prev')open(chapter-1)
  if(op==='theme'){light=!light;dialog.classList.toggle('light',light);e.target.textContent=light?'Dark':'Paper';store('light',light)}
  if(op==='larger'||op==='smaller'){
   let ratio=dialog.scrollTop/Math.max(1,dialog.scrollHeight-dialog.clientHeight)
   size=Math.min(1.65,Math.max(.8,size+(op==='larger'?.1:-.1)));store('size',size);dialog.style.setProperty('--ko-size',size);dialog.scrollTop=ratio*(dialog.scrollHeight-dialog.clientHeight)
  }
 }
 try{tree=scene($('#ko-stage'),branches,pick)}catch(error){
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
