// The reading room's books, as written by tools/site/build-reading-room.mjs into site/data/reading/.
const BASE = '/site/data/reading/';
let indexRequest = null, dailyRequest = null, platesRequest = null;
const shards = new Map();
const json = async (file, options) => { const response = await fetch(BASE + file, options); if (!response.ok) throw new Error('unavailable'); return response.json(); };
const rev = async () => (await library()).rev || '1';

export function library() { return indexRequest || (indexRequest = json('index.json', { cache: 'no-cache' }).catch(error => { indexRequest = null; throw error; })); }
export async function books() { return (await library()).books; }
export async function book(slug) {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('unknown book');
  if (!shards.has(slug)) shards.set(slug, rev().then(v => json(slug + '.json?v=' + v)).catch(error => { shards.delete(slug); throw error; }));
  return shards.get(slug);
}
export function daily() { return dailyRequest || (dailyRequest = rev().then(v => json('daily.json?v=' + v)).catch(error => { dailyRequest = null; throw error; })); }
export function plates() { return platesRequest || (platesRequest = rev().then(v => json('plates.json?v=' + v)).catch(() => ({ plates: [] }))); }

// The printed page a block falls on: the last page mark at or before it.
export function pageAt(chapter, b) { for (let i = Math.min(b, chapter.b.length - 1); i >= 0; i--) if (chapter.b[i][0] === 'p' && chapter.b[i][2]) return chapter.b[i][2]; return ''; }
export const minutes = words => Math.max(1, Math.round(words / 230));
export function readingTime(words) { const m = minutes(words); return m < 60 ? m + ' min' : (m / 60 >= 10 ? Math.round(m / 60) : Math.round(m / 6) / 10) + ' h'; }
export const fold = value => String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();

// A passage around the first match, cut at word ends.
export function snippet(text, at, length, span = 150) {
  let from = Math.max(0, at - span * .4), to = Math.min(text.length, at + length + span * .6);
  if (from > 0) from = text.indexOf(' ', from) + 1 || from;
  if (to < text.length) to = text.lastIndexOf(' ', to) > at + length ? text.lastIndexOf(' ', to) : to;
  return { before: (from > 0 ? '…' : '') + text.slice(from, at), hit: text.slice(at, at + length), after: text.slice(at + length, to) + (to < text.length ? '…' : '') };
}
// Every paragraph of one book holding all the words (or the exact phrase, in quotes).
export function searchBook(data, query, limit = 200) {
  const exact = /^"(.+)"$/.exec(query.trim())?.[1];
  const terms = (exact ? [exact] : query.split(/\s+/)).map(fold).filter(term => term.length > 1);
  const hits = [];
  if (!terms.length) return hits;
  data.chapters.forEach((chapter, c) => chapter.b.forEach((block, b) => {
    if (block[0] !== 'p' || hits.length >= limit) return;
    const text = fold(block[1]);
    // fold() keeps length for plain letters; a paragraph where it does not is matched without a position.
    const first = text.indexOf(terms[0]);
    if (first < 0 || !terms.every(term => text.includes(term))) return;
    hits.push({ c, b, at: text.length === block[1].length ? first : 0, length: text.length === block[1].length ? terms[0].length : 0 });
  }));
  return hits;
}
// The same search across every book, one book at a time so results arrive as they are found.
export async function searchAll(query, { signal, onBook } = {}) {
  const list = await books();
  let done = 0;
  for (const entry of list) {
    if (signal?.aborted) return;
    let hits = [], data = null;
    try { data = await book(entry.slug); hits = searchBook(data, query, 60); } catch {}
    done++;
    if (signal?.aborted) return;
    onBook?.({ entry, data, hits, done, total: list.length });
    await new Promise(resolve => setTimeout(resolve, 0));
  }
}
