// The sample room's side of a pattern (site/lab-techpack.mjs): graded spec with tolerances, stitches, sewing order.
// Run: node --test tools/lab/techpack.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../../site/lab-blocks.mjs';
import * as T from '../../site/lab-techpack.mjs';

test('the spec has every size, a code and tolerance on every row, and a grade between sizes', () => {
  const s = T.specFor(B.draftBlock('tshirt', { size: 'M' }), B);
  assert.deepEqual(s.sizes, ['XS', 'S', 'M', 'L', 'XL', 'XXL']);
  const chest = s.rows.find(r => r.key === 'chest');
  assert.equal(chest.code, 'A'); assert.equal(chest.tol, 10); assert.equal(chest.steps.length, 5);
  assert.ok(s.sizes.every((z, i) => !i || chest.values[z] > chest.values[s.sizes[i - 1]]), 'chest grows with size');
  const csv = T.specCsv(s, 'Tee'); assert.match(csv, /^Style: Tee\nPOM,Measurement/); assert.match(csv, /\nA,½ Chest,"flat, at the underarm",1\.0,/);
});

test('knits are sewn with stretch stitches, wovens with a lockstitch and a finished edge', () => {
  const tee = B.draftBlock('tshirt', { size: 'M' }), cargo = B.draftBlock('cargo', { size: 'M' });
  const side = p => p.seams.find(s => /side|outseam/.test(s.name));
  assert.equal(T.stitchFor(tee, side(tee)).code, '514'); assert.equal(T.stitchFor(cargo, side(cargo)).code, '301+504');
  assert.equal(T.stitchFor(tee, { ...side(tee), stitch: '516' }).code, '516', 'a seam\'s own stitch wins');
  assert.equal(T.seamKind(tee, tee.seams.find(s => /underarm/.test(s.name))), 'seam', 'a sleeve\'s own underarm is a seam, not a dart');
});

test('the sewing order: pockets first, shoulders before the neck, sleeves before the sides, hems last', () => {
  const titles = p => T.sewingOrder(p).map(s => s.title), hoodie = titles(B.draftBlock('hoodie', { size: 'M' }));
  const at = t => hoodie.indexOf(t);
  assert.equal(hoodie[0], 'Pockets and flaps');
  assert.ok(at('Shoulders') < at('Neckline') && at('Sleeves (set in flat)') < at('Side seams') && at('Side seams') < at('Cuffs'));
  assert.equal(hoodie.at(-1), 'Finish');
  const cargo = titles(B.draftBlock('cargo', { size: 'M' }));
  assert.ok(cargo.indexOf('Outseams') < cargo.indexOf('Crotch (front and back rise)') && cargo.indexOf('Waistband') < cargo.indexOf('Hems'));
  assert.ok(T.constructionLines(B.draftBlock('tshirt', { size: 'M' })).some(l => /Shoulder \(both sides\): Four-thread overlock/.test(l)), 'left and right are one line');
});
