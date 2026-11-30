// The house art as graffiti in the museum's two hallways (Gallery One and Gallery Two). Hall A and Hall B keep the
// curated Lost Eden exhibition; the corridors between and beyond them get every Break Thy Rule graphic, sprayed and
// pasted between the exhibition's panels at slight angles, the way a wall fills up over years.
//
// About 380 pictures cost a couple of dozen draws: pieces are grouped by wall stretch, 16 to a group, and each group
// is one instanced mesh whose texture is a 4x4 sheet the browser builds from the existing thumbnails when you walk
// near it (256 px cells on desktop, 128 px on phones), then gives back when you walk away.
// Laid out in the museum's own frame (museum.js), like museum-exhibition.js.
const SKIP=new Set([
 // byte-identical copies of other pieces
 'ohsofly-1','dove-1','ye24-1','mini-suns-1','app-copy','the-work-force-1','buzzin-like-a-bee2','silver-angel-1',
 'spiritual-warfare-2-final-1','nomad-copy','music-is-my-savior-1','cipids-1','planetry-1','perezident-1-2',
 // left off the public walls: vintage adult classifieds headed "Pictures of My Little Girls"
 'liuttle-girls'
]);
const PER=16,GRID=4;

export function createMuseumGraffiti(T,{place,onChange=()=>{}}){
 const compact=matchMedia('(pointer:coarse), (max-width:760px)').matches;
 const cell=compact?128:256,sheet=cell*GRID,keepGroups=compact?3:6,wantNear=30,keepFar=45;
 const art=(window.breakthyruleAssets?.graphics||[]).filter(g=>!SKIP.has(g.id));
 const root=new T.Group();root.name='House graffiti';place.far.add(root);

 // Seeded so the wall looks the same for everyone, every visit.
 let seed=20261130;const rnd=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);

 // Free stretches of wall: [wall, from, to]. Walls: 'g1w' x=3.6 facing +x, 'g1e' x=6.6 facing -x (along z);
 // 'g2n' z=52.35 facing +z, 'g2s' z=55.35 facing -z (along x). The exhibition's panels (and their labels) are left clear.
 const spans=[];
 const free=(wall,from,to,blocks)=>{let a=from;for(const [b0,b1] of blocks.sort((p,q)=>p[0]-q[0])){if(b0-a>.9)spans.push([wall,a,b0]);a=Math.max(a,b1);}if(to-a>.9)spans.push([wall,a,to]);};
 free('g1w',5.3,44.2,[[12-2.75,12+2.75],[30-2.75,30+2.75]]);
 free('g1e',5.3,44.2,[[21-2.75,21+2.75],[39-2.6,39+2.6]]);
 const news=[],archive=[];for(let i=0;i<18;i++){const x=21+i*13;news.push([x-3,x+3]);archive.push(i===1?[34-1.35,34+1.35]:[x-2,x+2]);}
 free('g2n',14.8,261,news);free('g2s',14.8,261,archive);
 // Gallery One first (both walls, interleaved by distance from Hall A), then Gallery Two outward from Hall B.
 const order=s=>(s[0].startsWith('g1')?0:1000)+s[1];spans.sort((a,b)=>order(a)-order(b));

 // Fill stretches with pieces: two loose rows that wander, sizes 0.75–1.35 m, tilted up to ±7°, overlapping a little.
 const pieces=[];let k=0;
 for(const [wall,from,to] of spans){
  for(const row of [0,1]){
   let s=from+.2+rnd()*.35+(row?.45:0);
   while(k<art.length){
    const g=art[k],ratio=Math.min(1.6,Math.max(.6,g.ratio||1)),w=(.75+rnd()*.6)*(ratio>1.25?.85:1),h=w*ratio;
    if(s+w/2>to-.15)break;
    const y=row?2.75+rnd()*.35:1.35+rnd()*.35;
    if(y+h/2>3.85||y-h/2<.25){s+=.3;if(s>to)break;continue;}
    pieces.push({g,wall,s,y,w,h,tilt:(rnd()-.5)*.24,lift:.004+(k%7)*.0007});
    k++;s+=w*(.82+rnd()*.25);
   }
  }
  if(k>=art.length)break;
 }
 const placed=pieces.length;

 // World pose of a piece on its wall.
 const pose=new T.Object3D();
 function setPose(p){
  const [x,z,turn]=p.wall==='g1w'?[3.6+p.lift,p.s,Math.PI/2]:p.wall==='g1e'?[6.6-p.lift,p.s,-Math.PI/2]:p.wall==='g2n'?[p.s,52.35+p.lift,0]:[p.s,55.35-p.lift,Math.PI];
  pose.position.set(x,p.y,z);pose.rotation.set(0,turn,p.tilt);pose.scale.set(p.w,p.h,1);pose.updateMatrix();return pose.matrix;
 }

 // Spray-paint look: edges eaten by speckle, a little paint drift, colours sitting in the plaster rather than on it,
 // and the same fade to white with distance as the museum's walls (pocket-worlds.js) so far ends still dissolve.
 const plane=new T.PlaneGeometry(1,1);
 const vertexShader=`attribute vec4 uvRect;attribute float seedA;varying vec2 vUv;varying vec4 vRect;varying float vSeed;varying float vDist;
  void main(){vUv=uv;vRect=uvRect;vSeed=seedA;vec4 world=modelMatrix*instanceMatrix*vec4(position,1.);vec4 view=viewMatrix*world;vDist=length(view.xyz);gl_Position=projectionMatrix*view;}`;
 const fragmentShader=`uniform sampler2D map;uniform float fadeNear,fadeFar,spray;varying vec2 vUv;varying vec4 vRect;varying float vSeed;varying float vDist;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7))+vSeed*13.7)*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  void main(){
   vec4 c=texture2D(map,vRect.xy+vUv*vRect.zw);
   float edge=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y));
   float grain=noise(vUv*vec2(90.))*.6+noise(vUv*vec2(14.))*.4;
   // Pasted squares get a torn, sprayed border; cut-outs get speckled edges.
   float a=c.a*smoothstep(.0,.05+grain*.05,edge-grain*.02*spray);
   a*=smoothstep(.08,.35,c.a+grain*.25*spray-.05);
   // Overspray drips under dense paint.
   float drip=step(.985,hash(vec2(floor(vUv.x*60.),3.)))*smoothstep(.0,.25,vUv.y)*smoothstep(.55,.2,vUv.y);
   a=max(a,drip*.55*spray*step(.2,c.a));
   if(a<.04)discard;
   vec3 col=mix(c.rgb,c.rgb*vec3(.93,.91,.88),.35);
   float far=smoothstep(fadeNear,fadeFar,vDist);
   gl_FragColor=vec4(mix(col,vec3(1.),far),a*(.94-.5*far));
   #include <colorspace_fragment>
  }`;

 // Groups of 16 consecutive pieces share a sheet. Their centre decides when they load.
 const groups=[];
 for(let i=0;i<placed;i+=PER){
  const list=pieces.slice(i,i+PER),center=new T.Vector3();
  for(const p of list){setPose(p);center.add(pose.position);}center.divideScalar(list.length);
  groups.push({list,center,world:new T.Vector3(),mesh:null,texture:null,loading:false,controller:null,distance:Infinity,retryAt:0});
 }
 root.updateMatrixWorld(true);for(const g of groups)g.world.copy(g.center).applyMatrix4(root.matrixWorld);

 async function build(group){
  group.loading=true;const controller=new AbortController();group.controller=controller;
  try{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=sheet;const ink=canvas.getContext('2d');
   const rects=new Float32Array(group.list.length*4),seeds=new Float32Array(group.list.length);
   // Two at a time: each thumbnail is small, and this keeps a phone's network and decoder calm.
   let next=0;const work=async()=>{while(next<group.list.length){const i=next++,p=group.list[i];
    const col=i%GRID,row=Math.floor(i/GRID),r=Math.min(1.6,Math.max(.6,p.g.ratio||1));
    const dw=r>1?cell/r:cell,dh=r>1?cell:cell*r,ox=col*cell+(cell-dw)/2,oy=row*cell+(cell-dh)/2;
    try{const blob=await (await fetch(p.g.thumb,{signal:controller.signal})).blob();
     const bmp=await createImageBitmap(blob,{resizeWidth:Math.round(dw),resizeHeight:Math.round(dh),resizeQuality:'medium'});
     ink.drawImage(bmp,ox,oy,dw,dh);bmp.close?.();}catch(e){if(controller.signal.aborted)throw e;}
    // UVs run bottom-up; the canvas runs top-down. Inset half a texel so neighbours never bleed in.
    rects.set([(ox+.5)/sheet,1-(oy+dh-.5)/sheet,(dw-1)/sheet,(dh-1)/sheet],i*4);seeds[i]=Math.random()*10;
   }};
   await Promise.all([work(),work()]);
   if(controller.signal.aborted)return;
   const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=!compact;
   texture.minFilter=compact?T.LinearFilter:T.LinearMipmapLinearFilter;texture.anisotropy=compact?1:4;
   const material=new T.ShaderMaterial({uniforms:{map:{value:texture},fadeNear:{value:12},fadeFar:{value:90},spray:{value:compact?.6:1}},
    vertexShader,fragmentShader,transparent:true,depthWrite:false,side:T.FrontSide});
   const geo=plane.clone();geo.setAttribute('uvRect',new T.InstancedBufferAttribute(rects,4));geo.setAttribute('seedA',new T.InstancedBufferAttribute(seeds,1));
   const mesh=new T.InstancedMesh(geo,material,group.list.length);mesh.name='Graffiti '+groups.indexOf(group);
   group.list.forEach((p,i)=>mesh.setMatrixAt(i,setPose(p)));mesh.instanceMatrix.needsUpdate=true;
   mesh.frustumCulled=false;mesh.renderOrder=1;mesh.raycast=()=>{};root.add(mesh);
   group.mesh=mesh;group.texture=texture;onChange();
  }catch(e){if(!controller.signal.aborted){group.retryAt=performance.now()+5000;console.warn('Graffiti sheet unavailable:',e.message);}}
  finally{group.loading=false;group.controller=null;}
 }
 function release(group){
  group.controller?.abort();
  if(group.mesh){group.mesh.removeFromParent();group.mesh.geometry.dispose();group.mesh.material.dispose();group.mesh.dispose?.();group.mesh=null;}
  if(group.texture){group.texture.dispose();group.texture=null;}
 }

 let outsideSettled=false,active=0;
 return {
  update(position,inside){
   if(!inside){if(outsideSettled)return;outsideSettled=true;groups.forEach(release);return;}
   outsideSettled=false;const now=performance.now();
   for(const g of groups)g.distance=position.distanceTo(g.world);
   // The nearest few groups in range are wanted; everything else is given back. Only wanted groups ever load.
   const nearest=[...groups].sort((a,b)=>a.distance-b.distance);let kept=0;
   for(const g of nearest){g.wanted=g.distance<(g.mesh||g.loading?keepFar:wantNear)&&kept<keepGroups;if(g.wanted)kept++;else if(g.mesh||g.loading)release(g);}
   active=groups.filter(g=>g.loading).length;
   for(const g of nearest){if(active>=(compact?1:2))break;if(g.wanted&&!g.mesh&&!g.loading&&now>=g.retryAt){active++;void build(g);}}
  },
  inspect:()=>({pieces:placed,of:art.length,groups:groups.length,loaded:groups.filter(g=>g.mesh).length,loading:groups.filter(g=>g.loading).length,cell}),
  dispose(){groups.forEach(release);plane.dispose();root.removeFromParent();}
 };
}
