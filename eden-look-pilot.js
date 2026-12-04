'use strict';
// Look pilot (?look=pilot only): the Moon Temple area dressed with free scanned assets, to judge the look pass before
// it spreads to the district. Everything comes from assets/look-pilot/ (CC0 Poly Haven and ambientCG scans, slimmed
// and compressed; EZ-Tree, MIT). Nothing here changes the game without the flag.
//   - the forecourt: scanned cobbles with moss creeping in from the edges and the temple's foot (replaces flat concrete)
//   - the temple stone: a scanned travertine detail layer over its own texture, sampled in world space (no UVs needed)
//   - moon rocks at its corners, statues and planters flanking the steps, mossy rocks at the trees' feet
//   - two EZ-Tree oaks framing the forecourt, grown in the page
// Debug handle: window.edenLookPilot.state()
(function(){
 if(!/[?&]look=pilot\b/.test(location.search))return;
 const BASE='/assets/look-pilot/',st={ready:false,step:'waiting',props:0,trees:0,plaza:null,errors:[]};
 window.edenLookPilot={state:()=>JSON.parse(JSON.stringify(st))};
 const wait=(f,ms=400)=>new Promise(ok=>{(function w(){let v=null;try{v=f();}catch{}if(v)ok(v);else setTimeout(w,ms);})();});
 const fail=(what,e)=>{st.errors.push(what+': '+(e?.message||e));console.warn('look pilot',what,e);};

 (async()=>{
  const S=await wait(()=>window.breakThyRuleShowroom);
  await wait(()=>S.getState?.().district?.models?.temple==='model');
  const site=await wait(()=>S.garden().district.breaker?.site('temple')?.scene&&S.garden().district.breaker.site('temple'));
  const T=window.THREE,district=S.garden().district,root=district.root;
  const group=new T.Group();group.name='Look pilot';root.add(group);
  const tex=new T.TextureLoader(),maxAniso=S.renderer?.()?.capabilities?.getMaxAnisotropy?.()||4;
  const map=(file,{srgb=true,repeat=true}={})=>{const t=tex.load(BASE+'ground/'+file);if(srgb)t.colorSpace=T.SRGBColorSpace;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(8,maxAniso);return t;};

  // ---- the ground under a point: the district's own surfaces, never ours or the breaker's chunks
  const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),from=new T.Vector3();
  // every visible plain mesh in the scene (the district's floors are merged; the garden terrain lies under it)
  const solid=[];(root.parent||root).traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh&&o.visible&&o.geometry?.attributes?.position)solid.push(o);});st.solid=solid.length;
  // cast from 4 m up: under cornices and canopies, above the steps
  function groundAt(x,z){from.set(x,4,z);ray.set(from,down);ray.far=8;const hit=ray.intersectObjects(solid,false).find(h=>!group.getObjectById(h.object.id));return hit?hit.point.y:null;}

  // ---- 1. the forecourt
  st.step='forecourt';
  try{
   const base=[[-12,-29.5],[-8,-29.5],[-16,-29.5],[-12,-31]].map(([x,z])=>groundAt(x,z)).filter(v=>v!=null).sort((a,b)=>a-b);
   const y0=base.length?base[Math.floor(base.length/2)]:0;
   // The forecourt is a paving layer 2.5 cm over the road surface (the ray misses it), so the cobbles sit just above
   // that and their edges come from the temple itself:
   // from the foot of its steps (the model's front, +Z) out to the kerb line, a little wider than its front.
   const tb=new T.Box3().setFromObject(site.scene);
   const back=tb.max.z+.02,front=-28.25,left=Math.max(tb.min.x-1.8,-22.6),right=Math.min(tb.max.x+1.8,-1.4);
   st.templeBox={min:[+tb.min.x.toFixed(2),+tb.min.z.toFixed(2)],max:[+tb.max.x.toFixed(2),+tb.max.z.toFixed(2)]};
   const w=Math.max(4,right-left),d=Math.max(2,front-back),cx=(left+right)/2,cz=(back+front)/2;
   st.plaza={y0:+y0.toFixed(3),left:+left.toFixed(2),right:+right.toFixed(2),back:+back.toFixed(2),front:+front.toFixed(2)};
   const cob={map:map('PavingStones150_Color.jpg'),normal:map('PavingStones150_NormalGL.jpg',{srgb:false}),rough:map('PavingStones150_Roughness.jpg',{srgb:false})};
   const moss={map:map('Moss002_Color.jpg'),normal:map('Moss002_NormalGL.jpg',{srgb:false})};
   const mat=new T.MeshStandardMaterial({map:cob.map,normalMap:cob.normal,roughnessMap:cob.rough,roughness:1,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
   const bounds=new T.Vector4(left,back,right,front);
   mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{lpMoss:{value:moss.map},lpMossN:{value:moss.normal},lpBounds:{value:bounds}});
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 lpWorld;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nlpWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    const noise=`float lpHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
     float lpNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lpHash(i),lpHash(i+vec2(1,0)),f.x),mix(lpHash(i+vec2(0,1)),lpHash(i+vec2(1,1)),f.x),f.y);}
     float lpFbm(vec2 p){return lpNoise(p)*.55+lpNoise(p*2.3)*.3+lpNoise(p*5.1)*.15;}`;
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
     varying vec3 lpWorld;uniform sampler2D lpMoss;uniform sampler2D lpMossN;uniform vec4 lpBounds;float lpMix;${noise}`)
     // cobbles in world space (a 2.4 m x 1.2 m tile), moss from the edges and the temple's foot, broken up by noise
     .replace('#include <map_fragment>',`vec2 lpUv=lpWorld.xz*vec2(1./2.4,1./1.2);
      float lpEdge=min(min(lpWorld.x-lpBounds.x,lpBounds.z-lpWorld.x),min((lpWorld.z-lpBounds.y)*.6,lpBounds.w-lpWorld.z));
      float lpN=lpFbm(lpWorld.xz*.55);
      lpMix=clamp(smoothstep(1.1,.0,lpEdge+lpN*1.3-.45)*.9+smoothstep(.8,.95,lpN)*.35,0.,1.);
      vec4 lpCob=texture2D(map,lpUv);vec4 lpMo=texture2D(lpMoss,lpWorld.xz*.45);
      // moss sits in the joints first: dark (low) parts of the cobble take it before the stone tops
      float lpJoint=1.-smoothstep(.18,.42,dot(lpCob.rgb,vec3(.333)));
      float lpM=clamp(lpMix*(.2+lpJoint*1.4)*(.6+lpFbm(lpWorld.xz*3.1)*.8),0.,1.);
      diffuseColor*=vec4(mix(lpCob.rgb*vec3(1.02,.98,.92),lpMo.rgb*vec3(.62,.66,.5),lpM),1.);`)
     .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;{vec4 lpR=texture2D(roughnessMap,lpWorld.xz*vec2(1./2.4,1./1.2));roughnessFactor*=mix(lpR.g,.95,lpMix);}`)
     .replace('#include <normal_fragment_maps>',`{vec3 lpNc=texture2D(normalMap,lpWorld.xz*vec2(1./2.4,1./1.2)).xyz*2.-1.;vec3 lpNm=texture2D(lpMossN,lpWorld.xz*.45).xyz*2.-1.;vec3 lpT=mix(lpNc,lpNm,lpMix*.8);
       lpT.xy*=normalScale;normal=normalize(tbn*lpT);}`);
   };
   mat.customProgramCacheKey=()=>'look-pilot-plaza-1';
   const g=new T.PlaneGeometry(w,d,1,1);g.rotateX(-Math.PI/2);g.computeTangents?.();
   const plaza=new T.Mesh(g,mat);plaza.position.set(cx,Math.max(y0,.025)+.012,cz);plaza.receiveShadow=true;plaza.name='Look pilot forecourt';plaza.raycast=()=>{};group.add(plaza);
  }catch(e){fail('forecourt',e);}

  // ---- 2. the temple stone: a scanned travertine detail layer in world space (triplanar), over its own colour
  st.step='temple stone';
  try{
   const det=map('Travertine004_Color.jpg'),detN=map('Travertine004_NormalGL.jpg',{srgb:false});const seen=new Set();
   site.scene.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m||seen.has(m)||!m.isMeshStandardMaterial)continue;seen.add(m);const prev=m.onBeforeCompile,prevKey=m.customProgramCacheKey?.bind(m);
    m.onBeforeCompile=(shader,r)=>{prev?.call(m,shader,r);
     Object.assign(shader.uniforms,{lpDet:{value:det},lpDetN:{value:detN}});
     if(!/varying vec3 lpW;/.test(shader.vertexShader))shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 lpW;varying vec3 lpWN;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nlpW=(modelMatrix*vec4(transformed,1.)).xyz;lpWN=normalize(mat3(modelMatrix)*objectNormal);');
     shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 lpW;varying vec3 lpWN;uniform sampler2D lpDet;uniform sampler2D lpDetN;')
      .replace('#include <map_fragment>',`#include <map_fragment>
       {vec3 bw=pow(abs(normalize(lpWN)),vec3(4.));bw/=bw.x+bw.y+bw.z;const float s=1./1.6;
        vec3 d=texture2D(lpDet,lpW.zy*s).rgb*bw.x+texture2D(lpDet,lpW.xz*s).rgb*bw.y+texture2D(lpDet,lpW.xy*s).rgb*bw.z;
        // keep the model's own colour and markings; borrow the scan's grain (its brightness around its mean)
        float g=dot(d,vec3(.333))/.56;diffuseColor.rgb*=mix(vec3(1.),vec3(g)*mix(vec3(1.),d/max(dot(d,vec3(.333)),.01),.35),.75);}`);
    };
    m.customProgramCacheKey=()=>(prevKey?prevKey():'')+'|look-pilot-stone-1';m.needsUpdate=true;}});
   st.templeMaterials=seen.size;
  }catch(e){fail('temple stone',e);}

  // ---- 3. props from Poly Haven scans
  st.step='props';
  const loader=new (window.ShowroomGLTFLoader||T.GLTFLoader)(),cache=new Map();
  const glb=name=>{if(!cache.has(name))cache.set(name,loader.loadAsync(BASE+name+'.glb').then(g=>g.scene));return cache.get(name);};
  async function place(name,x,z,{size=1,axis='y',turn=0,sink=.04,tilt=0}={}){
   try{const src=await glb(name),o=src.clone(true);const box=new T.Box3().setFromObject(o),dim=box.getSize(new T.Vector3());
    const k=size/Math.max(1e-3,axis==='max'?Math.max(dim.x,dim.y,dim.z):dim[axis]);o.scale.setScalar(k);o.rotation.set(tilt,turn,0);
    const y=groundAt(x,z)??(st.plaza?.y0||0);o.updateMatrixWorld(true);const b2=new T.Box3().setFromObject(o);
    o.position.set(x,y-b2.min.y-sink*size,z);o.traverse(c=>{if(c.isMesh){c.castShadow=true;c.receiveShadow=true;c.raycast=()=>{};}});group.add(o);st.props++;}
   catch(e){fail(name,e);}
  }
  const P=st.plaza||{left:-22,right:-2,back:-33,front:-28};
  await Promise.all([
   // statues flank the forecourt, planters sit at the temple's foot either side of the steps
   place('gothic_statue',P.left+.8,P.back+1.4,{size:1.9,turn:.6}),
   place('gothic_statue',P.right-.8,P.back+1.4,{size:1.9,turn:-.6}),
   place('planter_box_01',P.left+.75,P.back+.6,{size:.95,axis:'max',turn:Math.PI/2}),
   place('planter_box_01',P.right-.75,P.back+.6,{size:.95,axis:'max',turn:Math.PI/2}),
   // moon rocks gathered at the temple's front corners, a mossy rock at each tree's foot
   place('moon_rock_01',-21.4,-35.6,{size:.9,axis:'max',turn:.7}),place('moon_rock_03',-20.6,-36.8,{size:.55,axis:'max',turn:2.1}),
   place('moon_rock_05',-2.6,-35.4,{size:.85,axis:'max',turn:-1}),place('moon_rock_01',-1.7,-36.6,{size:.5,axis:'max',turn:3}),
   place('rock_moss_set_02',P.left+.6,P.front-1.1,{size:1.3,axis:'max',turn:1.3,sink:.02}),place('rock_moss_set_01',P.right-.6,P.front-1.1,{size:1.3,axis:'max',turn:.4,sink:.02}),
  ]);

  // ---- 4. EZ-Tree trees
  st.step='trees';
  try{
   if(!window['@dgreenheck/ez-tree'])await new Promise((ok,no)=>{const s=document.createElement('script');s.src=BASE+'ez-tree.umd.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);});
   const EZ=window['@dgreenheck/ez-tree'];
   const grow=(preset,seed,x,z,height,turn)=>{const t=new EZ.Tree();t.loadPreset(preset);t.options.seed=seed;t.generate();
    const b=new T.Box3().setFromObject(t),k=height/Math.max(1e-3,b.max.y-b.min.y);t.scale.setScalar(k);t.rotation.y=turn;
    t.position.set(x,(groundAt(x,z)??0)-b.min.y*k-.05,z);t.traverse(c=>{if(c.isMesh){c.castShadow=true;c.receiveShadow=true;c.raycast=()=>{};}});group.add(t);st.trees++;return t;};
   // two trees frame the forecourt's front corners
   const P2=st.plaza||{left:-22,right:-2,front:-28.3};
   grow('Oak Medium',4021,P2.left+.9,P2.front-.6,7.5,.4);
   grow('Oak Medium',5150,P2.right-.9,P2.front-.6,7.2,2.2);
  }catch(e){fail('trees',e);}

  st.step='done';st.ready=true;S.requestDraw?.();
 })().catch(e=>{fail('pilot',e);st.ready=true;});
})();
