// Geometry is seeded so every book keeps its position across visits.
import * as T from 'three'
const V=(...a)=>new T.Vector3(...a), pi=Math.PI
export function grow(counts){
 let seed=9871
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),r=()=>rand()-.5
 const root=new T.Group(),fruit=[],anchors=[],solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide})
 root.name='The Knowledge Tree'
 let pos=[],col=[],idx=[]
 function point(p,c){pos.push(p.x,p.y,p.z);col.push(c.r,c.g,c.b)}
 function flush(name){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals()
  let mesh=new T.Mesh(geo,solid);mesh.name=name;root.add(mesh);pos=[];col=[];idx=[]
 }
 function limb(path,start,end,sides=8,n=10){
  const curve=new T.CatmullRomCurve3(path),f=curve.computeFrenetFrames(n,false),base=pos.length/3
  const bark=Array.from({length:sides},()=>new T.Color().setHSL(.065+rand()*.014,.33+rand()*.13,.16+rand()*.15))
  for(let i=0;i<=n;i++){
   let t=i/n,p=curve.getPointAt(t),rad=end+(start-end)*Math.pow(1-t,1.35)
   for(let j=0;j<sides;j++){
    let a=j*2*pi/sides+t*.65,k=base+i*sides+j,l=base+i*sides+(j+1)%sides,z=rad*(1+.08*Math.sin(j*7+t*8)+r()*.08)
    point(p.clone().addScaledVector(f.normals[i],Math.cos(a)*z).addScaledVector(f.binormals[i],Math.sin(a)*z),bark[j].clone().multiplyScalar(.82+.28*rand()))
    if(i)idx.push(k-sides,l-sides,k,l-sides,l,k)
   }
  }
 }
 function leaves(p,scale=1,n=52){
  for(let i=0;i<n;i++){
   let a=rand()*pi*2,v=V(Math.cos(a),r()*1.6+.18,Math.sin(a)).normalize(),w=V(-v.z,r(),v.x).normalize()
   let b=p.clone().addScaledVector(v,rand()*.48*scale),s=(.15+rand()*.28)*scale,m=b.clone().addScaledVector(v,s*.52),k=pos.length/3
   let c=new T.Color().setHSL(.218+rand()*.14,.31+rand()*.33,.12+rand()*.24)
   point(b,c);point(m.clone().addScaledVector(w,s*.26),c);point(b.clone().addScaledVector(v,s),c);point(m.clone().addScaledVector(w,-s*.26),c);point(m.add(V(0,.05,0)),c.clone().multiplyScalar(1.18))
   idx.push(k,k+1,k+4,k+1,k+2,k+4,k+2,k+3,k+4,k+3,k,k+4)
  }
 }
 const trunk=[V(0,0,0),V(-.2,.66,.1),V(.06,1.48,0),V(-.16,2.3,-.15),V(.2,3.4,-.28),V(-.23,4.6,-.42),V(.18,5.68,-.5),V(0,6.84,-.4)]
 limb(trunk,.59,.06,24,48)
 for(let i=0;i<15;i++){
  let a=i*2.4,v=V(Math.cos(a),0,Math.sin(a)),tip=v.clone().multiplyScalar(1.1+rand()*1.1)
  limb([trunk[1].clone().addScaledVector(v,.19),v.clone().multiplyScalar(.65).setY(.21),tip.clone().multiplyScalar(.65).setY(.12),tip],.245,.014,9)
 }
 flush('Twisted trunk and roots')
 // Branch endpoints are arranged in depth in an open crown.
 const layout=[[-3.68,2.68,.5],[-2.6,3.95,1.65],[-3.64,5.05,-.65],[-2.45,6.28,.23],[-1.27,5.1,1.61],[0,7.13,.1],[1.44,6.07,1.21],[3.08,5.55,-.38],[3.83,3.92,.5],[2.7,2.56,1.14],[1.34,3.75,1.84],[-1.1,3.14,2.25],[.08,4.44,2.32]]
 const skin=new T.LatheGeometry([[0,-.75],[.28,-.9],[.57,-.87],[.83,-.6],[.98,-.19],[1,.31],[.88,.69],[.62,.87],[.39,.89],[.21,.79],[0,.59]].map(([x,y])=>new T.Vector2(x,y)),32)
 const stem=new T.CylinderGeometry(.039,.062,.58,7),leaf=new T.SphereGeometry(1,10,6)
 const twigMat=new T.MeshStandardMaterial({color:0x623011}),leafMat=new T.MeshStandardMaterial({color:0x99cf38})
 function apple(p,i,j){
  const group=new T.Group(),mat=new T.MeshStandardMaterial({color:new T.Color().setHSL((.984+rand()*.028)%1,.9,.4+rand()*.085),roughness:.24,metalness:.08})
  const body=new T.Mesh(skin,mat),stick=new T.Mesh(stem,twigMat),blade=new T.Mesh(leaf,leafMat)
  stick.position.set(.06,.9,0);stick.rotation.z=-.25;blade.position.set(.45,1.07,0);blade.scale.set(.45,.16,.24);blade.rotation.z=.48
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
   let p=anchor.clone().add(V(counts[i]>2?(j%3-1)*.55:(j-(counts[i]-1)/2)*.71,counts[i]>2?.22-Math.floor(j/3)*.64:r()*.13,.94+rand()*.09))
   limb([tip,p.clone().add(V(.05,.45,-.24)),p.clone().add(V(.02,.26,0))],.031,.012,5,5);apple(p,i,j)
  }
  flush('Bough '+(i+1))
 })
 for(let i=0;i<14;i++){
  let a=i*2.4,y=2.65+rand()*3.56,q=V(Math.cos(a)*3,y,-1.9+Math.sin(a)),base=trunk[Math.floor(y-1)]
  limb([base,base.clone().lerp(q,.55).add(V(0,-.25,0)),q],.15,.023);leaves(q,1.4,120)
 }
 for(let i=0;i<80;i++){let a=rand()*6.28,s=rand()*2;leaves(V(Math.sin(a)*s,.01,Math.cos(a)*s),.24,8)}
 flush('Back canopy and ground cover')
 let ground=new T.Mesh(new T.SphereGeometry(1,48,16),new T.MeshStandardMaterial({color:0x24391f,roughness:1}))
 ground.scale.set(2.33,.27,2.33);ground.position.y=-.21;root.add(ground)
 return {root,fruit,anchors}
}
