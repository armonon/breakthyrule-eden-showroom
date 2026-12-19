// node tools/performance/profile-frames.mjs <url>/showroom.html <outDir> [--match] [--phone] [--secs=8]
// node tools/performance/profile-frames.mjs <url>/breakline.html?map=nuapple <outDir> [--phone] [--secs=8]   (BREAKLINE: menu, then a 4v4 match)
// Headless Chrome on the real GPU with the frame cap lifted: measures frame times (median, p95, p99, worst, spikes over
// 33 ms), draw calls and triangles, and a CPU profile of the JS that ran, summed by function (self time).
// Eden first (standing, then walking and turning); with --match also an open match against bots.
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { tempDir, adopt } from '../agent/chrome-profile.mjs';
const args = process.argv.slice(2), breakline = /breakline\.html/.test(args.find(a => !a.startsWith('--')) || ''), match = args.includes('--match'), phone = args.includes('--phone');
const secs = +(args.find(a => a.startsWith('--secs='))?.split('=')[1] || 8);
const [url = 'http://127.0.0.1:8779/showroom.html', out = '/tmp/eden-perf'] = args.filter(a => !a.startsWith('--'));
fs.mkdirSync(out, { recursive: true });
setTimeout(() => { console.log('WATCHDOG: gave up', problems.slice(0, 5)); try { chrome.kill(); } catch {} process.exit(2); }, 420000).unref?.();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 12000 + Math.floor(Math.random() * 3000), profile = tempDir('eden-perf-').dir;
const [W, H, DPR] = phone ? [844, 390, 3] : [1600, 900, 2];
const chrome = spawn(process.env.CHROME_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${W},${H}`, '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal', '--disable-gpu-vsync', '--disable-frame-rate-limit', '--no-first-run', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' }); adopt(profile, chrome);
let page; for (let i = 0; i < 150 && !page; i++) { try { page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page'); } catch {} await sleep(200); }
const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r, { once: true }));
let nextId = 1; const pending = new Map(), problems = [];
ws.addEventListener('message', e => { const m = JSON.parse(e.data), p = pending.get(m.id); if (p) { pending.delete(m.id); m.error ? p.reject(Error(m.error.message)) : p.resolve(m.result); return; }
  if (m.method === 'Runtime.exceptionThrown') problems.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300)); });
const send = (method, params = {}) => { const id = nextId++; ws.send(JSON.stringify({ id, method, params })); return new Promise((res, rej) => pending.set(id, { resolve: res, reject: rej })); };
const ev = async x => { const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw Error((r.exceptionDetails.exception?.description || '').slice(0, 400)); return r.result.value; };
await send('Page.enable'); await send('Runtime.enable'); await send('Profiler.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: DPR, mobile: phone });
await send('Page.navigate', { url });
const t0 = Date.now(); for (;;) { await sleep(500); if (await ev(breakline ? `!!(window.breakline?.start&&window.breakline.mapReady)` : `!!window.breakThyRuleShowroom?.getState?.()?.ready`).catch(() => false)) break; if (Date.now() - t0 > 240000) throw Error('never ready'); }
const ready = (Date.now() - t0) / 1000;
if (breakline) await ev(`window.breaklineBodies?.loading?.then(()=>breaklineBodies.ready())`).catch(() => {});
await ev(breakline ? `window.S={renderer:()=>breaklineCtx.renderer};0` : `window.S=breakThyRuleShowroom;document.querySelectorAll('dialog[open]').forEach(d=>d.close());0`);
const key = (k, down) => ev(`document.dispatchEvent(new KeyboardEvent('${down ? 'keydown' : 'keyup'}',{key:'${k}',code:'Key${k.toUpperCase()}',bubbles:true}));0`);
// Records frames in the page: rAF deltas, and the renderer's draw calls.
const record = s => ev(`new Promise(res=>{const d=[];let last=0,end=performance.now()+${s * 1000},calls=0,tris=0,n=0;const r=S.renderer?.()||window.__edenRenderer;
 (function f(t){if(last)d.push(t-last);last=t;const i=r?.info?.render;if(i){calls+=i.calls;tris+=i.triangles;n++;}if(t<end)requestAnimationFrame(f);else res({d,calls:n?calls/n:null,tris:n?tris/n:null});})(performance.now());})`);
function stats(d) { const s = [...d].sort((a, b) => a - b), q = p => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  return { frames: d.length, fps: +(1000 / (d.reduce((a, b) => a + b, 0) / d.length)).toFixed(1), med: +q(.5).toFixed(2), p95: +q(.95).toFixed(2), p99: +q(.99).toFixed(2), worst: +s.at(-1).toFixed(1), over33: d.filter(x => x > 33).length, over50: d.filter(x => x > 50).length }; }
function top(prof, n = 40) { const self = new Map(), byId = new Map(prof.nodes.map(x => [x.id, x])); const dt = prof.timeDeltas; let total = 0;
  prof.samples.forEach((id, i) => { const nd = byId.get(id), c = nd.callFrame, k = `${c.functionName || '(anon)'} ${c.url.split('/').pop()}:${c.lineNumber + 1}`; const t = (dt[i] || 0) / 1000; total += t; self.set(k, (self.get(k) || 0) + t); });
  const files = new Map(); for (const [k, v] of self) { const f = k.split(' ').pop().split(':')[0] || '(native)'; files.set(f, (files.get(f) || 0) + v); }
  const sort = m => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, +v.toFixed(1), +(100 * v / total).toFixed(1) + '%']);
  // Inclusive time per function and, for the costly native calls, which game function called them.
  const parent = new Map(); for (const x of prof.nodes) for (const c of x.children || []) parent.set(c, x.id);
  const name = nd => { const c = nd.callFrame; return `${c.functionName || '(anon)'} ${c.url.split('/').pop().split('?')[0]}:${c.lineNumber + 1}`; };
  const incl = new Map(), callers = new Map();
  prof.samples.forEach((id, i) => { const t = (dt[i] || 0) / 1000, seen = new Set(); let nd = byId.get(id), leaf = nd, firstGame = null;
    while (nd) { const k = name(nd); if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) || 0) + t); }
      if (!firstGame && nd.callFrame.url && !/three\.(min|module)/.test(nd.callFrame.url) && nd !== leaf) firstGame = k; nd = byId.get(parent.get(nd.id)); }
    const lk = name(leaf); if (!leaf.callFrame.url || /three/.test(leaf.callFrame.url)) { const m = callers.get(lk) || new Map(); m.set(firstGame || '?', (m.get(firstGame || '?') || 0) + t); callers.set(lk, m); } });
  const inclTop = [...incl].filter(([k]) => !/three|^\(|^ :|^\(anon\) :/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 45).map(([k, v]) => [k, +v.toFixed(0)]);
  const callTop = [...callers].sort((a, b) => [...b[1].values()].reduce((x, y) => x + y) - [...a[1].values()].reduce((x, y) => x + y)).slice(0, 14).map(([k, m]) => [k, [...m].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c, v]) => c + ' ' + v.toFixed(0))]);
  return { totalMs: +total.toFixed(0), functions: sort(self), files: sort(files).slice(0, 25), inclusive: inclTop, callers: callTop }; }
async function phase(name, during) {
  await send('Profiler.setSamplingInterval', { interval: 200 }); await send('Profiler.start');
  const rec = record(secs); const job = during?.(); const r = await rec; await job;
  const { profile: prof } = await send('Profiler.stop');
  const res = { name, ...stats(r.d), calls: r.calls && Math.round(r.calls), tris: r.tris && Math.round(r.tris), cpu: top(prof) };
  fs.writeFileSync(`${out}/${name}.json`, JSON.stringify(res, null, 1));
  console.log(name, JSON.stringify({ ...res, cpu: undefined }), '\n top:', res.cpu.functions.slice(0, 14).map(x => x.join(' ')).join('\n  '), '\n files:', res.cpu.files.slice(0, 10).map(x => x.join(' ')).join(' | '));
  return res; }
console.log('ready in', ready, 's');
// Fixed resolution while measuring: adaptive resolution would read uncapped frames as slow and keep resizing.
await ev(`window.edenQuality&&(window.edenQuality.frame=()=>{});0`);
// --cpu: a tiny drawing buffer, so the GPU costs next to nothing and what is left is the main thread's own time.
if (args.includes('--cpu')) await ev(`S.renderer().setPixelRatio(.35);0`);
const ablate = args.includes('--ablate') ? fs.readFileSync(new URL('./ablate.js', import.meta.url), 'utf8') : null;
await sleep(4000);
if (breakline) {
  // BREAKLINE: the menu over the map, then a 4v4 match from the moment the bays open (the player stands, turning
  // slowly; the bots fight). breakline.perf() is the game's own split of each frame's work.
  await phase('bl-menu');
  await ev(`breakline.start({size:4});breakline.skip(0);0`); await sleep(3000); await ev(`breakline.perf(true);0`);
  const res = await phase('bl-match', async () => { for (let i = 0; i < secs * 4; i++) { await ev(`breakline.look(${(i * .05).toFixed(2)},0);0`).catch(() => {}); await sleep(250); } });
  const perf = await ev(`breakline.perf()`); fs.writeFileSync(`${out}/bl-perf.json`, JSON.stringify(perf, null, 1)); console.log('breakline.perf', JSON.stringify(perf).slice(0, 600));
  console.log('problems', problems.slice(0, 8)); chrome.kill(); await sleep(800); process.exit(0);
}
await phase('eden-stand');
if (ablate) console.log('ablate eden', await ev(ablate));
await phase('eden-walk', async () => { await key('w', true); for (let i = 0; i < secs * 4; i++) { await ev(`S.look?.(${i % 16 < 8 ? .08 : -.08},0);0`).catch(() => {}); await sleep(250); } await key('w', false); });
if (match) {
  for (let i = 0; i < 40 && !(await ev(`!!S.battle?.()?.active?.()`).catch(() => false)); i++) { await ev(`document.getElementById('battle-launch')?.click();0`).catch(() => {}); await sleep(3000); }
  for (let i = 0; i < 200 && !(await ev(`S.battle().active()&&!S.worlds().loading()`).catch(() => false)); i++) await sleep(500);
  await ev(`S.battle()._debug.god?.();0`).catch(() => {}); await sleep(5000);
  if (ablate) console.log('ablate match', await ev(ablate));
  await phase('match', async () => { await key('w', true); for (let i = 0; i < secs * 4; i++) { await ev(`S.look?.(${i % 12 < 6 ? .1 : -.1},0);0`).catch(() => {}); await sleep(250); } await key('w', false); });
}
console.log('problems', problems.slice(0, 8));
chrome.kill(); await sleep(800); fs.rmSync(profile, { recursive: true, force: true }); process.exit(0);
