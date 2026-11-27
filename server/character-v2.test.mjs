// Version-2 (ara3d) characters: bounded validation, store-validated outfits, migration-safe revisions and the
// physics envelope the shared simulation uses. Version-1 records keep working unchanged.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {normalizeCharacter,characterRevision,physicalAppearance} from './character.mjs';
const schema=JSON.parse(fs.readFileSync(new URL('../character-schema-v2.json',import.meta.url),'utf8'));
const hoodie={product:'garment',construction:'canvas',labMode:'blank',garment:'hoodie',size:'M',fit:'blank',color:'white',artwork:'product-design',productDesign:{id:'jesus-health-insurance-hoodie',graphic:'Red'},sourceDesign:'jesus-health-insurance-hoodie',quantity:1,picks:{front:[],back:[]},backSize:'full'};
const base=()=>({version:2,family:'ara3d',id:'chr_abcdef1234',name:'Ezra',generator:{...schema.generator},rig:schema.rig,appearance:{sex:1,height:.6,shoulders:.3,jawWidth:.2},outfit:{items:[{slot:'outer',config:hoodie}]},metrics:{heightCm:181.2},visibility:'public',savedAt:'2026-11-26T22:00:00.000Z',likeness:null,legacy:null});
test('a valid v2 character round-trips with every appearance key resolved',()=>{
 const c=normalizeCharacter(base());
 assert.equal(c.version,2);assert.equal(Object.keys(c.appearance).length,Object.keys(schema.numbers).length+Object.keys(schema.choices).length+Object.keys(schema.colors).length);
 assert.equal(c.appearance.shoulders,.3);assert.equal(c.outfit.items[0].config.size,'M');
 assert.deepEqual(normalizeCharacter(c),c,'normalising is idempotent');
 assert.equal(characterRevision(c),characterRevision(base()),'revision is stable across equivalent records');
});
test('unknown keys, out-of-range values and other generators are refused',()=>{
 assert.throws(()=>normalizeCharacter({...base(),extra:1}));
 assert.throws(()=>normalizeCharacter({...base(),appearance:{sex:1,mystery:1}}));
 assert.throws(()=>normalizeCharacter({...base(),appearance:{height:.9}}));
 assert.throws(()=>normalizeCharacter({...base(),generator:{...schema.generator,commit:'deadbeef'}}));
 assert.throws(()=>normalizeCharacter({...base(),metrics:{heightCm:400}}));
 assert.throws(()=>normalizeCharacter({...base(),id:'../../etc'}));
});
test('outfits use the store rules: retired designs and invalid sizes are refused, uploads never kept',()=>{
 assert.throws(()=>normalizeCharacter({...base(),outfit:{items:[{slot:'top',config:{...hoodie,garment:'tee',productDesign:{id:'god-loves-you-tee',graphic:'Red'},sourceDesign:'god-loves-you-tee'}}]}}),/no longer|not valid|available/i);
 assert.throws(()=>normalizeCharacter({...base(),outfit:{items:[{slot:'outer',config:{...hoodie,size:'XS'}}]}}));
 assert.throws(()=>normalizeCharacter({...base(),outfit:{items:[{slot:'outer',config:hoodie},{slot:'outer',config:hoodie}]}}),/not valid/);
 const kept=normalizeCharacter({...base(),outfit:{items:[{slot:'outer',config:{...hoodie,uploads:[{id:'private-photo'}]}}]}});
 assert.equal(JSON.stringify(kept).includes('private-photo'),false);
 // A legacy black-gloves order normalises to the available white gloves, as checkout does.
 const g=normalizeCharacter({...base(),outfit:{items:[{slot:'hands',config:{product:'studio-product',productId:'accessory-apple-gloves-black',options:{},quantity:1}}]}});
 assert.equal(g.outfit.items[0].config.productId,'accessory-gloves-white');
});
test('records stay small and v1 characters are unchanged',()=>{
 assert.ok(JSON.stringify(normalizeCharacter(base())).length<schema.maxBytes);
 const v1={version:1,height:180,weight:80};assert.equal(normalizeCharacter(v1).height,180);
 const converted=normalizeCharacter({...base(),legacy:v1});assert.equal(converted.legacy.height,180,'the previous appearance is preserved on conversion');
});
test('physics keeps the existing rig envelope for v2 bodies',()=>{
 for(const a of [{height:.15,weight:0,muscle:0,shoulders:-1,waist:-1,hips:-1,legLength:-1},{height:.66,weight:1,muscle:1,shoulders:1,waist:1,belly:1,hips:1,legLength:1}]){
  const p=physicalAppearance({...base(),appearance:a,metrics:{heightCm:a.height?212:142}});
  assert.equal(p.version,1);assert.ok(p.height>=145&&p.height<=210);assert.ok(p.weight>=45&&p.weight<=140);
 }
});
