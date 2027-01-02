import { FW27_GRAPHICS, FW27_TURN } from '/labkit/fw27.mjs';
import { PRODUCT_DESIGNS, STUDIO_PRODUCTS } from '/labkit/product-options.mjs';
// The cart: a header button and a drawer on every page of the site. Edits configurations, quantities,
// removes lines, and starts a secure checkout (prices are recomputed on the server).
import { cart, labStatus, money } from '/site/cart-store.mjs?v=site-audit-1';
import { itemSketch } from '/site/garment-sketch.mjs';
import { MAX_QUANTITY, MYSTERY_PACKAGES } from '/labkit/catalog.mjs';
import { usShippingCents } from '/labkit/shipping.mjs';
import { applyMaskDeal, otherMask } from '/labkit/mask-deal.mjs';
let shippingPolicy = null; // the shop's shipping rates, once the status has answered

const h = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); for (const k of kids.flat()) if (k != null) n.append(k); return n; };

// Its spoken name is its visible text plus hidden words ("Cart 0 items in your cart"), so voice control can say "Cart".
const button = h('button', { type: 'button', className: 'cart-button', title: 'Your cart' }, h('span', { textContent: 'Cart' }), h('span', { className: 'cart-count', textContent: '0' }), h('span', { textContent: ' items in your cart', style: 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap' }));
const top = document.querySelector('.site-top');
// The shared header may mount before this module and provide a temporary cart link.
top?.querySelector('a.cart-button')?.remove();
(top?.querySelector('.enter-showroom') || top?.lastChild)?.before(button);

const drawer = h('dialog', { className: 'cart-drawer', id: 'cart-drawer' });
drawer.setAttribute('aria-labelledby', 'cart-title');
const list = h('ol', { className: 'cart-lines' });
const subtotal = h('strong', { className: 'cart-subtotal' });
const note = h('textarea', { id: 'cart-note', maxLength: 500, rows: 2, placeholder: 'A note for the studio (optional)' });
const status = h('p', { className: 'cart-status', role: 'status' });
const checkout = h('button', { type: 'button', className: 'solid big cart-checkout', textContent: 'Checkout' });
const paymentNote = h('p', { className: 'fine', textContent: 'Shipping and any taxes are shown at secure checkout. Card details go directly to the payment provider.' });
const shippingSelect = h('select', { id: 'cart-shipping', name: 'shippingRegion' },
  h('option', { value: '', textContent: 'Choose a destination' }),
  h('option', { value: 'us', textContent: 'United States' }),
  h('option', { value: 'international', textContent: 'International' }));
const shippingField = h('div', { className: 'cart-shipping', hidden: true },
  h('label', { htmlFor: 'cart-shipping', textContent: 'First-class shipping' }), shippingSelect,
  h('p', { className: 'fine', textContent: 'Choose where your order will be shipped. Use an address in that destination at checkout.' }));
const close = h('button', { type: 'button', className: 'cart-close', textContent: '×', title: 'Close cart' });
close.setAttribute('aria-label', 'Close cart');
drawer.append(
  h('header', { className: 'cart-head' }, h('h2', { id: 'cart-title' }, h('small', { textContent: 'The Garment Lab' }), 'Your cart'), close),
  list,
  h('footer', { className: 'cart-foot' },
    h('div', { className: 'cart-row' }, h('span', { textContent: 'Subtotal' }), subtotal),
    paymentNote,
    shippingField,
    h('a', {href:'/returns/',target:'_blank',rel:'noopener',className:'fine',textContent:'All sales final · Shipping, returns & contact ↗'}),
    h('label', { className: 'cart-note' }, h('span', { textContent: 'Note' }), note),
    h('div', { className: 'cart-upsell', id: 'cart-upsell', hidden: true })),
  // Its own foot, so on a short screen it can stay at the bottom while the lines and the options above scroll.
  h('div', { className: 'cart-foot cart-pay' }, status, checkout,
    h('a', { className: 'cart-continue', href: '/lab', textContent: 'Keep building in the Lab ↗' }))
);
document.body.append(drawer);

// Session storage may be blocked, full or contain an interrupted write. Keep this tab usable.
const sessionMemory = new Map();
function sessionRead(key) { if (sessionMemory.has(key)) return sessionMemory.get(key); try { return sessionStorage.getItem(key); } catch { return null; } }
function sessionWrite(key, value) { sessionMemory.set(key, value); try { sessionStorage.setItem(key, value); } catch {} }
note.value = sessionRead('btr-cart-note') || '';
shippingSelect.value = sessionRead('btr-shipping-region') || '';
shippingSelect.addEventListener('change', () => sessionWrite('btr-shipping-region', shippingSelect.value));
note.addEventListener('input', () => sessionWrite('btr-cart-note', note.value));
let checkingOut = false;

function render(view = cart.view()) {
  if (shippingPolicy) configureShipping();
  button.querySelector('.cart-count').textContent = view.count;
  button.classList.toggle('has-items', view.count > 0);
  subtotal.textContent = money(view.subtotalCents);
  checkout.disabled = checkingOut || !view.lines.length;
  if (!view.lines.length) { list.replaceChildren(h('li', { className: 'cart-empty' }, h('p', { textContent: 'Your cart is empty.' }), h('a', { href: '/lab', className: 'ghost', textContent: 'Build a garment' }))); return; }
  list.replaceChildren(...view.lines.map(l => {
    const art = h('div', { className: 'cart-art' }); if(l.item.product==='studio-product'||l.item.productDesign){const p=l.item.product==='studio-product'?STUDIO_PRODUCTS[l.item.productId]:PRODUCT_DESIGNS[l.item.productDesign.id],front=p.core&&FW27_GRAPHICS.includes(l.item.productDesign.graphic)&&l.item.productDesign.graphic;art.append(h('img',{src:l.item.productDesign?.archive?'/archive-01/stills/'+l.item.productDesign.archive+'.webp':front?'/images/breakthyrule/graphics/thumb/'+front+'.webp':p.poster,alt:l.describe.title,loading:'lazy',style:'width:100%;height:100%;object-fit:contain'+(front?';background:#cfc9b8'+(FW27_TURN[front]?';transform:rotate('+FW27_TURN[front]+'deg)':''):'')}));}else art.innerHTML = itemSketch(l.item, l.describe, 'cart-' + l.id);
    const single = (l.item.product === 'garment' && l.item.construction === 'cut-sew') || l.item.product === 'made';
    const pack = l.item.product === 'studio-product' && STUDIO_PRODUCTS[l.item.productId]?.packSize;
    const minus = h('button', { type: 'button', textContent: '−', disabled: single || l.item.quantity <= 1 }); minus.setAttribute('aria-label', pack ? 'One fewer pack' : 'One fewer');
    const plus = h('button', { type: 'button', textContent: '+', disabled: single || l.item.quantity >= MAX_QUANTITY }); plus.setAttribute('aria-label', pack ? 'One more pack' : 'One more');
    minus.onclick = () => cart.setQuantity(l.id, l.item.quantity - 1);
    plus.onclick = () => cart.setQuantity(l.id, l.item.quantity + 1);
    const remove = h('button', { type: 'button', className: 'link', textContent: 'Remove' }); remove.onclick = () => cart.remove(l.id);
    const editable = l.item.product === 'garment' || l.item.product === 'mystery-pack' || l.item.product === 'studio-product' || l.item.product === 'made';
    const referenceId=l.item.sourceDesign||l.item.productDesign?.id;
    const collectionRef=Object.hasOwn(PRODUCT_DESIGNS,referenceId)&&PRODUCT_DESIGNS[referenceId].garment===l.item.garment?referenceId:null;
    const editHref=l.item.product==='made'?'/lab?edit='+encodeURIComponent(l.id)+'#make='+encodeURIComponent(l.item.design):l.item.product==='studio-product'?'/product?item='+encodeURIComponent(l.item.productId)+'&edit='+encodeURIComponent(l.id):collectionRef?'/product?item='+encodeURIComponent(collectionRef)+'&edit='+encodeURIComponent(l.id)+'&nocover=1':'/lab?edit='+encodeURIComponent(l.id)+(l.item.product==='mystery-pack'?'#packages':'#build');
    const edit = l.item.productDesign?.archive ? h('a',{className:'link',href:'/archive-01/'+l.item.productDesign.archive+'/?dye='+encodeURIComponent(l.item.productDesign.dye)+'&fit='+l.item.fit+'&size='+l.item.size+'&hue='+l.item.productDesign.hue+'&saturation='+l.item.productDesign.saturation,textContent:'View'}) : editable ? h('a', { className: 'link', href: editHref, textContent: 'Edit' }) : null;
    return h('li', { className: 'cart-line' }, art,
      h('div', { className: 'cart-info' },
        h('strong', { textContent: l.describe.title }),
        h('ul', { className: 'cart-spec' }, ...l.describe.spec.map(s => h('li', { textContent: s }))),
        h('div', { className: 'cart-controls' },
          h('div', { className: 'qty', role: 'group', ariaLabel: pack ? 'Number of 3-packs' : 'Quantity' }, minus, h('span', { textContent: pack ? l.item.quantity + (l.item.quantity === 1 ? ' pack' : ' packs') : String(l.item.quantity), ariaLive: 'polite' }), plus),
          edit, remove)),
      h('span', { className: 'cart-price', textContent: money(l.totalCents) }));
  }));
}
// Let shoppers browse the packages without suggesting an unavailable size, and only once they are on sale.
let packagesOnSale = false;
function renderUpsell(view = cart.view()) {
  const box = drawer.querySelector('#cart-upsell');
  const show = packagesOnSale && view.lines.length > 0 && !view.lines.some(l => l.item.product === 'mystery-pack');
  box.hidden = !show; if (!show) return;
  const startingPrice = Math.min(...Object.values(MYSTERY_PACKAGES).map(p => p.priceCents));
  box.replaceChildren(h('span', {}, `Mystery packages from ${money(startingPrice)}.`), h('a', { href: '/lab#packages', textContent: 'Explore packages ↗' }));
}
// Masks: one of each in the cart becomes Both Masks ($55 in place of $90), and the cart says so.
const deal = h('p', { className: 'cart-status cart-deal', role: 'status', hidden: true, style: 'margin:0;padding:12px 22px 0' });
list.before(deal);
let dealing = false, dealMade = false;
function maskDeal() {
  if (dealing) return;
  dealing = true; try { if (applyMaskDeal(cart)) dealMade = true; } finally { dealing = false; }
  const lines = cart.view().lines, pair = lines.some(l => l.item.productId === 'mask-pair'), other = otherMask(cart);
  if (!pair) dealMade = false;
  deal.replaceChildren(...(dealMade ? ['Deal added: both masks together are $55, not $90. Your two masks are now one line, Both Masks.']
    : other ? ['Both masks together are $55. ', h('a', { className: 'link', href: '/product?item=' + other, textContent: 'Add ' + STUDIO_PRODUCTS[other].name })] : []));
  deal.hidden = !deal.childNodes.length;
}
cart.subscribe(render); cart.subscribe(renderUpsell); cart.subscribe(maskDeal); maskDeal(); render(); renderUpsell();

function openCart() { if (!drawer.open) drawer.showModal(); status.textContent = ''; }
button.onclick = openCart;
close.onclick = () => drawer.close();
drawer.addEventListener('click', e => { if (e.target === drawer || e.target.closest('a')) drawer.close(); });
document.addEventListener('lab:open-cart', openCart);

// One checkout key per cart state, so a double click or a retry never opens two checkouts.
function checkoutKey(items, orderNote, shippingRegion) {
  const sig = JSON.stringify({ items, orderNote, shippingRegion });
  let saved = null;
  try { saved = JSON.parse(sessionRead('btr-checkout-key') || 'null'); } catch {}
  if (saved && saved.sig === sig && typeof saved.key === 'string' && /^[a-f0-9]{36}$/.test(saved.key)) return saved.key;
  const key = Array.from(crypto.getRandomValues(new Uint8Array(18)), b => b.toString(16).padStart(2, '0')).join('');
  sessionWrite('btr-checkout-key', JSON.stringify({ sig, key }));
  return key;
}
checkout.onclick = async () => {
  if (checkingOut) return;
  const items = JSON.parse(JSON.stringify(cart.items())), orderNote = note.value;
  if (!items.length) return;
  checkingOut = true;
  checkout.disabled = true; status.textContent = 'Opening secure checkout…'; window.btrApple?.(status);
  try {
    const st = await labStatus({ refresh: true });
    if (!st) throw new Error('Ordering could not be reached. Please try again. Your cart is saved on this device.');
    if (st.launch?.relicPoliciesPublished === false && cart.view().lines.some(l => ['mystery-pack', 'relic-box'].includes(l.item.product))) throw new Error('Mystery packages are not on sale yet. Remove the package to check out with the rest of your cart.');
    if (!st.checkout?.available) throw new Error((st.checkout?.reasons?.join(' ') || 'Ordering is currently unavailable.') + ' Your cart is saved on this device.');
    configureShipping(st.shipping);
    const shippingRegion = st.shipping?.mode === 'regional' ? shippingSelect.value : undefined;
    if (st.shipping?.mode === 'regional' && !['us', 'international'].includes(shippingRegion)) {
      shippingSelect.focus();
      throw new Error('Choose your shipping destination before continuing.');
    }
    const r = await fetch('/api/lab/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items, note: orderNote, shippingRegion, idempotencyKey: checkoutKey(items, orderNote, shippingRegion) }) });
    const data = await r.json().catch(() => ({}));
    if (['checkout_rejected', 'checkout_finished', 'checkout_collision', 'checkout_changed'].includes(data.code)) sessionWrite('btr-checkout-key', '');
    if (!r.ok || !data.url) throw new Error(data.error || 'Checkout could not be opened. Your cart is saved; please try again.');
    sessionWrite('btr-last-order', data.orderId);
    // Inside the Eden shop the product page is framed; checkout opens in the whole window.
    (document.documentElement.classList.contains('eden-embed') ? window.top : window).location.href = data.url;
  } catch (e) {
    status.textContent = e.message;
    // A lost response may still have created a checkout. Retry the same cart with the same key.
    checkingOut = false; checkout.disabled = !cart.items().length;
  }
};
// Coming back from the payment page (Back, or a page the browser kept in memory): checkout works again. The same cart
// reuses its key, so this never opens a second checkout.
addEventListener('pageshow', e => { if (!e.persisted) return; checkingOut = false; status.textContent = ''; cart.reload(); render(); });
function configureShipping(shipping = shippingPolicy) {
  shippingPolicy = shipping;
  shippingField.hidden = shipping?.mode !== 'regional';
  if (shippingField.hidden) return;
  shippingSelect.querySelector('[value="us"]').textContent = `United States — ${money(usShippingCents(shipping, cart.items()))}`;
  shippingSelect.querySelector('[value="international"]').textContent = `International — ${money(shipping.internationalCents)}`;
}
labStatus().then(st => {
  configureShipping(st?.shipping);
  packagesOnSale = st?.launch?.relicPoliciesPublished === true; renderUpsell();
  const provider = { square: 'Square', stripe: 'Stripe' }[st?.checkout?.provider];
  if (provider) {
    paymentNote.textContent = `Shipping and any taxes are shown at checkout. Card details are handled securely by ${provider}.`;
    checkout.textContent = `Checkout with ${provider}`;
  }
  if (st?.checkout?.mode === 'test') { const b = h('span', { className: 'test-badge', textContent: 'Test mode — no real charges' }); drawer.querySelector('.cart-head h2').append(b); }
});
