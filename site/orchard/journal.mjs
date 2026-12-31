import plates from './folio.json'
import guide from './reading-guide.json'
export const level=slug=>guide[slug]?.level?guide[slug].level+' text (est.)':''
const saved=new Set()
try{for(const src of JSON.parse(localStorage.getItem('eden-prints')||'[]'))saved.add(src)}catch{}
export const collected=a=>saved.has(a.src)
export function togglePrint(a){
 if(collected(a))saved.delete(a.src);else saved.add(a.src)
 try{localStorage.setItem('eden-prints',JSON.stringify([...saved]))}catch{}
 document.dispatchEvent(new Event('eden:prints'))
}
function plateButton(a,title,action){
 const button=document.createElement('button'),img=new Image()
 img.src=window.koPlates?.[a.src]||a.src;img.alt='';img.loading='lazy'
 button.append(img,title);button.onclick=action
 return button
}
export function illustratedIndex(run){
 const row=document.createElement('div');row.className='engraving-row'
 for(const [i,q] of [[0,'Labyrinth'],[1,'Sun'],[14,'Castle'],[6,'Garden'],[3,'Dragon'],[7,'Egypt']]){
  row.append(plateButton(plates[i],q,()=>run(q)))
 }
 return row
}
export function album(open,go){
 const section=document.createElement('section');section.className='study-album'
 const paint=()=>{
  section.innerHTML='<h3>My pictures · '+plates.filter(collected).length+' / '+plates.length+'</h3>'
  const row=document.createElement('div');row.className='engraving-row'
  for(const a of plates.filter(collected)){
   const box=document.createElement('div'),remove=document.createElement('button')
   remove.textContent='Remove';remove.onclick=()=>{togglePrint(a);paint()}
   box.append(plateButton(a,a.cap,()=>open(a.slug,a.c,Math.max(0,a.b),{picture:a.src})),remove);row.append(box)
  }
  section.append(row)
  const trails=document.createElement('div');trails.className='engraving-row routes'
  for(const [name,ids] of [['Ancient worlds',[0,1,2,4,7,13]],['Myths & symbols',[3,11,12,15,16,23]],['Towers & gates',[5,14,17,19,20,22]],['Homes & gardens',[6,8,9,10,18,21]]]){
   const left=ids.filter(i=>!collected(plates[i])),next=left[0]??ids[0]
   trails.append(plateButton(plates[next],name+' · '+(6-left.length)+'/6 '+(left.length?'→':'✓'),()=>go(next)))
  }
  section.insertAdjacentHTML('beforeend','<h3>Picture trails</h3><p>Choose a trail. Save each picture to find the next one.</p>')
  section.append(trails)
 }
 paint();return section
}
