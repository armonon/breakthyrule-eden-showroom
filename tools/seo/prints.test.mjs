import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {catalog, prints, shapes} from '../../site/fw27-prints.mjs';
import {FW27_GRAPHICS,FW27_KINDS} from '../../labkit/fw27.mjs';
import {normalizeItem,priceItem} from '../../labkit/pricing.mjs';
import {ARTWORK_POOL} from '../../labkit/artwork-pool.mjs';
import {rewrite} from '../../netlify/edge-functions/product-meta.js';
import {offer,feed,origin} from '../../netlify/edge-lib/fw27-store.mjs';
const html=fs.readFileSync(new URL('../../product.html',import.meta.url),'utf8');
test('each active artwork has six distinct product pages with matching first paint and schema',()=>{
  assert.deepEqual(Object.keys(prints).sort(),[...FW27_GRAPHICS].sort());
  assert.deepEqual(Object.keys(shapes).sort(),Object.values(FW27_KINDS).sort());
  const rows=catalog();
  for(const field of ['image','name','path','description','sku','copy'])assert.equal(new Set(rows.map(p=>p[field])).size,432,field);
  for(const p of rows){
    const out=rewrite(html,p.item,p.art);
    assert.equal(out.match(/rel="canonical"/g)?.length,1);
    assert.ok(!out.includes("l.rel='canonical'"));
    assert.ok(out.includes('href="'+origin+p.path.replace('&','&amp;')+'"'));
    assert.ok(out.includes('src="'+p.image+'"'));
    assert.ok(fs.existsSync(new URL('../..'+p.image,import.meta.url)));
    const ld=JSON.parse(/ld\+json">(.*?)<\/script>/.exec(out)[1]);
    assert.equal(ld.name,p.name);assert.equal(ld.url,origin+p.path);assert.equal(ld.image[0],origin+p.image);
    assert.equal(ld.offers.price,offer(p).price);
  }
  assert.equal(rewrite(html,'core-tee','<bad>'),rewrite(html,'core-tee'));
});
test('Shopping variants normalize to the selected artwork, price and size at checkout',()=>{
  const xml=feed({checkout:{available:false},slots:{}});
  assert.equal(xml.match(/<item>/g).length,2592);
  assert.equal(xml.split('<g:shipping><g:country>US</g:country><g:service>Standard</g:service><g:price>10.00 USD</g:price><g:min_handling_time>5</g:min_handling_time><g:max_handling_time>9</g:max_handling_time><g:min_transit_time>2</g:min_transit_time><g:max_transit_time>5</g:max_transit_time></g:shipping>').length-1,2592);
  assert.ok(!xml.includes('>in_stock<'));
  for(const p of catalog()){
    const {price,sizes,slot}=offer(p,'cut-sew');
    for(const size of sizes){
      const n=normalizeItem({product:'garment',garment:slot.split(':')[1],construction:'cut-sew',labMode:'cut-sew',color:p.color,artwork:'product-design',productDesign:{id:p.item,graphic:p.art},sourceDesign:p.item,size,fit:'regular',quantity:1},{artworkPool:ARTWORK_POOL});
      assert.ok(n.ok,p.sku+size);assert.equal(n.item.productDesign.graphic,p.art);
      assert.equal(priceItem(n.item).unitCents,price*100);
      const ld=JSON.parse(/ld\+json">(.*?)<\/script>/.exec(rewrite(html,p.item,p.art,size,'cut-sew'))[1]);
      assert.equal(ld.size,size);assert.equal(ld.offers.price,price);
      assert.equal(ld.offers.url,origin+p.path+'&mode=cut-sew&size='+size+'&color='+p.color);
    }
  }
});

test('Spiritual Athlete starts on white for the crewneck only', () => {
  const items = catalog().filter(p => p.art === 'spiritual-athlete');
  assert.equal(items.length, 6);
  for (const p of items) assert.equal(p.color, p.kind === 'crewneck' ? 'white' : prints[p.art][2]);
});
