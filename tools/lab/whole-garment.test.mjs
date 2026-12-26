// The whole-garment print area: the order rules keep it only with placed graphics, and a graphic keeps its place on
// the cloth when the area changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeItem } from '../../labkit/pricing.mjs';
import { remapGraphicLayer } from '../../labkit/graphic-layout.mjs';
import { ARTWORK_POOL } from '../../labkit/artwork-pool.mjs';

const id = ARTWORK_POOL[0].id, layer = { id, x: .5, y: .5, scale: 1, rotation: 0, hue: 0, saturation: 100 };
const base = { product: 'garment', construction: 'canvas', garment: 'tee', size: 'M', fit: 'blank', color: 'black', artwork: 'pick', quantity: 1 };

test('whole garment is kept with placed graphics, on tops and on trousers', () => {
  for (const garment of ['tee', 'sweatpants']) {
    const r = normalizeItem({ ...base, garment, picks: { front: [id], back: [id] }, graphicLayout: { version: 1, front: [layer], back: [layer] }, frontSize: 'all', backSize: 'all' }, { artworkPool: ARTWORK_POOL.map(a => a.id) });
    assert.equal(r.ok, true, JSON.stringify(r.errors)); assert.equal(r.item.frontSize, 'all'); assert.equal(r.item.backSize, 'all');
  }
});
test('without a layout it falls back to the usual areas', () => {
  const r = normalizeItem({ ...base, picks: { front: [id], back: [id] }, frontSize: 'all', backSize: 'all' }, { artworkPool: ARTWORK_POOL.map(a => a.id) });
  assert.equal(r.ok, true); assert.equal(r.item.frontSize, undefined); assert.equal(r.item.backSize, 'full');
});
test('a graphic keeps its place and size when the area changes', () => {
  const chest = { x: 0, y: .2, z: .2, w: .2 }, whole = { x: 0, y: 0, z: .5, w: .4 };
  const out = remapGraphicLayer({ ...layer, x: .75, y: .25 }, chest, whole, 1);
  assert.deepEqual([out.x, out.y, out.scale], [.6, .125, .5]); // 10 cm right of the middle, 30 cm up, 40 cm tall
  const home = remapGraphicLayer(out, whole, chest, 1);
  assert.deepEqual([home.x, home.y, home.scale], [.75, .25, 1]);
  const off = { ...chest, x: .1 };
  assert.equal(remapGraphicLayer({ ...layer, x: .75 }, off, whole, 1).x, .7);
  assert.equal(remapGraphicLayer({ ...layer, x: .75 }, off, whole, 1, true).x, .5); // the back is seen mirrored
});
