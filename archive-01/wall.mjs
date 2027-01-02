import {zipper} from './zip.mjs'
import {backlight} from './backlight.mjs'
// One renderer, with geometry shared by cut. Off-screen cards keep their stills.
import {createWearer,LOOK} from '/site/recreations.mjs?v=shared-fabric'
import {palette} from '/labkit/archive-01.mjs'
export function wall(shelf=document.querySelector('#shelf'),motion=document.querySelector('#motion'),cycle=null){
  const T=window.THREE,cache=new Map(),active=new Map()
  const renderer=new T.WebGLRenderer({alpha:true,antialias:!window.btrSoftwareGL?.()})
  window.showroomEnableKTX2?.(renderer)
  const resolution=window.btrSoftwareGL?.()?192:matchMedia('(max-width:780px)').matches?264:360
  renderer.setSize(resolution,resolution,false)
  const fabrics={}
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=LOOK.exposure
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,40)
  const studio=window.btrStudioLight(scene,renderer)
  studio.pool.visible=false
  renderer.shadowMap.enabled=false
  camera.position.set(0,.1,4.4)
  camera.lookAt(0,0,0)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let paused=reduce.matches,frame=0,last=0,cursor=0
  const speed=.46,full=2*Math.PI
  function label(){
    motion.textContent=paused?'Spin all':'Pause all'
    if(!cycle)document.body.classList.toggle('still-books',paused)
  }
  function pause(value){paused=value;last=0;label();request()}
  motion.onclick=()=>pause(!paused)
  reduce.addEventListener('change',()=>pause(reduce.matches))
  label()
  function request(){
    if(!frame&&!document.hidden&&active.size)frame=requestAnimationFrame(draw)
  }
  async function replacePrint(canvas,s,turn){
    s.changing=true
    const next=cycle.next(canvas.piece)
    try{
      if(!await s.wearer.show(next)||active.get(canvas)!==s)return
      canvas.piece=next
      cycle.display(canvas,next)
      s.colors=palette(next)
      s.dye=null
      s.zoom=s.wearer.zoom(resolution,resolution)*1.055
      s.dirty=true
    }catch(error){console.warn('Archive turn',error)}
    finally{
      s.turn=turn
      s.changing=false
      if(active.get(canvas)!==s)release(s)
      request()
    }
  }
  function draw(t){
    frame=0
    const moving=[...active.values()].some(s=>s.drag?.moved)
    if(!moving&&t-last<40){request();return}
    const dt=Math.min(500,t-(last||t))/1000
    last=t
    // Bound work on busy shelves; keep the dragged garment responsive.
    const queue=[...active]
    const budget=Math.min(queue.length,moving?1:window.btrSoftwareGL?.()?2:6)
    for(let i=0;i<queue.length;i++){
      const [canvas,s]=queue[i]
      if(!s.ready||paused&&s.drawn&&!s.dirty)continue
      const due=paused||s.dirty||s.changing||((i-cursor+queue.length)%queue.length<budget&&!moving)
      if(!paused&&!s.drag&&t>s.hold){
        s.angle+=dt*speed*(s.hover ? .13 : 1)
        const turn=Math.floor(s.angle/full)
        if(!due)continue
        if(cycle&&turn>s.turn&&!s.changing&&!s.hover)replacePrint(canvas,s,turn)
        const dye=s.colors[cycle?0:turn%s.colors.length]
        if(s.dye!==dye){
          s.wearer.tint('custom',dye.cloth)
          s.dye=dye
          backlight(canvas.parentElement,dye.cloth)
          const a=canvas.closest('a'),href=new URL(a.href)
          href.searchParams.set('dye',dye.color)
          a.href=href
          a.querySelector('small').textContent=dye.color
        }
      }else if(s.drawn&&!s.dirty)continue
      s.dirty=false
      scene.add(s.model)
      s.model.rotation.y=s.start+s.angle-.24*Math.sin(2*s.angle)+s.offset
      camera.zoom=s.zoom
      camera.updateProjectionMatrix()
      renderer.render(scene,camera)
      scene.remove(s.model)
      s.ctx.clearRect(0,0,resolution,resolution)
      s.ctx.drawImage(renderer.domElement,0,0)
      if(!s.drawn)canvas.parentElement.classList.add('live')
      s.drawn=true
    }
    cursor=(cursor+budget)%Math.max(1,queue.length)
    if(!paused)request()
  }
  shelf.addEventListener('pointerover',e=>{
    const s=active.get(e.target)
    if(s&&e.pointerType!=='touch')s.hover=true
  })
  shelf.addEventListener('pointerout',e=>{
    const s=active.get(e.target)
    if(s)s.hover=false
  })
  shelf.addEventListener('pointerdown',e=>{
    const s=active.get(e.target)
    if(!s?.ready||e.button!==0||!e.isPrimary)return
    s.suppress=false
    s.drag={x:e.clientX,offset:s.offset,id:e.pointerId}
    e.target.setPointerCapture(e.pointerId)
  })
  shelf.addEventListener('pointermove',e=>{
    const s=active.get(e.target)
    if(!s?.drag||s.drag.id!==e.pointerId)return
    const dx=e.clientX-s.drag.x
    if(!s.drag.moved&&Math.abs(dx)<6)return
    s.drag.moved=true
    s.offset=s.drag.offset+dx*Math.PI/e.target.clientWidth
    s.dirty=true
    request()
  })
  function finish(e){
    const s=active.get(e.target)
    if(!s?.drag||s.drag.id!==e.pointerId)return
    if(s.drag.moved){s.suppress=true;s.hold=performance.now()+1700}
    s.drag=null
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])shelf.addEventListener(type,finish)
  shelf.addEventListener('click',e=>{
    const s=active.get(e.target)
    if(s?.suppress&&e.detail){e.preventDefault();s.suppress=false}
  },true)
  shelf.addEventListener('dragstart',e=>{if(e.target.closest('.turntable'))e.preventDefault()})
  shelf.addEventListener('keydown',e=>{
    const s=active.get(e.target.querySelector('canvas'))
    if(!s?.ready||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
    e.preventDefault()
    if(e.key==='Home'||e.key==='End')s.offset=(e.key==='End'?Math.PI:0)-s.start-s.angle+.24*Math.sin(2*s.angle)
    else s.offset+=(e.key==='ArrowLeft'?-1:1)*Math.PI/4
    s.hold=performance.now()+2400;s.dirty=true;request()
  })
  function release(s){
    s.model?.traverse(o=>{
      if(!o.isMesh)return
      const u=o.material.userData.u
      u?.uFront.value?.dispose()
      u?.uBack.value?.dispose()
      o.material.dispose()
    })
  }
  async function show(canvas){
    const p=canvas.piece
    canvas.width=canvas.height=resolution
    const s={ctx:canvas.getContext('2d'),colors:palette(p).filter(d=>!['Sage green','Forest'].includes(d.color)),start:canvas.back?Math.PI:0,
      turn:0,angle:0,offset:0,hold:0,hover:false,dirty:true}
    if(!cycle&&p.cut==='hoodie'&&/^(blackwell|jones|haeckel-0322)/.test(p.picture)){
      const start=p.picture==='blackwell-0593'?3:1+Number(p.picture.slice(-2))%4
      s.colors.push(...s.colors.splice(0,start))
    }
    active.set(canvas,s)
    function preload(url){
      if(!cache.has(url))cache.set(url,window.showroomAssets.model(url).then(({scene})=>{
        const box=new T.Box3().setFromObject(scene),size=box.getSize(new T.Vector3())
        scene.position.sub(box.getCenter(new T.Vector3()))
        const root=new T.Group()
        root.add(scene)
        root.scale.setScalar(Math.min(1.75/size.y,1.4/Math.max(size.x,size.z)))
        return root
      }).catch(e=>{cache.delete(url);throw e}))
      return cache.get(url)
    }
    s.wearer=createWearer({preload,async load(url){
      if(s.model)return true
      s.model=(await preload(url)).clone()
      s.model.traverse(o=>{if(o.isMesh)o.material=o.material.clone()})
      return true
    },model:()=>s.model,stand(){},redraw(){}},fabrics)
    try{
      if(await s.wearer.show(p)&&active.get(canvas)===s){
        if(p.cut==='zip')zipper(s.model)
        s.zoom=s.wearer.zoom(resolution,resolution)*1.055
        s.ready=true
        request()
      }
      else release(s)
    }catch(e){release(s);console.warn(p.id,e)}
  }
  function hide(c){
    const s=active.get(c)
    if(!s)return
    active.delete(c)
    if(!active.size){cursor=0;last=0}
    if(s.ready&&!s.changing)release(s)
    c.parentElement.classList.remove('live')
    c.width=c.height=1
    backlight(c.parentElement,c.piece.cloth)
    const a=c.closest('a'),href=new URL(a.href)
    href.searchParams.delete('dye')
    a.href=href
    a.querySelector('small').textContent=c.piece.color
  }
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(isIntersecting&&target.isConnected){if(!active.has(target))show(target)}
      else hide(target)
    }
  })
  document.addEventListener('visibilitychange',()=>{last=0;request()})
  return ()=>{
    observer.disconnect()
    for(const c of active.keys())hide(c)
    for(const c of shelf.querySelectorAll('canvas'))observer.observe(c)
  }
}
