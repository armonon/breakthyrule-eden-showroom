'use strict';
// The site's cursor, a moving bullseye (owner's request): rings that trail the pointer, close in on whatever can be pressed, flatten over a
// piece that can be turned, and ring out on a click. Loaded by site/shared-header.js on the public pages. Only for a mouse; with reduced
// motion only the bullseye itself is shown, without the trailing rings. window.btrBullseye.state() for checks.
(() => {
  if (window.btrBullseye || !matchMedia('(hover:hover) and (pointer:fine)').matches || matchMedia('(forced-colors:active)').matches) return;
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const HOT = 'a[href],button:not(:disabled),summary,select,label,[role=button],[role=tab],input:is([type=button],[type=submit],[type=checkbox],[type=radio],[type=range],[type=color],[type=file])';
  const TURN = '#discovery-stage,.stage-3d,.core-stage,.accessory-stage,#mystery-stage,#viewer';
  // Drawing and placing need their own cursors, so the bullseye steps aside there.
  const ASIDE = '#make,.ge-is-editing,iframe,textarea,[contenteditable=true],input:not([type=button],[type=submit],[type=checkbox],[type=radio],[type=range],[type=color],[type=file])';
  const mark = document.createElement('div'); mark.className = 'bullseye'; mark.setAttribute('aria-hidden', 'true'); mark.innerHTML = '<i></i><i></i><b></b><u></u>';
  const [inner, outer] = mark.querySelectorAll('i'), sight = mark.querySelector('b'), hit = mark.querySelector('u');
  let x = 0, y = 0, frame = 0, last = 0, seen = false; const a = { x: 0, y: 0 }, b = { x: 0, y: 0 };
  function draw(now) {
    frame = 0; const dt = Math.min(.05, (now - (last || now - 16)) / 1000); last = now;
    for (const [p, speed] of [[a, 26], [b, 13]]) { const k = 1 - Math.exp(-speed * dt); p.x += (x - p.x) * k; p.y += (y - p.y) * k; }
    inner.style.translate = sight.style.translate = `${a.x}px ${a.y}px`; outer.style.translate = `${b.x}px ${b.y}px`;
    if (Math.abs(x - b.x) + Math.abs(y - b.y) > .2) frame = requestAnimationFrame(draw); else last = 0; // still: no more frames
  }
  const go = () => { if (!frame) frame = requestAnimationFrame(draw); };
  const over = target => { const t = target?.closest ? target : null, aside = !!t?.closest(ASIDE);
    root.classList.toggle('has-bullseye', !t?.closest('#make,.ge-is-editing')); mark.classList.toggle('is-on', seen && !aside && !calm.matches);
    const hot = !aside && !!t?.closest(HOT); mark.classList.toggle('is-hot', hot); mark.classList.toggle('is-turn', !hot && !aside && !!t?.closest(TURN)); };
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') { seen = false; mark.classList.remove('is-on'); return; }
    x = e.clientX; y = e.clientY; if (!seen) { seen = true; a.x = b.x = x; a.y = b.y = y; over(e.target); } if (!calm.matches) go(); }, { passive: true, capture: true });
  document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') over(e.target); }, { passive: true, capture: true });
  addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || calm.matches) return; mark.classList.add('is-down'); hit.style.translate = `${e.clientX}px ${e.clientY}px`; hit.animate([{ opacity: .9, scale: .25 }, { opacity: 0, scale: 1.5 }], { duration: 450, easing: 'ease-out' }); }, { passive: true, capture: true });
  for (const type of ['pointerup', 'pointercancel', 'dragend']) addEventListener(type, () => mark.classList.remove('is-down'), { passive: true, capture: true });
  root.addEventListener('pointerleave', () => { seen = false; mark.classList.remove('is-on'); });
  const mount = () => { document.body.append(mark); root.classList.add('has-bullseye'); };
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount, { once: true });
  window.btrBullseye = { state: () => ({ on: mark.classList.contains('is-on'), hot: mark.classList.contains('is-hot'), turn: mark.classList.contains('is-turn'), x, y }) };
})();
