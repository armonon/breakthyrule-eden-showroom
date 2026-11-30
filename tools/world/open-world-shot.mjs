// node tools/world/open-world-shot.mjs <base> <out.jpg> "<query>" [seconds] [js to run first]
// One look at the open world: loads it headless, waits, optionally runs a line of script, saves a picture and prints stats.
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const [base, out, query = '', seconds = '6', js = ''] = process.argv.slice(2);
const p = await openPage({ width: 1440, height: 810 });
try {
  await p.goto(`${base}/open-world.html?${query}`);
  for (let i = 0; i < 150 && !(await p.evaluate('!!window.openWorld?.ready').catch(() => false)); i++) await sleep(200);
  if (js) await p.evaluate(js);
  await sleep(+seconds * 1000);
  await p.shot(out);
  const s = await p.evaluate('window.openWorld?JSON.stringify(openWorld.stats()):document.getElementById("hud").textContent');
  console.log(s); console.log('problems', JSON.stringify(p.problems.slice(0, 8)));
} finally { await p.close(); }
