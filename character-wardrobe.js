'use strict';
// The creator's wardrobe, read from the store itself: products, options, availability and validation come from
// labkit/product-options.mjs, labkit/pricing.mjs (normalizeItem), labkit/sizing.mjs and the Core catalog. This file only
// maps those products onto wearable assets (assets/wardrobe/manifest.json, written by tools/wardrobe/bind-wearable.ts)
// and onto materials. It keeps no prices, stock or options of its own.
(function(root){
 const MANIFEST='/assets/wardrobe/manifest.json?v=2',CUT='cut-12';
 let state=null,loading=null;
 // Wardrobe slots: a top, one outer layer over it, and one item per accessory slot.
 const SLOT_OF_GARMENT={tee:'top',longsleeve:'top',hoodie:'outer',crewneck:'outer'};
 const SLOT_OF_FAMILY={headband:'head',skully:'head',trucker:'head',gloves:'hands',belt:'waist',necklace:'neck','daily-apple':'top'};
 const CATEGORY={top:'Tops',outer:'Layers',head:'Headwear',hands:'Gloves',waist:'Belts',neck:'Necklaces'};
 // Store aliases that share one visual while keeping their own purchase identity (resolved as the store resolves them).
 const VISUAL_ALIAS={'sacrificial-beanie':'accessory-skully-black','apple-gloves':'accessory-gloves-white'};
 function loadScript(src){return new Promise((resolve,reject)=>{if(root.BTR_CORE)return resolve();const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>reject(Error('The Core catalog could not load.'));document.head.append(s);});}
 function load(){
  return loading||=(async()=>{
   const [manifest,options,pricing,sizing,catalog]=await Promise.all([
    fetch(MANIFEST,{signal:AbortSignal.timeout(15000)}).then(r=>{if(!r.ok)throw Error('The wardrobe could not load.');return r.json();}),
    import('/labkit/product-options.mjs'),import('/labkit/pricing.mjs'),import('/labkit/sizing.mjs'),import('/labkit/catalog.mjs'),loadScript('/core-collection/catalog.js')]);
   state={manifest,options,pricing,sizing,catalog,entries:entries(manifest,options)};return state;
  })().catch(e=>{loading=null;throw e;});
 }
 // One entry per purchasable record still offered for new selection; retired records never appear.
 function entries(manifest,{PRODUCT_DESIGNS,STUDIO_PRODUCTS}){
  const out=[];
  for(const d of Object.values(PRODUCT_DESIGNS)){
   if(d.available===false)continue;
   const core=d.core&&root.BTR_CORE?.find(c=>c.id===d.id),colors=core?core.colors:['black','white'];
   const assets=Object.fromEntries(colors.map(c=>[c,manifest.products[core?d.id+'~'+c:d.id]||null]));
   const any=Object.values(assets).find(Boolean);
   out.push({id:d.id,kind:'garment',name:d.name,garment:d.garment,slot:SLOT_OF_GARMENT[d.garment]||'top',category:CATEGORY[SLOT_OF_GARMENT[d.garment]||'top'],core:!!d.core,archiveShape:!!d.archiveShape,
    poster:core?core.posters?.[d.defaultColor]?.front:d.poster,assets,construction:any?.construction||null,
    wearable:!!any,href:'/product?item='+encodeURIComponent(d.id),eden:'/product.html?item='+encodeURIComponent(d.id)+'&embed=eden',
    cut:any?manifest.constructions[any.construction]?.cut:null,defaultColor:d.defaultColor});
  }
  for(const p of Object.values(STUDIO_PRODUCTS)){
   if(p.available===false)continue;
   const visual=VISUAL_ALIAS[p.id]||p.id,asset=manifest.accessories?.[visual]||null,slot=SLOT_OF_FAMILY[p.family]||null;
   if(!slot)continue;
   out.push({id:p.id,kind:'studio',name:p.name,family:p.family,slot,category:CATEGORY[slot],poster:p.poster,visual,asset,wearable:!!asset,packSize:p.packSize||null,
    href:'/product?item='+encodeURIComponent(p.id),eden:'/product.html?item='+encodeURIComponent(p.id)+'&embed=eden',
    note:p.family==='daily-apple'?'A pack of three white Hanes tees. The preview card shows the retail bag; no wearable Hanes tee asset exists yet.':null});
  }
  return out;
 }
 // A valid starting configuration for an entry, normalised by the store's own rules.
 function defaultConfig(entry,{color,size='M'}={}){
  const {pricing,options,sizing}=state;
  let raw;
  if(entry.kind==='garment'){
   const construction=entry.garment==='longsleeve'?'cut-sew':'canvas';
   raw={product:'garment',construction,labMode:construction==='cut-sew'?'cut-sew':'blank',garment:entry.garment,size,fit:construction==='cut-sew'?'regular':'blank',color:color||options.productDesignDefaultColor(options.PRODUCT_DESIGNS[entry.id]),customColor:'',artwork:'product-design',productDesign:{id:entry.id,graphic:'Red'},sourceDesign:entry.id,graphicLayout:null,uploads:[],quantity:1,picks:{front:[],back:[]},backSize:'full'};
   if(!sizing.garmentSizes(raw).includes(raw.size))raw.size=sizing.garmentSizes(raw)[1]||sizing.garmentSizes(raw)[0];
  }else{
   const p=options.STUDIO_PRODUCTS[entry.id],o={};
   if(['headband','skully'].includes(p.family)){o.color=color||'black';o.weight='thin';}
   if(p.family==='daily-apple'){o.size='M';o.color='white';}
   if(p.family==='belt')o.strapColor='#111111';
   if(p.family==='trucker'){o.style='trucker';o.colors={front:'#111111',brim:'#111111',mesh:'#111111'};o.picks=[];}
   raw={product:'studio-product',productId:entry.id,options:o,quantity:1};
  }
  const n=pricing.normalizeItem(raw,{artworkPool:[]});if(!n.ok)throw Error(n.errors.join(' '));
  return n.item;
 }
 // Validate a saved configuration with the store's rules; legacy IDs come back normalised (e.g. black apple gloves).
 function normalize(config){const n=state.pricing.normalizeItem(config,{artworkPool:root.BTR_ARTWORK_POOL||[]});return n.ok?{ok:true,config:n.item}:{ok:false,errors:n.errors};}
 const entryFor=config=>config?.product==='garment'?state.entries.find(e=>e.kind==='garment'&&e.id===(config.productDesign?.id||config.sourceDesign)):state.entries.find(e=>e.kind==='studio'&&e.id===config?.productId);
 // What the body generator needs for an outfit: the wearables (construction + this product's decoration) and materials.
 function dress(outfit){
  const wearables=[],wear={accessories:[]},ctx={};
  if(!state||!outfit?.items?.length)return {wearables,wear,ctx,missing:[]};
  const missing=[];
  const items=outfit.items.map(it=>({...it,entry:entryFor(it.config)})).filter(it=>it.entry);
  const top=items.find(it=>it.slot==='top'),outer=items.find(it=>it.slot==='outer');
  for(const it of [top,outer].filter(Boolean)){
   const e=it.entry,color=it.config.color==='custom'?'black':it.config.color,asset=e.assets?.[color]||e.assets?.[e.defaultColor]||Object.values(e.assets||{}).find(Boolean);
   if(!asset){missing.push(e);continue;}
   const c=state.manifest.constructions[asset.construction];
   const layered=!!top&&!!outer&&!!(top.entry.wearable&&outer.entry.wearable);
   // Tees, crewnecks and hoodies are cut on the body by the generator (tools/character/ara-ext/cut.ts): no fit data.
   wearables.push({ara:c.ara,id:c.ara,version:CUT});
   // Tee under hoodie: the top becomes the inner layer (held close to the body), the outer goes over it.
   if(layered&&it===outer)wear.jacket=c.ara+'@outer';else if(layered)wear.top=c.ara+'@inner';else wear.top=c.ara;
   const productKey=Object.entries(state.manifest.products).find(([,p])=>p===asset)?.[0];
   ctx[asset.construction]={product:productKey,config:it.config,asset};
   // Artwork shows when the order is "this design"; studio-chosen or custom graphics are not previewed.
   const covered=it===top&&!!outer&&outer.entry.wearable;
   if(asset.prints?.length&&it.config.artwork==='product-design'&&!covered){const owner=productKey+'-decor',prints=(asset.prints||[]).map(p=>p.flat?{...p,flat:new URL(p.flat,location.href).href}:p);
    wearables.push({ara:asset.decor.ara,id:asset.decor.ara,version:CUT+JSON.stringify(prints),on:owner,prints});wear.accessories.push(asset.decor.ara);ctx[productKey+'-decor']={product:productKey,config:it.config,asset};}
  }
  for(const it of items.filter(it=>!['top','outer'].includes(it.slot))){if(!it.entry.asset){missing.push(it.entry);continue;}const a=it.entry.asset;wearables.push({ara:a.ara,id:a.ara,fit:a.fit,version:a.version});if(a.slot==='hat')wear.hat=a.ara;else wear.accessories.push(a.ara);ctx[a.key||a.ara]={product:it.entry.id,config:it.config,asset:a};}
  return {wearables,wear,ctx,missing};
 }
 // Materials: the source GLB's own (colour, roughness, knit normal map, artwork), with the order's garment colour on
 // the fabric pieces, exactly the pieces the product page tints. Shared by every character wearing the same thing.
 const materials=new Map(),textures=new Map();
 function texture(T,url,srgb){if(!url)return null;let t=textures.get(url);if(!t){t=new T.TextureLoader().load(url,()=>root.BTRWardrobe.onTexture?.());t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.flipY=false;t.userData.shared=true;textures.set(url,t);}return t;}
 const FABRIC=/^(cloth|rib|stitch|hood|hoodhem|pouch|pocket|pouchstitch|crown)\d*$/;
 function fabricColor(config,fallback){if(!config||config.product!=='garment')return fallback;return config.color==='white'?'#eeeae0':config.color==='black'?'#151619':config.color==='custom'?(/^#[0-9a-f]{6}$/i.test(config.customColor||'')?config.customColor.toLowerCase():'#87665c'):fallback;}
 function material(T,name,ctx){
  const [owner,part]=name.split('|'),c=ctx?.[owner];if(!c)return null;
  const spec=c.asset.materials?.[part]||state?.manifest.products[c.product]?.materials?.[part];if(!spec)return null;
  const color=FABRIC.test(part)?fabricColor(c.config,spec.color):spec.color,key=[c.product,part,color].join('|');
  let m=materials.get(key);if(m)return m;
  const front=state.manifest.constructions[owner]?.frontParts?.includes(part);
  // Fabric: a soft fuzz of light at grazing angles (cotton jersey and fleece), prints and marks stay plain.
  m=FABRIC.test(part)?new T.MeshPhysicalMaterial({color,roughness:spec.roughness??.9,metalness:0,side:T.DoubleSide,sheen:.55,sheenRoughness:.75,sheenColor:new T.Color(color).lerp(new T.Color('#ffffff'),.35),specularIntensity:.25,envMapIntensity:.5})
   :new T.MeshStandardMaterial({color,roughness:spec.roughness??.9,metalness:spec.metalness??0,side:T.DoubleSide});
  m.name='Wardrobe '+c.product+' '+part;
  if(spec.map){m.map=texture(T,spec.map,true);if(spec.uvTransform){const u=spec.uvTransform;m.map=m.map.clone();m.map.offset.fromArray(u.offset);m.map.repeat.fromArray(u.scale);m.map.rotation=u.rotation;m.map.userData.shared=true;}}
  if(spec.normalMap){const n=texture(T,spec.normalMap,false).clone();n.userData.shared=true;n.repeat.set(34,34);m.normalMap=n;m.normalScale.setScalar(Math.max(.55,spec.normalScale??1));}
  if(spec.alpha==='blend'||spec.alpha==='mask'){m.alphaTest=spec.alphaCutoff??.5;m.transparent=false;}
  // Decoration sits on the cloth: nudge it forward in depth so it never flickers into it.
  if(/^decor/.test(part)){m.polygonOffset=true;m.polygonOffsetFactor=-4;m.polygonOffsetUnits=-400;}
  m.userData.shared=true;m.userData.wardrobe=true;materials.set(key,m);return m;
 }
 // Size evidence, from the store's own size guide: never "measured"; supplier-referenced for Canvas blanks.
 function sizeEvidence(config){
  if(config?.product!=='garment')return {status:'unknown',text:'No garment size applies.'};
  const guide=state.sizing.garmentSizeGuide(config);
  if(config.construction==='cut-sew')return {status:'unknown',text:'No Cut & Sew size chart is published, so the preview shows the design at its modelled fit, not this size.',guide};
  return {status:'supplier-reference',text:'Size '+config.size+' follows the Shaka Wear supplier chart for this base; the preview drapes the design at its modelled fit and does not change with size. Compare the chart for physical fit.',guide};
 }
 root.BTRWardrobe={load,ready:()=>load(),entries:()=>state?.entries||[],entryFor:c=>state&&entryFor(c),defaultConfig,normalize,dress,material,sizeEvidence,CATEGORY,
  describe:config=>state?.pricing.describeItem?.(config),price:config=>{try{return state.pricing.priceItem(config);}catch{return null;}},format:c=>state?.catalog.formatCents?.(c)??('$'+(c/100).toFixed(2)),
  sizes:config=>config?.product==='garment'?state.sizing.garmentSizes(config):[],manifest:()=>state?.manifest};
})(typeof window==='object'?window:globalThis);
