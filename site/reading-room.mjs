// The reading room's own tabs on archive.html: Read (the bookcase of whole books, continue reading, search inside every
// book, a random book or page), plus the reader's card. Stars on the books come from site/book-view.mjs. The reader itself is
// site/reader.mjs; saved state site/reading-store.mjs; the books site/data/reading/ (tools/site/build-reading-room.mjs).
// window.btrReading: state(), randomBook(), randomPage(), search(query), card().
import { h, icon, button, cover, toast, dialog, reduced, plural } from '/site/reading-ui.mjs?v=rrd19adb065e';
import { anyPage, books, book, pageAt, readingTime, searchAll, snippet } from '/site/reading-data.mjs?v=rrd19adb065e';
import * as store from '/site/reading-store.mjs?v=rrd19adb065e';
import { openFromPage, route } from '/site/reader.mjs?v=rrd19adb065e';
import { reading, readingRow, ownState } from '/site/collection.mjs?v=rrd19adb065e';
import { SIGN, BOXES, OWN, PLANS, planNow } from '/site/bookcase-still.mjs?v=rrd19adb065e';
import { circleSession } from '/site/reading-notes.mjs?v=rrd19adb065e';

const $ = id => document.getElementById(id);
const VIEW = 'btr-read-view';
let list = [], built = { read: false }, searching = null;
const slugHash = slug => [...slug].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
const progress = entry => { const at = store.place(entry.slug); return at ? { ...at, part: Math.min(1, at.done.length / entry.chapters.length) } : null; };

// ---------- Read ----------
async function buildRead() {
  const mount = $('read-room');
  try { list = await books(); }
  catch {
    mount.replaceChildren(h('div', { className: 'rr-empty' }, h('h2', { textContent: 'The shelves could not be reached.' }), h('p', { textContent: 'Check your connection, then try again.' }), button('Try again', { className: 'rr-btn rr-btn-solid', onclick: () => { built.read = false; buildRead(); } })));
    return;
  }
  built.read = true;
  const input = h('input', { id: 'rr-query', type: 'search', maxLength: 80, placeholder: 'A word, a name, or "an exact phrase"…', autocomplete: 'off' });
  const form = h('form', { className: 'rr-search', role: 'search', ariaLabel: 'Search inside every book', onsubmit: event => { event.preventDefault(); search(input.value); } },
    h('label', { for: 'rr-query', textContent: 'Search inside every book' }),
    h('div', { className: 'rr-search-row' }, input, h('button', { type: 'submit', className: 'rr-btn rr-btn-solid' }, icon('search', 16), h('span', { textContent: 'Search the text' }))));
  // Everything but the books sits below them (owner's choice), so a change of view goes back up to the books.
  const view = h('div', { className: 'rr-views', role: 'group', ariaLabel: 'How to show the books' },
    ...[['shelf', 'Bookcase'], ['list', 'List']].map(([id, label]) => h('button', { type: 'button', className: 'rr-view', data: { view: id }, ariaPressed: 'false', onclick: () => { try { localStorage.setItem(VIEW, id); } catch {} drawBooks(); $('rr-books').scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' }); } }, label)));
  mount.replaceChildren(
    h('h2', { className: 'rr-sr', textContent: 'Our books' }),
    $('rr-books') || h('section', { id: 'rr-books', className: 'rr-books', ariaLabel: 'All books' }),
    h('div', { className: 'rr-head rr-head-actions' }, button('Open a random book', { icon: 'dice', className: 'rr-btn', onclick: () => randomBook() }), view),
    form,
    h('section', { id: 'rr-results', className: 'rr-results', hidden: true, ariaLabel: 'Search results' }),
    h('section', { id: 'rr-continue', className: 'rr-continue', hidden: true, ariaLabel: 'Continue reading' }));
  drawContinue(); drawBooks();
  if ('ResizeObserver' in window) { let width = 0; new ResizeObserver(([entry]) => { const next = Math.round(entry.contentRect.width); if (next && Math.abs(next - width) > 24) { width = next; if (currentView() === 'shelf') { closeCase(); drawBooks(); } } }).observe($('rr-books')); }
}
// The bookcase is the default everywhere; the list is one press away.
const currentView = () => { let saved = ''; try { saved = localStorage.getItem(VIEW) || ''; } catch {} return saved === 'list' || saved === 'shelf' ? saved : 'shelf'; };

function drawContinue() {
  const mount = $('rr-continue');
  if (!mount) return;
  const going = reading().slice(0, 4);
  mount.hidden = !going.length;
  mount.replaceChildren(...(going.length ? [h('h3', { className: 'rr-h', textContent: 'Continue reading' }), readingRow(going)] : []));
}

// A spine carries enough of the title to know the book by: a first part that is only “The History” takes the next words too.
const spineName = entry => { const cut = entry.title.split(/[:,;(]| or, | or the /)[0].trim(); return cut.split(' ').length > 2 ? cut : entry.title.replace(/[:;,(].*$/, '').length > cut.length ? entry.title.replace(/[:;,(].*$/, '') : entry.title.length < 44 ? entry.title : cut.length > 14 ? cut : entry.title.split(' ').slice(0, 7).join(' ').replace(/[,;:]$/, ''); };
// ---------- the bookcase in 3D (site/bookcase.mjs) ----------
// The PDFs face out along the top; our books and the ones the archive has read stand below, spine out. Without a real
// graphics chip, or if anything goes wrong, the drawn bookcase further down takes its place.
let caseNow = null, caseFailed = false, caseTurn = 0;
const canDraw = () => { if (caseFailed) return false; const forced = /[?&]case=3d/.test(location.search); try { return forced || Boolean(document.createElement('canvas').getContext('webgl2')); } catch { return false; } };
function closeCase() { caseTurn++; caseNow?.dispose(); caseNow = null; }
const pdfs = () => window.showroomBooks || [];
const openPdf = pdf => window.btrBooks?.open({ ...pdf, authors: [pdf.author], subjects: [pdf.tag], meta: 'PDF', source: 'Our PDFs' });
function pdfList() { const list = pdfs(); return list.length ? h('div', { className: 'rr-pdfs' }, h('h3', { className: 'rr-h', textContent: 'Our PDFs' }), h('ul', {}, ...list.map(pdf => h('li', {}, h('button', { type: 'button', onclick: () => openPdf(pdf) }, h('img', { src: pdf.cover, alt: '', loading: 'lazy', decoding: 'async' }), h('strong', { textContent: pdf.title }), h('span', { className: 'rr-sub', textContent: pdf.author })))))) : ''; }
const shelfItems = () => ({
  ours: [...list].sort((a, b) => a.area.localeCompare(b.area) || a.title.localeCompare(b.title)).map(entry => { const at = progress(entry); return { key: entry.slug, title: entry.title, spine: spineName(entry), author: entry.author, words: entry.words, board: entry.cover, entry, progress: at ? at.fin ? 1 : Math.min(.99, at.part) : 0, say: `${entry.title} by ${entry.author}${at ? at.fin ? ', finished' : `, ${Math.round(at.part * 100)}% read` : ''}`, line: [entry.author, entry.year, entry.area].filter(Boolean).join(', ') }; }),
  top: pdfs().map((pdf, i) => ({ key: 'pdf-' + i, title: pdf.title, author: pdf.author, cover: pdf.cover, sizeMB: pdf.sizeMB, cloth: '#2b2620', pdf, say: `${pdf.title} by ${pdf.author}, PDF`, line: `${pdf.author}, PDF` }))
});
// The saved picture of the finished case stands in archive.html itself. It is used only while it shows these very books.
const PICTURE = document.querySelector('#rr-books .bc-still')?.cloneNode(true), noStill = /[?&]still=0/.test(location.search);
const signOf = ({ ours, top }) => slugHash(JSON.stringify([top.map(b => [b.title, b.author, b.sizeMB]), ours.map(b => [b.key, b.spine, b.author, b.words, b.entry.area, b.entry.cloth || ''])])).toString(36);
const stillFits = items => Boolean(PICTURE && !noStill && BOXES[planNow().name] && signOf(items) === SIGN);
const settled = () => new Promise(done => { const idle = () => (window.requestIdleCallback || (f => setTimeout(f, 200)))(done, { timeout: 2500 }); document.readyState === 'complete' ? idle() : addEventListener('load', idle, { once: true }); });

// Every book on the picture can be pressed at once: its cover and card come up over it, with or without the 3D.
function pictureCase(host, items, boxes = BOXES[planNow().name], press = null) {
  const layer = h('div', { className: 'bc-books', role: 'group', ariaLabel: 'The bookcase' });
  let held = null, waiting = null;
  const putBack = (focus = true) => { if (!held) return; held.parts.forEach(node => node.remove()); host.classList.remove('is-held'); layer.inert = false; const from = held.from; held = null; if (focus !== false) from.focus({ preventScroll: true }); if (waiting) { waiting(); waiting = null; } };
  const take = (item, from) => {
    if (held) return;
    const view = host.getBoundingClientRect(), slim = view.width < 700, seen = Math.min(innerHeight, view.height), top = Math.max(0, Math.min(-view.top, view.height - seen)), high = slim ? Math.min(seen * .4, 270) : Math.min(seen * .7, 460), foot = slim ? view.height : Math.min(view.height, innerHeight - view.top);
    const face = h('div', { className: 'bc-held', style: `--high:${Math.round(high)}px;top:${Math.round(slim ? top + 24 : (top + foot) / 2)}px` }, item.pdf ? h('img', { src: item.cover, alt: '' }) : cover(item.entry)), card = h('div', { className: 'bc-card', role: 'dialog', ariaLabel: item.title, style: `top:${Math.round(slim ? top + high + 38 : (top + foot) / 2)}px` }, caseCard(item, putBack));
    held = { from, parts: [face, card] }; host.classList.add('is-held'); layer.inert = true; host.append(face, card); card.querySelector('[data-first]')?.focus({ preventScroll: true });
    if (slim) { const low = card.getBoundingClientRect().bottom - innerHeight + 12; if (low > 0) scrollBy({ top: low, behavior: reduced() ? 'auto' : 'smooth' }); }
  };
  for (const item of [...items.top, ...items.ours]) { const [l, t, w, high] = boxes[item.key]; layer.append(h('button', { type: 'button', className: 'bc-book', data: { key: item.key }, ariaLabel: item.say, title: item.title, style: `left:${l}%;top:${t}%;width:${w}%;height:${high}%`, onclick: event => press ? press(item) : take(item, event.currentTarget) }, item.progress ? h('i', { className: 'bc-mark' + (item.progress === 1 ? ' is-done' : '') }) : null)); }
  host.append(layer);
  host.addEventListener('keydown', event => { if (event.key === 'Escape' && held) { event.stopPropagation(); putBack(); } });
  host.addEventListener('click', event => { if (held && !event.target.closest('.bc-card,.bc-book')) putBack(); });
  return { free: then => { if (held) waiting = then; else then(); }, end: () => { const key = layer.contains(document.activeElement) && document.activeElement.dataset.key; layer.remove(); return key; } };
}

async function drawCase(mount) {
  if (caseNow) return;
  const turn = ++caseTurn, items = shelfItems(), still = stillFits(items), host = still && mount.querySelector('.bc-host.is-still:not(.is-used)') || h('div', { className: 'bc-host' + (still ? ' is-still' : '') }, still && PICTURE.cloneNode(true));
  const fail = error => { if (turn !== caseTurn) return; console.warn('bookcase', error); caseFailed = true; const live = Boolean(caseNow); closeCase(); if (!still || live) drawBooks(); };
  host.classList.add('is-used');
  const help = h('p', { className: 'rr-case-caption bc-help', textContent: matchMedia('(pointer:coarse)').matches ? 'Press a book to take it down.' : 'Point at a book to see what it is. Press it to take it down.' }), name = h('h3', { className: 'rr-sr', textContent: 'The bookcase' });
  if (host.parentNode === mount) { for (const node of [...mount.children]) if (node !== host) node.remove(); host.before(name); host.after(help); } else mount.replaceChildren(name, host, help);
  const picture = still ? pictureCase(host, items) : null;
  if (!still) host.append(h('p', { className: 'rr-loading', role: 'status', textContent: 'Setting out the books…' }));
  try {
    if (still) { host.querySelector('img').loading = 'eager'; if (navigator.connection?.saveData || !canDraw()) return; await settled(); if (turn !== caseTurn) return; }
    if (!window.btrSoftwareGL) await import('/site/gpu.js').catch(() => {}); if (window.btrSoftwareGL?.() && !/[?&]case=3d/.test(location.search)) throw new Error('no graphics chip');
    const [{ mountBookcase }, { CLOTHS, motifFor }] = await Promise.all([import('/site/bookcase.mjs?v=rrd19adb065e'), import('/site/bookcase-art.mjs?v=rrd19adb065e')]); if (turn !== caseTurn) return;
    const families = Object.values(CLOTHS), areas = [...new Set(list.map(entry => entry.area))].sort(), pick = (key, area) => { const family = families[area < 0 ? slugHash(key) % families.length : area % families.length]; return family[slugHash(key) % family.length]; };
    const ours = items.ours.map(item => ({ ...item, cloth: item.entry.cloth || pick(item.key, areas.indexOf(item.entry.area)), motif: motifFor(item.title) }));
    let shown = null, early = false;
    const swap = () => { if (!shown) { early = true; return; } picture.free(() => { if (turn !== caseTurn) return; const key = picture.end(); shown.open(); host.classList.add('is-live'); if (key) host.querySelector(`.bc-book[data-key="${key}"]`)?.focus({ preventScroll: true }); }); };
    shown = await mountBookcase(host, [{ label: 'Our PDFs', kind: 'front', books: items.top }, { label: 'Our books', books: ours }], { reduced, wide: planNow().wide, under: still, samples: Number(new URLSearchParams(location.search).get('samples')) || undefined, label: 'The bookcase', onLost: () => fail('lost'), onReady: () => { host.querySelector('.rr-loading')?.remove(); if (still) swap(); }, card: caseCard });
    host.querySelector('.rr-loading')?.remove(); if (turn !== caseTurn) { shown?.dispose(); return; } caseNow = shown; if (early) swap();
  } catch (error) { fail(error); }
}
// ---------- the reader's own shelf (Collection tab, while nothing is saved): one book, and a bare shelf under it ----------
// The same case as Our books: its picture at once, the 3D in its place when the page is quiet. A press opens the book.
export function ownShelf() {
  const pdf = pdfs().find(item => item.pages), items = { ours: [], top: pdf ? [{ key: 'own', title: pdf.title, author: pdf.author, cover: pdf.cover, sizeMB: pdf.sizeMB, cloth: '#2b2620', pdf, say: `Open ${pdf.title} by ${pdf.author}`, line: pdf.author }] : [] };
  const ready = Object.keys(OWN).length && !noStill, plans = PLANS.filter(plan => OWN[plan.name]), last = OWN[plans.at(-1)?.name], press = item => openPdf(item.pdf);
  const host = h('div', { className: 'bc-host bc-own' + (ready ? ' is-still' : '') }, ready && h('picture', { className: 'bc-still' }, ...plans.slice(0, -1).map(plan => { const { src, w, h: high } = OWN[plan.name], source = h('source', { media: `(max-width:${plan.most}px)`, srcset: src }); source.width = w; source.height = high; return source; }), h('img', { width: last.w, height: last.h, alt: '', decoding: 'async', src: last.src })), h('h3', { className: 'bc-own-say', textContent: 'Your shelf seems empty' }));
  let shown = null, picture = null, gone = false, width = 0, turn = 0;
  const flat = () => { shown?.dispose(); shown = null; host.classList.remove('is-live'); picture?.end(); picture = ready ? pictureCase(host, items, { own: OWN[planNow().name].box }, press) : null; };
  async function build() {
    const now = ++turn, stale = () => gone || now !== turn || !host.isConnected; flat();
    try {
      if (ready && (navigator.connection?.saveData || !canDraw())) return; await settled(); if (stale()) return;
      if (!window.btrSoftwareGL) await import('/site/gpu.js').catch(() => {}); if (window.btrSoftwareGL?.() && !/[?&]case=3d/.test(location.search)) return;
      const { mountBookcase } = await import('/site/bookcase.mjs?v=rrd19adb065e'); if (stale()) return;
      const swap = () => { if (stale() || !shown) return; const held = picture?.end(); picture = null; shown.open(); host.classList.add('is-live'); if (held) host.querySelector('.bc-book')?.focus({ preventScroll: true }); };
      let early = false; const made = await mountBookcase(host, [{ label: 'Your shelf', kind: 'front', books: items.top }, { kind: 'empty', books: [] }], { reduced, press, wide: planNow().wide, under: Boolean(ready), samples: Number(new URLSearchParams(location.search).get('samples')) || undefined, label: 'Your shelf', onLost: () => { if (!stale()) flat(); }, onReady: () => { early = true; if (ready) swap(); } });
      if (stale()) { made?.dispose(); return; } shown = made; if (early && ready) swap();
    } catch (error) { console.warn('own shelf', error); if (!stale()) flat(); }
  }
  const eyes = new ResizeObserver(([entry]) => { const next = Math.round(entry.contentRect.width); if (next && Math.abs(next - width) > 24) { width = next; build(); } }); eyes.observe(host);
  return { host, dispose() { gone = true; eyes.disconnect(); shown?.dispose(); shown = null; }, state: () => shown && { ...shown.state(), boxes: shown.boxes() } };
}
function caseCard(item, putBack) {
  if (item.pdf) window.btrBooks?.warm(item.pdf);
  const { entry, pdf } = item, at = entry && progress(entry), done = at?.fin, going = at && !done;
  const go = button(pdf ? 'Open the PDF' : going ? 'Continue reading' : done ? 'Read it again' : 'Read it', { icon: 'book', className: 'rr-btn rr-btn-solid', onclick: () => { putBack(false); pdf ? openPdf(pdf) : openFromPage(item.key, going && at.c >= 0 ? at.c : null, going ? at.b || 0 : 0); } }); go.dataset.first = '';
  const record = pdf ? { ...pdf, authors: [pdf.author], meta: 'PDF', source: 'Our PDFs' } : { slug: item.key, title: item.title, author: item.author, url: '/archive#read/' + item.key, meta: 'The whole book · read here', source: 'Our reading room' };
  return h('div', { className: 'bc-card-in' }, h('strong', { className: 'bc-card-title', textContent: item.title }), h('p', { className: 'bc-card-by', textContent: [item.author, entry?.year].filter(Boolean).join(', ') }), entry && h('p', { textContent: entry.lede }),
    h('p', { className: 'rr-sub', textContent: pdf ? `${pdf.tag}, ${pdf.sizeMB} MB` : [entry && plural(entry.chapters.length, 'chapter'), item.words && readingTime(item.words), at && (done ? 'finished' : `${Math.round(at.part * 100)}% read`)].filter(Boolean).join(', ') }), h('div', { className: 'bc-card-do' }, go, window.btrBooks?.starControl(record), button('Put it back', { className: 'rr-btn', onclick: () => putBack() })));
}
function drawBooks() {
  const mount = $('rr-books');
  if (!mount) return;
  const mode = currentView();
  document.querySelectorAll('.rr-view').forEach(node => node.setAttribute('aria-pressed', String(node.dataset.view === mode)));
  if (mode === 'shelf' && (canDraw() || stillFits(shelfItems()))) { drawCase(mount); return; }
  closeCase();
  const ordered = [...list].sort((a, b) => a.area.localeCompare(b.area) || a.title.localeCompare(b.title));
  if (mode === 'list') {
    const few = matchMedia('(max-width:700px)').matches && !drawBooks.all && ordered.length > 10, all = few ? button(`Show all ${ordered.length} books`, { className: 'rr-btn rr-show-all', onclick: () => { drawBooks.all = true; drawBooks(); mount.querySelectorAll('.rr-list-row')[8]?.focus(); } }) : null;
    mount.replaceChildren(pdfList(), h('h3', { className: 'rr-h', textContent: 'All books' }), h('ul', { className: 'rr-list' }, ...(few ? ordered.slice(0, 8) : ordered).map(entry => {
      const at = progress(entry);
      return h('li', { className: 'rr-list-item' }, window.btrBooks?.starControl({ slug: entry.slug, title: entry.title, author: entry.author, url: '/archive#read/' + entry.slug, meta: 'The whole book · read here', source: 'Our reading room' }), h('button', { type: 'button', className: 'rr-list-row', onclick: () => openFromPage(entry.slug, at && !at.fin && at.c >= 0 ? at.c : null, at && !at.fin ? at.b || 0 : 0) },
        cover(entry, 'rr-cover-s'),
        h('span', { className: 'rr-list-copy' }, h('strong', { textContent: entry.title }), h('span', { className: 'rr-list-by', textContent: [entry.author, entry.year, entry.area].filter(Boolean).join(' · ') }), h('span', { className: 'rr-list-lede', textContent: entry.lede })),
        h('span', { className: 'rr-list-meta' }, h('span', { textContent: `${plural(entry.chapters.length, 'chapter')} · ${readingTime(entry.words)}` }), at ? h('span', { className: 'rr-chip' + (at.fin ? ' is-done' : ''), textContent: at.fin ? 'Finished' : `${Math.round(at.part * 100)}% read` }) : null)));
    })), all);
    return;
  }
  // The bookcase: spines packed into rows by the room there is; pointing at one pulls it out to show its cover.
  const caption = h('p', { className: 'rr-case-caption', textContent: 'Point at a spine to see what it is. Press it to open the book.' });
  const idle = caption.textContent;
  const spine = entry => {
    const at = progress(entry), hash = slugHash(entry.slug);
    const small = mount.clientWidth < 520, width = Math.round(Math.max(40, Math.min(70, 30 + entry.words / 4200)) * (small ? .82 : 1)), height = (small ? 176 : 208) + hash % 5 * 9;
    const node = h('button', { type: 'button', className: 'rr-spine' + (at?.fin ? ' is-done' : at ? ' is-going' : ''), style: `--h:${entry.hue};--w:${width}px;--t:${height}px`, ariaLabel: `${entry.title} by ${entry.author}${at ? at.fin ? ', finished' : ', ' + Math.round(at.part * 100) + '% read' : ''}`,
      onclick: () => openFromPage(entry.slug) },
      h('span', { className: 'rr-spine-title' + (spineName(entry).length > 26 ? ' is-long' : ''), textContent: spineName(entry) }),
      h('span', { className: 'rr-spine-author', textContent: entry.author.split(/ and |,/)[0].trim().split(' ').at(-1).split('-').at(-1) }),
      at && h('span', { className: 'rr-spine-pip', ariaHidden: 'true', textContent: at.fin ? '✓' : '' }),
      h('span', { className: 'rr-spine-face', ariaHidden: 'true' }, cover(entry)));
    const say = () => { caption.replaceChildren(h('strong', { textContent: entry.title }), ` · ${entry.author}${entry.year ? ', ' + entry.year : ''} · ${entry.area}. `, h('span', { textContent: entry.lede })); };
    node.onpointerenter = say; node.onfocus = say;
    node.onpointerleave = node.onblur = () => { if (!mount.querySelector('.rr-spine:hover,.rr-spine:focus-visible')) caption.textContent = idle; };
    return { node, width };
  };
  // as few shelves as the width allows, each about as full as the others
  const room = Math.max(240, mount.clientWidth - 76), made = ordered.map(spine), all = made.reduce((n, item) => n + item.width + 4, 0);
  const count = Math.max(1, Math.ceil(all / room)), rows = [[]];
  let used = 0;
  let widest = 0;
  for (const item of made) { if (rows.length < count && rows.at(-1).length && used + item.width + 4 > Math.min(room, all / count + 30)) { rows.push([]); used = 0; } rows.at(-1).push(item.node); used += item.width + 4; widest = Math.max(widest, used); }
  // on a wide page the books grow to fill their shelves
  const grow = Math.max(1, Math.min(1.5, room * .94 / widest));
  mount.replaceChildren(pdfList(), h('h3', { className: 'rr-h', textContent: 'The bookcase' }), h('div', { className: 'rr-case', style: `--k:${grow.toFixed(3)}` }, ...rows.map(row => h('div', { className: 'rr-shelf' }, ...row))), caption);
}

// ---------- search inside every book ----------
export function search(query) {
  query = String(query || '').trim();
  const mount = $('rr-results');
  if (!mount) return;
  searching?.abort();
  if (query.length < 2) { mount.hidden = true; mount.replaceChildren(); return; }
  if ($('rr-query').value !== query) $('rr-query').value = query;
  const control = searching = new AbortController();
  const status = h('p', { className: 'rr-results-status', role: 'status', ariaLive: 'polite', textContent: 'Reading through the books…' });
  const out = h('div', { className: 'rr-results-list' });
  const clear = button('Clear search', { icon: 'close', className: 'rr-btn', onclick: () => { control.abort(); $('rr-query').value = ''; mount.hidden = true; mount.replaceChildren(); $('rr-query').focus(); } });
  mount.hidden = false; mount.setAttribute('aria-busy', 'true'); // busy keeps it a screen tall, so the page can scroll to it
  mount.replaceChildren(h('div', { className: 'rr-results-head' }, h('h3', { className: 'rr-h', tabIndex: -1, textContent: `In the text: “${query}”` }), clear), status, out);
  let total = 0, inBooks = 0;
  searchAll(query, { signal: control.signal, onBook({ entry, data, hits, done, total: all }) {
    if (hits.length) {
      total += hits.length; inBooks++;
      const row = hit => {
        const cut = snippet(data.chapters[hit.c].b[hit.b][1], hit.at, hit.length, 190), page = pageAt(data.chapters[hit.c], hit.b);
        return h('li', {}, h('button', { type: 'button', onclick: () => openFromPage(entry.slug, hit.c, hit.b, { find: query }) }, h('span', { className: 'rr-hit-where', textContent: `Chapter ${hit.c + 1}${page ? ' · p. ' + page : ''}` }), h('span', { className: 'rr-hit-text' }, cut.before, h('mark', { textContent: cut.hit }), cut.after)));
      };
      const hitsList = h('ol', { className: 'rr-hits' }, ...hits.slice(0, 3).map(row));
      const rest = hits.length > 3 && button(`Show all ${hits.length >= 60 ? '60+' : hits.length} passages in this book`, { className: 'rr-link', onclick: () => { hitsList.append(...hits.slice(3).map(row)); rest.remove(); } });
      out.append(h('article', { className: 'rr-result' }, h('header', {}, cover(entry, 'rr-cover-xs'), h('div', {}, h('h3', { textContent: entry.title }), h('p', { textContent: `${entry.author} · ${hits.length >= 60 ? '60+' : hits.length} ${hits.length === 1 ? 'passage' : 'passages'}` }))), hitsList, rest));
    }
    status.textContent = done < all ? `Read ${done} of ${all} books · ${plural(total, 'passage')} so far` : total ? `${plural(total, 'passage')} in ${plural(inBooks, 'book')}.` : 'Nothing in these books. Try another word, or search the catalogs from the Library tab.';
    if (done === all) mount.removeAttribute('aria-busy');
    if (done === all && !total && window.btrArchive) out.append(button(`Search the catalogs for “${query}”`, { icon: 'search', className: 'rr-btn', onclick: () => window.btrArchive.search(query) }));
  } });
  mount.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
}

// A page out of every book on the shelf: a long book has more pages, so it comes up more often.
export async function randomPage() {
  if (!list.length) list = await books();
  let at = Math.random() * list.reduce((n, entry) => n + entry.words, 0);
  const entry = list.find(item => (at -= item.words) < 0) || list.at(-1), spot = anyPage(await book(entry.slug));
  store.count('randoms');
  await openFromPage(entry.slug, spot.c, spot.b);
  const page = pageAt((await book(entry.slug)).chapters[spot.c], spot.b);
  toast(entry.title + (page ? ', page ' + page : ''));
  return { slug: entry.slug, ...spot };
}
export async function randomBook() {
  if (!list.length) list = await books();
  const fresh = list.filter(entry => !store.place(entry.slug)), pool = fresh.length ? fresh : list;
  const entry = pool[Math.floor(Math.random() * pool.length)];
  store.count('randoms');
  openFromPage(entry.slug);
  return entry.slug;
}

// ---------- the reader's card ----------
const STAMPS = [
  ['First page', 'Opened a book', t => t.opened >= 1], ['Chapter', 'Finished a chapter', t => t.chapters >= 1], ['Cover to cover', 'Finished a whole book', t => t.finished >= 1],
  ['Marginalia', 'Made five highlights or notes', t => t.highlights >= 5], ['Voice', 'Shared a note with readers', t => t.shared >= 1], ['Press', 'Made a quote card', t => t.cards >= 1],
  ['Regular', 'Seven days in a row', t => t.streak >= 7], ['Collector', 'Starred five books', t => t.stars >= 5], ['Wanderer', 'Opened three random books', t => t.randoms >= 3]
];
export function openCard() {
  const made = store.card(), { box, body, open } = dialog('Reader’s card', 'rr-card-dialog');
  const circle = h('p', { className: 'rr-card-circle', role: 'status', textContent: 'Checking your Circle pass…' }); window.btrApple?.(circle);
  const draw = () => {
    const t = store.totals(), name = h('input', { type: 'text', maxLength: 40, value: store.readerName(), placeholder: 'Your name', ariaLabel: 'The name on your card', autocomplete: 'nickname' });
    name.onchange = () => { name.value = store.setReaderName(name.value); toast(name.value ? 'Name saved. You will post in the Forum as ' + name.value + '.' : 'Name cleared.'); };
    const going = list.map(entry => ({ entry, at: store.place(entry.slug) })).filter(item => item.at).sort((a, b) => b.at.at - a.at.at);
    body.replaceChildren(
      h('div', { className: 'rr-card' },
        h('div', { className: 'rr-card-top' }, h('span', { textContent: 'Break Thy Rule · The anonymous archive' }), h('strong', { textContent: 'Reader’s card' })),
        h('label', { className: 'rr-card-name' }, h('span', { textContent: 'Issued to' }), name),
        h('dl', { className: 'rr-card-facts' }, h('div', {}, h('dt', { textContent: 'No.' }), h('dd', { textContent: made.id })), h('div', {}, h('dt', { textContent: 'Reader since' }), h('dd', { textContent: new Date(made.since).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) })), h('div', {}, h('dt', { textContent: 'Days here' }), h('dd', { textContent: String(t.days) }))),
        circle),
      h('dl', { className: 'rr-card-stats' }, ...[[t.opened, 'books opened'], [t.finished, 'finished'], [t.chapters, 'chapters read'], [t.highlights, 'highlights'], [t.notes, 'notes'], [t.streak, t.streak === 1 ? 'day running' : 'days running']].map(([n, label]) => h('div', {}, h('dt', { textContent: label }), h('dd', { textContent: String(n) })))),
      h('section', {}, h('h3', { textContent: 'Stamps' }), h('ul', { className: 'rr-stamps' }, ...STAMPS.map(([label, how, test]) => h('li', { className: test(t) ? 'is-on' : '', title: how }, h('strong', { textContent: label }), h('span', { textContent: how }))))),
      going.length ? h('section', {}, h('h3', { textContent: 'On your desk' }), h('ul', { className: 'rr-desk' }, ...going.slice(0, 6).map(({ entry, at }) => h('li', {}, h('button', { type: 'button', className: 'rr-link', textContent: entry.title, onclick: () => { box.close(); openFromPage(entry.slug, at.fin || at.c < 0 ? null : at.c, at.fin ? 0 : at.b || 0); } }), h('span', { textContent: at.fin ? 'Finished ' + ago(at.fin) : `${at.done.length} of ${entry.chapters.length} chapters` }))))) : h('p', { className: 'rr-sub', textContent: 'Nothing on your desk yet. Open a book from the Read tab and it is kept here.' }),
      h('p', { className: 'rr-card-foot' }, 'This card is kept in this browser. ', h('button', { type: 'button', className: 'rr-link', textContent: 'Clear it', onclick: () => { if (confirm('Clear your reader’s card? Your places, bookmarks, highlights and private notes in this browser will be removed. Notes you shared stay in the Forum.')) { store.wipe(); box.close(); toast('Your card is cleared.'); } } })));
  };
  draw();
  open();
  // The Circle side: the guest pass the Forum posts under. The card's name is what those posts are signed with.
  const profile = window.siteConfig?.circle?.profile;
  const connected = session => circle.replaceChildren(h('span', { className: 'rr-dot is-on', ariaHidden: 'true' }), 'Connected to The Circle as ', h('strong', { textContent: session.guest.name }), '. Notes you share are posted from this pass.', profile && h('a', { href: profile, target: '_blank', rel: 'noopener', textContent: ' Open The Circle ↗' }));
  const offer = message => circle.replaceChildren(h('span', { className: 'rr-dot', ariaHidden: 'true' }), message + ' ', h('button', { type: 'button', className: 'rr-link', textContent: 'Connect to The Circle', onclick: async event => { event.target.disabled = true; try { connected(await circleSession(true)); toast('Connected. Your card now posts to The Circle.'); } catch (error) { offer(error.message || 'The Circle could not be reached. Try again in a moment.'); } } }));
  circleSession().then(session => session ? connected(session) : offer('Not connected to The Circle yet.')).catch(() => offer('The Circle could not be reached just now.'));
  return box;
}

// ---------- wiring ----------
function show(view) {
  if (view === 'read' && !built.read) buildRead();
}
document.addEventListener('btr:reading-view', event => show(event.detail?.view || document.body.dataset.readingView));
document.addEventListener('btr:reading-change', () => { if (built.read) { drawContinue(); if (!document.documentElement.classList.contains('rdr-open') && !caseNow) drawBooks(); } });
document.addEventListener('btr:reader-closed', () => { if (built.read) { closeCase(); drawBooks(); } });
document.addEventListener('btr:books-ready', () => { if (built.read && (currentView() === 'list')) drawBooks(); });
const cardButton = $('reader-card-open');
if (cardButton) { cardButton.hidden = false; cardButton.onclick = async () => { if (!list.length) { try { list = await books(); } catch {} } openCard(); }; }
store.visit();
show(document.body.dataset.readingView);
route();
// Whoever is on another tab gets the shelf and its picture fetched ahead, so Our books opens at once.
if (!navigator.connection?.saveData) settled().then(() => { books().catch(() => {}); const image = document.querySelector('#rr-books .bc-still img'); if (image && currentView() === 'shelf') image.loading = 'eager'; });
window.btrReading = { own: ownState, state: () => ({ view: document.body.dataset.readingView, books: list.length, shelf: currentView(), totals: store.totals(), sign: signOf(shelfItems()), bookcase: caseNow && { ...caseNow.state(), boxes: caseNow.boxes() } }), randomBook, randomPage, search: async query => { window.btrArchive?.show('read'); if (!built.read) await buildRead(); return search(query); }, card: openCard };
