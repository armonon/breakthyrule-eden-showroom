import {parallel} from './parallel.mjs'
import {book,books,pageAt} from '../reading-data.mjs'
import {cover} from '../reading-ui.mjs'
import {element as el,action as button,entities,excerpt,concordance} from './atlas.mjs'
import {pattern,proper} from './lexicon.mjs'
import {commonTerms,markEvidence} from './context.mjs'

// Overview → topic → volume → paired passages. Never scale hit targets down to fit.
export async function branches({rows,shell,bar,layout,heading,state,id,persist,rebuild,open,subject,search,current}){
 shell.classList.add('ll-atlas')
 const entries=new Map((await books()).map(e=>[e.slug,e]))
 const source=x=>entries.get(x.slug)||x
 const area=x=>source(x).area||'Other sources'
 const all=new Map(rows.map(x=>[id(x),x]))
 const hidden=new Set(state.hidden||[])
 const left=el('div',null,'ll-canopy'),panel=el('aside',null,'ll-leaf')
 const tools=el('div',null,'ll-controls'),field=el('input'),nodes=el('div',null,'ll-nodes')
 field.type='search';field.placeholder='Title, author, subject';field.setAttribute('aria-label','Filter map sources')
 field.value=state.filter||''
 const groups=button('Branches',()=>{state.group='';state.list=false;field.value='';paint()})
 const list=button('All sources',()=>{state.group='';state.list=true;paint()})
 const reset=button('',()=>{hidden.clear();paint()})
 const full=button('',()=>{state.full=!state.full;resize()})
 function resize(){
  full.textContent=state.full?'Exit full screen':'Full screen'
  shell.classList.toggle('ll-full',!!state.full)
  shell.closest('.rdr-drawer')?.classList.toggle('ll-wide',!!state.full)
 }
 if(shell.closest('.rdr-drawer'))bar.append(full)
 resize()
 const headingNode=el('div',null,'ll-stem')
 headingNode.append(el('small','Research map'),el('h3',heading))
 tools.append(groups,list,field,reset)
 left.append(tools,headingNode,nodes);layout.replaceChildren(left,panel)
 panel.setAttribute('aria-live','polite')
 let selected=current?rows.find(x=>x.slug===current):all.get(state.key)
 if(!selected||hidden.has(id(selected)))selected=rows.find(x=>!hidden.has(id(x)))
 const links=()=>state.branches.map(b=>({label:b.name,items:[all.get(b.parent),...b.children.map(x=>all.get(id(x)))].filter(Boolean)}))
 function paint(){
  state.hidden=[...hidden];state.filter=field.value;persist()
  reset.hidden=!hidden.size;reset.textContent='Restore · '+hidden.size
  list.setAttribute('aria-pressed',String(!!state.list));groups.setAttribute('aria-pressed',String(!state.list))
  nodes.replaceChildren()
  const matches=x=>!hidden.has(id(x))&&field.value.toLowerCase().trim().split(/\s+/).every(t=>[source(x).title,source(x).author,area(x),x.via,x.find].join(' ').toLowerCase().includes(t))
  const filtered=rows.filter(matches)
  const menu=new Map()
  for(const x of filtered){
   const group=area(x)
   if(!menu.has(group))menu.set(group,[])
   menu.get(group).push(x)
  }
  for(const br of links())menu.set('“'+br.label+'”',[...new Set([...(menu.get('“'+br.label+'”')||[]),...br.items.filter(matches)])])
  if(!filtered.length){nodes.append(el('p','No matching sources'));return}
  const volumes=(items,parent)=>{
   for(const x of items){
    const entry=source(x)
    const b=button('',()=>{select(x);if(layout.clientWidth<790)panel.scrollIntoView({block:'nearest'})})
    b.className='ll-volume';b.dataset.ref=id(x);b.setAttribute('aria-pressed',String(x===selected))
    const label=el('span');label.append(el('b',entry.title),el('small',[entry.author,entry.year,x.read?'Opened':'',x.via].filter(Boolean).join(' · ')))
    b.append(cover(entry,'rr-cover-s'),label);parent.append(b)
   }
  }
  if(state.list||field.value){volumes(filtered,nodes);return}
  const names=[...menu.keys()].filter(name=>menu.get(name).length)
  const expanded=names.every(name=>state.expanded?.includes(name))
  nodes.append(button(expanded?'Fold all branches':'Open all branches',()=>{
   state.expanded=expanded?[]:names;persist();paint();nodes.querySelector('button')?.focus({preventScroll:true})
  }))
  for(const [name,items] of [...menu].sort((a,b)=>Number(b[0].startsWith('“'))-Number(a[0].startsWith('“'))||b[1].length-a[1].length)){
   if(!items.length)continue
   const group=el('section'),toggle=button('',()=>{
    state.expanded=group.classList.toggle('open')?[...new Set([...(state.expanded||[]),name])]:(state.expanded||[]).filter(t=>t!==name)
    toggle.setAttribute('aria-expanded',String(group.classList.contains('open')));persist()
   })
   const openNow=state.expanded?.includes(name)
   toggle.className='ll-bough';toggle.setAttribute('aria-expanded',String(!!openNow))
   group.classList.toggle('open',!!openNow)
   const stack=el('span',null,'ll-stack')
   for(const x of items.slice(0,3))stack.append(cover(source(x),'rr-cover-s'))
   toggle.append(stack,el('b',name),el('span',items.length))
   const children=el('div');volumes(items,children)
   group.append(toggle,children);nodes.append(group)
  }
 }
 field.oninput=paint
 let ticket=0
 async function select(x){
  selected=x;const token=++ticket
  if(!x){panel.replaceChildren();return}
  state.key=id(x);state.slug=x.slug;persist()
  for(const b of nodes.querySelectorAll('.ll-volume'))b.setAttribute('aria-pressed',String(b.dataset.ref===id(x)))
  const d=await book(x.slug).catch(()=>null)
  if(token!==ticket)return
  const text=d?.chapters[x.c]?.b[x.b]?.[1]
  if(typeof text!=='string'){panel.textContent='Passage unavailable';return}
  function citation(d,r){
   const page=pageAt(d.chapters[r.c],r.b)
   return [d.author,d.year,d.chapters[r.c].t,page?'p. '+page:''].filter(Boolean).join(' · ')
  }
  const actions=el('div',null,'ll-controls')
  const read=button('Read passage ↗',()=>{
   state.visited=[...new Set([...(state.visited||[]),id(x)])];x.read=true;state.full=false;resize();paint()
   open(x.slug,x.c,x.b,{find:x.find,subject,via:x.via||x.find,seen:rows.filter(a=>a.read).map(a=>a.slug)})
  })
  read.className='net-read'
  const compare=button(state.pair===id(x)?'Unpin comparison':'Compare',()=>{
   state.pair=state.pair===id(x)?null:id(x);select(x)
  })
  const hide=button('Hide',()=>{hidden.add(id(x));if(state.pair===id(x))state.pair=null;paint();select(rows.find(a=>!hidden.has(id(a))))})
  actions.append(read,compare,hide)
  const quote=el('blockquote',excerpt(text,x.find,330))
  if(x.find)markEvidence(quote,[x.find])
  const evidence=el('div',null,'ll-paired')
  panel.replaceChildren(el('small',area(x)),el('h3',d.title),el('small',citation(d,x)),quote,actions,evidence)
  const pair=all.get(state.pair)
  if(pair===x)evidence.append(el('small','Select a second passage'))
  if(pair&&pair!==x){
   const other=await book(pair.slug)
   if(token!==ticket)return
   const otherText=other.chapters[pair.c].b[pair.b][1],shared=commonTerms(text,otherText)
   const q=el('blockquote',excerpt(otherText,pair.find,300))
   const words=[...new Set([x.find,...shared].filter(w=>w&&pattern(w).test(otherText)&&pattern(w).test(text)))]
   evidence.append(el('h3',other.title),el('small',citation(other,pair)),q,button('Side by side',()=>parallel([[d,x.c,x.b],[other,pair.c,pair.b]],words)),button('Swap passages',()=>{state.pair=id(x);select(pair)}),button('Clear',()=>{state.pair=null;select(x)}))
   markEvidence(q,words);markEvidence(quote,words)
  }
  const tags=el('div',null,'ll-controls')
  panel.append(el('h4','Follow a term'),tags)
  const terms=[...new Set([...entities(text).map(a=>a.name),...(globalThis.llSpans?.[x.slug]||[]).filter(t=>text.includes(t)),...proper(text),x.find].filter(Boolean))].slice(0,10)
  for(const term of terms){
   const add=button('+ '+term,async()=>{
    add.disabled=true;add.textContent='Searching…'
    try{
     const alive=()=>add.isConnected&&token===ticket
     const {hits}=await concordance(term,alive,text)
     if(!alive())return
     const children=hits.filter(a=>a.d.slug!==x.slug&&!a.found[0].conflict).map(({d,found})=>({slug:d.slug,c:found[0].c,b:found[0].b,title:d.title,via:term,find:found[0].find,read:false})).slice(0,12)
     if(!children.length||state.branches.some(a=>a.name===term&&a.parent===id(x))){add.textContent='All passages · '+term;add.disabled=false;add.onclick=()=>search(term,text);return}
     state.branches.push({name:term,parent:id(x),children});state.expanded=['“'+term+'”',...(state.expanded||[])];state.list=false;state.filter='';rebuild()
    }catch{add.textContent='Retry · '+term;add.disabled=false}
   });tags.append(add)
  }
  panel.scrollTop=0
 }
 paint();await select(selected)
}
