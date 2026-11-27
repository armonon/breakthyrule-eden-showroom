import { openPage, sleep } from '../agent/headless-chrome.mjs';
const p = await openPage({ width: 400, height: 400 });
await p.goto('http://127.0.0.1:8761/tools/character/pages/ara-smoke.html'); await sleep(1200);
const r = await p.evaluate(`(async()=>{const T=THREE;await BTRAra.loadSchema();const out=[];for(let i=0;i<10;i++){await BTRAra.prepare(T,{appearance:{shoulders:Number((-1+i*.2).toFixed(2))}});await new Promise(r=>setTimeout(r,300));out.push(Math.round(performance.memory.usedJSHeapSize/1e6)+'/'+Math.round(performance.memory.totalJSHeapSize/1e6));}return out;})()`);
console.log(r.join(' '));
await p.close();
