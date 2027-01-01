'use strict';
(()=>{
 const el=window.siteEl,$=id=>document.getElementById(id);
 const requestedSlug=new URLSearchParams(location.search).get('item');
 // The Cross Tee is the back of the Jesus★ Tee (owner, 26 December 2026): its old address opens that shirt.
 if(requestedSlug==='cross-tee'){location.replace('/product?item=jesus-star-tee');return;}
 const slug=requestedSlug==='accessory-apple-gloves-black'?'accessory-gloves-white':requestedSlug;
 if(slug?.startsWith('pendant-')){
  document.body.classList.add('pendant-product');
  if(!$('name').textContent)$('name').textContent='Loading necklace…';
  $('thumbs').hidden=true;
  $('showcase')?.closest('section')?.remove();
  const buy=$('buy');buy.textContent='Back to necklaces';buy.href='/?nocover=1#necklaces';buy.removeAttribute('target');buy.removeAttribute('rel');
  buy.parentElement.querySelector('a[href="/showroom"]')?.remove();
  import('/pendant-collection/product.js?v=pendant-3').then(module=>module.renderPendantProduct(slug.slice(8))).catch(()=>{
   document.title='Necklace unavailable | Break Thy Rule';
   $('name').textContent='Necklace unavailable';
   $('description').textContent='This necklace could not load. Please try again or return to the collection.';
   $('viewer').removeAttribute('tabindex');$('viewer').removeAttribute('aria-label');
   $('viewer').textContent='Preview unavailable';
  });
  return;
 }
 const garments=window.siteGarments();
 const core=window.BTR_CORE?.find(p=>p.id===slug);
 const accessory=window.BTR_ACCESSORIES?.find(p=>p.id===slug);
 if(accessory){window.renderAccessoryProduct(accessory);return;}
 const belt=window.BTR_BELTS?.find(p=>p.id===slug||p.designSlug===slug);
 if(belt){window.renderBeltProduct(belt);return;}
 // FW27: our own bodies with a graphic from the archive on the front (labkit/fw27.mjs; ?art= opens on one) and the eye sun on the back.
 const fwKind=core&&slug.replace('core-','');let art=fwKind&&new URLSearchParams(location.search).get('art'),ink=fwKind&&new URLSearchParams(location.search).get('ink')||'';
 const printPage=core&&$('print-copy');
 const g=core?{slug,name:printPage?$('name').textContent:core.title,price:'',chapter:'C',label:'Fall Winter 27',tagline:'',description:'',images:[printPage?$('photo').getAttribute('src'):'/core-collection/posters/fw27-'+fwKind+'.webp'],remade:'fw27',model:'fw27'}:garments.find(x=>x.slug===slug);
 if(!g){
  document.title='Product not found | Break Thy Rule';
  $('name').textContent='Product not found';$('description').textContent='This piece is no longer available at this address. Explore the collection to find another.';
  $('viewer').hidden=true;$('thumbs').hidden=true;$('showcase')?.closest('section')?.remove();
  const unavailable=el('div',{className:'studio-unavailable'},el('p',{className:'studio-small',textContent:'This piece is no longer available. Explore the collection to find another.'}),el('a',{className:'ghost',href:'/?nocover=1',textContent:'Back to the collection ↗'}));
  $('name').after(unavailable);
  const buy=$('buy');buy.textContent='Back to the collection ↗';buy.href='/?nocover=1#products';buy.removeAttribute('target');buy.removeAttribute('rel');
  buy.parentElement.querySelector('a[href="/showroom"]')?.remove();
  return;
 }
 if(g.accessoryId){const replacement=window.BTR_ACCESSORIES?.find(p=>p.id===g.accessoryId);if(replacement){window.renderAccessoryProduct({...replacement,name:g.name,price:g.price});return;}}
 const archiveModel=g.model?.startsWith('/graphic-models/');if(archiveModel)document.body.classList.add('archive-product');
 document.title=g.name+' | Break Thy Rule';
 $('numeral').textContent=g.chapter;$('chapter').textContent=g.label||'Archive';$('name').textContent=g.name;$('price').textContent=g.price;
 $('tagline').textContent=g.tagline;$('description').textContent=g.description;$('model-note').textContent=g.modelNote||'';
 const photos=g.images.map(src=>window.showroomAssets.web(src));
 $('photo').src=photos[0];$('photo').alt=g.imageAlt||g.name;
 window.siteHalo(photos[0]).then(c=>{if(c)$('viewer').style.setProperty('--halo',c);setTimeout(()=>$('halo').classList.add('lit'),300);});
 let showingPhoto=false,modelReady=false;
 for(const id of ['spin','front','back'])$(id).disabled=true;
 // A piece remade from its photographs (`remade` in garment-catalog.js; site/recreations.mjs) stands in its studio light. The older model is what shows if that fails.
 // Each time an FW27 piece has its back to you, the page may put another graphic on the front (site/product-studio.mjs).
 let turn=null;function turned(yaw){const n=Math.floor((yaw-2.2)/(Math.PI*2));if(turn!==null&&n!==turn&&viewer.isAuto()&&wearer)window.BTRProductMedia.onTurn?.();turn=n;}
 const remade=!!g.remade&&!!window.createGarmentViewer.studio,foot=remade?72:0,viewer=window.createGarmentViewer($('viewer'),{wheelZoom:'pinch',smooth:true,...(remade&&{spin:.35,exposure:1.26,trueColour:true,studio:true,foot,...(core&&{onFrame:turned})})});
 // kind: the design on another garment (tee, hoodie, crewneck: site/product-studio.mjs offers them; ?g= opens one).
 let wearer=null,plainFront=false,kind=new URLSearchParams(location.search).get('g');const wear=async(bare=false)=>{const m=await import('/site/recreations.mjs?v=13');if(core)return wearCore(m,bare);const found=(await m.recreations()).find(i=>i.id===g.remade);if(!found)throw Error('No piece '+g.remade);if(!['tee','hoodie','crewneck'].includes(kind)){const d=(await import('/labkit/product-options.mjs')).PRODUCT_DESIGNS[g.slug];kind=d?.archiveShape?d.garment:null;}const piece=await m.version(found,kind);const w=wearer||m.createWearer(viewer),shown=await w.show(bare?m.plain(piece):piece);if(shown){wearer=w;plainFront=!piece.front;viewer.setZoom(w.zoom($('viewer').clientWidth,$('viewer').clientHeight,foot));}return shown;};

 let best=null;async function wearCore(m,bare){
  const [f,{FW27_GRAPHICS,FW27_FIRST}]=await Promise.all([import('/site/featured-garment-materials.mjs?v=8'),import('/labkit/fw27.mjs')]);if(!FW27_GRAPHICS.includes(art))art=FW27_FIRST[fwKind];
  const want=art,tone=ink,piece=await f.fw27Piece(fwKind,want,'full',tone);if(want!==art||tone!==ink)return false;
  const w=wearer||m.createWearer(viewer),shown=await w.show(bare?m.plain(piece):piece);if(shown){wearer=w;best=piece.best;viewer.setZoom(w.zoom($('viewer').clientWidth,$('viewer').clientHeight,foot));}return shown;
 }
 // Dark cloth would be lost on the site's dark page: a soft light stands behind it.
 const backdrop=()=>{let dark=false;viewer.model()?.traverse(n=>{if(n.isMesh){const c=n.material.color;dark=c.r*.3+c.g*.59+c.b*.11<.05;}});$('viewer').querySelector('canvas').style.background=dark?'radial-gradient(ellipse 48% 50% at 50% 44%,rgba(196,190,174,.62),rgba(196,190,174,.3) 55%,transparent)':'';};
 let modelTask=Promise.resolve(false);
 function photoMode(on,src){on=on||!modelReady;showingPhoto=on;viewer?.setVisible?.(!on);if(src)$('photo').src=src;$('viewer').querySelector('canvas')?.classList.toggle('live',!on&&!!viewer);$('photos').setAttribute('aria-pressed',String(on));}
 photos.forEach((src,i)=>{const b=el('button',{type:'button'},el('img',{alt:(g.photoViews?.[i]||'Photo '+(i+1)),loading:'lazy',decoding:'async',src}));b.onclick=()=>photoMode(true,src);$('thumbs').append(b);});
 // A piece with openOn 'photo' (the masks) opens on its photographs; its 3D model is fetched the first time Spin, Front or Back is pressed.
 const start3d=()=>{
  $('viewer-status').textContent='Loading 3D…';window.btrApple?.($('viewer-status'));
  modelTask=(remade?wear().catch(error=>{if(core)throw error;return viewer.load(g.model);}):viewer.load(g.model)).then(committed=>{if(committed===false)return;modelReady=true;for(const id of ['spin','front','back'])$(id).disabled=false;$('spin').setAttribute('aria-pressed',String(viewer.isAuto()));$('viewer-status').textContent='3D / drag to turn';photoMode(false);if(archiveModel){if(!wearer){const T=window.THREE,size=new T.Box3().setFromObject(viewer.model()).getSize(new T.Vector3()),aspect=$('viewer').clientWidth/$('viewer').clientHeight,d=Math.max(4.4,2.2/Math.tan(Math.PI/12)/aspect/2.4);viewer.setZoom(Math.min(2,.76*2*d*Math.tan(Math.PI/12)/Math.max(size.y,Math.hypot(size.x,size.z)/aspect)));}if(g.defaultView==='back'||plainFront){viewer.view('back',true);viewer.setAuto(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!window.btrSoftwareGL?.());}$('spin').setAttribute('aria-pressed',String(viewer.isAuto()));}})
   .catch(()=>{$('viewer-status').textContent='3D unavailable — photographs shown';photoMode(true);});
  return modelTask;
 };
 let asked=false;const want3d=()=>{if(asked||!viewer||!g.model)return modelTask;asked=true;return start3d();};
  if(g.openOn==='photo'){const board=document.createElement('script');board.src='/site/sticker-board.js?v=1';board.onload=()=>window.btrStickerBoard($('viewer'));document.head.append(board);}
 if(viewer&&g.model&&g.openOn==='photo'){$('viewer-status').textContent='Photographs';photoMode(true);for(const id of ['spin','front','back'])$(id).disabled=false;}
 else if(viewer&&g.model){asked=true;start3d();}
 else{$('viewer-status').textContent='Photographs';photoMode(true);}
 window.BTRProductMedia={viewer,ready:modelTask,item:g,setPhotoMode:photoMode,remade:()=>wearer&&{show:()=>wear(),plain:()=>wear(true),tint:wearer.tint,backdrop,version:(k,graphic,tone)=>{kind=k;if(graphic)art=graphic;if(typeof tone==='string')ink=tone;},best:()=>best}};
 $('spin').onclick=()=>{if(!asked){want3d();return;}photoMode(false);$('spin').setAttribute('aria-pressed',String(viewer?.setAuto(!viewer.isAuto())));};
 $('front').onclick=()=>{if(!asked){want3d();return;}photoMode(false);viewer?.view('front');$('spin').setAttribute('aria-pressed','false');};
 $('back').onclick=()=>{if(!asked){want3d();return;}photoMode(false);viewer?.view('back');$('spin').setAttribute('aria-pressed','false');};
 $('photos').onclick=()=>photoMode(!showingPhoto,photos[0]);if(core)$('photos').hidden=true;// FW27 has no photographs: its only picture is a still of one graphic

})();
