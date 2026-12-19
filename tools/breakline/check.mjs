// Plays BREAKLINE in headless Chrome and reports. Serves this checkout itself, so no server is needed:
//   node tools/breakline/check.mjs <output folder> [--query='map=nuapple'] [--secs=12] [--phone] [--eval='js'] [--size=4]
// 1. loads the page and starts a match, 2. runs a whole match as fast as it can (nobody at the controls), then checks
// that the keys move the player and fire, 3. plays
// real frames and measures them, 4. takes pictures, 5. fails on any page error, missing file or a match that never ends.
// --eval runs extra code in the page before the last picture (eval.jpg) and prints what it returns.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url)), args = process.argv.slice(2);
const opt = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const out = args.find(a => !a.startsWith('--')) || 'breakline-check', phone = args.includes('--phone'), secs = +opt('secs', 12); fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const missing = [];
// --base=<git rev> serves every file that differs from that revision as it is there, and hides files new since it: the
// same run measures the base and this checkout (A/B on one machine, one tool).
const base = opt('base', ''), git = (...a) => execFileSync('git', a, { cwd: root, maxBuffer: 1 << 28 });
const changed = new Set(base ? String(git('diff', '--name-only', base)).split('\n').filter(Boolean) : []), added = new Set(base ? String(git('ls-files', '--others', '--exclude-standard')).split('\n').filter(Boolean) : []);
for (const f of base ? String(git('diff', '--name-only', '--diff-filter=A', base)).split('\n').filter(Boolean) : []) added.add(f);
const server = http.createServer((q, r) => { const p = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0])));
  const rel = path.relative(root, p);
  if (base && added.has(rel)) { missing.push(q.url); r.writeHead(404).end(); return; }
  if (base && changed.has(rel)) { try { const body = git('show', `${base}:${rel}`); r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(body); } catch { r.writeHead(404).end(); } return; }
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { if (!q.url.startsWith('/favicon')) missing.push(q.url); r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(p).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const q = opt('query', ''), url = `http://127.0.0.1:${server.address().port}/breakline.html${q ? '?' + q : ''}`;
// Uncapped: on a Mac whose display sleeps, capped headless frames stop arriving altogether.
const page = await openPage({ width: phone ? 844 : 1280, height: phone ? 390 : 800, deviceScaleFactor: phone ? 2 : 1, mobile: phone, flags: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const fails = [], report = { url }; const ok = (name, pass, note = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${note ? ' · ' + note : ''}`); if (!pass) fails.push(name); };
const began = Date.now(), step = t => { at = t; if (args.includes('--verbose')) console.log(((Date.now() - began) / 1000).toFixed(1) + 's', t); }; let at = '';
const guard = setTimeout(() => { console.log('FAIL timed out after 4 minutes at: ' + at + ' · errors so far: ' + page.problems.slice(0, 4).join(' | ')); process.exit(1); }, 240e3);
try {
  await page.goto(url); let up = false;
  for (let i = 0; i < 120 && !up; i++) { await sleep(500); up = await page.evaluate('!!(window.breakline && window.breakline.start)').catch(() => false); }
  ok('the page loads', up); if (!up) throw Error('never loaded');
  // The armoured people load behind the menu: everything below is measured with them, not the box stand-ins.
  const people = await page.evaluate('window.breaklineBodies ? window.breaklineBodies.loading.then(() => window.breaklineBodies.ready()) : null');
  if (people !== null) ok('the people load', people, `${((Date.now() - began) / 1000).toFixed(1)} s`);
  step('menu picture'); await page.shot(path.join(out, 'menu.jpg')); step('starting a match');
  await page.evaluate(`breakline.start({ size: ${+opt('size', 4)} })`); step('bay picture'); await sleep(2500); await page.shot(path.join(out, 'bay.jpg')); step('whole match');
  report.match = await page.evaluate(`(() => { const t0 = performance.now(); let worst = 0, n = 0; while (breakline.phase !== 'over' && n < 60 * 60 * 30) { const t = performance.now(); breakline.tick(); worst = Math.max(worst, performance.now() - t); n++; } return { over: breakline.phase === 'over', score: [...breakline.score], rounds: breakline.round, minutes: +(n / 3600).toFixed(1), took: Math.round(performance.now() - t0), worstTick: +worst.toFixed(2) }; })()`);
  ok('a whole match plays to the end', report.match.over, JSON.stringify(report.match));
  step('the player plays');
  const mine = await page.evaluate(`(() => { const g = breakline, P = breaklineCtx.P; g.start({ size: 1 }); g.skip(0); g.tick();
    for (const f of g.fighters) if (f.bot) { f.brain.think = () => {}; f.brain.B.wantX = f.brain.B.wantZ = 0; }
    for (let i = 0; i < 90; i++) g.tick(); const me = g.me, x = me.x, z = me.z, mag = me.weapons[me.slot].mag;
    P.keys.add('w'); for (let i = 0; i < 40; i++) g.tick(); P.keys.delete('w'); const moved = Math.hypot(me.x - x, me.z - z);
    P.firePressed = P.fireHeld = true; for (let i = 0; i < 20; i++) g.tick(); P.fireHeld = false; return { bot: me.bot, moved: +moved.toFixed(2), shots: mag - me.weapons[me.slot].mag }; })()`);
  ok('the keys move the player and fire the gun', !mine.bot && mine.moved > .8 && mine.shots > 0, JSON.stringify(mine));
  step('second match'); await page.evaluate(`breakline.start({ size: ${+opt('size', 4)} }); breakline.skip(0)`); step('real frames'); await sleep(2500); await page.evaluate('breakline.perf(true); window.breaklineBodies?.stats(true)');
  await page.shot(path.join(out, 'play.jpg')); await sleep(secs * 500); await page.shot(path.join(out, 'play2.jpg')); await sleep(secs * 500);
  report.perf = await page.evaluate('breakline.perf()'); ok('frame work stays under 8 ms for 95% of frames', report.perf.work95 < 8, JSON.stringify(report.perf).slice(0, 400));
  report.bodies = await page.evaluate('window.breaklineBodies ? window.breaklineBodies.stats() : null');
  if (report.bodies) ok('posing the fighters stays under 3 ms a frame', report.bodies.poseAvg < 3, JSON.stringify(report.bodies));
  const extra = opt('eval', ''); if (extra) { report.eval = await page.evaluate(`(async () => { ${extra.includes('return') ? extra : 'return ' + extra} })()`); console.log('eval', JSON.stringify(report.eval)); await sleep(600); await page.shot(path.join(out, 'eval.jpg')); }
} catch (e) { ok('no crash', false, e.message); }
const errors = page.problems.filter(p => /^(EXC|error)/.test(p)); report.warnings = page.problems.filter(p => p.startsWith('warning')).slice(0, 10);
ok('no page errors', !errors.length, errors.slice(0, 5).join(' | ')); ok('no missing files', !missing.length, [...new Set(missing)].slice(0, 8).join(' '));
report.errors = errors; report.missing = missing; fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
clearTimeout(guard); await page.close(); server.close(); console.log(fails.length ? `${fails.length} failed` : 'all passed', '·', out); process.exit(fails.length ? 1 : 0);
