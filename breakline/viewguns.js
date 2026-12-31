import { rayBoxes } from './arena.js?v=82eefcfa7aab';
// BREAKLINE part: real weapon models in first person, on the floor and in every fighter's hands.
// Connected through hooks.js; see docs/breakline/README.md for the connection points and who owns which file.
//
// The guns are the repository's CC0 models (models/combat, see CREDITS.md) given one maker's finish: dark metal taken
// from each scan's own detail, pale furniture, one slim lit strip, a small part in the owner's team colour, and original
// pieces (sights, shrouds, optics, a scope) on top. Nothing is edited on disk.
//
// Since the 10/10 pass the guns themselves are BREAKLINE's own, modelled in code by gunsmith.js (bevelled receivers,
// barrels with bores, sights that line up) under one finish shader (blued and parkerised steel, polymer, wood, worn
// edges). They are now the fallback and `?guns=smith`; the real models are the default again (see SCAN below).
//
// Two forms come out of each model:
//   first person  weapon space (-z forward, +y up, origin at the firing hand): textured parts that move on their own
//                 (magazine, slide / fore-end / bolt), held by gloved arms solved onto them every frame.
//   world         one merged mesh, one draw, under 3k triangles (+z forward, barrel on y = 0), for hands and floor.

import { createGunsmith } from './gunsmith.js?v=82eefcfa7aab';
import { attOf } from './rules.js?v=82eefcfa7aab';
// The guns are the real-firearm models by default, in their own textures (owner's choice, December 2026): `?guns=smith`
// shows the modelled ones of gunsmith.js instead, `?guns=scan` the same real models in the earlier pale re-finish.
const SCAN = !/[?&]guns=smith\b/.test(location.search), REFINISH = /[?&]guns=scan\b/.test(location.search);
const FILES = { warden: 'pistol.glb', stinger: 'variants/suomi.glb', lancer: 'variants/m4a1.glb', breach: 'shotgun.glb', halflight: 'variants/m700.glb',
  hornet: 'variants/mac10.glb', vesper: 'variants/mp5.glb', quill: 'variants/luger.glb', maul: 'variants/revolver357.glb', sentry: 'variants/m14.glb',
  drifter: 'variants/leveraction.glb', cleaver: 'variants/doublebarrel.glb' };
// Models that need moving into weapon space (combat.js `place` for the revolver and the double barrel; the lever rifle
// sits a hand's width back so its wrist lands where the rifle hand goes).
const PLACE = { maul: [0, -.02, .07], cleaver: [.0115, .09, -.05], drifter: [0, 0, .26] };
// Parts that turn instead of slide, about a pivot in weapon space: the revolver's cylinder (round z, swung out on the
// crane), the lever and the double barrel's barrels (round x, at their pins).
const PARTS = ['body', 'mov', 'mag', 'cyl', 'lev', 'brk'];
const PIVOT = { cyl: [0, .059, 0], crane: [-.004, .03, 0], lev: [0, .061, -.021], brk: [0, .083, -.061] };
const KINDS = () => [...Object.keys(FILES), 'downbeat'];   // the hammer of Shake It Up has no scan
// How far back a magazine travels for each metre it drops (it leaves along the grip's rake), for the modelled guns.
const MAGRAKE = SCAN ? {} : { warden: .27, quill: .27, hornet: .82 };
const WORLD_SCALE = 1.15;
const WOODEN = new Set(['stinger', 'breach', 'halflight', 'sentry', 'drifter', 'cleaver', 'maul']);   // furniture drawn as wood on the world copy
const PI = Math.PI;

// Where the hands go, in weapon space: the wrist, the way the fingers point, the thumb side and the curl of each finger.
// The class grips are the ones combat-arms.js uses for these models.
const G = (pos, fingers, thumb, curl, thumbCurl = [10, 15, 15]) => ({ pos, fingers, thumb, curl, thumbCurl });
const HOLD = {
  warden: {
    right: G([.024, .008, .076], [0, -.26, -.97], [0, .97, -.26], [[20, 35, 25], 70, 75, 80], [10, 25, 20]),
    left: G([-.042, -.002, .074], [.18, -.42, -.89], [.1, .89, -.43], [60, 65, 70, 75]),
    mag: G([-.03, -.082, .035], [.35, .8, -.45], [.85, -.15, .45], [55, 60, 65, 70], [20, 30, 25]),
    rack: G([-.04, .085, .105], [.75, -.1, -.65], [-.1, .9, .3], [55, 65, 70, 70], [20, 30, 25]),
  },
  stinger: {
    right: G([.022, .1, .063], [0, -.633, -.774], [0, .774, -.633], [[25, 40, 30], 65, 70, 75], [10, 20, 20]),
    left: G([-.03, .058, -.245], [.9, .1, -.42], [-.25, .35, -.9], [45, 50, 55, 60], [5, 10, 10]),
    mag: G([-.09, -.02, -.12], [.8, .45, -.35], [.2, .5, .85], [35, 40, 45, 50], [15, 20, 20]),
    rack: G([.085, .09, .1], [-.7, .1, -.7], [-.2, .97, .1], [60, 70, 75, 80], [20, 30, 25]),
  },
  lancer: {
    right: G([.022, .035, .12], [0, -.29, -.96], [0, .96, -.29], [[25, 40, 30], 65, 70, 75], [10, 20, 20]),
    left: G([-.045, .035, -.24], [.94, .09, -.33], [-.25, .3, -.92], [50, 55, 60, 65], [5, 10, 10]),
    mag: G([-.045, -.11, -.1], [.75, .5, -.43], [.2, .4, .9], [45, 55, 60, 65], [20, 25, 20]),
    rack: G([-.05, .14, .08], [.75, -.1, -.65], [.1, .95, .25], [50, 60, 70, 70], [25, 30, 25]),
  },
  breach: {
    right: G([.024, .072, .162], [0, -.6, -.8], [0, .8, -.6], [[10, 30, 30], 70, 75, 80], [10, 25, 25]),
    left: G([-.04, .048, -.33], [.94, .09, -.33], [-.25, .3, -.92], [55, 60, 65, 70], [5, 15, 15]),
    mag: G([-.03, -.05, -.02], [.3, .75, -.6], [.1, .6, .8], [45, 55, 65, 75], [25, 35, 30]),
  },
  halflight: {
    right: G([.022, .06, .135], [0, -.6, -.8], [0, .8, -.6], [[10, 30, 30], 65, 70, 75], [10, 20, 20]),
    left: G([-.048, .04, -.15], [.94, .09, -.33], [-.25, .3, -.92], [50, 55, 60, 65], [5, 10, 10]),
    mag: G([-.045, -.085, -.04], [.75, .5, -.43], [.2, .4, .9], [45, 55, 60, 65], [20, 25, 20]),
    rack: G([.075, .12, .075], [-.45, -.25, -.86], [-.55, .83, .05], [55, 70, 75, 80], [20, 30, 30]),
  },
  hornet: {
    right: G([.022, .1, .063], [0, -.633, -.774], [0, .774, -.633], [[25, 40, 30], 65, 70, 75], [10, 20, 20]),
    left: G([-.036, .045, -.115], [.9, .2, -.39], [-.2, .45, -.87], [50, 55, 60, 65], [5, 10, 10]),
    mag: G([-.03, -.15, .0], [.35, .85, -.4], [.85, -.15, .45], [50, 55, 60, 65], [20, 30, 25]),
    rack: G([-.042, .165, .0], [.75, -.25, -.6], [-.1, .9, .3], [55, 65, 70, 70], [20, 30, 25]),
  },
  vesper: {
    right: G([.022, .1, .063], [0, -.633, -.774], [0, .774, -.633], [[25, 40, 30], 65, 70, 75], [10, 20, 20]),
    left: G([-.036, .072, -.2], [.9, .12, -.42], [-.25, .35, -.9], [45, 50, 55, 60], [5, 10, 10]),
    mag: G([-.06, -.04, -.15], [.75, .5, -.43], [.2, .4, .9], [45, 55, 60, 65], [20, 25, 20]),
    rack: G([-.062, .17, -.15], [.75, -.1, -.65], [.1, .95, .25], [50, 60, 70, 70], [25, 30, 25]),
  },
  quill: {
    right: G([.024, .008, .076], [0, -.26, -.97], [0, .97, -.26], [[20, 35, 25], 70, 75, 80], [10, 25, 20]),
    left: G([-.042, -.002, .074], [.18, -.42, -.89], [.1, .89, -.43], [60, 65, 70, 75]),
    mag: G([-.025, -.095, .07], [.35, .8, -.45], [.85, -.15, .45], [55, 60, 65, 70], [20, 30, 25]),
    rack: G([-.04, .1, .045], [.75, -.1, -.65], [-.1, .9, .3], [55, 65, 70, 70], [20, 30, 25]),
  },
  maul: {
    right: G([.024, .008, .076], [0, -.26, -.97], [0, .97, -.26], [[20, 35, 25], 70, 75, 80], [10, 25, 20]),
    left: G([-.042, -.002, .074], [.18, -.42, -.89], [.1, .89, -.43], [60, 65, 70, 75]),
    mag: G([-.05, .03, .06], [.55, .25, -.8], [.1, .95, .25], [55, 60, 65, 70], [20, 30, 25]),
  },
  sentry: {
    right: G([.022, .035, .12], [0, -.29, -.96], [0, .96, -.29], [[25, 40, 30], 65, 70, 75], [10, 20, 20]),
    left: G([-.045, .045, -.24], [.94, .09, -.33], [-.25, .3, -.92], [50, 55, 60, 65], [5, 10, 10]),
    mag: G([-.045, -.08, .01], [.75, .5, -.43], [.2, .4, .9], [45, 55, 60, 65], [20, 25, 20]),
    rack: G([.075, .12, -.07], [-.7, -.15, -.7], [-.2, .97, .1], [60, 70, 75, 80], [20, 30, 25]),
  },
  drifter: {
    right: G([.022, .04, .125], [0, -.45, -.89], [0, .89, -.45], [[25, 40, 30], 65, 70, 75], [10, 20, 20]),
    left: G([-.045, .05, -.2], [.94, .09, -.33], [-.25, .3, -.92], [50, 55, 60, 65], [5, 10, 10]),
    mag: G([.03, .025, .03], [-.3, .8, -.52], [-.9, .1, .3], [45, 55, 65, 75], [25, 35, 30]),
  },
  cleaver: {
    right: G([.024, .072, .162], [0, -.6, -.8], [0, .8, -.6], [[10, 30, 30], 70, 75, 80], [10, 25, 25]),
    left: G([-.04, .07, -.15], [.94, .09, -.33], [-.25, .3, -.92], [55, 60, 65, 70], [5, 15, 15]),
    mag: G([-.035, .06, .07], [.3, .45, -.84], [.1, .85, .5], [45, 55, 65, 75], [25, 35, 30]),
  },
  flag: {
    right: G([.052, -.075, .03], [-.55, 0, -.84], [0, 1, 0], [75, 80, 85, 90], [30, 40, 30]),
    left: G([-.052, .11, .03], [.55, 0, -.84], [0, 1, 0], [75, 80, 85, 90], [30, 40, 30]),
  },
};
HOLD.downbeat = {
  right: G([.024, .05, .1], [0, -.3, -.95], [0, .95, -.3], [70, 72, 76, 80], [15, 25, 25]),
  left: G([-.04, .052, -.27], [.94, .09, -.33], [-.25, .3, -.92], [62, 66, 70, 74], [10, 18, 18]),
  mag: G([-.045, -.085, -.04], [.75, .5, -.43], [.2, .4, .9], [45, 55, 60, 65], [20, 25, 20]),
  rack: G([-.05, .14, .08], [.75, -.1, -.65], [.1, .95, .25], [50, 60, 70, 70], [25, 30, 25]),
};
const THROW = G([0, 0, 0], [0, .5, -.87], [.9, .1, .3], [45, 55, 65, 75], [25, 30, 30]);

// Muzzle, sight line, ejection port and how each gun is held in view. sight: the height the sights line up on.
const VIEW = {
  warden: { muzzle: [0, .068, -.19], sight: .1, sightZ: -.06, eject: [.016, .074, -.03], hip: [.1, -.118, -.3], aim: .3, yaw: .1, shell: 0, kick: [.045, .11], flash: .8, pistol: true },
  stinger: { muzzle: [0, .133, -.545], sight: .19, sightZ: -.05, eject: [.028, .135, -.04], hip: [.11, -.205, -.39], aim: .24, shell: 0, kick: [.016, .025] },
  lancer: { muzzle: [0, .093, -.64], sight: .188, sightZ: -.06, eject: [.03, .085, -.11], hip: [.1, -.182, -.36], aim: .24, shell: 1, kick: [.026, .05] },
  breach: { muzzle: [0, .1, -.665], sight: .142, sightZ: -.05, eject: [.022, .1, .0], hip: [.135, -.18, -.31], aim: .2, shell: 2, kick: [.11, .2], flash: 1.5, roll: -.7 },
  halflight: { muzzle: [0, .125, -.94], sight: .19, sightZ: 0, eject: [.026, .12, .02], hip: [.15, -.225, -.43], aim: .2, shell: 1, kick: [.12, .17], flash: 1.35 },
  hornet: { muzzle: [0, .111, -.195], sight: .178, sightZ: -.06, eject: [.024, .115, -.06], hip: [.11, -.19, -.37], aim: .27, shell: 0, kick: [.014, .03], flash: .75 },
  vesper: { muzzle: [0, .13, -.375], sight: .208, sightZ: -.09, eject: [.03, .15, -.1], hip: [.11, -.2, -.38], aim: .25, shell: 0, kick: [.016, .03], flash: .85 },
  quill: { muzzle: [0, .074, -.19], sight: .098, sightZ: -.04, eject: [.006, .1, .0], hip: [.1, -.118, -.3], aim: .3, yaw: .1, shell: 0, kick: [.05, .12], flash: .7, pistol: true },
  maul: { muzzle: [0, .075, -.24], sight: .108, sightZ: -.06, eject: [0, .059, .0], hip: [.105, -.122, -.31], aim: .31, yaw: .1, shell: 1, kick: [.065, .22], flash: 1.25, pistol: true, reload: 'swing', eject0: 'reload' },
  sentry: { muzzle: [0, .1, -.665], sight: .162, sightZ: -.02, eject: [.03, .115, -.05], hip: [.1, -.185, -.37], aim: .27, shell: 1, kick: [.04, .08], flash: 1.1 },
  drifter: { muzzle: [0, .116, -.632], sight: .158, sightZ: -.1, eject: [.006, .125, -.06], hip: [.13, -.2, -.4], aim: .26, shell: 1, kick: [.08, .12], flash: 1.2, roll: -.45 },
  cleaver: { muzzle: [0, .12, -.258], sight: .142, sightZ: -.12, eject: [0, .13, .03], hip: [.13, -.19, -.34], aim: .3, shell: 2, kick: [.13, .22], flash: 1.6, reload: 'break' },
  downbeat: { muzzle: [0, .1, -.7], sight: .2, sightZ: -.1, eject: [0, .1, -.6], hip: [.15, -.24, -.36], aim: .34, shell: 0, kick: [0, 0], flash: 0 },
  flag: { muzzle: [0, 0, 0], sight: 0, sightZ: 0, eject: [0, 0, 0], hip: [.2, -.25, -.62], aim: 0, shell: 0, kick: [0, 0] },
};

// More guns on the same hands (rules.js `like`): each is held, reloaded and heard as one of the twelve, with a model, a
// muzzle and a sight line of its own. A model here is already in weapon space with its grip where its class's hands go
// (`place` moves one that is not); it is drawn whole, nothing on it slides. `hold`: whose grips and place in view it
// takes when that is not the gun it plays as (a machine pistol held as a pistol). `left` moves the supporting hand.
const SKINS = {
  verdict: { like: 'warden', file: 'variants/1911.glb', muzzle: [0, .07, -.18], sight: .096 },
  pip: { like: 'warden', file: 'variants/makarov.glb', muzzle: [0, .078, -.13], sight: .096 },
  cinder: { like: 'hornet', hold: 'warden', file: 'variants/tec9.glb', muzzle: [0, .058, -.26], sight: .096 },
  tallow: { like: 'stinger', hold: 'vesper', file: 'variants/greasegun.glb', muzzle: [0, .146, -.485], sight: .206 },
  moth: { like: 'vesper', file: 'smg.glb', muzzle: [0, .1, -.445], sight: .225 },
  harrow: { like: 'lancer', file: 'rifle_ak.glb', muzzle: [0, .102, -.56], sight: .152, wood: true },
  evensong: { like: 'halflight', file: 'sniper.glb', muzzle: [0, .1, -.892], sight: .135 },
  bramble: { like: 'breach', file: 'variants/shotgun870.glb', muzzle: [0, .098, -.715], sight: .134, wood: true },
  // From the 3D Model Haven set (CC0, models/combat/CREDITS.md), turned into weapon space by tools/breakline/guns/convert.py.
  latch: { like: 'warden', file: 'variants/haven-pistol.glb', muzzle: [0, .074, -.141], sight: .096 },
  wren: { like: 'warden', file: 'variants/haven-pocket.glb', muzzle: [0, .074, -.205], sight: .096 },
  thresh: { like: 'breach', file: 'variants/haven-pump.glb', muzzle: [0, .1, -.58], sight: .128 },
};
const baseOf = k => SKINS[k]?.like || k;
for (const [k, o] of Object.entries(SKINS)) {
  FILES[k] = o.file; if (o.place) PLACE[k] = o.place; if (o.wood) WOODEN.add(k);
  const h = o.hold || o.like; HOLD[k] = o.left ? { ...HOLD[h], left: { ...HOLD[h].left, pos: o.left } } : HOLD[h];
  const v = VIEW[h]; VIEW[k] = { ...v, muzzle: o.muzzle, sight: o.sight, sightZ: o.sightZ ?? v.sightZ, eject: [v.eject[0], o.muzzle[1] + .004, v.eject[2]], ...(o.view || {}) };
}

// First-person grips that differ from the class's own; the world copy keeps HOLD. The Evensong's cloth-wrapped butt is
// deeper than the Halflight's stock, so its firing hand sits lower and further out, round the wood instead of in it.
const HELD = {
  evensong: { ...HOLD.evensong, right: G([.0649, .0042, .105], [-.483, -.217, -.848], [.39, .888, -.245], [[10, 30, 30], 62, 85, 81], [10, 20, 20]) },
};

export function install(ctx) {
  const T = ctx.THREE, U = window.ShowroomBufferGeometryUtils, hooks = ctx.hooks;
  const boxGun = ctx.gunMesh;
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

  // ------------------------------------------------------------ the finish
  const canvasTex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
  // A small studio to reflect: dim floor, a lighter ceiling and a few soft bars, so dark metal has edges without a light.
  const env = canvasTex(256, 128, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#9aa4b8'); s.addColorStop(.45, '#4a4d57'); s.addColorStop(.55, '#232228'); s.addColorStop(1, '#3a3128'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    g.filter = 'blur(3px)'; for (const [x, y, ww, hh, c] of [[20, 26, 50, 9, '#fff1d6'], [120, 14, 30, 14, '#cfe0ff'], [200, 34, 40, 6, '#ffffff'], [70, 74, 26, 4, '#6a5a44']]) { g.fillStyle = c; g.fillRect(x, y, ww, hh); }
  });
  env.mapping = T.EquirectangularReflectionMapping;

  const TONE = { dark: 0x1a1d24, mid: 0x3d424c, pale: 0xd8d4cb, wood: 0x4b3424, black: 0x07080a, brass: 0xb9934a, red: 0x8c2f22, glow: 0xfff1d6 };
  const teamHex = team => team === undefined || team === null ? TONE.pale : ctx.TEAM[team].color;
  // One paint for everything that isn't a scan: colour per vertex, and a per-vertex glow for the lit strip and dots.
  const paintPatch = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow;varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vGlow*1.6;\ndiffuseColor.rgb*=1.-vGlow;');
  };
  const paint = (rough, metal, envK) => { const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, envMap: env, envMapIntensity: envK }); m.onBeforeCompile = paintPatch; m.customProgramCacheKey = () => 'bl-paint'; return m; };
  const heldPaint = paint(.42, .45, .9), worldPaint = paint(.5, .3, .75);
  // On the floor the same paint with a warm rim and a little lift, so a dark gun stands out on a dark floor across the hall.
  const floorPaint = paint(.45, .3, 1);
  floorPaint.onBeforeCompile = sh => { paintPatch(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\ntotalEmissiveRadiance+=vec3(.95,.82,.6)*(.07+.5*pow(1.-abs(dot(normal,geometryViewDir)),2.));'); };
  floorPaint.customProgramCacheKey = () => 'bl-floor';

  // ---------------- the modelled guns' finish: one material, the surface chosen per vertex (see gunsmith.js TONES)
  const smith = createGunsmith(T, U);
  const noiseTex = (() => {   // r: fine grain, g: streaks along u, b: soft blotches
    const N = 128, d = new Uint8Array(N * N * 4); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const low = Array.from({ length: 64 }, rnd), sm = t => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) { let run = rnd(); for (let x = 0; x < N; x++) {
      const i = (y * N + x) * 4, fx = x / 16, fy = y / 16, x0 = fx | 0, y0 = fy | 0, tx = sm(fx - x0), ty = sm(fy - y0), at = (a, b) => low[(b & 7) * 8 + (a & 7)];
      if (rnd() < .06) run = rnd();
      d[i] = rnd() * 255; d[i + 1] = (run * .8 + rnd() * .2) * 255; d[i + 2] = ((at(x0, y0) * (1 - tx) + at(x0 + 1, y0) * tx) * (1 - ty) + (at(x0, y0 + 1) * (1 - tx) + at(x0 + 1, y0 + 1) * tx) * ty) * 255; d[i + 3] = 255; } }
    const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();
  // A studio in real light values (row 0 is the floor): dim room, bright strips, so dark steel glints on its edges.
  const studio = (() => {
    const w = 64, h = 32, d = new Uint16Array(w * h * 4), hf = T.DataUtils.toHalfFloat, bars = [[0, 13, 14, 5, [.4, .42, .5]], [30, 12, 12, 5, [.5, .44, .36]], [8, 22, 12, 3, [4.5, 3.7, 2.6]], [34, 25, 8, 4, [2.4, 2.8, 3.8]], [50, 19, 9, 2, [3.4, 3.4, 3.4]], [22, 17, 4, 2, [1.6, 1.3, .9]], [58, 27, 5, 3, [4, 3.4, 2.6]]];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = y / (h - 1), up = Math.max(0, v - .5) * 2, dn = Math.max(0, .5 - v) * 2; let c = [.05 + .08 * up - .03 * dn, .052 + .088 * up - .03 * dn, .06 + .11 * up - .035 * dn];
      for (const [bx, by, bw, bh, col] of bars) { const k = Math.max(0, 1 - Math.max(Math.abs(x - bx - bw / 2) / (bw / 2 + 1), Math.abs(y - by - bh / 2) / (bh / 2 + 1))); if (k > 0) c = c.map((q, i) => q + col[i] * Math.min(1, k * 2.5)); }
      const i = (y * w + x) * 4; d[i] = hf(c[0]); d[i + 1] = hf(c[1]); d[i + 2] = hf(c[2]); d[i + 3] = hf(1); }
    const t = new T.DataTexture(d, w, h, T.RGBAFormat, T.HalfFloatType); t.mapping = T.EquirectangularReflectionMapping; t.magFilter = t.minFilter = T.LinearFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true; return t;
  })();
  // The shot's own light on gun and gloves (view space; w is its strength), and the owner's team colour.
  const flashU = { value: new T.Vector4(0, 0, -1, 0) }, flashCol = { value: new T.Color(1, .7, .36) }, teamU = { value: new T.Color(TONE.pale) };
  const FLASH_FRAG = `{vec3 fL=blFlash.xyz+vViewPosition;float fD=dot(fL,fL);fL*=inversesqrt(fD+1e-6);float fA=blFlash.w/(1.+fD*26.);vec3 fH=normalize(fL+normalize(vViewPosition));
    totalEmissiveRadiance+=blFlashCol*fA*(diffuseColor.rgb*(1.-metalnessFactor)*max(dot(normal,fL),0.)*1.6+mix(vec3(.04),diffuseColor.rgb,metalnessFactor)*pow(max(dot(normal,fH),0.),26.)*5.);}`;
  function smithMat(mode) {
    const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .5, envMap: studio, envMapIntensity: mode === 'held' ? 1 : .55 });
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { blNoise: { value: noiseTex }, blTeam: teamU, blFlash: flashU, blFlashCol: flashCol });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow,fin,wear;varying float vGlow,vFin,vWear;varying vec3 vObj,vObjN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow;vFin=fin;vWear=wear;vObj=position;vObjN=normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
        varying float vGlow,vFin,vWear;varying vec3 vObj,vObjN;uniform sampler2D blNoise;uniform vec3 blTeam,blFlashCol;uniform vec4 blFlash;float blRough,blMetal,blH;
        vec3 blTri(float k){vec3 a=pow(abs(normalize(vObjN)),vec3(4.));a/=a.x+a.y+a.z;vec3 p=vObj*k;return texture2D(blNoise,p.zy).rgb*a.x+texture2D(blNoise,p.xz).rgb*a.y+texture2D(blNoise,p.xy).rgb*a.z;}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        {vec3 n1=blTri(9.),n2=blTri(46.);float fin=floor(vFin+.5),grain=n2.r,blot=n1.b,streak=n1.g;vec3 c=diffuseColor.rgb;
         float w=vWear*smoothstep(.34,.62,blot*.62+grain*.3+n1.r*.2);blH=0.;
         if(fin<.5){blRough=.3+.1*blot+.05*streak;blMetal=1.;c*=.85+.3*blot;c=mix(c,vec3(.5,.51,.54),w*.8);blRough=mix(blRough,.3,w);blH=grain*.00002;}
         else if(fin<1.5){blRough=.58+.1*grain;blMetal=.8;c*=.88+.24*grain;c=mix(c,vec3(.4,.41,.43),w*.65);blRough=mix(blRough,.36,w);blH=grain*.00003;}
         else if(fin<2.5||fin>7.5){if(fin>7.5)c=blTeam;blRough=.6+.18*grain-.22*w;blMetal=0.;c*=.84+.24*blot;c=mix(c,c*1.2+.02,w*.5);blH=grain*.00006;}
         else if(fin<3.5){vec3 g=texture2D(blNoise,vec2(vObj.z*1.3+blot*.04,(vObj.y+vObj.x*.7)*24.)).rgb;float gr=g.g*.75+g.r*.25;c*=.62+.7*gr;c=mix(c,c*1.5+.03,w*.5);blRough=.36+.3*gr;blMetal=0.;blH=gr*.00012;}
         else if(fin<4.5){blRough=.5;blMetal=0.;}
         else if(fin<5.5){blRough=.26+.16*blot;blMetal=1.;}
         else if(fin<6.5){blRough=.95;blMetal=0.;c=vec3(.004);}
         else{blRough=.05;blMetal=1.;c=vec3(.1,.16,.24);}
         diffuseColor.rgb=c;}`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=blRough;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=blMetal;')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {vec3 dpx=dFdx(vViewPosition),dpy=dFdy(vViewPosition);float hx=dFdx(blH),hy=dFdy(blH);vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1);
         if(abs(det)>1e-12)normal=normalize(abs(det)*normal-sign(det)*(hx*r1+hy*r2));}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor.rgb*vGlow*2.2;\ndiffuseColor.rgb*=1.-vGlow;')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + (mode === 'held' ? FLASH_FRAG : mode === 'floor' ? 'totalEmissiveRadiance+=vec3(.95,.82,.6)*(.06+.45*pow(1.-abs(dot(normal,geometryViewDir)),2.));' : ''));
    };
    m.customProgramCacheKey = () => 'bl-smith-' + mode; return m;
  }
  const smithHeld = smithMat('held'), wPaint = SCAN ? worldPaint : smithMat('world'), fPaint = SCAN ? floorPaint : smithMat('floor');
  const have = kind => !SCAN || !FILES[kind] || scans.has(kind);

  // A scan re-finished: only its light and shade are kept (and its normal map); dark parts go to blued metal with bright
  // worn edges, pale furniture to bone. The same program for all.
  const skins = new Map();
  function skin(src, pale) {
    const key = src.uuid + (pale ? 'p' : 'd'); let m = skins.get(key); if (m) return m;
    m = new T.MeshStandardMaterial({ map: src.map || null, normalMap: src.normalMap || null, roughness: pale ? .55 : .4, metalness: pale ? .15 : .55, envMap: env, envMapIntensity: pale ? .45 : .85 });
    if (src.normalScale) m.normalScale.copy(src.normalScale);
    if (!REFINISH) {   // the model as its maker textured it: its own colour, roughness and metal maps under the game's reflections
      m.color.copy(src.color || m.color); m.roughness = src.roughness ?? .5; m.metalness = src.metalness ?? .5; m.roughnessMap = src.roughnessMap || null; m.metalnessMap = src.metalnessMap || null;
      m.aoMap = src.aoMap || null; m.envMapIntensity = .7;
      // The gun in hand is never a black shape: the shot lights it, a soft fill from behind the eye keeps the back of a
      // dark gun readable when it is aimed in a dim place, and edges turned away from the eye catch a little light.
      m.onBeforeCompile = sh => {
        sh.uniforms.blFlash = flashU; sh.uniforms.blFlashCol = flashCol;
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 blFlashCol;uniform vec4 blFlash;')
          .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + FLASH_FRAG + `
          {float nv=abs(dot(normal,normalize(vViewPosition)));vec3 base=(mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.333))),.25)+.012)*(1.-.65*metalnessFactor);
           totalEmissiveRadiance+=base*(.05+.15*nv*nv)+mix(vec3(.021,.016,.012),vec3(.046,.061,.087),smoothstep(-.55,.65,normal.y))*pow(1.-nv,3.);}`);
      };
      m.customProgramCacheKey = () => 'bl-own'; skins.set(key, m); return m;
    }
    const lo = new T.Color(pale ? 0x8f8a7f : 0x101218), hi = new T.Color(pale ? 0xe4e0d6 : 0x3a3f4a), edge = new T.Color(pale ? 0xf2eee4 : 0x8b8f99);
    m.onBeforeCompile = sh => {
      sh.uniforms.blLo = { value: lo }; sh.uniforms.blHi = { value: hi }; sh.uniforms.blEdge = { value: edge };
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 blLo,blHi,blEdge;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(mix(blLo,blHi,smoothstep(0.,.22,l)),blEdge,smoothstep(.32,.7,l));}');
    };
    m.customProgramCacheKey = () => 'bl-skin';
    skins.set(key, m); return m;
  }

  // ------------------------------------------------------------ shapes
  // A painted solid: kind 'box' [w,h,d] | 'cyl' [r0,r1,len,sides] (along z) | 'ring' [r,tube] | 'ball' [r].
  const color = new T.Color();
  function solid(kind, size, pos, tone, rot) {
    let g;
    if (kind === 'box') g = new T.BoxGeometry(size[0], size[1], size[2]);
    else if (kind === 'cyl') { g = new T.CylinderGeometry(size[0], size[1], size[2], size[3] || 10); g.rotateX(PI / 2); }
    else if (kind === 'ring') g = new T.TorusGeometry(size[0], size[1], 5, 14);
    else g = new T.SphereGeometry(size[0], 8, 6);
    if (rot) { g.rotateX(rot[0]); g.rotateY(rot[1]); g.rotateZ(rot[2]); }
    g.translate(pos[0], pos[1], pos[2]); const flat = g.toNonIndexed(); flat.deleteAttribute('uv'); g.dispose();
    return tint(flat, tone);
  }
  function tint(g, tone, team) {
    const n = g.attributes.position.count, c = new Float32Array(n * 3), glow = new Float32Array(n);
    color.setHex(tone === 'team' ? teamHex(team) : TONE[tone]);
    for (let i = 0; i < n; i++) { c[i * 3] = color.r; c[i * 3 + 1] = color.g; c[i * 3 + 2] = color.b; glow[i] = tone === 'glow' ? 1 : 0; }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('glow', new T.BufferAttribute(glow, 1)); g.userData.tone = tone; return g;
  }
  // ------------------------------------------------------------ attachments
  // What a gun carries (rules.js `w.att`) as modelled parts: rounded housings pushed out of outlines, tubes turned on the
  // barrel's line, glass with a lit dot. Each is built once about its own mounting point (the rail under a sight, the
  // muzzle's face, the underside) and hung on the gun by `fit`, which measures the gun's own model for where they go.
  const inked = (g, hex, glow = 0) => { const flat = g.index ? g.toNonIndexed() : g; if (flat !== g) g.dispose(); flat.deleteAttribute('uv'); return tintHex(flat, hex, glow); };
  function tintHex(g, hex, glow) {
    const n = g.attributes.position.count, c = new Float32Array(n * 3), gl = new Float32Array(n); color.setHex(hex);
    for (let i = 0; i < n; i++) { c[i * 3] = color.r; c[i * 3 + 1] = color.g; c[i * 3 + 2] = color.b; gl[i] = glow; }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('glow', new T.BufferAttribute(gl, 1)); return g;
  }
  const INK = { body: 0x23262c, edge: 0x34383f, black: 0x08090b, knob: 0x2b2e35, dot: 0xff3a22, green: 0x5dff6a, lens: 0x0a1218 };
  const round = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; r = Math.min(r, x, y); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
  // A block w wide, h tall, d deep with rounded corners and a small bevel, standing on y = 0, centred on x and z.
  function block(w, h, d, r = .003, bev = .0009, hex = INK.body) {
    const g = new T.ExtrudeGeometry(round(w - bev * 2, d - bev * 2, r), { depth: h - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 5 });
    g.rotateX(-PI / 2); g.translate(0, bev, 0); return inked(g, hex);
  }
  // A window frame facing the eye: outer w x h, wall t thick, d deep, its foot on y = 0.
  function hoodOf(w, h, t, d, r, hex = INK.body) {
    const s = round(w, h, r); s.holes.push(round(w - t * 2, h - t * 2, Math.max(.0005, r - t)));
    const g = new T.ExtrudeGeometry(s, { depth: d - .0012, bevelEnabled: true, bevelThickness: .0006, bevelSize: .0006, bevelSegments: 1, curveSegments: 6 });
    g.translate(0, h / 2, -d / 2 + .0006); return inked(g, hex);
  }
  // A shape turned about the barrel's line: [radius, distance back from its front face] pairs, front first.
  function turned(profile, sides = 22, hex = INK.body) {
    const g = new T.LatheGeometry(profile.map(p => new T.Vector2(Math.max(.00001, p[0]), p[1])), sides); g.rotateX(PI / 2);
    const flat = g.toNonIndexed(); g.dispose(); flat.computeVertexNormals();
    // Faces must look outwards whichever way the profile ran: test one against the way out from the line.
    const P = flat.attributes.position, N = flat.attributes.normal; let out = 0;
    for (let i = 0; i < P.count; i += 3) out += N.getX(i) * P.getX(i) + N.getY(i) * P.getY(i);
    if (out < 0) { const a = P.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } flat.computeVertexNormals(); }
    return inked(flat, hex);
  }
  const disc = (r, z, hex, glow = 0, y = 0) => { const g = new T.CircleGeometry(r, 16); g.translate(0, y, z); return inked(g, hex, glow); };
  const glassMat = new T.MeshBasicMaterial({ color: 0x9fd4ff, transparent: true, opacity: .1, depthWrite: false, side: T.DoubleSide });
  const join = list => { const m = U.mergeGeometries(list); for (const g of list) g.dispose(); return m; };
  // Sights: built with the window's centre `h` above the foot. { geo, glass, h, len }
  const OPTICS = {
    reflex: s => {   // a small open sight: a low base, one rounded hood, the emitter behind it
      const h = .0185 * s, list = [block(.024 * s, .007 * s, .04 * s, .003 * s)];
      const hood = hoodOf(.027 * s, .023 * s, .0022 * s, .011 * s, .006 * s); hood.translate(0, .0065 * s, -.012 * s); list.push(hood);
      const em = block(.016 * s, .006 * s, .012 * s, .002 * s, .0006, INK.edge); em.translate(0, .0068 * s, .012 * s); list.push(em);
      for (const x of [-1, 1]) { const sc = turned([[.0001, 0], [.0022 * s, 0], [.0022 * s, .0012], [.0001, .0012]], 8, INK.black); sc.rotateY(x * PI / 2); sc.translate(x * .0122 * s, .0035 * s, .004 * s); list.push(sc); }
      // Raised protective ears and a brass witness line, merged with the housing.
      for (const sign of [-1,1]) {
        const ear=block(.0028*s,.016*s,.015*s,.0009*s,.00035,INK.edge);
        ear.translate(sign*.013*s,.002*s,-.011*s); list.push(ear);
        const mark=block(.003*s,.0009,.0015,.0003,.00016,0xe4b973);
        mark.translate(sign*.005*s,.0128*s,.016*s);list.push(mark);
      }
      list.push(disc(.00075, -.012 * s, INK.dot, 1, h));
      const glass = new T.PlaneGeometry(.0226 * s, .0186 * s); glass.translate(0, h, -.012 * s);
      return { geo: join(list), glass, h, len: .04 * s };
    },
    holo: s => {   // a boxed window sight: a tall housing with a hooded window, guards either side, a ring and dot
      const h = .03 * s, list = [block(.032 * s, .014 * s, .062 * s, .003 * s)];
      const hood = hoodOf(.036 * s, .03 * s, .0026 * s, .026 * s, .0035 * s); hood.translate(0, .0135 * s, -.014 * s); list.push(hood);
      const roof = block(.04 * s, .003 * s, .034 * s, .0015 * s, .0006, INK.edge); roof.translate(0, .0425 * s, -.014 * s); list.push(roof);
      const batt = turned([[.0001, 0], [.0075 * s, 0], [.0082 * s, .001], [.0082 * s, .03 * s], [.0075 * s, .031 * s], [.0001, .031 * s]], 12, INK.knob); batt.rotateY(PI / 2); batt.translate(-.0155 * s, .008 * s, .022 * s); list.push(batt);
      for (const z of [-.02, .016]) { const lug = block(.036 * s, .006 * s, .008 * s, .0015, .0006, INK.edge); lug.translate(0, -.001 * s, z * s); list.push(lug); }
      const ring = new T.TorusGeometry(.0042 * s, .00028, 4, 28); ring.translate(0, h, -.014 * s); list.push(inked(ring, INK.dot, 1));
      list.push(disc(.0006, -.0139 * s, INK.dot, 1, h));
      for (const a of [0, 1, 2, 3]) { const t = new T.PlaneGeometry(.0005, .0022 * s); t.translate(0, .0055 * s, 0); t.rotateZ(a * PI / 2); t.translate(0, h, -.014 * s); list.push(inked(t, INK.dot, 1)); }
      const glass = new T.PlaneGeometry(.0306 * s, .0246 * s); glass.translate(0, h, -.014 * s);
      return { geo: join(list), glass, h, len: .062 * s };
    },
    prism: s => {   // a short tube on a clamp: bells at both ends, two capped turrets, a dot in the middle
      const r = .0172 * s, h = .013 * s + r, L = .082 * s, list = [block(.022 * s, .012 * s, .046 * s, .003 * s)];
      const ri = r - .0022 * s, tube = turned([[ri, 0], [r + .0018 * s, 0], [r + .0018 * s, .012 * s], [r, .016 * s], [r, L - .016 * s], [r + .0012 * s, L - .012 * s], [r + .0012 * s, L], [ri, L], [ri, 0]], 26);
      tube.translate(0, h, -L / 2); list.push(tube);
      const clamp = hoodOf(.041 * s, .041 * s, .0035 * s, .016 * s, .0195 * s, INK.edge); clamp.translate(0, h - .0205 * s, 0); list.push(clamp);
      for (const [ax, sg] of [['y', 1], ['x', 1]]) { const k = turned([[.0001, 0], [.0062 * s, 0], [.0068 * s, .001], [.0068 * s, .008 * s], [.0001, .008 * s]], 12, INK.knob); if (ax === 'y') { k.rotateX(PI / 2); k.translate(0, h + r + .008 * s, -.004 * s); } else { k.rotateY(-PI / 2); k.translate(sg * (r + .008 * s), h, -.004 * s); } list.push(k); }
      list.push(disc(.0007, 0, INK.dot, 1, h));
      const glass = U.mergeGeometries([new T.CircleGeometry(ri, 20).translate(0, h, -L / 2 + .004), new T.CircleGeometry(ri, 20).translate(0, h, L / 2 - .004)]);
      return { geo: join(list), glass, h, len: L };
    },
  };
  // Muzzle pieces: the front face at z = 0, running back along +z over the barrel's end. { geo, len, over }
  const MUZZLES = {
    suppressor: s => {
      const r = .0172 * s, L = (s < .9 ? .125 : .168), list = [];
      const p = [[.0042, .002], [.0042, 0], [r - .0018, 0], [r, .0018]]; for (const z of [.022, .03, .038]) p.push([r, z - .0012], [r - .0009, z], [r, z + .0012]);
      p.push([r, L - .03], [r - .0012, L - .028], [r - .0012, L - .004], [r - .004, L], [.0075, L]);
      // Machined bands catch the key light independently of the barrel.
      for(const z of [L-.024,L-.018,L-.012]) list.push(turned([[r-.0014,z],[r+.0002,z+.0007],[r+.0002,z+.002],[r-.0014,z+.0027]],24,INK.edge));
      list.push(turned(p, 24)); list.push(disc(.0042, -.0015, INK.black).rotateY(PI));
      return { geo: join(list), len: L, over: .03 };
    },
    brake: s => {
      const r = .0128 * s, L = .05 * s, list = [turned([[.0045, .002], [.0045, 0], [r - .0015, 0], [r, .0015], [r, L - .01], [r - .003, L - .006], [r - .003, L], [.006, L]], 16, INK.edge)];
      for (const z of [.01, .022, .034]) for (const x of [-1, 1]) { const port = block(.004, .009 * s, .007 * s, .0012, .0004, INK.black); port.translate(x * (r - .0012), -.0045 * s, z * s); list.push(port); }
      for (const z of [.012, .026]) { const port = block(.008 * s, .003, .006 * s, .0012, .0004, INK.black); port.translate(0, r - .0022, z * s); list.push(port); }
      list.push(disc(.0045, -.0015, INK.black).rotateY(PI));
      return { geo: join(list), len: L, over: .014 };
    },
  };
  // Under the barrel: hung from y = 0 (the underside), z = 0 at its middle.
  const UNDERS = {
    grip: s => {   // an angled hand stop: a rail clamp and a raked, ribbed foot
      const side = new T.Shape(); for (const [i, q] of [[0, 0], [.078, 0], [.074, -.007], [.05, -.012], [.03, -.03], [.014, -.036], [.004, -.03], [0, -.012]].entries()) i ? side.lineTo(q[0] * s, q[1] * s) : side.moveTo(q[0] * s, q[1] * s);
      const g = new T.ExtrudeGeometry(side, { depth: .02 * s, bevelEnabled: true, bevelThickness: .0016, bevelSize: .0016, bevelSegments: 2 }); g.translate(-.039 * s, 0, -.01 * s); g.rotateY(PI / 2);
      const list = [inked(g, INK.body)];
      for (let i = 0; i < 4; i++) { const rib = block(.0245 * s, .0014, .0035 * s, .0006, .0003, INK.edge); rib.rotateX(-.62); rib.translate(0, (-.016 - i * .0042) * s, (.004 + i * .0058) * s); list.push(rib); }
      return { geo: join(list), drop: .036 * s };
    },
    laser: s => {   // a small boxed unit with a lens and a switch
      const list = [block(.018 * s, .017 * s, .046 * s, .003 * s).translate(0, -.0185 * s, 0), block(.02 * s, .004 * s, .03 * s, .0012, .0005, INK.edge).translate(0, -.0035 * s, 0)];
      const lens = turned([[.0001, .002], [.0048 * s, .002], [.0048 * s, 0], [.0062 * s, 0], [.0062 * s, .006], [.0001, .006]], 14, INK.knob); lens.translate(0, -.0105 * s, -.026 * s); list.push(lens);
      list.push(disc(.0026 * s, .0262 * s, INK.dot, 1, -.0105 * s).rotateY(PI));
      const sw = block(.008 * s, .003, .01 * s, .001, .0004, INK.knob); sw.translate(0, -.0215 * s, .014 * s); list.push(sw);
      return { geo: join(list), drop: .02 * s };
    },
  };
  const attCache = new Map();
  const part = (table, name, s) => { const key = name + ':' + s; let a = attCache.get(key); if (!a) { a = table[name](s); attCache.set(key, a); } return a; };
  // Where the old box sights stood on four of the guns: the same line of sight, now a modelled sight that is always there.
  const OWN_SIGHT = { lancer: { kind: 'reflex', y: .188, z: -.06 }, hornet: { kind: 'reflex', y: .178, z: -.06 }, vesper: { kind: 'reflex', y: .208, z: -.09 }, sentry: { kind: 'prism', y: .162, z: .01 } };
  // The gun's own shape, read off its model: the highest and lowest point near the middle plane over a stretch of z.
  function span(kind, z0, z1, half = .012, names = ['body', 'mov']) {
    const scan = scans.get(kind); if (!scan) return null; let top = -9, bot = 9, wide = 0;
    for (const n of names) for (const p of scan.parts[n] || []) { const a = p.geo.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const z = a[i + 2]; if (z < z0 || z > z1) continue; const x = Math.abs(a[i]); if (x > wide) wide = x; if (x > half) continue; const y = a[i + 1]; if (y > top) top = y; if (y < bot) bot = y; } }
    return top > -9 ? { top, bot, wide } : null;
  }
  ctx.gunSpan = span;   // debug: a gun's top, bottom and width between two stations along the barrel
  // Fit a held gun with what `att` names. Sets g.view (the sight line and muzzle with these parts on) and g.loud etc.
  function fit(g, att) {
    att |= 0; g.fitKey = att; const kind = g.kind, v = VIEW[kind], a = attOf(att), own = OWN_SIGHT[kind], pistol = !!v.pistol, s = pistol ? .82 : 1;
    for (const h of g.fits || []) h.parent?.remove(h); g.fits = []; g.view = null;
    if (!SCAN || !scans.get(kind)) return;
    const hang = (host, geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); host.add(m); g.fits.push(m); return m; };
    let sight = v.sight, muzzleZ = v.muzzle[2];
    const optic = a.optic || (own && own.kind);
    if (optic) {
      const o = part(OPTICS, optic, optic === 'reflex' ? (pistol ? .72 : 1) : 1), z = own ? own.z : pistol ? v.sightZ + .075 : v.sightZ - .035;
      const host = pistol && baseOf(kind) !== 'maul' && scans.get(kind).parts.mov?.length ? g.mov : g.body;
      const here = span(kind, z - o.len / 2, z + o.len / 2), rail = here ? here.top : v.sight - o.h;
      // On a gun that had its own box sight the dot stays on that line; elsewhere it must clear the gun's own sights.
      const ahead = own && a.optic ? span(kind, v.muzzle[2], z - o.len * .6, .004) : null;
      // A pistol's dot sits straight on the slide, where its rear sight was (no riser).
      const line = own && !a.optic ? own.y : pistol ? rail + o.h + .0005 : Math.max(rail + o.h, own ? (ahead ? ahead.top + .004 : 0) : v.sight + .011), foot = line - o.h;
      if (foot - rail > .0015) hang(host, part({ riser: () => ({ geo: block(.02, 1, Math.min(.05, o.len * .8), .002, .0006, INK.edge) }) }, 'riser', 1).geo, heldPaint, 0, rail - .0008, z).scale.y = foot - rail + .0016;
      hang(host, o.geo, heldPaint, 0, foot, z); hang(host, o.glass, glassMat, 0, foot, z).renderOrder = 2;
      sight = line;
    }
    // A shotgun with no sight fitted has a brass bead at the muzzle, so the aimed view has a mark to put on the target.
    if (!optic && baseOf(kind) === 'breach' && kind !== 'breach') { const at = span(kind, v.muzzle[2] + .004, v.muzzle[2] + .05, .006, ['body']);
      if (at) hang(g.body, part({ bead: () => ({ geo: block(.0052, .0052, .0052, .0022, .0006, 0xc9a14a) }) }, 'bead', 1).geo, heldPaint, 0, at.top - .0008, v.muzzle[2] + .018); }
    if (a.muzzle && !ctx.WEAPONS[kind]?.hushed) { const m = part(MUZZLES, a.muzzle, pistol ? .82 : 1); muzzleZ = v.muzzle[2] + m.over - m.len; hang(g.body, m.geo, heldPaint, 0, v.muzzle[1], muzzleZ); }
    if (a.under) {
      const u = part(UNDERS, a.under, s), lz = HOLD[kind].left?.pos?.[2], z = pistol ? v.muzzle[2] * .5 : Math.max(v.muzzle[2] + .09, (lz ?? v.muzzle[2] * .5) - .085), here = span(kind, z - .02, z + .02, .012, ['body']);
      if (here) hang(g.body, u.geo, heldPaint, 0, here.bot + .001, z);
    }
    if (a.mag) {
      const scan = scans.get(kind); let lo = 9, hi = -9; for (const p of scan.parts.mag || []) { const q = p.geo.attributes.position.array; for (let i = 1; i < q.length; i += 3) { if (q[i] < lo) lo = q[i]; if (q[i] > hi) hi = q[i]; } }
      if (hi > lo && baseOf(kind) !== 'maul') {
        let x0 = 9, x1 = -9, z0 = 9, z1 = -9; const cut = lo + (hi - lo) * .14;
        for (const p of scan.parts.mag) { const q = p.geo.attributes.position.array; for (let i = 0; i < q.length; i += 3) if (q[i + 1] <= cut) { x0 = Math.min(x0, q[i]); x1 = Math.max(x1, q[i]); z0 = Math.min(z0, q[i + 2]); z1 = Math.max(z1, q[i + 2]); } }
        const tall = Math.max(.018, (hi - lo) * .34), m = hang(g.mag, part({ ext: () => ({ geo: block(1, 1, 1, .12, .03, INK.body) }) }, 'ext', 1).geo, heldPaint, (x0 + x1) / 2, lo - tall + .004, (z0 + z1) / 2);
        m.scale.set((x1 - x0) * 1.12 + .002, tall, (z1 - z0) * 1.08 + .002);
      }
    }
    if (sight !== v.sight || muzzleZ !== v.muzzle[2]) g.view = { ...v, sight, muzzle: [v.muzzle[0], v.muzzle[1], muzzleZ] };
  }
  // The original pieces, per gun and moving part, in weapon space.
  function addons(kind, team, held = false) {
    const body = [], mov = [], mag = [], cyl = [], lev = [], brk = [];
    const b = (list, shape, size, pos, tone, rot) => {
      // On the real models the added pieces are plain gunmetal: no pale shrouds, team tabs or lit strips (a sight's dot stays lit).
      // On the real models nothing stylised is added: no pale shrouds, plates, team tabs or lit strips (a sight's dot stays lit).
      if (!REFINISH && (tone === 'team' || tone === 'pale' || (tone === 'glow' && Math.max(size[0], size[1] || 0, size[2] || 0) > .01))) return;
      const g = solid(shape, size, pos, tone === 'team' ? 'pale' : tone, rot); if (tone === 'team') tint(g, 'team', team); list.push(g); };
    const old = REFINISH;   // box-built optics and muzzle blocks belong to the pale re-finish only; the real models take modelled attachments (fit, below)
    const strip = (x, y, z, len, h = .0045) => { for (const s of [-1, 1]) b(body, 'box', [.0016, h, len], [s * x, y, z], 'glow'); };
    const tab = (x, y, z, d = .03) => { for (const s of [-1, 1]) b(body, 'box', [.003, .016, d], [s * x, y, z], 'team'); };
    if (kind === 'warden') {
      // A squared compensator, a notch-and-post sight and a keel under the frame.
      if (old) { b(body, 'box', [.034, .04, .028], [0, .067, -.19], 'mid'); b(body, 'box', [.036, .012, .01], [0, .055, -.206], 'pale'); b(body, 'cyl', [.0065, .0065, .004, 10], [0, .07, -.205], 'black'); }
      b(body, 'box', [.02, .012, .07], [0, .034, -.125], 'pale'); strip(.0185, .046, -.115, .075); tab(.0175, .045, .02, .022);
      b(mov, 'box', [.0035, .014, .006], [0, .093, -.155], 'dark'); b(mov, 'box', [.0016, .0016, .001], [0, .0985, -.1515], 'glow');
      for (const s of [-1, 1]) b(mov, 'box', [.005, .014, .008], [s * .0068, .093, .032], 'dark');
      // The service pistol scan already includes its grip. Seat the moving insert
      // inside it so the rear corner cannot protrude through the firing hand.
      if (old || !held) {
        b(mag, 'box', [.022, .085, .03], [0, -.004, .04], 'mid', [.22, 0, 0]); b(mag, 'box', [.028, .012, .042], [0, -.05, .051], 'pale', [.22, 0, 0]);
      } else {
        // The sleeve, base and rim are merged into one moving mesh at load.
        const insert = (part, y) => mag.push(part.translate(0, y, 0).rotateX(-.22).translate(0, -.006, .014));
        insert(block(.016, .077, .019, .003, .0007, 0x6a6c6e), -.038);
        insert(block(.019, .004, .023, .003, .0006, INK.black), -.041);
        insert(block(.017, .0018, .020, .0025, .0003, INK.knob), -.036);
        // Pressed ribs, a spine, witness holes with brass behind them, feed lips and the top round.
        const STEEL = 0x85888a, BRASS = 0xb9934a;
        for (const x of [-1, 1]) {
          for (const z of [-.0045, .0045]) insert(block(.0012, .058, .0022, .0005, .0003, STEEL).translate(x * .008, 0, z), -.028);
          insert(block(.0016, .005, .013, .0006, .0003, STEEL).translate(x * .0062, 0, -.001), .0385);
        }
        insert(block(.0045, .062, .0014, .0006, .0003, STEEL).translate(-.0042, 0, .0095), -.030);
        for (const y of [-.018, -.006, .006, .018]) {
          insert(disc(.0021, .0099, INK.black).translate(.003, 0, 0), y); insert(disc(.0014, .0101, BRASS).translate(.003, 0, 0), y);
          for (const x of [-1, 1]) { insert(disc(.0019, .0081, INK.black).rotateY(x * PI / 2), y); insert(disc(.0013, .0083, BRASS).rotateY(x * PI / 2), y); }
        }
        insert(turned([[.0001, -.0095], [.0022, -.0075], [.0042, -.003], [.0045, .001], [.0045, .0085], [.0001, .0085]], 14, BRASS), .0415);
      }
    } else if (kind === 'stinger') {
      // A slotted octagonal shroud over the barrel jacket, a ring sight and a pale drum face.
      if (old) { b(body, 'cyl', [.029, .029, .05, 8], [0, .133, -.505], 'pale'); b(body, 'cyl', [.026, .026, .03, 8], [0, .133, -.405], 'mid'); b(body, 'cyl', [.026, .026, .03, 8], [0, .133, -.3], 'mid');
      for (const a of [0, PI / 2, PI, -PI / 2]) b(body, 'box', [.007, .007, .2], [Math.sin(a) * .025, .133 + Math.cos(a) * .025, -.385], 'dark');
      b(body, 'cyl', [.009, .009, .004, 10], [0, .133, -.532], 'black'); }
      b(body, 'box', [.012, .022, .016], [0, .165, -.505], 'dark'); b(body, 'box', [.003, .016, .004], [0, .182, -.505], 'dark'); b(body, 'box', [.0016, .0016, .001], [0, .19, -.5025], 'glow');
      b(body, 'box', [.014, .022, .022], [0, .167, .03], 'dark'); b(body, 'ring', [.0095, .0024], [0, .19, .03], 'mid');
      strip(.0215, .128, -.02, .2); tab(.0215, .11, .03, .025);
      for (const s of [-1, 1]) b(mag, 'cyl', [.046, .046, .004, 16], [s * .069, .05, -.167], 'pale', [0, PI / 2, 0]);
    } else if (kind === 'lancer') {
      // A two-plate handguard, a squared muzzle device and an open reflex sight.
      if (old) { for (const s of [-1, 1]) { b(body, 'box', [.007, .046, .2], [s * .028, .092, -.33], 'pale'); b(body, 'box', [.008, .012, .2], [s * .026, .062, -.33], 'dark'); b(body, 'box', [.0016, .0045, .15], [s * .0325, .098, -.33], 'glow'); }
      b(body, 'box', [.05, .012, .2], [0, .06, -.33], 'mid'); b(body, 'box', [.03, .032, .05], [0, .093, -.615], 'mid'); b(body, 'box', [.032, .006, .02], [0, .112, -.62], 'pale'); b(body, 'cyl', [.007, .007, .004, 10], [0, .093, -.642], 'black');
      b(body, 'box', [.028, .014, .07], [0, .156, -.05], 'mid'); b(body, 'box', [.03, .006, .03], [0, .166, -.06], 'dark');
      for (const s of [-1, 1]) b(body, 'box', [.004, .034, .012], [s * .017, .186, -.06], 'dark'); b(body, 'box', [.038, .004, .012], [0, .205, -.06], 'dark');
      b(body, 'box', [.0022, .0022, .001], [0, .188, -.06], 'glow'); b(body, 'box', [.0008, .018, .001], [0, .176, -.06], 'dark'); }
      tab(.0165, .075, -.02, .035); b(mag, 'box', [.024, .014, .05], [0, -.104, -.162], 'pale', [-.2, 0, 0]);
    } else if (kind === 'breach') {
      // A heavy muzzle collar, a bead, and spare shells carried on the receiver.
      b(body, 'box', [.052, .066, .04], [0, .09, -.63], 'pale'); if (old) { b(body, 'box', [.056, .02, .012], [0, .066, -.652], 'dark'); b(body, 'cyl', [.011, .011, .004, 10], [0, .1, -.652], 'black'); }
      b(body, 'box', [.005, .02, .006], [0, .13, -.63], 'dark'); b(body, 'ball', [.0036], [0, .142, -.63], 'glow');
      for (const s of [-1, 1]) b(body, 'box', [.005, .013, .014], [s * .0072, .1365, 0], 'dark');
      b(body, 'box', [.005, .04, .1], [-.021, .085, -.03], 'mid');
      for (let i = 0; i < 4; i++) { b(body, 'cyl', [.0085, .0085, .042, 8], [-.03, .086, -.066 + i * .025], 'red', [PI / 2, 0, 0]); b(body, 'cyl', [.009, .009, .01, 8], [-.03, .061, -.066 + i * .025], 'brass', [PI / 2, 0, 0]); }
      strip(.0195, .118, -.02, .13); tab(.0235, .085, .06, .035);
      b(mov, 'box', [.052, .006, .12], [0, .043, -.3], 'dark'); for (const s of [-1, 1]) b(mov, 'box', [.0016, .0045, .1], [s * .0245, .07, -.3], 'glow');
    } else if (kind === 'halflight') {
      // A long faceted barrel shroud and brake, a big scope, a pale cheek rest, a box magazine and a bolt handle.
      const y = .19;
      b(body, 'cyl', [.021, .021, .2, 6], [0, .122, -.6], 'mid'); for (const z of [-.51, -.69]) b(body, 'cyl', [.025, .025, .016, 6], [0, .122, z], 'pale');
      b(body, 'box', [.042, .03, .07], [0, .125, -.905], 'mid'); for (const z of [-.89, -.918]) b(body, 'box', [.046, .012, .01], [0, .125, z], 'black');
      b(body, 'cyl', [.015, .015, .2, 12], [0, y, -.06], 'dark'); b(body, 'cyl', [.024, .015, .08, 12], [0, y, -.2], 'dark'); b(body, 'cyl', [.025, .025, .016, 12], [0, y, -.248], 'pale');
      b(body, 'cyl', [.016, .02, .05, 12], [0, y, .065], 'dark'); b(body, 'cyl', [.02, .02, .008, 12], [0, y, .093], 'mid'); b(body, 'cyl', [.015, .015, .002, 12], [0, y, .098], 'black');
      b(body, 'box', [.016, .016, .024], [0, y + .019, -.05], 'mid'); b(body, 'box', [.016, .016, .02], [.02, y, -.05], 'mid');
      for (const z of [-.12, .02]) b(body, 'box', [.018, .044, .018], [0, .156, z], 'mid');
      b(body, 'box', [.022, .008, .055], [0, .094, .15], 'dark', [-.1, 0, 0]);
      strip(.0158, y, -.06, .09, .0035); tab(.027, .07, .12, .05);
      b(mag, 'box', [.028, .07, .07], [0, .012, -.075], 'mid'); b(mag, 'box', [.032, .01, .074], [0, -.027, -.075], 'dark');
      b(mov, 'cyl', [.006, .006, .036, 8], [.018, .134, .03], 'mid', [0, PI / 2, -.4]); b(mov, 'ball', [.0095], [.036, .126, .03], 'pale');
    } else if (kind === 'hornet') {
      // A squared compensator, a small open reflex on the rail, a pale floor plate.
      if (old) { b(body, 'box', [.03, .032, .045], [0, .111, -.172], 'pale'); b(body, 'box', [.034, .008, .012], [0, .131, -.186], 'dark'); b(body, 'cyl', [.007, .007, .004, 10], [0, .111, -.196], 'black');
      for (const s of [-1, 1]) b(body, 'box', [.034, .004, .006], [0, .111 + s * .009, -.16], 'black');
      b(body, 'box', [.026, .01, .04], [0, .159, -.06], 'mid'); for (const s of [-1, 1]) b(body, 'box', [.004, .028, .01], [s * .013, .177, -.06], 'dark');
      b(body, 'box', [.03, .004, .01], [0, .192, -.06], 'dark'); b(body, 'box', [.0022, .0022, .001], [0, .178, -.06], 'glow'); }
      strip(.0225, .1, -.05, .12); tab(.0215, .05, -.005, .025);
      b(mag, 'box', [.03, .012, .042], [0, -.122, -.018], 'pale');
    } else if (kind === 'vesper') {
      // Pale handguard plates with the lit strip, a hooded reflex on the claw rail, a collar at the muzzle.
      for (const s of [-1, 1]) { b(body, 'box', [.006, .03, .15], [s * .032, .132, -.23], 'pale'); b(body, 'box', [.0016, .0045, .12], [s * .0355, .132, -.23], 'glow'); }
      if (old) { b(body, 'box', [.028, .012, .06], [0, .196, -.09], 'mid'); for (const s of [-1, 1]) b(body, 'box', [.004, .03, .04], [s * .016, .215, -.09], 'dark');
      b(body, 'box', [.036, .004, .04], [0, .232, -.09], 'dark'); b(body, 'box', [.0022, .0022, .001], [0, .208, -.09], 'glow'); }
      b(body, 'cyl', [.017, .017, .03, 8], [0, .13, -.35], 'pale'); tab(.022, .15, .07, .03);
      b(mag, 'box', [.026, .012, .036], [0, -.072, -.19], 'pale', [.5, 0, 0]);
    } else if (kind === 'quill') {
      // A weighted squared muzzle, a lit front post and a notch at the back, a magazine down the raked grip.
      if (old) { b(body, 'box', [.022, .026, .04], [0, .074, -.17], 'mid'); b(body, 'box', [.024, .006, .012], [0, .062, -.178], 'pale'); b(body, 'cyl', [.0055, .0055, .004, 10], [0, .074, -.191], 'black'); }
      b(body, 'box', [.004, .012, .008], [0, .092, -.165], 'dark'); b(body, 'box', [.0018, .0018, .001], [0, .098, -.161], 'glow');
      for (const s of [-1, 1]) b(mov, 'box', [.005, .012, .008], [s * .0062, .094, .002], 'dark');
      strip(.0135, .058, -.08, .07); tab(.016, .0, .035, .02);
      b(mag, 'box', [.019, .095, .026], [0, -.012, .028], 'mid', [-.55, 0, 0]); b(mag, 'box', [.024, .01, .036], [0, -.054, .053], 'pale', [-.55, 0, 0]);
    } else if (kind === 'maul') {
      // A heavy pale compensator, a vented top rib with a ramp post and a notched block, the lit strip down the barrel.
      if (old) { b(body, 'box', [.028, .032, .032], [0, .079, -.224], 'pale'); for (const s of [-1, 1]) b(body, 'box', [.03, .004, .007], [0, .092, -.224 + s * .008], 'black'); b(body, 'cyl', [.0075, .0075, .004, 10], [0, .075, -.241], 'black'); }
      b(body, 'box', [.012, .008, .19], [0, .1, -.115], 'mid'); b(body, 'box', [.004, .016, .02], [0, .108, -.205], 'dark'); b(body, 'box', [.0022, .0022, .001], [0, .114, -.2], 'glow');
      for (const s of [-1, 1]) b(body, 'box', [.005, .01, .012], [s * .0065, .099, -.012], 'dark');
      strip(.0135, .072, -.15, .13); tab(.0135, .07, -.13, .02);
      for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; b(mag, 'cyl', [.0058, .0058, .004, 8], [Math.sin(a) * .0165, .059 + Math.cos(a) * .0165, .0005], 'brass'); }
    } else if (kind === 'sentry') {
      // An open prism sight with a lit cross, a muzzle brake, a pale floor plate and a knob on the operating rod.
      if (old) { b(body, 'box', [.026, .016, .07], [0, .126, .01], 'mid');
      for (const s of [-1, 1]) b(body, 'box', [.003, .032, .06], [s * .0155, .162, .01], 'dark');
      b(body, 'box', [.034, .003, .06], [0, .1795, .01], 'dark'); b(body, 'box', [.034, .004, .06], [0, .1445, .01], 'dark');
      for (const z of [-.02, .04]) b(body, 'box', [.036, .005, .006], [0, .182, z], 'pale');
      b(body, 'box', [.0008, .026, .001], [0, .162, -.02], 'dark'); b(body, 'box', [.026, .0008, .001], [0, .162, -.02], 'dark'); b(body, 'box', [.0022, .0022, .001], [0, .162, -.0195], 'glow');
      b(body, 'box', [.03, .028, .05], [0, .1, -.64], 'mid'); for (const z of [-.63, -.65]) b(body, 'box', [.034, .006, .008], [0, .1, z], 'black'); b(body, 'cyl', [.0075, .0075, .004, 10], [0, .1, -.666], 'black'); }
      strip(.025, .07, -.2, .2); tab(.026, .03, .13, .03);
      b(mag, 'box', [.03, .01, .07], [0, -.056, .01], 'pale'); b(mov, 'box', [.01, .012, .016], [.03, .1, -.06], 'pale');
    } else if (kind === 'drifter') {
      // A ghost ring on the receiver rail, a tall lit post on a pale band at the muzzle, a pale lever tip.
      b(body, 'box', [.006, .02, .008], [0, .142, -.1], 'dark'); b(body, 'ring', [.0085, .0022], [0, .158, -.1], 'dark');
      b(body, 'cyl', [.012, .012, .02, 8], [0, .116, -.61], 'pale'); b(body, 'box', [.003, .036, .006], [0, .14, -.61], 'dark'); b(body, 'box', [.0022, .0022, .001], [0, .158, -.607], 'glow');
      strip(.0195, .09, -.2, .2); tab(.02, .03, .2, .04);
      b(lev, 'box', [.012, .006, .05], [0, -.016, .06], 'pale');
    } else if (kind === 'cleaver') {
      // Two bores in a pale collar, a lit bead, a notch on the standing breech, spare shells on the stock.
      b(brk, 'box', [.05, .03, .016], [0, .12, -.244], 'pale'); for (const s of [-1, 1]) b(brk, 'cyl', [.0088, .0088, .004, 10], [s * .0118, .12, -.254], 'black');
      b(brk, 'ball', [.0035], [0, .139, -.236], 'glow');
      for (const s of [-1, 1]) b(brk, 'box', [.005, .008, .01], [s * .0065, .136, .012], 'dark');
      strip(.0245, .085, .0, .08); tab(.0242, .09, .0, .02);
      for (let i = 0; i < 3; i++) { b(body, 'cyl', [.0085, .0085, .042, 8], [.027, .055, .12 + i * .022], 'red', [PI / 2, 0, 0]); b(body, 'cyl', [.009, .009, .01, 8], [.027, .03, .12 + i * .022], 'brass', [PI / 2, 0, 0]); }
    }
    return { body, mov, mag, cyl, lev, brk };
  }

  // ------------------------------------------------------------ loading the scans
  // Every mesh of a model in weapon space, sorted into the body, the moving part and the magazine.
  function plain(mesh) {
    const src = mesh.geometry, g = new T.BufferGeometry(), n = src.attributes.position.count;
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
      const a = src.attributes[name], out = new Float32Array(n * size);
      if (a) for (let i = 0; i < n; i++) { out[i * size] = a.getX(i); out[i * size + 1] = a.getY(i); if (size > 2) out[i * size + 2] = a.getZ(i); }
      g.setAttribute(name, new T.BufferAttribute(out, size));
    }
    if (src.index) g.setIndex(Array.from(src.index.array));
    const flat = src.index ? g.toNonIndexed() : g; flat.applyMatrix4(mesh.matrixWorld);
    if (mesh.matrixWorld.determinant() < 0) for (const a of Object.values(flat.attributes)) for (let t = 0; t < a.count; t += 3) for (let c = 0; c < a.itemSize; c++) { const i = (t + 1) * a.itemSize + c, j = (t + 2) * a.itemSize + c, v = a.array[i]; a.array[i] = a.array[j]; a.array[j] = v; }
    return flat;
  }
  function pickTriangles(g, keep) {
    const out = new T.BufferGeometry(), list = [];
    const p = g.attributes.position;
    for (let t = 0; t < p.count; t += 3) if (keep((p.getX(t) + p.getX(t + 1) + p.getX(t + 2)) / 3, (p.getY(t) + p.getY(t + 1) + p.getY(t + 2)) / 3, (p.getZ(t) + p.getZ(t + 1) + p.getZ(t + 2)) / 3)) list.push(t);
    for (const [name, a] of Object.entries(g.attributes)) { const s = a.itemSize, arr = new Float32Array(list.length * 3 * s); list.forEach((t, i) => arr.set(a.array.subarray(t * s, (t + 3) * s), i * 3 * s)); out.setAttribute(name, new T.BufferAttribute(arr, s)); }
    return out;
  }
  function split(kind, scene) {
    if (PLACE[kind]) scene.position.fromArray(PLACE[kind]);
    scene.updateMatrixWorld(true);
    const parts = { body: [], mov: [], mag: [], cyl: [], lev: [], brk: [] };
    scene.traverse(o => {
      if (!o.isMesh) return;
      const mat = Array.isArray(o.material) ? o.material[0] : o.material, name = o.name, geo = plain(o);
      const add = (part, g, pale) => { if (g.attributes.position.count) parts[part].push({ geo: g, src: mat, pale }); };
      if (kind === 'warden') { const slide = (x, y, z) => y > .047 && z < .05; add('mov', pickTriangles(geo, slide)); add('body', pickTriangles(geo, (x, y, z) => !slide(x, y, z))); }
      else if (kind === 'stinger') add(/^magazine$/i.test(name) ? 'mag' : /^bolt/i.test(name) ? 'mov' : 'body', geo);
      else if (kind === 'lancer') { if (/^sight|^switch/i.test(name)) return; add(/^magazine/i.test(name) ? 'mag' : /^charging/i.test(name) ? 'mov' : 'body', geo); }
      else if (kind === 'breach') add(mat.name === 'Forend' ? 'mov' : 'body', geo, mat.name === 'Forend');
      else if (kind === 'halflight') { if (/bullet/i.test(mat.name)) return; add('body', geo); }
      // The second wave: whole-gun scans are cut by where each triangle sits.
      else if (kind === 'hornet') { const m = (x, y, z) => y < -.002 && z < .004, k = (x, y, z) => y > .124 && y < .143 && z > -.042 && z < -.013; add('mag', pickTriangles(geo, m)); add('mov', pickTriangles(geo, k)); add('body', pickTriangles(geo, (x, y, z) => !m(x, y, z) && !k(x, y, z))); }
      else if (kind === 'vesper') { const m = (x, y, z) => y < .066 && z < -.085 && z > -.26; add('mag', pickTriangles(geo, m)); add('body', pickTriangles(geo, (x, y, z) => !m(x, y, z))); }
      else if (kind === 'quill') add(/^(slide|barrel|part\d)$/i.test(name) ? 'mov' : 'body', geo);
      else if (kind === 'maul') { if (mat.name === 'RevolverAmmoMaterial') { add('mag', geo); return; } const c = (x, y, z) => z > -.058 && z < .002 && y > .031 && y < .088; add('cyl', pickTriangles(geo, c)); add('body', pickTriangles(geo, (x, y, z) => !c(x, y, z))); }
      else if (kind === 'sentry') { const m = (x, y, z) => y < .052 && z > -.04 && z < .06, k = (x, y, z) => x > .012 && y > .085 && y < .112 && z > -.19 && z < -.04; add('mag', pickTriangles(geo, m)); add('mov', pickTriangles(geo, k)); add('body', pickTriangles(geo, (x, y, z) => !m(x, y, z) && !k(x, y, z))); }
      else if (kind === 'drifter') { const l = (x, y, z) => y < .064 && y > -.03 && z > -.03 && z < .12; add('lev', pickTriangles(geo, l)); add('body', pickTriangles(geo, (x, y, z) => !l(x, y, z))); }
      else if (kind === 'cleaver') { const k = (x, y, z) => z < -.062 || (y > .106 && z < .03); add('brk', pickTriangles(geo, k), /wood/i.test(mat.name)); add('body', pickTriangles(geo, (x, y, z) => !k(x, y, z)), /wood/i.test(mat.name)); }
      else add('body', geo);   // a gun of SKINS: whole
    });
    return parts;
  }

  // Fewer triangles for the world: snap vertices to a grid and drop what collapses, coarsening until it fits.
  function decimate(list, budget) {
    let cell = .004;
    for (let tries = 0; tries < 16; tries++, cell *= 1.17) {
      const cells = new Map(), tris = [];
      for (const { geo, tone } of list) {
        const p = geo.attributes.position;
        for (let t = 0; t < p.count; t += 3) {
          const ids = [0, 1, 2].map(k => {
            const x = p.getX(t + k), y = p.getY(t + k), z = p.getZ(t + k), key = tone + '|' + Math.round(x / cell) + '|' + Math.round(y / cell) + '|' + Math.round(z / cell);
            let v = cells.get(key); if (!v) cells.set(key, v = { x: 0, y: 0, z: 0, n: 0, tone }); v.x += x; v.y += y; v.z += z; v.n++; return v;
          });
          if (ids[0] !== ids[1] && ids[1] !== ids[2] && ids[0] !== ids[2]) tris.push(ids);
        }
      }
      if (tris.length > budget && tries < 15) continue;
      return ['dark', 'pale'].map(tone => {
        const mine = tris.filter(t => t[0].tone === tone); if (!mine.length) return null;
        const pos = new Float32Array(mine.length * 9);
        mine.forEach((t, i) => t.forEach((v, k) => pos.set([v.x / v.n, v.y / v.n, v.z / v.n], i * 9 + k * 3)));
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.computeVertexNormals();
        return tint(g, tone);
      }).filter(Boolean);
    }
    return [];
  }

  // ------------------------------------------------------------ world guns
  const scans = new Map(), templates = new Map(), waiting = [];
  const handsOf = kind => {
    const m = VIEW[kind].muzzle[1], h = HOLD[kind], at = p => [-p[0] * WORLD_SCALE, (p[1] - m) * WORLD_SCALE, -p[2] * WORLD_SCALE];
    return { r: at(h.right.pos), l: at(h.left.pos) };
  };
  function worldGeometry(kind, team) {
    if (!SCAN || !FILES[kind]) {   // the same gun from the same builder, plainer
      const pieces = Object.values(smith.build(baseOf(kind), HOLD[kind], VIEW[baseOf(kind)], team === undefined || team === null ? undefined : ctx.TEAM[team].color, 1)).flat();
      const merged = U.mergeGeometries(pieces); for (const g of pieces) g.dispose();
      merged.rotateY(PI); merged.translate(0, -VIEW[kind].muzzle[1], 0); merged.scale(WORLD_SCALE, WORLD_SCALE, WORLD_SCALE); merged.computeBoundingSphere(); return merged;
    }
    const scan = scans.get(kind), add = addons(kind, team);
    if (!scan.low) scan.low = decimate(Object.values(scan.parts).flat().map(p => ({ geo: p.geo, tone: p.pale ? (REFINISH ? 'pale' : WOODEN.has(kind) ? 'wood' : 'mid') : 'dark' })), Math.max(900, 2900 - PARTS.reduce((n, k) => n + add[k].length, 0) * 44));
    const pieces = [...scan.low.map(g => g.clone()), ...PARTS.flatMap(n => add[n])];
    for (const g of pieces) { delete g.userData.tone; if (!g.attributes.normal) g.computeVertexNormals(); }
    const merged = U.mergeGeometries(pieces); for (const g of pieces) g.dispose();
    merged.rotateY(PI); merged.translate(0, -VIEW[kind].muzzle[1], 0); merged.scale(WORLD_SCALE, WORLD_SCALE, WORLD_SCALE); merged.computeBoundingSphere();
    return merged;
  }
  function template(kind, team) {
    const key = kind + ':' + (team ?? 'n'); let t = templates.get(key);
    if (!t) { t = new T.Mesh(worldGeometry(kind, team), wPaint); t.castShadow = true; templates.set(key, t); }
    return t;
  }
  function fill(group, kind, team) {
    group.clear(); const mesh = template(kind, team).clone(); if (group.userData.floor) mesh.material = fPaint; group.add(mesh);
    group.userData.length = -VIEW[kind].muzzle[2] * WORLD_SCALE; group.userData.ready = true;
  }
  // The gun any part asks for: same grip point and +z muzzle as before; the box gun until its model has arrived.
  ctx.gunMesh = (THREE, kind, scale = 1, team) => {
    if (!HOLD[kind] || kind === 'flag') return boxGun(THREE, kind, scale);
    const g = new T.Group(); g.userData.hands = handsOf(kind);
    if (have(kind)) fill(g, kind, team);
    else { const box = boxGun(THREE, kind, 1); g.add(box); g.userData.length = box.userData.length; waiting.push({ g, kind, team }); }
    g.scale.setScalar(scale); return g;
  };
  // Floor and pads: the same gun, bigger, centred on its turning point and tipped so it reads from across the hall.
  ctx.pickupGun = (THREE, kind) => {
    const holder = new T.Group(), m = ctx.gunMesh(THREE, kind, 1);
    const k = VIEW[kind].pistol ? 2.6 : baseOf(kind) === 'hornet' ? 2.2 : baseOf(kind) === 'halflight' ? 1.25 : baseOf(kind) === 'sentry' || baseOf(kind) === 'drifter' ? 1.3 : 1.6;
    // fill() may run later, when the model arrives, so the floor look is put on whatever mesh is there at draw time.
    m.userData.floor = true; for (const c of m.children) if (c.material === wPaint) c.material = fPaint;
    m.scale.setScalar(k); m.position.set(0, .03 * k, VIEW[kind].muzzle[2] * WORLD_SCALE * k * .28);
    holder.add(m); holder.rotation.order = 'YXZ'; holder.rotation.z = -.16; return holder;
  };

  // ------------------------------------------------------------ first person
  const rig = ctx.viewRig;
  const guns = new Map();   // kind → { root, body, mov, mag, built }
  // Turning parts hang from their pivots: root > crane > cyl > mag for the revolver, root > lev, root > brk.
  const pivotOf = (kind, name) => kind === 'maul' && (name === 'cyl' || name === 'mag') ? PIVOT.cyl : name === 'lev' || name === 'brk' ? PIVOT[name] : null;
  function makeGun(kind) {
    const root = new T.Group(), g = { kind, root, built: false };
    for (const n of [...PARTS, 'crane']) g[n] = new T.Group();
    root.add(g.body, g.mov, g.lev, g.brk);
    if (kind === 'maul') { root.add(g.crane); g.crane.position.fromArray(PIVOT.crane); g.crane.add(g.cyl); g.cyl.position.set(PIVOT.cyl[0] - PIVOT.crane[0], PIVOT.cyl[1] - PIVOT.crane[1], 0); g.cyl.add(g.mag); }
    else root.add(g.mag, g.cyl);
    g.lev.position.fromArray(PIVOT.lev); g.brk.position.fromArray(PIVOT.brk);
    root.visible = false; rig.add(root); guns.set(kind, g); return g;
  }
  function buildHeld(g) {
    if (!SCAN || !FILES[g.kind]) {
      const parts = smith.build(baseOf(g.kind), HOLD[g.kind], VIEW[baseOf(g.kind)], 'live', 0);
      for (const name of PARTS) {
        g[name].clear(); const list = parts[name]; if (!list.length) continue;
        const merged = U.mergeGeometries(list), at = pivotOf(g.kind, name); for (const q of list) q.dispose();
        if (at) merged.translate(-at[0], -at[1], -at[2]);
        g[name].add(new T.Mesh(merged, smithHeld));
      }
      g.built = true; return;
    }
    const kind = g.kind, scan = scans.get(kind), add = addons(kind, 0, true);
    for (const name of PARTS) {
      g[name].clear();
      const groups = new Map(), at = pivotOf(kind, name);
      const shift = geo => { if (!at) return geo; const c = geo.clone(); c.translate(-at[0], -at[1], -at[2]); return c; };
      for (const p of scan?.parts[name] || []) { const m = skin(p.src, p.pale); if (!groups.has(m)) groups.set(m, []); groups.get(m).push(p.geo); }
      for (const [m, list] of groups) g[name].add(new T.Mesh(shift(list.length > 1 ? U.mergeGeometries(list) : list[0]), m));
      if (add[name].length) g[name].add(new T.Mesh(shift(U.mergeGeometries(add[name])), heldPaint));
    }
    g.built = true; fit(g, g.fitKey | 0);
  }
  // Until a model arrives, the box gun stands in (turned to weapon space).
  function placeholder(g) { const box = boxGun(T, g.kind, .9); box.rotation.y = PI; box.position.y = VIEW[g.kind].muzzle[1]; g.body.add(box); }
  for (const k of KINDS()) { const g = makeGun(k); if (SCAN && FILES[k]) placeholder(g); else buildHeld(g); }
  if (!SCAN) { HOLD.sentry.mag.pos[2] = -.07; HOLD.hornet.mag.pos = [-.03, -.1, .14]; }
  { // The neutral flag: a short staff with a lit cap and cloth, held upright in both hands.
    const g = makeGun('flag'); g.built = true;
    const parts = [solid('cyl', [.015, .015, 1.0, 10], [0, .07, 0], 'pale', [PI / 2, 0, 0]), solid('cyl', [.023, .023, .1, 10], [0, -.035, 0], 'dark', [PI / 2, 0, 0]),
      solid('cyl', [.023, .023, .1, 10], [0, .15, 0], 'dark', [PI / 2, 0, 0]), solid('ball', [.028], [0, .58, 0], 'glow'), solid('box', [.036, .012, .036], [0, .28, 0], 'mid'), solid('box', [.036, .012, .036], [0, .53, 0], 'mid')];
    g.body.add(new T.Mesh(U.mergeGeometries(parts), heldPaint));
    const cloth = new T.Mesh(new T.PlaneGeometry(.26, .2, 10, 4), new T.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xfff1d6, emissiveIntensity: .35, side: T.DoubleSide, roughness: .8 }));
    cloth.position.set(-.145, .41, 0); g.body.add(cloth); g.cloth = cloth; g.clothBase = Float32Array.from(cloth.geometry.attributes.position.array);
  }

  // ---------------- arms: the Rocketbox arms (MIT) in black gloves and charcoal sleeves, solved by two-bone IK
  let arms = null;
  function dress(material, team) {
    material.roughness = .85; material.metalness = 0; material.normalScale?.setScalar(.7); material.envMap = env; material.envMapIntensity = .35;
    const band = { value: new T.Color(teamHex(team)) }, seam = { value: new T.Color(TONE.pale) };
    material.onBeforeCompile = sh => {
      sh.uniforms.blBand = band; sh.uniforms.blSeam = seam; sh.uniforms.blFlash = flashU; sh.uniforms.blFlashCol = flashCol;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 blFlashCol;uniform vec4 blFlash;float blGlove;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.91,.52,blGlove);')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + FLASH_FRAG + '\ntotalEmissiveRadiance+=mix(vec3(.02,.022,.028),vec3(.075,.075,.08),blGlove)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2);');
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float cuffAt;varying float vCuff;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCuff=cuffAt;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCuff;uniform vec3 blBand,blSeam;').replace('#include <map_fragment>', `#include <map_fragment>
        {vec3 soft=texture2D(map,vMapUv,2.6).rgb;float l=dot(soft,vec3(.2126,.7152,.0722));l*=1.-.55*smoothstep(.12,.3,soft.r-soft.b);float detail=dot(texture2D(map,vMapUv).rgb-soft,vec3(.2126,.7152,.0722));
         float glove=smoothstep(.69,.71,vMapUv.y);blGlove=glove;
         vec3 cloth=mix(vec3(.020,.023,.030),vec3(.075,.082,.098),clamp(l*2.6,0.,1.)),leather=mix(vec3(.012,.012,.014),vec3(.052,.05,.05),clamp(l*2.2,0.,1.));
         // a woven sleeve, grained leather, and a row of pale stitches either side of the cuff band
         float wf=1.-smoothstep(.15,.6,fwidth(vMapUv.x)*700.);float weave=sin(vMapUv.x*700.)*sin(vMapUv.y*700.);cloth*=1.+.16*weave*wf;leather*=1.+.07*sin(vMapUv.x*900.+sin(vMapUv.y*300.)*2.)*sin(vMapUv.y*800.)*wf;
         // Recover fine folds from the original scan over the recoloured fabric.
         diffuseColor.rgb=mix(cloth,leather,glove)*clamp(1.+detail*2.4,.58,1.46);
         blGlove*=clamp(.87+detail*2.,.45,1.);
         if((abs(vCuff+.026)<.0012||abs(vCuff+.074)<.0012)&&fract(vMapUv.x*130.)>.4)diffuseColor.rgb=blSeam*.5;
         if(vCuff>-.07&&vCuff<-.03)diffuseColor.rgb=(vCuff>-.037?blSeam:blBand)*(.55+.45*clamp(l*3.+.4,0.,1.));}`);
    };
    material.customProgramCacheKey = () => 'bl-arms-folds'; material.needsUpdate = true;
  }
  const mA = new T.Matrix4(), qT = new T.Quaternion(), qP = new T.Quaternion(), bx = V(), by = V(), bz = V(), zAxis = V(0, 0, 1), qCurl = new T.Quaternion();
  function basisQ(x, y, out) { bx.copy(x).normalize(); bz.crossVectors(bx, y).normalize(); by.crossVectors(bz, bx); mA.makeBasis(bx, by, bz); return out.setFromRotationMatrix(mA); }
  function setWorldQ(bone, q) { bone.parent.getWorldQuaternion(qP).invert(); bone.quaternion.copy(qP.multiply(q)); bone.updateMatrixWorld(true); }
  // How far along its forearm each vertex sits from the wrist (metres, negative toward the elbow), in the bind pose.
  function markCuffs(mesh, sides) {
    const n = mesh.geometry.attributes.position.count, out = new Float32Array(n).fill(9), p = V(), rel = V();
    const arm = ['R', 'L'].map(s => { const w = sides[s].wrist.getWorldPosition(V()), e = sides[s].lower.getWorldPosition(V()), len = w.distanceTo(e); return { w, len, dir: w.clone().sub(e).normalize() }; });
    for (let i = 0; i < n; i++) {
      mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld);
      for (const a of arm) { rel.subVectors(p, a.w); const along = rel.dot(a.dir); if (along > -a.len && along < .04 && rel.addScaledVector(a.dir, -along).length() < .09) out[i] = along; }
    }
    mesh.geometry.setAttribute('cuffAt', new T.BufferAttribute(out, 1));
  }
  function setupArms(gltf) {
    const group = new T.Group(), scene = gltf.scene; let skinned = null;
    scene.traverse(o => { o.frustumCulled = false; if (o.isSkinnedMesh) skinned = o; if (o.isMesh) for (const m of [].concat(o.material)) dress(m, 0); });
    scene.rotation.y = PI; scene.position.set(0, -.25, .11); group.add(scene); group.updateMatrixWorld(true);
    const bone = n => skinned.skeleton.bones.find(b => b.name === T.PropertyBinding.sanitizeNodeName(n));
    const sides = {};
    for (const s of ['R', 'L']) {
      const upper = bone('UpperArm.' + s), lower = bone('LowerArm.' + s), wrist = bone('Wrist.' + s), at = b => b.getWorldPosition(V());
      const pu = at(upper), pl = at(lower), pw = at(wrist), pm = at(bone('Middle1.' + s));
      const uDir = pl.clone().sub(pu).normalize(), lDir = pw.clone().sub(pl).normalize();
      const bend = V().crossVectors(uDir, lDir); if (bend.lengthSq() < 1e-6) bend.set(0, 1, 0); bend.normalize();
      const wq = wrist.getWorldQuaternion(new T.Quaternion()), fDir = pm.clone().sub(pw).normalize();
      const tDir = V(0, 0, s === 'R' ? 1 : -1).applyQuaternion(wq); tDir.addScaledVector(fDir, -tDir.dot(fDir)).normalize();
      const fingers = ['Index', 'Middle', 'Ring', 'Pinky'].map(f => [1, 2, 3].map(i => bone(f + i + '.' + s)).filter(Boolean));
      const thumb = [1, 2, 3].map(i => bone('Thumb' + i + '.' + s)).filter(Boolean);
      for (const b of [...fingers.flat(), ...thumb]) b.userData.rest = b.quaternion.clone();
      sides[s] = { upper, lower, wrist, fingers, thumb, a: pu.distanceTo(pl), b: pl.distanceTo(pw), rest: upper.position.clone(), pole: V(s === 'R' ? .9 : -.9, -1.3, .35).normalize(),
        upperInv: basisQ(uDir, bend, new T.Quaternion()).invert().multiply(upper.getWorldQuaternion(new T.Quaternion())),
        lowerInv: basisQ(lDir, bend, new T.Quaternion()).invert().multiply(lower.getWorldQuaternion(new T.Quaternion())),
        wristInv: basisQ(fDir, tDir, new T.Quaternion()).invert().multiply(wq), elbow: V(), hand: V() };
    }
    markCuffs(skinned, sides);
    rig.add(group); arms = { group, sides };
  }
  const shoulder = V(), u = V(), pp = V(), elbow = V(), reach = V(), ud = V(), ld = V(), n = V(), ft = V(), tt = V();
  function solve(side, hand, dt) {
    // Each joint eases into its grip, including a return from a planted palm.
    const blend = 1 - Math.exp(-42 * dt);
    const curls = side.curls ??= new Float32Array(24).fill(NaN);
    const curl = (i, target) => curls[i] = Number.isFinite(curls[i]) ? curls[i] + (target-curls[i])*blend : target;
    side.upper.position.copy(side.rest); side.upper.updateMatrixWorld(true); side.upper.getWorldPosition(shoulder);
    ft.copy(hand.f).normalize(); tt.copy(hand.t); tt.addScaledVector(ft, -tt.dot(ft)).normalize();
    const a = side.a, b = side.b; u.subVectors(hand.p, shoulder); let d = u.length(); u.normalize();
    const over = d - (a + b) * .97;   // shoulder follows a grip the straight arm can't reach
    if (over > 0) { const move = Math.min(over, .29); shoulder.addScaledVector(u, move); d -= move; reach.copy(shoulder); side.upper.parent.worldToLocal(reach); side.upper.position.copy(reach); side.upper.updateMatrixWorld(true); }
    d = Math.max(Math.min(d, (a + b) * .999), Math.abs(a - b) + 1e-3);
    const cosA = (a * a + d * d - b * b) / (2 * a * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    pp.copy(side.pole).addScaledVector(u, -side.pole.dot(u)).normalize();
    elbow.copy(shoulder).addScaledVector(u, a * cosA).addScaledVector(pp, a * sinA);
    reach.copy(shoulder).addScaledVector(u, d);
    ud.copy(elbow).sub(shoulder).normalize(); ld.copy(reach).sub(elbow).normalize();
    n.crossVectors(ud, ld); if (n.lengthSq() < 1e-8) n.copy(pp).cross(u); n.normalize();
    setWorldQ(side.upper, basisQ(ud, n, qT).multiply(side.upperInv));
    setWorldQ(side.lower, basisQ(ld, n, qT).multiply(side.lowerInv));
    setWorldQ(side.wrist, basisQ(ft, tt, qT).multiply(side.wristInv));
    for (let i = 0; i < side.fingers.length; i++) {
      const chain = side.fingers[i], c = hand.curl[i];
      for (let j = 0; j < chain.length; j++) chain[j].quaternion.copy(chain[j].userData.rest).multiply(qCurl.setFromAxisAngle(zAxis, curl(i*4+j,Array.isArray(c) ? c[j] : c) * PI / 180));
    }
    for (let j = 0; j < side.thumb.length; j++) side.thumb[j].quaternion.copy(side.thumb[j].userData.rest).multiply(qCurl.setFromAxisAngle(zAxis, curl(20+j,hand.thumbCurl[j] || 0) * PI / 180));
  }
  // Hand targets in view space. put() takes a grip from weapon space; mix() leans the hand part of the way to another.
  const R = { p: V(), f: V(), t: V(), curl: HOLD.warden.right.curl, thumbCurl: HOLD.warden.right.thumbCurl }, Lh = { p: V(), f: V(), t: V(), curl: HOLD.warden.left.curl, thumbCurl: HOLD.warden.left.thumbCurl };
  const tp = V(), tf = V(), th = V();
  function put(hand, grip, root, ox = 0, oy = 0, oz = 0) {
    hand.p.set(grip.pos[0] + ox, grip.pos[1] + oy, grip.pos[2] + oz).applyMatrix4(root.matrixWorld);
    hand.f.fromArray(grip.fingers).applyQuaternion(root.quaternion); hand.t.fromArray(grip.thumb).applyQuaternion(root.quaternion);
    hand.curl = grip.curl; hand.thumbCurl = grip.thumbCurl;
  }
  function mix(hand, grip, root, w, ox = 0, oy = 0, oz = 0) {
    if (w <= 0) return;
    tp.set(grip.pos[0] + ox, grip.pos[1] + oy, grip.pos[2] + oz).applyMatrix4(root.matrixWorld);
    tf.fromArray(grip.fingers).applyQuaternion(root.quaternion); th.fromArray(grip.thumb).applyQuaternion(root.quaternion);
    hand.p.lerp(tp, w); hand.f.lerp(tf, w); hand.t.lerp(th, w); if (w > .5) { hand.curl = grip.curl; hand.thumbCurl = grip.thumbCurl; }
  }

  // ---------------- muzzle flash, spent cases, smoke
  const flashTex = canvasTex(128, 128, (g, w) => {
    const c = w / 2; g.translate(c, c);
    let r = g.createRadialGradient(0, 0, 0, 0, 0, c); r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(.18, 'rgba(255,220,150,.9)'); r.addColorStop(.5, 'rgba(255,140,50,.18)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(-c, -c, w, w);
    g.fillStyle = 'rgba(255,200,120,.8)'; for (let i = 0; i < 6; i++) { g.rotate(PI / 3); g.beginPath(); g.moveTo(-5, 0); g.lineTo(0, -c * (i % 2 ? .95 : .66)); g.lineTo(5, 0); g.fill(); }
  });
  const sideTex = canvasTex(128, 64, (g, w, h) => { const r = g.createRadialGradient(18, 32, 0, 30, 32, 90); r.addColorStop(0, 'rgba(255,255,235,1)'); r.addColorStop(.3, 'rgba(255,190,90,.7)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.beginPath(); g.moveTo(0, 32); g.quadraticCurveTo(30, 2, w, 30); g.quadraticCurveTo(30, 62, 0, 32); g.fill(); });
  const addMat = map => new T.MeshBasicMaterial({ map, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false });
  // With the effects part loaded the flash comes off its sheet: four fronts and four plumes, a new pair every shot.
  const sheet = ctx.fx?.atlas, sheetA = sheet?.clone(), sheetB = sheet?.clone();
  for (const t of [sheetA, sheetB]) if (t) { t.repeat.set(.25, .25); t.needsUpdate = true; }
  const tile = (t, col, row) => t.offset.set(col * .25, t.flipY ? .75 - row * .25 : row * .25);
  if (sheet) { tile(sheetA, 0, 0); tile(sheetB, 0, 1); }
  const flash = new T.Group(); {
    const front = new T.Mesh(new T.PlaneGeometry(.16, .16), addMat(sheetA || flashTex));
    const side = new T.PlaneGeometry(.22, .09); side.rotateY(PI / 2); side.translate(0, 0, -.1);
    const flat = side.clone(); flat.rotateZ(PI / 2);
    const s = new T.Mesh(U.mergeGeometries([side, flat]), addMat(sheetB || sideTex));
    if (sheet) { front.material.color.setRGB(2.2, 1.9, 1.5); s.material.color.setRGB(2, 1.6, 1.1); front.scale.setScalar(1.25); }
    flash.add(front, s); flash.visible = false; rig.add(flash);
  }
  const CASES = [[.0048, .019, 0xc59a52], [.0052, .04, 0xc59a52], [.0105, .055, 0x8c2f22]];
  const caseGeo = CASES.map(([r, l, c]) => { const g = new T.CylinderGeometry(r, r, l, 8).toNonIndexed(); g.rotateX(PI / 2); g.deleteAttribute('uv'); const t = tint(g, 'brass'); color.setHex(c); const a = t.attributes.color; for (let i = 0; i < a.count; i++) a.setXYZ(i, color.r, color.g, color.b); return t; });
  const cases = Array.from({ length: 16 }, () => { const m = new T.Mesh(caseGeo[0], heldPaint); m.visible = false; rig.add(m); return { m, v: V(), spin: V(), life: 0 }; });
  let caseAt = 0;
  const shellInHand = new T.Mesh(caseGeo[2], heldPaint); shellInHand.visible = false; rig.add(shellInHand);
  const shellInHand2 = new T.Mesh(caseGeo[2], heldPaint); shellInHand2.visible = false; rig.add(shellInHand2);
  const nadeGeo = U.mergeGeometries([solid('ball', [.045], [0, 0, 0], 'mid'), solid('cyl', [.047, .047, .012, 14], [0, 0, 0], 'team', [PI / 2, 0, 0]), solid('box', [.02, .03, .02], [0, .05, 0], 'dark'), solid('ball', [.009], [0, .03, .042], 'glow')]);
  const nade = new T.Mesh(nadeGeo, heldPaint); nade.visible = false; rig.add(nade);
  // The launcher: a tube for the right shoulder with a flared back, sights, a grip and the rocket's nose in its mouth.
  const tubeGeo = U.mergeGeometries([
    solid('cyl', [.043, .043, .86, 18], [0, 0, -.1], 'mid'), solid('cyl', [.05, .05, .05, 18], [0, 0, -.52], 'dark'),
    solid('cyl', [.062, .046, .11, 18], [0, 0, .38], 'dark'), solid('cyl', [.048, .048, .16, 18], [0, 0, -.2], 'dark'),
    solid('cyl', [.048, .048, .12, 18], [0, 0, .12], 'dark'), solid('box', [.022, .1, .034], [0, -.085, -.2], 'dark', [.25, 0, 0]),
    solid('box', [.02, .08, .03], [0, -.08, -.02], 'dark', [.2, 0, 0]), solid('box', [.006, .05, .012], [-.03, .062, -.3], 'dark'), solid('box', [.006, .04, .012], [-.03, .058, -.02], 'dark'),
    solid('box', [.05, .03, .09], [-.05, .02, -.16], 'dark')]);
  const tube = new T.Mesh(tubeGeo, heldPaint); tube.visible = false; rig.add(tube);
  const noseGeo = U.mergeGeometries([solid('cyl', [.036, .004, .13, 14], [0, 0, -.6], 'glow'), solid('cyl', [.036, .036, .06, 14], [0, 0, -.52], 'mid')]);
  const nose = new T.Mesh(noseGeo, heldPaint); tube.add(nose);
  const eject = V(), muzzle = V();
  // side: how far the case is thrown to the right (1: out of an ejection port); back: toward the shooter.
  function spitCase(gun, kind, side = 1, back = 0) {
    const v = VIEW[kind], c = cases[caseAt++ % cases.length];
    c.m.geometry = caseGeo[v.shell]; c.m.position.fromArray(v.eject).applyMatrix4(gun.root.matrixWorld);
    if (side < 1) c.m.position.x += (Math.random() - .5) * .02;
    c.v.set((.55 + Math.random() * .35) * side, .55 + Math.random() * .35, .1 + Math.random() * .2 + back); c.spin.set(Math.random() * 20, Math.random() * 20, Math.random() * 14); c.life = .6; c.m.visible = true;
    if (Math.random() < .3) ctx.snd('casing', undefined, 0, 0, .12);
  }
  const smokeTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 30); r.addColorStop(0, 'rgba(210,205,200,.55)'); r.addColorStop(.6, 'rgba(180,176,172,.2)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const puffs = Array.from({ length: 10 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; rig.add(s); return { s, life: 0 }; });
  let puffAt = 0, puffIn = 0;

  // ---------------- animation
  const A = { cylGoal: 0, cylTurn: 0, kind: '', draw: 0, ads: 0, sprint: 0, kick: 0, kickV: 0, rise: 0, riseV: 0, sinceFire: 9, heat: 0, flash: 0, reload: 0, rp: 0, empty: false, was: false, pumpT: 9, throwT: 9, frags: 0, push: 0, yaw: 0, pitch: 0, swayX: 0, swayY: 0, t: 0, stage: 0 };
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ease = v => v * v * (3 - 2 * v);
  const ramp = (p, a, b) => ease(clamp01((p - a) / (b - a)));
  const pulse = (p, a, b, c, d) => ramp(p, a, b) * (1 - ramp(p, c, d));
  const bell = x => Math.exp(-x * x);
  // How far each gun's slide, bolt or handle travels when racked after a magazine; guns that throw their case as they fire.
  const RACK = { warden: .026, quill: SCAN ? .012 : .03, hornet: .03, sentry: .06, vesper: SCAN ? 0 : .05 };
  const EJECT_ON_FIRE = new Set(['warden', 'stinger', 'lancer', 'hornet', 'vesper', 'quill', 'sentry']);
  // A grip on a part that turns (the lever, the barrels): where its point goes when the part turns by a round x, as the
  // [y, z] change in weapon space, scaled by how much the hand follows.
  const turnGrip = (p, pivot, a, k) => { const y = p[1] - pivot[1], z = p[2] - pivot[2], c = Math.cos(a), sn = Math.sin(a); return [(y * c - z * sn - y) * k, (y * sn + z * c - z) * k]; };
  function setGun(kind) {
    if (kind === A.kind) { if (A.pending) { A.draw = Math.max(A.draw, A.down * .6); A.pending = null; A.down = 0; } return; }
    // The gun in hand goes down before the next comes up.
    if (A.kind && A.base !== 'flag' && kind !== 'flag' && guns.has(kind) && guns.get(A.kind).root.visible) { if (A.pending !== kind) { A.pending = kind; A.down = 0; } if (A.down < 1) return; }
    A.pending = null; A.down = 0; A.idle = 0;
    const old = guns.get(A.kind); if (old) old.root.visible = false;
    anchor.weight=0; A.cover=0;
    A.kind = guns.has(kind) ? kind : ''; A.base = baseOf(A.kind); A.draw = 1; A.reload = 0; A.was = false; A.push = 0; A.pumpT = 9; A.sinceFire = 9; A.heat = 0; A.flash = 0; A.kick = A.kickV = A.rise = A.riseV = 0;
    flash.visible = false; shellInHand.visible = false; shellInHand2.visible = false; A.cylGoal = A.cylTurn = 0;
    const g = guns.get(A.kind); if (g) g.root.visible = true;
  }
  ctx.viewGun = setGun;
  ctx.viewState = () => ({ viewGun: guns.get(A.kind)?.root, viewKind: A.kind, built: guns.get(A.kind)?.built, arms: !!arms, anim: A, hands: arms && [arms.sides.R.wrist.getWorldPosition(V()).distanceTo(R.p), arms.sides.L.wrist.getWorldPosition(V()).distanceTo(Lh.p)] });

  hooks.on('fire', (f, w, W) => {
    if (f !== ctx.game.me) return;
    const k = VIEW[w.kind]; if (!k) return;
    A.sinceFire = 0; A.glint = 1; A.idle = 0; if (sheet) { tile(sheetA, Math.random() * 4 | 0, 0); tile(sheetB, Math.random() * 4 | 0, 1); }
    A.heat = Math.min(2, A.heat + (W.auto && !W.burst ? .07 : W.burst ? .09 : .3)); A.flash = (w.att >> 2 & 3) === 1 ? 0 : .045; if (!A.flash) A.glint = .15;
    A.kickV += k.kick[0] * 22; A.riseV += k.kick[1] * 18;
    flash.rotation.z = Math.random() * 6.28; flash.scale.setScalar((k.flash || 1) * (.85 + Math.random() * .3));
    const gun = guns.get(A.kind);
    if (gun && EJECT_ON_FIRE.has(baseOf(w.kind))) spitCase(gun, w.kind);
    if (baseOf(w.kind) === 'maul') A.cylGoal += PI / 3;   // the cylinder turns to the next chamber
  });

  const pos = V(), rot = V(), thrown = V(), off = V(), eul = new T.Euler(), wm = V();
  const freeP = V(), freeF = V(), freeT = V(), FLAT = [6, 8, 10, 12], HOOK = [38, 46, 52, 56], FIST = [78, 84, 88, 90], THUMB_OUT = [8, 8, 8], THUMB_IN = [34, 30, 26]; let freeC = FLAT;
  const anchor={p:V(),f:V(),weight:0};
  const viewForward=V(), wallLeft=V(), gripRay=V();
  function frame(dt, now) {
    // Solve in neutral view space. The later feel hook moves hands and gun together.
    rig.scale.setScalar(1); rig.position.z=rig.rotation.x=rig.rotation.z=0; rig.updateWorldMatrix(true,false);
    const { game, P } = ctx, f = game.me; if (!f) return;
    dt = Math.max(0, Math.min(dt, .05));   // the first frame after a start can carry a negative step
    const w = f.weapons[f.slot], kind = f.flag ? 'flag' : w?.kind;
    flashU.value.w = 0; if (A.pending) A.down = Math.min(1, A.down + dt / .1);
    setGun(kind);
    const gun = guns.get(A.kind);
    for (const c of cases) if (c.life > 0) { c.life -= dt; c.v.y -= 3.6 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += c.spin.x * dt; c.m.rotation.y += c.spin.y * dt; c.m.rotation.z += c.spin.z * dt; if (c.life <= 0) c.m.visible = false; }
    for (const q of puffs) if (q.life > 0) { q.life -= dt; q.s.position.y += .09 * dt; q.s.scale.setScalar(.05 + (1 - q.life / .9) * .2); q.s.material.opacity = Math.max(0, q.life / .9) * .8; if (q.life <= 0) q.s.visible = false; }
    if (!gun || !f.alive) return;
    { const g = guns.get(A.kind), w = ctx.game.me?.weapons?.[ctx.game.me.slot]; if (g && g.built && w && w.kind === A.kind && g.fitKey !== (w.att | 0)) fit(g, w.att); }
    const W = ctx.WEAPONS[A.kind], v = guns.get(A.kind)?.view || VIEW[A.kind], hold = HELD[A.kind] || HOLD[A.kind];
    A.t += dt; A.sinceFire += dt; A.pumpT += dt; A.throwT += dt;
    A.draw = Math.max(0, A.draw - dt / .3);
    // Under the realistic rules (rules.sim) the sim owns how far the sights are up (f.ads, in the gun's own time) and how
    // far the gun is lowered by a sprint or a climb (f.raise): the picture follows, so a shot is exact when it looks it.
    const real = ctx.rules().sim, heavy = real ? W?.weight || 0 : 0;
    if (real) { A.ads = f.flag ? 0 : f.ads || 0; A.sprint += ((1 - (f.raise ?? 1)) - A.sprint) * Math.min(1, dt * 22); }
    else {
    A.ads += ((P.aim && !f.flag ? 1 : 0) - A.ads) * Math.min(1, dt * 15);
    A.sprint += ((f.sprinting && !P.fireHeld && !P.aim ? 1 : 0) - A.sprint) * Math.min(1, dt * 9);
    }
    if (f.frags < A.frags && f.frags >= 0 && game.phase === 'live') A.throwT = 0; A.frags = f.frags;

    // Springs: the kick back and the muzzle climb.
    A.kickV += (-260 * A.kick - 24 * A.kickV) * dt; A.kick += A.kickV * dt;
    A.riseV += (-190 * A.rise - 20 * A.riseV) * dt; A.rise += A.riseV * dt;
    // The gun trails the look a little.
    let dy = P.look.yaw - A.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const dp = P.look.pitch - A.pitch; A.yaw = P.look.yaw; A.pitch = P.look.pitch;
    const lag = 1 - .7 * A.ads;
    A.swayX += (Math.max(-.035, Math.min(.035, dy * (.5 + .35 * heavy))) * lag - A.swayX) * Math.min(1, dt * (10 - 4.5 * heavy));   // a long gun trails further and catches up later
    A.swayY += (Math.max(-.03, Math.min(.03, -dp * (.5 + .35 * heavy))) * lag - A.swayY) * Math.min(1, dt * (10 - 4.5 * heavy));

    const ads = ease(A.ads), hip = 1 - ads, sp = Math.hypot(f.vx, f.vz), walk = Math.min(1, sp / 5) * (1 - ads * .85) * (1 - A.sprint);
    pos.set(v.hip[0] * hip, v.hip[1] * hip - v.sight * ads, v.hip[2] * hip + (-v.aim - v.sightZ) * ads);
    rot.set(0, (v.yaw ?? .025) * hip, 0);
    // Breathing, the walk and the sprint.
    // Aimed, nothing here moves the gun off the line of sight: what is left turns it about its rear sight (see below).
    pos.x += (Math.sin(A.t * 1.3) * .0022 + Math.cos(P.bob) * .011 * walk) * hip;
    pos.y += (Math.sin(A.t * 2.1) * .0026 + Math.abs(Math.sin(P.bob)) * .011 * walk - .005 * walk) * hip;
    rot.x += Math.sin(A.t * 2.1) * .0014 * ads; rot.y += Math.sin(A.t * 1.3) * .001 * ads;
    rot.z += Math.sin(P.bob) * .025 * walk; rot.x += Math.sin(P.bob * 2) * .008 * walk;
    const s = A.sprint;
    if (s > .001) {
      const long = !v.pistol && A.base !== 'flag';
      pos.x += (long ? -.04 : .02) * s + Math.cos(P.bob) * .022 * s; pos.y += (-.035 + Math.abs(Math.sin(P.bob)) * .025) * s; pos.z += .05 * s;
      if (A.base !== 'flag') { rot.x += (long ? -.22 : -.5) * s; rot.y += (long ? .75 : .35) * s; rot.z += (long ? .25 : .15) * s; }
      // The arms run: a pistol pumps in the right hand against the free left fist, a long gun rocks across the chest.
      const ph = Math.sin(P.bob);
      if (long) { rot.z += ph * .075 * s; pos.y += Math.sin(P.bob * 2) * .012 * s; pos.x += ph * .012 * s; }
      else if (A.base !== 'flag') { pos.y -= ph * .05 * s; pos.z += ph * .07 * s; rot.x += ph * .24 * s; }
    }
    // A long barrel withdraws before reaching cover. No change to the simulation ray.
    const eye=ctx.camera.position;
    viewForward.set(0,0,-1).applyQuaternion(ctx.camera.quaternion);
    const length=Math.max(.34,Math.min(1.15,-v.muzzle[2]-pos.z));
    const distance=!f.mk && !ctx.bench && A.base!=='flag'
      ? rayBoxes(ctx.L.boxes,eye.x,eye.y-.09,eye.z,viewForward.x,viewForward.y,viewForward.z,length+.15).t : length+.15;
    const tight=ease(clamp01((length+.15-distance)/.45))*hip;
    A.cover=(A.cover||0)+(tight-(A.cover||0))*(1-Math.exp(-dt*(tight>(A.cover||0)?24:14)));
    const tuck=A.cover*hip;
    pos.z+=.105*tuck; pos.y-=.055*tuck; rot.x-=.66*tuck; rot.z+=.17*tuck;
    // Preserve a compact silhouette through a shoulder roll.
    const roll=real && f.roll>0 ? Math.sin(PI*clamp01(f.roll/.5))*hip : 0;
    pos.y-=.095*roll; pos.z+=.055*roll; rot.z+=.41*roll; rot.x-=.14*roll;
    // On a vault or a climb the gun goes down and across the body, out of the way of the hand on the cover.
    { A.climb = (A.climb || 0) + ((real && f.mk ? 1 : 0) - (A.climb || 0)) * (1-Math.exp(-dt*15)); const c = A.climb;
      if (c > .001) { const lift = Math.sin((f.mp || 0) * Math.PI); pos.y -= (.09 + .04 * lift) * c; pos.x += .07 * c; pos.z += .04 * c; rot.z += .5 * c; rot.x -= .25 * c; } }
    // A run along a wall: the gun is canted off the wall and rides the strides; a wall brushed at a run, a little.
    { const want = real ? (f.wall | 0) + (f.air ? 0 : (f.brush | 0) * .3) : 0; A.wall = (A.wall || 0) + (want - (A.wall || 0)) * Math.min(1, dt * 10); const wl = A.wall * hip;
      if (Math.abs(wl) > .001) { rot.z += .3 * wl; pos.x -= .03 * wl; pos.y -= .02 * Math.abs(wl) - Math.sin(A.t * 11) * .006 * Math.abs(wl); } }
    // A slide: the gun comes in and is canted over the lead knee, and shakes with the floor.
    { A.slide = (A.slide || 0) + ((real && f.slide ? 1 : 0) - (A.slide || 0)) * Math.min(1, dt * 11); const sl = A.slide * hip;
      if (sl > .001) { pos.x -= .05 * sl; pos.y += .028 * sl + Math.sin(A.t * 41) * .0028 * sl; pos.z += .03 * sl; rot.z += .36 * sl + Math.sin(A.t * 33) * .012 * sl; rot.y += .08 * sl; } }
    // Floored by a blast: the gun is thrown down and out of the way until you are up.
    { const dn = P.dn || 0; if (dn > .001) { pos.y -= .3 * dn; pos.x += .06 * dn; rot.z += .7 * dn; rot.x -= .4 * dn; } }
    // Hit: the gun is jolted off its line and comes back; hurt, it hangs lower and wanders.
    { const fl = Math.min(1, f.flinch || 0), hr = P.hr || 0, w = P.wound || 0;
      if (fl > .01 || w > .01) { pos.y -= .028 * fl + .012 * w; pos.z += .03 * fl; pos.x += hr * .35; rot.z += hr * 1.6 + .05 * w * Math.sin(performance.now() / 610); rot.x += .09 * fl + .03 * w; } }
    // The gun has weight: it hangs back when you go up, floats when you fall, drops with a landing and tips into a strafe.
    { const vy = Math.max(-12, Math.min(12, P.vyS || 0)), dip = P.dip || 0;
      pos.y += (-vy * .0022 + dip * 1.4) * hip; rot.x += (vy * .006 - dip * 1.1) * hip; rot.z -= (P.roll || 0) * 2.5 * hip; }
    rot.y += A.swayX; rot.x += A.swayY; rot.z += A.swayX * .8; pos.x += A.swayX * .12 * hip; pos.y += A.swayY * .12 * hip;
    // Shot kick.
    pos.z += A.kick * (1 - ads * .35); pos.y += A.kick * .08 * hip; rot.x += A.rise * (1 - ads * .65);
    // Coming up after a swap.
    const d = ease(A.draw); pos.y -= d * .2; pos.z += d * .05; rot.x -= d * .9; rot.z += d * .35;
    // Going down before a swap.
    if (A.pending) { const h = ease(A.down); pos.y -= h * .17; pos.x += h * .03; rot.x -= h * .55; rot.z -= h * .3; }

    // Reload.
    const reloading = !!(w && !f.flag && w.reloading > 0);
    if (reloading) {
      A.rp = clamp01(1 - w.reloading / (real && w.full || W.reload));   // w.full: this reload's own length (an empty gun takes longer)
      if (!A.was) { A.empty = w.mag === 0; A.stage = 0; }
    }
    if (!reloading && A.was && W?.perShell && A.empty && w.mag > 0 && A.sinceFire > .5) {
      // A tube filled from empty: work the action once to chamber a round.
      if (A.base === 'drifter') { A.pumpT = 0; ctx.snd('sniper-mechanical', f.x, f.y + 1, f.z, .6); } else { A.pumpT = .28; ctx.snd('pump-rack', f.x, f.y + 1, f.z, .6); }
    }
    A.was = reloading;
    // Left alone for a while, the gun is turned over and looked at; anything else ends it.
    A.idle = sp > .4 || P.aim || P.fireHeld || reloading || A.sprint > .05 || A.sinceFire < 1.5 || Math.abs(dy) + Math.abs(dp) > .01 || f.swing > 0 || A.throwT < .6 || A.base === 'flag' || A.pending ? 0 : (A.idle || 0) + dt;
    if (A.idle > 7) { const t = A.idle - 7, k = pulse(t, 0, .55, 2.3, 2.9), wob = Math.sin(t * 2.4) * .05 * k; if (t > 2.9) A.idle = -8;
      rot.z += .5 * k + wob; rot.y += .3 * k - wob * .5; rot.x += .06 * k; pos.x -= .04 * k; pos.y += .035 * k; pos.z += .02 * k; }
    A.reload += ((reloading ? 1 : 0) - A.reload) * Math.min(1, dt * (reloading ? 14 : 9));
    const p = A.rp, rk = A.reload, pistol = !!v.pistol;
    let magY = 0, magX = 0, magZ = 0, lMag = 0, lRack = 0, rRack = 0, slide = 0, boltLift = 0, magShow = true, swing = 0, brk = 0, lev = 0, shells = 0;
    shellInHand.visible = false; shellInHand2.visible = false;
    if (rk > .001 && W && !W.perShell && !v.reload) {
      // A box magazine: out, a fresh one in, a tap, then the slide, bolt or charging handle.
      const tilt = pulse(p, 0, .14, .84, 1) * rk;
      rot.z += (pistol ? -.25 : .42) * tilt; rot.x += (pistol ? .28 : .12) * tilt; rot.y += .14 * tilt;
      pos.y += (pistol ? .07 : .095) * tilt; pos.x -= .06 * tilt; pos.z -= (pistol ? .06 : A.base === 'halflight' ? .02 : .09) * tilt;
      const out = ramp(p, .18, .34), back = ramp(p, .48, .66), drop = out * (1 - back);
      magY = -(pistol ? .12 : A.base === 'hornet' ? .18 : .15) * drop * rk; magX = -.03 * drop; magShow = !(p > .39 && p < .43);
      if (SCAN && A.base === 'quill') { magY -= .06 * drop * rk; magZ = .04 * drop * rk; }   // down the raked grip
      if (SCAN && !REFINISH && A.kind === 'warden') {
        // Keep the hand on the same curved path as the insert once clear of the grip.
        const clear = ramp(-magY, .08, .12);
        magX = -.023 * clear;
        magZ = -magY * .224 + .012 * clear;
      }
      if (MAGRAKE[A.base]) { magZ = -magY * MAGRAKE[A.base]; magX = 0; }
      lMag = pulse(p, .04, .17, .68, .76) * rk;
      pos.y += bell((p - .665) * 45) * .012 * rk;
      lRack = A.base === 'halflight' ? 0 : pulse(p, .7, .77, .9, .98) * rk;
      if (A.base === 'halflight') { rRack = pulse(p, .7, .77, .92, .99) * rk; boltLift = pulse(p, .75, .79, .89, .93) * rk; slide = pulse(p, .79, .84, .85, .89) * .085 * rk; }
      else slide = pulse(p, .77, .84, .86, .9) * rk * (RACK[A.base] ?? .055);
      if (A.stage === 0 && p > .2) { A.stage = 1; ctx.snd('cloth-move', undefined, 0, 0, .25); }
      if (A.stage === 1 && p > .65) { A.stage = 2; ctx.snd(CLICK[A.base], undefined, 0, 0, .5); }
      if (A.stage === 2 && p > .81) { A.stage = 3; ctx.snd(CLICK[A.base], undefined, 0, 0, .65); }
    }
    if (rk > .001 && v.reload === 'swing') {
      // The revolver: cylinder out on its crane, muzzle up so the cases fall, a loader in from behind, flicked shut.
      const tilt = pulse(p, 0, .1, .88, 1) * rk;
      rot.z += .5 * tilt; rot.x += .22 * tilt; rot.y += .1 * tilt; pos.y += .06 * tilt; pos.x -= .05 * tilt; pos.z -= .05 * tilt;
      swing = pulse(p, .07, .17, .76, .84) * rk;
      const dump = pulse(p, .19, .27, .33, .41) * rk; rot.x += .6 * dump; pos.y += .03 * dump;
      magShow = p < .27 || p > .4;
      const bring = ramp(p, .42, .64); magZ = .16 * (1 - bring); magY = -.1 * (1 - ramp(p, .4, .56)); magX = -.02 * (1 - bring);
      lMag = pulse(p, .3, .42, .7, .8) * rk;
      rot.z -= bell((p - .82) * 30) * .12 * rk;
      if (A.stage === 0 && p > .1) { A.stage = 1; ctx.snd(CLICK[A.base], undefined, 0, 0, .55); }
      if (A.stage === 1 && p > .29) { A.stage = 2; const g = guns.get(A.kind); if (g) for (let i = 0; i < 6; i++) spitCase(g, A.kind, .18, -.4); ctx.snd('casing', undefined, 0, 0, .3); }
      if (A.stage === 2 && p > .62) { A.stage = 3; ctx.snd('cloth-move', undefined, 0, 0, .25); }
      if (A.stage === 3 && p > .8) { A.stage = 4; ctx.snd(CLICK[A.base], undefined, 0, 0, .7); }
    }
    if (rk > .001 && v.reload === 'break') {
      // The double barrel: broken open, both cases thrown out, two shells from the belt, snapped shut.
      const tilt = pulse(p, 0, .1, .86, 1) * rk;
      rot.z += .35 * tilt; rot.x -= .08 * tilt; pos.y += .05 * tilt; pos.x -= .05 * tilt; pos.z += .02 * tilt;
      brk = pulse(p, .06, .16, .74, .8) * rk;
      const dip = pulse(p, .26, .4, .46, .62); magY = -.13 * dip; magX = -.05 * dip;
      lMag = pulse(p, .24, .34, .7, .78) * rk; shells = p > .38 && p < .7 ? 1 : 0;
      rot.x += bell((p - .79) * 40) * .08 * rk;
      if (A.stage === 0 && p > .08) { A.stage = 1; ctx.snd('pump-mechanical', undefined, 0, 0, .55); }
      if (A.stage === 1 && p > .19) { A.stage = 2; const g = guns.get(A.kind); if (g) for (let i = 0; i < 2; i++) spitCase(g, A.kind, .25, 1); }
      if (A.stage === 2 && p > .66) { A.stage = 3; ctx.snd('shell-drop', undefined, 0, 0, .35); }
      if (A.stage === 3 && p > .77) { A.stage = 4; ctx.snd('pump-mechanical', undefined, 0, 0, .75); }
    }
    let shell = 0;
    if (rk > .001 && W?.perShell) {
      // One shell at a time: down for it, up to the port (or the lever rifle's gate), thumb it in.
      const roll = v.roll ?? -.7;
      rot.z += roll * rk; rot.x += .3 * rk; rot.y += .25 * rk; pos.y += .1 * rk; pos.x -= .06 * rk; pos.z -= .09 * rk;
      const go = reloading ? p : 1;
      lMag = rk * (go < .12 ? 1 - go * .2 : 1);
      const dip = pulse(go, 0, .3, .45, .78), push = pulse(go, .76, .9, .92, 1);
      magY = -.1 * dip; magX = (A.base === 'drifter' ? .03 : -.06) * dip; shell = reloading && go > .34 && go < .93 ? 1 : 0;
      A.push = push;
      if (A.stage === 0 && go > .86) { A.stage = 1; ctx.snd(CLICK[A.base], undefined, 0, 0, .5); }
      if (go < .5) A.stage = 0;
    }
    // Firing actions.
    const t = A.sinceFire;
    if (A.base === 'warden') slide = Math.max(slide, t < .09 ? .026 * (1 - Math.abs(t - .035) / .055) : 0, !reloading && w.mag === 0 ? .022 : 0);
    else if (A.base === 'quill') slide = Math.max(slide, t < .08 ? .014 * (1 - Math.abs(t - .03) / .05) : 0, !reloading && w.mag === 0 ? .012 : 0);
    else if (A.base === 'sentry') slide = Math.max(slide, t < .09 ? .06 * (1 - t / .09) : 0, !reloading && w.mag === 0 ? .055 : 0);
    else if (A.base === 'stinger' || A.base === 'lancer' || A.base === 'hornet') slide = Math.max(slide, t < .07 ? (A.base === 'lancer' ? .012 : A.base === 'hornet' ? .03 : .045) * (1 - t / .07) : 0);
    let pump = 0;
    if (A.base === 'breach') {
      // After a shot the fore-end is racked at .38 s, when main.js plays the sound.
      if (t > .28 && t < .7 && t >= 0) pump = pulse(t, .3, .44, .5, .66);
      if (A.pumpT < .66) pump = Math.max(pump, pulse(A.pumpT, .3, .44, .5, .66));
      if (t - dt < .42 && t >= .42) spitCase(gun, A.kind);
      slide = pump * .1; rot.x += pump * .035; rot.z += pump * .05;
    }
    if (A.base === 'drifter') {
      // The lever: down and forward and back inside the shot interval; main.js plays its sound at .2 s.
      if (t < .5 && !reloading) lev = pulse(t, .09, .19, .26, .42);
      if (A.pumpT < .5) lev = Math.max(lev, pulse(A.pumpT, .09, .19, .26, .42));
      if (t - dt < .2 && t >= .2 && !reloading) spitCase(gun, A.kind);
      rot.x += lev * .05; pos.y -= lev * .01;
    }
    if (A.base === 'maul') { A.cylTurn += (A.cylGoal - A.cylTurn) * Math.min(1, dt * 28); }
    if (A.base === 'halflight' && t > .12 && t < .95 && !reloading) {
      // Work the bolt: up, back, forward, down, all inside the one-second shot interval.
      rRack = pulse(t, .14, .3, .76, .93); boltLift = pulse(t, .26, .36, .66, .76); slide = pulse(t, .34, .48, .52, .66) * .09;
      rot.z += .2 * rRack; rot.x += .03 * rRack;
      if (t - dt < .45 && t >= .45) { spitCase(gun, A.kind); ctx.snd('sniper-mechanical', undefined, 0, 0, .55); }
    }

    // The hammer rests cocked over the shoulder; a blow brings it down in a tenth of a second and hauls it back up.
    if (A.base === 'downbeat') { const hitK = t < .07 ? t / .07 : t < .16 ? 1 : 1 - ease(clamp01((t - .16) / .5)); rot.x += .75 * (1 - hitK) * (1 - A.sprint * .6) - .62 * hitK; rot.z += .22 * (1 - hitK) - .1 * hitK; pos.z -= .2 * hitK; pos.y += .02 + .1 * hitK; pos.x -= .1 * hitK; }
    // Melee: a butt strike across the body.
    const melee = f.swing > 0 && A.throwT > .55 && !(A.base === 'downbeat' && t < .5) ? Math.sin(Math.min(1, f.swing) * PI) : 0;
    pos.x -= melee * .09; pos.z -= melee * .14; pos.y += melee * .03; rot.y += melee * .85; rot.z += melee * .4; rot.x += melee * .12;
    // The launcher: the gun goes down and the tube comes up onto the right shoulder, fires, and is put away.
    let rkK = 0;
    if (real && f.rk > 0 && ctx.rules().rocket) { const G = ctx.rules().rocket, all = G.up + G.after, done = all - f.rk, since = G.after - f.rk;
      rkK = Math.min(ease(clamp01(done / (G.up * .85))), ease(clamp01(f.rk / .22)));
      const kick = since > 0 ? Math.exp(-since * 9) : 0;
      tube.visible = true; nose.visible = since <= 0;
      tube.scale.setScalar(.8); tube.position.set(.17 + (1 - rkK) * .1, -.085 - (1 - rkK) * .45 + kick * .012, -.42 + kick * .07 + (1 - rkK) * .15); tube.rotation.set((1 - rkK) * -.9 + kick * .06, .05 + (1 - rkK) * -.25, -.06);
      pos.y -= rkK * .2; pos.x -= rkK * .02; rot.x -= rkK * .7; rot.z += rkK * .35;
    } else if (tube.visible) tube.visible = false;
    // Grenade: the gun drops to the right while the left arm throws.
    const toss = A.throwT < .55 ? pulse(A.throwT, 0, .1, .4, .55) : 0;
    pos.x += toss * .05; pos.y -= toss * .07; rot.x -= toss * .3; rot.z -= toss * .35;

    // Aimed, the gun turns about its rear sight, so sway, bob and the kick's climb never take the sights off the mark.
    { const k = ads * (1 - rk) * (1 - melee) * (1 - toss); if (k > .001) { eul.set(rot.x, rot.y, rot.z); tp.set(0, v.sight, v.sightZ).applyEuler(eul); pos.x -= tp.x * k; pos.y += (v.sight - tp.y) * k; } }
    // For pictures: breaklineCtx.bench = { pos, rot } holds the gun still at a set pose, without the arms.
    if (ctx.bench) { pos.fromArray(ctx.bench.pos); rot.fromArray(ctx.bench.rot); } if (arms) arms.group.visible = !ctx.bench;
    gun.root.position.copy(pos); gun.root.rotation.set(rot.x, rot.y, rot.z);
    gun.root.updateMatrixWorld(true);

    // Moving parts.
    gun.mov.position.set(0, 0, slide);
    if (A.base === 'halflight') { const a = boltLift * .9, y = SCAN ? .134 : v.muzzle[1]; gun.mov.rotation.z = a; gun.mov.position.set(y * Math.sin(a), y * (1 - Math.cos(a)), slide); }
    if (A.base === 'maul') { gun.crane.rotation.z = swing * 1.15; gun.cyl.rotation.z = A.cylTurn; gun.mag.position.set(magX, magY, magZ); }
    else gun.mag.position.set(W?.perShell ? 0 : magX, W?.perShell ? 0 : magY, W?.perShell ? 0 : magZ);
    // The Warden scan includes the seated magazine. Draw the moving insert only during extraction and insertion.
    gun.mag.visible = magShow && (!(SCAN && !REFINISH && A.kind === 'warden') || magY < 0);
    const levA = lev * .95, brkA = brk * .62;
    gun.lev.rotation.x = levA; gun.brk.rotation.x = brkA;
    gun.root.updateMatrixWorld(true);
    if (gun.cloth) { const a = gun.cloth.geometry.attributes.position, b = gun.clothBase; for (let i = 0; i < a.count; i++) { const x = b[i * 3], k = .13 - x; a.array[i * 3 + 2] = Math.sin(now / 130 + x * 22) * k * (.09 + sp * .012); } a.needsUpdate = true; gun.cloth.geometry.computeVertexNormals(); }

    // Hands.
    if (levA) { const [oy, oz] = turnGrip(hold.right.pos, PIVOT.lev, levA, .8); put(R, hold.right, gun.root, 0, oy, oz); }
    else put(R, hold.right, gun.root);
    if (brkA) { const [oy, oz] = turnGrip(hold.left.pos, PIVOT.brk, brkA, 1); put(Lh, hold.left, gun.root, 0, oy, oz); }
    else put(Lh, hold.left, gun.root, 0, 0, A.base === 'breach' ? slide : 0);
    if (rRack > 0) mix(R, hold.rack, gun.root, rRack, boltLift * -.01, boltLift * .02, slide);
    if (lMag > 0) {
      if (W?.perShell) mix(Lh, hold.mag, gun.root, lMag, magX, magY + A.push * .03, -A.push * .07);
      else if (SCAN && !REFINISH && A.kind === 'warden') {
        mix(Lh, hold.mag, gun.root, lMag, magX - .005, magY - .009, magZ - .012);
      } else mix(Lh, hold.mag, gun.root, lMag, magX, magY, magZ);
    }
    if (lRack > 0) mix(Lh, hold.rack, gun.root, lRack, 0, 0, slide);
    // The left hand leaves the gun for the world: flat on the cover it vaults, up onto a ledge and pressing down, out
    // on the floor in a slide and on a hard landing, and pumping as a fist when a pistol is run with.
    if (real && A.base !== 'flag') {
      const mp = f.mp || 0, c = A.climb || 0, busy = 1 - Math.max(lMag, lRack), ph = Math.sin(P.bob);
      const kS = (A.slide || 0) * (1 - ads), kL = clamp01(((f.landT || 0) - .2) / .22) * (1 - ads), kP = v.pistol ? A.sprint : 0;
      let k = 0, fist = false, onWall = false; const kW = clamp01(-(A.wall || 0) * (f.air ? 1 : 3.3)) * (1 - ads);   // a wall on the left: the palm is on it
      if (c > .01 && f.mk) { k = c * (1-ramp(mp,.64,.97));
        if (f.mk === 1 && f.mv === 3) { freeP.set(-.14, -.06 - .2 * mp, -.7 + .4 * mp); freeF.set(-.2, .1, -1); freeC = FLAT; }                     // a dive: the arm goes first
        else if (f.mk === 1) { freeP.set(-.2 - .04 * mp, -.17 - .13 * mp, -.58 + .38 * mp); freeF.set(-.25, .05, -1); freeC = FLAT; }     // the palm on the top; the body passes over it
        else if (f.mk) { const u = ease(clamp01(mp / .75)); freeP.set(-.2, .16 - .5 * u, -.55 + .2 * u); freeF.set(-.15, .15 - .3 * u, -1); freeC = mp < .5 ? HOOK : FLAT; } }   // fingers over the edge, then pressing it down
      else if (kW > .01) { k = kW; onWall = true; wallLeft.set(-1,0,0).applyQuaternion(ctx.camera.quaternion);
        const gap=rayBoxes(ctx.L.boxes,eye.x,eye.y-.18,eye.z,wallLeft.x,wallLeft.y,wallLeft.z,.76).t;
        const phase=P.bob||0;
        k *= 1-ramp(gap,.54,.76);
        freeP.set(-Math.max(.23,Math.min(.47,gap-.05)), -.1+.025*Math.sin(phase), -.49+.085*Math.cos(phase)); freeF.set(-.25, .3, -.92); freeC = FLAT; }
      else if (kS > .01 && kS >= kL) { k = kS; freeP.set(-.36, -.24 + Math.sin(A.t * 37) * .004, -.5); freeF.set(-.55, -.05, -.83); freeC = FLAT; }
      else if (kL > .01) { k = kL; freeP.set(-.24, -.25, -.48); freeF.set(-.2, 0, -1); freeC = FLAT; }
      else if (kP > .01) { k = kP; fist = true; freeP.set(-.21, -.33 + .1 * ph, -.3 - .13 * ph); freeF.set(.1, .45 + .3 * ph, -.85); freeC = FIST; }
      k = ease(clamp01(k)) * busy * (1-ads);
      // Withdraw to the grip through the last known contact on an interrupted move.
      if(k>.001){
        anchor.p.copy(freeP);anchor.f.copy(freeF);anchor.curl=freeC;anchor.wall=onWall;anchor.fist=fist;
      }else if(anchor.weight>.001){
        freeP.copy(anchor.p);freeF.copy(anchor.f);freeC=anchor.curl;onWall=anchor.wall;fist=anchor.fist;
      }
      anchor.weight+=(k-anchor.weight)*(1-Math.exp(-dt*(k>anchor.weight?44:28)));
      k=anchor.weight*busy;
      if (k > .001) { freeF.normalize(); if (fist) freeT.set(.35, 1, .1); else if (onWall) freeT.set(.25, .95, .2); else freeT.set(0, 1, 0).cross(freeF).negate();   // palm down: the thumb to the inside
        Lh.p.lerp(freeP, k); Lh.f.lerp(freeF, k); Lh.t.lerp(freeT, k); if (k > .5) { Lh.curl = freeC; Lh.thumbCurl = fist ? THUMB_IN : THUMB_OUT; } }
    }
    // The left hand under the tube while it is up.
    if (rkK > .01) { freeP.set(.13, -.15, -.5); freeF.set(.35, .2, -.9).normalize(); freeT.set(-.6, .75, 0); Lh.p.lerp(freeP, rkK); Lh.f.lerp(freeF, rkK); Lh.t.lerp(freeT, rkK); if (rkK > .5) { Lh.curl = HOOK; Lh.thumbCurl = THUMB_OUT; } }
    nade.visible = false;
    if (A.throwT < .55) {
      const t = A.throwT, k = pulse(t, 0, .1, .42, .55), arc = ramp(t, .14, .3);
      // Wound back by the ear, then over and forward.
      thrown.set(-.22 + .13 * arc, -.09 + .05 * Math.sin(arc * PI), -.36 - .24 * arc);
      Lh.p.lerp(thrown, k); tf.fromArray(THROW.fingers); tt.fromArray(THROW.thumb); Lh.f.lerp(tf, k); Lh.t.lerp(tt, k); if (k > .5) { Lh.curl = THROW.curl; Lh.thumbCurl = THROW.thumbCurl; }
      if (t < .24) { nade.visible = true; nade.position.copy(Lh.p).add(off.set(.02, .035, -.035)); }
    }
    if (arms) {
      arms.group.updateMatrixWorld(true);
      solve(arms.sides.R, R, dt); solve(arms.sides.L, Lh, dt);
    }
    if (shell) { shellInHand.visible = true; shellInHand.position.copy(Lh.p).add(off.set(A.base === 'drifter' ? -.01 : .052, .045, -.065)); shellInHand.quaternion.copy(gun.root.quaternion); }
    if (shells) for (const [m, x] of [[shellInHand, -.012], [shellInHand2, .012]]) { m.visible = true; m.position.copy(Lh.p).add(off.set(.045 + x, .05, -.05)); m.quaternion.copy(gun.root.quaternion); }

    // Preserve the sight picture at contact. Bring the whole view layer toward
    // the eye uniformly, including both solved arms and any loose magazine.
    // The extra hand span protects extended fingers beyond the wrist target.
    const extent=Math.max(-R.p.z+.21,-Lh.p.z+.21,-v.muzzle[2]-pos.z);
    let clearance=distance<length+.15 ? (distance-.035)/extent : 1;
    // A sight ray can miss a narrow post or the lip of cover beside the gun.
    // Probe each actual grip in its own direction. Keep intentional palm plants.
    if(arms && !ctx.bench && !f.mk && A.base!=='flag'){
      for(let i=0;i<2;i++){
        if(i && anchor.weight>.01)continue;
        const hand=i?Lh:R;
        gripRay.copy(hand.p).addScaledVector(hand.f,.14).applyQuaternion(ctx.camera.quaternion);
        const d=gripRay.length();
        if(d<.05)continue;
        gripRay.multiplyScalar(1/d);
        const hit=rayBoxes(ctx.L.boxes,eye.x,eye.y,eye.z,gripRay.x,gripRay.y,gripRay.z,d+.07);
        if(hit.t<d+.07)clearance=Math.min(clearance,(hit.t-.065)/d);
      }
    }
    if(clearance<1){
      const scale=Math.max(.12,clearance);
      rig.scale.setScalar(scale);
      R.p.multiplyScalar(scale); Lh.p.multiplyScalar(scale);
    }
    // Flash and, after a long burst, a wisp off the muzzle.
    A.flash -= dt; flash.visible = A.flash > 0;
    muzzle.fromArray(v.muzzle).applyMatrix4(gun.root.matrixWorld);
    if (flash.visible) { flash.position.copy(muzzle); }
    A.heat = Math.max(0, A.heat - dt * .45); puffIn -= dt;
    A.glint = Math.max(0, (A.glint || 0) - dt / .085); flashU.value.set(muzzle.x, muzzle.y + .015, muzzle.z - .05, A.glint * A.glint * (v.flash || 1) * 1.6); teamU.value.setHex(ctx.TEAM[f.team].color);
    if (ctx.fx && A.heat > .6 && A.sinceFire > .1 && puffIn <= 0 && !f.flag) {
      // The wisp is left in the world where the muzzle was (the gun's lens is narrower than the world's, hence the scale).
      puffIn = .07; const k = Math.tan(ctx.camera.fov * PI / 360) / Math.tan(ctx.viewCam.fov * PI / 360);
      wm.set(muzzle.x * k, muzzle.y * k, muzzle.z - .02).applyMatrix4(ctx.camera.matrixWorld);
      ctx.fx.smoke(wm.x, wm.y, wm.z, (Math.random() - .5) * .12, .2 + Math.random() * .14, (Math.random() - .5) * .12, .05 + Math.random() * .03, 1.3, .8, .3 * Math.min(1, A.heat));
    } else if (A.heat > .75 && A.sinceFire > .12 && puffIn <= 0 && !f.flag) { puffIn = .09; const q = puffs[puffAt++ % puffs.length]; q.life = .9; q.s.visible = true; q.s.position.copy(muzzle); q.s.position.x += (Math.random() - .5) * .012; }
  }
  const CLICK = { warden: 'pistol-mechanical', stinger: 'smg-mechanical', lancer: 'rifle-mechanical', halflight: 'sniper-mechanical', breach: 'pump-mechanical',
    hornet: 'smg-mechanical', vesper: 'smg-mechanical', quill: 'pistol-mechanical', maul: 'pistol-mechanical', sentry: 'rifle-mechanical', drifter: 'sniper-mechanical', cleaver: 'pump-mechanical' };
  hooks.on('frame', frame);
  // An empty gun with no rounds left: its own recorded click.
  ctx.dryClick = kind => ctx.snd(CLICK[baseOf(kind)].replace('mechanical', 'dry'), undefined, 0, 0, .7);
  // Fetch every sound before the first shot needs it (the sound library loads a group the first time it is asked for).
  hooks.on('round', () => { for (const k of ['reload-mag', 'shell-drop', 'pump-rack', 'weapon-switch', 'cloth-move', 'casing', ...Object.values(CLICK)]) ctx.snd(k, undefined, 0, 0, 0); });

  // ------------------------------------------------------------ fetch, then warm every shader and texture
  const loader = new window.ShowroomGLTFLoader(), base = new URL('../models/combat/', import.meta.url).href;
  function warm() {
    const temp = new T.Group(); for (const k of KINDS()) if (have(k)) { const floor = template(k).clone(); floor.material = fPaint; temp.add(template(k, 0).clone(), template(k, 1).clone(), template(k).clone(), floor); }
    ctx.scene.add(temp);
    try {
      ctx.renderer.compile(ctx.scene, ctx.camera); ctx.renderer.compile(ctx.viewScene, ctx.viewCam);
      ctx.viewScene.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) for (const t of [m.map, m.normalMap, m.envMap]) if (t) ctx.renderer.initTexture(t); });
    } catch { }
    ctx.scene.remove(temp);
    // compile() makes the programs but leaves the guns' vertex buffers for their first draw, which made the first switch to
    // each gun a 15-25 ms frame. Draw every held gun once now (all shown, culling off) so a switch only flips visibility.
    const shown = [], culled = [];
    for (const g of guns.values()) if (!g.root.visible) { g.root.visible = true; shown.push(g.root); }
    rig.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
    const off = new T.WebGLRenderTarget(8, 8); // drawn off screen, so the pile of guns is never shown
    try { const t = ctx.renderer.getRenderTarget(); ctx.renderer.setRenderTarget(off); ctx.renderer.render(ctx.viewScene, ctx.viewCam); ctx.renderer.setRenderTarget(t); } catch { }
    off.dispose();
    for (const o of culled) o.frustumCulled = true;
    for (const r of shown) r.visible = false;
  }
  ctx.gunsReady = Promise.allSettled([
    loader.loadAsync(base + 'arms_tactical_lite.glb').then(setupArms),
    ...(SCAN ? KINDS().filter(k => FILES[k]) : []).map(async kind => {
      const gltf = await loader.loadAsync(base + FILES[kind]);
      scans.set(kind, { parts: split(kind, gltf.scene), low: null });
      const g = guns.get(kind); buildHeld(g);
      for (let i = waiting.length - 1; i >= 0; i--) { const q = waiting[i]; if (q.kind === kind) { fill(q.g, kind, q.team); waiting.splice(i, 1); } }
      for (const team of [0, 1, undefined]) template(kind, team);
    }),
  ]).then(results => { for (const r of results) if (r.status === 'rejected') console.warn('[breakline] a weapon model did not load', r.reason); warm(); });
}
