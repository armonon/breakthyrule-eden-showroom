import {icon} from './eden.mjs'
import plates from './folio.json'

// Shared brass-rimmed search control. Keep native editing and keyboard shortcuts.
export function frameSearch(input){
 const frame=document.createElement('div')
 frame.className='brass-search'
 frame.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l7 7"/></svg><button type="button" aria-label="Clear search">×</button>'
 const clear=frame.lastChild
 if(input.parentNode)input.before(frame)
 frame.insertBefore(input,clear)
 clear.onclick=()=>{input.value='';input.dispatchEvent(new Event('input'));input.focus()}
 return frame
}

export function deskView({el,btn,panel,current,books,notes,maps,pictures,library,read,active,onChange}){
 const shell=el('div',null,'writing-desk'),rail=el('nav'),pages=el('div',null,'desk-pages')
 rail.setAttribute('aria-label','My desk sections')
 const tabs=[['Books','book-open',books],['Notes','scroll-text',notes],['Maps','compass',maps],['Pictures','moon-star',pictures]]
 function reveal(label){
  for(const [name,,section] of tabs){
   section.hidden=name!==label
   rail.querySelector('[data-drawer="'+name+'"]').setAttribute('aria-pressed',String(name===label))
  }
  onChange(label)
 }
 for(const [name,glyph,section] of tabs){
  const tab=btn('',()=>reveal(name))
  tab.dataset.drawer=name
  tab.innerHTML=icon(glyph)
  tab.append(name)
  section.id='drawer-'+name
  section.setAttribute('aria-label',name)
  tab.setAttribute('aria-controls',section.id)
  rail.append(tab);pages.append(section)
 }
 if(!current){
  const welcome=el('div',null,'first-volume'),copy=el('div'),a=plates[0]
  const art=btn('',()=>read(a.slug,a.c,Math.max(0,a.b),{picture:a.src}))
  const img=new Image();img.src=window.koPlates?.[a.src]||a.src;img.alt=a.cap;art.append(img)
  copy.append(el('small','Reading room'),el('h3','Choose a book'),el('p','Your last page will be waiting here.'),btn('Browse library →',library))
  welcome.append(art,copy);books.prepend(welcome)
 }
 shell.append(rail,pages)
 panel.replaceChildren(shell,el('small','Saved in this browser only','desk-local'))
 reveal(active)
}

export function filterBox(host,rows,placeholder,el){
 const input=el('input'),empty=el('p','No matches. Try another word.')
 input.type='search';input.placeholder=placeholder;input.setAttribute('aria-label',placeholder)
 empty.hidden=true
 host.append(frameSearch(input),empty)
 input.oninput=()=>{
  const terms=input.value.toLowerCase().trim().split(/\s+/)
  let matches=0
  for(const [node,text] of rows){
   const haystack=text().toLowerCase()
   node.hidden=!terms.every(term=>haystack.includes(term))
   if(!node.hidden&&!node.matches('.favorites [data-saved=false]'))matches++
  }
  empty.hidden=matches!==0||!input.value.trim()
 }
}
