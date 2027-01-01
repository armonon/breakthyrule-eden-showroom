#!/usr/bin/env node
// The Garment Lab's ready-made fitting models (site/lab-people.mjs): models/lab-people/. Needs Playwright and sharp.
//   node tools/lab/build-ready-people.cjs try <folder> [how many]   random people to choose from: <n>.png and <n>.json
//   node tools/lab/build-ready-people.cjs bodies <chosen.json>       builds their bodies ([{ id, character }]) and packs them
//   node tools/lab/build-ready-people.cjs drapes [id…]               drapes each starting pattern on them, and takes their stills
// Run `bodies` then `drapes` again when the character generator, its data or a recipe changes (tools/lab/ready-people.test.mjs
// says so), and `drapes` when the solver, a starting pattern or Design's first garment changes. A few minutes in software GL.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), { createHash } = require('node:crypto');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '../..'), out = path.join(root, 'models/lab-people'), index = path.join(out, 'people.json');
const KIND = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', wasm: 'application/wasm' };
const server = http.createServer((q, a) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/lab') p = '/lab.html'; const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': KIND[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); });
const name = (id, bytes, kind) => `${id}-${createHash('sha256').update(bytes).digest('hex').slice(0, 10)}.${kind}`;
const inTurns = async (list, work, lanes = 2) => { const left = [...list]; await Promise.all(Array.from({ length: lanes }, async () => { while (left.length) await work(left.shift()); })); };

async function pack(bytes) {
  const { NodeIO } = await import('@gltf-transform/core'), { ALL_EXTENSIONS, EXTTextureWebP, EXTMeshoptCompression } = await import('@gltf-transform/extensions'), { MeshoptDecoder, MeshoptEncoder } = await import('meshoptimizer'), { prune, resample } = await import('@gltf-transform/functions'), sharp = (await import('sharp')).default;
  await MeshoptDecoder.ready; await MeshoptEncoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), doc = await io.readBinary(new Uint8Array(bytes)), rootOf = doc.getRoot();
  // Face shapes: the resting expression goes into the mesh and only the two blinks stay, as character-ara.js parse() does.
  const baked = new Set(), FACE = /^(Skin|Mouth|Skin details|Eyes|Eyebrows|Eyelashes)$/;
  for (const mesh of rootOf.listMeshes()) {
    const names = mesh.getExtras().targetNames || [], weights = mesh.getWeights();
    for (const prim of mesh.listPrimitives()) {
      const targets = prim.listTargets(); if (!targets.length) continue;
      for (const at of ['POSITION', 'NORMAL']) { const base = prim.getAttribute(at); if (!base || baked.has(base)) continue; baked.add(base); const a = Float32Array.from(base.getArray()); targets.forEach((t, k) => { const w = weights[k] || 0, d = t.getAttribute(at)?.getArray(); if (w && d) for (let i = 0; i < a.length; i++) a[i] += d[i] * w; }); base.setArray(a); }
      const face = FACE.test(prim.getMaterial()?.getName() || ''); targets.forEach((t, k) => { if (!face || !/^eyeBlink(Left|Right)$/.test(names[k])) prim.removeTarget(t); });
    }
    const kept = mesh.listPrimitives().some(p => p.listTargets().length) ? names.filter(n => /^eyeBlink(Left|Right)$/.test(n)) : [];
    mesh.setWeights(kept.map(() => 0)); mesh.setExtras({ ...mesh.getExtras(), targetNames: kept });
  }
  for (const node of rootOf.listNodes()) node.setWeights([]);
  await doc.transform(prune({ keepAttributes: true, keepLeaves: true, keepExtras: true }));
  // Every part shares one vertex list, which still holds the skin cut away under the clothes. What no triangle uses takes
  // its neighbour's values (nothing left to pack), but for the soles: the floor is measured from the lowest point of all.
  const prims = rootOf.listMeshes().flatMap(mesh => mesh.listPrimitives()), shared = prims[0].getAttribute('POSITION'), P = shared.getArray(), used = new Uint8Array(shared.getCount());
  for (const prim of prims) { if (prim.getAttribute('POSITION') !== shared || !prim.getIndices()) { used.fill(1); break; } for (const i of prim.getIndices().getArray()) used[i] = 1; }
  let low = Infinity; for (let i = 0; i < used.length; i++) low = Math.min(low, P[i * 3 + 1]); for (let i = 0; i < used.length; i++) if (P[i * 3 + 1] < low + .02) used[i] = 1;
  const emptied = new Set(), empty = accessor => { if (!accessor || emptied.has(accessor)) return; emptied.add(accessor); const a = accessor.getArray().slice(), n = accessor.getElementSize(); let last = used.indexOf(1); for (let i = 0; i < used.length; i++) if (used[i]) last = i; else for (let k = 0; k < n; k++) a[i * n + k] = a[last * n + k]; accessor.setArray(a); };
  for (const prim of prims) for (const at of prim.listSemantics()) empty(prim.getAttribute(at));
  // Rounded floats pack to a third of the bytes: an eighth of a millimetre on a body, half a point of a picture.
  const done = new Set(), round = (accessor, step) => { if (!accessor || done.has(accessor) || accessor.getComponentType() !== 5126) return; done.add(accessor); accessor.setArray(Float32Array.from(accessor.getArray(), v => Math.round(v / step) * step)); };
  for (const prim of prims) { round(prim.getAttribute('POSITION'), 2 ** -13); round(prim.getAttribute('NORMAL'), 2 ** -6); round(prim.getAttribute('TEXCOORD_0'), 2 ** -11); round(prim.getAttribute('WEIGHTS_0'), 2 ** -7); for (const t of prim.listTargets()) { round(t.getAttribute('POSITION'), 2 ** -14); round(t.getAttribute('NORMAL'), 2 ** -6); } }
  for (const texture of rootOf.listTextures()) { const image = sharp(Buffer.from(texture.getImage())), { width } = await image.metadata(), most = /teeth|tongue/.test(texture.getName()) ? 128 : /eye/.test(texture.getName()) ? 512 : 1024; texture.setImage(new Uint8Array(await image.resize({ width: Math.min(most, width) }).webp({ quality: 78, alphaQuality: 80, effort: 6 }).toBuffer())).setMimeType('image/webp'); }
  doc.createExtension(EXTTextureWebP).setRequired(true); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  return Buffer.from(await io.writeBinary(doc));
}
// every page is a fresh browser profile
async function lab(browser, prepare, hash = '#make') { const ctx = await browser.newContext({ viewport: { width: 1200, height: 1000 } }), page = await ctx.newPage(); page.on('pageerror', e => console.log('page:', e.message.slice(0, 160))); await page.route(/fonts\.g|cloudflare|\/api\//, r => r.abort()); if (prepare) await page.addInitScript(prepare.run, prepare.with); await page.goto(`http://127.0.0.1:${server.address().port}/lab${hash}`, { waitUntil: 'domcontentloaded' }); return page; }
const wear = character => ({ run: c => { try { localStorage.setItem('btr-lab-random-model', JSON.stringify(c)); } catch {} }, with: character });
const draped = page => page.waitForFunction(() => { const d = window.btrMake?.room?.debug(); return d && d.cloth?.visible && !d.solving && d.st.hung?.held && d.st.hung.block === btrMake.project.block && d.st.hung.draft === btrMake.project.draft?.sign && /Draped/.test(document.querySelector('#make-status').textContent) && d.st.simPositions; }, null, { timeout: 240000 });
const settle = async page => { let last = ''; for (;;) { await draped(page); await page.waitForTimeout(1500); const now = await page.evaluate(() => { const d = btrMake.room.debug(), p = d.st.simPositions; return d.solving || !p ? '' : p.length + ':' + p[0] + ':' + p[300]; }); if (now && now === last) return; last = now; } };

module.exports = { pack, name };
if (require.main === module) (async () => {
  await new Promise(go => server.listen(0, '127.0.0.1', go)); const [what, ...rest] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    if (what === 'try') {
      const folder = rest[0]; fs.mkdirSync(folder, { recursive: true });
      await inTurns(Array.from({ length: Number(rest[1]) || 8 }, (_, n) => n), async n => {
        const page = await lab(browser, null, ''); const c = await page.evaluate(async n => { const L = await import('/site/lab-character.mjs?v=17'), sys = await L.loadCharacterSystem({ poseOnly: true }); const c = L.randomCharacter(sys.schema, sys.R); c.appearance.sex = n % 2; for (const k of ['weight', 'muscle', 'belly']) if (typeof c.appearance[k] === 'number') c.appearance[k] = Math.max(-.2, Math.min(.55, c.appearance[k])); sys.R.validate(sys.schema, { ...c.appearance }); return c; }, n); await page.context().close();
        const seen = await lab(browser, wear(c)); await settle(seen); await seen.locator('#make-3d').screenshot({ path: path.join(folder, n + '.png') }); fs.writeFileSync(path.join(folder, n + '.json'), JSON.stringify(c)); console.log('person', n); await seen.context().close();
      });
    } else if (what === 'bodies') {
      const chosen = JSON.parse(fs.readFileSync(rest[0], 'utf8')).filter(p => rest.length < 2 || rest.includes(p.id)), people = [], done = fs.existsSync(index) ? JSON.parse(fs.readFileSync(index, 'utf8')) : null; fs.mkdirSync(out, { recursive: true });
      await inTurns(chosen, async ({ id, character }) => {
        const page = await lab(browser, wear(character), ''); const person = { id, character, bodies: {}, drapes: [] };
        for (const variant of ['bare', 'top']) {
          const made = await page.evaluate(async ([c, top]) => {
            const { loadFabric, createFittingRoom } = await import('/site/lab-fitting.mjs?v=104'); await loadFabric(); const el = document.createElement('div'); el.style.cssText = 'width:300px;height:300px'; document.body.append(el);
            const room = createFittingRoom(el); room.setModel('random'); const body = await room.prepareBody({ top, wide: top });
            const rows = await new Promise(done => { const q = indexedDB.open('btr-ara-characters'); q.onsuccess = () => { const o = q.result.transaction('glb').objectStore('glb'), k = o.getAllKeys(), v = o.getAll(); o.transaction.oncomplete = () => done(k.result.map((x, i) => [x, v.result[i]])); }; });
            const [key, kept] = rows.sort((a, b) => b[1].at - a[1].at)[0], bytes = new Uint8Array(kept.glb); let text = ''; for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
            return { kind: body.kind, measurements: body.measurements, height: kept.height, key: key.split('|').slice(3).join('|').replaceAll(location.origin, ''), worker: BTRAra.WORKER, glb: btoa(text) };
          }, [character, variant === 'top']);
          if (made.kind !== 'real') throw Error(id + ': no body');
          const raw = Buffer.from(made.glb, 'base64'), small = await pack(raw), file = name(id + '-' + variant, small, 'glb'); fs.writeFileSync(path.join(out, file), small); person.worker = made.worker;
          person.bodies[variant] = { key: made.key, file, height: made.height, measurements: made.measurements }; console.log(file, Math.round(raw.length / 1024), '->', Math.round(small.length / 1024), 'KB');
        }
        people.push(person); await page.context().close();
      });
      const worker = people[0].worker; if (done?.worker === worker) people.push(...done.people.filter(p => !people.some(q => q.id === p.id)));
      people.sort((a, b) => a.id.localeCompare(b.id)); for (const p of people) { delete p.worker; p.character = { ...p.character, person: p.id }; }
      fs.writeFileSync(index, JSON.stringify({ worker, people }));
    } else if (what === 'drapes') {
      const all = JSON.parse(fs.readFileSync(index, 'utf8')), sharp = require('sharp');
      await inTurns(all.people.filter(p => !rest.length || rest.includes(p.id)), async person => {
        person.drapes = []; fs.writeFileSync(index, JSON.stringify(all));
        const page = await lab(browser, wear(person.character));
        for (const kind of ['first', 'tshirt', 'hoodie', 'crewneck', 'cargo', 'dress', 'shorts', 'trousers', 'skirt']) {
          if (kind !== 'first') { await page.evaluate(k => document.querySelector(`#make-bases [data-kind=${k}]`).click(), kind); await page.waitForTimeout(1200); } await settle(page);
          const made = await page.evaluate(async () => { const P = await import('/site/lab-people.mjs?v=1'), d = btrMake.room.debug(); return { person: d.body.person?.id, ...P.patternOf(btrMake.room.project), cloth: [...d.st.simPositions].map(v => Math.round(v / P.DRAPE_STEP)), ready: BTRAra.stats.ready }; });
          if (made.person !== person.id) throw Error(person.id + ' did not come from its file');
          const bytes = Buffer.from(new Int16Array(made.cloth).buffer), file = name(person.id + '-' + kind, bytes, 'bin'); fs.writeFileSync(path.join(out, file), bytes); person.drapes.push({ sign: made.sign, shape: made.shape, file }); console.log(file, bytes.length);
          if (kind === 'first') { const shot = await page.evaluate(() => { const { renderer, scene, camera } = btrMake.room.debug(); renderer.setPixelRatio(2); renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png').split(',')[1]; }), still = await sharp(Buffer.from(shot, 'base64')).resize({ height: 900 }).webp({ quality: 80 }).toBuffer(); person.still = name(person.id, still, 'webp'); fs.writeFileSync(path.join(out, person.still), still); }
        }
        await page.context().close();
      }); fs.writeFileSync(index, JSON.stringify(all));
      const entry = path.join(root, 'site/lab-product-entry.js'); fs.writeFileSync(entry, fs.readFileSync(entry, 'utf8').replace(/\/\* people \*\/[\s\S]*?\/\* \/people \*\//, () => `/* people */${JSON.stringify(all.people.map(p => [p.id, p.bodies.bare.file, p.still]))}/* /people */`));
      const used = new Set(['people.json', ...all.people.flatMap(p => [p.still, ...Object.values(p.bodies).map(b => b.file), ...p.drapes.map(d => d.file)])]); for (const f of fs.readdirSync(out)) if (!used.has(f)) fs.unlinkSync(path.join(out, f));
    } else console.log('try | bodies | drapes');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e.stack.slice(0, 900)); process.exit(1); });
