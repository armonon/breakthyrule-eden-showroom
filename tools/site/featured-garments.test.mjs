// The FW27 cards: every graphic they turn through is in the archive, and the owner's removals stay out.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
import { FW27_GRAPHICS, FW27_FIRST, EYE_BACKS } from '../../labkit/fw27.mjs'; import { normalizeItem, describeItem } from '../../labkit/pricing.mjs'; import { PRODUCT_DESIGNS } from '../../labkit/product-options.mjs';
const root = new URL('../../', import.meta.url), text = p => readFileSync(new URL(p, root), 'utf8');
test('FW27 graphics exist, none twice, none that were taken out; the eye sun and the stills are there', () => {
  const ids = FW27_GRAPHICS;
  assert.ok(ids.length > 60); assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(existsSync(new URL(`images/breakthyrule/graphics/thumb/${id}.webp`, root)), id);
  for (const id of ['house-of-horus', 'nu-cross', 'cross-2', 'cross-of-avalon', 'gravity']) assert.ok(!ids.includes(id), id);
  for (const f of ['images/breakthyrule/eye-sun.webp', ...['tee', 'hoodie', 'crewneck', 'polo'].map(k => `core-collection/posters/fw27-${k}.webp`)]) assert.ok(existsSync(new URL(f, root)), f);
});

const order = (id, graphic, garment = PRODUCT_DESIGNS[id].garment) => normalizeItem({ product: 'garment', construction: 'canvas', labMode: 'blank', garment, size: 'M', fit: 'blank', color: 'black', artwork: 'product-design', productDesign: { id, graphic }, quantity: 1 });
test('an FW27 order names the graphic picked for the front and the eye sun on the back; older bags keep their words', () => {
  for (const kind of ['tee', 'hoodie', 'crewneck', 'polo']) {
    assert.ok(FW27_GRAPHICS.includes(FW27_FIRST[kind])); const picked = order('core-' + kind, 'baphomet'); assert.ok(picked.ok); assert.equal(picked.item.productDesign.graphic, 'baphomet');
    const spec = describeItem(picked.item).spec.join('\n'); assert.match(spec, /Front: .*baphomet/i); assert.match(spec, /Back: Eye sun/); assert.doesNotMatch(spec, /embroider/i);
    for (const bad of [undefined, 'gravity', '__proto__', { x: 1 }]) assert.equal(order('core-' + kind, bad).item.productDesign.graphic, FW27_FIRST[kind]);
    assert.match(describeItem(order('core-' + kind, 'Violet').item).spec.join('\n'), /Graphic color: Violet/);
  }
  assert.equal(order('jesus-star-tee', 'baphomet').item.productDesign.graphic, 'Red');
});
test('every garment remade in 3D has a back; where the original had none it is the eye sun, and the order says so', () => {
  const items = new Map(JSON.parse(text('site/data/recreations.json')).items.map(i => [i.id, i]));
  for (const i of items.values()) { assert.ok(i.back, i.id); for (const b of [i.back, i.back.dark, i.back.light]) if (b) assert.ok(existsSync(new URL('.' + b.art, root)), b.art); }
  assert.deepEqual([...EYE_BACKS].sort(), Object.values(PRODUCT_DESIGNS).filter(d => d.remade && d.available !== false && items.get(d.remade).back.eye).map(d => d.id).sort());
  assert.match(describeItem(order('gods-chariot-crop').item).spec.join('\n'), /Back: Eye sun/); assert.doesNotMatch(describeItem(order('war-witnesses-tee').item).spec.join('\n'), /Eye sun/);
});
