// Visual styles in BREAKLINE: every whole-picture look from Eden (eden-styles.js: NOIR, INK, VHS, the trippy set and the
// rest), drawn over the finished frame. Chosen in the menu or the pause screen (STYLE), the Style Lab (STYLE LAB button or
// \), [ and ] in play, or ?style=<id> (stacks as ink+vhs). The choice is kept in BREAKLINE's settings (`style`).
// While a style is on, the world and the gun in hand are drawn into one picture (multisampled, with its depth for the
// styles that read it) and the style draws that picture to the screen; with no style the frame is drawn as before.
// The picture is marked as an XR target, as eden-post.js does, so three applies tone mapping and sRGB while drawing into it.
export function install(ctx) {
  const { THREE: T, renderer, camera, settings, saveSettings } = ctx;
  if (!window.createEdenStyles || !window.edenFollowStyle || !window.edenStyleList) return;
  const styles = window.createEdenStyles(T);
  const depth = new T.DepthTexture(1, 1); depth.type = T.UnsignedIntType;
  const webgl2 = renderer.capabilities.isWebGL2 !== false;
  const rt = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: webgl2 ? 4 : 0, depthTexture: depth });
  rt.texture.colorSpace = T.SRGBColorSpace; rt.isXRRenderTarget = true;
  ctx.styleTarget = rt;   // debug: the picture a style draws from
  let style = 0;   // an index into edenStyleList, or an array of them (a stack)
  const on = () => Array.isArray(style) ? style.some(i => i > 0) : style > 0;
  window.edenFollowStyle({ set(o) { if ('style' in o) style = o.style; } });
  // Keep the choice: BREAKLINE has no Eden settings, so the style is saved with its own (a ?style= visit is not saved).
  const urlStyle = new URLSearchParams(location.search).get('style');
  if (!urlStyle && settings.style && settings.style !== 'none') window.edenStyle.setStack(String(settings.style).split('+'));
  window.edenStyle.on(v => { settings.style = v; saveSettings(); for (const s of document.querySelectorAll('select[data-style]')) s.value = window.edenStyle.get(); });

  const size = new T.Vector2();
  // main.js calls begin() before it clears and draws the world, and end() after the gun in hand.
  ctx.styleBegin = () => {
    if (!on()) return false;
    renderer.getDrawingBufferSize(size);
    if (rt.width !== size.x || rt.height !== size.y) rt.setSize(size.x, size.y);
    renderer.setRenderTarget(rt);
    return true;
  };
  ctx.styleEnd = now => { styles.draw(renderer, rt.texture, depth, null, camera, style, now / 1000); };

  // The menu and pause screen pick from a list (looks, then the trippy set); the Style Lab shows them all as tiles.
  for (const sel of document.querySelectorAll('select[data-style]')) {
    const groups = {};
    for (const s of window.edenStyleList) {
      const g = s.group || 'looks';
      if (!groups[g]) { groups[g] = document.createElement('optgroup'); groups[g].label = g === 'trippy' ? 'TRIPPY' : 'LOOKS'; sel.append(groups[g]); }
      const o = document.createElement('option'); o.value = s.id; o.textContent = s.label; groups[g].append(o);
    }
    sel.value = window.edenStyle.get();
    sel.onchange = () => window.edenStyle.set(sel.value);
  }
  for (const b of document.querySelectorAll('[data-style-lab]')) b.onclick = () => window.edenStyleLab?.open();
}
