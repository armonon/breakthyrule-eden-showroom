const el=id=>document.getElementById(id)
const url=p=>'./?piece='+encodeURIComponent(p.id)
const label={tee:'Tee',long:'Long sleeve',crewneck:'Crewneck',hoodie:'Hoodie',thermal:'Waffle thermal'}
const main=p=>p.cut==='hoodie'?'back':'front'
const alt=(p,s)=>p[s+'Alt'].replace(' laid flat on a warm grey floor','')
const script=src=>new Promise((ok,no)=>{
  const s=document.createElement('script')
  s.onload=ok;s.onerror=no;s.src=src;document.head.append(s)
})
function index(list){
  el('index').hidden=false
  for(const p of list){
    const card=document.createElement('a'),photo=new Image(),title=document.createElement('strong')
    card.href=url(p)
    photo.alt=alt(p,main(p))
    photo.src='stills/'+p.id+'.webp'
    title.textContent=p.name
    card.append(photo,title,' ↗')
    el('shelf').append(card)
  }
}
async function detail(p,list){
  const n=list.indexOf(p)
  el('detail').hidden=false
  el('prev').href=url(list.at(n-1))
  el('next').href=url(list[(n+1)%list.length])
  el('folio').textContent='Study 0'+(n+1)+' / 06'
  el('name').textContent=p.name
  document.title=p.title
  document.querySelector('meta[name=description]').content=p.description
  el('copy').textContent=p.description.split('. From ')[0].replace(/\.$/,'')+'.'
  el('dye').firstElementChild.style.background=p.cloth
  el('dye').lastElementChild.textContent=p.color
  el('source').href=p.url
  el('source').textContent=p.book+' ↗'
  el('credit').textContent=p.author+' · '+p.year
  for(const [cut,text] of Object.entries(label)){
    const target=list.find(x=>x.picture===p.picture&&x.cut===cut)
    const a=document.createElement(target?'a':'span')
    if(target)a.href=url(target)
    else a.setAttribute('aria-disabled','true')
    if(p===target)a.setAttribute('aria-current','page')
    a.textContent=text
    el('cuts').append(a)
  }
  const stage=el('stage')
  const describe=s=>stage.setAttribute('aria-label',alt(p,s)+' Drag or use the arrow keys to turn.')
  describe(main(p))
  stage.style.background='center / contain no-repeat url("stills/'+p.id+'.webp")'
  await script('/assets/three.min.js')
  await script('/asset-loader.js')
  await script('/site/garment-stage.js')
  const {LOOK,createWearer}=await import('/site/recreations.mjs')
  const viewer=window.createGarmentViewer(stage,LOOK)
  if(!viewer)throw Error('WebGL unavailable')
  const wearer=createWearer(viewer)
  await wearer.show(p)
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
  function side(s){viewer.view(s);describe(s);sync()}
  el('front').onclick=()=>side('front')
  el('back').onclick=()=>side('back')
  el('turn').onclick=()=>{viewer.setAuto(!viewer.isAuto());sync()}
  el('zoom').onclick=()=>{large=!large;fit();sync()}
  stage.addEventListener('pointerdown',sync)
  stage.addEventListener('keydown',sync)
  stage.style.background=''
  side(main(p))
  el('status').hidden=true
  el('studio').classList.add('ready')
}
try{
  const pieces=Object.values(await (await fetch('pieces.json')).json())
  const current=pieces.find(p=>p.id===new URLSearchParams(location.search).get('piece'))
  if(current)await detail(current,pieces)
  else index(pieces)
}catch(error){
  console.error(error)
  el('status').textContent='Preview unavailable. Reload with WebGL enabled.'
  if(el('detail').hidden)document.body.append(el('status'))
}
