// Headless check of the ara3d adapter: builds characters, renders them and saves pictures.
//   node tools/character/smoke.mjs [baseUrl] [outDir]
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const base = process.argv[2] || 'http://127.0.0.1:8757', out = process.argv[3] || '/tmp';
const p = await openPage({ width: 720, height: 900 });
await p.goto(base + '/tools/character/pages/ara-smoke.html'); await sleep(1500);
const cases = JSON.parse(process.env.CASES || '[["default",{},null,"front"]]');
for (const [name, a, o, view] of cases) {
  try { const r = await p.evaluate(`smoke(${JSON.stringify(a)},${JSON.stringify(o)},${JSON.stringify(view || 'front')})`); console.log(name, JSON.stringify(r)); await p.shot(`${out}/${name}.jpg`); }
  catch (e) { console.log(name, 'FAILED', e.message); }
}
console.log('problems:', p.problems.slice(0, 10).join('\n'));
await p.close();
