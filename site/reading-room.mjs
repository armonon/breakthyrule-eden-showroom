// The reading room's own tabs on archive.html: Read (the bookcase of whole books, continue reading, search inside every
// book, a random book, the plates), plus the reader's card. Stars on the books come from site/book-view.mjs. The reader itself is
// site/reader.mjs; saved state site/reading-store.mjs; the books site/data/reading/ (tools/site/build-reading-room.mjs).
// window.btrReading: state(), randomBook(), search(query), card().
import { h, icon, button, cover, toast, dialog, reduced, plural } from '/site/reading-ui.mjs?v=rr4c0446f3d5';
import { books, book, plates, pageAt, readingTime, searchAll, snippet } from '/site/reading-data.mjs?v=rr4c0446f3d5';
import * as store from '/site/reading-store.mjs?v=rr4c0446f3d5';
import { openFromPage, route } from '/site/reader.mjs?v=rr4c0446f3d5';
import { reading, readingRow } from '/site/collection.mjs?v=rr4c0446f3d5';
import { readBooks, readCovers, state as mindState } from '/site/mind-data.mjs?v=rr4c0446f3d5';
import { circleSession } from '/site/reading-notes.mjs?v=rr4c0446f3d5';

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
  const words = list.reduce((n, entry) => n + entry.words, 0);
  const input = h('input', { id: 'rr-query', type: 'search', maxLength: 80, placeholder: 'A word, a name, or "an exact phrase"…', autocomplete: 'off' });
  const form = h('form', { className: 'rr-search', role: 'search', ariaLabel: 'Search inside every book', onsubmit: event => { event.preventDefault(); search(input.value); } },
    h('label', { for: 'rr-query', textContent: 'Search inside every book' }),
    h('div', { className: 'rr-search-row' }, input, h('button', { type: 'submit', className: 'rr-btn rr-btn-solid' }, icon('search', 16), h('span', { textContent: 'Search the text' }))));
  const view = h('div', { className: 'rr-views', role: 'group', ariaLabel: 'How to show the books' },
    ...[['shelf', 'Bookcase'], ['list', 'List']].map(([id, label]) => h('button', { type: 'button', className: 'rr-view', data: { view: id }, ariaPressed: 'false', onclick: () => { try { localStorage.setItem(VIEW, id); } catch {} drawBooks(); } }, label)));
  mount.replaceChildren(
    h('header', { className: 'rr-head' },
      h('div', { className: 'rr-head-copy' }, h('h2', { textContent: 'Our own books' }), h('p', { textContent: `${list.length} whole books, ${Math.round(words / 100000) / 10} million words, open in this page. Free, public domain, nothing to download.` })),
      h('div', { className: 'rr-head-actions' }, button('Open a random book', { icon: 'dice', className: 'rr-btn', onclick: () => randomBook() }), view)),
    form,
    h('section', { id: 'rr-results', className: 'rr-results', hidden: true, ariaLabel: 'Search results' }),
    h('section', { id: 'rr-continue', className: 'rr-continue', hidden: true, ariaLabel: 'Continue reading' }),
    h('section', { id: 'rr-books', className: 'rr-books', ariaLabel: 'All books' }),
    h('section', { id: 'rr-plates', className: 'rr-plates', hidden: true, ariaLabel: 'Plates' }));
  drawContinue(); drawBooks(); drawPlates();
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
async function drawCase(mount) {
  if (caseNow) return; const turn = ++caseTurn, host = h('div', { className: 'bc-host' }), fail = error => { if (turn !== caseTurn) return; console.warn('bookcase', error); caseFailed = true; closeCase(); drawBooks(); };
  mount.replaceChildren(h('h3', { className: 'rr-sr', textContent: 'The bookcase' }), host, h('p', { className: 'rr-case-caption bc-help', textContent: matchMedia('(pointer:coarse)').matches ? 'Press a book to take it down.' : 'Point at a book to see what it is. Press it to take it down.' }));
  host.append(h('p', { className: 'rr-loading', role: 'status', textContent: 'Setting out the books…' }));
  try {
    if (!window.btrSoftwareGL) await import('/site/gpu.js').catch(() => {}); if (window.btrSoftwareGL?.() && !/[?&]case=3d/.test(location.search)) throw new Error('no graphics chip');
    const [{ mountBookcase }, { CLOTHS, motifFor }, read, now, boards] = await Promise.all([import('/site/bookcase.mjs?v=rr4c0446f3d5'), import('/site/bookcase-art.mjs?v=rr4c0446f3d5'), readBooks(), mindState().then(state => state.now).catch(() => null), readCovers()]); if (turn !== caseTurn) return;
    const families = Object.values(CLOTHS), areas = [...new Set(list.map(entry => entry.area))].sort(), pick = (key, area) => { const family = families[area < 0 ? slugHash(key) % families.length : area % families.length]; return family[slugHash(key) % family.length]; };
    const ours = [...list].sort((a, b) => a.area.localeCompare(b.area) || a.title.localeCompare(b.title)).map(entry => { const at = progress(entry); return { key: entry.slug, title: entry.title, spine: spineName(entry), author: entry.author, words: entry.words, board: entry.cover, cloth: entry.cloth || pick(entry.slug, areas.indexOf(entry.area)), motif: motifFor(entry.title), entry, progress: at ? at.fin ? 1 : Math.min(.99, at.part) : 0, say: `${entry.title} by ${entry.author}${at ? at.fin ? ', finished' : `, ${Math.round(at.part * 100)}% read` : ''}`, line: [entry.author, entry.year, entry.area].filter(Boolean).join(', ') }; });
    const theirs = [...read, now].filter(Boolean).slice(-30).reverse().map(item => ({ key: item.slug, title: item.title, spine: item.title.split(/[:;(]/)[0].trim().slice(0, 70), author: item.author, words: item.words, board: boards[item.slug]?.src, cloth: boards[item.slug]?.cloth || pick(item.slug, -1), motif: motifFor(item.title), scan: item, say: `${item.title} by ${item.author}, ${item === now ? 'the archive is reading it' : 'read by the archive'}`, line: [item.author, item.year].filter(Boolean).join(', ') }));
    const top = pdfs().map((pdf, i) => ({ key: 'pdf-' + i, title: pdf.title, author: pdf.author, cover: pdf.cover, sizeMB: pdf.sizeMB, cloth: '#2b2620', pdf, say: `${pdf.title} by ${pdf.author}, PDF`, line: `${pdf.author}, PDF` }));
    const shown = await mountBookcase(host, [{ label: 'Our PDFs', kind: 'front', books: top }, { label: 'Our books', books: ours }, { label: 'Read by the archive', keep: 20, books: theirs }], { reduced, samples: Number(new URLSearchParams(location.search).get('samples')) || undefined, label: 'The bookcase', onLost: () => fail('lost'), onReady: () => host.querySelector('.rr-loading')?.remove(), card: caseCard });
    host.querySelector('.rr-loading')?.remove(); if (turn !== caseTurn) { shown.dispose(); return; } caseNow = shown;
  } catch (error) { fail(error); }
}
function caseCard(item, putBack) {
  const { entry, pdf, scan } = item, at = entry && progress(entry), done = at?.fin, going = at && !done;
  const go = button(pdf ? 'Open the PDF' : going ? 'Continue reading' : done ? 'Read it again' : 'Read it', { icon: 'book', className: 'rr-btn rr-btn-solid', onclick: () => { putBack(false); pdf ? openPdf(pdf) : openFromPage(item.key, going && at.c >= 0 ? at.c : null, going ? at.b || 0 : 0); } }); go.dataset.first = '';
  const record = pdf ? { ...pdf, authors: [pdf.author], meta: 'PDF', source: 'Our PDFs' } : { slug: item.key, title: item.title, author: item.author, url: scan ? 'https://archive.org/details/' + scan.scan : '/archive#read/' + item.key, meta: scan ? 'Read by the archive' : 'The whole book · read here', source: scan ? 'Internet Archive' : 'Our reading room' };
  return h('div', { className: 'bc-card-in' }, h('strong', { className: 'bc-card-title', textContent: item.title }), h('p', { className: 'bc-card-by', textContent: [item.author, entry?.year || scan?.year].filter(Boolean).join(', ') }), entry && h('p', { textContent: entry.lede }), scan?.why && h('p', { textContent: `The archive read this because ${scan.why}.` }),
    h('p', { className: 'rr-sub', textContent: pdf ? `${pdf.tag}, ${pdf.sizeMB} MB` : [entry && plural(entry.chapters.length, 'chapter'), item.words && readingTime(item.words), at && (done ? 'finished' : `${Math.round(at.part * 100)}% read`)].filter(Boolean).join(', ') }), h('div', { className: 'bc-card-do' }, go, window.btrBooks?.starControl(record), button('Put it back', { className: 'rr-btn', onclick: () => putBack() })));
}
function drawBooks() {
  const mount = $('rr-books');
  if (!mount) return;
  const mode = currentView();
  document.querySelectorAll('.rr-view').forEach(node => node.setAttribute('aria-pressed', String(node.dataset.view === mode)));
  if (mode === 'shelf' && canDraw()) { drawCase(mount); return; }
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

async function drawPlates() {
  const mount = $('rr-plates');
  if (!mount) return;
  const data = await plates();
  const shown = (data.plates || []).filter(plate => list.some(entry => entry.slug === plate.s));
  if (!shown.length) return;
  mount.hidden = false;
  const pick = h('select', { ariaLabel: 'Show plates from' }, h('option', { value: '', textContent: `Every book (${shown.length})` }), ...list.filter(entry => shown.some(plate => plate.s === entry.slug)).map(entry => h('option', { value: entry.slug, textContent: `${entry.title} (${shown.filter(plate => plate.s === entry.slug).length})` })));
  const grid = h('div', { className: 'rr-plate-grid' }), more = button('Show more plates', { className: 'rr-btn' });
  let limit = matchMedia('(max-width:700px)').matches ? 4 : 12;
  const draw = () => {
    const set = shown.filter(plate => !pick.value || plate.s === pick.value);
    grid.replaceChildren(...set.slice(0, limit).map(plate => {
      const entry = list.find(item => item.slug === plate.s);
      return h('button', { type: 'button', className: 'rr-plate', onclick: () => openPlate(plate, entry, set) },
        h('img', { src: plate.thumb, alt: plate.cap || `Illustration from ${entry.title}`, loading: 'lazy', decoding: 'async', width: plate.w || 300, height: plate.h || 400 }),
        h('span', {}, h('strong', { textContent: plate.cap || 'Plate' }), h('em', { textContent: entry.title })));
    }));
    more.hidden = set.length <= limit;
  };
  more.onclick = () => { limit += 18; draw(); };
  pick.onchange = () => { limit = 12; draw(); };
  mount.replaceChildren(h('div', { className: 'rr-plates-head' }, h('div', {}, h('h3', { className: 'rr-h', textContent: 'Plates' }), h('p', { className: 'rr-sub', textContent: 'Engravings, photographs and diagrams as they were printed in these books, from the original scans.' })), h('div', { className: 'rr-plates-pick' }, pick, button('See the whole gallery', { icon: 'image', className: 'rr-btn', onclick: () => window.btrArchive?.show('gallery') }))), grid, more);
  draw();
}
function openPlate(plate, entry, set) {
  let index = set.indexOf(plate);
  const { body, open, box } = dialog('Plate', 'rr-plate-dialog');
  const draw = () => {
    const item = set[index], from = list.find(e => e.slug === item.s) || entry;
    body.replaceChildren(
      h('figure', { className: 'rr-plate-full' }, h('img', { src: item.full || item.thumb, alt: item.cap || `Illustration from ${from.title}` }), h('figcaption', {}, h('strong', { textContent: item.cap || 'Plate' }), ` ${from.author}, ${from.title}${from.year ? ' (' + from.year + ')' : ''}`)),
      h('div', { className: 'rr-plate-actions' },
        Object.assign(button('Previous', { icon: 'back', className: 'rr-btn', onclick: () => { index--; draw(); } }), { disabled: index === 0 }),
        Object.assign(button('Next', { icon: 'next', className: 'rr-btn', onclick: () => { index++; draw(); } }), { disabled: index === set.length - 1 }),
        button(item.c != null ? 'Read the page it is on' : 'Open the book', { icon: 'book', className: 'rr-btn rr-btn-solid', onclick: () => { box.close(); openFromPage(from.slug, item.c ?? null, item.b || 0); } }),
        button('Wear this plate', { icon: 'shirt', className: 'rr-btn', onclick: () => wearPlate(item, from) }),
        item.src && h('a', { className: 'rr-link', href: item.src, target: '_blank', rel: 'noopener', textContent: 'See it in the original scan ↗' })));
  };
  box.addEventListener('keydown', event => { if (event.key === 'ArrowRight' && index < set.length - 1) { index++; draw(); } if (event.key === 'ArrowLeft' && index > 0) { index--; draw(); } });
  draw(); open();
}
async function wearPlate(plate, entry) { (await import('/site/quote-card.mjs?v=rr4c0446f3d5')).wearPicture(plate.print || plate.full || plate.thumb, `${plate.cap || 'Plate'}, ${entry.title}`); }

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
  mount.hidden = false;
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
    if (done === all && !total && window.btrArchive) out.append(button(`Search the catalogs for “${query}”`, { icon: 'search', className: 'rr-btn', onclick: () => window.btrArchive.search(query) }));
  } });
  mount.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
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
  const circle = h('p', { className: 'rr-card-circle', role: 'status', textContent: 'Checking your Circle pass…' });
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
window.btrReading = { state: () => ({ view: document.body.dataset.readingView, books: list.length, shelf: currentView(), totals: store.totals() }), randomBook, search: async query => { window.btrArchive?.show('read'); if (!built.read) await buildRead(); return search(query); }, card: openCard };
