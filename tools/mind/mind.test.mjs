// node --test tools/mind/mind.test.mjs    What the archive wrote down holds together, and its rules do what they say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import * as brain from './brain.mjs';
import { headOk, choose } from './thinker.mjs';
const root = new URL('../../', import.meta.url).pathname, read = name => JSON.parse(readFileSync(root + 'site/data/mind/' + name + '.json', 'utf8'));
const state = read('state'), diary = read('diary'), memory = read('memory'), map = read('map'), known = read('books'), arrivals = read('arrivals'), shelf = JSON.parse(readFileSync(root + 'site/data/reading/index.json', 'utf8')).books, texts = new Map();
const text = slug => { if (!texts.has(slug)) texts.set(slug, JSON.parse(readFileSync(`${root}site/data/reading/${slug}.json`, 'utf8'))); return texts.get(slug); };
test('the diary, the memory and the counts agree', () => {
  assert.equal(diary[0].n, state.nights); assert.equal(memory.length, state.read.finds); assert.equal(known.length, state.read.books); assert.equal(new Set(memory.map(find => find.id)).size, memory.length);
  for (const find of memory) { assert.ok(find.q && typeof find.head === 'string' && Number.isInteger(find.c) && Number.isInteger(find.b), find.id); assert.ok(brain.kind(find.q), find.q); }
  for (const page of diary) { assert.ok(['Gemma', 'rules'].includes(page.by)); for (const find of page.finds) assert.ok(memory.some(item => item.id === find.id)); }
});
test('every quote from our own shelf is in the book, letter for letter, where it says', () => {
  const ours = new Set(shelf.map(book => book.slug)); let n = 0;
  for (const idea of map) for (const [slug, quote] of Object.entries(idea.books)) if (quote && ours.has(slug)) { assert.ok(text(slug).chapters[quote[0]].b[quote[1]][1].includes(quote[2]), slug + ': ' + quote[2]); n++; }
  for (const page of diary) for (const link of page.links) if (ours.has(link.b.slug)) assert.ok(text(link.b.slug).chapters[link.b.c].b[link.b.b][1].includes(link.b.q));
  assert.ok(n > 60);
});
test('a shelf waits for the owner, and every proposed or open one has its books', () => {
  for (const item of state.shelves) { assert.ok(['waiting', 'open', 'declined', 'thin'].includes(item.status)); if (['waiting', 'open'].includes(item.status)) assert.ok(existsSync(`${root}site/data/mind/shelves/${item.id}.json`), item.id); if (item.status === 'open') assert.ok(item.opened); }
  for (const [id, title, , year] of arrivals) assert.ok(/^[\w.-]+$/.test(id) && title && year < 1931, id);
});
test('it does not repeat cruel passages or badly scanned ones', () => {
  const words = brain.learnWords(shelf.map(book => text(book.slug)));
  assert.equal(brain.kind('The savages burned the town.'), false); assert.equal(brain.worth('But he said that the labyrinth was hidden under the ancient palace of the king for many hundred years.', words), 0);
  assert.equal(brain.worth('The ancient labyrinth of Crcte was sald to be hiddcn under the great palace of the king of the island.', words), 0);
  assert.ok(brain.worth('The ancient labyrinth of Crete was said to be the work of Daedalus, and many old stories are told of it.', words) > 0);
});
test('the thinker may only choose from the finds, and only with words that are in them', async () => {
  const finds = [{ q: 'The clock in the tower was made by a blind monk in 1410.' }, { q: 'The bees of the abbey were told of every death.' }], real = globalThis.fetch;
  assert.ok(headOk('The blind monk and the clock', finds[0].q, '')); assert.ok(!headOk('A robot clock from Venice', finds[0].q, ''));
  globalThis.fetch = async () => new Response(JSON.stringify({ message: { content: JSON.stringify({ picks: [{ number: 9, headline: 'Nothing' }, { number: 2, headline: 'Aliens and bees' }, { number: 1, headline: 'the blind monk' }] }) } }) + '\n');
  try { const picks = await choose({ host: 'http://x', model: 'm' }, { title: 'T', author: 'A' }, finds, 2); assert.deepEqual(picks.map(pick => [pick.q, pick.head]), [[finds[1].q, undefined], [finds[0].q, 'The blind monk']]); } finally { globalThis.fetch = real; }
});
test('Ask answers with sentences from the books, or not at all', async () => {
  const code = readFileSync(root + 'site/mind-data.mjs', 'utf8').replace(/^import .*$/m, 'const books = null, book = null;'), { answer, terms } = await import('data:text/javascript,' + encodeURIComponent(code));
  const source = { slug: 's', title: 'Bees', author: 'A', lines: [[0, 0, 'The bees of the abbey were told of every death in the house. Rain fell.'], [0, 1, 'A monk made the great clock.'], [1, 2, 'The savages feared the bees and every death.']] };
  assert.deepEqual(terms('What did people say about the bees?'), ['bee']); const got = answer('bees and death', [source]); assert.equal(got.length, 1); assert.ok(source.lines[got[0].b][2].includes(got[0].q)); assert.deepEqual(answer('submarine engines', [source]), []); assert.deepEqual(answer('what is the', [source]), []);
});
