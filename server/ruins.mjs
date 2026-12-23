// Shared ruins: the blasts players set off at Beyond Eden's landmarks (landmark-breaker.js on every client).
// The server keeps the list since the last reboot and passes each new blast on; every client applies the same blasts
// in the same order, so the same cells go everywhere. The reboot is on a shared clock: every REBOOT_MS of server time
// (every quarter hour) the list starts again, and clients put the buildings back at the same moment.
// One visitor adds at most MAX_EACH blasts between reboots; a full list makes room by forgetting the oldest blast of
// whoever has the most in it (it stays in the ruins of those who saw it), so nobody can use the list up for the rest.
//   const ruins = createRuins({emit(payload, exceptId)});  ruins.add(connectionId, blast);  ruins.state()
export const REBOOT_MS = 15 * 60e3;
// Within Beyond Eden's district and what an explosion in the game can be (see battle-arena.js onExplosion).
const BOUNDS = {minX: -110, maxX: 130, minY: -2, maxY: 30, minZ: -180, maxZ: -10}, MAX_R = 7, MAX_P = 320, MAX = 600, MAX_EACH = 200;
export function createRuins({emit, now = () => Date.now()} = {}) {
  let cycle = Math.floor(now() / REBOOT_MS), blasts = [], whose = []; // whose[i]: who set off blasts[i]
  const count = new Map(); // visitor -> blasts added since the reboot
  const rate = new Map(); // connectionId -> recent blast times (a burst of more than 6 a second is not a real game)
  function roll() { const c = Math.floor(now() / REBOOT_MS); if (c !== cycle) { cycle = c; blasts = []; whose = []; count.clear(); rate.clear(); } }
  const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
  return {
    state() { roll(); return {t: 'ruins', cycle, now: now(), rebootMs: REBOOT_MS, blasts}; },
    add(from, b, visitor = null) {
      roll();
      if (!b || !num(b.x, BOUNDS.minX, BOUNDS.maxX) || !num(b.y, BOUNDS.minY, BOUNDS.maxY) || !num(b.z, BOUNDS.minZ, BOUNDS.maxZ) || !num(b.r, .2, MAX_R) || !num(b.p, 1, MAX_P)) return false;
      if (b.s != null && !num(b.s, 0, 1.5)) return false;
      const t = now(), seen = (rate.get(from) || []).filter(x => t - x < 1000); if (seen.length >= 6) return false; seen.push(t); rate.set(from, seen);
      const who = visitor || from, n = count.get(who) || 0; if (n >= MAX_EACH) return false; count.set(who, n + 1);
      if (blasts.length >= MAX) {
        const held = new Map(); let most = null; for (const w of whose) { held.set(w, (held.get(w) || 0) + 1); if (most === null || held.get(w) > held.get(most)) most = w; }
        const old = whose.indexOf(most); blasts.splice(old, 1); whose.splice(old, 1);
      }
      const blast = {x: +b.x.toFixed(2), y: +b.y.toFixed(2), z: +b.z.toFixed(2), r: +b.r.toFixed(2), p: +b.p.toFixed(1), s: b.s == null ? null : +b.s.toFixed(3)};
      blasts.push(blast); whose.push(who);
      emit?.({t: 'ruin', cycle, blast}, from);
      return true;
    },
    leave(id) { rate.delete(id); },
  };
}
