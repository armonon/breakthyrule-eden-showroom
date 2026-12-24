/* The opening splash: one collage (images/splash/collage*.webp) bitmapped and datamoshed over the whole screen, with
   a few parts kept sharp (SPOTS), and BreakThyRule in cursive (BTR Ballet).
   Loaded at the top of index.html's <body>, so it covers the page before anything else draws. It shows when
   site/landing.js calls this a fresh opening (window.btrLanding.splash), or with ?splash; ?nocover skips it.
   Under the name turn the products page's four 3D icons (DOORS), links to their pages.
   Any other tap, click, key, wheel or swipe goes in: to the page that was opened (?then=) or to the Products page.
   While it is up the body carries btr-cover-open, so the hero film, crowd and backdrop stay paused under it.
   The small copy (about 100 KB) draws the dots; the full one (about 340 KB) follows for the sharp parts.
   Reduced motion: the dots stand still. Debug: window.btrSplash ({ open, close, state }). */
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const landing = window.btrLanding || {};
  const root = document.getElementById('btr-splash');
  if (!root) return;
  const wanted = params.has('splash') || (landing.splash && !params.has('nocover'));
  // The splash art: one collage, bitmapped and datamoshed all over, with a few parts left sharp (the face, the
  // flower, the apple). SPOTS are those parts in the picture's own 0..1 coordinates, r as a share of its width.
  const SMALL = '/images/splash/collage-small.webp', FULL = '/images/splash/collage.webp';
  const SPOTS = [[.31, .23, .13], [.875, .16, .085], [.935, .93, .06], [.79, .46, .07]];
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const html = document.documentElement;
  let open = false, closing = false, shown = 0, raf = 0, last = 0, burst = 0, art = null, mosh = null, base = null, detail = null, small = null;

  function load(src) {
    return new Promise((resolve, reject) => {
      const img = new Image(); img.decoding = 'async'; img.onload = () => resolve(img); img.onerror = reject; img.src = src;
    });
  }

  // Cover maths for the art box: where the picture lands (offset and scale) in CSS pixels.
  // A narrow screen keeps the face in view (FOCUS), never showing past the picture's edges.
  const FOCUS = [.42, .4];
  function cover(w, h, iw, ih) {
    const k = Math.max(w / iw, h / ih), fit = (box, len, f) => Math.min(0, Math.max(box - len * k, box / 2 - f * len * k));
    return { k, x: fit(w, iw, FOCUS[0]), y: fit(h, ih, FOCUS[1]) };
  }

  // The bitmapped picture at one cell per dot: a hard ordered dither in a few levels a channel.
  function bitmap(img) {
    const w = art.clientWidth, h = art.clientHeight;
    const cell = Math.max(2, Math.round(Math.min(w, h) / (w < 700 ? 150 : 230)));
    const cw = Math.max(1, Math.ceil(w / cell)), ch = Math.max(1, Math.ceil(h / cell));
    base = document.createElement('canvas'); base.width = cw; base.height = ch;
    const ctx = base.getContext('2d', { willReadFrequently: true });
    const c = cover(cw, ch, img.naturalWidth, img.naturalHeight);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, c.x, c.y, img.naturalWidth * c.k, img.naturalHeight * c.k);
    try {
      const data = ctx.getImageData(0, 0, cw, ch), d = data.data, levels = 3, mix = .82;
      for (let y = 0, i = 0; y < ch; y++) for (let x = 0; x < cw; x++, i += 4) {
        const t = (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 - .5;
        for (let k = 0; k < 3; k++) {
          const v = d[i + k], q = Math.min(255, Math.max(0, Math.round(v / 255 * levels + t) / levels * 255));
          d[i + k] = v * (1 - mix) + q * mix;
        }
      }
      ctx.putImageData(data, 0, 0);
    } catch {}
    mosh.width = cw; mosh.height = ch;
    mosh.getContext('2d').drawImage(base, 0, 0);
  }

  // Leave the SPOTS sharp: the full picture over the dots, masked to soft circles round each spot.
  function spots() {
    if (!detail || !detail.naturalWidth) return;
    const w = art.clientWidth, h = art.clientHeight, iw = detail.naturalWidth, ih = detail.naturalHeight, c = cover(w, h, iw, ih);
    const mask = SPOTS.map(([u, v, r]) => {
      const px = c.x + u * iw * c.k, py = c.y + v * ih * c.k, pr = r * iw * c.k;
      return `radial-gradient(circle ${pr.toFixed(0)}px at ${px.toFixed(0)}px ${py.toFixed(0)}px,#000 45%,#0000 100%)`;
    }).join(',');
    detail.style.webkitMaskImage = detail.style.maskImage = mask;
    detail.style.objectPosition = `${c.x.toFixed(1)}px ${c.y.toFixed(1)}px`;
  }

  // Datamosh that keeps changing: a run of moves (MOVES), each held for a few seconds, then the next, with the whole
  // thing growing rougher the longer the splash is up (up to about a minute), and a slow heal back to the dots.
  const MOVES = ['smear', 'slip', 'melt', 'shuffle', 'crush', 'split', 'tear'];
  let phase = 0, phaseEnd = 0, began = 0, order = MOVES.slice();
  function nextMove(now) {
    phase++;
    if (phase >= order.length) { phase = 0; order = MOVES.slice().sort(() => Math.random() - .5); }
    phaseEnd = now + 3800 + Math.random() * 3400;
  }
  function glitch(now) {
    raf = requestAnimationFrame(glitch);
    if (now - last < 85 || !base) return;
    last = now;
    if (!began) { began = now; phaseEnd = now + 4200; }
    if (now > phaseEnd) nextMove(now);
    const ctx = mosh.getContext('2d'), w = mosh.width, h = mosh.height, R = Math.random;
    const age = Math.min(1, (now - began) / 60000), grow = .6 + age * 1.1, move = order[phase];
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = move === 'melt' || move === 'tear' ? .07 : .15; ctx.drawImage(base, 0, 0); ctx.globalAlpha = 1;
    if (now > burst) burst = now + 1600 + R() * 2400;
    const hard = burst - now > 1300, n = Math.round((hard ? 6 : 2) * grow);
    for (let i = 0; i < n; i++) {
      if (move === 'smear') {           // blocks dragged along their own motion
        const bw = Math.max(4, (R() * .3 + .04) * w | 0), bh = Math.max(2, (R() * .14 + .01) * h | 0);
        const x = R() * (w - bw) | 0, y = R() * (h - bh) | 0;
        ctx.drawImage(mosh, x, y, bw, bh, x + ((R() - .5) * (hard ? 18 : 6) | 0), y + ((R() - .5) * (hard ? 6 : 2) | 0), bw, bh);
      } else if (move === 'slip') {     // whole rows slide sideways
        const y = R() * h | 0, bh = Math.max(1, R() * h * .06 | 0);
        ctx.drawImage(mosh, 0, y, w, bh, (R() - .5) * w * .25 * grow | 0, y, w, bh);
      } else if (move === 'melt') {     // columns drip down
        const x = R() * w | 0, bw = Math.max(1, R() * w * .05 | 0), y = R() * h * .7 | 0, len = h - y;
        ctx.drawImage(mosh, x, y, bw, len, x, y + 1 + (R() * 3 * grow | 0), bw, len);
      } else if (move === 'shuffle') {  // macroblocks swapped round the frame
        const g = Math.max(4, Math.round(w / 24)), sx = (R() * w / g | 0) * g, sy = (R() * h / g | 0) * g;
        const dx = (R() * w / g | 0) * g, dy = (R() * h / g | 0) * g;
        ctx.drawImage(base, sx, sy, g, g, dx, dy, g, g);
      } else if (move === 'crush') {    // a patch drops to big blocks
        const bw = Math.max(6, R() * w * .3 | 0), bh = Math.max(6, R() * h * .25 | 0), x = R() * (w - bw) | 0, y = R() * (h - bh) | 0;
        const k = 3 + (R() * 4 * grow | 0);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(mosh, x, y, bw, bh, x, y, Math.max(1, bw / k | 0), Math.max(1, bh / k | 0));
        ctx.drawImage(mosh, x, y, Math.max(1, bw / k | 0), Math.max(1, bh / k | 0), x, y, bw, bh);
      } else if (move === 'split') {    // a colour ghost pulled off to one side
        const y = R() * h | 0, bh = Math.max(2, R() * h * .2 | 0);
        ctx.globalAlpha = .3 + .15 * age;
        ctx.drawImage(base, 0, y, w, bh, (R() - .5) * 12 * grow, y + (R() - .5) * 2, w, bh);
        ctx.globalAlpha = 1;
      } else {                          // tear: one band pulled far across and left to smear
        const y = R() * h | 0, bh = Math.max(2, R() * h * .12 | 0), dx = (R() < .5 ? -1 : 1) * (4 + R() * 14 * grow) | 0;
        ctx.drawImage(mosh, 0, y, w, bh, dx, y, w, bh);
      }
    }
    if (hard && R() < .35) {
      const y = R() * h | 0, bh = Math.max(1, R() * h * .05 | 0), dx = (R() - .5) * w * .2 | 0;
      ctx.drawImage(base, 0, y, w, bh, dx, y, w, bh);
    }
  }

  async function show() {
    try { small = await load(SMALL); } catch { root.classList.add('is-ready'); return; }
    if (!open) return;
    bitmap(small); shown = 1; root.classList.add('is-ready');
    if (!reduce) { cancelAnimationFrame(raf); raf = requestAnimationFrame(glitch); }
    load(FULL).then(img => {
      if (!open) return;
      detail = img; img.className = 'splash-detail'; img.alt = ''; img.setAttribute('aria-hidden', 'true');
      art.append(img); spots(); requestAnimationFrame(() => img.classList.add('is-on'));
    }).catch(() => {});
  }

  // The products page's four spinning 3D icons, each a link of its own: a press on one goes there instead of in.
  // Their stills show at once; the live ones (site/product-portals.mjs) come after the art and the page's scripts.
  const DOORS = [['eden', '/showroom', 'Eden'], ['lab', '/lab#make', 'Garment Lab'], ['gallery', '/gallery', 'Gallery'], ['archive', '/archive', 'Archive']];
  let doors = null, icons = null;
  // The icons are bitmapped like the collage: one dot per DOT CSS pixels, a few levels a channel, hard edges.
  // Finer on a phone, where they are small: whole screen pixels nearest 1.3 CSS px.
  const dpr = window.devicePixelRatio || 1, DOT = innerWidth < 700 || innerHeight < 500 ? Math.ceil(1.33 * dpr - .01) / dpr : 2;
  function dots(ctx, w, h) {
    try {
      const data = ctx.getImageData(0, 0, w, h), d = data.data, levels = 3;
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
        if (d[i + 3] < 110) { d[i + 3] = 0; continue; }
        const t = (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16 - .5;
        d[i + 3] = 255;
        for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, Math.max(0, Math.round(d[i + k] / 255 * levels + t) / levels * 255));
      }
      ctx.putImageData(data, 0, 0);
    } catch {}
  }
  // The stills the same way, so nothing smooth shows before the live ones arrive.
  async function dotStill(img) {
    try {
      const pic = await load(img.dataset.src), box = img.parentElement.getBoundingClientRect();
      const w = Math.max(1, Math.round(box.width / DOT)), h = Math.max(1, Math.round(box.height / DOT));
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const ctx = c.getContext('2d', { willReadFrequently: true }), k = Math.min(w / pic.naturalWidth, h / pic.naturalHeight);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(pic, (w - pic.naturalWidth * k) / 2, (h - pic.naturalHeight * k) / 2, pic.naturalWidth * k, pic.naturalHeight * k);
      dots(ctx, w, h); img.src = c.toDataURL();
    } catch { img.src = img.dataset.src; }
  }
  const onDoor = event => event?.target?.closest?.('.splash-door');
  function makeDoors() {
    doors = document.createElement('nav'); doors.className = 'splash-doors'; doors.setAttribute('aria-label', 'Places');
    Object.assign(doors.dataset, { apple: '/site/netlify-snippets/apple-leaf-optimized.glb', garments: '3', distance: '1.1' });
    doors.innerHTML = DOORS.map(([kind, href, name]) => `<a class="splash-door" data-portal="${kind}" href="${href}"><span data-portal-stage aria-hidden="true"><img data-src="/site/portals/${kind}.webp?v=2" width="477" height="240" alt="" decoding="async" draggable="false"><canvas data-portal-canvas></canvas></span><strong>${name}</strong></a>`).join('');
    return doors;
  }
  async function spin() {
    if (reduce || navigator.connection?.saveData) return;
    const nav = doors;
    if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
    await new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 1500 }));
    // The page's own copy of the module, whatever version it carries.
    const src = document.querySelector('script[src*="product-portals.mjs"]')?.src;
    if (!src || !open || nav !== doors) return;
    const { setupProductPortals } = await import(src);
    if (open && nav === doors) icons = setupProductPortals(nav, { cell: DOT, paint: dots });
  }

  // The way in: a shop button in the manner of an old fantasy game's interface, drawn here pixel by pixel (our own
  // art and lettering): a carved stone-brown panel with iron studs, coins, yellow words with a hard black shadow.
  const GLYPHS = {
    S: ['.#####.', '##...##', '##.....', '.#####.', '.....##', '##...##', '.#####.'],
    C: ['.#####.', '##...##', '##.....', '##.....', '##.....', '##...##', '.#####.'],
    h: ['##....', '##....', '#####.', '##..##', '##..##', '##..##', '##..##'],
    o: ['......', '......', '.####.', '##..##', '##..##', '##..##', '.####.'],
    p: ['......', '......', '#####.', '##..##', '##..##', '##..##', '#####.', '##....', '##....'],
    n: ['......', '......', '#####.', '##..##', '##..##', '##..##', '##..##'],
    t: ['.##.', '.##.', '####', '.##.', '.##.', '.##.', '..##'],
    i: ['##', '..', '##', '##', '##', '##', '##'],
    u: ['......', '......', '##..##', '##..##', '##..##', '##..##', '.#####'],
    e: ['......', '......', '.####.', '##..##', '######', '##....', '.####.'],
  };
  // Two stacks of coins: k outline, d/m/l gold from dark to light, w glint.
  const COINS = ['..kkkkk.....', '.kwllllk....', '.kdmmmdk....', '.klllllk....', '.kdmmmdkkkk.', '.klllllkllwk', '.kdmmmdkmmdk', '.klllllklllk', '.kdmmmdkmmdk', '.klllllklllk', '..kkkkk.kkk.'];
  const GOLD = { k: '#1c1206', d: '#a8690c', m: '#e0a01c', l: '#ffd54a', w: '#fff6c0' };
  function shopButton(button, word) {
    const H = 20, letters = [...word].map(c => GLYPHS[c]), textW = letters.reduce((w, g) => w + g[0].length + 1, -1);
    const W = 9 + 12 + 5 + textW + 11;
    const draw = state => {
      const c = document.createElement('canvas'); c.width = W; c.height = H; c.className = `shop-${state}`; c.setAttribute('aria-hidden', 'true');
      const ctx = c.getContext('2d'), lit = state === 'lit', px = (x, y, w, h, colour) => { ctx.fillStyle = colour; ctx.fillRect(x, y, w, h); };
      px(1, 0, W - 2, H, '#0c0905'); px(0, 1, W, H - 2, '#0c0905');              // outline, its corners off
      px(1, 1, W - 2, H - 2, lit ? '#a08c68' : '#8a7858'); px(2, 2, W - 3, H - 3, '#2f2618'); // the outer bevel
      px(2, 2, W - 4, H - 4, lit ? '#6f5e42' : '#5d4f38');
      px(3, 3, W - 6, H - 6, '#241c11'); px(4, 4, W - 7, H - 7, lit ? '#8d7a58' : '#75654a'); // the carved groove
      const base = lit ? [92, 78, 55] : [73, 62, 44];
      for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) {          // worn stone: a fixed speckle
        const n = ((x * 73 ^ y * 151 ^ x * y * 7) >>> 1) % 11, v = (n < 2 ? -9 : n > 8 ? 8 : 0) + (y < 7 ? 5 : y > H - 7 ? -5 : 0);
        px(x, y, 1, 1, `rgb(${base[0] + v},${base[1] + v},${base[2] + v})`);
      }
      for (const [x, y] of [[2, 2], [W - 6, 2], [2, H - 6], [W - 6, H - 6]]) {   // iron studs
        px(x, y, 4, 4, '#0c0905'); px(x + 1, y + 1, 2, 2, '#8f8f8a'); px(x + 1, y + 1, 1, 1, '#e4e2d6'); px(x + 2, y + 2, 1, 1, '#4d4d4a');
      }
      COINS.forEach((row, y) => [...row].forEach((k, x) => { if (GOLD[k]) px(9 + x, 5 + y, 1, 1, GOLD[k]); }));
      for (const [off, colour] of [[1, '#000'], [0, lit ? '#fff' : '#ffff00']]) {
        let x = 26;
        for (const g of letters) { g.forEach((row, y) => [...row].forEach((k, i) => { if (k === '#') px(x + i + off, 6 + y + off, 1, 1, colour); })); x += g[0].length + 1; }
      }
      return c;
    };
    button.style.setProperty('--cells', W); button.replaceChildren(draw('rest'), draw('lit'));
  }

  function enter(event) {
    if (!open || closing) return;
    if (onDoor(event) && (event.type === 'click' || event.key === 'Enter')) return;
    if (event?.type === 'keydown' && !['Enter', ' ', 'Escape', 'ArrowDown', 'PageDown'].includes(event.key)) return;
    event?.preventDefault?.();
    if (landing.then) { closing = true; location.href = landing.then; return; }
    close();
  }

  function close() {
    if (!open) return;
    open = false; closing = true; cancelAnimationFrame(raf);
    root.classList.add('is-leaving');
    html.classList.remove('btr-splashing'); document.body.classList.remove('btr-cover-open');
    removeEventListener('keydown', enter, true); removeEventListener('wheel', wheel, { passive: false });
    setTimeout(() => { root.hidden = true; icons?.destroy(); icons = null; root.replaceChildren(); closing = false; dispatchEvent(new Event('resize')); document.dispatchEvent(new Event('btr:page-visibility')); }, reduce ? 50 : 950);
    try { scrollTo(0, 0); } catch {}
    document.querySelector('main')?.focus?.({ preventScroll: true });
  }

  function wheel(event) { if (event.deltaY > 4) enter(event); else event.preventDefault(); }

  function start() {
    if (open) return;
    open = true; closing = false; shown = 0; detail = null;
    root.hidden = false; root.classList.remove('is-leaving', 'is-ready');
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Break Thy Rule');
    root.replaceChildren();
    art = document.createElement('div'); art.className = 'splash-art'; art.setAttribute('aria-hidden', 'true');
    mosh = document.createElement('canvas'); mosh.className = 'splash-mosh'; art.append(mosh);
    const shade = document.createElement('div'); shade.className = 'splash-shade';
    const mark = document.createElement('h1'); mark.className = 'splash-mark'; mark.textContent = 'BreakThyRule';
    const button = document.createElement('button'); button.type = 'button'; button.className = 'splash-enter';
    shopButton(button, landing.then ? 'Continue' : 'Shop');
    button.setAttribute('aria-label', landing.then ? 'Continue to the page you opened' : 'Shop Break Thy Rule');
    root.append(art, shade, mark, makeDoors(), button);
    html.classList.add('btr-splashing'); document.body.classList.add('btr-cover-open');
    root.addEventListener('click', enter);
    addEventListener('keydown', enter, true);
    addEventListener('wheel', wheel, { passive: false });
    let touchY = null;
    root.addEventListener('touchstart', e => { touchY = e.touches[0]?.clientY ?? null; }, { passive: true });
    root.addEventListener('touchend', e => { const y = e.changedTouches[0]?.clientY; if (touchY != null && y != null && touchY - y > 40) enter(e); touchY = null; });
    root.tabIndex = -1; queueMicrotask(() => root.focus({ preventScroll: true }));
    doors.querySelectorAll('img').forEach(dotStill);
    show(); spin().catch(() => {});
    let resizeTimer = 0;
    addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => { if (open && small) { bitmap(small); spots(); doors.querySelectorAll('img').forEach(dotStill); } }, 200); });
  }

  window.btrSplash = { open: start, close, state: () => ({ open, shown, move: order[phase], detail: !!detail, cells: mosh ? [mosh.width, mosh.height] : null }) };
  if (wanted) start(); else root.hidden = true;
})();
