// The products page's garments as turning 3D models (owner's choice, December 2026), in place of the wardrobe's
// game-style Polaroids there: every garment that has a model (the pieces remade from their photographs, site/recreations.mjs, else its file in graphic-models/), a plain card each like the
// Accessories row, one row until See all is pressed. Each card shows the garment's photograph until its model is
// drawn, and for good where 3D is off (software GL, no WebGL). The drawing is the accessories' shared carousel
// (accessory-collection/viewer.js: one renderer, models fetched only for cards on screen, a few kept in memory).
const h = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const k of kids.flat()) if (k != null) e.append(k); return e; };
const slugOf = href => { try { return new URL(href, location.href).searchParams.get('item') || ''; } catch { return ''; } };

export async function mountGarmentModels(host) {
  if (!host) return false;
  const garments = (window.siteGarments?.() || window.showroomCollection || []).filter(g => String(g.model || '').startsWith('/graphic-models/'));
  if (!garments.length) return false;
  let wall = [];
  try { const r = await fetch('/site/data/garment-wall.json'); if (r.ok) wall = (await r.json()).items || []; } catch {}
  const photo = new Map();
  for (const it of wall) { const slug = slugOf(it.href); if (slug && !photo.has(slug)) photo.set(slug, it); }
  // The wardrobe's own order (plainest pieces first), then anything it does not list.
  const order = [...photo.keys()], rank = g => { const i = order.indexOf(g.slug); return i < 0 ? 1e6 : i; };
  const list = garments.filter(g => photo.has(g.slug) || g.images?.[0]).sort((a, b) => rank(a) - rank(b));
  if (!list.length) return false;

  host.className = 'garment-wall wrap gm-wall'; host.setAttribute('aria-label', 'Every Break Thy Rule garment in 3D'); host.replaceChildren();
  const grid = h('div', { className: 'accessory-grid gm-grid' });
  const more = h('button', { type: 'button', className: 'gw-more', ariaExpanded: 'false' });
  const spin = [];
  const cards = list.map(g => {
    const it = photo.get(g.slug) || {}, href = '/product?item=' + encodeURIComponent(g.slug);
    const img = h('img', { alt: it.alt || g.imageAlt || g.name, loading: 'lazy', decoding: 'async', width: 480, height: 480, src: it.thumb || g.images[0] });
    const canvas = h('canvas'); canvas.setAttribute('aria-hidden', 'true');
    // A garment remade from its photographs (`remade` in garment-catalog.js) is drawn as that piece; its older model file is the fallback.
    spin.push({ canvas, url: g.model, family: 'garment', elevation: 7, item: { family: 'garment', slug: g.slug, name: g.name }, make: g.remade ? () => import('/site/recreations.mjs?v=3').then(m => m.garment(g.remade)) : null });
    return h('article', { className: 'accessory-card gm-card' },
      h('a', { className: 'accessory-image gm-image', href, ariaLabel: g.name + ' in 3D' }, img, canvas),
      h('h3', {}, h('a', { href, textContent: g.name })),
      g.price ? h('p', { className: 'accessory-price', textContent: g.price }) : null);
  });
  grid.append(...cards); host.append(grid, more);

  let cols = 0, open = false;
  const show = () => {
    cards.forEach((c, i) => { c.hidden = !open && i >= cols; });
    more.hidden = cards.length <= cols;
    more.setAttribute('aria-expanded', String(open));
    more.textContent = open ? 'Show fewer ↑' : `See all ${cards.length} garments ↓`;
  };
  const lay = () => { const w = grid.clientWidth || host.clientWidth || innerWidth, n = w <= 640 ? 2 : w <= 980 ? 3 : 4; if (n === cols) return; cols = n; grid.style.setProperty('--cols', n); show(); };
  more.addEventListener('click', () => {
    open = !open; show();
    if (!open) { const top = host.getBoundingClientRect().top; if (top < 0) scrollBy({ top: top - 90, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  });
  lay(); new ResizeObserver(lay).observe(host);
  const phone = matchMedia('(max-width:700px), (pointer:coarse)').matches;
  const carousel = window.btrSoftwareGL?.() ? null : window.createAccessoryCarousel?.(spin, { keep: phone ? 4 : 10 });
  window.btrGarmentModels = { state: () => ({ pieces: cards.length, cols, open, shown: cards.filter(c => !c.hidden).length, live: spin.filter(s => s.canvas.dataset.modelReady === 'true').length, drawing: !!carousel }), open: () => { if (!open) more.click(); }, close: () => { if (open) more.click(); } };
  return true;
}
