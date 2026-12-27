// The lowest and highest price of a shop design on a garment, worked out by the shop's own price list (labkit/pricing.mjs), so a
// search result or a guide page can never show a price the bag would not. null when the design is not made on that garment.
import { PRODUCT_DESIGNS } from '../../labkit/product-options.mjs';
import { ARTWORK_POOL } from '../../labkit/artwork-pool.mjs';
import { normalizeItem, priceItem } from '../../labkit/pricing.mjs';

export function designPrices(id, garment = PRODUCT_DESIGNS[id]?.garment) {
  if (!Object.hasOwn(PRODUCT_DESIGNS, id) || PRODUCT_DESIGNS[id].available === false) return null;
  const cents = [];
  for (const [labMode, construction, color] of [['random', 'canvas', 'random'], ['blank', 'canvas', 'black'], ['cut-sew', 'cut-sew', 'black']]) {
    const n = normalizeItem({ product: 'garment', garment, construction, labMode, color, artwork: 'product-design', productDesign: { id }, size: 'M', fit: 'regular', quantity: 1 }, { artworkPool: ARTWORK_POOL });
    if (n.ok) cents.push(priceItem(n.item).unitCents);
  }
  return cents.length ? { low: Math.min(...cents), high: Math.max(...cents) } : null;
}
