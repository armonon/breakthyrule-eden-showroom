// hy storefront. One module for every page; each page's part runs from <body data-page>.
// Prices, availability and what can be bought always come from /api/status, never from the page.
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const page = document.body.dataset.page;
const money = cents => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
const el = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children.filter(c => c != null)); return node; };
const title = value => value[0].toUpperCase() + value.slice(1);

async function api(path, options = {}) {
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch('/api/' + path, { ...options, signal: controller.signal, headers: { 'content-type': 'application/json', ...(options.headers || {}) }, body: options.body ? JSON.stringify(options.body) : undefined });
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, data };
  } catch { return { ok: false, status: 0, data: { error: 'The store could not be reached. Check your connection and try again.' } }; }
  finally { clearTimeout(timer); }
}
let statusPromise;
const status = (fresh = false) => (statusPromise && !fresh) ? statusPromise : (statusPromise = api('status').then(r => r.ok ? r.data : { mode: document.body.dataset.build, unreachable: true, checkout: { available: false, reasons: [] }, offers: {}, shipping: null }));
let catalogPromise;
const catalog = () => catalogPromise ||= fetch('/data/catalog.json').then(r => r.json());

// ---------- bag ----------
const BAG_KEY = 'hy-bag-v1';
const bag = {
  read() { try { const lines = JSON.parse(localStorage.getItem(BAG_KEY) || '[]'); return Array.isArray(lines) ? lines.filter(l => typeof l?.variantId === 'string' && Number.isInteger(l.quantity) && l.quantity > 0) : []; } catch { return []; } },
  write(lines) { try { localStorage.setItem(BAG_KEY, JSON.stringify(lines)); } catch { /* private mode: the bag lasts for this page only */ } this.memory = lines; updateCount(); },
  lines() { return this.memory || (this.memory = this.read()); },
  add(variantId, quantity, max) { const lines = this.lines().map(l => ({ ...l })), found = lines.find(l => l.variantId === variantId); const total = Math.min(max, (found?.quantity || 0) + quantity); if (found) found.quantity = total; else lines.push({ variantId, quantity: total }); this.write(lines); return total; },
  set(variantId, quantity) { this.write(this.lines().map(l => l.variantId === variantId ? { ...l, quantity } : l).filter(l => l.quantity > 0)); },
  clear() { this.write([]); }
};
function updateCount() { const count = $('#bag-count'); if (count) count.textContent = bag.lines().reduce((sum, l) => sum + l.quantity, 0); }
addEventListener('storage', event => { if (event.key === BAG_KEY) { bag.memory = null; updateCount(); } });

function offerLabel(offer) {
  if (!offer || offer.state === 'review') return 'In development';
  if (offer.state === 'inquiry') return 'By bulk request';
  if (offer.priceCents == null) return 'In development';
  return money(offer.priceCents) + (offer.state === 'made-to-order' ? ' · made to order' : '');
}
const variantOf = (productId, fit, color, size) => [productId, fit || '-', color, size].join(':');

// ---------- every page ----------
updateCount();
status().then(state => {
  if (state.mode === 'review') $('#review-bar').hidden = false; else $$('[data-review-only]').forEach(node => node.remove());
  for (const card of $$('.card[data-product]')) {
    const offer = state.offers[card.dataset.product];
    if (state.mode === 'live' && !offer && !state.unreachable) { card.remove(); continue; }
    card.dataset.offer = !offer || offer.state === 'review' ? 'review' : offer.state === 'inquiry' ? 'inquiry' : 'buy';
    const label = $('[data-state]', card); if (label) label.textContent = offerLabel(offer);
  }
  document.dispatchEvent(new CustomEvent('hy:status', { detail: state }));
});
document.addEventListener('keydown', event => { if (event.key === 'Escape') $('.menu[open]')?.removeAttribute('open'); });

// ---------- shop ----------
if (page === 'shop') {
  const form = $('#filters'), cards = $$('#grid .card'), count = $('#result-count'), empty = $('#empty');
  const params = new URLSearchParams(location.search);
  for (const [name, value] of params) if (form.elements[name]) form.elements[name].value = value;
  const apply = () => {
    const f = Object.fromEntries(new FormData(form)), words = (f.q || '').toLowerCase().split(/\s+/).filter(Boolean); let shown = 0;
    for (const card of cards) {
      if (!card.isConnected) continue;
      const ok = (!f.section || card.dataset.section === f.section) && (!f.color || card.dataset.colors.split(' ').includes(f.color)) && (!f.fit || card.dataset.fits.split('|').includes(f.fit)) && (!f.size || card.dataset.sizes.split('|').includes(f.size)) && (!f.state || card.dataset.offer === f.state) && words.every(w => card.dataset.search.includes(w));
      card.hidden = !ok; if (ok) shown++;
    }
    count.textContent = `${shown} ${shown === 1 ? 'product' : 'products'}`; empty.hidden = shown > 0;
    const query = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString(); history.replaceState(null, '', query ? '?' + query : location.pathname);
  };
  form.addEventListener('input', apply); form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('reset', () => setTimeout(apply)); $('#empty-clear').addEventListener('click', () => form.reset());
  document.addEventListener('hy:status', apply); apply();
}

// ---------- product ----------
if (page === 'product') {
  const product = JSON.parse($('#product-data').textContent), form = $('#buy'), add = $('#add'), message = $('#buy-message'), stock = $('#stock'), price = $('#price'), quantity = $('#quantity');
  let state = null;
  const chosen = name => form.elements[name] ? new FormData(form).get(name) : null;
  const showColor = color => { const shown = product.mediaColors.includes(color) ? color : product.mediaColors[0]; for (const gallery of $$('.gallery')) gallery.hidden = gallery.dataset.gallery !== shown; };
  for (const thumb of $$('.thumb')) thumb.addEventListener('click', () => { const gallery = thumb.closest('.gallery'), main = $('.main img', gallery); if (thumb.dataset.srcset) main.srcset = thumb.dataset.srcset; else main.removeAttribute('srcset'); main.src = thumb.dataset.src; main.alt = thumb.dataset.alt; $$('.thumb', gallery).forEach(t => t.setAttribute('aria-pressed', String(t === thumb))); });
  // Keep the same view when the colour changes.
  const syncView = () => { const current = $('.gallery:not([hidden])'); if (!current) return; const view = sessionStorage.getItem('hy-view'); const thumb = view && $(`.thumb[data-view="${view}"]`, current); if (thumb) thumb.click(); };
  document.addEventListener('click', event => { const thumb = event.target.closest('.thumb'); if (thumb && event.isTrusted) sessionStorage.setItem('hy-view', thumb.dataset.view); });

  function render() {
    const fit = chosen('fit'), color = chosen('color'), size = chosen('size'), offer = state?.offers[product.id];
    showColor(color); syncView();
    const fitInfo = product.fits.find(f => f.name === fit); $('#fit-note').textContent = fitInfo ? fitInfo.note : '';
    const buyable = offer && offer.priceCents != null, variants = offer?.variants || {};
    // Disable every option that leads to no purchasable variant, given the other two choices.
    if (buyable) for (const input of $$('input[type=radio]', form)) {
      const pick = { fit, color, size, [input.name]: input.value };
      const exists = Object.keys(variants).some(id => { const [, f, c, s] = id.split(':'); return (input.name === 'fit' ? f === input.value : true) && (input.name === 'color' ? c === input.value : true) && (input.name === 'size' ? s === input.value && (!pick.color || c === pick.color) && (!product.fits.length || f === pick.fit) : true); });
      const v = input.name === 'size' && pick.color ? variants[variantOf(product.id, pick.fit, pick.color, input.value)] : null;
      input.disabled = !exists || Boolean(v && v.available === 0);
      if (input.disabled && input.checked) input.checked = false;
    }
    price.replaceChildren(buyable ? money(offer.priceCents) : offerLabel(offer));
    if (buyable && state.shipping) price.append(el('small', {}, 'Shipping is added at checkout.'));
    quantity.max = state?.limits?.maxLineQuantity || 10;
    let can = false, text = '';
    if (!state) text = '';
    else if (state.unreachable) text = 'Availability could not be loaded. Reload to try again.';
    else if (!offer || offer.state === 'review') text = 'This product is in development and is not for sale yet.';
    else if (offer.state === 'inquiry') text = 'Available by bulk request.';
    else if (!buyable) text = 'Not available to buy yet.';
    else if (!chosen('size') || (product.fits.length && !chosen('fit')) || !chosen('color')) text = 'Choose ' + [product.fits.length && !chosen('fit') && 'a fit', !chosen('color') && 'a colour', !chosen('size') && 'a size'].filter(Boolean).join(' and ') + '.';
    else {
      const variant = variants[variantOf(product.id, chosen('fit'), chosen('color'), chosen('size'))];
      if (!variant) text = 'That combination is not offered.';
      else if (variant.madeToOrder) { can = true; text = `Made to order: about ${offer.leadTimeDays} days to make, then shipping.`; }
      else if (variant.available > 0) { can = true; text = variant.available <= 3 ? `Ready to ship. ${variant.available} left.` : 'Ready to ship.'; quantity.max = Math.min(quantity.max, variant.available); }
      else text = 'Out of stock in this size.';
      if (can && !state.checkout.available) { can = false; text += ' Checkout is not open yet.'; }
    }
    stock.textContent = text; add.disabled = !can;
    $('.buy-row').hidden = !buyable; $('.bulk-link').hidden = false;
    const delivery = $('#delivery');
    if (buyable && state.shipping) { delivery.hidden = false; $('#delivery-text').replaceChildren(el('p', {}, `Shipping: ${money(state.shipping.usCents)} within the United States${state.shipping.internationalCents != null ? `, ${money(state.shipping.internationalCents)} international` : ''}.`), el('p', {}, el('a', { href: '/returns.html' }, 'Returns'))); } else delivery.hidden = true;
  }
  form.addEventListener('change', () => { message.textContent = ''; render(); });
  form.addEventListener('submit', event => {
    event.preventDefault(); if (add.disabled) return;
    const id = variantOf(product.id, chosen('fit'), chosen('color'), chosen('size')), wanted = Math.max(1, Math.min(Number(quantity.max) || 10, parseInt(quantity.value, 10) || 1));
    const total = bag.add(id, wanted, Number(quantity.max) || 10);
    message.replaceChildren(`Added. ${total} in your bag. `, el('a', { href: '/bag.html' }, 'View bag'));
  });
  document.addEventListener('hy:status', event => { state = event.detail; render(); }); render();

  // 3D inspection: three.js and the model load only after the button is pressed.
  const view3d = $('#view3d'), viewer = $('#viewer');
  if (view3d && viewer) {
    let close = null;
    const shut = () => { close?.(); close = null; viewer.hidden = true; showColor(chosen('color')); view3d.hidden = false; view3d.focus(); };
    view3d.addEventListener('click', async () => {
      const colors = view3d.dataset.modelColors.split(' '), color = colors.includes(chosen('color')) ? chosen('color') : colors[0];
      view3d.hidden = true; $$('.gallery').forEach(g => { g.hidden = true; }); viewer.hidden = false;
      const stage = $('#viewer-stage'); stage.replaceChildren(el('p', { className: 'viewer-loading' }, 'Loading 3D model…'));
      try { const { open } = await import('/js/viewer.js'); close = await open(stage, view3d.dataset.model.replace('{color}', color), { label: `${product.name} in ${color}`, onClose: () => { close = null; shut(); } }); }
      catch { stage.replaceChildren(el('p', { className: 'viewer-loading' }, 'The 3D view could not load on this device. The images show every side.')); }
    });
    $('#viewer-close').addEventListener('click', shut);
    form.addEventListener('change', event => { if (event.target.name === 'color' && !viewer.hidden) { shut(); view3d.click(); } });
  }
}

// ---------- bag ----------
if (page === 'bag') {
  const list = $('#bag-lines'), form = $('#checkout'), error = $('#checkout-error'), button = $('#checkout-button');
  async function render() {
    const [state, cat] = await Promise.all([status(), catalog()]), lines = bag.lines();
    $('#bag-empty').hidden = lines.length > 0; $('#bag').hidden = lines.length === 0; if (!lines.length) return;
    let subtotal = 0, blocked = false; list.replaceChildren();
    for (const line of lines) {
      const [productId, fit, color, size] = line.variantId.split(':'), product = cat.products.find(p => p.id === productId), offer = state.offers[productId], variant = offer?.variants?.[line.variantId];
      const available = Boolean(product && offer?.priceCents != null && variant && (variant.madeToOrder || variant.available >= line.quantity));
      if (!available) blocked = true; else subtotal += offer.priceCents * line.quantity;
      const quantity = el('input', { type: 'number', min: 1, max: variant?.available ?? state.limits?.maxLineQuantity ?? 10, value: line.quantity, ariaLabel: `Quantity, ${product?.name || 'item'}` });
      quantity.addEventListener('change', () => { bag.set(line.variantId, Math.max(1, Math.min(Number(quantity.max) || 10, parseInt(quantity.value, 10) || 1))); render(); });
      const remove = el('button', { type: 'button', className: 'link' }, 'Remove'); remove.addEventListener('click', () => { bag.set(line.variantId, 0); render(); });
      const img = el('img', { src: product ? product.image.replace(/\/[a-z]+-([\w-]+\.\w+)$/, `/${color}-$1`) : '', alt: '', width: 96, height: 120 });
      list.append(el('li', { className: 'bag-line' }, el('span', { className: 'tile' }, img),
        el('div', {}, el('h2', {}, el('a', { href: product ? `/product/${product.slug}.html` : '/shop.html' }, (product?.name || 'Unavailable item') + (fit !== '-' ? ` — ${fit}` : ''))), el('p', {}, `${title(color)} · ${size}`),
          el('p', {}, !available ? (variant && !variant.madeToOrder ? `Only ${variant.available} available. Lower the quantity or remove this line.` : 'No longer available. Remove this line to check out.') : variant.madeToOrder ? `Made to order: about ${offer.leadTimeDays} days, then shipping.` : 'Ready to ship.'),
          el('div', { className: 'controls' }, quantity, remove)),
        el('span', { className: 'amount' }, available ? money(offer.priceCents * line.quantity) : '')));
    }
    const international = form.elements.shippingRegion.value === 'international', shipping = state.shipping ? (international ? state.shipping.internationalCents : state.shipping.usCents) : null;
    $('#region').hidden = !state.shipping || state.shipping.internationalCents == null;
    $('#bag-subtotal').textContent = money(subtotal); $('#bag-shipping').textContent = shipping == null ? 'Not set' : money(shipping); $('#bag-total').textContent = shipping == null ? money(subtotal) : money(subtotal + shipping);
    button.disabled = blocked || !state.checkout.available;
    error.textContent = blocked ? 'Fix the lines marked above to continue.' : !state.checkout.available ? 'Checkout is not open yet.' : '';
  }
  form.addEventListener('change', event => { if (event.target.name === 'shippingRegion') render(); });
  form.addEventListener('submit', async event => {
    event.preventDefault(); const data = new FormData(form), email = String(data.get('email') || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { error.textContent = 'Enter an email address for your order confirmation.'; form.elements.email.focus(); return; }
    const signature = JSON.stringify(bag.lines()); let saved = null; try { saved = JSON.parse(sessionStorage.getItem('hy-checkout-key') || 'null'); } catch { /* ignore */ }
    const key = saved?.signature === signature ? saved.key : crypto.randomUUID().replace(/-/g, '') + Date.now().toString(36);
    try { sessionStorage.setItem('hy-checkout-key', JSON.stringify({ signature, key })); } catch { /* ignore */ }
    button.disabled = true; button.textContent = 'Starting checkout…'; error.textContent = '';
    const result = await api('checkout', { method: 'POST', body: { items: bag.lines(), email, note: data.get('note'), shippingRegion: data.get('shippingRegion'), idempotencyKey: key } });
    if (result.ok && result.data.url) { try { sessionStorage.setItem('hy-pending-order', result.data.orderId); } catch { /* ignore */ } location.assign(result.data.url); return; }
    button.textContent = 'Checkout'; error.textContent = result.data.error || 'Checkout could not start. Nothing was charged.'; await status(true); render();
  });
  render();
}

// ---------- order status ----------
if (page === 'order') {
  const params = new URLSearchParams(location.search), box = $('#order'), ref = params.get('ref'), key = params.get('key');
  const words = { pending: 'Waiting for payment', paid: 'Paid. We have your order.', fulfilled: 'Shipped', cancelled: 'Cancelled. Nothing was charged.', failed: 'Payment did not go through. Nothing was charged.', expired: 'Checkout expired. Nothing was charged.' };
  async function load(attempt = 0) {
    const result = await api(`orders/${encodeURIComponent(ref)}?key=${encodeURIComponent(key)}`);
    if (!result.ok) { box.replaceChildren(el('p', {}, result.status === 404 ? 'We could not find that order. Check the link in your confirmation.' : result.data.error)); return; }
    const order = result.data;
    if (order.status === 'paid' || order.status === 'fulfilled') { try { if (sessionStorage.getItem('hy-pending-order') === order.id) { bag.clear(); sessionStorage.removeItem('hy-pending-order'); sessionStorage.removeItem('hy-checkout-key'); } } catch { /* ignore */ } }
    box.replaceChildren(...[el('h2', {}, `Order ${order.id}`), el('p', {}, words[order.status] || order.status, order.mode === 'test' ? ' (Test order: no money was taken.)' : ''),
      el('ul', {}, ...order.lines.map(l => el('li', {}, `${l.quantity} × ${l.name}, ${l.color}, ${l.size} — ${money(l.totalCents)}${l.leadTimeDays ? ` · made to order, about ${l.leadTimeDays} days` : ''}`))),
      el('p', {}, `Subtotal ${money(order.subtotalCents)} · Shipping ${money(order.shippingCents)}`),
      order.shipment ? el('p', {}, `Shipped${order.shipment.carrier ? ` with ${order.shipment.carrier}` : ''}${order.shipment.tracking ? `, tracking ${order.shipment.tracking}` : ''}.`) : null,
      order.confirmationSent ? el('p', {}, 'A confirmation was sent to your email.') : el('p', {}, 'Keep this page\'s address: it is your link to this order.'),
      order.status === 'failed' || order.status === 'cancelled' || order.status === 'expired' ? el('p', {}, el('a', { className: 'button', href: '/bag.html' }, 'Back to your bag')) : null].filter(Boolean));
    if (order.status === 'pending' && attempt < 20) setTimeout(() => load(attempt + 1), 3000);
  }
  if (ref && key) load();
}

// ---------- test payment ----------
if (page === 'pay-test') {
  const params = new URLSearchParams(location.search), ref = params.get('ref'), key = params.get('key');
  for (const button of $$('#pay-actions button')) button.addEventListener('click', async () => {
    $$('#pay-actions button').forEach(b => b.disabled = true);
    const result = await api('test-gateway/' + button.dataset.action, { method: 'POST', body: { ref, key } });
    if (result.ok) location.assign(`/order.html?ref=${encodeURIComponent(ref)}&key=${encodeURIComponent(key)}`); else { $('#pay-error').textContent = result.data.error || 'This is not a test build.'; $$('#pay-actions button').forEach(b => b.disabled = false); }
  });
}

// ---------- bulk ----------
if (page === 'bulk') {
  const products = JSON.parse($('#bulk-data').textContent), holder = $('#bulk-lines'), form = $('#bulk'), error = $('#bulk-error'), total = $('#bulk-total');
  const select = (label, values, names = v => v) => { const s = el('select', { ariaLabel: label }, ...values.map(v => el('option', { value: v }, names(v)))); return el('label', {}, label, s); };
  function addLine(productId) {
    const row = el('div', { className: 'bulk-line' }), product = select('Product', products.map(p => p.id), id => products.find(p => p.id === id).name), quantity = el('label', {}, 'Quantity', el('input', { type: 'number', min: 1, max: 100000, value: 12, inputMode: 'numeric' }));
    const remove = el('button', { type: 'button', className: 'link' }, 'Remove'); remove.addEventListener('click', () => { row.remove(); sum(); });
    const fill = () => { const p = products.find(x => x.id === $('select', product).value); row.replaceChildren(product, p.fits.length ? select('Fit', p.fits) : el('span'), select('Colour', p.colors, title), select('Size', p.sizes), quantity, remove); };
    if (productId && products.some(p => p.id === productId)) $('select', product).value = productId;
    $('select', product).addEventListener('change', fill); fill(); holder.append(row); sum();
  }
  const readLines = () => $$('.bulk-line', holder).map(row => { const [productId, ...rest] = $$('select', row).map(s => s.value), p = products.find(x => x.id === productId); const fit = p.fits.length ? rest.shift() : null; return { productId, fit, color: rest[0], size: rest[1], quantity: parseInt($('input', row).value, 10) }; });
  const tiers = {};
  status().then(state => { for (const [id, offer] of Object.entries(state.offers)) if (offer.bulkTiers?.length) tiers[id] = offer.bulkTiers; sum(); });
  const tierFor = (productId, units) => (tiers[productId] || []).filter(t => units >= t.minUnits).sort((a, b) => b.minUnits - a.minUnits)[0];
  const sum = () => { const lines = readLines(), units = lines.reduce((n, l) => n + (l.quantity > 0 ? l.quantity : 0), 0);
    // Quantity pricing counts all units of the same product across colours and sizes.
    const perProduct = {}; for (const l of lines) if (l.quantity > 0) perProduct[l.productId] = (perProduct[l.productId] || 0) + l.quantity;
    let estimate = 0, priced = true; for (const [id, n] of Object.entries(perProduct)) { const tier = tierFor(id, n); if (tier) estimate += tier.unitCents * n; else priced = false; }
    $$('.bulk-line', holder).forEach((row, i) => { const l = lines[i], have = l ? perProduct[l.productId] || 0 : 0, tier = l && tierFor(l.productId, have), next = l && (tiers[l.productId] || []).find(t => t.minUnits > have), note = $('.tier-note', row) || row.appendChild(el('p', { className: 'tier-note' })); note.textContent = tier ? `${money(tier.unitCents)} each at ${tier.minUnits}+ units` + (next ? ` · ${money(next.unitCents)} at ${next.minUnits}+` : '') : next ? `Quantity pricing from ${next.minUnits} units: ${money(next.unitCents)} each` : ''; });
    $('#bulk-estimate').textContent = Object.keys(perProduct).length && priced ? `Estimated ${money(estimate)} before shipping and tax. The quote confirms the final price.` : ''; total.textContent = `${units} ${units === 1 ? 'unit' : 'units'} across ${$$('.bulk-line', holder).length} ${$$('.bulk-line', holder).length === 1 ? 'line' : 'lines'}`; };
  holder.addEventListener('input', sum); $('#bulk-add').addEventListener('click', () => addLine());
  addLine(new URLSearchParams(location.search).get('product'));
  form.addEventListener('submit', async event => {
    event.preventDefault(); const data = Object.fromEntries(new FormData(form)), lines = readLines();
    const problem = !lines.length ? 'Add at least one product line.' : lines.some(l => !(l.quantity > 0)) ? 'Enter a quantity on every line.' : !data.destination.trim() ? 'Enter where the order would ship.' : !data.name.trim() ? 'Enter your name.' : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email.trim()) ? 'Enter a valid email address.' : '';
    if (problem) { error.textContent = problem; return; }
    const button = $('button[type=submit]', form); button.disabled = true; error.textContent = '';
    const result = await api('quote', { method: 'POST', body: { ...data, email: data.email.trim(), lines } }); button.disabled = false;
    if (!result.ok) { error.textContent = result.data.error || 'The request could not be sent.'; return; }
    form.hidden = true; const done = $('#bulk-done'); done.hidden = false;
    $('#bulk-done-text').textContent = `Your request ${result.data.quoteId} for ${result.data.units} units is saved${result.data.routed ? ' and has been sent to the team' : ''}. We will reply to ${data.email.trim()}.`; done.focus();
  });
}

// ---------- admin ----------
if (page === 'admin') {
  const login = $('#admin-login'), root = $('#admin'), problem = $('#admin-error'); let token = '';
  const call = (path, body) => api('admin/' + path, { method: body ? 'POST' : 'GET', body, headers: { authorization: 'Bearer ' + token } });
  const checks = (name, values, on) => el('div', { className: 'checks' }, ...values.map(v => el('label', {}, el('input', { type: 'checkbox', name, value: v, checked: on.includes(v) }), v)));
  async function render() {
    const [{ data, ok }, cat] = await Promise.all([call('overview'), catalog()]);
    if (!ok) { problem.textContent = data.error || 'That token was not accepted.'; return; }
    login.hidden = true; root.hidden = false;
    const offers = el('table', {}, el('thead', {}, el('tr', {}, ...['Product', 'State', 'Price (cents)', 'Lead days', 'Fits', 'Colours', 'Sizes', 'Bulk pricing', ''].map(h => el('th', {}, h)))), el('tbody', {}, ...cat.products.map(p => {
      const o = data.offers[p.id] || { state: 'review', fits: [], colors: [], sizes: [] }, row = el('tr', {}), state = el('select', {}, ...['review', 'inquiry', 'made-to-order', 'in-stock'].map(s => el('option', { value: s, selected: s === o.state }, s)));
      const price = el('input', { type: 'number', min: 0, value: o.priceCents ?? '' }), lead = el('input', { type: 'number', min: 0, value: o.leadTimeDays ?? '' }), note = el('span');
      const tiersInput = el('input', { placeholder: 'units:cents, …', title: 'Quantity pricing for bulk requests, e.g. 24:3000, 100:2600 (24+ units at $30.00, 100+ at $26.00)', value: (o.bulkTiers || []).map(t => `${t.minUnits}:${t.unitCents}`).join(', ') });
      const save = el('button', { className: 'button', type: 'button' }, 'Save');
      save.addEventListener('click', async () => { const picked = name => $$(`input[name=${name}]:checked`, row).map(i => i.value); const r = await call('offer', { productId: p.id, state: state.value, priceCents: price.value === '' ? null : Number(price.value), leadTimeDays: lead.value === '' ? null : Number(lead.value), fits: picked('fits'), colors: picked('colors'), sizes: picked('sizes'), bulkTiers: tiersInput.value.split(',').map(t => t.trim()).filter(Boolean).map(t => { const [minUnits, unitCents] = t.split(':').map(Number); return { minUnits, unitCents }; }) }); note.textContent = r.ok ? ' Saved' : ' ' + r.data.error; if (r.ok) render(); });
      row.append(el('td', {}, p.name), el('td', {}, state), el('td', {}, price), el('td', {}, lead), el('td', {}, checks('fits', p.fits, o.fits || [])), el('td', {}, checks('colors', p.colors, o.colors || [])), el('td', {}, checks('sizes', p.sizes, o.sizes || [])), el('td', {}, tiersInput), el('td', {}, save, note)); return row; })));
    const stockRows = []; for (const p of cat.products) { const o = data.offers[p.id]; if (o?.state !== 'in-stock') continue; for (const fit of p.fits.length ? o.fits : ['-']) for (const color of o.colors) for (const size of o.sizes) { const id = [p.id, fit, color, size].join(':'), record = data.stock[id] || { onHand: 0, reserved: 0 }, input = el('input', { type: 'number', min: 0, value: record.onHand }), save = el('button', { className: 'button', type: 'button' }, 'Set'); save.addEventListener('click', async () => { await call('stock', { variantId: id, onHand: Number(input.value) }); render(); }); stockRows.push(el('tr', {}, el('td', {}, `${p.name}${fit !== '-' ? ' — ' + fit : ''}, ${color}, ${size}`), el('td', {}, input), el('td', {}, String(record.reserved)), el('td', {}, save))); } }
    const orders = data.orders.map(o => { const cells = [o.id, o.createdAt.slice(0, 16).replace('T', ' '), o.status + (o.mode === 'test' ? ' (test)' : '') + (o.review ? ' — REVIEW: ' + o.review : ''), o.email, o.lines.map(l => `${l.quantity} × ${l.name}, ${l.color}, ${l.size}`).join('; '), money(o.subtotalCents + o.shippingCents)].map(c => el('td', {}, c)); const action = el('td', {}); if (o.status === 'paid') { const carrier = el('input', { placeholder: 'Carrier' }), tracking = el('input', { placeholder: 'Tracking' }), ship = el('button', { className: 'button', type: 'button' }, 'Mark shipped'); ship.addEventListener('click', async () => { await call('order', { id: o.id, action: 'fulfil', carrier: carrier.value, tracking: tracking.value }); render(); }); action.append(carrier, tracking, ship); } else if (o.shipment) action.append(`${o.shipment.carrier} ${o.shipment.tracking}`); return el('tr', {}, ...cells, action); });
    const quotes = data.quotes.map(q => { const status = el('select', {}, ...['new', 'answered', 'closed'].map(s => el('option', { value: s, selected: s === q.status }, s))); status.addEventListener('change', () => call('quote', { id: q.id, status: status.value })); return el('tr', {}, ...[q.id, q.createdAt.slice(0, 10), `${q.name} <${q.email}>${q.company ? ', ' + q.company : ''}`, q.destination, q.timeline, q.lines.map(l => `${l.quantity} × ${l.name}, ${l.color}, ${l.size}`).join('; ') + (q.notes ? ` — ${q.notes}` : '')].map(c => el('td', {}, c)), el('td', {}, status)); });
    const table = (heads, rows, none) => rows.length ? el('div', { className: 'table-wrap' }, el('table', {}, el('thead', {}, el('tr', {}, ...heads.map(h => el('th', {}, h)))), el('tbody', {}, ...rows))) : el('p', { className: 'empty' }, none);
    root.replaceChildren(el('div', { className: 'admin-grid' },
      el('section', {}, el('h2', {}, 'Launch checks'), el('p', {}, `Site mode: ${data.mode}. Payment: ${data.configuration.provider || 'not connected'} (${data.configuration.mode}). Order routing: ${data.configuration.routed ? 'configured' : 'not configured'}. Storage: ${data.store}.`), data.configuration.reasons.length ? el('ul', {}, ...data.configuration.reasons.map(r => el('li', {}, r))) : el('p', {}, 'Checkout is open.')),
      el('section', {}, el('h2', {}, 'Offers'), el('p', {}, 'A product can be bought only when its state is in-stock or made-to-order, with a price and the fits, colours and sizes ticked. Bulk pricing (optional) is shown on the bulk page as an estimate: units:cents per tier, each tier cheaper than the last.'), el('div', { className: 'table-wrap' }, offers)),
      el('section', {}, el('h2', {}, 'Stock'), table(['Variant', 'On hand', 'Held in checkout', ''], stockRows, 'No in-stock offers yet.')),
      el('section', {}, el('h2', {}, 'Orders'), table(['Order', 'Placed', 'Status', 'Email', 'Items', 'Total', 'Shipment'], orders, 'No orders yet.')),
      el('section', {}, el('h2', {}, 'Bulk requests'), table(['Request', 'Date', 'From', 'Ship to', 'Timeline', 'Lines', 'Status'], quotes, 'No bulk requests yet.'))));
  }
  login.addEventListener('submit', event => { event.preventDefault(); token = new FormData(login).get('token'); problem.textContent = ''; render(); });
}
