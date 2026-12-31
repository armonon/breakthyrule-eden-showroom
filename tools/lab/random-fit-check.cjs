// Garment Lab: drapes garments on random Eden characters and checks that tops stay on both shoulders.
// Run the local server (node server/eden-server.mjs --port 8791), then:
//   node tools/lab/random-fit-check.cjs <out folder> [bodies=6] [kinds=hoodie,tshirt] [--models=file.json] [--fresh]
// Each body is a fresh random model (its localStorage 'btr-lab-random-model' is saved to <out>/models.json, so a
// failing body can be run again with --models). Fails when a top leaves a shoulder bare (no cloth within 4 cm of
// the top of either shoulder) or a sleeve has come off its arm, saves a picture of every drape. Needs Playwright.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const args = process.argv.slice(2), flags = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')));
const [out, n = '6', kinds = 'hoodie,tshirt'] = args.filter(a => !a.startsWith('--'));
const base = process.env.BASE || 'http://127.0.0.1:8791';
const given = flags.models ? JSON.parse(fs.readFileSync(flags.models, 'utf8')) : null;
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const models = [], bad = [];
  for (let k = 0; k < (given ? given.length : +n); k++) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), errs = [];
    if ('fresh' in flags) await p.route('**/models/lab-people/*.bin*', r => r.abort()); // --fresh: no ready-made bodies or drapes, everything is built and draped here
    p.on('pageerror', e => errs.push(e.message));
    if (given) await ctx.addInitScript(m => localStorage.setItem('btr-lab-random-model', m), given[k]);
    await p.goto(base + '/lab?gl=full#make');
    const rest = async want => { await p.waitForTimeout(2500); await p.waitForFunction(want => { const r = window.btrMake?.room; if (!r) return false; const d = r.debug(); return !!d.cloth && !d.solving && d.st.hung?.block === btrMake.project.block && d.st.hung.draft === btrMake.project.draft?.sign && (!want || btrMake.project.block === want) && /Draped/.test(document.getElementById('make-status').textContent); }, want || null, { timeout: 300000, polling: 1000 }); };
    await rest();
    models.push(await p.evaluate(() => localStorage.getItem('btr-lab-random-model')));
    for (const kind of kinds.split(',')) {
      if (await p.evaluate(() => btrMake.project.block) !== kind) { await p.click(`#make-bases button[data-kind=${kind}]`); await rest(kind); }
      const r = await p.evaluate(async () => {
        const d = btrMake.room.debug(), P = d.st.simPositions, body = d.body, cy = (body.box.min.y + body.box.max.y) / 2;
        const gap = sx => { let best = Infinity; for (let i = 0; i < P.length; i += 3) { const g = Math.hypot(P[i] - sx * .15, P[i + 1] - cy, P[i + 2] - body.shoulderZ); if (g < best) best = g; } return +best.toFixed(3); };
        // A sleeve is on its arm when the middle of its open end lies inside the arm.
        const F = await body.field(), inside = c => { const at = c.map((v, k) => Math.max(0, Math.min(F.dimensions[k] - 1, Math.round((v - F.min[k]) / (F.max[k] - F.min[k]) * (F.dimensions[k] - 1))))); return F.values[at[0] + F.dimensions[0] * (at[1] + F.dimensions[1] * at[2])]; };
        const C = d.st.hung.cloth, off = C.pieces.filter(q => q.region === 'sleeve').filter(q => { const y = i => C.material[i * 2 + 1], ids = Array.from({ length: q.count }, (_, i) => q.offset + i), low = Math.min(...ids.map(y)), end = ids.filter(i => y(i) < low + 12), c = [0, 1, 2].map(k => end.reduce((a, i) => a + P[i * 3 + k], 0) / end.length); return inside(c) > .012; }).length;
        return { off, label: document.getElementById('make-model-label')?.textContent, left: gap(-1), right: gap(1) };
      });
      const top = !['trousers', 'cargo', 'shorts', 'skirt'].includes(kind), ok = !top || (r.left < .04 && r.right < .04 && !r.off);
      if (!ok) bad.push(`${k} ${kind}`);
      console.log(ok ? 'PASS' : 'FAIL', k, kind, r.label, 'shoulder gaps', r.left, r.right, r.off ? r.off + ' sleeve(s) off the arm' : '', errs.length ? 'errors: ' + errs.join(' | ') : '');
      const box = await p.locator('#make-3d').boundingBox();
      await p.screenshot({ path: path.join(out, `body-${k}-${kind}.png`), clip: { x: box.x + 150, y: box.y + 40, width: 360, height: 600 } });
    }
    await ctx.close();
  }
  fs.writeFileSync(path.join(out, 'models.json'), JSON.stringify(models));
  console.log(bad.length ? `${bad.length} failed: ${bad.join(', ')}` : 'All tops stayed on.');
  await b.close(); process.exitCode = bad.length ? 1 : 0;
})();
