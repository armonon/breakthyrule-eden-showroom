#!/usr/bin/env node
// One cache version for the reading room's modules (archive.html: Read tab, the reader, the in-site book viewer). The modules import
// each other, so they share a single stamp made from all of their contents; it is written into every import between
// them and into the tags in archive.html. Run by tools/ship.sh; safe to run any time (no change, no write).
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const MODULES = ['reading-room', 'book-view', 'reader', 'book-pages', 'page-book', 'reading-ui', 'reading-data', 'reading-store', 'reading-notes', 'reading-sync', 'collection', 'quote-card', 'old-pictures', 'bookcase', 'bookcase-art', 'bookcase-still', 'reading-speech', 'reading-voice', 'reading-pictures', 'reading-places', 'voice/worker'];
const files = [...MODULES.map(name => `site/${name}.mjs`), 'site/reading-room.css', 'site/data/old-pictures.json'];
const stamp = new RegExp(`(/site/(?:${MODULES.join('|')})\\.mjs|/site/reading-room\\.css)\\?v=[A-Za-z0-9_-]+`, 'g');
const hash = createHash('sha256');
for (const file of files) hash.update(readFileSync(join(root, file), 'utf8').replace(stamp, '$1?v='));
const version = 'rr' + hash.digest('hex').slice(0, 10);
let changed = 0;
for (const file of [...files, 'archive.html']) {
  const path = join(root, file), before = readFileSync(path, 'utf8'), after = before.replace(stamp, `$1?v=${version}`);
  if (after !== before) { writeFileSync(path, after); changed++; }
}
console.log(`reading room: version ${version}${changed ? `, ${changed} files stamped` : ''}`);
