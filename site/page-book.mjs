// A book whose pages are pictures (scans from the Internet Archive, PDFs), opened like our own books in site/book-pages.mjs:
// the closed book lies there the moment it is asked for, its cover swings open when the first page is in, and every turn
// is a leaf of paper that bends. Used by site/book-view.mjs. Look: `.pb-*` at the end of site/reading-room.css.
//   createPageBook({ record, place, cover, tools, onError }) -> { el, open({ count, ratio, page, first }), state() }
//   page(i, px) gives page i (from 0) as { url, ratio?, free? }, about px pixels wide.
import { h, icon, button, toast, reduced } from '/site/reading-ui.mjs?v=rrd19adb065e';
import * as store from '/site/reading-store.mjs?v=rrd19adb065e';

const STRIPS = 13, KEEP = 9, ZOOMS = [1, 1.4, 1.9, 2.5, 3.2];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n)), ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const pause = ms => new Promise(done => setTimeout(done, ms));
// The first page of the pair that page i lies in: a book's first page stands alone on the right, then 2-3, 4-5...
export const pairOf = (i, n, count) => { const at = clamp(i, 0, Math.max(0, count - 1)); return n === 1 ? at : at % 2 ? at : at - 1; };
// Deep binding cloths, one per title, always the same one.
const CLOTHS = ['#4a1f1c', '#1f3328', '#1e2b45', '#4b3417', '#38203c', '#23373b', '#5a3a22', '#2d2a26'];
export const clothFor = title => { let n = 7; for (const c of String(title)) n = Math.imul(n, 31) + c.charCodeAt(0) | 0; return CLOTHS[(n >>> 0) % CLOTHS.length]; };

// The front board: the book's own cover where it is a good picture (`whole`), else cloth with the title in gilt.
export function frontBoard({ title, author, cover }, whole) {
  const image = cover && h('img', { alt: '', decoding: 'async', src: cover, onerror: event => { event.target.closest('.pb-front')?.classList.remove('is-whole'); event.target.remove(); } });
  return h('div', { className: 'pb-front' + (whole && cover ? ' is-whole' : '') }, image, h('strong', { textContent: String(title || '').split(/[:;(]/)[0].trim().slice(0, 90) }), h('i'), author && h('span', { textContent: author }));
}
// The closed book on its own, for a place that is still fetching its text (site/reader.mjs).
export const closedBook = (record, words) => h('div', { className: 'pb-closed' }, h('div', { className: 'pb-closed-book', ariaHidden: 'true', style: `--cloth:${clothFor(record.title)}` }, frontBoard(record, false), h('span', { className: 'btr-apple over', ariaHidden: 'true' }, h('i'))), h('p', { className: 'rdr-loading', role: 'status', textContent: words }));

export function createPageBook({ record, place, cover, tools }) {
  const face = side => h('div', { className: 'pb-page pb-' + side }), left = face('l'), right = face('r');
  const stackL = h('i', { className: 'pb-stack pb-l' }), stackR = h('i', { className: 'pb-stack pb-r' });
  const lid = h('div', { className: 'pb-lid', ariaHidden: 'true' }, h('div', { className: 'pb-lid-front' }, frontBoard(record, cover), h('i', { className: 'pb-sheen' }), h('span', { className: 'btr-apple over', ariaHidden: 'true' }, h('i'))), h('div', { className: 'pb-lid-back' }));
  const book = h('div', { className: 'pb-book is-shut', style: `--cloth:${clothFor(record.title)}` }, h('i', { className: 'pb-board' }), stackL, stackR, left, right, h('i', { className: 'pb-gutter' }), lid);
  const desk = h('div', { className: 'pb-desk', tabIndex: 0, role: 'region', ariaLabel: record.title + ', the printed pages' }, book);
  const nav = (dir, name, glyph) => h('button', { type: 'button', className: 'pb-nav pb-' + (dir < 0 ? 'l' : 'r'), ariaLabel: name, title: name, hidden: true, onclick: () => turn(dir) }, icon(glyph, 22));
  const back = nav(-1, 'Previous page', 'back'), next = nav(1, 'Next page', 'next'), say = h('p', { className: 'pb-say', role: 'status', textContent: 'Opening the book…' });
  const el = h('div', { className: 'pb' }, desk, back, next, say);
  let count = 0, ratio = .68, sized = false, page = null, k = 0, n = 1, pw = 0, ph = 0, zoom = 0, opened = false, leaf = null, saver = 0, gone = false, field = null;
  const got = new Map(), quiet = () => reduced() || document.hidden || !el.isConnected;
  const live = i => el.querySelectorAll(`.pb-page[data-i="${i}"]`);

  // ---------- the pages ----------
  function fill(sheet, i) {
    sheet.dataset.i = i; const has = got.get(i), blank = i < 0 || i >= count; sheet.classList.toggle('is-end', blank && opened); sheet.classList.toggle('is-in', Boolean(has?.url));
    if (blank) { sheet.replaceChildren(); return sheet; }
    if (has?.url) { const old = sheet.querySelector('img'); if (old?.getAttribute('src') !== has.url) sheet.replaceChildren(h('img', { alt: `Page ${i + 1} of ${record.title}`, decoding: 'sync', draggable: false, src: has.url })); }
    else if (has?.failed) sheet.replaceChildren(h('p', { className: 'pb-miss' }, `Page ${i + 1} could not be fetched. `, button('Try again', { className: 'bkv-btn', onclick: () => { got.delete(i); want(i); } })));
    else sheet.replaceChildren(h('span', { className: 'pb-ink', ariaHidden: 'true' }), h('span', { className: 'btr-apple over', ariaHidden: 'true' }, h('i')));
    return sheet;
  }
  const pixels = () => Math.round(pw * Math.min(2, devicePixelRatio || 1));
  // Fetches a page once; again, sharper, when the pages have been made much larger.
  function want(i) {
    if (i < 0 || i >= count || gone || !page) return Promise.resolve();
    const px = pixels(), had = got.get(i); if (had && !had.failed && px <= had.px * 1.25) return had.job;
    const entry = { px, url: had?.url || '', free: had?.free };
    entry.job = page(i, px).then(made => { if (gone || got.get(i) !== entry) { made.free?.(); return; } const old = entry.free; entry.url = made.url; entry.free = made.free; if (!sized && made.ratio) { sized = true; ratio = clamp(made.ratio, .45, 1.6); if (!leaf) layout(); } for (const sheet of live(i)) fill(sheet, i); if (old) setTimeout(old, 1500); })
      .catch(() => { if (got.get(i) !== entry) return; if (!entry.url) entry.failed = true; for (const sheet of live(i)) fill(sheet, i); });
    got.set(i, entry); for (const sheet of live(i)) if (!entry.url) fill(sheet, i); return entry.job;
  }
  const shown = () => (n === 2 ? [k, k + 1] : [k]).filter(i => i >= 0 && i < count);
  async function gather() {
    const from = k, now = shown(); await Promise.race([Promise.all(now.map(want)), pause(1600)]); if (gone || k !== from) return;
    for (let i = 1; i <= n * 2; i++) want(now.at(-1) + i); want(now[0] - 1); if (n === 2) want(now[0] - 2);
    for (const [i, entry] of got) if (Math.abs(i - k) > KEEP) { got.delete(i); entry.free?.(); }
  }

  // ---------- setting the book on the desk ----------
  function layout() {
    const W = desk.clientWidth, H = desk.clientHeight; if (!W || !H) return; const low = H < 430, was = shown()[0] ?? 0, old = n;
    n = !low && W >= 860 && W / H > 1.02 ? 2 : 1; const small = W < 620, padX = small ? 22 : 96, padY = W <= 700 ? 84 : 56; // a phone keeps a strip under the book for the arrows
    let wide = Math.min((W - padX) / n, low ? 640 : (H - padY) * ratio); wide = Math.floor(wide * ZOOMS[zoom]); pw = wide; ph = Math.round(wide / ratio);
    book.style.setProperty('--pw', pw + 'px'); book.style.setProperty('--ph', ph + 'px'); book.dataset.pages = n;
    desk.classList.toggle('is-wide', pw * n > W); desk.classList.toggle('is-tall', ph > H);
    if (old !== n || !opened) k = pairOf(was, n, count || 1); show(k, true);
  }
  function show(at, still) {
    k = at; if (n === 2) fill(left, k); else { left.replaceChildren(); delete left.dataset.i; } fill(right, n === 2 ? k + 1 : k);
    const part = count > 1 ? clamp(k / (count - 1), 0, 1) : 0; stackL.style.width = 2 + part * 11 + 'px'; stackR.style.width = 2 + (1 - part) * 11 + 'px';
    back.disabled = !can(-1); next.disabled = !can(1); if (!opened) return; gather();
    const now = shown(), number = now.at(-1) === count - 1 ? count : now[0] + 1; if (field && document.activeElement !== field) field.value = now[0] + 1;
    if (!still) { clearTimeout(saver); saver = setTimeout(() => store.setScan(place, number, count, record), 900); }
  }
  const can = dir => dir > 0 ? k + n < count : n === 2 ? k > 0 : k > 0;

  // ---------- the turning leaf: strips that each lean a little further than the one before, so the paper bends ----------
  const copy = (i, side) => fill(face(side), i);
  function makeLeaf(front, behind, under, dir) {
    const strips = [], wide = pw / STRIPS, stage = h('div', { className: 'pb-leaf', ariaHidden: 'true', inert: true }), shade = h('i', { className: 'pb-shade' }); let parent = stage;
    for (let s = 0; s < STRIPS; s++) {
      const cut = (sheet, x) => { const twin = sheet.cloneNode(true); twin.style.left = -x + 'px'; return twin; }, faces = [h('div', { className: 'pb-side' }, cut(front, s * wide)), h('div', { className: 'pb-side pb-behind' }, cut(behind, pw - (s + 1) * wide))];
      const strip = h('div', { className: 'pb-strip', style: `left:${s ? wide : 0}px;width:${wide + (s < STRIPS - 1 ? .7 : 0)}px` }, ...faces); parent.append(strip); parent = strip; strips.push([strip, faces]);
    }
    if (under) under.classList.add('pb-under', dir > 0 && n === 2 ? 'is-l' : 'is-r');
    const nodes = [under, shade, stage].filter(Boolean); book.append(...nodes);
    return { done: false, set(p) {
      let before = 0; strips.forEach(([strip, faces], s) => {
        const angle = 180 * ease(clamp(p * 1.3 - .3 * (1 - s / (STRIPS - 1)), 0, 1)); strip.style.transform = `rotateY(${before - angle}deg)`; before = angle; const lean = Math.sin(angle * Math.PI / 180);
        faces[0].style.filter = `brightness(${(1 - lean * .34).toFixed(3)})`; faces[1].style.filter = `brightness(${(1 - lean * .22).toFixed(3)})`; if (n === 1) faces[1].style.opacity = clamp((1 - p) * 4, 0, 1);
      }); shade.style.opacity = (Math.sin(p * Math.PI) * .5).toFixed(3);
    }, drop() { if (this.done) return; this.done = true; for (const node of nodes) node.remove(); if (leaf === this) leaf = null; this.after?.(); } };
  }
  function run(sheet, from, to, ms) { const began = performance.now(), step = now => { if (sheet.done) return; const t = clamp((now - began) / ms, 0, 1); sheet.set(from + (to - from) * t); if (t < 1) requestAnimationFrame(step); else sheet.drop(); }; sheet.set(from); requestAnimationFrame(step); }
  function leafFor(dir, to, still) {
    leaf?.drop(); const was = k; show(to, still);
    if (n === 1) return leaf = dir > 0 ? makeLeaf(copy(was, 'r'), face('l'), null, 1) : makeLeaf(copy(to, 'r'), face('l'), copy(was, 'r'), -1);
    return leaf = dir > 0 ? makeLeaf(copy(was + 1, 'r'), copy(to, 'l'), copy(was, 'l'), 1) : makeLeaf(copy(to + 1, 'r'), copy(was, 'l'), copy(was + 1, 'r'), -1);
  }
  function goTo(i, quick) {
    if (!opened) return; const to = pairOf(i, n, count); if (to === k) return; const dir = to > k ? 1 : -1; desk.scrollTop = 0;
    if (quick || quiet()) { leaf?.drop(); show(to); return; } run(leafFor(dir, to), dir > 0 ? 0 : 1, dir > 0 ? 1 : 0, n === 2 ? 760 : 520);
  }
  function turn(dir) { if (can(dir)) goTo(Math.max(0, k + dir * n + (n === 2 && k + dir * n < 0 ? 1 : 0))); }

  // ---------- fingers, mouse, keys ----------
  let hold = null, tap = 0;
  const zoomedIn = () => desk.classList.contains('is-wide') || (window.visualViewport?.scale || 1) > 1.05;
  desk.addEventListener('pointerdown', event => { if (!event.isPrimary) { if (hold?.sheet) release(event, true); hold = null; return; } if (opened && !event.button && !event.target.closest('button') && !zoomedIn()) hold = { id: event.pointerId, x: event.clientX, y: event.clientY, t: performance.now() }; });
  const move = event => {
    if (!hold || event.pointerId !== hold.id) return; const dx = event.clientX - hold.x, dy = event.clientY - hold.y;
    if (!hold.dir) { if (Math.abs(dy) > 24 && Math.abs(dy) > Math.abs(dx)) { hold = null; return; } if (Math.abs(dx) < 10) return; hold.dir = dx < 0 ? 1 : -1; hold.from = k; if (can(hold.dir) && !reduced()) hold.sheet = leafFor(hold.dir, pairOf(Math.max(0, k + hold.dir * n + (n === 2 && k + hold.dir * n < 0 ? 1 : 0)), n, count), true); }
    if (hold.sheet) { const pull = clamp(-dx * hold.dir / (pw * (n === 2 ? 1.6 : .95)), 0, 1); hold.p = hold.dir > 0 ? pull : 1 - pull; hold.sheet.set(hold.p); }
  };
  function release(event, cancel) {
    if (!hold || !cancel && event.pointerId !== hold.id) return; const { dir, sheet, x, t, from, p = 0 } = hold, far = Math.abs(event.clientX - x), keep = !cancel && event.type === 'pointerup' && (far > pw * .3 || far > 26 && performance.now() - t < 320) && (event.clientX - x) * dir < 0; hold = null;
    if (!dir) { // a tap near an edge turns; two taps in the middle bring the page closer
      if (event.type !== 'pointerup' || performance.now() - t > 400) return; const box = book.getBoundingClientRect(), at = (event.clientX - box.left) / box.width;
      if (at > .8) turn(1); else if (at < .2) turn(-1); else if (performance.now() - tap < 340) { tap = 0; size(zoom ? -zoom : 2, event); } else tap = performance.now(); return;
    }
    if (!sheet) { if (keep) turn(dir); return; } if (sheet.done) return; const to = keep === (dir > 0) ? 1 : 0; if (keep) show(k); else sheet.after = () => show(from); run(sheet, p, to, 120 + 360 * Math.abs(to - p));
  }
  desk.addEventListener('dblclick', event => { if (zoomedIn() && !event.target.closest('button')) size(-zoom, event); });
  let wheel = 0, rest = 0;
  desk.addEventListener('wheel', event => { if (!opened || event.ctrlKey || zoomedIn() || desk.classList.contains('is-tall')) return; event.preventDefault(); const now = performance.now(); if (now < rest) { wheel = 0; return; } wheel += Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY; if (Math.abs(wheel) > 50) { rest = now + 600; const dir = Math.sign(wheel); wheel = 0; turn(dir); } }, { passive: false });
  desk.addEventListener('keydown', event => { if (event.altKey || event.metaKey || event.ctrlKey || event.target.closest('button,input')) return; const tall = desk.classList.contains('is-tall'), act = { ArrowRight: () => turn(1), ArrowLeft: () => turn(-1), PageDown: () => turn(1), PageUp: () => turn(-1), Home: () => goTo(0), End: () => goTo(count - 1), ' ': tall ? null : () => turn(event.shiftKey ? -1 : 1) }[event.key]; if (act) { event.preventDefault(); act(); } });
  function size(step, at) {
    const to = clamp(zoom + step, 0, ZOOMS.length - 1); if (to === zoom) return; const box = book.getBoundingClientRect(), view = desk.getBoundingClientRect(), cx = at?.clientX ?? view.left + view.width / 2, cy = at?.clientY ?? view.top + view.height / 2, fx = (cx - box.left) / box.width, fy = (cy - box.top) / box.height;
    leaf?.drop(); zoom = to; layout(); const now = book.getBoundingClientRect(); desk.scrollLeft += now.left + fx * now.width - cx; desk.scrollTop += now.top + fy * now.height - cy; smaller.disabled = !zoom; larger.disabled = zoom === ZOOMS.length - 1;
  }
  const smaller = h('button', { type: 'button', className: 'bkv-btn bkv-zoom', ariaLabel: 'Smaller pages', title: 'Smaller pages', textContent: 'A−', disabled: true, onclick: () => size(-1) }), larger = h('button', { type: 'button', className: 'bkv-btn bkv-zoom', ariaLabel: 'Larger pages', title: 'Larger pages', textContent: 'A+', onclick: () => size(1) });

  function pager() {
    field = h('input', { type: 'number', min: 1, max: count, value: (shown()[0] ?? 0) + 1, className: 'bkv-page-n', inputMode: 'numeric', ariaLabel: `Page, of ${count}` });
    const go = () => goTo((Number(field.value) || 1) - 1); field.onchange = go; field.onkeydown = event => { if (event.key === 'Enter') { event.preventDefault(); go(); desk.focus({ preventScroll: true }); } };
    tools.prepend(h('div', { className: 'bkv-pager' }, h('label', {}, h('span', { textContent: 'Page ' }), field, h('span', { textContent: ' of ' + count })),
      count > 2 && h('button', { type: 'button', className: 'bkv-btn bkv-random', ariaLabel: 'Random page', title: 'A random page', onclick: () => { let i = Math.floor(Math.random() * (count - 1)); if (i >= k) i++; goTo(i); } }, icon('dice', 17)), smaller, larger));
  }

  // ---------- opening ----------
  // `first`: the page a new reader lands on (from 0), or a promise of it: a scan's title page, past its cover and blanks.
  async function open(about) {
    if (gone) return; count = about.count; page = about.page; if (about.ratio) { ratio = about.ratio; sized = true; }
    const had = store.scan(place), asked = record.page > 0 && record.page <= count ? record.page : 0, kept = !asked && had && !had.fin && had.p > 1 && had.p <= count ? had.p : 0, fresh = !asked && !kept, first = fresh ? await Promise.race([about.first, pause(1800)]) : 0, from = fresh ? clamp(first || 0, 0, count - 1) : (asked || kept) - 1; if (gone) return;
    k = pairOf(from, n, count); layout(); pager();
    // the cover waits for the page under it, but never long: after that the page comes in on the open book
    await Promise.race([Promise.all(shown().map(want)), pause(2600)]); if (gone) return;
    const settle = risen - performance.now(); if (settle > 0) await pause(settle); if (gone) return;
    say.remove(); opened = true; el.classList.add('is-open'); back.hidden = next.hidden = false; show(k, true);
    const end = () => { lid.remove(); book.classList.remove('is-shut', 'is-opening'); };
    if (quiet()) end(); else {
      book.classList.add('is-opening'); const slow = { duration: 1050, easing: 'cubic-bezier(.5,.05,.25,1)', fill: 'both' };
      const swing = lid.animate(n === 2 ? [{ transform: 'rotateY(0)' }, { transform: 'rotateY(-180deg)' }] : [{ transform: 'rotateY(0)', opacity: 1 }, { opacity: 1, offset: .6 }, { transform: 'rotateY(-172deg)', opacity: 0 }], slow);
      if (n === 2) book.animate([{ transform: `translateX(${-pw / 2}px)` }, { transform: 'none' }], { ...slow, fill: 'none' }); swing.onfinish = end; setTimeout(end, 1500);
    }
    if (kept) toast(`Back on page ${kept}.`, { action: 'Start again', onAction: () => goTo(0) });
    if (from > 0 || kept) show(k);
  }
  let risen = performance.now();
  requestAnimationFrame(() => { layout(); if (!quiet()) { risen = performance.now() + 380; book.animate([{ opacity: 0, translate: '0 46px', scale: '.9' }, { opacity: 1, translate: '0 0', scale: '1' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' }); } });
  const eyes = new ResizeObserver(() => { leaf?.drop(); layout(); }); eyes.observe(desk);
  addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', release); addEventListener('pointercancel', release);
  function close() { if (gone) return; gone = true; clearTimeout(saver); if (opened && count) { const now = shown(); if (now.length && now.at(-1) > 0) store.setScan(place, now.at(-1) === count - 1 ? count : now[0] + 1, count, record); } eyes.disconnect(); removeEventListener('pointermove', move); removeEventListener('pointerup', release); removeEventListener('pointercancel', release); for (const entry of got.values()) entry.free?.(); got.clear(); }
  return { el, open, close, goTo, turn, focus: () => desk.focus({ preventScroll: true }), state: () => ({ page: (shown()[0] ?? 0) + 1, count, pages: n, open: opened, ready: shown().every(i => got.get(i)?.url), turning: Boolean(leaf), zoom: ZOOMS[zoom], kept: got.size }) };
}
