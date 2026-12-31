// Generated noise only. No audio fetches or playback until the listener opts in.
export function soundSwitch(){
 const btn=document.createElement('button')
 btn.type='button';btn.id='sound-toggle'
 let ctx,noise,wind,enabled=false
 const label=()=>{btn.textContent=enabled?'Sound on':'Sound off';btn.setAttribute('aria-pressed',String(enabled))}
 label()
 function init(){
  ctx=new (window.AudioContext||window.webkitAudioContext)()
  noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
  src.buffer=noise;src.loop=true
  filter.type='lowpass';filter.frequency.value=465
  const gust=ctx.createOscillator(),depth=ctx.createGain()
  gust.frequency.value=.094;depth.gain.value=160
  gust.connect(depth).connect(filter.frequency);gust.start()
  wind=ctx.createGain();wind.gain.value=0
  src.connect(filter).connect(wind).connect(ctx.destination);src.start()
 }
 function sync(){
  if(!ctx)return
  if(!enabled||document.hidden){ctx.suspend().catch(()=>{});return}
  ctx.resume().catch(()=>{enabled=false;label()})
  wind.gain.setTargetAtTime(document.documentElement.classList.contains('rdr-open')?.018:.065,ctx.currentTime,.2)
 }
 function effect(paper=false){
  if(!ctx||!enabled||document.hidden)return
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain()
  const now=ctx.currentTime,duration=paper?.32:.098
  src.buffer=noise;filter.type='bandpass';filter.Q.value=paper?.7:4
  filter.frequency.setValueAtTime(paper?1350:650,now)
  filter.frequency.exponentialRampToValueAtTime(paper?4700:270,now+duration)
  amp.gain.setValueAtTime(.0001,now)
  amp.gain.exponentialRampToValueAtTime(paper?.09:.37,now+(paper?.085:.004))
  amp.gain.exponentialRampToValueAtTime(.0001,now+duration)
  src.connect(filter).connect(amp).connect(ctx.destination);src.start(now,Math.random()*3,duration)
 }
 btn.onclick=()=>{
  try{if(!ctx)init();enabled=!enabled;label();sync();if(enabled)effect()}
  catch{btn.disabled=true;btn.textContent='No audio'}
 }
 document.addEventListener('click',e=>{
  const t=e.target.closest('button,[data-page]')
  if(t&&t!==btn&&!t.matches('.bk-corner,[data-prev],[data-more]'))effect()
 },true)
 document.addEventListener('eden:turn',()=>effect(true))
 document.addEventListener('visibilitychange',sync)
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['class']})
 return btn
}
