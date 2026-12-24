#!/usr/bin/env node
// One night of the archive's own reading (the Library page's “The mind” tab). Reads a stretch of a public domain book,
// keeps its best sentences word for word, joins them to what it read before, decides what it wants to read next, looks
// for new books and, now and then, proposes a new shelf. Everything it learns goes to site/data/mind/. Run by
// .github/workflows/archive-mind.yml every night, or by hand:   node tools/mind/night.mjs [--dry]
// What visitors asked and voted for, and which shelves the owner allowed, come from /api/mind (server/mind/mind.mjs).
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as brain from './brain.mjs';
import { wake, choose } from './thinker.mjs';
import { bookFromText } from '../../site/reading-data.mjs';
import { ask, titleOf, authorOf, one, isBook, OPEN, fold } from '../site/open-scans.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), out = join(root, 'site/data/mind'), SITE = process.env.MIND_SITE || 'https://breakthyrule.com', dry = process.argv.includes('--dry');
const read = (path, other) => { try { return JSON.parse(readFileSync(join(root, path), 'utf8')); } catch (error) { if (other !== undefined && error.code === 'ENOENT') return other; throw error; } };
const SITTING = 60000, FINDS = 6, { plain, idOf, kind } = brain;
const tidy = author => String(author || '').replace(/^d\.? /, '').replace(/\s+/g, ' ').trim();
const clean = title => titleOf(title).replace(/\s*[:;,]?\s*$/, ''), say = text => console.log(text);

export async function night({ now = Date.now(), fetcher = fetch, find = ask, mind = undefined } = {}) {
  const shelfList = read('site/data/reading/index.json').books, shelf = shelfList.map(entry => ({ ...entry, ...read(`site/data/reading/${entry.slug}.json`) })), words = brain.learnWords(shelf);
  const state = read('site/data/mind/state.json', { nights: 0, now: null, wants: [], shelves: [], tried: [] }), diary = read('site/data/mind/diary.json', []), memory = read('site/data/mind/memory.json', []), known = read('site/data/mind/books.json', []), arrivals = read('site/data/mind/arrivals.json', []);
  const topics = read('site/data/topics.json').topics, headings = read('tools/site/open-shelves.json');
  const thinker = mind === undefined ? await wake() : mind, page = { n: state.nights + 1, at: now, finds: [], links: [], wants: [], arrivals: [], back: [], by: thinker ? 'Gemma' : 'rules' };

  // ---------- what people said since last night ----------
  let heard = { votes: {}, asks: [], decisions: {} };
  try { const answer = await fetcher(SITE + '/api/mind', { signal: AbortSignal.timeout(20000) }); if (answer.ok) heard = { ...heard, ...await answer.json() }; } catch { say('No word from visitors tonight.'); }
  for (const want of state.wants) { const votes = Math.min(200, Number(heard.votes[want.id]) || 0); want.votes = votes; want.weight = want.weight * .93; }
  for (const { q, n } of heard.asks.slice(0, 60)) { const term = String(q).slice(0, 60), id = idOf(term); if (id.length < 3 || !kind(term) || state.wants.some(want => want.id === id) || (state.answered || []).includes(id)) continue; state.wants.push({ id, term, kind: 'asked', weight: 6 + Math.min(4, n || 1), votes: 0, from: [] }); }
  for (const proposal of state.shelves) if (proposal.status === 'waiting' && heard.decisions[proposal.id]) { proposal.status = heard.decisions[proposal.id] === 'yes' ? 'open' : 'declined'; if (proposal.status === 'open') { proposal.opened = now; page.opened = { id: proposal.id, title: proposal.title, n: proposal.n }; } else rmSync(join(out, 'shelves', proposal.id + '.json'), { force: true }); }

  // ---------- subjects and names of every book it knows ----------
  const subjects = new Map(Object.values(headings).flat().filter(term => term.length > 4 && !/[(,]/.test(term)).map(term => [plain(term), words.common(plain(term)) || term.includes(' ') ? term : term[0].toUpperCase() + term.slice(1)]));
  const ideasOf = book => new Map([...[...brain.names(book, words)].filter(([, at]) => at.n > 2 && kind(at.name)), ...[...brain.subjectsIn(book, subjects)].filter(([, at]) => at.n > 1)]);
  const minds = shelf.map(book => ({ slug: book.slug, book, ideas: ideasOf(book) }));
  const past = known.map(book => ({ slug: book.slug, ideas: new Map(book.ideas.map(([key, name, n, c, b, q]) => [key, { name, n, quote: { c, b, q } }])) }));
  const titleFor = slug => { const entry = shelfList.find(b => b.slug === slug) || known.find(b => b.slug === slug) || (state.now?.slug === slug ? state.now : null); return entry ? { slug, title: entry.title, author: entry.author } : { slug, title: slug, author: '' }; };
  const quoteFor = (mindOf, key) => { const at = mindOf.ideas.get(key); if (!at) return null; if (at.quote === undefined) at.quote = brain.about(mindOf.book, key, at.at, words); return at.quote; };
  let ideas = brain.mapOf([...minds, ...past]);
  if (!state.wants.length) for (const idea of ideas.filter(idea => idea.n > 12 && subjects.has(idea.key) && Object.keys(idea.books).length <= 9).slice(0, 14)) state.wants.push({ id: idea.id, term: idea.name, kind: 'idea', weight: 2 + idea.weight / 20, votes: 0, from: Object.keys(idea.books).slice(0, 4) });

  // ---------- choosing a book, when the last one is finished ----------
  const scans = async term => { // open scans whose title or catalogue heading names it
    const quoted = '"' + plain(term) + '"', docs = await find(`(title:${quoted} OR subject:${quoted})` + OPEN, 120), key = fold(term), rows = [], seen = new Set();
    for (const doc of docs) { const title = clean(doc.title), author = tidy(authorOf(doc.creator)), id = doc.identifier, mark = fold(title).split(' ').slice(0, 6).join(' '); const filed = [].concat(doc.subject || []).flatMap(item => String(item).split(';')).some(item => (' ' + fold(item) + ' ').includes(' ' + key + ' ')), named = (' ' + fold(title) + ' ').includes(' ' + key + ' ') || (' ' + fold(title) + ' ').includes(' ' + key + 's ');
      if (!title || seen.has(mark) || !isBook(id, title) || !kind(title) || /[\[\]©]|\?{2}|journal/i.test(title) || !brain.factual(title + ' ; ' + [].concat(doc.subject || []).join(' ; ')) || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(id) || !(filed || named)) continue; seen.add(mark); rows.push(Object.assign([id, title, author, Number(doc.year) || 0], { ours: [].concat(doc.subject || []).flatMap(item => String(item).split(';')).some(item => subjects.has(plain(item))) || [...subjects.keys()].some(key => (' ' + plain(title) + ' ').includes(' ' + key + ' ')) })); }
    return rows;
  };
  // the Library's own shelves first: every book there has been looked over already
  const DULL = new Set(['money', 'propaganda', 'media', 'political-thought', 'scripture', 'habits', 'journaling', 'philosophy', 'meditation', 'contested-history']), vetted = Object.keys(headings).filter(topic => !DULL.has(topic)).flatMap(topic => read(`site/data/shelves/${topic}.json`, []));
  const nearby = term => { const key = plain(term); return vetted.filter(([, title]) => { const line = ' ' + plain(title.split(/[:;]/)[0]) + ' '; return (line.includes(' ' + key + ' ') || line.includes(' ' + key + 's ')) && brain.factual(title) && kind(title); }); };
  const textOf = async id => { for (let go = 0; go < 3; go++) { if (go) await new Promise(done => setTimeout(done, 4000 * go)); for (const url of [`${SITE}/api/book-text?ia=${encodeURIComponent(id)}`, `https://archive.org/download/${id}/${id}_djvu.txt`]) try { const answer = await fetcher(url, { signal: AbortSignal.timeout(45000) }); if (answer.ok) { const text = await answer.text(); if (text.length > 20000 && !/^\s*<(?:!doctype|html)/i.test(text)) return text; } } catch {} } return ''; };
  const bookOf = async about => { const raw = await textOf(about.scan); if (!raw) return null; try { return bookFromText(about.slug, raw, { title: about.title, author: about.author, scan: about.scan, ocr: true }); } catch { return null; } };
  const done = new Set([...known.map(book => book.scan), ...shelfList.map(book => book.scan), ...(state.tried || [])]), had = new Set([...known, ...shelfList].map(book => plain(book.title).split(' ').slice(0, 5).join(' ')));
  let book = null; const rank = brain.mapOf([...minds, ...past]);
  if (state.now) { book = await bookOf(state.now); if (!book && ++state.now.missed > 3) { page.back.push({ title: state.now.title, why: 'its text could not be fetched any more' }); state.now = null; } }
  if (!state.now) {
    let tries = 0;
    for (const want of [...state.wants].sort((a, b) => b.weight + b.votes * 2 - a.weight - a.votes * 2).slice(0, 8)) {
      if (state.now || tries >= 9) break; let best = null;
      let rows = nearby(want.term); if (rows.length < 3) try { rows = [...rows, ...(await scans(want.term)).filter(row => row.ours)]; } catch { continue; }
      want.found = rows.length; if (!rows.length) { want.weight *= .3; continue; }
      for (const [scan, title, writer, year] of rows.filter(row => !done.has(row[0]) && !had.has(plain(row[1]).split(' ').slice(0, 5).join(' '))).slice(0, 5)) {
        tries++; const author = tidy(writer);
        const about = { slug: 'ia-' + scan, scan, title, author, year, why: want.kind === 'asked' ? `a visitor asked about ${want.term}` : want.kind === 'cited' ? `another book quoted it` : `${want.term} kept coming up`, want: want.term, chapter: 0, read: 0, missed: 0 }, text = await bookOf(about);
        if (!text) { page.back.push({ title, why: 'its text could not be fetched' }); continue; }
        done.add(scan); state.tried = [...(state.tried || []), scan].slice(-400); const size = text.words ?? text.chapters.reduce((n, c) => n + c.b.reduce((m, block) => m + String(block[1]).split(' ').length, 0), 0), neat = brain.cleanness(text, words);
        if (size < 18000 || size > 260000) { page.back.push({ title, why: size < 18000 ? 'it was too short' : 'it was too long' }); continue; }
        if (neat < .9 || brain.bestOf(text, words, { most: 12 }).length < 8) { page.back.push({ title, why: 'the scan was too smudged to trust its words' }); continue; }
        const fit = brain.suits(text, rank, want.term); if (process.env.MIND_VERBOSE) say(`   ${title.slice(0, 60)}: ${JSON.stringify(fit)}`);
        if (fit.talk > .16 || fit.named < 5 || fit.touched < 10) { page.back.push({ title, why: fit.talk > .16 ? 'it was a story, not a source' : `it had little to say about ${want.term}` }); continue; }
        if (!best || fit.score > best.fit.score) { if (best) state.tried = state.tried.filter(item => item !== best.about.scan); best = { text, about, size, fit }; } else state.tried = state.tried.filter(item => item !== scan); // good, but not tonight's: it may be picked another night
      }
      if (best) { book = best.text; state.tried = [...state.tried, best.about.scan]; state.now = { ...best.about, words: best.size, chapters: book.chapters.length, started: now }; state.wants = state.wants.filter(item => item !== want); state.answered = [...(state.answered || []), want.id].slice(-300); }
      if (!state.now) want.weight *= .6;
    }
  }

  // ---------- reading ----------
  if (state.now && book) {
    const at = state.now, count = chapter => chapter.b.reduce((n, block) => n + String(block[1]).split(' ').length, 0), from = at.chapter; let to = from, taken = 0;
    while (to < book.chapters.length && (taken < SITTING || book.chapters.slice(to).reduce((n, c) => n + count(c), 0) < 12000)) taken += count(book.chapters[to++]);
    const slice = { chapters: book.chapters.map((chapter, i) => i >= from && i < to ? chapter : { t: chapter.t, b: [] }) }, own = ideasOf(book), ideasNow = ideasOf(slice);
    const candidates = brain.bestOf(book, words, { from, to, most: 24 }); let picks = null;
    if (thinker) try { picks = await choose(thinker, at, candidates, FINDS); } catch (error) { say('The thinker gave up: ' + error.message); page.by = 'rules'; }
    // by rule: the best ones, no two under one name
    const byRule = list => { const got = [], named = new Set(); for (const item of list) { const head = brain.headOf(item.q, ideas, words); if ((head && named.has(head)) || got.length >= FINDS) continue; named.add(head); got.push({ ...item, head }); } return got; };
    const heads = new Set();
    for (const { c, b, q, head } of picks || byRule(candidates)) { let name = head || brain.headOf(q, ideas, words); if (heads.has(name)) name = ''; heads.add(name); page.finds.push({ id: createHash('sha256').update(at.slug + q).digest('hex').slice(0, 10), slug: at.slug, c, b, q, head: name, ch: book.chapters[c].t.slice(0, 90) }); }
    // what it joins to: the same idea, in the words of a book read before
    const others = [...minds, ...past.filter(item => item.slug !== at.slug)], wide = new Map([...ideasNow.keys()].map(key => [key, others.filter(item => item.ideas.has(key)).length])), used = new Set();
    for (const [key, own2] of [...ideasNow].filter(([key]) => wide.get(key) > 0 && wide.get(key) < others.length * .6 && !brain.demonym(ideasNow.get(key).name) && !/^(?:united states|philip|god)$/.test(key)).sort((a, b) => (subjects.has(b[0]) ? 8 : 1) * b[1].n / (1 + wide.get(b[0])) - (subjects.has(a[0]) ? 8 : 1) * a[1].n / (1 + wide.get(a[0])))) {
      if (page.links.length >= 4) break; const mine = brain.about(book, key, own2.at, words); if (!mine || used.has(mine.q) || page.links.some(link => link.id.slice(0, 5) === idOf(key).slice(0, 5))) continue;
      const other = others.filter(item => item.ideas.has(key) && !page.links.some(link => link.b.slug === item.slug)).sort((a, b) => b.ideas.get(key).n - a.ideas.get(key).n).slice(0, 3).map(item => [item.slug, quoteFor(item, key)]).find(([, quote]) => quote); if (!other) continue; used.add(mine.q);
      page.links.push({ id: idOf(key), name: own2.name, a: { slug: at.slug, c: mine.c, b: mine.b, q: mine.q }, b: { ...titleFor(other[0]), c: other[1].c, b: other[1].b, q: other[1].q } });
    }
    // what it wants next: names this book leans on that no other book has told it about, and books it quotes
    const about = plain(at.title), writer = plain(at.author);
    const fresh = [...ideasNow].filter(([key, item]) => item.n >= 5 && !wide.get(key) && key.length > 4 && !about.includes(key) && !writer.includes(key) && !subjects.has(key) && item.name.split(' ').length <= 3 && !brain.demonym(item.name)).sort((a, b) => b[1].n - a[1].n).slice(0, 3).map(([key, item]) => ({ id: idOf(key), term: item.name, kind: 'name', weight: 3 + Math.min(3, item.n / 12) }));
    const quoted = brain.cited(slice).filter(item => kind(item.title)).slice(0, 2).map(item => ({ id: idOf(item.title), term: item.title, kind: 'cited', weight: 3.4 }));
    for (const want of [...fresh, ...quoted]) { const old = state.wants.find(item => item.id === want.id); if (old) { old.weight += 1; continue; } state.wants.push({ ...want, votes: 0, from: [at.slug] }); page.wants.push(want.term); }
    at.chapter = to; at.read += taken; at.latest = page.finds[0] ? { head: page.finds[0].head, q: page.finds[0].q, c: page.finds[0].c, b: page.finds[0].b } : at.latest;
    page.book = { slug: at.slug, title: at.title, author: at.author, year: at.year, why: from ? '' : at.why }; page.from = from; page.to = to; page.of = book.chapters.length; page.words = taken; page.part = Math.min(1, to / book.chapters.length); at.part = page.part;
    memory.push(...page.finds.map(({ ch, ...find }) => ({ ...find, at: now })));
    if (to >= book.chapters.length) {
      page.finished = true; const top = [...own].map(([key, item]) => [key, item, brain.about(book, key, item.at, words)]).filter(([, , quote]) => quote).sort((a, b) => b[1].n - a[1].n).slice(0, 60);
      const record = { slug: at.slug, scan: at.scan, title: at.title, author: at.author, year: at.year, words: at.words, at: now, why: at.why, finds: memory.filter(item => item.slug === at.slug).length, ideas: top.map(([key, item, quote]) => [key, item.name, item.n, quote.c, quote.b, quote.q]) };
      known.push(record); past.push({ slug: at.slug, ideas: new Map(record.ideas.map(([key, name, n, c, b, q]) => [key, { name, n, quote: { c, b, q } }])) }); state.now = null;
    }
  }

  // ---------- growing: new books for the archive's own shelf, and now and then a new shelf ----------
  ideas = brain.mapOf([...minds, ...past]);
  const have = new Set(arrivals.map(row => row[0])), hunt = page.links.find(link => subjects.has(plain(link.name)))?.name || state.now?.want || page.wants[0] || state.wants[0]?.term || ideas[page.n % ideas.length]?.name;
  if (hunt) try { const rows = (await scans(hunt)).filter(row => !have.has(row[0])).slice(0, 12); arrivals.unshift(...rows); page.arrivals = rows.map(row => row.slice(0, 4)); page.hunt = hunt; } catch {}
  arrivals.splice(400);
  const covered = key => topics.some(topic => (' ' + plain(topic.title + ' ' + (topic.query || '')) + ' ').includes(' ' + key)) || subjects.has(key) || state.shelves.some(item => item.id === idOf(key));
  if (state.shelves.filter(item => item.status === 'waiting').length < 4 && (page.n === 1 || page.n % 3 === 0)) for (const idea of ideas.filter(idea => Object.keys(idea.books).length >= 4 && !brain.demonym(idea.name) && !covered(idea.key)).slice(0, 6)) {
    let rows = []; try { rows = await scans(idea.name); } catch { break; }
    if (rows.length < 30) { state.shelves.push({ id: idea.id, title: idea.name, status: 'thin', n: rows.length }); continue; }
    const from = Object.keys(idea.books); state.shelves.push({ id: idea.id, title: idea.name[0].toUpperCase() + idea.name.slice(1), status: 'waiting', n: rows.length, at: now, books: from.length, why: `${idea.name} turned up in ${from.length} of the books I have read, and no shelf was about it.` }); page.proposed = { id: idea.id, title: idea.name, n: rows.length };
    if (!dry) { mkdirSync(join(out, 'shelves'), { recursive: true }); writeFileSync(join(out, 'shelves', idea.id + '.json'), '[\n' + rows.map(row => JSON.stringify(row)).join(',\n') + '\n]\n'); } break;
  }

  // ---------- writing it down ----------
  const map = ideas.map(idea => ({ id: idea.id, name: idea.name, n: idea.n, books: Object.fromEntries(Object.keys(idea.books).map(slug => { const quote = quoteFor([...minds, ...past].find(item => item.slug === slug), idea.key); return [slug, quote ? [quote.c, quote.b, quote.q] : 0]; })) })).filter(idea => Object.values(idea.books).filter(Boolean).length > 1);
  state.wants = state.wants.filter(want => want.weight > .8 || want.votes).sort((a, b) => b.weight + b.votes * 2 - a.weight - a.votes * 2).slice(0, 24); state.nights = page.n; state.at = now; state.thinker = page.by;
  state.read = { books: known.length, shelf: shelfList.length, words: known.reduce((n, item) => n + item.words, 0) + (state.now?.read || 0), finds: memory.length, ideas: map.length, arrivals: arrivals.length };
  diary.unshift(page); diary.splice(120);
  if (!dry) { mkdirSync(out, { recursive: true }); for (const [name, value] of Object.entries({ state, diary, books: known, map })) writeFileSync(join(out, name + '.json'), JSON.stringify(value) + '\n'); for (const [name, value] of Object.entries({ memory, arrivals })) writeFileSync(join(out, name + '.json'), '[\n' + value.map(row => JSON.stringify(row)).join(',\n') + '\n]\n'); }
  return { page, state, map };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { page, state } = await night();
  say(page.book ? `Night ${page.n}: ${page.book.title}, to ${Math.round(page.part * 100)}%${page.finished ? ', finished' : ''} (${page.words} words, ${page.by})` : `Night ${page.n}: no book tonight`);
  for (const find of page.finds) say(` · ${find.head}: ${find.q}`); for (const link of page.links) say(` ~ ${link.name}: ${link.a.q}\n   ${link.b.title}: ${link.b.q}`); for (const item of page.back) say(` x ${item.title}: ${item.why}`);
  say(` wants ${page.wants.join(', ')} | arrivals ${page.arrivals.length} for ${page.hunt} | proposed ${page.proposed?.title || '-'} | read ${JSON.stringify(state.read)}`);
}
