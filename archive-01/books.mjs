export const reader=p=>'/archive?picture='+encodeURIComponent(p.picture)+'&nosplash=1&reader=1'
const visible=new IntersectionObserver(entries=>{
  for(const entry of entries)entry.target.classList.toggle('in-view',entry.isIntersecting)
})
export function forgetBooks(){visible.disconnect()}
export function bookLink(p){
  const link=document.createElement('a'),space=document.createElement('span'),book=document.createElement('span')
  link.href=reader(p)
  link.className='read-volume'
  link.setAttribute('aria-label','Read '+p.book+' by '+p.author+' at this illustration')
  space.className='book-space'
  space.setAttribute('aria-hidden','true')
  book.className='bound'
  const scan=new Image()
  scan.alt=''
  scan.loading='lazy'
  scan.src='/archive-01/covers/'+p.original.split('/')[4]+'.jpg'
  scan.onload=()=>space.style.setProperty('--ratio',scan.naturalWidth/scan.naturalHeight)
  book.append(scan)
  for(const side of ['spine','pages','boards','top-edge','bottom-edge']){
    const panel=document.createElement('i')
    panel.className=side
    book.append(panel)
  }
  space.append(book)
  visible.observe(space)
  const text=document.createElement('span'),title=document.createElement('span'),by=document.createElement('span')
  title.className='volume'
  title.textContent=p.book
  by.className='byline'
  by.textContent=p.author+' · '+p.year
  text.append(title,by)
  link.append(space,text)
  return link
}
