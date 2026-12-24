// The narrator's rules, without a browser: node --test tools/cowninja/narrator-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createNarrator, MOMENTS } from '../../cowninja/narrator.js';
const root = new URL('../../', import.meta.url), json = p => JSON.parse(readFileSync(new URL(p, root), 'utf8')), folder = 'assets/cowninja/narrator/';
const { lines } = json(folder + 'lines.json'), manifest = json(folder + 'manifest.json');
const every = Object.fromEntries(Object.entries(lines).map(([id, l]) => [id, l.t.map((_, i) => `narrator/${id}-${i}.mp3`)]));
const seeded = (s = 7) => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function stage(seed) {
  let t = 0; const log = [], playing = [], shown = []; let words = null;
  const n = createNarrator({ lines, files: every, random: seeded(seed), now: () => t, caption: c => { words = c; if (c) shown.push(c); },
    play: file => { let end; const s = { file, at: t, done: new Promise(r => { end = r; }), stop() { s.stopped = true; }, finish: () => end(true) }; log.push(s); playing.push(s); return s; } });
  return { n, log, shown, get words() { return words; }, async pass(seconds, state, length = 4) { for (const e = t + seconds; t < e;) { t += .1; for (const s of playing.splice(0)) if (s.stopped) continue; else if (t - s.at >= length) { s.finish(); await s.done; await null; } else playing.push(s); n.update(state); } } };
}
test('every take is recorded and every fact names its source', () => {
  for (const [id, l] of Object.entries(lines)) {
    assert.equal(manifest.files[id]?.length, l.t.length, id); for (const f of manifest.files[id]) assert.ok(existsSync(new URL(folder + f, root)), f);
    if (l.src) assert.equal(l.src.length, l.t.length, id);
  }
  assert.ok(lines['cow.facts'].src.every(Boolean)); assert.ok(lines['cow.spirit'].src.filter(Boolean).length >= 20);   // the rest are his own words
  for (const g of Object.keys(MOMENTS)) assert.ok(lines['cow.' + g], g);
});
test('every cow in the game has her four lines', async () => {
  const { cowIdentity, RIDDEN } = await import('../../cowninja/names.js');
  for (const name of [...Array.from({ length: 38 }, (_, i) => cowIdentity(i).name), RIDDEN.name]) for (const k of ['saved', 'lost', 'roped', 'cut']) assert.ok(lines[`name.${k}.${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`], k + ' ' + name);
});
test('one voice at a time, and an urgent line cuts in', async () => {
  const s = stage(1); s.n.say('start'); await s.pass(6, { calm: false }); s.n.say('truck'); await s.pass(1, {}); s.n.say('gate'); assert.equal(s.log.length, 2, 'the gate waits its turn');
  s.n.say('lost'); assert.ok(s.log[1].stopped); assert.match(s.log[2].file, /cow\.lost/); s.n.say('lose'); assert.ok(s.log[2].stopped); assert.match(s.log[3].file, /cow\.lose/);
});
test('a line that waited too long is dropped', async () => {
  const s = stage(2); s.n.say('truck'); s.n.say('gate'); await s.pass(12, { calm: false }, 9); assert.equal(s.log.length, 1);
});
test('nothing in a group comes back until all of it has been heard', async () => {
  const s = stage(3), n = lines['cow.takedown'].t.length; while (s.log.length < n) { s.n.say('takedown'); await s.pass(10, { calm: false }); }
  assert.equal(new Set(s.log.map(x => x.file)).size, n);
});
test('quiet talk only in quiet, with its source on screen', async () => {
  const s = stage(4); await s.pass(200, { calm: false }); assert.equal(s.log.length, 0); await s.pass(600, { calm: true });
  assert.ok(s.log.length >= 10 && s.log.length <= 30, `${s.log.length} lines in ten minutes`); assert.ok(s.shown.some(c => c.source));
  s.n.say('takedown'); const before = s.log.length; s.n.say('alarm'); assert.ok(s.log.length > before - 1);
});
test('ten calls at once do not become ten lines; off is silent', async () => {
  const s = stage(5); for (let i = 0; i < 10; i++) s.n.call('saved', 'MABEL'); await s.pass(8, { calm: false }); assert.ok(s.log.length <= 2, String(s.log.length));
  s.n.enable(false); s.n.say('win'); await s.pass(60, { calm: true }); assert.ok(s.log.length <= 2); assert.equal(s.words, null);
});
test('three down quickly is a spree, and a drover is named as one', async () => {
  const s = stage(6); for (let i = 0; i < 3; i++) { s.n.down('fists'); await s.pass(3.8, { calm: false }, 2); } assert.ok(s.log.some(x => /cow\.spree/.test(x.file)));
  const d = stage(6); d.n.down('takedown', true); assert.match(d.log[0].file, /cow\.drover/);
});
