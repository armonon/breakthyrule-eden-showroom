// The splat tools and the committed Nu Apple splat (docs/breakline/10-splat-bake.md).
//   node --test tools/breakline/splat/splat.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { writeSpz, readSpz, rng } from './spz.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const RAD = root + 'assets/breakline/splat/nuapple-lod.rad';

test('spz: written splats read back within the format\'s precision', () => {
  const R = rng(3), n = 500, s = { n, sh: 0, pos: new Float32Array(n * 3), alpha: new Float32Array(n), rgb: new Float32Array(n * 3), logScale: new Float32Array(n * 3), rot: new Float32Array(n * 4) };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { s.pos[i * 3 + k] = (R() - .5) * 50; s.rgb[i * 3 + k] = R(); s.logScale[i * 3 + k] = -4 + R() * 3; }
    s.alpha[i] = R(); const q = [R() - .5, R() - .5, R() - .5, R() + .1], l = Math.hypot(...q); for (let k = 0; k < 4; k++) s.rot[i * 4 + k] = q[k] / l;
  }
  const back = readSpz(writeSpz(s));
  assert.equal(back.n, n);
  for (let i = 0; i < n * 3; i++) assert.ok(Math.abs(back.pos[i] - s.pos[i]) < 1e-3, 'position');
  for (let i = 0; i < n; i++) assert.ok(Math.abs(back.alpha[i] - s.alpha[i]) < .02, 'alpha');
});

// RAD (Spark's own format): "RAD0", a little-endian length, then a JSON header naming the splat count and the LoD tree.
function radHeader(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.subarray(0, 4).toString(), 'RAD0', 'a RAD file');
  return { bytes: b.length, ...JSON.parse(b.subarray(8, 8 + b.readUInt32LE(4)).toString()) };
}

test('the Nu Apple splat is committed, carries its LoD tree, and fits the budget', () => {
  assert.ok(fs.existsSync(RAD), 'assets/breakline/splat/nuapple-lod.rad');
  const h = radHeader(RAD);
  assert.equal(h.lodTree, true, 'the LoD tree is built offline (building it in the page took 19 s for 3M)');
  // The kept splats plus the tree's inner nodes. 1.1M were trained; the ones under 6% opacity or under the street are
  // dropped before the tree is built (663k kept), see docs/breakline/10-splat-bake.md. A file far off that is a wrong bake.
  assert.ok(h.count >= 600e3 && h.count <= 2.4e6, `${h.count} splats in the file`);
  assert.ok(h.bytes <= 20 * 1048576, `${(h.bytes / 1048576).toFixed(1)} MB`);
});

test('splat.js draws within the budget and only where it should', () => {
  const src = fs.readFileSync(root + 'breakline/splat.js', 'utf8'), main = fs.readFileSync(root + 'breakline/main.js', 'utf8');
  const budget = +src.match(/LOD_BUDGET = (\d+)/)[1];
  assert.ok(budget >= 250e3 && budget <= 300e3, `LoD budget ${budget}`);
  assert.match(src, /NUAPPLE_SPLAT = '\/assets\/breakline\/splat\/nuapple-lod\.rad'/);
  // Phones and ?splat=0 keep the Form look; the splat module is fetched only for Nu Apple on a desktop, and only with
  // ?splat=1 until it passes the sort-stall check at display rate (SPLAT_BY_DEFAULT).
  assert.match(main, /splatQuery === '0'/);
  assert.match(main, /L\.id !== 'nuapple' \|\| phoneLike\(\)/);
  assert.match(main, /const SPLAT_BY_DEFAULT = (true|false);/);
});
