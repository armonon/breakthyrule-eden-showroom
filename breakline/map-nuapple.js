// BREAKLINE: how the Nu Apple map looks (maps.js has its shape). A fairground street at night: cream plaster, dark
// cobble, brass edges, shop fronts for walls, neon blades with Nu Apple's own shop names, the lit NU APPLE gateway over
// the flag, bunting and bulb strings, rooftop launch decks, and the Moon Temple and the Observatory beyond the walls
// (each drawn once into a flat card). Plain and quiet at body height so fighters stand out; the decoration is above 3 m.
// Everything is merged by material and frozen. No lights are added.
import { BOUNDS, BAY_X, PAD_X, TEAM, disposeTree } from './arena.js?v=eb600e37faeb';
import { loadLife, buildLife } from './map-life.js?v=eb600e37faeb';
import { makeStreet } from './map-street.js?v=eb600e37faeb';
import { setMist, makeAtmos } from './atmos.js?v=eb600e37faeb';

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
export function surfaceOf(box, p) {
  const pick = id => ({ id, hit: SURFACE_HIT[id] || 'plaster' });
  if (!box || box === 'floor') return pick('cobble');
  // A prop on the box (a poster, a neon letter, a sign: Form's prop table) is what the shot met, if the point is on it.
  const props = got.form?.extras?.props;
  if (p && props) { const x = p.x ?? p[0], y = p.y ?? p[1], z = p.z ?? p[2], e = .04;
    for (const q of props) if (x > q.min[0] - e && x < q.max[0] + e && y > q.min[1] - e && y < q.max[1] + e && z > q.min[2] - e && z < q.max[2] + e) return { ...pick(q.surface), form: true, prop: q.kind }; }
  const table = got.form?.extras?.surfaces?.[boxKey(box)], top = p && Math.abs((p.y ?? p[1]) - box.maxY) < .03;
  if (table) return { ...pick(top ? table.top : table.side), form: true };   // form: read from the drawn Form look's own table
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
  // The Form look: geometry, the lightmap (no material uses it as a glTF texture, so it is fetched by index) and the
  // scene's extras (covers, surface table, lights). Missing or broken, the box look stays.
  const form = !formOn() ? null : new window.ShowroomGLTFLoader().loadAsync(FORM_GLB).then(async g => {
    const extras = g.scene.userData || {}, lm = extras.lightmap;
    const lightmap = lm ? await g.parser.getDependency('texture', lm.texture) : null;
    got.form = { scene: g.scene, extras, lightmap };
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
  const posters = texture(canvas(512, 256, g => {
    [['THE GREAT', 'EXPOSITION', '#7a2f28'], ['MIDNIGHT', 'CAROUSEL', '#1f4450'], ['HALL OF', 'WONDERS', '#5a4320'], ['NU APPLE', 'FAIR 1893', '#3b2a55']].forEach(([a, b, c], i) => {
      const x = i * 128; g.fillStyle = '#cdbf9d'; g.fillRect(x, 0, 128, 256); g.fillStyle = c; g.fillRect(x + 8, 8, 112, 240);
      g.strokeStyle = '#e8d9ae'; g.lineWidth = 2; g.strokeRect(x + 14, 14, 100, 228);
      g.fillStyle = '#efe2bd'; g.textAlign = 'center'; g.font = 'bold 17px Georgia, serif'; g.fillText(a, x + 64, 50, 96); g.font = 'bold 20px Georgia, serif'; g.fillText(b, x + 64, 214, 96);
      g.beginPath(); g.arc(x + 64, 128, 34, 0, 7); g.stroke(); for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(x + 64, 128); g.lineTo(x + 64 + Math.cos(k / 12 * 6.283) * 34, 128 + Math.sin(k / 12 * 6.283) * 34); g.stroke(); }
    });
  }), false);
  const gateSign = texture(canvas(1024, 160, (g, w) => {
    g.fillStyle = '#1b0f0a'; g.fillRect(0, 0, w, 160); g.strokeStyle = '#d9a95a'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, 148);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ffb347'; g.shadowBlur = 28; g.fillStyle = '#ffe2a6'; g.font = '900 88px Georgia, serif'; g.fillText('NU APPLE', w / 2, 66, 940);
    g.shadowBlur = 10; g.font = '600 26px Georgia, serif'; g.fillStyle = '#ffc9a0'; g.fillText('WHERE THE FAIR NEVER ENDED', w / 2, 128, 940);
  }), false);
  const soft = texture(canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,190,110,.55)'); r.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), false);

  // ---------------------------------------------------------------- materials, one mesh each
  const std = (o) => new THREE.MeshStandardMaterial(o), flat = o => new THREE.MeshBasicMaterial(o);
  const mats = {
    plaster: std({ map: plaster, normalMap: plasterNor, color: plasterScan ? 0xdccfae : 0xffffff, roughness: .9 }), wall: std({ map: stoneScan || plaster, normalMap: stoneScan ? stoneNor : plasterNor, color: 0x9a8f84, roughness: .95 }),
    wood: std({ map: wood, normalMap: woodNor, color: woodScan ? 0xb08c70 : 0xffffff, roughness: .75 }), dark: std({ color: 0x25252b, roughness: .8 }),
    brass: std({ color: 0xc89a4e, roughness: .35, metalness: .65, emissive: 0x2a1c08 }), green: std({ color: 0x24382a, roughness: 1 }),
    shops: flat({ map: shopAtlas, color: 0xd8d0c4 }), blades: flat({ map: bladeAtlas }), posters: flat({ map: posters, color: 0xbdb4a4 }), gate: flat({ map: gateSign }),
    bulbs: flat({ color: 0xffe0a0, toneMapped: false }), bunting: flat({ vertexColors: true, side: THREE.DoubleSide }), wire: flat({ color: 0x0d0c10 }),
    pools: flat({ map: soft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    crate: std({ map: wood, normalMap: woodNor, color: woodScan ? 0xb08c70 : 0xffffff, roughness: .75 }),
    ember: flat({ color: TEAM[0].color }), tide: flat({ color: TEAM[1].color }),
  };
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
  function postOn(b, n) {
    const alongZ = b.maxZ - b.minZ > b.maxX - b.minX, len = alongZ ? b.maxZ - b.minZ : b.maxX - b.minX, count = Math.max(1, Math.floor(len / 1.6));
    for (let i = 0; i < count; i++) for (const s of [-1, 1]) {
      const at = (alongZ ? b.minZ : b.minX) + (i + .5) * len / count, u = ((n + i + (s > 0 ? 2 : 0)) % 4) / 4;
      if (alongZ) panel('posters', 1.15, 2.3, s < 0 ? b.minX - .012 : b.maxX + .012, b.maxY - 1.35, at, s * Math.PI / 2, u, u + .25);
      else panel('posters', 1.15, 2.3, at, b.maxY - 1.35, s < 0 ? b.minZ - .012 : b.maxZ + .012, s < 0 ? Math.PI : 0, u, u + .25);
    }
  }

  const street = makeStreet({ THREE, add, mats, cube, merge, root, route, ctx: window.breaklineCtx, hooks: window.breaklineCtx.hooks });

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
      transformed.x += aSway * sin(uWind * 2.2 + position.x * .8 + position.z * .6) * .2; transformed.z += aSway * sin(uWind * 2.7 + position.x * .5) * .16; transformed.y += aSway * (.5 + .5 * sin(uWind * 3.1 + position.z)) * .06;`);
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
  const dome = new THREE.SphereGeometry(150, 24, 16), colors = [], low = new THREE.Color(0x4a2a22), high = new THREE.Color(0x070a1a), c = new THREE.Color();
  for (let i = 0; i < dome.attributes.position.count; i++) { c.copy(low).lerp(high, Math.pow(Math.max(0, Math.min(1, dome.attributes.position.getY(i) / 70)), .6)); colors.push(c.r, c.g, c.b); }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  root.add(new THREE.Mesh(dome, flat({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })));
  const stars = []; seed = 42; for (let i = 0; i < 500; i++) { const a = rand() * 6.283, e = .15 + rand() * 1.3; stars.push(Math.cos(a) * Math.cos(e) * 140, Math.sin(e) * 140, Math.sin(a) * Math.cos(e) * 140); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
  root.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xcfd8ff, size: 1.4, sizeAttenuation: false, fog: false, toneMapped: false })));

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
    const key = new THREE.DirectionalLight(0xc0ccff, 1.7); key.position.set(-.55, .9, .45); stage.add(key);
    const glow = new THREE.DirectionalLight(0xffa860, 1.6); glow.position.set(.25, -.35, 1); stage.add(glow);
    const cam = new THREE.OrthographicCamera(), was = renderer.getRenderTarget(), clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    for (const card of cards) {
      const model = got[card.key]; if (!model) continue;
      stage.add(model);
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
    was.lights.push([l, l.color.getHex(), l.groundColor?.getHex(), l.intensity]);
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
    return { plaster: [ps || plaster, pn, null, 2.2], stone: [ss || plaster, sn, null, 2.5], cobble: [cs || cobble, cn, cr, 2.45], wood: [ws || wood, wn, null, 1.4], roof: [ss, sn, null, 1.6] };
  };
  // The baked irradiance is physical, but the scene's own lamps and night fill still light the Form surfaces too (they
  // light the players, who have no lightmap), so the bake is let in at a fraction. ?formgain= tries other values.
  const LIGHTMAP_GAIN = +(location.search.match(/[?&]formgain=([\d.]+)/)?.[1] ?? .6);
  const WHITEN = { plaster: .6, stone: .25, cobble: 0, wood: .2, roof: .1 };   // how far a scan's colour is let through untinted
  // Pasted playbills for the Form look's posters (Form's poster op: 4 across, 2 down), one for each of Nu Apple's trades
  // and the fair; aged (stains, a fold, a torn corner) and drawn once.
  let bills = null;
  function billboards() {
    if (bills) return bills;
    const BILLS = [['THE BIJOU', 'MIDNIGHT', 'PICTURE SHOW', '#5a1e1e', '#f3d27a'], ['PENNY ARCADE', 'ONE CENT', 'WONDERS', '#3b1f55', '#f0c8ff'], ['MADAME FORTUNE', 'YOUR FATE', 'TOLD NIGHTLY', '#1f2a4a', '#ffd35c'],
      ['RECORDS', 'NEW', 'SHELLAC', '#173a4a', '#bfe8ff'], ['NOODLE BAR', 'HOT BOWLS', 'ALL NIGHT', '#6a1c12', '#ffe0c8'], ['CAFE 1893', 'COFFEE', 'SINCE THE FAIR', '#3a2614', '#ffcf9a'],
      ['ALL-NITE DINER', 'PIE & COFFEE', '10 CENTS', '#163a22', '#c8ffd4'], ['APPLE PAWN', 'WE BUY', 'GOLD & WATCHES', '#4a3412', '#ffe6a8']];
    const c = canvas(1024, 768, g => {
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
        g.fillStyle = 'rgba(0,0,0,0)'; g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(x + 256, y); g.lineTo(x + 256 - 30 - (i * 7) % 20, y); g.lineTo(x + 256, y + 26 + (i * 11) % 24); g.fill(); g.restore();
      });
    });
    bills = texture(c, false); bills.anisotropy = 8; formParts.tex.push(bills); return bills;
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
    for (const src of form.scene.children.flatMap(c => c.isMesh ? [c] : c.children.filter(k => k.isMesh))) {
      const sm = src.material, id = sm.userData?.formSurface || 'plaster';
      let mat;
      if (id === 'grime') mat = grimeMaterial();
      else if (id === 'paper') mat = new THREE.MeshStandardMaterial({ map: billboards(), color: 0xe8e0d0, roughness: .95, lightMap: lm, lightMapIntensity: scale * LIGHTMAP_GAIN, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      else if (id === 'neon') {
        // Form writes the tubes' colours as sRGB values; taken to linear once (the geometry is shared by every build),
        // so a sign's orange stays orange instead of washing to cream under the glow's gain.
        const col = src.geometry.attributes.color;
        if (col && !src.geometry.userData.linear) { const c = new THREE.Color(); for (let i = 0; i < col.count; i++) { c.setRGB(col.getX(i), col.getY(i), col.getZ(i), THREE.SRGBColorSpace); col.setXYZ(i, c.r, c.g, c.b); } col.needsUpdate = true; src.geometry.userData.linear = true; }
        mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.6), vertexColors: !!col, toneMapped: false });
      } else if (['lamp', 'window', 'sign'].includes(id)) {
        mat = new THREE.MeshBasicMaterial({ color: sm.emissive?.clone().multiplyScalar(id === 'window' ? .9 : 1.4) || new THREE.Color(1, 1, 1), vertexColors: !!src.geometry.attributes.color, toneMapped: id === 'window' });
      } else {
        const [map, normalMap, roughnessMap, tile] = TILE[id] || [];
        const copy = t => { if (!t) return null; const c = t.clone(); c.repeat.set(1 / tile, 1 / tile); c.channel = 0; c.needsUpdate = true; formParts.tex.push(c); return c; };
        mat = new THREE.MeshStandardMaterial({ color: sm.color.clone(), roughness: sm.roughness, metalness: sm.metalness, map: copy(map), normalMap: copy(normalMap), roughnessMap: copy(roughnessMap),
          lightMap: lm, lightMapIntensity: scale * LIGHTMAP_GAIN });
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
    root.add(group); formParts.group = group;
    // Light shafts under the strong lamps the bake knows (street lamps, the gateway's globes, the deck lanterns).
    const lamps = (form.extras.lights || []).filter(l => l.intensity >= 2 && l.position[1] > 3).map(l => ({ ...l, scale: l.intensity > 6 ? 1 : .8 }));
    if (mistOn && lamps.length) try { atmos = makeAtmos({ root, lamps, phone, hooks: window.breaklineCtx.hooks }); } catch (e) { console.warn('[breakline] no light shafts', e); }
  }

  let painted = false;
  return {
    root, pads,
    // Called once what loadNuApple fetches has arrived.
    ready(renderer) {
      life.ready();
      try { useForm(); } catch (e) { console.warn('[breakline] the Form look failed; the box look stays', e); for (const m of formCovered) m.visible = true; }
      if (painted || !renderer) return; painted = true;
      paint(renderer);
    },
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
      for (const [l, color, ground, intensity] of was.lights) { l.color.setHex(color); if (ground !== undefined) l.groundColor.setHex(ground); l.intensity = intensity; }
      street.dispose(); life.dispose(); disposeTree(scene, root); for (const card of cards) card.rt.dispose();
      for (const m of Object.values(mats)) { m.map?.dispose(); m.dispose(); }
    },
  };
}
