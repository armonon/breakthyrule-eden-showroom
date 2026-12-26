// Still pictures of the 3D blanks, shown on the Lab's Design stage while the 3D loads.
// Usage: node tools/lab/blank-posters.cjs <url of a local server of this repo>
// Writes models/gallery/still-<body>.webp and models/blanks/pants.webp (transparent, 360x450) with the same viewer and light the Lab uses.
// Run it again when a body, the cloth or the studio light changes.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const base = (process.argv[2] || 'http://127.0.0.1:8791').replace(/\/$/, '');
const names = ['tee', 'hood', 'crew', 'long', 'pants'];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 600, height: 700 } });
  await p.goto(base + '/lab.html?gl=full', { waitUntil: 'load' });
  await p.waitForFunction(() => window.createGarmentViewer && window.THREE);
  for (const n of names) {
    const url = await p.evaluate(async n => {
      const el = document.createElement('div');
      el.style.cssText = 'position:fixed;left:0;top:0;width:360px;height:450px;z-index:99999;background:transparent';
      document.body.append(el);
      const m = await import('/site/recreations.mjs?v=8'), v = window.createGarmentViewer(el, { ...m.LOOK, wheelZoom: false });
      v.setAuto(false);
      if (n === 'pants') await v.load('/models/blanks/pants.glb'); else { const w = m.createWearer(v); await w.show(await m.blank(n)); v.setZoom(w.zoom(360, 450)); }
      v.view('front');
      const shot = await new Promise(res => { const off = v.onGraphicsFrame(() => { off(); res(v.graphicsCanvas.toDataURL('image/webp', .86)); }); v.redraw(); });
      v.destroy(); el.remove();
      return shot;
    }, n);
    const file = path.join(__dirname, '../../models', n === 'pants' ? 'blanks/pants.webp' : `gallery/still-${n}.webp`);
    fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    console.log(file, fs.statSync(file).size, 'bytes');
  }
  await b.close();
})();
