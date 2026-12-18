'use strict';
// Thy Valley, the land you look down on (valley.html): terrain from valley-land.js with worn paths and paved roads, a
// river and a lake, trees, rocks and grass, a sky, and the light of each hour. Marks on the ground (the cursor's reach,
// shockwaves, scorches, cracks, the Quiet One's ash) are drawn by the terrain itself, so they always lie flat on it.
// createValleyView(THREE, {scene, renderer, mobile}) -> {update(sim, t, dt, focus, distance), ground, mark(...), cursor, ...}
(function(root){
 const L=root.ValleyLand;
 root.createValleyView=function(T,{scene,renderer,camera=null,mobile=false}){
  const tex=(url,size=1)=>{const t=new T.TextureLoader().load(url);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=mobile?2:8;return t;};
  const SPAN=150,time={value:0},clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t;

  // ------------------------------------------------------------------ the ground
  const SEG=mobile?170:236,geo=new T.PlaneGeometry(SPAN*2,SPAN*2,SEG,SEG).rotateX(-Math.PI/2),p=geo.attributes.position,nor=geo.attributes.normal;
  // finer squares near the middle, wider ones in the hills
  const spread=u=>{const s=Math.sign(u),a=Math.abs(u);return s*(a*.62+a*a*a*.38)*SPAN;};
  for(let i=0;i<p.count;i++){const x=spread(p.getX(i)/SPAN),z=spread(p.getZ(i)/SPAN);p.setXYZ(i,x,L.height(x,z),z);const e=.6,dx=L.height(x+e,z)-L.height(x-e,z),dz=L.height(x,z+e)-L.height(x,z-e),n=new T.Vector3(-dx,2*e,-dz).normalize();nor.setXYZ(i,n.x,n.y,n.z);}
  geo.computeBoundingSphere();
  const wearData=new Uint8Array(L.N*L.N*4),wearTex=new T.DataTexture(wearData,L.N,L.N,T.RGBAFormat);wearTex.minFilter=wearTex.magFilter=T.LinearFilter;wearTex.needsUpdate=true;
  const MARKS=8,U={uTurf:{value:tex('/assets/valley/turf.webp')},uDry:{value:tex('/assets/valley/dry.webp')},uDirt:{value:tex('/assets/valley/dirt.webp')},uCliff:{value:tex('/assets/valley/cliff.webp')},uPebble:{value:tex('/assets/valley/pebble.webp')},uRoad:{value:tex('/assets/valley/road.webp')},uWear:{value:wearTex},uTime:time,
   uCursor:{value:new T.Vector4(0,0,0,0)},uCursorC:{value:new T.Color('#ffe9b0')},uQuiet:{value:new T.Vector4(L.QUIET.x,L.QUIET.z,10,0)},uMarks:{value:Array.from({length:MARKS},()=>new T.Vector4())},uMarkT:{value:Array.from({length:MARKS},()=>new T.Vector4())},uMarkC:{value:Array.from({length:MARKS},()=>new T.Color())},uMist:{value:Array.from({length:4},()=>new T.Vector4())},uWet:{value:0},uShade:{value:.5}};
  const groundMat=new T.MeshStandardMaterial({roughness:.95,metalness:0});
  groundMat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
   sh.vertexShader='varying vec3 vW;varying vec3 vWN;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;vWN=normal;');
   sh.fragmentShader=`varying vec3 vW;varying vec3 vWN;uniform sampler2D uTurf,uDry,uDirt,uCliff,uPebble,uRoad,uWear;uniform float uTime,uWet,uShade;uniform vec4 uCursor,uQuiet;uniform vec3 uCursorC;uniform vec4 uMarks[${MARKS}];uniform vec4 uMarkT[${MARKS}];uniform vec3 uMarkC[${MARKS}];uniform vec4 uMist[4];
    float vgH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float vgN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(vgH(i),vgH(i+vec2(1,0)),f.x),mix(vgH(i+vec2(0,1)),vgH(i+vec2(1,1)),f.x),f.y);}
    float vgF(vec2 p){return vgN(p)*.55+vgN(p*2.1+7.)*.3+vgN(p*4.3-3.)*.15;}
    vec3 vgTwo(sampler2D t,vec2 u){vec3 a=texture2D(t,u).rgb,b=texture2D(t,u.yx*.31+.37).rgb;return a*.62+b*.38;}
    vec3 vgGlow=vec3(0.);float vgRough=.95;float vgRelief=0.;\n`+sh.fragmentShader.replace('#include <map_fragment>',`
    vec2 q=vW.xz;float slope=1.-normalize(vWN).y,big=vgF(q*.045),mid=vgF(q*.17+11.),fine=vgN(q*1.7);
    vec3 turf=vgTwo(uTurf,q*.115),dry=vgTwo(uDry,q*.14);turf=turf*vec3(1.85,2.35,1.35)+vec3(.008,.014,.002);dry*=vec3(.8,1.02,.6);
    vec3 c=mix(turf,dry,smoothstep(.42,.72,big*.6+mid*.5)*.72);
    c*=.84+.34*mid;c=mix(c,c*vec3(1.12,1.06,.72),smoothstep(.55,.8,vgF(q*.09-20.))*.5);
    vec3 cliff=mix(texture2D(uCliff,vW.xy*.07).rgb,texture2D(uCliff,vW.zy*.07).rgb,step(abs(vWN.z),abs(vWN.x)));cliff=cliff*.62*(.75+.4*vgF(vec2(vW.y*.5,q.x*.1)));
    float rock=smoothstep(.2,.34,slope+(mid-.5)*.16)*smoothstep(1.5,4.,vW.y);c=mix(c,cliff,rock);
    c=mix(c,cliff*1.25+.03,smoothstep(34.,52.,vW.y+mid*14.)*.6);
    float shore=1.-smoothstep(.15,1.15,vW.y+(mid-.5)*.7);c=mix(c,texture2D(uPebble,q*.16).rgb*.72,shore);c*=mix(1.,.5,1.-smoothstep(-.5,.12,vW.y));
    vec4 w=texture2D(uWear,(q+${L.HALF.toFixed(1)})/${(L.HALF*2).toFixed(1)});
    float trail=smoothstep(.1,.62,w.r+(mid-.5)*.22+(fine-.5)*.1)*(1.-shore);vec3 dirt=texture2D(uDirt,q*.17).rgb*vec3(.98,.86,.7);c=mix(c,dirt,trail*.86);
    float paved=smoothstep(.32,.6,w.g+(mid-.5)*.12);c=mix(c,texture2D(uRoad,q*.22).rgb*.86,paved);
    // the hearth's trodden circle
    float yard=1.-smoothstep(4.,8.5,length(q-vec2(${L.HEARTH.x.toFixed(1)},${L.HEARTH.z.toFixed(1)}))+(mid-.5)*3.);c=mix(c,dirt*.92,yard*.85);
    // the Quiet One's ash creeps outwards with its strength
    float qd=length(q-uQuiet.xy)+(mid-.5)*7.,ash=1.-smoothstep(uQuiet.z*.72,uQuiet.z,qd);float lum=dot(c,vec3(.3,.59,.11));vec3 grey=vec3(lum*.55+.035)*vec3(.95,.97,1.05)*(.75+.5*vgF(q*.8));c=mix(c,grey,ash*uQuiet.w);
    vgGlow+=vec3(.32,.4,.55)*(smoothstep(.8,0.,abs(length(q-uQuiet.xy)-uQuiet.z*.86+sin(q.x*.7+q.y*.5)*.6))*.05*uQuiet.w*(.6+.4*sin(uTime*.7)));
    for(int i=0;i<4;i++){if(uMist[i].w<=0.)continue;float m=1.-smoothstep(uMist[i].z*.55,uMist[i].z*1.15,length(q-uMist[i].xy)+(vgF(q*.35+uTime*.12)-.5)*5.);c=mix(c,vec3(dot(c,vec3(.33)))*.7+.05,m*uMist[i].w*.8);}
    vgRelief=dot(c,vec3(.33))*(1.-ash*.4);
    for(int i=0;i<${MARKS};i++){vec4 m=uMarks[i],k=uMarkT[i];if(k.x<.5)continue;float d=length(q-m.xy),a=k.y;vec3 mc=uMarkC[i];
     if(k.x<1.5){float R=m.z*a,e=d-R;vgGlow+=mc*(exp(-e*e*(.6+1.5*a))*(1.-a)*1.6+(1.-smoothstep(0.,R+.01,d))*.16*(1.-a));}
     else if(k.x<2.5){float b=1.-smoothstep(m.z*.35,m.z,d+(vgF(q*1.3)-.5)*m.z*.9);c=mix(c,vec3(.018,.015,.013),b*.9*k.z);vgGlow+=vec3(1.,.32,.06)*b*max(0.,1.-a*7.)*1.4*smoothstep(.45,.7,vgF(q*5.));}
     else if(k.x<3.5){float g=atan(q.y-m.y,q.x-m.x),n=vgN(vec2(g*2.4+m.x,d*.32)),s=abs(fract(g*1.4324+n*1.1+sin(d*.5)*.1)-.5),cr=smoothstep(.05+.05*(1.-d/m.z),0.,s)*step(d,m.z*(.7+.5*n))*smoothstep(0.,1.2,d);c=mix(c,vec3(.02,.015,.012),cr*k.z*.95);}
     else {float b=1.-smoothstep(0.,m.z,d);vgGlow+=mc*b*b*k.z;}}
    float cd=length(q-uCursor.xy),ring=smoothstep(.16,0.,abs(cd-uCursor.z)-.035)+.35*smoothstep(.08,0.,abs(cd-uCursor.z*.93)-.01)*step(.5,fract(atan(q.y-uCursor.y,q.x-uCursor.x)*5.73+uTime*.4));vgGlow+=uCursorC*(ring*.9+(1.-smoothstep(0.,uCursor.z,cd))*.07)*uCursor.w;
    float cloud=smoothstep(.45,.75,vgF(q*.013+vec2(uTime*.009,uTime*.004)));c*=1.-cloud*.26*uShade;c*=1.-uWet*.28;vgRough=mix(.95,.6,uWet);
    diffuseColor.rgb=max(c,0.);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=vgRough;')
    .replace('#include <normal_fragment_maps>','{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hx=dFdx(vgRelief),hy=dFdy(vgRelief);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(hx*r1+hy*r2);normal=normalize(abs(dt)*normal-g*.5);}')
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vgGlow;');};
  const ground=new T.Mesh(geo,groundMat);ground.receiveShadow=true;ground.name='Valley ground';ground.frustumCulled=false;scene.add(ground);

  let markAt=0;const marks=[];
  // kind: 1 a ring that runs outward, 2 a scorch, 3 cracks, 4 a pool of light. life in seconds.
  function mark(kind,x,z,r,life,colour='#ffffff',strength=1){const i=markAt++%MARKS;marks[i]={kind,life,age:0,strength};U.uMarks.value[i].set(x,z,r,0);U.uMarkT.value[i].set(kind,0,strength,0);U.uMarkC.value[i].set(colour).multiplyScalar(strength);return i;}

  // ------------------------------------------------------------------ water
  const DN=200,DS=110,depth=new Float32Array(DN*DN);for(let j=0;j<DN;j++)for(let i=0;i<DN;i++)depth[j*DN+i]=L.height((i+.5)/DN*DS*2-DS,(j+.5)/DN*DS*2-DS);
  const depthTex=new T.DataTexture(new Uint16Array(depth.length).map((_,i)=>T.DataUtils.toHalfFloat(clamp(depth[i],-20,20))),DN,DN,T.RedFormat,T.HalfFloatType);depthTex.minFilter=depthTex.magFilter=T.LinearFilter;depthTex.needsUpdate=true;
  const W={uDepth:{value:depthTex},uTime:time,uSun:{value:new T.Vector3(0,1,0)},uSunC:{value:new T.Color()},uSky:{value:new T.Color()},uDeep:{value:new T.Color('#0f3b40')},uShallow:{value:new T.Color('#4f8d80')},uLight:{value:1},uFogC:{value:new T.Color()},uFogD:{value:.004}};
  const water=new T.Mesh(new T.PlaneGeometry(DS*2,DS*2).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:W,
   vertexShader:'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:`varying vec3 vP;uniform sampler2D uDepth;uniform float uTime,uLight,uFogD;uniform vec3 uSun,uSunC,uSky,uDeep,uShallow,uFogC;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float s(vec2 p){return n(p*1.1+vec2(0.,-uTime*.9))*.5+n(p*2.3+vec2(uTime*.35,-uTime*1.3))*.3+n(p*4.9-vec2(uTime*.5,uTime*.8))*.2;}
    void main(){float g=texture2D(uDepth,vP.xz/${(DS*2).toFixed(1)}+.5).r,d=-g;if(d<-.12)discard;vec2 p=vP.xz;float e=.14,a=s(p);vec3 N=normalize(vec3((a-s(p+vec2(e,0.)))*2.2,1.,(a-s(p+vec2(0.,e)))*2.2));vec3 V=normalize(cameraPosition-vP);
     float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 c=mix(uShallow,uDeep,smoothstep(0.,1.5,d))*uLight;c=mix(c,uSky,clamp(F*1.25+.1,0.,.85));
     vec3 H=normalize(uSun+V);float sp=pow(max(dot(N,H),0.),220.)*2.4+pow(max(dot(N,H),0.),30.)*.08;c+=uSunC*sp;
     float foam=smoothstep(.3,.02,d+sin(uTime*.8+p.x*.6+p.y*.4)*.05)*smoothstep(.42,.7,n(p*3.2+vec2(uTime*.2,-uTime*.5))+.18);c=mix(c,vec3(.86,.92,.92)*(uLight*.8+.1),foam*.65);
     float D=length(cameraPosition-vP);c=mix(uFogC,c,exp(-D*D*uFogD*uFogD));gl_FragColor=vec4(c,smoothstep(-.1,.3,d)*.93);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`}));water.position.y=.02;water.renderOrder=1;water.name='Valley water';scene.add(water);

  // ------------------------------------------------------------------ sky
  const S={uTop:{value:new T.Color()},uLow:{value:new T.Color()},uSun:{value:new T.Vector3()},uSunC:{value:new T.Color()},uStars:{value:0},uTime:time,uMoon:{value:new T.Vector3()}};
  const sky=new T.Mesh(new T.SphereGeometry(400,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:S,vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 vD;uniform vec3 uTop,uLow,uSun,uSunC,uMoon;uniform float uStars,uTime;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uLow,uTop,pow(y,.55));float s=max(dot(d,uSun),0.);c+=uSunC*(pow(s,900.)*8.+pow(s,9.)*.22);
     vec2 p=d.xz/(d.y+.22);float cl=n(p*1.6+uTime*.006)*.55+n(p*3.7-uTime*.009)*.3+n(p*8.)*.15;c=mix(c,mix(uLow*1.25,vec3(1.)*dot(uLow,vec3(.4)),.4),smoothstep(.5,.85,cl)*smoothstep(.02,.25,d.y)*.6);
     vec2 q=floor(d.xz/(d.y+.4)*130.);float st=step(.9965,h(q))*smoothstep(.05,.3,d.y);c+=vec3(.9,.95,1.)*st*uStars*(.6+.4*sin(uTime*2.+h(q+3.)*40.));
     float m=dot(d,uMoon);c+=vec3(.9,.93,1.)*smoothstep(.9993,.9996,m)*uStars*1.6+vec3(.3,.36,.5)*pow(max(m,0.),60.)*uStars*.35;gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`}));sky.name='Valley sky';sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);

  // ------------------------------------------------------------------ light by the hour
  const sun=new T.DirectionalLight(0xffffff,3),hemi=new T.HemisphereLight(0xffffff,0x445533,1);sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.06;scene.add(sun,sun.target,hemi);
  const K=[// hour, sky top, sky low, sun colour, sun strength, sky light, ground light, sky strength, exposure
   [0,'#0a1430','#1b2a48','#a9c0f0',1.05,'#6480ba','#26323e',1,1.14],[4.6,'#14224a','#3a4670','#a9bdf0',.85,'#5a72aa','#222c3a',.95,1.1],[6,'#4d6fa6','#f0a878','#ffb27a',1.7,'#a9b6d8','#4c4438',1.05,1.02],[8,'#4f8fd0','#cfe0ea','#ffe2b8',3.1,'#bcd4ee','#5a5d3c',1.15,1],
   [13,'#3f86cf','#c9e0ee','#fff3dc',3.5,'#c6dcf2','#66683f',1.2,1],[17,'#4a84c2','#e9d9bd','#ffdba0',3.1,'#c2d0e4','#62573a',1.1,1],[19,'#43558f','#f2895a','#ffa066',2.1,'#dcb9b4','#6a5244',1.15,1.1],[20.5,'#1a2552','#5a4a72','#b4c2f2',1,'#8b99cc','#3a3d4c',1.1,1.16],[24,'#0a1430','#1b2a48','#a9c0f0',1.05,'#6480ba','#26323e',1,1.14]].map(r=>r.map(v=>typeof v==='string'?new T.Color(v):v));
  const c1=new T.Color(),light={hour:12,day:1,dir:new T.Vector3(),gloom:0,flash:0};scene.fog=new T.FogExp2('#c9e0ee',.0042);
  function shine(h,focus,distance,gloom){
   let i=0;while(i<K.length-2&&h>=K[i+1][0])i++;const a=K[i],b=K[i+1],k=clamp((h-a[0])/(b[0]-a[0]),0,1),f=n=>mix(a[n],b[n],k),col=(n,out)=>out.copy(a[n]).lerp(b[n],k);
   const up=h>5.4&&h<19.8,u=up?(h-5.4)/14.4:((h+24-19.8)%24)/9.6,ang=u*Math.PI;light.dir.set(Math.cos(ang)*.86,Math.max(.16,Math.sin(ang)*(up?.95:.8)),.46).normalize();light.day=clamp(Math.min(h-5,20-h)/1.6,0,1);light.hour=h;
   const grey=gloom*.6;col(1,S.uTop.value).lerp(c1.set('#5d6a74').multiplyScalar(.25+.75*light.day),grey);col(2,S.uLow.value).lerp(c1.set('#9aa5aa').multiplyScalar(.2+.8*light.day),grey);col(3,sun.color);const turnover=up?clamp(Math.min(h-5.4,19.8-h)*1.6,0,1):clamp(Math.min(((h+24-19.8)%24),9.6-((h+24-19.8)%24))*1.6,0,1);sun.intensity=f(4)*(.45+.55*turnover)*(1-gloom*.55)+light.flash*5;
   col(5,hemi.color);col(6,hemi.groundColor);hemi.intensity=f(7)*(1-gloom*.12)*(1.25+(1-light.day)*.75)+light.flash*2.5;renderer.toneMappingExposure=f(8);
   S.uSun.value.copy(up?light.dir:c1b.set(0,-1,0));S.uMoon.value.copy(up?c1b.set(0,-1,0):light.dir);S.uSunC.value.copy(sun.color).multiplyScalar(up?1:0);S.uStars.value=1-light.day;
   scene.fog.color.copy(S.uLow.value).lerp(S.uTop.value,.18);scene.fog.density=.0036+gloom*.0016+(1-light.day)*.0008;
   W.uSun.value.copy(light.dir);W.uSunC.value.copy(sun.color).multiplyScalar(up?1.1:.5);W.uSky.value.copy(S.uLow.value).lerp(S.uTop.value,.5).multiplyScalar(.5+.5*light.day);W.uLight.value=.16+.84*light.day;W.uFogC.value.copy(scene.fog.color);W.uFogD.value=scene.fog.density;U.uShade.value=light.day*(1-gloom);
   // the shadow map follows what you look at, in whole texels so edges do not crawl
   const r=clamp(distance*.95,20,78),texel=r*2/sun.shadow.mapSize.x,cam=sun.shadow.camera;if(Math.abs(cam.right-r)>r*.06){cam.left=cam.bottom=-r;cam.right=cam.top=r;cam.near=5;cam.far=260;cam.updateProjectionMatrix();}
   const fx=Math.round(focus.x/texel)*texel,fz=Math.round(focus.z/texel)*texel;sun.target.position.set(fx,2,fz);sun.position.copy(sun.target.position).addScaledVector(light.dir,130);
  }
  const c1b=new T.Vector3();

  // ------------------------------------------------------------------ trees, rocks, grass
  const wind=mat=>{mat.onBeforeCompile=sh=>{sh.uniforms.uT=time;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{vec2 r=instanceMatrix[3].xz;float b=sin(uT*.9+r.x*.13+r.y*.17)*.5+sin(uT*2.3+r.x)*.15;transformed.x+=b*.022*max(position.y,0.);transformed.z+=b*.014*max(position.y,0.);transformed.xz+=sin(uT*3.1+position.yx*3.)*.018;}');sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');};return mat;};
  const trees={parts:[],cap:200,kinds:0,dirty:true,list:[],at:new T.Vector3(1e9,0,0),near:new Map()},dummy=new T.Object3D(),colour=new T.Color();
  // Merge one tree into trunk and leaves; keep a share of the leaves and enlarge them, for a tree that is light to draw.
  function slim(mesh,share,grow,most=1e9){const g=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone(),P=g.attributes.position,V=new T.Vector3(),tri=P.count/3;let least=0;if(tri>most){const a=[],A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();for(let t=0;t<tri;t++){A.fromBufferAttribute(P,t*3);B.fromBufferAttribute(P,t*3+1).sub(A);C.fromBufferAttribute(P,t*3+2).sub(A);a.push(B.cross(C).length());}least=[...a].sort((x,y)=>y-x)[most];slim.area=a;}const pos=[],nn=[],uv=[],src=mesh.matrixWorld,nm=new T.Matrix3().getNormalMatrix(src),N=g.attributes.normal,UVs=g.attributes.uv,quad=share<1?2:1;
   for(let t=0;t+quad<=tri;t+=quad){if(share<1&&L.hash(t,17)>share)continue;const c=new T.Vector3(),vs=[];for(let k=0;k<quad*3;k++){const v=new T.Vector3().fromBufferAttribute(P,t*3+k).applyMatrix4(src);vs.push(v);c.add(v);}c.multiplyScalar(1/vs.length);
    if(least&&slim.area[t]<least)continue;
    for(let k=0;k<vs.length;k++){const v=vs[k];if(share<1)v.sub(c).multiplyScalar(grow).add(c);pos.push(v.x,v.y,v.z);V.fromBufferAttribute(N,t*3+k).applyMatrix3(nm).normalize();nn.push(V.x,V.y,V.z);uv.push(UVs.getX(t*3+k),UVs.getY(t*3+k));}}
   const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setAttribute('normal',new T.Float32BufferAttribute(nn,3));o.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return o;}
  const loader=new root.ShowroomGLTFLoader();
  const ready=(async()=>{
   try{const gl=await loader.loadAsync('/assets/look-pilot/trees.glb');gl.scene.updateMatrixWorld(true);
    for(const name of mobile?['oak_a','ash_a']:['oak_a','oak_b','ash_a']){const node=gl.scene.getObjectByName(name);if(!node)continue;const box=new T.Box3().setFromObject(node),h=box.max.y-box.min.y,meshes=[];node.traverse(o=>{if(o.isMesh)meshes.push(o);});const kind={meshes:[]};
     // Each tree kind at three weights (close, middle, far); the far one also casts every shadow, unseen itself.
     const LEVELS=mobile?[[.13,2.5,700],[.06,3.6,260],[.03,5,110]]:[[.32,1.62,2400],[.11,2.65,520],[.04,4.3,130]];
     for(const m of meshes){const leaf=/leav/i.test(m.name)||m.material.alphaTest>0||m.material.transparent;
      const mat=leaf?new T.MeshLambertMaterial({map:m.material.map,alphaTest:.4,side:T.DoubleSide,color:'#c3cf96'}):new T.MeshLambertMaterial({map:m.material.map,color:'#b9a78e'});if(leaf)mat.emissive=new T.Color('#1b2410');wind(mat);const unseen=mat.clone();unseen.colorWrite=unseen.depthWrite=false;
      LEVELS.forEach(([share,grow,most],level)=>{const g=slim(m,leaf?share:1,leaf?grow:1,leaf?1e9:most);g.translate(0,-box.min.y,0);g.scale(5.6/h,5.6/h,5.6/h);
       if(leaf){const N=g.attributes.normal,P=g.attributes.position;for(let i=0;i<N.count;i++){const v=new T.Vector3(P.getX(i),(P.getY(i)-3.2)*1.1,P.getZ(i)).normalize();N.setXYZ(i,v.x,v.y*.7+.35,v.z);}}
       for(const caster of level===2?[false,true]:[false]){const inst=new T.InstancedMesh(g,caster?unseen:mat,trees.cap);inst.count=0;inst.castShadow=caster;inst.receiveShadow=!leaf&&!caster;inst.frustumCulled=false;inst.name='Valley tree '+m.name+(caster?' shadow':' '+level);inst.userData={leaf,level:caster?3:level};if(leaf&&!caster)for(let i=0;i<trees.cap;i++)inst.setColorAt(i,colour.set('#fff'));scene.add(inst);kind.meshes.push(inst);}});}
     trees.parts.push(kind);}
    trees.kinds=trees.parts.length;trees.dirty=true;}catch(e){console.warn('Trees did not load:',e.message);}
   {const spots=[];for(let i=0;i<900&&spots.length<(mobile?30:64);i++){const a=L.hash(i,31)*6.283,r=24+L.hash(i,32)*62,x=Math.cos(a)*r,z=Math.sin(a)*r,h=L.height(x,z);if(h<-.4||h>30||Math.hypot(x-4,z-12)<34||Math.hypot(x,z+29)<17||Math.hypot(x-L.QUIET.x,z-L.QUIET.z)<9)continue;if(!(h<.9||h>5||L.hash(i,33)<.2))continue;spots.push([x,z,.35+L.hash(i,34)**2*(h>5?1.7:.6),L.hash(i,35)*6.28]);}
    for(let i=0;i<9;i++){const a=i/9*3.4+3.0;spots.push([L.QUARRY.x+Math.cos(a)*(5.4+i%3),L.QUARRY.z+Math.sin(a)*(4.6+i%2),.8+L.hash(i,4)*.9,i*2.1]);}
    // boulders: a ball pushed in along a few flat planes, so the faces read as broken stone
    const map=U.uCliff.value;for(let v=0;v<3;v++){const g=new T.IcosahedronGeometry(1,mobile?2:3),P=g.attributes.position,planes=Array.from({length:11},(_,i)=>new T.Vector3(L.hash(i,v+70)-.5,L.hash(i,v+80)-.4,L.hash(i,v+90)-.5).normalize()),q=new T.Vector3(),uv=g.attributes.uv;for(let i=0;i<P.count;i++){q.fromBufferAttribute(P,i);let r=1;planes.forEach((n,k)=>{const d=q.dot(n);if(d>.1)r=Math.min(r,(.58+.22*L.hash(k,v+60))/d);});r*=1+.07*(L.noise(q.x*4+v*9,q.y*4+q.z*3)-.5);q.multiplyScalar(r);P.setXYZ(i,q.x*1.15,q.y*.8,q.z);uv.setXY(i,(q.x+q.z*.6)*.4,(q.y+q.z*.35)*.45);}g.computeVertexNormals();
     const mine=spots.filter((_,i)=>i%3===v),m=new T.InstancedMesh(g,new T.MeshStandardMaterial({map,color:'#cfc8ba',roughness:.95}),mine.length);mine.forEach(([x,z,size,turn],i)=>{dummy.position.set(x,L.height(x,z)+size*.12,z);dummy.rotation.set((turn%1-.5)*.5,turn,(turn*3%1-.5)*.4);dummy.scale.setScalar(size);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);});m.castShadow=m.receiveShadow=true;m.name='Valley rocks';scene.add(m);}}
  })();
  // Trees are written into their instance buffers only when something shows: the eye moved far enough to change a level
  // of detail (every kind), or a tree of that kind grew, shrank or burned (that kind only), and only the instances in use
  // go up to the GPU. Slow growth waits until it amounts to a visible step, then eases there.
  const scaleOf=new Map(),counts=[],up=(a,n)=>{if(a.usage!==T.DynamicDrawUsage)a.setUsage(T.DynamicDrawUsage);const A=a.array,w=Math.min(A.length,n*a.itemSize);let o=a._sent,lo=0,hi=w-1;if(!o)o=a._sent=A.slice();else{lo=-1;for(let i=0;i<w;i++)if(A[i]!==o[i]){if(lo<0)lo=i;hi=i;}if(lo<0)return;o.set(A.subarray(lo,hi+1),lo);}if(hi>=lo){a.addUpdateRange(lo,hi-lo+1);a.needsUpdate=true;}};// only what changed since it was last sent (three.js clears the ranges once they are uploaded)
  function plant(sim,dt){
   const list=sim.state.trees;if(!trees.kinds)return;const K=trees.kinds,live=new Set(),kindOf=t=>Math.floor(t.k*997)%K;
   for(let i=0;i<list.length;i++){const t=list[i];let s=scaleOf.get(t);const want=t.burn>0?t.s:Math.max(.1,t.grow)*t.s;if(s===undefined){s={v:want,fall:0,tint:1};scaleOf.set(t,s);live.add(kindOf(t));}
    const gap=Math.abs(s.v-want);if(gap>.004&&(s.ease||gap>.015||want<s.v)){s.ease=true;s.v+=(want-s.v)*Math.min(1,dt*(want<s.v?2.4:1.8));live.add(kindOf(t));}else s.ease=false;
    const tint=t.burn>0?.18:1;if(Math.abs(s.tint-tint)>.01){s.tint+=(tint-s.tint)*Math.min(1,dt*2);live.add(kindOf(t));}}
   const eye=camera?.position,moved=eye&&trees.at.distanceToSquared(eye)>6,all=moved||trees.n!==list.length||trees.dirty;
   if(!all&&!live.size)return;trees.dirty=false;trees.n=list.length;if(all&&eye)trees.at.copy(eye);const redo=k=>all||live.has(k),A=mobile?20:30,B=mobile?46:64,at=trees.at;
   for(let k=0;k<K;k++)if(redo(k))counts[k]=[0,0,0,0];const n=counts;
   list.forEach(t=>{const k=kindOf(t);if(!redo(k))return;const s=scaleOf.get(t),y=L.height(t.x,t.z)-.12;if(n[k][3]>=trees.cap)return;dummy.position.set(t.x,y,t.z);dummy.rotation.set(0,t.k*40,0);dummy.scale.set(s.v,s.v*(.9+.25*((t.k*7)%1)),s.v);dummy.updateMatrix();const q=Math.hypot(t.x-L.QUIET.x,t.z-L.QUIET.z),dead=clamp((U.uQuiet.value.z+6-q)/8,0,1);
    const d=eye?Math.hypot(t.x-at.x,y+3-at.y,t.z-at.z):0,was=s.level??1,level=d<A+(was===0?3:0)?0:d<B+(was<2?5:0)?1:2;s.level=level;const j=n[k][level]++,c=n[k][3]++;
    for(const m of trees.parts[k].meshes){const l=m.userData.level;if(l===3){m.setMatrixAt(c,dummy.matrix);continue;}if(l!==level)continue;m.setMatrixAt(j,dummy.matrix);if(m.userData.leaf){const v=(t.k*13)%1;colour.setRGB(.82+v*.4,.86+v*.16,.62+v*.2).multiplyScalar(s.tint);if(dead)colour.lerp(new T.Color(.42,.43,.46),dead*.8);m.setColorAt(j,colour);}}});
   trees.parts.forEach((q,k)=>{if(!redo(k))return;for(const m of q.meshes){const c=n[k][m.userData.level];m.count=c;up(m.instanceMatrix,c);if(m.instanceColor)up(m.instanceColor,c);}});
  }
  // Grass: small tufts over the meadows, and flowers where nobody walks.
  const spots=[];
  const tufts=(()=>{const N=mobile?5000:24000,pos=[],col=[];for(let b=0;b<9;b++){const a=b*2.4,x=Math.cos(a)*(.04+.02*b),z=Math.sin(a)*(.04+.02*b),lx=Math.cos(a*1.9)*.13,lz=Math.sin(a*1.9)*.13,h=.17+.13*((b*37)%5)/5,w=.013,px=-Math.sin(a)*w,pz=Math.cos(a)*w;pos.push(x-px,0,z-pz,x+px,0,z+pz,x+lx,h,z+lz);col.push(.5,.52,.34,.5,.52,.34,1,1,.78);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));const nn=new Float32Array(pos.length);for(let i=1;i<nn.length;i+=3)nn[i]=1;g.setAttribute('normal',new T.BufferAttribute(nn,3));
   const mat=wind(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})),m=new T.InstancedMesh(g,mat,N);let k=0;for(let i=0;i<N*4&&k<N;i++){const a=L.hash(i,61)*6.283,r=Math.sqrt(L.hash(i,62))*58,x=Math.cos(a)*r+2,z=Math.sin(a)*r,h=L.height(x,z);if(h<.75||h>9||Math.hypot(x-L.HEARTH.x,z-L.HEARTH.z)<7||Math.hypot(x-L.TEMPLE.x,z-L.TEMPLE.z)<12.5||Math.hypot(x-L.SHRINE.x,z-L.SHRINE.z)<4.5||Math.hypot(x-L.QUIET.x,z-L.QUIET.z)<16)continue;if(L.noise(x*.2,z*.2)<.35)continue;
     dummy.position.set(x,h-.02,z);dummy.rotation.set(0,L.hash(i,63)*6,0);const s=.8+L.hash(i,64)*.9;dummy.scale.set(s*1.5,s,s*1.5);dummy.updateMatrix();m.setMatrixAt(k,dummy.matrix);spots.push(x,z);const f=L.hash(i,65);if(f>.985)colour.setRGB(.95,.88,.5);else colour.setRGB(.24+f*.2,.34+f*.12,.08+f*.05);m.setColorAt(k++,colour);}
   m.count=k;m.userData.all=k;m.receiveShadow=true;m.name='Valley grass';m.frustumCulled=false;scene.add(m);return m;})();

  let wearAt=0,built='',whole=null;const near=(x,z,e)=>Math.abs(e[0]-x)>12||Math.abs(e[1]-z)>12?99:window.ValleyWalls.toSegment(x,z,e.slice(0,2),e.slice(2));
  function mow(sim){const all=[...sim.state.buildings.filter(b=>b.kind!=='bridge'),...sim.state.farms],key=all.map(b=>b.id).join();if(key===built)return;built=key;const A=tufts.instanceMatrix.array;whole??=A.slice();const K=window.ValleyWorks.KINDS;
   for(let i=0;i<spots.length/2;i++){const x=spots[i*2],z=spots[i*2+1],gone=all.some(b=>b.kind==='farm'?Math.abs(b.x-x)<4.8&&Math.abs(b.z-z)<3.9:b.ends?near(x,z,b.ends)<.65:Math.hypot(b.x-x,b.z-z)<(K[b.kind].foot||1)*.95);for(let k=0;k<11;k++)A[i*16+k]=gone?0:whole[i*16+k];}tufts.instanceMatrix.needsUpdate=true;}
  function update(sim,t,dt,focus,distance,{gloom=0,speed=1}={}){
   time.value=t;light.flash=Math.max(0,light.flash-dt*3.2);light.gloom+=(gloom-light.gloom)*Math.min(1,dt*.8);shine(sim.hour(),focus,distance,light.gloom);sky.position.copy(focus);
   for(let i=0;i<MARKS;i++){const m=marks[i];if(!m)continue;m.age+=dt;const a=m.age/m.life,v=U.uMarkT.value[i];if(a>=1){marks[i]=null;v.x=0;continue;}v.y=a;v.z=m.kind===4?m.strength*Math.sin(Math.min(1,a*4)*1.57)*(1-Math.max(0,a-.6)/.4):m.strength*Math.min(1,(1-a)*4);}
   if(t>wearAt){wearAt=t+.7;for(let i=0;i<sim.wear.length;i++){wearData[i*4]=sim.wear[i];wearData[i*4+1]=sim.paved[i]*255;}wearTex.needsUpdate=true;}
   const R=sim.state.rival,asleep=R.asleep>sim.state.t,q=U.uQuiet.value;q.z+=(10+R.power*.14+sim.quiet().length*.35-q.z)*Math.min(1,dt*.4);q.w+=((asleep?.25:1)-q.w)*Math.min(1,dt*.5);
   for(let i=0;i<4;i++){const m=sim.state.mists[i],v=U.uMist.value[i];if(m)v.set(m.x,m.z,m.r,Math.min(1,v.w+dt*.3));else v.w=Math.max(0,v.w-dt*.8);}
   U.uWet.value+=((sim.state.weather.kind==='grey'?.5:0)-U.uWet.value)*Math.min(1,dt*.3);plant(sim,dt);mow(sim);tufts.visible=distance<(mobile?40:70);tufts.count=Math.floor(tufts.userData.all*clamp(1.35-distance/(mobile?42:62),.25,1));
  }
  return {update,ready,ground,mark,cursor:U.uCursor.value,cursorColour:U.uCursorC.value,light,sun,hemi,time,height:(x,z)=>L.height(x,z),flash:n=>{light.flash=Math.max(light.flash,n);},quietRadius:()=>U.uQuiet.value.z};
 };
})(window);
