// Does the cloth follow the finger? Opens the Garment Lab's pattern editor, drags a hem point and then a sleeve point
// with real pointer events, and measures how soon the garment on the model first changes, how often it is redrawn while
// the drag goes on, and the longest the page's own thread is held up.
//   node tools/lab/live-drag-check.cjs <base-url> [out-dir] [--phone] [--kind=hoodie] [--no-draw]
// Needs Playwright. Headless Chromium draws without a graphics chip, so every redraw costs far more here than on a real
// computer: `solver` is the cloth's own time for a step, `script` what the page does with a frame before it is
// drawn; --no-draw leaves the drawing itself out, to time everything else (pictures are still taken after each drag).
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const args = process.argv.slice(2), flag = n => args.find(a => a.startsWith('--' + n))?.split('=')[1] ?? args.includes('--' + n), plain = args.filter(a => !a.startsWith('--'));
const base = (plain[0] || 'http://127.0.0.1:8791').replace(/\/$/, ''), out = plain[1] || '/tmp/live-drag-check', phone = flag('phone'); fs.mkdirSync(out, { recursive: true });
let failed = 0; const ok = (c, label, extra = '') => { console.log(`${c ? 'PASS' : 'FAIL'} ${label}${extra ? ' · ' + extra : ''}`); if (!c) failed++; };
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage(phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 1000 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' || /Lab cloth/.test(m.text())) errors.push(m.text()); });
  const settled = (ms = 110000) => page.waitForFunction(() => { const d = window.btrMake?.room?.debug(); return d?.cloth?.visible && !d.solving && d.st.hung?.held && !d.st.asked && /Draped/.test(document.getElementById('make-status')?.textContent || ''); }, null, { timeout: ms, polling: 200 });
  const t0 = Date.now(); await page.goto(base + '/lab#make'); await settled(); console.log('open and hanging', Date.now() - t0, 'ms');
  if (flag('kind')) { const t = Date.now(); await page.click(`#make [data-kind="${flag('kind')}"]`); await page.waitForTimeout(700); await settled(); console.log(flag('kind') + ' dressed', Date.now() - t, 'ms'); }
  const shot = n => page.locator('#make-3d').screenshot({ path: path.join(out, n + '.png'), timeout: 3000 }).catch(() => page.screenshot({ path: path.join(out, n + '.png') }));
  await shot('before'); console.log('opened');
  const draw = on => flag('no-draw') && page.evaluate(on => { const r = btrMake.room.debug().renderer; r.liveDraw ||= r.render; r.render = on ? r.liveDraw : () => {}; if (on) btrMake.room.render(); }, on);
  const drag = async (name, find, dx, dy) => {
    await page.waitForTimeout(400);
    const at = await page.evaluate(find); if (!at) return ok(false, name + ': no such point');
    await page.evaluate(({ id, k }) => { btrMake.select(id, k); }, at); await page.waitForTimeout(150);
    const from = await page.evaluate(({ id, k }) => { const c = [...document.querySelectorAll('#make-svg circle[data-point]')].find(c => c.dataset.piece === id && +c.dataset.point === k) || null; if (!c) return null; const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, at);
    if (!from) return ok(false, name + ': its handle is not on the page');
    await page.evaluate(() => {
      const st = btrMake.room.debug().st, w = window.liveWatch = { first: 0, moves: 0, start: 0, n0: st.frames || 0, times: [], long: [], step: [] };
      const was = st.simPositions.slice(); let last = st.frames;
      w.observer = new PerformanceObserver(l => { for (const e of l.getEntries()) w.long.push(e.duration); }); w.observer.observe({ entryTypes: ['longtask'] });
      const live = btrMake.room.live0 ||= btrMake.room.live; btrMake.room.live = (...a) => { w.moves++; w.start ||= performance.now(); return live(...a); }; // the first move that changes the pattern (points snap to 5 mm)
      const look = () => { if (w.stop) return; if (st.frames !== last) { last = st.frames; w.times.push(performance.now()); w.step.push(st.stepMs); if (!w.first && w.start) { const p = st.simPositions; let far = p.length !== was.length ? 1 : 0; for (let i = 0; i < p.length && far < .001; i++) far = Math.max(far, Math.abs(p[i] - was[i])); if (far >= .001) w.first = performance.now(); } } setTimeout(look, 1); }; look();
    });
    await draw(false); await page.mouse.move(from.x, from.y); await page.mouse.down(); const N = 45; let half;
    for (let i = 1; i <= N; i++) { await page.mouse.move(from.x + dx * i / N, from.y + dy * i / N); await page.waitForTimeout(16); if (i === N && !flag('no-draw')) half = shot(name + '-during'); } 
    const r = await page.evaluate(() => { const w = window.liveWatch, st = btrMake.room.debug().st; w.stop = true; w.observer.disconnect(); const t = w.times.filter(t => t > w.start), span = (performance.now() - w.start) / 1000, mid = l => [...l].sort((a, b) => a - b)[l.length >> 1]; return { first: w.first ? Math.round(w.first - w.start) : null, rate: +(t.length / span).toFixed(1), longest: Math.round(Math.max(0, ...w.long)), solver: +(mid(w.step) || 0).toFixed(1), moves: w.moves, script: +(st.wearMs || 0).toFixed(2), mask: +(st.maskMs || 0).toFixed(1) }; });
    await half; await page.mouse.up(); const up = Date.now(); await page.waitForTimeout(300); await settled(); r.rest = Date.now() - up; await draw(true); await page.waitForTimeout(100); await shot(name + '-after');
    ok(r.first != null && r.first <= 100, `${name}: the garment changes within 100 ms`, `${r.first} ms`); ok(r.rate >= 20, `${name}: at least 20 redraws a second`, `${r.rate}`);
    console.log(`     longest hold-up ${r.longest} ms, solver ${r.solver} ms a step, script ${r.script} ms a frame, skin cover ${r.mask} ms, at rest ${r.rest} ms after letting go`);
  };
  await drag('hem', () => { const p = btrMake.project.pieces.find(p => p.role === 'front' && p.stockPlacement?.region === 'torso') || btrMake.project.pieces[0], low = Math.min(...p.points.map(q => q.y)); return { id: p.id, k: p.points.findIndex(q => q.y === low) }; }, 0, 60);
  if (await page.evaluate(() => btrMake.project.pieces.some(p => p.stockPlacement?.region === 'sleeve'))) await drag('sleeve', () => { const p = btrMake.project.pieces.find(p => p.stockPlacement?.region === 'sleeve'), low = Math.min(...p.points.map(q => q.y)); return { id: p.id, k: p.points.findIndex(q => q.y === low) }; }, -10, 40);
  ok(!errors.length, 'no errors on the page', errors.slice(0, 4).join(' | ').slice(0, 600)); await browser.close(); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
