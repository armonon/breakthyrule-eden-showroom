// Any book opens inside the site. A search result, a shelf book or a starred book goes to openBook(record):
// a Project Gutenberg text and the 24 reading-room books open in the reader (site/reader.mjs); an Internet Archive
// scan, a Google preview or a PDF opens in a full-screen viewer here, with the scan's text one press away in the
// reader; a catalogue entry with nothing to read first looks for a free scan of the same book. Stars (the reader's
// collection) are kept by site/reading-store.mjs. window.btrBooks: open, how, starControl, stars, match.
import { h, icon, button, toast } from '/site/reading-ui.mjs?v=rrd9d7c5109f';
import { books, hint, fold } from '/site/reading-data.mjs?v=rrd9d7c5109f';
import * as store from '/site/reading-store.mjs?v=rrd9d7c5109f';
import { openFromPage } from '/site/reader.mjs?v=rrd9d7c5109f';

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
    toast(on ? 'Saved to your collection.' : 'Taken out of your collection.', on ? { action: 'See it', onAction: () => { closeView(); window.btrArchive?.show('library'); document.getElementById('collection')?.scrollIntoView({ block: 'start' }); } } : { action: 'Undo', onAction: () => store.toggleStar(record) });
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
  const element = h('iframe', { className: 'bkv-frame', src, title, loading: 'eager', referrerPolicy: 'no-referrer', allow: 'fullscreen' });
  element.setAttribute('allowfullscreen', '');
  element.addEventListener('load', () => wait.remove());
  setTimeout(() => wait.remove(), 9000);
  return [wait, element];
}
async function freeCopy(record) {
  const clean = value => String(value || '').replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();
  const title = clean(String(record.title || '').split(/[:;(]/)[0]).split(' ').slice(0, 8).join(' '), last = clean((record.author || '').split(',')[0]).split(' ').filter(word => word.length > 2).at(-1);
  if (title.length < 3) return null;
  const q = `title:("${title}")` + (last ? ` AND creator:(${last})` : '') + ' AND mediatype:texts AND -collection:(inlibrary OR printdisabled)';
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch('https://archive.org/advancedsearch.php?q=' + encodeURIComponent(q) + '&fl[]=identifier&fl[]=title&sort[]=downloads+desc&rows=1&output=json', { signal: controller.signal });
    const id = (await response.json()).response?.docs?.[0]?.identifier;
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
      body.replaceChildren(...frame('https://archive.org/embed/' + encodeURIComponent(now.id) + '?ui=embed', record.title + ', the scanned pages'));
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

window.btrBooks = { open: openBook, how, match, starControl, stars: () => store.stars(), starred: record => store.starred(record), state: () => ({ open: Boolean(view), stars: store.stars().length, shelf: shelf.length }) };
document.dispatchEvent(new CustomEvent('btr:books-ready'));
