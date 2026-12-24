// The mind: the archive's own reading, on the Library page (#mind) and as a strip on the Library's front. It shows what
// the nightly reader (tools/mind/night.mjs) wrote down: the book it is on, its diary, a map of ideas, what it wants to
// read next, and the shelves and books it found. Every sentence shown is a book's own and opens at its place.
// window.btrMind: state(), ask(question), idea(id).
import { h, icon, button, toast, reduced, plural } from '/site/reading-ui.mjs?v=rr9c41d66806';
import { openFromPage } from '/site/reader.mjs?v=rr9c41d66806';
import { books } from '/site/reading-data.mjs?v=rr9c41d66806';
import { openShelf, scanRecord } from '/site/book-view.mjs?v=rr9c41d66806';
import * as mind from '/site/mind-data.mjs?v=rr9c41d66806';

const $ = id => document.getElementById(id), day = at => new Date(at).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }), many = n => Number(n).toLocaleString();
const VOTED = 'btr-mind-votes', voted = () => { try { return JSON.parse(localStorage.getItem(VOTED)) || []; } catch { return []; } };
let built = false, titles = new Map(), ideas = [], chosen = '';
const short = title => String(title).split(/[:;(]| or, /)[0].trim();
const bookName = slug => titles.get(slug)?.title || 'A book';

// A sentence from a book, and the way to its page.
const passage = ({ slug, c, b, q, title, author, head, same }) => h('figure', { className: 'mi-quote' }, head && h('figcaption', { className: 'mi-quote-head', textContent: head }), h('blockquote', { textContent: q }),
  h('button', { type: 'button', className: 'mi-open', onclick: () => openFromPage(slug, c, b) }, icon('book', 15), same ? h('span', { textContent: 'Open the page' }) : h('span', {}, 'Open the page in ', h('cite', { textContent: short(title || bookName(slug)) }), author ? `, ${author}` : '')));

// ---------- the strip on the Library's front ----------
async function strip() {
  const mount = $('library-categories'); if (!mount || $('mind-strip')) return;
  let state, diary; try { [state, diary] = await Promise.all([mind.state(), mind.part('diary')]); } catch { return; }
  const last = diary.find(page => page.book), now = state.now, about = now || last?.book; if (!about) return;
  const find = last?.finds?.[0], box = h('section', { id: 'mind-strip', className: 'mind-strip', ariaLabel: 'What the archive is reading' },
    h('div', { className: 'mi-strip-copy' }, h('h3', {}, now ? 'The archive is reading ' : 'The archive just read ', h('cite', { textContent: short(about.title) })), now && h('span', { className: 'mi-bar', role: 'img', ariaLabel: `${Math.round((now.part || 0) * 100)}% read` }, h('i', { style: `width:${Math.round((now.part || 0) * 100)}%` })),
      find && h('p', { textContent: `“${find.q}”` })),
    h('div', { className: 'mi-strip-do' }, find && h('button', { type: 'button', textContent: 'Open that page', onclick: () => openFromPage(find.slug, find.c, find.b) }), h('button', { type: 'button', textContent: 'See its diary', onclick: () => window.btrArchive?.show('mind') })));
  mount.before(box);
}

// ---------- the diary ----------
function diaryPage(page, first) {
  const say = [], open = (item, label) => h('button', { type: 'button', className: 'rr-link', textContent: label || short(item.title), onclick: () => openFromPage(item.slug) });
  if (page.book) say.push(h('p', {}, page.from ? 'I went on with ' : 'I opened ', open(page.book), page.book.author ? ` by ${page.book.author}` : '', page.book.year ? ` (${page.book.year})` : '', page.why || page.book.why ? `, because ${page.book.why}` : '', `. I read ${many(page.words)} words`, page.finished ? ' and finished it.' : ` and am ${Math.round(page.part * 100)}% through.`));
  else say.push(h('p', { textContent: 'I found no book I could read tonight, so I learned nothing new.' }));
  if (page.book && !page.finds.length) say.push(h('p', { textContent: 'Nothing in it was worth keeping. That happens.' }));
  const link = page.links[0];
  return h('details', { className: 'mi-day', open: first }, h('summary', {}, h('span', { className: 'mi-day-date', textContent: day(page.at) }), h('span', { className: 'mi-day-what', textContent: page.book ? short(page.book.title) : 'No book' })),
    h('div', { className: 'mi-day-body' }, ...say,
      page.finds.length ? [h('h4', { textContent: 'What I kept' }), h('div', { className: 'mi-quotes' }, ...page.finds.map(find => passage({ ...find, same: true })))] : null,
      page.links.length ? [h('h4', { textContent: 'What it reminded me of' }), ...page.links.map(item => h('div', { className: 'mi-pair' }, h('strong', { textContent: item.name[0].toUpperCase() + item.name.slice(1) }), passage(item.a), passage(item.b)))] : null,
      page.wants.length ? h('p', {}, h('b', { textContent: 'New on my list: ' }), page.wants.join(', ') + '.') : null,
      page.proposed ? h('p', { textContent: `I think there should be a shelf about ${page.proposed.title}: I found ${page.proposed.n} open books for it. It waits for a person to say yes.` }) : null,
      page.opened ? h('p', { textContent: `A new shelf opened: ${page.opened.title}, ${page.opened.n} books.` }) : null,
      page.back.length ? h('details', { className: 'mi-back' }, h('summary', { textContent: `${plural(page.back.length, 'book')} I put back` }), h('ul', {}, ...page.back.map(item => h('li', {}, h('cite', { textContent: short(item.title) }), `: ${item.why}.`)))) : null));
}

// ---------- the map ----------
// Ideas that share books pull together; labels push apart. Same data, same picture: nothing here is left to chance.
function arrange(list, wide, high, sizes, gap) {
  const at = list.map((idea, i) => { const turn = i * 2.39996, far = Math.sqrt((i + .5) / list.length); return { x: wide / 2 + Math.cos(turn) * far * wide * .44, y: high / 2 + Math.sin(turn) * far * high * .44, w: sizes[i][0] + gap[0], h: sizes[i][1] + gap[1] }; }), links = [];
  const sets = list.map(idea => new Set(Object.keys(idea.books)));
  for (let i = 0; i < list.length; i++) { const near = []; for (let j = 0; j < list.length; j++) if (j !== i) { let both = 0; for (const slug of sets[i]) if (sets[j].has(slug)) both++; near.push([both / Math.sqrt(sets[i].size * sets[j].size), j]); } near.sort((a, b) => b[0] - a[0] || a[1] - b[1]); for (const [s, j] of near.slice(0, 2)) if (s > .3 && !links.some(l => (l[0] === j && l[1] === i))) links.push([i, j, s]); }
  for (let step = 0; step < 260; step++) {
    const cool = 1 - step / 260;
    if (cool > .25) for (const [i, j, s] of links) { const a = at[i], b = at[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, pull = (d - 90) * .02 * s * cool; a.x += dx / d * pull; a.y += dy / d * pull; b.x -= dx / d * pull; b.y -= dy / d * pull; }
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) { const a = at[i], b = at[j], ox = (a.w + b.w) / 2 - Math.abs(a.x - b.x), oy = (a.h + b.h) / 2 - Math.abs(a.y - b.y); if (ox > 0 && oy > 0) { if (ox < oy) { const m = ox / 2 * (a.x < b.x ? -1 : 1); a.x += m; b.x -= m; } else { const m = oy / 2 * (a.y < b.y ? -1 : 1); a.y += m; b.y -= m; } } }
    for (const a of at) { a.x = Math.max(a.w / 2, Math.min(wide - a.w / 2, a.x)); a.y = Math.max(a.h / 2, Math.min(high - a.h / 2, a.y)); }
  }
  return { at, links };
}
function drawMap() {
  const mount = $('mi-map'); if (!mount?.clientWidth) return; const phone = matchMedia('(max-width:700px)').matches, wide = phone ? 860 : mount.clientWidth, high = phone ? 760 : Math.max(600, Math.min(760, wide * .62)), list = ideas.slice(0, phone ? 54 : 72);
  const field = h('div', { className: 'mi-field', style: `width:${wide}px;height:${high}px` }), most = Math.max(...list.map(idea => idea.n));
  const nodes = list.map(idea => { const n = Object.keys(idea.books).length, own = Object.keys(idea.books).some(slug => slug.startsWith('ia-')); return h('button', { type: 'button', className: 'mi-idea' + (own ? ' is-new' : ''), data: { idea: idea.id }, style: `font-size:${(12.5 + Math.sqrt(idea.n / most) * 11).toFixed(1)}px`, ariaPressed: String(idea.id === chosen), ariaLabel: `${idea.name}, in ${n} books`, onclick: () => pick(idea.id, true) }, idea.name[0].toUpperCase() + idea.name.slice(1)); });
  field.append(...nodes); mount.replaceChildren(field);
  const { at, links } = arrange(list, wide, high, nodes.map(node => [node.offsetWidth, node.offsetHeight]), phone ? [14, 12] : [38, 22]), ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg'); svg.setAttribute('viewBox', `0 0 ${wide} ${high}`); svg.setAttribute('aria-hidden', 'true');
  for (const [i, j] of links) { const line = document.createElementNS(ns, 'path'), mx = (at[i].x + at[j].x) / 2, my = (at[i].y + at[j].y) / 2 - 14; line.setAttribute('d', `M${at[i].x} ${at[i].y}Q${mx} ${my} ${at[j].x} ${at[j].y}`); line.dataset.ends = list[i].id + ' ' + list[j].id; svg.append(line); }
  nodes.forEach((node, i) => { node.style.left = at[i].x + 'px'; node.style.top = at[i].y + 'px'; }); field.prepend(svg); if (phone) mount.scrollLeft = (wide - mount.clientWidth) / 2; light();
}
function light() { for (const node of document.querySelectorAll('.mi-idea')) node.setAttribute('aria-pressed', String(node.dataset.idea === chosen)); for (const line of document.querySelectorAll('.mi-field path')) line.classList.toggle('is-lit', line.dataset.ends.split(' ').includes(chosen)); }
function pick(id, go) {
  const idea = ideas.find(item => item.id === id), mount = $('mi-idea'); if (!idea || !mount) return; chosen = id; light();
  const quotes = Object.entries(idea.books).filter(([, quote]) => quote).sort(([a], [b]) => b.startsWith('ia-') - a.startsWith('ia-'));
  let shown = 4; const rows = h('div', { className: 'mi-quotes' }), more = button('Show the rest', { className: 'rr-btn', onclick: () => { shown = 99; draw(); } }), draw = () => { rows.replaceChildren(...quotes.slice(0, shown).map(([slug, [c, b, q]]) => passage({ slug, c, b, q, ...titles.get(slug) }))); more.hidden = quotes.length <= shown; }; draw();
  mount.replaceChildren(h('h4', { tabIndex: -1, textContent: `${idea.name[0].toUpperCase() + idea.name.slice(1)}, in ${plural(Object.keys(idea.books).length, 'book')}` }), rows, more);
  if (go) { history.replaceState(null, '', '#mind/' + id); mount.firstElementChild.focus({ preventScroll: true }); mount.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); }
}

// ---------- asking ----------
async function ask(question) {
  const mount = $('mi-answer'), text = String(question || '').trim().slice(0, 120); if (!mount || !text) return;
  mount.replaceChildren(h('p', { className: 'rr-sub', role: 'status', textContent: 'Looking through my books…' }));
  let found; try { found = mind.answer(text, await mind.sources((done, all) => { const note = mount.querySelector('[role=status]'); if (note) note.textContent = `Looking through my books… ${done} of ${all}`; })); } catch { mount.replaceChildren(h('p', { role: 'status', textContent: 'The books could not be reached. Try again in a moment.' })); return; }
  if (found.length) mount.replaceChildren(h('p', { role: 'status', textContent: found.length === 1 ? 'I know one passage about that:' : `This is what I have read about that, in ${plural(new Set(found.map(item => item.source.slug)).size, 'book')}:` }), h('div', { className: 'mi-quotes' }, ...found.map(item => passage({ slug: item.source.slug, title: item.source.title, author: item.source.author, c: item.c, b: item.b, q: item.q }))));
  else { const wish = mind.terms(text).length ? text.replace(/^(?:what|who|where|when|why|how|tell me|do you know)\b[^\p{L}]*(?:is|are|was|were|did|do|does|about)?\s*(?:the|a|an)?\s*/iu, '').replace(/[?!.]+$/, '').slice(0, 60) : ''; mount.replaceChildren(h('p', { role: 'status', textContent: 'I haven’t read about that yet.' }), wish.length > 2 ? h('div', { className: 'mi-wish' }, button(`Put “${wish}” on my list`, { className: 'rr-btn', onclick: event => wishFor(wish, event.currentTarget) }), h('span', { className: 'rr-sub', textContent: 'The list is public. I look for a book on it at night.' })) : ''); }
}
async function wishFor(q, from) { if (from) from.disabled = true; try { await mind.tell({ kind: 'ask', q }); toast('It is on the list. The archive looks for a book on it at night.'); return true; } catch (error) { toast(error.message); if (from) from.disabled = false; return false; } }

// ---------- what next ----------
function wantRows(state, said) {
  return state.wants.slice(0, 8).map(want => { const mine = voted().includes(want.id), count = said ? Math.max(said.votes?.[want.id] || 0, mine ? 1 : 0) : 0;
    const label = n => n ? plural(n, 'vote') : 'No votes yet', tally = h('span', { className: 'rr-sub', textContent: label(count) });
    const vote = button(mine ? 'Voted' : 'Vote', { className: 'rr-btn', pressed: mine, onclick: async () => { vote.disabled = true; try { const answer = await mind.tell({ kind: 'vote', id: want.id }); try { localStorage.setItem(VOTED, JSON.stringify([...new Set([...voted(), want.id])].slice(-200))); } catch {} tally.textContent = label(answer.votes); vote.querySelector('.rr-btn-label').textContent = 'Voted'; vote.setAttribute('aria-pressed', 'true'); } catch (error) { toast(error.message); vote.disabled = false; } } }); vote.disabled = mine; vote.setAttribute('aria-label', `${mine ? 'Voted for' : 'Vote for'} ${want.term}`);
    return h('li', {}, h('span', { className: 'mi-want' }, h('strong', { textContent: want.term[0].toUpperCase() + want.term.slice(1) }), h('span', { className: 'rr-sub', textContent: want.kind === 'asked' ? 'A visitor asked for it' : want.kind === 'cited' ? 'Another book quoted it' : want.kind === 'name' ? `A name that kept coming up in ${short(bookName(want.from?.[0]))}` : `Comes up in ${plural(want.from?.length || 0, 'book')} I know` })), said && tally, vote); });
}

// ---------- the page ----------
const card = row => window.btrArchive?.card ? window.btrArchive.card(scanRecord(row)) : null;
async function build() {
  const mount = $('mind-room'); if (!mount) return; built = true;
  let state, diary, known, arrivals, shelf;
  try { [state, diary, ideas, known, arrivals, shelf] = await Promise.all([mind.state(), mind.part('diary'), mind.part('map'), mind.readBooks(), mind.part('arrivals').catch(() => []), books()]); }
  catch { built = false; mount.replaceChildren(h('div', { className: 'rr-empty' }, h('h2', { textContent: 'The archive could not be reached.' }), h('p', { textContent: 'Check your connection, then try again.' }), button('Try again', { className: 'rr-btn rr-btn-solid', onclick: build }))); return; }
  titles = new Map([...shelf, ...known, state.now].filter(Boolean).map(item => [item.slug, { title: item.title, author: item.author }]));
  const last = diary.find(page => page.book), now = state.now, find = last?.finds?.[0], box = h('input', { id: 'mi-ask', type: 'search', maxLength: 120, placeholder: 'What did people believe about dreams?', autocomplete: 'off' }), wish = h('input', { id: 'mi-wish', type: 'text', maxLength: 60, placeholder: 'A subject, a name or a title', autocomplete: 'off' });
  const open = state.shelves.filter(item => item.status === 'open'), waiting = state.shelves.filter(item => item.status === 'waiting'), older = diary.slice(3), days = h('div', { className: 'mi-days' }, ...diary.slice(0, 3).map((page, i) => diaryPage(page, !i))), wants = h('ul', { className: 'mi-wants' }, ...wantRows(state, null));
  const olderButton = older.length ? button(`Older pages (${older.length})`, { className: 'rr-btn', onclick: () => { days.append(...older.map(page => diaryPage(page, false))); olderButton.remove(); } }) : null;
  mount.replaceChildren(
    h('header', { className: 'mi-head' }, h('div', {}, h('h2', { textContent: 'This library reads' }), h('p', { textContent: 'Each night it takes up an old book, keeps the best sentences word for word, and ties them to what it read before.' })),
      h('dl', { className: 'mi-stats' }, ...[['Books read', state.read.books], ['Words', state.read.words], ['Sentences kept', state.read.finds], ['Ideas on the map', state.read.ideas]].map(([name, n]) => h('div', {}, h('dt', { textContent: name }), h('dd', { textContent: many(n) }))))),
    (now || last) && h('section', { className: 'mi-now', ariaLabel: 'Reading now' }, h('div', {}, h('h3', { className: 'rr-h', textContent: now ? 'Reading now' : 'Just finished' }), h('p', { className: 'mi-now-title', textContent: short((now || last.book).title) }), h('p', { className: 'rr-sub', textContent: [(now || last.book).author, (now || last.book).year].filter(Boolean).join(', ') }),
      now && h('div', { className: 'mi-now-bar' }, h('span', { className: 'mi-bar', role: 'img', ariaLabel: `${Math.round((now.part || 0) * 100)}% read` }, h('i', { style: `width:${Math.round((now.part || 0) * 100)}%` })), h('span', { className: 'rr-sub', textContent: `${Math.round((now.part || 0) * 100)}%` })),
      button('Read along', { icon: 'book', className: 'rr-btn rr-btn-solid', onclick: () => openFromPage((now || last.book).slug, now?.chapter ?? null, 0) })), find && passage({ ...find, same: true })),
    h('section', { className: 'mi-ask', ariaLabel: 'Ask the archive' }, h('form', { className: 'rr-search', role: 'search', ariaLabel: 'Ask the archive', onsubmit: event => { event.preventDefault(); ask(box.value); } }, h('label', { for: 'mi-ask', textContent: 'Ask the archive' }), h('div', { className: 'rr-search-row' }, box, h('button', { type: 'submit', className: 'rr-btn rr-btn-solid' }, h('span', { textContent: 'Ask' }))), h('p', { className: 'rr-sub', textContent: 'It answers only with sentences from books it has read.' })), h('div', { id: 'mi-answer' })),
    h('section', { ariaLabel: 'Map of ideas' }, h('h3', { className: 'rr-h', textContent: 'What is on its mind' }), h('p', { className: 'rr-sub mi-map-note', textContent: 'Ideas that turn up in several books. Press one to see what each book says.' }), h('div', { id: 'mi-map', className: 'mi-map', tabIndex: 0, role: 'group', ariaLabel: 'Map of ideas' }), h('div', { id: 'mi-idea', className: 'mi-picked' })),
    h('section', { ariaLabel: 'Diary' }, h('h3', { className: 'rr-h', textContent: 'Its diary' }), days, olderButton),
    h('section', { className: 'mi-next', ariaLabel: 'What it reads next' }, h('h3', { className: 'rr-h', textContent: 'What should it read next?' }), wants,
      h('form', { className: 'rr-search', onsubmit: async event => { event.preventDefault(); if (wish.value.trim() && await wishFor(wish.value.trim())) wish.value = ''; } }, h('label', { for: 'mi-wish', textContent: 'Or feed it something else' }), h('div', { className: 'rr-search-row' }, wish, h('button', { type: 'submit', className: 'rr-btn' }, h('span', { textContent: 'Add to its list' }))), h('p', { className: 'rr-sub', textContent: 'What you add is public. Leave out anything private.' }))),
    open.length || waiting.length ? h('section', { ariaLabel: 'New shelves' }, h('h3', { className: 'rr-h', textContent: 'New shelves' }), h('ul', { className: 'mi-shelves' }, ...open.map(item => h('li', {}, h('button', { type: 'button', className: 'rr-link', textContent: item.title, onclick: () => window.btrArchive?.shelf(item.id) }), h('span', { className: 'rr-sub', textContent: `${plural(item.n, 'book')}. ${item.why}` }))), ...waiting.map(item => h('li', {}, h('strong', { textContent: item.title }), h('span', { className: 'rr-sub', textContent: `Waiting for a person to say yes. ${item.why}` }))))) : null,
    arrivals.length ? h('section', { ariaLabel: 'Books it found' }, h('h3', { className: 'rr-h', textContent: 'Books it found' }), h('div', { className: 'market-shelf mi-found' }, ...arrivals.slice(0, matchMedia('(max-width:700px)').matches ? 6 : 12).map(card).filter(Boolean))) : null,
    h('details', { className: 'mi-how' }, h('summary', { textContent: 'How this works' }), h('p', { textContent: 'A program reads scans of books printed before 1931 from the Internet Archive. It weighs every sentence and keeps the ones that stand on their own. A small free AI model, when it is awake, picks among those and names them. It never writes facts of its own. Every sentence is checked against the book. Old books can be wrong, so open the page and judge for yourself.' })));
  drawMap(); let width = 0; if ('ResizeObserver' in window) new ResizeObserver(([entry]) => { const next = Math.round(entry.contentRect.width); if (next && Math.abs(next - width) > 30) { if (width) drawMap(); width = next; } }).observe($('mi-map'));
  const asked = decodeURIComponent(location.hash).split('/')[1]; pick(ideas.some(idea => idea.id === asked) ? asked : (ideas.find(idea => Object.keys(idea.books).some(slug => slug.startsWith('ia-'))) || ideas[0])?.id);
  mind.said().then(said => wants.replaceChildren(...wantRows(state, said))).catch(() => {});
}

// ---------- wiring ----------
// Shelves the owner said yes to join the Library's own.
mind.state().then(state => { const open = state.shelves.filter(item => item.status === 'open'); if (!open.length) return; for (const item of open) openShelf(item.id, `/site/data/mind/shelves/${item.id}.json?v=${state.at}`, item.n); window.btrArchive?.opened?.(open.map(item => ({ id: item.id, title: item.title, query: item.title, blurb: item.why, tags: [], keywords: [], fresh: Date.now() - item.opened < 7 * 864e5 }))); }).catch(() => {});
const show = view => { if (view === 'mind') { if (!built) build(); else drawMap(); } };
document.addEventListener('btr:reading-view', event => show(event.detail?.view || document.body.dataset.readingView));
addEventListener('hashchange', () => { const [view, id] = decodeURIComponent(location.hash.slice(1)).split('/'); if (view === 'mind' && id && built) pick(id); });
strip(); show(document.body.dataset.readingView);
window.btrMind = { state: () => ({ built, ideas: ideas.length, chosen }), ask, idea: id => pick(id, true) };
