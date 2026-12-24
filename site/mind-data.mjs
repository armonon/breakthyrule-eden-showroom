// What the archive's own reading left behind (site/data/mind/, written each night by tools/mind/night.mjs), and how a
// question is answered from it: only with real sentences out of real books, or not at all.
import { books, book } from '/site/reading-data.mjs?v=rr597aca101a';
const kept = new Map();
const json = (file, options) => fetch('/site/data/mind/' + file, options).then(answer => { if (!answer.ok) throw new Error('unavailable'); return answer.json(); });
const once = (key, get) => { if (!kept.has(key)) kept.set(key, get().catch(error => { kept.delete(key); throw error; })); return kept.get(key); };
export const state = () => once('state', () => json('state.json', { cache: 'no-cache' }));
export const part = name => once(name, async () => json(`${name}.json?v=${(await state()).at}`));
export const readBooks = () => part('books').catch(() => []);
export const readCovers = () => part('covers').catch(() => ({}));
// People's votes and wishes (server/mind/mind.mjs). Nothing is sent without a press of a button.
export const said = () => fetch('/api/mind').then(answer => { if (!answer.ok || !/json/.test(answer.headers.get('content-type') || '')) throw new Error('unavailable'); return answer.json(); });
export async function tell(body) {
  const answer = await fetch('/api/mind', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), value = await answer.json().catch(() => ({}));
  if (!answer.ok || !value.ok) throw new Error(value.error || 'The archive could not be reached. Try again in a moment.');
  return value;
}

// ---------- asking ----------
const SMALL = new Set('a an the and or but of in on at to from by with without about into is are was were be been do does did have has had can could will would should may might must what which who whom whose why how when where that this these those it its they them their there i me my we us our you your he she his her tell know say said any some all please explain describe mean means meaning happened happen called old ancient people book books thing things many much more most ever'.split(' '));
const plain = value => String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[’']s\b/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const stem = word => { let root = word.length > 3 ? word.replace(/ies$/, 'y').replace(/(?<![siu])s$/, '') : word; if (root.length > 5) root = root.replace(/(?:ing|ed|e)$/, ''); return root; };
export const terms = question => [...new Set(plain(question).split(' ').filter(word => word.length > 2 && !SMALL.has(word)).map(stem))].slice(0, 8);
// Old books hold cruel words; they are not repeated in an answer (the nightly reader has the longer list: brain.mjs).
const ROUGH = /\b(?:savages?|negro\w*|nigg\w*|barbarian\w*|coolie\w*|squaws?|heathens?|half-?breeds?|inferior races?|jew(?:s|ish|ess)?|slaves?|idiots?|lunatics?|harlot\w*|prostitut\w*|naked\w*|rap(?:e|ed)|murder\w*|suicid\w*|sexual\w*)\b/i;
const cut = text => text.split(/(?<=[.!?]["”’]?)\s+(?=["“‘]?\p{Lu})/u);
// Every sentence that speaks of the question's words, best first; `sources` = [{ slug, title, author, lines: [[c, b, text]] }]
export function answer(question, sources, most = 5) {
  const wanted = terms(question); if (!wanted.length) return [];
  const tests = wanted.map(word => new RegExp('(?<![a-z])' + word + (word.length > 3 ? '[a-z]{0,4}' : 's?') + '(?![a-z])')), found = [], counts = wanted.map(() => 0); let all = 0;
  for (const source of sources) for (const [c, b, text] of source.lines) {
    all++; const low = plain(text), here = tests.map(test => test.test(low)); here.forEach((yes, i) => { if (yes) counts[i]++; }); if (!here.some(Boolean)) continue;
    const parts = cut(text); for (let i = 0; i < parts.length; i++) { const q = parts[i], line = plain(q), has = tests.map(test => test.test(line)); if (has.some(Boolean) && !ROUGH.test(q) && q.length > 40 && q.length < 420) found.push({ source, c, b, q, has, near: here }); }
  }
  // a word in none of the books cannot be answered; rare words weigh more than common ones
  const weight = counts.map(n => Math.log((all + 1) / (n + 1)) + .2), total = weight.reduce((a, b) => a + b, 0), books = new Map();
  if (counts.some((n, i) => !n && weight[i] > total * .34)) return [];
  for (const item of found) item.score = (item.has.reduce((n, yes, i) => n + (yes ? weight[i] : item.near[i] ? weight[i] * .5 : 0), 0)) / total - (/^(?:But|And|He|She|It|They|This|That|These|Those|His|Her)\b/.test(item.q) ? .12 : 0) - (/[|\\^~_¬]|[,;:][,;:]|\bp\. \d/.test(item.q) ? .3 : 0) + (item.q.length > 70 && item.q.length < 280 ? .08 : 0);
  const out = [];
  for (const item of found.filter(item => item.score > .7 && (wanted.length < 2 || item.near.filter(Boolean).length > 1)).sort((a, b) => b.score - a.score)) { const n = books.get(item.source.slug) || 0; if (n > 1) continue; books.set(item.source.slug, n + 1); out.push(item); if (out.length === most) break; }
  return out;
}
let shelf = null;
export function sources(onStep) {
  return shelf ||= (async () => {
    const list = await books(), out = []; let done = 0;
    for (let i = 0; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).map(async entry => { try { const data = await book(entry.slug); out.push({ slug: entry.slug, title: entry.title, author: entry.author, lines: data.chapters.flatMap((chapter, c) => chapter.b.flatMap((block, b) => block[0] === 'p' ? [[c, b, block[1]]] : [])) }); } catch {} onStep?.(++done, list.length); }));
    const known = await readBooks(), memory = await part('memory').catch(() => []), now = (await state()).now;
    for (const item of [...known, now].filter(Boolean)) out.push({ slug: item.slug, title: item.title, author: item.author, lines: [...memory.filter(find => find.slug === item.slug).map(find => [find.c, find.b, find.q]), ...(item.ideas || []).map(idea => [idea[3], idea[4], idea[5]])] });
    if (!out.length) throw new Error('unavailable'); return out;
  })().catch(error => { shelf = null; throw error; });
}
