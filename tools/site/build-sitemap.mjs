#!/usr/bin/env node
// Writes sitemap.xml for breakthyrule.com: the store's pages and every product page, read from the same
// catalog files the pages load (retired pieces are already out of them). Run after catalogs change:
//   node tools/site/build-sitemap.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const ORIGIN = 'https://breakthyrule.com';
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
// The catalogs are classic scripts that assign window.*; run them in a bare sandbox.
function globals(...files) {
  const window = {}; const context = vm.createContext({ window, console });
  for (const file of files) vm.runInContext(read(file), context, { filename: file });
  return window;
}
const w = globals('garment-catalog.js', 'core-collection/catalog.js', 'accessory-collection/catalog.js', 'btr-belts/catalog.js');
const necklaces = JSON.parse(read('pendant-collection/catalog.json'));

const pages = [
  ['/', 'daily', '1.0'], ['/lab', 'weekly', '0.9'], ['/gallery', 'weekly', '0.8'], ['/archive', 'daily', '0.8'],
  ['/about', 'monthly', '0.6'], ['/core.html', 'weekly', '0.8'], ['/accessories.html', 'weekly', '0.8'],
  ['/belts.html', 'weekly', '0.8'], ['/size-guide.html', 'monthly', '0.4'], ['/showroom-start.html', 'weekly', '0.7'],
  ['/cowninja.html', 'weekly', '0.6']
];
const items = new Set();
for (const g of w.showroomCollection || []) if (g.slug) items.add(g.slug);
for (const p of w.BTR_CORE || []) if (p.id) items.add(p.id);
for (const p of w.BTR_ACCESSORIES || []) if (p.id) items.add(p.id);
for (const p of w.BTR_BELTS || []) if (p.id) items.add(p.id);
for (const n of necklaces) if (n.slug) items.add('pendant-' + n.slug);

const today = new Date().toISOString().slice(0, 10);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const url = (loc, freq, priority) => `  <url><loc>${esc(ORIGIN + loc)}</loc><lastmod>${today}</lastmod><changefreq>${freq}</changefreq><priority>${priority}</priority></url>`;
const xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...pages.map(p => url(...p)),
  ...[...items].sort().map(id => url('/product?item=' + encodeURIComponent(id), 'weekly', '0.7')),
  '</urlset>', ''].join('\n');
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), xml);
console.log(`sitemap.xml: ${pages.length} pages, ${items.size} products`);
