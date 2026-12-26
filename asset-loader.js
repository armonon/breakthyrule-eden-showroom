'use strict';
// Images for the 3D worlds are decoded off the main thread. three's TextureLoader hands WebGL an <img>, which Chrome
// decodes on the main thread inside texImage2D the first time it is drawn (one 2048 px WebP is 30-80 ms there; a
// streamed model with a few of them is a visible hitch). Here it fetches the file and decodes it with
// createImageBitmap on a worker thread instead, the same rule GLTFLoader already follows for model textures.
// WebGL ignores flipY and premultiplyAlpha for an ImageBitmap, so both are baked into the bitmap when it is made
// (read then, after the caller's own synchronous setup), and the texture then reports flipY=false, as a glTF texture
// does: the pixels are already the right way up. A caller that changes flipY after the load gets a re-flipped bitmap.
// Where createImageBitmap is missing or unreliable (Safari before 17, old Firefox), or a file will not decode, the
// stock <img> path runs. `?bitmaps=0` switches it off for comparison.
(()=>{
 const T=window.THREE;if(!T?.TextureLoader||T.TextureLoader.prototype.btrBitmaps)return;
 const ua=navigator.userAgent,safari=/^((?!chrome|android).)*safari/i.test(ua),safariVersion=+(ua.match(/Version\/(\d+)/)||[])[1]||0,firefox=/Firefox\/(\d+)/.exec(ua);
 if(typeof createImageBitmap!=='function'||typeof fetch!=='function'||safari&&safariVersion<17||firefox&&+firefox[1]<98||/[?&]bitmaps=0\b/.test(location.search))return;
 const stock=T.TextureLoader.prototype.load,baked=new WeakMap(),stats={bitmaps:0,fallbacks:0,reflips:0};
 const bitmapOf=(source,flip,premultiply)=>createImageBitmap(source,{imageOrientation:flip?'flipY':'from-image',premultiplyAlpha:premultiply?'premultiply':'none',colorSpaceConversion:'none'});
 // The texture's flipY as WebGL sees it: false while it holds a bitmap made here (already oriented), else what was set.
 function own(texture,bitmap,flip,premultiply){
  let wanted=flip;baked.set(texture,{bitmap,flip,premultiply});
  Object.defineProperty(texture,'flipY',{configurable:true,enumerable:true,
   get(){const b=baked.get(this);return b&&this.image===b.bitmap?false:wanted;},
   set(value){value=!!value;const b=baked.get(this);
    if(!b||this.image!==b.bitmap||value===b.flip){wanted=value;return;}
    // Asked for the other orientation after the bitmap was made: flip the pixels once more, off the main thread.
    wanted=value;stats.reflips++;const from=b.bitmap;
    createImageBitmap(from,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'}).then(next=>{
     if(this.image!==from)return;baked.set(this,{bitmap:next,flip:value,premultiply:b.premultiply});this.image=next;this.needsUpdate=true;
    }).catch(()=>{});
   }});
 }
 // Decodes a fetched file into the texture (not yet marked for upload).
 function into(texture,blob){const flip=texture.flipY!==false,premultiply=!!texture.premultiplyAlpha;
  return bitmapOf(blob,flip,premultiply).then(bitmap=>{stats.bitmaps++;texture.image=bitmap;own(texture,bitmap,flip,premultiply);return texture;});}
 T.TextureLoader.prototype.btrBitmaps=stats;
 T.TextureLoader.prototype.load=function(url,onLoad,onProgress,onError){
  const texture=new T.Texture(),manager=this.manager;let src=(this.path||'')+url;src=manager.resolveURL(src);
  const fallback=()=>{stats.fallbacks++;const loader=new T.ImageLoader(manager);loader.setCrossOrigin(this.crossOrigin);loader.setPath(this.path);
   loader.load(url,image=>{texture.image=image;texture.needsUpdate=true;onLoad?.(texture);},onProgress,onError);};
  if(/^data:image\/svg|\.svg(\?|#|$)/i.test(src)){fallback();return texture;} // SVG is not decoded by createImageBitmap everywhere
  manager.itemStart(src);
  fetch(src,{credentials:this.crossOrigin==='use-credentials'||this.withCredentials?'include':'same-origin',headers:new Headers(this.requestHeader||{}),priority:this.priority||'auto'})
   .then(r=>{if(!r.ok){const e=Error('HTTP '+r.status+' '+src);e.http=true;throw e;}return r.blob();})
   // flipY and premultiplyAlpha are read now, after the caller's synchronous setup (texture.flipY=false and so on).
   .then(blob=>into(texture,blob))
   .then(()=>{texture.needsUpdate=true;manager.itemEnd(src);onLoad?.(texture);},
    error=>{manager.itemEnd(src);if(error?.http){manager.itemError(src);onError?.(error);}else fallback();});
  return texture;
 };
 // Exposed for checks and for code that makes its own bitmaps the same way.
 window.edenImageBitmaps={stats:()=>({...stats}),into,stock};
})();

// GPU uploads spread over frames. Decoding off the main thread leaves the upload itself (texSubImage2D of the
// bitmap plus its mipmaps): a streamed model brings all its textures at once and the first frame that draws it
// uploaded every one. Once a world calls attach(renderer) (it is off until then, so loading screens and boot are
// unchanged), the first upload of a picture texture is held back until the renderer first asks for it, and is then
// done with renderer.initTexture at the top of the following frames, a few milliseconds' worth a frame (always at
// least one). Meanwhile it draws as not yet loaded, as it did a moment earlier while its file was on the way.
// A texture nobody draws is never uploaded (as before); held ones are only weakly referenced.
//   edenUploadPacer.attach(renderer,{budgetMs,onUpload})  .tick() at the top of the frame (or its own rAF)
//   .flush() uploads every wanted one now  .release(texture) uploads one now  .inspect()
// `?pace=0` switches it off.
(()=>{
 const T=window.THREE;if(!T?.Texture||window.edenUploadPacer)return;
 const setter=Object.getOwnPropertyDescriptor(T.Texture.prototype,'needsUpdate')?.set;if(!setter)return;
 const off=/[?&]pace=0\b/.test(location.search);let held=new WeakSet();const wanted=new Set();
 const stats={held:0,uploaded:0,frames:0,worstMs:0,maxWanted:0};
 let renderer=null,budgetMs=4,onUpload=null,ticked=0,raf=0,holding=0;
 const picture=img=>!!img&&(typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap||typeof HTMLImageElement!=='undefined'&&img instanceof HTMLImageElement);
 const forget=texture=>{if(held.delete(texture))holding--;wanted.delete(texture);};
 function upload(texture){forget(texture);setter.call(texture,true);if(renderer&&texture.image)try{renderer.initTexture(texture);}catch{}stats.uploaded++;}
 function tick(){
  const now=ticked=performance.now();if(!wanted.size)return;
  stats.frames++;stats.maxWanted=Math.max(stats.maxWanted,wanted.size);
  // A long line (a whole street arriving) gets more time a frame, up to three budgets, so nothing waits long.
  // Behind an opaque loading screen (worlds.js) nobody sees a slow frame: upload in long runs.
  const hidden=!!window.edenLoadingHidden?.(),budget=hidden?40:budgetMs*Math.min(3,1+wanted.size/32);
  // A big picture (a megapixel or more) ends the frame's uploads: a second one in the same frame waits on the copy of
  // the first (measured 3 ms, then 25-50 ms), so two make one hitch where two frames each take a small share.
  for(const texture of wanted){const img=texture.image,big=(img?.width||0)*(img?.height||0)>=1<<20;upload(texture);if(big&&!hidden||performance.now()-now>=budget)break;}
  stats.worstMs=Math.max(stats.worstMs,+(performance.now()-now).toFixed(1));onUpload?.();
  if(wanted.size)wake();
 }
 // A page that does not call tick() (or stops drawing) still gets its textures, on its own frames.
 function wake(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(performance.now()-ticked>50)tick();else if(wanted.size)wake();});}
 Object.defineProperty(T.Texture.prototype,'needsUpdate',{configurable:true,set(value){
  if(value===true&&renderer&&!off&&this.version===0&&!this.isRenderTargetTexture&&!this.isVideoTexture&&picture(this.image)){
   if(!held.has(this)){held.add(this);holding++;stats.held++;
    this.addEventListener('dispose',function gone(){forget(this);this.removeEventListener('dispose',gone);});}return;}
  setter.call(this,value);
 }});
 window.edenUploadPacer={
  attach(r,options={}){
   if(off||renderer===r)return this;renderer=r;budgetMs=options.budgetMs??budgetMs;onUpload=options.onUpload||onUpload;
   // The renderer looks a texture up each time it binds one for drawing: that is when a held one is wanted.
   const props=r.properties,get=props.get;
   props.get=function(object){if(holding>0&&held.has(object)&&!wanted.has(object)){wanted.add(object);wake();}return get.call(this,object);};
   return this;},
  tick,
  flush(){const n=wanted.size;for(const texture of [...wanted])upload(texture);if(n)onUpload?.();return n;},
  release(texture){if(held.has(texture))upload(texture);},
  // For a picture another renderer draws (the garment viewer): that one never asks here, so the picture would stay blank.
  free(texture){if(held.has(texture)){forget(texture);setter.call(texture,true);}},
  pending:()=>holding,
  inspect:()=>({...stats,holding,wanted:wanted.size,attached:!!renderer,off})
 };
})();
// A picture to draw into a canvas, decoded off the main thread: an ImageBitmap (as it would draw from an <img>), or
// a decoded <img> where createImageBitmap is missing or the file will not decode that way.
window.edenDecodeImage=async function(url){
 if(typeof createImageBitmap==='function'&&!/[?&]bitmaps=0\b/.test(location.search)){
  const response=await fetch(url);if(!response.ok)throw Error('HTTP '+response.status+' '+url);const blob=await response.blob();
  try{return await createImageBitmap(blob);}catch{}
 }
 const img=new Image();img.decoding='async';img.src=url;await img.decode();return img;
};
window.finishArchivePrints=function(gltf){
 const seen=new Set();gltf.scene.traverse(object=>{
  if(!object.isMesh)return;
  for(const material of(Array.isArray(object.material)?object.material:[object.material])){
   if(!material||seen.has(material)||!material.userData?.BTR_photoReference)continue;seen.add(material);
   const keyColors={'076-img_3178.png':'#dce73f','077-img_3180.png':'#dce73f','114-photoroom_20251017_091003.png':'#ec970f','093-img_6620.png':'#e4d4a0','005-fm.png':'#b5cbed'};const keyColor=new window.THREE.Color(keyColors[(material.userData.BTR_sourceName||'').toLowerCase()]||'#eeeae0');
   const mono=!!material.userData.BTR_monochromeInk,bounds=material.userData.BTR_crop||[0,0,1,1];material.transparent=true;material.depthWrite=false;
   material.onBeforeCompile=shader=>{
    shader.uniforms.archiveUVBounds={value:new window.THREE.Vector4(...bounds)};shader.uniforms.archiveFabricKey={value:keyColor};
    shader.fragmentShader='uniform vec4 archiveUVBounds; uniform vec3 archiveFabricKey;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
     float archiveHi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
     float archiveLo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
     float archiveChroma=archiveHi-archiveLo;
     float archiveKeyHigh=max(archiveFabricKey.r,max(archiveFabricKey.g,archiveFabricKey.b));
     float archiveDistance=length(diffuseColor.rgb/max(archiveHi,0.0001)-archiveFabricKey/max(archiveKeyHigh,0.0001));
     float archiveInk=max(1.0-smoothstep(0.055,0.24,archiveHi/max(archiveKeyHigh,0.1)),smoothstep(0.08,0.34,archiveDistance));
     vec2 archiveDist=min(vMapUv-archiveUVBounds.xy,archiveUVBounds.zw-vMapUv);
     float archiveEdge=smoothstep(0.0,0.012,min(archiveDist.x,archiveDist.y));
     diffuseColor.a*=archiveInk*archiveEdge;
     ${mono?'diffuseColor.rgb=vec3(0.018);':''}
    `);
   };
   material.customProgramCacheKey=()=> 'archive-print-key-1-'+Number(mono);material.needsUpdate=true;
  }
 });return gltf;
};

'use strict';
// Compressed web copies keep their source URLs usable and all editable originals intact.
(()=>{
 const variants={"/accessory-collection/models/apple-gloves-black.glb":"/fast-models/dac44a0e9565549821ac908246366e32b817a880.glb","/accessory-collection/models/baseball-cap-v1.glb":"/fast-models/a4890633def930ddc8600ebf603c9b755898602b.glb","/accessory-collection/models/gloves-white.glb":"/fast-models/316a2d18a9e763c26047fb05ce8f395fadfaed56.glb","/accessory-collection/models/headband-black.glb":"/fast-models/e977e7873e54ed750cd2e8c07bbf0532632f6ab6.glb","/accessory-collection/models/headband-white.glb":"/fast-models/0cb8b4fbd1b95218e6912195622887a90170b48d.glb","/accessory-collection/models/mesh-trucker-v2.glb":"/fast-models/92c3166e0db2be4b3a5a2dac570e263d7faca399.glb","/accessory-collection/models/skully-black.glb":"/fast-models/2c27d10c17eb07048524ef4d5a3d1bc6994b0453.glb","/accessory-collection/models/skully-white.glb":"/fast-models/d198ef9a854850d4017262f3a578829542605dca.glb","/btr-belts/models/absolute-darkness.glb":"/fast-models/78bd31c083ff4ec51c6477795e59644fcffab224.glb","/btr-belts/models/blackout.glb":"/fast-models/035559f7548493d3002c6fa853cf3ced5246456b.glb","/btr-belts/models/circle-of-anarchy.glb":"/fast-models/1c0dcc58737c0c11a3077016dcd4299a756f3071.glb","/btr-belts/models/crimson-screamer.glb":"/fast-models/b46338bce86f678ec1a3303ed10d7451a5c1536e.glb","/btr-belts/models/crimson-sentinel.glb":"/fast-models/a3182fa8c83f4795cff27d08c8c156132769250f.glb","/btr-belts/models/equine-reverie.glb":"/fast-models/69fa55db34e02cce1a28d8da38dc4901803d7b58.glb","/btr-belts/models/ethereal-insight.glb":"/fast-models/ba33caf73e56a974d180585cb301e06d9741d937.glb","/btr-belts/models/gunho.glb":"/fast-models/9b0a93f8a2180feb4b636d8f07a08030b2ce5f06.glb","/btr-belts/models/heatwave-rifle.glb":"/fast-models/f447cfb2d82ad5ec4111f30503820fce99427621.glb","/btr-belts/models/lion-rampant.glb":"/fast-models/7149813936098cd41877779ef0a5ecbc8d306048.glb","/btr-belts/models/love-birds.glb":"/fast-models/a3732846fcccb6fc4464b69e9b9df424c332cd59.glb","/btr-belts/models/magenta-ornate-cross.glb":"/fast-models/9e94dd492e21ba3afdd00fd4c49f178f3f1948cb.glb","/btr-belts/models/neon-mosaic-horse-and-pink-star.glb":"/fast-models/2d8e61907943fb15eaa0d2792b645a4479c22aeb.glb","/btr-belts/models/neon-shamrock.glb":"/fast-models/205572e103e861abe45fc1be75ea285a6f408604.glb","/btr-belts/models/obsidian-knight.glb":"/fast-models/8e05e4a62fdc6674c9ce1e7986d5501a8f07889e.glb","/btr-belts/models/orange.glb":"/fast-models/55a18d01ba3608dfb239b190e3a4bb46a01bcfec.glb","/btr-belts/models/peaceful-flight.glb":"/fast-models/899686549ecaec185be2de33272bf5b0722ebb3d.glb","/btr-belts/models/prem.glb":"/fast-models/1478d91fb86b510a7e894ef884e95cfbdcd39812.glb","/btr-belts/models/sara-la-kali.glb":"/fast-models/ef1a570e67b653d784136b224225b5073cee78c2.glb","/btr-belts/models/shoota.glb":"/fast-models/1be2c1da51893414d952f9f49d62bef8b20652cd.glb","/btr-belts/models/stickman.glb":"/fast-models/2fac84ea905be4a6498585315783dba0e0041a57.glb","/core-collection/models/core-crewneck-black.glb":"/fast-models/29d8fff57b6216cf9f938baeab82443ecde27b62.glb","/core-collection/models/core-crewneck-white.glb":"/fast-models/eeb9166554ce3cf1111fe407930764c58085cb4e.glb","/core-collection/models/core-hoodie-black.glb":"/fast-models/0cbe32e8ecdebf7d2894501532dab41a71cf8963.glb","/core-collection/models/core-hoodie-white.glb":"/fast-models/92f6a24f68a50b227f768e71cdeb4588742d354f.glb","/core-collection/models/core-tee-black.glb":"/fast-models/3b2d4ec6cd357f7879fba35a8736980bb20c541e.glb","/core-collection/models/core-tee-white.glb":"/fast-models/6a8174620f7cee7ac1d72012dcb83ce2679669b9.glb","/graphic-models/models/007-tee.glb":"/fast-models/d464d575bc80503bf1e5ecb67ddacb15a0e1945f.glb","/graphic-models/models/adonai-tee.glb":"/fast-models/4e41dfc9b14006d0d9c9a8f2a89ad9c1ba0cf887.glb","/graphic-models/models/all-seeing-tee.glb":"/fast-models/9f600405e0c0f04019def825155c59c5dc3385f3.glb","/graphic-models/models/atlantis-parlour-tank.glb":"/fast-models/0c406a839f4247530d558a8fb48fca1cdd930560.glb","/graphic-models/models/blackmarket-baby-tee.glb":"/fast-models/60823446f1db66a2a796e40fb605093b3551c845.glb","/graphic-models/models/bulletproof-tee.glb":"/fast-models/3b8592d145f7e23631ebeff88e77acad30fa39f8.glb","/graphic-models/models/cave-painting-tee.glb":"/fast-models/65914971f1f2c9fca6c648780301afa93a93985d.glb","/graphic-models/models/cross-tee.glb":"/fast-models/52cc38e0f67b25b32ffd3076409d5799b68f332e.glb","/graphic-models/models/dance-to-your-vibration-tee.glb":"/fast-models/a7793fe1671bae71d68614497bbdce5697da6935.glb","/graphic-models/models/divide-conquer-crewneck.glb":"/fast-models/61a27cedbff335515905d6666486cb322b0d3547.glb","/graphic-models/models/divine-mother-tee.glb":"/fast-models/3bdf00ef3d92a26cc9741e7a6a885b10c6e1ba9b.glb","/graphic-models/models/eternal-crewneck.glb":"/fast-models/4b246993bc7671fc31e97ae8849b574b97da5c59.glb","/graphic-models/models/eternal-thermal.glb":"/fast-models/e69feff12581f4f77094705b483bb9380d5076b1.glb","/graphic-models/models/every-kiss-tank.glb":"/fast-models/5043e7105304f8fbae8c2322ad85bb3eb9bfddf1.glb","/graphic-models/models/family-tank.glb":"/fast-models/d342f0928083c36aab6bbabac3e7b4d2c98c9b04.glb","/graphic-models/models/god-loves-you-tee.glb":"/fast-models/9e9308d9ee27cd7568758851fdc649c522fbad31.glb","/graphic-models/models/god-loves-you-v2-tee.glb":"/fast-models/4108415a9e036bc1c158fc9200b5976821dc6f07.glb","/graphic-models/models/gods-chariot-crop.glb":"/fast-models/1bbbb4a92088d1c9731cfdd9f09c4a7a42237f4f.glb","/graphic-models/models/green-eye-crewneck.glb":"/fast-models/ff74acb4db7f2bab4f1e803e7f0c4f55a7e77bb7.glb","/graphic-models/models/hermetic-hoodie.glb":"/fast-models/5d46af7db01bee7a33cca9511fe13f46e4a82595.glb","/graphic-models/models/illuminati-crewneck.glb":"/fast-models/a9a238ad8f206f8b8421849fd5b1b7de91f63ce3.glb","/graphic-models/models/initiates-coach-jacket.glb":"/fast-models/b580a48a8db474f8fdb7fd1ef82aabd22d011497.glb","/graphic-models/models/jesus-companion-tee.glb":"/fast-models/6f2200c5a0e16a81f1a91c796ba13e2eebf36869.glb","/graphic-models/models/jesus-health-insurance-hoodie.glb":"/fast-models/78986e28524dd1692afaabcb337025cce290933b.glb","/graphic-models/models/jesus-star-tee.glb":"/fast-models/034bea928474898b879e800f5abc8ebce4d6a2c1.glb","/graphic-models/models/kiss-rosary-tee.glb":"/fast-models/26413a0dab4178b10795a353ef0aa7675f68fcf9.glb","/graphic-models/models/oh-allah-tee.glb":"/fast-models/4dd6fd5b348ab75daf153e8352116d2fab22b53a.glb","/graphic-models/models/over-the-hill-tee.glb":"/fast-models/9d0652c7035f62f995ad940f1172abcfdcaf01f9.glb","/graphic-models/models/pari-tee.glb":"/fast-models/e137794f34bcf4a0090d5f9627162c5c60fd8532.glb","/graphic-models/models/project-star-gate-tee.glb":"/fast-models/157d6636d96ede8005b97a442d374748af78a7a8.glb","/graphic-models/models/rosary-heart-tank.glb":"/fast-models/c3d5da5ac100fc69edb468f046ff1080878f5782.glb","/graphic-models/models/sacred-masters-tee.glb":"/fast-models/1dc66352593e852c7fc862f742f76e6c5941bdf4.glb","/graphic-models/models/spiritual-warfare-tank.glb":"/fast-models/44f40150f456d2e9502b4e465a49218de5cc75d0.glb","/graphic-models/models/veil-crewneck.glb":"/fast-models/b4edeffdadcf02219fd460417bc322ccd8576dd9.glb","/graphic-models/models/wanted-jesus-tee.glb":"/fast-models/a77e3fb244faec3aa91c2aecaf8ca43a6ea94c99.glb","/graphic-models/models/war-witnesses-tee.glb":"/fast-models/c8daf5f1abee64fe5b865a3b0f05a0942eea0558.glb","/graphic-models/models/warlord-longsleeve.glb":"/fast-models/3d99ee4c4db1ce0f065d76df9a2ee386a1f58bb5.glb","/models/blanks/crewneck.glb":"/fast-models/e17260864758aeba883963893b336388c1d5551a.glb","/models/blanks/hoodie.glb":"/fast-models/5470bd9a567ff6e289deca19f1a2ad9e9d3c75de.glb","/models/blanks/pants.glb":"/fast-models/7d867b8dfb9d8b83f8d06de4b34b375e1550296d.glb","/models/blanks/tee.glb":"/fast-models/b1a8fab01aff8c434bfa6931b34330c59add34b3.glb","/pendant-collection/models/absolute-darkness-discovery.glb":"/fast-models/26b062b057a6603fdd504a3f51ec2cb9be088233.glb","/pendant-collection/models/blackout-discovery.glb":"/fast-models/7c38cbaa76e699e70c82c149c9d52911700e94d3.glb","/pendant-collection/models/circle-of-anarchy-discovery.glb":"/fast-models/c64d3c8ee0a3672e60f055bba846f54d2bbe77c6.glb","/pendant-collection/models/crimson-screamer-discovery.glb":"/fast-models/f70f90e0e80b1f4350e1217eda02a24be85dfbf5.glb","/pendant-collection/models/crimson-sentinel-discovery.glb":"/fast-models/80a02592f7bf857f2589a34d4d6885dad01ddc96.glb","/pendant-collection/models/equine-reverie-discovery.glb":"/fast-models/dcabc00bb2e1be07ddbf31e78611d297ecee3687.glb","/pendant-collection/models/ethereal-insight-discovery.glb":"/fast-models/7182736d944a2d29414c1c15d0f0751fe58a740f.glb","/pendant-collection/models/gunho-discovery.glb":"/fast-models/e1248fe96e0e6963cd755f78b85727701cd80d3e.glb","/pendant-collection/models/heatwave-rifle-discovery.glb":"/fast-models/da6639230e04d351b72c2ba6324d3bceba403aa0.glb","/pendant-collection/models/lion-rampant-discovery.glb":"/fast-models/f7ec1c1f96b4ada37f974b0247cfe0e0228723c6.glb","/pendant-collection/models/love-birds-discovery.glb":"/fast-models/6eb5635e13b178fecd1aee90a658b451f0d60516.glb","/pendant-collection/models/magenta-ornate-cross-discovery.glb":"/fast-models/930b09d7c74aa37d14d2980aeadd58187b3e24b7.glb","/pendant-collection/models/neon-mosaic-horse-and-pink-star-discovery.glb":"/fast-models/c8232dfe1778dc71d247e201d62965f30858b289.glb","/pendant-collection/models/neon-shamrock-discovery.glb":"/fast-models/6d3755b462691ef3fe98f00a2fa19ee445f6d9fd.glb","/pendant-collection/models/obsidian-knight-discovery.glb":"/fast-models/5252b024f770fab972f22e7026a79eb866251e69.glb","/pendant-collection/models/orange-discovery.glb":"/fast-models/acf65c38476f8c639015a0644862101d67e41e08.glb","/pendant-collection/models/peaceful-flight-discovery.glb":"/fast-models/5165fae3cb59d2dcf67d4ae16262044c4153c50b.glb","/pendant-collection/models/prem-discovery.glb":"/fast-models/7d42b629a336de7df780dce81583749bc302ec54.glb","/pendant-collection/models/sara-la-kali-discovery.glb":"/fast-models/bb025e86e8f620c5de8e02f4bde76cb9e4517652.glb","/pendant-collection/models/shoota-discovery.glb":"/fast-models/825e33c5ea0942247f1218dc981c2d9c0c6fee4e.glb","/pendant-collection/models/stickman-discovery.glb":"/fast-models/3370de0566845c7630011b76c732c243c8950272.glb"};
 const compact=matchMedia('(max-width:700px), (pointer:coarse)').matches;
 const maxBytes=(compact?24:64)*1024*1024, byteCache=new Map(),flights=new Map();let cachedBytes=0,fetching=0,decoding=0;
 const fetchQueue=[],decodeQueue=[];
 function resolve(url){const u=new URL(url,location.href);return u.origin===location.origin&&variants[u.pathname]?new URL(variants[u.pathname],location.href).href:u.href;}
 function pumpFetch(){while(fetching<(compact?2:4)&&fetchQueue.length){fetchQueue.sort((a,b)=>b.rank-a.rank);const task=fetchQueue.shift();fetching++;task.run().then(task.resolve,task.reject).finally(()=>{fetching--;pumpFetch();});}}
 function scheduleFetch(run,priority){return new Promise((resolve,reject)=>{fetchQueue.push({run,resolve,reject,rank:priority==='high'?2:priority==='low'?0:1});pumpFetch();});}
 // The landmark a loading screen waits for goes before the street props (priority 'high'); behind the screen more at once.
 function pumpDecode(){while(decoding<(compact?1:window.edenLoadingHidden?.()?5:2)&&decodeQueue.length){const at=decodeQueue.findIndex(t=>t.high),task=decodeQueue.splice(Math.max(0,at),1)[0];decoding++;task.run().then(task.resolve,task.reject).finally(()=>{decoding--;pumpDecode();});}}
 function scheduleDecode(run,high){return new Promise((resolve,reject)=>{decodeQueue.push({run,resolve,reject,high});pumpDecode();});}
 function remember(key,data){if(data.byteLength>maxBytes)return;byteCache.set(key,data);cachedBytes+=data.byteLength;while(cachedBytes>maxBytes){const oldest=byteCache.keys().next().value;cachedBytes-=byteCache.get(oldest).byteLength;byteCache.delete(oldest);}}
 async function bytes(url,priority){
  if(byteCache.has(url)){const data=byteCache.get(url);byteCache.delete(url);byteCache.set(url,data);return data;}
  if(flights.has(url))return flights.get(url);
  const promise=scheduleFetch(async()=>{const response=await fetch(url,{signal:AbortSignal.timeout(45000),priority});if(!response.ok)throw Error('Model unavailable');const data=await response.arrayBuffer();remember(url,data);return data;},priority);
  flights.set(url,promise);try{return await promise;}finally{flights.delete(url);}
 }
 window.showroomLoadProductModel=async function(url,options={}){
  const resolved=resolve(url),priority=options.priority||(document.body?.dataset.page==='product'?'high':'auto');
  const data=await bytes(resolved,priority);
  return scheduleDecode(async()=>{
   const model=window.finishArchivePrints(await new window.ShowroomGLTFLoader().parseAsync(data.slice(0),new URL('.',resolved).href));
   const path=new URL(url,location.href).pathname;
   if(/^\/(graphic-models|core-collection)\/models\/.+\.glb$/.test(path)&&!path.includes('sacrificial-beanie')){
    const {finishCollectionArtwork}=await import('/site/collection-artwork.mjs?v=eye-shared-1');
    return finishCollectionArtwork(model,url);
   }
   return model;
  },options.priority==='high');
 };
 // Only the download, ahead of time: the model() call that follows finds the bytes here (or joins the download).
 window.showroomPrefetchModel=url=>{bytes(resolve(url),'low').catch(()=>{});};
 // Models still on their way or being unpacked, for a loading screen that wants them done before it lifts.
 window.showroomModelsPending=()=>fetching+fetchQueue.length+decoding+decodeQueue.length;
 window.showroomResolveModel=resolve;
 // Soft frontal fill reveals black fabric; two rear lights separate its edges from the same backdrop.
 window.showroomProductLights=function(scene){
  const T=window.THREE;for(const light of scene.children.filter(child=>child.isLight))scene.remove(light);
  scene.add(new T.HemisphereLight(0xffffff,0x9ca6b0,2.4));
  for(const [color,power,position] of [[0xffffff,4.2,[-3,5,6]],[0xf1f5ff,2.4,[4,2,5]],[0xe6edf6,3.5,[-4,3,-5]],[0xffffff,3.0,[4,2,-4]]]){const light=new T.DirectionalLight(color,power);light.position.set(...position);scene.add(light);}
 };
})();

window.showroomAssets={
 // World textures use <=1024 px WebP copies of product photos and the logo (tools/asset-pipeline/optimize-images.mjs);
 // the full-size WebP files stay for the shop and the full-size poster view.
 web(url){
  const gallery=/^\/assets\/museum-gallery\/([^/?]+\.webp)$/.exec(url||'');if(gallery)return '/assets/museum-gallery/web/'+gallery[1]; // 512 px wall copies
  const match=/^\/(?:products\/)?([^/?]+)\.(?:png|jpe?g|webp)(\?.*)?$/i.exec(url||'');
  return match&&(url.startsWith('/products/')||url.startsWith('/logo.png'))?'/products/web/'+match[1].toLowerCase()+'.webp':url;
 },
 // The pendants hang larger on their chains than they were modelled (owner's choice, December 2026), grown about where the chain rests in the loop.
 // The films on the necklace pages match: GROW in tools/site/pendants/build-big-pendants.py. '?plain' leaves one as it was modelled.
 async model(url,options){
  const g=await window.showroomLoadProductModel(url.replace(/\?plain$/,''),options),PENDANT_SCALE=1.85;
  if(!/^\/pendant-collection\/models\/[^/]+-discovery\.glb$/.test(url)||g.scene.userData.bigPendant)return g;
  let chain=null,pendant=null;g.scene.traverse(o=>{if(!chain&&/chain/i.test(o.name))chain=o;if(!pendant&&/sculptural/i.test(o.name))pendant=o;});if(!chain||!pendant)return g;
  const T=window.THREE,scale=new T.Matrix4().makeScale(PENDANT_SCALE,PENDANT_SCALE,PENDANT_SCALE);g.scene.updateMatrixWorld(true);
  const y=new T.Box3().setFromObject(chain).min.y+.002,up=new T.Matrix4().makeTranslation(0,y,0),down=new T.Matrix4().makeTranslation(0,-y,0),parent=pendant.parent.matrixWorld;
  pendant.applyMatrix4(parent.clone().invert().multiply(up).multiply(scale).multiply(down).multiply(parent));g.scene.userData.bigPendant=true;g.scene.updateMatrixWorld(true);return g;
 },
 texture(T,url,onChange=()=>{}){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
  const context=canvas.getContext('2d');context.fillStyle='#c9cdca';context.fillRect(0,0,32,32);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  let attempts=0;const light=this.web(url);
  async function load(){
   try{
    // The WebP copy first, the original if it is missing.
    let response=await fetch(attempts?url:light,{signal:AbortSignal.timeout(12000)});
    if(!response.ok&&!attempts&&light!==url)response=await fetch(url,{signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error('Texture unavailable');
    const blob=await response.blob();
    // dispose() frees the 32 px placeholder on the GPU: WebGL2 texture storage cannot change size in place.
    // Decoded off the main thread where the browser can (see the top of this file).
    if(window.edenImageBitmaps){await window.edenImageBitmaps.into(texture,blob);texture.dispose();texture.needsUpdate=true;onChange();return;}
    const objectURL=URL.createObjectURL(blob),img=new Image();
    try{img.src=objectURL;await img.decode();texture.image=img;texture.dispose();texture.needsUpdate=true;onChange();}
    finally{URL.revokeObjectURL(objectURL);}
   }catch{if(++attempts<2)setTimeout(load,4000);}
  }
  load();return texture;
 }
};

// Let every product renderer sleep while the full-screen Codex covers the page.
// One observer publishes changes; each viewer keeps its own viewport visibility.
(() => {
 let covered=false,cover=null;
 window.showroomPageActive=()=>!document.hidden&&!covered;
 const update=()=>{const next=!!cover&&!cover.hidden;if(next===covered)return;covered=next;document.dispatchEvent(new Event('btr:page-visibility'));};
 const bind=()=>{const next=document.getElementById('btr-cover');if(next&&next!==cover){cover=next;new MutationObserver(update).observe(cover,{attributes:true,attributeFilter:['hidden']});}update();};
 bind();if(document.readyState!=='complete')document.addEventListener('DOMContentLoaded',bind,{once:true});
})();
