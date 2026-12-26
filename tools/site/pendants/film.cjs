// The turning films and stills of the necklaces, drawn from their models (pendant-collection/models/<slug>-discovery.glb), so a change to a model
// shows in the films too.   node tools/site/pendants/film.cjs <site address> <folder> <still|film> [slug...]
//   still  <slug>-full.png, <slug>-detail.png (frame 0)       film  <slug>-hung-*.{mp4,webp} and <slug>-close-*.{mp4,webp}, 240 frames, 10 s
// Picture and see-through part lie side by side in the film (site: transparent-spin.js). Playwright and ffmpeg; slow without a graphics card.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), { spawn, execFileSync } = require('child_process');
const [, , site, dir, what, ...only] = process.argv, N = 240, VIEWS = { full: ['hung', 640, 900], detail: ['close', 1220, 900] };
const at = +process.env.FRAME || 0, SS = +process.env.SS || 2;
(async () => {
  let sink = null; // frames come from the page as raw RGBA, straight colour
  const srv = http.createServer((q, r) => { r.setHeader('access-control-allow-origin', '*'); const c = []; q.on('data', d => c.push(d)).on('end', async () => { await sink(Buffer.concat(c)); r.end(); }); }).listen(0); await new Promise(r => srv.on('listening', r));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message));
  await p.goto(site + '/product.html?item=war-witnesses-tee', { waitUntil: 'load' });
  const slugs = only.length ? only : JSON.parse(fs.readFileSync('pendant-collection/catalog.json')).map(i => i.slug);
  for (const slug of slugs) for (const view of (process.env.VIEW || 'full,detail').split(',')) {
    const [name, W, H] = VIEWS[view], base = `${dir}/${slug}`, t0 = Date.now();
    await p.evaluate(async ({ slug, view, W, H, SS, model }) => {
      const T = window.THREE; window.film?.r.dispose(); window.film?.r.forceContextLoss();
      const r = new T.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true }); r.setPixelRatio(1); r.setSize(W * SS, H * SS); r.setClearColor(0, 0); r.toneMapping = T.NoToneMapping;
      // a jeweller's light tent: a pale dome, brighter above, two long soft boxes and dark cards that draw the edges
      const room = new T.Scene(); room.add(new T.Mesh(new T.SphereGeometry(20, 48, 32), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float u=p.y*.5+.5;vec3 c=mix(vec3(.11,.113,.118),vec3(.88,.89,.91),smoothstep(.14,.86,u));gl_FragColor=vec4(c,1.);}' })));
      const card = (x, y, z, w, h, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v * 1.01, v * 1.04), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
      card(-6, 3.5, 6, 3.2, 8, 3.6); card(7, 1, 4, 1.6, 8, 2.8); card(0, 8, 2, 8, 4, 2.2); card(3, 1.5, 8, 1.2, 3, 1.3); card(-7, 0, -4, 2.5, 6, 1.8); card(6, 2, -6, 2.5, 6, 1.8); card(-2.2, -.5, 8, 1.4, 5, .05); card(0, -7, 3, 7, 3, .5);
      const env = new T.PMREMGenerator(r).fromScene(room, .015, .1, 100).texture;
      const g = (await window.showroomLoadProductModel(model + slug + '-discovery.glb')).scene, sc = new T.Scene(), turn = new T.Group(); sc.add(turn); turn.add(g); sc.environment = env;
      let chain, pend; g.updateMatrixWorld(true); g.traverse(o => { if (o.isMesh) o.material = new T.MeshStandardMaterial({ color: 0xd9dbde, metalness: 1, roughness: .2, envMapIntensity: 1.05, vertexColors: !!o.geometry.attributes.color, side: T.DoubleSide }); if (/chain/i.test(o.name)) chain = o; if (/sculptural/i.test(o.name)) pend = o; });
      // framed so nothing leaves the picture at any angle
      const reach = o => { let q = 0, lo = 9, hi = -9; const v = new T.Vector3(); o.traverse(m => { if (!m.isMesh) return; const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); q = Math.max(q, Math.hypot(v.x, v.z)); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } }); return { q, lo, hi }; };
      const P = reach(pend), C = reach(chain), pad = 1.035, lo = P.lo, hi = view === 'full' ? C.hi : P.hi + .002, q = view === 'full' ? Math.max(P.q, C.q) : P.q; 
      const h = Math.max((hi - lo) / 2, q * H / W) * pad, D = 1.6, cam = new T.PerspectiveCamera(2 * Math.atan(h / (D - q)) * 180 / Math.PI, W / H, .05, 6); cam.position.set(0, (hi + lo) / 2, D); cam.lookAt(0, (hi + lo) / 2, 0);
      const cv = new OffscreenCanvas(W, H), x = cv.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high';
      window.film = { r, async shot(f, url) { turn.rotation.y = f * Math.PI * 2 / 240; r.render(sc, cam); x.clearRect(0, 0, W, H); x.drawImage(r.domElement, 0, 0, W, H); await fetch(url, { method: 'POST', body: x.getImageData(0, 0, W, H).data }); } };
    }, { slug, view, W, H, SS, model: process.env.MODELS || '/pendant-collection/models/' });
    const url = `http://127.0.0.1:${srv.address().port}/`, shot = f => p.evaluate(([f, u]) => window.film.shot(f, u), [f, url]);
    const still = file => new Promise(done => { sink = async d => { fs.writeFileSync(base + '.raw', d); execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', W + 'x' + H, '-i', base + '.raw', '-frames:v', '1', ...(file.endsWith('.webp') ? ['-c:v', 'libwebp', '-quality', '90'] : []), file]); fs.unlinkSync(base + '.raw'); done(); }; });
    if (what === 'still') { const s = still(`${base}-${view}.png`); await shot(at); await s; console.log(slug, view, Date.now() - t0, 'ms'); continue; }
    const s = still(`${base}-${name}-poster.webp`); await shot(0); await s;
    const enc = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', W + 'x' + H, '-r', '24', '-i', '-', '-filter_complex', '[0]split[a][b];[b]alphaextract,format=rgb24[m];[a]format=rgb24[c];[c][m]hstack,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-movflags', '+faststart', `${base}-${name}-packed.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    sink = d => new Promise(r => enc.stdin.write(d) ? r() : enc.stdin.once('drain', r));
    for (let f = 0; f < N; f++) await shot(f);
    enc.stdin.end(); await new Promise(r => enc.on('close', r)); console.log(slug, name, Math.round((Date.now() - t0) / 1000), 's');
  }
  await b.close(); srv.close();
})();
