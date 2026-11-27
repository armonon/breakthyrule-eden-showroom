// Before/after pictures of the character look: node tools/character/look-proof.mjs [base] [outDir]
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const base = process.argv[2] || 'http://127.0.0.1:8761', out = process.argv[3] || '/tmp';
const p = await openPage({ width: 720, height: 900 });
await p.goto(base + '/tools/character/pages/look-proof.html'); await sleep(1500);
const cases = JSON.parse(process.env.CASES);
for (const [name, a, o, view, restyle, ara, push] of cases) {
  try { await p.evaluate(`window.__ara=${JSON.stringify(ara || null)};window.__push=${JSON.stringify(push || null)}`); const r = await p.evaluate(`proof(${JSON.stringify(a)},${JSON.stringify(o)},${JSON.stringify(view)},${restyle !== false})`); if (process.env.INFO) console.log(name, r.info.join('\n  ')); await p.shot(`${out}/${name}.jpg`); }
  catch (e) { console.log(name, 'FAILED', e.message); }
}
console.log('problems:', p.problems.slice(0, 10).join('\n'));
await p.close();
