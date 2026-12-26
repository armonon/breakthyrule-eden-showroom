// Repairs the scanned text of one book of ours before it is written for the reader (tools/site/build-reading-room.mjs).
// The scans leave running heads, page numbers, captions and footnotes in the middle of sentences, and cut paragraphs in
// two where a page turned. No word is guessed at: lines are sorted, sentences joined, spaces put right.
// Places are addresses (#read/<book>/<chapter>/b<block>), so no block ever moves: what is taken out leaves an empty slot,
//   ['x']                      a running head, a page number, specks
//   ['x', into, offset, page]  the rest of a paragraph, now part of block `into` from that character on
// and new kinds: ['c', text] a picture's caption, ['f', text] a footnote; ['p', text, page, 'v'] is a line of verse.
import { readFileSync } from 'node:fs';

// a note at the foot of a page: its mark, then a capital
const ASIDE = /^(?:[*^†‡§»•♦]+|\d{1,2}(?![.\d)])|[ftI](?=\s[A-Z]))\s*["“'‘]*\s*["“'‘]*[A-Z]/;
const letters = s => s.toLowerCase().replace(/[^a-z]+/g, ''), plain = s => s.replace(/[\d\W_]+/g, ' ').trim();
const word = /[a-z]*[aeiouy][a-z]*/i, realWords = s => (s.match(/[A-Za-z’']{3,}/g) || []).filter(w => word.test(w) && !/[a-z][A-Z]/.test(w));
// A heading that is only what the scanner made of a speck, a rule or a letter in a drawing ("/D,", "GU~P", "I"). Section
// numbers, lettered sections, initials, inscriptions and the figures of a table are the book's own and stay.
export const strayHeading = text => {
  const t = text.trim(), marks = t.replace(/[^\p{L}\d]/gu, '');
  if (/\p{L}{3}/u.test(t) && !/^P LAN/.test(t) || /°/.test(t) || /^[-—+]\s*\w*B$/.test(t)) return false;
  if (/^(?:[IVXL]{2,6}|V)[.;]?$/.test(t) || /^[A-MO-RT-VYZ]\.$/.test(t)) return false;
  if (/^(?:[A-Z]\.\s?)*[A-Z]\.\s?[A-Z]\.?(?:,.*)?$/.test(t) && !/^[NSEWX. ]+$/.test(t)) return false;
  return /^I\d{2,3}\.?$/.test(t) || marks.length <= 3 || !/\d/.test(t);
};
const FIGURE = /^(?:f[iu1l]?[goecr]+s?|pig|fm|fia|pio)[.,]?\s*(\d{1,3}[a-z]?)\b\s*[.,:]?\s*[-—–.]*\s*/i;
const CITED = /\b(?:p|pp|vol|ch|chap|cap|lib|ed|op|cit|ibid|edit|sect|tom|cf|see|trans|loc)\b[.,]|\b1[5-9]\d\d\b|^\W*(?:ibid|see|cf)\b/i;

function near(a, b) { // how alike two short strings are, 0 to 1
  if (!a || !b) return 0; if (Math.abs(a.length - b.length) > Math.max(a.length, b.length) * .45) return 0;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next.push(Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]))); row = next; }
  return 1 - row[b.length] / Math.max(a.length, b.length);
}

// Spaces and quotation marks as a printer would set them.
export function tidy(text) {
  let t = text.replace(/[■♦►◄▪●]/g, ' ').replace(/(^|\s)[\^|\\~_]+(?=\s|$)/g, '$1').replace(/([a-z.,;:!?”"’'])\s?\^+(?=\s|$|[.,;])/g, '$1');
  t = t.replace(/\s+([,;:!?])(?=\s|$|["”'’)])/g, '$1').replace(/([a-z”"’')])\s+\.(?=\s|$)/g, '$1.').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/,\s*,+/g, ',');
  if (/"/.test(t)) {
    let open = false;
    t = t.replace(/(\s*)"(\s*)/g, (m, before, after, at, all) => {
      const first = !all.slice(0, at).trim(), last = at + m.length >= all.length, prev = all[at - 1] || '';
      const opens = first ? true : last ? false : before && !after ? true : after && !before ? /[(\[—-]/.test(prev) : !open;
      open = opens; return opens ? (before || (first || /[(\[—–-]/.test(prev) ? '' : ' ')) + '“' : '”' + (after || (last || /[\s.,;:!?)\]—–-]/.test(all[at + m.length]) ? '' : ' '));
    });
  }
  t = t.replace(/(^|[\s(—])“\s+(?=\S)/g, '$1“').replace(/(?<=\p{Ll}{2}[.,;:!?]?[”’)]*)(\d{1,2})(?=\s|$)/gu, d => d.replace(/\d/g, n => '⁰¹²³⁴⁵⁶⁷⁸⁹'[n]));   // the number of a footnote, small and raised
  return t.replace(/([A-Za-z])'([A-Za-z])/g, '$1’$2').replace(/\s-\s?-\s?/g, ' — ').replace(/([a-z,;])--(?=[A-Za-z"“])/g, '$1—').replace(/\s+/g, ' ').trim();
}

export function cleanBook(book, { cipher = false, plates = false } = {}) {
  // lines that come back again and again are the running heads of the printed pages
  for (const { b } of book.chapters) for (const block of b) if (block[0] === 'p') block[1] = mendWords(block[1]);
  const count = new Map();
  for (const { b } of book.chapters) for (const block of b) if (block[0] === 'p' && block[1].length < 75) { const key = letters(block[1]); if (key.length > 8) count.set(key, (count.get(key) || 0) + 1); }
  const heads = [...count].filter(([, n]) => n >= 4).map(([key]) => key), title = letters(book.title);
  const tally = { heads: 0, specks: 0, captions: 0, footnotes: 0, joined: 0, verse: 0 };

  for (const chapter of book.chapters) {
    const { b } = chapter, name = letters(chapter.t), bareName = letters(chapter.t.replace(/^(?:chapter|book|part)\s+[\divxlc]+[.:]?\s*/i, ''));
    // the chapter's name, printed again under the one the reader's page already carries
    for (const block of b) { if (block[0] === 'p' && block[1].length > 75) break; const key = letters(block[1]); if (block[0] === 'h' && (!key || name.includes(key) || /^\W*(?:CHAP|LETT|PART|BOOK|SECT)[A-Z]*\W+[\w ]{1,12}\W*$/.test(block[1]) || near(name, key) > .6 || near(bareName, key) > .6)) block.splice(0, block.length, 'x'); }
    const strays = new Set(); // where a stray mark stood: a sentence goes on across it only when that is plain
    if (!cipher) for (const block of b) if (block[0] === 'h') {
      if (FIGURE.test(block[1])) { const own = block[1].replace(FIGURE, (m, n) => `Fig. ${n}. `).trim(); tally.captions++; if (/^Fig\. \w+\.?\W*$/.test(own)) block.splice(0, block.length, 'x'); else block.splice(0, block.length, 'c', tidy(own)); }
      else if (strayHeading(block[1])) { strays.add(b.indexOf(block)); block.splice(0, block.length, 'x'); tally.specks++; }
    }
    const isHead = text => {
      if (text.length > 75) return false; const key = letters(text.replace(/^[\divxlcIVXLC]+\s+(?=[A-Z])|\s+[\dilIoO]+\W*$/g, '')), capitals = (text.match(/[A-Z]/g) || []).length / Math.max(1, (text.match(/[A-Za-z]/g) || []).length);
      if (key.length < 5) return false; const paged = /^\W*[\dilvxc]+\s+\S|\S\s+\d{1,3}\W*$/i.test(text);
      if ([title, name, bareName].some(t => t.length > 4 && (t === key || (capitals > .7 || paged) && near(t, key) > .62))) return true;
      if (capitals > .7 && key.length > 14 && key.length < title.length && near(title.slice(0, key.length), key) > .5) return true;
      return heads.some(t => t === key && (capitals > .7 || paged) || capitals > .7 && t.length > 9 && near(t, key) > .7);
    };
    const kind = i => {
      const block = b[i], text = block[1]; if (block[0] !== 'p') return block[0];
      if (!/[A-Za-z\d]/.test(text)) return 'speck'; if (/^§/.test(text)) return 'p';
      if (isHead(text)) return 'head';
      if (cipher) return FIGURE.test(text) && text.length < 170 ? 'caption' : 'p';
      if (/^[^\w§]*(?:\d{1,3}|[ivxl]{1,6})\W*$/.test(text)) return 'number';
      if (FIGURE.test(text) && text.length < 170 || /^Ground plan of /.test(text)) return 'caption';
      if (text.length < 60 && !/\d/.test(text) && !realWords(text).length && !/^[—–-]?\s*[A-Z][\w.]*[.”"]?$/.test(text)) return 'speck';
      if (text.length < 420 && /^(?:[*^†‡§»•♦]+|\d{1,2}(?![.\d)]))\s*["“'‘]?\s*[A-Z]/.test(text) && CITED.test(text)) return 'note';
      return 'p';
    };
    const kinds = b.map((_, i) => kind(i)), prose = i => b[i]?.[0] === 'p' && kinds[i] === 'p';
    const drop = (i, what) => { b[i] = b[i][2] ? ['x', null, 0, b[i][2]] : ['x']; tally[what]++; };
    // the chapter's own name again at its head
    let first = b.findIndex(x => x[0] === 'p');
    for (let i = first; i < first + 4 && i >= 0 && b[i]; i++) if (b[i][0] === 'p' && (/^chapter\s+[\divxlc]+[.,]?$/i.test(b[i][1]) || [name, bareName].includes(letters(b[i][1])))) kinds[i] = 'head';

    // the running head or page number a scan ran into the first words of a page
    const flat = book.title.replace(/[^\w ]/g, ''), headless = t => {
      const at = t.slice(0, 70).toLowerCase().indexOf(flat.toLowerCase()); if (at >= 0 && at < 8 && !/[a-z]{3}/i.test(t.slice(0, at))) t = t.slice(at + flat.length).replace(/^[\s.,\d]+/, '');
      return t.replace(/^\d{1,3}\*?\s+(?=[a-z])/, '').replace(/^[A-Z][A-Z .]{7,}\s?\d[\d ]*(?=[a-z])/, '').replace(/^[\^|■♦•!-]\s*(?=[a-z])/, '');
    };
    // ---------- sentences cut by a page turn ----------
    const unfinished = t => t.length > (/\.$/.test(t) ? 60 : 110) && !/[.?!]\w$/.test(t) && (/[a-z,;]\d?$|[a-z][-—]$|[a-z],?\s\d$|[a-z]\s-$/.test(t) || /\b(?:[A-Z]|Mr|Mrs|Dr|St|Rev|Sir|Prof|Capt|Col)\.$/.test(t));
    for (let i = 0; i < b.length; i++) {
      if (!prose(i) || b[i][3]) continue;
      for (;;) {
        const text = b[i][1]; if (!unfinished(text)) break;
        const between = []; let j = i + 1;
        while (j < b.length && between.length < 5 && b[j][0] !== 'h') {
          if (b[j][0] === 'p') { if (prose(j) && !ASIDE.test(b[j][1]) && (/^[a-z]/.test(headless(b[j][1])) || b[j][1].length > 170 && !between.some(k => kinds[k] === 'p'))) break; if (prose(j) && ASIDE.test(b[j][1])) kinds[j] = 'note'; if (b[j][1].length > 170 && kinds[j] !== 'note') { j = b.length; break; } between.push(j); }
          j++;
        }
        if (j >= b.length || !prose(j) || between.length >= 5) break;
        const rest = headless(b[j][1]), lower = /^[a-z]/.test(rest), abbreviated = /\.$/.test(text), turned = rest !== b[j][1] || between.some(k => ['head', 'number'].includes(kinds[k]));
        if (!lower && !turned && (plates || !/(?:^|\s)(?:of|the|at|in|to|an?|and|that|by|with|from|as|his|her|their|its|for|on|upon|into|which|but|or|was|were|is|are|had|[A-Z][a-z]+)$|[a-z],$/.test(text))) break;
        if (between.some(k => kinds[k] === 'p' && (b[k][1].split(' ').length > 14 && !CITED.test(b[k][1]) || /^["“]/.test(b[k][1]) && realWords(b[k][1]).length > 5 || /^[!'‘]|^[A-Z ]{8,}\s[a-z]/.test(b[k][1])))) break;
        if (abbreviated && !lower && !turned) break;
        if (!lower && between.some(k => kinds[k] === 'p') && [...strays].some(k => k > i && k < j)) break;
        if (!lower && /\b(?:follows|following|thus|says|wrote|writes|words)\b\W*$/.test(text)) break;
        if (between.filter(k => kinds[k] === 'p').length > (lower ? 3 : 0)) break;
        const broken = /[a-z]-$/.test(text) && lower, start = broken ? text.slice(0, -1) : text.replace(/\s-$/, '') + ' ';
        b[i][1] = start + rest; b[j] = ['x', i, start.length, b[j][2] || '']; tally.joined++;
        for (const k of between) if (kinds[k] === 'p') kinds[k] = realWords(b[k][1]).length > 1 ? /^(?:[*^†‡§»•♦]|\d{1,2}\s*["“'‘]?[A-Z]|[ftX]\s[A-Z])/.test(b[k][1]) || CITED.test(b[k][1]) ? 'note' : 'caption' : /^[A-Z][a-z]{5,}\.$/.test(b[k][1]) ? 'caption' : 'speck';
      }
    }

    // ---------- everything in its place ----------
    for (let i = 0; i < b.length; i++) {
      if (b[i][0] !== 'p') continue; const what = kinds[i], text = b[i][1];
      if (what === 'head') drop(i, 'heads');
      else if (what === 'speck') drop(i, 'specks');
      else if (what === 'number') { if (kinds[i - 1] !== 'number' && kinds[i + 1] !== 'number') drop(i, 'heads'); }
      else if (what === 'caption') { const own = text.replace(FIGURE, (m, n) => `Fig. ${n}. `).trim(); if (/^Fig\. \w+\.?\W*$/.test(own)) drop(i, 'captions'); else { b[i] = ['c', tidy(own)]; tally.captions++; } }
      else if (what === 'note') { b[i] = ['f', tidy(text)]; tally.footnotes++; }
    }
    // tidying moves characters: a joined paragraph's halves are found again by the length of the tidied first half
    for (let i = 0; i < b.length; i++) if (b[i][0] === 'p') {
      const raw = b[i][1]; for (const x of b) if (x[0] === 'x' && x[1] === i) x[2] = Math.min(raw.length, tidy(raw.slice(0, x[2])).length + (raw[x[2] - 1] === ' ' ? 1 : 0));
      b[i][1] = cipher && !(realWords(raw).length > 12 && /"/.test(raw)) ? raw : tidy(raw); if (!b[i][1]) b[i] = ['x'];
    }
    // ---------- verse: runs of short lines, each beginning like a line ----------
    const line = i => b[i]?.[0] === 'p' && b[i][1].length < 66 && /^[“‘"'(—]*\s?[A-Z]/.test(b[i][1]) && !/\d/.test(b[i][1]) && realWords(b[i][1]).length > 1 && /[a-z]/.test(b[i][1]);
    if (!cipher) for (let i = 0; i < b.length; i++) {
      if (!line(i)) continue; const run = [i]; let j = i + 1; while (b[j] && (b[j][0] === 'x' || line(j))) { if (b[j][0] !== 'x') run.push(j); j++; }
      const flowing = run.filter(k => /[,;:—a-z]$/.test(b[k][1])).length;
      if (run.length >= 2 && flowing >= Math.max(1, (run.length - 1) * .3)) for (const k of run) { b[k][2] ||= ''; b[k][3] = 'v'; tally.verse++; }
      i = j - 1;
    }
  }
  return tally;
}

// Words the scanner broke in two ("ironi cal", "Won der-working"): the pairs in torn-words.json, found with an English word
// list and looked through by a person before they went in.
const TORN = new Set(JSON.parse(readFileSync(new URL('./torn-words.json', import.meta.url), 'utf8')));
// Letters the scanner took for others ("tlie", "Eeligion", "w^ll", "onthe"): misread-words.json, chosen the same way. Old
// spellings, names and foreign words are not in it; a word that might be meant stays as it stands.
const MISREAD = new Map(Object.entries(JSON.parse(readFileSync(new URL('./misread-words.json', import.meta.url), 'utf8'))));
export const mendWords = text => text
  .replace(/(\p{L})¬\s*(?=\p{Ll})/gu, '$1').replace(/¬\s*$/, '-').replace(/\s*¬\s*/g, ' ')                                        // a word divided at the end of a printed line
  .replace(/(?<=\p{Ll})flS(?=\p{Ll})/gu, 'ffi')
  .replace(/(?<![\p{L}\p{N}^*'’-])[\p{L}^*]{2,}(?![\p{L}\p{N}'’])/gu, word => MISREAD.get(word) ?? word)
  .replace(/(?<![\p{L}\p{N}'’])(\p{L}+) (?=(\p{Ll}+)(?![\p{L}\p{N}'’]))/gu, (all, a, b) => TORN.has(a.toLowerCase() + ' ' + b) ? a : all)
  .replace(/(?<=(?:\b(?:[Ii]n|years?|about|of|to|for|since|until|till|from|[A-Z][a-z]+(?: \d{1,2})?,)\s|\(|\d-))1 (\d{3})\b(?!\s(?:feet|miles|men|pounds|yards))/g, '1$1')   // "in 1 843"
  .replace(/(\p{Ll}{2},)(?=\p{Ll}{3,}(?![\p{L}]))/gu, '$1 ');
