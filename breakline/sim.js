// BREAKLINE simulation: everything that decides a match, with nothing to draw it. Fighters, weapons, grenades, smoke,
// pickups, the flag, rounds, bots and the kit that rides on the shared movement. The page runs it alone; the server
// (server/breakline.mjs) runs the very same file for a shared room. No THREE, DOM, sound, clock or Math.random: one
// seeded generator (`game.rng`), so the same seed and the same inputs give the same match.
//
// It reports through `hooks.emit` and never draws or plays anything; the page turns each event into pictures and sound
// (main.js), and the network client replays the server's events into the same hooks (net.js). Events, in addition to
// the ones listed in docs/breakline/README.md:
//   figure(kind, f, a, b)      'hit' (a = shield flash, b = info) just before hit; 'kill' (a = fall dir, b = info) after died; 'revive'
//   hurt(o, by, hadShield, popped)   a fighter took damage
//   medal(f, key)   feed(by, o, how, head)   announce(text)   count(n)   flag(kind, f)   launch(f)   recharge(f)
//   kit(f, kind, x, y, z)      the player's kit: 'pound' 'poundHit' 'thrust' 'charge' 'chargeHit' 'swing' 'swap' 'dry'
//   melee(f, victim|null, kind)   reload(f, w)   nade(f, kind)   bounce(x, y, z)   pickupAdd(p)   pickupGone(p)   pickups()
//   back(f)                    free for all: somebody who fell is back in
//   broke falling landed shake slam spring rebuilt   the breakable building (shake-sim.js)
//   shot(f, x, y, z, wall)     now carries whether the line ended on a wall
// The realistic rules (rules.sim, the default; settings.arcade or a map's own preset turns them off): the body is
// sim-walk.js, and the gun answers to it: `handle` below. Recoil is handed to whoever owns the aim as f.k.rcP / rcY
// (radians to add to pitch and yaw; the page adds them to its view, takeRecoil() does it for a test, bots take it
// themselves), sway to every shot as f.sp / f.sy.
// A fighter's input is `f.in` (see INPUT): the page fills it for the one at the keyboard, the server for each person.
import { rayBoxes, floorAt, setBarrier, BOUNDS, PAD_X, TEAM, SEATS } from './arena.js?v=a92a1aa2abae';
import { WEAPONS, PRESET, SIM, applyDamage, damageAt, makeFighter, arm, loadoutFor, kitFor, looseKind, baseOf, padKind, attFor, mods, magOf, gunOf } from './rules.js?v=a92a1aa2abae';
import { createBrain, moveBot, DIFFICULTY } from './bots.js?v=a92a1aa2abae';

export const DT = 1 / 60;
// The bots are Nu Apple residents (residents.js, made from the seeded society): their names, and their looks on the page.
import { NAMES } from './residents.js?v=a92a1aa2abae';
import { blast as breachBlast, mend as breachMend } from './breach.js?v=a92a1aa2abae';
export { NAMES };
// A free for all needs more names than there are residents; these borrow a look (looks.js).
export const MORE_NAMES = ['IVY MERCER', 'OTIS VANE', 'NELL QUILL', 'RUFUS ADEYEMI', 'PEARL DUNMORE', 'SILAS WREN', 'HATTIE BLOOM', 'EZRA LINDQVIST'];
export const CLICK_BUFFER = .14;
export const CLOUDS = 3;
// What a person's seat asks for each tick. Edge fields (edges, click, melee, frag, smoke, thrust, reload, interact, swap) are
// consumed by one tick. held: 1 w, 2 s, 4 a, 8 d, 16 shift, 32 space, 64 c.
export const blankInput = () => ({ held: 0, edges: 0, yaw: 0, pitch: 0, fire: false, click: false, aim: false, melee: false, frag: false, smoke: false, thrust: false, reload: false, interact: false, swap: -1, assist: false });

// mulberry32: small, fast, and the same everywhere.
export function makeRng(seed) { let a = seed >>> 0; const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return r; }

// Places to hold behind cover, per team, for the unswapped sides: the side of each block that faces that team's own bay.
export function findHolds(L, nav) {
  if (L.boxes.world) return L.boxes.world.holds(nav);
  return [0, 1].map(t => { const s = TEAM[t].side, out = [];
    for (const b of L.boxes) { if (b.kind !== 'cover' || b.maxY < 1 || b.minY > 0) continue; const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2; if (cx * s < 1 || cx * s > 19) continue;
      const x = s > 0 ? b.maxX + .75 : b.minX - .75; if (nav.free(x, cz)) out.push([x, cz]); }
    return out.sort((a, b) => a[1] - b[1]); });
}

const raySphere = (ox, oy, oz, dx, dy, dz, cx, cy, cz, r) => { const px = ox - cx, py = oy - cy, pz = oz - cz, b = px * dx + py * dy + pz * dz, c = px * px + py * py + pz * pz - r * r, h = b * b - c; if (h < 0) return Infinity; const t = -b - Math.sqrt(h); return t > 0 ? t : Infinity; };
function rayCyl(ox, oy, oz, dx, dy, dz, cx, cz, r, y0, y1) {
  const px = ox - cx, pz = oz - cz, a = dx * dx + dz * dz; if (a < 1e-8) return Infinity;
  const b = 2 * (px * dx + pz * dz), c = px * px + pz * pz - r * r, h = b * b - 4 * a * c; if (h < 0) return Infinity;
  const t = (-b - Math.sqrt(h)) / (2 * a); if (t <= 0) return Infinity; const y = oy + dy * t; return y >= y0 && y <= y1 ? t : Infinity;
}

export function createSim(o) {
  // A layout may bring its own rules (shake-sim.js): L.rules.preset over the preset, and what bind() returns, told of shots,
  // blasts, ticks and rounds. X is null on every other map.
  let X = null;
  const { hooks, makeController = null, quiet = () => false } = o;
  const game = o.game || {};
  let L = o.L, nav = o.nav, baseHolds = o.holds || findHolds(L, nav);
  const settings = o.settings || {};
  const rulesNow = () => { const r = { ...PRESET, sim: PRESET.sim && !((settings.arcade || settings.move === 'arcade') && !game.online), recharge: false, ...(L.rules?.preset || {}) }; if (L.boxes.world) r.sim = false; if (r.sim) { r.headMul = SIM.headMul; r.past = true; } return r; };
  let rules = rulesNow();
  // What somebody is handed when they come into play: a draw (settings.kit 'turn' keeps the old turn through pairs by round).
  const kit = () => settings.kit === 'turn' ? loadoutFor(game.round) : kitFor(rand);
  const fitted = () => settings.kit === 'turn' ? null : rand;   // guns come with attachments drawn for them (rules.js attFor)
  const bindLayout = () => { if (nav) nav.reach = rules.sim ? SIM.mantle + .05 : 99; game.level = game.dig = game.shake = game.falls = game.wet = null; X = L.rules?.bind({ game, L, emit, damage, rand, addPickup, launch }) || null; };
  const emit = (name, a, b, c, d, e, g) => hooks.emit(name, a, b, c, d, e, g);
  let rng = makeRng(o.seed ?? 1);
  const rand = () => rng();

  Object.assign(game, { settings, fighters: [], pickups: [], grenades: [], clouds: Array.from({ length: CLOUDS }, () => ({ on: false, x: 0, y: 0, z: 0, age: 0, life: 12, r: 4.5, grow: .6 })),
    flag: { live: false, x: 0, y: 0, z: 0, carrier: null, droppedAt: 0, mesh: null }, round: 0, score: [0, 0], phase: 'menu', timer: 0, phaseT: 0, firstBlood: false, roundWins: [], killsBy: new Map(),
    side: [-1, 1], swapped: false, timeIn: 0, rng: rand, rewind: 0 });
  game.rules = rules;
  game.liveFor = () => game.phase === 'live' ? (game.timeIn || 0) - (game.liveAt || 0) : 0;
  const setLayout = (nL, nNav, nHolds) => { L = nL; nav = nNav; baseHolds = nHolds || findHolds(L, nav); Object.assign(game, { nav, los, sight, L, holds: baseHolds }); bindLayout(); };

  // ---------------------------------------------------------------- sight
  function los(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz) || 1;
    return rayBoxes(L.boxes, ax, ay, az, dx / d, dy / d, dz / d, d).t >= d - .05;
  }
  // Smoke: each cloud is a squat ball a little inside what is drawn; does one lie on this line?
  const spread = c => { const k = Math.min(1, c.age / c.grow); return 1 - (1 - k) * (1 - k); };
  const thinning = c => Math.min(1, Math.max(0, (c.life - c.age) / 1.8));
  function smoked(ax, ay, az, bx, by, bz) {
    const clouds = game.clouds;
    for (let i = 0; i < CLOUDS; i++) {
      const c = clouds[i]; if (!c.on || thinning(c) < .5) continue;
      const rx = c.r * .9 * spread(c), ry = rx * .72; if (rx < .5) continue;
      const px = (ax - c.x) / rx, py = (ay - c.y - 1) / ry, pz = (az - c.z) / rx;
      const dx = (bx - ax) / rx, dy = (by - ay) / ry, dz = (bz - az) / rx, l = dx * dx + dy * dy + dz * dz || 1;
      const t = Math.max(0, Math.min(1, -(px * dx + py * dy + pz * dz) / l));
      if ((px + dx * t) ** 2 + (py + dy * t) ** 2 + (pz + dz * t) ** 2 < 1) return true;
    }
    return false;
  }
  // True = can't be seen through. Bots ask from a fighter's own eye: one with its thermal scope up sees through smoke.
  const sightBlocked = (ax, ay, az, bx, by, bz) => {
    if (!smoked(ax, ay, az, bx, by, bz)) return false;
    for (let i = 0; i < game.fighters.length; i++) { const f = game.fighters[i]; if (f.x === ax && f.z === az) return !f.scoped; }
    return true;
  };
  const sight = (ax, ay, az, bx, by, bz) => los(ax, ay, az, bx, by, bz) && !(o.sightBlocked || sightBlocked)(ax, ay, az, bx, by, bz);
  function addCloud(x, y, z) {
    const S = rules.smoke, clouds = game.clouds;
    let i = clouds.findIndex(c => !c.on); if (i < 0) { i = 0; for (let k = 1; k < CLOUDS; k++) if (clouds[k].age > clouds[i].age) i = k; }
    Object.assign(clouds[i], { on: true, x, y: Math.max(0, y - .1), z, age: 0, life: S.life, r: S.radius, grow: S.grow }); game.lastCloud = i;
  }
  const eyeY = f => f.y + (f.crouch > .5 ? 1.15 : 1.62);
  const GLINT_RANGE = 60, GLINT_COS = Math.cos(12 * Math.PI / 180);
  // Is `a` looking through its scope within 12 degrees of `b`, close enough to flash?
  function scopedAt(a, b) {
    const dx = b.x - a.x, dy = eyeY(b) - eyeY(a), dz = b.z - a.z, d = Math.hypot(dx, dy, dz);
    if (d > GLINT_RANGE || d < 4) return 0;
    const cp = Math.cos(a.pitch);
    return (dx * Math.sin(a.yaw) * cp + dy * Math.sin(a.pitch) + dz * Math.cos(a.yaw) * cp) / d >= GLINT_COS ? d : 0;
  }
  // Who is looking through a thermal scope (ten times a second), and bots answering the glint they see.
  function tickScopes() {
    const F = game.fighters;
    for (let i = 0; i < F.length; i++) {
      const f = F[i], w = f.weapons[f.slot], thermal = f.alive && !f.flag && !f.launch && !!WEAPONS[w?.kind]?.thermal;
      if (!f.bot) { f.scoped = thermal && !!f.in?.aim; continue; }
      let on = false;
      if (thermal && !(w.reloading > 0)) {
        const B = f.brain.B; on = !!B.target;
        if (!on) for (const m of B.memory.values()) if (f.clock - m.at < 4) { on = true; break; }
      }
      f.scoped = on;
    }
    for (let i = 0; i < F.length; i++) {
      const b = F[i]; if (!b.bot || !b.alive) continue;
      for (let j = 0; j < F.length; j++) {
        const s = F[j]; if (s.team === b.team || !s.alive || !s.scoped || !scopedAt(s, b)) continue;
        const toS = Math.atan2(s.x - b.x, s.z - b.z);
        if (Math.cos(toS - b.yaw) < -.3 || !los(b.x, eyeY(b), b.z, s.x, eyeY(s), s.z) || smoked(b.x, eyeY(b), b.z, s.x, eyeY(s), s.z) && !b.scoped) continue;
        const B = b.brain.B;
        B.memory.set(s.id, { x: s.x, z: s.z, y: s.y, at: b.clock }); B.glintAt = b.clock; B.glintFrom = s;
        if (!B.target) { B.yawGoal = toS; B.turn = 7; }
        if (b.clock > (b.dodgeAt || 0)) { const side = rand() < .5 ? -1 : 1; b.push = [Math.cos(toS) * side * .9, -Math.sin(toS) * side * .9]; b.dodgeAt = b.clock + 2.5; }
        break;
      }
    }
  }
  let scopeClock = 0;

  // ---------------------------------------------------------------- bodies and shots
  const eyeOf = f => f.ctl && !f.bot && f.alive ? [f.ctl.position.x, f.ctl.position.y, f.ctl.position.z] : [f.x, f.y + (f.crouch > .5 ? 1.15 : 1.62), f.z];
  const dirOf = f => { const p = f.pitch + (f.sp || 0), y = f.yaw + (f.sy || 0), cp = Math.cos(p); return [Math.sin(y) * cp, Math.sin(p), Math.cos(y) * cp]; };
  // Where a fighter was `back` ticks ago (lag compensation: the server keeps a short history), or is now.
  const POSES = 20;
  function recordPoses() {
    const h = game.hist || (game.hist = []);
    game.histAt = ((game.histAt ?? -1) + 1) % POSES;
    const row = h[game.histAt] || (h[game.histAt] = []);
    for (let i = 0; i < game.fighters.length; i++) { const f = game.fighters[i], r = row[i] || (row[i] = {}); r.x = f.x; r.y = f.y; r.z = f.z; r.crouch = f.crouch; r.alive = f.alive; r.lx = f.lx || 0; r.lz = f.lz || 0; }
  }
  function poseOf(f, i) {
    if (!game.rewind || !game.hist?.length) return f;
    const n = game.hist.length, back = Math.min(game.rewind, n - 1), row = game.hist[(game.histAt - back + n * 2) % n]?.[i];
    return row && row.alive ? row : f;
  }
  function hitFighter(o, ox, oy, oz, dx, dy, dz, pose = o) {
    const cr = pose.crouch > .5, headY = pose.y + (cr ? 1.28 : 1.68);
    // A leaning head is out to the side of the body (lx, lz); a hit low on the body is a leg (the realistic rules count it less).
    const th = raySphere(ox, oy, oz, dx, dy, dz, pose.x + (pose.lx || 0), headY, pose.z + (pose.lz || 0), .17), tb = rayCyl(ox, oy, oz, dx, dy, dz, pose.x, pose.z, .36, pose.y + .05, pose.y + (cr ? 1.15 : 1.52));
    return th < tb ? { t: th, head: true } : tb < Infinity ? { t: tb, head: false, leg: oy + dy * tb < pose.y + (cr ? .45 : SIM.legTop) } : null;
  }
  function trace(f, dx, dy, dz, maxD, assist = 0) {
    const [ox, oy, oz] = eyeOf(f);
    const wall = rayBoxes(L.boxes, ox, oy, oz, dx, dy, dz, maxD);
    let best = null;
    for (let i = 0; i < game.fighters.length; i++) {
      const o = game.fighters[i];
      if (o === f || !o.alive || o.team === f.team) continue;
      const pose = poseOf(o, i);
      let h = hitFighter(o, ox, oy, oz, dx, dy, dz, pose);
      if (!h && assist) {   // a touch of bullet magnetism for a pad: a near miss on the body counts
        const tx = pose.x - ox, ty = pose.y + 1.1 - oy, tz = pose.z - oz, d = Math.hypot(tx, ty, tz), along = tx * dx + ty * dy + tz * dz;
        if (d < 45 && along > 0 && Math.acos(Math.min(1, along / d)) < assist) h = { t: along, head: false };
      }
      if (h && h.t < wall.t && (!best || h.t < best.t)) best = { ...h, o };
    }
    return { ox, oy, oz, wall, best };
  }

  // The first shot after a pause goes where the dot is (a shotgun's cone and an unscoped long rifle stay as they are).
  // The realistic rules: no blooming reticle, the cone is the state of the gun and the body. Sights up, standing still,
  // settled: the first shot goes exactly where the sights point. The hip is honestly loose; moving, the air, a landing,
  // empty lungs and being hit open it; a crouch steadies it.
  function coneSim(f, w) {
    const W = WEAPONS[w.kind], Q = SIM.spread, M = mods(w.att), ads = f.ads || 0, sp = Math.hypot(f.vx, f.vz), tired = 1 - (f.stam ?? 100) / 100;
    const rested = f.clock - (w.lastShot ?? -9) > Math.max(.35, W.rate * 1.4);
    let c = W.pellets ? W.spread + (W.adsSpread - W.spread) * ads : Math.max(Q.hipMin, W.spread * Q.hip) * M.hip * (1 - ads) + W.adsSpread * M.ads * ads * (rested ? 0 : 1);
    c += sp * (Q.move + (Q.moveAds - Q.move) * ads) + (f.air ? Q.air : 0) + Math.min(1, (f.landT || 0) / .4) * Q.land + tired * Q.tired * (1 - .5 * ads) + (f.flinch || 0) * Q.flinch + w.bloom;
    return c * (f.crouch > .5 ? Q.crouch : 1);
  }
  function cone(f, w) {
    if (rules.sim) return coneSim(f, w);
    const W = WEAPONS[w.kind], base = f.in?.aim ? W.adsSpread : W.spread;
    const first = !W.pellets && baseOf(w.kind) !== 'halflight' && f.clock - (w.lastShot ?? -9) > Math.max(.3, W.rate * 1.3);
    return base * (first ? .3 : 1) + w.bloom;
  }
  // A click up to 0.14 s before the gun is ready still fires, the moment it can.
  function takeClick(f) {
    const k = f.k, i = f.in;
    if (i.click) { i.click = false; k.click = CLICK_BUFFER; }
    if (k.click <= 0) return false;
    const w = f.weapons[f.slot]; if (!w) return false;
    const W = WEAPONS[w.kind];
    const ready = !f.flag && !w.burstLeft && w.cool - DT <= 0 && (w.reloading <= 0 || (W.perShell && w.mag > 0)) && !(f.sprinting && !i.fire) && !(rules.sim && (f.raise < 1 || f.busy));
    if (ready) { k.click = 0; return true; }
    k.click -= DT; return false;
  }

  function fire(f, w) {
    const W = WEAPONS[w.kind], human = !f.bot;
    w.mag--; f.firedAt = f.clock;
    const wob = human ? 0 : (DIFFICULTY[game.teamDifficulty?.[f.team] || settings.difficulty] || DIFFICULTY.normal).wobble;
    const spread = rules.sim ? coneSim(f, w) + wob * .6 : human ? cone(f, w) : (W.adsSpread + W.spread) / 2 + wob + w.bloom;
    if (rules.sim && !W.hammer) kick(f, w, W);
    w.lastShot = f.clock;
    w.bloom = Math.min(W.bloom * 6, w.bloom + W.bloom);
    if (W.hammer) { emit('fire', f, w, W, true); X?.slam(f, w, { eye: eyeOf(f), dir: dirOf(f), range: W.range }); f.swing = 1; return; }
    const [bx, by, bz] = dirOf(f), n = W.pellets || 1;
    const rx = Math.cos(f.yaw), rz = -Math.sin(f.yaw);   // right vector
    let landed = false;
    for (let i = 0; i < n; i++) {
      const a = rand() * 6.28, r = Math.sqrt(rand()) * spread;
      let dx = bx + rx * Math.cos(a) * r, dy = by + Math.sin(a) * r, dz = bz + rz * Math.cos(a) * r; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
      const tr = trace(f, dx, dy, dz, W.range, human && !W.pellets && f.in?.assist ? .012 : 0);
      const end = tr.best ? tr.best.t : Math.min(tr.wall.t, W.range);
      const ex = tr.ox + dx * end, ey = tr.oy + dy * end, ez = tr.oz + dz * end;
      if (i < 4 && !quiet()) emit('shot', f, ex, ey, ez, !tr.best && end < W.range ? 1 : 0);
      if (tr.best) { damage(tr.best.o, damageAt(W, end) * (rules.sim ? tr.best.leg ? SIM.dmg * SIM.leg : tr.best.head ? 1 : SIM.dmg : 1), f, { head: tr.best.head, precision: W.precision, weapon: w.kind, dir: [dx, dz] }); landed = true; }
      else if (X && end < W.range) X.wall(f, tr.wall.box, ex, ey, ez, W);
    }
    emit('fire', f, w, W, landed);
  }

  // Recoil you have to hold down: each shot moves the aim by the gun's pattern, more from the hip, moving, in the air or
  // out of breath, less crouched. Part of it (SIM.recoil.settle) comes back by itself a moment after the last shot; the
  // rest stays where it climbed to. The sideways wander is hashed from the shot's number: no generator is spent on it.
  const hash = n => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
  function kick(f, w, W) {
    const k = f.k || (f.k = blankKit()), Q = SIM.recoil, p = W.kick;
    if (f.clock - (w.lastShot ?? -9) > Math.max(.3, W.rate * 1.3 + .1)) w.shots = 0;
    const n = w.shots | 0, i = n < p.length ? n : p.length - W.loop + (n - p.length) % W.loop; w.shots = n + 1;
    const ads = f.ads || 0, sp = Math.hypot(f.vx, f.vz), tired = 1 - (f.stam ?? 100) / 100;
    const m = (W.rec || 2) * (Q.hip + (1 - Q.hip) * ads) * (f.crouch > .5 ? Q.crouch : 1) * (1 + sp * Q.move) * (f.air ? Q.air : 1) * (1 + tired * Q.tired) * (Math.abs(f.lean || 0) > .5 ? Q.lean : 1);
    k.shotNo = (k.shotNo | 0) + 1;
    const h = hash(k.shotNo * 7919 + f.id * 104729), up = p[i][0] * m * (.9 + h * .2), side = (p[i][1] * 1.6 + (hash(k.shotNo * 31 + f.id) - .5) * p[i][0] * .7) * m;
    { const M = mods(w.att); k.rcP += up * M.up; k.rcY += side * M.side; k.backP += up * M.up * Q.settle; k.backY += side * M.side * Q.side; k.kickAt = f.clock; return; }
    k.rcP += up; k.rcY += side; k.backP += up * Q.settle; k.backY += side * Q.side; k.kickAt = f.clock;
  }
  // The part that comes back, and the hit that knocks the sights about. Whatever the hands already pulled back is not
  // given back a second time (the aim's own movement against the kick is taken off what is owed).
  function settle(f) {
    const k = f.k; if (!k) return; const Q = SIM.recoil;
    if (k.backP || k.backY) {
      const I = f.in, dp = I ? I.pitch - k.seenP - k.gaveP : 0;
      if (I && dp * k.backP < 0) k.backP = Math.abs(dp) >= Math.abs(k.backP) ? 0 : k.backP + dp;
      if (f.clock - k.kickAt > Q.wait) { const a = 1 - Math.exp(-DT * Q.rate), sp = k.backP * a, sy = k.backY * a; k.rcP -= sp; k.rcY -= sy; k.backP -= sp; k.backY -= sy; if (Math.abs(k.backP) + Math.abs(k.backY) < 1e-4) k.backP = k.backY = 0; }
    }
    if (f.in) { k.seenP = f.in.pitch; k.gaveP = k.rcP; }
  }
  // For whoever holds the aim: add what the gun did to it (the page does the same to its own view in feedInput).
  function takeRecoil(f) { const k = f.k; if (!k) return; f.in.pitch = Math.max(-1.3, Math.min(1.3, f.in.pitch + k.rcP)); f.in.yaw += k.rcY; k.rcP = k.rcY = 0; }
  // The sights' own wander while aimed: breathing, worse when tired, moving, just hit or gasping; a held breath stills it.
  function sway(f, W, S) {
    const t = S.n * DT, sp = Math.hypot(f.vx, f.vz), a = (W.sway || .003) * S.ads * (1 + 1.8 * (1 - S.stam / 100)) * (S.crouch > .5 ? .6 : 1) * (1 + Math.min(1.6, sp * .4)) * (1 + (f.flinch || 0) * 2.5) * (S.hold ? .15 : 1) * (S.gasp > 0 ? 2.2 : 1) * (1 + Math.min(1, S.land / .4));
    f.sy = a * Math.sin(t * 1.13 + Math.sin(t * .41) * 1.4); f.sp = a * .75 * Math.sin(t * 1.71 + 1.3);
  }

  function tickWeapon(f, dt, { held, pressed, reload, sprinting }) {
    const w = f.weapons[f.slot]; if (!w) return; const W = WEAPONS[w.kind];
    w.cool -= dt; w.burstCool -= dt; w.bloom = Math.max(0, w.bloom - dt * W.bloom * 8);
    if (w.reloading > 0) {
      w.reloading -= dt;
      // The realistic rules: the magazine is in at SIM.seat of the way (from there a sprint or a swap no longer loses it),
      // and a round already in the barrel stays there (mag + 1).
      if (rules.sim && !W.perShell) { if (!w.seated && w.reloading <= w.full * (1 - SIM.seat)) { w.seated = true; const cap = magOf(w) + (W.chamber && w.mag > 0 ? 1 : 0), n = Math.min(cap - w.mag, w.reserve); w.mag += n; w.reserve -= n; } }
      else if (w.reloading <= 0) {
        if (W.perShell) { if (w.reserve > 0 && w.mag < magOf(w)) { w.mag++; w.reserve--; if (w.mag < magOf(w) && w.reserve > 0) w.reloading = W.reload; } }
        else { const n = Math.min(magOf(w) - w.mag, w.reserve); w.mag += n; w.reserve -= n; }
      }
      if (pressed && W.perShell && w.mag > 0) w.reloading = 0;   // a shell reload can be cut short to shoot
      else return;
    }
    if ((reload || (w.mag === 0 && (held || pressed))) && w.mag < magOf(w) + (rules.sim && W.chamber && !W.perShell && w.mag > 0 ? 1 : 0) && w.reserve > 0 && w.reloading <= 0 && !w.burstLeft) { w.reloading = w.full = W.reload * (rules.sim && !W.perShell && w.mag === 0 ? SIM.emptyReload : 1); w.seated = false; emit('reload', f, w); return; }
    if (w.burstLeft > 0) { if (w.burstCool <= 0 && w.mag > 0) { fire(f, w); w.burstLeft--; w.burstCool = W.burstGap; } if (!w.mag) w.burstLeft = 0; return; }
    if (sprinting || f.flag || rules.sim && (f.raise < 1 || f.busy)) return;
    if ((W.auto ? held : pressed) && w.cool <= 0 && w.mag > 0) {
      w.cool = W.rate;
      if (W.burst) { w.burstLeft = W.burst; w.burstCool = 0; fire(f, w); w.burstLeft--; w.burstCool = W.burstGap; }
      else fire(f, w);
    } else if (pressed && w.mag === 0 && w.reserve === 0 && !f.bot) emit('kit', f, 'dry', 0, 0, 0);
  }

  function damage(o, amount, by, { head = false, precision = false, weapon = '', dir = null, kill = false, kind = '' } = {}) {
    if (!o.alive || amount <= 0 && !kill) return;
    if (by && by.team === o.team && by !== o) return;   // no friendly fire
    if (o.safeUntil > o.clock && by !== o) return;       // just back in (free for all)
    const hadShield = o.shield > 0, hp0 = o.shield + o.health;
    const r = applyDamage(o, amount, { head, precision, kill, headKill: rules.headKill, headMul: rules.headMul, past: rules.past });
    // Being hit knocks the sights about and lets the breath go (the realistic rules); the view is punched a little, never flashed.
    if (rules.sim && by !== o && o.alive) { const F = SIM.flinch, a = Math.min(1, amount / 20); o.flinch = Math.min(1.5, (o.flinch || 0) + F.hit * a); if (o.k) { o.k.hitNo = (o.k.hitNo | 0) + 1; const h = hash(o.k.hitNo * 613 + o.id); o.k.rcP += F.punch * a * (.5 + h); o.k.rcY += F.punch * a * (h - .5) * 2; } }
    o.hurtThisRound = true; o.lastHurtBy = by;
    if (by && by !== o) by.damage += Math.max(0, hp0 - o.shield - o.health);
    emit('figure', 'hit', o, hadShield && !r.popped, { dir, head, amount, killed: r.killed });
    emit('hit', o, by, { amount, head, precision, weapon, dir, killed: r.killed, popped: r.popped, kind });
    emit('hurt', o, by, hadShield, r.popped);
    if (r.killed) died(o, by, { head: r.head && precision, weapon, dir, kind });
  }
  const medal = (f, key) => emit('medal', f, key);
  function died(o, by, { head, weapon, dir, kind }) { o.down = 0;
    o.alive = false; o.deaths++; o.killedBy = by;
    const fallBack = by ? ((o.x - by.x) * Math.sin(o.yaw) + (o.z - by.z) * Math.cos(o.yaw) < 0 ? 1 : -1) : 1;
    emit('died', o, by, { head, weapon, dir, kind });
    emit('figure', 'kill', o, fallBack, { by, dir, head, weapon, kind });
    // Drop the flag and the weapon in hand.
    if (o.flag) { o.flag = false; const F = game.flag; F.carrier = null; F.x = o.x; F.z = o.z; F.y = floorAt(L.boxes, o.x, o.z, o.y + .2); F.droppedAt = game.timeIn; if (by) medal(by, 'carrier'); emit('announce', 'FLAG DROPPED'); emit('flag', 'drop', o); }
    const w = o.weapons[o.slot]; if (w && (w.mag || w.reserve)) addPickup(w.kind, o.x + .3, floorAt(L.boxes, o.x, o.z, o.y + .2), o.z, { mag: w.mag, reserve: w.reserve, att: w.att | 0 });
    if (by && by !== o) {
      by.kills++; by.roundKills++;
      if (!game.firstBlood) { game.firstBlood = true; medal(by, 'first'); }
      if (head) medal(by, 'head');
      if (kind === 'melee') medal(by, 'melee'); if (kind === 'back') medal(by, 'back'); if (kind === 'pound') medal(by, 'pound'); if (kind === 'charge') medal(by, 'charge'); if (kind === 'frag') medal(by, 'frag'); if (kind === 'crush' || kind === 'slam') medal(by, kind);
      if (['halflight', 'sentry', 'drifter'].includes(baseOf(weapon)) && Math.hypot(o.x - by.x, o.z - by.z) > 25) medal(by, 'sniper');
      by.multi = by.clock - by.multiAt < 4 ? by.multi + 1 : 1; by.multiAt = by.clock;
      if (by.multi >= 2) medal(by, ['double', 'triple', 'quad', 'quad'][Math.min(3, by.multi - 2)]);
      if (rules.ffa) { game.score[by.team] = by.kills; if (by.kills === rules.toWin - 3) emit('announce', by.bot ? `${by.name} NEEDS THREE MORE` : 'THREE MORE TO WIN'); }
      else if (by.roundKills === game.fighters.filter(x => x.team !== by.team).length && by.roundKills > 1) medal(by, 'ace');
    }
    emit('feed', by, o, kind || weapon, head);
    if (rules.ffa) { o.downFor = 0; return; }
    const left = [0, 1].map(t => game.fighters.filter(f => f.team === t && f.alive).length);
    for (const h of game.fighters) if (!game.practice && !h.bot && h.alive && left[h.team] === 1 && left[1 - h.team] >= 1) emit('announce', `LAST ONE STANDING · 1 V ${left[1 - h.team]}`, h);
  }

  function melee(f) {
    if (f.meleeCool > 0) return; f.meleeCool = rules.meleeRate; f.swing = 1;
    const [ox, oy, oz] = eyeOf(f), [dx, dy, dz] = dirOf(f);
    let best = null, bd = 1e9;
    for (const o of game.fighters) {
      if (!o.alive || o.team === f.team) continue;
      const tx = o.x - ox, tz = o.z - oz, d = Math.hypot(tx, tz); if (d > rules.meleeRange + (f.flag ? .3 : 0)) continue;
      const ang = Math.acos(Math.max(-1, Math.min(1, (tx * dx + tz * dz) / (d * Math.hypot(dx, dz) || 1)))); if (ang > .75) continue;
      if (!los(ox, oy, oz, o.x, o.y + 1.1, o.z)) continue;
      if (d < bd) { bd = d; best = o; }
    }
    emit('melee', f, best);
    if (!best) return;
    // From behind is a kill; the flag is a heavy club.
    const back = Math.sin(best.yaw) * Math.sin(f.yaw) + Math.cos(best.yaw) * Math.cos(f.yaw) > .55;
    const kill = (rules.backKill && back) || f.flag;
    damage(best, rules.melee, f, { kill, kind: back ? 'back' : 'melee', weapon: 'melee' });
    if (best.alive) { const k = 1.4 / (bd || 1); best.push = [(best.x - f.x) * k, (best.z - f.z) * k]; }
  }

  // ---------------------------------------------------------------- grenades
  let nadeId = 1;
  function throwFrag(f, target = null, kind = 'frag') {
    const smoke = kind === 'smoke', G = smoke ? rules.smoke : rules.frag;
    if (!((smoke ? f.smokes : f.frags) > 0) || !f.alive) return; if (smoke) f.smokes--; else f.frags--;
    const [ox, oy, oz] = eyeOf(f); let [dx, dy, dz] = dirOf(f);
    let speed = G.speed;
    if (target) { const tx = target[0] - ox, tz = target[2] - oz, d = Math.hypot(tx, tz); dx = tx / d; dz = tz / d; dy = .35; speed = Math.min(G.speed, Math.sqrt(d * 15 / Math.sin(2 * .5)) * .95); }
    const l = Math.hypot(dx, dy + .12, dz);
    game.grenades.push({ id: nadeId++, f, m: { position: { x: ox + dx * .5, y: oy - .1, z: oz + dz * .5 } }, vx: dx / l * speed + f.vx * .3, vy: (dy + .12) / l * speed, vz: dz / l * speed + f.vz * .3, t: G.fuse, bounced: 0, smoke });
    emit('nade', f, kind); f.swing = .6;
  }
  // The launcher: one rocket, straight and fast, off on whatever it meets; the next one is ready `every` seconds later.
  function fireRocket(f, target = null) {
    const G = rules.rocket; if (!G || !f.alive || f.rocket > 0 || f.rk > 0 || f.flag || f.down > 0 || game.phase !== 'live') return false;
    f.rk = G.up + G.after; f.rkAim = target; return true;   // the tube comes up onto the shoulder first (f.rk: seconds of the whole move left)
  }
  function launchRocket(f) {
    const G = rules.rocket, target = f.rkAim; f.rkAim = null;
    const [ox, oy, oz] = eyeOf(f); let [dx, dy, dz] = dirOf(f);
    if (target) { dx = target[0] - ox; dy = target[1] + .2 - oy; dz = target[2] - oz; }
    const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
    f.rocket = G.every; f.flinch = Math.min(1.5, (f.flinch || 0) + .5);
    game.grenades.push({ id: nadeId++, f, m: { position: { x: ox + dx * .6, y: oy - .12, z: oz + dz * .6 } }, vx: dx * G.speed, vy: dy * G.speed, vz: dz * G.speed, t: G.life, bounced: 0, smoke: false, rocket: true });
    emit('nade', f, 'rocket');
  }
  function stepRocket(n, i, dt) {
    const G = rules.rocket, p = n.m.position, d = G.speed * dt, dx = n.vx / G.speed, dy = n.vy / G.speed, dz = n.vz / G.speed;
    let t = rayBoxes(L.boxes, p.x, p.y, p.z, dx, dy, dz, d + .1).t, hit = t < d + .1;
    // Somebody in its way (not the one who fired it, until it is clear of them).
    for (const o of game.fighters) { if (!o.alive || (o === n.f && G.life - n.t < G.arm) || o === n.f) continue;
      const rx = o.x - p.x, ry = o.y + 1 - p.y, rz = o.z - p.z, along = rx * dx + ry * dy + rz * dz; if (along < 0 || along > Math.min(t, d) + .4) continue;
      if (Math.hypot(rx - dx * along, (ry - dy * along) * .5, rz - dz * along) < .55) { t = Math.max(0, along - .3); hit = true; } }
    n.t -= dt;
    if (hit || n.t <= 0) { const k = Math.max(0, Math.min(t, d) - .12), ax = p.x + dx * k, ay = Math.max(.1, p.y + dy * k), az = p.z + dz * k; game.grenades.splice(i, 1); explode(ax, ay, az, n.f, G.dmg, G.radius, 'rocket'); }
    else { p.x += dx * d; p.y += dy * d; p.z += dz * d; }
  }
  function stepNades(dt) {
    const nades = game.grenades;
    for (let i = nades.length - 1; i >= 0; i--) {
      const n = nades[i], p = n.m.position; if (n.rocket) { stepRocket(n, i, dt); continue; } n.t -= dt; n.vy -= 15 * dt;
      const sx = n.vx * dt, sy = n.vy * dt, sz = n.vz * dt, d = Math.hypot(sx, sy, sz);
      if (d > 0) {
        const hit = rayBoxes(L.boxes, p.x, p.y, p.z, sx / d, sy / d, sz / d, d + .09);
        if (hit.t < d + .09) {
          // Reflect on the face we hit (the floor, or the box face nearest the contact).
          let nx = 0, ny = 0, nz = 0; const cx = p.x + sx / d * hit.t, cy = p.y + sy / d * hit.t, cz = p.z + sz / d * hit.t;
          if (hit.box === 'floor') ny = 1; else { const b = hit.box, ds = [[Math.abs(cx - b.minX), -1, 0, 0], [Math.abs(cx - b.maxX), 1, 0, 0], [Math.abs(cy - b.maxY), 0, 1, 0], [Math.abs(cy - b.minY), 0, -1, 0], [Math.abs(cz - b.minZ), 0, 0, -1], [Math.abs(cz - b.maxZ), 0, 0, 1]].sort((a, b) => a[0] - b[0])[0]; [, nx, ny, nz] = ds; }
          const dot = n.vx * nx + n.vy * ny + n.vz * nz; n.vx -= 2 * dot * nx; n.vy -= 2 * dot * ny; n.vz -= 2 * dot * nz;
          n.vx *= .55; n.vy *= .45; n.vz *= .55; if (Math.abs(n.vy) < .8 && ny) n.vy = 0;
          if (n.bounced++ < 4 && Math.abs(dot) > 2) emit('bounce', p.x, p.y, p.z);
        } else { p.x += sx; p.y += sy; p.z += sz; }
      }
      if (p.y < .14 && n.vy <= .5) { p.y = Math.max(p.y, .09); if (n.vy < 0) n.vy = 0; const k = Math.exp(-dt * 5); n.vx *= k; n.vz *= k; }
      if (n.t <= 0) { const ax = p.x, ay = p.y, az = p.z; nades.splice(i, 1); if (n.smoke) { addCloud(ax, ay + .1, az); emit('smoke', ax, ay + .1, az, n.f, game.lastCloud); } else explode(ax, ay + .1, az, n.f, rules.frag.dmg, rules.frag.radius, 'frag'); }
    }
  }
  function explode(x, y, z, by, max, radius, kind) {
    emit('explode', x, y, z, { by, radius, kind });
    X?.blast(x, y, z, radius * .42, 330, by);
    for (const o of game.fighters) {
      if (!o.alive) continue; const d = Math.hypot(o.x - x, o.y + 1 - y, o.z - z); if (d > radius) continue;
      if (!los(x, y, z, o.x, o.y + 1, o.z) && !los(x, y, z, o.x, o.y + .3, o.z)) continue;
      if (o.team === by?.team && o !== by) continue;
      // Away from the blast: the dead are thrown that way, the living are floored close in and stumble further out.
      const hd = Math.hypot(o.x - x, o.z - z) || 1, away = [(o.x - x) / hd, (o.z - z) / hd], near = 1 - d / radius;
      damage(o, max * (1 - (d / radius) ** 1.4), by, { kind, weapon: kind, dir: away });
      if (o.alive) { const k = 3 * near / (d || 1); o.push = [(o.x - x) * k, (o.z - z) * k];
        const B = SIM.blast, floored = rules.sim && near > B.floor;
        if (floored) o.down = Math.max(o.down || 0, B.down + B.more * near); else o.flinch = Math.min(1.5, (o.flinch || 0) + near * 2);
        emit('figure', 'blast', o, near, { dir: away, down: floored ? o.down : 0 }); }
    }
    // A map of boxes that breaks (breach.js: Nu Apple). The walking grid follows three ticks on, off the blast's own frame.
    if (L.breakable && !game.predicting) { const r = breachBlast(L, game, x, y, z, radius, kind, emit); if (r) { (game.navDirty ||= []).push(...r); game.navAt = 3; } }
  }

  // ---------------------------------------------------------------- the player's kit on top of the shared movement
  function pushOut(px, pz, feet, R = .36) {
    const cell = L.boxes.world; if (cell) [px, pz] = cell.pushOut(px, pz, feet, R);
    for (const b of L.boxes) {
      if (b.kind === 'barrier' && !b.up) continue; if (b.maxY <= feet + .3 || b.minY > feet + 1.7) continue;
      const cx = Math.max(b.minX, Math.min(b.maxX, px)), cz = Math.max(b.minZ, Math.min(b.maxZ, pz)), dx = px - cx, dz = pz - cz, d = Math.hypot(dx, dz);
      if (d < R) { if (d > 1e-5) { px = cx + dx / d * R; pz = cz + dz / d * R; } else { const o = [[b.minX - R, pz, px - b.minX], [b.maxX + R, pz, b.maxX - px], [px, b.minZ - R, pz - b.minZ], [px, b.maxZ + R, b.maxZ - pz]].sort((a, c) => a[2] - c[2])[0]; px = o[0]; pz = o[1]; } }
    }
    return [Math.max(BOUNDS.minX + .4, Math.min(BOUNDS.maxX - .4, px)), Math.max(BOUNDS.minZ + .4, Math.min(BOUNDS.maxZ - .4, pz))];
  }
  function displace(c, dx, dz) {
    const pose = c.readPose(); const [x, z] = pushOut(c.position.x + dx, c.position.z + dz, pose.y);
    const mx = x - c.position.x, mz = z - c.position.z; c.position.x = x; c.position.z = z; c.aim.x += mx; c.aim.z += mz;
  }
  const ev = (...a) => { if (!game.predicting) emit(...a); };   // a page running its own movement ahead of the server says nothing
  const blankKit = () => ({ thrust: { cool: 0, t: 0, dx: 0, dz: 0 }, pound: null, hover: 0, charge: null, sprintBlock: 0, click: 0, knock: null, rcP: 0, rcY: 0, backP: 0, backY: 0, kickAt: -9, seenP: 0, gaveP: 0, shotNo: 0, hitNo: 0, inp: { heldMask: 0, edges: 0, yaw: 0, pitch: 0, aim: false, adsT: .2, outT: .2, weight: 0, flag: false, breath: false, shaken: false } });
  function wishDir(f) {
    const h = f.in.held, fw = (h & 1 ? 1 : 0) - (h & 2 ? 1 : 0), st = (h & 8 ? 1 : 0) - (h & 4 ? 1 : 0);
    const y = f.in.yaw, fx = Math.sin(y), fz = Math.cos(y), rx = -Math.cos(y), rz = Math.sin(y);
    let dx = fx * fw + rx * st, dz = fz * fw + rz * st; const l = Math.hypot(dx, dz); if (l < .1) return [fx, fz]; return [dx / l, dz / l];
  }
  // The realistic body (sim-walk.js): the keys go to it with what the gun in hand weighs and how fast it comes up; what
  // it says back (stamina, lean, sights, gun up) is copied onto the fighter for the gun, the view and the bots to read.
  function walkTick(f) {
    const c = f.ctl, k = f.k, I = f.in, S = c.state, J = k.inp, w = f.weapons[f.slot], W = WEAPONS[w?.kind] || WEAPONS.warden;
    let yaw = I.yaw % (Math.PI * 2); if (yaw > Math.PI) yaw -= Math.PI * 2; if (yaw < -Math.PI) yaw += Math.PI * 2;
    J.heldMask = k.sprintBlock > 0 ? I.held & ~16 : I.held; J.edges = I.edges; I.edges = 0; J.yaw = yaw; J.pitch = I.pitch;
    if (f.down > 0) { f.down = Math.max(0, f.down - DT); J.heldMask = 64; J.edges = 0; I.aim = false; }   // floored by a blast: down, hands off, until it passes
    J.aim = !!I.aim && !(w && w.reloading > 0 && !w.seated); J.adsT = W.ads; J.outT = W.sprintOut; J.weight = W.weight || 0; J.flag = !!f.flag; J.breath = !!W.breath; J.shaken = (f.flinch || 0) > .25;
    c.pace = f.pace ?? 1;
    c.step(J, c.tick + 1);
    if (k.knock) { c.shove(k.knock[0] * DT, k.knock[1] * DT); k.knock[0] *= .9; k.knock[1] *= .9; if (Math.hypot(k.knock[0], k.knock[1]) < .2) k.knock = null; }
    f.x = S.x; f.y = S.y; f.z = S.z; f.yaw = yaw; f.pitch = I.pitch; f.vx = S.vx; f.vz = S.vz; f.air = !!S.air; f.crouch = S.crouch;
    f.sprinting = !!S.sprint; f.raise = S.raise; f.ads = S.ads; f.stam = S.stam; f.mo = S.mo; f.lean = S.lean; f.busy = S.mk > 0 || f.down > 0; f.landT = S.land; f.vy = S.vy; f.slide = S.sl > 0 ? 1 : 0;
    // A vault or a climb, for whoever draws it: kind, how far through, how it is done, and the top of what is climbed.
    f.mk = S.mk; f.mp = S.mk ? Math.min(1, S.mt / S.md) : 0; f.mv = S.mv % 10; f.mr = (S.mv / 10) | 0; f.wall = S.wr > 0 ? S.ws : 0; f.brush = S.bs; f.roll = S.roll; if (S.mk) { const v = S.mk === 1; f.mx = v ? (S.mx0 + S.mx1) / 2 : S.mx1; f.mz = v ? (S.mz0 + S.mz1) / 2 : S.mz1; f.my = v ? S.my0 + S.ma - .22 : S.my1; f.mdx = S.mx1 - S.mx0; f.mdz = S.mz1 - S.mz0; } f.hold = !!S.hold;
    f.lx = c.position.x - S.x; f.lz = c.position.z - S.z;
    sway(f, W, S); if (!game.replaying) settle(f);   // a replay after the server's word moves the body again, not the aim
    // A sprint (or a climb) with the magazine not yet in loses the reload.
    if (w && w.reloading > 0 && !w.seated && !W.perShell && (S.sprint || S.mk)) { w.reloading = 0; if (!game.predicting) emit('kit', f, 'unload', 0, 0, 0); }
  }
  function playerTick(f) {
    const c = f.ctl, k = f.k, I = f.in; if (!c) return;
    if (c.walker) return walkTick(f);
    const pose0 = c.readPose(), m0 = c.motion.inspect(), floor0 = floorAt(L.boxes, pose0.x, pose0.z, pose0.y + .3);
    // The floor under someone standing still can go (a breakable building): the shared movement only looks when it walks.
    if (L.boxes.world && !m0.airborne && !c.parkour.active() && L.boxes.world.void(pose0.x, pose0.z, pose0.y)) c.motion.set(pose0.y - floor0, 0);
    const airborne = m0.airborne, above = pose0.y - floor0;
    let edges = I.edges; I.edges = 0;
    // Ground pound: crouch high in the air.
    if (edges & 2 && airborne && above > 2 && !k.pound && !f.flag) { k.pound = { t: 0, slam: false }; edges &= ~2; ev('kit', f, 'pound', f.x, f.y, f.z); }
    if (k.pound) {
      k.pound.t += DT;
      if (!k.pound.slam) { c.motion.set(Math.max(0, m0.height), 0); if (k.pound.t > .42) { k.pound.slam = true; c.motion.set(m0.height, -32); } }
      if (k.pound.slam && !c.motion.inspect().airborne) { const p = c.readPose(); k.pound = null; if (!game.predicting) { emit('kit', f, 'poundHit', p.x, p.y, p.z); explodePound(f, p.x, p.y, p.z); } }
    }
    // Hover: aiming while falling holds you up for a moment.
    if (airborne && I.aim && !rules.grounded && !k.pound && k.hover < 1.1 && m0.velocity < 0) { k.hover += DT; const h = c.motion.inspect(); c.motion.set(h.height, Math.max(h.velocity, -.5)); }
    if (!airborne) k.hover = 0;
    // Thrust: a short burst along where you push.
    k.thrust.cool -= DT;
    if (k.thrust.t > 0) { k.thrust.t -= DT; displace(c, k.thrust.dx * DT, k.thrust.dz * DT); if (airborne && !rules.grounded) { const h = c.motion.inspect(); c.motion.set(h.height, Math.max(h.velocity, 0)); } }
    // Shoulder charge.
    if (k.charge) {
      k.charge.t -= DT; displace(c, k.charge.dx * DT, k.charge.dz * DT);
      for (const o of game.fighters) if (o.alive && o.team !== f.team && Math.hypot(o.x - c.position.x, o.z - c.position.z) < 1.2 && Math.abs(o.y - pose0.y) < 2) { if (!game.predicting) { emit('kit', f, 'chargeHit', o.x, o.y + 1, o.z); damage(o, rules.charge, f, { kind: 'charge', weapon: 'charge' }); if (o.alive) o.push = [k.charge.dx * .5, k.charge.dz * .5]; } k.charge = null; break; }
      if (k.charge && k.charge.t <= 0) k.charge = null;
    }
    const held0 = I.held; let held = held0 & 15;
    const sprintOK = !f.flag && k.sprintBlock <= 0 && !I.aim;
    if (held0 & 16 && sprintOK) held |= 16; if (held0 & 32) held |= 32; if (held0 & 64) held |= 64;
    if (k.pound) edges &= ~2;
    let yaw = I.yaw % (Math.PI * 2); if (yaw > Math.PI) yaw -= Math.PI * 2; if (yaw < -Math.PI) yaw += Math.PI * 2;
    try { c.step({ heldMask: held, edges, yaw, pitch: Math.max(-1.3, Math.min(1.3, I.pitch)) }, c.tick + 1, { replay: !!game.replaying }); } catch (e) { if (!game.quietErrors) console.warn(e); }
    if (k.knock) { displace(c, k.knock[0] * DT, k.knock[1] * DT); k.knock[0] *= .9; k.knock[1] *= .9; if (Math.hypot(...k.knock) < .2) k.knock = null; }
    const p = c.readPose(), v = c.velocity;
    f.x = p.x; f.y = p.y; f.z = p.z; f.yaw = yaw; f.pitch = I.pitch; f.vx = v.x; f.vz = v.z; f.air = !!c.motion.inspect().airborne;
    f.crouch = c.movement.crouchAmount ?? (p.movement === 'crouch' || p.movement === 'slide' ? 1 : 0);
    f.sprinting = (held & 16) && Math.hypot(v.x, v.z) > 5;
  }
  function explodePound(me, x, y, z) {
    X?.blast(x, y - .2, z, 1.3, 240, me);
    for (const o of game.fighters) { if (!o.alive || o.team === me.team) continue; const d = Math.hypot(o.x - x, o.z - z, (o.y - y) * 1.5); if (d < rules.poundRadius) damage(o, rules.pound * (1 - d / rules.poundRadius * .7), me, { kind: 'pound', weapon: 'pound' }); }
  }
  // A person's steps this tick. Alone: one. Online the server sets f.feed, which puts the next input the page sent into f.in
  // and says whether there was one: every input is exactly one step, as it was on the page that sent it, so a page that
  // stalls and then catches up, or whose inputs arrive in bunches, is run step for step as it ran itself (no guessed steps
  // in the gaps, none folded away in a bunch); how many a tick, and how far behind, is the server's to limit.
  function humanTurn(f, live) {
    if (!f.feed) { humanTick(f, live); return; }
    for (let k = 0; f.feed(k); k++) { humanTick(f, live); if (!f.alive || f.launch || (live && game.phase !== 'live')) break; }
  }
  // A human's whole turn: movement, then use, grenades, melee, the gun.
  function humanTick(f, live) {
    game.rewind = f.rewind | 0;   // a person's shots are judged where the others were on their screen (the server sets f.rewind, at most 12 ticks)
    try { humanTick2(f, live); } finally { game.rewind = 0; }
  }
  function humanTick2(f, live) {
    playerTick(f);
    if (!live) return;
    const k = f.k, I = f.in;
    if (I.interact) {
      I.interact = false;
      const near = game.pickups.filter(p => p.ready && p.kind !== 'smoke' && p.kind !== 'shield' && Math.hypot(p.x - f.x, p.z - f.z) < 1.6 && Math.abs(p.y - f.y) < 1.4).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0];
      const F = game.flag;
      if (F.live && !F.carrier && Math.hypot(F.x - f.x, F.z - f.z) < 1.6) grabFlag(f); else if (f.flag) dropFlag(f); else if (near) take(f, near);
    }
    for (const p of game.pickups) if (p.ready && (p.kind === 'frag' || p.kind === 'smoke' || p.kind === 'shield') && Math.hypot(p.x - f.x, p.z - f.z) < 1 && Math.abs(p.y - f.y) < 1) take(f, p);
    if (I.swap >= 0) { const i = I.swap; I.swap = -1; swap(f, i); }
    const reload = I.reload; I.reload = false;
    const pressed = takeClick(f);
    if ((pressed || I.fire) && f.sprinting) k.sprintBlock = .35;
    k.sprintBlock -= DT;
    if (I.melee) { I.melee = false; if (!(f.busy && rules.sim) && !startCharge(f)) melee(f); }
    if (I.frag) { I.frag = false; if (!f.flag) throwFrag(f); }
    if (I.smoke) { I.smoke = false; if (!f.flag) throwFrag(f, null, 'smoke'); }
    if (I.rocket) { I.rocket = false; fireRocket(f); }
    if (I.thrust) { I.thrust = false; startThrust(f); }
    tickWeapon(f, DT, { held: I.fire, pressed, reload, sprinting: f.sprinting && !I.fire });
  }
  function startCharge(f) {   // a melee press at a sprint is a shoulder charge
    const k = f.k; if (rules.sim || !(f.sprinting && !k.charge && !f.flag)) return false;
    k.charge = { t: .28, dx: Math.sin(f.yaw) * 11, dz: Math.cos(f.yaw) * 11 }; f.meleeCool = 1.1; f.swing = 1; ev('kit', f, 'charge', f.x, f.y, f.z); return true;
  }
  function startThrust(f) {
    const k = f.k; if (rules.sim || k.thrust.cool > 0 || f.flag) return;
    // rules.grounded (SHAKE IT UP): no jets. A dodge is a hard push off the ground, so it needs ground.
    if (rules.grounded) { if (f.air || f.ctl.motion.inspect().airborne) return; const [dx, dz] = wishDir(f); k.thrust = { cool: 1.3, t: .24, dx: dx * 9.5, dz: dz * 9.5 }; ev('kit', f, 'thrust', f.x, f.y, f.z); return; }
    const [dx, dz] = wishDir(f); k.thrust = { cool: 2.4, t: .2, dx: dx * 17, dz: dz * 17 }; ev('kit', f, 'thrust', f.x, f.y, f.z);
  }
  // A page's own run ahead of the server (net.js): the movement and the kit's moves, none of the damage, none of the events.
  function predictTick(f, replaying = false) {
    const I = f.in, k = f.k; game.predicting = true; game.replaying = replaying;
    try {
      playerTick(f);
      if ((I.fire || I.click) && f.sprinting) k.sprintBlock = .35;
      k.sprintBlock -= DT;
      if (I.melee) { I.melee = false; startCharge(f); }
      if (I.thrust) { I.thrust = false; startThrust(f); }
    } finally { game.predicting = false; game.replaying = false; }
  }
  function swap(f, i) {
    if (f.flag || !f.weapons[i] || i === f.slot) return;
    { const o = f.weapons[f.slot]; if (!(rules.sim && o.seated)) o.reloading = 0; else o.reloading = Math.min(o.reloading, .01); o.burstLeft = 0; } f.slot = i; f.weapons[i].cool = Math.max(f.weapons[i].cool, rules.sim ? WEAPONS[f.weapons[i].kind].draw || .35 : .35); emit('kit', f, 'swap', 0, 0, 0);
  }

  // ---------------------------------------------------------------- bots
  const botWorld = { pushOut, damage, snd: (key, x, y, z, g, p) => emit('snd', key, x, y, z, g, p), get rules() { return rules; } };
  function botTick(f) {
    f.brain.think(DT);
    const down = f.down > 0; if (down) { f.down = Math.max(0, f.down - DT); f.brain.B.wantX = f.brain.B.wantZ = 0; }
    moveBot(f, DT, game, botWorld); if (down) f.busy = true;
    if (f.busy) { f.wantFire = false; f.wantMelee = false; f.wantFrag = null; }   // climbing: hands full
    if (f.wantMelee) melee(f);
    // A bot with a rocket ready and room for it sends that at where it meant the grenade (every other chance).
    if (f.wantFrag && rules.rocket && !(f.rocket > 0) && (Math.floor(f.clock) + f.id) % 2 === 0 && Math.hypot(f.wantFrag[0] - f.x, f.wantFrag[2] - f.z) > 11 && fireRocket(f, f.wantFrag)) f.wantFrag = null;
    if (f.wantFrag) throwFrag(f, f.wantFrag);
    if (f.wantSmoke) { throwFrag(f, f.wantSmoke, 'smoke'); f.wantSmoke = null; }
    if (rules.sim) botHandle(f);
    tickWeapon(f, DT, { held: f.wantFire, pressed: f.wantFire, reload: f.wantReload, sprinting: false });
    if (rules.sim) { const k = f.k, B = f.brain.B; f.pitch += k.rcP; f.yaw += k.rcY; B.kp = (B.kp || 0) + k.rcP; B.ky = (B.ky || 0) + k.rcY; k.rcP = k.rcY = 0; }
    // Swapping drops the old gun at its feet, so a bot takes one thing at a time and keeps a new gun for a while
    // (between two dropped guns it used to trade them back and forth for ever inside one tick).
    const near = game.pickups.find(p => p.ready && Math.hypot(p.x - f.x, p.z - f.z) < 1.1 && Math.abs(p.y - f.y) < 1 && (!p.dropped || f.clock > (f.swapAt || 0)));
    if (near) { const held = f.weapons[f.slot].kind; take(f, near); if (f.weapons[f.slot].kind !== held) f.swapAt = f.clock + 6; }
    const F = game.flag; if (f.wantFlag && F.live && !F.carrier && Math.hypot(F.x - f.x, F.z - f.z) < 1.2 && Math.abs(F.y - f.y) < 1.2) grabFlag(f);
  }

  // A bot's hands under the realistic rules, the same numbers a person's body gives: the gun is down while it runs and
  // comes up in the weapon's own time, the sights take theirs, a sprint spends breath, what the gun kicks comes back slowly.
  function botHandle(f) {
    const w = f.weapons[f.slot], W = WEAPONS[w.kind], B = f.brain.B, k = f.k || (f.k = blankKit()), sp = Math.hypot(f.vx, f.vz), T = SIM.stamina;
    const running = sp > SIM.speed.jog + .7;
    f.raise = running || f.busy ? Math.max(0, (f.raise ?? 1) - DT * 7) : Math.min(1, (f.raise ?? 1) + DT / W.sprintOut);
    f.ads = B.target && f.raise >= 1 && !(w.reloading > 0 && !w.seated) ? Math.min(1, (f.ads || 0) + DT / W.ads) : Math.max(0, (f.ads || 0) - DT / (W.ads * .7));
    if (running) { f.stam = Math.max(0, (f.stam ?? 100) - T.sprint * DT); f.restT = 0; } else if ((f.restT = (f.restT || 0) + DT) > T.wait) f.stam = Math.min(100, (f.stam ?? 100) + (sp < 3 ? T.rest : T.jog) * DT);
    if (f.stam <= 0) f.spent = true; else if (f.spent && f.stam >= T.back) f.spent = false;
    if (k.backP || k.backY) { if (f.clock - k.kickAt > SIM.recoil.wait) { const a = 1 - Math.exp(-DT * SIM.recoil.rate); k.backP -= k.backP * a; k.backY -= k.backY * a; if (Math.abs(k.backP) + Math.abs(k.backY) < 1e-4) k.backP = k.backY = 0; } }
  }

  // ---------------------------------------------------------------- pickups and the flag
  let pickupId = 1;
  // Guns lying about the map besides the pads: `n` more, each a kind drawn by weight (rules.js LOOSE) on a spot somebody
  // can stand on, away from the spawns, the pads and each other. From the match's own generator, so everybody sees the same.
  function scatter(n) {
    const floors = L.floors || [0], far = (x, z, list, d) => list.every(q => Math.hypot(q.x - x, q.z - z) > d);
    const spawns = Array.isArray(L.spawns) ? L.spawns.flat() : [];
    for (let k = 0; k < n; k++) for (let tries = 0; tries < 30; tries++) {
      const x = BOUNDS.minX + 2 + rand() * (BOUNDS.maxX - BOUNDS.minX - 4), z = BOUNDS.minZ + 1.5 + rand() * (BOUNDS.maxZ - BOUNDS.minZ - 3);
      // A built map: the ground, or now and then the top of something low. A storeyed one (Shake It Up): any of its floors.
      const y0 = L.floors ? floors[(rand() * floors.length) | 0] : floorAt(L.boxes, x, z, rand() < .3 ? 2.2 : .6);
      if (!(nav.stand ? nav.stand(x, z, y0) : nav.free(x, z, y0))) continue;
      const y = L.floors ? floorAt(L.boxes, x, z, y0 + .6) : y0; if (Math.abs(y - y0) > .8) continue;
      if (!far(x, z, spawns, 5) || !far(x, z, game.pickups.filter(q => q.ready), 3)) continue;
      addPickup(looseKind(rand), x, y, z, null).loose = true; break;
    }
  }
  function addPickup(kind, x, y, z, ammo) { const p = { id: pickupId++, kind, x, y, z, ready: true, ammo: ammo || null, dropped: !!ammo, at: game.timeIn, att: ammo ? ammo.att | 0 : WEAPONS[kind] && fitted() ? attFor(kind, rand) : 0 }; game.pickups.push(p); emit('pickupAdd', p); return p; }
  function take(f, p) {
    if (p.kind === 'frag') { if (f.frags >= rules.frag.max) return; f.frags = Math.min(rules.frag.max, f.frags + 2); }
    else if (p.kind === 'smoke') { if (!(f.smokes < rules.smoke.max)) return; f.smokes++; }
    else if (p.kind === 'shield') { const cap = rules.shield || rules.pickShield; if (f.shield >= cap) return; f.shield = cap; emit('recharge', f); }
    else {
      const W = WEAPONS[p.kind], have = f.weapons.find(w => w.kind === p.kind);
      if (have) { if (have.reserve >= W.reserve) return; have.reserve = Math.min(W.reserve * 1.5, have.reserve + (p.ammo ? p.ammo.mag + p.ammo.reserve : W.mag + W.reserve)); }
      else {
        // A bot takes what lies on a pad (or anything dropped) into its starting gun's slot, never over its sidearm.
        if (f.bot && W.tier !== 'pad' && W.tier !== 'power' && !p.dropped) return;
        const main = f.weapons.findIndex(w => !WEAPONS[w.kind].power && WEAPONS[w.kind].tier !== 'side');
        const slot = f.bot ? (main >= 0 ? main : f.slot) : f.slot;
        if (f.bot && WEAPONS[f.weapons[slot].kind].power) return;
        const old = f.weapons[slot];
        if (old && (old.mag || old.reserve)) addPickup(old.kind, f.x + .4, f.y, f.z + .3, { mag: old.mag, reserve: old.reserve, att: old.att | 0 });
        { const g = gunOf(p.kind, p.att | 0); if (p.ammo) { g.mag = p.ammo.mag; g.reserve = p.ammo.reserve; } g.cool = rules.sim ? W.draw || .3 : .3; f.weapons[slot] = g; }
        f.slot = slot; old && (old.mag = 0);
      }
    }
    p.ready = false; emit('pickupGone', p); emit('pickup', f, p);
  }
  // The shield pickups: the first a little into the round, again a while after one is taken.
  const startShield = () => Math.min(rules.shield, rules.spawnShield ?? rules.shield);
  function stepShields(dt) {
    const at = L.shields, cap = rules.shield || rules.pickShield; if (!at || !cap || startShield() >= cap) return;   // pickShield: a map with no shield of its own (SHAKE IT UP) that still has the pickup
    const T = game.shieldT ||= at.map(() => rules.shieldBack - rules.shieldFirst);
    for (let i = 0; i < at.length; i++) {
      if (game.pickups.some(q => q.ready && q.sh === i)) { T[i] = 0; continue; }
      if ((T[i] += dt) < rules.shieldBack) continue; T[i] = 0;
      const p = at[i]; addPickup('shield', p.x, floorAt(L.boxes, p.x, p.z, (p.y || 0) + .1), p.z, null).sh = i; if (i === 0) emit('announce', 'SHIELD ON THE MAP');
    }
  }
  function resetFlag(live) { const F = game.flag; const at = L.flag; F.live = live; F.carrier = null; F.x = at?.x || 0; F.y = at?.y || 0; F.z = at?.z || 0; F.droppedAt = 0; }
  function grabFlag(f) { const F = game.flag; F.carrier = f; f.flag = true; f.weapons.forEach(w => w.burstLeft = 0); emit('announce', `${TEAM[f.team].name} HAS THE FLAG`); emit('flag', 'grab', f); }
  function dropFlag(f) { const F = game.flag; if (F.carrier !== f) return; f.flag = false; F.carrier = null; F.x = f.x + Math.sin(f.yaw) * .8; F.z = f.z + Math.cos(f.yaw) * .8; F.y = floorAt(L.boxes, F.x, F.z, f.y + .2); F.droppedAt = game.timeIn; emit('flag', 'drop', f); }

  // ---------------------------------------------------------------- the match and the round
  const spawnTeam = t => game.swapped ? 1 - t : t;
  // `humans`: seats (fighter indexes) taken by people. Everyone else is a bot.
  // `practice` (alone, never on the server): a range with no clock and no winner. Only the player and the other team
  // are made; anyone who falls comes back, pads and grenades restock. practice.targets: 'still', 'move' or 'fight'.
  function newMatch({ size = 4, humans = [0], names = null, seed = null, practice = null } = {}) {
    game.practice = practice ? { targets: practice.targets || 'still', pads: [], nades: 0 } : null;
    if (seed !== null) { rng = makeRng(seed); game.rng = rand; }
    for (const f of game.fighters) emit('figure', 'remove', f);
    Object.assign(game, { fighters: [], score: [0, 0], round: 0, roundWins: [], swapped: false, side: [-1, 1], holds: baseHolds, timeIn: 0, hist: null, histAt: 0, firstBlood: false, overtime: false });
    game.grenades.length = 0; emit('pickups'); game.pickups.length = 0;   // the page takes the pictures of the old ones down
    if (L.breakable) { if (breachMend(L)) nav?.rebuild?.(); game.navDirty = null; game.navAt = 0; }   // what blasts broke stays broken round after round; only a new match mends it
    for (const c of game.clouds) c.on = false;
    rules = game.rules = rulesNow(); if (nav) nav.reach = rules.sim ? SIM.mantle + .05 : 99;
    if (game.practice) rules.ffa = false;   // the range is the player against three targets everywhere
    const ffa = rules.ffa, seats = ffa ? Math.min(SEATS, rules.players) : 0;
    if (ffa) Object.assign(game, { score: Array(seats).fill(0), side: Array.from({ length: seats }, (_, i) => i % 2 ? 1 : -1), boards: [], pads: [] });
    const n = game.practice ? 3 : Math.max(1, Math.min(4, size | 0)); let k = 0;
    const pool = names || (ffa ? [...NAMES, ...MORE_NAMES] : [...NAMES]).map(x => [rand(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    for (const team of ffa ? Array(seats).keys() : [0, 1]) for (let i = 0; i < (ffa ? 1 : n); i++) {
      if (game.practice && team === 0 && i > 0) continue;
      const id = game.fighters.length, h = humans.includes(id);
      const f = makeFighter({ id, name: h ? 'YOU' : pool[k++ % pool.length], team, bot: !h, rules });
      f.meleeCool = 0; f.slotIdx = i; f.k = blankKit(); f.in = blankInput(); Object.assign(f, FRESH);
      game.fighters.push(f);
      if (f.bot) f.brain = createBrain(f, game); else if (makeController) f.ctl = makeController();
      emit('figure', 'make', f);
    }
    game.me = game.fighters.find(f => !f.bot) || game.fighters[0];
    emit('match');
    startRound();
  }
  // Put a person in a seat (or a bot back): the seat keeps its place, score and kit.
  function seat(f, person) {
    if (person) {
      f.bot = false; f.brain = null; f.name = person.name || f.name; f.in = blankInput(); f.k = blankKit();
      if (makeController) { f.ctl = person.ctl || makeController(); f.ctl.reset({ x: f.x, z: f.z, y: f.y, yaw: f.yaw, nextTick: f.ctl.tick }); f.in.yaw = f.yaw; }
      f.wantFire = false; f.wantMelee = false; f.wantFrag = null;
    } else { f.bot = true; f.ctl = null; f.brain = createBrain(f, game); f.name = person === null ? f.name : f.name; f.in = blankInput(); }
  }
  function startRound() {
    game.round++; game.overtime = false; game.swapped = !rules.ffa && game.round > rules.swapAfter; if (!rules.ffa) game.side = game.swapped ? [1, -1] : [-1, 1]; game.holds = game.swapped ? [baseHolds[1], baseHolds[0]] : baseHolds;
    emit('beforeRound', game.round); game.phase = 'intro'; game.phaseT = rules.introTime; game.timer = rules.roundTime; game.firstBlood = false;
    for (const b of L.barriers) setBarrier(b, true);
    X?.round();   // the building as new
    // Pickups back on their pads; anything dropped last round is cleared.
    emit('pickups'); game.pickups.length = 0; game.shieldT = null;
    const padY = p => L.breach ? floorAt(L.boxes, p.x, p.z, p.y + .1) : p.y;   // on what is left of the thing a pad stood on
    L.pickups.forEach((p, i) => { addPickup(padKind(p.kind, 1 + ((rand() * 12) | 0)), p.x, padY(p), p.z, null).pad = i; });   // each pad turns through its list (rules.js PADS)
    for (const p of L.pickups) if (p.kind === 'frag') addPickup('smoke', p.x - Math.sign(p.x) * .7, padY(p), p.z, null);   // a smoke beside each frag pickup
    for (const n of game.grenades) n.t = -1; game.grenades.length = 0;
    if (!game.practice) scatter(rules.loose | 0);
    for (const c of game.clouds) c.on = false;
    resetFlag(false);
    if (rules.ffa) for (const f of game.fighters) f.alive = false;   // placed one after the other, each away from those before
    for (const f of game.fighters) {
      const sp = rules.ffa ? openSpot(f) : L.spawns[spawnTeam(f.team)][f.slotIdx];
      Object.assign(f, { alive: true, shield: startShield(), health: rules.health, x: sp.x, y: sp.y || 0, z: sp.z, yaw: sp.yaw, pitch: 0, vx: 0, vz: 0, vy: 0, flag: false, frags: rules.frag.count, smokes: rules.smoke.count, rocket: rules.rocket?.first || 0, rk: 0, roundKills: 0, multi: 0, multiAt: -9, launch: null, crouch: 0, meleeCool: 0, swing: 0, lastHurt: -99, hurtThisRound: false, firedAt: -9, killedBy: null, scoped: false, dodgeAt: 0, sprinting: false, air: false, push: null }, FRESH);
      if (f.bot) f.k = blankKit();
      arm(f, kit(), fitted()); emit('figure', 'revive', f);
      if (f.brain) { f.brain.B.memory.clear(); f.brain.B.path = []; f.brain.B.goal = null; f.brain.B.target = null; }
      if (!f.bot && f.ctl) { f.ctl.reset({ x: f.x, z: f.z, y: f.y, yaw: f.yaw, nextTick: f.ctl.tick }); f.k = blankKit(); f.in.yaw = f.yaw; f.in.pitch = 0; f.in.edges = 0; f.ctlReset = true; }
    }
    emit('round', game.round);
  }
  const FRESH = { raise: 1, ads: 0, stam: 100, lean: 0, lx: 0, lz: 0, sy: 0, sp: 0, flinch: 0, landT: 0, busy: false, spent: false, hold: false, restT: 9 };
  function launch(f, to, dur = 1.15, arc = L.arc ?? 4.2) { const from = { x: f.x, y: f.y, z: f.z }; f.launch = { t: 0, dur, from, to, arc }; emit('launch', f); }
  function stepLaunch(f, dt) {
    const L2 = f.launch; L2.t += dt; const k = Math.min(1, L2.t / L2.dur);
    f.x = L2.from.x + (L2.to.x - L2.from.x) * k; f.z = L2.from.z + (L2.to.z - L2.from.z) * k; f.y = L2.from.y * (1 - k) + (L2.to.y || 0) * k + Math.sin(k * Math.PI) * L2.arc;
    f.vx = (L2.to.x - L2.from.x) / L2.dur; f.vz = (L2.to.z - L2.from.z) / L2.dur;
    if (k >= 1) { f.launch = null; f.y = L2.to.y || 0; if (f.ctl && !f.bot) { f.ctl.reset({ x: f.x, z: f.z, y: f.y, yaw: f.in.yaw, nextTick: f.ctl.tick }); f.ctlReset = true; } }
  }
  function endRound(winner, why) {
    game.phase = 'end'; game.phaseT = rules.endTime;
    if (winner >= 0 && !rules.ffa) game.score[winner]++;
    game.roundWins.push(winner);
    emit('roundEnd', winner, why);
    if (winner >= 0 && !rules.ffa) for (const h of game.fighters) if (!h.bot && h.team === winner) {
      const left = game.fighters.filter(f => f.team === winner && f.alive);
      if (left.length === 1 && left[0] === h) medal(h, 'clutch');
      if (h.alive && !h.hurtThisRound) medal(h, 'clean');
    }
  }
  // ---------------------------------------------------------------- the practice range
  // Where target i stands: along the line from the player's landing to its own, nearer for the first, far for the last.
  function rangeSpot(f) {
    if (!f.bot) { const to = L.landings[spawnTeam(f.team)][f.slotIdx]; return [to.x, to.z]; }
    const a = L.landings[spawnTeam(1 - f.team)][0], b = L.landings[spawnTeam(f.team)][f.slotIdx], k = [.34, .58, .86, .7][f.slotIdx % 4];
    return pushOut(a.x + (b.x - a.x) * k, a.z + (b.z - a.z) * k * .6, 0);
  }
  function targetTick(f) {
    f.wantFire = false; f.vx = f.vz = 0;
    if (game.practice.targets === 'move') {
      const v = Math.cos(f.clock * 1.4 + f.slotIdx * 2) * 3.2, [x, z] = pushOut(f.x, f.z + v * DT, f.y);
      f.vz = (z - f.z) / DT; f.x = x; f.z = z;
    }
    const me = game.me; if (me) f.yaw = Math.atan2(me.x - f.x, me.z - f.z);
    tickWeapon(f, DT, { held: false, pressed: false, reload: false, sprinting: false });
  }
  function stepPractice() {
    const P = game.practice;
    for (const f of game.fighters) {
      if (f.alive) { f.downFor = 0; continue; }
      f.downFor = (f.downFor || 0) + DT; if (f.downFor < (f.bot ? 2.2 : 1.6)) continue;
      const [x, z] = rangeSpot(f), y = floorAt(L.boxes, x, z, 3);
      Object.assign(f, { alive: true, shield: startShield(), health: rules.health, x, y, z, vx: 0, vz: 0, vy: 0, flag: false, launch: null, crouch: 0, air: false, push: null, downFor: 0, frags: rules.frag.count, smokes: rules.smoke.count, roundKills: 0, hurtThisRound: false });
      if (f.bot || !f.weapons.length) arm(f, loadoutFor(game.round));
      else for (const w of f.weapons) { w.mag = magOf(w); w.reserve = WEAPONS[w.kind].reserve; w.reloading = 0; w.burstLeft = 0; }
      emit('figure', 'revive', f);
      if (f.brain) { f.brain.B.memory.clear(); f.brain.B.path = []; f.brain.B.goal = null; f.brain.B.target = null; }
      if (!f.bot && f.ctl) { f.ctl.reset({ x, z, y, yaw: f.yaw, nextTick: f.ctl.tick }); f.k = blankKit(); f.ctlReset = true; }
    }
    // Pads and grenades restock.
    for (let i = 0; i < L.pickups.length; i++) {
      const p = L.pickups[i], there = game.pickups.some(q => q.ready && !q.dropped && Math.abs(q.x - p.x) < .2 && Math.abs(q.z - p.z) < .2 && q.kind !== 'smoke');
      P.pads[i] = there ? 0 : (P.pads[i] || 0) + DT;
      if (P.pads[i] > 4) { P.pads[i] = 0; addPickup(padKind(p.kind, game.round + (P.turn = (P.turn || 0) + 1)), p.x, p.y, p.z, null); }
    }
    if ((P.nades += DT) > 5) { P.nades = 0; for (const f of game.fighters) if (!f.bot) { f.frags = Math.max(f.frags, rules.frag.count); f.smokes = Math.max(f.smokes || 0, rules.smoke.count); } }
  }
  // ---------------------------------------------------------------- free for all (rules.ffa)
  // One round against everybody. Whoever falls is back `rules.respawn` seconds later, somewhere on the building that is
  // away from the others and out of their sight; the first to `rules.toWin` kills has it, or the most when time runs out.
  const ranking = () => [...game.fighters].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths || b.damage - a.damage || a.id - b.id);
  game.ranking = ranking;
  function openSpot(f) {
    let best = null, bs = -1e9;
    for (let q = 0; q < 60 && (q < 26 || !best); q++) {
      const x = rand() * 40 - 20, z = rand() * 31 - 15.5, y = (L.floors || [0])[(rand() * (L.floors || [0]).length) | 0]; if (!nav.stand(x, z, y)) continue;
      let near = 26, seen = 0;
      for (const o of game.fighters) {
        if (o === f || !o.alive) continue; const d = Math.hypot(o.x - x, o.z - z, (o.y - y) * 1.6); if (d < near) near = d;
        if (d < 26 && !seen && los(x, y + 1.6, z, o.x, o.y + 1.5, o.z)) seen = 1;
      }
      const s = near - seen * 9 + rand() * 4; if (s > bs) { bs = s; best = { x, y, z }; }
    }
    if (!best) { const l = L.landings[f.id % 2][0]; best = { x: l.x, y: floorAt(L.boxes, l.x, l.z, 3), z: l.z }; }
    return Object.assign(best, { yaw: Math.atan2(-best.x, -best.z || .01) });
  }
  function comeBack(f) {
    Object.assign(f, openSpot(f), { alive: true, shield: startShield(), health: rules.health, pitch: 0, vx: 0, vz: 0, vy: 0, flag: false, launch: null, link: null, dash: null, crouch: 0, air: false, sprinting: false, push: null, downFor: 0, frags: rules.frag.count, smokes: rules.smoke.count, roundKills: 0, hurtThisRound: false, lastHurt: -99, firedAt: -9, killedBy: null, multi: 0, safeUntil: f.clock + 1.2 });
    f.px = f.x; f.py = f.y; f.pz = f.z; f.pyaw = f.yaw;
    arm(f, kit(), fitted()); emit('figure', 'revive', f);
    f.brain?.reset();
    if (!f.bot && f.ctl) { f.ctl.reset({ x: f.x, z: f.z, y: f.y, yaw: f.yaw, nextTick: f.ctl.tick }); f.k = blankKit(); f.in.yaw = f.yaw; f.in.pitch = 0; f.in.edges = 0; f.ctlReset = true; }
    emit('back', f);
  }
  let tidy = 0, looseT = 0;
  function stepFfa() {
    let back = 0;   // one a tick: a spot is a search
    for (const f of game.fighters) if (!f.alive && (f.downFor = (f.downFor || 0) + DT) >= rules.respawn && !back) { back = 1; comeBack(f); }
    if ((tidy += DT) >= 1) {
      tidy = 0; const P = game.pickups;
      // Taken guns leave the list; dropped ones lie a while, the oldest go first when there are many.
      let lying = 0; for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; if (p.ready && p.dropped && (++lying > 12 || game.timeIn - p.at > 20)) { p.ready = false; emit('pickupGone', p); } if (!p.ready) P.splice(i, 1); }
      // The pads fill again: a power gun after 25 s, the rest after 12.
      for (let i = 0; i < L.pickups.length; i++) {
        const p = L.pickups[i], c = game.pads[i] ||= { t: 0, n: 0, k: (rand() * 12) | 0 }, kind = padKind(p.kind, 1 + c.k);
        if (P.some(q => q.pad === i)) { c.t = 0; continue; }
        if (++c.t < (WEAPONS[kind]?.power ? 25 : 12)) continue; c.t = 0; c.n++; c.k = (rand() * 12) | 0;
        const y = floorAt(L.boxes, p.x, p.z, p.y + .1), q = addPickup(kind, p.x, y, p.z, null); q.pad = i;
        if (p.kind === 'frag' && !P.some(q => q.kind === 'smoke' && Math.hypot(q.x - p.x, q.z - p.z) < 1.5)) addPickup('smoke', p.x - Math.sign(p.x) * .7, y, p.z, null);
      }
    }
    if (tidy === 0 && (looseT = (looseT || 0) + 1) >= 8) { looseT = 0; const lying = game.pickups.filter(p => p.ready && p.loose).length; if (lying < (rules.loose | 0)) scatter(1); }
    const top = ranking()[0];
    if (top.kills >= rules.toWin) endRound(top.team, `${top.bot ? top.name : 'YOU'} GOT TO ${rules.toWin}`);
    else if (game.timer <= 0) endRound(top.team, `TIME · ${top.bot ? top.name : 'YOU'} HAD THE MOST`);
  }
  function matchOver() {
    game.phase = 'over';
    const me = game.me, t = me ? me.team : 0, won = rules.ffa ? ranking()[0] === me : game.score[t] > game.score[1 - t];
    emit('matchEnd', won);
  }

  // Where everything was before this tick, so a drawn frame between two ticks can be placed in between.
  function tick() {
    if (game.phase === 'over' || game.phase === 'menu') return;   // a finished match never ticks on
    for (const f of game.fighters) { f.px = f.x; f.py = f.y; f.pz = f.z; f.pyaw = f.yaw; }
    tickInner();
    if (game.keepHistory) recordPoses();
    emit('tick', DT);
  }
  function tickInner() {
    game.timeIn = (game.timeIn || 0) + DT;
    if (game.navAt && !--game.navAt) { nav?.rebuild?.(game.navDirty); game.navDirty = null; }
    for (const f of game.fighters) { f.clock += DT; f.meleeCool -= DT; f.swing = Math.max(0, f.swing - DT * 3); if (f.rk > 0) { const was = f.rk, at = rules.rocket.after; f.rk = f.alive && !(f.down > 0) ? Math.max(0, f.rk - DT) : 0; if (was > at && f.rk <= at && f.rk > 0) launchRocket(f); } if (f.rocket > 0 && game.phase === 'live') f.rocket = Math.max(0, f.rocket - DT); if (f.flinch > 0) f.flinch = Math.max(0, f.flinch - DT * SIM.flinch.fade); }
    // Clouds age, and who is scoped is looked at ten times a second.
    for (let i = 0; i < CLOUDS; i++) { const c = game.clouds[i]; if (c.on && (c.age += DT) >= c.life) c.on = false; }
    if ((scopeClock += DT) >= .1) { scopeClock = 0; tickScopes(); }
    if (game.phase === 'intro') {
      const before = Math.ceil(game.phaseT); game.phaseT -= DT; const now = Math.ceil(game.phaseT);
      if (now !== before && now > 0 && now <= 3) emit('count', now);
      for (const f of game.fighters) if (!f.bot && f.alive && f.ctl) humanTurn(f, false);
      if (game.phaseT <= 0) {
        game.phase = 'live'; game.liveAt = game.timeIn;
        if (!rules.ffa) for (const b of L.barriers) setBarrier(b, false);   // in a free for all the launch bays stay shut
        if (!rules.ffa) for (const f of game.fighters) { const pad = L.spawns[spawnTeam(f.team)][f.slotIdx], to = L.landings[spawnTeam(f.team)][f.slotIdx]; if (!f.bot && f.ctl) { f.x = f.ctl.position.x; f.z = f.ctl.position.z; } if (rules.sim && !game.practice) continue;   // the realistic rules: the barrier drops and everyone walks out
          if (Math.abs(f.x - pad.x) < 1.2 && Math.abs(f.z - pad.z) < 1.2 || f.bot) { if (f.bot) { f.x = pad.x; f.z = pad.z; } launch(f, to); } }
        if (game.practice) for (const f of game.fighters) if (f.bot) { const [x, z] = rangeSpot(f); f.launch = null; f.x = x; f.z = z; f.y = floorAt(L.boxes, x, z, 3); }
        emit('announce', 'GO'); emit('go');
      }
      return;
    }
    X?.tick(DT);
    if (game.phase === 'live') {
      if (!game.practice) game.timer -= DT;
      const flagLive = settings.flag && !rules.ffa && !game.practice && rules.roundTime - game.timer >= rules.flagAt;
      if (flagLive && !game.flag.live) { resetFlag(true); emit('announce', 'THE FLAG IS LIVE'); emit('flag', 'live'); }
      for (const f of game.fighters) {
        if (!f.alive) continue;
        if (f.launch) { stepLaunch(f, DT); continue; }
        if (!f.bot && f.ctl) humanTurn(f, true); else if (game.practice && game.practice.targets !== 'fight') targetTick(f); else if (f.brain) botTick(f);
        // Shields that come back, if the round is set up that way.
        if (rules.heal && f.alive && f.health < rules.health && f.clock - f.lastHurt > rules.heal.delay) f.health = Math.min(rules.health, f.health + rules.health / rules.heal.time * DT);
        if (rules.recharge && f.alive && f.clock - f.lastHurt > rules.rechargeDelay && f.shield < rules.shield) { if (f.shield <= 0) emit('recharge', f); f.shield = Math.min(rules.shield, f.shield + rules.shield / rules.rechargeTime * DT); }
      }
      stepShields(DT);
      stepNades(DT);
      if (game.practice) { stepPractice(); return; }
      if (rules.ffa) { stepFfa(); return; }
      // The flag: carried, dropped (and back to the centre if left alone), or captured.
      const F = game.flag;
      if (F.live) {
        if (F.carrier) { const c = F.carrier; F.x = c.x; F.y = c.y; F.z = c.z; if (Math.hypot(c.x - game.side[1 - c.team] * PAD_X, c.z) < 1.9 && c.y < 1) { c.caps++; medal(c, 'flag'); emit('flag', 'capture', c); endRound(c.team, `${TEAM[c.team].name} CARRIED THE FLAG HOME`); return; } }
        else if (F.droppedAt && game.timeIn - F.droppedAt > rules.flagReturn) { resetFlag(true); emit('announce', 'THE FLAG HAS RESET'); emit('flag', 'reset'); }
      }
      const left = [0, 1].map(t => game.fighters.filter(f => f.team === t && f.alive).length);
      if (!left[0] || !left[1]) { const w = left[0] ? 0 : left[1] ? 1 : -1; endRound(w, w < 0 ? 'NOBODY LEFT STANDING' : `${TEAM[1 - w].name} ELIMINATED`); return; }
      if (game.timer <= 0 && game.flag.carrier) { if (!game.overtime) { game.overtime = true; emit('overtime'); } }
      else if (game.timer <= 0) {
        const hp = t => game.fighters.filter(f => f.team === t && f.alive).reduce((s, f) => s + f.shield + f.health, 0);
        const w = left[0] !== left[1] ? (left[0] > left[1] ? 0 : 1) : hp(0) !== hp(1) ? (hp(0) > hp(1) ? 0 : 1) : -1;
        endRound(w, w < 0 ? 'TIME · A DRAW' : `TIME · ${TEAM[w].name} HAD ${left[w] !== left[1 - w] ? 'MORE STANDING' : 'MORE LEFT IN THEM'}`); return;
      }
      return;
    }
    if (game.phase === 'end') {
      game.phaseT -= DT;
      for (const f of game.fighters) if (f.alive && f.bot) { f.brain.B.wantX *= .9; f.brain.B.wantZ *= .9; }
      for (const f of game.fighters) if (!f.bot && f.alive && f.ctl) humanTurn(f, false);
      if (game.phaseT <= 0) { if (rules.ffa || game.score[0] >= rules.toWin || game.score[1] >= rules.toWin) matchOver(); else startRound(); }
    }
  }

  Object.assign(game, { los, sight, nav, holds: baseHolds, L }); bindLayout();
  return { game, tick, predictTick, newMatch, seat, setLayout, startRound, damage, explode, throwFrag, fireRocket, swap, take, cone, takeClick, kick, takeRecoil, tickWeapon, eyeOf, dirOf, trace, hitFighter, pushOut, smoked, sightBlocked, addCloud, blankInput, blankKit,
    get rules() { return rules; }, rand, setSeed: s => { rng = makeRng(s); game.rng = rand; }, keepHistory: v => { game.keepHistory = v; } };
}
