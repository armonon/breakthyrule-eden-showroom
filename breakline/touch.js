// BREAKLINE on a phone: a floating stick on the left, a look area on the right, round buttons under the right thumb,
// optional auto-fire. Shown on touch-only devices (or with ?touch=1).
export const TOUCH_LAYOUT = [
  ['Left thumb', 'Move; push past the ring to sprint'], ['Right side', 'Drag to look; FIRE can be dragged too'],
  ['AIM', 'Tap to aim, tap again to stop'], ['JUMP · CROUCH', 'Clamber; slide; in the air, slam'],
  ['NADE · SMOKE', 'Frag and smoke grenades'], ['LEAN ◂ ▸ · HOLD (realistic)', 'Tap to lean round a corner, tap again to straighten; hold your breath while aimed'], ['HIT · BOOST', 'Melee, thrust'], ['USE · SWAP · LOAD', 'Flag and pickups, weapon, reload'],
];
// The letter each action has on a controller (pad.js); drawn by /pad-buttons.css.
const XB = { fire: 'RT', aim: 'LT', jump: 'A', crouch: 'B', nade: 'RB', smoke: 'pad" data-dir="up', leanl: 'pad" data-dir="left', leanr: 'pad" data-dir="right', breath: 'LB', melee: 'R3', swap: 'Y', use: 'X', reload: 'X', thrust: 'LB', scores: 'back', pause: 'start' };
const BUTTONS = [['fire', 'FIRE'], ['aim', 'AIM'], ['jump', 'JUMP'], ['crouch', 'CROUCH'], ['nade', 'NADE'], ['smoke', 'SMOKE'], ['melee', 'HIT'], ['swap', 'SWAP'], ['use', 'USE'], ['reload', 'LOAD'], ['thrust', 'BOOST'], ['leanl', 'LEAN'], ['leanr', 'LEAN'], ['breath', 'HOLD'], ['scores', 'SCORES'], ['pause', 'II']];

export function installTouch(ctx) {
  const { game, P, hooks, settings, $, WEAPONS } = ctx;
  const feel = ctx.feel;
  const coarse = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
  if (!coarse && !/[?&]touch=1/.test(location.search)) return;
  feel.touch = true; feel.input = 'touch';
  document.body.classList.add('touch');
  // Both ways up are laid out (breakline.css); sideways only shows more of the street.
  if (!$('play').disabled) { const note = () => { $('menu-note').textContent = innerHeight > innerWidth ? 'Play it upright, or turn your phone sideways to see more.' : ''; }; addEventListener('resize', note); note(); }

  const el = document.createElement('div'); el.id = 'bl-touch';
  el.innerHTML = `<div class="tz move"></div><div class="tz look"></div><div class="tstick"><i></i></div>` + BUTTONS.map(([id, label]) => `<button type="button" class="tb ${id}" data-xb="${XB[id]}" aria-label="${label}">${label}</button>`).join('');
  document.body.append(el);
  const ring = el.querySelector('.tstick'), nub = ring.firstChild;
  const live = () => !ctx.paused() && game.phase !== 'menu' && game.phase !== 'over';
  const releases = new Set();

  // Every finger owns one control until it lifts.
  function pointer(node, { down, move, up }) {
    let id = null, x = 0, y = 0;
    const end = () => { if (id === null) return; id = null; releases.delete(end); node.classList.remove('on'); up?.(); };
    node.addEventListener('pointerdown', e => {
      if (id !== null || !live()) return; e.preventDefault(); feel.input = 'touch';
      id = e.pointerId; x = e.clientX; y = e.clientY; releases.add(end); node.classList.add('on');
      try { node.setPointerCapture(id); } catch { }
      down?.(e);
    });
    node.addEventListener('pointermove', e => { if (e.pointerId !== id) return; e.preventDefault(); move?.(e.clientX - x, e.clientY - y, e); x = e.clientX; y = e.clientY; });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(t, e => { if (e.pointerId === id) end(); });
  }
  const look = (dx, dy) => {
    const k = .0048 * settings.sens * feel.lookScale() * feel.slow() / Math.max(1, P.zoom * .8);
    P.look.yaw -= dx * k; P.look.pitch = Math.max(-1.3, Math.min(1.3, P.look.pitch - dy * k * feel.pitchSign()));
  };

  // Stick.
  const held = new Set(); let ox = 0, oy = 0, pushing = 0;
  const keys = (x, y, sprint) => {
    const m = Math.hypot(x, y), walk = m > .35 && m < .68 && ctx.rules().sim;   // realistic: a short push walks quietly
    const want = [x < -.35 && 'a', x > .35 && 'd', y < -.35 && 'w', y > .35 && 's', sprint && y < -.5 && 'shift', walk && 'z'].filter(Boolean);
    for (const k of held) if (!want.includes(k)) { P.keys.delete(k); held.delete(k); }
    for (const k of want) { P.keys.add(k); held.add(k); }
  };
  pointer(el.querySelector('.tz.move'), {
    down: e => { ox = e.clientX; oy = e.clientY; ring.style.left = ox + 'px'; ring.style.top = oy + 'px'; ring.classList.add('show'); },
    move: (dx, dy, e) => {
      const r = 48; let x = (e.clientX - ox) / r, y = (e.clientY - oy) / r; const m = Math.hypot(x, y); pushing = Math.min(1, m);
      const sprint = m > 1.35; ring.classList.toggle('run', sprint); if (m > 1) { x /= m; y /= m; }
      nub.style.transform = `translate(${x * r}px,${y * r}px)`; keys(x, y, sprint);
    },
    up: () => { pushing = 0; keys(0, 0, false); nub.style.transform = ''; ring.classList.remove('show', 'run'); },
  });
  let lookAt = 0;
  pointer(el.querySelector('.tz.look'), { down: () => { if (!game.me.alive) P.spectate++; lookAt = performance.now(); }, move: (dx, dy) => { look(dx, dy); lookAt = performance.now(); } });

  // Buttons.
  let manual = false, auto = false;
  const btn = (id, handlers) => pointer(el.querySelector('.tb.' + id), handlers);
  btn('fire', { down: () => { manual = true; P.fireHeld = true; P.firePressed = true; }, move: look, up: () => { manual = false; P.fireHeld = false; } });
  btn('aim', { down: () => { P.aim = !P.aim; }, move: look });
  btn('jump', { down: () => { P.edges |= 1; P.keys.add(' '); }, move: look, up: () => P.keys.delete(' ') });
  btn('crouch', { down: () => { P.edges |= 2; P.keys.add('c'); }, up: () => P.keys.delete('c') });
  btn('nade', { down: () => { P.fragPressed = true; } });
  btn('smoke', { down: () => { P.smokePressed = true; } });
  btn('melee', { down: () => { P.meleePressed = true; }, move: look });
  btn('swap', { down: () => { if (!game.me.flag) ctx.swap(1 - game.me.slot); } });
  btn('use', { down: () => { P.interactHeld = 1; }, up: () => { P.interactHeld = 0; } });
  btn('reload', { down: () => { P.reloadPressed = true; } });
  btn('thrust', { down: () => { P.thrustPressed = true; } });
  // Realistic rules. Leaning is a tap that stays (both thumbs are busy): the same side again straightens, the other side
  // swaps over. HOLD steadies the sights while it is pressed, only aimed and on a gun made for it (elsewhere the sprint
  // key would drop the aim). A stick pushed only part of the way walks quietly.
  let lean = '';
  const leanTo = side => { lean = lean === side ? '' : side; P.keys.delete('q'); P.keys.delete('e'); if (lean) P.keys.add(lean);
    el.querySelector('.tb.leanl').classList.toggle('lit', lean === 'q'); el.querySelector('.tb.leanr').classList.toggle('lit', lean === 'e'); };
  btn('leanl', { down: () => leanTo('q') }); btn('leanr', { down: () => leanTo('e') });
  let breathing = false;
  btn('breath', { down: () => { const w = game.me.weapons[game.me.slot]; if (P.aim && w && WEAPONS[w.kind].breath) { breathing = true; P.keys.add('shift'); } }, move: look,
    up: () => { if (breathing) { breathing = false; if (!held.has('shift')) P.keys.delete('shift'); } } });
  btn('scores', { down: () => P.keys.add('tab'), up: () => P.keys.delete('tab') });
  btn('pause', { down: () => { for (const r of [...releases]) r(); ctx.pause(true); } });

  // Assist and auto-fire, once a tick.
  hooks.on('tick', dt => {
    if (feel.input !== 'touch') return;
    feel.pull(dt, pushing > .2 || P.fireHeld || performance.now() - lookAt < 150);
    if (manual) return;
    const me = game.me, w = me.weapons[me.slot];
    let on = false;
    if (settings.autoFire && me.alive && w && !me.flag && game.phase === 'live' && !me.launch) {
      const W = WEAPONS[w.kind], [dx, dy, dz] = ctx.dirOf(me), reach = W.pellets ? 8 : w.kind === 'halflight' && !P.aim ? 0 : W.falloff * 1.6;
      const hit = ctx.trace(me, dx, dy, dz, reach, .02).best;
      on = !!hit && hit.t <= reach && ctx.sight(...ctx.eyeOf(me), hit.o.x, hit.o.y + 1.1, hit.o.z);
    }
    if (on) { P.fireHeld = true; P.firePressed = true; } else if (auto) P.fireHeld = false;
    auto = on;
  });
  let shown = null;
  hooks.on('frame', () => {
    const on = live(); if (on !== shown) { shown = on; el.hidden = !on; if (!on) for (const r of [...releases]) r(); }
    el.querySelector('.tb.aim').classList.toggle('lit', P.aim);
    if (lean && (!on || !game.me.alive || !ctx.rules().sim)) leanTo(lean);   // out of the round or the rules: stand straight
  });
}
