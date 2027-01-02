import {records} from './archive-records.mjs'
export const cuts={tee:'Tee',long:'Long sleeve',crewneck:'Crewneck',hoodie:'Hoodie',zip:'Zip-up',thermal:'Waffle thermal'}
export function archivePiece(id){
  if(typeof id!=='string'||!Object.hasOwn(records,id))return null
  const cut=id.split('-').at(-1)
  const garment=cut==='zip'?'hoodie':['long','thermal'].includes(cut)?'longsleeve':cut
  return {...records[id],garment,core:'core-'+(cut==='long'||cut==='zip'?garment:cut),cut}
}
export function archiveItem(id,mode,size,fit,dye,hue=0,saturation=100){
  const p=archivePiece(id)
  return {product:'garment',garment:p.garment,construction:mode==='blank'?'canvas':'cut-sew',
    labMode:mode,fit:mode==='blank'?'blank':fit,size,quantity:1,
    color:['Oatmeal','Bone'].includes(p.color)?'white':'black',
    artwork:'product-design',sourceDesign:p.core,productDesign:{id:p.core,archive:id,hue,saturation,...(dye?{dye}:{})}}
}

export const prices={tee:4500,long:5500,thermal:6500,hoodie:8000,zip:8000,crewneck:6500}
const removed=new Set([
  ...Object.keys(cuts).map(cut=>'carceri-0013-'+cut),
  'wither-0276-tee','wither-0276-long','olcott-sun-lore-of-all-ages-0404-long','olcott-sun-lore-of-all-ages-0404-hoodie'])
export const listed=id=>Object.hasOwn(records,id)&&!removed.has(id)
export const availableCuts=picture=>Object.entries(cuts).filter(([cut])=>listed(picture+'-'+cut))
const pastels=[['Soft yellow','#f6e39d'],['Lilac','#cdbce3'],['Cream','#f4e8cb'],['Sage green','#b7cba5']]
const dark=[['Midnight','#212632'],['Faded black','#2f2d2c'],['Forest','#293f37'],['Plum','#462e43']]
export function palette(p){
  const light=/^(blackwell|jones|haeckel-0322|lethaby)/.test(p.id)||['Bone','Oatmeal'].includes(p.color)
  const choices=light?pastels:dark
  return [{color:p.color,cloth:p.cloth},...choices.filter(([name])=>name!==p.color).map(([color,cloth])=>({color,cloth}))]
}
export function archiveDye(id,color){
  const p=archivePiece(id)
  if(p&&typeof color==='string'&&/^#[0-9a-f]{6}$/i.test(color))return {color:color.toLowerCase(),cloth:color.toLowerCase()}
  return p&&palette({...p,id}).find(d=>d.color===(color??p.color))
}
