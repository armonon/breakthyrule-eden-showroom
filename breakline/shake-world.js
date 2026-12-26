// SHAKE IT UP: the breakable building. Everything in it (floors, walls, stairs, posts, furniture) is one grid of cells
// 0.5 m wide and 0.25 m tall. Pure and deterministic: no THREE, DOM, clock or Math.random, so it runs in Node.
//
// The engine it plugs into is BREAKLINE's. arena.js hands every question about solid things to `boxes.world` when a layout
// has one: rays (sight, bullets, grenades), floors, pushing bodies out of walls, the walking grid and the boxes the shared
// movement collides with. So nothing else in the engine has to know the building can come apart.
//
//   hurt(x, y, z, nx, ny, nz, amount, spill)   damage where a bullet landed; a share goes to the six cells round it
//   blast(x, y, z, radius, amount)             damage in a ball, most in the middle
//   settle(reach)      what no longer hangs together: groups of cells taken out of the grid, ready to fall
//   land(group)        a fallen group comes to rest as rubble
//   broken             cells lost since the last drain(), as [cell index, material]
//
// Holding up: a cell stands if it can be traced back to the ground or to the building's outer shell. Straight up costs
// nothing; every half metre sideways costs 1 (2 through a badly damaged cell), hanging down costs 1; past `reach` it falls.
import { BOUNDS, BAY_X } from './arena.js?v=c80dc72931a2';

export const S = .5, V = .25;                                       // a cell: S wide, V tall
export const PITCH = 6, SLAB = .5;                                  // one storey, floor to floor, and its floor's thickness
export const NX = Math.round((BOUNDS.maxX - BOUNDS.minX) / S), NZ = Math.round((BOUNDS.maxZ - BOUNDS.minZ) / S);
export const REACH = 15;
export const STEP = .35, BODY = 8;                                  // a walkable step; headroom in cells (2 m)

// name, hit: the sound and dust of it (impacts.js materials), hp of one cell, colour, the colour inside once broken, pattern
export const MATERIALS = [
  null,
  { name: 'shell', hit: 'stone', hp: Infinity, color: 0x35405e, core: 0x35405e, look: 'panel' },
  { name: 'ceiling', hit: 'plaster', hp: 78, color: 0xe9dcc4, core: 0xb9a488, look: 'plain' },
  { name: 'boards', hit: 'wood', hp: 78, color: 0xb87a45, core: 0x8a5a34, look: 'boards' },
  { name: 'pier', hit: 'stone', hp: 190, color: 0xd9cdb8, core: 0x9b8f7f, look: 'stone' },
  { name: 'brick', hit: 'stone', hp: 120, color: 0xb4523a, core: 0x7a3a2c, look: 'brick' },
  { name: 'wall', hit: 'plaster', hp: 82, color: 0x2f8f8a, core: 0xc9b79a, look: 'plain' },
  { name: 'crate', hit: 'wood', hp: 64, color: 0xd09a55, core: 0x9a6b38, look: 'crate' },
  { name: 'timber', hit: 'wood', hp: 76, color: 0x7d4a2c, core: 0xa06a3e, look: 'boards' },
  { name: 'iron', hit: 'metal', hp: 230, color: 0xc8372d, core: 0x8d8f96, look: 'metal' },
  { name: 'glass', hit: 'glass', hp: 14, color: 0x9fe3ea, core: 0xcff4f6, look: 'glass' },
  { name: 'rubble', hit: 'stone', hp: 44, color: 0x9a8b7a, core: 0x7b6d60, look: 'stone' },
  { name: 'counter', hit: 'wood', hp: 70, color: 0x1f6f78, core: 0x9a6b38, look: 'panel' },
  { name: 'shelf', hit: 'wood', hp: 60, color: 0xe2b13c, core: 0x9a6b38, look: 'shelf' },
  { name: 'marble', hit: 'stone', hp: 150, color: 0xefe9e2, core: 0xbdb4ac, look: 'marble' },
  { name: 'booth', hit: 'wood', hp: 60, color: 0xe8573f, core: 0x9a6b38, look: 'stripes' },
  { name: 'rose', hit: 'plaster', hp: 82, color: 0xd9778a, core: 0xc9b79a, look: 'plain' },
  { name: 'tile', hit: 'stone', hp: 78, color: 0xf0e4cf, core: 0x8f8374, look: 'tile' },
  { name: 'tiled', hit: 'stone', hp: 86, color: 0xf2ede2, core: 0x8f8374, look: 'tile' },   // a wall in white tile
];
export const MAT = Object.fromEntries(MATERIALS.map((m, i) => [m?.name, i]).slice(1));
export const HIT = Object.fromEntries(MATERIALS.slice(1).map((m, i) => [i + 1, m.hit]));

export const cx = i => BOUNDS.minX + (i + .5) * S, cz = j => BOUNDS.minZ + (j + .5) * S;
const iOf = x => Math.floor((x - BOUNDS.minX) / S), jOf = z => Math.floor((z - BOUNDS.minZ) / S);

export function createWorld(storeys, top = 5) {
  const NY = Math.round((storeys * PITCH - PITCH + top + .001) / V) + 4, N = NX * NZ * NY, H = NY * V;
  const mat = new Uint8Array(N), hp = new Float32Array(N), dead = new Uint8Array(N);   // dead: was solid once
  let plan = null;                                                  // mat as built, for reset()
  const at = (i, j, k) => (j * NX + i) * NY + k;
  const solidAt = (i, j, k) => i < 0 || j < 0 || i >= NX || j >= NZ || k < 0 ? true : k >= NY ? false : mat[(j * NX + i) * NY + k] !== 0;
  const W = { NX, NY, NZ, N, H, storeys, mat, hp, dead, at, solidAt, rev: 1, broken: [], groups: [] };

  // ---------------------------------------------------------------- changes, by 4 m squares of the plan
  const Q = 8, QX = Math.ceil(NX / Q), QZ = Math.ceil(NZ / Q), gen = new Int32Array(QX * QZ).fill(1);
  W.dirty = new Set();                                              // cells' squares and storeys that must be drawn again (shake-view.js)
  W.tell = null;                                                    // tell(i, j, k): a cell changed
  function changed(i, j, k) {
    W.rev++; W.tell?.(i, j, k);
    for (let b = Math.max(0, (j - 6) >> 3), be = Math.min(QZ - 1, (j + 6) >> 3); b <= be; b++) for (let a = Math.max(0, (i - 6) >> 3), ae = Math.min(QX - 1, (i + 6) >> 3); a <= ae; a++) gen[b * QX + a]++;
  }

  // ---------------------------------------------------------------- building
  W.fill = (x0, x1, z0, z1, y0, y1, m) => {
    const i0 = Math.max(0, Math.round((x0 - BOUNDS.minX) / S)), i1 = Math.min(NX, Math.round((x1 - BOUNDS.minX) / S)), j0 = Math.max(0, Math.round((z0 - BOUNDS.minZ) / S)), j1 = Math.min(NZ, Math.round((z1 - BOUNDS.minZ) / S)), k0 = Math.max(0, Math.round(y0 / V)), k1 = Math.min(NY, Math.round(y1 / V));
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) for (let k = k0; k < k1; k++) { const n = at(i, j, k); mat[n] = m; hp[n] = m ? MATERIALS[m].hp : 0; }
    whole = true;
  };
  W.done = () => { plan = mat.slice(); supportAll(); planSup = sup.slice(); for (let q = 0; q < gen.length; q++) gen[q]++; W.rev++; };
  // The whole building as new.
  W.reset = () => {
    for (let n = 0; n < N; n++) if (mat[n] !== plan[n] || dead[n] || hp[n] !== (plan[n] ? MATERIALS[plan[n]].hp : 0)) {
      if (mat[n] !== plan[n]) changed(((n / NY) | 0) % NX, (n / NY / NX) | 0, n % NY); else W.tell?.(((n / NY) | 0) % NX, (n / NY / NX) | 0, n % NY);   // the walking grid keeps what it knows about the rest
      mat[n] = plan[n]; hp[n] = plan[n] ? MATERIALS[plan[n]].hp : 0; dead[n] = 0;
    }
    sup.set(planSup); gone.length = weaker.length = fresh.length = 0; whole = false; W.broken.length = 0; W.groups.length = 0; W.unsettled = false; W.rev++;
  };
  W.original = n => plan ? plan[n] : 0;

  // ---------------------------------------------------------------- questions the engine asks
  const cellBox = (i, j, k) => { const m = mat[at(i, j, k)]; return { minX: BOUNDS.minX + i * S, maxX: BOUNDS.minX + (i + 1) * S, minZ: BOUNDS.minZ + j * S, maxZ: BOUNDS.minZ + (j + 1) * S, minY: k * V, maxY: (k + 1) * V, kind: 'cover', mat: MATERIALS[m].hit, cell: at(i, j, k) }; };
  const edge = [
    { minX: BOUNDS.minX - 1, maxX: BOUNDS.minX, minZ: BOUNDS.minZ - 1, maxZ: BOUNDS.maxZ + 1, minY: 0, maxY: H, kind: 'wall', mat: 'stone' }, { minX: BOUNDS.maxX, maxX: BOUNDS.maxX + 1, minZ: BOUNDS.minZ - 1, maxZ: BOUNDS.maxZ + 1, minY: 0, maxY: H, kind: 'wall', mat: 'stone' },
    { minX: BOUNDS.minX - 1, maxX: BOUNDS.maxX + 1, minZ: BOUNDS.minZ - 1, maxZ: BOUNDS.minZ, minY: 0, maxY: H, kind: 'wall', mat: 'stone' }, { minX: BOUNDS.minX - 1, maxX: BOUNDS.maxX + 1, minZ: BOUNDS.maxZ, maxZ: BOUNDS.maxZ + 1, minY: 0, maxY: H, kind: 'wall', mat: 'stone' },
  ];
  W.edge = edge;
  // Straight through the cells to the first solid one. Same answer as arena.js rayBoxes: { t, box | 'floor' | null }.
  W.ray = (barriers, ox, oy, oz, dx, dy, dz, max = 200) => {
    let best = max, box = null;
    for (const b of barriers) { if (b.kind !== 'barrier' || !b.up) continue; let t0 = 0, t1 = best, ok = true;
      for (let a = 0; a < 3 && ok; a++) { const o = a === 0 ? ox : a === 1 ? oy : oz, d = a === 0 ? dx : a === 1 ? dy : dz, lo = a === 0 ? b.minX : a === 1 ? b.minY : b.minZ, hi = a === 0 ? b.maxX : a === 1 ? b.maxY : b.maxZ;
        if (Math.abs(d) < 1e-9) { ok = o >= lo && o <= hi; continue; } let p = (lo - o) / d, q = (hi - o) / d; if (p > q) { const s = p; p = q; q = s; } if (p > t0) t0 = p; if (q < t1) t1 = q; ok = t0 <= t1; }
      if (ok && t0 < best) { best = t0; box = b; } }
    let i = iOf(ox), j = jOf(oz), k = Math.floor(oy / V), t = 0;
    const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, sk = dy > 0 ? 1 : -1;
    const di = Math.abs(dx) < 1e-9 ? Infinity : S / Math.abs(dx), dj = Math.abs(dz) < 1e-9 ? Infinity : S / Math.abs(dz), dk = Math.abs(dy) < 1e-9 ? Infinity : V / Math.abs(dy);
    let ti = di === Infinity ? Infinity : ((dx > 0 ? BOUNDS.minX + (i + 1) * S - ox : ox - BOUNDS.minX - i * S) / Math.abs(dx)), tj = dj === Infinity ? Infinity : ((dz > 0 ? BOUNDS.minZ + (j + 1) * S - oz : oz - BOUNDS.minZ - j * S) / Math.abs(dz)), tk = dk === Infinity ? Infinity : ((dy > 0 ? (k + 1) * V - oy : oy - k * V) / Math.abs(dy));
    for (let guard = 0; guard < 600; guard++) {
      if (t >= best) return { t: best, box };
      if (k < 0) return { t, box: 'floor' };
      if (i < 0 || j < 0 || i >= NX || j >= NZ) { if (k < NY) return { t, box: edge[i < 0 ? 0 : i >= NX ? 1 : j < 0 ? 2 : 3] }; return { t: best, box }; }
      if (k >= NY) { if (dy >= 0) return { t: best, box }; }
      else if (mat[(j * NX + i) * NY + k]) return { t, box: cellBox(i, j, k) };
      if (ti <= tj && ti <= tk) { t = ti; ti += di; i += si; } else if (tj <= tk) { t = tj; tj += dj; j += sj; } else { t = tk; tk += dk; k += sk; }
    }
    return { t: best, box };
  };
  // Is the way open? (no answer about what is hit: the lamps' shadows and other cheap questions)
  W.floorAt = (x, z, below = 99) => {
    const i = iOf(x), j = jOf(z); if (i < 0 || j < 0 || i >= NX || j >= NZ) return 0;
    const c = (j * NX + i) * NY; for (let k = Math.min(NY, Math.floor((below + .05) / V + 1e-6)); k > 0; k--) if (mat[c + k - 1]) return k * V; return 0;
  };
  // Nothing under a whole body (feet at y, half a step of grace).
  W.void = (x, z, y, r = .32) => { for (const a of [-r, 0, r]) for (const b of [-r, 0, r]) if (W.floorAt(x + a, z + b, y + .1) > y - .4) return false; return y > .4; };
  W.pushOut = (px, pz, feet, R = .36) => {
    const k0 = Math.max(0, Math.floor((feet + .3) / V + 1e-6)), k1 = Math.min(NY - 1, Math.ceil((feet + 1.7) / V - 1e-6) - 1);
    for (let pass = 0; pass < 2; pass++) {
      let moved = false;
      for (let j = Math.max(0, jOf(pz - R)), je = Math.min(NZ - 1, jOf(pz + R)); j <= je; j++) for (let i = Math.max(0, iOf(px - R)), ie = Math.min(NX - 1, iOf(px + R)); i <= ie; i++) {
        const c = (j * NX + i) * NY; let hit = false; for (let k = k0; k <= k1 && !hit; k++) hit = mat[c + k] !== 0; if (!hit) continue;
        const x0 = BOUNDS.minX + i * S, z0 = BOUNDS.minZ + j * S, qx = Math.max(x0, Math.min(x0 + S, px)), qz = Math.max(z0, Math.min(z0 + S, pz)), dx = px - qx, dz = pz - qz, d = Math.hypot(dx, dz);
        if (d >= R - 1e-6) continue; moved = true;
        if (d > 1e-5) { px = qx + dx / d * R; pz = qz + dz / d * R; continue; }
        // Inside the cell: out through its nearest side that is open.
        const col = (a, b) => { if (a < 0 || b < 0 || a >= NX || b >= NZ) return true; const e = (b * NX + a) * NY; for (let k = k0; k <= k1; k++) if (mat[e + k]) return true; return false; };
        const outs = [[px - x0, x0 - R, pz, i - 1, j], [x0 + S - px, x0 + S + R, pz, i + 1, j], [pz - z0, px, z0 - R, i, j - 1], [z0 + S - pz, px, z0 + S + R, i, j + 1]].map(o => [o[0] + (col(o[3], o[4]) ? 5 : 0), o[1], o[2]]).sort((a, b) => a[0] - b[0])[0];
        px = outs[1]; pz = outs[2];
      }
      if (!moved) break;
    }
    return [Math.max(BOUNDS.minX + .4, Math.min(BOUNDS.maxX - .4, px)), Math.max(BOUNDS.minZ + .4, Math.min(BOUNDS.maxZ - .4, pz))];
  };

  // ---------------------------------------------------------------- the boxes the shared movement collides with
  // Only what is within 7 m of the player, joined into as few boxes as it takes; made again when the player has moved
  // on or something near has broken. parkour.js reads its lists again when their lengths change, so a few far-off stubs
  // (never the same number twice running) say "read again".
  W.movement = barriers => {
    let focus = { x: 0, z: 0 }, fx = 1e9, fz = 1e9, seen = -1, turn = 0, walls = [], surfaces = [];
    const wallOf = b => { if (!b.wall) { b.wall = [(b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2, b.maxX - b.minX, b.maxZ - b.minZ, 60]; if (b.minY > 0) b.wall.push(b.minY); } return b.wall; };
    const stubs = Array.from({ length: 5 }, (_, n) => Array.from({ length: n }, (_, k) => ({ minX: 9e5 + k, maxX: 9e5 + k + .1, minZ: 9e5, maxZ: 9e5 + .1, top: -10, bottom: -11 })));
    // held: an empty world, while the controller is made and put back to its start (it checks that its world is the one it began with).
    const NONE = [], out = {
      follow(p) { focus = p; fx = 1e9; },
      refresh() {
        const near = Math.abs(focus.x - fx) < 2 && Math.abs(focus.z - fz) < 2; let up = 0; for (const b of barriers) if (b.up) up++;
        if (near && seen === W.rev * 8 + up) return; fx = focus.x; fz = focus.z; seen = W.rev * 8 + up; turn = (turn + 1) % 5;
        const R = 7, i0 = Math.max(0, iOf(fx - R)), i1 = Math.min(NX - 1, iOf(fx + R)), j0 = Math.max(0, jOf(fz - R)), j1 = Math.min(NZ - 1, jOf(fz + R));
        walls = barriers.filter(b => b.kind === 'barrier' && b.up).map(wallOf).concat(edge.map(wallOf)); surfaces = stubs[turn];
        let open = new Map();   // runs still growing towards +z: "i0:i1:k0:k1" -> [i0, i1, j0, k0, k1]
        for (let j = j0; j <= j1; j++) {
          const row = [], live = new Map();   // this row's strips, joined along x
          for (let i = i0; i <= i1; i++) {
            const c = (j * NX + i) * NY, here = new Map();
            for (let k = 0; k < NY; k++) { if (!mat[c + k]) continue; const a = k; while (k < NY && mat[c + k]) k++; const key = a * 1000 + k, s = live.get(key); if (s && s[1] === i - 1) { s[1] = i; here.set(key, s); } else { const n = [i, i, a, k]; row.push(n); here.set(key, n); } }
            live.clear(); for (const [k, s] of here) live.set(k, s);
          }
          const next = new Map();
          for (const [a, b, k0, k1] of row) { const key = ((a * 200 + b) * 200 + k0) * 200 + k1, s = open.get(key); if (s) { open.delete(key); next.set(key, s); } else next.set(key, [a, b, j, k0, k1]); }
          for (const s of open.values()) close(s, j); open = next;
        }
        for (const s of open.values()) close(s, j1 + 1);
      },
      held: true, get walls() { if (out.held) return NONE; out.refresh(); return walls; }, get surfaces() { if (out.held) return NONE; out.refresh(); return surfaces; },
    };
    function close([a, b, j, k0, k1], je) { walls.push([BOUNDS.minX + (a + b + 1) / 2 * S, BOUNDS.minZ + (j + je) / 2 * S, (b - a + 1) * S, (je - j) * S, k1 * V, ...(k0 ? [k0 * V] : [])]); }
    return out;
  };

  // ---------------------------------------------------------------- breaking
  function lose(n, credit) {
    const m = mat[n]; if (!m || hp[n] === Infinity) return; mat[n] = 0; hp[n] = 0; dead[n] = 1; gone.push(n); const c = (n / NY) | 0;
    changed(c % NX, (c / NX) | 0, n % NY); W.broken.push(n, m); W.unsettled = true; if (credit !== undefined) W.credit = credit;
  }
  function wound(n, amount, credit) {
    if (!mat[n] || hp[n] === Infinity || !(amount > 0)) return; const full = MATERIALS[mat[n]].hp, was = Math.ceil(hp[n] / full * 4); if (hp[n] >= full * .5 && hp[n] - amount < full * .5) weaker.push(n); hp[n] -= amount;
    if (hp[n] <= 0) lose(n, credit); else if (Math.ceil(hp[n] / full * 4) !== was) { const c = (n / NY) | 0; W.tell?.(c % NX, (c / NX) | 0, n % NY); }   // the cracks show in quarters
  }
  W.wound = wound; W.lose = lose;
  W.hurt = (n, amount, spill = .3, credit) => {
    const c = (n / NY) | 0, i = c % NX, j = (c / NX) | 0, k = n % NY; wound(n, amount, credit); if (!spill) return; const s = amount * spill;
    if (i) wound(n - NY, s, credit); if (i < NX - 1) wound(n + NY, s, credit); if (j) wound(n - NY * NX, s, credit); if (j < NZ - 1) wound(n + NY * NX, s, credit); if (k) wound(n - 1, s, credit); if (k < NY - 1) wound(n + 1, s, credit);
  };
  W.blast = (x, y, z, r, amount, credit) => {
    for (let j = Math.max(0, jOf(z - r)), je = Math.min(NZ - 1, jOf(z + r)); j <= je; j++) for (let i = Math.max(0, iOf(x - r)), ie = Math.min(NX - 1, iOf(x + r)); i <= ie; i++) for (let k = Math.max(0, Math.floor((y - r) / V)), ke = Math.min(NY - 1, Math.floor((y + r) / V)); k <= ke; k++) {
      const d = Math.hypot(cx(i) - x, (k + .5) * V - y, cz(j) - z); if (d < r) wound(at(i, j, k), amount * (1 - (d / r) ** 2), credit);
    }
  };
  W.drain = () => { const b = W.broken; W.broken = []; return b; };

  // ---------------------------------------------------------------- what still hangs together
  // Every solid cell carries what it costs to hold it up: nothing on the ground, on the shell or straight above something
  // held, one for each cell sideways or down from there (two through something weak). Beyond REACH nothing holds it. Kept up
  // to date from the cells that have changed, so a hole in the floor asks only about the cells round it.
  const FAR = 255, sup = new Uint8Array(N).fill(FAR), row = NY * NX; let planSup = null, whole = true;
  const gone = [], weaker = [], fresh = [], buckets = Array.from({ length: REACH + 3 }, () => []);
  const footing = n => { const k = n % NY, c = (n / NY) | 0, i = c % NX; return k === 0 || mat[n] === 1 || i === 0 || i === NX - 1 || c < NX || c >= NX * (NZ - 1); };
  const weight = n => hp[n] < MATERIALS[mat[n]].hp * .5 ? 2 : 1;
  // The cells beside n, and what it costs to be held by them / to hold them: [above, below, west, east, north, south]
  const NB = new Int32Array(6), around = n => { const k = n % NY, c = (n / NY) | 0, i = c % NX; NB[0] = k < NY - 1 ? n + 1 : -1; NB[1] = k ? n - 1 : -1; NB[2] = i ? n - NY : -1; NB[3] = i < NX - 1 ? n + NY : -1; NB[4] = c >= NX ? n - row : -1; NB[5] = c < NX * (NZ - 1) ? n + row : -1; };
  const best = n => { around(n); let b = FAR; for (let a = 0; a < 6; a++) { const m = NB[a]; if (m < 0 || !mat[m] || sup[m] === FAR) continue; const v = sup[m] + (a === 0 ? 1 : a === 1 ? 0 : weight(m)); if (v < b) b = v; } return b; };
  function spreadOut() {
    for (let d = 0; d <= REACH; d++) { const q = buckets[d];
      for (let h = 0; h < q.length; h++) { const n = q[h]; if (sup[n] !== d) continue; around(n); const w = weight(n);
        for (let a = 0; a < 6; a++) { const m = NB[a]; if (m < 0 || !mat[m]) continue; const e = d + (a === 0 ? 0 : a === 1 ? 1 : w); if (e <= REACH && e < sup[m]) { sup[m] = e; buckets[e].push(m); } } }
      q.length = 0; }
  }
  function supportAll() { sup.fill(FAR); for (let n = 0; n < N; n++) if (mat[n] && footing(n)) { sup[n] = 0; buckets[0].push(n); } spreadOut(); gone.length = weaker.length = fresh.length = 0; whole = false; }
  function supportAgain() {
    const ask = [], lost = [];
    const near = n => { around(n); for (let a = 0; a < 6; a++) { const m = NB[a]; if (m >= 0 && mat[m] && sup[m] !== FAR) ask.push(m); } };
    for (const n of gone) sup[n] = FAR; for (const n of gone) near(n); for (const n of weaker) if (mat[n]) near(n);
    while (ask.length) { const n = ask.pop(); if (sup[n] === FAR || footing(n) || best(n) <= sup[n]) continue; sup[n] = FAR; lost.push(n); near(n); }
    for (const list of [lost, fresh]) for (const n of list) { if (!mat[n]) continue; const b = footing(n) ? 0 : best(n); if (b <= REACH && b < sup[n]) { sup[n] = b; buckets[b].push(n); } }
    spreadOut(); const loose = lost.concat(fresh); gone.length = weaker.length = fresh.length = 0; return loose;
  }
  W.support = { sup, all: supportAll };
  const seenBy = new Uint32Array(N); let round = 0;
  W.settle = (reach = REACH) => {
    let from = null; if (whole) supportAll(); else from = supportAgain();
    // Everything held by nothing, or by too little in a quake, falls, joined into groups that touch.
    const loose = n => mat[n] !== 0 && sup[n] > reach && hp[n] !== Infinity, out = []; round++;
    const take = s => {
      if (!loose(s) || seenBy[s] === round) return; const cells = [], q = [s]; seenBy[s] = round;
      while (q.length) { const n = q.pop(); cells.push(n, mat[n]); around(n); for (let a = 0; a < 6; a++) { const m = NB[a]; if (m >= 0 && seenBy[m] !== round && loose(m)) { seenBy[m] = round; q.push(m); } } }
      if (cells.length <= 6) { for (let a = 0; a < cells.length; a += 2) lose(cells[a]); return; }   // crumbs just break
      out.push(group(cells));
    };
    if (from && reach >= REACH) for (const n of from) take(n); else for (let n = 0; n < N; n++) if (sup[n] > reach && mat[n]) take(n);
    W.unsettled = false; return out;
  };
  // Takes a group out of the grid and works out how far it falls.
  function group(cells) {
    const cols = new Map();
    for (let a = 0; a < cells.length; a += 2) { const n = cells[a], c = (n / NY) | 0, k = n % NY, s = cols.get(c); if (!s) cols.set(c, { low: k, n: 1 }); else { s.low = Math.min(s.low, k); s.n++; } }
    for (let a = 0; a < cells.length; a += 2) { const n = cells[a], c = (n / NY) | 0; mat[n] = 0; hp[n] = 0; dead[n] = 1; gone.push(n); changed(c % NX, (c / NX) | 0, n % NY); }
    let drop = 1e9; for (const [c, s] of cols) { let k = s.low; while (k > 0 && !mat[c * NY + k - 1]) k--; drop = Math.min(drop, (s.low - k) * V); }
    let x = 0, z = 0, y = 1e9; for (const [c, s] of cols) { x += cx(c % NX); z += cz((c / NX) | 0); y = Math.min(y, s.low * V); }
    drop = Math.max(.1, drop);
    return { cells, cols, drop, x: x / cols.size, y, z: z / cols.size, t: 0, dur: Math.sqrt(2 * drop / 18), size: cells.length / 2, credit: W.credit };
  }
  // Down: a share of it is left as rubble, and the floor it lands on takes the blow.
  W.land = g => {
    const lifted = [];
    for (const [c, s] of g.cols) {
      let k = Math.max(0, s.low - Math.round(g.drop / V)); while (k > 0 && !mat[c * NY + k - 1]) k--;
      if (k) W.wound(c * NY + k - 1, 14 + s.n * 9, g.credit);
      if (k && !mat[c * NY + k - 1]) continue;
      const i = c % NX, j = (c / NX) | 0, n = Math.min(3, Math.round(s.n * .4 + ((i * 7 + j * 13) % 5) * .2));
      for (let a = 0; a < n && k + a < NY && !mat[c * NY + k + a]; a++) { const m = c * NY + k + a; mat[m] = MAT.rubble; fresh.push(m); hp[m] = MATERIALS[MAT.rubble].hp; dead[m] = 1; changed(i, j, k + a); }
      if (n) lifted.push(c, k, k + n);
    }
    W.unsettled = true; return lifted;
  };

  // ---------------------------------------------------------------- the walking grid
  // A place to stand is a column and a height in cells; whether it can be stood on, and where it leads, is worked out the
  // first time a search asks and forgotten when anything within 3 m changes. The same interface as arena.js navGrid.
  W.nav = () => {
    const L = NY + 1, M = NX * NZ * L, okAt = new Int32Array(M), adjAt = new Int32Array(M), adj = new Array(M), TYPES = ['walk', 'jump', 'climb', 'drop', 'vault'], PER = 8.8;
    const g = new Float32Array(M), from = new Int32Array(M), how = new Array(M), seen = new Int32Array(M), shut = new Int32Array(M);
    const genOf = (i, j) => gen[(j >> 3) * QX + (i >> 3)];
    const open = (i, j, k0, k1) => { if (i < 0 || j < 0 || i >= NX || j >= NZ) return false; const c = (j * NX + i) * NY; for (let k = Math.max(0, k0), e = Math.min(NY, k1); k < e; k++) if (mat[c + k]) return false; return true; };
    // Room for a body whose feet are at height k: this column and the ones round it (a step up beside it is fine).
    const room = (i, j, k) => { if (!open(i, j, k, k + BODY)) return false; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if ((a || b) && !open(i + a, j + b, k + 1, k + BODY)) return false; return true; };
    const stand = (i, j, k) => {
      if (i < 0 || j < 0 || i >= NX || j >= NZ || k < 0 || k > NY) return false; const c = j * NX + i, n = c * L + k, s = genOf(i, j);
      if (okAt[n] >> 1 === s) return (okAt[n] & 1) === 1;
      const ok = (k === 0 || mat[c * NY + k - 1] !== 0) && Math.abs(cx(i)) < BAY_X - .4 && room(i, j, k); okAt[n] = s * 2 + (ok ? 1 : 0); return ok;
    };
    // The standing height in a column nearest to k, within a step.
    const level = (i, j, k) => stand(i, j, k) ? k : stand(i, j, k + 1) ? k + 1 : stand(i, j, k - 1) ? k - 1 : -1;
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    function edges(n) {
      const c = (n / L) | 0, k = n % L, i = c % NX, j = (c / NX) | 0, s = genOf(i, j); if (adjAt[n] === s) return adj[n];
      const out = [];   // [node, cost, type, seconds]
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const m = level(i + a, j + b, k); if (m < 0) continue; if (a && b && (level(i + a, j, k) < 0 || level(i, j + b, k) < 0)) continue; out.push([((j + b) * NX + i + a) * L + m, a && b ? 1.414 : 1, 0, 0]); }
      for (const [a, b] of DIRS) {
        if (level(i + a, j + b, k) >= 0) continue;
        // Up: a ledge up to 2.25 m above, within 1.5 m.
        for (let d = 1, got = false; d <= 3 && !got; d++) for (let u = 2; u <= 9; u++) if (stand(i + a * d, j + b * d, k + u)) { if (!open(i, j, k, k + u + 7)) break; let ok = true; for (let e = 1; e < d && ok; e++) ok = open(i + a * e, j + b * e, k + u + 1, k + u + 7); if (!ok) break; const dy = u * V; out.push([((j + b * d) * NX + i + a * d) * L + k + u, (dy <= 1.25 ? .55 : .9) * PER + d, dy <= 1.25 ? 1 : 2, dy <= 1.25 ? .55 : .9]); got = true; break; }
        // Down: off an edge or through a hole, a storey at most.
        for (let d = 1; d <= 3; d++) { const x = i + a * d, z = j + b * d; if (!open(x, z, k, k + 7)) break; if (d === 1 && mat[at(x, z, Math.max(0, k - 1))] && k) continue; let m = k; const cc = (z * NX + x) * NY; while (m > 0 && !mat[cc + m - 1]) m--; if (k - m >= 2 && k - m <= 26 && stand(x, z, m)) { const dy = (k - m) * V, t = .25 + Math.sqrt(2 * dy / 15); out.push([(z * NX + x) * L + m, t * PER + d, 3, t]); break; } }
        // Over something low.
        for (let d = 2, low = false; d <= 4; d++) { const x = i + a * (d - 1), z = j + b * (d - 1); if (!open(x, z, k + 5, k + 8)) break; low ||= !open(x, z, k + 2, k + 5); const m = level(i + a * d, j + b * d, k); if (m >= 0) { if (low) out.push([((j + b * d) * NX + i + a * d) * L + m, .55 * PER + d, 4, .55]); break; } }
      }
      adjAt[n] = s; adj[n] = out; return out;
    }
    const kOf = y => Math.max(0, Math.min(NY, Math.round(y / V)));
    const cell = (x, z) => [Math.max(0, Math.min(NX - 1, iOf(x))), Math.max(0, Math.min(NZ - 1, jOf(z)))];
    const free = (x, z, y = 0) => { const k = kOf(y); return level(iOf(x), jOf(z), k) >= 0; };
    function clear(x0, z0, x1, z1, y = 0) { const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / .25); let k = kOf(y); for (let q = 1; q <= n; q++) { k = level(iOf(x0 + (x1 - x0) * q / n), jOf(z0 + (z1 - z0) * q / n), k); if (k < 0) return false; } return true; }
    // The floor under a body whose feet are at y (edges get a little grace, as a body does).
    function support(x, z, y) {
      let best = 0; const top = Math.floor((y + STEP + .05) / V + 1e-6);
      for (let j = Math.max(0, jOf(z - .2)), je = Math.min(NZ - 1, jOf(z + .2)); j <= je; j++) for (let i = Math.max(0, iOf(x - .2)), ie = Math.min(NX - 1, iOf(x + .2)); i <= ie; i++) { const c = (j * NX + i) * NY; for (let k = Math.min(NY, top); k > best; k--) if (mat[c + k - 1]) { best = k; break; } }
      return best * V;
    }
    function nearest(x, z, y) {
      const [i, j] = cell(x, z), k = kOf(y); let best = -1, bs = 1e9;
      for (let r = 0; r < 8 && r < bs; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        for (let u = 0; u <= 14; u++) for (const m of u ? [k - u, k + u] : [k]) { const s = Math.hypot(a, b) + u * 1.2 * (m > k ? 1.6 : 1); if (s >= bs) continue; if (stand(i + a, j + b, m)) { bs = s; best = ((j + b) * NX + i + a) * L + m; } } }
      return best;
    }
    const hf = [], hn = []; let size = 0, stamp = 0;
    const push = (f, n) => { let i = size++; while (i) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hf[i] = hf[p]; hn[i] = hn[p]; i = p; } hf[i] = f; hn[i] = n; };
    const pop = () => { const top = hn[0], f = hf[--size], n = hn[size]; let i = 0; for (;;) { let m = 2 * i + 1; if (m >= size) break; if (m + 1 < size && hf[m + 1] < hf[m]) m++; if (hf[m] >= f) break; hf[i] = hf[m]; hn[i] = hn[m]; i = m; } hf[i] = f; hn[i] = n; return top; };
    const xyz = n => { const c = (n / L) | 0; return [cx(c % NX), cz((c / NX) | 0), (n % L) * V]; };
    // A search that can't get there gives the way to the nearest place it reached.
    function path(x0, z0, x1, z1, y0 = 0, y1 = 0, limit = 5000) {
      const start = nearest(x0, z0, y0), goal = nearest(x1, z1, y1); if (start < 0 || goal < 0) return [];
      const gc = (goal / L) | 0, ti = gc % NX, tj = (gc / NX) | 0, tk = goal % L;
      const h = n => { const c = (n / L) | 0, a = Math.abs(c % NX - ti), b = Math.abs(((c / NX) | 0) - tj), u = tk - n % L; return Math.max((a > b ? a + .414 * b : b + .414 * a), 0) + (u > 0 ? u * .5 : u * -.12); };
      stamp++; size = 0; g[start] = 0; seen[start] = stamp; from[start] = -1; let near = start, nh = h(start); push(nh, start); let end = -1;
      for (let guard = 0; size && guard < limit; guard++) {
        const cur = pop(); if (shut[cur] === stamp) { guard--; continue; } shut[cur] = stamp; if (cur === goal) { end = goal; break; }
        for (const e of edges(cur)) { const m = e[0], ng = g[cur] + e[1]; if (seen[m] !== stamp || ng < g[m]) { seen[m] = stamp; g[m] = ng; from[m] = cur; how[m] = e; const hm = h(m); if (hm < nh) { nh = hm; near = m; } push(ng + hm * 1.3, m); } }
      }
      W.lastPath = end >= 0; if (end < 0) end = near;
      const nodes = []; for (let n = end; n !== -1; n = from[n]) nodes.push(n); nodes.reverse();
      const out = []; let a = xyz(start), k = 1;
      while (k < nodes.length) {
        const e = how[nodes[k]];
        if (e[2]) { const p = xyz(nodes[k]); p.link = { type: TYPES[e[2]], dur: e[3], from: xyz(nodes[k - 1]) }; const f = p.link.from; if (!out.length || Math.hypot(a[0] - f[0], a[1] - f[1]) > .1) { /* take-off reached by the leg before */ } out.push(p); a = p; k++; continue; }
        let far = k; while (far + 1 < nodes.length && !how[nodes[far + 1]][2]) { const p = xyz(nodes[far + 1]); if (Math.abs(p[2] - a[2]) > 3 || !clear(a[0], a[1], p[0], p[1], a[2])) break; far++; }
        a = xyz(nodes[far]); out.push(a); k = far + 1;
      }
      const last = out[out.length - 1];
      if (end === goal) { if (last && Math.hypot(last[0] - x1, last[1] - z1) < 1 && free(x1, z1, last[2])) { last[0] = x1; last[1] = z1; } else if (!last && free(x1, z1, a[2])) out.push([x1, z1, a[2]]); }
      return out;
    }
    const perches = [];
    for (let j = 1; j < NZ; j += 4) for (let i = 1; i < NX; i += 4) for (let k = 8; k <= NY; k++) if (k % 24 >= 8 && stand(i, j, k)) perches.push([cx(i), cz(j), k * V]);
    // Every way from everywhere, worked out before anybody asks: the first searches of a match are as quick as the later ones.
    function warm() { for (let c = 0; c < NX * NZ; c++) for (let k = 0; k <= NY; k++) if (stand(c % NX, (c / NX) | 0, k)) edges(c * L + k); }
    return { warm, path, clear, free, cell, support, perches, nx: NX, nz: NZ, nodes: M, stand: (x, z, y) => stand(iOf(x), jOf(z), kOf(y)), storeys };
  };
  return W;
}
