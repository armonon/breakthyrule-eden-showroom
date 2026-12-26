// Runs the ninja at every wall, fence and stack in the yard with W and Shift held, as auto-run does, and fails when he
// stands or hangs on one spot: to a player that is a frozen game (he hung on the yard's fence for ever, December 2026).
//   node tools/cowninja/stuck-check.cjs <url of the site> [part] [parts]      about a minute a part; parts can run side by side
const { chromium } = require('playwright'); const [, , base, part = '0', parts = '1'] = process.argv; if (!base) { console.log('usage: stuck-check.cjs <url> [part] [parts]'); process.exit(0); }
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 320, height: 180 } })).newPage();
    await page.addInitScript(() => localStorage.setItem('cowninja-lesson', '["dodge","hit","tackle","throw"]'));
    await page.goto(`${base}/cowninja.html?webgl=1&q=3`, { waitUntil: 'commit' }); await page.waitForFunction(() => window.cowNinja, null, { timeout: 110000, polling: 400 });
    const r = await page.evaluate(async ({ part, parts }) => {
      const g = cowNinja, f = g.foot; g.renderer.setAnimationLoop(null); g.begin(); await new Promise(r => setTimeout(r, 300));
      const start = f.state, reach = [], seen = new Set();
      for (const b of g.world.solids) { if (b.bottom > .9 || b.top < 1.2 || b.maxX - b.minX > 150) continue;
        for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a0 = nx ? b.minZ : b.minX, a1 = nx ? b.maxZ : b.maxX, len = a1 - a0; if (len < .6) continue;
          for (let k = 0, n = Math.min(4, Math.ceil(len / 12)); k < n; k++) { const t = a0 + len * (k + .5) / n, x = nx ? (nx > 0 ? b.maxX : b.minX) + nx * 1.3 : t, z = nz ? (nz > 0 ? b.maxZ : b.minZ) + nz * 1.3 : t, id = Math.round(x) + ',' + Math.round(z) + nx + nz;
            if (seen.has(id) || x < -62 || x > 106 || z < -68 || z > 78 || g.world.solidAt(x, .6, z, .4) || g.world.solidAt(x, 1.5, z, .4)) continue; seen.add(id); reach.push([x, z, Math.atan2(-nx, -nz), +(b.top).toFixed(2)]); } } }
      const mine = reach.filter((_, i) => i % parts === part), bad = [], keys = new Set(['w', 'shift']), from = performance.now(); let done = 0, over = 0;
      for (const [x, z, yaw, top] of mine) { if (performance.now() - from > 75000) break; done++;
        f.enter(x, z, yaw); f.step(new Set(), yaw); let still = 0, most = 0, low = 9, at = '', px = x, py = 0, pz = z, how = '';
        for (let i = 0; i < 300; i++) { f.step(keys, yaw); const p = f.state; if (Math.hypot(p.x - px, p.z - pz) + Math.abs(p.y - py) < .012) { if (++still > most) { most = still; how = p.movement; { const y0 = p.y; low = Math.max(...g.world.solids.filter(b => [[.35, 0], [.5, 0], [.65, 0], [.4, .35], [.4, -.35]].some(([d, e]) => { const X = p.x + Math.sin(yaw) * d - Math.cos(yaw) * e, Z = p.z + Math.cos(yaw) * d + Math.sin(yaw) * e; return X > b.minX && X < b.maxX && Z > b.minZ && Z < b.maxZ && b.top > y0 + .4 && b.bottom < y0 + 1.7; })).map(b => b.top - y0), -1); if (low < 0) low = 0; } at = `${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`; } } else still = 0; px = p.x; py = p.y; pz = p.z; }
        if ((px - x) * Math.sin(yaw) + (pz - z) * Math.cos(yaw) > 1.6) over++;
        // On his feet against a high smooth wall he may stand; before a rail or a low stack, or holding on to anything, it is a fault.
        if (most > 75 && (how !== 'ground' || low < 2.2)) bad.push(`${x.toFixed(1)},${z.toFixed(1)} at first a thing ${top} m high: ${(most / 60).toFixed(1)} s ${how} at ${at}, before one ${low.toFixed(1)} m high`); }
      return { walls: reach.length, tried: done, of: mine.length, over, bad };
    }, { part: +part, parts: +parts });
    console.log(`${r.tried} of ${r.of} places (${r.walls} in the yard), got over or past ${r.over}, stuck ${r.bad.length}`); for (const b of r.bad) console.log('  ' + b); if (r.bad.length) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch(e => { console.log('FAILED', e.message.slice(0, 400)); process.exit(1); });
