// SHAKE IT UP: the rules of the breakable building, on top of BREAKLINE's simulation. sim.js asks a layout for `rules`
// (its changes to the preset) and `bind(api)`, and calls what bind gives back: when a bullet ends on something, when a
// blast goes off, when the hammer lands, every tick and every round. Pure like sim.js: no THREE, DOM, clock or Math.random.
//
//   no shields, 100 health that comes back; the head doubles the damage instead of ending it
//   a cell takes its hit points of plain weapon damage; shotguns hit walls far harder; the DOWNBEAT, a hammer, goes through
//   whatever loses its hold falls, hurts who is under it, and lies there as rubble
//   everything that breaks fills the SHAKE meter; full, the building quakes: weak spans drop and a hammer comes with them
//
// Events (hooks): broke(list) cells lost, as [cell, material, ...] · falling(group) · landed(group) · shake(kind) 'warn' 'quake'
// 'end' · leak(pool, x, z) water has found a way out · splash(f, x, y, z, how hard) · slam(f, x, y, z) · spring(f, spring) · rebuilt()
import { WEAPONS } from './rules.js?v=79ff75d19368';

export const REACHES = [15, 11, 10, 9];        // how far a span may reach: normally, and in the first, second and later quakes
const G = 18;
// How hard a weapon hits the building, against what it does to a person.
export const smashOf = W => W.smash ?? (W.pellets ? 2.6 : W.power ? 1.6 : 1.15);

export const shakeRules = {
  // ffa: sixteen people, everybody against everybody, back in after `respawn` seconds, first to `toWin` kills or most at time.
  preset: { ffa: true, players: 16, respawn: 2.5, toWin: 20, swapAfter: 99, introTime: 3.5, sim: false, grounded: true, shield: 0, pickShield: 50, shieldFirst: 15, shieldBack: 40, health: 100, heal: { delay: 6, time: 6 }, recharge: false, headKill: false, headMul: 1.9, roundTime: 300, shakeNeed: 900, shakeRate: 4 },
  bind({ game, L, emit, damage, rand, addPickup, launch }) {
    const W = L.world, SH = game.shake = { v: 0, need: 1, phase: 'calm', t: 0, n: 0, lost: 0 }, P = shakeRules.preset;
    const falls = game.falls = [], top = L.floors[L.floors.length - 1], slabs = L.floors.slice(1).map(y => y - .4); let beat = 0;
    const by = c => c === undefined || c === null ? null : game.fighters[c] || null;

    // ---------------------------------------------------------------- damage to the building
    function wall(f, box, x, y, z, K) { if (box?.cell !== undefined) W.hurt(box.cell, K.dmg * smashOf(K), K.pellets ? .5 : .32, f?.id); }
    function slam(f, w, arm) {
      const [ox, oy, oz] = arm.eye, [dx, dy, dz] = arm.dir, r = W.ray(L.barriers, ox, oy, oz, dx, dy, dz, arm.range), reach = Math.min(r.t, arm.range), x = ox + dx * reach, y = oy + dy * reach, z = oz + dz * reach;
      const air = f.air ? 1.3 : 1;
      if (r.box && r.box !== 'floor') { W.blast(x + dx * .3, y + dy * .3, z + dz * .3, 1.45 * air, 620, f.id); }
      emit('slam', f, x, y, z, r.box ? 1 : 0);
      for (const o of game.fighters) {
        if (!o.alive || o === f || o.team === f.team) continue; const tx = o.x - ox, ty = o.y + 1 - oy, tz = o.z - oz, d = Math.hypot(tx, ty, tz); if (d > 3.1) continue;
        if ((tx * dx + ty * dy + tz * dz) / (d || 1) < .55 || W.ray(L.barriers, ox, oy, oz, tx / d, ty / d, tz / d, d).t < d - .3) continue;
        damage(o, 85 * air, f, { kind: 'slam', weapon: w.kind, dir: [dx, dz] }); if (o.alive) { const k = 3.4 / (Math.hypot(tx, tz) || 1); o.push = [tx * k, tz * k]; }
      }
    }
    const blast = (x, y, z, r, amount, f) => W.blast(x, y, z, r, amount, f?.id);

    // ---------------------------------------------------------------- what falls
    const lift = (f, y) => { const d = y - f.y; if (d <= 0) return; f.y = y; if (f.ctl && !f.bot) { f.ctl.position.y += d; f.ctl.aim.y += d; } };
    function drop(g) { g.y0 = g.y; g.id = ++SH.lost; falls.push(g); emit('falling', g); }
    function land(g) {
      const foe = by(g.credit), NY = W.NY, NX = W.NX;
      for (const f of game.fighters) {
        if (!f.alive || f.launch) continue; const c = Math.floor((f.z + 17) * 2) * NX + Math.floor((f.x + 27) * 2), s = g.cols.get(c); if (!s) continue;
        const from = s.low * .25, to = from - g.drop; if (f.y > from - .5 || f.y + 1.8 < to) continue;   // stood on it, or a storey further down
        damage(f, Math.min(95, 30 + s.n * 9 + g.drop * 5), foe && (foe.team !== f.team || foe === f) ? foe : null, { kind: 'crush', weapon: 'crush' });
      }
      const up = W.land(g);
      for (let a = 0; a < up.length; a += 3) for (const f of game.fighters) { if (!f.alive) continue; const c = Math.floor((f.z + 17) * 2) * NX + Math.floor((f.x + 27) * 2); if (c === up[a] && f.y >= up[a + 1] * .25 - .1 && f.y < up[a + 2] * .25) lift(f, up[a + 2] * .25); }
      emit('landed', g); void NY;
    }

    // ---------------------------------------------------------------- the meter and the quake
    function quake(dt) {
      SH.t += dt;
      if (SH.phase === 'warn' && SH.t >= 2.2) { SH.phase = 'quake'; SH.t = 0; SH.n++; W.unsettled = true; emit('shake', 'quake'); hammer(); }
      else if (SH.phase === 'quake') {
        beat -= dt;
        if (beat <= 0) { beat = .16; const x = rand() * 42 - 21, z = rand() * 32 - 16, y = rand() < .6 ? slabs[(rand() * slabs.length) | 0] : rand() * (top + 3); W.blast(x, y, z, .9 + rand() * .7, 95); W.unsettled = true; }
        if (SH.t >= 4.5) { SH.phase = 'calm'; SH.t = 0; SH.v = 0; SH.need = P.shakeNeed * (1 + SH.n * .25); W.unsettled = false; emit('shake', 'end'); }
      }
    }
    // A hammer comes down with every quake, somewhere open on one of the storeys.
    function hammer() {
      if (game.pickups.filter(p => p.ready && p.kind === 'downbeat').length > 2) return;
      for (let q = 0; q < 12; q++) { const x = Math.round(rand() * 28 - 14), z = Math.round(rand() * 24 - 12), y = L.floors[(rand() * L.floors.length) | 0]; if (game.nav.stand(x + .25, z + .25, y)) { addPickup('downbeat', x + .25, y, z + .25, null); return; } }
    }
    const reach = () => SH.phase === 'quake' ? REACHES[Math.min(3, SH.n)] : REACHES[0];

    // ---------------------------------------------------------------- every tick
    let n = 0; game.nav.warm?.();
    function tick(dt) {
      n++;
      if (game.phase === 'live') {
        if (SH.phase === 'calm') { SH.v += dt * P.shakeRate; if (SH.v >= SH.need) { SH.phase = 'warn'; SH.t = 0; emit('shake', 'warn'); } } else quake(dt);
      }
      if (W.unsettled && n % 10 === 0) for (const g of W.settle(reach())) drop(g);
      for (let i = falls.length - 1; i >= 0; i--) { const g = falls[i]; g.t += dt; g.y = g.y0 - Math.min(g.drop, G / 2 * g.t * g.t); if (g.t >= g.dur) { falls.splice(i, 1); land(g); } }
      if (W.broken.length) { const b = W.drain(); if (SH.phase === 'calm') SH.v += b.length / 2; emit('broke', b); }
      // Guns and the flag go down with the floor they lie on.
      for (const p of game.pickups) if (p.ready && p.y > 0) sink(p, dt);
      const F = game.flag; if (F.live && !F.carrier && F.y > 0) sink(F, dt);
      water(dt); for (const f of game.fighters) if (f.alive) footing(f, dt);
      if (game.phase === 'live') for (const s of L.springs) { s.cool = Math.max(0, (s.cool || 0) - dt); if (!s.cool) for (const f of game.fighters) if (f.alive && !f.launch && !f.flag && f.y < s.y + .3 && Math.hypot(f.x - s.x, f.z - s.z) < .8) { s.cool = .7; if (f.link) f.link = null; if (f.brain) { f.brain.B.path.length = 0; f.brain.B.goal = null; } launch(f, s.to, .95, 3.4); emit('spring', f, s); break; } }
    }
    function sink(p, dt) { const y = W.floorAt(p.x, p.z, p.y + .1); if (y >= p.y - .01) { p.vy = 0; return; } p.vy = (p.vy || 0) + G * dt; p.y = Math.max(y, p.y - p.vy * dt); }

    // ---------------------------------------------------------------- the pools: water stays up only as long as what holds it
    // Each pool looks again when the building has changed: a hole in its floor lets everything out, a gap in its rim what
    // stands above the gap. `leaks` is where it runs, for the eye: [x, z, how far down it falls, outward x, z].
    const pools = L.pools || []; let wetRev = -1;
    function findLeaks(p) {
      p.sill = p.full; p.holes = 0; p.leaks.length = 0; const out = (x, z, sill, ox, oz) => { p.holes++; if (sill < p.sill) p.sill = sill; if (p.leaks.length < 8) p.leaks.push([x, z, sill, ox, oz]); };
      for (let z = p.z0 + .75; z < p.z1 - .5; z += .5) for (let x = p.x0 + .75; x < p.x1 - .5; x += .5) if (W.floorAt(x, z, p.y + 1) < p.y - .3) out(x, z, 0, 0, 0);
      const rim = (x, z, ox, oz) => { const h = W.floorAt(x, z, p.y + 1.1) - p.y; if (h < p.full - .01) out(x, z, Math.max(0, h), ox, oz); };
      for (let x = p.x0 + .25; x < p.x1; x += .5) { rim(x, p.z0 + .25, 0, -1); rim(x, p.z1 - .25, 0, 1); } for (let z = p.z0 + .75; z < p.z1 - .5; z += .5) { rim(p.x0 + .25, z, -1, 0); rim(p.x1 - .25, z, 1, 0); }
    }
    function water(dt) {
      if (wetRev !== W.rev) { wetRev = W.rev; for (const p of pools) { const had = p.holes; findLeaks(p); if (p.holes && !had && p.level > p.sill + .02) emit('leak', p, p.leaks[0][0], p.leaks[0][1]); } }
      for (const p of pools) p.level = p.holes && p.level > p.sill ? Math.max(p.sill, p.level - dt * Math.min(.45, .03 + p.holes * .025)) : p.level;
    }
    // How deep the water is over the floor somebody at (x, y, z) stands on; 0 when dry.
    game.wet = (x, y, z) => { for (const p of pools) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && y > p.y - .4 && y < p.y + p.level) return p.y + p.level - y; return 0; };

    // ---------------------------------------------------------------- footing: what a body stands on, carries and has been through
    // One number for everybody, `pace`, that the player's controller and the bots both walk by. Water and rubble drag, a
    // stair is slower than the flat, a hard landing takes the legs away for a moment, and whoever is badly hurt limps.
    const under = f => { const i = Math.floor((f.x + 27) * 2), j = Math.floor((f.z + 17) * 2), k = Math.round(f.y * 4) - 1; return i < 0 || j < 0 || i >= W.NX || j >= W.NZ || k < 0 ? 0 : W.mat[W.at(i, j, Math.min(W.NY - 1, k))]; };
    function footing(f, dt) {
      const s = f.foot ??= { y: f.y, top: f.y, air: false, heavy: 0, climb: 0, wet: 0, on: 0, hp: 0 }, up = f.air || !!f.launch || !!f.link;
      if (up) { s.top = s.air ? Math.max(s.top, f.y) : f.y; s.air = true; } else if (s.air) { const h = s.top - f.y; s.air = false; s.fell = h; if (h > 1.2) s.heavy = Math.min(1, .25 + (h - 1.2) * .16); if (s.wet > .1 || game.wet(f.x, f.y, f.z) > .1) emit('splash', f, f.x, f.y, f.z, Math.min(1, .3 + h * .2)); }
      s.climb += ((up ? 0 : Math.max(-1, Math.min(1, (f.y - s.y) / dt / 2.4))) - s.climb) * Math.min(1, dt * 8); s.y = f.y; s.heavy = Math.max(0, s.heavy - dt * 1.5);
      const wet = up ? 0 : game.wet(f.x, f.y, f.z); if (wet > .1 && s.wet <= .1) emit('splash', f, f.x, f.y, f.z, .4); s.wet = wet; s.on = up ? s.on : under(f);
      const want = .88 * (1 - Math.min(.45, wet * .6)) * (s.on === 11 ? .84 : 1) * (1 - (s.climb > 0 ? .2 : .08) * Math.abs(s.climb)) * (1 - .55 * s.heavy) * (f.health < 35 ? .86 : 1);
      f.pace = (f.pace ?? want) + (want - (f.pace ?? want)) * Math.min(1, dt * 7); if (f.ctl) f.ctl.pace = f.pace;
    }

    // ---------------------------------------------------------------- bots: which storey, and going through the floor
    game.level = f => L.floors[f.slotIdx % L.floors.length];
    // An enemy known to be close above or below, with a gun that can get there: where to shoot the floor between.
    game.dig = (f, m) => {
      const dy = m.y - f.y, d = Math.hypot(m.x - f.x, m.z - f.z); if (Math.abs(dy) < 4 || d > 4.5 || f.clock - m.at > 4) return null;
      const w = f.weapons[f.slot], K = WEAPONS[w?.kind]; if (!K || !(K.pellets || K.auto || K.hammer) || w.mag < 1 || (K.hammer && dy > 0)) return null;
      const k = Math.min(1, 1.1 / (d || 1)), x = m.x - f.x, z = m.z - f.z; return dy < 0 ? [Math.atan2(x || .01, z), -1.15] : [Math.atan2(x || .01, z), Math.min(1.2, Math.atan2(4, Math.max(.6, d * (1 - k * .2))))];
    };
    function round() { falls.length = 0; W.reset(); wetRev = -1; for (const p of pools) { p.level = p.full; p.holes = 0; p.leaks = []; } Object.assign(SH, { v: 0, need: P.shakeNeed, phase: 'calm', t: 0, n: 0 }); for (const s of L.springs) s.cool = 0; emit('rebuilt'); }
    return { wall, blast, slam, tick, round };
  },
};

// The hammer: a weapon like the others (rules.js WEAPONS), except that fire() hands it to `slam`.
export const DOWNBEAT = { name: 'DOWNBEAT', role: 'BREAKING HAMMER', tier: 'power', hammer: true, case: 'none', mag: 12, reserve: 0, rate: .78, auto: true, dmg: 85, precision: false, zoom: 1.08, spread: 0, adsSpread: 0, bloom: 0, range: 2.9, falloff: 2.9, reload: 1, sound: 'whoosh-axe', pitch: .7, recoil: .05, reticle: 'wide', botRange: 1.8, power: true, loop: 1, kick: [[-.012, .004]] };
WEAPONS.downbeat = DOWNBEAT;
