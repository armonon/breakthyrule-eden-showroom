// Test splats for the splat spike: covers every face of a BREAKLINE map's boxes and the ground with exactly <count>
// flat Gaussians, in game coordinates (y up, metres), so it lines up with the boxes used as the depth proxy. It is a
// stand-in for a trained street (real trained splats are rounder and overlap more); its job is to load the renderer
// with a known number of splats spread over the play space like the real thing will be.
//   node tools/breakline/splat/skin-map.mjs <count> <out.spz> [map=nuapple]
//   then breakline.html?splat=/path/out.spz&splatRot=0,0,0
import fs from 'node:fs';
import { mapLayout } from '../../../breakline/maps.js';
import { BOUNDS } from '../../../breakline/arena.js';
import { writeSpz, rng } from './spz.mjs';

const [count = '1000000', out = 'skin.spz', mapName = 'nuapple'] = process.argv.slice(2);
const N = Math.round(+count), L = mapLayout(mapName), R = rng(7);
// Faces as [axis of the normal, sign, fixed coordinate, u range, v range, kind] with u, v the other two axes in order.
const faces = [];
const PAL = { cover: [.55, .42, .3], post: [.42, .36, .33], roof: [.35, .3, .3], deck: [.45, .35, .26], step: [.5, .45, .4], wall: [.38, .34, .4], ground: [.3, .28, .27], barrier: [.2, .25, .3] };
for (const b of L.boxes) {
  if (b.kind === 'barrier') continue;
  const k = b.kind;
  faces.push([1, 1, b.maxY, [b.minX, b.maxX], [b.minZ, b.maxZ], k]);
  if (b.minY > .01) faces.push([1, -1, b.minY, [b.minX, b.maxX], [b.minZ, b.maxZ], k]);
  faces.push([0, -1, b.minX, [b.minY, b.maxY], [b.minZ, b.maxZ], k], [0, 1, b.maxX, [b.minY, b.maxY], [b.minZ, b.maxZ], k]);
  faces.push([2, -1, b.minZ, [b.minX, b.maxX], [b.minY, b.maxY], k], [2, 1, b.maxZ, [b.minX, b.maxX], [b.minY, b.maxY], k]);
}
faces.push([1, 1, 0, [BOUNDS.minX, BOUNDS.maxX], [BOUNDS.minZ, BOUNDS.maxZ], 'ground']);
const area = f => (f[3][1] - f[3][0]) * (f[4][1] - f[4][0]);
const total = faces.reduce((a, f) => a + area(f), 0), d = Math.sqrt(total / N);
// Lamps for a night look baked into the colours: warm pools along the street.
const lamps = [[-15, 3.5, 0], [-5, 3.5, 6], [5, 3.5, -6], [15, 3.5, 0], [0, 4, 0], [-9, 3, -13], [9, 3, 13]];
const s = { n: N, sh: 0, pos: new Float32Array(N * 3), alpha: new Float32Array(N), rgb: new Float32Array(N * 3), logScale: new Float32Array(N * 3), rot: new Float32Array(N * 4) };
let i = 0, carry = 0;
for (let fi = 0; fi < faces.length && i < N; fi++) {
  const f = faces[fi], want = fi === faces.length - 1 ? N - i : area(f) / total * N + carry, m = Math.min(N - i, Math.floor(want)); carry = want - m;
  const [ax, sg, c, U, V, kind] = f, ua = ax === 0 ? 1 : 0, va = ax === 2 ? 1 : 2, base = PAL[kind] || PAL.cover;
  for (let j = 0; j < m; j++, i++) {
    const p = [0, 0, 0]; p[ax] = c + sg * .01; p[ua] = U[0] + R() * (U[1] - U[0]); p[va] = V[0] + R() * (V[1] - V[0]);
    s.pos.set(p, i * 3);
    const sc = [0, 0, 0]; sc[ax] = Math.log(.004); sc[ua] = Math.log(d * (.6 + R() * .5)); sc[va] = Math.log(d * (.6 + R() * .5)); s.logScale.set(sc, i * 3);
    s.rot.set([0, 0, 0, 1], i * 4); s.alpha[i] = .85 + R() * .15;
    let light = .25 + .2 * Math.min(1, p[1] / 4);
    for (const l of lamps) { const dd = (p[0] - l[0]) ** 2 + (p[1] - l[1]) ** 2 + (p[2] - l[2]) ** 2; light += 6 / (1 + dd); }
    const grain = .85 + R() * .3;
    for (let k = 0; k < 3; k++) s.rgb[i * 3 + k] = Math.min(1, base[k] * grain * light * (k === 0 ? 1.15 : k === 2 ? .85 : 1));
  }
}
const bytes = writeSpz(s);
fs.writeFileSync(out, bytes);
console.log(`${out}: ${N} splats over ${faces.length} faces (${total.toFixed(0)} m², ${(d * 100).toFixed(1)} cm apart), ${(bytes.length / 1048576).toFixed(1)} MB`);
