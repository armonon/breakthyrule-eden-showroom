// The Garment Lab's cloth without a browser: node --test tools/lab/cloth-live.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeKernel, hang, shaper, carry, strainOf, structure } from '../../site/lab-cloth.mjs';
import { createLiveCloth } from '../../site/lab-cloth-live.mjs';
import { makeLook } from '../../site/lab-cloth-look.mjs';
import { FABRICS, physicsOf, bendingLength } from '../../site/lab-fabrics.mjs';
import { isCotton } from '../../labkit/made.mjs';

const fabric = id => FABRICS.find(f => f.id === id);
/** A flat w × h metre sheet with its pattern in mm; `place(u, v)` puts it in the world, `hold(u, v)` pins it. */
function sheet(w, h, step, place, hold = () => false, id = 'a') {
  const nx = Math.round(w / step) + 1, ny = Math.round(h / step) + 1, positions = [], material = [], held = [], T = [], at = (i, j) => j * nx + i;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = i * w / (nx - 1), v = j * h / (ny - 1); positions.push(...place(u, v)); material.push(u * 1000, v * 1000); held.push(hold(u, v) ? 1 : 0); }
  for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const a = at(i - 1, j - 1), b = at(i, j - 1), c = at(i, j), d = at(i - 1, j); (i + j) % 2 ? T.push(a, b, c, a, c, d) : T.push(a, b, d, b, c, d); }
  const line = (n, f) => Int32Array.from({ length: n }, (_, k) => f(k)), edges = [line(nx, i => at(i, 0)), line(ny, j => at(nx - 1, j)), line(nx, i => at(nx - 1 - i, ny - 1)), line(ny, j => at(0, ny - 1 - j))];
  return { positions: Float32Array.from(positions), material: Float32Array.from(material), held: Uint8Array.from(held), triangles: Uint32Array.from(T), pairs: new Int32Array(0), pieces: [{ id, offset: 0, count: nx * ny, grain: 0, role: 'front', region: '', side: 0, layer: 0, cloth: null, edges }] };
}
/** A body's field from a distance function. */
function field(distance, min = [-.6, -.6, -.8], max = [.6, .6, .6], n = [49, 49, 57]) { const values = new Float32Array(n[0] * n[1] * n[2]); let o = 0; for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) values[o++] = distance(...[i, j, k].map((q, a) => min[a] + q * (max[a] - min[a]) / (n[a] - 1))); return { min, max, dimensions: n, values }; }
const ball = field((x, y, z) => Math.hypot(x, y, z) - .2);
const corners = (w, h) => [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
async function run(cloth, f, body, frames, options = {}, js = false) { const G = hang(await makeKernel({ js }), cloth, f); if (body) G.body(G.load(body)); let last; for (let i = 0; i < frames; i++) last = G.step(options); return { G, x: G.out(), last }; }
const lowest = x => { let z = 9; for (let i = 2; i < x.length; i += 3) z = Math.min(z, x[i]); return z; };

test('a sheet dropped on a ball stays finite, stays outside it and comes to rest', async () => {
  for (const id of ['jersey', 'denim-12oz', 'silk-charmeuse']) {
    const cloth = sheet(.8, .8, .03, (u, v) => [u - .4, v - .4, .24]), { x, last, G } = await run(cloth, fabric(id), ball, 60), early = last.energy;
    for (let i = 0; i < 240; i++) last.energy = G.step().energy; const end = G.out();
    assert.ok(end.every(Number.isFinite), id); assert.ok(last.energy < early * .1 + 1e-4, `${id}: ${early} → ${last.energy}`);
    let deep = 9; for (let i = 0; i < end.length; i += 3) deep = Math.min(deep, Math.hypot(end[i], end[i + 1], end[i + 2]) - .2); assert.ok(deep > -.004, `${id} ${deep}`); assert.ok(x.length === end.length);
  }
});
test('heavier cloth of the same make stretches further under its own weight', async () => {
  const drop = async weight => lowest((await run(sheet(.3, .9, .03, (u, v) => [u, 0, v - .9], (u, v) => v > .899), { ...fabric('jersey'), weight }, null, 260)).x);
  const light = await drop(100), heavy = await drop(500); assert.ok(heavy < light - .002, `${light} ${heavy}`);
});
test('stretch is the fabric’s own: a hanging strip gives what its numbers say, and no strip passes its limit', async () => {
  const f = { ...fabric('jersey'), weight: 1200 }, { x } = await run(sheet(.2, .9, .025, (u, v) => [u, 0, v - .9], (u, v) => v > .899), f, null, 400), p = physicsOf(f);
  const expect = p.density * 9.81 * .9 * .9 / 2 / p.warp, got = -lowest(x) - .9; assert.ok(Math.abs(got - expect) < .007, `${got} for ${expect}`);
  const silk = await run(sheet(.2, .9, .025, (u, v) => [u, 0, v - .9], (u, v) => v > .899), { ...fabric('silk-charmeuse'), weight: 1500 }, null, 400); assert.ok(-lowest(silk.x) - .9 < .9 * .035);
});
test('friction holds cloth on a slope that slippery cloth slides down', async () => {
  const s = Math.sin(.35), c = Math.cos(.35), slope = field((x, y, z) => z * c + x * s), slide = async friction => { const { x } = await run(sheet(.2, .2, .025, (u, v) => { const a = u - .1; return [a * c + .011 * s, v - .1, -a * s + .011 * c]; }), { ...fabric('jersey'), friction }, slope, 60, { drag: .5, calm: 0 }); let m = 0; for (let i = 0; i < x.length; i += 3) m += x[i]; return m / (x.length / 3); };
  const grip = await slide(.8), slip = await slide(.05); assert.ok(Math.abs(grip) < .02, 'held ' + grip); assert.ok(slip > .08, 'slid ' + slip);
});
test('denim stands out over an edge where satin falls, in the order of their bending lengths', async () => {
  const over = async id => lowest((await run(sheet(.1, .06, .01, (u, v) => [u, v, 0], (u, v) => v < .011), fabric(id), null, 400, { drag: 2 })).x);
  const satin = await over('silk-charmeuse'), denim = await over('denim-12oz'), canvas = await over('canvas'); assert.ok(denim > satin + .008, `${denim} ${satin}`); assert.ok(canvas > denim, `${canvas} ${denim}`);
  assert.ok(bendingLength(fabric('denim-12oz')) > bendingLength(fabric('jersey')) && bendingLength(fabric('jersey')) > bendingLength(fabric('silk-charmeuse')) * .8);
});
test('the result does not hang on how finely time is cut', async () => {
  const at = async substeps => lowest((await run(sheet(.3, .9, .03, (u, v) => [u, 0, v - .9], (u, v) => v > .899), { ...fabric('jersey'), weight: 500 }, null, 400, { substeps })).x);
  const a = await at(12), b = await at(24); assert.ok(Math.abs(a - b) < .007, `${a} ${b}`);
});
test('a piece reshaped while it hangs ends close to a fresh drape of that shape', async () => {
  const tall = .5, longer = .62, pin = (u, v) => v > tall - .001, cloth = sheet(.4, tall, .025, (u, v) => [u - .2, 0, v], pin), { G } = await run(cloth, fabric('jersey'), null, 120), shape = shaper(cloth), top = tall * 1000;
  for (let i = 1; i <= 12; i++) { const y = -(longer - tall) * 1000 * i / 12; assert.equal(shape('a', { points: [{ x: 0, y }, { x: 400, y }, { x: 400, y: top }, { x: 0, y: top }] }), 'moved'); G.flat(); G.step(); }
  for (let i = 0; i < 250; i++) G.step();
  const fresh = await run(sheet(.4, longer, .025, (u, v) => [u - .2, 0, v - (longer - tall)], (u, v) => v > longer - .001), fabric('jersey'), null, 370); assert.ok(Math.abs(lowest(G.out()) - lowest(fresh.x)) < .006, `${lowest(G.out())} ${lowest(fresh.x)}`);
  assert.equal(shape('a', { points: corners(400, top).slice(1) }), 'cut'); assert.equal(shape('a', { points: [{ x: 0, y: top + 50 }, { x: 400, y: top + 50 }, { x: 400, y: top }, { x: 0, y: top }] }), 'cut');
});
test('a new cut takes its place where the old cloth hangs', () => {
  const place = (u, v) => [u - .2, .05 * Math.sin(v * 6), v], was = sheet(.4, .5, .03, place), now = sheet(.4, .5, .021, () => [9, 9, 9]), at = carry(was, was.positions, now); let most = 0;
  now.material.forEach((_, i) => { if (i % 2) return; const p = place(now.material[i] / 1000, now.material[i + 1] / 1000); for (let k = 0; k < 3; k++) most = Math.max(most, Math.abs(at[i / 2 * 3 + k] - p[k])); }); assert.ok(most < .002, String(most));
  assert.equal(carry(was, was.positions, sheet(.4, .5, .03, place, undefined, 'b')), null); assert.equal(carry(was, was.positions, sheet(.4, .9, .03, place)), null);
});
test('strain is read against the flat pattern: a jersey pulled 9% lengthwise has used half of its 18%', () => {
  const c = sheet(.3, .3, .03, (u, v) => [u, 0, v * 1.09]), v = strainOf(c, c.positions, fabric('jersey')); assert.ok(v.every(s => Math.abs(s - .5) < .01), String(v[5]));
});
test('pieces sewn together are one cloth, and draw as one', async () => {
  const a = sheet(.2, .3, .03, (u, v) => [u - .2, 0, v], (u, v) => v > .299), b = sheet(.2, .3, .03, (u, v) => [u, 0, v], (u, v) => v > .299, 'b'), n = a.held.length, pairs = []; a.pieces[0].edges[1].forEach((i, k) => pairs.push(i, n + b.pieces[0].edges[3][b.pieces[0].edges[3].length - 1 - k]));
  const both = { positions: Float32Array.from([...a.positions, ...b.positions]), material: Float32Array.from([...a.material, ...b.material]), held: Uint8Array.from([...a.held, ...b.held]), triangles: Uint32Array.from([...a.triangles, ...[...b.triangles].map(i => i + n)]), pairs: Int32Array.from(pairs), pieces: [a.pieces[0], { ...b.pieces[0], offset: n, edges: b.pieces[0].edges.map(e => e.map(i => i + n)) }] };
  const { x, G } = await run(both, fabric('jersey'), null, 60), { pos, nrm } = makeLook(both, G.s)(x); for (let k = 0; k < pairs.length; k += 2) for (let q = 0; q < 3; q++) { assert.equal(pos[pairs[k] * 3 + q], pos[pairs[k + 1] * 3 + q]); assert.ok(Math.abs(Math.abs(nrm[pairs[k] * 3 + q]) - Math.abs(nrm[pairs[k + 1] * 3 + q])) < 1e-6); }
  assert.equal(structure(both).n, both.held.length - pairs.length / 2);
});
test('WebAssembly and plain JavaScript drape alike', async () => {
  const make = () => sheet(.6, .6, .03, (u, v) => [u - .3, v - .3, .23]), a = await run(make(), fabric('jersey'), ball, 60), b = await run(make(), fabric('jersey'), ball, 60, {}, true); let most = 0; a.x.forEach((v, i) => { most = Math.max(most, Math.abs(v - b.x[i])); }); assert.ok(most < 1e-3, String(most));
});
test('the live cloth: dressed, then follows a reshaped piece, changes fabric and takes a new cut where it hangs', async () => {
  const seen = []; let done; const live = createLiveCloth(m => { seen.push(m); if (m.type === 'frame') live({ type: 'back', buffers: [m.sim, m.pos, m.nrm] }); if (m.done || m.type === 'failed') done?.(m); }, fn => setImmediate(fn)), rest = () => new Promise(r => { done = r; });
  const pin = (u, v) => v > .399, place = (u, v) => [u - .2, .23, v - .1], cloth = sheet(.4, .4, .03, place, pin), cut = (run, c, start) => live({ type: 'cut', run, cloth: c, fabric: fabric('jersey'), body: 'ball', fit: null, lift: .005, collar: null, start });
  live({ type: 'field', key: 'ball', field: ball }); let end = rest(); cut(1, cloth, 'dress'); let m = await end; assert.equal(m.type, 'frame', m.error); assert.ok(seen.some(s => s.type === 'stage'));
  const before = lowest(m.sim); end = rest(); live({ type: 'shape', run: 1, piece: 'a', points: [{ x: 0, y: -80 }, { x: 400, y: -80 }, { x: 400, y: 400 }, { x: 0, y: 400 }] }); m = await end; assert.ok(lowest(m.sim) < before - .06); assert.ok(seen.some(s => s.stage === 'live' && s.material));
  end = rest(); live({ type: 'fabric', run: 1, fabric: fabric('canvas') }); await end; seen.length = 0;
  end = rest(); cut(2, sheet(.4, .48, .025, () => [5, 5, 5], (u, v) => v > .479), 'carry'); await end; assert.equal(seen.filter(s => s.type === 'stage').length, 0, 'not dressed again');
  assert.ok(seen.every(s => s.type !== 'failed'));
});
test('fabrics: Form’s ids are kept, each differs, and the cotton ones are sold as cotton', () => {
  for (const id of ['jersey', 'cotton-poplin', 'denim-12oz', 'silk-charmeuse', 'wool-suiting', 'soft-leather']) assert.ok(fabric(id), id);
  assert.equal(new Set(FABRICS.map(f => JSON.stringify(physicsOf(f)))).size, FABRICS.length);
  for (const id of ['jersey', 'heavy-cotton', 'fleece', 'rib']) assert.ok(isCotton(fabric(id).name), id);
});
