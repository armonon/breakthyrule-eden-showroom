import {action,element} from './atlas.mjs'

export async function companion(body,book,open,seen){
 const box=element('section','Loading…','atlas eden-companion')
 body.replaceChildren(box)
 const {slug,c,list}=book
 try{
  const res=await fetch('/site/orchard/collection/study/'+encodeURIComponent(slug)+'.json',{cache:'no-cache'})
  if(!res.ok)throw Error()
  const {notes,art,links,complete}=await res.json()
  if(!box.isConnected)return
  const tabs=element('div',null,'ec-tabs'),panel=element('div')
  box.replaceChildren(tabs,panel)
  const sections=[]
  function tab(label,rows,render,empty,intro){
   const btn=action(label+' '+rows.length,()=>{
    for(const t of tabs.children)t.setAttribute('aria-pressed',String(t===btn))
    panel.replaceChildren(element('small',rows.length?intro:empty))
    let n=0
    const more=action('Show more',()=>{
     more.remove()
     for(const row of rows.slice(n,n+10)){
      const card=element('article')
      render(card,row);panel.append(card)
     }
     n+=10
     if(n<rows.length)panel.append(more)
    })
    more.click();body.scrollTop=0
   })
   tabs.append(btn);if(rows.length)sections.push(btn)
  }
  const jump=(label,r)=>action(label,()=>open(r.slug||slug,r.c,r.b,{find:r.excerpt||r.terms[0],via:true}))
  tab('Notes',notes.sort((a,b)=>Number(b.c===c)-Number(a.c===c)),(card,r)=>{
   card.append(element('small',book.data.chapters[r.c].t),element('blockquote',r.excerpt),jump('Read passage ↗',r),element('h4',r.finding))
   const detail=element('details')
   detail.append(element('summary','Evidence & questions'),element('p',r.reasoning),element('p',r.limit),element('em',r.question))
   card.append(detail)
  },'Reading in progress. Notes appear as passages are processed.',(complete?'':'Reading in progress · ')+'Local AI notes. Check interpretations against the quoted text.')
  tab('Art',art,(card,r)=>{
   const img=element('img')
   img.alt=r.caption||'Book illustration';img.loading='lazy';img.src='/site/orchard/collection/art/'+r.file
   const a=element('a');a.href=img.src;a.target='_blank';a.rel='noopener';a.append(img)
   card.append(a,element('p',[r.caption,r.locator].filter(Boolean).join(' · ')))
   if(r.annotation)card.append(element('p',r.annotation))
  },'No illustrations available for this edition.','Open an illustration to enlarge it. Page references use the nearest printed marker.')
  tab('Links',links.filter(r=>!seen.has(r.slug)),(card,r)=>{
   const title=list.find(b=>b.slug===r.slug)?.title
   card.append(element('small',r.terms.join(' · ')),element('p',r.from),jump('Here in this book',r.origin),element('h4',title),element('blockquote',r.to),jump('Read in context ↗',r))
  },'No new matches on this reading trail.','Shared words in two passages. A match does not imply that one author cited the other.')
  ;(sections[0]||tabs.firstChild).click()
 }catch{
  box.replaceChildren(element('p','Could not load this book’s research.'),action('Try again',()=>companion(body,book,open,seen)))
 }
}
