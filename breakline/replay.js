// BREAKLINE death replay: the last seconds through your killer's eyes. Positions, aim and shots go into fixed rings
// (10 s at 20 Hz) while the match runs; the replay is drawn with a second set of the same figures, so the live match
// is never touched or held up. Any key, click, tap or pad button skips it.
const HZ = 20, N = HZ * 10, F = 8, K = 10;   // samples, fighters, values: x y z yaw pitch crouch alive weapon swing state
const SHOTS = 256, BLASTS = 16, WAIT = .5, BEFORE = 3.5, AFTER = .5;
import { WEAPONS } from './rules.js?v=69b3c5fe5983';
const KINDS = [...Object.keys(WEAPONS), 'flag'], FLAG = KINDS.length - 1;

export function installReplay(ctx) {
  const { game, P, hooks, settings, $, TEAM, camera, THREE, scene } = ctx;
  const times = new Float64Array(N), data = new Float32Array(N * F * K), shots = new Float64Array(SHOTS * 8), blasts = new Float64Array(BLASTS * 5);
  let head = 0, count = 0, tickN = 0, shotAt = 0, blastAt = 0;
  let ghosts = [], pending = null, play = null;

  function clear() { head = count = tickN = shotAt = blastAt = 0; shots.fill(-1e9); blasts.fill(-1e9); }
  function record() {
    if (!ghosts.length) return;
    const i = head; head = (head + 1) % N; count = Math.min(N, count + 1); times[i] = game.timeIn;
    for (let f = 0; f < game.fighters.length && f < F; f++) {
      const o = game.fighters[f], p = (i * F + f) * K, w = o.weapons[o.slot];
      data[p] = o.x; data[p + 1] = o.y; data[p + 2] = o.z; data[p + 3] = o.yaw; data[p + 4] = o.pitch; data[p + 5] = o.crouch;
      data[p + 6] = o.alive ? 1 : 0; data[p + 7] = o.flag ? FLAG : w ? KINDS.indexOf(w.kind) : -1; data[p + 8] = o.swing; data[p + 9] = o.launch || o.air ? 1 : 0;
    }
  }
  hooks.on('tick', () => { if (tickN++ % 3 === 0) record(); });
  hooks.on('shot', (f, x, y, z) => {
    const p = (shotAt++ % SHOTS) * 8, [ex, ey, ez] = ctx.eyeOf(f), [dx, dy, dz] = ctx.dirOf(f);
    shots[p] = game.timeIn; shots[p + 1] = f.id; shots[p + 2] = ex + dx * .6; shots[p + 3] = ey + dy * .6 - .16; shots[p + 4] = ez + dz * .6;
    shots[p + 5] = x; shots[p + 6] = y; shots[p + 7] = z;
  });
  hooks.on('explode', (x, y, z, info) => { const p = (blastAt++ % BLASTS) * 5; blasts[p] = game.timeIn; blasts[p + 1] = x; blasts[p + 2] = y; blasts[p + 3] = z; blasts[p + 4] = info.radius; });

  // A second figure per fighter, made (and compiled) with the match.
  hooks.on('match', () => {
    for (const g of ghosts) scene.remove(g.fig.root);
    // Free for all: back on your feet in seconds, so no replay (and no second set of sixteen bodies).
    ghosts = (ctx.rules().ffa ? [] : game.fighters.slice(0, F)).map(f => { const fig = ctx.createFigure(THREE, f.team, f); fig.root.visible = false; fig.root.position.y = -500; scene.add(fig.root); return { fig, dead: false, x: 0, z: 0 }; });
    clear(); stop();
  });
  hooks.on('prewarm', show => { for (const g of ghosts) { for (const k of KINDS) g.fig.setGun(k); g.fig.root.traverse(show); } });
  hooks.on('beforeRound', () => { stop(); pending = null; clear(); });
  hooks.on('matchEnd', () => { stop(); pending = null; });
  hooks.on('died', (o, by) => { if (ghosts.length && o === game.me && by && by !== o) pending = { at: game.timeIn, killer: by.id, name: by.name, team: by.team }; });

  // Where the buffer was at time t: [older sample, newer sample, how far between].
  const at = [0, 0, 0];
  function find(t) {
    let newer = (head - 1 + N) % N, n = 1;
    while (n < count && times[(newer - 1 + N) % N] > t) { newer = (newer - 1 + N) % N; n++; }
    const older = n < count ? (newer - 1 + N) % N : newer;
    at[0] = older; at[1] = newer; at[2] = older === newer ? 0 : Math.max(0, Math.min(1, (t - times[older]) / (times[newer] - times[older] || 1)));
    return at;
  }
  const mix = (a, b, k) => a + (b - a) * k, turnTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

  const el = document.createElement('div'); el.id = 'replay'; el.hidden = true;
  el.innerHTML = '<i class="bar top"></i><i class="bar bottom"></i><div class="who"><small>REPLAY</small><b></b><span></span></div><i class="dot"></i>';
  document.body.append(el);
  const state = { speed: 0, crouch: 0, pitch: 0, swing: 0, air: 0, strafe: 0 };

  function start() {
    const from = pending.at - BEFORE;
    play = { ...pending, t: Math.max(from, count ? times[(head - count + N) % N] : from), end: pending.at + AFTER, shot: 0, fresh: true };
    pending = null; el.hidden = false; document.body.classList.add('replaying');
    el.querySelector('b').textContent = `THROUGH ${play.name}'S EYES`; el.querySelector('b').style.color = TEAM[play.team].css;
    el.querySelector('span').textContent = ctx.feel.touch ? 'tap to skip' : 'any key to skip';
    for (const g of ghosts) { g.fig.revive(); g.dead = false; }
  }
  function stop() {
    if (!play) return; play = null; el.hidden = true; document.body.classList.remove('replaying');
    for (const g of ghosts) { g.fig.root.visible = false; g.fig.root.position.y = -500; }
  }
  ctx.feel.replaying = () => !!play;
  ctx.feel.skipReplay = () => { const was = !!play; stop(); return was; };
  ctx.feel.replayState = () => play && { t: play.t, at: play.at, killer: play.killer };
  addEventListener('keydown', e => { if (play && e.key !== 'Tab' && e.key !== 'Escape') { stop(); e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  addEventListener('pointerdown', () => stop(), true);

  let padWas = true;
  function padPressed() {
    let on = false; const pads = navigator.getGamepads?.(); if (pads) for (const p of pads) if (p) for (const b of p.buttons) on ||= b.pressed;
    const fresh = on && !padWas; padWas = on; return fresh;
  }

  hooks.on('frame', dt => {
    const skip = padPressed();
    if (pending) {
      if (!settings.replay || game.me.alive) pending = null;
      else if (game.timeIn - pending.at >= WAIT && (game.phase === 'live' || game.phase === 'end')) start();
    }
    if (!play) return;
    if (skip || game.me.alive || (game.phase !== 'live' && game.phase !== 'end')) { stop(); return; }
    const step = ctx.paused() ? 0 : dt, was = play.t;
    play.t += step; if (play.t >= play.end) { stop(); return; }
    const [a, b, k] = find(play.t);
    for (let i = 0; i < ghosts.length && i < game.fighters.length; i++) {
      const g = ghosts[i], p = (a * F + i) * K, q = (b * F + i) * K, fig = g.fig;
      game.fighters[i].fig.root.visible = false;
      const x = mix(data[p], data[q], k), y = mix(data[p + 1], data[q + 1], k), z = mix(data[p + 2], data[q + 2], k), yaw = turnTo(data[p + 3], data[q + 3], k);
      const alive = data[p + 6] > 0, gun = data[p + 7] < 0 ? undefined : KINDS[data[p + 7]];
      fig.root.position.set(x, y, z); fig.root.rotation.y = yaw; fig.root.visible = i !== play.killer; fig.setGun(gun);
      const vx = play.fresh || !step ? 0 : (x - g.x) / step, vz = play.fresh || !step ? 0 : (z - g.z) / step; g.x = x; g.z = z;
      if (!alive && !g.dead) { g.dead = true; fig.kill(1, {}); if (play.fresh) for (let n = 0; n < 12; n++) fig.update(.1); }
      else if (alive && g.dead) { g.dead = false; fig.revive(); }
      if (g.dead) fig.update(step);
      else {
        state.speed = Math.min(9, Math.hypot(vx, vz)); state.crouch = data[p + 5]; state.pitch = mix(data[p + 4], data[q + 4], k); state.swing = data[p + 8]; state.air = data[p + 9];
        state.strafe = -(vx * Math.cos(yaw) - vz * Math.sin(yaw)) / 6; fig.update(step, state);
      }
      if (i === play.killer) {
        const ey = y + (data[p + 5] > .5 ? 1.15 : 1.62), pitch = mix(data[p + 4], data[q + 4], k);
        camera.position.set(x, ey, z); camera.lookAt(x + Math.sin(yaw) * Math.cos(pitch), ey + Math.sin(pitch), z + Math.cos(yaw) * Math.cos(pitch));
        if (camera.fov !== settings.fov) { camera.fov = settings.fov; camera.updateProjectionMatrix(); }
      }
    }
    play.fresh = false;
    for (let i = 0; i < SHOTS; i++) {
      const p = i * 8; if (shots[p] > was && shots[p] <= play.t) {
        ctx.tracer(shots[p + 2], shots[p + 3], shots[p + 4], shots[p + 5], shots[p + 6], shots[p + 7], shots[p + 1] === play.killer ? 0xfff1c8 : 0x9fd8ff);
        ctx.burst(shots[p + 5], shots[p + 6], shots[p + 7], 0xffe0b0, 4, 2, .05, .2);
      }
    }
    for (let i = 0; i < BLASTS; i++) { const p = i * 5; if (blasts[p] > was && blasts[p] <= play.t) ctx.blast(blasts[p + 1], blasts[p + 2], blasts[p + 3], blasts[p + 4] * .7); }
  });
}
