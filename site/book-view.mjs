// Any book opens inside the site. A search result, a shelf book or a starred book goes to openBook(record):
// a Project Gutenberg text and the 24 reading-room books open in the reader (site/reader.mjs); an Internet Archive
// scan, a Google preview or a PDF opens in a full-screen viewer here, with the scan's text one press away in the
// reader; a catalogue entry with nothing to read first looks for a free scan of the same book. Stars (the reader's
// collection) are kept by site/reading-store.mjs. window.btrBooks: open, how, starControl, stars, match.
import { h, icon, button, toast } from '/site/reading-ui.mjs?v=rr4c0446f3d5';
import { books, hint, fold, shelfJson } from '/site/reading-data.mjs?v=rr4c0446f3d5';
import * as store from '/site/reading-store.mjs?v=rr4c0446f3d5';
import { openFromPage } from '/site/reader.mjs?v=rr4c0446f3d5';

let shelf = [];
books().then(list => { shelf = list; document.dispatchEvent(new CustomEvent('btr:books-ready')); }).catch(() => {});

const web = value => { try { const url = new URL(value, location.origin); return ['http:', 'https:'].includes(url.protocol) ? url : null; } catch { return null; } };
const linksOf = record => [...(record.links || []), ...(record.url ? [{ label: '', url: record.url }] : [])].map(link => ({ label: link.label || '', url: web(link.url) })).filter(link => link.url);

// How this book can be read here.
export function how(record) {
  if (record.slug && !/^(?:pg|ia)-/.test(record.slug)) return { kind: 'ours', slug: record.slug };
  const links = linksOf(record);
  let found = null;
  const seek = test => { for (const link of links) { const hit = test(link.url, link); if (hit) { found = hit; return true; } } return false; };
  if (seek(url => { const m = /(?:^|\.)gutenberg\.org$/.test(url.hostname) && /^\/ebooks\/(\d{1,7})/.exec(url.pathname); return m && { kind: 'pg', id: m[1], slug: 'pg-' + m[1] }; })) return found;
  if (seek(url => { const m = url.hostname === 'archive.org' && /^\/(?:details|embed|stream)\/([A-Za-z0-9][A-Za-z0-9._-]{0,99})/.exec(url.pathname); return m && { kind: 'ia', id: m[1], slug: 'ia-' + m[1] }; })) return found;
  if (seek(url => /\.pdf$/i.test(url.pathname) && { kind: 'pdf', url: url.href })) return found;
  if (/preview/i.test(record.availability || record.meta || '') && seek(url => { const id = /(?:^|\.)google\.[a-z.]+$/.test(url.hostname) && url.searchParams.get('id'); return id && /^[\w-]{6,20}$/.test(id) && { kind: 'gb', id }; })) return found;
  return { kind: 'catalog' };
}

// The reading-room books a search matches, as records for the result list.
export function match(query) {
  const terms = fold(query).split(/\s+/).filter(term => term.length > 1);
  if (!terms.length) return [];
  return shelf.filter(entry => { const text = fold([entry.title, entry.author, entry.area, entry.kind].join(' ')); return terms.every(term => text.includes(term)); }).map(recordOf);
}
export const recordOf = entry => ({ slug: entry.slug, title: entry.title, author: entry.author, authors: [entry.author], subjects: [entry.area, entry.kind].filter(Boolean), url: '/archive#read/' + entry.slug, meta: 'The whole book · read here', source: 'Our reading room', hue: entry.hue });

// ---------- stars ----------
function paintStar(control) {
  const on = store.stars().some(item => item.key === control.dataset.starKey);
  control.setAttribute('aria-pressed', String(on));
  control.title = on ? 'In your collection. Press to take it out.' : 'Save to your collection';
  const label = control.querySelector('.rr-star-label');
  if (label) label.textContent = on ? 'Saved' : 'Save';
}
export function starControl(record, { label = false } = {}) {
  const key = store.starKey(record);
  const control = h('button', { type: 'button', className: 'rr-star' + (label ? ' rr-star-wide' : ''), data: { starKey: key }, ariaLabel: `Keep ${record.title} in your collection` }, icon('star', label ? 16 : 18), label && h('span', { className: 'rr-star-label' }));
  control.onclick = event => {
    event.preventDefault(); event.stopPropagation();
    const on = store.toggleStar(record);
    toast(on ? 'Saved to your collection.' : 'Taken out of your collection.', on ? { action: 'See it', onAction: () => { closeView(); window.btrArchive?.show('saved'); document.getElementById('collection')?.scrollIntoView({ block: 'start' }); } } : { action: 'Undo', onAction: () => store.toggleStar(record) });
  };
  paintStar(control);
  return control;
}
document.addEventListener('btr:reading-change', () => { for (const control of document.querySelectorAll('.rr-star[data-star-key]')) paintStar(control); });

// ---------- the viewer ----------
let view = null;
function closeView() { if (view?.open) view.close(); }
function frame(src, title) {
  const wait = h('p', { className: 'bkv-wait', role: 'status', textContent: 'Opening the book…' });
  const element = h('iframe', { className: 'bkv-frame', src, title, allow: 'fullscreen' });
  element.setAttribute('allowfullscreen', '');
  element.addEventListener('load', () => wait.remove());
  setTimeout(() => wait.remove(), 9000);
  return [wait, element];
}
// The scanned pages of an Internet Archive book, drawn here from the Archive's own page images: one long column to
// scroll, each page fetched as it nears the screen. scanInfo says how many pages there are and whether the scan is a
// lending copy (no open images).
async function scanInfo(id) {
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch('https://archive.org/metadata/' + encodeURIComponent(id) + '/metadata', { signal: controller.signal });
    const about = (await response.json()).result || {};
    return { pages: Math.max(0, Math.min(3000, Number(about.imagecount) || 0)), lending: String(about['access-restricted-item']) === 'true' };
  } catch { return { pages: 0, lending: false, failed: true }; } finally { clearTimeout(timer); }
}
// `draw(sheet, i)` puts page i on its sheet; `clear(sheet)`, where given, takes it off again far from the screen.
function pageColumn({ count, title, tools, place, record, draw, clear }) {
  const had = store.scan(place), asked = record.page > 0 && record.page <= count ? record.page : 0, from = asked || (had && !had.fin && had.p > 1 && had.p <= count ? had.p : 1);
  const field = h('input', { type: 'number', min: 1, max: count, value: from, className: 'bkv-page-n', inputMode: 'numeric', ariaLabel: `Page, of ${count}` });
  const column = h('div', { className: 'bkv-pages', tabIndex: 0, role: 'region', ariaLabel: title + ', scanned pages' });
  const sheets = Array.from({ length: count }, (_, i) => h('figure', { className: 'bkv-page', data: { n: i + 1 } }));
  column.append(...sheets);
  // fetch a page a little before it is seen; the page nearest the top is the page you are on, and is remembered
  let saver = 0, settled = false;
  const at = n => { field.value = n; clearTimeout(saver); saver = setTimeout(() => { if (settled) store.setScan(place, Number(n), count, record); }, 900); };
  const load = new IntersectionObserver(entries => { for (const entry of entries) { const i = Number(entry.target.dataset.n) - 1; if (entry.isIntersecting) { if (!entry.target.dataset.on) { entry.target.dataset.on = '1'; draw(entry.target, i); } if (!clear) load.unobserve(entry.target); } else if (clear && entry.target.dataset.on) { delete entry.target.dataset.on; clear(entry.target); } } }, { root: column, rootMargin: '150% 0px' });
  const seen = new IntersectionObserver(entries => { for (const entry of entries) if (entry.isIntersecting && document.activeElement !== field) at(entry.target.dataset.n); }, { root: column, rootMargin: '-10% 0px -80% 0px' });
  const go = n => { const sheet = sheets[Math.max(1, Math.min(count, Math.round(n) || 1)) - 1]; column.scrollTop = sheet.offsetTop - 8; at(sheet.dataset.n); };
  requestAnimationFrame(() => { if (from > 1) { go(from); if (!asked) toast(`Back on page ${from}.`, { action: 'Start again', onAction: () => go(1) }); } settled = true; for (const sheet of sheets) { load.observe(sheet); seen.observe(sheet); } });
  field.onchange = () => go(Number(field.value));
  field.onkeydown = event => { if (event.key === 'Enter') { event.preventDefault(); go(Number(field.value)); column.focus(); } };
  column.addEventListener('keydown', event => { const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key]; if (step && !event.altKey && !event.metaKey) { event.preventDefault(); go(Number(field.value) + step); } });
  let zoom = 1;
  const size = step => { zoom = Math.max(.6, Math.min(2.2, zoom + step)); const n = Number(field.value); column.style.setProperty('--z', zoom); go(n); };
  tools.prepend(h('div', { className: 'bkv-pager' },
    h('label', {}, h('span', { textContent: 'Page ' }), field, h('span', { textContent: ' of ' + count })),
    h('button', { type: 'button', className: 'bkv-btn bkv-zoom', ariaLabel: 'Smaller pages', title: 'Smaller pages', textContent: 'A−', onclick: () => size(-.2) }), h('button', { type: 'button', className: 'bkv-btn bkv-zoom', ariaLabel: 'Larger pages', title: 'Larger pages', textContent: 'A+', onclick: () => size(.2) })));
  return column;
}
// The Archive's page image first; then the same page through our own site (netlify/functions/book-page.mjs), for
// networks that cannot reach the Archive's image servers; then its IIIF copy.
function scanColumn(id, count, title, tools, record) {
  const wide = Math.min(1400, Math.round(Math.min(innerWidth, 1000) * Math.min(2, devicePixelRatio || 1) / 200) * 200) || 800, name = encodeURIComponent(id);
  let best = 0;
  return pageColumn({ count, title, tools, record, place: id, draw(sheet, i) {
    const sources = [`https://archive.org/download/${name}/page/n${i}_w${wide}.jpg`, `/api/book-page?ia=${name}&n=${i}&w=${wide}`, `https://iiif.archive.org/iiif/${name}$${i}/full/${wide},/0/default.jpg`];
    let turn = best, tried = 0, timer = 0;
    const image = h('img', { alt: `Page ${i + 1} of ${title}`, decoding: 'async' });
    const next = () => { clearTimeout(timer); if (++tried >= sources.length) { const again = button('Try again', { className: 'bkv-btn', onclick: () => { sheet.replaceChildren(image); tried = 0; ask(); } }); sheet.replaceChildren(h('p', { className: 'bkv-page-miss' }, `Page ${i + 1} could not be fetched.`, again)); return; } turn = (turn + 1) % sources.length; ask(); };
    const ask = () => { clearTimeout(timer); timer = setTimeout(next, 15000); image.src = sources[turn]; };
    image.onload = () => { clearTimeout(timer); best = turn; sheet.classList.add('is-in'); };
    image.onerror = next;
    sheet.append(image); ask();
  } });
}
// A PDF, drawn page by page with PDF.js (site/vendor/pdfjs, fetched only here): phones show at most the first page of a
// PDF in a frame. Pages are cleared again when they are far away, as each is a large canvas.
let pdfjs = null;
async function pdfColumn(url, title, tools, record, box) {
  pdfjs ||= import('/site/vendor/pdfjs/pdf.min.mjs').then(lib => { lib.GlobalWorkerOptions.workerSrc = '/site/vendor/pdfjs/pdf.worker.min.mjs'; return lib; }).catch(error => { pdfjs = null; throw error; });
  const task = (await pdfjs).getDocument({ url, disableAutoFetch: true, rangeChunkSize: 262144, isEvalSupported: false }), doc = await task.promise;
  box.addEventListener('close', () => task.destroy(), { once: true });
  const first = (await doc.getPage(1)).getViewport({ scale: 1 }), jobs = new Map();
  const column = pageColumn({ count: doc.numPages, title, tools, record, place: url.split('/').at(-1), async draw(sheet, i) {
    try {
      const page = await doc.getPage(i + 1), size = page.getViewport({ scale: 1 }), wide = Math.min(1600, sheet.clientWidth * Math.min(2, devicePixelRatio || 1)), look = page.getViewport({ scale: wide / size.width });
      if (!sheet.dataset.on) return;
      const canvas = h('canvas', { width: Math.round(look.width), height: Math.round(look.height), role: 'img', ariaLabel: `Page ${i + 1} of ${title}` });
      const job = page.render({ canvasContext: canvas.getContext('2d'), viewport: look }); jobs.set(sheet, job);
      await job.promise;
      if (!sheet.dataset.on) return;
      sheet.style.aspectRatio = `${size.width}/${size.height}`; sheet.replaceChildren(canvas); sheet.classList.add('is-in');
    } catch (error) { if (error?.name !== 'RenderingCancelledException' && sheet.dataset.on) sheet.replaceChildren(h('p', { className: 'bkv-page-miss', textContent: `Page ${i + 1} could not be drawn.` })); }
  }, clear(sheet) { jobs.get(sheet)?.cancel(); jobs.delete(sheet); for (const canvas of sheet.querySelectorAll('canvas')) canvas.width = canvas.height = 0; sheet.replaceChildren(); sheet.classList.remove('is-in'); } });
  column.style.setProperty('--page', `${first.width}/${first.height}`);
  return column;
}
// The badge on a result: can this book be read here? Scans start as "Read here"; one question to the Internet Archive
// for the whole page of results then marks the lending copies "Borrow only".
const BADGES = { read: ['Read here', 'Opens in this page'], preview: ['Preview here', 'A partial preview opens in this page'], borrow: ['Borrow only', 'A lending copy: opening it looks for an open scan of the same book'], catalog: ['Catalogue only', 'No copy is linked: opening it looks for a free scan of the same book'] };
const lendingKnown = new Map();
let lendingWait = [], lendingTimer = 0;
const setBadge = (el, state) => { el.dataset.state = state; el.textContent = BADGES[state][0]; el.title = BADGES[state][1]; };
async function ask(ids) {
  for (let i = 0; i < ids.length; i += 60) lendingAsked.push(...ids.slice(i, i + 60).filter(id => !lendingAsked.includes(id)));
  await Promise.all(Array.from({ length: Math.ceil(ids.length / 60) }, async (_, n) => {
    const batch = ids.slice(n * 60, n * 60 + 60);
    try {
      const q = 'identifier:(' + batch.map(id => '"' + id + '"').join(' OR ') + ')';
      const response = await fetch('https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q) + '&fl[]=identifier&fl[]=collection&fl[]=access-restricted-item&rows=' + batch.length + '&output=json', { signal: AbortSignal.timeout(9000) });
      for (const doc of (await response.json()).response?.docs || []) lendingKnown.set(doc.identifier, String(doc['access-restricted-item']) === 'true' || [].concat(doc.collection || []).some(name => name === 'inlibrary' || name === 'printdisabled'));
    } catch {}
  }));
}
const lendingAsked = [];
async function askLending() {
  const batch = lendingWait; lendingWait = []; lendingTimer = 0;
  await ask([...new Set(batch.map(item => item.id))].filter(id => !lendingKnown.has(id)));
  for (const item of batch) if (lendingKnown.get(item.id) && item.el.isConnected) setBadge(item.el, 'borrow');
}
// What a record is: 'read', 'preview', 'borrow' or 'catalog'. settle() first finds out about every scan in a list, so
// the list can be put in order (books that open here first) before it is drawn. True when it learned something new.
export function status(record) { const way = how(record); return way.kind === 'catalog' ? 'catalog' : way.kind === 'gb' ? 'preview' : way.kind === 'ia' && lendingKnown.get(way.id) ? 'borrow' : 'read'; }
export async function settle(list) {
  const ids = [...new Set(list.map(how).filter(way => way.kind === 'ia' && !lendingKnown.has(way.id) && !lendingAsked.includes(way.id)).map(way => way.id))];
  if (!ids.length) return false;
  await ask(ids); return true;
}
export function badge(record) {
  const way = how(record), el = h('span', { className: 'rr-badge' });
  setBadge(el, status(record));
  if (way.kind === 'ia' && !lendingKnown.has(way.id)) { lendingWait.push({ id: way.id, el }); lendingTimer ||= setTimeout(askLending, 60); }
  return el;
}

// ---------- the shelves: books known to open here, by subject ----------
// site/data/shelves/<topic>.json, made by tools/site/build-open-shelves.mjs: [identifier, title, author, year] rows.
let shelfIndex = null;
export const shelfCounts = () => shelfIndex ||= shelfJson('index.json').catch(error => { shelfIndex = null; throw error; });
const shelfFiles = new Map();
export const scanRecord = ([id, title, author, year]) => { lendingKnown.set(id, false); return { title, author, authors: [author], subjects: [], year: year || 0, cover: 'https://archive.org/services/img/' + encodeURIComponent(id), url: 'https://archive.org/details/' + id, links: [{ label: 'Internet Archive', url: 'https://archive.org/details/' + id }], meta: year ? String(year) : 'Year not listed', source: 'Internet Archive' }; };
// A shelf the archive opened by itself (site/mind.mjs), beside the ones made by hand.
const extra = new Map();
export function openShelf(id, url, n) { extra.set(id, { url, n }); }
export async function shelfOf(topics) {
  if (topics.length === 1 && extra.has(topics[0])) return (await (await fetch(extra.get(topics[0]).url)).json()).map(scanRecord);
  const { rev, topics: known } = await shelfCounts();
  const lists = await Promise.all(topics.filter(id => known[id]).map(id => { if (!shelfFiles.has(id)) shelfFiles.set(id, shelfJson(`${id}.json?v=${rev}`).catch(error => { shelfFiles.delete(id); throw error; })); return shelfFiles.get(id); }));
  const seen = new Set(), rows = [];
  for (let i = 0; i < Math.max(0, ...lists.map(list => list.length)); i++) for (const list of lists) if (list[i] && !seen.has(list[i][0])) { seen.add(list[i][0]); rows.push(list[i]); }
  return rows.map(scanRecord);
}
// A typed search, asked of the open scans alone: whatever comes back opens here.
export async function openScans(query, { author = false, signal } = {}) {
  const words = fold(query).replace(/[^\p{L}\p{N} ]+/gu, ' ').split(/\s+/).filter(word => word && !/^(?:and|or|not|the|of|a|an|to|in)$/.test(word)).slice(0, 8);
  if (!words.length) return [];
  const all = field => field + ':(' + words.join(' AND ') + ')';
  const q = (author ? all('creator') : `(${all('title')} OR ${all('subject')} OR (${words.map(word => `(title:${word} OR creator:${word})`).join(' AND ')}))`) + ' AND mediatype:texts AND language:(eng OR English) AND date:[1400-01-01 TO 1930-12-31] AND -collection:(inlibrary OR printdisabled) AND -access-restricted-item:true';
  const response = await fetch('https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q) + '&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&sort[]=downloads+desc&rows=150&output=json', { signal: signal ? AbortSignal.any?.([signal, AbortSignal.timeout(12000)]) || signal : AbortSignal.timeout(12000) });
  const one = value => String([].concat(value || '')[0] || '').replace(/\s+/g, ' ').trim(), seen = new Set(), out = [];
  for (const doc of (await response.json()).response?.docs || []) { const title = one(doc.title).slice(0, 180), by = one(doc.creator).replace(/,?\s*(?:ca?\. ?)?\d{4}.*$/, ''), key = fold(title).slice(0, 44) + '|' + fold(by).slice(0, 8); if (!title || seen.has(key)) continue; seen.add(key); const parts = by.replace(/,\s*(?:Sir|Mrs|Mr|Dr|Rev)\.?$/, '').split(', '); out.push(scanRecord([doc.identifier, title, parts.length === 2 && parts[1].length < 30 ? parts[1] + ' ' + parts[0] : by, Number(doc.year) || 0])); }
  return out;
}
async function freeCopy(record, not = '') {
  const clean = value => String(value || '').replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  const title = clean(String(record.title || '').split(/[:;(]/)[0]).split(' ').slice(0, 8).join(' '), last = clean((record.author || '').split(',')[0]).split(' ').filter(word => word.length > 2).at(-1);
  if (title.length < 3) return null;
  const q = `title:("${title}")` + (last ? ` AND creator:(${last})` : '') + ' AND mediatype:texts AND -collection:(inlibrary OR printdisabled) AND -access-restricted-item:true';
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch('https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q) + '&fl[]=identifier&fl[]=title&sort[]=downloads+desc&rows=3&output=json', { signal: controller.signal });
    const id = ((await response.json()).response?.docs || []).map(doc => doc.identifier).find(found => found !== not);
    return id && /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(id) ? id : null;
  } catch { return null; } finally { clearTimeout(timer); }
}
// The older PDFs sit on the shop's first Netlify site; /library/files/ (netlify.toml) brings them to this one.
const ownPdf = value => value.replace(/^https:\/\/breakthyrule-co\.netlify\.app\/library\//, '/library/files/');
function openView(record, way) {
  closeView();
  const back = document.activeElement;
  const body = h('div', { className: 'bkv-body' });
  const tools = h('div', { className: 'bkv-tools' });
  const shut = button('Back to the books', { icon: 'back', className: 'bkv-btn bkv-back' });
  const box = h('dialog', { className: 'bkv', ariaLabel: 'Reading ' + record.title },
    h('header', { className: 'bkv-bar' }, shut,
      h('div', { className: 'bkv-name' }, h('strong', { textContent: record.title }), record.author && h('span', { textContent: record.author })), tools),
    body);
  shut.onclick = () => box.close();
  box.addEventListener('close', () => { box.remove(); document.documentElement.classList.remove('bkv-open'); if (view === box) view = null; if (back?.isConnected) back.focus({ preventScroll: true }); });
  document.body.append(box);
  view = box;
  document.documentElement.classList.add('bkv-open');
  const outside = (href, label) => h('a', { className: 'bkv-btn bkv-out', href, target: '_blank', rel: 'noopener', title: label + ' (opens in a new tab)' }, h('span', { textContent: label }), icon('out', 14));
  const show = now => {
    tools.replaceChildren(starControl(record, { label: true }));
    if (now.kind === 'ia') {
      tools.append(button('Read as text', { icon: 'book', className: 'bkv-btn bkv-solid', title: 'The same book as plain text in our reader: highlights, notes, read aloud', onclick: () => { hint(now.slug, record); box.close(); openFromPage(now.slug); } }));
      body.replaceChildren(h('p', { className: 'bkv-wait', role: 'status', textContent: 'Opening the book…' }));
      scanInfo(now.id).then(async info => {
        if (view !== box) return;
        if (info.pages && !info.lending) { const column = scanColumn(now.id, info.pages, record.title, tools, { ...record, url: 'https://archive.org/details/' + now.id }); body.replaceChildren(column); column.focus({ preventScroll: true }); return; }
        const link = h('a', { className: 'bkv-btn bkv-out', href: 'https://archive.org/details/' + encodeURIComponent(now.id), target: '_blank', rel: 'noopener' }, h('span', { textContent: 'Borrow it at the Internet Archive' }), icon('out', 14));
        const status = h('p', { className: 'bkv-status', role: 'status', textContent: info.lending ? 'This scan is a lending copy: its pages open only after borrowing it at the Internet Archive. Looking for an open copy to read here…' : 'The pages of this scan could not be fetched. Looking for another copy…' });
        const go = h('p', { className: 'bkv-card-go' });
        tools.querySelector('.bkv-solid')?.remove();
        body.replaceChildren(h('div', { className: 'bkv-card' }, h('div', { className: 'bkv-card-cover' }, record.cover && web(record.cover) ? h('img', { src: web(record.cover).href, alt: '' }) : h('span', { textContent: record.title })),
          h('div', { className: 'bkv-card-copy' }, h('h2', { textContent: record.title }), h('p', { className: 'bkv-card-by', textContent: record.author || 'Author not listed' }), status, go)));
        const other = await freeCopy(record, now.id);
        if (view !== box) return;
        status.textContent = (info.lending ? 'This scan is a lending copy: its pages open only after borrowing it at the Internet Archive. ' : 'The pages of this scan could not be fetched. ') + (other ? 'An open scan of the same title is free to read here.' : 'No open copy of it turned up to read here.');
        if (other) go.append(button('Read the open copy here', { icon: 'book', className: 'bkv-btn bkv-solid', onclick: () => show({ kind: 'ia', id: other, slug: 'ia-' + other }) }));
        go.append(link);
        go.querySelector('button,a')?.focus();
      });
    } else if (now.kind === 'gb') {
      body.replaceChildren(...frame('https://books.google.com/books?id=' + encodeURIComponent(now.id) + '&printsec=frontcover&output=embed', record.title + ', preview'));
    } else if (now.kind === 'pdf') {
      const url = ownPdf(now.url);
      tools.append(outside(now.url, 'PDF'));
      body.replaceChildren(h('p', { className: 'bkv-wait', role: 'status', textContent: 'Opening the book…' }));
      pdfColumn(url, record.title, tools, record, box).then(column => { if (view === box) { body.replaceChildren(column); column.focus({ preventScroll: true }); } })
        .catch(() => { if (view === box) body.replaceChildren(...frame(now.url + '#view=FitH', record.title)); });
    }
  };
  if (way.kind !== 'catalog') { show(way); box.showModal(); return box; }
  // Nothing to read at the catalogue's own link: look for a free scan of the same book.
  const status = h('p', { className: 'bkv-status', role: 'status', textContent: 'Looking for a copy you can read here…' });
  const places = linksOf(record).slice(0, 4);
  const card = h('div', { className: 'bkv-card' },
    h('div', { className: 'bkv-card-cover' }, record.cover && web(record.cover) ? h('img', { src: web(record.cover).href, alt: '' }) : h('span', { textContent: record.title })),
    h('div', { className: 'bkv-card-copy' },
      h('h2', { textContent: record.title }), h('p', { className: 'bkv-card-by', textContent: record.author || 'Author not listed' }),
      (record.meta || record.source) && h('p', { className: 'bkv-card-meta', textContent: [record.meta, record.source].filter(Boolean).join(' · ') }),
      status));
  tools.replaceChildren(starControl(record, { label: true }));
  body.replaceChildren(card);
  box.showModal();
  freeCopy(record).then(id => {
    if (view !== box) return;
    if (id) {
      status.textContent = 'A free scan of it is on the Internet Archive.';
      card.querySelector('.bkv-card-copy').append(h('p', { className: 'bkv-card-go' }, button('Read it here', { icon: 'book', className: 'bkv-btn bkv-solid', onclick: () => show({ kind: 'ia', id, slug: 'ia-' + id }) })));
      card.querySelector('.bkv-solid')?.focus();
    } else {
      status.textContent = 'No free copy of this one could be found to read here. It is a catalogue record: star it to keep the title, or look for it where it is held.';
      if (places.length) card.querySelector('.bkv-card-copy').append(h('p', { className: 'bkv-card-go' }, ...places.map(link => outside(link.url.href, link.label || link.url.hostname.replace(/^www\./, '')))));
    }
  });
  return box;
}

export function openBook(record) {
  if (!record?.title) return null;
  const way = how(record);
  if (way.kind === 'ours' || way.kind === 'pg') { closeView(); hint(way.slug, record); return openFromPage(way.slug); }
  return openView(record, way);
}

window.btrBooks = { open: openBook, how, badge, status, settle, shelfCounts, shelfOf, openScans, match, starControl, stars: () => store.stars(), starred: record => store.starred(record), state: () => ({ open: Boolean(view), stars: store.stars().length, shelf: shelf.length }) };
document.dispatchEvent(new CustomEvent('btr:books-ready'));
