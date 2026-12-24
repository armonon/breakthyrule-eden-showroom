import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const root = new URL('../../', import.meta.url), read = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
test('every real book cover is there, and the shelf knows it', () => {
  const covers = read('site/data/book-covers.json'), shelf = read('site/data/reading/index.json').books;
  assert.deepEqual(Object.keys(covers).sort(), Object.keys(read('tools/site/book-covers.json').covers).sort());
  for (const [slug, cover] of [...Object.entries(covers), ...Object.entries(read('site/data/mind/covers.json')).filter(([, cover]) => cover)]) { assert.ok(existsSync(new URL('.' + cover.src, root)), slug); assert.match(cover.cloth, /^#[0-9a-f]{6}$/); }
  for (const book of shelf) assert.equal(book.cover, covers[book.slug]?.src, book.slug);
});
