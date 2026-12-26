// Fist fighting, straight from Break Thy Rule: every number, sound, popup and rule comes from the main game's shared
// melee core (melee-core.js, window.EdenMelee), the same one behind the fists in Eden.
//   tackle   run into somebody at a sprint: you take him down without pressing anything, and keep running.
//   aim      a blow finds whoever is near, whichever way you look, and carries you to him; your feet stay planted
//            while you throw it, so you do not run past him. A press during a blow is kept and follows on.
//   attack   tap: jab, then cross, alternating. Hold: the haymaker. 
//   combo    each blow in a chain hits harder; a haymaker as the third blow or later is a finisher (slow motion, down).
//   guard    held, it blocks (chip damage, drains guard stamina; an empty guard breaks). Raised just before a blow
//            lands it parries: no damage, the farmer is thrown off, and your next blow hits half again as hard.
//   farmers  have health; light blows make them flinch, heavy ones stagger them back, the last one puts them down as
//            a ragdoll. A farmer who has not seen you takes triple damage (a sucker punch).
import * as THREE from 'three/webgpu';
import { gameSeconds } from '/cowninja/clock.js';
import { TUNE } from '/cowninja/config.js';

export function createFight({ foot, farmers, moves = null, hooks = {} }) {
  const M = window.EdenMelee;
  if (!M) return { available: false, attack() {}, guard() {}, update() {}, incoming: () => 1, stamina: () => 100, raised: () => false };
  const now = () => gameSeconds();
  const guard = M.guard(), feel = { hitStop: ms => hooks.hitStop?.(ms), shake: a => hooks.shake?.(a) };
  const F = TUNE.fists, K = TUNE.tackle;
  let swing = null, left = true, next = null, tackling = null, tackleAt = -9, row = 0, rowAt = -9;   // row: presses one after another; every third is a kick, an elbow, a knee
  const able = () => foot.state.active && !foot.state.busy && !foot.state.climbing && !foot.state.airborne && !foot.state.hidden;
  const standing = () => Math.abs(foot.state.y || 0) > 1.6 ? [] : farmers.farmers.filter(f => !f.ragdoll && !f.takedown);   // nobody up on the roof with you
  const open = f => !hooks.blocked?.(foot.state.x, foot.state.z, f.p.x, f.p.z);

  // Who a blow is for: the nearest within reach, whichever way you look; somebody in front of you, or already after
  // you, counts as nearer than he is. Nobody has to be lined up.
  function target(yaw) {
    const p = foot.state, fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, score = 1e9;
    for (const f of standing()) { const dx = f.p.x - p.x, dz = f.p.z - p.z, d = Math.hypot(dx, dz) || .01; if (d > F.reach) continue;
      const s = d - (dx * fx + dz * fz) / d * .9 - (f.state === 'chase' ? .5 : 0) - (f.stun > 0 ? .4 : 0); if (s < score && open(f)) { score = s; best = f; } }
    return best;
  }
  function punch(id, show) {   // show: the kind of movement, when it is not the blow's own
    if (tackling) return; if (swing && now() < swing.until) { next = { id, show, at: now() }; return; }   // too early: kept, and thrown next
    if (!able()) return;
    const move = M.move(id), p = foot.state, yaw = hooks.yaw?.() ?? p.yaw, best = target(yaw), heavy = id === 'haymaker';
    let aim = { x: Math.sin(yaw), z: Math.cos(yaw) }, windup = move.windup;
    if (best) {   // face him, and cover whatever ground is between you during the wind-up
      const dx = best.p.x - p.x, dz = best.p.z - p.z, d = Math.hypot(dx, dz) || 1, gap = Math.max(0, d - 1.05); aim = { x: dx / d, z: dz / d };
      windup = Math.max(windup, gap / 13); if (gap > .08) foot.dash(aim.x * gap / windup, aim.z * gap / windup, windup);
    }
    const total = windup + move.recover * F.pace;
    foot.face?.(Math.atan2(aim.x, aim.z), total + .15); if (best) foot.plant?.(total);
    if (!moves?.play(foot.ninja?.person.motion, heavy ? 'heavy' : show || id, { at: windup, mask: moves.ready ? 'full' : 'upper', fade: .05 })) foot.play(heavy ? 'hook' : id, { fade: .04, speed: heavy ? 1.25 : 1.7, mask: 'upper', arms: true });
    M.sound(heavy ? 'swoosh' : 'whoosh');
    swing = { id, move, aim, at: best, landAt: now() + windup, until: now() + total, done: false };
  }
  const input = M.charge({ light: () => { const t = now(); row = t - rowAt < 1.4 ? row + 1 : 1; rowAt = t; punch(left ? 'jab' : 'cross', row % 3 ? null : 'heavy'); left = !left; }, heavy: () => punch('haymaker') });

  function land() {
    const { move, id, at } = swing, p = foot.state; let { aim } = swing; swing.done = true;
    let hit = null, hd = 1e9;
    if (at && !at.ragdoll && !at.takedown && Math.hypot(at.p.x - p.x, at.p.z - p.z) < move.reach + .35) { hit = at; const d = Math.hypot(at.p.x - p.x, at.p.z - p.z) || 1; aim = { x: (at.p.x - p.x) / d, z: (at.p.z - p.z) / d }; }
    else for (const f of standing()) if (M.inReach(p, aim, f.p, move)) { const d = Math.hypot(f.p.x - p.x, f.p.z - p.z); if (d < hd) { hd = d; hit = f; } }
    if (!hit) { M.whiff(feel); return; }
    const unaware = hit.state !== 'chase' && !(hit.stun > 0), finisher = M.wouldFinish(move.tier), counter = M.takeCounter();
    const damage = move.damage * M.combo.multiplier() * (counter ? 1.5 : 1) * (unaware ? 3 : 1);
    const result = farmers.hurt(hit, damage, aim.x, aim.z, { tier: move.tier, finisher, force: move.force });
    M.land(result.ko ? (finisher ? 'finisher' : 'ko') : move.tier, { ...feel, label: unaware ? 'SUCKER PUNCH' : counter ? 'COUNTER' : move.label });
    if (result.ko && finisher) M.sound('finisher');
    hooks.onHit?.({ farmer: hit, ko: result.ko, id });
  }

  // Running into somebody takes him down: no button. The dive starts a couple of metres out and is steered into him;
  // he goes flying, and you roll through and keep your pace, so the next one can go the same way. Heavy units are
  // only knocked back on their heels.
  function tackle() {
    const p = foot.state, t = now(), speed = Math.hypot(p.velocity.x, p.velocity.z);
    if (tackling || t - tackleAt < K.wait || speed < K.speed || p.crouched || p.busy || p.climbing || !p.active || foot.planted?.() || (swing && t < swing.until)) return;
    const fx = p.velocity.x / speed, fz = p.velocity.z / speed; let best = null, bd = K.aim;
    for (const f of standing()) { const dx = f.p.x - p.x, dz = f.p.z - p.z, d = Math.hypot(dx, dz) || .01; if (d < bd && (dx * fx + dz * fz) / d > (d < 1.6 ? .5 : .82) && open(f)) { bd = d; best = f; } }
    if (!best || (bd > K.reach && bd / speed > .36)) return;
    const dx = (best.p.x - p.x) / bd, dz = (best.p.z - p.z) / bd, v = Math.max(speed, K.throw), reach = Math.max(.06, (bd - .55) / v);
    tackleAt = t; tackling = { f: best, x: dx, z: dz, v, landAt: t + reach, done: false, until: t + reach + .34 }; input.cancel(); next = null;
    foot.face?.(Math.atan2(dx, dz), reach + .34); foot.dash(dx * v, dz * v, reach + .12, { air: true });
    if (!moves?.play(foot.ninja?.person.motion, best.role === 'heavy' ? 'shoulder' : 'tackle', { at: reach, speed: 1.5, fade: .05 })) foot.play('cnRoll', { fade: .05, speed: 1.7, mask: 'full', arms: true });
    M.sound('swoosh'); hooks.onDive?.({ farmer: best, seconds: reach + .34 });
  }
  function landTackle() {
    const { f, x, z, v } = tackling, p = foot.state; tackling.done = true;
    if (f.ragdoll || f.takedown || Math.hypot(f.p.x - p.x, f.p.z - p.z) > K.reach + .6) return;
    if (f.role === 'heavy') { const r = farmers.hurt(f, K.heavy, x, z, { tier: 'heavy', force: 5 }); if (!r.ko) farmers.stun(f, 1.6); M.land('heavy', { ...feel, label: 'SHOULDER' }); }
    else { farmers.knock(f, x * v, z * v, 'tackle'); M.land('ko', { ...feel, label: 'TACKLE' }); }
    hooks.onHit?.({ farmer: f, ko: !!f.ragdoll, id: 'tackle' });
  }

  // A farmer's blow arrives. Returns how much of its damage gets through (0 parried, a chip when blocked, 1 otherwise).
  function incoming({ dx, dz, farmer, tier = 'light' }) {
    if (!foot.state.active) return 1;
    const face = foot.facing?.() ?? foot.state.yaw, facing = -(Math.sin(face) * dx + Math.cos(face) * dz) > .15;   // dx,dz: the way the blow travels
    const outcome = M.defend(guard, { tier, facing });
    if (outcome === 'parried') { M.land('parried', feel); farmers.stun?.(farmer, 1.3); return 0; }
    if (outcome === 'blocked') { M.land('blocked', feel); return M.GUARD.chip; }
    if (outcome === 'broken') { M.land('broken', { ...feel, combo: false }); return 1; }
    M.combo.reset(); return 1;
  }

  function update(dt) {
    M.guardTick(guard, dt);
    if (guard.raised && !able()) guard.lower();
    foot.setGuard?.(guard.raised ? 1 : 0); if (guard.raised) foot.plant?.(.08);   // a raised guard also stops you
    if (swing && !swing.done && now() >= swing.landAt) land();
    if (next && (!swing || now() >= swing.until)) { const n = next; next = null; if (now() - n.at < F.buffer) punch(n.id, n.show); }
    tackle(); if (tackling) { if (!tackling.done && now() >= tackling.landAt) landTackle(); if (now() >= tackling.until) tackling = null; }
  }
  return {
    available: true, update, incoming,
    attack(down) { if (down) { if (able()) input.down(); } else input.up(); },
    guard(down) { if (down && able()) guard.raise(); else guard.lower(); },
    cancel() { input.cancel(); guard.lower(); swing = null; next = null; tackling = null; },
    stamina: () => guard.stamina, raised: () => guard.raised, broken: () => guard.broken(), busy: () => !!swing && now() < swing.until, tackling: () => !!tackling,
    near: (reach = F.near) => standing().some(f => (f.state === 'chase' || f.stun > 0) && Math.hypot(f.p.x - foot.state.x, f.p.z - foot.state.z) < reach),
  };
}
