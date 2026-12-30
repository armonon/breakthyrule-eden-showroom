import {book,books,pageAt} from '../reading-data.mjs'
import {cover} from '../reading-ui.mjs'
import {bySubject} from './paths.mjs'
import {proper,pattern} from './lexicon.mjs'
import {element as el,action as button,excerpt,entities} from './atlas.mjs'

const keyFor=(subject,steps)=>'btr-map:'+ (subject||steps[0]?.slug||'reading')
export function mapState(subject,steps){
 try{return JSON.parse(localStorage.getItem(keyFor(subject,steps)))||{}}catch{return {}}
}
export function network(host,{subject,steps=[],open,search,near=[],topic,save,current,back,snapshot}){
 const shell=el('section',null,'atlas at-map'),bar=el('div',null,'net-bar'),layout=el('div',null,'net-layout')
 const heading=subject||steps[0]?.title||'Reading trail'
 const state={zoom:1,...mapState(subject,steps),...snapshot}
 const persist=()=>{try{localStorage.setItem(keyFor(subject,steps),JSON.stringify(state))}catch{}}
 const viewport=el('div',null,'net-window'),plane=el('div',null,'net-plane'),detail=el('aside',null,'net-detail')
 viewport.tabIndex=0;viewport.setAttribute('aria-label','Research map · drag to move')
 const rows=steps.map(x=>({...x,read:x.read!==false})),seen=new Set(rows.map(x=>x.slug))
 for(const [slug,c,b,,find] of bySubject[subject]||[]){
  if(!seen.has(slug)){rows.push({slug,c,b,find});seen.add(slug)}
 }
 const allRows=rows.slice(),total=rows.length
 const size=host.clientWidth<740?4:6
 const focus=Math.max(0,rows.findIndex(n=>n.slug===(current||state.slug)))
 const offset=Math.floor(focus/size)*size
 rows.splice(0,rows.length,...allRows.slice(offset,offset+size))
 const count=rows.length
 function moveTo(k){
  const next=allRows[(k+total)%total]
  network(host,{subject,steps,open,search,near,topic,save,current:next.slug,back,snapshot:{slug:next.slug,term:'',x:null,y:null}})
 }
 if(back)bar.append(button('← Back',back))
 bar.append(el('strong',heading))
 if(save)bar.append(button('Pin map',e=>{persist();e.currentTarget.textContent=save()}))
 if(total>count){
  const pages=el('div',null,'net-pages')
  pages.append(button('‹',()=>moveTo(offset-1)),el('small',(offset+1)+'–'+(offset+count)+' of '+total),button('›',()=>moveTo(offset+size)))
  bar.append(pages)
 }
 const tools=el('div',null,'net-tools')
 const control=(label,title,fn)=>{const b=button(label,fn);b.title=title;b.setAttribute('aria-label',title);tools.append(b)}
 const legend=el('div',null,'net-legend')
 legend.append(el('span','Opened'),el('span','Unvisited'))
 const field=el('div',null,'net-field')
 const surface=el('div',null,'net-surface');surface.append(plane);viewport.append(surface);field.append(viewport,tools,legend);layout.append(field,detail);shell.append(bar,layout);host.replaceChildren(shell)
 const W=Math.max(580,Math.min(1050,viewport.clientWidth)),H=Math.max(435,Math.ceil(count/2)*146+84),cx=W/2,cy=H/2
 plane.style.width=W+'px';plane.style.height=H+'px'
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('aria-hidden','true');plane.append(svg)
 const center=button(heading.length>35?heading.slice(0,32)+'…':heading,()=>{state.term='';show(active)})
 center.title=heading;center.className='net-root';plane.append(center)
 const compact=viewport.clientWidth<520
 let zoom=Number(state.zoom)||1
 const fit=()=>Math.max(.25,Math.min(1,viewport.clientWidth/W,viewport.clientHeight/H))
 function scale(v,reset=false){
  zoom=Math.max(.25,Math.min(1.8,v))
  plane.style.transform='scale('+zoom+')'
  const x=Math.max(0,(viewport.clientWidth-W*zoom)/2),y=Math.max(0,(viewport.clientHeight-H*zoom)/2)
  plane.style.left=x+'px';plane.style.top=y+'px'
  surface.style.width=Math.max(viewport.clientWidth,W*zoom)+'px';surface.style.height=Math.max(viewport.clientHeight,H*zoom)+'px'
  if(reset){viewport.scrollLeft=(W*zoom-viewport.clientWidth)/2;viewport.scrollTop=(H*zoom-viewport.clientHeight)/2}
  state.zoom=zoom;persist()
 }
 control('−','Zoom out',()=>scale(zoom/1.22,true));control('Fit','Fit map',()=>scale(fit(),true));control('+','Zoom in',()=>scale(zoom*1.22,true))
 let dragging=null
 viewport.onpointerdown=e=>{
  if(e.target.closest('button')||e.pointerType==='touch')return
  viewport.setPointerCapture(e.pointerId);dragging=[e.clientX+viewport.scrollLeft,e.clientY+viewport.scrollTop]
 }
 viewport.onpointermove=e=>{if(dragging){viewport.scrollLeft=dragging[0]-e.clientX;viewport.scrollTop=dragging[1]-e.clientY}}
 viewport.onlostpointercapture=()=>dragging=null
 const nodes=[]
 let active=Math.max(0,rows.findIndex(x=>x.slug===(current||state.slug)))
 const populate=async()=>{
  const list=await books()
  for(const [i,x] of rows.entries()){
   const entry=list.find(a=>a.slug===x.slug)
   const side=i%2?1:-1,n=side<0?Math.ceil(count/2):Math.floor(count/2)
   const v=(Math.floor(i/2)-(n-1)/2),y=cy+v*Math.min(161,(H-126)/Math.max(1,n-1))+(n===1&&count===2?side*38:0)
   const px=cx+side*(W*(.34-.043*Math.cos(i*2.14)))
   const path=document.createElementNS(svg.namespaceURI,'path')
   path.setAttribute('d','M'+cx+' '+cy+' C'+(cx+side*W*.21)+' '+(cy+side*23)+' '+(px-side*W*.21)+' '+(y-25*side)+' '+px+' '+y)
   path.setAttribute('class',x.read?'visited':'');svg.append(path)
   const btn=button('',()=>show(i));btn.className='at-volume net-book';btn.style.left=px+'px';btn.style.top=y+'px'
   const title=entry?.title||x.title||x.slug
   btn.setAttribute('aria-label',title);btn.title=title;btn.dataset.read=x.read?'yes':'no'
   if(entry)btn.append(cover(entry,'rr-cover-s'))
   btn.append(el('span',title),el('small',entry?.year))
   plane.append(btn)
   nodes.push({btn,path,x,px,y})
  }
  scale(state.x!=null?zoom:compact?Math.max(.50,fit()):Math.max(.66,fit()),true)
  if(state.x!=null){viewport.scrollLeft=state.x;viewport.scrollTop=state.y}
  viewport.onscroll=()=>{state.x=viewport.scrollLeft;state.y=viewport.scrollTop;persist()}
  show(active,true)
  const related=new Map()
  await Promise.all(nodes.map(async node=>{
   const {slug,c,b,find}=node.x
   const d=await book(slug).catch(()=>null),text=d?.chapters[c]?.b[b]?.[1]
   if(typeof text!=='string')return
   for(const term of [...entities(text).map(x=>x.name),...proper(text),find]){
    if(!term||term.length>23||!pattern(term).test(text))continue
    const id=term.toLowerCase()
    if(!related.has(id))related.set(id,{term,links:new Set()})
    related.get(id).links.add(node)
   }
  }))
  if(!shell.isConnected)return
  const selected=[...related.values()].filter(a=>!heading.toLowerCase().includes(a.term.toLowerCase())).sort((a,b)=>b.links.size-a.links.size||a.term.localeCompare(b.term)).slice(0,2)
  selected.forEach(({term,links},j)=>{
   const ty=cy+(j?1:-1)*Math.min(H/2-53,180)
   const btn=button(term,()=>{
    const chosen=links.has(nodes[active])?active:nodes.indexOf([...links][0])
    state.term=term;show(chosen,true)
    if(compact)detail.scrollIntoView({block:'nearest'})
   })
   btn.className='at-term net-term';btn.style.left=cx+'px';btn.style.top=ty+'px'
   plane.append(btn)
   for(const {px,y} of links){
    const line=document.createElementNS(svg.namespaceURI,'path')
    line.setAttribute('d','M'+cx+' '+ty+' Q'+px+' '+ty+' '+px+' '+y)
    line.setAttribute('class','term-link');line.dataset.term=term;svg.prepend(line)
   }
  })
  highlight()
 }
 function highlight(){
  for(const chip of plane.querySelectorAll('.net-term'))chip.setAttribute('aria-pressed',String(chip.textContent===state.term))
  for(const edge of svg.querySelectorAll('.term-link'))edge.classList.toggle('active',edge.dataset.term===state.term)

 }
 function show(i,initial=false){
  if(!nodes[i])return
  active=i
  const {x}=nodes[i]
  if(!initial)state.term=''
  state.slug=x.slug;persist()
  if(!initial){
   viewport.scrollTop=Math.max(0,nodes[i].y*zoom-viewport.clientHeight/2)
   viewport.scrollLeft=Math.max(0,nodes[i].px*zoom-viewport.clientWidth/2)
  }
  nodes.forEach(({btn,path},k)=>{btn.setAttribute('aria-pressed',String(i===k));path.classList.toggle('active',i===k)})
  detail.replaceChildren(el('small','Loading source…'))
  book(x.slug).then(d=>{
   if(active!==i||!detail.isConnected)return
   const ch=d.chapters[x.c],text=typeof ch?.b[x.b]?.[1]==='string'?ch.b[x.b][1]:''
   const pg=ch?pageAt(ch,x.b):''
   const label=el('div',null,'net-meta')
   const step=delta=>{if(i+delta<0||i+delta>=count){moveTo(offset+i+delta);return}const k=i+delta;show(k);nodes[k].btn.scrollIntoView({block:'nearest',inline:'nearest'})}
   label.append(el('small',(x.read?'Opened':'Unvisited')+' · '+(offset+i+1)+' / '+total),button('←',()=>step(-1)),button('→',()=>step(1)))
   const read=button('Read passage ↗',()=>{persist();open(x.slug,x.c,x.b,{find:x.find,subject,seen:steps.filter(s=>s.read!==false).map(s=>s.slug)})})
   read.className='net-read'
   const terms=el('div',null,'net-tags')
   const quote=el('blockquote')
   const all=[...new Set([x.find,...entities(text).map(a=>a.name),...proper(text)].filter(t=>t&&pattern(t).test(text)))].slice(0,9)
   if(state.term&&pattern(state.term).test(text)&&!all.includes(state.term))all.unshift(state.term)
   const evidence=el('div',null,'net-evidence')
   function explain(name){
    state.term=name;persist();highlight()
    for(const a of terms.children)a.setAttribute('aria-pressed',String(a.textContent===name))
    const re=name?pattern(name):null,actual=re?.exec(text)?.[0]||'',s=excerpt(text,actual,220),m=re?.exec(s)
    if(m)quote.replaceChildren(s.slice(0,m.index),el('mark',m[0]),s.slice(m.index+m[0].length))
    else quote.textContent=s
    evidence.replaceChildren()
    if(!name)return
    evidence.append(button('Explore “'+name+'” →',()=>search(name,text)))
    for(const node of nodes){
     node.path.classList.remove('shared')
     if(node.x===x)continue
     book(node.x.slug).then(other=>{
      if(active!==i||state.term!==name)return
      const t=other.chapters[node.x.c]?.b[node.x.b]?.[1]
      if(typeof t!=='string'||!re.test(t))return
      node.path.classList.add('shared')
      const hit=button('',()=>show(nodes.indexOf(node)))
      hit.append(el('small',other.title),el('span',excerpt(t,re.exec(t)[0],116)));evidence.append(hit)
     }).catch(()=>{})
    }
   }
   for(const name of all)terms.append(button(name,()=>explain(name)))
   detail.replaceChildren(label,el('h3',d.title),el('small',[d.author,d.year,pg?'p. '+pg:''].filter(Boolean).join(' · ')),quote,read,terms,evidence)
   explain(all.includes(state.term)?state.term:all[0]||'')
   detail.scrollTop=0
  }).catch(()=>{if(active===i)detail.textContent='Source unavailable'})
 }
 if(near.length&&topic){
  const links=el('div',null,'net-related')
  links.append(el('small','Related subjects'))
  for(const name of near)links.append(button(name+' ↗',()=>topic(name)))
  shell.append(links)
 }
 populate().catch(()=>{detail.textContent='Map unavailable'})
}
