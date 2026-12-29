// Geometry is seeded so every book keeps its position across visits.
import * as T from 'three'
const V=(...a)=>new T.Vector3(...a), pi=Math.PI
export function grow(counts,compact=false){
 let seed=9871
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),r=()=>rand()-.5
 const root=new T.Group(),fruit=[],anchors=[],solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide})
 root.name='The Knowledge Tree'
 let pos=[],col=[],idx=[],flex=[]
 function point(p,c,bend=0){flex.push(bend);pos.push(p.x,p.y,p.z);col.push(c.r,c.g,c.b)}
 function flush(name){
  const geo=new T.BufferGeometry()
  geo.setAttribute('flex',new T.Float32BufferAttribute(flex,1));geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals()
  let mesh=new T.Mesh(geo,solid);mesh.name=name;root.add(mesh);pos=[];col=[];idx=[];flex=[]
 }
 function limb(path,start,end,sides=8,n=10){
  const curve=new T.CatmullRomCurve3(path),f=curve.computeFrenetFrames(n,false),base=pos.length/3
  const bark=Array.from({length:sides},()=>new T.Color().setHSL(.065+rand()*.014,.33+rand()*.13,.16+rand()*.15))
  for(let i=0;i<=n;i++){
   let t=i/n,p=curve.getPointAt(t),rad=end+(start-end)*Math.pow(1-t,1.21)
   for(let j=0;j<sides;j++){
    let a=j*2*pi/sides+t*.65,k=base+i*sides+j,l=base+i*sides+(j+1)%sides,z=rad*(1+.105*Math.sin(j*7+t*8)+r()*.092)
    point(p.clone().addScaledVector(f.normals[i],Math.cos(a)*z).addScaledVector(f.binormals[i],Math.sin(a)*z),bark[j].clone().multiplyScalar(.82+.28*rand()))
    if(i)idx.push(k-sides,l-sides,k,l-sides,l,k)
   }
  }
 }
 function leaves(p,scale=1,n=52){
  for(let i=0;i<n;i++){
   let a=rand()*pi*2,v=V(Math.cos(a),r()*1.6+.18,Math.sin(a)).normalize(),w=V(-v.z,r(),v.x).normalize()
   let b=p.clone().addScaledVector(v,rand()*.48*scale),s=(.19+rand()*.29)*scale,m=b.clone().addScaledVector(v,s*.52),k=pos.length/3
   let c=new T.Color().setHSL(.198+rand()*.144,.37+rand()*.34,.147+rand()*.205)
   // Fold each blade down from a raised midrib and shade its base.
   let lit=.58+.50*rand()+.18*v.y+.09*p.z
   c.multiplyScalar(Math.max(.32,lit))
   if(compact&&i%3===2)continue
   point(b,c.clone().multiplyScalar(.49),.12)
   for(let row=0;row<2;row++){
    let f=row?.68:.31,center=b.clone().addScaledVector(v,s*f),width=s*(row?.188:.236)
    point(center.clone().addScaledVector(w,width),c,f)
    point(center.clone().add(V(0,s*.085,0)),c.clone().multiplyScalar(1.18),f)
    point(center.clone().addScaledVector(w,-width),c.clone().multiplyScalar(.81),f)
   }
   point(b.clone().addScaledVector(v,s).add(V(0,-s*.13,0)),c.clone().multiplyScalar(1.27),1)
   for(let j of [0,1,2,0,2,3,1,4,5,1,5,2,2,5,6,2,6,3,4,7,5,5,7,6])idx.push(k+j)
  }
 }
 const trunk=[V(0,0,0),V(-.2,.66,.1),V(.06,1.48,0),V(-.16,2.3,-.15),V(.2,3.4,-.28),V(-.23,4.6,-.42),V(.18,5.68,-.5),V(0,6.84,-.4)]
 limb(trunk,.61,.06,36,62)
 for(let i=0;i<15;i++){
  let a=i*2.4,v=V(Math.cos(a),0,Math.sin(a)),tip=v.clone().multiplyScalar(1.1+rand()*1.1)
  limb([trunk[1].clone().addScaledVector(v,.19),v.clone().multiplyScalar(.65).setY(.21),tip.clone().multiplyScalar(.65).setY(.12),tip],.245,.014,9)
 }
 flush('Twisted trunk and roots')
 // Branch endpoints are arranged in depth in an open crown.
 const layout=[[-3.68,2.68,.5],[-2.6,3.95,1.65],[-3.64,5.05,-.65],[-2.45,6.28,.23],[-1.27,5.1,1.61],[0,7.13,.1],[1.44,6.07,1.21],[3.08,5.55,-.38],[3.83,3.92,.5],[2.7,2.56,1.14],[1.34,3.75,1.84],[-1.1,3.14,2.25],[.08,4.44,2.32]]
 const skin=new T.LatheGeometry([[0,-.75],[.28,-.9],[.57,-.87],[.83,-.6],[.98,-.19],[1,.31],[.88,.69],[.62,.87],[.39,.89],[.21,.79],[0,.59]].map(([x,y])=>new T.Vector2(x,y)),32)
 // Five slight lobes around the calyx keep the apples from reading as spheres.
 const vertices=skin.attributes.position
 for(let k=0;k<vertices.count;k++){
  const x=vertices.getX(k),y=vertices.getY(k),z=vertices.getZ(k),d=Math.cos(Math.atan2(z,x)*5)
  vertices.setXYZ(k,x*(1+.029*d),y*(1+.048*d*Math.hypot(x,z)),z*(1+.029*d))
 }
 skin.computeVertexNormals()
 const normals=skin.attributes.normal
 for(let i=0;i<vertices.count;i++){
  if(Math.hypot(vertices.getX(i),vertices.getZ(i))<.0001)normals.setXYZ(i,0,Math.sign(vertices.getY(i)),0)
 }
 const stem=new T.CylinderGeometry(.039,.062,.58,7),leaf=new T.SphereGeometry(1,10,6)
 const bladeV=leaf.attributes.position
 for(let i=0;i<bladeV.count;i++){
  let x=bladeV.getX(i),y=bladeV.getY(i),z=bladeV.getZ(i)
  bladeV.setXYZ(i,x,y*(1.06-x*x)*.28+.18*Math.sin(x*3),z*(1.06-x*x))
 }
 leaf.computeVertexNormals()
 const twigMat=new T.MeshStandardMaterial({color:0x623011}),leafMat=new T.MeshStandardMaterial({color:0x99cf38})
 function apple(p,i,j){
  const group=new T.Group(),mat=new T.MeshStandardMaterial({color:new T.Color().setHSL((.984+rand()*.028)%1,.9,.4+rand()*.085),roughness:.32,metalness:.018})
  const body=new T.Mesh(skin,mat),stick=new T.Mesh(stem,twigMat),blade=new T.Mesh(leaf,leafMat)
  stick.position.set(.06,.9,0);stick.rotation.z=-.25;blade.position.set(.63,1.22,0);blade.scale.set(.68,.32,.28);blade.rotation.z=.48;blade.rotation.x=.8
  group.add(body,stick,blade);group.position.copy(p);group.rotation.set(.15,r()*1.9,r()*.3)
  group.scale.setScalar(i===7?.216:.26);group.name='Branch '+(i+1)+' • Book '+(j+1);root.add(group)
  fruit.push({group,body,i,j})
 }
 layout.forEach(([x,y,z],i)=>{
  const anchor=V(x,y,z),tip=V(x,y+.4,z-.34),start=trunk[Math.max(1,Math.floor(y-1.65))],mid=start.clone().lerp(tip,.54).add(V(r()*.65,-.27,r()*.36))
  anchors.push(anchor)
  limb([start,mid,tip.clone().lerp(mid,.26).add(V(.18,.08,-.23)),tip],.21,.043,11,16)
  for(let t=0;t<12;t++){
   let a=t*2.4,dist=.45+rand()*.61,end=tip.clone().add(V(Math.cos(a)*dist,r()*.86+.13,Math.sin(a)*.63-.48)),base=t%3?tip:mid
   limb([base,base.clone().lerp(end,.6).add(V(.14*r(),.25,.12)),end],.048,.009,5,5)
   leaves(end,.75+rand()*.5,39)
  }
  for(let j=0;j<counts[i];j++){
   let p=anchor.clone().add(V(counts[i]>2?(j%3-1)*.61:(j-(counts[i]-1)/2)*.71,counts[i]>2?.23-Math.floor(j/3)*.64+Math.sin(j*3.7)*.11:r()*.27,.96+rand()*.12))
   limb([tip,p.clone().add(V(.05,.45,-.24)),p.clone().add(V(.02,.26,0))],.031,.012,5,5);apple(p,i,j)
  }
  flush('Bough '+(i+1))
 })
 for(let i=0;i<14;i++){
  let a=i*2.4,y=2.65+rand()*3.56,q=V(Math.cos(a)*3,y,-1.9+Math.sin(a)),base=trunk[Math.floor(y-1)]
  limb([base,base.clone().lerp(q,.55).add(V(0,-.25,0)),q],.15,.023);leaves(q,1.4,120)
 }
 for(let i=0;i<80;i++){let a=rand()*6.28,s=rand()*2;leaves(V(Math.sin(a)*s,.01,Math.cos(a)*s),.24,8)}
 // Uneven grass tufts around exposed roots.
 for(let k=0;k<600;k++){
  let a=k*2.39996,d=Math.sqrt(rand())*2.28,x=Math.cos(a)*d,z=Math.sin(a)*d,y=.27*Math.sqrt(1-(d/2.33)**2)-.215
  let shade=new T.Color().setHSL(.215+r()*.105,.45,.12+rand()*.18)
  for(let j=0;j<4;j++){
   let b=pos.length/3,u=r()*.15,v=r()*.15
   point(V(x-.018,y,z),shade);point(V(x+.018,y,z+.015),shade)
   point(V(x+u,y+.055+rand()*.135,z+v),shade.clone().multiplyScalar(1.8),.45)
   idx.push(b,b+1,b+2)
  }
 }
 flush('Back canopy and ground cover')
 // Break up the bare scaffold with short crooked shoots and leaf fans.
 for(let i=0;i<31;i++){
  const x=(i%2?-1:1)*(.58+rand()*2.45),y=2.72+rand()*3.4,z=rand()*1.65-.25
  const mid=V(x*.51,y-.52,z*.65),tip=V(x,y,z)
  limb([trunk[2+Math.floor((y-2.7)*.68)],mid,tip.clone().add(V(-.27,.05,-.2)),tip],.086,.014,6,8)
  for(let j=0;j<3;j++)leaves(tip.clone().add(V(r()*.68,r()*.38,r()*.78)),.72,25)
 }
 flush('Young shoots')
 let ground=new T.Mesh(new T.SphereGeometry(1,48,16),new T.MeshStandardMaterial({color:0x24391f,roughness:1}))
 ground.scale.set(2.33,.27,2.33);ground.position.y=-.21;ground.name='Moss';root.add(ground)
 // Prune only the leaves in front of the picking zone at the default angle.
 for(const m of root.children){
  const q=m.geometry?.attributes.position,flex=m.geometry?.attributes.flex
  if(!flex)continue
  const vertices=m.geometry.index.array,kept=[]
  for(let k=0;k<vertices.length;k+=3){
   const i=vertices[k],j=vertices[k+1],l=vertices[k+2]
   if(flex.getX(i)>0){
    const x=(q.getX(i)+q.getX(j)+q.getX(l))/3,y=(q.getY(i)+q.getY(j)+q.getY(l))/3,z=(q.getZ(i)+q.getZ(j)+q.getZ(l))/3
    if(fruit.some(f=>{
     const p=f.group.position
     return z>p.z-.05&&Math.abs(x-p.x)<.34&&(x-p.x)**2+(y-p.y-(z-p.z)*.115)**2<.108
    }))continue
   }
   kept.push(i,j,l)
  }
  m.geometry.setIndex(kept)
 }
 // Bake soft canopy shadows once into vertex colors. No real-time shadow map.
 const shadow=new Float32Array(144*144)
 function cell(x,y,z){
  const u=Math.floor((x+y*.51+6)*8),v=Math.floor((z-y*.6+10)*8)
  return u+144*v
 }
 root.children.filter(m=>m.geometry?.attributes.flex).forEach(m=>{
  let {position:q,color,flex}=m.geometry.attributes
  for(let i=0;i<q.count;i++){
   const x=q.getX(i),y=q.getY(i),z=q.getZ(i),c=cell(x,y,z)
   if(flex.getX(i)>.45)shadow[c]=Math.max(shadow[c],y)
  }
 })
 root.children.filter(m=>m.geometry?.attributes.flex).forEach(m=>{
  let {position:q,color,flex}=m.geometry.attributes
  for(let i=0;i<q.count;i++){
   let x=q.getX(i),y=q.getY(i),z=q.getZ(i),c=cell(x,y,z),light=1
   for(let d of [0,1,-1,144,-144])light-=Math.min(.114,Math.max(0,(shadow[c+d]-y-.12)*.088))
   if(!flex.getX(i))light*=.76+.1*Math.sin(x*76+Math.sin(y*3)+z*54)
   color.setXYZ(i,color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light)
  }
 })
 return {root,fruit,anchors}
}
