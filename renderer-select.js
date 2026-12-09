'use strict';
// Opt-in renderer choice, read before three.js loads. WebGL (assets/three.min.js, WebGLRenderer) is the default and
// nothing here changes it. ?renderer=webgpu (this visit) or the stored setting 'eden-renderer' = 'webgpu'
// swaps the page's three.js for assets/three.webgpu.min.js and app.js creates a WebGPURenderer instead (it falls back
// to its own WebGL2 backend where WebGPU is missing; ?renderer=webgpu-gl forces that backend). ?renderer=webgl wins
// over the stored setting. Status of the port: docs/WEBGPU-PORT.md.
(() => {
  // &renderer-save=1 keeps a WebGPU choice for later visits (no menu control yet, so players see nothing new);
  // ?renderer=webgl also forgets a kept choice.
  let want = '';
  try {
    const query = new URLSearchParams(location.search), asked = (query.get('renderer') || '').toLowerCase();
    if (asked === 'webgl') localStorage.removeItem('eden-renderer');
    else if (asked && query.get('renderer-save') === '1') localStorage.setItem('eden-renderer', asked);
    want = asked || localStorage.getItem('eden-renderer') || '';
  } catch {}
  want = String(want).toLowerCase();
  if (want !== 'webgpu' && want !== 'webgpu-gl') { window.edenRendererChoice = 'webgl'; return; }
  window.edenRendererChoice = want;
  const bundle = '/assets/three.webgpu.min.js?v=687b948361572d17';
  // The parser runs a microtask checkpoint before it prepares each <script> it inserts, so this observer swaps the
  // three.js tag's src before the browser decides what to fetch and run (load order of the deferred scripts kept).
  const swap = node => { if (node.tagName === 'SCRIPT' && /\/assets\/three\.min\.js(\?|$)/.test(node.getAttribute('src') || '')) { node.setAttribute('src', bundle); return true; } return false; };
  const observer = new MutationObserver(records => { for (const r of records) for (const n of r.addedNodes) if (swap(n)) observer.disconnect(); });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => observer.disconnect(), { once: true });
})();
