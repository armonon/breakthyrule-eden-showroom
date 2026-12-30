// Geometry is seeded so every book keeps its position across visits.
import * as T from 'three'
const V=(...a)=>new T.Vector3(...a), pi=Math.PI
export function grow(counts,compact=false){
 let seed=9871
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),r=()=>rand()-.5
 const root=new T.Group(),fruit=[],anchors=[],solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide})
 root.name='The Knowledge Tree'
 let pos=[],col=[],idx=[],flex=[],uv=[]
 function point(p,c,bend=0,u=0,v=0){uv.push(u,v);flex.push(bend);pos.push(p.x,p.y,p.z);col.push(c.r,c.g,c.b)}
 function flush(name){
  const geo=new T.BufferGeometry()
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setAttribute('flex',new T.Float32BufferAttribute(flex,1));geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals()
  let mesh=new T.Mesh(geo,solid);mesh.name=name;root.add(mesh);pos=[];col=[];idx=[];flex=[];uv=[]
 }
 function limb(path,start,end,sides=8,n=10){
  // Coarser twig cross-sections on phones. Preserve the same random sequence.
  const initialN=n,initialSides=sides
  if(compact&&start<.1){sides=4;n=3}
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
  for(let q=(4+n)*sides;q<(4+initialN)*initialSides;q++)rand()
 }
 function leaves(p,scale=1,n=52){
  // Leaves alternate along short woody spurs. The vein and two halves form a folded blade.
  const phase=p.x*5+p.z*3+p.y, axes=[]
  for(let l=0;l<5;l++){
   const a=phase+2.39996*l
   const v=V(Math.cos(a),.52+.35*Math.sin(a*2),Math.sin(a)).normalize()
   axes.push(v)
   if(compact&&l%2===1)continue
   const k=pos.length/3,off=V(-v.z,0,v.x).multiplyScalar(.014*scale)
   const c=new T.Color(0x685033)
   point(p.clone().add(off),c);point(p.clone().sub(off),c)
   point(p.clone().addScaledVector(v,.52*scale),c,.25);idx.push(k,k+1,k+2)
  }
  for(let i=0;i<n;i++){
   let a=phase+i*2.39996+rand()*.44,axis=axes[i%5]
   let v=V(Math.cos(a),r()*1.25+.18,Math.sin(a)).addScaledVector(axis,.82).normalize()
   let w=V(-v.z,r()*.72,v.x).normalize()
   let b=p.clone().addScaledVector(axis,(.045+.46*rand())*scale)
   let size=(.23+rand()*.26)*scale,k=pos.length/3
   const tint=rand(),sat=rand(),val=rand(),light=rand()
   if(compact&&(i%5===1||i%5===3))continue
   const c=new T.Color().setHSL(.204+.104*tint,.39+.31*sat,.145+.164*val)
   c.multiplyScalar(Math.max(.37,.67+.4*light+.23*v.y+.11*p.z))
   point(b,c.clone().multiplyScalar(.52),.06,.5,0)
   let rows=compact?1:3
   for(let t=1;t<=rows;t++){
    const u=t/(rows+1),sag=.21*u*u
    const center=b.clone().addScaledVector(v,size*u).add(V(0,-size*sag,0))
    const width=size*.265*Math.pow(Math.sin(u*pi),.78)*(1.13-u*.24)
    const twist=w.clone().multiplyScalar(width);twist.y+=size*.035*Math.sin(a+4*u)
    point(center.clone().add(twist),c,u,1,u)
    point(center.clone().add(V(0,size*.078,0)),c.clone().multiplyScalar(1.22),u,.5,u)
    point(center.clone().sub(twist),c.clone().multiplyScalar(.8),u,0,u)
    const j=k+1+(t-1)*3
    if(t===1)idx.push(k,j,j+1,k,j+1,j+2)
    else idx.push(j-3,j,j+1,j-3,j+1,j-2,j-2,j+1,j+2,j-2,j+2,j-1)
   }
   const end=pos.length/3
   point(b.clone().addScaledVector(v,size).add(V(0,-size*.21,0)),c.clone().multiplyScalar(1.1),1,.5,1)
   idx.push(end-3,end,end-2,end-2,end,end-1)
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
 const skin=new T.LatheGeometry([[0,-.75],[.28,-.9],[.57,-.87],[.83,-.6],[.98,-.19],[1,.31],[.88,.69],[.62,.87],[.39,.89],[.21,.79],[0,.59]].map(([x,y])=>new T.Vector2(x,y)),compact?18:32)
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
 const stem=new T.CylinderGeometry(.039,.062,.58,7),leaf=new T.SphereGeometry(1,compact?6:10,compact?4:6)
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
  // Transform the actual stem tip into branch coordinates.
  const joint=V(0,.29,0).applyQuaternion(stick.quaternion).add(stick.position)
  const pivot=joint.clone().multiply(group.scale).applyQuaternion(group.quaternion).add(p)
  fruit.push({group,body,i,j,joint,pivot})
  return pivot
 }
 layout.forEach(([x,y,z],i)=>{
  const anchor=V(x,y,z),tip=V(x,y+.4,z-.34),start=trunk[Math.max(1,Math.floor(y-1.65))],mid=start.clone().lerp(tip,.54).add(V(r()*.65,-.27,r()*.36))
  anchors.push(anchor)
  const fork=start.clone().lerp(mid,.44).add(V((i%2?-.2:.17),.18,.14*Math.sin(i)))
  limb([start,fork,mid,tip.clone().lerp(mid,.26).add(V(.18,.08,-.23)),tip],.225,.043,11,16)
  for(let t=0;t<12;t++){
   let a=t*2.4,dist=.45+rand()*.61,end=tip.clone().add(V(Math.cos(a)*dist,r()*.86+.13,Math.sin(a)*.63-.48)),base=t%3?tip:mid
   limb([base,base.clone().lerp(end,.6).add(V(.14*r(),.25,.12)),end],.048,.009,5,5)
   leaves(end,.75+rand()*.5,39)
  }
  for(let j=0;j<counts[i];j++){
   let p=anchor.clone().add(V(counts[i]>2?(j%3-1)*.61:(j-(counts[i]-1)/2)*.71,counts[i]>2?.23-Math.floor(j/3)*.64+Math.sin(j*3.7)*.11:r()*.27,.96+rand()*.12))
   const pivot=apple(p,i,j)
   limb([tip,pivot.clone().add(V(.025,.17,-.24)),pivot],.041,.013,5,5)
  }
  // Short fruiting spurs with lateral leaves framing each pedicel.
  const before=seed
  for(const a of fruit.filter(item=>item.i===i)){
   let p=a.group.position
   const q=a.pivot
   for(let sign of [-1,1]){
    const end=q.clone().add(V(sign*.24,.13+rand()*.13,-.08))
    limb([q,q.clone().lerp(end,.5).add(V(0,.036,0)),end],.013,.004,4,3)
    leaves(end,.36,compact?4:6)
   }
  }
  seed=before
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
