// Touch controls for COWNinja. The left of the screen is the stick: it appears under your thumb wherever you put it
// down; push it a little to walk, all the way to run (that is all it takes to vault, climb and tackle). On the right
// are three big buttons for what matters now, and two small ones; they change with the moment, and each button keeps
// its place, so the thumb learns it. Dragging anywhere else looks round. Everything is written into the same key set
// the keyboard uses, so the game cannot tell the difference.
import { TUNE } from '/cowninja/config.js';

// What each button is, and which stand where. Places: 1 the big one under the thumb, 2 beside it, 3 above it, 4 and 5 small.
const BUTTONS = {
  jump: { xb: 'A', key: 'space', label: 'JUMP' }, act: { xb: 'X', tap: 'act', label: 'USE' }, crouch: { xb: 'B', tap: 'crouch', label: 'LOW' }, whistle: { xb: 'pad', dir: 'up', tap: 'whistle', label: 'CALL' }, throw: { xb: 'pad', dir: 'left', tap: 'throw', label: 'STONE' },
  attack: { xb: 'RT', hold: 'attack', label: 'HIT' }, dodge: { xb: 'Y', tap: 'dodge', label: 'DODGE' }, guard: { xb: 'LT', hold: 'guard', label: 'BLOCK' },
};
const PLACES = { calm: { jump: 1, act: 2, crouch: 3, whistle: 4, throw: 5 }, fight: { attack: 1, dodge: 2, act: 3, guard: 4, jump: 5 }, ride: { jump: 1, act: 2, dodge: 3, whistle: 4 }, air: { attack: 1, jump: 5, dodge: 2, act: 3 } };

export function createTouch({ root, keys, onAct, onWhistle, onLook, onHold, onAttack, onGuard, onThrow, onCrouch, onDodge }) {
  const coarse = matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (!coarse || !root) return { active: false };
  root.hidden = false; document.getElementById('cn-app')?.classList.add('cn-touching');
  root.innerHTML = `<div class="cn-stick" data-stick><i></i></div><div class="cn-pad">${Object.entries(BUTTONS).map(([name, b]) => `<button type="button" data-name="${name}" data-xb="${b.xb}"${b.dir ? ` data-dir="${b.dir}"` : ''}${b.key ? ` data-key="${b.key}"` : ''}${b.tap ? ` data-tap="${b.tap}"` : ''}${b.hold ? ` data-hold="${b.hold}"` : ''}>${b.label}</button>`).join('')}</div>`;
  const stick = root.querySelector('[data-stick]'), knob = stick.firstElementChild, scene = document.getElementById('scene'), R = 46;
  let stickId = null, ox = 0, oy = 0, lookId = null, lx = 0, ly = 0, running = false;
  const setStick = (dx, dy) => {
    const far = Math.hypot(dx, dy) / R, d = Math.hypot(dx, dy) || 1, k = Math.min(1.15, far), ux = dx / d, uy = dy / d; knob.style.transform = `translate(${ux * k * R}px, ${uy * k * R}px)`;
    const on = far > .28; for (const [key, down] of [['w', on && uy < -.38], ['s', on && uy > .38], ['a', on && ux < -.38], ['d', on && ux > .38]]) down ? keys.add(key) : keys.delete(key);
    running = far > (running ? .68 : .9); running ? keys.add('shift') : keys.delete('shift'); stick.classList.toggle('run', running);
  };
  const letGo = () => { stickId = null; running = false; knob.style.transform = ''; stick.classList.remove('run', 'held'); stick.style.left = stick.style.top = stick.style.bottom = ''; for (const k of ['w', 'a', 's', 'd', 'shift']) keys.delete(k); };
  const inStickLand = e => e.clientX < innerWidth * .44 && e.clientY > innerHeight * (innerWidth > innerHeight ? .3 : .45);
  function takeStick(e) {
    stickId = e.pointerId; ox = Math.max(R + 14, e.clientX); oy = Math.min(innerHeight - R - 14, e.clientY); const half = stick.offsetWidth / 2;
    stick.style.left = ox - half + 'px'; stick.style.top = oy - half + 'px'; stick.style.bottom = 'auto'; stick.classList.add('held'); setStick(e.clientX - ox, e.clientY - oy);
  }
  // The thumb wandering off drags the stick's centre along, so turning back always answers at once.
  function moveStick(e) { let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy), far = R * 1.35; if (d > far) { ox += dx * (1 - far / d); oy += dy * (1 - far / d); dx = e.clientX - ox; dy = e.clientY - oy; const half = stick.offsetWidth / 2; stick.style.left = ox - half + 'px'; stick.style.top = oy - half + 'px'; } setStick(dx, dy); }
  addEventListener('pointermove', e => { if (e.pointerId === stickId) moveStick(e); });
  for (const kind of ['pointerup', 'pointercancel']) addEventListener(kind, e => { if (e.pointerId === stickId) letGo(); });
  addEventListener('blur', () => { if (stickId !== null) letGo(); });
  stick.addEventListener('pointerdown', e => { e.preventDefault(); if (stickId === null) { stick.releasePointerCapture?.(e.pointerId); takeStick(e); } });
  const buttons = new Map();
  for (const b of root.querySelectorAll('button')) {
    const key = b.dataset.key, tap = b.dataset.tap, hold = b.dataset.hold, held = down => (hold === 'attack' ? onAttack : onGuard)?.(down); buttons.set(b.dataset.name, b);
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); if (key) keys.add(key); else if (hold) held(true); else if (tap === 'act') onAct?.(); else if (tap === 'throw') onThrow?.(); else if (tap === 'crouch') onCrouch?.(); else if (tap === 'dodge') onDodge?.(); else onWhistle?.(); });
    const up = () => { if (!b.classList.contains('on')) return; b.classList.remove('on'); if (key) keys.delete(key); else if (hold) held(false); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  }
  // Look: a drag that starts on the scene itself. A finger that comes down and rests there instead stops him dead for
  // as long as it stays, even with the stick still pushed; from then on small movements look round, and a real drag
  // (or letting go) sets him off again.
  scene.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; if (stickId === null && inStickLand(e)) { takeStick(e); return; } if (lookId !== null) return; lookId = e.pointerId; lx = e.clientX; ly = e.clientY; restX = lx; restY = ly; restAt = performance.now(); resting = true; });
  let resting = false, restAt = 0, restX = 0, restY = 0;
  const holding = () => resting && lookId !== null && performance.now() - restAt > TUNE.stop.hold * 1000;
  scene.addEventListener('pointermove', e => { if (e.pointerId !== lookId) return; if (resting && Math.hypot(e.clientX - restX, e.clientY - restY) > (holding() ? 48 : TUNE.stop.still)) resting = false; onLook?.((e.clientX - lx) * 2.2, (e.clientY - ly) * 2.2); lx = e.clientX; ly = e.clientY; });
  const endLook = e => { if (e.pointerId === lookId) { lookId = null; resting = false; } };
  scene.addEventListener('pointerup', endLook); scene.addEventListener('pointercancel', endLook);
  // Which buttons stand where now. A button that leaves while it is held is let go of first.
  let shown = '';
  function context({ mode = 'foot', fight = false, use = false, air = false, label = 'USE' }) {
    const set = mode !== 'foot' ? 'ride' : fight ? 'fight' : air ? 'air' : 'calm', key = set + use + label; if (key === shown) return; shown = key;
    for (const [name, b] of buttons) { const place = PLACES[set][name] || 0; if (!place && b.classList.contains('on')) b.dispatchEvent(new PointerEvent('pointercancel')); b.hidden = !place; if (place) b.dataset.place = place; }
    buttons.get('dodge').textContent = set === 'ride' ? 'KICK' : 'DODGE';
    const act = buttons.get('act'); act.classList.toggle('ready', use); act.classList.toggle('idle', !use); if (act.textContent !== label) act.textContent = label;
  }
  context({});
  // The button the first fight is talking about.
  const flash = name => { for (const [n, b] of buttons) b.classList.toggle('teach', n === name); stick.classList.toggle('teach', name === 'stick'); };
  return { active: true, context, flash, holding, update() { if (holding()) onHold?.(); } };
}
