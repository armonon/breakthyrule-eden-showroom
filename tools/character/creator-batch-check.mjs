// node tools/character/creator-batch-check.mjs [baseUrl] [outDir] [--phone]
// The creator, after the speed / colour / likeness batch: no Photo likeness anywhere; a quick look comes first on a
// first open, then the dressed character; the top garment takes any colour (saved as the store's custom colour, on the
// fabric, without a new build); the trousers take any colour; a reload opens the stored character without the builder.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const args = process.argv.slice(2), phone = args.includes('--phone'), [base = 'http://127.0.0.1:8821', out = '/tmp'] = args.filter(a => !a.startsWith('--'));
fs.mkdirSync(out, { recursive: true });
const view = phone ? { width: 390, height: 844, deviceScaleFactor: 3, mobile: true } : { width: 1440, height: 900 };
const tag = phone ? 'phone' : 'desktop', r = { viewport: tag };
const p = await openPage(view);
const until = async (expr, ms = 900000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(expr).catch(() => false)) return Date.now() - t; await sleep(100); } throw Error('timeout ' + expr.slice(0, 80)); };
const J = async js => JSON.parse(await p.evaluate(`JSON.stringify((()=>{${js}})())`));
const settled = () => until(`!/…/.test(document.getElementById('cc-status').textContent)&&window.__swaps>0`);
const hook = `(()=>{const A=BTRAra,i=A.instantiate;window.__swaps=0;window.__seen=[];A.instantiate=function(T,entry,g){window.__swaps++;window.__swapAt=performance.now();window.__entry=entry;window.__seen.push({tops:entry.sections.filter(s=>/BTR|Garment|Top|Hood|Tee/i.test(s.name)).length,n:entry.sections.length});return i.apply(this,arguments);};return true;})()`;
try {
  await p.goto(base + '/showroom.html?nocover=1'); await p.ready().catch(() => {});
  await until(`!!document.getElementById('character-launcher')&&!!window.BTRAra`); await sleep(1000);
  await p.evaluate(`localStorage.clear();true`); await p.evaluate(hook);
  await p.evaluate(`window.__t0=performance.now();document.getElementById('character-launcher').click();true`);
  await until(`window.__swaps>0`); r.firstLookMs = Math.round(await p.evaluate(`window.__swapAt-window.__t0`));
  await settled(); r.dressedMs = Math.round(await p.evaluate(`window.__swapAt-window.__t0`));
  r.swapsOnOpen = await p.evaluate(`window.__seen.map(s=>s.n)`);
  assert.ok(r.swapsOnOpen.length >= 2 && r.swapsOnOpen[0] < r.swapsOnOpen.at(-1), 'a quick (undressed) look came first, then the dressed character: ' + JSON.stringify(r.swapsOnOpen));
  // No Photo likeness, on any tab.
  const tabs = ['identity', 'body', 'face', 'details', 'wardrobe'];
  for (const t of tabs) { await p.evaluate(`document.getElementById('cc-tab-${t}').click();true`); await sleep(200);
    assert.ok(!/likeness|from your photo|Digital Human/i.test(await p.evaluate(`document.getElementById('character-dialog').innerText`)), 'no Photo likeness on ' + t); }
  r.likeness = { section: false, script: await p.evaluate(`!!window.BTRLikeness||!!document.querySelector('script[src*="likeness"]')`) };
  assert.equal(r.likeness.script, false, 'the likeness module is not loaded');
  // Top: any colour (the wardrobe tab is open; the starter tee is on).
  await p.evaluate(`[...document.querySelectorAll('#cc-fields .cc-chips button')].find(b=>/tops/i.test(b.textContent))?.click();true`); await sleep(400);
  r.topPicker = await p.evaluate(`!!document.querySelector('#cc-fields .cc-item input[type=color]')`);
  assert.ok(r.topPicker, 'the top has an any-colour picker');
  const builds0 = await p.evaluate(`BTRAra.stats.generated`), sw0 = await p.evaluate(`window.__swaps`);
  await p.evaluate(`(()=>{window.__t0=performance.now();const i=document.querySelector('#cc-fields .cc-item input[type=color]');i.value='#2f8f4e';i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'));return true;})()`);
  await until(`window.__swaps>${sw0}`); await settled(); r.topColourMs = Math.round(await p.evaluate(`window.__swapAt-window.__t0`));
  r.topSaved = await J(`const d=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('eden-character-draft-v2-')))).appearance;const t=d.outfit.items.find(i=>i.slot==='top');return {color:t.config.color,customColor:t.config.customColor}`);
  assert.deepEqual(r.topSaved, { color: 'custom', customColor: '#2f8f4e' }, 'the top colour is saved with the outfit');
  r.topNewBuilds = (await p.evaluate(`BTRAra.stats.generated`)) - builds0;
  assert.equal(r.topNewBuilds, 0, 'a new top colour needs no new build');
  // The fabric on the character carries the picked colour.
  r.fabricHasColour = await p.evaluate(`(()=>{const want=new THREE.Color('#2f8f4e').getHex();return window.__entry.materials.some(m=>m.color&&m.color.getHex()===want)})()`);
  assert.ok(r.fabricHasColour, 'the top on the character is the picked colour');
  // Trousers: any colour.
  r.trouserPicker = await p.evaluate(`[...document.querySelectorAll('#cc-fields input[type=color]')].some(i=>/trouser/i.test(i.ariaLabel||i.getAttribute('aria-label')||''))`);
  assert.ok(r.trouserPicker, 'the trousers have an any-colour picker');
  const sw1 = await p.evaluate(`window.__swaps`);
  await p.evaluate(`(()=>{window.__t0=performance.now();const i=[...document.querySelectorAll('#cc-fields input[type=color]')].find(i=>/trouser/i.test(i.getAttribute('aria-label')||''));i.value='#b0302a';i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'));return true;})()`);
  await until(`window.__swaps>${sw1}`); await settled(); r.trouserColourMs = Math.round(await p.evaluate(`window.__swapAt-window.__t0`));
  r.trouserSaved = await p.evaluate(`JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('eden-character-draft-v2-')))).appearance.appearance.baseBottomColor`);
  assert.equal(r.trouserSaved, '#b0302a', 'the trouser colour is saved');
  await sleep(800); await p.shot(`${out}/batch-${tag}-colours.jpg`);
  // A body change: a quick (short-settle) look first, then the full one.
  await p.evaluate(`document.getElementById('cc-tab-body').click();true`); await sleep(300);
  const sw2 = await p.evaluate(`window.__swaps`);
  await p.evaluate(`(()=>{window.__t0=performance.now();const e=document.getElementById('cc-n-shoulders');e.value=0.4;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'));return true;})()`);
  await until(`window.__swaps>${sw2}`); r.bodyFirstLookMs = Math.round(await p.evaluate(`window.__swapAt-window.__t0`));
  await settled(); r.bodyFullMs = Math.round(await p.evaluate(`window.__swapAt-window.__t0`)); r.bodySwaps = (await p.evaluate(`window.__swaps`)) - sw2;
  // Reload and open again: the draft comes back with both colours, and the character from the device, not the builder.
  await sleep(1500);
  await p.goto(base + '/showroom.html?nocover=1'); await p.ready().catch(() => {});
  await until(`!!document.getElementById('character-launcher')&&!!window.BTRAra`); await sleep(1000); await p.evaluate(hook);
  await p.evaluate(`window.__t0=performance.now();document.getElementById('character-launcher').click();true`);
  await settled(); r.reloadOpenMs = Math.round(await p.evaluate(`window.__swapAt-window.__t0`)); r.reloadStats = await J(`return {...BTRAra.stats}`);
  r.reloadKept = await J(`const d=JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('eden-character-draft-v2-')))||'null')?.appearance;return d&&{top:d.outfit.items.find(i=>i.slot==='top')?.config.customColor,trousers:d.appearance.baseBottomColor}`);
  assert.deepEqual(r.reloadKept, { top: '#2f8f4e', trousers: '#b0302a' }, 'both colours were kept');
  assert.equal(r.reloadStats.generated, 0, 'the reopened character came from the device, not the builder');
  await sleep(800); await p.shot(`${out}/batch-${tag}-reopened.jpg`);
  r.problems = p.problems.filter(x => !/three.min.js|deprecat|community-library|Texture has been resized|Texture marked for update/.test(x)).slice(0, 6);
  assert.deepEqual(r.problems, [], 'no page errors');
  console.log(JSON.stringify(r, null, 1)); console.log('Creator batch check passed (' + tag + ').');
} catch (e) { console.log(JSON.stringify(r, null, 1)); console.error(e.message); process.exitCode = 1; }
finally { await p.close(); }
