import {proof} from './orchard/proof.mjs'
import {edition} from './orchard/edition.mjs'
// The reading room's books, as written by tools/site/build-reading-room.mjs into site/data/reading/.
const BASE = '/site/data/reading/';
let indexRequest = null, dailyRequest = null, platesRequest = null;
const shards = new Map();
export const shelfJson = async file => { const response = await fetch('/site/data/shelves/' + file); if (!response.ok) throw new Error('unavailable'); return response.json(); };
const json = async (file, options) => {
 file=globalThis.koArchive?file.split("?")[0]:file
 if(file==='index.json'&&globalThis.llVolumes&&globalThis.koArchive){
  const extras=globalThis.llVolumes
  const raw=Uint8Array.from(atob(globalThis.koArchive[file]),x=>x.charCodeAt(0))
  const data=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
  data.books.push(...extras)
  return data
 }
 if(globalThis.koArchive&&globalThis.llShards?.[file]&&!globalThis.koArchive[file]){
  await new Promise((ok,fail)=>{
   const s=document.createElement('script')
   s.src=new URL(globalThis.llShards[file],location.href).href
   s.onload=ok;s.onerror=fail;document.head.append(s)
  })
 }
 if(globalThis.koArchive?.[file]){
  const raw=Uint8Array.from(atob(globalThis.koArchive[file]),x=>x.charCodeAt(0))
  return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
 }
 const base=globalThis.llVolumes&&/^ll-pg-\d+\.json/.test(file)?'/site/orchard/collection/':BASE
 const response = await fetch(base + file, options)
 if (!response.ok) throw new Error('unavailable')
 const data=await response.json()
 if(file==='index.json'&&globalThis.llVolumes)data.books.push(...globalThis.llVolumes)
 return data };
const rev = async () => (await library()).rev || '1';

export function library() { return indexRequest || (indexRequest = json('index.json', { cache: 'no-cache' }).catch(error => { indexRequest = null; throw error; })); }
export async function books() { return (await library()).books; }
export async function book(slug) {
  if (shards.has(slug)) return shards.get(slug);
  if (outside(slug)) { shards.set(slug, fetchOutside(slug).catch(error => { shards.delete(slug); throw error; })); return shards.get(slug); }
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('unknown book');
  shards.set(slug, rev().then(v => json(slug + '.json?v=' + v)).then(edition).then(proof).catch(error => { shards.delete(slug); throw error; }));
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
    if (url === null) { await new Promise(done => setTimeout(done, 1200)); continue; }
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
  // opened from a shared link, the book's name is not known yet: the Archive has it
  const naming = about.title ? null : fetch(`https://archive.org/metadata/${encodeURIComponent(id)}/metadata`, { signal: AbortSignal.timeout?.(8000) }).then(response => response.json()).then(({ result = {} }) => ({ title: [result.title].flat()[0], author: [result.creator].flat().filter(Boolean).slice(0, 2).join(', ') })).catch(() => null);
  const text = await textOf([`https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(id)}_djvu.txt`, '/api/book-text?ia=' + encodeURIComponent(id), null, '/api/book-text?ia=' + encodeURIComponent(id)]);  // the Archive can take a while to wake an old book, so it is asked twice
  const known = await naming; if (known?.title) hint(slug, known);
  return bookFromText(slug, text, { ...about, ...(known?.title ? known : {}), credit: 'Internet Archive', scan: id, source: 'https://archive.org/details/' + id, ocr: true });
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
// ---------- a Project Gutenberg text: its chapters by their real names, its verse as verse ----------
const NUMBER = '(?:[\\dIVXLC]+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:the )?(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|last))';
const COUNTED = new RegExp('^(?:chapter|chap\\.|book|part|canto|act|scene|letter|section|volume|vol\\.|lecture|stave|fable|tale|adventure|number|no\\.) *' + NUMBER + '\\b', 'i'), BARE = new RegExp('^(?:chapter|chap\\.|book|part|canto|act|scene|letter|section|volume|vol\\.|lecture|stave|fable|tale|adventure) *' + NUMBER + '[.:]?$|^(?:[IVXLC]{1,7}|\\d{1,3})\\.?$', 'i');
const NUMBERED = new RegExp('^((?:chapter|book|part|canto|act|scene|letter|section|volume|lecture|stave) (?:[IVXLC]+|\\d+)) (?=[\\p{Lu}“])', 'iu');
const ROOF = /^(?:book|part|volume|vol\.|act)\b/i, keyOf = text => text.toLowerCase().normalize('NFKD').replace(/[^a-z\d]+/g, '');
const dress = text => text.replace(/\s*--+\s*/g, '—').replace(/(^|[\s(\[—‘'])"/g, '$1“').replace(/"/g, '”').replace(/(\p{L})'(?=\p{L})/gu, '$1’').replace(/_([^_]{1,300})_/g, '$1').replace(/(^|\s)=([^=]{1,200})=(?=[\s.,;:]|$)/g, '$1$2').replace(/(?<=[\p{L}.,;:!?”’)])\[(\d{1,3})\]/gu, (all, n) => n.replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])).replace(/\s+/g, ' ').trim();
function gutenbergChapters(text) {
  const parts = []; let lines = [], gap = 9;
  for (const line of [...text.split('\n'), '']) { if (line.trim()) { lines.push(line); continue; } if (lines.length) { parts.push({ lines, gap, text: lines.map(l => l.trim()).join(' ').replace(/\s+/g, ' ').replace(/^(?:[—–-]+|\[) ?([IVXLC]+|\d{1,3}) ?(?:[—–-]+|\])$/, '$1') }); lines = []; gap = 0; } gap++; }
  // the printed list of contents gives the chapters' names; the reader has its own list, so it is left out of the text
  const names = new Map(), opens = parts.findIndex(part => /^(?:table of )?contents\b.{0,30}$/i.test(part.lines[0].trim()) && part.text.length < 9000);
  let body = 0;
  if (opens >= 0) {
    let i = opens; const take = list => { for (const line of list) { const name = line.trim().replace(/(?:[\s.]{3,}|\s{2,})[\dxvil]{1,5}$/i, ''), key = keyOf(name); if (key.length > 2 || BARE.test(name)) names.set(key, name.replace(/\s+/g, ' ')); } };
    take(parts[i].lines.slice(1)); i++;
    for (; i < parts.length; i++) { const { lines: list, text: whole } = parts[i], prose = list.length > 1 ? list.filter(line => line.trim().length > 62).length > list.length * .5 : whole.length > 110; if (prose || list.length <= 3 && (names.has(keyOf(whole)) || names.has(keyOf(list[0])))) break; if (i > opens + 1 && parts[i].gap > 3 && COUNTED.test(whole) && names.size > 3) break; take(list); }
    if (names.size > 1) body = i; else names.clear();
  }
  const listed = names.size > 3, chapters = [], plain = name => name.replace(/\s*\[(?:Illustration|Footnote)[^\]]*\]?/gi, '').replace(/\s*[.:]$/, '').trim();
  let now = { t: 'Opening pages', b: [] }, words = 0; const romans = [...names.values()].some(name => /^II\.? /.test(name));
  const open = title => {
    title = dress(plain(title)); if (!/[\[]/.test(title)) title = title.replace(/\.?\]/g, '');
    title = title.replace(NUMBERED, '$1. '); if (romans) title = title.replace(/^([IVXLC]{1,7}) (?=\p{Lu})/u, '$1. '); words = 0;
    if (now.head && !now.b.length) { if (ROOF.test(now.t) && !ROOF.test(title)) now = { t: now.t + ' · ' + title, b: [], head: true }; else now = { t: title, b: [['h', now.t]], head: true }; return; }
    if (now.b.length) chapters.push(now); now = { t: title, b: [], head: true };
  };
  for (let i = 0; i < parts.length; i++) {
    if (opens >= 0 && i >= opens && i < body) continue;
    const { lines: list, gap: before, text: whole } = parts[i], next = parts[i + 1], key = keyOf(whole);
    if (/^\[Illustration[^\]]*\]$/i.test(whole) || /^\[Illustration:?\s*\] *\P{Ll}{3,120}$/u.test(whole.replace(/^\[illustration/i, "[Illustration")) && whole.length < 160) { const said = whole.replace(/^\[Illustration:?\s*|\]\s*/gi, '').trim(); if (said && now.head) now.b.push(['c', dress(said)]); continue; }
    if (/^[\s*·•.—-]+$/.test(whole)) { if (now.b.length) now.b.push(['h', '❦']); continue; }
    const short = list.length <= 4 && whole.length <= 170, firstKey = keyOf(list[0]);
    if (short && (before > 1 || BARE.test(whole) && COUNTED.test(whole)) && (names.has(key) || COUNTED.test(whole) && !/[,;]$/.test(whole) && (whole.length < 90 || list[0].trim().length < 40) || HEADING.test(whole) && whole.length <= 90 && !(listed && /^[IVXLC\d]+\.?$/i.test(whole)))) {
      let title = names.has(key) ? names.get(key) : whole, after = next && next.lines.length <= 3 && next.text.length <= 110 ? next.text : '';
      if (after && (names.has(key + keyOf(after)) || BARE.test(whole) && !COUNTED.test(after) && !BARE.test(after) && !/^["“‘'\[(]/.test(after) && !/[,;?!]$/.test(after) && (!/\.$/.test(after) || after === after.toUpperCase()) && parts[i + 2]?.text.length > 60)) { title = whole.replace(/[.:]$/, '') + '. ' + after; i++; }
      open(title); continue;
    }
    // a chapter known from the contents by its name alone, or a line of capitals standing well clear of the text
    if (short && before > 2 && !/[,;]$/.test(whole) && whole.length < 80 && (names.has(firstKey) && firstKey.length > 5 || whole === whole.toUpperCase() && /\p{Lu}{3}/u.test(whole) && now.b.length > 3)) { open(whole); continue; }
    // verse: lines that end early and begin like lines, set in from the margin or not
    const capital = list.filter(line => /^\s*["“‘'(\[_—]*\p{Lu}/u.test(line)).length, inset = list.every(line => /^\s{2,}\S/.test(line)), widest = Math.max(...list.slice(0, -1).map(line => line.trim().length));
    if (list.length > 1 && widest < 64 && (inset ? capital > list.length * .5 : capital > list.length * (/^[\p{Lu} .’']{3,30}\.?$/u.test(list[0].trim()) ? .5 : .8) && (list.length > 2 || widest < 50))) { for (const [k, line] of list.entries()) { now.b.push(['p', dress(line).replace(/^_|_$|(?<=[(\s“‘])_|_(?=[).,;:!?”’\s])/g, ''), '', 'v', ...(k ? [] : [1])]); words += line.trim().split(/\s+/).length; } continue; }
    const count = whole.split(' ').length;
    if (words > (now.head ? 14000 : 3200) && now.b.length) { const base = now.t.replace(/ \(\d+\)$/, ''), n = Number(/ \((\d+)\)$/.exec(now.t)?.[1] || 1) + 1, head = now.head; chapters.push(now); now = { t: `${base} (${n})`, b: [], head }; words = 0; }
    now.b.push(['p', dress(whole)]); words += count;
  }
  if (now.b.length) chapters.push(now);
  // a heading with next to nothing under it (a title page, a list of plates) goes in front of what follows
  const size = chapter => chapter.b.reduce((n, block) => n + block[1].split(' ').length, 0);
  for (let i = chapters.length - 2; i >= 0; i--) if (size(chapters[i]) < 25 && !(chapters[i].head && COUNTED.test(chapters[i].t))) { const [thin] = chapters.splice(i, 1); chapters[i].b.unshift(...(thin.head ? [['h', thin.t]] : []), ...thin.b); }
  for (const chapter of chapters) { delete chapter.head; if (!chapter.b.some(block => block[0] === 'p')) chapter.b.push(['p', chapter.t]); }
  return chapters;
}

// a scan's straight quotation marks, often adrift between two spaces, opened and closed in turn
const curl = text => {
  let open = false;
  return text.replace(/ ?["“”] ?/g, (all, at) => {
    const before = at ? text[at - 1] : '', after = text[at + all.length] || '', left = all[0] === ' ', right = all.at(-1) === ' ' && all.length > 1;
    const opens = !before || (left && !right) || /[(\[—-]/.test(before) && !left ? true : right && !left || !after ? false : !open;
    open = opens; return opens ? (before && (left || right) && !/[(\[—-]/.test(before) ? ' ' : '') + '“' : '”' + (after && (left || right) && !/[,.;:!?)\]]/.test(after) ? ' ' : '');
  }).replace(/(\p{L}) ?' ?s\b/gu, '$1’s').replace(/(\p{L})'(?=\p{L})/gu, '$1’');
};
// what scanners make of the commonest English words; none of the left-hand forms is a word
const SLIPS = { tlie: 'the', tbe: 'the', tiie: 'the', thc: 'the', tlic: 'the', tlien: 'then', tliey: 'they', tliis: 'this', tbis: 'this', tliat: 'that', tbat: 'that', tliere: 'there', tlieir: 'their', tbeir: 'their', tlian: 'than', tbey: 'they', wbich: 'which', whicli: 'which', wliich: 'which', wlien: 'when', wben: 'when', wlio: 'who', wbo: 'who', witli: 'with', witb: 'with', liis: 'his', liim: 'him', liave: 'have', bave: 'have', aud: 'and', arid: 'arid', sucli: 'such', mucli: 'much', eacli: 'each', otlier: 'other', otber: 'other', notliing: 'nothing', witliout: 'without', altliough: 'although', tlirough: 'through', tbrough: 'through', onlv: 'only', verv: 'very', manv: 'many', anv: 'any' };
delete SLIPS.arid;
const SLIP = new RegExp('\\b(?:' + Object.keys(SLIPS).join('|') + ')\\b', 'gi');
// (a capital H or U inside a small-letter word is "li": civiHsation, estabUshed)
const unslip = text => text.replace(/(?<![\p{L}])\p{Ll}+[HU]\p{Ll}+(?!\p{L})/gu, word => word.replace(/[HU]/, 'li')).replace(SLIP, word => { const right = SLIPS[word.toLowerCase()]; return word === word.toUpperCase() ? right.toUpperCase() : /^\p{Lu}/u.test(word) ? right[0].toUpperCase() + right.slice(1) : right; });
// two readings of one heading: up to one letter in six read differently
function sameHead(a, b) {
  if (a === b) return true;
  const most = Math.floor(Math.min(a.length, b.length) / 6); if (a.length < 9 || b.length < 9 || Math.abs(a.length - b.length) > most) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])); row = next; }
  return row[b.length] <= most;
}

// A page of a scan ends in the middle of a sentence, and its footnotes, a caption or the next page's heading come before
// the rest of it. The halves are put together; a note follows its paragraph; a caption keeps its place after it.
const NOTE = /^(?:[*†‡§■^•'’]|\(?\d{1,2}\)?[ .)]) ?\S/u, ENDED = /[.!?:;”’)\]*—]\W*$/u;
const pageHead = text => { if (text.length > 70 || /^(?:chapter|chap|book|part|section|lecture|vol|letter|canto|act)\b/i.test(text)) return false; const bare = text.replace(/^[\divxlc]{1,6}\s+|\s+[\dioljsS]{1,4}$/g, ''); return bare !== text && /\d|^[ivxlc]+ | [iol\d]{2,4}$/.test(text) && capitalsOf(bare); };
function mendPages(chapter) {
  const from = chapter.b.filter(block => !pageHead(block[1])), out = [];
  for (const block of from) {
    const text = block[1];
    if (/^\p{Ll}\p{L}*[ ,;.’-]/u.test(text) || /^\p{Ll}+$/u.test(text)) {
      let k = out.length - 1; const least = Math.max(0, k - 4);
      while (k >= least && (ENDED.test(out[k][1]) || out[k][1].length < 45)) { const [kind, said] = out[k]; if (kind !== 'f' && kind !== 'c' && !NOTE.test(said) && said.length > 110) { k = -1; break; } k--; }
      if (k >= least && k >= 0) {
        const half = out[k][1]; out[k][1] = /\p{L}[-*]$/u.test(half) ? half.slice(0, -1) + text : half + ' ' + text;
        for (let i = k + 1; i < out.length; i++) if (out[i][0] === 'p') out[i][0] = NOTE.test(out[i][1]) ? 'f' : out[i][1].length <= 110 ? 'c' : 'p';
        continue;
      }
    }
    out.push(block);
  }
  chapter.b = out;
}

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
  if (!about.ocr) chapters.push(...gutenbergChapters(text));
  const parts = about.ocr ? cleanScan(text) : [], seen = [], english = about.ocr && (text.slice(0, 200000).match(/\bthe\b/gi) || []).length > Math.min(text.length, 200000) / 400;
  const LABEL = /^(?:chapter|chap|book|part|section|lecture|volume|vol|letter|canto|act)\b\.? *[\dIVXLC]{1,7}\b/i;
  // a scan prints its chapter's name at the head of every page: only the first counts
  let label = '', cut = false;
  const fresh = name => {
    if (about.ocr && /(?:^|\s)CHAP\.?$/.test(name)) return false; // "72 FISHING CHAP.": the head of a page
    const tag = LABEL.exec(name)?.[0].toLowerCase().replace(/\W+/g, '') || '', rest = letters(tag ? name.slice(LABEL.exec(name)[0].length) : name.replace(/[\s.]+[\divxlcj]{1,6}\W*$/i, ''));
    if (tag ? tag === label && (!rest || seen.some(one => sameHead(one, rest))) : seen.some(one => sameHead(one, rest))) return false;
    if (tag) label = tag; if (rest) seen.push(rest); return true;
  };
  const named = name => name.replace(/[\s.]+(?:\d{1,4}|[ivxlcj]{1,6})\W*$/, '').replace(/[.,;:]$/, '').trim() || name;
  for (const chunk of parts) {
    if (chunk.head) { if (!fresh(chunk.head)) { cut = true; continue; } push(); now = { t: named(chunk.head), b: [] }; words = 0; continue; }
    const lines = (chunk.text ?? chunk).split('\n').map(line => line.trim()).filter(Boolean);
    if (!lines.length) continue;
    let para = lines.join(' ').replace(/(\p{L})- (?=\p{Ll})/gu, about.ocr ? '$1' : '$1- ').replace(/\s+/g, ' ').replace(/_([^_]{1,200})_/g, '$1').trim();
    if (!para || (about.ocr && !/\p{L}{2}/u.test(para))) continue;
    if (lines.length <= 2 && para.length <= 90 && HEADING.test(para) && !(about.ocr && /^(?:book|part|act|scene|letter|section|volume|notes?|canto|lecture|chapter)\b/i.test(para) && !LABEL.test(para) && !capitalsOf(para) && para.length > 8) && !(about.ocr && / (?:of|the|and|an?|in|to|for|by|reads?|provides?)$/.test(para)) && !(about.ocr && (para.match(/\p{Lu}/gu) || []).length < 3) && !(about.ocr && !tidy(para) && !/^\w+ [\dIVXLC]+\.?$/i.test(para))) { if (!fresh(para)) { cut = true; continue; } push(); now = { t: named(para), b: [] }; words = 0; continue; }
    if (about.ocr) para = curl(english ? unslip(para) : para);
    const last = now.b.at(-1);
    if (cut && last && last[1].length > 60 && !/[.!?:;”’)\]*—]$/.test(last[1]) && /^[\p{Ll}(,;]/u.test(para)) { last[1] = /\p{L}-$/u.test(last[1]) ? last[1].slice(0, -1) + para : last[1] + ' ' + para; cut = false; continue; }
    cut = false;
    const count = para.split(' ').length;
    const most = now.t.startsWith('Opening pages') ? 3200 : 12000;
    if (words > most && now.b.length && (words > most * 1.3 || /[.!?]\W*$/.test(now.b.at(-1)[1]) && !/^\p{Ll}/u.test(para))) { const base = now.t.replace(/ \(\d+\)$/, ''), n = Number(/ \((\d+)\)$/.exec(now.t)?.[1] || 1) + 1; push(); now = { t: `${base} (${n})`, b: [] }; words = 0; }
    now.b.push(['p', para]); words += count;
  }
  push();
  // a scan's contents list reads as a run of tiny chapters: fold each into the one before
  if (about.ocr) for (let i = 1; i < chapters.length; i++) if (chapters[i].b.reduce((n, block) => n + block[1].split(' ').length, 0) < 90) { chapters[i - 1].b.push(['p', chapters[i].t], ...chapters[i].b); chapters.splice(i--, 1); }
  if (about.ocr) { for (const chapter of chapters) {
      mendPages(chapter);
      // the chapter's name, left as its first line
      const first = chapter.b[0]; if (/^(?:chapter|book|part|section|lecture|letter) *[\dIVXLC]+$/i.test(chapter.t) && chapter.b.length > 1 && first[1].length < 100 && capitalsOf(first[1]) && !/\d$/.test(first[1])) { chapter.t += ': ' + first[1].replace(/\.$/, ''); chapter.b.shift(); }
      for (const block of chapter.b) if (block[0] === 'p' && block[1].length < 400 && /^(?:[*†‡■•^'’‘]|\d{1,2}) ?\p{Lu}/u.test(block[1]) && /\bp{1,2}\. ?\d|\bibid\b|\bop\. cit|\bvol\. [ivx\d]/i.test(block[1])) block[0] = 'f';
    } for (let i = chapters.length - 1; i >= 0; i--) if (!chapters[i].b.length) chapters.splice(i, 1); }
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
// A paragraph anywhere in the book, never the one you are on.
export function anyPage(data, now = null) {
  const spots = [];
  data.chapters.forEach((chapter, c) => chapter.b.forEach((block, b) => { if (block[0] === 'p' && block[1].length > 80 && !(now && now.c === c && now.b === b)) spots.push({ c, b }); }));
  return spots[Math.floor(Math.random() * spots.length)] || { c: 0, b: 0 };
}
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
