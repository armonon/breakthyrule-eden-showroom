// The move library: which body movement goes with each blow, tackle, hit and stop. Every kind (a GROUP) has a list of
// clips, and `pick` never gives the same one twice until the rest have been used, so no two fights look alike. Most
// come from assets/anim/cowninja.json (made by tools/animation/kimodo/, each with a mirrored twin, so one clip is two
// moves); until that file has loaded, or if it fails, the main library's own clips stand in.
//
// A clip says when it lands (`hit`, seconds in): `play` starts it part of the way in, or runs it a little quicker, so
// the fist arrives when the rules say the blow does.
const FALLBACK = {
  jab: [['jab', .14]], cross: [['cross', .2]], heavy: [['hook', .3]], tackle: [['cnRoll', .12]], shoulder: [['cnRoll', .12]],
  hurtLight: [['hitChest', 0], ['hitPunched', 0]], hurtHeavy: [['hitHead', 0], ['hitKicked', 0]], dodge: [['cnRoll', 0]],
};   // the rest (stop, land, flip, cheer, restless, bored, startled, call, throw, pull) have no stand-in: `play` says null
// Kinds that own the legs too: kicks, dives, staggers. For the others the planted feet stay the game's own.
const LEGS = new Set(['heavy', 'tackle', 'shoulder', 'hurtHeavy', 'dodge', 'stop', 'land', 'flip', 'cheer', 'restless', 'startled', 'pull', 'getUpBack', 'getUpFront', 'throwMan', 'shoveMan', 'airAttack', 'stomp', 'brawl', 'thrust', 'sweep', 'searchAct', 'fear', 'turnBack', 'startRun', 'mount', 'dismount', 'victory', 'pet', 'taunt', 'dizzy', 'hurtBack', 'hurtGut', 'reachUp']);
const FILE = '/assets/anim/cowninja.json?v=5';

export function createMoves() {
  const groups = {}, bags = {};
  const add = (group, id, hit = 0) => (groups[group] ??= []).push({ id, hit });
  for (const [group, list] of Object.entries(FALLBACK)) for (const [id, hit] of list) add(group, id, hit);
  let ready = false;
  const has = id => !!window.GardenAnim?.has?.(id), length = id => window.GardenAnim?.duration?.(id) || 0;
  async function load() {
    try {
      const response = await fetch(FILE); if (!response.ok) throw Error('HTTP ' + response.status);
      const library = await response.json(); await window.GardenAnim?.load?.();
      if (!window.GardenAnim?.add?.(library, { mirror: true })) return false;
      const fresh = {};
      for (const [id, c] of Object.entries(library.clips)) if (c.group) for (const name of [id, id + '~']) (fresh[c.group] ??= []).push({ id: name, hit: c.hit || 0 });
      for (const [group, list] of Object.entries(fresh)) { groups[group] = list; delete bags[group]; }
      ready = true; return true;
    } catch (error) { console.warn('[cowninja] extra moves unavailable; the main library stands in.', error); return false; }
  }
  // A shuffled bag per kind (and per person where it matters), refilled when it is empty; never the last one again.
  function pick(group) {
    const list = (groups[group] || []).filter(m => has(m.id)); if (!list.length) return null; if (list.length === 1) return list[0];
    let bag = bags[group]; if (!bag?.left.length) { const left = list.slice(); for (let i = left.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [left[i], left[j]] = [left[j], left[i]]; }
      if (bag && left[left.length - 1] === bag.last) left.unshift(left.pop()); bag = bags[group] = { left, last: bag?.last }; }
    return bag.last = bag.left.pop();
  }
  // Play one of a kind on a body so that it lands `at` seconds from now. Returns the clip's name.
  function play(motion, group, { at = 0, speed = 1.35, fade = .06, mask = 'full', max = 2.4, ...options } = {}) {
    const m = pick(group); if (!m || !motion?.play) return null;
    let start = 0, rate = speed; if (m.hit && at) { rate = Math.min(max, Math.max(speed, m.hit / at * .7)); start = Math.max(0, m.hit - at * rate); }
    if (motion.cnMove && motion.cnMove !== m.id) motion.stop?.(motion.cnMove, Math.max(.08, fade));   // one of these at a time
    const layer = motion.play(m.id, { fade, speed: rate, start: Math.min(start, Math.max(0, length(m.id) - .1)), mask, arms: true, ...options });
    if (layer && ready && LEGS.has(group)) layer.legs = true;
    motion.cnMove = m.id; motion.cnSoft = false; return m.id;
  }
  // The same for something nobody waits for (a stretch, a yawn, a skid): `settle` lets go of it the moment he moves on.
  function idle(motion, group, options = {}) { if (!ready) return null; const id = play(motion, group, { speed: 1, fade: .25, ...options }); if (id) motion.cnSoft = true; return id; }
  function settle(motion, fade = .16) { if (motion?.cnSoft) { motion.stop?.(motion.cnMove, fade); motion.cnSoft = false; motion.cnMove = null; } }
  return { has: group => (groups[group] || []).some(m => has(m.id)), load, pick, play, idle, settle, groups, get ready() { return ready; }, count: () => Object.values(groups).reduce((n, l) => n + l.filter(m => has(m.id)).length, 0) };
}
