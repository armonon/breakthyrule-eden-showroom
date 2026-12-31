import * as T from 'three'
import {grow} from './tree.mjs'
import {sign} from './eden.mjs'
export function scene(host,branches,pick,preview){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','3D apple tree. Drag sideways to turn it. Choose a book using an apple or the branch list.')
 host.prepend(canvas)
 const compass=document.createElement('button')
 compass.className='grove-compass';compass.type='button';compass.dataset.op='home'
 compass.title='Reset tree view';compass.setAttribute('aria-label',compass.title)
 compass.innerHTML='<span aria-hidden="true">N</span><i aria-hidden="true"></i>'
 host.parentElement.append(compass)
 const small=matchMedia('(max-width:820px)')
 const world=new T.Scene(),cam=new T.OrthographicCamera(-6,6,5,-5,.1,100)
 cam.position.set(0,6.5,22);cam.lookAt(0,3.95,0)
 const {root,fruit,anchors}=grow(branches.map(b=>Math.min(6,b.books.length)),small.matches)
 root.getObjectByName('Moss').visible=false
 world.add(root,new T.HemisphereLight(0xfff6dc,0x866349,1.02))
 function lamp(x,y,z,c,p){let l=new T.DirectionalLight(c,p);l.position.set(x,y,z);world.add(l)}
 lamp(-5,10,6,0xffedcb,2.12);lamp(4,6,-5,0xffdf89,2.35);lamp(3,2,3,0xd1eaff,.52)
 // A few seeds catch the light around the crown.
 const wind={value:0},up=new T.Vector3(0,1,0)
 // Shared apple skin, with narrow red streaks and pale lenticels.
 const skin=document.createElement('canvas');skin.width=512;skin.height=256
 const ink=skin.getContext('2d')
 let seed=462,rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296)
 ink.fillStyle='#fff4dd';ink.fillRect(0,0,512,256)
 for(let k=0;k<540;k++){
  const x=rand()*512,y=rand()*256
  ink.fillStyle=rand()<.5?'#87362632':'#ffd76c31'
  ink.beginPath();ink.ellipse(x,y,rand()*4,rand()*70,.055,0,2*Math.PI);ink.fill()
 }
 for(let j=0;j<2300;j++){
  ink.fillStyle=rand()<.7?'#fffbd699':'#76372b73';ink.fillRect(rand()*512,rand()*256,1.5,1.2)
 }
 const speckle=new T.CanvasTexture(skin);speckle.colorSpace=T.SRGBColorSpace
 for(let a of fruit){
  a.body.material.map=speckle
  a.body.material.roughness=.37
  a.body.material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    float fleck=smoothstep(.89,1.,texture2D(map,vMapUv).g);
    float blush=smoothstep(.48,.99,vMapUv.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.31,.052),.38*blush);
    diffuseColor.rgb*=(.78+.22*smoothstep(.0,.26,vMapUv.y))*(1.-.24*smoothstep(.91,1.,vMapUv.y));
    diffuseColor.rgb+=vec3(.045,.031,.011)*fleck;
   `)
  }
 }
 // The root flare casts a soft contact shadow into the clearing.
 const contact=new T.Mesh(new T.PlaneGeometry(6.45,5.6),new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.012,.022,.008,.89*(1.-smoothstep(.07,.5,length(v-.5))));}'
 }))
 contact.rotation.x=-Math.PI*.5;contact.position.y=-.024;root.add(contact)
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
  const el=document.createElement('button');el.hidden=true;el.className='ko-dot';el.innerHTML=sign(b,true);el.onfocus=el.onpointerenter=()=>highlight(i);el.onblur=el.onpointerleave=()=>highlight(-1);el.dataset.label=b.t;el.title=b.t;el.setAttribute('aria-label',b.t);el.style.setProperty('--h',b.h);el.onclick=()=>pick(i);host.append(el);return el
 })
 let last=NaN,scale=1,w,h,active=-1,angle=0,zoom=1,drag,frame=0,offset=0,panY=0
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 function highlight(i){
  lit=i;last=NaN
  badges.forEach((el,k)=>el.classList.toggle('ko-highlight',i===k))
  for(let a of fruit)a.body.material.emissive.setHex(a.i===i?0xe5440a:a.i===active?0x751400:0x230000)
  update()
 }
 let lit=-1
 const light=document.createElementNS('http://www.w3.org/2000/svg','svg')
 light.setAttribute('class','branch-light');light.setAttribute('aria-hidden','true')
 host.append(light)
 function screen(p){let v=p.clone().applyMatrix4(root.matrixWorld).project(cam);return [(v.x+1)*w/2,(1-v.y)*h/2]}
 root.children[0].material.onBeforeCompile=shader=>{
  shader.uniforms.koTime=wind
  shader.fragmentShader='varying vec2 blade; varying vec3 koLocal;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(blade.y>.001){
    float edge=abs(blade.x-.5)*2.;
    float vein=1.-smoothstep(.01,.045,edge);
    float fine=abs(fract(8.*blade.y-1.65*edge)-.5);
    float contrast=1.-smoothstep(.05,.35,fwidth(blade.y)*6.);
    diffuseColor.rgb*=.91+.09*sin(koLocal.y*3.+koLocal.x*.8+koLocal.z*1.2);
    diffuseColor.rgb*=1.+contrast*(.31*vein+.11*(1.-smoothstep(.0,.08,fine)));
    if(edge>.955+.045*sin(blade.y*86.))discard;
   }else if(diffuseColor.r>diffuseColor.g){
    float cut=sin(koLocal.x*105.+koLocal.z*87.+4.*sin(koLocal.y*4.+koLocal.z*11.));
    diffuseColor.rgb*=.83+.17*cut+.1*sin(koLocal.z*216.+koLocal.x*148.+koLocal.y*13.);
   }
  `)
  shader.vertexShader='uniform float koTime; attribute float flex; varying vec2 blade; varying vec3 koLocal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    koLocal=position;blade=uv;
    float gust=.67+.33*sin(koTime*.51+position.x*.4);
    float wave=gust*sin(koTime*1.4+position.x*1.5+position.z*.5);
    float flutter=sin(koTime*3.5+position.y*3.1+position.z*2.);
    transformed.x+=smoothstep(.5,5.,position.y)*(.024*wave+.039*flex*flutter);
    transformed.y+=flex*.037*(wave+flutter*.65); transformed.z+=flex*.055*wave;
  `)
 }
 // Each move starts at the current pose, including when the previous move is interrupted.
 // Static wood and foliage share a material. Fruit transforms remain independent.
 const wood=root.children.filter(m=>m.geometry?.attributes.flex)
 const combined=new T.BufferGeometry()
 for(const name of Object.keys(wood[0].geometry.attributes)){
  const attrs=wood.map(m=>m.geometry.attributes[name])
  const array=new Float32Array(attrs.reduce((len,v)=>len+v.array.length,0))
  let off=0;for(const v of attrs){array.set(v.array,off);off+=v.array.length}
  combined.setAttribute(name,new T.BufferAttribute(array,attrs[0].itemSize))
 }
 const faces=new Uint32Array(wood.reduce((len,m)=>len+m.geometry.index.count,0))
 let face=0,base=0
 for(const m of wood){
  for(const i of m.geometry.index.array)faces[face++]=i+base
  base+=m.geometry.attributes.position.count;root.remove(m);m.geometry.dispose()
 }
 combined.setIndex(new T.BufferAttribute(faces,1))
 root.add(new T.Mesh(combined,wood[0].material))
 const batches=[0,1,2].map(slot=>{
  const ref=fruit[0].group.children[slot],mat=ref.material
  if(!slot){
   // Keep the apple shader and apply a separate color to each instance.
   const rendererMat=mat.clone()
   rendererMat.color.setHex(0xffffff);rendererMat.onBeforeCompile=mat.onBeforeCompile
   ref.userData.batchMaterial=rendererMat
  }
  const batch=new T.InstancedMesh(ref.geometry,ref.userData.batchMaterial||ref.material,fruit.length)
  batch.frustumCulled=false;root.add(batch)
  for(const a of fruit){a.group.visible=false;a.group.children[slot].updateMatrix()}
  return batch
 })
 const swing=new T.Vector3()
 const matrix=new T.Matrix4(),shade=new T.Color()
 function syncFruit(){
  for(let i=0;i<fruit.length;i++){
   const {body,group}=fruit[i]
   group.updateMatrix()
   for(let slot=0;slot<3;slot++)batches[slot].setMatrixAt(i,matrix.multiplyMatrices(group.matrix,group.children[slot].matrix))
   shade.copy(body.material.color)
   shade.multiplyScalar(.75+.25*Math.min(1,group.position.y/10)).add(body.material.emissive)
   if(active>=0&&fruit[i].i!==active)shade.multiplyScalar(.35)
   else if(i%4===1)shade.g+=.068
   else if(i%4===2)shade.multiplyScalar(.8)
   batches[0].setColorAt(i,shade)
  }
  batches[0].instanceColor.needsUpdate=true
  for(const batch of batches)batch.instanceMatrix.needsUpdate=true
 }
 let slowFrames=0,autoPaused=false,manualMotion=false
 let route,selected,visible=true,timer,paused=false,time=0,previous=0
 const motion=host.parentElement.querySelector('[data-op=motion]')
 function moving(){return !paused&&(!autoPaused||manualMotion)&&!reduced.matches}
 function motionLabel(){motion.hidden=reduced.matches;motion.textContent=paused?'▶':'Ⅱ';document.body.classList.toggle('eden-paused',paused);motion.title=paused?'Resume breeze and code':'Pause breeze and code';motion.setAttribute('aria-label',motion.title)}
 motionLabel()
 function destination(){
  let point=selected?.group.position||anchors[active]
  // Frame the fruit rather than the roots. Leave lateral room for the outer apples.
  if(!point)return [0,1.06,Math.min(1.47,Math.max(1.15,1.02*w/h))*zoom]
  let p=point.clone().applyAxisAngle(up,angle)
  return [p.x,p.y-3.95-p.z*.115,(selected?2.25:1.62)*zoom]
 }
 function travel(duration=850){
  angle=root.rotation.y+Math.atan2(Math.sin(angle-root.rotation.y),Math.cos(angle-root.rotation.y))
  let [x,y,z]=destination()
  route={from:[offset,panY,scale,root.rotation.y],to:[x,y,z,angle],duration,start:performance.now(),arc:Math.min(.38,Math.hypot(x-offset,y-panY)*.061)}
  update()
 }
 function draw(now){
  frame=0
  if(!w||!h||!visible||document.hidden||document.querySelector('#btr-reader:not([hidden])'))return
  // Leave the scene interactive on devices that cannot sustain the idle breeze.
  if(previous&&moving()&&!route&&!drag&&!autoPaused){
   slowFrames=now-previous>270?slowFrames+1:0
   if(slowFrames>=3)autoPaused=true
  }
  const dt=previous?Math.min(120,now-previous):0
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
   f.group.rotation.z=f.baseRot+.046*Math.sin(1.42*time+f.pivot.x*1.5+f.j*.26)
   f.group.position.copy(f.pivot).sub(swing.copy(f.joint).multiply(f.group.scale).applyQuaternion(f.group.quaternion))
  }
  cam.position.x=offset;cam.position.y=6.5+panY;cam.zoom=scale;cam.updateProjectionMatrix()
  syncFruit();renderer.render(world,cam)
  const pose=[root.rotation.y,cam.zoom,offset,panY,active].join('/')
  if(!route&&last===pose&&badges[0].style.transform){idle(now);return}
  compass.style.setProperty("--bearing",(-root.rotation.y)+"rad")
  last=pose
  let used=[]
  const focus=lit>=0?lit:active
  if(focus<0)light.replaceChildren()
  else{
   const [x,y]=screen(anchors[focus])
   const rays=fruit.filter(a=>a.i===focus).map(a=>{
    const [u,v]=screen(a.group.position)
    return 'M'+x+' '+y+' Q'+u+' '+y+' '+u+' '+v
   })
   light.innerHTML='<path d="M'+w/2+' '+h+' Q'+w/2+' '+y+' '+x+' '+y+' '+rays.join(' ')+'"/>'
  }
  anchors.forEach((p,i)=>{
   let [x,y]=screen(p.clone().add(new T.Vector3(0,i===7?-1.08:-.73,.95)))
   let hide=active!==-1&&i!==active||x<23||x>w-23||y<23||y>h-23||used.some(([a,b])=>Math.hypot(x-a,y-b)<48)
   badges[i].hidden=hide
   if(!hide){used.push([x,y]);badges[i].style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px)'}
  })
  if(route)update()
  else idle(now)
 }
 function idle(now){
  if(!moving())return
  const budget=small.matches?66:43,cost=performance.now()-now
  timer=setTimeout(update,Math.max(8,budget-cost-12,Math.min(210,cost*.8)))
 }
 function update(){clearTimeout(timer);if(!frame)frame=requestAnimationFrame(draw)}
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)update()},{rootMargin:'12px'}).observe(host)
 document.addEventListener('visibilitychange',update);document.addEventListener('ko-wake',update)

 reduced.onchange=()=>{motionLabel();update()}
 function resize(){
  last=NaN;w=host.clientWidth;h=host.clientHeight;if(!w||!h)return
  const ratio=Math.min(small.matches?1.35:1.65,devicePixelRatio,Math.sqrt((small.matches?340000:1200000)/(w*h)))
  renderer.setDrawingBufferSize(w,h,ratio)
  if(active<0){
   const [,lift,magnification]=destination()
   panY=lift;scale=magnification
   if(route){route.from[1]=route.to[1]=lift;route.from[2]=route.to[2]=magnification}
  }
  let tall=Math.max(10.15,10.95*h/w)
  cam.top=tall/2;cam.bottom=-cam.top;cam.right=tall*w/h/2;cam.left=-cam.right;update()
 }
 new ResizeObserver(resize).observe(host);resize()
 function hit(e){
  let box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top
  pointer.set(x/w*2-1,1-y/h*2);ray.setFromCamera(pointer,cam)
  let first=ray.intersectObject(batches[0],false)[0]
  if(first)return fruit[first.instanceId]
  let nearest,dist=e.pointerType==='touch'?19:10
  for(let apple of fruit){let [u,v]=screen(apple.group.position),d=Math.hypot(x-u,y-v);if(d<dist){nearest=apple;dist=d}}
  return nearest
 }
 let held,hovered
 function glow(item){hovered=item;for(let a of fruit){let focus=item===a;a.body.material.emissive.setHex(focus?0xff6317:a.i===active?0x751400:0x290000);a.group.scale.setScalar((a.i===7?.216:.26)*(1+.069*Math.sin(21*a.i+9*a.j))*(focus?1.2:1))}update()}
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerdown=e=>{
  if(!e.isPrimary)return
  drag={x:e.clientX,y:e.clientY,angle:root.rotation.y}
  canvas.setPointerCapture(e.pointerId)
  const a=hit(e)
  if(a&&e.pointerType!=='mouse'){
   glow(a);preview(a.i,a.j,e)
   held=setTimeout(()=>{if(drag)drag.inspect=true},360)
  }
 }
 canvas.onpointermove=e=>{
  if(drag){if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7){clearTimeout(held);preview();drag.moved=true}if(Math.abs(e.clientX-drag.x)>7){angle=drag.angle+(e.clientX-drag.x)*4/w;route=null;root.rotation.y=angle;[offset,panY,scale]=destination();update()}return}
  let a=hit(e);canvas.style.cursor=a?'pointer':'grab';if(e.pointerType==='mouse')preview(a?.i,a?.j,e);if((a||selected)!==hovered)glow(a||selected)
 }
 canvas.onpointercancel=()=>{clearTimeout(held);drag=null;preview();glow(selected)}
 canvas.onpointerleave=e=>{if(!drag&&e.pointerType==='mouse'){preview();glow(selected)}}
 canvas.onpointerup=e=>{
  if(!drag||!e.isPrimary)return
  clearTimeout(held);preview()
  let {inspect,moved}=drag;drag=null
  if(!moved){let a=hit(e);if(a&&!inspect&&e.pointerType!=='mouse')return preview(a.i,a.j,e,true);if(a)pick(a.i,a.j,{x:e.clientX,y:e.clientY,inspect})}
 }
 return {
  snapshot(){return {active,angle,zoom,selected}},
  restore(s){active=s.active;angle=s.angle;zoom=s.zoom;selected=s.selected;glow(selected);travel(540)},
  highlight,
  focus(i,j){lit=-1;
   preview();badges.forEach(el=>el.classList.remove('ko-highlight'))

   selected=fruit.find(a=>a.i===i&&a.j===j)
   last=NaN;active=i;angle=i<0?0:-anchors[i].x*.038;zoom=1
   glow(selected);travel()
  },control(k){
   if(k==='motion'){manualMotion=true;paused=!paused;motionLabel();update();return}
   if(k==='home'){angle=0;zoom=1;active=-1;selected=null;glow()}
   else if(k==='left'||k==='right')angle+=k==='left'?-.38:.38
   else zoom=T.MathUtils.clamp(zoom*(k==='in'?1.25:.8),.72,2.75)
   travel(k==='home'?850:390)
  }}
}
