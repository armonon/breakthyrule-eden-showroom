/* The opening splash: the gallery's worn photos as a slow full-screen slideshow, lightly bitmapped (an ordered
   dither blended over the photo, drawn as square dots), with BreakThyRule in cursive (BTR Ballet).
   Loaded at the top of index.html's <body>, so it covers the page before anything else draws. It shows when
   site/landing.js calls this a fresh opening (window.btrLanding.splash), or with ?splash; ?nocover skips it.
   Any tap, click, key, wheel or swipe goes in: to the page that was opened (?then=) or to the Products page.
   While it is up the body carries btr-cover-open, so the hero film, crowd and backdrop stay paused under it.
   Only the small thumbnails are fetched (about 20-40 KB each), one ahead of the one showing.
   Debug: window.btrSplash ({ open, close, state }). */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const landing = window.btrLanding || {};
  const root = document.getElementById('btr-splash');
  if (!root) return;
  const wanted = params.has('splash') || (landing.splash && !params.has('nocover'));
  const PHOTOS = ['img-2440', 'img-8369', 'img-2805', 'img-1659', 'img-0381', 'img-0155', 'img-0323', 'img-3589',
    'img-0516', 'img-2169', 'img-0366', 'img-0367', 'img-0694', 't', '99b3b6aa-69ea-4854-8565-b0769861cd77']
    .map(name => `/images/breakthyrule/favs/thumb/${name}.webp`);
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOLD = reduce ? 9000 : 6500;      // ms each photo stays
  const html = document.documentElement;
  let open = false, closing = false, index = 0, timer = 0, layers = [], front = 0, shown = 0;
  const cache = new Map();

  function load(src) {
    if (!cache.has(src)) cache.set(src, new Promise((resolve, reject) => {
      const img = new Image(); img.decoding = 'async'; img.onload = () => resolve(img); img.onerror = reject; img.src = src;
    }));
    return cache.get(src);
  }

  // Draw the photo covering w×h CSS pixels as one dot per cell, a light ordered dither over the photo's own colour.
  function bitmap(canvas, img, w, h) {
    const cell = Math.max(2, Math.round(Math.min(w, h) / (w < 700 ? 170 : 260)));
    const cw = Math.max(1, Math.ceil(w / cell)), ch = Math.max(1, Math.ceil(h / cell));
    canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 3, dw, dh);
    let data;
    try { data = ctx.getImageData(0, 0, cw, ch); } catch { return; }
    const d = data.data, levels = 4, mix = .58;
    for (let y = 0, i = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++, i += 4) {
        const t = (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 - .5;
        for (let c = 0; c < 3; c++) {
          const v = d[i + c], q = Math.min(255, Math.max(0, Math.round(v / 255 * levels + t) / levels * 255));
          d[i + c] = v * (1 - mix) + q * mix;
        }
      }
    }
    ctx.putImageData(data, 0, 0);
  }

  function drift(canvas) {
    if (reduce || !canvas.animate) return;
    const a = Math.random() * Math.PI * 2, r = 3.6;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    canvas.getAnimations?.().forEach(anim => anim.cancel());
    canvas.animate([{ transform: `translate(${-x}%,${-y}%)` }, { transform: `translate(${x}%,${y}%)` }],
      { duration: HOLD + 2600, easing: 'linear', fill: 'forwards' });
  }

  async function show(n) {
    if (!open) return;
    const src = PHOTOS[n % PHOTOS.length];
    let img;
    try { img = await load(src); } catch { index++; timer = setTimeout(() => show(index), 50); return; }
    if (!open) return;
    const next = layers[1 - front];
    bitmap(next, img, innerWidth * 1.12, innerHeight * 1.12);
    drift(next);
    next.classList.add('is-on'); layers[front].classList.remove('is-on'); front = 1 - front;
    shown++; root.classList.add('is-ready');
    const count = root.querySelector('.splash-count');
    if (count) count.textContent = String(n % PHOTOS.length + 1).padStart(2, '0') + ' / ' + String(PHOTOS.length).padStart(2, '0');
    load(PHOTOS[(n + 1) % PHOTOS.length]).catch(() => {});
    clearTimeout(timer); timer = setTimeout(() => show(++index), HOLD);
  }

  function enter(event) {
    if (!open || closing) return;
    if (event?.type === 'keydown' && !['Enter', ' ', 'Escape', 'ArrowDown', 'PageDown'].includes(event.key)) return;
    event?.preventDefault?.();
    if (landing.then) { closing = true; location.href = landing.then; return; }
    close();
  }

  function close() {
    if (!open) return;
    open = false; closing = true; clearTimeout(timer);
    root.classList.add('is-leaving');
    html.classList.remove('btr-splashing'); document.body.classList.remove('btr-cover-open');
    removeEventListener('keydown', enter, true); removeEventListener('wheel', wheel, { passive: false });
    setTimeout(() => { root.hidden = true; root.replaceChildren(); closing = false; dispatchEvent(new Event('resize')); }, reduce ? 50 : 950);
    try { scrollTo(0, 0); } catch {}
    document.querySelector('main')?.focus?.({ preventScroll: true });
  }

  function wheel(event) { if (event.deltaY > 4) enter(event); else event.preventDefault(); }

  function start() {
    if (open) return;
    open = true; closing = false; index = 0; shown = 0;
    root.hidden = false; root.classList.remove('is-leaving', 'is-ready');
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Break Thy Rule');
    root.replaceChildren();
    layers = [0, 1].map(() => { const c = document.createElement('canvas'); c.className = 'splash-slide'; c.setAttribute('aria-hidden', 'true'); return c; });
    const shade = document.createElement('div'); shade.className = 'splash-shade';
    const mark = document.createElement('h1'); mark.className = 'splash-mark'; mark.textContent = 'BreakThyRule';
    const count = document.createElement('span'); count.className = 'splash-count'; count.setAttribute('aria-hidden', 'true');
    const button = document.createElement('button'); button.type = 'button'; button.className = 'splash-enter';
    button.textContent = landing.then ? 'Continue' : 'Enter';
    button.setAttribute('aria-label', landing.then ? 'Continue to the page you opened' : 'Enter Break Thy Rule');
    root.append(...layers, shade, mark, count, button);
    html.classList.add('btr-splashing'); document.body.classList.add('btr-cover-open');
    root.addEventListener('click', enter);
    addEventListener('keydown', enter, true);
    addEventListener('wheel', wheel, { passive: false });
    let touchY = null;
    root.addEventListener('touchstart', e => { touchY = e.touches[0]?.clientY ?? null; }, { passive: true });
    root.addEventListener('touchend', e => { const y = e.changedTouches[0]?.clientY; if (touchY != null && y != null && touchY - y > 40) enter(e); touchY = null; });
    queueMicrotask(() => button.focus({ preventScroll: true }));
    show(0);
    let resizeTimer = 0;
    addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (open && shown) load(PHOTOS[index % PHOTOS.length]).then(img => bitmap(layers[1 - front], img, innerWidth * 1.12, innerHeight * 1.12)).catch(() => {}); }, 200); });
  }

  window.btrSplash = { open: start, close, state: () => ({ open, index, shown, photos: PHOTOS.length }) };
  if (wanted) start(); else root.hidden = true;
})();
