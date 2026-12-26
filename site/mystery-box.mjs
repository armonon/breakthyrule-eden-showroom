import { buildBow } from './mystery-bow.mjs?v=3';
// Home page mystery box: turned with the mouse with momentum, a slow spin of its own otherwise,
// and printed as a bitmap (the old ink filter) while someone is holding it.
const stage = document.querySelector('.home-mystery #mystery-stage');
const cube = stage?.querySelector('.mystery-cube');
const print = stage?.closest('.mystery-print');
if (stage && cube) {
  // The six faces are 850 KB of pictures, far down the page: fetched when the box is a couple of screens away.
  const home = stage.closest('.home-mystery'), near = () => home.classList.add('is-near');
  if ('IntersectionObserver' in window) { const watch = new IntersectionObserver(seen => { if (seen.some(entry => entry.isIntersecting)) { watch.disconnect(); near(); } }, { rootMargin: '1600px 0px' }); watch.observe(stage); } else near();
  if (!cube.querySelector('.mystery-bow')) cube.insertAdjacentHTML('beforeend', '<div class="mystery-bow" aria-hidden="true"></div>');
  const bowHost = cube.querySelector('.mystery-bow');
  let bow = null, bowSize = 0;
  const fitBow = () => { const S = cube.offsetWidth; if (S && S !== bowSize) { bowSize = S; bow = buildBow(bowHost, S); bow.shade(pitch, yaw); } };
  if (!stage.querySelector('.mystery-hint')) stage.insertAdjacentHTML('beforeend', '<p class="mystery-hint" aria-hidden="true">DRAG TO TURN</p>');
  stage.setAttribute('aria-label', 'Mystery box covered in Break Thy Rule graphics');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let yaw = 28, pitch = -17, vy = 0, vp = 0, held = null, last = 0, lastX = 0, lastY = 0, lastT = 0, release = 0, raf = 0, frames = 0;
  const draw = () => { cube.style.transform = `rotateX(${pitch.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg)`; bow?.shade(pitch, yaw); };
  const idle = () => !held && (stage.classList.contains('paused') || reduced.matches);
  const tick = t => {
    raf = 0;
    const dt = Math.min(.05, last ? (t - last) / 1000 : 0); last = t;
    if (!held) {
      const k = Math.exp(-dt * 2.2);
      vy *= k; vp *= k;
      const cruise = idle() ? 0 : 16;
      if (Math.abs(vy) < cruise) vy += (cruise - vy) * Math.min(1, dt * 1.5);
      yaw += vy * dt; pitch += vp * dt;
      pitch += (-17 - pitch) * Math.min(1, dt * (Math.abs(vp) < 20 ? 1.2 : .2));
    }
    pitch = Math.max(-80, Math.min(60, pitch));
    draw(); frames++;
    if (held || Math.abs(vy) > .3 || Math.abs(vp) > .3 || Math.abs(pitch + 17) > .1 || !idle()) raf = requestAnimationFrame(tick); else last = 0;
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const bitmap = on => { clearTimeout(release); if (on) print?.classList.add('bitmapped'); else release = setTimeout(() => print?.classList.remove('bitmapped'), 260); };
  stage.addEventListener('pointerdown', e => {
    if (e.button > 0 || e.pointerType === 'touch') return; // a finger scrolls the page and never turns the box (owner's choice)
    held = e.pointerId; stage.setPointerCapture(e.pointerId); stage.classList.add('held');
    lastX = e.clientX; lastY = e.clientY; lastT = e.timeStamp; vy = vp = 0; bitmap(true); wake();
  });
  stage.addEventListener('pointermove', e => {
    if (e.pointerId !== held) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY, dt = Math.max(8, e.timeStamp - lastT) / 1000;
    yaw += dx * .45; pitch -= dy * .45;
    vy = vy * .6 + (dx * .45 / dt) * .4; vp = vp * .6 + (-dy * .45 / dt) * .4;
    lastX = e.clientX; lastY = e.clientY; lastT = e.timeStamp;
  });
  const up = e => {
    if (e.pointerId !== held) return;
    held = null; stage.classList.remove('held'); bitmap(false);
    if (e.timeStamp - lastT > 90) vy = vp = 0;
    vy = Math.max(-900, Math.min(900, vy)); vp = Math.max(-500, Math.min(500, vp)); wake();
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('lostpointercapture', up);
  new MutationObserver(wake).observe(stage, { attributes: true, attributeFilter: ['class'] });
  reduced.addEventListener?.('change', wake);
  fitBow(); addEventListener('resize', fitBow); draw(); wake();
  window.btrMysteryBox = { state: () => ({ yaw, pitch, vy, vp, held: held !== null, bitmapped: !!print?.classList.contains('bitmapped'), paused: idle(), frames, bowPanels: bow?.count || 0 }), spin: (v = 600) => { vy = v; wake(); }, _set: (y, p) => { yaw = y; pitch = p; vy = vp = 0; draw(); } };
}
