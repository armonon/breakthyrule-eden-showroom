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
 // Hair: light catches strands along their length, not across a smooth surface. Two highlights slide along the
 // strand direction (a tight pale one and a broad one in the hair's own colour), light wraps round the volume, and
 // on strand cards the roots sit darker than the lengths.
 function strandLight(material,rooted){
  material.onBeforeCompile=shader=>{
   const chunk=root.THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
    `vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_MAP
	float btrWrap = saturate( dot( geometryNormal, directLight.direction ) * 0.5 + 0.5 );
	irradiance = mix( irradiance, btrWrap * btrWrap * directLight.color, 0.65 );
	vec3 btrH = normalize( directLight.direction + geometryViewDir );
	vec3 btrT1 = normalize( btrT + geometryNormal * ( btrShift - 0.10 ) ), btrT2 = normalize( btrT + geometryNormal * ( btrShift + 0.16 ) );
	float btrS1 = sqrt( max( 0.0, 1.0 - pow2( dot( btrT1, btrH ) ) ) ), btrS2 = sqrt( max( 0.0, 1.0 - pow2( dot( btrT2, btrH ) ) ) );
	reflectedLight.directSpecular += directLight.color * btrWrap * ( vec3( ${rooted?'0.045':'0.012'} ) * pow( btrS1, 220.0 ) + ( material.diffuseColor * 0.4 + vec3( 0.006 ) ) * pow( btrS2, 48.0 ) );
	#endif`);
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>','vec3 btrT = vec3( 0.0, 1.0, 0.0 ); float btrShift = 0.0;\n'+chunk)
    .replace('#include <map_fragment>',`#include <map_fragment>
	#ifdef USE_MAP
	${rooted?'diffuseColor.rgb *= mix( 0.5, 1.08, smoothstep( 0.0, 0.42, vMapUv.y ) );':''}
	#endif`)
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
 function smoothNormals(T,g){
  const p=g.attributes.position,n=p.count,key=new Map(),acc=[],of=new Uint32Array(n);
  for(let i=0;i<n;i++){const k=Math.round(p.getX(i)*2e4)+','+Math.round(p.getY(i)*2e4)+','+Math.round(p.getZ(i)*2e4);let j=key.get(k);if(j===undefined){j=acc.length/3;key.set(k,j);acc.push(0,0,0);}of[i]=j;}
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
   scatter(out,.16);
  }else if(name==='Eyes'){
   out=new T.MeshPhysicalMaterial({name,map:m.map?.image?eyeGrade(T,m.map):m.map,color:new T.Color('#e9e4de'),roughness:.32,metalness:0,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.5,specularIntensity:.6});
   scatter(out,.5);
  }else if(/^(Hair|Beard|Facial hair|Buzz cut|Braids)/i.test(name)||/hair|beard|brow|lash/i.test(name)){
   m.roughness=Math.max(m.roughness??.6,.62);m.metalness=0;m.envMapIntensity=.45;
   const shell=name.match(/^Hair wild curl shell (\d)/),strands=/^Hair wild (strand|spike)|^Hair( spikes)?$|^Buzz cut$|^Beard$/.test(name);
   if(shell){m.alphaTest=[.3,.46,.62,.78][shell[1]-1];m.alphaToCoverage=true;m.side=T.FrontSide;}
   if(/^Hair wild strand/.test(name)){m.alphaTest=.4;m.alphaToCoverage=true;m.side=T.DoubleSide;m.roughness=.85;m.envMapIntensity=.2;if(m.normalMap)m.normalScale.setScalar(.6);}
   if(strands&&m.map){m.roughness=Math.max(m.roughness,.8);m.envMapIntensity=.2;strandLight(m,/^Hair wild strand/.test(name));}
   if(/^Hair$/.test(name)&&!m.transparent){m.alphaToCoverage=true;if(m.alphaTest)m.alphaTest=Math.min(m.alphaTest,.3);}
   if(/brow/i.test(name)){m.opacity=1;m.color.multiplyScalar(.7);}
   m.needsUpdate=true;
  }else if(name==='Teeth'){m.roughness=.25;m.color.set('#d9d2c6');}
  out.userData={...m.userData,look:true};done.set(m,out);done.set(out,out);return out;
 }
 function apply(T,meshes){
  for(const mesh of meshes){
   const list=Array.isArray(mesh.material)?mesh.material:[mesh.material],names=list.map(m=>m?.name||'');
   if(names.some(n=>/^Hair($| spikes)/.test(n))&&!mesh.geometry.userData.lookSmooth){smoothNormals(T,mesh.geometry);mesh.geometry.userData.lookSmooth=true;}
   const next=list.map(m=>upgrade(T,m,mesh.geometry));mesh.material=Array.isArray(mesh.material)?next:next[0];
   const soft=names.some(n=>/lash|brow|Skin details|Beard/i.test(n));mesh.castShadow=!soft;mesh.receiveShadow=!names.some(n=>/lash|brow|Beard|^Hair/i.test(n));
  }
 }
 // A soft studio: an environment of light panels (for reflections and gentle fill) and three shaped lights.
 function environment(T,renderer){
  const s=new T.Scene(),panel=(w,h,c,i,p)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));m.position.set(...p);m.lookAt(0,1.2,0);s.add(m);};
  s.add(new T.Mesh(new T.SphereGeometry(20,24,16),new T.MeshBasicMaterial({color:'#2c2a29',side:T.BackSide})));
  panel(5,4,'#fff3e2',7,[4,3.5,5]);panel(3,5,'#dfe8ff',3,[-6,2.5,2]);panel(8,3,'#ffffff',2.5,[0,7,1]);panel(2.5,4,'#cfdcff',5,[-3,3,-6]);panel(10,2,'#7a6a5c',1,[0,-1,3]);
  const g=new T.PMREMGenerator(renderer),rt=g.fromScene(s,.035);g.dispose();s.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});return rt.texture;
 }
 function stage(T,renderer,scene){
  renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=.98;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  scene.environment=environment(T,renderer);scene.environmentIntensity=.55;
  const key=new T.DirectionalLight('#fff9f2',2.5);key.position.set(2.3,3.1,2.6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0008;key.shadow.normalBias=.03;key.shadow.radius=5;
  Object.assign(key.shadow.camera,{left:-1.6,right:1.6,top:1.7,bottom:-1.7,near:.2,far:12});key.shadow.camera.updateProjectionMatrix();
  const fill=new T.DirectionalLight('#d8e4ff',.7);fill.position.set(-3,1.6,2.2);
  const rim=new T.DirectionalLight('#dfe8ff',1.6);rim.position.set(-2,3,-3.2);
  const hemi=new T.HemisphereLight('#fff6ea','#4a4038',.35);
  scene.add(key,key.target,fill,rim,hemi);key.target.position.set(0,1,0);
  return {key,fill,rim,hemi};
 }
 root.BTRLook={apply,stage,environment};
})(typeof window==='object'?window:globalThis);
