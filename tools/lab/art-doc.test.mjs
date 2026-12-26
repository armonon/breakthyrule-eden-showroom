// Layers (labkit/art-doc.mjs): old designs open as layers, simple layers order as before, bad input is dropped.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ARTWORK_POOL } from '../../labkit/artwork-pool.mjs';
import { normalizeGraphicLayout } from '../../labkit/graphic-layout.mjs';
import { artCount, artFromPicks, cleanArt, defaultText, emptyArt, MAX_LAYERS, moveArt, newLayer, picksFromArt, placeAt } from '../../labkit/art-doc.mjs';
const [a, b, c, d] = ARTWORK_POOL.map(x => x.id), pic = (id, o) => newLayer('image', { src: { archive: id }, ...o }), GARMENTS = ['tee', 'hoodie', 'crewneck', 'longsleeve', 'sweatpants', 'shorts'];
test('graphics become layers and go back to the same order', () => {
  const art = artFromPicks({ garment: 'tee', picks: { front: [a, b], back: [c] }, frontSize: 'standard', backSize: 'full' }, () => 1.4); assert.equal(artCount(art), 3);
  const back = picksFromArt(art); assert.deepEqual(new Set(back.picks.front), new Set([a, b])); assert.deepEqual(back.picks.back, [c]); assert.ok(normalizeGraphicLayout(back.graphicLayout, back.picks).ok);
  const again = artFromPicks({ garment: 'tee', ...back, frontSize: 'all', backSize: 'all' }, () => 1.4);
  for (const l of art.front) { const m = again.front.find(x => x.src.archive === l.src.archive); assert.ok(Math.abs(m.x - l.x) < .002 && Math.abs(m.y - l.y) < .002 && Math.abs(m.scale - l.scale) < .002); }
});
test('what the older order cannot say needs a print file', () => {
  const of = (...front) => picksFromArt({ ...emptyArt(), front });
  assert.ok(of(pic(a))); assert.equal(of(newLayer('text', { text: defaultText() })), null); assert.equal(of(pic(a, { effect: 'halftone' })), null); assert.equal(of(pic(a, { opacity: .5 })), null); assert.equal(of(pic(a, { flipX: true })), null); assert.equal(of(pic(a), pic(b), pic(c), pic(d)), null); assert.equal(of(pic(a), pic(a)), null); assert.equal(of(pic(a, { scale: .02 })), null);
  const hidden = of(pic(a), pic(b, { hidden: true, effect: 'ink' })); assert.deepEqual(hidden.picks.front, [a]);
});
test('a stored design is checked', () => {
  const art = cleanArt({ front: [null, 5, { type: 'image', src: { archive: '../x' } }, { type: 'text', text: { words: '  ' } }, pic(a, { x: NaN, rotation: 999 }), ...Array.from({ length: 40 }, () => pic(a))], back: 'no' });
  assert.ok(art.front.length <= MAX_LAYERS); assert.equal(art.front[0].x, .5); assert.equal(art.front[0].rotation, 180); assert.equal(new Set(art.front.map(l => l.id)).size, art.front.length);
  assert.equal(artCount(cleanArt({ front: [newLayer('image', { src: { local: 'p1' } })] })), 0); assert.equal(artCount(cleanArt({ front: [newLayer('image', { src: { local: 'p1' } })] }, { local: true })), 1);
});
test('a print keeps its place on another garment, and every garment has places for one', () => {
  for (const g of GARMENTS) for (const name of ['chest', 'small', 'full']) for (const side of ['front', 'back']) { const p = placeAt(name, g, side, 1); assert.ok([p.x, p.y, p.scale].every(Number.isFinite) && p.scale > 0, g + name); }
  const art = { ...emptyArt(), front: [pic(a, placeAt('chest', 'tee', 'front', 1))] }, there = moveArt(art, 'tee', 'hoodie'), home = moveArt(there, 'hoodie', 'tee'); assert.ok(Math.abs(home.front[0].y - art.front[0].y) < .01); assert.ok(there.front[0].scale > 0);
});
