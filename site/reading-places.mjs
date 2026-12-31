// Where a book's pictures belong (used by site/reading-pictures.mjs in the page and by tools/site/build-reading-room.mjs). A picture knows a few words that stand
// before and after it in the printed book (netlify/functions/book-pictures.mjs, tools/site/build-book-pictures.mjs);
// placePictures finds those words again. Nothing is put between the text's blocks, so block numbers never move.
// Our own books carry theirs as `pics` in site/data/reading/<slug>.json; an outside book's are fetched after its text.
const letters = value => String(value || '').normalize('NFKD').replace(/[^\p{L}\d]+/gu, '').toLowerCase();
const LABEL = /^\W*(?:f[il1][gqcoea][.,;:]?|fm|fre|f1g|fio|fia)[.,:;]? *([\dOoIl]{1,3})(?=\D|$)/i, digits = text => text.replace(/[Oo]/g, '0').replace(/[Ili]/g, '1');
// The scanner reads "Fig. 7" as "Fio. 7" and flecks as marks: a caption has to look like one to be shown.
const SMALL = /^(?:a|an|the|of|in|on|at|to|by|with|from|and|or|for|as|near|after|before|between|de|du|la|le)$/i, ROMAN = /^(?:[ivxlc]+|[a-z](?:\.[a-z])+)\.?$/i;
const titled = text => text.split(' ').map((word, i) => { const bare = word.replace(/^\P{L}+|\P{L}+$/gu, ''); if (i && SMALL.test(bare)) return word.toLowerCase(); if (bare.length > 1 && ROMAN.test(bare)) return word; return word.toLowerCase().replace(/\p{L}/u, one => one.toUpperCase()).replace(/-(\p{L})/gu, (all, one) => '-' + one.toUpperCase()); }).join(' ');
export function captionOf(text) {
  let cap = String(text || '').replace(/\{/g, '(').replace(/\}/g, ')').replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim(); const label = LABEL.exec(cap);
  if (label && /\d/.test(digits(label[1]))) cap = `Fig. ${Number(digits(label[1]))}` + (rest => rest ? '. ' + rest : '')(cap.slice(label[0].length).replace(/^[\s.,:;*"'’^—–-]+(?=.)|^\W+$/, ''));
  if (letters(cap).length < 3 || letters(cap).length < cap.replace(/\s/g, '').length * .6) return '';
  // a photographer's credit, a chapter's name or the heading of the page is not what the picture shows; nor is a line the scanner could not read
  if (/^\W*(?:photo\b|copyright|chapter\b)/i.test(cap) || !label && /^\d+ \P{Ll}+$|^\P{Ll}+ \d{1,3}$/u.test(cap) || /^[^\p{L}\d"“'‘(\[]|[\\^~£♦<>|=•«»€]/u.test(cap)) return '';
  if (cap === cap.toUpperCase() && cap.length > 5 && !label) cap = titled(cap);
  return cap.replace(/[\s,;:*^~_|]+$/, '').slice(0, 300);
}
// Lettering inside a drawing is read by the scanner as a line of nonsense; beside its picture that line is not needed.
const real = word => /^[\p{L}\p{M}'’-]{3,}$/u.test(word) && /[aeiouyà-ü]/i.test(word) && !/(.)\1\1|[^aeiouyà-ü'’-]{6}/i.test(word) && !/\p{Ll}\p{Lu}/u.test(word);
export function scrap(text) {
  const words = String(text).split(/\s+/).filter(Boolean), whole = words.join(''); if (/^(?:(?:No|Nos|Figs?|Plate|Pl)\.?)?[\d.,;:()–—-]*$/i.test(whole) || (whole.match(/[^\P{L}\p{Script=Latin}]/gu) || []).length > 3) return false;
  if (/^\[Photo/.test(text) && text.length < 60) return true;
  const good = words.map(word => word.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')).filter(real).join('').length;
  return good < whole.length * .4 && (whole.length < 9 || /[\\^*{}|<>£§•~™«»■►_$@#%]|(\D)\1\1|\p{Ll}\p{Lu}\p{Ll}/u.test(text));
}
// → { pics: [{ c, b, src, big, w, h, s, cap }], hide: ["c:b"] }: a picture stands after block b of chapter c (b -1: before
// the first); `hide` are the blocks that were its caption, now shown under it.
export function placePictures(chapters, found, scraps = true) {
  const starts = [], where = []; let all = ''; const captions = new Map();
  chapters.forEach((chapter, c) => chapter.b.forEach((block, b) => { const text = block[0] === 's' || block[0] === 'n' || block[0] === 'x' ? '' : letters(block[1]); if (!text) return; if (block[0] === 'c' || text.length < 200 && block[0] === 'p') captions.set(c + ':' + b, text); if (block[0] === 'c' || block[0] === 'f') return; starts.push(all.length); where.push([c, b]); all += text; }));
  const blockAt = at => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= at) lo = mid; else hi = mid - 1; } return lo; };
  let last = 0; const seek = (key, tail) => { for (const size of [48, 30, 18]) { const part = tail ? key.slice(-size) : key.slice(0, size); if (part.length < Math.min(size, 14) || size < 48 && key.length <= size) continue; let at = all.indexOf(part, Math.max(0, last - 6000)); if (size === 18 && at > last + 40000) at = -1; if (at >= 0) return tail ? at + part.length - 1 : at; if (size === 48 && (at = all.indexOf(part)) >= 0) return tail ? at + part.length - 1 : at; } return -1; };
  const placed = found.map(pic => {
    const from = seek(pic.before, true), to = from >= 0 ? -1 : seek(pic.after, false), at = from >= 0 ? from : to; if (at < 0) return { pic, i: null };
    last = at; return { pic, i: from >= 0 ? blockAt(from) : blockAt(to) - 1, near: blockAt(at) };
  });
  // one far from both its neighbours was found in the wrong place; one not found stands with the picture before it
  placed.forEach((one, k) => { if (one.i === null) return; const prev = placed.slice(0, k).findLast(p => p.i !== null), next = placed.slice(k + 1).find(p => p.i !== null); if (prev && next && next.i >= prev.i && (one.i < prev.i - 3 || one.i > next.i + 3)) one.i = null; });
  const pics = [], hide = new Set(), known = placed.findIndex(one => one.i !== null), lastKnown = placed.findLastIndex(one => one.i !== null);
  placed.forEach(({ pic, i }, k) => {
    if (i === null) { if (k < known ? pic.s < .5 || pic.w * pic.h < 9e4 : true) { const a = placed.slice(0, k).findLast(p => p.i !== null), b = placed.slice(k + 1).find(p => p.i !== null); if (k < known || k > lastKnown || !a || !b || b.i - a.i > 14) return; i = a.i; } else i = -1; }
    const [c, b] = i < 0 ? [0, -1] : where[i], said = letters(pic.cap), own = said && new Set([said, letters(captionOf(pic.cap))]); let cap = pic.say ?? captionOf(pic.cap);
    for (let step = -4; step <= 9; step++) { const key = c + ':' + (b + step), text = captions.get(key), block = chapters[c].b[b + step]; if (!text || hide.has(key)) continue; if (own && (own.has(text) || block[0] === 'c' && text.length > 5 && (said.includes(text) || text.includes(said) && said.length > 3)) || !said && block[0] === 'c' && step > 0 && step < 3) { hide.add(key); if (block[0] === 'c' && pic.say == null) cap = captionOf(block[1]) || cap; break; } }
    if (scraps) for (let step = -4; step <= 9; step++) { const block = chapters[c].b[b + step]; if ((block?.[0] === 'p' && block[3] !== 'v' || block?.[0] === 'h' && !/^\W*(?:❦|[IVXLC\d]+)\W*$/.test(block[1])) && scrap(block[1])) hide.add(c + ':' + (b + step)); }
    pics.push({ c, b, src: pic.src, big: pic.big || pic.src, w: pic.w, h: pic.h, s: pic.s, cap, ...(pic.page != null ? { page: pic.page } : {}) });
  });
  return { pics, hide: [...hide] };
}
