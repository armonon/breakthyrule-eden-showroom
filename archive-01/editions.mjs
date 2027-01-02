const host=document.getElementById('archive-editions')
const line=host.querySelector('.editions-line')
const toggle=host.querySelector('button')
const io=new IntersectionObserver(entries=>{
  if(!entries.some(e=>e.isIntersecting))return
  io.disconnect()
  start().catch(e=>console.warn('Archive Collection',e))
},{rootMargin:'480px 0px'})
io.observe(host)

async function start(){
  const [{listed,prices},data]=await Promise.all([
    import('/labkit/archive-01.mjs'),fetch('/archive-01/pieces.json').then(r=>r.json())
  ])
  const all=Object.values(data).filter(p=>listed(p.id))
  const cuts=['hoodie','zip','crewneck','thermal','tee','long']
  const sets=Object.fromEntries(cuts.map(cut=>[cut,all.filter(p=>p.cut===cut)]))
  function next(p){
    const list=sets[p.cut]
    return list[(list.indexOf(p)+1)%list.length]
  }
  function display(canvas,p){
    const a=canvas.closest('a')
    a.href='/archive-01/'+p.id+'/'
    a.querySelector('img').src='/archive-01/stills/'+p.id+'.webp'
    a.querySelector('strong').textContent=p.name
    a.querySelector('small').textContent=p.color
    a.querySelector('.tag').textContent='$'+prices[p.cut]/100
  }
  cuts.forEach((cut,i)=>{
    const a=document.createElement('a')
    a.innerHTML='<div class="turntable"><img alt="" draggable="false"><canvas width="1" height="1" aria-hidden="true"></canvas></div><strong></strong><span class="tag"></span><small></small>'
    const canvas=a.querySelector('canvas')
    canvas.piece=sets[cut][i*4]
    canvas.back=i%2===0
    display(canvas,canvas.piece)
    line.append(a)
  })
  // The home page starts its shared renderer libraries after the opening screen.
  if(!window.btrStudioLight)await new Promise(resolve=>{
    let n=0
    const timer=setInterval(()=>{
      if(window.btrStudioLight||++n>=150){clearInterval(timer);resolve()}
    },200)
  })
  if(!window.btrStudioLight)return
  const {wall}=await import('./wall.mjs?v=archive-turn')
  wall(line,toggle,{next,display})()
  toggle.hidden=false
}
