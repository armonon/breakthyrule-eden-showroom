import {matchContext,markEvidence} from './context.mjs'
import {pattern,names} from './lexicon.mjs'
import {mapState,network} from './constellation.mjs'
export {network as mapView} from './constellation.mjs'
// Concordance over the transcriptions. No requests to an inference service.
import {books,book,pageAt} from '../reading-data.mjs'
import {reference,saveRef,desk,writeDesk} from '../research-store.mjs'
import {bySubject} from './paths.mjs'
export const categories={
 People:'Aristotle|Plato|Socrates|Plutarch|Homer|Herodotus|Pausanias|Strabo|Newton|Galileo|Ampère|Faraday|Franklin|Pythagoras|Vitruvius|Hippocrates|Darwin|Shakespeare|Ruskin|Kepler|Archimedes|Mesmer|Bacon|Aristophanes|Ptolemy|Cicero|Seneca|Euclid|Copernicus',
 Places:'Epidaurus|Greece|Babylon|Egypt|Karnak|Thebes|Athens|Alexandria|Cairo|Jerusalem|Crete|Rome|Edfu|Giza|Memphis|Nineveh|India|Troy|Amiens|Stonehenge|Cuzco|Mexico|York|London|Paris|Peru|Delphi|Palmyra|Assyria|Pompeii|Persia|China|Tibet|Scotland|Knossos',
 'Mythology':'Asklepios|Theseus|Daedalus|Ariadne|Apollo|Zeus|Athena|Horus|Isis|Osiris|Orpheus|Minotaur|Perseus|Dionysus|Hercules|Prometheus|Odin|Jupiter|Venus|Mercury',
 Concepts:'incubation|temple|dreams|sleep|memory|attention|imagination|animal magnetism|mesmerism|hypnotism|electricity|alchemy|symbolism|architecture|labyrinth|solstice|equinox|sun worship|astronomy|geometry|ritual|navigation|agriculture|fermentation|irrigation|nutrition|gardening|mythology|physiology|psychology|eclipse|pyramid|cathedral|oracle|magnetism|galvanism|medicine|healing|invention|excavation|initiation|fasting|cultivation|maize|herbs',
 Works:'Iliad|Odyssey|Aeneid|Republic|Metamorphoses|Paradise Lost|Natural History|The Golden Bough|Pilgrim’s Progress|Divine Comedy|Arabian Nights|Origin of Species|Almagest|Apocalypse|Book of the Dead|Genesis'
}
const norm=s=>s.toLowerCase()
const labels=Object.entries(categories).flatMap(([kind,s])=>s.split('|').map(name=>({kind,name})))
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
 const literal=term.split(' · ').filter(t=>t&&a.toLowerCase().includes(t.toLowerCase())&&b.toLowerCase().includes(t.toLowerCase()))
 return shared.length?shared.slice(0,3).map(x=>({People:'Name',Places:'Place',Works:'Work',Concepts:'Concept'}[x.kind]||x.kind)+' · '+x.name).join(' / '):literal.length?'Shared wording · '+literal.join(' · '):'Subject · '+term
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
 const evaluate=matchContext(query,context),alternatives=[],hits=[],re=pattern(query),anchor=entities(context)
 const contextWords=new Set((context.toLowerCase().match(/[a-z]{6,}/g)||[]).filter(w=>!query.toLowerCase().includes(w)))
 const missing=await volumes(d=>{
  const found=[],other=[]
  d.chapters.forEach((ch,c)=>ch.b.forEach(([tag,text],b)=>{
   if(tag!=='p')return
   const m=re.exec(text),rank=evaluate(text,!!m)
   if(!m&&rank?.terms.length&&!rank.conflict){
    other.push({c,b,find:pattern(rank.terms[0]).exec(text)?.[0]||rank.terms[0],terms:rank.terms,score:rank.score})
   }
   if(m){
    const echoes=new Set((text.toLowerCase().match(/[a-z]{6,}/g)||[]).filter(w=>contextWords.has(w)))
    const score=Number(text.length>95)+anchor.reduce((n,x)=>n+Number(x.re.test(text)),0)+Math.min(4,echoes.size)*.6+Number(re.test(ch.t))*.8
    found.push({c,b,find:m[0],score:score+rank.score,conflict:rank.conflict})
   }
  }))
  if(other.length)alternatives.push({d,found:other.sort((a,b)=>b.score-a.score).slice(0,3)})
  found.sort((a,b)=>b.score-a.score)
  if(found.length)hits.push({d,found})
 },alive)
 hits.sort((a,b)=>b.found[0].score-a.found[0].score||Number(a.d.year)-Number(b.d.year))
 return {hits,missing,alternatives:alternatives.sort((a,b)=>b.found[0].score-a.found[0].score).slice(0,8)}
}
export function recentQueries(){
 try{return JSON.parse(localStorage.getItem('btr-queries'))||[]}catch{return []}
}
export function rememberQuery(q,subject=''){
 try{const data=desk(),p=data.projects[data.current];p.queries=[{q,subject},...(p.queries||[]).filter(a=>a.q!==q||a.subject!==subject)].slice(0,24);writeDesk(data);localStorage.setItem('btr-queries',JSON.stringify([{q,subject},...recentQueries().filter(a=>a.q!==q||a.subject!==subject)].slice(0,16)))}catch{}
}
function marked(text,find){
 const el=element('span'),s=excerpt(text,find),i=s.toLowerCase().indexOf(find.toLowerCase())
 if(i<0)el.textContent=s
 else el.append(s.slice(0,i),element('mark',s.slice(i,i+find.length)),s.slice(i+find.length))
 return el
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
   rememberQuery(q,subject)
   const {hits,missing,alternatives}=await concordance(q,alive,context)
   if(!alive())return
   const n=hits.reduce((s,a)=>s+a.found.length,0)
   out.replaceChildren(element('small',n+' '+(n===1?'passage':'passages')+' · '+hits.length+(hits.length===1?' book':' books')+(missing?' · '+missing+' unavailable':'')))
   const also=element('details',null,'ll-also')
   if(alternatives.length){
    also.append(element('summary','Related wording · '+alternatives.length+(alternatives.length===1?' book':' books')))
    for(const {d,found} of [...alternatives].sort((a,b)=>Number(seen.includes(a.d.slug))-Number(seen.includes(b.d.slug)))){
     const {c,b,find,terms}=found[0],x=rowAt(d,c,b)
     const go=action('',()=>open(d.slug,c,b,{find,via:q,subject}))
     const passage=element('span',excerpt(x.text,find,200))
     markEvidence(passage,terms)
     go.append(element('small',[d.title,d.year,x.page?'p. '+x.page:''].filter(Boolean).join(' · ')),passage)
     also.append(go)
    }
    also.open=!n
    out.append(also)
   }
   if(!n){
    const add=action('Add to research queue',()=>{add.textContent=request(q)?'Queued':'Storage unavailable'})
    out.append(add);if(!alternatives.length)return
   }
   if(hits.filter(h=>!h.found[0].conflict).length+alternatives.length>1){
    const graph=element('div')
    const toggle=action('Map results',()=>{
     if(!graph.hidden){graph.hidden=true;toggle.textContent='Map results';return}
     graph.hidden=false;toggle.textContent='Hide map'
     const drawer=panel.closest('.rdr-drawer')
     if(drawer)drawer.dataset.size='92'
     requestAnimationFrame(()=>toggle.scrollIntoView({block:'start'}))
     const steps=[...hits.filter(h=>!h.found[0].conflict),...alternatives.filter(a=>!hits.some(h=>h.d.slug===a.d.slug))].map(({d,found})=>({slug:d.slug,title:d.title,...found[0],read:seen.includes(d.slug)}))
     const name='“'+q+'”'
     network(graph,{subject:name,steps,
      open:(s,c,b,o)=>open(s,c,b,{find:o.find,via:o.via||q,subject,seen}),
      save:()=>{const d=desk();return pinMap(name,steps,d.projects[d.current],()=>writeDesk(d),subject)},
      search:term=>{input.value=term;run()}
     })
    })
    graph.hidden=true;toggle.className='word-graph';out.append(toggle,graph)
   }
   const group=element('div',null,'at-branches')
   const dstore=desk(),expansion='btr-expanded:'+(dstore.current?dstore.projects[dstore.current].name+'/':'')+subject+'/'+q.toLowerCase()
   let restored=null
   try{restored=JSON.parse(localStorage.getItem(expansion))}catch{}
   const opened=new Set(Array.isArray(restored)?restored:[])
   const remember=()=>{try{localStorage.setItem(expansion,JSON.stringify([...opened]))}catch{}}
   if(origin)panel.setAttribute('aria-label',origin)
   if(context){
    const from=element('details',null,'ll-from')
    from.append(element('summary',origin||'Source'),marked(context,pattern(q).exec(context)?.[0]||q))
    out.append(from)
   }
   out.append(group)
   for(const {d,found} of hits.sort((a,b)=>Number(a.found[0].conflict)-Number(b.found[0].conflict)||Number(seen.includes(a.d.slug))-Number(seen.includes(b.d.slug)))){
    const node=element('details'),summary=element('summary'),body=element('div')
    summary.append(element('small',[found[0].conflict?'Other context':'',seen.includes(d.slug)?'Visited':'',d.author,d.year,found.length+'×'].filter(Boolean).join(' · ')),element('b',d.title))
    node.append(summary,body);group.append(node)
    let offset=0
    const more=action('More passages',()=>paint())
    function paint(){
     more.remove()
     for(const hit of found.slice(offset,offset+4)){
      const {c,b,find}=hit,x=rowAt(d,c,b),go=action('',()=>open(d.slug,c,b,{find,via:q,subject}))
      go.append(marked(x.text,find),element('small',x.heading+(x.page?' · p. '+x.page:'')))
      const pin=action('Pin passage',()=>{pin.textContent=saveRef({...x,find,topic:subject})})
      body.append(go,pin)
     }
     offset+=4;if(offset<found.length)body.append(more)
    }
    node.ontoggle=()=>{if(node.open&&!offset)paint();if(node.open)opened.add(d.slug);else opened.delete(d.slug);remember()}
    if(restored?opened.has(d.slug):group.children.length===1)node.open=true
   }
  }catch{if(alive())out.textContent='Search unavailable. Retry.'}
 }
 form.onsubmit=e=>{e.preventDefault();run()}
 if(initial)run();else {
  for(const {q} of recentQueries().slice(0,5))out.append(action(q,()=>{input.value=q;run()}))
  input.focus()
 }
}
export function pinMap(subject,steps,project,commit,origin){
 if(!steps.length&&!subject)return 'No passages'
 const maps=project.maps??=[]
 const name=subject||steps[0].title
 const i=maps.findIndex(m=>m.name===name&&(!m.steps.length||m.steps[0]?.slug===steps[0]?.slug))
 const value={name,subject,origin,snapshot:mapState(subject,steps),steps:steps.map(({slug,c,b,title,find,via,read,terms})=>({slug,c,b,title,find,via,read,terms}))}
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
   const cell=element('article'),img=element('img'),button=action('',()=>inspect(group.findIndex(x=>x.p===p)))
   img.loading='lazy';img.alt=p.cap;img.src=window.koPlates?.[p.src]||p.src
   const x=reference(d,p.c,Math.max(0,p.b),p.cap,pageAt(d.chapters[p.c],p.b))
   const pin=action('Pin',()=>announce(saveRef({...x,picture:p.src})))
   button.append(img,element('b',p.cap),element('small',d.title+' · '+d.author+' · '+d.year))
   cell.append(button,action('Read',()=>open(d.slug,p.c,Math.max(0,p.b))),pin)
   if(d.scan){
    const link=element('a','Scan ↗');link.href=scanURL(x);link.target='_blank';link.rel='noopener';cell.append(link)
   }
   const tags=entities(p.cap)
   if(tags.length)cell.append(action(tags[0].name,()=>{input.value=tags[0].name;filter();input.focus()}))
   grid.append(cell)
  }
  start+=12;more.hidden=start>=group.length
 }
 function inspect(i){
  const modal=element('dialog',null,'plate-glass'),tools=element('div'),frame=element('div'),label=element('p')
  let zoom=1
  function draw(j){
   i=(j+group.length)%group.length
   const {p,d}=group[i],image=element('img')
   image.alt=p.cap;image.src=window.koPlates?.[p.src]||p.src
   frame.replaceChildren(image);zoom=1
   label.textContent=[p.cap,d.title,d.author,d.year,d.chapters[p.c].t].join(' · ')
   tools.replaceChildren(action('←',()=>draw(i-1)),element('span',(i+1)+' / '+group.length),action('→',()=>draw(i+1)),action('−',()=>resize(zoom/1.45)),action('+',()=>resize(zoom*1.45)),action('Read',()=>{modal.close();open(d.slug,p.c,Math.max(0,p.b))}),action('Close',()=>modal.close()))
   function resize(z){zoom=Math.max(1,Math.min(6,z));image.style.width=zoom*100+'%';image.style.height=zoom*100+'%'}
   image.onclick=()=>resize(zoom>1?1:2.4)
  }
  modal.append(tools,frame,label);document.body.append(modal);modal.onclose=()=>modal.remove()
  modal.onkeydown=e=>{if(e.key==='ArrowLeft')draw(i-1);if(e.key==='ArrowRight')draw(i+1)}
  draw(i);modal.showModal()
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
   const extra=element('details'),list=element('div',null,'at-actions')
   const index=new Map(names),filter=element('input')
   for(const [word,refs] of Object.entries(globalThis.llIndex||{}))index.set(word,refs.length)
   filter.type='search';filter.placeholder='Filter names and phrases';filter.setAttribute('aria-label',filter.placeholder)
   extra.append(element('summary','Recurring names & phrases · '+index.size),filter,list)
   filter.oninput=()=>{for(const tag of list.children)tag.hidden=!tag.textContent.toLowerCase().includes(filter.value.toLowerCase().trim())}
   extra.ontoggle=()=>{
    if(!extra.open||list.children.length)return
    for(const [word,total] of [...index].sort((a,b)=>a[0].localeCompare(b[0])))list.append(action(word+' · '+total,()=>queryBox(body,word,open,{back:browse})))
   }
   body.append(extra)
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
