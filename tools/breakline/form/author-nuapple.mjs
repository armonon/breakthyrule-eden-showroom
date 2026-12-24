// node tools/breakline/form/author-nuapple.mjs
// Writes assets/breakline/form/nuapple.level.json: the Nu Apple map as a Form Studio level document (format
// "form-level" v1, see Form's app/level-document.ts). The document is the source of the map's look: open it in Form,
// edit its ops, and rebuild the GLB with tools/breakline/form/build-glb.mjs. This script is how its first version was
// laid out; rerun it only to start the look over from the layout (it overwrites hand edits).
//
// The look follows docs/breakline/3-map.md point 5: cream plaster, dark cobble, brass edges, plain at body height and
// the detail above 3 m (upper storeys with real windows, cornices, arches, the balustrade, the lit gateway). The shop
// fronts at street level, their neon name boards, blades, posters, bunting and props stay the game's own
// (map-street.js, map-life.js); this document lights them: every lamp, shop window, neon board and bulb string the
// game draws has a light here at the same spot, so the baked light falls where the game shows its sources.
//
// The layout is point-symmetric: the west half (and the centre) is authored, each op referring to boxes by their
// bounds, and every west op is turned 180° about the centre for the east half.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const layout = JSON.parse(readFileSync(resolve(root, 'assets/breakline/form/nuapple-layout.json'), 'utf8'));
const out = resolve(root, 'assets/breakline/form/nuapple.level.json');
const BAY_X = 22.2, B = { minX: -27, maxX: 27, minZ: -17, maxZ: 17 };

// ------------------------------------------------------------------ mirroring
const keyOf = ([x0, x1, y0, y1, z0, z1]) => [x0, x1, y0, y1, z0, z1].map(v => (+v).toFixed(3)).join(',');
const parse = key => key.split(',').map(Number);
const mirrorKey = key => { const [x0, x1, y0, y1, z0, z1] = parse(key); return keyOf([-x1, -x0, y0, y1, -z1, -z0]); };
const FACE = { north: 'south', south: 'north', east: 'west', west: 'east', top: 'top', bottom: 'bottom' };
const turn = p => [-p[0], p[1], -p[2]];
const turn2 = p => [-p[0], -p[1]];
function mirrorOp(op) {
  const o = structuredClone(op);
  if (o.on) { o.on.item = mirrorKey(o.on.item); o.on.face = FACE[o.on.face]; if (o.on.frame?.origin) { o.on.frame.origin = turn(o.on.frame.origin); for (const k of ['u', 'n']) if (o.on.frame[k]) o.on.frame[k] = turn(o.on.frame[k]); } }
  if (o.item) o.item = mirrorKey(o.item);
  for (const k of ['base', 'from', 'to', 'origin', 'position', 'climb', 'bracket']) if (o[k]) o[k] = turn(o[k]);
  if (o.min && o.max && o.op === 'box') { const a = turn(o.min), b = turn(o.max); o.min = [Math.min(a[0], b[0]), a[1], Math.min(a[2], b[2])]; o.max = [Math.max(a[0], b[0]), b[1], Math.max(a[2], b[2])]; }
  if (o.op === 'paving') { const a = turn2(o.min), b = turn2(o.max); o.min = [Math.min(a[0], b[0]), Math.min(a[1], b[1])]; o.max = [Math.max(a[0], b[0]), Math.max(a[1], b[1])]; }
  if (o.points && o.op === 'kerb') o.points = o.points.map(turn2);
  if (o.textEast) { o.text = o.textEast; o.color = o.colorEast; }   // the east half's sign names its own shop
  return o;
}

const boxes = layout.boxes.filter(b => b.kind !== 'barrier');
const centre = b => [(b.min[0] + b.max[0]) / 2, (b.min[2] + b.max[2]) / 2];
const west = b => { const [x, z] = centre(b); return x < -1e-6 || (Math.abs(x) < 1e-6 && z < -1e-6); };
const find = (tag, test = () => true) => boxes.filter(b => b.tag === tag && west(b) && test(b));
const one = (tag, test) => { const list = find(tag, test); if (list.length !== 1) throw new Error(`${tag}: ${list.length} matches`); return list[0]; };

const half = [], centreOps = [];
const op = o => half.push(o);
const mid = o => centreOps.push(o);

// ------------------------------------------------------------------ the street floor
// Paving over the whole play space, in 9 m tiles (lightmap charts stay small); kerbs along the arcade's colonnade, the
// stair foot and the bays' pavilions (5 cm: the collision floor is flat, so a foot never visibly sinks into a kerb).
mid({ op: 'paving', min: [B.minX, B.minZ], max: [B.maxX, B.maxZ], cell: 9, material: 'cobble' });
op({ op: 'kerb', points: [[-17.3, -10.85], [-0.7, -10.85]], height: 0.05, width: 0.3, side: -1, material: 'stone', gutter: 0.22 });
op({ op: 'kerb', points: [[-22.2, -4.75], [-22.2, 4.75]], height: 0.05, width: 0.25, side: 1, material: 'stone' });

// ------------------------------------------------------------------ the long walls: upper storeys over the shops
// map-street.js puts a shop on every 4.44 m bay between the corner buildings; its upper floor had two painted windows
// at u = ±0.2 w, 4.75–6.05 m. Here they are real windows (lit or dark), with reveals, sills and glazing bars.
const shopsAlong = (from, to) => { const n = Math.max(1, Math.round((to - from) / 4.5)), w = (to - from) / n; return Array.from({ length: n }, (_, i) => ({ c: from + (i + .5) * w, w })); };
const windowsOn = [], storeys = [];   // every upper window: [item, face, s] (grime under each, in the dressing below)
let lit = 7; const litNext = () => ((lit = (lit * 16807) % 2147483647) % 4) !== 0;
function upperStorey(item, face, alongToS, from, to, extra = []) {
  const openings = [];
  for (const { c, w } of shopsAlong(from, to)) for (const k of [-.2, .2]) openings.push({ kind: 'window', s: +(alongToS(c + k * w) - .45).toFixed(3), t: 4.75, w: .9, h: 1.3, lit: litNext() });
  op({ op: 'facade', on: { item, face }, s0: Math.min(alongToS(from), alongToS(to)), s1: Math.max(alongToS(from), alongToS(to)), t0: 0, t1: 7, openings: [...openings, ...extra] });
  for (const o of openings) windowsOn.push([item, face, o.s, o.t]);
  storeys.push([item, face, Math.min(alongToS(from), alongToS(to)), Math.max(alongToS(from), alongToS(to))]);
  const s0 = Math.min(alongToS(from), alongToS(to)), s1 = Math.max(alongToS(from), alongToS(to));
  op({ op: 'band', on: { item, face }, s0, s1, t: 4.42, profile: 'string', material: 'stone' });
  // Pilasters at the seams between the shops (the game hangs its drainpipe on each): 7 cm proud of the wall, with a
  // stone base and capital, so the long wall is a row of bays with depth at eye level and not one flat sheet.
  for (const { c, w } of shopsAlong(from, to)) for (const seam of [c - w / 2, c + w / 2]) {
    const m = alongToS(seam), a = Math.max(s0, m - .2), b = Math.min(s1, m + .2); if (b - a < .1) continue;
    op({ op: 'frameBox', on: { item, face }, s0: +a.toFixed(3), s1: +b.toFixed(3), t0: 0, t1: 4.42, d0: 0, d1: .07, material: 'plaster', skip: ['back', 'top', 'bottom'] });
    op({ op: 'frameBox', on: { item, face }, s0: +(a - .03).toFixed(3), s1: +(b + .03).toFixed(3), t0: 0, t1: .38, d0: 0, d1: .088, material: 'stone', skip: ['back', 'bottom'] });
    op({ op: 'frameBox', on: { item, face }, s0: +(a - .03).toFixed(3), s1: +(b + .03).toFixed(3), t0: 4.2, t1: 4.42, d0: 0, d1: .1, material: 'stone', skip: ['back', 'top'] });
  }
  op({ op: 'band', on: { item, face }, s0, s1, t: 6.52, profile: 'cornice', scale: 1.15, material: 'plaster' });
  op({ op: 'band', on: { item, face }, s0, s1, t: 6.95, profile: 'coping', material: 'brass' });
}
const north = one('edge', b => b.max[2] <= -17 + 1e-6);   // the long wall on the north side (its face into the street is "south")
upperStorey(keyOf([north.min[0], north.max[0], 0, 7, north.min[2], north.max[2]]), 'south', x => x + 28, -BAY_X, BAY_X);
op({ op: 'box', min: [-BAY_X, 7, -18], max: [BAY_X, 7.02, -17], material: 'roof' });
// The corner buildings by the west bay: shop fronts on their street faces, and a face over each launch deck.
for (const q of [-1, 1]) {
  const b = one('front', x => Math.sign(x.min[2] + x.max[2]) === q);
  const item = keyOf([b.min[0], b.max[0], 0, 7, b.min[2], b.max[2]]);
  // East face: s runs from z = max to z = min.
  upperStorey(item, 'east', z => b.max[2] - z, q < 0 ? B.minZ : 4.6, q < 0 ? -4.6 : B.maxZ);
  // The face over the deck (north building: its south face; south building: its north face), x from -27 to -22.2.
  const deckFace = q < 0 ? 'south' : 'north', sOf = x => (deckFace === 'south' ? x - b.min[0] : b.max[0] - x);
  op({ op: 'facade', on: { item, face: deckFace }, openings: [
    { kind: 'window', s: +(sOf(-25.9) - .45).toFixed(3), t: 2.6, w: .9, h: 1.3, lit: q < 0 }, { kind: 'window', s: +(sOf(-23.6) - .45).toFixed(3), t: 2.6, w: .9, h: 1.3, lit: false },
    { kind: 'window', s: +(sOf(-25.9) - .45).toFixed(3), t: 4.75, w: .9, h: 1.3, lit: false }, { kind: 'window', s: +(sOf(-23.6) - .45).toFixed(3), t: 4.75, w: .9, h: 1.3, lit: q > 0 }] });
  for (const [t, profile, material, scale] of [[4.42, 'string', 'stone', 1], [6.52, 'cornice', 'plaster', 1.15], [6.95, 'coping', 'brass', 1]]) op({ op: 'band', on: { item, face: deckFace }, t, profile, material, scale });
  op({ op: 'box', min: [b.min[0], 7, b.min[2]], max: [b.max[0], 7.02, b.max[2]], material: 'roof' });
}
// Behind the west deck: a low parapet (the game's box there is a 7 m wall nobody sees above the parapet).
op({ op: 'box', min: [-28, 0, -4.6], max: [-27, 2.9, 4.6], material: 'stone', skip: ['bottom'] });
op({ op: 'box', min: [-28.06, 2.9, -4.66], max: [-26.94, 2.98, 4.66], material: 'brass', skip: ['bottom'] });

// ------------------------------------------------------------------ the arcade: roof, colonnade, arches
const arcade = one('arcade');
op({ op: 'block', item: arcade.key, material: 'plaster', top: 'roof', cap: 'brass' });
const columns = find('column').sort((a, b) => a.min[0] - b.min[0]);
for (const c of columns) op({ op: 'block', item: c.key, material: 'plaster', plinth: 'dark', cap: 'brass' });
// Segmental arches between the columns, hung from the roof's front edge (2.3 m up at the springing, so the drawn
// stone never comes below a standing head where the game has no box).
const frontFrame = { origin: [arcade.min[0], 0, arcade.max[2]] };
for (let i = 0; i + 1 < columns.length; i += 1) {
  const s0 = columns[i].max[0] - arcade.min[0], s1 = columns[i + 1].min[0] - arcade.min[0];
  op({ op: 'arch', on: { item: arcade.key, face: 'south', frame: frontFrame }, s0: +s0.toFixed(3), s1: +s1.toFixed(3), spring: 2.3, top: 3, rise: .6, depth: .6, segments: 14, material: 'plaster', trim: 'brass', keystone: 'stone' });
}
// A warm neon line along the arcade's fascia.
op({ op: 'neon', on: { item: arcade.key, face: 'south' }, points: [[.6, .12], [15.4, .12]], color: '#ffcf7a', d: .04, light: { intensity: .7 } });

// ------------------------------------------------------------------ the walkway: deck on iron piers, stair, balustrades
const walkway = one('walkway');
op({ op: 'block', item: walkway.key, material: 'wood', top: 'wood', cap: 'brass' });
for (const p of find('pier')) op({ op: 'block', item: p.key, material: 'iron', cap: 'brass' });
op({ op: 'stairs', origin: [-18.2, 0, 12.2], climb: [1, 0, 0], width: 2.4, steps: 7, run: .6, rise: 3, material: 'wood', nosing: 'brass', side: 'dark' });
op({ op: 'box', min: [-14.02, 0, 9.8], max: [-14, 3, 12.2], material: 'dark', skip: ['bottom', 'top'] });
// The parapets are balustrades: a stone base, iron balusters and a brass handrail, inside the game's 1.1 m box.
for (const p of find('parapet')) {
  const z = (p.min[2] + p.max[2]) / 2;
  op({ op: 'box', min: [p.min[0], 3, p.min[2]], max: [p.max[0], 3.16, p.max[2]], material: 'stone', skip: ['bottom'] });
  op({ op: 'railing', from: [p.min[0] + .03, 3.16, z], to: [p.max[0] - .03, 3.16, z], height: .88, postEvery: 1.1, balusterEvery: .14, rail: 'brass', post: 'iron' });
}
op({ op: 'block', item: one('endsign').key, material: 'dark', cap: 'brass' });
// A neon frame round the walkway's end sign (the game draws its "NU APPLE" board on both faces).
for (const face of ['east', 'west']) op({ op: 'neon', on: { item: one('endsign').key, face }, points: [[.15, .6], [3.05, .6], [3.05, 1.8], [.15, 1.8], [.15, .6]], color: '#ffb347', d: .03, light: { intensity: .7 } });

// ------------------------------------------------------------------ walls, booths and blocks in the street
for (const tag of ['bill', 'screen']) for (const b of find(tag)) op({ op: 'block', item: b.key, material: 'plaster', plinth: 'dark', cap: 'brass' });
for (const tag of ['booth', 'kiosk', 'tower', 'stall']) for (const b of find(tag)) op({ op: 'block', item: b.key, material: 'plaster', top: 'wood', plinth: 'dark', cap: 'brass' });
for (const b of find('bench')) op({ op: 'block', item: b.key, material: 'wood', cap: 'brass' });
for (const b of find('plinth')) op({ op: 'block', item: b.key, material: 'stone', plinth: 'dark', cap: 'brass' });
for (const b of find('rail')) op({ op: 'block', item: b.key, material: 'stone', cap: 'brass' });
for (const b of find('shed')) op({ op: 'block', item: b.key, material: 'wood', top: 'roof', cap: 'dark' });
op({ op: 'block', item: one('roofdeck').key, material: 'stone', top: 'wood', cap: 'brass' });
// The big plastered blocks are built up like piers instead of flat boxes: corner strips and strips at the seams between
// the game's banners (1.15 m wide, hung from 1.5 m to 3.8 m: map-nuapple.js postOn), a skirting over the plinth, a stone
// rail closing a sunk panel below the banners, and a stone course at the top. All of it is PROUD (3 cm) at most, so no
// shoulder catches on it; bullet holes are lifted onto it by impacts.js.
const PROUD = .03;
function pier(b, { strip = .2, rail = 1.32, course = b.max[1] - .19, cells = () => 1 } = {}) {
  for (const face of ['north', 'south', 'east', 'west']) {
    const alongX = face === 'north' || face === 'south', w = alongX ? b.max[0] - b.min[0] : b.max[2] - b.min[2], e = alongX ? PROUD : 0, n = cells(w), on = { item: b.key, face };
    const bar = (s0, s1, t0, t1, material, skip = ['back']) => op({ op: 'frameBox', on, s0: +s0.toFixed(3), s1: +s1.toFixed(3), t0: +t0.toFixed(3), t1: +t1.toFixed(3), d0: 0, d1: PROUD, material, skip });
    bar(-e, strip, .25, course, 'plaster', ['back', 'bottom', 'top']); bar(w - strip, w + e, .25, course, 'plaster', ['back', 'bottom', 'top']);
    const seams = [strip]; for (let i = 1; i < n; i += 1) { const m = w * i / n; bar(m - .11, m + .11, .25, course, 'plaster', ['back', 'bottom', 'top']); seams.push(m - .11, m + .11); } seams.push(w - strip);
    for (let i = 0; i < seams.length; i += 2) { const s0 = seams[i], s1 = seams[i + 1]; if (s1 - s0 < .25) continue; bar(s0, s1, .25, .42, 'stone', ['back', 'bottom', 'ends']); if (rail) bar(s0, s1, rail, rail + .09, 'stone', ['back', 'ends']); }
    bar(-e, w + e, course, course + .16, 'stone', ['back']);
  }
}
for (const tag of ['bill', 'screen']) for (const b of find(tag)) pier(b, { strip: .17, cells: w => Math.max(1, Math.floor(w / 1.6)) });
for (const b of find('tower')) pier(b, { strip: .2, rail: .82, course: 2.82 });

// The gateway: two posts with brass bands, the beam over the flag with a neon frame round its sign on both faces.
const post = one('gatepost');
op({ op: 'block', item: post.key, material: 'plaster', plinth: 'dark', cap: 'brass' });
for (const face of ['north', 'south', 'east', 'west']) op({ op: 'band', on: { item: post.key, face }, t: 3.1, profile: 'trim', material: 'brass', s0: -.04, s1: .94 });
const arch = boxes.find(b => b.tag === 'arch');
mid({ op: 'block', item: arch.key, material: 'dark', cap: 'brass' });
for (const face of ['east', 'west']) mid({ op: 'neon', on: { item: arch.key, face }, points: [[2.1, -.12], [11.3, -.12], [11.3, 1.32], [2.1, 1.32], [2.1, -.12]], color: '#ffb347', d: .04, light: { intensity: 2.2 } });

// ------------------------------------------------------------------ light: where the game draws a source, a light here
// Gas lamps against the long walls (map-street.js lamps8), lanterns 3.65 m up, 0.2 m off the wall.
for (const [x, z] of [[-20.2, -16.8], [-3.9, -16.8], [-20.2, 16.8], [-4.3, 16.8]]) op({ op: 'lamp', base: [x, 0, z], height: 3.65, intensity: 11, kelvin: 2000 });
// The shops (map-nuapple.js order): each lit window throws a warm pool, each neon board its trade's colour.
const TRADE_NEON = ['#ffcf7a', '#ff7b5c', '#7bd8ff', '#e47bff', '#ffd35c', '#9dffb0', '#ffe066', '#ffb877'];
let shop = 0;
const shopLights = (x, z, nx, nz) => {
  const k = shop++ % 8;
  mid({ op: 'light', position: [+(x + nx * .7).toFixed(3), 1.35, +(z + nz * .7).toFixed(3)], color: '#ffbf78', intensity: 1.5, radius: .3 });
  const under = boxes.some(b => b.tag === 'arcade' && x + nx > b.min[0] && x + nx < b.max[0] && z + nz > b.min[2] && z + nz < b.max[2]);   // under the arcade the light hangs below its roof, not inside it
  mid({ op: 'light', position: [+(x + nx * .65).toFixed(3), under ? 2.5 : 3.5, +(z + nz * .65).toFixed(3)], color: TRADE_NEON[k], intensity: 1.5, radius: .35 });
};
for (const s of [-1, 1]) {
  for (const { c } of shopsAlong(-BAY_X, BAY_X)) shopLights(c, s * 17, 0, -s);
  for (const q of [-1, 1]) for (const { c } of shopsAlong(q < 0 ? B.minZ : 4.6, q < 0 ? -4.6 : B.maxZ)) shopLights(s * BAY_X, c, -s, 0);
}
// Lanterns on the gateway posts (map-street.js gatepost: a globe 0.95 m over each 5.2 m post).
for (const z of [-7.15, 7.15]) mid({ op: 'light', position: [0, 6.15, z], color: '#ffd9a0', intensity: 5, radius: .2 });
// Bulbs under the arcade roof (map-nuapple.js: every 3.7 m along, 3 m across). A bake light stands at least 0.45 m off
// any surface (lower than the bulb it stands for): closer, it burns a blocky patch a texel or two wide into the wall.
for (let x = arcade.min[0] + 2; x < arcade.max[0] - 1; x += 3.7) for (let z = arcade.min[2] + 1.5; z < arcade.max[2]; z += 3) op({ op: 'light', position: [+x.toFixed(3), 2.5, +z.toFixed(3)], color: '#ffe0a0', intensity: 1.3, radius: .15 });
// Bulb strings over the street (map-nuapple.js string()): a light every 4 m along each sagging span.
const stringLights = (a, b, sag) => {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(len / 3));
  for (let i = 0; i < n; i += 1) { const k = (i + .5) / n; mid({ op: 'light', position: [+(a[0] + (b[0] - a[0]) * k).toFixed(3), +(a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k) - .1).toFixed(3), +(a[2] + (b[2] - a[2]) * k).toFixed(3)], color: '#ffd29a', intensity: 1.1, radius: .1 }); }
};
for (const s of [-1, 1]) {
  for (const x of [4, 9.5, 15]) stringLights([s * x, 7.8, -16.9], [s * (x + 2), 7.6, 16.9], 1.1);
  stringLights([s * .4, 6.2, s * 6.7], [s * 12, 7.8, s * 16.9], .4);
}

// The bulb on each kiosk's corner (map-street.js newsRack) and a lamp's worth of light under each stall and booth's
// fringe, so the things that stand in the street carry their own small warm pools.
for (const b of find('kiosk')) op({ op: 'light', position: [+(b.min[0] + .12).toFixed(3), +(b.max[1] + .4).toFixed(3), +(b.min[2] + .12).toFixed(3)], color: '#ffd9a0', intensity: 1.1, radius: .12 });
for (const tag of ['stall', 'booth']) for (const b of find(tag)) for (const s of [-1, 1]) {
  const alongX = b.max[0] - b.min[0] > b.max[2] - b.min[2], cx = (b.min[0] + b.max[0]) / 2, cz = (b.min[2] + b.max[2]) / 2;
  op({ op: 'light', position: [+(alongX ? cx : s < 0 ? b.min[0] - .35 : b.max[0] + .35).toFixed(3), +(b.max[1] - .15).toFixed(3), +(alongX ? (s < 0 ? b.min[2] - .35 : b.max[2] + .35) : cz).toFixed(3)], color: '#ffc98a', intensity: .5, radius: .15 });
}

// ------------------------------------------------------------------ dressing (docs/breakline/8-realism-plan.md, phase 4)
// Props from Form's level kit (app/level-props.ts), all where nobody stands or shoots through: neon rooftop signs with
// Nu Apple's own shop names over the walls, crates, drums, barrels, chimneys and water tanks on the roofs, posters
// pasted flat on walls and posts, grime under sills and cornices and at the foot of what stands in the street, and
// lanterns over the launch decks. Nothing here is solid: posters and grime lie on faces (under 1 cm), everything else
// is at 7 m or more, or 5 m over a deck. The layout's boxes still decide every step and shot.
const SIGN = { 'APPLE PAWN': '#ffcf7a', 'NOODLE BAR': '#ff7b5c', RECORDS: '#7bd8ff', 'PENNY ARCADE': '#e47bff', 'MADAME FORTUNE': '#ffd35c', 'ALL-NITE DINER': '#9dffb0', 'THE BIJOU': '#ffe066', 'CAFE 1893': '#ffb877' };
// A rooftop sign: neon letters on a dark raceway on iron posts, high over a roof's back edge so it reads over the heads
// of the onlookers who stand on the roofs (map-life.js: along the long walls' tops and in two rows on the corner roofs).
// The east half's copy names the shop under it there (textEast), in that shop's colour (colorEast).
const SIGN_T = 8.95;
function roofSign(item, face, inset, s, text, textEast, size, postAt) {
  op({ op: 'neonText', on: { item, face, inset }, text, textEast, s, t: SIGN_T, size, color: SIGN[text], colorEast: SIGN[textEast], align: 'center', d: .12, board: 'iron', light: { intensity: 1.7 } });
  for (const p of postAt) op({ op: 'box', min: [p[0] - .05, 7, p[1] - .05], max: [p[0] + .05, SIGN_T - size * .3, p[1] + .05], material: 'iron', skip: ['bottom'] });
}
{
  const nk = north.key;   // north wall, street face 'south' (s = x + 28); the sign at its back edge, z = -17.95
  const z = -17.93;
  roofSign(nk, 'south', -.95, -16.5 + 28, 'NOODLE BAR', 'APPLE PAWN', .85, [[-19, z], [-14, z]]);
  roofSign(nk, 'south', -.95, -6.66 + 28, 'PENNY ARCADE', 'THE BIJOU', .85, [[-10, z], [-3.3, z]]);
  roofSign(nk, 'south', -.95, 2.8 + 28, 'ALL-NITE DINER', 'MADAME FORTUNE', .7, [[-.6, z], [6.2, z]]);
  roofSign(nk, 'south', -.95, 11.4 + 28, 'CAFE 1893', 'RECORDS', .85, [[8.9, z], [13.9, z]]);
  for (const q of [-1, 1]) {   // the corner buildings' roofs: at the back, x = -26.85 (east face: s = z1 - z)
    const b = one('front', x => Math.sign(x.min[2] + x.max[2]) === q), x = -26.88;
    roofSign(b.key, 'east', x - b.max[0], 6.2, q < 0 ? 'RECORDS' : 'ALL-NITE DINER', q < 0 ? 'CAFE 1893' : 'MADAME FORTUNE', q < 0 ? .85 : .75, [[x, b.max[2] - 3.2], [x, b.max[2] - 9.2]]);
  }
}
// Rooftop clutter on the corner buildings (roof at 7.02), between the onlookers' rows (x -23.9 and -25.4, every 2.5 m
// from z ±6 to ±16) and in front of the signs.
const R = 7.02;
for (const q of [-1, 1]) {
  op({ op: 'tank', base: [-24.65, R, q * 14.75], radius: .68, height: 1.5, legs: 1.25 });
  op({ op: 'crate', base: [-24.65, R, q * 9.75], size: [.85, .85, .85], yaw: .2 * q });
  op({ op: 'crate', base: [-24.65, R + .85, q * 9.75], size: [.62, .55, .62], yaw: .6 });
  op({ op: 'crate', base: [-24.6, R, q * 7.25], size: [.8, .7, .75], yaw: -.3 });
  op({ op: 'barrel', base: [-25.95, R, q * 12.25], kind: 'drum', radius: .28, height: .86 });
  op({ op: 'barrel', base: [-26.15, R, q * 11.7], kind: 'drum', radius: .28, height: .86 });
  op({ op: 'barrel', base: [-22.9, R, q * 5.3], radius: .3, height: .88 });
}
// Chimney stacks with pots: at the corner roofs' street edge and at the long walls' ends, clear of the onlookers.
const stack = (x, z, h, w = .7, d = .6) => {
  op({ op: 'box', min: [x - w / 2, 7, z - d / 2], max: [x + w / 2, 7 + h, z + d / 2], material: 'stone', skip: ['bottom'] });
  op({ op: 'box', min: [x - w / 2 - .05, 7 + h, z - d / 2 - .05], max: [x + w / 2 + .05, 7 + h + .1, z + d / 2 + .05], material: 'dark', skip: ['bottom'] });
  for (const k of [-1, 1]) op({ op: 'cylinder', base: [x + k * w * .22, 7 + h + .1, z], height: .38, bottom: .1, top: .08, sides: 8, material: 'roof' });
};
stack(-22.9, -16.2, 1.5); stack(-22.9, 16.2, 1.3); stack(-21.6, -17.55, 1.2, .8, .6); stack(21.6, -17.55, 1.4, .8, .6);
// Lanterns over the launch decks: on the corner buildings' faces over the deck, 5.3 m up (well over a jump from the deck).
op({ op: 'lamp', base: [-24.75, 0, -4.6], bracket: [0, 0, 1], height: 5.3, intensity: 5, kelvin: 2100 });
op({ op: 'lamp', base: [-24.75, 0, 4.6], bracket: [0, 0, -1], height: 5.3, intensity: 5, kelvin: 2100 });

// Posters: an atlas of eight playbills (the game draws it: map-nuapple.js POSTERS), 4 across and 2 down.
const cell = i => [(i % 4) / 4, (i % 4 + 1) / 4, 1 - ((i / 4 | 0) + 1) / 2, 1 - (i / 4 | 0) / 2];
let bill = 0;
const paste = (item, face, s, t, w, h, tilt = 0) => op({ op: 'poster', on: { item, face }, s, t, w, h, cell: cell(bill++ % 8), tilt });
for (const q of [-1, 1]) {   // the faces over each deck, between the windows
  const b = one('front', x => Math.sign(x.min[2] + x.max[2]) === q), face = q < 0 ? 'south' : 'north', sOf = x => (face === 'south' ? x - b.min[0] : b.max[0] - x);
  paste(b.key, face, sOf(q < 0 ? -25.2 : -24.3), 2.35, .9, 1.25, q * .02);
  paste(b.key, face, sOf(q < 0 ? -26.2 : -23.3) - .25, 1.95, .5, .6, -q * .045);
}
columns.forEach((c, i) => { if (i % 2 === 0) paste(c.key, 'south', .06, 1.25, .48, .7, i % 4 ? .03 : -.03); });
const shed = one('shed'), tower = one('tower'), gate = one('gatepost');
paste(shed.key, 'north', .25, 1.2, .9, 1.3, .015); paste(shed.key, 'east', .5, 1.4, .9, 1.3, -.02);
paste(tower.key, 'south', .3, 1.1, .8, 1.15, -.02); paste(tower.key, 'south', 1.3, 1.2, .8, 1.15, .025); paste(tower.key, 'west', .8, 1.0, .8, 1.15, .01);
paste(gate.key, 'north', .15, 1.2, .7, 1, .02); paste(gate.key, 'south', .15, 1.15, .7, 1, -.015);

// Grime: under every upper window and the cornice, splashback over the decks, and at the foot of what stands in the
// street (the game multiplies it, with a streak texture, over what is drawn).
for (const [item, face, s, t] of windowsOn) op({ op: 'grime', on: { item, face }, s0: s - .05, s1: s + .95, t0: 4.5, t1: t - .02, strength: .38, fade: 'down' });
for (const [item, face, s0, s1] of storeys) op({ op: 'grime', on: { item, face }, s0, s1, t0: 6.0, t1: 6.48, strength: .3, fade: 'down' });
for (const q of [-1, 1]) {
  const b = one('front', x => Math.sign(x.min[2] + x.max[2]) === q), face = q < 0 ? 'south' : 'north';
  op({ op: 'grime', on: { item: b.key, face }, s0: 0, s1: b.max[0] - b.min[0], t0: 1.8, t1: 2.4, strength: .42, fade: 'up' });
  op({ op: 'grime', on: { item: b.key, face }, s0: 0, s1: b.max[0] - b.min[0], t0: 6.0, t1: 6.48, strength: .3, fade: 'down' });
}
const foot = (b, h = .7, k = .42) => { for (const face of ['north', 'south', 'east', 'west']) { const w = face === 'north' || face === 'south' ? b.max[0] - b.min[0] : b.max[2] - b.min[2]; op({ op: 'grime', on: { item: b.key, face }, s0: 0, s1: w, t0: 0, t1: h, strength: k, fade: 'up' }); } };
for (const c of columns) foot(c, .8, .45);
for (const b of [gate, shed, tower, one('stall'), ...find('booth'), ...find('kiosk'), ...find('plinth')]) foot(b, .55, .38);

const ops = [...centreOps, ...half, ...half.map(mirrorOp)].map(o => { const c = { ...o }; delete c.textEast; delete c.colorEast; return c; });
const covers = ['floor', 'walls', 'lamps', 'upper', 'arcade', 'column', 'walkway', 'pier', 'stair', 'parapet', 'endsign', 'bill', 'screen', 'booth', 'kiosk', 'tower', 'stall', 'bench', 'plinth', 'rail', 'shed', 'gatepost', 'arch', 'roofdeck'];
const document = {
  format: 'form-level', version: 1, name: 'Nu Apple',
  layout,
  // A night with contrast: a dim sky (the city's glow low down), a clear cool moon that throws the buildings' shadows
  // across the street, and the lamps, windows and neon doing the rest.
  sky: { moonElevation: 34, moonAzimuth: 200, moonIntensity: .16, skyIntensity: .5 },
  covers,
  surfaces: { crate: { top: 'wood', side: 'wood' }, barrel: { top: 'wood', side: 'wood' }, wagon: { top: 'wood', side: 'wood' }, cart: { top: 'wood', side: 'wood' }, counter: { top: 'wood', side: 'wood' }, planter: { top: 'cloth', side: 'stone' }, edge: { top: 'roof', side: 'plaster' }, front: { top: 'roof', side: 'plaster' } },
  lightRange: 11,
  ops,
};
writeFileSync(out, JSON.stringify(document, null, 1).replace(/\[\s+([^\[\]{}]*?)\s+\]/g, (m, a) => '[' + a.replace(/\s+/g, ' ') + ']') + '\n');
console.log(`${ops.length} ops (${half.length} per half, ${centreOps.length} centre) -> ${out}`);
