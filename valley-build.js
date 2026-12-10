'use strict';
// What the followers of Thy Valley build, drawn (valley.html): huts, fields, the hearth, the Open Hand shrine, the temple,
// graves, and the Quiet One's black stone. Every shape is made here in code; stone comes from assets/valley/, the plaster,
// wood, thatch, marble and cloth are painted on canvases below. All of it shares one material over a texture array.
// createValleyBuildings(THREE, scene, {mobile}) -> {update(sim, t, dt, night), flames, smoke()}
(function(root){
 const L=root.ValleyLand,LAYER={stone:0,wall:1,plaster:2,wood:3,thatch:4,marble:5,cloth:6},METRES=[1.7,2.2,2.4,1.3,1.5,2.6,1.2];
 // ------------------------------------------------------------------ painted surfaces
 function paint(kind,S){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});let s=kind.length*97+11;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  // anything drawn near an edge is drawn again on the far side, so the picture repeats without a seam
  const wrap=f=>{for(const x of [-S,0,S])for(const y of [-S,0,S]){g.save();g.translate(x,y);f();g.restore();}};
  const blot=(n,size,tones,a)=>{for(let i=0;i<n;i++){const x=r()*S,y=r()*S,q=size*(.4+r())*S,t=tones[Math.floor(r()*tones.length)];wrap(()=>{const d=g.createRadialGradient(x,y,0,x,y,q);d.addColorStop(0,t+a+')');d.addColorStop(1,t+'0)');g.fillStyle=d;g.fillRect(x-q,y-q,q*2,q*2);});}};
  if(kind==='plaster'){g.fillStyle='#d8c6a4';g.fillRect(0,0,S,S);blot(60,.16,['rgba(120,92,58,','rgba(250,238,210,','rgba(168,140,98,'],'.17');for(let i=0;i<700;i++){const x=r()*S,y=r()*S,a=r()*6.3,l=3+r()*9;g.strokeStyle=`rgba(${r()<.5?'90,66,36':'255,244,214'},.22)`;g.lineWidth=.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}}
  if(kind==='wood'){g.fillStyle='#b3a084';g.fillRect(0,0,S,S);for(let i=0;i<260;i++){const x=r()*S,w=.6+r()*2.6;g.strokeStyle=`rgba(${r()<.55?'84,66,46':'224,206,178'},${.1+r()*.3})`;g.lineWidth=w;wrap(()=>{g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+6*r(),S*.33,x-6,S*.66,x,S);g.stroke();});}for(let i=0;i<4;i++){const y=i*S/4+r()*20;g.fillStyle='rgba(24,14,6,.5)';}}
  if(kind==='thatch'){g.fillStyle='#a88d55';g.fillRect(0,0,S,S);for(let row=0;row<6;row++){const y0=row*S/6;for(let i=0;i<620;i++){const x=r()*S,y=y0+r()*S/6*.5,l=S/6*(.7+r()*.6),t=r();g.strokeStyle=t<.3?'rgba(112,88,46,.7)':t<.7?'rgba(206,178,116,.8)':'rgba(240,220,164,.8)';g.lineWidth=.8+r()*1.5;const dx=(r()-.5)*7;wrap(()=>{g.beginPath();g.moveTo(x,y);g.lineTo(x+dx,y+l);g.stroke();});}const d=g.createLinearGradient(0,y0,0,y0+S/6);d.addColorStop(0,'rgba(50,34,10,.42)');d.addColorStop(.35,'rgba(30,18,4,0)');g.fillStyle=d;g.fillRect(0,y0,S,S/6);}}
  if(kind==='marble'){g.fillStyle='#e9e2d3';g.fillRect(0,0,S,S);blot(40,.2,['rgba(196,182,156,','rgba(255,252,244,','rgba(170,168,166,'],'.2');for(let i=0;i<16;i++){let x=r()*S,y=r()*S,a=r()*6.3;g.strokeStyle=`rgba(128,118,104,${.1+r()*.2})`;g.lineWidth=.5+r()*1.4;g.beginPath();g.moveTo(x,y);for(let k=0;k<26;k++){a+=(r()-.5)*.8;x+=Math.cos(a)*S*.022;y+=Math.sin(a)*S*.022;g.lineTo(x,y);}g.stroke();}}
  if(kind==='cloth'){g.fillStyle='#efe9dc';g.fillRect(0,0,S,S);for(let i=0;i<S;i+=2){g.fillStyle=`rgba(90,70,50,${.05+r()*.12})`;g.fillRect(i,0,1,S);g.fillRect(0,i,S,1);}}
  return g.getImageData(0,0,S,S).data;}

 root.createValleyBuildings=function(T,scene,{mobile=false}={}){
  const S=mobile?256:512,N=METRES.length,data=new Uint8Array(S*S*4*N),array=new T.DataArrayTexture(data,S,S,N),time={value:0};array.format=T.RGBAFormat;array.colorSpace=T.SRGBColorSpace;array.wrapS=array.wrapT=T.RepeatWrapping;array.minFilter=T.LinearMipmapLinearFilter;array.magFilter=T.LinearFilter;array.generateMipmaps=true;array.anisotropy=mobile?2:8;
  for(const k of ['plaster','wood','thatch','marble','cloth'])data.set(paint(k,S),LAYER[k]*S*S*4);for(const k of [0,1])for(let i=0;i<S*S;i++)data.set([140,132,120,255],(k*S*S+i)*4);array.needsUpdate=true;
  for(const [k,url] of [[0,'stone'],[1,'stonewall']]){const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,S,S);data.set(g.getImageData(0,0,S,S).data,k*S*S*4);array.needsUpdate=true;};im.src='/assets/valley/'+url+'.webp';}

  // ---------------------------------------------------------------- one material for all of it
  // state per building: x how much of it stands (0 to 1, in pieces), y lamplight, z char, w look (0 plain, 1 mercy, 2 dread).
  // aPart: when this piece goes up, and how long it takes to settle. It drops the last stretch into place.
  const DROP='{float k=clamp((iState.x*(1.+aPart.y)-aPart.x)/aPart.y,0.,1.);if(k<=.004)transformed=vec3(0.,-40.,0.);else transformed.y+=(1.-k)*(1.-k)*1.7;}';
  const mat=new T.MeshStandardMaterial({roughness:.9,metalness:0,side:T.DoubleSide,vertexColors:true});
  mat.onBeforeCompile=sh=>{sh.uniforms.uTex={value:array};sh.uniforms.uT=time;
   sh.vertexShader='attribute vec2 uv2d;attribute vec2 aSurf;attribute vec4 iState;attribute vec2 aPart;varying vec3 vT;varying float vG;varying vec4 vS;varying float vY;uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvT=vec3(uv2d,aSurf.x);vG=aSurf.y;vS=iState;vY=position.y;if(aSurf.x>5.5){float k=max(0.,-uv2d.y)*.12;transformed.xz+=vec2(sin(uT*1.7+position.x*2.+position.y),cos(uT*1.3+position.z*2.+position.y*1.3))*k;}'+DROP);
   sh.fragmentShader='uniform highp sampler2DArray uTex;uniform float uT;varying vec3 vT;varying float vG;varying vec4 vS;varying float vY;\n'+sh.fragmentShader
    .replace('#include <map_fragment>',`vec4 tx=texture(uTex,vec3(vT.xy,floor(vT.z+.5)));float gold=step(.5,-vG);diffuseColor.rgb*=tx.rgb;
     float dread=step(1.5,vS.w);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.2,.19,.215),dread*(1.-gold)*step(.5,abs(vT.z-6.)));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.72,.46,.14),vec3(.42,.05,.02),dread),gold);
     diffuseColor.rgb*=mix(1.,.16,vS.z);diffuseColor.rgb*=.62+.38*smoothstep(-.2,.9,vY);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.3,gold);').replace('#include <metalnessmap_fragment>','float metalnessFactor=gold*.75;')
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=max(vG,0.)*vS.y*vec3(1.,.52,.17)*2.6*(.88+.12*sin(uT*5.+vT.x*3.));totalEmissiveRadiance+=gold*mix(vec3(.3,.19,.05),vec3(.6,.05,.01),dread)*(.5+vS.y*.9)*step(.5,vS.w);');};
  const depthMat=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});depthMat.onBeforeCompile=sh=>{sh.vertexShader='attribute vec4 iState;attribute vec2 aPart;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+DROP);};

  // ---------------------------------------------------------------- the modeller: shapes added to one mesh
  const M=new T.Matrix4(),E=new T.Euler(),QQ=new T.Quaternion(),c1=new T.Color();
  class Model{
   constructor(){this.p=[];this.n=[];this.c=[];this.u=[];this.s=[];this.k=[];this.parts=0;}
   // g: geometry, layer, colour, at:[x,y,z], turn:[x,y,z], glow (1 a lit window, -1 gilding), own: keep the geometry's own uv times these repeats
   add(g,layer,colour='#ffffff',{at=[0,0,0],turn=[0,0,0],scale=1,glow=0,own=null,wobble=0}={}){
    g=g.index?g.toNonIndexed():g;M.compose(new T.Vector3(...at),QQ.setFromEuler(E.set(...turn)),Array.isArray(scale)?new T.Vector3(...scale):new T.Vector3(scale,scale,scale));g.applyMatrix4(M);const P=g.attributes.position,NN=g.attributes.normal,UV=g.attributes.uv,k=METRES[LAYER[layer]];c1.set(colour);
    for(let i=0;i<P.count;i+=3){const ax=Math.abs(NN.getX(i)+NN.getX(i+1)+NN.getX(i+2)),ay=Math.abs(NN.getY(i)+NN.getY(i+1)+NN.getY(i+2)),az=Math.abs(NN.getZ(i)+NN.getZ(i+1)+NN.getZ(i+2));
     for(let j=i;j<i+3;j++){let x=P.getX(j),y=P.getY(j),z=P.getZ(j);if(wobble){x+=(L.noise(x*3+9,y*3+z*2)-.5)*wobble;y+=(L.noise(z*3,x*3+4)-.5)*wobble;z+=(L.noise(y*3+3,z*3+x)-.5)*wobble;}this.p.push(x,y,z);this.n.push(NN.getX(j),NN.getY(j),NN.getZ(j));this.c.push(c1.r,c1.g,c1.b);
      if(own)this.u.push(UV.getX(j)*own[0],UV.getY(j)*own[1]-(layer==='cloth'?1:0));else this.u.push(...(ay>ax&&ay>az?[x/k,z/k]:ax>az?[z/k,y/k]:[x/k,y/k]));this.s.push(LAYER[layer],glow);this.k.push(this.parts);}}
    this.parts++;return this;}
   box(w,h,d,layer,colour,o){return this.add(new T.BoxGeometry(w,h,d),layer,colour,o);}
   cyl(a,b,h,seg,layer,colour,o){return this.add(new T.CylinderGeometry(a,b,h,seg,1,o?.open||false),layer,colour,o);}
   lathe(pts,seg,layer,colour,o){return this.add(new T.LatheGeometry(pts.map(q=>new T.Vector2(q[0],q[1])),seg),layer,colour,o);}
   // a tapering limb along a curve: pts [[x,y,z,radius]]
   limb(pts,seg,layer,colour,o){const curve=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(q[0],q[1],q[2]))),n=pts.length*4,g=new T.TubeGeometry(curve,n,1,seg,false),P=g.attributes.position,NN=g.attributes.normal;for(let i=0;i<P.count;i++){const ring=Math.floor(i/(seg+1)),u=ring/n*(pts.length-1),a=Math.min(pts.length-2,Math.floor(u)),r=pts[a][3]+(pts[a+1][3]-pts[a][3])*(u-a),c=curve.getPointAt(ring/n);P.setXYZ(i,c.x+NN.getX(i)*r,c.y+NN.getY(i)*r,c.z+NN.getZ(i)*r);}const e=pts[pts.length-1];this.add(g,layer,colour,o);return this.add(new T.SphereGeometry(e[3],seg,6),layer,colour,{...o,at:[(o?.at?.[0]||0)+e[0],(o?.at?.[1]||0)+e[1],(o?.at?.[2]||0)+e[2]]});}
   mesh(count,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('uv2d',new T.Float32BufferAttribute(this.u,2));g.setAttribute('aSurf',new T.Float32BufferAttribute(this.s,2));{const n=Math.max(1,this.parts),w=1/n,a=new Float32Array(this.k.length*2);for(let i=0;i<this.k.length;i++){a[i*2]=this.k[i]/n;a[i*2+1]=w;}g.setAttribute('aPart',new T.BufferAttribute(a,2));}
    const st=new T.InstancedBufferAttribute(new Float32Array(count*4),4);st.setUsage(T.DynamicDrawUsage);for(let i=0;i<count;i++)st.setXYZW(i,99,0,0,0);g.setAttribute('iState',st);const m=new T.InstancedMesh(g,mat,count);m.customDepthMaterial=depthMat;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;m.name=name;m.userData.state=st;m.userData.parts=this.parts;this.top=g;g.computeBoundingBox();m.userData.top=g.boundingBox.max.y;scene.add(m);return m;}
  }
  const PI=Math.PI;
  function door(m,z,w=.95,h=1.65,y=0){m.box(w,h,.1,'wood','#3a2a1c',{at:[0,y+h/2,z]});for(const s of [-1,1])m.box(.13,h+.12,.2,'wood','#b98e62',{at:[s*(w/2+.05),y+h/2,z+.02]});m.box(w+.42,.15,.24,'wood','#b98e62',{at:[0,y+h+.07,z+.02]});m.box(w*.42,h*.82,.03,'wood','#8c6238',{at:[w*.22,y+h*.43,z+.065]});m.box(w*.4,h*.8,.02,'plaster','#f0a050',{at:[-w*.22,y+h*.43,z+.06],glow:.42});}
  function window_(m,at,turn){const o=(x,y,z)=>{const c=Math.cos(turn),s=Math.sin(turn);return [at[0]+x*c+z*s,at[1]+y,at[2]-x*s+z*c];};m.box(.52,.46,.07,'plaster','#4a3018',{at:o(0,0,0),turn:[0,turn,0],glow:1});m.box(.66,.09,.16,'wood','#a37a50',{at:o(0,.27,0),turn:[0,turn,0]});m.box(.66,.09,.2,'wood','#a37a50',{at:o(0,-.27,.02),turn:[0,turn,0]});m.box(.06,.46,.1,'wood','#a37a50',{at:o(0,0,.02),turn:[0,turn,0]});}
  function round(){const m=new Model(),r=2.15;
   m.lathe([[r+.2,-.7],[r+.19,.34],[r+.02,.4]],30,'wall','#d9d2c4',{own:[7,.62]});m.lathe([[r,.3],[r+.02,1],[r-.04,2.0]],30,'plaster','#f4e6cc',{own:[5,.8]});
   for(let i=0;i<9;i++){const a=.34+i/9*6.283;if(Math.abs(Math.sin(a/2))<.25)continue;m.cyl(.065,.08,2,6,'wood','#9c7450',{at:[Math.sin(a)*(r+.02),1.1,Math.cos(a)*(r+.02)]});}
   // thatch in three skirts, each a little ragged
   for(const [a,b,c] of [[[3.02,1.62],[2.36,2.36],[1.75,2.9]],[[2.1,2.5],[1.5,3.18],[.95,3.7]],[[1.25,3.35],[.6,4.02],[.1,4.62]]]){m.lathe([[a[0]-.12,a[1]-.13],a,b,c],34,'thatch','#e8cf98',{own:[11,1.15],wobble:.16});}
   m.lathe([[2.86,1.5],[2.0,1.95]],34,'thatch','#7c6234',{own:[11,.5]});m.add(new T.TorusGeometry(.2,.07,6,12),'wood','#8c6238',{at:[0,4.42,0],turn:[PI/2,0,0]});m.cyl(.03,.05,.6,6,'wood','#8c6238',{at:[0,4.8,0]});
   door(m,r+.06);window_(m,[Math.sin(1.35)*(r+.02),1.28,Math.cos(1.35)*(r+.02)],1.35);window_(m,[Math.sin(-1.35)*(r+.02),1.28,Math.cos(-1.35)*(r+.02)],-1.35);
   m.cyl(.28,.22,.5,10,'wood','#a07a50',{at:[1.45,.25,2.25]});m.box(.95,.16,.4,'wood','#a07a50',{at:[-1.6,.36,2.1],turn:[0,-.6,0]});m.box(.8,.3,.3,'wall','#c9c0b0',{at:[-1.6,.14,2.1],turn:[0,-.6,0]});return m;}
  function long(){const m=new Model(),w=4.5,d=3.3,h=1.85;
   m.box(w+.3,1.3,d+.3,'wall','#d9d2c4',{at:[0,-.2,0]});m.box(w,h,d,'plaster','#eedab6',{at:[0,h/2+.1,0]});
   for(const x of [-1,1])for(const z of [-1,1])m.box(.17,h+.2,.17,'wood','#8e6846',{at:[x*w/2,h/2+.15,z*d/2]});for(const z of [-1,1]){m.box(w+.2,.15,.15,'wood','#8e6846',{at:[0,h+.08,z*(d/2+.02)]});for(const x of [-.78,.78])m.box(.11,h,.1,'wood','#8e6846',{at:[x,h/2+.1,z*(d/2+.01)]});}
   const gable=new T.Shape();gable.moveTo(-d/2,0);gable.lineTo(d/2,0);gable.lineTo(0,2.0);gable.closePath();for(const s of [-1,1]){m.add(new T.ExtrudeGeometry(gable,{depth:.12,bevelEnabled:false}),'plaster','#eedab6',{at:[s*w/2-.06,h+.1,0],turn:[0,PI/2,0]});m.box(.14,2,.13,'wood','#8e6846',{at:[s*(w/2+.05),h+.9,0]});}
   // roof slopes, thick, with a bound ridge
   const run=d/2+.75,rise=2.32,slope=Math.hypot(run,rise),ang=Math.atan2(rise,run);for(const s of [-1,1]){const g=new T.BoxGeometry(w+1.3,.26,slope,16,1,8),u=g.attributes.uv;m.add(g,'thatch','#e0c488',{at:[0,h+.1+rise/2-.18,s*run/2],turn:[s*ang,0,0],own:[4.4,2],wobble:.15});void u;}
   m.add(new T.CylinderGeometry(.24,.24,w+1.4,9,10),'thatch','#b8995c',{at:[0,h+2.22,0],turn:[0,0,PI/2],own:[1,4],wobble:.1});for(let i=-2;i<=2;i++)m.add(new T.TorusGeometry(.26,.035,5,10),'wood','#8c6238',{at:[i*1.15,h+2.22,0],turn:[0,PI/2,0]});
   door(m,d/2+.05);window_(m,[-1.5,1.22,d/2+.03],0);window_(m,[1.5,1.22,d/2+.03],0);window_(m,[w/2+.03,1.22,0],PI/2);window_(m,[-w/2-.03,1.22,0],-PI/2);
   for(let i=0;i<9;i++)m.cyl(.1,.11,1.1,7,'wood','#b08a60',{at:[w/2+.42,.12+Math.floor(i/3)*.2,-1+(i%3)*.22],turn:[0,0,PI/2],scale:[1,.8,1]});return m;}
  // the Open Hand: five stone fingers cupped round a bowl of fire
  function shrine(){const m=new Model();m.lathe([[3.5,-.6],[3.5,.18],[3.35,.24],[3.35,.25],[2.9,.25],[2.88,.46],[2.74,.5],[0,.5]],36,'marble','#cfc2a8');
   m.lathe([[.42,.45],[.36,.8],[.3,1.05],[.62,1.32],[.86,1.52],[.8,1.55],[.5,1.36],[0,1.3]],22,'marble','#d9cfba');for(let i=0;i<10;i++){const a=i/10*6.283;m.add(new T.SphereGeometry(.16,7,5),'stone','#5a4a40',{at:[Math.sin(a)*.44,1.42,Math.cos(a)*.44],glow:.5});}
   // thumb to the side, fingers behind; open towards the hearth
   const F=[[-1.95,2.35,.36],[-.62+PI,3.75,.31],[PI-.2,4.15,.33],[PI+.22,3.95,.31],[PI+.64,3.3,.27]];for(const [a,h,r] of F){const s=Math.sin(a),c=Math.cos(a),q=d=>[s*d,c*d],P=(d,y,k)=>[q(d)[0],y,q(d)[1],r*k];m.limb([P(1.9,.3,1.35),P(2.32,h*.35,1.15),P(2.38,h*.62,1.02),P(1.98,h*.88,.9),P(1.5,h,.68)],10,'marble','#dcd2bd');m.add(new T.TorusGeometry(r*1.13,.05,6,16),'marble','#fff',{at:P(2.34,h*.5,1).slice(0,3),turn:[PI/2,0,0],glow:-1});}
   return m;}
  function temple(){const m=new Model(),R=7.1,H=5.1;
   [[10.6,-1.4,.3],[9.9,.28,.62],[9.2,.6,.94],[8.5,.92,1.26]].forEach(([r,a,b])=>m.lathe([[r,a],[r,b-.05],[r-.05,b],[r-.9,b]],64,'marble','#efe6d4',{own:[18,.35]}));m.lathe([[8.5,1.26],[0,1.27]],48,'marble','#ded3bd');const y=1.26;
   for(let i=0;i<18;i++){const a=(i+.5)/18*6.283,x=Math.sin(a)*R,z=Math.cos(a)*R;m.box(1,.22,1,'marble','#efe6d4',{at:[x,y+.11,z],turn:[0,a,0]});
    // fluted shafts with a slight swell
    const g=new T.CylinderGeometry(.33,.4,H-.75,20,5),P=g.attributes.position;for(let k=0;k<P.count;k++){const px=P.getX(k),pz=P.getZ(k),l=Math.hypot(px,pz);if(l>.1){const f=1-.07*(k%2)+.045*Math.sin((P.getY(k)/(H-.75)+.5)*PI);P.setX(k,px*f);P.setZ(k,pz*f);}}g.computeVertexNormals();m.add(g,'marble','#f4ecdc',{at:[x,y+.22+(H-.75)/2,z]});m.lathe([[.34,0],[.36,.06],[.5,.24],[.56,.3],[.56,.34]],16,'marble','#efe6d4',{at:[x,y+H-.55,z]});m.box(1.02,.18,1.02,'marble','#efe6d4',{at:[x,y+H-.12,z],turn:[0,a,0]});}
   m.lathe([[R-.55,y+H],[R+.55,y+H],[R+.55,y+H+.42],[R+.62,y+H+.46],[R+.62,y+H+.86],[R+.95,y+H+1.05],[R+.95,y+H+1.2],[R-.2,y+H+1.5],[R-.55,y+H+1.5],[R-.55,y+H]],72,'marble','#efe6d4',{own:[18,2]});m.lathe([[R+.64,y+H+.58],[R+.64,y+H+.72]],72,'marble','#fff',{glow:-1});
   // an inner wall with one tall doorway, then the ribbed dome, open to the sky
   const g=new T.CylinderGeometry(4.7,4.7,H,40,1,true,.2,6.283-.4);m.add(g,'wall','#f2e8d4',{at:[0,y+H/2,0],own:[12,2.4]});for(const s of [-1,1])m.box(.5,H,.6,'marble','#f4ecdc',{at:[s*1.12,y+H/2,4.62]});m.box(2.9,.5,.7,'marble','#f4ecdc',{at:[0,y+H*.82,4.62]});m.lathe([[4.62,y+.02],[0,y+.03]],30,'marble','#8a3a2a');m.box(1.7,H*.72,.05,'plaster','#f0a050',{at:[0,y+H*.36,3.6],glow:.5});
   const base=y+H+1.4,dome=[];for(let i=0;i<=14;i++){const a=i/14*1.32;dome.push([Math.cos(a)*6.5,base+Math.sin(a)*5.1]);}m.lathe([[6.75,base-.2],[6.75,base+.25],[6.5,base+.3],...dome.slice(1)],72,'marble','#e2d8c4',{own:[14,4]});m.lathe(dome.map(([a,b])=>[a-.22,b-.2]).reverse(),48,'marble','#a89a80');
   for(let i=0;i<18;i++){const a=i/18*6.283,pts=dome.filter((_,k)=>k%3===0||k===14).map(([r,h],k,all)=>[Math.sin(a)*(r+.04),h+.04,Math.cos(a)*(r+.04),.17-.08*k/all.length]);m.limb(pts,6,'marble','#fff',{glow:-1});}
   const [tr,th]=dome[14];m.add(new T.TorusGeometry(tr+.1,.2,8,36),'marble','#fff',{at:[0,th+.05,0],turn:[PI/2,0,0],glow:-1});
   // the crown: five gilded fingers opening round the skylight
   for(let i=0;i<5;i++){const a=i/5*6.283+.3,s=Math.sin(a),c=Math.cos(a),h=i===0?2.1:2.9+(i%2)*.4;m.limb([[s*(tr+.1),th,c*(tr+.1),.2],[s*(tr+.72),th+h*.4,c*(tr+.72),.18],[s*(tr+.62),th+h*.75,c*(tr+.62),.14],[s*(tr+.15),th+h,c*(tr+.15),.08]],8,'marble','#fff',{glow:-1});}
   for(const s of [-1,1]){m.box(.14,.14,.9,'wood','#8c6238',{at:[s*2.35,y+H-.25,R+.5]});const c=new T.PlaneGeometry(.95,3.3,3,10);m.add(c,'cloth',s<0?'#c9a24a':'#a5462c',{at:[s*2.35,y+H-1.98,R+.86],own:[1,1]});m.lathe([[.5,y],[.36,y+.3],[.24,y+1],[.6,y+1.35],[.66,y+1.5],[0,y+1.36]],14,'marble','#efe6d4',{at:[s*3.6,-.64,R+1.7]});}
   return m;}
  function scaffold(r,h,k){const m=new Model();for(let i=0;i<k;i++){const a=i/k*6.283+.4,x=Math.sin(a)*r,z=Math.cos(a)*r;m.cyl(.06,.08,h+1.2,6,'wood','#b99468',{at:[x,h/2-.2,z],turn:[.03*Math.sin(i*3),0,.03*Math.cos(i*5)]});const b=(i+1)/k*6.283+.4,x2=Math.sin(b)*r,z2=Math.cos(b)*r,l=Math.hypot(x2-x,z2-z),t=Math.atan2(x2-x,z2-z);for(const y of [.36,.74])m.box(.07,.07,l+.5,'wood','#b99468',{at:[(x+x2)/2,h*y,(z+z2)/2],turn:[0,t,0]});if(i%2)m.box(.5,.06,l,'wood','#cfa978',{at:[(x+x2)/2,h*.74+.08,(z+z2)/2],turn:[0,t,0]});else m.box(.06,Math.hypot(l,h*.38),.06,'wood','#b99468',{at:[(x+x2)/2,h*.55,(z+z2)/2],turn:[0,t,0]});}return m;}

  // every kind and tier as one mesh, drawn as often as it stands in the village
  const town=root.valleyTown(T,{Model,door,window_}),meshes={},make=(key,build,n,name,foot)=>{const m=build().mesh(n,name);m.userData.foot=foot;m.userData.n=0;meshes[key]=m;};
  make('hut1a',round,18,'Round huts',2.75);make('hut1b',town.cabin,18,'Cabins',2.6);make('hut2',long,18,'Houses',3);make('hut3',town.great,18,'Great houses',3.4);
  for(const t of [1,2,3]){make('store'+t,()=>town.store(t),3,'Store '+t,2.2+t*.4);make('workshop'+t,()=>town.workshop(t),1,'Workshop '+t,2.8+t*.3);make('tower'+t,()=>town.tower(t),6,'Tower '+t,1.9);}
  make('orchard1',town.orchard,3,'Orchards',0);make('table1',town.table,1,'Long table',0);make('monument1',town.monument,4,'Standing stones',1.5);
  const PILES=mobile?120:240,piles={wood:town.log().mesh(PILES,'Logs'),stone:town.block().mesh(PILES,'Cut stone'),food:town.sack().mesh(PILES,'Sacks')};
  const shrineMesh=shrine().mesh(1,'Open Hand shrine'),templeMesh=temple().mesh(1,'Temple'),hutFrame=scaffold(2.75,2.6,7).mesh(10,'Scaffolds'),templeFrame=scaffold(9.3,9,16).mesh(1,'Temple scaffold');
  // ---------------------------------------------------------------- the hearth, always there
  {const m=new Model();for(let i=0;i<14;i++){const a=i/14*6.283;m.add(new T.IcosahedronGeometry(.24+.07*((i*7)%3),1),'stone','#c8bfb0',{at:[Math.sin(a)*1.25,.06,Math.cos(a)*1.25],turn:[i,i*2,0],scale:[1.15,.75,1],wobble:.12});}for(let i=0;i<6;i++){const a=i/6*6.283;m.cyl(.07,.1,1.25,7,'wood','#4a3424',{at:[Math.sin(a)*.34,.34,Math.cos(a)*.34],turn:[Math.cos(a)*-.75,0,Math.sin(a)*.75]});}for(let i=0;i<5;i++){const a=i/5*6.283+.5;m.cyl(.2,.22,1.6,9,'wood','#b08a60',{at:[Math.sin(a)*3.3,.14,Math.cos(a)*3.3],turn:[0,a+PI/2,PI/2,'YXZ'].slice(0,3)});}
   const h=m.mesh(1,'Hearth');M.makeTranslation(L.HEARTH.x,L.height(L.HEARTH.x,L.HEARTH.z),L.HEARTH.z);h.setMatrixAt(0,M);h.count=1;}
  const graveMesh=(()=>{const m=new Model(),s=new T.Shape();s.moveTo(-.28,0);s.lineTo(.28,0);s.lineTo(.26,.62);s.quadraticCurveTo(.2,.9,0,.92);s.quadraticCurveTo(-.2,.9,-.26,.62);m.add(new T.ExtrudeGeometry(s,{depth:.14,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:1}),'stone','#cfc8ba',{at:[0,-.05,-.1],turn:[-.07,0,0]});m.add(new T.SphereGeometry(.5,12,6),'plaster','#6a5238',{at:[0,-.12,.75],scale:[.8,.5,1.5]});return m.mesh(60,'Graves');})();

  // ---------------------------------------------------------------- the Quiet One: a black stone with one closed eye
  const quiet=(()=>{const g=new T.Group(),h=L.height(L.QUIET.x,L.QUIET.z),U={uT:time,uOpen:{value:0}};const black=new T.MeshStandardMaterial({color:'#0b0c10',roughness:.28,metalness:.35});
   black.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);sh.vertexShader='varying vec3 vO;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');sh.fragmentShader='varying vec3 vO;uniform float uT,uOpen;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
     if(vO.z>.2){vec2 q=vec2(vO.x/.78,(vO.y-2.)/.78);float lid=.34*(1.-q.x*q.x),o=uOpen*(.9+.1*sin(uT*.6));float d=abs(q.y+lid*(1.-o*1.2))-.035;float top=abs(q.y-lid*o)-.03;float in_=step(abs(q.x),1.);float e=(smoothstep(.05,0.,d)+smoothstep(.05,0.,top)*step(.02,o))*in_;float iris=smoothstep(.04,0.,abs(length(q)-.2)-.03)*step(abs(q.y),lid*o)*in_;
     totalEmissiveRadiance+=vec3(.62,.78,1.)*(e+iris)*(.8+uOpen)*1.3;}`);};
   const s=new T.Mesh(new T.CylinderGeometry(1.2,1.62,9.4,4,6).rotateY(PI/4).scale(1.15,1,.52),black);{const P=s.geometry.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i);if(Math.abs(y)<4.6)P.setX(i,P.getX(i)*(1+.05*Math.sin(y*2.1)));}s.geometry.computeVertexNormals();}s.position.y=4.2;s.rotation.z=.035;s.castShadow=s.receiveShadow=true;g.add(s);
   const shards=new T.InstancedMesh(new T.OctahedronGeometry(.42,0).scale(.5,1.5,.4),black,14);shards.castShadow=true;g.add(shards);g.position.set(L.QUIET.x,h,L.QUIET.z);g.rotation.y=Math.atan2(L.HEARTH.x-L.QUIET.x,L.HEARTH.z-L.QUIET.z);g.name='The Quiet One';scene.add(g);return {g,shards,U,h};})();

  // ---------------------------------------------------------------- fields: furrows and a standing crop
  const FIELDS=12,FW=8.2,FD=6.4,farms=new Map(),crop={value:Array.from({length:FIELDS},()=>new T.Vector4(0,1,0,.5))},soilTex=new T.TextureLoader().load('/assets/valley/dirt.webp');soilTex.wrapS=soilTex.wrapT=T.RepeatWrapping;soilTex.colorSpace=T.SRGBColorSpace;
  const perFarm=mobile?240:520;
  const wheat=(()=>{const p=[],n=[],h=[];for(let b=0;b<7;b++){const a=b*2.4,r=.05+.035*b,x=Math.cos(a)*r,z=Math.sin(a)*r,lx=Math.cos(a)*.06,lz=Math.sin(a)*.06,w=.016,px=-Math.sin(a)*w,pz=Math.cos(a)*w,H=.84+.14*((b*3)%4)/4;const quad=(x0,z0,y0,w0,x1,z1,y1,w1,e)=>{const v=[[x0-px*w0,y0,z0-pz*w0],[x0+px*w0,y0,z0+pz*w0],[x1+px*w1,y1,z1+pz*w1],[x1-px*w1,y1,z1-pz*w1]];for(const i of [0,1,2,0,2,3]){p.push(...v[i]);n.push(0,1,0);h.push(e);}};quad(x,z,0,1,x+lx,z+lz,H*.78,.8,0);quad(x+lx,z+lz,H*.74,1.6,x+lx*1.5,z+lz*1.5,H,2.2,1);quad(x+lx*1.5,z+lz*1.5,H,2.2,x+lx*2,z+lz*2,H*1.12,.3,1);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('ear',new T.Float32BufferAttribute(h,1));const mt=new T.MeshLambertMaterial({side:T.DoubleSide});mt.onBeforeCompile=sh=>{sh.uniforms.uT=time;sh.uniforms.uFarm=crop;sh.vertexShader=`attribute float ear;attribute float iFarm;uniform float uT;uniform vec4 uFarm[${FIELDS}];varying vec3 vC;varying float vB;
`+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vec4 q=uFarm[int(iFarm+.5)];vec2 r=instanceMatrix[3].xz;float rr=fract(sin(dot(r,vec2(12.9,78.2)))*4375.5),g=clamp(q.x*1.12-rr*.12,0.,1.);transformed.y*=.06+g*1.02;transformed.xz*=.5+g*.7;transformed.xz*=1.+ear*(g-.6)*.8;float b=sin(uT*1.6+r.x*.5+r.y*.35)*.5+sin(uT*3.7+r.x*1.3)*.2;transformed.xz+=vec2(b,b*.6)*.11*position.y*position.y*g;if(q.y<.5)transformed.xz+=vec2(.3,.12)*position.y*(1.-q.y*2.);
     vec3 young=vec3(.17,.33,.06),ripe=mix(vec3(.62,.42,.11),vec3(.86,.6,.2),ear);vC=mix(young,ripe,smoothstep(.45,.95,g))*(.55+.45*position.y)*(.85+.3*rr);vC=mix(vec3(.12,.1,.09),vC,clamp(q.y*1.4,0.,1.));vB=q.z;`);sh.fragmentShader='varying vec3 vC;varying float vB;uniform float uT;\n'+sh.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <color_fragment>','diffuseColor.rgb=vC;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vC*vB*vec3(.9,.66,.28)*(.12+.07*sin(uT*2.));');};
   const m=new T.InstancedMesh(g,mt,perFarm*FIELDS);g.setAttribute('iFarm',new T.InstancedBufferAttribute(new Float32Array(perFarm*FIELDS),1));m.count=0;m.receiveShadow=true;m.frustumCulled=false;m.name='Valley wheat';scene.add(m);return m;})();
  const soilMat=new T.MeshStandardMaterial({map:soilTex,roughness:1,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  function field(f){const used=new Set([...farms.values()].map(o=>o.i));let i=0;while(used.has(i))i++;const nx=40,nz=44,g=new T.PlaneGeometry(FW,FD,nx,nz).rotateX(-PI/2),P=g.attributes.position,C=new Float32Array(P.count*3);for(let k=0;k<P.count;k++){const x=P.getX(k),z=P.getZ(k),e=Math.min(1,(Math.min(FW/2-Math.abs(x),FD/2-Math.abs(z)))/.45),fur=Math.cos(z*PI*2/.8);P.setY(k,L.height(f.x+x,f.z+z)+.05+e*(.07+.075*fur)-(1-e)*.12);const s=.5+.22*fur;C.set([s*1.02,s*.8,s*.62],k*3);}g.computeVertexNormals();g.setAttribute('color',new T.BufferAttribute(C,3));const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*4,uv.getY(k)*3);
   const m=new T.Mesh(g,soilMat.clone());m.position.set(f.x,0,f.z);m.receiveShadow=true;m.name='Field';scene.add(m);
   const fence=new Model();for(let k=0;k<26;k++){const per=2*(FW+FD),s=k/26*per;let x,z;if(s<FW){x=s-FW/2;z=FD/2;}else if(s<FW+FD){x=FW/2;z=FD/2-(s-FW);}else if(s<2*FW+FD){x=FW/2-(s-FW-FD);z=-FD/2;}else{x=-FW/2;z=-FD/2+(s-2*FW-FD);}x*=1.04;z*=1.05;const y=L.height(f.x+x,f.z+z);fence.cyl(.045,.06,.75+.15*L.hash(k,f.x),6,'wood','#a5825a',{at:[x,y+.28,z],turn:[.06*Math.sin(k*4),0,.06*Math.cos(k*7)]});if(k%7!==3){const s2=k+1,t=s2/26*per%per;let a,b;if(t<FW){a=t-FW/2;b=FD/2;}else if(t<FW+FD){a=FW/2;b=FD/2-(t-FW);}else if(t<2*FW+FD){a=FW/2-(t-FW-FD);b=-FD/2;}else{a=-FW/2;b=-FD/2+(t-2*FW-FD);}a*=1.04;b*=1.05;const y2=L.height(f.x+a,f.z+b),l=Math.hypot(a-x,b-z),q=new T.Vector3(a-x,y2-y,b-z);fence.box(.05,.06,q.length()+.06,'wood','#a5825a',{at:[(x+a)/2,(y+y2)/2+.45,(z+b)/2],turn:[-Math.atan2(y2-y,l),Math.atan2(a-x,b-z),0,'YXZ'].slice(0,3)});}}
   const fm=fence.mesh(1,'Fence');fm.setMatrixAt(0,M.makeTranslation(f.x,0,f.z));fm.count=1;fm.userData.state.setXYZW(0,99,0,0,0);
   const ditch=town.ditch(FW,FD).mesh(1,'Ditches');ditch.setMatrixAt(0,M.makeTranslation(f.x,L.height(f.x,f.z)+.02,f.z));
   const o={i,m,fm,ditch,v:crop.value[i],x:f.x,z:f.z};o.v.set(0,1,0,.5);farms.set(f.id,o);sow();return o;}
  function unfield(id){const o=farms.get(id);if(!o)return;farms.delete(id);for(const q of [o.m,o.fm,o.ditch]){scene.remove(q);q.geometry.dispose();if(q.dispose)q.dispose();}o.m.material.dispose();sow();}

  // Plants of every field are laid out in turn, so drawing only the first part thins all fields evenly from far off.
  function sow(){const at=wheat.geometry.attributes.iFarm,D=new T.Object3D(),rows=8,all=[...farms.values()],n=all.length;all.forEach((o,a)=>{const i=o.i;for(let k=0;k<perFarm;k++){const row=k%rows,x=(L.hash(k,i+3)-.5)*(FW-.8),z=(row-rows/2+.5)*.8+(L.hash(k,i+40)-.5)*.2,j=k*n+a;D.position.set(o.x+x,L.height(o.x+x,o.z+z)+.16,o.z+z);D.rotation.set(0,L.hash(k,i+80)*6.28,0);D.scale.setScalar(.95+L.hash(k,i+90)*.4);D.updateMatrix();wheat.setMatrixAt(j,D.matrix);at.setX(j,i);}});wheat.userData.all=n*perFarm;wheat.instanceMatrix.needsUpdate=true;at.needsUpdate=true;}

  // ---------------------------------------------------------------- flames: hearth, shrine, temple bowls, and whatever is burning
  const FMAX=36,flames=(()=>{const g=new T.PlaneGeometry(1,1.9).translate(0,.82,0),a=new T.InstancedBufferAttribute(new Float32Array(FMAX*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute('iF',a);const m=new T.InstancedMesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uT:time},vertexShader:'attribute vec4 iF;varying vec2 vU;varying float vS;void main(){vU=uv;vS=fract(iF.x*.37+iF.z*.71);vec3 c=iF.xyz;vec3 v=normalize(cameraPosition-c);vec3 r=normalize(vec3(v.z,0.,-v.x));vec3 u=normalize(mix(vec3(0.,1.,0.),cross(v,r),.35));vec3 p=c+(r*position.x+u*position.y)*iF.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:`varying vec2 vU;varying float vS;uniform float uT;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
     void main(){vec2 q=vec2((vU.x-.5)*2.,vU.y);float t=uT*1.5+vS*40.;float a=n(vec2(q.x*2.2,q.y*2.4-t*1.7)+vS*9.)*.6+n(vec2(q.x*5.,q.y*5.-t*3.))*.4;q.x+=(a-.5)*.75*q.y;float w=mix(.62,.02,pow(q.y,.8))*smoothstep(-.02,.14,q.y);float d=1.-smoothstep(w*.35,w,abs(q.x));float f=d*smoothstep(1.,.35,q.y+a*.42);vec3 c=mix(vec3(1.,.2,.03),vec3(1.,.72,.25),smoothstep(.2,.8,f))+vec3(.5,.5,.3)*smoothstep(.75,1.,f)*(1.-q.y);gl_FragColor=vec4(c*f*2.1,f);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     }`}),FMAX);m.frustumCulled=false;m.renderOrder=5;m.name='Valley flames';scene.add(m);return {m,a,n:0};})();
  const hearthLight=new T.PointLight('#ff9a48',0,26,1.7);hearthLight.position.set(L.HEARTH.x,L.height(L.HEARTH.x,L.HEARTH.z)+1.7,L.HEARTH.z);scene.add(hearthLight);
  const put=(x,y,z,s)=>{if(flames.n<FMAX)flames.a.setXYZW(flames.n++,x,y,z,s);};

  // ---------------------------------------------------------------- every frame
  const UP=new T.Vector3(0,1,0),POS=new T.Vector3(),ONE=new T.Vector3(1,1,1),seen=new Map(),D=new T.Object3D();let grown=0;
  // p of the work done, as whole pieces: none is ever left hanging in the air when hands stop
  const pieces=(mesh,p)=>{const n=mesh?.userData.parts||1;return Math.floor(Math.min(1,Math.max(0,p))*n+.001)/(n+1);};
  const SZ=new T.Vector3();const place=(mesh,i,b,state,size=1)=>{M.compose(POS.set(b.x,L.height(b.x,b.z)+(b.kind==='hut'?.05:0),b.z),QQ.setFromAxisAngle(UP,b.yaw),SZ.setScalar(size));mesh.setMatrixAt(i,M);mesh.userData.state.setXYZW(i,...state);};
  const done=m=>{m.instanceMatrix.needsUpdate=true;m.userData.state.needsUpdate=true;};
  // a neat pile of n pieces; and one piece somewhere
  const heaps={wood:0,stone:0,food:0},HEAD=new T.Vector3();
  function lay(res,x,y,z,yaw,tilt=0){if(heaps[res]>=PILES)return;D.position.set(x,y,z);D.rotation.set(0,yaw,tilt);D.scale.setScalar(1);D.updateMatrix();piles[res].setMatrixAt(heaps[res]++,D.matrix);}
  function heap(res,x,z,n,yaw,most=12){n=Math.min(most,Math.ceil(n-.01));if(n<1)return;const y=L.height(x,z),c=Math.cos(yaw),s=Math.sin(yaw);for(let i=0;i<n;i++){if(res==='wood'){const row=i<5?0:i<9?1:i<12?2:3,k=i-[0,5,9,12][row],off=(k-(4-row)/2)*.26;if(row>2&&k>1){lay(res,x+s*(1.9),y+.13,z+c*(1.9)+(k-3)*.26,yaw);continue;}lay(res,x+s*off,y+.13+row*.22,z+c*off,yaw);}
    else if(res==='stone'){const row=Math.floor(i/6),k=i%6,a=(k%3-1)*.5+(row%2)*.06,b=(Math.floor(k/3)-.5)*.42;lay(res,x+c*a+s*b,y+.16+row*.32,z-s*a+c*b,yaw+(L.hash(i,3)-.5)*.2);}else{const row=i<6?0:i<10?1:2,k=i-[0,6,10][row],a=(k%3-1)*.46,b=(Math.floor(k/3)-.5)*.42;lay(res,x+c*a+s*b,y+.2+row*.34,z-s*a+c*b,yaw+i*1.7);}}}
  const kindKey=(b,t)=>b.kind+t+(b.kind==='hut'&&t===1?((b.card?.byId||b.id)%2?'b':'a'):'');
  function update(sim,t,dt,night,distance=30,head=null){time.value=t;wheat.count=Math.floor((wheat.userData.all||0)*Math.max(.35,Math.min(1,1.5-distance/60)));const S=sim.state;let frames=0,tf=0,sh=0,te=0;flames.n=0;
   const flick=.9+.1*Math.sin(t*9)+.07*Math.sin(t*17.3),hy=L.height(L.HEARTH.x,L.HEARTH.z);put(L.HEARTH.x,hy+.1,L.HEARTH.z,(1.3+.5*night+(S.festival?1.1:0))*flick);hearthLight.intensity=(4+night*46+(S.festival?30:0))*flick;
   for(const k in meshes)meshes[k].userData.n=0;for(const k in heaps)heaps[k]=0;
   const add=(key,b,state)=>{const m=meshes[key];if(m&&m.userData.n<m.instanceMatrix.count)place(m,m.userData.n++,b,state);return m;};
   for(const b of S.buildings){const rec=b.up||b,p=b.done&&!b.up?1:Math.min(1,rec.work/sim.costOf(b).work);let s=seen.get(b.id);if(s===undefined||s.tier!==(b.tier||1)||s.up!==!!b.up){const was=s;s={p:b.done&&!b.up?1:was&&!was.up&&b.up?0:was&&was.up&&!b.up?1:p,tier:b.tier||1,up:!!b.up};seen.set(b.id,s);}const now=b.kind==='shrine'?shrineMesh:b.kind==='temple'?templeMesh:meshes[kindKey(b,(b.tier||1)+(b.up?1:0))],goal=pieces(now,p);s.p+=(goal-s.p)*Math.min(1,dt*2.6);if(Math.abs(goal-s.p)<.06/(now?.userData.parts||1))s.p=goal;if(p>=1&&s.p===goal)s.p=1;
    const fire=S.fires.some(f=>f.kind==='hut'&&f.ref===b.id),hurt=Math.max(0,1-b.hp/100),char=Math.min(1,hurt*.8+(fire?.25:0)),lamp=b.done?night*((b.id*7)%5?1:.35):0,worn=b.done&&b.hp<99?Math.max(.45,.55+b.hp/100*.45):1,y=L.height(b.x,b.z);
    if(b.kind==='shrine'){sh=1;place(shrineMesh,0,b,[worn<1?pieces(shrineMesh,worn):s.p,1,hurt*.5,1]);if(b.done)put(b.x,y+1.38,b.z,(1.15+night*.35)*flick);else if(frames<10)place(hutFrame,frames++,b,[1,0,0,0],1.25);}
    else if(b.kind==='temple'){te=1;const look=b.waiting||!b.done?0:(b.how||S.temple)==='dread'?2:1;place(templeMesh,0,b,[s.p,b.done?.35+night:0,0,look]);if(!b.done){tf=1;place(templeFrame,0,b,[Math.min(1,.25+s.p*1.2),0,0,0]);}else{for(const q of [-1,1])put(b.x+q*3.6,y+2.05,b.z+8.8,(1.3+night*.5)*flick);if(look)put(b.x,y+12.4,b.z,2.1*flick);}}
    else{const key=t=>kindKey(b,t);
     // an orchard hangs full only when it is ripe; an upgrade takes the old house down as the new one rises
     if(b.up){add(key(b.tier||1),b,[pieces(meshes[key(b.tier||1)],1-s.p*1.6),lamp,char,0]);add(key((b.tier||1)+1),b,[s.p,0,0,0]);}else add(key(b.tier||1),b,[b.kind==='orchard'&&b.done?pieces(meshes.orchard1,.235+.765*(b.ripe||0)):worn<1?pieces(meshes[key(b.tier||1)],worn):s.p,b.kind==='workshop'&&b.done?.55+lamp*.5:lamp,char,0]);
     const top=meshes[key(b.tier||1)]?.userData;if((!b.done||b.up)&&frames<10&&top?.foot)place(hutFrame,frames++,b,[1,0,0,0],top.foot/2.75);
     if(b.kind==='tower'&&b.done&&!b.up&&(b.tier||1)===3)put(b.x,y+7.7,b.z,(.7+night*.5)*flick);if(b.kind==='tower'&&b.done&&!b.up&&(b.tier||1)<3&&night>.2)put(b.x+.6*Math.cos(b.yaw)+.9*Math.sin(b.yaw),y+((b.tier||1)===1?5.1:6.4),b.z-.6*Math.sin(b.yaw)+.9*Math.cos(b.yaw),.42*flick);}
    // what has been carried here and not yet used
    if(!b.done||b.up){const c=sim.costOf(b),r=(meshes[b.kind+'1']||meshes.hut2).userData.foot||2.4,far=b.kind==='temple'?11.4:b.kind==='shrine'?4:r+1.1;heap('wood',b.x+Math.sin(b.yaw+.75)*far,b.z+Math.cos(b.yaw+.75)*far,((rec.woodIn||0)-(c.wood||0)*p)/2,b.yaw);heap('stone',b.x+Math.sin(b.yaw-.75)*far,b.z+Math.cos(b.yaw-.75)*far,((rec.stoneIn||0)-(c.stone||0)*p)/2,b.yaw);}}
   for(const f of S.farms)if(!f.done){heap('wood',f.x+4.6,f.z+3.2,((f.woodIn||0)*(1-Math.min(1,f.work/sim.costOf(f).work)))/1,0);}
   // the village's own piles, by the fire or at the stores' doors
   {const at=[[L.HEARTH.x+6.2,L.HEARTH.z+4.4,.4,0]];for(const b of S.buildings)if(b.kind==='store'&&b.done)at.push([b.x+Math.sin(b.yaw)*3.7,b.z+Math.cos(b.yaw)*3.7,b.yaw,b.id]);const share=at.length;at.forEach(([x,z,a])=>{const s=Math.sin(a),c=Math.cos(a);heap('wood',x-c*1.5,z+s*1.5,S.wood/2/share,a,18);heap('stone',x+c*.2,z-s*.2,S.stone/2/share,a,18);heap('food',x+c*1.7,z-s*1.7,S.food/4/share,a,14);});}
   // and on people's shoulders
   if(distance<60)for(const f of S.followers){if(!f.load||f.inside||f.held||f.fall)continue;const h=head?.(f.id,HEAD);const k=sim.folk.size(f),x=h?h.x:f.x,z=h?h.z:f.z,gy=h?h.y-2.05:L.height(f.x,f.z),s=Math.sin(f.yaw),c=Math.cos(f.yaw),res=piles[f.load.k]?f.load.k:'wood';
    if(res==='wood')for(let i=0;i<Math.min(3,Math.ceil(f.load.n/2));i++)lay('wood',x-c*(.24+(i%2)*.2),gy+(1.5+(i>1?.2:0))*k,z+s*(.24+(i%2)*.2),f.yaw+PI/2+.12);else if(res==='stone')lay('stone',x+s*.42,gy+1.02*k,z+c*.42,f.yaw);else lay('food',x-c*.22-s*.1,gy+1.5*k,z+s*.22-c*.1,f.yaw+1);}
   for(const k in meshes){meshes[k].count=meshes[k].userData.n;if(meshes[k].count)done(meshes[k]);}for(const k in piles){piles[k].count=heaps[k];if(heaps[k])piles[k].instanceMatrix.needsUpdate=true;}
   hutFrame.count=frames;done(hutFrame);shrineMesh.count=sh;done(shrineMesh);templeMesh.count=te;done(templeMesh);templeFrame.count=tf;done(templeFrame);
   if(S.wish)put(S.wish.x,L.height(S.wish.x,S.wish.z)+.15,S.wish.z,.75*flick);
   for(const f of S.fires){const y=L.height(f.x,f.z),k=Math.min(1,f.left/4);if(f.kind==='tree'){put(f.x,y+1.2,f.z,2.6*k);put(f.x+.7,y+2.6,f.z+.3,2*k);}else{put(f.x-.9,y+1.9,f.z+.5,2.2*k);put(f.x+.9,y+2.1,f.z-.4,2.4*k);put(f.x,y+3.1,f.z,2.2*k);}}
   flames.m.count=flames.n;flames.a.needsUpdate=true;
   for(const id of [...farms.keys()])if(!S.farms.some(f=>f.id===id))unfield(id);
   for(const f of S.farms){const o=farms.get(f.id)||(farms.size<FIELDS?field(f):null);if(!o)continue;const ready=f.done?1:Math.min(1,f.work/sim.costOf(f).work),wet2=(f.tier||1)>1?1:f.up?Math.min(1,f.up.work/sim.costOf(f).work):0;o.ditch.count=wet2>0?1:0;if(wet2){o.ditch.userData.state.setXYZW(0,wet2,0,0,0);o.ditch.userData.state.needsUpdate=true;}o.v.x+=((f.done?f.grow:0)-o.v.x)*Math.min(1,dt*3);const ill=f.blight>0?Math.min(.25,f.health):f.health;o.v.y+=(Math.max(0,ill)-o.v.y)*Math.min(1,dt*1.5);o.v.z+=((f.bless>S.t?1:0)-o.v.z)*Math.min(1,dt*2);const w=f.wet;o.m.material.color.setRGB(1.5-w*.85,1.45-w*.87,1.4-w*.84);o.m.visible=ready>.02;o.m.scale.z=Math.max(.05,ready);o.fm.count=ready>.6?1:0;}
   if(S.graves.length!==graveMesh.count){graveMesh.count=Math.min(60,S.graves.length);S.graves.slice(-60).forEach((g,i)=>{D.position.set(g.x,L.height(g.x,g.z),g.z);D.rotation.set(0,g.yaw||L.hash(i,5)*.5,0);D.updateMatrix();graveMesh.setMatrixAt(i,D.matrix);graveMesh.userData.state.setXYZW(i,99,0,0,0);});done(graveMesh);}
   const asleep=S.rival.asleep>S.t;quiet.U.uOpen.value+=((asleep?0:Math.min(1,S.rival.power/75))-quiet.U.uOpen.value)*Math.min(1,dt*.6);const pw=asleep?.1:.35+S.rival.power/100;for(let i=0;i<14;i++){const a=i/14*6.283+t*.05*(i%2?1:-.7),r=3.1+(i%4)*.7,y=asleep?.2:.8+pw*(1+(i%5)*1.1)+Math.sin(t*.7+i)*.25;D.position.set(Math.sin(a)*r,y,Math.cos(a)*r);D.rotation.set(Math.sin(t*.3+i)*.5,a,i);D.scale.setScalar(.7+(i%3)*.3);D.updateMatrix();quiet.shards.setMatrixAt(i,D.matrix);}quiet.shards.instanceMatrix.needsUpdate=true;
  }
  return {update,quiet,flames,meshes,piles,templeMesh,shrineMesh,flagged:()=>grown};
 };
})(window);
