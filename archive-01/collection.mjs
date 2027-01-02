import {reader,bookLink,forgetBooks} from './books.mjs'
import {zipper} from './zip.mjs'
import {captions} from './captions.mjs'
import {backlight} from './backlight.mjs'
import {inkControls} from './ink.mjs'
import {palette,listed,prices,availableCuts,archiveDye} from '/labkit/archive-01.mjs'
import {buy} from './buy.mjs'
const el=id=>document.getElementById(id)
const params=new URLSearchParams(location.search)
const url=p=>'/archive-01/'+p.id+'/'+(query||filter!==p.cut?'?filter='+filter+'&q='+encodeURIComponent(query):'')
let query=params.get('q')||''
let filter=params.get('filter')||'all'
const label={zip:'Zip-up',tee:'Tee',long:'Long sleeve',crewneck:'Crewneck',hoodie:'Hoodie',thermal:'Waffle thermal'}
if(![...Object.keys(label),'all'].includes(filter))filter='hoodie'
const main=p=>p.cut==='hoodie'?'back':'front'
const alt=(p,s)=>p[s+'Alt'].replace(' laid flat on a warm grey floor','')
const script=src=>new Promise((ok,no)=>{
  const s=document.createElement('script')
  s.onload=ok;s.onerror=no;s.src=src;document.head.append(s)
})
function index(list){
  el('index').hidden=false
  let refreshWall
  el('search').value=query
  const choices={all:'All',hoodie:label.hoodie,zip:label.zip,crewneck:'Crew',thermal:'Thermal',tee:label.tee,long:label.long}
  for(const [key,title] of Object.entries(choices)){
    if(key!=='all'&&!list.some(x=>x.cut===key))continue
    const button=document.createElement('button')
    button.textContent=title
    button.dataset.key=key
    button.onclick=()=>{filter=key;render()}
    el('filters').append(button)
  }
  const order=Object.keys(choices)
  function render(){
    if(location.protocol!=='file:'){
      const next=new URL(location.href)
      next.search=new URLSearchParams({filter,q:query})
      if(!params.has('piece'))history.replaceState(null,'',next)
    }
    const matches=list.filter(p=>(filter==='all'||p.cut===filter)&&
      [p.name,p.author,p.book,p.year,p.color,captions[p.picture]].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
    el('reset').hidden=!query&&filter==='all'
    forgetBooks()
    el('shelf').replaceChildren()
    for(const b of el('filters').children)b.setAttribute('aria-pressed',String(b.dataset.key===filter))
    el('total').textContent=matches.length?'':'No matches. Try a different title or cut.'
    const grouped=filter==='all'
    const groups=new Map()
    for(const p of matches){
      const key=grouped?p.picture:filter
      if(!groups.has(key))groups.set(key,[])
      groups.get(key).push(p)
    }
    for(const group of groups.values()){
      const row=document.createElement('section')
      row.className='rack'
      if(grouped){
        group.sort((a,b)=>order.indexOf(a.cut)-order.indexOf(b.cut))
        const first=group[0],head=document.createElement('h2'),caption=document.createElement('span')
        head.id='print-'+first.picture
        caption.className='subject'
        caption.textContent=captions[first.picture]
        head.append(bookLink(first),caption)
        row.append(head)
        row.setAttribute('aria-labelledby',head.id)
        row.dataset.count=group.length
      }else row.setAttribute('aria-label',label[filter])
      el('shelf').append(row)
      group.forEach((p,i)=>row.append(makeCard(p,i)))
    }
    refreshWall?.()
  }
  function makeCard(p,i){
    const card=document.createElement('a'),photo=new Image(),title=document.createElement('strong'),line=document.createElement('small')
    card.className='piece-link'
    card.href=url(p)
    card.draggable=false
    photo.alt=alt(p,main(p))
    photo.loading='lazy'
    photo.src='stills/'+p.id+'.webp'
    const cost='$'+prices[p.cut]/100
    card.setAttribute('aria-label',p.book+' · '+p.name+' · '+cost)
    card.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight Home End')
    if(filter==='all')title.textContent=label[p.cut]
    else title.textContent=captions[p.picture]
    line.textContent=p.color
    line.id='color-'+p.id
    card.setAttribute('aria-describedby',line.id)
    const frame=document.createElement('div'),canvas=document.createElement('canvas'),price=document.createElement('span')
    canvas.width=canvas.height=1
    canvas.back=i%2===0
    canvas.piece=p
    canvas.setAttribute('aria-hidden','true')
    frame.className='turntable'
    frame.append(photo,canvas)
    price.textContent=cost
    price.className='price'
    card.append(frame,title,price,line)
    backlight(frame,p.cloth)
    if(filter==='all')return card
    const block=document.createElement('article')
    block.className='single-cut'
    block.append(bookLink(p),card)
    return block
  }
  el('reset').onclick=()=>{el('search').value=query='';filter='all';render()}
  el('search').oninput=e=>{query=e.target.value;render()}
  render()
  ;(async()=>{
    await script('/assets/three.min.js')
    await script('/asset-loader.js')
    await script('/site/garment-stage.js?v=archive-turn')
    refreshWall=(await import('./wall.mjs?v=archive-turn')).wall()
    refreshWall()
  })().catch(()=>{el('motion').hidden=true})
}
async function detail(p,list){
  const group=list.filter(x=>x.cut===p.cut)
  const n=group.indexOf(p)
  if(!params.has('filter'))filter=p.cut
  el('return').href='?filter='+filter+'&q='+encodeURIComponent(query)
  document.body.classList.add('silkroad-product')
  el('detail').hidden=false
  el('bar-name').textContent=p.name
  document.querySelector('.tabs a[href="/archive"]')?.setAttribute('aria-current','page')
  el('prev').href=url(group.at(n-1))
  el('next').href=url(group[(n+1)%group.length])
  el('folio').textContent='Plate '+String(n+1).padStart(2,'0')+' / '+group.length
  el('volume').replaceChildren(bookLink(p))
  el('name').textContent=p.name
  document.title=p.title
  document.querySelector('meta[name=description]').content=p.description
  el('copy').textContent=p.description.split('. From ')[0].replace(/\.$/,'')+'.'
  el('dye').firstElementChild.style.background=p.cloth
  el('dye').lastElementChild.textContent=p.color
  const colors=palette(p)
  let selected=archiveDye(p.id,params.get('dye'))||colors[0],wearer
  let stageLabel=()=>{}
  function choose(c){
    el('cloth').value=c.cloth
    selected=c
    stageLabel()
    wearer?.tint('custom',c.cloth)
    el('dye').firstElementChild.style.background=c.cloth
    el('dye').lastElementChild.textContent=c.color
    for(const b of el('swatches').children)b.setAttribute('aria-pressed',String(b.title===c.color))
    el('copy').textContent=p.description.split('. From ')[0].replace(p.color+' oversized ', '').replace(/^./,c=>c.toUpperCase()).replace(/\.$/,'')+'.'
  }
  for(const c of colors){
    const b=document.createElement('button')
    b.title=c.color
    b.setAttribute('aria-label',c.color)
    b.style.background=c.cloth
    b.onclick=()=>choose(c)
    el('swatches').append(b)
  }
  choose(selected)
  el('cloth').oninput=e=>choose({cloth:e.target.value,color:e.target.value})
  buy(p,()=>selected)
  el('book').href=reader(p)
  el('source').removeAttribute('target')
  el('source').href=reader(p)
  el('source').textContent=p.book+' ↗'
  el('credit').textContent=p.author+' · '+p.year
  el('cuts').replaceChildren()
  const cuts=availableCuts(p.picture)
  for(const [cut,text] of cuts){
    const target=list.find(x=>x.picture===p.picture&&x.cut===cut)
    if(!target)throw Error('Missing '+cut+' for '+p.picture)
    const a=document.createElement('a')
    a.href=url(target)
    if(p===target)a.setAttribute('aria-current','page')
    const thumb=new Image()
    thumb.src='/archive-01/stills/'+target.id+'.webp'
    thumb.alt=''
    a.append(thumb,cut==='long'?'Long sleeve':cut==='thermal'?'Thermal':text)
    el('cuts').append(a)
  }
  const stage=el('stage')
  const describe=s=>stage.setAttribute('aria-label',alt(p,s).replace(p.color.toLowerCase(),selected.color.toLowerCase())+' Drag or use arrow keys to turn. Home shows the front and End the back.')
  stageLabel=()=>describe(main(p))
  describe(main(p))
  stage.style.background='center / contain no-repeat url("stills/'+p.id+'.webp")'
  await script('/assets/three.min.js')
  await script('/asset-loader.js')
  await script('/site/garment-stage.js?v=archive-turn')
  const {LOOK,createWearer}=await import('/site/recreations.mjs')
  const viewer=window.createGarmentViewer(stage,{...LOOK,floorShadow:false,spin:.46})
  if(!viewer)throw Error('WebGL unavailable')
  wearer=createWearer(viewer)
  if(!await wearer.show(p))throw Error('Could not display '+p.id)
  if(p.cut==='zip')zipper(viewer.model())
  stage.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')viewer.setSpinRate(.065)})
  stage.addEventListener('pointerleave',()=>viewer.setSpinRate(.46))
  inkControls(viewer,el('buy'))
  choose(selected)
  let large=false
  function fit(){
    viewer.setZoom(wearer.zoom(stage.clientWidth,stage.clientHeight)*(large?1.74:1.05))
  }
  new ResizeObserver(fit).observe(stage)
  fit()
  function sync(){
    el('turn').textContent=viewer.isAuto()?'Pause':'Spin'
    el('zoom').textContent=large?'Fit':'Enlarge'
  }
  function side(s){viewer.view(s);stageLabel=()=>describe(s);describe(s);sync()}
  el('front').onclick=()=>side('front')
  el('back').onclick=()=>side('back')
  el('turn').onclick=()=>{viewer.setAuto(!viewer.isAuto());sync()}
  el('zoom').onclick=()=>{large=!large;fit();sync()}
  stage.addEventListener('pointerdown',sync)
  stage.addEventListener('keydown',e=>{
    if(e.key==='Home')side('front')
    if(e.key==='End')side('back')
    if(['Home','End'].includes(e.key))e.preventDefault()
    sync()
  })
  stage.style.background=''
  side(main(p))
  viewer.setAuto(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  sync()
  el('status').hidden=true
  el('studio').classList.add('ready')
}
try{
  const pieces=Object.values(await (await fetch('pieces.json')).json()).filter(p=>listed(p.id))
  const current=pieces.find(p=>p.id===(location.pathname.split('/')[2]||params.get('piece')))
  if(current)await detail(current,pieces)
  else if(params.has('piece')){
    index(pieces)
    el('total').textContent='Unknown piece. Choose one from the collection.'
  }
  else index(pieces)
}catch(error){
  console.error(error)
  el('status').textContent='Preview unavailable. Reload with WebGL enabled.'
  if(el('detail').hidden)document.body.append(el('status'))
}
