// The open book the reader's text lies in (site/reader.mjs, look "Book"): two facing pages, or one on a narrow screen.
// The article itself never changes: CSS columns lay it out page after page and the book shows one or two of them, so a
// paragraph stays one text node (highlights, search, notes and reading aloud all work on it). A turn is a leaf cut in
// upright strips that each lean a little further than the one before, so the paper bends; its two faces are copies.
// Paper, endpaper and desk: tools/site/build-reader-paper.py. Look: `.bk-*` at the end of site/reading-room.css.
import { h, icon, reduced } from '/site/reading-ui.mjs?v=rrebbec744a3';

const STRIPS = 13, clamp = (n, a, b) => Math.max(a, Math.min(b, n)), ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

// hooks: label(k) -> { head, foot, end }, moved(), over(dir, turn) the next or previous chapter, cloned(faces)
export function createBook(page, scroll, hooks) {
  const face = side => h('div', { className: 'bk-paper bk-' + side, ariaHidden: 'true' }), left = face('l'), right = face('r');
  const heads = [h('p', { className: 'bk-head bk-l' }), h('p', { className: 'bk-head bk-r' })], feet = [h('p', { className: 'bk-foot bk-l' }), h('p', { className: 'bk-foot bk-r' })];
  const corner = (dir, name, glyph) => h('button', { type: 'button', className: 'bk-corner bk-' + (dir < 0 ? 'l' : 'r'), title: name, ariaLabel: name, onclick: () => turn(dir) }, icon(glyph, 20));
  const back = corner(-1, 'Previous page (←)', 'back'), next = corner(1, 'Next page (→)', 'next');
  const edge = dir => h('div', { className: 'bk-edge bk-' + (dir < 0 ? 'l' : 'r'), onclick: () => turn(dir) });
  const view = h('div', { className: 'bk-view' }, page), stackL = h('i', { className: 'bk-stack bk-l' }), stackR = h('i', { className: 'bk-stack bk-r' }), ribbon = h('i', { className: 'bk-ribbon', hidden: true });
  const el = h('div', { className: 'bk' }, h('i', { className: 'bk-board' }), stackL, stackR, left, right, edge(-1), edge(1), view, ...heads, ...feet, h('i', { className: 'bk-gutter' }), ribbon, back, next);
  let on = false, k = 0, n = 2, pw = 0, ph = 0, m = 0, mt = 0, th = 0, count = 1, spans = [], leaf = null, lid = null;
  const base = () => page.getBoundingClientRect().left, columnAt = x => Math.floor((x - base()) / pw + .02);
  // the pages an element lies on
  const on_ = node => { const rects = node.getClientRects(); return rects.length ? [Math.max(0, columnAt(rects[0].left)), Math.max(0, columnAt(rects[rects.length - 1].left))] : [0, 0]; };

  // ---------- setting the page ----------
  let set_ = '';
  const room = () => scroll.clientWidth - parseFloat(getComputedStyle(scroll).paddingRight) + 'x' + scroll.clientHeight;
  function layout() {
    const style = getComputedStyle(scroll), W = scroll.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight), H = scroll.clientHeight;
    on = H >= 400 && W >= 260; set_ = room(); if (!on) return false;
    n = W >= 860 && W / H > 1.02 ? 2 : 1; const small = W < 620;
    ph = Math.round(Math.min(H - (small ? 14 : 44), 1080)); pw = Math.floor(n === 2 ? Math.min((W - 76) / 2, ph * .82) : Math.min(W - (small ? 14 : 90), ph * .8 + (small ? 200 : 0)));
    m = Math.round(clamp(pw * .115, small ? 24 : 46, 74)); mt = small ? 44 : Math.round(clamp(ph * .085, 48, 76)); th = ph - mt - (small ? 58 : Math.round(clamp(ph * .095, 60, 84)));
    const set = (name, value) => el.style.setProperty(name, value + 'px'); set('--pw', pw); set('--ph', ph); set('--m', m); set('--mt', mt); set('--th', th); set('--cw', pw - 2 * m);
    el.dataset.pages = n; measure(); return true;
  }
  function measure() {
    const line = page.querySelector('.bk-last'); count = line ? on_(line)[1] + 1 : 1;
    spans = [...page.children].filter(node => node.getClientRects().length).map(node => [node, ...on_(node)]);
  }
  const first = at => clamp(at - at % n, 0, Math.max(0, count - 1 - (count - 1) % n));
  function show(at, quiet) { k = first(at); page.style.transform = `translateX(${-k * pw}px)`; dress(); if (!quiet) hooks.moved(); }
  // running heads, page numbers, and how much of the book lies on each side
  function side(at) { return n === 2 ? at % 2 ? 'r' : 'l' : 'r'; }
  const paperClass = (at, end) => (end ? ' is-end' : '') + (Math.floor(at / 2) % 2 ? ' is-flip' : '');
  function dress() {
    for (const [i, paper] of (n === 2 ? [left, right] : [null, right]).entries()) {
      if (!paper) { heads[0].textContent = feet[0].textContent = ''; continue; }
      const at = n === 2 ? k + i : k, text = at < count || n === 2 ? hooks.label(at, count) : {}; paper.className = `bk-paper bk-${i ? 'r' : 'l'}` + paperClass(at, text.end);
      heads[i].textContent = text.head || ''; feet[i].textContent = at < count ? text.foot || '' : '';
    }
    const part = hooks.part(k, count); stackL.style.width = 3 + part * 13 + 'px'; stackR.style.width = 3 + (1 - part) * 13 + 'px';
    back.disabled = k === 0 && !hooks.can(-1); next.disabled = k + n >= count && !hooks.can(1);
  }

  // ---------- a copy of one page, for the leaf and for what lies under it ----------
  function copy(at) {
    const where = side(at), text = hooks.label(at, count), sheet = h('div', { className: 'bk-face bk-is-' + where }, h('div', { className: `bk-paper bk-${where}` + paperClass(at, text.end) }));
    if (at >= count) return sheet;
    const touching = spans.filter(([, a, b]) => a <= at && b >= at), column = page.cloneNode(false); column.removeAttribute('tabindex');
    if (touching.length) {
      const [node, from] = touching[0], y = node.getClientRects()[0].top - page.getBoundingClientRect().top; if (y > .5) column.append(h('div', { style: `height:${y}px;margin:0` }));
      touching.forEach(([item], i) => { const twin = item.cloneNode(true); if (!i) twin.style.marginTop = '0'; column.append(twin); }); column.style.transform = `translateX(${-(at - from) * pw}px)`;
      for (const node of column.querySelectorAll('[id]')) node.removeAttribute('id');
    }
    sheet.append(h('div', { className: 'bk-view' }, column), h('p', { className: `bk-head bk-${where}`, textContent: text.head || '' }), h('p', { className: `bk-foot bk-${where}`, textContent: text.foot || '' })); return sheet;
  }
  const blank = () => h('div', { className: 'bk-face bk-is-l' }, h('div', { className: 'bk-paper bk-l' }));

  // ---------- the turning leaf ----------
  function makeLeaf(front, behind, under, dir) {
    const strips = [], wide = pw / STRIPS, stage = h('div', { className: 'bk-leaf', ariaHidden: 'true', inert: true }), shade = h('i', { className: 'bk-shade' }); let parent = stage;
    for (let i = 0; i < STRIPS; i++) {
      const cut = (sheet, x) => { const twin = sheet.cloneNode(true); twin.style.left = -x + 'px'; return twin; }, faces = [h('div', { className: 'bk-front' }, cut(front, i * wide)), h('div', { className: 'bk-back' }, cut(behind, pw - (i + 1) * wide))];
      const strip = h('div', { className: 'bk-strip', style: `left:${i ? wide : 0}px;width:${wide + (i < STRIPS - 1 ? .7 : 0)}px` }, ...faces);
      parent.append(strip); parent = strip; strips.push([strip, faces]);
    }
    if (under) under.classList.add('bk-under', dir > 0 ? 'is-l' : 'is-r');
    const nodes = [under, shade, stage].filter(Boolean); el.append(...nodes); hooks.cloned();
    const set = p => {
      let before = 0; strips.forEach(([strip, faces], i) => {
        const angle = 180 * ease(clamp(p * 1.3 - .3 * (1 - i / (STRIPS - 1)), 0, 1)); strip.style.transform = `rotateY(${before - angle}deg)`; before = angle;
        const lean = Math.sin(angle * Math.PI / 180); faces[0].style.filter = `brightness(${(1 - lean * .34).toFixed(3)})`; faces[1].style.filter = `brightness(${(1 - lean * .22).toFixed(3)})`; if (n === 1) faces[1].style.opacity = clamp((1 - p) * 4, 0, 1);
      });
      shade.style.opacity = (Math.sin(p * Math.PI) * .55).toFixed(3);
    };
    return { set, dir, done: false, drop() { if (this.done) return; this.done = true; this.after?.(); for (const node of nodes) node.remove(); el.classList.remove('is-turning'); if (leaf === this) leaf = null; hooks.cloned(); } };
  }
  function run(sheet, from, to, ms) {
    return new Promise(done => { const began = performance.now(), step = now => { if (sheet.done) return done(); const t = clamp((now - began) / ms, 0, 1); sheet.p = from + (to - from) * t; sheet.set(sheet.p); if (t < 1) requestAnimationFrame(step); else { sheet.drop(); done(); } }; sheet.set(from); requestAnimationFrame(step); });
  }
  // change() moves the text to where it will be; the leaf then covers the difference
  function leafFor(dir, change) {
    leaf?.drop(); lid?.(); const old = n === 2 ? [copy(k), copy(k + 1)] : [copy(k)]; change(); el.classList.add('is-turning');
    if (n === 1) { const now = copy(k); return leaf = dir > 0 ? makeLeaf(old[0], blank(), null, 0) : makeLeaf(now, blank(), old[0], -1); }
    return leaf = dir > 0 ? makeLeaf(old[1], copy(k), old[0], 1) : makeLeaf(copy(k + 1), old[0], old[1], -1);
  }
  function animate(dir, change) {
    if (!on || reduced() || !el.isConnected || document.hidden) { change(); return; }
    const sheet = leafFor(dir, change); run(sheet, dir > 0 ? 0 : 1, dir > 0 ? 1 : 0, n === 2 ? 780 : 560);
  }
  const inside = dir => dir > 0 ? k + n < count : k > 0;
  function pageSound() {
    if (document.body.classList.contains('ko-library')) document.dispatchEvent(new Event('eden:turn'));
  }
  function turn(dir) {
    if (!on) return;
    if (inside(dir)) { pageSound(); animate(dir, () => show(k + dir * n)); }
    else if (hooks.can(dir)) { pageSound(); hooks.over(dir); }
  }
  function goTo(at, quick) { const to = first(at); if (to === k) return; if (quick) show(to); else animate(to > k ? 1 : -1, () => show(to)); }

  // ---------- fingers, wheel ----------
  let hold = null;
  el.addEventListener('pointerdown', event => { if (event.pointerType !== 'mouse' && event.isPrimary) hold = { id: event.pointerId, x: event.clientX, y: event.clientY, t: performance.now() }; });
  addEventListener('pointermove', event => {
    if (!hold || event.pointerId !== hold.id || !on) return; const dx = event.clientX - hold.x, dy = event.clientY - hold.y;
    if (!hold.dir) { if (!getSelection().isCollapsed) { hold = null; return; } if (Math.abs(dy) > 24 && Math.abs(dy) > Math.abs(dx)) { hold = null; return; } if (Math.abs(dx) < 12) return; hold.dir = dx < 0 ? 1 : -1; hold.from = k; if (inside(hold.dir) && !reduced()) hold.sheet = leafFor(hold.dir, () => show(k + hold.dir * n, true)); }
    if (hold.sheet) { const pull = clamp(-dx * hold.dir / (pw * (n === 2 ? 1.6 : .95)), 0, 1); hold.p = hold.dir > 0 ? pull : 1 - pull; hold.sheet.set(hold.p); }
  }, { passive: true });
  const release = event => {
    if (!hold || event.pointerId !== hold.id) return; const { dir, sheet, x, t, from, p = 0 } = hold, far = Math.abs(event.clientX - x), keep = event.type === 'pointerup' && (far > pw * .3 || far > 28 && performance.now() - t < 320) && (event.clientX - x) * dir < 0; hold = null; if (!dir) return;
    if (!sheet) { if (keep) turn(dir); return; } if (sheet.done) { hooks.moved(); return; }
    const to = keep === (dir > 0) ? 1 : 0; run(sheet, p, to, 120 + 380 * Math.abs(to - p)); if (keep) { pageSound(); hooks.moved(); } else sheet.after = () => show(from);
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  let wheel = 0, rest = 0;
  scroll.addEventListener('wheel', event => { if (!on || event.ctrlKey || event.target.closest('.rdr-drawer')) return; event.preventDefault(); const now = performance.now(); if (now < rest) { wheel = 0; return; } wheel += Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY; if (Math.abs(wheel) > 50) { rest = now + 620; const dir = Math.sign(wheel); wheel = 0; turn(dir); } }, { passive: false });
  // a control reached with the Tab key on a page that is not open: turn to it
  page.addEventListener('focusin', event => { if (!on || event.target === page) return; const [at] = on_(event.target.closest('.bk-tag,.rdr-gut')?.parentNode || event.target); if (at < k || at >= k + n) show(at); });

  // ---------- opening: the front board swings over and the book slides to the middle ----------
  function openUp(front, cloth) {
    el.style.setProperty('--cloth', cloth); if (!on || reduced() || document.hidden) return; lid?.();
    const board = h('div', { className: 'bk-lid', ariaHidden: 'true' }, h('div', { className: 'bk-lid-front' }, front), h('div', { className: 'bk-lid-back' })); el.append(board); el.classList.add('is-opening');
    const slow = { duration: 1250, delay: 260, easing: 'cubic-bezier(.55,.06,.25,1)', fill: 'both' }, moves = [board.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(-180deg)' }], slow)];
    if (n === 2) moves.push(el.animate([{ transform: `translateX(${-pw / 2}px)` }, { transform: 'none' }], slow));
    const end = lid = () => { if (lid !== end) return; lid = null; for (const move of moves) move.cancel(); el.classList.remove('is-opening'); board.style.transform = 'rotateY(-180deg)'; board.lastChild.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'both' }).onfinish = () => board.remove(); };
    moves[0].onfinish = end;
  }
  return { el, layout, show, turn, animate, goTo, openUp, pagesOf: on_, columnAt, ribbon, fits: () => on && set_ === room(), stop(keepLid) { leaf?.drop(); if (!keepLid) lid?.(); hold = null; }, off() { on = false; page.style.transform = ''; }, get on() { return on; }, get k() { return k; }, get n() { return n; }, get count() { return count; }, get turning() { return Boolean(leaf); } };
}
