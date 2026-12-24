// node tools/loading/loading-check.mjs <out folder> [url]: the turning apple on every loading screen. Each page is held in its
// loading state (its scripts are left out) at a computer, upright phone and sideways phone size: the apple must be inside the
// screen, clear of the words, and its picture loaded.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url)), out = process.argv[2] || '.'; fs.mkdirSync(out, { recursive: true });
const limit = setTimeout(() => { console.log('FAIL took too long'); process.exit(1); }, 150000); limit.unref();
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'), p = path.normalize(path.join(root, decodeURIComponent(u.pathname)));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404).end(); return; }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
  if (u.searchParams.has('hold')) r.end(fs.readFileSync(p, 'utf8').replace(/<script\b[\s\S]*?<\/script>/g, '')); else fs.createReadStream(p).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = process.argv[3] || `http://127.0.0.1:${server.address().port}`, held = `http://127.0.0.1:${server.address().port}`;
const markup = (file, re) => fs.readFileSync(path.join(root, file), 'utf8').match(re)[1];
const nu = markup('worlds.js', /el\.innerHTML='(<div class="wl-card">.*?)';/), court = markup('hoops.js', /el\.innerHTML='(.*?)';/);
const SCREENS = [
  ['eden', 'showroom.html', ''], ['nu-apple', 'showroom.html', `document.getElementById('loading').hidden=true;document.getElementById('loading').style.display='none';{const e=document.createElement('div');e.id='world-loading';e.className='in';e.innerHTML=${JSON.stringify(nu)};document.body.append(e);const t=(q,s)=>e.querySelector(q).textContent=s;t('.wl-kicker','THROUGH THE HIDDEN DOOR');t('.wl-title','NU APPLE');t('.wl-sub','THE OLD CIVILIZATION · EIGHT PAGES ARE WAITING');}`],
  ['court', 'showroom.html', `document.getElementById('loading').style.display='none';{const e=document.createElement('div');e.id='hoops-loading';e.innerHTML=${JSON.stringify(court)};document.body.append(e);document.body.classList.add('hoops-loading');}`],
  ['free-world', 'open-world.html', ''], ['beyond-eden', 'expedition.html', ''], ['valley', 'valley.html', ''], ['cowninja', 'cowninja.html', ''],
  ['breakline-menu', 'breakline.html', `document.getElementById('play').disabled=true`], ['breakline', 'breakline.html', `document.getElementById('bl-loading').classList.add('on')`]];
const SIZES = [['desk', 1280, 800], ['up', 390, 844], ['side', 844, 390]]; let bad = 0;
const say = (ok, name, note = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', name, note); };
const look = `(() => { const a = [...document.querySelectorAll('.btr-apple')].filter(e => e.getClientRects().length); if (a.length !== 1) return { n: a.length };
  const b = a[0].getBoundingClientRect(), box = a[0].parentElement, hit = [];
  const w = document.createTreeWalker(box.closest('#menu, #bl-loading') || box.parentElement, 4); while (w.nextNode()) { const t = w.currentNode; if (!t.data.trim() || a[0].contains(t) || !t.parentElement.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true })) continue; const r = document.createRange(); r.selectNodeContents(t); for (const q of r.getClientRects()) if (q.width > 1 && q.left < b.right - 2 && q.right > b.left + 2 && q.top < b.bottom - 6 && q.bottom > b.top + 2) { hit.push(t.data.trim().slice(0, 30)); break; } }
  return { n: 1, w: b.width, inside: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight, y: Math.round(b.top), hit, anims: a[0].getAnimations({ subtree: true }).filter(x => x.playState === 'running').length }; })()`;
for (const [size, width, height] of SIZES) {
  const page = await openPage({ width, height, mobile: size !== 'desk' });
  for (const [name, file, run] of SCREENS) {
    await page.goto(`${held}/${file}?hold=1`); await sleep(350); if (run) await page.evaluate(`(() => { ${run} })()`); await sleep(name === 'nu-apple' ? 900 : 350);
    const s = await page.evaluate(look); say(s.n === 1 && s.inside && !s.hit.length && s.anims === 2, `${name} ${size}`, JSON.stringify(s)); await page.shot(path.join(out, `${name}-${size}.jpg`));
  }
  const menu = await page.evaluate(`(() => { document.getElementById('bl-loading').classList.remove('on'); const p = document.getElementById('play'), y = () => document.getElementById('practice').getBoundingClientRect().top; p.disabled = false; const a = y(); p.disabled = true; return [a, y(), document.getElementById('map-loading').offsetHeight]; })()`);
  say(Math.abs(menu[0] - menu[1]) < 1.5, `breakline menu stays put ${size}`, menu.join(' '));
  await page.close();
}
clearTimeout(limit); server.close(); console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
