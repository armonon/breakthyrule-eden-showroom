// The Gallery's data holds together: every picture has its two files, a caption, a shape and a theme that exists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url)), read = path => JSON.parse(readFileSync(root + path, 'utf8'));
const data = read('site/data/old-pictures.json'), list = read('tools/site/old-pictures.json'), themes = new Set(data.themes.map(([id]) => id));

test('every picture is there, named and sorted', () => {
  const files = new Set();
  for (const [key, book] of Object.entries(data.books)) {
    assert.ok(book.title && book.author && book.year < 1931 && /^[\w.-]+$/.test(book.scan), key);
    for (const [leaf, cap, w, h, theme] of book.items) {
      const id = `${key}-${String(leaf).padStart(4, '0')}`;
      for (const end of ['.webp', '-s.webp']) { assert.ok(existsSync(`${root}images/old-pictures/${id}${end}`), id + end); files.add(id + end); }
      assert.ok(cap && w > 0 && h > 0 && themes.has(theme || book.theme), id);
    }
  }
  assert.deepEqual(readdirSync(root + 'images/old-pictures').filter(name => !files.has(name)), []);
});
test('the page has what the list says', () => {
  for (const [key, book] of Object.entries(list.books)) assert.deepEqual(data.books[key].items.map(row => [row[0], row[1]]), book.items.map(item => [item.leaf, item.cap]), key);
  assert.deepEqual(data.plates, list.plates);
});
test('every plate of our own books has a theme', () => {
  for (const plate of read('site/data/reading/plates.json').plates) assert.ok(themes.has(data.plates[plate.s]), plate.s);
});
