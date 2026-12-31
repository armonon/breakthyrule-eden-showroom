// The FW27 cards: every graphic they turn through is in the archive, and the owner's removals stay out.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
import { FW27_GRAPHICS, FW27_FIRST, FW27_KINDS, FW27_INKS, EYE_BACKS } from '../../labkit/fw27.mjs'; import { normalizeItem, describeItem, priceItem } from '../../labkit/pricing.mjs'; import { PRODUCT_DESIGNS } from '../../labkit/product-options.mjs';
const root = new URL('../../', import.meta.url), text = p => readFileSync(new URL(p, root), 'utf8');
test('FW27 graphics exist, none twice, none that were taken out; the eye sun and the stills are there', () => {
  const ids = FW27_GRAPHICS;
  assert.ok(ids.length > 60); assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(existsSync(new URL(`images/breakthyrule/graphics/thumb/${id}.webp`, root)), id);
  for (const id of ['house-of-horus', 'nu-cross', 'cross-2', 'cross-of-avalon', 'gravity']) assert.ok(!ids.includes(id), id);
  for (const f of ['images/breakthyrule/eye-sun.webp', ...Object.values(FW27_KINDS).flatMap(k => [`core-collection/posters/fw27-${k}.webp`, `core-collection/thumbs/fw27-${k}.webp`])]) assert.ok(existsSync(new URL(f, root)), f);
});

const order = (id, graphic, garment = PRODUCT_DESIGNS[id].garment, cs = PRODUCT_DESIGNS[id].only === 'cut-sew') => normalizeItem({ product: 'garment', construction: cs ? 'cut-sew' : 'canvas', labMode: cs ? 'cut-sew' : 'blank', garment, size: 'M', fit: cs ? 'regular' : 'blank', color: 'black', artwork: 'product-design', productDesign: { id, graphic }, quantity: 1 });
test('an FW27 order names the graphic picked for the front and the eye sun on the back; older bags keep their words', () => {
  for (const kind of ['tee', 'hoodie', 'crewneck', 'polo', 'thermal', 'longsleeve']) {
    assert.ok(FW27_GRAPHICS.includes(FW27_FIRST[kind])); const picked = order('core-' + kind, 'baphomet'); assert.ok(picked.ok); assert.equal(picked.item.productDesign.graphic, 'baphomet');
    const spec = describeItem(picked.item).spec.join('\n'); assert.match(spec, /Front: .*baphomet/i); assert.match(spec, /Back: Eye sun/); assert.doesNotMatch(spec, /embroider/i);
    for (const bad of [undefined, 'gravity', '__proto__', { x: 1 }]) assert.equal(order('core-' + kind, bad).item.productDesign.graphic, FW27_FIRST[kind]);
    assert.match(describeItem(order('core-' + kind, 'Violet').item).spec.join('\n'), /Graphic color: Violet/);
  }
  assert.equal(order('jesus-star-tee', 'baphomet').item.productDesign.graphic, 'Red');
});
test('FW27: the thermal is the fifth piece, a long sleeve to the price list; a front printed in one ink is kept on the order and named', () => {
  assert.deepEqual(Object.keys(FW27_KINDS), Object.keys(PRODUCT_DESIGNS).filter(id => PRODUCT_DESIGNS[id].core));
  const areas = JSON.parse(text('site/data/fw27-thumbs.json')); for (const k of Object.values(FW27_KINDS)) { assert.equal(areas[k].length, 4, k); assert.ok(FW27_GRAPHICS.includes(FW27_FIRST[k]), k); }
  assert.equal(PRODUCT_DESIGNS['core-thermal'].garment, 'longsleeve'); assert.equal(describeItem(order('core-thermal', 'lion').item).title, 'Fall Winter 27 Thermal');
  const thermal = (construction, labMode) => normalizeItem({ product: 'garment', construction, labMode, garment: 'longsleeve', size: 'M', fit: construction === 'cut-sew' ? 'regular' : 'blank', color: labMode === 'random' ? 'random' : 'black', artwork: 'product-design', productDesign: { id: 'core-thermal', graphic: 'lion' }, quantity: 1 });
  assert.ok(thermal('cut-sew', 'cut-sew').ok); assert.equal(priceItem(thermal('cut-sew', 'cut-sew').item).unitCents, 12500); assert.ok(!thermal('canvas', 'blank').ok); assert.ok(!thermal('canvas', 'random').ok);
  // The FW27 long sleeve has prices of its own; other long sleeves keep the list's.
  const long = (id, construction, labMode, artwork = 'product-design') => normalizeItem({ product: 'garment', construction, labMode, garment: 'longsleeve', size: 'M', fit: construction === 'cut-sew' ? 'regular' : 'blank', color: labMode === 'random' ? 'random' : 'black', artwork, ...(artwork === 'product-design' ? { productDesign: { id, graphic: 'lion' } } : { picks: { front: [], back: [] } }), quantity: 1 });
  for (const [c, m, cents] of [['canvas', 'random', 3500], ['canvas', 'blank', 5500], ['cut-sew', 'cut-sew', 12000]]) { const n = long('core-longsleeve', c, m); assert.ok(n.ok, m); assert.equal(priceItem(n.item).unitCents, cents, m); }
  assert.equal(priceItem(thermal('cut-sew', 'cut-sew').item).unitCents, 12500); assert.equal(describeItem(long('core-longsleeve', 'canvas', 'blank').item).title, 'Fall Winter 27 Long Sleeve');
  const ink = (id, ink) => normalizeItem({ product: 'garment', construction: 'canvas', labMode: 'blank', garment: PRODUCT_DESIGNS[id].garment, size: 'M', fit: 'blank', color: 'black', artwork: 'product-design', productDesign: { id, graphic: 'lion', ink }, quantity: 1 }).item;
  for (const key of Object.keys(FW27_INKS)) { const it = ink('core-hoodie', key); assert.equal(it.productDesign.ink, key); assert.match(describeItem(it).spec.join('\n'), new RegExp('Front printed in one color: ' + FW27_INKS[key][0])); }
  for (const bad of [undefined, '', 'teal', '__proto__', 'constructor', { a: 1 }]) { const it = ink('core-tee', bad); assert.ok(!('ink' in it.productDesign)); assert.doesNotMatch(describeItem(it).spec.join('\n'), /one color/); }
  assert.ok(!('ink' in ink('jesus-star-tee', 'red').productDesign));
});
test('every garment remade in 3D has a back; where the original had none it is the eye sun, and the order says so', () => {
  const items = new Map(JSON.parse(text('site/data/recreations.json')).items.map(i => [i.id, i]));
  for (const i of items.values()) { assert.ok(i.back, i.id); for (const b of [i.back, i.back.dark, i.back.light]) if (b) assert.ok(existsSync(new URL('.' + b.art, root)), b.art); }
  assert.deepEqual([...EYE_BACKS].sort(), Object.values(PRODUCT_DESIGNS).filter(d => d.remade && d.available !== false && items.get(d.remade).back.eye).map(d => d.id).sort());
  assert.match(describeItem(order('gods-chariot-crop').item).spec.join('\n'), /Back: Eye sun/); assert.doesNotMatch(describeItem(order('war-witnesses-tee').item).spec.join('\n'), /Eye sun/);
});
