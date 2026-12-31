import {pageAt} from '../reading-data.mjs'
import {markEvidence} from './context.mjs'
export function parallel(rows,words){
 const dialog=document.createElement('dialog')
 dialog.className='ll-parallel'
 dialog.setAttribute('aria-label','Compare passages')
 const close=document.createElement('button'),grid=document.createElement('div')
 close.textContent='Close ×';close.onclick=()=>dialog.close()
 dialog.append(close,grid)
 for(const [d,c,b] of rows){
  const ch=d.chapters[c],page=pageAt(ch,b),col=document.createElement('article')
  for(const [tag,text] of [['h2',d.title],['small',[d.author,d.year,ch.t,page?'p. '+page:''].filter(Boolean).join(' · ')],['p',ch.b[b][1]]]){
   const node=document.createElement(tag);node.textContent=text;col.append(node)
   if(tag==='p')markEvidence(node,words.filter(Boolean))
  }
  grid.append(col)
 }
 dialog.onclose=()=>dialog.remove()
 ;(document.querySelector('dialog[open]')||document.body).append(dialog)
 dialog.showModal()
}
