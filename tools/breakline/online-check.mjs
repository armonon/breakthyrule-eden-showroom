// Two real browsers play one BREAKLINE round together on a local Break Thy Rule server, with a simulated delay on each
// side of the connection. Starts the server itself on a free port and a throw-away data folder (never any other server).
//   node tools/breakline/online-check.mjs <output folder> [--delay=80] [--secs=40] [--map=nuapple] [--throttle=4] [--busy=4]
// --throttle slows both pages' CPU that many times (DevTools CPU throttling), --busy starts that many busy-loop processes for
// the length of the run (a loaded machine: late frames, late snapshots, uneven ticks on the server).
// Reports: both joined one room, both were seated and saw each other, every movement correction (how often, how big),
// ping and kB/s the page received, how much of a core the server used, and pictures of both screens.
import { spawn } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url)), args = process.argv.slice(2);
const opt = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const out = args.find(a => !a.startsWith('--')) || 'breakline-online', delay = +opt('delay', 80), secs = +opt('secs', 40), map = opt('map', 'nuapple'), throttle = +opt('throttle', 1), busy = +opt('busy', 0);
fs.mkdirSync(out, { recursive: true });
const port = await new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const data = tempDir('bl-online-').dir;
const srv = spawn(process.execPath, ['server/eden-server.mjs', '--port', String(port), '--host', '127.0.0.1', '--data', data], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] }); adopt(data, srv);
let srvLog = ''; srv.stdout.on('data', d => srvLog += d); srv.stderr.on('data', d => srvLog += d);
import { execSync } from 'node:child_process';
import { tempDir, adopt } from '../agent/chrome-profile.mjs';
const cpu = () => { const s = execSync(`ps -o cputime= -p ${srv.pid}`).toString().trim().split(/[:.]/).map(Number); return s.length === 3 ? s[0] * 60 + s[1] + s[2] / 100 : s[0] * 3600 + s[1] * 60 + s[2]; };
const url = `http://127.0.0.1:${port}/breakline.html?map=${map}`;
const fails = [], ok = (name, pass, note = '') => { console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}${note ? ' · ' + note : ''}`); if (!pass) fails.push(name); };
// Every message to and from the server waits `delay` ms, in order.
const lag = `(() => { const D = ${delay}, W = window.WebSocket; window.WebSocket = function (u, p) { const w = new W(u, p), fake = { readyState: 0, send(d) { setTimeout(() => w.send(d), D); }, close() { w.close(); }, get bufferedAmount() { return 0; } };
  const q = [], run = () => {}; w.onopen = () => { fake.readyState = 1; setTimeout(() => fake.onopen && fake.onopen(), D); }; w.onmessage = e => setTimeout(() => fake.onmessage && fake.onmessage({ data: e.data }), D);
  w.onclose = e => setTimeout(() => { fake.readyState = 3; fake.onclose && fake.onclose(e); }, D); w.onerror = e => fake.onerror && fake.onerror(e); return fake; }; window.WebSocket.OPEN = 1; })()`;
const pages = [], burners = [];
const stopBurners = () => { for (const b of burners) try { b.kill('SIGKILL'); } catch { } burners.length = 0; };
process.on('exit', stopBurners);
const guard = setTimeout(() => { console.log('FAIL timed out'); srv.kill(); process.exit(1); }, (secs + 420) * 1000);
try {
  for (let i = 0; i < 2; i++) {
    const page = await openPage({ width: 480, height: 300 });
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: lag });
    if (throttle > 1) await page.send('Emulation.setCPUThrottlingRate', { rate: throttle });
    // Each person is a different visitor look, so what the other browser draws can be told apart.
    await page.send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('btr-breakline-look-v1', JSON.stringify({ preset: 'v${i + 1}' })); } catch {}` });
    await page.goto(url); let up = false;
    for (let k = 0; k < 120 && !up; k++) { await sleep(500); up = await page.evaluate('!!(window.breakline && window.breakline.start && document.getElementById("online"))').catch(() => false); }
    ok(`page ${i + 1} loads`, up); if (!up) throw Error('never loaded');
    await page.evaluate('window.breaklineBodies ? window.breaklineBodies.loading.then(() => window.breaklineBodies.ready()) : null');
    pages.push(page);
  }
  for (let i = 0; i < busy; i++) burners.push(spawn(process.execPath, ['-e', 'for(;;){}'], { stdio: 'ignore' }));
  const cpu0 = cpu(), t0 = Date.now();
  for (const [i, p] of pages.entries()) { await p.evaluate(`document.getElementById('online').click()`); await sleep(1500); }
  const joined = async p => p.evaluate(`(async () => { for (let i = 0; i < ${100 * Math.max(1, throttle)}; i++) { const n = window.breaklineNet; if (n?.active && n.snaps > 3) return { room: n.room, you: breakline.me.id, team: breakline.me.team }; await new Promise(r => setTimeout(r, 200)); } return null; })()`);
  const j = await Promise.all(pages.map(joined));
  ok('both browsers are in a room', j[0] && j[1], JSON.stringify(j)); ok('quick join put them in one room', j[0]?.room && j[0].room === j[1]?.room);
  ok('they are in different seats', j[0] && j[1] && j[0].you !== j[1].you);
  // Play: both run about, look around and fire; page 2 turns the other way.
  const drive = (p, k) => p.evaluate(`(async () => { const P = breaklineCtx.P, t0 = Date.now(), end = t0 + ${secs * 1000}, hard = t0 + 300000; let n = 0, seen = 0; window.inside = 0; window.samples = 0;
    const boxes = breakline.layout().boxes, bad = (x, y, z) => boxes.some(b => !(b.kind === 'barrier' && !b.up) && x > b.minX + .08 && x < b.maxX - .08 && z > b.minZ + .08 && z < b.maxZ - .08 && y + .9 > (b.minY || 0) + .05 && y + .9 < b.maxY - .05);
    while (Date.now() < hard && (Date.now() < end || breakline.score[0] + breakline.score[1] < 1)) { n++; const phase = Math.floor(n / 25) % 4; P.keys.clear(); P.keys.add(['w', 'w', 'a', 'd'][phase]); if (n % 9 === 0) P.keys.add('shift'); if (n % 40 === 0) P.keys.add(' ');
      P.look.yaw += (${k} ? -1 : 1) * .05 * Math.sin(n / 15); P.fireHeld = n % 60 < 8; P.firePressed = n % 60 === 0; if (n % 45 === 20) P.reloadPressed = true; const m = breakline.me; if (m.alive && breakline.phase === 'live') { window.samples++; if (bad(m.x, m.y, m.z)) window.inside++; } if (n % 5 === 0) (window.trail ||= []).push([n, +m.x.toFixed(1), +m.y.toFixed(1), +m.z.toFixed(1)]);
      await new Promise(r => setTimeout(r, 100)); }
    P.keys.clear(); P.fireHeld = false; return true; })()`);
  // Pictures: both run at each other down the hall for a few seconds, so the other one is on screen.
  await Promise.all(pages.map(p => p.evaluate(`(async () => { const P = breaklineCtx.P, me = breakline.me; while (breakline.phase !== 'live') await new Promise(r => setTimeout(r, 200)); P.look.yaw = me.team ? -Math.PI / 2 : Math.PI / 2; P.look.pitch = 0; P.keys.clear(); P.keys.add('w'); P.keys.add('shift'); await new Promise(r => setTimeout(r, 7000)); const r = { pitch: P.look.pitch, yaw: P.look.yaw, pos: [me.x, me.y, me.z].map(v => +v.toFixed(1)), launch: !!me.launch, air: me.air, phase: breakline.phase, cam: breaklineCtx.camera.position.toArray().map(v => +v.toFixed(1)), corr: P.corr }; P.keys.clear(); return r; })()`).then(r => console.log('MEET', JSON.stringify(r)))));
  for (const [i, p] of pages.entries()) await p.shot(path.join(out, `meet${i + 1}.jpg`));
  const driving = pages.map((p, k) => drive(p, k)); await sleep(secs * 500); for (const [i, p] of pages.entries()) await p.shot(path.join(out, `browser${i + 1}.jpg`));
  await Promise.all(driving);
  const stats = await Promise.all(pages.map(p => p.evaluate(`(() => { const n = window.breaklineNet, g = breakline; return { status: n.status, ping: n.ping, kbps: n.kbps, snaps: n.snaps, fixes: n.fixes, why: n.why || {}, maxFix: +n.maxFix.toFixed(2), avgFix: +(n.sumFix / Math.max(1, n.fixes)).toFixed(3), phase: g.phase, round: g.round, score: [...g.score], alive: g.fighters.filter(f => f.alive).length, humans: g.fighters.filter(f => !f.bot).length,
    peers: g.fighters.filter(f => !f.bot && f !== g.me).map(f => [+f.x.toFixed(1), +f.z.toFixed(1)]), me: [+g.me.x.toFixed(1), +g.me.z.toFixed(1)], log: (n.log || []).slice(-12), big: n.big || [], trail: (window.trail || []).filter(t => t[2] > 1.5).slice(0, 12), ammo: g.me.weapons.map(w => [w.kind, w.mag, w.reserve]), looks: { mine: window.breaklineBodies?.looks.of(g.me)?.key, seen: g.fighters.filter(f => !f.bot && f !== g.me).map(f => f.fig?.look) }, inside: window.inside, samples: window.samples, wins: g.score[0] + g.score[1] }; })()`)));
  stopBurners(); const cpu1 = cpu(), wall = (Date.now() - t0) / 1000;
  console.log(JSON.stringify(stats.map(s => ({ ...s, log: undefined }))));
  if (stats.some(s => s.big.length || s.trail.length)) console.log('BIG', JSON.stringify(stats.map(s => ({ big: s.big, trail: s.trail }))));
  if (args.includes('--log')) console.log(JSON.stringify(stats.map(s => s.log)));
  ok('a round ended with a winner, and both browsers agree on the score', stats.every(s => s.wins >= 1) && stats[0].score.join() === stats[1].score.join(), JSON.stringify(stats.map(s => [s.round, s.score])));
  ok('nobody was ever inside a box', stats.every(s => s.inside === 0 && s.samples > 50), stats.map(s => `${s.inside}/${s.samples}`).join(' '));
  ok('corrections: none over 2 m', stats.every(s => s.maxFix <= 2), stats.map(s => s.maxFix).join(' / '));
  ok('corrections: average under 0.3 m', stats.every(s => s.avgFix < .3), stats.map(s => s.avgFix).join(' / '));
  // Small drift (6 to 25 cm, fixed at most every 0.4 s and blended away) is counted apart from real misses.
  const misses = s => s.fixes - (s.why.drift || 0);
  ok('corrections other than small drift are rare (under 6 a minute)', stats.every(s => misses(s) / wall * 60 < 6), stats.map(s => `${misses(s)} (+${s.why.drift || 0} drift) in ${wall.toFixed(0)} s`).join(' / '));
  ok('ammo is sane (within the magazine, never negative)', stats.every(s => s.ammo.every(([k, m, r]) => m >= 0 && r >= 0 && m <= 40 && r <= 180)), JSON.stringify(stats.map(s => s.ammo)));
  ok('each browser sees both people', stats.every(s => s.humans === 2));
  ok('each browser draws the look the other one chose', stats[0].looks.mine === 'pre:v1' && stats[1].looks.mine === 'pre:v2' && stats[0].looks.seen[0] === stats[1].looks.mine && stats[1].looks.seen[0] === stats[0].looks.mine, JSON.stringify(stats.map(s => s.looks)));
  ok('each sees the other where the other is (within 3 m)', Math.hypot(stats[0].peers[0][0] - stats[1].me[0], stats[0].peers[0][1] - stats[1].me[1]) < 3 && Math.hypot(stats[1].peers[0][0] - stats[0].me[0], stats[1].peers[0][1] - stats[0].me[1]) < 3, `${JSON.stringify(stats.map(s => [s.me, s.peers[0]]))}`);
  ok('snapshots arrive about 20 a second', stats.every(s => s.snaps > secs * 12));
  ok('under 25 kB/s to each player', stats.every(s => s.kbps < 25), stats.map(s => s.kbps).join(' / '));
  ok('the ping shown is about twice the delay', stats.every(s => s.ping >= delay * 1.6 && s.ping < delay * 4), stats.map(s => s.ping).join(' / '));
  const share = (cpu1 - cpu0) / wall; ok('the server stays under 10% of a core (two people, six bots)', share < .1, `${(share * 100).toFixed(1)}% over ${wall.toFixed(0)} s (includes the page serving)`);
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ delay, secs, throttle, busy, joined: j, stats, serverCpuShare: share, srvLog: srvLog.slice(-2000) }, null, 1));
  const errors = pages.flatMap((p, i) => p.problems.filter(x => /^(EXC|error)/.test(x)).map(x => `p${i + 1}: ${x}`)); ok('no page errors', !errors.length, errors.slice(0, 4).join(' | '));
} catch (e) { ok('no crash', false, e.message); }
clearTimeout(guard); stopBurners();
for (const p of pages) await p.close().catch(() => { });
srv.kill('SIGTERM'); try { fs.rmSync(data, { recursive: true, force: true, maxRetries: 5 }); } catch { }
console.log(fails.length ? `${fails.length} failed` : 'all passed', '·', out); process.exit(fails.length ? 1 : 0);
