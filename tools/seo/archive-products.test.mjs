import {captions} from '../../archive-01/captions.mjs'
import {scanRecord} from '../../site/archive-reader.mjs'
import pictures from '../../site/data/old-pictures.json' with {type:'json'}
import shelf from '../../site/data/reading/plates.json' with {type:'json'}
import test from 'node:test'
import assert from 'node:assert/strict'
import {archiveProducts} from './archive-products.mjs'
import {archiveItem,cuts,listed,palette} from '../../labkit/archive-01.mjs'
import {createCart} from '../../labkit/cart.mjs'
import {priceCart} from '../../labkit/pricing.mjs'
import {bookLink,pictureLink} from '../../site/archive-links.mjs'
import pieces from '../../archive-01/pieces.json' with {type:'json'}
import {garmentSizes} from '../../labkit/sizing.mjs'

const live=Object.values(pieces).filter(p=>listed(p.id))
test('Unique Archive 01 pages connect each cut, its exact scan and source',()=>{
  assert.equal(archiveProducts.length,169)
  assert.equal(pictureLink('carceri-0013'),null)
  assert.equal(bookLink('gri_33125010859573'),null)
  for(const cut in cuts)assert.equal(listed('carceri-0013-'+cut),false)
  for(const key of ['title','description'])assert.equal(new Set(Object.values(pieces).map(p=>p[key])).size,178)
  for(const {html,path} of archiveProducts){
    const p=pieces[path.split('/')[2]]
    assert.ok(html.includes('rel="canonical" href="https://breakthyrule.com'+path+'"'))
    assert.ok(html.includes('id="book" href="/archive?picture='+p.picture+'&amp;nosplash=1&amp;reader=1"'))
    const key=p.picture.slice(0,-5), leaf=Number(p.picture.slice(-4))
    const book=pictures.books[key]
    if(book)assert.ok(book.items.some(row=>row[0]===leaf))
    const source=shelf.plates.find(i=>i.full.endsWith('/'+p.picture+'.webp'))?.src
    const caption=book?.items.find(row=>row[0]===leaf)?.[1]||shelf.plates.find(i=>i.src===source)?.cap
    assert.ok(caption)
    assert.equal(captions[p.picture],caption)
    const volume=html.indexOf('class="volume">'+p.book.replaceAll('&','&amp;'))
    assert.ok(html.includes('class="read-volume" href="/archive?picture='+p.picture+'&amp;nosplash=1&amp;reader=1"'))
    assert.ok(html.includes('class="byline">'+p.author.replaceAll('&','&amp;')))
    assert.ok(fs.existsSync(new URL('../../archive-01/covers/'+p.original.split('/')[4]+'.jpg',import.meta.url)))
    assert.ok(volume>=0&&volume<html.indexOf('id="name">'))
    const scan=scanRecord({source,scan:book?.scan,leaf})
    assert.equal(scan.url+'/page/n'+(scan.page-1)+'/mode/1up',p.original)
    assert.ok(bookLink(p.original.split('/')[4]))
    assert.ok(archiveProducts.some(a=>a.path===pictureLink(p.picture)))
    for(const cut in cuts)assert.equal(html.includes('href="/archive-01/'+p.picture+'-'+cut+'/"'),listed(p.picture+'-'+cut))
    const meta=JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1])
    assert.equal(meta.sku,p.id)
    assert.equal(meta.description,p.description)
    assert.equal(meta.offers.length,3)
  }
})
test('Archive 01 cart survives reload, matches archive pricing in every size and rejects mismatches',()=>{
  const prices={tee:[4500,4500],hoodie:[8000,8000],zip:[null,8000],long:[5500,5500],crewneck:[6500,6500],thermal:[null,6500]}
  for(const p of live)for(const mode of ['blank','cut-sew']){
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

import {archiveFeed} from '../../netlify/edge-lib/archive-store.mjs'
import fs from 'node:fs'
test('Shopping variants match all archive cuts, sizes, images and stock',()=>{
  const slots=Object.fromEntries(Object.keys(cuts).map(c=>['cut-sew:'+(['long','thermal'].includes(c)?'longsleeve':c),{unlimited:true}]))
  const xml=archiveFeed({checkout:{available:true},slots})
  assert.ok(!xml.includes('carceri-0013'))
  for(const tag of ['id','link','structured_title','structured_description','item_group_id']){
    const values=[...xml.matchAll(new RegExp('<g:'+tag+'>(.*?)</g:'+tag+'>','g'))].map(m=>m[1])
    assert.equal(values.length,live.length*6)
    assert.equal(new Set(values).size,tag==='item_group_id'?live.length:live.length*6)
  }
  assert.equal(xml.match(/>in_stock</g).length,live.length*6)
  for(const p of live){
    assert.ok(fs.existsSync(new URL('../../archive-01/social/'+p.id+'.jpg',import.meta.url)))
    for(const size of garmentSizes(archiveItem(p.id,'cut-sew','M','oversized')))
      assert.ok(xml.includes('/archive-01/'+p.id+'/?mode=cut-sew&amp;size='+size+'</g:link>'))
  }
  assert.equal(archiveFeed({checkout:{available:false},slots}).match(/>out_of_stock</g).length,live.length*6)
})

test('Removed products cannot be ordered, and only the actual swatches are allowed',()=>{
  for(const p of Object.values(pieces)){
    const cfg=color=>archiveItem(p.id,'cut-sew','M','oversized',color)
    assert.equal(priceCart([cfg('invalid')]).ok,false)
    for(const {color} of palette(p)){
      const cart=createCart(null)
      assert.equal(cart.add(cfg(color)).ok,listed(p.id))
      if(listed(p.id))assert.ok(cart.view().lines[0].describe.spec.join(' ').includes(color))
    }
  }
})
test('Archive custom colors, fit and ink survive both cart and server validation',()=>{
 for(const fit of ['regular','slim','oversized']){
  const cfg=archiveItem('blackwell-0521-hoodie','cut-sew','M',fit,'#a3cfc4',-47,144)
  const cart=createCart(null)
  assert.ok(cart.add(cfg).ok)
  const saved=priceCart(cart.items()).items[0]
  assert.equal(saved.fit,fit)
  assert.equal(saved.unitCents,8000)
  assert.deepEqual(saved.productDesign,cfg.productDesign)
  assert.ok(cart.view().lines[0].describe.spec.join(' ').includes('-47°'))
  for(const invalid of [{hue:181},{saturation:-1},{dye:'#xxff00'},{hue:0.5}])
    assert.ok(!priceCart([{...cfg,productDesign:{...cfg.productDesign,...invalid}}]).ok)
 }
})

test('Archive product pages share store navigation, fit guide and mobile buy bar',()=>{
 for(const {html} of archiveProducts){
  for(const part of ['shared-header.js','brand-logo.css','product-studio.css','studio-process','class="buybar"','id="bar-action"','id="cloth"','name="hue"','name="saturation"','value="slim"'])assert.ok(html.includes(part),part)
  assert.ok(!html.includes('name="mode"'))
 }
})

test('Zip-ups keep their own SKU and use a small left chest print with the full pullover back',()=>{
  const zips=live.filter(p=>p.cut==='zip')
  assert.equal(zips.length,28)
  for(const zip of zips){
    const hood=pieces[zip.picture+'-hoodie']
    assert.ok(listed(hood.id))
    assert.equal(zip.front.art,hood.front.art)
    assert.deepEqual(zip.back,hood.back)
    const [left,top,right,bottom]=zip.front.box
    assert.ok(left>.5&&right-left<.19&&bottom-top<.18)
    assert.ok(zip.title.includes('Zip-Up Hoodie'))
    assert.ok(fs.existsSync(new URL('../../archive-01/stills/'+zip.id+'.webp',import.meta.url)))
  }
})
