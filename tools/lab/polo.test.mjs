import test from 'node:test';
import assert from 'node:assert/strict';
import { OFFERINGS, RANDOM_OFFERINGS, NOT_IN_LAB, offeringFor } from '../../labkit/catalog.mjs';
import { PRODUCT_DESIGNS } from '../../labkit/product-options.mjs';
import { drawChaos } from '../../labkit/random.mjs';
import { normalizeItem, priceItem } from '../../labkit/pricing.mjs';
import { OPENED } from '../../server/lab/opened-slots.mjs';
import { rewrite } from '../../netlify/edge-functions/product-meta.js';
import { readFileSync } from 'node:fs';
const item = labMode => ({ product: 'garment', construction: labMode === 'cut-sew' ? 'cut-sew' : 'canvas', labMode, garment: 'polo', size: 'M', fit: labMode === 'cut-sew' ? 'regular' : 'blank', color: labMode === 'random' ? 'random' : 'black', artwork: 'product-design', quantity: 1, productDesign: { id: 'core-polo', graphic: 'lion' } });
test('a polo is Blank or Cut & Sew, never Random, and the Lab never draws one', () => {
  assert.equal(PRODUCT_DESIGNS['core-polo'].garment, 'polo');
  assert.equal(RANDOM_OFFERINGS.polo, undefined); assert.equal(offeringFor(item('random')), undefined); assert.equal(normalizeItem(item('random')).ok, false);
  for (const [mode, cents] of [['blank', 6500], ['cut-sew', 15500]]) { const n = normalizeItem(item(mode)); assert.ok(n.ok, JSON.stringify(n.errors)); const p = priceItem(n.item); assert.equal(p.totalCents, cents); assert.equal(p.lines.reduce((a, l) => a + l.cents, 0), cents); }
  assert.ok(OFFERINGS.canvas.polo && NOT_IN_LAB.has('polo'));
  for (let seed = 1; seed < 200; seed++) for (const construction of ['canvas', 'cut-sew']) assert.notEqual(drawChaos(seed, { construction }, []).garment, 'polo');
});
test('polos are on sale', () => { for (const slot of ['canvas:polo', 'cut-sew:polo']) assert.ok(OPENED.includes(slot)); });
test('only the polo page leaves out the words about Random', () => {
  const page = readFileSync(new URL('../../product.html', import.meta.url), 'utf8');
  assert.ok(!rewrite(page, 'core-polo').includes('<strong>Random')); assert.ok(rewrite(page, 'core-tee').includes('<strong>Random'));
});
