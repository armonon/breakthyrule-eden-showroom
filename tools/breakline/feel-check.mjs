// Forces the cases of part 6 in the real page: side swap, match point and deciding round, overtime, recoil recovery,
// early clicks, rebound keys, toggle aim, the death replay, a controller (a stand-in gamepad) and touch.
//   node tools/breakline/feel-check.mjs <output folder>
import fs from 'node:fs';
import path from 'node:path';
import { serve } from './serve.mjs';
const out = process.argv[2] || 'feel-check'; fs.mkdirSync(out, { recursive: true });
const fails = [], ok = (name, pass, note = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${note ? ' · ' + note : ''}`); if (!pass) fails.push(name); };
const HELPERS = `window.T = {
  G: breakline, ctx: breaklineCtx,
  begin(o = {}) { this.G.start(Object.assign({ size: 4, flag: true, recharge: false, keys: {}, aimToggle: false, autoFire: false, replay: true }, o)); this.G.pause(false); this.live(); },
  live() { this.G.skip(0); this.G.tick(); },
  quiet() { for (const f of this.G.fighters) if (f.bot) { f.brain.think = () => {}; f.brain.B.wantX = f.brain.B.wantZ = 0; } },
  run(secs) { for (let i = 0; i < secs * 60; i++) this.G.tick(); },
  wipe(team) { const by = this.G.fighters.find(f => f.team !== team && f.alive); for (const f of this.G.fighters) if (f.team === team && f.alive) { f.shield = 0; this.ctx.damage(f, 500, by, { weapon: 'lancer' }); } this.G.tick(); },
  next() { let n = 0; while (this.G.phase === 'end' && n++ < 600) this.G.tick(); if (this.G.phase === 'intro') this.live(); },
  frames: n => new Promise(r => { const f = () => n-- ? requestAnimationFrame(f) : r(); f(); }),
};`;

// ------------------------------------------------------------ desktop
{
  const { page, sleep, close } = await serve();
  const run = async js => page.evaluate(`(async () => { ${js} })()`);
  await run(HELPERS);

  let r = await run(`T.begin(); const G = T.G, C = T.ctx, log = [];
    const snap = () => ({ round: G.round, side: C.TEAM.map(t => t.side), spawnX: Math.sign(G.me.x), mate: Math.sign(G.fighters[4].x), score: [...G.score], banner: C.hud.banner.textContent, arena: +C.arena.root.rotation.y.toFixed(2), matchPoint: C.feel.matchPoint });
    for (let i = 0; i < 8; i++) { log.push((T.quiet(), snap())); T.wipe(i % 2 ? 0 : 1); T.next(); }
    log.push(snap()); T.wipe(1); let n = 0; while (G.phase !== 'over' && n++ < 900) G.tick(); return { log, phase: G.phase, score: G.score, rounds: G.round, over: C.$('over').innerText };`);
  ok('sides hold for four rounds and swap for the fifth', r.log.slice(0, 4).every(s => s.side[0] === -1 && s.spawnX === -1 && s.mate === 1) && r.log[4].side[0] === 1 && r.log[4].spawnX === 1 && r.log[4].mate === -1 && r.log[4].arena > 3, JSON.stringify([r.log[3], r.log[4]]));
  ok('the fifth round says the sides swapped', /SIDES SWAPPED/.test(r.log[4].banner));
  ok('match point is called', r.log.some(s => /MATCH POINT/.test(s.banner)));
  ok('at 4-4 the deciding round is called', r.log[8].score.join() === '4,4' && /DECIDING ROUND/.test(r.log[8].banner), r.log[8].banner);
  ok('the deciding round ends the match 5-4', r.phase === 'over' && r.score.join() === '5,4' && r.rounds === 9, JSON.stringify([r.phase, r.score, r.rounds]));
  ok('the end screen has a best player and moments', /BEST PLAYER/i.test(r.over) && /REMATCH/i.test(r.over) && /round\s*\d/i.test(r.over), JSON.stringify(r.over).slice(0, 300));
  await sleep(500); await page.shot(path.join(out, 'over.jpg'));
  r = await run(`document.getElementById('again').click(); T.G.pause(false); return { round: T.G.round, score: T.G.score, side: T.ctx.TEAM.map(t => t.side), x: Math.sign(T.G.me.x), arena: +(T.ctx.arena.root.rotation.y % 6.283).toFixed(2) };`);
  ok('a rematch starts clean with the first sides', r.round === 1 && r.score.join() === '0,0' && r.side[0] === -1 && r.x === -1 && Math.abs(r.arena) < .01, JSON.stringify(r));

  // Capture and bots after a swap: a Tide carrier on the pad that is Ember's after the swap wins the round.
  r = await run(`T.begin(); const G = T.G; for (let i = 0; i < 4; i++) { T.quiet(); T.wipe(i % 2 ? 0 : 1); T.next(); } T.quiet(); T.run(1.5);
    const f = G.fighters[4]; G.flag.live = true; G.flag.carrier = f; f.flag = true; f.x = -19.5 * T.ctx.TEAM[1].side * -1; f.x = T.ctx.TEAM[0].side * 19.5; f.z = 0; f.y = 0; const before = G.score[1], side = T.ctx.TEAM[0].side; G.tick(); return { side, got: G.score[1] - before, phase: G.phase };`);
  ok('after the swap the flag is captured on the other end', r.side === 1 && r.got === 1, JSON.stringify(r));

  // Overtime: time out with the flag carried keeps the round going until it is dropped; standing then decides.
  r = await run(`T.begin(); const G = T.G; T.quiet(); G.timer = 100; G.tick(); const c = G.fighters[4]; T.run(1.4);
    G.kill(1); G.kill(2); G.flag.live = true; G.flag.carrier = c; c.flag = true; c.x = 0; c.z = 2; G.timer = .05; T.run(2);
    const during = { phase: G.phase, ot: G.overtime, hud: null }; await T.frames(3); during.hud = document.getElementById('timer').textContent;
    G.kill(4); G.tick(); return { during, phase: G.phase, score: [...G.score], banner: T.ctx.hud.banner.textContent };`);
  ok('overtime keeps the round while the flag is carried', r.during.phase === 'live' && r.during.ot && r.during.hud === 'OT', JSON.stringify(r.during));
  ok('dropping the flag ends overtime by the standing rule', r.phase === 'end' && r.score.join() === '0,1', JSON.stringify([r.phase, r.score, r.banner]));
  r = await run(`T.begin({ flag: false }); const G = T.G; T.quiet(); G.kill(5); G.timer = .02; T.run(.2); return { phase: G.phase, score: [...G.score] };`);
  ok('time with more standing still wins', r.phase === 'end' && r.score.join() === '1,0', JSON.stringify(r));

  // Recoil: comes back after firing, but not the part you pulled down yourself; an early click still fires.
  r = await run(`T.begin({ size: 1 }); const G = T.G, P = T.ctx.P; T.quiet(); T.run(1.5); G.me.slot = 1; const start = 0; P.look.pitch = 0; G.tick();
    P.fireHeld = true; P.firePressed = true; T.run(1); P.fireHeld = false; const climbed = P.look.pitch; T.run(1.5); const back = P.look.pitch;
    P.look.pitch = 0; G.tick(); P.fireHeld = true; P.firePressed = true; T.run(1); P.fireHeld = false; const top = P.look.pitch; P.look.pitch -= top; T.run(1.5);
    G.me.slot = 0; T.run(.5); const w = G.me.weapons[0]; w.mag = 8; let m = w.mag; P.firePressed = true; G.tick(); const first = m - w.mag; T.run(.12); P.firePressed = true; G.tick(); T.run(.2); const early = m - w.mag;
    T.run(1); m = w.mag; P.firePressed = true; G.tick(); P.firePressed = true; G.tick(); T.run(.6); return { climbed, back, held: P.look.pitch, top, first, early, tooEarly: m - w.mag };`);
  ok('the aim climbs while firing and comes back', r.climbed > .02 && Math.abs(r.back) < .003, JSON.stringify(r));
  ok('a player who pulls the aim down is not pushed below where they started', r.held > -.006, String(r.held));
  ok('a click a moment early is kept, one far too early is not', r.first === 1 && r.early === 2 && r.tooEarly === 1, JSON.stringify([r.first, r.early, r.tooEarly]));

  // Keys: rebinding, toggle aim, settings kept.
  r = await run(`T.begin(); const P = T.ctx.P, key = (type, k) => dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true }));
    T.ctx.settings.keys = { forward: 'i' }; P.keys.clear(); key('keydown', 'i'); const moved = P.keys.has('w'); key('keyup', 'i'); key('keydown', 'w'); const old = P.keys.has('w'); key('keyup', 'w');
    T.ctx.settings.keys = {}; T.ctx.settings.aimToggle = true; T.ctx.feel.aim(true); T.ctx.feel.aim(false); const t = P.aim; T.ctx.feel.aim(true); const t2 = P.aim; T.ctx.settings.aimToggle = false;
    // the panel: click a binding, press a key
    const b = document.querySelector('#menu [data-key="grenade"]'); b.click(); key('keydown', 'h'); const saved = JSON.parse(localStorage.getItem('breakline-settings-v1')).keys.grenade; T.ctx.settings.keys = {}; T.ctx.saveSettings();
    return { moved, old, t, t2, saved };`);
  ok('rebound keys work and the old key stops', r.moved && !r.old, JSON.stringify(r));
  ok('toggle aim', r.t === true && r.t2 === false);
  ok('a key chosen in the panel is saved', r.saved === 'h', String(r.saved));
  // Aiming sets the zoom; letting go (hold) or pressing again (toggle) restores it; sprint ends it; the crosshair hides.
  r = await run(`T.begin({ size: 1 }); const P = T.ctx.P, S = T.ctx.settings, F = T.ctx.feel, G = T.G; T.quiet(); G.me.slot = 0; const W = T.ctx.WEAPONS?.warden || { zoom: 1.5 };
    const zoomOf = () => T.ctx.camera.projectionMatrix.elements[5]; const wait = async () => { let last = -1, still = 0; for (let i = 0; i < 600 && still < 6; i++) { await T.frames(1); const z = zoomOf(); still = Math.abs(z - last) < 1e-4 ? still + 1 : 0; last = z; } };
    await wait(); const base = zoomOf(); S.aimToggle = false; F.aim(true); await wait(); const held = zoomOf(), cross = T.ctx.hud.ret.className; F.aim(false); await wait(); const freed = zoomOf();
    S.aimToggle = true; F.aim(true); F.aim(false); await wait(); const t1 = zoomOf(); F.aim(true); F.aim(false); await wait(); const t2 = zoomOf();
    F.aim(true); await wait(); P.keys.add('shift'); await T.frames(3); const sprintAimed = P.aim; P.keys.delete('shift'); S.aimToggle = false; P.aim = false; return { base, held, freed, t1, t2, cross, sprintAimed };`);
  ok('aiming zooms in and letting go (hold) restores it', r.held / r.base > 1.3 && Math.abs(r.freed / r.base - 1) < .02, JSON.stringify(r));
  ok('toggle aim: press zooms, press again restores', r.t1 / r.base > 1.3 && Math.abs(r.t2 / r.base - 1) < .02, JSON.stringify(r));
  ok('sprint ends aiming and the crosshair hides while aimed', !r.sprintAimed && /hide/.test(r.cross), JSON.stringify(r));

  // Death replay: the real kill, from the killer's eyes, with the live round going on.
  r = await run(`T.begin({ size: 2 }); const G = T.G, C = T.ctx; T.quiet(); T.run(1.5); const k = G.fighters[2], me = G.me;
    k.x = 2; k.z = 1.5; k.y = 0; me.x = -6; me.z = 1.5; G.controller().reset({ x: me.x, z: me.z, y: 0, yaw: Math.PI / 2, nextTick: G.controller().tick }); C.P.look.yaw = Math.PI / 2; k.yaw = -Math.PI / 2; k.weapons[k.slot].kind = 'lancer';
    for (let i = 0; i < 260; i++) { k.z = 1.5 + Math.sin(i / 30) * .8; G.tick(); if (i % 30 === 0) await T.frames(1); }
    k.z = 1.5; const t0 = G.timeIn; k.pitch = 0; G.tick(); const eye = C.eyeOf(k); me.shield = 0; C.tracer(...eye, me.x, 1.2, me.z); C.hooks.emit('shot', k, me.x, 1.2, me.z); C.damage(me, 500, k, { weapon: 'lancer' }); G.tick(); const timer0 = G.timer;
    const seen = []; const until = performance.now() + 9000;
    while (performance.now() < until) { await T.frames(1); const s = C.feel.replayState(); if (s) seen.push({ t: s.t - t0, cam: C.camera.position.toArray(), killer: s.killer }); else if (seen.length) break; }
    return { n: seen.length, from: seen[0]?.t, to: seen.at(-1)?.t, killer: seen[0]?.killer, cam: seen.at(-1)?.cam, kx: k.x, kz: k.z, ticked: timer0 - G.timer };`);
  ok('the replay runs from the killer\'s eyes over the last seconds', r.n > 20 && r.killer === 2 && r.from < -3 && r.to > .3 && Math.hypot(r.cam[0] - r.kx, r.cam[2] - r.kz) < .3, JSON.stringify(r));
  ok('the round goes on under the replay', r.ticked > 2, String(r.ticked));
  r = await run(`const G = T.G, C = T.ctx; T.begin({ size: 2 }); T.quiet(); T.run(5); G.fighters[2].x = 2; G.kill(0); C.game.me.killedBy = null; G.tick(); return 0;`);
  r = await run(`const G = T.G, C = T.ctx; T.begin({ size: 2 }); T.quiet(); T.run(4); const k = G.fighters[2];
    C.damage(G.me, 500, k, { weapon: 'lancer' }); for (let i = 0; i < 60; i++) G.tick(); await T.frames(20); return !!C.feel.replaying();`);
  ok('a killed player gets the replay', r);
  await sleep(1400); await page.shot(path.join(out, 'replay.jpg'));
  r = await run(`dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true })); await T.frames(3); return { on: T.ctx.feel.replaying(), cls: document.body.classList.contains('replaying') };`);
  ok('any key skips the replay', !r.on && !r.cls);
  r = await run(`const G = T.G, C = T.ctx; T.begin({ size: 2, replay: false }); T.quiet(); T.run(4); C.damage(G.me, 500, G.fighters[2], { weapon: 'lancer' }); for (let i = 0; i < 60; i++) G.tick(); await T.frames(20); const on = C.feel.replaying(); C.settings.replay = true; return !!on;`);
  ok('the replay can be switched off', !r);

  // Scoreboard picture.
  await run(`T.begin(); T.run(1.5); T.ctx.damage(T.G.fighters[5], 500, T.G.me, { weapon: 'lancer' }); T.ctx.P.keys.add('tab'); await T.frames(5); return 0;`);
  await sleep(400); await page.shot(path.join(out, 'scoreboard.jpg')); await run(`T.ctx.P.keys.delete('tab'); return 0;`);

  // A controller, faked: it can start from the menu, move, look, fire, jump, and the assist never looks through a wall.
  r = await run(`const pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0], vibrationActuator: { playEffect: (t, o) => { pad.rumbles++; return Promise.resolve(); } }, rumbles: 0 };
    navigator.getGamepads = () => [pad]; window.PAD = pad;
    const G = T.G, C = T.ctx, press = async (i, on = true) => { pad.buttons[i] = { pressed: on, value: on ? 1 : 0 }; await T.frames(3); };
    document.getElementById('quit').click(); await T.frames(3); await press(0); await press(0, false); for (let i = 0; i < 120 && G.phase === 'menu'; i++) await T.frames(3); const started = G.phase;
    T.live(); T.quiet(); T.run(1.5); const x0 = G.me.x, z0 = G.me.z, yaw0 = C.P.look.yaw;
    pad.axes = [0, -1, 0, 0]; await T.frames(3); T.run(.5); const moved = Math.hypot(G.me.x - x0, G.me.z - z0); pad.axes = [0, 0, .7, 0]; await new Promise(r => setTimeout(r, 400)); const turned = C.P.look.yaw - yaw0; pad.axes = [0, 0, .1, .1]; const y1 = C.P.look.yaw; await T.frames(10); const drift = C.P.look.yaw - y1; pad.axes = [0, 0, 0, 0];
    const hand = G.me.weapons[G.me.slot]; const mag = hand.mag; await press(7); T.run(.1); await press(7, false); const shot = mag - hand.mag;
    await press(10); await press(10, false);
    const foe = G.fighters[4], me = G.me; foe.x = me.x + 8; foe.z = me.z; const yawTo = Math.PI / 2;
    G.controller().reset({ x: -10, z: 1.8, y: 0, yaw: yawTo, nextTick: G.controller().tick }); me.x = -10; me.z = 1.8; foe.x = -2; foe.z = 1.8; C.P.look.yaw = yawTo + .06; C.P.look.pitch = 0; G.tick();
    const seen = !!C.feel.assist().target; for (let i = 0; i < 30; i++) C.feel.pull(1 / 60, true); const pulled = Math.abs(C.P.look.yaw - yawTo);
    C.sightBlocked = () => true; C.P.look.yaw = yawTo + .06; const blocked = !!C.feel.assist().target; C.sightBlocked = null;
    C.feel.input = 'mouse'; const mouse = !!C.feel.assist().target; C.feel.input = 'pad';
    await press(9); const paused = !document.getElementById('pause').hidden; await press(9, false); await press(9); await press(9, false); const resumed = document.getElementById('pause').hidden;
    return { started, moved, turned, drift, shot, seen, pulled, blocked, mouse, paused, resumed, rumbles: pad.rumbles };`);
  ok('a controller starts a match from the menu', r.started === 'intro', r.started);
  ok('sticks move and look, with a dead zone', r.moved > 1 && r.turned < -.3 && r.drift === 0, JSON.stringify(r));
  ok('the trigger fires and the pad rumbles', r.shot >= 1 && r.rumbles > 0);
  ok('aim assist pulls, never through smoke, never for a mouse', r.seen && r.pulled < .03 && !r.blocked && !r.mouse, JSON.stringify([r.seen, r.pulled, r.blocked, r.mouse]));
  ok('the menu button pauses and resumes', r.paused && r.resumed);
  // A whole round on the pad: walk and shoot at whoever is in front until the round ends.
  r = await run(`const G = T.G, C = T.ctx; T.begin(); PAD.axes = [0, -.8, .3, 0]; let n = 0; while (G.phase === 'live' && n++ < 60 * 200) { PAD.buttons[7] = { pressed: n % 20 < 10, value: n % 20 < 10 ? 1 : 0 }; if (n % 4 === 0) await T.frames(1); G.tick(); } PAD.axes = [0, 0, 0, 0]; return { phase: G.phase, n };`);
  ok('a full round plays with a controller held', r.phase === 'end', JSON.stringify(r));

  // Menu, settings and pause pictures.
  await run(`navigator.getGamepads = () => []; document.getElementById('quit').click(); document.querySelector('#menu .bl-settings').open = true; return 0;`);
  await sleep(400); await page.shot(path.join(out, 'settings.jpg'));
  await run(`document.querySelector('#menu .bl-settings').open = false; document.querySelector('#menu details.keys:not(.bl-settings)').open = true; return 0;`);
  await sleep(300); await page.shot(path.join(out, 'controls.jpg'));
  const errors = page.problems.filter(p => /^(EXC|error)/.test(p)); ok('no page errors (desktop)', !errors.length, errors.slice(0, 4).join(' | '));
  await close();
}

// ------------------------------------------------------------ phone
{
  const { page, sleep, close } = await serve({ phone: true });
  const run = async js => page.evaluate(`(async () => { ${js} })()`);
  await run(HELPERS);
  await sleep(400); await page.shot(path.join(out, 'phone-menu.jpg'));
  const note = await run(`return document.getElementById('menu-note').textContent;`);
  ok('a phone is not told it needs a keyboard', !/keyboard/i.test(note), note);
  const centre = sel => run(`const r = document.querySelector('${sel}').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2];`);
  const touch = (type, pts) => page.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1 })) });
  const tap = async sel => { const p = await centre(sel); await touch('touchStart', [p]); await sleep(90); await touch('touchEnd', []); await sleep(90); };
  await tap('#play'); for (let i = 0; i < 60 && await run(`return T.G.phase === 'menu';`); i++) await sleep(200);   // PLAY may wait a moment for the rehearsal
  ok('a tap starts the match', await run(`return T.G.phase !== 'menu';`));
  await run(`T.live(); T.quiet(); T.run(1.6); return 0;`); await sleep(300);
  const boxes = await run(`return [...document.querySelectorAll('#bl-touch .tb')].map(b => { const r = b.getBoundingClientRect(); return [b.className.split(' ')[1], r.x, r.y, r.width, r.height]; });`);
  const off = boxes.filter(([, x, y, w, h]) => x < 0 || y < 0 || x + w > 844 || y + h > 390), over = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i], b = boxes[j]; if (Math.hypot(a[1] + a[3] / 2 - b[1] - b[3] / 2, a[2] + a[4] / 2 - b[2] - b[4] / 2) < (a[3] + b[3]) / 2 - 1) over.push(a[0] + '/' + b[0]); }
  ok('the buttons fit 844×390 and do not overlap', !off.length && !over.length, JSON.stringify({ off, over }));
  await page.shot(path.join(out, 'phone-play.jpg'));
  const before = await run(`return { x: T.G.me.x, z: T.G.me.z, yaw: T.ctx.P.look.yaw, mag: T.G.me.weapons[T.G.me.slot].mag, frags: T.G.me.frags };`);
  await touch('touchStart', [[100, 280]]); await touch('touchMove', [[100, 225]]); await sleep(700); await touch('touchEnd', []);
  await run(`T.ctx.settings.aimAssist = false; return 0;`); await touch('touchStart', [[560, 100]]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [[560 + i * 14, 100]]); await sleep(30); } await touch('touchEnd', []);
  await run(`T.ctx.settings.aimAssist = true; return 0;`); await tap('.tb.fire'); await sleep(200); await tap('.tb.nade'); await sleep(200);
  const after = await run(`return { x: T.G.me.x, z: T.G.me.z, yaw: T.ctx.P.look.yaw, mag: T.G.me.weapons[T.G.me.slot].mag, frags: T.G.me.frags, keys: [...T.ctx.P.keys] };`);
  ok('stick moves, drag looks, FIRE and NADE work, nothing sticks', Math.hypot(after.x - before.x, after.z - before.z) > .8 && after.yaw < before.yaw - .2 && after.mag < before.mag && after.frags < before.frags && !after.keys.length, JSON.stringify({ before, after }));
  await tap('.tb.aim'); ok('AIM toggles', await run(`return T.ctx.P.aim;`)); await tap('.tb.aim');
  const auto = await run(`const G = T.G, C = T.ctx; C.settings.autoFire = true; T.run(1); const me = G.me, foe = G.fighters[4]; G.controller().reset({ x: -10, z: 1.8, y: 0, yaw: Math.PI / 2, nextTick: G.controller().tick }); me.x = -10; me.z = 1.8; foe.x = -3; foe.z = 1.8; C.P.look.yaw = Math.PI / 2; C.P.look.pitch = -.06; C.feel.input = 'touch'; const hp = foe.shield; T.run(1); const hurt = hp - foe.shield; foe.x = 20; foe.z = 10; T.run(.3); C.settings.autoFire = false; return { hurt, held: C.P.fireHeld };`);
  ok('auto-fire shoots what is under the crosshair and stops', auto.hurt > 0 && !auto.held, JSON.stringify(auto));
  // A whole round with thumbs on the glass.
  await run(`T.begin(); T.ctx.settings.autoFire = true; return 0;`);
  await touch('touchStart', [[100, 280]]); await touch('touchMove', [[100, 230]]);
  const round = await run(`const G = T.G; let n = 0; while (G.phase === 'live' && n++ < 60 * 200) { if (n % 30 === 0) await T.frames(1); G.tick(); } T.ctx.settings.autoFire = false; T.ctx.saveSettings(); return { phase: G.phase, n };`);
  await touch('touchEnd', []);
  ok('a full round plays with touch', round.phase === 'end', JSON.stringify(round));
  await tap('.tb.pause'); ok('II pauses', await run(`return !document.getElementById('pause').hidden;`));
  await sleep(300); await page.shot(path.join(out, 'phone-pause.jpg'));
  await tap('#resume');
  await run(`T.begin(); T.run(1.5); T.ctx.damage(T.G.fighters[5], 500, T.G.me, { weapon: 'lancer' }); T.ctx.P.keys.add('tab'); await T.frames(5); return 0;`); await sleep(300); await page.shot(path.join(out, 'phone-scores.jpg'));
  await run(`T.ctx.P.keys.delete('tab'); T.begin(); for (let i = 0; i < 5; i++) { T.quiet(); T.wipe(1); T.next(); } let n = 0; while (T.G.phase !== 'over' && n++ < 900) T.G.tick(); return 0;`); await sleep(500); await page.shot(path.join(out, 'phone-over.jpg'));
  const errors = page.problems.filter(p => /^(EXC|error)/.test(p)); ok('no page errors (phone)', !errors.length, errors.slice(0, 4).join(' | '));
  await close();
}
console.log(fails.length ? `${fails.length} failed` : 'all passed'); process.exit(fails.length ? 1 : 0);
