// The reading room's books, as written by tools/site/build-reading-room.mjs into site/data/reading/.
const BASE = '/site/data/reading/';
let indexRequest = null, dailyRequest = null, platesRequest = null;
const shards = new Map();
const json = async (file, options) => { const response = await fetch(BASE + file, options); if (!response.ok) throw new Error('unavailable'); return response.json(); };
const rev = async () => (await library()).rev || '1';

export function library() { return indexRequest || (indexRequest = json('index.json', { cache: 'no-cache' }).catch(error => { indexRequest = null; throw error; })); }
export async function books() { return (await library()).books; }
export async function book(slug) {
  if (shards.has(slug)) return shards.get(slug);
  if (outside(slug)) { shards.set(slug, fetchOutside(slug).catch(error => { shards.delete(slug); throw error; })); return shards.get(slug); }
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('unknown book');
  shards.set(slug, rev().then(v => json(slug + '.json?v=' + v)).catch(error => { shards.delete(slug); throw error; }));
  return shards.get(slug);
}

// ---------- books from outside our shelf, read in the same reader ----------
// `pg-<number>` is a Project Gutenberg text, `ia-<identifier>` the text of an Internet Archive scan. What a search
// result knew about the book (title, author) is kept in sessionStorage so a reload still shows it.
const OUTSIDE = /^(?:pg-\d{1,7}|ia-[A-Za-z0-9][A-Za-z0-9._-]{0,99})$/;
export const outside = slug => OUTSIDE.test(String(slug));
const hints = new Map();
export function hint(slug, about) {
  if (!outside(slug) || !about?.title) return;
  hints.set(slug, about);
  try { sessionStorage.setItem('btr-book-' + slug, JSON.stringify({ title: String(about.title).slice(0, 240), author: String(about.author || '').slice(0, 160) })); } catch {}
}
function hinted(slug) { if (hints.has(slug)) return hints.get(slug); try { return JSON.parse(sessionStorage.getItem('btr-book-' + slug) || 'null') || {}; } catch { return {}; } }
async function textOf(urls) {
  for (const url of urls) {
    try { const response = await fetch(url); if (response.ok) { const text = await response.text(); if (text.length > 400 && !/^\s*<(?:!doctype|html)/i.test(text)) return text; } } catch {}
  }
  throw new Error('unavailable');
}
async function fetchOutside(slug) {
  const id = slug.slice(3), about = hinted(slug);
  if (slug.startsWith('pg-')) {
    const text = await textOf(['/api/book-text?pg=' + id, `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`]);
    return bookFromText(slug, text, { ...about, credit: 'Project Gutenberg', source: 'https://www.gutenberg.org/ebooks/' + id });
  }
  const text = await textOf([`https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(id)}_djvu.txt`, '/api/book-text?ia=' + encodeURIComponent(id)]);
  return bookFromText(slug, text, { ...about, credit: 'Internet Archive', scan: id, source: 'https://archive.org/details/' + id, ocr: true });
}
const HEADING = /^(?:chapter|book|part|canto|act|scene|letter|section|volume|lecture|preface|introduction|prologue|epilogue|appendix|conclusion|foreword|contents|dedication|notes?)\b[^.!?]{0,70}\.?$|^[IVXLC]{1,7}\.?$/i;
// Plain text into the reader's own shape: paragraphs joined from their wrapped lines, chapters from the headings the
// text has, and where it has none (or they are huge) parts of a few thousand words.
export function bookFromText(slug, raw, about = {}) {
  let text = String(raw).replace(/\r\n?/g, '\n').replace(/\u00ad/g, '');
  const start = /\*\*\* ?START OF (?:THE|THIS) PROJECT GUTENBERG[^\n]*\n/i.exec(text), end = /\*\*\* ?END OF (?:THE|THIS) PROJECT GUTENBERG/i.exec(text);
  if (end) text = text.slice(0, end.index);
  if (start) text = text.slice(start.index + start[0].length);
  let title = about.title, author = about.author;
  if (!title) title = /^Title: *(.+)$/m.exec(raw)?.[1]?.trim();
  if (!author) author = /^Author: *(.+)$/m.exec(raw)?.[1]?.trim();
  const chapters = [];
  let now = { t: 'Opening pages', b: [] }, words = 0;
  const push = () => { if (now.b.length) chapters.push(now); };
  for (const chunk of text.split(/\n[ \t]*\n+/)) {
    const lines = chunk.split('\n').map(line => line.trim()).filter(Boolean);
    if (!lines.length) continue;
    const para = lines.join(' ').replace(/(\p{L})- (?=\p{Ll})/gu, about.ocr ? '$1' : '$1- ').replace(/\s+/g, ' ').replace(/_([^_]{1,200})_/g, '$1').trim();
    if (!para || (about.ocr && !/\p{L}{2}/u.test(para))) continue;
    if (lines.length <= 2 && para.length <= 90 && HEADING.test(para)) { push(); now = { t: para.replace(/\.$/, ''), b: [] }; words = 0; continue; }
    const count = para.split(' ').length;
    if (words > 3200 && now.b.length) { const base = now.t.replace(/ \(\d+\)$/, ''), n = Number(/ \((\d+)\)$/.exec(now.t)?.[1] || 1) + 1; push(); now = { t: `${base} (${n})`, b: [] }; words = 0; }
    now.b.push(['p', para]); words += count;
  }
  push();
  // a text with no real headings: call the pieces parts
  if (chapters.every(chapter => chapter.t.startsWith('Opening pages'))) chapters.forEach((chapter, i) => { chapter.t = 'Part ' + (i + 1); });
  if (!chapters.length) throw new Error('unavailable');
  const hue = [...slug].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7) % 360;
  return { slug, outside: true, title: title || 'Untitled book', author: author || '', credit: about.credit || '', year: '', kind: '', area: about.credit || '', areaId: '', hue,
    lede: '', about: '', scan: about.scan || '', source: about.source || '', ocr: Boolean(about.ocr), chapters, notes: [] };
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
