// The Form look stays in step with the game: node --test tools/breakline/form/form.test.mjs
// A layout change that is not carried through export-layout -> author-nuapple -> build-glb would leave the GLB drawing
// walls where there is no collision (or collision with nothing drawn); these tests catch that.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { layoutJson } from '../export-layout.mjs';

const dir = fileURLToPath(new URL('../../../assets/breakline/form/', import.meta.url));
const read = f => readFileSync(dir + f);
const doc = JSON.parse(read('nuapple.level.json'));

// The GLB's JSON chunk (independent of three.js: header, then a JSON chunk).
function glbJson(buf) {
  assert.equal(buf.readUInt32LE(0), 0x46546c67, 'GLB magic');
  const len = buf.readUInt32LE(12); assert.equal(buf.readUInt32LE(16), 0x4e4f534a, 'first chunk is JSON');
  return JSON.parse(buf.subarray(20, 20 + len).toString('utf8'));
}

test('the committed layout is what the game builds now', () => {
  assert.deepEqual(JSON.parse(read('nuapple-layout.json')), JSON.parse(JSON.stringify(layoutJson())));
});

test('the level document is authored over the current layout', () => {
  assert.equal(doc.format, 'form-level');
  assert.deepEqual(doc.layout, JSON.parse(JSON.stringify(layoutJson())));
});

test('the GLB was baked from this document and names a surface for every box it covers', () => {
  const gltf = glbJson(read('nuapple.glb'));
  const extras = gltf.scenes[gltf.scene ?? 0].extras;
  assert.equal(extras.format, 'form-game-level');
  assert.deepEqual([...extras.covers].sort(), [...doc.covers].sort());
  const keys = new Set(doc.layout.boxes.map(b => b.key));
  for (const k of Object.keys(extras.surfaces)) assert.ok(keys.has(k), `surface table names a box the layout no longer has: ${k}`);
  for (const b of doc.layout.boxes) if (doc.covers.includes(b.tag)) assert.ok(extras.surfaces[b.key], `covered box without a surface: ${b.tag} ${b.key}`);
  // Every material says which surface it is, and the lightmap is on uv1.
  for (const m of gltf.materials) assert.ok(m.extras?.formSurface, `material ${m.name} has no surface id`);
  assert.equal(extras.lightmap.texCoord, 1);
  for (const mesh of gltf.meshes) for (const p of mesh.primitives) assert.ok('TEXCOORD_1' in p.attributes, `${mesh.name} has no lightmap uvs`);
});

test('the game replaces exactly the parts the document covers', () => {
  const src = readFileSync(fileURLToPath(new URL('../../../breakline/map-nuapple.js', import.meta.url)), 'utf8');
  const m = src.match(/const FORM_COVERS = new Set\((\[[^\]]*\])\)/); assert.ok(m, 'FORM_COVERS in map-nuapple.js');
  assert.deepEqual(JSON.parse(m[1].replace(/'/g, '"')).sort(), [...doc.covers].sort());
});
