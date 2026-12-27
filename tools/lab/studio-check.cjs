// Uses the Garment Lab's Design studio the way a visitor does: graphics, own pictures, text, layers, cut-out, ordering,
// sharing, a remix link, and coming back. node tools/lab/studio-check.cjs <url of a running eden-server> [out] [desk|phone]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [url, out = '/tmp/studio-check', only] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><circle cx="150" cy="150" r="140" fill="#e4483b"/><path d="M90 150h120" stroke="#fff" stroke-width="30"/></svg>';
let bad = 0; const list = n => n.locator('.as-layers li');
async function run(browser, name, options) {
  const ok = (what, pass, more = '') => { if (!pass) bad++; console.log(`${pass ? 'ok  ' : 'FAIL'} ${name}: ${what}${more ? ' (' + more + ')' : ''}`); };
  const ctx = await browser.newContext({ acceptDownloads: true, ...options }), p = await ctx.newPage(); p.setDefaultTimeout(15000);
  p.on('pageerror', e => ok('no script errors', false, e.message)); const phone = name === 'phone', tab = async t => { if (phone) await p.locator(`.as-tabs [data-to=${t}]`).click(); };
  const ready = async () => { await p.waitForFunction(() => document.querySelector('#stage-3d canvas') && document.getElementById('stage-loading').hidden, null, { timeout: 45000 }); await p.waitForTimeout(600); };
  const art = () => p.evaluate(() => btrLabDesign.config().art), shot = n => p.screenshot({ path: path.join(out, name + '-' + n + '.png') });
  try {
    await p.goto(url + '/lab.html'); await ready();
    ok('opens on a black tee without prices', await p.evaluate(() => btrLabDesign.config().garment === 'tee' && btrLabDesign.config().color === 'black' && ![...document.querySelectorAll('#build *')].some(e => e.childElementCount === 0 && /\$\d/.test(e.textContent) && e.offsetParent)));
    await tab('garment'); await p.locator('.as-garments button', { hasText: 'Hoodie' }).click(); await ready(); await p.locator('.as-cloths button').nth(1).click(); ok('any garment and colour', await p.evaluate(() => { const c = btrLabDesign.config(); return c.garment === 'hoodie' && c.color === 'white'; }));
    await tab('layers'); await p.locator('.as-add button').nth(0).click(); await p.locator('.as-search input').fill('angel'); await p.waitForTimeout(400); await p.locator('.as-tile').first().click(); await p.waitForFunction(() => btrLabDesign.config().art.front.length === 1);
    if (await p.locator('.as-library .as-icon').first().isVisible()) await p.locator('.as-library .as-icon').first().click(); await tab('layers');
    await p.locator('.as-main input[type=file], #art-studio input[type=file]').first().setInputFiles({ name: 'My sign.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(SVG) }); await p.waitForFunction(() => btrLabDesign.config().art.front.length === 2); ok('an SVG of your own', (await art()).front.some(l => l.src?.local));
    await tab('layers'); await p.locator('.as-add button').nth(2).click(); await p.waitForFunction(() => btrLabDesign.config().art.front.length === 3); await tab('edit'); await p.locator('.as-words').fill('NO KINGS'); await p.waitForTimeout(900); ok('text', (await art()).front.some(l => l.text?.words === 'NO KINGS')); await shot('text');
    // on the garment: drag the selected layer
    const before = (await art()).front.find(l => l.text), box = await p.locator('.as-outline polygon').boundingBox();
    if (!box) ok('the selected layer is outlined', false); else { const x = box.x + box.width / 2, y = box.y + box.height / 2; await p.mouse.move(x, y); await p.mouse.down(); for (let i = 1; i < 9; i++) { await p.mouse.move(x + 2 * i, y + 8 * i); await p.waitForTimeout(16); } await p.mouse.up(); await p.waitForTimeout(500); const after = (await art()).front.find(l => l.text); ok('drag on the garment', after.y - before.y > .03, `${before.y} → ${after.y}`); }
    // order, hide, lock, undo
    await tab('edit'); const order = (await art()).front.map(l => l.id).join(); await p.locator('.as-edit button[aria-label*="ackward"], .as-block[data-tab=edit] button[aria-label*="own"]').first().click(); await p.waitForTimeout(150); ok('reorder', (await art()).front.map(l => l.id).join() !== order);
    await tab('layers'); await list(p).nth(0).locator('button[aria-label^="Hide"]').click(); await p.waitForTimeout(150); ok('hide', (await art()).front.filter(l => l.hidden).length === 1); await p.locator('#art-studio button[aria-label="Undo"]').click(); await p.waitForTimeout(150); ok('undo', !(await art()).front.some(l => l.hidden));
    await list(p).nth(1).locator('button[aria-label^="Lock"]').click(); await p.waitForTimeout(150); ok('lock', (await art()).front.some(l => l.locked)); await shot('layers');
    // comes back
    await p.waitForTimeout(700); await p.reload(); await ready(); await p.waitForTimeout(500); const kept = await art(); ok('kept for the next visit, your own picture too', kept.front.length === 3 && await p.locator('.as-layers .as-thumb').nth(1).evaluate(e => !!e.firstElementChild)); await shot('back');
    // share
    await p.locator('#share-open').click(); await p.locator('.share-shot img').waitFor(); await p.waitForTimeout(300); await shot('share');
    const [zip] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.locator('.share-row', { hasText: 'Print files' }).locator('button').click()]); await zip.saveAs(path.join(out, name + '-prints.zip')); ok('print files', fs.statSync(path.join(out, name + '-prints.zip')).size > 10000);
    if (!phone) { await p.waitForTimeout(200); await p.locator('.share-row', { hasText: 'Turning video' }).locator('button').first().click(); await p.locator('.share-shot video').waitFor({ timeout: 40000 }); ok('turning video', await p.locator('.share-shot video').evaluate(v => fetch(v.src).then(r => r.blob()).then(b => b.size > 20000))); }
    await p.waitForTimeout(200); await p.locator('.share-row', { hasText: 'Remix link' }).locator('button').first().click(); await p.waitForFunction(() => /remix=K-/.test(document.querySelector('.share-link').value) || /could|limit|no longer/.test(document.querySelector('.share-dialog [role=status]').textContent), null, { timeout: 40000 });
    const link = await p.locator('.share-link').inputValue(); ok('remix link', /remix=K-/.test(link), link || await p.locator('.share-dialog [role=status]').textContent()); await p.locator('.share-dialog header button').click();
    if (link) { const c2 = await browser.newContext(options), q = await c2.newPage(); await q.goto(url + '/lab.html?' + link.split('?')[1]); await q.waitForFunction(() => window.btrLabDesign?.config().art?.front.length === 3, null, { timeout: 30000 }).catch(() => {}); await q.waitForTimeout(2500); const there = await q.evaluate(() => { const c = btrLabDesign.config(); return { g: c.garment, n: c.art?.front.length, local: c.art?.front.some(l => l.src?.local) }; }); ok('the link opens a copy elsewhere', there.g === 'hoodie' && there.n === 3 && !there.local, JSON.stringify(there)); await q.screenshot({ path: path.join(out, name + '-remix.png') }); await c2.close(); }
    // order
        await p.locator('#make-it').click(); await p.locator('#step-size label, #step-size button').filter({ hasText: /^\s*M\s*$/ }).first().click(); await p.locator('#add-to-cart').click(); await p.waitForFunction(() => { try { return Object.values(localStorage).some(v => v.includes('graphicLayout') && v.includes('"picks"') && !v.includes('"keptUploads"') && /upload_[a-f0-9]{32}/.test(v)); } catch { return false; } }, null, { timeout: 45000 }).catch(() => {}); await p.waitForTimeout(600); await shot('order');
    const item = await p.evaluate(() => { const all = Object.values(localStorage).filter(v => v.includes('graphicLayout') && v.includes('"picks"') && !v.includes('"keptUploads"')); return all[0] || ''; }); ok('goes in the bag with a print file', /upload_[a-f0-9]{32}/.test(item), item.slice(0, 160) || await p.locator('#lab-error').textContent());
  } catch (e) { ok('ran to the end', false, e.message.split('\n').slice(0, 3).join(' ')); await shot('stopped').catch(() => {}); }
  await ctx.close();
}
(async () => { const b = await chromium.launch(); await Promise.all([['desk', { viewport: { width: 1440, height: 900 } }], ['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]].filter(r => !only || r[0] === only).map(r => run(b, ...r))); await b.close(); process.exit(bad ? 1 : 0); })();
