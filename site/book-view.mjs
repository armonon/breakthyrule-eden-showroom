// Any book opens inside the site. A search result, a shelf book or a starred book goes to openBook(record):
// a Project Gutenberg text and the 24 reading-room books open in the reader (site/reader.mjs); an Internet Archive
// scan, a Google preview or a PDF opens in a full-screen viewer here, with the scan's text one press away in the
// reader; a catalogue entry with nothing to read first looks for a free scan of the same book. Stars (the reader's
// collection) are kept by site/reading-store.mjs. window.btrBooks: open, how, starControl, stars, match.
import { h, icon, button, toast } from '/site/reading-ui.mjs?v=rrff97fb5879';
import { books, hint, fold } from '/site/reading-data.mjs?v=rrff97fb5879';
import * as store from '/site/reading-store.mjs?v=rrff97fb5879';
import { openFromPage } from '/site/reader.mjs?v=rrff97fb5879';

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
function pageColumn(id, count, title, tools) {
  const wide = Math.min(1400, Math.round(Math.min(innerWidth, 1000) * Math.min(2, devicePixelRatio || 1) / 100) * 100), pages = { length: count };
  const field = h('input', { type: 'number', min: 1, max: count, value: 1, className: 'bkv-page-n', ariaLabel: 'Page' });
  const column = h('div', { className: 'bkv-pages', tabIndex: 0, ariaLabel: title + ', scanned pages' });
  const sheets = Array.from({ length: count }, (_, i) => {
    // the Archive's page image first; its IIIF copy of the same page if that fails
    const sources = [`https://archive.org/download/${encodeURIComponent(id)}/page/n${i}_w${wide}.jpg`, `https://iiif.archive.org/iiif/${encodeURIComponent(id)}$${i}/full/${wide},/0/default.jpg`];
    const image = h('img', { alt: `Page ${i + 1} of ${title}`, decoding: 'async', data: { src: sources[0] } });
    const sheet = h('figure', { className: 'bkv-page', data: { n: i + 1 } }, image);
    image.onload = () => sheet.classList.add('is-in');
    image.onerror = () => { const next = sources[sources.indexOf(image.getAttribute('src')) + 1]; if (next) { image.src = next; return; } image.replaceWith(h('p', { className: 'bkv-page-miss', textContent: `Page ${i + 1} could not be fetched.` })); sheet.classList.add('is-in'); };
    return sheet;
  });
  column.append(...sheets);
  // fetch a page a little before it is seen; the page box nearest the top is the page you are on
  const load = new IntersectionObserver(entries => { for (const entry of entries) if (entry.isIntersecting) { const image = entry.target.querySelector('img'); if (image && !image.src) image.src = image.dataset.src; load.unobserve(entry.target); } }, { root: column, rootMargin: '150% 0px' });
  const seen = new IntersectionObserver(entries => { for (const entry of entries) if (entry.isIntersecting && document.activeElement !== field) field.value = entry.target.dataset.n; }, { root: column, rootMargin: '-10% 0px -80% 0px' });
  for (const sheet of sheets) { load.observe(sheet); seen.observe(sheet); }
  const go = n => { const sheet = sheets[Math.max(1, Math.min(pages.length, Math.round(n) || 1)) - 1]; column.scrollTop = sheet.offsetTop - 8; field.value = sheet.dataset.n; };
  field.onchange = () => go(Number(field.value));
  field.onkeydown = event => { if (event.key === 'Enter') { event.preventDefault(); go(Number(field.value)); column.focus(); } };
  let zoom = 1;
  const size = step => { zoom = Math.max(.6, Math.min(2.2, zoom + step)); const n = Number(field.value); column.style.setProperty('--z', zoom); go(n); };
  tools.prepend(h('div', { className: 'bkv-pager' },
    h('label', {}, h('span', { textContent: 'Page ' }), field, h('span', { textContent: ' of ' + pages.length })),
    button('Smaller', { className: 'bkv-btn bkv-zoom', title: 'Smaller pages', onclick: () => size(-.2) }), button('Larger', { className: 'bkv-btn bkv-zoom', title: 'Larger pages', onclick: () => size(.2) })));
  tools.querySelectorAll('.bkv-zoom .rr-btn-label').forEach((label, i) => { label.textContent = i ? 'A+' : 'A−'; label.setAttribute('aria-label', i ? 'Larger pages' : 'Smaller pages'); });
  return column;
}
// The badge on a result: can this book be read here? Scans start as "Read here"; one question to the Internet Archive
// for the whole page of results then marks the lending copies "Borrow only".
const BADGES = { read: ['Read here', 'Opens in this page'], preview: ['Preview here', 'A partial preview opens in this page'], borrow: ['Borrow only', 'A lending copy: opening it looks for an open scan of the same book'], catalog: ['Catalogue only', 'No copy is linked: opening it looks for a free scan of the same book'] };
const lendingKnown = new Map();
let lendingWait = [], lendingTimer = 0;
const setBadge = (el, state) => { el.dataset.state = state; el.textContent = BADGES[state][0]; el.title = BADGES[state][1]; };
async function askLending() {
  const batch = lendingWait; lendingWait = []; lendingTimer = 0;
  const ids = [...new Set(batch.map(item => item.id))].slice(0, 60);
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 9000);
  try {
    const q = 'identifier:(' + ids.map(id => '"' + id + '"').join(' OR ') + ')';
    const response = await fetch('https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q) + '&fl[]=identifier&fl[]=collection&fl[]=access-restricted-item&rows=' + ids.length + '&output=json', { signal: controller.signal });
    for (const doc of (await response.json()).response?.docs || []) lendingKnown.set(doc.identifier, String(doc['access-restricted-item']) === 'true' || [].concat(doc.collection || []).some(name => name === 'inlibrary' || name === 'printdisabled'));
  } catch {} finally { clearTimeout(timer); }
  for (const item of batch) if (lendingKnown.get(item.id) && item.el.isConnected) setBadge(item.el, 'borrow');
}
export function badge(record) {
  const way = how(record), el = h('span', { className: 'rr-badge' });
  setBadge(el, way.kind === 'catalog' ? 'catalog' : way.kind === 'gb' ? 'preview' : way.kind === 'ia' && lendingKnown.get(way.id) ? 'borrow' : 'read');
  if (way.kind === 'ia' && !lendingKnown.has(way.id)) { lendingWait.push({ id: way.id, el }); lendingTimer ||= setTimeout(askLending, 60); }
  return el;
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
        if (info.pages && !info.lending) { const column = pageColumn(now.id, info.pages, record.title, tools); body.replaceChildren(column); column.focus({ preventScroll: true }); return; }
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
      tools.append(outside(now.url, 'PDF'));
      body.replaceChildren(...frame(now.url + '#view=FitH', record.title));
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

window.btrBooks = { open: openBook, how, badge, match, starControl, stars: () => store.stars(), starred: record => store.starred(record), state: () => ({ open: Boolean(view), stars: store.stars().length, shelf: shelf.length }) };
document.dispatchEvent(new CustomEvent('btr:books-ready'));
