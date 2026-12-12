// Writes spoken lines for sparks that have none yet (tools/hero-lines/todo.json, made by build.mjs) on the LOCAL model
// (Ollama, gemma4:12b by default; never a paid AI), so new books from the nightly reading get lines on their own.
// Each spark gets up to 3 tries; a try counts only if every line passes check.mjs (no word, name or number that is
// not in the spark). What still fails is simply not written, and the spark waits for the next night. Then run build.mjs.
//   node tools/hero-lines/build.mjs && node tools/hero-lines/gemma.mjs && node tools/hero-lines/build.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { checkLine, entryLines } from './check.mjs';

const here = new URL('./', import.meta.url).pathname;
const OLLAMA = 'http://127.0.0.1:11434', MODEL = process.env.HERO_LINES_MODEL || 'gemma4:12b';
const todo = JSON.parse(readFileSync(here + 'todo.json', 'utf8'));
const file = here + `written/gemma-${new Date().toISOString().slice(0, 10)}.json`;
const done = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
const KINDS = ['invention', 'building', 'craft', 'place', 'sky', 'code', 'nature', 'mind', 'dream', 'custom', 'ghost', 'occult'];
const schema = { type: 'object', required: ['kind', 'lines', 'talk', 'shout', 'kidSafe'], properties: {
  kidSafe: { type: 'boolean' }, kind: { type: 'string', enum: KINDS },
  lines: { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 2 },
  talk: { type: 'array', items: { type: 'string' }, minItems: 3, maxItems: 3 }, shout: { type: 'string' } } };
const system = `You write short spoken lines for friendly animated people on a shop's home page. Each comes from ONE passage of an old book.
Rules: use ONLY facts, names, numbers and nouns that are in the passage (reuse its exact words; no synonyms, no outside knowledge).
Every line must stand alone and name who and what; plain, warm, a little wonder or wit; kid-safe; no ellipses.
lines: one or two lines (under 110 characters) said to a passer-by.
talk: three turns from the same passage: a question or "Did you know...?", the answer with the fact, a short reaction.
shout: one short whole exclamation shouted while running past, not a bare title.
kidSafe: false if the passage is about gore, cruelty, sex or frightening death.`;

async function ask(s, heat) {
  const r = await fetch(OLLAMA + '/api/chat', { method: 'POST', signal: AbortSignal.timeout(600000), body: JSON.stringify({
    model: MODEL, stream: true, think: false, format: schema, keep_alive: '10m', options: { temperature: heat, num_predict: 700 },
    messages: [{ role: 'system', content: system }, { role: 'user', content: `Book: ${s.book}\nTitle: ${s.title}\nPassage: ${s.passage}` }] }) });
  if (!r.ok) throw Error('Ollama ' + r.status);
  // Streamed, so a slow answer never hits the client's header timeout.
  let text = '', rest = '';
  for await (const chunk of r.body) {
    rest += Buffer.from(chunk).toString('utf8'); const parts = rest.split('\n'); rest = parts.pop();
    for (const p of parts) if (p.trim()) text += JSON.parse(p).message?.content || '';
  }
  return JSON.parse(text);
}

let wrote = 0, gaveUp = 0;
for (const s of todo) {
  if (done[s.key]) continue;
  const spark = { t: s.title, h: s.passage, b: s.book };
  for (let i = 0; i < 3; i++) {
    let e; try { e = await ask(s, .5 + i * .2); } catch (err) { console.error(err.message); process.exit(1); }
    if (!e.kidSafe) { done[s.key] = { skip: 'not kid-safe (local model)' }; break; }
    const entry = { kind: e.kind, lines: e.lines, talk: e.talk, shout: e.shout, by: MODEL };
    if (entryLines(entry).every(t => checkLine(t, spark).ok)) { done[s.key] = entry; wrote++; break; }
    if (i === 2) gaveUp++;
  }
  writeFileSync(file, JSON.stringify(done, null, 1) + '\n');
}
await fetch(OLLAMA + '/api/generate', { method: 'POST', body: JSON.stringify({ model: MODEL, keep_alive: 0 }) }).catch(() => {});
console.log(`${wrote} sparks got lines from ${MODEL}; ${gaveUp} failed the check 3 times and wait for another night`);
