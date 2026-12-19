// Compresses a trained Gaussian splat PLY (the usual 3DGS fields, as Brush exports it) to SPZ.
//   node tools/breakline/splat/ply-to-spz.mjs <in.ply> <out.spz> [--sh=0..3] [--min-alpha=0.02]
// --sh keeps that many degrees of spherical harmonics (default: all the file has); --min-alpha drops nearly clear
// splats. Prints counts and sizes.
import fs from 'node:fs';
import { writeSpz } from './spz.mjs';
const args = process.argv.slice(2), [inp, out] = args.filter(a => !a.startsWith('--'));
const opt = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? +a.slice(k.length + 3) : d; };
const buf = fs.readFileSync(inp), end = buf.indexOf('end_header\n') + 11, head = buf.subarray(0, end).toString();
if (!head.includes('binary_little_endian')) throw Error('only binary little-endian PLY');
const n = +head.match(/element vertex (\d+)/)[1], SIZE = { float: 4, float32: 4, double: 8, uchar: 1, uint8: 1, int: 4, uint: 4, short: 2, ushort: 2 };
const props = [...head.matchAll(/property (\w+) (\w+)/g)].map(m => ({ type: m[1], name: m[2] }));
let stride = 0; const at = {}; for (const p of props) { at[p.name] = { off: stride, type: p.type }; stride += SIZE[p.type]; }
const dv = new DataView(buf.buffer, buf.byteOffset + end);
const get = (i, name) => { const p = at[name]; const o = i * stride + p.off; return p.type.startsWith('float') ? dv.getFloat32(o, true) : p.type === 'double' ? dv.getFloat64(o, true) : dv.getUint8(o); };
const rest = props.filter(p => p.name.startsWith('f_rest_')).length / 3, fileSh = rest >= 15 ? 3 : rest >= 8 ? 2 : rest >= 3 ? 1 : 0;
const sh = Math.min(fileSh, opt('sh', fileSh)), dims = [0, 3, 8, 15][sh], minAlpha = opt('min-alpha', .02);
const C0 = 0.28209479177387814, sig = x => 1 / (1 + Math.exp(-x));
const keep = []; for (let i = 0; i < n; i++) if (sig(get(i, 'opacity')) >= minAlpha) keep.push(i);
const m = keep.length, s = { n: m, sh, pos: new Float32Array(m * 3), alpha: new Float32Array(m), rgb: new Float32Array(m * 3), logScale: new Float32Array(m * 3), rot: new Float32Array(m * 4), shBytes: new Uint8Array(m * dims * 3) };
keep.forEach((i, j) => {
  s.pos.set([get(i, 'x'), get(i, 'y'), get(i, 'z')], j * 3);
  s.alpha[j] = sig(get(i, 'opacity'));
  for (let c = 0; c < 3; c++) { s.rgb[j * 3 + c] = .5 + C0 * get(i, `f_dc_${c}`); s.logScale[j * 3 + c] = get(i, `scale_${c}`); }
  s.rot.set([get(i, 'rot_1'), get(i, 'rot_2'), get(i, 'rot_3'), get(i, 'rot_0')], j * 4);   // PLY stores w first
  // PLY keeps the rest channel by channel; SPZ keeps it coefficient by coefficient with r, g, b together.
  for (let k = 0; k < dims; k++) for (let c = 0; c < 3; c++) s.shBytes[(j * dims + k) * 3 + c] = Math.max(0, Math.min(255, Math.round(get(i, `f_rest_${c * rest + k}`) * 128 + 128)));
});
const bytes = writeSpz(s); fs.writeFileSync(out, bytes);
console.log(JSON.stringify({ in: inp, splats: n, kept: m, shFile: fileSh, sh, plyMB: +(buf.length / 1048576).toFixed(1), spzMB: +(bytes.length / 1048576).toFixed(2) }));
