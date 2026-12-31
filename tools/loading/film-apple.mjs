// node tools/loading/film-apple.mjs [--frames=48] [--size=96]: films the brand's 3D apple (the homepage's model and light)
// turning once and draws every frame as a bitmap in the manner of site/eden-apple-red-bitmap.png: hard square pixels, red,
// white and black, a red outline, the shading an ordered dot pattern. One sheet of frames, assets/loading/apple-turn.webp, one image
// pixel per dot; loading-apple.css plays it and scales it up unsmoothed.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { openPage, sleep } from '../agent/headless-chrome.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url)), arg = (k, d) => +(process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1] || d);
const FRAMES = arg('frames', 48), SIZE = arg('size', 96), COLS = 8;
const html = `<!doctype html><body><script src="/assets/three.min.js"></script><script src="/asset-loader.js"></script></body>`;
const types = { '.js': 'text/javascript', '.wasm': 'application/wasm' };
const server = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/film') { r.writeHead(200, { 'content-type': 'text/html' }).end(html); return; }
  const p = path.normalize(path.join(root, u)); if (!p.startsWith(root) || !fs.existsSync(p)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const page = await openPage({ width: 800, height: 600 }); await page.goto(`http://127.0.0.1:${server.address().port}/film`);
for (let i = 0; i < 50 && !await page.evaluate('!!(window.THREE && window.ShowroomGLTFLoader)').catch(() => 0); i++) await sleep(200);
const data = await page.evaluate(`(async () => {
  const T = THREE, S = ${SIZE}, N = ${FRAMES}, C = ${COLS}, OVER = 6;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(S * OVER, S * OVER); renderer.setClearColor(0, 0);
  renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .1, 100); scene.add(new T.HemisphereLight(0xffffff, 0x655d50, 2.3));
  const key = new T.DirectionalLight(0xfff4e3, 3.6); key.position.set(-3, 4, 5); scene.add(key); const rim = new T.DirectionalLight(0xdce8ff, 2); rim.position.set(4, 1, -3); scene.add(rim);
  const object = (await new ShowroomGLTFLoader().loadAsync('/site/netlify-snippets/apple-leaf-optimized.glb')).scene, ball = new T.Box3().setFromObject(object).getBoundingSphere(new T.Sphere());
  const turn = new T.Group(); object.position.sub(ball.center); turn.add(object); scene.add(turn); turn.scale.setScalar(1 / ball.radius);
  camera.position.set(0, .22, 1.0 / Math.sin(16 * Math.PI / 180) * .71); camera.lookAt(0, -.07, 0);
  const sheet = document.createElement('canvas'); sheet.width = S * C; sheet.height = S * Math.ceil(N / C); const c = sheet.getContext('2d'); c.imageSmoothingQuality = 'high'; let edge = 0;
  for (let i = 0; i < N; i++) { turn.rotation.y = -i / N * Math.PI * 2; renderer.render(scene, camera); 
    const big = document.createElement('canvas'); big.width = big.height = S * OVER; const bc = big.getContext('2d', { willReadFrequently: true }); bc.drawImage(renderer.domElement, 0, 0);
    const src = bc.getImageData(0, 0, S * OVER, S * OVER).data, cell = c.createImageData(S, S), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const RED = [224, 20, 38], WHITE = [255, 255, 255], BLACK = [10, 8, 9], one = v => Math.max(0, Math.min(1, v));
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let R = 0, G = 0, U = 0, A = 0; for (let v = 0; v < OVER; v++) for (let u = 0; u < OVER; u++) { const k = ((y * OVER + v) * S * OVER + x * OVER + u) * 4, a = src[k + 3] / 255; R += src[k] * a; G += src[k + 1] * a; U += src[k + 2] * a; A += a; }
      if (A < OVER * OVER * .5) continue; R /= A * 255; G /= A * 255; U /= A * 255;
      const hi = Math.max(R, G, U), lo = Math.min(R, G, U), sat = hi ? (hi - lo) / hi : 0, L = .3 * R + .59 * G + .11 * U, t = (B[(y & 3) * 4 + (x & 3)] + .5) / 16;
      const leaf = G > R * 1.15;
      let ink = RED;
      if (hi < .13) ink = BLACK; else if (sat < .38 && L > .42) ink = WHITE;   // the opening and the pupil; the eye and the lettering
      else if (leaf) ink = one((L - .2) / .42) > t ? WHITE : RED;
      else if (one((L - .27) / .4) > t) ink = WHITE; else if (one((.15 - L) / .16) > t) ink = BLACK;
      const o = (y * S + x) * 4; cell.data[o] = ink[0]; cell.data[o + 1] = ink[1]; cell.data[o + 2] = ink[2]; cell.data[o + 3] = 255; }
    const solid = (x, y) => x >= 0 && y >= 0 && x < S && y < S && cell.data[(y * S + x) * 4 + 3] > 0;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (solid(x, y) && !(solid(x - 1, y) && solid(x + 1, y) && solid(x, y - 1) && solid(x, y + 1))) { const o = (y * S + x) * 4; cell.data[o] = RED[0]; cell.data[o + 1] = RED[1]; cell.data[o + 2] = RED[2]; }
    c.putImageData(cell, (i % C) * S, Math.floor(i / C) * S); }
  const d = c.getImageData(0, 0, sheet.width, sheet.height).data; for (let y = 0; y < sheet.height; y++) for (let x = 0; x < sheet.width; x++) if ((x % S === 0 || x % S === S - 1 || y % S === 0 || y % S === S - 1) && d[(y * sheet.width + x) * 4 + 3] > 8) edge++;
  return { png: sheet.toDataURL('image/png').split(',')[1], edge, w: sheet.width, h: sheet.height };
})()`);
await page.close(); server.close();
if (data.edge) console.warn(`the apple touches the edge of its frame (${data.edge} pixels)`);
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'apple-')), 'sheet.png'), out = path.join(root, 'assets/loading/apple-turn.webp'); fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(tmp, Buffer.from(data.png, 'base64')); execFileSync('cwebp', ['-quiet', '-lossless', '-z', '9', tmp, '-o', out]); fs.rmSync(path.dirname(tmp), { recursive: true });
const css = path.join(root, 'loading-apple.css'), hash = createHash('sha256').update(fs.readFileSync(out)).digest('hex').slice(0, 12);
fs.writeFileSync(css, fs.readFileSync(css, 'utf8').replace(/url\("[^"]*"\)/, `url("/assets/loading/apple-turn.webp?v=${hash}")`));
console.log(`${FRAMES} frames of ${SIZE}px, ${data.w}×${data.h}, ${Math.round(fs.statSync(out).size / 1024)} KB`); process.exit(0);
