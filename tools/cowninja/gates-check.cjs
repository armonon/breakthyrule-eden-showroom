// Every gate, on foot: shut it stops him or he climbs it, open he runs straight through, and after a new run it is shut again.
// node tools/cowninja/gates-check.cjs <url>    (about a minute; needs Playwright)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 320, height: 180 } })).newPage();
    await p.goto(`${process.argv[2] || 'http://localhost:8123'}/cowninja.html?webgl=1&q=4`, { waitUntil: 'commit' });
    await p.waitForFunction(() => window.cowNinja, null, { timeout: 110000, polling: 500 });
    const bad = await p.evaluate(() => {
      const g = cowNinja, out = [], keys = new Set(['w']); g.begin(); g.god = true;
      const walk = q => { const [nx, nz] = q.n, yaw = Math.atan2(nx, nz); g.foot.enter(q.x - nx * 1.6, q.z - nz * 1.6, yaw); let top = 0, s;
        for (let i = 0; i < 90; i++) { g.foot.step(keys, yaw); s = g.foot.state; top = Math.max(top, s.y); } return { id: q.id, by: (s.x - q.x) * nx + (s.z - q.z) * nz, top }; };
      const pass = () => g.world.gates.map(walk);
      for (const r of pass()) if (r.by > 0 && r.top < .5) out.push(`${r.id} is shut and he walked through`);
      for (const q of g.world.gates) g.world.openGate(q.id);
      for (const r of pass()) if (r.by < .8 || r.top > .5) out.push(`${r.id} is open and he is held (${r.by.toFixed(1)} m past it, ${r.top.toFixed(1)} m up)`);
      g.resetRun(); g.god = true;
      for (const r of pass()) if (r.by > 0 && r.top < .5) out.push(`${r.id} is shut again and he walked through`);
      return out;
    });
    console.log(bad.length ? bad.join('\n') : 'ok   every gate shuts, opens and shuts again for somebody on foot'); process.exitCode = bad.length ? 1 : 0;
  } finally { await b.close(); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
