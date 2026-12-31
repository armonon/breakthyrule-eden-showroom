'use strict';
// The One World as a picture (one-world.html): the land without an edge, everything built on it, trees, light, seasons, and
// the people in the streets. It is given squares of the world as the server sends them (one-world-sim.js region()) and a
// moment (in beats of ten seconds), and draws that moment: every wall knows when it was begun and when it was finished, so
// houses rise by themselves and the whole history can be run through by moving one number.
//
// Its light, ground, walls, trees, grass and people are those of Thy Valley (one-world-skins.js), made to go on for ever.
//
//   const v=createOneWorldView(THREE,{renderer,scene,seed,mobile,skins});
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
 window.createOneWorldView=function(T,{renderer,scene,seed,mobile=false,skins}){
  const land=S.land(seed),U={uBeat:{value:0},uTime:{value:0},uNight:{value:0},uSnow:{value:0},uAutumn:{value:0},uSpring:{value:0},uPave:{value:NEVER},uSkyC:{value:new T.Color()},uSunD:{value:new T.Vector3(0,1,0)},uSunC:{value:new T.Color()},uLow:{value:new T.Color()},uSkin:{value:skins.array},uAvg:{value:skins.avg},...Object.fromEntries(Object.entries(skins.ground).map(([k,t])=>['u'+k[0].toUpperCase()+k.slice(1),{value:t}]))};
  const HASH='float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n',
   // grain that catches the light: the darker parts of a skin lie deeper
   RELIEF=k=>`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);float hx=dFdx(owDeep),hy=dFdy(owDeep);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(hx*r1+hy*r2);normal=normalize(abs(dt)*normal-g*${k});}`;
  let made=0;const bind=(m,edit)=>{const key='one-world-'+made++;m.customProgramCacheKey=()=>key;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);edit(s);};return m;};

  // ------------------------------------------------------------------ the land as drawn: 4 m squares, each two triangles
  const hs=new Map(),gridH=(i,j)=>{const k=i*1048583+j;let h=hs.get(k);if(h===undefined){if(hs.size>240000)hs.clear();h=land.height(i*4,j*4);hs.set(k,h);}return h;};
  function ground(x,z){const u=x/4,v=z/4,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,h00=gridH(i,j),h11=gridH(i+1,j+1);if(a>b){const h10=gridH(i+1,j);return h00+(h10-h00)*a+(h11-h10)*b;}const h01=gridH(i,j+1);return h00+(h01-h00)*b+(h11-h01)*a;}
  const landMat=bind(new T.MeshLambertMaterial(),s=>{
   s.vertexShader='attribute vec4 aW;varying vec3 vP,vNo;varying vec4 vKind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;vNo=normal;vKind=aW;');
   s.fragmentShader='varying vec3 vP,vNo;varying vec4 vKind;uniform float uSnow,uAutumn,uSpring,uTime,uNight;uniform sampler2D uTurf,uDry,uDirt,uCliff,uPebble;float owDeep=0.;\n'+HASH+`float fb(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3-3.)*.15;}
    vec3 two(sampler2D t,vec2 u){${mobile?'return texture2D(t,u).rgb;':'return texture2D(t,u).rgb*.62+texture2D(t,u.yx*.31+.37).rgb*.38;'}}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {vec2 q=vP.xz;float D=length(cameraPosition-vP),near=exp(-D*.012),mid=fb(q*.17+11.),big=fb(q*.031),a=vn(q*.09);vec3 N=normalize(vNo);
     vec3 turf=two(uTurf,q*.115)*vec3(1.22,1.56,.9)+vec3(.006,.01,.002),dry=two(uDry,q*.14)*vec3(.68,.8,.5),dirt=texture2D(uDirt,q*.17).rgb*vec3(.98,.86,.7);
     vec3 c=mix(turf,dry,min(.8,smoothstep(.42,.72,big*.6+mid*.5)*.5+vKind.x*.5));c*=.84+.34*mid;c=mix(c,c*vec3(1.12,1.06,.72),smoothstep(.55,.8,vn(q*.021-20.))*.5);
     c=mix(c,mix(c*.6,dirt*.5,.3),vKind.y*.85);
     float bare=vKind.w>.5?0.:vKind.w*2.;c=mix(c,dirt,bare*(.55+.4*mid));
     vec3 cliff=mix(texture2D(uCliff,vP.xy*.07).rgb,texture2D(uCliff,vP.zy*.07).rgb,step(abs(N.z),abs(N.x)))*.62*(.75+.4*vn(vec2(vP.y*.5,q.x*.1)));float rock=smoothstep(.25,.6,vKind.z+(mid-.5)*.3);c=mix(c,cliff,rock);
     float green=(1.-rock)*(1.-bare)*smoothstep(.8,1.5,vP.y);
     float shore=1.-smoothstep(.5,1.5,vP.y+(mid-.5)*.9),wet=1.-smoothstep(.0,.55,vP.y+(mid-.5)*.4);c=mix(c,mix(dirt*vec3(1.25,1.2,1.05)+.03,texture2D(uPebble,q*.16).rgb*.78,wet),shore);
     owDeep=dot(c,vec3(.33))*near;
     c=mix(c,c*vec3(1.42,1.02,.62),green*uAutumn*(.45+.5*a));
     float fl=step(.93,h21(floor(q*5.5)))*near*green*uSpring*smoothstep(.5,.75,vn(q*.11+31.));c=mix(c,mix(vec3(.93,.86,.5),vec3(.85,.7,.86),step(.5,h21(floor(q*5.5)+7.))),fl*.8);
     float sn=max(uSnow*smoothstep(.25,.75,vn(q*.06+9.)*.7+N.y*.5+vP.y*.004)*smoothstep(.3,1.2,vP.y)*.92,smoothstep(.5,1.,vKind.w));c=mix(c,vec3(.82,.87,.93)*(.92+.16*mid),sn);
     c*=1.-.26*(1.-uNight)*smoothstep(.45,.75,fb(q*.0052+vec2(uTime*.006,uTime*.003)));
     float dp=max(0.,-vP.y);c=mix(c,vec3(.03,.13,.115),1.-exp(-dp*1.1));c=mix(c,vec3(.005,.04,.047),1.-exp(-dp*.55));
     float sh=smoothstep(.5,.0,abs(vP.y-.02+.12*sin(uTime*.7+vP.x*.12+a*6.)));c+=.12*sh*step(vP.y,.35)*smoothstep(.45,.75,vn(q*1.3+uTime*.1));diffuseColor.rgb=max(c,0.);}`).replace('#include <normal_fragment_maps>',RELIEF('.55'));
  });
  const tiles=new Map(),index=(()=>{const a=[],w=N+1;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const p=j*w+i,q=p+1,r=p+w,t=r+1;a.push(p,r,t,p,t,q);}
   // a skirt hangs from the edges, so that a fine square beside a coarse one shows no gap
   const edge=[];for(let i=0;i<=N;i++)edge.push(i);for(let j=1;j<=N;j++)edge.push(j*w+N);for(let i=N-1;i>=0;i--)edge.push(N*w+i);for(let j=N-1;j>=0;j--)edge.push(j*w);const base=w*w;for(let k=0;k<edge.length-1;k++){const p=edge[k],q=edge[k+1];a.push(p,q,base+k,q,base+k+1,base+k);}index0=edge;return new T.BufferAttribute(new Uint16Array(a),1);})();
  var index0;
  // of every corner: how dry, how wooded, how rocky, and bare earth (to .5) or snow that never melts (from .5)
  function makeTile(x0,z0,size){const w=N+1,s=size/N,n=w*w+index0.length,P=new Float32Array(n*3),Q=new Float32Array(n*3),C=new Float32Array(n*4),H=new Float32Array((w+2)*(w+2));const fine=s===4;
   for(let j=-1;j<=w;j++)for(let i=-1;i<=w;i++)H[(j+1)*(w+2)+i+1]=fine?gridH(Math.round(x0/4)+i,Math.round(z0/4)+j):land.height(x0+i*s,z0+j*s);
   let lo=1e9,hi=-1e9;for(let j=0;j<w;j++)for(let i=0;i<w;i++){const k=j*w+i,q=(j+1)*(w+2)+i+1,h=H[q],nx=(H[q-1]-H[q+1])/(2*s),nz=(H[q-w-2]-H[q+w+2])/(2*s),l=1/Math.hypot(nx,1,nz),x=x0+i*s,z=z0+j*s,sl=Math.hypot(nx,nz);
    P[k*3]=x;P[k*3+1]=h;P[k*3+2]=z;Q[k*3]=nx*l;Q[k*3+1]=l;Q[k*3+2]=nz*l;lo=Math.min(lo,h);hi=Math.max(hi,h);
    const high=smooth(52,68,h+land.noise(x/16,z/16)*10)*smooth(1.3,.6,sl);C[k*4]=smooth(.35,.75,land.noise(x/70+9,z/70));C[k*4+1]=h>1?land.wood(x,z):0;C[k*4+2]=smooth(.36,.75,sl+Math.max(0,h-38)*.012);C[k*4+3]=high>.02?.5+high*.5:smooth(.2,.42,sl)*.49;}
   for(let e=0;e<index0.length;e++){const a=index0[e]*3,b=(w*w+e)*3;for(let q=0;q<3;q++){P[b+q]=P[a+q]-(q===1?s*1.6:0);Q[b+q]=Q[a+q];}for(let q=0;q<4;q++)C[(w*w+e)*4+q]=C[index0[e]*4+q];}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(Q,3));g.setAttribute('aW',new T.BufferAttribute(C,4));g.setIndex(index);g.boundingSphere=new T.Sphere(new T.Vector3(x0+size/2,(lo+hi)/2,z0+size/2),Math.hypot(size*.71,(hi-lo)/2+s*2));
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
   fragmentShader:`varying vec3 vP;uniform float uTime,uFogD,uDay;uniform vec3 uSkyC,uLow,uSunD,uSunC,uFogC;${HASH}
    vec2 wave(vec2 p){return vec2(vn(p+vec2(uTime*.35,0.))-vn(p+vec2(.7,-uTime*.3)),vn(p+vec2(0.,uTime*.31))-vn(p+vec2(-uTime*.27,.7)));}
    void main(){vec3 V=cameraPosition-vP;float D=length(V);V/=D;vec2 w=wave(vP.xz*.32)*.5+wave(vP.xz*1.1+4.)*.5;w*=.22*exp(-D*.0022)+.02;vec3 n=normalize(vec3(w.x,1.,w.y));
     float f=.03+.97*pow(1.-max(0.,dot(n,V)),5.);vec3 R=reflect(-V,n),sky=mix(uLow,uSkyC,clamp(.12+R.y*.55,0.,.55))*(.5+.5*uDay)*vec3(.86,.95,.97);
     vec3 H=normalize(uSunD+V);float s=pow(max(dot(n,H),0.),260.)*2.2+pow(max(dot(n,H),0.),34.)*.07;f=clamp(f*1.25+.08,0.,.88);vec3 c=mix(vec3(.012,.082,.088)*(.16+.84*uDay),sky,f)+uSunC*s;float a=mix(.5,.97,f)+min(s,.4);c=mix(uFogC,c,exp(-D*D*uFogD*uFogD));gl_FragColor=vec4(c,clamp(a,0.,1.));
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`}));
  water.frustumCulled=false;water.renderOrder=3;scene.add(water);
  const sky=new T.Mesh(new T.SphereGeometry(1,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,uniforms:{...U,uFogC:{value:fogC}},vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position*100.,1.);gl_Position=p.xyww;}',
   fragmentShader:`varying vec3 vD;uniform vec3 uLow,uSkyC,uSunD,uSunC;uniform float uNight,uTime;${HASH}
    void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 c=mix(uLow,uSkyC,pow(y,.55));float s=max(dot(d,uSunD),0.),day=1.-step(.5,uNight);c+=uSunC*(pow(s,900.)*8.+pow(s,9.)*.22)*day;
     vec2 p=d.xz/(d.y+.22);float cl=vn(p*1.6+uTime*.006)*.55+vn(p*3.7-uTime*.009)*.3+vn(p*8.)*.15;c=mix(c,mix(uLow*1.25,vec3(1.)*dot(uLow,vec3(.4)),.4),smoothstep(.5,.85,cl)*smoothstep(.02,.25,d.y)*.6);
     vec2 q=floor(d.xz/(d.y+.4)*130.);float st=step(.9965,h21(q))*smoothstep(.05,.3,d.y);c+=vec3(.9,.95,1.)*st*uNight*(.6+.4*sin(uTime*2.+h21(q+3.)*40.));
     c+=(vec3(.9,.93,1.)*smoothstep(.9993,.9996,s)*1.6+vec3(.3,.36,.5)*pow(s,60.)*.35)*uNight*(1.-day);gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`}));
  sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  const sun=new T.DirectionalLight(0xffffff,3),hemi=new T.HemisphereLight(0xffffff,0x4a4a33,1);sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.25;scene.add(sun,sun.target,hemi);
  // hour, sky above, sky low down, sunlight, strength, light from the sky, from the ground, strength, exposure (Thy Valley's day)
  const HOURS=[[0,'#0a1430','#1b2a48','#a9c0f0',1.05,'#6480ba','#26323e',1,1.14],[4.6,'#14224a','#3a4670','#a9bdf0',.85,'#5a72aa','#222c3a',.95,1.1],[6,'#4d6fa6','#f0a878','#ffb27a',1.7,'#a9b6d8','#4c4438',1.05,1.02],[8,'#4f8fd0','#cfe0ea','#ffe2b8',3.1,'#bcd4ee','#5a5d3c',1.15,1],[13,'#3f86cf','#c9e0ee','#fff3dc',3.5,'#c6dcf2','#66683f',1.2,1],[17,'#4a84c2','#e9d9bd','#ffdba0',3.1,'#c2d0e4','#62573a',1.1,1],[19,'#43558f','#f2895a','#ffa066',2.1,'#dcb9b4','#6a5244',1.15,1.1],[20.5,'#1a2552','#5a4a72','#b4c2f2',1,'#8b99cc','#3a3d4c',1.1,1.16],[24,'#0a1430','#1b2a48','#a9c0f0',1.05,'#6480ba','#26323e',1,1.14]].map(k=>k.map(v=>typeof v==='string'?new T.Color(v):v));
  const light={hour:12,up:1,night:0};
  let held=null;// {day:0..1, year:0..1} holds the light still, for pictures and tests
  function shine(beat,target,dist){// a day of 24 minutes, of which about 7 are dark
   const q=held?.day??((beat%144)+144)%144/144,hour=q<.72?6+q/.72*14:(20+(q-.72)/.28*10)%24;light.hour=hour;const a=(hour-6)/14,day=a>=0&&a<=1,elev=day?Math.sin(a*Math.PI)*.93:-Math.sin(((hour<6?hour+24:hour)-20)/10*Math.PI)*.6;
   let k=0;while(k<HOURS.length-2&&hour>=HOURS[k+1][0])k++;const A=HOURS[k],B=HOURS[k+1],t=clamp((hour-A[0])/(B[0]-A[0])),n=i=>mix(A[i],B[i],t);U.uSkyC.value.lerpColors(A[1],B[1],t);U.uLow.value.lerpColors(A[2],B[2],t);fogC.copy(U.uLow.value).lerp(U.uSkyC.value,.18);sun.color.lerpColors(A[3],B[3],t);hemi.color.lerpColors(A[5],B[5],t);hemi.groundColor.lerpColors(A[6],B[6],t);renderer.toneMappingExposure=n(8);
   const up=hour>5.4&&hour<19.8,past=(hour+24-19.8)%24,u=up?(hour-5.4)/14.4:past/9.6,turn=up?clamp(Math.min(hour-5.4,19.8-hour)*1.6):clamp(Math.min(past,9.6-past)*1.6),lit=clamp(Math.min(hour-5,20-hour)/1.6);sun.intensity=n(4)*(.45+.55*turn);hemi.intensity=n(7)*(1.25+(1-lit)*.75);
   U.uSunD.value.set(Math.cos(u*Math.PI)*.86,Math.max(.16,Math.sin(u*Math.PI)*(up?.95:.8)),.46).normalize();U.uSunC.value.copy(sun.color).multiplyScalar(up?turn:.4);light.night=U.uNight.value=smooth(.9,.2,lit);light.up=elev;water.material.uniforms.uDay.value=lit;
   const yr=held?.year??((beat%8640)+8640)%8640/8640;U.uSpring.value=smooth(.25,.12,Math.abs(yr-.12));U.uAutumn.value=smooth(.17,.08,Math.abs(yr-.62));U.uSnow.value=smooth(.13,.09,Math.abs(yr-.88));
   const R=clamp(dist*1.25,42,mobile?330:560),cam=sun.shadow.camera;if(Math.abs(cam.right-R)>R*.12){cam.left=cam.bottom=-R;cam.right=cam.top=R;cam.near=1;cam.far=R*5;cam.updateProjectionMatrix();sun.shadow.normalBias=clamp(R/420,.08,1.2);}
   const px=cam.right*2/sun.shadow.mapSize.x*8,tx=Math.round(target.x/px)*px,tz=Math.round(target.z/px)*px;sun.target.position.set(tx,target.y,tz);sun.position.copy(U.uSunD.value).multiplyScalar(cam.right*2.4).add(sun.target.position);
   scene.fog.density=water.material.uniforms.uFogD.value=clamp(.55/(dist*1.6+520),.00012,.0011);}

  // ------------------------------------------------------------------ the ten solids, and everything made of them
  const solid=(()=>{const base=(g,round=0,y=.5)=>{g=g.index?g.toNonIndexed():g;g.translate(0,y,0);const n=g.attributes.position.count;g.setAttribute('aRound',new T.BufferAttribute(new Float32Array(n).fill(round),1));g.deleteAttribute('uv');return g;},seg=mobile?12:22;
   const pyr=new T.ConeGeometry(Math.SQRT1_2,1,4).toNonIndexed();pyr.rotateY(Math.PI/4);pyr.computeVertexNormals();
   const flat=(shape)=>{const g=new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,curveSegments:10});g.translate(0,0,-.5);return base(g,0,0);},tri=new T.Shape();tri.moveTo(-.5,0);tri.lineTo(.5,0);tri.lineTo(0,1);tri.closePath();
   const arch=new T.Shape();arch.moveTo(-.5,0);arch.lineTo(-.5,.55);arch.absellipse(0,.55,.5,.45,Math.PI,0,true);arch.lineTo(.5,0);arch.lineTo(.32,0);arch.lineTo(.32,.55);arch.absellipse(0,.55,.32,.29,0,Math.PI,false);arch.lineTo(-.32,0);arch.closePath();
   const hex=new T.CylinderGeometry(.5,.5,1,6).toNonIndexed();hex.computeVertexNormals();const ring=new T.TorusGeometry(.42,.08,6,seg*2);
   return [base(new T.BoxGeometry(1,1,1)),base(new T.CylinderGeometry(.5,.5,1,seg),1),base(new T.ConeGeometry(.5,1,seg),1),base(pyr),flat(tri),base(new T.SphereGeometry(.5,seg,mobile?5:8,0,6.2832,0,Math.PI/2).scale(1,2,1),1,0),base(new T.SphereGeometry(.5,seg,mobile?7:12),1),base(ring,1),flat(arch),base(hex)];})();
  const PLACE=`attribute vec4 iA,iB,iC,iT,iE;attribute float aRound;uniform float uBeat,uTime;varying vec3 vL,vNl,vB;varying vec4 vC,vS;varying float vTall,vK;
   float owH(float n){return fract(sin(n*12.9898)*43758.5453);}
   void place(vec3 p,vec3 n,out vec3 P,out vec3 M){float k=clamp((uBeat-iT.x)/max(1.,iT.y-iT.x),0.,1.),gone=max(step(iT.z,uBeat),step(uBeat,iT.x));vec3 q,m;float lie=step(.5,iE.w),H=lie>.5?iB.x:iB.y;
    if(lie>.5){q=vec3((.5-p.y)*iB.y,(p.x+.5)*iB.x,p.z*iB.z);m=vec3(-n.y/iB.y,n.x/iB.x,n.z/iB.z);}else{q=p*iB.xyz;m=n/iB.xyz;}
    float top=k*iT.w*1.03;if(iE.z>.5)top*=iE.z>1.5?.3+.45*owH(iE.y+iE.x):.6+.4*owH(iE.y+iE.x);float s=k>=1.&&iE.z<.5?1.:clamp((top-iE.x)/H,0.,1.);if(iE.x<0.)s=1.;q.y*=s;if(s<=0.)gone=1.;
    vL=q;vNl=normalize(m);float c=cos(iA.w),d=sin(iA.w);P=vec3(q.x*c+q.z*d,q.y,-q.x*d+q.z*c)+iA.xyz;P=mix(P,vec3(iA.x,-500.,iA.z),gone);M=normalize(vec3(m.x*c+m.z*d,m.y,-m.x*d+m.z*c));
    if(lie>.5)vL=vec3(q.x,q.y,q.z);vC=iC;vS=vec4(iB.w,iE.yz,aRound*(1.-lie));vTall=iE.x+q.y;vB=iB.xyz*.5;vK=k;if(iE.w<-.5)vK=-1.;}\n`;
  // A building out of a page (one-world-pages.json) is one mesh of its own, true to its sizes, and rises by courses like the rest.
  // It keeps its own colours: aM is colour and material for every corner.
  const PLACE_PAGE=`attribute vec4 iA,iT,iE,aM;uniform float uBeat,uTime;varying vec3 vL,vNl,vB;varying vec4 vC,vS;varying float vTall,vK;
   void place(vec3 p,vec3 n,out vec3 P,out vec3 M){float k=clamp((uBeat-iT.x)/max(1.,iT.y-iT.x),0.,1.),gone=max(step(iT.z,uBeat),step(uBeat,iT.x));vec3 q=p;float top=k*iT.w*1.03;if(iE.z>.5)top*=.62;q.y=min(q.y,top);
    vL=q;vNl=n;float c=cos(iA.w),d=sin(iA.w);P=vec3(q.x*c+q.z*d,q.y,-q.x*d+q.z*c)+iA.xyz;P=mix(P,vec3(iA.x,-500.,iA.z),gone);M=vec3(n.x*c+n.z*d,n.y,-n.x*d+n.z*c);vC=aM;vS=vec4(0.,iE.yz,0.);vTall=q.y;vB=vec3(0.);vK=k;}\n`;
  // (seen, what is not built yet is left out, so that you look into the open walls; its shadow is simply lower)
  const PLACE_OPEN=PLACE_PAGE.replace('q.y=min(q.y,top);','').replace('vS=vec4(0.,','vS=vec4(k<1.||iE.z>.5?-max(top,.01):0.,');
  const builtOf=(PLACE,side=T.FrontSide)=>bind(new T.MeshLambertMaterial({side}),s=>{
   s.vertexShader=PLACE+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 owP,objectNormal;place(position,normal,owP,objectNormal);').replace('#include <begin_vertex>','vec3 transformed=owP;vW=owP;').replace('void main() {','varying vec3 vW;void main() {');
   s.fragmentShader=`varying vec3 vL,vNl,vB,vW;varying vec4 vC,vS;varying float vTall,vK;uniform float uNight,uSnow,uBeat;uniform vec3 uSkyC,uLow,uSunD,uSunC,uAvg[8];uniform highp sampler2DArray uSkin;vec3 owGlow;float owDeep=0.;\n${HASH}
    float edge(float x,float a,float w){float f=max(fwidth(x),1e-4);return smoothstep(a+w*.5+f,a+w*.5-f,abs(x));}
    float boxed(vec2 p,vec2 h,vec2 fw){vec2 a=smoothstep(h+fw,h-fw,abs(p));return a.x*a.y;}
    // the grain of a skin, about 1 on average: the building keeps its own colour
    vec3 skin(int k,vec2 uv){return min(texture(uSkin,vec3(uv,float(k))).rgb/uAvg[k],vec3(2.2));}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    if(vS.x<0.&&vTall>-vS.x)discard;
    {vec3 col=pow(vC.rgb,vec3(1.7));col=mix(vec3(dot(col,vec3(.3,.55,.15))),col,.84);float mt=floor(vC.a+.5),seed=vS.y,st=vS.z,ny=abs(vNl.y);owGlow=vec3(0.);bool side=ny<.6,rnd=vS.w>.5,ax=abs(vNl.x)>abs(vNl.z);
     float D=length(cameraPosition-vW),fine=exp(-D*.014),ang=atan(vL.z,vL.x);
     float u=rnd?ang*max(1.,length(vL.xz)):(ax?vL.z:vL.x),v=vTall,n1=vn(vec2(u,v)*1.7+seed),n2=vn(vec2(u*.35,v*.3)+seed*1.3);col*=.88+.24*n2;
     if(!side)u=vL.x;// along a slope, and down it
     bool pitched=ny>.12&&ny<.97&&vTall>1.2;float ru=rnd?ang*max(1.,vB.x*.75):(ax?vL.z:vL.x),rv=-vTall/max(.25,length(vNl.xz));
     vec2 w=side?vec2(u,v):vL.xz;vec3 k=vec3(1.);float old=step(mt,1.5),base=step(vTall-vL.y,.12);
     if(mt<.5){if(pitched&&vB.y>.2){bool straw=vC.g>vC.r*.62&&vC.b<vC.g*.82&&vC.r>vC.b*1.35||vTall<9.&&vB.y<4.&&fract(seed*.5173)<.3;if(straw){k=skin(4,vec2(ru,rv)/1.7);col=mix(col,vec3(.4,.27,.105),.45);}else{k=skin(5,vec2(ru,rv)/2.1);col*=vec3(.96,.93,.86);}}else k=skin(3,w/1.4);}
     else if(mt<1.5)k=skin(2,w/2.4);
     else if(mt<2.5)k=vS.x>.05||vB.x+vB.y+vB.z>4.?skin(1,w/2.2):skin(0,w/1.7);
     else if(mt<3.5)k=pitched?skin(5,vec2(ru,rv)/2.1):skin(6,w/1.25);
     else if(mt<4.5){k=vec3(.82+.2*n1*fine+.12*edge(fract(u*1.1)-.5,0.,.12)*fine);}
     else if(mt<5.5){vec3 V=normalize(cameraPosition-vW);float f=.2+.8*pow(1.-abs(dot(V,normalize(vNl))),3.);vec3 g=mix(col*.32,mix(uLow,uSkyC,.45)*(.8-.6*uNight)+uSunC*.05,clamp(f+.2*n2,0.,1.));float bar=max(edge(fract(u*.55)-.5,0.,.05),edge(fract(w.y*.36)-.5,0.,.05));col=mix(g,vec3(.1),bar*fine*.8);}
     else if(mt<6.5)k=mix(vec3(1.),skin(0,w/3.1),.4)*(1.-.2*fine*max(edge(fract(u*.33)-.5,0.,.02),edge(fract(w.y*.36)-.5,0.,.03)));
     else if(mt<7.5)k=vec3(.55+.6*vn(vec2(u,w.y)*3.1+seed)+.45*h21(floor(vec2(u,w.y)*7.)));
     else if(mt<8.5){owGlow=pow(vC.rgb,vec3(1.75))*(.25+1.7*uNight)*(vK<1.?.2:1.);}
     else if(mt<9.5)k=skin(4,vec2(ax?vL.z:vL.x,rv)/1.7);
     else{float r=h21(floor(vL.xz*.6)+floor(vTall*.35)+seed);owGlow=step(st,.5)*step(.999,vK)*step(.4,r)*uNight*mix(vec3(1.,.55,.2),vec3(1.,.78,.46),r)*1.1;}
     // a footing of rubble under walls of timber and clay
     float foot=side&&vS.x>.05?old*base*smoothstep(.5,.44,vTall):0.;if(foot>0.){col=mix(col,vec3(.32,.29,.25),foot);k=mix(k,skin(1,w/2.2),foot);}
     col*=k;owDeep=dot(k,vec3(.33))*.05*fine;
     // windows: one for every bay of every floor, small in old walls and wide in new ones, lit after dark until people sleep;
     // a door at the front; and the frame of the house, where it is timber and clay
     if(side&&vS.x>.05&&vK>.0){float kind=fract(seed*.6180),cw=mix(1.9,3.1,fract(vS.x*9.7));if(mt<3.5)cw=max(cw,2.2);vec2 cs=vec2(cw,2.85),cell=vec2(u/cw+.5,v/2.85),id=floor(cell),fr=fract(cell),p=(fr-vec2(.5,.55))*cs,h=vec2(mix(.24,.8,vS.x)*cw,mix(.34,.72,vS.x)*2.85)*.5;
      h=mt<1.5?min(h,vec2(.42,.5)):mt<3.5?min(h,vec2(.62,.8)):min(h,vec2(cw*.42,1.05));if(mt>3.5){if(vS.x>.62&&kind<.35)h=vec2(cw,.7);else if(vS.x>.45&&kind>.85)h=vec2(.6,1.6);}
      vec2 fw=fwidth(vec2(u,v));float blur=clamp(max(fw.x,fw.y)*1.1-.3,0.,1.),r=h21(id+seed*.37),half_=rnd?99.:(ax?vB.z:vB.x),ends=half_-abs(u);
      float du=base>.5?(rnd?(ang-1.5708)*vB.x:(vNl.z>.5&&!ax?vL.x:99.)):99.,brace=mt>.5&&mt<1.5&&fract(seed*.377)<.75&&h21(id+seed*1.7)>.72?1.:0.,hole=1.-max(brace,max(step(abs(du),1.25)*step(id.y,.5),step(ends,h.x-p.x*sign(u)+.1)*step(half_,90.)*step(ends,h.x+.3)));
      if(mt<1.5&&vB.y<7.){// posts, rails and braces
       float post=max(smoothstep(.2,.2-fw.x-.01,ends),mt>.5?smoothstep(.075+fw.x,.075-fw.x,min(fr.x,1.-fr.x)*cw)*step(.6,abs(du)):0.),rail=smoothstep(.09+fw.y,.09-fw.y,abs(v-max(1.,floor(v/2.85+.5))*2.85)),x=mt>.5?brace*smoothstep(.07+fw.x,.07-fw.x,abs(abs(p.x)-(p.y+1.4)*cw*.17)):0.;float fm=max(max(post,rail),x)*(1.-foot)*(1.-blur*.6);vec3 oak=vec3(.17,.093,.045)*skin(3,vec2(u,v)/1.1);col=mix(col,oak,fm);owDeep+=fm*.05*fine;}
      float pane=mix(boxed(p,h,fw),min(1.,h.x*h.y*4./(cs.x*cs.y)),blur)*hole,rim=(boxed(p,h+.1,fw)-boxed(p,h,fw))*(1.-blur)*hole,sill=boxed(p+vec2(0.,h.y+.13),vec2(h.x+.18,.05),fw)*(1.-blur)*hole;
      col=mix(col,mt<1.5?vec3(.3,.19,.1):col*.45+.2,max(rim,sill)*.85);
      if(mt<1.5&&fract(seed*.731)<.55){float sh=boxed(vec2(abs(p.x)-h.x*1.5-.13,p.y),vec2(h.x*.5,h.y+.05),fw)*(1.-blur)*hole;vec3 sc=fract(seed*.293)<.33?vec3(.09,.17,.13):fract(seed*.293)<.66?vec3(.24,.07,.04):vec3(.1,.15,.22);col=mix(col,sc*(.75+.5*step(.5,fract(p.y*7.))),sh*.95);}
      float on=step(.42,r)*step(st,.5)*step(.999,vK)*uNight;on=mix(on,.55*uNight*step(st,.5)*step(.999,vK),blur);
      vec3 V=normalize(cameraPosition-vW);float f=pow(1.-abs(dot(V,normalize(vNl))),3.);vec3 glass=mix(vec3(.05,.046,.042),mix(uLow,uSkyC,.4)*(.5-.42*uNight),(mt<3.5?.1:.24)+.2*h21(id+seed*.11+2.)+.5*f);
      float bars=mt<3.5?max(smoothstep(.035+fw.x,.035-fw.x,abs(p.x)),smoothstep(.035+fw.y,.035-fw.y,abs(p.y+.02)))*(1.-blur):max(smoothstep(.04+fw.x,.04-fw.x,abs(abs(p.x)-h.x*.33)),0.)*(1.-blur)*.7;
      col=mix(col,mix(glass,mt<1.5?vec3(.22,.14,.075):vec3(.16),bars),pane*.95);owGlow+=pane*on*(1.-bars)*mix(vec3(1.,.55,.2),vec3(1.,.78,.46),h21(id+seed+4.))*(1.1+.7*r);
      if(abs(du)<1.2&&vTall<2.6){vec2 q=vec2(du,v-1.08),e=vec2(.5,1.02);float dr=boxed(q,e,fw)*(1.-blur),jm=boxed(q,e+.13,fw)*(1.-blur);col=mix(col,mt<1.5?vec3(.28,.17,.085):vec3(.4,.36,.3),jm);vec3 leaf=vec3(.1,.06,.032)*skin(3,vec2(du,v)/.8);col=mix(col,leaf,dr);owGlow+=boxed(q-vec2(0.,.55),vec2(.26,.24),fw)*dr*uNight*step(st,.5)*step(.999,vK)*vec3(1.,.55,.2);}}
     if(st>.5&&st<1.5){col=mix(col,vec3(dot(col,vec3(.33)))*vec3(.8,.85,.66),.6);col=mix(col,vec3(.16,.24,.09),.65*smoothstep(.45,.75,n2+.25*n1));}
     if(st>1.5)col=mix(col,vec3(.035),.86);
     col*=mix(.66,1.,smoothstep(-.3,1.8,vTall));
     float sn=uSnow*smoothstep(.45,.8,vNl.y)*step(.5,abs(mt-8.));col=mix(col,vec3(.88,.92,.96),sn*(.75+.25*n1));
     diffuseColor.rgb=col;}`).replace('#include <normal_fragment_maps>',RELIEF('1.')).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=owGlow;');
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
   s.fragmentShader='varying vec4 vK;varying vec2 vU;varying vec3 vP;uniform float uBeat,uNight,uSnow,uAutumn,uPave,uTime;uniform sampler2D uRoad,uDirt,uTurf;vec3 owGlow;float owDeep=0.;\n'+HASH+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {float k=vK.x,D=length(cameraPosition-vP),fine=exp(-D*.02);owGlow=vec3(0.);vec3 dirt=texture2D(uDirt,vP.xz*.17).rgb*vec3(.98,.86,.7);vec3 c;float a=1.,n=vn(vP.xz*1.2),m=vn(vP.xz*.21+vK.z),e=1.-abs(vU.x),young=clamp((uBeat-vK.y)/40.,0.,1.);
     float pave=smoothstep(uPave,uPave+900.,uBeat)*step(vK.y+260.,uBeat);
     if(k<.5||k>4.5&&k<5.5){vec3 st=texture2D(uRoad,vP.xz*.22).rgb*(k<.5?1.05:.92)*(.86+.28*m);st=mix(st,vec3(dot(st,vec3(.33)))*vec3(1.04,1.,.93),.35);c=mix(dirt,st,pave*(k<.5?1.:.8));a=smoothstep(0.,mix(.4,.16,pave),e+(n-.5)*mix(.35,.14,pave));if(k>4.5)a*=.9;else c*=mix(1.,.72+.32*smoothstep(.08,.26,e),pave);}
     else if(k<1.5){c=dirt*(.85+.3*n);a=smoothstep(.05,.5,e+(n-.5)*.4)*(.35+.6*max(smoothstep(.3,.12,abs(abs(vU.x)-.42)),.35));}
     else if(k<2.5){float row=sin(vU.y*3.6)*.5+.5,yr=mod(uBeat,8640.)/8640.;float grow=smoothstep(.02,.35,yr)*(1.-smoothstep(.68,.74,yr));vec3 soil=dirt*.62*(.85+.3*n),crop=mix(vec3(.22,.36,.1),vec3(.74,.58,.22),smoothstep(.38,.6,yr));crop=mix(crop,crop*vec3(.75,1.05,.8),step(.6,fract(vK.z*7.3)));c=mix(soil,crop*(.75+.45*n),grow*mix(.62,smoothstep(.15,.6,row),fine));a=smoothstep(0.,.05,e);}
     else if(k<3.5){c=texture2D(uTurf,vP.xz*.115).rgb*vec3(2.1,2.75,1.5)*(.85+.3*n);float f=step(.9,h21(floor(vP.xz*2.2)))*smoothstep(.45,.65,vn(vP.xz*.5+vK.z));c=mix(c,mix(vec3(.85,.3,.3),vec3(.93,.8,.35),h21(floor(vP.xz*2.2)+3.)),f*fine*(1.-uSnow));float path=smoothstep(.13,.09,min(abs(vU.x),abs(vU.y)));c=mix(c,texture2D(uRoad,vP.xz*.22).rgb,path);a=smoothstep(0.,.08,e);}
     else {float r=length(vU);c=vec3(1.,.7,.36);a=0.;float g=smoothstep(1.,0.,r);owGlow=vec3(1.,.62,.28)*g*g*.5*uNight;a=g*g*.4*uNight;}
     owDeep=dot(c,vec3(.33))*fine;c=mix(c,vec3(.8,.84,.9),uSnow*(k<1.?.3:.72)*smoothstep(.3,.7,m+.2));diffuseColor=vec4(c,a*young);}`).replace('#include <normal_fragment_maps>',RELIEF('.5')).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=owGlow;');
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
   const [i,j]=data.key.split(',').map(Number);for(const [k,w] of woods)if(Math.abs(w.i*64+32-(i*128+64))<112&&Math.abs(w.j*64+32-(j*128+64))<112)woods.delete(k);for(const [k,w] of lawns)if(Math.abs(w.i*16+8-(i*128+64))<88&&Math.abs(w.j*16+8-(j*128+64))<88)lawns.delete(k);
   dirty=true;return sq;}
  function drop(key,again){const sq=squares.get(key);if(!sq)return;squares.delete(key);if(sq.decal){scene.remove(sq.decal);sq.decal.geometry.dispose();}for(const b of sq.b){if(byId.get(b.i)===b)byId.delete(b.i);const a=cells.get(ck(b.x,b.z));if(a){a.splice(a.indexOf(b),1);if(!a.length)cells.delete(ck(b.x,b.z));}}if(!again)dirty=true;}
  // the first fire of every town still burns where it was lit
  const glow=new T.PointLight(0xff9a48,0,34,1.6);scene.add(glow);
  let hearth=[];function fires(list){const k=list.map(c=>c.join()).join(';');if(fires.k===k)return;fires.k=k;hearth=list;const sq=squares.get('fires')||{key:'fires',things:[],b:[],roads:[],cuts:[]};sq.things=list.map(([x,z,t,out])=>{const L=[];for(let i=0;i<9;i++){const a=i*.698;L.push([6,Math.cos(a)*1.25,-.1,Math.sin(a)*1.25,.6,.45,.6,a,2,.5,.48,.44,0]);}for(let i=0;i<5;i++){const a=i*1.257;L.push([1,Math.cos(a)*.3,.12,Math.sin(a)*.3,.2,1.5,.2,a,0,.3,.2,.12,-1]);}return pack({x,z,y:0,w:3,d:3,s:5},L,Math.max(0,ground(x,z))+.05,t,t+2,NEVER,0,2.2);});squares.set('fires',sq);dirty=true;}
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
  const kinds=[merge([[trunk(2.6,.2),BARK,0],[lump(1.75,0,3.7,0,.92,3),[.085,.135,.035],1],[lump(1.25,1,3,.5,.85,5),[.07,.115,.03],1],[lump(1.15,-.9,3.2,-.5,.85,8),[.1,.155,.042],1]]),
   merge([[trunk(1.6,.17),BARK,0],...[0,1,2].map(k=>{const g=new T.ConeGeometry(1.55-k*.42,2.3,mobile?6:8,1,true).translate(0,2+k*1.35,0);return [g,[.036+.007*k,.075+.012*k,.036],2];})])];
  const TREE=`attribute vec4 aC,iA,iB;uniform float uBeat,uTime;varying vec4 vC;varying vec3 vAt;varying float vHue;void tree(vec3 p,vec3 n,out vec3 P,out vec3 M){float c=cos(iA.w),s=sin(iA.w);vec3 q=p*vec3(iB.x,iB.x*iB.y,iB.x);q.x+=sin(uTime*1.3+iA.x*.4+iA.z*.3)*.02*q.y*q.y*.25;P=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c)+iA.xyz;if(uBeat>=iB.z)P=vec3(iA.x,-500.,iA.z);M=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vC=aC;vAt=p*2.7+iA.xyz;vHue=iB.w;}\n`;
  const treeMat=bind(new T.MeshLambertMaterial(),s=>{s.vertexShader=TREE+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 owP,objectNormal;tree(position,normal,owP,objectNormal);vUp=objectNormal.y;').replace('#include <begin_vertex>','vec3 transformed=owP;').replace('void main() {','varying float vUp;void main() {');
   s.fragmentShader='varying vec4 vC;varying vec3 vAt;varying float vHue,vUp;uniform float uAutumn,uSnow,uSpring;\n'+HASH+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    {vec3 c=vC.rgb*(.78+.44*vHue);if(vC.a>.5&&vC.a<1.5){vec3 gold=mix(vec3(.62,.33,.07),vec3(.66,.5,.12),fract(vHue*7.));gold=mix(gold,vec3(.5,.14,.07),step(.72,fract(vHue*13.)));c=mix(c,gold,uAutumn*smoothstep(.1,.5,fract(vHue*5.)+.25));c=mix(c,vec3(.84,.36,.44),uSpring*step(.9,fract(vHue*17.))*.9);c=mix(c,vec3(.34,.29,.24),uSnow*.6);}
     if(vC.a>.5){c*=(.72+.4*max(0.,vUp*.5+.5))*(.45+.75*vn(vAt.xy*1.6+vAt.z)+.35*vn(vAt.zy*3.1+vAt.x));c=mix(c,vec3(.86,.9,.95),uSnow*smoothstep(.1,.7,vUp)*.85);}diffuseColor.rgb=c;}`);});
  const treeDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});bind(treeDepth,s=>{s.vertexShader=TREE+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed,owN;tree(position,normal,transformed,owN);');});
  const maxTrees=mobile?1500:6500,groves=kinds.map(g=>{g=new T.InstancedBufferGeometry().copy(g);const data=new Float32Array(maxTrees*8),buf=new T.InstancedInterleavedBuffer(data,8,1);buf.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',new T.InterleavedBufferAttribute(buf,4,0));g.setAttribute('iB',new T.InterleavedBufferAttribute(buf,4,4));const m=new T.Mesh(g,treeMat);m.customDepthMaterial=treeDepth;m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);return {m,data,buf,n:0};});
  // near you they are the valley's trees, leaf by leaf: three weights, the plain ones beyond (and until they have loaded)
  const REACH=mobile?[14,40,95]:[34,85,170],CAPS=mobile?[40,140,420]:[180,900,2600],stands=[[],[]];let leafy=1;
  const LEAFY=`attribute float aLeaf;attribute vec4 iA,iB;uniform float uBeat,uTime;varying float vLeaf,vHue,vHigh;varying vec2 vUvT;uniform mat3 uLm,uBm;void tree(vec3 p,vec3 n,vec2 uv0,out vec3 P,out vec3 M){float c=cos(iA.w),s=sin(iA.w);vec3 q=p*vec3(iB.x,iB.x*iB.y,iB.x);float b=sin(uTime*.9+iA.x*.13+iA.z*.17)*.5+sin(uTime*2.3+iA.x)*.15;q.xz+=b*vec2(.022,.014)*q.y+aLeaf*sin(uTime*3.1+p.yx*3.)*.018;P=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c)+iA.xyz;if(uBeat>=iB.z)P=vec3(iA.x,-500.,iA.z);M=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vLeaf=aLeaf;vHue=iB.w;vHigh=p.y;vUvT=((aLeaf>.5?uLm:uBm)*vec3(uv0,1.)).xy;}\n`;
  const LEAF=`varying float vLeaf,vHue,vHigh;varying vec2 vUvT;uniform sampler2D uLeafT,uBarkT;uniform float uSnow,uAutumn,uSpring,uNeedle;vec4 leafAt(){vec4 t=vLeaf>.5?texture2D(uLeafT,vUvT):vec4(texture2D(uBarkT,vUvT).rgb,1.);t.a*=vLeaf>.5?1.35-.55*uSnow*(1.-uNeedle):1.;if(t.a<.45)discard;return t;}\n`;
  function stand(kind,m){const fit=t=>{if(!t)return new T.Matrix3();t.updateMatrix();return t.matrix;},bark=m.bark||stands.bark||null;if(m.bark)stands.bark=m.bark;const own={uLeafT:{value:m.map},uBarkT:{value:bark},uLm:{value:fit(m.map)},uBm:{value:fit(bark)},uNeedle:{value:m.needles?1:0}};if(m.bark)for(const o of stands.wait||[]){o.uBarkT.value=bark;o.uBm.value=fit(bark);}else (stands.wait=stands.wait||[]).push(own);const give=s=>Object.assign(s.uniforms,own);
   const mat=bind(new T.MeshLambertMaterial({side:T.DoubleSide}),s=>{give(s);s.vertexShader=LEAFY+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 owP,objectNormal;tree(position,normal,uv,owP,objectNormal);vUp=objectNormal.y;').replace('#include <begin_vertex>','vec3 transformed=owP;').replace('void main() {','varying float vUp;void main() {');
    s.fragmentShader='varying float vUp;uniform float uNight;vec3 owGlow=vec3(0.);\n'+LEAF+HASH+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     {vec4 t=leafAt();vec3 c=t.rgb;if(vLeaf<.5)c*=vec3(.49,.38,.27);else{float v=fract(vHue*13.);c*=uNeedle>.5?vec3(.8+.3*v):vec3(.55,.62,.31)*vec3(.82+v*.4,.86+v*.16,.62+v*.2);float lum=dot(c,vec3(.3,.6,.1));
      if(uNeedle<.5){vec3 gold=mix(vec3(.62,.33,.07),vec3(.66,.5,.12),fract(vHue*7.));gold=mix(gold,vec3(.5,.14,.07),step(.72,fract(vHue*13.)));c=mix(c,gold*lum*6.8,uAutumn*smoothstep(.1,.5,fract(vHue*5.)+.25));c=mix(c,vec3(.84,.36,.44)*lum*7.,uSpring*step(.9,fract(vHue*17.))*.9);}
      c*=.7+.3*smoothstep(1.4,4.5,vHigh);c=mix(c,vec3(.86,.9,.95),uSnow*smoothstep(.1,.7,vUp)*.7);owGlow=(c*.3+vec3(.004,.007,.002))*(1.-.86*uNight);}diffuseColor.rgb=c;}`).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=owGlow;').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');});
   const deep=bind(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}),s=>{give(s);s.vertexShader=LEAFY+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed,owN;tree(position,normal,uv,transformed,owN);');s.fragmentShader=LEAF+s.fragmentShader.replace('void main() {','void main() {leafAt();');});
   stands[kind].push(['near','mid','far'].map((w,l)=>{if(!m[w])return null;const g=new T.InstancedBufferGeometry().copy(m[w]),data=new Float32Array(CAPS[l]*8),buf=new T.InstancedInterleavedBuffer(data,8,1);buf.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',new T.InterleavedBufferAttribute(buf,4,0));g.setAttribute('iB',new T.InterleavedBufferAttribute(buf,4,4));const q=new T.Mesh(g,mat);q.customDepthMaterial=deep;q.frustumCulled=false;q.castShadow=true;q.receiveShadow=l===0;q.matrixAutoUpdate=false;q.visible=false;scene.add(q);return {m:q,data,buf,n:0,cap:CAPS[l]};}));px=1e9;}
  // grass and flowers round what you look at
  const BLADES=mobile?3200:15000,FIELD=mobile?26:46,tuft=(()=>{const P=[],C=[];for(let b=0;b<9;b++){const a=b*2.4,x=Math.cos(a)*(.04+.02*b),z=Math.sin(a)*(.04+.02*b),lx=Math.cos(a*1.9)*.13,lz=Math.sin(a*1.9)*.13,h=.17+.13*((b*37)%5)/5,w=.013,qx=-Math.sin(a)*w,qz=Math.cos(a)*w;P.push(x-qx,0,z-qz,x+qx,0,z+qz,x+lx,h,z+lz);C.push(0,0,1);}
   const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setAttribute('aTip',new T.Float32BufferAttribute(C,1));const data=new Float32Array(BLADES*8),buf=new T.InstancedInterleavedBuffer(data,8,1);buf.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',new T.InterleavedBufferAttribute(buf,4,0));g.setAttribute('iB',new T.InterleavedBufferAttribute(buf,4,4));
   const m=new T.Mesh(g,bind(new T.MeshLambertMaterial({side:T.DoubleSide}),s=>{s.vertexShader='attribute float aTip;attribute vec4 iA,iB;uniform float uBeat,uTime;varying float vTip,vHue;\n'+s.vertexShader.replace('#include <begin_vertex>','float c=cos(iA.w),d=sin(iA.w);vec3 q=position*vec3(iB.x*1.5,iB.x*iB.y,iB.x*1.5);q.xz+=aTip*(sin(uTime*1.7+iA.x*.4+iA.z*.3)*.05+sin(uTime*3.3+iA.x)*.02);vec3 transformed=vec3(q.x*c+q.z*d,q.y,-q.x*d+q.z*c)+iA.xyz;if(uBeat>=iB.z)transformed.y=-500.;vTip=aTip;vHue=iB.w;');
     s.fragmentShader='varying float vTip,vHue;uniform float uAutumn,uSnow,uSpring;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {vec3 c=vec3(.13+vHue*.15,.2+vHue*.1,.045+vHue*.035);c=mix(c,c*vec3(1.5,1.05,.6),uAutumn*.8);float fl=step(.988-.045*uSpring,vHue);c=mix(c,vHue>.988?vec3(.72,.6,.16):vHue>.965?vec3(.6,.4,.6):vec3(.7,.66,.55),fl*smoothstep(.45,1.,vTip)*(1.-uSnow));c=mix(c,vec3(.8,.85,.9),uSnow*.8*vTip);diffuseColor.rgb=c*mix(.5,1.,vTip);}`).replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;');}));m.frustumCulled=false;m.receiveShadow=true;m.matrixAutoUpdate=false;m.visible=false;scene.add(m);return {m,data,buf,n:0};})();
  const lawns=new Map();let lawnsLeft=false;
  function lawn(i,j){const k=i+','+j;let w=lawns.get(k);if(w)return w;const r=S.rng((i*83492791^j*29986577^seed)>>>0),A=[];w={i,j,A};lawns.set(k,w);const X=i*16,Z=j*16,cuts=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const sq=squares.get((Math.floor(X/128)+a)+','+(Math.floor(Z/128)+b));if(sq)for(const c of sq.cuts)if(Math.abs(c[0]-X-8)<8+(c[3]+c[4])/2&&Math.abs(c[1]-Z-8)<8+(c[3]+c[4])/2)cuts.push([...c,Math.cos(c[2]),Math.sin(c[2])]);}
   for(let q=0;q<(mobile?380:620);q++){const x=X+r()*16,z=Z+r()*16,yaw=r()*6.28,sz=.8+r()*.9,hue=r(),rank=r();if(land.noise(x*.2,z*.2)<.33)continue;const h=ground(x,z);if(h<1.35||h>44)continue;let die=NEVER;for(const c of cuts){const dx=x-c[0],dz=z-c[1];if(Math.abs(dx*c[6]-dz*c[7])<c[3]/2-.6&&Math.abs(dx*c[7]+dz*c[6])<c[4]/2-.6)die=Math.min(die,c[5]);}A.push([x,h-.02,z,yaw,sz,.85+rank*.4,die,hue,rank]);}
   if(lawns.size>400)for(const q of lawns.keys()){lawns.delete(q);if(lawns.size<240)break;}return w;}
  function sow(target,dist){tuft.n=0;lawnsLeft=false;if(dist<(mobile?44:84)&&leafy>0){const R=FIELD,ci=Math.floor(target.x/16),cj=Math.floor(target.z/16),q=Math.ceil(R/16),t=performance.now(),list=[];for(let a=-q;a<=q;a++)for(let b=-q;b<=q;b++)list.push([Math.hypot(a,b),ci+a,cj+b]);list.sort((a,b)=>a[0]-b[0]);const thin=clamp(1.5-dist/(mobile?44:80),.3,1);
    for(const [,i,j] of list){if(!lawns.has(i+','+j)&&performance.now()-t>6){lawnsLeft=true;continue;}for(const e of lawn(i,j).A){if(tuft.n>=BLADES)break;if(e[8]>thin*clamp(2.2*(1-Math.hypot(e[0]-target.x,e[2]-target.z)/R),0,1))continue;const o=tuft.n++*8;for(let k=0;k<8;k++)tuft.data[o+k]=e[k];}}}
   tuft.m.geometry.instanceCount=tuft.n;tuft.m.visible=tuft.n>0;tuft.buf.clearUpdateRanges();tuft.buf.addUpdateRange(0,tuft.n*8);tuft.buf.needsUpdate=true;}
  const woods=new Map();
  function wood(i,j){const k=i+','+j;let w=woods.get(k);if(w)return w;const r=S.rng((i*73856093^j*19349663^seed)>>>0),A=[];w={i,j,A};woods.set(k,w);const X=i*64,Z=j*64,cuts=[];
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const sq=squares.get(Math.floor((X+32)/128+a*.5)+','+Math.floor((Z+32)/128+b*.5));if(sq&&!cuts.includes(sq.cuts))cuts.push(sq.cuts);}
   for(let a=0;a<8;a++)for(let b=0;b<8;b++){const x=X+(a+r())*8,z=Z+(b+r())*8,q=r(),sz=.75+r()*.75,hue=r(),yaw=r()*6.28,d=land.wood(x,z);if(q>d*.92+.035)continue;const h=ground(x,z);if(h<1||h>56||land.slope(x,z)>.6)continue;let die=NEVER;
    for(const c of cuts)for(const [cx,cz,cy,cw,cd,t] of c){const dx=x-cx,dz=z-cz;if(Math.abs(dx)+Math.abs(dz)>(cw+cd))continue;const cs=Math.cos(cy),sn=Math.sin(cy);if(Math.abs(dx*cs-dz*sn)<cw/2+1&&Math.abs(dx*sn+dz*cs)<cd/2+1)die=Math.min(die,t);}
    A.push([h+land.noise(x/50,z/50)*26>24||land.noise(x/120+40,z/120)>.62?1:0,x,h-.15,z,yaw,sz*(h>30?.8:1),.85+hue*.4,die,hue]);}
   if(woods.size>2600)for(const q of woods.keys()){woods.delete(q);if(woods.size<1800)break;}return w;}
  let woodsLeft=false;
  function plant(cam,target,dist){for(const g of groves)g.n=0;const all=[...stands[0].flat(),...stands[1].flat()].filter(Boolean);for(const g of all)g.n=0;const R=clamp(dist*2.6,150,mobile?260:640),ci=Math.floor(target.x/64),cj=Math.floor(target.z/64),q=Math.ceil(R/64),t=performance.now(),list=[];for(let a=-q;a<=q;a++)for(let b=-q;b<=q;b++){const d=Math.hypot(a,b);if(d<=q)list.push([d,ci+a,cj+b]);}list.sort((a,b)=>a[0]-b[0]);woodsLeft=false;const keep=clamp(1.25-dist/1500,.35,1);
   for(const [,i,j] of list){if(!woods.has(i+','+j)&&performance.now()-t>9){woodsLeft=true;continue;}for(const e of wood(i,j).A){if(e[8]>keep)continue;let g=groves[e[0]];const st=stands[e[0]];if(st.length&&leafy>0){const d=Math.hypot(e[1]-cam.x,e[2]+3-cam.y,e[3]-cam.z)/leafy,w=st[Math.floor(e[8]*97)%st.length];for(let l=d<REACH[0]?0:d<REACH[1]?1:d<REACH[2]?2:3;l<3;l++)if(w[l]&&w[l].n<w[l].cap){g=w[l];break;}}if(g.n>=maxTrees)continue;const o=g.n++*8;g.data[o]=e[1];g.data[o+1]=e[2];g.data[o+2]=e[3];g.data[o+3]=e[4];g.data[o+4]=e[5];g.data[o+5]=e[6];g.data[o+6]=e[7];g.data[o+7]=e[8];}}
   for(const g of [...groves,...all]){g.m.geometry.instanceCount=g.n;g.m.visible=g.n>0;g.buf.clearUpdateRanges();g.buf.addUpdateRange(0,g.n*8);g.buf.needsUpdate=true;}}

  // ------------------------------------------------------------------ people: each square's own, decided by the clock, so everybody sees the same ones
  // in the valley's robes: a skirt to the ankles, sleeves, a sash, and a bare head, a straw hat or a hood (4, 5, 6)
  const bodyG=(()=>{const L=[],lathe=(p,n=12)=>new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),n),SK=[.5,.29,.18],W=[1,1,1];L.push([lathe([[.255,.07],[.24,.3],[.195,.72],[.165,1.02]]),W,3],[lathe([[.165,1.02],[.19,1.2],[.195,1.34],[.11,1.45],[.06,1.5]]),W,0],[lathe([[.17,.99],[.187,1],[.187,1.07],[.17,1.08]]),[.3,.16,.08],0],[new T.SphereGeometry(.12,10,8).scale(.92,1.1,1).translate(0,1.61,.01),SK,0],[new T.SphereGeometry(.128,10,5,0,6.3,0,1.5).translate(0,1.635,-.018),[.05,.03,.02],0],
    [lathe([[.34,1.66],[.33,1.675],[.13,1.76],[0,1.83]],14),[.6,.44,.2],4],[lathe([[.19,1.36],[.185,1.5],[.165,1.63],[.11,1.74],[0,1.8]]).translate(0,0,-.035),[.96,.96,.96],5]);
    for(const e of [-1,1])L.push([new T.CylinderGeometry(.05,.088,.56,8).rotateZ(e*.1).translate(e*.235,1.1,0),W,e<0?2:1],[new T.SphereGeometry(.045,6,5).translate(e*.262,.8,.01),SK,e<0?2:1],[new T.BoxGeometry(.09,.08,.22).translate(e*.09,.05,.04),[.12,.07,.04],e<0?1:2]);return merge(L);})();
  const cartG=(()=>{const L=[[new T.BoxGeometry(1.2,.5,1.9).translate(0,.85,-1.5),[.23,.13,.065],0],[new T.BoxGeometry(.95,.35,1.5).translate(0,1.2,-1.5),[.5,.36,.14],0],[new T.BoxGeometry(.08,.08,1.6).translate(.35,.9,-.1),[.2,.11,.05],0],[new T.BoxGeometry(.08,.08,1.6).translate(-.35,.9,-.1),[.2,.11,.05],0]];for(const e of [1,-1])L.push([new T.CylinderGeometry(.5,.5,.1,10).rotateZ(Math.PI/2).translate(e*.68,.5,-1.5),[.12,.07,.04],0]);return merge(L);})();
  const FOLK=`attribute vec4 aC,iA,iB;uniform float uTime;varying vec4 vC;varying vec3 vT;void folk(vec3 p,vec3 n,out vec3 P,out vec3 M){float ph=iB.w,w=step(0.,ph),a=aC.a,sw=0.,piv=p.y>.7?1.36:.68,wear=floor(iB.x*.5);if(a>.5&&a<2.5){sw=sin(abs(ph))*(a<1.5?1.:-1.)*(p.y>.7?.45:.4)*w;if(p.y>.7&&w<.5)sw=-1.1-.8*sin(-ph*1.7);if(p.y<=.7&&w<.5)sw=0.;}
    float c0=cos(sw),s0=sin(sw);vec3 q=p,m=n;if(a>.5&&a<2.5){q.y-=piv;q=vec3(q.x,q.y*c0-q.z*s0,q.y*s0+q.z*c0);q.y+=piv;m=vec3(n.x,n.y*c0-n.z*s0,n.y*s0+n.z*c0);}if(a>2.5&&a<3.5){float low=1.02-p.y;q.z+=sin(abs(ph))*sign(p.x)*-.09*low*w;q.xz*=1.+.05*low*sin(atan(p.z,p.x)*7.);}if(a>3.5&&a<4.5&&abs(wear-1.)>.5||a>4.5&&abs(wear-2.)>.5)q=vec3(0.,1.4,0.);
    q.y+=abs(sin(ph))*.03;float c=cos(iA.w),s=sin(iA.w);P=vec3(q.x*c+q.z*s,q.y,-q.x*s+q.z*c)*1.12+iA.xyz;M=vec3(m.x*c+m.z*s,m.y,-m.x*s+m.z*c);vC=aC;vT=vec3(mod(iB.x,2.),iB.yz);}\n`;
  const folkMat=bind(new T.MeshLambertMaterial({side:T.DoubleSide}),s=>{s.vertexShader=FOLK+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 owP,objectNormal;folk(position,normal,owP,objectNormal);').replace('#include <begin_vertex>','vec3 transformed=owP;');s.fragmentShader='varying vec4 vC;varying vec3 vT;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vC.r>.85?vC.rgb*vT:vC.rgb;');}),folkDeep=bind(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),s=>{s.vertexShader=FOLK+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed,owN;folk(position,normal,transformed,owN);');});
  const crowd=(g0,max)=>{const g=new T.InstancedBufferGeometry().copy(g0),data=new Float32Array(max*8),buf=new T.InstancedInterleavedBuffer(data,8,1);buf.setUsage(T.DynamicDrawUsage);g.setAttribute('iA',new T.InterleavedBufferAttribute(buf,4,0));g.setAttribute('iB',new T.InterleavedBufferAttribute(buf,4,4));const m=new T.Mesh(g,folkMat);m.customDepthMaterial=folkDeep;m.castShadow=true;m.frustumCulled=false;m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);return {m,data,buf,max,n:0,put(x,y,z,yaw,c,ph){if(this.n>=max)return;const o=this.n++*8;data[o]=x;data[o+1]=y;data[o+2]=z;data[o+3]=yaw;data[o+4]=c[0];data[o+5]=c[1];data[o+6]=c[2];data[o+7]=ph;}};};
  const folk=crowd(bodyG,mobile?160:520),carts=crowd(cartG,mobile?16:50),PER=100;
  const h3=(a,b,c)=>{let h=(Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,2147483647))|0;h=Math.imul(h^(h>>>13),1274126177);h=Math.imul(h^(h>>>15),1911520717);return ((h^(h>>>16))>>>0)/4294967296;};
  function streetsOf(sq){if(sq.near)return sq.near;const rs=sq.roads.filter(r=>r[6]===''),node=new Map(),k=(x,z)=>Math.round(x)+','+Math.round(z);rs.forEach((r,i)=>{for(const e of [0,1]){const q=k(r[e*2],r[e*2+1]);if(node.has(q))node.get(q).push([i,e]);else node.set(q,[[i,e]]);}});
   const [a,b]=sq.key.split(',').map(Number);return sq.near={rs,node,k,id:a*7919+b*104729,homes:sq.b.filter(q=>q.u!=='field'&&q.u!=='garden').length,trips:new Map()};}
  function trip(N0,w,cyc){const kk=w+':'+cyc;let t=N0.trips.get(kk);if(t)return t;if(N0.trips.size>200)N0.trips.clear();const pts=[];let i=Math.floor(h3(N0.id,w,cyc)*N0.rs.length),e=h3(N0.id,w,cyc+.5)<.5?0:1,L=0;const side=.32+.2*h3(w,cyc,3);
   for(let q=0;q<14&&L<170;q++){const r=N0.rs[i],A=[r[e*2],r[e*2+1]],B=[r[2-e*2],r[3-e*2]],l=Math.hypot(B[0]-A[0],B[1]-A[1])||1,nx=-(B[1]-A[1])/l*r[4]*side,nz=(B[0]-A[0])/l*r[4]*side;pts.push([A[0]+nx,A[1]+nz,L],[B[0]+nx,B[1]+nz,L+l]);L+=l+.5;const next=N0.node.get(N0.k(B[0],B[1])).filter(o=>o[0]!==i);if(next.length){[i,e]=next[Math.floor(h3(w,cyc,q+9)*next.length)];}else e=1-e;}
   t={pts,L};N0.trips.set(kk,t);return t;}
  // The fires burn with Thy Valley's flames (valley-build.js).
  const FMAX=mobile?24:60,flames=(()=>{const g=new T.PlaneGeometry(1,1.9).translate(0,.82,0),a=new T.InstancedBufferAttribute(new Float32Array(FMAX*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute('iF',a);const m=new T.InstancedMesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uT:U.uTime},vertexShader:'attribute vec4 iF;varying vec2 vU;varying float vS;void main(){vU=uv;vS=fract(iF.x*.37+iF.z*.71);vec3 c=iF.xyz;vec3 v=normalize(cameraPosition-c);vec3 r=normalize(vec3(v.z,0.,-v.x));vec3 u=normalize(mix(vec3(0.,1.,0.),cross(v,r),.35));vec3 p=c+(r*position.x+u*position.y)*iF.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader:`varying vec2 vU;varying float vS;uniform float uT;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
     void main(){vec2 q=vec2((vU.x-.5)*2.,vU.y);float t=uT*1.5+vS*40.;float a=n(vec2(q.x*2.2,q.y*2.4-t*1.7)+vS*9.)*.6+n(vec2(q.x*5.,q.y*5.-t*3.))*.4;q.x+=(a-.5)*.75*q.y;float w=mix(.62,.02,pow(q.y,.8))*smoothstep(-.02,.14,q.y);float d=1.-smoothstep(w*.35,w,abs(q.x));float f=d*smoothstep(1.,.35,q.y+a*.42);vec3 c=mix(vec3(1.,.2,.03),vec3(1.,.72,.25),smoothstep(.2,.8,f))+vec3(.5,.5,.3)*smoothstep(.75,1.,f)*(1.-q.y);gl_FragColor=vec4(c*f*2.1,f);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     }`}),FMAX);m.frustumCulled=false;m.renderOrder=5;m.name='Flames';m.count=0;scene.add(m);return {m,a};})();
  function burn(target,dist,beat){let n=0;const R=Math.max(160,dist*1.6);for(const [x,z,lit,out] of hearth){if(out||lit>beat||n+3>FMAX||Math.hypot(x-target.x,z-target.z)>R)continue;const y=Math.max(0,ground(x,z))+.2;flames.a.setXYZW(n++,x,y,z,1.55);flames.a.setXYZW(n++,x+.34,y,z+.2,.95);flames.a.setXYZW(n++,x-.32,y,z-.14,1.1);}flames.m.count=n;flames.m.visible=n>0;if(n)flames.a.needsUpdate=true;}

  // Who is about: walkers on the streets (some in pairs, some with a cart, some of them children), people round each
  // fire, and those who are building. The same for everybody who watches. Near you they are Thy Valley's own people
  // (valley-people.js: real bodies, robes, faces, clips); far off, or until those have come, the plain figures above.
  const CAST=['harbor','garden','midnight','sunset','boulevard','marina','coast','riviera'],WEAR=[2,0,1,2,0,1,0,2],ROBE=['#e9dcc0','#d8b67e','#b9683f','#7d8f5e','#5f7f92','#a8766a'].map(h=>{const c=new T.Color(h);return [Math.min(.99,c.r),c.g,c.b];}),KINDS=mobile?5:8,NEARBY=mobile?55:120;
  let camOf=null,folks=null,dressed=false,share=1,pt=0;const about=[],closeBy=[],stage={state:{followers:closeBy},folk:{size:f=>f.size}},WALKS=[1];
  function meet(id,x,z,yaw,o){const a=h3(id,1,5),kid=o.kid?.62+.22*h3(id,2,5):1;about.push({id,x,y:ground(x,z)+.04,z,yaw,pose:o.pose||'',path:o.walk?WALKS:null,run:!!o.run,carry:!!o.carry,body:Math.floor(a*KINDS),tint:Math.floor(h3(id,3,5)*36),size:kid*(1.08+.1*h3(id,4,5)),pace:.92+.16*h3(id,6,5),ph:o.walk?o.ph:o.pose==='work'?-(pt*3.2+id%7)%6283-.01:0});}
  const whoIs=(a,b)=>1+Math.floor(h3(a,b,9)*9e6);
  function people(cam,target,dist,beat,live,making,dt){pt+=dt;about.length=closeBy.length=0;folk.n=carts.n=0;if(live&&dist<(mobile?170:300)){const now=beat*10,R=Math.min(mobile?110:190,dist*1.4+50),night=light.night,off=(x,z)=>Math.hypot(x-target.x,z-target.z)>R;
    for(const sq of squares.values()){if(sq.key==='fires')continue;const [a,b]=sq.key.split(',').map(Number);if(Math.abs(a*128+64-target.x)>R+64||Math.abs(b*128+64-target.z)>R+64)continue;const N0=streetsOf(sq);if(!N0.rs.length)continue;const n=Math.min(46,Math.ceil(N0.homes*.85));
     for(let w=0;w<n;w++){const lag=h3(N0.id,w,1)*PER,cyc=Math.floor((now+lag)/PER),q=(now+lag)-cyc*PER;if(h3(w,cyc,N0.id)<night*.86)continue;const t=trip(N0,w,cyc),cart=artT.wheel!=null&&beat>artT.wheel&&h3(w,cyc,77)<.09,kid=!cart&&h3(w,N0.id,11)<.15,run=kid&&h3(w,cyc,12)<.45,v=cart?1.25:run?2.9:1.05+.5*h3(w,1,2),s=Math.min(q*v,t.L-.01),there=s>=t.L-.02;let i=0;while(i<t.pts.length-2&&t.pts[i+1][2]<s)i++;const A=t.pts[i],B=t.pts[i+1],f=clamp((s-A[2])/Math.max(.01,B[2]-A[2])),x=mix(A[0],B[0],f),z=mix(A[1],B[1],f);if(off(x,z))continue;const yaw=Math.atan2(B[0]-A[0],B[1]-A[1]),id=whoIs(N0.id,w),two=!cart&&!run&&h3(w,N0.id,13)<.3,rest=h3(w,cyc,14),ph=s*3.4+w;
      if(two){const sx=Math.cos(yaw)*.5,sz=-Math.sin(yaw)*.5;meet(id,x+sx,z+sz,there?yaw-1.571:yaw,{walk:!there,pose:'talk',ph});meet(whoIs(N0.id,w+500),x-sx,z-sz,there?yaw+1.571:yaw,{walk:!there,pose:'talk',kid,ph:ph+1.4});}
      else meet(id,x,z,yaw,{walk:!there,run,kid,carry:!cart&&!kid&&h3(w,cyc,15)<.16,pose:cart||rest<.4?'':rest<.75?'look':'sit',ph});
      if(cart)carts.put(x,ground(x,z)+.04,z,yaw,[1,1,1],0);}}
    // the evening round the fire
    for(const [fx,fz,lit,out] of hearth){if(out||lit>beat||off(fx,fz))continue;const k=Math.round(fx*7+fz*131),n=4+Math.round(3*clamp(night*2));for(let w=0;w<n;w++){const st=Math.floor(now/300+h3(k,w,1)),a=(w+.6*h3(k,w,2))/n*6.283,r=2.7+.9*h3(k,w,3),q=h3(k,w,st);meet(whoIs(k,w+900),fx+Math.sin(a)*r,fz+Math.cos(a)*r,a+3.1416,{pose:q<.5?'sit':q<.75?'talk':q<.9?'':night>.4?'dance':'look',kid:h3(k,w,4)<.2});}}
    // and those who are building: a while at one place on the wall, then round to the next with something in their arms
    for(const m of making){const b=byId.get(m[0]);if(!b||beat<b.b||beat>=b.e||Math.hypot(b.x-target.x,b.z-target.z)>R*1.4)continue;const n=b.wk?9:3+(b.i%3),c=Math.cos(b.y),s=Math.sin(b.y),W=b.w+2.3,D=b.d+2.3,per=2*(W+D),wide=Math.min(.3,16/per),spot=(w,st)=>(w+.5)/n+(h3(b.i,w,st)-.5)*wide;
     for(let w=0;w<n;w++){const u=now/24+h3(b.i,w,2)*9,st=Math.floor(u),p0=spot(w,st-1),p1=spot(w,st),go=Math.abs(p1-p0)*per/1.35/24,k=go>.001?Math.min(1,(u-st)/go):1;let e=((mix(p0,p1,k)%1)+1)%1*per,lx,lz,nx=0,nz=0;if(e<W){lx=e-W/2;lz=D/2;nz=1;}else if((e-=W)<D){lx=W/2;lz=D/2-e;nx=1;}else if((e-=D)<W){lx=W/2-e;lz=-D/2;nz=-1;}else{e-=W;lx=-W/2;lz=e-D/2;nx=-1;}
      const x=b.x+lx*c+lz*s,z=b.z-lx*s+lz*c,on=k<1,dir=Math.sign(p1-p0)||1,gx=on?nz*dir:-nx,gz=on?-nx*dir:-nz,job=h3(b.i,w,st+.6);meet(whoIs(b.i,w+2000),x,z,Math.atan2(gx*c+gz*s,-gx*s+gz*c),{walk:on,carry:job<.6,pose:job<.84?'work':job<.93?'look':'talk',ph:now*4+w});}}
   }
   if(!folks&&about.length&&dist<NEARBY*1.3&&window.createValleyPeople&&window.GardenCharacterRocketbox){folks=window.createValleyPeople(T,scene,{mobile,height:(x,z)=>ground(x,z)+.04,cast:CAST,crisp:mobile?24:52,reach:mobile?17:24});folks.ready.then(()=>{dressed=true;}).catch(()=>{});}
   const edge=dressed?NEARBY*share:0;for(const p of about){if(edge&&Math.hypot(p.x-cam.x,p.y-cam.y,p.z-cam.z)<edge){closeBy.push(p);continue;}const c=ROBE[p.tint%6];folk.put(p.x,p.y,p.z,p.yaw,[c[0]+2*WEAR[p.body],c[1],c[2]],p.ph||0);}
   if(dressed)folks.update(stage,camOf,pt,dt);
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
   if((Math.hypot(target.x-px,target.z-pz)>Math.max(22,dist*.16)||Math.abs(dist-pd)>dist*.2||woodsLeft||lawnsLeft)&&now-lastPlant>180){px=target.x;pz=target.z;pd=dist;lastPlant=now;plant(cam,target,dist);sow(target,dist);}
   camOf=camera;people(cam,target,dist,beat,live,making,dt);burn(target,dist,beat);if(now-lastHearth>900){lastHearth=now;hearths(target,dist,live,beat);}let nf=null,nd=1e9;for(const f of hearth){const d=Math.hypot(f[0]-target.x,f[1]-target.z);if(!f[3]&&f[2]<=beat&&d<nd){nd=d;nf=f;}}glow.intensity=nf&&nd<200?(12+70*light.night)*(1+.16*Math.sin(U.uTime.value*9)+.1*Math.sin(U.uTime.value*23.7)):0;if(nf)glow.position.set(nf[0],Math.max(0,ground(nf[0],nf[1]))+2.2,nf[1]);smoke.material.uniforms.uPx.value=renderer.domElement.height/(2*Math.tan(camera.fov*Math.PI/360));}
  const V=new T.Vector3();
  function pick(ray){const o=ray.origin,d=ray.direction;let t=0;for(let k=0;k<900&&t<6000;k++){V.copy(d).multiplyScalar(t).add(o);const g=Math.max(0,ground(V.x,V.z));if(V.y<g+90)for(const b of cells.get(ck(V.x,V.z))||[]){if(U.uBeat.value<b.b)continue;const dx=V.x-b.x,dz=V.z-b.z,c=Math.cos(b.y),s=Math.sin(b.y);if(Math.abs(dx*c-dz*s)<b.w/2+.6&&Math.abs(dx*s+dz*c)<b.d/2+.6&&V.y<(b.y0??g)+b.h+.6)return {b,x:V.x,z:V.z};}if(V.y<=g)return {b:null,x:V.x,z:V.z};t+=V.y>g+90?Math.max(2,(V.y-g-88)*.8):.8+t*.0015;}return null;}
  const topAt=(x,z,R=9)=>{let h=Math.max(0,ground(x,z));for(const b of nearB(x,z,R+20)){const dx=x-b.x,dz=z-b.z,c=Math.cos(b.y),s=Math.sin(b.y);if(U.uBeat.value>=b.b&&Math.abs(dx*c-dz*s)<b.w/2+R&&Math.abs(dx*s+dz*c)<b.d/2+R)h=Math.max(h,(b.y0??h)+b.h);}return h;};
  function hidden(x,z,dist,yaw,pitch){const g=Math.max(0,ground(x,z)),c=Math.cos(pitch);let n=0;for(let k=3;k<=24;k++){const q=k/24*dist,X=x+Math.sin(yaw)*c*q,Z=z+Math.cos(yaw)*c*q;if(q>14&&topAt(X,Z,1)>g+4+Math.sin(pitch)*q)n++;}return n;}
  function arts(list){const was=JSON.stringify(artT);artT={};for(const a of list)if(artT[a.k]==null)artT[a.k]=a.t;U.uPave.value=artT.stone??NEVER;return JSON.stringify(artT)!==was;}
  stand(1,skins.pine());skins.trees().then(l=>l?.forEach(m=>stand(0,m)));
  return {frame,book,pageBook,fires,region,drop,arts,ground,pick,land,light,squares,byId,sun,water,U,near:nearB,topAt,hidden,stats:()=>({parts:shown,least,trees:groves.map(g=>g.n),leafy:stands.map(k=>k.map(w=>w.map(l=>l?.n))),grass:tuft.n,pages:[...pagePools.values()].reduce((s,p)=>s+p.n,0),folk:folk.n,near:dressed?folks.inspect():null,tiles:tiles.size,waiting:left,squares:squares.size}),set:o=>{if('hold' in o)held=o.hold;if(o.shadow!=null){sun.castShadow=o.shadow>0;if(o.shadow&&o.shadow!==sun.shadow.mapSize.x){sun.shadow.mapSize.setScalar(o.shadow);sun.shadow.map?.dispose();sun.shadow.map=null;}}if(o.most){most=o.most;dirty=true;}if(o.people!=null)share=o.people;if(o.leafy!=null&&o.leafy!==leafy){leafy=o.leafy;px=1e9;}}};
 };
})();
