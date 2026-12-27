#!/usr/bin/env node
// The Garment Lab's six starting patterns, measured and drawn by the Lab's own pattern engine (size M), for the
// guides under /make/ (tools/seo/build.mjs). Writes site/data/pattern-blocks.json and images/patterns/<kind>.svg.
//   node tools/seo/build-pattern-blocks.cjs
// Needs Playwright. Run it when the engine (site/form/) or the marks (site/lab-pattern-marks.mjs) change.
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const root = path.join(__dirname, '../..');
const TYPE = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const server = http.createServer((q, r) => {
  const name = decodeURIComponent(q.url.split('?')[0]);
  if (name === '/blank') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><script src="/assets/three.min.js"></script>'); }
  const file = path.join(root, name);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', TYPE[path.extname(file)] || 'application/octet-stream'); fs.createReadStream(file).pipe(r);
});
server.listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/blank`);
    const out = await page.evaluate(async () => {
      const F = await import('/site/form/form-fabric.mjs'), M = await import('/site/lab-pattern-marks.mjs');
      const result = { sizes: {}, blocks: {} };
      for (const p of F.AVATAR_PRESETS) result.sizes[p.size] = p.measurements;
      for (const kind of ['tshirt', 'hoodie', 'shorts', 'trousers', 'skirt', 'dress']) {
        const block = { pieces: [], fabric: {} };
        for (const preset of F.AVATAR_PRESETS) {
          const g = F.createGarmentTemplate(kind, preset.size, { avatar: structuredClone(preset.measurements), avatarProfile: structuredClone(F.DEFAULT_AVATAR_PROFILE) });
          try { const f = M.fabricNeeded(F, g, 1500); block.fabric[preset.size] = f; } catch (e) { block.fabric[preset.size] = null; }
          if (preset.size !== 'M') continue;
          for (const q of g.pieces) {
            const o = F.patternOutline(q).points, xs = o.map(a => a.x), ys = o.map(a => a.y);
            block.pieces.push({ name: q.name, role: q.role, cut: q.cutQuantity, w: Math.round(Math.max(...xs) - Math.min(...xs)), h: Math.round(Math.max(...ys) - Math.min(...ys)), allowance: q.seamAllowance });
          }
          block.seams = g.seams.map(s => { const at = e => { const q = g.pieces.find(x => x.id === e.pieceId); return { piece: q?.name, edge: q?.edgeNames?.[e.edgeIndex] || '' }; }; return { a: at(s.a), b: at(s.b), kind: s.kind || '' }; });
          block.svg = M.patternSvg(F, g, { size: 'M', art: false });
        }
        result.blocks[kind] = block;
      }
      return result;
    });
    fs.mkdirSync(path.join(root, 'images/patterns'), { recursive: true });
    for (const [kind, b] of Object.entries(out.blocks)) { fs.writeFileSync(path.join(root, 'images/patterns', kind + '.svg'), require('./web-pattern.cjs')(b.svg)); delete b.svg; }
    fs.writeFileSync(path.join(root, 'site/data/pattern-blocks.json'), JSON.stringify(out, null, 1) + '\n');
    console.log('patterns:', Object.keys(out.blocks).join(', '));
  } finally { await browser.close(); server.close(); }
});
