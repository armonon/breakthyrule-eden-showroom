'use strict';
// The film chain and the 60 fps pace-keeper for the games that had neither (Thy Valley, the fort lab).
// Eden, Beyond Eden and the Free World keep eden-post.js; BREAKLINE and COWNinja have their own chains.
//
// createBtrFilm(THREE, renderer, options) -> film, or null where half-float targets are missing (draw plainly then).
//   The scene is drawn once into a linear HDR picture with a depth texture; a short chain finishes the frame:
//   ambient occlusion from depth (half size), one blur pyramid that gives both the bloom and the out-of-focus
//   copies for depth of field, then tone mapping at the renderer's own exposure, a grade, vignette and grain, and
//   last an edge-smoothing pass (FXAA) with a light sharpen. No MSAA anywhere, so make the canvas without it.
//   film.render(scene, camera)   in place of renderer.render
//   film.set({ao, aoRadius, aoStrength, bloom, glow, glowAt, dof, focus, focusRange, levels, contrast, saturation,
//             warm, vignette, grain, sharpen, fxaa, tone, exposure})      film.get()   film.resize()   film.stats()
//   film.view('ao' | 'bloom' | 'coc' | null) shows one part alone.
//
// createBtrPace({levels, apply, budget}) -> pace. Holds 60 frames a second by walking a ladder the game supplies:
//   apply(level) makes level 0 the full picture and each next one cheaper. pace.frame(now) once per drawn frame, before drawing it (a new size clears the canvas).
//   Steps down after under a second of late frames, tries a step up after a calm stretch, and each failed climb
//   doubles the wait (so a borderline machine settles instead of bouncing). pace.inspect().
//   `remember` (a storage key) starts the next visit at the level this one settled on: every step is a short freeze, and
//   walking down the ladder again took fourteen seconds of them each time.
(function(){
 const VERT='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
 const VIEWZ='uniform sampler2D tDepth;uniform float near,far;uniform vec2 inv;float viewZ(vec2 uv){float d=texture2D(tDepth,uv).x;return near*far/((far-near)*d-far);}vec3 viewPos(vec2 uv){float z=viewZ(uv);return vec3((uv*2.-1.)*inv*-z,z);}';
 window.createBtrFilm=function(T,renderer,options={}){
  const gl=renderer.getContext();
  if(!renderer.capabilities.isWebGL2&&!(typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext))return null;
  if(!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float'))return null;
  const mobile=!!options.mobile;
  const S={ao:mobile?0:1,aoRadius:1.3,aoStrength:1.7,aoFar:140,bloom:.07,glow:.5,glowAt:1.1,dof:.75,focus:40,focusRange:.13,levels:mobile?4:5,
   contrast:1.04,saturation:1.06,warm:.03,vignette:.24,grain:.018,sharpen:.22,fxaa:1,tone:'aces',exposure:null,...options.settings};
  const size=new T.Vector2(),quadCam=new T.OrthographicCamera(-1,1,1,-1,0,1),tri=new T.BufferGeometry();
  tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));tri.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2));
  const quad=new T.Mesh(tri,null);quad.frustumCulled=false;
  const raw=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader:VERT,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false,fog:false});
  const target=(w,h,type,filter=T.LinearFilter)=>new T.WebGLRenderTarget(w,h,{type,format:T.RGBAFormat,minFilter:filter,magFilter:filter,depthBuffer:false,stencilBuffer:false,generateMipmaps:false});
  const hdr=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false,generateMipmaps:false});
  hdr.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType);hdr.depthTexture.minFilter=hdr.depthTexture.magFilter=T.NearestFilter;
  const aoA=target(2,2,T.UnsignedByteType),aoB=target(2,2,T.UnsignedByteType),ldr=target(2,2,T.UnsignedByteType),MAX=6;
  const down=[],up=[];for(let i=0;i<MAX;i++){down.push(target(2,2,T.HalfFloatType));up.push(target(2,2,T.HalfFloatType));}
  const depth={value:hdr.depthTexture},near={value:.1},far={value:100},inv={value:new T.Vector2(1,1)};

  // Ambient occlusion: eight taps on a turned spiral, normals from the depth itself.
  const aoMat=raw(`varying vec2 vUv;${VIEWZ}uniform vec2 texel;uniform float radius,strength,proj,fade;
   void main(){float d=texture2D(tDepth,vUv).x;if(d>=1.){gl_FragColor=vec4(1.);return;}
    vec3 p=viewPos(vUv);vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    float r=clamp(radius*proj/-p.z*.5,2.*texel.y,.12),a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;
    for(int i=0;i<8;i++){float k=(float(i)+.5)/8.,t=a+float(i)*2.4;vec2 o=vec2(cos(t),sin(t))*r*sqrt(k);o.x*=texel.x/texel.y;
     vec3 v=viewPos(vUv+o)-p;float d2=dot(v,v);s+=max(dot(n,v)-.05+p.z*.0045,0.)/(d2+.02)*smoothstep(radius*radius*4.,radius*radius,d2);}
    float o=clamp(1.-s*radius*strength/8.,0.,1.);gl_FragColor=vec4(mix(1.,o,exp(p.z*fade)),0.,0.,1.);}`,
   {tDepth:depth,near,far,inv,texel:{value:new T.Vector2()},radius:{value:1},strength:{value:1},proj:{value:1},fade:{value:.01}});
  // Its blur keeps edges: a tap counts by how close its depth is.
  const aoBlur=raw(`varying vec2 vUv;uniform sampler2D tAO;${VIEWZ}uniform vec2 dir;
   void main(){float z=viewZ(vUv),s=texture2D(tAO,vUv).r*2.,w=2.;
    for(int i=1;i<=3;i++){for(int k=0;k<2;k++){vec2 u=vUv+dir*float(i)*(k==0?1.:-1.);float g=(4.-float(i))*.5*max(0.,1.-abs(viewZ(u)-z)/(-z*.04+.05));s+=texture2D(tAO,u).r*g;w+=g;}}
    gl_FragColor=vec4(s/w,0.,0.,1.);}`,{tAO:{value:null},tDepth:depth,near,far,inv,dir:{value:new T.Vector2()}});
  // The blur pyramid. The first step weighs each tap by its brightness so one hot pixel cannot flicker.
  const first=raw(`varying vec2 vUv;uniform sampler2D tSrc;uniform vec2 texel;
   void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,mod(float(i),2.)<.5?-1.:1.)*texel;vec3 c=min(texture2D(tSrc,vUv+o).rgb,vec3(24.));float k=1./(1.+max(c.r,max(c.g,c.b)));s+=c*k;w+=k;}
    gl_FragColor=vec4(s/w,1.);}`,{tSrc:{value:null},texel:{value:new T.Vector2()}});
  const downMat=raw(`varying vec2 vUv;uniform sampler2D tSrc;uniform vec2 texel;
   void main(){vec3 c=texture2D(tSrc,vUv).rgb*4.;c+=texture2D(tSrc,vUv+texel).rgb+texture2D(tSrc,vUv-texel).rgb+texture2D(tSrc,vUv+vec2(texel.x,-texel.y)).rgb+texture2D(tSrc,vUv+vec2(-texel.x,texel.y)).rgb;gl_FragColor=vec4(c/8.,1.);}`,
   {tSrc:{value:null},texel:{value:new T.Vector2()}});
  const upMat=raw(`varying vec2 vUv;uniform sampler2D tSrc,tBase;uniform vec2 texel;
   void main(){vec3 c=texture2D(tSrc,vUv+vec2(texel.x*2.,0.)).rgb+texture2D(tSrc,vUv-vec2(texel.x*2.,0.)).rgb+texture2D(tSrc,vUv+vec2(0.,texel.y*2.)).rgb+texture2D(tSrc,vUv-vec2(0.,texel.y*2.)).rgb;
    c+=2.*(texture2D(tSrc,vUv+texel).rgb+texture2D(tSrc,vUv-texel).rgb+texture2D(tSrc,vUv+vec2(texel.x,-texel.y)).rgb+texture2D(tSrc,vUv+vec2(-texel.x,texel.y)).rgb);
    gl_FragColor=vec4(mix(texture2D(tBase,vUv).rgb,c/12.,.62),1.);}`,{tSrc:{value:null},tBase:{value:null},texel:{value:new T.Vector2()}});
  // Everything joined, tone mapped and graded; the brightness goes into alpha for the edge pass.
  const comp=raw(`varying vec2 vUv;uniform sampler2D tScene,tAO,tHalf,tQuarter,tBloom;${VIEWZ}
   uniform float ao,bloom,glow,glowAt,dof,focus,range,exposure,contrast,saturation,warm,vignette,grain,seed,aspect;uniform int tone,view;
   vec3 fit(vec3 v){vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;return a/b;}
   vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*(c/.6);c=fit(c);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
   void main(){vec3 c=texture2D(tScene,vUv).rgb;float d=texture2D(tDepth,vUv).x,z=-viewZ(vUv),o=1.;
    if(ao>0.){o=mix(1.,texture2D(tAO,vUv).r,ao);float l=dot(c,vec3(.2126,.7152,.0722));o=mix(o,1.,smoothstep(.9,3.,l));c*=mix(vec3(o),vec3(1.),vec3(.0,.02,.05)*(1.-o));}
    float coc=0.;if(dof>0.&&d<1.){coc=dof*smoothstep(range,range*3.4,abs(z-focus)/focus);c=mix(mix(c,texture2D(tHalf,vUv).rgb,min(coc*2.,1.)),texture2D(tQuarter,vUv).rgb,max(coc*2.-1.,0.));}
    vec3 b=texture2D(tBloom,vUv).rgb;c=mix(c,b,bloom)+max(b-glowAt,0.)*glow;
    if(view==1){gl_FragColor=vec4(vec3(o),1.);return;}if(view==2){gl_FragColor=vec4(pow(aces(b*exposure),vec3(1./2.2)),1.);return;}if(view==3){gl_FragColor=vec4(vec3(coc),1.);return;}
    c*=exposure;c=tone==1?aces(c):clamp(c,0.,1.);
    c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
    float l=dot(c,vec3(.299,.587,.114));c*=mix(1.+vec3(-.5,0.,.7)*warm,1.+vec3(.5,.1,-.6)*warm,smoothstep(.1,.7,l));
    c=mix(vec3(l),c,saturation);c=clamp((c-.5)*contrast+.5,0.,1.);
    vec2 q=(vUv-.5)*vec2(aspect>1.?1.:aspect,aspect>1.?1./aspect:1.)*2.;c*=1.-vignette*smoothstep(.55,1.75,dot(q,q));
    c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy+seed,vec2(.06711056,.00583715))))-.5)*grain;
    gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114)));}`,
   {tScene:{value:hdr.texture},tAO:{value:aoA.texture},tHalf:{value:null},tQuarter:{value:null},tBloom:{value:null},tDepth:depth,near,far,inv,ao:{value:0},bloom:{value:0},glow:{value:0},glowAt:{value:1},dof:{value:0},focus:{value:40},range:{value:.3},
    exposure:{value:1},contrast:{value:1},saturation:{value:1},warm:{value:0},vignette:{value:0},grain:{value:0},seed:{value:0},aspect:{value:1},tone:{value:1},view:{value:0}});
  // FXAA (after Timothy Lottes) on the finished picture, then a sharpen that cannot ring.
  const edge=raw(`varying vec2 vUv;uniform sampler2D tSrc;uniform vec2 texel;uniform float fxaa,sharpen;
   void main(){vec4 m=texture2D(tSrc,vUv);vec3 c=m.rgb;
    float nw=texture2D(tSrc,vUv+vec2(-1.,1.)*texel).a,ne=texture2D(tSrc,vUv+texel).a,sw=texture2D(tSrc,vUv-texel).a,se=texture2D(tSrc,vUv+vec2(1.,-1.)*texel).a;
    float lo=min(m.a,min(min(nw,ne),min(sw,se))),hi=max(m.a,max(max(nw,ne),max(sw,se)));
    if(fxaa>0.&&hi-lo>max(.0312,hi*.125)){vec2 dir=vec2(-((nw+ne)-(sw+se)),(nw+sw)-(ne+se));
     float red=max((nw+ne+sw+se)*.03125,.0078125),k=1./(min(abs(dir.x),abs(dir.y))+red);dir=clamp(dir*k,-8.,8.)*texel;
     vec4 a=.5*(texture2D(tSrc,vUv+dir*(1./3.-.5))+texture2D(tSrc,vUv+dir*(2./3.-.5))),b=a*.5+.25*(texture2D(tSrc,vUv-dir*.5)+texture2D(tSrc,vUv+dir*.5));
     c=(b.a<lo||b.a>hi)?a.rgb:b.rgb;}
    else if(sharpen>0.){vec3 n=texture2D(tSrc,vUv+vec2(0.,texel.y)).rgb,s=texture2D(tSrc,vUv-vec2(0.,texel.y)).rgb,e=texture2D(tSrc,vUv+vec2(texel.x,0.)).rgb,w=texture2D(tSrc,vUv-vec2(texel.x,0.)).rgb;
     c=clamp(c+(c*4.-n-s-e-w)*sharpen,min(c,min(min(n,s),min(e,w))),max(c,max(max(n,s),max(e,w))));}
    gl_FragColor=vec4(c,1.);}`,{tSrc:{value:ldr.texture},texel:{value:new T.Vector2()},fxaa:{value:1},sharpen:{value:0}});

  let levels=0,shown=null,ms=0;
  function pass(material,output){quad.material=material;renderer.setRenderTarget(output);renderer.render(quad,quadCam);}
  function resize(){
   renderer.getDrawingBufferSize(size);const w=Math.max(2,size.x|0),h=Math.max(2,size.y|0);if(hdr.width===w&&hdr.height===h)return;
   hdr.setSize(w,h);ldr.setSize(w,h);const hw=Math.max(1,w>>1),hh=Math.max(1,h>>1);aoA.setSize(hw,hh);aoB.setSize(hw,hh);
   aoMat.uniforms.texel.value.set(1/hw,1/hh);edge.uniforms.texel.value.set(1/w,1/h);comp.uniforms.aspect.value=w/h;
   levels=0;for(let i=0,x=hw,y=hh;i<MAX;i++){if(x<4||y<4)break;down[i].setSize(x,y);up[i].setSize(x,y);levels++;x=Math.max(1,x>>1);y=Math.max(1,y>>1);}
  }
  function render(scene,camera){
   const began=performance.now(),was=renderer.getRenderTarget(),auto=renderer.autoClear;resize();renderer.autoClear=true;
   renderer.setRenderTarget(hdr);renderer.render(scene,camera);const info=renderer.info,reset=info.autoReset;info.autoReset=false;   // the counts stay the scene's (plus these few passes)
   const e=camera.projectionMatrix.elements;near.value=camera.near;far.value=camera.far;inv.value.set(1/e[0],1/e[5]);
   const c=comp.uniforms,n=Math.max(2,Math.min(levels,S.levels|0));
   if(S.ao>0){const u=aoMat.uniforms;u.radius.value=S.aoRadius;u.strength.value=S.aoStrength;u.proj.value=e[5];u.fade.value=1/S.aoFar;pass(aoMat,aoB);
    aoBlur.uniforms.tAO.value=aoB.texture;aoBlur.uniforms.dir.value.set(1/aoA.width,0);pass(aoBlur,aoA);aoBlur.uniforms.tAO.value=aoA.texture;aoBlur.uniforms.dir.value.set(0,1/aoA.height);pass(aoBlur,aoB);c.tAO.value=aoB.texture;}
   first.uniforms.tSrc.value=hdr.texture;first.uniforms.texel.value.set(.5/hdr.width,.5/hdr.height);pass(first,down[0]);
   for(let i=1;i<n;i++){downMat.uniforms.tSrc.value=down[i-1].texture;downMat.uniforms.texel.value.set(1/down[i-1].width,1/down[i-1].height);pass(downMat,down[i]);}
   for(let i=n-2;i>=0;i--){const src=i===n-2?down[n-1]:up[i+1];upMat.uniforms.tSrc.value=src.texture;upMat.uniforms.tBase.value=down[i].texture;upMat.uniforms.texel.value.set(.5/src.width,.5/src.height);pass(upMat,up[i]);}
   c.tHalf.value=down[0].texture;c.tQuarter.value=down[1].texture;c.tBloom.value=up[0].texture;
   c.ao.value=S.ao;c.bloom.value=S.bloom;c.glow.value=S.glow;c.glowAt.value=S.glowAt;c.dof.value=S.dof;c.focus.value=S.focus;c.range.value=S.focusRange;c.exposure.value=S.exposure??renderer.toneMappingExposure;
   c.contrast.value=S.contrast;c.saturation.value=S.saturation;c.warm.value=S.warm;c.vignette.value=S.vignette;c.grain.value=S.grain;c.seed.value=(began*.06)%64;
   c.tone.value=S.tone==='aces'?1:0;c.view.value=shown==='ao'?1:shown==='bloom'?2:shown==='coc'?3:0;
   if(shown||(!S.fxaa&&!S.sharpen))pass(comp,was);
   else{pass(comp,ldr);edge.uniforms.fxaa.value=S.fxaa;edge.uniforms.sharpen.value=S.sharpen;pass(edge,was);}
   renderer.setRenderTarget(was);renderer.autoClear=auto;info.autoReset=reset;ms+=(performance.now()-began-ms)*.05;
  }
  // Compile the chain's programs before the first real frame (call behind a loading screen).
  function warm(){resize();const was=renderer.getRenderTarget();for(const [m,t] of [[aoMat,aoB],[aoBlur,aoA],[first,down[0]],[downMat,down[1]],[upMat,up[0]],[comp,ldr],[edge,ldr]]){if(m===edge){edge.uniforms.tSrc.value=aoA.texture;pass(m,aoB);edge.uniforms.tSrc.value=ldr.texture;}else pass(m,t);}renderer.setRenderTarget(was);}
  return {render,resize,warm,set(next){Object.assign(S,next);},get:()=>({...S}),view(v){shown=v||null;},target:()=>hdr,
   stats:()=>({size:[hdr.width,hdr.height],levels:Math.min(levels,S.levels),cpuMs:+ms.toFixed(2),ao:S.ao>0,dof:S.dof>0}),
   dispose(){for(const t of [hdr,aoA,aoB,ldr,...down,...up])t.dispose();for(const m of [aoMat,aoBlur,first,downMat,upMat,comp,edge])m.dispose();tri.dispose();}};
 };

 window.createBtrPace=function({levels=4,apply=()=>{},budget=1000/60,start=0,remember=null,onChange=()=>{}}={}){
  const KEEP=3*864e5;if(remember)try{const k=JSON.parse(localStorage.getItem(remember)||'null');if(k&&Date.now()-k.at<KEEP&&k.level>0)start=k.level;}catch{}
  const note=()=>{if(remember)try{if(level)localStorage.setItem(remember,JSON.stringify({level,at:Date.now()}));else localStorage.removeItem(remember);}catch{}};
  let level=Math.max(0,Math.min(levels-1,start)),last=0,mean=0,late=0,calm=0,changed=0,wait=start>0&&remember?30000:10000,climbed=null,frames=0,drops=0,shortest=Infinity,target=budget;
  apply(level);
  function go(next,now){next=Math.max(0,Math.min(levels-1,next));if(next===level)return false;level=next;changed=now;late=0;calm=0;mean=0;apply(level);note();onChange(level);return true;}
  return {
   frame(now){
    if(!last){last=now;return;}const gap=now-last;last=now;if(gap<=0||gap>1000){late=0;return;}   // a pause (hidden tab, a load), not the pace
    if(++frames<90)return;   // loading and first compiles are not the machine's steady pace
    // A display slower than 60 Hz (50 Hz, a 48 Hz power mode) is the ceiling there; a faster one is not chased past 60.
    shortest=Math.min(shortest,Math.max(gap,4));target=Math.max(budget,Math.min(1000/48,shortest*.97));
    mean=mean?mean+(Math.min(gap,target*2.5)-mean)*.1:gap;
    if(now-changed<1200)return;
    if(mean>target*1.13){calm=0;late+=gap;
     if(late>700){if(climbed!==null&&now-climbed<6000)wait=Math.min(300000,wait*2);climbed=null;if(go(level+1,now))drops++;else late=0;}}
    else{late=Math.max(0,late-gap*2);
     if(mean<target*1.04){calm+=gap;if(calm>wait&&level>0){climbed=now;go(level-1,now);}}else calm=0;}
   },
   pause(){last=0;late=0;calm=0;},
   set(next){go(next,performance.now());},
   inspect:()=>({level,levels,frameMs:+mean.toFixed(1),budgetMs:+target.toFixed(1),drops,climbWaitS:Math.round(wait/1000)})
  };
 };
})();
