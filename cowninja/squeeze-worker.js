// Pictures into the graphics card's own compressed formats (squeeze.js says why). A classic worker: one picture in, all its
// mip levels out. Formats: bc7 (colour, with or without cut-out alpha), bc1 (colour without alpha, or packed surface data),
// bc5 (normals: red and green), etc (phones: colour), eac (phones: normals), etca (phones: colour with alpha).
'use strict';
const LIN = new Float32Array(256), GAM = new Uint8Array(4097);
for (let i = 0; i < 256; i++) { const c = i / 255; LIN[i] = c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }
for (let i = 0; i <= 4096; i++) { const c = i / 4096; GAM[i] = Math.round(255 * (c <= .0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - .055)); }

// Half the size, averaged as light (colour) or as numbers (surface data); see-through pixels lend no colour.
function half(src, w, h, srgb, alpha) {
  const W = Math.max(1, w >> 1), H = Math.max(1, h >> 1), out = new Uint8ClampedArray(W * H * 4), sx = w > 1 ? 1 : 0, sy = h > 1 ? 1 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const a = (y * 2 * sy * w + x * 2 * sx) * 4, b = a + sx * 4, c = a + sy * w * 4, d = c + sx * 4, o = (y * W + x) * 4;
    let wa = 1, wb = 1, wc = 1, wd = 1, s = 4;
    if (alpha) { wa = src[a + 3]; wb = src[b + 3]; wc = src[c + 3]; wd = src[d + 3]; s = wa + wb + wc + wd; out[o + 3] = s / 4; if (!s) { wa = wb = wc = wd = 1; s = 4; } } else out[o + 3] = 255;
    for (let k = 0; k < 3; k++) out[o + k] = srgb ? GAM[((LIN[src[a + k]] * wa + LIN[src[b + k]] * wb + LIN[src[c + k]] * wc + LIN[src[d + k]] * wd) / s * 4096 + .5) | 0] : (src[a + k] * wa + src[b + k] * wb + src[c + k] * wc + src[d + k] * wd) / s;
  }
  return [out, W, H];
}

const P = new Float32Array(64), T = new Float32Array(16), E0 = new Float32Array(4), E1 = new Float32Array(4);
// The four by four block at (bx, by): into P, and its longest line through colour space into E0..E1.
function take(src, w, h, bx, by) {
  for (let y = 0, p = 0; y < 4; y++) { const Y = Math.min(h - 1, by + y) * w; for (let x = 0; x < 4; x++, p += 4) { const i = (Y + Math.min(w - 1, bx + x)) * 4; P[p] = src[i]; P[p + 1] = src[i + 1]; P[p + 2] = src[i + 2]; P[p + 3] = src[i + 3]; } }
}
function line(alpha) {
  if (alpha) {   // colour nobody sees must not pull the line about: it takes the mean of what is seen
    let r = 0, g = 0, b = 0, n = 0; for (let p = 0; p < 64; p += 4) if (P[p + 3] > 8) { r += P[p]; g += P[p + 1]; b += P[p + 2]; n++; }
    if (n && n < 16) { r /= n; g /= n; b /= n; for (let p = 0; p < 64; p += 4) if (P[p + 3] <= 8) { P[p] = r; P[p + 1] = g; P[p + 2] = b; } }
  }
  let m0 = 0, m1 = 0, m2 = 0, m3 = 0; for (let p = 0; p < 64; p += 4) { m0 += P[p]; m1 += P[p + 1]; m2 += P[p + 2]; m3 += P[p + 3]; } m0 /= 16; m1 /= 16; m2 /= 16; m3 /= 16;
  let rr = 0, rg = 0, rb = 0, ra = 0, gg = 0, gb = 0, ga = 0, bb = 0, ba = 0, aa = 0;
  for (let p = 0; p < 64; p += 4) { const r = P[p] - m0, g = P[p + 1] - m1, b = P[p + 2] - m2; rr += r * r; rg += r * g; rb += r * b; gg += g * g; gb += g * b; bb += b * b; if (alpha) { const a = P[p + 3] - m3; ra += r * a; ga += g * a; ba += b * a; aa += a * a; } }
  let x, y, z, q; if (aa > rr && aa > gg && aa > bb) { x = ra; y = ga; z = ba; q = aa; } else if (rr >= gg && rr >= bb) { x = rr; y = rg; z = rb; q = ra; } else if (gg >= bb) { x = rg; y = gg; z = gb; q = ga; } else { x = rb; y = gb; z = bb; q = ba; }
  for (let i = 0; i < 3; i++) { const X = rr * x + rg * y + rb * z + ra * q, Y = rg * x + gg * y + gb * z + ga * q, Z = rb * x + gb * y + bb * z + ba * q, Q = ra * x + ga * y + ba * z + aa * q, l = Math.max(Math.abs(X), Math.abs(Y), Math.abs(Z), Math.abs(Q)); if (!l) break; x = X / l; y = Y / l; z = Z / l; q = Q / l; }
  const l = x * x + y * y + z * z + q * q; if (l < 1e-9) { E0[0] = E1[0] = m0; E0[1] = E1[1] = m1; E0[2] = E1[2] = m2; E0[3] = E1[3] = m3; return; }
  let lo = 1e9, hi = -1e9; for (let p = 0; p < 64; p += 4) { const t = ((P[p] - m0) * x + (P[p + 1] - m1) * y + (P[p + 2] - m2) * z + (P[p + 3] - m3) * q) / l; if (t < lo) lo = t; if (t > hi) hi = t; }
  const c = v => v < 0 ? 0 : v > 255 ? 255 : v;
  E0[0] = c(m0 + x * lo); E0[1] = c(m1 + y * lo); E0[2] = c(m2 + z * lo); E0[3] = c(m3 + q * lo); E1[0] = c(m0 + x * hi); E1[1] = c(m1 + y * hi); E1[2] = c(m2 + z * hi); E1[3] = c(m3 + q * hi);
}
// Where each of the sixteen lies between two colours, 0..1.
function along(a0, a1, a2, a3, b0, b1, b2, b3) {
  const x = b0 - a0, y = b1 - a1, z = b2 - a2, q = b3 - a3, l = x * x + y * y + z * z + q * q || 1;
  for (let i = 0, p = 0; i < 16; i++, p += 4) { const t = ((P[p] - a0) * x + (P[p + 1] - a1) * y + (P[p + 2] - a2) * z + (P[p + 3] - a3) * q) / l; T[i] = t < 0 ? 0 : t > 1 ? 1 : t; }
}
const W4 = [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64], NEAR = new Uint8Array(257); for (let i = 0; i <= 256; i++) { let b = 0; for (let k = 1; k < 16; k++) if (Math.abs(W4[k] - i / 4) < Math.abs(W4[b] - i / 4)) b = k; NEAR[i] = b; }

const bits = new Uint32Array(4); let at = 0;
function put(v, n) { const w = at >> 5, s = at & 31; bits[w] |= v << s; if (s + n > 32) bits[w + 1] |= v >>> (32 - s); at += n; }
function bc7(out, o, alpha) {   // mode 6: one line, sixteen steps, alpha included
  line(alpha); if (!alpha) E0[3] = E1[3] = 255; const q = v => v <= 1 ? 0 : Math.min(127, (v - 1 + 1) >> 1);
  let a = [q(E0[0]), q(E0[1]), q(E0[2]), q(E0[3])], b = [q(E1[0]), q(E1[1]), q(E1[2]), q(E1[3])];
  along(a[0] * 2 + 1, a[1] * 2 + 1, a[2] * 2 + 1, a[3] * 2 + 1, b[0] * 2 + 1, b[1] * 2 + 1, b[2] * 2 + 1, b[3] * 2 + 1);
  let turn = NEAR[(T[0] * 256 + .5) | 0] > 7; if (turn) { const c = a; a = b; b = c; }
  bits[0] = bits[1] = bits[2] = bits[3] = 0; at = 0; put(64, 7); for (let k = 0; k < 4; k++) { put(a[k], 7); put(b[k], 7); } put(3, 2);
  for (let i = 0; i < 16; i++) { const t = NEAR[(T[i] * 256 + .5) | 0]; put(turn ? 15 - t : t, i ? 4 : 3); }
  const w = o >> 2; out[w] = bits[0]; out[w + 1] = bits[1]; out[w + 2] = bits[2]; out[w + 3] = bits[3];
}
function bc1(out, o) {
  line(false); const pack = e => Math.round(e[0] * 31 / 255) << 11 | Math.round(e[1] * 63 / 255) << 5 | Math.round(e[2] * 31 / 255); let a = pack(E0), b = pack(E1); if (a < b) { const c = a; a = b; b = c; }
  let idx = 0; if (a !== b) { const r = c => (c >> 11) * 255 / 31, g = c => (c >> 5 & 63) * 255 / 63, l = c => (c & 31) * 255 / 31; for (let p = 3; p < 64; p += 4) P[p] = 0; along(r(a), g(a), l(a), 0, r(b), g(b), l(b), 0); for (let i = 0; i < 16; i++) idx |= [0, 2, 3, 1][(T[i] * 3 + .5) | 0] << i * 2; }
  out[o >> 2] = (a | b << 16) >>> 0; out[(o >> 2) + 1] = idx >>> 0;
}
function bc4(out, o, k) {
  let lo = 255, hi = 0; for (let p = k; p < 64; p += 4) { if (P[p] < lo) lo = P[p]; if (P[p] > hi) hi = P[p]; } const b = out.b8; b[o] = hi; b[o + 1] = lo; let acc = 0, n = 0, w = o + 2;
  for (let p = k; p < 64; p += 4) { let t = hi > lo ? ((hi - P[p]) * 7 / (hi - lo) + .5) | 0 : 0; t = t === 0 ? 0 : t === 7 ? 1 : t + 1; acc |= t << n; n += 3; if (n >= 24) { b[w++] = acc; b[w++] = acc >> 8; b[w++] = acc >> 16; acc = 0; n = 0; } }
}
const ETC = [[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]], L = new Float32Array(16);
function etc(out, o) {   // two halves, each one colour and a step in brightness per pixel
  const lum = p => P[p] * .3 + P[p + 1] * .59 + P[p + 2] * .11; for (let i = 0; i < 16; i++) L[i] = lum(i * 4);
  const cost = side => { let e = 0; for (let s = 0; s < 2; s++) { let r = 0, g = 0, b = 0, r2 = 0; for (let i = 0; i < 16; i++) if ((side ? i >> 3 : i >> 1 & 1) === s) { const p = i * 4; r += P[p]; g += P[p + 1]; b += P[p + 2]; r2 += P[p] * P[p] + P[p + 1] * P[p + 1] + P[p + 2] * P[p + 2]; } e += r2 - (r * r + g * g + b * b) / 8; } return e; };
  const flip = cost(1) < cost(0) ? 1 : 0, m = [[0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 16; i++) { const s = m[flip ? i >> 3 : i >> 1 & 1]; s[0] += P[i * 4] / 8; s[1] += P[i * 4 + 1] / 8; s[2] += P[i * 4 + 2] / 8; }
  const five = m.map(c => c.map(v => Math.round(v * 31 / 255))), d = five[1].map((v, k) => v - five[0][k]), diff = d.every(v => v >= -4 && v <= 3), four = m.map(c => c.map(v => Math.round(v * 15 / 255)));
  const base = diff ? five.map(c => c.map(v => v << 3 | v >> 2)) : four.map(c => c.map(v => v << 4 | v)), b = out.b8, tab = [0, 0];
  for (let k = 0; k < 3; k++) b[o + k] = diff ? five[0][k] << 3 | d[k] & 7 : four[0][k] << 4 | four[1][k];
  let hi = 0, lo = 0;
  for (let s = 0; s < 2; s++) {
    const c = base[s], l = c[0] * .3 + c[1] * .59 + c[2] * .11; let best = 1e12;
    for (let t = 0; t < 8 && best > 1; t++) { const [u, v] = ETC[t], cut = (u + v) / 2; let e = 0; for (let i = 0; i < 16; i++) if ((flip ? i >> 3 : i >> 1 & 1) === s) { const a = Math.abs(L[i] - l), r = a - (a > cut ? v : u); e += r * r; } if (e < best) { best = e; tab[s] = t; } }
    const [u, v] = ETC[tab[s]], cut = (u + v) / 2; for (let i = 0; i < 16; i++) if ((flip ? i >> 3 : i >> 1 & 1) === s) { const a = L[i] - l, n = (i & 3) * 4 + (i >> 2); if (a < 0) hi |= 1 << n; if (Math.abs(a) > cut) lo |= 1 << n; }
  }
  b[o + 3] = tab[0] << 5 | tab[1] << 2 | (diff ? 2 : 0) | flip; b[o + 4] = hi >> 8; b[o + 5] = hi; b[o + 6] = lo >> 8; b[o + 7] = lo;
}
const EAC = [[0, [-3, -6, -9, -15, 2, 5, 8, 14]], [13, [-1, -2, -3, -10, 0, 1, 2, 9]], [15, [-3, -5, -7, -9, 2, 4, 6, 8]], [10, [-2, -4, -8, -10, 1, 3, 7, 9]]], pick = new Uint8Array(16), kept = new Uint8Array(16);
function eac(out, o, k) {
  let lo = 255, hi = 0; for (let p = k; p < 64; p += 4) { if (P[p] < lo) lo = P[p]; if (P[p] > hi) hi = P[p]; } let best = 1e12, head = 0, B = 0;
  for (const [n, t] of EAC) {
    const bot = Math.min(...t), top = Math.max(...t), mul = Math.max(1, Math.min(15, Math.round((hi - lo) / (top - bot)))), base = Math.max(0, Math.min(255, Math.round((hi + lo) / 2 - (top + bot) / 2 * mul))); let e = 0;
    for (let i = 0; i < 16; i++) { const v = P[i * 4 + k]; let b = 1e9, w = 0; for (let j = 0; j < 8; j++) { const x = Math.max(0, Math.min(255, base + t[j] * mul)) - v; if (x * x < b) { b = x * x; w = j; } } pick[i] = w; e += b; }
    if (e < best) { best = e; head = mul << 4 | n; B = base; kept.set(pick); }
  }
  const b = out.b8; b[o] = B; b[o + 1] = head; let acc = 0, n = 0, w = o + 2; for (let i = 0; i < 16; i++) { acc = acc << 3 | kept[(i & 3) * 4 + (i >> 2)]; n += 3; if (n === 24) { b[w++] = acc >> 16; b[w++] = acc >> 8; b[w++] = acc; acc = 0; n = 0; } }
}
const KIND = { bc7: [16, (o, i, a) => bc7(o, i, a)], bc1: [8, (o, i) => bc1(o, i)], bc5: [16, (o, i) => { bc4(o, i, 0); bc4(o, i + 8, 1); }], etc: [8, (o, i) => etc(o, i)], etca: [16, (o, i) => { eac(o, i, 3); line(true); etc(o, i + 8); }], eac: [16, (o, i) => { eac(o, i, 0); eac(o, i + 8, 1); }] };
function encode(src, w, h, kind, alpha) {
  const [size, block] = KIND[kind], out = new Uint32Array(Math.ceil(w / 4) * Math.ceil(h / 4) * size / 4); out.b8 = new Uint8Array(out.buffer);
  for (let y = 0, o = 0; y < h; y += 4) for (let x = 0; x < w; x += 4, o += size) { take(src, w, h, x, y); block(out, o, alpha); }
  return { data: out.b8, width: w, height: h };
}
function squeeze({ image, width, height, flip, srgb, formats, cutout }) {
  const c = new OffscreenCanvas(width, height), g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; if (flip) { g.translate(0, height); g.scale(1, -1); }
  g.drawImage(image, 0, 0, width, height); image.close?.(); let px = g.getImageData(0, 0, width, height).data, w = width, h = height, clear = false; c.width = c.height = 1;
  for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { clear = true; break; }
  if (clear && !cutout) return null;   // see-through where the material says nothing about it: leave it as it came
  const kind = clear ? formats.alpha : formats.plain; if (!kind) return null; const mips = [];
  for (;;) { mips.push(encode(px, w, h, kind, clear)); if (w === 1 && h === 1) break; [px, w, h] = half(px, w, h, srgb, clear); }
  return { kind, mips };
}
if (typeof document === 'undefined' && typeof self !== 'undefined') self.onmessage = e => { const { id } = e.data; try { const r = squeeze(e.data); self.postMessage({ id, ...(r || {}) }, r ? r.mips.map(m => m.data.buffer) : []); } catch (error) { self.postMessage({ id, error: String(error) }); } };
