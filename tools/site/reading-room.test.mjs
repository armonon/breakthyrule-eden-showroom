// node --test tools/site/reading-room.test.mjs
// The reading room's data and the parts of it that run without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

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
        assert.ok(['p', 'h', 's', 'n'].includes(block[0]));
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
