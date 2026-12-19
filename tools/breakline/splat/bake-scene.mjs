// The bake path of the splat spike, step 1: a tiny night scene path-traced by Form Studio's own tracer from known
// camera poses, written as a nerfstudio capture (images/ + transforms.json + points3D.ply for the first splats).
// The scene is a few of the Nu Apple map's own boxes (around the west street) with materials and a lamp, in game
// coordinates (metres, y up), so the trained splat lands on the map where its boxes already are (they are its proxy).
// Form's code is only read, never changed: it is imported from a folder holding links to Form's app/ and a three.js
// package (Form's own node_modules link may be broken), e.g.
//   mkdir -p run/node_modules && ln -s <form-studio>/app run/app && ln -s <this repo>/node_modules/three run/node_modules/three
//   node --experimental-strip-types --preserve-symlinks tools/breakline/splat/bake-scene.mjs --form=run --out=<dir>
//        [--frames=150] [--width=640] [--height=360] [--spp=24] [--threads=6] [--only=<i>] [--time=WxH]
// --time=1280x720 renders one frame at that size (the first pose) and prints how long it took, nothing else.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mapLayout } from '../../../breakline/maps.js';
import { rng } from './spz.mjs';

const args = isMainThread ? process.argv.slice(2) : workerData.args;
const opt = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const form = path.resolve(opt('form', '.')), out = path.resolve(opt('out', 'bake'));
const FRAMES = +opt('frames', 150), W = +opt('width', 640), H = +opt('height', 360), SPP = +opt('spp', 24), FOV = 60;

// ---------------------------------------------------------------- the scene
export const REGION = { minX: -14, maxX: -3, minZ: -6, maxZ: 8 };
export const CENTER = [-8.5, 0, 1];
const ENV = { horizon: [.09, .1, .16], zenith: [.025, .035, .08], intensity: 1 };
const MAT = {
  ground: { baseColor: [.33, .31, .3], roughness: .9 },
  booth: { baseColor: [.55, .12, .08], roughness: .55 },
  wagon: { baseColor: [.45, .28, .14], roughness: .7 },
  cart: { baseColor: [.95, .72, .38], roughness: .28, metalness: 1 },
  planter: { baseColor: [.25, .4, .2], roughness: .8 },
  kiosk: { baseColor: [.15, .25, .55], roughness: .4, clearcoat: 1 },
  plinth: { baseColor: [.8, .78, .72], roughness: .35 },
  other: { baseColor: [.6, .55, .5], roughness: .7 },
  lamp: { baseColor: [1, 1, 1], roughness: 1, emission: [14, 9.5, 5] },
  post: { baseColor: [.12, .12, .13], roughness: .4, metalness: 1 },
};
export function sceneBoxes() {
  const L = mapLayout('nuapple'), R = REGION;
  const boxes = L.boxes.filter(b => b.kind !== 'wall' && b.kind !== 'barrier' && b.maxX > R.minX && b.minX < R.maxX && b.maxZ > R.minZ && b.minZ < R.maxZ && b.maxY < 5)
    .map(b => ({ min: [Math.max(b.minX, R.minX), b.minY, Math.max(b.minZ, R.minZ)], max: [Math.min(b.maxX, R.maxX), b.maxY, Math.min(b.maxZ, R.maxZ)], mat: MAT[b.tag] ? b.tag : 'other', tag: b.tag }));
  // A lamp on a post over the street, the scene's only light besides a dim night sky.
  boxes.push({ min: [-8.65, 0, 1.85], max: [-8.35, 3.9, 2.15], mat: 'post', tag: 'lamp-post' });
  boxes.push({ min: [-9.2, 3.9, 1.4], max: [-7.8, 4.0, 2.6], mat: 'lamp', tag: 'lamp' });
  return boxes;
}
async function formScene(F, M) {
  const objects = [];
  const T = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
  const mat = k => ({ ...F.DEFAULT_MATERIAL, ...MAT[k] });
  // Ground: Form's plane lies in x-y; turned to lie in x-z (column-major).
  const gw = REGION.maxX - REGION.minX + 6, gd = REGION.maxZ - REGION.minZ + 6, gx = (REGION.minX + REGION.maxX) / 2, gz = (REGION.minZ + REGION.maxZ) / 2;
  objects.push({ mesh: M.createPlane(gw, gd, 1, 1), material: mat('ground'), matrix: [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, gx, 0, gz, 1] });
  for (const b of sceneBoxes()) {
    const s = [0, 1, 2].map(i => b.max[i] - b.min[i]), c = [0, 1, 2].map(i => (b.max[i] + b.min[i]) / 2);
    objects.push({ mesh: M.createBox(s[0], s[1], s[2]), material: mat(b.mat), matrix: T(c[0], c[1], c[2]) });
  }
  return { objects, camera: null, environment: ENV };
}

// The same scene for Form's native GPU tracer (src-tauri/src/path_tracer.rs), as its authored-scene request: flat
// triangles with their own normals, one material per box, the lamp lit by its emission, no texture.
function nativeRequest(cam, w, h, spp, seed, exposure) {
  const positions = [], normals = [], uvs = [], indices = [], materialIds = [], materials = [], ids = new Map();
  const matId = k => { if (!ids.has(k)) { const m = { ...{ baseColor: [.6, .6, .6], roughness: .5, metalness: 0, emission: [0, 0, 0], clearcoat: 0 }, ...MAT[k] };
    ids.set(k, materials.length); materials.push({ color: m.baseColor, emission: m.emission, roughness: m.roughness, metalness: m.metalness, transmission: 0, ior: 1.5, opacity: 1, alphaTest: 0, texture: -1, transform: [1, 0, 0, 0, 1, 0, 0, 0, 1], wrap: [0, 0], flipY: false, clearcoat: m.clearcoat || 0, clearcoatRoughness: .08, sheen: 0, sheenColor: [0, 0, 0], sheenRoughness: 1 }); } return ids.get(k); };
  const quad = (a, b, c, d, n, mat) => { const base = positions.length / 3; for (const p of [a, b, c, d]) { positions.push(...p); normals.push(...n); uvs.push(0, 0); } indices.push(base, base + 1, base + 2, base, base + 2, base + 3); materialIds.push(mat, mat); };
  const box = (lo, hi, mat) => { const [x0, y0, z0] = lo, [x1, y1, z1] = hi;
    quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [0, 1, 0], mat); quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], mat);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], mat); quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], mat);
    quad([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0], [0, 0, -1], mat); quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], mat); };
  const g = 3; quad([REGION.minX - g, 0, REGION.minZ - g], [REGION.minX - g, 0, REGION.maxZ + g], [REGION.maxX + g, 0, REGION.maxZ + g], [REGION.maxX + g, 0, REGION.minZ - g], [0, 1, 0], matId('ground'));
  for (const b of sceneBoxes()) box(b.min, b.max, matId(b.mat));
  return { positions, indices, width: w, height: h, samples: spp, maxBounces: 4, seed, denoise: true,
    scene: { normals, uvs, materialIds, materials, textures: [], lights: [], camera: { ...cam, aspect: w / h, orthoHeight: 0 },
      environment: { horizon: ENV.horizon, zenith: ENV.zenith, intensity: ENV.intensity, texture: -1, textureIntensity: 1 }, background: [0, 0, 0], exposure } };
}

// ---------------------------------------------------------------- the cameras
// Three rings round the scene at crouch, eye and rooftop height, plus a few inside the street looking out, all aimed
// at points spread over the scene so every face is seen from several sides.
export function poses(n = FRAMES) {
  const R = rng(11), list = [];
  for (let i = 0; i < n; i++) {
    const ring = i % 3, a = (i / n) * Math.PI * 2 * 3 + ring * .7 + R() * .2;
    const rad = [4.5, 6.5, 8][ring] + R() * 1.2, h = [.8, 1.7, 3.8][ring] + R() * .5;
    const pos = [CENTER[0] + Math.cos(a) * rad, h, CENTER[2] + Math.sin(a) * rad * 1.15];
    const tgt = [CENTER[0] + (R() - .5) * 4, .6 + R() * 1.2, CENTER[2] + (R() - .5) * 5];
    list.push({ position: pos, target: tgt, up: [0, 1, 0], fov: FOV });
  }
  return list;
}
// nerfstudio wants camera-to-world in the OpenGL convention: x right, y up, looking down -z.
function c2w(cam) {
  const f = norm(sub(cam.target, cam.position)), r = norm(cross(f, cam.up)), u = cross(r, f);
  return [[r[0], u[0], -f[0], cam.position[0]], [r[1], u[1], -f[1], cam.position[1]], [r[2], u[2], -f[2], cam.position[2]], [0, 0, 0, 1]];
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ---------------------------------------------------------------- pictures
function png(w, h, rgb) {   // 8-bit RGB PNG from linear floats: exposure, a soft filmic curve, sRGB
  const raw = Buffer.alloc((w * 3 + 1) * h);
  const tone = v => { v = Math.max(0, v) * 1.6; v = v / (1 + v); return Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)); };
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; for (let x = 0; x < w * 3; x++) raw[y * (w * 3 + 1) + 1 + x] = tone(rgb[y * w * 3 + x]); }
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = b => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const hdr = Buffer.alloc(13); hdr.writeUInt32BE(w, 0); hdr.writeUInt32BE(h, 4); hdr[8] = 8; hdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', hdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

async function renderOne(i, w = W, h = H, spp = SPP) {
  const F = await import(pathToFileURL(path.join(form, 'app/path-tracer.ts')).href), M = await import(pathToFileURL(path.join(form, 'app/mesh-kernel.ts')).href);
  const scene = await formScene(F, M); scene.camera = poses()[i];
  const t = performance.now(), res = F.render(scene, { ...F.DEFAULT_RENDER, width: w, height: h, samples: spp, bounces: 4, seed: 1 + i });
  const traced = performance.now() - t, img = F.denoiseBeauty(res);
  return { img, ms: traced, denoiseMs: performance.now() - t - traced };
}

function writeCapture(P) {
  fs.mkdirSync(path.join(out, 'images'), { recursive: true });
  const fy = (H / 2) / Math.tan(FOV * Math.PI / 360);
  fs.writeFileSync(path.join(out, 'transforms.json'), JSON.stringify({
    camera_model: 'PINHOLE', w: W, h: H, fl_x: fy, fl_y: fy, cx: W / 2, cy: H / 2, ply_file_path: 'points3D.ply',
    frames: P.map((c, i) => ({ file_path: `images/frame_${String(i).padStart(4, '0')}.png`, transform_matrix: c2w(c) })),
  }, null, 1));
  // First splats: points on every face, coloured by material (training refines them; random starts converge slower).
  const R = rng(5), pts = [];
  const faces = b => { const s = [0, 1, 2].map(i => b.max[i] - b.min[i]); return [[1, b.max[1]], [0, b.min[0]], [0, b.max[0]], [2, b.min[2]], [2, b.max[2]]].map(([ax, v]) => ({ ax, v, b, area: s[(ax + 1) % 3] * s[(ax + 2) % 3] })); };
  const all = sceneBoxes().flatMap(faces); all.push({ ax: 1, v: 0, b: { min: [REGION.minX - 3, 0, REGION.minZ - 3], max: [REGION.maxX + 3, 0, REGION.maxZ + 3], mat: 'ground' }, area: 1 });
  all[all.length - 1].area = (REGION.maxX - REGION.minX + 6) * (REGION.maxZ - REGION.minZ + 6);
  for (const f of all) for (let k = 0; k < Math.max(20, f.area * 120); k++) {
    const p = [0, 1, 2].map(i => f.b.min[i] + R() * (f.b.max[i] - f.b.min[i])); p[f.ax] = f.v;
    const c = (MAT[f.b.mat] || MAT.other).baseColor.map(v => Math.round(Math.min(1, v * .35) * 255)); pts.push([...p, ...c]);
  }
  const head = `ply\nformat binary_little_endian 1.0\nelement vertex ${pts.length}\nproperty float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nend_header\n`;
  const body = Buffer.alloc(pts.length * 15); pts.forEach((p, i) => { body.writeFloatLE(p[0], i * 15); body.writeFloatLE(p[1], i * 15 + 4); body.writeFloatLE(p[2], i * 15 + 8); body[i * 15 + 12] = p[3]; body[i * 15 + 13] = p[4]; body[i * 15 + 14] = p[5]; });
  fs.writeFileSync(path.join(out, 'points3D.ply'), Buffer.concat([Buffer.from(head), body]));
}

if (!isMainThread) {
  for (const i of workerData.jobs) { const r = await renderOne(i); fs.writeFileSync(path.join(out, 'images', `frame_${String(i).padStart(4, '0')}.png`), png(W, H, r.img)); parentPort.postMessage({ i, ms: r.ms }); }
} else if (opt('native', '')) {
  // Form's native GPU tracer, one frame at a time through the bench binary (it caps images at 1024 a side, 128 spp).
  const { execFileSync } = await import('node:child_process');
  const bin = path.resolve(opt('native')), exposure = +opt('exposure', 1), only = opt('only', ''), timeAt = opt('time', '');
  const P = poses(); if (!timeAt) writeCapture(P); else fs.mkdirSync(out, { recursive: true });
  const todo = timeAt ? [0] : only ? [+only] : P.map((_, i) => i), times = [], t0 = performance.now();
  const [w, h] = timeAt ? timeAt.split('x').map(Number) : [W, H];
  for (const i of todo) {
    const req = path.join(out, 'request.json'), png = timeAt ? path.join(out, `native-${w}x${h}-${SPP}spp.png`) : path.join(out, 'images', `frame_${String(i).padStart(4, '0')}.png`);
    fs.writeFileSync(req, JSON.stringify(nativeRequest(P[i], w, h, SPP, 1 + i, exposure)));
    const r = JSON.parse(execFileSync(bin, [req, png]).toString()); times.push(r.elapsedMs);
    if (timeAt || times.length % 25 === 0) console.log(JSON.stringify({ frame: i, ...r }));
  }
  const s2 = [...times].sort((a, b) => a - b);
  const rep = { engine: 'form native GPU', frames: todo.length, size: `${w}x${h}`, spp: SPP, wallS: +((performance.now() - t0) / 1000).toFixed(1), frameMsMedian: Math.round(s2[s2.length >> 1]), load: os.loadavg() };
  if (!timeAt) fs.writeFileSync(path.join(out, 'bake-report.json'), JSON.stringify(rep, null, 1));
  console.log(JSON.stringify(rep));
  if (timeAt) process.exit(0);
}
if (!isMainThread || opt('native', '')) { /* done above */ } else if (opt('time', '')) {
  const [tw, th] = opt('time').split('x').map(Number), spp = +opt('spp', 1);
  const r = await renderOne(0, tw, th, spp);
  console.log(JSON.stringify({ engine: 'form web path tracer (app/path-tracer.ts) in Node', size: `${tw}x${th}`, spp, bounces: 4, traceMs: Math.round(r.ms), msPerSample: Math.round(r.ms / spp), denoiseMs: Math.round(r.denoiseMs), load: os.loadavg() }));
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, `time-${tw}x${th}.png`), png(tw, th, r.img));
} else {
  const P = poses(); writeCapture(P);
  const only = opt('only', ''), todo = only ? [+only] : P.map((_, i) => i).filter(i => !fs.existsSync(path.join(out, 'images', `frame_${String(i).padStart(4, '0')}.png`)));
  const threads = Math.min(+opt('threads', Math.max(1, os.cpus().length - 2)), todo.length), t0 = performance.now(), times = [];
  console.log(`${todo.length} frames of ${W}x${H} at ${SPP} spp on ${threads} threads; load ${os.loadavg().map(v => v.toFixed(1))}`);
  await Promise.all(Array.from({ length: threads }, (_, k) => new Promise((res, rej) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { args, jobs: todo.filter((_, j) => j % threads === k) }, execArgv: process.execArgv });
    w.on('message', m => { times.push(m.ms); if (times.length % 10 === 0) console.log(`${times.length}/${todo.length} frames, ${((performance.now() - t0) / 1000).toFixed(0)} s`); });
    w.on('error', rej); w.on('exit', res);
  })));
  const s = times.sort((a, b) => a - b);
  const rep = { frames: todo.length, size: `${W}x${H}`, spp: SPP, threads, wallS: +((performance.now() - t0) / 1000).toFixed(1), frameMsMedian: Math.round(s[s.length >> 1] || 0), load: os.loadavg() };
  fs.writeFileSync(path.join(out, 'bake-report.json'), JSON.stringify(rep, null, 1)); console.log(JSON.stringify(rep));
}
