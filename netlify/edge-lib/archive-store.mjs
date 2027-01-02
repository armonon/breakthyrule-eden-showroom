import pieces from '../../archive-01/pieces.json' with {type:'json'};
import { archiveItem,cuts,listed } from '../../labkit/archive-01.mjs';
import { garmentSizes } from '../../labkit/sizing.mjs';
import { priceItem } from '../../labkit/pricing.mjs';
import { hasAvailability } from '../../site/availability.mjs';
const origin='https://breakthyrule.com';
const esc = s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const field = (k,v)=>'<g:'+k+'>'+esc(v)+'</g:'+k+'>';
const copy = (k,v)=>'<g:structured_'+k+'>'+field('digital_source_type','trained_algorithmic_media')+field('content',v)+'</g:structured_'+k+'>';
export function archiveFeed(status) {
  if(!status?.checkout || !status.slots) throw Error('No checkout status');
  // Match the US flat rate and weekday delivery window shown at checkout and in Merchant Center.
  const shipping = '<g:shipping>'+field('country','US')+field('service','Standard')+field('price','10.00 USD')+
    field('min_handling_time','5')+field('max_handling_time','9')+
    field('min_transit_time','2')+field('max_transit_time','5')+'</g:shipping>';
  const rows=Object.values(pieces).filter(p=>listed(p.id)).flatMap(p=>{
    const cfg=archiveItem(p.id,'cut-sew','M','oversized');
    const available=status.checkout.available && hasAvailability(status.slots[cfg.construction+':'+cfg.garment]);
    const price=(priceItem(cfg).unitCents/100).toFixed(2)+' USD';
    const canonical_link=origin+'/archive-01/'+p.id+'/';
    const group='ac01-'+p.picture.split('-')[0]+'-'+p.picture.split('-').at(-1)+'-'+p.cut;
    return garmentSizes(cfg).map(size=>{
      const id=group+'-'+size;
      const fields={id,item_group_id:group,link:canonical_link+'?mode=cut-sew&size='+size,canonical_link,
        image_link:origin+'/archive-01/social/'+p.id+'.jpg',brand:'Break Thy Rule',mpn:id,
        availability:available?'in_stock':'out_of_stock',price,condition:'new',gender:'unisex',age_group:'adult',
        size,size_system:'US',color:p.color,product_type:'Clothing > Archive 01 > '+cuts[p.cut],
        google_product_category:'Apparel & Accessories > Clothing > Shirts & Tops'};
      const title=p.name+' - '+p.color+' - Cut & Sew - '+size+' | Break Thy Rule';
      const other=p.cut==='hoodie'?'front':'back';
      const detail=p[other+'Alt'].split('printed with ').at(-1);
      const description=p.description+' Source credit: '+p.author+'. '+'The '+other+' features '+detail+' Cut and sewn to order in size '+size+'.';
      return '<item>'+copy('title',title)+copy('description',description)+
        Object.entries(fields).map(([k,v])=>field(k,v)).join('')+shipping+'</item>';
    });
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0"><channel><title>Break Thy Rule Archive 01</title><link>'+origin+'/archive-01/</link><description>Archive 01 printed garments</description>\n'+rows.join('\n')+'\n</channel></rss>';
}
