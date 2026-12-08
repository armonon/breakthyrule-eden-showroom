'use strict';
// Visual styles: whole-picture looks drawn over the finished frame (eden-post.js), chosen in Play > Settings > VISUAL STYLE
// (window.edenSettings 'style') or with ?style=<id>. One full-screen pass, only while a style is on; with graphics on Low
// (no post-processing) eden-post renders the scene into its target first so the styles still work on phones.
// Each style is a branch of one shader: the picture (display-referred), its depth for ink lines, game time for film flicker.
window.edenStyleList=[
 {id:'none',label:'ORIGINAL',note:'The game as it was made.'},
 {id:'noir',label:'NOIR',note:'Black and white, hard shadows, only red survives.'},
 {id:'ink',label:'INK',note:'Comic book: ink outlines, flat colour bands, halftone shadows.'},
 {id:'neon',label:'NEON',note:'Magenta and cyan night, glowing edges, scan lines.'},
 {id:'1893',label:'1893',note:'A fairground photograph come to life: sepia, flicker, scratches.'},
 {id:'pixel',label:'PIXEL',note:'Big pixels, a small palette and dithering.'},
 {id:'dream',label:'DREAM',note:'Soft pastel glow, lifted shadows.'},
 {id:'nightvision',label:'NIGHT VISION',note:'Green phosphor amplifier; the dark gives up its secrets.'},
 {id:'oil',label:'OIL PAINT',note:'Brush strokes on canvas.'}
];
window.createEdenStyles=function(T){
 const index=id=>Math.max(0,window.edenStyleList.findIndex(s=>s.id===id));
 const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{tSrc:{value:null},tDepth:{value:null},texel:{value:new T.Vector2(1,1)},style:{value:0},time:{value:0},near:{value:.1},far:{value:1000},px:{value:1},aspect:{value:1}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 vUv;uniform sampler2D tSrc,tDepth;uniform vec2 texel;uniform float style,time,near,far,px,aspect;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 vec3 tex(vec2 uv){return texture2D(tSrc,uv).rgb;}
 float lin(vec2 uv){float d=texture2D(tDepth,uv).x;return near*far/(far-d*(far-near));}
 // Ink from depth: where the surface bends or a nearer object stands in front (second difference of depth, relative to distance).
 float depthEdgeK(vec2 uv,float w,float k,float reach){vec2 o=texel*w;float c=lin(uv),n=lin(uv+vec2(0.,o.y)),s=lin(uv-vec2(0.,o.y)),e=lin(uv+vec2(o.x,0.)),x=lin(uv-vec2(o.x,0.));
  float lap=abs(n+s+e+x-4.*c)/c;return smoothstep(.05*k,.22*k,lap)*(1.-smoothstep(reach*.4,reach,c));}
 float depthEdge(vec2 uv,float w){return depthEdgeK(uv,w,1.,400.);}
 // Ink from brightness (Sobel), for edges depth cannot see: the weapon in hand, painted detail.
 float lumEdge(vec2 uv,float w){vec2 o=texel*w;
  float a=luma(tex(uv+vec2(-o.x,o.y))),b=luma(tex(uv+vec2(0.,o.y))),c=luma(tex(uv+o)),d=luma(tex(uv-vec2(o.x,0.))),f=luma(tex(uv+vec2(o.x,0.))),g=luma(tex(uv-o)),h=luma(tex(uv-vec2(0.,o.y))),i=luma(tex(uv+vec2(o.x,-o.y)));
  float gx=c+2.*f+i-a-2.*d-g,gy=a+2.*b+c-g-2.*h-i;return smoothstep(.35,.7,length(vec2(gx,gy)));}
 float bayer2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
 float bayer4(vec2 a){return bayer2(.5*a)*.25+bayer2(a);}
 float vig(vec2 uv,float k){vec2 q=(uv-.5)*vec2(aspect,1.);return 1.-k*dot(q,q);}
 void main(){vec2 uv=vUv;vec3 c=tex(uv);int s=int(style+.5);float l=luma(c);
  float grainN=hash(gl_FragCoord.xy+fract(time*7.31)*91.)-.5;
  if(s==1){
   // NOIR: a hard S curve in black and white, a little warm in the highlights; strong reds (blood, neon, brake lights) keep their colour.
   float red=smoothstep(.1,.3,c.r-max(c.g,c.b))*smoothstep(.08,.25,c.r)*smoothstep(.62,.45,c.g/max(c.r,.01));
   float g=smoothstep(.0,.62,pow(l,.85));g=g*g*(3.-2.*g);vec3 bw=vec3(g)*vec3(1.02,1.,.96);
   c=mix(bw,vec3(min(1.,c.r*1.35),c.g*.25,c.b*.22),red);
   c=mix(c,vec3(0.),depthEdge(uv,1.2*px)*.35);
   c+=grainN*.1*(1.-l*.5);c*=vig(uv,.9);
  }else if(s==2){
   // INK: brightness in four soft-stepped bands (hue kept, colour pushed), halftone dots in the shadows, paper-white highlights, ink lines.
   float f=l*4.,b=floor(f),q=(b+smoothstep(.35,.65,fract(f)))/4.;
   vec3 cel=c*(max(q,.05)/max(l,.02));cel=clamp(mix(vec3(luma(cel)),cel,1.45),0.,1.);
   vec2 p=gl_FragCoord.xy/(4.5*px);p=vec2(p.x+p.y,p.y-p.x)*.7071;float r=length(fract(p)-.5),dark=1.-smoothstep(.05,.5,l);
   cel*=1.-(1.-smoothstep(dark*.62-.06,dark*.62+.06,r))*.6*step(.001,dark);
   cel=mix(cel,vec3(1.,.97,.9),smoothstep(.8,1.,l)*.7);
   float e=max(depthEdge(uv,1.3*px),lumEdge(uv,px)*.7);c=mix(cel,vec3(.05,.035,.06),e*.92);
  }else if(s==3){
   // NEON: a split of red and blue light, the picture mapped onto purple, magenta and cyan, glowing cyan edges, scan lines.
   vec2 o=(uv-.5)*texel*5.*px;c=vec3(tex(uv+o).r,c.g,tex(uv-o).b);l=luma(c);
   float warm=smoothstep(-.06,.12,c.r-c.b+(c.g-c.b)*.3);
   vec3 hot=mix(mix(vec3(.06,0.,.12),vec3(.85,.1,.55),smoothstep(.02,.5,l)),vec3(1.,.75,.55),smoothstep(.55,1.,l));
   vec3 cold=mix(mix(vec3(.01,.02,.12),vec3(.1,.45,.95),smoothstep(.02,.5,l)),vec3(.6,1.,1.),smoothstep(.55,1.,l));
   c=mix(mix(cold,hot,warm)*1.12,c,.22);
   c+=mix(vec3(1.,.2,.75),vec3(.15,.85,1.),warm)*depthEdgeK(uv,1.4*px,2.2,70.)*.5;
   c*=.9+.1*sin(gl_FragCoord.y*3.14159/(1.5*px));c*=vig(uv,.7);
  }else if(s==4){
   // 1893: a hand-cranked film of the fair: the frame weaves, the light flickers, soft sepia print, scratches and dust, burnt corners.
   float fr=floor(time*14.);uv+=(vec2(hash(vec2(fr,1.)),hash(vec2(fr,2.)))-.5)*texel*2.*px;
   vec2 o=texel*1.2*px;c=(tex(uv)*2.+tex(uv+vec2(o.x,0.))+tex(uv-vec2(o.x,0.))+tex(uv+vec2(0.,o.y))+tex(uv-vec2(0.,o.y)))/6.;
   l=luma(c);l=smoothstep(.02,.9,l);c=mix(vec3(.1,.06,.035),vec3(1.,.92,.76),l);
   c*=.92+.08*hash(vec2(fr,3.));
   for(int i=0;i<2;i++){float h=hash(vec2(floor(time*6.)+float(i)*17.,4.));if(h>.45){float x=hash(vec2(fr*.37+float(i),5.));c+=vec3(.25,.22,.17)*exp(-abs(vUv.x-x)*aspect*1800.)*step(hash(vec2(floor(vUv.y*40.),fr+float(i))),.85);}}
   if(hash(floor(gl_FragCoord.xy/(3.*px))+fr*13.)>.99988)c*=.3;
   c+=grainN*.13;c*=vig(uv,1.3);
  }else if(s==5){
   // PIXEL: about 240 lines of big pixels, five levels a channel with ordered dithering, dark outlines.
   float B=max(4.,floor(px*4.));vec2 cell=floor(gl_FragCoord.xy/B),cuv=(cell+.5)*B*texel;
   c=tex(cuv);c=clamp(mix(vec3(luma(c)),c,1.25),0.,1.);
   float d=(bayer4(cell)-.5)*.7;c=floor(c*5.+d+.5)/5.;
   c*=1.-.65*depthEdge(cuv,B);
  }else if(s==6){
   // DREAM: a wide soft glow over everything, lifted shadows in teal, highlights in rose, pastel colour, a pale edge.
   vec3 b=vec3(0.);float rot=hash(gl_FragCoord.xy)*6.283;for(int i=0;i<12;i++){float f=float(i)+.5,a=f*2.39996+rot;b+=tex(uv+vec2(cos(a),sin(a))*sqrt(f/12.)*texel*10.*px);}b/=12.;
   c=mix(c,b,.28)+max(b-.35,0.)*vec3(1.,.82,.95)*1.4;
   l=luma(c);c=mix(vec3(l),c,.78);c=c*.82+mix(vec3(.06,.1,.12),vec3(.14,.08,.12),l);
   vec2 q=(uv-.5)*vec2(aspect,1.);c=mix(c,vec3(1.,.95,.98),smoothstep(.25,.9,dot(q,q))*.35);
  }else if(s==7){
   // NIGHT VISION: the light amplified many times over, green phosphor, noise that grows in the dark, a soft round tube.
   float g=1.-exp(-l*7.);g+=grainN*(.22-.12*g);
   c=vec3(.18,1.,.32)*g+vec3(.85,1.,.85)*smoothstep(.75,1.,g)*.4;
   c*=.93+.07*sin(gl_FragCoord.y*3.14159/(1.2*px)+time*20.);
   vec2 q=(uv-.5)*vec2(aspect,1.);c*=1.-smoothstep(.5,.95,length(q));
  }else if(s==8){
   // OIL PAINT: Kuwahara (each pixel takes the calmest of four neighbouring patches, so areas become strokes), canvas weave, richer colour.
   float sp=1.6*px;vec3 best=c;float low=1e9;
   for(int k=0;k<4;k++){vec2 sg=vec2(k==0||k==2?-1.:1.,k<2?-1.:1.);vec3 m=vec3(0.),m2=vec3(0.);
    for(int i=0;i<3;i++)for(int j=0;j<3;j++){vec3 t=tex(uv+sg*vec2(float(i),float(j))*sp*texel);m+=t;m2+=t*t;}
    m/=9.;vec3 v=m2/9.-m*m;float vs=v.r+v.g+v.b;if(vs<low){low=vs;best=m;}}
   c=clamp(mix(vec3(luma(best)),best,1.25),0.,1.);
   c*=.95+.06*(sin(gl_FragCoord.x*1.7/px)*sin(gl_FragCoord.y*1.7/px)*.5+.5)+(hash(floor(gl_FragCoord.xy/(2.*px)))-.5)*.04;
   c=mix(c,c*.55,depthEdge(uv,1.6*px)*.5);
  }
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`});
 const quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quad.frustumCulled=false;
 return {
  index,
  // src: the finished picture; depth: the scene's depth texture; output: the target to draw into (null for the canvas).
  draw(renderer,src,depth,output,camera,style,time){
   const u=material.uniforms,w=src.image?.width||1,h=src.image?.height||1;
   u.tSrc.value=src;u.tDepth.value=depth;u.texel.value.set(1/w,1/h);u.style.value=style;u.time.value=time;u.near.value=camera.near;u.far.value=camera.far;u.px.value=Math.max(1,h/720);u.aspect.value=w/h;
   renderer.setRenderTarget(output);renderer.render(quad,quadCamera);
  },
  dispose(){material.dispose();quad.geometry.dispose();}
 };
};
// Keep a post pipeline on the chosen style: ?style=<id> for this visit (until the setting is changed), else the saved setting.
window.edenFollowStyle=function(post,redraw=()=>{}){
 let url=new URLSearchParams(location.search).get('style');if(!window.edenStyleList.some(s=>s.id===url))url=null;
 const apply=()=>{const id=url||window.edenSettings?.get?.('style')||'none';post.set({style:Math.max(0,window.edenStyleList.findIndex(s=>s.id===id))});redraw();};
 window.edenSettings?.on?.(k=>{if(!k||k==='style'){url=null;apply();}});apply();
};
