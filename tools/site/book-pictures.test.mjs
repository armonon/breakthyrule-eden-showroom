import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { captionOf, placePictures } from '../../site/reading-places.mjs';
import { hocrPage, abbyyPage, collector, offsetOf, gutenbergPictures, createBookPictures } from '../../netlify/functions/book-pictures.mjs';
const root = new URL('../../', import.meta.url);

test('a caption is mended or refused', () => {
  assert.equal(captionOf('Fio. 7.'), 'Fig. 7');
  assert.equal(captionOf('Fig. 8i.—Maze Design by J. Serlio'), 'Fig. 81. Maze Design by J. Serlio');
  assert.equal(captionOf('VIEW IN BUKZIL VALLEY.'), 'View in Bukzil Valley.');
  assert.equal(captionOf('CHARLES II. IN THE OAK'), 'Charles II. in the Oak');
  assert.equal(captionOf('Mosaic. {Flinders Petrie}'), 'Mosaic. (Flinders Petrie)');
  for (const junk of ['CHAPTER II.', 'Photo by Anderson', 'Copyright by Someone', '132 HISTORY OF THE ORDER', '+ XIE', 'Emblem of the De.ty C \'^*', '']) assert.equal(captionOf(junk), '', junk);
});

const long = word => Array.from({ length: 30 }, (_, i) => word + i).join(' ');
test('a picture stands between the words that stood around it, and its caption is not said twice', () => {
  const key = text => text.replace(/[^a-z\d]/g, ''), a = long('alpha'), b = long('beta'), c = long('gamma');
  const chapters = [{ b: [['h', 'One'], ['p', a], ['c', 'Fig. 1. A gate.'], ['p', b]] }, { b: [['p', c]] }];
  const { pics, hide } = placePictures(chapters, [{ src: 'x', w: 10, h: 10, s: .5, cap: 'Fig. 1. A gate.', before: key(a).slice(-48), after: key(b).slice(0, 48) }, { src: 'y', w: 10, h: 10, s: 1, cap: 'CHAPTER II.', say: 'The tower', before: '', after: key(c).slice(0, 48) }]);
  assert.deepEqual(pics.map(pic => [pic.src, pic.c, pic.b, pic.cap]), [['x', 0, 1, 'Fig. 1. A gate.'], ['y', 0, 3, 'The tower']]);
  assert.deepEqual(hide, ['0:2']);
});

test('picture boxes come out of both kinds of layout file', () => {
  const words = long('word');
  const hocr = `<div class="ocr_page" id="p" title="bbox 0 0 1000 1500; ppageno 4"><p class="ocr_par" title="bbox 100 200 900 400"><span class="ocrx_word" title="bbox 1 1 2 2">${words}</span></p><div class="ocr_photo" title="bbox 200 500 800 900"></div><p class="ocr_par" title="bbox 300 910 700 940"><span class="ocrx_word" title="x">Fig. 3.</span></p></div>`;
  const abbyy = `<page width="1000" height="1500" resolution="300"><block blockType="Text" l="100" t="200" r="900" b="400"><text><par><line baseline="1" l="100" t="200" r="900" b="400"><charParams l="1">${words}</charParams></line></par></text></block><block blockType="Picture" l="200" t="500" r="800" b="900"></block></page>`;
  for (const page of [hocrPage(hocr), abbyyPage(abbyy, 4)]) { const into = collector(); into.page(page); assert.equal(into.pics.length, 1); assert.deepEqual(into.pics[0].box, [200, 500, 800, 900]); assert.equal(into.pics[0].before.length, 48); }
  const into = collector(); into.page(hocrPage(hocr)); assert.equal(into.pics[0].cap, 'Fig. 3.');
  assert.equal(offsetOf(new Map([[0, [10, 20]], [1, [12, 20]]]), new Map([[1, { w: 10, h: 20 }], [2, { w: 12, h: 20 }]])), 1);
});

test('a Gutenberg book gives its pictures through our own address', () => {
  const html = `<body><p>*** START OF THE BOOK ***</p><p>${long('one')}</p><div><img src="images/fig1.jpg" alt="A ship" width="400" height="300"/></div><p>${long('two')}</p><img src="https://elsewhere.example/x.jpg" width="300"><p>*** END OF THE BOOK ***</p>`;
  const pics = gutenbergPictures(html, '12'); assert.equal(pics.length, 1); assert.equal(pics[0].src, '/api/book-pictures?pg=12&f=fig1.jpg'); assert.equal(pics[0].cap, 'A ship'); assert.ok(pics[0].after.startsWith('two0'));
});

test('only a book number or name is ever asked for', async () => {
  const asked = [], answer = createBookPictures(async url => { asked.push(String(url)); return new Response('', { status: 404 }); });
  for (const query of ['', '?ia=../x', '?pg=12a', '?pg=1&ia=x', '?ia=x&f=a.jpg', '?pg=1&f=../a.jpg', '?pg=1&f=a.svg', '?pg=1&f=http://x/a.jpg']) assert.equal((await answer(new Request('http://l/api/book-pictures' + query))).status, 400, query);
  assert.equal(asked.length, 0); assert.equal((await answer(new Request('http://l/?pg=1', { method: 'POST' }))).status, 405);
  assert.equal((await answer(new Request('http://l/?ia=good_id'))).status, 404); assert.ok(asked.every(url => /^https:\/\/(?:iiif\.)?archive\.org\//.test(url)));
  const page = createBookPictures(async () => new Response('<script>', { headers: { 'content-type': 'text/html' } })); assert.equal((await page(new Request('http://l/?pg=1&f=a.jpg'))).status, 404);
});

test('every picture our own books show is there, in a chapter that exists', () => {
  let count = 0;
  for (const name of readdirSync(new URL('site/data/reading/', root))) { const book = JSON.parse(readFileSync(new URL('site/data/reading/' + name, root), 'utf8')); for (const pic of book.pics || []) { count++; assert.ok(existsSync(new URL('.' + pic.src, root)), pic.src); assert.ok(book.chapters[pic.c] && pic.b < book.chapters[pic.c].b.length); assert.ok(pic.w > 0 && pic.h > 0); } }
  assert.ok(count > 1200);
});

test('a layout file is read whether or not fetch has unpacked it already', async () => {
  const { pagesOf } = await import('../../netlify/functions/book-pictures.mjs'), { gzipSync } = await import('node:zlib');
  const text = '<document><page width="100" height="200">a</page><page width="100" height="200">b</page></document>';
  for (const body of [text, gzipSync(text)]) {
    const pages = [], into = { pics: [], page: page => pages.push(page) };
    assert.equal(await pagesOf(new Response(body), '<page ', (xml, n) => ({ n }), into), true);
    assert.deepEqual(pages, [{ n: 0 }, { n: 1 }]);
  }
  assert.equal(await pagesOf(new Response(gzipSync(text).subarray(0, 40)), '<page ', () => null, { pics: [], page() {} }), false);
});

test('a transfer that breaks off is made good by the second address', async () => {
  const { gzipSync } = await import('node:zlib');
  const page = '<page width="1000" height="1500"><block blockType="Picture" l="200" t="300" r="800" b="900"></block></page>', text = '<document>' + page.repeat(3) + '</document>', asked = [];
  const answer = await createBookPictures(async url => {
    asked.push(url);
    if (url.includes('manifest')) return Response.json({ items: [0, 1, 2].map(n => ({ width: 1000, height: 1500, items: [{ items: [{ body: { service: [{ id: `https://iiif.archive.org/image/iiif/3/x_000${n}.jp2` }] } }] }] })) });
    if (url.includes('/download/')) return new Response(gzipSync(text).subarray(0, 60));
    return new Response(text);
  })(new Request('https://x/api/book-pictures?ia=x'));
  assert.equal((await answer.json()).pics.length, 3);
  assert.match(answer.headers.get('netlify-cdn-cache-control'), /durable/);
  assert.ok(!asked.some(url => url.includes('hocr')));
});
