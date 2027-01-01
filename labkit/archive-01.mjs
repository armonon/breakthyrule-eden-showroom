import {records} from './archive-records.mjs'
export const cuts={tee:'Tee',long:'Long sleeve',crewneck:'Crewneck',hoodie:'Hoodie',thermal:'Waffle thermal'}
export function archivePiece(id){
  if(typeof id!=='string'||!Object.hasOwn(records,id))return null
  const cut=id.split('-').at(-1)
  const garment=['long','thermal'].includes(cut)?'longsleeve':cut
  return {...records[id],garment,core:'core-'+(cut==='long'?garment:cut),cut}
}
export function archiveItem(id,mode,size,fit){
  const p=archivePiece(id)
  return {product:'garment',garment:p.garment,construction:mode==='blank'?'canvas':'cut-sew',
    labMode:mode,fit:mode==='blank'?'blank':fit,size,quantity:1,
    color:['Oatmeal','Bone'].includes(p.color)?'white':'black',
    artwork:'product-design',sourceDesign:p.core,productDesign:{id:p.core,archive:id}}
}
