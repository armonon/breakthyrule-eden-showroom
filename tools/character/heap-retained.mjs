// Retained memory in the showroom around the creator: before, open, after 8 rebuilds, closed, reopened and closed.
// The page is left alone between steps (fixed waits, no polling) and garbage is collected before each reading.
//   node tools/character/heap-retained.mjs [baseUrl]
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const base = process.argv[2] || 'http://127.0.0.1:8761', p = await openPage({ width: 1440, height: 900 });
await p.send('HeapProfiler.enable');
await p.goto(base + '/showroom.html?nocover=1'); await p.ready().catch(() => {}); await sleep(8000);
const read = async (l) => { await p.send('HeapProfiler.collectGarbage'); await sleep(1500); await p.send('HeapProfiler.collectGarbage'); const m = await p.evaluate(`({heap:Math.round(performance.memory.usedJSHeapSize/1e6),cache:window.BTRAra?.cacheSize()||0,builds:window.BTRAra?.stats.builds||0})`); console.log(l.padEnd(28), m.heap, 'MB heap,', m.cache, 'cached,', m.builds, 'builds'); return m.heap; };
const r = {}; r.before = await read('Eden, creator never opened');
await p.evaluate(`document.getElementById('character-launcher').click();true`); await sleep(12000); r.open = await read('creator open');
await p.evaluate(`document.getElementById('cc-tab-body').click();true`);
for (let i = 0; i < 8; i++) { await p.evaluate(`(()=>{const el=document.getElementById('cc-n-shoulders');el.value=${(-0.8 + i * 0.2).toFixed(2)};el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'));return true;})()`); await sleep(5000); }
r.edits = await read('after 8 rebuilds');
await p.evaluate(`document.getElementById('cc-close').click();true`); await sleep(3000); r.closed = await read('creator closed');
await p.evaluate(`document.getElementById('character-launcher').click();true`); await sleep(10000); await p.evaluate(`document.getElementById('cc-close').click();true`); await sleep(3000); r.again = await read('reopened and closed');
console.log(JSON.stringify(r)); await p.close();
