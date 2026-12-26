/* Is WebGL drawn by a real GPU? `window.btrSoftwareGL()` is true when the browser renders WebGL on the CPU
   (SwiftShader, llvmpipe, a blocklisted GPU), where an animated 3D scene costs whole seconds of main-thread
   time a minute and makes the page stutter. The site's decorative WebGL (rotating previews, the crowd, the
   film's dot screen, the portals) keeps its still pictures there. `?gl=full` forces the GPU path, `?gl=soft`
   the still one, for testing. One small check, made once and cached. */
(() => {
  'use strict';
  let answer;
  window.btrSoftwareGL = () => {
    if (answer !== undefined) return answer;
    const force = new URLSearchParams(location.search).get('gl');
    if (force === 'full') return (answer = false);
    if (force === 'soft') return (answer = true);
    // The check makes a drawing context of its own, tens of milliseconds on a phone: one answer serves the whole visit.
    try { const kept = sessionStorage.getItem('btr-soft-gl'); if (kept) { answer = kept === '1'; document.documentElement.toggleAttribute('data-soft-gl', answer); return answer; } } catch {}
    answer = false;
    try {
      const canvas = document.createElement('canvas');
      // A context that would be slow is refused when this flag is set; a normal one is still possible.
      const fast = canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true });
      if (!fast) {
        const any = document.createElement('canvas').getContext('webgl');
        answer = !!any;
        any?.getExtension('WEBGL_lose_context')?.loseContext();
      } else {
        const info = fast.getExtension('WEBGL_debug_renderer_info');
        const name = info ? String(fast.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
        answer = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name);
        fast.getExtension('WEBGL_lose_context')?.loseContext();
      }
      try { sessionStorage.setItem('btr-soft-gl', answer ? '1' : '0'); } catch {}
    } catch { answer = false; }
    document.documentElement.toggleAttribute('data-soft-gl', answer);
    return answer;
  };
})();
