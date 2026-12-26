// Garments, belts and necklaces go by their own names again (owner's choice, 26 December 2026, after a day of collection, kind and number): "Sacred Masters Tee", "Crimson Sentinel Belt", "Crimson Sentinel Necklace". The shop, the bag and the orders read them from different files: these must agree.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
import { PRODUCT_DESIGNS, STUDIO_PRODUCTS } from '../../labkit/product-options.mjs';
const window = {}; vm.runInNewContext(['garment-catalog.js', 'core-collection/catalog.js', 'btr-belts/catalog.js'].map(f => fs.readFileSync(f, 'utf8')).join(';\n'), { window });
const chains = JSON.parse(fs.readFileSync('pendant-collection/catalog.json', 'utf8')).map(p => ['pendant-' + p.slug, p.name]);
const shown = [...window.showroomCollection.map(g => [g.slug, g.name]), ...window.BTR_CORE.map(c => [c.id, c.title]), ...window.BTR_BELTS.map(b => [b.id, b.name]), ...chains];
test('the shop and the order give a piece the same name', () => {
  for (const [id, name] of shown) assert.equal((PRODUCT_DESIGNS[id] || STUDIO_PRODUCTS[id])?.name, name, id);
});
test('no two pieces share a name', () => {
  const names = shown.map(([, name]) => name); assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});
test('a design keeps its own name whatever it is made as; a belt and its necklace share theirs', () => {
  for (const g of window.showroomCollection) if (PRODUCT_DESIGNS[g.slug]) assert.doesNotMatch(g.name, /^Archive .+ \d\d$/);
  for (const [id, name] of chains) { assert.match(name, / Necklace$/); const belt = window.BTR_BELTS.find(b => b.id === id.replace('pendant-', 'belt-')); if (belt) assert.equal(belt.name.replace(/ Belt$/, ''), name.replace(/ Necklace$/, '')); }
});

test('the bag, the order and Square call a piece by its name', async () => {
  const { describeItem, normalizeItem } = await import('../../labkit/pricing.mjs');
  const title = (id, garment, extra = {}) => { const n = normalizeItem({ product: 'garment', garment, labMode: 'blank', construction: 'canvas', size: 'M', fit: 'blank', color: 'white', artwork: 'product-design', productDesign: { id, graphic: 'original' }, quantity: 1, ...extra }); assert.ok(n.ok, JSON.stringify(n)); return describeItem(n.item).title; };
  assert.equal(title('sacred-masters-tee', 'tee'), 'Sacred Masters Tee');
  assert.equal(title('sacred-masters-tee', 'hoodie'), 'Sacred Masters Hoodie');
  assert.equal(title('core-tee', 'tee'), 'Fall Winter 27 Tee');
});
