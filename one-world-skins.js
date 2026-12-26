'use strict';
// What the One World is made of, seen close (one-world.html): the photographed ground and stone of Thy Valley
// (assets/valley/) and its painted plaster, wood and thatch (valley-build.js paint()), with tiles and bricks painted in the
// same hand, and the valley's trees at the three weights this page can afford.
//   createOneWorldSkins(THREE,{mobile}) -> {array, avg, ground:{turf,dry,dirt,cliff,pebble,road}, trees}
//     array   a texture array; layers: 0 stone 1 rubble wall 2 plaster 3 wood 4 thatch 5 tiles 6 brick 7 paint (nothing)
//     avg     the mean colour of each layer, so that a skin adds its grain and the building keeps its own colour
//     trees   a promise of [{near,mid,far,map,bark}] for each kind of leaf tree, or null (then the plain ones stay)
(function(){
 const LAYERS=['stone','wall','plaster','wood','thatch','tile','brick','paint'];
 function paint(kind,S){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});let s=kind.length*97+11;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;},K=S/512;
  // anything drawn near an edge is drawn again on the far side, so the picture repeats without a seam
  const wrap=f=>{for(const x of [-S,0,S])for(const y of [-S,0,S]){g.save();g.translate(x,y);f();g.restore();}};
  const blot=(n,size,tones,a)=>{for(let i=0;i<n;i++){const x=r()*S,y=r()*S,q=size*(.4+r())*S,t=tones[Math.floor(r()*tones.length)];wrap(()=>{if(x+q<0||x-q>S||y+q<0||y-q>S)return;const d=g.createRadialGradient(x,y,0,x,y,q);d.addColorStop(0,t+a+')');d.addColorStop(1,t+'0)');g.fillStyle=d;g.fillRect(x-q,y-q,q*2,q*2);});}};
  if(kind==='plaster'){g.fillStyle='#d8c6a4';g.fillRect(0,0,S,S);blot(60,.16,['rgba(120,92,58,','rgba(250,238,210,','rgba(168,140,98,'],'.17');for(let i=0;i<700;i++){const x=r()*S,y=r()*S,a=r()*6.3,l=(3+r()*9)*K;g.strokeStyle=`rgba(${r()<.5?'90,66,36':'255,244,214'},.22)`;g.lineWidth=.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}}
  if(kind==='wood'){// six boards wide, each with its own tone and grain
   for(let b=0;b<6;b++){const x0=b*S/6,w=S/6,t=.86+r()*.26;g.fillStyle=`rgb(${179*t|0},${160*t|0},${132*t|0})`;g.fillRect(x0,0,w+1,S);g.save();g.beginPath();g.rect(x0,0,w,S);g.clip();for(let i=0;i<46;i++){const x=x0+r()*w,d=(r()-.5)*9*K;g.strokeStyle=`rgba(${r()<.58?'84,62,40':'228,210,182'},${.1+r()*.32})`;g.lineWidth=(.6+r()*2.2)*K;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+d,S*.33,x-d,S*.66,x,S);g.stroke();}if(r()<.7){const y=r()*S,x=x0+w*(.3+r()*.4);for(let q=4;q>0;q--){g.fillStyle=`rgba(70,46,26,${.16+.05*q})`;g.beginPath();g.ellipse(x,y,q*2*K,q*3.4*K,0,0,7);g.fill();}}g.restore();g.fillStyle='rgba(24,14,6,.62)';g.fillRect(x0-1.3*K,0,2.6*K,S);}g.fillStyle='rgba(24,14,6,.62)';g.fillRect(S-1.3*K,0,1.3*K,S);}
  if(kind==='thatch'){g.fillStyle='#a88d55';g.fillRect(0,0,S,S);for(let row=0;row<6;row++){const y0=row*S/6;for(let i=0;i<620;i++){const x=r()*S,y=y0+r()*S/6*.5,l=S/6*(.7+r()*.6),t=r();g.strokeStyle=t<.3?'rgba(112,88,46,.7)':t<.7?'rgba(206,178,116,.8)':'rgba(240,220,164,.8)';g.lineWidth=(.8+r()*1.5)*K;const dx=(r()-.5)*7*K;for(const oy of y+l>S?[0,-S]:[0]){g.beginPath();g.moveTo(x,y+oy);g.lineTo(x+dx,y+l+oy);g.stroke();}}const d=g.createLinearGradient(0,y0,0,y0+S/6);d.addColorStop(0,'rgba(50,34,10,.5)');d.addColorStop(.35,'rgba(30,18,4,0)');g.fillStyle=d;g.fillRect(0,y0,S,S/6);}}
  if(kind==='tile'){const R=8,C=8,h=S/R,w=S/C;g.fillStyle='#4a4038';g.fillRect(0,0,S,S);// rows laid from the top, so each lies over the one above
   for(let j=-1;j<=R;j++){const jj=(j+R)%R;for(let i=-1;i<=C;i++){const id=jj*31+((i+C)%C)*17,q=(Math.sin(id*12.9898)*43758.5453)%1,t=.8+Math.abs(q)*.36,x=(i+(jj%2)*.5)*w,y=j*h;g.save();g.translate(x,y);const d=g.createLinearGradient(0,0,0,h*1.12);d.addColorStop(0,`rgb(${120*t|0},${114*t|0},${106*t|0})`);d.addColorStop(.75,`rgb(${196*t|0},${188*t|0},${178*t|0})`);d.addColorStop(1,`rgb(${226*t|0},${218*t|0},${206*t|0})`);g.fillStyle=d;g.beginPath();g.moveTo(w*.03,0);g.lineTo(w*.97,0);g.lineTo(w*.97,h*.82);g.quadraticCurveTo(w*.5,h*1.24,w*.03,h*.82);g.closePath();g.fill();g.strokeStyle='rgba(30,22,16,.55)';g.lineWidth=2*K;g.stroke();g.restore();}}
   blot(26,.12,['rgba(70,60,50,','rgba(235,225,205,','rgba(96,104,70,'],'.2');}
  if(kind==='brick'){const R=14,C=5,h=S/R,w=S/C,m=3.4*K;g.fillStyle='#d9cfbd';g.fillRect(0,0,S,S);for(let j=0;j<R;j++)for(let i=-1;i<=C;i++){const id=j*37+((i+C)%C)*13,q=Math.abs((Math.sin(id*78.233)*43758.5453)%1),t=.72+q*.4,x=(i+(j%2)*.5)*w;g.fillStyle=`rgb(${186*t|0},${168*t|0},${156*t|0})`;g.fillRect(x+m/2,j*h+m/2,w-m,h-m);g.fillStyle='rgba(255,240,220,.16)';g.fillRect(x+m/2,j*h+m/2,w-m,2*K);g.fillStyle='rgba(30,14,8,.28)';g.fillRect(x+m/2,(j+1)*h-m/2-2.6*K,w-m,2.6*K);}blot(34,.1,['rgba(60,44,36,','rgba(240,226,206,'],'.18');for(let i=0;i<1200;i++){g.fillStyle=`rgba(${r()<.5?'40,26,18':'250,236,216'},.2)`;g.fillRect(r()*S,r()*S,1.6*K,1.6*K);}}
  return g.getImageData(0,0,S,S).data;}

 window.createOneWorldSkins=function(T,{mobile=false}={}){
  const S=mobile?256:512,N=LAYERS.length,data=new Uint8Array(S*S*4*N).fill(255),array=new T.DataArrayTexture(data,S,S,N),avg=LAYERS.map(()=>new T.Vector3(1,1,1));array.format=T.RGBAFormat;array.colorSpace=T.SRGBColorSpace;array.wrapS=array.wrapT=T.RepeatWrapping;array.minFilter=T.LinearMipmapLinearFilter;array.magFilter=T.LinearFilter;array.generateMipmaps=true;array.anisotropy=mobile?2:8;
  const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,put=(k,px)=>{data.set(px,k*S*S*4);let a=0,b=0,c=0,n=0;for(let i=0;i<px.length;i+=52){a+=lin(px[i]/255);b+=lin(px[i+1]/255);c+=lin(px[i+2]/255);n++;}avg[k].set(a/n,b/n,c/n);};
  for(const k of ['plaster','wood','thatch','tile','brick'])put(LAYERS.indexOf(k),paint(k,S));array.needsUpdate=true;
  const photo=url=>new Promise(done=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,S,S);done(g.getImageData(0,0,S,S).data);};im.onerror=()=>done(null);im.src=url;});
  const ready=Promise.all([photo('/assets/valley/stone.webp'),photo('/assets/valley/stonewall.webp')]).then(p=>{p.forEach((px,k)=>px&&put(k,px));array.needsUpdate=true;});
  const ground={};for(const k of ['turf','dry','dirt','cliff','pebble','road']){const t=new T.TextureLoader().load('/assets/valley/'+k+'.webp');t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=mobile?2:8;ground[k]=t;}

  // ---------------------------------------------------------------- trees: the valley's own, made lighter
  // Keep a share of the leaves and enlarge them; of the branches keep the largest pieces. 5.6 m high, feet at 0.
  const hash=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
  function slim(mesh,share,grow,most){const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry,P=g.attributes.position,Nn=g.attributes.normal,UV=g.attributes.uv,tri=P.count/3,leaf=share<1,quad=leaf?2:1,pos=[],nn=[],uv=[],A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),nm=new T.Matrix3().getNormalMatrix(mesh.matrixWorld);let least=0,area=null;
   if(!leaf&&tri>most){area=[];for(let t=0;t<tri;t++){A.fromBufferAttribute(P,t*3);B.fromBufferAttribute(P,t*3+1).sub(A);C.fromBufferAttribute(P,t*3+2).sub(A);area.push(B.cross(C).length());}least=[...area].sort((x,y)=>y-x)[most];}
   for(let t=0;t+quad<=tri;t+=quad){if(leaf&&hash(t,17)>share||area&&area[t]<least)continue;const c=new T.Vector3(),vs=[];for(let k=0;k<quad*3;k++){const v=new T.Vector3().fromBufferAttribute(P,t*3+k).applyMatrix4(mesh.matrixWorld);vs.push(v);c.add(v);}c.multiplyScalar(1/vs.length);
    vs.forEach((v,k)=>{if(leaf)v.sub(c).multiplyScalar(grow).add(c);pos.push(v.x,v.y,v.z);A.fromBufferAttribute(Nn,t*3+k).applyMatrix3(nm).normalize();nn.push(A.x,A.y,A.z);uv.push(UV.getX(t*3+k),UV.getY(t*3+k));});}
   return {pos,nn,uv,leaf};}
  const join=(list,y0,s)=>{const pos=[],nn=[],uv=[],L=[];for(const q of list)for(let i=0;i<q.pos.length/3;i++){const x=q.pos[i*3]*s,y=(q.pos[i*3+1]-y0)*s,z=q.pos[i*3+2]*s;pos.push(x,y,z);if(q.leaf){const l=Math.hypot(x,(y-3.2)*1.1,z)||1;nn.push(x/l,(y-3.2)*1.1/l*.7+.35,z/l);}else nn.push(q.nn[i*3],q.nn[i*3+1],q.nn[i*3+2]);uv.push(q.uv[i*2],q.uv[i*2+1]);L.push(q.leaf?1:0);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('aLeaf',new T.Float32BufferAttribute(L,1));return g;};
  const rest=()=>new Promise(r=>setTimeout(r,0));
  async function trees(){try{await ready;const gl=await new window.ShowroomGLTFLoader().loadAsync('/assets/look-pilot/trees.glb');gl.scene.updateMatrixWorld(true);const out=[];
    for(const name of mobile?['oak_a']:['oak_a','ash_a']){const node=gl.scene.getObjectByName(name);if(!node)continue;const box=new T.Box3().setFromObject(node),s=5.6/(box.max.y-box.min.y),ms=[];node.traverse(o=>{if(o.isMesh)ms.push(o);});const leafy=m=>/leav/i.test(m.name),L=ms.find(leafy),B=ms.find(m=>!leafy(m)),kind={map:L.material.map,bark:B.material.map};
     for(const [w,share,grow,most] of mobile?[['near',.07,3.4,240],['mid',.034,4.7,100],['far',.016,6.6,40]]:[['near',.3,1.7,1900],['mid',.1,2.8,420],['far',.035,4.7,100]]){await rest();kind[w]=join([slim(L,share,grow,0),slim(B,1,1,most)],box.min.y,s);}out.push(kind);}
    return out.length?out:null;}catch(e){console.warn('The trees did not load:',e.message);return null;}}

  // a spruce: whorls of drooping boughs, each a card with needles painted on it
  function bough(){const S=256,c=document.createElement('canvas');c.width=S;c.height=S;const g=c.getContext('2d');let s=77;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
   const twig=(x,y,a,l,w)=>{const X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l;g.strokeStyle='#5b4630';g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();for(let i=0;i<l*1.5;i++){const t=i/(l*1.5),q=1-t*.4;for(const e of [-1,1]){const b=a+e*(.75+r()*.45),n=(7+r()*8)*q,v=.5+r()*.8;g.strokeStyle=`rgb(${70*v|0},${104*v|0},${58*v|0})`;g.lineWidth=1.9;g.beginPath();const px=x+(X-x)*t,py=y+(Y-y)*t;g.moveTo(px,py);g.lineTo(px+Math.cos(b)*n,py+Math.sin(b)*n);g.stroke();}}};
   for(let k=0;k<9;k++){const y=S-14-k*25,l=(1-k/9.6)*100+16;for(const e of [-1,1])twig(S/2,y,-Math.PI/2+e*(1.02-.015*k),l,2.4);}twig(S/2,S-2,-Math.PI/2,S-34,5);
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
  function spruce(tiers,per){const pos=[],nn=[],uv=[],L=[],quad=(P,U,l,N)=>{for(const k of [0,1,2,0,2,3]){pos.push(...P[k]);uv.push(...U[k]);nn.push(...N[k]);L.push(l);}};
   for(let t=0;t<tiers;t++){const f=t/(tiers-1),y=1.15+f*5.1,R=(1-f)**.85*1.75+.28,n=Math.max(3,Math.round(per*(1-f*.5)));for(let k=0;k<n;k++){const a=(k+(t%2)*.5)/n*6.283+t*.7,c=Math.cos(a),s=Math.sin(a),w=R*(.5+.16*hash(k,t)),drop=R*(.28+.4*hash(t,k)),up=.1,yy=(hash(t+9,k)-.5)*.34,p=(o,e,h)=>[c*o-s*e*w,h,s*o+c*e*w],m=(o,e)=>{const v=[c*o-s*e*.7,1.05,s*o+c*e*.7],l=Math.hypot(...v);return v.map(q=>q/l);};
     quad([p(0,-1,y+up+yy),p(R,-1,y-drop+yy),p(R,1,y-drop+yy),p(0,1,y+up+yy)],[[0,0],[0,1],[1,1],[1,0]],1,[m(.3,-1),m(1,-1),m(1,1),m(.3,1)]);}}
   for(const a of [0,1.05,2.1]){const c=Math.cos(a)*.42,s=Math.sin(a)*.42;quad([[-c,5.7,-s],[-c,7.1,-s],[c,7.1,s],[c,5.7,s]],[[0,0],[0,1],[1,1],[1,0]],1,[[0,1,0],[0,1,0],[0,1,0],[0,1,0]]);}
   const trunk=new T.CylinderGeometry(.04,.19,6,5,1,true).translate(0,3,0).toNonIndexed(),P=trunk.attributes.position,Q=trunk.attributes.normal,U=trunk.attributes.uv;for(let i=0;i<P.count;i++){pos.push(P.getX(i),P.getY(i),P.getZ(i));nn.push(Q.getX(i),Q.getY(i),Q.getZ(i));uv.push(U.getX(i),U.getY(i)*4);L.push(0);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('aLeaf',new T.Float32BufferAttribute(L,1));return g;}
  const pine=()=>({map:bough(),near:spruce(mobile?11:16,mobile?6:8),mid:spruce(11,6),far:spruce(8,4),needles:true});
  return {array,avg,ground,ready,trees,pine};
 };
})();
