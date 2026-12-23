// The reading room's own tabs on archive.html: Read (the bookcase of whole books, continue reading, search inside every
// book, a random book, the plates) and Today (one page a day), plus the reader's card. The reader itself is
// site/reader.mjs; saved state site/reading-store.mjs; the books site/data/reading/ (tools/site/build-reading-room.mjs).
// window.btrReading: state(), randomBook(), search(query), card(), day(offset).
import { h, icon, button, cover, toast, dialog, reduced, plural, ago } from '/site/reading-ui.mjs?v=rr014bc0f2d7';
import { books, book, daily, plates, pageAt, readingTime, searchAll, snippet } from '/site/reading-data.mjs?v=rr014bc0f2d7';
import * as store from '/site/reading-store.mjs?v=rr014bc0f2d7';
import { openFromPage, route } from '/site/reader.mjs?v=rr014bc0f2d7';
import { circleSession, shareNote, notesFor } from '/site/reading-notes.mjs?v=rr014bc0f2d7';

const $ = id => document.getElementById(id);
const VIEW = 'btr-read-view';
let list = [], built = { read: false, today: false }, searching = null, dayOffset = 0;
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
      h('div', { className: 'rr-head-copy' }, h('h1', { textContent: 'Read here.' }), h('p', { textContent: `${list.length} whole books, ${Math.round(words / 100000) / 10} million words, open in this page. Free, public domain, nothing to download.` })),
      h('div', { className: 'rr-head-actions' }, button('Open a random book', { icon: 'dice', className: 'rr-btn', onclick: () => randomBook() }), view)),
    form,
    h('section', { id: 'rr-results', className: 'rr-results', hidden: true, ariaLabel: 'Search results' }),
    h('section', { id: 'rr-continue', className: 'rr-continue', hidden: true, ariaLabel: 'Continue reading' }),
    h('section', { id: 'rr-books', className: 'rr-books', ariaLabel: 'All books' }),
    h('section', { id: 'rr-plates', className: 'rr-plates', hidden: true, ariaLabel: 'Plates' }));
  drawContinue(); drawBooks(); drawPlates();
  if ('ResizeObserver' in window) { let width = 0; new ResizeObserver(([entry]) => { const next = Math.round(entry.contentRect.width); if (next && Math.abs(next - width) > 24) { width = next; if (currentView() === 'shelf') drawBooks(); } }).observe($('rr-books')); }
}
// The bookcase is the default where there is room for it; a phone starts on the list, which reads faster there.
const currentView = () => { let saved = ''; try { saved = localStorage.getItem(VIEW) || ''; } catch {} return saved === 'list' || saved === 'shelf' ? saved : matchMedia('(max-width:700px)').matches ? 'list' : 'shelf'; };

function drawContinue() {
  const mount = $('rr-continue');
  if (!mount) return;
  const going = list.map(entry => ({ entry, at: store.place(entry.slug) })).filter(item => item.at && item.at.c >= 0 && !item.at.fin).sort((a, b) => b.at.at - a.at.at).slice(0, 4);
  mount.hidden = !going.length;
  if (!going.length) { mount.replaceChildren(); return; }
  mount.replaceChildren(h('h2', { className: 'rr-h', textContent: 'Continue reading' }), h('div', { className: 'rr-continue-row' }, ...going.map(({ entry, at }) => {
    const c = Math.min(at.c, entry.chapters.length - 1), part = Math.round(Math.max(at.done.length, c) / entry.chapters.length * 100);
    return h('article', { className: 'rr-continue-card' },
      h('button', { type: 'button', className: 'rr-continue-open', ariaLabel: `Continue ${entry.title}, chapter ${c + 1} of ${entry.chapters.length}`, onclick: () => openFromPage(entry.slug, c, at.b || 0) },
        cover(entry, 'rr-cover-s'),
        h('span', { className: 'rr-continue-copy' }, h('strong', { textContent: entry.title }), h('span', { textContent: `Chapter ${c + 1} of ${entry.chapters.length} · ${ago(at.at)}` }), h('span', { className: 'rr-meter', ariaHidden: 'true' }, h('i', { style: `width:${Math.max(3, part)}%` })), h('span', { className: 'rr-continue-go' }, 'Continue ', icon('next', 14)))),
      button('Take off this row', { icon: 'close', className: 'rr-icon-btn rr-continue-drop', hideLabel: true, title: `Take ${entry.title} off this row (your highlights stay)`, onclick: () => { store.forget(entry.slug); toast(`${entry.title} is off the row.`); } }));
  })));
}

function drawBooks() {
  const mount = $('rr-books');
  if (!mount) return;
  const mode = currentView();
  document.querySelectorAll('.rr-view').forEach(node => node.setAttribute('aria-pressed', String(node.dataset.view === mode)));
  const ordered = [...list].sort((a, b) => a.area.localeCompare(b.area) || a.title.localeCompare(b.title));
  if (mode === 'list') {
    mount.replaceChildren(h('h2', { className: 'rr-h', textContent: 'All books' }), h('ul', { className: 'rr-list' }, ...ordered.map(entry => {
      const at = progress(entry);
      return h('li', {}, h('button', { type: 'button', className: 'rr-list-row', onclick: () => openFromPage(entry.slug, at && !at.fin && at.c >= 0 ? at.c : null, at && !at.fin ? at.b || 0 : 0) },
        cover(entry, 'rr-cover-s'),
        h('span', { className: 'rr-list-copy' }, h('strong', { textContent: entry.title }), h('span', { className: 'rr-list-by', textContent: [entry.author, entry.year, entry.area].filter(Boolean).join(' · ') }), h('span', { className: 'rr-list-lede', textContent: entry.lede })),
        h('span', { className: 'rr-list-meta' }, h('span', { textContent: `${plural(entry.chapters.length, 'chapter')} · ${readingTime(entry.words)}` }), at ? h('span', { className: 'rr-chip' + (at.fin ? ' is-done' : ''), textContent: at.fin ? 'Finished' : `${Math.round(at.part * 100)}% read` }) : null)));
    })));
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
      h('span', { className: 'rr-spine-title', textContent: entry.title.split(/[:,;(]| or, | or the /)[0].trim() }),
      h('span', { className: 'rr-spine-author', textContent: entry.author.split(/ and |,/)[0].trim().split(' ').at(-1) }),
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
  mount.replaceChildren(h('h2', { className: 'rr-h', textContent: 'The bookcase' }), h('div', { className: 'rr-case', style: `--k:${grow.toFixed(3)}` }, ...rows.map(row => h('div', { className: 'rr-shelf' }, ...row))), caption);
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
  let limit = 18;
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
  pick.onchange = () => { limit = 18; draw(); };
  mount.replaceChildren(h('div', { className: 'rr-plates-head' }, h('div', {}, h('h2', { className: 'rr-h', textContent: 'Plates' }), h('p', { className: 'rr-sub', textContent: 'Engravings, photographs and diagrams as they were printed in these books, from the original scans.' })), pick), grid, more);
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
async function wearPlate(plate, entry) {
  toast('Fetching the plate for the Lab…');
  try {
    const blob = await (await fetch(plate.print || plate.full || plate.thumb, { mode: 'cors' })).blob();
    if (blob.size > 2.9e6) throw new Error('large');
    const dataUrl = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob); });
    (await import('/site/quote-card.mjs?v=rr014bc0f2d7')).sendToLab(dataUrl, `${plate.cap || 'Plate'}, ${entry.title}`);
  } catch { toast('This plate could not be fetched. Open the original scan and save it from there.'); }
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
  mount.hidden = false;
  mount.replaceChildren(h('div', { className: 'rr-results-head' }, h('h2', { className: 'rr-h', tabIndex: -1, textContent: `In the text: “${query}”` }), clear), status, out);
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

// ---------- Today ----------
const dayNumber = (epoch, offset = 0) => { const [y, m, d] = epoch.split('-').map(Number), now = new Date(); return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(y, m - 1, d)) / 86400000) + offset; };
async function buildToday() {
  const mount = $('today-room');
  let data;
  try { [data, list] = await Promise.all([daily(), books()]); }
  catch {
    mount.replaceChildren(h('div', { className: 'rr-empty' }, h('h2', { textContent: 'Today’s page could not be fetched.' }), h('p', { textContent: 'Check your connection, then try again.' }), button('Try again', { className: 'rr-btn rr-btn-solid', onclick: buildToday })));
    return;
  }
  built.today = true;
  const n = dayNumber(data.epoch, dayOffset), pages = data.pages, pick = pages[((n % pages.length) + pages.length) % pages.length];
  const entry = list.find(item => item.slug === pick.s), date = new Date(); date.setDate(date.getDate() + dayOffset);
  const passage = h('div', { className: 'rr-today-text' }, h('p', { className: 'rr-loading', textContent: 'Turning to the page…' }));
  const where = h('p', { className: 'rr-today-where' });
  const shared = h('div', { className: 'rr-today-shared' });
  const older = Object.assign(button('The day before', { icon: 'back', className: 'rr-btn', onclick: () => { dayOffset--; buildToday(); } }), { disabled: dayOffset <= -6 });
  const newer = Object.assign(button(dayOffset === -1 ? 'Back to today' : 'The day after', { className: 'rr-btn', onclick: () => { dayOffset++; buildToday(); } }), { hidden: dayOffset === 0 });
  const then = data.now.length ? data.now[((n % data.now.length) + data.now.length) % data.now.length] : null;
  mount.replaceChildren(
    h('header', { className: 'rr-head rr-today-head' },
      h('div', { className: 'rr-head-copy' }, h('p', { className: 'rr-eyebrow', textContent: (dayOffset === 0 ? 'Today · ' : '') + date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) }), h('h1', { textContent: pick.t }), h('p', { textContent: 'One page a day from the books on our shelf. The same page for everyone.' })),
      h('div', { className: 'rr-head-actions' }, older, newer)),
    h('div', { className: 'rr-today-grid' },
      h('figure', { className: 'rr-today-page' }, cover(entry, 'rr-cover-s rr-today-cover'), h('blockquote', {}, passage), h('figcaption', {}, where),
        h('div', { className: 'rr-today-actions' },
          button('Keep reading from here', { icon: 'book', className: 'rr-btn rr-btn-solid', onclick: () => openFromPage(pick.s, pick.c, pick.b) }),
          button('Quote card', { icon: 'image', className: 'rr-btn', onclick: async () => { const text = passage.dataset.quote; if (!text) return; store.count('cards'); (await import('/site/quote-card.mjs?v=rr014bc0f2d7')).openQuoteCard({ quote: text, title: entry.title, author: entry.author, year: entry.year, page: passage.dataset.page, look: document.documentElement.dataset.archiveTheme === 'night' ? 'night' : 'paper', link: `${location.origin}/archive#read/${pick.s}/${pick.c + 1}/b${pick.b}` }); } }))),
      h('aside', { className: 'rr-today-side' },
        h('section', { className: 'rr-side-card' }, h('h2', {}, icon('spark', 14), ' Why this page'), h('p', { textContent: pick.x })),
        h('section', { className: 'rr-side-card' }, h('h2', {}, icon('people', 15), ' Readers on this page'), shared, sayForm(pick, entry, passage, shared)),
        then && h('section', { className: 'rr-side-card rr-then' }, h('h2', { textContent: 'Then & now' }), h('p', {}, h('b', { textContent: 'Then: ' }), then.claim), h('p', {}, h('b', { textContent: 'Now: ' }), then.now), h('p', { className: 'rr-then-foot' }, then.v && h('span', { className: 'rdr-verdict', data: { v: then.v }, textContent: then.v }), h('button', { type: 'button', className: 'rr-link', textContent: `${then.title} »`, onclick: () => openFromPage(then.s) }))),
        h('section', { className: 'rr-side-card rr-side-quiet' }, h('p', { textContent: 'Not in the mood for this one?' }), button('Open a random book', { icon: 'dice', className: 'rr-btn', onclick: () => randomBook() })))));
  try {
    const data2 = await book(pick.s), chapter = data2.chapters[pick.c], block = chapter.b[pick.b];
    const page = pageAt(chapter, pick.b);
    // the page's paragraph, and the next one when the first is short
    const texts = [block[1]], after = chapter.b[pick.b + 1];
    if (block[1].split(/\s+/).length < 110 && after?.[0] === 'p' && after[1].split(/\s+/).length < 160) texts.push(after[1]);
    passage.replaceChildren(...texts.map(text => h('p', { textContent: text })));
    passage.dataset.quote = block[1].length > 520 ? block[1].slice(0, 520).replace(/[^.!?]*$/, '').trim() || block[1].slice(0, 500) : block[1];
    passage.dataset.page = page;
    where.replaceChildren(h('strong', { textContent: entry.author }), `, ${entry.title}${entry.year ? ' (' + entry.year + ')' : ''} · chapter ${pick.c + 1}${page ? ' · p. ' + page : ''}`);
    if (dayOffset === 0 && store.reading().tally.day !== store.today()) store.change(s => { s.tally.day = store.today(); s.tally.dailies = (s.tally.dailies || 0) + 1; });
  } catch { passage.replaceChildren(h('p', { textContent: 'The page could not be fetched. Open the book to read it.' })); }
  drawShared(pick, shared);
}
async function drawShared(pick, mount) {
  let notes = [];
  try { notes = (await notesFor(pick.s, pick.c)).filter(note => note.b === pick.b); } catch {}
  mount.replaceChildren(...(notes.length ? notes.slice(0, 5).map(note => h('article', { className: 'rr-said' }, h('strong', { textContent: note.name }), h('p', { textContent: note.text || '“' + note.quote + '”' }))) : [h('p', { className: 'rr-sub', textContent: 'Nobody has said anything about this page yet.' })]));
}
function sayForm(pick, entry, passage, shared) {
  const area = h('textarea', { rows: 3, maxLength: 1000, placeholder: 'What does this page make you think of?', ariaLabel: 'Your thought on this page' });
  const name = h('input', { type: 'text', maxLength: 40, placeholder: 'Name (optional)', value: store.readerName(), ariaLabel: 'A name to sign with', autocomplete: 'nickname' });
  const status = h('p', { className: 'rr-sub', role: 'status' });
  const send = button('Post to the Reading room', { className: 'rr-btn rr-btn-solid' });
  const form = h('form', { className: 'rr-say', onsubmit: async event => {
    event.preventDefault();
    const note = area.value.trim();
    if (!note) { status.textContent = 'Write something first.'; area.focus(); return; }
    send.disabled = true; status.textContent = 'Posting…';
    try {
      await shareNote({ slug: pick.s, c: pick.c, b: pick.b, quote: passage.dataset.quote || pick.t, note, title: entry.title, chapter: 'ch. ' + (pick.c + 1), page: passage.dataset.page || '' }, store.setReaderName(name.value));
      area.value = ''; status.textContent = 'Posted. It also shows in the Forum.';
      drawShared(pick, shared);
    } catch (error) { status.textContent = (error.message || 'The Forum could not be reached.') + ' Your words are still here.'; }
    send.disabled = false;
  } }, area, h('div', { className: 'rr-say-row' }, name, send), status);
  form.querySelector('button').type = 'submit';
  return form;
}

// ---------- the reader's card ----------
const STAMPS = [
  ['First page', 'Opened a book', t => t.opened >= 1], ['Chapter', 'Finished a chapter', t => t.chapters >= 1], ['Cover to cover', 'Finished a whole book', t => t.finished >= 1],
  ['Marginalia', 'Made five highlights or notes', t => t.highlights >= 5], ['Voice', 'Shared a note with readers', t => t.shared >= 1], ['Press', 'Made a quote card', t => t.cards >= 1],
  ['Regular', 'Seven days in a row', t => t.streak >= 7], ['Daily', 'Read three daily pages', t => t.dailies >= 3], ['Wanderer', 'Opened three random books', t => t.randoms >= 3]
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
  if (view === 'today' && !built.today) buildToday();
}
document.addEventListener('btr:reading-view', event => show(event.detail?.view || document.body.dataset.readingView));
document.addEventListener('btr:reading-change', () => { if (built.read) { drawContinue(); if (!document.documentElement.classList.contains('rdr-open')) drawBooks(); } });
document.addEventListener('btr:reader-closed', () => { if (built.read) drawBooks(); });
const cardButton = $('reader-card-open');
if (cardButton) { cardButton.hidden = false; cardButton.onclick = async () => { if (!list.length) { try { list = await books(); } catch {} } openCard(); }; }
store.visit();
show(document.body.dataset.readingView);
route();
window.btrReading = { state: () => ({ view: document.body.dataset.readingView, books: list.length, shelf: currentView(), totals: store.totals(), day: dayOffset }), randomBook, search: async query => { window.btrArchive?.show('read'); if (!built.read) await buildRead(); return search(query); }, card: openCard, day: offset => { dayOffset = Math.max(-6, Math.min(0, offset)); return buildToday(); } };
