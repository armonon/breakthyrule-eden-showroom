'use strict';
// Prepare newly decoded display models before revealing them in the world.
// Geometry is untouched; product inspection uses its own full-resolution load.
(function(root){
 // Shrink a freshly decoded model's images to display size. `detailSize` (optional) caps the maps that only add
 // surface detail (normal, roughness, metalness, AO, bump) harder than colour maps; phones use it to keep
 // Beyond Eden's landmarks within their memory budget. Returns the set of textures it looked at.
 root.shrinkModelTextures=function(model,{maxTextureSize=1024,detailSize=maxTextureSize}={}){
  const sources=new Map(),textures=new Set(),DETAIL=/^(normalMap|roughnessMap|metalnessMap|aoMap|bumpMap|displacementMap|clearcoatNormalMap)$/;
  model.traverse(o=>{for(const material of [].concat(o.material||[]))for(const [slot,value] of Object.entries(material))if(value?.isTexture&&!value.isCompressedTexture&&!value.isDataTexture&&!value.isRenderTargetTexture){textures.add(value);const image=value.image;if(!image)continue;let entry=sources.get(image);if(!entry)sources.set(image,entry={maps:[],max:0});entry.maps.push(value);entry.max=Math.max(entry.max,DETAIL.test(slot)?detailSize:maxTextureSize);}});
  for(const [image,{maps,max}]of sources){
   const w=image.width||image.naturalWidth,h=image.height||image.naturalHeight,k=max/Math.max(w,h);
   if(!(k<1)||!root.document?.createElement)continue;
   try{
    // A canvas can be uploaded directly by WebGL. createImageBitmap(canvas)
    // forces an expensive pixel readback on some integrated GPUs.
    const canvas=root.document.createElement('canvas');canvas.width=Math.max(1,Math.round(w*k));canvas.height=Math.max(1,Math.round(h*k));
    const context=canvas.getContext('2d');if(!context)continue;
    context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';context.drawImage(image,0,0,canvas.width,canvas.height);
    for(const map of maps){map.dispose();map.image=canvas;map.needsUpdate=true;}
    // This display model owns its decoded images; inspection loads separately.
    // Release the original full-size bitmap once every map points at the canvas.
    image.close?.();
   }catch{/* Keep the original texture if a device cannot resize it. */}
  }
  return textures;
 };
 // toneMapping: compile for that grade (a model shown inside a pocket world, which has its own) instead of the current one.
 root.prepareWorldModel=async function(T,model,{renderer,camera,scene,maxTextureSize=1024,toneMapping=null}={}){
  const textures=root.shrinkModelTextures(model,{maxTextureSize});
  // Serialize uploads and yield between them, rather than attaching several
  // garments and paying every upload during one visible render.
  for(const texture of textures){await new Promise(r=>setTimeout(r,0));renderer.initTexture?.(texture);}
  if(renderer.compileAsync){const was=renderer.toneMapping;if(toneMapping!=null)renderer.toneMapping=toneMapping;let job;try{job=renderer.compileAsync(model,camera,scene);}finally{renderer.toneMapping=was;}await job;}
  return model;
 };
})(window);
