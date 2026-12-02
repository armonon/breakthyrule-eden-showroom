// node --test hy/server/api.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createApi, variantId } from './api.mjs';
import { memoryStore } from './store.mjs';

const baseCatalog = JSON.parse(readFileSync(new URL('../catalog/products.json', import.meta.url), 'utf8'));
const ADMIN = 'test-admin-token-0123456789', sha = v => crypto.createHash('sha256').update(v).digest('hex');
const baseEnv = { HY_ADMIN_TOKEN_SHA256: sha(ADMIN), HY_PUBLIC_URL: 'http://localhost:8790', HY_SHIPPING_US_CENTS: '800', HY_SHIPPING_INTERNATIONAL_CENTS: '2500', HY_TAX_MODE: 'none', HY_ALLOW_TEST_GATEWAY: '1', HY_NOTIFY_WEBHOOK_URL: 'https://hooks.example/hy' };

function setup(env = baseEnv, { square, catalog: given } = {}) {
  const catalog = given || baseCatalog;
  const store = memoryStore(), calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url: String(url), body: JSON.parse(init.body) }); if (String(url).includes('squareup')) return new Response(JSON.stringify(square || { payment_link: { id: 'L1', url: 'https://square.link/u/abc', order_id: 'SQORDER1' } }), { status: 200 }); return new Response('{}', { status: 200 }); };
  const api = createApi({ catalog, store, env, fetchImpl });
  const call = async (method, path, body, headers = {}) => { const response = await api(new Request('http://localhost/api/' + path, { method, headers: { 'content-type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined })); return { status: response.status, body: await response.json() }; };
  const admin = (path, body) => call(body ? 'POST' : 'GET', 'admin/' + path, body, { authorization: 'Bearer ' + ADMIN });
  return { store, calls, call, admin };
}
const TEE = variantId('hy-tee', 'Oversized', 'black', 'M');
const offerTee = (admin, extra = {}) => admin('offer', { productId: 'hy-tee', state: 'in-stock', priceCents: 4000, fits: ['Oversized'], colors: ['black', 'white'], sizes: ['M', 'L'], ...extra });
const order = (items = [{ variantId: TEE, quantity: 2 }], key = 'k'.repeat(20)) => ({ items, idempotencyKey: key, email: 'buyer@example.com', shippingRegion: 'us' });

test('nothing is purchasable until the business sets an offer', async () => {
  const { call } = setup();
  const { body } = await call('GET', 'status');
  assert.equal(body.mode, 'review');
  assert.equal(Object.keys(body.offers).length, 16);
  for (const offer of Object.values(body.offers)) { assert.equal(offer.state, 'review'); assert.equal(offer.priceCents, null); assert.deepEqual(offer.variants, {}); }
  const attempt = await call('POST', 'checkout', order());
  assert.equal(attempt.status, 400); assert.equal(attempt.body.code, 'invalid_cart');
});

test('admin needs the token; an offer needs a price, variants and, for made-to-order, a lead time', async () => {
  const { call, admin } = setup();
  assert.equal((await call('GET', 'admin/overview')).status, 401);
  assert.equal((await call('GET', 'admin/overview', null, { authorization: 'Bearer wrong-token-wrong-token-1' })).status, 401);
  assert.equal((await admin('offer', { productId: 'hy-tee', state: 'in-stock', fits: ['Oversized'], colors: ['black'], sizes: ['M'] })).status, 400);
  assert.equal((await admin('offer', { productId: 'hy-tee', state: 'made-to-order', priceCents: 4000, fits: ['Oversized'], colors: ['black'], sizes: ['M'] })).status, 400);
  assert.equal((await admin('offer', { productId: 'hy-tee', state: 'in-stock', priceCents: 4000, fits: [], colors: ['black'], sizes: ['M'] })).status, 400);
  assert.equal((await offerTee(admin)).status, 200);
});

test('checkout through the test gateway holds stock, then sells it and routes the order', async () => {
  const { call, admin, calls, store } = setup();
  await offerTee(admin); await admin('stock', { variantId: TEE, onHand: 3 });
  let status = (await call('GET', 'status')).body;
  assert.equal(status.checkout.available, true); assert.equal(status.checkout.provider, 'test-gateway');
  assert.equal(status.offers['hy-tee'].variants[TEE].available, 3);
  assert.equal(status.offers['hy-tee'].variants[variantId('hy-tee', 'Oversized', 'white', 'L')].available, 0);
  assert.equal(status.offers['hy-tee'].variants[variantId('hy-tee', 'Slim', 'black', 'M')], undefined);

  const started = await call('POST', 'checkout', order());
  assert.equal(started.status, 200); assert.match(started.body.orderId, /^HY-[A-Z2-9]{8}$/);
  const url = new URL(started.body.url), ref = url.searchParams.get('ref'), key = url.searchParams.get('key');
  assert.equal((await call('GET', 'status')).body.offers['hy-tee'].variants[TEE].available, 1, 'units are held while paying');
  assert.equal((await call('POST', 'checkout', order())).body.duplicate, true, 'same request key returns the same order');
  assert.equal((await call('POST', 'checkout', order([{ variantId: TEE, quantity: 2 }], 'z'.repeat(20)))).body.code, 'out_of_stock');

  assert.equal((await call('GET', `orders/${ref}?key=wrong`)).status, 404);
  assert.equal((await call('GET', `orders/${ref}?key=${key}`)).body.status, 'pending');
  assert.equal((await call('POST', 'test-gateway/pay', { ref, key })).body.status, 'paid');
  const paid = (await call('GET', `orders/${ref}?key=${key}`)).body;
  assert.equal(paid.status, 'paid'); assert.equal(paid.subtotalCents, 8000); assert.equal(paid.shippingCents, 800);
  assert.deepEqual(await store.get('stock'), { [TEE]: { onHand: 1, reserved: 0 } });
  const routed = calls.find(c => c.url === 'https://hooks.example/hy');
  assert.equal(routed.body.kind, 'order'); assert.match(routed.body.text, /2 × Tee — Oversized, black, M/); assert.match(routed.body.text, /TEST ORDER/);

  assert.equal((await admin('order', { id: ref, action: 'fulfil', carrier: 'USPS', tracking: '9400' })).status, 200);
  assert.equal((await call('GET', `orders/${ref}?key=${key}`)).body.shipment.tracking, '9400');
});

test('an abandoned or failed payment releases the held stock', async () => {
  for (const action of ['abandon', 'fail']) {
    const { call, admin, store } = setup();
    await offerTee(admin); await admin('stock', { variantId: TEE, onHand: 2 });
    const url = new URL((await call('POST', 'checkout', order())).body.url);
    await call('POST', 'test-gateway/' + action, { ref: url.searchParams.get('ref'), key: url.searchParams.get('key') });
    assert.deepEqual(await store.get('stock'), { [TEE]: { onHand: 2, reserved: 0 } });
  }
});

test('cart rules: unknown variants, unoffered sizes, quantity limits', async () => {
  const { call, admin } = setup();
  await offerTee(admin); await admin('stock', { variantId: TEE, onHand: 50 });
  const bad = async items => (await call('POST', 'checkout', order(items, crypto.randomBytes(12).toString('hex')))).body.code;
  assert.equal(await bad([{ variantId: variantId('hy-tee', 'Oversized', 'black', 'XXL'), quantity: 1 }]), 'invalid_cart');
  assert.equal(await bad([{ variantId: variantId('hy-tee', 'Slim', 'black', 'M'), quantity: 1 }]), 'invalid_cart');
  assert.equal(await bad([{ variantId: TEE, quantity: 11 }]), 'invalid_cart');
  assert.equal(await bad([{ variantId: variantId('hy-polo', 'Slim', 'black', 'M'), quantity: 1 }]), 'invalid_cart');
  assert.equal((await call('POST', 'checkout', { ...order(), email: 'nope' })).body.code, 'invalid_email');
});

test('made-to-order offers need no stock and carry their lead time', async () => {
  const { call, admin } = setup();
  await offerTee(admin, { state: 'made-to-order', leadTimeDays: 14 });
  const status = (await call('GET', 'status')).body.offers['hy-tee'];
  assert.equal(status.leadTimeDays, 14); assert.equal(status.variants[TEE].madeToOrder, true);
  const url = new URL((await call('POST', 'checkout', order())).body.url);
  const view = (await call('GET', `orders/${url.searchParams.get('ref')}?key=${url.searchParams.get('key')}`)).body;
  assert.equal(view.lines[0].leadTimeDays, 14);
});

test('checkout stays closed until shipping, tax, payment and routing are configured', async () => {
  const { call, admin } = setup({ HY_ADMIN_TOKEN_SHA256: sha(ADMIN) });
  await offerTee(admin);
  const status = (await call('GET', 'status')).body;
  assert.equal(status.checkout.available, false); assert.ok(status.checkout.reasons.length >= 4);
  assert.equal((await call('POST', 'checkout', order())).body.code, 'checkout_unavailable');
});

test('the test gateway never runs in production', async () => {
  const { call } = setup({ ...baseEnv, CONTEXT: 'production' });
  assert.equal((await call('GET', 'status')).body.checkout.provider, null);
});

test('live mode shows only products published in the catalog', async () => {
  const live = { ...baseEnv, HY_SITE_MODE: 'live' };
  const hidden = setup(live); await offerTee(hidden.admin);
  assert.deepEqual((await hidden.call('GET', 'status')).body.offers, {});
  assert.equal((await hidden.call('POST', 'checkout', order())).body.code, 'invalid_cart');
  const published = { ...baseCatalog, products: baseCatalog.products.map(p => p.id === 'hy-tee' ? { ...p, published: true } : p) };
  const shown = setup(live, { catalog: published }); await offerTee(shown.admin);
  assert.deepEqual(Object.keys((await shown.call('GET', 'status')).body.offers), ['hy-tee']);
});

test('Square: payment link, signed webhook marks the order paid, bad signature and short payment are refused', async () => {
  const env = { ...baseEnv, HY_ALLOW_TEST_GATEWAY: '', SQUARE_ACCESS_TOKEN: 'sandbox-token', SQUARE_LOCATION_ID: 'LOC1', SQUARE_ENVIRONMENT: 'sandbox', SQUARE_WEBHOOK_SIGNATURE_KEY: 'whsec', SQUARE_WEBHOOK_URL: 'https://hy.example/api/square-webhook' };
  const { call, admin, calls, store } = setup(env);
  await offerTee(admin); await admin('stock', { variantId: TEE, onHand: 5 });
  const started = await call('POST', 'checkout', order());
  assert.equal(started.body.url, 'https://square.link/u/abc');
  const sent = calls.find(c => c.url.includes('squareupsandbox.com')).body;
  assert.equal(sent.order.line_items[0].base_price_money.amount, 4000); assert.equal(sent.order.service_charges[0].amount_money.amount, 800); assert.equal(sent.order.reference_id, started.body.orderId);
  const event = amount => JSON.stringify({ type: 'payment.updated', data: { object: { payment: { id: 'P1', order_id: 'SQORDER1', status: 'COMPLETED', total_money: { amount, currency: 'USD' } } } } });
  const post = (raw, signature) => call('POST', 'square-webhook', JSON.parse(raw), { 'x-square-hmacsha256-signature': signature });
  const sign = raw => crypto.createHmac('sha256', 'whsec').update(env.SQUARE_WEBHOOK_URL + raw).digest('base64');
  assert.equal((await post(event(8800), 'A'.repeat(44))).status, 401);
  assert.equal((await post(event(100), sign(event(100)))).body.review, true);
  assert.equal((await store.get('orders/' + started.body.orderId)).status, 'pending');
  assert.equal((await post(event(8800), sign(event(8800)))).body.ok, true);
  assert.equal((await store.get('orders/' + started.body.orderId)).status, 'paid');
  assert.deepEqual(await store.get('stock'), { [TEE]: { onHand: 3, reserved: 0 } });
});

test('bulk request is validated, stored and routed for any catalog product', async () => {
  const { call, admin, calls } = setup();
  const request = { name: 'Sam Buyer', email: 'sam@example.com', company: 'Studio', destination: 'Los Angeles, CA, USA', timeline: 'March', notes: 'Blank, no labels', lines: [{ productId: 'hy-tee', fit: 'Oversized', color: 'black', size: 'M', quantity: 120 }, { productId: 'hy-socks', color: 'white', size: 'L/XL', quantity: 300 }] };
  const sent = await call('POST', 'quote', request);
  assert.equal(sent.status, 200); assert.match(sent.body.quoteId, /^HYQ-/); assert.equal(sent.body.units, 420); assert.equal(sent.body.routed, true);
  assert.match(calls.at(-1).body.text, /120 × Tee — Oversized, black, M/);
  const overview = (await admin('overview')).body;
  assert.equal(overview.quotes.length, 1); assert.equal(overview.quotes[0].destination, 'Los Angeles, CA, USA');
  assert.equal((await call('POST', 'quote', { ...request, lines: [{ productId: 'hy-tee', fit: 'Huge', color: 'black', size: 'M', quantity: 5 }] })).status, 400);
  assert.equal((await call('POST', 'quote', { ...request, email: 'x' })).body.code, 'invalid_email');
  assert.equal((await call('POST', 'quote', { ...request, lines: [] })).status, 400);
});

test('bulk request without routing is stored and says it was not routed', async () => {
  const { call } = setup({ ...baseEnv, HY_NOTIFY_WEBHOOK_URL: '' });
  const sent = await call('POST', 'quote', { name: 'A', email: 'a@example.com', destination: 'X', lines: [{ productId: 'hy-belt', color: 'black', size: 'M', quantity: 2 }] });
  assert.equal(sent.body.received, true); assert.equal(sent.body.routed, false);
});

test('bulk quantity pricing: validated in admin, shown in status, used for the quote estimate', async () => {
  const { call, admin, calls } = setup();
  assert.equal((await admin('offer', { productId: 'hy-tee', state: 'inquiry', bulkTiers: [{ minUnits: 24, unitCents: 3000 }, { minUnits: 100, unitCents: 3200 }] })).status, 400, 'a larger tier must be cheaper');
  assert.equal((await admin('offer', { productId: 'hy-tee', state: 'inquiry', bulkTiers: [{ minUnits: 1, unitCents: 3000 }] })).status, 400);
  assert.equal((await admin('offer', { productId: 'hy-tee', state: 'inquiry', bulkTiers: [{ minUnits: 100, unitCents: 2600 }, { minUnits: 24, unitCents: 3000 }] })).status, 200);
  const offer = (await call('GET', 'status')).body.offers['hy-tee'];
  assert.deepEqual(offer.bulkTiers, [{ minUnits: 24, unitCents: 3000 }, { minUnits: 100, unitCents: 2600 }]);
  assert.equal(offer.priceCents, null, 'an inquiry offer is not purchasable');
  const lines = [{ productId: 'hy-tee', fit: 'Oversized', color: 'black', size: 'M', quantity: 60 }, { productId: 'hy-tee', fit: 'Oversized', color: 'white', size: 'L', quantity: 60 }];
  const first = (await call('POST', 'quote', { name: 'A', email: 'a@example.com', destination: 'X', lines })).body.quoteId;
  assert.match(calls.at(-1).body.text, /Estimate from quantity pricing: \$3120\.00/, '120 units across colours reach the 100+ tier');
  const second = (await call('POST', 'quote', { name: 'A', email: 'a@example.com', destination: 'X', lines: [...lines, { productId: 'hy-socks', color: 'white', size: 'L/XL', quantity: 50 }] })).body.quoteId;
  const quotes = (await admin('overview')).body.quotes, find = id => quotes.find(q => q.id === id);
  assert.equal(find(first).estimateCents, 312000);
  assert.equal(find(second).estimateCents, null, 'no estimate when a product has no quantity pricing');
});

test('an unpaid checkout expires after the hold time and releases its stock', async () => {
  let clock = Date.parse('2026-12-01T10:00:00Z');
  const store = memoryStore(), api = createApi({ catalog: baseCatalog, store, env: baseEnv, fetchImpl: async () => new Response('{}'), now: () => clock });
  const call = async (method, path, body, headers = {}) => { const r = await api(new Request('http://localhost/api/' + path, { method, headers: { 'content-type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined })); return r.json(); };
  await call('POST', 'admin/offer', { productId: 'hy-tee', state: 'in-stock', priceCents: 4000, fits: ['Oversized'], colors: ['black'], sizes: ['M'] }, { authorization: 'Bearer ' + ADMIN });
  await call('POST', 'admin/stock', { variantId: TEE, onHand: 2 }, { authorization: 'Bearer ' + ADMIN });
  const { orderId } = await call('POST', 'checkout', order());
  assert.equal((await call('GET', 'status')).offers['hy-tee'].variants[TEE].available, 0);
  clock += 41 * 60000;
  assert.equal((await call('GET', 'status')).offers['hy-tee'].variants[TEE].available, 2);
  assert.equal((await store.get('orders/' + orderId)).status, 'expired');
  assert.deepEqual(await store.get('pending'), {});
});
