// Measures BREAKLINE with and without a splat in headless Chrome (real GPU through Metal, frame rate uncapped).
//   node tools/breakline/splat/measure.mjs <base url, e.g. http://127.0.0.1:8931> <out folder> [--query='splat=...']
//        [--phone] [--secs=10] [--label=name] [--cpu=4 (CPU slow-down with --phone)] [--headed]
// --headed: a visible window at the display's own rate (vsync, no uncapping) — the sort-stall check: frame gaps over
// 50 and 100 ms are counted (frames.stalls50, stalls100), as a sort round that stalls the page shows up as one.
// Reports to <out>/<label>.json: the machine's load average, page and splat load times, frame times (median, p95,
// p99 of the gaps between frames while a bot plays the player's seat), the frame's own work from breakline.perf(),
// Spark's sort rounds, JS heap and the GPU process's memory. Pictures: <label>-play.jpg and the fixed views <label>-<view>.jpg.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { openPage, sleep } from '../../agent/headless-chrome.mjs';
const args = process.argv.slice(2), opt = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const [base, out] = args.filter(a => !a.startsWith('--')); fs.mkdirSync(out, { recursive: true });
const phone = args.includes('--phone'), secs = +opt('secs', 10), label = opt('label', 'run'), q = opt('query', '');
// Eye and target for the fixed pictures: down the street from the west end, the arcade, the walkway, from above.
const VIEWS = process.argv.includes('--bake-views') ? [['bake-eye', '-14,1.6,4', '-8,1,0'], ['bake-low', '-4,0.9,-3', '-10,0.8,2'], ['bake-high', '-3,4.5,6', '-9,0.5,0']] : [['street', '-17,1.6,1', '10,1.4,-1'], ['arcade', '-16,1.6,-14', '0,1.5,-13'], ['walk', '-12,4.6,11', '5,3,4'], ['above', '-20,14,18', '0,0,0']];
const url = `${base}/breakline.html${q ? '?' + q : ''}`;
const rep = { label, url, phone, load: { start: os.loadavg().map(v => +v.toFixed(2)) } };
const headed = args.includes('--headed');
const page = await openPage({ width: phone ? 844 : 1280, height: phone ? 390 : 800, deviceScaleFactor: phone ? 2 : 1, mobile: phone, headless: !headed, flags: headed ? [] : ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
rep.headed = headed;
const guard = setTimeout(() => { console.log('timed out'); process.exit(1); }, 300e3);
// Resident memory (MB) of this run's Chrome by process type: the browser, the renderer (page and JS), the GPU process.
const mem = async () => {
  const rows = execFileSync('ps', ['-A', '-o', 'pid=,ppid=,rss=,command=']).toString().trim().split('\n').map(l => { const m = l.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/); return m && { pid: +m[1], ppid: +m[2], rss: +m[3], cmd: m[4] }; }).filter(Boolean);
  const mine = new Set([process.pid]), r = {}; let grew = true;
  while (grew) { grew = false; for (const p of rows) if (!mine.has(p.pid) && mine.has(p.ppid)) { mine.add(p.pid); grew = true; } }
  for (const p of rows) if (mine.has(p.pid) && p.pid !== process.pid) { const t = (p.cmd.match(/--type=([\w-]+)/) || [, 'browser'])[1]; r[t] = (r[t] || 0) + Math.round(p.rss / 1024); }
  return r;
};
try {
  if (phone) await page.send('Emulation.setCPUThrottlingRate', { rate: +opt('cpu', 4) });
  const t0 = Date.now(); await page.goto(url);
  let up = false; for (let i = 0; i < 240 && !up; i++) { await sleep(250); up = await page.evaluate('!!(window.breakline && window.breakline.start)').catch(() => false); }
  if (!up) throw Error('page never loaded');
  rep.pageMs = Date.now() - t0;
  await page.evaluate('window.breaklineBodies ? window.breaklineBodies.loading.then(() => window.breaklineBodies.ready()) : null');
  // The splat loads with ?splat=1 on desktop with Nu Apple (by default too once main.js's SPLAT_BY_DEFAULT is on), or
  // with ?splat=<url>; ?splat=0 and phones go without.
  const byDefault = /const SPLAT_BY_DEFAULT = true/.test(fs.readFileSync(new URL('../../../breakline/main.js', import.meta.url), 'utf8'));
  if (!/(^|&)splat=0\b/.test(q) && ((q.includes('splat=') && !(phone && /(^|&)splat=1\b/.test(q))) || (byDefault && !phone))) {
    let s = null; for (let i = 0; i < 480; i++) { s = await page.evaluate('window.breaklineSplat && breaklineSplat.state.loadMs').catch(() => null); if (s != null) break; await sleep(250); }
    rep.splatLoadMs = s; rep.splatReadyAfterNavMs = Date.now() - t0;
  }
  rep.memMenu = await mem();
  await page.evaluate(`breakline.start({ size: 4 }); breakline.skip(0); breakline.autoplay(true)`);
  await sleep(3000);
  // Frame gaps from requestAnimationFrame, plus breakline.perf() for the frame's own work.
  await page.evaluate(`(() => { const g = window.__gaps = []; let last = 0; (function f(t) { if (last) g.push(t - last); last = t; if (g.length < 100000) requestAnimationFrame(f); })(performance.now()); breakline.perf(true); if (window.breaklineSplat) { breaklineSplat.state.sortMs.length = 0; breaklineSplat.state.sorts = 0; } })()`);
  await sleep(secs * 500); await page.shot(path.join(out, `${label}-play.jpg`)); await sleep(secs * 500);
  rep.frames = await page.evaluate(`(() => { const g = [...window.__gaps].sort((a, b) => a - b), p = k => +g[Math.min(g.length - 1, Math.floor(g.length * k))].toFixed(2); return { n: g.length, fps: +(1000 / (g.reduce((a, b) => a + b, 0) / g.length)).toFixed(1), median: p(.5), p95: p(.95), p99: p(.99), max: p(1), stalls50: g.filter(v => v > 50).length, stalls100: g.filter(v => v > 100).length }; })()`);
  rep.perf = await page.evaluate('(({ spikes, ...r }) => r)(breakline.perf())');
  rep.splat = await page.evaluate('window.breaklineSplat ? breaklineSplat.stats() : null');
  rep.mem = await mem();
  // Fixed pictures, the same for every run: the camera is held after main.js places it (a 'frame' listener).
  for (const [name, eye, at] of VIEWS) {
    await page.evaluate(`(() => { window.__hold && window.__hold(); const c = breaklineCtx.camera; window.__hold = breaklineCtx.hooks.on('frame', () => { c.position.set(${eye}); c.lookAt(${at}); }); })()`);
    await sleep(1200); await page.shot(path.join(out, `${label}-${name}.jpg`));
  }
} catch (e) { rep.error = e.message; console.log('error', e.message); }
rep.load.end = os.loadavg().map(v => +v.toFixed(2));
rep.problems = page.problems.filter(p => /^(EXC|error)/.test(p)).slice(0, 8);
fs.writeFileSync(path.join(out, `${label}.json`), JSON.stringify(rep, null, 1));
console.log(JSON.stringify({ label, load: rep.load, pageMs: rep.pageMs, splatLoadMs: rep.splatLoadMs, frames: rep.frames, work: rep.perf && [rep.perf.workAvg, rep.perf.work95], calls: rep.perf?.calls, splat: rep.splat && { n: rep.splat.splats, sorts: rep.splat.sorts, sort50: rep.splat.sort50, sort95: rep.splat.sort95, heap: rep.splat.heapMB }, mem: rep.mem, problems: rep.problems }));
clearTimeout(guard); await page.close(); process.exit(0);
