#!/usr/bin/env node
// Exports clean hy 3D models from the recovered BreakThyRule sources into hy/public/models/.
// BreakThyRule artwork (prints, embroidery, buckle art, pendants) is removed from the file itself, not just hidden,
// node and material names are made neutral, the fabric is set to hy black or white, and the result is
// meshopt-compressed for the web. Boots come from tools/hy/render.html (procedural, exported with GLTFExporter).
//   node tools/hy/export-models.mjs
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, quantize, meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), out = join(root, 'hy/public/models');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

const FABRIC = { black: [0.0103, 0.0103, 0.0103, 1], white: [0.716, 0.712, 0.680, 1] };   // linear: #1a1a1a, #dcdbd6
const THREAD = { black: [0.035, 0.035, 0.035, 1], white: [0.52, 0.52, 0.5, 1] };
const STRAP = FABRIC;
const SILVER = [0.6, 0.62, 0.65, 1];

const jobs = [
  ...['black', 'white'].flatMap(color => [
    { source: 'models/blanks/tee.glb', out: `tee-${color}.glb`, color, title: 'hy Tee — Oversized' },
    { source: 'models/blanks/crewneck.glb', out: `crewneck-${color}.glb`, color, title: 'hy Crewneck — Oversized' },
    { source: 'models/blanks/hoodie.glb', out: `hoodie-${color}.glb`, color, title: 'hy Hoodie — Oversized' },
    { source: 'models/blanks/pants.glb', out: `sweatpants-${color}.glb`, color, title: 'hy Sweatpants — Loose' },
    { source: `core-collection/models/core-thermal-${color}.glb`, out: `thermal-${color}.glb`, color, remove: /eye print|logo|centaur|tagline|wordmark/i, simplifyRatio: 0.5, title: 'hy Thermal — Slim' },
    { source: 'btr-belts/models/blackout.glb', out: `belt-${color}.glb`, color, remove: /Buckle_Artwork/i, belt: true, title: 'hy Belt' }
  ]),
  ...['white', 'black'].map(color => ({ source: `hy/public/models/boots-${color}.glb`, out: `boots-${color}.glb`, color, keep: true, title: 'hy Boots' })),
  { source: 'pendant-collection/models/sara-la-kali-discovery.glb', out: 'chain-silver.glb', color: 'silver', remove: /pendant|sculpture/i, chain: true, title: 'hy Chain' }
];

const neutral = name => name.replace(/\bBTR_?/g, '').replace(/^Core\s+/i, '').replace(/sara-la-kali\s*—\s*/i, '').replace(/Presentation\s+/i, '').trim() || 'part';
mkdirSync(out, { recursive: true });
for (const job of jobs) {
  const doc = await io.read(join(root, job.source)), r = doc.getRoot();
  // 1. Remove artwork: any node whose own name or mesh name matches.
  if (job.remove) for (const node of r.listNodes()) { const mesh = node.getMesh(); if (job.remove.test(node.getName()) || (mesh && job.remove.test(mesh.getName()))) node.dispose(); }
  // 2. Neutral names, hy colours.
  for (const node of r.listNodes()) node.setName(neutral(node.getName()));
  for (const mesh of r.listMeshes()) mesh.setName(neutral(mesh.getName()));
  for (const material of r.listMaterials()) {
    const name = material.getName();
    if (job.keep) continue;
    if (job.chain) { material.setName('Chain metal (finish to confirm)'); continue; }
    if (job.belt) {
      if (/strap/i.test(name)) { material.setName(`Strap ${job.color}`); material.setBaseColorFactor(STRAP[job.color]); }
      else { material.setName('Buckle hardware (finish to confirm)'); if (/silver/i.test(name)) material.setBaseColorFactor(SILVER); }
      continue;
    }
    const thread = /topstitch|thread|stitch/i.test(name);
    material.setBaseColorTexture(null).setBaseColorFactor(thread ? THREAD[job.color] : FABRIC[job.color]);
    material.setName(thread ? `Topstitch ${job.color}` : /rib/i.test(name) ? `Rib knit ${job.color}` : `Fabric ${job.color}`);
  }
  r.listScenes()[0]?.setName(job.title); r.getAsset().generator = 'hy tools/hy/export-models.mjs';
  r.getAsset().extras = { source: job.source, note: 'Design model for presentation. Not a confirmed specification of materials or construction.' };
  // 3. Clean up and compress.
  const steps = [prune(), dedup(), weld()];
  if (job.simplifyRatio) steps.push(simplify({ simplifier: MeshoptSimplifier, ratio: job.simplifyRatio, error: 0.0008 }));
  steps.push(prune(), quantize(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await doc.transform(...steps);
  doc.createExtension(EXTMeshoptCompression).setRequired(true); doc.createExtension(KHRMeshQuantization).setRequired(true);
  const target = join(out, job.out); await io.write(target, doc);
  console.log(`${job.out.padEnd(22)} ${(statSync(target).size / 1024).toFixed(0).padStart(6)} KB  from ${job.source}`);
}
