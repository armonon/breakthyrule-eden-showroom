'use strict';
// Fort renderer: turns the cell masks of fort-rules.js into meshes.
//
// Cells are never drawn as cubes. Each piece type has a lattice of corner points, one per cell corner, pushed about
// by a fixed hash: neighbouring cells share their corners, so the chunks interlock exactly, and corners on the
// outside of a piece only slide along its surface, so pieces still sit flush. An undamaged piece shows only its
// outer skin with a texture laid over it by world position, so no cell lines are visible. Where a cell is missing,
// its neighbours show a rough broken face across the wall's thickness.
//
// Standing pieces are merged into one mesh per material per 12 m tile and rebuilt only when a piece in the tile
// changes. Falling groups get their own closed mesh (groupMesh). Dust, chips and flashes are one Points object.
(function(root){
root.createFortRenderer=function({T,scene,world,phone=false,shadows=false}){
 const F=root.FortRules,CELL=F.CELL,TILE=24,JITTER=.36,UV=1/2;
 const rng=seed=>{let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};

 /* --------------------------------------------------------------- textures */
 // Every texture tiles and covers 2 m of wall (UV), drawn on a canvas once at start: 512 px, 256 px on phones.
 // Light is baked in from above (canvas top is up on a wall): edges catch light on top, shadow underneath.
 const SIZE=phone?256:512,S=SIZE,PX=S/512;
 function canvas(){const c=document.createElement('canvas');c.width=c.height=SIZE;return c;}
 function finish(c){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=phone?1:2;return t;}   // 2, not 4: twice the filtering was the dearest thing in these shaders and hard to tell apart
 // Smooth wrapped value noise in 0..1, cx by cy cells across the tile (stretch it by making them differ).
 function smooth(cx,cy,salt){
  const grid=new Float32Array(cx*cy),out=new Float32Array(S*S);
  for(let j=0;j<cy;j++)for(let i=0;i<cx;i++)grid[i+cx*j]=(F.hash(i,j,salt,8)&1023)/1023;
  for(let y=0;y<S;y++){const fy=y*cy/S,j=Math.floor(fy),j1=(j+1)%cy;let b=fy-j;b=b*b*(3-2*b);
   for(let x=0;x<S;x++){const fx=x*cx/S,i=Math.floor(fx),i1=(i+1)%cx;let a=fx-i;a=a*a*(3-2*a);
    out[y*S+x]=(grid[i+cx*j]*(1-a)+grid[i1+cx*j]*a)*(1-b)+(grid[i+cx*j1]*(1-a)+grid[i1+cx*j1]*a)*b;}}
  return out;
 }
 const grain=(x,y,salt)=>(F.hash(x,y,salt,4)&255)/255;
 const clamp255=v=>v<0?0:v>255?255:v;
 // Widths that add up to the tile: n parts, each 1 to 1+spread times the narrowest.
 const split=(n,spread,r)=>{const w=[];for(let i=0;i<n;i++)w.push(1+r()*spread);const s=w.reduce((a,b)=>a+b,0);let x=0;return w.map(v=>{const a=x;x+=v/s*S;return [a,x];});};
 // Cut stone: courses of ashlar blocks in a running bond with sunk mortar joints. Each block has its own tone and
 // warmth, a bevelled arris (lit on top, shadowed below), chipped corners, speckle, pitting and rain streaks.
 function stoneTexture(){
  const c=canvas(),g=c.getContext('2d'),img=g.createImageData(S,S),d=img.data,r=rng(11);
  const rows=split(5,.45,r).map(([y0,y1],k)=>{const start=r()*S,blocks=split(3+(r()<.5?1:0),.6,r),blk=new Int8Array(S),dl=new Float32Array(S),dr=new Float32Array(S);
   for(let x=0;x<S;x++){const xs=(x-start+S*2)%S;let b=0;while(b<blocks.length-1&&xs>=blocks[b][1])b++;blk[x]=b;dl[x]=xs-blocks[b][0];dr[x]=blocks[b][1]-xs;}
   return {y0,y1,blk,dl,dr,tone:blocks.map(()=>.86+r()*.2),warm:blocks.map(()=>r()*.1-.05),round:blocks.map(()=>.5+r()),k};});
  const wear=smooth(26,26,3),patch=smooth(4,4,4),face=smooth(14,14,5),mottle=smooth(44,44,10),streak=smooth(20,4,6),MW=2.6*PX+.4;
  let row=0;
  for(let y=0;y<S;y++){while(y>=rows[row].y1)row++;const R=rows[row],dt=y-R.y0,db=R.y1-y,h=R.y1-R.y0;
   for(let x=0;x<S;x++){const i=y*S+x,o=i*4,b=R.blk[x],dl=R.dl[x],dr=R.dr[x],dx=Math.min(dl,dr),dy=Math.min(dt,db),f=grain(x,y,7);
    const e=MW*(.6+1.5*wear[i])+(f>.94?MW*.7:0),rr=MW*2.6*R.round[b];
    const sd=dx<rr&&dy<rr?rr-Math.hypot(rr-dx,rr-dy):Math.min(dx,dy),q=sd-e;
    if(q<0){// mortar, sunk: darker under the block above it
     const m=(.62+wear[i]*.2+(f-.5)*.16)*(dt<db?.78:1)*(q>-1.2?.85:1);
     d[o]=clamp255(132*m);d[o+1]=clamp255(125*m);d[o+2]=clamp255(111*m);d[o+3]=255;continue;}
    let t=R.tone[b]+(face[i]-.5)*.14+(mottle[i]-.5)*.1+(patch[i]-.5)*.12+(f-.5)*.12;
    const sp=grain(x,y,8);if(sp>.975)t-=.2;else if(sp<.02)t+=.12;
    if(wear[i]>.72&&grain(x>>1,y>>1,9)>.6)t-=.1; // pitting
    const bw=MW*2.4;if(q<bw){const k=1-q/bw,near=Math.min(dt,db,dl,dr);t+=near===dt?.17*k:near===db?-.24*k:near===dl?.06*k:-.13*k;}
    t*=1.04-.09*dt/h; // a block's face turns slightly from the sky toward its foot
    t*=1-Math.max(0,streak[i]-.55)*.3*(.3+dt/h);
    const w=R.warm[b]+(patch[i]-.5)*.05;
    d[o]=clamp255(156*t*(1+w));d[o+1]=clamp255(150*t);d[o+2]=clamp255(139*t*(1-w*1.3));d[o+3]=255;}}
  g.putImageData(img,0,0);return finish(c);
 }
 // Nail head with a rust bloom and a short run of rust below it.
 function nail(g,x,y,rad,r){
  let grad=g.createRadialGradient(x,y,0,x,y,rad*3.2);grad.addColorStop(0,'rgba(92,48,20,.38)');grad.addColorStop(1,'rgba(92,48,20,0)');g.fillStyle=grad;g.fillRect(x-rad*3.2,y-rad*3.2,rad*6.4,rad*6.4);
  if(r()<.6){const len=S*(.015+r()*.05);grad=g.createLinearGradient(0,y,0,y+len);grad.addColorStop(0,'rgba(88,44,18,.32)');grad.addColorStop(1,'rgba(88,44,18,0)');g.fillStyle=grad;g.fillRect(x-rad*.55,y,rad*1.1,len);}
  g.fillStyle='rgba(0,0,0,.4)';g.beginPath();g.arc(x+rad*.25,y+rad*.3,rad*1.05,0,6.3);g.fill();
  g.fillStyle='#34302c';g.beginPath();g.arc(x,y,rad,0,6.3);g.fill();
  g.fillStyle='rgba(255,240,220,.3)';g.beginPath();g.arc(x-rad*.3,y-rad*.35,rad*.42,0,6.3);g.fill();
 }
 // Boards standing side by side, 8 to the tile (about 25 cm): growth rings drawn across each board and bent round
 // its knots, fibre streaks along it, dark seams between boards, a butt joint where two boards meet over a batten,
 // and nails along the two battens.
 function woodTexture(){
  const c=canvas(),g=c.getContext('2d'),img=g.createImageData(S,S),d=img.data,r=rng(23);
  const battens=[S*.2,S*.7],planks=split(8,.4,r).map(([x0,x1])=>({x0,x1,w:x1-x0,rings:6+r()*8,phase:r()*9,tone:.84+r()*.26,hue:r()*.12-.06,grey:r()*.25,
   joint:battens[r()<.5?0:1]+(r()-.5)*S*.01,knots:Array.from({length:r()<.35?0:r()<.7?1:2},()=>({x:0,y:r()*S,rk:S*(.008+r()*.012),fx:.2+r()*.6}))}));
  for(const p of planks)for(const k of p.knots)k.x=p.x0+p.w*k.fx;
  const pOf=new Int8Array(S);let pi=0;for(let x=0;x<S;x++){while(x>=planks[pi].x1)pi++;pOf[x]=pi;}
  const warp=smooth(4,5,21),fibre=smooth(S/4,5,22),stain=smooth(5,4,24),GAP=Math.max(1,1.6*PX);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,o=i*4,p=planks[pOf[x]],lx=(x-p.x0)/p.w,el=x-p.x0,er=p.x1-x;
   let s=p.phase+lx*p.rings+(warp[i]-.5)*1.6,knot=1;
   for(const k of p.knots){const dx=x-k.x;let dy=y-k.y;dy-=Math.round(dy/S)*S;s+=1.7*Math.exp(-(dx*dx+dy*dy*.1)/(k.rk*k.rk*7));
    const dk=Math.hypot(dx,dy*.8)/k.rk;if(dk<1)knot=.42+.14*Math.sin(dk*11)+.1*dk;else if(dk<1.35)knot=.75+.25*(dk-1)/.35;}
   const a=.5+.5*Math.cos(6.2832*s),line=a*a*a*a*a*a;
   let t=p.tone*(1-.2*line-.07*a+(fibre[i]-.5)*.32+(grain(x,y,25)-.5)*.08)*knot*(.88+.24*stain[i]);
   // seams between boards, bevelled; the joint where two board ends meet
   if(el<GAP||er<GAP)t*=.28;else{if(el<GAP*3)t*=1+.1*(1-el/(GAP*3));if(er<GAP*3.5)t*=1-.2*(1-er/(GAP*3.5));}
   let dj=y-p.joint;dj-=Math.round(dj/S)*S;if(Math.abs(dj)<GAP*.8)t*=.3;else if(dj>0&&dj<GAP*4)t*=.82+.18*dj/(GAP*4);else if(dj<0&&dj>-GAP*2)t*=1.06;
   const grey=Math.min(.6,p.grey+Math.max(0,stain[i]-.6)*.8),R=(124*(1+p.hue))*(1-grey)+104*grey,G=88*(1-grey)+99*grey,B=(56*(1-p.hue))*(1-grey)+90*grey;
   d[o]=clamp255(R*t);d[o+1]=clamp255(G*t);d[o+2]=clamp255(B*t);d[o+3]=255;}
  g.putImageData(img,0,0);
  const rad=Math.max(1.2,2.6*PX);
  for(const p of planks){for(const y of battens)for(const f of [.27,.73])nail(g,p.x0+p.w*(f+(r()-.5)*.08),y+(r()-.5)*S*.006+(Math.abs(y-p.joint)<S*.02?(y<p.joint?-1:1)*S*.016:0),rad,r);}
  return finish(c);
 }
 // Thatch: six overlapping courses of straw tied in bundles. Each course is drawn above the one below it, its loose
 // ends hanging over that course's tops and throwing a shadow on it.
 function thatchTexture(){
  const c=canvas(),g=c.getContext('2d'),r=rng(37),ROWS=6,h=S/ROWS,late=[];
  g.fillStyle='#4a3a1c';g.fillRect(0,0,S,S);g.lineCap='round';
  const stroke=(x0,y,len,lean,col,wd)=>{const x=(x0%S+S)%S;for(const ox of x<S*.06?[0,S]:x>S*.94?[0,-S]:[0]){g.strokeStyle=col;g.lineWidth=wd;g.beginPath();g.moveTo(x+ox,y);g.quadraticCurveTo(x+ox+lean*.3,y+len*.55,x+ox+lean,y+len);g.stroke();}};
  const per=phone?300:780;
  for(let k=ROWS-1;k>=0;k--){
   const y0=k*h,bundles=[];const bx0=r()*S;let bx=bx0;while(bx<bx0+S){const bw=S*(.07+r()*.05);bundles.push({x:bx+bw/2,w:bw,tone:r()*14-7,hue:r()*6-3});bx+=bw;}
   for(let pass=0;pass<2;pass++)for(let n=0;n<per/2;n++){const bd=bundles[Math.floor(r()*bundles.length)],x=bd.x+(r()-.5)*bd.w,len=h*(1.15+r()*.35),lean=(x-bd.x)*.25+(r()-.5)*5*PX,
     l=(pass?44:30)+r()*(pass?22:16)+bd.tone,col=`hsla(${40+bd.hue+r()*9},${38+r()*24}%,${l}%,${.6+r()*.35})`,wd=(.8+r()*1.3)*PX*1.6,y=y0-h*.08+r()*h*.1;
    stroke(x,y,len,lean,col,wd);if(y+len>S)late.push([x,y-S,len,lean,col,wd]);}
   // the course above hangs over this one: shade where its ends lie
   const sy=y0+h*.22,grad=g.createLinearGradient(0,sy,0,sy+h*.4);grad.addColorStop(0,'rgba(28,18,6,.62)');grad.addColorStop(1,'rgba(28,18,6,0)');g.fillStyle=grad;g.fillRect(0,sy,S,h*.4);
  }
  for(const a of late)stroke(...a);
  return finish(c);
 }
 // Metal: riveted steel plates, staggered, with a brushed grain, rust where water gathers at the plates' feet,
 // runs of rust from the rivets and grime streaks down from the seams.
 function metalTexture(){
  const c=canvas(),g=c.getContext('2d'),img=g.createImageData(S,S),d=img.data,r=rng(51),h=S/2;
  const plates=[0,1].map(k=>({off:k?S/4:0,tone:[.9+r()*.16,.9+r()*.16],warm:[r()*.06,r()*.06]}));
  const brush=smooth(4,Math.round(S/3),52),rust=smooth(7,7,53),grime=smooth(64,2,54),blot=smooth(16,16,55),GAP=Math.max(1,1.4*PX);
  for(let y=0;y<S;y++){const k=y<h?0:1,P=plates[k],dt=y-k*h,db=(k+1)*h-y;
   for(let x=0;x<S;x++){const i=y*S+x,o=i*4,xs=(x-P.off+S)%S,j=xs<h?0:1,dl=xs-j*h,dr=(j+1)*h-xs,e=Math.min(dl,dr,dt,db);
    let t=P.tone[j]*(1+(brush[i]-.5)*.16+(grain(x,y,56)-.5)*.06+(blot[i]-.5)*.1);
    if(e<GAP){t=.3;}else{const lip=GAP*2.5;if(dt<lip)t*=1.22-.1*dt/lip;else if(db<lip*1.6)t*=.68+.32*db/(lip*1.6);else if(dr<lip)t*=.85;else if(dl<lip)t*=1.07;
     t*=1-.13*Math.max(0,1-e/(S*.05));}
    t*=1-Math.max(0,grime[i]-.45)*.4*(.3+dt/h);
    const rr=Math.min(1,Math.max(0,(rust[i]+dt/h*.22+(grain(x>>1,y>>1,57)-.5)*.16-.86)*4))*.8;
    const w=P.warm[j],R=94*(1+w),G=99,B=108*(1-w);
    d[o]=clamp255((R*(1-rr)+116*rr)*t);d[o+1]=clamp255((G*(1-rr)+70*rr)*t);d[o+2]=clamp255((B*(1-rr)+46*rr)*t);d[o+3]=255;}}
  g.putImageData(img,0,0);
  const rad=Math.max(1.3,3*PX),inset=S*.024,step=S/14;
  const rivet=(x,y)=>{if(r()<.25){const len=S*(.03+r()*.08);for(const oy of y+len>S?[0,-S]:[0]){const grad=g.createLinearGradient(0,y+oy,0,y+oy+len);grad.addColorStop(0,'rgba(112,64,34,.38)');grad.addColorStop(1,'rgba(112,64,34,0)');g.fillStyle=grad;g.fillRect(x-rad*.6,y+oy,rad*1.2,len);}}
   g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.arc(x+rad*.35,y+rad*.4,rad*1.1,0,6.3);g.fill();
   g.fillStyle='#575c63';g.beginPath();g.arc(x,y,rad,0,6.3);g.fill();
   g.fillStyle='rgba(255,255,255,.42)';g.beginPath();g.arc(x-rad*.35,y-rad*.35,rad*.45,0,6.3);g.fill();};
  for(let k=0;k<2;k++)for(let j=0;j<2;j++){const x0=plates[k].off+j*h,y0=k*h;
   for(let a=inset;a<h-inset/2;a+=step){rivet((x0+a)%S,y0+inset);rivet((x0+a)%S,y0+h-inset);}
   for(let a=inset+step;a<h-inset-step/2;a+=step){rivet((x0+inset)%S,y0+a);rivet((x0+h-inset)%S,y0+a);}}
  return finish(c);
 }
 function groundTexture(){
  const c=canvas(),g=c.getContext('2d'),img=g.createImageData(SIZE,SIZE),d=img.data;
  const big=smooth(5,5,1),mid=smooth(17,17,2),small=smooth(61,61,3);
  for(let i=0;i<SIZE*SIZE;i++){const fine=(F.hash(i%SIZE,Math.floor(i/SIZE),1,4)&255)/255,dirt=Math.max(0,Math.min(1,(big[i]*.6+mid[i]*.4-.56)*7)),t=.7+small[i]*.3+fine*.14+mid[i]*.12,o=i*4;
   d[o]=(84+dirt*38)*t;d[o+1]=(112-dirt*18)*t;d[o+2]=(56+dirt*10)*t;d[o+3]=255;}
  g.putImageData(img,0,0);return finish(c);
 }
 const maps={stone:stoneTexture(),wood:woodTexture(),thatch:thatchTexture(),metal:metalTexture()};
 const materials={};
 for(const name of F.MATERIAL_NAMES)materials[name]=new T.MeshLambertMaterial({map:maps[name],vertexColors:true});

 /* ------------------------------------------------------------ weathering */
 // The textures tile every 2 m, so a long wall reads as wallpaper. Each corner of the mesh (every half metre) works
 // out a tint from noise at its world position and hands it to the pixels: blotches a couple of metres across with a
 // warm-cool drift, and, where the host asks for it (air.set), damp and moss at the foot of a wall and the colour of
 // the host's sky behind it, which the fog then fades to instead of one flat colour. It is all arithmetic done per
 // corner, so a pixel pays one multiply: no textures, passes, draws or per-pixel lookups are added.
 // (Measured in software GL: a mipmapped noise lookup per pixel cost two thirds of the ground's whole shader, and
 // lookups per corner were not free either; arithmetic per corner does not show up at all.)
 // air.patch(material, look, {vertex, fragment}) gives any other Lambert material the same.
 const AIR_GLSL=`
uniform vec4 fortAir;uniform vec4 fortLook;uniform vec3 fortOrigin;uniform vec3 fortSun;uniform vec3 fortHorizon;uniform vec3 fortZenith;uniform vec3 fortGlow;
varying vec3 vFortW;
// Value noise, 0..1, a lump per unit (one sin for the four corners).
float fortPatch(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(0.,1.,57.,58.)+dot(i,vec2(1.,57.)))*43758.5453);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
// The sky's colour in direction d: haze at the horizon, blue overhead, a warm glow round the sun.
vec3 fortSky(vec3 d){float h=clamp(d.y,0.,1.),s=max(dot(d,fortSun),0.),s2=s*s,s4=s2*s2,s16=s4*s4*s4*s4;
 return mix(fortZenith,fortHorizon,exp(-h*3.6))+fortGlow*(s4*.22+s16*s16*.5)*(.35+.65*exp(-h*2.));}
// The same near the horizon, for fog: what the sky is where distant things stand in front of it.
vec3 fortHaze(vec3 d){float s=max(dot(d,fortSun),0.);s*=s;return fortHorizon+(fortZenith-fortHorizon)*min(max(d.y,0.)*3.2,.8)+fortGlow*(s*s*.22);}
// How much cloud stands over the point xz of the cloud deck (0 clear, 1 thick). The sky and the shadows share it.
float fortCloud(vec2 xz){vec2 p=xz*.0045+fortAir.x*vec2(.01,.004);return smoothstep(.48,.8,fortPatch(p)*.62+fortPatch(p*2.3+7.)*.26+fortPatch(p*5.1+3.)*.12);}
`;
 const air={uniforms:{fortAir:{value:new T.Vector4(0,0,0,0)},fortOrigin:{value:new T.Vector3()},fortSun:{value:new T.Vector3(0,1,0)},fortHorizon:{value:new T.Color(0xffffff)},fortZenith:{value:new T.Color(0xffffff)},fortGlow:{value:new T.Color(0)}},
  sky:false,deck:320,glsl:AIR_GLSL,
  // look: [tone, hue drift, moss at the foot, damp at the foot]. vertex: GLSL in place of the wall tint (it has the
  // world position fortW and sets vFortTint); fragment: GLSL run on diffuseColor after the tint (it has vFortW).
  patch(m,look,{vertex='',fragment=''}={}){
   const own={value:new T.Vector4(look[0],look[1],look[2],look[3])},before=m.onBeforeCompile,key=m.customProgramCacheKey?.bind(m);
   m.onBeforeCompile=(sh,r)=>{before?.call(m,sh,r);Object.assign(sh.uniforms,air.uniforms,{fortLook:own});
    const defs=(phone?'':'#define FORT_FINE\n')+(air.sky?'#define FORT_SKY\n':'')+AIR_GLSL+'varying vec3 vFortTint;\n#ifdef FORT_SKY\nvarying vec3 vFortHaze;\n#endif\n';
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+defs)
     .replace('#include <project_vertex>',`#include <project_vertex>
{vec4 fortW=vec4(transformed,1.);
#ifdef USE_INSTANCING
fortW=instanceMatrix*fortW;
#endif
fortW=modelMatrix*fortW;
#ifdef FORT_SKY
vFortHaze=fortHaze(normalize(fortW.xyz-cameraPosition));
#endif
fortW.xyz+=fortOrigin;vFortW=fortW.xyz;
${vertex||`vec2 fp=vec2(fortW.x+fortW.z*.6,fortW.y+fortW.z*.8-fortW.x*.3);float fa=fortPatch(fp*.42),fb=fortPatch(fp*.13+5.);
vFortTint=(1.+fortLook.x*(fa*1.2+fb*.8-1.)*1.3)*mix(vec3(1.+fortLook.y,1.,1.-fortLook.y),vec3(1.-fortLook.y,1.,1.+fortLook.y),fb);
#if defined(FORT_SKY)&&!defined(USE_INSTANCING)
float foot=clamp((fortW.y-fortAir.z)/(.5+fa*1.5),0.,1.);foot=1.-foot*(2.-foot);
vFortTint*=mix(vec3(1.),vec3(.66,.82,.5),fortLook.z*foot*smoothstep(.3,.6,fb*.6+fa*.4))*(1.-fortLook.w*foot);
#endif`}
}`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+defs)
     .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=vFortTint;\n'+fragment)
     // Before tone mapping and the output colour space, so it matches a sky drawn through the same two steps.
     .replace('#include <tonemapping_fragment>','#if defined(FORT_SKY)&&defined(USE_FOG)\n#ifdef FOG_EXP2\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vFortHaze,1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth));\n#else\ngl_FragColor.rgb=mix(gl_FragColor.rgb,vFortHaze,smoothstep(fogNear,fogFar,vFogDepth));\n#endif\n#endif\n#include <tonemapping_fragment>')
     .replace('#include <fog_fragment>','#ifndef FORT_SKY\n#include <fog_fragment>\n#endif');};
   m.customProgramCacheKey=()=>(key?key():'')+'|fort-air'+(air.sky?1:0)+(phone?'p':'d')+(vertex||fragment?'x'+vertex.length+'.'+fragment.length:'');m.needsUpdate=true;return m;},
  // The host's sky: sun direction, horizon, zenith and glow colours, cloud shadow strength, the level of flat ground.
  set({sun,horizon,zenith,glow,clouds=0,ground=0}){const u=air.uniforms;u.fortSun.value.copy(sun).normalize();u.fortHorizon.value.set(horizon);u.fortZenith.value.set(zenith);u.fortGlow.value.set(glow);
   u.fortAir.value.set(0,clouds,ground,air.deck);if(!air.sky){air.sky=true;for(const m of patched)m.needsUpdate=true;}},
  time(t){air.uniforms.fortAir.value.x=t;},origin(x,z){air.uniforms.fortOrigin.value.set(x,0,z);}};
 const patched=[],LOOK={stone:[.34,.045,.75,.3],wood:[.3,.03,.25,.34],thatch:[.26,.04,0,.12],metal:[.2,.02,0,.2]};
 for(const name of F.MATERIAL_NAMES)patched.push(air.patch(materials[name],LOOK[name]||LOOK.stone));
 // The colour a broken face is multiplied by: the inside of the material, paler and drier than its weathered skin.
 const CORE={stone:[.9,.88,.85],wood:[1.3,1.16,.92],thatch:[1.1,1.05,.8],metal:[1.45,1.45,1.5]};
 const DUST={stone:[.72,.7,.66],wood:[.62,.48,.32],thatch:[.74,.66,.4],metal:[.5,.5,.53]};

 /* ---------------------------------------------------------------- lattice */
 const lattices=new Map();
 function lattice(t){
  let L=lattices.get(t.name);if(L)return L;
  const W1=t.W+1,H1=t.H+1,D1=t.D+1;L=new Float32Array(W1*H1*D1*3);
  for(let k=0;k<D1;k++)for(let j=0;j<H1;j++)for(let i=0;i<W1;i++){
   const h=F.hash(t.index*131+7,i,j,k),h2=F.hash(t.index*17+3,k,i,j);let u=i,v=j,w=k;
   // On a slope the corners stay in line along the run, so the sloping face is one clean plane.
   if(i>0&&i<t.W&&!t.slope)u+=((h&1023)/1023-.5)*2*JITTER;if(j>0&&j<t.H)v+=(((h>>>10)&1023)/1023-.5)*2*JITTER;if(k>0&&k<t.D)w+=((h2&1023)/1023-.5)*2*JITTER;
   if(t.slope){const plane=t.slope.rise*u+t.slope.lift,top=Math.min(t.H,plane),bottom=t.slope.thick?Math.max(0,plane-t.slope.thick):0;v=Math.max(bottom,Math.min(top,v));}
   const o=(i+W1*(j+H1*k))*3;L[o]=u;L[o+1]=v;L[o+2]=w;}
  lattices.set(t.name,L);return L;
 }
 // Faces of a cell: neighbour offset and its four corners, counter-clockwise seen from outside.
 const FACES=[
  [1,0,0,[1,0,0,1,1,0,1,1,1,1,0,1]],[-1,0,0,[0,0,0,0,0,1,0,1,1,0,1,0]],
  [0,1,0,[0,1,0,0,1,1,1,1,1,1,1,0]],[0,-1,0,[0,0,0,1,0,0,1,0,1,0,0,1]],
  [0,0,1,[0,0,1,1,0,1,1,1,1,0,1,1]],[0,0,-1,[0,0,0,0,1,0,1,1,0,1,0,0]]];
 const newBuffer=()=>({pos:[],nor:[],uv:[],col:[],idx:[]});
 const bufferFor=(bufs,mat)=>bufs[mat]||(bufs[mat]=newBuffer());
 function pushVertex(b,p,n,r,g,bl){
  b.pos.push(p[0],p[1],p[2]);b.nor.push(n[0],n[1],n[2]);b.col.push(r,g,bl);
  const ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]),wx=p[0]+b.ox,wy=p[1]+b.oy,wz=p[2]+b.oz;
  if(ay>=ax&&ay>=az)b.uv.push(wx*UV,wz*UV);else if(ax>=az)b.uv.push(wz*UV,wy*UV);else b.uv.push(wx*UV,wy*UV);
 }
 const A=[0,0,0],B=[0,0,0],N=[0,0,0],M=[0,0,0];
 function normalOf(p0,p1,p2,out){A[0]=p1[0]-p0[0];A[1]=p1[1]-p0[1];A[2]=p1[2]-p0[2];B[0]=p2[0]-p0[0];B[1]=p2[1]-p0[1];B[2]=p2[2]-p0[2];
  out[0]=A[1]*B[2]-A[2]*B[1];out[1]=A[2]*B[0]-A[0]*B[2];out[2]=A[0]*B[1]-A[1]*B[0];const l=Math.hypot(out[0],out[1],out[2]);if(l<1e-7)return 0;out[0]/=l;out[1]/=l;out[2]/=l;return l;}
 // shade: one number, or four (one per corner) so damage fades across cells instead of outlining them.
 const ONE=[1,1,1,1];
 function skinFace(b,p0,p1,p2,p3,shade){
  const q=typeof shade==='number'?(ONE[0]=ONE[1]=ONE[2]=ONE[3]=shade,ONE):shade;
  // Two triangles; when a slope has squashed one of them flat, the other still draws.
  for(const [a,c,e,i,j,k] of [[p0,p1,p2,0,1,2],[p0,p2,p3,0,2,3]]){if(normalOf(a,c,e,N)<1e-5)continue;const s=b.pos.length/3;
   pushVertex(b,a,N,q[i],q[i],q[i]);pushVertex(b,c,N,q[j],q[j],q[j]);pushVertex(b,e,N,q[k],q[k],q[k]);b.idx.push(s,s+1,s+2);}
 }
 function brokenFace(b,p0,p1,p2,p3,core,seed,scale=1){
  if(normalOf(p0,p1,p2,M)<1e-5&&normalOf(p0,p2,p3,M)<1e-5)return;
  // A fan round a centre point pushed in or out, so the break is faceted instead of a flat cut
  // (mostly into the standing cell: a break is a hollow, and openings stay clear).
  const h=F.hash(seed,91,17,3),push=(.03-((h&255)/255)*.17)*scale,tone=.72+((h>>>8)&255)/255*.36;
  const c=[(p0[0]+p1[0]+p2[0]+p3[0])/4+M[0]*push,(p0[1]+p1[1]+p2[1]+p3[1])/4+M[1]*push,(p0[2]+p1[2]+p2[2]+p3[2])/4+M[2]*push],ring=[p0,p1,p2,p3];
  for(let k=0;k<4;k++){const a=ring[k],e=ring[(k+1)&3];if(normalOf(a,e,c,N)<1e-5)continue;const s=b.pos.length/3,t=tone*(.9+((h>>>(16+k*3))&7)/7*.2);
   pushVertex(b,a,N,core[0]*t,core[1]*t,core[2]*t);pushVertex(b,e,N,core[0]*t,core[1]*t,core[2]*t);pushVertex(b,c,N,core[0]*t*.9,core[1]*t*.9,core[2]*t*.9);b.idx.push(s,s+1,s+2);}
 }
 function boxInto(b,desc,u0,v0,w0,u1,v1,w1,origin,r,g,bl){
  const q=F.localBox(desc,u0,v0,w0,u1,v1,w1),x0=q[0]-origin[0],y0=q[1]-origin[1],z0=q[2]-origin[2],x1=q[3]-origin[0],y1=q[4]-origin[1],z1=q[5]-origin[2];
  const P=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
  for(const f of [[1,2,6,5],[0,4,7,3],[3,7,6,2],[0,1,5,4],[4,5,6,7],[0,3,2,1]]){normalOf(P[f[0]],P[f[1]],P[f[2]],N);const s=b.pos.length/3;
   for(const i of f)pushVertex(b,P[i],N,r,g,bl);b.idx.push(s,s+1,s+2,s,s+2,s+3);}
 }
 // Stairs: real steps instead of the slope's plane. Each column's top cell is cut into two half steps whose treads
 // sit where the colliders put them (fort-rules.js: rise*(u+h/2+.25)+lift), so feet land on what is drawn. Built on a
 // fine grid, 2 columns by 4 layers per cell, without jitter: a fine face is skin where it looks onto air (or the cut
 // away part of a step), a broken face where it looks onto a cell that is missing, and nothing where the neighbour
 // stands. Faces are merged per cell, face direction and layer, so a whole cell side is still one quad.
 const FINE=[2,4,1];
 function stepsInto(desc,draw,bufs,origin,closed,fresh){
  const t=F.TYPES[desc.type],s=t.slope,W1=t.W+1,H1=t.H+1,hp=F.MATERIALS[desc.mat].hp,b=fresh(desc.mat),core=CORE[desc.mat],px=desc.x,py=desc.y,pz=desc.z;
  const top=new Int8Array(t.W*t.D);
  for(let w=0;w<t.D;w++)for(let u=0;u<t.W;u++){let v=t.H-1;while(v>=0&&!F.has(t.full,u+t.W*(w+t.D*v)))v--;top[u+t.W*w]=v;}
  // The cell a fine voxel belongs to, or -1 for air (outside the piece, outside its shape, or above a tread).
  const cellOf=(fu,fv,fw)=>{
   if(fu<0||fv<0||fw<0||fu>=t.W*2||fv>=t.H*4||fw>=t.D)return -1;const u=fu>>1,v=fv>>2,i=u+t.W*(fw+t.D*v);if(!F.has(t.full,i))return -1;
   if(v===top[u+t.W*fw]){const y1=s.rise*(u+(fu&1)/2+.25)+s.lift,n=Math.max(1,Math.min(4,Math.round((y1-v)*4)));if((fv&3)>=n)return -1;}
   return i;};
  // Damage per lattice corner as in buildCells, read back at any point by blending the eight corners round it.
  let hurt=null;
  if(desc.dmg){hurt=new Float32Array(W1*H1*(t.D+1));
   for(let i=0;i<t.n;i++){const dm=desc.dmg[i];if(!(dm>0)||!F.has(draw,i))continue;const f=Math.min(1,dm/hp),u=t.cu[i],v=t.cv[i],w=t.cw[i];
    for(let c=0;c<8;c++){const o=(u+(c&1))+W1*((v+((c>>1)&1))+H1*(w+(c>>2)));if(f>hurt[o])hurt[o]=f;}}}
  const hurtAt=(U,V,Wd)=>{if(!hurt)return 0;const i=Math.min(t.W-1,Math.floor(U)),j=Math.min(t.H-1,Math.floor(V)),k=Math.min(t.D-1,Math.floor(Wd)),a=U-i,bb=V-j,c=Wd-k;let sum=0;
   for(let n=0;n<8;n++){const di=n&1,dj=(n>>1)&1,dk=n>>2;sum+=hurt[(i+di)+W1*((j+dj)+H1*(k+dk))]*(di?a:1-a)*(dj?bb:1-bb)*(dk?c:1-c);}return sum;};
  const toPos=(U,V,Wd)=>{let X,Z;switch(desc.rot){case 0:X=U;Z=Wd;break;case 1:X=t.D-Wd;Z=U;break;case 2:X=t.W-U;Z=t.D-Wd;break;default:X=Wd;Z=t.W-U;}
   return [(px+X)*CELL-origin[0],(py+V)*CELL-origin[1],(pz+Z)*CELL-origin[2]];};
  const kind=new Int8Array(8),lo=[0,0,0],hi=[0,0,0],cn=[0,0,0,0],shades=[1,1,1,1],q=[0,0,0];
  for(let i=0;i<t.n;i++){if(!F.has(draw,i))continue;const base=[t.cu[i]*2,t.cv[i]*4,t.cw[i]];
   for(let f=0;f<6;f++){const face=FACES[f],dir=[face[0],face[1],face[2]],nA=f>>1,ta=nA===0?1:0,tb=nA===2?1:2,NA=FINE[ta],NB=FINE[tb];
    for(let layer=0;layer<FINE[nA];layer++){let any=false;
     for(let bq=0;bq<NB;bq++)for(let aq=0;aq<NA;aq++){q[nA]=base[nA]+layer;q[ta]=base[ta]+aq;q[tb]=base[tb]+bq;let k=0;
      if(cellOf(q[0],q[1],q[2])===i){const j=cellOf(q[0]+dir[0],q[1]+dir[1],q[2]+dir[2]);
       if(!(j>=0&&F.has(draw,j))&&!(!closed&&f===3&&q[1]===0&&py<=0))k=j>=0?2:1;}
      kind[aq+NA*bq]=k;if(k)any=true;}
     if(!any)continue;
     // Greedy merge: grow along a, then along b while the whole run matches.
     for(let bq=0;bq<NB;bq++)for(let aq=0;aq<NA;aq++){const k=kind[aq+NA*bq];if(!k)continue;let a1=aq;while(a1+1<NA&&kind[a1+1+NA*bq]===k)a1++;
      let b1=bq;grow:while(b1+1<NB){for(let x=aq;x<=a1;x++)if(kind[x+NA*(b1+1)]!==k)break grow;b1++;}
      for(let y=bq;y<=b1;y++)for(let x=aq;x<=a1;x++)kind[x+NA*y]=0;
      lo[nA]=(base[nA]+layer)/FINE[nA];hi[nA]=(base[nA]+layer+1)/FINE[nA];lo[ta]=(base[ta]+aq)/NA;hi[ta]=(base[ta]+a1+1)/NA;lo[tb]=(base[tb]+bq)/NB;hi[tb]=(base[tb]+b1+1)/NB;
      const tpl=face[3],c=[];
      // Treads and risers vary a little from step to step, like separately cut stones or boards.
      const step=(f===2||f===1)?.93+((F.hash(desc.id|0,Math.floor(lo[0]*2),5,7)&255)/255)*.12:1;
      for(let m=0;m<4;m++){const U=tpl[m*3]?hi[0]:lo[0],V=tpl[m*3+1]?hi[1]:lo[1],Wd=tpl[m*3+2]?hi[2]:lo[2];c.push(toPos(U,V,Wd));shades[m]=step*(1-.5*hurtAt(U,V,Wd));}
      if(k===1)skinFace(b,c[0],c[1],c[2],c[3],shades);
      else brokenFace(b,c[0],c[1],c[2],c[3],core,F.hash(desc.id|0,i,f*8+layer,t.index),Math.min(1,hi[ta]-lo[ta],hi[tb]-lo[tb]));}}}
  }
 }
 const TEAM={red:[2.2,.35,.3],blue:[.35,.6,2.3],green:[.4,1.9,.5],gold:[2.3,1.8,.4]};
 // Append a set of cells of one piece to per-material buffers. desc = {type, mat, x, y, z, rot, dmg, open, team}.
 // closed: draw every face that has no neighbour in `mask` (a loose group); otherwise faces on the ground are dropped.
 function buildCells(desc,mask,bufs,origin,closed=false){
  const t=F.TYPES[desc.type],W1=t.W+1,H1=t.H+1;
  for(const b of Object.values(bufs)){b.ox=origin[0];b.oy=origin[1];b.oz=origin[2];}
  const fresh=mat=>{const b=bufferFor(bufs,mat);b.ox=origin[0];b.oy=origin[1];b.oz=origin[2];return b;};
  if(desc.type==='ladder'){const b=fresh(desc.mat);
   for(let i=0;i<t.n;i++){if(!F.has(mask,i))continue;const u=t.cu[i],v=t.cv[i];
    boxInto(b,desc,u?1.72:.1,v,.36,u?1.9:.28,v+1,.64,origin,.9,.9,.9);boxInto(b,desc,u?1:.28,v+.42,.42,u?1.72:1,v+.58,.58,origin,1,1,1);}
   return;}
  if(desc.type==='banner'){const b=fresh('wood'),c=TEAM[desc.team]||[1.6,1.5,1.3];let top=false;
   for(let i=0;i<t.n;i++){if(!F.has(mask,i))continue;const v=t.cv[i];boxInto(b,desc,.3,v,.3,.7,v+1,.7,origin,.8,.8,.8);if(v===5)top=true;}
   if(top)boxInto(fresh('thatch'),desc,.7,3.4,.44,4.4,5.8,.56,origin,c[0],c[1],c[2]);
   return;}
  if(t.slope&&!t.slope.thick&&t.slope.rise>=1){stepsInto(desc,mask,bufs,origin,closed,fresh);return;}
  const L=lattice(t),hp=F.MATERIALS[desc.mat].hp,leafMat=desc.mat==='metal'?'metal':'wood',P=new Float32Array(L.length);
  let draw=mask;if(desc.open&&t.hasLeaf&&!closed)draw=mask.map((v,i)=>v&~t.leaf[i]);
  const px=desc.x,py=desc.y,pz=desc.z;
  for(let o=0;o<L.length;o+=3){const u=L[o],w=L[o+2];let X,Z;
   switch(desc.rot){case 0:X=u;Z=w;break;case 1:X=t.D-w;Z=u;break;case 2:X=t.W-u;Z=t.D-w;break;default:X=w;Z=t.W-u;}
   P[o]=(px+X)*CELL-origin[0];P[o+1]=(py+L[o+1])*CELL-origin[1];P[o+2]=(pz+Z)*CELL-origin[2];}
  const corner=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]],shades=[1,1,1,1];
  // Damage per lattice corner: the worst of the cells that meet there, so cracks darken in soft patches.
  let hurt=null;
  if(desc.dmg){hurt=new Float32Array(L.length/3);
   for(let i=0;i<t.n;i++){const dm=desc.dmg[i];if(!(dm>0)||!F.has(draw,i))continue;const f=Math.min(1,dm/hp),u=t.cu[i],v=t.cv[i],w=t.cw[i];
    for(let c=0;c<8;c++){const o=(u+(c&1))+W1*((v+((c>>1)&1))+H1*(w+(c>>2)));if(f>hurt[o])hurt[o]=f;}}}
  for(let i=0;i<t.n;i++){if(!F.has(draw,i))continue;
   const u=t.cu[i],v=t.cv[i],w=t.cw[i],leaf=t.hasLeaf&&F.has(t.leaf,i),mat=leaf?leafMat:desc.mat,b=fresh(mat),core=CORE[mat];
   const base=leaf?.82:1;
   for(let f=0;f<6;f++){const face=FACES[f],nu=u+face[0],nv=v+face[1],nw=w+face[2],inside=nu>=0&&nv>=0&&nw>=0&&nu<t.W&&nv<t.H&&nw<t.D,j=inside?nu+t.W*(nw+t.D*nv):-1;
    if(inside&&F.has(draw,j))continue;
    if(!closed&&f===3&&py+v<=0)continue;
    const c=face[3];for(let k=0;k<4;k++){const o=((u+c[k*3])+W1*((v+c[k*3+1])+H1*(w+c[k*3+2])))*3;corner[k][0]=P[o];corner[k][1]=P[o+1];corner[k][2]=P[o+2];shades[k]=hurt?base*(1-.5*hurt[o/3]):base;}
    const whole=!inside||!F.has(t.full,j)||(desc.open&&F.has(t.leaf,j)&&!closed);
    if(whole)skinFace(b,corner[0],corner[1],corner[2],corner[3],shades);
    else brokenFace(b,corner[0],corner[1],corner[2],corner[3],core,F.hash(desc.id|0,i,f,t.index));}
  }
 }
 function geometryOf(b){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.nor,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(b.col,3));
  g.setIndex(b.pos.length/3>65535?new T.Uint32BufferAttribute(b.idx,1):new T.Uint16BufferAttribute(b.idx,1));g.computeBoundingSphere();g.computeBoundingBox();return g;
 }

 /* ------------------------------------------------------------------ tiles */
 const group=new T.Group();group.name='fort';scene.add(group);
 const cache=new Map(),tiles=new Map(),dirty=new Set();let rebuilt=0;
 const tileOf=p=>Math.floor(p.x/TILE)+','+Math.floor(p.z/TILE);
 function tile(key){let t=tiles.get(key);if(!t){const [tx,tz]=key.split(',').map(Number);t={key,origin:[tx*TILE*CELL,0,tz*TILE*CELL],ids:new Set(),meshes:new Map()};tiles.set(key,t);}return t;}
 // Tell the renderer which pieces changed (ids from an event's add, set and del lists).
 function changed(ids){
  for(const id of ids){const p=world.pieces.get(id),old=cache.get(id);
   if(!p){if(old){tile(old.tile).ids.delete(id);dirty.add(old.tile);cache.delete(id);}continue;}
   const key=tileOf(p);if(old&&old.tile!==key){tile(old.tile).ids.delete(id);dirty.add(old.tile);}
   const tl=tile(key),bufs={};buildCells(p,p.mask,bufs,tl.origin);
   cache.set(id,{tile:key,bufs});tl.ids.add(id);dirty.add(key);}
 }
 function rebuildAll(){for(const id of [...cache.keys()])if(!world.pieces.has(id))changed([id]);changed([...world.pieces.keys()]);}
 function flush(){
  for(const key of dirty){const tl=tiles.get(key),merged={};
   for(const id of tl.ids){const bufs=cache.get(id).bufs;for(const mat in bufs){const s=bufs[mat];if(!s.idx.length)continue;const m=merged[mat]||(merged[mat]=newBuffer()),base=m.pos.length/3;
    for(let i=0;i<s.pos.length;i++)m.pos.push(s.pos[i]);for(let i=0;i<s.nor.length;i++)m.nor.push(s.nor[i]);for(let i=0;i<s.uv.length;i++)m.uv.push(s.uv[i]);for(let i=0;i<s.col.length;i++)m.col.push(s.col[i]);
    for(let i=0;i<s.idx.length;i++)m.idx.push(s.idx[i]+base);}}
   for(const [mat,mesh] of tl.meshes){mesh.geometry.dispose();if(!merged[mat]){group.remove(mesh);tl.meshes.delete(mat);}}
   for(const mat in merged){let mesh=tl.meshes.get(mat);const g=geometryOf(merged[mat]);
    if(mesh)mesh.geometry=g;else{mesh=new T.Mesh(g,materials[mat]);mesh.position.set(tl.origin[0],0,tl.origin[2]);mesh.castShadow=mesh.receiveShadow=shadows;mesh.matrixAutoUpdate=false;mesh.updateMatrix();tl.meshes.set(mat,mesh);group.add(mesh);}}
   rebuilt++;}
  dirty.clear();
 }
 // A closed mesh of some cells of a piece, positioned at their middle, plus that middle (metres).
 function groupMesh(d){
  const t=F.TYPES[d.type],mask=F.newMask(t.n);let sx=0,sy=0,sz=0;
  for(const i of d.cells){mask[i>>>5]|=1<<(i&31);const c=F.cellCentre(d,i);sx+=c[0];sy+=c[1];sz+=c[2];}
  const centre=[sx/d.cells.length,sy/d.cells.length,sz/d.cells.length],bufs={};buildCells(d,mask,bufs,centre,true);
  const holder=new T.Group();
  for(const mat in bufs)if(bufs[mat].idx.length){const m=new T.Mesh(geometryOf(bufs[mat]),materials[mat]);m.castShadow=shadows;holder.add(m);}
  holder.position.set(centre[0],centre[1],centre[2]);
  const boxes=F.mergeCells(t,mask).map(b=>F.localBox(d,b[0],b[1],b[2],b[3],b[4],b[5]));
  return {object:holder,centre,boxes,dispose(){for(const m of holder.children)m.geometry.dispose();}};
 }
 // Loose chunks, used for every flying and resting fragment: a rough rock for stone, a splintered board for wood,
 // a bent plate for metal and a flat tuft for thatch. `half` is the box physics uses for it.
 function chunkGeometry(mat){
  const b=newBuffer();b.ox=b.oy=b.oz=0;const jig=(i,k,amount)=>((F.hash(i,k,F.MATERIALS[mat].index,61)&255)/255-.5)*2*amount;
  if(mat==='stone'){
   const ico=new T.IcosahedronGeometry(.27,0),pos=ico.attributes.position,seen=new Map(),P=[];
   // Shared corners must move together, so key each by where it started.
   for(let i=0;i<pos.count;i++){const key=[pos.getX(i),pos.getY(i),pos.getZ(i)].map(v=>Math.round(v*100)).join(',');let q=seen.get(key);
    if(!q){const k=seen.size,scale=1+jig(k,1,.3);q=[pos.getX(i)*scale,pos.getY(i)*scale*.78,pos.getZ(i)*scale];seen.set(key,q);}P.push(q);}
   for(let i=0;i<P.length;i+=3){if(normalOf(P[i],P[i+1],P[i+2],N)<1e-6)continue;const s2=b.pos.length/3,tone=.86+((F.hash(i,3,9,2)&255)/255)*.2;
    for(let k=0;k<3;k++)pushVertex(b,P[i+k],N,tone,tone,tone*.98);b.idx.push(s2,s2+1,s2+2);}
   ico.dispose();return {geometry:geometryOf(b),half:[.2,.17,.2]};
  }
  const size=mat==='wood'?[.09,.3,.15]:mat==='metal'?[.24,.035,.2]:[.22,.06,.2],P=[];
  for(let i=0;i<8;i++)P.push([((i&1)?1:-1)*size[0]*(1+jig(i,1,.25)),((i&2)?1:-1)*size[1]*(1+jig(i,2,.22)),((i&4)?1:-1)*size[2]*(1+jig(i,3,.25))]);
  const faces=[[1,3,7,5],[0,4,6,2],[2,6,7,3],[0,1,5,4],[4,5,7,6],[0,2,3,1]],core=CORE[mat];
  faces.forEach((f,k)=>{const end=mat==='wood'&&(k===2||k===3);
   if(end)brokenFace(b,P[f[0]],P[f[1]],P[f[2]],P[f[3]],core,k+5);else skinFace(b,P[f[0]],P[f[1]],P[f[2]],P[f[3]],1);});
  return {geometry:geometryOf(b),half:size};
 }

 /* --------------------------------------------------------------- outlines */
 // Unfinished pieces show the edges of their full shape, so builders see what is left to fill.
 const outlines=new Map(),lineMat={green:new T.LineBasicMaterial({color:0x7dff9a}),yellow:new T.LineBasicMaterial({color:0xffd75e}),red:new T.LineBasicMaterial({color:0xff6a5e}),plain:new T.LineBasicMaterial({color:0xe8f2ff,transparent:true,opacity:.7})};
 function edgeBox(p){const b=F.pieceBox(p),g=new T.EdgesGeometry(new T.BoxGeometry(b[3]-b[0],b[4]-b[1],b[5]-b[2]));const m=new T.LineSegments(g,lineMat.plain);m.position.set((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2);return m;}
 function syncOutlines(){
  for(const [id,m] of outlines)if(!world.pieces.has(id)||F.isFull(world.pieces.get(id))){group.remove(m);m.geometry.dispose();outlines.delete(id);}
  for(const p of world.pieces.values())if(!outlines.has(p.id)&&!F.isFull(p)&&(p.outline||F.popcount(p.mask)===0)){const m=edgeBox(p);outlines.set(p.id,m);group.add(m);}
 }
 // The placement ghost: the full shape of a piece, tinted by how well it would be supported.
 const ghostMat={green:new T.MeshBasicMaterial({color:0x58e07c,transparent:true,opacity:.42,depthWrite:false}),yellow:new T.MeshBasicMaterial({color:0xf2c94c,transparent:true,opacity:.45,depthWrite:false}),red:new T.MeshBasicMaterial({color:0xef5350,transparent:true,opacity:.45,depthWrite:false})};
 let ghostMesh=null,ghostKey='';
 function ghost(op,level){
  if(!op){if(ghostMesh)ghostMesh.visible=false;return;}
  const key=op.type+op.rot;
  if(key!==ghostKey){if(ghostMesh){scene.remove(ghostMesh);ghostMesh.geometry.dispose();}
   const bufs={},d={type:op.type,mat:'stone',x:0,y:0,z:0,rot:op.rot,id:0};buildCells(d,F.TYPES[op.type].full,bufs,[0,0,0],true);
   const all=newBuffer();for(const b of Object.values(bufs)){const base=all.pos.length/3;all.pos.push(...b.pos);all.nor.push(...b.nor);all.uv.push(...b.uv);all.col.push(...b.col);for(const i of b.idx)all.idx.push(i+base);}
   ghostMesh=new T.Mesh(geometryOf(all),ghostMat.green);ghostMesh.renderOrder=5;scene.add(ghostMesh);ghostKey=key;}
  ghostMesh.visible=true;ghostMesh.material=ghostMat[level]||ghostMat.red;ghostMesh.position.set(op.x*CELL,op.y*CELL+.004,op.z*CELL);
 }
 // A highlight box round one piece or one cell (the tool's target).
 const marker=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(1,1,1)),new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.9,depthTest:false}));marker.visible=false;marker.renderOrder=6;scene.add(marker);
 function mark(box,color=0xffffff){if(!box){marker.visible=false;return;}marker.visible=true;marker.material.color.setHex(color);marker.position.set((box[0]+box[3])/2,(box[1]+box[4])/2,(box[2]+box[5])/2);marker.scale.set(box[3]-box[0]+.03,box[4]-box[1]+.03,box[5]-box[2]+.03);}

 /* -------------------------------------------------------------- particles */
 const MAXP=phone?160:520,pp=new Float32Array(MAXP*3),ps=new Float32Array(MAXP),pt=new Float32Array(MAXP*4),parts=[];let cursor=0;
 for(let i=0;i<MAXP;i++){parts.push({life:0,max:1,vx:0,vy:0,vz:0,g:0,s0:0,s1:0,a:0,drag:0});pp[i*3+1]=-999;}
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('size',new T.BufferAttribute(ps,1));pg.setAttribute('tint',new T.BufferAttribute(pt,4));
 const pm=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{scale:{value:400}},
  vertexShader:'attribute float size;attribute vec4 tint;varying vec4 vTint;uniform float scale;void main(){vTint=tint;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(size*scale/max(.1,-mv.z),512.);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'varying vec4 vTint;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.25,d)*vTint.a;if(a<.004)discard;gl_FragColor=vec4(vTint.rgb,a);\n#include <colorspace_fragment>\n}'});
 const points=new T.Points(pg,pm);points.frustumCulled=false;points.renderOrder=4;scene.add(points);let wasLive=true,drawn=false;points.onAfterRender=()=>{drawn=true;};   // drawn once (empty) so its shader is compiled before the first shot
 function particle(x,y,z,vx,vy,vz,life,s0,s1,r,g,b,a,gravity=0,drag=1.5){
  const i=cursor;cursor=(cursor+1)%MAXP;const p=parts[i];points.visible=true;wasLive=true;p.life=p.max=life;p.vx=vx;p.vy=vy;p.vz=vz;p.g=gravity;p.s0=s0;p.s1=s1;p.a=a;p.drag=drag;
  pp[i*3]=x;pp[i*3+1]=y;pp[i*3+2]=z;pt[i*4]=r;pt[i*4+1]=g;pt[i*4+2]=b;pt[i*4+3]=a;ps[i]=s0;
 }
 const fxRandom=rng(99);
 const fx={
  // A cloud of dust in the material's colour.
  puff(x,y,z,size=1,mat='stone',n=1){const c=DUST[mat]||DUST.stone;for(let k=0;k<n;k++)particle(x+(fxRandom()-.5)*size*.5,y+(fxRandom()-.5)*size*.4,z+(fxRandom()-.5)*size*.5,(fxRandom()-.5)*.8,.25+fxRandom()*.5,(fxRandom()-.5)*.8,1.1+fxRandom()*1.1,size*.6,size*2.3,c[0],c[1],c[2],.42,0,1.2);},
  // Small pieces thrown off a bullet hit.
  chips(x,y,z,nx,ny,nz,mat='stone',n=6){const c=DUST[mat]||DUST.stone;for(let k=0;k<n;k++)particle(x,y,z,nx*(1.5+fxRandom()*2.5)+(fxRandom()-.5)*2.4,ny*2+fxRandom()*2.6,nz*(1.5+fxRandom()*2.5)+(fxRandom()-.5)*2.4,.5+fxRandom()*.5,.07+fxRandom()*.06,.05,c[0]*.8,c[1]*.8,c[2]*.8,1,9.8,.4);
   particle(x+nx*.05,y+ny*.05,z+nz*.05,nx*.5,.2,nz*.5,.55,.18,.7,c[0],c[1],c[2],.5,0,2);},
  // The flash, fire and smoke of an explosion of radius r.
  flash(x,y,z,r=1){particle(x,y,z,0,0,0,.12,r*3.2,r*4.4,1,.9,.6,1,0,0);
   for(let k=0;k<(phone?4:9);k++)particle(x+(fxRandom()-.5)*r,y+(fxRandom()-.5)*r,z+(fxRandom()-.5)*r,(fxRandom()-.5)*4*r,fxRandom()*3*r,(fxRandom()-.5)*4*r,.28+fxRandom()*.22,r*1.2,r*2.4,1,.55+fxRandom()*.25,.15,.9,0,3);
   for(let k=0;k<(phone?5:12);k++)particle(x+(fxRandom()-.5)*r*1.4,y+(fxRandom()-.3)*r,z+(fxRandom()-.5)*r*1.4,(fxRandom()-.5)*2.4*r,.6+fxRandom()*1.6,(fxRandom()-.5)*2.4*r,1.6+fxRandom()*1.6,r*1.3,r*3.6,.2,.19,.18,.5,0,1.4);},
  trail(x,y,z){particle(x,y,z,(fxRandom()-.5)*.4,.2,(fxRandom()-.5)*.4,.7,.16,.7,.82,.8,.78,.4,0,1);},
  update(dt){let live=0;
   for(let i=0;i<MAXP;i++){const p=parts[i];if(p.life<=0)continue;p.life-=dt;if(p.life<=0){pp[i*3+1]=-999;pt[i*4+3]=0;continue;}live++;
    const k=1-p.life/p.max,f=Math.max(0,1-p.drag*dt);p.vx*=f;p.vz*=f;p.vy=p.vy*f-p.g*dt;pp[i*3]+=p.vx*dt;pp[i*3+1]+=p.vy*dt;pp[i*3+2]+=p.vz*dt;
    if(p.g&&pp[i*3+1]<.03){pp[i*3+1]=.03;p.vy*=-.3;p.vx*=.5;p.vz*=.5;}
    ps[i]=p.s0+(p.s1-p.s0)*k;pt[i*4+3]=p.a*(1-k)*(k<.08?k/.08:1);}
   // Nothing alive: one last upload hides the ones that just died, then no uploads and no draw until the next one.
   if(live||wasLive)pg.attributes.position.needsUpdate=pg.attributes.size.needsUpdate=pg.attributes.tint.needsUpdate=true;
   points.visible=live>0||!drawn;wasLive=live>0;return live;},
  resize(height,fov){pm.uniforms.scale.value=height/(2*Math.tan(fov*Math.PI/360));}
 };

 return {materials,maps,air,groundTexture,changed,rebuildAll,flush,groupMesh,chunkGeometry,syncOutlines,ghost,mark,fx,DUST,group,
  rev:()=>rebuilt,
  stats:()=>({tiles:tiles.size,meshes:[...tiles.values()].reduce((n,t)=>n+t.meshes.size,0),rebuilt,outlines:outlines.size})};
};
})(typeof window!=='undefined'?window:globalThis);
