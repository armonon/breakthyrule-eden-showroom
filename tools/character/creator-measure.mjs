// Measurements for the creator and the Eden player: cold open, build and parse times, frame time, memory and GPU objects
// after repeated edits (does anything leak?), and the same on a phone-sized viewport.
//   node tools/character/creator-measure.mjs [baseUrl] [outDir]
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const base = process.argv[2] || 'http://127.0.0.1:8761', out = process.argv[3] || '/tmp';
const ready = `(()=>{const s=document.querySelector('#cc-status');return document.querySelector('#character-dialog')?.open&&!!document.querySelector('#cc-measure')?.textContent&&!/…/.test(s.textContent);})()`;
async function run(opts, name) {
  const p = await openPage(opts), r = { viewport: opts.width + 'x' + opts.height + (opts.mobile ? ' mobile' : '') };
  const until = async (expr, ms = 90000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(expr).catch(() => false)) return; await sleep(200); } throw Error('timeout ' + expr.slice(0, 60)); };
  await p.send('Network.enable'); await p.send('Network.setCacheDisabled', { cacheDisabled: true });
  await p.goto(base + '/showroom.html?nocover=1'); await p.ready().catch(() => {}); await sleep(1000);
  await p.evaluate(`localStorage.clear();true`);
  let t = Date.now(); await p.evaluate(`document.getElementById('character-launcher').click();true`); await until(ready); r.coldOpenMs = Date.now() - t;
  r.firstBuild = await p.evaluate(`({...BTRAra.stats})`);
  const frameMs = async () => p.evaluate(`new Promise(res=>{const t=[];let last=performance.now();function f(n){t.push(n-last);last=n;if(t.length<120)requestAnimationFrame(f);else{t.sort((a,b)=>a-b);res({median:+t[60].toFixed(1),p95:+t[114].toFixed(1)});}}requestAnimationFrame(f);})`);
  r.creatorFrame = await frameMs();
  const gpu = () => p.evaluate(`(()=>{const c=document.querySelector('#cc-stage canvas');return {heapMB:performance.memory?+(performance.memory.usedJSHeapSize/1e6).toFixed(1):null};})()`);
  r.heapStart = await gpu();
  await p.evaluate(`document.getElementById('cc-tab-body').click();true`); await sleep(200);
  const times = [];
  for (let i = 0; i < 8; i++) { t = Date.now(); await p.evaluate(`(()=>{const el=document.getElementById('cc-n-shoulders');el.value=${(-0.8 + i * 0.2).toFixed(2)};el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'));return true;})()`); await sleep(300); await until(ready); times.push(Date.now() - t); }
  r.editRebuildMs = { median: times.sort((a, b) => a - b)[4], max: times[7] };
  await p.evaluate(`window.gc?.();true`); await sleep(500); r.heapAfter8Edits = await gpu(); r.cacheEntries = await p.evaluate(`BTRAra.cacheSize()`);
  r.lastBuild = await p.evaluate(`({...BTRAra.stats})`);
  await p.shot(`${out}/measure-${name}.jpg`);
  await p.evaluate(`document.getElementById('character-save').click();true`); await until(`!document.querySelector('#character-dialog').open`, 30000); await sleep(4000);
  r.edenFrame = await frameMs();
  r.edenRenderer = await p.evaluate(`(()=>{const s=window.breakThyRuleShowroom?.renderer?.();return s?{calls:s.info.render.calls,tris:s.info.render.triangles,geometries:s.info.memory.geometries,textures:s.info.memory.textures}:null;})()`);
  r.problems = p.problems.filter(x => !/three.min.js|deprecat|community-library/.test(x)).slice(0, 6);
  await p.close(); return r;
}
console.log(JSON.stringify({ desktop: await run({ width: 1440, height: 900 }, 'desktop'), phone: await run({ width: 390, height: 844, deviceScaleFactor: 3, mobile: true }, 'phone') }, null, 1));
