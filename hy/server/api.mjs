// hy commerce API. One handler for the Netlify function and the local server.
//
// What is for sale is decided here, not in the pages: a product can be bought only when its offer (set by the
// business in /admin) names a price, a state of "in-stock" or "made-to-order", the fits, colours and sizes on offer,
// and, for stock, units on hand. Everything else in the catalog stays a design in review.
import crypto from 'node:crypto';

export const MAX_LINE_QUANTITY = 10, MAX_LINES = 20, HOLD_MINUTES = 40;
const OFFER_STATES = ['review', 'inquiry', 'made-to-order', 'in-stock'];
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const fail = (status, code, error) => json({ error, code }, status);
const sha256 = value => crypto.createHash('sha256').update(String(value)).digest('hex');
const token = (bytes = 18) => crypto.randomBytes(bytes).toString('base64url');
const orderId = prefix => prefix + '-' + Array.from(crypto.randomBytes(8), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
const cents = value => /^(0|[1-9][0-9]{0,6})$/.test(String(value ?? '')) ? Number(value) : null;
const text = (value, max) => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, ' ').trim().slice(0, max) : '';
const isEmail = value => typeof value === 'string' && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

export const variantId = (productId, fit, color, size) => [productId, fit || '-', color, size].join(':');

export function createApi({ catalog, store, env = {}, fetchImpl = globalThis.fetch, now = () => Date.now() }) {
  const products = new Map(catalog.products.map(p => [p.id, p]));
  const live = env.HY_SITE_MODE === 'live';
  const production = env.CONTEXT === 'production';

  // ---- configuration that must be supplied by the business ----
  function configuration() {
    const reasons = [];
    const shipping = { usCents: cents(env.HY_SHIPPING_US_CENTS), internationalCents: cents(env.HY_SHIPPING_INTERNATIONAL_CENTS) };
    if (shipping.usCents == null) reasons.push('Shipping rates are not configured.');
    if (!['none', 'square-catalog'].includes(env.HY_TAX_MODE) || env.HY_TAX_MODE === 'square-catalog' && !env.SQUARE_TAX_IDS) reasons.push('Tax treatment is not configured.');
    if (!/^https?:\/\//.test(env.HY_PUBLIC_URL || '')) reasons.push('The public site address is not configured.');
    let provider = null;
    if (env.SQUARE_ACCESS_TOKEN && env.SQUARE_LOCATION_ID) {
      provider = 'square';
      if (!['sandbox', 'production'].includes(env.SQUARE_ENVIRONMENT)) reasons.push('The Square environment is not set.');
      if (!env.SQUARE_WEBHOOK_SIGNATURE_KEY || !env.SQUARE_WEBHOOK_URL) reasons.push('Square payment confirmation (webhook) is not configured.');
      if (!production && env.SQUARE_ENVIRONMENT === 'production') reasons.push('Live Square payments are disabled outside production.');
    } else if (!production && env.HY_ALLOW_TEST_GATEWAY === '1') provider = 'test-gateway';
    else reasons.push('No payment provider is connected.');
    const routed = Boolean(env.HY_NOTIFY_WEBHOOK_URL || env.HY_RESEND_API_KEY && env.HY_FROM_EMAIL && env.HY_ORDERS_EMAIL);
    if (!routed && provider !== 'test-gateway') reasons.push('Order routing to the business is not configured.');
    return { provider, reasons, shipping, routed, mode: provider === 'test-gateway' || env.SQUARE_ENVIRONMENT === 'sandbox' ? 'test' : 'live' };
  }

  // ---- offers and stock ----
  const offers = async () => await store.get('offers') || {};
  const stock = async () => await store.get('stock') || {};
  const availableUnits = (record) => Math.max(0, (record?.onHand || 0) - (record?.reserved || 0));
  function purchasable(offer) { return Boolean(offer && ['in-stock', 'made-to-order'].includes(offer.state) && Number.isSafeInteger(offer.priceCents) && offer.priceCents > 0 && (offer.state !== 'made-to-order' || Number.isSafeInteger(offer.leadTimeDays) && offer.leadTimeDays > 0)); }
  function variantsOf(product, offer) {
    const fits = product.fits.length ? product.fits.map(f => f.name).filter(f => offer.fits?.includes(f)) : [null];
    const list = [];
    for (const fit of fits) for (const color of product.colors.filter(c => offer.colors?.includes(c))) for (const size of product.sizes.filter(s => offer.sizes?.includes(s))) list.push({ id: variantId(product.id, fit, color, size), fit, color, size });
    return list;
  }

  async function status() {
    await sweepExpired();
    const config = configuration(), allOffers = await offers(), allStock = await stock(), view = {};
    for (const product of catalog.products) {
      const offer = allOffers[product.id] || { state: 'review' };
      if (live && !product.published) continue;
      const entry = { state: offer.state, bulkTiers: offer.state !== 'review' && offer.bulkTiers?.length ? offer.bulkTiers : null, priceCents: purchasable(offer) ? offer.priceCents : null, leadTimeDays: offer.state === 'made-to-order' ? offer.leadTimeDays ?? null : null, variants: {} };
      if (purchasable(offer)) for (const v of variantsOf(product, offer)) entry.variants[v.id] = offer.state === 'made-to-order' ? { available: null, madeToOrder: true } : { available: availableUnits(allStock[v.id]) };
      view[product.id] = entry;
    }
    return json({ mode: live ? 'live' : 'review', currency: catalog.currency, checkout: { available: config.reasons.length === 0, provider: config.provider, mode: config.mode, reasons: live ? [] : config.reasons }, shipping: config.shipping.usCents == null ? null : config.shipping, limits: { maxLineQuantity: MAX_LINE_QUANTITY, maxLines: MAX_LINES }, offers: view });
  }

  // ---- cart ----
  async function priceCart(items) {
    if (!Array.isArray(items) || !items.length || items.length > MAX_LINES) return { error: 'The bag is empty or has too many lines.' };
    const allOffers = await offers(), lines = [], seen = new Set();
    for (const raw of items) {
      const [productId, fit, color, size] = String(raw?.variantId || '').split(':'), product = products.get(productId), offer = allOffers[productId], quantity = raw?.quantity;
      if (!product || !purchasable(offer) || live && !product.published) return { error: `${product?.name || 'An item'} is not available to buy.` };
      const variant = variantsOf(product, offer).find(v => v.id === variantId(productId, fit === '-' ? null : fit, color, size));
      if (!variant) return { error: `${product.name}: that fit, colour and size is not offered.` };
      if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_LINE_QUANTITY) return { error: `${product.name}: quantity must be 1 to ${MAX_LINE_QUANTITY}. For more, use a bulk request.` };
      if (seen.has(variant.id)) return { error: 'The same item appears twice in the bag.' }; seen.add(variant.id);
      lines.push({ variantId: variant.id, productId, name: product.name + (variant.fit ? ` — ${variant.fit}` : ''), color, size, quantity, unitCents: offer.priceCents, totalCents: offer.priceCents * quantity, state: offer.state, leadTimeDays: offer.state === 'made-to-order' ? offer.leadTimeDays : null });
    }
    return { lines, subtotalCents: lines.reduce((sum, l) => sum + l.totalCents, 0) };
  }

  async function reserve(lines) {
    let short = null;
    await store.update('stock', current => {
      const next = { ...(current || {}) }; short = null;
      for (const line of lines) { if (line.state !== 'in-stock') continue; const record = { onHand: 0, reserved: 0, ...next[line.variantId] }; if (availableUnits(record) < line.quantity) { short = line; return undefined; } next[line.variantId] = { ...record, reserved: record.reserved + line.quantity }; }
      return next;
    });
    return short;
  }
  const settle = (lines, sold) => store.update('stock', current => {
    const next = { ...(current || {}) };
    for (const line of lines) { if (line.state !== 'in-stock') continue; const record = { onHand: 0, reserved: 0, ...next[line.variantId] }; next[line.variantId] = { onHand: Math.max(0, record.onHand - (sold ? line.quantity : 0)), reserved: Math.max(0, record.reserved - line.quantity) }; }
    return next;
  });

  // ---- notifications: order routing to the business and messages to the customer ----
  async function notify(kind, subject, lines, customerEmail) {
    const sent = [], body = lines.join('\n');
    const attempt = async (channel, run) => { try { const response = await run(); sent.push({ channel, ok: response.ok, at: new Date(now()).toISOString() }); } catch { sent.push({ channel, ok: false, at: new Date(now()).toISOString() }); } };
    if (env.HY_NOTIFY_WEBHOOK_URL) await attempt('webhook', () => fetchImpl(env.HY_NOTIFY_WEBHOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, subject, text: body }) }));
    if (env.HY_RESEND_API_KEY && env.HY_FROM_EMAIL) {
      const mail = (to, channel) => attempt(channel, () => fetchImpl('https://api.resend.com/emails', { method: 'POST', headers: { authorization: `Bearer ${env.HY_RESEND_API_KEY}`, 'content-type': 'application/json' }, body: JSON.stringify({ from: env.HY_FROM_EMAIL, to: [to], subject, text: body }) }));
      if (env.HY_ORDERS_EMAIL) await mail(env.HY_ORDERS_EMAIL, 'email-business');
      if (customerEmail) await mail(customerEmail, 'email-customer');
    }
    return sent;
  }
  const money = value => `$${(value / 100).toFixed(2)}`;
  const describe = order => order.lines.map(l => `${l.quantity} × ${l.name}, ${l.color}, ${l.size} — ${money(l.totalCents)}${l.leadTimeDays ? ` (made to order, about ${l.leadTimeDays} days)` : ''}`);

  // ---- orders ----
  async function checkout(request) {
    const config = configuration(); if (config.reasons.length) return fail(503, 'checkout_unavailable', 'Checkout is not open yet.');
    const body = await readJson(request); if (!body) return fail(400, 'invalid_request', 'The request could not be read.');
    if (!/^[A-Za-z0-9_-]{16,80}$/.test(body.idempotencyKey || '')) return fail(400, 'invalid_request', 'Missing request key.');
    if (!isEmail(body.email)) return fail(400, 'invalid_email', 'Enter an email address for the order confirmation.');
    const region = body.shippingRegion === 'international' ? 'international' : 'us';
    if (region === 'international' && config.shipping.internationalCents == null) return fail(400, 'no_shipping', 'International shipping is not offered.');
    const previous = await store.get('idem/' + sha256(body.idempotencyKey)); if (previous) return json({ ...previous, duplicate: true });
    const priced = await priceCart(body.items); if (priced.error) return fail(400, 'invalid_cart', priced.error);
    const short = await reserve(priced.lines); if (short) return fail(409, 'out_of_stock', `${short.name}, ${short.color}, ${short.size} is out of stock.`);
    const id = orderId('HY'), key = token(), shippingCents = region === 'us' ? config.shipping.usCents : config.shipping.internationalCents;
    const order = { id, keyHash: sha256(key), createdAt: new Date(now()).toISOString(), status: 'pending', provider: config.provider, mode: config.mode, email: body.email, note: text(body.note, 500), shippingRegion: region, lines: priced.lines, subtotalCents: priced.subtotalCents, shippingCents, taxMode: env.HY_TAX_MODE, totalBeforeTaxCents: priced.subtotalCents + shippingCents, history: [{ status: 'pending', at: new Date(now()).toISOString() }] };
    const returnUrl = `${env.HY_PUBLIC_URL}/order.html?ref=${id}&key=${key}`;
    let url;
    try {
      if (config.provider === 'test-gateway') url = `${env.HY_PUBLIC_URL}/pay-test.html?ref=${id}&key=${key}`;
      else { const link = await squareLink(order, returnUrl); order.square = { orderId: link.orderId, linkId: link.id }; url = link.url; await store.update('square/' + link.orderId, () => ({ orderId: id })); }
    } catch (error) { await settle(priced.lines, false); return fail(502, 'payment_unavailable', 'The payment provider could not start checkout. Nothing was charged.'); }
    await store.update('orders/' + id, () => order);
    await store.update('pending', current => ({ ...(current || {}), [id]: order.createdAt }));
    const result = { orderId: id, url }; await store.update('idem/' + sha256(body.idempotencyKey), () => result);
    return json(result);
  }

  async function squareLink(order, returnUrl) {
    const host = env.SQUARE_ENVIRONMENT === 'production' ? 'https://connect.squareup.com' : 'https://connect.squareupsandbox.com';
    const taxes = env.HY_TAX_MODE === 'square-catalog' ? env.SQUARE_TAX_IDS.split(',').map((id, i) => ({ uid: 'tax' + i, catalog_object_id: id.trim(), scope: 'ORDER' })) : undefined;
    const response = await fetchImpl(host + '/v2/online-checkout/payment-links', { method: 'POST', headers: { authorization: `Bearer ${env.SQUARE_ACCESS_TOKEN}`, 'content-type': 'application/json', 'square-version': '2026-09-16' }, body: JSON.stringify({
      idempotency_key: order.id,
      order: { location_id: env.SQUARE_LOCATION_ID, reference_id: order.id, taxes, line_items: order.lines.map(l => ({ name: `hy ${l.name}`, variation_name: `${l.color} / ${l.size}`, quantity: String(l.quantity), base_price_money: { amount: l.unitCents, currency: 'USD' } })), service_charges: [{ name: 'Shipping', amount_money: { amount: order.shippingCents, currency: 'USD' }, calculation_phase: 'SUBTOTAL_PHASE', taxable: false }] },
      checkout_options: { redirect_url: returnUrl, ask_for_shipping_address: true, allow_tipping: false }, pre_populated_data: { buyer_email: order.email }, payment_note: `hy ${order.id}` }) });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data?.payment_link?.url) throw new Error('square payment link failed');
    return { id: data.payment_link.id, url: data.payment_link.url, orderId: data.payment_link.order_id };
  }

  async function finish(id, outcome, detail = {}) {
    let changed = null;
    await store.update('orders/' + id, order => { if (!order || order.status !== 'pending') return undefined; changed = { ...order, ...detail, status: outcome, history: [...order.history, { status: outcome, at: new Date(now()).toISOString() }] }; return changed; });
    await store.update('pending', current => { if (!current?.[id]) return undefined; const next = { ...current }; delete next[id]; return next; });
    if (!changed) return null;
    await settle(changed.lines, outcome === 'paid');
    if (outcome === 'paid') {
      const lines = [`Order ${changed.id}`, '', ...describe(changed), '', `Subtotal ${money(changed.subtotalCents)}`, `Shipping ${money(changed.shippingCents)} (${changed.shippingRegion === 'us' ? 'United States' : 'International'})`, changed.note ? `Note: ${changed.note}` : '', changed.mode === 'test' ? 'TEST ORDER: no money was taken.' : ''].filter(l => l !== '');
      const sent = await notify('order', `hy order ${changed.id}`, lines, changed.email);
      await store.update('orders/' + id, order => ({ ...order, notifications: [...(order.notifications || []), ...sent] }));
    }
    return changed;
  }

  async function sweepExpired() {
    // Only orders still waiting for payment are listed in "pending", so this stays cheap however many orders exist.
    const pending = await store.get('pending') || {};
    for (const [id, createdAt] of Object.entries(pending)) if (now() - Date.parse(createdAt) > HOLD_MINUTES * 60000) { await finish(id, 'expired'); return; }
  }

  async function customerOrder(id, key) {
    const order = /^HY-[A-Z2-9]{8}$/.test(id) ? await store.get('orders/' + id) : null;
    if (!order || !key || sha256(key) !== order.keyHash) return fail(404, 'not_found', 'Order not found.');
    return json({ id: order.id, createdAt: order.createdAt, status: order.status, mode: order.mode, lines: order.lines.map(({ name, color, size, quantity, totalCents, leadTimeDays }) => ({ name, color, size, quantity, totalCents, leadTimeDays })), subtotalCents: order.subtotalCents, shippingCents: order.shippingCents, shippingRegion: order.shippingRegion, shipment: order.shipment || null, confirmationSent: Boolean(order.notifications?.some(n => n.channel === 'email-customer' && n.ok)) });
  }

  async function testGateway(action, request) {
    if (configuration().provider !== 'test-gateway') return fail(404, 'not_found', 'Not found.');
    const body = await readJson(request), order = body && await store.get('orders/' + body.ref);
    if (!order || sha256(body.key) !== order.keyHash) return fail(404, 'not_found', 'Order not found.');
    const outcome = { pay: 'paid', abandon: 'cancelled', fail: 'failed' }[action]; if (!outcome) return fail(404, 'not_found', 'Not found.');
    await finish(order.id, outcome); return json({ ok: true, status: (await store.get('orders/' + order.id)).status });
  }

  async function squareWebhook(request) {
    const raw = await request.text(), signature = request.headers.get('x-square-hmacsha256-signature') || '';
    const expected = crypto.createHmac('sha256', env.SQUARE_WEBHOOK_SIGNATURE_KEY || '').update((env.SQUARE_WEBHOOK_URL || '') + raw).digest('base64');
    if (!env.SQUARE_WEBHOOK_SIGNATURE_KEY || signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return fail(401, 'bad_signature', 'Signature check failed.');
    let event; try { event = JSON.parse(raw); } catch { return fail(400, 'invalid_request', 'Bad event.'); }
    const payment = event?.data?.object?.payment; if (!payment?.order_id) return json({ ignored: true });
    const link = await store.get('square/' + payment.order_id); if (!link) return json({ ignored: true });
    const order = await store.get('orders/' + link.orderId); if (!order) return json({ ignored: true });
    if (payment.status === 'COMPLETED') {
      if ((payment.total_money?.amount ?? 0) < order.totalBeforeTaxCents || payment.total_money?.currency !== 'USD') { await store.update('orders/' + order.id, o => ({ ...o, review: 'Payment amount did not match the order.' })); return json({ review: true }); }
      await finish(order.id, 'paid', { payment: { id: payment.id, totalCents: payment.total_money.amount } });
    } else if (['FAILED', 'CANCELED'].includes(payment.status)) await finish(order.id, 'failed');
    return json({ ok: true });
  }

  // ---- bulk quote requests ----
  async function quote(request) {
    const body = await readJson(request); if (!body) return fail(400, 'invalid_request', 'The request could not be read.');
    const name = text(body.name, 120), destination = text(body.destination, 200), timeline = text(body.timeline, 200);
    if (!name) return fail(400, 'invalid_request', 'Enter your name.');
    if (!isEmail(body.email)) return fail(400, 'invalid_email', 'Enter a valid email address.');
    if (!destination) return fail(400, 'invalid_request', 'Enter where the order would ship.');
    if (!Array.isArray(body.lines) || !body.lines.length || body.lines.length > 60) return fail(400, 'invalid_request', 'Add at least one product line.');
    const lines = [];
    for (const raw of body.lines) {
      const product = products.get(raw?.productId), quantity = raw?.quantity;
      if (!product) return fail(400, 'invalid_request', 'A requested product is not in the catalog.');
      const fit = product.fits.length ? product.fits.find(f => f.name === raw.fit)?.name : null;
      if (product.fits.length && !fit || !product.colors.includes(raw.color) || !product.sizes.includes(raw.size)) return fail(400, 'invalid_request', `${product.name}: choose a listed fit, colour and size.`);
      if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100000) return fail(400, 'invalid_request', `${product.name}: enter a quantity.`);
      lines.push({ productId: product.id, name: product.name + (fit ? ` — ${fit}` : ''), fit, color: raw.color, size: raw.size, quantity });
    }
    const hour = Math.floor(now() / 3600000), client = sha256((request.headers.get('x-nf-client-connection-ip') || request.headers.get('x-forwarded-for') || 'local') + hour).slice(0, 24);
    let limited = false; await store.update('rate/quote/' + client, n => { if ((n || 0) >= 10) { limited = true; return undefined; } return (n || 0) + 1; });
    if (limited) return fail(429, 'rate_limited', 'Too many requests. Try again later.');
    const allOffers = await offers(), units = {};
    for (const l of lines) units[l.productId] = (units[l.productId] || 0) + l.quantity;
    let estimateCents = 0; for (const [productId, n] of Object.entries(units)) { const tier = (allOffers[productId]?.bulkTiers || []).filter(t => n >= t.minUnits).pop(); if (!tier) { estimateCents = null; break; } estimateCents += tier.unitCents * n; }
    const id = orderId('HYQ'), record = { id, estimateCents, createdAt: new Date(now()).toISOString(), status: 'new', name, email: body.email, company: text(body.company, 160), destination, timeline, notes: text(body.notes, 2000), lines, units: lines.reduce((s, l) => s + l.quantity, 0) };
    await store.update('quotes/' + id, () => record);
    const sent = await notify('quote', `hy bulk request ${id} — ${record.units} units`, [`Bulk request ${id}`, `${name} <${body.email}>${record.company ? `, ${record.company}` : ''}`, `Ship to: ${destination}`, `Timeline: ${timeline || 'not given'}`, record.estimateCents != null ? `Estimate from quantity pricing: ${money(record.estimateCents)} before shipping and tax` : '', '', ...lines.map(l => `${l.quantity} × ${l.name}, ${l.color}, ${l.size}`), record.notes ? `\nNotes: ${record.notes}` : ''].filter(Boolean));
    await store.update('quotes/' + id, q => ({ ...q, notifications: sent }));
    return json({ quoteId: id, received: true, routed: sent.some(s => s.channel !== 'email-customer' && s.ok), units: record.units });
  }

  // ---- administration ----
  function authorised(request) {
    const supplied = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''), expected = env.HY_ADMIN_TOKEN_SHA256 || '';
    if (!/^[a-f0-9]{64}$/.test(expected) || supplied.length < 20) return false;
    return crypto.timingSafeEqual(Buffer.from(sha256(supplied)), Buffer.from(expected));
  }
  async function admin(path, request) {
    if (!authorised(request)) return fail(401, 'unauthorised', 'Sign in again.');
    const records = async prefix => (await Promise.all((await store.list(prefix)).map(k => store.get(k)))).filter(Boolean).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 200);
    if (request.method === 'GET' && path === 'overview') return json({ configuration: configuration(), mode: live ? 'live' : 'review', store: store.kind, offers: await offers(), stock: await stock(), orders: (await records('orders/')).map(({ keyHash, ...o }) => o), quotes: await records('quotes/') });
    const body = await readJson(request); if (request.method !== 'POST' || !body) return fail(400, 'invalid_request', 'The request could not be read.');
    if (path === 'offer') {
      const product = products.get(body.productId); if (!product) return fail(400, 'invalid_request', 'Unknown product.');
      if (!OFFER_STATES.includes(body.state)) return fail(400, 'invalid_request', 'Unknown offer state.');
      const pick = (given, allowed) => Array.isArray(given) ? allowed.filter(v => given.includes(v)) : [];
      const offer = { state: body.state, priceCents: body.priceCents == null ? null : cents(body.priceCents), leadTimeDays: body.leadTimeDays == null ? null : cents(body.leadTimeDays), fits: pick(body.fits, product.fits.map(f => f.name)), colors: pick(body.colors, product.colors), sizes: pick(body.sizes, product.sizes), bulkTiers: [], updatedAt: new Date(now()).toISOString() };
      // Approved quantity pricing for bulk requests: [{ minUnits, unitCents }], each tier cheaper than the one before.
      if (body.bulkTiers != null) {
        if (!Array.isArray(body.bulkTiers) || body.bulkTiers.length > 8) return fail(400, 'invalid_request', 'Quantity pricing must be a list of up to 8 tiers.');
        const tiers = body.bulkTiers.map(t => ({ minUnits: cents(t?.minUnits), unitCents: cents(t?.unitCents) })).sort((a, b) => a.minUnits - b.minUnits);
        if (tiers.some((t, i) => !t.minUnits || t.minUnits < 2 || !t.unitCents || i && (t.minUnits === tiers[i - 1].minUnits || t.unitCents >= tiers[i - 1].unitCents))) return fail(400, 'invalid_request', 'Each quantity tier needs a minimum of 2 or more units and a lower unit price than the tier before it.');
        offer.bulkTiers = tiers;
      }
      if (['in-stock', 'made-to-order'].includes(offer.state)) {
        if (!offer.priceCents) return fail(400, 'invalid_request', 'A purchasable offer needs a price.');
        if (offer.state === 'made-to-order' && !offer.leadTimeDays) return fail(400, 'invalid_request', 'A made-to-order offer needs a lead time in days.');
        if (!offer.colors.length || !offer.sizes.length || product.fits.length && !offer.fits.length) return fail(400, 'invalid_request', 'Choose the fits, colours and sizes on offer.');
      }
      await store.update('offers', current => ({ ...(current || {}), [product.id]: offer })); return json({ ok: true, offer });
    }
    if (path === 'stock') {
      const [productId, fit, color, size] = String(body.variantId || '').split(':'), product = products.get(productId), onHand = cents(body.onHand);
      if (!product || product.fits.length && !product.fits.some(f => f.name === fit) || !product.colors.includes(color) || !product.sizes.includes(size) || onHand == null) return fail(400, 'invalid_request', 'Unknown variant or quantity.');
      await store.update('stock', current => ({ ...(current || {}), [body.variantId]: { reserved: 0, ...(current || {})[body.variantId], onHand } })); return json({ ok: true });
    }
    if (path === 'order') {
      const order = await store.get('orders/' + body.id); if (!order) return fail(404, 'not_found', 'Order not found.');
      if (body.action === 'fulfil') {
        if (order.status !== 'paid') return fail(409, 'invalid_state', 'Only a paid order can be fulfilled.');
        const shipment = { carrier: text(body.carrier, 60), tracking: text(body.tracking, 120), at: new Date(now()).toISOString() };
        await store.update('orders/' + order.id, o => ({ ...o, status: 'fulfilled', shipment, history: [...o.history, { status: 'fulfilled', at: shipment.at }] }));
        const sent = await notify('shipment', `Your hy order ${order.id} has shipped`, [`Order ${order.id} has been dispatched.`, shipment.carrier ? `Carrier: ${shipment.carrier}` : '', shipment.tracking ? `Tracking: ${shipment.tracking}` : ''].filter(Boolean), order.email);
        await store.update('orders/' + order.id, o => ({ ...o, notifications: [...(o.notifications || []), ...sent] })); return json({ ok: true });
      }
      if (body.action === 'cancel' && order.status === 'pending') { await finish(order.id, 'cancelled'); return json({ ok: true }); }
      return fail(400, 'invalid_request', 'Unknown action for this order.');
    }
    if (path === 'quote') { const found = await store.get('quotes/' + body.id); if (!found || !['new', 'answered', 'closed'].includes(body.status)) return fail(400, 'invalid_request', 'Unknown request or status.'); await store.update('quotes/' + body.id, q => ({ ...q, status: body.status })); return json({ ok: true }); }
    return fail(404, 'not_found', 'Not found.');
  }

  async function readJson(request) { try { const raw = await request.text(); return raw.length > 100000 ? null : JSON.parse(raw); } catch { return null; } }

  return async function handle(request) {
    const url = new URL(request.url), path = url.pathname.replace(/^.*?\/api\//, '').replace(/\/$/, ''), method = request.method;
    try {
      if (method === 'GET' && path === 'status') return await status();
      if (method === 'POST' && path === 'checkout') return await checkout(request);
      if (method === 'POST' && path === 'quote') return await quote(request);
      if (method === 'GET' && path.startsWith('orders/')) return await customerOrder(path.slice(7), url.searchParams.get('key'));
      if (method === 'POST' && path.startsWith('test-gateway/')) return await testGateway(path.slice(13), request);
      if (method === 'POST' && path === 'square-webhook') return await squareWebhook(request);
      if (path.startsWith('admin/')) return await admin(path.slice(6), request);
      return fail(404, 'not_found', 'Not found.');
    } catch (error) { console.error('hy api', path, error); return fail(500, 'server_error', 'Something went wrong. Nothing was charged.'); }
  };
}
