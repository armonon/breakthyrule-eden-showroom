// SHAKE IT UP: the building's plan. A tower in Nu Apple that grows a storey with every update (docs/breakline/11-shake-it-up.md);
// four stand today. Storey 1 is THE STREET, a market hall between stone piers. Storey 2 is THE EMPORIUM, a department store
// built round a light well with a bridge across it. Storey 3 is THE HOTEL: rooms behind thin walls on two sides, a lounge and
// a bar on the other two, a gallery round the well. Storey 4 is THE BATHS: raised pools you wade through and can drain by
// breaking what holds the water, showers, an arcade round the well, and the sky over it.
//
// Every height is a move: 1 m is vaulted (and crouched behind), 2 m is climbed (and stood behind), 3 m is a deck, a flight
// of stairs or two moves, 6 m is the next storey. Gaps a body goes through are 1.5 m or more. The plan is point-symmetric:
// `both` builds a piece and its twin turned about the centre.
import { BAY_X, BOUNDS } from './arena.js?v=79ff75d19368';
import { createWorld, MAT, PITCH, SLAB, S, NX, NZ, cx, cz, REACH } from './shake-world.js?v=79ff75d19368';
import { shakeRules } from './shake-sim.js?v=79ff75d19368';

export const STOREYS = [
  { name: 'THE STREET', built: true }, { name: 'THE EMPORIUM', built: true }, { name: 'THE HOTEL', built: true },
  { name: 'THE BATHS', built: true }, { name: 'THE PRINT WORKS', built: false }, { name: 'THE ROOF GARDEN', built: false },
];
export const PIERS_X = [3.5, 9.5, 16], PIERS_Z = [3.5, 10.5];
const M = MAT;

export function shakeLayout() {
  const W = createWorld(4, 5), lamps = [], labels = [], pools = [];
  const both = (x0, x1, z0, z1, y0, y1, m) => { W.fill(x0, x1, z0, z1, y0, y1, m); W.fill(-x1, -x0, -z1, -z0, y0, y1, m); };
  const lamp = (x, z, y, color = 0xffc98a, power = 1) => { lamps.push({ x, y, z, color, power }); if (x || z) lamps.push({ x: -x, y, z: -z, color, power }); };
  const F2 = PITCH, F3 = PITCH * 2, F4 = PITCH * 3, floors = [0, F2, F3, F4];

  // The shell, which nothing breaks: the bays and the blocks beside them. Bay floors stand 1 m up.
  for (const [z0, z1] of [[-17, -4.5], [4.5, 17]]) both(-27, -22, z0, z1, 0, F4 + 4, M.shell);
  both(-27, -22, -4.5, 4.5, 0, 1, M.shell); for (const y of [F2, F3, F4]) both(-27, -22, -4.5, 4.5, y - SLAB, y + 1, M.shell);

  // ---------------------------------------------------------------- the floors between the storeys, and their holes
  for (const y of [F2, F3, F4]) { W.fill(-22, 22, -17, 17, y - SLAB, y - .25, M.ceiling); W.fill(-22, 22, -17, 17, y - .25, y, y === F4 ? M.tile : M.boards); }
  const hole = (x0, x1, z0, z1, y = F2) => both(x0, x1, z0, z1, y - SLAB, y, 0);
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
  // The piers go on up through the store to carry the hotel.
  for (const sx of [-1, 1]) for (const px of PIERS_X) for (const pz of PIERS_Z) both(sx * px - .5, sx * px + .5, pz - .5, pz + .5, F2, F3 - SLAB, M.pier);

  // ---------------------------------------------------------------- from the emporium to the hotel
  hole(-4, 4, -3.5, 3.5, F3);                                          // the light well, wider up here: a jump down to the bridge
  // 1. A second long stair, on the wall across from the first.
  hole(-15, -8, 14.5, 17, F3);
  for (let n = 0; n < 24; n++) { const x = -3.5 - n * .5, y = (n + 1) * .25; both(x, x + .5, 14.5, 17, F2 + Math.max(0, y - .75), F2 + y, M.timber); }
  for (const x of [-7, -10.5, -14]) both(x, x + .5, 14.5, 15, F2, F2 + Math.max(.5, (-3 - x) / 2 - .5), M.timber);
  // 2. Over the pavilion's roof: a crate on it, under a hole.
  hole(-18.5, -14.5, -13.5, -11, F3); both(-18, -16.5, -12.5, -11, F2 + 3.25, F2 + 4.25, M.crate);
  // 3. A spring behind the pavilion (springs below).
  hole(-20.5, -18, -16.5, -14, F3);

  // ---------------------------------------------------------------- storey 3: the hotel
  const H = F3 + 3;
  // Three rooms a side off a corridor, with thin walls and doors 1.5 m wide.
  for (const [x0, x1] of [[-22, -18], [-16.5, -11], [-9.5, -5], [-3.5, 0]]) both(x0, x1, -7, -6.5, F3, H, M.wall);
  for (const [x, z0, z1] of [[-14, -17, -12], [-14, -10.5, -7], [-7, -17, -9], [-.5, -17, -13.5], [-.5, -12, -7]]) both(x, x + .5, z0, z1, F3, H, M.rose);
  both(-21.5, -19.5, -11, -10.5, F3, F3 + 2, M.shelf); both(-16, -15, -9, -8, F3, F3 + 1, M.crate);                    // the linen room
  both(-12.5, -10.5, -16.5, -15, F3, F3 + .5, M.booth); both(-9, -7.5, -17, -16.5, F3, F3 + 2, M.shelf); both(-12, -11, -10, -9, F3, F3 + 1, M.counter);   // room 11
  both(-5.5, -3.5, -16.5, -15, F3, F3 + .5, M.booth); both(-2.5, -1, -17, -16.5, F3, F3 + 2, M.shelf); both(-3, -1.5, -11, -10, F3, F3 + 1, M.tile);       // room 12, and its bath
  both(-16, -12, -4, -3.5, F3, F3 + 2, M.glass); both(-9, -7.5, -4, -3.5, F3, F3 + 1, M.marble);
  // The gallery: railings with gaps to jump from.
  for (const z of [[-3.5, -1], [1, 3.5]]) both(-4.5, -4, z[0], z[1], F3, F3 + 1, M.iron);
  both(-3.5, -1, 3.5, 4, F3, F3 + 1, M.iron); both(1, 3.5, 3.5, 4, F3, F3 + 1, M.iron);
  // The lounge and its bar.
  both(-12.5, -6, 8, 8.5, F3, F3 + 1, M.marble); both(-12, -6.5, 10.5, 11, F3, F3 + 2, M.shelf);
  both(-20, -17.5, 5, 5.5, F3, F3 + 1, M.rose); both(-20, -17.5, 8.5, 9, F3, F3 + 1, M.rose); both(-20.5, -20, 5, 9, F3, F3 + 2, M.rose);
  both(-16, -15.5, 8, 12, F3, H, M.wall); both(-9.5, -8, 4.5, 5.5, F3, F3 + 1, M.counter); both(-13.5, -13, 3, 6, F3, F3 + 2, M.glass);
  both(-3, -2.5, 9, 14, F3, H, M.wall); both(-5, -4, 12.5, 13.5, F3, F3 + 1, M.crate);
  both(-14, -8, 14, 14.5, F3, F3 + 1, M.iron); both(-8, -7.5, 14.5, 17, F3, F3 + 1, M.iron); both(-19, -16.5, 0, .5, F3, F3 + 1, M.counter);
  // The piers go on up through the hotel to carry the baths; the four at the well stand a step back from its edge.
  for (const sx of [-1, 1]) { for (const px of [9.5, 16]) for (const pz of PIERS_Z) both(sx * px - .5, sx * px + .5, pz - .5, pz + .5, F3, F4 - SLAB, M.pier); both(sx * 5 - .5, sx * 5 + .5, 4, 5, F3, F4 - SLAB, M.pier); both(sx * 3.5 - .5, sx * 3.5 + .5, 10, 11, F3, F4 - SLAB, M.pier); }

  // ---------------------------------------------------------------- from the hotel to the baths
  hole(-5, 5, -4, 4, F4);                                              // the light well, wider again
  // 1. The third long stair, across the lounge.
  hole(-20, -13, 12, 14, F4);
  for (let n = 0; n < 24; n++) { const x = -8 - n * .5, y = (n + 1) * .25; both(x - .5, x, 12, 14, F3 + Math.max(0, y - .75), F3 + y, M.timber); }
  for (const x of [-12, -15.5, -19]) both(x, x + .5, 12, 12.5, F3, F3 + Math.max(.5, (-8 - x) / 2 - .75), M.timber);
  // 2. Room 12's trunks: 1, 2, 4, then the edge of the hole.
  hole(-6.5, -3, -14.5, -11.5, F4);
  both(-3.5, -2, -14, -12, F3, F3 + 1, M.crate); both(-5, -3.5, -14, -12, F3, F3 + 2, M.crate); both(-6.5, -5, -14, -12, F3, F3 + 4, M.crate);
  // 3. A spring by the upper bay (springs below).
  hole(-20.5, -18, 1, 3.5, F4);

  // ---------------------------------------------------------------- storey 4: the baths
  const T = F4 + 3;
  // A pool: a marble rim 1 m high round water .75 m deep, with steps over the rim on the sides named.
  const pool = (x0, x1, z0, z1, ways) => {
    both(x0, x1, z0, z0 + .5, F4, F4 + 1, M.marble); both(x0, x1, z1 - .5, z1, F4, F4 + 1, M.marble); both(x0, x0 + .5, z0, z1, F4, F4 + 1, M.marble); both(x1 - .5, x1, z0, z1, F4, F4 + 1, M.marble);
    const zm = Math.round(z0 + z1) / 2;
    for (const s of ways) for (let n = 0; n < 3; n++) { const h = F4 + .75 - n * .25, a = s < 0 ? x0 - (n + 1) * .5 : x1 + n * .5, b = s < 0 ? x0 + .5 + n * .5 : x1 - (n + 2) * .5; both(a, a + .5, zm - 1, zm + 1, F4, h, M.marble); both(b, b + .5, zm - 1, zm + 1, F4, h, M.marble); }
    for (const s of [1, -1]) pools.push(s > 0 ? { x0, x1, z0, z1, y: F4, full: .75, level: .75 } : { x0: -x1, x1: -x0, z0: -z1, z1: -z0, y: F4, full: .75, level: .75 });
  };
  pool(-16.5, -7.5, 4, 10, [-1, 1]);                                   // the plunge
  pool(-20.5, -15.5, -13, -8, [1]);                                    // the hot pool
  // The arcade round the well: posts with a beam over them.
  for (const z of [-4.5, -1.5, 1, 4]) both(-7, -6.5, z, z + .5, F4, T, M.marble); both(-7, -6.5, -4.5, 4.5, T, T + .5, M.marble);
  for (const z of [[-4, -1.5], [1.5, 4]]) both(-5.5, -5, z[0], z[1], F4, F4 + 1, M.iron);
  // Showers, the cabins, screens and benches.
  both(-13.5, -7, -12.5, -12, F4, T, M.tiled); for (const x of [-13.5, -11.5, -9.5, -7.5]) both(x, x + .5, -12, -10, F4, F4 + 2, M.tiled);
  both(-13, -9, -16.5, -16, F4, F4 + .5, M.timber); both(-17.5, -17, -3.5, -.5, F4, T, M.tiled); both(-12.5, -9.5, -6, -5.5, F4, F4 + 2, M.glass); both(-13, -11.5, -1, .5, F4, F4 + 1, M.counter);
  both(-5.5, -5, 9, 13, F4, T, M.tiled); both(-3, -1, 8, 8.5, F4, F4 + 2, M.glass); both(-2.5, -1, 14.5, 15.5, F4, F4 + 1, M.marble); both(-14, -12, 15.5, 16, F4, F4 + .5, M.timber); both(-1, 1, 5.5, 6, F4, F4 + 1, M.marble);
  // Low walls round the open edges of the stair and the trunk hole.
  both(-19.5, -13, 11.5, 12, F4, F4 + 1, M.iron); both(-13, -12.5, 11.5, 14.5, F4, F4 + 1, M.iron); both(-6.5, -4, -11.5, -11, F4, F4 + 1, M.iron);
  W.done();

  // Lamps hang under the ceiling and stand on the upper floor; each goes out with the cell it hangs from.
  for (const [x, z] of [[-19, -6.5], [-12.5, -4], [-12.5, 3], [-6, -1], [-6.5, -11.5], [-13, -11.5], [-19, 9.5], [-9.5, 6]]) lamp(x, z, F2 - SLAB - .35, 0xffbf78, 1);
  lamp(-5, 9.7, 2.4, 0xff9a5c, .7);
  for (const [x, z, c] of [[-19, -6, 0xffd9a0], [-12, 2.5, 0xffd9a0], [-6, -5.5, 0xff8fb0], [-15, -10, 0x7fe0ff], [-7, 11.5, 0xffd9a0], [-15.5, 6.5, 0x7fe0ff]]) lamp(x, z, F2 + 2.7, c, .9);
  for (const [x, z] of [[-19, 3], [-12.5, -8.5], [-6, 2.5], [-13, 8.5], [-5.5, 8.5]]) lamp(x, z, F3 - SLAB - .35, 0xffd9a0, .9);
  for (const [x, z, c] of [[-18, -8.5, 0xffd9a0], [-10, -11.5, 0xff8fb0], [-3.5, -12.5, 0x7fe0ff], [-11, -5.2, 0xffbf78], [-9, 9.6, 0xff9a5c], [-18.5, 7, 0xffbf78]]) lamp(x, z, F3 + 2.7, c, .9);

  for (const [x, z] of [[-19, -9], [-10.5, -9.5], [-3.5, -9], [-12, -2], [-9, 9.6], [-18.5, 7]]) lamp(x, z, F4 - SLAB - .35, 0xffc890, .9);
  for (const [x, z] of [[-6.25, -6], [-12, 11], [-18, -15], [-10, -8.5]]) lamp(x, z, F4 + 2.7, 0xffe2bd, .8);

  const barriers = [];
  for (const s of [-1, 1]) for (const [y0, y1] of [[0, F2 - SLAB], [F2, F3 - SLAB], [F3, F4 - SLAB], [F4, F4 + 5]]) barriers.push({ minX: s * BAY_X - .15, maxX: s * BAY_X + .15, minZ: -4.5, maxZ: 4.5, minY: y0, maxY: y1, kind: 'barrier', tag: 'barrier', mat: 'energy', up: true, side: s });
  const boxes = [...barriers]; boxes.world = W;
  const side = f => [-1, 1].map(s => f.map(([x, y, z, yaw]) => ({ x: s * x, y, z: s * z, yaw: yaw === undefined ? undefined : s < 0 ? Math.PI / 2 : -Math.PI / 2 })));
  // Only the practice range uses these: two on the street and two in the emporium. A match puts people down anywhere (sim.js openSpot).
  const spawns = side([[25.2, 1, -1.2, 0], [25.2, 1, 1.2, 0], [25.2, F2 + 1, -1.2, 0], [25.2, F2 + 1, 1.2, 0]]);
  const landings = side([[14.5, 0, -5], [15, 0, 6.2], [15, F2, -5], [15, F2, 5]]);
  const pickups = [{ kind: 'downbeat', x: 0, y: 0, z: 0 }, { kind: 'breach', x: 0, y: F2, z: 0 }];
  for (const [kind, x, y, z] of [['halflight', -13.4, F2 + 3.25, -10.3], ['breach', -19, 0, -10.6], ['breach', -1.2, F2, 12.5], ['lancer', -2, 3, 10.5], ['frag', -9.5, 0, -1.5], ['frag', -5, F2, 0], ['lancer', -19, F2, 11], ['lancer', -9.5, F3, -12.5], ['frag', -5.2, F3, 6.2], ['breach', -19.5, F3, 10.7], ['halflight', -14.8, F4, 7], ['breach', -10.25, F4, -11], ['frag', -9.7, F4, -1.5], ['lancer', 0, F4, 12.5]]) pickups.push({ kind, x, y, z }, { kind, x: -x, y, z: -z });
  const springs = [-1, 1].flatMap(s => [{ x: s * 19.25, y: 0, z: -s * 13.75, to: { x: s * 16, y: F2, z: -s * 13.75 } }, { x: s * 19.25, y: F2, z: s * 15.25, to: { x: s * 16, y: F3, z: s * 15.25 } }, { x: s * 19.25, y: F3, z: -s * 2.25, to: { x: s * 15.5, y: F4, z: -s * 2.25 } }]);

  // Places to hold: standing room with something at least 1 m high between it and the other side.
  W.holds = nav => [-1, 1].map(s => {
    const out = [];
    for (const y of floors) for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) {
      const x = cx(i), z = cz(j); if (x * s < 1 || x * s > 19 || !nav.stand(x, z, y)) continue; const k = Math.round(y / .25);
      if (!W.solidAt(i - s * 2, j, k + 3) || W.solidAt(i, j, k + 3)) continue;
      if (!out.some(h => h[2] === y && Math.hypot(h[0] - x, h[1] - z) < 1.6)) out.push([x, z, y]);
    }
    return out.sort((a, b) => a[1] - b[1]);
  });
  return { id: 'shake', boxes, barriers, spawns, landings, pickups, springs, lamps, labels, world: W, arc: 1.9, menuView: [30, 32, 26, 9, 56], flag: { x: 0, y: F2, z: 0 }, rules: shakeRules, reach: REACH, storeys: STOREYS, floors, pools,
    shields: [{ x: -12, y: 0, z: 4 }, { x: 12, y: 0, z: -4 }, { x: -6, y: F3, z: 3 }, { x: 6, y: F3, z: -3 }] };   // the shield pickup (rules.pickShield): two on the ground, two on the third storey
}
