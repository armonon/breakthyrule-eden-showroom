// The FW27 cards: every graphic they turn through is in the archive, and the owner's removals stay out.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, existsSync } from 'node:fs';
const root = new URL('../../', import.meta.url), text = p => readFileSync(new URL(p, root), 'utf8');
test('FW27 graphics exist, none twice, none that were taken out; the eye sun and the stills are there', () => {
  const ids = [.../const GRAPHICS = \[([\s\S]*?)\]\.join/.exec(text('site/featured-garments.mjs'))[1].matchAll(/'([^']*)'/g)].flatMap(m => m[1].split(' '));
  assert.ok(ids.length > 60); assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(existsSync(new URL(`images/breakthyrule/graphics/thumb/${id}.webp`, root)), id);
  for (const id of ['house-of-horus', 'nu-cross', 'cross-2', 'cross-of-avalon', 'gravity']) assert.ok(!ids.includes(id), id);
  for (const f of ['images/breakthyrule/eye-sun.webp', ...['tee', 'hoodie', 'crewneck'].map(k => `core-collection/posters/fw27-${k}.webp`)]) assert.ok(existsSync(new URL(f, root)), f);
});
