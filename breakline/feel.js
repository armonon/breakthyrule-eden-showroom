// BREAKLINE part: game feel and the full rules. Recoil and spread, forgiving input and rebindable keys, what a hit
// looks and sounds like, side swaps, the match's story for the end screen. The controller (pad.js), touch (touch.js),
// death replay (replay.js), announcer (voice.js) and settings panels (settings-ui.js) sit beside it.
// Connected through hooks.js; see docs/breakline/README.md for the connection points and who owns which file.
import { installPad } from './pad.js?v=a92a1aa2abae';
import { installTouch } from './touch.js?v=a92a1aa2abae';
import { installReplay } from './replay.js?v=a92a1aa2abae';
import { installVoice } from './voice.js?v=a92a1aa2abae';
import { installSettings } from './settings-ui.js?v=a92a1aa2abae';
import { installStory } from './story.js?v=a92a1aa2abae';

export const DEFAULTS = {
  adsSens: 1, invertY: false, aimToggle: false, keys: {}, replay: true, announcer: true,
  padSens: 1, padDead: .15, padCurve: 2, aimAssist: true, rumble: true, autoFire: false,
};
export const ACTIONS = [
  ['forward', 'w', 'Forward'], ['back', 's', 'Back'], ['left', 'a', 'Left'], ['right', 'd', 'Right'], ['jump', ' ', 'Jump'],
  ['crouch', 'c', 'Crouch'], ['sprint', 'shift', 'Sprint · hold breath'], ['thrust', 'q', 'Lean left (arcade: thrust)'], ['melee', 'f', 'Use · take · drop (arcade: melee)'],
  ['grenade', 'g', 'Grenade'], ['smoke', 'x', 'Smoke grenade'], ['reload', 'r', 'Reload'], ['use', 'e', 'Pick up · lean right (arcade: use · take · drop)'], ['weapon1', '1', 'First weapon'],
  ['weapon2', '2', 'Second weapon'], ['swap', 'y', 'Switch weapon'], ['scores', 'tab', 'Scores'], ['walk', 'z', 'Walk slowly'],
];
const CLICK_BUFFER = .14;

export function install(ctx) {
  const { game, P, hooks, settings, $, WEAPONS } = ctx;
  for (const [k, v] of Object.entries(DEFAULTS)) if (settings[k] === undefined || typeof settings[k] !== typeof v) settings[k] = typeof v === 'object' ? { ...v } : v;

  const feel = ctx.feel = { input: 'mouse', touch: false };

  // ---------------------------------------------------------------- keys
  const keyOf = action => settings.keys[action] ?? ACTIONS.find(a => a[0] === action)[1];
  const names = { ' ': 'SPACE', shift: 'SHIFT', tab: 'TAB', control: 'CTRL', arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→' };
  feel.keyOf = keyOf;
  feel.keyLabel = action => names[keyOf(action)] || keyOf(action).toUpperCase();
  // A pressed key becomes the key main.js knows for that action; a default key that has been moved away does nothing.
  feel.mapKey = k => {
    for (const [action, def] of ACTIONS) if (keyOf(action) === k) return def;
    if (k === 'v') return ctx.rules().sim ? 'v' : 'f';            // second melee key, unless bound to something else (realistic: the melee key, as F is use there)
    return ACTIONS.some(a => a[1] === k) ? null : k;
  };

  // ---------------------------------------------------------------- aim and look
  feel.aim = down => { if (settings.aimToggle) { if (down) P.aim = !P.aim; } else P.aim = down; };
  feel.lookScale = () => P.aim ? settings.adsSens : 1;
  feel.pitchSign = () => settings.invertY ? -1 : 1;
  // The near-miss help on bullets is aim assist too: never for a mouse.
  feel.magnet = () => feel.input !== 'mouse' && settings.aimAssist;

  // A click up to 0.14 s before the gun is ready still fires, the moment it can.
  let click = 0;
  feel.takeClick = f => {
    if (P.firePressed) { P.firePressed = false; click = CLICK_BUFFER; }
    if (click <= 0) return false;
    const w = f.weapons[f.slot]; if (!w) return false;
    const W = WEAPONS[w.kind], dt = 1 / 60;
    const ready = !f.flag && !w.burstLeft && w.cool - dt <= 0 && (w.reloading <= 0 || (W.perShell && w.mag > 0)) && !(f.sprinting && !P.fireHeld);
    if (ready) { click = 0; return true; }
    click -= dt; return false;
  };

  // ---------------------------------------------------------------- recoil and spread
  // Each shot moves the aim along the weapon's own short pattern, with a little noise. What it added is remembered:
  // once you stop firing it comes back, less whatever you already pulled back yourself.
  const rec = { x: 0, y: 0, n: 0, at: -9, wait: .3, yaw: 0, pitch: 0 };
  const sync = () => { rec.yaw = P.look.yaw; rec.pitch = P.look.pitch; };
  const reset = () => { rec.x = rec.y = rec.n = 0; rec.at = -9; click = 0; sync(); };
  const lastShot = new WeakMap();
  feel.cone = (f, w) => ctx.sim.cone(f, w);   // the rule is sim.js's: the server judges every shot with the same cone
  feel.kickShot = (w, W) => {
    const t = game.timeIn; rec.wait = Math.max(.2, W.rate + .09);
    if (t - rec.at > rec.wait) rec.n = 0;
    const p = W.kick, i = rec.n < p.length ? rec.n : p.length - W.loop + (rec.n - p.length) % W.loop;
    const up = p[i][0] * (.88 + Math.random() * .24), side = p[i][1] + (Math.random() - .5) * p[i][0] * .3;
    const before = P.look.pitch; P.look.pitch = Math.min(1.3, before + up); P.look.yaw += side;
    const added = P.look.pitch - before;
    rec.y += added; rec.x += side; rec.pitch += added; rec.yaw += side; rec.n++; rec.at = t;
  };
  hooks.on('fire', (f, w, W) => {
    lastShot.set(w, f.clock);
    if (f === game.me && !ctx.rules().sim) feel.kickShot(w, W);   // the realistic rules kick the aim themselves (sim.js kick)
  });
  function recover(dt) {
    if (rec.x || rec.y) {
      const dp = P.look.pitch - rec.pitch, dy = Math.atan2(Math.sin(P.look.yaw - rec.yaw), Math.cos(P.look.yaw - rec.yaw));
      if (dp * rec.y < 0) rec.y = Math.abs(dp) >= Math.abs(rec.y) ? 0 : rec.y + dp;
      if (dy * rec.x < 0) rec.x = Math.abs(dy) >= Math.abs(rec.x) ? 0 : rec.x + dy;
      if (game.timeIn - rec.at > rec.wait) {
        const k = 1 - Math.exp(-dt * 10), sx = rec.x * k, sy = rec.y * k;
        P.look.yaw -= sx; P.look.pitch -= sy; rec.x -= sx; rec.y -= sy;
        if (Math.abs(rec.x) + Math.abs(rec.y) < 2e-4) rec.x = rec.y = 0;
      }
    }
    sync();
  }

  // ---------------------------------------------------------------- hit feedback
  // One cue a tick, the most important: kill, head, shield, flesh. Nothing here moves the aim.
  const RANK = { flesh: 1, shield: 2, head: 3, kill: 4 };
  const mark = $('hitmark'); let cue = '', cueAt = 0, shownRank = 0;
  hooks.on('hit', (o, by, info) => {
    if (by !== game.me || o === by) return;
    const kind = info.killed ? 'kill' : info.head && info.precision ? 'head' : o.shield > 0 || info.popped ? 'shield' : 'flesh';
    if (!cue || RANK[kind] > RANK[cue]) cue = kind;
    if (info.amount > 0 || info.killed) confirm(o, by, info);
  });
  function playCue() {
    if (!cue) return;
    const now = performance.now(), kind = cue; cue = '';
    if (now - cueAt < 45 && RANK[kind] <= shownRank) return;
    cueAt = now; shownRank = RANK[kind];
    mark.className = kind; void mark.offsetWidth; mark.className = kind + ' show';
    const { tone, snd } = ctx;
    if (kind === 'kill') { tone(620, .09, 'triangle', .08, .7); tone(1240, .14, 'sine', .06); tone(310, .16, 'triangle', .05); }
    else if (kind === 'head') { tone(1760, .09, 'triangle', .07); tone(2640, .12, 'sine', .04); }
    else if (kind === 'shield') { tone(2500, .035, 'sine', .045, .8); tone(3400, .025, 'sine', .02); }
    else { snd('bullet-hit-flesh', undefined, 0, 0, .22); tone(170, .06, 'triangle', .09, .6); }
  }
  // World aim and the controller stay independent of the first-person rig.
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let pending = 0, age = 1, weight = 0, lastPulse = -Infinity;
  function confirm(o, by, info) {
    if (!by || by !== game.me || o === by || (!info.killed && !(info.amount > 0))) return;
    pending = Math.max(pending, info.killed ? 4 : info.head && info.precision ? 3 : info.popped ? 2 : 1);
  }
  hooks.on('confirmedHit', confirm);
  const rig = ctx.viewRig;
  hooks.on('frame', dt => {
    const now = performance.now();
    if (pending && (pending === 4 || now - lastPulse >= 48)) {
      const kill = pending === 4;
      weight = kill ? 1.8 : pending === 3 ? 1.28 : pending === 2 ? 1.14 : 1;
      age = 0; lastPulse = now;
      if (settings.rumble) {
        if (feel.input === 'touch') {
          try { navigator.vibrate?.(kill ? [22, 26, 16] : 11); } catch {}
        } else feel.rumble?.(kill ? .67 : .16, kill ? .58 : .44, kill ? 105 : 36, true);
      }
    }
    pending = 0;
    // A short compression followed by a smaller return. Absolute offsets cannot accumulate.
    const t = age / (weight > 1.5 ? .19 : .115);
    const k = t < 1 && !reduced.matches ? Math.sin(t * 6.2831853) * (1-t) * (1-t) * weight *
      Math.min(1, Math.max(0, settings.shake ?? 1)) * (P.aim ? .32 : 1) : 0;
    rig.position.z = .013 * k;
    rig.rotation.z = -.017 * k;
    rig.rotation.x = .006 * k;
    age += Math.max(0, dt);
  });
  function clearImpact() {
    age = 1; pending = weight = 0; lastPulse = -Infinity;
    rig.position.z = rig.rotation.x = rig.rotation.z = 0;
  }
  hooks.on('back', f => { if (f === game.me) clearImpact(); });

  // ---------------------------------------------------------------- the round
  hooks.on('tick', dt => { recover(dt); playCue(); });
  hooks.on('round', () => { reset(); P.aim = false; clearImpact(); cue = ''; });

  installStory(ctx);
  installPad(ctx);
  installTouch(ctx);
  installReplay(ctx);
  installVoice(ctx);
  installSettings(ctx);
}
