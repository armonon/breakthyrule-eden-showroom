// Checks wave 4 (play) in the real page: sound cues, kill line and death recap, scoreboard, grenade danger (marker, bots
// that run), the coach, the practice range.
//   node tools/breakline/play-check.mjs [output folder]
import fs from 'node:fs';
import { serve } from './serve.mjs';
const out = process.argv[2]; if (out) fs.mkdirSync(out, { recursive: true });
const fails = [], ok = (name, pass, note = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${note ? ' · ' + note : ''}`); if (!pass) fails.push(name); };
const { page, sleep, close } = await serve();
const run = js => page.evaluate(`(async () => { ${js} })()`);
const shot = async n => { if (out) { await sleep(400); await page.shot(`${out}/${n}.jpg`); } };
await run(`localStorage.removeItem('breakline-coach-v1'); localStorage.removeItem('breakline-record-v1');
  window.T = { G: breakline, c: breaklineCtx, foes() { return this.G.fighters.filter(f => f.team !== this.G.me.team && f.alive); },
    quiet() { for (const f of this.G.fighters) if (f.bot && f.brain) { f.brain._think ||= f.brain.think; f.brain.think = () => {}; f.brain.B.wantX = f.brain.B.wantZ = 0; f.wantFire = false; } } };`);

// ---- a match: cues, kill line, recap, board
await run(`T.c.coach.reset(); T.G.start({ size: 4, difficulty: 'normal', coach: true, replay: false }); T.G.pause(false);`);
let r = await run(`const tip0 = T.c.coach.current(); T.G.sim(1.5); const tip1 = T.c.coach.current(); const bay = document.getElementById('bay').className; T.G.skip(0); T.G.sim(25); return { tip0, tip1, bay, cues: T.c.cues.stats };`);
ok('the bay card shows before the round', r.bay === 'show');
ok('the first tip is the rule', r.tip1 === 'rule', `${r.tip0} / ${r.tip1}`);
ok('other fighters are heard moving', r.cues.steps > 40 && r.cues.lands >= 1, JSON.stringify(r.cues));
r = await run(`const [a, b] = T.foes(); T.c.damage(a, 500, T.G.me, { weapon: 'warden', head: true, precision: true, dir: [1, 0] }); T.G.sim(.1);
  const kill = document.getElementById('killline'); const k = { cls: kill.className, text: kill.textContent };
  T.c.damage(T.G.me, 38, b, { weapon: 'stinger', dir: [1, 0] }); T.c.damage(T.G.me, 500, b, { weapon: 'stinger', dir: [1, 0] }); T.G.sim(.3);
  const rc = document.getElementById('recap'); T.c.P.keys.add('tab'); await new Promise(r => setTimeout(r, 300)); const board = document.getElementById('board').textContent; T.c.P.keys.delete('tab');
  return { k, recap: rc.className, recapText: rc.textContent, board, pops: T.c.cues.stats.pops, ledger: T.c.report.ledger() };`);
ok('a kill shows the kill line', /show/.test(r.k.cls) && /DROPPED/.test(r.k.text) && /HEADSHOT/.test(r.k.text), r.k.text);
ok('death shows the recap with real damage', r.recap === 'show' && r.ledger.length === 1 && r.ledger[0][1] === 100, JSON.stringify(r.ledger));
ok('a shield breaking is heard', r.pops >= 1);
ok('the scoreboard has heads and accuracy', /PLAYER/.test(r.board) && /ACC/.test(r.board));
await shot('recap');
r = await run(`let n = 0; while (T.G.phase !== 'over' && n++ < 60 * 60 * 20) T.G.tick(); await new Promise(r => setTimeout(r, 200)); return { you: document.getElementById('over-you')?.textContent || '', rec: T.c.report.record(), menu: document.getElementById('menu-record')?.textContent };`);
ok('the end screen has your match and awards', /YOUR MATCH/.test(r.you) && /ACCURACY/.test(r.you), r.you.slice(0, 80));
ok('the record is kept', r.rec.matches === 1 && /1 MATCH/.test(r.menu), r.menu);
await shot('over');

// ---- grenades: the marker for the player, and bots that run
await run(`document.getElementById('tomenu').click(); T.G.start({ size: 4, difficulty: 'hard', coach: false }); T.G.pause(false); T.G.skip(0); T.G.sim(2.5); T.quiet();`);
r = await run(`const G = T.G, me = G.me; G.look(me.yaw, -1.2); me.frags = 2; T.c.throwFrag(me); let seen = false, hot = false, n = 0;
  await new Promise(done => { const f = () => { const w = document.getElementById('nadewarn').className; seen ||= /show/.test(w); hot ||= /hot/.test(w); if (++n < 400 && G.grenades.length) { G.tick(); requestAnimationFrame(f); } else done(); }; f(); });
  // a bot with a grenade at its feet gets out of the blast
  const bot = T.foes()[0]; bot.brain.think = bot.brain._think; bot.frags = 2; bot.pitch = -1.2; T.c.throwFrag(bot); const at = [bot.x, bot.z]; let m = 0; while (G.grenades.length && m++ < 300) G.tick();
  return { seen, hot, beeps: T.c.cues.stats.beeps || 0, ran: +Math.hypot(bot.x - at[0], bot.z - at[1]).toFixed(1), botAlive: bot.alive, state: bot.brain.B.state };`);
ok('a grenade near the player shows the danger marker and beeps', r.seen && r.hot && r.beeps >= 1, JSON.stringify(r));
ok('a bot runs from a grenade at its feet', r.ran > 3, `${r.ran} m, alive ${r.botAlive}`);

// ---- the coach learns
await run(`document.getElementById('tomenu').click(); T.c.coach.reset(); T.G.start({ size: 2, coach: true }); T.G.pause(false); T.quiet();`);
r = await run(`const seenTips = []; const P = T.c.P; const note = () => { const c = T.c.coach.current(); if (c && seenTips[seenTips.length - 1] !== c) seenTips.push(c); };
  for (let i = 0; i < 60 * 9; i++) { T.G.tick(); note(); }                         // the rule in the bay, then the launch
  const m = T.G.me; T.G.look(Math.atan2(-m.x, -m.z));                              // face the middle of the map
  P.keys.add('w'); for (let i = 0; i < 60; i++) { T.G.tick(); note(); }              // walking: the sprint tip
  P.keys.add('shift'); for (let d = 0; d < 8 && T.c.coach.seen().sprint !== true; d++) { T.G.look(d * Math.PI / 4); for (let i = 0; i < 70; i++) { T.G.tick(); note(); } }   // sprinting (whichever way is open) ticks it off
  P.keys.delete('shift'); P.keys.delete('w'); P.aim = true; for (let i = 0; i < 90; i++) { T.G.tick(); note(); } P.aim = false;
  P.keys.add('w'); for (let i = 0; i < 30; i++) T.G.tick(); P.thrustPressed = true; for (let i = 0; i < 120; i++) { T.G.tick(); note(); } P.keys.delete('w');
  return { seenTips, seen: T.c.coach.seen(), real: !!T.G.rules.sim };`);
ok('tips come in order as things happen', r.seenTips[0] === 'rule' && r.seenTips.length >= 2, r.seenTips.join(' > '));
ok('doing a thing ticks its tip off', r.seen.sprint === true && r.seen.aim === true && (r.real ? r.seen.thrust !== true : r.seen.thrust === true),   // no thrust, so no thrust tip, under the realistic rules
  JSON.stringify(r.seen));
await shot('coach');

// ---- the practice range
await run(`document.getElementById('quit').click(); document.getElementById('practice').click(); for (let i = 0; i < 120 && T.G.phase === 'menu'; i++) await new Promise(r => setTimeout(r, 100)); T.G.pause(false);`);
r = await run(`const G = T.G; G.skip(0); G.sim(2.5); const s0 = G.state(); const foes = G.fighters.filter(f => f.team !== G.me.team);
  const spots = foes.map(f => [+f.x.toFixed(1), +f.z.toFixed(1), +Math.hypot(f.x - G.me.x, f.z - G.me.z).toFixed(1)]);
  const before = foes.map(f => f.shield); G.sim(6); const shotAt = foes.some((f, i) => f.shield < before[i]) || G.me.shield < 70;
  T.c.damage(foes[0], 30, G.me, { weapon: 'warden', dir: [1, 0] }); G.sim(.5); T.c.damage(foes[0], 500, G.me, { weapon: 'warden', dir: [1, 0] }); G.sim(.2);
  const down = !foes[0].alive, phase1 = G.phase; const timed = T.c.coach.range.last; G.sim(3); const back = foes[0].alive && foes[0].shield === 70;
  for (const f of foes) T.c.damage(f, 500, G.me, { weapon: 'warden', dir: [1, 0] }); G.sim(.5); const phase2 = G.phase; G.sim(3);
  const gun0 = G.me.weapons[G.me.slot].kind; T.c.coach.nextGun(); const gun = G.me.weapons[G.me.slot].kind; T.c.coach.nextTargets(); const x0 = foes[1].z; G.sim(1); const moved = Math.abs(foes[1].z - x0);
  T.c.damage(G.me, 500, foes[0], { weapon: 'warden', dir: [1, 0] }); G.sim(.3); const meDown = !G.me.alive; G.sim(2.5);
  return { gun0, n: G.fighters.length, spots, shotAt, down, back, phase1, phase2, timer: G.timer, gun, moved: +moved.toFixed(2), targets: G.practice.targets, meDown, meBack: G.me.alive, range: { kills: T.c.coach.range.kills, last: timed }, panel: document.getElementById('range').textContent };`);
ok('the range has the player and three targets', r.n === 4, JSON.stringify(r.spots));
ok('targets stand at three distances and do not shoot', !r.shotAt && r.spots[0][2] < r.spots[2][2]);
ok('a target falls and comes back; the round never ends', r.down && r.back && r.phase1 === 'live' && r.phase2 === 'live' && r.timer === 150, `${r.phase1} ${r.phase2} ${r.timer}`);
ok('N hands over the next gun, T makes targets move', r.gun0 === 'stinger' && r.gun !== r.gun0 && r.targets === 'move' && r.moved > .5, `${r.gun} ${r.moved}`);
ok('the player comes back too', r.meDown && r.meBack);
ok('kills are timed on the panel', r.range.kills >= 1 && r.range.last > .3 && /LAST KILL/.test(r.panel), r.panel.slice(0, 120));
await shot('range');
ok('no page errors', !page.problems.length, page.problems.slice(0, 3).join(' | '));
await close();
console.log(fails.length ? `FAILED: ${fails.join(', ')}` : 'all passed'); process.exit(fails.length ? 1 : 0);
