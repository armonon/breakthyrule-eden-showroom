// Both masks together are $45 (the product `mask-pair`), two single masks are $70. When a cart holds one of each,
// the pair takes their place, so nobody pays more than the deal. Returns how many pairs were made.
// The server prices whatever it is sent; this only runs in the bag (site/cart-ui.js).
import { MAX_QUANTITY } from './catalog.mjs';

export const MASK_SINGLES = ['lion-mask', 'jesus-rules-america-mask'], MASK_PAIR = 'mask-pair';
const isProduct = (l, id) => l.item.product === 'studio-product' && l.item.productId === id;

export function applyMaskDeal(cart) {
  const lines = cart.view().lines;
  const sides = MASK_SINGLES.map(id => lines.filter(l => isProduct(l, id)));
  const pairs = Math.min(...sides.map(side => side.reduce((n, l) => n + l.item.quantity, 0)));
  if (!pairs) return 0;
  for (const side of sides) {
    let left = pairs;
    for (const l of side) {
      if (!left) break;
      const take = Math.min(left, l.item.quantity); left -= take;
      if (take === l.item.quantity) cart.remove(l.id); else cart.setQuantity(l.id, l.item.quantity - take);
    }
  }
  let left = pairs;
  for (const l of lines.filter(l => isProduct(l, MASK_PAIR))) {
    const room = Math.min(left, MAX_QUANTITY - l.item.quantity);
    if (room > 0) { cart.setQuantity(l.id, l.item.quantity + room); left -= room; }
  }
  for (; left > 0; left -= Math.min(left, MAX_QUANTITY)) cart.add({ product: 'studio-product', productId: MASK_PAIR, quantity: Math.min(left, MAX_QUANTITY), notes: '', options: {} });
  return pairs;
}
// One single mask and no pair: the other mask, for the bag's hint.
export function otherMask(cart) {
  const lines = cart.view().lines, has = MASK_SINGLES.map(id => lines.some(l => isProduct(l, id)));
  return has[0] === has[1] ? null : MASK_SINGLES[has[0] ? 1 : 0];
}
