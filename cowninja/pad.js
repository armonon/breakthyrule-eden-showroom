// A game controller (the browser's standard layout). In play the buttons do what the keys do; in the menus the stick
// or the D-pad moves between the buttons, A presses, B goes back. Nothing here runs until a controller is touched.
//
//   left stick  move, ride          right stick  look
//   A  jump, hop                    B  crouch, let go, flip       X  use (E)         Y  dodge
//   LT  block                       RT  punch (hold: haymaker); riding: charge
//   RB  run, charge                 LB  hold: aim the herd, let go: send it
//   D-pad  up call the herd · left throw a stone · right camera    Menu  pause
export function createPad({ keys, playing, act, look }) {
  const DEAD = .18, was = [], mine = new Set(); let lastUse = -1e9, last = 0, stepAt = 0, locked = false;
  const curve = v => { const a = Math.abs(v); return a < DEAD ? 0 : Math.sign(v) * ((a - DEAD) / (1 - DEAD)) ** 1.7; };
  const hold = (key, on) => { if (on && !mine.has(key)) { mine.add(key); keys.add(key); } else if (!on && mine.has(key)) { mine.delete(key); keys.delete(key); } };
  const drop = () => { for (const k of [...mine]) hold(k, false); };
  function visible(el) { return !el.disabled && el.getClientRects().length > 0; }
  function menu(g, press, now) {
    const layers = [...document.querySelectorAll('.cn-menu-layer:not([hidden]), #cn-end:not([hidden])')], layer = layers[layers.length - 1]; if (!layer) return;
    const list = [...layer.querySelectorAll('button, a[href], input, select')].filter(visible); if (!list.length) return;
    const y = g.axes[1] || 0, x = g.axes[0] || 0, down = y > .5 || g.buttons[13]?.pressed, up = y < -.5 || g.buttons[12]?.pressed, side = x > .5 || g.buttons[15]?.pressed ? 1 : x < -.5 || g.buttons[14]?.pressed ? -1 : 0;
    let at = list.indexOf(document.activeElement);
    if ((down || up || side) && now > stepAt) { stepAt = now + 190;
      const el = list[at];
      if (side && el?.type === 'range') { side > 0 ? el.stepUp() : el.stepDown(); el.dispatchEvent(new Event('input', { bubbles: true })); }
      else if (side && el?.tagName === 'SELECT') { const n = el.options.length; let i = el.selectedIndex; do i = (i + side + n) % n; while (el.options[i].disabled); el.selectedIndex = i; el.dispatchEvent(new Event('input', { bubbles: true })); }
      else if (down || up) { at = at < 0 ? 0 : (at + (down ? 1 : -1) + list.length) % list.length; list[at].focus(); list[at].scrollIntoView?.({ block: 'nearest' }); } }
    if (!down && !up && !side) stepAt = 0;
    if (press(0)) (list[at] || list[0]).click();
    if (press(1)) (layer.querySelector('.cn-panel-close') || layer.querySelector('#cn-resume'))?.click();
  }
  function update(now) {
    const dt = Math.min(.05, last ? (now - last) / 1000 : .016); last = now;
    const pads = navigator.getGamepads?.() || []; let g = null; for (const p of pads) if (p?.connected && (!g || p.mapping === 'standard')) g = p;
    if (!g) { if (mine.size) drop(); return; }
    const on = i => (g.buttons[i]?.value || 0) > .4 || !!g.buttons[i]?.pressed, press = i => on(i) && !was[i], free = i => !on(i) && was[i];
    if (g.buttons.some((b, i) => on(i)) || g.axes.some(a => Math.abs(a) > .3)) lastUse = now;
    if (now - lastUse < 30000 || mine.size) {
      if (!playing()) { drop(); locked = true; if (press(9)) act.pause(); else menu(g, press, now); }
      else if (locked) { if (!g.buttons.some((b, i) => on(i))) locked = false; }   // the press that closed the menu is not also a jump
      else {
        const x = g.axes[0] || 0, y = g.axes[1] || 0; hold('w', y < -.35); hold('s', y > .35); hold('a', x < -.35); hold('d', x > .35);
        const riding = act.riding(); hold('shift', on(5) || on(10) || (riding && on(7))); hold('space', on(0));
        const rx = curve(g.axes[2] || 0), ry = curve(g.axes[3] || 0); if (rx || ry) look(rx * 1050 * dt, ry * 760 * dt);
        if (press(1)) act.crouch(); if (press(2)) act.use(); if (press(3)) act.dodge(); if (press(9)) act.pause();
        if (press(12)) act.whistle(); if (press(14)) act.stone(); if (press(15)) act.camera();
        if (press(4)) act.aim(true); if (free(4)) act.aim(false);
        if (press(7) && !riding) act.attack(true); if (free(7)) act.attack(false); if (press(6)) act.guard(true); if (free(6)) act.guard(false);
      }
    }
    for (let i = 0; i < g.buttons.length; i++) was[i] = on(i);
  }
  return { update, get active() { return last - lastUse < 12000; } };
}
