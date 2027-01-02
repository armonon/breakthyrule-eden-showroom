import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import sharp from 'sharp'
const pieces=Object.values(JSON.parse(fs.readFileSync('archive-01/pieces.json')))
const models=JSON.parse(fs.readFileSync('site/data/gallery-bodies.json'))
const cuts={crewneck:'crew',hoodie:'hood-up',zip:'hood-up',thermal:'thermal',tee:'tee',long:'long-open'}
assert.equal(pieces.length,178)
assert.equal(new Set(pieces.map(p=>p.picture)).size,30)
for(const field of ['name','title','id','description'])assert.equal(new Set(pieces.map(p=>p[field])).size,178,field)
const checked=new Map()
for(const p of pieces){
  assert.equal(p.body,cuts[p.cut])
  assert.equal(p.id,p.picture+'-'+p.cut)
  assert.deepEqual(pieces.filter(x=>x.picture===p.picture).map(x=>x.cut).sort(),Object.keys(cuts).filter(k=>k!=='zip'||!['carceri-0013','olcott-sun-lore-of-all-ages-0404'].includes(p.picture)).sort())
  const link=new URL(p.url)
  assert.equal(link.origin,'https://breakthyrule.com')
  assert.equal(link.pathname,'/archive')
  assert.equal(link.searchParams.get('picture'),p.picture)
  const body=models[p.body]
  assert.equal(body.url,'/models/gallery/'+p.body+'.glb')
  for(const asset of [body.url,body.sewing])assert.ok(fs.existsSync('.'+asset))
  for(const side of ['front','back']){
    const {art,box}=p[side]
    const src=p.cut==='zip'?p.picture+'-hoodie':['tee','long'].includes(p.cut)?p.picture+'-crewneck':p.id
    assert.equal(art,'/archive-01/art/'+src+'-'+side+'.webp')
    if(!checked.has(art))checked.set(art,await sharp('.'+art).metadata())
    const {width,height,hasAlpha}=checked.get(art)
    // Two rectangular ornament panels fill the supplied RGB crop edge to edge.
    const solid=['jones-0136-crewneck-back.webp','jones-0136-hoodie-front.webp']
    assert.equal(hasAlpha,!solid.includes(art.split('/').pop()),art)
    const [l,t,r,b]=box
    assert.ok(box.every(Number.isFinite)&&l<r&&t<b&&t>=0&&b<=1.001)
    const banded=['jones-0136-thermal','jones-0202-thermal','jones-0214-thermal'].includes(p.id)
    assert.equal(r-l>2,banded,p.id+' '+side)
    assert.ok(Math.abs((l+r)/2-(p.cut==='zip'&&side==='front'?.70:.5))<1e-6,p.id)
    assert.ok(Math.abs(((r-l)*body.w/((b-t)*body.h))/(width/height)-1)<.001,art)
    if(p.body==='hood-up'){
      if(side==='back'){
        assert.ok(Math.abs((t+b)/2-.483)<.00001,p.id)
        assert.ok(b<=.881&&t>=.085&&r-l<=.841)
        assert.ok(r-l>.836||b-t>.79)
      }else assert.ok(b<=.52)
    }
  }
  assert.ok(fs.statSync('archive-01/stills/'+p.id+'.webp').size>1000)
}
assert.equal(checked.size,180)
console.log('178 IDs, 356 proportional placements, 58 centered hood-up backs, 180 distinct textures')
