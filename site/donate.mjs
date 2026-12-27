// The donation on the About page: "Donate $3", where the 3 can be typed over with any amount, cents too (the server says so if a card
// cannot take it). Straight to Square's payment page through the shop's own checkout, with nothing to ship; the bag is left alone.
const form = document.getElementById('donate'), input = document.getElementById('donate-amount'), status = document.getElementById('donate-status');
const buttons = form.querySelectorAll('button');
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), b => b.toString(16).padStart(2, '0')).join('');
// One key per amount until a checkout opens, so a double press or a retry never opens two.
let key = newKey(), keyFor = 3, busy = false;
const fit = () => { input.style.width = Math.max(1, input.value.length) + 'ch'; };
// "1,000" is 1000, "20.50" and "20,50" are 20.5. Never drop the point while someone is typing: "20.50" would become 2050.
const dollars = text => { const [whole, part = ''] = text.replace(/,(?=\d{3}(\D|$))/g, '').split(/[.,]/); return Number((whole || '0') + '.' + (part.slice(0, 2) || '0')) || 0; };
const written = n => Number.isInteger(n) ? String(n) : n.toFixed(2);
const tidy = () => { const n = Math.max(1, dollars(input.value) || 3); input.value = written(n); fit(); return n; };
const free = () => { busy = false; for (const b of buttons) b.disabled = false; };
input.addEventListener('focus', () => input.select());
input.addEventListener('input', () => { input.value = input.value.replace(/[^\d.,]/g, ''); fit(); });
input.addEventListener('blur', tidy);
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (busy) return;
  const amount = tidy();
  if (amount !== keyFor) { key = newKey(); keyFor = amount; }
  busy = true; for (const b of buttons) b.disabled = true; status.textContent = 'Opening secure checkout…'; window.btrApple?.(status);
  try {
    const r = await fetch('/api/lab/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: [{ product: 'studio-product', productId: 'donation', quantity: 1, options: { amount } }], idempotencyKey: key }) });
    const data = await r.json().catch(() => ({}));
    if (['checkout_rejected', 'checkout_finished', 'checkout_collision', 'checkout_changed'].includes(data.code)) key = newKey();
    if (!r.ok || !data.url) throw new Error(data.error || 'Checkout could not be opened. Please try again.');
    location.href = data.url;
  } catch (error) { status.textContent = error instanceof TypeError ? 'Checkout could not be reached. Please try again.' : error.message; free(); }
});
addEventListener('pageshow', e => { if (e.persisted) { key = newKey(); free(); status.textContent = ''; } });
tidy();
