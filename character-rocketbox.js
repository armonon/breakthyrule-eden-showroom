'use strict';
// Rocketbox characters (Microsoft, MIT): fixed, fully dressed people from assets/characters/, built on the rig names the
// procedural motion already uses. Meshes load on demand and are cached; the body sliders reshape a copy bone by bone,
// so clothes follow the body. The face and clothes are part of each character's textures and do not change.
(function(root){
 const BASE='/assets/characters/',VERSION=2;
 // tone: nearest match picks a character for a saved appearance made before the characters existed.
 const CATALOG={
  boulevard:{name:'Boulevard',tone:'#dfb393'},harbor:{name:'Harbor',tone:'#754630'},midnight:{name:'Midnight',tone:'#ba8564'},coast:{name:'Coast',tone:'#482d24'},
  riviera:{name:'Riviera',tone:'#f2d5bd'},marina:{name:'Marina',tone:'#dfb393'},garden:{name:'Garden',tone:'#ba8564'},sunset:{name:'Sunset',tone:'#9a6349'}
 };
 const DEFAULT='boulevard',meshes=new Map(),pending=new Map(),textureListeners=new Set();
 const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
 const rgb=hex=>[1,3,5].map(i=>parseInt(String(hex).slice(i,i+2),16)||0);
 function idFor(a){
  if(a&&Object.hasOwn(CATALOG,a.character))return a.character;
  if(!a?.skinTone)return DEFAULT;
  const c=rgb(a.skinTone);let best=DEFAULT,bestScore=Infinity;
  // Among equal tones the saved hips and shoulders choose, so old characters stay varied.
  for(const [id,entry] of Object.entries(CATALOG)){const t=rgb(entry.tone),feminine=['riviera','marina','garden','sunset'].includes(id),leaning=(a.hips||1)-(a.shoulders||1)>.05;
   const score=(c[0]-t[0])**2+(c[1]-t[1])**2+(c[2]-t[2])**2+(feminine===leaning?0:900);if(score<bestScore){bestScore=score;best=id;}}
  return best;
 }
 function decode(buffer){
  const headerLength=new DataView(buffer).getUint32(0,true),header=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,headerLength)));
  let at=4+headerLength;const take=(Type,count)=>{const out=new Type(buffer,at,count);at+=out.byteLength;return out;};
  const n=header.vertices,tris=header.triangles*3,p=take(Int16Array,n*3),index=take(Uint16Array,tris),t=take(Uint16Array,n*2),no=take(Int8Array,n*4),joints=take(Uint8Array,n*4),w=take(Uint8Array,n*4);
  if(at!==buffer.byteLength)throw Error('Character file is damaged.');
  const position=new Float32Array(n*3),normal=new Float32Array(n*3),uv=new Float32Array(n*2),weights=new Float32Array(n*4),[u0,v0,u1,v1]=header.uv;
  for(let i=0;i<n;i++){for(let k=0;k<3;k++){position[i*3+k]=p[i*3+k]/16000;normal[i*3+k]=no[i*4+k]/127;}uv[i*2]=u0+t[i*2]/65535*(u1-u0);uv[i*2+1]=v0+t[i*2+1]/65535*(v1-v0);for(let k=0;k<4;k++)weights[i*4+k]=w[i*4+k]/255;}
  return {...header,position,normal,uv,index,joints,weights};
 }
 function load(id){
  if(meshes.has(id))return Promise.resolve(meshes.get(id));
  if(!pending.has(id))pending.set(id,fetch(BASE+id+'/mesh.bin?v='+VERSION,{signal:AbortSignal.timeout(60000)}).then(r=>{if(!r.ok)throw Error('Character could not load.');return r.arrayBuffer();}).then(buffer=>{const mesh=decode(buffer);meshes.set(id,mesh);pending.delete(id);return mesh;}).catch(error=>{pending.delete(id);throw error;}));
  return pending.get(id);
 }
 // Materials and textures are shared by everyone wearing the same character, across every renderer on the page.
 const sets=new Map();
 function materials(T,id,mesh){
  const key=id;if(sets.has(key))return sets.get(key);
  const loader=new T.TextureLoader(),map=(name,srgb=true)=>{const t=loader.load(BASE+id+'/'+name+'.webp?v='+VERSION,()=>{for(const listener of textureListeners)listener();});if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t;};
  const make=(kind)=>{const extra=kind==='opacity'?{map:map('opacity'),alphaTest:.45,side:T.DoubleSide}:{map:map(kind),normalMap:map(kind+'-n',false)};const m=GardenCharacterDetails.material(T,'#ffffff',extra);m.userData.shared=true;m.name='Rocketbox '+kind;return m;};
  const set=Object.fromEntries([...new Set(mesh.sections.map(s=>s.material))].map(kind=>[kind,make(kind)]));sets.set(key,set);return set;
 }
 // Beyond Eden at night: the same textures on physical materials, so people read the baked night light by where they
 // stand (eden-baked-light.js) like everything else there: dark in shadow, warm under a lamp. No self-lit floor; skin
 // takes a soft wrap with a reddish terminator and a broad, faint sheen instead of plastic; clothes are matte, with a
 // little dust low down and wear in the weave. Eden, the creator and the expedition keep the Lambert set above.
 const NOISE=`float rbH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float rbN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rbH(i),rbH(i+vec3(1,0,0)),f.x),mix(rbH(i+vec3(0,1,0)),rbH(i+vec3(1,1,0)),f.x),f.y),mix(mix(rbH(i+vec3(0,0,1)),rbH(i+vec3(1,0,1)),f.x),mix(rbH(i+vec3(0,1,1)),rbH(i+vec3(1,1,1)),f.x),f.y),f.z);}
 // Skin from the texel's colour (body textures hold skin and clothes together): warm, r>g>b, hue between red and khaki.
 float rbSkin(vec3 c){vec3 s=sqrt(max(c,0.));float rb=s.r-s.b,hue=(s.g-s.b)/max(rb,1e-3);return smoothstep(.05,.12,rb)*step(s.b,s.g+.01)*step(s.g,s.r)*smoothstep(.08,.2,hue)*(1.-smoothstep(.55,.68,hue));}
 float rbSkinW=0.;\n`;
 // Enemy looks (battle-arena.js): the same people re-dressed in the shader, so every body, rig and animation still fits.
 // agent: a black suit, white shirt and black tie, hands and face left bare; order: a black robe to the wrists, the face
 // dim inside its hood (the hood and skirt are meshes, battle-enemies.js); zombie: grey-green bruised skin, filthy clothes
 // and blood. vLkP is the bind-pose position (metres, facing +z): wrists sit at |x| ~0.55, the collar at y ~1.45.
 const LOOK_GLSL=`varying vec3 vLkP;float lkSpec=1.,lkLift=0.;
 float lkH(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float lkN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(lkH(i),lkH(i+vec3(1,0,0)),f.x),mix(lkH(i+vec3(0,1,0)),lkH(i+vec3(1,1,0)),f.x),f.y),mix(mix(lkH(i+vec3(0,0,1)),lkH(i+vec3(1,0,1)),f.x),mix(lkH(i+vec3(0,1,1)),lkH(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float lkSkin(vec3 c){vec3 s=sqrt(max(c,0.));float rb=s.r-s.b,hue=(s.g-s.b)/max(rb,1e-3);return smoothstep(.05,.12,rb)*step(s.b,s.g+.01)*step(s.g,s.r)*smoothstep(.08,.2,hue)*(1.-smoothstep(.55,.68,hue));}\n`;
 function pinny(main,trim,legs){return `{vec3 c=diffuseColor.rgb;float s=lkSkin(c),l=dot(c,vec3(.3,.59,.11)),y=vLkP.y,ax=abs(vLkP.x),fold=.72+.5*smoothstep(.0,.35,l);
    float bare=s*max(step(y,.82),max(smoothstep(.2,.23,ax),smoothstep(1.4,1.44,y)));
    float top=smoothstep(.9,.915,y)*(1.-smoothstep(.215,.225,ax))*(1.-smoothstep(1.43,1.445,y+ax*.18));
    float band=smoothstep(.012,.008,abs(y-.945))+smoothstep(.02,.016,abs(ax-.155))*step(y,1.3);
    vec3 shirt=mix(${main},${trim},clamp(band,0.,1.))*fold;
    float leg=step(y,.9)*step(.12,y)*(1.-s)*step(ax,.34);
    vec3 o=mix(c,${legs}*(.6+.9*l),leg*.85);o=mix(o,shirt,top);
    diffuseColor.rgb=mix(o,c,bare);lkSpec=mix(.45,1.,bare);}`;}
 // Screen-door fade (interleaved gradient noise): a pixel is kept where the noise is under the opacity.
 const NU_FADE='{float nuH=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(vNuL.w<.999&&nuH>=vNuL.w)discard;}';
 const LOOKS={
  agent:{
   body:`{vec3 c=diffuseColor.rgb;float s=lkSkin(c),l=dot(c,vec3(.3,.59,.11)),y=vLkP.y,ax=abs(vLkP.x);
    float bare=s*max(smoothstep(.5,.54,ax),smoothstep(1.44,1.48,y));
    vec3 suit=vec3(.0035,.0037,.0045)+l*.01+vec3(.0015)*lkN(vLkP*60.);
    float open=clamp((y-1.16)/.28,0.,1.),front=step(.03,vLkP.z)*step(1.16,y)*step(y,1.46);
    float shirt=front*step(ax,.008+.055*open),tie=front*step(ax,.011+.006*(1.-open))*step(y,1.42)*step(1.19,y);
    vec3 o=mix(suit,vec3(.6,.61,.63),shirt);o=mix(o,vec3(.0025,.0025,.0035),tie);
    diffuseColor.rgb=mix(o,c,bare);lkSpec=mix(mix(.22,.6,shirt),1.,bare);}`,
   head:'',opacity:'diffuseColor.rgb*=.15;lkSpec=.5;'},
  order:{
   body:`{vec3 c=diffuseColor.rgb;float s=lkSkin(c),hand=smoothstep(.52,.56,abs(vLkP.x))*s;
    vec3 robe=vec3(.0032,.003,.0035)+vec3(.003)*lkN(vLkP*18.);
    diffuseColor.rgb=mix(robe,c*.42,hand);lkSpec=mix(.1,.6,hand);}`,
   head:'diffuseColor.rgb*=.26;lkSpec=.4;',opacity:'diffuseColor.rgb=vec3(.003);lkSpec=.1;'},
  zombie:{
   body:`{vec3 c=diffuseColor.rgb;float s=lkSkin(c),l=dot(c,vec3(.3,.59,.11)),n=lkN(vLkP*9.),n2=lkN(vLkP*23.+7.);
    vec3 rot=vec3(l)*vec3(.5,.62,.42)*.85;rot=mix(rot,rot*vec3(.5,.38,.58),smoothstep(.56,.82,n));rot=mix(rot,rot*vec3(.45,.5,.6),smoothstep(.7,.8,lkN(vLkP*42.))*.6);
    vec3 cloth=c*vec3(.36,.34,.28)*(.6+.6*n2);
    vec3 o=mix(cloth,rot,s);
    float blood=smoothstep(.6,.7,lkN(vLkP*5.5+3.))*smoothstep(.75,1.2,vLkP.y);
    diffuseColor.rgb=mix(o,vec3(.15,.012,.008)*(.6+.7*n2),blood*.9);}`,
   head:`{vec3 c=diffuseColor.rgb;float s=lkSkin(c),l=dot(c,vec3(.3,.59,.11)),n=lkN(vLkP*11.);
    vec3 rot=vec3(l)*vec3(.5,.62,.42)*.85;rot=mix(rot,rot*vec3(.48,.36,.55),smoothstep(.55,.85,n));
    vec3 o=mix(c*.8,rot,s);
    float mouth=step(.05,vLkP.z)*smoothstep(1.6,1.54,vLkP.y)*smoothstep(1.45,1.52,vLkP.y)*smoothstep(.45,.6,lkN(vLkP*30.));
    diffuseColor.rgb=mix(o,vec3(.14,.01,.006),mouth*.85);}`,
   opacity:'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.7)*.6;'},
  // The Orchard Court's two sides (hoops-game.js): a pinny over whatever they came in, its folds kept from the cloth under it.
  courtSerpent:{body:pinny('vec3(.018,.17,.1)','vec3(.82,.62,.2)','vec3(.012,.035,.03)')},
  courtSeraph:{body:pinny('vec3(.8,.72,.55)','vec3(.5,.06,.035)','vec3(.2,.035,.03)')},
  // Guests (character-model.js GUEST, on the 'midnight' body: a tee and long jeans): paper-white matte skin whose shade
  // is lifted (lkLift: a little matte self-light by day, more of the ambient it gets at night, so it never reads grey
  // in shade nor glows in the dark), off-white
  // cloth (a cool tee, warm trousers) with the texture's folds, ribbed collar and sleeve hems, hems at hip and ankle,
  // and a small apple silhouette (original: two lobes, a stem and a leaf, as signed distances) on the chest. The head is plain white with the eyes kept;
  // the hair cards are dropped and the ponytail is pressed flat into the nape. No extra textures or draws.
  guest:{
   body:`{vec3 c=diffuseColor.rgb;float s=lkSkin(c),l=dot(c,vec3(.3,.59,.11)),y=vLkP.y,ax=abs(vLkP.x),z=vLkP.z,shoe=1.-smoothstep(.085,.11,y);
    s*=step(.17,ax);// the trunk and legs are all cloth (the tee's print reads as skin otherwise); skin is the arms and hands
    // The jeans keep their creases and seams from the texture's brightness; the tee (black, with a print) only its normals.
    float tee=step(.845,y)*(1.-s),legs=(1.-step(.845,y))*(1.-shoe)*(1.-s);
    vec3 shirt=vec3(.8,.815,.835),trousers=vec3(.83,.81,.77)*mix(.66,1.,smoothstep(.015,.2,l));
    // Ribbed collar, sleeve hems and the hem over the hips; turned-up trouser hems at the ankles.
    float arm=length(vec2(ax-.18,y-1.42)),collar=step(mix(1.468,1.418,smoothstep(-.02,.07,z))-.014,y)*step(ax,.12);
    float rib=max(max(collar,step(.2,ax)*step(.158,arm)*step(arm,.19)),step(y,.875));
    shirt*=mix(1.,.8,rib);trousers*=mix(1.,.8,step(y,.145));
    vec3 o=mix(mix(vec3(1.),shirt,tee),trousers,legs);o=mix(o,vec3(.7),shoe);
    lkLift=mix(2.6,.75,max(tee,legs));
    vec2 q=vec2(vLkP.x+.085,y-1.305)/.021;
    float lobe=min(length((q-vec2(-.4,0.))*vec2(1.,.92)),length((q-vec2(.4,0.))*vec2(1.,.92)))-.62;
    lobe=max(lobe,.3-length(q-vec2(0.,.86)));lobe=max(lobe,.16-length(q-vec2(0.,-.8)));
    vec2 st=q-vec2(.04,.82);float stem=max(abs(st.x+st.y*.18)-.07,abs(st.y-.2)-.22);
    vec2 lf=q-vec2(.33,.98);lf=mat2(.8,-.6,.6,.8)*lf;float leaf=length(lf*vec2(1.,2.3))-.27;
    float d=min(lobe,min(stem,leaf))*.021,w=max(fwidth(d),1e-4),apple=(1.-smoothstep(-w,w,d))*step(.03,vLkP.z);
    diffuseColor.rgb=mix(o,vec3(.42,.012,.02),apple);lkSpec=.12;}`,
   head:`{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)),y=vLkP.y,ax=abs(vLkP.x);
    float eye=step(.05,vLkP.z)*smoothstep(1.597,1.603,y)*(1.-smoothstep(1.638,1.645,y))*step(.012,ax)*step(ax,.052)*(1.-smoothstep(.05,.1,l));
    diffuseColor.rgb=mix(vec3(1.),vec3(.08),eye);lkSpec=.12;lkLift=2.6;}`,
   // The ponytail (head mesh below the crown, behind the neck) is pressed flat against the nape: no hole, no hair.
   vhead:'if(position.z<-.088&&position.y<1.56&&position.y>1.3)transformed.z=-.07;',
   opacity:'discard;'},
  // Nu Apple at night (city-life.js near bodies): the coat, trousers and hood their far, baked selves wear
  // (nu-apple-life.js OUTFITS; their skirts and hats are city-life.js meshes), so a person looks the same near and far. Colours and the cross-fade come per body from two
  // one-element instanced attributes on its own geometry: nuCoat (coat rgb; a = long coat +1, hood +2, + a tenth of the height a hat sits at: hair above it is not drawn) and nuLegs (rgb;
  // a = opacity, a screen-door dither that the far crowd draws the complement of).
  nuCoat:{vert:'attribute vec4 nuCoat;attribute vec4 nuLegs;varying vec4 vNuC;varying vec4 vNuL;',vcode:'vNuC=nuCoat;vNuL=nuLegs;',frag:'varying vec4 vNuC;varying vec4 vNuL;',
   body:NU_FADE+`{vec3 c=diffuseColor.rgb;float s=lkSkin(c),l=dot(c,vec3(.3,.59,.11)),y=vLkP.y,ax=abs(vLkP.x),bottom=.74;
    float bare=s*max(smoothstep(.5,.54,ax),smoothstep(1.44,1.48,y)),coat=step(bottom,y)*(1.-smoothstep(1.46,1.5,y))*(1.-bare)*step(.001,dot(vNuC.rgb,vec3(1.)));
    float leg=step(.12,y)*step(y,bottom)*(1.-coat)*step(.001,dot(vNuL.rgb,vec3(1.)));
    vec3 cc=vNuC.rgb*mix(.72,1.25,clamp((y-.2)/1.45,0.,1.))*(.85+.3*smoothstep(.02,.4,l)),lc=vNuL.rgb*(.58+.42*clamp(l*2.2,0.,1.));
    diffuseColor.rgb=mix(mix(c,lc,leg),cc,coat);lkSpec=mix(1.,.35,max(coat,leg));}`,
   head:NU_FADE,opacity:NU_FADE+'if(vNuC.a>1.9)discard;{float l=fract(vNuC.a)*10.;if(l>.1&&vLkP.y>l)discard;}'}
 };
 // Beyond Eden's own page is always night but draws the day set: the guest's self-light would glow there, so it is dimmed, and its white
 // cloth and skin are darkened to sit in the moonlight.
 const nightPage=()=>!!root.document?.body?.classList.contains('expedition-entry');
 function withLook(sh,look,kind,day=false){
  const L=LOOKS[look],code=L?.[kind];if(!code)return;
  sh.vertexShader='varying vec3 vLkP;\n'+(L.vert?L.vert+'\n':'')+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLkP=position;'+(L.vcode||'')+(L['v'+kind]||''));
  // The cloth's sheen goes with its colour: a black suit or robe under a lamp otherwise reads as grey denim.
  sh.fragmentShader=LOOK_GLSL+(L.frag?L.frag+'\n':'')+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+code+(look==='guest'&&nightPage()?'diffuseColor.rgb*=.42;':''))
   .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular*=lkSpec;reflectedLight.indirectSpecular*=lkSpec;'+(day?`reflectedLight.indirectDiffuse+=diffuseColor.rgb*lkLift*${nightPage()?'.05':'1.'};`:'reflectedLight.indirectDiffuse*=1.+lkLift*2.;'));
 }
 // Day (Lambert) set with a look: a copy of each shared material that runs the base shader edit, then the look.
 const daySets=new Map();
 function dayLook(T,id,day,look){
  const key=id+'|'+look;if(daySets.has(key))return daySets.get(key);
  const set={};for(const [kind,d] of Object.entries(day)){if(!LOOKS[look][kind]){set[kind]=d;continue;}
   const m=d.clone(),base=d.onBeforeCompile,baseKey=d.customProgramCacheKey.bind(d);m.userData.shared=true;m.name=d.name+' · '+look;
   m.onBeforeCompile=(sh,r)=>{base.call(m,sh,r);withLook(sh,look,kind,true);};m.customProgramCacheKey=()=>baseKey()+'|look-'+look+'-'+kind;m.visible=drawn(look,kind);set[kind]=m;}
  daySets.set(key,set);return set;
 }
 // A part a look throws away whole (the guest's hair) is not sent to the graphics card: a shader that keeps nothing is an error on every draw.
 const drawn=(look,kind)=>LOOKS[look]?.[kind]!=='discard;';
 const nightSets=new Map();
 function nightMaterials(T,id,day,look=null){
  const setKey=look?id+'|'+look:id;if(nightSets.has(setKey))return nightSets.get(setKey);
  const set={};
  for(const [kind,d] of Object.entries(day)){
   const hair=kind==='opacity',cloth=kind==='body';
   const m=new T.MeshStandardMaterial({map:d.map,normalMap:d.normalMap||null,alphaTest:d.alphaTest,side:d.side,roughness:hair?.72:.88,metalness:0,envMapIntensity:.6});
   if(m.normalMap)m.normalScale.setScalar(cloth?1.15:.85);
   m.userData.shared=true;m.name='Rocketbox '+kind+' (night)';
   m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vRbP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRbP=position;');
    let pars=T.ShaderChunk.lights_physical_pars_fragment;
    // Wrapped diffuse for skin only; the specular keeps the true angle.
    const a='vec3 irradiance = dotNL * directLight.color;',b='reflectedLight.directDiffuse += irradiance *';
    if(!hair&&pars.includes(a)&&pars.includes(b))pars=pars.replace(a,a+'\n\tfloat rbNL=dot( geometryNormal, directLight.direction );vec3 rbW=vec3(.5,.24,.16)*rbSkinW;vec3 rbIrr=clamp((rbNL+rbW)/(1.+rbW),0.,1.)*directLight.color;').replace(b,'reflectedLight.directDiffuse += rbIrr *');
    sh.fragmentShader='varying vec3 vRbP;\n'+NOISE+sh.fragmentShader.replace('#include <lights_physical_pars_fragment>',pars)
     .replace('#include <map_fragment>',`#include <map_fragment>
      float rbSkinM=${hair?'0.':'rbSkin(diffuseColor.rgb)'},rbDirt=0.;
      ${cloth?`{float n=rbN(vRbP*4.3)*.62+rbN(vRbP*13.)*.38,low=1.-smoothstep(.12,.85,vRbP.y);
       rbDirt=clamp((n-.5)*1.5+low*(.35+.5*n),0.,1.)*(1.-rbSkinM);
       diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.56,.48)+vec3(.012,.01,.007),rbDirt*.7);
       float wear=smoothstep(.62,.86,rbN(vRbP*31.))*(1.-rbSkinM);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),wear*.22);}`:''}
      rbSkinW=rbSkinM;`)
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.66,rbSkinM)+rbDirt*.07;`)
     // Skin keeps a broad, faint sheen, not the plastic one a dielectric gets; hair cards take none (edge-on they flare white).
     .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      {float rbSpec=${hair?'0.':'mix(1.,.45,rbSkinW)'};reflectedLight.directSpecular*=rbSpec;reflectedLight.indirectSpecular*=rbSpec;}`);
   };
   if(look){const inner=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{inner(sh,r);withLook(sh,look,kind);};}
   m.customProgramCacheKey=()=>'rocketbox-night-4-'+kind+(look?'-look-'+look:'');
   if(look)m.visible=drawn(look,kind);
   set[kind]=m;
  }
  // The matrix form-in (bots crystallising out of glyphs) patches what a body wears: the night set must carry it too.
  if(root.edenMatrix)for(const m of new Set(Object.values(set)))if(m?.isMeshStandardMaterial)root.edenMatrix.patch(T,m,'form');
  nightSets.set(setKey,set);return set;
 }
 // Which set a body draws with: night only in the main scene of the showroom while it is in Beyond Eden with its bake.
 let oldEntry=null;
 function nightNow(scene){
  if(api.nightLook===false)return false;oldEntry??=!!root.document?.body?.classList.contains('expedition-entry');if(oldEntry)return false;
  const main=root.breakThyRuleShowroom?.scene?.();return !!main&&scene===main&&(root.edenBaked?.nightStrength?.()||0)>0;
 }
 const CHAIN={root:'spine03',spine03:'spine02',spine02:'spine01',spine01:'neck01',neck01:'head'};
 for(const s of 'LR')Object.assign(CHAIN,{['upperarm01.'+s]:'lowerarm01.'+s,['lowerarm01.'+s]:'wrist.'+s,['upperleg01.'+s]:'lowerleg01.'+s,['lowerleg01.'+s]:'foot.'+s,['foot.'+s]:'toes.'+s});
 // The sliders as per-bone changes: torso bones widen about the spine, limbs thicken about their own axis, arms and legs
 // move with the shoulders and hips. Limits keep clothes and hands believable at the far ends of each slider.
 function shape(mesh,a,jointsOnly=false){
  const num=(k,d=1)=>Number.isFinite(a?.[k])?a[k]:d,mass=clamp((num('weight',72)-72)/100,-.27,.6),build=clamp(num('build',.35),0,1)-.35;
  const hips=clamp(num('hips'),.8,1.35)-1,waist=clamp(num('waist'),.75,1.3)-1,shoulders=clamp(num('shoulders'),.8,1.3)-1,legs=clamp(num('legLength'),.9,1.1);
  const torso={root:[1+hips*.7+mass*.35,1+mass*.4],spine03:[1+waist*.8+mass*.5,1+mass*.6],spine02:[1+waist*.3+shoulders*.15+mass*.4,1+mass*.45],spine01:[1+shoulders*.35+mass*.22+build*.05,1+mass*.25+build*.06]};
  const armR=1+mass*.25+build*.12,armOut=shoulders*.18+mass*.03,legOut=hips*.09+mass*.02;
  const radial=n=>n.startsWith('upperarm')||n.startsWith('lowerarm')?armR:n.startsWith('upperleg')?1+mass*.35+build*.05:n.startsWith('lowerleg')?1+mass*.18+build*.04:n==='neck01'?1+mass*.15:1;
  const shift=n=>{const side=n.endsWith('.L')?1:n.endsWith('.R')?-1:0;if(!side)return 0;if(n.startsWith('clavicle'))return side*armOut*.5;if(/^(upperleg|lowerleg|foot|toes)/.test(n))return side*legOut;return side*armOut;};
  const index=Object.fromEntries(mesh.bones.map((b,i)=>[b.name,i])),info=mesh.bones.map(b=>({head:b.position,tail:CHAIN[b.name]?mesh.bones[index[CHAIN[b.name]]].position:null,torso:torso[b.name]||null,r:radial(b.name),dx:shift(b.name)}));
  const stretch=y=>y<mesh.hipY?y*legs:y+(legs-1)*mesh.hipY,fit=mesh.eyeY/stretch(mesh.eyeY);
  const finish=(out,i,x,y,z)=>{out[i]=x*fit;out[i+1]=stretch(y)*fit;out[i+2]=z*fit;};
  const joints=mesh.bones.map((b,i)=>{const o=[0,0,0];finish(o,0,b.position[0]+info[i].dx,b.position[1],b.position[2]);return o;});
  if(jointsOnly)return {joints};
  const plain=!mass&&!build&&!hips&&!waist&&!shoulders&&legs===1;
  if(plain)return {position:mesh.position,joints};
  const p=mesh.position,out=new Float32Array(p.length),J=mesh.joints,W=mesh.weights;
  for(let i=0,n=p.length/3;i<n;i++){
   const x=p[i*3],y=p[i*3+1],z=p[i*3+2];let px=0,py=0,pz=0;
   for(let k=0;k<4;k++){
    const w=W[i*4+k];if(!w)continue;const b=info[J[i*4+k]];let qx,qy=y,qz;
    if(b.torso){qx=x*b.torso[0];qz=b.head[2]+(z-b.head[2])*b.torso[1];}
    else if(b.tail&&b.r!==1){const [ax,ay,az]=b.head,dx=b.tail[0]-ax,dy=b.tail[1]-ay,dz=b.tail[2]-az,t=clamp(((x-ax)*dx+(y-ay)*dy+(z-az)*dz)/(dx*dx+dy*dy+dz*dz),0,1),cx=ax+dx*t,cy=ay+dy*t,cz=az+dz*t;qx=cx+(x-cx)*b.r;qy=cy+(y-cy)*b.r;qz=cz+(z-cz)*b.r;}
    else{qx=x;qz=z;}
    px+=w*(qx+b.dx);py+=w*qy;pz+=w*qz;
   }
   finish(out,i*3,px,py,pz);
  }
  return {position:out,joints};
 }
 // The server uses the exact same shaped joints and bind inverses as the rendered character.
 function buildRig(T,mesh,a,group,joints=shape(mesh,a,true).joints){
  const bones=mesh.bones.map((b,i)=>{const bone=new T.Bone();bone.name=b.name;const j=joints[i],q=b.parent>=0?joints[b.parent]:[0,0,0];bone.position.set(j[0]-q[0],j[1]-q[1],j[2]-q[2]);return bone;});
  const parts=[];mesh.bones.forEach((b,i)=>{if(b.parent>=0)bones[b.parent].add(bones[i]);else{group.add(bones[i]);parts.push(bones[i]);}});
  // Rest pose from the joints themselves, so a character swapped in while already placed or scaled in the world binds correctly.
  const skeleton=new T.Skeleton(bones,joints.map(j=>new T.Matrix4().makeTranslation(-j[0],-j[1],-j[2])));group.updateMatrixWorld(true);
  return {skeleton,byName:Object.fromEntries(bones.map(b=>[b.name,b])),parts};
 }
 // Build the people-parts under `group` and report what the motion layer and the model need.
 function build(T,id,a,group){
  const mesh=meshes.get(id),{position,joints}=shape(mesh,a);
  const rig=buildRig(T,mesh,a,group,joints),{skeleton,parts}=rig;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(position,3));g.setAttribute('normal',new T.BufferAttribute(mesh.normal,3));g.setAttribute('uv',new T.BufferAttribute(mesh.uv,2));
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(mesh.joints,4));g.setAttribute('skinWeight',new T.BufferAttribute(mesh.weights,4));g.setIndex(new T.BufferAttribute(mesh.index,1));
  const look=Object.hasOwn(LOOKS,a?.look||'')?a.look:null,base=materials(T,id,mesh),set=look?dayLook(T,id,base,look):base,list=mesh.sections.map((s,i)=>{g.addGroup(s.start,s.count,i);return set[s.material];});
  const body=new T.SkinnedMesh(g,list);body.name='Character: '+id;body.frustumCulled=false;group.add(body);body.bind(skeleton,new T.Matrix4());parts.push(body);
  // The set is picked as the body is drawn (it takes effect from the next frame): world changes happen behind a loading screen.
  let night=false,nightList=null;
  body.onBeforeRender=(renderer,scene)=>{const want=nightNow(scene);if(want===night)return;night=want;
   if(want)nightList??=mesh.sections.map(s=>nightMaterials(T,id,base,look)[s.material]);body.material=want?nightList:list;};
  const mass=(Number.isFinite(a?.weight)?a.weight-72:0)/100;
  const blob=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:GardenCharacterDetails.blobTexture(T),transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2}));
  blob.name='Blob shadow';blob.position.y=.006;blob.scale.set(.62+mass*.25,1,.42+mass*.2);blob.renderOrder=-1;group.add(blob);parts.push(blob);
  return rig;
 }
 const api=root.GardenCharacterRocketbox={nightLook:true,LOOKS:Object.keys(LOOKS),buildRig,textureListeners,CATALOG,DEFAULT,idFor,load,build,loaded:id=>meshes.has(id),thumb:id=>BASE+id+'/thumb.webp?v='+VERSION};
})(typeof window==='object'?window:globalThis);
