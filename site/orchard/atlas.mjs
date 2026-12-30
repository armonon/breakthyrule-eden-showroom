// Concordance over the transcriptions. No requests to an inference service.
import {books,book,pageAt} from '../reading-data.mjs'
import {reference,saveRef} from '../research-store.mjs'
import {bySubject} from './paths.mjs'
export const categories={
 People:'Aristotle|Plato|Socrates|Plutarch|Homer|Herodotus|Pausanias|Strabo|Newton|Galileo|Ampère|Faraday|Franklin|Pythagoras|Vitruvius|Hippocrates|Darwin|Shakespeare|Ruskin|Kepler|Archimedes|Mesmer|Bacon|Aristophanes|Ptolemy|Cicero|Seneca|Euclid|Copernicus',
 Places:'Epidaurus|Greece|Babylon|Egypt|Karnak|Thebes|Athens|Alexandria|Cairo|Jerusalem|Crete|Rome|Edfu|Giza|Memphis|Nineveh|India|Troy|Amiens|Stonehenge|Cuzco|Mexico|York|London|Paris|Peru|Delphi|Palmyra|Assyria|Pompeii|Persia|China|Tibet|Scotland|Knossos',
 'Mythology':'Asklepios|Theseus|Daedalus|Ariadne|Apollo|Zeus|Athena|Horus|Isis|Osiris|Orpheus|Minotaur|Perseus|Dionysus|Hercules|Prometheus|Odin|Jupiter|Venus|Mercury',
 Concepts:'incubation|temple|dreams|sleep|memory|attention|imagination|animal magnetism|mesmerism|hypnotism|electricity|alchemy|symbolism|architecture|labyrinth|solstice|equinox|sun worship|astronomy|geometry|ritual|navigation|agriculture|fermentation|irrigation|nutrition|gardening|mythology|physiology|psychology|eclipse|pyramid|cathedral|oracle|magnetism|galvanism|medicine|healing|invention|excavation|initiation|fasting|cultivation|maize|herbs',
 Works:'Iliad|Odyssey|Aeneid|Republic|Metamorphoses|Paradise Lost|Natural History|The Golden Bough|Pilgrim’s Progress|Divine Comedy|Arabian Nights|Origin of Species|Almagest|Apocalypse|Book of the Dead|Genesis'
}
const variants=['Epidaurus|Epidauros','Asklepios|Asclepius|Aesculapius|Æsculapius|Asklepius','Daedalus|Dædalus','Giza|Gizeh|Ghizeh','Ampère|Ampere','Cuzco|Cusco','sun worship|sun-worship','Knossos|Cnossos'].map(s=>s.split('|'))
const norm=s=>s.toLowerCase()
const labels=Object.entries(categories).flatMap(([kind,s])=>s.split('|').map(name=>({kind,name})))
const forms=s=>variants.find(a=>a.some(w=>norm(w)===norm(s)))||[s]
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const pattern=s=>new RegExp('(?<![\\p{L}\\p{N}])(?:'+forms(s).map(escape).join('|').replaceAll(' ','\\s+')+')(?![\\p{L}\\p{N}])','iu')
for(const a of labels)a.re=pattern(a.name)
export const entities=text=>labels.filter(t=>t.re.test(text))
export const element=(tag,text,cls)=>Object.assign(document.createElement(tag),{textContent:text??'',className:cls||''})
export const action=(text,onclick)=>Object.assign(element('button',text),{type:'button',onclick})
export const rowAt=(d,c,b)=>reference(d,c,b,d.chapters[c].b[b][1],pageAt(d.chapters[c],b))
export const scanURL=(x,embed=false)=>'https://archive.org/'+(embed?'embed/':'details/')+encodeURIComponent(x.scan)+(x.page?'/page/'+encodeURIComponent(x.page)+'/mode/1up':'')
export const excerpt=(text,word='',span=195)=>{
 const i=Math.max(0,norm(text).indexOf(norm(word))),start=i>65?text.lastIndexOf(' ',i-55)+1:0
 const end=text.indexOf(' ',start+Math.max(span,word.length+70))
 return (start?'…':'')+text.slice(start,end<0?undefined:end)+(end<0?'':'…')
}
export function bridge(a,b,term){
 const shared=entities(a).filter(x=>x.re.test(b))
 return shared.length?shared.slice(0,3).map(x=>x.name).join(' · '):term
}
export const issueKey='btr-requests-v1'
export function requests(){
 try{const a=JSON.parse(localStorage.getItem(issueKey));if(Array.isArray(a))return a}catch{}
 return []
}
export function request(name,remove=false){
 const rows=requests().filter(s=>s!==name)
 if(!remove)rows.unshift(name)
 try{localStorage.setItem(issueKey,JSON.stringify(rows.slice(0,80)));return true}catch{return false}
}
export async function volumes(next,alive=()=>true){
 let missing=0
 for(const e of await books()){
  if(!alive())break
  let d
  try{d=await book(e.slug)}catch{missing++;continue}
  next(d)
  await new Promise(r=>setTimeout(r,0))
 }
 return missing
}
export async function concordance(query,alive,context=''){
 const re=pattern(query),hits=[],anchor=entities(context)
 const missing=await volumes(d=>{
  const found=[]
  d.chapters.forEach((ch,c)=>ch.b.forEach(([tag,text],b)=>{
   if(tag!=='p')return
   const m=re.exec(text)
   if(m)found.push({c,b,find:m[0],score:Number(text.length>95)+anchor.reduce((n,x)=>n+Number(x.re.test(text)),0)})
  }))
  found.sort((a,b)=>b.score-a.score)
  if(found.length)hits.push({d,found})
 },alive)
 hits.sort((a,b)=>b.found[0].score-a.found[0].score||Number(a.d.year)-Number(b.d.year))
 return {hits,missing}
}
export function queryBox(host,initial,open,{context='',seen=[],back,subject='',origin}={}){
 const panel=element('section',null,'atlas'),form=element('form'),input=element('input'),out=element('div')
 input.type='search';input.value=initial;input.placeholder='Word or phrase';input.setAttribute('aria-label','Explore in library')
 form.append(input,element('button','Explore'))
 if(back)panel.append(action('← '+(subject||'Sources'),back))
 panel.append(form,out);host.replaceChildren(panel)
 let version=0
 const run=async()=>{
  const q=input.value.trim().replace(/\s+/g,' ')
  if(!q)return
  const ticket=++version,alive=()=>panel.isConnected&&ticket===version
  out.replaceChildren(element('p','Searching…'))
  try{
   const {hits,missing}=await concordance(q,alive,context)
   if(!alive())return
   const n=hits.reduce((s,a)=>s+a.found.length,0)
   out.replaceChildren(element('small',n+' '+(n===1?'passage':'passages')+' · '+hits.length+' books'+(missing?' · '+missing+' unavailable':'')))
   if(!n){
    const add=action('Add to research queue',()=>{add.textContent=request(q)?'Queued':'Storage unavailable'})
    out.append(add);return
   }
   const group=element('div',null,'at-branches')
   if(origin)out.append(element('p',origin,'at-origin'))
   out.append(group)
   for(const {d,found} of hits.sort((a,b)=>Number(seen.includes(a.d.slug))-Number(seen.includes(b.d.slug)))){
    const node=element('details'),summary=element('summary'),body=element('div')
    summary.append(element('small',[seen.includes(d.slug)?'Visited':'',d.author,d.year,found.length+'×'].filter(Boolean).join(' · ')),element('b',d.title))
    node.append(summary,body);group.append(node)
    let offset=0
    const more=action('More passages',()=>paint())
    function paint(){
     more.remove()
     for(const hit of found.slice(offset,offset+4)){
      const {c,b,find}=hit,x=rowAt(d,c,b),go=action('',()=>open(d.slug,c,b,{find,via:q,subject}))
      go.append(element('small',x.heading+(x.page?' · p. '+x.page:'')),element('span',excerpt(x.text,find)))
      const pin=action('Pin passage',()=>{pin.textContent=saveRef({...x,find,topic:subject})})
      body.append(go,pin)
     }
     offset+=4;if(offset<found.length)body.append(more)
    }
    node.ontoggle=()=>{if(node.open&&!offset)paint()}
    if(group.children.length===1)node.open=true
   }
  }catch{if(alive())out.textContent='Search unavailable. Retry.'}
 }
 form.onsubmit=e=>{e.preventDefault();run()}
 if(initial)run();else input.focus()
}
export function mapView(host,{subject,steps=[],open,search,near=[],topic,save,current,back}){
 const panel=element('section',null,'atlas at-map'),head=element('div',null,'at-actions')
 host.replaceChildren(panel)
 if(back)head.append(action('← Back',back))
 if(save)head.append(action('Pin map',e=>{e.currentTarget.textContent=save()}))
 const root=element('h3',subject||steps[0]?.title||'Reading trail','at-origin')
 panel.append(head,root)
 const visited=new Set(steps.map(s=>s.slug)),nodes=steps.map(s=>({...s,read:true}))
 for(const [slug,c,b,,find] of bySubject[subject]||[]){
  if(!visited.has(slug)){nodes.push({slug,c,b,find});visited.add(slug)}
 }
 const tree=element('ol',null,'at-branches')
 const connections=new Map(),items=new Map()
 const cross=element('div')
 panel.append(cross)
 panel.append(tree)
 for(const x of nodes){
  const item=element('li'),go=action('',()=>open(x.slug,x.c,x.b,{find:x.find,subject,seen:steps.map(s=>s.slug)}))
  tree.append(item);item.append(go)
  go.textContent=x.title||'…'
  if(x.slug===current)item.classList.add('at-current')
  book(x.slug).then(d=>{
   if(!panel.isConnected)return
   const text=d.chapters[x.c]?.b[x.b]?.[1]
   go.replaceChildren(element('small',[x.slug===current?'Open':x.read?'Visited':'Unvisited',x.via||x.find,d.year].filter(Boolean).join(' · ')),element('b',d.title),element('small',d.author))
   if(typeof text!=='string')return
   const tags=element('div',null,'at-actions')
   const terms=entities(text)
   for(const a of terms.slice(0,5))tags.append(action(a.name,()=>search(a.name,text)))
   for(const a of terms){
    const matches=connections.get(a.name)||[]
    matches.push(item);connections.set(a.name,matches)
   }
   items.set(item,{d,go})
   drawLinks(cross,tree,connections,items)
   if(tags.childElementCount)item.append(tags)
  }).catch(()=>{go.textContent=x.title||x.slug})
 }
 if(near.length&&topic){
  panel.append(element('small','Related subjects'))
  for(const n of near)panel.append(action(n+' →',()=>topic(n)))
 }
}

export function pinMap(subject,steps,project,commit){
 if(!steps.length&&!subject)return 'No passages'
 const maps=project.maps??=[]
 const name=subject||steps[0].title
 const i=maps.findIndex(m=>m.name===name&&(!m.steps.length||m.steps[0]?.slug===steps[0]?.slug))
 const value={name,subject,steps:steps.map(({slug,c,b,title,find,via})=>({slug,c,b,title,find,via}))}
 if(i>=0)maps[i]=value;else maps.unshift(value)
 return commit()?'Map pinned':'Storage unavailable'
}

export function platesView(host,open,announce){
 const shell=element('section',null,'atlas'),input=element('input'),status=element('small'),grid=element('div',null,'at-plates')
 input.type='search';input.placeholder='Caption, author, book or year';input.setAttribute('aria-label','Filter illustrations')
 const all=[],more=action('More illustrations',()=>paint())
 let group=[],start=0
 function paint(){
  for(const {d,p} of group.slice(start,start+12)){
   const cell=element('article'),img=element('img'),button=action('',()=>open(d.slug,p.c,Math.max(0,p.b)))
   img.loading='lazy';img.alt=p.cap;img.src=window.koPlates?.[p.src]||p.src
   const x=reference(d,p.c,Math.max(0,p.b),p.cap,pageAt(d.chapters[p.c],p.b))
   const pin=action('Pin',()=>announce(saveRef({...x,picture:p.src})))
   button.append(img,element('b',p.cap),element('small',d.title+' · '+d.author+' · '+d.year))
   cell.append(button,pin)
   if(d.scan){
    const link=element('a','Scan ↗');link.href=scanURL(x);link.target='_blank';link.rel='noopener';cell.append(link)
   }
   const tags=entities(p.cap)
   if(tags.length)cell.append(action(tags[0].name,()=>{input.value=tags[0].name;filter();input.focus()}))
   grid.append(cell)
  }
  start+=12;more.hidden=start>=group.length
 }
 function filter(){
  const q=norm(input.value.trim()).split(/\s+/)
  group=all.filter(x=>q.every(w=>x.s.includes(w)))
  status.textContent=group.length+' illustrations'
  start=0;grid.replaceChildren();paint()
 }
 shell.append(input,status,grid,more);host.replaceChildren(shell)
 input.oninput=filter;status.textContent='Loading captions…'
 volumes(d=>{
  for(const [i,p] of (d.pics||[]).entries())if(p.cap&&p.src&&d.chapters[p.c])all.push({d,p,i,s:norm([p.cap,d.title,d.author,d.year].join(' '))})
 },()=>shell.isConnected).then(missing=>{
  all.sort((a,b)=>a.i-b.i);filter()
  if(missing)shell.append(element('small',missing+' books unavailable'))
 }).catch(()=>{status.textContent='Captions unavailable'})
}
export function indexView(host,open){
 const panel=element('section',null,'atlas'),status=element('small','Indexing…'),body=element('div')
 panel.append(status,body);host.replaceChildren(panel)
 const counts=new Map()
 volumes(d=>{
  const text=d.chapters.flatMap(ch=>ch.b.filter(r=>r[0]==='p').map(r=>r[1])).join('\n')
  for(const x of entities(text)){
   counts.set(x,(counts.get(x)||0)+1)

  }
 },()=>panel.isConnected).then(missing=>{
  if(!panel.isConnected)return
  const browse=()=>{
   status.textContent=counts.size+' entries · book counts'+(missing?' · '+missing+' unavailable':'')
   body.replaceChildren()
   for(const kind of Object.keys(categories)){
    const tags=element('div',null,'at-actions')
    body.append(element('h3',kind),tags)
    for(const x of labels.filter(a=>a.kind===kind&&counts.has(a)).sort((a,b)=>a.name.localeCompare(b.name))){
     tags.append(action(x.name+' · '+counts.get(x),()=>{
      status.textContent=kind+' / '+x.name
      queryBox(body,x.name,open,{back:browse})
      if(x.kind==='Works')body.prepend(action('+ Research queue',e=>{e.currentTarget.textContent=request(x.name)?'Queued':'Storage unavailable'}))
      panel.scrollIntoView({block:'start'})
     }))
    }
   }
  }
  browse()
 }).catch(()=>{status.textContent='Index unavailable'})
}
export function queueView(host,topic){
 const group=element('details',null,'atlas')
 group.append(element('summary','Research queue · '+requests().length))
 const list=element('div')
 group.append(list)
 function paint(){
  list.replaceChildren(element('small','Saved on this device'))
  for(const name of requests()){
   const line=element('div',null,'at-actions')
   line.append(element('span',name),action('Remove',()=>{request(name,true);paint()}))
   list.append(line)
  }
  group.firstChild.textContent='Research queue · '+requests().length
  const works=element('details')
  works.append(element('summary','Titles mentioned in the collection'))
  works.ontoggle=async()=>{
   if(!works.open||works.childElementCount>1)return
   const status=element('small','Checking references…'),found=new Map(),held=[]
   works.append(status)
   try{
    await volumes(d=>{
     held.push(norm(d.title))
     const text=d.chapters.flatMap(ch=>ch.b.filter(r=>r[0]==='p').map(r=>r[1])).join(' ')
     for(const a of labels)if(a.kind==='Works'&&a.re.test(text))found.set(a.name,(found.get(a.name)||0)+1)
    },()=>works.isConnected)
    status.textContent='Title matches · books mentioning each term'
    for(const [name,count] of [...found].sort((a,b)=>b[1]-a[1])){
     if(held.some(s=>s.includes(norm(name))))continue
     works.append(action(name+' · '+count+'  ＋',()=>{request(name);paint()}))
    }
   }catch{status.textContent='References unavailable'}
  }
  list.append(works,element('h3','Collection gaps'))
  for(const [name,rows] of Object.entries(bySubject)){
   const count=new Set(rows.map(r=>r[0])).size
   if(count>1)continue
   const line=element('div',null,'at-actions')
   line.append(action(name+' · '+count+' indexed',()=>topic(name)))
   if(!requests().includes(name))line.append(action('+ Queue',()=>{request(name);paint()}))
   list.append(line)
  }
 }
 group.ontoggle=()=>{if(group.open)paint()}
 host.append(group)
}

// Book-to-term graph. Every edge comes from the text of the indexed paragraph.
function drawLinks(host,tree,links,items){
 const rows=[...tree.children]
 if(items.size!==rows.length||rows.length<2)return
 const pairs=[...links].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0])).slice(0,Math.min(rows.length+1,6))
 if(!pairs.length)return
 const graph=element('div',null,'at-network')
 const height=52*Math.max(rows.length,pairs.length)
 graph.style.height=height+'px'
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 100 '+height);svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true')
 graph.append(svg)
 const y=(i,n)=>(i+.5)*height/n
 const place=(el,i,n)=>{el.style.top=y(i,n)-22+'px';graph.append(el)}
 rows.forEach((row,i)=>{
  const {d,go}=items.get(row)
  const book=action(d.author.split(' ').at(-1)+' · '+d.year,()=>go.click())
  book.title=d.title;book.setAttribute('aria-label',d.title);book.className='at-volume'
  place(book,i,rows.length)
 })
 pairs.forEach(([name,targets],j)=>{
  const pick=action(name,()=>{
   const on=pick.getAttribute('aria-pressed')!=='true'
   for(const el of graph.querySelectorAll('.at-term'))el.setAttribute('aria-pressed','false')
   pick.setAttribute('aria-pressed',String(on))
   for(const row of rows)row.hidden=on&&!targets.includes(row)
   for(const path of svg.children)path.style.opacity=!on||path.dataset.term===name?'1':'.1'
  })
  pick.className='at-term';pick.setAttribute('aria-pressed','false')
  place(pick,j,pairs.length)
  for(const row of targets){
   const path=document.createElementNS(svg.namespaceURI,'path')
   const a=y(rows.indexOf(row),rows.length),b=y(j,pairs.length)
   path.setAttribute('d','M0 '+a+' C55 '+a+' 45 '+b+' 100 '+b)
   path.setAttribute('stroke',['#d4ab6a','#7db8a2','#cb8a72','#bba6df','#a1ba62','#cba25d'][j])
   path.dataset.term=name;svg.append(path)
  }
 })
 host.replaceChildren(graph)
}
