'use strict';
// The look (on by default; ?look=off turns it off): the Moon Temple area dressed with free scanned assets, to judge the look pass before
// it spreads to the district. Everything comes from assets/look-pilot/ (CC0 Poly Haven and ambientCG scans, slimmed
// and compressed; EZ-Tree, MIT). Loaded by showroom.html once the night district is built.
//   - the forecourt: scanned cobbles with moss creeping in from the edges and the temple's foot (replaces flat concrete)
//   - the temple stone: a scanned travertine detail layer over its own texture, sampled in world space (no UVs needed)
//   - moon rocks at its corners, statues and planters flanking the steps, mossy rocks at the trees' feet
//   - EZ-Tree trees baked to one GLB (tools/look/bake-trees): two oaks frame the forecourt, and a stand of oaks and ash
//     replaces the old low-poly roadside woodland along the temple's west side
//   - lit rooms behind the temple's windows: the dark glass shows a candle-lit interior with depth (interior mapping)
//   - collision: the new trees, statues, planters and rocks join district.walls, so players and bots stop at them
// Debug handle: window.edenLookPilot.state()
(function(){
 if(/[?&]look=off\b/.test(location.search))return;
 const BASE='/assets/look-pilot/',st={ready:false,step:'waiting',props:0,trees:0,walls:0,hiddenWoodland:0,windows:0,plaza:null,errors:[]};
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
  // (the search tree of combat-query.js: testing every triangle of the merged floors for each of these points held the
  // loading screen for seconds on a phone)
  const nearest=window.createNearestSceneryQuery?.(T);
  function groundAt(x,z){from.set(x,4,z);ray.set(from,down);ray.far=8;const hit=nearest?nearest.hit(ray,solid):ray.intersectObjects(solid,false)[0];
   return hit?hit.point.y:null;}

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
    if(!m||seen.has(m)||!m.isMeshStandardMaterial||!/temple_(wall|trim|floor|relief)/.test(m.name))continue;seen.add(m);const prev=m.onBeforeCompile,prevKey=m.customProgramCacheKey?.bind(m);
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

  // ---- 2b. the hall behind the windows: the dark glass becomes a view into a candle-lit hall. The view ray is traced
  // through the temple's real interior (its floor's bounds, its ring of eight columns from district.walls) and the walls,
  // floor, ceiling and columns it meets are shaded in the glass shader; the glass keeps its reflections on top.
  st.step='windows';
  try{
   const lgTime={value:0},seen=new Set(),fb=new T.Box3();
   site.scene.traverse(o=>{if(o.isMesh&&/temple_floor/.test([].concat(o.material)[0]?.name))fb.expandByObject(o);});
   if(fb.isEmpty())fb.set(new T.Vector3(-19.75,0,-50.75),new T.Vector3(-4.25,0,-35.25));
   const c=fb.getCenter(new T.Vector3());
   // the hall's columns: the slim district walls inside the floor (0.8 m boxes), drawn as round shafts
   const cols=(district.walls||[]).filter(w=>w[2]<1&&w[3]<1&&w[0]>fb.min.x+1&&w[0]<fb.max.x-1&&w[1]>fb.min.z+1&&w[1]<fb.max.z-1).slice(0,8);
   while(cols.length<8)cols.push([c.x,c.z+99,0,0,0]);
   const colsU=cols.map(w=>new T.Vector2(w[0],w[1]));
   const hall={lgMin:{value:new T.Vector3(fb.min.x,0,fb.min.z)},lgMax:{value:new T.Vector3(fb.max.x,12.2,fb.max.z)},lgCols:{value:colsU},lgTime};
   st.hallColumns=cols.filter(w=>w[2]).length;
   site.scene.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(!m||seen.has(m)||!m.isMeshStandardMaterial||!/temple_glass/.test(m.name))continue;seen.add(m);
    m.color.set(0x0b0c0e);m.roughness=.06;m.metalness=0;const prev=m.onBeforeCompile,prevKey=m.customProgramCacheKey?.bind(m);
    m.onBeforeCompile=(shader,r)=>{prev?.call(m,shader,r);Object.assign(shader.uniforms,hall);
     const on=/uniform float mxTime,mxOn;/.test(shader.fragmentShader)?'mxOn*(1.-mxGlow)':'1.';
     shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 lgW;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nlgW=(modelMatrix*vec4(transformed,1.)).xyz;');
     shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 lgW;uniform float lgTime;uniform vec3 lgMin;uniform vec3 lgMax;uniform vec2 lgCols[8];
      float lgHash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*15731.7);}
      // dressed stone: soft blotches per block, a mortar course every 0.6 m, joints staggered every 1.2 m
      vec3 lgStone(vec2 p,vec3 c){vec2 b=vec2(p.x+step(.5,fract(p.y/1.2))*.6,p.y);float n=lgHash(floor(b/vec2(1.2,.6)))*.22+lgHash(floor(p*9.))*.05;
       float j=max(smoothstep(.93,.98,abs(fract(p.y/.6)-.5)*2.),smoothstep(.96,.99,abs(fract(b.x/1.2)-.5)*2.));return c*(.84+n)*(1.-j*.45);}
      vec3 lgLight(vec3 p,vec3 n,float fl){
       vec3 L1=vec3((lgMin.x+lgMax.x)*.5,7.4,(lgMin.z+lgMax.z)*.5),L2=vec3(L1.x,.9,L1.z);
       vec3 a=L1-p,b=L2-p;float da=dot(a,a),db=dot(b,b);
       return vec3(1.,.66,.36)*(max(dot(n,a*inversesqrt(da)),0.)*5.5/(1.+da*.09)+max(dot(n,b*inversesqrt(db)),0.)*2.2/(1.+db*.16))*fl+vec3(.02,.018,.016);}`)
      // after every emissive term (matrix-world.js sets the glass's own generic rooms there, and fades them in at night by
      // mxOn): the hall replaces them on this building, under the same night fade
      .replace('#include <aomap_fragment>',`
      {vec3 d=normalize(lgW-cameraPosition);vec3 o=lgW;
       vec3 t1=(lgMin-o)/d,t2=(lgMax-o)/d,tn=min(t1,t2),tf=max(t1,t2);float tIn=max(max(tn.x,tn.y),max(tn.z,0.)),tOut=min(min(tf.x,tf.y),tf.z);
       if(tOut>tIn){
        float fl=.9+.06*sin(lgTime*5.3)*sin(lgTime*2.1)+.04*sin(lgTime*13.7);
        float t=tOut;vec3 n;vec3 h=o+d*t;
        if(tOut==tf.y)n=vec3(0.,d.y>0.?-1.:1.,0.);else if(tOut==tf.x)n=vec3(d.x>0.?-1.:1.,0.,0.);else n=vec3(0.,0.,d.z>0.?-1.:1.);
        // the columns: round shafts 0.42 m across, 10.5 m tall
        bool col=false;
        for(int i=0;i<8;i++){vec2 oc=o.xz-lgCols[i];float A=dot(d.xz,d.xz),B=dot(oc,d.xz),C=dot(oc,oc)-.42*.42,D=B*B-A*C;
         if(D>0.){float tc=(-B-sqrt(D))/A;if(tc>tIn&&tc<t&&o.y+d.y*tc<10.5){t=tc;h=o+d*t;n=vec3(normalize(h.xz-lgCols[i]),0.).xzy;n=vec3(n.x,0.,n.z);col=true;}}}
        h=o+d*t;vec3 alb;
        if(col)alb=lgStone(vec2(atan(n.z,n.x)*.42,h.y),vec3(.62,.54,.44));
        else if(n.y>.5)alb=mix(vec3(.46,.42,.37),vec3(.16,.14,.13),mod(floor(h.x)+floor(h.z),2.))*(.9+lgHash(floor(h.xz))*.2);
        else if(n.y<-.5)alb=vec3(.10,.085,.07)*(.7+.3*smoothstep(.0,.2,abs(fract(atan(h.z-(lgMin.z+lgMax.z)*.5,h.x-(lgMin.x+lgMax.x)*.5)*1.273)-.5)));
        else{float u=abs(n.x)>.5?h.z:h.x;alb=lgStone(vec2(u,h.y),vec3(.6,.5,.39));
         // tall arched niches round the walls, every 3.1 m, with a gilt glint at their foot
         float k=fract(u/3.1)-.5,arch=step(abs(k),.24)*step(h.y,4.2)*step(.5,h.y)+step(length(vec2(k*3.1,(h.y-4.2)*1.)),.74)*step(4.2,h.y);
         alb=mix(alb,alb*.32,clamp(arch,0.,1.));alb+=vec3(.5,.36,.14)*step(abs(k),.06)*step(abs(h.y-1.2),.18);}
        vec3 room=alb*lgLight(h,n,fl)*exp(-t*.025);
        // the chandelier: a warm glow where the ray passes near it
        vec3 L1=vec3((lgMin.x+lgMax.x)*.5,7.4,(lgMin.z+lgMax.z)*.5);float along=clamp(dot(L1-o,d),tIn,t);float near=length(o+d*along-L1);
        room+=vec3(1.,.7,.38)*(exp(-near*near*3.)*1.4+exp(-near*.9)*.12)*fl;
        float fres=pow(1.-max(dot(-d,normalize(cross(dFdx(lgW),dFdy(lgW)))*sign(dot(-d,normalize(cross(dFdx(lgW),dFdy(lgW)))))),0.),4.);
        totalEmissiveRadiance=room*(1.-fres*.85)*.45*${on};
       }}
      #include <aomap_fragment>`);
    };
    m.customProgramCacheKey=()=>(prevKey?prevKey():'')+'|look-pilot-hall-2';m.needsUpdate=true;
    o.onBeforeRender=()=>{lgTime.value=performance.now()/1000;};}});
   st.windows=seen.size;
   // ---- 2c. the windows' light on the ground: a warm pool outside each lower window on the side walls, crossed by the
   // shadow of its glazing bars, flickering with the chandelier, and only at night (eden-baked-light's night strength).
   const panes=[];const lo=[];site.scene.traverse(o=>{if(o.isMesh&&/temple_glass/.test([].concat(o.material)[0]?.name))lo.push(o);});
   for(const g of lo){g.updateMatrixWorld(true);const p=g.geometry.attributes.position,v=new T.Vector3();
    // panes on the side walls (x faces) below 7 m: group their vertices by wall side and by 1.3 m slot along the wall
    for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(g.matrixWorld);if(v.y>7)continue;
     const side=Math.abs(v.x-fb.min.x)<1?-1:Math.abs(v.x-fb.max.x)<1?1:0;if(!side)continue;
     let e=panes.find(q=>q.side===side&&v.z>q.z0-1.6&&v.z<q.z1+1.6);if(!e)panes.push(e={side,x:v.x,z:v.z,z0:v.z,z1:v.z,y0:v.y});
     e.z0=Math.min(e.z0,v.z);e.z1=Math.max(e.z1,v.z);e.z=(e.z0+e.z1)/2;e.y0=Math.min(e.y0,v.y);}}
   const night={value:0},poolMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,
    uniforms:{lgTime,night},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vUv;uniform float lgTime;uniform float night;
     void main(){float out_=vUv.y;float along=(vUv.x-.5)*2.;
      // the pool widens away from the wall and fades; bars: one upright down the middle, one transom across
      float spread=.42+out_*.55;float edge=1.-smoothstep(spread*.4,spread,abs(along));
      float bars=(1.-.75*(1.-smoothstep(.015,.045,abs(along))))*(1.-.6*(1.-smoothstep(.02,.06,abs(out_-.42))));
      float fl=.9+.06*sin(lgTime*5.3)*sin(lgTime*2.1)+.04*sin(lgTime*13.7);
      float k=edge*bars*smoothstep(.0,.08,out_)*smoothstep(1.,.55,out_)*exp(-out_*1.6)*fl*night;
      gl_FragColor=vec4(vec3(1.,.64,.34)*k*.55,1.);}`});
   for(const e of panes){const width=Math.max(.8,e.z1-e.z0)+.4,reach=e.side<0?3.2:2.0;
    // the ground right outside the wall (the lowest of a few probes: ferns and leaves above it are not the ground)
    const ys=[.4,.8,1.2].map(o=>groundAt(e.x+e.side*o,e.z)).filter(v=>v!=null);const y=ys.length?Math.min(...ys):0;st.poolY=(st.poolY||[]).concat(+y.toFixed(3));if(y>.5)continue;
    const g=new T.PlaneGeometry(width*1.9,reach);g.rotateX(-Math.PI/2);
    // uv.y runs from the wall (0) outward (1)
    g.rotateY(e.side>0?-Math.PI/2:Math.PI/2);
    const mesh=new T.Mesh(g,poolMat);mesh.position.set(e.x+e.side*(reach/2+.05),y+.025,e.z);mesh.renderOrder=2;mesh.raycast=()=>{};mesh.name='Look pilot window light';group.add(mesh);}
   st.windowPools=panes.length;
   const tick=()=>{night.value=window.edenBaked?.nightStrength?.()??1;requestAnimationFrame(tick);};tick();
  }catch(e){fail('windows',e);}

  // ---- 3. props from Poly Haven scans
  st.step='props';
  const loader=new (window.ShowroomGLTFLoader||T.GLTFLoader)(),cache=new Map();
  const glb=name=>{if(!cache.has(name))cache.set(name,loader.loadAsync(BASE+name+'.glb').then(g=>g.scene));return cache.get(name);};
  // Collision: a box like the district's own walls ([x, z, w, d, top]), so movement, parkour and bots treat it as solid.
  const walls=district.walls;
  const solidBox=(x,z,w,d,top)=>{if(!Array.isArray(walls))return;const e=[x,z,w,d,top];e.extra=true;walls.push(e);st.walls++;};
  async function place(name,x,z,{size=1,axis='y',turn=0,sink=.04,tilt=0,solid=.8}={}){
   try{const src=await glb(name),o=src.clone(true);const box=new T.Box3().setFromObject(o),dim=box.getSize(new T.Vector3());
    const k=size/Math.max(1e-3,axis==='max'?Math.max(dim.x,dim.y,dim.z):dim[axis]);o.scale.setScalar(k);o.rotation.set(tilt,turn,0);
    const y=groundAt(x,z)??(st.plaza?.y0||0);o.updateMatrixWorld(true);const b2=new T.Box3().setFromObject(o);
    o.position.set(x,y-b2.min.y-sink*size,z);o.traverse(c=>{if(c.isMesh){c.castShadow=true;c.receiveShadow=true;}});group.add(o);st.props++; // solid to bullets too (combat.js gathers the scene's meshes)
    // the box covers the inner part of its footprint (scans are irregular), as tall as the prop
    if(solid){o.updateMatrixWorld(true);const b3=new T.Box3().setFromObject(o),c3=b3.getCenter(new T.Vector3()),s3=b3.getSize(new T.Vector3());solidBox(c3.x,c3.z,s3.x*solid,s3.z*solid,b3.max.y);}
    return o;}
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

  // ---- 4. the old roadside woodland (low-poly instanced trees, night-road.js) steps back from the temple's west side
  // (cleared before the new trees go in, so the ground probe under them meets the ground, not old leaves).
  // Its sections are restamped as the road recycles, so the zone is cleared again whenever their matrices change.
  st.step='woodland';
  try{
   const zone={x0:-34,x1:-21.6,z0:-58,z1:-26},zero=new T.Matrix4().makeScale(0,0,0),m4=new T.Matrix4(),v=new T.Vector3();
   const woods=[];(root.parent||root).traverse(o=>{if(o.name==='Night road woodland')woods.push(o);});
   const clear=()=>{let n=0;for(const w of woods){w.updateMatrixWorld();for(const im of w.children){
    // trees only: their meshes hold 68 instances, the ferns underneath (120) stay
    if(!im.isInstancedMesh||im.instanceMatrix.count===120)continue;let hit=false;
    for(let i=0;i<im.count;i++){im.getMatrixAt(i,m4);if(m4.elements[0]===0&&m4.elements[5]===0)continue;v.setFromMatrixPosition(m4).applyMatrix4(im.matrixWorld);
     if(v.x>zone.x0&&v.x<zone.x1&&v.z>zone.z0&&v.z<zone.z1){im.setMatrixAt(i,zero);hit=true;n++;}}
    if(hit)im.instanceMatrix.needsUpdate=true;}}return n;};
   st.hiddenWoodland=clear();setInterval(()=>{st.hiddenWoodland+=clear();},1500);
  }catch(e){fail('woodland',e);}

  // ---- 5. trees: EZ-Tree trees baked to one GLB (four kinds), drawn instanced: one draw per kind's bark and leaves
  st.step='trees';
  try{
   const gl=await loader.loadAsync(BASE+'trees.glb');const kinds={};
   for(const name of ['oak_a','oak_b','oak_c','ash_a']){const node=gl.scene.getObjectByName(name);if(!node)continue;node.updateMatrixWorld(true);
    const b=new T.Box3().setFromObject(node);kinds[name]={parts:[],height:b.max.y-b.min.y,base:b.min.y,spots:[]};
    node.traverse(c=>{if(c.isMesh)kinds[name].parts.push(c);});}
   const P2=st.plaza||{left:-22,right:-2,front:-28.3};
   const plant=(kind,x,z,height,turn)=>{const k=kinds[kind];if(!k)return;const y=groundAt(x,z);if(y==null||y>.6)return;k.spots.push({x,y,z,height,turn});solidBox(x,z,.55,.55,4);};
   // two oaks frame the forecourt's front corners
   plant('oak_a',P2.left+.9,P2.front-.6,7.5,.4);
   plant('oak_b',P2.right-.9,P2.front-.6,7.2,2.2);
   // a stand along the temple's west side, where the old low-poly woodland stood (hidden below)
   // (the west road runs from x -32.9 to -27.1: nothing may stand in it)
   plant('oak_c',-24.9,-45.6,11.5,1.1);
   plant('ash_a',-25.4,-50.6,9.2,2.6);
   plant('oak_a',-25.2,-38.4,8.4,4.0);
   plant('ash_a',-24.7,-32.6,9.8,.3);
   plant('oak_b',-24.8,-57.2,9.0,5.1);
   plant('oak_b',-37.4,-51.4,8.6,3.3);
   // Wind: the whole crown leans and swings slowly (more the higher up, so trunks stay planted), and the leaves flutter
   // on top. Done in the vertex shader per instance; bark and leaves bend alike so the leaves stay on their twigs.
   const wind={value:0},bent=new Set();
   const sway=(mat,leaves)=>{if(bent.has(mat))return;bent.add(mat);const prev=mat.onBeforeCompile;
    mat.onBeforeCompile=(sh,r)=>{prev?.call(mat,sh,r);sh.uniforms.lpWind=wind;
     sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float lpWind;').replace('#include <begin_vertex>',`#include <begin_vertex>
      {
      #ifdef USE_INSTANCING
       vec2 lpSeed=instanceMatrix[3].xz;
      #else
       vec2 lpSeed=vec2(0.);
      #endif
       float lpH=clamp(transformed.y/70.,0.,1.5);float lpB=lpH*lpH;float lpT=lpWind+dot(lpSeed,vec2(.37,.23));
       vec2 lpLean=vec2(sin(lpT*.9)+.35*sin(lpT*2.3+1.7),.6*sin(lpT*.7+2.1)+.3*sin(lpT*1.9))*2.2*lpB;
       transformed.xz+=lpLean;transformed.y-=dot(lpLean,lpLean)*.04;`+(leaves?`
       transformed+=vec3(sin(lpWind*7.+transformed.y*.9+transformed.x*.6),sin(lpWind*8.3+transformed.z*.8)*.6,cos(lpWind*6.1+transformed.x*.7))*.35*lpH;`:'')+`
      }`);};
    mat.customProgramCacheKey=(k=>()=>k()+'|look-pilot-wind-1')(mat.customProgramCacheKey.bind(mat));mat.needsUpdate=true;};
   const m4=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),sc=new T.Vector3(),ps=new T.Vector3();
   for(const k of Object.values(kinds)){if(!k.spots.length)continue;
    for(const part of k.parts){const im=new T.InstancedMesh(part.geometry,part.material,k.spots.length);im.name='Look pilot trees: '+part.name;
     k.spots.forEach((p,i)=>{const s=p.height/k.height;q.setFromAxisAngle(up,p.turn);sc.setScalar(s);ps.set(p.x,p.y-k.base*s-.05,p.z);
      m4.compose(ps,q,sc).multiply(part.matrixWorld);im.setMatrixAt(i,m4);});
     const leaves=/leaves/.test(part.name);sway(part.material,leaves);
     // bark stops bullets; leaves don't (combat.js skips alpha-tested instanced meshes anyway)
     im.instanceMatrix.needsUpdate=true;im.computeBoundingSphere();im.castShadow=true;im.receiveShadow=true;if(leaves)im.raycast=()=>{};group.add(im);
     if(!wind.driver){wind.driver=im;im.onBeforeRender=()=>{wind.value=performance.now()/1000;};}}
    st.trees+=k.spots.length;}
  }catch(e){fail('trees',e);}

  st.step='done';st.ready=true;S.requestDraw?.();
 })().catch(e=>{fail('pilot',e);st.ready=true;});
})();
