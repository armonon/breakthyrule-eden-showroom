#!/usr/bin/env node
// The reading room's books (archive.html, Read and Today tabs; site/reading-room.mjs, site/reader.mjs).
// Reads the Knowledge Tree's full-text pages (knowledge/books/<book>/) and writes, under site/data/reading/:
//   index.json     every book: title, author, year, subject, chapter titles and lengths
//   <book>.json    the whole text as blocks, with the page numbers, the sparks in their places and the notes
//   daily.json     the passages the Today tab turns through, one a day, and the then-and-now cards
// The knowledge folder is wiped on every rebuild of the board, so these copies live in site/. Rerun after the board
// changes (tools/ship.sh does). Without the knowledge folder it leaves the last files alone.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { cleanBook } from './clean-book.mjs';
import { placePictures } from '../../site/reading-places.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = join(root, 'knowledge', 'books'), OUT = join(root, 'site', 'data', 'reading');
if (!existsSync(SRC)) { console.log('reading room: no knowledge/books here, keeping the last build'); process.exit(0); }

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };
const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, c) => c[0] === '#' ? String.fromCodePoint(c[1].toLowerCase() === 'x' ? parseInt(c.slice(2), 16) : parseInt(c.slice(1), 10)) : NAMED[c.toLowerCase()] ?? m);
// The scans break words at line ends ("per- sons"): join them again. Capitals and digits are left alone.
const text = html => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').replace(/([a-z]{2})- ([a-z]{2})/g, '$1$2').trim();
const one = (html, re) => { const m = re.exec(html); return m ? m[1] : ''; };
const bare = s => s.replace(/\s*\([^)]*\)/g, '').trim();
const words = s => s ? s.split(/\s+/).length : 0;

function chapter(html) {
  const body = one(html, /<article class="chaptertext">([\s\S]*?)<\/article>/);
  const blocks = [];
  for (const m of body.matchAll(/<aside class="mspark">[\s\S]*?<\/aside>|<h3>[\s\S]*?<\/h3>|<h4>[\s\S]*?<\/h4>|<ol>[\s\S]*?<\/ol>|<p>[\s\S]*?<\/p>/g)) {
    const part = m[0];
    if (part.startsWith('<aside')) {
      const title = text(one(part, /<summary>([\s\S]*?)<\/summary>/).replace(/<span class="ms-i"[^>]*>[\s\S]*?<\/span>/, ''));
      const said = text(one(part, /<\/summary>([\s\S]*?)<\/details>/));
      if (title && said) blocks.push(['s', title, said]);
    } else if (part.startsWith('<h3')) { const t = text(part); if (t) blocks.push(['h', t]); }
    else if (part.startsWith('<h4')) continue;
    else if (part.startsWith('<ol')) { const notes = [...part.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(n => text(n[1])).filter(Boolean); if (notes.length) blocks.push(['n', notes]); }
    else {
      const page = one(part, /<span class="pg"[^>]*data-p="([^"]+)"/), t = text(part);
      if (t) blocks.push(page ? ['p', t, page] : ['p', t]);
      else if (page) blocks.push(['g', page]);
    }
  }
  // A page mark that stood alone belongs to the paragraph after it.
  const out = [];
  let carry = '';
  for (const b of blocks) {
    if (b[0] === 'g') { carry = carry || b[1]; continue; }
    if (b[0] === 'p' && carry && !b[2]) b[2] = carry;
    if (b[0] === 'p') carry = '';
    out.push(b);
  }
  return out;
}

const thenNow = existsSync(join(root, 'knowledge', 'then-now.json')) ? JSON.parse(readFileSync(join(root, 'knowledge', 'then-now.json'), 'utf8')).cards || [] : [];
const VERDICT = { holds: 'Holds up', half: 'Half right', overturned: 'Overturned' };

const covers = existsSync(join(root, 'site', 'data', 'book-covers.json')) ? JSON.parse(readFileSync(join(root, 'site', 'data', 'book-covers.json'), 'utf8')) : {}; // real front boards (build-book-covers.py)
const shelf = new Map(), mended = [], index = [], pool = [], hash = createHash('sha256');
mkdirSync(OUT, { recursive: true });
// The books' own pictures: found by list-book-pictures.mjs, fetched by build-book-pictures.py, put in their places here.
const PICTURES = JSON.parse(readFileSync(join(root, 'tools/site/book-pictures.json'), 'utf8')); let pictures = 0, unplaced = 0;
const keep = new Set(['index.json', 'daily.json', 'plates.json']);
for (const slug of readdirSync(SRC).sort()) {
  const dir = join(SRC, slug);
  if (!existsSync(join(dir, 'index.html'))) continue;
  const home = readFileSync(join(dir, 'index.html'), 'utf8');
  const head = one(home, /<header class="ph book"[^>]*>([\s\S]*?)<\/header>/);
  const byline = text(one(head, /<p class="byline">([\s\S]*?)<\/p>/)).split(' · ');
  const titles = [...one(home, /<ol class="chapters">([\s\S]*?)<\/ol>/).matchAll(/<a href="(\d+)\.html">([\s\S]*?)<\/a>/g)].map(m => [Number(m[1]), text(m[2])]);
  if (!titles.length) continue;
  const book = {
    // Notes in brackets ("translated by…") stay on the cover page (credit); names on spines and cards go without.
    slug, title: bare(text(one(head, /<h1>([\s\S]*?)<\/h1>/))), author: bare(byline[0] || ''), credit: [text(one(head, /<h1>([\s\S]*?)<\/h1>/)).match(/\(([^)]*)\)/)?.[1], (byline[0] || '').match(/\(([^)]*)\)/)?.[1]].filter(Boolean).join('; '), year: byline[1] || '', kind: byline[2] || '',
    area: text(one(head, /<p class="eyebrow">([\s\S]*?)<\/p>/)), areaId: one(head, /areas\/([a-z0-9-]+)\//),
    hue: Number(one(home, /<header class="ph book" style="--h:(\d+)"/)) || 100,
    lede: text(one(head, /<p class="lede">([\s\S]*?)<\/p>/)), about: text(one(home, /<section id="about"><h2>[^<]*<\/h2><p>([\s\S]*?)<\/p>/)),
    scan: one(home, /archive\.org\/details\/([A-Za-z0-9_.-]+)"/), chapters: [], notes: []
  };
  const pageOf = new Map();
  for (const [n, title] of titles) {
    const file = join(dir, n + '.html');
    if (!existsSync(file)) continue;
    const blocks = chapter(readFileSync(file, 'utf8'));
    book.chapters.push({ t: title, b: blocks });
  }
  // the scan's running heads, cut sentences, captions and footnotes (clean-book.mjs); no block changes its number
  mended.push([slug, cleanBook(book, { cipher: slug === 'hulme-cryptography', plates: ['ditchfield-vanishing-england', 'earle-home-life-in-colonial-days', 'olcott-sun-lore-of-all-ages', 'stein-sand-buried-ruins-of-khotan'].includes(slug) })]);
  book.chapters.forEach((ch, at) => ch.b.forEach((b, i) => {
    const page = b[0] === 'p' ? b[2] : b[0] === 'x' ? b[3] : '', into = b[0] === 'x' ? b[1] ?? ch.b.findIndex((x, k) => k > i && x[0] === 'p') : i;
    if (page && into >= 0 && !pageOf.has(page)) pageOf.set(page, [at, into]);
  }));
  const place = (file, page) => { const c = titles.findIndex(t => t[0] === Number(file)); if (c < 0) return null; const hit = pageOf.get(page); return hit && hit[0] === c ? hit : [c, Math.max(0, book.chapters[c].b.findIndex(b => b[0] === 'p'))]; };
  // What the book claims, set beside the page that says it.
  for (const li of one(home, /<ol class="claims">([\s\S]*?)<\/ol>/).matchAll(/<li>([\s\S]*?)<\/li>/g)) {
    const cite = /<a class="cite" href="(\d+)\.html#p([^"]+)"/.exec(li[1]);
    const at = cite && place(cite[1], cite[2]);
    const whole = text(li[1]), title = text(one(li[1], /<b>([\s\S]*?)<\/b>/)) || whole.split(/(?<=[.!?]) /)[0];
    if (at && title) book.notes.push({ k: 'claim', c: at[0], b: at[1], t: title, x: whole.slice(title.length).trim() });
  }
  // Then and now: an old claim and what is known today.
  for (const card of thenNow.filter(c => c.book === slug)) {
    const page = /pp?\.\s*(\d+)/.exec(card.cite || '')?.[1], at = page && pageOf.get(page);
    book.notes.push({ k: 'now', c: at ? at[0] : -1, b: at ? at[1] : 0, t: card.claim, x: card.now, v: VERDICT[card.v] || '', src: card.src || '', cite: card.cite || '' });
  }
  const own = (PICTURES[slug] || []).filter(pic => !pic.no && existsSync(join(root, 'images/book-pictures', slug, pic.id + '.webp')));
  if (own.length) {
    const { pics, hide } = placePictures(book.chapters, own.map(pic => ({ ...pic, src: `/images/book-pictures/${slug}/${pic.id}.webp`, big: pic.turn ? '' : `${pic.src}/${Math.min(pic.w, 1600)},/0/default.jpg`, ...(pic.turn % 180 ? { w: pic.h, h: pic.w } : {}) })), slug !== 'hulme-cryptography'); // its ciphers only look like nonsense
    book.pics = pics.map(pic => { if (pic.big === pic.src) delete pic.big; return pic; }); book.picsHide = hide; pictures += pics.length; unplaced += own.length - pics.length;
  }
  shelf.set(slug, book); const shard = JSON.stringify(book);
  hash.update(shard);
  writeFileSync(join(OUT, slug + '.json'), shard);
  keep.add(slug + '.json');
  let sparks = 0;
  book.chapters.forEach((ch, c) => ch.b.forEach((b, i) => {
    if (b[0] !== 's') return;
    sparks++;
    const next = ch.b.slice(i + 1).findIndex(x => x[0] === 'p');
    if (next >= 0 && words(ch.b[i + 1 + next][1]) >= 45) pool.push({ s: slug, c, b: i + 1 + next, t: b[1], x: b[2] });
  }));
  index.push({ slug, title: book.title, author: book.author, year: book.year, kind: book.kind, area: book.area, areaId: book.areaId, hue: book.hue, lede: book.lede, scan: book.scan, cover: covers[slug]?.src, cloth: covers[slug]?.cloth, sparks,
    words: book.chapters.reduce((n, ch) => n + ch.b.reduce((m, b) => m + (b[0] === 'p' ? words(b[1]) : 0), 0), 0),
    chapters: book.chapters.map(ch => ch.t) });
}
for (const file of readdirSync(OUT)) if (file.endsWith('.json') && !keep.has(file)) rmSync(join(OUT, file));

// One passage a day: a fixed shuffle, so two days running rarely fall in the same book.
let seed = 20261223;
const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
const spread = [];
while (pool.length) {
  const last = spread.at(-1)?.s, at = pool.findIndex(p => p.s !== last);
  spread.push(pool.splice(at < 0 ? 0 : at, 1)[0]);
}
// rev names this build: the page asks for every other file with it, so a new build is never read from an old cache.
const daily = JSON.stringify(
{ epoch: '2026-12-01', pages: spread,
  now: thenNow.map(c => ({ s: c.book, title: c.title, author: c.author, year: c.year, claim: c.claim, now: c.now, v: VERDICT[c.v] || '', src: c.src || '', cite: c.cite || '' })) });
hash.update(daily);
if (existsSync(join(OUT, 'plates.json'))) {
  // a plate's paragraph may have become the second half of an earlier one, or a caption: point it at the text that is there
  const file = join(OUT, 'plates.json'), before = readFileSync(file, 'utf8'), all = JSON.parse(before);
  for (const plate of all.plates || all) { const b = shelf.get(plate.s)?.chapters[plate.c]?.b; if (!b || !b[plate.b] || b[plate.b][0] === 'p') continue; const next = b.findIndex((x, i) => i > plate.b && x[0] === 'p'); plate.b = b[plate.b][0] === 'x' && b[plate.b][1] != null ? b[plate.b][1] : next < 0 ? b.findLastIndex(x => x[0] === 'p') : next; }
  const after = JSON.stringify(all, null, before.includes('\n ') ? 1 : 0) + (before.endsWith('\n') ? '\n' : ''); if (JSON.stringify(JSON.parse(before)) !== JSON.stringify(all)) writeFileSync(file, after);
}
if (existsSync(join(OUT, 'plates.json'))) hash.update(readFileSync(join(OUT, 'plates.json')));
writeFileSync(join(OUT, 'daily.json'), daily);
console.log(`reading room: ${pictures} pictures in their places, ${unplaced} without one`);
writeFileSync(join(OUT, 'index.json'), JSON.stringify({ rev: hash.digest('hex').slice(0, 12), books: index }));
console.log(`reading room: ${index.length} books, ${index.reduce((n, b) => n + b.chapters.length, 0)} chapters, ${index.reduce((n, b) => n + b.words, 0)} words, ${spread.length} daily pages`);
if (process.argv.includes('--mended')) for (const [slug, t] of mended) console.log(slug.padEnd(48), Object.entries(t).map(([k, n]) => k + ' ' + n).join(', '));
