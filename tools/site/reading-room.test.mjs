// node --test tools/site/reading-room.test.mjs
// The reading room's data and the parts of it that run without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registerHooks } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), dir = join(root, 'site', 'data', 'reading');
const read = file => JSON.parse(readFileSync(join(dir, file), 'utf8'));
const index = read('index.json');

test('every book in the index has its text, and the index describes it truly', () => {
  assert.ok(index.books.length >= 20 && /^[a-f0-9]{12}$/.test(index.rev));
  for (const entry of index.books) {
    const book = read(entry.slug + '.json');
    assert.equal(book.title, entry.title);
    assert.deepEqual(book.chapters.map(chapter => chapter.t), entry.chapters);
    assert.ok(entry.hue >= 0 && entry.hue <= 360 && entry.author && entry.lede && entry.words > 5000, entry.slug);
    assert.ok(!/[()]/.test(entry.author), 'bracketed notes stay off the spine: ' + entry.author);
    for (const chapter of book.chapters) {
      assert.ok(chapter.b.some(block => block[0] === 'p'), entry.slug + ': a chapter without text');
      for (const block of chapter.b) {
        assert.ok(['p', 'h', 's', 'n', 'c', 'f', 'x'].includes(block[0]));
        if (block[0] === 'x' && block[1] != null) assert.ok(chapter.b[block[1]][0] === 'p' && block[2] < chapter.b[block[1]][1].length, entry.slug + ': the rest of a paragraph is where it says');
        if (block[0] === 'p') assert.ok(typeof block[1] === 'string' && block[1], 'text');
      }
    }
    for (const note of book.notes) {
      assert.ok(['claim', 'now'].includes(note.k) && note.t);
      if (note.c >= 0) assert.equal(book.chapters[note.c].b[note.b][0], 'p', 'a note sits on a paragraph');
    }
  }
  const files = readdirSync(dir).filter(file => file.endsWith('.json') && !['index.json', 'daily.json', 'plates.json'].includes(file));
  assert.equal(files.length, index.books.length, 'no stray book files');
});

test('the daily pages point at real paragraphs and no two days running share a book', () => {
  const daily = read('daily.json');
  assert.ok(daily.pages.length >= 100 && /^\d{4}-\d\d-\d\d$/.test(daily.epoch));
  const books = new Map();
  daily.pages.forEach((page, i) => {
    if (!books.has(page.s)) books.set(page.s, read(page.s + '.json'));
    const block = books.get(page.s).chapters[page.c].b[page.b];
    assert.equal(block[0], 'p');
    assert.ok(block[1].split(/\s+/).length >= 45 && page.t && page.x);
    if (i && i < daily.pages.length - 3) assert.notEqual(page.s, daily.pages[i - 1].s);
  });
  for (const card of daily.now) assert.ok(card.claim && card.now && ['Holds up', 'Half right', 'Overturned'].includes(card.v));
});

test('search finds words and exact phrases, with the place of the first match', async () => {
  const { searchBook, snippet, pageAt, readingTime } = await import('../../site/reading-data.mjs');
  const book = read('hulme-cryptography.json');
  const hits = searchBook(book, 'cipher');
  assert.ok(hits.length > 20);
  const text = book.chapters[hits[0].c].b[hits[0].b][1];
  assert.equal(text.slice(hits[0].at, hits[0].at + hits[0].length).toLowerCase(), 'cipher');
  const cut = snippet(text, hits[0].at, hits[0].length, 100);
  assert.equal(cut.hit.toLowerCase(), 'cipher');
  assert.ok((cut.before + cut.hit + cut.after).length < 260);
  assert.ok(searchBook(book, '"secret writing"').length > 0);
  assert.ok(searchBook(book, 'cipher').length >= searchBook(book, 'cipher Caesar').length);
  assert.equal(searchBook(book, 'zzzqqq').length, 0);
  assert.equal(searchBook(book, 'a').length, 0, 'one letter is not a search');
  assert.equal(pageAt(book.chapters[0], 3), '12');
  assert.match(readingTime(28000), /^2 h$|^2\.\d h$/);
});

test('a shared note survives the trip through a Forum post', async () => {
  globalThis.location = { origin: 'https://breakthyrule.com' };
  const { composeNote, parseNote, passageLink } = await import('../../site/reading-notes.mjs');
  const input = { slug: 'hulme-cryptography', c: 0, b: 12, quote: 'the conveying in a "secret" manner', note: 'Plainly put.\nSecond line.', title: 'Cryptography', chapter: 'ch. 1', page: '12' };
  const body = composeNote(input);
  assert.ok(body.includes(passageLink('hulme-cryptography', 0, 12)) && body.length < 2000);
  const back = parseNote({ id: 'x', body, name: 'Ada', createdAt: '2026-12-23T10:00:00.000Z', comments: 3 });
  assert.deepEqual([back.slug, back.c, back.b, back.text, back.name, back.replies], ['hulme-cryptography', 0, 12, 'Plainly put.\nSecond line.', 'Ada', 3]);
  assert.ok(back.quote.startsWith('the conveying'));
  assert.equal(parseNote({ body: 'An ordinary post about a jacket.' }), null);
  assert.equal(parseNote({ body: 'https://breakthyrule.com/archive#read/../../etc/1/b2' }), null, 'only book addresses');
  assert.ok(composeNote({ ...input, quote: 'word '.repeat(200) }).length < 600, 'a long quote is cut');
});

test('every plate has its pictures in the repo, a caption, and a real place in its book', () => {
  const plates = read('plates.json').plates, slugs = new Set(index.books.map(entry => entry.slug));
  assert.ok(plates.length >= 40);
  for (const plate of plates) {
    assert.ok(slugs.has(plate.s) && plate.cap && plate.w > 0 && plate.h > 0 && /^https:\/\/archive\.org\/details\//.test(plate.src));
    for (const file of [plate.thumb, plate.full]) assert.ok(existsSync(join(root, file)), file);
    if (plate.c != null) assert.equal(read(plate.s + '.json').chapters[plate.c].b[plate.b][0], 'p');
  }
});

test('a book from outside: plain text becomes chapters, and the text proxy only asks for known files', async () => {
  const { bookFromText, outside } = await import('../../site/reading-data.mjs');
  const { sources, createBookText } = await import('../../netlify/functions/book-text.mjs');
  const body = 'Title: A Test\nAuthor: Some One\n\n*** START OF THE PROJECT GUTENBERG EBOOK A TEST ***\n\nCHAPTER I\n\nIt was a dark\nand stormy night; the rain\nfell in torrents.\n\nA second paragraph.\n\nCHAPTER II\n\nThe end came.\n\n*** END OF THE PROJECT GUTENBERG EBOOK A TEST ***\nlicence text';
  const book = bookFromText('pg-12', body, {});
  assert.equal(book.title, 'A Test'); assert.equal(book.author, 'Some One');
  assert.deepEqual(book.chapters.map(chapter => chapter.t), ['CHAPTER I', 'CHAPTER II']);
  assert.equal(book.chapters[0].b[0][1], 'It was a dark and stormy night; the rain fell in torrents.');
  assert.ok(!JSON.stringify(book).includes('licence text'));
  const long = bookFromText('ia-some_scan.1', Array.from({ length: 400 }, (_, i) => `Paragraph ${i} ` + 'word '.repeat(40)).join('\n\n'), { ocr: true });
  assert.ok(long.chapters.length > 3 && long.chapters[0].t === 'Part 1');
  assert.ok(outside('pg-12') && outside('ia-some_scan.1') && !outside('hulme-cryptography') && !outside('ia-../x'));
  assert.equal(sources(new URLSearchParams('pg=12'))[0], 'https://www.gutenberg.org/cache/epub/12/pg12.txt');
  assert.equal(sources(new URLSearchParams('ia=a/../b')), null);
  assert.equal(sources(new URLSearchParams('url=https://example.com')), null);
  const asked = [];
  const handler = createBookText(async url => { asked.push(url); return new Response('hello text', { headers: { 'content-type': 'text/plain; charset=utf-8' } }); });
  const answer = await handler(new Request('https://breakthyrule.com/api/book-text?pg=12'));
  assert.equal(answer.status, 200); assert.equal(await answer.text(), 'hello text'); assert.deepEqual(asked, ['https://www.gutenberg.org/cache/epub/12/pg12.txt']);
  assert.equal((await handler(new Request('https://breakthyrule.com/api/book-text?pg=x'))).status, 400);
});

// The page's modules import each other by site address; here that is the checkout. A few browser names stand in.
registerHooks({ resolve: (name, context, next) => next(name.startsWith('/site/') ? new URL('../..' + name.split('?')[0], import.meta.url).href : name, context) });
globalThis.addEventListener ||= () => {}; globalThis.document ||= { addEventListener() {}, dispatchEvent() {} }; globalThis.window ||= globalThis;

test('a scan is cleaned: running heads and page numbers go, broken paragraphs join, chapters get their names', async () => {
  const { bookFromText } = await import('../../site/reading-data.mjs');
  const body = n => Array.from({ length: 30 }, (_, i) => `Sentence ${i} of part ${n} speaks of the old stones and who raised them.`).join(' ');
  const page = (n, text) => `THE OLD STONES ${n}\n\n\n${text}\n\n\n${n}\n\n\n`;
  const raw = `Digitized by Google\n\nCHAPTER I\n\nTHE FIRST STONES\n\n${body(1)}\n\n` + page(2, `They stood in a ring and nobody living could say what the great cir-\ncle was for, though many`) + page(3, `had guessed at it.\n\n${body(2)}`) + `CHAPTER II\n\nTHE LAST STONES\n\n${body(3)}\n\n` + page(4, body(4)) + page(5, body(5)) + page(6, body(6));
  const book = bookFromText('ia-x', raw, { title: 'x', ocr: true }), text = book.chapters.flatMap(chapter => chapter.b.map(block => block[1])).join('\n');
  assert.deepEqual(book.chapters.map(chapter => chapter.t).filter(name => /^CHAPTER/.test(name)).map(name => name.replace(/ \(\d+\)$/, '')).filter((name, i, all) => all.indexOf(name) === i), ['CHAPTER I: THE FIRST STONES', 'CHAPTER II: THE LAST STONES']);
  assert.match(text, /great circle was for, though many had guessed at it\./);
  assert.doesNotMatch(text, /Google|THE OLD STONES|^\d+$/m);
});

test('the shelves: every subject has one, and each row is a book that can be opened', () => {
  const read = file => JSON.parse(readFileSync(new URL('../../site/data/' + file, import.meta.url), 'utf8'));
  const index = read('shelves/index.json'), topics = read('topics.json');
  for (const topic of topics.topics) assert.ok(index.topics[topic.id] >= 20, topic.id);
  const all = new Set();
  for (const id of Object.keys(index.topics)) {
    const rows = read(`shelves/${id}.json`);
    assert.equal(rows.length, index.topics[id]);
    for (const [book, title, author, year] of rows) { all.add(book); assert.match(book, /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/); assert.ok(title && typeof author === 'string' && year <= 1930, book); }
  }
  assert.equal(all.size, index.books);
});

test('two devices: the newer place wins, both sides are kept, and what was taken out stays out', async () => {
  const { merge } = await import('../../site/reading-store.mjs');
  const star = (key, at) => ({ key, title: key, at });
  const a = { v: 1, books: { one: { c: 2, at: 20, done: [0, 1] } }, stars: [star('x', 5), star('y', 6)], scans: { s: { p: 9, n: 100, at: 9 } }, gone: { 's:z': 50 } };
  const b = { v: 1, books: { one: { c: 1, at: 10, done: [0, 4] } }, stars: [star('z', 40), star('y', 6), star('w', 7)], scans: { s: { p: 30, n: 100, at: 12 } } };
  for (const both of [merge(a, b), merge(b, a)]) {
    assert.equal(both.books.one.c, 2); assert.deepEqual([...both.books.one.done].sort(), [0, 1, 4]);
    assert.deepEqual(both.stars.map(item => item.key).sort(), ['w', 'x', 'y']); assert.equal(both.scans.s.p, 30);
  }
  assert.deepEqual(merge(merge(a, b), b), merge(a, b));
});

test('the record leaves the browser locked, and only its own code opens it', async () => {
  const { seal, open, clean, pretty } = await import('../../site/reading-sync.mjs');
  const code = clean('7k2mq-0rxwb-9d4tn-hj5vc'), record = { v: 1, books: {}, name: 'secret name' };
  assert.equal(pretty(code), '7K2MQ-0RXWB-9D4TN-HJ5VC'); assert.equal(clean('too short'), '');
  const sent = await seal(code, record);
  assert.doesNotMatch(Buffer.from(sent, 'base64').toString('latin1'), /secret/);
  assert.deepEqual(await open(code, sent), record);
  await assert.rejects(open(clean('7K2MQ-0RXWB-9D4TN-HJ5VD'), sent));
});

test('the sync store: a conflict is refused, other sites cannot write, a code can be deleted', async () => {
  const { createReadingSync } = await import('../../server/reading/sync.mjs');
  const kept = new Map(); let n = 0;
  const store = { get: async key => kept.get(key) || null, set: async (key, value, o = {}) => { const had = kept.get(key); if ((o.ifNew && had) || (o.ifMatch && had?.etag !== o.ifMatch)) return false; kept.set(key, { value, etag: 'e' + ++n }); return true; }, delete: async key => { kept.delete(key); }, update: async (key, change) => { const next = change(kept.get(key)?.value); if (next !== undefined) kept.set(key, { value: next, etag: 'e' + ++n }); return next; } };
  const handle = createReadingSync({ store }), url = 'https://breakthyrule.com/api/reading?at=' + 'a'.repeat(64);
  const put = (body, origin = 'https://breakthyrule.com') => handle(new Request(url, { method: 'PUT', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), '1.2.3.4');
  assert.equal((await handle(new Request(url), '1.2.3.4')).status, 404);
  assert.equal((await put({ data: 'QUJD'.repeat(8) }, 'https://elsewhere.example')).status, 403);
  const first = await put({ data: 'QUJD'.repeat(8) }); assert.equal(first.status, 200);
  const { etag } = await first.json();
  assert.equal((await put({ data: 'QUJE'.repeat(8) })).status, 409); assert.equal((await put({ data: 'QUJE'.repeat(8), etag })).status, 200);
  assert.equal((await (await handle(new Request(url), '1.2.3.4')).json()).data, 'QUJE'.repeat(8));
  assert.equal((await handle(new Request(url, { method: 'DELETE', headers: { origin: 'https://breakthyrule.com' } }), '1.2.3.4')).status, 200);
  assert.equal((await handle(new Request(url), '1.2.3.4')).status, 404);
});

test('the page proxy asks one place only, for a known kind of page', async () => {
  const { createBookPage } = await import('../../netlify/functions/book-page.mjs');
  const asked = [], handle = createBookPage(async url => { asked.push(String(url)); return new Response(new Uint8Array([255, 216, 255]), { headers: { 'content-type': 'image/jpeg' } }); });
  const ok = await handle(new Request('https://breakthyrule.com/api/book-page?ia=mazeslabyrinthsg1922matt&n=4&w=790'));
  assert.equal(ok.status, 200); assert.equal(asked[0], 'https://archive.org/download/mazeslabyrinthsg1922matt/page/n4_w800.jpg');
  for (const bad of ['ia=../x&n=1', 'ia=http://a.b&n=1', 'ia=abc&n=-1', 'ia=abc&n=x']) assert.equal((await handle(new Request('https://breakthyrule.com/api/book-page?' + bad))).status, 400);
  assert.equal(asked.length, 1);
});

test('the saved picture of the bookcase: every book has its place on it, inside the case, and the files are there', async () => {
  const { PLANS, SIGN, BOXES } = await import('../../site/bookcase-still.mjs'), { readFileSync, existsSync } = await import('node:fs'), root = new URL('../../', import.meta.url);
  const books = JSON.parse(readFileSync(new URL('site/data/reading/index.json', root))), slugs = (books.books || books).map(book => book.slug), page = readFileSync(new URL('archive.html', root), 'utf8');
  assert.ok(SIGN);
  for (const { name } of PLANS) {
    for (const slug of slugs) assert.ok(BOXES[name][slug], `${slug} is not on the ${name} picture: run node tools/site/build-bookcase-still.cjs`);
    for (const [key, [l, t, w, h]] of Object.entries(BOXES[name])) assert.ok(l >= 0 && t >= 0 && l + w <= 101 && t + h <= 101 && w < 40, `${key} outside the ${name} case`);
    const file = page.match(new RegExp(`images/bookcase/${name}-[0-9a-f]+\\.webp`)); assert.ok(file && existsSync(new URL(file[0], root)), name);
  }
});

test('mended scans: a sentence cut by a page turn is whole, and old places still lead to their words', async () => {
  const { cleanBook } = await import('./clean-book.mjs'), { placeNow, markNow } = await import('../../site/reading-data.mjs');
  const long = 'The artistic and correct photographic representation of these objects, many of them long out of use and hard to come by, I owe to Mr. William F.';
  const chapter = { t: 'Foreword', b: [['p', 'Foreword'], ['p', long], ['p', 'viii Foreword'], ['p', 'Halliday of Boston, Massachusetts, who said , " Do as you like " and went home. To many friends I here repeat the thanks already given for their kindness and for their patience with me.'], ['p', '1 Smith, History of Boston, p. 40.'], ['p', '" Take thy old cloak about thee ,'], ['p', 'And sit thee down by me,']] };
  const book = { title: 'Home Life in Colonial Days', chapters: [chapter] }; cleanBook(book);
  assert.deepEqual(chapter.b.map(b => b[0]).join(''), 'xpxxfpp'); assert.match(chapter.b[1][1], /William F\. Halliday of Boston, Massachusetts, who said, “Do as you like” and went home\./);
  assert.equal(chapter.b[5][3], 'v'); assert.equal(chapter.b[5][1], '“Take thy old cloak about thee,');
  const [b, at] = placeNow(chapter, 3); assert.equal(b, 1); assert.ok(chapter.b[1][1].slice(at).startsWith('Halliday'));
  const mark = markNow(chapter, { b: 3, s: 49, e: 65, q: 'Do as you like " and' }); assert.equal(chapter.b[mark.b][1].slice(mark.s, mark.e), 'Do as you like” and');
  // no block of the real books is cut in the middle of a word by a running head any more
  const earle = read('earle-home-life-in-colonial-days.json'); assert.ok(!earle.chapters.some(ch => ch.b.some(x => x[0] === 'p' && /^\W*[\divxlc ]+\s*Home Life in Colonial Days\W*$/i.test(x[1]))));
});

test('what the voice says: numbers, reigns and abbreviations in words, breaths where a reader takes them', async () => {
  const { speakable, sentences, linesOf, rankVoices, year, ordinal } = await import('../../site/reading-speech.mjs');
  assert.equal(speakable('In 1753 Henry VIII. was dead, viz. in chap. iv.'), 'In seventeen fifty-three Henry the eighth was dead, namely, in chapter four');
  assert.equal(speakable('Mr. F. W. Hasluck paid £1,200 on the 14th.1 He left—“Go!”'), 'Mister F W Hasluck paid one thousand two hundred pounds on the fourteenth. He left, "Go!"');
  assert.equal(speakable('THE GREAT DREAM of St. Paul &c.'), 'The Great Dream of Saint Paul et cetera');
  assert.equal(year(1905), 'nineteen oh five'); assert.equal(year(1700), 'seventeen hundred'); assert.equal(ordinal(21), 'twenty-first');
  const text = 'Mr. J. T. Bent went out. “Who is it?” he asked. Then he left.1 And so to bed.'; assert.deepEqual(sentences(text).map(([s, e]) => text.slice(s, e).trim()), ['Mr. J. T. Bent went out.', '“Who is it?” he asked.', 'Then he left.1', 'And so to bed.']);
  const whole = 'He said that '.repeat(60) + 'it was done.', lines = linesOf([[4, whole], [5, 'O Rose thou art sick,', true], [6, 'The invisible worm.', true]]);
  assert.ok(lines.every(line => line.text.length < 260)); assert.equal(lines.at(-1).parts.length, 2); let at = 0; for (const line of lines) for (const [b, s, e] of line.parts) if (b === 4) { assert.equal(s, at); at = e; } assert.equal(at, whole.length);
  assert.deepEqual(rankVoices([{ name: 'eSpeak English', lang: 'en' }, { name: 'Google US English', lang: 'en-US' }, { name: 'Microsoft Ava Online (Natural)', lang: 'en-US' }, { name: 'Anna', lang: 'de-DE' }]).map(v => v.name[0]), ['M', 'G', 'e']);
});

test('the natural voice is in the repo whole: its files, their sizes, its samples and its licence', () => {
  const root = new URL('../../', import.meta.url), worker = readFileSync(new URL('site/voice/worker.mjs', root), 'utf8');
  for (const [, name, size] of worker.matchAll(/\['([\w.]+)', (\d+)\]/g)) assert.equal(readFileSync(new URL('site/voice/model/' + name, root)).length, Number(size), name);
  for (const [, id] of readFileSync(new URL('site/reading-voice.mjs', root), 'utf8').match(/export const VOICES = .*/)[0].matchAll(/\[(\d+), '/g)) assert.ok(readFileSync(new URL(`site/voice/samples/${id}.mp3`, root)).length > 20000);
  assert.match(readFileSync(new URL('site/voice/README.txt', root), 'utf8'), /RAIL-M/);
  assert.match(readFileSync(new URL('site/voice/model/LICENSE.txt', root), 'utf8'), /Attachment A[\s\S]*Use Restrictions/);
});

test('a Gutenberg book: chapters by their real names, no printed contents list, verse line by line', async () => {
  const { bookFromText } = await import('../../site/reading-data.mjs'), prose = Array(4).fill('it was a long and quiet evening, and the lamps along the river had only\njust been lit when the traveller put down his glass and began to speak').join('\n') + '.';
  const wrap = body => `Title: T\n\n*** START OF THE PROJECT GUTENBERG EBOOK T ***\n\n\nT\n\nby A\n\n\n${body}\n\n*** END OF THE PROJECT GUTENBERG EBOOK T ***`;
  const names = book => book.chapters.map(chapter => chapter.t);
  const time = bookFromText('pg-1', wrap(`CONTENTS\n\n I Introduction\n II The Machine\n III The Return\n Epilogue\n\n\n\n\n I.\n Introduction\n\n\n${prose}\n\n\n\n\n II.\n The Machine\n\n\n${prose}\n\n\n\n III.\n The Return\n\n\n${prose}\n\n\n\nEpilogue\n\n\n${prose}`));
  assert.deepEqual(names(time), ['I. Introduction', 'II. The Machine', 'III. The Return', 'Epilogue']);
  const cities = bookFromText('pg-2', wrap(`Book the First\n\n\n\n\nCHAPTER I.\nThe Period\n\n\n${prose}\n\n\n\n\nCHAPTER II.\n\nThe Mail\n\n${prose}\n\n  Tiger, tiger, burning bright\n  In the forests of the night,\n\n${prose}`));
  assert.deepEqual(names(cities), ['Book the First · CHAPTER I. The Period', 'CHAPTER II. The Mail']);
  assert.deepEqual(cities.chapters[1].b.map(block => block[3] || block[0]), ['p', 'v', 'v', 'p']);
});

test('a scan: page headings are not chapters, a sentence crosses a footnote, quotation marks and common misreadings are put right', async () => {
  const { bookFromText } = await import('../../site/reading-data.mjs'), body = Array.from({ length: 14 }, (_, i) => `Line ${i} of the account tells how the old gate was built and by whom.`).join(' ');
  const raw = `CHAPTER II\n\nTHE OLD GATE\n\n${body}\n\nHe said, " tlie gate is shut, " and tlien went home by the road that runs along\n\n1 Smith, History of the Gate, p. 40.\n\nTHE OLD GAIE. 41\n\nthe river to his house, where nobody waited for him.\n\n${body}\n\nTHE OLD GATE 43\n\n${body}\n\nCHAPTER III\n\nTHE NEW GATE\n\n${body} ${body}`;
  const book = bookFromText('ia-g', raw, { title: 'g', ocr: true });
  assert.deepEqual(book.chapters.map(chapter => chapter.t), ['CHAPTER II: THE OLD GATE', 'CHAPTER III: THE NEW GATE']);
  const blocks = book.chapters[0].b, at = blocks.findIndex(block => /He said/.test(block[1]));
  assert.equal(blocks[at][1], 'He said, “the gate is shut,” and then went home by the road that runs along the river to his house, where nobody waited for him.');
  assert.deepEqual(blocks[at + 1], ['f', '1 Smith, History of the Gate, p. 40.']);
});

test('stray scanner marks are not headings; the book\'s own numbers and inscriptions are', async () => {
  const { strayHeading } = await import('./clean-book.mjs');
  for (const mark of ['/D,', 'GU~P', 'I', 'A', '■P:', 'I566.', 'S3', "'S", 'N.', 'J>']) assert.ok(strayHeading(mark), mark);
  for (const own of ['II', 'III.', 'V', 'A.', 'M. H.', 'B. I., 1. 182.', 'F.I.A.T.', 'THE END.', 'NON', '58-J°', '275 X 4 = 1100', 'THE TWO CURMAS.']) assert.ok(!strayHeading(own), own);
});

test('the reader puts nothing of ours on the pages', () => {
  const reader = readFileSync(new URL('../../site/reader.mjs', import.meta.url), 'utf8');
  for (const word of ['suggest', "kind: 'spark'", 'data.notes', 'notesFor', '/knowledge/books/']) assert.ok(!reader.includes(word) || word === 'suggest' && !reader.includes('rdr-suggest'), word);
});

test('a scan opens at its title page, counted as the page pictures are numbered', async () => {
  const { titleLeaf, createBookPage } = await import('../../netlify/functions/book-page.mjs');
  const page = (type, shown = true) => `<page leafNum="1"><pageType>${type}</pageType><addToAccessFormats>${shown}</addToAccessFormats></page>`;
  const xml = `<book><pageData>${page('Color Card', false)}${page('Cover')}${page('Normal')}${page('Normal')}${page('Title')}${page('Normal')}</pageData></book>`;
  assert.equal(titleLeaf(xml), 3); assert.equal(titleLeaf('<book/>'), 0); assert.equal(titleLeaf(page('Normal').repeat(80) + page('Title')), 0);
  const asked = [], handle = createBookPage(async url => { asked.push(url); return new Response(xml); });
  assert.deepEqual(await (await handle(new Request('https://breakthyrule.com/api/book-page?ia=abc&title=1'))).json(), { title: 3 });
  assert.deepEqual(asked, ['https://archive.org/download/abc/abc_scandata.xml']);
  assert.equal((await handle(new Request('https://breakthyrule.com/api/book-page?ia=../x&title=1'))).status, 400);
});
test('the pages of a picture book lie in pairs, its first page alone on the right', async () => {
  const code = readFileSync(new URL('../../site/page-book.mjs', import.meta.url), 'utf8'), pairOf = Function('clamp', 'return ' + /export const pairOf = (.*);/.exec(code)[1])((n, a, b) => Math.max(a, Math.min(b, n)));
  assert.deepEqual([0, 1, 2, 3, 4, 55, 99].map(i => pairOf(i, 2, 56)), [-1, 1, 1, 3, 3, 55, 55]); assert.deepEqual([0, 5, 99].map(i => pairOf(i, 1, 56)), [0, 5, 55]);
});
test('the ready-made pages of a PDF are all there', async () => {
  const list = Function('window', readFileSync(new URL('../../books.js', import.meta.url), 'utf8') + ';return window.showroomBooks')({}), ready = list.filter(book => book.pages);
  assert.ok(ready.length); for (const { pages } of ready) for (let n = 1; n <= pages.count; n++) assert.ok(existsSync(new URL('../..' + pages.base + n + '.webp', import.meta.url)), pages.base + n);
});
