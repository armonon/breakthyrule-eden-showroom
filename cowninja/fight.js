// Fist fighting, straight from Break Thy Rule: every number, sound, popup and rule comes from the main game's shared
// melee core (melee-core.js, window.EdenMelee), the same one behind the fists in Eden.
//   tackle   run into somebody at a sprint: you take him down without pressing anything, and keep running.
//   aim      a blow finds whoever is near, whichever way you look, and carries you to him; your feet stay planted
//            while you throw it, so you do not run past him. A press during a blow is kept and follows on.
//   attack   tap: jab, then cross, alternating. Hold: the haymaker. 
//   combo    each blow in a chain hits harder; a haymaker as the third blow or later is a finisher (slow motion, down).
//   guard    held, it blocks (chip damage, drains guard stamina; an empty guard breaks). Raised just before a blow
//            lands it parries: no damage, the farmer is thrown off, and your next blow hits half again as hard.
//   grab     take hold of somebody and throw him where you are pushing: into the others, a fence, the hay.
//   in the air  a blow is a flying one, steered into him; over a man who is down it is a stamp.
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
  const H = TUNE.grab; let hold = null, flying = null, stamped = -9;
  const able = () => !hold && foot.state.active && !foot.state.busy && !foot.state.climbing && !foot.state.airborne && !foot.state.hidden;
  const standing = () => Math.abs(foot.state.y || 0) > 1.6 ? [] : farmers.farmers.filter(f => !f.ragdoll && !f.takedown && !f.held);   // nobody up on the roof with you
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
    if (foot.state.airborne && foot.state.active && !foot.state.busy) { fly(); return; }
    if (!able()) return;
    { const down = under(); if (down && !target(hooks.yaw?.() ?? foot.state.yaw)) { stamp(down); return; } }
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
  // Nobody standing in reach but one at your feet: a stamp.
  const under = () => { if (Math.abs(foot.state.y) > .5) return null; let best = null, bd = 1.9; for (const f of farmers.farmers) if (f.floored && f.down > .35) { const d = Math.hypot(f.p.x - foot.state.x, f.p.z - foot.state.z); if (d < bd) { bd = d; best = f; } } return best; };
  function stamp(f) {
    const p = foot.state, dx = f.p.x - p.x, dz = f.p.z - p.z, d = Math.hypot(dx, dz) || 1, wait = .24; foot.face?.(Math.atan2(dx, dz), .5); foot.plant?.(.42); if (d > .5) foot.dash(dx / d * (d - .4) / wait, dz / d * (d - .4) / wait, wait);
    if (!moves?.play(foot.ninja?.person.motion, 'stomp', { at: wait, fade: .05, speed: 1.4 })) foot.play('kick', { fade: .05, speed: 1.4, mask: 'full' }); M.sound('swoosh');
    swing = { stamp: f, x: dx / d, z: dz / d, landAt: now() + wait, until: now() + .46, done: false };
  }
  // In the air: a flying knee, kick or elbow at whoever is ahead, and the jump is bent to reach him.
  function fly() {
    if (flying || foot.pouncing || now() - stamped < .4) return; const p = foot.state, yaw = hooks.yaw?.() ?? p.yaw, fx = Math.sin(yaw), fz = Math.cos(yaw); let best = null, bd = F.fly;
    for (const f of farmers.farmers) if (!f.ragdoll && !f.takedown) { const dx = f.p.x - p.x, dz = f.p.z - p.z, d = Math.hypot(dx, dz) || .01; if (d < bd && ((dx * fx + dz * fz) / d > .1 || d < 1.4)) { bd = d; best = f; } }
    stamped = now(); if (!moves?.play(foot.ninja?.person.motion, 'airAttack', { at: Math.max(.12, Math.min(.42, (bd - .8) / 11 + .04)), fade: .05, speed: 1.4 })) foot.play('kick', { fade: .05, speed: 1.3, mask: 'full' }); M.sound('swoosh');
    if (best) { foot.pounceOn(best.p, undefined, true); flying = { f: best, until: now() + 1 }; hooks.onDive?.({ farmer: best, seconds: .5 }); }
  }
  function flight() {
    const { f, until } = flying, p = foot.state, dx = f.p.x - p.x, dz = f.p.z - p.z, d = Math.hypot(dx, dz) || .01; if (f.ragdoll || now() > until || (!p.airborne && d > 1.5)) { flying = null; return; }
    flying.top = Math.max(flying.top || 0, p.y); if (d > 1.05 || p.y > (f.p.y || 0) + 1) return; const above = flying.top > 2.4; flying = null; const x = d > .1 ? dx / d : Math.sin(p.yaw), z = d > .1 ? dz / d : Math.cos(p.yaw), big = f.role === 'heavy';
    let ko = false; if (big) { ko = farmers.hurt(f, 20, x, z, { tier: 'heavy' }).ko; if (!ko) farmers.stun(f, 1.4); } else ko = farmers.fell(f, above ? 60 : 24, x * 6.5, z * 6.5, above ? 'above' : 'kick').ko;
    M.land(ko ? 'ko' : 'heavy', { ...feel, label: above ? 'DEATH FROM ABOVE' : 'FLYING KICK' }); hooks.onHit?.({ farmer: f, ko, id: 'air' });
  }

  // ---- taking hold of somebody. One press: he is caught, swung round and thrown the way you push (or at whoever else
  // is near, or straight ahead); what he hits, and whom, does the rest.
  const canGrab = f => f && !f.ragdoll && !f.takedown && !f.held && !f.rising && (f.role !== 'heavy' || f.stun > 0);
  function grab(f) {
    if (!able() || (swing && now() < swing.until - .1) || !canGrab(f)) return false; const p = foot.state, dx = f.p.x - p.x, dz = f.p.z - p.z, d = Math.hypot(dx, dz) || .01; if (d > H.reach) return false;
    const from = Math.atan2(dx, dz), wish = hooks.wish?.() ?? null, ahead = wish ?? hooks.yaw?.() ?? p.yaw; let to = ahead, v = H.speed, score = wish == null ? -.35 : .5;
    for (const o of standing()) if (o !== f) { const ox = o.p.x - p.x, oz = o.p.z - p.z, od = Math.hypot(ox, oz) || .01; if (od > H.aim || od < .8) continue; const a = Math.atan2(ox, oz), s = Math.cos(a - ahead) + .25 * (1 - od / H.aim); if (s > score && open(o)) { score = s; to = a; v = Math.max(6.5, Math.min(10.5, od / .48)); } }
    let turn = Math.atan2(Math.sin(to - from), Math.cos(to - from)); if (Math.abs(turn) < .5) turn += turn < 0 ? -.0 : 0;
    f.windup = 0; f.attack = null; f.aim = 0; f.stun = 0; f.held = { y: 0 }; if (f.state !== 'chase') f.taken = true; input.cancel(); guard.lower(); next = null; swing = null;
    hold = { f, from, turn, d, v, t: 0, at: H.seconds + Math.abs(turn) * .06, thrown: false }; foot.plant?.(hold.at + .3); hooks.onDive?.({ farmer: f, seconds: hold.at + .35 });
    if (!moves?.play(foot.ninja?.person.motion, 'throwMan', { at: hold.at, fade: .06, speed: 1.2 })) foot.play('hook', { fade: .06, speed: 1.1, mask: 'upper', arms: true }); moves?.play(f.person?.motion, 'dizzy', { fade: .08, speed: 1.6 }); M.sound('whoosh'); hooks.shake?.(.12); return true;
  }
  function swingHim(dt) {
    const G = hold, f = G.f, p = foot.state; G.t += dt;
    if (!G.thrown && (f.ragdoll || !p.active || p.busy)) { f.held = null; hold = null; return; }
    if (!G.thrown) {
      const k = Math.min(1, G.t / G.at), e = k * k * (3 - 2 * k), a = G.from + G.turn * e, r = G.d + (.78 - G.d) * Math.min(1, k * 2.5); f.p.x = p.x + Math.sin(a) * r; f.p.z = p.z + Math.cos(a) * r; f.yaw = Math.atan2(-Math.sin(a), Math.cos(a)); f.held.y = Math.max(0, e - .5) * .24; foot.face?.(a, .1);
      if (k < 1) return; G.thrown = true; f.held = null; const x = Math.sin(a), z = Math.cos(a), unseen = f.taken; f.taken = false;
      const r2 = farmers.fell(f, H.damage * (unseen ? 3 : 1), x * G.v, z * G.v, 'thrown'); M.land(r2.ko ? 'ko' : 'heavy', { ...feel, label: 'THROWN' }); hooks.onHit?.({ farmer: f, ko: r2.ko, id: 'throw' });
    } else if (G.t > G.at + .22) hold = null;
  }
  const input = M.charge({ light: () => { const t = now(); row = t - rowAt < 1.4 ? row + 1 : 1; rowAt = t; punch(left ? 'jab' : 'cross', row % 3 ? null : 'heavy'); left = !left; }, heavy: () => punch('haymaker') });

  function land() {
    if (swing.stamp) { swing.done = true; const f = swing.stamp; if (!f.floored) return; const r = farmers.finish(f, F.stamp, swing.x, swing.z); M.land(r.ko ? 'ko' : 'heavy', { ...feel, label: 'STAY DOWN' }); hooks.onHit?.({ farmer: f, ko: r.ko, id: 'stomp' }); return; }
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
    if (tackling || t - tackleAt < K.wait || speed < K.speed || p.crouched || p.busy || p.climbing || !p.active || foot.pouncing || foot.planted?.() || (swing && t < swing.until)) return;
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
    let ko = false;
    if (f.role === 'heavy') { const r = farmers.hurt(f, K.heavy, x, z, { tier: 'heavy', force: 5 }); if (!r.ko) farmers.stun(f, 1.6); M.land('heavy', { ...feel, label: 'SHOULDER' }); }
    else { ko = farmers.fell(f, K.damage, x * v, z * v, 'tackle').ko; M.land(ko ? 'ko' : 'heavy', { ...feel, label: 'TACKLE' }); }
    hooks.onHit?.({ farmer: f, ko, id: 'tackle' });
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
    if (hold) { swingHim(dt); return; } if (flying) flight();
    tackle(); if (tackling) { if (!tackling.done && now() >= tackling.landAt) landTackle(); if (now() >= tackling.until) tackling = null; }
  }
  return {
    available: true, update, incoming,
    attack(down) { if (down) { if (foot.state.airborne && foot.state.active && !foot.state.busy && !foot.state.climbing) fly(); else if (able()) input.down(); } else input.up(); },
    guard(down) { if (down && able()) guard.raise(); else guard.lower(); },
    cancel() { input.cancel(); guard.lower(); swing = null; next = null; tackling = null; flying = null; if (hold) { hold.f.held = null; hold = null; } }, grab, canGrab, holding: () => !!hold,
    stamina: () => guard.stamina, raised: () => guard.raised, broken: () => guard.broken(), busy: () => !!swing && now() < swing.until, tackling: () => !!tackling,
    near: (reach = F.near) => standing().some(f => (f.state === 'chase' || f.stun > 0) && Math.hypot(f.p.x - foot.state.x, f.p.z - foot.state.z) < reach),
  };
}
