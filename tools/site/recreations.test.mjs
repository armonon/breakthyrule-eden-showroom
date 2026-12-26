// The gallery's 3D garments: every piece has its body, its pictures and a gallery photo, and nothing is out of step.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync, statSync } from 'node:fs';
const root = new URL('../../', import.meta.url), text = p => readFileSync(new URL(p, root), 'utf8'), json = p => JSON.parse(text(p)), at = p => new URL('.' + p, root);
const { items } = json('site/data/recreations.json'), spec = json('tools/site/recreations.json').items, bodies = json('site/data/gallery-bodies.json');
test('every piece described is built, on the body it asks for', () => {
  assert.deepEqual(items.map(i => [i.id, i.body]), spec.map(i => [i.id, i.body]));
  for (const i of items) { assert.ok(bodies[i.body], `${i.id}: no body ${i.body}`); assert.match(i.cloth, /^#[0-9a-f]{6}$/); assert.ok(i.front || i.back, i.id); }
});
test('every picture and model is there, and small enough to fetch on a phone', () => {
  for (const i of items) for (const side of [i.front, i.back]) if (side) { assert.ok(existsSync(at(side.art)), side.art); const [a, b, c, d] = side.box; assert.ok(a < c && b < d && a > -.2 && c < 1.2 && b > -.2 && d < 1.2, `${i.id}: ${side.box}`); }
  for (const b of Object.values(bodies)) for (const f of [b.url, b.sewing]) { assert.ok(existsSync(at(f)), f); assert.ok(statSync(at(f)).size < 500e3, f); }
  for (const f of ['/models/gallery/weave.webp', '/models/gallery/crease.webp']) assert.ok(existsSync(at(f)), f);
});
test('gallery photos lead to pieces that exist', () => {
  const window = {}; new Function('window', text('site/gallery-remade.js'))(window); const ids = new Map(items.map(i => [i.id, i]));
  for (const [photo, piece] of Object.entries(window.btrRemade)) { const [id, side] = piece.split(':'); assert.ok(ids.has(id), `${photo}: ${piece}`); assert.ok(!side || side === 'back', piece); /* a photo of a plain back opens on the back too */ }
  for (const i of items) for (const p of i.photos) assert.ok(window.btrRemade[p]?.startsWith(i.id), p);
});
test('the shop wears them: every garment that names a piece has it, and only the listed ones go without', () => {
  const window = {}; new Function('window', text('garment-catalog.js'))(window); const ids = new Set(items.map(i => i.id)), without = [];
  for (const g of window.showroomCollection) { if (g.remade) assert.ok(ids.has(g.remade), `${g.slug}: ${g.remade}`); else without.push(g.slug); }
  // Accessories and masks are not garments of ours to remake; the second GOD Loves YOU!!! tee left the shop.
  assert.deepEqual(without, ['sacrificial-beanie', 'apple-gloves', 'lion-mask', 'jesus-rules-america-mask', 'mask-pair']);
});
test('the cloth follows the colour picked in the shop', async () => {
  const { clothFor } = await import(new URL('site/recreations.mjs', root)), of = id => items.find(i => i.id === id);
  assert.equal(clothFor(of('war-collage-tee'), 'white'), of('war-collage-tee').cloth); assert.equal(clothFor(of('warlord-longsleeve'), 'black'), of('warlord-longsleeve').cloth);
  assert.equal(clothFor(of('illuminati-crewneck'), 'white'), '#eeeae0'); assert.equal(clothFor(of('war-collage-tee'), 'black'), '#151619');
  assert.equal(clothFor(of('war-collage-tee'), 'custom', '#336699'), '#336699'); assert.equal(clothFor(of('war-collage-tee'), 'custom', 'url(x)'), of('war-collage-tee').cloth);
});

test('prints can be read on every cloth: white is laid under them on dark cloth, never on the photographed one', async () => {
  const { printFor } = await import('../../site/recreations.mjs'); const window = {}; new Function('window', text('garment-catalog.js'))(window); const shop = new Set(window.showroomCollection.map(g => g.remade).filter(Boolean));
  for (const i of items) for (const side of ['front', 'back']) { const print = i[side]; if (!print) { assert.equal(printFor(i, side, '#151619'), null); continue; }
    assert.equal(printFor(i, side, i.cloth), print, i.id); assert.equal(printFor(i, side, '#eeeae0'), i.cloth !== '#eeeae0' && print.light || print, i.id);
    if (print.dark) { assert.ok(existsSync(at(print.dark.art)), print.dark.art); assert.equal(printFor(i, side, '#151619'), print.dark, i.id); }
    else if (shop.has(i.id) && !print.eye) assert.ok([1, 3, 5].every(n => parseInt(i.cloth.slice(n, n + 2), 16) < 90), `${i.id} ${side}: no print for dark cloth`); }
});
test('the wall shows every piece in 3D once, by its own still', () => {
  const wall = json('site/data/garment-wall.json').items, pieces = wall.map(i => i.piece).filter(Boolean);
  assert.deepEqual([...pieces].sort(), items.map(i => i.id).filter(id => id !== 'cave-painting-tee').sort()); // taken off the wall at the owner's request
  for (const i of wall) if (i.piece) { const f = at(i.still.split('?')[0]); assert.ok(existsSync(f), i.still); assert.ok(statSync(f).size < 120e3, i.still); }
});
test('the Garment Lab wears the same pieces as the shop, on bodies that have a still to stand in', async () => {
  const window = {}; new Function('window', text('garment-catalog.js'))(window); const shop = new Map(window.showroomCollection.map(g => [g.slug, g.remade]));
  const { PRODUCT_DESIGNS } = await import('../../labkit/product-options.mjs');
  for (const [id, design] of Object.entries(PRODUCT_DESIGNS)) if (shop.has(id)) assert.equal(design.remade, shop.get(id), id);
  const list = /const BODIES = \{([^}]*)\}/.exec(text('site/lab.js'))[1], names = [...list.matchAll(/: '([^']+)'/g)].map(m => m[1]); assert.equal(names.length, 4);
  for (const n of names) { assert.ok(bodies[n], n); assert.ok(existsSync(at(`/models/gallery/still-${n}.webp`)), n); }
});
