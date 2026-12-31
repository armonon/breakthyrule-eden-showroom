// What a voice is given to say. Old books are full of things the eye skips and a voice stumbles on: note marks,
// "&c.", "Henry VIII.", "viz.", years, page references. Pure text in, pure text out (tests: tools/site/reading-room.test.mjs).
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const ORDER = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
const two = n => n < 20 ? ONES[n] : TENS[n / 10 | 0] + (n % 10 ? '-' + ONES[n % 10] : '');
export function number(n) {
  if (n === 0) return 'zero'; if (n >= 1e9) return String(n); const out = [];
  if (n >= 1e6) { out.push(number(n / 1e6 | 0), 'million'); n %= 1e6; } if (n >= 1000) { out.push(number(n / 1000 | 0), 'thousand'); n %= 1000; }
  if (n >= 100) { out.push(ONES[n / 100 | 0], 'hundred'); n %= 100; if (n) out.push('and'); } if (n) out.push(two(n)); return out.join(' ');
}
export function ordinal(n) { return number(n).replace(/[a-z]+$/, last => ORDER[last] || (last.endsWith('y') ? last.slice(0, -1) + 'ieth' : last + 'th')); }
export function year(n) { const high = n / 100 | 0, low = n % 100; if (n % 1000 < 10 && n >= 1000) return number(n); return two(high) + ' ' + (low === 0 ? 'hundred' : low < 10 ? 'oh ' + ONES[low] : two(low)); }
const VALUE = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }, SHAPE = /^M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})$/;
export function roman(text) { const t = text.toUpperCase(); if (!t || !SHAPE.test(t)) return 0; return [...t].reduce((sum, c, i) => sum + (VALUE[c] < (VALUE[t[i + 1]] || 0) ? -VALUE[c] : VALUE[c]), 0); }

const SHORT = [
  [/&c\b\.?/g, 'et cetera'], [/\betc\.(?=[,;:)]|\s[a-z])/g, 'et cetera'], [/\betc\./g, 'et cetera.'], [/&/g, 'and'], [/\bviz\.?,?/g, 'namely,'], [/\bi\.\s?e\.,?/g, 'that is,'], [/\be\.\s?g\.,?/g, 'for example,'],
  [/\bMr\.?(?=\s)/g, 'Mister'], [/\bMrs\.?(?=\s)/g, 'Missis'], [/\bDr\.?(?=\s)/g, 'Doctor'], [/\bRev\.(?=\s)/g, 'Reverend'], [/\bProf\.(?=\s)/g, 'Professor'], [/\bCapt\.(?=\s)/g, 'Captain'], [/\bCol\.(?=\s[A-Z])/g, 'Colonel'], [/\bGen\.(?=\s[A-Z])/g, 'General'], [/\bLieut\.(?=\s)/g, 'Lieutenant'], [/\bMessrs\.?(?=\s)/g, 'Messrs'], [/\bEsq\b\.?/g, 'Esquire'], [/\bSt\.?(?=\s[A-Z])/g, 'Saint'], [/\bHon\.(?=\s[A-Z])/g, 'Honourable'],
  [/\bA\.\s?D\.?/g, 'A D'], [/\bB\.\s?C\.(?=\s[a-z(]|[,;:)])/g, 'B C'], [/\bB\.\s?C\./g, 'B C.'],
  [/\bFigs?\.\s?(?=\d)/g, 'figure '], [/\bpp\.\s?(?=[\divxlc])/g, 'pages '], [/\bp\.\s?(?=[\divxlc])/g, 'page '], [/\bvols?\.\s?(?=[\divxlc])/gi, 'volume '], [/\b(?:ch|chap)\.\s?(?=[\divxlc])/gi, 'chapter '], [/\bNo\.\s?(?=\d)/g, 'number '], [/\bcf\.\s/g, 'compare '], [/\bibid\b\.?/gi, 'the same work'], [/\bft\.(?=\s[a-z]|[,;])/g, 'feet'], [/\bin\.(?=\s(?:by|long|wide|high|deep|thick)\b|[,;])/g, 'inches'], [/\blbs?\./g, 'pounds'], [/\bd'ye\b/g, 'do you']
];
const REIGN = /\b(Henry|Edward|Charles|James|George|William|Louis|Richard|John|Philip|Frederick|Alexander|Ptolemy|Napoleon|Gregory|Innocent|Benedict|Pius|Leo|Paul|Clement|Boniface|Urban|Otto|Rudolf|Rudolph|Francis|Thothmes|Thutmose|Rameses|Ramses|Amenhotep|Amenophis|Seti|Darius|Artaxerxes|Xerxes|Theodosius|Constantine|Catherine|Elizabeth|Mary|King|Queen|Pope|Usertsen|Usertesen|Pepi|Shalmaneser|Sargon|Tiglath-Pileser|Gustavus|Robert|David|Ferdinand|Peter|Ivan|Christian)\s([IVX]{1,5})\b\.?(?=(['’]s\b)?)([,;:)]|\s[a-z]|\s*$)?/g;
export function speakable(text) {
  let t = ' ' + text + ' ';
  t = t.replace(/([a-z][.,;:!?]?[”"’')]*)\d{1,2}(?=[\s,.;:)])/g, '$1').replace(/(?<=\s|^)[*^†‡§•»♦]+\d?(?=\s)|[*^†‡]+/g, '');             // the marks that send the eye to a footnote
  t = t.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, '');
  t = t.replace(/(\d\.)\d{1,2}(?=\s+[“"‘(]?[A-Z])/g, '$1').replace(/^(\s*)([IVXL]{1,6})\.\s(?=[“"A-Z])/, (m, gap, n) => roman(n) ? gap + number(roman(n)) + '. ' : m);
  t = t.replace(/\{[^}]*\}|\[(?:sic|\d+)\]/gi, '').replace(/[[\]{}]/g, ' ');
  for (const [from, to] of SHORT) t = t.replace(from, to);
  t = t.replace(REIGN, (m, name, n, own, after = '') => { const v = n === 'I' && !/I\./.test(m) ? 0 : roman(n); return v ? `${name} the ${ordinal(v)}${after}` : m; });
  t = t.replace(/\b(chapter|book|part|volume|page|pages|plate|section|canto|act|scene|psalm|letter|table|appendix|figure|dynasty)\s([ivxlc]{1,7})\b\.?/gi, (m, kind, n) => { const v = roman(n); return v ? kind + ' ' + number(v) : m; });
  t = t.replace(/\b(\d{1,2})(?:st|nd|rd|th)\b/g, (m, n) => ordinal(+n)).replace(/£\s?(\d[\d,]*)/g, '$1 pounds').replace(/\$\s?(\d[\d,]*)/g, '$1 dollars').replace(/(\d)\s?%/g, '$1 per cent').replace(/(\d)\s?°/g, '$1 degrees').replace(/\b1\/2\b|½/g, ' and a half').replace(/¼/g, ' and a quarter').replace(/¾/g, ' and three quarters');
  t = t.replace(/\b(1[0-9]\d\d)\s?[-–]\s?(\d{2}|1\d{3})\b/g, (m, a, b) => year(+a) + ' to ' + (b.length === 2 ? two(+b) || 'hundred' : year(+b))).replace(/(\d)\s?[-–]\s?(?=\d)/g, '$1 to ');
  t = t.replace(/\b1[1-9]\d\d\b(?!,\d)(?!\s(?:feet|miles|yards|men|pounds|dollars|years|people))/g, m => year(+m)).replace(/\b\d{1,3}(?:,\d{3})+\b|\b\d{1,7}\b(?![.,]\d)/g, m => number(+m.replace(/,/g, '')));
  t = t.replace(/\b([A-Z])\.\s?(?=[A-Z]\.)/g, '$1 ').replace(/\b([A-Z])\.(?=\s[A-Z][a-z])/g, '$1');                                 // initials: no full stop, no falling voice
  t = t.replace(/\b[A-Z]{2,}(?:['’]S)?(?:[\s-]+[A-Z]{2,}(?:['’]S)?)+\b/g, m => m.replace(/[A-Z'’]+/g, w => w[0] + w.slice(1).toLowerCase()));
  t = t.replace(/\b[A-Z]{4,}(?:['’]S)?\b/g, m => m[0] + m.slice(1).toLowerCase());                                                          // capitals are for the eye, not for shouting
  return t.replace(/[“”"«»]/g, '"').replace(/[‘’]/g, "'").replace(/\s*(?:—|–|--)\s*/g, ', ').replace(/_/g, ' ').replace(/[#|/\\<>=+~]/g, ' ').replace(/,\s*(?=[,.;:!?])/g, '').replace(/^[\s,;:.)-]+/, '').replace(/\s+([,.;:!?])/g, '$1').replace(/\s+/g, ' ').trim();
}

// Where sentences end: not after "Mr.", initials or "vol.", nor inside "he asked? and went".
const ABBREVIATED = /(?:\b(?:Mr|Mrs|Ms|Dr|St|Rev|Prof|Capt|Col|Gen|Lieut|Sir|Hon|Messrs|Esq|vol|vols|ch|chap|p|pp|no|nos|fig|figs|cf|viz|etc|ed|edit|lib|cap|i\.e|e\.g|ibid|op|cit|loc|sec|sect|Jan|Feb|Aug|Sept|Oct|Nov|Dec|ft|lb|lbs)|(?:^|[\s.(“"‘])[A-Z])\.$/i;
export function sentences(text) {
  const out = []; let from = 0;
  for (const match of text.matchAll(/[.!?…]+["”’')\]]*[\d⁰¹²³⁴⁵⁶⁷⁸⁹]{0,2}\s+(?=["“‘'(\[—]*\s?[A-Z\d])/g)) {
    const end = match.index + match[0].length, before = text.slice(from, match.index + match[0].trimEnd().length);
    if (match[0][0] === '.' && ABBREVIATED.test(before.replace(/["”’')\]⁰¹²³⁴⁵⁶⁷⁸⁹]+$/, ''))) continue; out.push([from, end]); from = end;
  }
  if (from < text.length && text.slice(from).trim()) out.push([from, text.length]);
  return out;
}
// A long sentence is taken in breaths, at a semicolon first, then a dash or colon, then a comma near the middle.
function breaths(text, s, e, most) {
  if (e - s <= most) return [[s, e]];
  for (const mark of [/;["”’]?\s/g, /:\s|—\s?/g, /,["”’]?\s(?=(?:and|but|or|which|who|where|when|while|that|for|so|yet|nor|as|if|though|with|in|on)\b)/g, /,\s/g, /\s/g]) {
    if (mark.source === '\\s' && e - s < 300) break;
    const middle = (e - s) / 2; let best = 0; for (const m of text.slice(s, e).matchAll(mark)) { const at = m.index + m[0].length; if (at > 45 && e - s - at > 45 && (!best || Math.abs(at - middle) < Math.abs(best - middle))) best = at; }
    if (best) return [...breaths(text, s, s + best, most), ...breaths(text, s + best, e, most)];
  }
  return [[s, e]];
}
// blocks: [[b, text, isVerse]…] in order. Each line said: { parts: [[b, start, end]…], text, rest } with the silence after it.
export function linesOf(blocks, most = 230) {
  const out = []; let verse = null;
  const flush = () => { if (!verse) return; verse.text = verse.raw.map(t => speakable(t)).join(verse.raw.length > 1 ? ' ' : ''); delete verse.raw; if (verse.text) out.push(verse); verse = null; };
  for (const [b, text, isVerse] of blocks) {
    if (isVerse) { // a couplet or so in one breath; the end of each line is heard as a comma
      verse ||= { parts: [], raw: [], rest: .3 }; verse.parts.push([b, 0, text.length]); verse.raw.push(/[.,;:!?—”"]$/.test(text) ? text : text + ','); if (verse.raw.join('').length > 120 || /[.!?]["”’]?$/.test(text)) { verse.rest = /[.!?]["”’]?$/.test(text) ? .5 : .15; flush(); } continue;
    }
    if (verse) verse.rest = .6; flush();
    const said = []; for (const [s, e] of sentences(text)) { const last = said.at(-1); if (last && (e - s < 28 || last[1] - last[0] < 28) && e - last[0] < most) last[1] = e; else said.push([s, e]); }
    said.forEach(([s, e], i) => breaths(text, s, e, most).forEach(([from, to], k, all) => { const line = speakable(text.slice(from, to)); if (/[a-z]/i.test(line)) out.push({ parts: [[b, from, to]], text: line, rest: k < all.length - 1 ? .12 : i < said.length - 1 ? .34 : .72 }); }));
  }
  flush(); return out;
}
// The browser's own voices, the most natural first; the joke voices and the robots last.
export function rankVoices(list) {
  const score = v => (/natural|neural/i.test(v.name) ? 60 : 0) + (/premium/i.test(v.name) ? 55 : /enhanced/i.test(v.name) ? 45 : 0) + (/siri/i.test(v.name) ? 40 : 0) + (/^google/i.test(v.name) ? 30 : 0) + (/online/i.test(v.name) ? 6 : 0) + (/\b(?:ava|zoe|evan|allison|samantha|daniel|serena|karen|moira|tom|nathan|joelle|noelle)\b/i.test(v.name) ? 14 : 0) + (/en[-_]GB/i.test(v.lang) ? 3 : /en[-_]US/i.test(v.lang) ? 2 : 0) + (v.default ? 1 : 0)
    - (/espeak|compact|eloquence|\b(?:albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|ralph|junior|kathy|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i.test(v.name) ? 80 : 0);
  return list.filter(v => /^en/i.test(v.lang)).map(v => [score(v), v]).sort((a, b) => b[0] - a[0]).map(([, v]) => v);
}
