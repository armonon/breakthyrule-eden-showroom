import {strict as assert} from 'node:assert'
import fs from 'node:fs'
const pieces=Object.values(JSON.parse(fs.readFileSync('archive-01/pieces.json')))
const models=JSON.parse(fs.readFileSync('site/data/gallery-bodies.json'))
assert.equal(pieces.length,6)
const expected={crewneck:'crew',hoodie:'hood',thermal:'thermal'}
assert.equal(new Set(pieces.map(p=>p.picture)).size,2)
for(const p of pieces){
  assert.equal(p.body,expected[p.cut])
  assert.equal(p.id,p.picture+'-'+p.cut)
  assert.deepEqual(pieces.filter(x=>x.picture===p.picture).map(x=>x.cut).sort(),Object.keys(expected).sort())
  assert.equal(pieces.filter(x=>x.picture===p.picture).length,3)
  assert.equal(new URL(p.url).searchParams.get('picture'),p.picture)
  assert.equal(models[p.body].url,'/models/gallery/'+p.body+'.glb')
  assert.ok(fs.existsSync('.'+models[p.body].url))
  for(const side of ['front','back']){
    const {art,box}=p[side]
    assert.equal(art,'/archive-01/art/'+p.id+'-'+side+'.webp')
    assert.ok(fs.statSync('.'+art).size>500)
    assert.ok(box.every(Number.isFinite)&&box[0]<box[2]&&box[1]<box[3])
    if(p.body==='hood'){
      if(side==='back')assert.ok(box[1]>=.36)
      else assert.ok(box[3]<.53)
    }
  }
  assert.ok(fs.statSync('archive-01/stills/'+p.id+'.webp').size>1000)
}
console.log('6 pieces, 12 textures, 6 stills checked')
