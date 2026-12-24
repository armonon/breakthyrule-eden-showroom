// SHAKE IT UP: the building's plan. A tower in Nu Apple that grows a storey with every update (docs/breakline/11-shake-it-up.md);
// two stand today. Storey 1 is THE STREET, a market hall between stone piers. Storey 2 is THE EMPORIUM, a department store
// built round a light well, with a bridge across it where the flag stands.
//
// Every height is a move: 1 m is vaulted (and crouched behind), 2 m is climbed (and stood behind), 3 m is a deck, a flight
// of stairs or two moves, 6 m is the next storey. Gaps a body goes through are 1.5 m or more. The plan is point-symmetric:
// `both` builds a piece and its twin turned about the centre.
import { BAY_X, BOUNDS } from './arena.js?v=90028de45f90';
import { createWorld, MAT, PITCH, SLAB, S, NX, NZ, cx, cz, REACH } from './shake-world.js?v=90028de45f90';
import { shakeRules } from './shake-sim.js?v=90028de45f90';

export const STOREYS = [
  { name: 'THE STREET', built: true }, { name: 'THE EMPORIUM', built: true }, { name: 'THE HOTEL', built: false },
  { name: 'THE BATHS', built: false }, { name: 'THE PRINT WORKS', built: false }, { name: 'THE ROOF GARDEN', built: false },
];
export const PIERS_X = [3.5, 9.5, 16], PIERS_Z = [3.5, 10.5];
const M = MAT;

export function shakeLayout() {
  const W = createWorld(2, 5), lamps = [], labels = [];
  const both = (x0, x1, z0, z1, y0, y1, m) => { W.fill(x0, x1, z0, z1, y0, y1, m); W.fill(-x1, -x0, -z1, -z0, y0, y1, m); };
  const lamp = (x, z, y, color = 0xffc98a, power = 1) => { lamps.push({ x, y, z, color, power }); if (x || z) lamps.push({ x: -x, y, z: -z, color, power }); };
  const F2 = PITCH;

  // The shell, which nothing breaks: the bays and the blocks beside them. Bay floors stand 1 m up.
  for (const [z0, z1] of [[-17, -4.5], [4.5, 17]]) both(-27, -22, z0, z1, 0, F2 + 4, M.shell);
  both(-27, -22, -4.5, 4.5, 0, 1, M.shell); both(-27, -22, -4.5, 4.5, F2 - SLAB, F2 + 1, M.shell);

  // ---------------------------------------------------------------- the floor between the two storeys, and its holes
  W.fill(-22, 22, -17, 17, F2 - SLAB, F2 - .25, M.ceiling); W.fill(-22, 22, -17, 17, F2 - .25, F2, M.boards);
  const hole = (x0, x1, z0, z1) => both(x0, x1, z0, z1, F2 - SLAB, F2, 0);
  hole(-3, 3, -3, 3);                                                 // the light well
  for (const sx of [-1, 1]) for (const px of PIERS_X) for (const pz of PIERS_Z) both(sx * px - .5, sx * px + .5, pz - .5, pz + .5, 0, F2 - SLAB, M.pier);

  // ---------------------------------------------------------------- the ways up
  // 1. The long stair along the north wall: 24 steps of 0.25 m.
  hole(-14, -7, -17, -14.5);
  for (let n = 0; n < 24; n++) { const x = -19 + n * .5, y = (n + 1) * .25; both(x, x + .5, -17, -14.5, Math.max(0, y - .75), y, M.timber); }
  for (const x of [-15.5, -12, -8.5]) both(x, x + .5, -15, -14.5, 0, Math.max(.5, (x + 19) / 2 - .5), M.timber);
  // 2. The crate stack: 1, 2, 4, then the edge of the hole at 6.
  hole(-14.5, -11, 11.5, 14.5);
  both(-15.5, -14, 12, 14, 0, 1, M.crate); both(-14, -12.5, 12, 14, 0, 2, M.crate); both(-12.5, -11, 12, 14, 0, 4, M.crate);
  // 3. The market deck at 3 m, up a short stair, and a crate under the hole above it.
  both(-9, -1, 8, 12.5, 2.75, 3, M.timber);
  for (let n = 0; n < 12; n++) { const x = -15 + n * .5, y = (n + 1) * .25; both(x, x + .5, 8, 10, Math.max(0, y - .5), y, M.timber); }
  for (const x of [-1.5]) for (const z of [8, 12]) both(x, x + .5, z, z + .5, 0, 2.75, M.iron);
  hole(-7, -4.5, 8.5, 11); both(-6, -4.5, 9, 10.5, 3, 4, M.crate);
  both(-9, -7, 12, 12.5, 3, 4, M.iron); both(-4, -2.5, 8, 8.5, 3, 4, M.iron);   // two lengths of railing to stand behind
  // 4. The spring: steps on it fly up through the hole over it (springs below).
  hole(-20.5, -18, 12.5, 15);

  // ---------------------------------------------------------------- storey 1: the street
  both(-18.5, -18, -3, 3, 0, 3, M.booth);                              // the striped hoarding that screens the bay
  both(-13, -11, -1, 1, 0, 1, M.counter);                              // the ticket counter
  both(-14, -11, -8, -7.5, 0, 1, M.counter); both(-11.5, -11, -7.5, -6, 0, 1, M.counter);
  both(-20, -17, -9.5, -9, 0, 3, M.brick); both(-17.5, -17, -12.5, -9, 0, 3, M.brick);   // the brick shop
  both(-19.5, -18.5, -12.5, -11.5, 0, 1, M.crate);
  both(-7, -6.5, 4.5, 7, 0, 2, M.brick); both(-7, -6, -5.5, -4, 0, 1, M.crate); both(-8.5, -7, -5.5, -4, 0, 2, M.crate);
  both(-6.5, -4.5, -9.5, -9, 0, 2, M.brick);
  both(-1.5, 1.5, 4, 4.5, 0, 1, M.marble);                             // low walls either side of the well's foot
  both(-20.5, -19, 5.5, 6, 0, 1, M.marble); both(-13.5, -13, 4.5, 7, 0, 2, M.brick);
  both(-4.5, -4, -16.5, -13, 0, 3, M.brick); both(1, 2.5, -7.5, -6.5, 0, 1, M.crate);
  both(-10.5, -8, -13, -12.5, 0, 2, M.shelf);

  // ---------------------------------------------------------------- storey 2: the emporium
  W.fill(-3, 3, -1, 1, F2 - .5, F2, M.timber);                         // the bridge over the well: the flag's place
  for (const z of [[-3.5, -1.5], [1.5, 3.5]]) both(-3.5, -3, z[0], z[1], F2, F2 + 1, M.iron);
  both(-2.5, -.5, 3, 3.5, F2, F2 + 1, M.iron); both(.5, 2.5, 3, 3.5, F2, F2 + 1, M.iron);
  both(-17.5, -17, -3.5, 3.5, F2, F2 + 3, M.wall);                     // screens the upper bay
  both(-13, -10, -6, -5.5, F2, F2 + 2, M.shelf); both(-13, -10, 5.5, 6, F2, F2 + 2, M.shelf);
  both(-12.5, -10.5, -.5, .5, F2, F2 + 1, M.counter);
  both(-7.5, -7, 1.5, 4.5, F2, F2 + 2, M.glass); both(-7.5, -7, -5, -3, F2, F2 + 1, M.counter);
  both(-8.5, -8, -13, -9.5, F2, F2 + 3, M.rose); both(-6, -3.5, -8, -7.5, F2, F2 + 2, M.shelf);
  both(-6, -5, 6, 7, F2, F2 + 1, M.marble); both(-1, 1, 7.5, 8, F2, F2 + 2, M.glass);
  both(-20.5, -17, 8, 8.5, F2, F2 + 3, M.rose); both(-10, -9.5, 9, 13, F2, F2 + 2, M.shelf);
  both(-3, -2.5, 11, 14, F2, F2 + 3, M.wall); both(-6, -4.5, 13, 14.5, F2, F2 + 1, M.crate);
  // The fitting pavilion: four posts and a roof to shoot from, up a shelf and over the edge.
  for (const x of [-18, -15.5, -12.5]) for (const z of [-12.5, -8.5]) both(x, x + .5, z, z + .5, F2, F2 + 3, M.iron);
  both(-18, -12, -12.5, -8, F2 + 3, F2 + 3.25, M.tile); both(-16, -14, -10.5, -10, F2, F2 + 1, M.counter);
  both(-12, -10.5, -11, -9.5, F2, F2 + 2, M.crate);
  // Low walls round the open edges of the stair and the crate hole, so nobody backs into them.
  both(-14, -8, -14.5, -14, F2, F2 + 1, M.iron); both(-14.5, -11.5, 11, 11.5, F2, F2 + 1, M.iron);
  W.done();

  // Lamps hang under the ceiling and stand on the upper floor; each goes out with the cell it hangs from.
  for (const [x, z] of [[-19, -6.5], [-12.5, -4], [-12.5, 3], [-6, -1], [-6.5, -11.5], [-13, -11.5], [-19, 9.5], [-9.5, 6]]) lamp(x, z, F2 - SLAB - .35, 0xffbf78, 1);
  lamp(-5, 9.7, 2.4, 0xff9a5c, .7);
  for (const [x, z, c] of [[-19, -6, 0xffd9a0], [-12, 2.5, 0xffd9a0], [-6, -5.5, 0xff8fb0], [-15, -10, 0x7fe0ff], [-7, 11.5, 0xffd9a0], [-15.5, 6.5, 0x7fe0ff]]) lamp(x, z, F2 + 2.7, c, .9);

  const barriers = [];
  for (const s of [-1, 1]) for (const [y0, y1] of [[0, F2 - SLAB], [F2, F2 + 5]]) barriers.push({ minX: s * BAY_X - .15, maxX: s * BAY_X + .15, minZ: -4.5, maxZ: 4.5, minY: y0, maxY: y1, kind: 'barrier', tag: 'barrier', mat: 'energy', up: true, side: s });
  const boxes = [...barriers]; boxes.world = W;
  const side = f => [-1, 1].map(s => f.map(([x, y, z, yaw]) => ({ x: s * x, y, z: s * z, yaw: yaw === undefined ? undefined : s < 0 ? Math.PI / 2 : -Math.PI / 2 })));
  // Two of each team start on the street and two in the emporium.
  const spawns = side([[25.2, 1, -1.2, 0], [25.2, 1, 1.2, 0], [25.2, F2 + 1, -1.2, 0], [25.2, F2 + 1, 1.2, 0]]);
  const landings = side([[14.5, 0, -5], [15, 0, 6.2], [15, F2, -5], [15, F2, 5]]);
  const pickups = [{ kind: 'downbeat', x: 0, y: 0, z: 0 }];
  for (const [kind, x, y, z] of [['halflight', -15, F2 + 3.25, -10.3], ['breach', -19, 0, -10.6], ['breach', -1.2, F2, 12.5], ['lancer', -2, 3, 10.5], ['frag', -9.5, 0, -1.5], ['frag', -5, F2, 0], ['lancer', -19, F2, 11]]) pickups.push({ kind, x, y, z }, { kind, x: -x, y, z: -z });
  const springs = [-1, 1].map(s => ({ x: s * 19.25, y: 0, z: -s * 13.75, to: { x: s * 16, y: F2, z: -s * 13.75 } }));

  // Places to hold: standing room with something at least 1 m high between it and the other side.
  W.holds = nav => [-1, 1].map(s => {
    const out = [];
    for (const y of [0, F2]) for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) {
      const x = cx(i), z = cz(j); if (x * s < 1 || x * s > 19 || !nav.stand(x, z, y)) continue; const k = Math.round(y / .25);
      if (!W.solidAt(i - s * 2, j, k + 3) || W.solidAt(i, j, k + 3)) continue;
      if (!out.some(h => h[2] === y && Math.hypot(h[0] - x, h[1] - z) < 1.6)) out.push([x, z, y]);
    }
    return out.sort((a, b) => a[1] - b[1]);
  });
  return { id: 'shake', boxes, barriers, spawns, landings, pickups, springs, lamps, labels, world: W, arc: 1.9, menuView: [27, 20, 23, 3, 52], flag: { x: 0, y: F2, z: 0 }, rules: shakeRules, reach: REACH, storeys: STOREYS };
}
