// The pictures of an outside book, for the reader on the Library page (site/reader.mjs): where each one is and which
// words of the book stand before and after it, so the page can put it back in its place (placePictures in
// site/reading-data.mjs). Two kinds of book, one fixed address each; nothing of the visitor's request is passed on.
//   GET /api/book-pictures?ia=<identifier>   an Internet Archive scan: picture boxes from its page layout file
//   GET /api/book-pictures?pg=<number>       a Project Gutenberg book: the pictures of its HTML edition
//   GET /api/book-pictures?pg=<number>&f=<file>   one of those pictures (Gutenberg asks other sites not to show its files directly)
// Answer: { pics: [{ src, big, w, h, s, cap, before, after }] }, s = width as a share of the printed page's text.
const MOST = 700, WAIT = 45000, BYTES = 9 * 1024 * 1024;
const IA = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/, PG = /^\d{1,7}$/, FILE = /^[A-Za-z0-9_-][A-Za-z0-9._-]{0,119}\.(?:jpe?g|png|gif|webp)$/i;
const KEEP = 'public, durable, max-age=2592000';
const json = (status, data, cache = 'no-store') => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': cache === KEEP ? 'public, max-age=86400' : cache, ...(cache === 'no-store' ? {} : { 'Netlify-CDN-Cache-Control': cache, 'Netlify-Vary': 'query=ia|pg|f' }) } });
const letters = text => String(text).normalize('NFKD').replace(/[^\p{L}\d]+/gu, '').toLowerCase();
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–', ldquo: '“', rdquo: '”', lsquo: '‘', rsquo: '’', hellip: '…', eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', uuml: 'ü', ouml: 'ö', auml: 'ä', aelig: 'æ', oelig: 'œ' };
const plain = html => String(html).replace(/<[^>]*>/g, '').replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(\w{2,8}));/gi, (all, d, x, name) => { const code = d ? +d : x ? parseInt(x, 16) : 0; return code ? code < 0x110000 ? String.fromCodePoint(code) : '' : NAMED[name] ?? ''; }).replace(/\s+/g, ' ').trim();

// ---------- a scan: the page as blocks of text and picture boxes ----------
const boxOf = tag => { const m = /bbox (-?\d+) (-?\d+) (-?\d+) (-?\d+)/.exec(tag); return m ? m.slice(1).map(Number) : null; };
export function hocrPage(html) {                                                                   // one <div class="ocr_page">
  const size = boxOf(html.slice(0, 400)); if (!size) return null;
  const n = Number(/ppageno (\d+)/.exec(html.slice(0, 400))?.[1] ?? -1), blocks = [];
  for (const part of html.split(/(?=<[a-z]+ class=["']ocr_(?:par|photo|carea|separator)\b)/).slice(1)) {
    const kind = /class=["']ocr_(\w+)/.exec(part)[1], box = boxOf(part.slice(0, part.indexOf('>'))); if (!box || kind === 'separator') continue;
    if (kind === 'photo') blocks.push({ photo: true, box });
    else if (kind === 'par') { const text = [...part.matchAll(/class=["']ocrx_word["'][^>]*>([\s\S]*?)<\/span>/g)].map(m => plain(m[1])).join(' '); if (text) blocks.push({ box, text }); }
  }
  return { n, w: size[2] - size[0], h: size[3] - size[1], blocks };
}
export function abbyyPage(xml, n) {                                                                  // one <page> of the older kind of file
  const size = /^<page [^>]*?\bwidth="(\d+)" height="(\d+)"/.exec(xml); if (!size) return null; const blocks = [];
  for (const part of xml.split(/(?=<block )/).slice(1)) {
    const head = part.slice(0, part.indexOf('>')), at = name => Number(new RegExp(`\\b${name}="(-?\\d+)"`).exec(head)?.[1] ?? 0), box = [at('l'), at('t'), at('r'), at('b')];
    if (/blockType="Picture"/.test(head)) { blocks.push({ photo: true, box }); continue; }
    if (!/blockType="Text"/.test(head)) continue;
    for (const par of part.split(/(?=<par[ >])/).slice(1)) {
      let text = '', b = null;
      for (const line of par.split(/(?=<line )/).slice(1)) { const m = /l="(-?\d+)" t="(-?\d+)" r="(-?\d+)" b="(-?\d+)"/.exec(line); if (m) { const q = m.slice(1).map(Number); b = b ? [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])] : q; } text += (text ? ' ' : '') + [...line.matchAll(/<charParams[^>]*>([^<]*)<\/charParams>/g)].map(c => c[1] || ' ').join(''); }
      text = plain(text); if (text) blocks.push({ box: b || box, text });
    }
  }
  return { n, w: +size[1], h: +size[2], blocks };
}
const over = (a, b, i) => Math.min(a[i + 2], b[i + 2]) - Math.max(a[i], b[i]);
// Pages come one after another; pictures wait for the words after them.
export function collector() {
  const pics = [], sizes = new Map(), open = []; let before = '', pages = 0;
  return {
    pics, sizes,
    page({ n, w, h, blocks }) {
      pages++; sizes.set(n, [w, h]);
      const texts = blocks.filter(block => block.text), typed = texts.filter(block => letters(block.text).length > 60), wide = typed.length ? Math.max(...typed.map(block => block.box[2])) - Math.min(...typed.map(block => block.box[0])) : w * .78;
      // boxes that touch are one picture
      let boxes = blocks.filter(block => block.photo).map(({ box: [l, t, r, b] }) => [Math.max(0, l), Math.max(0, t), Math.min(w, r), Math.min(h, b)]);
      for (let again = true; again;) { again = false; outer: for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j], x = over(a, b, 0), y = over(a, b, 1); if (x > -w * .012 && y > -h * .01 && (x > 0 || y > 0)) { boxes[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; boxes.splice(j, 1); again = true; break outer; } } }
      boxes = boxes.filter(([l, t, r, b]) => { const x = r - l, y = b - t; return x > w * .09 && y > h * .035 && x * y > w * h * .008 && x / y < 9 && y / x < 7 && !((l < w * .015 || r > w * .985) && x < w * .16) && !(x > w * .97 && y > h * .97 && !texts.length && pages < 4); });
      const claimed = new Set(), found = boxes.map(box => {
        const below = texts.filter(block => !claimed.has(block) && block.box[1] > box[3] - h * .012 && block.box[1] - box[3] < h * .055 && over(block.box, box, 0) > 0 && block.text.length < 190).sort((a, b) => a.box[1] - b.box[1])[0];
        const cap = below && (/^\W*(?:fig|plate|pl|no)\b/i.test(below.text) || !/^\p{Ll}/u.test(below.text) && below.box[2] - below.box[0] < wide * .93 && !/[,;-]$/.test(below.text)) && letters(below.text).length > below.text.length * .5 ? below : null; if (cap) claimed.add(cap);
        return { box, cap: cap?.text || '' };
      }).sort((a, b) => a.box[1] - b.box[1] || a.box[0] - b.box[0]);
      const inside = block => boxes.some(box => over(block.box, box, 0) > 0 && over(block.box, box, 1) > (block.box[3] - block.box[1]) * .5);
      const words = texts.filter(block => !claimed.has(block) && !inside(block) && letters(block.text).length > 24 && !(block.box[1] < h * .11 && block.box[3] - block.box[1] < h * .032 && (letters(block.text).length < 60 && (/\d/.test(block.text) || (block.text.match(/\p{Lu}/gu) || []).length > (block.text.match(/\p{Ll}/gu) || []).length)))).sort((a, b) => a.box[1] - b.box[1]); let i = 0;
      const pass = block => { const key = letters(block.text); while (open.length) open.pop().after = key.slice(0, 48); before = key.slice(-48); };
      for (const { box, cap } of found) { while (i < words.length && (words[i].box[1] + words[i].box[3]) / 2 < (box[1] + box[3]) / 2) pass(words[i++]); const pic = { n, box, page: [w, h], s: Math.round(Math.min(1, (box[2] - box[0]) / wide) * 100) / 100, cap, before, after: '' }; pics.push(pic); open.push(pic); }
      while (i < words.length) pass(words[i++]);
    }
  };
}
// The layout file counts every leaf it saw, the picture files are numbered on their own: the page sizes tell how far apart.
export function offsetOf(sizes, files) {
  let best = [0, -1]; for (const shift of [0, 1, -1, 2]) { let same = 0; for (const [n, [w, h]] of sizes) { const file = files.get(n + shift); if (file && Math.abs(file.w - w) < 3 && Math.abs(file.h - h) < 3) same++; } if (same > best[1]) best = [shift, same]; }
  return best[1] > sizes.size * .5 ? best[0] : null;
}
// The Archive labels its .gz files Content-Encoding: gzip, so fetch has usually unpacked them already: the first bytes tell.
async function unpacked(body) {
  const reader = body.getReader(), first = []; let size = 0;
  while (size < 2) { const { done, value } = await reader.read(); if (done) break; first.push(value); size += value.length; }
  const start = first.flatMap(part => [...part.subarray(0, 2)]), whole = new ReadableStream({ async pull(to) { if (first.length) return to.enqueue(first.shift()); const { done, value } = await reader.read(); if (done) to.close(); else to.enqueue(value); }, cancel: why => reader.cancel(why) });
  return start[0] === 0x1f && start[1] === 0x8b ? whole.pipeThrough(new DecompressionStream('gzip')) : whole;
}
export async function pagesOf(response, cut, read, into) {
  let reader; try { reader = (await unpacked(response.body)).getReader(); } catch { return false; }
  const decoder = new TextDecoder(); let kept = '', n = -1, whole = true;
  const take = text => { if (n >= 0) { const page = read(text, n); if (page) into.page(page); } n++; };
  try { for (;;) { const { done, value } = await reader.read(); if (done) break; kept += decoder.decode(value, { stream: true }); for (let at; (at = kept.indexOf(cut, 1)) > 0;) { take(kept.slice(0, at)); kept = kept.slice(at); if (into.pics.length > MOST) { reader.cancel().catch(() => {}); return true; } } } } catch { whole = false; }
  if (whole) take(kept); return whole;
}
async function scan(id, fetcher) {
  const signal = AbortSignal.timeout(WAIT), straight = `https://archive.org/download/${id}/${id}`, round = `https://archive.org/cors/${id}/${id}`, list = () => fetcher(`https://iiif.archive.org/iiif/3/${id}/manifest.json`, { signal }).then(answer => answer.ok ? answer.json() : null).catch(() => null), plates = list().then(found => found || list());  // it fails now and then: asked twice
  let into = collector(), whole = false, found = false;
  // /download sends us to the machine that keeps the file; /cors passes it along, slowly, and often breaks off. The fullest answer counts.
  for (const [at, cut, read] of [[straight + '_abbyy.gz', '<page ', abbyyPage], [round + '_abbyy.gz', '<page ', abbyyPage], [straight + '_hocr.html', '<div class="ocr_page"', hocrPage], [round + '_hocr.html', '<div class="ocr_page"', hocrPage]]) {
    if (signal.aborted) break; let response; try { response = await fetcher(at, { signal, redirect: 'follow' }); } catch { continue; }
    if (!response.ok || !response.body) { response.body?.cancel?.().catch(() => {}); continue; }
    found = true; const fresh = collector(); whole = await pagesOf(response, cut, read, fresh); if (fresh.sizes.size > into.sizes.size) into = fresh; if (whole && into.sizes.size) break;
  }
  if (!found) return null;
  const files = new Map(); for (const canvas of (await plates)?.items || []) { const service = canvas.items?.[0]?.items?.[0]?.body?.service?.[0]?.id || '', n = /_(\d{4,5})\.\w+$/.exec(service); if (n && service.startsWith('https://iiif.archive.org/')) files.set(+n[1], { service, w: canvas.width, h: canvas.height }); }
  const shift = offsetOf(into.sizes, files); if (shift === null) return { pics: [], whole: whole && files.size > 0 };
  const pics = []; for (const { n, box: [l, t, r, b], page, ...rest } of into.pics) {
    const file = files.get(n + shift); if (!file) continue; const pad = Math.round(page[0] * .006), x = Math.max(0, l - pad), y = Math.max(0, t - pad), w = Math.min(page[0], r + pad) - x, h = Math.min(page[1], b + pad) - y, cut = wide => `${file.service}/${x},${y},${w},${h}/${Math.min(w, wide)},/0/default.jpg`;
    pics.push({ src: cut(800), big: cut(1600), w, h, ...rest });
  }
  return { pics, whole };
}

// ---------- a Gutenberg book ----------
export function gutenbergPictures(html, id) {
  const body = html.slice(Math.max(0, html.indexOf('<body'))), start = body.search(/\*\*\* ?START OF/), pics = [], open = []; let before = '', last = start < 0 ? 0 : start;
  const end = (at => at < 0 ? body.length : at)(body.search(/\*\*\* ?END OF/)), pass = part => { const key = letters(plain(part.replace(/<(?:p|div|span|figcaption)[^>]*\bclass="[^"]*(?:caption|pagenum)[^"]*"[^>]*>[\s\S]*?<\/(?:p|div|span|figcaption)>/gi, ' ').replace(/<\/(?:p|div|h\d|li|td|br)>/gi, ' '))); if (key.length < 12) return; while (open.length) open.pop().after = key.slice(0, 48); before = (before + key).slice(-48); };
  for (const m of body.matchAll(/<img\b[^>]*>/gi)) {
    if (m.index < last || m.index > end) continue; pass(body.slice(last, m.index)); last = m.index + m[0].length;
    const get = name => new RegExp(`\\b${name}="([^"]*)"`, 'i').exec(m[0])?.[1] || '', file = get('src').replace(/^images\//, ''), w = Number(/width: ?(\d+)px/.exec(get('style'))?.[1] || get('width') || 0), h = Number(/height: ?(\d+)px/.exec(get('style'))?.[1] || get('height') || 0);
    if (!FILE.test(file) || /cover/i.test(file) && !pics.length || w && w < 90 || h && h < 60 || /drop.?cap|initial/i.test(m[0])) continue;
    const near = body.slice(last, last + 900), said = /^(?:\s|<\/?(?:a|br|div|span|p)\b(?![^>]*caption)[^>]*>)*<(p|div|span|figcaption)[^>]*\bclass="[^"]*caption[^"]*"[^>]*>([\s\S]*?)<\/\1>|^(?:\s|<\/a>)*<(figcaption)[^>]*>([\s\S]*?)<\/figcaption>/i.exec(near), alt = plain(get('alt')).replace(/^\[?Illustration:?\s*|\]$/gi, '').trim(), cap = plain((said?.[2] ?? said?.[4] ?? '').replace(/<br[^>]*>|<\/p>/gi, ' ')).slice(0, 300) || (/\.\w{3,4}$|^(?:image|illustration|decoration)?$/i.test(alt) ? '' : alt.slice(0, 300));
    const pic = { src: `/api/book-pictures?pg=${id}&f=${encodeURIComponent(file)}`, w, h, s: w ? Math.min(1, Math.round(w / 6.4) / 100) : .8, cap, before, after: '' }; pics.push(pic); open.push(pic); if (pics.length > MOST) break;
  }
  if (last < end) pass(body.slice(last, last + 4000)); return pics;
}
async function gutenberg(id, fetcher) {
  const response = await fetcher(`https://www.gutenberg.org/cache/epub/${id}/pg${id}-images.html`, { signal: AbortSignal.timeout(22000), redirect: 'follow' }); if (!response.ok) return null;
  const html = await response.text(); return html.length > BYTES ? { pics: [], whole: true } : { pics: gutenbergPictures(html, id), whole: true };
}
async function picture(id, file, fetcher) {
  const response = await fetcher(`https://www.gutenberg.org/cache/epub/${id}/images/${file}`, { signal: AbortSignal.timeout(15000), redirect: 'follow' }), kind = (response.headers.get('content-type') || '').split(';')[0].toLowerCase();
  if (!response.ok || !/^image\/(?:jpeg|png|gif|webp)$/.test(kind)) return json(404, { error: 'No such picture' });
  const data = await response.arrayBuffer(); if (!data.byteLength || data.byteLength > 5.5 * 1024 * 1024) return json(404, { error: 'No such picture' });
  return new Response(data, { headers: { 'Content-Type': kind, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=2592000, immutable', 'Netlify-CDN-Cache-Control': KEEP, 'Netlify-Vary': 'query=ia|pg|f' } });
}
export function createBookPictures(fetcher = fetch) {
  return async function bookPictures(request) {
    if (request.method !== 'GET') return json(405, { error: 'Method not allowed' });
    const query = new URL(request.url).searchParams, ia = query.get('ia') || '', pg = query.get('pg') || '', file = query.get('f') || '';
    if (!(IA.test(ia) && !pg && !file) && !(PG.test(pg) && !ia && (!file || FILE.test(file)))) return json(400, { error: 'Unknown book' });
    try {
      if (file) return await picture(pg, file, fetcher);
      const got = ia ? await scan(ia, fetcher) : await gutenberg(pg, fetcher); if (!got) return json(404, { error: 'No pictures could be found' });
      return json(200, { pics: got.pics }, got.whole ? KEEP : got.pics.length ? 'public, max-age=600' : 'no-store');
    } catch { return json(404, { error: 'No pictures could be found' }); }
  };
}
export default createBookPictures();
