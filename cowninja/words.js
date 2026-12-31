// One voice at a time. Everything the game writes on the screen besides the goal goes through here, and only one thing
// shows: the first fight's lesson, else what just happened (`say`), else the narrator's words, else a tip. What does not
// get its turn within a moment is dropped, never kept for later: old news is worse than none. The narrator is always
// heard, whether or not his words are shown. Pure (no DOM, no clock), so it is tested in Node.
const URGENT = /POLICE|HEAVY|ALARM|TRUCK|HEARD|KILL FLOOR|COMING FOR|ROPE|IS DEAD|LOST TO|SHAKEN|SEARCHLIGHT|HAS LOST YOU|WILL DIE|LOCKED DOWN|BACK AT|LEVER/;
const SMALL = /^(SPOTTED|HIDDEN|ON FOOT|TAKEN DOWN|KICKED|A BODY HAS|HE RAN|LEAP|AIR TAKEDOWN|STEADY|INTO THE HAY|THE HERD HAS FOUND|.* KNOWS YOU)/;
export const weigh = text => URGENT.test(text) ? 3 : SMALL.test(text) ? 1 : 2;

export function createWords({ now, show, wait = 2.5, least = 1.1, quiet = 1.5 }) {
  let on = null, next = null, caption = null, tip = '', lesson = false, busyAt = -1e9, shown = '';
  const put = (kind, value) => { const key = kind + '|' + (value?.text ?? value ?? ''); if (key === shown) return; shown = key; show(kind, value); };
  function update() {
    const t = now();
    if (on && t >= on.until) on = null;
    if (next && t > next.by) next = null;
    if (next && (!on || (next.weight > on.weight && t - on.at >= least))) { on = { ...next, at: t, until: t + next.seconds }; next = null; }
    if (on || caption || lesson) busyAt = t;
    if (lesson) put('lesson'); else if (on) put('news', on); else if (caption) put('caption', caption); else if (tip && t - busyAt > quiet) put('tip', tip); else put('none');
  }
  return {
    say(text, seconds = 2.6) {
      const t = now(), weight = weigh(text), one = { text, seconds, weight, by: t + wait };
      if (on && t < on.until) {
        if (on.text === text) { on.until = Math.max(on.until, t + seconds); return; }
        if (weight === 1) return;                                     // a small thing never waits its turn
        if (!next || weight >= next.weight) next = one;
      } else next = one;
      update();
    },
    caption(c) { caption = c || null; update(); }, tip(text) { tip = text || ''; }, lesson(v) { lesson = !!v; },
    update, clear() { on = next = null; caption = null; tip = ''; lesson = false; busyAt = -1e9; update(); },
    get kind() { return shown.split('|')[0]; },
  };
}
