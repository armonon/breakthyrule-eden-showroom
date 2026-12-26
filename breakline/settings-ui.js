// BREAKLINE settings panels and the controls card, folded away on the menu and the pause screen. Everything is kept
// in the same store as the rest (breakline-settings-v1).
import { ACTIONS } from './feel.js?v=f62f81a2cbde';
import { PAD_LAYOUT } from './pad.js?v=f62f81a2cbde';
import { TOUCH_LAYOUT } from './touch.js?v=f62f81a2cbde';

const check = (k, label) => `<label class="check"><input type="checkbox" data-bl="${k}"> ${label}</label>`;
const pick = (k, label, opts) => `<label>${label}<select data-bl="${k}" data-mode="1">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
const range = (k, label, min, max, step) => `<label>${label}<input type="range" data-bl="${k}" min="${min}" max="${max}" step="${step}"></label>`;
const rows = list => `<dl>${list.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;

export function installSettings(ctx) {
  const { settings, saveSettings, $ } = ctx;
  const feel = ctx.feel;

  const panel = () => {
    const d = document.createElement('details'); d.className = 'keys bl-settings';
    const mouse = range('adsSens', 'Look speed while aiming', .3, 2, .05) + check('invertY', 'Invert up and down') + pick('aimToggle', 'AIM', [['hold', 'HOLD'], ['toggle', 'TOGGLE']]) + check('replay', 'Death replay') + check('announcer', 'Announcer');
    const pad = range('padSens', 'Stick look speed', .3, 2.5, .05) + range('padDead', 'Stick dead zone', .05, .35, .01) + range('padCurve', 'Stick curve', 1, 3, .1) + check('rumble', 'Rumble');
    const help = check('aimAssist', 'Aim assist (controller, touch)') + check('autoFire', 'Auto-fire (touch)');
    d.innerHTML = `<summary>Settings</summary><div class="opts">${feel.touch ? mouse + help : mouse + pad + help}</div>${feel.touch ? '' : '<h4>Keys · click one, then press the new key</h4><div class="binds"></div><button type="button" class="bl-reset">DEFAULT KEYS</button>'}`;
    return d;
  };
  const menu = panel(), pause = panel();
  $('menu').querySelector('p.back').before(menu); $('resume').before(pause);

  function sync() {
    for (const e of document.querySelectorAll('[data-bl]')) { const v = settings[e.dataset.bl]; if (e.type === 'checkbox') e.checked = !!v; else if (e.dataset.mode) e.value = v ? 'toggle' : 'hold'; else e.value = v; }
    for (const box of document.querySelectorAll('.binds')) box.innerHTML = ACTIONS.map(([id, , label]) => `<button type="button" data-key="${id}"><span>${label}</span><kbd>${feel.keyLabel(id)}</kbd></button>`).join('');
    const card = $('menu').querySelector('details.keys:not(.bl-settings)');
    if (!card) return;
    const L = feel.keyLabel, move = [['forward', 'left', 'back', 'right'].map(a => L(a)).join(' ') + ' · mouse', 'Move, look'];
    // The realistic rules (setting `move`, the default) have their own keys: the thrust and use keys lean, the melee key is use, V is melee.
    const real = [move, ['Left / right click', 'Fire, aim. The gun kicks and stays where it kicked: pull it back down'],
      [L('sprint'), 'Sprint while the stamina lasts (gun down); aimed with a scoped rifle, hold your breath'], [L('jump'), 'A short hop; vault low cover; climb a wall up to head height'], [L('crouch') + ' / CTRL · ' + L('walk'), 'Crouch · walk slowly'],
      [L('thrust') + ' · ' + L('use'), 'Lean left · lean right; at a weapon or the flag, ' + L('use') + ' picks it up'], ['V · ' + L('melee'), 'Melee (from behind, a kill) · drop the flag, or pick up'], [L('grenade'), 'Frag grenade'], [L('smoke'), 'Smoke grenade (one a life); the LANCER and HALFLIGHT scopes see heat through it'],
      [L('reload'), 'Reload: a round stays in the barrel, an empty gun takes longer'], [`${L('weapon1')} ${L('weapon2')} · wheel`, 'Switch weapon'], [L('scores'), 'Scores']];
    const keyboard = settings.move !== 'arcade' ? real : [move, ['Left / right click', 'Fire, aim (in the air, aiming hovers)'],
      [feel.keyLabel('sprint'), "Sprint (can't shoot while sprinting)"], [feel.keyLabel('jump'), 'Jump; at a ledge, clamber'], [feel.keyLabel('crouch') + ' / CTRL', 'Crouch; slide; high up, ground pound'],
      [feel.keyLabel('thrust'), 'Thrust where you push'], [feel.keyLabel('melee'), 'Melee (from behind, a kill); sprinting, shoulder charge'], [feel.keyLabel('grenade'), 'Frag grenade'], [feel.keyLabel('smoke'), 'Smoke grenade (one a life); the LANCER and HALFLIGHT scopes see heat through it'],
      [feel.keyLabel('reload') + ' · ' + feel.keyLabel('use'), 'Reload · take a weapon, take or drop the flag'], [`${feel.keyLabel('weapon1')} ${feel.keyLabel('weapon2')} · wheel`, 'Switch weapon'], [feel.keyLabel('scores'), 'Scores']];
    card.innerHTML = '<summary>Controls</summary>' + (feel.touch ? '<h4>Touch</h4>' + rows(TOUCH_LAYOUT) : '<h4>Keyboard and mouse</h4>' + rows(keyboard) + '<h4>Controller</h4>' + rows(PAD_LAYOUT));
  }

  for (const el of document.querySelectorAll('select[data-set="move"]')) el.addEventListener('change', () => setTimeout(sync, 0));   // the card of the movement chosen
  for (const d of [menu, pause]) {
    d.addEventListener('input', e => { const k = e.target.dataset?.bl; if (!k) return; settings[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.dataset.mode ? e.target.value === 'toggle' : +e.target.value; if (k === 'aimToggle') ctx.P.aim = false; saveSettings(); sync(); });
    d.addEventListener('click', e => {
      if (e.target.closest('.bl-reset')) { settings.keys = {}; saveSettings(); sync(); return; }
      const b = e.target.closest('[data-key]'); if (b) listen(b);
    });
  }
  // The next key pressed takes the action; whatever had that key gets the old one. Escape leaves it as it was.
  let waiting = null;
  function listen(button) { waiting = button.dataset.key; button.querySelector('kbd').textContent = 'PRESS…'; }
  addEventListener('keydown', e => {
    if (!waiting) return; e.preventDefault(); e.stopImmediatePropagation();
    const id = waiting, k = e.key.toLowerCase(); waiting = null;
    if (k !== 'escape' && k !== 'meta') {
      const old = feel.keyOf(id), other = ACTIONS.find(a => a[0] !== id && feel.keyOf(a[0]) === k);
      settings.keys[id] = k; if (other) settings.keys[other[0]] = old; saveSettings();
    }
    sync();
  }, true);
  sync();
}
