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
 {id:'oil',label:'OIL PAINT',note:'Brush strokes on canvas.'},
 {id:'thermal',label:'THERMAL',note:'A heat camera: cold in violet, warm in orange and white.'},
 {id:'pocket',label:'POCKET',note:'Four shades of green on a handheld screen.'},
 {id:'vhs',label:'VHS',note:'A worn tape: colour bleeding sideways, wobbling lines, a tracking band rolling by.'},
 {id:'sketch',label:'SKETCH',note:'Pencil on paper: outlines and cross-hatching.'},
 {id:'blueprint',label:'BLUEPRINT',note:'White lines on drafting blue.'},
 {id:'watercolor',label:'WATERCOLOUR',note:'Washes of colour pooling at their edges on rough paper.'},
 {id:'glass',label:'STAINED GLASS',note:'The world through a church window: bright panes and lead.'},
 {id:'infrared',label:'INFRARED',note:'False-colour film: leaves turn crimson, skies go deep.'},
 {id:'ascii',label:'ASCII',note:'Drawn in text characters.'},
 {id:'riso',label:'RISO',note:'A two-ink risograph print, pink and blue, slightly off register.'},
 {id:'gilded',label:'GILDED',note:'Beaten gold leaf on black.'},
 {id:'manga',label:'MANGA',note:'Black ink and screentone on white paper.'},
 {id:'mosaic',label:'MOSAIC',note:'Small square tiles set in grout.'},
 {id:'crt',label:'CRT',note:'An old curved television: phosphor stripes and scan lines.'},
 {id:'poster',label:'POSTER',note:'A screen-printed poster in four bold inks.'},
 {id:'underwater',label:'UNDERWATER',note:'Sunk: blue-green water, drifting caustics, everything far fades into the deep.'},
 {id:'negative',label:'NEGATIVE',note:'A colour film negative on its orange base.'},
 {id:'glitch',label:'GLITCH',note:'A corrupt signal: blocks of picture slip and split.'},
 {id:'stitch',label:'CROSS-STITCH',note:'Embroidered in thread on cloth.'},
 {id:'contour',label:'CONTOUR',note:'A survey map: lines of equal distance from your eye.'},
 // Trippy: they move on their own (slowed right down with reduced motion), none of them flashes.
 {id:'kaleido',label:'KALEIDOSCOPE',group:'trippy',note:'The world folded into eight turning mirrors.'},
 {id:'liquid',label:'LIQUID',group:'trippy',note:'Everything melts and flows, the colours drifting round the wheel.'},
 {id:'trails',label:'TRAILS',group:'trippy',note:'Every bright thing leaves echoes behind it that spiral away and change colour.'},
 {id:'pulse',label:'PULSE',group:'trippy',note:'Rainbow rings ripple out from you through the world; near things breathe.'},
 {id:'droste',label:'DROSTE',group:'trippy',note:'The picture inside itself, forever, spiralling inwards.'},
 {id:'fracture',label:'FRACTURE',group:'trippy',note:'A shattered mirror: every shard sees the world a little differently.'},
 {id:'fold',label:'FOLD',group:'trippy',note:'The ground folds up over your head and becomes the sky.'},
 {id:'acid',label:'ACID',group:'trippy',note:'Brightness and distance turned into rainbow bands that never stop flowing.'},
 {id:'warp',label:'WARP',group:'trippy',note:'Light speed: everything streaks out from the centre in shifting colour.'},
 {id:'drip',label:'DRIP',group:'trippy',note:'The world melts and runs down the screen like wet paint.'},
 {id:'opart',label:'OP ART',group:'trippy',note:'Black and white rings that ripple; the world shows through the interference.'},
 {id:'multiverse',label:'MULTIVERSE',group:'trippy',note:'A wall of mirrored copies of the world, each a different colour.'},
 {id:'tunnel',label:'TUNNEL',group:'trippy',note:'The picture wrapped round an endless tunnel you fall down.'},
 {id:'plasma',label:'PLASMA',group:'trippy',note:'Lava-lamp light pours over everything.'},
 {id:'echo',label:'ECHO',group:'trippy',note:'Move and the colours lag behind: red now, green and blue a moment late.'},
 {id:'fractal',label:'FRACTAL',group:'trippy',note:'The world folded through a drifting Julia set, endlessly.'},
 {id:'twirl',label:'TWIRL',group:'trippy',note:'The middle of the picture winds up into a spiral and unwinds again.'},
 {id:'astral',label:'ASTRAL',group:'trippy',note:'The dark and the sky open onto a drifting nebula; the world glows at its edges.'},
 {id:'prism',label:'PRISM',group:'trippy',note:'Red, green and blue copies of the world orbit each other.'},
 {id:'ripple',label:'RIPPLE',group:'trippy',note:'Drops fall on the picture as if it were a pond.'},
 {id:'vortex',label:'VORTEX',group:'trippy',note:'Everything you look at is dragged into a turning whirlpool of its own past.'},
 {id:'pixelsort',label:'PIXEL SORT',group:'trippy',note:'Bright things pour down the screen in sorted streaks.'},
 {id:'oilslick',label:'OIL SLICK',group:'trippy',note:'Every surface shimmers with soap-bubble rainbows that follow its shape.'},
 {id:'magiceye',label:'MAGIC EYE',group:'trippy',note:'A stereogram of the real scene: relax your eyes past the screen and the world rises out of the pattern.'},
 {id:'hologram',label:'HOLOGRAM',group:'trippy',note:'The world as a flickerless cyan projection with scan bands drifting up.'},
 {id:'solarize',label:'SOLARIZE',group:'trippy',note:'Midtones glow, highlights turn back on themselves, colours wander.'},
 {id:'breathe',label:'BREATHE',group:'trippy',note:'The walls and the ground slowly breathe in and out.'},
 {id:'blackhole',label:'BLACK HOLE',group:'trippy',note:'A small black hole drifts across your view, bending the world round it.'},
 {id:'cubist',label:'CUBIST',group:'trippy',note:'Broken into angular planes, each seen from a slightly different place.'},
 {id:'disco',label:'DISCO',group:'trippy',note:'The lights go down and a mirror ball sweeps coloured spots over everything.'},
 {id:'aurora',label:'AURORA',group:'trippy',note:'Curtains of green and violet light ripple across the sky and the dark.'},
 {id:'slitscan',label:'SLIT SCAN',group:'trippy',note:'A scanning line redraws the world as it sweeps; move and it bends into strange shapes.'},
 {id:'rorschach',label:'RORSCHACH',group:'trippy',note:'A mirrored inkblot of the world that slowly changes shape. What do you see?'},
 {id:'hypnosis',label:'HYPNOSIS',group:'trippy',note:'A turning spiral: the world in one arm, its negative in the other.'},
 {id:'stopmotion',label:'STOP MOTION',group:'trippy',note:'The world moves at eight frames a second, like a hand-animated film.'},
 {id:'papercut',label:'PAPERCUT',group:'trippy',note:'Layers of cut paper stacked by distance, each casting a shadow on the one behind.'},
 {id:'mirrorhall',label:'MIRROR HALL',group:'trippy',note:'Framed copies of the picture inside each other, forever, gliding inwards.'},
 {id:'xray',label:'X-RAY',group:'trippy',note:'See-through: the world as an X-ray plate, edges burning white.'},
 {id:'hexgrid',label:'HEX GRID',group:'trippy',note:'A honeycomb of lenses, each bulging the world and tinting it, rippling in waves.'},
 {id:'lava',label:'LAVA LAMP',group:'trippy',note:'Warm blobs rise and merge in front of everything, the world glowing through them.'},
 {id:'matrix',label:'CODE RAIN',group:'trippy',note:'The world drawn in falling green glyphs, brightest where it is lit.'},
 {id:'wormhole',label:'WORMHOLE',group:'trippy',note:'The centre of the screen opens into a ringed throat that pulls the world through.'},
 {id:'chromatic',label:'CHROMA STORM',group:'trippy',note:'Colour tears apart in sweeping waves of red, green and blue.'},
 {id:'topo',label:'TOPO MAP',group:'trippy',note:'Glowing contour lines of height crawl over the world like a living map.'},
 {id:'shatter',label:'SHATTER',group:'trippy',note:'The screen is broken glass; shards slowly drift and settle back.'},
 {id:'starfield',label:'HYPERSPACE',group:'trippy',note:'Stars streak past through the world as if you were jumping to light speed.'},
 {id:'bloomrot',label:'BLOOM ROT',group:'trippy',note:'Bright things bleed huge soft halos that slowly turn round the hue wheel.'},
 {id:'mandala',label:'MANDALA',group:'trippy',note:'The world folded into a turning twelve-fold mandala with a glowing centre.'},
 {id:'fisheye',label:'FISHEYE',group:'trippy',note:'A bulging lens whose strength swells and ebbs, colour fringing at its rim.'},
 {id:'zebra',label:'ZEBRA',group:'trippy',note:'The world drawn in flowing black and white stripes that bend with its shapes.'},
 {id:'smear',label:'SMEAR',group:'trippy',note:'Everything streaks sideways as you move, like wet paint dragged by the turn.'},
 {id:'rainbowdepth',label:'SPECTRUM',group:'trippy',note:'Distance painted in a rainbow that keeps flowing out away from you.'},
 {id:'puzzle',label:'SLIDE PUZZLE',group:'trippy',note:'The picture cut into tiles that slide round each other.'},
 {id:'ghost',label:'DOPPELGANGER',group:'trippy',note:'Two ghostly copies of the world drift away from you and back.'},
 {id:'neonwire',label:'NEON WIRE',group:'trippy',note:'Only outlines remain, glowing in colours that run along them, on black.'},
 {id:'moire',label:'MOIRE',group:'trippy',note:'Fine turning line screens beat against each other over the world.'},
 {id:'inside',label:'INSIDE OUT',group:'trippy',note:'Near and far trade places: the distance rushes up close, the near melts away.'},
 {id:'sunburst',label:'SUNBURST',group:'trippy',note:'Rays of coloured light wheel out from the brightest part of the view.'}
];
window.createEdenStyles=function(T){
 const index=id=>Math.max(0,window.edenStyleList.findIndex(s=>s.id===id));
 const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{tPrev:{value:null},fresh:{value:1},hold:{value:0},tSrc:{value:null},tDepth:{value:null},texel:{value:new T.Vector2(1,1)},style:{value:0},time:{value:0},near:{value:.1},far:{value:1000},px:{value:1},aspect:{value:1}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 vUv;uniform sampler2D tSrc,tDepth,tPrev;uniform vec2 texel;uniform float fresh,hold,style,time,near,far,px,aspect;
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
 float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 // A 5x5 glyph packed into the bits of an int (row by row), drawn in a cell where p runs -1..1.
 float glyph(int n,vec2 p){p=floor(p*vec2(-2.5,2.5)+2.5);if(p.x<0.||p.y<0.||p.x>4.||p.y>4.)return 0.;int a=int(p.x)+5*int(p.y);return float((n>>a)&1);}
 vec3 hsv(float h,float s,float v){vec3 p=abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.);return v*mix(vec3(1.),clamp(p-1.,0.,1.),s);}
 vec3 hueRot(vec3 c,float a){vec3 k=vec3(.57735);float ca=cos(a);return c*ca+cross(k,c)*sin(a)+k*dot(k,c)*(1.-ca);}
 vec2 mirror(vec2 v){return 1.-abs(1.-mod(v,2.));}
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
  }else if(s==9){
   // THERMAL: brightness plus warmth (skin, fire, lamps read hot), softened, through an iron palette.
   vec2 o=texel*2.*px;vec3 b=(c*2.+tex(uv+vec2(o.x,0.))+tex(uv-vec2(o.x,0.))+tex(uv+vec2(0.,o.y))+tex(uv-vec2(0.,o.y)))/6.;
   float skin=smoothstep(.02,.15,b.r-b.g)*smoothstep(.0,.08,b.g-b.b);
   float sat=max(b.r,max(b.g,b.b))-min(b.r,min(b.g,b.b));float h=clamp((pow(luma(b),.7)*.5+max(b.r-b.b,0.)*.7+skin*.35-smoothstep(.6,.9,luma(b))*(1.-smoothstep(.05,.25,sat))*.55)*mix(1.,.45,smoothstep(25.,120.,lin(uv)))*(1.-.7*smoothstep(-.02,.12,b.b-b.r)),0.,1.);
   c=h<.25?mix(vec3(.02,0.,.08),vec3(.35,0.,.55),h*4.):h<.5?mix(vec3(.35,0.,.55),vec3(.9,.1,.15),(h-.25)*4.):h<.75?mix(vec3(.9,.1,.15),vec3(1.,.65,0.),(h-.5)*4.):mix(vec3(1.,.65,0.),vec3(1.,1.,.85),(h-.75)*4.);
   c+=grainN*.03;
  }else if(s==10){
   // POCKET: a handheld screen of about 160 lines in four greens, ordered dithering, the pixel grid faintly visible.
   float B=max(4.,floor(px*4.5));vec2 cell=floor(gl_FragCoord.xy/B);vec3 t=tex((cell+.5)*B*texel);
   float g=clamp(pow(luma(t),.6)*1.1+(bayer4(cell)-.5)*.3,0.,.999);int k=int(g*4.);
   c=k==0?vec3(.06,.22,.06):k==1?vec3(.19,.38,.19):k==2?vec3(.55,.67,.06):vec3(.61,.74,.06);
   vec2 f=fract(gl_FragCoord.xy/B);c*=.88+.12*step(1./B,min(f.x,f.y));
  }else if(s==11){
   // VHS: each line wobbles, a tracking band rolls up the picture, colour smears to the right of what it belongs to, soft and noisy.
   float line=floor(gl_FragCoord.y/(2.*px)),band=fract(time*.06),dy=vUv.y-band,inBand=exp(-dy*dy*900.);
   uv.x+=(sin(line*.7+time*9.)*.0007+(hash(vec2(line,floor(time*30.)))-.5)*.0009+inBand*(hash(vec2(line,time))-.3)*.02);
   vec3 y=tex(uv);float Y=luma(y);vec3 ch=vec3(0.);for(int i=0;i<5;i++)ch+=tex(uv-vec2(float(i)*2.5+3.,0.)*texel*px);ch/=5.;
   c=vec3(Y)+(ch-luma(ch))*1.05;c=mix(vec3(luma(c)),c,.85)*vec3(1.02,.98,1.04);
   c+=grainN*.08+inBand*(hash(gl_FragCoord.xy+time)-.5)*.5;c=c*.92+.04;c*=vig(uv,.5);
  }else if(s==12){
   // SKETCH: paper, pencil hatching that thickens and crosses as it gets darker, a light wash of colour, wobbly outlines.
   float dk=1.-smoothstep(.04,.6,l);vec2 fc=gl_FragCoord.xy/px+vnoise(gl_FragCoord.xy/(9.*px))*3.;
   float h1=step(fract((fc.x+fc.y)/7.),.08+dk*.25)*step(.35,dk),h2=step(fract((fc.x-fc.y)/7.),.08+dk*.2)*step(.6,dk),h3=step(fract(fc.y/4.),.3)*step(.85,dk);
   float ink=max(max(h1,h2),h3)*(.55+.45*dk);vec2 wob=(vec2(vnoise(gl_FragCoord.xy/(14.*px)),vnoise(gl_FragCoord.yx/(14.*px)))-.5)*2.*px;
   ink=max(ink,max(depthEdgeK(uv+wob*texel,1.3*px,1.3,400.),lumEdge(uv+wob*texel,px)*.45));
   vec3 paper=vec3(.96,.94,.88)*(.97+.03*vnoise(gl_FragCoord.xy/(3.*px)));paper=mix(paper,paper*mix(vec3(1.),c/max(l,.05),.5),.18);
   c=mix(paper,vec3(.22,.22,.26),ink*.85);
  }else if(s==13){
   // BLUEPRINT: drafting blue with a fine and a heavy grid, every edge drawn in white, a faint ghost of the light.
   vec2 g=gl_FragCoord.xy/px;float fine=step(fract(g.x/24.),.04)+step(fract(g.y/24.),.04),major=step(fract(g.x/120.),.012)+step(fract(g.y/120.),.012);
   float e=max(depthEdgeK(uv,1.2*px,1.6,400.),lumEdge(uv,px)*.35);
   c=vec3(.06,.2,.42)+vec3(.05,.1,.15)*l*.8+vec3(.1,.16,.22)*min(1.,fine)*.35+vec3(.15,.22,.3)*min(1.,major)*.5;
   c=mix(c,vec3(.86,.93,1.),e);c*=.96+.04*vnoise(gl_FragCoord.xy/(40.*px));
  }else if(s==14){
   // WATERCOLOUR: the picture sampled through a slow wobble, softened and lightened, pigment pooling darker at colour edges, paper grain.
   vec2 w=(vec2(vnoise(gl_FragCoord.xy/(22.*px)),vnoise(gl_FragCoord.xy/(22.*px)+17.))-.5)*texel*5.*px;vec2 o=texel*2.*px;
   vec3 b=(tex(uv+w)*2.+tex(uv+w+vec2(o.x,0.))+tex(uv+w-vec2(o.x,0.))+tex(uv+w+vec2(0.,o.y))+tex(uv+w-vec2(0.,o.y)))/6.;
   b=clamp(mix(vec3(luma(b)),b,1.2),0.,1.);b=1.-(1.-b)*.78;
   b*=1.-lumEdge(uv+w,2.*px)*.14;b*=1.-depthEdge(uv,1.5*px)*.25;
   float paper=vnoise(gl_FragCoord.xy/(2.5*px))*.6+vnoise(gl_FragCoord.xy/(9.*px))*.4;c=b*(.92+.1*paper)*vec3(1.,.99,.96);
  }else if(s==15){
   // STAINED GLASS: panes (a jittered grid of cells fixed on the glass), each one colour from the scene, saturated and backlit, lead between them.
   float S=26.*px;vec2 g=gl_FragCoord.xy/S,i=floor(g);float d1=9.,d2=9.;vec2 best=vec2(0.);
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 n=i+vec2(float(x),float(y)),pt=n+.15+.7*vec2(hash(n),hash(n+31.));float d=length(g-pt);if(d<d1){d2=d1;d1=d;best=pt;}else if(d<d2)d2=d;}
   vec3 t=tex(best*S*texel);t=clamp(mix(vec3(luma(t)),t,1.9),0.,1.);t=t*1.25+.06;
   t*=mix(1.,clamp(luma(c)/max(luma(tex(best*S*texel)),.03),.4,1.6),.35);t*=.85+.3*hash(floor(best*7.));t*=.9+.1*vnoise(gl_FragCoord.xy/(4.*px));
   c=mix(t,vec3(.03,.025,.02),1.-smoothstep(.04,.09,d2-d1));
  }else if(s==16){
   // INFRARED: colour film that sees the near infrared: green and red trade places, so leaves glow crimson and pink, skies sink to blue-black.
   float leaf=smoothstep(.0,.12,c.g-max(c.r,c.b));
   c=vec3(c.g*1.15+leaf*.25,c.r*.9,c.b*.85);c=mix(c,vec3(1.,.4,.55)*luma(c)*1.6,leaf*.35);
   c=smoothstep(vec3(.02),vec3(.9),c);c*=vig(uv,.6);
  }else if(s==17){
   // ASCII: the picture in blocks of 8 pixels, each block one character chosen by its brightness, drawn in the block's own colour.
   float cs=10.*px;vec2 cell=floor(gl_FragCoord.xy/cs);vec3 t=tex((cell+.5)*cs*texel);float g=pow(luma(t),.65);
   int n=g<.12?0:g<.22?4096:g<.32?65600:g<.42?332772:g<.52?15255086:g<.62?23385164:g<.72?15252014:g<.82?13199452:11512810;
   vec2 q=mod(gl_FragCoord.xy/(cs*.5),2.)-1.;q.y=-q.y;
   vec3 hue=clamp(t/max(max(t.r,max(t.g,t.b)),.01),0.,1.);c=glyph(n,q*1.15)*hue*(.35+.9*g)+t*.1;
  }else if(s==18){
   // RISO: two inks, fluorescent pink and blue, each its own halftone screen and slightly off register, on cream paper.
   vec3 cp=tex(uv+vec2(1.5,-1.)*texel*px);float lb=luma(c),lp=luma(cp);
   float ab=smoothstep(.25,.95,(1.-pow(lb,.8))*(.6+.8*(c.b-c.r+.25))),ap=smoothstep(.3,.95,(1.-pow(lp,.8))*(.6+.8*(cp.r-cp.b+.25)));
   vec2 p1=gl_FragCoord.xy/(5.*px),p2=vec2(p1.x*.966-p1.y*.259,p1.x*.259+p1.y*.966)*1.05;
   float db=1.-smoothstep(sqrt(ab)*.5-.08,sqrt(ab)*.5+.08,length(fract(p1)-.5)),dp=1.-smoothstep(sqrt(ap)*.5-.08,sqrt(ap)*.5+.08,length(fract(p2)-.5));
   c=vec3(.97,.94,.88)*mix(vec3(1.),vec3(.0,.42,.78),db*.95)*mix(vec3(1.),vec3(1.,.28,.56),dp*.92);c+=grainN*.05;
  }else if(s==19){
   // GILDED: brightness mapped onto gold, black lacquer in the shadows, leaf seams across the gold, edges catching the light.
   float g=smoothstep(.02,.85,pow(l,.8));
   c=g<.5?mix(vec3(.03,.02,.01),vec3(.55,.34,.08),g*2.):mix(vec3(.55,.34,.08),vec3(1.,.88,.5),g*2.-1.);
   vec2 lf=gl_FragCoord.xy/(38.*px);vec2 f=fract(lf+vnoise(lf*3.)*.15);float seam=1.-smoothstep(0.,.03,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
   c*=1.-seam*.25*g;c*=.92+.12*vnoise(gl_FragCoord.xy/(6.*px));c+=vec3(1.,.9,.6)*lumEdge(uv,px)*.35*g;
  }else if(s==20){
   // MANGA: white paper, solid black shadows, screentone dots for the midtones, black ink outlines.
   float t=smoothstep(.0,.6,pow(l,.75));vec2 p=gl_FragCoord.xy/(3.6*px);p=vec2(p.x+p.y,p.y-p.x)*.7071;
   float tone=t<.18?0.:t>.62?1.:step(.5*sqrt(1.-(t-.18)/.44)+.0,length(fract(p)-.5));
   float e=max(depthEdge(uv,1.3*px),lumEdge(uv,px)*.6);c=vec3(mix(.04,.97,tone*(1.-e)));
  }else if(s==21){
   // MOSAIC: tiles in a running bond, each one colour from the scene, bevelled, with grey grout between.
   float S=10.*px;vec2 g=gl_FragCoord.xy/S;g.x+=step(1.,mod(floor(g.y),2.))*.5;vec2 i=floor(g),f=fract(g);
   vec2 ctr=(i+.5);ctr.x-=step(1.,mod(i.y,2.))*.5;vec3 t=tex(ctr*S*texel);t=clamp(mix(vec3(luma(t)),t,1.3),0.,1.)*(.9+.2*hash(i));
   float gap=1.2*px/S,inside=step(gap,f.x)*step(f.x,1.-gap)*step(gap,f.y)*step(f.y,1.-gap);
   t*=1.+.18*(f.y-.5)-.12*(f.x-.5);c=mix(vec3(.42,.4,.37)*(.9+.1*vnoise(gl_FragCoord.xy)),t,inside);
  }else if(s==22){
   // CRT: a bulging screen with rounded corners, red, green and blue phosphor stripes, scan lines, a little glow.
   vec2 q=uv*2.-1.;q*=1.+vec2(q.y*q.y,q.x*q.x)*vec2(.06,.08);vec2 cu=q*.5+.5;
   if(cu.x<0.||cu.x>1.||cu.y<0.||cu.y>1.){c=vec3(0.);}else{
    c=tex(cu);vec3 gl=(tex(cu+vec2(3.,0.)*texel*px)+tex(cu-vec2(3.,0.)*texel*px))*.5;c=c*1.05+max(gl-.6,0.)*.5;
    float col=mod(floor(gl_FragCoord.x/px),3.);vec3 mask=col<1.?vec3(1.,.45,.45):col<2.?vec3(.45,1.,.45):vec3(.45,.45,1.);
    c*=mask*1.45;c*=.75+.25*sin(cu.y/texel.y/(1.5*px)*3.14159);
    vec2 e=abs(q);float corner=smoothstep(1.,.92,max(e.x,e.y))*smoothstep(1.,.96,length(max(e-.85,0.))/.15);c*=corner*vig(cu,.4);}
  }else if(s==23){
   // POSTER: four inks chosen by tone (and warmth in the middle), bold navy outlines.
   float t=smoothstep(.02,.8,pow(l,.85)),warm=step(0.,c.r-c.b);
   vec3 navy=vec3(.07,.11,.2),red=vec3(.78,.16,.12),teal=vec3(.27,.5,.55),beige=vec3(.86,.74,.56),cream=vec3(.96,.92,.8);
   c=t<.22?navy:t<.48?mix(teal,red,warm):t<.74?beige:cream;
   c=mix(c,navy,max(depthEdge(uv,1.6*px),lumEdge(uv,1.3*px)*.5));c*=.96+.04*vnoise(gl_FragCoord.xy/(2.*px));
  }else if(s==24){
   // UNDERWATER: the picture swims, the red is drunk by the water, nearby surfaces carry moving caustics, distance sinks into blue-green.
   uv+=vec2(sin(vUv.y*28.+time*1.6),cos(vUv.x*22.+time*1.3))*.0022;c=tex(uv);float d=lin(uv);
   c*=vec3(.38,.82,.95);vec2 cp=gl_FragCoord.xy/(22.*px)+time*.15;float ca=pow(1.-abs(vnoise(cp)-vnoise(cp*1.6+3.1-time*.1)),10.);
   c+=vec3(.5,.9,1.)*ca*(.06+.5*luma(c))*(1.-smoothstep(4.,25.,d));c=mix(c,vec3(.02,.2,.28),smoothstep(3.,45.,d)*.85);
   c*=1.-.35*vUv.y*vUv.y+.15*(1.-vUv.y);
  }else if(s==25){
   // NEGATIVE: every tone reversed and seen through the film's orange base.
   c=(1.-c)*vec3(.98,.62,.4)+vec3(.04,.02,0.);c+=grainN*.06;
  }else if(s==26){
   // GLITCH: mostly clean, but every few frames some bands of blocks slip sideways with their colours pulled apart.
   float fr=floor(time*10.),burst=step(.55,hash(vec2(fr,7.)));vec2 blk=floor(gl_FragCoord.xy/(vec2(48.,14.)*px));
   float hit=burst*step(.82,hash(blk+fr));float sh=(hash(vec2(blk.y,fr))-.5)*.08*hit;
   vec2 o=vec2(.004+.01*hit,0.);c=vec3(tex(uv+vec2(sh,0.)+o).r,tex(uv+vec2(sh,0.)).g,tex(uv+vec2(sh,0.)-o).b);
   c=mix(c,floor(c*4.)/4.,hit*.6);c*=.97+.03*sin(gl_FragCoord.y/px*1.3);
  }else if(s==27){
   // CROSS-STITCH: a cross of thread in each 7 px square, coloured from the scene (a limited set of threads), on woven cloth.
   float S=9.*px;vec2 cell=floor(gl_FragCoord.xy/S),f=fract(gl_FragCoord.xy/S)-.5;vec3 t=tex((cell+.5)*S*texel);
   t=floor(clamp(mix(vec3(luma(t)),t,1.25),0.,1.)*6.+.5)/6.;
   float d1=abs(f.x-f.y),d2=abs(f.x+f.y),w=.21,a=1.-smoothstep(w-.05,w+.05,d1),b=1.-smoothstep(w-.05,w+.05,d2),edge=step(max(abs(f.x),abs(f.y)),.44);
   vec3 cloth=vec3(.92,.89,.82)*(.94+.06*step(.5,fract(gl_FragCoord.x/(2.*px)))*step(.5,fract(gl_FragCoord.y/(2.*px))));
   float th=max(a*(1.-b*.4),b)*edge;c=mix(cloth,t*(.92+.25*(b>a?f.x+f.y:f.x-f.y)),th);
  }else if(s==28){
   // CONTOUR: a survey of distance: a line every so far from the eye (spacing grows with distance), heavier every fifth, coloured near to far over a dark ghost of the scene.
   float d=lin(uv),k=log2(d)*12.,w=fwidth(k);float ln=1.-smoothstep(.5*w,1.5*w,abs(fract(k+.5)-.5)),major=1.-smoothstep(.8*w,2.*w,abs(fract(k/5.+.5)-.5)*5.);
   vec3 hue=mix(vec3(1.,.55,.2),vec3(.25,.6,1.),smoothstep(1.,7.,log2(d)));
   c=vec3(.02,.03,.05)+c*.22+hue*max(ln*.7,major*1.2);
  }else if(s==29){
   // KALEIDOSCOPE: eight mirrored wedges round the centre, turning slowly, gently breathing in and out, the rim shifting hue.
   vec2 q=(uv-.5)*vec2(aspect,1.);float r=length(q)*(1.+.08*sin(time*.4)),a=atan(q.y,q.x)+time*.12,seg=.7854;a=mod(a,seg);a=abs(a-seg*.5);
   vec2 m=mirror(vec2(cos(a),sin(a))*r/vec2(aspect,1.)*1.3+.5);c=tex(m);c=mix(c,hueRot(c,r*4.+time*.3),.6);c=clamp(mix(vec3(luma(c)),c,1.4),0.,1.);
  }else if(s==30){
   // LIQUID: the picture sampled through two layers of slow flowing noise, colour turning round the wheel with the flow.
   vec2 f1=vec2(vnoise(uv*3.+time*.15),vnoise(uv*3.+5.3-time*.13));vec2 f2=vec2(vnoise(uv*6.+f1*2.+time*.1),vnoise(uv*6.+f1*2.+9.1));
   c=tex(mirror(uv+(f2-.5)*.09));c=hueRot(c,time*.35+f2.x*4.);c=clamp(mix(vec3(luma(c)),c,1.6),0.,1.);
  }else if(s==31){
   // TRAILS: the last frame, drawn a touch smaller and turned, its colour moved on, kept wherever it is brighter than now.
   vec2 q=(uv-.5)*vec2(aspect,1.);float ra=.006;q=mat2(cos(ra),-sin(ra),sin(ra),cos(ra))*q*1.012;vec3 p=texture2D(tPrev,q/vec2(aspect,1.)+.5).rgb;
   p=hueRot(p,.09)*.94;c=clamp(mix(vec3(luma(c)),c,1.3),0.,1.);c=fresh>.5?c:max(c,p);
  }else if(s==32){
   // PULSE: rings of rainbow travelling outwards through depth from the eye, near things swelling and settling.
   float d0=lin(uv);vec2 q=uv-.5;uv=.5+q*(1.-.025*sin(time*1.4)*(1.-smoothstep(1.,15.,d0)));c=tex(uv);float d=lin(uv);
   float ph=log2(d)*1.6-time*.6;float ring=pow(.5+.5*sin(ph*6.2832),8.);
   c=hueRot(c,ph*.8)*(.75+.25*sin(ph*3.14))+hsv(fract(ph*.25),.9,1.)*ring*.7*(1.-smoothstep(100.,600.,d));
  }else if(s==33){
   // DROSTE: in log-polar space the picture repeats every scale of three and climbs one step per turn, so it spirals inside itself; the spiral drifts inwards.
   float K=log(3.);vec2 q=(uv-.5)*vec2(aspect,1.);float r=length(q)+1e-5,a=atan(q.y,q.x);
   float lr=mod(log(r)+time*.18+a/6.2832*K,K)-K;vec2 q2=vec2(cos(a),sin(a))*exp(lr)*.95;c=tex(mirror(q2/vec2(aspect,1.)+.5));
   c=mix(c,hueRot(c,floor((log(r)+time*.18+a/6.2832*K)/K)*.9),.35);
  }else if(s==34){
   // FRACTURE: big shards of a broken mirror, each showing the picture from a slightly different place, turned and tinted, with bright cracks.
   float S=150.*px;vec2 g=gl_FragCoord.xy/S,i=floor(g);float d1=9.,d2=9.;vec2 best=vec2(0.);
   for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 n=i+vec2(float(x),float(y)),pt=n+.5+.42*sin(vec2(hash(n),hash(n+17.))*6.28+time*.25);float d=length(g-pt);if(d<d1){d2=d1;d1=d;best=n;}else if(d<d2)d2=d;}
   vec2 h=vec2(hash(best),hash(best+5.))-.5;float ra=h.x*.7+sin(time*.3+h.y*6.)*.08;vec2 q=(uv-.5)*vec2(aspect,1.);q=mat2(cos(ra),-sin(ra),sin(ra),cos(ra))*q*(1.+h.y*.6)+h*.18;
   c=hueRot(tex(mirror(q/vec2(aspect,1.)+.5)),h.x*4.+time*.1);float crack=1.-smoothstep(.0,.05,d2-d1);c=mix(c,hsv(fract(d1+time*.1),.4,1.),crack*.85);
  }else if(s==35){
   // FOLD: the picture above a wavering fold line is the ground below it mirrored, curling overhead, cooler in colour.
   float fold=.5+.035*sin(vUv.x*5.+time*.6);if(uv.y>fold){float t=uv.y-fold;uv=vec2(.5+(uv.x-.5)*(1.-t*.6),fold-t*1.15);c=hueRot(tex(mirror(uv)),.6+t*2.);c*=.9;}
   c+=vec3(.6,.8,1.)*exp(-abs(vUv.y-fold)*260.)*.4;
  }else if(s==36){
   // ACID: hue from brightness and distance, flowing, at full colour; thin black lines where the picture breaks.
   float d=lin(uv);float hh=fract(pow(l,.7)*2.2+log2(d)*.35-time*.12);c=hsv(hh,.9,.25+.8*pow(l,.6));c=mix(c,c*.1,depthEdge(uv,1.2*px)*.8);
  }else if(s==37){
   // WARP: samples pulled in along the line to the centre, each one a little further round the hue wheel, the stretch surging and easing.
   vec2 q=uv-.5;float k=.12+.1*sin(time*.5);vec3 acc=vec3(0.);for(int i=0;i<12;i++){float t=float(i)/12.;acc+=hueRot(tex(.5+q*(1.-t*k)),t*1.2+time*.3);}c=acc/12.;
   c=clamp(mix(vec3(luma(c)),c,1.5),0.,1.)*(1.+.3*length(q));
  }else if(s==38){
   // DRIP: last frame pulled down a few pixels (more in some columns than others) and kept over most of this one, so colour runs.
   float col=floor(gl_FragCoord.x/(6.*px)),sp=(1.+4.*vnoise(vec2(col*.37,time*.4)))*px;vec3 p=texture2D(tPrev,uv+vec2(0.,sp*texel.y)).rgb;
   c=clamp(mix(vec3(luma(c)),c,1.3),0.,1.);c=fresh>.5?c:mix(c,max(p,c*.7),.86);
  }else if(s==39){
   // OP ART: two sets of rings, one moving, their phase bent by brightness and distance; the interference draws the world in black and white.
   vec2 q=(uv-.5)*vec2(aspect,1.),q2=q-vec2(.25*sin(time*.21),.15*cos(time*.17));float d=lin(uv);
   float ph=length(q)*90.-time*1.5+pow(l,.7)*14.+log2(d)*2.,ph2=length(q2)*84.+time;float v=step(0.,sin(ph))+step(0.,sin(ph2));
   c=mix(vec3(.04),vec3(.96),mod(v,2.));c=mix(c,c*.6+tex(uv)*.6,.35);
  }else if(s==40){
   // MULTIVERSE: the picture tiled (mirrored where tiles meet) at a slowly breathing scale, every tile turned to its own hue.
   float z=2.2+.6*sin(time*.18);vec2 g=(uv-.5)*z+.5;vec2 cell=floor(g);c=hueRot(tex(mirror(g)),cell.x*1.3+cell.y*2.1+time*.2);
   c*=.92+.08*step(.015,min(fract(g.x),fract(g.y)));
  }else if(s==41){
   // TUNNEL: polar coordinates: round the screen is across the picture, distance from the centre is along it; you fall forever.
   vec2 q=(uv-.5)*vec2(aspect,1.);float r=length(q)+1e-4,a=atan(q.y,q.x);vec2 t=vec2(a/3.14159+time*.03,.35/r+time*.3);
   c=tex(mirror(t));c=hueRot(c,t.y*.6);c*=smoothstep(.02,.3,r);
  }else if(s==42){
   // PLASMA: four drifting sine fields summed into a hue, poured over the scene like lava-lamp light.
   vec2 p=uv*vec2(aspect,1.)*3.;float v=sin(p.x+time*.7)+sin(p.y*1.3+time*.5)+sin((p.x+p.y)*.8+time*.4)+sin(length(p-1.5)*2.-time*.6);
   vec3 col=hsv(v*.12+time*.04,.75,1.);c=c*col*1.7+col*.07;
  }else if(s==43){
   // ECHO: red is this frame, green and blue lean on the frames before, so anything moving splits into colour.
   vec3 p=texture2D(tPrev,.5+(uv-.5)*.996).rgb;c=fresh>.5?c:vec3(c.r,mix(c.g,p.g,.8),mix(c.b,p.b,.92));
  }else if(s==44){
   // FRACTAL: each pixel's point iterated through a Julia set whose constant drifts; the picture is read where it lands, shaded by how long it took to escape.
   vec2 z=(uv-.5)*vec2(aspect,1.)*2.4,k=vec2(-.79+.06*sin(time*.11),.16+.06*cos(time*.09));float n=0.;
   for(int i=0;i<28;i++){z=vec2(z.x*z.x-z.y*z.y,2.*z.x*z.y)+k;if(dot(z,z)>16.)break;n+=1.;}
   c=tex(mirror(z*.22+.5));c=hueRot(c,n*.25+time*.15)*(.6+.6*n/28.);c=clamp(mix(vec3(luma(c)),c,1.4),0.,1.);
  }else if(s==45){
   // TWIRL: the centre of the picture turned further than its edge, winding one way then the other, a faint spiral of hue.
   vec2 q=(uv-.5)*vec2(aspect,1.);float r=length(q),ang=(1.-smoothstep(0.,.75,r))*3.2*sin(time*.3);q=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*q;
   c=tex(mirror(q/vec2(aspect,1.)+.5));c=mix(c,hueRot(c,ang*1.5+sin(atan(q.y,q.x)*5.+log(r+.01)*10.-time*2.)*.6),.55);
  }else if(s==46){
   // ASTRAL: where it is dark (or pale distant sky) the scene opens onto a slowly drifting nebula with twinkling stars; every edge of the world glows.
   float d=lin(uv),sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
   float mask=max(1.-smoothstep(.03,.22,l),smoothstep(25.,60.,d)*(1.-smoothstep(.05,.2,sat))*smoothstep(.45,.8,l));
   vec2 g=gl_FragCoord.xy/(260.*px)+vec2(time*.01,0.);float n=vnoise(g)*.5+vnoise(g*2.1+3.)*.25+vnoise(g*4.3+7.)*.15+vnoise(g*9.+1.)*.1;
   vec3 neb=hsv(.6+n*.26+.04*sin(time*.05),.75,pow(n,2.6)*1.5);float st=step(.9965,hash(floor(gl_FragCoord.xy/(2.*px))));neb+=st*(.6+.4*sin(time*3.+hash(floor(gl_FragCoord.xy/(2.*px)))*30.));
   c=mix(c*1.05,neb,mask)+mix(vec3(.2,.9,1.),vec3(1.,.3,.9),.5+.5*sin(time*.4))*depthEdge(uv,1.3*px)*.5;
  }else if(s==47){
   // PRISM: red, green and blue read from three points circling one another, red a touch larger and blue a touch smaller.
   float a=time*.5,r0=.012*(1.+.5*sin(time*.7));vec2 k=vec2(1./aspect,1.)*r0;
   c=vec3(tex(.5+(uv-.5)*1.012+k*vec2(cos(a),sin(a))).r,tex(uv+k*vec2(cos(a+2.094),sin(a+2.094))).g,tex(.5+(uv-.5)*.988+k*vec2(cos(a+4.189),sin(a+4.189))).b);
   c=clamp(mix(vec3(luma(c)),c,1.3),0.,1.);
  }else if(s==48){
   // RIPPLE: a drop every four seconds at a wandering spot; the ring spreads and fades, bending the picture and catching the light.
   vec2 q=(uv-.5)*vec2(aspect,1.);vec2 disp=vec2(0.);float shine=0.;
   for(int i=0;i<2;i++){float tt=time*.25+float(i)*.5,cyc=floor(tt),t=fract(tt)*4.;vec2 m=(vec2(hash(vec2(cyc,float(i))),hash(vec2(cyc,float(i)+9.)))-.5)*vec2(aspect,1.)*.7;
    vec2 v=q-m;float r=length(v)+1e-4,w=exp(-pow((r-t*.35)*7.,2.))*(1.-t/4.);float wave=sin((r-t*.35)*90.);disp+=v/r*wave*w*.012;shine+=max(wave,0.)*w;}
   c=tex(uv+disp/vec2(aspect,1.))+shine*.12;
  }else if(s==49){
   // VORTEX: last frame turned and drawn a little bigger (pulled in), shifted round the hue wheel, mixed over most of this one.
   vec2 q=(uv-.5)*vec2(aspect,1.);float ra=.03;q=mat2(cos(ra),-sin(ra),sin(ra),cos(ra))*q*.982;vec3 p=texture2D(tPrev,q/vec2(aspect,1.)+.5).rgb;
   c=fresh>.5?c:mix(c,hueRot(p,.06),.72);
  }else if(s==50){
   // PIXEL SORT: each pixel looks up its column; the brightest pixel above the threshold within reach (reach differs per column) pours down over it.
   float thr=.55+.12*sin(time*.3),col=floor(gl_FragCoord.x/(2.*px)),reach=8.+24.*hash(vec2(col,floor(time*.5)));vec3 best=c;float bl=luma(c);
   for(int i=1;i<32;i++){if(float(i)>reach)break;vec3 t=tex(uv+vec2(0.,float(i)*2.*px*texel.y));float tl=luma(t)*(1.-float(i)/40.);if(luma(t)>thr&&tl>bl){best=t;bl=tl;}}
   c=best;
  }else if(s==51){
   // OIL SLICK: how steeply a surface turns away (from the depth's screen slope) and its distance give a thin-film band of colour that drifts.
   float d=lin(uv),sl=length(vec2(dFdx(d),dFdy(d)))/d;float t=sl*25.+log2(d)*.6+time*.08;vec3 film=hsv(fract(t),.75,1.);
   c=c*.5+film*c*.9+film*.08*(1.-smoothstep(150.,500.,d));
  }else if(s==52){
   // MAGIC EYE: a random-dot stereogram: walking left one period at a time, each step shortened by how near the scene is there; the pattern is read in period space.
   float P=floor(96.*px),x=gl_FragCoord.x;
   for(int i=0;i<20;i++){if(x<P)break;float d=lin(vec2(x*texel.x,uv.y));x-=P-P*.28*(1.-smoothstep(1.5,45.,d));}
   vec2 pc=vec2(mod(x,P),gl_FragCoord.y);vec3 dots=hsv(vnoise(pc/(7.*px))*.7+vnoise(pc/(29.*px)+3.)*.5,.75,.35+.65*vnoise(pc/(2.5*px)));
   c=mix(dots,c,.18);
  }else if(s==53){
   // HOLOGRAM: brightness and edges in cyan on near-black, fine scan lines and a soft band drifting upwards.
   float e=max(depthEdge(uv,1.2*px),lumEdge(uv,px)*.6);float band=exp(-pow((fract(vUv.y-time*.12)-.5)*9.,2.));
   c=vec3(0.,.03,.06)+vec3(.15,.75,1.)*(pow(l,.8)*.7+e*.9)*(.8+.2*sin(gl_FragCoord.y/px*2.1))*(1.+band*.6);
  }else if(s==54){
   // SOLARIZE: each channel folded at the middle (highlights turn back towards dark), stretched, its hue wandering.
   c=1.-abs(1.-2.*c);c=smoothstep(.05,.95,c);c=hueRot(c,time*.12+l*2.);
  }else if(s==55){
   // BREATHE: distance drives a slow wave that pushes the picture in and out from the centre, strongest close by.
   float d=lin(uv);float w=sin(d*1.1-time*1.4)*(1.-smoothstep(4.,60.,d));uv+=(uv-.5)*w*.025+vec2(0.,sin(d*2.+time*1.1)*.003*(1.-smoothstep(4.,60.,d)));
   c=tex(uv);c=mix(c,hueRot(c,w*.6),.5);
  }else if(s==56){
   // BLACK HOLE: a lens that drifts slowly: light passing near is bent inwards (more the closer it passes), inside the horizon is black, a hot ring turns round it.
   vec2 m=.5+vec2(.2*sin(time*.11),.12*cos(time*.13));vec2 q=(uv-m)*vec2(aspect,1.);float r=length(q)+1e-4,R=.065;
   vec2 b=uv-normalize(q)/vec2(aspect,1.)*min(R*R*5./r,.4);c=tex(mirror(b));
   float ang=atan(q.y,q.x);float ring=exp(-pow((r-R*1.35)/(R*.25),2.))*(.6+.4*vnoise(vec2(ang*3.+time*1.5,r*30.)));
   c=c*smoothstep(R*.95,R*1.05,r)+mix(vec3(1.,.45,.1),vec3(1.,.2,.7),.5+.5*sin(ang+time))*ring*1.4;
  }else if(s==57){
   // CUBIST: two crossing grids of tilted lines cut the screen into angular planes; each plane reads the picture from its own offset, in flat tones with a dark seam.
   vec2 f=gl_FragCoord.xy/px;vec2 a=mat2(.88,-.47,.47,.88)*f/80.,b=mat2(.64,.77,-.77,.64)*f/110.;vec2 ia=floor(a),ib=floor(b);vec2 id=ia+ib*31.7;
   vec2 o=(vec2(hash(id),hash(id+7.))-.5)*.06;vec3 t=tex(mirror(uv+o));float tl=luma(t);t=t*(floor(tl*5.+.5)/5.+.05)/(tl+.05);
   t*=.82+.36*hash(id+3.);float seam=min(min(fract(a.x),1.-fract(a.x)),min(fract(b.y),1.-fract(b.y)))*80.;c=mix(vec3(.08,.06,.05),clamp(mix(vec3(luma(t)),t,1.3),0.,1.),smoothstep(.8,1.8,seam));
  }else if(s==58){
   // DISCO: the room dimmed, round spots of colour from a mirror ball sliding across in a slow arc.
   float ang=time*.15;vec2 p=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*(gl_FragCoord.xy/px-vec2(640.,360.))+vec2(time*25.,0.);vec2 cell=floor(p/58.);float on=step(.45,hash(cell));
   float spot=on*smoothstep(.32,.18,length(fract(p/58.)-.5));vec3 col=hsv(hash(cell+4.),.55,1.);c=c*.45+spot*col*(.35+c*1.2);
  }else if(s==59){
   // AURORA: three layers of bright curtains with fine vertical rays, waving slowly, green below and violet at the top, laid over the dark and the sky.
   float d=lin(uv),sat=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));float mask=max(1.-smoothstep(.05,.35,l),smoothstep(25.,60.,d)*(1.-smoothstep(.05,.2,sat))*smoothstep(.4,.8,l));
   vec3 au=vec3(0.);for(int i=0;i<3;i++){float fi=float(i),x=vUv.x*aspect*(1.+fi*.4)+fi*3.1,y0=.62+fi*.08+.08*sin(x*1.6+time*.25+fi);
    float band=exp(-pow((vUv.y-y0)*(5.-fi),2.))*smoothstep(y0-.25,y0,vUv.y);float rays=.4+.6*pow(vnoise(vec2(x*28.,time*.4+fi)),1.5);
    au+=mix(vec3(.1,1.,.5),vec3(.7,.25,1.),smoothstep(y0-.05,y0+.15,vUv.y))*band*rays*(.6-fi*.12);}
   c=c*(1.-.35*mask)+au*mask*1.3;
  }else if(s==60){
   // SLIT SCAN: only a narrow column at the sweeping line takes the new frame; the rest is kept from before, so movement stretches into shapes.
   float sc=fract(time*.3),band=step(abs(vUv.x-sc),.012);vec3 p=texture2D(tPrev,uv).rgb;c=fresh>.5?c:mix(p,c,band);c+=vec3(.6,.9,1.)*exp(-abs(vUv.x-sc)*aspect*900.)*.5*(1.-fresh);
  }else if(s==61){
   // RORSCHACH: the left half mirrored onto the right, thresholded into ink with a soft, bleeding edge that drifts; a hint of colour in the ink.
   vec2 m=vec2(.5-abs(uv.x-.5),uv.y);vec3 t=tex(m);float av=.02;for(int i=0;i<8;i++){float an=float(i)*.785;av+=luma(tex(m+vec2(cos(an)/aspect,sin(an))*.12))/8.;}
   float v=luma(t)/(luma(t)+av)+(vnoise(gl_FragCoord.xy/(18.*px))-.5)*.08,th=.46+.05*sin(time*.35);
   float ink=1.-smoothstep(th-.03,th+.03,v);c=mix(vec3(.95,.91,.83)*(.96+.04*vnoise(gl_FragCoord.xy/(3.*px))),mix(vec3(.08,.05,.12),t*.4,.25),ink);
  }else if(s==62){
   // HYPNOSIS: a two-armed logarithmic spiral turning inwards; one arm shows the world, the other its negative turned round the hue wheel.
   vec2 q=(uv-.5)*vec2(aspect,1.);float r=length(q)+1e-4,a=atan(q.y,q.x),sp=sin(a*2.+log(r)*12.-time*2.2);
   vec3 neg=hueRot(1.-c,1.+time*.1)*.95;c=mix(neg,c,smoothstep(-.08,.08,sp))*(1.-.5*exp(-abs(sp)*25.));
  }else if(s==63){
   // STOP MOTION: a new frame eight times a second (held in between), with a grain of paper and a little extra colour.
   vec3 p=texture2D(tPrev,uv).rgb;if(fresh>.5||hold<.5){c=clamp(mix(vec3(luma(c)),c,1.25),0.,1.)*(.97+.06*vnoise(gl_FragCoord.xy/(2.*px)+time*13.));}else c=p;
  }else if(s==64){
   // PAPERCUT: distance cut into layers; a layer nearer than this one just up and to the left casts a shadow here; each layer flat-tinted, a pale cut edge, paper fibre.
   float d=lin(uv),ly=floor(log2(d)*2.);float ls=floor(log2(lin(uv+vec2(-4.,5.)*px*texel))*2.),le=floor(log2(lin(uv+vec2(1.5,0.)*px*texel))*2.);
   vec3 t=clamp(mix(vec3(luma(c)),c,1.3),0.,1.);t=floor(t*4.+.5)/4.;t=mix(t,hsv(fract(ly*.07+.05),.35,.95),.28);
   t*=ls<ly?.55:1.;t=mix(t,vec3(1.,.98,.94),step(.5,abs(le-ly))*.7);c=t*(.95+.06*vnoise(gl_FragCoord.xy/(2.*px)));
  }else if(s==65){
   // MIRROR HALL: the picture inside nested frames, each 0.62 the size of the last, gliding in; gilt frames between them, each level its own hue.
   float b=max(abs(uv.x-.5),abs(uv.y-.5))*2.+1e-4,z=pow(.62,fract(time*.12)),bb=b*z,n=floor(log(bb)/log(.62)),sc=z*pow(.62,-n);
   vec2 u2=.5+(uv-.5)*sc;c=hueRot(tex(mirror(u2)),n*.7);float fb2=bb*pow(.62,-n);float fr=smoothstep(.9,.93,fb2);c=mix(c,vec3(.85,.65,.25)*(.7+.3*sin(fb2*120.)),fr);
  }else if(s==66){
   // X-RAY: brightness turned over into a pale blue plate, edges burning white, the darkest things glowing.
   float e=max(depthEdge(uv,1.2*px),lumEdge(uv,px)*.7);c=vec3(.02,.04,.07)+vec3(.55,.8,1.)*pow(1.-l,1.6)*.55+vec3(.9,.97,1.)*e*.9;
  }else if(s==67){
   // HEX GRID: hexagon cells (axial rounding), each a small lens bulging the picture about its centre; a wave of tint and bulge runs out from the middle.
   vec2 f=(gl_FragCoord.xy/px)/46.;vec2 r=vec2(1.,1.732),h=r*.5;vec2 a=mod(f,r)-h,b=mod(f-h,r)-h;vec2 g=dot(a,a)<dot(b,b)?a:b;vec2 ctr=f-g;
   float wv=sin(length(ctr-vec2(640.,360.)/46.)*.5-time*1.6);vec2 cuv=ctr*46.*px*texel;float k=.35+.25*wv;vec2 su=cuv+(uv-cuv)*(1.-k*(1.-dot(g,g)*3.));
   c=hueRot(tex(su),wv*.5+hash(ctr)*.4);float hd=max(dot(abs(g),vec2(.5,.866)),abs(g.x));c*=1.-.65*smoothstep(.44,.5,hd);
  }else if(s==68){
   // LAVA LAMP: a metaball field of six blobs drifting up and wrapping; inside, warm translucent colour with the world glowing through; a bright rim.
   vec2 q=vUv*vec2(aspect,1.);float fld=0.;for(int i=0;i<6;i++){float fi=float(i);vec2 bp=vec2(fract(fi*.37+.1*sin(time*.2+fi))*aspect,fract(time*(.03+fi*.006)+fi*.21)*1.4-.2);fld+=(.012+.006*sin(fi))/dot(q-bp,q-bp);}
   float inside=smoothstep(.9,1.1,fld),rim=exp(-pow((fld-1.)*4.,2.));vec3 lamp=mix(vec3(1.,.25,.1),vec3(1.,.75,.2),clamp(fld-1.,0.,1.));
   c=mix(c*.75,lamp*(.35+c*.9),inside*.8)+rim*vec3(1.,.6,.3)*.5;
  }else if(s==69){
   // CODE RAIN: 10 px cells; each column has a falling head and a fading tail; each cell shows a glyph that changes now and then, as bright as the scene and the tail allow.
   float cw=10.*px;vec2 cell=floor(gl_FragCoord.xy/cw),lp=fract(gl_FragCoord.xy/cw)*2.3-1.15;float sp=.4+hash(vec2(cell.x,1.))*.9,head=fract(time*sp*.25+hash(vec2(cell.x,7.)));
   float y=1.-cell.y*cw*texel.y;float tail=fract(head-y);tail=exp(-tail*7.);vec3 sc=tex((cell+.5)*cw*texel);int gi=int(hash(cell+floor(time*(2.+hash(cell)*4.)))*14.);
   int G[14]=int[14](0x1F8C63F,0x23F8C62,0x1F0BA1F,0x0E4211C,0x1FC213F,0x1151151,0x0A9F2A0,0x1C4E471,0x0E8E8E8,0x1F1111F,0x0477C40,0x15556AA,0x1E94A5E,0x1188E31);
   float gl=glyph(G[gi],lp);c=vec3(.2,1.,.45)*gl*(.25+sqrt(luma(sc))*1.1)*(.25+tail*1.5)+vec3(.8,1.,.85)*gl*step(.97,tail)+vec3(0.,.04,.02)+sc*.08;
  }else if(s==70){
   // WORMHOLE: inside a radius the picture is read in tunnel space (depth from 1/r), turning; bright rings run down the throat; outside, the world bends in towards it.
   vec2 q=(uv-.5)*vec2(aspect,1.);float r=length(q)+1e-4,a=atan(q.y,q.x),R=.32;
   if(r<R){float z=.15/r+time*.6,an=a/6.2832+time*.05+.1/r;c=tex(mirror(vec2(fract(an)*2.,fract(z*.3))));c=hueRot(c,z*.3)*smoothstep(0.,.08,r)+vec3(.6,.8,1.)*exp(-pow(fract(z)-.5,2.)*80.)*.4;}
   else{vec2 b=uv-normalize(q)/vec2(aspect,1.)*.06*R/r;c=tex(mirror(b));}
   c+=vec3(.5,.7,1.)*exp(-pow((r-R)*60.,2.))*.8;
  }else if(s==71){
   // CHROMA STORM: red, green and blue displaced by three different waves sweeping across the screen.
   float t=time;vec2 k=vec2(1./aspect,1.)*.018;float w1=sin(vUv.y*9.+t*1.3+sin(vUv.x*4.+t)),w2=sin(vUv.x*7.-t*1.1+sin(vUv.y*5.-t*.7)),w3=sin((vUv.x+vUv.y)*6.+t*.9);
   c=vec3(tex(uv+k*vec2(w1,w3)).r,tex(uv+k*vec2(w2,-w1)).g,tex(uv-k*vec2(w3,w2)).b);c=clamp(mix(vec3(luma(c)),c,1.4),0.,1.);
  }else if(s==72){
   // TOPO MAP: height in the world (from depth and the camera's view of the screen row) drawn as contours that crawl; scene dimmed beneath, lines in a hue by height.
   float d=lin(uv);float hgt=(.5-uv.y)*d*.8+d*.05;float v=hgt*1.4-time*.3;float lw=fwidth(v);float line=1.-smoothstep(lw*.5,lw*1.5,abs(fract(v+.5)-.5));
   float major=1.-smoothstep(lw,lw*2.2,abs(fract(v/5.+.5)-.5)*5.);float fade=1.-smoothstep(.12,.35,lw);c=c*.4+hsv(fract(hgt*.04+.55),.7,1.)*max(line*.7,major)*fade;
  }else if(s==73){
   // SHATTER: screen-fixed Voronoi shards; each slides and turns away from the centre and back on a slow cycle; cracks between shards catch the light.
   vec2 f=gl_FragCoord.xy/px/90.;vec2 ip=floor(f);float d1=9.,d2=9.;vec2 id=ip,ctr=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=ip+vec2(x,y);vec2 pp=o+vec2(hash(o),hash(o+5.));float dd=length(f-pp);if(dd<d1){d2=d1;d1=dd;id=o;ctr=pp;}else if(dd<d2)d2=dd;}
   float cyc=.5-.5*cos(time*.4+hash(id)*1.5);vec2 cuv=ctr*90.*px*texel;vec2 out2=normalize(cuv-.5+1e-4)*.03*cyc;float ang=(hash(id+2.)-.5)*.25*cyc;vec2 lq=(uv-cuv)*vec2(aspect,1.);lq=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*lq;
   c=tex(mirror(cuv+lq/vec2(aspect,1.)-out2));c*=.9+.2*hash(id+9.)*cyc;c=mix(vec3(.85,.92,1.),c,mix(1.,smoothstep(.006,.022,d2-d1),.35+.6*cyc));
  }else if(s==74){
   // HYPERSPACE: polar star streaks that lengthen and speed up in pulses, laid over the world, which stretches outwards from the middle.
   vec2 q=(uv-.5)*vec2(aspect,1.);float r=length(q)+1e-4,a=atan(q.y,q.x);float pulse=.5+.5*sin(time*.5);vec3 w=vec3(0.);
   for(int i=0;i<6;i++){w+=tex(.5+(uv-.5)*(1.-float(i)*.012*pulse));}c=w/6.;
   float seg=floor(a*60.);float sp=hash(vec2(seg,1.)),z=fract(sp*7.+time*(.3+sp*.5)*(1.+pulse));float st=exp(-pow((r-z*1.1)/(.02+z*.12*pulse),2.))*(1.-smoothstep(.04,.14,abs(fract(a*60.)-.5)));
   c+=vec3(.75,.85,1.)*st*step(.6,sp)*1.5;
  }else if(s==75){
   // BLOOM ROT: a wide 16-tap ring of the bright parts added back as a soft halo, turned round the hue wheel slowly.
   vec3 b=vec3(0.);for(int i=0;i<16;i++){float an=float(i)*2.4,rr=.02+.06*fract(float(i)*.618);vec3 t=tex(uv+vec2(cos(an)/aspect,sin(an))*rr);b+=t*smoothstep(.45,.95,luma(t));}
   float bl=luma(b/16.);c=c*.8+hsv(fract(time*.04+bl*.6+vUv.x*.15),.8,1.)*min(bl*3.,.9);
  }else if(s==76){
   // MANDALA: twelve mirrored wedges turning, the scene read further out as you go in (so the centre is the horizon), a pulsing glowing core.
   vec2 q=(uv-.5)*vec2(aspect,1.);float r=length(q),a=atan(q.y,q.x)+time*.08;float w=6.2832/12.;a=abs(mod(a,w)-w*.5);
   vec2 s2=vec2(cos(a),sin(a))*(.15+r*1.3);c=tex(mirror(.5+s2*vec2(1./aspect,1.)+vec2(.0,.05*sin(time*.2))));c=hueRot(c,r*3.-time*.2);
   c+=vec3(1.,.8,.5)*exp(-r*r*120.)*(.6+.4*sin(time*1.3));c*=1.-.5*smoothstep(.45,.75,r);
  }else if(s==77){
   // FISHEYE: barrel distortion that breathes; red and blue sampled at slightly different strengths for a rim fringe; dark round edge.
   vec2 q=(uv-.5)*vec2(aspect,1.);float r2=dot(q,q),k=.35+.25*sin(time*.6);vec2 b=q*max(1.-k*r2,.35)/(1.-k*.25);
   c=vec3(tex(mirror(b*1.01/vec2(aspect,1.)+.5)).r,tex(mirror(b/vec2(aspect,1.)+.5)).g,tex(mirror(b*.99/vec2(aspect,1.)+.5)).b);c*=1.-.85*smoothstep(.75,1.05,sqrt(r2));
  }else if(s==78){
   // ZEBRA: stripes whose phase is the brightness plus distance, so they flow round shapes; black and white with a tint of the scene.
   float d=lin(uv);float ph=l*14.+log2(d)*3.+time*.8+(gl_FragCoord.x+gl_FragCoord.y)/px*.02;float st=smoothstep(-.15,.15,sin(ph*3.1416));c=mix(vec3(.04),mix(vec3(.96),c,.25),st);
  }else if(s==79){
   // SMEAR: feedback; the last frame shifted sideways by how much it differs from this one, kept where they differ (motion leaves a horizontal streak).
   vec3 p=texture2D(tPrev,uv+vec2(.004,0.)).rgb;float df=length(p-c);c=fresh>.5?c:mix(c,p,clamp(df*2.2,0.,.82));
  }else if(s==80){
   // SPECTRUM: log distance as a rainbow band flowing outwards, multiplied into the scene's brightness, sky left pale.
   float d=lin(uv);vec3 rb=hsv(fract(log2(d)*.35-time*.12),.8,1.);c=rb*(.25+l*1.2);
  }else if(s==81){
   // SLIDE PUZZLE: a 6x4 grid; alternate rows slide one way and columns the other in turn, each move eased; thin dark seams.
   vec2 g=vec2(6.,4.);float ph=time*.25,step0=floor(ph),e=smoothstep(.2,.8,fract(ph));vec2 p=uv*g;
   if(mod(step0,2.)<.5){float row=floor(p.y);p.x+=(mod(row,2.)<.5?1.:-1.)*e;}else{float col=floor(p.x);p.y+=(mod(col,2.)<.5?1.:-1.)*e;}
   vec2 f=fract(p);c=tex(fract(p/g));c*=smoothstep(0.,.02,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
  }else if(s==82){
   // DOPPELGANGER: two faint copies scaled about the centre, one larger and one smaller, drifting apart and back, one warm and one cool.
   float k=.06*(.5-.5*cos(time*.5));vec3 a=tex(.5+(uv-.5)*(1.-k)),b=tex(.5+(uv-.5)*(1.+k));c=c*.55+a*vec3(.55,.3,.2)+b*vec3(.2,.3,.55);
  }else if(s==83){
   // NEON WIRE: edges only, coloured by position along a flowing hue, with a soft glow from a wider edge pass, on black.
   float e=max(depthEdge(uv,1.2*px),lumEdge(uv,px)*.8),g=max(depthEdge(uv,4.*px),lumEdge(uv,3.*px)*.6);vec3 hc=hsv(fract((vUv.x+vUv.y)*.7-time*.15+lin(uv)*.02),.85,1.);c=hc*(e*1.3+g*.35);
  }else if(s==84){
   // MOIRE: two fine line screens at slowly turning angles multiplied over the scene; their beat draws large moving bands.
   vec2 f=gl_FragCoord.xy/px;float a1=time*.03,a2=-time*.025+.05;float s1=.5+.5*sin(dot(f,vec2(cos(a1),sin(a1)))*1.2),s2=.5+.5*sin(dot(f,vec2(cos(a2),sin(a2)))*1.25);
   c=c*(.55+.75*s1*s2)+hsv(fract(time*.05),.6,.25)*s1*s2;
  }else if(s==85){
   // INSIDE OUT: brightness weighted by inverted distance (far bright and large, near dark and blurred), with a slow pulse.
   float d=lin(uv),f=smoothstep(2.,80.,d);vec3 bl=(tex(uv+vec2(4.,0.)*px*texel)+tex(uv-vec2(4.,0.)*px*texel)+tex(uv+vec2(0.,4.)*px*texel)+tex(uv-vec2(0.,4.)*px*texel))*.25;
   float pulse=.5+.5*sin(time*.7);c=mix(bl*.6,c*1.35,.3+.7*f*(.6+.4*pulse));c=hueRot(c,(1.-f)*2.);
  }else if(s==86){
   // SUNBURST: rays from the screen's brightest region (a coarse 5x3 search), turning, coloured round the wheel, added over the scene.
   vec2 bp=vec2(.5);float bb=-1.;for(int y=0;y<3;y++)for(int x=0;x<5;x++){vec2 sp=vec2((float(x)+.5)/5.,(float(y)+.5)/3.);float bl=luma(tex(sp));if(bl>bb){bb=bl;bp=sp;}}
   vec2 q=(uv-bp)*vec2(aspect,1.);float a=atan(q.y,q.x),r=length(q);float ray=pow(.5+.5*sin(a*14.+time*.6),6.);c+=hsv(fract(a/6.2832+time*.05),.7,1.)*ray*exp(-r*1.6)*.55;
  }
  gl_FragColor=vec4(clamp(c,0.,1.),1.);}`});
 const quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Mesh(new T.PlaneGeometry(2,2),material);quad.frustumCulled=false;
 // TRAILS reads its own last frame: two targets taken in turn, then copied to the output.
 const FEEDBACK=new Set(['trails','drip','echo','vortex','slitscan','stopmotion','smear'].map(index)),STOP=index('stopmotion'),copy=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{t:{value:null}},vertexShader:material.vertexShader,fragmentShader:'varying vec2 vUv;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,vUv).rgb,1.);}'});
 // Each feedback style in use keeps its own pair of frames (so two can be stacked); pairs not drawn this frame start fresh next time.
 const fbs=new Map(),mid=[];let frame=0,lastTick=-1;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const sized=(t,w,h,type)=>{if(!t)return new T.WebGLRenderTarget(w,h,{type,depthBuffer:false});if(t.width!==w||t.height!==h)t.setSize(w,h);return t;};
 function drawOne(renderer,src,depth,output,camera,style,time,w,h){
  const u=material.uniforms;
  u.tSrc.value=src;u.tDepth.value=depth;u.texel.value.set(1/w,1/h);u.style.value=style;u.time.value=reduced?time*.15:time;u.near.value=camera.near;u.far.value=camera.far;u.px.value=Math.max(1,h/720);u.aspect.value=w/h;
  if(!FEEDBACK.has(style)){renderer.setRenderTarget(output);renderer.render(quad,quadCamera);return;}
  let f=fbs.get(style);if(!f){f={rt:[],i:0,valid:false,frame:0};fbs.set(style,f);}
  for(let k=0;k<2;k++){const before=f.rt[k];f.rt[k]=sized(f.rt[k],w,h,T.HalfFloatType);if(!before||before.width!==w)f.valid=false;}
  if(f.frame!==frame-1)f.valid=false;
  u.tPrev.value=f.rt[f.i^1].texture;u.fresh.value=f.valid?0:1;
  if(style===STOP){const tick=Math.floor(u.time.value*8);u.hold.value=tick===lastTick?1:0;lastTick=tick;}else u.hold.value=0;
  renderer.setRenderTarget(f.rt[f.i]);renderer.render(quad,quadCamera);
  copy.uniforms.t.value=f.rt[f.i].texture;quad.material=copy;renderer.setRenderTarget(output);renderer.render(quad,quadCamera);quad.material=material;
  f.i^=1;f.valid=true;f.frame=frame;
 }
 return {
  index,
  // src: the finished picture; depth: the scene's depth texture; output: the target to draw into (null for the canvas).
  // style: one index, or an array of them drawn in order, each over the one before (a stack).
  draw(renderer,src,depth,output,camera,style,time){
   const layers=(Array.isArray(style)?style:[style]).filter(i=>i>0).slice(0,4),w=src.image?.width||1,h=src.image?.height||1;frame++;
   if(!layers.length){copy.uniforms.t.value=src;quad.material=copy;renderer.setRenderTarget(output);renderer.render(quad,quadCamera);quad.material=material;return;}
   let input=src;
   layers.forEach((st,i)=>{
    const last=i===layers.length-1;let out=output;
    if(!last){mid[i&1]=sized(mid[i&1],w,h,T.HalfFloatType);out=mid[i&1];}
    drawOne(renderer,input,depth,out,camera,st,time,w,h);input=out?.texture;
   });
   for(const [k,f] of fbs)if(f.frame!==frame)f.valid=false;
  },
  dispose(){material.dispose();copy.dispose();for(const f of fbs.values())f.rt.forEach(t=>t?.dispose());mid.forEach(t=>t?.dispose());quad.geometry.dispose();}
 };
};
// Keep a post pipeline on the chosen style: ?style=<id> for this visit (until the setting is changed), else the saved setting.
window.edenFollowStyle=function(post,redraw=()=>{}){
 // A style value is one id or a stack of up to four joined with '+' ("ink+vhs"), drawn in that order.
 const L=window.edenStyleList,known=id=>L.some(s=>s.id===id),parse=v=>[...new Set(String(v||'none').split('+').filter(id=>known(id)&&id!=='none'))].slice(0,4);
 let url=new URLSearchParams(location.search).get('style');if(!parse(url).length&&url!=='none')url=null;
 let local='none';const current=()=>url||(window.edenSettings?window.edenSettings.get('style'):local)||'none';
 const apply=()=>{const ids=parse(current()).map(id=>L.findIndex(s=>s.id===id));post.set({style:ids.length>1?ids:(ids[0]||0)});redraw();};
 window.edenSettings?.on?.(k=>{if(!k||k==='style'){url=null;apply();}});apply();
 // One place to read and change the style, with or without the play menu's settings (the Free World has none). Listeners hear every change.
 // get(): the top layer's id ('none' when off); stack(): every layer in order; set(id): just that style; setStack(ids): layers in order.
 const heard=new Set(),save=v=>{url=null;if(window.edenSettings)window.edenSettings.set('style',v);else{local=v;apply();}for(const f of heard)try{f(v);}catch{}};
 window.edenStyle={get:()=>parse(current()).at(-1)||'none',stack:()=>parse(current()),max:4,
  set(id){if(known(id))save(id);},setStack(ids){const v=parse((ids||[]).join('+'));save(v.length?v.join('+'):'none');},
  on(f){heard.add(f);return()=>heard.delete(f);}};
 // [ and ] flip through the styles in play (not while typing), with the name shown for a moment.
 if(window.edenStyleCycle)return;window.edenStyleCycle=true;let toast=null,hide=0;
 addEventListener('keydown',e=>{if(e.code!=='BracketLeft'&&e.code!=='BracketRight'||e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||e.target?.isContentEditable||!window.edenStyle)return;
  // In a stack, [ and ] change only the top layer.
  const L=window.edenStyleList,below=window.edenStyle.stack().slice(0,-1),cur=Math.max(0,L.findIndex(s=>s.id===window.edenStyle.get()));let k=cur,next;
  do{k=(k+(e.code==='BracketRight'?1:L.length-1))%L.length;next=L[k];}while(below.length&&(next.id==='none'||below.includes(next.id)));
  if(below.length)window.edenStyle.setStack([...below,next.id]);else window.edenStyle.set(next.id);
  if(!toast){toast=document.createElement('div');toast.setAttribute('role','status');toast.style.cssText='position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:9999;padding:10px 18px;border-radius:6px;background:rgba(10,10,12,.78);color:#f3ead2;font:700 13px/1.3 ui-monospace,Menlo,monospace;letter-spacing:.12em;text-align:center;pointer-events:none;transition:opacity .3s';document.body.append(toast);}
  toast.innerHTML='';const t=document.createElement('div');t.textContent=(below.length?below.map(id=>L.find(s=>s.id===id).label).join(' + ')+' + ':'')+next.label+(next.group?' · '+next.group.toUpperCase():'');const n=document.createElement('div');n.textContent=next.note+'  [ / ]';n.style.cssText='font:400 12px system-ui;letter-spacing:0;opacity:.75;margin-top:3px';toast.append(t,n);
  toast.style.opacity='1';clearTimeout(hide);hide=setTimeout(()=>toast.style.opacity='0',1800);});
};
