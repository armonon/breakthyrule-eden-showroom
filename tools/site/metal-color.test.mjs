import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextFinish, rotateFinish, finishOf, tintPreview, tintMetal, METAL_COLORS, METAL_COLOR_ADD_CENTS } from '../../site/metal-color.mjs';
import { STUDIO_PRODUCTS, normalizeStudioProduct, priceStudioProduct } from '../../labkit/product-options.mjs';

test('a new turn changes both finishes even with a constant random source', () => {
  let previous, older;
  for (let i=0;i<100;i++) {
    const next=nextFinish(true,previous,older,()=>0);
    for(const past of [previous,older]) {
      assert.notEqual(next.metal,past?.metal);
      assert.notEqual(next.strapColor,past?.strapColor);
    }
    older=previous;previous=next;
  }
});

test('all active necklaces and belts keep their preview options and price', () => {
  for(const p of Object.values(STUDIO_PRODUCTS)) {
    if(p.available===false||!['necklace','belt'].includes(p.family))continue;
    const first=finishOf(p.id),finish=rotateFinish(p.id,first);
    assert.equal(finishOf(p.id),finish);
    assert.notEqual(finish.metal,first.metal);
    if(p.family==='belt'){
      assert.notEqual(finish.strapColor,first.strapColor);
      const png=readFileSync(new URL('../../btr-belts/colors/'+p.id+'.png',import.meta.url));
      assert.equal(png.toString('ascii',1,4),'PNG');
    }else assert.equal(finish.strapColor,undefined);
    for(const metal of Object.keys(METAL_COLORS)){
      const result=normalizeStudioProduct({productId:p.id,options:{...finish,metal}});
      assert.ok(result.ok,p.id);
      assert.equal(result.item.options.metal,metal);
      assert.equal(result.item.options.strapColor,finish.strapColor);
      assert.equal(priceStudioProduct(result.item).unitCents,p.priceCents+(metal==='silver'?0:METAL_COLOR_ADD_CENTS));
    }
  }
});

test('cached materials return to original silver without resetting a custom strap',()=>{
  const mesh=name=>({name,isMesh:true,material:{userData:{},color:{value:'#cccccc',clone(){return {...this}},set(v){this.value=v},copy(v){this.value=v.value}}}});
  const parts=['chain','pendant','BTR_Buckle_Frame','BTR_Strap'].map(mesh);
  const root={traverse:fn=>parts.forEach(fn)};
  for(const metal of ['red','green','blue']){
    tintPreview(root,{metal,strapColor:'#123abc'});
    for(const part of parts.slice(0,3))assert.equal(part.material.color.value,METAL_COLORS[metal].hex);
  }
  tintMetal(null,root,'silver',['BTR_Strap']);
  for(const part of parts.slice(0,3))assert.equal(part.material.color.value,'#cccccc');
  assert.equal(parts[3].material.color.value,'#123abc');
});

test('plastic necklaces include the custom color and keep their sterling chain at $120',async()=>{
  const {describeStudioProduct}=await import('../../labkit/product-options.mjs');
  const {createCart}=await import('../../labkit/cart.mjs');
  const cart=createCart(null);
  const raw={product:'studio-product',quantity:2,unitCents:1,options:{material:'plastic',metal:'blue',pendantColor:'#33Aa88',chain:'other'}};
  for(const p of Object.values(STUDIO_PRODUCTS).filter(p=>p.family==='necklace'&&p.available!==false)){
    const result=normalizeStudioProduct({...raw,productId:p.id});
    assert.equal(result.ok,true);
    const {item}=result;
    assert.equal(item.options.metal,'silver');
    assert.equal(item.options.pendantColor,'#33aa88');
    assert.match(item.options.chain,/sterling silver/);
    assert.match(describeStudioProduct(item).spec.join(' '),/Plastic · #33aa88/);
    assert.equal(priceStudioProduct(item).totalCents,24000);
    assert.equal(normalizeStudioProduct({...item,options:{material:'plastic',pendantColor:'#xyz'}}).ok,false);
    assert.equal(normalizeStudioProduct({...item,options:{material:'unknown'}}).ok,false);
    assert.equal(cart.add(item).ok,true);
  }
  assert.equal(normalizeStudioProduct({...raw,productId:'belt-orange',options:{...raw.options,strapColor:'#ffffff'}}).ok,false);
});
