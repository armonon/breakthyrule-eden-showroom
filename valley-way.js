'use strict';
// The way down to the black box (black-box.js has the valley's shape): scanned stones on the flat, steps of cut stone
// down the side of the bowl, a paved landing at the entrance, boulders and shrubs at the edges, and grass on the slopes.
// Nothing here is solid: feet follow edenValley.height(), and every tread lies within a hand of it.
(()=>{
 const V=window.edenValley;if(!V)return;
 const top=V.path[V.path.length-1],door=[V.x+4.72,V.z-2.25],line=[...V.path,door],hash=n=>{const t=Math.sin(n*127.1)*43758.5453;return t-Math.floor(t);};
 const toLine=(px,pz)=>{let best=1e9;for(let i=1;i<line.length;i++){const [ax,az]=line[i-1],dx=line[i][0]-ax,dz=line[i][1]-az,t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz)));best=Math.min(best,Math.hypot(px-ax-dx*t,pz-az-dz*t));}return best;};
 // Where grass keeps off: the way itself, the box and its landing. It thins out towards the floor of the bowl.
 V.bare=(px,pz)=>{const d=Math.hypot(px-V.x,pz-V.z);if(toLine(px,pz)<1.12||Math.abs(px-V.x)<4.75&&Math.abs(pz-V.z)<4.75||px>V.x+4&&px<V.x+6.7&&Math.abs(pz-door[1])<1.7)return true;
  return d<V.floor+1.5&&hash(Math.floor(px*1.7)*13+Math.floor(pz*1.7)*7)<.45*(1-Math.max(0,d-V.floor)/1.5);};
 // How the ground leans, for tufts on the slope: the normal of height(), or null where it is flat.
 V.lean=(px,pz,out)=>{const d=Math.hypot(px-V.x,pz-V.z);if(d<V.floor+.2||d>V.rim-.2)return null;const e=.15;return out.set(V.height(px-e,pz)-V.height(px+e,pz),2*e,V.height(px,pz-e)-V.height(px,pz+e)).normalize();};
 // The bowl is only 30 m across and the ground's grid is 2.4 m, so its cells there are cut four times finer: the drawn
 // ground is then where the feet are. All heights along the seam are zero, so it cannot open.
 V.refine=(T,plane,size,cells,lift,cut=4)=>{const step=size/cells,p=plane.attributes.position,n=plane.attributes.normal,uv=plane.attributes.uv,ix=plane.index.array,keep=[],P=Array.from(p.array),U=Array.from(uv.array),N=Array.from(n.array);
  for(let r=0;r<cells;r++)for(let c=0;c<cells;c++){const at=(r*cells+c)*6,x0=-size/2+c*step,z0=-size/2+r*step,dx=Math.max(x0-V.x,V.x-x0-step,0),dz=Math.max(z0-V.z,V.z-z0-step,0);
   if(Math.hypot(dx,dz)>V.rim){for(let k=0;k<6;k++)keep.push(ix[at+k]);continue;}
   const base=P.length/3;for(let j=0;j<=cut;j++)for(let i=0;i<=cut;i++){const x=x0+step*i/cut,z=z0+step*j/cut;P.push(x,-z,lift(x,z));N.push(0,0,1);U.push(x/size+.5,.5-z/size);}
   for(let j=0;j<cut;j++)for(let i=0;i<cut;i++){const a=base+j*(cut+1)+i,b=a+cut+1;keep.push(a,b,a+1,b,b+1,a+1);}}
  plane.setAttribute('position',new T.Float32BufferAttribute(P,3));plane.setAttribute('normal',new T.Float32BufferAttribute(N,3));plane.setAttribute('uv',new T.Float32BufferAttribute(U,2));plane.setIndex(keep);};

 window.createValleyWay=function(T,garden,{stone,shape,stones,spots,flora,mobile=false}){
  const root=new T.Group();root.name='Valley steps';garden.add(root);spots.valley=[];spots.boulders=[];
  const edge=window.edenCourt?.rect;// (clear of the court's kerb, which the path runs beside)
  const slab=(x,z,k,s=1)=>{if(edge&&z>edge.z0-1)x=Math.min(x,edge.x0-.74);const m=new T.Mesh(shape,stone);m.position.set(x,V.height(x,z)-.015,z);m.scale.set((.45+hash(k+80)*.13)*s,1,(.38+hash(k+120)*.12)*s);m.rotation.y=hash(k+160)*6.28;m.receiveShadow=true;stones.add(m);spots.valley.push(m);};
  // On the flat: two stones abreast, as on the garden's other paths.
  const curve=new T.CatmullRomCurve3(V.path.map(([x,z])=>new T.Vector3(x,0,z))),n=Math.round(curve.getLength()/.9);
  for(let i=0;i<n;i++)for(const s of [-1,1]){const k=i*2+(s+1)/2+400,p=curve.getPointAt(i/n),t=curve.getTangentAt(i/n),o=s*.46;slab(p.x-t.z*o+(hash(k)-.5)*.14,p.z+t.x*o+(hash(k+40)-.5)*.2,k);}
  // The steps: one for every RISE of the slope, each two or three blocks wide with the joints never in line.
  const RISE=.17,W=2.1,dx=door[0]-top[0],dz=door[1]-top[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,turn=Math.atan2(ux,uz),at=t=>V.height(top[0]+ux*t,top[1]+uz*t);
  const fronts=[];for(let t=0,h=-RISE/2;t<L-1.2;t+=.01)if(at(t)<h){fronts.push([t,h+RISE/2]);h-=RISE;}
  // A block: x -.5 to .5 (stretched to its width), front at z 0, a worn nose, sides a little out of true.
  const block=v=>{const pr=[[-.62,0],[-.05,0],[-.018,-.012],[0,-.045],[-.006,-.34],[-.62,-.34]],xs=mobile?[-.5,-.46,0,.46,.5]:[-.5,-.47,-.3,-.1,.12,.31,.47,.5],P=[],U=[],I=[],ring=pr.length;
   xs.forEach((x,i)=>{const end=i===0||i===xs.length-1;pr.forEach(([z,y],j)=>{const w=hash(v*91+i*7+j*3)-.5,front=j>0&&j<5;P.push(x,y+(j<4?w*.014:0)-(end&&j<4?.016:0),z+(front?w*.03:0)-(end&&front?.014:0));});});
   const Q=[],V3=i=>P.slice(i*3,i*3+3);for(let i=0;i<xs.length-1;i++)for(let j=0;j<ring-1;j++){const a=i*ring+j,b=a+ring;Q.push([a,a+1,b],[b,a+1,b+1]);}
   for(const [o,flip] of [[0,false],[(xs.length-1)*ring,true]])for(let j=1;j<ring-1;j++)Q.push(flip?[o,o+j,o+j+1]:[o,o+j+1,o+j]);
   const g=new T.BufferGeometry(),A=[],N=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();for(const q of Q){const [p0,p1,p2]=q.map(V3);a.fromArray(p0);b.fromArray(p1).sub(a);c.fromArray(p2).sub(a);N.crossVectors(b,c);const up=Math.abs(N.y)>Math.max(Math.abs(N.x),Math.abs(N.z)),side=!up&&Math.abs(N.x)>Math.abs(N.z);for(const p of [p0,p1,p2]){A.push(...p);U.push((side?p[2]:p[0])*.75+v*.37,(up?p[2]:p[1])*.75+v*.21);}}
   g.setAttribute('position',new T.Float32BufferAttribute(A,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.computeVertexNormals();return g;};
  const m4=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),pos=new T.Vector3(),scl=new T.Vector3(),col=new T.Color(),lists=[[],[]];
  const lay=(across,t,y,w,k,tilt=1)=>{pos.set(top[0]+ux*t+uz*across,y,top[1]+uz*t-ux*across);q.setFromEuler(e.set((hash(k)-.5)*.02*tilt,turn+(hash(k+3)-.5)*.03*tilt,(hash(k+5)-.5)*.02*tilt));scl.set(w,1,1);lists[k%2].push([m4.compose(pos,q,scl).clone(),.74+hash(k+9)*.24]);};
  fronts.forEach(([t,y],i)=>{const cuts=i%3===1?[.36+hash(i)*.08,.7+hash(i+50)*.06]:[.42+(i%2?.16:0)+hash(i)*.05],ends=[0,...cuts,1],wide=W+(hash(i+70)-.5)*.18;
   for(let c=1;c<ends.length;c++){const a=(ends[c-1]-.5)*wide,b=(ends[c]-.5)*wide;lay((a+b)/2,t+.13,y-.09,b-a-.018,i*5+c);}});
  // The landing before the entrance: three courses of the same stone laid level with the floor.
  for(let r=0;r<4;r++){const ends=r%2?[0,.3,.66,1]:[0,.48,1];for(let c=1;c<ends.length;c++){const a=(ends[c-1]-.5)*2.7,b=(ends[c]-.5)*2.7;lay((a+b)/2,L-1.62+r*.6,-V.depth-.035,b-a-.02,900+r*5+c,.4);}}
  lists.forEach((list,v)=>{const mesh=new T.InstancedMesh(block(v+1),stone,list.length);list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,col.setRGB(c,c*.975,c*.92));});mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=true;mesh.name='Valley step blocks';root.add(mesh);});
  // Boulders shoulder the steps where the slope is cut; eden-photoreal.js swaps them for the scanned rocks.
  const rock=new T.DodecahedronGeometry(1,1);
  for(let i=0;i<(mobile?14:22);i++){const s=i%2?1:-1,t=1.2+(L-2.4)*(i+.5+(hash(i+300)-.5)*.7)/(mobile?14:22),a=s*(W/2+.22+hash(i+310)*.34),x=top[0]+ux*t+uz*a,z=top[1]+uz*t-ux*a,k=.16+hash(i+320)**2*.4,m=new T.Mesh(rock,stone);
   m.position.set(x,V.height(x,z)-.02,z);m.scale.set(k,k*.7,k);m.rotation.set(hash(i)*3,hash(i+1)*6,hash(i+2)*3);m.castShadow=m.receiveShadow=true;stones.add(m);spots.boulders.push(m);}
  // Shrubs at the foot of the bowl and flowers beside the steps. Seen from the rim they frame the box, never the door.
  const shrubs=[],flowers=[];for(let i=0;i<(mobile?18:22);i++){const a=i/(mobile?18:22)*6.283+(hash(i+400)-.5)*.2,r=V.floor+1.1+hash(i+410)*2.6,x=V.x+Math.cos(a)*r,z=V.z+Math.sin(a)*r;if(toLine(x,z)<2.3)continue;shrubs.push({x,y:V.height(x,z)-.12,z,s:.55+hash(i+420)*.5,a:hash(i+430)*6.28});}
  for(let i=0;i<(mobile?8:14);i++){const s=i%2?1:-1,t=.4+(L-2)*(i+.5)/(mobile?8:14),a=s*(W/2+.85+hash(i+500)*.8),x=top[0]+ux*t+uz*a,z=top[1]+uz*t-ux*a;if(t<1.6||toLine(x,z)<1.7)continue;flowers.push({x,y:V.height(x,z)-.06,z,s:.75+hash(i+510)*.35,a:hash(i+520)*6.28,kind:[4,1,0][i%3]});}
  flora?.hedge?.(root,shrubs);flora?.potted?.(root,flowers);
  return root;};
})();
