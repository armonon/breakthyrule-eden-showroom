// Screens of the home hero's crowd (site/hero-crowd.mjs): node tools/agent/hero-crowd-shots.mjs <url> <outdir> [--phone]
import fs from 'node:fs';
import { openPage, sleep } from './headless-chrome.mjs';
const [url, out = 'hero-crowd-shots'] = process.argv.slice(2), phone = process.argv.includes('--phone');
fs.mkdirSync(out, { recursive: true });
const p = await openPage(phone ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 800 });
try {
  await p.goto(url);
  for (let i = 0; i < 120 && !(await p.evaluate(`!!window.btrHeroCrowd?.state().onStage.length`).catch(() => false)); i++) await sleep(500);
  const fps = await p.evaluate(`new Promise(r=>{let n=0;const t=performance.now();(function f(){n++;if(performance.now()-t<3000)requestAnimationFrame(f);else r(Math.round(n/3));})();})`);
  const states = [];
  for (let i = 0; i < 10; i++) { await sleep(2500); await p.shot(`${out}/crowd-${String(i).padStart(2, '0')}.jpg`); states.push(await p.evaluate(`JSON.stringify(window.btrHeroCrowd.debug())`)); }
  const errors = await p.evaluate(`(window.__errors||[]).length`).catch(() => 0);
  console.log(JSON.stringify({ fps, states, errors }, null, 1));
} finally { await p.close(); }
