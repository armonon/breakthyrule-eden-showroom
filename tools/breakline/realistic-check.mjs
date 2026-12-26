// The realistic rules in the real page: the body, the stamina bar, leaning, the kick in the aim, the keys, and the
// Movement choice on the menu (Realistic / Arcade).
//   node tools/breakline/realistic-check.mjs [output folder]
import fs from 'node:fs';
import { serve } from './serve.mjs';
const out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true });
const fails = [], ok = (name, pass, note = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${note ? ' · ' + note : ''}`); if (!pass) fails.push(name); };
const { page, sleep, close } = await serve();
const run = js => page.evaluate(`(async () => { ${js} })()`);
const shot = async n => { if (out) { await sleep(400); await page.shot(`${out}/${n}.jpg`); } };
await run(`window.T = { G: breakline, c: breaklineCtx, P: breaklineCtx.P, run(n) { for (let i = 0; i < n; i++) this.G.tick(); },
  key(k, down = true) { dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key: k })); },
  quiet() { for (const f of this.G.fighters) if (f.bot && f.brain) { f.brain.think = () => {}; f.brain.B.wantX = f.brain.B.wantZ = 0; f.wantFire = false; } } };`);

await run(`T.c.settings.move = 'real'; T.G.start({ size: 2, difficulty: 'normal', coach: false, replay: false }); T.G.pause(false);`);
let r = await run(`const me = T.G.me, c = T.G.controller(); T.G.skip(0); T.quiet(); T.run(30); const x0 = me.x;
  const launched = T.G.fighters.some(f => f.launch);
  T.P.keys.add('w'); T.run(60); const jog = Math.hypot(me.vx, me.vz); T.P.keys.add('shift'); let sprint = 0, raise = 1;
  for (let d = 0; d < 8 && sprint < 6; d++) { T.G.look(d * Math.PI / 4); for (let i = 0; i < 100; i++) { T.G.tick(); const v = Math.hypot(me.vx, me.vz); if (v > sprint) { sprint = v; raise = me.raise; } } }   // whichever way is open
  const stam = me.stam; await new Promise(r => setTimeout(r, 3000));
  const hud = document.getElementById('thrust'), bar = { text: hud.textContent, k: +getComputedStyle(hud).getPropertyValue('--k'), body: document.body.className };
  T.P.keys.delete('shift'); T.P.keys.delete('w'); T.run(40);
  return { real: T.G.rules.sim, walker: !!c.walker, phase: T.G.phase, launched, jog, sprint, stam, raise, bar, moved: Math.abs(me.x - x0), eye: c.position.y - me.y };`);
ok('realistic is the default, on its own body', r.real && r.walker, JSON.stringify({ real: r.real, walker: r.walker }));
ok('nobody is thrown out of the bay; you run out', !r.launched && r.moved > 5, `moved ${r.moved?.toFixed(1)} m`);
ok('a jog, then a sprint with the gun down', Math.abs(r.jog - 4) < .4 && r.sprint > 5.2 && r.sprint < 6.4 && r.raise === 0, `${r.jog?.toFixed(2)} / ${r.sprint?.toFixed(2)} m/s, raise ${r.raise}`);
ok('the meter is the stamina bar and it has gone down', r.bar.text === 'STAMINA' && r.bar.k < .95 && r.bar.k > 0 && /rules-real/.test(r.bar.body), JSON.stringify(r.bar));
ok('the eye is at head height', Math.abs(r.eye - 1.62) < .03, String(r.eye));

r = await run(`const me = T.G.me, c = T.G.controller(), cam = T.c.camera; T.run(120);
  T.key('c'); T.run(30); const crouchEye = c.position.y - me.y; T.key('c', false); T.run(30);
  const x0 = c.position.x, z0 = c.position.z; T.key('e'); T.run(30); await new Promise(r => setTimeout(r, 3000));
  const lean = me.lean, off = Math.hypot(c.position.x - x0, c.position.z - z0), roll = cam.rotation.z, thrust = T.P.thrustPressed, use = T.P.interactHeld; T.key('e', false);
  T.key('q'); T.run(30); const leanL = me.lean; T.key('q', false); T.run(30);
  T.key('f'); const useF = T.P.interactHeld; T.key('f', false); T.key('v'); const melee = T.P.meleePressed; T.P.meleePressed = false;
  return { crouchEye, lean, leanL, off, roll, use, useF, melee, kit: me.k.thrust.t };`);
ok('crouching lowers the eye', Math.abs(r.crouchEye - 1.15) < .05, String(r.crouchEye));
ok('E leans right, Q leans left: the eye moves out and the head tips', r.lean > .9 && r.leanL < -.9 && Math.abs(r.off - .3) < .03 && Math.abs(r.roll) > .05, JSON.stringify(r));
ok('Q does not thrust and E does not pick up; F is use, V is melee', !r.use && r.useF === 1 && r.melee === true && r.kit === 0, JSON.stringify(r));
await shot('lean');

r = await run(`const me = T.G.me, w = me.weapons[me.slot]; T.G.look(T.P.look.yaw, 0); T.P.aim = true; T.run(40); const ads = me.ads, p0 = T.P.look.pitch;
  T.P.fireHeld = true; T.P.firePressed = true; let top = 0; for (let i = 0; i < 50; i++) { T.G.tick(); top = Math.max(top, T.P.look.pitch); } T.P.fireHeld = false; const mag = w.mag; T.run(150); const rest = T.P.look.pitch;
  T.P.reloadPressed = true; T.run(Math.ceil(breaklineCtx.WEAPONS[w.kind].reload * 60) + 8); const full = w.mag; T.P.aim = false;
  return { ads, kind: w.kind, climb: top - p0, kept: rest - p0, mag, full, size: breaklineCtx.WEAPONS[w.kind].mag };`);
ok('the sights come up; firing climbs the aim and most of it stays', r.ads === 1 && r.climb > .03 && r.kept > r.climb * .5 && r.kept < r.climb, JSON.stringify(r));
ok('a reload with a round left gives the magazine and one', r.mag > 0 && r.full === r.size + 1, `${r.kind} ${r.mag} -> ${r.full} of ${r.size}`);
await shot('real');

// ---- the menu's choice: Arcade brings the earlier kit back
r = await run(`const sel = document.querySelector('select[data-set="move"]'); const has = !!sel; if (sel) { sel.value = 'arcade'; sel.dispatchEvent(new Event('change', { bubbles: true })); }
  const cls = document.body.classList.contains('move-arcade'); T.G.menu?.();
  T.G.start({ size: 2, difficulty: 'normal', coach: false, replay: false }); T.G.pause(false); const me = T.G.me, c = T.G.controller();
  T.G.sim(T.G.rules.introTime + .2); const launched = T.G.fighters.some(f => f.launch); T.G.sim(3); T.quiet();
  T.P.keys.add('w'); T.run(30); T.key('q'); T.run(20); T.P.keys.delete('w'); await new Promise(r => setTimeout(r, 250));
  const o = { has, cls, saved: T.c.settings.move, real: T.G.rules.sim, walker: !!c.walker, launched, thrust: me.k.thrust.cool > 0, bar: document.getElementById('thrust').textContent };
  sel.value = 'real'; sel.dispatchEvent(new Event('change', { bubbles: true })); return o;`);
ok('the menu has Movement: Realistic / Arcade, and it is kept', r.has && r.cls && r.saved === 'arcade', JSON.stringify(r));
ok('Arcade: the earlier body, the pads throw, Q thrusts', !r.real && !r.walker && r.launched && r.thrust && r.bar !== 'STAMINA', JSON.stringify(r));
r = await run(`T.G.start({ size: 2, difficulty: 'normal', coach: false, replay: false }); return { real: T.G.rules.sim, walker: !!T.G.controller().walker };`);
ok('and back to Realistic', r.real && r.walker);
const errors = page.problems.filter(p => !/KHR_parallel_shader_compile/.test(p));   // software GL says that of itself
ok('no page errors', !errors.length, errors.slice(0, 3).join(' | '));
// E does what the prompt says: at a gun it takes it, elsewhere it leans; F takes too; with the flag E only leans.
r = await run(`T.c.settings.move = 'real'; T.G.start({ size: 2, difficulty: 'normal', coach: false, replay: false }); T.G.pause(false); T.G.skip(0); T.quiet(); T.run(30);
  const me = T.G.me, P = T.P, frames = n => new Promise(r => { const f = () => n-- ? requestAnimationFrame(f) : r(); f(); }), kinds = () => me.weapons.map(w => w.kind), out = {};
  const put = kind => { T.G.pickups.length = 0; T.G.pickups.push({ id: 9001, kind, x: me.x + .8, y: me.y, z: me.z, ready: true, ammo: { mag: 5, reserve: 10 }, drop: true }); };
  const has = kinds(), other = ['breach', 'halflight', 'stinger', 'lancer', 'warden'].filter(k => T.c.WEAPONS[k] && !has.includes(k)); out.before = has; P.keys.clear();
  T.G.pickups.length = 0; T.key('e'); T.run(30); out.leanFree = me.lean; T.key('e', false); T.run(40);
  put(other[0]); await frames(6); out.prompt = T.c.$('prompt')?.textContent; T.key('e'); T.run(20); out.leanAt = me.lean; T.key('e', false); T.run(10); out.took = kinds().includes(other[0]);
  T.G.pickups.length = 0; T.run(20); put(other[1]); T.key('f'); T.run(4); T.key('f', false); out.tookF = kinds().includes(other[1]); out.other = other;
  T.G.pickups.length = 0; me.flag = true; T.key('e'); T.run(20); out.flagKept = !!me.flag; T.key('e', false); me.flag = false; return out;`);
ok('E leans with nothing at your feet', Math.abs(r.leanFree) > .3, String(r.leanFree));
ok('the prompt names E at a gun', /^E SWAP FOR/.test(r.prompt || ''), r.prompt);
ok('and E takes the gun without leaning', r.took && Math.abs(r.leanAt || 0) < .05, JSON.stringify(r));
ok('F takes a gun too', r.tookF); ok('E never drops the flag', r.flagKept);

await close();
if (fails.length) { console.log('FAILED: ' + fails.join(', ')); process.exit(1); }
