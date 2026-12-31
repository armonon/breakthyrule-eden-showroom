import deskStyle from './desk.css'
import {keywords,commonTerms,markEvidence} from './context.mjs'
import {pattern} from './lexicon.mjs'
import {recentQueries,rememberQuery} from './atlas.mjs'
import {mapView,queryBox,pinMap,scanURL,platesView,indexView,queueView,request,bridge} from './atlas.mjs'
import {adjacent,bySubject} from './paths.mjs'
import {onward,journeys,forgetTrips} from './discovery.mjs'
import {cover} from '../reading-ui.mjs'
import {books,book,pageAt,searchBook} from '../reading-data.mjs'
import {openFromPage} from '../reader.mjs'
import {desk,writeDesk,reference,saveRef,link,cite} from '../research-store.mjs'
const el=(tag,text,cls)=>Object.assign(document.createElement(tag),{textContent:text??'',className:cls||''})
const btn=(text,onclick)=>Object.assign(el('button',text),{type:'button',onclick})
const pause=()=>new Promise(done=>setTimeout(done,0))
const terms=s=>keywords(s).filter(w=>w.length>=5)
const row=(d,c,b)=>reference(d,c,b,d.chapters[c].b[b][1],pageAt(d.chapters[c],b))
const key=x=>[x.slug,x.c,x.b].join('/')
const scan=scanURL
const citation=x=>'“'+x.text+'”\n'+cite(x)+'\n'+link(x)+(x.scan?'\n'+scan(x):'')
function select(list,value,onchange,label){
 const s=el('select');s.setAttribute('aria-label',label)
 for(const [k,t] of list)s.add(new Option(t,k))
 s.value=value;s.onchange=()=>onchange(s.value)
 return s
}
function passage(x,words=[]){
 const q=el('blockquote')
 const needles=words.filter(Boolean).map(t=>t.toLowerCase())
 const text=x.text.toLowerCase()
 let i=0
 while(i<text.length){
  let found=-1,len=0
  for(const t of needles){const at=text.indexOf(t,i);if(at>=0&&(found<0||at<found)){found=at;len=t.length}}
  if(found<0)break
  q.append(x.text.slice(i,found),el('mark',x.text.slice(found,found+len)));i=found+len
 }
 q.append(x.text.slice(i))
 return q
}
export function research(catalog,flow){
 const root=el('section');root.id='research'
 document.head.append(el('style',deskStyle))
 catalog.before(root)
 let subject,previous='Search',compareSide=0
 const trail=el('div',null,'rs-trail')
 root.append(trail)
 const header=el('div',null,'rs-row'),tabs=el('div',null,'rs-tabs'),panel=el('div'),message=el('div',null,'rs-message')
 message.setAttribute('role','status');header.append(el('h2','Research'),tabs);root.append(header,panel,message)
 let timer,searching=false,mode='Search',generation=0,compare=[],hits=[],last='',filter='',sample=[],lastTopic='',connections=null,missing=0
 const input=el('input');input.type='search';input.placeholder='Word, book or author';input.setAttribute('aria-label','Full text search')
 const field=el('form',null,'rs-row'),submit=el('button','Search');field.append(input,submit)
 const results=el('div',null,'dd-results'),finder=el('section',null,'dd-finder'),suggestions=el('div',null,'dd-suggest')
 const prompt=el('label','What do you want to find?')
 input.id='dd-query';prompt.htmlFor=input.id
 input.autocomplete='off';input.enterKeyHint='search'
 suggestions.setAttribute('aria-live','polite')
 finder.append(prompt,field,suggestions,el('small','Search '+flow.entries.length+' books · Use “quotes” for an exact phrase. PDFs are separate.'))
 const jump=(page)=>document.querySelector('.kt-bar [data-page="'+page+'"]')?.click()
 const run=term=>{input.value=term;suggestions.replaceChildren();field.requestSubmit();top()}
 input.oninput=()=>{
  suggestions.replaceChildren()
  const q=input.value.trim().toLowerCase()
  if(!q){
   generation++;searching=false;last='';hits=[];connections=null;show('Search');input.focus({preventScroll:true});return
  }
  if(q.length<2||q.startsWith('"'))return
  const titles=flow.entries.filter(b=>(b.title+' '+b.author).toLowerCase().includes(q))
  const topics=flow.branches.flatMap(b=>b.topics).filter(t=>t.name.toLowerCase().includes(q))
  for(const t of topics.slice(0,2))suggestions.append(btn(t.name+' · Topic',()=>flow.topic(t.name)))
  for(const b of titles.slice(0,3))suggestions.append(btn(b.title+' · '+b.author,()=>openFromPage(b.slug)))
 }
 function tiles(items){
  const row=el('div',null,'dd-tiles')
  for(const [label,detail,action,icon] of items){
   const tile=btn('',action)
   const drawing=document.createElementNS('http://www.w3.org/2000/svg','svg')
   drawing.setAttribute('viewBox','0 0 32 32');drawing.setAttribute('aria-hidden','true')
   const path=document.createElementNS(drawing.namespaceURI,'path')
   path.setAttribute('d',({
    tree:'M16 29V15m-5 14h10M16 3a7 7 0 0 0-7 7 6 6 0 1 0 7 10 6 6 0 1 0 7-10 7 7 0 0 0-7-7Zm-4 11 4 4 5-6',
    book:'M16 9Q10 5 3 6v19q7-1 13 3 6-4 13-3V6q-7-1-13 3v19M7 11l5 1m-5 4 5 1m8-5 5-1m-5 6 5-1',
    search:'M21 21l8 8M24 14a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-15 0a5 5 0 0 1 5-5',
    art:'M3 5h26v22H3zM3 22l8-8 7 7 4-4 7 7M24 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
    index:'M8 3h18v26H8zM4 9h7M4 16h7M4 23h7m4-13h7m-7 6h7m-7 6h4'
   })[icon])
   drawing.append(path);tile.append(drawing,el('b',label),el('span',detail));row.append(tile)
  }
  return row
 }
 const announce=text=>{message.textContent=text;clearTimeout(timer);timer=setTimeout(()=>message.textContent='',3500)}
 const top=()=>root.scrollIntoView({block:'start'})
 const actions=['Search','Discover','Compare','Projects']
 function updateTabs(){
  header.querySelector('h2').textContent=mode==='Topic'?subject.name:mode==='Projects'?'My desk':connections&&mode==='Search'?'Connections':mode
  for(const [i,b] of [...tabs.children].entries()){
   b.hidden=i!==2||!compare.length||mode==='Compare'
   b.textContent=actions[i]+(i===2&&compare.length?' · '+compare.length:'')
   b.setAttribute('aria-pressed',String(mode===actions[i]))
  }
 }
 for(const name of actions)tabs.append(btn(name,()=>show(name)))
 function show(name){
  message.textContent=''
  if(name==='Compare'&&mode!=='Compare')previous=mode
  root.dataset.view=name;mode=name;const g=++generation;updateTabs();panel.replaceChildren()
  trail.replaceChildren()
  if(name==='Topic'){
   trail.append(btn('← '+subject.subject,subject.back));if(subject.refs.length||subject.pdf)trail.append(btn('On the shelf ↗',subject.shelf))
   subjectPage(g)
  }else if(name==='Compare'){
   trail.append(btn('← '+(previous==='Topic'?subject.name:previous),()=>{show(previous);top()}),btn('Clear comparison',()=>{compare=[];show(previous);top()}))
  }else if(name==='Discover')trail.append(btn('← Tree',flow.home))
  if(mode==='Search'){
   panel.append(finder,results)
   suggestions.replaceChildren()
   if(searching){field.requestSubmit();return}
   if(connections){connect(connections);return}
   if(last)renderHits()
   else{results.replaceChildren();explore(results,'')}
  }
  if(mode==='Discover')discover(g)
  if(mode==='Discover')shelfTools()
  if(mode==='Compare')comparison(g)
  if(mode==='Projects'&&!panel.querySelector('.at-map'))projects()
 }
 function shelfTools(){
  const actions=el('div',null,'atlas at-actions')
  for(const name of ['Index','Illustrations'])actions.append(btn(name,()=>newView(name)))
  panel.prepend(actions)
 }
 function newView(name,origin=mode){
  root.dataset.view=name;++generation;panel.replaceChildren();trail.replaceChildren(btn('← '+(origin==='Topic'?subject.name:origin),()=>show(origin)))
  header.querySelector('h2').textContent=name
  top()
  if(name==='Index')indexView(panel,openFromPage)
  if(name==='Illustrations')platesView(panel,openFromPage,announce)
 }
 function drawMap(t,origin=mode){
  newView('Research map',origin)
  const name=t.subject||'',steps=t.steps||[]
  mapView(panel,{subject:name,steps,snapshot:t.snapshot,open:(slug,c,b,options)=>openFromPage(slug,c,b,{...options,subject:t.origin??name,tripId:t.id,via:t.origin!==undefined?name.slice(1,-1):''}),
   search:(q,context)=>{queryBox(panel,q,(slug,c,b,o)=>openFromPage(slug,c,b,{...o,tripId:t.id,seen:steps.filter(x=>x.read!==false).map(x=>x.slug)}),{subject:t.origin??name,context,seen:steps.filter(x=>x.read!==false).map(x=>x.slug),back:()=>drawMap(t,origin)});top()},
   near:adjacent[name]||[],topic:flow.topic,save:()=>{
    const d=desk()
    return pinMap(name,steps,d.projects[d.current],()=>writeDesk(d))
   }})
 }
 async function timeline(){
  newView('Publication timeline')
  const token=generation,rows=[]
  try{
   for(const [slug,c,b,words] of subject.refs){
    const d=await book(slug)
    if(token!==generation)return
    rows.push({x:{...row(d,c,b),topic:subject.name,find:words[0]},words})
   }
   const tree=el('ol',null,'at-branches rs-years')
   panel.append(el('h3',subject.name),tree)
   for(const {x,words} of rows.sort((a,b)=>a.x.year-b.x.year)){
    const node=el('li');node.append(el('strong',x.year),card(x,words));tree.append(node)
   }
  }catch{if(token===generation)panel.textContent='Timeline unavailable'}
 }
 function tools(x,words=[],full=false){
  const bar=el('div',null,'rs-tools')
  bar.append(btn('Read',()=>{
   const node=bar.closest('article')
   document.addEventListener('btr:reader-closed',()=>setTimeout(()=>{
    if(node?.isConnected&&node.getBoundingClientRect().top<40){
     node.scrollIntoView({block:'start',behavior:'instant'})
     node.classList.add('rs-return');setTimeout(()=>node.classList.remove('rs-return'),1400)
    }
   },160),{once:true})
   openFromPage(x.slug,x.c,x.b,{find:words[0]||x.find||'',subject:x.topic,seen:x.visited})
  }))
  if(!full)bar.append(btn('Connections',()=>connect(x)))
  if(mode!=='Compare')bar.append(btn('Compare',()=>{
   if(compare.some(y=>y&&key(x)===key(y))){show('Compare');top();return}
   if(compare.length===2)compare.pop()
   compare.push(x);updateTabs()
   if(compare.length===2){show('Compare');top()}else announce('First passage selected. Choose another passage or open Compare.')
  }))
  if(mode!=='Projects')bar.append(btn('Save',()=>announce(saveRef(x))))
  bar.append(btn('Copy citation',async()=>{
   try{await navigator.clipboard.writeText(citation(x));announce('Quotation and citation copied')}
   catch{const t=el('textarea');t.value=citation(x);t.setAttribute('aria-label','Quotation and citation');bar.after(t);t.select()}
  }))
  if(x.scan){const a=el('a','Scan ↗');a.href=scan(x);a.target='_blank';a.rel='noopener';bar.append(a)}
  const menu=el('details',null,'rs-options'),label=el('summary','More')
  menu.append(label)
  for(const child of [...bar.children])if(['Compare','Copy citation','Scan ↗'].includes(child.textContent))menu.append(child)
  bar.append(menu)
  return bar
 }
 function card(x,words=[],full=false){
  const box=el('article',null,'rs-card')
  box.append(el('small',[x.author,x.year].filter(Boolean).join(' · ')),el('h3',x.title),el('small',x.heading+(x.page?' · p. '+x.page:'')))
  const entry=flow.entries.find(e=>e.slug===x.slug)
  if(entry)box.prepend(cover(entry,'rr-cover-s'))
  const q=passage(x,words);box.append(q)
  if(!full&&x.text.length>620){
   const at=Math.max(0,x.text.toLowerCase().indexOf((words[0]||'').toLowerCase()))
   const first=at>180?x.text.lastIndexOf(' ',at-180)+1:0,end=x.text.indexOf(' ',first+500)<0?x.text.length:x.text.indexOf(' ',first+500)
   const short=passage({text:(first?'…':'')+x.text.slice(first,end)+(end<x.text.length?'…':'')},words)
   q.replaceWith(short)
   const more=btn('Full paragraph',()=>{short.replaceWith(q);more.remove()})
   box.append(more)
  }
  box.append(tools(x,words,full))
  return box
 }
 function explore(host,q){
  const group=el('section',null,'rs-explore'),terms=q.toLowerCase().replaceAll('"','').split(/\s+/).filter(Boolean)
  const match=s=>terms.every(t=>s.toLowerCase().includes(t))
  const topics=flow.branches.flatMap(b=>b.topics.map(t=>({...t,area:b.name})))
  const matches=q?topics.filter(t=>match(t.name+' '+t.area)):topics.filter(t=>['Dream Temples','Solar Mythology','Historical Maps','Mechanical Automata','Labyrinths','Alchemy'].includes(t.name))
  const links=el('div',null,'rs-trail')
  for(const t of matches)links.append(btn(t.name,()=>flow.topic(t.name)))
  if(!q){
   group.append(tiles([
    ['Topics','Explore the tree',flow.home,'tree'],
    ['Pictures','Browse illustrations',()=>newView('Illustrations'),'art'],
    ['Index','Names and places',()=>newView('Index'),'index']
   ]))
   const browse=el('div',null,'rs-trail')
   for(const term of ['Moon','Birds','Egypt','Ships','Stars','Dreams'])browse.append(btn(term,()=>run(term)))
   group.append(el('h3','Try a word'),browse)
  }
  if(matches.length)group.append(el('h3','Topics'),links)
  const titles=q?flow.entries.filter(a=>match(a.title+' '+a.author+' '+a.area)):flow.personal().slice(0,4).map(a=>a.entry)
  if(titles.length){
   group.append(el('h3',q?'Books & authors':'Recently opened'))
   for(const a of titles)group.append(btn(a.title+' · '+a.author,()=>openFromPage(a.slug)))
  }
  if(q){
   const headingHits=flow.entries.flatMap(e=>e.chapters.map((title,c)=>({title,c,e}))).filter(h=>match(h.title))
   if(headingHits.length){group.append(el('h3','Chapters'));for(const h of headingHits.slice(0,6))group.append(btn(h.title+' · '+h.e.author,()=>openFromPage(h.e.slug,h.c)))}
  }
  const plates=Object.values(flow.artwork).filter(a=>!q||match(a.cap+' '+a.title))
  if(plates.length){
   const row=el('div',null,'rs-gallery')
   for(const a of plates.slice(0,q?12:4)){
    const item=btn('',()=>openFromPage(a.slug,a.c,Math.max(0,a.b)))
    item.append(Object.assign(el('img'),{alt:'',loading:'lazy',src:window.koPlates?.[a.src]||a.src}),el('span',a.cap));row.append(item)
   }
   group.append(el('h3','Illustrations'),row)
  }
  if(!q)host.append(group)
  else if(group.childElementCount){
   const details=el('details',null,'dd-extra')
   details.open=!hits.length
   details.append(el('summary','Matching titles, topics and pictures'),group)
   host.firstElementChild.after(details)
  }
 }
 field.onsubmit=async e=>{
  e.preventDefault()
  const q=input.value.trim().replace(/[“”]/g,'"')
  if(q.replaceAll('"','').length<2){announce('Enter at least two letters');return}
  root.dataset.view='Search';trail.replaceChildren();suggestions.replaceChildren();rememberQuery(q);const g=++generation;searching=true;last=q;filter='';hits=[];connections=null;missing=0;updateTabs()
  const status=el('p','Searching…'),meter=el('progress');meter.setAttribute('aria-label','Searching books');meter.max=flow.entries.length
  results.replaceChildren(status,meter)
  try{
   const entries=await books()
   // Fetch a small window ahead without changing the order of equally ranked results.
   for(const [i,a] of entries.entries()){
    if(g!==generation)return
    if(i%4===0)for(const next of entries.slice(i+1,i+4))book(next.slug).catch(()=>{})
    try{
     const d=await book(a.slug)
     if(g!==generation)return
     const exact=q.startsWith('"')
     const found=exact?searchBook(d,q,Infinity):[]
     if(!exact){
      const parts=q.split(/\s+/).filter(Boolean).map(pattern),whole=pattern(q)
      d.chapters.forEach((ch,c)=>ch.b.forEach(([tag,text],b)=>{
       if(tag!=='p')return
       const match=whole.exec(text)
       if(match||parts.every(re=>re.test(text)))found.push({c,b,find:match?.[0]||parts[0].exec(text)[0],full:!!match})
      }))
      found.sort((a,b)=>Number(b.full)-Number(a.full))
     }
     if(g!==generation)return
     if(found.length)hits.push({d,found})
    }catch{missing++}
    meter.value=i+1;status.textContent='Searching book '+(i+1)+' of '+entries.length;await pause()
   }
   if(g===generation){hits.sort((a,b)=>Number(!!b.found[0].full)-Number(!!a.found[0].full));searching=false;renderHits()}
  }catch{if(g===generation){searching=false;meter.remove();status.textContent='Search unavailable. Please try again.'}}
 }
 function renderHits(){
  const words=last.startsWith('"')?[last.replaceAll('"','')]:last.split(/\s+/).filter(w=>w.length>1)
  const summary=el('div',null,'rs-row'),out=el('div',null,'rs-grid')
  const groups=hits.filter(a=>!filter||a.d.slug===filter)
  const count=groups.reduce((n,a)=>n+a.found.length,0)
  summary.append(el('small',count+' matching paragraphs · '+groups.length+' books'+(missing?' · '+missing+' unavailable':'')+' · '+last))
  if(hits.length)summary.append(select([['','All books'],...hits.map(({d,found})=>[d.slug,d.title+' ('+found.length+')'])],filter,v=>{filter=v;renderHits()},'Filter by book'))
  if(!count&&!missing)summary.append(btn('Add to research queue',()=>announce(request(last)?'Queued':'Storage unavailable')))
  summary.append(btn('Explore wording & map',()=>{
   newView('Explore','Search')
   queryBox(panel,last.replaceAll('"',''),openFromPage,{back:()=>show('Search')})
  }))
  summary.classList.add('dd-summary')
  summary.firstChild.setAttribute('role','status')
  summary.append(btn('Clear search',()=>{input.value='';input.oninput()}))
  results.replaceChildren(summary,out);explore(results,last)
  if(!count)out.append(el('p',missing?'Some books could not be searched. Try again.':'No passages found. Try a shorter word or remove the quotation marks.','dd-empty'))
  let i=0,j=0,n=0
  const next=btn('More passages',()=>{
   for(let stop=Math.min(count,n+8);n<stop;){
    const {d,found}=groups[j],hit=found[i]
    if(hit){out.append(card(row(d,hit.c,hit.b),hit.find?[hit.find,...words]:words));n++}
    if(++j===groups.length){i++;j=0}
   }
   next.hidden=n===count
  })
  results.append(next);next.click()
 }
 // Local paragraph TF-IDF. Keep only document frequencies, then rank one match per other volume.
 let df=null,total=0
 async function connect(x){
  root.dataset.view='Connections';const parent=x.parent||null,origin=mode;trail.replaceChildren();searching=false;mode='Search';updateTabs();const g=++generation
  const out=el('div',null,'rs-grid'),status=el('p','Comparing passages…')
  const back=btn('← '+(parent?'Previous passage':x.topic||'Back'),()=>{
   if(parent){connections=null;return connect(parent)}
   connections=null;results.replaceChildren();if(x.topic)return flow.topic(x.topic);if(last)renderHits();show(origin)})

  connections=x;updateTabs();panel.replaceChildren(finder,results);results.replaceChildren(back,status,out);top()
  try{
   const visited=[...(x.visited||[]),x.slug]
   const matches=onward({...x,subject:x.topic,seen:visited})
   if(x.topic||matches.length){
    status.textContent=(x.topic||'This passage')+' · '+(matches.length?matches.length+' further '+(matches.length===1?'book':'books'):'No further books indexed')
    out.append(card(x,[x.find].filter(Boolean),true))
    for(const [slug,c,b,label,find] of matches){
     const d=await book(slug)
     if(g!==generation)return
     const hit={...row(d,c,b),topic:x.topic,find,visited}
     Object.defineProperty(hit,'parent',{value:x})
     const target=card(hit,[find].filter(Boolean))
     target.prepend(el('strong',bridge(x.text,hit.text,label)))
     out.append(target)
    }
    return
   }
   const volumes=[]
   for(const a of await books()){if(g!==generation)return;volumes.push(await book(a.slug))}
   if(!df){
    const f=new Map();let N=0
    for(const d of volumes){
     for(const ch of d.chapters)for(const [t,s] of ch.b)if(t==='p'){N++;for(const w of new Set(terms(s)))f.set(w,(f.get(w)||0)+1)}
     await pause();if(g!==generation)return
    }
    total=N;df=f
   }
   const weights=new Map()
   for(const w of terms(x.text))if(df.get(w)>1&&df.get(w)<total*.05)weights.set(w,(weights.get(w)||0)+1)
   const ranked=[...weights].map(([w,n])=>[w,Math.log(total/df.get(w))*(1+Math.log(n))]).sort((a,b)=>b[1]-a[1]).slice(0,32)
   const model=new Map(ranked),best=[]
   for(const d of volumes){
    if(g!==generation)return
    if(visited.includes(d.slug))continue
    let high=0,winner
    d.chapters.forEach((ch,c)=>ch.b.forEach(([t,s],b)=>{
     if(t!=='p'||s.length<70)return
     const shared=[...new Set(terms(s).filter(w=>model.has(w)))]
     if(shared.length<3||!shared.some(w=>df.get(w)<total*.012))return
     const score=shared.reduce((n,w)=>n+model.get(w),0)/Math.pow(160+s.length,.28)
     if(score>high){high=score;winner={score,x:row(d,c,b),shared}}
    }))
    if(winner)best.push(winner);await pause()
   }
   if(g!==generation)return
   status.textContent='Shared terms · '+Math.min(best.length,5)+' other books'
   out.append(card(x,ranked.map(a=>a[0]),true))
   for(const hit of best.sort((a,b)=>b.score-a.score).slice(0,5)){
    const ref={...hit.x,visited}
    Object.defineProperty(ref,'parent',{value:x})
    const box=card(ref,hit.shared);box.prepend(el('strong',hit.shared.join(' · ')));out.append(box)
   }
  }catch{status.textContent='Comparison unavailable. Retry from a passage.'}
 }
 async function discover(g){
  const bar=el('div',null,'rs-row'),out=el('div',null,'rs-grid')
  bar.append(el('small','Original passages · Different subjects and publication years'),btn('Another selection',()=>{sample=[];show('Discover')}))
  panel.append(bar,out)
  try{
   if(!sample.length){
    const list=(await books()).filter(x=>x.slug!==lastTopic),picked=[],areas=new Set(),years=new Set()
    while(list.length&&picked.length<3){
     const otherCentury=picked.length===1&&picked[0].year?list.filter(a=>a.year&&!areas.has(a.area)&&(Number(a.year)<=1900)!==(Number(picked[0].year)<=1900)):[]
     const pool=otherCentury.length?otherCentury:list
     const a=pool[Math.floor(Math.random()*pool.length)];list.splice(list.indexOf(a),1)
     if(areas.has(a.area)||years.has(a.year))continue
     const d=await book(a.slug);if(g!==generation)return
     let choice,n=0
     d.chapters.forEach((ch,c)=>ch.b.forEach(([t,s],b)=>{if(t==='p'&&s.length>170&&s.length<560&&/^[“‘A-Z]/.test(s)&&/[.!?”]$/.test(s)&&Math.random()<1/++n)choice=row(d,c,b)}))
     if(choice){areas.add(a.area);years.add(a.year);picked.push({...choice,area:a.area})}
    }
    sample=picked.sort((a,b)=>a.year-b.year);lastTopic=sample[0]?.slug
   }
   for(const x of sample){const node=card(x);node.prepend(el('strong',x.area));out.append(node)}
  }catch{out.textContent='Books unavailable. Retry selection.'}
 }
 async function comparison(g){
  const columns=el('div',null,'rs-columns');panel.append(columns)
  try{
   const all=await books()
   const picker=el('div',null,'rs-sides')
   function alignEvidence(){
    requestAnimationFrame(()=>{
     for(const q of columns.querySelectorAll('blockquote')){
      const mark=q.querySelector('mark')
      if(mark&&q.clientHeight)q.scrollTop+=mark.getBoundingClientRect().top-q.getBoundingClientRect().top-q.clientHeight*.36
     }
    })
   }
   function selectSide(i){
    alignEvidence()
    compareSide=i;columns.dataset.side=i
    for(const [k,b] of [...picker.children].entries())b.setAttribute('aria-pressed',String(i===k))
   }
   for(let i=0;i<2;i++)picker.append(btn((i?'B':'A')+' · '+(compare[i]?.title||'Choose book'),()=>selectSide(i)))
   columns.before(picker);selectSide(compareSide)
   if(compare.length===2)picker.append(btn('Both',()=>{columns.dataset.side='both';alignEvidence();for(const b of picker.children)b.setAttribute('aria-pressed',String(b===picker.lastChild))}))
   for(let i=0;i<2;i++){
    if(g!==generation)return
    const col=el('section',null,'rs-col');columns.append(col)
    const change=async(slug,c=0,b=0)=>{
     const d=await book(slug);if(g!==generation)return
     while(b<d.chapters[c].b.length&&d.chapters[c].b[b][0]!=='p')b++
     if(b>=d.chapters[c].b.length){announce('No text in this chapter');return}
     compare[Math.min(i,compare.length)]=row(d,c,b);show('Compare')
    }
    const x=compare[i]
    const selectors=el('details',null,'rs-selectors');selectors.open=!x||innerWidth>700;selectors.append(el('summary','Change book or chapter'));col.append(selectors)
    selectors.append(select([['','Choose a book'],...all.map(a=>[a.slug,a.title+' · '+a.year])],x?.slug||'',v=>{if(v)change(v);else{compare.splice(i,1);show('Compare')}},'Book '+(i+1)))
    if(!x)continue
    const d=await book(x.slug);if(g!==generation)return
    const ch=d.chapters[x.c],indices=ch.b.flatMap(([t],b)=>t==='p'?[b]:[]),pos=indices.indexOf(x.b)
    selectors.append(select(d.chapters.map((c,n)=>[n,c.t]),x.c,c=>change(x.slug,+c),'Chapter '+(i+1)))
    const bar=el('div',null,'rs-row')
    for(const step of [-1,1]){
     const move=btn(step<0?'← Previous':'Next →',()=>change(x.slug,x.c,indices[pos+step]));move.disabled=indices[pos+step]==null;bar.append(move)
    }
    const other=compare[1-i],shared=other?commonTerms(x.text,other.text):[]
    col.append(bar,card(x,shared,true))
    if(i===1&&shared.length){
     const filters=el('div',null,'ll-terms')
     const paint=selected=>{
      columns.querySelectorAll('blockquote').forEach(q=>markEvidence(q,selected));alignEvidence()
      for(const [j,button] of [...filters.children].entries())button.setAttribute('aria-pressed',String(j===0?selected===shared:selected!==shared&&selected.includes(button.textContent)))
     }
     filters.append(btn('All shared terms',()=>paint(shared)))
     for(const w of shared)filters.append(btn(w,()=>paint([w])))
     columns.before(filters);paint(shared)
    }
   }
  }catch{announce('Book unavailable')}
 }
 async function subjectPage(g){
  const shelf=el('div',null,'rs-shelf'),out=el('div',null,'rs-grid')
  const next=el('div',null,'rs-trail')
  for(const name of subject.near)next.append(btn(name+' →',()=>flow.topic(name)))
  const onwards=()=>panel.append(el('h3','Related topics'),next)
  if(subject.refs.length){
   const actions=el('div',null,'atlas at-actions')
   actions.append(btn('Research map',()=>drawMap(journeys().find(t=>t.subject===subject.name)||{subject:subject.name})),btn('Timeline',timeline))
   panel.append(actions)
  }
  panel.append(shelf)
  if(subject.pdf){
   const a=el('a',subject.pdf.title+' · PDF ↗','rs-pdf')
   a.href=subject.pdf.url;a.target='_blank';a.rel='noopener';shelf.append(a)
  }
  if(!subject.refs.length){
   if(!subject.pdf)panel.append(btn('Add to research queue',()=>announce(request(subject.name)?'Queued':'Storage unavailable')))
   if(!subject.pdf){shelf.remove();panel.append(el('p','No close passage matches in the current collection.'))}
   onwards();return
  }
  const status=el('small','Loading passages…')
  panel.append(status,out)
  try{
   const entries=await books(),unique=[...new Set(subject.refs.map(r=>r[0]))]
   const sources=await Promise.all(unique.map(k=>book(k)))
   if(g!==generation)return
   for(const d of sources){
    const entry=entries.find(a=>a.slug===d.slug)
    const [,c,b,words]=subject.refs.find(r=>r[0]===d.slug)
    const item=el('div'),open=btn('',()=>openFromPage(d.slug,c,b,{subject:subject.name,find:words[0]}))
    open.append(cover(entry),el('b',d.title),el('small',d.author+' · '+d.year))
    const save=btn(flow.favorite(entry)?'Saved ✓':'Save book',()=>{save.textContent=flow.star(entry)?'Saved ✓':'Save book'})
    item.append(open,save);shelf.append(item)
   }
   status.textContent='Further passages'
   let plate=false,lead=true
   for(const [slug,c,b,words,kind] of subject.refs){
    const d=sources.find(a=>a.slug===slug)
    if(d.chapters[c]?.b[b]?.[0]!=='p')continue
    const box=card({...row(d,c,b),topic:subject.name,find:words[0]},words);box.prepend(el('strong',kind))
    if(!plate){
     const chapterImage=d.pics?.find(p=>p.c===c&&p.cap&&p.src&&Math.abs(p.b-b)<=10)
     const chosen=Object.values(flow.artwork).find(a=>a.slug===slug)
     const pic=chapterImage||chosen
     if(pic){
      const figure=el('figure'),img=el('img'),a=el('a')
      a.href='#read/'+slug+'/'+(pic.c+1);a.onclick=e=>{e.preventDefault();openFromPage(slug,pic.c,Math.max(0,pic.b),{subject:subject.name})}
      img.alt=pic.cap;img.loading='lazy';img.src=window.koPlates?.[pic.src]||pic.src
      img.onerror=()=>figure.remove()
      a.append(img);figure.append(a,el('figcaption',pic.cap+' · '+d.chapters[pic.c].t))
      box.querySelector('blockquote').before(figure);plate=true
     }
    }
    if(lead){lead=false;box.classList.add('rs-lead');shelf.before(box)}else out.append(box)
   }
   if(!out.children.length){out.remove();status.remove()}
   onwards()
  }catch{status.textContent='Passages unavailable.';status.after(btn('Retry',()=>show('Topic')))}
 }
 function projects(){
  const d=desk(),project=d.projects[d.current],bar=el('div',null,'rs-row'),out=el('div',null,'rs-grid')
  const commit=()=>{if(!writeDesk(d))announce('Storage unavailable. Changes could not be saved.')}
  const name=el('input');name.placeholder='Project name';name.maxLength=80;name.setAttribute('aria-label','Project name')
  bar.append(select(d.projects.map((a,i)=>[i,a.name]),d.current,v=>{d.current=+v;commit()},'Current project'),name,btn('New project',()=>{if(!name.value.trim()){name.focus();return}const label=name.value.trim();if(d.projects.some(p=>p.name===label))return announce('Name already in use');d.current=d.projects.push({name:label,items:[]})-1;commit()}),btn('Export text',()=>{
   const a=el('a');a.download=project.name+'.txt';a.href=URL.createObjectURL(new Blob([[project.name,...project.items.map(x=>citation(x)+'\n'+x.note)].join('\n\n')],{type:'text/plain'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  }))
  const manage=el('details',null,'rs-manage'),selectProject=bar.firstChild
  bar.append(btn('Bibliography',()=>{
   const lines=[...new Set(project.items.map(x=>[x.author,x.title,x.year,x.heading,x.page?'p. '+x.page:'',x.scan?scan(x):link(x)].filter(Boolean).join(', ')))].sort()
   if(!lines.length)return announce('No saved sources')
   const a=el('a');a.download=project.name+' – bibliography.txt';a.href=URL.createObjectURL(new Blob([lines.join('\n\n')],{type:'text/plain'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  }))
  manage.append(el('summary','Manage projects'),bar)
  panel.replaceChildren(el('h3','Notebooks'),selectProject,manage,el('small',project.items.length+(project.items.length===1?' passage':' passages')+' · This browser only'),out)
  const maps=el('div',null,'atlas at-actions desk-maps')
  for(const [i,m] of (project.maps||[]).entries()){
   const pin=btn('',()=>drawMap(m)),tile=el('article',null,'desk-tile'),stack=el('div',null,'desk-stack')
   const sources=new Set([...m.steps.map(s=>s.slug),...(m.snapshot?.branches||[]).flatMap(a=>a.children.map(s=>s.slug)),...(bySubject[m.subject]||[]).map(r=>r[0])])
   for(const slug of [...sources].slice(0,3)){
    const entry=flow.entries.find(a=>a.slug===slug)
    if(entry)stack.append(cover(entry,'rr-cover-s'))
   }
   pin.append(stack,el('small','Research map · '+sources.size+' books'),el('b',m.name))
   maps.append(tile);tile.append(pin,btn('Remove map',e=>{if(e.target.textContent==='Remove map'){e.target.textContent='Confirm removal';return}project.maps.splice(i,1);commit()}))
  }
  if(maps.childElementCount)panel.prepend(maps)
  queueView(panel,flow.topic)
  const personal=el('div',null,'rs-personal')
  const collection=flow.personal(),current=collection.find(x=>x.chapter>=0)
  const shelf=el('div',null,'rs-shelf')
  for(const item of collection){
   const line=el('div'),read=btn('',item.open)
   read.append(cover(item.entry),el('b',item.name),el('small',item.by))
   line.append(read,btn(item.saved?'Saved ✓':'Save book',()=>{item.star();projects()}))
   if(item.saved)shelf.append(line)
   if(item.chapter>=0)personal.append(btn(item.name+' · '+item.entry.chapters[item.chapter],item.open))
  }
  if(personal.children.length)panel.prepend(el('h3','Reading history'),personal)
  if(shelf.children.length)panel.prepend(el('h3','Saved books'),shelf)
  if(current){
   const resume=btn('',current.open);resume.className='rs-resume'
   const copy=el('span')
   copy.append(el('small','Continue reading'),el('b',current.name),el('span',current.entry.chapters[current.chapter]),el('em','Resume →'))
   resume.append(cover(current.entry),copy);panel.prepend(resume)
  }
  const recent=el('div',null,'desk-recent')
  for(const {q,subject} of (project.queries||(!d.current?recentQueries():[])).slice(0,10))recent.append(btn(q,()=>{
   newView('Explore','Projects')
   queryBox(panel,q,openFromPage,{subject,back:()=>show('Projects')})
  }))
  if(recent.childElementCount)panel.prepend(el('h3','Recent searches'),recent)
  const trips=journeys().filter(t=>t.project?t.project===project.name:!d.current)
  if(trips.length){
   const history=el('section',null,'rs-journeys')
   history.append(el('h3','Reading trails'))
   for(const {id,subject,steps} of trips){
    const group=el('details')
    group.append(el('summary',(subject||steps[0].title)+' · '+steps.length+(steps.length===1?' book':' books')))
    group.append(btn('Research map',()=>drawMap({subject,steps,id})))
    if(subject)group.append(btn(subject+' ↗',()=>flow.topic(subject)))
    for(const step of steps){
     const open=btn('',()=>openFromPage(step.slug,step.c,step.b,{tripId:id,subject,find:step.find,seen:steps.map(x=>x.slug)}))
     open.append(el('b',step.title),el('small',step.heading+(step.find?' · “'+step.find+'”':'')))
     group.append(open)
    }
    history.append(group)
   }
   const clear=btn('Clear trails',()=>{if(clear.textContent==='Clear trails'){clear.textContent='Confirm removal';return}forgetTrips(trips.map(t=>t.id));history.remove();document.dispatchEvent(new Event('btr:research'))})
   history.append(clear)
   const resume=panel.querySelector('.rs-resume')
   if(resume)resume.after(history);else panel.prepend(history)
  }
  const deskSide=el('aside',null,'desk-side'),deskMain=el('section',null,'desk-main'),deskLayout=el('div',null,'desk-layout')
  const recentNodes=[...panel.children]
  for(const node of recentNodes){
   if(node.classList.contains('rs-resume')||node===maps||node===shelf||node===out||node===selectProject||node===manage||node.tagName==='SMALL'||['Saved books','Notebooks'].includes(node.textContent))deskMain.append(node)
   else deskSide.append(node)
  }
  if(!project.items.length){
   const empty=el('div',null,'dd-empty')
   empty.append(el('b','Collect favorite passages'),el('p','Search for a word, then tap Save under a passage to keep it here.'),btn('Find a passage',()=>jump(2)))
   out.append(empty)
  }
  deskLayout.append(deskSide,deskMain);panel.replaceChildren(deskLayout)
  const overview=el('section',null,'ll-overview')
  const count=new Set([...(project.maps||[]).flatMap(m=>[...m.steps.map(x=>x.slug),...(bySubject[m.subject]||[]).map(a=>a[0]),...(m.snapshot?.branches||[]).flatMap(a=>a.children.map(x=>x.slug))]),...trips.flatMap(t=>t.steps.map(s=>s.slug)),...project.items.map(x=>x.slug)])
  const pics=project.items.filter(x=>x.picture).length
  const tally=(n,unit)=>n+' '+unit+(n===1?'':'s')
  overview.append(el('small','Notebook'),selectProject,manage,el('span',[tally(count.size,'book'),tally(project.items.length-pics,'passage'),tally(pics,'illustration'),tally((project.maps||[]).length,'map'),(project.queries||[]).length===1?'1 search':(project.queries||[]).length+' searches'].join(' · ')))
  panel.prepend(overview)
  if(!current&&!shelf.children.length&&!project.items.length&&!maps.children.length){
   const start=el('div',null,'dd-start')
   start.append(el('h3','Where would you like to start?'),tiles([
    ['Explore','Pick a subject',flow.home,'tree'],
    ['Library','Open a book',()=>jump(1),'book'],
    ['Search','Find a passage',()=>jump(2),'search']
   ]))
   panel.prepend(start)
  }
  if(!shelf.children.length&&!maps.children.length&&!trips.length&&!personal.children.length&&!recent.children.length)deskLayout.classList.add('dd-new')
  if(!current&&collection.length)deskSide.prepend(btn('Explore the tree',flow.home))
  for(const title of deskMain.querySelectorAll('h3'))if(title.textContent==='Notebooks')title.textContent='Saved passages'
  project.items.forEach((x,i)=>{
   const box=card(x),note=el('textarea');note.value=x.note;note.placeholder='Private note';note.setAttribute('aria-label','Note on '+x.title)
   note.oninput=()=>{x.note=note.value;try{localStorage.setItem('btr-research-v1',JSON.stringify(d))}catch{announce('Note could not be stored')}}
   const drop=btn('Remove',()=>{if(drop.textContent==='Remove'){drop.textContent='Confirm removal';return}project.items.splice(i,1);commit()})
   if(x.picture){
    const img=el('img');img.loading='lazy';img.alt=x.text;img.src=window.koPlates?.[x.picture]||x.picture;img.style.maxWidth='100%';box.prepend(img)
   }
   box.append(note,drop);out.append(box)
  })
 }
 addEventListener('storage',e=>{if(e.key==='btr-research-v1'&&mode==='Projects')projects()})
 document.addEventListener('btr:research',()=>{if(mode==='Projects'&&!panel.querySelector('.at-map'))projects()})
 document.addEventListener('btr:projects',flow.projects)
 return {root,show,drawMap,topic(t){subject=t;connections=null;show('Topic')},search(){connections=null;show('Search');if(!matchMedia('(pointer:coarse)').matches)input.focus({preventScroll:true})}}
}
