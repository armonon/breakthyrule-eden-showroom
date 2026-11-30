// Contact sheet of store garments on bodies and poses, for review: node tools/character/garment-sheet.mjs [base] [out.jpg]
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
const base = process.argv[2] || 'http://127.0.0.1:8761', out = process.argv[3] || '/tmp/garment-sheet.jpg', dir = out.replace(/[^/]+$/, '');
const F = { sex: 0, bust: 0.5, hips: 0.3, waist: -0.3, hair: 'long01', african: 0.1, asian: 0.1, caucasian: 0.8 }, BIG = { weight: 0.9, belly: 0.6, waist: 0.6, shoulders: 0.5 };
const cases = [
  ['jimhi-front', {}, [['outer', 'jesus-health-insurance-hoodie']], 'front'], ['jimhi-back', {}, [['outer', 'jesus-health-insurance-hoodie']], 'back'], ['jimhi-side', {}, [['outer', 'jesus-health-insurance-hoodie']], 'side'], ['jimhi-apose', {}, [['outer', 'jesus-health-insurance-hoodie']], 'front-apose'],
  ['core-hoodie', {}, [['outer', 'core-hoodie', 'black']], 'front'], ['core-hoodie-back', {}, [['outer', 'core-hoodie', 'black']], 'back'], ['layer', {}, [['top', 'core-tee', 'white'], ['outer', 'core-hoodie', 'black']], 'front'], ['hoodie-big', BIG, [['outer', 'core-hoodie', 'white']], 'front'],
  ['war-front', {}, [['top', 'war-witnesses-tee']], 'front'], ['war-back', {}, [['top', 'war-witnesses-tee']], 'back'], ['core-tee-f', F, [['top', 'core-tee', 'black']], 'front'], ['core-tee-back', F, [['top', 'core-tee', 'black']], 'back'],
  ['crew-f', F, [['outer', 'veil-crewneck']], 'front'], ['crew-back', F, [['outer', 'veil-crewneck']], 'back'], ['crew-core', {}, [['outer', 'core-crewneck', 'black']], 'front'], ['tee-big', BIG, [['top', 'cross-tee']], 'front'],
];
execFileSync('node', ['tools/character/smoke.mjs', base, dir], { env: { ...process.env, CASES: JSON.stringify(cases) }, stdio: 'inherit' });
const tiles = await Promise.all(cases.map(([n]) => sharp(`${dir}${n}.jpg`).extract({ left: 160, top: 80, width: 400, height: 470 }).toBuffer()));
await sharp({ create: { width: 1600, height: 470 * Math.ceil(cases.length / 4), channels: 3, background: '#222' } }).composite(tiles.map((b, i) => ({ input: b, left: (i % 4) * 400, top: Math.floor(i / 4) * 470 }))).jpeg({ quality: 85 }).toFile(out);
console.log('sheet', out);
