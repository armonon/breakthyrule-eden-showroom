import { catalog } from '../../site/fw27-prints.mjs';
import { PRODUCT_DESIGNS } from '../../labkit/product-options.mjs';
import { garmentSizes } from '../../labkit/sizing.mjs';
import { priceItem } from '../../labkit/pricing.mjs';
import { hasAvailability } from '../../site/availability.mjs';
export const origin = 'https://breakthyrule.com';
export function offer(p, mode) {
  const design = PRODUCT_DESIGNS[p.item], cut = mode === 'cut-sew' || design.only === 'cut-sew';
  const config = {product:'garment',construction:cut?'cut-sew':'canvas',labMode:cut?'cut-sew':'blank',
    garment:design.garment,color:p.color,artwork:'product-design',productDesign:{id:p.item,graphic:p.art},sourceDesign:p.item,quantity:1};
  return {price:priceItem(config).unitCents/100,sizes:garmentSizes(config),slot:config.construction+':'+config.garment};
}
const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const field = (k,v)=>'<g:'+k+'>'+esc(v)+'</g:'+k+'>';
const copy = (k,v)=>'<g:structured_'+k+'>'+field('digital_source_type','trained_algorithmic_media')+field('content',v)+'</g:structured_'+k+'>';
export function feed(status) {
  if(!status?.checkout || !status.slots) throw Error('No checkout status');
  // Match the US flat rate and weekday delivery window shown at checkout and in Merchant Center.
  const shipping = '<g:shipping>'+field('country','US')+field('service','Standard')+field('price','10.00 USD')+
    field('min_handling_time','5')+field('max_handling_time','9')+
    field('min_transit_time','2')+field('max_transit_time','5')+'</g:shipping>';
  const rows = catalog().flatMap(p=>{
    // Canvas can be vintage. Only custom-built, new garments are listed on Google.
    const {price,sizes,slot}=offer(p,'cut-sew');
    const available=status.checkout.available && hasAvailability(status.slots[slot]);
    return sizes.map(size=>{
      const fields = {id:p.sku+'-'+size,item_group_id:p.sku,link:origin+p.path+'&mode=cut-sew&size='+size+'&color='+p.color,
        canonical_link:origin+p.path,image_link:origin+p.image,brand:'Break Thy Rule',mpn:p.sku+'-'+size,
        availability:available?'in_stock':'out_of_stock',price:price.toFixed(2)+' USD',condition:'new',
        gender:'unisex',age_group:'adult',size,size_system:'US',color:p.color,product_type:'Clothing > '+p.style,
        google_product_category:'Apparel & Accessories > Clothing > Shirts & Tops'};
      return '<item>'+copy('title',p.name+' - Cut & Sew - '+p.color+' - '+size)+copy('description',p.copy+' Cut and sewn to order.')+
        Object.entries(fields).map(([k,v])=>field(k,v)).join('')+shipping+'</item>';
    });
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0"><channel><title>Break Thy Rule FW27</title><link>'+origin+'/</link><description>FW27 printed garments</description>\n'+rows.join('\n')+'\n</channel></rss>';
}
