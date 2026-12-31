// BREAKLINE part: which arena is played. Three maps, the same fields for both (boxes, barriers, spawns, landings, pickups,
// bounds shared from arena.js), so nothing else cares which one it is:
//   nuapple  a fairground street of Nu Apple: an open main street, a covered arcade down one side and a raised walkway
//            down the other, turned about the centre for the other half; rooftop launch decks at both ends (default)
//   hall     the Proving Hall (arena.js)
//   shake    SHAKE IT UP: a four-storey building where everything breaks (shake-*.js, docs/breakline/11-shake-it-up.md)
// audit(L) measures symmetry, sightlines from the bays, what can be reached, and gaps too narrow for a body; the Node
// test tools/breakline/map.test.mjs runs it. Nothing here needs a browser until buildMap is called.
import { layout as hallLayout, buildArena, rayBoxes, BOUNDS, BAY_X } from './arena.js?v=29c7d4607605';
import { shakeLayout } from './shake-layout.js?v=29c7d4607605';
import { buildShake, loadShake } from './shake-view.js?v=29c7d4607605';
import { buildNuApple, loadNuApple } from './map-nuapple.js?v=29c7d4607605';

export const DECK_Y = 1.8;            // the rooftop each team launches from

// Everything of the west half as [x0, x1, z0, z1, top, kind, tag, bottom]; the east half is the same turned about the
// centre. kind: cover / step / deck can be stood on, post and roof cannot, wall is the edge of the world.
function westHalf() {
  const H = [];
  const add = (x0, x1, z0, z1, top, kind = 'cover', tag = '', bottom = 0) => H.push([x0, x1, z0, z1, top, kind, tag, bottom]);
  // The covered arcade, north side: a roof on posts, a counter and a stall under it.
  add(-17, -1, -17, -11, 3.45, 'roof', 'arcade', 3.0);
  for (const x of [-16.7, -13, -9.3, -5.6, -1.9]) add(x - .3, x + .3, -11.6, -11, 3.0, 'post', 'column');
  add(-14.5, -11.5, -15.2, -14.3, 1.1, 'cover', 'counter');
  add(-7.8, -6.4, -15.4, -13.2, 2.6, 'cover', 'stall');
  add(-3.6, -2.4, -13.8, -12.6, 1.1, 'cover', 'barrel');
  // The street.
  add(-19.4, -18.2, -4.4, 4.4, 4.0, 'post', 'bill');                   // the poster wall that screens the bay mouth
  add(-17.8, -16.6, -8.4, -4.4, 1.1, 'cover', 'planter');
  add(-17.8, -16.6, 4.4, 8.4, 1.1, 'cover', 'planter');
  add(-12.4, -10.4, -.6, 2.8, 1.1, 'cover', 'booth');              // low: the landing lanes look over it
  add(-6.8, -5.4, 2.6, 5.8, 1.1, 'cover', 'wagon');
  add(-9.4, -6.4, -4.8, -3.6, 1.1, 'cover', 'cart');
  add(-6.0, -3.6, -9.8, -7.4, 3.5, 'cover', 'tower');                  // ticket tower and the block up to it
  add(-8.0, -6.0, -9.8, -7.8, 1.6, 'cover', 'crate');
  add(-3.6, -2.4, -3.4, -2.2, 2.6, 'cover', 'plinth');
  add(-13.6, -12.4, -8.2, -7.0, 1.1, 'cover', 'kiosk');
  add(-3.4, -2.2, 6.6, 8.2, 1.1, 'cover', 'bench');
  // The raised walkway, south side, about 3 m up, with stairs at the bay end and crates at the flag end.
  add(-14, -2, 9.4, 12.6, 3.0, 'deck', 'walkway', 2.7);
  for (const x of [-13.8, -9.9, -6, -2.2]) for (const z of [9.6, 12.4]) add(x - .2, x + .2, z - .2, z + .2, 2.7, 'post', 'pier');
  for (let i = 0; i < 7; i++) add(-18.2 + i * .6, -18.2 + (i + 1) * .6, 9.8, 12.2, +((i + 1) * 3 / 7).toFixed(3), 'step', 'stair');
  add(-11.6, -9.4, 9.4, 9.75, 4.1, 'cover', 'parapet', 3.0);
  add(-6, -4.4, 9.4, 9.75, 4.1, 'cover', 'parapet', 3.0);
  add(-4.4, -3, 12.6, 14.2, 1.1, 'cover', 'crate');
  add(-5.8, -4.4, 12.6, 14.2, 2.1, 'cover', 'crate');
  add(-2.35, -2, 9.4, 12.6, 5.0, 'post', 'endsign', 3.0);              // a sign across the flag end of the walkway
  // The back lane behind the walkway.
  add(-10.2, -8.8, 14.8, 17, 4.0, 'post', 'shed');                 // too tall to stand on: it closes the back lane's long line
  add(-15.6, -14.4, 14.6, 17, 1.1, 'cover', 'crate');
  // The centre (each piece's turned twin is the one on the far side).
  add(-1.5, 1.5, 3.9, 4.7, 1.1, 'cover', 'rail');
  add(-.45, .45, 6.7, 7.6, 5.2, 'post', 'gatepost');
  // Tall poster walls between the four landing lanes (z = -8, -3, 3, 8) and ahead of them: they break the long lines
  // out of the bays and between the two teams' landing spots (see audit).
  add(-13, -12.2, -7, -4, 4.0, 'post', 'screen');
  add(-13, -12.2, 5, 7, 4.0, 'post', 'screen');
  add(-12.2, -10.2, -10, -9.2, 4.0, 'post', 'screen');
  add(-9.8, -9, 4.1, 6.9, 4.0, 'post', 'screen');
  add(-5.8, -5, -1, 1, 4.0, 'post', 'screen');
  add(-1, -.2, 11, 15, 4.0, 'post', 'screen');
  // The launch deck: the roof of a low pavilion that fills the bay.
  add(-BOUNDS.maxX, -BAY_X, -4.6, 4.6, DECK_Y, 'cover', 'roofdeck');
  return H;
}

// What each box is made of, for how a hit looks and sounds (impacts.js materialAt): plaster, brass, metal, wood, glass,
// cobble, stone, fabric, or 'shopfront' (the walls: resolved by where on the painted front the hit lands) and 'energy'
// (the light barriers). A modelled map's material ids replace this per surface; the boxes keep it as the fallback.
export const MAT_OF_TAG = {
  arcade: 'plaster', column: 'plaster', bill: 'plaster', screen: 'plaster', gatepost: 'plaster', booth: 'plaster', kiosk: 'plaster', tower: 'plaster', stall: 'plaster', shed: 'plaster',
  counter: 'wood', barrel: 'wood', wagon: 'wood', cart: 'wood', crate: 'wood', bench: 'wood', walkway: 'wood', stair: 'wood',
  planter: 'stone', plinth: 'stone', rail: 'stone', roofdeck: 'stone', parapet: 'stone',
  pier: 'metal', endsign: 'metal', arch: 'metal',
  edge: 'shopfront', front: 'shopfront', barrier: 'energy',
};
const box = (x0, x1, z0, z1, top, kind, tag, bottom) => ({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, minY: bottom, maxY: top, kind, tag, mat: MAT_OF_TAG[tag] || 'plaster' });

export function nuAppleLayout() {
  const boxes = [];
  for (const [x0, x1, z0, z1, top, kind, tag, bottom] of westHalf()) {
    boxes.push(box(x0, x1, z0, z1, top, kind, tag, bottom));
    boxes.push(box(-x1, -x0, -z1, -z0, top, kind, tag, bottom));
  }
  // The gateway's arch over the flag (only bullets and grenades ever meet it).
  boxes.push(box(-.35, .35, -6.7, 6.7, 6.3, 'roof', 'arch', 5.1));
  // Perimeter and bay corners: shop fronts.
  const H = 7, t = 1, B = BOUNDS;
  boxes.push(box(B.minX - t, B.maxX + t, B.minZ - t, B.minZ, H, 'wall', 'edge', 0));
  boxes.push(box(B.minX - t, B.maxX + t, B.maxZ, B.maxZ + t, H, 'wall', 'edge', 0));
  boxes.push(box(B.minX - t, B.minX, B.minZ, B.maxZ, H, 'wall', 'edge', 0));
  boxes.push(box(B.maxX, B.maxX + t, B.minZ, B.maxZ, H, 'wall', 'edge', 0));
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? B.minX : BAY_X, x1 = s < 0 ? -BAY_X : B.maxX;
    boxes.push(box(x0, x1, B.minZ, -4.6, H, 'wall', 'front', 0));
    boxes.push(box(x0, x1, 4.6, B.maxZ, H, 'wall', 'front', 0));
  }
  const barriers = [-1, 1].map(s => ({ ...box(s * BAY_X - .15, s * BAY_X + .15, -4.6, 4.6, H, 'barrier', 'barrier', 0), up: true, side: s }));
  boxes.push(...barriers);
  const spawns = [-1, 1].map(s => [-2.7, -0.9, 0.9, 2.7].map(z => ({ x: s * 25.2, y: DECK_Y, z: -s * z, yaw: s < 0 ? Math.PI / 2 : -Math.PI / 2 })));
  // Where the pads throw them: facing the flag with the lane ahead open. Both sets of four are turned about the centre,
  // as the map is, so no one crosses a team mate's flight or sees an enemy spot from their own.
  const landings = [-1, 1].map(s => [-8, -3, 3, 8].map(z => ({ x: s * 16.2, z: -s * z })));
  const pickups = [
    { kind: 'halflight', x: 0, z: 0, y: 0 },
    { kind: 'breach', x: -9.5, z: -13.6, y: 0 }, { kind: 'breach', x: 9.5, z: 13.6, y: 0 },
    { kind: 'lancer', x: -8, z: 11, y: 3 }, { kind: 'lancer', x: 8, z: -11, y: 3 },
    { kind: 'frag', x: -9, z: 1, y: 0 }, { kind: 'frag', x: 9, z: -1, y: 0 },
  ];
  const shields = [{ x: .5, y: 0, z: 12 }, { x: -.5, y: 0, z: -12 }];   // the shield pickups, a mirrored pair by the centre line
  // breakable: blasts cut these boxes and the cuts stay for the match (breach.js).
  return { id: 'nuapple', boxes, barriers, spawns, landings, pickups, shields, breakable: true };
}

export const MAPS = {
  nuapple: { name: 'Nu Apple', layout: nuAppleLayout, build: (scene, L) => buildNuApple(scene, L), load: loadNuApple },
  hall: { name: 'Proving Hall', layout: () => ({ id: 'hall', ...hallLayout() }), build: (scene, L) => buildArena(scene, L), load: () => Promise.resolve() },
  // The breakable tower, with rules of its own (no shields). solo: its building is not sent over the wire, so rooms never pick it.
  shake: { name: 'Shake It Up', solo: true, layout: shakeLayout, build: (scene, L) => buildShake(scene, L), load: loadShake },
};
export const mapId = id => MAPS[id] ? id : 'nuapple';
export const mapLayout = id => MAPS[mapId(id)].layout();
export const buildMap = (scene, L) => MAPS[mapId(L.id)].build(scene, L);
// Whatever a map needs fetched before it can look right; PLAY waits for it.
export const loadMap = id => MAPS[mapId(id)].load();

// ---------------------------------------------------------------- the audit
const EYE = 1.62, R = .3;
const solid = L => L.boxes.filter(b => b.kind !== 'barrier');
const standable = b => b.kind === 'cover' || b.kind === 'deck' || b.kind === 'step';

function symmetry(L) {
  const key = (b, s) => [s > 0 ? b.minX : -b.maxX, s > 0 ? b.maxX : -b.minX, s > 0 ? b.minZ : -b.maxZ, s > 0 ? b.maxZ : -b.minZ, b.minY, b.maxY].map(v => v.toFixed(3)).join(' ') + ' ' + b.kind;
  const have = new Set(L.boxes.map(b => key(b, 1)));
  return L.boxes.filter(b => !have.has(key(b, -1))).map(b => key(b, 1));
}

// Heights a body could stand at over (x, z): the floor and any walkable top with room above it.
function levels(L, x, z) {
  const out = [];
  const tops = [0, ...L.boxes.filter(b => standable(b) && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ).map(b => b.maxY)];
  for (const y of new Set(tops)) if (!L.boxes.some(b => b.kind !== 'barrier' && b.maxY > y + .46 && b.minY < y + 1.7 && x > b.minX - R && x < b.maxX + R && z > b.minZ - R && z < b.maxZ + R)) out.push(y);
  return out;
}

// Flood fill from the landings: a step of .45 m, a climb of 2.25 m (jump and clamber), any drop.
export function reach(L, { without = () => false } = {}) {
  const M = { ...L, boxes: L.boxes.filter(b => !without(b)) }, S = .25, nx = Math.round((BOUNDS.maxX - BOUNDS.minX) / S), nz = Math.round((BOUNDS.maxZ - BOUNDS.minZ) / S);
  const cells = new Array(nx * nz); const at = (i, j) => cells[j * nx + i] ??= levels(M, BOUNDS.minX + (i + .5) * S, BOUNDS.minZ + (j + .5) * S);
  const seen = new Set(), queue = [], push = (i, j, y) => { const k = `${i},${j},${y}`; if (!seen.has(k)) { seen.add(k); queue.push([i, j, y]); } };
  for (const l of L.landings.flat()) push(Math.floor((l.x - BOUNDS.minX) / S), Math.floor((l.z - BOUNDS.minZ) / S), 0);
  for (let q = 0; q < queue.length; q++) {
    const [i, j, y] = queue[q];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      // A climb may reach across the half metre a body keeps from the face it is climbing.
      for (let k = 1; k <= 3; k++) {
        const a = i + di * k, b = j + dj * k; if (a < 0 || b < 0 || a >= nx || b >= nz) break;
        for (const h of at(a, b)) if (h - y <= 2.25 && (k === 1 || h > y + .45)) push(a, b, h);
      }
    }
  }
  const points = queue.map(([i, j, y]) => [BOUNDS.minX + (i + .5) * S, y, BOUNDS.minZ + (j + .5) * S]);
  const near = p => points.some(([x, y, z]) => Math.hypot(x - p.x, z - p.z) < 1 && Math.abs(y - (p.y || 0)) < .5);
  return { points, near };
}

const bayPoints = (L, team) => { const s = L.spawns[team][0], side = Math.sign(s.x), out = []; for (const dx of [0.9, 2.2, 3.6]) for (let z = -4.2; z <= 4.21; z += 1.2) out.push([side * (BAY_X + dx), (s.y || 0) + EYE, z]); return out; };
const sees = (boxes, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz); return rayBoxes(boxes, a[0], a[1], a[2], dx / d, dy / d, dz / d, d).t >= d - .05; };

function sightlines(L) {
  const boxes = solid(L), spots = [];
  for (let x = BOUNDS.minX + .5; x < BOUNDS.maxX; x += 1) for (let z = BOUNDS.minZ + .5; z < BOUNDS.maxZ; z += 1) for (const y of levels(L, x, z)) if (y === 0 || y > 2.5 && y < 3.2) spots.push([x, y + EYE, z]);
  const bays = [bayPoints(L, 0), bayPoints(L, 1)];
  let longest = 0, from = null, to = null; const both = [];
  for (const p of spots) {
    const seen = [false, false];
    for (const t of [0, 1]) for (const b of bays[t]) {
      if (Math.sign(p[0]) === Math.sign(b[0]) && Math.abs(p[0]) > BAY_X) continue;
      const d = Math.hypot(p[0] - b[0], p[2] - b[2]); if (seen[t] && d <= longest) continue;
      if (sees(boxes, b, p)) { seen[t] = true; if (d > longest) { longest = d; from = b; to = p; } }
    }
    if (seen[0] && seen[1]) both.push(p);
  }
  return { longest: +longest.toFixed(1), from, to, both };
}

// Gaps between two solid things at body height that are too narrow to walk through (but not touching).
function narrowGaps(L) {
  const body = solid(L).filter(b => b.minY < 1.7 && b.maxY > .45), out = [];
  for (let i = 0; i < body.length; i++) for (let j = 0; j < body.length; j++) {
    const a = body[i], b = body[j];
    for (const [lo, hi, o0, o1] of [['minX', 'maxX', 'minZ', 'maxZ'], ['minZ', 'maxZ', 'minX', 'maxX']]) {
      const gap = b[lo] - a[hi]; if (gap < .02 || gap > .98) continue;
      const s0 = Math.max(a[o0], b[o0]), s1 = Math.min(a[o1], b[o1]); if (s1 - s0 < .05) continue;
      const mid = (a[hi] + b[lo]) / 2, across = (s0 + s1) / 2, x = lo === 'minX' ? mid : across, z = lo === 'minX' ? across : mid;
      // Something else filling the gap means there is no slot there.
      if (body.some(c => c !== a && c !== b && x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ)) continue;
      out.push({ gap: +gap.toFixed(2), x: +x.toFixed(2), z: +z.toFixed(2), a: a.tag || a.kind, b: b.tag || b.kind });
    }
  }
  return out;
}

// The farthest any walkable spot near the fight for the flag is from something to get behind.
function coverDistance(L) {
  const cover = solid(L).filter(b => b.maxY >= 1 && b.minY < 1); let worst = 0, at = null;
  for (let x = -17; x <= 17; x += .5) for (let z = BOUNDS.minZ + .5; z < BOUNDS.maxZ; z += .5) {
    if (!levels(L, x, z).includes(0)) continue;
    let d = 1e9; for (const b of cover) d = Math.min(d, Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ)));
    if (d > worst) { worst = d; at = [x, z]; }
  }
  return { worst: +worst.toFixed(2), at };
}

export function audit(L) {
  const r = reach(L);
  return {
    unmirrored: symmetry(L),
    ...sightlines(L),
    unreachable: L.pickups.filter(p => !r.near(p)),
    gaps: narrowGaps(L),
    cover: coverDistance(L),
  };
}

// ---------------------------------------------------------------- the menu
export function install(ctx) {
  const pick = ctx.$('map'); if (pick) pick.addEventListener('change', () => ctx.setMap?.(pick.value, true));
}
