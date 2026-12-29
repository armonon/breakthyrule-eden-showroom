import * as T from 'three'
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),smooth=x=>x*x*(3-2*x)
const serif='Georgia, "Times New Roman", serif'
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const squash=t=>t.replace(/\s+/g,' ').trim()
const short=t=>t.split(' — ')[0]
const ctx=document.createElement('canvas').getContext('2d')
function lines(text,width,font){
 ctx.font=font
 const out=[]
 let line=''
 for(let word of text.split(/\s+/)){
  if(line&&ctx.measureText(line+' '+word).width>width){out.push(line);line=''}
  while(word.length>1&&ctx.measureText(word).width>width){
   let n=Math.max(1,Math.floor(word.length*width/ctx.measureText(word).width)-1)
   while(n>1&&ctx.measureText(word.slice(0,n)).width>width)n--
   out.push(word.slice(0,n));word=word.slice(n)
  }
  line+=(line?' ':'')+word
 }
 if(line)out.push(line)
 return out
}
function truncate(c,s,w){
 if(c.measureText(s).width<=w)return s
 while(s.length&&c.measureText(s+'…').width>w)s=s.slice(0,-1)
 return s+'…'
}
function paginate(article,title,w,h,size){
 const pages=[],pad=Math.round(w*.09),area=w-2*pad,top=Math.max(43,h*.093),bottom=h-Math.max(38,h*.084)
 let y=top,page=[],offset=0
 function flush(){if(page.length)pages.push(page);page=[];y=top}
 function block(str,heading=false){
  const px=heading?Math.min(size*1.34,w*.065):size,font=px+'px '+serif
  const rows=lines(str,area-2,font),step=px*(heading?1.21:1.48)
  if(page.length&&y+step*2>bottom)flush()
  for(let i=0;i<rows.length;i++){
   if(y+step>bottom||(page.length&&rows.length-i===2&&y+2*step>bottom))flush()
   page.push({str:rows[i],font,y:y+px,heading,offset})
   offset+=rows[i].length+1;y+=step
  }
  y+=heading?size*.93:size*.57
 }
 block(title,true)
 for(const el of article.children){
  if(el.matches('aside,script,style,.pg,details'))continue
  const str=squash(el.textContent)
  if(!str||el.matches('h3,h4')&&title.toLowerCase().startsWith(str.toLowerCase()))continue
  block(str,el.matches('h3,h4'))
 }
 flush()
 return {pages,pad,offset}
}
export function volume({book,n,position,origin,load,onProgress,leave,scroll}){
 const dialog=document.createElement('dialog')
 dialog.id='ko-volume';dialog.setAttribute('aria-label',book.name)
 dialog.innerHTML='<div class="kv-top"><button data-k="leave">← Tree</button><select aria-label="Choose chapter"></select><button data-k="down" aria-label="Smaller text">A−</button><button data-k="up" aria-label="Larger text">A+</button><button data-k="scroll">Scroll view</button></div><div class="kv-stage"><div class="kv-state" role="status">Opening book…</div></div><div class="kv-bottom"><button data-k="prev" aria-label="Previous page">←</button><div><strong aria-live="polite">&#8203;</strong><input type="range" min="1" value="1" aria-label="Jump to page"><small>&#8203;</small></div><button data-k="next" aria-label="Next page">→</button></div><div class="kv-copy"></div>'
 const $=s=>dialog.querySelector(s),stage=$('.kv-stage'),state=$('.kv-state'),select=$('select'),range=$('input')
 book.ch.forEach((c,i)=>select.add(new Option((i+1)+' · '+short(c.t),i)))
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-hidden','true');stage.prepend(canvas)
 const world=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,7000)
 cam.position.z=3500
 let W,H,w,h,count,extra=0,article,layout,at=0,disposed=false,raf=0,busy=true,serial=0,start,ready=false
 let resources=[],sheets=[],observer,cache=new Map(),prevAt=0,opening=false
 const keep=x=>(resources.push(x),x)
 const group=new T.Group();world.add(group)
 const grain=document.createElement('canvas');grain.width=grain.height=164
 const gc=grain.getContext('2d'),noise=gc.createImageData(164,164)
 for(let i=0;i<noise.data.length;i+=4){
  const v=Math.random()*250
  noise.data.set([v,v,v,26],i)
 }
 gc.putImageData(noise,0,0)
 const hue=['#224733','#653229','#253c55','#4b2d3c'][book.name.length%4]
 function disposeLayout(){
  group.clear();for(const v of resources)v.dispose()
  resources=[];sheets=[];for(const t of cache.values())t.dispose();cache.clear()
 }
 function box(x,y,z,width,height,depth,color){
  let m=new T.Mesh(keep(new T.BoxGeometry(width,height,depth)),keep(new T.MeshBasicMaterial({color})))
  m.position.set(x,y,z);group.add(m);return m
 }
 function texture(num,side,cover=false){
  const key=cover?'cover':num+':'+side
  if(cache.has(key))return cache.get(key)
  const el=document.createElement('canvas'),c=el.getContext('2d'),d=Math.min(2,1800/Math.max(w,h))
  el.width=Math.round(w*d);el.height=Math.round(h*d);c.scale(el.width/w,el.height/h)
  c.fillStyle=cover?hue:'#f8efd9';c.fillRect(0,0,w,h)
  let shade=c.createLinearGradient(side<0?w:0,0,side<0?0:w,0)
  for(const [p,v] of [[0,.29],[.014,.14],[.056,.04],[.16,0],[.73,0],[.99,.046],[1,.14]])shade.addColorStop(p,'rgba(56,31,9,'+v+')')
  c.fillStyle=shade;c.fillRect(0,0,w,h)
  // Use the same fine stock on both sides. Stamp the cover foil above the leather grain.
  c.save();c.globalCompositeOperation='overlay';c.globalAlpha=cover?.94:.55
  c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,w,h);c.restore()
  if(cover){
   const leather=c.createLinearGradient(0,0,w,h)
   for(const [pos,col] of [[0,'#0007'],[.29,'#ffffff24'],[.55,'#0001'],[1,'#0007']])leather.addColorStop(pos,col)
   c.fillStyle=leather;c.fillRect(0,0,w,h)
   for(const x of [.027,.031,.036,.041]){
    c.fillStyle=x===.031?'#f8deb855':'#0d080866';c.fillRect(w*x,0,1.6,h)
   }
   for(const y of [.1,.14,.86,.9]){c.fillStyle='#dbaa59';c.fillRect(0,y*h,w*.027,2)}
   for(const x of [.067,.933])for(const y of [w*.067,h-w*.067]){
    c.save();c.translate(w*x,y);c.scale(x>.5?-1:1,y>h/2?-1:1);c.strokeStyle='#efda98';c.lineWidth=1.1
    for(let j=1;j<=3;j++){c.beginPath();c.arc(0,0,w*(.018*j),0,Math.PI/2);c.stroke()}
    c.restore()
   }
   c.shadowColor='#0e0806aa';c.shadowOffsetY=1.3
  }
  c.textAlign='center'
  const rule=(x,y,len)=>{c.fillRect(x,y,len,.85)}
  if(cover){
   const foil=c.createLinearGradient(0,0,w*.48,h)
   for(const [v,col] of [[0,'#ba8433'],[.26,'#ffe5a2'],[.42,'#d7a052'],[.6,'#fff1c2'],[.93,'#e2ab54']])foil.addColorStop(v,col)
   c.strokeStyle=c.fillStyle=foil;c.lineWidth=1.4
   for(let a of [.05,.063])c.strokeRect(w*a,w*a,w*(1-2*a),h-2*w*a)
   c.font='bold '+Math.min(w*.029,13)+'px sans-serif';c.fillText('B R E A K   T H Y   R U L E',w/2,h*.18)
   c.save();c.translate(w/2,h*.285);c.lineWidth=1
   for(const k of [1,1.12]){c.beginPath();c.arc(0,0,w*.079*k,0,Math.PI*2);c.stroke()}
   c.font=w*.097+'px '+serif;c.fillText('❦',0,w*.032);c.restore()
   let fs=Math.min(w*.076,h*.064),title
   do{title=lines(book.name,w*.76,fs+'px '+serif);if(title.length*fs*1.16<h*.31)break;fs-=1}while(fs>10)
   c.font=fs+'px '+serif
   title.forEach((row,i)=>c.fillText(row,w/2,h*.51+(i-(title.length-1)/2)*fs*1.14))
   rule(.38*w,.72*h,.24*w);c.font='italic '+Math.min(w*.043,20)+'px '+serif
   c.fillText(truncate(c,book.by||'',w*.75),w/2,h*.81)
  }else{
   const m=layout.pad
   c.fillStyle='#806740';c.font='italic '+clamp(w*.03,11,15)+'px '+serif
   c.fillText(truncate(c,count===1||side<0?book.name:short(book.ch[n].t),w-2*m),w/2,Math.max(23,h*.052))
   c.fillStyle='#bca67c';rule(m,Math.max(30,h*.067),w-2*m)
   for(let row of layout.pages[num]||[]){
    c.fillStyle=row.heading?'#693d27':'#2b231a';c.font=row.font;c.textAlign=row.heading?'center':'left'
    c.fillText(row.str,row.heading?w/2:m,row.y)
   }
   c.fillStyle='#745b37';c.font='italic 14px '+serif;c.textAlign='center'
   c.fillText(layout.pages[num]?String(num+1):'❦',w/2,h-Math.max(15,h*.038))
  }
  const t=new T.CanvasTexture(el);t.minFilter=T.LinearFilter;t.generateMipmaps=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());cache.set(key,t);return t
 }
 // Integrate the tangent of a flexible sheet from the stitched edge to the fore edge.
 // The two faces share the same curve but have separate, correctly oriented UVs.
 const strips=44
 function sheet(back){
  const g=keep(new T.PlaneGeometry(w,h,strips,1)),uv=g.attributes.uv
  if(back)for(let k=0;k<uv.count;k++)uv.setX(k,1-uv.getX(k))
  g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(uv.count*3).fill(1),3))
  const m=new T.Mesh(g,keep(new T.MeshBasicMaterial({side:back?T.BackSide:T.FrontSide,vertexColors:true})))
  m.frustumCulled=false;group.add(m);sheets.push(m);return m
 }
 function bend(m,t,z,rigid=false){
  const {position:p,color:c}=m.geometry.attributes
  let x=0,depth=z,roll=Math.sin(t*Math.PI)
  for(let i=0;i<=strips;i++){
   const u=i/strips,theta=t*Math.PI+(rigid?0:roll*(.68-1.31*u))
   if(i){x+=Math.cos(theta)*w/strips;depth+=Math.sin(theta)*w/strips}
   const light=1-roll*(.08+.38*Math.sin(Math.PI*u))
   for(let j=0;j<=1;j++){
    const k=i+j*(strips+1)
    // Foreshorten the lifted paper while keeping the resting text pixel-aligned.
    const lift=(depth-z)/w,perspective=1+lift*.067
    p.setXYZ(k,x*perspective+(rigid?0:roll*(j-.5)*u*32),(.5-j)*h*perspective,depth+(rigid?0:roll*(j-.5)*u*14))
    c.setXYZ(k,light,light,light)
   }
  }
  p.needsUpdate=true;c.needsUpdate=true
 }
 function setup(){
  disposeLayout()
  const rect=stage.getBoundingClientRect()
  W=Math.round(rect.width);H=Math.round(rect.height)
  count=W>=780&&H>=465?2:1
  h=Math.round(Math.min(H-26,Math.max(530,W/count*1.7),1000))
  w=Math.round(Math.min(W/count-(count===1?26:18),Math.max(340,h*.76),730))
  if(h<190||w<200){close(true);return}
  renderer.setPixelRatio(Math.min(2,Math.max(1,devicePixelRatio)))
  renderer.setSize(W,H,false)
  cam.left=-W/2;cam.right=W/2;cam.top=H/2;cam.bottom=-H/2;cam.updateProjectionMatrix()
  const size=clamp(Math.round(Math.min(w*.041,21)),16,21)+extra
  layout=paginate(article,short(book.ch[n].t),w,h,size)
  const offset=position*layout.offset
  at=0
  for(let i=0;i<layout.pages.length;i+=count)if(layout.pages[i][0].offset<=offset+.001)at=i
  for(const s of count===2?[-1,1]:[1]){
   box(s*(w+7)/2,0,-13,w+9,h+19,7,hue)
   box(s*(w+4)/2,0,-9,w+5,h+12,2,'#b89353')
   for(let j=5;j>0;j--)box(s*(w+j)/2,-.52*j,-j*1.5,w+j,h+j*.8,1.5,j%2?'#d6bd92':'#ab9069')
  }
  box(0,0,-9,10,h+17,9,hue)
  for(const back of [true,false,false,true])sheet(back)
  bend(sheets[0],1,0);bend(sheets[1],0,0)
 }
 function paint(t=0,dir=0){
  const [left,right,front,reverse]=sheets
  const spread=count===2,turn=dir!==0,a=dir<0?1-t:t
  let first=dir<0?prevAt:at,last=dir<0?at:prevAt
  left.visible=spread&&(!opening||t>.998)
  if(left.visible)left.material.map=texture(first,-1)
  right.material.map=texture((turn?last:at)+count-1,1)
  const shadow=Math.sin(t*Math.PI)
  left.material.color.setScalar(1-shadow*(.14+.35*t))
  right.material.color.setScalar(1-shadow*(.49-.35*t))
  front.visible=reverse.visible=turn||opening
  if(front.visible){
   front.material.map=opening?texture(0,1,true):texture(first+count-1,1)
   reverse.material.map=texture(opening?at:last,-1)
   bend(front,a,3,opening);bend(reverse,a,3,opening)
  }
  group.position.x=spread?(opening?-(1-t)*w*.5:0):-w*.5
  group.scale.x=group.scale.y=group.scale.z=1
  for(const child of group.children)if(!sheets.includes(child))child.visible=!opening||child.position.x>=0||t>.995
  renderer.render(world,cam)
 }
 function present(preserve=false){
  raf=0;busy=false;opening=false;ready=true
  const end=Math.min(layout.pages.length,at+count)
  if(!preserve||position===1)position=layout.pages[at][0].offset/layout.offset
  onProgress(n,position)
  range.disabled=layout.pages.length<=count;range.step=count;range.max=1+Math.floor((layout.pages.length-1)/count)*count;range.value=at+1;range.setAttribute('aria-valuetext','Page '+(at+1)+' of '+layout.pages.length)
  $('.kv-copy').textContent=layout.pages.slice(at,end).flat().map(row=>row.str).join(' ')
  $('.kv-bottom strong').textContent='Chapter '+(n+1)+' · '+(end>at+1?'Pages '+(at+1)+'–'+end:'Page '+end)+' of '+layout.pages.length
  $('.kv-bottom small').textContent=count===1?'Swipe or tap the page edges':'Click a page or use the arrow keys'
  $('[data-k=prev]').disabled=at===0&&n===0
  $('[data-k=next]').textContent=end===layout.pages.length&&n===book.ch.length-1?'Done':'→'
  $('[data-k=down]').disabled=extra<=-2;$('[data-k=up]').disabled=extra>=8
  for(const [key,t] of cache)if(key==='cover'||Math.abs(parseInt(key)-at)>3){t.dispose();cache.delete(key)}
  paint()
 }
 function animate(ms,fn,done){
  cancelAnimationFrame(raf)
  if(reduce.matches){done();return}
  let last=performance.now(),elapsed=0
  function run(now){
   if(disposed)return
   elapsed+=clamp(now-last,0,ms*.22);last=now
   const u=clamp(elapsed/ms)
   if(u>=1)done()
   else{fn(smooth(u));raf=requestAnimationFrame(run)}
  }
  raf=requestAnimationFrame(run)
 }
 async function show(chapter,fraction,intro=false){
  if(disposed)return
  start=null;direction=pull=0
  busy=true;ready=false;range.disabled=true;serial++;const request=serial
  cancelAnimationFrame(raf)
  n=chapter;position=fraction;select.value=String(n)
  state.hidden=false;state.textContent='Opening chapter…'
  try{
   const html=await load(book.ch[n]);if(request!==serial||disposed)return
   article=document.createElement('article');article.innerHTML=html
   setup();if(disposed)return
   state.hidden=true
   if(intro&&!reduce.matches){
    opening=true;paint(0)
    const rect=stage.getBoundingClientRect(),from=origin||{x:innerWidth/2,y:innerHeight*.65}
    canvas.animate([{transform:'translate('+(from.x-rect.left-W/2)+'px,'+(from.y-rect.top-H/2)+'px) scale(.045) rotate(-10deg)',opacity:.35},{transform:'none',opacity:1}],{duration:580,easing:'cubic-bezier(.2,.72,.2,1)'})
    animate(1430,t=>paint(smooth(clamp((t-.36)/.64))),()=>present(true))
   }else present(true)
  }catch(err){console.warn(err);close(true)}
 }
 function turn(dir){
  if(busy||disposed)return
  const next=at+dir*count
  if(next<0){if(n>0)show(n-1,1);return}
  if(next>=layout.pages.length){if(n<book.ch.length-1)show(n+1,0);else close();return}
  busy=true;range.disabled=true;prevAt=next
  animate(565,t=>paint(t,dir),()=>{at=next;present()})
 }
 function close(plain=false){
  if(disposed)return
  disposed=true;serial++;cancelAnimationFrame(raf);observer?.disconnect()
  dialog.close();dialog.remove();disposeLayout();renderer.dispose();renderer.forceContextLoss()
  if(plain)scroll(n,position);else leave()
 }
 dialog.oncancel=e=>{e.preventDefault();close()}
 dialog.onclick=e=>{
  const k=e.target.dataset.k
  if(k==='leave')close()
  if(k==='scroll')close(true)
  if(k==='next'||k==='prev')turn(k==='next'?1:-1)
  if((k==='up'||k==='down')&&!busy){extra=clamp(extra+(k==='up'?2:-2),-2,8);setup();if(!disposed)present(true)}
 }
 range.oninput=()=>{if(!busy)$('.kv-bottom strong').textContent='Page '+range.value+' of '+layout.pages.length}
 range.onchange=()=>{
  if(busy){range.value=at+1;return}
  const dest=Math.floor((+range.value-1)/count)*count
  if(Math.abs(dest-at)===count)turn(Math.sign(dest-at))
  else{at=dest;present()}
 }
 select.onchange=()=>show(+select.value,0)
 dialog.onkeydown=e=>{
  if(e.target===range||e.target===select||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}
 }
 // Follow the fingertip as the sheet bends. A short pull springs back.
 let pull=0,direction=0
 function release(commit){
  const dir=direction,t=pull
  start=null;direction=0;pull=0
  if(!dir)return
  busy=true;range.disabled=true
  animate(460*(commit?1-t:t)+65,q=>paint(t+((commit?1:0)-t)*q,dir),()=>{
   if(commit)at=prevAt
   present()
  })
 }
 canvas.onpointerdown=e=>{
  if(!busy&&e.isPrimary&&e.button===0){
   start=[e.clientX,e.clientY]
   canvas.setPointerCapture(e.pointerId)
  }
 }
 canvas.onpointermove=e=>{
  if(!start||busy||!e.isPrimary||reduce.matches)return
  const dx=e.clientX-start[0],dy=e.clientY-start[1]
  if(!direction&&(Math.abs(dx)<9||Math.abs(dx)<Math.abs(dy)))return
  const dir=direction||(dx<0?1:-1)
  const target=at+dir*count
  if(target<0||target>=layout.pages.length)return
  direction=dir;prevAt=target
  pull=clamp(-dir*dx/(w*.88),0,.98)
  if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(direction)paint(pull,direction)})
 }
 canvas.onpointercancel=()=>release(false)
 canvas.onpointerup=e=>{
  if(!start||busy||!e.isPrimary)return
  const dx=e.clientX-start[0],dy=e.clientY-start[1]
  if(direction){release(-direction*dx>Math.min(66,w*.14));return}
  start=null
  if(Math.abs(dx)>28&&Math.abs(dx)>Math.abs(dy))turn(dx<0?1:-1)
  else if(Math.hypot(dx,dy)<10)turn(e.clientX<innerWidth*(count===1?.34:.5)?-1:1)
 }
 document.body.append(dialog);dialog.showModal();$('[data-k=leave]').focus()
 observer=new ResizeObserver(()=>{
  if(!layout||disposed||W===stage.clientWidth&&H===stage.clientHeight)return
  if(!ready&&!opening)return
  cancelAnimationFrame(raf);start=null;direction=pull=0;setup();if(!disposed)present(true)
 })
 observer.observe(stage)
 show(n,position,true)
}
