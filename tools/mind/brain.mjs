// How the archive reads (tools/mind/night.mjs runs it each night): pure functions, no network, no clock, no chance.
// It finds the sentences worth keeping in a book, the names and subjects a book is about, what joins two books, and what
// it would like to read next. A kept sentence is always the book's own, letter for letter.
export const plain = value => String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const tokens = value => plain(value).split(' ').filter(Boolean);
export const idOf = value => plain(value).replace(/ /g, '-').slice(0, 60);
const STOP = new Set('a an the and or but nor so yet if then than that this these those there here where when while what which who whom whose why how of in on at to from by with without into onto over under up down off through across after before during until against between among as for is are was were be been being am do does did have has had having can could will would shall should may might must i me my we us our you your he him his she her it its they them their one ones not no very more most much many some any all each every other such only also even now upon own same too said says made make made him thus however therefore whether both either two three four five first second last great little good old new long part way time day days year years men man people thing things'.split(' '));
export const keywords = value => tokens(value).filter(word => word.length > 2 && !STOP.has(word));

// Old books hold cruel and ugly passages. The archive reads past them; it does not repeat them on the site.
const UGLY = /\b(?:negro\w*|nigg\w*|savages?|barbarian\w*|coolie\w*|half-?breeds?|squaws?|kaffir\w*|heathens?|inferior races?|superior races?|aryan\w*|jew(?:s|ish|ess)?|semit\w*|race suicide|eugenic\w*|slaves?|slavery|rap(?:e|ed|ist)|ravish\w*|harlot\w*|whor\w*|prostitut\w*|naked\w*|nud(?:e|ity)|breasts?|sexual\w*|genital\w*|phall\w*|semen|menstru\w*|castrat\w*|copulat\w*|incest\w*|suicid\w*|murder\w*|massacre\w*|butcher(?:ed|y)|behead\w*|tortur\w*|mutilat\w*|disembowel\w*|flay\w*|corpses?|cannibal\w*|lunatics?|idiots?|imbecile\w*|cripple\w*|stab\w*|kill(?:ed|ing|s)?|slain|slaughter\w*|bloodshed|hang(?:ed|ing)|burn(?:ed|t) (?:alive|at the stake)|infanticide|syphil\w*)\b/i;
// Names of peoples and languages are not subjects of their own.
export const demonym = name => /(?:ese|ish|ians?|eans?|mans?|ites?|ists?)$|^(?:French|Dutch|Greeks?|Arabs?|Turks?|Hindus?|Saxons?|Romans?|Buddhists?)$/.test(name.trim());
// Verse, stories and sermons are read for other things than finds.
export const factual = text => !/\b(?:fiction|novels?|econom\w*|politic\w*|financ\w*|labou?r|taxation|socialis\w*|capitalis\w*|poe(?:ms?|try|tical)|verses?|ballads?|songs?|lyrics?|drama|plays|comed\w+|juvenile|tales? of|stories for|sermons?|hymns?|devotion\w*|meditations|prayers?|salvation|romance|fairy tales|humou?r|satire|allegor\w*|pilgrim|paradise|gospel|ethics|morals?|speeches|genealog\w*|biography|letters of|school readers?|catechism|tracts?|cook ?books?|price|laws? of|digest)\b/i.test(text);
export const kind = text => !UGLY.test(text);

// ---------- what ordinary English looks like, learned from the books already on the shelf ----------
export function learnWords(books) {
  const seen = new Map(), low = new Map(); let chapters = 0;
  for (const book of books) for (const chapter of book.chapters) {
    chapters++; const here = new Set();
    for (const [type, text] of chapter.b) if (type === 'p' && typeof text === 'string') for (const word of text.match(/\p{L}+/gu) || []) { const w = plain(word); here.add(w); if (word[0] !== word[0].toUpperCase()) low.set(w, (low.get(w) || 0) + 1); }
    for (const word of here) seen.set(word, (seen.get(word) || 0) + 1);
  }
  return { rare: word => Math.log((chapters + 1) / ((seen.get(word) || 0) + 1)), knows: word => (seen.get(word) || 0) > 2, common: word => (low.get(word) || 0) > 2 };
}
// How cleanly a scan was read by the machine that made its text: the share of its words that are words.
export function cleanness(book, words) {
  let good = 0, all = 0;
  for (const chapter of book.chapters) for (const [type, text] of chapter.b) if (type === 'p') for (const word of text.match(/\b\p{Ll}{3,}\b/gu) || []) { all++; if (words.knows(plain(word))) good++; }
  return all ? good / all : 0;
}

// ---------- sentences ----------
const SHORT = /\b(?:Mr|Mrs|Dr|St|Sir|Rev|Prof|Capt|Col|Gen|Esq|No|Nos|Vol|vol|Fig|fig|cf|ch|Ch|chap|p|pp|e\.g|i\.e|viz|etc|ed|A\.D|B\.C|[A-Z])\.$/;
export function sentences(text) {
  const out = []; let from = 0;
  for (const mark of text.matchAll(/[.!?]["”’')\]]*\s+(?=["“‘'(]?\p{Lu})/gu)) { const end = mark.index + mark[0].trimEnd().length; if (SHORT.test(text.slice(from, mark.index + 1))) continue; out.push(text.slice(from, end)); from = mark.index + mark[0].length; }
  out.push(text.slice(from)); return out.filter(Boolean);
}
const LOOSE = /^["“‘']?(?:But|And|Or|Nor|For|So|Yet|Thus|Hence|Therefore|However|Moreover|Such|This|That|These|Those|It|He|She|They|Him|His|Her|Their|Its|We|I|Here|There|Then|Again|Still|Now|The (?:latter|former|same|above|following|author|writer|other|others|second|third|next|first of)|In (?:this|that|these|those|the (?:same|latter|former|following|preceding|next))|At this|On this|Of (?:this|these|those)|To this|With this|From this|By this|As (?:to|we|I|for|has)|Both|Another|Other|If|Which|Who|What|One of (?:them|these)|Some of|Most of|All (?:this|these|of)|You|Your|My|Our|Let|See|Note)\b/;
const POINTS = /\. —|\b(?:see (?:also )?(?:p|pp|fig|plate|chap|page|note)|ibid|op\. cit|loc\. cit|figs?\.|plates? [IVXLC\d]|vol\. |p\. \d|pp\. |chap\.|chapter|appendix|foregoing|aforesaid|above.mentioned|preceding|following (?:page|pages|chapter|list|table)|the present (?:work|volume|writer|author|chapter)|footnote|frontispiece|edition|reader)\b/i;
const SPARK = /\b(?:secret|hidden|strange|curious|singular|marvel\w*|wonder\w*|ancient|oldest|earliest|first|discover\w*|invent\w*|buried|lost|forgotten|legend\w*|tradition\w*|custom\w*|believed|supposed|superstition\w*|magic\w*|charm\w*|sacred|temple\w*|tomb\w*|treasure\w*|stars?|sun|moon|planets?|comet\w*|dream\w*|ghost\w*|spirits?|gods?|goddess\w*|kings?|queen\w*|gold\w*|silver|crystal\w*|mirror\w*|bells?|wells?|towers?|walls?|caves?|labyrinth\w*|maze\w*|cipher\w*|symbol\w*|serpent\w*|dragon\w*|birds?|bees?|roses?|gardens?|trees?|bread|wine|fire|lamps?|clocks?|engine\w*|machine\w*|instrument\w*|colours?|feast\w*|festival\w*|midnight|dawn|never|always|every|thousand|hundred|centur\w+)\b/gi;
const words8 = text => (text.match(/\S+/g) || []).length;
// How good a sentence is to keep: 0 when it cannot stand alone, is badly scanned, or is not fit to repeat.
export function worth(text, words) {
  if (text.length < 80 || text.length > 290 || !/^["“‘']?\p{Lu}\p{Ll}/u.test(text) || !/[.!?]["”’']?$/.test(text) || /\.\.|…$/.test(text)) return 0;
  if (LOOSE.test(text) || POINTS.test(text) || !kind(text)) return 0;
  if (/[|\\^~*_<>{}\[\]£§¶©®™•■=+¬]|\b[A-Z]\d|\d[A-Za-z]{2,}\d|[a-z][A-Z]|\b[b-hj-z]\b(?![.'’])|\s[,;:.]|[.,]{2}|[a-z]\d|\b\p{Lu}{2,}\b\s\p{Lu}{2,}/u.test(text) || /["“] \p{L}[^"”]*["”]|\?[,;]/u.test(text) || (text.match(/["“”]/g) || []).length % 2 || (text.match(/\(/g) || []).length !== (text.match(/\)/g) || []).length) return 0;
  if (/\b(?:thou|thee|thy|thine|hath|doth|alas|oh|ye|amen)\b|\bO[ ,!]|!.*!|, (?:In|And|To|Of|The|Or|That|From) /i.test(text.replace(/, (?:in|and|to|of|the|or|that|from) /g, ', '))) return 0;
  const lower = text.match(/(?<![\p{L}'’-])\p{Ll}[\p{L}]*/gu) || [], known = lower.filter(word => words.knows(plain(word))).length;
  if (lower.length < 8 || known < lower.length) return 0;
  if (/\b(?:he|she|him|his|her|they|them|their)\b/i.test(text) && !/\p{Lu}\p{Ll}{2,}/u.test(text.slice(1).replace(/\b(?:He|She|They)\b/g, ''))) return 0;
  const rare = keywords(text).map(words.rare).sort((a, b) => b - a).slice(0, 5), sparks = new Set((text.match(SPARK) || []).map(plain)).size, names = (text.slice(1).match(/(?<=[a-z,;] )\p{Lu}\p{Ll}{2,}/gu) || []).length, length = words8(text);
  if (sparks + names < 2) return 0;
  return rare.reduce((a, b) => a + Math.min(b, 5), 0) / 5 + Math.min(sparks, 4) * 1.1 + Math.min(names, 3) * .55 + (/\b1[0-8]\d\d\b|\b\d+ (?:feet|miles|years|days)\b/.test(text) ? .7 : 0) - Math.abs(length - 27) * .05 - (/\b(?:I|we|my|our|me|us)\b/.test(text) ? 1.6 : 0) - (/;.*;/.test(text) ? .8 : 0) - (/\b(?:God|Christ\w*|souls?|sins?|sinful|righteous\w*|salvation|pray\w*|virtue\w*|vices?|duty)\b/.test(text) ? 1.6 : 0) - ((text.match(/,/g) || []).length > 5 ? 1.5 : 0) - (/\b(?:must|ought|should|shall)\b/.test(text) ? .7 : 0);
}
// The best sentences of a stretch of chapters, spread out so one page does not give them all.
export function bestOf(book, words, { from = 0, to = book.chapters.length, most = 24 } = {}) {
  const found = [];
  for (let c = from; c < to; c++) book.chapters[c].b.forEach(([type, text], b) => { if (type !== 'p' || text.length > 6000) return; for (const q of sentences(text)) { const score = worth(q, words); if (score > 0) found.push({ c, b, q, score }); } });
  found.sort((a, b) => b.score - a.score || a.c - b.c || a.b - b.b);
  const taken = [], perChapter = new Map();
  for (const item of found) {
    if (taken.length >= most) break;
    if (taken.some(other => other.c === item.c && Math.abs(other.b - item.b) < 4) || (perChapter.get(item.c) || 0) >= Math.max(2, Math.ceil(most / Math.max(1, to - from)) + 1)) continue;
    const mine = new Set(keywords(item.q)); if (taken.some(other => keywords(other.q).filter(word => mine.has(word)).length > mine.size * .4)) continue;
    taken.push(item); perChapter.set(item.c, (perChapter.get(item.c) || 0) + 1);
  }
  return taken;
}

// ---------- names and subjects ----------
const NOT_NAMES = new Set('god lord king queen sir mr mrs dr st saint english british french german american greek roman latin italian spanish dutch russian england france germany america europe christian christians church bible january february march april may june july august september october november december monday tuesday wednesday thursday friday saturday sunday north south east west northern southern eastern western chapter book part vol volume page fig plate professor captain colonel general prince princess emperor bishop pope father mother brother sister nature heaven earth sun moon state states government city town street river lake mount society museum university college institute press company court house great new old holy royal majesty lady duke earl count baron act law table note appendix index contents preface introduction greeks romans jews jewish hebrew hebrews london paris oxford cambridge york boston century middle ages age testament scripture scriptures gospel john william george henry james charles thomas robert edward richard david joseph peter paul mary elizabeth samuel daniel sons son miss gentlemen esq indians indian india africa asia thou thee thy christ jesus prof mss lat eng plates figs illustration illustrations'.split(' '));
export function names(book, words) {
  const count = new Map();
  book.chapters.forEach((chapter, c) => chapter.b.forEach(([type, text], b) => {
    if (type !== 'p') return;
    for (const m of text.matchAll(/(?<=[\p{Ll},;]\s)(?:\p{Lu}\p{Ll}{2,}(?:\s(?:of|the|de|van|von)(?=\s\p{Lu}))?\s?){1,3}(?![\p{L}])/gu)) {
      const parts = m[0].trim().split(' '); while (parts.length && NOT_NAMES.has(plain(parts[0])) && parts.length > 1 && /^(?:Sir|Mr|Mrs|Dr|Professor|King|Queen|Lord|Lady|Captain|Saint|St|Pope|Bishop|Emperor|Prince|Duke|Earl)$/.test(parts[0])) parts.shift();
      const name = parts.join(' '), key = plain(name); if (key.length < 4 || NOT_NAMES.has(key) || /^(?:of|the|de|van|von) | (?:of|the|de|van|von)$/i.test(name)) continue;
      if (parts.length === 1 && words.common(key)) continue;
      const at = count.get(key) || { name, n: 0, at: [] }; at.n++; if (at.at.length < 40) at.at.push([c, b]); count.set(key, at);
    }
  }));
  return count;
}
export function subjectsIn(book, subjects) {
  const count = new Map();
  book.chapters.forEach((chapter, c) => chapter.b.forEach(([type, text], b) => { if (type !== 'p') return; const line = ' ' + plain(text) + ' '; for (const [key, name] of subjects) if (line.includes(' ' + key + ' ') || line.includes(' ' + key + 's ')) { const at = count.get(key) || { name, n: 0, at: [] }; at.n++; if (at.at.length < 40) at.at.push([c, b]); count.set(key, at); } }));
  return count;
}
// The clearest sentence of a book about one idea.
export function about(book, key, places, words) {
  let best = null;
  for (const [c, b] of places) for (const q of sentences(book.chapters[c]?.b[b]?.[1] || '')) { if (!(' ' + plain(q) + ' ').includes(' ' + key)) continue; const score = worth(q, words); if (score > 0 && (!best || score > best.score)) best = { c, b, q, score }; }
  return best;
}
// Books a book speaks of by title: “in his ‘Natural Magic’”.
export function cited(book) {
  const found = new Map();
  book.chapters.forEach((chapter, c) => chapter.b.forEach(([type, text], b) => { if (type !== 'p') return; for (const m of text.matchAll(/(\p{Lu}\p{Ll}{3,})(?:['’]s?|,? in (?:his|her)(?: \w+)?)\s(?:work,? )?[“"‘]((?:\p{Lu}[\p{L}'’]+)(?:\s[\p{L}'’]+){1,7})[,.]?[”"’]/gu)) { const key = plain(m[2]); if (keywords(m[2]).length < 2 || key.length > 60) continue; const at = found.get(key) || { title: m[2], author: m[1], n: 0, c, b }; at.n++; found.set(key, at); } }));
  return [...found.values()].sort((a, b) => b.n - a.n);
}
// A short name for a find when no thinker gives one: the rarest name or subject in it.
export function headOf(q, ideas, words) {
  const line = ' ' + plain(q) + ' ', known = ideas.filter(idea => line.includes(' ' + idea.id.replace(/-/g, ' ') + ' ')).sort((a, b) => a.n - b.n)[0];
  if (known) return known.name[0].toUpperCase() + known.name.slice(1);
  const named = (q.slice(1).match(/(?<=[\p{Ll},;]\s)(?:\p{Lu}\p{Ll}{3,}\s?){1,3}/gu) || []).map(text => text.trim()).filter(text => !NOT_NAMES.has(plain(text)) && !words.common(plain(text)) && !demonym(text))[0]; return named || '';
}
// The map: ideas that turn up in at least `least` books, the telling ones first (not those in every book).
export function mapOf(shelf, { least = 3, most = 90 } = {}) {
  const ideas = new Map();
  for (const { slug, ideas: own } of shelf) for (const [key, at] of own) { const idea = ideas.get(key) || { id: idOf(key), key, name: at.name, n: 0, books: {} }; idea.n += at.n; idea.books[slug] = at; ideas.set(key, idea); }
  const all = [...ideas.values()].filter(idea => Object.keys(idea.books).length >= least);
  // “Plutarch” and “Plutarch's Lives” are one idea: the shorter stands for both
  return all.map(idea => { const wide = Object.keys(idea.books).length; return { ...idea, weight: Math.sqrt(idea.n) * Math.log(1 + shelf.length / wide) * (wide > shelf.length * .75 ? .4 : 1) }; }).sort((a, b) => b.weight - a.weight).filter((idea, i, list) => !list.slice(0, i).some(other => other.key.split(' ').includes(idea.key) || idea.key.split(' ').includes(other.key) || other.key + 's' === idea.key || idea.key + 's' === other.key)).slice(0, most);
}
// How well a book suits this library: how much it says about ideas the archive knows, and how little of it is talk (a
// story is mostly people speaking). `about` is what it was picked for; a book that hardly mentions it is not about it.
export function suits(book, ideas, term) {
  let size = 0, talk = 0, hits = 0, named = 0, paragraphs = 0; const touched = new Set(), wanted = plain(term), keys = ideas.map(idea => idea.key).filter(key => !demonym(key));
  for (const chapter of book.chapters) for (const [type, text] of chapter.b) { if (type !== 'p') continue; paragraphs++; if (/^["“]|\b(?:said|asked|cried|replied|exclaimed) (?:he|she|the|\p{Lu})/u.test(text)) talk++; const line = ' ' + plain(text) + ' '; size += line.split(' ').length; if (line.includes(' ' + wanted)) named++; for (const key of keys) if (line.includes(' ' + key + ' ')) { hits++; touched.add(key); } }
  return { talk: talk / Math.max(1, paragraphs), named, touched: touched.size, score: touched.size + Math.min(30, hits / size * 2500) + Math.min(12, named / 4) - talk / Math.max(1, paragraphs) * 120 };
}
