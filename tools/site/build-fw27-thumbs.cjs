// The small garment pictures in the FW27 product page's Garment boxes (site/product-studio.mjs mountCore): each FW27 body with nothing
// on it, and where its front print lies in that picture, so the page can lay the chosen graphic and cloth colour over it.
// Usage: node tools/site/build-fw27-thumbs.cjs <url of a local server of this repo>
// Writes core-collection/thumbs/fw27-<kind>.webp (transparent, 240x300) and site/data/fw27-thumbs.json (kind -> [x, y, w, h] of the
// front print's whole area, as fractions of the picture). Run it again when a body or CUT in site/featured-garment-materials.mjs changes.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const base = (process.argv[2] || 'http://127.0.0.1:8791').replace(/\/$/, ''), root = path.join(__dirname, '../..');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 600, height: 700 } });
  await p.goto(base + '/lab.html?gl=full', { waitUntil: 'load' });
  await p.waitForFunction(() => window.createGarmentViewer && window.THREE);
  const kinds = await p.evaluate(async () => Object.keys((await import('/site/featured-garment-materials.mjs?v=build')).CUT)), areas = {};
  fs.mkdirSync(path.join(root, 'core-collection/thumbs'), { recursive: true });
  for (const kind of kinds) {
    const r = await p.evaluate(async kind => {
      const el = document.createElement('div');
      el.style.cssText = 'position:fixed;left:0;top:0;width:240px;height:300px;z-index:99999;background:transparent';
      document.body.append(el);
      const m = await import('/site/recreations.mjs?v=13'), f = await import('/site/featured-garment-materials.mjs?v=build'), v = window.createGarmentViewer(el, { ...m.LOOK, wheelZoom: false });
      v.setAuto(false);
      const w = m.createWearer(v), piece = await f.fw27Piece(kind, 'war', 'thumb'), body = await m.measures(f.CUT[kind].body), [y, wide, high] = f.CUT[kind].front;
      const shot = () => new Promise(res => { const off = v.onGraphicsFrame(() => { off(); res(v.graphicsCanvas); }); v.redraw(); });
      // The whole front area in one flat colour no cloth has, to find it in the picture.
      const mark = document.createElement('canvas'); mark.width = 64; mark.height = Math.round(64 * high / wide); const mx = mark.getContext('2d'); mx.fillStyle = '#ff00ff'; mx.fillRect(0, 0, mark.width, mark.height);
      await w.show({ ...piece, id: piece.id + '-mark', cloth: '#eeeae0', front: { art: mark, box: [.5 - wide / 2 / body.w, y / body.h, .5 + wide / 2 / body.w, (y + high) / body.h] }, back: null });
      v.setZoom(w.zoom(240, 300)); v.view('front');
      const c = await shot(), t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0);
      const d = x.getImageData(0, 0, t.width, t.height).data; let l = t.width, r = 0, top = t.height, bot = 0;
      for (let j = 0; j < t.height; j++) for (let i = 0; i < t.width; i++) { const k = (j * t.width + i) * 4; if (d[k + 3] > 200 && d[k] > 150 && d[k + 2] > 150 && d[k + 1] < d[k] * .55) { l = Math.min(l, i); r = Math.max(r, i); top = Math.min(top, j); bot = Math.max(bot, j); } }
      await w.show(m.plain({ ...piece, id: piece.id + '-bare', cloth: '#eeeae0' })); v.view('front');
      const bare = (await shot()).toDataURL('image/webp', .9);
      v.destroy(); el.remove();
      return { bare, area: [l / t.width, top / t.height, (r - l + 1) / t.width, (bot - top + 1) / t.height].map(n => +n.toFixed(4)) };
    }, kind);
    areas[kind] = r.area;
    const file = path.join(root, `core-collection/thumbs/fw27-${kind}.webp`);
    fs.writeFileSync(file, Buffer.from(r.bare.split(',')[1], 'base64'));
    console.log(kind, r.area.join(' '), fs.statSync(file).size, 'bytes');
  }
  fs.writeFileSync(path.join(root, 'site/data/fw27-thumbs.json'), JSON.stringify(areas) + '\n');
  await b.close();
})();
