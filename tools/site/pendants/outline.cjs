// How wide each pendant is, row by row, at every frame of its turning film, read from its model: build-big-pendants.py uses it to lift the
// pendant off the chain in the films. node tools/site/pendants/outline.cjs <site address> <out.json>  (Playwright)
const { chromium } = require('playwright'), fs = require('fs'), [site, file] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(), out = {};
  await p.goto(site + '/product.html?item=war-witnesses-tee', { waitUntil: 'load' });
  for (const { slug } of JSON.parse(fs.readFileSync('pendant-collection/catalog.json'))) out[slug] = await p.evaluate(async slug => {
    const T = window.THREE, g = await window.showroomAssets.model('/pendant-collection/models/' + slug + '-discovery.glb?plain'), pts = [], chain = [], v = new T.Vector3(); g.scene.updateMatrixWorld(true);
    g.scene.traverse(o => { if (!o.isMesh) return; let n = o, name = ''; while (n) { name += n.name; n = n.parent; } const a = o.geometry.attributes.position, to = /sculptural/i.test(name) ? pts : chain; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); to.push(v.x, v.y, v.z); } });
    const box = q => { const m = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < q.length; i++) { m[i % 3] = Math.min(m[i % 3], q[i]); m[3 + i % 3] = Math.max(m[3 + i % 3], q[i]); } return m; };
    const B = box(pts), R = 160, rows = [];
    for (let f = 0; f < 240; f++) { const c = Math.cos(f * Math.PI / 120), d = Math.sin(f * Math.PI / 120), lo = Array(R).fill(9), hi = Array(R).fill(-9); for (let i = 0; i < pts.length; i += 3) { const r = Math.min(R - 1, Math.floor((B[4] - pts[i + 1]) / (B[4] - B[1]) * R)), x = pts[i] * c + pts[i + 2] * d; if (x < lo[r]) lo[r] = x; if (x > hi[r]) hi[r] = x; } rows.push(lo.map((x, i) => [+x.toFixed(4), +hi[i].toFixed(4)])); }
    return { pendant: B, chain: box(chain), rows };
  }, slug);
  fs.writeFileSync(file, JSON.stringify(out)); await b.close();
})();
