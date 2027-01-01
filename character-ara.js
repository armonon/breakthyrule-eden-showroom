'use strict';
// BreakThyRule adapter over the ara3d generator (olatunde85/3d-gen, MIT; MakeHuman data, CC0). See assets/ara3d/PROVENANCE.json.
// It validates recipes, builds characters in a module worker, keeps only the newest requested revision, parses the GLB
// with the site's one three.js (window.THREE + ShowroomGLTFLoader) and turns it into the game's model contract: the
// 52-bone rig the procedural motion, punches, ragdolls and COWNinja already drive, with identity rest rotations.
(function(root){
 const WORKER='/assets/ara3d/btr-ara-worker.js?v=d75b85d46444',ASSETS='/assets/ara3d-data/1.2.0/';
 // ara3d game rig (Mixamo names) -> the game's rig. Bones the game rig lacks hand their weights to the nearest one kept.
 const GE=[['root',null,'Hips'],['upperleg01.L','root','LeftUpLeg'],['lowerleg01.L','upperleg01.L','LeftLeg'],['foot.L','lowerleg01.L','LeftFoot'],['toe.L','foot.L','LeftToeBase'],
  ['upperleg01.R','root','RightUpLeg'],['lowerleg01.R','upperleg01.R','RightLeg'],['foot.R','lowerleg01.R','RightFoot'],['toe.R','foot.R','RightToeBase'],
  ['spine03','root','Spine'],['spine02','spine03','Spine1'],['spine01','spine02','Spine2'],['clavicle.L','spine01','LeftShoulder'],['clavicle.R','spine01','RightShoulder'],
  ['upperarm01.L','clavicle.L','LeftArm'],['lowerarm01.L','upperarm01.L','LeftForeArm'],['wrist.L','lowerarm01.L','LeftHand'],['upperarm01.R','clavicle.R','RightArm'],['lowerarm01.R','upperarm01.R','RightForeArm'],['wrist.R','lowerarm01.R','RightHand'],
  ['neck01','spine01','Neck'],['head','neck01','Head']];
 for(const s of ['L','R']){const side=s==='L'?'Left':'Right';for(const [f,m] of [['index','Index'],['middle','Middle'],['pinky','Pinky'],['ring','Ring'],['thumb','Thumb']])for(const k of [1,2,3])GE.push([f+k+'.'+s,k===1?'wrist.'+s:f+(k-1)+'.'+s,side+'Hand'+m+k]);}
 const EXTRA={HeadTop_End:'head',Jaw:'head',LeftEye:'head',RightEye:'head',LeftToe_End:'toe.L',RightToe_End:'toe.R',WeaponR:'wrist.R'};
 for(const s of ['Left','Right'])for(const m of ['Index','Middle','Pinky','Ring','Thumb'])EXTRA[s+'Hand'+m+'4']=m.toLowerCase()+'3.'+(s==='Left'?'L':'R');
 const byAra=Object.fromEntries(GE.map(([n,,a])=>[a,n]));Object.assign(byAra,EXTRA);
 let worker=null,nextId=1;const jobs=new Map();
 function startWorker(){
  if(worker)return worker;
  worker=new Worker(WORKER,{type:'module',name:'btr-ara'});
  worker.onmessage=({data})=>{const job=jobs.get(data.id);if(!job)return;if(data.type==='progress'){job.progress?.(data.label,data.fraction);return;}jobs.delete(data.id);data.type==='done'?job.resolve(data):job.reject(Error(data.message));};
  worker.onerror=e=>{const error=Error('The character builder stopped'+(e.message?': '+e.message:'.'));for(const job of jobs.values())job.reject(error);jobs.clear();worker=null;};
  return worker;
 }
 function generate(params,wearables,progress){return new Promise((resolve,reject)=>{const id=nextId++;jobs.set(id,{resolve,reject,progress});startWorker().postMessage({id,type:'build',assetsUrl:new URL(ASSETS,location.href).href,params,wearables:wearables.map(w=>w.prints?{id:w.ara,on:w.on,prints:w.prints}:w.fit?{id:w.ara,url:new URL(w.fit,location.href).href}:{id:w.ara})});});}
 // Finished characters are kept on the device (IndexedDB), by everything that shapes them and the builder's version, so
 // opening the creator again, reloading the page or coming back another day reads one instead of building it again.
 // Only the builder's output is stored (the GLB bytes); reading it into the page is unchanged. Oldest go first.
 const STORE='btr-ara-characters',STORE_KEEP=/Mobi|Android|iPhone|iPad/.test(navigator.userAgent||'')?6:12,VERSION=WORKER+'|'+ASSETS+'|1';
 let dbOpen=null;
 function db(){if(dbOpen)return dbOpen;dbOpen=new Promise((resolve)=>{try{const r=indexedDB.open(STORE,1);r.onupgradeneeded=()=>r.result.createObjectStore('glb');r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve(null);r.onblocked=()=>resolve(null);}catch{resolve(null);}});return dbOpen;}
 const tx=async(mode,run)=>{const d=await db();if(!d)return null;return new Promise(resolve=>{try{const t=d.transaction('glb',mode),st=t.objectStore('glb'),out=run(st);t.oncomplete=()=>resolve(out?.result??null);t.onerror=t.onabort=()=>resolve(null);}catch{resolve(null);}});};
 const stored=key=>tx('readonly',st=>st.get(VERSION+'|'+key)).catch(()=>null);
 async function store(key,result){
  try{await tx('readwrite',st=>st.put({glb:result.glb,height:result.height,ms:result.ms,shapeMs:result.shapeMs,steps:result.steps,at:Date.now()},VERSION+'|'+key));
   // Keep the newest few; anything from another builder version goes too.
   const all=await tx('readonly',st=>st.getAllKeys());if(!all)return;const old=[];
   for(const k of all)if(!String(k).startsWith(VERSION+'|'))old.push(k);
   const mine=all.filter(k=>String(k).startsWith(VERSION+'|'));
   if(mine.length>STORE_KEEP){const ats=await Promise.all(mine.map(k=>tx('readonly',st=>st.get(k)).then(v=>[k,v?.at||0])));ats.sort((a,b)=>a[1]-b[1]);old.push(...ats.slice(0,mine.length-STORE_KEEP).map(a=>a[0]));}
   if(old.length)await tx('readwrite',st=>{for(const k of old)st.delete(k);});
  }catch{}
 }
 // Built but not yet read into the page (prefetch): by key.
 const raw=new Map();
 // The last few builds' bytes stay in memory too: a new garment colour is read again from them, without the builder.
 const recent=new Map();
 const keep=(k,r)=>{recent.delete(k);recent.set(k,r);for(const x of recent.keys()){if(recent.size<=3)break;recent.delete(x);}return r;};
 // Characters built ahead of time and served as files (the Garment Lab's fitting models, site/lab-people.mjs): by glbKey without this site's own address.
 const ready=new Map();
 async function fetchReady(at){
  at.bytes??=fetch(at.url).then(answer=>{if(!answer.ok)throw Error('No such body');return answer.arrayBuffer();});
  try{return {glb:new Uint8Array(await at.bytes),height:at.height,ms:0,shapeMs:0,steps:null};}finally{at.bytes=null;}
 }
 const readyAt=k=>ready.get(k.replaceAll(location.origin,''));
 // The two people a new visitor can start from in the creator (Male, Female), built by tools/site/build-creator-people.cjs.
 // `first`: the one it opens with is fetched at once, before the creator asks for it.
 let startersAsked=null;
 function starters(first=false){
  startersAsked??=fetch('/models/creator-people/people.json?v=1').then(r=>r.ok?r.json():null).catch(()=>null).then(list=>{for(const p of list?.people||[])if(!ready.has(p.key))ready.set(p.key,{url:'/models/creator-people/'+p.file,height:p.height});return list;});
  return first?startersAsked.then(list=>{const p=list?.people[0],at=p&&ready.get(p.key);if(at&&!at.bytes){at.bytes=fetch(at.url).then(r=>{if(!r.ok)throw Error('No such body');return r.arrayBuffer();});at.bytes.catch(()=>{at.bytes=null;});}return list;}):startersAsked;
 }
 async function build(p,progress){
  const k=p.glbKey;
  if(recent.has(k))return keep(k,recent.get(k));
  if(raw.has(k)){const r=await raw.get(k);raw.delete(k);return keep(k,r);}
  const kept=await stored(k);if(kept?.glb){stats.fromDevice++;return keep(k,{...kept,glb:kept.glb instanceof Uint8Array?kept.glb:new Uint8Array(kept.glb)});}
  const at=readyAt(k);if(at){const made=await fetchReady(at).catch(()=>null);if(made){stats.ready=(stats.ready||0)+1;return keep(k,made);}}
  stats.generated++;const result=await generate(p.params,p.wearables,progress);store(k,result);return keep(k,result);
 }
 // Parsed characters, by everything that shapes them. Geometry is shared by every model made from one entry.
 const adopted=new Map();// entries made elsewhere (BREAKLINE's baked people), never evicted
 const cache=new Map(),pending=new Map();let LIMIT=4;
 function touch(key,entry){cache.delete(key);cache.set(key,entry);for(const [k,e] of cache){if(cache.size<=LIMIT)break;if(e.users>0)continue;cache.delete(k);release(e);}}
 function release(entry){for(const g of entry.geometries)g.dispose();for(const m of entry.materials)if(!m.userData.wardrobe){root.BTRLook?.release(m);m.map?.dispose();m.normalMap?.dispose();m.roughnessMap?.dispose();m.dispose();}}
 async function parse(T,glb,ctx){
  const Loader=root.ShowroomGLTFLoader||T.GLTFLoader;
  const gltf=await new Promise((resolve,reject)=>new Loader().parse(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'',resolve,reject));
  gltf.scene.updateMatrixWorld(true);
  const skinned=[];gltf.scene.traverse(n=>{if(n.isSkinnedMesh)skinned.push(n);});
  if(!skinned.length)throw Error('The character came back without a rig.');
  const sk=skinned[0].skeleton,joint={};
  sk.bones.forEach((b,i)=>{const m=new T.Matrix4().copy(sk.boneInverses[i]).invert();joint[b.name]=new T.Vector3().setFromMatrixPosition(m);});
  for(const [name,,ara] of GE)if(!joint[ara])throw Error('The character rig is missing '+ara+'.');
  // The game's left side is +X. Check, rather than assume, the generator's convention.
  if(joint.LeftArm.x<0)throw Error('Unexpected rig handedness.');
  const joints=GE.map(([,,ara])=>joint[ara].toArray()),index=Object.fromEntries(GE.map(([n],i)=>[n,i]));
  const geometries=[],materials=new Set(),sections=[],baked=new Set(),remapped=new Map();
  // Face shapes: the generator exports dozens, and three.js keeps a float texture of all of them for every mesh section
  // (about a gigabyte per character). The game only blinks, so the resting expression is baked into the mesh and only
  // the two blink shapes stay, on the face sections alone.
  const FACE=/^(Skin|Mouth|Skin details|Eyes|Eyebrows|Eyelashes)$/;
  for(const mesh of skinned){
   const mg=mesh.geometry,mp=mg.morphAttributes.position,mn=mg.morphAttributes.normal,dict=mesh.morphTargetDictionary||{},infl=mesh.morphTargetInfluences||[];
   if(mp?.length){
    for(const [attr,list] of [[mg.attributes.position,mp],[mg.attributes.normal,mn]]){if(!attr||!list||baked.has(attr))continue;baked.add(attr);
     for(let k=0;k<list.length;k++){const w=infl[k]||0;if(!w)continue;const a=attr.array,d=list[k].array;for(let i=0;i<a.length;i++)a[i]+=d[i]*w;}attr.needsUpdate=true;}
    const names=(Array.isArray(mesh.material)?mesh.material:[mesh.material]).map(m=>m?.name||''),keep=names.some(n=>FACE.test(n))?['eyeBlinkLeft','eyeBlinkRight'].filter(n=>dict[n]!==undefined):[];
    if(keep.length){mg.morphAttributes={position:keep.map(n=>{const a=mp[dict[n]];a.name=n;return a;})};if(mn)mg.morphAttributes.normal=keep.map(n=>{const a=mn[dict[n]];a.name=n;return a;});}
    else mg.morphAttributes={};
   }
   const g=mesh.geometry,map=mesh.skeleton.bones.map(b=>index[byAra[b.name]]??index.root);
   // Every section of a character shares one set of vertex arrays, so the weights are remapped once and shared too
   // (done per section, this was two thirds of a character's memory and most of the time spent reading it).
   const si=g.attributes.skinIndex,sw=g.attributes.skinWeight,mapKey=map.join();
   let done=remapped.get(si);if(done&&(done.sw!==sw||done.mapKey!==mapKey))done=null;
   if(!done){
    const n=si.count,ni=new Uint16Array(n*4),nw=new Float32Array(n*4),A=si.array,W=sw.array,scale=sw.normalized?1/(W instanceof Uint8Array?255:65535):1,js=[0,0,0,0],ws=[0,0,0,0];
    for(let v=0;v<n;v++){let m=0;
     for(let k=0;k<4;k++){const w=W[v*4+k]*scale;if(!w)continue;const j=map[A[v*4+k]];let at=-1;for(let q=0;q<m;q++)if(js[q]===j){at=q;break;}if(at<0){js[m]=j;ws[m]=w;m++;}else ws[at]+=w;}
     let sum=0;for(let q=0;q<m;q++)sum+=ws[q];sum=sum||1;
     // Heaviest first, as before.
     for(let q=1;q<m;q++){const j=js[q],w=ws[q];let r=q-1;while(r>=0&&ws[r]<w){js[r+1]=js[r];ws[r+1]=ws[r];r--;}js[r+1]=j;ws[r+1]=w;}
     for(let q=0;q<m;q++){ni[v*4+q]=js[q];nw[v*4+q]=ws[q]/sum;}}
    done={sw,mapKey,index:new T.Uint16BufferAttribute(ni,4),weight:new T.Float32BufferAttribute(nw,4)};remapped.set(si,done);
   }
   g.setAttribute('skinIndex',done.index);g.setAttribute('skinWeight',done.weight);
   // Bake the mesh's own transform (identity for ara3d exports) so the new skeleton binds with an identity bind matrix.
   const bind=mesh.bindMatrix.clone();if(!bind.equals(new T.Matrix4())){g.applyMatrix4(bind);const n3=new T.Matrix3().setFromMatrix4(bind);for(const d of g.morphAttributes.position||[])d.applyMatrix3(n3);}
   g.userData.shared=true;geometries.push(g);
   const list=(Array.isArray(mesh.material)?mesh.material:[mesh.material]).map(m=>wardrobeMaterial(T,m,ctx)||m);
   for(const m of list){m.userData.shared=true;materials.add(m);}
   sections.push({geometry:g,material:Array.isArray(mesh.material)?list:list[0],name:mesh.name,morphs:Object.keys(g.morphAttributes).length?['eyeBlinkLeft','eyeBlinkRight']:null});
  }
  return {joints,sections,geometries,materials:[...materials],users:0};
 }
 // Store garments arrive with placeholder materials named BTR|<wearable>|<part>; the wardrobe supplies the product's own.
 function wardrobeMaterial(T,m,ctx){if(!m?.name?.startsWith('BTR|'))return null;const real=root.BTRWardrobe?.material(T,m.name.slice(4),ctx);if(!real)return null;m.dispose();return real;}
 // Everything the worker needs: validated recipe -> ara3d params, plus the store wearables the outfit has on.
 function plan(definition){
  const R=root.BTRCharacterRecipe,schema=root.BTRAra.schema;if(!schema)throw Error('Character settings are not loaded.');
  const appearance=R.validate(schema,definition.appearance||{}),dress=root.BTRWardrobe?root.BTRWardrobe.dress(definition.outfit):{wearables:[],wear:{}};
  const params=R.toAra(schema,appearance,{...dress.wear,detail:definition.detail||'medium'});params.name='btr';params.seed=1;if(definition.draft)params.draft=true;
  for(const w of dress.wearables)if(w.styles)Object.assign(params.garmentStyles,w.styles);
  const glbKey=R.buildKey(params,dress.wearables),tint=(definition.outfit?.items||[]).map(i=>i.config?.color==='custom'?i.config.customColor||'':'').join(',');
  return {params,wearables:dress.wearables,ctx:dress.ctx,missing:dress.missing||[],rainbow:!!R.skinLook(appearance),glbKey,key:glbKey+(R.skinLook(appearance)?'|rainbow':'')+(tint.replace(/,/g,'')?'|tint:'+tint:'')};
 }
 const stats={builds:0,generated:0,fromDevice:0,lastMs:0,lastParseMs:0,lastBytes:0};
 async function prepare(T,definition,progress){
  if(definition.outfit?.items?.length)await root.BTRWardrobe?.load();
  const p=plan(definition);
  if(adopted.has(p.key))return {key:p.key,entry:adopted.get(p.key)};
  if(cache.has(p.key)){const e=cache.get(p.key);touch(p.key,e);return {key:p.key,entry:e};}
  if(!pending.has(p.key)){const job=(async()=>{
    
    const t0=performance.now(),result=await build(p,progress);const t1=performance.now();
    const entry=await parse(T,result.glb,p.ctx);entry.missing=p.missing;entry.rainbow=p.rainbow;entry.height=result.height;entry.buildMs=result.ms;entry.shapeMs=result.shapeMs;entry.steps=result.steps;entry.parseMs=Math.round(performance.now()-t1);entry.bytes=result.glb.byteLength;
    stats.builds++;stats.lastMs=Math.round(t1-t0);stats.lastParseMs=entry.parseMs;stats.lastBytes=entry.bytes;
    touch(p.key,entry);return {key:p.key,entry};
   })();pending.set(p.key,job);job.finally(()=>pending.delete(p.key));}
  return pending.get(p.key);
 }
 // Build a character ahead of time (the creator does this while the page is idle): the bytes wait, unread, until
 // prepare() asks for them, so the page does no work for it now. Nothing happens if it is cached or stored already.
 async function prefetch(definition){
  if(definition.outfit?.items?.length)await root.BTRWardrobe?.load();
  const p=plan(definition);if(cache.has(p.key)||pending.has(p.key)||raw.has(p.glbKey)||recent.has(p.glbKey))return false;
  if(await stored(p.glbKey))return false;
  const at=readyAt(p.glbKey);if(at){const made=fetchReady(at);raw.set(p.glbKey,made);made.catch(()=>raw.delete(p.glbKey));await made;stats.ready=(stats.ready||0)+1;return true;}
  const job=generate(p.params,p.wearables).then(r=>{store(p.glbKey,r);stats.prefetched=(stats.prefetched||0)+1;return r;});raw.set(p.glbKey,job);job.catch(()=>raw.delete(p.glbKey));await job;return true;
 }
 // A model in the GardenCharacter contract from a parsed entry: own skeleton (identity rests), shared geometry.
 function instantiate(T,entry,group){
  const bones=GE.map(([name])=>{const b=new T.Bone();b.name=name;return b;}),idx=Object.fromEntries(GE.map(([n],i)=>[n,i]));
  GE.forEach(([name,parent],i)=>{const j=entry.joints[i],q=parent?entry.joints[idx[parent]]:[0,0,0];bones[i].position.set(j[0]-q[0],j[1]-q[1],j[2]-q[2]);if(parent)bones[idx[parent]].add(bones[i]);else group.add(bones[i]);});
  const skeleton=new T.Skeleton(bones,entry.joints.map(j=>new T.Matrix4().makeTranslation(-j[0],-j[1],-j[2])));group.updateMatrixWorld(true);
  const parts=[bones[0]],meshes=[];
  // All parts share one set of vertices: left to three.js, each of the 26 would measure the whole body again (a second on a phone).
  const sphere=new T.Sphere(new T.Vector3(0,entry.height/2,0),entry.height*.75);
  for(const s of entry.sections){const mesh=new T.SkinnedMesh(s.geometry,s.material);mesh.name='Character: '+s.name;mesh.frustumCulled=false;mesh.boundingSphere=sphere;group.add(mesh);mesh.bind(skeleton,new T.Matrix4());parts.push(mesh);meshes.push(mesh);}
  entry.users++;
  return {skeleton,byName:Object.fromEntries(bones.map(b=>[b.name,b])),parts,meshes,release(){entry.users=Math.max(0,entry.users-1);}};
 }
 // Natural blinking on the face shapes the generator exports (eyeBlinkLeft/Right); purely visual.
 function blinker(meshes){
  const targets=meshes.flatMap(m=>{const d=m.morphTargetDictionary;return d&&d.eyeBlinkLeft!==undefined?[[m,d.eyeBlinkLeft,d.eyeBlinkRight]]:[];});
  let next=2+Math.random()*3;return t=>{if(!targets.length)return;const phase=t-next;let w=0;if(phase>0){w=phase<.07?phase/.07:phase<.16?1-(phase-.07)/.09:0;if(phase>.16)next=t+2+Math.random()*4;}else if(next-t>8)next=t+2;for(const [m,l,r] of targets){m.morphTargetInfluences[l]=w;m.morphTargetInfluences[r]=w;}};
 }
 // Coalesced editing: the newest request wins; older results are dropped, the previous character stays until then.
 function createSession(T,{onModel,onState}={}){
  let revision=0,accepted=0,running=null,queued=null,disposed=false,last=null;
  const ready=new Set();
  async function pump(){
   if(running||!queued||disposed)return;const job=queued;queued=null;running=job;onState?.({state:'building',revision:job.revision});
   try{
    // A quick look first (undressed, or cloth with a short settle) when the full one is not ready: shown at once,
    // then replaced by the full character, unless a newer change has come in meanwhile.
    if(job.preview&&!(await cachedKey(job.definition))){
     const quick=await prepare(T,job.preview,(label,f)=>onState?.({state:'building',revision:job.revision,label,fraction:f*.4}));
     if(!disposed&&job.revision===revision&&!queued&&quick.key!==last?.key){last={...quick,revision:job.revision,definition:job.preview,provisional:true};onModel?.(last);onState?.({state:'building',revision:job.revision,label:'Finishing'});}
     if(disposed||job.revision!==revision||queued){running=null;pump();return;}
    }
    const result=await prepare(T,job.definition,(label,f)=>onState?.({state:'building',revision:job.revision,label,fraction:f}));
    if(!disposed&&job.revision===revision){accepted=job.revision;last={...result,revision:job.revision,definition:job.definition};onModel?.(last);onState?.({state:'ready',revision:accepted});}
   }catch(error){if(!disposed&&job.revision===revision)onState?.({state:'error',revision:job.revision,error});}
   running=null;if(queued)pump();else for(const r of [...ready])r();
  }
  return {
   request(definition,{preview=null}={}){revision++;queued={revision,definition:structuredClone(definition),preview:preview&&structuredClone(preview)};pump();return revision;},
   get revision(){return revision;},get accepted(){return accepted;},get current(){return last;},
   // Resolves once the newest requested revision is the one on screen (or rejects if it failed).
   whenReady(){return new Promise((resolve,reject)=>{const check=()=>{if(accepted===revision&&!running&&!queued){ready.delete(check);resolve(last);}else if(!running&&!queued){ready.delete(check);reject(Error('The latest character could not be built.'));}};ready.add(check);check();});},
   dispose(){disposed=true;queued=null;}
  };
 }
 // Is the full character close at hand: read already, being built, built ahead, or stored on the device?
 async function cachedKey(definition){try{const p=plan(definition);return cache.has(p.key)||pending.has(p.key)||raw.has(p.glbKey)||recent.has(p.glbKey)||!!readyAt(p.glbKey)||!!(await stored(p.glbKey));}catch{return false;}}
 // How many finished characters stay built (default 4, and a page that dresses more people at once, such as BREAKLINE's nine, raises it).
 // Shown from a file, a character has not woken the builder yet: one quiet build readies it for the first change.
 let woken=false;
 function wake(definition){if(woken||stats.generated||navigator.connection?.saveData)return;woken=true;try{const p=plan(definition);generate(p.params,p.wearables).catch(()=>{});}catch{}}
 root.BTRAra={ready,starters,wake,schema:null,stats,limit(n){LIMIT=Math.max(4,n|0);},GE,ASSETS,WORKER,prepare,prefetch,instantiate,blinker,createSession,plan,
  async loadSchema(){if(this.schema)return this.schema;const r=await fetch('/character-schema-v2.json?v=5',{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Character settings could not load.');return this.schema=await r.json();},
  cached:definition=>{try{const k=plan(definition).key;return adopted.get(k)||cache.get(k)||null;}catch{return null;}},
  adopt(definition,entry){const k=plan(definition).key;adopted.set(k,entry);return k;},
  cacheSize:()=>cache.size,
  // Free every cached character nothing is wearing (the creator calls this when it closes).
  trim(keep=0){for(const [k,e] of [...cache]){if(cache.size<=keep)break;if(e.users>0)continue;cache.delete(k);release(e);}},
  enabled(){try{if(/[?&]ara=0(&|$)/.test(location.search))return false;return localStorage.getItem('btr-ara-renderer')!=='off';}catch{return true;}}};
})(typeof window==='object'?window:globalThis);
