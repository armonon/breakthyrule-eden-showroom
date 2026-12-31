import test from 'node:test';
import assert from 'node:assert/strict';
import { createCart } from '../../labkit/cart.mjs';
import { applyMaskDeal, otherMask } from '../../labkit/mask-deal.mjs';

const fresh = () => { const data = new Map(); return createCart({ getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }); };
const mask = (productId, quantity = 1) => ({ product: 'studio-product', productId, quantity, notes: '', options: {} });
const held = cart => Object.fromEntries(cart.view().lines.map(l => [l.item.productId, l.item.quantity]));

test('one of each mask becomes Both Masks at $45', () => {
  const cart = fresh(); cart.add(mask('lion-mask')); assert.equal(applyMaskDeal(cart), 0); assert.equal(otherMask(cart), 'jesus-rules-america-mask');
  cart.add(mask('jesus-rules-america-mask')); assert.equal(cart.view().subtotalCents, 9000);
  assert.equal(applyMaskDeal(cart), 1); assert.deepEqual(held(cart), { 'mask-pair': 1 }); assert.equal(cart.view().subtotalCents, 5500);
  assert.equal(applyMaskDeal(cart), 0); assert.equal(otherMask(cart), null);
});
test('uneven numbers pair what they can and keep the rest; other pieces are untouched', () => {
  const cart = fresh(); cart.add(mask('lion-mask', 3)); cart.add(mask('jesus-rules-america-mask', 2)); cart.add(mask('mask-pair')); cart.add(mask('accessory-gloves-white'));
  assert.equal(applyMaskDeal(cart), 2);
  assert.deepEqual(held(cart), { 'lion-mask': 1, 'mask-pair': 3, 'accessory-gloves-white': 1 });
  assert.equal(cart.view().subtotalCents, 4500 + 3 * 5500 + 6000);
});
