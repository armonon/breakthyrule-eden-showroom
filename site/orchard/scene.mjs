import * as T from 'three'
import {grow} from './tree.mjs'
export function scene(host,branches,pick){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','3D apple tree. Drag sideways to turn it. Choose a book using an apple or the branch list.')
 host.prepend(canvas)
 const world=new T.Scene(),cam=new T.OrthographicCamera(-6,6,5,-5,.1,100)
 cam.position.set(0,6.5,22);cam.lookAt(0,3.95,0)
 const {root,fruit,anchors}=grow(branches.map(b=>b.books.length))
 world.add(root,new T.HemisphereLight(0xfff6dc,0x866349,1.02))
 function lamp(x,y,z,c,p){let l=new T.DirectionalLight(c,p);l.position.set(x,y,z);world.add(l)}
 lamp(-5,10,6,0xffedcb,2.12);lamp(4,6,-5,0xffdf89,2.35);lamp(3,2,3,0xd1eaff,.52)
 const ray=new T.Raycaster(),pointer=new T.Vector2()
 const badges=branches.map((b,i)=>{
  const el=document.createElement('button');el.className='ko-dot';el.textContent=i+1;el.title=b.t;el.setAttribute('aria-label',b.t);el.style.setProperty('--h',b.h);el.onclick=()=>pick(i);host.append(el);return el
 })
 let last=0,scale=1,w,h,active=-1,angle=0,zoom=1,drag,frame=0,offset=0,panY=0
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 function screen(p){let v=p.clone().applyMatrix4(root.matrixWorld).project(cam);return [(v.x+1)*w/2,(1-v.y)*h/2]}
 function draw(){
  frame=0
  const a=active<0?null:anchors[active],target=a?a.clone().applyAxisAngle(new T.Vector3(0,1,0),angle):null
  let tx=target?target.x:0,ty=target?target.y-3.95:0,tz=zoom*(target?1.72:1)
  const now=performance.now(),dt=Math.min(260,now-last);last=now
  let f=reduced.matches||drag?1:1-Math.exp(-dt/82)
  root.rotation.y=angle;offset+=(tx-offset)*f;panY+=(ty-panY)*f;scale+=(tz-scale)*f
  cam.position.x=offset;cam.position.y=6.5+panY;cam.zoom=scale;cam.updateProjectionMatrix()
  renderer.render(world,cam)
  let used=[]
  anchors.forEach((p,i)=>{
   let [x,y]=screen(p.clone().add(new T.Vector3(0,i===7?-1.08:-.73,.95)))
   let hide=active!==-1&&i!==active||x<13||x>w-13||y<13||y>h-13||used.some(([a,b])=>Math.hypot(x-a,y-b)<29)
   badges[i].hidden=hide
   if(!hide){used.push([x,y]);badges[i].style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px)'}
  })
  if(Math.abs(tz-scale)+Math.abs(tx-offset)+Math.abs(ty-panY)>.003)update()
 }
 function update(){if(!frame){if(performance.now()-last>300)last=performance.now()-25;frame=requestAnimationFrame(draw)}}
 function resize(){
  w=host.clientWidth;h=host.clientHeight;if(!w||!h)return
  renderer.setPixelRatio(Math.min(1.8,devicePixelRatio));renderer.setSize(w,h,false)
  let tall=Math.max(10.15,10.95*h/w)
  cam.top=tall/2;cam.bottom=-cam.top;cam.right=tall*w/h/2;cam.left=-cam.right;update()
 }
 new ResizeObserver(resize).observe(host);resize()
 function hit(e){
  let box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top
  pointer.set(x/w*2-1,1-y/h*2);ray.setFromCamera(pointer,cam)
  let first=ray.intersectObjects(fruit.map(a=>a.body),false)[0]
  if(first)return fruit.find(a=>a.body===first.object)
  let nearest,dist=e.pointerType==='touch'?19:10
  for(let apple of fruit){let [u,v]=screen(apple.group.position),d=Math.hypot(x-u,y-v);if(d<dist){nearest=apple;dist=d}}
  return nearest
 }
 let hovered
 function glow(item){hovered=item;for(let a of fruit){let focus=item===a;a.body.material.emissive.setHex(focus?0xff6317:a.i===active?0x751400:0x290000);a.group.scale.setScalar((a.i===7?.216:.26)*(focus?1.2:1))}update()}
 canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,angle};canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(drag){angle=drag.angle+(e.clientX-drag.x)*4/w;update();return}
  let a=hit(e);canvas.style.cursor=a?'pointer':'grab';canvas.title=a?branches[a.i].books[a.j].t:'Drag to rotate';if(a!==hovered)glow(a)
 }
 canvas.onpointercancel=()=>{drag=null}
 canvas.onpointerleave=()=>glow()
 canvas.onpointerup=e=>{if(!drag)return;let tap=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7;drag=null;if(tap){let a=hit(e);if(a)pick(a.i,a.j)}}
 return {focus(i,j){active=i;angle=0;zoom=1;glow(fruit.find(a=>a.i===i&&a.j===j))},control(k){if(k==='home'){angle=0;zoom=1;active=-1;glow()}else if(k==='left'||k==='right')angle+=k==='left'?-.38:.38;else zoom=T.MathUtils.clamp(zoom*(k==='in'?1.25:.8),.72,2.75);update()}}
}
