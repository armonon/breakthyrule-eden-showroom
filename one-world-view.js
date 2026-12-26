'use strict';
// The One World as a picture (one-world.html): the land without an edge, everything built on it, trees, light, seasons, and
// the people in the streets. It is given squares of the world as the server sends them (one-world-sim.js region()) and a
// moment (in beats of ten seconds), and draws that moment: every wall knows when it was begun and when it was finished, so
// houses rise by themselves and the whole history can be run through by moving one number.
//
//   const v=createOneWorldView(THREE,{renderer,scene,seed,mobile});
//   v.region(data) / v.drop(key)         a square of the world came, or is too far away now
//   v.book(pages)                        the buildings that were read out of old pages (one-world-pages.json), before any square
//   v.arts([{k,t}...])                   when stone, lamps and wheels were found (paving, street lights, carts)
//   v.frame({camera,target,dist,beat,live,dt})
//   v.ground(x,z)  v.pick(ray)           the height of the land as it is drawn; the building under a finger
//
// Buildings of all kinds share ten solids. Each solid is one draw call with a long list of copies, refilled when the camera
// has moved, leaving out what would be smaller than a pixel or two. Same instant, same picture, for everybody.
(function(){
 const S=window.OneWorldShape,{clamp,mix,smooth}=S,CELL=32,N=32,STRIDE=20,NEVER=1e9;
 window.createOneWorldView=function(T,{renderer,scene,seed,mobile=false}){
  const land=S.land(seed),U={uBeat:{value:0},uTime:{value:0},uNight:{value:0},uSnow:{value:0},uAutumn:{value:0},uSpring:{value:0},uPave:{value:NEVER},uSkyC:{value:new T.Color()},uSunD:{value:new T.Vector3(0,1,0)},uSunC:{value:new T.Color()},uFar:{value:0}};
  const HASH='float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n';
  let made=0;const bind=(m,edit)=>{const key='one-world-'+made++;m.customProgramCacheKey=()=>key;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);edit(s);};return m;};

  // ------------------------------------------------------------------ the land as drawn: 4 m squares, each two triangles
  const hs=new Map(),gridH=(i,j)=>{const k=i*1048583+j;let h=hs.get(k);if(h===undefined){if(hs.size>240000)hs.clear();h=land.height(i*4,j*4);hs.set(k,h);}return h;};
  function ground(x,z){const u=x/4,v=z/4,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,h00=gridH(i,j),h11=gridH(i+1,j+1);if(a>b){const h10=gridH(i+1,j);return h00+(h10-h00)*a+(h11-h10)*b;}const h01=gridH(i,j+1);return h00+(h01-h00)*b+(h11-h01)*a;}
  const landMat=bind(new T.MeshLambertMaterial({vertexColors:true}),s=>{
   s.vertexShader='varying vec3 vP;varying vec3 vNo;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;vNo=normal;');
   s.fragmentShader='varying vec3 vP;varying vec3 vNo;uniform float uSnow,uAutumn,uSpring,uTime,uNight;\n'+HASH+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {float D=length(cameraPosition-vP),near=exp(-D*.012);float a=vn(vP.xz*.09),b=vn(vP.xz*.9),c=vn(vP.xz*5.);
     diffuseColor.rgb*=.86+.28*a+near*(.22*(b-.5)+.3*(c-.5));
     float green=smoothstep(0.,.06,diffuseColor.g-diffuseColor.r*.98);
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.42,1.02,.62),green*uAutumn*(.45+.5*a));
     float fl=step(.93,h21(floor(vP.xz*5.5)))*near*green*uSpring*smoothstep(.5,.75,vn(vP.xz*.11+31.));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.93,.86,.5),vec3(.85,.7,.86),step(.5,h21(floor(vP.xz*5.5)+7.))),fl*.8);
     float sn=uSnow*smoothstep(.25,.75,vn(vP.xz*.06+9.)*.7+vNo.y*.5+vP.y*.004)*smoothstep(.3,1.2,vP.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.95),sn*.92);
     float shade=vn(vP.xz*.0042+vec2(uTime*.006,uTime*.002));diffuseColor.rgb*=1.-.3*smoothstep(.52,.78,shade);
     float dp=max(0.,-vP.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.02,.085,.1),1.-exp(-dp*.95));
     float sh=smoothstep(.5,.0,abs(vP.y-.02+.12*sin(uTime*.7+vP.x*.12+a*6.)));diffuseColor.rgb+=.16*sh*step(vP.y,.35)*smoothstep(.45,.75,vn(vP.xz*1.3+uTime*.1));}`);
  });
  const tiles=new Map(),index=(()=>{const a=[],w=N+1;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const p=j*w+i,q=p+1,r=p+w,t=r+1;a.push(p,r,t,p,t,q);}
   // a skirt hangs from the edges, so that a fine square beside a coarse one shows no gap
   const edge=[];for(let i=0;i<=N;i++)edge.push(i);for(let j=1;j<=N;j++)edge.push(j*w+N);for(let i=N-1;i>=0;i--)edge.push(N*w+i);for(let j=N-1;j>=0;j--)edge.push(j*w);const base=w*w;for(let k=0;k<edge.length-1;k++){const p=edge[k],q=edge[k+1];a.push(p,q,base+k,q,base+k+1,base+k);}index0=edge;return new T.BufferAttribute(new Uint16Array(a),1);})();
  var index0;
  const GRASS=[.15,.245,.06],DRY=[.31,.31,.11],WOODS=[.09,.165,.05],SAND=[.56,.46,.28],ROCK=[.4,.385,.36],EARTH=[.36,.29,.19],HIGH=[.88,.9,.93],cc=[0,0,0],lerp=(c,t,k)=>{for(let i=0;i<3;i++)c[i]+=(t[i]-c[i])*k;};
  function makeTile(x0,z0,size){const w=N+1,s=size/N,n=w*w+index0.length,P=new Float32Array(n*3),Q=new Float32Array(n*3),C=new Float32Array(n*3),H=new Float32Array((w+2)*(w+2));const fine=s===4;
   for(let j=-1;j<=w;j++)for(let i=-1;i<=w;i++)H[(j+1)*(w+2)+i+1]=fine?gridH(Math.round(x0/4)+i,Math.round(z0/4)+j):land.height(x0+i*s,z0+j*s);
   let lo=1e9,hi=-1e9;for(let j=0;j<w;j++)for(let i=0;i<w;i++){const k=j*w+i,q=(j+1)*(w+2)+i+1,h=H[q],nx=(H[q-1]-H[q+1])/(2*s),nz=(H[q-w-2]-H[q+w+2])/(2*s),l=1/Math.hypot(nx,1,nz),x=x0+i*s,z=z0+j*s,sl=Math.hypot(nx,nz);
    P[k*3]=x;P[k*3+1]=h;P[k*3+2]=z;Q[k*3]=nx*l;Q[k*3+1]=l;Q[k*3+2]=nz*l;lo=Math.min(lo,h);hi=Math.max(hi,h);
    cc[0]=GRASS[0];cc[1]=GRASS[1];cc[2]=GRASS[2];lerp(cc,DRY,smooth(.35,.75,land.noise(x/70+9,z/70))*.75);lerp(cc,WOODS,h>1?land.wood(x,z)*.75:0);lerp(cc,SAND,smooth(1.5,.55,h));lerp(cc,EARTH,smooth(.22,.42,sl)*.7);lerp(cc,ROCK,smooth(.4,.75,sl+Math.max(0,h-38)*.012));lerp(cc,HIGH,smooth(52,68,h+land.noise(x/16,z/16)*10)*smooth(1.3,.6,sl));C[k*3]=cc[0];C[k*3+1]=cc[1];C[k*3+2]=cc[2];}
   for(let e=0;e<index0.length;e++){const a=index0[e]*3,b=(w*w+e)*3;for(let q=0;q<3;q++){P[b+q]=P[a+q]-(q===1?s*1.6:0);Q[b+q]=Q[a+q];C[b+q]=C[a+q];}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(Q,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setIndex(index);g.boundingSphere=new T.Sphere(new T.Vector3(x0+size/2,(lo+hi)/2,z0+size/2),Math.hypot(size*.71,(hi-lo)/2+s*2));
   const m=new T.Mesh(g,landMat);m.receiveShadow=true;m.visible=false;m.matrixAutoUpdate=false;scene.add(m);return {m,used:0};}
  let tick=0,wantTiles=[];
  function visit(x,z,size,cam,first){const key=size+':'+x+':'+z,t=tiles.get(key);if(!t){if(!wantTiles.some(q=>q.key===key))wantTiles.push({key,x,z,size,d:Math.hypot(x+size/2-cam.x,z+size/2-cam.z)/size});return false;}
   t.used=tick;const cx=clamp(cam.x,x,x+size),cz=clamp(cam.z,z,z+size),d=Math.hypot(cam.x-cx,cam.z-cz,Math.max(0,cam.y-20)*.8);
   if(size>128&&d<size*(mobile?.75:1.05)){const h=size/2;let all=true;for(let k=0;k<4;k++){const kk=h+':'+(x+(k&1)*h)+':'+(z+(k>>1)*h);if(!tiles.has(kk)){all=false;wantTiles.push({key:kk,x:x+(k&1)*h,z:z+(k>>1)*h,size:h,d:d/h});}else tiles.get(kk).used=tick;}
    if(all){for(let k=0;k<4;k++)visit(x+(k&1)*h,z+(k>>1)*h,h,cam);return true;}}
   t.m.visible=true;return true;}
  function terrain(cam){tick++;for(const t of tiles.values())t.m.visible=false;wantTiles=[];const R=4096,i=Math.floor(cam.x/R),j=Math.floor(cam.z/R),fx=cam.x/R-i>.5?1:-1,fz=cam.z/R-j>.5?1:-1;for(const [a,b] of [[0,0],[fx,0],[0,fz],[fx,fz]])visit((i+a)*R,(j+b)*R,R,cam);
   if(wantTiles.length){wantTiles.sort((a,b)=>b.size-a.size||a.d-b.d);const t=performance.now();let n=0;for(const w of wantTiles){if(!tiles.has(w.key))tiles.set(w.key,makeTile(w.x,w.z,w.size));if(++n&&performance.now()-t>(mobile?5:7))break;}}
   if(tiles.size>(mobile?180:420)&&tick%60===0)for(const [k,t] of tiles)if(t.used<tick-300){scene.remove(t.m);t.m.geometry.dispose();tiles.delete(k);}
   return wantTiles.length;}

  // ------------------------------------------------------------------ water, sky, light
  const fogC=new T.Color('#c9d9e2');scene.fog=new T.FogExp2(0,.0012);scene.fog.color=fogC;// one colour for all, changed by the hour
  const water=new T.Mesh(new T.PlaneGeometry(1,1,1,1).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,uFogC:{value:fogC},uFogD:{value:0},uDay:{value:1}},
   vertexShader:'varying vec3 vP;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
   fragmentShader:`varying vec3 vP;uniform float uTime,uFogD,uDay;uniform vec3 uSkyC,uSunD,uSunC,uFogC;${HASH}
    vec2 wave(vec2 p){return vec2(vn(p+vec2(uTime*.35,0.))-vn(p+vec2(.7,-uTime*.3)),vn(p+vec2(0.,uTime*.31))-vn(p+vec2(-uTime*.27,.7)));}
    void main(){vec3 V=cameraPosition-vP;float D=length(V);V/=D;vec2 w=wave(vP.xz*.32)*.5+wave(vP.xz*1.1+4.)*.5;w*=.22*exp(-D*.0022)+.02;vec3 n=normalize(vec3(w.x,1.,w.y));
     float f=.03+.97*pow(1.-max(0.,dot(n,V)),4.);vec3 R=reflect(-V,n);vec3 sky=mix(uFogC,uSkyC,clamp(R.y*1.7,0.,1.));
     float s=pow(max(0.,dot(R,uSunD)),220.);vec3 c=mix(vec3(.03,.12,.14)*uDay,sky,f)+uSunC*s*2.6;float a=mix(.42,.97,f)+s;c=mix(uFogC,c,exp(-D*D*uFogD*uFogD));gl_FragColor=vec4(c,clamp(a,0.,1.));}`}));
  water.frustumCulled=false;water.renderOrder=3;scene.add(water);
  const sky=new T.Mesh(new T.SphereGeometry(1,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{...U,uFogC:{value:fogC}},vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*100.,1.);gl_Position=p.xyww;}',
   fragmentShader:`varying vec3 vD;uniform vec3 uFogC,uSkyC,uSunD,uSunC;uniform float uNight,uTime;${HASH}
    void main(){vec3 d=normalize(vD);float h=max(0.,d.y);vec3 c=mix(uFogC,uSkyC,1.-exp(-h*4.2));float s=max(0.,dot(d,uSunD));c+=uSunC*(pow(s,900.)*(uNight>.5?1.2:9.)+pow(s,12.)*.12);
     vec2 q=d.xz/(h+.12);float cl=vn(q*1.1+uTime*.004)*.55+vn(q*2.6+uTime*.006)*.3+vn(q*6.)*.15;c=mix(c,mix(uFogC,uSunC*.5+uFogC*.6,.4),smoothstep(.52,.78,cl)*.6*smoothstep(.0,.15,h));
     vec2 g=floor(vec2(atan(d.z,d.x)*90.,d.y*110.));float st=step(.9965,h21(g))*h21(g+3.);c+=st*uNight*smoothstep(.02,.3,h)*.9;gl_FragColor=vec4(c,1.);}`}));
  sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  const sun=new T.DirectionalLight(0xffffff,3),hemi=new T.HemisphereLight(0xffffff,0x4a4a33,1);sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.25;scene.add(sun,sun.target,hemi);
  // [height of the sun, sky, haze, sunlight, strength, light from the sky, strength, exposure]
  const SKY=[[-1,'#0b1530','#1c2a44','#9db4e6',1.15,'#6d88c4',1.45,1],[-.12,'#1b2a55','#4b4d6e','#9db4e6',1,'#7a8dbf',1.35,1],[.02,'#4a6a9c','#dc9f7c','#ff9a5a',1.2,'#b7a9b4',1.15,1],[.22,'#5a8fcb','#e2c9a8','#ffcf96',2.6,'#bccbd8',1.2,1],[.5,'#4b8bd2','#c6d9e4','#ffedcf',3.1,'#b9d0e8',1.05,1],[1,'#3f83d0','#bcd6e8','#fff4e0',3.2,'#bdd4ec',1.05,1]].map(k=>k.map(v=>typeof v==='string'?new T.Color(v):v));
  const light={hour:12,up:1,night:0};
  let held=null;// {day:0..1, year:0..1} holds the light still, for pictures and tests
  function shine(beat,target,dist){// a day of 24 minutes, of which about 7 are dark
   const q=held?.day??((beat%144)+144)%144/144,hour=q<.72?6+q/.72*14:(20+(q-.72)/.28*10)%24;light.hour=hour;const a=(hour-6)/14,day=a>=0&&a<=1,elev=day?Math.sin(a*Math.PI)*.93:-Math.sin(((hour<6?hour+24:hour)-20)/10*Math.PI)*.6;
   let k=0;while(k<SKY.length-2&&SKY[k+1][0]<elev)k++;const A=SKY[k],B=SKY[k+1],t=clamp((elev-A[0])/(B[0]-A[0]));U.uSkyC.value.lerpColors(A[1],B[1],t);fogC.lerpColors(A[2],B[2],t);sun.color.lerpColors(A[3],B[3],t);sun.intensity=mix(A[4],B[4],t);hemi.color.lerpColors(A[5],B[5],t);hemi.intensity=mix(A[6],B[6],t);
   const az=day?mix(-1.25,1.25,a):.6,up=day?Math.max(.12,elev):.72,flat=Math.sqrt(1-Math.min(.98,up)**2);U.uSunD.value.set(Math.sin(az)*flat,up,Math.cos(az)*flat*.8+.12).normalize();U.uSunC.value.copy(sun.color).multiplyScalar(day?smooth(-.02,.1,elev):.25);light.night=U.uNight.value=smooth(.16,-.04,elev);light.up=elev;water.material.uniforms.uDay.value=1-.85*light.night;
   const yr=held?.year??((beat%8640)+8640)%8640/8640;U.uSpring.value=smooth(.25,.12,Math.abs(yr-.12));U.uAutumn.value=smooth(.17,.08,Math.abs(yr-.62));U.uSnow.value=smooth(.13,.09,Math.abs(yr-.88));
   const R=clamp(dist*1.25,42,mobile?330:560),cam=sun.shadow.camera;if(Math.abs(cam.right-R)>R*.12){cam.left=cam.bottom=-R;cam.right=cam.top=R;cam.near=1;cam.far=R*5;cam.updateProjectionMatrix();sun.shadow.normalBias=clamp(R/420,.08,1.2);}
   const px=cam.right*2/sun.shadow.mapSize.x*8,tx=Math.round(target.x/px)*px,tz=Math.round(target.z/px)*px;sun.target.position.set(tx,target.y,tz);sun.position.copy(U.uSunD.value).multiplyScalar(cam.right*2.4).add(sun.target.position);
   scene.fog.density=water.material.uniforms.uFogD.value=clamp(.55/(dist*1.6+520),.00012,.0011);}

  // ------------------------------------------------------------------ the ten solids, and everything made of them
  const solid=(()=>{const base=(g,round=0,y=.5)=>{g=g.index?g.toNonIndexed():g;g.translate(0,y,0);const n=g.attributes.position.count;g.setAttribute('aRound',new T.BufferAttribute(new Float32Array(n).fill(round),1));g.deleteAttribute('uv');return g;},seg=mobile?10:16;
   const pyr=new T.ConeGeometry(Math.SQRT1_2,1,4).toNonIndexed();pyr.rotateY(Math.PI/4);pyr.computeVertexNormals();
   const flat=(shape)=>{const g=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:10});g.translate(0,0,-.5);return base(g,0,0);},tri=new T.Shape();tri.moveTo(-.5,0);tri.lineTo(.5,0);tri.lineTo(0,1);tri.closePath();
   const arch=new T.Shape();arch.moveTo(-.5,0);arch.lineTo(-.5,.55);arch.absellipse(0,.55,.5,.45,Math.PI,0,true);arch.lineTo(.5,0);arch.lineTo(.32,0);arch.lineTo(.32,.55);arch.absellipse(0,.55,.32,.29,0,Math.PI,false);arch.lineTo(-.32,0);arch.closePath();
   const hex=new T.CylinderGeometry(.5,.5,1,6).toNonIndexed();hex.computeVertexNormals();const ring=new T.TorusGeometry(.42,.08,6,seg*2);
   return [base(new T.BoxGeometry(1,1,1)),base(new T.CylinderGeometry(.5,.5,1,seg),1),base(new T.ConeGeometry(.5,1,seg),1),base(pyr),flat(tri),base(new T.SphereGeometry(.5,seg,mobile?5:8,0,6.2832,0,Math.PI/2).scale(1,2,1),1,0),base(new T.SphereGeometry(.5,seg,mobile?7:10),1),base(ring,1),flat(arch),base(hex)];})();
  const PLACE=`attribute vec4 iA,iB,iC,iT,iE;attribute float aRound;uniform float uBeat,uTime;varying vec3 vL,vNl;varying vec4 vC,vS;varying float vTall,vK;
   float owH(float n){return fract(sin(n*12.9898)*43758.5453);}
   void place(vec3 p,vec3 n,out vec3 P,out vec3 M){float k=clamp((uBeat-iT.x)/max(1.,iT.y-iT.x),0.,1.),gone=max(step(iT.z,uBeat),step(uBeat,iT.x));vec3 q,m;float lie=step(.5,iE.w),H=lie>.5?iB.x:iB.y;
    if(lie>.5){q=vec3((.5-p.y)*iB.y,(p.x+.5)*iB.x,p.z*iB.z);m=vec3(-n.y/iB.y,n.x/iB.x,n.z/iB.z);}else{q=p*iB.xyz;m=n/iB.xyz;}
    float top=k*iT.w*1.03;if(iE.z>.5)top*=iE.z>1.5?.3+.45*owH(iE.y+iE.x):.6+.4*owH(iE.y+iE.x);float s=k>=1.&&iE.z<.5?1.:clamp((top-iE.x)/H,0.,1.);if(iE.x<0.)s=1.;q.y*=s;if(s<=0.)gone=1.;
    vL=q;vNl=normalize(m);float c=cos(iA.w),d=sin(iA.w);P=vec3(q.x*c+q.z*d,q.y,-q.x*d+q.z*c)+iA.xyz;P=mix(P,vec3(iA.x,-500.,iA.z),gone);M=normalize(vec3(m.x*c+m.z*d,m.y,-m.x*d+m.z*c));
    if(lie>.5)vL=vec3(q.x,q.y,q.z);vC=iC;vS=vec4(iB.w,iE.yz,aRound*(1.-lie));vTall=iE.x+q.y;vK=k;if(iE.w<-.5)vK=-1.;}\n`;
  // A building out of a page (one-world-pages.json) is one mesh of its own, true to its sizes, and rises by courses like the rest.
  // It keeps its own colours: aM is colour and material for every corner.
  const PLACE_PAGE=`attribute vec4 iA,iT,iE,aM;uniform float uBeat,uTime;varying vec3 vL,vNl;varying vec4 vC,vS;varying float vTall,vK;
   void place(vec3 p,vec3 n,out vec3 P,out vec3 M){float k=clamp((uBeat-iT.x)/max(1.,iT.y-iT.x),0.,1.),gone=max(step(iT.z,uBeat),step(uBeat,iT.x));vec3 q=p;float top=k*iT.w*1.03;if(iE.z>.5)top*=.62;q.y=min(q.y,top);
    vL=q;vNl=n;float c=cos(iA.w),d=sin(iA.w);P=vec3(q.x*c+q.z*d,q.y,-q.x*d+q.z*c)+iA.xyz;P=mix(P,vec3(iA.x,-500.,iA.z),gone);M=vec3(n.x*c+n.z*d,n.y,-n.x*d+n.z*c);vC=aM;vS=vec4(0.,iE.yz,0.);vTall=q.y;vK=k;}\n`;
  // (seen, what is not built yet is left out, so that you look into the open walls; its shadow is simply lower)
  const PLACE_OPEN=PLACE_PAGE.replace('q.y=min(q.y,top);','').replace('vS=vec4(0.,','vS=vec4(k<1.||iE.z>.5?-max(top,.01):0.,');
  const builtOf=(PLACE,side=T.FrontSide)=>bind(new T.MeshLambertMaterial({side}),s=>{
   s.vertexShader=PLACE+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 owP,objectNormal;place(position,normal,owP,objectNormal);').replace('#include <begin_vertex>','vec3 transformed=owP;vW=owP;').replace('void main() {','varying vec3 vW;void main() {');
   s.fragmentShader=`varying vec3 vL,vNl,vW;varying vec4 vC,vS;varying float vTall,vK;uniform float uNight,uSnow,uBeat,uFar;uniform vec3 uSkyC,uSunD,uSunC;vec3 owGlow;\n${HASH}
    float edge(float x,float a,float w){float f=max(fwidth(x),1e-4);return smoothstep(a+w*.5+f,a+w*.5-f,abs(x));}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(vS.x<0.&&vTall>-vS.x)discard;
    {vec3 col=pow(vC.rgb,vec3(1.7));col=mix(vec3(dot(col,vec3(.3,.55,.15))),col,.84);float mt=floor(vC.a+.5),seed=vS.y,st=vS.z;owGlow=vec3(0.);bool side=abs(vNl.y)<.6;
     float u=vS.w>.5?atan(vL.z,vL.x)*max(1.,length(vL.xz)):(abs(vNl.x)>abs(vNl.z)?vL.z:vL.x),v=vTall;float D=length(cameraPosition-vW),fine=exp(-D*.014);
     float n1=vn(vec2(u,v)*1.7+seed),n2=vn(vec2(u*.35,v*.3)+seed*1.3);col*=.88+.24*n2;
     if(!side)u=vL.x;float vv=side?v:vL.z;
     if(mt<.5){float p=h21(vec2(floor(u*3.4),seed));col*=1.+fine*(.24*(p-.5)-.3*edge(fract(u*3.4)-.5,.5,.1)-.3*edge(fract(u*3.4)-.5,-.5,.1));}
     else if(mt<1.5)col*=1.+fine*.2*(n1-.5);
     else if(mt<3.5){float hgt=mt<2.5?.55:.16,wd=mt<2.5?1.1:.42;float r=floor(vv/hgt);vec2 b=vec2(u/wd+.5*mod(r,2.),vv/hgt);col*=1.+(mt<2.5?fine:exp(-D*.03))*(.26*(h21(floor(b)+seed)-.5)-.22*max(edge(fract(b.y)-.5,.5,.14),edge(fract(b.x)-.5,.5,.1)));}
     else if(mt<4.5){col*=.82+.2*n1*fine+.12*edge(fract(u*1.1)-.5,0.,.12)*fine;}
     else if(mt<5.5){vec3 V=normalize(cameraPosition-vW);float f=.25+.75*pow(1.-abs(dot(V,normalize(vNl))),3.);vec3 g=mix(col*.35,uSkyC*(1.1-.7*uNight)+uSunC*.12,clamp(f+.2*n2,0.,1.));float bar=max(edge(fract(u*.55)-.5,0.,.05),edge(fract(vv*.36)-.5,0.,.05));col=mix(g,vec3(.12),bar*fine*.8);}
     else if(mt<6.5)col*=1.-.2*fine*max(edge(fract(u*.33)-.5,0.,.02),edge(fract(vv*.36)-.5,0.,.03))+.08*(n1-.5);
     else if(mt<7.5){col*=.7+.75*n1*mix(.8,1.,h21(floor(vec2(u,vv)*5.)));}
     else if(mt<8.5){owGlow=pow(vC.rgb,vec3(1.75))*(.25+1.7*uNight)*(vK<1.?.2:1.);}
     else if(mt<9.5){bool ax=abs(vNl.x)>abs(vNl.z);float a=ax?vL.z:vL.x,down=vTall*1.9+.35*vn(vec2(a*1.3,seed));float f=fract(down);col*=mix(1.,.74+.36*f,.4+.6*fine)*(1.+fine*.5*(vn(vec2(a*13.,vTall*1.6+seed))-.5));}
     else{float r=h21(floor(vL.xz*.6)+floor(vTall*.35)+seed);owGlow=step(st,.5)*step(.999,vK)*step(.4,r)*uNight*mix(vec3(1.,.55,.2),vec3(1.,.78,.46),r)*1.1;}
     // windows: one for every bay of every floor, shut when nobody lives behind them, lit after dark until people sleep
     if(side&&vS.x>.05&&vK>.0){float kind=fract(seed*.6180);vec2 cell=vec2(u/mix(1.7,3.1,fract(vS.x*9.7))+.5,v/2.85);vec2 id=floor(cell),f=fract(cell);float ww=mix(.24,.8,vS.x),hh=mix(.34,.72,vS.x);if(vS.x>.55&&kind<.5){ww=1.2;hh=.5;}else if(vS.x>.4&&kind>.8){ww=.42;hh=1.2;}vec2 fw=fwidth(cell);float blur=clamp(max(fw.x,fw.y)*1.6-.35,0.,1.);
      vec2 a=smoothstep(vec2(ww,hh)*.5+fw,vec2(ww,hh)*.5-fw,abs(f-vec2(.5,.54)));float w=mix(a.x*a.y,ww*hh,blur);vec2 fr=smoothstep(vec2(ww,hh)*.5+.07+fw,vec2(ww,hh)*.5+.07-fw,abs(f-vec2(.5,.54)));float frame=fr.x*fr.y*(1.-blur);
      col=mix(col,col*.6+.18,frame*.6*fine);float r=h21(id+seed*.37),on=step(.42+.0*seed,r)*step(st,.5)*step(.999,vK)*uNight;on=mix(on,.55*uNight*step(st,.5)*step(.999,vK),blur);
      vec3 V=normalize(cameraPosition-vW);vec3 pane=mix(vec3(.05,.06,.075),uSkyC*(.55+.7*h21(id+seed*.11+2.))+uSunC*.05,.3+.12*vNl.x+.5*pow(1.-abs(dot(V,normalize(vNl))),3.));col=mix(col,pane,w*.92);owGlow+=w*on*mix(vec3(1.,.55,.2),vec3(1.,.78,.46),h21(id+seed+4.))*(1.1+.7*r);}
     if(st>.5&&st<1.5){col=mix(col,vec3(dot(col,vec3(.33)))*vec3(.8,.85,.66),.6);col=mix(col,vec3(.16,.24,.09),.65*smoothstep(.45,.75,n2+.25*n1));}
     if(st>1.5)col=mix(col,vec3(.035),.86);
     col*=mix(.62,1.,smoothstep(-.3,2.2,vTall));
     float sn=uSnow*smoothstep(.45,.8,vNl.y)*step(.5,abs(mt-8.));col=mix(col,vec3(.88,.92,.96),sn*(.75+.25*n1));
     diffuseColor.rgb=col;}`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=owGlow;');
  });
  const builtMat=builtOf(PLACE),depthOf=PLACE=>bind(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),s=>{s.vertexShader=PLACE+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed,owN;place(position,normal,transformed,owN);');}),builtDepth=depthOf(PLACE);
  const pools=solid.map((g0,k)=>{const p={n:0,cap:0,g0,mesh:null,data:null};p.size=n=>{const g=new T.InstancedBufferGeometry();for(const a of ['position','normal','aRound'])g.setAttribute(a,g0.attributes[a]);p.cap=n;p.data=new Float32Array(n*STRIDE);p.buf=new T.InstancedInterleavedBuffer(p.data,STRIDE,1);p.buf.setUsage(T.DynamicDrawUsage);['iA','iB','iC','iT','iE'].forEach((a,i)=>g.setAttribute(a,new T.InterleavedBufferAttribute(p.buf,4,i*4)));
     if(p.mesh){p.mesh.geometry.dispose();p.mesh.geometry=g;}else{p.mesh=new T.Mesh(g,builtMat);p.mesh.customDepthMaterial=builtDepth;p.mesh.frustumCulled=false;p.mesh.castShadow=p.mesh.receiveShadow=true;p.mesh.matrixAutoUpdate=false;scene.add(p.mesh);}};p.size(k?256:2048);return p;});

  // parts of a page building: [0 box, m, middle, size] [1 pole, m, from, to, thickness] [2 solid, m, corners, faces] [3 dome, m, foot, size]
  const pageBook=new Map(),pagePools=new Map();let pageMat=null,pageDepth=null;const book=list=>{for(const p of list||[])pageBook.set(p.id,p);dirty=true;};
  function pageMesh(P){const V=[],Q=[],M=[],tri=(a,b,c,m,na,nb,nc)=>{let n=null;if(!na){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n);if(l<1e-9)return;n=n.map(x=>x/l);}V.push(...a,...b,...c);Q.push(...(na||n),...(nb||n),...(nc||n));for(let k=0;k<3;k++)M.push(m[1],m[2],m[3],m[0]);};
   // every solid faces outward from its own middle, whichever way round its corners were written
   const solid=(v,faces,m)=>{const o=[0,1,2].map(i=>v.reduce((s,q)=>s+q[i],0)/v.length);for(const f of faces){const a=v[f[0]],b=v[f[1]],c=v[f[2]],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],mid=[0,1,2].map(i=>f.reduce((s,q)=>s+v[q][i],0)/f.length-o[i]),out=n[0]*mid[0]+n[1]*mid[1]+n[2]*mid[2]>=0;for(let k=1;k<f.length-1;k++)out?tri(a,v[f[k]],v[f[k+1]],m):tri(a,v[f[k+1]],v[f[k]],m);}};
   const SIX=[[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
   for(const p of P.parts){const m=P.mats[p[1]];
    if(p[0]===0){const [,,x,y,z,w,h,d]=p,v=[];for(const k of [-1,1])for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])v.push([x+a*w/2,y+k*h/2,z+b*d/2]);solid(v,SIX,m);}
    else if(p[0]===1){const a=new T.Vector3(p[2],p[3],p[4]),b=new T.Vector3(p[5],p[6],p[7]),d=b.clone().sub(a).normalize(),u=new T.Vector3(Math.abs(d.y)>.9?1:0,Math.abs(d.y)>.9?0:1,0).cross(d).normalize(),w=d.clone().cross(u),n=mobile?5:7,r=p[8]/2,v=[],F=[];for(const [q,g] of [[a,1.04],[b,.94]])for(let i=0;i<n;i++){const t=i/n*6.2832;v.push(q.clone().addScaledVector(u,Math.cos(t)*r*g).addScaledVector(w,Math.sin(t)*r*g).toArray());}for(let i=0;i<n;i++)F.push([i,(i+1)%n,n+(i+1)%n,n+i]);F.push([...Array(n).keys()],[...Array(n).keys()].map(i=>n+i));solid(v,F,m);}
    else if(p[0]===2)solid(p[2],p[3],m);
    else{const [,,x,y,z,w,h,d]=p,n=mobile?14:24,k=mobile?5:8,at=(i,j)=>{const t=i/n*6.2832,e=j/k*1.5708;return [[x+Math.cos(t)*Math.cos(e)*w/2,y+Math.sin(e)*h,z+Math.sin(t)*Math.cos(e)*d/2],new T.Vector3(Math.cos(t)*Math.cos(e)/w*2,Math.sin(e)/h,Math.sin(t)*Math.cos(e)/d*2).normalize().toArray()];};for(let j=0;j<k;j++)for(let i=0;i<n;i++){const [a,na]=at(i,j),[b,nb]=at(i+1,j),[c,nc]=at(i+1,j+1),[e,ne]=at(i,j+1);tri(a,c,b,m,na,nc,nb);if(j<k-1)tri(a,e,c,m,na,ne,nc);}}}
   const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));g.setAttribute('aM',new T.Float32BufferAttribute(M,4));return g;}
  function pagePool(id){let p=pagePools.get(id);if(p)return p;pageMat=pageMat||builtOf(PLACE_OPEN,T.DoubleSide);pageDepth=pageDepth||depthOf(PLACE_PAGE);const base=pageMesh(pageBook.get(id));p={n:0,cap:0};
   p.size=n=>{const g=new T.InstancedBufferGeometry();for(const a of ['position','normal','aM'])g.setAttribute(a,base.attributes[a]);p.cap=n;p.data=new Float32Array(n*12);p.buf=new T.InstancedInterleavedBuffer(p.data,12,1);p.buf.setUsage(T.DynamicDrawUsage);['iA','iT','iE'].forEach((a,i)=>g.setAttribute(a,new T.InterleavedBufferAttribute(p.buf,4,i*4)));if(p.mesh){p.mesh.geometry.dispose();p.mesh.geometry=g;}else{p.mesh=new T.Mesh(g,pageMat);p.mesh.customDepthMaterial=pageDepth;p.mesh.frustumCulled=false;p.mesh.castShadow=p.mesh.receiveShadow=true;p.mesh.matrixAutoUpdate=false;scene.add(p.mesh);}};p.size(4);pagePools.set(id,p);return p;}
  const pageThing=(b,P,y0,t0,t1,die,state)=>({n:0,page:P.id,x:b.x,y:y0+P.h/2,z:b.z,r:Math.hypot(b.w,b.d)/2,I:[b.x,y0,b.z,b.y,t0,t1,die,P.h,0,b.s%977,state,0],size:Math.max(P.w,P.d,P.h)});

  // ------------------------------------------------------------------ roads, fields, gardens and yards lie on the ground
  const decalMat=bind(new T.MeshLambertMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),s=>{
   s.vertexShader='attribute vec4 aK;attribute vec2 aU;varying vec4 vK;varying vec2 vU;varying vec3 vP;uniform float uBeat;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;float dd=distance(cameraPosition,position);transformed.y+=.02+dd*.0022;vK=aK;vU=aU;vP=position;if(uBeat<aK.y||uBeat>=aK.w)transformed.y=-500.;');
   s.fragmentShader='varying vec4 vK;varying vec2 vU;varying vec3 vP;uniform float uBeat,uNight,uSnow,uAutumn,uPave,uTime;vec3 owGlow;\n'+HASH+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {float k=vK.x,D=length(cameraPosition-vP),fine=exp(-D*.02);owGlow=vec3(0.);vec3 c;float a=1.,n=vn(vP.xz*1.2),m=vn(vP.xz*.21+vK.z),e=1.-abs(vU.x),young=clamp((uBeat-vK.y)/40.,0.,1.);
     float pave=smoothstep(uPave,uPave+900.,uBeat)*step(vK.y+260.,uBeat);
     if(k<.5||k>4.5&&k<5.5){vec3 dirt=vec3(.33,.24,.14)*(.85+.3*n);vec2 q=vP.xz*1.5;float r=floor(q.y);q.x+=.5*mod(r,2.);vec3 st=vec3(.33,.31,.28)*(.84+.3*m)*(1.+fine*(.34*(h21(floor(q))-.5)));c=mix(dirt,st,pave*(k<.5?1.:.75));a=smoothstep(0.,mix(.4,.12,pave),e+(n-.5)*.35*(1.-pave));if(k>4.5)a*=.85;else c*=mix(1.,.8+.25*smoothstep(.1,.3,e),pave);}
     else if(k<1.5){c=vec3(.33,.25,.14)*(.85+.3*n);a=smoothstep(.05,.5,e+(n-.5)*.4)*(.35+.6*max(smoothstep(.3,.12,abs(abs(vU.x)-.42)),.35));}
     else if(k<2.5){float row=sin(vU.y*3.6)*.5+.5,yr=mod(uBeat,8640.)/8640.;float grow=smoothstep(.02,.35,yr)*(1.-smoothstep(.68,.74,yr));vec3 soil=vec3(.27,.19,.12)*(.85+.3*n),crop=mix(vec3(.22,.36,.1),vec3(.74,.58,.22),smoothstep(.38,.6,yr));crop=mix(crop,crop*vec3(.75,1.05,.8),step(.6,fract(vK.z*7.3)));c=mix(soil,crop*(.75+.45*n),grow*mix(.62,smoothstep(.15,.6,row),fine));a=smoothstep(0.,.05,e);}
     else if(k<3.5){c=mix(vec3(.2,.33,.11),vec3(.3,.4,.15),m)*(.85+.3*n);float f=step(.9,h21(floor(vP.xz*2.2)))*smoothstep(.45,.65,vn(vP.xz*.5+vK.z));c=mix(c,mix(vec3(.85,.3,.3),vec3(.93,.8,.35),h21(floor(vP.xz*2.2)+3.)),f*fine*(1.-uSnow));float path=smoothstep(.13,.09,min(abs(vU.x),abs(vU.y)));c=mix(c,vec3(.6,.53,.4),path);a=smoothstep(0.,.08,e);}
     else {float r=length(vU);c=vec3(1.,.7,.36);a=0.;float g=smoothstep(1.,0.,r);owGlow=vec3(1.,.62,.28)*g*g*.5*uNight;a=g*g*.4*uNight;}
     c=mix(c,vec3(.8,.84,.9),uSnow*(k<1.?.3:.72)*smoothstep(.3,.7,m+.2));diffuseColor=vec4(c,a*young);}`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=owGlow;');
  });

  // ------------------------------------------------------------------ squares of the world
  const squares=new Map(),cells=new Map(),byId=new Map();let dirty=true,artT={};
  const ck=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL);
  const nearB=(x,z,R)=>{const o=[];for(let i=Math.floor((x-R)/CELL);i<=Math.floor((x+R)/CELL);i++)for(let j=Math.floor((z-R)/CELL);j<=Math.floor((z+R)/CELL);j++){const a=cells.get(i+','+j);if(a)o.push(...a);}return o;};
  // one building's parts, in the form the solids are drawn from
  function pack(b,list,y0,t0,t1,die,state,H){const n=list.length,A=new Float32Array(n*STRIDE),K=new Uint8Array(n),c=Math.cos(b.y),s=Math.sin(b.y);
   list.forEach((p,i)=>{const o=i*STRIDE,lie=p[12]===-1;K[i]=p[0];A[o]=b.x+p[1]*c+p[3]*s;A[o+1]=y0+p[2];A[o+2]=b.z-p[1]*s+p[3]*c;A[o+3]=b.y+p[7];A[o+4]=Math.max(.05,p[4]);A[o+5]=Math.max(.05,p[5]);A[o+6]=Math.max(.05,p[6]);A[o+7]=lie?0:p[12];A[o+8]=p[9];A[o+9]=p[10];A[o+10]=p[11];A[o+11]=p[8];A[o+12]=t0;A[o+13]=t1;A[o+14]=die;A[o+15]=H;A[o+16]=p[2];A[o+17]=b.s%977;A[o+18]=state;A[o+19]=lie?1:0;});
   return {A,K,n,x:b.x,y:y0+H*.5,z:b.z,r:Math.hypot(b.w,b.d)/2,big:Float32Array.from(list,(p,i)=>Math.max(p[4],p[5],p[6])*(i===0?2.6:i<3?1.5:.8))};}
  const topOf=l=>Math.max(1,...l.map(p=>p[2]+(p[12]===-1?p[4]:p[5])));
  function region(data){drop(data.key,true);const sq={key:data.key,things:[],b:[],roads:data.r,cuts:[],decal:null,trees:null,near:null};squares.set(data.key,sq);
   const P=[],Q=[],KK=[],UU=[],I=[];
   const quad=(x,z,yaw,w,d,kind,t,sd,die,unit)=>{const nx=Math.max(1,Math.ceil(w/4)),nz=Math.max(1,Math.ceil(d/4)),c=Math.cos(yaw),s=Math.sin(yaw),base=P.length/3;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const u=i/nx*2-1,v=j/nz*2-1,lx=u*w/2,lz=v*d/2,X=x+lx*c+lz*s,Z=z-lx*s+lz*c;P.push(X,Math.max(ground(X,Z),.05),Z);Q.push(0,1,0);KK.push(kind,t,sd,die);UU.push(unit?u:u,unit?v:kind===3?v:lx);}
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=base+j*(nx+1)+i;I.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);}};
   for(const r of data.r){const [x0,z0,x1,z1,w,t,kind]=r,l=Math.hypot(x1-x0,z1-z0)||1,dx=(x1-x0)/l,dz=(z1-z0)/l;
    if(kind==='bridge'){const y=Math.max(ground(x0,z0),ground(x1,z1),1.5)+.12,mid={x:(x0+x1)/2,z:(z0+z1)/2,y:Math.atan2(dx,dz),w,d:l,s:7},L=[[0,0,-.4,0,w+.5,.5,l+3,0,2,.62,.58,.5,0]];for(const e of [1,-1])L.push([0,e*(w/2+.1),.1,0,.22,.85,l+2,0,2,.55,.51,.45,0]);const n=Math.max(1,Math.round(l/9));for(let k=0;k<=n;k++){const q=-l/2+k/n*l,g=land.height(x0+dx*(q+l/2),z0+dz*(q+l/2));if(y-g>.9)L.push([0,0,g-y-.5,q,w*.8,y-g+.3,1.1,0,2,.5,.47,.42,0]);}sq.things.push(pack(mid,L,y,t,t+60,NEVER,0,1));sq.cuts.push([mid.x,mid.z,mid.y,w+3,l+3,t]);continue;}
    const n=Math.max(1,Math.ceil((l+w*.6)/2.5)),base=P.length/3,ex=w*.3;for(let i=0;i<=n;i++){const q=-ex+i/n*(l+ex*2),x=x0+dx*q,z=z0+dz*q;for(let j=-1;j<=1;j++){const X=x-dz*j*w*.55,Z=z+dx*j*w*.55;P.push(X,Math.max(ground(X,Z),.05)+(kind?0:.015),Z);Q.push(0,1,0);KK.push(kind==='way'&&data.b.length<16?1:0,t,0,NEVER);UU.push(j,q);}}
    for(let i=0;i<n;i++)for(let j=0;j<2;j++){const a=base+i*3+j;I.push(a,a+1,a+3,a+1,a+4,a+3);}
    sq.cuts.push([(x0+x1)/2,(z0+z1)/2,Math.atan2(dx,dz),w+2.4,l+2.4,t]);
    if(!kind&&artT.lamp!=null)for(let q=8,e=1;q<l-4;q+=19,e=-e){const x=x0+dx*q-dz*e*(w*.55+.3),z=z0+dz*q+dx*e*(w*.55+.3),t1=Math.max(t+200,artT.lamp);sq.things.push(pack({x,z,y:0,w:1,d:1,s:3},[[0,0,0,0,.13,3.1,.13,0,4,.2,.2,.21,0],[6,0,3,0,.42,.42,.42,0,8,1,.72,.4,0]],ground(x,z),t1,t1+8,NEVER,0,3.4));quad(x,z,0,11,11,6,t1,0,NEVER,true);}
   }
   for(const q of data.b){const [i,x,z,y,w,d,f,g,u,c,t,e,s,st,sb,by,wk,old]=q,b={i,x,z,y,w,d,f,g,u,c,b:t,e,s,st,sb,by,wk,old,des:data.d[g],work:wk?data.w[wk]:null,key:data.key,h:1};
    byId.set(i,b);sq.b.push(b);const k=ck(x,z);if(cells.has(k))cells.get(k).push(b);else cells.set(k,[b]);
    if(u==='field'||u==='garden'){quad(x,z,y,w,d,u==='field'?2:3,t,(s%997)/997,NEVER);sq.cuts.push([x,z,y,w+1,d+1,t]);
     if(u==='garden'){const L=[[6,0,0,0,1.6,1.1,1.6,0,2,.6,.57,.5,0],[1,0,0,0,3.4,.4,3.4,0,2,.66,.62,.55,0]];for(const [a,k2] of [[1,1],[1,-1],[-1,1],[-1,-1]])L.push([1,a*w*.31,0,k2*d*.31,.24,1.5,.24,0,0,.3,.22,.15,0],[6,a*w*.31,1.1,k2*d*.31,2.6,2.7,2.6,0,7,.2,.36,.13,0]);b.h=3;sq.things.push(pack(b,L,ground(x,z),t,e,NEVER,0,3.8));}continue;}
    // stand on the highest corner, with a footing under the rest
    let lo=1e9,hi=-1e9;for(const [a,k2] of [[0,0],[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){const cs=Math.cos(y),sn=Math.sin(y),h=ground(x+a*w*cs+k2*d*sn,z-a*w*sn+k2*d*cs);lo=Math.min(lo,h);hi=Math.max(hi,h);}const y0=Math.min(hi,lo+3.2)+.06,foot=[0,0,lo-y0-.4,0,w*.98+.3,y0-lo+.42,d*.98+.3,0,2,.5,.47,.42,0];b.y0=y0;
    
    (old||[]).forEach(([g0,f0,t0,w0,d0],n)=>{if(!data.d[g0])return;const P0=pageBook.get(data.d[g0].pg);if(P0){sq.things.push(pageThing(b,P0,y0,t0,t0+50,old[n+1]?old[n+1][2]:t,0));return;}const L=S.parts(data.d[g0],{s,f:f0,w:w0,d:d0});L.push(foot);sq.things.push(pack(b,L,y0,t0,t0+50,old[n+1]?old[n+1][2]:t,0,topOf(L)));});
    const pg=b.work?.pg||b.des?.pg,P1=pageBook.get(pg);b.page=pg?P1||{id:pg}:null;if(P1)sq.things.push(pageThing(b,P1,y0,t,e,NEVER,st));
    // (without the book, a page building is a plain block of its size, so that nothing is missing)
    const L=P1?[]:b.work?(b.work.parts||[[0,0,0,0,w,b.work.h||3,d,0,1,.7,.6,.45,0]]).map(p=>p.slice()):b.des?S.parts(b.des,{s,f,w,d}):[];if(!L.length&&!P1)continue;const H=P1?P1.h:topOf(L);b.h=H;if(P1?.feet)for(const [fx,fz,fw,fd] of P1.feet)L.push([0,fx,foot[2],fz,fw+.3,foot[5],fd+.3,...foot.slice(7)]);else L.push(foot);sq.things.push(pack(b,L,y0,t,e,NEVER,st,H));
    // while it is being built, scaffolding stands round it
    if(e>U.uBeat.value-30){const F=[],m=.7,nx=Math.max(2,Math.round(w/3.4)+1),nz=Math.max(2,Math.round(d/3.4)+1),hh=H*.92+1,wood=[.6,.46,.28];const pole=(px,pz)=>F.push([0,px,0,pz,.14,hh,.14,0,0,...wood,0]);for(let k=0;k<nx;k++){pole(-w/2-m+k/(nx-1)*(w+m*2),-d/2-m);pole(-w/2-m+k/(nx-1)*(w+m*2),d/2+m);}for(let k=1;k<nz-1;k++){pole(-w/2-m,-d/2-m+k/(nz-1)*(d+m*2));pole(w/2+m,-d/2-m+k/(nz-1)*(d+m*2));}
     for(let v=2.4;v<hh;v+=2.9){for(const a of [1,-1])F.push([0,0,v,a*(d/2+m),w+m*2+.4,.1,.75,0,0,...wood,0],[0,a*(w/2+m),v,0,.75,.1,d+m*2+.4,0,0,...wood,0]);}sq.things.push(pack(b,F,y0,t,t+(e-t)*.8,e,0,hh));}
    quad(x,z,y,w+2.6,d+2.6,5,t,0,NEVER);sq.cuts.push([x,z,y,w+4,d+4,t]);
   }
   if(I.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));g.setAttribute('aK',new T.Float32BufferAttribute(KK,4));g.setAttribute('aU',new T.Float32BufferAttribute(UU,2));g.setIndex(I);g.computeBoundingSphere();sq.decal=new T.Mesh(g,decalMat);sq.decal.receiveShadow=true;sq.decal.renderOrder=1;sq.decal.matrixAutoUpdate=false;scene.add(sq.decal);}
   const [i,j]=data.key.split(',').map(Number);for(const [k,w] of woods)if(Math.abs(w.i*64+32-(i*128+64))<112&&Math.abs(w.j*64+32-(j*128+64))<112)woods.delete(k);
   dirty=true;return sq;}
  function drop(key,again){const sq=squares.get(key);if(!sq)return;squares.delete(key);if(sq.decal){scene.remove(sq.decal);sq.decal.geometry.dispose();}for(const b of sq.b){if(byId.get(b.i)===b)byId.delete(b.i);const a=cells.get(ck(b.x,b.z));if(a){a.splice(a.indexOf(b),1);if(!a.length)cells.delete(ck(b.x,b.z));}}if(!again)dirty=true;}
  // the first fire of every town still burns where it was lit
  const glow=new T.PointLight(0xff9a48,0,34,1.6);scene.add(glow);
  let hearth=[];function fires(list){const k=list.map(c=>c.join()).join(';');if(fires.k===k)return;fires.k=k;hearth=list;const sq=squares.get('fires')||{key:'fires',things:[],b:[],roads:[],cuts:[]};sq.things=list.map(([x,z,t,out])=>{const L=[];for(let i=0;i<9;i++){const a=i*.698;L.push([6,Math.cos(a)*1.25,-.1,Math.sin(a)*1.25,.6,.45,.6,a,2,.5,.48,.44,0]);}for(let i=0;i<5;i++){const a=i*1.257;L.push([1,Math.cos(a)*.3,.12,Math.sin(a)*.3,.2,1.5,.2,a,0,.3,.2,.12,-1]);}if(!out)L.push([2,0,.15,0,1,1.9,1,0,8,1,.5,.13,0],[2,.25,.1,.2,.6,1.2,.6,1,8,1,.72,.25,0],[2,-.25,.1,-.12,.6,1.4,.6,2,8,1,.4,.1,0]);return pack({x,z,y:0,w:3,d:3,s:5},L,Math.max(0,ground(x,z))+.05,t,t+2,NEVER,0,2.2);});squares.set('fires',sq);dirty=true;}
  let least=mobile?.0052:.0024,most=mobile?15000:52000,shown=0;
  function refill(cam){const n=pools.map(()=>0);let total=0;const jobs=[];
   for(const sq of squares.values())for(const t of sq.things){const d=Math.max(1,Math.hypot(t.x-cam.x,t.y-cam.y,t.z-cam.z)-t.r),k=d*least;for(let i=0;i<t.n;i++)if(t.big[i]>k){n[t.K[i]]++;total++;}jobs.push(t,k);}
   if(total>most*1.15){least*=Math.sqrt(total/most)*1.05;return refill(cam);}if(total<most*.5)least=Math.max(mobile?.0052:.0024,least*.85);
   pools.forEach((p,i)=>{if(n[i]>p.cap)p.size(Math.ceil(n[i]*1.4));p.n=0;});
   for(let q=0;q<jobs.length;q+=2){const t=jobs[q],k=jobs[q+1];for(let i=0;i<t.n;i++)if(t.big[i]>k){const p=pools[t.K[i]];p.data.set(t.A.subarray(i*STRIDE,i*STRIDE+STRIDE),p.n++*STRIDE);}}
   for(const p of pagePools.values())p.n=0;
   for(const sq of squares.values())for(const t of sq.things)if(t.page){const d=Math.max(1,Math.hypot(t.x-cam.x,t.y-cam.y,t.z-cam.z)-t.r);if(t.size*2.6<d*least)continue;const p=pagePool(t.page);if(p.n>=p.cap){const was=p.data;p.size(p.cap*2);p.data.set(was);}p.data.set(t.I,p.n++*12);}
   for(const p of pagePools.values()){p.mesh.geometry.instanceCount=p.n;p.mesh.visible=p.n>0;p.buf.clearUpdateRanges();p.buf.addUpdateRange(0,p.n*12);p.buf.needsUpdate=true;}
   for(const p of pools){p.mesh.geometry.instanceCount=p.n;p.mesh.visible=p.n>0;p.buf.clearUpdateRanges();p.buf.addUpdateRange(0,p.n*STRIDE);p.buf.needsUpdate=true;}shown=total;}

  // ------------------------------------------------------------------ trees: where the land wants them, until somebody builds there
  const merge=list=>{const g=new T.BufferGeometry(),P=[],Q=[],C=[];for(const [q,c,top] of list){const m=q.index?q.toNonIndexed():q;const p=m.attributes.position,n=m.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));Q.push(n.getX(i),n.getY(i),n.getZ(i));C.push(...c,top);}}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));g.setAttribute('aC',new T.Float32BufferAttribute(C,4));return g;};
  const lump=(r,x,y,z,sy,sd)=>{const g=new T.IcosahedronGeometry(r,mobile?0:1),p=g.attributes.position,rr=S.rng(sd);const seen=new Map();for(let i=0;i<p.count;i++){const k=p.getX(i).toFixed(2)+p.getY(i).toFixed(2)+p.getZ(i).toFixed(2);if(!seen.has(k))seen.set(k,.82+rr()*.34);const s=seen.get(k);p.setXYZ(i,p.getX(i)*s+x,p.getY(i)*s*sy+y,p.getZ(i)*s+z);}g.computeVertexNormals();const n=g.attributes.normal;for(let i=0;i<n.count;i++){// rounder light than the facets give
     const v=new T.Vector3(p.getX(i)-x,p.getY(i)-y,p.getZ(i)-z).normalize().lerp(new T.Vector3(n.getX(i),n.getY(i),n.getZ(i)),.45).normalize();n.setXYZ(i,v.x,v.y,v.z);}return g;};
  const BARK=[.25,.18,.12],trunk=(h,r)=>new T.CylinderGeometry(r*.6,r,h,5,1,true).translate(0,h/2,0);
  const kinds=[merge([[trunk(2.6,.2),BARK,0],[lump(1.75,0,3.7,0,.92,3),[.13,.24,.06],1],[lump(1.25,1,3,.5,.85,5),[.11,.21,.05],1],[lump(1.15,-.9,3.2,-.5,.85,8),[.155,.265,.075],1]]),
   merge([[trunk(1.6,.17),BARK,0],...[0,1,2].map(k=>{const g=new T.ConeGeometry(1.55-k*.42,2.3,mobile?6:8,1,true).translate(0,2+k*1.35,0);return [g,[.055+.01*k,.135+.02*k,.07],2];})])];
  const TREE=`attribute vec4 aC,iA,iB;uniform float uBeat,uTime;varying vec4 vC;varying float vHue;void tree(vec3 p,vec3 n,out vec3 P,out vec3 M){float c=cos(iA.w),s=sin(iA.w);vec3 q=p*vec3(iB.x,iB.x*iB.y,iB.x);q.x+=sin(uTime*1.3+iA.x*.4+iA.z*.3)*.02*q.y*q.y*.25;P=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c)+iA.xyz;if(uBeat>=iB.z)P=vec3(iA.x,-500.,iA.z);M=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vC=aC;vHue=iB.w;}\n`;
  const treeMat=bind(new T.MeshLambertMaterial(),s=>{s.vertexShader=TREE+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 owP,objectNormal;tree(position,normal,owP,objectNormal);vUp=objectNormal.y;').replace('#include <begin_vertex>','vec3 transformed=owP;').replace('void main() {','varying float vUp;void main() {');
   s.fragmentShader='varying vec4 vC;varying float vHue,vUp;uniform float uAutumn,uSnow,uSpring;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {vec3 c=vC.rgb*(.78+.44*vHue);if(vC.a>.5&&vC.a<1.5){vec3 gold=mix(vec3(.62,.33,.07),vec3(.66,.5,.12),fract(vHue*7.));gold=mix(gold,vec3(.5,.14,.07),step(.72,fract(vHue*13.)));c=mix(c,gold,uAutumn*smoothstep(.1,.5,fract(vHue*5.)+.25));c=mix(c,vec3(.84,.36,.44),uSpring*step(.9,fract(vHue*17.))*.9);c=mix(c,vec3(.34,.29,.24),uSnow*.6);}
     if(vC.a>.5){c*=.72+.4*max(0.,vUp*.5+.5);c=mix(c,vec3(.86,.9,.95),uSnow*smoothstep(.1,.7,vUp)*.85);}diffuseColor.rgb=c;}`);});
  const treeDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});bind(treeDepth,s=>{s.vertexShader=TREE+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed,owN;tree(position,normal,transformed,owN);');});
  const maxTrees=mobile?1500:6500,groves=kinds.map(g=>{g=new T.InstancedBufferGeometry().copy(g);const data=new Float32Array(maxTrees*8),buf=new T.InstancedInterleavedBuffer(data,8,1);buf.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',new T.InterleavedBufferAttribute(buf,4,0));g.setAttribute('iB',new T.InterleavedBufferAttribute(buf,4,4));const m=new T.Mesh(g,treeMat);m.customDepthMaterial=treeDepth;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);return {m,data,buf,n:0};});
  const woods=new Map();
  function wood(i,j){const k=i+','+j;let w=woods.get(k);if(w)return w;const r=S.rng((i*73856093^j*19349663^seed)>>>0),A=[];w={i,j,A};woods.set(k,w);const X=i*64,Z=j*64,cuts=[];
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const sq=squares.get(Math.floor((X+32)/128+a*.5)+','+Math.floor((Z+32)/128+b*.5));if(sq&&!cuts.includes(sq.cuts))cuts.push(sq.cuts);}
   for(let a=0;a<8;a++)for(let b=0;b<8;b++){const x=X+(a+r())*8,z=Z+(b+r())*8,q=r(),sz=.75+r()*.75,hue=r(),yaw=r()*6.28,d=land.wood(x,z);if(q>d*.92+.035)continue;const h=ground(x,z);if(h<1||h>56||land.slope(x,z)>.6)continue;let die=NEVER;
    for(const c of cuts)for(const [cx,cz,cy,cw,cd,t] of c){const dx=x-cx,dz=z-cz;if(Math.abs(dx)+Math.abs(dz)>(cw+cd))continue;const cs=Math.cos(cy),sn=Math.sin(cy);if(Math.abs(dx*cs-dz*sn)<cw/2+1&&Math.abs(dx*sn+dz*cs)<cd/2+1)die=Math.min(die,t);}
    A.push([h+land.noise(x/50,z/50)*26>24||land.noise(x/120+40,z/120)>.62?1:0,x,h-.15,z,yaw,sz*(h>30?.8:1),.85+hue*.4,die,hue]);}
   if(woods.size>2600)for(const q of woods.keys()){woods.delete(q);if(woods.size<1800)break;}return w;}
  let woodsLeft=false;
  function plant(cam,target,dist){for(const g of groves)g.n=0;const R=clamp(dist*2.6,150,mobile?260:640),ci=Math.floor(target.x/64),cj=Math.floor(target.z/64),q=Math.ceil(R/64),t=performance.now(),list=[];for(let a=-q;a<=q;a++)for(let b=-q;b<=q;b++){const d=Math.hypot(a,b);if(d<=q)list.push([d,ci+a,cj+b]);}list.sort((a,b)=>a[0]-b[0]);woodsLeft=false;const keep=clamp(1.25-dist/1500,.35,1);
   for(const [,i,j] of list){if(!woods.has(i+','+j)&&performance.now()-t>9){woodsLeft=true;continue;}for(const e of wood(i,j).A){if(e[8]>keep)continue;const g=groves[e[0]];if(g.n>=maxTrees)continue;const o=g.n++*8;g.data[o]=e[1];g.data[o+1]=e[2];g.data[o+2]=e[3];g.data[o+3]=e[4];g.data[o+4]=e[5];g.data[o+5]=e[6];g.data[o+6]=e[7];g.data[o+7]=e[8];}}
   for(const g of groves){g.m.geometry.instanceCount=g.n;g.m.visible=g.n>0;g.buf.clearUpdateRanges();g.buf.addUpdateRange(0,g.n*8);g.buf.needsUpdate=true;}}

  // ------------------------------------------------------------------ people: each square's own, decided by the clock, so everybody sees the same ones
  const bodyG=(()=>{const L=[],box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z);L.push([new T.CylinderGeometry(.15,.25,.78,7).translate(0,1.02,0),[1,1,1],0],[new T.SphereGeometry(.15,8,6).translate(0,1.58,0),[.72,.5,.36],3],[new T.SphereGeometry(.165,8,4,0,6.3,0,1.5).translate(0,1.61,-.02),[.16,.11,.08],3],[box(.13,.68,.15,-.1,.34,0),[.25,.2,.17],1],[box(.13,.68,.15,.1,.34,0),[.25,.2,.17],2],[box(.1,.6,.11,-.26,1.08,0),[.9,.9,.9],2],[box(.1,.6,.11,.26,1.08,0),[.9,.9,.9],1]);return merge(L);})();
  const cartG=(()=>{const L=[[new T.BoxGeometry(1.2,.5,1.9).translate(0,.85,-1.5),[.5,.36,.22],3],[new T.BoxGeometry(.95,.35,1.5).translate(0,1.2,-1.5),[.72,.6,.36],3],[new T.BoxGeometry(.08,.08,1.6).translate(.35,.9,-.1),[.4,.28,.17],3],[new T.BoxGeometry(.08,.08,1.6).translate(-.35,.9,-.1),[.4,.28,.17],3]];for(const e of [1,-1])L.push([new T.CylinderGeometry(.5,.5,.1,10).rotateZ(Math.PI/2).translate(e*.68,.5,-1.5),[.3,.22,.15],3]);return merge(L);})();
  const folkMat=bind(new T.MeshLambertMaterial(),s=>{const F=`attribute vec4 aC,iA,iB;uniform float uTime;varying vec4 vC;varying vec3 vT;void folk(vec3 p,vec3 n,out vec3 P,out vec3 M){float ph=iB.w,w=step(0.,ph),a=aC.a,sw=0.,piv=a<1.5?.68:.68;if(p.y>.7)piv=1.36;if(a>.5&&a<2.5){sw=sin(abs(ph))*(a<1.5?1.:-1.)*.55*w;if(p.y>.7&&w<.5)sw=-1.1-.8*sin(-ph*1.7);if(p.y<=.7&&w<.5)sw=0.;}float c0=cos(sw),s0=sin(sw);vec3 q=p;q.y-=piv;q=vec3(q.x,q.y*c0-q.z*s0,q.y*s0+q.z*c0);q.y+=piv;if(a<.5||a>2.5)q=p;q.y+=abs(sin(ph))*.04;float c=cos(iA.w),s=sin(iA.w);P=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c)*1.12+iA.xyz;M=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vC=aC;vT=iB.rgb;}\n`;
    s.vertexShader=F+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 owP,objectNormal;folk(position,normal,owP,objectNormal);').replace('#include <begin_vertex>','vec3 transformed=owP;');s.fragmentShader='varying vec4 vC;varying vec3 vT;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vC.r>.85?vC.rgb*vT:vC.rgb;');});
  const crowd=(g0,max)=>{const g=new T.InstancedBufferGeometry().copy(g0),data=new Float32Array(max*8),buf=new T.InstancedInterleavedBuffer(data,8,1);buf.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',new T.InterleavedBufferAttribute(buf,4,0));g.setAttribute('iB',new T.InterleavedBufferAttribute(buf,4,4));const m=new T.Mesh(g,folkMat);m.frustumCulled=false;m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);return {m,data,buf,max,n:0,put(x,y,z,yaw,c,ph){if(this.n>=max)return;const o=this.n++*8;data[o]=x;data[o+1]=y;data[o+2]=z;data[o+3]=yaw;data[o+4]=c[0];data[o+5]=c[1];data[o+6]=c[2];data[o+7]=ph;}};};
  const folk=crowd(bodyG,mobile?160:520),carts=crowd(cartG,mobile?16:50),PER=100;
  const h3=(a,b,c)=>{let h=(Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,2147483647))|0;h=Math.imul(h^(h>>>13),1274126177);h=Math.imul(h^(h>>>15),1911520717);return ((h^(h>>>16))>>>0)/4294967296;};
  function streetsOf(sq){if(sq.near)return sq.near;const rs=sq.roads.filter(r=>r[6]===''),node=new Map(),k=(x,z)=>Math.round(x)+','+Math.round(z);rs.forEach((r,i)=>{for(const e of [0,1]){const q=k(r[e*2],r[e*2+1]);if(node.has(q))node.get(q).push([i,e]);else node.set(q,[[i,e]]);}});
   const [a,b]=sq.key.split(',').map(Number);return sq.near={rs,node,k,id:a*7919+b*104729,homes:sq.b.filter(q=>q.u!=='field'&&q.u!=='garden').length,trips:new Map()};}
  function trip(N0,w,cyc){const kk=w+':'+cyc;let t=N0.trips.get(kk);if(t)return t;if(N0.trips.size>200)N0.trips.clear();const pts=[];let i=Math.floor(h3(N0.id,w,cyc)*N0.rs.length),e=h3(N0.id,w,cyc+.5)<.5?0:1,L=0;const side=.32+.2*h3(w,cyc,3);
   for(let q=0;q<14&&L<170;q++){const r=N0.rs[i],A=[r[e*2],r[e*2+1]],B=[r[2-e*2],r[3-e*2]],l=Math.hypot(B[0]-A[0],B[1]-A[1])||1,nx=-(B[1]-A[1])/l*r[4]*side,nz=(B[0]-A[0])/l*r[4]*side;pts.push([A[0]+nx,A[1]+nz,L],[B[0]+nx,B[1]+nz,L+l]);L+=l+.5;const next=N0.node.get(N0.k(B[0],B[1])).filter(o=>o[0]!==i);if(next.length){[i,e]=next[Math.floor(h3(w,cyc,q+9)*next.length)];}else e=1-e;}
   t={pts,L};N0.trips.set(kk,t);return t;}
  const CLOTH=[[.62,.24,.16],[.24,.36,.52],[.78,.66,.42],[.32,.42,.25],[.55,.45,.6],[.8,.74,.66],[.36,.26,.2],[.72,.45,.2],[.2,.42,.42]];
  function people(cam,target,dist,beat,live,making){folk.n=carts.n=0;if(live&&dist<(mobile?170:300)){const now=beat*10,R=Math.min(mobile?110:190,dist*1.4+50),night=light.night;
    for(const sq of squares.values()){if(sq.key==='fires')continue;const [a,b]=sq.key.split(',').map(Number);if(Math.abs(a*128+64-target.x)>R+64||Math.abs(b*128+64-target.z)>R+64)continue;const N0=streetsOf(sq);if(!N0.rs.length)continue;const n=Math.min(46,Math.ceil(N0.homes*.85));
     for(let w=0;w<n;w++){const off=h3(N0.id,w,1)*PER,cyc=Math.floor((now+off)/PER),q=(now+off)-cyc*PER;if(h3(w,cyc,N0.id)<night*.86)continue;const t=trip(N0,w,cyc),cart=artT.wheel!=null&&beat>artT.wheel&&h3(w,cyc,77)<.09,v=cart?1.25:1.05+.5*h3(w,1,2),s=Math.min(q*v,t.L-.01);let i=0;while(i<t.pts.length-2&&t.pts[i+1][2]<s)i++;const A=t.pts[i],B=t.pts[i+1],f=clamp((s-A[2])/Math.max(.01,B[2]-A[2])),x=mix(A[0],B[0],f),z=mix(A[1],B[1],f);if(Math.hypot(x-target.x,z-target.z)>R)continue;const yaw=Math.atan2(B[0]-A[0],B[1]-A[1]),y=ground(x,z)+.04;folk.put(x,y,z,yaw,CLOTH[Math.floor(h3(w,N0.id,5)*CLOTH.length)],s>=t.L-.02?0:s*3.4+w);if(cart)carts.put(x,y,z,yaw,[1,1,1],0);}}
    // and those who are building
    for(const m of making){const b=byId.get(m[0]);if(!b||beat<b.b||beat>=b.e||Math.hypot(b.x-target.x,b.z-target.z)>R*1.4)continue;const n=b.wk?9:3+(b.i%3),c=Math.cos(b.y),s=Math.sin(b.y);for(let w=0;w<n;w++){const st=Math.floor(now/22+h3(b.i,w,2)*9),a=h3(b.i,w,st),e=h3(b.i,w,st+.3),face=Math.floor(a*4),lx=face<2?(e-.5)*b.w:(face===2?1:-1)*(b.w/2+1.15),lz=face<2?(face?1:-1)*(b.d/2+1.15):(e-.5)*b.d,x=b.x+lx*c+lz*s,z=b.z-lx*s+lz*c;folk.put(x,ground(x,z)+.05,z,Math.atan2(b.x-x,b.z-z),CLOTH[(b.i+w)%CLOTH.length],-(now*3.2+w*2.1)%6283-.01);}}
   }
   for(const g of [folk,carts]){g.m.geometry.instanceCount=g.n;g.m.visible=g.n>0;g.buf.clearUpdateRanges();g.buf.addUpdateRange(0,g.n*8);g.buf.needsUpdate=true;}}

  // smoke from the hearths near you
  const puffs=mobile?120:420,smokeG=new T.BufferGeometry();smokeG.setAttribute('position',new T.BufferAttribute(new Float32Array(puffs*3),3));smokeG.setAttribute('aP',new T.BufferAttribute(new Float32Array(puffs*2),2));
  const smoke=new T.Points(smokeG,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,uFogC:{value:fogC},uPx:{value:1}},vertexShader:'attribute vec2 aP;uniform float uTime,uPx;varying float vA;void main(){float q=fract(uTime*.05*(.8+aP.y*.4)+aP.x);vec3 p=position+vec3(q*q*3.4+sin(q*5.+aP.y*6.)*.35,q*7.5,sin(q*4.+aP.y*9.)*.4);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=uPx*(.9+q*3.6)/max(1.,-m.z);vA=sin(q*3.14)*(1.-q)*.2;}',fragmentShader:'varying float vA;uniform vec3 uFogC;uniform float uNight;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(.8),uFogC,.5)*(1.-.75*uNight),vA*smoothstep(1.,.1,r));}'}));smoke.frustumCulled=false;smoke.renderOrder=4;scene.add(smoke);
  function hearths(target,dist,live,beat){let n=0;if(live&&dist<260){const P=smokeG.attributes.position,A=smokeG.attributes.aP;for(const [x,z,,out] of hearth)if(!out&&n+8<puffs&&Math.hypot(x-target.x,z-target.z)<150){const y=ground(x,z)+1.7;for(let k=0;k<8;k++){P.setXYZ(n,x,y,z);A.setXY(n++,k/8,(k*.37)%1);}}for(const b of nearB(target.x,target.z,Math.min(130,dist+30))){if(n+5>puffs)break;if(!b.des||b.st||b.e>beat||!b.des.chim||b.f>5||b.i%3===0)continue;const c=Math.cos(b.y),s=Math.sin(b.y),lx=b.w*.26,lz=-b.d*.2,x=b.x+lx*c+lz*s,z=b.z-lx*s+lz*c,y=b.y0+b.f*b.des.fh+b.des.rh*Math.min(b.w,b.d)*.5+.3;for(let k=0;k<5;k++){P.setXYZ(n,x,y,z);A.setXY(n++,k/5+(b.s%10)/50,(b.s%89)/89);}}P.needsUpdate=A.needsUpdate=true;}smokeG.setDrawRange(0,n);smoke.visible=n>0;}

  // ------------------------------------------------------------------ one frame
  let lx=1e9,lz=0,ld=0,lastFill=0,px=1e9,pz=0,pd=0,lastPlant=0,lastHearth=0,left=1;
  function frame({camera,target,dist,beat,live=true,dt,making=[]}){const now=performance.now();U.uBeat.value=beat;U.uTime.value=(U.uTime.value+dt)%5000;shine(beat,target,dist);const cam=camera.position;
   sky.position.copy(cam);water.position.set(cam.x,0,cam.z);water.scale.setScalar(16000);water.updateMatrixWorld();left=terrain(cam);
   const moved=Math.hypot(cam.x-lx,cam.z-lz)/Math.max(20,dist)+Math.abs(dist-ld)/Math.max(20,dist);if((dirty&&now-lastFill>300)||moved>.14&&now-lastFill>140){lx=cam.x;lz=cam.z;ld=dist;lastFill=now;if(dirty)px=1e9;dirty=false;refill(cam);}
   if((Math.hypot(target.x-px,target.z-pz)>Math.max(22,dist*.16)||Math.abs(dist-pd)>dist*.2||woodsLeft)&&now-lastPlant>180){px=target.x;pz=target.z;pd=dist;lastPlant=now;plant(cam,target,dist);}
   people(cam,target,dist,beat,live,making);if(now-lastHearth>900){lastHearth=now;hearths(target,dist,live,beat);}let nf=null,nd=1e9;for(const f of hearth){const d=Math.hypot(f[0]-target.x,f[1]-target.z);if(!f[3]&&f[2]<=beat&&d<nd){nd=d;nf=f;}}glow.intensity=nf&&nd<200?(12+70*light.night)*(1+.16*Math.sin(U.uTime.value*9)+.1*Math.sin(U.uTime.value*23.7)):0;if(nf)glow.position.set(nf[0],Math.max(0,ground(nf[0],nf[1]))+2.2,nf[1]);smoke.material.uniforms.uPx.value=renderer.domElement.height/(2*Math.tan(camera.fov*Math.PI/360));}
  const V=new T.Vector3();
  function pick(ray){const o=ray.origin,d=ray.direction;let t=0;for(let k=0;k<900&&t<6000;k++){V.copy(d).multiplyScalar(t).add(o);const g=Math.max(0,ground(V.x,V.z));if(V.y<g+90)for(const b of cells.get(ck(V.x,V.z))||[]){if(U.uBeat.value<b.b)continue;const dx=V.x-b.x,dz=V.z-b.z,c=Math.cos(b.y),s=Math.sin(b.y);if(Math.abs(dx*c-dz*s)<b.w/2+.6&&Math.abs(dx*s+dz*c)<b.d/2+.6&&V.y<(b.y0??g)+b.h+.6)return {b,x:V.x,z:V.z};}if(V.y<=g)return {b:null,x:V.x,z:V.z};t+=V.y>g+90?Math.max(2,(V.y-g-88)*.8):.8+t*.0015;}return null;}
  const topAt=(x,z,R=9)=>{let h=Math.max(0,ground(x,z));for(const b of nearB(x,z,R+20)){const dx=x-b.x,dz=z-b.z,c=Math.cos(b.y),s=Math.sin(b.y);if(U.uBeat.value>=b.b&&Math.abs(dx*c-dz*s)<b.w/2+R&&Math.abs(dx*s+dz*c)<b.d/2+R)h=Math.max(h,(b.y0??h)+b.h);}return h;};
  function hidden(x,z,dist,yaw,pitch){const g=Math.max(0,ground(x,z)),c=Math.cos(pitch);let n=0;for(let k=3;k<=24;k++){const q=k/24*dist,X=x+Math.sin(yaw)*c*q,Z=z+Math.cos(yaw)*c*q;if(q>14&&topAt(X,Z,1)>g+4+Math.sin(pitch)*q)n++;}return n;}
  function arts(list){const was=JSON.stringify(artT);artT={};for(const a of list)if(artT[a.k]==null)artT[a.k]=a.t;U.uPave.value=artT.stone??NEVER;return JSON.stringify(artT)!==was;}
  return {frame,book,pageBook,fires,region,drop,arts,ground,pick,land,light,squares,byId,sun,water,U,near:nearB,topAt,hidden,stats:()=>({parts:shown,least,trees:groves.map(g=>g.n),pages:[...pagePools.values()].reduce((s,p)=>s+p.n,0),folk:folk.n,tiles:tiles.size,waiting:left,squares:squares.size}),set:o=>{if('hold' in o)held=o.hold;if(o.shadow!=null){sun.castShadow=o.shadow>0;if(o.shadow&&o.shadow!==sun.shadow.mapSize.x){sun.shadow.mapSize.setScalar(o.shadow);sun.shadow.map?.dispose();sun.shadow.map=null;}}if(o.most){most=o.most;dirty=true;}}};
 };
})();
