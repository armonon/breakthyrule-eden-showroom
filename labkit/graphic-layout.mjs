// Versioned, renderer-independent graphic placements. Coordinates start at the
// top-left of the printable area; original artwork files are never changed.
export const GRAPHIC_LAYOUT_VERSION = 1;
export function defaultGraphicLayer(id,index=0,count=1,side='front') {
 const positions=count<2?[[.5,.5,1]]:count===2?[[.5,.31,.64],[.5,.78,.45]]:[[.5,.36,.7],[.23,.8,.34],[.77,.8,.34]];
 const [x,y,scale]=side==='back'?[.5,.5,1]:(positions[index]||positions[0]);
 return {id,x,y,scale,rotation:0,hue:0,saturation:100};
}
export function normalizeGraphicLayout(raw,picks){
 if(raw!=null&&(typeof raw!=='object'||Array.isArray(raw)))return {ok:false,errors:['The graphic layout is invalid.']};
 if(raw?.version!=null&&raw.version!==GRAPHIC_LAYOUT_VERSION)return {ok:false,errors:['This graphic layout version is not supported.']};
 const layout={version:GRAPHIC_LAYOUT_VERSION,front:[],back:[]};
 for(const side of ['front','back']){
  const ids=picks?.[side]||[],source=raw?.[side]??[];
  if(!Array.isArray(source)||source.length>(side==='front'?3:1))return {ok:false,errors:['Choose up to three front graphics and one back graphic.']};
  const seen=new Set();
  for(const entry of source)if(!entry||typeof entry!=='object'||!ids.includes(entry.id)||seen.has(entry.id))return {ok:false,errors:['A placement does not match the selected graphics.']};else seen.add(entry.id);
  for(const [i,id] of ids.entries()){
   const saved=source.find(e=>e.id===id),defaults=defaultGraphicLayer(id,i,ids.length,side),layer={id};
   for(const [key,min,max] of [['x',0,1],['y',0,1],['scale',.08,3],['rotation',-180,180],['hue',0,360],['saturation',0,200]]){
    const value=saved?.[key]??defaults[key];
    if(typeof value!=='number'||!Number.isFinite(value))return {ok:false,errors:['Graphic adjustments must be finite numbers.']};
    layer[key]=Math.round(Math.max(min,Math.min(max,value))*10000)/10000;
   }
   layout[side].push(layer);
  }
 }
 return {ok:true,layout};
}
export const layoutSummary=(side,layer)=>`${side==='front'?'Front':'Back'} ${layer.id}: x ${Math.round(layer.x*100)}%, y ${Math.round(layer.y*100)}%, size ${Math.round(layer.scale*100)}%, rotation ${layer.rotation}°, hue ${layer.hue}°, saturation ${layer.saturation}%`;
// The same graphic at the same place and size on the garment when its print area changes. from / to: the areas as
// { x, y, z, w } (centre, half width, half height, in the garment's own metres); ratio: the graphic's width over its
// height; back: the back is seen mirrored.
export function remapGraphicLayer(layer,from,to,ratio=1,back=false){
 const sx=back?-1:1,px=from.x+sx*(layer.x-.5)*2*from.z,py=from.y-(layer.y-.5)*2*from.w,fit=r=>Math.min(2*r.w,2*r.z/(ratio||1));
 const lim=(v,a,b)=>Math.round(Math.max(a,Math.min(b,v))*10000)/10000;
 return {...layer,x:lim(.5+sx*(px-to.x)/(2*to.z),0,1),y:lim(.5-(py-to.y)/(2*to.w),0,1),scale:lim(layer.scale*fit(from)/fit(to),.08,3)};
}

// The print areas of the Lab's blanks in the garment's own metres, [x, y, half width, half height], as measured on the
// models (frame() of site/garment-print.mjs). A pattern is made
// from these, so it comes out the same whether or not the 3D garment has been drawn; measure again when a blank's body changes.
const AREAS={
 tee:{front:{standard:[0,-.2762,.2089,.2089],edge:[0,-.3969,.2725,.3425],all:[0,-.3819,.3612,.3775]},back:{full:[0,-.3334,.2032,.254],medium:[0,-.2445,.1524,.1651],edge:[0,-.3969,.2725,.3425],all:[0,-.3819,.3612,.3775]}},
 hoodie:{front:{standard:[-.0096,-.2992,.1571,.1571],edge:[-.0096,-.3742,.305,.3028],all:[-.0096,-.3542,.48,.3928]},back:{full:[-.0096,-.4892,.1822,.2278],medium:[-.0096,-.4265,.1524,.1651],edge:[-.0096,-.4742,.305,.2028],all:[-.0096,-.3542,.48,.3928]}},
 crewneck:{front:{standard:[-.0097,-.2439,.1853,.1853],edge:[-.0097,-.3515,.3,.2868],all:[-.0097,-.3565,.476,.3518]},back:{full:[-.0097,-.3387,.2032,.254],medium:[-.0097,-.2498,.1524,.1651],edge:[-.0097,-.3515,.3,.2868],all:[-.0097,-.3565,.476,.3518]}},
 longsleeve:{front:{standard:[-.0082,-.2745,.2128,.2128],edge:[-.0082,-.3945,.2775,.3399],all:[-.0082,-.3795,.4822,.3749]},back:{full:[-.0082,-.3386,.2032,.254],medium:[-.0082,-.2497,.1524,.1651],edge:[-.0082,-.3945,.2775,.3399],all:[-.0082,-.3795,.4822,.3749]}}
};
/** The area a side's graphics were placed in, and the body panel (the front's, as a hood hides the top of the back's). */
export function layoutFrame(garment,side,size){
 const of=AREAS[garment],box=a=>a&&{x:a[0],y:a[1],z:a[2],w:a[3]},rect=box(of?.[side][size]);
 return rect?{rect,edge:box(of.front.edge)}:null;
}
// Design to Pattern: where a placed graphic lies on the flat front or back piece (millimetres, y up). bounds: the
// piece's own; drop: how far the top of the body panel lies below the top of the piece. Turning is counter-clockwise on
// a pattern, clockwise in Design.
export function layerOnPiece(layer,frame,bounds,{ratio=1,back=false,drop=50}={}){
 const {rect,edge}=frame,sx=back?-1:1,k=bounds.width/(2*edge.z),height=Math.min(2*rect.w,2*rect.z/(ratio||1))*layer.scale*k;
 const mx=sx*(rect.x-edge.x)+(layer.x-.5)*2*rect.z,my=rect.y-(layer.y-.5)*2*rect.w,low=bounds.minY+20,high=bounds.minY+bounds.height-drop;
 // A print whose middle is off this piece (a sleeve, the hood) stays on its edge, where it can be seen and moved.
 const lim=(v,a,b)=>Math.max(a,Math.min(b,v)),x=lim(bounds.minX+bounds.width/2+mx*k,bounds.minX,bounds.minX+bounds.width),y=lim(low+(my-edge.y+edge.w)/(2*edge.w)*(high-low),bounds.minY,bounds.minY+bounds.height);
 return {x:Math.round(x),y:Math.round(y),width:Math.max(1,Math.round(height*ratio)),height:Math.max(1,Math.round(height)),rotation:Math.round(-(layer.rotation||0))||0};
}
