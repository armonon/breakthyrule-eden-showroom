// How a shot, a step and a collapse feel. Two halves:
//   on every map   more fire from the guns (sparks from the muzzle and off whatever a bullet meets, embers that hang) and a
//                  body that wobbles: it leans into a strafe, dips on a landing, rocks with a shot. View only: the aim and
//                  the simulation never see it. Setting `wobble` 0 to 1.5 (Settings); reduced motion turns it off.
//   on SHAKE IT UP the building coming apart (shake-sim.js events): chunks, dust and sound, the SHAKE meter, the quake;
//                  and a body with weight in it: every step sounds of the floor it lands on and nudges the head, a long
//                  fall folds the knees, water drags and splashes, a run leaves you out of breath, the hurt limp, and you
//                  see your own legs when you look down. The pace itself is the simulation's (shake-sim.js `footing`).
export function install(ctx) {
  const { THREE, hooks, game, P, settings, camera, scene, $ } = ctx, lite = !!ctx.fx?.lite;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const R = Math.random, on = () => ctx.L.id === 'shake', near = (x, y, z, d) => Math.hypot(x - camera.position.x, y - camera.position.y, z - camera.position.z) < d;
  settings.wobble ??= 1;

  // ---------------------------------------------------------------- the guns' fire
  hooks.on('shot', (f, ex, ey, ez, wall) => {
    const fx = ctx.fx; if (!fx || !wall || !near(ex, ey, ez, 34)) return;
    const [ox, oy, oz] = ctx.eyeOf(f), d = Math.hypot(ex - ox, ey - oy, ez - oz) || 1, nx = (ox - ex) / d, ny = (oy - ey) / d, nz = (oz - ez) / d;
    const x = ex + nx * .05, y = ey + ny * .05, z = ez + nz * .05, W = ctx.WEAPONS[f.weapons[f.slot]?.kind], big = W && (W.zoom >= 4 || W.power) ? 1.6 : 1, few = W?.pellets ? .6 : 1, k = (lite ? .4 : 1) * big * few;
    // A burst of three: a fan of hot streaks, fat gold ones that arc and fall, embers that hang on. And the flare at its heart.
    fx.sparks(x, y, z, nx, ny, nz, Math.round(20 * k), 0xffd080, 10, 14, 3.2, 1.3); fx.sparks(x, y, z, nx * .7, ny * .7 + .4, nz * .7, Math.round(12 * k), 0xff9a3c, 6, 12, 4.2, 2); fx.sparks(x, y, z, nx * .4, ny * .4 + .7, nz * .4, Math.round(8 * k), 0xff6a24, 2.8, 9, 3, 3.4);
    fx.glow(x, y, z, nx, ny, nz, .5 * big, 0xffb860, 5, .13); if (!lite) fx.light(x, y, z, 3.4, 0xffa850, 1.2 * big, .12);
  });
  hooks.on('fire', (f, w, W) => {
    const fx = ctx.fx; if (!fx || W.hammer || ctx.feel?.replaying?.()) return; const me = f === game.me; let x, y, z; const [dx, dy, dz] = ctx.dirOf(f);
    if (me) { const [ox, oy, oz] = ctx.eyeOf(f); x = ox + dx * 1.05 - Math.cos(f.yaw) * .13; y = oy - .1 + dy * 1.05; z = oz + dz * 1.05 + Math.sin(f.yaw) * .13; } else { const m = f.fig.muzzle(); x = m.x; y = m.y; z = m.z; }
    if (near(x, y, z, 30)) { const n = (W.pellets ? 26 : W.power ? 18 : W.auto ? 8 : 12) * (lite ? .4 : 1); fx.sparks(x, y, z, dx * 1.6, dy * 1.6, dz * 1.6, Math.round(n), 0xffc060, 9, 12, me ? 1.3 : 3, .9, 1.1); fx.sparks(x, y, z, dx * .9, dy * .9 + .3, dz * .9, Math.round(n * .5), 0xff6a28, 5, 9, me ? 1.5 : 3, 2, 1.2); }
    if (me) { rock.v += (R() - .5) * (W.pellets ? 1.5 : W.power ? 1.2 : .34); dip.v -= W.pellets ? .35 : .05; }
  });

  // ---------------------------------------------------------------- the wobble: springs on the head
  const spring = (k, d) => ({ x: 0, v: 0, k, d }), step = (s, dt) => { s.v += (-s.k * s.x - s.d * s.v) * dt; s.x += s.v * dt; };
  const lean = { x: 0 }, rock = spring(120, 9), dip = spring(170, 13); let fall = 0, air = false, sway = 0;
  hooks.on('frame', (dt, now) => {
    const f = game.me, amount = still.matches ? 0 : settings.wobble; dt = Math.min(dt, .04);
    if (!f || game.phase === 'menu' || game.freeCam) return;
    const rx = Math.cos(P.look.yaw), rz = -Math.sin(P.look.yaw), side = f.alive ? (f.vx * -rx - f.vz * rz) : 0, sp = Math.hypot(f.vx || 0, f.vz || 0);
    lean.x += (Math.max(-1, Math.min(1, side / 7)) * (f.sliding ? .1 : .045) - lean.x) * Math.min(1, dt * 9);
    const up = !!(f.air || f.launch); if (up) { fall = Math.min(fall, f.vy || 0, f.ctl?.motion?.velocityY ?? 0); if (!air) { fall = 0; airY = f.y; } airY = Math.max(airY, f.y); }
    else if (air) { const h = Math.min(6, airY - f.y); if (h > .5) { dip.v -= .55 + h * .42; rock.v += (R() - .5) * h * .5; } } air = up;
    // Run at full tilt and the head rolls with the stride.
    sway += ((sp > 5.4 && !up ? 1 : 0) - sway) * Math.min(1, dt * 6);
    const quake = game.shake && on() ? game.shake.phase === 'quake' ? 1 : game.shake.phase === 'warn' ? .25 : 0 : 0;
    for (const s of [rock, dip]) for (let q = 0; q < 2; q++) step(s, dt / 2);
    if (!amount || !f.alive) return;
    if (on()) body(f, sp, up, dt, now, amount);
    const t = now / 1000, q = quake * (Math.sin(t * 9.1) * .5 + Math.sin(t * 14.7 + 1) * .3 + Math.sin(t * 23.3) * .2);
    camera.rotateZ(amount * (lean.x * (P.aim ? .35 : 1) + rock.x * .06 + Math.sin(P.bob) * .008 * sway + q * .05));
    camera.position.y += amount * (Math.max(-.32, Math.min(.12, dip.x)) + quake * Math.sin(t * 19) * .025); camera.position.x += amount * quake * Math.sin(t * 13.3) * .03;
    ctx.wobbleNow = { roll: lean.x, dip: dip.x, quake };
  });
  let airY = 0;
  // ---------------------------------------------------------------- the body on SHAKE IT UP
  const UNDER = { plaster: 'step-dirt', stone: 'step-stone', wood: 'step-wood', metal: 'step-metal', glass: 'step-stone' };
  ctx.stepKey = f => { if (!on() || !f.foot) return null; return f.foot.wet > .06 ? 'step-water' : f.foot.on === 11 ? 'step-dirt' : UNDER[NAMES[f.foot.on - 1]] || 'step-stone'; };
  ctx.ownLegs = () => on() && !lite && game.phase !== 'menu' && game.phase !== 'over';
  let foot = 1, tired = 0, breathAt = 0, lastStep = 0, wetFor = 0;
  ctx.footfall = e => {   // the player's own feet, from the shared movement's events
    if (!on() || !e.kind?.startsWith('footstep:')) return false; const f = game.me, s = f?.foot; if (!s) return false; const key = ctx.stepKey(f), kind = e.kind.slice(9), v = e.args[1] ?? 1, t = performance.now() / 1000;
    if (kind === 'step') {
      if (t - lastStep < .16) return true; lastStep = t; foot = -foot; const hard = Math.min(1, .35 + v * .085), limp = f.health < 35 && foot > 0 ? 1.9 : 1;
      ctx.snd(key, undefined, 0, 0, Math.min(.8, (.2 + hard * .34) * (f.crouch > .5 ? .4 : 1) * limp), .93 + R() * .13); if (wetFor > 0 && s.wet < .06) ctx.snd('step-water', undefined, 0, 0, .1, 1.3);
      if (s.on === 11 || R() < .12) ctx.snd('step-dirt', undefined, 0, 0, .12, 1.2);
      dip.v -= (.1 + hard * .2 + Math.max(0, s.climb) * .16) * limp; rock.v += foot * (.12 + hard * .2) * limp;
      if (s.wet > .06) { ctx.arena.shake?.splash(f.x, f.z, .3); ctx.fx?.sparks(f.x, f.y + s.wet, f.z, 0, .8, 0, lite ? 2 : 6, 0xbfd6da, 2.2, 7, 1); } else if (sp2(f) > 5) ctx.fx?.smoke(f.x, f.y + .06, f.z, 0, .15, 0, .16, .5, .5, .1, 0xb7a993);
    } else if (kind === 'land') { const h = s.fell || 0; ctx.snd(key, undefined, 0, 0, .7, .85); if (h > 1.1) ctx.snd('land-hard', undefined, 0, 0, Math.min(1, .3 + h * .14), .9); ctx.snd('cloth-move', undefined, 0, 0, .3, 1); if (h > 3.5) ctx.snd('breath-heavy', undefined, 0, 0, .3, 1.1); }
    else if (kind === 'slide') ctx.snd(s.wet > .06 ? 'water-splash' : 'slide', undefined, 0, 0, .5, 1); else return false;
    return true;
  };
  const sp2 = f => Math.hypot(f.vx || 0, f.vz || 0);
  function body(f, sp, up, dt, now, amount) {
    const s = f.foot; if (!s) return; const t = now / 1000; wetFor = s.wet > .06 ? 5 : Math.max(0, wetFor - dt);
    tired += ((sp > 5.6 ? 1 : 0) - tired) * dt * (sp > 5.6 ? .16 : .22);
    if ((tired > .55 || f.health < 30) && t > breathAt && sp < 5.6) { breathAt = t + 2.6 + R(); ctx.snd('breath-heavy', undefined, 0, 0, .1 + tired * .22, .95 + R() * .1); }
    // Standing still is never quite still: the chest rises, more after a run; knees fold under a long fall; a stair is climbed.
    const calm = Math.max(0, 1 - sp / 3), b = Math.sin(t * (1.5 + tired * 2.2));
    camera.position.y += amount * (b * (.004 + tired * .012) * (.35 + .65 * calm) * (P.aim ? .4 : 1) - .3 * s.heavy * s.heavy - (up ? 0 : Math.max(0, s.climb) * .03)); camera.rotateZ(amount * Math.sin(t * .7) * .0035 * calm);
  }
  hooks.on('splash', (f, x, y, z, hard) => {
    if (!on()) return; const top = y + ctx.game.wet(x, y, z); ctx.arena.shake?.splash(x, z, .5 + hard * .6); if (!near(x, y, z, 30)) return; ctx.snd('water-splash', x, y, z, .3 + hard * .6, 1.05 - hard * .15);
    ctx.fx?.sparks(x, top, z, 0, 1.4, 0, Math.round((lite ? 8 : 26) * (.4 + hard)), 0xcfe2e6, 4, 9, 1.4, 1.2); ctx.fx?.smoke(x, top + .1, z, 0, .7, 0, .4, 1.1, .5, .22, 0xdfeaec); if (f === game.me) { dip.v -= .3 * hard; }
  });
  hooks.on('leak', (p, x, z) => { if (!on()) return; ctx.snd('water-splash', x, p.y, z, .9, .7); if (near(x, p.y, z, 12)) ctx.announce?.('THE POOL IS COMING THROUGH'); });
  // The menu says what this map's rules are.
  const lede = document.querySelector('#menu .lede'), usual = lede?.innerHTML, tell = () => { if (lede) lede.innerHTML = on() ? 'Sixteen people, four storeys, <b>everybody against everybody.</b> No shields, and everything breaks: shoot out the floor and drop through it. Fall and you are back in seconds. First to twenty.' : usual; };

  // ---------------------------------------------------------------- the building: chunks that fly, bounce and lie a while
  const COUNT = lite ? 90 : 360, geo = new THREE.BoxGeometry(1, 1, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), h = Math.abs(Math.sin(a * 12.9 + b * 78.2 + c * 37.7) * 43758.5) % 1; p.setXYZ(i, a * (.7 + h * .6), b * (.7 + (h * 7 % 1) * .6), c * (.7 + (h * 13 % 1) * .6)); } geo.computeVertexNormals();
  const bits = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .9 }), COUNT); bits.frustumCulled = false; bits.castShadow = !lite; bits.receiveShadow = true; bits.name = 'chunks'; bits.visible = false;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), A = new THREE.Vector3(), B = new THREE.Vector3(), col = new THREE.Color(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  const C = Array.from({ length: COUNT }, (_, i) => { bits.setMatrixAt(i, none); bits.setColorAt(i, col.setHex(0xffffff)); return { t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, w: 0, s: .1, flat: 1, rest: false }; }); let at = 0, flying = 0; scene.add(bits);
  function chunk(x, y, z, hex, s, vx, vy, vz) { const i = at++ % COUNT, c = C[i]; Object.assign(c, { t: 4 + R() * 3, x, y, z, vx, vy, vz, a: R() * 6, b: R() * 6, w: (R() - .5) * 16, s, flat: .4 + R() * .6, rest: false }); bits.setColorAt(i, col.setHex(hex).multiplyScalar(.75 + R() * .4)); bits.instanceColor.needsUpdate = true; flying = COUNT; }
  function stepChunks(dt) {
    if (!flying) return; let live = 0; const W = ctx.L.world; dt = Math.min(dt, .04); if (!W) { flying = 0; return; }
    for (let i = 0; i < COUNT; i++) { const c = C[i]; if (c.t <= 0) continue; c.t -= dt; if (c.t <= 0) { bits.setMatrixAt(i, none); live++; continue; } live++;
      if (!c.rest) { c.vy -= 15 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.w * dt; c.b += c.w * .6 * dt; const fl = W.floorAt(c.x, c.z, c.y + .25) + c.s * .3; if (c.y < fl) { c.y = fl; if (c.vy > -1.6) { c.rest = true; } c.vy *= -.32; c.vx *= .55; c.vz *= .55; c.w *= .5; } }
      else if ((i + (game.timeIn * 60 | 0)) % 20 === 0 && W.floorAt(c.x, c.z, c.y + .1) < c.y - .3) c.rest = false;
      const s = c.s * Math.min(1, c.t * 2); bits.setMatrixAt(i, M4.compose(A.set(c.x, c.y, c.z), Q.setFromEuler(E.set(c.a, c.b, c.a * .7)), B.set(s, s * c.flat, s))); }
    bits.instanceMatrix.needsUpdate = true; if (!live) flying = 0;
  }
  const HEX = { plaster: 0xcdbb9d, wood: 0xa06a3e, stone: 0xa79a88, metal: 0x9a9ca4, glass: 0xcff4f6 }, SOUND = { plaster: 'rock-crumble', stone: 'rock-crumble', wood: 'wood-break', metal: 'metal-clang', glass: 'glass-break' }, heard = {};
  const say = (key, x, y, z, gain, every = .09, pitch = 1) => { const t = performance.now() / 1000; if (t - (heard[key] || -9) < every) return; heard[key] = t; ctx.snd(key, x, y, z, gain, pitch * (.92 + R() * .16)); };
  const NAMES = ['plaster', 'stone', 'plaster', 'wood', 'stone', 'stone', 'plaster', 'wood', 'wood', 'metal', 'glass', 'stone', 'wood', 'wood', 'stone', 'wood', 'plaster', 'stone', 'stone'];   // as shake-world.js HIT
  hooks.on('broke', list => {
    const W = ctx.L.world; if (!W) return; const n = list.length / 2, stride = Math.max(1, Math.floor(n / (lite ? 8 : 26))); ctx.impacts?.heal?.(W);
    for (let a = 0; a < n; a += stride) {
      const id = list[a * 2], m = NAMES[list[a * 2 + 1]] || 'stone', c = (id / W.NY) | 0, x = -27 + (c % W.NX + .5) * .5, z = -17 + ((c / W.NX | 0) + .5) * .5, y = (id % W.NY + .5) * .25; if (!near(x, y, z, 32)) continue;
      const each = n < 6 ? 5 : 2; for (let q = 0; q < each; q++) chunk(x + (R() - .5) * .4, y + (R() - .5) * .2, z + (R() - .5) * .4, HEX[m], .07 + R() * (n < 6 ? .12 : .2), (R() - .5) * 4.5, R() * 3 - .4, (R() - .5) * 4.5);
      if (a % (stride * 2) === 0) ctx.fx?.smoke(x, y, z, (R() - .5) * 1.2, .2, (R() - .5) * 1.2, .7, 1.8, .8, .34, HEX[m]); if (m === 'metal') ctx.fx?.sparks(x, y, z, 0, 1, 0, 6, 0xffc46a, 6, 5); if (m === 'glass') ctx.fx?.shards(x, y, z, 0, .4, 0, 8);
      if (a < stride * 3) say(SOUND[m], x, y, z, n > 12 ? .9 : .55);
    }
  });
  hooks.on('falling', g => { ctx.arena.shake?.falling(g); ctx.impacts?.heal?.(ctx.L.world); if (near(g.x, g.y, g.z, 40)) { say(g.size > 60 ? 'building-collapse' : 'rock-crumble', g.x, g.y, g.z, Math.min(1.2, .5 + g.size / 200), .25); dustRing(g, .5); } });
  hooks.on('landed', g => { ctx.arena.shake?.landed(g); const y = g.y0 - g.drop, d = Math.hypot(g.x - camera.position.x, y - camera.position.y, g.z - camera.position.z); if (d > 40) return; const w = Math.min(1, g.size / 120);
    P.shake = Math.max(P.shake, w * Math.max(0, 1 - d / 22) * 1.1); if (d < 14) { rock.v += (R() - .5) * 3 * w; dip.v -= w * .8; } say('explosion', g.x, y, g.z, .25 + w * .6, .2, .6); dustRing(g, 1.2, y); });
  function dustRing(g, size, y) { const cols = [...g.cols.keys()], W = ctx.L.world, n = Math.min(lite ? 6 : 22, cols.length); for (let q = 0; q < n; q++) { const c = cols[(q * cols.length / n) | 0], s = g.cols.get(c), x = -27 + (c % W.NX + .5) * .5, z = -17 + ((c / W.NX | 0) + .5) * .5, yy = y === undefined ? s.low * .25 : s.low * .25 - g.drop; ctx.fx?.smoke(x, yy + .2, z, (x - g.x) * .7 + (R() - .5), .5, (z - g.z) * .7 + (R() - .5), size, 2.6, .8, .4, 0xb8a58c); if (q % 2 === 0) chunk(x, yy + .3, z, 0xa79a88, .1 + R() * .2, (x - g.x) * 1.2 + (R() - .5) * 3, 2 + R() * 2, (z - g.z) * 1.2 + (R() - .5) * 3); } }
  hooks.on('slam', (f, x, y, z, hit) => {
    const me = f === game.me; ctx.snd('whoosh-axe', f.x, f.y + 1.3, f.z, .8, .8); if (!hit) return; ctx.snd('door-smash', x, y, z, 1, .8); say('metal-clang', x, y, z, .7);
    ctx.fx?.sparks(x, y, z, 0, .7, 0, lite ? 12 : 34, 0xffb450, 9, 6); ctx.fx?.light(x, y, z, 5, 0xffa040, 1.6, .16); for (let q = 0; q < 6; q++) ctx.fx?.smoke(x, y, z, (R() - .5) * 3, R(), (R() - .5) * 3, .8, 1.6, .8, .4, 0xb8a58c);
    if (me) { P.shake = Math.max(P.shake, .7); dip.v -= .9; rock.v += 1.6; }
  });
  hooks.on('spring', (f, s) => { ctx.snd('jump', s.x, s.y + 1, s.z, 1, .7); ctx.tone(f === game.me ? 260 : 200, .3, 'triangle', f === game.me ? .12 : .02, 2.6); ctx.fx?.sparks(s.x, s.y + .3, s.z, 0, 2.4, 0, lite ? 6 : 14, 0xffc26a, 4, 5); });

  // ---------------------------------------------------------------- the meter, the storey, the calls
  const hud = document.createElement('div'); hud.id = 'shake'; hud.innerHTML = '<span id="shake-storey"></span><div class="track"><i></i></div><b>SHAKE</b>'; ($('hud') || document.body).append(hud);
  const fill = hud.querySelector('i'), storey = hud.querySelector('span'), word = hud.querySelector('b'); let was = null, floorWas = -1;
  hooks.on('frame', (dt, now) => {
    const here = on(); if (here !== was) { was = here; tell(); document.body.classList.toggle('map-shake', here); const th = $('thrust'); if (th) { th.textContent = here ? 'DODGE' : 'THRUST'; th.title = here ? 'Dodge (Q)' : 'Thrust (Q)'; } const tb = document.querySelector('.tb.thrust'); if (tb && tb.childElementCount === 0) tb.textContent = here ? 'DODGE' : 'BOOST'; bits.visible = here; if (here) for (const k of ['rock-crumble', 'building-collapse', 'wood-break', 'metal-clang', 'glass-break', 'door-smash', 'thunder', 'alarm', 'step-water', 'step-metal', 'step-dirt', 'step-wood', 'step-stone', 'water-splash', 'land-hard', 'breath-heavy', 'cloth-move', 'slide']) ctx.snd(k, 0, -500, 0, 0); if (!here) { for (let i = 0; i < COUNT; i++) { C[i].t = 0; bits.setMatrixAt(i, none); } bits.instanceMatrix.needsUpdate = true; flying = 0; } }
    if (!here) return; ctx.arena.shake?.update(dt, now); stepChunks(dt);
    const SH = game.shake; if (!SH || game.phase === 'menu') return; const k = SH.phase === 'calm' ? Math.min(1, SH.v / SH.need) : 1;
    ctx.put(fill, 'transform', `scaleX(${k.toFixed(2)})`); ctx.put(hud, 'class', SH.phase === 'calm' ? k > .8 ? 'close' : '' : SH.phase); ctx.put(word, 'text', SH.phase === 'warn' ? 'HOLD ON' : SH.phase === 'quake' ? 'QUAKE' : 'SHAKE');
    const f = game.me, fl = f?.alive ? Math.max(0, Math.min(ctx.L.storeys.length - 1, Math.floor((f.y + 1) / 6))) : floorWas; if (fl !== floorWas && fl >= 0) { floorWas = fl; ctx.put(storey, 'text', `${fl + 1} · ${ctx.L.storeys[fl].name}`); }
  });
  hooks.on('shake', kind => {
    if (kind === 'warn') { ctx.announce('THE BUILDING IS GOING TO SHAKE'); ctx.snd('alarm', undefined, 0, 0, .5); ctx.tone(70, 2, 'sawtooth', .07, .6); P.shake = Math.max(P.shake, .3); }
    else if (kind === 'quake') { ctx.announce('QUAKE'); ctx.snd('thunder', undefined, 0, 0, 1); ctx.snd('building-collapse', undefined, 0, 0, .8); P.shake = Math.max(P.shake, 1); }
    else ctx.announce('IT HELD. THIS TIME');
  });
  hooks.on('rebuilt', () => { for (let i = 0; i < COUNT; i++) if (C[i].t > 0) C[i].t = .01; flying = COUNT; ctx.impacts?.clear?.(); });
  hooks.on('prewarm', () => { bits.visible = on(); if (on()) { bits.setMatrixAt(0, M4.makeTranslation(0, -400, 0)); bits.instanceMatrix.needsUpdate = true; } });
}
