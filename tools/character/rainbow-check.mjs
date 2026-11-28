// Rainbow skin: a new character starts rainbow, the Female button keeps it, the skin tone slider turns it off.
//   node tools/character/rainbow-check.mjs [baseUrl] [outDir]
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const base = process.argv[2] || 'http://127.0.0.1:8761', out = process.argv[3] || '/tmp';
const p = await openPage({ width: 1280, height: 800 });
const until = async (expr, ms = 90000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(expr).catch(() => false)) return; await sleep(250); } throw Error('Timed out: ' + expr); };
const ready = `(()=>{const s=document.querySelector('#cc-status');return document.querySelector('#character-dialog')?.open&&!!document.querySelector('#cc-measure')?.textContent&&!/…/.test(s.textContent);})()`;
const errors = []; p.onConsole?.(m => { if (m.type === 'error') errors.push(m.text); });
try {
  await p.goto(base + '/showroom.html?nocover=1'); await p.ready().catch(() => {}); await sleep(1500);
  await p.evaluate(`localStorage.clear();true`);
  await p.evaluate(`document.getElementById('character-launcher').click();true`); await until(ready);
  const label = () => p.evaluate(`document.querySelector('.cc-tone .cc-label').textContent`);
  console.log('new character:', await label(), '| buttons:', await p.evaluate(`[...document.querySelectorAll('.cc-preset')].map(b=>b.textContent+(b.ariaPressed==='true'?'*':'')).join(', ')`));
  for (let i = 0; i < 3; i++) { await p.shot(`${out}/rainbow-male-${i}.jpg`); await sleep(900); }
  await p.evaluate(`[...document.querySelectorAll('.cc-preset')].find(b=>b.textContent==='Female').click();true`); await sleep(500); await until(ready);
  console.log('after Female:', await label()); await p.shot(`${out}/rainbow-female.jpg`);
  // One colour: held (two captures a second apart match), with no rebuild.
  const builds=()=>p.evaluate(`BTRAra.stats.builds`),b0=await builds();
  await p.evaluate(`(()=>{const i=document.getElementById('cc-hue');i.value=62;i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'));return true;})()`); await sleep(400);
  console.log('after colour slider:', await p.evaluate(`document.querySelector('.cc-hue .cc-label').textContent`), '| rebuilt:', (await builds()) - b0, '| saved as:', await p.evaluate(`(()=>{const k=Object.keys(localStorage).find(k=>/draft/.test(k)),a=JSON.parse(localStorage.getItem(k)).appearance.appearance;return a.skin+' '+a.skinHue;})()`));
  await p.shot(`${out}/rainbow-blue-0.jpg`); await sleep(1000); await p.shot(`${out}/rainbow-blue-1.jpg`);
  await p.evaluate(`document.querySelector('.cc-hue .cc-small').click();true`); await sleep(300); console.log('after Keep changing:', await p.evaluate(`document.querySelector('.cc-hue .cc-label').textContent`));
  await p.evaluate(`(()=>{const i=document.getElementById('cc-tone');i.value=70;i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'));return true;})()`); await sleep(500); await until(ready);
  console.log('after slider:', await label()); await p.shot(`${out}/rainbow-off.jpg`);
  console.log('errors:', errors.length ? errors : 'none');
} catch (e) { console.error('FAILED', e.message); process.exitCode = 1; } finally { await p.close?.(); process.exit(); }
