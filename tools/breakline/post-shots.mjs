// The post chain (breakline/post.js) before and after, from fixed spots in one page, and what it costs:
//   node tools/breakline/post-shots.mjs <out> [--phone] [--size=2560x1440] [--time] [--tier=high] [--only=street,arch] [--query=a=1]
// Every spot is drawn twice from the same place in the same match: with the chain off (LOW, the plain frame) and on.
// --time then switches the chain off and on twenty times at one spot and reports the frame gap of each (uncapped
// frames) and the chain's own GPU time from timer queries. Run timings through measure-lock.sh.
import fs from 'node:fs'; import path from 'node:path';
import { serve } from './serve.mjs';
const args = process.argv.slice(2), out = args.find(a => !a.startsWith('--')) || 'post-shots', opt = (k, d) => args.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const phone = args.includes('--phone'), [w, h] = opt('size', '1280x800').split('x').map(Number), tier = opt('tier', phone ? 'medium' : 'high'), only = opt('only', '').split(',').filter(Boolean);
fs.mkdirSync(out, { recursive: true });
const { page, sleep, close } = await serve({ query: 'map=nuapple&gputime&adapt=0&post=' + tier + (opt('query', '') ? '&' + opt('query', '') : ''), width: w, height: h, phone });
await page.evaluate('window.breaklineBodies ? window.breaklineBodies.loading.then(() => window.breaklineBodies.ready()) : null');
await page.evaluate('breakline.start({ size: 4 }); breakline.skip(0)');
for (let i = 0; i < 60; i++) { await sleep(500); if (await page.evaluate('!!breakline.form?.().shown').catch(() => false)) break; }
await sleep(1500);
// [name, x, y, z, yaw, pitch]; 'fire' holds the trigger; 'foe' stands an enemy in front.
const SPOTS = [['street', 0, 0, -9, Math.PI, .12], ['arcade', -9, 0, -13.6, -Math.PI / 2, .05], ['arch', -4.8, 0, -4.8, Math.PI, .02], ['deck', -24.6, 1.8, 0, Math.PI / 2, .06],
  ['signs', 2, 0, 9, 0, .34], ['walkway', -8, 3, 11, Math.PI * .75, .02], ['firefight', -17, 0, 0, Math.PI / 2, .04, 'fire']];
const stand = ([, x, y, z, yaw, pitch, what]) => page.evaluate(`(() => { const g = breakline, m = g.me, P = breaklineCtx.P; for (const f of g.fighters) if (f.bot) f.brain.think = () => {}; g.pause(false); m.launch = null;
  if (m.ctl) { m.ctl.reset({ x: ${x}, y: ${y}, z: ${z}, yaw: ${yaw}, nextTick: m.ctl.tick }); m.ctlReset = true; } m.x = ${x}; m.y = ${y}; m.z = ${z}; m.vx = m.vz = m.vy = 0; g.look(${yaw}, ${pitch});
  const foes = g.fighters.filter(f => f.team !== m.team && f.alive); foes.forEach((f, i) => { const d = 7 + i * 3, s = (i - 1.5) * 1.6; f.launch = null; f.x = ${x} + Math.sin(${yaw}) * d + Math.cos(${yaw}) * s; f.z = ${z} + Math.cos(${yaw}) * d - Math.sin(${yaw}) * s; f.y = ${y}; f.yaw = ${yaw} + Math.PI; f.vx = f.vz = 0; });
  clearInterval(window.__fire); P.fireHeld = P.firePressed = false; if (${what === 'fire'}) window.__fire = setInterval(() => { P.fireHeld = P.firePressed = true; for (const w of m.weapons) w.mag = 99; for (const f of foes) { f.health = 30; f.shield = 70; } }, 50); })()`);
const report = { tier, size: [w, h], phone, spots: {} };
for (const s of SPOTS.filter(s => !only.length || only.includes(s[0]))) {
  for (const [name, t] of [['before', 'low'], ['after', tier]]) {
    await stand(s); await page.evaluate(`breaklineCtx.post.setTier('${t}')`); await sleep(s[6] ? 350 : 900);
    await page.shot(path.join(out, `${s[0]}-${name}.jpg`));
    if (s[6]) for (let k = 2; k <= 5; k++) { await sleep(70 + k * 13); await page.shot(path.join(out, `${s[0]}-${name}-${k}.jpg`)); }
  }
  report.spots[s[0]] = await page.evaluate('breaklineCtx.post.stats()'); console.log(s[0]);
}
await page.evaluate('clearInterval(window.__fire); breaklineCtx.P.fireHeld = false');
if (args.includes('--time')) {
  await stand(SPOTS[0]);
  const run = t => page.evaluate(`new Promise(done => { breaklineCtx.post.setTier('${t}'); let n = 0, last = 0; const gaps = []; (function f(now) { if (n++ > 40 && last) gaps.push(now - last); last = now; if (gaps.length < 150) requestAnimationFrame(f); else { gaps.sort((a, b) => a - b); done(gaps[75]); } })(0); })`);
  const off = [], on = [];
  for (let i = 0; i < 20; i++) { off.push(await run('low')); on.push(await run(tier)); }
  const med = a => +[...a].sort((x, y) => x - y)[a.length >> 1].toFixed(2);
  await sleep(500);
  report.time = { gapOff: med(off), gapOn: med(on), gapCost: +(med(on) - med(off)).toFixed(2), chain: await page.evaluate('breaklineCtx.post.stats()') };
  console.log(JSON.stringify(report.time));
}
report.problems = page.problems; if (page.problems.length) console.log('page problems:', page.problems.slice(0, 6));
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
await close(); process.exit(page.problems.length ? 1 : 0);
