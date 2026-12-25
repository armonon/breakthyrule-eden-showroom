'use strict';
// Landmark destruction: the district's modelled buildings break apart, procedurally and cheaply.
//
// No pre-cut models and no cutting of geometry. When a landmark's model arrives, its triangles are sorted into a grid of
// cells (C metres): one pass over the triangles, in idle time, that reorders each mesh's index buffer by cell. The
// building draws exactly as before (same meshes, same draw calls). Then:
//  - a blast takes health from the cells in reach; a cell with none left goes, and its piece of the real facade flies
//    off as a solid chunk;
//  - whatever is no longer joined to the ground through standing cells breaks away in blocks and falls;
//  - a falling chunk is the building's own triangles: a mesh that shares the landmark's vertex buffers and has an index
//    buffer of its own (nothing is copied but indices). It lands, shatters into stone fragments and dust, crushes
//    whoever is under it, and leaves rubble;
//  - the standing building simply leaves out the cells that have gone (its index buffer is rebuilt from the sorted one).
//  - when more than half of a building's ground floor has gone (or it takes its last strike), what still stands goes as
//    one piece: it tips over its last standing edge towards the missing side, faster and faster, lands along the street
//    in dust and rubble, crushing what it falls on, and lies there as a ruin you can climb and take cover behind;
// reset() puts every building back (the arena's Matrix reboot). Phones get fewer moving chunks and fragments.
//
//   const breaker = createLandmarkBreaker({T, phone, onChange, hurt, sound});
//   breaker.attach(site, scene);  breaker.blast(point, radius, power);  breaker.update(dt);  breaker.reset();
// What the residents build breaks through a breaker of its own (nu-apple-ruin.js): `cell` is the size of its cells, and a
// site may set `strikes` (hits to bring it down), `floor` (the height it stands at; `land`: where its pieces end up),
// `color` (of its rubble), `flat` (it falls in on itself instead of toppling) and `clear(dir, height)` (is there room for
// it to topple that way), `keep` (pieces of so many cells lie where they fall) and `shard` (the shape of its rubble as
// [long, high, deep]: bricks, boards). A mesh marked noBreak stays out of it; noBack: a closed shape, no inside to show. place(site, scene) takes it on at once, heal(id, n) puts cells back from the foot up, sweep(id)
// takes one fallen piece away, fall(id) brings it down, remove(id) forgets it. listeners: {blast(p, radius, power, how),
// reset()} hear every blast and the reboot.
(function(root){
 // A building takes STRIKES rocket-sized hits (ROCKET: a rocket's blast power) before it comes down whole; gunfire never
 // reaches it here (bullets only chip and mark the stone, in combat.js). Single hits still blow holes.
 const HP=100,SPAN=7,STRIKES=10,ROCKET=252,TOPPLE_BASE=.5;
 // Debris never stops a shot (and shattered pieces must never be tested: their shared buffers are gone).
 const noHit=()=>{};
 root.createLandmarkBreaker=function({T,phone=false,onChange=null,hurt=null,sound=null,draw=null,cell:C=1.5}={}){
  const floorOf=st=>st.site.land??st.site.floor??0,strikesOf=st=>st.site.strikes||STRIKES,listeners=new Set();
  const adopted=new Map(),sites=new Map(),log=[],LOG_MAX=600,chunks=[],ruins=[],topples=[],MAX_RUINS=phone?6:18,MAX_CHUNKS=phone?8:26,MAX_FRAGS=phone?70:240,MAX_DUST=phone?6:16;
  const v=new T.Vector3(),w=new T.Vector3(),q=new T.Quaternion(),m4=new T.Matrix4(),tint=new T.Color();
  // ------------------------------------------------------------------ indexing a landmark
  function index(st){
   // The model may have been unloaded (detach) before this idle-time work began; it is attached anew when it returns.
   const {scene}=st;if(!scene)return false;scene.updateMatrixWorld(true);
   const inv=new T.Matrix4().copy(scene.matrixWorld).invert(),box=new T.Box3(),bb=new T.Box3(),meshes=[];
   scene.traverse(o=>{if(!o.isMesh||!o.geometry?.index||o.isSkinnedMesh||o.isInstancedMesh||o.userData.noBreak)return;o.geometry.computeBoundingBox();
    const local=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);bb.copy(o.geometry.boundingBox).applyMatrix4(local);box.union(bb);meshes.push({mesh:o,local});});
   if(!meshes.length)return false;
   const x0=box.min.x-.01,y0=(st.site.floor!=null?box.min.y:Math.min(0,box.min.y))-.01,z0=box.min.z-.01;
   const NX=Math.max(1,Math.ceil((box.max.x-x0)/C)),NY=Math.max(1,Math.ceil((box.max.y-y0)/C)),NZ=Math.max(1,Math.ceil((box.max.z-z0)/C)),N=NX*NY*NZ;
   const tris=new Uint32Array(N),solid=new Uint8Array(N);
   for(const e of meshes){
    const g=e.mesh.geometry,idx=g.index.array,pos=g.attributes.position,nt=idx.length/3,cell=new Int32Array(nt),count=new Uint32Array(N),el=e.local.elements;
    for(let t=0;t<nt;t++){let x=0,y=0,z=0;for(let k=0;k<3;k++){const i=idx[t*3+k];x+=pos.getX(i);y+=pos.getY(i);z+=pos.getZ(i);}x/=3;y/=3;z/=3;
     const X=el[0]*x+el[4]*y+el[8]*z+el[12],Y=el[1]*x+el[5]*y+el[9]*z+el[13],Z=el[2]*x+el[6]*y+el[10]*z+el[14];
     const ix=Math.min(NX-1,Math.max(0,Math.floor((X-x0)/C))),iy=Math.min(NY-1,Math.max(0,Math.floor((Y-y0)/C))),iz=Math.min(NZ-1,Math.max(0,Math.floor((Z-z0)/C)));
     const k=ix+NX*(iy+NY*iz);cell[t]=k;count[k]++;}
    // Counting sort: the triangles of each cell together, cells in order. The mesh looks exactly as before.
    const start=new Uint32Array(N);let run=0;for(let k=0;k<N;k++){start[k]=run;run+=count[k];if(count[k]){tris[k]+=count[k];solid[k]=1;}}
    const full=new idx.constructor(idx.length),at=start.slice();
    for(let t=0;t<nt;t++){const d=at[cell[t]]++*3;full[d]=idx[t*3];full[d+1]=idx[t*3+1];full[d+2]=idx[t*3+2];}
    const used=[];for(let k=0;k<N;k++)if(count[k])used.push(k);
    e.full=full;e.cells=Int32Array.from(used);e.starts=Uint32Array.from(used.map(k=>start[k]*3));e.counts=Uint32Array.from(used.map(k=>count[k]*3));
    g.setIndex(new T.BufferAttribute(full,1));e.shown=full.length;
    e.weight=nt;
   }
   // Dominant colour, for the fragments the building breaks into: its largest mesh's.
   const main=[].concat(meshes.reduce((a,b)=>b.weight>a.weight?b:a).mesh.material)[0];
   Object.assign(st,{inv,meshes,x0,y0,z0,NX,NY,NZ,N,tris,solid,hp:new Float32Array(N).fill(HP),gone:new Uint8Array(N),dirty:false,ready:true,
    color:st.site.color!=null?new T.Color(st.site.color):averageColour(main,c=>st.color=c)});
   return true;
  }
  // A material's average colour, its texture included (fragments are plain boxes in the colour of the stone they came from).
  // The graphics card averages the picture onto 8x8 pixels and the answer comes back a few frames later (`later`); until
  // then it is plain stone. Never read the picture itself here: a phone's pictures are shrunk onto canvases that live on
  // the graphics card (world-model-prep.js), and getImageData stopped the game for 200-590 ms per landmark.
  const avgCache=new WeakMap(),STONE=0x8a8378;let averager=null;
  function averageColour(mat,later){
   const own=mat?.color?mat.color.clone():new T.Color(STONE),map=mat?.map,img=map?.image;if(!img)return own;
   const known=avgCache.get(img);if(known)return own.multiply(known);
   readAverage(map).then(c=>{if(c){avgCache.set(img,c);later(own.clone().multiply(c));}}).catch(()=>{});
   return own.clone().multiply(new T.Color(STONE));
  }
  async function readAverage(map){
   // Wait until the picture is on the card (asset-loader.js sends them a few at a time); looking it up asks for it.
   let renderer=null;for(let i=0;;i++){renderer=root.breakThyRuleShowroom?.renderer?.();const p=renderer?.properties.get(map);if(p?.__webglInit&&p.__version===map.version)break;if(i>240)return null;await new Promise(r=>setTimeout(r,250));}
   if(!renderer.readRenderTargetPixelsAsync)return null;
   averager??={scene:new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{map:{value:null}},depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 vUv;uniform sampler2D map;void main(){gl_FragColor=vec4(pow(texture2D(map,vUv).rgb,vec3(1./2.2)),1.);}'})),camera:new T.OrthographicCamera(-1,1,1,-1,0,1)};
   averager.scene.frustumCulled=false;const small=new T.WebGLRenderTarget(8,8,{depthBuffer:false}),px=new Uint8Array(256);let before=renderer.getRenderTarget();
   try{
    // Its own little shader too is built without waiting.
    if(!averager.built){renderer.setRenderTarget(small);averager.built=renderer.compileAsync?.(averager.scene,averager.camera)||Promise.resolve();renderer.setRenderTarget(before);}
    await averager.built;before=renderer.getRenderTarget();
    averager.scene.material.uniforms.map.value=map;renderer.setRenderTarget(small);renderer.render(averager.scene,averager.camera);renderer.setRenderTarget(before);averager.scene.material.uniforms.map.value=null;
    await renderer.readRenderTargetPixelsAsync(small,0,0,8,8,px);
   }finally{small.dispose();}
   let r=0,g=0,b=0;for(let i=0;i<256;i+=4){r+=px[i];g+=px[i+1];b+=px[i+2];}
   return new T.Color().setRGB(r/64/255,g/64/255,b/64/255,T.SRGBColorSpace);
  }

  const centre=(st,k,out)=>{const ix=k%st.NX,iy=Math.floor(k/st.NX)%st.NY,iz=Math.floor(k/(st.NX*st.NY));return out.set(st.x0+(ix+.5)*C,st.y0+(iy+.5)*C,st.z0+(iz+.5)*C).applyMatrix4(st.scene.matrixWorld);};
  // The standing building: every cell still there, from the sorted index.
  function redraw(st){
   for(const e of st.meshes){let n=0;for(let j=0;j<e.cells.length;j++)if(!st.gone[e.cells[j]])n+=e.counts[j];if(n===e.shown)continue;
    const out=new e.full.constructor(n);let o=0;for(let j=0;j<e.cells.length;j++)if(!st.gone[e.cells[j]]){out.set(e.full.subarray(e.starts[j],e.starts[j]+e.counts[j]),o);o+=e.counts[j];}
    e.mesh.geometry.setIndex(new T.BufferAttribute(out,1));e.shown=n;e.mesh.visible=n>0;
    const damaged=n<e.full.length;
    if(damaged&&!e.back&&!e.mesh.userData.noBack&&![].concat(e.mesh.material).some(m=>m?.side===T.DoubleSide)){e.back=backOf(e.mesh.geometry,e.mesh);e.mesh.parent?.add(e.back);}
    if(e.back){e.back.visible=damaged&&n>0;e.back.matrix.copy(e.mesh.matrix);}}
  }
  // ------------------------------------------------------------------ chunks: the building's own triangles, falling
  // Rubble: low stones (a squashed twenty-sided shape, flat-shaded), not boxes.
  const fragGeo=C<1.5?shardGeo():new T.IcosahedronGeometry(.62,0).scale(1,.62,.85),fragMat=new T.MeshStandardMaterial({color:0xffffff,roughness:.95,flatShading:true});
  // Broken brick and board: a box with its corners knocked about, sized by the site's `shard`.
  function shardGeo(){const g=new T.BoxGeometry(1,1,1).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=(x>0?1:0)+(y>0?2:0)+(z>0?4:0);p.setXYZ(i,x*(.8+.2*((n*37%11)/10)),y*(.82+.18*((n*53%7)/6)),z*(.78+.22*((n*29%9)/8)));}g.computeVertexNormals();return g;}
  // The models are shells: through a break you would see the inside of the wall and nothing behind it. Their back faces
  // are drawn as dark broken stone instead (the same geometry, one shared material), so a break reads as thick wall.
  const inner=new T.MeshStandardMaterial({color:0x2b2621,roughness:1,metalness:0,side:T.BackSide});inner.name='Broken stone (inside)';
  const backOf=(geometry,owner)=>{const m=new T.Mesh(geometry,inner);m.name='Broken stone';m.raycast=noHit;m.userData.noHit=true;m.castShadow=false;m.receiveShadow=true;m.matrixAutoUpdate=false;m.matrix.copy(owner.matrix);return m;};
  const frags=new T.InstancedMesh(fragGeo,fragMat,MAX_FRAGS);frags.name='Landmark rubble';frags.raycast=noHit;frags.userData.noHit=true;frags.count=0;frags.frustumCulled=false;frags.instanceMatrix.setUsage(T.DynamicDrawUsage);
  frags.setColorAt(0,new T.Color());const fr=Array.from({length:MAX_FRAGS},()=>({p:new T.Vector3(),v:new T.Vector3(),r:new T.Euler(),s:0,t:0,rest:true}));let fragNext=0,fragsMoving=0;
  const dustTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(200,190,170,.55)');gr.addColorStop(1,'rgba(200,190,170,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new T.CanvasTexture(c);})();
  const dust=[];let holder=null;
  function host(st){if(!holder){holder=new T.Group();holder.name='Landmark debris';}if(holder.parent!==st.scene.parent)st.scene.parent?.add(holder);if(frags.parent!==holder)holder.add(frags);return holder;}
  function chunk(st,cells,vel,spin,delay=0){
   if(!cells.length)return;
   const set=new Set(cells),parentInv=new T.Matrix4().copy(st.scene.parent.matrixWorld).invert();
   const c=new T.Vector3();let minY=Infinity,maxY=-Infinity;for(const k of cells){centre(st,k,v);c.add(v);minY=Math.min(minY,v.y-C/2);maxY=Math.max(maxY,v.y+C/2);}c.divideScalar(cells.length).applyMatrix4(parentInv);
   const built=pieceOf(st,set,c,parentInv);if(!built)return;const {group,tris}=built;
   // Where it lands: the ground, or the top of what still stands under it.
   let land=floorOf(st);for(const k of cells){const ix=k%st.NX,iz=Math.floor(k/(st.NX*st.NY));for(let iy=st.NY-1;iy>=0;iy--){const kk=ix+st.NX*(iy+st.NY*iz);if(st.solid[kk]&&!st.gone[kk]&&!set.has(kk)){centre(st,kk,v);if(v.y+C/2<minY+.01)land=Math.max(land,v.y+C/2);break;}}}
   chunks.push({st,group,vel:vel.clone(),spin:spin.clone(),delay,bottom:c.y-(minY-st.scene.parent.matrixWorld.elements[13]),land,cells:cells.length,tris,size:Math.max(C,(maxY-minY))});
   while(chunks.filter(k=>k.delay<=0).length>MAX_CHUNKS)shatter(chunks.findIndex(k=>k.delay<=0));
  }
  // The cells' own triangles as a group whose origin is `origin` (parent space): meshes sharing the landmark's buffers.
  function pieceOf(st,set,origin,parentInv){
   const group=new T.Group(),inside=new T.Group();let tris=0;
   for(const e of st.meshes){let n=0;for(let j=0;j<e.cells.length;j++)if(set.has(e.cells[j]))n+=e.counts[j];if(!n)continue;
    const idx=new e.full.constructor(n);let o=0;for(let j=0;j<e.cells.length;j++)if(set.has(e.cells[j])){idx.set(e.full.subarray(e.starts[j],e.starts[j]+e.counts[j]),o);o+=e.counts[j];}
    const g=new T.BufferGeometry();for(const [name,a] of Object.entries(e.mesh.geometry.attributes))g.setAttribute(name,a);g.setIndex(new T.BufferAttribute(idx,1));
    const piece=new T.Mesh(g,e.mesh.material);piece.raycast=noHit;piece.userData.noHit=true;piece.matrixAutoUpdate=false;piece.matrix.multiplyMatrices(parentInv,e.mesh.matrixWorld);piece.castShadow=e.mesh.castShadow;inside.add(piece);if(!e.mesh.userData.noBack)inside.add(backOf(g,piece));tris+=n/3;}
   if(!inside.children.length)return null;
   group.position.copy(origin);inside.position.copy(origin).negate();group.add(inside);host(st).add(group);
   return {group,tris};
  }
  // ------------------------------------------------------------------ toppling: the whole building tips over
  // The ground floor: the first two rows of cells from the ground up (scene space y 0..3 m).
  function baseOf(st){if(st.base)return st.base;const g0=Math.max(0,Math.floor(-st.y0/C)),b=[];for(let k=0;k<st.N;k++){if(!st.solid[k])continue;const iy=Math.floor(k/st.NX)%st.NY;if(iy===g0||iy===g0+1)b.push(k);}return st.base=b;}
  function baseLost(st){const b=baseOf(st);let n=0;for(const k of b)if(st.gone[k])n++;return b.length?n/b.length:0;}
  // Everything still standing becomes one rigid piece pivoting on the far edge of its footprint, towards where the
  // ground floor has gone (away from the blast when that tells nothing). `quiet` (a replay for a late joiner): it is
  // laid down where it would have landed, as a ruin, with no dust, sound or damage.
  function topple(st,from,quiet){
   st.toppled=true;const cells=[];for(let k=0;k<st.N;k++)if(st.solid[k]&&!st.gone[k])cells.push(k);
   if(!cells.length)return 0;if(st.site.flat)return settle(st,from,true,quiet);
   const base=baseOf(st),mid=new T.Vector3(),miss=new T.Vector3();let nb=0,nm=0;
   for(const k of base){centre(st,k,v);mid.add(v);nb++;if(st.gone[k]){miss.add(v);nm++;}}
   if(nb)mid.divideScalar(nb);else{for(const k of cells)mid.add(centre(st,k,v));mid.divideScalar(cells.length);}
   const dir=nm?miss.divideScalar(nm).sub(mid).setY(0):new T.Vector3();
   if(dir.lengthSq()<.25){dir.copy(mid).sub(from).setY(0);if(dir.lengthSq()<1e-4)dir.set(1,0,0);}
   dir.normalize();
   // No room to lie down that way: to one side then, or it goes down where it stands.
   if(st.site.clear){Math.abs(dir.x)>Math.abs(dir.z)?dir.set(Math.sign(dir.x),0,0):dir.set(0,0,Math.sign(dir.z));const tall=st.NY*C,ways=[[1,0],[0,1],[0,-1]].map(([a,b])=>new T.Vector3(dir.x*a-dir.z*b,0,dir.z*a+dir.x*b)),way=ways.find(d=>st.site.clear(d,tall));if(!way)return settle(st,from,true,quiet);dir.copy(way);}
   for(const k of cells)st.gone[k]=quiet?1:2;
   const parentInv=new T.Matrix4().copy(st.scene.parent.matrixWorld).invert(),ground=w.set(0,st.site.floor??0,0).applyMatrix4(st.scene.matrixWorld).y;
   let reach=-Infinity,top=ground;for(const k of cells){centre(st,k,v);reach=Math.max(reach,v.clone().sub(mid).dot(dir)+C/2);top=Math.max(top,v.y+C/2);}
   const pivotW=mid.clone().addScaledVector(dir,reach).setY(ground),pivot=pivotW.clone().applyMatrix4(parentInv),dirP=dir.clone().transformDirection(parentInv).setY(0).normalize();
   const built=pieceOf(st,new Set(cells),pivot,parentInv);if(!built)return cells.length;
   // The upper corners of what falls, relative to the pivot, to tell when it reaches the ground (the lower ones may stand
   // out past the pivot when it falls cornerwise, and would say so before it had moved).
   const lo=new T.Vector3(Infinity,Infinity,Infinity),hi=lo.clone().negate();for(const k of cells){centre(st,k,v).applyMatrix4(parentInv);lo.min(w.copy(v).subScalar(C/2));hi.max(w.copy(v).addScalar(C/2));}
   const corners=[];for(const x of [lo.x,hi.x])for(const y of [hi.y])for(const z of [lo.z,hi.z])corners.push(new T.Vector3(x,y,z).sub(pivot));
   const H=Math.max(3,top-ground),width=Math.max(hi.x-lo.x,hi.z-lo.z);
   const t={st,group:built.group,axis:new T.Vector3(dirP.z,0,-dirP.x),dir:dirP,pivot,ground:pivot.y,corners,H,width,theta:.012,omega:.03,rain:0,cells:cells.length,size:width};
   if(quiet){for(;t.theta<1.5;t.theta+=.01){qq.setFromAxisAngle(t.axis,t.theta);t.group.position.y=t.ground-Math.min(.9,t.theta*.7);let low=Infinity;for(const c of t.corners){cc.copy(c).applyQuaternion(qq);if(cc.dot(t.dir)>.5)low=Math.min(low,cc.y);}if(t.group.position.y+low<=t.ground+.05)break;}
    t.group.quaternion.copy(qq);t.group.updateMatrixWorld(true);t.box=new T.Box3().setFromObject(t.group);ruins.push(t);while(ruins.length>MAX_RUINS){const old=ruins.shift();shatterGroup(old,false);if(old.st!==t.st)onChange?.(old.st);}return cells.length;}
   topples.push(t);
   // It starts with the ground floor giving way: dust round the base.
   for(let j=0;j<(phone?3:8);j++){const a=j/(phone?3:8)*Math.PI*2,s=st.site;puff(s.x+Math.cos(a)*s.w*.5,1,s.z+Math.sin(a)*s.d*.5,4+Math.random()*2);}
   return cells.length;
  }
  const qq=new T.Quaternion(),cc=new T.Vector3();
  function stepTopple(t,i,dt){
   // A tall block on its edge: slow to start, then quicker and quicker (a rod falling about its foot).
   t.omega+=1.5*9.8/t.H*Math.sin(t.theta+.04)*dt;t.theta+=t.omega*dt;
   qq.setFromAxisAngle(t.axis,t.theta);t.group.quaternion.copy(qq);
   // The crushed ground floor lets it sink as it goes.
   t.group.position.y=t.ground-Math.min(.9,t.theta*.7);
   let low=Infinity;for(const c of t.corners){cc.copy(c).applyQuaternion(qq);if(cc.dot(t.dir)>.5)low=Math.min(low,cc.y);}
   // Stone and dust pour off it as it falls.
   t.rain-=dt;if(t.rain<=0&&t.theta>.08){t.rain=phone?.35:.15;const s=Math.random()*t.H;cc.set(0,s,0).applyQuaternion(qq).add(t.group.position);spray({group:{position:cc.clone()},size:2,land:t.ground,bottom:0,vel:t.dir.clone().multiplyScalar(t.omega*s),st:t.st,cells:2},phone?2:5);}
   if(t.theta<1.5&&t.group.position.y+low>t.ground+.05)return;
   // Down: a line of dust, rubble and crushing along where it lay down; it stays there as a ruin.
   topples.splice(i,1);const p=t.pivot;
   for(let s=0;s<=t.H;s+=phone?4:2.5){const x=p.x+t.dir.x*s,z=p.z+t.dir.z*s;puff(x,t.ground+.6,z,Math.min(7,3+t.width*.25));
    spray({group:{position:new T.Vector3(x,t.ground+.5,z)},size:Math.min(6,t.width),land:t.ground,bottom:0,vel:t.dir.clone().multiplyScalar(3),st:t.st,cells:6},phone?3:9);
    hurt?.(x,t.ground,z,Math.max(2.5,t.width*.55),260);}
   sound?.('crash',[p.x+t.dir.x*t.H*.6,t.ground,p.z+t.dir.z*t.H*.6],{size:Math.max(12,t.cells),whole:true});
   t.group.updateMatrixWorld(true);t.box=new T.Box3().setFromObject(t.group);
   ruins.push(t);while(ruins.length>MAX_RUINS){const old=ruins.shift();shatterGroup(old);if(old.st!==t.st)onChange?.(old.st);}onChange?.(t.st);draw?.();
  }
  function shatter(i){
   const k=chunks[i];if(!k)return;chunks.splice(i,1);
   const p=k.group.position;shatterGroup(k,false);
   spray(k,Math.min(phone?10:28,Math.round(4+k.cells*(phone?1.2:3))));
   puff(p.x,Math.max(k.land,p.y-k.bottom)+.4,p.z,Math.min(6,1.6+k.cells*.35));
   sound?.('crash',[p.x,p.y,p.z],{size:k.cells});
   // Whoever is under it when it comes down.
   hurt?.(p.x,Math.max(k.land,p.y-k.bottom),p.z,k.size*.7+.6,Math.min(140,25+k.cells*14));
  }
  // The pieces' geometries share the landmark's buffers: detach them before disposing, so only the index goes.
  function shatterGroup(k,dust=true){k.group.removeFromParent();k.group.traverse(o=>{if(o.isMesh){o.geometry.attributes={};o.geometry.dispose();}});if(dust){const p=k.group.position;puff(p.x,p.y,p.z,2);spray(k,6);}}
  function spray(k,n){
   const p=k.group.position;
   for(let j=0;j<n;j++){const f=fr[fragNext];const slot=fragNext;if(!f.rest&&f.s)fragsMoving--;fragNext=(fragNext+1)%MAX_FRAGS;frags.count=Math.max(frags.count,fragNext||MAX_FRAGS);
    f.p.set(p.x+(Math.random()-.5)*k.size,Math.max(k.land,p.y-k.bottom)+.2+Math.random()*.6,p.z+(Math.random()-.5)*k.size);
    f.v.set((Math.random()-.5)*4,1.5+Math.random()*3.5,(Math.random()-.5)*4).addScaledVector(k.vel,.25);f.r.set(Math.random()*3,Math.random()*3,Math.random()*3);f.s=.1+Math.random()*.3*(k.cells>3?1.25:1);f.g=floorOf(k.st);f.k=k.st.site.shard||null;if(f.k)f.s=.55+Math.random()*.75;f.t=0;f.rest=false;fragsMoving++;
    frags.setColorAt(slot,tint.copy(k.st.color).multiplyScalar(.3+Math.random()*.22));}
   if(frags.instanceColor)frags.instanceColor.needsUpdate=true;
  }
  function puff(x,y,z,size){
   let d=dust.find(s=>s.t>=s.life);if(!d&&dust.length<MAX_DUST){d={sprite:new T.Sprite(new T.SpriteMaterial({map:dustTex,transparent:true,depthWrite:false,opacity:0}))};d.sprite.name='Landmark dust';d.sprite.raycast=noHit;d.sprite.userData.noHit=true;dust.push(d);holder?.add(d.sprite);}
   if(!d)return;if(d.sprite.parent!==holder)holder?.add(d.sprite);d.sprite.position.set(x,y,z);d.size=size;d.t=0;d.life=2.6+size*.25;
  }
  // ------------------------------------------------------------------ support: what is still held up by the ground
  function settle(st,from,all=false,quiet=false){
   const {NX,NY,NZ,N,solid,gone}=st,held=new Uint8Array(N),stack=[];
   // Stone reaches only so far sideways from what holds it up (SPAN cells: a roof spans its walls, not a missing wall).
   // `all`: the building has taken its last strike and nothing holds.
   if(!all){
    const span=new Uint8Array(N).fill(255);
    for(let iz=0;iz<NZ;iz++)for(let ix=0;ix<NX;ix++){const k=ix+NX*NY*iz;if(solid[k]&&!gone[k]){held[k]=1;span[k]=0;stack.push(k);}}
    while(stack.length){const k=stack.pop(),ix=k%NX,iy=Math.floor(k/NX)%NY,iz=Math.floor(k/(NX*NY)),sk=span[k];
     for(let dz=-1;dz<=1;dz++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=ix+dx,y=iy+dy,z=iz+dz;if(x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ)continue;const n=x+NX*(y+NY*z);if(!solid[n]||gone[n])continue;
      const sn=dx||dz?sk+1:0;if(sn>SPAN||sn>=span[n])continue;span[n]=sn;held[n]=1;stack.push(n);}}
   }
   // Each loose piece breaks away in blocks of a few cells; higher blocks go a moment later.
   const B=C<1.5?4:3,blocks=new Map();
   for(let k=0;k<N;k++)if(solid[k]&&!gone[k]&&!held[k]){gone[k]=2;const ix=k%NX,iy=Math.floor(k/NX)%NY,iz=Math.floor(k/(NX*NY)),key=Math.floor(ix/B)+','+Math.floor(iy/B)+','+Math.floor(iz/B);let b=blocks.get(key);if(!b)blocks.set(key,b={cells:[],iy});b.cells.push(k);}
   if(quiet)return blocks.size;
   for(const b of blocks.values()){centre(st,b.cells[0],v);const out=v.clone().sub(from).setY(0);if(out.lengthSq()<1e-4)out.set(Math.random()-.5,0,Math.random()-.5);out.normalize().multiplyScalar(.6+Math.random()*1.2);
    chunk(st,b.cells,out,new T.Vector3((Math.random()-.5)*1.4,(Math.random()-.5)*.8,(Math.random()-.5)*1.4),b.iy*.05+Math.random()*.15);}
   return blocks.size;
  }
  // One blast against one landmark. `quiet`: work out what goes and what falls, with no flying pieces, dust or damage
  // (replaying blasts for a model that has just arrived).
  function blastSite(st,p,radius,power,strike,quiet){
   if(!st.scene)return 0;const s=st.site;if(Math.abs(p.x-s.x)>s.w/2+radius+2||Math.abs(p.z-s.z)>s.d/2+radius+2)return 0;
   if(!st.ready&&!index(st))return 0;
   const r2=radius*radius,lostHere=[];let touched=false;
   for(let k=0;k<st.N;k++){if(!st.solid[k]||st.gone[k])continue;centre(st,k,v);const d2=v.distanceToSquared(p);if(d2>r2)continue;touched=true;
    st.hp[k]-=power*Math.pow(1-Math.sqrt(d2)/radius,1.3);if(st.hp[k]<=0){st.gone[k]=1;lostHere.push(k);}}
   if(!touched)return 0;
   // Each hit counts towards the building's last: a rocket is one strike, a grenade 10/14, a bigger charge a little more.
   st.strikes=(st.strikes||0)+(strike??Math.min(1.5,power/ROCKET));const down=st.strikes>=strikesOf(st)-.01;
   if(!quiet&&st.strikes>=strikesOf(st)*.65&&!down)for(let j=0;j<(phone?1:3);j++){const top=st.scene.position.y+st.y0+st.NY*C;puff(s.x+(Math.random()-.5)*s.w*.7,top-Math.random()*2,s.z+(Math.random()-.5)*s.d*.7,2.5);}
   if(!lostHere.length&&!down)return 0;
   if(!quiet){
    // Blown-out cells fly off in a few groups, one per side of the blast.
    const groups=new Map();for(const k of lostHere){centre(st,k,v);const o=Math.atan2(v.z-p.z,v.x-p.x),key=Math.round(o/(Math.PI/2))+'|'+(v.y>p.y+1?1:0);let g=groups.get(key);if(!g)groups.set(key,g=[]);g.push(k);}
    for(const g of groups.values()){const c=new T.Vector3();for(const k of g)c.add(centre(st,k,v));c.divideScalar(g.length);
     const out=c.clone().sub(p);out.y=Math.max(out.y,0)+.6;out.normalize().multiplyScalar(5+Math.random()*4+power/40);
     chunk(st,g,out,new T.Vector3((Math.random()-.5)*6,(Math.random()-.5)*6,(Math.random()-.5)*6));if(chunks.length)chunks[chunks.length-1].blown=true;}
   }
   // Half the ground floor gone, or the last strike: the rest tips over as one. Otherwise loose parts fall away.
   const tip=!st.toppled&&(down||baseLost(st)>TOPPLE_BASE);
   const fell=tip?topple(st,p,quiet):settle(st,p,false,quiet);redraw(st);onChange?.(st);if(!quiet)draw?.();
   if(fell&&!quiet)sound?.('topple',[s.x,s.floor??0,s.z],{size:fell,whole:tip,name:s.name});
   return lostHere.length;
  }
  // ------------------------------------------------------------------ public
  // Its fallen and falling pieces go, and what lies of its rubble.
  function clearOf(st,rubble=true){for(const list of [chunks,ruins,topples])for(let i=list.length-1;i>=0;i--)if(list[i].st===st)shatterGroup(list.splice(i,1)[0],false);if(rubble)sweepRubble(st.site);}
  function sweepRubble(s,share=1){let some=false;const M=s.shard?14:5;for(let i=0;i<frags.count;i++){const f=fr[i];if(!f.s||Math.abs(f.p.x-s.x)>s.w/2+M||Math.abs(f.p.z-s.z)>s.d/2+M||Math.random()>share)continue;if(!f.rest)fragsMoving--;f.rest=true;f.s=0;frags.setMatrixAt(i,m4.makeScale(0,0,0));some=true;}if(some){frags.instanceMatrix.needsUpdate=true;draw?.();}}
  const api={
   C,STRIKES,listeners,
   place(site,scene,made=null){api.remove(site.id);const st=made||api.prepare(site,scene);if(st)sites.set(site.id,st);return st;},
   // The slow half of place(), for doing ahead of time: nothing can hit it until it is placed.
   prepare(site,scene){const st={id:site.id,site,scene,ready:false,strikes:0};return index(st)?st:null;},
   remove(id){const st=sites.get(id);if(!st)return;clearOf(st);sites.delete(id);},
   fall(id,from){const st=sites.get(id);if(!st?.ready||st.toppled)return 0;st.toppled=true;const n=settle(st,from||new T.Vector3(st.site.x,0,st.site.z),true);redraw(st);onChange?.(st);draw?.();return n;},
   heal(id,n=1){const st=sites.get(id);if(!st?.ready)return null;const back=[];
    for(let iy=0;iy<st.NY&&back.length<n;iy++)for(let iz=0;iz<st.NZ&&back.length<n;iz++)for(let ix=0;ix<st.NX&&back.length<n;ix++){const k=ix+st.NX*(iy+st.NY*iz);if(st.gone[k]&&st.solid[k]){st.gone[k]=0;st.hp[k]=HP;back.push(centre(st,k,new T.Vector3()));}}
    if(back.length){redraw(st);onChange?.(st);draw?.();}else{st.strikes=0;st.hp.fill(HP);}return back;},
   sweep(id){const st=sites.get(id);if(!st)return null;const i=ruins.findIndex(k=>k.st===st);sweepRubble(st.site,i<0?1:.3);if(i<0)return null;const k=ruins.splice(i,1)[0],p=k.group.position.clone();if(k.box)k.box.getCenter(p);puff(p.x,p.y,p.z,3);shatterGroup(k,false);onChange?.(st);draw?.();return p;},
   dust:(x,y,z,size=1.4)=>{if(holder)puff(x,y,z,size);},
   // A landmark's model has arrived (again). Its cells are worked out in idle time; damage it took before is kept.
   // A building adopted in place of a model (adopt) is attached instead of that model, now and whenever it reloads.
   attach(site,scene){
    scene=adopted.get(site.id)||scene;
    const old=sites.get(site.id),st={id:site.id,site,scene,ready:false};sites.set(site.id,st);
    const go=()=>{if(sites.get(site.id)!==st)return;if(!index(st))return;st.strikes=old?.strikes||0;st.toppled=!!old?.toppled;
     // A different building on this site (cells that do not line up): the old one's falling and fallen pieces go, and
     // every blast since the reset is replayed on the new one, quietly.
     const other=old?.ready&&old.scene!==scene&&!(old.N===st.N&&old.NX===st.NX&&old.NY===st.NY&&old.x0===st.x0&&old.y0===st.y0&&old.z0===st.z0);
     if(other){for(const list of [chunks,ruins,topples])for(let i=list.length-1;i>=0;i--)if(list[i].st===old)shatterGroup(list.splice(i,1)[0],false);st.strikes=0;st.toppled=false;}
     if((!old?.ready||other)&&log.length){for(const b of log)blastSite(st,w.set(b.x,b.y,b.z),b.radius,b.power,b.strike,true);if(other){redraw(st);onChange?.(st);}return;}
     if(other){onChange?.(st);return;}
     if(old?.ready&&old.gone){st.gone.set(old.gone.subarray(0,st.N));st.hp.set(old.hp.subarray(0,st.N));for(let k=0;k<st.N;k++)if(st.gone[k]===2)st.gone[k]=1;redraw(st);onChange?.(st);}};
    (root.requestIdleCallback||setTimeout)(go,{timeout:3000});
   },
   detach(id,scene){const st=sites.get(id);if(st&&(!scene||st.scene===scene))st.scene=null;},
   // adopt(id, scene): this site's building is now `scene` (the look's temple hall over the temple model): it breaks,
   // falls and topples instead of the model, with the blasts so far replayed on it.
   adopt(id,scene){adopted.set(id,scene);const st=sites.get(id);if(st?.site)api.attach(st.site,scene);},
   // Build the shaders for rubble, dust and broken stone now (while a landmark loads), not on the first blast's frame.
   warm(renderer,camera,scene){
    if(api.warmed||!renderer?.compile||!camera||!scene)return;api.warmed=true;
    const g=new T.Group();g.position.copy(camera.position).add(new T.Vector3(0,-500,0));
    const box=new T.Mesh(new T.BoxGeometry(.01,.01,.01),inner);g.add(box);frags.count=1;frags.setMatrixAt(0,new T.Matrix4());g.add(frags);
    puff(0,0,0,.01);const d=dust[0];if(d){d.sprite.material.opacity=.01;g.add(d.sprite);}
    // only these few, under the scene's lights: compiling the scene itself here held a phone for a fifth of a second and more,
    // in the middle of play when the first landmark came late
    g.updateMatrixWorld(true);try{renderer.compile(g,camera,scene);}catch{}
    g.remove(frags);if(d){d.t=d.life;d.sprite.material.opacity=0;g.remove(d.sprite);}frags.count=0;box.geometry.dispose();
   },
   // A blast at `p` (world): cells within `radius` lose power*(1-d/r)^1.3; what goes flies outward, what loses its
   // support falls. Returns the number of cells that went.
   blast(p,radius,power,{strike=null,quiet=false,player=false}={}){
    // Every blast since the last reset is kept, so a landmark whose model arrives later (or a player who joins late,
    // ruins-sync.js) replays it: same cells, same result.
    log.push({x:p.x,y:p.y,z:p.z,radius,power,strike});if(log.length>LOG_MAX)log.shift();
    let lost=0;for(const st of sites.values())lost+=blastSite(st,p,radius,power,strike,quiet);
    for(const l of listeners)try{l.blast?.(p,radius,power,{strike,quiet,player});}catch(e){console.warn('blast listener',e);}
    return lost;
   },
   update(dt){
    if(!chunks.length&&!topples.length&&!fragsMoving&&!dust.some(d=>d.t<d.life))return;
    for(let i=topples.length-1;i>=0;i--)stepTopple(topples[i],i,dt);
    // The page draws on demand: while anything moves, ask for the next frame.
    draw?.();
    for(let i=chunks.length-1;i>=0;i--){const k=chunks[i];if(k.delay>0){k.delay-=dt;continue;}
     k.vel.y-=9.8*dt;k.group.position.addScaledVector(k.vel,dt);
     q.setFromEuler(new T.Euler(k.spin.x*dt,k.spin.y*dt,k.spin.z*dt));k.group.quaternion.premultiply(q);
     if(k.group.position.y-k.bottom<=k.land){
      // Big sections come to rest as what they are, pieces of the building lying on their side; small ones shatter.
      if(k.st.site.keep?k.cells>=k.st.site.keep:k.cells>=5&&!k.blown){chunks.splice(i,1);k.group.position.y=k.land+k.bottom*.55;k.group.quaternion.multiply(q.setFromEuler(new T.Euler((Math.random()-.5)*.6,0,(Math.random()-.5)*.6)));
       k.group.updateMatrixWorld(true);k.box=new T.Box3().setFromObject(k.group);
       ruins.push(k);while(ruins.length>MAX_RUINS){const old=ruins.shift();shatterGroup(old);if(old.st!==k.st)onChange?.(old.st);}onChange?.(k.st);
       const p=k.group.position;puff(p.x,k.land+.4,p.z,Math.min(6,1.8+k.cells*.3));sound?.('crash',[p.x,p.y,p.z],{size:k.cells});hurt?.(p.x,k.land,p.z,k.size*.7+.6,Math.min(140,25+k.cells*14));spray(k,Math.round(k.cells*.6));draw?.();}
      else shatter(i);}}
    if(fragsMoving){for(let i=0;i<frags.count;i++){const f=fr[i];if(f.rest)continue;f.t+=dt;f.v.y-=9.8*dt;f.p.addScaledVector(f.v,dt);f.r.x+=f.v.z*dt;f.r.z-=f.v.x*dt;
      const half=f.k?f.s*f.k[1]/2:f.s/2;if(f.p.y<f.g+half){f.p.y=f.g+half;if(f.k){f.r.x-=Math.sin(f.r.x)*.35;f.r.z-=Math.sin(f.r.z)*.35;}f.v.y=Math.abs(f.v.y)>1.5?-f.v.y*.3:0;f.v.x*=.6;f.v.z*=.6;if(!f.v.y&&f.v.lengthSq()<.05){f.rest=true;fragsMoving--;}}
      if(f.t>5&&!f.rest){f.rest=true;fragsMoving--;}
      m4.compose(f.p,q.setFromEuler(f.r),f.k?w.fromArray(f.k).multiplyScalar(f.s):w.set(f.s,f.s,f.s));frags.setMatrixAt(i,m4);}
     frags.instanceMatrix.needsUpdate=true;}
    for(const d of dust){if(d.t>=d.life)continue;d.t+=dt;const a=d.t/d.life;d.sprite.material.opacity=Math.sin(Math.min(1,a)*Math.PI)*.9;d.sprite.scale.setScalar(d.size*(.6+a*1.4));d.sprite.position.y+=dt*.25;if(d.t>=d.life)d.sprite.material.opacity=0;}
   },
   // Everything back as it was (the Matrix reboot): cells, buildings, and no chunks, rubble or dust left.
   reset(){
    const changed=[];log.length=0;
    while(topples.length)shatterGroup(topples.pop(),false);
    for(const st of sites.values()){st.strikes=0;st.toppled=false;if(!st.ready)continue;if(st.gone.some(x=>x)){st.gone.fill(0);changed.push(st);}st.hp.fill(HP);redraw(st);}
    while(chunks.length)shatterGroup(chunks.pop(),false);while(ruins.length)shatterGroup(ruins.pop(),false);
    frags.count=0;fragNext=0;fragsMoving=0;for(const d of dust){d.t=d.life=0;d.sprite.material.opacity=0;}
    for(const st of changed)onChange?.(st);for(const l of listeners)try{l.reset?.();}catch(e){console.warn('reboot listener',e);}draw?.();
    return changed.map(st=>st.scene).filter(Boolean);
   },
   // Collision: is the cell at this world point still standing? What is the top of what stands at (x, z)?
   standing(id,x,y,z){const st=sites.get(id);if(!st?.ready)return null;v.set(x,y,z).applyMatrix4(st.inv);const ix=Math.floor((v.x-st.x0)/C),iy=Math.floor((v.y-st.y0)/C),iz=Math.floor((v.z-st.z0)/C);if(ix<0||iy<0||iz<0||ix>=st.NX||iy>=st.NY||iz>=st.NZ)return null;const k=ix+st.NX*(iy+st.NY*iz);return st.solid[k]?!st.gone[k]:null;},
   // The columns around (x, z) (world, one cell either side): the top of what still stands there and whether any cell
   // there has gone. null when the building has no cells there at all.
   column(id,x,z){const st=sites.get(id);if(!st?.ready)return null;v.set(x,0,z).applyMatrix4(st.inv);const cx=Math.floor((v.x-st.x0)/C),cz=Math.floor((v.z-st.z0)/C);
    let had=false,gone=false,top=0;
    for(let iz=cz-1;iz<=cz+1;iz++)for(let ix=cx-1;ix<=cx+1;ix++){if(ix<0||iz<0||ix>=st.NX||iz>=st.NZ)continue;
     for(let iy=st.NY-1;iy>=0;iy--){const k=ix+st.NX*(iy+st.NY*iz);if(!st.solid[k])continue;had=true;if(st.gone[k])gone=true;else top=Math.max(top,st.y0+(iy+1)*C);}}
    return had?{top,gone}:null;},
   // The wall at (x, z), along x (`long`) or along z, one cell either side across its thickness: the top of what stands
   // and the bottom of it (above a hole blown through at the foot of the wall: 0 when it stands on the ground).
   gap(id,x,z,long){const st=sites.get(id);if(!st?.ready)return null;v.set(x,0,z).applyMatrix4(st.inv);const cx=Math.floor((v.x-st.x0)/C),cz=Math.floor((v.z-st.z0)/C);
    let had=false,top=0,bottom=null,hole=false;
    for(let iy=0;iy<st.NY;iy++){let has=false,stand=false;for(let d=-1;d<=1;d++){const ix=long?cx:cx+d,iz=long?cz+d:cz;if(ix<0||iz<0||ix>=st.NX||iz>=st.NZ)continue;const k=ix+st.NX*(iy+st.NY*iz);if(!st.solid[k])continue;has=true;if(!st.gone[k])stand=true;}
     if(!has)continue;had=true;if(stand){top=st.y0+(iy+1)*C;if(bottom===null)bottom=hole?Math.max(0,st.y0+iy*C):0;}else if(bottom===null)hole=true;}
    return had?{top,bottom:bottom??0}:null;},
   baseLost:id=>{const st=sites.get(id);return st?.ready?baseLost(st):0;},
   lostFraction(id){const st=sites.get(id);if(!st?.ready)return 0;let s=0,g=0;for(let k=0;k<st.N;k++)if(st.solid[k]){s++;if(st.gone[k])g++;}return s?g/s:0;},
   site:id=>sites.get(id)||null,
   blasts:()=>log.length,
   // Fallen sections lying near a landmark, as world boxes (for cover and footing): [{minX,maxX,minZ,maxZ,top}].
   ruins:id=>ruins.filter(k=>k.st.id===id&&k.box).map(k=>{const b=k.box,sx=(b.max.x-b.min.x)*.12,sz=(b.max.z-b.min.z)*.12;return {minX:b.min.x+sx,maxX:b.max.x-sx,minZ:b.min.z+sz,maxZ:b.max.z-sz,top:Math.max(.3,b.max.y*.85)};}),
   meshes:id=>{const st=sites.get(id);return st?.ready?st.meshes.map(e=>({name:e.mesh.name,shown:e.shown/3,full:e.full.length/3,visible:e.mesh.visible,inScene:!!e.mesh.parent?.parent,drawIndex:e.mesh.geometry.index?.count/3})):null;},
   inspect:()=>({sites:[...sites.values()].map(st=>({id:st.id,ready:!!st.ready,strikes:+(st.strikes||0).toFixed(2),toppled:!!st.toppled,base:st.ready?+baseLost(st).toFixed(2):0,cells:st.ready?st.solid.reduce((a,b)=>a+b,0):0,gone:st.ready?st.gone.reduce((a,b)=>a+(b?1:0),0):0})),chunks:chunks.length,topples:topples.length,ruins:ruins.length,falling:chunks.filter(k=>k.delay<=0).length,fragments:frags.count,fragsMoving,dust:dust.filter(d=>d.t<d.life).length,limits:{chunks:MAX_CHUNKS,fragments:MAX_FRAGS}}),
  };
  return api;
 };
})(typeof window!=='undefined'?window:globalThis);
