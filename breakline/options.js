// BREAKLINE part: the player's own choices for what is on the screen (page only), kept with the other settings
// (breakline-settings-v1) and offered on the menu and the pause screen under "Crosshair, colours, sound":
//   - crosshair: colour, line length and thickness, centre dot, outer ring (the gap stays the gun's real cone), with a preview
//   - team colours for colour-blind players (read by main.js before anything is built in them, so a change reloads)
//   - numbers on the shield and health bars
//   - look speed in a long scope, footstep volume, tips on or off (and shown again)
// The menu's picture options (Look, Style, Style lab, Heat colours) are folded into "Picture" so the first screen is the game's.
export const PALETTES = {
  ember: { name: 'Ember / Tide', colors: [0xff8a2a, 0x2ad4ff] },
  gold: { name: 'Gold / Blue (red-green colour blind)', colors: [0xffd23a, 0x4d86ff] },
  rose: { name: 'Rose / Green (blue-yellow colour blind)', colors: [0xff5fa8, 0x3ddc84] },
};
const XH_COLORS = { white: '#ffffff', green: '#5dff7a', cyan: '#5ff2ff', yellow: '#ffe14a', magenta: '#ff6bf0' };
const DEFAULTS = { xhColor: 'white', xhLen: 10, xhThick: 2, xhDot: true, xhRing: true, palette: 'ember', vitalNums: true, scopeSens: 1, stepSound: 1, coach: true };

// Called by main.js before the map is built: the chosen team colours.
export function applyPalette(settings, TEAM) {
  const p = PALETTES[settings.palette]; if (!p || settings.palette === 'ember') return;
  p.colors.forEach((c, i) => { TEAM[i].color = c; TEAM[i].css = '#' + c.toString(16).padStart(6, '0'); });
  document.documentElement.style.setProperty('--ember', TEAM[0].css); document.documentElement.style.setProperty('--tide', TEAM[1].css);
}

export function install(ctx) {
  const { settings, saveSettings, $, P, game, hooks, WEAPONS } = ctx, feel = ctx.feel;
  for (const [k, v] of Object.entries(DEFAULTS)) if (settings[k] === undefined || typeof settings[k] !== typeof v) settings[k] = v;
  if (!XH_COLORS[settings.xhColor]) settings.xhColor = 'white';
  if (!PALETTES[settings.palette]) settings.palette = 'ember';

  // ---------------------------------------------------------------- crosshair
  const previews = [];
  function applyCrosshair() {
    for (const r of [$('reticle'), ...previews]) {
      r.style.setProperty('--xh', XH_COLORS[settings.xhColor]); r.style.setProperty('--xl', settings.xhLen + 'px'); r.style.setProperty('--xt', settings.xhThick + 'px');
      r.dataset.dot = settings.xhDot ? '1' : '0'; r.dataset.ring = settings.xhRing ? '1' : '0';
    }
  }

  // ---------------------------------------------------------------- vitals numbers
  const nums = document.createElement('div'); nums.id = 'vital-nums'; nums.innerHTML = '<b></b><i>SHIELD</i><b></b><i>HEALTH</i>'; $('vitals').append(nums);
  const [sN, , hN] = nums.children;
  hooks.on('frame', () => {
    const f = game.me; if (!f || game.phase === 'menu') return;
    ctx.put(nums, 'display', settings.vitalNums ? 'flex' : 'none'); if (!settings.vitalNums) return;
    ctx.put(sN, 'text', String(Math.ceil(Math.max(0, f.shield)))); ctx.put(hN, 'text', String(Math.ceil(Math.max(0, f.health))));
    ctx.put(sN, 'class', f.shield <= 0 ? 'out' : ''); ctx.put(hN, 'class', f.health / ctx.rules().health < .5 ? 'low' : '');
  });

  // ---------------------------------------------------------------- look speed in a long scope
  const base = feel.lookScale;
  feel.lookScale = () => { const f = game.me, W = WEAPONS[f?.weapons[f.slot]?.kind]; return P.aim && W && W.zoom >= 2.4 && !f.flag ? settings.scopeSens : base(); };

  // ---------------------------------------------------------------- the panels
  const check = (k, label) => `<label class="check"><input type="checkbox" data-opt="${k}"> ${label}</label>`;
  const range = (k, label, min, max, step) => `<label>${label}<input type="range" data-opt="${k}" min="${min}" max="${max}" step="${step}"></label>`;
  const pick = (k, label, opts) => `<label>${label}<select data-opt="${k}">${opts.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
  function panel() {
    const d = document.createElement('details'); d.className = 'keys bl-options';
    d.innerHTML = `<summary>Crosshair, colours, sound</summary><div class="opts">`
      + `<div class="xh-preview"><div class="reticle"><i class="t"></i><i class="b"></i><i class="l"></i><i class="r"></i><b></b></div></div>`
      + pick('xhColor', 'Crosshair colour', Object.keys(XH_COLORS).map(k => [k, k[0].toUpperCase() + k.slice(1)]))
      + range('xhLen', 'Crosshair size', 4, 18, 1) + range('xhThick', 'Crosshair thickness', 1, 4, 1)
      + check('xhDot', 'Centre dot') + check('xhRing', 'Outer ring')
      + pick('palette', 'Team colours', Object.entries(PALETTES).map(([k, p]) => [k, p.name]))
      + check('vitalNums', 'Numbers on shield and health')
      + range('scopeSens', 'Look speed in a long scope', .3, 2, .05) + range('stepSound', 'Footsteps of others', 0, 1.6, .1) + range('wobble', 'Body wobble', 0, 1.5, .1)
      + check('coach', 'Tips while playing') + `<button type="button" class="bl-reset" data-opt-reset>SHOW THE TIPS AGAIN</button></div>`;
    previews.push(d.querySelector('.reticle'));
    d.addEventListener('input', e => {
      const k = e.target.dataset?.opt; if (!k) return;
      settings[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'range' ? +e.target.value : e.target.value;
      saveSettings(); sync();
      if (k === 'palette') setTimeout(() => location.reload(), 0);   // colours are built into the map and the fighters
    });
    d.addEventListener('click', e => { if (e.target.closest('[data-opt-reset]')) { ctx.coach?.reset(); settings.coach = true; saveSettings(); sync(); e.target.textContent = 'TIPS WILL SHOW AGAIN'; } });
    return d;
  }
  function sync() {
    for (const e of document.querySelectorAll('[data-opt]')) { const v = settings[e.dataset.opt]; if (e.type === 'checkbox') e.checked = !!v; else e.value = v; }
    applyCrosshair();
  }
  const menu = panel(), pause = panel();
  ($('menu').querySelector('details.bl-settings') || $('menu').querySelector('p.back')).before(menu); $('resume').before(pause);

  // The picture's options move into one fold, after the game's own.
  const opts = $('menu').querySelector('.card > .opts');
  if (opts) {
    const fold = document.createElement('details'); fold.className = 'keys bl-picture'; fold.innerHTML = '<summary>Picture</summary><div class="opts"></div>';
    const into = fold.lastChild, move = [opts.querySelector('[data-set="look"]')?.closest('label'), opts.querySelector('[data-style]')?.closest('label'), opts.querySelector('[data-style-lab]'), opts.querySelector('[data-set="thermalColor"]')?.closest('label')];
    for (const e of move) if (e) into.append(e);
    if (into.children.length) menu.before(fold);
  }
  sync();
  ctx.options = { apply: sync, PALETTES };
}
