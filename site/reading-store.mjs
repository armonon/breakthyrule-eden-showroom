// What this browser remembers about your reading: where you are in each book, bookmarks, highlights, notes and the
// reader's card. One localStorage record, `btr-reading-v1`; every change sends `btr:reading-change` on document.
const KEY = 'btr-reading-v1';
const blank = () => ({ v: 1, card: null, name: '', books: {}, marks: [], hl: [], days: [], tally: {}, stars: [], scans: {}, gone: {} });
let state = null;

function read() {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (value && value.v === 1 && typeof value.books === 'object') return { ...blank(), ...value };
  } catch {}
  return blank();
}
export function reading() { return state || (state = read()); }
export function change(edit) {
  const value = reading();
  edit(value);
  try { localStorage.setItem(KEY, JSON.stringify(value)); } catch {}
  document.dispatchEvent(new CustomEvent('btr:reading-change'));
  return value;
}
addEventListener('storage', event => { if (event.key === KEY || event.key === null) { state = read(); document.dispatchEvent(new CustomEvent('btr:reading-change')); } });

export const today = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const uid = () => Math.random().toString(36).slice(2, 10);

// The card is made the first time anything is kept. Its number means nothing; it only looks the part.
export function card() {
  const value = reading();
  if (!value.card) change(s => { s.card = { id: 'BTR-' + String(Math.floor(1000 + Math.random() * 9000)) + '-' + String(Math.floor(1000 + Math.random() * 9000)), since: new Date().toISOString() }; });
  return reading().card;
}
// The name you read and post under. The Forum's composer and the older local notes keep theirs in other places.
export function readerName() {
  const value = reading();
  if (value.name) return value.name;
  try { return (sessionStorage.getItem('btr-forum-name') || localStorage.getItem('btr-name') || '').slice(0, 40); } catch { return ''; }
}
export function setReaderName(name) {
  const clean = String(name || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40).trim();
  change(s => { s.name = clean; });
  try { if (clean) sessionStorage.setItem('btr-forum-name', clean); else sessionStorage.removeItem('btr-forum-name'); } catch {}
  return clean;
}
export function visit() { const day = today(); if (reading().days.at(-1) !== day) { card(); change(s => { s.days.push(day); if (s.days.length > 730) s.days.splice(0, s.days.length - 730); }); } }
export function count(what) { change(s => { s.tally[what] = (s.tally[what] || 0) + 1; }); }

export function place(slug) { return reading().books[slug] || null; }
export function setPlace(slug, c, b, total) {
  card();
  change(s => { const at = s.books[slug] || (s.books[slug] = { done: [] }); at.c = c; at.b = b; at.at = Date.now(); if (total) at.n = total; });
}
export function finishChapter(slug, c, total) {
  const at = place(slug);
  if (at?.done.includes(c)) return false;
  change(s => { const book = s.books[slug] || (s.books[slug] = { c, b: 0, done: [], at: Date.now() }); book.done.push(c); book.n = total; if (book.done.length >= total && !book.fin) book.fin = Date.now(); });
  return true;
}
// What was taken out, and when, so another device does not put it back (merge below).
const bury = (s, key) => { if (!s.gone) s.gone = {}; s.gone[key] = Date.now(); const keys = Object.keys(s.gone); if (keys.length > 600) for (const old of keys.sort((a, b) => s.gone[a] - s.gone[b]).slice(0, keys.length - 600)) delete s.gone[old]; };
export function forget(slug) { change(s => { delete s.books[slug]; bury(s, 'b:' + slug); }); }
// A book from outside our shelf keeps its own name with your place in it, so it can be shown without fetching it.
export function nameBook(slug, about) { const book = place(slug); if (!book || book.t === about.title) return; change(s => { Object.assign(s.books[slug], { t: text(about.title, 240), a: text(about.author, 160) }); }); }
// The page you are on in a scanned book or a PDF: one entry a book, by its Internet Archive identifier or its address.
export function scan(id) { return reading().scans?.[id] || null; }
export function setScan(id, page, total, record) {
  const had = scan(id);
  if (had && had.p === page && had.n === total) return;
  change(s => {
    if (!s.scans) s.scans = {};
    const fin = had?.fin || (total > 3 && page >= total - Math.max(1, Math.round(total * .02)) ? Date.now() : 0);
    s.scans[id] = { p: page, n: total, at: Date.now(), fin, t: text(record?.title, 240), a: text(record?.author, 160), cover: text(record?.cover, 400), url: text(record?.url, 600) };
    const ids = Object.keys(s.scans); if (ids.length > 200) delete s.scans[ids.sort((a, b) => s.scans[a].at - s.scans[b].at)[0]];
  });
}
export function forgetScan(id) { change(s => { delete s.scans[id]; bury(s, 'p:' + id); }); }

export function marks(slug) { return reading().marks.filter(mark => mark.slug === slug); }
export function toggleMark(slug, c, b, q) {
  const had = reading().marks.findIndex(mark => mark.slug === slug && mark.c === c && mark.b === b);
  change(s => { if (had >= 0) { s.marks.splice(had, 1); bury(s, `m:${slug}/${c}/${b}`); } else s.marks.push({ slug, c, b, q: q.slice(0, 120), at: Date.now() }); });
  return had < 0;
}
export function highlights(slug, c = null) { return reading().hl.filter(item => item.slug === slug && (c === null || item.c === c)); }
export function addHighlight(item) { const value = { id: uid(), at: Date.now(), note: '', ...item }; card(); change(s => { s.hl.push(value); }); return value; }
export function editHighlight(id, edit) { change(s => { const item = s.hl.find(h => h.id === id); if (item) Object.assign(item, edit, { ed: Date.now() }); }); }
export function dropHighlight(id) { change(s => { s.hl = s.hl.filter(item => item.id !== id); bury(s, 'h:' + id); }); }

// Days in a row with the reading room open, counting back from today (or yesterday, so a streak is not lost at midnight).
export function streak() {
  const days = new Set(reading().days);
  let run = 0;
  const date = new Date();
  if (!days.has(today(date))) date.setDate(date.getDate() - 1);
  while (days.has(today(date))) { run++; date.setDate(date.getDate() - 1); }
  return run;
}
export function totals() {
  const value = reading(), books = Object.values(value.books), scans = Object.values(value.scans || {});
  return { opened: books.length + scans.length, finished: books.filter(book => book.fin).length + scans.filter(book => book.fin).length, chapters: books.reduce((n, book) => n + book.done.length, 0),
    highlights: value.hl.length, notes: value.hl.filter(item => item.note).length, shared: value.hl.filter(item => item.pub).length, marks: value.marks.length,
    days: value.days.length, streak: streak(), cards: value.tally.cards || 0, randoms: value.tally.randoms || 0, dailies: value.tally.dailies || 0, stars: stars().length };
}
export function wipe() { state = blank(); try { localStorage.removeItem(KEY); } catch {} document.dispatchEvent(new CustomEvent('btr:reading-change')); }

// Starred books: the reader's own collection. A record is what a search result or a shelf book carries (title, author,
// cover, links), so the Collection tab can show and open it again without searching.
const text = (value, max) => String(value || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
export function starKey(record) { return text(record?.key || (record?.slug ? 'btr:' + record.slug : record?.url || (record?.title + '|' + (record?.author || ''))), 300); }
export function stars() { const list = reading().stars; return Array.isArray(list) ? list : []; }
export function starred(record) { const key = starKey(record); return stars().some(item => item.key === key); }
export function toggleStar(record) {
  const key = starKey(record);
  if (!key || !record?.title) return false;
  let on = false;
  card();
  change(s => {
    if (!Array.isArray(s.stars)) s.stars = [];
    const at = s.stars.findIndex(item => item.key === key);
    if (at >= 0) { s.stars.splice(at, 1); bury(s, 's:' + key); return; }
    on = true;
    s.stars.unshift({ key, title: text(record.title, 240), author: text(record.author, 160), cover: text(record.cover, 400), url: text(record.url, 600), slug: text(record.slug, 120), meta: text(record.meta, 160), source: text(record.source, 120),
      links: (record.links || []).slice(0, 6).map(link => ({ label: text(link.label, 60), url: text(link.url, 600) })).filter(link => link.url), at: Date.now() });
    if (s.stars.length > 400) s.stars.length = 400;
  });
  return on;
}

// The reader's own shelves: a name on a starred book, nothing more.
export function shelves() { return [...new Set(stars().map(item => item.shelf).filter(Boolean))].sort((a, b) => a.localeCompare(b)); }
export function shelve(key, name) { change(s => { const item = (s.stars || []).find(star => star.key === key); if (item) { item.shelf = text(name, 40); item.ed = Date.now(); } }); }

// Two copies of the record, from two devices, made one: everything either has, the newer of anything both have, and
// nothing that was taken out after it was last touched.
export function merge(mine, theirs) {
  const a = { ...blank(), ...mine }, b = { ...blank(), ...theirs }, gone = { ...a.gone };
  for (const [key, at] of Object.entries(b.gone || {})) gone[key] = Math.max(gone[key] || 0, Number(at) || 0);
  const alive = (key, at) => !(gone[key] > (at || 0));
  const list = (one, two, id, key, when) => { const all = new Map(); for (const item of [...one, ...two]) { const had = all.get(id(item)); if (!had || when(item) > when(had)) all.set(id(item), item); } return [...all.values()].filter(item => alive(key + id(item), when(item))); };
  const books = {}, scans = {};
  for (const slug of new Set([...Object.keys(a.books), ...Object.keys(b.books)])) {
    const x = a.books[slug], y = b.books[slug], late = !y || (x && (x.at || 0) >= (y.at || 0)) ? x : y;
    if (!alive('b:' + slug, late.at)) continue;
    const fin = [x?.fin, y?.fin].filter(Boolean);
    books[slug] = { ...late, done: [...new Set([...(x?.done || []), ...(y?.done || [])])] };
    if (fin.length) books[slug].fin = Math.min(...fin);
  }
  for (const id of new Set([...Object.keys(a.scans || {}), ...Object.keys(b.scans || {})])) {
    const x = a.scans?.[id], y = b.scans?.[id], late = !y || (x && x.at >= y.at) ? x : y;
    if (alive('p:' + id, late.at)) scans[id] = { ...late, fin: x?.fin || y?.fin || 0 };
  }
  const touched = item => item.ed || item.at || 0, tally = { ...a.tally };
  for (const [key, n] of Object.entries(b.tally || {})) tally[key] = Math.max(tally[key] || 0, Number(n) || 0);
  return { ...a, v: 1, gone, books, scans, tally, name: a.name || b.name || '',
    card: !a.card ? b.card : !b.card ? a.card : String(a.card.since) <= String(b.card.since) ? a.card : b.card,
    marks: list(a.marks, b.marks, item => `${item.slug}/${item.c}/${item.b}`, 'm:', touched),
    hl: list(a.hl, b.hl, item => item.id, 'h:', touched).sort((x, y) => x.at - y.at),
    stars: list(a.stars, b.stars, item => item.key, 's:', touched).sort((x, y) => y.at - x.at).slice(0, 400),
    days: [...new Set([...a.days, ...b.days])].sort().slice(-730) };
}
export function adopt(value) { state = { ...blank(), ...value, v: 1 }; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} document.dispatchEvent(new CustomEvent('btr:reading-change')); }
