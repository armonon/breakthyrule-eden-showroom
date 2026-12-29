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
 // A few seeds catch the light around the crown.
 const wind={value:0},up=new T.Vector3(0,1,0)
 const seeds=new T.BufferGeometry(),points=[]
 for(let n=0;n<82;n++)points.push(5.9*Math.sin(n*8.1),.35+8*((n*.618)%1),-2.4+4*Math.cos(n*12.7))
 seeds.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const dust=new T.Points(seeds,new T.ShaderMaterial({
  uniforms:{time:wind},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`uniform float time;varying float fade;
  void main(){vec3 p=position;float phase=time*.52+position.x*5.;
   p.xy+=vec2(sin(phase),cos(phase*.65))*.26;
   fade=.18+.17*sin(phase+position.y);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   gl_PointSize=2.8+2.*sin(phase);}`,
  fragmentShader:`varying float fade;void main(){gl_FragColor=vec4(1.,.85,.5,fade*(1.-smoothstep(.08,.5,length(gl_PointCoord-.5))));}`
 }))
 world.add(dust)
 const ray=new T.Raycaster(),pointer=new T.Vector2()
 const badges=branches.map((b,i)=>{
  const el=document.createElement('button');el.className='ko-dot';el.textContent=i+1;el.title=b.t;el.setAttribute('aria-label',b.t);el.style.setProperty('--h',b.h);el.onclick=()=>pick(i);host.append(el);return el
 })
 let scale=1,w,h,active=-1,angle=0,zoom=1,drag,frame=0,offset=0,panY=0
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 function screen(p){let v=p.clone().applyMatrix4(root.matrixWorld).project(cam);return [(v.x+1)*w/2,(1-v.y)*h/2]}
 root.children[0].material.onBeforeCompile=shader=>{
  shader.uniforms.koTime=wind
  shader.fragmentShader='varying vec3 koLocal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(diffuseColor.r>diffuseColor.g){
    float cut=sin(koLocal.x*105.+koLocal.z*87.+4.*sin(koLocal.y*4.+koLocal.z*11.));
    diffuseColor.rgb*=.83+.17*cut+.1*sin(koLocal.z*216.+koLocal.x*148.+koLocal.y*13.);
   }
  `)
  shader.vertexShader='uniform float koTime; attribute float flex; varying vec3 koLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    koLocal=position;
    float wave=sin(koTime*1.4+position.x*1.5+position.z*.5);
    float flutter=sin(koTime*3.5+position.y*3.1+position.z*2.);
    transformed.x+=smoothstep(.5,5.,position.y)*(.042*wave+.034*flex*flutter);
    transformed.y+=flex*.037*(wave+flutter*.65);
  `)
 }
 // Each move starts at the current pose, including when the previous move is interrupted.
 let route,selected,visible=true,timer,paused=false,time=0,previous=0
 const motion=host.parentElement.querySelector('[data-op=motion]')
 function moving(){return !paused&&!reduced.matches}
 function motionLabel(){motion.hidden=reduced.matches;motion.textContent=paused?'▶':'Ⅱ';motion.title=paused?'Resume breeze':'Pause breeze';motion.setAttribute('aria-label',motion.title)}
 motionLabel()
 function destination(){
  let point=selected?.group.position||anchors[active]
  if(!point)return [0,0,zoom]
  let p=point.clone().applyAxisAngle(up,angle)
  return [p.x,p.y-3.95-p.z*.115,(selected?2.65:2.02)*zoom]
 }
 function travel(duration=850){
  angle=root.rotation.y+Math.atan2(Math.sin(angle-root.rotation.y),Math.cos(angle-root.rotation.y))
  let [x,y,z]=destination()
  route={from:[offset,panY,scale,root.rotation.y],to:[x,y,z,angle],duration,start:performance.now(),arc:Math.min(.38,Math.hypot(x-offset,y-panY)*.061)}
  update()
 }
 function draw(now){
  frame=0
  if(!w||!h||!visible||document.hidden||document.querySelector('#ko-read[open],#ko-volume[open]'))return
  const dt=previous?Math.min(100,now-previous):0
  previous=now
  if(route){
   const t=moving()?Math.min(1,(now-route.start)/route.duration):1
   const u=t*t*t*(10+t*(-15+6*t)),bend=4*u*(1-u)
   let [x,y,z,a]=route.from.map((v,i)=>T.MathUtils.lerp(v,route.to[i],u))
   offset=x;panY=y+.28*route.arc*bend;scale=z*(1-route.arc*bend);root.rotation.y=a
   if(t>=1)route=null
  }
  if(moving())time+=dt*.001
  wind.value=time
  for(const f of fruit){
   f.baseRot??=f.group.rotation.z
   f.group.rotation.z=f.baseRot+.046*Math.sin(1.42*time+f.group.position.x*1.5+f.j*.26)
  }
  cam.position.x=offset;cam.position.y=6.5+panY;cam.zoom=scale;cam.updateProjectionMatrix()
  renderer.render(world,cam)
  let used=[]
  anchors.forEach((p,i)=>{
   let [x,y]=screen(p.clone().add(new T.Vector3(0,i===7?-1.08:-.73,.95)))
   let hide=active!==-1&&i!==active||x<13||x>w-13||y<13||y>h-13||used.some(([a,b])=>Math.hypot(x-a,y-b)<29)
   badges[i].hidden=hide
   if(!hide){used.push([x,y]);badges[i].style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px)'}
  })
  if(route)update()
  else if(moving())timer=setTimeout(update,Math.max(32,Math.min(160,performance.now()-now)))
 }
 function update(){clearTimeout(timer);if(!frame)frame=requestAnimationFrame(draw)}
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)update()}).observe(host)
 document.addEventListener('visibilitychange',update);document.addEventListener('ko-wake',update)
 document.querySelector('#ko-read').addEventListener('close',update)
 reduced.onchange=()=>{motionLabel();update()}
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
 canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,angle:root.rotation.y};canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{
  if(drag){if(Math.abs(e.clientX-drag.x)>3){angle=drag.angle+(e.clientX-drag.x)*4/w;route=null;root.rotation.y=angle;[offset,panY,scale]=destination();update()}return}
  let a=hit(e);canvas.style.cursor=a?'pointer':'grab';canvas.title=a?branches[a.i].books[a.j].t:'Drag to rotate';if((a||selected)!==hovered)glow(a||selected)
 }
 canvas.onpointercancel=()=>{drag=null}
 canvas.onpointerleave=()=>glow(selected)
 canvas.onpointerup=e=>{if(!drag)return;let tap=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7;drag=null;if(tap){let a=hit(e);if(a)pick(a.i,a.j,{x:e.clientX,y:e.clientY})}}
 return {focus(i,j){
   selected=fruit.find(a=>a.i===i&&a.j===j)
   active=i;angle=i<0?0:-anchors[i].x*.038;zoom=1
   glow(selected);travel()
  },control(k){
   if(k==='motion'){paused=!paused;motionLabel();update();return}
   if(k==='home'){angle=0;zoom=1;active=-1;selected=null;glow()}
   else if(k==='left'||k==='right')angle+=k==='left'?-.38:.38
   else zoom=T.MathUtils.clamp(zoom*(k==='in'?1.25:.8),.72,2.75)
   travel(k==='home'?850:390)
  }}
}
