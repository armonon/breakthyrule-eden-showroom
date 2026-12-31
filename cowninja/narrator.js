// The narrator: one deep, warm voice (the same one that speaks in Eden) over the whole night. The words are in
// assets/cowninja/narrator/lines.json and the recordings beside it (tools/audio/elevenlabs.mjs announcer --dir ...).
// The game only says what happened (`say('takedown')`, `call('saved', 'OLD ROSE')`); here it is decided whether that is
// worth a line now. One line at a time: an urgent one cuts in, the rest wait a moment or are dropped, and in quiet
// stretches he talks to himself. No line comes back until its whole group has been heard. All on game time, so a
// pause holds him too. No THREE and no DOM in here (tools/cowninja/narrator-test.mjs runs it in Node).
//
//   p     0 idle talk · 1 a small moment · 2 worth hearing · 3 urgent (cuts in)
//   gap   seconds before the same group speaks again · wait  seconds it stays worth saying · odds  how often at all
export const MOMENTS = {
  start: { p: 3, gap: 0, wait: 8 }, win: { p: 3, gap: 0, wait: 8 }, full: { p: 3, gap: 0, wait: 8 }, lose: { p: 3, gap: 0, wait: 8 },
  lost: { p: 3, gap: 7, wait: 5 }, hold: { p: 3, gap: 20, wait: 3 }, roped: { p: 2, gap: 14, wait: 4 }, main: { p: 3, gap: 0, wait: 6 }, line: { p: 2, gap: 10, wait: 8 },
  alarm: { p: 2, gap: 20, wait: 6 }, police: { p: 2, gap: 40, wait: 8 }, truck: { p: 2, gap: 8, wait: 5 }, drover: { p: 2, gap: 8, wait: 4 }, spree: { p: 2, gap: 25, wait: 5 },
  gate: { p: 2, gap: 8, wait: 4 }, free: { p: 2, gap: 8, wait: 6 }, rescued: { p: 2, gap: 8, wait: 5 }, saved: { p: 2, gap: 9, wait: 5 }, call: { p: 2, gap: 30, wait: 4, odds: .8 },
  takedown: { p: 1, gap: 7, wait: 3, odds: .85 }, fists: { p: 1, gap: 9, wait: 3, odds: .8 }, trample: { p: 1, gap: 9, wait: 3, odds: .8 }, alone: { p: 1, gap: 60, wait: 5 },
  high: { p: 0, gap: 150, wait: 4 }, hidden: { p: 0, gap: 120, wait: 4 }, floor: { p: 0, gap: 0, wait: 3 }, house: { p: 0, gap: 0, wait: 3 }, facts: { p: 0, gap: 0, wait: 3 }, spirit: { p: 0, gap: 0, wait: 3 }, creed: { p: 0, gap: 0, wait: 3 },
};
// Quiet talk: the first after this many seconds without a word, and what it is made of.
const QUIET = [22, 40], QUIET_MIX = [['facts', 3], ['spirit', 3], ['house', 2.4], ['creed', 1.2]];
const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

// play(file) → { stop(), done: Promise } or null when there is no sound; caption({ text, source } | null).
export function createNarrator({ lines, files = {}, play, caption = () => {}, now, random = Math.random, memory = null }) {
  const heard = memory?.load?.() || {}, last = {}, quietGap = () => QUIET[0] + random() * (QUIET[1] - QUIET[0]);
  let current = null, waiting = null, quietAt = null, enabled = true, downs = [], turn = 0;
  // The next take of a group: at random among those not heard yet, and never the same twice running.
  function pick(id) {
    const line = lines[id]; if (!line) return null; const all = line.t.map((_, i) => i); let used = heard[id] || [];
    let left = all.filter(i => !used.includes(i)); if (!left.length) { const before = used[used.length - 1]; used = []; left = all.length > 1 ? all.filter(i => i !== before) : all; }
    const i = left[Math.floor(random() * left.length)]; if (all.length > 1) { heard[id] = [...used, i]; memory?.save?.(heard); }
    return { id, text: line.t[i], source: line.src?.[i] || '', file: (files[id] || []).find(f => f.endsWith(`-${i}.mp3`)) || null };
  }
  function stop() { const c = current; current = null; if (c) { c.sound?.stop(); caption(null); } }
  function speak(id, group, p) {
    const take = pick(id); if (!take) return; stop(); const mine = current = { p, group, id, until: now() + 6 + take.text.length / 8, sound: null };   // a limit, so sound that never starts cannot hold him for good
    last[group] = now(); turn++; caption({ text: take.text, source: take.source });
    // Without a recording the words are still shown, for as long as they take to read.
    const silent = () => { if (current === mine) mine.until = now() + 1.6 + take.text.length / 16; };
    if (!take.file) return silent();
    mine.sound = play(take.file); if (!mine.sound) return silent();
    mine.sound.done.then(ok => { if (current !== mine) return; if (ok === false) silent(); else mine.until = now() + (take.source ? 1.2 : .35); });
  }
  function ask(id, group) {
    const m = MOMENTS[group], t = now(); if (!enabled || !m || !lines[id]) return false;
    if (last[group] != null && t - last[group] < m.gap) return false;
    if (m.odds && random() > m.odds) return false;
    if (!current && !waiting) { speak(id, group, m.p); return true; }
    if (current && (m.p === 3 && current.p < 3 || m.p >= 2 && current.p === 0 || ['win', 'full', 'lose'].includes(group))) { waiting = null; speak(id, group, m.p); return true; }
    if (m.p === 0 || waiting && waiting.p > m.p) return false;
    waiting = { id, group, p: m.p, until: t + m.wait }; return true;
  }
  const say = group => ask('cow.' + group, group);
  // By name when she has a line of her own (three times in five), else one of the group's. `lost` is always by name first.
  function call(group, name) {
    const id = `name.${{ rescued: 'cut' }[group] || group}.${slug(name || '')}`; return lines[id] && random() < (group === 'lost' ? .75 : .6) ? ask(id, group) : say(group);
  }
  // Somebody is down: a drover and a run of them count for more than how it was done.
  function down(how, drover = false) {
    const t = now(); downs = downs.filter(d => t - d < 12); downs.push(t);
    if (drover) return say('drover'); if (downs.length >= 3 && say('spree')) { downs = []; return true; } return say(how);
  }
  // Every frame. `calm`: nobody hunting you and nobody on the rope; `floor`: by the kill floor; `high`, `hidden`: how you are.
  function update({ live = true, calm = false, floor = false, high = false, hidden = false } = {}) {
    const t = now();
    if (current && t >= current.until) { current = null; caption(null); quietAt = t + quietGap(); }
    if (waiting && t > waiting.until) waiting = null;
    if (!current && waiting) { const w = waiting; waiting = null; speak(w.id, w.group, w.p); }
    if (current || !live) return; quietAt ??= t + quietGap();
    if (!calm) { quietAt = Math.max(quietAt, t + 8); return; }
    if (t < quietAt) { if (quietAt - t < QUIET[0] - 6) { if (high) say('high'); else if (hidden) say('hidden'); } return; }
    if (floor && turn % 3) return void say('floor');
    let r = random() * QUIET_MIX.reduce((s, m) => s + m[1], 0); for (const [id, w] of QUIET_MIX) if ((r -= w) <= 0) return void say(id); say('creed');
  }
  return {
    say, call, down, update, stop,
    reset() { stop(); waiting = null; quietAt = null; downs = []; for (const k of Object.keys(last)) delete last[k]; },
    enable(on) { enabled = !!on; if (!on) { stop(); waiting = null; } },
    inspect: () => ({ speaking: current && { id: current.id, p: current.p }, waiting: waiting?.id || null, quietIn: quietAt == null ? null : quietAt - now(), spoken: turn }),
  };
}
