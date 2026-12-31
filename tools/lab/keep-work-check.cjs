// The Lab keeps what a visitor makes: Design and Pattern after a reload, blocks that can be undone, graphics carried from
// Design to Pattern as they were placed, the sticker button and Ctrl+Z.   node tools/lab/keep-work-check.cjs <url> [out] [design|pattern|carry]
const { chromium } = require('playwright');
const base = (process.argv[2] || 'http://localhost:8931').replace(/\/$/, ''), out = process.argv[3] || '/tmp', only = process.argv[4];
let failed = 0; const ok = (c, label, extra = '') => { console.log(`${c ? 'PASS' : 'FAIL'} ${label}${extra ? ' · ' + extra : ''}`); if (!c) failed++; };
const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url'), page_ = base + '/lab.html';
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const fresh = async (size = { width: 1280, height: 860 }) => {
    const ctx = await browser.newContext({ viewport: size }), page = await ctx.newPage();
    page.on('pageerror', e => /ViewTransition/.test(e.message) || ok(false, 'no page errors', e.message)); page.on('dialog', d => d.accept());
    await page.route('**/api/**', r => r.fulfill({ status: 404, body: '' })); return page;
  };
  const cfg = p => p.evaluate(() => btrLabDesign.config()), ready = p => p.waitForFunction(() => window.btrMake?.project?.pieces?.length, null, { timeout: 60000 });
  const jobs = {
    async design() {
      const p = await fresh(); await p.goto(page_); await p.waitForFunction(() => window.btrLabDesign); await p.waitForTimeout(1500);
      ok(!await p.evaluate(() => localStorage.getItem('btr-lab-design-v1')), 'an untouched design is not kept');
      await p.locator('.as-add button').first().click(); ok(await p.locator('.as-tile').count() > 100, 'the graphics open');
      const g = await p.evaluate(async () => (await import('/labkit/artwork-pool.mjs')).ARTWORK_POOL[3].id);
      const base0 = await p.evaluate(async () => { const { FITS } = await import('/labkit/catalog.mjs'); return FITS.canvas[0].id; });
      const d = { product: 'garment', labMode: 'blank', construction: 'canvas', garment: 'hoodie', size: 'L', fit: base0, color: 'black', quantity: 1, artwork: 'pick', picks: { front: [g], back: [] } };
      await p.goto(page_ + '?design=' + enc(d)); await p.waitForFunction(() => window.btrLabDesign); await p.waitForTimeout(1200);
      await p.waitForFunction(() => btrLabDesign.config().art?.front.length === 1, null, { timeout: 15000 }); await p.locator('.as-name').first().click();
      const slide = v => p.evaluate(v => { const i = document.querySelector('.as-slider input[aria-label=Turn], .as-slider input[min="-180"]'); i.dispatchEvent(new PointerEvent('pointerdown')); i.value = v; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); }, v);
      const turn = async () => (await cfg(p)).art.front[0].rotation, key = async k => { await p.locator('#stage-frame').evaluate(() => document.activeElement?.blur()); await p.keyboard.press(k); await p.waitForTimeout(150); };
      await slide(40); ok(await turn() === 40, 'a graphic turns'); await key('Control+z'); ok(await turn() === 0, 'Ctrl+Z undoes it');
      await key('Control+Shift+z'); ok(await turn() === 40, 'Ctrl+Shift+Z brings it back'); await p.waitForTimeout(900);
      await p.goto(page_); await p.waitForFunction(() => window.btrLabDesign); await p.waitForTimeout(1200); const c = await cfg(p);
      ok(c.garment === 'hoodie' && c.color === 'black' && c.size === 'L' && c.art?.front?.[0]?.src.archive === g && c.art.front[0].rotation === 40, 'Design opens again as it was left', JSON.stringify(c).slice(0, 200));
      await p.screenshot({ path: out + '/keep-design.png' });
      ok(await p.locator('#design-over').isVisible(), 'Start over is offered'); await p.locator('#design-over').click(); await p.waitForTimeout(300);
      await p.goto(page_); await p.waitForFunction(() => window.btrLabDesign); await p.waitForTimeout(800); ok((await cfg(p)).garment === 'tee' && !(await cfg(p)).art.front.length, 'Start over gives a plain garment');
    },
    async pattern() {
      const p = await fresh(); const open = async () => { await p.goto('about:blank'); await p.goto(page_ + '#make'); await ready(p); await p.waitForTimeout(1500); };
      const kind = () => p.evaluate(() => btrMake.project.kind), press = k => p.evaluate(k => document.querySelector(`#make-bases [data-kind=${k}]`).click(), k);
      await open(); ok(!await p.evaluate(() => localStorage.getItem('btr-make-draft-v1')), 'the untouched starting block is not kept');
      await press('dress'); await p.waitForFunction(() => btrMake.project.kind === 'dress', null, { timeout: 30000 });
      ok(!await p.locator('#make-undo').isDisabled(), 'another block can be undone'); await p.evaluate(() => document.getElementById('make-undo').click()); ok(await kind() === 'tshirt', 'undo brings the first one back');
      await p.evaluate(() => document.getElementById('make-redo').click()); ok(await kind() === 'dress', 'redo works'); await p.waitForTimeout(1200);
      for (const n of [1, 2]) { await open(); ok(await kind() === 'dress', `the pattern opens again, reload ${n}`); }
      await p.screenshot({ path: out + '/keep-pattern.png' });
    },
    async carry() {
      const p = await fresh(); await p.goto(page_); const ids = await p.evaluate(async () => { const { FITS } = await import('/labkit/catalog.mjs'); return [FITS.canvas[0].id, ...(await import('/labkit/artwork-pool.mjs')).ARTWORK_POOL.slice(3, 6).map(a => a.id)]; });
      const [fit, a, b, c] = ids, L = (id, x, y, scale, rotation, hue = 0) => ({ id, x, y, scale, rotation, hue, saturation: 100 });
      const d = { product: 'garment', labMode: 'blank', construction: 'canvas', garment: 'tee', size: 'M', fit, color: 'white', quantity: 1, artwork: 'pick', picks: { front: [a, b], back: [c] }, backSize: 'full', graphicLayout: { version: 1, front: [L(a, .3, .3, .5, 20), L(b, .65, .7, .7, -30, 120)], back: [L(c, .5, .4, .8, 0)] } };
      await p.goto(page_ + '?design=' + enc(d)); await p.waitForTimeout(9000); await p.locator('#stage-frame').screenshot({ path: out + '/carry-design.png' });
      await p.evaluate(() => document.getElementById('stage-draft').click()); await ready(p); await p.waitForFunction(() => btrMake.project.graphics?.length === 3, null, { timeout: 30000 }).catch(() => {});
      await p.waitForTimeout(500); const g = await p.evaluate(() => btrMake.project.graphics.map(({ name, x, y, width, height, rotation }) => ({ name, x, y, width, height, rotation })));
      const names = await p.evaluate(async ids => { const { ARTWORK_POOL } = await import('/labkit/artwork-pool.mjs'); return ids.map(id => ARTWORK_POOL.find(q => q.id === id).display); }, [a, b, c]), [f1, f2, k] = names.map(n => g.find(q => q.name === n));
      ok(g.length === 3, 'every graphic comes over', JSON.stringify(g)); ok(f1?.rotation === -20 && f2?.rotation === 30, 'turned as they were'); ok(f1?.x < 0 !== f2?.x < 0 && f1?.y > f2?.y, 'left stays left, high stays high'); ok(g.indexOf(f1) < g.indexOf(f2), 'in the same order'); ok(!!k, 'the back has its own');
      await p.screenshot({ path: out + '/carry-pattern.png' });
    }
  };
  await Promise.all(Object.entries(jobs).filter(([k]) => !only || k === only).map(([k, run]) => run().catch(e => ok(false, k, e.message.slice(0, 300)))));
  await browser.close(); process.exit(failed ? 1 : 0);
})();
