#!/usr/bin/env node
// The Library's shelves: for each subject on archive.html, the books on it that really open in the page.
//   node tools/site/build-open-shelves.mjs [topic ...]     (needs a network that reaches archive.org; not run by ship.sh)
// Searches are the hand-picked subject headings in tools/site/open-shelves.json. Only scans made by libraries, printed
// before 1931 (public domain) and open to everyone are taken: no lending copies, no visitors' uploads. Written to
// site/data/shelves/<topic>.json as [identifier, title, author, year] rows, most read first, and counts to index.json.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fold, one, titleOf, authorOf, ask, isBook, OPEN } from './open-scans.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), out = join(root, 'site/data/shelves');
const plan = JSON.parse(readFileSync(join(root, 'tools/site/open-shelves.json'), 'utf8')), KEEP = 400;
// Words that name a subject in a catalogue and nothing much in a title (“The Rest Hollow mystery”).
const VAGUE = new Set(['will', 'rest', 'character', 'success', 'press', 'initiation', 'sound', 'proportion', 'journals', 'memoirs', 'personality', 'sensation', 'relaxation', 'nuts', 'bells', 'wells', 'legends', 'visions', 'charms', 'cant', 'gods', 'crowds', 'suggestion', 'state, the', 'ruins', 'parks', 'food', 'dreams of']);
mkdirSync(out, { recursive: true });
const only = process.argv.slice(2), indexFile = join(out, 'index.json');
const index = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, 'utf8')) : { rev: '', topics: {} };
async function shelve([topic, terms]) {
  const any = '(' + terms.map(term => '"' + term + '"').join(' OR ') + ')';
  const base = OPEN;
  // a title that names the subject first, then books catalogued under it, taken in turn so neither buries the other
  const [byTitle, catalogue] = await Promise.all([ask(`title:${any}` + base, 500), ask(`subject:${any}` + base, 1000)]);
  // The search finds a word anywhere in a heading; a book belongs here when a heading really is the subject, or starts
  // with it. Entries with dozens of headings are bags of keywords from the full text, and stories about it are not it.
  const heads = terms.map(fold), stories = ['atlantis', 'folklore-sleep', 'mythology', 'visionary-art'].includes(topic);
  const filed = catalogue.filter(doc => { const list = [].concat(doc.subject || []).flatMap(item => String(item).split(';')); return list.length <= 25 && list.some(item => { const head = fold(item); return heads.some(term => (term.includes(' ') ? term.split(' ').every(word => head.includes(word)) : head === term || head.startsWith(term + ' '))) && (stories || !/\b(?:fiction|juvenile|drama|poetry)\b/.test(head)); }); });
  // a word deep in a long old title says little: the subject has to be in the title proper, or in the catalogue too
  const catalogued = new Set(filed.map(doc => doc.identifier)), words = terms.filter(term => !VAGUE.has(term)).map(term => new RegExp('\\b' + fold(term).replace(/ /g, '\\W+') + '\\b'));
  const named = byTitle.filter(doc => catalogued.has(doc.identifier) || words.some(word => word.test(fold(one(doc.title).split(/[:;]/)[0]).slice(0, 80))));
  const seen = new Set(), ids = new Set(), rows = [];
  const take = doc => {
    const title = titleOf(doc.title), author = authorOf(doc.creator), year = Number(doc.year) || 0;
    const volume = /^(?:v(?:ol(?:ume)?)?\.? ?)?(\d{1,2})$/i.exec(one(doc.volume))?.[1];
    const key = fold(title.split(/[:;]/)[0]).split(' ').slice(0, 7).join(' ') + '|' + (fold(author).split(' ').at(-1) || '') + '|' + (volume || '');
    if (!title || title.length < 3 || ids.has(doc.identifier) || seen.has(key) || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(doc.identifier) || rows.length >= KEEP || /[\[\]©]|\?{2}/.test(title)) return;
    if (!isBook(doc.identifier, title)) return;
    if (/\bcatalog(?:ue)?s?\b/i.test(title) && !(topic === 'lost-libraries' && /manuscripts?/i.test(title))) return;
    if (topic === 'fasting' && /\b(?:austria|hungary|political|parliament|reichstag|worms)\b/i.test(title)) return;
    if (topic === 'labyrinths' && /\b(?:ear|inflammations?|semicircular|serous|suppurat\w*|vestibul\w*|deaf\w*)\b/i.test(title)) return;
    seen.add(key); ids.add(doc.identifier); rows.push([doc.identifier, title + (volume ? ', vol. ' + Number(volume) : ''), author, year]);
  };
  for (let i = 0; i < Math.max(named.length, filed.length * 1); i++) { if (named[i]) take(named[i]); if (filed[i]) take(filed[i]); }
  writeFileSync(join(out, topic + '.json'), '[\n' + rows.map(row => JSON.stringify(row)).join(',\n') + '\n]\n');
  index.topics[topic] = rows.length;
  console.log(topic.padEnd(32), rows.length, '(' + named.length + ' named, ' + filed.length + ' filed)');
}
const todo = Object.entries(plan).filter(([topic]) => !only.length || only.includes(topic));
await Promise.all(Array.from({ length: 4 }, async () => { while (todo.length) await shelve(todo.shift()); }));
const hash = createHash('sha256');
for (const topic of Object.keys(plan)) if (existsSync(join(out, topic + '.json'))) hash.update(readFileSync(join(out, topic + '.json')));
index.rev = hash.digest('hex').slice(0, 10);
index.topics = Object.fromEntries(Object.keys(plan).filter(topic => index.topics[topic]).map(topic => [topic, index.topics[topic]]));
const every = new Set(Object.keys(index.topics).flatMap(topic => JSON.parse(readFileSync(join(out, topic + '.json'), 'utf8')).map(row => row[0])));
index.books = every.size;
const groups = JSON.parse(readFileSync(join(root, 'site/data/topics.json'), 'utf8')).groups;
index.groups = Object.fromEntries(groups.map(group => [group.id, new Set(group.ids.filter(id => index.topics[id]).flatMap(id => JSON.parse(readFileSync(join(out, id + '.json'), 'utf8')).map(row => row[0]))).size]));
writeFileSync(indexFile, JSON.stringify(index) + '\n');
console.log(`${Object.keys(index.topics).length} subjects, ${index.books} different books, rev ${index.rev}`);
