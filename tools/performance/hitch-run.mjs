// node tools/performance/hitch-run.mjs <url>/showroom.html [--match] [--phone] [--museum | --museum-only]
// --museum adds (before the district) a walk up to the museum pavilion, through its door, round Hall A, Gallery One and Hall B, and back out.
// Plays the way a person would, at the display's own frame rate: Eden on foot, then (with --match) an open match.
// Collects every frame over 25 ms and what the perf HUD saw change in it (shader compile, texture upload, GC,
// resolution change), plus how the adaptive resolution settled.
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const args = process.argv.slice(2), match = args.includes('--match'), phone = args.includes('--phone'), museumRun = args.includes('--museum') || args.includes('--museum-only'), museumOnly = args.includes('--museum-only');
const [url = 'http://127.0.0.1:8779/showroom.html'] = args.filter(a => !a.startsWith('--'));
const p = await openPage(phone ? { width: 844, height: 390, deviceScaleFactor: 3, mobile: true } : { width: 1512, height: 900, deviceScaleFactor: 2 });
const t0 = Date.now(); await p.goto(url); await p.ready(); const readyS = (Date.now() - t0) / 1000;
await p.evaluate(`window.S=breakThyRuleShowroom;document.querySelectorAll('dialog[open]').forEach(d=>d.close());window.__spk=[];window.__frames=[];
 (function f(t){(window.__frames).push(t);requestAnimationFrame(f);})(performance.now());0`);
const all = []; let seenAt = new Set();
async function collect(tag) { const r = await p.evaluate(`JSON.stringify(S.perf?.()?.spikes||[])`).catch(() => '[]');
  for (const s of JSON.parse(r)) { const k = s.at + ':' + s.ms; if (seenAt.has(k)) continue; seenAt.add(k); all.push({ tag, ...s }); } }
const key = (k, down, code) => p.evaluate(`document.dispatchEvent(new KeyboardEvent('${down ? 'keydown' : 'keyup'}',{key:'${k}',code:'${code || 'Key' + k.toUpperCase()}',bubbles:true}));0`);
async function walk(tag, secs) { await key('w', true); for (let i = 0; i < secs * 2; i++) { if (i % 6 === 2) await key('Shift', true, 'ShiftLeft'); if (i % 6 === 5) await key('Shift', false, 'ShiftLeft');
    await p.evaluate(`S.turn?.(${i % 10 < 5 ? .25 : -.25});0`).catch(() => {}); await sleep(500); if (i % 4 === 3) await collect(tag); } await key('w', false); await collect(tag); }
function frameStats(d) { const s = [...d].sort((a, b) => a - b), q = x => +s[Math.floor(x * (s.length - 1))].toFixed(1); return { frames: d.length, med: q(.5), p95: q(.95), p99: q(.99), over25: d.filter(x => x > 25).length, over50: d.filter(x => x > 50).length }; }
async function frames() { const t = await p.evaluate(`(()=>{const f=window.__frames;window.__frames=[];return f;})()`); const d = []; for (let i = 1; i < t.length; i++) d.push(t[i] - t[i - 1]); return frameStats(d.filter(x => x < 1000)); }
await sleep(3000); await frames();
const eden = museumOnly ? null : (await walk('eden', 20), await frames());
// The museum door is at (-9, -1) facing east; its world is built 1000 m west and turned half round (museum.js), so
// Hall A runs west from x = -1010 and Gallery One south (-z) from z = -5.6 at x = -1014 to Hall B (z -46 to -64).
const at = () => p.evaluate(`(()=>{const t=S._player().targetPosition,i=S.renderer().info;return [t.x,t.z,!!S.museum()?.inside(t),i.programs.length,i.memory.textures];})()`);
// at(): x, z, inside the museum, shader programs and textures so far (the trail lists them after every leg).
// Walks (W held) facing yaw until stop([x,z,inside]) or secs; a turn is a teleport where you stand (snap [x,z] lines
// it up), facing the new way.
async function walkUntil(tag, yaw, stop, secs, run, snap = []) { let [x, z] = await at(); x = snap[0] ?? x; z = snap[1] ?? z; await p.evaluate(`S.teleport(${x},${z},${yaw});0`);
  await key('w', true); if (run) await key('Shift', true, 'ShiftLeft'); const end = Date.now() + secs * 1000; let n = 0;
  while (Date.now() < end) { await sleep(150); if (stop(await at())) break; if (++n % 12 === 0) await collect(tag); }
  if (run) await key('Shift', false, 'ShiftLeft'); await key('w', false); await collect(tag); trail.push([tag, ...(await at()).map(v => typeof v === 'number' ? +v.toFixed(1) : v)]); }
const trail = [];
let museumF = null;
if (museumRun) {
  // From 30 m out: west along z = -10, north at x = -2, then west through the door along z = -0.8 (a broken column
  // and an owl, garden props, stand at (-2.6, -1.4)).
  await p.evaluate(`S.teleport(20,-10,${-Math.PI / 2});0`); await sleep(1000); await frames();
  await walkUntil('museum-approach', -Math.PI / 2, q => q[0] < -2, 14, false);
  await walkUntil('museum-approach', 0, q => q[1] > -1.2, 6, false, [-2]); const approach = await frames();
  await walkUntil('museum-enter', -Math.PI / 2, q => q[2] && q[0] < -1013.6, 10, false, [null, -.8]); const enter = await frames();
  const inside = (await at())[2];
  await walkUntil('museum-inside', Math.PI, q => q[1] < -52, 14, true, [-1014.1]); await walkUntil('museum-inside', 0, q => q[1] > -.8, 14, true, [-1014.1]); const hall = await frames();
  await walkUntil('museum-exit', Math.PI / 2, q => !q[2] && q[0] > 2, 8, false, [null, -.8]); const exit = await frames();
  const outside = !(await at())[2];
  await walkUntil('garden-after', Math.PI / 2 - .5, () => false, 5, false); const after = await frames();
  museumF = { approach, enter, inside, hall, exit, outside, after, trail };
}
// The night district last: stepping into it switches the world to Beyond Eden.
const district = museumOnly ? null : (await p.evaluate(`S.teleport(0,-30,Math.PI);0`).catch(() => {}), await sleep(2000), await walk('district', 15), await frames());
let matchF = null;
if (match) {
  for (let i = 0; i < 40 && !(await p.evaluate(`!!S.battle?.()?.active?.()`).catch(() => false)); i++) { await p.evaluate(`document.getElementById('battle-launch')?.click();0`).catch(() => {}); await sleep(3000); }
  for (let i = 0; i < 200 && !(await p.evaluate(`S.battle().active()&&!S.worlds().loading()`).catch(() => false)); i++) await sleep(500);
  await p.evaluate(`S.battle()._debug.god?.();0`).catch(() => {}); await sleep(1000); await collect('match-start'); await frames();
  for (let k = 0; k < 4; k++) { await walk('match', 8); await p.evaluate(`document.dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true}));setTimeout(()=>document.dispatchEvent(new MouseEvent('mouseup',{button:0,bubbles:true})),900);0`); await sleep(1200); }
  matchF = await frames();
}
const quality = await p.evaluate(`JSON.stringify(window.edenQuality?.inspect?.())`);
console.log(JSON.stringify({ readyS, eden, district, museum: museumF, match: matchF, quality: JSON.parse(quality || 'null') }));
const why = new Map(); for (const s of all) for (const w of s.why) { const k = s.tag + ' · ' + w.replace(/x\d+|\+\d+|\d+MB|[\d.]+→[\d.]+/g, '#'); const e = why.get(k) || { n: 0, ms: 0, worst: 0 }; e.n++; e.ms += s.ms; e.worst = Math.max(e.worst, s.ms); why.set(k, e); }
console.log([...why].sort((a, b) => b[1].ms - a[1].ms).map(([k, e]) => `${k}: ${e.n} spikes, worst ${e.worst} ms`).join('\n'));
console.log('spikes', JSON.stringify(all.filter(s => s.ms > 60)));
console.log('problems', p.problems.filter(x => !/serialize Texture/.test(x)).slice(0, 6)); await p.close(); process.exit(0);
