import test from 'node:test';
import assert from 'node:assert/strict';
import { OFFERINGS, RANDOM_OFFERINGS, NOT_IN_LAB } from '../../labkit/catalog.mjs';
import { PRODUCT_DESIGNS } from '../../labkit/product-options.mjs';
import { drawChaos } from '../../labkit/random.mjs';
import { OPENED } from '../../server/lab/opened-slots.mjs';
test('the polo is an FW27 piece, priced everywhere, and never drawn by the Lab', () => {
  assert.equal(PRODUCT_DESIGNS['core-polo'].garment, 'polo');
  for (const list of [RANDOM_OFFERINGS, OFFERINGS.canvas, OFFERINGS['cut-sew']]) assert.ok(list.polo.priceCents > 0);
  assert.ok(NOT_IN_LAB.has('polo'));
  for (let seed = 1; seed < 200; seed++) for (const construction of ['canvas', 'cut-sew']) assert.notEqual(drawChaos(seed, { construction }, []).garment, 'polo');
});
test('polos are sold only once the owner opens them', () => assert.ok(!OPENED.some(slot => slot.includes('polo'))));
