// When the browser takes the graphics context away (a phone backgrounding the tab, a GPU reset, memory running out),
// a WebGL game freezes on its last picture for good. Loaded by the game pages that don't handle it themselves
// (BREAKLINE, Thy Valley, the Free World; COWNinja has cowninja/rescue.js): for the game's own full-screen canvas it says
// what happened and reloads the page once; a second loss within a minute offers a Reload button instead of looping.
// Small canvases (previews, minimaps) are left alone. Eden's showroom has its own handler in app.js.
(function () {
  'use strict';
  const KEY = 'eden-gl-lost-page';
  addEventListener('webglcontextlost', event => {
    const c = event.target;
    if (!(c instanceof HTMLCanvasElement) || c.width * c.height < innerWidth * innerHeight * devicePixelRatio * devicePixelRatio * .25 * .25) return;
    if (document.getElementById('gl-lost')) return;
    let last = 0; try { last = Number(sessionStorage.getItem(KEY)) || 0; sessionStorage.setItem(KEY, String(Date.now())); } catch { }
    console.warn('The game lost its graphics context');
    const again = Date.now() - last < 60000;
    const note = document.createElement('div'); note.id = 'gl-lost'; note.setAttribute('role', 'alert');
    note.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;align-content:center;gap:16px;background:#0b0c0f;color:#e8eadf;font:600 13px/1.5 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;text-align:center;padding:24px';
    note.textContent = again ? 'The graphics stopped again. Close other tabs or apps, then reload.' : 'The graphics were interrupted · reloading…';
    if (again) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Reload';
      b.style.cssText = 'font:inherit;letter-spacing:inherit;padding:10px 22px;border:1px solid currentColor;background:none;color:inherit;border-radius:4px;cursor:pointer';
      b.onclick = () => location.reload(); note.append(document.createElement('br'), b);
    } else setTimeout(() => location.reload(), 900);
    document.body.append(note);
    try { document.exitPointerLock?.(); } catch { }
  }, true);
})();
