// What the home hero's crowd says: spoken lines written from the Knowledge Tree board's sparks and checked word by
// word against them (tools/hero-lines/: check.mjs, build.mjs; new books get lines on the local model, gemma.mjs).
//  - /site/hero-crowd-lines.json: per spark {k key, kind, src book and page, u its page on the board, lines (one or
//    two said to the viewer), talk (question, answer, reaction), shout}. Only sparks still on the board are used
//    (/knowledge/sparks.json is read for their keys), so a book taken off the board goes quiet at once.
//  - /knowledge/then-now.json: an old book's claim and what is known now ({claim, cite, now, src}), told as a pair.
// Picks lean towards inventions, building, crafts, lost places, the sky and codes; ghosts and the occult come rarely.
// Nothing repeats until everything of its kind has been said (remembered across visits in localStorage).
// Each line keeps where it comes from: { text, source, href }.
const BAD = /\b(kill|killed|killing|murder|blood|corpse|naked|sex|suicide|rape|torture|slave|hang(ed|ing)|behead|poison(ed)?|drunk)\b/i;
const WEIGHT = { invention: 3, building: 3, craft: 3, place: 3, sky: 3, code: 3, nature: 1.6, custom: 1.6, mind: 1.3, dream: 1, ghost: .2, occult: .2 };
const keyOf = s => (s.u.split('/')[1] + '|' + s.t).toLowerCase().replace(/[^a-z0-9|]+/g, '-');

const HEARD = 'btr-crowd-heard';
let heard = {};
try { heard = JSON.parse(localStorage.getItem(HEARD)) || {}; } catch { heard = {}; }
const remember = () => { try { localStorage.setItem(HEARD, JSON.stringify(heard)); } catch {} };

// A weighted bag: draw without repeats (weighted by kind) until every item is used, then start over.
function bag(name, items) {
  const used = new Set(heard[name] || []);
  return { size: items.length, draw() {
    if (!items.length) return null;
    let left = items.filter(i => !used.has(i.id));
    if (!left.length) { used.clear(); left = items; }
    let r = Math.random() * left.reduce((a, i) => a + i.w, 0), it = left[left.length - 1];
    for (const i of left) if ((r -= i.w) <= 0) { it = i; break; }
    used.add(it.id); heard[name] = [...used]; remember();
    return it;
  } };
}

let ready = null;
export function loadKnowledge() {
  return ready ||= (async () => {
    const get = u => fetch(u, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
    const [said, sparks, thenNow] = await Promise.all([get('/site/hero-crowd-lines.json'), get('/knowledge/sparks.json'), get('/knowledge/then-now.json')]);
    const onBoard = new Set((sparks || []).map(keyOf));
    const lines = [], talks = [], shouts = [], readings = [];
    for (const s of said?.sparks || []) {
      if (!onBoard.has(s.k)) continue;
      const w = WEIGHT[s.kind] ?? 1, href = '/knowledge/' + s.u, as = text => ({ text, source: s.src, href });
      const ok = (s.lines || []).filter(t => !BAD.test(t));
      ok.forEach((t, i) => lines.push({ id: s.k + '#' + i, w, line: as(t) }));
      if (ok.length) readings.push({ id: s.k, w, book: s.src.split(',')[0], lines: ok.map(as) });
      if (s.talk?.length >= 2 && !s.talk.some(t => BAD.test(t))) talks.push({ id: s.k, w, lines: s.talk.map(as) });
      if (s.shout && !BAD.test(s.shout)) shouts.push({ id: s.k, w, line: as(s.shout) });
    }
    // Then and now: an old claim, then what is known now.
    for (const c of thenNow?.cards || []) {
      const now = (c.now || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/)[0];
      if (!c.claim || !now || BAD.test(c.claim + now) || c.claim.length > 150 || now.length > 150) continue;
      const href = `/knowledge/books/${c.book}/`;
      talks.push({ id: 'then|' + c.id, w: 1.2, lines: [
        { text: `An old book, ${c.title}, says: ${c.claim}`, source: `${c.title}, ${c.author} (${c.year})${c.cite ? ', ' + c.cite : ''}`, href },
        { text: `And today? ${now}`, source: `Now: ${c.src}`, href }] });
    }
    return { lines: bag('l', lines), talks: bag('t', talks), shouts: bag('s', shouts), readings: bag('r', readings),
      size: lines.length + talks.length };
  })();
}

// A conversation: one spark told as a real exchange (question, answer, reaction), or an old claim and what is known now.
export function conversation(K) { return K.talks.draw()?.lines || null; }
// One line to the viewer; a reader reads a spark's lines from the book in their hands; a runner shouts.
export function aside(K) { return K.lines.draw()?.line || null; }
export function reading(K) { const r = K.readings.draw(); return r ? { book: r.book, lines: r.lines } : null; }
export function shout(K) { return K.shouts.draw()?.line || null; }
