// Pictures of BREAKLINE's play interface, staged in the real page (headless Chrome, this checkout served by serve.mjs):
// menu, settings, launch bay card, kill line, hit, death recap, scoreboard, end screen.
//   node tools/breakline/play-shots.mjs <output folder> [--phone] [--only=bay,recap]
import fs from 'node:fs';
import { serve } from './serve.mjs';
const out = process.argv[2] || 'play-shots', phone = process.argv.includes('--phone'); fs.mkdirSync(out, { recursive: true });
const only = process.argv.find(a => a.startsWith('--only='))?.slice(7).split(',');
const { page, sleep, close } = await serve({ phone });
const run = js => page.evaluate(`(async () => { ${js} })()`);
const shot = async n => { if (only && !only.includes(n)) return; await sleep(450); await page.shot(`${out}/${phone ? "phone-" : ""}${n}.jpg`); console.log('shot', n); };
await run(`window.T = { G: breakline, c: breaklineCtx,
  foes() { return this.G.fighters.filter(f => f.team !== this.G.me.team && f.alive); },
  quiet() { for (const f of this.G.fighters) if (f.bot && f.brain) { f.brain.think = () => {}; f.brain.B.wantX = f.brain.B.wantZ = 0; f.wantFire = false; } } };`);
await shot('menu');
await run(`for (const d of document.querySelectorAll('#menu details')) d.open = d.classList.contains('bl-settings'); document.querySelector('#menu details.bl-settings')?.scrollIntoView();`); await shot('settings');
await run(`for (const d of document.querySelectorAll('#menu details')) d.open = false; T.G.start({ size: 4, difficulty: 'normal' }); T.G.pause(false);`); await sleep(1200); await shot('bay');
await run(`T.G.skip(0); T.G.sim(3);`); await shot('live');
await run(`T.G.sim(8); const [a, b] = T.foes(); T.c.damage(a, 500, T.G.me, { weapon: T.G.me.weapons[T.G.me.slot].kind, head: true, precision: true, dir: [1, 0] }); T.G.sim(.1);`); await shot('kill');
await run(`const [a, b] = T.foes(); T.c.damage(T.G.me, 38, a, { weapon: 'stinger', dir: [1, 0] }); T.c.damage(b || a, 31, T.G.me, { weapon: 'warden', dir: [1, 0] }); T.G.sim(.2);`); await shot('hurt');
await run(`T.c.P.keys.add('tab');`); await shot('board'); await run(`T.c.P.keys.delete('tab');`);
await run(`T.c.settings.replay = false; const [a, b] = T.foes(); T.c.damage(T.G.me, 30, b || a, { weapon: 'frag', kind: 'frag', dir: [1, 0] }); T.c.damage(T.G.me, 500, a, { weapon: 'stinger', head: false, dir: [1, 0] }); T.G.sim(.4);`); await shot('recap');
await run(`T.c.settings.replay = true; let n = 0; while (T.G.phase !== 'over' && n++ < 60 * 60 * 20) T.G.tick();`); await sleep(700); await shot('over');
console.log(JSON.stringify(await run(`return { score: T.G.score, tally: T.c.report?.tally(), rounds: T.c.report?.rounds(), record: T.c.report?.record() }`)));
if (page.problems.length) console.log('PROBLEMS', page.problems.slice(0, 6));
await close();
