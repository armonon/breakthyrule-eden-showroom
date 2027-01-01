// What the edge function leaves out of a page (netlify/edge-functions/snippet-hosts.js lighten), and the two opening screens.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lighten } from '../../netlify/edge-functions/snippet-hosts.js';

const root = new URL('../../', import.meta.url), read = name => fs.readFileSync(new URL(name, root), 'utf8');
const page = `<head><title>x</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans&display=swap">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans"></noscript>
<script data-btr-apple-cover>const cover='<b>';</script><link rel="stylesheet" data-btr-splash-motion href="/a.css"><script data-btr-copy-cleanup>1</script>
<link rel="stylesheet" data-btr-bitmap-hero href="/b.css"><script type="module" data-btr-bitmap-hero src="/b.mjs"></script><script data-btr-dynamic src="/d.js"></script><style data-btr-gallery-eden-cta>a{}</style>
<script src="/site/own.js"></script><script data-btr-theme>keep()</script></head><body><p>words</p></body>`;

test('the old cover, the word cleaners and Google fonts leave every page', () => {
  for (const at of ['/', '/archive', '/product', '/404']) {
    const out = lighten(page, at);
    assert.doesNotMatch(out, /apple-cover|splash-motion|copy-cleanup|fonts\.googleapis/);
    assert.equal(out.split('/site/fonts/house.css').length, 2, at);
    assert.match(out, /own\.js/); assert.match(out, /data-btr-theme>keep/); assert.match(out, /<p>words<\/p>/);
  }
});
test('each page keeps what it uses', () => {
  assert.match(lighten(page, '/'), /b\.mjs/); assert.doesNotMatch(lighten(page, '/archive'), /bitmap-hero/);
  assert.match(lighten(page, '/product'), /d\.js/); assert.doesNotMatch(lighten(page, '/'), /d\.js/);
  assert.match(lighten(page, '/showroom.html'), /d\.js/); assert.doesNotMatch(lighten(page, '/showroom'), /d\.js/);
  assert.match(lighten(page, '/gallery'), /eden-cta/); assert.doesNotMatch(lighten(page, '/lab'), /eden-cta/);
});
test('a page with none of it is not touched', () => { const own = '<head></head><body>https://example.com</body>'; assert.equal(lighten(own, '/x'), own); });

test('the logo leads to the opening splash', () => {
  assert.match(read('site/shared-header.js'), /brand\.href = '\/\?splash'/);
  assert.match(read('showroom-start.html'), /class="logo" href="\/\?splash"/);
});
test('the games page has every game, its pictures and an address that opens', () => {
  const html = read('showroom-start.html'), cards = [...html.matchAll(/<a class="choice" id="([^"]+)" href="([^"]+)" data-picture="([^"]+)"[^>]*><img src="([^"]+)"/g)];
  assert.deepEqual(cards.map(c => c[1]).sort(), ['breakline', 'character', 'cowninja', 'dimintorman', 'hoops', 'multi', 'nuapple', 'one-world', 'parkour']);
  for (const [, , href, large, small] of cards) for (const file of [href.split('?')[0], large, small]) assert.ok(fs.existsSync(new URL(file.slice(1), root)), file);
});
test('no page asks Google for a font', () => {
  for (const name of fs.readdirSync(root).filter(f => f.endsWith('.html'))) assert.doesNotMatch(read(name), /fonts\.googleapis\.com/, name);
});
