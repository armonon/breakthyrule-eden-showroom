// BREAKLINE controller: the full layout, a curved stick with a round dead zone, aim assist (also used by touch),
// rumble, and getting round the menus without a mouse.
// Layout: left stick move, right stick look, RT fire, LT aim, A jump, B crouch/slide/slam, X reload/use, Y switch,
// LB thrust, RB grenade, R3 melee, L3 sprint, d-pad left/right weapon 1/2, d-pad up smoke, View scores, Menu pause.
// Under the realistic rules: d-pad left/right lean while held, LB holds your breath while aimed, and a stick pushed
// only part of the way walks quietly (Y still switches weapon).
export const PAD_LAYOUT = [
  ['Left stick · L3', 'Move · sprint'], ['Right stick', 'Look'], ['RT · LT', 'Fire · aim'], ['A', 'Jump, clamber'],
  ['B', 'Crouch, slide; in the air, slam'], ['X', 'Reload; take or drop'], ['Y · d-pad ◂ ▸', 'Switch weapon'],
  ['LB · RB', 'Thrust (arcade), hold breath aimed (realistic) · grenade'], ['D-pad ◂ ▸ (realistic)', 'Lean left · right, held'], ['D-pad ▴ · ▾', 'Smoke grenade · rocket (one every 30 s)'], ['R3', 'Melee'], ['View · Menu', 'Scores · pause'],
];
// How much the assist helps with each weapon, and how far out it reaches.
const HELP = { warden: [.8, 34], stinger: [1, 24], lancer: [.8, 40], breach: [.9, 14], halflight: [.35, 60], hornet: [1, 18], vesper: [.95, 30], quill: [.75, 40], maul: [.75, 32], sentry: [.6, 50], drifter: [.55, 48], cleaver: [.9, 11] };

export function installPad(ctx) {
  const { game, P, hooks, settings, $, WEAPONS } = ctx;
  const feel = ctx.feel;

  // ---------------------------------------------------------------- aim assist
  // Slows the look over an enemy and leans gently towards it. Only with a clear line (walls and smoke block it),
  // only for a stick or a thumb, never for a mouse.
  const assist = { target: null, yaw: 0, pitch: 0, angle: 9, cone: 0, k: 0 };
  function findTarget() {
    assist.target = null; assist.angle = 9;
    const me = game.me; if (feel.input === 'mouse' || !settings.aimAssist || !me.alive || game.phase !== 'live' || me.flag) return assist;
    const w = me.weapons[me.slot]; if (!w) return assist;
    const [k, range] = HELP[WEAPONS[w.kind]?.like || w.kind] || [.8, 30], [ex, ey, ez] = ctx.eyeOf(me), [fx, fy, fz] = ctx.dirOf(me);
    for (const o of game.fighters) {
      if (!o.alive || o.team === me.team) continue;
      const tx = o.x - ex, ty = o.y + (o.crouch > .5 ? .85 : 1.2) - ey, tz = o.z - ez, d = Math.hypot(tx, ty, tz);
      if (d > range || d < .3) continue;
      const angle = Math.acos(Math.max(-1, Math.min(1, (tx * fx + ty * fy + tz * fz) / d))), cone = Math.atan2(.75, d) + .025;
      if (angle > cone || angle >= assist.angle || !ctx.sight(ex, ey, ez, o.x, ey + ty, o.z)) continue;
      assist.target = o; assist.angle = angle; assist.cone = cone; assist.k = k;
      assist.yaw = Math.atan2(tx, tz); assist.pitch = Math.atan2(ty, Math.hypot(tx, tz));
    }
    return assist;
  }
  // Look speed multiplier over a target.
  feel.slow = () => assist.target ? 1 - .45 * assist.k : 1;
  feel.assist = () => { findTarget(); return assist; };
  // The pull: only while you are doing something (turning, moving or firing), and never faster than a slow turn.
  feel.pull = (dt, active) => {
    findTarget(); const t = assist.target; if (!t || !active) return;
    const rate = .6 * assist.k * dt * (1 - assist.angle / assist.cone * .5);
    const dy = Math.atan2(Math.sin(assist.yaw - P.look.yaw), Math.cos(assist.yaw - P.look.yaw)), dp = assist.pitch - P.look.pitch;
    P.look.yaw += Math.max(-rate, Math.min(rate, dy)); P.look.pitch += Math.max(-rate, Math.min(rate, dp)) * .6;
  };

  // ---------------------------------------------------------------- rumble
  let pad = null, rumbleAt = 0, rumbleGain = 0;
  function rumble(strong, weak, ms, confirmed = false) {
    if (!settings.rumble || feel.input !== 'pad' || !pad?.vibrationActuator) return;
    const now = performance.now(); if (!confirmed && now < rumbleAt && strong + weak <= rumbleGain) return;
    rumbleAt = now + ms; rumbleGain = strong + weak;
    pad.vibrationActuator.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch?.(() => { });
  }
  feel.rumble = rumble;
  hooks.on('fire', (f, w, W) => { if (f === game.me) rumble(Math.min(.8, W.recoil * 9), Math.min(1, .15 + W.recoil * 12), W.auto ? 50 : 90); });
  hooks.on('hit', (o, by) => { if (o === game.me) rumble(.6, .5, 140); });
  hooks.on('explode', (x, y, z) => { const k = 1 - Math.hypot(game.me.x - x, game.me.z - z) / 14; if (k > 0) rumble(k, k * .6, 260); });

  // ---------------------------------------------------------------- polling
  const prev = new Array(20).fill(false), mine = new Set();
  let full = 0, fire = false, aimed = false;
  const hold = (key, on) => { if (on) { if (!P.keys.has(key)) { P.keys.add(key); mine.add(key); } } else if (mine.delete(key)) P.keys.delete(key); };
  // Round dead zone, then a curve: fine near the middle, full speed at the edge.
  function stick(x, y, curve) {
    const m = Math.hypot(x, y), dead = settings.padDead; if (m <= dead) return [0, 0, 0];
    const k = Math.min(1, (m - dead) / (.97 - dead)), c = curve === 1 ? k : k ** curve;
    return [x / m * c, y / m * c, k];
  }
  // Menus: d-pad or stick moves the focus between buttons, A presses.
  function menuNav(down, ly) {
    const screen = [...document.querySelectorAll('.screen')].find(s => !s.hidden); if (!screen) return;
    const items = [...screen.querySelectorAll('button, select, input[type=checkbox], summary')].filter(e => e.offsetParent && !e.disabled);
    let i = items.indexOf(document.activeElement);
    const go = screen.querySelector('button.go');
    const step = down(13) || down(15) || (ly > .6 && !prev.lyDown) ? 1 : down(12) || down(14) || (ly < -.6 && !prev.lyUp) ? -1 : 0;
    if (step) { i = i < 0 ? items.indexOf(go) : (i + step + items.length) % items.length; items[i]?.focus(); }
    if (down(0)) { const e = i >= 0 ? items[i] : go; if (e?.tagName === 'SELECT') { e.selectedIndex = (e.selectedIndex + 1) % e.options.length; e.onchange?.(); } else e?.click(); }
    if (down(9)) go?.click();
  }

  feel.pad = dt => {
    const pads = navigator.getGamepads?.(); pad = null; if (pads) for (const p of pads) if (p) { pad = p; break; }
    if (!pad) { if (mine.size) { for (const k of mine) P.keys.delete(k); mine.clear(); } return; }
    const b = i => !!pad.buttons[i]?.pressed, down = i => b(i) && !prev[i];
    const rx0 = pad.axes[2] || 0, ry0 = pad.axes[3] || 0;
    const [lx, ly] = stick(pad.axes[0] || 0, pad.axes[1] || 0, 1), [rx, ry, mag] = stick(rx0, ry0, settings.padCurve);
    const rt = (pad.buttons[7]?.value || 0) > .35, lt = (pad.buttons[6]?.value || 0) > .35;
    if (lx || ly || mag || pad.buttons.some(x => x.pressed)) feel.input = 'pad';
    const inPlay = !ctx.paused() && game.phase !== 'menu' && game.phase !== 'over';
    if (!inPlay) menuNav(down, ly);
    else {
      if (down(9)) ctx.pause(true);
      hold('w', ly < -.3); hold('s', ly > .3); hold('a', lx < -.3); hold('d', lx > .3);
      const real = !!ctx.rules().sim, push = Math.hypot(lx, ly), breath = real && aimed && b(4) && !!ctx.WEAPONS[game.me.weapons[game.me.slot]?.kind]?.breath;
      hold('q', real && b(14)); hold('e', real && b(15)); hold('z', real && push > .3 && push < .62 && !breath);
      // Sprint latches from a click of the stick until the stick comes back.
      if (breath) hold('shift', true); else if (down(10)) hold('shift', true); else if (ly > -.5 || (prev[4] && !b(4))) hold('shift', false);
      if (down(0)) { if (game.me.alive) P.edges |= 1; else P.spectate++; } hold(' ', b(0));
      if (down(1)) P.edges |= 2; hold('c', b(1));
      if (down(2)) { P.reloadPressed = true; P.interactHeld = 1; } if (!b(2) && prev[2]) P.interactHeld = 0;
      if (!game.me.flag) { if (down(3)) ctx.swap(1 - game.me.slot); if (!real) { if (down(14)) ctx.swap(0); if (down(15)) ctx.swap(1); } }
      if (down(4) && !real) P.thrustPressed = true; if (down(5)) P.fragPressed = true; if (down(11)) P.meleePressed = true; if (down(12)) P.smokePressed = true; if (down(13)) P.rocketPressed = true;
      hold('tab', b(8));
      if (rt && !fire) { P.fireHeld = true; P.firePressed = true; } else if (!rt && fire) P.fireHeld = false;
      if (lt !== aimed) feel.aim(lt);
      // Look: speed grows a little when the stick is held hard over, slows over a target.
      full = mag > .95 ? Math.min(.5, full + dt) : 0;
      const zoomK = 1 / Math.max(1, P.zoom * .8);
      if (feel.input === 'pad') feel.pull(dt, mag > 0 || rt || Math.hypot(lx, ly) > .2); else assist.target = null;
      const speed = settings.padSens * zoomK * feel.lookScale() * feel.slow() * (1 + Math.max(0, full - .2));
      P.look.yaw -= rx * 3.4 * dt * speed;
      P.look.pitch = Math.max(-1.3, Math.min(1.3, P.look.pitch - ry * 2.4 * dt * speed * feel.pitchSign()));
    }
    fire = rt; aimed = lt;
    for (let i = 0; i < pad.buttons.length; i++) prev[i] = pad.buttons[i].pressed;
    prev.lyDown = ly > .6; prev.lyUp = ly < -.6;
  };
}
