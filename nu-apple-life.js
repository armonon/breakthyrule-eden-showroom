'use strict';
// Nu Apple life: the night district as a living city. A browser-only ambient layer (never server-simulated, so it may use
// Math.random): crowds walking between the landmarks, a few cars with their lights on, lit shop fronts on the ground floor
// of some buildings, the big NU APPLE gateway over the road in and a sign on the Hotel on the Hill, and street sound. Gunfire
// and blasts nearby (window.edenNoise, called by combat.js and battle-arena.js) send people screaming and running from the
// source and make the cars speed off; they calm down after a while.
//
// Cheap by design (a match is already CPU-bound at ~500-600 draw calls): about ten draw calls in all, no lights.
//  people   the game's own Rocketbox people (character-rocketbox.js) walking with the shared clips (character-anim.js),
//           baked once into a vertex animation texture per person (walk, run, idle; skinned on the CPU in idle time) and
//           drawn as one InstancedMesh per person, unlit, tinted by the baked night light where each one stands
//           (eden-baked-light.js sampleBeyond). Only the near ones are drawn; far ones step four times a second.
//  cars     the CC0 low-poly pickup (assets/cowninja/props/pickup.glb) merged into one instanced mesh: paint per car,
//           head and tail lights in the same draw; light pools on the road share one additive instanced quad with the
//           shop glows. They keep to a clearance grid (wide streets), slow and stop for anyone ahead.
//  shops    an instanced, atlas-textured shop front per spot on the landmarks' long side walls; hidden once that
//           landmark starts to come down (landmark-breaker.js).
//  walking  a 1 m grid over the district from district.blocks / props / footprints, with a distance-to-wall field;
//           A* on it (one search per frame at most), paths pulled straight where the line is clear.
// Debug: window.nuAppleLife (.inspect(), .alarm(x,z,'blast'), .grid()).
(function(root){
 // A tiny noise channel: combat.js / battle-arena.js report shots and blasts here; anyone may listen.
 if(!root.edenNoise){const listeners=[];const noise=function(p,kind){for(let i=0;i<listeners.length;i++){try{listeners[i](p,kind);}catch(e){}}};noise.listeners=listeners;noise.on=f=>{listeners.push(f);return()=>{const i=listeners.indexOf(f);if(i>=0)listeners.splice(i,1);};};root.edenNoise=noise;}

 const rand=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>v<a?a:v>b?b:v;
 const angleTo=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

 function createNuAppleLife({T,scene,camera,district,layout,mobile=false,ground=()=>0,covers=()=>false,bots=()=>null,player=null,active=()=>true,renderer=null}){
  const CFG=mobile?{peds:14,people:['midnight','marina'],cars:2,slot:256,draw:42,shops:10}:{peds:56,people:['boulevard','harbor','riviera','garden'],cars:6,slot:512,draw:78,shops:22};
  const group=new T.Group();group.name='Nu Apple life';scene.add(group);group.visible=false;
  const noHit=o=>{o.userData.noHit=true;o.raycast=()=>{};o.castShadow=false;o.receiveShadow=false;o.frustumCulled=false;o.matrixAutoUpdate=false;o.updateMatrix();};
  const B=layout.bounds||[-78,98,-111,-22];

  // ------------------------------------------------------------------ the walking grid
  const X0=B[0]-1,Z0=B[2]-1,NX=Math.ceil(B[1]-B[0]+2),NZ=Math.ceil((B[3]-4)-B[2]+1),N=NX*NZ;
  let clear=new Float32Array(N),building=null,gridReady=false,gridWalls=-1,gridAt=-1e9;
  const P={x:0,z:0};
  const inFoot=(x,z)=>{for(const s of layout.landmarks)if(Math.abs(x-s.x)<s.w/2+.6&&Math.abs(z-s.z)<s.d/2+.6)return true;return false;};
  const cellOf=(x,z)=>{const ix=Math.floor(x-X0),iz=Math.floor(z-Z0);return ix<0||iz<0||ix>=NX||iz>=NZ?-1:ix+iz*NX;};
  const clearAt=(x,z)=>{const i=cellOf(x,z);return i<0?0:clear[i];};
  function buildRows(budget){
   // Blocked cells first (a few rows per call), then a two-pass chamfer distance to the nearest blocked cell.
   const b=building;const until=Math.min(NZ,b.row+budget);
   for(;b.row<until;b.row++){const z=Z0+b.row+.5;for(let ix=0;ix<NX;ix++){const x=X0+ix+.5;P.x=x;P.z=z;
    b.d[ix+b.row*NX]=(ix===0||ix===NX-1||b.row===0||b.row===NZ-1||district.blocks(P)||inFoot(x,z)||covers(x,z))?0:1e4;}}
   if(b.row<NZ)return false;
   const d=b.d,D=1.4142;
   for(let iz=0;iz<NZ;iz++)for(let ix=0;ix<NX;ix++){const i=ix+iz*NX;if(!d[i])continue;let v=d[i];if(ix>0)v=Math.min(v,d[i-1]+1);if(iz>0){v=Math.min(v,d[i-NX]+1);if(ix>0)v=Math.min(v,d[i-NX-1]+D);if(ix<NX-1)v=Math.min(v,d[i-NX+1]+D);}d[i]=v;}
   for(let iz=NZ-1;iz>=0;iz--)for(let ix=NX-1;ix>=0;ix--){const i=ix+iz*NX;if(!d[i])continue;let v=d[i];if(ix<NX-1)v=Math.min(v,d[i+1]+1);if(iz<NZ-1){v=Math.min(v,d[i+NX]+1);if(ix<NX-1)v=Math.min(v,d[i+NX+1]+D);if(ix>0)v=Math.min(v,d[i+NX-1]+D);}d[i]=v;}
   for(let i=0;i<N;i++)d[i]=d[i]?d[i]-.5:0;
   clear=d;building=null;gridReady=true;return true;
  }
  // A* over the grid (8 neighbours, no corner cutting). minClear keeps the agent's half-width off walls; cars pay to near walls.
  const gS=new Float32Array(N),came=new Int32Array(N),seen=new Uint32Array(N),shut=new Uint32Array(N),hI=new Int32Array(N*4),hF=new Float32Array(N*4);let stampId=0,hN=0;
  function hPush(i,f){let k=hN++;while(k>0){const p=(k-1)>>1;if(hF[p]<=f)break;hI[k]=hI[p];hF[k]=hF[p];k=p;}hI[k]=i;hF[k]=f;}
  function hPop(){const top=hI[0],li=hI[--hN],lf=hF[hN];let k=0;for(;;){let c=2*k+1;if(c>=hN)break;if(c+1<hN&&hF[c+1]<hF[c])c++;if(hF[c]>=lf)break;hI[k]=hI[c];hF[k]=hF[c];k=c;}hI[k]=li;hF[k]=lf;return top;}
  function astar(sx,sz,gx,gz,minClear,car,maxExp=6000){
   const s=cellOf(sx,sz),g=cellOf(gx,gz);if(s<0||g<0||clear[g]<minClear)return null;
   stampId++;hN=0;gS[s]=0;seen[s]=stampId;came[s]=-1;const gix=g%NX,giz=(g/NX)|0;
   const hw=car?1.6:1.15,h=i=>{const dx=Math.abs(i%NX-gix),dz=Math.abs(((i/NX)|0)-giz);return (dx>dz?dx+.4142*dz:dz+.4142*dx)*hw;};
   hPush(s,h(s));let exp=0;
   while(hN){const c=hPop();if(shut[c]===stampId)continue;if(c===g){const out=[];for(let k=c;k>=0;k=came[k])out.push(k);return out.reverse();}
    shut[c]=stampId;if(++exp>maxExp)return null;const cx=c%NX;
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const nx=cx+dx;if(nx<0||nx>=NX)continue;const n=c+dx+dz*NX;if(n<0||n>=N||clear[n]<minClear)continue;
     if(dx&&dz&&(clear[c+dx]<minClear||clear[c+dz*NX]<minClear))continue;
     const cl=clear[n],step=(dx&&dz?1.4142:1)*(car?1+3/cl:(cl>4.5?1.2:1)),ng=gS[c]+step;
     if(seen[n]!==stampId||ng<gS[n]){seen[n]=stampId;gS[n]=ng;came[n]=c;hPush(n,ng+h(n));}}}
   return null;
  }
  function los(ax,az,bx,bz,minClear){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.5);for(let i=1;i<n;i++){const t=i/n;if(clearAt(ax+(bx-ax)*t,az+(bz-az)*t)<minClear)return false;}return true;}
  // Cells to points, pulled straight wherever the straight line keeps its clearance.
  function smooth(cells,minClear){
   const pts=cells.map(i=>[X0+i%NX+.5,Z0+((i/NX)|0)+.5]),out=[pts[0]];let a=0;
   while(a<pts.length-1){let b=Math.min(pts.length-1,a+28);while(b>a+1&&!los(pts[a][0],pts[a][1],pts[b][0],pts[b][1],minClear))b--;out.push(pts[b]);a=b;}
   return out;
  }
  function randomSpot(x,z,rMin,rMax,minClear,tries=14){for(let k=0;k<tries;k++){const a=Math.random()*6.283,r=rand(rMin,rMax),px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(clearAt(px,pz)>=minClear)return [px,pz];}return null;}
  function anySpot(minClear,far=null,tries=200){for(let k=0;k<tries;k++){const x=rand(B[0]+2,B[1]-2),z=rand(B[2]+2,B[3]-4);if(clearAt(x,z)<minClear)continue;if(far&&Math.hypot(x-far.x,z-far.z)<far.r)continue;return [x,z];}return null;}
  const searches=[];// agents waiting for a path, one search per frame

  // ------------------------------------------------------------------ people (baked once into a vertex animation texture)
  const CLIPS=[['walk',20,['walkM','walk'],['walkF','walk']],['run',14,['runM','jog'],['runM','jog']],['idle',24,['idleM','idle'],['idleF','idle']]];
  const FEMININE=new Set(['riviera','marina','garden','sunset']);
  const kinds=[];// per person: {id, mesh, aAnim, aLight, clips:{walk:{start,len,period}}, list:[]}
  const vatShader=(shader,u)=>{
   Object.assign(shader.uniforms,u);
   shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
uniform sampler2D uVat;uniform float uTime;uniform int uN;uniform int uW;attribute float aVid;attribute vec4 aAnim;attribute vec3 aLight;varying vec3 vShade;
vec3 nuVat(float f){int i=int(aAnim.x+f)*uN+int(aVid);return texelFetch(uVat,ivec2(i%uW,i/uW),0).xyz;}`)
    .replace('#include <begin_vertex>',`float nuF=mod(uTime*aAnim.z+aAnim.w,aAnim.y),nu0=floor(nuF),nuK=nuF-nu0;vec3 transformed=mix(nuVat(nu0),nuVat(mod(nu0+1.,aAnim.y)),nuK);
 {vec3 nuN=normalize(mat3(instanceMatrix)*normal);vShade=aLight*(.55+.45*max(0.,dot(nuN,vec3(.33,.82,.47))));}`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vShade;').replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=vShade;');
  };
  const nextFrame=()=>new Promise(r=>requestAnimationFrame(()=>r()));
  const loadImage=src=>new Promise((res,rej)=>{const i=new Image();i.decoding='async';i.onload=()=>res(i);i.onerror=rej;i.src=src;});
  async function bakePerson(id,count){
   const RB=root.GardenCharacterRocketbox,A=root.GardenAnim;await RB.load(id);await A.load();
   const holder=new T.Group(),rig=RB.build(T,id,{character:id,height:175,weight:72},holder),body=holder.children.find(c=>c.isSkinnedMesh);
   const geo=body.geometry,pos=geo.attributes.position.array,nor=geo.attributes.normal.array,uv=geo.attributes.uv.array,si=geo.attributes.skinIndex.array,sw=geo.attributes.skinWeight.array,idx=geo.index.array,V=pos.length/3;
   const kindsOf=[...new Set(geo.groups.map(g=>body.material[g.materialIndex]?.name?.replace('Rocketbox ','')))].filter(Boolean);
   // One atlas per person: body | head | opacity side by side, so each person is one draw.
   const S=CFG.slot,base=RB.thumb(id).replace(/thumb\.webp.*$/,''),ver=(RB.thumb(id).match(/\?v=[^&]*/)||['?v=2'])[0];const cv=document.createElement('canvas');cv.width=S*kindsOf.length;cv.height=S;const cx=cv.getContext('2d');
   await Promise.all(kindsOf.map(async(k,i)=>{try{cx.drawImage(await loadImage(base+k+'.webp'+ver),i*S,0,S,S);}catch(e){console.warn('Nu Apple: '+id+' '+k+' texture unavailable');cx.fillStyle='#777';cx.fillRect(i*S,0,S,S);}}));
   const atlas=new T.CanvasTexture(cv);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=2;
   // Vertices are duplicated where two sections share one; each keeps its source index into the animation texture.
   const owner=new Int16Array(V).fill(-1),extra=[],remap=new Map(),newIdx=new Uint32Array(idx.length);
   for(const g of geo.groups){const slot=kindsOf.indexOf(body.material[g.materialIndex]?.name?.replace('Rocketbox ',''));
    for(let k=g.start;k<g.start+g.count;k++){const v=idx[k];if(owner[v]<0||owner[v]===slot){owner[v]=slot;newIdx[k]=v;}else{const key=v*8+slot;let n=remap.get(key);if(n===undefined){n=V+extra.length;extra.push([v,slot]);remap.set(key,n);}newIdx[k]=n;}}}
   const M=V+extra.length,P3=new Float32Array(M*3),N3=new Float32Array(M*3),U2=new Float32Array(M*2),VID=new Float32Array(M),SL=kindsOf.length;
   const put=(n,v,slot)=>{for(let c=0;c<3;c++){P3[n*3+c]=pos[v*3+c];N3[n*3+c]=nor[v*3+c];}U2[n*2]=(Math.max(0,slot)+clamp(uv[v*2],0,1))/SL;U2[n*2+1]=uv[v*2+1];VID[n]=v;};
   for(let v=0;v<V;v++)put(v,v,owner[v]);extra.forEach(([v,slot],k)=>put(V+k,v,slot));
   const g2=new T.BufferGeometry();g2.setAttribute('position',new T.BufferAttribute(P3,3));g2.setAttribute('normal',new T.BufferAttribute(N3,3));g2.setAttribute('uv',new T.BufferAttribute(U2,2));g2.setAttribute('aVid',new T.BufferAttribute(VID,1));g2.setIndex(new T.BufferAttribute(newIdx,1));
   // Bake: rest pose, one clip pose, skin every vertex on the CPU (four weights), a few frames per animation frame.
   const bones=body.skeleton.bones,inv=body.skeleton.boneInverses,rest=bones.map(b=>[b.position.clone(),b.quaternion.clone(),b.scale.clone()]),model={skeleton:body.skeleton,userData:{}};
   const female=FEMININE.has(id),clips={};let frames=0;for(const [name,len,m,f] of CLIPS){const c=(female?f:m).find(n=>A.has(n));clips[name]={start:frames,len,id:c,period:c?(A.clip(c).n-1)/A.clip(c).fps:1};frames+=len;}
   const W=2048,H=Math.ceil(frames*V/W),vat=new Float32Array(W*H*4),mats=new Float32Array(bones.length*16),tmp=new T.Matrix4();
   let done=0,last=performance.now();
   for(const name of Object.keys(clips)){const c=clips[name];
    for(let f=0;f<c.len;f++){
     bones.forEach((b,i)=>{b.position.copy(rest[i][0]);b.quaternion.copy(rest[i][1]);b.scale.copy(rest[i][2]);});
     if(c.id)A.apply(T,model,[{id:c.id,t:f/c.len*c.period,weight:1,loop:true}]);
     holder.updateMatrixWorld(true);
     for(let j=0;j<bones.length;j++){tmp.multiplyMatrices(bones[j].matrixWorld,inv[j]);mats.set(tmp.elements,j*16);}
     const o0=(c.start+f)*V*4;
     for(let v=0;v<V;v++){const x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2];let ox=0,oy=0,oz=0;
      for(let k=0;k<4;k++){const w=sw[v*4+k];if(w<=0)continue;const e=si[v*4+k]*16;ox+=w*(mats[e]*x+mats[e+4]*y+mats[e+8]*z+mats[e+12]);oy+=w*(mats[e+1]*x+mats[e+5]*y+mats[e+9]*z+mats[e+13]);oz+=w*(mats[e+2]*x+mats[e+6]*y+mats[e+10]*z+mats[e+14]);}
      const o=o0+v*4;vat[o]=ox;vat[o+1]=oy;vat[o+2]=oz;vat[o+3]=1;}
     done++;if(performance.now()-last>4){await nextFrame();last=performance.now();}
    }}
   geo.dispose();body.skeleton.dispose();
   const tex=new T.DataTexture(vat,W,H,T.RGBAFormat,T.FloatType);tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
   g2.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1.2);
   const mat=new T.MeshBasicMaterial({map:atlas,alphaTest:.45,side:T.DoubleSide});
   const u={uVat:{value:tex},uTime:{value:0},uN:{value:V},uW:{value:W}};
   mat.onBeforeCompile=sh=>vatShader(sh,u);mat.customProgramCacheKey=()=>'nu-apple-crowd';
   const aAnim=new T.InstancedBufferAttribute(new Float32Array(count*4),4),aLight=new T.InstancedBufferAttribute(new Float32Array(count*3).fill(.4),3);aAnim.setUsage(T.DynamicDrawUsage);aLight.setUsage(T.DynamicDrawUsage);
   g2.setAttribute('aAnim',aAnim);g2.setAttribute('aLight',aLight);
   const mesh=new T.InstancedMesh(g2,mat,count);mesh.name='Nu Apple people: '+id;mesh.count=0;noHit(mesh);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(mesh);
   return {id,female,mesh,aAnim,aLight,u,clips,frames,vertices:M,list:[]};
  }

  // ------------------------------------------------------------------ shared textures
  function radial(stops){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);stops.forEach(([o,col])=>r.addColorStop(o,col));g.fillStyle=r;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);return t;}
  const glowTex=radial([[0,'rgba(255,255,255,1)'],[.35,'rgba(255,255,255,.45)'],[1,'rgba(255,255,255,0)']]);
  // Ground light: shop pools, gateway pool, headlight beams and tail glows, one additive instanced quad.
  const GLOWS=CFG.shops+4+CFG.cars*3;
  const glowGeo=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const glowMesh=new T.InstancedMesh(glowGeo,new T.MeshBasicMaterial({map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.55,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4,fog:true}),GLOWS);
  glowMesh.name='Nu Apple light pools';noHit(glowMesh);glowMesh.count=0;glowMesh.renderOrder=2;glowMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(glowMesh);
  glowMesh.setColorAt(0,new T.Color(0,0,0));
  const staticGlows=[];// [x,z,sx,sz,yaw,color]
  // Blob shadows under people and cars (the people cast no real shadows).
  const blobTex=root.GardenCharacterDetails?.blobTexture?.(T)||radial([[0,'rgba(0,0,0,.6)'],[1,'rgba(0,0,0,0)']]);
  const blobMesh=new T.InstancedMesh(glowGeo,new T.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2}),CFG.peds+CFG.cars);
  blobMesh.name='Nu Apple blob shadows';noHit(blobMesh);blobMesh.count=0;blobMesh.renderOrder=1;blobMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(blobMesh);

  // ------------------------------------------------------------------ signs: the NU APPLE gateway and the hotel's roof sign
  function signTexture(){
   const c=document.createElement('canvas');c.width=2048;c.height=512;const g=c.getContext('2d');
   g.fillStyle='#07090c';g.fillRect(0,0,2048,512);g.strokeStyle='#2a2f36';g.lineWidth=18;g.strokeRect(9,9,2030,494);
   // marquee bulbs round the edge
   for(let x=40;x<2020;x+=56)for(const y of [34,478]){g.fillStyle='#ffd27a';g.beginPath();g.arc(x,y,11,0,6.283);g.fill();}
   for(let y=90;y<440;y+=56)for(const x of [34,2014]){g.fillStyle='#ffd27a';g.beginPath();g.arc(x,y,11,0,6.283);g.fill();}
   // the apple
   const ax=300,ay=262;g.save();g.shadowColor='#ff3048';g.shadowBlur=60;g.fillStyle='#ff2b45';g.beginPath();g.moveTo(ax,ay-95);g.bezierCurveTo(ax+70,ay-150,ax+170,ay-70,ax+140,ay+30);g.bezierCurveTo(ax+120,ay+120,ax+50,ay+150,ax,ay+115);g.bezierCurveTo(ax-50,ay+150,ax-120,ay+120,ax-140,ay+30);g.bezierCurveTo(ax-170,ay-70,ax-70,ay-150,ax,ay-95);g.fill();
   g.fillStyle='#5dff8a';g.shadowColor='#5dff8a';g.beginPath();g.ellipse(ax+38,ay-140,44,18,-.6,0,6.283);g.fill();g.restore();
   g.save();g.font='900 250px "Arial Black", Impact, sans-serif';g.textBaseline='middle';g.textAlign='left';
   g.shadowColor='#ffb347';g.shadowBlur=70;g.fillStyle='#ffe2a6';g.fillText('NU APPLE',500,270,1480);g.shadowBlur=20;g.fillStyle='#fff6e0';g.fillText('NU APPLE',500,270,1480);g.restore();
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
  }
  const signMat=new T.MeshBasicMaterial({map:signTexture(),toneMapped:false,color:new T.Color(1.6,1.45,1.3),side:T.DoubleSide});
  const frameParts=[],signParts=[];
  const boxGeo=(w,h,d,x,y,z,col)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);const c=new T.Color(col),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');return g;};
  function merge(list){let nv=0,ni=0;for(const g of list){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count;}
   const out=new T.BufferGeometry(),names=Object.keys(list[0].attributes),arrays={};for(const n of names)arrays[n]=new Float32Array(nv*list[0].attributes[n].itemSize);const index=new Uint32Array(ni);let ov=0,oi=0;
   for(const g of list){const n=g.attributes.position.count;for(const k of names)arrays[k].set(g.attributes[k].array,ov*g.attributes[k].itemSize);if(g.index){for(let i=0;i<g.index.count;i++)index[oi+i]=g.index.array[i]+ov;oi+=g.index.count;}else{for(let i=0;i<n;i++)index[oi+i]=ov+i;oi+=n;}ov+=n;}
   for(const k of names)out.setAttribute(k,new T.BufferAttribute(arrays[k],list[0].attributes[k].itemSize));out.setIndex(new T.BufferAttribute(index,1));out.computeBoundingSphere();return out;}
  const gate={x:11.7,z:-36,half:4};
  function placeSigns(){
   // The gateway: the first spot along the road in where both posts stand clear of props and walls.
   const R=layout.spawn?.[0]??11.7;let found=null;
   for(let z=-34;z>=-44&&!found;z-=.5)for(let half=3.2;half<=6.5&&!found;half+=.3){const ok=[-1,1].every(s=>{for(const [dx,dz] of [[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]]){P.x=R+s*half+dx;P.z=z+dz;if(district.blocks(P)||covers(P.x,P.z))return false;}return true;});if(ok)found={x:R,z,half};}
   if(found)Object.assign(gate,found);
   const {x,z,half}=gate,y0=ground(x,z),top=7.2;
   for(const s of [-1,1]){frameParts.push(boxGeo(.7,top,.7,x+s*half,y0+top/2,z,0x1b1e22),boxGeo(.95,.4,.95,x+s*half,y0+.2,z,0x2a2d31),boxGeo(.85,.3,.85,x+s*half,y0+top+.15,z,0x2a2d31));
    district.walls.push([x+s*half,z,.8,.8,top]);}
   const signW=half*2-.75;frameParts.push(boxGeo(half*2+.7,.35,.6,x,y0+top+.45,z,0x22262b),boxGeo(signW,.25,.5,x,y0+top-2.95,z,0x22262b));
   const face=new T.PlaneGeometry(signW,2.8);face.translate(x,y0+top-1.4+.05,z+.26);
   // the side seen walking in faces north (+z); the back faces the district
   const b2=new T.PlaneGeometry(signW,2.8);b2.rotateY(Math.PI);b2.translate(x,y0+top-1.4+.05,z-.26);signParts.push(face,b2);
   frameParts.push(boxGeo(signW,2.9,.4,x,y0+top-1.4+.05,z,0x0b0d10));
   staticGlows.push([x,z+3,signW*1.3,7,0,new T.Color(1,.62,.32)],[x,z-3,signW*1.3,7,0,new T.Color(1,.62,.32)]);
   // Hollywood-style on the hotel's roof, seen across the district.
   const H=layout.landmarks.find(s=>s.id==='hotel');
   if(H){const sx=H.x,sz=H.z,sy=17.5,w=13;for(const s of [-1,1]){frameParts.push(boxGeo(.25,7,.25,sx+s*w*.38,sy-2,sz+.6,0x30343a),boxGeo(.25,7,.25,sx+s*w*.38,sy-2,sz-.6,0x30343a));}
    frameParts.push(boxGeo(w+.3,.3,.3,sx,sy-1.6,sz,0x30343a));
    const f=new T.PlaneGeometry(w,w/4);f.translate(sx,sy+1.2,sz+.08);const f2=new T.PlaneGeometry(w,w/4);f2.rotateY(Math.PI);f2.translate(sx,sy+1.2,sz-.08);signParts.push(f,f2);frameParts.push(boxGeo(w,w/4+.1,.12,sx,sy+1.2,sz,0x0b0d10));}
   const sg=merge(signParts.map(g=>{g.deleteAttribute('normal');return g;}));const signMesh=new T.Mesh(sg,signMat);signMesh.name='NU APPLE signs';noHit(signMesh);group.add(signMesh);
   const fg=merge(frameParts.map(g=>{g.deleteAttribute('normal');return g;}));const frameMesh=new T.Mesh(fg,new T.MeshBasicMaterial({vertexColors:true}));frameMesh.name='NU APPLE sign frames';noHit(frameMesh);group.add(frameMesh);
  }

  // ------------------------------------------------------------------ shop fronts
  const SHOPS=[['BODEGA','#ffcf7a','#3a1d0b'],['NOODLE BAR','#ff7b5c','#2a0d08'],['RECORDS','#7bd8ff','#0b1d2a'],['ARCADE','#e47bff','#1d0b2a'],['BARBER','#ff5e7a','#2a0b12'],['PIZZA','#ffd35c','#2a1a08'],['DINER 24H','#9dffb0','#0b2a14'],['TAILOR','#ffe9b8','#2a2010'],['BTR SUPPLY','#ffffff','#111111'],['PAWN','#ffe066','#1e1a08'],['BOOKS','#ffc58a','#2a1608'],['LAUNDRY','#a6e6ff','#0b202a'],['FLOWERS','#ff9ad1','#2a0b1d'],['PHARMACY','#7dff9a','#082a10'],['CAFE','#ffb877','#2a1608'],['TATTOO','#ff6b6b','#2a0808']];
  function shopAtlas(){
   const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');
   SHOPS.forEach(([name,neon,bg],i)=>{const x0=(i%4)*256,y0=((i/4)|0)*256;
    g.fillStyle='#16181b';g.fillRect(x0,y0,256,256);
    // sign band
    g.fillStyle=bg;g.fillRect(x0+6,y0+8,244,52);g.save();g.font='bold 34px "Arial Narrow", Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.shadowColor=neon;g.shadowBlur=18;g.fillStyle=neon;g.fillText(name,x0+128,y0+35,228);g.restore();
    // the lit window and a door
    const wg=g.createLinearGradient(0,y0+70,0,y0+250);wg.addColorStop(0,'#fff0c8');wg.addColorStop(1,'#e8a040');g.fillStyle=wg;g.fillRect(x0+10,y0+72,170,176);
    g.fillStyle='rgba(60,30,10,.55)';for(let k=0;k<3;k++)g.fillRect(x0+14,y0+120+k*42,162,5);
    for(let k=0;k<18;k++){g.fillStyle=`hsla(${(i*47+k*31)%360},55%,${30+(k%3)*10}%,.85)`;g.fillRect(x0+18+(k%6)*26,y0+96+((k/6)|0)*42,16,22);}
    g.fillStyle='rgba(20,12,6,.5)';g.beginPath();g.ellipse(x0+70,y0+230,16,34,0,0,6.283);g.fill();g.beginPath();g.arc(x0+70,y0+188,11,0,6.283);g.fill();
    g.fillStyle='#2b2620';g.fillRect(x0+186,y0+72,62,176);g.fillStyle='#ffdca0';g.fillRect(x0+192,y0+80,50,92);
    g.strokeStyle='#0d0e10';g.lineWidth=5;g.strokeRect(x0+10,y0+72,170,176);g.beginPath();g.moveTo(x0+95,y0+72);g.lineTo(x0+95,y0+248);g.stroke();
    // awning stripes
    for(let k=0;k<11;k++){g.fillStyle=k%2?neon:'#efe6d6';g.globalAlpha=.75;g.fillRect(x0+6+k*22.2,y0+60,22.2,10);}g.globalAlpha=1;});
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
  }
  let shopMesh=null;const shops=[];
  function placeShops(){
   const climbs=district.climbs||[],spots=[];
   for(const s of layout.landmarks){if(s.id==='gardens')continue;
    for(const side of [-1,1]){const fx=s.x+side*(s.w/2+.25+.04),out=fx+side*2.6;
     for(let z=s.z-s.d/2+2.6;z<=s.z+s.d/2-2.6;z+=4.2){if(clearAt(out,z)<1||clearAt(out,z-1.4)<.6||clearAt(out,z+1.4)<.6)continue;if(climbs.some(c=>Math.abs(c.x-fx)<3.2&&Math.abs(c.z-z)<2.6))continue;spots.push({s,x:fx,z,yaw:side>0?Math.PI/2:-Math.PI/2,side});}}}
   // a few per street side, not every bay
   spots.sort(()=>Math.random()-.5);const per=new Map();
   for(const sp of spots){const k=sp.s.id+sp.side;if((per.get(k)||0)>=2||shops.length>=CFG.shops)continue;if(shops.some(o=>o.s===sp.s&&o.side===sp.side&&Math.abs(o.z-sp.z)<4))continue;per.set(k,(per.get(k)||0)+1);shops.push(sp);}
   if(!shops.length)return;
   const geo=new T.PlaneGeometry(3.4,3.4);geo.translate(0,1.7,0);
   const cell=new T.InstancedBufferAttribute(new Float32Array(shops.length*2),2);geo.setAttribute('aCell',cell);
   const mat=new T.MeshBasicMaterial({map:shopAtlas(),color:new T.Color(1.15,1.1,1.05)});
   mat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aCell;').replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv=(vMapUv+aCell)*.25;');};mat.customProgramCacheKey=()=>'nu-apple-shop';
   shopMesh=new T.InstancedMesh(geo,mat,shops.length);shopMesh.name='Nu Apple shop fronts';noHit(shopMesh);
   const m=new T.Matrix4(),q=new T.Quaternion(),one=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0);
   shops.forEach((sp,i)=>{const k=i%SHOPS.length;cell.setXY(i,k%4,3-((k/4)|0));sp.y=ground(sp.x,sp.z);q.setFromAxisAngle(up,sp.yaw);m.compose(new T.Vector3(sp.x,sp.y,sp.z),q,one);shopMesh.setMatrixAt(i,m);sp.matrix=m.clone();
    staticGlows.push([sp.x+sp.side*1.5,sp.z,2.6,3.6,0,new T.Color(SHOPS[k][1]).lerp(new T.Color(1,.7,.4),.6)]);sp.glow=staticGlows.length-1;});
   group.add(shopMesh);
  }
  let hiddenSites=new Set(),siteCheck=0;
  function followRuins(t){
   if(t<siteCheck||!shopMesh||!district.breaker?.inspect)return;siteCheck=t+2;
   let sites=[];try{sites=district.breaker.inspect().sites||[];}catch{}
   const down=new Set(sites.filter(s=>(s.gone||0)>0).map(s=>s.id));if(down.size===hiddenSites.size&&[...down].every(id=>hiddenSites.has(id)))return;hiddenSites=down;
   const zero=new T.Matrix4().makeScale(0,0,0);shops.forEach((sp,i)=>{const off=down.has(sp.s.id);shopMesh.setMatrixAt(i,off?zero:sp.matrix);staticGlows[sp.glow][6]=off;});shopMesh.instanceMatrix.needsUpdate=true;
  }

  // ------------------------------------------------------------------ cars
  let carMesh=null,carLen=4.8;const cars=[];
  const PAINT=[0x8a1f1f,0x1f3d8a,0xd8d2c4,0x1d1f22,0x2f6b3a,0xc9a227,0x6b6f75,0x5a2a6b];
  async function buildCars(){
   const gltf=await root.showroomAssets.model('/assets/cowninja/props/pickup.glb');const sc=gltf.scene;sc.updateMatrixWorld(true);
   const list=[];const lights={head:new T.Vector3(),headN:0};
   sc.traverse(o=>{if(!o.isMesh)return;const mats=[].concat(o.material);const g0=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g0.applyMatrix4(o.matrixWorld);
    const groups=g0.groups.length?g0.groups:[{start:0,count:g0.attributes.position.count,materialIndex:0}];
    for(const gr of groups){const m=mats[gr.materialIndex]||mats[0],name=m.name||'',n=gr.count,p=new Float32Array(n*3),c=new Float32Array(n*3),paint=new Float32Array(n),glow=new Float32Array(n);
     p.set(g0.attributes.position.array.subarray(gr.start*3,(gr.start+n)*3));const col=m.color||new T.Color(1,1,1),isPaint=/dark-green/.test(name),gl=/headlights/.test(name)?1:/rear-lights/.test(name)?2:0;
     for(let i=0;i<n;i++){c[i*3]=col.r;c[i*3+1]=col.g;c[i*3+2]=col.b;paint[i]=isPaint?1:0;glow[i]=gl;if(gl===1){lights.head.x+=p[i*3];lights.head.y+=p[i*3+1];lights.head.z+=p[i*3+2];lights.headN++;}}
     const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('aPaint',new T.BufferAttribute(paint,1));g.setAttribute('aGlow',new T.BufferAttribute(glow,1));list.push(g);}});
   let geo=merge(list);geo.computeBoundingBox();const bb=geo.boundingBox,size=bb.getSize(new T.Vector3()),ctr=bb.getCenter(new T.Vector3());
   // Front along +z, wheels on y = 0, about 4.8 m long.
   const alongX=size.x>size.z,head=lights.headN?lights.head.divideScalar(lights.headN):ctr.clone();
   geo.translate(-ctr.x,-bb.min.y,-ctr.z);
   if(alongX)geo.rotateY((head.x>ctr.x)?Math.PI/2:-Math.PI/2);else if(head.z<ctr.z)geo.rotateY(Math.PI);
   const k=4.8/Math.max(size.x,size.z);geo.scale(k,k,k);geo.computeBoundingBox();carLen=geo.boundingBox.max.z-geo.boundingBox.min.z;geo.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),3);
   const aLight=new T.InstancedBufferAttribute(new Float32Array(CFG.cars*4).fill(.4),4);aLight.setUsage(T.DynamicDrawUsage);geo.setAttribute('aLight',aLight);
   const mat=new T.MeshBasicMaterial({vertexColors:true});
   mat.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aPaint;attribute float aGlow;attribute vec4 aLight;varying float vPaint;varying float vGlow;varying vec4 vLit;varying float vShadeC;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\n vPaint=aPaint;vGlow=aGlow;vLit=aLight;vShadeC=.6+.4*max(0.,dot(normalize(mat3(instanceMatrix)*normal),vec3(.3,.85,.4)));');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vPaint;varying float vGlow;varying vec4 vLit;varying float vShadeC;')
     .replace('#include <color_fragment>',`#include <color_fragment>
 if(vGlow>1.5)diffuseColor.rgb=vec3(1.,.06,.04)*(1.2+vLit.w*2.5);else if(vGlow>.5)diffuseColor.rgb=vec3(1.6,1.45,1.15);else diffuseColor.rgb*=vLit.rgb*vShadeC;`);
   };mat.customProgramCacheKey=()=>'nu-apple-car';
   // vColor already carries instanceColor (paint) times the vertex colour; keep the paint on the body only.
   const colors=new Float32Array(geo.attributes.color.array.length);colors.set(geo.attributes.color.array);
   for(let i=0;i<geo.attributes.aPaint.count;i++)if(geo.attributes.aPaint.array[i]>.5){colors[i*3]=colors[i*3+1]=colors[i*3+2]=1;}
   geo.setAttribute('color',new T.BufferAttribute(colors,3));
   carMesh=new T.InstancedMesh(geo,mat,CFG.cars);carMesh.name='Nu Apple cars';noHit(carMesh);carMesh.count=0;carMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   // Non-paint parts must not take the paint: their instanceColor multiply is undone per vertex (aPaint 0 -> white tint).
   mat.onBeforeCompile=(base=>sh=>{base(sh);sh.vertexShader=sh.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n #ifdef USE_INSTANCING_COLOR\n vColor.rgb=mix(color.rgb,color.rgb*instanceColor.rgb,aPaint);\n #endif');})(mat.onBeforeCompile);
   for(let i=0;i<CFG.cars;i++)carMesh.setColorAt(i,new T.Color(PAINT[i%PAINT.length]));
   carMesh.carLight=aLight;group.add(carMesh);
  }
  function spawnCar(c,far){const sp=anySpot(2.2,far?{x:camera.position.x,z:camera.position.z,r:45}:null)||anySpot(2.2);if(!sp)return false;c.x=sp[0];c.z=sp[1];c.yaw=Math.random()*6.283;c.speed=0;c.path=null;c.pi=0;c.wait=rand(0,2);c.stuck=0;c.panic=0;c.brake=0;c.light=[.4,.4,.4];c.lightT=0;c.cruise=rand(6,8.5);c.y=ground(c.x,c.z);return true;}

  // ------------------------------------------------------------------ agents
  const peds=[];let built=false,t0=performance.now(),now=0;
  function spawnPed(p){const sp=anySpot(1)||[layout.spawn[0],layout.spawn[1]-6];p.x=sp[0];p.z=sp[1];p.yaw=Math.random()*6.283;p.vx=p.vz=0;p.state='idle';p.wait=rand(0,4);p.path=null;p.pi=0;p.panic=0;p.anim=null;p.light=[.35,.35,.35];p.lightT=Math.random();p.y=ground(p.x,p.z);p.yAt=0;p.acc=0;p.scale=rand(.93,1.07);p.walk=rand(1.05,1.5);}
  async function build(){
   if(!root.GardenCharacterRocketbox||!root.GardenAnim)throw Error('people unavailable');
   const per=Math.ceil(CFG.peds/CFG.people.length);
   for(const id of CFG.people){try{kinds.push(await bakePerson(id,per));}catch(e){console.warn('Nu Apple: person '+id+' unavailable',e);}}
   for(let i=0;i<CFG.peds&&kinds.length;i++){const k=kinds[i%kinds.length];if(k.list.length>=per)continue;const p={kind:k,voice:k.female?'f':'m'};spawnPed(p);k.list.push(p);peds.push(p);}
   try{await buildCars();for(let i=0;i<CFG.cars;i++){const c={i};if(spawnCar(c,false))cars.push(c);}}catch(e){console.warn('Nu Apple: cars unavailable',e);}
   if(renderer?.compileAsync){group.visible=true;try{await renderer.compileAsync(group,camera,scene);}catch{}}
   built=true;
  }
  let building_=null;

  // ------------------------------------------------------------------ alarm: gunfire and blasts
  let lastScream=0,screams=0,sirenAt=-1e9;const alarms=[];const sound=()=>root.btrSound;
  function alarm(x,z,kind='shot'){
   alarms.push({t:+now.toFixed(1),x:+x.toFixed(1),z:+z.toFixed(1),kind});if(alarms.length>12)alarms.shift();
   // Gunfire carries less far than a blast; your own shots are the closest thing to them.
   const cam=camera.position,mine=Math.hypot(x-cam.x,z-cam.z)<2;
   if(!built)return;const r=kind==='blast'?50:mine?30:20;let fresh=0,nearest=1e9;
   for(const p of peds){const d=Math.hypot(p.x-x,p.z-z);if(d>r)continue;if(p.state!=='flee'){fresh++;p.fleeAt=0;const dc=Math.hypot(p.x-cam.x,p.z-cam.z);if(dc<nearest)nearest=dc;}
    p.state='flee';p.path=null;p.from=[x,z];p.panic=Math.max(p.panic||0,now+rand(6,11)*(kind==='blast'?1.4:1));p.speed=rand(3.8,4.8);}
   for(const c of cars){const d=Math.hypot(c.x-x,c.z-z);if(d<r*1.3){c.panic=now+rand(6,10);if(c.path==null||Math.random()<.5){c.path=null;}}}
   // a few screams from the crowd (positioned by distance to you)
   if(fresh&&nearest<45){const n=Math.min(3,1+(fresh/4|0));for(let k=0;k<n;k++){if(now-lastScream<.35*k+1.1&&k===0)break;const g=.42*clamp(1-nearest/45,.15,1);sound()?.play?.(Math.random()<.5?'scream-f':'scream-m',{gain:g*(k?.6:1),delay:k*rand(.15,.5)});}lastScream=now;}
   if(kind==='blast'&&now-sirenAt>45){sirenAt=now;sound()?.play?.(Math.random()<.5?'siren':'vice-police-siren',{gain:.16,delay:rand(3,7)});}
  }
  root.edenNoise.on((p,kind)=>{if(p&&group.visible)alarm(p.x,p.z,kind);});

  // ------------------------------------------------------------------ per-frame
  const m4=new T.Matrix4(),qq=new T.Quaternion(),vp=new T.Vector3(),vs=new T.Vector3(),up=new T.Vector3(0,1,0),probe={color:new T.Color(),direction:new T.Vector3(),lamps:0,moon:0},pp=new T.Vector3();
  let botList=[],botAt=0,soundAt=0,carPassAt=0,frameMs=0;
  function lightAt(o,x,y,z,k){if(now<o.lightT)return;o.lightT=now+rand(.6,1);pp.set(x,y,z);
   const ok=root.edenBaked?.sampleBeyond?.(pp,probe);let r=.36,g=.36,b=.4;if(ok){{const l=(probe.color.r+probe.color.g+probe.color.b)/3;r=(probe.color.r+l)*.5*k;g=(probe.color.g+l)*.5*k;b=(probe.color.b+l)*.5*k;}const m=Math.max(r,g,b);if(m>1.4){r*=1.4/m;g*=1.4/m;b*=1.4/m;}r=Math.max(r,.075);g=Math.max(g,.08);b=Math.max(b,.095);}
   o.light[0]=r;o.light[1]=g;o.light[2]=b;}
  function setAnim(p,name,rate){
   const c=p.kind.clips[name],r=c.len/c.period*rate;if(p.anim===name&&Math.abs(r-p.rate)<p.rate*.12)return;
   const ut=p.kind.u.uTime.value;let phase;if(p.anim===name){const fr=((ut*p.rate+p.phase)%c.len+c.len)%c.len;phase=fr-ut*r;}else phase=Math.random()*c.len;
   p.anim=name;p.rate=r;p.phase=phase;p.start=c.start;p.len=c.len;
  }
  function stepPed(p,dt,cam){
   // Thinking: a goal, a path, a pause at the end; fleeing: away from the noise, a fresh heading every 0.4 s.
   if(p.state==='flee'){
    if(now>p.panic){p.state='idle';p.wait=rand(1,3);}
    else if(now>(p.fleeAt||0)){p.fleeAt=now+.4;let best=-1e9,bx=0,bz=0;const ax=p.x-p.from[0],az=p.z-p.from[1],al=Math.hypot(ax,az)||1;
     for(let k=0;k<12;k++){const a=k/12*6.283,dx=Math.cos(a),dz=Math.sin(a),c1=clearAt(p.x+dx*2,p.z+dz*2),c2=clearAt(p.x+dx*5,p.z+dz*5);if(c1<.5)continue;const s=(dx*ax+dz*az)/al*2+Math.min(c2,3)*.5+Math.min(c1,2)*.3;if(s>best){best=s;bx=dx;bz=dz;}}
     p.fx=bx;p.fz=bz;}
   }
   let tx=0,tz=0,want=0;
   if(p.state==='flee'){tx=p.fx||0;tz=p.fz||0;want=p.speed;}
   else if(p.state==='walk'&&p.path){const w=p.path[p.pi];let dx=w[0]-p.x,dz=w[1]-p.z,d=Math.hypot(dx,dz);
    if(d<.7){p.pi++;if(p.pi>=p.path.length){p.state='idle';p.path=null;p.wait=Math.random()<.35?rand(4,12):rand(.5,2.5);}else{const w2=p.path[p.pi];dx=w2[0]-p.x;dz=w2[1]-p.z;d=Math.hypot(dx,dz);}}
    if(p.path){tx=dx/(d||1);tz=dz/(d||1);want=p.walk;}}
   else if(p.state==='idle'){p.wait-=dt;if(p.wait<=0&&!p.queued){p.queued=true;searches.push(p);}}
   // Keep a little space: other people, you, the bots, the cars.
   let sx=0,sz=0;
   for(const o of peds){if(o===p)continue;const dx=p.x-o.x;if(dx>1.1||dx<-1.1)continue;const dz=p.z-o.z;if(dz>1.1||dz<-1.1)continue;const d2=dx*dx+dz*dz;if(d2<1.21&&d2>1e-6){const d=Math.sqrt(d2),f=(1.1-d)/1.1;sx+=dx/d*f;sz+=dz/d*f;}}
   const push=(ox,oz,r,k)=>{const dx=p.x-ox,dz=p.z-oz,d2=dx*dx+dz*dz;if(d2<r*r&&d2>1e-6){const d=Math.sqrt(d2),f=(r-d)/r;sx+=dx/d*f*k;sz+=dz/d*f*k;if(p.state==='walk'&&d<r*.7)want*=.5;}};
   push(cam.x,cam.z,1.7,2.2);for(let i=0;i<botList.length;i+=2)push(botList[i],botList[i+1],1.4,1.6);
   for(const c of cars){const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);push(c.x+fx*1.2,c.z+fz*1.2,2.1,2.5);push(c.x-fx*1.2,c.z-fz*1.2,2.1,2.5);if(c.speed>1.5)push(c.x+fx*4.5,c.z+fz*4.5,2.4,1.8);}
   let vx=tx*want+sx*1.6,vz=tz*want+sz*1.6;const sp=Math.hypot(vx,vz),cap=Math.max(want,1)*1.3;if(sp>cap){vx*=cap/sp;vz*=cap/sp;}
   const k=1-Math.exp(-dt*(p.state==='flee'?6:4));p.vx+=(vx-p.vx)*k;p.vz+=(vz-p.vz)*k;
   let nx=p.x+p.vx*dt,nz=p.z+p.vz*dt;
   if(clearAt(nx,nz)<.3){if(clearAt(nx,p.z)>=.3)nz=p.z;else if(clearAt(p.x,nz)>=.3)nx=p.x;else{nx=p.x;nz=p.z;p.vx*=.3;p.vz*=.3;if(p.state==='walk'){p.state='idle';p.path=null;p.wait=rand(.2,1);}}}
   p.x=nx;p.z=nz;const v=Math.hypot(p.vx,p.vz);
   if(v>.15)p.yaw+=angleTo(p.yaw,Math.atan2(p.vx,p.vz))*Math.min(1,dt*(p.state==='flee'?10:6));
   if(now>p.yAt){p.yAt=now+.5;p.y=ground(p.x,p.z);}
   if(p.state==='flee'&&v>1.2)setAnim(p,'run',v/4.4);else if(v>.35)setAnim(p,'walk',clamp(v/1.32,.6,1.5));else setAnim(p,'idle',1);
  }
  function thinkOne(){
   // One path search per frame: walkers to a spot 12-48 m away along the streets; cars to one 25-90 m away.
   const p=searches.shift();if(!p)return;p.queued=false;
   if(p.car){const g=randomSpot(p.x,p.z,25,90,2,30);const path=g&&astar(p.x,p.z,g[0],g[1],1.5,true,9000);if(path&&path.length>3){p.path=smooth(path,1.5);p.pi=1;}else p.wait=rand(1,3);return;}
   if(p.state!=='idle')return;
   const g=randomSpot(p.x,p.z,12,48,1.1);const path=g&&astar(p.x,p.z,g[0],g[1],.7,false);
   if(path&&path.length>1){p.path=smooth(path,.7);p.pi=Math.min(1,p.path.length-1);p.state='walk';}else p.wait=rand(.5,2);
  }
  function stepCar(c,dt,cam){
   if(!c.path){c.speed=Math.max(0,c.speed-dt*6);c.wait-=dt;if(c.wait<=0&&!c.queued){c.queued=true;c.car=true;searches.push(c);c.wait=2;}c.brake=1;return;}
   // Pure pursuit to a point ~5 m down the path; slow for bends; stop for anyone in the lane ahead.
   let w=c.path[c.pi];while(c.pi<c.path.length-1&&Math.hypot(w[0]-c.x,w[1]-c.z)<4.5){c.pi++;w=c.path[c.pi];}
   const dEnd=Math.hypot(w[0]-c.x,w[1]-c.z);if(c.pi>=c.path.length-1&&dEnd<2){c.path=null;c.wait=rand(1,4);return;}
   const want=Math.atan2(w[0]-c.x,w[1]-c.z),turn=angleTo(c.yaw,want);
   const panic=now<c.panic,cruise=panic?12.5:c.cruise;let target=cruise*clamp(1.15-Math.abs(turn)/1.6,.25,1);if(c.pi>=c.path.length-1)target=Math.min(target,dEnd*1.2);
   const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);let block=1e9;
   const look=(ox,oz,r)=>{const dx=ox-c.x,dz=oz-c.z,a=dx*fx+dz*fz,l=Math.abs(dx*fz-dz*fx);if(a>0&&a<14&&l<1.4+r)block=Math.min(block,a);};
   for(const p of peds)look(p.x,p.z,.3);look(cam.x,cam.z,.5);for(let i=0;i<botList.length;i+=2)look(botList[i],botList[i+1],.4);for(const o of cars)if(o!==c)look(o.x,o.z,1);
   if(block<1e9){target=Math.min(target,Math.max(0,(block-carLen*.5-2.2))*1.4);if(target<.3){c.stuck+=dt;if(c.stuck>1.6&&now>(c.honk||0)&&Math.hypot(c.x-cam.x,c.z-cam.z)<30){c.honk=now+6;sound()?.play?.('vice-car-horn',{gain:.18*clamp(1-Math.hypot(c.x-cam.x,c.z-cam.z)/30,.2,1)});}}else c.stuck=Math.max(0,c.stuck-dt);}else c.stuck=Math.max(0,c.stuck-dt);
   if(c.stuck>9){c.path=null;c.stuck=0;c.wait=1;}
   const acc=target>c.speed?(panic?6:2.8):9;c.brake=target<c.speed-.3?1:0;c.speed+=clamp(target-c.speed,-acc*dt,acc*dt);
   const maxTurn=c.speed/5;c.yaw+=clamp(turn,-maxTurn*dt,maxTurn*dt)*(c.speed>.1?1:0);
   const nx=c.x+Math.sin(c.yaw)*c.speed*dt,nz=c.z+Math.cos(c.yaw)*c.speed*dt;
   if(clearAt(nx,nz)<.9){c.speed=0;c.path=null;c.wait=rand(.5,2);}else{c.x=nx;c.z=nz;}
   if(now>(c.yAt||0)){c.yAt=now+.4;c.y=ground(c.x,c.z);}
   // the pass-by
   const dc=Math.hypot(c.x-cam.x,c.z-cam.z);if(dc<9&&c.speed>5&&now-carPassAt>4){carPassAt=now;sound()?.play?.(c.speed>10?'vice-muscle-car':'car-pass',{gain:.3*clamp(1-dc/9,.3,1)});}
  }
  const glowCol=new T.Color();
  function draw(cam){
   camera.getWorldDirection(dirV);const ut=(performance.now()/1000)%1000,R=CFG.draw,fwdX=dirV.x,fwdZ=dirV.z;
   for(const k of kinds){k.u.uTime.value=ut;let n=0;const A=k.aAnim.array,L=k.aLight.array;
    for(const p of k.list){const dx=p.x-cam.x,dz=p.z-cam.z,d2=dx*dx+dz*dz;if(d2>R*R)continue;if(d2>36&&dx*fwdX+dz*fwdZ<-.35*Math.sqrt(d2))continue;
     lightAt(p,p.x,p.y+1.1,p.z,LIGHT_K);
     qq.setFromAxisAngle(up,p.yaw);vs.set(p.scale,p.scale,p.scale);m4.compose(vp.set(p.x,p.y,p.z),qq,vs);k.mesh.setMatrixAt(n,m4);
     A[n*4]=p.start;A[n*4+1]=p.len;A[n*4+2]=p.rate;A[n*4+3]=p.phase;L[n*3]=p.light[0];L[n*3+1]=p.light[1];L[n*3+2]=p.light[2];
     if(blobN<blobMesh.instanceMatrix.count){vs.set(.62*p.scale,1,.45*p.scale);m4.compose(vp.set(p.x,p.y+.02,p.z),qq,vs);blobMesh.setMatrixAt(blobN++,m4);}
     n++;}
    k.mesh.count=n;k.mesh.instanceMatrix.needsUpdate=true;k.aAnim.needsUpdate=true;k.aLight.needsUpdate=true;}
   // static light pools
   let g=0;for(const s of staticGlows){if(s[6])continue;const dx=s[0]-cam.x,dz=s[1]-cam.z;if(dx*dx+dz*dz>90*90)continue;qq.setFromAxisAngle(up,s[4]);vs.set(s[2],1,s[3]);s[7]??=ground(s[0],s[1])+.04;m4.compose(vp.set(s[0],s[7],s[1]),qq,vs);glowMesh.setMatrixAt(g,m4);glowMesh.setColorAt(g,glowCol.copy(s[5]).multiplyScalar(.45));g++;}
   if(carMesh){let n=0;const L=carMesh.carLight.array;
    for(const c of cars){const dx=c.x-cam.x,dz=c.z-cam.z,d2=dx*dx+dz*dz;if(d2>(R+20)*(R+20))continue;
     lightAt(c,c.x,c.y+1,c.z,LIGHT_K);qq.setFromAxisAngle(up,c.yaw);m4.compose(vp.set(c.x,c.y,c.z),qq,vs.set(1,1,1));carMesh.setMatrixAt(n,m4);
     L[n*4]=c.light[0];L[n*4+1]=c.light[1];L[n*4+2]=c.light[2];L[n*4+3]=c.brake;
     // the carriage colour stays on the car; matching instanceColor follows the instance slot
     carMesh.setColorAt(n,glowCol.set(PAINT[c.i%PAINT.length]));
     if(blobN<blobMesh.instanceMatrix.count){vs.set(2.3,1,carLen*1.05);m4.compose(vp.set(c.x,c.y+.025,c.z),qq,vs);blobMesh.setMatrixAt(blobN++,m4);}
     const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
     if(g<GLOWS-2){vs.set(3.4,1,9);m4.compose(vp.set(c.x+fx*(carLen*.5+4.3),c.y+.05,c.z+fz*(carLen*.5+4.3)),qq,vs);glowMesh.setMatrixAt(g,m4);glowMesh.setColorAt(g,glowCol.setRGB(.55,.5,.4));g++;
      vs.set(2.4,1,1.6);m4.compose(vp.set(c.x-fx*(carLen*.5+.6),c.y+.05,c.z-fz*(carLen*.5+.6)),qq,vs);glowMesh.setMatrixAt(g,m4);glowMesh.setColorAt(g,glowCol.setRGB(.45+c.brake*.4,.02,.01));g++;}
     n++;}
    carMesh.count=n;carMesh.instanceMatrix.needsUpdate=true;carMesh.carLight.needsUpdate=true;if(carMesh.instanceColor)carMesh.instanceColor.needsUpdate=true;}
   glowMesh.count=g;glowMesh.instanceMatrix.needsUpdate=true;if(glowMesh.instanceColor)glowMesh.instanceColor.needsUpdate=true;
   blobMesh.count=blobN;blobMesh.instanceMatrix.needsUpdate=true;
  }
  let blobN=0;const LIGHT_K=3.6;const dirV=new T.Vector3();
  let signsPlaced=false,lastT=0,crowdGain=0;
  function update(time,dt){
   const on=!!(active()&&district.root.visible);group.visible=on&&built;
   if(!on){if(crowdGain){crowdGain=0;sound()?.layer?.('amb-crowd',0);}return;}
   const t1=performance.now();now=time;dt=Math.min(.1,dt||.016);
   // the grid (and again when the walls change: ruins, the altar), a few rows a frame
   if(building){buildRows(mobile?6:10);}else if(district.walls.length!==gridWalls&&time-gridAt>(gridReady?8:0)){gridWalls=district.walls.length;gridAt=time;building={row:0,d:new Float32Array(N)};}
   if(!gridReady){frameMs=performance.now()-t1;return;}
   if(!signsPlaced){signsPlaced=true;placeSigns();placeShops();gridWalls=district.walls.length;}
   if(!building_){building_=build().catch(e=>console.warn('Nu Apple life unavailable',e));}
   followRuins(time);
   if(!built){frameMs=performance.now()-t1;return;}
   const cam=camera.position;
   if(time>botAt){botAt=time+.2;botList.length=0;try{const bs=bots();if(bs)for(const b of bs)if(b.alive&&b.root)botList.push(b.root.position.x,b.root.position.z);}catch{}}
   thinkOne();
   for(const p of peds){const d=Math.abs(p.x-cam.x)+Math.abs(p.z-cam.z);if(d>CFG.draw*1.3&&p.state!=='flee'){p.acc+=dt;if(p.acc<.25)continue;stepPed(p,p.acc,cam);p.acc=0;}else stepPed(p,dt,cam);}
   for(const c of cars)stepCar(c,dt,cam);
   blobN=0;draw(cam);
   // street sound: the crowd's murmur with how many are near
   if(time>soundAt){soundAt=time+.3;let near=0,panicked=0;for(const p of peds){const d=Math.hypot(p.x-cam.x,p.z-cam.z);if(d<22){near++;if(p.state==='flee')panicked++;}}
    crowdGain=clamp(near/9,0,1)*.16*(panicked?.6:1);sound()?.layer?.('amb-crowd',crowdGain);}
   frameMs=frameMs*.9+(performance.now()-t1)*.1;
  }
  const api={group,update,alarm,active:()=>group.visible,
   grid:()=>({ready:gridReady,nx:NX,nz:NZ,x0:X0,z0:Z0,clearAt,path:(ax,az,bx,bz,car=false)=>{const c=astar(ax,az,bx,bz,car?1.5:.7,car,car?9000:6000);return c&&smooth(c,car?1.5:.7);},hist:()=>{const h={};for(let i=0;i<N;i++){const k=Math.min(6,Math.floor(clear[i]));h[k]=(h[k]||0)+1;}return h;}}),
   inspect:()=>({built,visible:group.visible,grid:gridReady,people:kinds.map(k=>({id:k.id,count:k.list.length,drawn:k.mesh.count,frames:k.frames,vertices:k.vertices})),peds:peds.length,fleeing:peds.filter(p=>p.state==='flee').length,walking:peds.filter(p=>p.state==='walk').length,
    cars:cars.map(c=>({x:+c.x.toFixed(1),z:+c.z.toFixed(1),speed:+c.speed.toFixed(1),path:!!c.path,panic:now<c.panic})),shops:shops.length,gate:{...gate},ms:+frameMs.toFixed(3),alarms:alarms.slice(-5),light:peds.slice(0,3).map(p=>p.light.map(v=>+v.toFixed(3)))}),
   peds:()=>peds.map(p=>({x:+p.x.toFixed(1),z:+p.z.toFixed(1),state:p.state}))};
  return api;
 }
 root.createNuAppleLife=createNuAppleLife;
})(window);
