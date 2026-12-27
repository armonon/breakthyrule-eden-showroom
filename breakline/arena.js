// BREAKLINE arena: the Proving Hall. An original, point-symmetric block arena: two launch bays behind light barriers,
// low and full cover, a centre tower with steps, two side towers. Everything solid is an axis-aligned box, so the
// shared movement (player-movement.js + parkour.js) can vault and climb it, bullets can be traced against it, and the
// bots' walking grid is made from it.
const T = () => window.THREE;

export const BOUNDS = { minX: -27, maxX: 27, minZ: -17, maxZ: 17 };
export const BAY_X = 22.2;          // barrier line; the bays are beyond |x| > BAY_X
export const PAD_X = 19.5;          // flag capture pads
export const TEAM = [
  { name: 'EMBER', color: 0xff8a2a, css: '#ff8a2a', side: -1 },
  { name: 'TIDE', color: 0x2ad4ff, css: '#2ad4ff', side: 1 },
];
// Free for all (rules.ffa): everybody is a side of their own, 0 the player. The others all wear the second side's colours.
export const SEATS = 16;
for (let i = 2; i < SEATS; i++) TEAM[i] = TEAM[1];

// Half the cover as [cx, cz, w, d, h]; the other half is the same turned about the centre.
const HALF = [
  [-17.2, -6.5, 1.1, 4.2, 1.1], [-17.2, 6.5, 1.1, 4.2, 1.1],
  [-12.5, 0, 2.2, 2.2, 2.6], [-12.5, 1.7, 1.2, 1.2, 1.3],           // the rifle block and the crate that is its step (a person climbs 1.8 m at most)
  [-12.5, -11.5, 4.4, 1.1, 2.6], [-12.5, 11.2, 3.6, 1.1, 1.15],
  [-7.6, -5.2, 1.2, 1.2, 1.15], [-7.4, 5.4, 3.2, 1.2, 2.6],
  [-6.2, -12.6, 2.6, 2.6, 3.5], [-6.2, -10.4, 2.6, 1.8, 1.75],      // side tower and its step
  [-3.4, 8.6, 1.2, 3.2, 1.15], [-3.6, -3.6, 1.2, 1.2, 2.6],
  [-21, -13.5, 1.1, 2.4, 1.6], [-21, 13.5, 1.1, 2.4, 1.6],
];
// The middle is open floor ringed by four pillars and two low walls: the long rifle and the neutral flag sit in it.
const CENTRE = [[2.9, 2.9, 1.3, 1.3, 2.6], [-2.9, 2.9, 1.3, 1.3, 2.6], [2.9, -2.9, 1.3, 1.3, 2.6], [-2.9, -2.9, 1.3, 1.3, 2.6], [0, 5.4, 3, .9, 1.15], [0, -5.4, 3, .9, 1.15]];

function boxOf([cx, cz, w, d, h], kind = 'cover') {
  return { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, minY: 0, maxY: h, kind };
}

export function layout() {
  const boxes = [];
  for (const b of HALF) { boxes.push(boxOf(b)); boxes.push(boxOf([-b[0], -b[1], b[2], b[3], b[4]])); }
  for (const b of CENTRE) boxes.push(boxOf(b));
  // Perimeter walls (tall, not climbable to the top: 60 m tops count as walls only for parkour).
  const H = 7, t = 1;
  boxes.push({ minX: BOUNDS.minX - t, maxX: BOUNDS.maxX + t, minZ: BOUNDS.minZ - t, maxZ: BOUNDS.minZ, minY: 0, maxY: H, kind: 'wall' });
  boxes.push({ minX: BOUNDS.minX - t, maxX: BOUNDS.maxX + t, minZ: BOUNDS.maxZ, maxZ: BOUNDS.maxZ + t, minY: 0, maxY: H, kind: 'wall' });
  boxes.push({ minX: BOUNDS.minX - t, maxX: BOUNDS.minX, minZ: BOUNDS.minZ, maxZ: BOUNDS.maxZ, minY: 0, maxY: H, kind: 'wall' });
  boxes.push({ minX: BOUNDS.maxX, maxX: BOUNDS.maxX + t, minZ: BOUNDS.minZ, maxZ: BOUNDS.maxZ, minY: 0, maxY: H, kind: 'wall' });
  // Bay side walls: each bay is a 7 m wide mouth in the middle of its end.
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? BOUNDS.minX : BAY_X, x1 = s < 0 ? -BAY_X : BOUNDS.maxX;
    boxes.push({ minX: x0, maxX: x1, minZ: BOUNDS.minZ, maxZ: -4.6, minY: 0, maxY: H, kind: 'wall' });
    boxes.push({ minX: x0, maxX: x1, minZ: 4.6, maxZ: BOUNDS.maxZ, minY: 0, maxY: H, kind: 'wall' });
  }
  const barriers = [-1, 1].map(s => ({ minX: s * BAY_X - .15, maxX: s * BAY_X + .15, minZ: -4.6, maxZ: 4.6, minY: 0, maxY: H, kind: 'barrier', up: true, side: s }));
  boxes.push(...barriers);
  const spawns = [-1, 1].map(s => [-2.7, -0.9, 0.9, 2.7].map(z => ({ x: s * 25.2, z, yaw: s < 0 ? Math.PI / 2 : -Math.PI / 2 })));
  const landings = [-1, 1].map(s => [-7.5, -2.5, 2.5, 7.5].map(z => ({ x: s * 15.2, z })));
  const pickups = [
    { kind: 'halflight', x: 0, z: 0, y: 0 },
    { kind: 'breach', x: -6.2, z: -12.6, y: 3.5 }, { kind: 'breach', x: 6.2, z: 12.6, y: 3.5 },
    { kind: 'lancer', x: -12.5, z: 0, y: 2.6 }, { kind: 'lancer', x: 12.5, z: 0, y: 2.6 },
    { kind: 'frag', x: -9.5, z: 9.6, y: 0 }, { kind: 'frag', x: 9.5, z: -9.6, y: 0 },
  ];
  // The shield pickups (sim.js stepShields): on the centre line, as far from one team as from the other.
  const shields = [{ x: 0, y: 0, z: 11 }, { x: 0, y: 0, z: -11 }];
  return { boxes, barriers, spawns, landings, pickups, shields };
}

// Kinds that can be stood on: cover, the steps of a stair and a raised deck. 'post' and 'roof' cannot.
export const walkable = b => b.kind === 'cover' || b.kind === 'step' || b.kind === 'deck';

// The shared movement wants walls as [cx, cz, w, d, top] and walkable tops as surfaces.
export function movementWorld(boxes) {
  if (boxes.world) return boxes.world.movement(boxes);   // a breakable building (shake-world.js) answers for itself, here and below
  const walls = [], surfaces = [];
  for (const b of boxes) {
    const w = [(b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2, b.maxX - b.minX, b.maxZ - b.minZ, walkable(b) || b.kind === 'post' ? b.maxY : 60];
    if (b.minY > 0) w.push(b.minY);   // a bottom: you pass underneath
    walls.push(w); b.wall = w;
    if (walkable(b)) { const s = { minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, top: b.maxY, bottom: b.minY }; surfaces.push(s); b.surface = s; }
  }
  boxes.mw = { walls, surfaces };   // breach.js keeps them in step with boxes a blast cuts
  return boxes.mw;
}

export function setBarrier(b, up) {
  b.up = up;
  if (b.wall) { if (up) { b.wall[0] = (b.minX + b.maxX) / 2; b.wall[1] = 0; b.wall[2] = b.maxX - b.minX; b.wall[3] = b.maxZ - b.minZ; b.wall[4] = 60; } else { b.wall[1] = 1e6; b.wall[2] = 0; b.wall[3] = 0; b.wall[4] = -10; } }
  if (b.mesh) b.mesh.visible = up;
}

export const solidBoxes = boxes => boxes.filter(b => b.kind !== 'barrier' || b.up);

// Ray against every solid box: distance to the first hit or Infinity.
export function rayBoxes(boxes, ox, oy, oz, dx, dy, dz, max = 200) {
  if (boxes.world) return boxes.world.ray(boxes, ox, oy, oz, dx, dy, dz, max);
  let best = max, hitBox = null;
  for (const b of boxes) {
    if (b.kind === 'barrier' && !b.up) continue;
    let t0 = 0, t1 = best;
    const slab = (o, d, lo, hi) => {
      if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
      let a = (lo - o) / d, c = (hi - o) / d; if (a > c) [a, c] = [c, a];
      if (a > t0) t0 = a; if (c < t1) t1 = c; return t0 <= t1;
    };
    if (slab(ox, dx, b.minX, b.maxX) && slab(oy, dy, b.minY, b.maxY) && slab(oz, dz, b.minZ, b.maxZ) && t0 < best) { best = t0; hitBox = b; }
  }
  // The floor.
  if (dy < -1e-6) { const t = -oy / dy; if (t > 0 && t < best) { best = t; hitBox = 'floor'; } }
  return { t: best, box: hitBox };
}

export function floorAt(boxes, x, z, below = 99) {
  if (boxes.world) return boxes.world.floorAt(x, z, below);
  let top = 0;
  for (const b of boxes) if (walkable(b) && x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ && b.maxY <= below + .05) top = Math.max(top, b.maxY);
  return top;
}

// Walking grid for the bots: 0.5 m cells with up to three floors each (the ground, the tops of blocks up to 3.6 m, and
// walkways, which leave the ground beneath them free when their underside is over 1.9 m). Neighbouring floors within a
// step are walked; the rest is joined by links that take a player's time: jump and climb up, vault over, drop down.
// path() returns points [x, z, y]; a point reached by a link carries .link = { type, dur, from: [x, z, y] }.
export function navGrid(boxes, R = .5) {
  if (boxes.world) return boxes.world.nav();
  const S = .5, nx = Math.round((BOUNDS.maxX - BOUNDS.minX) / S), nz = Math.round((BOUNDS.maxZ - BOUNDS.minZ) / S), C = nx * nz;
  const STEP = .35, TOP = 3.6, HEAD = 1.9, MAXL = 3, N = C * MAXL;   // a floor's number is its cell's times MAXL, plus which of the cell's floors it is
  const cx = i => BOUNDS.minX + (i + .5) * S, cz = j => BOUNDS.minZ + (j + .5) * S;
  const within = (b, x, z, r) => x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r;
  // The boxes near each cell (within the widest body's reach of anywhere in it), in the layout's order: the questions
  // below ask only those. A cell's answers change only when that list does, which is what lets rebuild(rects) make the
  // grid again round a blast (breach.js) without doing the whole map.
  const NEAR = S / 2 + Math.max(R, .34) + .01, near = Array.from({ length: C }, () => []);
  let solid = [];
  const span = (lo, hi, min, n, pad = NEAR) => [Math.max(0, Math.floor((lo - pad - min) / S)), Math.min(n - 1, Math.floor((hi + pad - min) / S))];
  function index() {
    solid = boxes.filter(b => b.kind !== 'barrier' && b.maxY >= .4);
    for (const l of near) l.length = 0;
    for (const b of solid) { const [i0, i1] = span(b.minX, b.maxX, BOUNDS.minX, nx), [j0, j1] = span(b.minZ, b.maxZ, BOUNDS.minZ, nz); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) near[j * nx + i].push(b); }
  }
  const nearAt = (x, z) => near[Math.max(0, Math.min(nz - 1, Math.floor((z - BOUNDS.minZ) / S))) * nx + Math.max(0, Math.min(nx - 1, Math.floor((x - BOUNDS.minX) / S)))];
  // Is anything in the way of a body between heights lo and hi?
  const hits = (x, z, lo, hi, r) => { const l = nearAt(x, z); for (let k = 0; k < l.length; k++) { const b = l[k]; if (b.maxY > lo && b.minY < hi && within(b, x, z, r)) return true; } return false; };
  // Floors.
  const count = new Uint8Array(C), ys = new Float64Array(N);
  function floors(i, j) {
    const x = cx(i), z = cz(j), c = j * nx + i, tops = [0];
    for (const b of near[c]) if (b.maxY <= TOP && within(b, x, z, .05) && !tops.some(t => Math.abs(t - b.maxY) < .1)) tops.push(b.maxY);
    tops.sort((a, b) => a - b); count[c] = 0;
    for (const t of tops) if (count[c] < MAXL && !hits(x, z, t + STEP, t + HEAD, t < .1 ? R : .34)) ys[c * MAXL + count[c]++] = t;
  }
  const nodeIn = (i, j, y, tol) => { if (i < 0 || j < 0 || i >= nx || j >= nz) return -1; const c = j * nx + i; let best = -1, bd = tol; for (let n = c * MAXL, e = n + count[c]; n < e; n++) { const d = Math.abs(ys[n] - y); if (d <= bd) { bd = d; best = n; } } return best; };
  // Edges. type 0 walk, 1 jump, 2 climb, 3 drop, 4 vault. Costs are in cells of walking.
  const TYPES = ['walk', 'jump', 'climb', 'drop', 'vault'], adj = Array.from({ length: N }, () => []), PER = 8.8, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // The edges a floor gives rise to: its own, and the drops back down from the floors it can climb to. keep(n) says
  // whose lists are being made (all of them, or the ones round a blast).
  function edges(n, keep) {
    const c = (n / MAXL) | 0, i = c % nx, j = (c / nx) | 0, h = ys[n], x = cx(i), z = cz(j), own = keep(n);
    const link = (a, b, type, dur, len, rise = 0) => { if (a === n ? own : keep(a)) adj[a].push([b, dur * PER + len, type, dur, rise]); };
    if (own) for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const m = nodeIn(i + di, j + dj, h, STEP); if (m < 0) continue;
      if (di && dj && (nodeIn(i + di, j, h, STEP) < 0 || nodeIn(i, j + dj, h, STEP) < 0)) continue;
      adj[n].push([m, di && dj ? 1.414 : 1, 0, 0]);
    }
    for (const [di, dj] of DIRS) {
      let vaultOpen = true; const done = [];
      for (let k = 1; k <= 5; k++) {
        const ti = i + di * k, tj = j + dj * k; if (ti < 0 || tj < 0 || ti >= nx || tj >= nz) break;
        if (k > 1 && nodeIn(ti - di, tj - dj, h, STEP) >= 0) break;          // a nearer take-off exists
        const c = tj * nx + ti, X = cx(ti), Z = cz(tj);
        // Up (and the drop back down the same way).
        if (k <= 4) for (let m = c * MAXL, e = m + count[c]; m < e; m++) {
          const t = ys[m], dy = t - h; if (dy <= STEP || dy > TOP || done.some(v => Math.abs(v - t) < .1)) continue;
          if (hits(x, z, h + STEP, t + 1.7, .3)) continue;                      // under an overhang
          let ok = true; for (let q = 1; q <= k * 2 && ok; q++) { const u = q / (k * 2); ok = !hits(x + (X - x) * u, z + (Z - z) * u, t + STEP, t + 1.7, .2); }
          if (!ok) continue; done.push(t);
          link(n, m, dy <= 1.25 ? 1 : 2, dy <= 1.25 ? .55 : dy <= 2.25 ? .9 : 1.25, k, dy);
          link(m, n, 3, .25 + Math.sqrt(2 * dy / 15), k);
        }
        // Over something low to the same height.
        if (k >= 2 && vaultOpen) {
          const m = nodeIn(ti, tj, h, STEP);
          if (m >= 0) {
            let low = false, ok = true;
            for (let q = 1; q < k * 2 && ok; q++) { const u = q / (k * 2), px = x + (X - x) * u, pz = z + (Z - z) * u; if (hits(px, pz, h + 1.25, h + 1.8, .1)) ok = false; else if (hits(px, pz, h + STEP, h + 1.25, .05)) low = true; }
            if (ok && low) link(n, m, 4, .55, k);
            vaultOpen = false;
          }
        }
      }
    }
  }
  let eStart = new Int32Array(N + 1), eTo, eCost, eType, eDur, eRise, hf, hn;
  const main = new Uint8Array(N), perches = [];
  function pack() {
    for (let n = 0; n < N; n++) eStart[n + 1] = eStart[n] + adj[n].length;
    const E = eStart[N]; eTo = new Int32Array(E); eCost = new Float32Array(E); eType = new Uint8Array(E); eDur = new Float32Array(E); eRise = new Float32Array(E);
    for (let n = 0, k = 0; n < N; n++) for (const [to, cost, type, dur, rise] of adj[n]) { eTo[k] = to; eCost[k] = cost; eType[k] = type; eDur[k] = dur; eRise[k] = rise || 0; k++; }
    hf = new Float32Array(E + 2); hn = new Int32Array(E + 2);
    // Only the floors connected to the hall's main floor are places to go.
    let real = 0; for (let c = 0; c < C; c++) real += count[c];
    const seen = new Uint8Array(N); let best = []; main.fill(0);
    for (let c = 0; c < C && best.length < real / 2; c++) for (let s = c * MAXL, e = s + count[c]; s < e && best.length < real / 2; s++) { if (seen[s] || ys[s] > .1) continue; const q = [s]; seen[s] = 1; for (let h = 0; h < q.length; h++) for (let e = eStart[q[h]]; e < eStart[q[h] + 1]; e++) { const m = eTo[e]; if (!seen[m]) { seen[m] = 1; q.push(m); } } if (q.length > best.length) best = q; }
    for (const n of best) main[n] = 1;
    // High places worth holding, for whoever wants a view.
    perches.length = 0; for (let c = 0; c < C; c++) for (let n = c * MAXL, e = n + count[c]; n < e; n++) if (main[n] && ys[n] >= 2 && c % nx % 3 === 1 && ((c / nx) | 0) % 2 === 0) perches.push([cx(c % nx), cz((c / nx) | 0), ys[n]]);
    api.nodes = real;
  }
  // Makes the grid from the boxes as they are now. With rects ([minX, minZ, maxX, maxZ] of everything that changed) only
  // the cells whose answers can have changed are done again: a few ms instead of the whole map's tens.
  function rebuild(rects) {
    index();
    const all = () => true;
    if (!rects) {
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) floors(i, j);
      for (const l of adj) l.length = 0;
      for (let c = 0; c < C; c++) for (let n = c * MAXL, e = n + count[c]; n < e; n++) edges(n, all);
    } else for (const r of rects) {
      // D: cells whose list of boxes changed. A floor's edges look up to 5 cells away, and a drop is made by a floor up
      // to 4 cells from where it starts: lists are remade within 10 cells of D, by every floor within 14.
      const [i0, i1] = span(r[0], r[2], BOUNDS.minX, nx), [j0, j1] = span(r[1], r[3], BOUNDS.minZ, nz);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) floors(i, j);
      const a0 = Math.max(0, i0 - 10), a1 = Math.min(nx - 1, i1 + 10), b0 = Math.max(0, j0 - 10), b1 = Math.min(nz - 1, j1 + 10);
      const keep = n => { const c = (n / MAXL) | 0, i = c % nx, j = (c / nx) | 0; return i >= a0 && i <= a1 && j >= b0 && j <= b1; };
      for (let j = b0; j <= b1; j++) for (let i = a0; i <= a1; i++) for (let k = 0; k < MAXL; k++) adj[(j * nx + i) * MAXL + k].length = 0;
      for (let j = Math.max(0, j0 - 14); j <= Math.min(nz - 1, j1 + 14); j++) for (let i = Math.max(0, i0 - 14); i <= Math.min(nx - 1, i1 + 14); i++) { const c = j * nx + i; for (let n = c * MAXL, e = n + count[c]; n < e; n++) edges(n, keep); }
    }
    pack(); return api;
  }
  const cell = (x, z) => [Math.max(0, Math.min(nx - 1, Math.floor((x - BOUNDS.minX) / S))), Math.max(0, Math.min(nz - 1, Math.floor((z - BOUNDS.minZ) / S)))];
  const free = (x, z, y = 0) => { const i = Math.floor((x - BOUNDS.minX) / S), j = Math.floor((z - BOUNDS.minZ) / S); return nodeIn(i, j, y, STEP + .05) >= 0; };
  // The floor under a body whose feet are at y (edges get a little grace, as a body does).
  function support(x, z, y) { let top = 0; for (const b of solid) if (b.maxY > top && b.maxY <= y + STEP + .05 && within(b, x, z, .22)) top = b.maxY; return top; }
  // The usable node nearest to a point, on the floor nearest to height y.
  function nearest(x, z, y) {
    const [i, j] = cell(x, z); let best = -1, bs = 1e9;
    for (let r = 0; r < 16 && r < bs; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      const c = b * nx + a; for (let n = c * MAXL, e = n + count[c]; n < e; n++) { if (!main[n]) continue; const s = Math.hypot(di, dj) + Math.abs(ys[n] - y) * 5; if (s < bs) { bs = s; best = n; } }
    }
    return best;
  }
  const cellOf = n => (n / MAXL) | 0;
  // Straight walk between two points on one floor without leaving it.
  function clear(x0, z0, x1, z1, y = 0) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .25); for (let k = 1; k <= n; k++) { const i = Math.floor((x0 + (x1 - x0) * k / n - BOUNDS.minX) / S), j = Math.floor((z0 + (z1 - z0) * k / n - BOUNDS.minZ) / S), m = nodeIn(i, j, y, STEP); if (m < 0) return false; y = ys[m]; } return true; }
  // A*, on buffers made once.
  const g = new Float32Array(N), from = new Int32Array(N), via = new Int32Array(N), seen = new Int32Array(N), shut = new Int32Array(N);
  let size = 0, stamp = 0;
  const push = (f, n) => { let i = size++; while (i) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hf[i] = hf[p]; hn[i] = hn[p]; i = p; } hf[i] = f; hn[i] = n; };
  const pop = () => { const top = hn[0], f = hf[--size], n = hn[size]; let i = 0; for (;;) { let m = 2 * i + 1; if (m >= size) break; if (m + 1 < size && hf[m + 1] < hf[m]) m++; if (hf[m] >= f) break; hf[i] = hf[m]; hn[i] = hn[m]; i = m; } hf[i] = f; hn[i] = n; return top; };
  function path(x0, z0, x1, z1, y0 = 0, y1 = 0) {
    const start = nearest(x0, z0, y0), goal = nearest(x1, z1, y1); if (start < 0 || goal < 0) return [];
    const ti = cellOf(goal) % nx, tj = (cellOf(goal) / nx) | 0;
    const h = n => { const a = Math.abs(cellOf(n) % nx - ti), b = Math.abs(((cellOf(n) / nx) | 0) - tj); return (a > b ? a + .414 * b : b + .414 * a); };
    const reach = api.reach ?? 99;
    stamp++; size = 0; g[start] = 0; seen[start] = stamp; from[start] = -1; push(h(start), start);
    let found = false, guard = 0;
    while (size && guard++ < 30000) {
      const cur = pop(); if (shut[cur] === stamp) continue; shut[cur] = stamp; if (cur === goal) { found = true; break; }
      for (let e = eStart[cur]; e < eStart[cur + 1]; e++) {
        if (eRise[e] > reach) continue;   // higher than this match's bodies climb (api.reach, set by sim.js)
        const m = eTo[e], ng = g[cur] + eCost[e];
        if (seen[m] !== stamp || ng < g[m]) { seen[m] = stamp; g[m] = ng; from[m] = cur; via[m] = e; push(ng + h(m), m); }
      }
    }
    if (!found) return [];
    const nodes = []; for (let n = goal; n !== -1; n = from[n]) nodes.push(n); nodes.reverse();
    const at = n => [cx(cellOf(n) % nx), cz((cellOf(n) / nx) | 0), ys[n]];
    const out = []; let a = at(start), k = 1;
    // Walk runs are pulled straight; links keep their take-off and landing.
    while (k < nodes.length) {
      const e = via[nodes[k]];
      if (eType[e]) { const p = at(nodes[k]); p.link = { type: TYPES[eType[e]], dur: eDur[e], from: at(nodes[k - 1]) }; out.push(p); a = p; k++; continue; }
      let far = k; while (far + 1 < nodes.length && !eType[via[nodes[far + 1]]]) { const p = at(nodes[far + 1]); if (!clear(a[0], a[1], p[0], p[1], a[2])) break; far++; }
      a = at(nodes[far]); out.push(a); k = far + 1;
    }
    const last = out[out.length - 1];
    if (last && Math.hypot(last[0] - x1, last[1] - z1) < 1 && free(x1, z1, last[2])) { last[0] = x1; last[1] = z1; }
    else if (!last && free(x1, z1, a[2])) out.push([x1, z1, a[2]]);
    return out;
  }
  // One object for the life of the layout: rebuild() changes it in place, so the sim, the bots and the page go on
  // holding the same grid.
  const api = { path, clear, free, cell, support, perches, nx, nz, nodes: 0, reach: 99, rebuild };
  return rebuild();
}

// ---- The look: dark stone floor with brass seams, pale concrete blocks with lit edges, team light at each end.
function floorTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#2b2d33'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) { const x = Math.random() * 512, y = Math.random() * 512, r = 30 + Math.random() * 90, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 3 ? 'rgba(0,0,0,.16)' : 'rgba(120,125,140,.10)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 1600; i++) { const v = 34 + Math.random() * 24; g.fillStyle = `rgba(${v},${v + 2},${v + 6},.5)`; g.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 8, 2 + Math.random() * 8); }
  g.strokeStyle = 'rgba(190,160,100,.35)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 509, 509);
  g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1; g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();
  const t = new (T().CanvasTexture)(c); t.wrapS = t.wrapT = T().RepeatWrapping; t.repeat.set(27, 17); t.anisotropy = 8; t.colorSpace = T().SRGBColorSpace; return t;
}
function blockTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#85827b'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = 20 + Math.random() * 60, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 2 ? 'rgba(40,38,34,.20)' : 'rgba(190,186,176,.14)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 1400; i++) { const v = 96 + Math.random() * 70; g.fillStyle = `rgba(${v},${v - 3},${v - 8},.30)`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 3, 1 + Math.random() * 3); }
  for (let i = 0; i < 26; i++) { const x = Math.random() * 256; g.fillStyle = 'rgba(30,28,24,.10)'; g.fillRect(x, 0, 1 + Math.random() * 3, 40 + Math.random() * 180); }      // runs of dirt down the face
  // Cast panel seams with a light and a dark lip, and the form-tie holes of poured concrete.
  g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, 125, 256, 5); g.fillRect(125, 0, 5, 256); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, 130, 256, 2); g.fillRect(130, 0, 2, 256);
  for (const x of [32, 96, 160, 224]) for (const y of [32, 96, 160, 224]) { g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(x + .8, y + 1, 3.2, .2, 2.2); g.fill(); }
  const t = new (T().CanvasTexture)(c); t.wrapS = t.wrapT = T().RepeatWrapping; t.colorSpace = T().SRGBColorSpace; t.anisotropy = 8; return t;
}
// Ribbed steel sheet for the hall's walls, darker towards the floor.
function wallTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#4b4f5a'; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) { const q = g.createLinearGradient(x, 0, x + 32, 0); q.addColorStop(0, 'rgba(0,0,0,.34)'); q.addColorStop(.18, 'rgba(255,255,255,.10)'); q.addColorStop(.5, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.22)'); g.fillStyle = q; g.fillRect(x, 0, 32, 256); }
  for (let i = 0; i < 700; i++) { const v = 60 + Math.random() * 40; g.fillStyle = `rgba(${v},${v + 3},${v + 10},.22)`; g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 2 + Math.random() * 9); }
  g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, 256, 4); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, 4, 256, 2);
  const t = new (T().CanvasTexture)(c); t.wrapS = t.wrapT = T().RepeatWrapping; t.colorSpace = T().SRGBColorSpace; t.anisotropy = 4; return t;
}

export function buildArena(scene, L) {
  const THREE = T(), root = new THREE.Group(); root.name = 'Proving Hall'; scene.add(root);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(BOUNDS.maxX - BOUNDS.minX, BOUNDS.maxZ - BOUNDS.minZ), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: .42, metalness: .22 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  const tex = blockTexture(), edge = new THREE.LineBasicMaterial({ color: 0xfff1d6, transparent: true, opacity: .3 });
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTexture(), vertexColors: true, roughness: .62, metalness: .35 });
  // Static blocks are merged: one draw for all cover, one for the walls, one for the edges, one per strip colour.
  const coverGeos = [], wallGeos = [], edgeGeos = [], stripGeos = {}, contact = [], contactA = [];
  for (const b of L.boxes) {
    const w = b.maxX - b.minX, d = b.maxZ - b.minZ, h = b.maxY - b.minY;
    if (b.kind === 'barrier') {
      const side = b.side < 0 ? 0 : 1, m = new THREE.Mesh(new THREE.BoxGeometry(w, 4.2, d), new THREE.MeshBasicMaterial({ color: TEAM[side].color, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
      m.position.set((b.minX + b.maxX) / 2, 2.1, (b.minZ + b.maxZ) / 2); root.add(m); b.mesh = m; continue;
    }
    // A ring of vertices half a metre up carries the shade every block has where it meets the floor (light that never
    // got in there), as vertex colour: no lightmap, no extra draw.
    const g = new THREE.BoxGeometry(w, h, d, 1, 2, 1), low = -h / 2 + Math.min(.55, h * .4);
    // UVs in metres so the concrete texture keeps its scale on every block.
    const uv = g.attributes.uv, pos = g.attributes.position, nrm = g.attributes.normal, shade = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i); if (Math.abs(y) < 1e-4) pos.setY(i, low); const v = b.minY > .05 ? 1 : y < -h / 2 + 1e-4 ? .36 : Math.abs(y) < 1e-4 ? .9 : 1; shade[i * 3] = v * .97; shade[i * 3 + 1] = v * .98; shade[i * 3 + 2] = v; }
    g.setAttribute('color', new THREE.BufferAttribute(shade, 3));
    if (b.minY < .05) {                              // and the floor is darker round its foot
      const o = b.kind === 'wall' ? .9 : Math.min(.7, .3 + h * .16), a = b.kind === 'wall' ? .6 : .5, x0 = b.minX, x1 = b.maxX, z0 = b.minZ, z1 = b.maxZ;
      const P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0 - o, z0 - o], [x1 + o, z0 - o], [x1 + o, z1 + o], [x0 - o, z1 + o]];
      for (const k of [0, 1, 2, 3]) { const n = (k + 1) % 4; for (const j of [k, k + 4, n + 4, k, n + 4, n]) { contact.push(P[j][0], .012, P[j][1]); contactA.push(0, 0, 0, j < 4 ? a : 0); } }
    }
    for (let i = 0; i < uv.count; i++) { const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i)); const px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i); uv.setXY(i, ny > .5 ? px / 2 : nx > .5 ? pz / 2 : px / 2, ny > .5 ? pz / 2 : py / 2); }
    const cx0 = (b.minX + b.maxX) / 2, cz0 = (b.minZ + b.maxZ) / 2, cy0 = (b.minY + b.maxY) / 2;
    (b.kind === 'wall' ? wallGeos : coverGeos).push(g.clone().translate(cx0, cy0, cz0));
    if (walkable(b)) { edgeGeos.push(new THREE.EdgesGeometry(g).translate(cx0, cy0, cz0));
      // A glowing strip round the top, tinted by which half of the hall it is in.
      const cx = (b.minX + b.maxX) / 2, tint = Math.abs(cx) < 1 ? 0xfff1d6 : cx < 0 ? TEAM[0].color : TEAM[1].color;
      (stripGeos[tint] ??= []).push(new THREE.BoxGeometry(w + .02, .05, d + .02).translate(cx, b.maxY - .06, (b.minZ + b.maxZ) / 2)); }
  }
  const merge = window.ShowroomBufferGeometryUtils.mergeGeometries;
  const cover = new THREE.Mesh(merge(coverGeos), new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: .6, vertexColors: true, roughness: .78, metalness: .04, color: 0xffffff })); cover.castShadow = cover.receiveShadow = true; root.add(cover);
  const walls = new THREE.Mesh(merge(wallGeos), wallMat); walls.receiveShadow = true; root.add(walls);
  root.add(new THREE.LineSegments(merge(edgeGeos), edge));
  // Lit strips are brighter than white, so the picture chain's bloom catches them and they still read without it.
  for (const [tint, geos] of Object.entries(stripGeos)) root.add(new THREE.Mesh(merge(geos), new THREE.MeshBasicMaterial({ color: new THREE.Color(+tint).multiplyScalar(2.4) })));
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(contact, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(contactA, 4));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 1; root.add(m); }
  // The hall's structure: roof trusses under the dark ceiling, a lit band in each team's colour round its half, and the
  // pools the ceiling lights lay on the floor. All merged; five draws, no lights.
  { const steel = [], bandGeos = [[], []];
    for (let x = -20; x <= 20; x += 8) { steel.push(new THREE.BoxGeometry(.28, .7, 34).translate(x, 11.2, 0)); steel.push(new THREE.BoxGeometry(.5, .08, 34).translate(x, 10.85, 0)); }
    for (let z = -12.75; z <= 13; z += 8.5) steel.push(new THREE.BoxGeometry(54, .3, .22).translate(0, 11.4, z));
    for (const sx of [-1, 1]) for (const z of [-16.5, 16.5]) for (let x = 4.5; x < 27; x += 9) steel.push(new THREE.BoxGeometry(.5, 11, .5).translate(sx * x, 5.5, z));       // columns on the long walls
    const truss = new THREE.Mesh(merge(steel), new THREE.MeshStandardMaterial({ color: 0x23262d, roughness: .5, metalness: .7 })); root.add(truss);
    for (const s of [0, 1]) { const sx = TEAM[s].side;
      for (const z of [-16.97, 16.97]) { bandGeos[s].push(new THREE.BoxGeometry(26.6, .09, .05).translate(sx * 13.5, 3.4, z)); bandGeos[s].push(new THREE.BoxGeometry(26.6, .04, .05).translate(sx * 13.5, .5, z)); }
      bandGeos[s].push(new THREE.BoxGeometry(.05, .09, 34).translate(sx * 26.97, 3.4, 0));
      root.add(new THREE.Mesh(merge(bandGeos[s]), new THREE.MeshBasicMaterial({ color: new THREE.Color(TEAM[s].color).multiplyScalar(2.2) }))); }
    const c = document.createElement('canvas'); c.width = 64; c.height = 8; const q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 64, 0); gr.addColorStop(0, '#000'); gr.addColorStop(.5, '#fff'); gr.addColorStop(1, '#000'); q.fillStyle = gr; q.fillRect(0, 0, 64, 8);
    const poolTex = new THREE.CanvasTexture(c), pools = [];
    for (let x = -24; x <= 24; x += 8) pools.push(new THREE.PlaneGeometry(6.5, 32).rotateX(-Math.PI / 2).translate(x, .016, 0));
    const pool = new THREE.Mesh(merge(pools), new THREE.MeshBasicMaterial({ map: poolTex, color: 0xfff0d8, transparent: true, opacity: .09, depthWrite: false, blending: THREE.AdditiveBlending })); pool.renderOrder = 2; root.add(pool); }
  // Team light washes on the end walls, launch pads and capture pads.
  const glow = (color, w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.set(x, y, z); m.rotation.y = ry; root.add(m); return m; };
  const pads = [];
  for (const s of [0, 1]) {
    const sx = TEAM[s].side, c = TEAM[s].color;
    glow(c, 7, 5, sx * (BOUNDS.maxX - .02), 3, 0, sx < 0 ? Math.PI / 2 : -Math.PI / 2);
    for (const sp of L.spawns[s]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.55, .6, .08, 24), new THREE.MeshBasicMaterial({ color: c })); p.position.set(sp.x, .04, sp.z); root.add(p); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.9, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .8, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(sx * PAD_X, .03, 0); root.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .12, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.set(sx * PAD_X, .025, 0); root.add(disc);
    pads.push({ ring, disc });
    // Lane stripes in the team colour leading out of the bay.
    for (const z of [-4.2, 4.2]) { const st = new THREE.Mesh(new THREE.PlaneGeometry(4.8, .08), new THREE.MeshBasicMaterial({ color: c })); st.rotation.x = -Math.PI / 2; st.position.set(sx * 24.6, .02, z); root.add(st); }
  }
  // Centre mark where the neutral flag stands.
  const mark = new THREE.Mesh(new THREE.RingGeometry(.9, 1.05, 40), new THREE.MeshBasicMaterial({ color: 0xfff1d6, side: THREE.DoubleSide })); mark.rotation.x = -Math.PI / 2; mark.position.set(0, .03, 0); root.add(mark);
  // Ceiling of lights: long strips high up, drawn as unlit planes (no extra light sources).
  for (let x = -24; x <= 24; x += 8) { const s = new THREE.Mesh(new THREE.PlaneGeometry(.4, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff4e0).multiplyScalar(3) })); s.rotation.x = Math.PI / 2; s.position.set(x, 12, 0); root.add(s); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.MeshStandardMaterial({ color: 0x0c0d10, roughness: 1 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 12.1; root.add(ceil);
  return { root, pads, dispose: () => disposeTree(scene, root) };
}

// Frees everything a map put on the GPU: its geometry, materials and textures.
export function disposeTree(scene, root) {
  const done = new Set(), drop = o => { if (o && !done.has(o)) { done.add(o); o.dispose?.(); } };
  root.traverse(o => { drop(o.geometry); for (const m of [].concat(o.material || [])) { for (const v of Object.values(m)) if (v?.isTexture) drop(v); drop(m); } if (o.isInstancedMesh) o.dispose(); });
  scene.remove(root);
}
