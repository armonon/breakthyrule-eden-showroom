// BREAKLINE's realistic body (rules.sim): a person on foot with weight. Its own small mover over a layout's boxes, in
// place of the game's shared parkour controller (which the arcade rules still use through sim-move.js): no wall moves,
// no slides, no tall climbs. Jog by default, a sprint that builds up and costs stamina, slower sideways and backwards,
// speed that takes time to gain and to lose, a hop of half a metre that cannot be chained, a vault over low cover and a
// slow mantle onto what is chest high, leaning left and right, and the state the gun depends on (sights coming up, the
// gun coming up after a sprint, held breath).
//
// Pure and deterministic: no THREE, DOM, clock or Math.random, the same on the page, in its run ahead of the server and
// on the server. Everything that changes is in `state` (numbers only) and goes through captureState / restoreState, so
// a page that is put right by the server replays from exactly the server's body.
//
// It offers what sim.js, main.js and net.js ask of a controller: position (the eye, leaned), velocity, readPose(),
// motion.inspect() / set(), parkour.active(), movement.crouchAmount, step(input, tick), reset(at), tick, pace.
//   input: heldMask (1 w, 2 s, 4 a, 8 d, 16 sprint / hold breath, 32 space, 64 crouch, 128 lean left, 256 lean right,
//          512 walk), edges (1 jump, 2 crouch), yaw, aim, adsT, outT (seconds), weight 0..1, flag, breath, shaken
import { rayBoxes, floorAt, walkable, BOUNDS } from './arena.js?v=f699b737e2e9';
import { SIM } from './rules.js?v=f699b737e2e9';

const DT = 1 / 60, R = .36, STEP = .36, TALL = 1.72, LOW = 1.2;
const KEYS = ['x', 'y', 'z', 'vx', 'vz', 'vy', 'air', 'crouch', 'stam', 'rest', 'spent', 'lean', 'ads', 'raise', 'jumpWait', 'land', 'n', 'hold', 'gasp', 'lift', 'sprint', 'stride', 'off',
  'mt', 'md', 'mk', 'mx0', 'my0', 'mz0', 'mx1', 'my1', 'mz1', 'ma', 'mo', 'ms', 'mv', 'sl', 'wr', 'wnx', 'wnz', 'ws', 'wc', 'wk', 'coy', 'jb', 'bs', 'roll'];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const smooth = k => k * k * (3 - 2 * k);

export function createWalker(L, effect = () => { }) {
  const boxes = L.boxes;
  // mt..ma: a vault or mantle under way (mk 0 none, 1 vault, 2 climb onto something low, 3 mantle): time, length, from, to, arc.
  const S = { x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, air: 0, crouch: 0, stam: 100, rest: 9, spent: 0, lean: 0, ads: 0, raise: 1, jumpWait: 0, land: 0, n: 0, hold: 0, gasp: 0, lift: 0, sprint: 0, stride: 0, off: 0,
    mt: 0, md: 0, mk: 0, mx0: 0, my0: 0, mz0: 0, mx1: 0, my1: 0, mz1: 0, ma: 0, mo: 0, ms: 0, mv: 0, sl: 0,
    wr: 0, wnx: 0, wnz: 0, ws: 0, wc: 0, wk: 0, coy: 0, jb: 0, bs: 0, roll: 0 };   // wr: seconds of a wall run left, wnx/wnz: that wall's face, ws: its side (1 right, -1 left), wc: wait before the next, wk: the kick off a wall used this jump, coy/jb: a jump just after an edge / just before the ground, bs: a wall brushed at a run (side), roll: a landing rolled out of   // sl: seconds of a slide left   // mo: momentum 0..1, ms: the speed a vault was entered at, mv: which way it is done (the page's animation)
  const position = { x: 0, y: SIM.eye, z: 0 }, aim = { x: 0, y: 0, z: 0 }, velocity = { x: 0, y: 0, z: 0 }, out = [0, 0];
  let yaw = 0;
  const solid = b => b.kind !== 'barrier' || b.up;
  // Out of every box that stands in the way of a body with its feet at `feet`; what is no higher than a step is walked onto.
  function solve(px, pz, feet, tall, step) {
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i]; if (!solid(b) || b.maxY <= feet + step || b.minY >= feet + tall - .02) continue;
      const cx = px < b.minX ? b.minX : px > b.maxX ? b.maxX : px, cz = pz < b.minZ ? b.minZ : pz > b.maxZ ? b.maxZ : pz, dx = px - cx, dz = pz - cz, d = Math.hypot(dx, dz);
      if (d >= R) continue;
      if (d > 1e-5) { px = cx + dx / d * R; pz = cz + dz / d * R; continue; }
      const a = px - b.minX, c = b.maxX - px, e = pz - b.minZ, g = b.maxZ - pz, m = Math.min(a, c, e, g);   // inside: out by the nearest side
      if (m === a) px = b.minX - R; else if (m === c) px = b.maxX + R; else if (m === e) pz = b.minZ - R; else pz = b.maxZ + R;
    }
    out[0] = clamp(px, BOUNDS.minX + .4, BOUNDS.maxX - .4); out[1] = clamp(pz, BOUNDS.minZ + .4, BOUNDS.maxZ - .4); return out;
  }
  function blocked(px, pz, feet, tall) {
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i]; if (!solid(b) || b.maxY <= feet + .05 || b.minY >= feet + tall - .02) continue;
      const cx = px < b.minX ? b.minX : px > b.maxX ? b.maxX : px, cz = pz < b.minZ ? b.minZ : pz > b.maxZ ? b.maxZ : pz;
      if (Math.hypot(px - cx, pz - cz) < R - .04) return true;
    }
    return false;
  }
  // The lowest underside over a head.
  function ceiling(px, pz, feet) {
    let low = 1e9;
    for (let i = 0; i < boxes.length; i++) { const b = boxes[i]; if (solid(b) && b.minY >= feet + 1 && b.minY < low && px > b.minX - .2 && px < b.maxX + .2 && pz > b.minZ - .2 && pz < b.maxZ + .2) low = b.minY; }
    return low;
  }
  // A wall beside or before a body: something solid from the knees to over the head at this spot. Its face is `face`.
  const face = [0, 0];
  function wallAt(qx, qz, feet) {
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i]; if (!solid(b) || b.minY > feet + .5 || b.maxY < feet + 1.5) continue;
      if (qx > b.minX && qx < b.maxX && qz > b.minZ && qz < b.maxZ) {
        if (S.x <= b.minX) { face[0] = -1; face[1] = 0; } else if (S.x >= b.maxX) { face[0] = 1; face[1] = 0; } else if (S.z <= b.minZ) { face[0] = 0; face[1] = -1; } else { face[0] = 0; face[1] = 1; }
        return b; }
    }
    return null;
  }
  const jumpSpeed = () => Math.sqrt(2 * SIM.gravity * SIM.jump * (1 + SIM.jumpRun * S.mo));
  const tallNow = () => TALL - (TALL - LOW) * S.crouch;
  function boxAhead(px, pz, feet) {
    let best = null;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i]; if (!solid(b) || b.kind === 'barrier') continue; const h = b.maxY - feet;
      if (h <= STEP || h > SIM.mantle + .02 || b.minY > feet + .6) continue;
      if (px > b.minX && px < b.maxX && pz > b.minZ && pz < b.maxZ && (!best || b.maxY > best.maxY)) best = b;
    }
    return best;
  }
  // Space at something low in front of you: over it if it is thin and no higher than a hip, onto it if it can be stood
  // on and is no higher than the chest. Anything taller, or with no room on top, is just a wall.
  // `auto` (running at it without pressing anything) only vaults; `reach` is how far ahead the cover may be, longer at a run.
  function tryClimb(dx, dz, auto = false, reach = .28, tallOnly = false) {
    const b = boxAhead(S.x + dx * (R + .28), S.z + dz * (R + .28), S.y) || (reach > .28 ? boxAhead(S.x + dx * (R + reach), S.z + dz * (R + reach), S.y) : null); if (!b) return false;
    const h = b.maxY - S.y; if (S.stam < 4 || (tallOnly && h <= SIM.vault)) return false;
    if (S.air && b.maxY - floorAt(boxes, S.x, S.z, S.y + .1) > SIM.catch + (S.wk ? SIM.wall.catchMore : 0)) return false;   // a jump does not make a wall a ledge
    if (ceiling(S.x, S.z, S.y) < b.maxY + LOW + .3) return false;
    if (h <= SIM.vault) {
      // The far side: within 1.3 m, about level (or a short drop), and room to stand.
      for (let d = R + .4; d <= R + reach + SIM.vaultReach; d += .15) {
        const fx = S.x + dx * d, fz = S.z + dz * d; if (fx > b.minX - R && fx < b.maxX + R && fz > b.minZ - R && fz < b.maxZ + R) continue;
        const fy = floorAt(boxes, fx, fz, S.y + STEP); if (fy > S.y + .45 || fy < S.y - 1.3 || blocked(fx, fz, fy, LOW)) break;
        let free = true; for (let q = R + .3; q < d && free; q += .2) if (blocked(S.x + dx * q, S.z + dz * q, b.maxY, .9)) free = false;
        if (!free) break;
        { const run = clamp((Math.hypot(S.vx, S.vz) - SIM.speed.jog * .6) / (SIM.speed.sprint - SIM.speed.jog * .6), 0, 1);   // at a run it is quicker and lower
          return begin(1, (SIM.vaultTime + (SIM.vaultFast - SIM.vaultTime) * run) * Math.max(1, (d - R) / 1.9), fx, fy, fz, h + .22 - .1 * run, SIM.vaultCost); }
      }
    }
    if (auto || !walkable(b)) return false;
    const tx = S.x + dx * (R * 2 + .34), tz = S.z + dz * (R * 2 + .34);
    if (!(tx > b.minX && tx < b.maxX && tz > b.minZ && tz < b.maxZ) || blocked(tx, tz, b.maxY, LOW) || floorAt(boxes, tx, tz, b.maxY + .1) !== b.maxY) return false;
    return h <= SIM.vault ? begin(2, .7, tx, b.maxY, tz, 0, SIM.vaultCost) : begin(3, SIM.mantleTime, tx, b.maxY, tz, 0, SIM.mantleCost);
  }
  function begin(kind, dur, x, y, z, arc, cost) {
    S.mk = kind; S.mt = 0; S.md = dur; S.ms = Math.hypot(S.vx, S.vz);
    // How it is done, for whoever draws it: a step vault at a walk, a one-handed speed vault at a run, a dive over with momentum.
    // A climb from the air is a catch (2), from the ground a press (1).
    // The tens say which of six ways of doing it this one is (which hand, which side the legs go, how high): never the same twice running.
    S.mv = (kind === 1 ? (S.mo > .45 && S.ms > SIM.speed.sprint * .85 ? 3 : S.ms > SIM.speed.jog * .9 ? 2 : 1) : S.air ? 2 : 1) + 10 * ((((S.n * 2654435761) >>> 0) % 5 + 1 + ((S.mv / 10) | 0)) % 6); S.wr = 0; S.mx0 = S.x; S.my0 = S.y; S.mz0 = S.z; S.mx1 = x; S.my1 = y; S.mz1 = z; S.ma = arc;
    S.stam = Math.max(0, S.stam - cost); S.rest = 0; S.sprint = 0; S.air = 0; S.vy = 0; S.sl = 0;
    effect({ kind: 'footstep:land', args: [null, .4] });
    return true;
  }
  function stepClimb(jump) {
    S.mt += DT; const k = Math.min(1, S.mt / S.md); let u, y;
    // Space half way over a vault pushes off the cover into a jump: the run is not held up by it.
    if (jump && S.mk === 1 && k > .3 && k < .85 && S.stam >= SIM.jumpCost) {
      const dx = S.mx1 - S.mx0, dz = S.mz1 - S.mz0, dl = Math.hypot(dx, dz) || 1, out = Math.max(SIM.speed.jog, S.ms);
      S.mk = 0; S.air = 1; S.vy = jumpSpeed() * .8; S.vx = dx / dl * out; S.vz = dz / dl * out; S.stam -= SIM.jumpCost; S.jb = 0; S.coy = 0; S.wk = 0; S.mo = Math.min(1, S.mo + SIM.momentum.vault * .5);
      effect({ kind: 'footstep:land', args: [null, .5] }); return; }
    if (S.mk === 1) { u = smooth(k); y = S.my0 + (S.my1 - S.my0) * k + Math.sin(k * Math.PI) * S.ma; }           // over
    else { u = smooth(clamp((k - .5) / .5, 0, 1)); y = S.my0 + (S.my1 - S.my0) * smooth(Math.min(1, k / .7)); }   // up the face, then over the edge
    const x = S.mx0 + (S.mx1 - S.mx0) * u, z = S.mz0 + (S.mz1 - S.mz0) * u;
    S.vx = (x - S.x) / DT; S.vz = (z - S.z) / DT; S.x = x; S.z = z; S.y = y; S.vy = 0;
    S.raise = Math.max(0, S.raise - DT * 7); S.ads = Math.max(0, S.ads - DT * 8); S.lean += clamp(-S.lean, -SIM.lean.rate * DT, SIM.lean.rate * DT);
    if (k >= 1) {
      // Out of a vault you keep most of the speed you came in with, and a clean one at a run adds to your momentum.
      const kind = S.mk, dx = S.mx1 - S.mx0, dz = S.mz1 - S.mz0, dl = Math.hypot(dx, dz) || 1, out = kind === 1 ? Math.max(2.2, S.ms * (.92 + .1 * S.mo)) : 1.2;
      S.mk = 0; S.y = S.my1; S.vx = dx / dl * out; S.vz = dz / dl * out; S.jumpWait = .12; S.land = Math.max(S.land, kind === 1 ? .03 : .1);
      if (kind === 1 && S.ms > SIM.speed.jog) S.mo = Math.min(1, S.mo + SIM.momentum.vault); effect({ kind: 'footstep:land', args: [null, .5] }); }
  }

  function step(I, tick) {
    if (tick !== undefined) api.tick = tick;
    yaw = I.yaw || 0; S.n++;
    const held = I.heldMask | 0, edges = I.edges | 0, weight = I.weight || 0;
    S.lift *= .8; if (Math.abs(S.lift) < .002) S.lift = 0;
    S.land = Math.max(0, S.land - DT); S.roll = Math.max(0, S.roll - DT); S.gasp = Math.max(0, S.gasp - DT);
    if (S.mk) { stepClimb(!!(edges & 1)); breathe(0, false); return place(); }
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw);
    const fw = (held & 1 ? 1 : 0) - (held & 2 ? 1 : 0), st = (held & 8 ? 1 : 0) - (held & 4 ? 1 : 0);
    const speed0 = Math.hypot(S.vx, S.vz), ground = !S.air, V0 = SIM.speed;
    // A slide: crouch out of a full sprint and the body goes down onto a hip and a boot and runs on along the floor,
    // losing speed to it. It ends when it is slow, when its time is up, when crouch is let go, or with a jump out of it.
    const SL = SIM.slide;
    if (!S.sl && ground && held & 64 && S.sprint && S.crouch < .35 && speed0 > V0.jog * 1.08 && S.stam >= SL.cost) {
      S.sl = SL.time; S.stam -= SL.cost; S.rest = 0; const k = Math.min(SL.push, (V0.sprint + SIM.momentum.speed) / speed0); S.vx *= k; S.vz *= k; effect({ kind: 'footstep:slide', args: [null, .6] }); }
    else if (S.sl > 0) { S.sl -= DT; if (!ground || speed0 < SL.end || (!(held & 64) && S.sl < SL.time - SL.least)) S.sl = 0; if (S.sl < 0) S.sl = 0; }
    const sliding = S.sl > 0;
    // Crouch: down at once, up only with room for it.
    const down = sliding || !!(held & 64) || (S.crouch > .5 && ceiling(S.x, S.z, S.y) < S.y + TALL);
    S.crouch = clamp(S.crouch + (down ? DT : -DT) / SIM.crouchTime, 0, 1);
    // Sprint: forward only, on your feet, with breath left, both hands on the run.
    const wantsAim = !!I.aim && !I.flag;
    S.sprint = !sliding && held & 16 && fw > 0 && ground && !wantsAim && S.crouch < .3 && !S.spent && S.stam > 0 && !I.flag ? 1 : 0;
    // The gun: down while the legs sprint, up again in the weapon's own time; then the sights.
    S.raise = S.sprint ? Math.max(0, S.raise - DT * 7) : Math.min(1, S.raise + DT / (I.outT || .2));
    const sights = wantsAim && S.raise >= 1 ? 1 : 0;
    S.ads = sights ? Math.min(1, S.ads + DT / (I.adsT || .2)) : Math.max(0, S.ads - DT / ((I.adsT || .2) * .7));
    // How fast this body may go now.
    const V = SIM.speed, MO = SIM.momentum; let top = S.sprint ? V.tired + (V.sprint - V.tired) * Math.min(1, S.stam / 25) + MO.speed * S.mo : held & 512 ? V.walk : V.jog + (fw > 0 ? MO.jog * S.mo : 0);
    if (S.crouch > 0) top += (Math.min(top, V.crouch) - top) * S.crouch;
    if (S.ads > 0) top += (Math.min(top, V.aim * (1 - .2 * S.crouch)) - top) * S.ads;
    let dir = 1; if (fw < 0) dir = st ? (SIM.back + SIM.strafe) / 2 : SIM.back; else if (st) dir = fw ? (1 + SIM.strafe) / 2 : SIM.strafe;
    top *= dir * (1 - SIM.weight * weight) * (I.flag ? SIM.flag : 1) * api.pace * (1 - .5 * Math.min(1, S.land / .45));
    let wx = fx * fw + rx * st, wz = fz * fw + rz * st; const wl = Math.hypot(wx, wz);
    if (wl > 0) { wx = wx / wl * top; wz = wz / wl * top; }
    // Weight: speed is gained and lost at a rate, so a stop slides a step and a reversal first has to stop.
    if (sliding) {   // the floor takes the speed; the hips steer it a little
      const k = Math.max(0, speed0 - SL.drag * DT) / (speed0 || 1), t = st * SL.steer * DT, c = Math.cos(t), s = Math.sin(t), vx = S.vx * k, vz = S.vz * k; S.vx = vx * c - vz * s; S.vz = vx * s + vz * c; }
    else { const ax = wx - S.vx, az = wz - S.vz, al = Math.hypot(ax, az);
      if (al > 0) {
        const faster = wl > 0 && top > speed0 && wx * S.vx + wz * S.vz >= 0;
        // Feet that grip: a change of direction is quick, a stop is short; only gaining speed takes time.
        let rate = !ground ? SIM.air : faster ? (speed0 >= V.jog * .97 ? SIM.build : SIM.accel) : wl > 0 && wx * S.vx + wz * S.vz > 0 ? SIM.turn : SIM.brake;
        rate *= (1 - .25 * weight) * (I.flag ? .85 : 1) * DT;
        if (al <= rate) { S.vx = wx; S.vz = wz; } else { S.vx += ax / al * rate; S.vz += az / al * rate; }
      } }
    // The hop, or over / onto what is in front.
    if (ground) S.jumpWait = Math.max(0, S.jumpWait - DT);
    // Momentum: a sprint kept going fills it, a jog lets it ebb, anything slower drops it.
    { const sp = Math.hypot(S.vx, S.vz);
      if (S.sprint && sp > V.sprint * .9) S.mo = Math.min(1, S.mo + DT / MO.fill);
      else if (!sliding) S.mo = Math.max(0, S.mo - DT * (sp > V.jog * .85 && fw > 0 ? MO.keep : MO.drop)); }
    // Running at low cover takes you over it by itself (sprinting, or with Space held); Space held in the air catches a ledge.
    if (fw > 0 && S.jumpWait <= 0 && !(edges & 1) && !I.aim) {
      const sp = Math.hypot(S.vx, S.vz);
      if (ground && sp > V.jog * .7 && (S.sprint || held & 32) && S.vx * fx + S.vz * fz > sp * .8 && tryClimb(fx, fz, !(held & 32), .28 + sp * .05)) return place();
      if (!ground && held & 32 && S.vy < 1.5 && tryClimb(fx, fz)) return place();
    }
    // A jump is a jump wherever you are: pressed a moment before the ground or a moment after an edge it still counts.
    // Only something too tall to jump onto is climbed straight away.
    S.jb = edges & 1 ? SIM.buffer : Math.max(0, S.jb - DT); S.coy = ground ? SIM.coyote : Math.max(0, S.coy - DT);
    if (S.jb > 0 && (ground || (S.coy > 0 && S.vy <= 0)) && S.jumpWait <= 0) {
      if (ground && fw >= 0 && tryClimb(fx, fz, false, .28, true)) { S.jb = 0; return place(); }
      if (ceiling(S.x, S.z, S.y) > S.y + TALL + .1) {
        S.vy = jumpSpeed() * (S.crouch > .5 ? .8 : 1) * (S.stam < SIM.jumpCost ? .8 : 1); S.air = 1; S.stam = Math.max(0, S.stam - SIM.jumpCost); S.rest = 0; S.sprint = 0; S.sl = 0; S.jb = 0; S.coy = 0; S.wk = 0;
      }
    }
    // Free running, for a body with momentum: in the air along a wall it runs on it for a moment; Space there, or in the
    // air against any wall, kicks off it (once a jump). A wall brushed at a run on the ground is only told to the page.
    { const W = SIM.wall; S.wc = Math.max(0, S.wc - DT); S.bs = 0;
      if (S.air) {
        const sp = Math.hypot(S.vx, S.vz);
        if (S.wr > 0) {
          const there = wallAt(S.x - S.wnx * (R + W.reach), S.z - S.wnz * (R + W.reach), S.y), vn = S.vx * S.wnx + S.vz * S.wnz;
          let tx = S.vx - vn * S.wnx, tz = S.vz - vn * S.wnz; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
          if (!there || !(held & 1) || held & 64 || tl < 2) { S.wr = 0; S.wc = W.cool; }
          else if (S.jb > 0) {   // off the wall
            const go = Math.max(sp, V.jog) * .9; S.vx = tx * go + S.wnx * W.kick; S.vz = tz * go + S.wnz * W.kick; S.vy = jumpSpeed() * W.up;
            S.wr = 0; S.wc = W.cool; S.jb = 0; S.wk = 0; S.mo = Math.min(1, S.mo + .12); effect({ kind: 'footstep:land', args: [null, .5] }); }
          else { S.wr -= DT; if (S.wr <= 0) { S.wr = 0; S.wc = W.cool; }
            const go = Math.max(tl, W.speed * (.88 + .12 * S.mo)); S.vx = tx * go - S.wnx * .6; S.vz = tz * go - S.wnz * .6;
            S.stride += go * DT; if (S.stride >= 1.1) { S.stride -= 1.1; effect({ kind: 'footstep:step', args: [null, go] }); } }
        } else {
          if (S.wc <= 0 && fw > 0 && S.mo >= W.need && sp > V.jog * .9 && S.vy > -7 && S.coy <= 0 && S.y - floorAt(boxes, S.x, S.z, S.y + .12) > .3) {
            for (let side = 1; side >= -1 && !S.wr; side -= 2) {
              if (!wallAt(S.x + rx * side * (R + W.reach), S.z + rz * side * (R + W.reach), S.y)) continue;
              const vn = S.vx * face[0] + S.vz * face[1]; if (Math.abs(vn) > sp * .8) continue;   // straight at it is not along it
              S.wr = W.time + W.more * S.mo; S.wnx = face[0]; S.wnz = face[1]; S.ws = side; S.vy = S.vy > -3 ? Math.max(S.vy * .6, W.lift) : S.vy * .4; effect({ kind: 'footstep:land', args: [null, .4] });
            }
          }
          if (!S.wr && S.jb > 0 && !S.wk && S.coy <= 0) {
            if (wallAt(S.x + fx * (R + W.reach), S.z + fz * (R + W.reach), S.y)) {   // a step up the wall in front: the ledge above comes within reach
              S.vy = W.kickUp; S.vx *= .3; S.vz *= .3; S.wk = 1; S.jb = 0; effect({ kind: 'footstep:land', args: [null, .5] }); }
            else for (let side = 1; side >= -1 && !S.wk; side -= 2) if (wallAt(S.x + rx * side * (R + W.reach), S.z + rz * side * (R + W.reach), S.y)) {
              S.vx += face[0] * W.kick * .8; S.vz += face[1] * W.kick * .8; S.vy = jumpSpeed() * .85; S.wk = 1; S.jb = 0; effect({ kind: 'footstep:land', args: [null, .5] }); }
          }
        }
      } else { S.wr = 0;
        if (speed0 > 3.2 && !sliding) for (let side = 1; side >= -1 && !S.bs; side -= 2) if (wallAt(S.x + rx * side * (R + .24), S.z + rz * side * (R + .24), S.y)) S.bs = side; }
    }
    // Along the floor, out of what stands in the way.
    const tall = tallNow(), nx = S.x + S.vx * DT, nz = S.z + S.vz * DT, p = solve(nx, nz, S.y, tall, S.air ? .12 : STEP);
    if (p[0] !== nx || p[1] !== nz) { const was = Math.hypot(S.vx, S.vz); S.vx = (p[0] - S.x) / DT; S.vz = (p[1] - S.z) / DT; const lost = was > 0 ? 1 - Math.hypot(S.vx, S.vz) / was : 0; if (lost > .25) S.mo = Math.max(0, S.mo - lost * SIM.momentum.wall); }
    const moved = Math.hypot(p[0] - S.x, p[1] - S.z); S.x = p[0]; S.z = p[1];
    // Down and up.
    const floor = floorAt(boxes, S.x, S.z, S.y + (S.air ? .12 : STEP));
    if (!S.air) {
      if (floor < S.y - STEP) { S.air = 1; S.vy = 0; }
      else if (floor !== S.y) { S.lift += S.y - floor; S.y = floor; }
    }
    if (S.air) {
      S.vy -= (S.wr > 0 ? SIM.wall.gravity : SIM.gravity) * DT; S.y += S.vy * DT;
      if (S.vy > 0) { const c = ceiling(S.x, S.z, S.y - .2); if (S.y + tall > c) { S.y = c - tall; S.vy = 0; } }
      if (S.y <= floor && S.vy <= 0) {
        const hit = -S.vy; S.y = floor; S.vy = 0; S.air = 0; S.jumpWait = SIM.jumpGap; S.wr = 0; S.wk = 0; S.wc = 0;
        // A hard landing with momentum and the legs still running is rolled out of: the speed is kept.
        const rolled = hit > 5.8 && S.mo > .3 && fw > 0 && Math.hypot(S.vx, S.vz) > SIM.speed.jog * .8; S.roll = rolled ? .5 : 0;
        S.land = Math.max(S.land, (clamp((hit - 5.8) / 6, 0, 1) * .75 + .06) * (rolled ? .3 : 1));
        if (hit > 6.6 && !rolled) { const k = 1 - clamp((hit - 6.6) / 8, 0, .7); S.vx *= k; S.vz *= k; }
        effect({ kind: 'footstep:land', args: [null, clamp(hit / 8, .3, 1.4)] });
      }
    } else if (moved > 0) {
      S.stride += moved; const len = S.sprint ? 1.25 : S.crouch > .5 ? .7 : .95;
      if (S.stride >= len) { S.stride -= len; effect({ kind: 'footstep:step', args: [null, moved / DT] }); }
    }
    breathe(Math.hypot(S.vx, S.vz), !!(I.breath && held & 16 && S.ads >= 1 && !I.shaken));
    // Lean: not on the run or in the air.
    const want = S.sprint || S.air ? 0 : (held & 256 ? 1 : 0) - (held & 128 ? 1 : 0);
    S.lean += clamp(want - S.lean, -SIM.lean.rate * DT, SIM.lean.rate * DT);
    return place();
  }
  // Stamina: a sprint and a held breath spend it; it comes back after a moment, faster the less you do.
  function breathe(speed, holding) {
    const T = SIM.stamina;
    if (holding && S.stam > 0 && S.gasp <= 0) { S.hold = 1; S.stam -= T.breath * DT; S.rest = 0; if (S.stam <= 0) { S.stam = 0; S.gasp = 2.6; S.hold = 0; } }
    else S.hold = 0;
    if (S.sprint && speed > SIM.speed.jog * .8) { S.stam = Math.max(0, S.stam - T.sprint * DT); S.rest = 0; }
    else if (!S.hold) { S.rest += DT; if (S.rest > T.wait && !S.mk) S.stam = Math.min(100, S.stam + (speed < 3 ? T.rest : T.jog) * DT); }
    if (S.stam <= 0) S.spent = 1; else if (S.spent && S.stam >= T.back) S.spent = 0;
  }
  // The eye: over the feet, lower crouched, out to the side by the lean as far as a wall allows.
  function place() {
    const eye = SIM.eye - (SIM.eye - SIM.eyeCrouch) * S.crouch, ey = S.y + eye + S.lift - SIM.lean.drop * Math.abs(S.lean);
    let off = S.lean * SIM.lean.reach;
    if (off) {
      const s = off > 0 ? 1 : -1, rx = -Math.cos(yaw) * s, rz = Math.sin(yaw) * s, t = rayBoxes(boxes, S.x, ey, S.z, rx, 0, rz, Math.abs(off) + .16).t - .16;
      if (t < Math.abs(off)) off = s * Math.max(0, t);
    }
    S.off = off;
    position.x = S.x - Math.cos(yaw) * off; position.y = ey; position.z = S.z + Math.sin(yaw) * off;
    velocity.x = S.vx; velocity.y = S.vy; velocity.z = S.vz;
    aim.x = position.x + Math.sin(yaw); aim.y = ey; aim.z = position.z + Math.cos(yaw);
  }
  function reset(at = {}) {
    Object.assign(S, { x: at.x || 0, y: at.y || 0, z: at.z || 0, vx: 0, vz: 0, vy: 0, air: 0, crouch: 0, stam: 100, rest: 9, spent: 0, lean: 0, ads: 0, raise: 1, jumpWait: 0, land: 0, n: 0, hold: 0, gasp: 0, lift: 0, sprint: 0, stride: 0, off: 0, mk: 0, mt: 0, mo: 0, ms: 0, mv: 0, sl: 0, wr: 0, wnx: 0, wnz: 0, ws: 0, wc: 0, wk: 0, coy: 0, jb: 0, bs: 0, roll: 0 });
    yaw = at.yaw || 0; if (at.nextTick !== undefined) api.tick = at.nextTick;
    place();
  }
  const pose = { x: 0, y: 0, z: 0, movement: 'idle' };
  const inspect = { airborne: false, height: 0, velocity: 0 };
  const api = {
    walker: true, state: S, position, aim, velocity, tick: 0, pace: 1,
    step, reset,
    // A push from outside (a blast, a blow).
    shove(dx, dz) { const p = solve(S.x + dx, S.z + dz, S.y, tallNow(), S.air ? .12 : STEP); S.x = p[0]; S.z = p[1]; place(); },
    readPose() { pose.x = S.x; pose.y = S.y; pose.z = S.z; pose.movement = S.mk ? 'climb' : S.wr > 0 ? 'wallrun' : S.air ? 'air' : S.sl > 0 ? 'slide' : S.crouch > .5 ? 'crouch' : S.sprint ? 'sprint' : 'walk'; return pose; },
    motion: {
      inspect() { inspect.airborne = !!S.air; inspect.height = S.y - floorAt(boxes, S.x, S.z, S.y + .1); inspect.velocity = S.vy; return inspect; },
      set(height, v) { S.y = floorAt(boxes, S.x, S.z, S.y + .1) + height; S.vy = v; S.air = height > 0 || v > 0 ? 1 : 0; place(); },
      speed: () => 0,
    },
    parkour: { active: () => S.mk > 0 },
    movement: { get crouchAmount() { return S.crouch; } },
    captureState() { return { position: [position.x, position.y, position.z], yaw, tick: api.tick, w: KEYS.map(k => S[k]) }; },
    restoreState(st) { if (!st || !Array.isArray(st.w)) throw new Error('not a walker state'); KEYS.forEach((k, i) => { if (Number.isFinite(st.w[i])) S[k] = st.w[i]; }); yaw = st.yaw || 0; if (st.tick !== undefined) api.tick = st.tick; place(); },
  };
  reset({});
  return api;
}
