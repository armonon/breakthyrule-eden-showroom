// Run from the repository root with a local static server. Encode lit hardware
// in red and leather in green for the two independent SVG colour multipliers.
const fs=require('node:fs');
(async()=>{
 const browser=await require('playwright-core').chromium.launch({executablePath:process.env.CHROME,args:['--enable-unsafe-swiftshader']});
 try {
 const page=await browser.newPage();
 await page.goto(process.argv[2]+'/btr-belts/catalog.js');
 for(const src of ['/assets/three.min.js','/asset-loader.js','/btr-belts/catalog.js'])await page.addScriptTag({url:src});
 const source=fs.readFileSync('site/compact-metal-previews.mjs','utf8');
 await page.addScriptTag({content:source.slice(source.indexOf('function disposeModel'),source.indexOf('function ensureRenderer'))});
 fs.mkdirSync('btr-belts/colors',{recursive:true});
 for(const item of await page.evaluate(()=>window.BTR_BELTS)){
  const data=await page.evaluate(async item=>{
   const T=THREE,scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1.6,.01,40);
   const renderer=window.renderer=new T.WebGLRenderer({alpha:true,antialias:true});
   renderer.setSize(800,500);renderer.toneMapping=T.ACESFilmicToneMapping;
   const env=makeEnvironment(T);scene.environment=env.texture;
   const root=(await showroomAssets.model('/btr-belts/'+item.model)).scene;
   const box=new T.Box3().setFromObject(root);
   root.position.sub(box.getCenter(new T.Vector3()));
   const group=new T.Group();group.add(root);group.scale.setScalar(2/box.getSize(new T.Vector3()).x);scene.add(group);
   camera.position.set(0,.95,2.95);camera.lookAt(0,0,0);
   root.traverse(o=>{
    if(!o.isMesh)return;
    const strap=o.name==='BTR_Strap';
    for(const m of [].concat(o.material)){
     if(strap)m.color.set('#bcbcbc');
     m.customProgramCacheKey=()=>String(strap);
     m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>',
       'gl_FragColor.rgb = gl_FragColor.g * '+(strap?'vec3(0.,1.,0.)':'vec3(1.,0.,0.)')+';')};
    }
   });
   renderer.render(scene,camera);
   const png=renderer.domElement.toDataURL();
   disposeModel(group);env.dispose();renderer.dispose();renderer.forceContextLoss();
   return png.split(',')[1];
  },item);
  fs.writeFileSync('btr-belts/colors/'+item.id+'.png',Buffer.from(data,'base64'));
 }
 }finally{await browser.close()}
})();
