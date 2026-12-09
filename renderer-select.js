'use strict';
// Opt-in renderer choice, read before three.js loads. WebGL (assets/three.min.js, WebGLRenderer) is the default and
// nothing here changes it. ?renderer=webgpu (this visit) or the stored setting 'eden-renderer' = 'webgpu' (PLAY menu)
// swaps the page's three.js for assets/three.webgpu.min.js and app.js creates a WebGPURenderer instead (it falls back
// to its own WebGL2 backend where WebGPU is missing; ?renderer=webgpu-gl forces that backend). ?renderer=webgl wins
// over the stored setting. Status of the port: docs/WEBGPU-PORT.md.
(() => {
  let want = '';
  try { want = new URLSearchParams(location.search).get('renderer') || localStorage.getItem('eden-renderer') || ''; } catch {}
  want = String(want).toLowerCase();
  if (want !== 'webgpu' && want !== 'webgpu-gl') { window.edenRendererChoice = 'webgl'; return; }
  window.edenRendererChoice = want;
  const bundle = '/assets/three.webgpu.min.js?v=cdd4837685a93ea0';
  // The parser runs a microtask checkpoint before it prepares each <script> it inserts, so this observer swaps the
  // three.js tag's src before the browser decides what to fetch and run (load order of the deferred scripts kept).
  const swap = node => { if (node.tagName === 'SCRIPT' && /\/assets\/three\.min\.js(\?|$)/.test(node.getAttribute('src') || '')) { node.setAttribute('src', bundle); return true; } return false; };
  const observer = new MutationObserver(records => { for (const r of records) for (const n of r.addedNodes) if (swap(n)) observer.disconnect(); });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => observer.disconnect(), { once: true });
})();
