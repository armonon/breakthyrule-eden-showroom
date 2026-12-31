// BREAKLINE: how the Nu Apple map looks (maps.js has its shape). A fairground street at night: cream plaster, dark
// cobble, brass edges, shop fronts for walls, neon blades with Nu Apple's own shop names, the lit NU APPLE gateway over
// the flag, bunting and bulb strings, rooftop launch decks, and the Moon Temple and the Observatory beyond the walls
// (each drawn once into a flat card). Plain and quiet at body height so fighters stand out; the decoration is above 3 m.
// Everything is merged by material and frozen. No lights are added.
import { plantGardens } from './map-canopy.js?v=82eefcfa7aab';
import { BOUNDS, BAY_X, PAD_X, TEAM, disposeTree } from './arena.js?v=82eefcfa7aab';
import { loadLife, buildLife } from './map-life.js?v=82eefcfa7aab';
import { makeStreet } from './map-street.js?v=82eefcfa7aab';
import { pierProud } from './pier.js?v=82eefcfa7aab';
import { setMist, makeAtmos, setProbes, tuneProbes, sampleProbes } from './atmos.js?v=82eefcfa7aab';

// The district's landmarks (assets/night/built), each drawn once into a card and stood round the street where
// night-district.js has them: key, file, x, z, card size. Four of the fourteen were left out to keep the download down.
const SKYLINE = [['temple', 'moon-temple', -56, 0, 34], ['observatory', 'shrine-observatory', 56, 0, 34], ['campanile', 'campanile', -30, -53, 34], ['cathedral', 'first-cathedral', 6, -62, 32],
  ['organ', 'organ-tower', 38, -52, 32], ['tower', 'high-tower', 30, 53, 36], ['rose', 'rose-window', -6, 62, 30], ['arches', 'three-arches', -38, 52, 30], ['chapel', 'redwood-chapel', -52, -30, 26], ['gate', 'girard-gate', 52, 30, 28]];
const SCENERY = Object.fromEntries(SKYLINE.map(([key, file]) => [key, `/assets/night/built/${file}.glb`]));
// The district's own scans (CC0, see assets/look-pilot/CREDITS.txt): colour, normal and roughness maps.
const SCANS = {
  plaster: ['/assets/look-pilot/rooms/plaster_col.jpg', '/assets/look-pilot/rooms/plaster_nor.jpg'],
  stone: ['/assets/look-pilot/ground/Travertine004_Color.jpg', '/assets/look-pilot/ground/Travertine004_NormalGL.jpg'],
  cobble: ['/assets/look-pilot/ground/PavingStones150_Color.jpg', '/assets/look-pilot/ground/PavingStones150_NormalGL.jpg', '/assets/look-pilot/ground/PavingStones150_Roughness.jpg'],
  wood: ['/assets/beyond-eden/scan/planks-d.webp', '/assets/beyond-eden/scan/planks-n.webp'],
  // Poly Haven (CC0): plastered_wall, a worn, patchy plaster laid over the clean one in places; roof_slates_03.
  worn: ['/assets/breakline/form/tex/plaster-worn.webp'],
  slate: ['/assets/breakline/form/tex/roof-slate.webp', '/assets/breakline/form/tex/roof-slate-n.webp'],
};
const got = {};          // fetched once for the life of the page
let loading = null;

// ---------------------------------------------------------------- the Form look (docs/breakline/8-realism-plan.md, wave 1 A)
// The street's architecture modelled in Form Studio over this layout and lit at night there: assets/breakline/form/
// nuapple.level.json is the document, tools/breakline/form/build-glb.mjs bakes it into this GLB (geometry by surface,
// a lightmap on uv1, each material's surface id in its extras). The boxes stay the collision; until the GLB has
// arrived (or if it never does) the map draws its own box look, and the parts of it the GLB covers are kept apart
// (`form:` bins) so they can be hidden when it lands.
const FORM_GLB = '/assets/breakline/form/nuapple.glb';
// Which of the map's own parts the Form look replaces: box tags, and the named sections floor / walls / lamps / upper.
// The GLB's scene extras carry the same list; this copy decides the routing before the GLB has loaded.
const FORM_COVERS = new Set(['floor', 'walls', 'lamps', 'upper', 'arcade', 'column', 'walkway', 'pier', 'stair', 'parapet', 'endsign', 'bill', 'screen', 'booth', 'kiosk', 'tower', 'stall', 'bench', 'plinth', 'rail', 'shed', 'gatepost', 'arch', 'roofdeck']);
const formOn = () => !/[?&]form=0\b/.test(location.search) && window.breaklineLook !== 'boxes';   // menu LOOK: boxes (main.js)
// What a bullet meets, per Form surface id (Form: app/level-kit.ts SURFACES[id].hit).
export const SURFACE_HIT = { plaster: 'plaster', stone: 'stone', cobble: 'cobble', brass: 'brass', iron: 'metal', wood: 'wood', glass: 'glass', window: 'glass', roof: 'stone', cloth: 'cloth', dark: 'wood', neon: 'glass', lamp: 'glass', sign: 'wood', paper: 'cloth', rust: 'metal', grime: 'plaster' };
// Before the GLB (or without it): a surface per tag, as the box look paints them.
const TAG_SURFACE = { arcade: ['roof', 'plaster'], column: ['brass', 'plaster'], walkway: ['wood', 'wood'], pier: ['brass', 'iron'], stair: ['wood', 'wood'], parapet: ['brass', 'stone'], endsign: ['brass', 'dark'], bill: ['brass', 'plaster'], screen: ['brass', 'plaster'],
  booth: ['wood', 'plaster'], kiosk: ['wood', 'plaster'], tower: ['wood', 'plaster'], stall: ['wood', 'plaster'], bench: ['wood', 'wood'], plinth: ['brass', 'stone'], rail: ['brass', 'stone'], shed: ['roof', 'wood'], gatepost: ['brass', 'plaster'], arch: ['brass', 'dark'],
  roofdeck: ['wood', 'stone'], crate: ['wood', 'wood'], barrel: ['wood', 'wood'], wagon: ['wood', 'wood'], cart: ['wood', 'wood'], counter: ['wood', 'wood'], planter: ['cloth', 'stone'], edge: ['roof', 'plaster'], front: ['roof', 'plaster'], barrier: ['glass', 'glass'] };
// A box's key, as tools/breakline/export-layout.mjs writes it (its bounds).
const boxKey = b => [b.minX, b.maxX, b.minY || 0, b.maxY, b.minZ, b.maxZ].map(v => (+(+v).toFixed(4)).toFixed(3)).join(',');
// The surface (Form id and what a bullet meets) of a box at a point on it, or of the street floor ('floor').
const banners = [];   // the big banners the game hangs on the hoardings (postOn): centre, half size, which way they face
export function surfaceOf(box, p) {
  const pick = id => ({ id, hit: SURFACE_HIT[id] || 'plaster' });
  if (!box || box === 'floor') return pick('cobble');
  // A prop on the box (a poster, a neon letter, a sign: Form's prop table) is what the shot met, if the point is on it.
  const props = got.form?.extras?.props;
  if (p && props) { const x = p.x ?? p[0], y = p.y ?? p[1], z = p.z ?? p[2], e = .04;
    for (const q of props) if (x > q.min[0] - e && x < q.max[0] + e && y > q.min[1] - e && y < q.max[1] + e && z > q.min[2] - e && z < q.max[2] + e) return { ...pick(q.surface), form: true, prop: q.kind }; }
  if (p && p.x !== undefined) for (const q of banners) if (Math.abs(p.y - q.y) < q.h && Math.abs(q.alongX ? p.x - q.x : p.z - q.z) < q.w && Math.abs(q.alongX ? p.z - q.z : p.x - q.x) < .05) return { ...pick('paper'), form: true, prop: 'banner', proud: .012 };
  const table = got.form?.extras?.surfaces?.[boxKey(box.whole || box)], top = p && Math.abs((p.y ?? p[1]) - box.maxY) < .03;
  if (table) return { ...pick(top ? table.top : table.side), form: true, proud: p && !top ? pierProud(box, p.x ?? p[0], p.y ?? p[1], p.z ?? p[2], p.nx || 0, p.nz || 0) : 0 };   // form: read from the drawn Form look's own table
  const t = TAG_SURFACE[box.tag] || TAG_SURFACE[box.kind] || ['plaster', 'plaster'];
  return pick(top ? t[0] : t[1]);
}

export function loadNuApple() {
  if (loading) return loading;
  const glb = (key, url) => new window.ShowroomGLTFLoader().loadAsync(url).then(g => { got[key] = g.scene; });
  const load = url => new Promise((res, rej) => new window.THREE.TextureLoader().load(url, res, undefined, rej));
  // A scan that fails to load leaves the code-drawn texture in its place.
  const scan = ([key, urls]) => Promise.all(urls.map(u => load(u).catch(() => null))).then(t => { got[key] = t; });
  const models = Object.entries(SCENERY).map(([key, url]) => glb(key, url).catch(e => console.warn('[breakline] landmark', key, e)));
  if (formOn() && !/[?&]gardens=0\b/.test(location.search))
    models.push(glb('garden', '/assets/breakline/form/exposition.glb?v=25c').catch(e=>console.warn('[breakline] Exposition Gardens unavailable',e)));
  // The Form look: geometry, the lightmap (no material uses it as a glTF texture, so it is fetched by index) and the
  // scene's extras (covers, surface table, lights). Missing or broken, the box look stays.
  const form = !formOn() ? null : new window.ShowroomGLTFLoader().loadAsync(FORM_GLB).then(async g => {
    const extras = g.scene.userData || {}, lm = extras.lightmap;
    const lightmap = lm ? await g.parser.getDependency('texture', lm.texture) : null;
    // The light probes (Form's bakeProbes): a small picture, read back as bytes for atmos.js (shader and ctx.lightAt).
    let probes = null;
    try { const pr = extras.probes; if (pr) { const t = await g.parser.getDependency('texture', pr.texture), im = t.image, c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); probes = { ...pr, pixels: new Uint8Array(x.getImageData(0, 0, c.width, c.height).data.buffer) }; t.dispose(); } } catch (e) { console.warn('[breakline] no light probes', e); }
    got.form = { scene: g.scene, extras, lightmap, probes };
  }).catch(e => console.warn('[breakline] the Form look did not load; the box look stays', e));
  return loading = Promise.all([...Object.entries(SCANS).map(scan), ...models, loadLife().then(r => { got.life = r; }), form]);
}

// Nu Apple's trades (as on its streets in nu-apple-life.js): name, neon, ground, the word on the blade.
const SHOPS = [['APPLE PAWN', '#ffcf7a', '#3a1d0b', 'PAWN'], ['NOODLE BAR', '#ff7b5c', '#2a0d08', 'NOODLE'], ['RECORDS', '#7bd8ff', '#0b1d2a', 'RECORDS'], ['PENNY ARCADE', '#e47bff', '#1d0b2a', 'ARCADE'],
  ['MADAME FORTUNE', '#ffd35c', '#2a1a08', 'FORTUNE'], ['ALL-NITE DINER', '#9dffb0', '#0b2a14', 'DINER'], ['THE BIJOU', '#ffe066', '#1e1a08', 'BIJOU'], ['CAFE 1893', '#ffb877', '#2a1608', 'CAFE']];

export function buildNuApple(scene, L) {
  let floorCovered = null;   // the street floor, when the Form look replaces it
  const phone = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const THREE = window.THREE, merge = window.ShowroomBufferGeometryUtils.mergeGeometries;
  const root = new THREE.Group(); root.name = 'Nu Apple'; scene.add(root);
  const life = buildLife(scene, L, root);

  // ---------------------------------------------------------------- textures, small and shared
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const texture = (c, repeat = true) => { const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const speckle = (g, w, h, base, n, spread) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = rand() < .5 ? `rgba(0,0,0,${rand() * spread})` : `rgba(255,240,215,${rand() * spread})`; g.fillRect(rand() * w, rand() * h, 1 + rand() * 5, 1 + rand() * 5); } };
  // Plaster: three layers of smooth, tiling value noise (soft stains, trowel marks, fine grain), so it holds up close to.
  const noise = (cells) => { const v = Array.from({ length: cells * cells }, () => rand() * 2 - 1), ease = t => t * t * (3 - 2 * t);
    return (u, w) => { const x = u * cells, y = w * cells, i = x | 0, j = y | 0, a = ease(x - i), b = ease(y - j), at = (p, q) => v[(q % cells) * cells + p % cells];
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  // The scans, copied so each build can set its own wrap and repeat (the picture itself is shared).
  const scan = (t, srgb, rep = 1) => { if (!t) return null; const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; c.anisotropy = 8; c.repeat.set(rep, rep); c.needsUpdate = true; return c; };
  const plasterScan = scan(got.plaster?.[0], true), plasterNor = scan(got.plaster?.[1], false);
  const plaster = plasterScan || texture(canvas(512, 512, (g, w, h) => {
    const img = g.createImageData(w, h), stain = noise(7), trowel = noise(31), grain = noise(173);
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) {
      const u = x / w, v = y / h, d = stain(u, v) * 7 + trowel(u, v) * 5 + grain(u, v) * 7;
      img.data[k] = 201 + d; img.data[k + 1] = 187 + d; img.data[k + 2] = 156 + d * .9; img.data[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }));
  const woodScan = scan(got.wood?.[0], true), woodNor = scan(got.wood?.[1], false), stoneScan = scan(got.stone?.[0], true), stoneNor = scan(got.stone?.[1], false);
  const wood = woodScan || texture(canvas(256, 256, (g, w, h) => { speckle(g, w, h, '#6e4a30', 900, .1); g.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 0; x < w; x += 42) g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,220,170,.08)'; for (let x = 3; x < w; x += 42) g.fillRect(x, 0, 3, h); }));
  const stones = canvas(512, 512, (g, w, h) => { g.fillStyle = '#17181c'; g.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = -1; x < 16; x++) { const v = 40 + rand() * 26; g.fillStyle = `rgb(${v},${v + 1},${v + 5})`; g.fillRect(x * 32 + (y % 2) * 16 + 2, y * 32 + 2, 28, 28); } });
  const cobbleScan = scan(got.cobble?.[0], true), cobbleNor = scan(got.cobble?.[1], false), cobbleRough = scan(got.cobble?.[2], false);
  const cobble = cobbleScan || new THREE.CanvasTexture(stones); cobble.wrapS = cobble.wrapT = THREE.RepeatWrapping; cobble.colorSpace = THREE.SRGBColorSpace; cobble.anisotropy = 8;
  for (const t of [cobble, cobbleNor, cobbleRough]) t?.repeat.set(22, 14);

  // One tiling noise picture for every surface's variation (stains, wear, puddles), the sky's cloud and the moon's face:
  // three unrelated channels of smooth value noise, each two octaves.
  const noiseTex = (() => { const N = 256, c = canvas(N, N, g => { const img = g.createImageData(N, N), ch = [[5, 19], [9, 37], [3, 13]].map(([a, b]) => [noise(a), noise(b)]);
    for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k += 4) { for (let q = 0; q < 3; q++) img.data[k + q] = 127.5 + 127.5 * Math.max(-1, Math.min(1, ch[q][0](x / N, y / N) * .75 + ch[q][1](x / N, y / N) * .45)); img.data[k + 3] = 255; }
    g.putImageData(img, 0, 0); }); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t; })();
  // The night's look (bl-ten wave 2), every number that was tuned by eye. ?light=gain:8,amb:.2 tries others for a visit;
  // breaklineCtx.light({ ... }) sets them live.
  const LOOK = { gain: 5, amb: .3, dir: .3, shade: .55, occ: .85, hemi: .9, moon: 1.1, fill: .25, probe: 9, keep: .6, wet: 1, mirror: 1.18, neon: 2.65, glow: 1.5, bulb: 2.85, sign: 1.75, gun: 1, env: 1 };
  for (const kv of (location.search.match(/[?&]light=([^&]+)/)?.[1] || '').split(',')) { const [k, v] = kv.split(':'); if (k in LOOK && isFinite(+v)) LOOK[k] = +v; }
  // Where the moon stands: Form's sky (the GLB's extras) says, so the moon in the sky, the light on the landmarks and the
  // shadows in the bake agree. Until the GLB is in, the level document's own numbers (34° up, 200° round).
  const moonDir = new THREE.Vector3(-.779, .559, -.284);

  // Shop fronts: 4.5 m square cells. Quiet and dark up to the awning, the lit name above it.
  const shopAtlas = texture(canvas(1024, 512, g => {
    SHOPS.forEach(([name, neon, bg], i) => {
      const x = (i % 4) * 256, y = ((i / 4) | 0) * 256, Y = m => y + 256 - m / 4.5 * 256;
      g.fillStyle = '#8d8270'; g.fillRect(x, y, 256, 256);
      g.fillStyle = '#4a3f36'; g.fillRect(x + 10, Y(2.6), 236, Y(0) - Y(2.6));
      g.fillStyle = '#2b2a2c'; g.fillRect(x + 24, Y(2.25), 128, Y(.55) - Y(2.25)); g.fillRect(x + 172, Y(2.25), 60, Y(0) - Y(2.25));
      g.fillStyle = 'rgba(255,200,120,.10)'; g.fillRect(x + 28, Y(2.2), 58, Y(.6) - Y(2.2)); g.fillRect(x + 90, Y(2.2), 58, Y(.6) - Y(2.2));
      for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? '#7a3a34' : '#b9ad95'; g.fillRect(x + 10 + k * 23.6, Y(2.95), 23.6, 17); }
      g.fillStyle = bg; g.fillRect(x + 8, Y(3.85), 240, Y(3.05) - Y(3.85));
      g.save(); g.font = 'bold 30px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = neon; g.shadowBlur = 14; g.fillStyle = neon; g.fillText(name, x + 128, Y(3.45), 224); g.restore();
      g.fillStyle = '#3b3430'; for (const wx of [40, 112, 184]) g.fillRect(x + wx, Y(4.4), 32, 24);
    });
  }), false);
  const bladeAtlas = texture(canvas(512, 384, g => {
    SHOPS.forEach(([, neon, bg, word], i) => {
      const x = i * 64; g.fillStyle = bg; g.fillRect(x, 0, 64, 384); g.strokeStyle = neon; g.lineWidth = 4; g.shadowColor = neon; g.shadowBlur = 10; g.strokeRect(x + 7, 7, 50, 370);
      const letters = [...word], size = Math.min(44, 330 / letters.length); g.font = `900 ${size}px "Arial Black", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = neon;
      letters.forEach((c, k) => g.fillText(c, x + 32, 192 + (k - (letters.length - 1) / 2) * size * 1.02)); g.shadowBlur = 0;
    });
  }), false);
  // Print and age (shared by the banners, the playbills and the gate sign). `grain` works on the pixels once, at load:
  // cloth or paper tooth, ink that took unevenly, and the fine speckle a camera sees; `weather` lays stains, runs of
  // rain from the top edge, folds and darkened edges over one sheet.
  const grain = (c, { weave = 0, speck = 10, ink = .06 } = {}) => { const g = c.getContext('2d'), w = c.width, h = c.height, img = g.getImageData(0, 0, w, h), d = img.data; let s = 91;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { if (!d[i + 3]) continue;
      const t = weave ? ((x % 3 === 0 ? -1 : .4) + (y % 3 === 0 ? -1 : .4)) * weave : 0, n = (r() - .5) * speck, lum = (d[i] + d[i + 1] + d[i + 2]) / 765, k = 1 - ink * r() * (1 - lum);
      d[i] = d[i] * k + t + n; d[i + 1] = d[i + 1] * k + t + n; d[i + 2] = d[i + 2] * k + t + n * .8; }
    g.putImageData(img, 0, 0); return c; };
  const weather = (g, x, y, w, h, { stains = 12, runs = 9, folds = [], edge = .5 } = {}) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let k = 0; k < stains; k++) { const sx = x + rand() * w, sy = y + rand() * h, sr = (.04 + rand() * .22) * w, gr = g.createRadialGradient(sx, sy, sr * .2, sx, sy, sr);
      gr.addColorStop(0, `rgba(72,48,22,${.05 + rand() * .1})`); gr.addColorStop(.8, `rgba(60,40,18,${.03 + rand() * .05})`); gr.addColorStop(1, 'rgba(60,40,18,0)'); g.fillStyle = gr; g.fillRect(sx - sr, sy - sr, sr * 2, sr * 2); }
    for (let k = 0; k < runs; k++) { const rx = x + rand() * w, len = (.2 + rand() * .7) * h, wd = (.006 + rand() * .02) * w, gr = g.createLinearGradient(0, y, 0, y + len);
      gr.addColorStop(0, `rgba(40,30,20,${.1 + rand() * .14})`); gr.addColorStop(1, 'rgba(40,30,20,0)'); g.fillStyle = gr; g.fillRect(rx, y, wd, len); }
    for (const f of folds) { const fy = y + f * h, gr = g.createLinearGradient(0, fy - h * .02, 0, fy + h * .02);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.42, 'rgba(0,0,0,.1)'); gr.addColorStop(.5, 'rgba(255,244,220,.14)'); gr.addColorStop(.62, 'rgba(0,0,0,.06)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, fy - h * .02, w, h * .04); }
    for (const [x0, y0, x1, y1] of [[x, 0, x + w * .12, 0], [x + w, 0, x + w * .88, 0], [0, y, 0, y + h * .07], [0, y + h, 0, y + h * .9]]) { const gr = g.createLinearGradient(x0, y0, x1, y1);
      gr.addColorStop(0, `rgba(30,20,12,${edge * .5})`); gr.addColorStop(1, 'rgba(30,20,12,0)'); g.fillStyle = gr; g.fillRect(x, y, w, h); }
    g.restore(); };
  // The fair's banners on the hoardings: painted canvas, hemmed and stitched, hung by brass eyelets, the picture printed
  // in two inks a little off register, faded towards the top, stained by rain and creased where it was folded.
  const PW = phone ? 256 : 512, PH = PW * 2;
  const BANNERS = [['THE GREAT', 'EXPOSITION', '#7a2f28', 'palace'], ['MIDNIGHT', 'CAROUSEL', '#1f4450', 'tent'], ['HALL OF', 'WONDERS', '#5a4320', 'moon'], ['NU APPLE', 'FAIR 1893', '#3b2a55', 'wheel']];
  const posters = texture(grain(canvas(PW * 4, PH, g => {
    g.scale(PW / 512, PW / 512);
    BANNERS.forEach(([a, b, ink, art], i) => {
      const x = i * 512, cream = '#ead9ae', dark = 'rgba(20,10,6,.55)';
      g.save(); g.translate(x, 0); g.beginPath(); g.rect(0, 0, 512, 1024); g.clip();
      g.fillStyle = '#c9bb98'; g.fillRect(0, 0, 512, 1024);                                     // raw canvas, the hem
      const field = g.createLinearGradient(0, 30, 0, 994); field.addColorStop(0, ink); field.addColorStop(1, ink);
      g.fillStyle = field; g.fillRect(30, 30, 452, 964);
      const fade = g.createLinearGradient(0, 30, 0, 994); fade.addColorStop(0, 'rgba(255,236,200,.24)'); fade.addColorStop(.45, 'rgba(255,236,200,.05)'); fade.addColorStop(1, 'rgba(0,0,0,.3)');
      g.fillStyle = fade; g.fillRect(30, 30, 452, 964);
      const glow = g.createRadialGradient(256, 500, 20, 256, 500, 300); glow.addColorStop(0, 'rgba(255,214,140,.34)'); glow.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = glow; g.fillRect(30, 200, 452, 600);
      // the frame: a heavy rule, a fine rule, and a fan in each corner
      g.strokeStyle = cream; g.lineWidth = 7; g.strokeRect(52, 52, 408, 920); g.lineWidth = 2; g.strokeRect(66, 66, 380, 892);
      for (const [cx, cy, r0] of [[66, 66, 0], [446, 66, 1], [446, 958, 2], [66, 958, 3]]) for (let k = 1; k <= 4; k++) { g.beginPath(); g.arc(cx, cy, k * 11, r0 * Math.PI / 2, (r0 + 1) * Math.PI / 2); g.stroke(); }
      // the picture, drawn as an engraver would: outline, hatching on the shadow side
      g.save(); g.translate(256, 500); g.lineCap = 'round';
      const twice = draw => { g.save(); g.translate(3, 3); g.strokeStyle = g.fillStyle = dark; draw(); g.restore(); g.strokeStyle = g.fillStyle = cream; draw(); };
      if (art === 'wheel') twice(() => {
        g.lineWidth = 5; g.beginPath(); g.arc(0, -20, 150, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, -20, 136, 0, 7); g.stroke(); g.beginPath(); g.arc(0, -20, 70, 0, 7); g.stroke();
        for (let k = 0; k < 16; k++) { const t = k / 16 * 6.2832, cx = Math.cos(t), sy = Math.sin(t); g.lineWidth = 2; g.beginPath(); g.moveTo(cx * 16, -20 + sy * 16); g.lineTo(cx * 150, -20 + sy * 150); g.stroke();
          g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx * 150, -20 + sy * 150); g.lineTo(cx * 150, -6 + sy * 150); g.stroke(); g.fillRect(cx * 150 - 9, -6 + sy * 150, 18, 15); }
        g.beginPath(); g.arc(0, -20, 16, 0, 7); g.fill(); g.lineWidth = 7; g.beginPath(); g.moveTo(0, -20); g.lineTo(-96, 188); g.moveTo(0, -20); g.lineTo(96, 188); g.stroke(); g.fillRect(-140, 186, 280, 9); });
      else if (art === 'tent') twice(() => {
        g.beginPath(); g.moveTo(0, -180); g.lineTo(-170, -50); g.lineTo(170, -50); g.closePath(); g.fill(); g.fillRect(-3, -214, 6, 40); g.beginPath(); g.moveTo(3, -214); g.lineTo(46, -202); g.lineTo(3, -190); g.fill();
        for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(-149 + k * 42.5, -50, 21, 0, Math.PI); g.fill(); }
        g.lineWidth = 5; for (let k = 0; k < 5; k++) { const px = -140 + k * 70; g.beginPath(); g.moveTo(px, -28); g.lineTo(px, 150); g.stroke(); }
        for (let k = 0; k < 4; k++) { const hx = -105 + k * 70, hy = 60 + (k % 2 ? -22 : 14); g.beginPath(); g.ellipse(hx, hy, 24, 12, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(hx + 14, hy - 6); g.lineTo(hx + 28, hy - 34); g.lineTo(hx + 38, hy - 26); g.lineTo(hx + 24, hy + 2); g.fill();
          g.lineWidth = 4; g.beginPath(); g.moveTo(hx - 14, hy + 8); g.lineTo(hx - 20, hy + 34); g.moveTo(hx + 12, hy + 8); g.lineTo(hx + 20, hy + 32); g.stroke(); }
        g.fillRect(-176, 150, 352, 12); g.fillRect(-150, 168, 300, 8); });
      else if (art === 'palace') twice(() => {
        g.beginPath(); g.arc(0, -40, 92, Math.PI, 0); g.fill(); g.fillRect(-6, -176, 12, 46); g.beginPath(); g.arc(0, -182, 11, 0, 7); g.fill();
        g.fillRect(-150, -40, 300, 14); for (let k = 0; k < 9; k++) g.fillRect(-140 + k * 33.5, -20, 13, 150); g.fillRect(-160, 130, 320, 14); g.fillRect(-176, 150, 352, 12); g.fillRect(-192, 168, 384, 10);
        for (const s of [-1, 1]) { g.fillRect(s * 172 - 15, -110, 30, 240); g.beginPath(); g.moveTo(s * 172 - 21, -110); g.lineTo(s * 172, -168); g.lineTo(s * 172 + 21, -110); g.fill(); }
        g.lineWidth = 1.5; for (let k = 0; k < 14; k++) { const t = Math.PI + (k + .5) / 14 * Math.PI; g.beginPath(); g.moveTo(Math.cos(t) * 108, -40 + Math.sin(t) * 108); g.lineTo(Math.cos(t) * 190, -40 + Math.sin(t) * 190); g.stroke(); } });
      else twice(() => {
        g.beginPath(); g.arc(0, -10, 120, 0, 7); g.fill(); g.save(); g.fillStyle = ink; g.beginPath(); g.arc(46, -34, 104, 0, 7); g.fill(); g.restore();
        for (const [sx, sy, sr] of [[70, -120, 15], [128, -30, 10], [60, 40, 12], [-150, -150, 8], [150, 110, 7], [-130, 130, 9]]) { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? sr * .42 : sr, t = k / 10 * 6.2832 - 1.5708; g.lineTo(sx + Math.cos(t) * r, sy + Math.sin(t) * r); } g.fill(); }
        g.lineWidth = 1.5; for (let k = 0; k < 24; k++) { const t = k / 24 * 6.2832; g.beginPath(); g.moveTo(Math.cos(t) * 146, -10 + Math.sin(t) * 146); g.lineTo(Math.cos(t) * (k % 2 ? 176 : 196), -10 + Math.sin(t) * (k % 2 ? 176 : 196)); g.stroke(); } });
      g.restore();
      // the words: a shadow ink under the cream, a rule and a ribbon
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const word = (t, y, px, wd) => { g.font = `900 ${px}px Georgia, 'Times New Roman', serif`; g.fillStyle = dark; g.fillText(t, 259, y + 3, wd); g.fillStyle = cream; g.fillText(t, 256, y, wd); };
      word(a, 150, 62, 340); g.fillStyle = cream; g.fillRect(150, 200, 212, 4); g.fillRect(190, 212, 132, 2);
      g.fillStyle = cream; g.beginPath(); g.moveTo(84, 792); g.lineTo(428, 792); g.lineTo(406, 833); g.lineTo(428, 874); g.lineTo(84, 874); g.lineTo(106, 833); g.closePath(); g.fill();
      g.font = "900 54px Georgia, 'Times New Roman', serif"; g.fillStyle = ink; g.fillText(b, 256, 836, 280);
      g.font = "italic 600 24px Georgia, 'Times New Roman', serif"; g.fillStyle = cream; g.fillText('every night · admit all', 256, 916, 320);
      // hem: a row of stitches; eyelets with the rust they left
      g.strokeStyle = 'rgba(70,56,36,.7)'; g.lineWidth = 2; g.setLineDash([9, 7]); g.strokeRect(15, 15, 482, 994); g.setLineDash([]);
      for (const [ex, ey] of [[26, 26], [256, 22], [486, 26], [26, 998], [486, 998], [22, 512], [490, 512]]) {
        const run = g.createLinearGradient(0, ey, 0, ey + 90); run.addColorStop(0, 'rgba(110,60,22,.4)'); run.addColorStop(1, 'rgba(110,60,22,0)'); g.fillStyle = run; g.fillRect(ex - 5, ey, 10, 90);
        const br = g.createRadialGradient(ex - 2, ey - 2, 1, ex, ey, 11); br.addColorStop(0, '#f1d58c'); br.addColorStop(.6, '#a57a34'); br.addColorStop(1, '#4e3712'); g.fillStyle = br; g.beginPath(); g.arc(ex, ey, 11, 0, 7); g.fill();
        g.fillStyle = '#0d0906'; g.beginPath(); g.arc(ex, ey, 5, 0, 7); g.fill(); }
      weather(g, 0, 0, 512, 1024, { stains: 14, runs: 11, folds: [.335, .668], edge: .55 });
      g.restore();
    });
  }), { weave: 5, speck: 12, ink: .22 }), false); posters.anisotropy = 8;
  // The canvas's own relief: the weave, the two fold lines, and the slow billow of cloth pinned only at its eyelets.
  const postersNor = (() => { const w = phone ? 512 : 1024, h = w / 4, c = canvas(w, h, () => {}), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
    const H = (x, y) => { const u = (x % (w / 4)) / (w / 4), v = y / h; return Math.sin(u * 9 + v * 5) * .5 + Math.sin(u * 3.1 - v * 7.3) * .8 + Math.sin(v * 21 + u * 2) * .25
      - Math.exp(-((v - .335) ** 2) / .0002) * 1.3 - Math.exp(-((v - .668) ** 2) / .0002) * 1.3 + ((x & 1) ^ (y & 1) ? .12 : 0); };
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const dx = (H(x + 1, y) - H(x - 1, y)) * 1.6, dy = (H(x, y + 1) - H(x, y - 1)) * 1.6, l = Math.hypot(dx, dy, 1);
      d[i] = (-dx / l * .5 + .5) * 255; d[i + 1] = (dy / l * .5 + .5) * 255; d[i + 2] = (1 / l * .5 + .5) * 255; d[i + 3] = 255; }
    g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; })();
  const gateSign = texture(grain(canvas(1024, 160, (g, w) => {
    // an enamelled iron sheet: a sheen across it, a bevelled gilt frame, rivets, rust creeping in from the edges
    const sheet = g.createLinearGradient(0, 0, 0, 160); sheet.addColorStop(0, '#2a1810'); sheet.addColorStop(.45, '#1b0f0a'); sheet.addColorStop(1, '#120a07'); g.fillStyle = sheet; g.fillRect(0, 0, w, 160);
    for (let k = 0; k < 70; k++) { const e = rand() < .5, rx = e ? rand() * w : (rand() < .5 ? rand() * 40 : w - rand() * 40), ry = e ? (rand() < .5 ? rand() * 22 : 160 - rand() * 22) : rand() * 160, rr = 3 + rand() * 14, gr = g.createRadialGradient(rx, ry, 0, rx, ry, rr);
      gr.addColorStop(0, `rgba(120,62,24,${.25 + rand() * .3})`); gr.addColorStop(1, 'rgba(120,62,24,0)'); g.fillStyle = gr; g.fillRect(rx - rr, ry - rr, rr * 2, rr * 2); }
    g.strokeStyle = '#6e4f1e'; g.lineWidth = 8; g.strokeRect(7, 7, w - 14, 146); g.strokeStyle = '#d9a95a'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, 148); g.strokeStyle = 'rgba(255,236,180,.55)'; g.lineWidth = 1.5; g.strokeRect(4.5, 4.5, w - 9, 151);
    for (let k = 0; k <= 16; k++) for (const ry of [16, 144]) { const rx = 18 + k * (w - 36) / 16, br = g.createRadialGradient(rx - 1, ry - 1, .5, rx, ry, 4.5); br.addColorStop(0, '#f3dc9a'); br.addColorStop(1, '#5a4016'); g.fillStyle = br; g.beginPath(); g.arc(rx, ry, 4.5, 0, 7); g.fill(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ffb347'; g.shadowBlur = 28; g.fillStyle = '#ffe2a6'; g.font = '900 88px Georgia, serif'; g.fillText('NU APPLE', w / 2, 66, 940);
    g.shadowBlur = 10; g.font = '600 26px Georgia, serif'; g.fillStyle = '#ffc9a0'; g.fillText('WHERE THE FAIR NEVER ENDED', w / 2, 128, 940);
  }), { speck: 9, ink: 0 }), false);
  const soft = texture(canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,190,110,.55)'); r.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), false);

  // ---------------------------------------------------------------- materials, one mesh each
  const std = (o) => new THREE.MeshStandardMaterial(o), flat = o => new THREE.MeshBasicMaterial(o);
  const mats = {
    plaster: std({ map: plaster, normalMap: plasterNor, color: plasterScan ? 0xdccfae : 0xffffff, roughness: .9 }), wall: std({ map: stoneScan || plaster, normalMap: stoneScan ? stoneNor : plasterNor, color: 0x9a8f84, roughness: .95 }),
    wood: std({ map: wood, normalMap: woodNor, color: woodScan ? 0xb08c70 : 0xffffff, roughness: .75 }), dark: std({ color: 0x25252b, roughness: .8 }),
    brass: std({ color: 0xc89a4e, roughness: .35, metalness: .65, emissive: 0x2a1c08 }), green: std({ color: 0x24382a, roughness: 1 }),
    shops: flat({ map: shopAtlas, color: 0xd8d0c4 }), blades: flat({ map: bladeAtlas }), posters: std({ map: posters, normalMap: postersNor, normalScale: new THREE.Vector2(.9, .9), color: 0xd8d0c0, roughness: .93, emissive: 0x2a251d, emissiveMap: posters }), gate: flat({ map: gateSign }),
    bulbs: flat({ color: new THREE.Color(1, .82, .52).multiplyScalar(LOOK.bulb) }), bunting: flat({ vertexColors: true, side: THREE.DoubleSide }), wire: flat({ color: 0x0d0c10 }),
    pools: flat({ map: soft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    crate: std({ map: wood, normalMap: woodNor, color: woodScan ? 0xb08c70 : 0xffffff, roughness: .75 }),
    ember: flat({ color: TEAM[0].color }), tide: flat({ color: TEAM[1].color }),
  };
  // Real surfaces without pictures: wear worked out in the shader from where a point is in the street, so it needs no uv
  // and no texture. `paint` is brushed paint with chips down to the wood and dust at the foot, `brass` tarnish in patches
  // with handled parts kept bright, `cloth` a weave with fading, damp stains and a grubby lower edge.
  function aged(mat, kind) {
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAgeP;').replace('#include <project_vertex>', '#include <project_vertex>\nvAgeP = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vAgeP; float ageRough = 0.;
        float ageH( vec3 p ) { p = fract( p * .3183099 + .1 ); p *= 17.; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
        float ageN( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3. - 2. * f );
          return mix( mix( mix( ageH( i ), ageH( i + vec3( 1, 0, 0 ) ), f.x ), mix( ageH( i + vec3( 0, 1, 0 ) ), ageH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
                      mix( mix( ageH( i + vec3( 0, 0, 1 ) ), ageH( i + vec3( 1, 0, 1 ) ), f.x ), mix( ageH( i + vec3( 0, 1, 1 ) ), ageH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float big = ageN( vAgeP * 1.7 ), mid = ageN( vAgeP * 7.3 + 11. ), fine = ageN( vAgeP * 34. + 5. ), near = smoothstep( 26., 6., length( vAgeP - cameraPosition ) );
        ` + (kind === 'paint' ? `
          float brush = ageN( vAgeP * vec3( 55., 5., 55. ) ), chip = smoothstep( .74, .8, mid * .8 + fine * .12 + big * .14 ) * near;
          diffuseColor.rgb *= .78 + .3 * big + .16 * ( brush - .5 ) * near;
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .2, .16, .125 ) * ( .8 + .3 * fine ), chip * .55 );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .23, .2, .16 ), smoothstep( .5, 0., vAgeP.y ) * ( .25 + .3 * mid ) );
          ageRough = chip * .2 - ( 1. - chip ) * .22 * big;` : kind === 'brass' ? `
          float tar = smoothstep( .38, .7, big * .6 + mid * .4 );
          diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .42, .36, .26 ), tar * .7 );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .2, .34, .27 ), smoothstep( .78, .9, mid * .5 + fine * .5 ) * tar * .35 * near );
          diffuseColor.rgb *= .92 + .16 * fine * near; ageRough = tar * .38;` : `
          float weave = ( sin( ( vAgeP.x + vAgeP.z ) * 420. ) * sin( vAgeP.y * 420. + ( vAgeP.x - vAgeP.z ) * 180. ) ) * near * near;
          diffuseColor.rgb *= ( .8 + .26 * big ) * ( 1. + .07 * weave );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( .333 ) ) ) * vec3( 1.03, .98, .9 ), .18 + .22 * big );
          diffuseColor.rgb *= 1. - .3 * smoothstep( .55, .8, mid * .6 + ageN( vAgeP * vec3( 3., .6, 3. ) ) * .4 );`) + ` }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor + ageRough, .08, 1. );');
    };
    mat.customProgramCacheKey = () => 'nuapple-aged-' + kind; return mat;
  }
  aged(mats.dark, 'paint'); aged(mats.brass, 'brass');
  const bins = {};
  // While `routing` is set, what is drawn belongs to a part the Form look replaces and goes into a `form:` bin of its own
  // ('arch': only the architecture's materials, so posters, bulbs and signs on a covered box stay; 'all': everything).
  const ARCH = new Set(['plaster', 'wall', 'wood', 'brass', 'dark', 'green', 'crate']);
  let routing = false;
  const covered = part => formOn() && FORM_COVERS.has(part);
  const add = (key, geo) => (bins[(routing === 'all' || (routing === 'arch' && ARCH.has(key))) ? 'form:' + key : key] ??= []).push(geo);
  const route = part => { routing = part && covered(part) ? 'all' : false; };
  // A box from corners, its texture in metres.
  function cube(key, x0, x1, y0, y1, z0, z1, metres = 2) {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), uv = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal;
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    for (let i = 0; i < uv.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)); uv.setXY(i, (ay > .5 ? p.getX(i) : ax > .5 ? p.getZ(i) : p.getX(i)) / metres, (ay > .5 ? p.getZ(i) : p.getY(i)) / metres); }
    add(key, g);
  }
  // A flat picture: centre, size, turn about y, and the part of the atlas it shows.
  function panel(key, w, h, x, y, z, ry, u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i));
    g.rotateY(ry); g.translate(x, y, z);
    const was = routing; routing = false; add(key, g); routing = was;   // pictures always stay, whoever's look is on
  }
  const trim = (b, y = b.maxY, key = 'brass', t = .07) => cube(key, b.minX - .02, b.maxX + .02, y - t, y - .002, b.minZ - .02, b.maxZ + .02);
  const body = (key, b, metres) => cube(key, b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ, metres);
  // A poster on each long face of a tall wall.
  banners.length = 0;
  function postOn(b, n) {
    const alongZ = b.maxZ - b.minZ > b.maxX - b.minX, len = alongZ ? b.maxZ - b.minZ : b.maxX - b.minX, count = Math.max(1, Math.floor(len / 1.6));
    for (let i = 0; i < count; i++) for (const s of [-1, 1]) {
      const at = (alongZ ? b.minZ : b.minX) + (i + .5) * len / count, u = ((n + i + (s > 0 ? 2 : 0)) % 4) / 4;
      banners.push({ x: alongZ ? (s < 0 ? b.minX : b.maxX) : at, y: b.maxY - 1.35, z: alongZ ? at : s < 0 ? b.minZ : b.maxZ, w: 1.15 / 2, h: 1.15, alongX: !alongZ });
      if (alongZ) panel('posters', 1.15, 2.3, s < 0 ? b.minX - .012 : b.maxX + .012, b.maxY - 1.35, at, s * Math.PI / 2, u, u + .25);
      else panel('posters', 1.15, 2.3, at, b.maxY - 1.35, s < 0 ? b.minZ - .012 : b.maxZ + .012, s < 0 ? Math.PI : 0, u, u + .25);
    }
  }

  const street = makeStreet({ THREE, add, mats, cube, merge, root, route, grain, aged, ctx: window.breaklineCtx, hooks: window.breaklineCtx.hooks });
  // The shops' neon names in HDR (tone mapped, so they read the same with or without a bloom pass).
  if (mats.signs) { mats.signs.toneMapped = true; mats.signs.color.multiplyScalar(LOOK.sign); }

  // ---------------------------------------------------------------- every solid thing
  let n = 0;
  for (const b of L.boxes) {
    n++; routing = false;
    const t = b.tag, w = b.maxX - b.minX, d = b.maxZ - b.minZ, cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
    if (b.kind === 'barrier') {
      const side = b.side < 0 ? 0 : 1, m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.6, d), flat({ color: TEAM[side].color, transparent: true, opacity: .09, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      m.position.set(cx, L.spawns[side][0].y + 1.3, cz); root.add(m); b.mesh = m; continue;
    }
    if (b.kind === 'wall') continue;   // built below, with their shop fronts
    routing = covered(t) ? 'arch' : false;
    if (life.dress(b)) { cube('crate', b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ, 1.4); continue; }   // a placeholder until the real crate or barrel arrives (life.ready hides it)
    if (t === 'stair') { body('wood', b, 1.4); cube('brass', b.minX, b.minX + .05, b.maxY - .05, b.maxY + .002, b.minZ, b.maxZ); }
    else if (t === 'walkway') { body('wood', b, 1.4); trim(b); trim(b, b.minY + .1); }
    else if (t === 'arcade') { body('plaster', b); trim(b); trim(b, b.minY + .12);
      const front = b.maxZ < 0 ? b.maxZ : b.minZ, out = Math.sign(front) * -1;
      for (let x = b.minX + 2; x < b.maxX - 1; x += 3.7) for (let z = b.minZ + 1.5; z < b.maxZ; z += 3) cube('bulbs', x - .07, x + .07, b.minY - .08, b.minY, z - .07, z + .07);
      panel('gate', 6, .94, cx, b.maxY + .55, front + out * .02, out > 0 ? 0 : Math.PI); }
    else if (t === 'column' || t === 'pier') { body(t === 'pier' ? 'dark' : 'plaster', b); cube('brass', b.minX - .06, b.maxX + .06, b.maxY - .16, b.maxY - .002, b.minZ - .06, b.maxZ + .06); cube('dark', b.minX - .03, b.maxX + .03, 0, .25, b.minZ - .03, b.maxZ + .03); }
    else if (t === 'bill' || t === 'screen') { body('plaster', b); trim(b, b.maxY + .08, 'brass', .14); postOn(b, n);
      for (let k = .2; k < Math.max(w, d); k += .55) cube('bulbs', w > d ? b.minX + k - .025 : cx - .025, w > d ? b.minX + k + .025 : cx + .025, b.maxY + .08, b.maxY + .13, w > d ? cz - .025 : b.minZ + k - .025, w > d ? cz + .025 : b.minZ + k + .025); }
    else if (t === 'endsign') { body('dark', b); trim(b); for (const s of [-1, 1]) panel('gate', d - .2, .9, s < 0 ? b.minX - .012 : b.maxX + .012, b.minY + 1.2, cz, s * Math.PI / 2); }
    else if (t === 'gatepost') { body('plaster', b); for (const y of [.3, 3.2, b.maxY]) trim(b, y, 'brass', .2); }
    else if (t === 'arch') { body('dark', b); trim(b); trim(b, b.minY + .1);
      for (const s of [-1, 1]) panel('gate', 9, 1.4, cx + s * (w / 2 + .012), (b.minY + b.maxY) / 2, cz, s * Math.PI / 2);
      for (let z = b.minZ + .2; z < b.maxZ; z += .45) for (const s of [-1, 1]) cube('bulbs', cx + s * w / 2 - .04, cx + s * w / 2 + .04, b.minY - .06, b.minY + .02, z - .04, z + .04); }
    else if (t === 'wagon' || t === 'cart' || t === 'counter' || t === 'barrel') { body('wood', b, 1.4); trim(b); trim(b, .3, 'dark', .1);
      if (t === 'wagon' || t === 'cart') { const alongX = w > d; for (const k of [.2, .8]) for (const s of [-1, 1]) { const wheel = new THREE.TorusGeometry(.34, .045, 6, 18); if (!alongX) wheel.rotateY(Math.PI / 2); wheel.translate(alongX ? b.minX + w * k : s < 0 ? b.minX - .03 : b.maxX + .03, .38, alongX ? (s < 0 ? b.minZ - .03 : b.maxZ + .03) : b.minZ + d * k); add('brass', wheel); } } }
    else if (t === 'crate') { body('wood', b, 1); for (const y of [b.maxY, .12]) trim(b, y, 'dark', .1); }
    else if (t === 'planter') { body('wall', b); trim(b, b.maxY - .08, 'brass', .06); cube('green', b.minX + .08, b.maxX - .08, b.maxY - .05, b.maxY + .012, b.minZ + .08, b.maxZ - .08); }
    else if (t === 'booth' || t === 'kiosk' || t === 'tower' || t === 'stall') { body('plaster', b); trim(b); trim(b, b.maxY - .55); cube('dark', b.minX - .02, b.maxX + .02, 0, .35, b.minZ - .02, b.maxZ + .02);
      const u = (n % 8) / 8; if (b.maxY > 2) for (const s of [-1, 1]) panel('blades', .34, Math.min(1.7, b.maxY - .9), s < 0 ? b.minX - .012 : b.maxX + .012, b.maxY - .65 - Math.min(1.7, b.maxY - .9) / 2, cz, s * Math.PI / 2, u, u + .125); }
    else if (t === 'rail') { body('wall', b); trim(b, b.maxY, 'brass', .12); }
    else if (t === 'roofdeck') { body('wall', b, 2.5); trim(b); const side = cx < 0 ? 0 : 1, front = side ? b.minX : b.maxX;
      cube(side ? 'tide' : 'ember', front - .04, front + .04, b.maxY - .2, b.maxY - .1, b.minZ, b.maxZ);
      panel('gate', 7, 1.1, front + (side ? -.02 : .02), .95, 0, side ? -Math.PI / 2 : Math.PI / 2); }
    else { body('plaster', b); trim(b); }
    routing = false; street.dressBox(b);
  }
  routing = false;

  // ---------------------------------------------------------------- the walls: buildings and their shop fronts
  const B = BOUNDS;
  let shop = 0;
  function fronts(from, to, place) {   // cut a face into shop-wide bays
    const count = Math.max(1, Math.round((to - from) / 4.5)), w = (to - from) / count;
    for (let i = 0; i < count; i++) { const k = shop++ % 8, u = (k % 4) / 4, v = k < 4 ? .5 : 0; place(from + (i + .5) * w, w, u, u + .25, v, v + .5, k); }
  }
  for (const s of [-1, 1]) {
    // The long sides.
    const walls = covered('walls') ? 'arch' : false;
    const z = s * B.maxZ; routing = walls; cube('wall', -BAY_X, BAY_X, 0, 7, s < 0 ? z - 1 : z, s < 0 ? z : z + 1, 3); routing = false;
    fronts(-BAY_X, BAY_X, (x, w, u0, u1, v0, v1, k) => { panel('shops', w - .15, 4.5, x, 2.25, z - s * .012, s < 0 ? 0 : Math.PI, u0, u1, v0, v1); street.shopfront(x, z, 0, -s, w, k);
      // A blade juts from the wall: one face each way, so its word reads from both.
      if (shop % 2) for (const f of [-1, 1]) panel('blades', .45, 2.4, x + w / 2 + f * .004, 5, z - s * .3, f * Math.PI / 2, k / 8, (k + 1) / 8); });
    routing = walls; cube('brass', -BAY_X, BAY_X, 6.9, 7.05, s < 0 ? z - .05 : z - .12, s < 0 ? z + .12 : z + .05); routing = false;
    // The corner buildings either side of each launch deck.
    for (const q of [-1, 1]) {
      const x0 = s < 0 ? B.minX : BAY_X, x1 = s < 0 ? -BAY_X : B.maxX;
      routing = walls; cube('wall', x0, x1, 0, 7, q < 0 ? B.minZ : 4.6, q < 0 ? -4.6 : B.maxZ, 3); routing = false;
      fronts(q < 0 ? B.minZ : 4.6, q < 0 ? -4.6 : B.maxZ, (zz, w, u0, u1, v0, v1, k) => { panel('shops', w - .15, 4.5, s * (BAY_X - .012), 2.25, zz, s < 0 ? Math.PI / 2 : -Math.PI / 2, u0, u1, v0, v1); street.shopfront(s * BAY_X, zz, -s, 0, w, k); });
    }
    // Behind the deck: only a low parapet, so the team looks out from a roof over the night.
    const x = s * B.maxX, deck = L.spawns[s < 0 ? 0 : 1][0].y;
    routing = walls; cube('wall', s < 0 ? x - 1 : x, s < 0 ? x : x + 1, 0, deck + 1.1, -4.6, 4.6, 3);
    cube('brass', s < 0 ? x - .06 : x - .04, s < 0 ? x + .04 : x + .06, deck + 1.1, deck + 1.18, -4.6, 4.6); routing = false;
    // Chimneys and a water tank standing behind it.
    // (Brick-coloured stacks with a sooty cap, and a timber stand for the tank: all dark, they read as unlit black boxes.)
    for (const cz of [-3.4, 3.1]) { cube('wall', x + s * 1.6 - .3, x + s * 1.6 + .3, 0, deck + 2.2, cz - .3, cz + .3); cube('dark', x + s * 1.6 - .36, x + s * 1.6 + .36, deck + 2.2, deck + 2.4, cz - .36, cz + .36); }
    const tank = new THREE.CylinderGeometry(1.1, 1.1, 1.8, 12); tank.translate(x + s * 3.4, deck + 2.3, -1.2); add('wood', tank);
    const lid = new THREE.ConeGeometry(1.25, .8, 12); lid.translate(x + s * 3.4, deck + 3.6, -1.2); add('dark', lid);
    cube('wood', x + s * 3.4 - .7, x + s * 3.4 + .7, 0, deck + 1.4, -1.9, -.5);
  }
  // A dim skyline of roofs all round, with a few lit windows.
  seed = 1893;
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * Math.PI * 2, x = Math.cos(a) * (40 + rand() * 9), z = Math.sin(a) * (30 + rand() * 9); if (Math.abs(x) > 28 && Math.abs(z) < 21 || Math.abs(z) > 24 && Math.abs(z) < 30) continue;   // the street behind each bay, and the tram's line, stay clear
    const w = 3 + rand() * 4, h = 6 + rand() * 7; cube('dark', x - w / 2, x + w / 2, 0, h, z - w / 2, z + w / 2);
    for (let k = 0; k < 4; k++) if (rand() < .6) panel('bulbs', .22, .32, x - Math.sign(x) * (w / 2 + .02), h - .8 - k * .9, z + (rand() - .5) * w * .7, -Math.sign(x) * Math.PI / 2);
  }

  // ---------------------------------------------------------------- overhead: bulb strings and bunting
  const flags = [[.75, .2, .18], [.9, .75, .45], [.15, .4, .5]];
  function string(a, b, sag, cloth) {
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]), count = Math.floor(len / .8), at = k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k];
    for (let i = 0; i < count; i++) {
      const p = at(i / count), q = at((i + 1) / count), mid = at((i + .5) / count);
      const wire = new THREE.BoxGeometry(.015, .015, Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]));
      const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...p), new THREE.Vector3(...q), new THREE.Vector3(0, 1, 0)); wire.applyMatrix4(m); wire.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); add('wire', wire);
      if (cloth) {
        const c = flags[i % 3], g = new THREE.BufferGeometry(), r = [(q[0] - p[0]) * .35, 0, (q[2] - p[2]) * .35];
        g.setAttribute('position', new THREE.Float32BufferAttribute([mid[0] - r[0], mid[1], mid[2] - r[2], mid[0] + r[0], mid[1], mid[2] + r[2], mid[0], mid[1] - .42, mid[2]], 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute([...c, ...c, ...c], 3)); g.setAttribute('aSway', new THREE.Float32BufferAttribute([0, 0, 1], 1)); (bins.bunting ??= []).push(g);
      } else { const bulb = new THREE.SphereGeometry(.07, 4, 3); bulb.translate(mid[0], mid[1] - .09, mid[2]); add('bulbs', bulb); }
    }
  }
  for (const s of [-1, 1]) {
    for (const [i, x] of [4, 9.5, 15].entries()) string([s * x, 7.8, -16.9], [s * (x + 2), 7.6, 16.9], 1.1, i === 1);
    string([s * .4, 6.2, s * 6.7], [s * 12, 7.8, s * 16.9], .4, true);
    // Warm pools on the cobbles under the strings and at the shop doors.
    for (const [x, z] of [[4, -1], [9.5, 5], [15, -3], [8, -15], [6, 15], [17, 11]]) { const g = new THREE.PlaneGeometry(6, 6); g.rotateX(-Math.PI / 2); g.translate(s * x, .012, s * z); add('pools', g); }
  }

  // ---------------------------------------------------------------- floor, pads and the flag's mark
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(B.maxX - B.minX, B.maxZ - B.minZ), std({ map: cobble, normalMap: cobbleNor, roughnessMap: cobbleRough, color: 0x8a847f, roughness: 1, metalness: .05 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  if (covered('floor')) floorCovered = floor;
  // The ground beyond the walls: the street's own paving carried on, dark and worn, so the view off a launch deck lands
  // on a city's streets fading into the fog rather than on a flat black sheet. One lit draw; it casts and takes no shadow.
  const aroundGeo = new THREE.PlaneGeometry(220, 190), auv = aroundGeo.attributes.uv;
  for (let i = 0; i < auv.count; i++) auv.setXY(i, auv.getX(i) * 220 / (B.maxX - B.minX), auv.getY(i) * 190 / (B.maxZ - B.minZ));
  const around = new THREE.Mesh(aroundGeo, new THREE.MeshLambertMaterial({ map: cobble, color: 0x5a4c44 })); around.rotation.x = -Math.PI / 2; around.position.y = -.05; around.name = 'nuapple around'; root.add(around);
  const pads = [];
  const decal = (geo, color, opacity, x, y, z) => { const m = new THREE.Mesh(geo, flat({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); root.add(m); return m; };
  for (const s of [0, 1]) {
    const sx = TEAM[s].side, c = TEAM[s].color;
    for (const sp of L.spawns[s]) decal(new THREE.CircleGeometry(.55, 24), c, 1, sp.x, sp.y + .015, sp.z);
    pads.push({ ring: decal(new THREE.RingGeometry(1.6, 1.9, 48), c, .8, sx * PAD_X, .03, 0), disc: decal(new THREE.CircleGeometry(1.6, 48), c, .12, sx * PAD_X, .025, 0) });
  }
  decal(new THREE.RingGeometry(.9, 1.05, 40), 0xfff1d6, 1, 0, .03, 0);

  // Bunting and pennants blow in the wind: the tip of each flag swings, the string stays.
  mats.bunting.onBeforeCompile = sh => {
    sh.uniforms.uWind = life.wind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSway; uniform float uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.x += aSway * sin(uWind * 2.2 + position.x * .8 + position.z * .6) * .2; transformed.z += aSway * sin(uWind * 2.7 + position.x * .5) * .16; transformed.y += aSway * (.5 + .5 * sin(uWind * 3.1 + position.z)) * .06; vCloth = vec4(position, aSway);`).replace('#include <common>', '#include <common>\nvarying vec4 vCloth;');
    // Cloth rather than cut plastic: a thread count, a seam along the top, faded and grubby towards the tip, each flag a little its own shade.
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vCloth;').replace('#include <color_fragment>', `#include <color_fragment>
      { float along = vCloth.x + vCloth.z, th = sin(along * 260.) * sin(vCloth.y * 260.), own = fract(sin(floor(along * 1.25) * 12.9898) * 43758.5453);
        diffuseColor.rgb *= (.8 + own * .22) * (1. - vCloth.w * .34) * (1. + th * .07);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.33))) * vec3(1.02, .97, .88), .22 + vCloth.w * .16);
        diffuseColor.rgb *= smoothstep(0., .035, vCloth.w) * .35 + .65; }`);
  };
  // Flagpoles on the corner roofs, a long pennant on each.
  for (const x of [-24.5, 24.5]) for (const z of [-17.5, 17.5]) {
    cube('dark', x - .04, x + .04, 7, 11.5, z - .04, z + .04);
    const g = new THREE.BufferGeometry(), dir = -Math.sign(z), c = x < 0 ? [1, .54, .16] : [.3, .75, 1];
    g.setAttribute('position', new THREE.Float32BufferAttribute([x, 11.4, z, x, 10.5, z, x, 10.95, z + dir * 2.6], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([...c, ...c, ...c], 3)); g.setAttribute('aSway', new THREE.Float32BufferAttribute([0, 0, 1], 1)); (bins.bunting ??= []).push(g);
  }
  const formCovered = floorCovered ? [floorCovered] : [];   // the box look's parts the Form look replaces, hidden when it arrives
  for (const [bin, geos] of Object.entries(bins)) {
    const key = bin.replace(/^form:/, '');
    const m = new THREE.Mesh(merge(geos), mats[key]); geos.forEach(g => g.dispose()); m.name = 'nuapple ' + bin;
    m.castShadow = ['plaster', 'wood', 'brass', 'crate'].includes(key); m.receiveShadow = ['plaster', 'wall', 'wood'].includes(key); root.add(m);
    if (bin !== key) formCovered.push(m);
  }

  // ---------------------------------------------------------------- the night sky
  const dome = new THREE.SphereGeometry(150, 24, 16), colors = [], low = new THREE.Color(0x473451), high = new THREE.Color(0x081631), c = new THREE.Color();
  for (let i = 0; i < dome.attributes.position.count; i++) { c.copy(low).lerp(high, Math.pow(Math.max(0, Math.min(1, dome.attributes.position.getY(i) / 70)), .6)); colors.push(c.r, c.g, c.b); }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  root.add(new THREE.Mesh(dome, flat({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })));
  // Stars: most faint, a few bright, some warm and some blue (one draw).
  const stars = [], starC = []; seed = 42; for (let i = 0; i < 900; i++) { const a = rand() * 6.283, e = .08 + rand() * 1.4; stars.push(Math.cos(a) * Math.cos(e) * 140, Math.sin(e) * 140, Math.sin(a) * Math.cos(e) * 140);
    const b = .12 + Math.pow(rand(), 5) * 1.1, t = rand(); starC.push(b * (t < .2 ? 1 : .8), b * .86, b * (t > .75 ? 1 : .78)); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(starC, 3));
  root.add(new THREE.Points(sg, new THREE.PointsMaterial({ vertexColors: true, size: phone ? 2.2 : 1.7, sizeAttenuation: false, fog: false, toneMapped: false })));
  // The moon with a soft halo, and thin cloud drifting across, lit silver near the moon and a dull warm from the fair
  // below. One more sphere inside the dome, drawn over the stars (so cloud hides them). No light: the bake has the moon's.
  const skyU = { uMoon: { value: moonDir }, uNoise: { value: noiseTex }, uTime: life.wind };
  const skyMat = new THREE.ShaderMaterial({ uniforms: skyU, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uMoon; uniform sampler2D uNoise; uniform float uTime; varying vec3 vD;
      void main() {
        vec3 d = normalize(vD); float md = dot(d, uMoon);
        // cloud: a sheet overhead, seen flatter towards the horizon; two layers of noise sliding at different paces
        vec2 q = d.xz / (d.y + .28) * .22;
        float n = texture2D(uNoise, q + vec2(uTime * .0016, uTime * .0007)).r * .62 + texture2D(uNoise, q * 2.7 - vec2(uTime * .0011, 0.)).g * .38;
        float cloud = smoothstep(.47, .78, n) * smoothstep(.0, .22, d.y) * .62;
        vec3 cc = mix(vec3(.042, .072, .145), vec3(.42, .5, .68), pow(max(md, 0.), 5.)) + vec3(.17, .078, .061) * pow(1. - max(d.y, 0.), 3.);
        // the moon: a disc with a little of a face, a tight glow and a wide faint one
        vec2 f = vec2(dot(d, normalize(cross(uMoon, vec3(0., 1., 0.)))), d.y - uMoon.y) * 9.;
        float disc = smoothstep(.9993, .99955, md);
        vec3 moon = vec3(1.9, 1.95, 2.1) * (.72 + .28 * texture2D(uNoise, f).b) * disc;
        float halo = pow(max(md, 0.), 900.) * .5 + pow(max(md, 0.), 60.) * .1 + pow(max(md, 0.), 7.) * .035;
        vec3 col = cc * cloud + (moon * (1. - cloud * .85) + vec3(.6, .7, 1.) * halo * (1. + cloud * 1.5)) ;
        // Cool light fans from the fair towers, broken up by the cloud layer.
        float h = max(0., d.y);
        float beam = abs(abs(d.z) - abs(d.x)*.26 + h*.32);
        float fan = 1. - smoothstep(.002,.009+.085*h,beam);
        col += vec3(.18,.26,.39)*fan*smoothstep(.065,.19,h)*(1.-smoothstep(.21,.76,h))*(.38+n*.68);
        gl_FragColor = vec4(col, cloud);
        #include <colorspace_fragment>
      }` });
  const skyLayer = new THREE.Mesh(new THREE.SphereGeometry(138, 32, 16), skyMat); skyLayer.name = 'nuapple moon and cloud'; skyLayer.renderOrder = 2; root.add(skyLayer);

  // Exposition skyline. A pair of steel rims, spoke lattice, brass lamps and
  // suspended cabins, all batched into a single static draw beyond the walls.
  if (!phone) {
    const parts = [], v = new THREE.Vector3(), axis = new THREE.Vector3(0,1,0);
    const beam = (a,b,width,color,depth=width) => {
      const matrix = new THREE.Matrix4(), rot = new THREE.Quaternion();
      v.subVectors(b,a);
      const size = new THREE.Vector3(width,v.length(),depth);
      rot.setFromUnitVectors(axis,v.normalize());
      matrix.compose(v.addVectors(a,b).multiplyScalar(.5),rot,size);
      parts.push([matrix,color]);
    };
    const iron = 0x25273a, gilt = 0xe09b52, bulb = 0xffdb9c, teal = 0x6ccada;
    const pt = (a,r,x=0) => new THREE.Vector3(x,r*Math.cos(a),r*Math.sin(a));
    const count = 36, turn = 2*Math.PI/count;
    for (const x of [-1.3,1.3]) {
      for (const z of [-6,6]) beam(pt(0,0,x),new THREE.Vector3(x*2,-16,z),.45,iron);
      for(let j=0;j<count;j++) {
        const a=j*turn, b=a+turn;
        for(const r of [9.2,10.2]) beam(pt(a,r,x),pt(b,r,x),.13,gilt);
        beam(pt(a,9.2,x),pt(b,10.2,x),.095,teal);
        beam(pt(a,1,x),pt(a,10.2,x),.077,j%3?iron:gilt);
        beam(pt(a,1.48,x),pt(b,1.48,x),.22,bulb);
        if(x<0) for(let i=0;i<3;i++) {
          const t=a+i*turn/3;
          beam(pt(t,10.08,x-.15),pt(t,10.36,x-.15),.24,bulb);
        }
      }
    }
    for(let j=0;j<count;j+=2) {
      const a=j*turn, p=pt(a,10);
      beam(pt(a,10,-1.4),pt(a,10,1.4),.2,iron);
      const cabin=(y,h,w,c)=>beam(p.clone().add(new THREE.Vector3(0,y,0)),p.clone().add(new THREE.Vector3(0,y+h,0)),2.25,c,w);
      cabin(-1.65,.62,1.68,iron);cabin(-1.03,.68,1.46,j%4?teal:bulb);cabin(-.35,.2,1.96,gilt);
    }
    const wheel=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial({fog:false}),parts.length);
    wheel.name='Exposition wheel';wheel.position.set(37,16,14);wheel.rotation.y=-.27;
    parts.forEach(([matrix,c],i)=>{wheel.setMatrixAt(i,matrix);wheel.setColorAt(i,new THREE.Color(c).multiplyScalar(c===bulb?2.1:.77));});
    root.add(wheel);
  }
  // ---------------------------------------------------------------- the landmarks, each on one card
  // The Moon Temple and the Observatory, the two seen past the launch decks, are drawn sharper than the rest; all of them
  // take the night's fog, so the far ones sink into the haze (phase 4: scenery beyond the walls).
  const cards = SKYLINE.map(([key, , x, z, size]) => {
    const near = key === 'temple' || key === 'observatory', res = phone ? (near ? 512 : 256) : (near ? 1024 : 512);
    const rt = new THREE.WebGLRenderTarget(res, res, { samples: 2 }); rt.texture.colorSpace = THREE.SRGBColorSpace; rt.texture.anisotropy = 4;
    const mat = flat({ map: rt.texture, color: 0xc4bcc8, alphaTest: .5, fog: true, toneMapped: false });
    // Haze: beyond the fog the night already gives, each card sinks toward the fog's colour, most at its foot (the ground
    // mist), so the landmarks stand in the air over the city instead of reading as flat cut-outs. Far ones sink more.
    mat.userData.haze = { value: Math.min(1, (near ? .72 : .8) + Math.hypot(x, z) / 600) };
    mat.onBeforeCompile = sh => { sh.uniforms.uHaze = mat.userData.haze; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHaze;')
      .replace('#include <fog_fragment>', '#include <fog_fragment>\n#ifdef USE_FOG\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, uHaze * (.6 + .4 * pow(1. - vMapUv.y, 2.)));\n#endif'); };
    mat.customProgramCacheKey = () => 'nuapple-card-haze';
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    m.position.set(x, size / 2 - 1, z); m.rotation.y = Math.atan2(-x, -z); m.name = 'nuapple ' + key; m.visible = false; root.add(m);
    return { key, rt, m };
  });
  // Draws each landmark's model once into its card, then frees the model's buffers.
  function paint(renderer) {
    // Lit as at night: a cool moon from high on one side, the fair's warm glow from below in front, a dim blue sky.
    const stage = new THREE.Scene(); stage.add(new THREE.HemisphereLight(0x6a78b8, 0x4a2e1c, 1.05));
    const key = new THREE.DirectionalLight(0xb4c6ff, 2.0); key.position.set(-.55, .9, .45); stage.add(key);
    const glow = new THREE.DirectionalLight(0xffa860, 1.6); glow.position.set(.25, -.35, 1); stage.add(glow);
    const cam = new THREE.OrthographicCamera(), was = renderer.getRenderTarget(), clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    for (const card of cards) {
      const model = got[card.key]; if (!model) continue;
      stage.add(model);
      // The moon as this card sees it: the model is drawn from its front and the card then turned to face the street.
      key.position.copy(moonDir).applyAxisAngle(new THREE.Vector3(0, 1, 0), -card.m.rotation.y);
      const box = new THREE.Box3().setFromObject(model), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), half = Math.max(size.x, size.y) / 2 * 1.02;
      Object.assign(cam, { left: -half, right: half, top: half, bottom: -half, near: .1, far: size.z + half * 4 }); cam.updateProjectionMatrix();
      cam.position.set(mid.x, box.min.y + half, box.max.z + half); cam.lookAt(mid.x, box.min.y + half, mid.z);
      renderer.setRenderTarget(card.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(stage, cam);
      stage.remove(model);
      model.traverse(o => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) m.dispose(); });
      card.m.visible = true;
    }
    renderer.setRenderTarget(was); renderer.setClearColor(clear, alpha);
  }

  root.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; }); root.updateMatrixWorld(true); life.unfreeze();

  // ---------------------------------------------------------------- the night's light (the scene's own lamps, retuned)
  const was = { background: scene.background, fog: scene.fog, lights: [] };
  scene.background = new THREE.Color(0x0a0b16); scene.fog = new THREE.Fog(0x2a1a1c, 45, 130);
  // A low mist over the cobbles (atmos.js), warm from the shop windows and lamps it hangs among. ?mist=0 leaves it out.
  const mistOn = !/[?&]mist=0\b/.test(location.search);
  setMist(mistOn ? { density: phone ? .03 : .035, base: 0, falloff: 1.1, max: .35, color: 0x46383a } : null);
  let atmos = null;
  for (const l of scene.children) if (l.isLight) {
    was.lights.push([l, l.color.getHex(), l.groundColor?.getHex(), l.intensity, l.position.clone()]);
    if (l.isHemisphereLight) { l.color.setHex(0xc6c2e6); l.groundColor.setHex(0x6b4a34); l.intensity = 1.7; }
    else if (l.castShadow) { l.color.setHex(0xffd9ac); l.intensity = 2.0; }
    else { l.color.setHex(0x7fa0ff); l.intensity = .7; }
  }

  // ---------------------------------------------------------------- the Form look, once loaded
  // Each GLB surface gets a material made here: the district's own scans for plaster, stone, cobble and wood (the GLB's
  // uv are metres), its colour and finish, and the baked night light on uv1. Glowing surfaces (lamp glass, neon,
  // lit windows) are unlit. The GLB's geometry is shared by every build for the life of the page; the materials and
  // texture copies are this build's and go with it.
  const formParts = { group: null, mats: [], tex: [] };
  // The scans by surface, read when the Form look goes on (the map is first built before they have loaded); a scan that
  // never came leaves the code-drawn texture. [colour, normal, roughness, metres per tile]
  const tiles = () => {
    const sc = (k, i, srgb) => scan(got[k]?.[i], srgb);
    const [ps, pn, ss, sn, cs, cn, cr, ws, wn] = [sc('plaster', 0, true), sc('plaster', 1), sc('stone', 0, true), sc('stone', 1), sc('cobble', 0, true), sc('cobble', 1), sc('cobble', 2), sc('wood', 0, true), sc('wood', 1)];
    formParts.tex.push(...[ps, pn, ss, sn, cs, cn, cr, ws, wn].filter(Boolean));
    const [ls, ln] = [sc('slate', 0, true), sc('slate', 1)]; formParts.tex.push(...[ls, ln].filter(Boolean));
    return { plaster: [ps || plaster, pn, null, 2.2], stone: [ss || plaster, sn, null, 2.5], cobble: [cs || cobble, cn, cr, 2.45], wood: [ws || wood, wn, null, 1.4], roof: ls ? [ls, ln, null, 2.2] : [ss, sn, null, 1.6] };
  };
  // The baked irradiance is physical, but the scene's own lamps and night fill still light the Form surfaces too (they
  // light the players, who have no lightmap), so the bake is let in at a fraction. ?formgain= tries other values.
  const LIGHTMAP_GAIN = +(location.search.match(/[?&]formgain=([\d.]+)/)?.[1] ?? LOOK.gain);
  const emissives = [];   // [how to set its brightness from LOOK, the material]: for breaklineCtx.light()
  const WHITEN = { plaster: .6, stone: .25, cobble: 0, wood: .2, roof: .55 };   // how far a scan's colour is let through untinted

  // ---------------------------------------------------------------- the Form look's light and surfaces (bl-ten wave 2)
  // A Form surface takes its light from the bake: the scene's own lamps (kept for the fighters, who have no lightmap)
  // reach it only faintly (uLit.x of the ambient, uLit.y of the direct light), a fighter's live shadow darkens the baked
  // light under it (uLit.w), and what a surface mirrors is dimmed where the bake says it is dark (uLit.z: no bright sky
  // mirrored under the arcade). Over the scans: big soft stains and wear from one noise picture in world space (no
  // visible tiling), dirt where walls meet the ground, worn plaster in patches; the cobbles are wet, with puddles in
  // the low places that mirror the neon (a half-size picture of the lit signs turned upside down, drawn once a frame).
  const formU = { uLit: { value: new THREE.Vector4(LOOK.amb, LOOK.dir, LOOK.occ, LOOK.shade) }, uNoise: { value: noiseTex }, uWorn: { value: null }, uMirror: { value: null }, uMirrorK: { value: new THREE.Vector4(1, 1, 0, .45) } };
  const lightsBegin = () => THREE.ShaderChunk.lights_fragment_begin.replace(/directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*);/, 'formShadow = min( formShadow, $1 ); directLight.color *= formShadow;');
  function formLit(mat, flags = {}) {
    mat.defines = { ...(mat.defines || {}), NO_PROBE: 1 }; for (const [k, v] of Object.entries(flags)) if (v) mat.defines['FORM_' + k] = 1;
    // Muzzle flashes and blasts light the walls too, when the effects part (fx.js) is there: its four short lights.
    const fxl = window.breaklineCtx.fx?.lights; if (fxl) mat.defines.FORM_FX = 1;
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, formU); if (fxl) Object.assign(sh.uniforms, fxl.uniforms);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;').replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec4 uLit; uniform sampler2D uNoise; uniform sampler2D uWorn; uniform sampler2D uMirror; uniform vec4 uMirrorK; varying vec3 vWPos;
        float formShadow = 1.0, formOcc = 1.0, formPud = 0.0;
        ` + (fxl ? fxl.glsl : ''))
      .replace('#include <map_fragment>', `#include <map_fragment>
        float fnA = texture2D( uNoise, vWPos.xz * .043 + vWPos.y * .031 ).r, fnB = texture2D( uNoise, vWPos.xz * .19 + vec2( vWPos.y * .23, .37 ) ).g;
        #ifdef FORM_WORN
          float worn = smoothstep( .6, .76, fnA * .62 + fnB * .38 + smoothstep( 1.8, 0., vWPos.y ) * .1 );
          #ifdef USE_MAP
          vec3 fWorn = texture2D( uWorn, vMapUv * .47 + .23 ).rgb;   // the scan's bare patches are orange: most of that colour is taken out, or they read as stray lamplight
          diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( dot( fWorn, vec3( .33 ) ) ), fWorn, .3 ) * vec3( 1.04, 1., .93 ), worn * .6 );
          #endif
        #endif
        #ifdef FORM_VARY
          diffuseColor.rgb *= .87 + .26 * fnA;
        #endif
        #ifdef FORM_GRIME
          diffuseColor.rgb *= mix( vec3( 1. ), vec3( .46, .4, .34 ), smoothstep( .8, .02, vWPos.y ) * ( .35 + .65 * fnB ) * .8 );
        #endif
        #ifdef FORM_WET
          #ifdef USE_MAP
          float fStone = dot( sampledDiffuseColor.rgb, vec3( .33 ) );
          #else
          float fStone = .3;
          #endif
          float fLow = texture2D( uNoise, vWPos.xz * .023 ).b * .62 + texture2D( uNoise, vWPos.xz * .091 + .4 ).r * .38;
          formPud = smoothstep( .465, .595, fLow - ( fStone - .3 ) * .3 );
          diffuseColor.rgb *= mix( .82, .4, formPud );
        #endif`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        #ifdef FORM_VARY
          roughnessFactor = clamp( roughnessFactor + ( fnB - .5 ) * .3, .05, 1. );
        #endif
        #ifdef FORM_WET
          roughnessFactor = mix( roughnessFactor * .55, .045, formPud );
        #endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        #ifdef FORM_WET
          normal = normalize( mix( normal, nonPerturbedNormal, formPud * .96 ) );
        #endif`)
      .replace('#include <lights_fragment_begin>', lightsBegin() + `
        irradiance *= uLit.x; reflectedLight.directDiffuse *= uLit.y; reflectedLight.directSpecular *= uLit.y;
        #ifdef FORM_FX
          irradiance += fxLight( vWPos ) * PI;
        #endif`)
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        iblIrradiance = vec3( 0.0 );
        #ifdef USE_LIGHTMAP
          irradiance -= lightMapIrradiance * ( 1.0 - formShadow ) * uLit.w;
          formOcc = clamp( dot( lightMapIrradiance, vec3( .33 ) ) * uLit.z, .1, 1. );
        #endif
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
          radiance *= formOcc;
        #endif`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if defined( FORM_WET ) && defined( FORM_MIRROR )
        {
          vec2 mUv = gl_FragCoord.xy * uMirrorK.xy + ( normal.xy - nonPerturbedNormal.xy ) * .09;
          float mF = .06 + .94 * pow( 1. - saturate( dot( normal, geometryViewDir ) ), 5. );
          vec3 mSharp = texture2D( uMirror, mUv, .6 ).rgb;
          // between the puddles the wet stones blur the lights and smear them down the picture
          vec3 mSoft = ( texture2D( uMirror, mUv, 3.5 ).rgb + texture2D( uMirror, mUv + vec2( .004, .03 ), 4. ).rgb + texture2D( uMirror, mUv + vec2( -.005, .07 ), 4.5 ).rgb + texture2D( uMirror, mUv - vec2( .003, .035 ), 4. ).rgb ) * .25;
          reflectedLight.indirectSpecular += ( mSharp * formPud + mSoft * ( 1. - formPud ) * uMirrorK.w ) * mF * uMirrorK.z * ( 1. - ( 1. - formShadow ) * .5 );
        }
        #endif`);
    };
    mat.customProgramCacheKey = () => 'nuapple-form-lit-2';
    return mat;
  }
  const FLAGS = { plaster: { VARY: 1, GRIME: 1, WORN: !phone }, stone: { VARY: 1, GRIME: 1 }, wood: { VARY: 1, GRIME: 1 }, dark: { VARY: 1, GRIME: 1 }, roof: { VARY: 1 }, brass: { VARY: 1 }, iron: { VARY: 1 }, rust: { VARY: 1 }, cobble: { VARY: 1, WET: 1, MIRROR: !phone } };

  // A room behind a pane (interior mapping): the ray through the glass is followed to the wall, floor or ceiling of a
  // box behind it. ROOM is shared by the Form look's upper windows (a furnished room made from the pane's seed: wall
  // colour, a picture, a lamp, curtains or a blind) and the shop windows (map-street.js: the trade's goods as the back
  // of a shallow display). T is the pane's own "right" from its uv, so it works on any wall.
  const ROOM = `
    vec3 roomRay( vec2 p, vec2 size, float depth, vec3 lo, vec3 hi, vec3 wp, vec2 puv, out vec3 rd ) {
      vec3 dpx = dFdx( wp ), dpy = dFdy( wp ); vec2 dux = dFdx( puv ), duy = dFdy( puv );
      vec3 T = normalize( dpx * duy.y - dpy * dux.y ), B = vec3( 0., 1., 0. ), N = normalize( cross( T, B ) );
      vec3 V = normalize( wp - cameraPosition ); if ( dot( V, N ) > 0. ) N = -N;
      rd = vec3( dot( V, T ) / size.x, dot( V, B ) / size.y, -dot( V, N ) / depth ); rd += vec3( 1e-5 );
      vec3 ro = vec3( p, 0. ), tm = ( mix( lo, hi, step( 0., rd ) ) - ro ) / rd;
      return ro + rd * min( min( tm.x, tm.y ), tm.z );
    }`;
  function roomMaterial() {
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: true });
    m.userData.glow = { value: LOOK.glow };
    m.onBeforeCompile = sh => {
      sh.uniforms.uGlow = m.userData.glow;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec2 vPane;').replace('#include <project_vertex>', '#include <project_vertex>\nvWPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vPane = uv;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWPos; varying vec2 vPane; uniform float uGlow;${ROOM}`).replace('#include <color_fragment>', `
        vec2 sd = vColor.rg; vec3 rd;
        vec3 lo = vec3( -1.3, -.8, 0. ), hi = vec3( 2.3, 1.38, 1. );
        vec3 h = roomRay( vPane, vec2( .9, 1.3 ), 3.2, lo, hi, vWPos, vPane, rd );
        vec3 wall = sd.x < .25 ? vec3( .62, .5, .34 ) : sd.x < .5 ? vec3( .36, .46, .38 ) : sd.x < .75 ? vec3( .6, .36, .34 ) : vec3( .4, .44, .56 );
        vec3 c;
        if ( h.z > .999 ) {                                   // the back wall: paper in stripes, a dado, a picture
          c = wall * ( .92 + .08 * step( .5, fract( h.x * 7. ) ) ); if ( h.y < -.12 ) c = vec3( .2, .13, .09 );
          vec2 f = ( h.xy - vec2( sd.y * 1.2 - .3, .42 ) ) / vec2( .55, .42 ); if ( f.x > 0. && f.x < 1. && f.y > 0. && f.y < 1. ) c = ( f.x < .1 || f.x > .9 || f.y < .12 || f.y > .88 ) ? vec3( .32, .22, .1 ) : mix( vec3( .2, .28, .34 ), vec3( .7, .6, .42 ), f.y );
        } else if ( h.y < lo.y + .001 ) c = vec3( .26, .17, .1 ) * ( .85 + .15 * step( .5, fract( h.x * 3. ) ) );   // floorboards
        else if ( h.y > hi.y - .001 ) c = vec3( .8, .76, .66 );
        else c = wall * .86;
        // a lamp in the room: its light on the walls, and the shade itself where the ray passes it
        vec3 lp = vec3( mix( -.5, 1.5, sd.y ), .95, .5 ), sz = vec3( .9, 1.3, 3.2 ), dm = ( h - lp ) * sz;
        vec3 lit = vec3( 1., .74, .44 ) * ( 1.5 / ( 1. + dot( dm, dm ) * 1.1 ) ) + vec3( .07, .06, .07 );
        vec3 rdm = normalize( rd * sz ), tl = ( lp - vec3( vPane, 0. ) ) * sz; float near = length( tl - rdm * dot( tl, rdm ) );
        c = c * lit + vec3( 1.6, 1.2, .7 ) * smoothstep( .28, .05, near ) * step( 0., dot( tl, rdm ) );
        // in the plane of the glass: curtains at the sides, and on some windows a blind half down
        float cw = .1 + .17 * sd.x, cur = max( smoothstep( cw, cw - .025, vPane.x ), smoothstep( 1. - cw, 1. - cw + .025, vPane.x ) );
        vec3 curC = ( sd.y < .5 ? vec3( .58, .2, .16 ) : vec3( .7, .62, .46 ) ) * ( .5 + .22 * sin( vPane.x * 95. ) ) * ( .5 + .5 * vPane.y );
        c = mix( c, curC, cur );
        if ( sd.x > .68 && vPane.y > .52 + .2 * sd.y ) c = vec3( .86, .7, .46 ) * ( .8 + .1 * step( .5, fract( vPane.y * 22. ) ) );
        diffuseColor.rgb = c * uGlow;`);
    };
    m.customProgramCacheKey = () => 'nuapple-room-1';
    return m;
  }
  // Pasted playbills for the Form look's posters (Form's poster op: 4 across, 2 down), one for each of Nu Apple's trades
  // and the fair; aged (stains, a fold, a torn corner) and drawn once.
  let bills = null;
  function billboards() {
    if (bills) return bills;
    const BILLS = [['THE BIJOU', 'MIDNIGHT', 'PICTURE SHOW', '#5a1e1e', '#f3d27a'], ['PENNY ARCADE', 'ONE CENT', 'WONDERS', '#3b1f55', '#f0c8ff'], ['MADAME FORTUNE', 'YOUR FATE', 'TOLD NIGHTLY', '#1f2a4a', '#ffd35c'],
      ['RECORDS', 'NEW', 'SHELLAC', '#173a4a', '#bfe8ff'], ['NOODLE BAR', 'HOT BOWLS', 'ALL NIGHT', '#6a1c12', '#ffe0c8'], ['CAFE 1893', 'COFFEE', 'SINCE THE FAIR', '#3a2614', '#ffcf9a'],
      ['ALL-NITE DINER', 'PIE & COFFEE', '10 CENTS', '#163a22', '#c8ffd4'], ['APPLE PAWN', 'WE BUY', 'GOLD & WATCHES', '#4a3412', '#ffe6a8']];
    const BS = phone ? 1 : 2, c = canvas(1024 * BS, 768 * BS, g => {
      g.scale(BS, BS);
      BILLS.forEach(([trade, a, b, ink, hi], i) => {
        const x = (i % 4) * 256, y = (i / 4 | 0) * 384;
        g.fillStyle = '#d9cba6'; g.fillRect(x, y, 256, 384);
        g.fillStyle = ink; g.fillRect(x + 12, y + 12, 232, 360);
        g.strokeStyle = hi; g.lineWidth = 3; g.strokeRect(x + 22, y + 22, 212, 340);
        g.fillStyle = hi; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.font = '900 25px Georgia, serif'; g.fillText(trade, x + 128, y + 58, 200);
        g.fillRect(x + 50, y + 80, 156, 3);
        // a sunburst, a star or a moon: the bill's picture
        g.save(); g.translate(x + 128, y + 180); g.strokeStyle = hi; g.lineWidth = 2;
        if (i % 3 === 0) for (let k = 0; k < 16; k++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(14, 0); g.lineTo(62, 0); g.stroke(); }
        else if (i % 3 === 1) { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 24 : 58, t = k / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(Math.cos(t) * r, Math.sin(t) * r); } g.closePath(); g.fill(); }
        else { g.beginPath(); g.arc(0, 0, 52, 0, 7); g.fill(); g.fillStyle = ink; g.beginPath(); g.arc(20, -10, 46, 0, 7); g.fill(); }
        g.restore();
        g.font = 'bold 30px Georgia, serif'; g.fillText(a, x + 128, y + 280, 210); g.font = '600 20px Georgia, serif'; g.fillText(b, x + 128, y + 318, 210);
        // age: stains, a fold across the middle, a torn corner
        for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(70,45,20,${.04 + rand() * .08})`; g.beginPath(); g.arc(x + rand() * 256, y + rand() * 384, 8 + rand() * 40, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(255,240,210,.12)'; g.fillRect(x, y + 191, 256, 2); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, y + 193, 256, 2);
        weather(g, x, y, 256, 384, { stains: 5, runs: 5, folds: [], edge: .45 });
        g.fillStyle = 'rgba(0,0,0,0)'; g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(x + 256, y); g.lineTo(x + 256 - 30 - (i * 7) % 20, y); g.lineTo(x + 256, y + 26 + (i * 11) % 24); g.fill(); g.restore();
      });
    });
    bills = texture(grain(c, { speck: 11, ink: .2 }), false); bills.anisotropy = 8; formParts.tex.push(bills); return bills;
  }
  // Grime: Form's decal (vertex colour = how much it darkens, 1 = clean), multiplied over what is drawn behind it with a
  // streak texture in metres, so it is neither a flat smudge nor the same everywhere.
  let streaks = null;
  function grimeMaterial() {
    streaks ??= texture(canvas(256, 256, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 90; k++) { const x = rand() * w, len = 30 + rand() * 220, wd = 1 + rand() * 6; const gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, `rgba(255,255,255,${.25 + rand() * .55})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(x, 0, wd, len); g.fillRect(x - w, 0, wd, len); }
      for (let k = 0; k < 400; k++) { g.fillStyle = `rgba(255,255,255,${rand() * .25})`; g.fillRect(rand() * w, rand() * h, 1 + rand() * 4, 1 + rand() * 4); }
    }), false);
    streaks.wrapS = streaks.wrapT = THREE.RepeatWrapping; streaks.colorSpace = THREE.NoColorSpace; formParts.tex.push(streaks);
    return new THREE.ShaderMaterial({
      uniforms: { map: { value: streaks } }, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
      vertexShader: 'varying vec3 vC; varying vec2 vU; void main(){ vC = color; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      // uv are metres along the face: streaks run down a wall ~1.6 m a tile; the vertex colour says how dark at most.
      fragmentShader: 'uniform sampler2D map; varying vec3 vC; varying vec2 vU; void main(){ float s = texture2D(map, vec2(vU.x / 1.6, -vU.y / 1.6)).r; float k = .35 + .65 * s; gl_FragColor = vec4(mix(vec3(1.), vC, k), 1.); }',
    });
  }
  function useForm() {
    const form = got.form; if (!form || formParts.group) return;
    const lm = form.lightmap, scale = form.extras.lightmap?.scale || 1;
    // No mipmaps: the atlas is charts on black, and its smaller levels would bleed the black into every chart from afar.
    if (lm) { lm.channel = 1; lm.colorSpace = THREE.SRGBColorSpace; lm.flipY = false; lm.generateMipmaps = false; lm.minFilter = THREE.LinearFilter; lm.needsUpdate = true; }
    const group = new THREE.Group(); group.name = 'nuapple form';
    const TILE = tiles();
    const md = form.extras.sky?.moon?.direction; if (md) moonDir.set(md[0], md[1], md[2]).normalize();
    const wornT = scan(got.worn?.[0], true); if (wornT) { formParts.tex.push(wornT); formU.uWorn.value = wornT; } else delete FLAGS.plaster.WORN;
    for (const src of form.scene.children.flatMap(c => c.isMesh ? [c] : c.children.filter(k => k.isMesh))) {
      const sm = src.material, id = sm.userData?.formSurface || 'plaster';
      let mat;
      if (id === 'grime') mat = grimeMaterial();
      else if (id === 'paper') mat = formLit(new THREE.MeshStandardMaterial({ map: billboards(), color: 0xe8e0d0, roughness: .95, lightMap: lm, lightMapIntensity: scale * LIGHTMAP_GAIN, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
      else if (id === 'neon') {
        // Form writes the tubes' colours as sRGB values; taken to linear once (the geometry is shared by every build),
        // so a sign's orange stays orange instead of washing to cream under the glow's gain.
        const col = src.geometry.attributes.color;
        if (col && !src.geometry.userData.linear) { const c = new THREE.Color(); for (let i = 0; i < col.count; i++) { c.setRGB(col.getX(i), col.getY(i), col.getZ(i), THREE.SRGBColorSpace); col.setXYZ(i, c.r, c.g, c.b); } col.needsUpdate = true; src.geometry.userData.linear = true; }
        // Bright beyond white (HDR), and tone mapped like everything else: the tube's core burns pale and its colour
        // holds at the edge, with or without a bloom pass to spread it.
        mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(LOOK.neon, LOOK.neon, LOOK.neon), vertexColors: !!col, toneMapped: true }); emissives.push([m0 => m0.color.setScalar(LOOK.neon), mat]);
      } else if (id === 'window' && src.geometry.attributes.color) mat = roomMaterial();
      else if (['lamp', 'window', 'sign'].includes(id)) {
        mat = new THREE.MeshBasicMaterial({ color: sm.emissive?.clone().multiplyScalar(id === 'lamp' ? 4.5 : id === 'window' ? 1.3 : 1.8) || new THREE.Color(1, 1, 1), vertexColors: id !== 'window' && !!src.geometry.attributes.color, toneMapped: true });
      } else {
        const [map, normalMap, roughnessMap, tile] = TILE[id] || [];
        const copy = t => { if (!t) return null; const c = t.clone(); c.repeat.set(1 / tile, 1 / tile); c.channel = 0; c.needsUpdate = true; formParts.tex.push(c); return c; };
        mat = formLit(new THREE.MeshStandardMaterial({ color: sm.color.clone(), roughness: sm.roughness, metalness: sm.metalness, map: copy(map), normalMap: copy(normalMap), roughnessMap: copy(roughnessMap),
          lightMap: lm, lightMapIntensity: scale * LIGHTMAP_GAIN }), FLAGS[id] || {});
        // Without a map the stains need a uv-free path: FORM_VARY reads world space only, so nothing else is needed.
        if (id === 'glass') { mat.roughness = .06; mat.color.setRGB(.02, .025, .035); }
        if (id === 'cobble') { mat.color.setHex(0x9a948e); mat.normalScale.set(1.25, 1.25); }
        if (id === 'plaster') mat.normalScale.set(1.4, 1.4);
        // A scan already carries its colour; the GLB's base colour only tints it towards the look.
        if (mat.map) mat.color.lerp(new THREE.Color(1, 1, 1), WHITEN[id] ?? .3);
        if (id === 'plaster' && mat.map) mat.color.setHex(0xfff2da);   // the scan is a grey stucco; this makes it the street's cream
        if (id === 'brass') mat.emissive = new THREE.Color(0x2a1c08);
      }
      const m = new THREE.Mesh(src.geometry, mat); m.name = 'nuapple form ' + id;
      // The bake already holds the street's own shadows; the architecture casts none live (each lamp's shadow pass would
      // draw the whole street again), it only receives the players' shadows.
      m.castShadow = false; m.receiveShadow = !['lamp', 'neon', 'window', 'sign', 'grime'].includes(id);
      if (id === 'grime') m.renderOrder = 1;   // over the walls it stains
      m.matrixAutoUpdate = false; m.updateMatrix();
      formParts.mats.push(mat); group.add(m);
    }
    group.matrixAutoUpdate = false; group.updateMatrixWorld(true);
    for (const m of formCovered) m.visible = false;
    const fake = root.getObjectByName('nuapple pools'); if (fake) { fake.visible = false; formCovered.push(fake); }   // the painted light pools: the bake has real ones
    root.add(group); formParts.group = group;
    // Light shafts under the strong lamps the bake knows (street lamps, the gateway's globes, the deck lanterns).
    const lamps = (form.extras.lights || []).filter(l => l.intensity >= 2 && l.position[1] > 3).map(l => ({ ...l, scale: l.intensity > 6 ? 1 : .8 }));
    if (mistOn && lamps.length) try { atmos = makeAtmos({ root, lamps, phone, hooks: window.breaklineCtx.hooks }); } catch (e) { console.warn('[breakline] no light shafts', e); }
    nightLights();
    // The probes light whatever moves; ctx.lightAt(x, y, z) gives the same light to code (the gun in hand).
    if (form.probes && LOOK.probe > 0) { setProbes({ ...form.probes, gain: LOOK.probe, keep: LOOK.keep }); window.breaklineCtx.lightAt = sampleProbes; }
    if (!phone) try { makeMirror(group); } catch (e) { console.warn('[breakline] no puddle mirror', e); }
    gunLight();
  }

  // The gun in hand takes the street's light: its own scene's sky light is tinted and dimmed by the probes where the
  // camera stands (eased, so walking under a lamp warms it over a moment). Put back when the map goes.
  let gunOff = null;
  function gunLight() {
    const cx = window.breaklineCtx, hemi = cx.viewScene?.children.find(l => l.isHemisphereLight); if (!hemi || !got.form?.probes || LOOK.gun <= 0) return;
    const base = hemi.intensity, white = hemi.color.clone(), cur = new THREE.Color(1, 1, 1), want = new THREE.Color(), p = [0, 0, 0]; let level = 1;
    const off = cx.hooks.on('frame', () => {
      const c = cx.camera.position; sampleProbes(c.x, c.y - .3, c.z, p);
      const lum = p[0] * .3 + p[1] * .5 + p[2] * .2, m = Math.max(p[0], p[1], p[2], 1e-4);
      want.setRGB(.55 + .45 * p[0] / m, .55 + .45 * p[1] / m, .6 + .4 * p[2] / m); cur.lerp(want, .08);
      level += (Math.min(1.25, .5 + lum * 1.1) - level) * .08;
      hemi.color.copy(white).lerp(cur, LOOK.gun); hemi.intensity = base * (1 + (level - 1) * LOOK.gun);
    });
    gunOff = () => { off(); hemi.color.copy(white); hemi.intensity = base; };
  }

  // The scene's own three lights, retuned for the Form look: they light the fighters and loose things (with the probes),
  // and reach the Form surfaces only faintly. The shadow-casting one becomes the moon, from where the bake has it, so a
  // fighter's shadow falls the way the buildings' baked ones do.
  function nightLights() {
    for (const l of scene.children) if (l.isLight) {
      if (l.isHemisphereLight) { l.color.setHex(0x8d9bd6); l.groundColor.setHex(0x54423a); l.intensity = LOOK.hemi; }
      else if (l.castShadow) { l.color.setHex(0xa9bcff); l.intensity = LOOK.moon; l.position.copy(moonDir).multiplyScalar(40); l.updateMatrixWorld(); }
      else { l.color.setHex(0xffb27a); l.intensity = LOOK.fill; }
    }
  }

  // The night as things mirror it: the street drawn once into a cube from the middle of the map, filtered (PMREM) and
  // given to the surfaces that shine (brass, iron, glass, wet cobble). Also on ctx.envMap for the guns. Drawn in HDR.
  let envRT = null, envCube = null;
  function captureEnv(renderer) {
    if (!formParts.group || envRT || LOOK.env <= 0) return;
    const size = phone ? 128 : 256;
    envCube = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false });
    const cam = new THREE.CubeCamera(.3, 260, envCube); cam.position.set(5.5, 2.6, 1.5); scene.add(cam);
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; mirror.busy = true;
    try { cam.update(renderer, scene); } finally { renderer.shadowMap.autoUpdate = auto; mirror.busy = false; scene.remove(cam); }
    const pm = new THREE.PMREMGenerator(renderer); envRT = pm.fromCubemap(envCube.texture); pm.dispose(); envCube.dispose(); envCube = null;
    const K = { brass: 1, iron: .8, glass: 1.3, cobble: .55, rust: .5, dark: .35, wood: .2, stone: .12, plaster: .06, roof: .3, paper: 0 };
    for (const m of formParts.group.children) { const id = m.name.replace('nuapple form ', ''), mt = m.material; if (mt.isMeshStandardMaterial && K[id] > 0) { mt.envMap = envRT.texture; mt.envMapIntensity = K[id] * LOOK.env; mt.userData.envK = K[id]; mt.needsUpdate = true; } }
    window.breaklineCtx.envMap = envRT.texture;
  }

  // The puddles' mirror: the lit things of the street (neon, lamp glass, lit windows, the shops' names and goods, bulbs)
  // drawn upside down under the ground, behind a black copy of the architecture, into a half-size picture once a frame
  // just before the cobbles are drawn; the cobbles read it at their own place on the screen. Desktop only.
  const mirror = { rt: null, scene: null, busy: false, frame: -1, draws: 0, owned: [] };
  function makeMirror(group) {
    const flip = new THREE.Group(); flip.scale.y = -1; const ms = new THREE.Scene(); ms.add(flip);
    const dark = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, fog: false }); mirror.owned.push(dark);
    const solids = [], glow = [];
    for (const m of group.children) { const id = m.name.replace('nuapple form ', '');
      if (['neon', 'lamp', 'window', 'sign'].includes(id)) glow.push(m);
      else if (!['grime', 'paper', 'cobble', 'glass'].includes(id)) { const g = new THREE.BufferGeometry(); g.setAttribute('position', m.geometry.attributes.position); if (m.geometry.index) g.setIndex(m.geometry.index); solids.push(g.index ? g.toNonIndexed() : g); } }
    if (solids.length) { const g = merge(solids); solids.forEach(x => x.dispose()); mirror.owned.push(g); flip.add(new THREE.Mesh(g, dark)); }
    for (const name of ['signs', 'goods', 'bulbs', 'blades', 'gate']) { const m = root.getObjectByName('nuapple ' + name); if (m) glow.push(m); }
    for (const m of glow) { const mat = m.material.clone(); mat.side = THREE.DoubleSide; mat.fog = false; mat.toneMapped = false; mat.onBeforeCompile = () => {}; mat.customProgramCacheKey = () => 'nuapple-mirror'; if (m.material.userData.glow) mat.vertexColors = false, mat.color = new THREE.Color(1.3, .9, .5);
      mirror.owned.push(mat); const c = new THREE.Mesh(m.geometry, mat); c.frustumCulled = false; flip.add(c); }
    ms.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); }); ms.updateMatrixWorld(true); ms.matrixWorldAutoUpdate = false;
    mirror.scene = ms; mirror.draws = flip.children.length;
    mirror.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true }); mirror.rt.texture.magFilter = THREE.LinearFilter; mirror.rt.texture.minFilter = THREE.LinearMipmapLinearFilter; mirror.rt.texture.generateMipmaps = true;
    formU.uMirror.value = mirror.rt.texture;
    const floor = group.children.find(m => m.name === 'nuapple form cobble'); if (!floor) return;
    const size = new THREE.Vector2(), black = new THREE.Color(0), was = new THREE.Color();
    floor.onBeforeRender = (renderer, sc, camera) => {
      if (mirror.busy || camera.isOrthographicCamera) return;
      const target = renderer.getRenderTarget(); if (target) size.set(target.width, target.height); else renderer.getDrawingBufferSize(size);
      formU.uMirrorK.value.set(1 / size.x, 1 / size.y, LOOK.mirror, .45);
      if (LOOK.mirror <= 0) return;
      const w = Math.max(64, size.x >> 1), h = Math.max(64, size.y >> 1); if (mirror.rt.width !== w || mirror.rt.height !== h) mirror.rt.setSize(w, h);
      mirror.busy = true;
      const auto = renderer.shadowMap.autoUpdate, xr = renderer.xr.enabled, alpha = renderer.getClearAlpha(), ac = renderer.autoClear; renderer.getClearColor(was);
      renderer.shadowMap.autoUpdate = false; renderer.xr.enabled = false; renderer.autoClear = true;
      renderer.setRenderTarget(mirror.rt); renderer.setClearColor(black, 1); renderer.render(ms, camera);
      renderer.setRenderTarget(target); renderer.setClearColor(was, alpha); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = auto; renderer.xr.enabled = xr;
      mirror.busy = false;
    };
  }

  // Debug and tuning: breaklineCtx.light() reads the night's numbers, breaklineCtx.light({ gain: 8, amb: .2 }) sets them.
  function light(o) {
    if (o) { Object.assign(LOOK, o);
      formU.uLit.value.set(LOOK.amb, LOOK.dir, LOOK.occ, LOOK.shade);
      const sc = got.form?.extras.lightmap?.scale || 1; for (const m of formParts.mats) { if (m.lightMap) m.lightMapIntensity = sc * LOOK.gain; if (m.userData.envK) m.envMapIntensity = m.userData.envK * LOOK.env; if (m.userData.glow) m.userData.glow.value = LOOK.glow; }
      for (const [set, m] of emissives) set(m);
      if (formParts.group) nightLights(); tuneProbes({ gain: LOOK.probe, keep: LOOK.keep }); }
    return { ...LOOK, probes: tuneProbes(), env: !!envRT, mirror: mirror.rt ? [mirror.rt.width, mirror.rt.height, mirror.draws] : null, moon: moonDir.toArray().map(v => +v.toFixed(3)) };
  }
  window.breaklineCtx.light = light;

  let painted = false;
  return {
    root, pads,
    // Called once what loadNuApple fetches has arrived.
    ready(renderer) {
      life.ready();
      try { useForm(); } catch (e) { console.warn('[breakline] the Form look failed; the box look stays', e); for (const m of formCovered) m.visible = true; }
      if (got.garden && !root.getObjectByName('Exposition Gardens')) {
        const garden=got.garden.clone();
        garden.name='Exposition Gardens';
        garden.traverse(m=>{
          if(!m.isMesh)return;
          m.castShadow=false;
          m.receiveShadow=m.name==='Promenade';
          if(m.name==='Promenade'){
            m.material=m.material.clone();
            m.material.normalMap=cobbleNor;
            m.material.normalScale.set(.37,.37);
            m.material.roughnessMap=cobbleRough;
          }
          if(m.name==='Glass'){
            m.material=m.material.clone();
            m.material.color.setScalar(2.15);
          }
        });
        root.add(garden);
        if (!/[?&]planting=0\b/.test(location.search)) {
          root.add(plantGardens(THREE,L.boxes,life.wind,phone,matchMedia('(prefers-reduced-motion: reduce)').matches));
        }
      }
      if (painted || !renderer) return; painted = true;
      paint(renderer);
      try { captureEnv(renderer); } catch (e) { console.warn('[breakline] no night reflections', e); }
    },
    light,
    surfaceOf,
    // The Form look's meshes once shown (null before): the splat (splat.js) uses them as its depth proxy.
    formGroup: () => formParts.group,
    // The air: mist settings, shafts and motes (debug: breakline.atmos()).
    atmos: o => (o && atmos?.tune(o), atmos?.info() || { lamps: 0, mist: mistOn }),
    // What the Form look is doing: for the debug handle and the checks.
    // Debug: formTune(gain) sets how much of the bake the Form surfaces take.
    formTune: gain => { for (const m of formParts.mats) if (m.lightMap) m.lightMapIntensity = (got.form?.extras.lightmap?.scale || 1) * gain; return gain; },
    formInfo: () => ({ loaded: !!got.form, shown: !!formParts.group, meshes: formParts.group?.children.length || 0, hidden: formCovered.filter(m => !m.visible).length,
      triangles: formParts.group ? formParts.group.children.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0) : 0,
      surfaces: formParts.group?.children.map(m => ({ id: m.name.replace('nuapple form ', ''), color: m.material.color?.getHexString(), map: !!m.material.map, lightMap: !!m.material.lightMap, gain: m.material.lightMapIntensity, uv1: !!m.geometry.attributes.uv1, colors: !!m.geometry.attributes.color, emissive: m.material.emissive?.getHexString() })) || [], lightmap: got.form?.extras.lightmap || null }),
    dispose() {
      if (formParts.group) { root.remove(formParts.group); for (const m of formParts.mats) m.dispose(); for (const t of formParts.tex) t.dispose(); }
      scene.background = was.background; scene.fog = was.fog; setMist(null); atmos?.dispose();
      for (const [l, color, ground, intensity, pos] of was.lights) { l.color.setHex(color); if (ground !== undefined) l.groundColor.setHex(ground); l.intensity = intensity; l.position.copy(pos); }
      gunOff?.(); setProbes(null); const cx = window.breaklineCtx; if (cx.lightAt === sampleProbes) cx.lightAt = null; if (envRT && cx.envMap === envRT.texture) cx.envMap = null; if (cx.light === light) cx.light = null;
      envRT?.dispose(); mirror.rt?.dispose(); for (const o of mirror.owned) o.dispose(); noiseTex.dispose(); skyMat.dispose();
      street.dispose(); life.dispose(); disposeTree(scene, root); for (const card of cards) card.rt.dispose();
      for (const m of Object.values(mats)) { m.map?.dispose(); m.dispose(); }
    },
  };
}
