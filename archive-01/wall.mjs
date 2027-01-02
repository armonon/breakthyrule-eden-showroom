import {backlight} from './backlight.mjs'
// One renderer, with geometry shared by cut. Off-screen cards keep their stills.
import {createWearer,LOOK} from '/site/recreations.mjs'
import {palette} from '/labkit/archive-01.mjs'
export function wall(){
  const T=window.THREE,cache=new Map(),active=new Map()
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  window.showroomEnableKTX2?.(renderer)
  renderer.setSize(440,440,false)
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=LOOK.exposure
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,40)
  const studio=window.btrStudioLight(scene,renderer)
  studio.pool.visible=false
  renderer.shadowMap.enabled=false
  camera.position.set(0,.1,4.4)
  camera.lookAt(0,0,0)
  const motion=document.querySelector('#motion')
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,frame=0,last=0
  function label(){motion.textContent=paused?'Spin all':'Pause all'}
  motion.onclick=()=>{paused=!paused;label();request()}
  label()
  function request(){
    if(!frame&&!document.hidden&&active.size)frame=requestAnimationFrame(draw)
  }
  function draw(t){
    frame=0
    if(t-last<50){request();return}
    const dt=Math.min(250,t-last)/1000
    last=t
    for(const [canvas,s] of active){
      if(!s.ready||paused&&s.drawn)continue
      if(!paused)s.angle+=dt*s.speed*(1+.14*Math.sin(s.angle+s.phase))
      const turn=Math.floor(s.angle/(2*Math.PI))
      const dye=s.colors[turn%s.colors.length]
      if(s.dye!==dye){
        s.wearer.tint('custom',dye.cloth)
        s.dye=dye
        backlight(canvas.parentElement,dye.cloth)
        const a=canvas.closest('a'),href=new URL(a.href)
        href.searchParams.set('dye',dye.color)
        a.href=href
        canvas.closest('a').querySelector('small').textContent=dye.color
      }
      scene.add(s.model)
      studio.stand(s.model)
      s.model.rotation.y=s.start+s.direction*(s.angle-.2*Math.sin(2*s.angle))
      camera.zoom=s.wearer.zoom(440,440)*1.055
      camera.updateProjectionMatrix()
      renderer.render(scene,camera)
      scene.remove(s.model)
      s.ctx.clearRect(0,0,440,440)
      s.ctx.drawImage(renderer.domElement,0,0)
      canvas.parentElement.classList.add('live')
      s.drawn=true
    }
    if(!paused)request()
  }
  function release(s){
    s.model?.traverse(o=>{
      if(!o.isMesh)return
      for(const u of Object.values(o.material.userData.u||{}))if(u.value?.isTexture)u.value.dispose()
      o.material.dispose()
    })
  }
  async function show(canvas){
    const p=canvas.piece
    const s={ctx:canvas.getContext('2d'),colors:palette(p),start:p.cut==='hoodie'?Math.PI:0,angle:paused?0:Math.random()*.42,speed:.42+Math.random()*.44,phase:Math.random()*Math.PI*2,direction:Math.random()<.35?-1:1}
    if(p.cut==='hoodie'&&/^(blackwell|jones|haeckel-0322)/.test(p.picture)){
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
      s.model=(await preload(url)).clone()
      s.model.traverse(o=>{if(o.isMesh)o.material=o.material.clone()})
      return true
    },model:()=>s.model,stand(){},redraw(){}})
    try{
      if(await s.wearer.show(p)&&active.get(canvas)===s){s.ready=true;request()}
      else release(s)
    }catch(e){release(s);console.warn(p.id,e)}
  }
  function hide(c){
    const s=active.get(c)
    if(!s)return
    active.delete(c)
    if(s.ready)release(s)
    c.parentElement.classList.remove('live')
    backlight(c.parentElement,c.piece.cloth)
    const a=c.closest('a'),href=new URL(a.href)
    href.searchParams.delete('dye')
    a.href=href
    c.closest('a').querySelector('small').textContent=c.piece.color
  }
  const observer=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(isIntersecting&&target.isConnected){if(!active.has(target))show(target)}
      else hide(target)
    }
  })
  document.addEventListener('visibilitychange',request)
  return ()=>{
    observer.disconnect()
    for(const c of active.keys())hide(c)
    for(const c of document.querySelectorAll('#shelf canvas'))observer.observe(c)
  }
}
