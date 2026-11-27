// End-to-end check of the completion demonstration in the real showroom page (public-preview mode: saved on device):
// choose a starting human, adjust body and face, wear the Jesus Is My Health Insurance Hoodie (or Core Hoodie) in a
// valid store configuration, inspect front/back and movement, save, wear into Eden, reload, reopen unchanged.
//   node tools/character/creator-e2e.mjs [baseUrl] [outDir] [product]
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const base = process.argv[2] || 'http://127.0.0.1:8761', out = process.argv[3] || '/tmp', product = process.argv[4] || 'jesus-health-insurance-hoodie';
const p = await openPage({ width: 1440, height: 900 });
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const until = async (expr, ms = 60000, label = expr) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(expr).catch(() => false)) return true; await sleep(250); } throw Error('Timed out: ' + label); };
const ready = `(()=>{const s=document.querySelector('#cc-status');return document.querySelector('#character-dialog')?.open&&!!document.querySelector('#cc-measure')?.textContent&&!/…/.test(s.textContent);})()`;
const result = {};
await p.goto(base + '/showroom.html?nocover=1'); await p.ready().catch(() => {}); await sleep(1500);
await p.evaluate(`localStorage.clear();true`);
await p.evaluate(`document.getElementById('character-launcher').click();true`);
let t0 = Date.now(); await until(ready, 90000, 'creator ready'); result.firstBuildMs = Date.now() - t0; log('creator open', result.firstBuildMs, 'ms');
await p.shot(out + '/e2e-1-open.jpg');
// Body and face edits.
const set = async (id, v) => p.evaluate(`(()=>{const i=document.getElementById('${id}');i.value=${v};i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'));return true;})()`);
await p.evaluate(`document.getElementById('cc-tab-body').click();true`); await sleep(200);
await set('cc-n-shoulders', 0.5); await set('cc-n-waist', -0.3); await set('cc-n-height', 0.55);
await p.evaluate(`document.getElementById('cc-tab-face').click();true`); await sleep(200);
await set('cc-n-jawWidth', 0.5); await set('cc-n-noseWidth', -0.3);
t0 = Date.now(); await sleep(400); await until(ready, 60000, 'rebuild after edits'); result.editBuildMs = Date.now() - t0;
await p.shot(out + '/e2e-2-face.jpg');
// Wardrobe: the real product, a valid store configuration (size L, white).
await p.evaluate(`document.getElementById('cc-tab-wardrobe').click();true`); await until(`document.querySelectorAll('.cc-card').length>0`, 30000, 'wardrobe cards');
await p.evaluate(`[...document.querySelectorAll('.cc-chips button')].find(b=>b.textContent==='Layers').click();true`); await sleep(300);
const picked = await p.evaluate(`(()=>{const c=[...document.querySelectorAll('.cc-card')].find(b=>b.title===${JSON.stringify(product === 'core-hoodie' ? 'Core Hoodie' : 'Jesus Is My Health Insurance Hoodie')});c.click();return c.title;})()`);
await sleep(300); await p.evaluate(`[...document.querySelectorAll('.cc-sizes button')].find(b=>b.textContent==='L').click();true`);
await sleep(400); await until(ready, 60000, 'dressed'); log('wearing', picked);
result.config = await p.evaluate(`(()=>{const d=JSON.parse(localStorage.getItem('eden-character-draft-v2-guest')).appearance;return d.outfit.items;})()`);
await p.shot(out + '/e2e-3-front.jpg');
await p.evaluate(`document.querySelector('[data-view=back]').click();true`); await sleep(700); await p.shot(out + '/e2e-4-back.jpg');
await p.evaluate(`document.querySelector('[data-view=front]').click();document.querySelector('[data-pose=walk]').click();true`); await sleep(900); await p.shot(out + '/e2e-5-walk.jpg');
await p.evaluate(`document.querySelector('[data-pose=arms]').click();true`); await sleep(700); await p.shot(out + '/e2e-6-arms.jpg');
await p.evaluate(`document.querySelector('[data-pose=idle]').click();true`);
// Wear into Eden.
await p.evaluate(`document.getElementById('character-save').click();true`);
await until(`!document.querySelector('#character-dialog').open`, 30000, 'dialog closes');
const saved = await p.evaluate(`JSON.parse(localStorage.getItem('eden-character-worn-v2-guest')).appearance`);
result.saved = { id: saved.id, heightCm: saved.metrics.heightCm, shoulders: saved.appearance.shoulders, jaw: saved.appearance.jawWidth, outfit: saved.outfit.items.map(i => i.slot + ':' + (i.config.productDesign?.id || i.config.productId) + ':' + i.config.size + ':' + i.config.color) };
await until(`(()=>{let f=false;window.breakThyRuleShowroom?.scene?.()?.traverse(o=>{if(o.name==='Player body'&&o.userData.characterStyle==='ara3d')f=true;});return f;})()`, 60000, 'Eden player body is the ara3d character');
log('in Eden as the new character'); await p.shot(out + '/e2e-7-eden.jpg');
// Reload, reopen: the same identity and outfit.
await p.goto(base + '/showroom.html?nocover=1'); await p.ready().catch(() => {}); await sleep(1500);
await p.evaluate(`document.getElementById('character-launcher').click();true`); await until(ready, 90000, 'reopened');
const again = await p.evaluate(`(()=>{const d=JSON.parse(localStorage.getItem('eden-character-worn-v2-guest')).appearance;return {id:d.id,shoulders:document.getElementById('cc-n-shoulders')?.value??null};})()`);
await p.evaluate(`document.getElementById('cc-tab-body').click();true`); await sleep(200);
result.reopened = await p.evaluate(`({shoulders:Number(document.getElementById('cc-n-shoulders').value),measure:document.getElementById('cc-measure').textContent})`);
await p.shot(out + '/e2e-8-reopened.jpg');
result.stats = await p.evaluate(`({...BTRAra.stats,cache:BTRAra.cacheSize(),calls:null})`);
result.problems = p.problems.slice(0, 12);
console.log(JSON.stringify(result, null, 1));
await p.close();
