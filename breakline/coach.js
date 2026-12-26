// BREAKLINE part: learning the game (page only). Two things:
//   - the coach: one short prompt at the moment it matters (sprint, slide, aim, thrust, clamber, ground pound, hover, the
//     other gun, grenades, melee, the pads, the flag), with the keys of whatever is in your hands (keyboard, controller,
//     touch). A lesson is ticked off the first time you do it and never shown again (localStorage breakline-coach-v1);
//     one you ignore three times is dropped. Off in Settings (TIPS), reset there too.
//   - the practice range (menu PRACTICE RANGE): the simulation's `practice` match (sim.js): targets that come back,
//     pads that restock, no clock. T changes what the targets do, N hands you the next gun, and a small panel times
//     every kill from first hit to fall.
const KEY = 'breakline-coach-v1';
const PAD = { sprint: 'L3', crouch: 'B', jump: 'A', thrust: 'LB', melee: 'R3', grenade: 'RB', smoke: 'D-PAD UP', swap: 'Y', use: 'X', aim: 'LT' };
const TOUCH = { sprint: 'PUSH THE STICK FAR', crouch: 'CROUCH', jump: 'JUMP', thrust: 'BOOST', melee: 'HIT', grenade: 'NADE', smoke: 'SMOKE', swap: 'SWAP', use: 'USE', aim: 'AIM' };
const TARGETS = ['still', 'move', 'fight'], TARGET_NAME = { still: 'STANDING STILL', move: 'MOVING', fight: 'FIGHTING BACK' };

export function install(ctx) {
  const { game, hooks, $, P, settings, WEAPONS } = ctx, feel = ctx.feel;
  if (settings.coach === undefined) settings.coach = true;
  let seen; try { seen = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { seen = {}; }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch { } };
  const real = () => !!ctx.rules().sim;   // the realistic rules: their own lessons, and their own keys for use (the melee key) and melee (V)
  const key = a => `<kbd>${feel.input === 'pad' ? PAD[a] : feel.input === 'touch' ? TOUCH[a] : a === 'aim' ? 'RIGHT CLICK' : real() && a === 'melee' ? 'V' : feel.keyLabel(a === 'swap' ? 'weapon2' : real() && a === 'use' ? 'melee' : a)}</kbd>`;
  const me = () => game.me;
  const done = {};   // what the player did this tick or earlier (set by hooks)
  const near = (list, r) => { const f = me(); for (const o of list) if (Math.hypot(o.x - f.x, o.z - f.z) < r) return o; return null; };

  // when: may it be shown now · text · did: has the player done it
  const LESSONS = [
    { id: 'rule', when: () => game.phase === 'intro', text: () => ctx.rules().shield ? '<b>ONE LIFE A ROUND.</b> Health comes back if you stay out of fire. Nobody starts with a shield: one appears on the map, and it does not come back once it is shot away.' : '<b>ONE LIFE, NO SHIELDS, AND EVERYTHING BREAKS.</b> Shoot out a floor to drop through it. Shotguns and the DOWNBEAT hammer do it fastest.', did: () => false, once: 5 },
    { id: 'sprint', when: () => live() && moving(), text: () => real() ? `Hold ${key('sprint')} to <b>sprint</b>. It spends your stamina, and the gun takes a moment to come back up.` : `Hold ${key('sprint')} to <b>sprint</b>. You can't shoot while you run.`, did: () => live() && !!me().sprinting },
    { id: 'aim', when: () => live() && game.liveFor?.() > 6, text: () => real() ? `${key('aim')} <b>aims down the sights</b>. Stand still or crouch: the first aimed shot goes exactly where the sights are.` : `${key('aim')} <b>aims down the sights</b>: a tighter cone, slower look.`, did: () => P.aim },
    { id: 'slide', when: () => live() && !real() && me().sprinting, text: () => `${key('crouch')} at a sprint: <b>slide</b> under fire and into cover.`, did: () => me().crouch > .5 && Math.hypot(me().vx, me().vz) > 6.5 },
    { id: 'thrust', when: () => live() && !real() && moving(), text: () => ctx.rules().grounded ? `${key('thrust')} <b>dodge</b>: a quick step the way you are moving, with your feet on the ground.` : `${key('thrust')} <b>thrust</b>: a burst the way you are moving. Dodge, or close a gap.`, did: () => done.thrust },
    { id: 'clamber', when: () => live() && moving() && me().y < .5, text: () => real() ? `Sprint at low cover and you <b>vault</b> it and keep your speed; ${key('jump')} at a wall up to head height <b>climbs</b> it, gun down.` : `${key('jump')} at a crate or a ledge: you <b>clamber</b> up. High ground wins fights.`, did: () => live() && me().y > 1 && !me().air },
    { id: 'pound', when: () => live() && !real() && me().air && me().y > 2.2, text: () => `${key('crouch')} high in the air: <b>ground pound</b>. It kills what it lands on.`, did: () => done.pound },
    { id: 'hover', when: () => live() && !real() && !ctx.rules().grounded && me().air && me().y > 1.2, text: () => `${key('aim')} in the air: you <b>hover</b> for a moment and shoot down.`, did: () => P.aim && me().air },
    { id: 'recoil', when: () => live() && real() && done.fired > 3, text: () => `The gun <b>climbs</b> as you fire and stays there. Pull it back down, or fire short bursts.`, did: () => false, once: 2 },
    { id: 'lean', when: () => live() && real() && feel.input === 'mouse' && game.liveFor?.() > 10 && !moving(), text: () => `<kbd>${feel.keyLabel('thrust')}</kbd> and <kbd>${feel.keyLabel('use')}</kbd> <b>lean</b> left and right: look and shoot round a corner with little of you showing.`, did: () => Math.abs(me().lean || 0) > .5 },
    { id: 'breath', when: () => live() && real() && feel.input === 'mouse' && P.aim && !!WEAPONS[me().weapons[me().slot]?.kind]?.breath, text: () => `Aimed, hold ${key('sprint')} to <b>hold your breath</b>: the sights go still for as long as your stamina lasts.`, did: () => !!me().hold },
    { id: 'tired', when: () => live() && real() && me().stam < 20, text: () => `<b>Out of breath.</b> You run slower and the sights wander until it comes back: walk or stand a moment.`, did: () => false, once: 2 },
    { id: 'swap', when: () => live() && me().weapons.length > 1, text: () => `${key('swap')} or the wheel: your <b>${WEAPONS[me().weapons[1 - me().slot]?.kind]?.name || 'other gun'}</b>. Swapping is faster than reloading.`, did: () => done.swap },
    { id: 'pad', when: () => live() && !!near(game.pickups.filter(p => p.ready && WEAPONS[p.kind]), 7), text: () => `The guns on the <b>pads</b> are stronger than yours. Walk over one, ${key('use')} to take it.`, did: () => done.pickup },
    { id: 'melee', when: () => live() && !!near(game.fighters.filter(f => f.alive && f.team !== me().team), 4), text: () => `${key('melee')} <b>melee</b>: from behind it kills.${real() ? '' : ' At a sprint it is a shoulder charge.'}`, did: () => done.melee },
    { id: 'grenade', when: () => live() && me().frags > 0 && game.liveFor?.() > 8, text: () => `${key('grenade')} <b>grenade</b> to flush someone out of cover · ${key('smoke')} smoke to cross open ground.`, did: () => done.nade },
    { id: 'flag', when: () => live() && game.flag.live && !game.flag.carrier, text: () => `<b>The flag is live.</b> Carry it onto <b>their</b> pad and the round is yours, whoever is still standing.`, did: () => me().flag, once: 7 },
    { id: 'board', when: () => game.phase === 'end', text: () => `Hold ${feel.input === 'touch' ? '<kbd>SCORES</kbd>' : feel.input === 'pad' ? '<kbd>BACK</kbd>' : `<kbd>${feel.keyLabel('scores')}</kbd>`} for the scores and the rounds so far.`, did: () => P.keys.has('tab'), once: 4 },
  ];
  const live = () => game.phase === 'live' && me().alive && !me().launch;
  const moving = () => Math.hypot(me().vx, me().vz) > 2;

  hooks.on('kit', (f, kind) => { if (f === me() && (kind === 'thrust' || kind === 'pound' || kind === 'swap')) done[kind] = true; });
  hooks.on('melee', f => { if (f === me()) done.melee = true; });
  hooks.on('fire', f => { if (f === me()) done.fired = (done.fired || 0) + 1; });
  hooks.on('nade', f => { if (f === me()) done.nade = true; });
  hooks.on('pickup', (f, p) => { if (f === me() && WEAPONS[p.kind]) done.pickup = true; });

  const box = document.createElement('div'); box.id = 'coach'; $('hud').append(box);
  let cur = null, shownFor = 0, gap = .6, tickN = 0;
  const finished = id => seen[id] === true || seen[id] >= 3;
  function show(l) { cur = l; shownFor = 0; if (l) { box.innerHTML = `<small>TIP</small><p>${l.text()}</p>`; box.className = 'show'; } else box.className = ''; }
  function learnt(l, ok) {
    if (ok) { seen[l.id] = true; box.className = 'show ok'; setTimeout(() => { if (cur === null) box.className = ''; }, 900); }
    else seen[l.id] = (seen[l.id] || 0) + 1;
    keep(); cur = null; gap = ok ? 1.4 : 3; if (!ok) box.className = '';
  }
  hooks.on('tick', dt => {
    if (!settings.coach || !game.me || game.phase === 'menu' || game.phase === 'over' || feel.replaying?.()) { if (cur) show(null); return; }
    // Things done before their tip came up count too.
    if (tickN++ % 6 === 0) for (const l of LESSONS) if (!finished(l.id) && l !== cur && !l.once) { let ok = false; try { ok = !!l.did(); } catch { } if (ok) { seen[l.id] = true; keep(); } }
    if (cur) {
      shownFor += dt; let ok = false; try { ok = !!cur.did(); } catch { }
      if (ok && shownFor > .4) learnt(cur, true);
      else if (cur.once ? shownFor > cur.once : shownFor > 9) { if (cur.once) { seen[cur.id] = true; keep(); cur = null; gap = 1.5; box.className = ''; } else learnt(cur, false); }
      else if (shownFor > 5 && !cur.once && !cur.when()) learnt(cur, false);
      return;
    }
    if ((gap -= dt) > 0) return;
    for (const l of LESSONS) { if (finished(l.id)) continue; let ok = false; try { ok = !!l.when(); } catch { } if (ok) { show(l); return; } }
  });
  hooks.on('round', () => { for (const k of Object.keys(done)) delete done[k]; });

  // ---------------------------------------------------------------- the practice range
  const panel = document.createElement('div'); panel.id = 'range'; $('hud').append(panel);
  const R = { on: false, kills: 0, shots: 0, landed: 0, first: new Map(), last: null, best: null, gun: 0 };
  const kinds = Object.keys(WEAPONS);
  function drawPanel() {
    const t = game.practice?.targets || 'still', w = me().weapons[me().slot], acc = R.shots ? Math.round(100 * R.landed / R.shots) : 0;
    const k = a => feel.touch ? '' : `<kbd>${a}</kbd>`;
    panel.innerHTML = `<small>PRACTICE RANGE</small>`
      + `<button type="button" data-range="targets">${k('T')} TARGETS · <b>${TARGET_NAME[t]}</b></button>`
      + `<button type="button" data-range="gun">${k('N')} NEXT GUN · <b>${WEAPONS[w?.kind]?.name || ''}</b></button>`
      + `<p>${R.kills} DOWN · ${acc}% HIT${R.last ? ` · LAST KILL <b>${R.last.toFixed(2)} s</b>` : ''}${R.best ? ` · BEST ${R.best.toFixed(2)} s` : ''}</p>`
      + `<p class="dim">Everything comes back: targets, pads, grenades. ${feel.touch ? 'Pause to leave.' : 'Esc to leave.'}</p>`;
  }
  function nextTargets() { if (!game.practice) return; game.practice.targets = TARGETS[(TARGETS.indexOf(game.practice.targets) + 1) % TARGETS.length]; ctx.toast('TARGETS · ' + TARGET_NAME[game.practice.targets]); drawPanel(); }
  function nextGun() {
    const f = me(); if (!game.practice || !f.alive || f.flag) return;
    R.gun = (kinds.indexOf(f.weapons[f.slot]?.kind) + 1) % kinds.length; const kind = kinds[R.gun], W = WEAPONS[kind];
    f.weapons[f.slot] = { kind, mag: W.mag, reserve: W.reserve, cool: .3, reloading: 0, burstLeft: 0, burstCool: 0, bloom: 0 };
    ctx.setViewGun(kind); ctx.toast(`${W.name} · ${W.role}`); drawPanel();
  }
  panel.addEventListener('click', e => { const b = e.target.closest('[data-range]'); if (!b) return; if (b.dataset.range === 'targets') nextTargets(); else nextGun(); });
  addEventListener('keydown', e => { if (!R.on || e.repeat || ctx.paused()) return; const k = e.key.toLowerCase(); if (k === 't') nextTargets(); else if (k === 'n') nextGun(); });
  hooks.on('match', () => { R.on = !!game.practice; panel.className = R.on ? 'show' : ''; document.body.classList.toggle('practice', R.on); Object.assign(R, { kills: 0, shots: 0, landed: 0, last: null, best: null }); R.first = new Map(); if (R.on) drawPanel(); });
  hooks.on('fire', (f, w, W, landed) => { if (R.on && f === me()) { R.shots++; if (landed) R.landed++; } });
  hooks.on('hit', (o, by) => { if (R.on && by === me() && o !== by && !R.first.has(o)) R.first.set(o, game.timeIn); });
  hooks.on('died', (o, by) => {
    if (!R.on) return;
    if (by === me() && o !== by) { R.kills++; const t0 = R.first.get(o); if (t0 !== undefined) { R.last = Math.max(1 / 60, game.timeIn - t0); R.best = R.best ? Math.min(R.best, R.last) : R.last; } }
    R.first.delete(o); drawPanel();
  });
  hooks.on('kit', (f, kind) => { if (R.on && f === me() && kind === 'swap') drawPanel(); });
  hooks.on('pickup', f => { if (R.on && f === me()) drawPanel(); });
  let accShown = -1;
  hooks.on('frame', () => { if (!R.on) return; if (game.phase === 'menu') { R.on = false; panel.className = ''; document.body.classList.remove('practice'); return; } if (R.shots !== accShown && R.shots % 5 === 0) { accShown = R.shots; drawPanel(); } });

  const start = $('practice');
  if (start) start.onclick = () => { if ($('play').disabled) return; ctx.practice = { targets: 'still' }; $('play').click(); ctx.practice = null; };

  ctx.coach = { seen: () => ({ ...seen }), current: () => cur?.id || null, reset() { seen = {}; keep(); }, lessons: LESSONS.map(l => l.id), range: R, nextGun, nextTargets };
}
