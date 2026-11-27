// Retained heap (after a forced GC) in the showroom: before the creator, after opening it, after 8 rebuilds, after close.
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const p = await openPage({ width: 1440, height: 900 });
await p.send('HeapProfiler.enable');
await p.goto('http://127.0.0.1:8761/showroom.html?nocover=1'); await p.ready().catch(() => {}); await sleep(6000);
const heap = async (l) => { await sleep(15000); await p.send('HeapProfiler.collectGarbage'); await sleep(500); const mb = await p.evaluate(`Math.round(performance.memory.usedJSHeapSize/1e6)`); console.log(l.padEnd(28), mb, 'MB'); return mb; };
const ready = `(()=>{const s=document.querySelector('#cc-status');return document.querySelector('#character-dialog')?.open&&!!document.querySelector('#cc-measure')?.textContent&&!/…/.test(s.textContent);})()`;
const until = async (e) => { for (let i = 0; i < 400; i++) { if (await p.evaluate(e).catch(() => false)) return; await sleep(200); } };
await heap('Eden, no creator');
await p.evaluate(`document.getElementById('character-launcher').click();true`); await until(ready); await sleep(500); await heap('creator open');
await p.evaluate(`document.getElementById('cc-tab-body').click();true`);
for (let i = 0; i < 8; i++) { await p.evaluate(`(()=>{const el=document.getElementById('cc-n-shoulders');el.value=${(-0.8 + i * 0.2).toFixed(2)};el.dispatchEvent(new Event('input'));el.dispatchEvent(new Event('change'));return true;})()`); await sleep(300); await until(ready); }
await heap('after 8 rebuilds');
await p.evaluate(`document.getElementById('cc-close').click();true`); await sleep(1000); await heap('creator closed');
await p.evaluate(`document.getElementById('character-launcher').click();true`); await until(ready); await p.evaluate(`document.getElementById('cc-close').click();true`); await sleep(1000); await heap('reopened and closed again');
await p.close();
