// BREAKLINE part: what you can hear of the fight (page only: nothing here touches the simulation, so it sounds the
// same alone and online). Every other fighter now makes the sounds of moving: steps by stride, a slide, a landing,
// placed where they are, louder for enemies than mates, quiet when crouched and duller behind a wall. Near sounds win:
// at most a few movers are voiced at once, the nearest first. Plus the cues a round shooter needs to be read by ear:
// a shield breaking (yours, and anyone's near you), your heart when the shield is gone, the last rounds in a magazine,
// the last ten seconds.
const STRIDE = { walk: 1.25, run: 1.75, sprint: 2.15 };
const FAR = 30, VOICES = 5;

export function install(ctx) {
  const { game, hooks, snd, tone, settings } = ctx;
  if (settings.stepSound === undefined) settings.stepSound = 1;
  const state = new WeakMap(), stats = { steps: 0, lands: 0, slides: 0, pops: 0, muffled: 0, ticks: 0, last: null };
  const movers = [];
  const eye = () => ctx.camera.position;

  // Is there a wall between the listener and the sound? (the same test bullets use)
  const hidden = (x, y, z) => { const e = eye(); return !ctx.los(e.x, e.y, e.z, x, y, z); };
  function place(key, f, gain, pitch = 1, y = .1) {
    let g = gain * settings.stepSound; if (g <= 0) return;
    if (hidden(f.x, f.y + 1.2, f.z)) { g *= .5; pitch *= .9; stats.muffled++; }
    snd(key, f.x, f.y + y, f.z, g, pitch);
    stats.last = { key, who: f.name, gain: +g.toFixed(2) };
  }
  const surface = f => (f.y > .6 ? 'step-wood' : 'step-stone');   // decks and crates are timber, the street is stone

  hooks.on('match', () => { for (const k of ['step-stone', 'step-wood', 'slide', 'land-hard', 'power-down', 'heartbeat', 'glass-break']) snd(k, 0, -500, 0, 0); });
  hooks.on('round', () => { for (const f of game.fighters) state.delete(f); beat = 0; lastSec = -1; });

  hooks.on('tick', dt => {
    stats.ticks++;
    const me = game.me, e = eye(); movers.length = 0;
    if (game.phase !== 'live' && game.phase !== 'intro') return;
    for (const f of game.fighters) {
      if (f === me) continue;
      let s = state.get(f); if (!s) { s = { x: f.x, y: f.y, z: f.z, walked: 0, air: false, fell: 0, slide: 0, d: 0 }; state.set(f, s); }
      const dx = f.x - s.x, dz = f.z - s.z, moved = Math.hypot(dx, dz), dy = f.y - s.y; s.x = f.x; s.y = f.y; s.z = f.z;
      if (!f.alive || f.launch || moved > 1.5) { s.walked = 0; s.air = false; s.fell = 0; continue; }
      const d = Math.hypot(f.x - e.x, f.z - e.z); s.d = d; if (d > FAR) { s.walked = 0; continue; }
      const speed = moved / dt, air = !!f.air || dy < -.06;
      if (air) { s.air = true; if (dy < 0) s.fell -= dy; s.walked = 0; continue; }
      if (s.air) { s.air = false; if (s.fell > .7) { s.land = Math.min(1, s.fell / 3); } s.fell = 0; }
      s.speed = speed; s.walked += moved; movers.push(f);
    }
    // The nearest few are voiced; the rest keep counting their strides silently.
    if (movers.length > VOICES) movers.sort((a, b) => state.get(a).d - state.get(b).d);
    for (let i = 0; i < movers.length; i++) {
      const f = movers[i], s = state.get(f), mate = f.team === me.team, voiced = i < VOICES;
      const who = mate ? .4 : 1;
      if (s.land) { if (voiced) { place('land-hard', f, (.35 + s.land * .6) * who, 1.05); stats.lands++; } s.land = 0; s.walked = 0; continue; }
      const crouched = f.crouch > .5;
      if (crouched && s.speed > 6.5) { if (s.slide <= 0 && voiced) { place('slide', f, .7 * who); stats.slides++; } s.slide = .7; s.walked = 0; continue; }
      s.slide -= dt;
      if (s.speed < .8) { s.walked = Math.min(s.walked, .6); continue; }
      const stride = s.speed > 7.2 ? STRIDE.sprint : s.speed > 4 ? STRIDE.run : STRIDE.walk;
      if (s.walked < stride) continue; s.walked = 0;
      if (!voiced) continue;
      const loud = crouched ? .18 : Math.min(1, .35 + s.speed / 11);
      place(ctx.stepKey?.(f) || surface(f), f, loud * who * 1.15, .94 + Math.random() * .12); stats.steps++;
    }
    own(dt);
  });

  // ---------------------------------------------------------------- shields
  hooks.on('hurt', (o, by, hadShield, popped) => {
    if (!popped) return; stats.pops++;
    if (o === game.me) { snd('power-down', undefined, 0, 0, .7, 1.25); snd('glass-break', undefined, 0, 0, .35, 1.3); }
    else { place('glass-break', o, by === game.me ? .8 : .45, 1.5, 1.2); if (by === game.me) tone(1480, .16, 'triangle', .07, .5); }
  });

  // ---------------------------------------------------------------- your own state
  let beat = 0, lastSec = -1;
  function own(dt) {
    const me = game.me;
    if (game.phase !== 'live') return;
    // Heartbeat with the shield gone: faster the less health is left.
    if (me.alive && me.shield <= 0 && !ctx.rules().recharge && (ctx.rules().shield || me.health < ctx.rules().health * .4)) {
      beat -= dt; if (beat <= 0) { beat = .55 + .5 * Math.max(0, me.health / ctx.rules().health); snd('heartbeat', undefined, 0, 0, .5); tone(58, .12, 'sine', .12, .7); }
    } else beat = 0;
    // The last ten seconds tick; the last three are higher.
    const sec = Math.ceil(game.timer);
    if (sec !== lastSec && sec <= 10 && sec > 0 && !game.overtime) tone(sec <= 3 ? 1180 : 780, .07, 'square', .035);
    lastSec = sec;
  }
  // The last quarter of a magazine clicks drier with every round, so you hear the reload coming.
  hooks.on('fire', (f, w, W) => {
    if (f !== game.me || W.mag < 6) return;
    const left = w.mag, warn = Math.max(2, Math.ceil(W.mag * .25));
    if (left <= warn) tone(1500 + (warn - left) * 160, .03, 'square', .03 + .02 * (1 - left / warn));
  });

  // ---------------------------------------------------------------- grenade danger
  // A live frag that can hurt you (an enemy's, or your own) within its blast and a little more: a marker round the
  // crosshair points at it with the distance, and a beep quickens as the fuse runs down.
  const warn = document.createElement('div'); warn.id = 'nadewarn'; warn.innerHTML = '<i></i><b></b>'; ctx.$('hud').append(warn);
  const arrow = warn.firstChild, label = warn.lastChild; let beepAt = 0, danger = null;
  hooks.on('frame', () => {
    const me = game.me; let best = null, bd = 1e9;
    if (me?.alive && game.phase === 'live') for (const n of game.grenades) {
      if (n.smoke || n.t <= 0 || (n.f.team === me.team && n.f !== me)) continue;
      const p = n.m.position, d = Math.hypot(p.x - me.x, p.y - me.y - 1, p.z - me.z); if (d < bd) { bd = d; best = n; }
    }
    const R = ctx.rules().frag; danger = best && bd < R.radius + 2.5 ? best : null;
    if (!danger) { ctx.put(warn, 'class', ''); return; }
    const p = danger.m.position, a = Math.atan2(p.x - me.x, p.z - me.z) - ctx.P.look.yaw;
    ctx.put(warn, 'class', bd < R.radius ? 'show hot' : 'show');
    ctx.put(arrow, 'transform', `rotate(${(-a * 180 / Math.PI / 4 | 0) * 4}deg)`); ctx.put(label, 'text', `${Math.max(1, Math.round(bd))} m`);
    const now = performance.now(), every = 110 + 420 * Math.max(0, Math.min(1, danger.t / R.fuse));
    if (now - beepAt > every && !ctx.paused()) { beepAt = now; tone(bd < R.radius ? 1900 : 1500, .05, 'square', bd < R.radius ? .06 : .035); stats.beeps = (stats.beeps || 0) + 1; }
  });

  ctx.cues = { stats, state: f => state.get(f), danger: () => danger && { t: +danger.t.toFixed(2), at: [danger.m.position.x, danger.m.position.z] } };
}
