// node tools/performance/all-modes.mjs <origin> <outDir> [--only=valley,cowninja] [--phone] [--secs=12] [--slow=4]
// --slow=N makes the main thread N times slower once play has begun (a mid-range phone is about 4): `work` is then the
// time a phone's processor would need per frame, and must stay well under 16.7 ms.
// One health check for every mode, one after the other: bytes and requests to load, time until it can be played, errors
// and missing files, then frame times with the frame cap off, the main thread's own work per frame, draw calls, and the
// functions that cost most. Draw calls are counted at the WebGL context, so it works for every renderer.
import fs from 'node:fs';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const args = process.argv.slice(2), phone = args.includes('--phone'), opt = n => args.find(a => a.startsWith(`--${n}=`))?.split('=')[1];
const [origin = 'http://127.0.0.1:8779', out = '/tmp/eden-modes'] = args.filter(a => !a.startsWith('--')), secs = +(opt('secs') || 12), only = opt('only')?.split(',');
fs.mkdirSync(out, { recursive: true });
const click = text => `(()=>{const b=[...document.querySelectorAll('button,a')].find(x=>x.offsetParent&&${text}.test(x.textContent.trim()));b?.click();return b?b.textContent.trim().slice(0,40):null;})()`;
const pick = id => `document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.getElementById('play-launch').click();document.querySelector('.play-item[data-id=${id}]').click();1`;
const MODES = {
  eden: { url: '/showroom.html', ready: `!!window.breakThyRuleShowroom?.getState?.()?.ready`, start: `document.querySelectorAll('dialog[open]').forEach(d=>d.close());1` },
  nuapple: { url: '/showroom.html', ready: `!!window.breakThyRuleShowroom?.getState?.()?.ready&&!!document.getElementById('play-launch')`, start: pick('battle'), playing: `document.body.classList.contains('battle-on')&&!!document.querySelector('#world-loading')?.hidden` },
  jester: { url: '/showroom.html', ready: `!!window.breakThyRuleShowroom?.getState?.()?.ready&&!!document.getElementById('play-launch')`, start: pick('jester'), playing: `document.body.classList.contains('fight-night')` },
  hoops: { url: '/showroom.html', ready: `!!window.breakThyRuleShowroom?.getState?.()?.ready&&!!document.getElementById('play-launch')`, start: pick('hoops'), playing: `document.body.classList.contains('hoops-playing')` },
  breakline: { url: '/breakline.html', ready: `!!window.breakline?.start`, start: `breakline.start();1` },
  cowninja: { url: '/cowninja.html', ready: `!!window.cowNinja?.state&&[...document.querySelectorAll('button')].some(b=>b.offsetParent&&/^play/i.test(b.textContent.trim()))`, start: click('/^play/i') },
  valley: { url: '/valley.html?new&seed=7', ready: `!!window.Valley`, start: click('/begin|start|play|enter|wake/i') },
  openworld: { url: '/open-world.html', ready: `!!window.openWorld?.stats`, start: click('/play|enter|start/i') },
  expedition: { url: '/expedition.html', ready: `!!window.breakThyRuleExpedition`, start: click('/play|enter|start|begin|solo/i') },
};
const count = `(()=>{const P=WebGL2RenderingContext.prototype;window.__draws=0;for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements']){const f=P[k];P[k]=function(...a){window.__draws++;return f.apply(this,a);};}
 window.__work=[];const raf=window.requestAnimationFrame.bind(window);let cur=-1,sum=0;window.requestAnimationFrame=cb=>raf(t=>{const a=performance.now();try{cb(t);}finally{const d=performance.now()-a;if(t!==cur){if(cur>=0)window.__work.push(sum);cur=t;sum=0;}sum+=d;}});})()`;
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1) : null; };
function top(prof) { const by = new Map(prof.nodes.map(n => [n.id, n])), self = new Map(); let total = 0, idle = 0;
  prof.samples.forEach((id, i) => { const c = by.get(id).callFrame, t = (prof.timeDeltas[i] || 0) / 1000, k = `${c.functionName || '(anon)'} ${c.url.split('/').pop().split('?')[0]}:${c.lineNumber + 1}`; if (/^\((idle|program)\)/.test(k)) { idle += t; return; } total += t; self.set(k, (self.get(k) || 0) + t); });
  return { busyMs: Math.round(total), busy: +(100 * total / (total + idle)).toFixed(0) + '%', top: [...self].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([k, v]) => `${(100 * v / total).toFixed(1)}% ${k}`) }; }
const all = {};
for (const [name, m] of Object.entries(MODES)) {
  if (only && !only.includes(name)) continue;
  // Frame cap off: with the Mac's display asleep a capped headless browser gets no frames at all.
  const p = await openPage({ ...(phone ? { width: 844, height: 390, deviceScaleFactor: 3, mobile: true } : { width: 1440, height: 810, deviceScaleFactor: 2 }), flags: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  const r = all[name] = { url: m.url }, kinds = {}, types = new Map(), missing = []; let bytes = 0, reqs = 0;
  try { await Promise.race([(async () => {
    p.on('Network.responseReceived', e => { types.set(e.requestId, [e.type, e.response.url]); reqs++; if (e.response.status >= 400) missing.push(`${e.response.status} ${new URL(e.response.url).pathname}`); });
    p.on('Network.loadingFinished', e => { bytes += e.encodedDataLength; const [t, u] = types.get(e.requestId) || ['Other', '']; kinds[t] = (kinds[t] || 0) + e.encodedDataLength; (r.big ??= []).push([+(e.encodedDataLength / 1e6).toFixed(2), u.split('/').slice(3).join('/').split('?')[0]]); });
    await p.send('Network.enable'); await p.send('Network.setCacheDisabled', { cacheDisabled: true }); await p.send('Page.addScriptToEvaluateOnNewDocument', { source: count });
    const t0 = Date.now(); await p.goto(origin + m.url);
    for (;;) { if (await p.evaluate(m.ready).catch(() => false)) break; if (Date.now() - t0 > 150000) throw Error('never ready'); await sleep(250); }
    r.readyS = +((Date.now() - t0) / 1000).toFixed(1); r.readyMB = +(bytes / 1e6).toFixed(1);
    await p.shot(`${out}/${name}-menu.jpg`); r.clicked = await p.evaluate(m.start); for (let i = 0; m.playing && i < 160 && !await p.evaluate(m.playing).catch(() => false); i++) await sleep(300);
    await sleep(9000); if (opt('slow')) { await p.send('Emulation.setCPUThrottlingRate', { rate: +opt('slow') }); await sleep(4000); } await p.shot(`${out}/${name}-play.jpg`);
    // How fast this machine is right now: a fixed sum, timed before and after. `norm` is the work per frame corrected to the
    // machine these numbers were first taken on, so two runs can be compared though the computer was busier in one.
    const cal = () => p.evaluate(`(()=>{const v=[];for(let k=0;k<9;k++){const t=performance.now(),a=new Float32Array(4096);let x=1.1;for(let i=0;i<2e6;i++){x=x*1.0000001+a[i&4095]*.5;a[(i*7)&4095]=x;}v.push(performance.now()-t);}return v.sort((a,b)=>a-b)[4];})()`);
    const cal0 = await cal();
    await p.send('Profiler.enable'); await p.send('Profiler.setSamplingInterval', { interval: 500 }); await p.send('Profiler.start');
    const f = await p.evaluate(`new Promise(res=>{const d=[];let last=0;__draws=0;__work.length=0;const end=performance.now()+${secs * 1000};(function f(t){if(last)d.push(t-last);last=t;t<end?requestAnimationFrame(f):res({d,draws:__draws,work:__work});})(performance.now());})`);
    const { profile } = await p.send('Profiler.stop'); fs.writeFileSync(`${out}/${name}.cpuprofile`, JSON.stringify(profile));
    Object.assign(r, { fps: +(1000 * f.d.length / f.d.reduce((a, b) => a + b, 0)).toFixed(1), gap: { med: q(f.d, .5), p95: q(f.d, .95), worst: q(f.d, 1), over33: f.d.filter(x => x > 34).length }, work: { med: q(f.work, .5), p95: q(f.work, .95), worst: q(f.work, 1) }, draws: Math.round(f.draws / Math.max(1, f.d.length)), cpu: top(profile) });
    r.cal = +((cal0 + await cal()) / 2).toFixed(1); r.norm = +(r.work.med * 14 / r.cal).toFixed(1);
    r.heapMB = await p.evaluate(`Math.round(performance.memory.usedJSHeapSize/1e6)`);
  })(), sleep(240000).then(() => { throw Error('took over 4 minutes'); })]); } catch (e) { r.error = e.message.slice(0, 300); await p.shot(`${out}/${name}-error.jpg`).catch(() => {}); }
  Object.assign(r, { totalMB: +(bytes / 1e6).toFixed(1), requests: reqs, kindsMB: Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, +(v / 1e6).toFixed(1)])), big: (r.big || []).sort((a, b) => b[0] - a[0]).slice(0, 8), missing: [...new Set(missing)].slice(0, 12), problems: [...new Set(p.problems)].slice(0, 8) });
  await p.close().catch(() => {}); fs.writeFileSync(`${out}/${name}.json`, JSON.stringify(r, null, 1)); console.log(name, JSON.stringify(r, null, 1));
}
process.exit(0);
