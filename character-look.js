'use strict';
// The look of ara3d characters: studio lighting with a soft environment, and skin, eye and hair materials rebuilt
// from the generator's own textures. Purely visual; geometry, rig and wardrobe are untouched.
(function(root){
 const done=new WeakMap();
 function canvasOf(image,size){const c=document.createElement('canvas');c.width=c.height=size||image.width;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(image,0,0,c.width,c.height);return [c,x];}
 function like(T,src,canvas,color){const t=new T.CanvasTexture(canvas);t.flipY=src.flipY;t.wrapS=src.wrapS;t.wrapT=src.wrapT;t.channel=src.channel;t.colorSpace=color?src.colorSpace:T.NoColorSpace;t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;return t;}
 // Pores and fine relief for skin: the albedo's own fine detail plus grain, as a height map.
 function skinBump(T,map){
  const N=1024,[c,x]=canvasOf(map.image,N),[lo]=canvasOf(map.image,96),[b,bx]=canvasOf(lo,N);
  const a=x.getImageData(0,0,N,N),l=bx.getImageData(0,0,N,N),d=a.data,e=l.data;let s=12345;
  for(let i=0;i<d.length;i+=4){s=(s*1664525+1013904223)>>>0;const g=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)-(e[i]*.3+e[i+1]*.59+e[i+2]*.11),n=((s>>>16)&255)/255-.5;const v=Math.max(0,Math.min(255,128+g*1.6+n*26));d[i]=d[i+1]=d[i+2]=v;d[i+3]=255;}
  x.putImageData(a,0,0);return like(T,map,c,false);
 }
 // The stock iris textures run red-orange; real brown eyes are far darker and less saturated.
 function eyeGrade(T,map){
  const [c,x]=canvasOf(map.image),a=x.getImageData(0,0,c.width,c.height),d=a.data;
  for(let i=0;i<d.length;i+=4){const r=d[i],g=d[i+1],b=d[i+2],k=Math.max(0,Math.min(1,(r-Math.max(g,b)-18)/40));if(k>0){d[i]=r*(1-.5*k);d[i+1]=g*(1-.28*k);d[i+2]=b*(1-.2*k);}
   else{d[i]=r*.97;d[i+1]=g*.96;d[i+2]=b*.95;}}
  x.putImageData(a,0,0);return like(T,map,c,true);
 }
 // Light that wraps past the shadow line, warmer the deeper it goes: a cheap stand-in for light scattering in skin.
 function scatter(material,amount){
  material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>',root.THREE.ShaderChunk.lights_physical_pars_fragment.replace(
   'vec3 irradiance = dotNL * directLight.color;',
   `vec3 wrapW = vec3(${(amount).toFixed(3)}, ${(amount*.42).toFixed(3)}, ${(amount*.25).toFixed(3)});
	vec3 irradiance = saturate( ( dot( geometryNormal, directLight.direction ) + wrapW ) / ( 1.0 + wrapW ) ) * directLight.color;`));};
  material.customProgramCacheKey=()=>'btr-scatter-'+amount;
 }
 // Soft card edges by coverage. Such a material also writes its edge alpha into the picture; drawn straight to the page's
 // canvas (phones, graphics on Low) that made holes the white page showed through, so hair glittered white. The picture's
 // own alpha is kept instead.
 function covered(T,m){m.alphaToCoverage=true;m.blending=T.CustomBlending;m.blendEquation=T.AddEquation;m.blendSrc=T.OneFactor;m.blendDst=T.ZeroFactor;m.blendSrcAlpha=T.ZeroFactor;m.blendDstAlpha=T.OneFactor;}
 // Hair: light catches strands along their length, not across a smooth surface. Two highlights slide along the
 // strand direction (a tight pale one and a broad one in the hair's own colour), light wraps round the volume, and
 // on strand cards the roots sit darker than the lengths.
 function strandLight(material,rooted){
  material.onBeforeCompile=shader=>{
   const chunk=root.THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
    `vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_MAP
	float btrWrap = saturate( dot( geometryNormal, directLight.direction ) * 0.5 + 0.5 );
	irradiance = mix( irradiance, btrWrap * btrWrap * directLight.color, 0.5 );
	vec3 btrH = normalize( directLight.direction + geometryViewDir );
	vec3 btrT1 = normalize( btrT + geometryNormal * ( btrShift - 0.10 ) ), btrT2 = normalize( btrT + geometryNormal * ( btrShift + 0.16 ) );
	float btrS1 = sqrt( max( 0.0, 1.0 - pow2( dot( btrT1, btrH ) ) ) ), btrS2 = sqrt( max( 0.0, 1.0 - pow2( dot( btrT2, btrH ) ) ) );
	reflectedLight.directSpecular += directLight.color * btrWrap * ( vec3( ${rooted?'0.012':'0.004'} ) * pow( btrS1, 220.0 ) + ( material.diffuseColor * 0.4 + vec3( 0.006 ) ) * pow( btrS2, 48.0 ) );
	#endif`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>','vec3 btrT = vec3( 0.0, 1.0, 0.0 ); float btrShift = 0.0;\n'+chunk)
    .replace('#include <map_fragment>',`#include <map_fragment>
	#ifdef USE_MAP
	${rooted?'diffuseColor.rgb *= mix( 0.55, 0.96, smoothstep( 0.0, 0.42, vMapUv.y ) );':''}
	#endif`)
    .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
	// Hair's own highlight is the pair above; the plain surface shine (white at glancing angles) is held well down.
	reflectedLight.directSpecular *= 0.3; reflectedLight.indirectSpecular *= 0.5;`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
	#ifdef USE_MAP
	{ vec3 btrP1 = dFdx( -vViewPosition ), btrP2 = dFdy( -vViewPosition ); vec2 btrU1 = dFdx( vMapUv ), btrU2 = dFdy( vMapUv );
	  vec3 btrV = btrP1 * btrU2.x - btrP2 * btrU1.x; btrV -= normal * dot( btrV, normal );
	  if ( dot( btrV, btrV ) > 1e-16 ) btrT = normalize( btrV );
	  btrShift = ( texture2D( map, vMapUv ).g - 0.6 ) * 0.55; }
	#endif`);
  };
  material.customProgramCacheKey=()=>'btr-strand-'+(rooted?1:0);
 }
 // Add to a material's shader without losing what is already hooked onto it.
 function extend(material,key,fn){
  const before=material.onBeforeCompile,beforeKey=material.customProgramCacheKey;
  material.onBeforeCompile=(shader,renderer)=>{before?.call(material,shader,renderer);fn(shader);};
  material.customProgramCacheKey=()=>(beforeKey?beforeKey.call(material):'')+'|'+key;material.needsUpdate=true;
 }
 // Small tiling textures for surface grain: suede nap, sheepskin fleece and the diagonal weave of denim.
 const grains=new Map();
 function grain(T,kind){
  if(grains.has(kind))return grains.get(kind);
  const N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d'),im=x.createImageData(N,N),d=im.data;let s=kind.length*7919+11;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  const f=new Float32Array(N*N);
  if(kind==='rib'){for(let j=0;j<N;j++)for(let i=0;i<N;i++)f[j*N+i]=.5+.42*Math.sin(i*Math.PI/16)+.1*(rnd()-.5);}
  else if(kind==='pore'){for(let i=0;i<N*N;i++)f[i]=rnd();for(let p=0;p<2;p++){const g=f.slice();for(let j=0;j<N;j++)for(let i=0;i<N;i++){let a=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++)a+=g[((j+dj+N)%N)*N+((i+di+N)%N)];f[j*N+i]=a/9;}}
   let lo=1,hi=0;for(const v of f){lo=Math.min(lo,v);hi=Math.max(hi,v);}for(let i=0;i<f.length;i++){const v=(f[i]-lo)/(hi-lo||1);f[i]=Math.min(1,v*1.25);}}
  else if(kind==='jersey'){for(let j=0;j<N;j++)for(let i=0;i<N;i++)f[j*N+i]=.5+.3*Math.sin(i*Math.PI/2)*(.6+.4*Math.sin(j*Math.PI/3+i))+.25*(rnd()-.5);}
  else if(kind==='twill'){for(let j=0;j<N;j++)for(let i=0;i<N;i++){const w=.5+.5*Math.sin((i+j)*Math.PI/4),weft=((i*3+j*5)%16<2)?.35:0;f[j*N+i]=.34+.42*w+weft*rnd()+.16*(rnd()-.5);}}
  else{for(let i=0;i<N*N;i++)f[i]=rnd();const blur=kind==='fleece'?5:1,passes=kind==='fleece'?3:1;
   for(let p=0;p<passes;p++){const g=f.slice();for(let j=0;j<N;j++)for(let i=0;i<N;i++){let a=0;for(let k=-blur;k<=blur;k++)a+=g[((j+(p%2?k:0)+N)%N)*N+((i+(p%2?0:k)+N)%N)];f[j*N+i]=a/(2*blur+1);}}
   let lo=1,hi=0;for(const v of f){lo=Math.min(lo,v);hi=Math.max(hi,v);}for(let i=0;i<f.length;i++)f[i]=(f[i]-lo)/(hi-lo||1);}
  for(let i=0;i<N*N;i++){const v=Math.max(0,Math.min(255,f[i]*255));d[i*4]=d[i*4+1]=d[i*4+2]=v;d[i*4+3]=255;}
  x.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.NoColorSpace;t.anisotropy=8;grains.set(kind,t);return t;
 }
 // Fine detail multiplied into a material's own colour map (cloth that already has a colour and a normal map).
 function weave(T,material,kind,repeat,strength){
  const tex=grain(T,kind);
  extend(material,'weave-'+kind+repeat,shader=>{shader.uniforms.btrWeave={value:tex};
   shader.fragmentShader='uniform sampler2D btrWeave;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
	#ifdef USE_MAP
	{ vec2 btrUv = vMapUv * ${repeat.toFixed(1)}; float btrFade = 1.0 - smoothstep( 0.25, 0.9, max( length( dFdx( btrUv ) ), length( dFdy( btrUv ) ) ) );
	  diffuseColor.rgb *= 1.0 + ( texture2D( btrWeave, btrUv ).r - 0.55 ) * ${strength.toFixed(2)} * btrFade; }
	#endif`);});
 }
 // Secondary motion. Hair below the ears and cloth below the chest are not rigid: each trails a little behind the
 // head or hips when they move and swings back, and drifts slightly at rest. The amount grows towards the tips and
 // the hem (read from each vertex's height in the rest pose), so roots and waistbands stay put.
 const SWAY={hair:{reach:.085,stiff:70,damp:5.5,drift:.006,reach2:.2,stiff2:24,damp2:2.6,breeze:.011},cloth:{reach:.08,stiff:60,damp:5,drift:.006,reach2:0,stiff2:40,damp2:5,breeze:0}};
 // Hair moves as hair, not as one piece: the lengths trail the head on a quick spring and the ends on a slower,
 // looser one, so a turn of the head runs down the hair as a wave and the tips arrive last and swing past. Every
 // lock has its own timing, and a light breeze passes through in gusts, so hair at rest is never quite still.
 function swayable(T,material,kind){
  if(material.userData.btrSway)return material.userData.btrSway;
  const cards=/^Hair wild strand/.test(material.name||'');
  const u=material.userData.btrSway={kind,lag:{value:new T.Vector3()},lag2:{value:new T.Vector3()},span:{value:new T.Vector4(0,-1,9,10)},time:{value:0},breeze:{value:new T.Vector3()}};
  extend(material,'sway2'+(cards?'c':''),shader=>{shader.uniforms.btrLag=u.lag;shader.uniforms.btrLag2=u.lag2;shader.uniforms.btrSpan=u.span;shader.uniforms.btrTime=u.time;shader.uniforms.btrBreeze=u.breeze;
   shader.vertexShader='uniform vec3 btrLag; uniform vec3 btrLag2; uniform vec3 btrBreeze; uniform vec4 btrSpan; uniform float btrTime;\n'+shader.vertexShader.replace('#include <skinning_vertex>',`#include <skinning_vertex>
	{ float btrW = smoothstep( btrSpan.x, btrSpan.y, position.y ) * ( 1.0 - smoothstep( btrSpan.z, btrSpan.w, abs( position.x ) ) ); btrW *= btrW;
	  ${cards?'float btrTip = clamp( ( 0.985 - uv.y ) / 0.97, 0.0, 1.0 ), btrLock = floor( uv.x * 37.0 ) * 1.7 + position.x * 23.0 + position.z * 17.0; float btrFree = btrTip * btrTip;':'float btrTip = btrW, btrLock = position.x * 9.0 + position.z * 7.0; float btrFree = 0.0;'}
	  float btrF = sin( btrTime * 2.3 + btrLock + position.y * 5.0 ) + 0.6 * sin( btrTime * 3.7 + btrLock * 1.9 + position.y * 3.0 );
	  float btrG = sin( btrTime * 1.4 + btrLock * 0.7 - btrTip * 3.0 ) + 0.5 * sin( btrTime * 2.9 + btrLock * 1.3 - btrTip * 5.0 );
	  vec3 btrMove = btrLag * btrW + btrLag2 * btrW * btrW * ( 0.75 + 0.25 * sin( btrLock * 3.1 ) );
	  btrMove += ( length( btrLag ) + length( btrLag2 ) ) * 0.22 * vec3( btrF, 0.0, -btrF ) * btrW;
	  float btrLoose = btrW + 0.22 * btrFree;
	  btrMove += btrBreeze * btrLoose * ( 0.55 + 0.45 * btrG ) + vec3( btrBreeze.z, 0.0, -btrBreeze.x ) * 0.5 * btrF * btrLoose;
	  btrMove.y += dot( btrMove, btrMove ) * 2.2;
	  transformed += btrMove; }`);});
  return u;
 }
 // Rainbow skin: the painted skin keeps its shading (lips, creases, shadowed hollows) and takes one colour that runs
 // round the whole wheel every few seconds, or holds at one hue (`rainbow:{hue}` to sway(); null hue = changing).
 const RAINBOW_SECONDS=3.2;
 function rainbowed(T,material){
  if(material.userData.btrRainbow)return material.userData.btrRainbow;
  const u=material.userData.btrRainbow={value:new T.Color('#ff0000')};
  extend(material,'rainbow',shader=>{shader.uniforms.btrRainbow=u;
   shader.fragmentShader='uniform vec3 btrRainbow;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
	{ float btrL = dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) ); diffuseColor.rgb = btrRainbow * ( 0.5 + 0.5 * smoothstep( 0.0, 0.45, btrL ) ); }`);});
  return u;
 }
 // sway(T,{root,byName,meshes,height,rainbow}) -> update(t): call once a frame with the time in seconds.
 function sway(T,model){
  const sets=[];
  for(const [kind,bone,test] of [['hair','head',n=>/^Hair($| wild| spikes)|^Braids/.test(n)],['cloth','root',n=>/^Wardrobe .* (cloth|rib|stitch|decor\d+)$/.test(n)]]){
   const b=model.byName[bone];if(!b)continue;const mats=new Set();
   for(const mesh of model.meshes)for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])if(m&&test(m.name||''))mats.add(swayable(T,m,kind));
   if(!mats.size)continue;
   model.root.updateWorldMatrix(true,true);const y=model.root.worldToLocal(b.getWorldPosition(new T.Vector3())).y,k=(model.height||1.75)/1.75;
   const span=kind==='hair'?[y+.07*k,y-.26*k,9,10]:[y+.36*k,y+.04*k,.3*k,.42*k];
   sets.push({cfg:SWAY[kind],bone:b,mats:[...mats],span,drop:new T.Vector3(0,-.25*k,0),p:null,v:new T.Vector3(),p2:null,v2:new T.Vector3(),k});
  }
  // Characters of the same build share materials, so each one hands its own colour over just before it is drawn.
  const look=model.rainbow&&typeof model.rainbow==='object'?model.rainbow:model.rainbow?{hue:null}:null,tone=new T.Color('#ff0000');
  if(look)for(const mesh of model.meshes)for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material])if(m&&/^Skin$/.test(m.name||'')){const u=rainbowed(T,m);mesh.onBeforeRender=()=>{u.value.copy(tone);m.uniformsNeedUpdate=true;};}
  const target=new T.Vector3(),q=new T.Quaternion(),a=new T.Vector3(),local=new T.Vector3(),local2=new T.Vector3(),wind=new T.Vector3();let last=null;
  // One loose end chasing the point it would hang at if it were rigid, on a damped spring; the offset comes back
  // in the character's own space (the shader moves vertices there).
  const chase=(p,v,stiff,damp,reach,dt,out)=>{
   for(let n=Math.max(1,Math.ceil(dt/.008)),h=dt/n,i=0;i<n&&dt>0;i++){a.copy(target).sub(p).multiplyScalar(stiff).addScaledVector(v,-damp);v.addScaledVector(a,h);p.addScaledVector(v,h);}
   out.copy(p).sub(target);const len=out.length();if(len>reach){out.multiplyScalar(reach/len);p.copy(target).add(out);}
   return out.applyQuaternion(q);
  };
  return t=>{
   if(look)tone.setHSL(look.hue??(t/RAINBOW_SECONDS)%1,.95,.52);
   const dt=last===null?0:Math.min(.05,Math.max(0,t-last));last=t;
   for(const s of sets){
    s.bone.getWorldQuaternion(q);s.bone.getWorldPosition(target).add(a.copy(s.drop).applyQuaternion(q));
    if(!s.p||s.p.distanceToSquared(target)>1){s.p=target.clone();s.v.set(0,0,0);s.p2=target.clone();s.v2.set(0,0,0);}
    model.root.getWorldQuaternion(q).invert();
    chase(s.p,s.v,s.cfg.stiff,s.cfg.damp,s.cfg.reach*s.k,dt,local);
    if(s.cfg.reach2)chase(s.p2,s.v2,s.cfg.stiff2,s.cfg.damp2,s.cfg.reach2*s.k,dt,local2);else local2.set(0,0,0);
    // A slow drift so nothing is ever frozen, and a breeze that comes and goes, turning slowly.
    local.x+=s.cfg.drift*s.k*(Math.sin(t*.9)+.5*Math.sin(t*2.1+1.3));local.z+=s.cfg.drift*s.k*.6*Math.sin(t*1.3+.7);
    const gust=s.cfg.breeze*s.k*Math.max(0,.45+.4*Math.sin(t*.37)+.3*Math.sin(t*.83+2.1)),dir=.6*Math.sin(t*.11)+.5;
    wind.set(Math.cos(dir)*gust,0,-Math.sin(dir)*gust*.6);
    for(const u of s.mats){u.lag.value.copy(local);u.lag2.value.copy(local2);u.breeze.value.copy(wind);u.span.value.fromArray(s.span);u.time.value=t;}
   }
  };
 }
 // One number for a place (to a twentieth of a millimetre, within 3 m of the middle): the same welding as text keys, several times quicker.
 const spot=(x,y,z)=>((Math.round(x*2e4)+65536)*131072+Math.round(y*2e4)+65536)*131072+Math.round(z*2e4)+65536;
 function smoothNormals(T,g){
  const p=g.attributes.position,n=p.count,key=new Map(),acc=[],of=new Uint32Array(n);
  for(let i=0;i<n;i++){const k=spot(p.getX(i),p.getY(i),p.getZ(i));let j=key.get(k);if(j===undefined){j=acc.length/3;key.set(k,j);acc.push(0,0,0);}of[i]=j;}
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),idx=g.index,count=idx?idx.count:n;
  for(let f=0;f<count;f+=3){const i0=idx?idx.getX(f):f,i1=idx?idx.getX(f+1):f+1,i2=idx?idx.getX(f+2):f+2;a.fromBufferAttribute(p,i0);b.fromBufferAttribute(p,i1).sub(a);c.fromBufferAttribute(p,i2).sub(a);b.cross(c);for(const i of [i0,i1,i2]){acc[of[i]*3]+=b.x;acc[of[i]*3+1]+=b.y;acc[of[i]*3+2]+=b.z;}}
  const out=new Float32Array(n*3);for(let i=0;i<n;i++){const j=of[i]*3,l=Math.hypot(acc[j],acc[j+1],acc[j+2])||1;out[i*3]=acc[j]/l;out[i*3+1]=acc[j+1]/l;out[i*3+2]=acc[j+2]/l;}
  g.setAttribute('normal',new T.BufferAttribute(out,3));
 }
 // One material, upgraded once (materials are shared by every model built from a cached character).
 function upgrade(T,m,geometry){
  if(!m||done.has(m))return done.get(m)||m;let out=m;const name=m.name||'';
  if(/^(Skin|Skin details|Mouth)$/.test(name)){
   out=new T.MeshPhysicalMaterial({name,map:m.map,color:m.color,roughnessMap:m.roughnessMap,roughness:name==='Mouth'?.4:m.roughnessMap?.8:.5,metalness:0,transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,depthWrite:m.depthWrite,side:m.side,
    specularIntensity:.6,envMapIntensity:.85,polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits});
   if(name==='Skin'&&m.map?.image){out.bumpMap=skinBump(T,m.map);out.bumpScale=1.1;}
   scatter(out,.12);
   // Skin is never smooth or evenly coloured: pores and fine creases break up its shine, its tone mottles slightly,
   // and it is less saturated than the stock texture. The detail fades out by itself with distance.
   if(name==='Skin'&&out.bumpMap){const pore=grain(T,'pore');
    extend(out,'pores',shader=>{shader.uniforms.btrPore={value:pore};
     shader.fragmentShader='uniform sampler2D btrPore;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
	float btrFine = texture2D( btrPore, vMapUv * 150.0 ).r, btrMid = texture2D( btrPore, vMapUv * 37.0 + 0.37 ).r, btrBroad = texture2D( btrPore, vMapUv * 6.0 + 0.11 ).r;
	float btrSkinH = btrFine * 0.6 + btrMid * 0.4;
	diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( 0.3, 0.59, 0.11 ) ) ), diffuseColor.rgb, 0.86 ) * ( 0.9 + 0.2 * btrBroad ) * ( 0.96 + 0.08 * btrMid );`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
	roughnessFactor = clamp( roughnessFactor * ( 0.62 + 0.62 * btrSkinH ), 0.28, 1.0 );`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
	normal = perturbNormalArb( - vViewPosition, normal, vec2( dFdx( btrSkinH ), dFdy( btrSkinH ) ) * 0.9, faceDirection );`);
    });}
  }else if(name==='Eyes'){
   out=new T.MeshPhysicalMaterial({name,map:m.map?.image?eyeGrade(T,m.map):m.map,color:new T.Color('#e9e4de'),roughness:.32,metalness:0,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.5,specularIntensity:.6});
   scatter(out,.5);
  }else if(/^(Hair|Beard|Facial hair|Buzz cut|Braids)/i.test(name)||/hair|beard|brow|lash/i.test(name)){
   m.roughness=Math.max(m.roughness??.6,.62);m.metalness=0;m.envMapIntensity=.45;
   const shell=name.match(/^Hair wild curl shell (\d)/),strands=/^Hair wild (strand|spike)|^Hair( spikes)?$|^Beard$/.test(name);
   if(shell){m.alphaTest=[.3,.46,.62,.78][shell[1]-1];covered(T,m);m.side=T.FrontSide;}
   if(/^Hair wild strand/.test(name)){m.alphaTest=.4;covered(T,m);m.side=T.DoubleSide;m.roughness=1;m.envMapIntensity=.06;if(m.normalMap)m.normalScale.setScalar(.35);}
   // Dark hair must stay dark: a broad white shine over it reads as grey, or as white edges on ribbons of hair.
   if(/^Hair wild spike/.test(name)){m.roughness=Math.max(m.roughness,.9);m.envMapIntensity=.08;if(m.normalMap)m.normalScale.setScalar(.4);}
   if(/^Hair$/.test(name)){m.roughness=Math.max(m.roughness,.85);m.envMapIntensity=.12;}
   if(strands&&m.map){m.roughness=Math.max(m.roughness,.8);m.envMapIntensity=Math.min(m.envMapIntensity,.2);strandLight(m,/^Hair wild strand/.test(name));}
   if(/^Hair$/.test(name)&&!m.transparent){covered(T,m);if(m.alphaTest)m.alphaTest=Math.min(m.alphaTest,.3);}
   // Cropped hair is a matt nap on the scalp: single hairs must not catch the light as bright or dark flecks.
   if(name==='Buzz cut'){m.roughness=1;m.envMapIntensity=0;covered(T,m);}
   if(/brow/i.test(name)){m.opacity=1;m.color.multiplyScalar(.7);}
   m.needsUpdate=true;
  }else if(/^Sheepskin boot/.test(name)){
   // Suede: no shine, a soft pale bloom at glancing angles and a fine nap; the cuff is deep fleece, the sole matt rubber.
   const fleece=/fleece/.test(name),sole=/sole/.test(name),g=grain(T,fleece?'fleece':'suede').clone();g.repeat.setScalar(fleece?5:sole?3:9);g.needsUpdate=true;
   out=new T.MeshPhysicalMaterial({name,color:m.color,roughness:sole?.82:1,metalness:0,side:m.side,envMapIntensity:sole?.5:.35,bumpMap:g,bumpScale:fleece?3:sole?.6:2.6,
    sheen:sole?0:1,sheenRoughness:fleece?.7:.45,sheenColor:new T.Color(fleece?'#ffffff':'#fff6e8'),specularIntensity:sole?.4:.15});
  }else if(/^(Baggy jeans|Jeans legs)/.test(name)){
   m.roughness=.92;m.envMapIntensity=.45;if(m.map)weave(T,m,'twill',46,.5);
  }else if(/^Sweatpants/.test(name)){
   // Cotton jersey: matt, a soft bloom at glancing angles and the fine vertical rib of the knit.
   const g=grain(T,'jersey').clone();g.repeat.set(60,60);g.needsUpdate=true;
   out=new T.MeshPhysicalMaterial({name,color:m.color,map:m.map,roughness:1,metalness:0,side:m.side,envMapIntensity:.4,bumpMap:g,bumpScale:1.6,sheen:.7,sheenRoughness:.6,sheenColor:new T.Color('#ffffff'),specularIntensity:.2});
   // The elastic waistband is gathered: close vertical ribs. The drawstring is a plain woven cord.
   if(/band$/.test(name)){const rb=grain(T,'rib').clone();rb.repeat.set(6,1);rb.needsUpdate=true;out.bumpMap=rb;out.bumpScale=2.6;}
   if(/cord$/.test(name)){out.bumpScale=.8;out.sheen=.3;}
  }else if(/^Wardrobe .* (cloth|rib)$/.test(name)&&m.isMeshPhysicalMaterial){
   // Woven cotton, not clay: no gloss at all, a soft pale bloom at glancing angles, and the weave deep enough to read.
   m.roughness=1;m.specularIntensity=.12;m.envMapIntensity=.3;m.sheen=.85;m.sheenRoughness=.5;if(m.normalMap)m.normalScale.setScalar(Math.max(m.normalScale.x,.55));
   // Rib trim (collar, cuffs): the knit's raised ribs run across the band.
   if(/ rib$/.test(name)){const g=grain(T,'rib').clone();g.repeat.set(.5,1);g.needsUpdate=true;m.normalMap=null;m.bumpMap=g;m.bumpScale=.8;m.color.multiplyScalar(.94);}
   m.needsUpdate=true;
  }else if(name==='Teeth'){m.roughness=.25;m.color.set('#d9d2c6');}
  out.userData={...m.userData,look:true};done.set(m,out);done.set(out,out);return out;
 }
 // Folds in cloth are darker in their valleys: light reaches the bottom of a crease from fewer directions. How deep
 // each point of cloth lies below the smoothed-out surface around it is worked out once and stored per vertex; a
 // mesh without that data draws unshaded.
 const occluded=new WeakMap();
 function occlusion(T,mesh,material){
  const g=mesh.geometry,pos=g.attributes.position,nor=g.attributes.normal,index=g.index;if(!pos||!nor||!index)return;
  let occ=occluded.get(pos);if(!occ){occ=new T.Float32BufferAttribute(new Float32Array(pos.count),1);occluded.set(pos,occ);}
  if(g.attributes.btrOcc!==occ)g.setAttribute('btrOcc',occ);
  if(!material.userData.btrOcc){material.userData.btrOcc=true;
   extend(material,'occ',shader=>{
    shader.vertexShader='attribute float btrOcc;\nvarying float vBtrOcc;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n\tvBtrOcc = btrOcc;');
    shader.fragmentShader='varying float vBtrOcc;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n\tdiffuseColor.rgb *= 1.0 - vBtrOcc;');
   });}
  if(g.userData.btrOccDone)return;g.userData.btrOccDone=true;
  // Weld the section's vertices by position (seams duplicate them), then find neighbours from its triangles.
  const P=pos.array,N=nor.array,I=index.array,weld=new Map(),of=new Int32Array(pos.count).fill(-1),wp=[],wn=[];
  for(let k=0;k<I.length;k++){const v=I[k];if(of[v]>=0)continue;const key=spot(P[v*3],P[v*3+1],P[v*3+2]);let w=weld.get(key);
   if(w===undefined){w=wp.length/3;weld.set(key,w);wp.push(P[v*3],P[v*3+1],P[v*3+2]);wn.push(0,0,0);}of[v]=w;wn[w*3]+=N[v*3];wn[w*3+1]+=N[v*3+1];wn[w*3+2]+=N[v*3+2];}
  const n=wp.length/3,nb=Array.from({length:n},()=>new Set());
  for(let k=0;k<I.length;k+=3){const a=of[I[k]],b=of[I[k+1]],c=of[I[k+2]];if(a!==b){nb[a].add(b);nb[b].add(a);}if(b!==c){nb[b].add(c);nb[c].add(b);}if(a!==c){nb[a].add(c);nb[c].add(a);}}
  const nbs=nb.map(s=>[...s]);let S=Float32Array.from(wp);
  for(let pass=0;pass<16;pass++){const O=S.slice();for(let i=0;i<n;i++){const l=nbs[i];if(l.length<3)continue;let x=0,y=0,z=0;for(const j of l){x+=O[j*3];y+=O[j*3+1];z+=O[j*3+2];}S[i*3]=(O[i*3]+x/l.length)/2;S[i*3+1]=(O[i*3+1]+y/l.length)/2;S[i*3+2]=(O[i*3+2]+z/l.length)/2;}}
  let shade=new Float32Array(n);
  for(let i=0;i<n;i++){const l=Math.hypot(wn[i*3],wn[i*3+1],wn[i*3+2])||1,depth=((S[i*3]-wp[i*3])*wn[i*3]+(S[i*3+1]-wp[i*3+1])*wn[i*3+1]+(S[i*3+2]-wp[i*3+2])*wn[i*3+2])/l;
   shade[i]=Math.max(0,Math.min(1,depth/.006))*.42;}
  for(let pass=0;pass<2;pass++){const O=shade.slice();for(let i=0;i<n;i++){const l=nbs[i];if(!l.length)continue;let m=0;for(const j of l)m+=O[j];shade[i]=(O[i]+m/l.length)/2;}}
  for(let v=0;v<pos.count;v++)if(of[v]>=0)occ.array[v]=shade[of[v]];
  occ.needsUpdate=true;
 }
 function* dress(T,meshes){
  for(const mesh of meshes){
   const list=Array.isArray(mesh.material)?mesh.material:[mesh.material],names=list.map(m=>m?.name||'');
   if(names.some(n=>/^Hair($| spikes)|^Buzz cut$/.test(n))&&!mesh.geometry.userData.lookSmooth){smoothNormals(T,mesh.geometry);mesh.geometry.userData.lookSmooth=true;yield;}
   const next=[];for(const m of list){const fresh=!!m&&!done.has(m);next.push(upgrade(T,m,mesh.geometry));if(fresh)yield;}mesh.material=Array.isArray(mesh.material)?next:next[0];
   if(next.length===1&&/^(Wardrobe .* (cloth|rib)|Sweatpants.*)$/.test(next[0].name||'')){const fresh=!mesh.geometry.userData.btrOccDone;occlusion(T,mesh,next[0]);if(fresh)yield;}
   const soft=names.some(n=>/lash|brow|Skin details|Beard|Buzz cut/i.test(n));mesh.castShadow=!soft;mesh.receiveShadow=!names.some(n=>/lash|brow|Beard|^Hair|Buzz cut/i.test(n));
  }
 }
 function apply(T,meshes){for(const _ of dress(T,meshes));}
 // The same work ahead of time, a piece at a time with `pause` between, on a parsed character (BTRAra.prepare's entry): the
 // results stay with its shapes and materials, so the apply() of a model made from it has nothing left to do.
 async function warm(T,entry,pause){const meshes=entry.sections.map(s=>({geometry:s.geometry,material:s.material}));for(const _ of dress(T,meshes))await pause();}
 // A soft studio: an environment of light panels (for reflections and gentle fill) and three shaped lights.
 function environment(T,renderer){
  const s=new T.Scene(),panel=(w,h,c,i,p)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(...p);m.lookAt(0,1.2,0);s.add(m);};
  s.add(new T.Mesh(new T.SphereGeometry(20,24,16),new T.MeshBasicMaterial({color:'#2c2a29',side:T.BackSide})));
  panel(5,4,'#fff3e2',7,[4,3.5,5]);panel(3,5,'#dfe8ff',3,[-6,2.5,2]);panel(8,3,'#ffffff',2.5,[0,7,1]);panel(2.5,4,'#cfdcff',5,[-3,3,-6]);panel(10,2,'#7a6a5c',1,[0,-1,3]);
  const g=new T.PMREMGenerator(renderer),rt=g.fromScene(s,.035);g.dispose();s.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});return rt.texture;
 }
 function stage(T,renderer,scene){
  renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=.98;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  scene.environment=environment(T,renderer);scene.environmentIntensity=.5;
  const key=new T.DirectionalLight('#fff9f2',3);key.position.set(2.7,3.4,2.1);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0008;key.shadow.normalBias=.03;key.shadow.radius=5;
  Object.assign(key.shadow.camera,{left:-1.6,right:1.6,top:1.7,bottom:-1.7,near:.2,far:12});key.shadow.camera.updateProjectionMatrix();
  const fill=new T.DirectionalLight('#d8e4ff',.45);fill.position.set(-3,1.6,2.2);
  const rim=new T.DirectionalLight('#dfe8ff',1.6);rim.position.set(-2,3,-3.2);
  const hemi=new T.HemisphereLight('#fff6ea','#4a4038',.24);
  scene.add(key,key.target,fill,rim,hemi);key.target.position.set(0,1,0);
  return {key,fill,rim,hemi};
 }
 // Free what apply() made for a material that is being thrown away (its own textures are the caller's to free).
 function release(m){const up=done.get(m);if(!up||up===m)return;for(const k of ['map','bumpMap'])if(up[k]&&up[k]!==m[k])up[k].dispose();up.dispose();done.delete(m);}
 root.BTRLook={apply,warm,stage,environment,sway,release};
})(typeof window==='object'?window:globalThis);
