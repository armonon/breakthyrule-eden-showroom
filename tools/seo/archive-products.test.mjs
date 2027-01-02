import test from 'node:test'
import assert from 'node:assert/strict'
import {archiveProducts} from './archive-products.mjs'
import {archiveItem,cuts} from '../../labkit/archive-01.mjs'
import {createCart} from '../../labkit/cart.mjs'
import {priceCart} from '../../labkit/pricing.mjs'
import {bookLink,pictureLink} from '../../site/archive-links.mjs'
import pieces from '../../archive-01/pieces.json' with {type:'json'}
import {garmentSizes} from '../../labkit/sizing.mjs'

test('150 unique Archive 01 pages connect each cut, its exact scan and source',()=>{
  assert.equal(archiveProducts.length,150)
  for(const key of ['title','description'])assert.equal(new Set(Object.values(pieces).map(p=>p[key])).size,150)
  for(const {html,path} of archiveProducts){
    const p=pieces[path.split('/')[2]]
    assert.ok(html.includes('rel="canonical" href="https://breakthyrule.com'+path+'"'))
    assert.ok(html.includes(p.original))
    assert.ok(bookLink(p.original.split('/')[4]))
    assert.equal(pictureLink(p.picture),'/archive-01/'+p.picture+'-hoodie/')
    for(const cut in cuts)assert.ok(html.includes('href="/archive-01/'+p.picture+'-'+cut+'/"'))
    const meta=JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1])
    assert.equal(meta.sku,p.id)
    assert.equal(meta.description,p.description)
    assert.equal(meta.offers.length,p.cut==='thermal'?1:2)
  }
})
test('Archive 01 cart survives reload, matches FW27 in every size and rejects mismatches',()=>{
  const prices={tee:[6500,9000],hoodie:[7500,18500],long:[5500,12000],crewneck:[6500,15500],thermal:[null,12500]}
  for(const p of Object.values(pieces))for(const mode of ['blank','cut-sew']){
    const cfg=archiveItem(p.id,mode,'M','regular')
    const expected=prices[p.cut][Number(mode!=='blank')]
    if(!expected){assert.ok(!priceCart([cfg]).ok);continue}
    for(const size of garmentSizes(cfg)){
      let saved
      const storage={getItem:()=>saved,setItem:(_,v)=>saved=v}
      assert.ok(createCart(storage).add({...cfg,size}).ok)
      const cart=createCart(storage),line=cart.view().lines[0]
      assert.equal(line.describe.title,p.name)
      assert.ok(line.describe.spec.join(' ').includes(p.color))
      const result=priceCart(cart.items())
      assert.equal(result.items[0].unitCents,expected)
      assert.equal(result.items[0].productDesign.archive,p.id)
    }
    cfg.productDesign.archive=p.picture+(p.cut==='tee'?'-long':'-tee')
    assert.ok(!priceCart([cfg]).ok)
  }
})
