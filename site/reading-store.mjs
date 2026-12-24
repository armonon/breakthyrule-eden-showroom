// What this browser remembers about your reading: where you are in each book, bookmarks, highlights, notes and the
// reader's card. One localStorage record, `btr-reading-v1`; every change sends `btr:reading-change` on document.
const KEY = 'btr-reading-v1';
const blank = () => ({ v: 1, card: null, name: '', books: {}, marks: [], hl: [], days: [], tally: {}, stars: [] });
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
export function forget(slug) { change(s => { delete s.books[slug]; }); }

export function marks(slug) { return reading().marks.filter(mark => mark.slug === slug); }
export function toggleMark(slug, c, b, q) {
  const had = reading().marks.findIndex(mark => mark.slug === slug && mark.c === c && mark.b === b);
  change(s => { if (had >= 0) s.marks.splice(had, 1); else s.marks.push({ slug, c, b, q: q.slice(0, 120), at: Date.now() }); });
  return had < 0;
}
export function highlights(slug, c = null) { return reading().hl.filter(item => item.slug === slug && (c === null || item.c === c)); }
export function addHighlight(item) { const value = { id: uid(), at: Date.now(), note: '', ...item }; card(); change(s => { s.hl.push(value); }); return value; }
export function editHighlight(id, edit) { change(s => { const item = s.hl.find(h => h.id === id); if (item) Object.assign(item, edit); }); }
export function dropHighlight(id) { change(s => { s.hl = s.hl.filter(item => item.id !== id); }); }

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
  const value = reading(), books = Object.values(value.books);
  return { opened: books.length, finished: books.filter(book => book.fin).length, chapters: books.reduce((n, book) => n + book.done.length, 0),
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
    if (at >= 0) { s.stars.splice(at, 1); return; }
    on = true;
    s.stars.unshift({ key, title: text(record.title, 240), author: text(record.author, 160), cover: text(record.cover, 400), url: text(record.url, 600), slug: text(record.slug, 120), meta: text(record.meta, 160), source: text(record.source, 120),
      links: (record.links || []).slice(0, 6).map(link => ({ label: text(link.label, 60), url: text(link.url, 600) })).filter(link => link.url), at: Date.now() });
    if (s.stars.length > 400) s.stars.length = 400;
  });
  return on;
}
