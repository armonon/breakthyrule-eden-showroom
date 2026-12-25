#!/usr/bin/env node
// Finds every picture in the scans of our own books (the same way netlify/functions/book-pictures.mjs does for any
// scan) and writes the list to tools/site/book-pictures.json. A person then looks at the contact sheets made by
// tools/site/build-book-pictures.py and marks what is not a picture `"no": 1`, or lies on its side `"turn": 90 | 270`
// (degrees anticlockwise), or gives the right words under it as `"say"` where the scanner misread them ("" for none).
// Marks already made are kept.   node tools/site/list-book-pictures.mjs [slug …]   Needs archive.org.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBookPictures } from '../../netlify/functions/book-pictures.mjs';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), file = join(root, 'tools/site/book-pictures.json');
const kept = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, only = process.argv.slice(2), ask = createBookPictures();
for (const { slug, scan } of JSON.parse(readFileSync(join(root, 'site/data/reading/index.json'), 'utf8')).books) {
  if (only.length && !only.includes(slug)) continue;
  const answer = await ask(new Request('http://local/?ia=' + scan)), { pics = [] } = await answer.json();
  if (!pics.length) { console.log(slug, 'nothing found, list left as it was'); continue; }
  const marks = new Map((kept[slug] || []).map(pic => [pic.id, pic]));
  kept[slug] = pics.map(({ src, w, h, s, cap, before, after }) => { const [, leaf, x, y] = /_(\d{4,5})\.\w+\/(\d+),(\d+),/.exec(src), id = `${leaf}-${x}-${y}`, { no, turn, say } = marks.get(id) || {}; return { id, src: src.replace(/\/\d+,\/0\/default\.jpg$/, ''), w, h, s, cap, before, after, ...(no ? { no } : {}), ...(turn ? { turn } : {}), ...(say != null ? { say } : {}) }; });
  console.log(slug, pics.length);
}
const sorted = Object.fromEntries(Object.entries(kept).sort(([a], [b]) => a < b ? -1 : 1));
writeFileSync(file, '{\n' + Object.entries(sorted).map(([slug, pics]) => JSON.stringify(slug) + ': [\n' + pics.map(pic => JSON.stringify(pic)).join(',\n') + '\n]').join(',\n') + '\n}\n');
