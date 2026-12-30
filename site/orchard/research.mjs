import {cover} from '../reading-ui.mjs'
import {books,book,pageAt,searchBook} from '../reading-data.mjs'
import {openFromPage} from '../reader.mjs'
import {desk,writeDesk,reference,saveRef,link,cite} from '../research-store.mjs'
const el=(tag,text,cls)=>Object.assign(document.createElement(tag),{textContent:text??'',className:cls||''})
const btn=(text,onclick)=>Object.assign(el('button',text),{type:'button',onclick})
const pause=()=>new Promise(done=>setTimeout(done,0))
const terms=s=>s.toLowerCase().match(/[\p{L}]{5,}/gu)||[]
const row=(d,c,b)=>reference(d,c,b,d.chapters[c].b[b][1],pageAt(d.chapters[c],b))
const key=x=>[x.slug,x.c,x.b].join('/')
const scan=x=>'https://archive.org/details/'+encodeURIComponent(x.scan)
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
 catalog.before(root)
 let subject,previous='Search'
 const trail=el('div',null,'rs-trail')
 root.append(trail)
 const header=el('div',null,'rs-row'),tabs=el('div',null,'rs-tabs'),panel=el('div'),message=el('div',null,'rs-message')
 message.setAttribute('role','status');header.append(el('h2','Research'),tabs);root.append(header,panel,message)
 let timer,searching=false,mode='Search',generation=0,compare=[],hits=[],last='',filter='',sample=[],lastTopic='',connections=null,missing=0
 const input=el('input');input.type='search';input.placeholder='Search inside 24 books · “exact phrase”';input.setAttribute('aria-label','Full text search')
 const field=el('form',null,'rs-row'),submit=el('button','Search');field.append(input,submit)
 const results=el('div')
 const announce=text=>{message.textContent=text;clearTimeout(timer);timer=setTimeout(()=>message.textContent='',3500)}
 const top=()=>root.scrollIntoView({block:'start'})
 const actions=['Search','Discover','Compare','Projects']
 function updateTabs(){
  header.querySelector('h2').textContent=mode==='Topic'?subject.name:mode==='Projects'?'My library':connections&&mode==='Search'?'Connections':mode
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
  mode=name;const g=++generation;updateTabs();panel.replaceChildren()
  trail.replaceChildren()
  if(name==='Topic'){
   trail.append(btn('← '+subject.subject,subject.back),btn('On the shelf ↗',subject.shelf))
   subjectPage(g)
  }else if(name==='Compare'){
   trail.append(btn('← '+(previous==='Topic'?subject.name:previous),()=>{show(previous);top()}),btn('Clear comparison',()=>{compare=[];show(previous);top()}))
  }else if(name==='Discover')trail.append(btn('← Tree',flow.home))
  if(mode==='Search'){panel.append(field,results);if(searching){field.requestSubmit();return}if(connections){connect(connections);return}if(last&&!connections)renderHits();if(!last&&!connections)results.replaceChildren(el('small','567 chapters · Quotation marks match a phrase. PDFs are excluded.'))}
  if(mode==='Discover')discover(g)
  if(mode==='Compare')comparison(g)
  if(mode==='Projects')projects()
 }
 function tools(x,words=[],full=false){
  const bar=el('div',null,'rs-tools')
  bar.append(btn('Read',()=>openFromPage(x.slug,x.c,x.b,{find:words[0]||''})))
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
  return bar
 }
 function card(x,words=[],full=false){
  const box=el('article',null,'rs-card')
  box.append(el('small',[x.author,x.year].filter(Boolean).join(' · ')),el('h3',x.title),el('small','Ch. '+(x.c+1)+' · Block '+(x.b+1)+(x.page?' · p. '+x.page:'')+' · '+x.heading))
  const q=passage(x,words);box.append(q)
  if(!full&&x.text.length>620){
   const at=Math.max(0,x.text.toLowerCase().indexOf((words[0]||'').toLowerCase()))
   const first=Math.max(0,at-180),end=first+540
   const short=passage({text:(first?'…':'')+x.text.slice(first,end)+(end<x.text.length?'…':'')},words)
   q.replaceWith(short)
   const more=btn('Full paragraph',()=>{short.replaceWith(q);more.remove()})
   box.append(more)
  }
  box.append(tools(x,words,full))
  return box
 }
 field.onsubmit=async e=>{
  e.preventDefault()
  const q=input.value.trim().replace(/[“”]/g,'"')
  if(q.replaceAll('"','').length<2){announce('Enter at least two letters');return}
  const g=++generation;searching=true;last=q;filter='';hits=[];connections=null;missing=0;updateTabs()
  const status=el('p','Searching…');results.replaceChildren(status)
  try{
   const entries=await books()
   for(const [i,a] of entries.entries()){
    if(g!==generation)return
    try{
     const d=await book(a.slug)
     const found=searchBook(d,q,Infinity)
     if(g!==generation)return
     if(found.length)hits.push({d,found})
    }catch{missing++}
    status.textContent=(i+1)+' / '+entries.length+' books';await pause()
   }
   if(g===generation){searching=false;renderHits()}
  }catch{searching=false;status.textContent='Index unavailable. Retry search.'}
 }
 function renderHits(){
  const words=last.startsWith('"')?[last.replaceAll('"','')]:last.split(/\s+/).filter(w=>w.length>1)
  const summary=el('div',null,'rs-row'),out=el('div',null,'rs-grid')
  const groups=hits.filter(a=>!filter||a.d.slug===filter)
  const count=groups.reduce((n,a)=>n+a.found.length,0)
  summary.append(el('small',count+' matching paragraphs · '+groups.length+' books'+(missing?' · '+missing+' unavailable':'')+' · '+last))
  if(hits.length)summary.append(select([['','All books'],...hits.map(({d,found})=>[d.slug,d.title+' ('+found.length+')'])],filter,v=>{filter=v;renderHits()},'Filter by book'))
  results.replaceChildren(summary,out)
  let i=0,j=0,n=0
  const next=btn('More passages',()=>{
   for(let stop=Math.min(count,n+8);n<stop;){
    const {d,found}=groups[j],hit=found[i]
    if(hit){out.append(card(row(d,hit.c,hit.b),words));n++}
    if(++j===groups.length){i++;j=0}
   }
   next.hidden=n===count
  })
  results.append(next);next.click()
 }
 // Local paragraph TF-IDF. Keep only document frequencies, then rank one match per other volume.
 let df=null,total=0
 async function connect(x){
  const origin=mode;trail.replaceChildren();searching=false;mode='Search';updateTabs();const g=++generation
  const out=el('div',null,'rs-grid'),status=el('p','Comparing passages…')
  const back=btn('← Back',()=>{connections=null;results.replaceChildren();if(last)renderHits();show(origin)})

  connections=x;updateTabs();panel.replaceChildren(field,results);results.replaceChildren(back,status,out);top()
  try{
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
    if(d.slug===x.slug)continue
    let high=0,winner
    d.chapters.forEach((ch,c)=>ch.b.forEach(([t,s],b)=>{
     if(t!=='p'||s.length<70)return
     const shared=[...new Set(terms(s).filter(w=>model.has(w)))]
     if(!shared.length||(shared.length===1&&df.get(shared[0])>total*.002))return
     const score=shared.reduce((n,w)=>n+model.get(w),0)/Math.pow(160+s.length,.28)
     if(score>high){high=score;winner={score,x:row(d,c,b),shared}}
    }))
    if(winner)best.push(winner);await pause()
   }
   if(g!==generation)return
   status.textContent='Shared terms · '+best.length+' other books'
   out.append(card(x,ranked.map(a=>a[0])))
   for(const hit of best.sort((a,b)=>b.score-a.score)){
    const box=card(hit.x,hit.shared);box.prepend(el('strong',hit.shared.join(' · ')));out.append(box)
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
     const otherCentury=picked.length===1?list.filter(a=>!areas.has(a.area)&&(Number(a.year)<=1900)!==(Number(picked[0].year)<=1900)):[]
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
    col.append(select([['','Choose a book'],...all.map(a=>[a.slug,a.title+' · '+a.year])],x?.slug||'',v=>{if(v)change(v);else{compare.splice(i,1);show('Compare')}},'Book '+(i+1)))
    if(!x)continue
    const d=await book(x.slug);if(g!==generation)return
    const ch=d.chapters[x.c],indices=ch.b.flatMap(([t],b)=>t==='p'?[b]:[]),pos=indices.indexOf(x.b)
    col.append(select(d.chapters.map((c,n)=>[n,(n+1)+'. '+c.t]),x.c,c=>change(x.slug,+c),'Chapter '+(i+1)))
    const bar=el('div',null,'rs-row')
    for(const step of [-1,1]){
     const move=btn(step<0?'← Previous':'Next →',()=>change(x.slug,x.c,indices[pos+step]));move.disabled=indices[pos+step]==null;bar.append(move)
    }
    col.append(bar,card(x,[],true))
   }
  }catch{announce('Book unavailable')}
 }
 async function subjectPage(g){
  const shelf=el('div',null,'rs-shelf'),out=el('div',null,'rs-grid')
  panel.append(shelf)
  if(subject.pdf){
   const a=el('a',subject.pdf.title+' · PDF ↗','rs-pdf')
   a.href=subject.pdf.url;a.target='_blank';a.rel='noopener';shelf.append(a)
  }
  if(!subject.refs.length)return
  const status=el('small','Loading passages…')
  panel.append(status,out)
  try{
   const entries=await books(),unique=[...new Set(subject.refs.map(r=>r[0]))]
   const sources=await Promise.all(unique.map(k=>book(k)))
   if(g!==generation)return
   for(const d of sources){
    const entry=entries.find(a=>a.slug===d.slug)
    const item=el('div'),open=btn('',()=>openFromPage(d.slug))
    open.append(cover({...entry,cover:null}),el('b',d.title),el('small',d.author+' · '+d.year))
    const save=btn(flow.favorite(entry)?'Saved ✓':'Save book',()=>{save.textContent=flow.star(entry)?'Saved ✓':'Save book'})
    item.append(open,save);shelf.append(item)
   }
   status.textContent='Related passages · Matched terms highlighted'
   let plate=false
   for(const [slug,c,b,words] of subject.refs){
    const d=sources.find(a=>a.slug===slug)
    if(d.chapters[c]?.b[b]?.[0]!=='p')continue
    const box=card(row(d,c,b),words)
    if(!plate){
     const pic=d.pics?.find(p=>p.c===c&&p.cap&&p.src)
     if(pic){
      const figure=el('figure'),img=el('img'),a=el('a')
      a.href=pic.big||pic.src;a.target='_blank';a.rel='noopener'
      img.alt=pic.cap;img.loading='lazy';img.src=window.koPlates?.[pic.src]||pic.src
      img.onerror=()=>figure.remove()
      a.append(img);figure.append(a,el('figcaption',pic.cap+' · Ch. '+(c+1)))
      box.querySelector('blockquote').before(figure);plate=true
     }
    }
    out.append(box)
   }
  }catch{status.textContent='Passages unavailable.';status.after(btn('Retry',()=>show('Topic')))}
 }
 function projects(){
  const d=desk(),project=d.projects[d.current],bar=el('div',null,'rs-row'),out=el('div',null,'rs-grid')
  const commit=()=>{if(!writeDesk(d))announce('Storage unavailable. Changes could not be saved.')}
  const name=el('input');name.placeholder='Project name';name.maxLength=80;name.setAttribute('aria-label','Project name')
  bar.append(select(d.projects.map((a,i)=>[i,a.name]),d.current,v=>{d.current=+v;commit()},'Current project'),name,btn('New project',()=>{if(!name.value.trim()){name.focus();return}d.current=d.projects.push({name:name.value.trim(),items:[]})-1;commit()}),btn('Export text',()=>{
   const a=el('a');a.download=project.name+'.txt';a.href=URL.createObjectURL(new Blob([[project.name,...project.items.map(x=>citation(x)+'\n'+x.note)].join('\n\n')],{type:'text/plain'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  }))
  panel.replaceChildren(bar,el('small',project.items.length+' saved · This browser only · Save a passage or select text in a book and choose Project.'),out)
  const personal=el('div',null,'rs-personal')
  for(const item of flow.personal()){
   const line=el('div')
   line.append(btn((item.chapter>=0?'Resume · Ch. '+(item.chapter+1)+'  —  ':'')+item.name,item.open),btn(item.saved?'Saved ✓':'Save book',()=>{item.star();projects()}))
   personal.append(line)
  }
  if(!personal.children.length)personal.append(el('small','Saved books and reading history appear here.'))
  panel.prepend(personal,el('h3','Projects'))
  project.items.forEach((x,i)=>{
   const box=card(x),note=el('textarea');note.value=x.note;note.placeholder='Private note';note.setAttribute('aria-label','Note on '+x.title)
   note.oninput=()=>{x.note=note.value;try{localStorage.setItem('btr-research-v1',JSON.stringify(d))}catch{announce('Note could not be stored')}}
   const drop=btn('Remove',()=>{if(drop.textContent==='Remove'){drop.textContent='Confirm removal';return}project.items.splice(i,1);commit()})
   box.append(note,drop);out.append(box)
  })
 }
 addEventListener('storage',e=>{if(e.key==='btr-research-v1'&&mode==='Projects')projects()})
 document.addEventListener('btr:research',()=>{if(mode==='Projects')projects()})
 document.addEventListener('btr:projects',flow.projects)
 return {root,show,topic(t){subject=t;connections=null;show('Topic')},search(){connections=null;show('Search');input.focus({preventScroll:true})}}
}
