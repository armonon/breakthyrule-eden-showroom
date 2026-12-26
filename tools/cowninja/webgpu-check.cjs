// COWNinja on WebGPU, the way most visitors play it, drawn in software. Headless Chromium otherwise falls back to WebGL2,
// where broken pipelines never show; on WebGPU one of them freezes the picture while the game runs on.
//   node tools/cowninja/webgpu-check.cjs <url of the site> <out folder> [query, e.g. q=1] [steps down, default 1]
// Plays, takes the graphics steps, saves a picture after each and fails on any refused frame or a picture that stands still.
// One or two minutes. A headless browser has no surface to show WebGPU on, so the canvas is given a texture of its own.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , base, out, query = '', steps = '1'] = process.argv; if (!base || !out) { console.log('usage: webgpu-check.cjs <url> <out> [query] [steps]'); process.exit(0); }
fs.mkdirSync(out, { recursive: true });
const inPage = () => {
  if (!window.GPUAdapter) return;
  window.gpuErrors = []; const ask = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (...a) { const d = await ask.apply(this, a); window.gpuDevice = d; d.addEventListener('uncapturederror', e => gpuErrors.push(e.error.message.slice(0, 300))); d.lost.then(i => gpuErrors.push('LOST ' + i.message)); return d; };
  const P = GPUCanvasContext.prototype, held = new WeakMap(); let shown;
  P.configure = function (o) { held.set(this, { o }); }; P.unconfigure = function () { held.delete(this); }; P.getConfiguration = function () { return held.get(this)?.o ?? null; };
  P.getCurrentTexture = function () { const s = held.get(this), c = this.canvas; if (!s.t || s.w !== c.width || s.h !== c.height) { s.w = c.width; s.h = c.height; s.t = s.o.device.createTexture({ size: [s.w, s.h], format: s.o.format, usage: 23 }); } shown = s; return s.t; };
  // A frame waits for the last one to be drawn, or the queue grows for ever in software.
  const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(t => { const d = window.gpuDevice; d ? d.queue.onSubmittedWorkDone().then(() => f(performance.now())) : f(t); });
  window.picture = async () => { const s = shown, d = s.o.device, row = Math.ceil(s.w / 64) * 256, b = d.createBuffer({ size: row * s.h, usage: 9 }), e = d.createCommandEncoder(); e.copyTextureToBuffer({ texture: s.t }, { buffer: b, bytesPerRow: row }, [s.w, s.h]); d.queue.submit([e.finish()]); await b.mapAsync(1);
    const a = new Uint8Array(b.getMappedRange()), im = new ImageData(s.w, s.h), bgr = /bgra/.test(s.o.format); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const i = y * row + x * 4, j = (y * s.w + x) * 4; im.data[j] = a[i + (bgr ? 2 : 0)]; im.data[j + 1] = a[i + 1]; im.data[j + 2] = a[i + (bgr ? 0 : 2)]; im.data[j + 3] = 255; }
    b.destroy(); const c = document.createElement('canvas'); c.width = s.w; c.height = s.h; c.getContext('2d').putImageData(im, 0, 0); return c.toDataURL(); };
};
(async () => {
  const began = Date.now(), say = (...a) => console.log(((Date.now() - began) / 1000).toFixed(0) + 's', ...a); let bad = 0;
  const browser = await chromium.launch({ args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan,WebGPU', '--use-vulkan=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  try {
    const page = await (await browser.newContext({ viewport: { width: 256, height: 144 } })).newPage(); await page.addInitScript(inPage);
    page.on('pageerror', e => { bad++; say('page error', e.message.slice(0, 200)); });
    await page.goto(`${base}/cowninja.html?${query}`, { waitUntil: 'commit' }); await page.waitForFunction(() => window.cowNinja, null, { timeout: 120000, polling: 500 });
    say('ready', await page.evaluate(() => { cowNinja.begin(); return document.getElementById('cn-backend').textContent; }));
    await page.keyboard.down('Shift');   // Shift alone runs
    const shot = async name => { const url = await page.evaluate(() => picture()); fs.writeFileSync(path.join(out, name + '.png'), Buffer.from(url.split(',')[1], 'base64')); return url; };
    for (let n = 0; n <= +steps; n++) {
      if (n) say('graphics level', await page.evaluate(() => cowNinja.stepDown()));
      await page.waitForTimeout(3000); const a = await shot(`level-step${n}-a`), at = await page.evaluate(() => cowNinja.foot.state.x); await page.waitForTimeout(3000); const b = await shot(`level-step${n}-b`), to = await page.evaluate(() => cowNinja.foot.state.x);
      const errors = await page.evaluate(() => gpuErrors.splice(0)), still = a === b; if (errors.length || still) bad++;
      say(`after ${n} steps: x ${at.toFixed(1)} to ${to.toFixed(1)}, picture ${still ? 'STANDS STILL' : 'moves'}, ${errors.length} refused`, errors.slice(0, 2).join(' | '));
    }
  } finally { await browser.close(); }
  console.log(bad ? 'FAILED' : 'ok'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAILED', e.message.slice(0, 300)); process.exit(1); });
