// How fast the creator shows the character and how fast it follows edits, in the real showroom page.
//   node tools/character/creator-speed.mjs [baseUrl] [outDir] [--phone]
// First visit (empty browser cache, as a new player): click the launcher -> first character on screen.
// Then, with the creator open: a slider mid-drag (first visible change), a body slider let go, a face slider, a hair
// change, a different garment, and the same garment again in another colour. Each time is from the input event to
// the moment the new character is put on screen. A second open (after closing) is timed too.
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const args = process.argv.slice(2), phone = args.includes('--phone'), [base = 'http://127.0.0.1:8821', out = '/tmp'] = args.filter(a => !a.startsWith('--'));
const view = phone ? { width: 390, height: 844, deviceScaleFactor: 3, mobile: true } : { width: 1440, height: 900 };
const p = await openPage(view), r = { viewport: phone ? 'phone 390x844' : 'desktop 1440x900' };
const until = async (expr, ms = 600000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(expr).catch(() => false)) return Date.now() - t; await sleep(50); } throw Error('timeout ' + expr.slice(0, 80)); };
try {
  await p.goto(base + '/showroom.html?nocover=1'); await p.ready().catch(() => {});
  await until(`!!document.getElementById('character-launcher')&&!!window.BTRAra`);
  await p.evaluate(`localStorage.clear();true`);
  if (args.includes('--settled')) { r.mode = 'opened after the page settled'; await until(`(BTRAra.stats.prefetched||0)>0`, 400000); } else { r.mode = 'opened at once'; await sleep(1500); }
  // Count every character put on screen: BTRAra.instantiate runs once per swap.
  await p.evaluate(`(()=>{const A=BTRAra,i=A.instantiate;window.__swaps=0;window.__swapAt=0;A.instantiate=function(...a){window.__swaps++;window.__swapAt=performance.now();return i.apply(this,a);};return true;})()`);
  const t0 = await p.evaluate(`(window.__t0=performance.now(),document.getElementById('character-launcher').click(),window.__t0)`);
  await until(`window.__swaps>0`);
  r.firstCharacterMs = Math.round(await p.evaluate(`window.__swapAt-window.__t0`));
  r.firstBuild = await p.evaluate(`({...BTRAra.stats})`);
  await until(`!/…/.test(document.getElementById('cc-status').textContent)`);
  await sleep(800);
  await p.shot(`${out}/speed-${phone ? 'phone' : 'desktop'}-open.jpg`);
  // One edit: run `js` (it starts the change), then wait for a new character on screen.
  const edit = async (name, js, settle = true) => {
    const n = await p.evaluate(`window.__swaps`);
    await p.evaluate(`(window.__t0=performance.now(),(()=>{${js}})(),true)`);
    await until(`window.__swaps>${n}`);
    const ms = Math.round(await p.evaluate(`window.__swapAt-window.__t0`));
    if (settle) await until(`!/…/.test(document.getElementById('cc-status').textContent)`).catch(() => {});
    await sleep(300);
    const e = await p.evaluate(`(()=>{const s=BTRAra.stats;return {worker:s.lastMs,parse:s.lastParseMs,MB:+(s.lastBytes/1e6).toFixed(1)}})()`);
    r[name] = { ms, ...e }; return ms;
  };
  const tab = id => `document.getElementById('cc-tab-${id}').click();`;
  const slide = (id, v, done = true) => `const el=document.getElementById('${id}');el.value=${v};el.dispatchEvent(new Event('input'));${done ? `el.dispatchEvent(new Event('change'));` : ''}`;
  await p.evaluate(tab('body') + 'true'); await sleep(300);
  // A drag: input events only (the quick build), then let go (the full build).
  await edit('dragFirstChangeMs', slide('cc-n-shoulders', 0.3, false), false);
  await until(`!/…/.test(document.getElementById('cc-status').textContent)`).catch(() => {}); await sleep(300);
  await edit('bodyLetGoMs', slide('cc-n-shoulders', 0.3, true));
  await edit('bodyNewValueMs', slide('cc-n-waist', -0.3, true));
  await p.evaluate(tab('face') + 'true'); await sleep(300);
  const faceId = await p.evaluate(`[...document.querySelectorAll('#cc-fields input[type=range]')].map(e=>e.id)[0]`);
  await edit('faceMs', slide(faceId, 0.5, true));
  await p.evaluate(tab('details') + 'true'); await sleep(300);
  await edit('hairMs', `const s=document.getElementById('cc-c-hair');const o=[...s.options].map(o=>o.value).find(v=>v!==s.value&&v!=='none');s.value=o;s.dispatchEvent(new Event('change'));`);
  await p.evaluate(tab('wardrobe') + 'true'); await sleep(600);
  // A garment: the first hoodie that can be tried on (under Layers), then the same one in another colour.
  await p.evaluate(`[...document.querySelectorAll('#cc-fields .cc-chips button')].find(b=>/layers/i.test(b.textContent))?.click();true`); await sleep(600);
  const hoodie = await p.evaluate(`(()=>{const h=[...document.querySelectorAll('#cc-fields .cc-card')].find(x=>/hoodie/i.test(x.textContent)&&/try on/i.test(x.textContent));if(!h)return null;window.__hoodie=h;return h.title;})()`);
  r.garment = hoodie;
  if (hoodie) {
    await edit('garmentMs', `window.__hoodie.click();`);
    // Same garment, another colour (if the item offers colours).
    await sleep(400);
    const col = await p.evaluate(`(()=>{const s=[...document.querySelectorAll('#cc-fields [role=radio]')].find(x=>x.getAttribute('aria-checked')==='false'&&!x.closest('.cc-chips'));if(!s)return null;window.__col=s;return s.title||s.ariaLabel||s.textContent||'colour';})()`);
    r.colour = col;
    if (col) await edit('garmentColourMs', `window.__col.click();`);
  }
  await p.shot(`${out}/speed-${phone ? 'phone' : 'desktop'}-edited.jpg`);
  // Close and open again: the second open of a visit.
  await p.evaluate(`document.getElementById('cc-close').click();true`); await sleep(1500);
  const n = await p.evaluate(`window.__swaps`);
  await p.evaluate(`(window.__t0=performance.now(),document.getElementById('character-launcher').click(),true)`);
  await until(`window.__swaps>${n}`); r.reopenMs = Math.round(await p.evaluate(`window.__swapAt-window.__t0`));
  // Reload the page (a later visit) and open again: the character is stored on the device now.
  await p.goto(base + '/showroom.html?nocover=1'); await p.ready().catch(() => {});
  await until(`!!document.getElementById('character-launcher')&&!!window.BTRAra`); await sleep(1500);
  await p.evaluate(`(()=>{const A=BTRAra,i=A.instantiate;window.__swaps=0;A.instantiate=function(...a){window.__swaps++;window.__swapAt=performance.now();return i.apply(this,a);};return true;})()`);
  await p.evaluate(`(window.__t0=performance.now(),document.getElementById('character-launcher').click(),true)`);
  await until(`window.__swaps>0`); r.laterVisitMs = Math.round(await p.evaluate(`window.__swapAt-window.__t0`));
  r.problems = p.problems.filter(x => !/three.min.js|deprecat|community-library|Texture has been resized/.test(x)).slice(0, 6);
} catch (e) { r.error = e.message; }
finally { await p.close(); }
console.log(JSON.stringify(r, null, 1));
