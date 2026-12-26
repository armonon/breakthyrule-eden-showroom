// BREAKLINE bots. Each one sees only what is in front of it and not behind a block or smoke, hears shots and running
// feet as a rough place, and shares what it knows with its team on a small blackboard. A round deals roles (an anchor,
// two lanes, a roamer) and a plan that changes after a loss. In a fight they peek from cover and go back, bait with a
// shoulder, pull out when their shields break, pile on a called target, trade a fallen mate, dodge with thrust and slide,
// charge and melee close up and flush cover with frags. Bots use the same weapons, damage and rules as the player: they
// only press buttons. think() decides ten times a second; moveBot() carries the body out every tick, including the
// climbs, vaults and drops of the walking grid, which take as long as a player's.
import { WEAPONS, SIM } from './rules.js?v=f62f81a2cbde';
import { BOUNDS, PAD_X, TEAM } from './arena.js?v=f62f81a2cbde';

export const DIFFICULTY = {
  easy: { react: [.95, 1.4], err: .153, settle: 2.1, lag: .22, head: .05, turn: 4, strafe: .55, wobble: .05, hold: 24, skill: 0 },
  normal: { react: [.7, 1.05], err: .14, settle: 1.83, lag: .16, head: .2, turn: 5.5, strafe: .75, wobble: .036, hold: 24, skill: 1 },
  hard: { react: [.55, .85], err: .123, settle: 1.55, lag: .125, head: .35, turn: 7, strafe: .85, wobble: .03, hold: 24, skill: 2 },
  expert: { react: [.46, .72], err: .106, settle: 1.33, lag: .11, head: .44, turn: 8.5, strafe: .9, wobble: .026, hold: 24, skill: 3 },
};
const CELL = .5, TURNS = [.6, -.6, 1.2, -1.2, 1.7, -1.7];     // the walking grid's cell; ways round
const FOV_HALF = 1.48;                 // 170 degrees of view
const angleTo = (a, b) => { const d = b - a; if (!Number.isFinite(d)) return 0; return Math.atan2(Math.sin(d), Math.cos(d)); };   // never loops, even on a bad angle
let RNG = Math.random;   // the match's own seeded generator, set on entry (sim.js)
const rnd = (a, b) => a + RNG() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = k => k * k * (3 - 2 * k);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------------------------------------------------------------- the team's shared blackboard
const PLANS = ['split', 'left', 'right', 'hold', 'press'];
function boardOf(game, team) {
  const all = game.boards || (game.boards = []);
  return all[team] || (all[team] = { round: -1, match: null, seen: new Map(), roles: new Map(), plan: 'split', focus: null, runner: null, route: null, routeAt: -9, dead: new Set(), trade: null });
}
function deal(board, game, team) {
  if (board.round === game.round && board.match === game.fighters[0]) return;
  const lost = board.match === game.fighters[0] && game.roundWins.length && game.roundWins[game.roundWins.length - 1] !== team;
  board.match = game.fighters[0]; board.round = game.round; board.seen.clear(); board.roles.clear(); board.dead.clear(); board.focus = null; board.runner = null; board.route = null; board.trade = null;
  // A loss changes the plan; a win mostly keeps it.
  if (lost || game.round <= 1) { let p; do p = PLANS[(RNG() * PLANS.length) | 0]; while (p === board.plan); board.plan = p; }
  // Deal by where everyone lands, so lanes don't cross: the two ends take the lanes, the middle holds and roams.
  const bots = game.fighters.filter(f => f.team === team && f.brain).sort((a, b) => a.slotIdx - b.slotIdx);
  const roles = [['anchor'], ['left', 'right'], ['left', 'anchor', 'right'], ['left', 'anchor', 'roamer', 'right']][bots.length - 1] || [];
  bots.forEach((f, i) => board.roles.set(f.id, game.rules.ffa ? 'roamer' : roles[i] || 'roamer'));
}
const sawEnemy = (board, o, x, y, z, clock, err, seen) => {
  let m = board.seen.get(o.id);
  if (!m) board.seen.set(o.id, m = { id: o.id, x: 0, y: 0, z: 0, at: -99, seenAt: -99, err: 0 });
  if (err > 0 && clock - m.seenAt < .6) return;                  // eyes beat ears
  const a = RNG() * 6.283, r = Math.sqrt(RNG()) * err;
  m.x = x + Math.sin(a) * r; m.z = z + Math.cos(a) * r; m.y = y; m.at = clock; m.err = err; if (seen) m.seenAt = clock;
};

export function createBrain(f, game) {
  if (game.rng) RNG = game.rng;
  const D = () => DIFFICULTY[game.teamDifficulty?.[f.team] || game.settings.difficulty] || DIFFICULTY.normal;   // teamDifficulty: the simulation's
  const B = { memory: new Map(), path: [], goal: null, target: null, thinkAt: (f.id % 8) * .0125, wantX: 0, wantZ: 0, sprint: false, role: 'roamer', state: 'idle' };
  const board = () => boardOf(game, f.team);
  let round = -1;
  function reset() {
    Object.assign(B, { target: null, seenAt: -99, lostAt: -99, lost: null, track: 0, react: 0, ex: 0, ey: 0, tx: 0, ty: 0, errAt: 0, aimHead: false,
      path: [], goal: null, pathAt: -99, fetch: null, huntUntil: 0, strafeDir: RNG() < .5 ? -1 : 1, strafeUntil: 0, flipAt: 0, fightX: 0, fightZ: 0, nadeAt: f.clock + rnd(2, 6), dashAt: 0, chargeAt: 0, suppressUntil: 0, hurtSeen: f.lastHurt,
      cover: null, coverAt: -9, peek: null, peekUntil: 0, peekFrom: null, baiting: false, retreatUntil: 0, pushUntil: 0, alarm: null, alarmAt: -9,
      checkAt: f.clock + 1.5, checkX: f.x, checkZ: f.z, sideUntil: 0, sideX: 0, sideZ: 0, stuck: 0, spot: null, spotUntil: 0, lane: 0, yawGoal: undefined, pitchGoal: 0, turn: 6, state: 'idle' });
    B.memory.clear(); B.smokeAt = 0; f.wantSmoke = null; f.link = null; f.mk = 0; f.dash = null; f.air = false;
  }
  reset();

  const eyeY = () => f.y + (f.crouch > .5 ? 1.15 : 1.6);
  function visible(o) {
    const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz); if (d > 75) return false;
    if (d > 1.6 && Math.abs(angleTo(f.yaw, Math.atan2(dx, dz))) > FOV_HALF) return false;
    return game.sight(f.x, eyeY(), f.z, o.x, o.y + (o.crouch > .5 ? .8 : 1.1), o.z) || game.sight(f.x, eyeY(), f.z, o.x, o.y + (o.crouch > .5 ? 1.28 : 1.68), o.z);
  }
  // At most two path searches in any tick, whoever asks; one, and a shorter one, where sixteen may ask.
  function search(x, z, y) {
    const use = game.navUse || (game.navUse = { at: -1, n: 0 }), at = game.timeIn;
    if (use.at !== at) { use.at = at; use.n = 0; }
    const many = game.rules.ffa; if (use.n >= (many ? 1 : 2)) return null; use.n++;
    return game.nav.path(f.x, f.z, x, z, f.y, y, many ? 2500 : undefined);
  }
  function setGoal(x, z, y = 0, fresh = 2.5) {
    x = clamp(x, BOUNDS.minX + .5, BOUNDS.maxX - .5); z = clamp(z, BOUNDS.minZ + .5, BOUNDS.maxZ - .5);
    const g = B.goal;
    if (g && Math.hypot(g[0] - x, g[1] - z) < 1.2 && Math.abs(g[2] - y) < .6 && f.clock - B.pathAt < fresh) return;
    if (f.link) return;
    const p = search(x, z, y); if (!p) return;
    if (!p.length && B.fetch && Math.abs(B.fetch.x - x) + Math.abs(B.fetch.z - z) < .1) { B.noFetch = B.fetch; B.fetch = null; }   // no way up to that gun: leave it
    B.goal = [x, z, y]; B.path = p; B.pathAt = f.clock;
    // The route was pulled straight from the middle of a cell, not from where the bot stands: where that first leg
    // clips a post or a corner, step to the middle of this cell first.
    const q = p[0] && (p[0].link ? p[0].link.from : p[0]);
    if (q && !game.nav.clear(f.x, f.z, q[0], q[1], f.y)) {
      const cx = BOUNDS.minX + (Math.floor((f.x - BOUNDS.minX) / CELL) + .5) * CELL, cz = BOUNDS.minZ + (Math.floor((f.z - BOUNDS.minZ) / CELL) + .5) * CELL;
      if (game.nav.free(cx, cz, f.y)) p.unshift([cx, cz, f.y]);
    }
  }
  function stay() { B.path.length = 0; B.goal = null; }
  // Velocity along the path. A link point is walked to by its take-off; moveBot starts the link there.
  function steer(speed) {
    const P = B.path;
    // A corner is left only once the next leg is open from here, or the corner itself is reached.
    while (P.length && !P[0].link) {
      const d = Math.hypot(P[0][0] - f.x, P[0][1] - f.z), n = P[1] && (P[1].link ? P[1].link.from : P[1]);
      if (d >= (P[1]?.link ? .2 : .4) || d > .12 && n && !game.nav.clear(f.x, f.z, n[0], n[1], f.y)) break;
      P.shift();
    }
    if (!P.length) return [0, 0];
    const p = P[0].link ? P[0].link.from : P[0], d = Math.hypot(p[0] - f.x, p[1] - f.z);
    if (Math.abs(p[2] - f.y) > 1 && !f.link && !f.air) { B.goal = null; P.length = 0; return [0, 0]; }   // fallen off the route
    if (d < .05) return [0, 0];
    const v = Math.min(speed, d * 12 + 1);
    return [(p[0] - f.x) / d * v, (p[1] - f.z) / d * v];
  }
  // To a spot close by: straight if the way is open, otherwise by a route.
  function goTo(spot, speed) {
    const x = spot[0] - f.x, z = spot[1] - f.z, l = Math.hypot(x, z); if (l <= .15) return [0, 0];
    if (game.nav.clear(f.x, f.z, spot[0], spot[1], f.y)) return [x / l * speed, z / l * speed];
    setGoal(spot[0], spot[1], spot[2], 9); return steer(speed);
  }
  // Heading into something (a strafe, a side-step, keeping off a mate): turn just enough to get past it.
  function around(vx, vz) {
    const s = Math.hypot(vx, vz); if (s < .5 || game.nav.free(f.x + vx / s * .35, f.z + vz / s * .35, f.y)) return [vx, vz];
    const a = Math.atan2(vx, vz);
    for (const turn of TURNS) { const b = a + turn * (f.id % 2 ? 1 : -1); if (game.nav.free(f.x + Math.sin(b) * .35, f.z + Math.cos(b) * .35, f.y)) return [Math.sin(b) * s, Math.cos(b) * s]; }
    return [vx, vz];
  }
  // A spot close by that the other one can't see.
  function findCover(from, reach = 6) {
    let best = null, bd = 1e9;
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * 6.283 + f.id, r = 1.2 + (k % 4) * (reach - 1.2) / 3, x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r;
      if (!game.nav.free(x, z, f.y) || !game.nav.clear(f.x, f.z, x, z, f.y)) continue;
      if (game.los(from.x, from.y + 1.6, from.z, x, f.y + 1.2, z)) continue;
      const d = r - Math.hypot(x - from.x, z - from.z) * .12; if (d < bd) { bd = d; best = [x, z, f.y]; }
    }
    return best;
  }
  function pickSlot(dist) {
    let best = f.slot, score = -1e9;
    f.weapons.forEach((w, i) => { const W = WEAPONS[w.kind]; if (!w.mag && !w.reserve) return; let s = (W.power ? 6 : 0) - Math.abs(dist - W.botRange) * (dist < W.botRange ? .6 : .35) + (w.mag ? 0 : -4) + (i === f.slot ? 1.5 : 0); if (W.pellets && dist > W.range * .8) s -= 20; if (s > score) { score = s; best = i; } });
    return best;
  }

  // Every tick: turn toward the aim chosen at the last decision.
  function aimStep(dt) {
    if (B.yawGoal === undefined) return; const t = B.turn * dt;
    // The realistic rules: what the gun kicked (B.kp, B.ky, from sim.js) is pulled back at a hand's pace, by skill, not at once.
    if (B.kp || B.ky) { const c = Math.exp(-dt * (2.6 + D().skill * 1.5)); B.kp *= c; B.ky *= c; if (Math.abs(B.kp) + Math.abs(B.ky) < 1e-4) B.kp = B.ky = 0; }
    f.yaw += clamp(angleTo(f.yaw, B.yawGoal + (B.ky || 0)), -t, t); f.pitch += clamp(B.pitchGoal + (B.kp || 0) - f.pitch, -t, t);
  }
  function step(dt) {
    if (game.rng) RNG = game.rng;
    if (round !== game.round) { round = game.round; reset(); }
    aimStep(dt); if (f.clock >= B.thinkAt) { B.thinkAt = Math.max(B.thinkAt + .1, f.clock + .05); think(.1); }
  }

  function perceive(bd, enemies) {
    let best = null, bs = 1e9;
    for (const o of enemies) {
      const d = flat(o, f);
      if (visible(o)) {
        sawEnemy(bd, o, o.x, o.y, o.z, f.clock, 0, true);
        let s = d - (o.shield <= 0 ? 6 : 0) - (o.flag ? 40 : 0) - (o === B.target ? 3 : 0) - (o === f.lastHurtBy && f.clock - f.lastHurt < 1.5 ? 4 : 0);
        const F = bd.focus; if (F && F.id === o.id && f.clock - F.at > .35 && D().skill > 0) s -= 6;   // the called target
        if (s < bs) { bs = s; best = o; }
      } else if (o.firedAt > 0 && f.clock - o.firedAt < .25 && d < 34) sawEnemy(bd, o, o.x, o.y, o.z, f.clock, d * .09 + .5, false);
      else if (d < 8 && Math.hypot(o.vx, o.vz) > 5.5 && o.crouch < .5) sawEnemy(bd, o, o.x, o.y, o.z, f.clock, 1.3, false);
      const m = bd.seen.get(o.id); if (m) B.memory.set(o.id, m);
    }
    // Being shot gives away roughly where from.
    if (f.lastHurt !== B.hurtSeen) {
      B.hurtSeen = f.lastHurt; const by = f.lastHurtBy;
      if (by && by.alive && by.team !== f.team) { sawEnemy(bd, by, by.x, by.y, by.z, f.clock, flat(by, f) * .06 + .4, false); B.alarm = bd.seen.get(by.id); B.alarmAt = f.clock; }
    }
    return best;
  }

  function think(dt) {
    const d = D(), bd = board(); deal(bd, game, f.team); B.role = bd.roles.get(f.id) || 'roamer';
    const enemies = [], mates = [];
    for (const o of game.fighters) if (o !== f) (o.team !== f.team ? (o.alive ? enemies : null) : mates)?.push(o);
    // A mate has fallen: whoever is near goes after the one who did it.
    for (const m of mates) if (!m.alive && !bd.dead.has(m.id)) { bd.dead.add(m.id); const by = m.lastHurtBy; if (by?.alive) { sawEnemy(bd, by, by.x, by.y, by.z, f.clock, 1.5, false); bd.trade = { id: by.id, at: f.clock, x: m.x, z: m.z }; } }
    const alive = mates.filter(m => m.alive);
    f.wantFire = false; f.wantMelee = false; f.wantReload = false; f.wantFrag = null; f.wantJump = false; f.wantCrouch = false; f.wantDash = null; f.wantSlide = false; f.wantCharge = null; f.wantFlag = false;
    let seen = perceive(bd, enemies);
    const thief = game.flag.carrier; if (thief && thief.team !== f.team) sawEnemy(bd, thief, thief.x, thief.y, thief.z, f.clock, 1, false);   // the flag is marked for everyone
    if (seen !== B.target) {
      if (seen) { const again = B.lost === seen && f.clock - B.lostAt < 1.5; B.react = rnd(...d.react) * (again ? .45 : 1); B.track = again ? d.settle : 0; B.errAt = 0; B.aimHead = RNG() < d.head; if (!again) B.peek = null; }
      if (B.target && !seen) { B.lost = B.target; B.lostAt = f.clock; B.suppressUntil = RNG() < .5 ? f.clock + rnd(.4, 1.1) : 0; }
      B.target = seen;
    }
    if (seen) { const F = bd.focus, cur = F && game.fighters[F.id]; if (!cur?.alive || f.clock - F.last > 2) bd.focus = { id: seen.id, at: f.clock, last: f.clock }; else if (F.id === seen.id) F.last = f.clock; else if (seen.shield <= 0 && cur.shield > 0) bd.focus = { id: seen.id, at: f.clock, last: f.clock }; }

    // How the round stands, for playing safe or taking risks near time.
    const hp = list => list.reduce((s, o) => s + (o.alive ? o.shield + o.health : 0), 0);
    const mine = alive.length + 1, theirs = enemies.length, late = game.timer < 35 && !game.rules.ffa;
    const behind = late && (mine < theirs || mine === theirs && hp(mates) + f.shield + f.health < hp(enemies));
    const ahead = late && !behind;
    let vx = 0, vz = 0;
    const ducking = !seen && B.peek && !f.flag && B.lost?.alive && f.clock - B.lostAt < 3.5 && !behind;
    if (seen && !f.flag) { [vx, vz] = fight(dt, d, bd, seen, enemies, alive, behind); B.fightX = vx; B.fightZ = vz; }
    else if (!f.flag && !ducking && B.lost && f.clock - B.lostAt < .5 && f.clock >= B.retreatUntil) [vx, vz] = [B.fightX, B.fightZ];
    else if (f.clock < B.retreatUntil && B.cover && !f.flag && !behind) { B.state = 'retreat'; setGoal(B.cover[0], B.cover[1], B.cover[2], 9); [vx, vz] = steer(5.4); if (Math.hypot(B.cover[0] - f.x, B.cover[1] - f.z) < .5) f.wantCrouch = true; }
    else if (ducking) [vx, vz] = behindCover(d, bd, alive);
    else [vx, vz] = travel(dt, d, bd, enemies, alive, behind, ahead);

    // Stuck: trying to go somewhere and not getting there.
    if (f.clock >= B.checkAt) {
      if (Math.hypot(vx, vz) > 1.5 && !f.link && Math.hypot(f.x - B.checkX, f.z - B.checkZ) < .6) {
        B.stuck++; B.goal = null; B.path.length = 0; B.spot = null; B.cover = null;
        const a = Math.atan2(vx, vz) + (RNG() < .5 ? 1.6 : -1.6) + rnd(-.5, .5); B.sideX = Math.sin(a) * 3.5; B.sideZ = Math.cos(a) * 3.5; B.sideUntil = f.clock + .5;
      }
      B.checkAt = f.clock + 1.5; B.checkX = f.x; B.checkZ = f.z;
    }
    if (f.clock < B.sideUntil) { vx = B.sideX; vz = B.sideZ; }
    const away = flee(d); if (away) { vx = away[0]; vz = away[1]; B.state = 'flee'; f.wantCrouch = false; }
    // Keep apart from team mates: only sideways to where each is going, so a doorway never jams.
    const sp = Math.hypot(vx, vz);
    for (const m of alive) {
      const dx = f.x - m.x, dz = f.z - m.z, dd = Math.hypot(dx, dz); if (dd > 1.2 || Math.abs(m.y - f.y) > 1) continue;
      if (sp > .5) { const sx = -vz / sp, sz = vx / sp, side = dx * sx + dz * sz >= (dd < .2 ? (f.id > m.id ? -1 : 1) : 0) ? 1 : -1; const k = 1.6 * (1 - dd / 1.2); if (game.nav.free(f.x + sx * side * .4, f.z + sz * side * .4, f.y)) { vx += sx * side * k; vz += sz * side * k; } }
      else if (dd > 1e-3 && dd < .9) { vx += dx / dd * 1.2; vz += dz / dd * 1.2; }
    }
    if (!B.path[0]?.link) [vx, vz] = around(vx, vz);
    B.wantX = vx; B.wantZ = vz;
  }

  function fight(dt, d, bd, o, enemies, alive, behind) {
    const dist = flat(o, f), dy = o.y - f.y;
    const slot = pickSlot(dist); if (slot !== f.slot) f.wantSlot = slot;
    const w = f.weapons[f.slot], W = WEAPONS[w.kind];
    // Aim: a little behind a moving target, with an error that settles as it tracks and wanders while it does.
    B.track += dt;
    const head = W.precision && o.shield <= 0 && B.aimHead;
    const tx = o.x - o.vx * d.lag, tz = o.z - o.vz * d.lag, ty = o.y + (head ? (o.crouch > .5 ? 1.28 : 1.68) : (o.crouch > .5 ? .85 : 1.15));
    const wantYaw = Math.atan2(tx - f.x, tz - f.z), wantPitch = Math.atan2(ty - eyeY(), Math.hypot(tx - f.x, tz - f.z));
    if (f.clock >= B.errAt) {
      const across = Math.abs(o.vx * Math.cos(wantYaw) - o.vz * Math.sin(wantYaw));
      const spread = d.err * (.35 + 1.65 * Math.exp(-B.track / d.settle)) + across * d.err * .09;
      B.errAt = f.clock + rnd(.22, .45); B.tx = (RNG() - RNG()) * spread * 2; B.ty = (RNG() - RNG()) * spread;
    }
    B.ex += (B.tx - B.ex) * .45; B.ey += (B.ty - B.ey) * .45;
    B.yawGoal = wantYaw + B.ex; B.pitchGoal = wantPitch + B.ey; B.turn = d.turn;
    B.react -= dt;
    const onTarget = Math.abs(angleTo(f.yaw, wantYaw)) < Math.max(.04, .5 / Math.max(dist, 1)) + d.err;
    const reach = W.pellets ? 10 : W.range * .85;
    const ready = B.react <= 0 && onTarget && w.mag > 0 && dist < reach && (!game.rules.sim || (f.ads ?? 1) >= (dist < 6 ? .5 : 1));
    if (ready && !B.baiting) f.wantFire = true;
    if (dist < 1.9 && Math.abs(dy) < 1.2 && f.meleeCool <= 0 && B.react <= .2) f.wantMelee = true;
    if (!w.mag) f.wantReload = true;

    const shotgun = !W.pellets && !o.flag && WEAPONS[o.weapons[o.slot].kind].pellets;
    const near = alive.filter(m => flat(m, f) < 14).length + 1, foes = enemies.filter(e => flat(e, o) < 9).length;
    const mineHp = f.shield + f.health, theirHp = o.shield + o.health;
    const trade = bd.trade && bd.trade.id === o.id && f.clock - bd.trade.at < 4;
    const opened = game.liveFor() > 30;
    let press = behind || o.flag || trade && opened || o.shield <= 0 && f.shield > 0 && dist < (opened ? 16 : 7) || near > foes && mineHp >= theirHp - 10 && game.liveFor() > 32 || game.liveFor() > 50 && mineHp >= theirHp || W.pellets && dist < 6;
    if (shotgun && !behind && dist < 16) press = false;
    // Shields gone and the worse off: get out of sight.
    if (!press && mineHp < 55 && theirHp > mineHp - 15 && f.clock > B.retreatUntil + 3 && dist > 3) { B.cover = findCover(o, 8); if (B.cover) B.retreatUntil = f.clock + rnd(2.5, 5); }
    // Dodge when hit: a burst of thrust or a slide across.
    if (d.skill > 0 && !game.rules.sim && f.clock - f.lastHurt < .25 && f.clock > B.dashAt) {
      B.dashAt = f.clock + 3.4 - d.skill * .4;
      if (RNG() < .2 + d.skill * .2) {
        const side = RNG() < .5 ? -1 : 1, px = (o.z - f.z) / (dist || 1) * side, pz = -(o.x - f.x) / (dist || 1) * side;
        const k = game.nav.clear(f.x, f.z, f.x + px * 3, f.z + pz * 3, f.y) ? 1 : -1;
        if (RNG() < .65) f.wantDash = [px * k, pz * k]; else f.wantSlide = true;
      }
    }
    // Close and weak, or looking elsewhere: shoulder charge.
    const facing = Math.abs(angleTo(o.yaw, Math.atan2(f.x - o.x, f.z - o.z)));
    if (!game.rules.sim && !shotgun && dist > 2 && dist < 3.8 && Math.abs(dy) < .5 && f.clock > B.chargeAt && B.react <= 0 && (theirHp <= 95 || facing > 1.6)) {
      B.chargeAt = f.clock + 5; if (RNG() < .25 + d.skill * .2 && game.nav.clear(f.x, f.z, o.x, o.z, f.y)) f.wantCharge = [(o.x - f.x) / dist, (o.z - f.z) / dist];
    }

    let vx = 0, vz = 0;
    if (f.clock < B.retreatUntil && B.cover) {
      if (dist > 6) coverWithSmoke(o, .12 + d.skill * .08);
      B.state = 'retreat'; B.baiting = false; setGoal(B.cover[0], B.cover[1], B.cover[2], 9); [vx, vz] = steer(5.4);
      if (w.mag < W.mag * .7 && w.reserve) f.wantReload = true;
      if (Math.hypot(B.cover[0] - f.x, B.cover[1] - f.z) < .5) f.wantCrouch = true;
      return [vx, vz];
    }
    // Peek and go back.
    if (dist > 5 && !press) {
      if (f.clock >= B.peekUntil) {
        if (B.peek === 'out') {
          // Low cover right here hides a crouch; otherwise step behind something.
          const low = !game.los(o.x, o.y + 1.6, o.z, f.x, f.y + 1.3, f.z);
          B.cover = low ? [f.x, f.z, f.y] : findCover(o, 3.5); B.peekFrom = [f.x, f.z, f.y];
          B.peek = B.cover ? 'in' : 'out'; B.peekUntil = f.clock + (B.cover ? rnd(1.2, 2.6) * (game.liveFor() > 34 ? .6 : 1) : rnd(.6, 1.2)); B.baiting = false;
        } else {
          if (B.peek !== 'in') B.peekFrom = [f.x, f.z, f.y];
          B.baiting = B.peek === 'in' && d.skill > 1 && RNG() < .22;
          B.peek = 'out'; B.peekUntil = f.clock + (B.baiting ? .3 : rnd(.7, 1.4));
        }
      }
    } else { B.peek = null; B.baiting = false; }
    if (B.peek === 'in' && B.cover) {
      B.state = 'peek-in'; f.wantCrouch = true; f.wantFire = false;
      [vx, vz] = goTo(B.cover, 3.8);
      if (w.mag < W.mag * .5 && w.reserve) f.wantReload = true;
      return [vx, vz];
    }
    B.state = press ? 'press' : B.peek ? 'peek-out' : 'strafe';
    if (f.clock > B.strafeUntil) { B.strafeDir = -B.strafeDir; B.strafeUntil = f.clock + rnd(.4, 1.2); if (RNG() < .06 * d.strafe) f.wantJump = true; }
    const fx = (o.x - f.x) / (dist || 1), fz = (o.z - f.z) / (dist || 1);
    const pref = shotgun ? Math.max(W.botRange, 13) : W.botRange, push = dist > pref + 3 || press && dist > pref * .7 ? 1 : dist < pref - (shotgun ? 1 : 3) ? -1 : 0;
    const s = d.strafe * (B.baiting ? 1.2 : 1);
    vx = (fx * push + fz * B.strafeDir * s) * 3.6; vz = (fz * push - fx * B.strafeDir * s) * 3.6;
    if (!game.nav.free(f.x + vx * .25, f.z + vz * .25, f.y)) {
      if (f.clock > B.flipAt) { B.strafeDir = -B.strafeDir; B.flipAt = f.clock + .9; B.strafeUntil = Math.max(B.strafeUntil, B.flipAt); }
      vx = fx * push * 3.6; vz = fz * push * 3.6;
      if (!game.nav.free(f.x + vx * .25, f.z + vz * .25, f.y)) { if (push > 0) { setGoal(o.x, o.z, o.y); [vx, vz] = steer(4.2); } else vx = vz = 0; }
    }
    return [vx, vz];
  }

  // The one smoke of a life: dropped between itself and whoever is shooting, to get away or to carry the flag through.
  function coverWithSmoke(o, chance) {
    if (!(f.smokes > 0) || f.busy || f.clock < (B.smokeAt || 0)) return;
    B.smokeAt = f.clock + 3; if (RNG() > chance) return;
    const k = Math.min(.45, 7 / Math.max(1, flat(o, f))); f.wantSmoke = [f.x + (o.x - f.x) * k, f.y, f.z + (o.z - f.z) * k];
  }
  // A live grenade close by (an enemy's, or its own come back): once it has noticed it, it runs. Better bots notice
  // sooner and more often; an easy one is caught half the time. Decided once per grenade.
  const NOTICE = [[.5, .85], [.78, .55], [.92, .38], [.97, .28]];   // by skill: chance to notice at all, seconds it takes
  function flee(d) {
    let worst = null, wd = 1e9;
    for (const n of game.grenades) {
      if (n.smoke || n.t <= 0 || (n.f.team === f.team && n.f !== f)) continue;
      const p = n.m.position, dd = Math.hypot(p.x - f.x, p.y - f.y - 1, p.z - f.z); if (dd < wd) { wd = dd; worst = n; }
    }
    const R = game.rules.frag; if (!worst || wd > R.radius + 1.2) { B.fleeOf = null; return null; }
    if (B.fleeOf !== worst) { const [chance, wait] = NOTICE[d.skill] || NOTICE[1]; B.fleeOf = worst; B.fleeAt = RNG() < chance ? f.clock + wait * rnd(.7, 1.3) : Infinity; }
    if (f.clock < B.fleeAt || f.link) return null;
    const p = worst.m.position, a = Math.atan2(f.x - p.x, f.z - p.z);
    for (const t of [0, .7, -.7, 1.4, -1.4]) { const x = Math.sin(a + t), z = Math.cos(a + t); if (game.nav.free(f.x + x * 1.2, f.z + z * 1.2, f.y)) return [x * 6.2, z * 6.2]; }
    return [Math.sin(a) * 6.2, Math.cos(a) * 6.2];
  }
  // A frag over the cover they went behind, never near a mate or itself.
  function tossFrag(d, lost, alive) {
    const dist = flat(lost, f);
    if (f.frags > 0 && game.liveFor() > 30 && f.clock > B.nadeAt && f.clock - B.lostAt > .5 && dist > 6 && dist < 17 && !alive.some(m => flat(m, lost) < 6) && game.los(f.x, eyeY() + 1.6, f.z, lost.x, lost.y + 2.2, lost.z)) {
      B.nadeAt = f.clock + rnd(5, 9); if (RNG() < .35 + d.skill * .2) f.wantFrag = [lost.x, lost.y, lost.z];
    }
  }
  // Ducked out of sight mid fight: stay down for the moment chosen, then step back out to where it was peeking from.
  function behindCover(d, bd, alive) {
    const m = bd.seen.get(B.lost.id) || B.lost, w = f.weapons[f.slot], W = WEAPONS[w.kind];
    B.yawGoal = Math.atan2(m.x - f.x, m.z - f.z); B.pitchGoal = clamp(Math.atan2(m.y + 1.2 - eyeY(), Math.max(2, flat(m, f))), -.8, .8); B.turn = d.turn;
    if (w.mag < W.mag * .6 && w.reserve) f.wantReload = true;
    tossFrag(d, m, alive);
    if (f.clock >= B.peekUntil) { if (B.peek === 'in') { B.peek = 'out'; B.peekUntil = f.clock + rnd(.7, 1.3); } else B.peek = null; }
    const spot = B.peek === 'in' ? B.cover : B.peek === 'out' ? B.peekFrom : null;
    if (!spot) return [0, 0];
    B.state = B.peek === 'in' ? 'peek-in' : 'peek-out'; if (B.peek === 'in') f.wantCrouch = true;
    return goTo(spot, 3.8);
  }

  // The newest thing the team knows about an enemy, nearest first among the fresh ones.
  function contact(bd, age) {
    let best = null, bs = 1e9;
    for (const m of bd.seen.values()) { if (f.clock - m.at > age || !game.fighters[m.id]?.alive) continue; const s = flat(m, f) + (f.clock - m.at) * 3; if (s < bs) { bs = s; best = m; } }
    return best;
  }

  function travel(dt, d, bd, enemies, alive, behind, ahead) {
    B.peek = null; B.baiting = false; B.track = 0;
    const flag = game.flag, carrier = flag.carrier, own = game.side[f.team], live = game.liveFor();
    const slot = pickSlot(14); if (slot !== f.slot) f.wantSlot = slot;
    const w = f.weapons[f.slot]; if (w.mag < WEAPONS[w.kind].mag * .6 && w.reserve) f.wantReload = true;
    const hunt = contact(bd, 9);
    let speed = 4.4; B.sprint = false;
    // What just happened in front of this bot comes first.
    const lost = B.lost?.alive && f.clock - B.lostAt < 2.5 ? bd.seen.get(B.lost.id) : null;
    if (lost && !f.flag) {
      const dist = flat(lost, f);
      tossFrag(d, lost, alive);
      // Keep a few rounds on the corner for a moment.
      if (f.clock < B.suppressUntil && WEAPONS[w.kind].auto && w.mag > WEAPONS[w.kind].mag * .35 && !alive.some(m => flat(m, lost) < 3) && game.los(f.x, eyeY(), f.z, lost.x, lost.y + 1.5, lost.z)) {
        const yaw = Math.atan2(lost.x - f.x, lost.z - f.z); B.yawGoal = yaw; B.pitchGoal = Math.atan2(lost.y + 1.3 - eyeY(), dist); if (Math.abs(angleTo(f.yaw, yaw)) < .1) f.wantFire = true;
        B.state = 'suppress'; return [0, 0];
      }
    }
    // In a building whose floors break (shake-sim.js): someone close above or below is reached through the floor.
    const dig = game.dig && hunt && !f.flag ? game.dig(f, hunt) : null;
    if (dig) { B.state = 'dig'; B.yawGoal = dig[0]; B.pitchGoal = dig[1]; B.turn = d.turn; if (Math.abs(f.pitch - dig[1]) < .15) f.wantFire = true; stay(); return [0, 0]; }
    const pad = game.side[1 - f.team] * PAD_X;
    let gx = null, gz = 0, gy = 0, fresh = 2.5;
    if (f.flag) { for (const m of B.memory.values()) if (f.clock - m.at < 1.5 && flat(m, f) > 6) { coverWithSmoke(m, .3); break; }
      B.state = 'carry'; gx = pad; gz = 0; speed = 4.6; fresh = 4; }
    else if (carrier && carrier.team === f.team) {
      // Escort: the first goes ahead toward the pad, the second beside, the rest behind.
      const k = alive.filter(m => m.brain && m !== carrier && m.id < f.id).length, dir = Math.sign(pad - carrier.x) || -own;
      B.state = 'escort-' + (k === 0 ? 'ahead' : k === 1 ? 'beside' : 'rear');
      gx = carrier.x + dir * (k === 0 ? 5 : k === 1 ? .5 : -3); gz = carrier.z + (k === 0 ? 0 : k === 1 ? (carrier.z > 0 ? -2.6 : 2.6) : (carrier.z > 0 ? -1.5 : 1.5)); gy = carrier.y; B.sprint = true; fresh = .8;
    } else if (carrier) {
      // Cut off the route, not the back: the first point of it this bot can reach before the carrier does.
      B.state = 'intercept';
      if (!bd.route || f.clock - bd.routeAt > 1) { bd.route = [[carrier.x, carrier.z, carrier.y], [(carrier.x + game.side[1 - carrier.team] * PAD_X) / 2, carrier.z * .5, 0], [game.side[1 - carrier.team] * PAD_X, 0, 0]]; const r = search2(carrier, game.side[1 - carrier.team] * PAD_X, 0); if (r?.length) bd.route = r; bd.routeAt = f.clock; }
      let px = carrier.x, pz = carrier.z, along = 0, pick = bd.route[bd.route.length - 1];
      for (const p of bd.route) {
        const len = Math.hypot(p[0] - px, p[1] - pz), n = Math.max(1, Math.ceil(len / 3));
        let found = false;
        for (let i = 1; i <= n; i++) { const x = px + (p[0] - px) * i / n, z = pz + (p[1] - pz) * i / n; if (Math.hypot(x - f.x, z - f.z) / 5.5 < (along + len * i / n) / 4.6) { pick = [x, z, p[2]]; found = true; break; } }
        if (found) break; along += len; px = p[0]; pz = p[1];
      }
      gx = pick[0]; gz = pick[1]; gy = pick[2]; B.sprint = true; fresh = 1;
      if (flat(carrier, f) < 6) { gx = carrier.x; gz = carrier.z; gy = carrier.y; }
    } else {
      // Who runs for a live flag: the nearest bot, and it stays theirs unless another is much nearer.
      let runner = false;
      if (flag.live) {
        const cur = bd.runner !== null ? game.fighters[bd.runner] : null, md = flat(flag, f);
        if (!cur?.alive || md < flat(flag, cur) - 6) bd.runner = f.id;
        // With two or more in hand the round is better won by finishing them off than by leaving the fight for the flag.
        const clearlyUp = alive.length + 1 >= enemies.length + 1 && md > 3;
        runner = bd.runner === f.id && (behind || !ahead && !clearlyUp) && (live >= 39);
      }
      // Pad guns: one each. A bot already holding a pad or power gun leaves the rest for its team mates.
      const padGun = k => WEAPONS[k]?.tier === 'pad' || WEAPONS[k]?.tier === 'power';
      const power = B.fetch?.ready && game.pickups.includes(B.fetch) && !f.weapons.some(x => x.kind === B.fetch.kind || WEAPONS[x.kind].power) ? B.fetch : game.pickups.find(p => p.ready && p !== B.noFetch && padGun(p.kind) && (!WEAPONS[p.kind].pellets || B.role === 'roamer' || B.role === 'left' && game.round % 3 === 0) && Math.hypot(p.x - f.x, p.z - f.z) < (B.role === 'roamer' && live > 18 ? 20 : 11) && !f.weapons.some(x => x.kind === p.kind || WEAPONS[x.kind].power || WEAPONS[x.kind].tier === 'pad' && WEAPONS[p.kind].tier === 'pad') && (p.x * own > -3 || live > 25));
      // A shield lying near, and none on: go and get it.
      const armour = f.shield <= 0 && game.pickups.find(p => p.ready && p.kind === 'shield' && Math.abs(p.y - f.y) < 2 && Math.hypot(p.x - f.x, p.z - f.z) < (B.role === 'anchor' ? 9 : 16));
      const trade = bd.trade && f.clock - bd.trade.at < 4 && Math.hypot(bd.trade.x - f.x, bd.trade.z - f.z) < 15 ? bd.seen.get(bd.trade.id) : null;
      f.wantFlag = runner;   // only the one sent for it picks it up; the rest walk past
      if (runner) { B.state = 'flag'; gx = flag.x; gz = flag.z; gy = flag.y; B.sprint = true; }
      else if (trade && game.fighters[trade.id].alive) { B.state = 'trade'; gx = trade.x; gz = trade.z; gy = trade.y; B.sprint = true; fresh = 1; }
      else if (power) { B.state = 'power'; B.fetch = power; gx = power.x; gz = power.z; gy = power.y; }
      else if (armour) { B.state = 'power'; gx = armour.x; gz = armour.z; gy = armour.y; B.sprint = true; }
      else if (hunt && !ahead && (f.clock < B.huntUntil || behind || alive.length + 1 >= enemies.length + 2 && live > 36 || B.role === 'roamer' && live > 32 || bd.plan === 'press' && live > 36 || game.rules.ffa || flat(hunt, f) < 7 && B.role !== 'anchor' || live > 42)) {
        // Come at it from this bot's own lane.
        B.state = 'hunt'; if (f.clock >= B.huntUntil) B.huntUntil = f.clock + 4; const dist = flat(hunt, f), side = B.role === 'left' ? -1 : B.role === 'right' ? 1 : 0;
        gx = hunt.x; gz = hunt.z + (dist > 12 ? side * 6 : 0); gy = dist > 12 && side && !game.level ? 0 : hunt.y; B.sprint = dist > 14;
      } else {
        if (!B.spot || f.clock > B.spotUntil) {
          B.spot = chooseSpot(d, bd, live, ahead); B.spotUntil = f.clock + rnd(4, 8);
        }
        B.state = 'hold'; gx = B.spot[0]; gz = B.spot[1]; gy = B.spot[2]; B.sprint = live > 45 && Math.hypot(gx - f.x, gz - f.z) > 9; if (!B.sprint) speed = 3; fresh = 6;
        // Just lost sight of someone: watch that corner a moment before walking off to the next spot.
        if (B.lost && f.clock - B.lostAt < 1.5 && live < 38) { gx = null; stay(); }
        else if (Math.hypot(gx - f.x, gz - f.z) < .6 && Math.abs(gy - f.y) < .5) { gx = null; stay(); if (live < 2 * d.hold && f.y < .1) f.wantCrouch = !!hunt && f.clock - hunt.at > 1; }
        else if (live > 30 && !ahead && f.clock > B.spotUntil - 2) B.spot = null;
      }
    }
    let vx = 0, vz = 0;
    if (B.sprint) speed = game.rules.sim ? (f.spent ? SIM.speed.jog : SIM.speed.sprint) : 6.4;
    if (f.pace) speed *= f.pace;   // how the ground lets them go (shake-sim.js footing)
    if (gx !== null) { setGoal(gx, gz, gy, fresh); [vx, vz] = steer(speed); if (!B.path.length && B.state === 'hold') B.spot = null; }
    // Look where an enemy was last known (pre-aiming the corner), else where it is going.
    let yaw = f.yaw, pitch = 0;
    const alarm = B.alarm && f.clock - B.alarmAt < 1.5 ? B.alarm : null, known = alarm || lost || (hunt && f.clock - hunt.at < 5 ? hunt : null);
    if (known) { yaw = Math.atan2(known.x - f.x, known.z - f.z); pitch = Math.atan2(known.y - f.y - .3, Math.max(2, flat(known, f))); }
    else if (Math.hypot(vx, vz) > .5) yaw = Math.atan2(vx, vz) + Math.sin(f.clock * 1.7 + f.id) * .5;
    else yaw = Math.atan2(-own, 0) + Math.sin(f.clock * .9 + f.id * 2) * 1.1;
    B.yawGoal = yaw; B.pitchGoal = clamp(pitch, -.8, .8); B.turn = alarm ? d.turn : 4 + d.skill;
    return [vx, vz];
  }
  // A search for the team's sake (the carrier's way home), inside the same budget.
  function search2(o, x, z) {
    const use = game.navUse || (game.navUse = { at: -1, n: 0 }), at = game.timeIn;
    if (use.at !== at) { use.at = at; use.n = 0; }
    if (use.n >= 2) return null; use.n++;
    return game.nav.path(o.x, o.z, x, z, o.y, 0);
  }
  // Somewhere to wait: the anchor on its own side (or a high place), the lanes forward as the round goes on.
  function chooseSpot(d, bd, live, ahead) {
    if (game.rules.ffa) {   // everybody for themselves: anywhere in the building, about half the time on another storey
      const floors = game.L.floors || [0], here = floors.reduce((a, b) => Math.abs(b - f.y) < Math.abs(a - f.y) ? b : a), y = RNG() < .5 ? here : floors[(RNG() * floors.length) | 0];
      const wx = clamp(f.x + rnd(-16, 16), -19, 19), wz = clamp(f.z + rnd(-14, 14), -15, 15); let best = null, bs = 1e9;
      for (const list of game.holds) for (const s of list) { if ((s[2] || 0) !== y) continue; const v = Math.hypot(s[0] - wx, s[1] - wz) + RNG() * 2; if (v < bs && game.nav.free(s[0], s[1], y)) { bs = v; best = [s[0], s[1], y]; } }
      return best || [wx, wz, y];
    }
    const own = game.side[f.team], side = B.role === 'left' ? -1 : B.role === 'right' ? 1 : 0;
    const laneZ = bd.plan === 'left' && side ? (side < 0 ? -.7 : -.35) * BOUNDS.maxZ : bd.plan === 'right' && side ? (side > 0 ? .7 : .35) * BOUNDS.maxZ : side * .65 * BOUNDS.maxZ;
    const stage = ahead ? 0 : live < d.hold || bd.plan === 'hold' && live < 32 ? 0 : live < 38 ? 1 : 2;
    if (B.role === 'anchor') {
      const high = game.nav.perches.filter(p => p[0] * own > 1 && p[0] * own < 18);
      if (high.length && RNG() < .5) return high[(RNG() * high.length) | 0];
    }
    const depth = B.role === 'anchor' ? [16, 13, game.flag.live ? 15 : 8] : [15, 9, -3];   // with the flag out, the anchor guards the pad it would be run to
    const wx = own * depth[stage] + rnd(-2, 2), wz = (B.role === 'anchor' || B.role === 'roamer' ? rnd(-6, 6) : laneZ) + rnd(-1.5, 1.5);
    const floor = game.level ? game.level(f) : 0;   // which storey, in a building with more than one
    // The covered spot nearest to where this role wants to be.
    let best = null, bs = 1e9;
    for (const s of game.holds[f.team]) { const sx = stage > 1 && B.role !== 'anchor' ? -s[0] : s[0]; const y = s[2] || 0; if (game.level && y !== floor || !game.nav.free(sx, s[1], y)) continue; const v = Math.hypot(sx - wx, s[1] - wz) + RNG() * 3; if (v < bs) { bs = v; best = [sx, s[1], y]; } }
    return best && bs < 9 ? best : [wx, wz, floor];
  }

  return { think: step, B, reset };
}

// ---------------------------------------------------------------- the body, every tick
const GRAVITY = 15;
const LINK_BUSY = { climb: true, vault: true, jump: true, drop: false };   // hands full: no shooting

// Carries out what the brain asked for. world: { pushOut, damage, rules, snd }.
export function moveBot(f, dt, game, world) {
  if (game.rng) RNG = game.rng;
  const B = f.brain.B, nav = game.nav;
  f.busy = false; f.air = false;
  if (f.wantSlot !== undefined && f.wantSlot !== f.slot) { f.slot = f.wantSlot; f.weapons[f.slot].burstLeft = 0; } f.wantSlot = undefined;
  // Start a climb, vault or drop when standing at its take-off.
  const next = B.path[0];
  if (!f.link && next?.link && !f.dash) {
    const a = next.link.from;
    const rise = next[2] - a[2], slow = world.rules.sim ? next.link.type === 'vault' ? SIM.vaultTime : rise > SIM.vault ? SIM.mantleTime : rise > 0 ? .7 : next.link.dur : next.link.dur;   // climbing takes a person's time
    if (Math.hypot(a[0] - f.x, a[1] - f.z) < .3 && Math.abs(a[2] - f.y) < .4) { f.link = { type: next.link.type, dur: slow, t: 0, x0: f.x, y0: f.y, z0: f.z, x1: next[0], y1: next[2], z1: next[1] }; B.path.shift(); }
  }
  if (f.link) {
    const L = f.link; L.t += dt; const k = Math.min(1, L.t / L.dur);
    let u = k, y;
    if (L.type === 'drop') { u = Math.min(1, k / .45); const q = clamp((k - .2) / .8, 0, 1); y = L.y0 + (L.y1 - L.y0) * q * q; }
    else if (L.type === 'vault') y = L.y0 + (L.y1 - L.y0) * k + Math.sin(k * Math.PI) * 1.15;
    else { u = smooth(clamp((k - .45) / .55, 0, 1)); y = L.y0 + (L.y1 - L.y0) * smooth(Math.min(1, k / .65)); }   // up the face, then over the edge
    const x = L.x0 + (L.x1 - L.x0) * u, z = L.z0 + (L.z1 - L.z0) * u;
    f.vx = (L.x1 - L.x0) / L.dur; f.vz = (L.z1 - L.z0) / L.dur; f.x = x; f.z = z; f.y = y; f.vy = 0; f.crouch = 0;
    f.busy = LINK_BUSY[L.type]; f.air = L.type !== 'climb';
    // The same words the walker gives the page, so a bot's vault and climb are drawn like a person's.
    f.mk = L.type === 'vault' ? 1 : L.type === 'climb' ? (L.y1 - L.y0 > SIM.vault ? 3 : 2) : 0; f.mp = k; f.mv = f.mk === 1 ? 2 + (f.id & 1) : 1;
    if (f.mk) { const v = f.mk === 1; f.mx = v ? (L.x0 + L.x1) / 2 : L.x1; f.mz = v ? (L.z0 + L.z1) / 2 : L.z1; f.my = v ? Math.max(L.y0, L.y1) + .93 : L.y1; f.mdx = L.x1 - L.x0; f.mdz = L.z1 - L.z0; }
    B.checkAt = f.clock + 1.5; B.checkX = f.x; B.checkZ = f.z;
    if (k >= 1) { f.link = null; f.y = L.y1; f.mk = 0; }
    return;
  }
  let vx = B.wantX, vz = B.wantZ;
  const sim = world.rules.sim;
  if (sim) {   // a person's pace: a jog, a sprint only with the gun down and breath left, slower with the sights up or crouched
    const w = f.weapons[f.slot], W = WEAPONS[w.kind], V = SIM.speed, s = Math.hypot(vx, vz);
    let top = B.sprint && !B.target && !f.spent && !(w.reloading > 0) ? V.sprint : V.jog; top += (Math.min(top, V.aim * 1.5) - top) * (f.ads || 0); if (f.wantCrouch) top = Math.min(top, V.crouch);
    top *= (1 - SIM.weight * (W.weight || 0)) * (f.flag ? SIM.flag : 1);
    if (s > top) { vx *= top / s; vz *= top / s; }
    f.wantDash = f.wantCharge = null; f.wantSlide = false;
  }
  if (f.push) { vx += f.push[0] * 3; vz += f.push[1] * 3; f.push[0] *= .85; f.push[1] *= .85; if (Math.hypot(f.push[0], f.push[1]) < .1) f.push = null; }
  // Thrust, slide and shoulder charge: the same numbers the player's have.
  if (f.wantDash && !f.dash && !f.flag) { f.dash = world.rules.grounded ? { t: .24, vx: f.wantDash[0] * 9.5, vz: f.wantDash[1] * 9.5 } : { t: .2, vx: f.wantDash[0] * 17, vz: f.wantDash[1] * 17 }; world.snd('whoosh-punch', f.x, f.y + 1, f.z, .5, .7); }
  else if (f.wantCharge && !f.dash && !f.flag) { f.dash = { t: .28, vx: f.wantCharge[0] * 11, vz: f.wantCharge[1] * 11, charge: true }; f.meleeCool = 1.1; f.swing = 1; world.snd('whoosh-axe', f.x, f.y + 1, f.z, .7); }
  else if (f.wantSlide && !f.dash && Math.hypot(f.vx, f.vz) > 2.5) { const s = Math.hypot(f.vx, f.vz); f.dash = { t: .55, vx: f.vx / s * 7, vz: f.vz / s * 7, slide: true }; }
  f.wantDash = f.wantCharge = null; f.wantSlide = false;
  if (f.dash) {
    f.dash.t -= dt; vx = f.dash.vx; vz = f.dash.vz; f.vx = vx; f.vz = vz;
    if (f.dash.charge) for (const o of game.fighters) if (o.alive && o.team !== f.team && Math.hypot(o.x - f.x, o.z - f.z) < 1.2 && Math.abs(o.y - f.y) < 1.2) {
      world.snd('tackle', o.x, o.y + 1, o.z, 1); world.damage(o, world.rules.charge, f, { kind: 'charge', weapon: 'charge' }); if (o.alive) o.push = [f.dash.vx / 22, f.dash.vz / 22]; f.dash.t = 0; break;
    }
  } else { const k = Math.min(1, dt * (sim ? 5 : 9)); f.vx += (vx - f.vx) * k; f.vz += (vz - f.vz) * k; }   // a little weight on the turn
  const floor = nav.support(f.x, f.z, f.y);
  let nx = f.x + f.vx * dt, nz = f.z + f.vz * dt;
  if (!nav.free(nx, nz, floor) && nav.free(f.x, f.z, floor)) { if (nav.free(nx, f.z, floor)) nz = f.z; else if (nav.free(f.x, nz, floor)) nx = f.x; else { nx = f.x; nz = f.z; f.vx *= .3; f.vz *= .3; } }
  const sol = world.pushOut(nx, nz, f.y); f.x = sol[0]; f.z = sol[1];
  if (f.dash && f.dash.t <= 0) f.dash = null;
  // Its own small jump, falling, and steps.
  const under = nav.support(f.x, f.z, f.y);
  if (f.wantJump && !f.vy && f.y <= under + .01) f.vy = sim ? 3.9 : 5.2;
  f.wantJump = false;
  if (f.vy || f.y > under + .02) { f.vy -= GRAVITY * dt; f.y += f.vy * dt; if (f.y <= under) { f.y = under; f.vy = 0; } else f.air = true; }
  else f.y = under;
  f.crouch = f.wantCrouch || f.dash?.slide ? 1 : Math.max(0, f.crouch - dt * 2);
}
