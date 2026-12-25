// Select the product layout before the shared Lab styles paint.
(() => {
  const path = location.pathname.replace(/\/$/, '');
  const mode = path === '/random-shirt' ? 'random' : path === '/mystery-box' ? 'mystery' : null;
  if (!mode) return;
  document.documentElement.dataset.labProduct = mode;
  document.title = 'BREAKTHYRULE — ' + (mode === 'random' ? 'Random Shirt' : 'Mystery Box');
})();

// A link straight to Pattern mode (/lab#make, /lab#make=ID): show Pattern from the first paint. Left to lab.js,
// the page drew Design for a moment and then swapped the whole studio. lab.js still sets everything itself.
(() => {
  if (document.documentElement.dataset.labProduct || !/^#make(=|$)/.test(location.hash) || !window.MutationObserver) return;
  const seen = new MutationObserver(apply);
  function apply() {
    if (document.body && !document.body.dataset.studio) document.body.dataset.studio = 'pattern';
    const make = document.getElementById('make');
    if (!make) return;
    make.hidden = false;
    for (const b of document.querySelectorAll('[data-studio-mode]')) b.setAttribute('aria-selected', String(b.dataset.studioMode === 'pattern'));
    seen.disconnect();
  }
  seen.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => seen.disconnect(), { once: true });
})();
