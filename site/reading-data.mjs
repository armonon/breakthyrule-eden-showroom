// The reading room's books, as written by tools/site/build-reading-room.mjs into site/data/reading/.
const BASE = '/site/data/reading/';
let indexRequest = null, dailyRequest = null, platesRequest = null;
const shards = new Map();
export const shelfJson = async file => { const response = await fetch('/site/data/shelves/' + file); if (!response.ok) throw new Error('unavailable'); return response.json(); };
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
// The raw text of a scan, made readable: the page furniture goes (running heads, page numbers, library stamps), a
// paragraph cut by a page turn is joined again, and a chapter's number and name on two lines become one heading.
const letters = value => String(value).normalize('NFKD').replace(/[^\p{L}]+/gu, '').toLowerCase();
const capitalsOf = line => { const up = (line.match(/\p{Lu}/gu) || []).length; return up > 3 && up > (line.match(/\p{Ll}/gu) || []).length * 2; };
const tidy = line => /^[\p{L}\d .,:;'’&()—-]+$/u.test(line) && !/^\W*\S*\d|\b(?=\S*\d)(?=\S*[a-z])\S+|\s\S{1,2}$/i.test(line) && !/^\p{L}{1,2} \p{Lu}{3}/u.test(line);
const STAMP = /digiti[sz]ed (?:by|for)|internet archive|archive\.org|microsoft corporation|google|university of toronto|^\W*(?:printed in|all rights reserved|copyright,? \d{4})|this is a digital copy|book search|http:\/\//i;
export function cleanScan(raw) {
  const chunks = String(raw).replace(/\r\n?/g, '\n').replace(/\u00ad/g, '').split(/\n[ \t]*\n+/).map(chunk => chunk.split('\n').map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean)).filter(lines => lines.length);
  // a short line that comes back on page after page is a running head; the scanner misreads letters, so near copies count
  const heads = new Map(), short = lines => lines.length === 1 && lines[0].length <= 90;
  for (const lines of chunks) if (short(lines)) { const key = letters(lines[0]); if (key.length > 3) heads.set(key, (heads.get(key) || 0) + 1); }
  const common = [...heads].filter(([, n]) => n >= 4).map(([key]) => key);
  const starts = new Map(); for (const [key, n] of heads) if (key.length > 6) starts.set(key.slice(0, 7), (starts.get(key.slice(0, 7)) || 0) + n);
  const near = (a, b) => { if (a === b) return true; if (Math.abs(a.length - b.length) > 2 || a.length < 8) return false; let miss = 0; for (let i = 0, j = 0; i < a.length && j < b.length; i++, j++) if (a[i] !== b[j]) { if (++miss > 2) return false; if (a.length > b.length && a[i + 1] === b[j]) i++; else if (b.length > a.length && a[i] === b[j + 1]) j++; } return true; };
  const out = [], used = new Set();
  let front = true;
  for (let i = 0; i < chunks.length; i++) {
    let lines = chunks[i];
    const line = lines[0], key = letters(line);
    if (lines.length <= 3 && STAMP.test(lines.join(' ')) && lines.join(' ').length < 260) continue;
    if (short(lines)) {
      if (/^\W*(?:\d{1,4}|[ivxlc]{1,7})\W*$/.test(line) && !/^[IVXLC]+\.?$/.test(line)) continue;                    // a page number alone
      const roman = /^[IVXLC]{1,7}\.?$/.test(line), next = chunks[i + 1];
      if (roman && next && next.length <= 2 && next.join(' ').length <= 90 && /\p{Lu}{3}/u.test(next[0]) && !/\d/.test(next[0])) { const name = next.join(' '); out.push({ head: `${line.replace(/\.$/, '')}. ${name}` }); used.add(letters(name)); i++; front = false; continue; }
      const label = /^(?:chapter|chap|book|part|section|lecture)\.? +[\dIVXLC]{1,7}\.?$/i.test(line);
      if (!label && capitalsOf(line) && key.length > 6 && starts.get(key.slice(0, 7)) >= 5) { if (used.has(key.slice(0, 7)) || !tidy(line)) continue; used.add(key.slice(0, 7)); out.push({ head: line.replace(/\.$/, '') }); continue; }
      const numbered = /^\W*\d{1,4}\b.{3,}$|^.{3,}\b\d{1,4}\W*$/.test(line), capitals = letters(line).length > 3 && (line.match(/\p{Lu}/gu) || []).length > (line.match(/\p{Ll}/gu) || []).length * 2;
            if (label && !(used.has(key) && heads.get(key) >= 4)) { used.add(key); const name = next && short(next) && next[0].length > 3 && !/\d\W*$/.test(next[0]) && !/^(?:chapter|chap|book|part|section)\b/i.test(next[0]) ? next[0] : ''; if (name) { used.add(letters(name)); i++; } out.push({ head: line.replace(/\.$/, '') + (name ? ': ' + name.replace(/\.$/, '') : '') }); front = false; continue; }
      if (key.length > 3 && common.some(head => near(head, key) || (head.length > 7 && key.includes(head) && key.length - head.length < 12))) { if (numbered || used.has(key) || !capitals || front || !tidy(line)) continue; used.add(key); out.push({ head: line }); continue; }
      if (numbered && capitals && !/^(?:chapter|book|part|section|canto|letter|lecture|appendix)\b/i.test(line)) continue;
      if (key.length < line.length * .45) continue;                                                                   // smudges and rules
    }
    const text = lines.join('\n').replace(/(\p{L})-\s*\n(?=\p{Ll})/gu, '$1').replace(/\s+/g, ' ').replace(/ +([;:,.!?])/g, '$1').replace(/([“‘(]) +/g, '$1').trim();
    if (text.length > 60 && letters(text).length < text.length * .55) continue;
    const before = out.at(-1);
    if (before?.text && text.length > 1 && !/[.!?:;"”’)\]*—]$/.test(before.text) && /^[\p{Ll}(,;]/u.test(text) && before.text.length > 60) { before.text = /\p{L}-$/u.test(before.text) ? before.text.slice(0, -1) + text : before.text + ' ' + text; continue; }
    if (text.length > 200) front = false;
    out.push({ text });
  }
  return out;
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
  const parts = about.ocr ? cleanScan(text) : text.split(/\n[ \t]*\n+/);
  for (const chunk of parts) {
    if (chunk.head) { push(); now = { t: chunk.head, b: [] }; words = 0; continue; }
    const lines = (chunk.text ?? chunk).split('\n').map(line => line.trim()).filter(Boolean);
    if (!lines.length) continue;
    const para = lines.join(' ').replace(/(\p{L})- (?=\p{Ll})/gu, about.ocr ? '$1' : '$1- ').replace(/\s+/g, ' ').replace(/_([^_]{1,200})_/g, '$1').trim();
    if (!para || (about.ocr && !/\p{L}{2}/u.test(para))) continue;
    if (lines.length <= 2 && para.length <= 90 && HEADING.test(para) && !(about.ocr && (para.match(/\p{Lu}/gu) || []).length < 3) && !(about.ocr && !tidy(para) && !/^\w+ [\dIVXLC]+\.?$/i.test(para))) { push(); now = { t: para.replace(/\.$/, ''), b: [] }; words = 0; continue; }
    const count = para.split(' ').length;
    if (words > 3200 && now.b.length) { const base = now.t.replace(/ \(\d+\)$/, ''), n = Number(/ \((\d+)\)$/.exec(now.t)?.[1] || 1) + 1; push(); now = { t: `${base} (${n})`, b: [] }; words = 0; }
    now.b.push(['p', para]); words += count;
  }
  push();
  // a scan's contents list reads as a run of tiny chapters: fold each into the one before
  if (about.ocr) for (let i = 1; i < chapters.length; i++) if (chapters[i].b.reduce((n, block) => n + block[1].split(' ').length, 0) < 90) { chapters[i - 1].b.push(['p', chapters[i].t], ...chapters[i].b); chapters.splice(i--, 1); }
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
export const fold = value => String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').toLowerCase();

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
// Our scans were mended (tools/site/clean-book.mjs): a block may now be the second half of an earlier one, ['x', into,
// offset]. A place, a bookmark or a highlight kept from before is led to where its words are now.
export function placeNow(chapter, b) {
  const block = chapter?.b[b]; if (!block || block[0] === 'p') return [b, 0];
  if (block[0] === 'x' && block[1] != null) return [block[1], block[2] || 0];
  const next = chapter.b.findIndex((other, i) => i > b && other[0] === 'p'); return [next < 0 ? b : next, 0];
}
export function markNow(chapter, item) {
  const [b, offset] = placeNow(chapter, item.b), text = chapter?.b[b]?.[1]; if (typeof text !== 'string') return item;
  let s = item.s + offset, e = item.e + offset; const bare = value => String(value || '').replace(/[^\p{L}\p{N}]+/gu, ''), words = bare(item.q);
  if (words && !bare(text.slice(s, e)).startsWith(words)) { // the spaces or quotation marks before it changed: find the words again
    const map = []; let flat = ''; for (let i = 0; i < text.length; i++) if (/[\p{L}\p{N}]/u.test(text[i])) { flat += text[i]; map.push(i); }
    const hits = []; for (let at = flat.indexOf(words); at >= 0; at = flat.indexOf(words, at + 1)) hits.push(at);
    if (hits.length) { const at = hits.sort((x, y) => Math.abs(map[x] - s) - Math.abs(map[y] - s))[0], long = item.e - item.s; s = map[at]; e = item.q.length < 300 ? map[at + words.length - 1] + 1 : s + long; if (/[.,;:!?”’)]/.test(text[e] || '') && /[.,;:!?"”'’)]$/.test(item.q)) e++; }
  }
  return b === item.b && s === item.s && e === item.e ? item : { ...item, b, s, e: Math.min(e, text.length) };
}
