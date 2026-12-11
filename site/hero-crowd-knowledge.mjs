// Everything the home hero's crowd says comes from the Knowledge Tree board (/knowledge/), the checked records only,
// in the board's own wording: never written here. Two published files of the board are read:
//  - /knowledge/sparks.json: one short checked passage per idea ({t title, h passage ending in its page reference,
//    b book, u the book's page on the board}). A passage is split into sentences; its last sentence, the page
//    reference, becomes the line's source. A conversation is one passage told in turns, a line to the viewer is
//    one sentence, a runner shouts a passage's title.
//  - /knowledge/then-now.json: an old book's claim and what is known now ({claim, cite, now, src}). One says the
//    claim, the other answers with the first sentence of the now.
// Each line keeps where it comes from: { text, source, href }. The board updates nightly; so does the crowd.
const BAD = /\b(kill|killed|killing|murder|blood|corpse|naked|sex|suicide|rape|torture|slave|hang(ed|ing)|behead|poison(ed)?|drunk)\b/i;
const sentences = h => h.replace(/\s+/g, ' ').trim().split(/(?<=[.!?…])\s+(?=["“‘(]?[A-Z0-9])/);
const ok = s => s.length >= 18 && s.length <= 150 && !BAD.test(s) && !/[;:]$/.test(s);

let ready = null;
export function loadKnowledge() {
  return ready ||= (async () => {
    const get = u => fetch(u, { cache: 'force-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
    const [sparks, thenNow] = await Promise.all([get('/knowledge/sparks.json'), get('/knowledge/then-now.json')]);
    const passages = [], titles = [], pairs = [];
    for (const s of sparks || []) {
      if (!s?.h || !s.b || BAD.test(s.h) || BAD.test(s.t || '')) continue;
      // The page reference closes each passage, after the last sentence ("… Ch. I, pp. 9-10.") or in brackets
      // ("… (VI Intro, p. 167)."): split it off as the source.
      let h = s.h.replace(/\s+/g, ' ').trim(), cite = '', m;
      if ((m = h.match(/\s*\(([^()]{0,60}\bpp?\.\s*\d[^()]*)\)\.?$/))) { cite = m[1]; h = h.slice(0, m.index) + '.'; }
      else if ((m = h.match(/([.!?"”’)])\s+([^.!?]{0,40}?(?:\.\s*[^.!?]{0,30}?)?\bpp?\.\s*\d[^]{0,24})$/))) { cite = m[2].replace(/\.$/, ''); h = h.slice(0, m.index + 1); }
      const parts = sentences(h);
      const source = s.b + (cite ? ', ' + cite : ''), href = '/knowledge/' + s.u;
      const lines = parts.filter(ok).map(text => ({ text, source, href }));
      if (lines.length) passages.push({ title: s.t, lines, source, href });
      if (s.t && s.t.length <= 40) titles.push({ text: s.t, source, href });
    }
    for (const c of thenNow?.cards || []) {
      const now = sentences(c.now || '')[0];
      if (!c.claim || !now || !ok(c.claim) || !ok(now)) continue;
      pairs.push([{ text: c.claim, source: `${c.title}, ${c.author} (${c.year})${c.cite ? ', ' + c.cite : ''}`, href: `/knowledge/books/${c.book}/` },
        { text: now, source: `Now: ${c.src}`, href: `/knowledge/books/${c.book}/` }]);
    }
    return { passages, titles, pairs, size: passages.length + pairs.length };
  })();
}

const pick = a => a[Math.floor(Math.random() * a.length)];
// A conversation: one passage told in turns (two to four sentences), or an old claim and what is known now.
export function conversation(K) {
  const long = K.passages.filter(p => p.lines.length >= 2);
  if (K.pairs.length && (Math.random() < .35 || !long.length)) return pick(K.pairs);
  if (!long.length) return null;
  return pick(long).lines.slice(0, 4);
}
// One sentence to the viewer, or (from a reader) a sentence from the passage of the book in their hands.
export function aside(K) { const p = pick(K.passages); return p ? pick(p.lines) : null; }
export function reading(K) { const p = pick(K.passages.filter(p => p.lines.length >= 2)) || pick(K.passages); return p ? { book: p.source.split(',')[0], lines: p.lines.slice(0, 3) } : null; }
export function shout(K) { return K.titles.length ? pick(K.titles) : null; }
