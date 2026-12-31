#!/usr/bin/env node
// Takes the pictures of the finished bookcase that Our books shows at once (images/bookcase/), and writes where each book
// stands (site/bookcase-still.mjs) and the <picture> in archive.html. Run it when the shelf's books, their covers or the
// look of site/bookcase*.mjs change: node tools/site/build-bookcase-still.cjs   (needs Playwright).
// With --own it takes the picture of the reader's own shelf in the Collection tab instead (images/my-shelf/). While the books and
// the picture differ, the page falls back to waiting for the 3D by itself.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const root = path.join(__dirname, '..', '..'), out = path.join(root, process.argv.includes('--own') ? 'images/my-shelf' : 'images/bookcase');
const kinds = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { const file = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': kinds[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(r); });
const OWN = process.argv.includes('--own');
const VIEW = { phone: [412, 2], large: [600, 1.6], tablet: [834, 1.6], desk: [1440, 1.4] };
(async () => {
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const at = `http://127.0.0.1:${server.address().port}/archive.html?case=3d&still=0&samples=${process.env.SAMPLES || 112}#${OWN ? 'collection' : 'read'}`, browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const shots = await Promise.all(Object.entries(VIEW).map(async ([name, [width, dpr]]) => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: dpr });
    await page.goto(at); await page.waitForFunction(own => { const b = own ? window.btrReading?.own() : window.btrReading?.state().bookcase; return b && b.ready && b.samples >= b.of; }, OWN, { timeout: 1500000, polling: 500 });
    const wide = await page.evaluate(() => document.querySelector('.bc-canvas').clientWidth);
    await page.addStyleTag({ content: `.bc-books,.bc-tip,header,nav{visibility:hidden!important}body *{transform:none!important}.bc-own-say{display:none!important}.bc-host{position:fixed!important;left:0;top:0;width:${wide}px!important;border-radius:0!important;z-index:2147483647!important}` }); await page.waitForTimeout(500);
    const png = await page.locator('.bc-canvas').screenshot({ timeout: 60000 });
    const made = await page.evaluate(async ([b64, own]) => { const image = new Image(); image.src = 'data:image/png;base64,' + b64; await image.decode(); const c = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height }); c.getContext('2d').drawImage(image, 0, 0); const s = btrReading.state(); return { url: c.toDataURL('image/webp', .76), w: c.width, h: c.height, boxes: (own ? btrReading.own() : s.bookcase).boxes, sign: s.sign }; }, [png.toString('base64'), OWN]);
    await page.close(); return { name, ...made, bytes: Buffer.from(made.url.split(',')[1], 'base64') };
  }));
  await browser.close(); server.close();
  for (const s of shots) for (const [key, [l, t, w, h]] of Object.entries(s.boxes)) if (l < 0 || t < 0 || l + w > 101 || t + h > 101 || w > 40) throw new Error(`${key} stands outside the ${s.name} case: ${[l, t, w, h]}`);
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  for (const s of shots) { s.file = `/${path.relative(root, out)}/${s.name}-${createHash('sha256').update(s.bytes).digest('hex').slice(0, 10)}.webp`; fs.writeFileSync(root + s.file, s.bytes); console.log(s.file, `${s.w}x${s.h}`, Math.round(s.bytes.length / 1024) + ' KB'); }
  const module = path.join(root, 'site/bookcase-still.mjs'), code = fs.readFileSync(module, 'utf8'), plans = [...code.matchAll(/name: '(\w+)', most: (\d+|Infinity)/g)].map(m => [m[1], m[2]]);
  if (OWN) { fs.writeFileSync(module, code.replace(/\/\* own \*\/[\s\S]*\/\* \/own \*\//, () => `/* own */ export const OWN = {\n${shots.map(s => `  ${s.name}: ${JSON.stringify({ src: s.file, w: s.w, h: s.h, box: s.boxes.own })}`).join(',\n')}\n}; /* /own */`)); return; }
  fs.writeFileSync(module, code.replace(/\/\* built \*\/[\s\S]*\/\* end \*\//, () => `/* built */ export const SIGN = '${shots[0].sign}', BOXES = {\n${shots.map(s => `  ${s.name}: ${JSON.stringify(s.boxes)}`).join(',\n')}\n}; /* end */`));
  const find = name => shots.find(s => s.name === name), last = find(plans.at(-1)[0]);
  const picture = `<picture class="bc-still">${plans.slice(0, -1).map(([name, most]) => { const s = find(name); return `<source media="(max-width:${most}px)" srcset="${s.file}" width="${s.w}" height="${s.h}">`; }).join('')}<img src="${last.file}" width="${last.w}" height="${last.h}" alt="" loading="lazy" decoding="async"></picture>`;
  const page = path.join(root, 'archive.html'); fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace(/<!-- bookcase still -->[\s\S]*?<!-- \/bookcase still -->/, () => `<!-- bookcase still -->${picture}<!-- /bookcase still -->`));
})().catch(error => { console.error(error); process.exit(1); });
