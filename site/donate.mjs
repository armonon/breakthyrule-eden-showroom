// The $3 donation on the About page: straight to Square's payment page through the shop's own checkout, with nothing to ship.
// The bag is left alone. One key until a checkout opens, so a double press or a retry never opens two.
const button = document.getElementById('donate'), status = document.getElementById('donate-status');
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), b => b.toString(16).padStart(2, '0')).join('');
let key = newKey();
button.onclick = async () => {
  if (button.disabled) return;
  button.disabled = true; status.textContent = 'Opening secure checkout…';
  try {
    const r = await fetch('/api/lab/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: [{ product: 'studio-product', productId: 'donation', quantity: 1, options: {} }], idempotencyKey: key }) });
    const data = await r.json().catch(() => ({}));
    if (['checkout_rejected', 'checkout_finished', 'checkout_collision', 'checkout_changed'].includes(data.code)) key = newKey();
    if (!r.ok || !data.url) throw new Error(data.error || 'Checkout could not be opened. Please try again.');
    location.href = data.url;
  } catch (error) { status.textContent = error instanceof TypeError ? 'Checkout could not be reached. Please try again.' : error.message; button.disabled = false; }
};
addEventListener('pageshow', e => { if (e.persisted) { key = newKey(); button.disabled = false; status.textContent = ''; } });
