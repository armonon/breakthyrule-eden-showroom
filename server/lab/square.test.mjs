import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createHandler, createLab, MemoryStore, ARTWORK_POOL } from './storefront-api.mjs';
import { createSquare, squareConfiguration, verifySquareSignature } from './square.mjs';

const item = { product: 'garment', construction: 'canvas', labMode: 'blank', garment: 'hoodie', size: 'M', fit: 'blank', color: 'black', artwork: 'artists-choice', quantity: 1, unitCents: 1 };
const owner = { email: 'owner@example.test', role: 'owner' };
const envBase = { LAB_PAYMENT_PROVIDER: 'square', SQUARE_ACCESS_TOKEN: 'test-token-not-a-real-credential', SQUARE_LOCATION_ID: 'LOCATION_TEST', SQUARE_ENVIRONMENT: 'sandbox', SQUARE_SHIPPING_CENTS: '500', SQUARE_TAX_MODE: 'none', SQUARE_WEBHOOK_SIGNATURE_KEY: 'local-webhook-fixture', SQUARE_WEBHOOK_URL: 'https://shop.example.test/api/lab/square-webhook', LAB_PUBLIC_URL: 'https://shop.example.test', CONTEXT: 'deploy-preview' };
const sign = (raw, env) => crypto.createHmac('sha256', env.SQUARE_WEBHOOK_SIGNATURE_KEY).update(env.SQUARE_WEBHOOK_URL + raw).digest('base64');
async function fixture(overrides = {}) {
  const env = { ...envBase, ...overrides }, store = new MemoryStore(), links = new Map(), orders = new Map(), payments = new Map(), refunds = new Map(), calls = [];
  const faults = { loseCreateResponse: false, cancelFails: false, createReject: false }, time = { value: Date.now() };
  await store.set('capacity', { slots: { 'canvas:hoodie': { limit: 10, used: 0, reserved: 0, open: true } } });
  const fakeFetch = async (url, options) => {
    const route = new URL(url).pathname.replace('/v2/', ''), body = options.body ? JSON.parse(options.body) : null;
    calls.push({ url, method: options.method, body });
    const ok = body => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
    if (options.method === 'POST' && route === 'online-checkout/payment-links') {
      if (faults.createReject) return new Response(JSON.stringify({errors:[{code:'INVALID_VALUE'}]}), {status:400});
      if (!links.has(body.idempotency_key)) {
        const n = links.size + 1, id = 'SQ_ORDER_' + n;
        const subtotal = body.order.line_items.reduce((sum, line) => sum + line.base_price_money.amount * Number(line.quantity), 0), shipping = body.checkout_options.shipping_fee?.charge.amount || 0;
        const order = { ...body.order, id, state: 'OPEN', total_money: { amount: subtotal + shipping, currency: 'USD' }, total_discount_money: { amount: 0, currency: 'USD' }, total_tax_money: { amount: 0, currency: 'USD' } };
        orders.set(id, order);
        links.set(body.idempotency_key, { payment_link: { id: 'LINK_' + n, order_id: id, url: 'https://square.link/u/fixture-' + n }, related_resources: { orders: [order] } });
      }
      if (faults.loseCreateResponse) { faults.loseCreateResponse = false; throw new Error('Simulated lost response after Square created the link'); }
      return ok(links.get(body.idempotency_key));
    }
    if (options.method === 'DELETE' && route.startsWith('online-checkout/payment-links/')) {
      if (faults.cancelFails) return new Response('{}', { status: 503 });
      const link = [...links.values()].find(value => route.endsWith(value.payment_link.id));
      if (link) {
        const order = orders.get(link.payment_link.order_id);
        if (![...payments.values()].some(payment => payment.order_id === order.id && payment.status === 'COMPLETED')) order.state = 'CANCELED';
      }
      return ok({});
    }
    if (route.startsWith('orders/')) return ok({ order: orders.get(route.slice(7)) });
    if (route.startsWith('payments/')) return ok({ payment: payments.get(route.slice(9)) });
    if (options.method === 'POST' && route === 'refunds') {
      if (!refunds.has(body.idempotency_key)) refunds.set(body.idempotency_key, { id: 'REFUND_' + (refunds.size + 1), payment_id: body.payment_id, location_id: env.SQUARE_LOCATION_ID, status: 'PENDING', amount_money: body.amount_money });
      return ok({ refund: refunds.get(body.idempotency_key) });
    }
    if (route.startsWith('refunds/')) return ok({ refund: [...refunds.values()].find(refund => refund.id === route.slice(8)) });
    throw new Error('Unexpected mocked Square request: ' + route);
  };
  const square = createSquare({ env, fetchImpl: fakeFetch });
  const mail = [], mailFetch = async (url, options) => { mail.push({ url, key: options.headers.Authorization, ...JSON.parse(options.body) }); return new Response('{}', { status: faults.mailFails ? 500 : 200 }); };
  const lab = createLab({ store, env, square, artworkPool: ARTWORK_POOL.map(a => a.id), now: () => time.value, mailFetch });
  const handler = createHandler(() => lab, env);
  const http = async (path, body, method = 'POST', headers = {}) => {
    const response = await handler({ url: new URL('https://shop.example.test/api/lab/' + path), method, rawBody: body ? JSON.stringify(body) : '', headers });
    return { status: response.status, body: JSON.parse(response.body) };
  };
  const checkout = (key = 'fixture_checkout_key_12345', items = [item]) => http('checkout', { items, idempotencyKey: key });
  const pay = (id = 'PAYMENT_1', changes = {}) => {
    const order = [...orders.values()].at(-1);
    const payment = { id, order_id: order.id, location_id: env.SQUARE_LOCATION_ID, status: 'COMPLETED', total_money: order.total_money, amount_money: order.total_money, buyer_email_address: 'buyer@example.test', shipping_address: { address_line_1: 'Fixture address', country: 'US' }, ...changes };
    payments.set(id, payment); order.tenders = [...(order.tenders || []), {payment_id:id}]; return payment;
  };
  const webhook = async (eventId, paymentId = 'PAYMENT_1', extra = {}) => {
    const event = { event_id: eventId, type: 'payment.updated', data: { object: { payment: { id: paymentId } } }, ...extra };
    const raw = JSON.stringify(event);
    return http('square-webhook', event, 'POST', { 'x-square-hmacsha256-signature': sign(raw, env) });
  };
  return { mail, env, store, lab, square, checkout, http, pay, webhook, links, orders, payments, refunds, calls, faults, time };
}

test('Square runtime checkout uses canonical prices, shipping and a stable idempotency key', async () => {
  const f = await fixture(), first = await f.checkout();
  assert.equal(first.status, 200);
  const body = f.calls.find(c => c.body?.order).body;
  assert.equal(body.order.line_items[0].base_price_money.amount, 7500);
  assert.equal(body.order.line_items[0].quantity, '1');
  assert.equal(body.checkout_options.shipping_fee.charge.amount, 500);
  assert.equal(body.checkout_options.ask_for_shipping_address, true);
  assert.equal(body.checkout_options.enable_coupon, false);
  assert.equal((await f.checkout()).body.duplicate, true);
  assert.equal(f.links.size, 1);
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].reserved, 1);
  const changed = await f.checkout('fixture_checkout_key_12345', [{ ...item, quantity: 2 }]);
  assert.equal(changed.status, 409);
  const key = new URL(body.checkout_options.redirect_url).searchParams.get('key');
  assert.equal((await f.lab.customerOrder(first.body.orderId, key)).payment.status, 'pending');
  await assert.rejects(() => f.lab.customerOrder(first.body.orderId, 'wrong'));
});

test('lost Square create response recovers same order, URL and resource hold', async () => {
  const f = await fixture(); f.faults.loseCreateResponse = true;
  assert.equal((await f.checkout()).status, 502);
  assert.equal((await f.checkout()).status, 200);
  assert.equal(f.links.size, 1);
  const creations = f.calls.filter(c => c.body?.order);
  assert.deepEqual(creations[0].body, creations[1].body);
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].reserved, 1);
});

test('concurrent Square checkout and events consume capacity once', async () => {
  const f = await fixture();
  const results = await Promise.all([f.checkout(), f.checkout(), f.checkout()]);
  assert(results.every(r => [200,409].includes(r.status)));
  assert.equal(new Set(results.filter(r=>r.status===200).map(r => r.body.orderId)).size, 1); assert.equal(f.links.size, 1);
  f.pay();
  const events = await Promise.all([f.webhook('evt_one'), f.webhook('evt_two'), f.webhook('evt_one')]);
  assert(events.every(r => r.status === 200));
  const slot = (await f.store.get('capacity')).value.slots['canvas:hoodie'];
  assert.equal(slot.used, 1); assert.equal(slot.reserved, 0);
  assert.equal((await f.store.get('orders/' + results.find(r=>r.status===200).body.orderId)).value.production.history.length, 1);
  assert.equal((await f.webhook('evt_one')).body.duplicate, true);
});

test('webhook requires exact URL/body signature; ignores browser-supplied payment details', async () => {
  const f = await fixture(); const result = await f.checkout(); f.pay();
  const event = { event_id: 'evt_signed', type: 'payment.updated', data: { object: { payment: { id: 'PAYMENT_1', total_money: { amount: 1, currency: 'USD' } } } } };
  const raw = JSON.stringify(event), signature = sign(raw, f.env);
  assert(verifySquareSignature(raw, signature, f.env.SQUARE_WEBHOOK_SIGNATURE_KEY, f.env.SQUARE_WEBHOOK_URL));
  assert(!verifySquareSignature(raw + ' ', signature, f.env.SQUARE_WEBHOOK_SIGNATURE_KEY, f.env.SQUARE_WEBHOOK_URL));
  assert(!verifySquareSignature(raw, signature, f.env.SQUARE_WEBHOOK_SIGNATURE_KEY, 'https://different.example.test/hook'));
  assert.equal((await f.http('square-webhook', event)).status, 400);
  assert.equal((await f.http('square-webhook', event, 'POST', { 'x-square-hmacsha256-signature': signature })).status, 200);
  const order = (await f.store.get('orders/' + result.body.orderId)).value;
  assert.equal(order.payment.status, 'paid'); assert.equal(order.payment.amountTotal, 8000);
});

test('pending and foreign payments cannot fulfill; amount mismatch goes to review', async () => {
  const f = await fixture(), result = await f.checkout();
  f.pay('PENDING', { status: 'PENDING' }); await f.webhook('evt_pending', 'PENDING');
  f.pay('FOREIGN', { location_id: 'OTHER_LOCATION' }); await f.webhook('evt_foreign', 'FOREIGN');
  assert.equal((await f.store.get('orders/' + result.body.orderId)).value.payment.status, 'pending');
  f.pay('MISMATCH', { total_money: { amount: 1, currency: 'USD' } });
  assert.equal((await f.webhook('evt_mismatch', 'MISMATCH')).body.review, true);
  const order = (await f.store.get('orders/' + result.body.orderId)).value;
  assert.equal(order.payment.status, 'review'); assert.equal(order.production.status, null);
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].used, 0);
});

test('Square holds survive elapsed time and only release after provider cancellation', async () => {
  const f = await fixture(), result = await f.checkout(); f.time.value += 24 * 60 * 60 * 1000;
  f.faults.cancelFails = true;
  await f.lab.listOrders(owner);
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].reserved, 1);
  await assert.rejects(() => f.lab.cancelOrder(owner, result.body.orderId));
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].reserved, 1);
  f.faults.cancelFails = false;
  assert.equal((await f.lab.cancelOrder(owner, result.body.orderId)).ok, true);
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].reserved, 0);
  assert.equal((await f.checkout()).status, 409);
});

test('payment racing cancellation retains the hold until payment confirmation', async () => {
  const f = await fixture(), result = await f.checkout(); f.pay();
  await assert.rejects(() => f.lab.cancelOrder(owner, result.body.orderId), error => error.code === 'payment_processing');
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].used, 1);
  await f.webhook('evt_paid_after_cancel');
  assert.equal((await f.store.get('orders/' + result.body.orderId)).value.payment.status, 'paid');
});

test('definitive rejected creation releases its hold and closes the request', async () => {
  const f = await fixture(); f.faults.createReject = true;
  const result = await f.checkout();
  assert.equal(result.status, 502); assert.equal(result.body.code, 'checkout_rejected');
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].reserved, 0);
  assert.equal(f.links.size, 0);
  assert.equal((await f.checkout()).body.code, 'checkout_finished');
});

test('admin cancellation recovers an ambiguous creation with its original idempotency key', async () => {
  const f = await fixture(); f.faults.loseCreateResponse = true;
  assert.equal((await f.checkout()).status, 502);
  const key = (await f.store.list('orders/'))[0], order = (await f.store.get(key)).value;
  assert.equal(order.payment.sessionId, null);
  assert.equal((await f.lab.cancelOrder(owner, order.id)).ok, true);
  assert.equal(f.links.size, 1);
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].reserved, 0);
  assert.equal((await f.store.get(key)).value.payment.status, 'canceled');
});

test('expiry cancels abandoned links but preserves asynchronous payments', async () => {
  const empty = await fixture(); await empty.checkout(); empty.time.value += 3600000;
  assert.equal(await empty.lab.sweepExpired(), 1);
  assert.equal((await empty.store.get('capacity')).value.slots['canvas:hoodie'].reserved, 0);
  const pending = await fixture(); await pending.checkout(); pending.pay('ACH_PENDING', {status:'PENDING'});
  await pending.webhook('evt_ach', 'ACH_PENDING'); pending.time.value += 3600000;
  assert.equal(await pending.lab.sweepExpired(), 0);
  assert.equal((await pending.store.get('capacity')).value.slots['canvas:hoodie'].reserved, 1);
  assert.equal(pending.calls.some(c=>c.method==='DELETE'), false);
});

test('refund reconciliation also handles provider totals net of completed refunds', async () => {
  const f = await fixture(), result = await f.checkout(); const payment = f.pay(); await f.webhook('evt_net_paid');
  payment.total_money = {amount:7000,currency:'USD'}; payment.refunded_money = {amount:1000,currency:'USD'};
  await f.webhook('evt_net_partial');
  const order = (await f.store.get('orders/' + result.body.orderId)).value;
  assert.equal(order.payment.status,'partially_refunded'); assert.equal(order.payment.amountTotal,8000);
  assert.equal(order.payment.amountRefunded,1000);
});

test('Square refund requests retry idempotently and completed refunds update once', async () => {
  const f = await fixture(), result = await f.checkout(); const payment = f.pay(); await f.webhook('evt_paid');
  assert.equal((await f.lab.refund(owner, result.body.orderId, { amountCents: 1000 })).pending, true);
  await f.lab.refund(owner, result.body.orderId, { amountCents: 1000 }); assert.equal(f.refunds.size, 1);
  const refund = [...f.refunds.values()][0]; refund.status = 'COMPLETED'; payment.refunded_money = { amount: 1000, currency: 'USD' };
  const event = { event_id: 'evt_refund', type: 'refund.updated', data: { object: { refund: { id: refund.id } } } };
  await f.http('square-webhook', event, 'POST', { 'x-square-hmacsha256-signature': sign(JSON.stringify(event), f.env) });
  let order = (await f.store.get('orders/' + result.body.orderId)).value;
  assert.equal(order.payment.status, 'partially_refunded'); assert.equal(order.payment.amountRefunded, 1000);
  payment.refunded_money.amount = 8000; await f.webhook('evt_full_refund');
  order = (await f.store.get('orders/' + result.body.orderId)).value; assert.equal(order.payment.status, 'refunded');
  await assert.rejects(() => f.lab.refund(owner, result.body.orderId, { amountCents: 1 }));
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].used, 1);
});

test('Square remains closed without explicit config, launch gates and live permission', async () => {
  const empty = await fixture({ SQUARE_ACCESS_TOKEN: '', SQUARE_ENVIRONMENT: '', SQUARE_SHIPPING_CENTS: '', SQUARE_TAX_MODE: '' });
  assert.equal((await empty.checkout()).status, 503);
  assert(squareConfiguration({}).reasons.length >= 5);
  const previewLive = await fixture({ SQUARE_ENVIRONMENT: 'production', LAB_ALLOW_LIVE: 'true' });
  assert.equal((await previewLive.checkout()).status, 503);
  const live = await fixture({ SQUARE_ENVIRONMENT: 'production', CONTEXT: 'production' });
  assert.equal((await live.checkout()).status, 503);
  const ready = await fixture({ SQUARE_ENVIRONMENT: 'production', CONTEXT: 'production', LAB_ALLOW_LIVE: 'true' });
  assert.equal((await ready.checkout()).status, 503);
  await ready.store.set('settings', { launch: { sizeChartsVerified: true, shippingTaxConfigured: true } });
  assert.equal((await ready.checkout()).status, 200); // Mock HTTP only; no real payment or account access.
});

test('live public readiness reports launch gates and empty stock while sandbox is unaffected', async () => {
  const f=await fixture({SQUARE_ENVIRONMENT:'production',CONTEXT:'production',LAB_ALLOW_LIVE:'true'});
  let status=await f.lab.publicStatus();
  assert.equal(status.checkout.available,false);
  assert(status.checkout.reasons.some(reason=>reason.includes('Size charts')));
  assert(status.checkout.reasons.some(reason=>reason.includes('Shipping and tax')));
  await f.store.set('settings',{launch:{sizeChartsVerified:true,shippingTaxConfigured:true,relicPoliciesPublished:false}});
  await f.store.delete('capacity');
  status=await f.lab.publicStatus();
  assert.equal(status.checkout.available,false);
  assert.deepEqual(status.checkout.reasons,['Product availability has not been configured yet.']);
  await f.store.set('capacity',{slots:{'canvas:hoodie':{limit:2,used:0,reserved:0,open:true}}});
  assert.equal((await f.lab.publicStatus()).checkout.available,true);
  const sandbox=await fixture(); await sandbox.store.delete('capacity');
  assert.equal((await sandbox.lab.publicStatus()).checkout.available,true);
});

test('live last-slot checkout remains retryable after its hold exhausts availability', async () => {
  const f=await fixture({SQUARE_ENVIRONMENT:'production',CONTEXT:'production',LAB_ALLOW_LIVE:'true'});
  await f.store.set('settings',{launch:{sizeChartsVerified:true,shippingTaxConfigured:true,relicPoliciesPublished:false}});
  await f.store.set('capacity',{slots:{'canvas:hoodie':{limit:1,used:0,reserved:0,open:true}}});
  const first=await f.checkout(); assert.equal(first.status,200);
  const status=await f.lab.publicStatus();
  assert.equal(status.slots['canvas:hoodie'].available,0);
  assert.equal(status.checkout.available,true);
  const retry=await f.checkout(); assert.equal(retry.status,200);
  assert.equal(retry.body.duplicate,true); assert.equal(retry.body.orderId,first.body.orderId);
  assert.equal(f.links.size,1);
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].reserved,1);
  assert.equal((await f.checkout('another_buyer_checkout_key_123')).status,409);
});

test('regional shipping uses authoritative $10 US and $25 international rates', async () => {
  const env = {SQUARE_SHIPPING_MODE:'regional',SQUARE_US_SHIPPING_CENTS:'1000',SQUARE_INTERNATIONAL_SHIPPING_CENTS:'2500'};
  const us = await fixture(env);
  assert.deepEqual((await us.lab.publicStatus()).shipping,{mode:'regional',usCents:1000,internationalCents:2500,label:'First-class shipping'});
  assert.equal((await us.checkout()).body.code,'shipping_region_required');
  const request={items:[item],idempotencyKey:'regional_us_checkout_key_123',shippingRegion:'us',shippingCents:1};
  const result=await us.http('checkout',request); assert.equal(result.status,200);
  const body=us.calls.find(c=>c.body?.order).body;
  assert.equal(body.checkout_options.shipping_fee.charge.amount,1000);
  assert.equal(body.checkout_options.shipping_fee.name,'First-class shipping');
  assert.equal(body.pre_populated_data.buyer_address.country,'US');
  assert.equal((await us.store.get('orders/'+result.body.orderId)).value.payment.expectedTotal,8500);
  assert.equal((await us.http('checkout',{...request,shippingRegion:'international'})).body.code,'checkout_changed');
  us.pay(); await us.webhook('evt_region_us');
  assert.equal((await us.store.get('orders/'+result.body.orderId)).value.payment.status,'paid');
  const intl=await fixture(env);
  const international=await intl.http('checkout',{items:[item],idempotencyKey:'regional_intl_checkout_key_123',shippingRegion:'international',shippingCents:0});
  assert.equal(international.status,200);
  assert.equal(intl.calls.find(c=>c.body?.order).body.checkout_options.shipping_fee.charge.amount,2500);
  intl.pay('INTL',{shipping_address:{country:'CA'}}); await intl.webhook('evt_region_intl','INTL');
  assert.equal((await intl.store.get('orders/'+international.body.orderId)).value.payment.status,'paid');
});

test('paid address mismatch or missing country requires review before production', async () => {
  for(const [region,country] of [['us','CA'],['international','US'],['us',null]]) {
    const f=await fixture({SQUARE_SHIPPING_MODE:'regional',SQUARE_US_SHIPPING_CENTS:'1000',SQUARE_INTERNATIONAL_SHIPPING_CENTS:'2500'});
    const result=await f.http('checkout',{items:[item],idempotencyKey:'regional_mismatch_key_12345',shippingRegion:region});
    f.pay('MISMATCH_ADDRESS',{shipping_address:country?{country}:null});
    const event=await f.webhook('evt_address_mismatch','MISMATCH_ADDRESS'); assert.equal(event.body.review,true);
    const order=(await f.store.get('orders/'+result.body.orderId)).value;
    assert.equal(order.payment.status,'review'); assert.equal(order.production.status,null);
    assert.match(order.payment.reviewReason,/shipping country/);
    assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].used,0);
  }
});

test('full refund of a reviewed shipping mismatch releases held capacity without production', async () => {
  const f=await fixture({SQUARE_SHIPPING_MODE:'regional',SQUARE_US_SHIPPING_CENTS:'1000',SQUARE_INTERNATIONAL_SHIPPING_CENTS:'2500'});
  const result=await f.http('checkout',{items:[item],idempotencyKey:'regional_refund_key_12345',shippingRegion:'us'});
  const payment=f.pay('ADDRESS_REVIEW',{shipping_address:{country:'CA'}});
  await f.webhook('evt_address_review','ADDRESS_REVIEW');
  await f.lab.refund(owner,result.body.orderId,{});
  payment.refunded_money={amount:8500,currency:'USD'};
  await f.webhook('evt_address_refunded','ADDRESS_REVIEW');
  await f.webhook('evt_address_refunded_duplicate','ADDRESS_REVIEW');
  const order=(await f.store.get('orders/'+result.body.orderId)).value;
  assert.equal(order.payment.status,'refunded'); assert.equal(order.reservation.state,'released');
  assert.equal(order.production.status,null);
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].reserved,0);
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].used,0);
});

test('unlimited capacity has no fake limit and preserves retry, payment and cancellation counters', async () => {
  const f=await fixture();
  await f.store.set('capacity',{slots:{'canvas:hoodie':{unlimited:true,open:true}}});
  let status=await f.lab.publicStatus();
  assert.equal(status.slots['canvas:hoodie'].unlimited,true); assert.equal(status.slots['canvas:hoodie'].available,null);
  const first=await f.checkout('unlimited_capacity_first_123',[{...item,quantity:5}]);
  assert.equal(first.status,200);
  const retry=await f.checkout('unlimited_capacity_first_123',[{...item,quantity:5}]); assert.equal(retry.body.duplicate,true);
  const second=await f.checkout('unlimited_capacity_second_123',[{...item,quantity:5}]); assert.equal(second.status,200);
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].reserved,10);
  f.pay(); await f.webhook('evt_unlimited_paid'); await f.webhook('evt_unlimited_paid_again');
  await f.lab.cancelOrder(owner,first.body.orderId);
  const slot=(await f.store.get('capacity')).value.slots['canvas:hoodie'];
  assert.equal(slot.used,5); assert.equal(slot.reserved,0); assert.equal(slot.limit,undefined);
  status=await f.lab.publicStatus(); assert.equal(status.slots['canvas:hoodie'].available,null);
});

test('unlimited SKU never depletes stock and refunds do not manufacture inventory', async () => {
  const f=await fixture(),sku='mystery-pack:one-tee:M';
  await f.lab.setStock(owner,sku,undefined,{unlimited:true});
  const packageItem={product:'mystery-pack',package:'one-tee',size:'M',fit:'regular',quantity:2};
  const first=await f.checkout('unlimited_inventory_first_123',[packageItem]); assert.equal(first.status,200);
  assert.equal((await f.checkout('unlimited_inventory_first_123',[packageItem])).body.duplicate,true);
  assert.equal((await f.lab.publicStatus()).skus[sku].available,null);
  const payment=f.pay(); await f.webhook('evt_unlimited_sku_paid');
  let stock=(await f.store.get('inventory')).value.skus[sku];
  assert.equal(stock.onHand,0); assert.equal(stock.reserved,0); assert.equal(stock.unlimited,true);
  await f.lab.refund(owner,first.body.orderId,{});
  payment.refunded_money={...payment.total_money}; await f.webhook('evt_unlimited_sku_refunded');
  stock=(await f.store.get('inventory')).value.skus[sku]; assert.equal(stock.onHand,0); assert.equal(stock.reserved,0);
  const second=await f.checkout('unlimited_inventory_cancel_123',[packageItem]); assert.equal(second.status,200);
  await f.lab.cancelOrder(owner,second.body.orderId);
  assert.equal((await f.store.get('inventory')).value.skus[sku].reserved,0);
});

test('unlimited flags survive admin edits, closed slots stay closed, finite transitions cover holds', async () => {
  const f=await fixture(),sku='mystery-pack:one-tee:M';
  await f.lab.setSlot(owner,'canvas:hoodie',{unlimited:true,limit:null});
  await f.lab.setSlot(owner,'canvas:hoodie',{leadTimeDays:7});
  assert.equal((await f.lab.stock(owner)).slots.find(s=>s.slot==='canvas:hoodie').unlimited,true);
  await f.lab.setSlot(owner,'canvas:hoodie',{open:false});
  const closed=(await f.lab.publicStatus()).slots['canvas:hoodie'];
  assert.equal(closed.unlimited,false); assert.equal(closed.available,0);
  assert.equal((await f.checkout()).status,409);
  await f.lab.setSlot(owner,'canvas:hoodie',{open:true});
  assert.equal((await f.checkout()).status,200);
  await assert.rejects(()=>f.lab.setSlot(owner,'canvas:hoodie',{unlimited:false,limit:0}),e=>e.code==='below_reserved');
  await f.lab.setSlot(owner,'canvas:hoodie',{unlimited:false,limit:1});
  assert.equal((await f.lab.publicStatus()).slots['canvas:hoodie'].available,0);
  await f.lab.setStock(owner,sku,undefined,{unlimited:true});
  await f.lab.setStock(owner,sku,0);
  assert.equal((await f.lab.stock(owner)).skus.find(s=>s.sku===sku).unlimited,true);
  await f.checkout('unlimited_switch_sku_12345',[{product:'mystery-pack',package:'one-tee',size:'M',fit:'regular',quantity:2}]);
  await assert.rejects(()=>f.lab.setStock(owner,sku,1,{unlimited:false}),e=>e.code==='below_reserved');
  await f.lab.setStock(owner,sku,2,{unlimited:false});
  f.pay('FINITE_AFTER_UNLIMITED'); await f.webhook('evt_finite_switch','FINITE_AFTER_UNLIMITED');
  assert.equal((await f.store.get('inventory')).value.skus[sku].onHand,0);
  await assert.rejects(()=>f.lab.setStock(owner,sku,0,{unlimited:'true'}),e=>e.status===400);
  await assert.rejects(()=>f.lab.setSlot(owner,'canvas:hoodie',{unlimited:'true'}),e=>e.status===400);
});

test('unexpected finite stock reduction on an unlimited hold goes to review without negative stock', async () => {
  const f=await fixture(),sku='mystery-pack:one-tee:M';
  await f.lab.setStock(owner,sku,undefined,{unlimited:true});
  const result=await f.checkout('unlimited_corrupt_fixture_123',[{product:'mystery-pack',package:'one-tee',size:'M',fit:'regular',quantity:2}]);
  await f.store.update('inventory',inventory=>{inventory.skus[sku].unlimited=false;inventory.skus[sku].onHand=0;return inventory;});
  f.pay(); await f.webhook('evt_stock_corruption');
  assert.equal((await f.store.get('orders/'+result.body.orderId)).value.payment.status,'review');
  assert.equal((await f.store.get('inventory')).value.skus[sku].onHand,0);
});

test('a payment held for review keeps its buyer, and the owner can approve it', async () => {
  const f = await fixture({ SQUARE_SHIPPING_MODE: 'regional', SQUARE_US_SHIPPING_CENTS: '1000', SQUARE_INTERNATIONAL_SHIPPING_CENTS: '2500' });
  const result = await f.http('checkout', { items: [item], idempotencyKey: 'regional_approve_key_12345', shippingRegion: 'us' });
  f.pay('ABROAD', { shipping_address: { address_line_1: 'Fixture address', country: 'CA' } });
  await f.webhook('evt_abroad', 'ABROAD');
  const id = result.body.orderId, read = async () => (await f.store.get('orders/' + id)).value;
  assert.equal((await read()).payment.status, 'review'); assert.equal((await read()).customer.email, 'buyer@example.test');
  await assert.rejects(() => f.lab.approveReview({ email: 'artist@example.test', role: 'artist' }, id), e => e.status === 403);
  await f.lab.approveReview(owner, id);
  let order = await read();
  assert.equal(order.payment.status, 'paid'); assert.equal(order.payment.approvedBy, owner.email); assert.equal(order.production.status, 'payment_confirmed');
  const slot = (await f.store.get('capacity')).value.slots['canvas:hoodie']; assert.equal(slot.used, 1); assert.equal(slot.reserved, 0);
  // Square repeats its events: the approval stands.
  await f.webhook('evt_abroad_again', 'ABROAD'); order = await read();
  assert.equal(order.payment.status, 'paid'); assert.equal(order.production.history.length, 1);
  await assert.rejects(() => f.lab.approveReview(owner, id), e => e.status === 409);
});

test('a payment whose order record is missing is kept for the studio', async () => {
  const f = await fixture(), result = await f.checkout(); f.pay();
  await f.store.delete('orders/' + result.body.orderId);
  const quiet = console.error; console.error = () => {};
  try { assert.equal((await f.webhook('evt_lost')).status, 200); } finally { console.error = quiet; }
  const [lost] = await f.lab.unmatchedPayments(owner);
  assert.equal(lost.orderId, result.body.orderId); assert.equal(lost.amountCents, 8000); assert.equal(lost.email, 'buyer@example.test');
});

test('a sold-out checkout leaves no order behind and can be retried with the same key', async () => {
  const f = await fixture(), slot = over => f.store.set('capacity', { slots: { 'canvas:hoodie': { limit: 1, used: 0, reserved: 0, open: true, ...over } } });
  await slot({ used: 1 }); assert.equal((await f.checkout()).status, 409);
  const orders = await f.store.list('orders/'); for (const key of orders) assert.equal((await f.store.get(key)).value.payment.status, 'failed');
  await slot({}); assert.equal((await f.checkout()).status, 200);
});

test('the sweep reads open checkouts only, and finds ones from before the index', async () => {
  const f = await fixture(); await f.checkout('fixture_checkout_key_sweep1');
  for (const key of await f.store.list('square-open')) await f.store.delete(key); // as an older version left it
  f.time.value += 3 * 864e5;
  assert.equal(await f.lab.sweepExpired(), 1);
  assert.equal((await f.store.get('capacity')).value.slots['canvas:hoodie'].reserved, 0);
  const [finished] = await f.store.list('orders/'), reads = [], get = f.store.get.bind(f.store); f.store.get = key => { reads.push(key); return get(key); };
  assert.equal((await f.checkout('fixture_checkout_key_sweep2')).status, 200);
  assert.ok(!reads.includes(finished), 'a checkout does not read finished orders');
});

test('a partly refunded order can still be made and sent', async () => {
  const f = await fixture(), result = await f.checkout(); f.pay(); await f.webhook('evt_partial');
  const id = result.body.orderId;
  await f.store.update('orders/' + id, o => { o.payment.status = 'partially_refunded'; o.payment.amountRefunded = 500; return o; });
  await f.lab.recordShipment(owner, id, { carrier: 'USPS', tracking: '1' });
  assert.ok((await f.store.get('orders/' + id)).value.shipment);
});

test('retrying a made-garment checkout is the same order; editing the design first is refused', async () => {
  const f = await fixture(); await f.store.set('capacity', { slots: { 'cut-sew:tee': { limit: 5, used: 0, reserved: 0, open: true } } });
  const sq = [{ x: 0, y: 0 }, { x: 550, y: 0 }, { x: 550, y: 700 }, { x: 0, y: 700 }];
  const project = name => JSON.stringify({ version: 1, kind: 'tshirt', name, fabric: { name: 'Cotton jersey', color: '#000000' }, pieces: [{ id: 'f', points: sq }, { id: 'b', points: sq }], seams: [{ id: 's', a: { pieceId: 'f', edgeIndex: 1 }, b: { pieceId: 'b', edgeIndex: 3 } }], graphics: [] });
  const saved = await f.lab.designs.save({ project: project('One') });
  const items = [{ product: 'made', design: saved.id, kind: 'tshirt', size: 'M', pieces: 2, seams: 1, areaM2: .8, fabric: 'Cotton jersey', color: '#000000' }];
  const a = await f.checkout('fixture_checkout_key_made1', items), b = await f.checkout('fixture_checkout_key_made1', items);
  assert.equal(a.status, 200); assert.equal(b.status, 200); assert.equal(a.body.orderId, b.body.orderId);
  await f.lab.designs.update(saved.id, { key: saved.key, project: project('Two') });
  assert.equal((await f.checkout('fixture_checkout_key_made1', items)).status, 409);
});

test('a preview site cannot reach the live Square account, whatever token it holds', () => {
  const env = { SQUARE_ACCESS_TOKEN: 'x', SQUARE_LOCATION_ID: 'L1', SQUARE_ENVIRONMENT: 'production' };
  assert.equal(createSquare({ env: { ...env, CONTEXT: 'deploy-preview' } }), null);
  assert.equal(createSquare({ env: { ...env, CONTEXT: 'production' } }).mode, 'live');
  assert.equal(createSquare({ env: { ...env, SQUARE_ENVIRONMENT: 'sandbox', CONTEXT: 'deploy-preview' } }).mode, 'test');
});

test('an order of masks only ships within the United States for $5; anything else keeps the shop rates', async () => {
  const env = {SQUARE_SHIPPING_MODE:'regional',SQUARE_US_SHIPPING_CENTS:'1000',SQUARE_INTERNATIONAL_SHIPPING_CENTS:'2500'};
  const mask = id => ({product:'studio-product',productId:id,quantity:1,options:{}});
  const open = async f => f.store.set('capacity',{slots:Object.fromEntries(['canvas:hoodie','studio:lion-mask','studio:jesus-rules-america-mask','studio:mask-pair'].map(s=>[s,{limit:10,used:0,reserved:0,open:true}]))});
  const fee = f => f.calls.filter(c=>c.body?.order).at(-1).body;
  const a = await fixture(env); await open(a);
  assert.equal((await a.http('checkout',{items:[mask('mask-pair')],idempotencyKey:'mask_pair_us_checkout_key_1',shippingRegion:'us'})).status,200);
  assert.equal(fee(a).checkout_options.shipping_fee.charge.amount,500);
  assert.equal(fee(a).order.line_items[0].base_price_money.amount,5500);
  const b = await fixture(env); await open(b);
  assert.equal((await b.http('checkout',{items:[mask('lion-mask'),mask('jesus-rules-america-mask')],idempotencyKey:'mask_two_intl_checkout_key_1',shippingRegion:'international'})).status,200);
  assert.equal(fee(b).checkout_options.shipping_fee.charge.amount,2500);
  assert.deepEqual(fee(b).order.line_items.map(l=>l.base_price_money.amount),[4500,4500]);
  const c = await fixture(env); await open(c);
  assert.equal((await c.http('checkout',{items:[mask('lion-mask'),item],idempotencyKey:'mask_mixed_us_checkout_key_1',shippingRegion:'us'})).status,200);
  assert.equal(fee(c).checkout_options.shipping_fee.charge.amount,1000);
});

const mailEnv = { LAB_NOTIFY_EMAIL: 'owner@example.test', RESEND_API_KEY: 'mail-key-fixture', LAB_PUBLIC_URL: 'https://shop.example.test' };
test('a paid order emails the owner once, without the customer\'s details; no settings, no email', async () => {
  const quiet = await fixture(); await quiet.checkout(); quiet.pay(); await quiet.webhook('evt_quiet');
  assert.equal(quiet.mail.length, 0);
  const f = await fixture(mailEnv), result = await f.checkout(); f.pay();
  await Promise.all([f.webhook('evt_a'), f.webhook('evt_b')]); await f.webhook('evt_c');
  assert.equal(f.mail.length, 1);
  const [m] = f.mail;
  assert.equal(m.url, 'https://api.resend.com/emails'); assert.equal(m.key, 'Bearer mail-key-fixture'); assert.deepEqual(m.to, ['owner@example.test']);
  assert.equal(m.subject, 'New order ' + result.body.orderId + ' · $80');
  assert.match(m.text, /is paid\./); assert.match(m.text, /Paid: \$80/); assert.match(m.text, /https:\/\/shop\.example\.test\/lab-admin/);
  assert.doesNotMatch(m.text, /buyer@example\.test|Fixture address/);
});
test('a failed email never fails the payment and is tried again on the next event; a held payment asks for review', async () => {
  const f = await fixture(mailEnv), result = await f.checkout(); f.pay();
  f.faults.mailFails = true;
  assert.equal((await f.webhook('evt_fail')).status, 200);
  assert.equal((await f.store.get('orders/' + result.body.orderId)).value.payment.status, 'paid');
  f.faults.mailFails = false; await f.webhook('evt_again');
  assert.equal(f.mail.length, 2);
  const g = await fixture(mailEnv), held = await g.checkout(); g.pay('MISMATCH', { total_money: { amount: 1, currency: 'USD' } });
  await g.webhook('evt_m', 'MISMATCH'); await g.webhook('evt_m2', 'MISMATCH');
  assert.equal(g.mail.length, 1); assert.equal(g.mail[0].subject.startsWith('Review needed: ' + held.body.orderId), true);
});

test('the masks are on sale without a studio record, and the studio can still close one', async () => {
  const f = await fixture();
  let slots = (await f.lab.publicStatus()).slots;
  for (const id of ['lion-mask', 'jesus-rules-america-mask', 'mask-pair']) assert.deepEqual(slots['studio:' + id], { available: null, unlimited: true, leadTimeDays: null });
  await f.lab.setSlot(owner, 'studio:lion-mask', { open: false });
  slots = (await f.lab.publicStatus()).slots;
  assert.equal(slots['studio:lion-mask'].available, 0); assert.equal(slots['studio:mask-pair'].unlimited, true);
});

test('a donation ships nothing: no region, no address, no shipping fee, and it is paid without waiting in production', async () => {
  const f = await fixture({ SQUARE_SHIPPING_MODE: 'regional', SQUARE_US_SHIPPING_CENTS: '1000', SQUARE_INTERNATIONAL_SHIPPING_CENTS: '2500' });
  const gift = { product: 'studio-product', productId: 'donation', quantity: 1, options: {}, unitCents: 1 };
  const made = await f.http('checkout', { items: [gift], idempotencyKey: 'donation_checkout_key_1' });
  assert.equal(made.status, 200, JSON.stringify(made.body));
  const sent = f.calls.find(c => c.method === 'POST').body;
  assert.equal(sent.order.line_items[0].base_price_money.amount, 300); assert.equal(sent.checkout_options.ask_for_shipping_address, false); assert.equal(sent.checkout_options.shipping_fee, undefined);
  // The giver may type any amount, cents too: one gift, and no more than Square takes from a card.
  const other = (amount, n, quantity = 1) => f.http('checkout', { items: [{ ...gift, quantity, options: { amount } }], idempotencyKey: 'donation_amount_key_' + n });
  for (const [bad, n, q] of [[50001, 1], [0, 2], [2.505, 3], ['20', 4], [.5, 8], [-5, 5], [1000, 6, 2]]) assert.equal((await other(bad, n, q)).status, 400, String(bad));
  f.pay('GIFT_1', { shipping_address: undefined });
  await f.webhook('evt_gift', 'GIFT_1');
  const order = (await f.store.get('orders/' + made.body.orderId)).value;
  assert.equal(order.payment.status, 'paid'); assert.equal(order.production.status, 'delivered');
  assert.equal((await other(20.55, 10)).status, 200);
  assert.equal(f.calls.filter(c => c.method === 'POST' && c.body.order).at(-1).body.order.line_items[0].base_price_money.amount, 2055);
  assert.equal((await other(12500, 7)).status, 200);
  assert.equal(f.calls.filter(c => c.method === 'POST' && c.body.order).at(-1).body.order.line_items[0].base_price_money.amount, 1250000);
  // With a piece beside it, the order ships like any other.
  assert.equal((await f.http('checkout', { items: [gift, item], idempotencyKey: 'donation_checkout_key_2' })).body.code, 'shipping_region_required');
});
