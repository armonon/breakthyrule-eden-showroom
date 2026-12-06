'use strict';
// Gaussian-splat trial (opt-in with ?splats=1; nothing changes without it).
//  1. SCAN button in the garment dialog: a photoreal splat scan in the 360° viewer in place of the mesh.
//  2. A scanned rock crag standing behind the pyramid court as distant scenery.
// Spark (assets/spark/spark.min.js, built by tools/pipeline/build-spark-bundle.mjs) shares window.THREE and is
// fetched only when one of these is first needed. Sample scans and their licences: assets/splats/CREDITS.md.
// Debug handle: window.btrSplats (.inspect(), .backdrop(), .load()).
(function(){
  const params=new URLSearchParams(location.search);
  const enabled=params.get('splats')==='1';
  const SAMPLE_SCAN={url:'/assets/splats/statue.spz',flip:false,note:'SAMPLE SCAN · STATUE (APACHE-2.0) · GARMENT SCANS GO HERE'};
  const BACKDROP={url:'/assets/splats/crag.spz',flip:true,height:46,behind:30,side:-14,night:.32};
  const stats={enabled,spark:'idle',scan:'idle',backdrop:'idle',scanLoadMs:0,backdropLoadMs:0,errors:[]};
  let sparkJob=null,backdrop=null;
  function load(){
    if(window.Spark)return Promise.resolve(window.Spark);
    if(sparkJob)return sparkJob;
    stats.spark='loading';
    sparkJob=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/assets/spark/spark.min.js?v=2.4.0';s.async=true;
      s.onload=()=>{stats.spark='ready';resolve(window.Spark);};s.onerror=()=>{stats.spark='failed';sparkJob=null;reject(new Error('Spark failed to load'));};document.head.appendChild(s);});
    return sparkJob;
  }
  // One SparkRenderer per WebGLRenderer; it draws every SplatMesh in the scene it is added to.
  function ensureSparkRenderer(Spark,renderer,scene){
    let spark=scene.userData.sparkRenderer;
    // Named for worlds.js: 'Gaussian splats' is shared by both worlds, so a world switch never hides it.
    if(!spark){spark=new Spark.SparkRenderer({renderer});spark.name='Gaussian splats';scene.add(spark);scene.userData.sparkRenderer=spark;}
    return spark;
  }
  // Loads a splat, turns it upright (flip: stored y-down, as many capture apps write) and centres it at the origin.
  async function loadSplat(Spark,{url,flip}){
    const mesh=new Spark.SplatMesh({url});await mesh.initialized;
    const turn=new THREE.Matrix4().makeRotationX(flip?Math.PI:0);mesh.quaternion.setFromRotationMatrix(turn);
    const box=mesh.getBoundingBox(true).clone().applyMatrix4(turn);
    const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    mesh.position.copy(center).negate();
    return {mesh,size,box};
  }
  window.btrSplats={enabled,load,inspect:()=>({...stats,errors:[...stats.errors]}),backdrop:()=>backdrop};
  if(!enabled)return;
  window.btrSplats.viewer=()=>viewer;

  // ---------- 1. Garment dialog: SCAN view ----------
  let viewer=null,scanOn=false,scanJob=null;
  const create=window.createSpinViewer;
  if(typeof create==='function'){
    window.createSpinViewer=function(options){
      viewer=create(options);
      const show=viewer.show,setModel=viewer.setModel;
      viewer.setModel=model=>{setModel(model);if(scanOn)applyScan();};
      viewer.show=()=>{show();if(scanOn)applyScan();};
      return viewer;
    };
  }
  function applyScan(){
    if(!viewer||viewer.hasSplat())return;
    const caption=document.getElementById('model-status');
    if(caption){caption.hidden=false;caption.textContent='Loading scan…';}
    const started=performance.now();stats.scan='loading';
    scanJob=scanJob||load().then(Spark=>{ensureSparkRenderer(Spark,viewer.renderer,viewer.scene);return loadSplat(Spark,SAMPLE_SCAN);});
    scanJob.then(({mesh,size})=>{
      stats.scan='ready';stats.scanLoadMs=stats.scanLoadMs||Math.round(performance.now()-started);
      if(!scanOn)return;viewer.setSplat(mesh,size);setScan(true);if(caption)caption.textContent=SAMPLE_SCAN.note;
    }).catch(error=>{stats.scan='failed';stats.errors.push(String(error));scanJob=null;setScan(false);if(caption)caption.textContent='The scan could not load. The 3D model is still available.';});
  }
  function setScan(on){
    scanOn=on;const button=document.getElementById('show-scan');
    if(button){button.classList.toggle('active',on);button.setAttribute('aria-pressed',String(on));}
    const show3d=document.getElementById('show-3d');if(on&&show3d){show3d.classList.remove('active');show3d.setAttribute('aria-pressed','false');}
    if(!on)viewer?.clearSplat();
  }
  function addButton(){
    const show3d=document.getElementById('show-3d');if(!show3d||document.getElementById('show-scan'))return;
    const button=document.createElement('button');button.id='show-scan';button.type='button';button.textContent='SCAN';button.title='Photoreal Gaussian-splat scan (trial)';button.setAttribute('aria-pressed','false');
    show3d.after(button);
    const sync=()=>{button.disabled=show3d.disabled&&!scanOn;};new MutationObserver(sync).observe(show3d,{attributes:true,attributeFilter:['disabled']});sync();
    button.addEventListener('click',()=>{
      if(scanOn)return;
      const in3d=!document.getElementById('garment-viewer')?.hidden;
      if(!in3d)show3d.click();   // 360° view first; the scan replaces the mesh as soon as the viewer shows
      setScan(true);if(in3d)applyScan();
    });
    // Any other view (360°, front, back, closing) leaves the scan.
    for(const id of ['show-3d','show-front','show-back','close-product'])document.getElementById(id)?.addEventListener('click',()=>{if(scanOn)setScan(false);},true);
    document.querySelector('dialog')?.addEventListener('close',()=>setScan(false));
  }

  // ---------- 2. Backdrop behind the pyramid ----------
  async function buildBackdrop(){
    const api=window.breakThyRuleShowroom,garden=api?.garden?.(),scene=api?.scene?.(),renderer=api?.renderer?.();
    if(!garden?.pyramid||!scene||!renderer)return false;
    stats.backdrop='loading';const started=performance.now();
    try{
      const Spark=await load();ensureSparkRenderer(Spark,renderer,scene);
      const {mesh,size}=await loadSplat(Spark,BACKDROP);
      const p=garden.pyramid.inspect(),scale=BACKDROP.height/size.y;
      const root=new THREE.Group();root.name='Splat backdrop';   // a Beyond Eden root for worlds.js
      mesh.position.multiplyScalar(scale);mesh.scale.setScalar(scale);root.add(mesh);
      // Stand it on the ground beyond the court's back limit, a little off the road's axis so the pyramid frames it.
      root.position.set(p.x+BACKDROP.side,BACKDROP.height/2-1,p.backLimit-BACKDROP.behind);
      scene.add(root);api.worlds?.()?.apply?.();   // let worlds.js hide it now if the player is still in Eden
      backdrop={root,mesh,size:size.clone().multiplyScalar(scale)};
      stats.backdrop='ready';stats.backdropLoadMs=Math.round(performance.now()-started);
      // Splats ignore scene lights and fog; Beyond Eden is always night, so dim the scan to sit in the moonlight.
      mesh.recolor.setRGB(BACKDROP.night,BACKDROP.night,BACKDROP.night*1.15);
      return true;
    }catch(error){stats.backdrop='failed';stats.errors.push(String(error));return false;}
  }
  // Wait for the night road to exist (it is built when first approached), then load the crag once.
  function watchForRoad(){
    const garden=window.breakThyRuleShowroom?.garden?.();
    if(garden?.nightBuilt?.()&&garden.pyramid){buildBackdrop();return;}
    setTimeout(watchForRoad,1500);
  }
  window.btrSplats.buildBackdrop=buildBackdrop;
  document.addEventListener('DOMContentLoaded',()=>{addButton();watchForRoad();});
})();
