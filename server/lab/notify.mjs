// Tells the owner by email that an order was paid (or is held for review).
// Sent through Resend's API with a key only the server holds, so nobody outside can forge a notice.
// Off until both LAB_NOTIFY_EMAIL (who to tell) and RESEND_API_KEY are set. It never throws: a failed email must not
// fail the payment notification that carried it. The customer's address and email stay out of the message;
// they are in the studio.
const money = cents => '$' + (cents / 100).toFixed(2).replace(/\.00$/, '');

export function saleMessage(order, kind, publicUrl) {
  const review = kind === 'review', paid = order.payment?.amountTotal;
  const lines = (order.items || []).map(item => '- ' + (item.describe?.title || 'Piece') + (item.quantity > 1 ? ' × ' + item.quantity : '') + (Number.isFinite(item.totalCents) ? ' — ' + money(item.totalCents) : ''));
  const text = [
    review ? 'A payment for order ' + order.id + ' is held for your review.' : 'Order ' + order.id + ' is paid.',
    ...(review && order.payment?.reviewReason ? ['Why: ' + order.payment.reviewReason] : []),
    '', ...lines, '',
    ...(Number.isFinite(order.subtotalCents) ? ['Pieces: ' + money(order.subtotalCents)] : []),
    ...(order.shipping && order.shipping.mode !== 'none' ? ['Shipping (' + (order.shipping.region === 'us' ? 'United States' : order.shipping.region === 'international' ? 'international' : 'flat') + '): ' + money(order.shipping.amountCents || 0)] : []),
    ...(Number.isFinite(paid) ? ['Paid: ' + money(paid)] : []),
    ...(order.customerNote ? ['', 'Note from the customer: ' + order.customerNote] : []),
    '', 'Address and details are in the studio: ' + String(publicUrl || '').replace(/\/$/, '') + '/lab-admin'
  ].join('\n');
  const subject = (review ? 'Review needed: ' : 'New order ') + order.id + (Number.isFinite(paid) ? ' · ' + money(paid) : '');
  return { subject, text };
}

export function createSaleNotifier({ store, env = {}, fetchImpl = globalThis.fetch, log = console.error }) {
  const to = String(env.LAB_NOTIFY_EMAIL || '').split(',').map(s => s.trim()).filter(s => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)).slice(0, 5);
  const key = env.RESEND_API_KEY || '', from = env.LAB_NOTIFY_FROM || 'Break Thy Rule orders <onboarding@resend.dev>';
  const enabled = Boolean(to.length && key && fetchImpl);
  // One notice per order and kind, however often Square repeats the event. A failed send gives the claim back for the next event.
  return async function notify(order, kind = 'paid') {
    if (!enabled || !order?.id) return { sent: false };
    const claim = 'sale-notices/' + order.id + '-' + kind;
    try {
      if (!await store.set(claim, { at: new Date().toISOString() }, { ifNew: true })) return { sent: false, duplicate: true };
      const { subject, text } = saleMessage(order, kind, env.LAB_PUBLIC_URL);
      const response = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST', signal: AbortSignal.timeout(4000),
        headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', 'Idempotency-Key': 'sale-' + order.id + '-' + kind },
        body: JSON.stringify({ from, to, subject, text })
      });
      if (!response.ok) throw new Error('mail service answered ' + response.status);
      return { sent: true };
    } catch (error) {
      log('[lab] sale notice not sent', order.id, error?.message);
      try { await store.delete(claim); } catch {}
      return { sent: false, error: true };
    }
  };
}
