/* The 8-bit slider's script (see site/pixel-slider.css): adds the stylesheet, and keeps `--px-fill` on every
   <input type=range> so its blocks light up to the value, a whole block at a time. It follows what a visitor drags,
   what code sets (the `value` setter is watched), sliders added later and sliders that change size.
   Added to every page by site/shared-header.js and game-type.js; safe to load twice. window.btrPixelSlider. */
(() => {
  if (window.btrPixelSlider) return;
  const CSS = '/site/pixel-slider.css?v=1', BLOCK = 8, THUMB = 14;
  if (!document.querySelector('link[data-pixel-slider]')) {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: CSS }); link.dataset.pixelSlider = '';
    (document.head || document.documentElement).append(link);
  }
  const isRange = el => el instanceof HTMLInputElement && el.type === 'range' && !el.hasAttribute('data-plain');
  /** Lights the blocks up to the thumb's middle, rounded to a whole block. */
  function paint(el) {
    if (!isRange(el)) return;
    const min = +el.min || 0, max = el.max === '' ? 100 : +el.max, v = +el.value, f = max > min ? Math.min(1, Math.max(0, (v - min) / (max - min))) : 0;
    const w = el.clientWidth - 8; // its 4 px padding each side
    if (w <= THUMB) { el.style.setProperty('--px-fill', (f * 100).toFixed(2) + '%'); return; }
    const mid = THUMB / 2 + f * (w - THUMB), lit = f <= 0 ? 0 : Math.min(w, Math.ceil(mid / BLOCK) * BLOCK);
    el.style.setProperty('--px-fill', lit + 'px');
  }
  const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(list => { for (const e of list) paint(e.target); }) : null;
  const seen = new WeakSet();
  function adopt(el) { if (!isRange(el)) return; paint(el); if (!seen.has(el)) { seen.add(el); sizes?.observe(el); } }
  const scan = root => { if (root.nodeType !== 1) return; if (root.matches?.('input[type=range]')) adopt(root); root.querySelectorAll?.('input[type=range]').forEach(adopt); };
  // Dragging, typing arrows, a form reset.
  for (const type of ['input', 'change']) document.addEventListener(type, e => paint(e.target), true);
  document.addEventListener('reset', e => setTimeout(() => scan(e.target), 0), true);
  // Code that sets a slider's value, min or max.
  for (const prop of ['value', 'valueAsNumber']) {
    const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, prop);
    if (d?.set) Object.defineProperty(HTMLInputElement.prototype, prop, { ...d, set(v) { d.set.call(this, v); if (this.type === 'range') paint(this); } });
  }
  const watch = new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'attributes') paint(m.target);
      else for (const n of m.addedNodes) scan(n);
    }
  });
  const start = () => { scan(document.documentElement); watch.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['min', 'max', 'value', 'type'] }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
  window.btrPixelSlider = { paint, scan: () => scan(document.documentElement), css: CSS };
})();
