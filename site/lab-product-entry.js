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
  // Who stands in the fitting: one of the ready-made models (site/lab-people.mjs; the list is written here by
  // tools/lab/build-ready-people.cjs). Their still, dressed, is on the stage at once and their body is fetched ahead,
  // while the 3D gets ready behind it. Somebody with a character or a model of their own sees no still.
  const PEOPLE = /* people */[["four","four-bare-1847584b47.glb","four-560d6eff22.webp"],["one","one-bare-6a3cd8f15d.glb","one-637bde7431.webp"],["three","three-bare-b5ed6c11ce.glb","three-02a49d815c.webp"],["two","two-bare-0148caa7ec.glb","two-dd01c57ed7.webp"]]/* /people */;
  let who = null;
  try {
    const kept = JSON.parse(localStorage.getItem('btr-lab-random-model') || 'null'), own = Object.keys(localStorage).some(k => /^eden-character-(draft|worn)-v2-/.test(k));
    if (location.hash === '#make' && !own) who = kept ? PEOPLE.find(p => p[0] === kept.person) : PEOPLE[Math.floor(Math.random() * PEOPLE.length)];
  } catch {}
  if (who) {
    document.documentElement.dataset.labPerson = who[0];
    for (const file of ['people.json?v=1', who[1]]) { const link = document.createElement('link'); link.rel = 'preload'; link.as = 'fetch'; link.crossOrigin = 'anonymous'; link.href = '/models/lab-people/' + file; document.head.append(link); }
  }
  const seen = new MutationObserver(apply);
  function apply() {
    if (document.body && !document.body.dataset.studio) document.body.dataset.studio = 'pattern';
    const make = document.getElementById('make');
    if (!make) return;
    const stage = document.getElementById('make-3d'); if (who && !stage) return;
    if (who) { const still = new Image(); still.className = 'fit-still'; still.alt = ''; still.dataset.person = who[0]; still.src = '/models/lab-people/' + who[2]; stage.append(still); }
    make.hidden = false;
    for (const b of document.querySelectorAll('[data-studio-mode]')) b.setAttribute('aria-selected', String(b.dataset.studioMode === 'pattern'));
    seen.disconnect();
  }
  seen.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => seen.disconnect(), { once: true });
})();
