// BREAKLINE destruction for maps made of boxes (a layout with `breakable: true`: Nu Apple). Blasts cut the layout's
// own boxes, and what is cut stays cut for the whole match: mend(L) puts the map back, and only sim.js newMatch calls it.
// Pure and deterministic (no THREE, DOM, clock or Math.random): the server runs it too.
//   carve(L, x, y, z, radius, kind)   cuts L.boxes in place; returns what happened, one entry a box:
//                                     { whole, tag, mat, kind, hole: [minX, minY, minZ, maxX, maxY, maxZ], box: the same six before }
//                                     (whole: the box went altogether: a small loose thing, or one left with nothing to hold it up)
//   replay(L, list)                   the same cuts from such a list (a page told of them over the wire)
//   mend(L)                           the map as it was built; true if anything had been broken
//   rects(list)                       [minX, minZ, maxX, maxZ] of everything that changed, for nav.rebuild(rects)
// What breaks: everything except the light barriers and the launch decks (tag 'roofdeck': the bays' floors, where
// everyone starts). A small box (crate, barrel, counter, post, step: up to SMALL m3) the blast's core touches goes
// whole. A big one gets a hole: the core, cut to the box and pushed out to any face it nearly reaches, taken out of the
// box, which is left as up to six slabs. The outer walls (the edge of the world) only take a recess EDGE deep, and no
// hole comes within GUARD of a barrier, so nobody leaves a bay round the side of one.
import { BOUNDS, floorAt } from './arena.js?v=6947e3c7221b';

export const BREACH = { rocket: 1.3, frag: .9, small: 5, snap: .3, edge: .6, guard: 1.2, sliver: .12, max: 120 };
const KEEP = new Set(['roofdeck', 'barrier']);
export const breakable = b => b.kind !== 'barrier' && !KEEP.has(b.tag);
const cm = v => Math.round(v * 100) / 100;
const six = b => [b.minX, b.minY || 0, b.minZ, b.maxX, b.maxY, b.maxZ];
const volume = b => (b.maxX - b.minX) * (b.maxY - (b.minY || 0)) * (b.maxZ - b.minZ);
const AX = [['minX', 'maxX'], ['minY', 'maxY'], ['minZ', 'maxZ']];

// Half the side of the cube a blast takes out.
export const coreOf = (radius, kind) => kind === 'rocket' ? BREACH.rocket : kind === 'frag' ? BREACH.frag : Math.max(.5, Math.min(1.5, (radius || 5) * .18));

function state(L) {
  if (!L.breach) L.breach = { first: L.boxes.map(b => [b, six(b)]), holes: 0, log: [], loose: new Set(hanging(L)), root: new Map() };   // root: a slab's first box
  return L.breach;
}

// Arcade bodies (the shared controller) hold walls and surfaces made from the boxes by arena.js movementWorld: keep a
// changed box's in step, and give a new one its own.
function follow(L, b, fresh) {
  const mw = L.boxes.mw; if (!mw) return;
  const walk = b.kind === 'cover' || b.kind === 'step' || b.kind === 'deck';
  if (fresh || !b.wall) { b.wall = [0, 0, 0, 0, 0]; mw.walls.push(b.wall); b.surface = null; }
  const w = b.wall; w[0] = (b.minX + b.maxX) / 2; w[1] = (b.minZ + b.maxZ) / 2; w[2] = b.maxX - b.minX; w[3] = b.maxZ - b.minZ; w[4] = walk || b.kind === 'post' ? b.maxY : 60; w.length = 5; if (b.minY > 0) w.push(b.minY);
  if (walk) { if (!b.surface) { b.surface = {}; mw.surfaces.push(b.surface); } Object.assign(b.surface, { minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, top: b.maxY, bottom: b.minY }); }
}
function unwall(mw, b) {
  if (!mw) return;
  if (b.wall) { b.wall[1] = 1e6; b.wall[2] = b.wall[3] = 0; b.wall[4] = -10; }
  if (b.surface) { const k = mw.surfaces.indexOf(b.surface); if (k >= 0) mw.surfaces.splice(k, 1); b.surface = null; }
}
function drop(L, b) {
  const i = L.boxes.indexOf(b); if (i >= 0) L.boxes.splice(i, 1); b.gone = true; unwall(L.boxes.mw, b);
}

// Takes hole h (six numbers, inside the box) out of box b: b becomes the first slab left, the others join L.boxes.
function subtract(L, b, h) {
  const o = six(b), slabs = [];
  const add = (x0, y0, z0, x1, y1, z1) => { if (x1 - x0 >= BREACH.sliver && y1 - y0 >= BREACH.sliver && z1 - z0 >= BREACH.sliver) slabs.push([x0, y0, z0, x1, y1, z1]); };
  add(o[0], o[1], o[2], o[3], h[1], o[5]);          // under the hole
  add(o[0], h[4], o[2], o[3], o[4], o[5]);          // over it
  add(o[0], h[1], o[2], h[0], h[4], o[5]);          // either side along x
  add(h[3], h[1], o[2], o[3], h[4], o[5]);
  add(h[0], h[1], o[2], h[3], h[4], h[2]);          // and along z
  add(h[0], h[1], h[5], h[3], h[4], o[5]);
  if (!slabs.length) return drop(L, b);
  if (!b.whole) b.whole = { minX: o[0], minY: o[1], minZ: o[2], maxX: o[3], maxY: o[4], maxZ: o[5] };   // what it was when the map was built (the Form look's surface table goes by it)
  const put = (t, s) => { t.minX = s[0]; t.minY = s[1]; t.minZ = s[2]; t.maxX = s[3]; t.maxY = s[4]; t.maxZ = s[5]; };
  put(b, slabs[0]); follow(L, b, false);
  const S = L.breach, root = S.root.get(b) || b;
  for (let i = 1; i < slabs.length; i++) { const c = { ...b, mesh: null }; put(c, slabs[i]); L.boxes.push(c); S.root.set(c, root); follow(L, c, true); }
}

// The hole a blast cuts in one box (or null): the core cut to the box, kept clear of the barriers and the world's
// edge, and pushed out to the faces it nearly reaches so no thin shell is left standing.
function holeIn(L, b, core) {
  const h = [Math.max(core[0], b.minX), Math.max(core[1], b.minY || 0), Math.max(core[2], b.minZ), Math.min(core[3], b.maxX), Math.min(core[4], b.maxY), Math.min(core[5], b.maxZ)], h0 = h.slice();
  // The edge of the world: a recess, never a way out.
  h[0] = Math.max(h[0], BOUNDS.minX - BREACH.edge); h[3] = Math.min(h[3], BOUNDS.maxX + BREACH.edge); h[2] = Math.max(h[2], BOUNDS.minZ - BREACH.edge); h[5] = Math.min(h[5], BOUNDS.maxZ + BREACH.edge);
  for (const g of L.barriers || []) {
    const g0 = cm(g.minX - BREACH.guard), g1 = cm(g.maxX + BREACH.guard), g2 = cm(g.minZ - BREACH.guard), g3 = cm(g.maxZ + BREACH.guard);
    if (h[3] <= g0 || h[0] >= g1 || h[5] <= g2 || h[2] >= g3) continue;
    // Cut the hole back along whichever axis loses least, on the side its middle is on.
    const mx = (core[0] + core[3]) / 2, mz = (core[2] + core[5]) / 2, tries = [];
    if (mx <= g0) tries.push([3, g0]); if (mx >= g1) tries.push([0, g1]); if (mz <= g2) tries.push([5, g2]); if (mz >= g3) tries.push([2, g3]);
    let best = null, left = 0;
    for (const [k, v] of tries) { const t = h.slice(); t[k] = v; const s = (t[3] - t[0]) * (t[5] - t[2]); if (s > left) { left = s; best = t; } }
    if (!best) return null; for (let k = 0; k < 6; k++) h[k] = best[k];
  }
  if (h[3] - h[0] < .05 || h[4] - h[1] < .05 || h[5] - h[2] < .05) return null;
  // Out to the box's faces where the hole nearly reaches them (not on a side the guards above cut it back on).
  const lo = [b.minX, b.minY || 0, b.minZ], hi = [b.maxX, b.maxY, b.maxZ];
  for (let a = 0; a < 3; a++) {
    if (h[a] === h0[a] && h[a] - lo[a] < BREACH.snap) h[a] = lo[a];
    if (h[a + 3] === h0[a + 3] && hi[a] - h[a + 3] < BREACH.snap) h[a + 3] = hi[a];
  }
  return h;
}

function cut(L, core, S, out) {
  for (const b of L.boxes.slice()) {
    if (!breakable(b)) continue;
    if (core[3] - b.minX < .05 || b.maxX - core[0] < .05 || core[4] - (b.minY || 0) < .05 || b.maxY - core[1] < .05 || core[5] - b.minZ < .05 || b.maxZ - core[2] < .05) continue;
    const before = six(b), base = { tag: b.tag || '', mat: b.mat || '', kind: b.kind };
    // (What is left of a wall is cut like a wall, small or not: the guards in holeIn hold for it.)
    if (volume(b) <= BREACH.small && b.kind !== 'wall') { drop(L, b); out.push({ whole: true, ...base, hole: before.slice(), box: before }); continue; }
    if (S.holes >= BREACH.max) continue;
    const h = holeIn(L, b, core); if (!h) continue;
    subtract(L, b, h); S.holes++;
    out.push({ whole: !!b.gone, ...base, hole: h, box: before });
  }
}

// What nothing holds up any more comes down: a box stays only while it stands on the ground or touches, through any
// chain of boxes, one that does. (What hung in the air when the map was built is left alone: S.loose.)
const touch = (a, b) => {
  const x = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX), y = Math.min(a.maxY, b.maxY) - Math.max(a.minY || 0, b.minY || 0), z = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
  return x > -.02 && y > -.02 && z > -.02 && (x > .02 ? 1 : 0) + (y > .02 ? 1 : 0) + (z > .02 ? 1 : 0) >= 2;
};
function hanging(L) {
  const B = L.boxes, n = B.length, held = new Uint8Array(n), queue = [];
  for (let i = 0; i < n; i++) if ((B[i].minY || 0) <= .02 || !breakable(B[i])) { held[i] = 1; queue.push(i); }
  for (let q = 0; q < queue.length; q++) { const a = B[queue[q]]; for (let i = 0; i < n; i++) if (!held[i] && touch(a, B[i])) { held[i] = 1; queue.push(i); } }
  const out = []; for (let i = 0; i < n; i++) if (!held[i]) out.push(B[i]);
  return out;
}
function settle(L, S, out) {
  for (const b of hanging(L)) {
    if (S.loose.has(b.whole ? S.root.get(b) || b : b)) continue;
    const before = six(b); drop(L, b); out.push({ whole: true, tag: b.tag || '', mat: b.mat || '', kind: b.kind, hole: before.slice(), box: before });
  }
}

export function carve(L, x, y, z, radius, kind) {
  if (!L.breakable || L.boxes.world) return [];
  const S = state(L), r = coreOf(radius, kind), out = [];
  // A blast lying on the ground opens a hole that stands on the ground (a way through, not a slot at the ankles).
  const cy = Math.max(y, r);
  cut(L, [cm(x - r), cm(cy - r), cm(z - r), cm(x + r), cm(cy + r), cm(z + r)], S, out);
  if (out.length) settle(L, S, out);
  for (const e of out) S.log.push(e);
  return out;
}

// The same cuts on another copy of the map (an online page): each entry names its box by what it was.
export function replay(L, list) {
  if (!L.breakable || L.boxes.world) return [];
  const S = state(L), near = (a, v) => Math.abs(a - v) < .006, done = [];
  for (const e of list) {
    const o = e.box, b = L.boxes.find(b => near(b.minX, o[0]) && near(b.minY || 0, o[1]) && near(b.minZ, o[2]) && near(b.maxX, o[3]) && near(b.maxY, o[4]) && near(b.maxZ, o[5]));
    if (!b) continue;
    if (e.whole || e.hole.every((v, k) => near(v, o[k]))) drop(L, b); else { subtract(L, b, e.hole); S.holes++; }
    S.log.push(e); done.push(e);
  }
  return done;
}

export function mend(L) {
  const S = L.breach; if (!S) return false;
  const broken = S.log.length > 0;
  if (broken) {
    const mw = L.boxes.mw, first = new Set(S.first.map(f => f[0]));
    for (const b of L.boxes) if (!first.has(b)) unwall(mw, b);   // the slabs' walls leave the arcade world
    L.boxes.length = 0;
    for (const [b, o] of S.first) {
      const changed = b.gone || !!b.whole;
      b.minX = o[0]; b.minY = o[1]; b.minZ = o[2]; b.maxX = o[3]; b.maxY = o[4]; b.maxZ = o[5]; delete b.gone; delete b.whole; L.boxes.push(b);
      if (mw && changed) follow(L, b, false);
    }
  }
  S.holes = 0; S.log.length = 0; S.root.clear();
  return broken;
}

export const rects = list => list.length ? [[Math.min(...list.map(e => e.hole[0])), Math.min(...list.map(e => e.hole[2])), Math.max(...list.map(e => e.hole[3])), Math.max(...list.map(e => e.hole[5]))]] : [];

// What sim.js calls from explode(): cuts the map, lets what lay on a broken thing fall, and tells the page.
// Returns the rects for the walking grid (or null when nothing broke).
export function blast(L, game, x, y, z, radius, kind, emit) {
  const list = carve(L, x, y, z, radius, kind); if (!list.length) return null;
  for (const p of game.pickups) if (p.ready) { const fy = floorAt(L.boxes, p.x, p.z, p.y + .1); if (fy < p.y - .05) { emit('pickupGone', p); p.y = fy; emit('pickupAdd', p); } }
  const F = game.flag; if (F && !F.carrier) { const fy = floorAt(L.boxes, F.x, F.z, F.y + .1); if (fy < F.y) F.y = fy; }
  emit('breach', list, x, y, z, kind);
  return rects(list);
}
