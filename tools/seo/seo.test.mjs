import {archiveProducts} from './archive-products.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pages, addresses, sitemap, items, SITE } from './build.mjs';
import { keywords } from './keywords.mjs';
import { rewrite as product } from '../../netlify/edge-functions/product-meta.js';
import { indexing } from '../../netlify/edge-functions/snippet-hosts.js';
import { PRODUCT_DESIGNS, STUDIO_PRODUCTS } from '../../labkit/product-options.mjs';

const root = new URL('../../', import.meta.url), has = f => fs.existsSync(new URL('.' + f.split(/[?#]/)[0], root));
test('every page has its own title, description and heading', () => {
  for (const key of ['title', 'description']) { const seen = new Map(); for (const [u, p] of pages) { assert.ok(p[key], u); assert.ok(!seen.has(p[key]), `${u} and ${seen.get(p[key])} share a ${key}`); seen.set(p[key], u); } }
  for (const [u, p] of pages) { assert.equal(p.html.match(/<h1\b/g).length, 1, u); // Authentic transcriptions use the word “undefined”. Their complete paragraphs are checked against the source separately.
    const template = u.startsWith('/knowledge/books/') ? p.html.replace(/<article>[\s\S]*?<\/article>/, '') : p.html
    assert.ok(!/undefined|NaN|\[object/.test(template), u); for (const m of p.html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) JSON.parse(m[1]); }
});
test('every link and picture on them leads somewhere', () => {
  const redirects = new Set([...archiveProducts.map(p=>p.path), '/', '/lab', '/archive', '/about', '/size-guide', '/gallery']);
  for (const [u, p] of pages) for (const [, ref] of p.html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    const path = ref.replace(/&amp;/g, '&').split(/[?#]/)[0];
    if (path === '/product') { const id = /item=([\w-]+)/.exec(ref)[1]; assert.ok(items.includes(id), `${u}: ${ref}`); continue; }
    assert.ok(pages.has(path) || redirects.has(path) || (path.endsWith('/') ? has(path + 'index.html') : has(path)), `${u} links to ${ref}`);
  }
});
test('the sitemap has only pages that exist, and nothing taken out of the shop', () => {
  const list = addresses(); assert.ok(list.length > 800 && list.length < 50000);
  assert.ok(!list.some(u => /\/adult\/|lab-admin|lab-order|cross-tee|item=god-loves/.test(u)));
  for (const id of items) { assert.notEqual(PRODUCT_DESIGNS[id]?.available, false, id); assert.notEqual(STUDIO_PRODUCTS[id]?.available, false, id); }
  assert.equal(sitemap().match(/<loc>/g).length, list.length);
});
test('a product page tells search engines its own address, name and price', () => {
  const html = fs.readFileSync(new URL('product.html', root), 'utf8');
  for (const id of ['core-tee', 'jesus-star-tee', 'orange', 'pendant-orange', 'lion-mask']) {
    const out = product(html, id), ld = JSON.parse(/ld\+json">(.*?)<\/script>/.exec(out)[1]);
    assert.ok(out.includes(`rel="canonical" href="${SITE}/product?item=${id === 'orange' ? 'belt-orange' : id}"`), id);
    assert.ok(ld.offers.price || ld.offers.lowPrice, id);
  }
  assert.equal(JSON.parse(/ld\+json">(.*?)<\/script>/.exec(product(html, 'jesus-star-tee'))[1]).offers.lowPrice, 45);
});
test('the Knowledge Tree gets one address a page, and its frank half stays out of the results', () => {
  assert.match(indexing('<head></head>', '/knowledge/books/x/3'), /canonical" href="https:\/\/breakthyrule\.com\/knowledge\/books\/x\/3\.html"/);
  assert.match(indexing('<head></head>', '/knowledge/books/x/'), /knowledge\/books\/x\/"/);
  assert.match(indexing('<head></head>', '/knowledge/adult/areas/dreams/'), /noindex/);
  assert.equal(indexing('<head></head>', '/about'), '<head></head>');
});
test('thousands of phrases, each with one page that exists', () => {
  const list = keywords(), known = new Set(addresses());
  assert.ok(list.length > 5000, String(list.length)); assert.equal(new Set(list.map(r => r.k)).size, list.length);
  for (const r of list) assert.ok(known.has(r.page), r.k + ' -> ' + r.page);
});

import { GAMES } from './content.mjs';
test('all active games have discoverable guides, screenshots and playable actions', () => {
  const xml = sitemap();
  assert.deepEqual(GAMES.map(g => g.slug).sort(), ['breakline','cowninja','dimintorman','eden','nu-apple','one-world','orchard-court']);
  assert.ok(!xml.includes('/games/beyond-eden/'));
  for (const g of GAMES) {
    const url = '/games/' + g.slug + '/', page = pages.get(url);
    assert.ok(pages.get('/games/').html.includes('href="' + url + '"'));
    assert.ok(xml.includes('<loc>' + SITE + url + '</loc>'));
    assert.ok(page.html.includes('rel="canonical" href="' + SITE + url + '"'));
    assert.ok(page.html.includes('alt="' + g.alt + '"') && page.html.includes(g.tip));
    assert.equal(page.description, g.summary);
    assert.ok(has(g.play) && page.html.includes('href="' + g.play + '"'));
    const graph = JSON.parse(page.html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
    const game = graph['@graph'].find(x => x['@type'] === 'VideoGame');
    assert.equal(game.potentialAction.target, SITE + g.play);
    assert.ok(has(game.screenshot.slice(SITE.length)));
  }
});
