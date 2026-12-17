// BREAKLINE bots. Each one sees (line of sight against the blocks, a wide field of view, hearing for shots), remembers
// where enemies were, and picks between fighting, the flag, power weapons and hunting. In a fight it strafes at the
// range its weapon likes, settles its aim over time (difficulty sets how fast), finishes with the head when shields
// are down, melees up close, throws grenades at someone who ducked behind cover and falls back to cover when it is
// losing. Bots use the same weapons, damage and rules as the player: they only press buttons.
import { WEAPONS } from './rules.js?v=67161fc3532c';
import { PAD_X, TEAM } from './arena.js?v=67161fc3532c';

export const DIFFICULTY = {
  easy: { react: [.6, 1], err: .13, settle: 1.3, head: .12, turn: 4.5, strafe: .6, hold: 18 },
  normal: { react: [.4, .7], err: .09, settle: .85, head: .35, turn: 7, strafe: .85, hold: 12 },
  hard: { react: [.22, .4], err: .055, settle: .45, head: .7, turn: 11, strafe: 1, hold: 7 },
};

const angleTo = (a, b) => { const d = b - a; if (!Number.isFinite(d)) return 0; return Math.atan2(Math.sin(d), Math.cos(d)); };   // never loops, even on a bad angle
const rnd = (a, b) => a + Math.random() * (b - a);

export function createBrain(f, game) {
  const D = () => DIFFICULTY[game.settings.difficulty] || DIFFICULTY.normal;
  const B = { target: null, seenAt: -99, react: 0, ex: 0, ey: 0, path: [], pathAt: -99, goal: null, strafeDir: 1, strafeUntil: 0, memory: new Map(), role: 0, nadeAt: 0, jumpAt: 0, coverUntil: 0, cover: null, thinkAt: 0, wantX: 0, wantZ: 0, sprint: false };
  B.role = f.id % 3;
  B.thinkAt = (f.id % 8) * .0125;   // spread the bots' decisions over different ticks   // lane: 0 top, 1 middle, 2 bottom

  function eye(o) { return [o.x, o.y + (o.crouch > .5 ? 1.15 : 1.6), o.z]; }
  function visible(o) {
    const [ax, ay, az] = eye(f), [bx, by, bz] = [o.x, o.y + 1.1, o.z];
    const d = Math.hypot(bx - ax, bz - az); if (d > 75) return false;
    const facing = Math.abs(angleTo(f.yaw, Math.atan2(bx - ax, bz - az)));
    if (facing > 1.95 && d > 4 && !(f.clock - f.lastHurt < 1.2)) return false;     // behind it, unless it was just shot
    return game.sight(ax, ay, az, bx, by, bz) || game.sight(ax, ay, az, bx, o.y + 1.65, bz);
  }
  function setGoal(x, z, force = false) {
    if (!force && B.goal && Math.hypot(B.goal[0] - x, B.goal[1] - z) < 1 && f.clock - B.pathAt < 1.5) return;
    B.goal = [x, z]; B.path = game.nav.path(f.x, f.z, x, z); B.pathAt = f.clock;
  }
  function steer(speed) {
    while (B.path.length && Math.hypot(B.path[0][0] - f.x, B.path[0][1] - f.z) < .45) B.path.shift();
    if (!B.path.length) return [0, 0];
    const [x, z] = B.path[0], d = Math.hypot(x - f.x, z - f.z) || 1;
    return [(x - f.x) / d * speed, (z - f.z) / d * speed];
  }
  function findCover(from) {
    let best = null, bd = 1e9;
    for (let k = 0; k < 28; k++) {
      const a = k / 28 * Math.PI * 2, r = 2.5 + (k % 4) * 1.6, x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r;
      if (!game.nav.free(x, z)) continue;
      if (game.los(from.x, from.y + 1.6, from.z, x, 1.1, z)) continue;
      const d = r + Math.hypot(x - from.x, z - from.z) * -.15; if (d < bd) { bd = d; best = [x, z]; }
    }
    return best;
  }
  function pickSlot(dist) {
    let best = f.slot, score = -1e9;
    f.weapons.forEach((w, i) => { const W = WEAPONS[w.kind]; if (!w.mag && !w.reserve) return; const s = (W.power ? 6 : 0) - Math.abs(dist - W.botRange) * (dist < W.botRange ? .6 : .35) + (w.mag ? 0 : -4); if (s > score) { score = s; best = i; } });
    return best;
  }

  // Every tick: turn toward the aim chosen at the last decision.
  function aimStep(dt) {
    if (B.yawGoal === undefined) return; const t = (B.turn || 6) * dt;
    f.yaw += Math.max(-t, Math.min(t, angleTo(f.yaw, B.yawGoal))); f.pitch += Math.max(-t, Math.min(t, B.pitchGoal - f.pitch));
  }
  // Decisions ten times a second (sight lines and paths are the costly part).
  function step(dt) { aimStep(dt); if (f.clock >= B.thinkAt) { B.thinkAt = Math.max(B.thinkAt + .1, f.clock + .05); think(.1); } }
  function think(dt) {
    const d = D(), enemies = game.fighters.filter(o => o.team !== f.team && o.alive), mates = game.fighters.filter(o => o.team === f.team && o.alive && o !== f);
    f.wantFire = false; f.wantMelee = false; f.wantReload = false; f.wantFrag = null; f.wantJump = false; f.wantCrouch = false;
    // Perception.
    let seen = null, sd = 1e9;
    for (const o of enemies) {
      if (visible(o)) { const dd = Math.hypot(o.x - f.x, o.z - f.z) - (o.shield <= 0 ? 6 : 0) - (o.flag ? 8 : 0); B.memory.set(o.id, { x: o.x, z: o.z, y: o.y, at: f.clock }); if (dd < sd) { sd = dd; seen = o; } }
      else if (o.firedAt && f.clock - o.firedAt < .3 && Math.hypot(o.x - f.x, o.z - f.z) < 26) B.memory.set(o.id, { x: o.x, z: o.z, y: o.y, at: f.clock });
    }
    if (seen !== B.target) { if (seen) { B.react = rnd(...d.react); B.ex = rnd(-1, 1) * d.err * 2; B.ey = rnd(-1, 1) * d.err; } B.target = seen; }
    const flag = game.flag, W = WEAPONS[f.weapons[f.slot].kind];
    const holding = f.flag;
    let speed = 4.4; B.sprint = false;
    let vx = 0, vz = 0;

    if (seen && !holding) {
      // Fight.
      const dist = Math.hypot(seen.x - f.x, seen.z - f.z);
      const slot = pickSlot(dist); if (slot !== f.slot) f.wantSlot = slot;
      const aimHead = WEAPONS[f.weapons[f.slot].kind].precision && seen.shield <= 0 && Math.random() < d.head;
      const tx = seen.x + seen.vx * .05, tz = seen.z + seen.vz * .05, ty = seen.y + (aimHead ? (seen.crouch > .5 ? 1.25 : 1.68) : (seen.crouch > .5 ? .85 : 1.15));
      const [ex, ey, ez] = eye(f);
      const wantYaw = Math.atan2(tx - ex, tz - ez), wantPitch = Math.atan2(ty - ey, Math.hypot(tx - ex, tz - ez));
      // Aim error shrinks while it tracks; a target moving across the view pushes it back out.
      const across = Math.abs(seen.vx * Math.cos(wantYaw) - seen.vz * Math.sin(wantYaw));
      const k = Math.exp(-dt / d.settle); B.ex = B.ex * k + rnd(-1, 1) * across * .004; B.ey = B.ey * k;
      const yawGoal = wantYaw + B.ex, pitchGoal = wantPitch + B.ey;
      B.yawGoal = yawGoal; B.pitchGoal = pitchGoal; B.turn = d.turn;
      B.react -= dt;
      const onTarget = Math.abs(angleTo(f.yaw, wantYaw)) < Math.max(.035, .5 / Math.max(dist, 1)) + d.err;
      const w = f.weapons[f.slot];
      if (dist < 2 && f.meleeCool <= 0) f.wantMelee = true;
      else if (B.react <= 0 && onTarget && w.mag > 0) f.wantFire = true;
      if (!w.mag) f.wantReload = true;
      // Movement: strafe at the weapon's range; fall back to cover when losing.
      const losing = (f.shield <= 0 && f.health < 22 && (seen.shield > 15 || seen.health > f.health)) || (f.shield < 25 && f.shield + f.health < seen.shield + seen.health - 20 && f.clock - f.lastHurt < 1);
      if (losing && f.clock > B.coverUntil) { B.cover = findCover(seen); B.coverUntil = f.clock + 2.5; }
      if (losing && B.cover) { setGoal(B.cover[0], B.cover[1]); [vx, vz] = steer(5.2); }
      else {
        if (f.clock > B.strafeUntil) { B.strafeDir = Math.random() < .5 ? -1 : 1; B.strafeUntil = f.clock + rnd(.45, 1.3); if (Math.random() < .12 * d.strafe) f.wantJump = true; if (Math.random() < .08) f.wantCrouch = true; }
        const fx = (seen.x - f.x) / (dist || 1), fz = (seen.z - f.z) / (dist || 1);
        const pref = WEAPONS[f.weapons[f.slot].kind].botRange, push = dist > pref + 3 ? 1 : dist < pref - 3 ? -1 : 0;
        vx = (fx * push + fz * B.strafeDir * d.strafe) * 3.6; vz = (fz * push - fx * B.strafeDir * d.strafe) * 3.6;
        if (!game.nav.free(f.x + vx * .3, f.z + vz * .3)) { B.strafeDir *= -1; vx = fx * push * 3.6; vz = fz * push * 3.6; }
      }
      // A grenade for someone on top of it.
      if (f.frags > 0 && dist < 13 && dist > 4 && f.clock > B.nadeAt && Math.random() < dt * .35) { f.wantFrag = [seen.x, seen.y, seen.z]; B.nadeAt = f.clock + 5; }
    } else {
      if (f.slot !== pickSlot(14)) f.wantSlot = pickSlot(14);
      const w = f.weapons[f.slot]; if (w.mag < WEAPONS[w.kind].mag * .6 && w.reserve) f.wantReload = true;
      // Objectives, in order: carry the flag home, fetch a live flag, stop a carrier, take a near power weapon, hunt.
      const enemyPad = TEAM[1 - f.team].side * PAD_X;
      const carrier = game.fighters.find(o => o.alive && o.flag);
      const flagRunner = flag.live && !carrier && mates.concat([f]).sort((a, b) => Math.hypot(a.x - flag.x, a.z - flag.z) - Math.hypot(b.x - flag.x, b.z - flag.z))[0] === f;
      const power = game.pickups.find(p => p.ready && WEAPONS[p.kind]?.power && Math.hypot(p.x - f.x, p.z - f.z) < 13 && p.y < 1 + f.y && !f.weapons.some(w => w.kind === p.kind));
      const hunt = [...B.memory.values()].filter(m => f.clock - m.at < 9).sort((a, b) => b.at - a.at)[0];
      if (holding) { setGoal(enemyPad, 0); B.sprint = false; speed = 4.0; }
      else if (carrier && carrier.team !== f.team) { setGoal(carrier.x, carrier.z, f.clock - B.pathAt > .6); B.sprint = true; }
      else if (carrier && carrier.team === f.team) { setGoal(carrier.x + TEAM[f.team].side * -2 + (f.id % 2 ? 2 : -2), carrier.z + (f.id % 2 ? 2.5 : -2.5)); }
      else if (flagRunner) { setGoal(flag.x, flag.z); B.sprint = true; }
      else if (power) setGoal(power.x, power.z);
      else if (hunt) { setGoal(hunt.x, hunt.z); if (Math.hypot(hunt.x - f.x, hunt.z - f.z) < 1.5) B.memory.clear(); }
      else {
        // Early in a round a team holds its own half and looks for a peek; then it pushes lane by lane.
        const live = game.liveFor(), own = TEAM[f.team].side, lane = [-10.5, 0, 10.5][B.role];
        const spots = game.holds[f.team], spot = spots[(f.id * 3 + (live < d.hold ? 0 : 1 + ((live / 9) | 0))) % spots.length];
        const x = live < d.hold || live < d.hold + 20 ? spot[0] : -own * (4 + (live % 12)), z = live < d.hold + 20 ? spot[1] : lane;
        setGoal(x, z); B.sprint = Math.hypot(x - f.x, z - f.z) > 9;
        if (!B.path.length && Math.random() < dt * .6) { B.goal = null; }
      }
      if (B.sprint && !holding) speed = 6.4;
      [vx, vz] = steer(speed);
      // Look where it is going, or toward where an enemy was last heard.
      const look = hunt && f.clock - hunt.at < 4 ? Math.atan2(hunt.x - f.x, hunt.z - f.z) : (Math.hypot(vx, vz) > .2 ? Math.atan2(vx, vz) : f.yaw);
      B.yawGoal = look; B.pitchGoal = 0; B.turn = 5;
      // Jump the low blocks it walks into sometimes, just for life.
      if (Math.random() < dt * .08) f.wantJump = true;
    }
    // Keep apart from team mates.
    for (const m of mates) { const dx = f.x - m.x, dz = f.z - m.z, dd = Math.hypot(dx, dz); if (dd < 1.3 && dd > 1e-3) { vx += dx / dd * 2; vz += dz / dd * 2; } }
    B.wantX = vx; B.wantZ = vz;
  }

  return { think: step, B };
}
