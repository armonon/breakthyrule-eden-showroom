import {branches} from './branches.mjs'
import {desk} from '../research-store.mjs'
import {book,books,pageAt} from '../reading-data.mjs'
import {cover} from '../reading-ui.mjs'
import {bySubject} from './paths.mjs'
import {proper,pattern} from './lexicon.mjs'
import {element as el,action as button,excerpt,entities,concordance} from './atlas.mjs'

const keyFor=(subject,steps)=>{
 const d=desk()
 return 'btr-map:'+(d.current?d.projects[d.current].name+'/':'')+(subject||steps[0]?.slug||'reading')
}
export function mapState(subject,steps){
 try{return JSON.parse(localStorage.getItem(keyFor(subject,steps)))||{}}catch{return {}}
}
export function network(host,{subject,steps=[],open,search,near=[],topic,save,current,back,snapshot}){
 const shell=el('section',null,'atlas at-map'),bar=el('div',null,'net-bar'),layout=el('div',null,'net-layout')
 const heading=subject||steps[0]?.title||'Reading trail'
 const state={branches:[],zoom:1,...mapState(subject,steps),full:false,...snapshot}
 const storage=keyFor(subject,steps)
 const persist=()=>{try{localStorage.setItem(storage,JSON.stringify({...state,full:false}))}catch{}}
 const viewport=el('div',null,'net-window'),plane=el('div',null,'net-plane'),detail=el('aside',null,'net-detail')
 viewport.tabIndex=0;viewport.setAttribute('aria-label','Research map · drag to move')
 const rows=steps.map(x=>({...x,read:x.read!==false})),seen=new Set(rows.map(x=>x.slug))
 for(const [slug,c,b,,find] of bySubject[subject]||[]){
  if(!seen.has(slug)){rows.push({slug,c,b,find});seen.add(slug)}
 }
 const base=rows.length
 const id=x=>[x.slug,x.c,x.b].join('/')
 const seenIds=new Set(rows.map(id))
 for(const branch of state.branches)for(const x of branch.children){
  if(!seenIds.has(id(x))){rows.push(x);seenIds.add(id(x));seen.add(x.slug)}
 }
 for(const row of rows)if(state.visited?.includes(id(row)))row.read=true
 const total=rows.length,count=total
 const rebuild=()=>{
  persist()
  network(host,{subject,steps,open,search,near,topic,save,back,snapshot:{...state,x:null,y:null}})
 }
 if(back)bar.append(button('← Back',back))
 bar.append(el('strong',heading))
 if(save)bar.append(button('Pin map',e=>{persist();e.currentTarget.textContent=save()}))
 const full=button('Expand view',()=>{state.full=!state.full;rebuild()})
 if(host.closest('.rdr-drawer'))state.full=false
 else{
  full.textContent=state.full?'Exit map':'Full screen'
  shell.classList.toggle('ll-full',!!state.full)
  bar.append(full)
 }
 bar.append(el('small',new Set(rows.map(x=>x.slug)).size+' books'))
 if(state.branches.length)bar.append(button('Undo branch',()=>{
  const last=state.branches.pop();state.key=last.parent;state.term=last.name;rebuild()
 }))
 shell.onkeydown=e=>{
  if(e.key==='Escape'&&state.full){e.stopPropagation();full.click()}
 }
 const tools=el('div',null,'net-tools')
 const collapse=button('Map only',()=>{
  detail.hidden=!detail.hidden
  collapse.textContent=detail.hidden?'Source':'Map only'
  scale(zoom,true)
 })
 if(state.full||host.closest('.rdr-drawer'))bar.append(collapse)
 const control=(label,title,fn)=>{const b=button(label,fn);b.title=title;b.setAttribute('aria-label',title);tools.append(b)}
 const legend=el('div',null,'net-legend')
 legend.append(el('span','Opened'),el('span','Unvisited'))
 const field=el('div',null,'net-field')
 const surface=el('div',null,'net-surface');surface.append(plane);viewport.append(surface);field.append(viewport,tools,legend);layout.append(field,detail);shell.append(bar,layout);host.replaceChildren(shell)
 if(total>4){
  branches({rows,shell,bar,layout,heading,state,id,persist,rebuild,open,subject,search,current}).catch(()=>{layout.textContent='Map unavailable'})
  return
 }
 const W=Math.max(530,Math.min(870,viewport.clientWidth)),H=Math.max(458,Math.ceil(count/4)*346+158,state.branches.length*136+340),cx=W/2,cy=H/2
 plane.style.width=W+'px';plane.style.height=H+'px'
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('aria-hidden','true');plane.append(svg)
 const center=button(heading.length>35?heading.slice(0,32)+'…':heading,()=>{state.term='';show(active)})
 center.title=heading;center.className='net-root';plane.append(center)
 const compact=viewport.clientWidth<520
 let zoom=Number(state.zoom)||1
 const fit=()=>Math.max(.045,Math.min(1,viewport.clientWidth/W,viewport.clientHeight/H))
 function scale(v,reset=false){
  zoom=Math.max(.045,Math.min(1.8,v))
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
 const initialKey=current?null:state.key
 const byId=new Map()
 const slots=i=>Math.floor(i/2)%2===0?-1:1
 let active=Math.max(0,rows.findIndex(x=>initialKey?id(x)===initialKey:x.slug===(current||state.slug)))
 const populate=async()=>{
  const list=await books()
  for(const [i,x] of rows.entries()){
   const entry=list.find(a=>a.slug===x.slug)
   const side=i%2?1:-1
   const y=cy+(count<=2?side*36:slots(i)*(90+Math.floor(i/4)*171))
   const px=cx+side*(W*(.336-.023*Math.cos(i*2.14)))
   const path=document.createElementNS(svg.namespaceURI,'path')
   path.setAttribute('d','M'+cx+' '+cy+' C'+(cx+side*W*.21)+' '+(cy+side*23)+' '+(px-side*W*.21)+' '+(y-25*side)+' '+px+' '+y)
   path.setAttribute('class',x.read?'visited':'');if(i<base)svg.append(path)
   const btn=button('',()=>show(i));btn.className='at-volume net-book';btn.style.left=px+'px';btn.style.top=y+'px'
   const title=entry?.title||x.title||x.slug
   btn.setAttribute('aria-label',[title,x.via||x.find].filter(Boolean).join(' · '));btn.title=title;btn.dataset.read=x.read?'yes':'no'
   if(entry)btn.append(cover(entry,'rr-cover-s'))
   btn.append(el('span',title),el('small',entry?.year))
   plane.append(btn)
   nodes.push({btn,path,x,px,y});byId.set(id(x),nodes.at(-1))
  }
  scale(state.x!=null?zoom:Math.max(compact ? .65 : .81,fit()),true)
  if(state.x!=null){viewport.scrollLeft=state.x;viewport.scrollTop=state.y}
  viewport.onscroll=()=>{state.x=viewport.scrollLeft;state.y=viewport.scrollTop;persist()}
  show(active,true);if(state.x==null&&count>4){viewport.scrollTop=nodes[active].y*zoom-viewport.clientHeight/2;viewport.scrollLeft=nodes[active].px*zoom-viewport.clientWidth/2}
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
  const selected=[]
  for(const {name,parent,children} of state.branches){
   let group=selected.find(a=>a.term===name)
   if(!group){
    group={term:name,links:new Set(related.get(name.toLowerCase())?.links)}
    selected.push(group)
   }
   for(const key of [parent,...children.map(id)])if(byId.has(key))group.links.add(byId.get(key))
  }
  for(const group of [...related.values()].sort((a,b)=>b.links.size-a.links.size||a.term.localeCompare(b.term))){
   if(selected.length>=Math.min(8,Math.floor((H-210)/94)))break
   if(!heading.toLowerCase().includes(group.term.toLowerCase())&&!selected.some(x=>x.term===group.term)&&(group.links.size>1||selected.length<1))selected.push(group)
  }
  selected.forEach(({term,links},j)=>{
   const ty=cy+(j%2?1:-1)*(134+Math.floor(j/2)*94)
   const btn=button(term,()=>{
    const chosen=links.has(nodes[active])?active:nodes.indexOf([...links][0])
    state.term=term;show(chosen,true)
    detail.scrollTop=0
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
  if(detail.hidden){detail.hidden=false;collapse.textContent='Map only';scale(zoom,true)}
  const {x}=nodes[i]
  if(!initial)state.term=x.via||''
  state.slug=x.slug;state.key=id(x);persist()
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
   if(x.terms)label.append(el('small','Related wording'))
   const step=delta=>show((i+delta+count)%count)
   label.append(el('small',(x.read?'Opened':'Unvisited')+' · '+(i+1)+' / '+total),button('←',()=>step(-1)),button('→',()=>step(1)))
   const read=button('Read passage ↗',()=>{
    x.read=true;state.visited=[...new Set([...(state.visited||[]),id(x)])];state.full=false;shell.classList.remove('ll-full');persist()
    open(x.slug,x.c,x.b,{find:state.term&&pattern(state.term).exec(text)?.[0]||x.find,subject,via:state.term||x.via,seen:rows.filter(s=>s.read).map(s=>s.slug)})
   })
   read.className='net-read'
   const terms=el('div',null,'net-tags'),grow=el('div',null,'net-evidence')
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
    grow.replaceChildren();evidence.replaceChildren()
    if(!name)return
    const expand=button('+ Branch · '+name,async()=>{
     expand.disabled=true;expand.textContent='Searching…'
     const alive=()=>expand.isConnected&&state.term===name&&active===i
     try{
      const {hits}=await concordance(name,alive,text)
      if(!alive())return
      const candidates=hits.filter(a=>a.d.slug!==x.slug&&!a.found[0].conflict).map(({d,found})=>({
       slug:d.slug,title:d.title,c:found[0].c,b:found[0].b,find:found[0].find,read:false,via:name
      }))
      const children=candidates.filter(a=>!seenIds.has(id(a))).sort((a,b)=>Number(seen.has(a.slug))-Number(seen.has(b.slug))).slice(0,4)
      if(!children.length){expand.textContent='No more books · '+name;return}
      state.branches.push({name,parent:id(x),children})
      state.expanded=['“'+name+'”',...(state.expanded||[])];state.key=id(children[0]);state.slug=children[0].slug;state.term=name;state.zoom=Math.max(.7,zoom)
      rebuild()
     }catch{expand.disabled=false;expand.textContent='Retry branch'}
    })
    expand.className='ll-branch'
    grow.append(expand);evidence.append(button('All passages ↗',()=>search(name,text)))
    for(const node of nodes){
     node.path.classList.remove('shared')
     if(node.x===x)continue
     book(node.x.slug).then(other=>{
      if(active!==i||state.term!==name)return
      const t=other.chapters[node.x.c]?.b[node.x.b]?.[1]
      if(typeof t!=='string'||!re.test(t))return
      node.path.classList.add('shared')
      const hit=button('',()=>show(nodes.indexOf(node)))
      hit.append(el('small',[other.title,other.year,pageAt(other.chapters[node.x.c],node.x.b)?'p. '+pageAt(other.chapters[node.x.c],node.x.b):''].filter(Boolean).join(' · ')),el('span',excerpt(t,re.exec(t)[0],116)));evidence.append(hit)
     }).catch(()=>{})
    }
   }
   for(const name of all)terms.append(button(name,()=>explain(name)))
   detail.replaceChildren(label,el('h3',d.title),el('small',[d.author,d.year,pg?'p. '+pg:''].filter(Boolean).join(' · ')),quote,read,grow,terms,evidence)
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
