// The games' lettering for words drawn on canvases (signs, plaques, name tags, HUD pictures): the same three faces as
// game-type.css. A canvas font set to any family is drawn in the typewriter face, or the pixel face when it is bold
// or a display face; the family that was asked for stays as the fallback until our fonts have arrived.
// View only: never load this on the server. window.btrGameType.off = true turns it off for later draws.
(function () {
  'use strict';
  if (typeof document === 'undefined' || window.btrGameType) return;
  var api = window.btrGameType = { off: false, ready: false };
  var TYPE = "'BTR Type'", RUNE = "'BTR Rune'";
  var KEEP = /BTR |Press Start|monospace\s*$/i;
  function remap(value) {
    if (api.off || typeof value !== 'string' || KEEP.test(value)) return value;
    // size is the last "<number><unit>" before the family list
    var m = /^(.*?\d(?:\.\d+)?(?:px|pt|em|rem|%|vw|vh)(?:\s*\/\s*[\d.]+[a-z%]*)?)\s+(.+)$/i.exec(value);
    if (!m) return value;
    var head = m[1], family = m[2];
    var bold = /\b(bold|bolder|[6-9]00)\b/i.test(head) || /Impact|Black|Condensed|Cinzel|Trajan/i.test(family);
    return head + ' ' + (bold ? RUNE + ',' : '') + TYPE + ',' + family;
  }
  api.remap = remap;
  [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D].forEach(function (C) {
    if (!C) return;
    var d = Object.getOwnPropertyDescriptor(C.prototype, 'font');
    if (!d || !d.set) return;
    Object.defineProperty(C.prototype, 'font', { configurable: true, enumerable: d.enumerable, get: d.get,
      set: function (v) { d.set.call(this, remap(v)); } });
  });
  try {
    Promise.all([document.fonts.load("16px 'BTR Type'"), document.fonts.load("16px 'BTR Rune'")])
      .then(function () { api.ready = true; }, function () {});
  } catch (e) {}
})();

// The 8-bit slider on every page (owner's request, January 2027): site/pixel-slider.js draws every <input type=range> as pixel blocks.
(() => { if (typeof document === 'undefined' || document.querySelector('script[data-pixel-slider]')) return; const s = document.createElement('script'); s.src = '/site/pixel-slider.js?v=1'; s.dataset.pixelSlider = ''; (document.head || document.documentElement).append(s); })();
