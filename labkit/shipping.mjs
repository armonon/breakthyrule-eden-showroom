// What shipping costs for a cart. The shop's rates come from the server's settings (`policy`); the one exception is an
// order of tube masks only, which ships within the United States for $5 (owner's choice, December 2026).
// Shared by the checkout on the server and the bag in the browser, so both always show the same amount.
import { STUDIO_PRODUCTS } from './product-options.mjs';

export const MASK_US_SHIPPING_CENTS = 500;
const maskOnly = items => Array.isArray(items) && items.length > 0 && items.every(it => it?.product === 'studio-product' && Object.hasOwn(STUDIO_PRODUCTS, it.productId) && STUDIO_PRODUCTS[it.productId].family === 'mask');

// The United States rate for these items: the lower mask rate when the order is masks only.
export function usShippingCents(policy, items) {
  const base = policy?.usCents;
  return Number.isInteger(base) && maskOnly(items) ? Math.min(base, MASK_US_SHIPPING_CENTS) : base;
}
export function shippingCents(policy, region, items) {
  if (policy?.mode !== 'regional') return policy?.amountCents;
  return region === 'us' ? usShippingCents(policy, items) : policy.internationalCents;
}
