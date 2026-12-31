// SHAKE IT UP's surfaces: photographs of real ones (assets/breakline/shake/, packed by tools/breakline/shake/build-surfaces.py
// from the scans the game already has) in two texture arrays, and the shader that lays them over the breakable cells.
// One material draws everything: the cells, the outer walls, the ground. A vertex says which surface it is, how badly it is
// hurt, which of its cell's edges are outer edges (those are worn and catch the light) and whether it is a fresh break.
//
// Light comes from a 3D picture of the building's air (shake-view.js): lamplight in the colours, open sky in the alpha.
// How the picture rises and falls round a point says where the light comes from, so the scans' relief is lit by the lamps.
export const LAYERS = ['plaster', 'peeling', 'brick', 'planks', 'boards', 'cracked', 'concrete', 'metal', 'whitetile', 'floortile', 'marble', 'travertine', 'cobble'];
const at = n => LAYERS.indexOf(n);
export const WINDOW = 20, STONE = 21, COBBLE = 19, IRON = 9;
// By material (shake-world.js MATERIALS, then the ones only the view uses): scan, repeats a metre, relief, roughness (times
// the scan's), colour on average; and the scan and colour of its inside, seen where it has broken.
export const SKINS = [
  null,
  ['concrete', .3, .8, 1.05, 0x857d70], ['plaster', .5, 1, 1, 0xaaa292, 'planks', 0x6b5a45], ['boards', .5, 1.2, .85, 0x6a5039, 'planks', 0x8f6c49],
  ['concrete', .45, 1, 1, 0xa39885, 'cracked', 0x867b6c], ['brick', .5, 1.4, 1.1, 0x86523d, 'brick', 0x6e4232], ['plaster', .6, 1.2, 1, 0x6a7367, 'brick', 0x80594a],
  ['planks', .9, 1.4, 1, 0xa37f55, 'planks', 0xb8935f], ['planks', .7, 1.3, .95, 0x664630, 'planks', 0x94704a], ['metal', .6, 1, .9, 0x39443f, 'metal', 0x77736b],
  ['concrete', .5, .3, .2, 0x9db2ad, 'concrete', 0xb8cbc7], ['cracked', .9, 1.6, 1.2, 0x877c6d, 'cracked', 0x877c6d], ['boards', .9, .6, .45, 0x47291c, 'planks', 0x94704a],
  ['planks', .8, 1, .9, 0x6a4c33, 'planks', 0x94704a], ['marble', .45, .5, 1.6, 0xaea99e, 'cracked', 0xaaa296], ['plaster', .8, 1.4, 1, 0xbdb3a0, 'planks', 0x94704a],
  ['plaster', .6, 1.2, 1, 0x80655c, 'brick', 0x80594a], ['floortile', .55, 1, .9, 0x8d897d, 'cracked', 0x7f7567], ['whitetile', .75, 1, 1, 0xb5b0a2, 'cracked', 0x8d8272],
  ['cobble', .4, 1.5, 1, 0x605b55], ['concrete', .4, .2, .2, 0x8fa0a8], ['concrete', .5, 1, 1, 0xa89d89],
].map(s => s && { layer: at(s[0]), scale: s[1], relief: s[2], rough: s[3], color: s[4] & 0xffffff, coreLayer: at(s[5] || s[0]), core: s[6] ?? s[4] });

const N = LAYERS.length;
let pack = null;
// Both strips, cut into their layers. The pixels are let go once they are on the graphics card.
export function loadSkin(phone) {
  if (pack) return pack;
  const size = phone ? 512 : 1024;
  const strip = async key => {
    const r = await fetch(new URL(`../assets/breakline/shake/surfaces-${size}-${key}.webp?v=1`, import.meta.url)); if (!r.ok) throw Error('surfaces ' + r.status);
    const img = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d', { willReadFrequently: true }), data = new Uint8Array(size * size * 4 * N);
    for (let i = 0; i < N; i++) { g.drawImage(img, 0, i * size, size, size, 0, 0, size, size); data.set(g.getImageData(0, 0, size, size).data, i * size * size * 4); await new Promise(r => setTimeout(r)); }
    img.close(); return data;
  };
  pack = Promise.all([strip('d'), strip('n')]).then(([d, n]) => {
    const mean = new Float32Array(N * 3), lin = v => Math.pow(v / 255, 2.2), px = size * size;
    for (let i = 0; i < N; i++) { let c = 0; for (let p = 0; p < px; p += 61, c++) for (let a = 0; a < 3; a++) mean[i * 3 + a] += lin(d[(i * px + p) * 4 + a]); for (let a = 0; a < 3; a++) mean[i * 3 + a] = Math.max(.012, mean[i * 3 + a] / c); }
    return { size, d, n, mean };
  });
  pack.catch(() => { pack = null; });
  return pack;
}
export const dropSkin = () => { pack = null; };
export function skinTexture(T, data, size, srgb, phone) {
  const t = new T.DataArrayTexture(data, size, size, N); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = phone ? 2 : 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
}
// Until the scans are here (and if they never come): the plain colours.
export function blankSkin(T) {
  const d = new Uint8Array(N * 4).fill(186), n = new Uint8Array(N * 4); for (let i = 0; i < N; i++) n.set([128, 128, 200, 255], i * 4);
  return { d: skinTexture(T, d, 1, true, true), n: skinTexture(T, n, 1, false, true), mean: new Float32Array(N * 3).fill(.49) };
}

const f = (v, n = 3) => { const s = v.toFixed(n); return s.includes('.') ? s : s + '.'; };
const table = (name, g) => `const vec4 ${name}[${SKINS.length}] = vec4[${SKINS.length}](${SKINS.map(s => s ? `vec4(${g(s).map(v => f(v)).join(', ')})` : 'vec4(0.)').join(', ')});`;

export const COMMON = box => `
  precision highp sampler3D; uniform sampler3D uLamps; uniform float uTime;
  vec3 airUv(vec3 p) { return (p + vec3(${f(-box.x)}, 0., ${f(-box.z)})) / vec3(${f(box.w)}, ${f(box.h)}, ${f(box.d)}); }
  float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }`;

// Turns a MeshStandardMaterial into the building's own. `uni` holds the shared uniforms, `box` the size of the air.
export function wearSkin(mat, uni, box, lite) {
  mat.defines = { ...(mat.defines || {}), NO_PROBE: 1, ...(lite ? { LITE: 1 } : {}) };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aLook; flat varying vec4 vSk, vSk2; varying vec3 vW, vN3;
      ${table('SKIN', s => [s.layer, s.scale, s.relief, s.rough])} ${table('CORE', s => [s.coreLayer, .8, 1.6, 1.15])}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      { int m = int(aLook.x + .5); bool raw = aLook.w > .5; vSk = raw ? CORE[m] : SKIN[m]; vSk2 = vec4(aLook.x, aLook.y * .25, aLook.z, raw ? 1. : 0.); vW = (modelMatrix * vec4(position, 1.)).xyz; vN3 = normal; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      ${COMMON(box)}
      precision highp sampler2DArray; uniform sampler2DArray uSkinD, uSkinN; uniform vec3 uMean[${N}]; uniform vec4 uPools[4], uLevels; uniform float uEnvK;
      flat varying vec4 vSk, vSk2; varying vec3 vW, vN3; vec3 gN, gEm; float gRough, gMetal, gAO, gEnv; vec4 gAir;
      float line(float v, float w) { float d = abs(fract(v - .5) - .5), a = fwidth(v); return 1. - smoothstep(w, w + a, d); }
      float seam(float v, float w, float a) { return 1. - smoothstep(w, w + a, abs(fract(v - .5) - .5)); }   // where v jumps from row to row its width is given
      float fb(vec2 p) { return vn(p) * .4 + vn(p * 2.13 + 5.) * .24 + vn(p * 4.7 + 2.) * .18 + vn(p * 10.3) * .1 + vn(p * 23.) * .08; }
      float lum(vec3 c) { return dot(c, vec3(.3, .55, .15)); }`)
      .replace('#include <color_fragment>', `
      {
        int m = int(vSk2.x + .5); bool raw = vSk2.w > .5; vec3 a = abs(vN3); bool top = a.y > .5; vec2 u = top ? vW.xz : a.x > .5 ? vW.zy : vW.xy;
        vec3 tX = top || a.z > .5 ? vec3(1, 0, 0) : vec3(0, 0, 1), tY = top ? vec3(0, 0, 1) : vec3(0, 1, 0), tint = vColor.rgb * vColor.rgb; gAO = vColor.a;
        // How far to the nearest outer edge of what this is part of (they are kept cell by cell), and which way it lies.
        vec2 cell = vec2(.5, top ? .5 : .25), l = fract(u / cell) * cell; int e = int(vSk2.z + .5); vec4 ed = vec4((e & 1) > 0 ? l.x : 9., (e & 2) > 0 ? cell.x - l.x : 9., (e & 4) > 0 ? l.y : 9., (e & 8) > 0 ? cell.y - l.y : 9.);
        float edge = min(min(ed.x, ed.y), min(ed.z, ed.w)), wide = vn(u * .7), grain = vn(u * 9.) * .5 + vn(u * 31.) * .5, h = mod(vW.y + .001, 6.);
        vec2 uv = vec2(u.x, -u.y); bool frame = m == 7 && !raw && edge < .085; bool lying = (m == 8 && top) || (m == 7 && !(frame && min(ed.x, ed.y) > .085)); if (lying) uv = uv.yx; uv *= vSk.y;
        vec3 lay = vec3(uv, vSk.x); vec3 t = texture(uSkinD, lay).rgb, n = texture(uSkinN, lay).rgb;
        #ifndef LITE
        if (vSk.x < 1.5 || (vSk.x > 4.5 && vSk.x < 7.5)) { vec3 l2 = vec3(uv.yx * .61 + .37, vSk.x); float w = smoothstep(.35, .65, vn(u * .45 + 3.)); t = mix(t, texture(uSkinD, l2).rgb, w); vec3 n2 = texture(uSkinN, l2).rgb; n = mix(n, vec3(n2.yx, n2.z), w); }
        #endif
        if (m == 14 && !raw) t = vec3(.62) - t * 1.6;                                                    // the black marble's negative: white, with grey veins
        vec3 mean = uMean[int(vSk.x + .5)], rel = m == 14 && !raw ? t / .45 : t / mean; float lo = lum(rel); vec3 c = tint * mix(vec3(lo), rel, .75);
        vec2 nn = (n.xy * 2. - 1.) * vSk.z; if (lying) nn = vec2(nn.y, -nn.x); gRough = clamp(n.z * vSk.w, .04, 1.); gMetal = 0.; gEm = vec3(0.); float wear = 0.;
        c *= .84 + .3 * wide;
        if (raw) { c *= .7 + .5 * vn(u * 6.); nn += vec2(vn(u * 14.) - .5, vn(u * 14. + 9.) - .5) * 1.2; gRough = max(gRough, .85); }
        else if (m == 1) { c *= 1. - .3 * max(line(u.x * .5, .008), line(u.y * .5, .008)); c *= 1. - .25 * smoothstep(.5, .8, vn(vec2(u.x * 2.5, u.y * .25))); }
        else if (m == 2) { float s = fb(u * .5 + 4.); c = mix(c, c * vec3(.72, .6, .45), smoothstep(.55, .72, s) * .55); c *= 1. - .3 * smoothstep(.5, .75, fb(u * 1.7 + 9.)); wear = .4; }
        else if (m == 3) { float row = floor(u.y * 5. + .02); c *= .72 + .56 * h21(vec2(row, floor(u.x * .4 + h21(vec2(row, 3.)) * 5.))); c *= 1. - .6 * seam(u.x * .4 + h21(vec2(row, 3.)) * 5., .003, fwidth(u.x) * .4); float path = smoothstep(.35, .7, vn(u * .3 + 8.)); c = mix(c, c * 1.35 + .02, path * .5); gRough *= mix(.72, 1.1, path); wear = .3; }
        else if (m == 4 || m == 21) { float r = floor(u.y * 1.); float j = max(line(u.y, .006), seam(u.x + r * .5 + .25, .006, fwidth(u.x))); c *= 1. - .3 * j; nn *= 1. - .5 * j; c *= .9 + .2 * h21(vec2(r, floor(u.x + r * .5 + .25))); if (!top) c *= 1. - .4 * smoothstep(.6, .0, h) * vn(u * 4.); wear = .6; }
        else if (m == 5) { if (!top) c *= 1. - .35 * smoothstep(.9, .0, h) * vn(u * 3.); wear = .4; }
        else if (m == 6 || m == 16) {                                                                      // a papered or painted wall over a dado, coming away in places
          vec3 plaster = vec3(.5, .45, .37) * lo; float dado = top ? 0. : 1. - step(1.12, h), rail = top ? 0. : 1. - smoothstep(.035, .04, abs(h - 1.12));
          if (dado > .5) { c *= vec3(.42, .4, .4); float g = line(u.x * 8., .06); c *= 1. - .5 * g; nn.x += (fract(u.x * 8.) - .5) * -.5 * smoothstep(.4, .5, abs(fract(u.x * 8.) - .5)); gRough = .5; }
          else if (m == 16) { vec2 q = vec2(u.x * 3., u.y * 1.8); q.x += mod(floor(q.y), 2.) * .5; q = fract(q) - .5; float r = length(q * vec2(1., 1.35)), p = smoothstep(.02, .0, abs(r - .3 - .07 * cos(atan(q.y, q.x) * 6.)) - .035) + smoothstep(.09, .07, r); c = mix(c, c * vec3(1.5, 1.32, 1.1), p * .4); }
          else { float s = step(.5, fract(u.x * 2.)); c *= .93 + .12 * s; }
          float off = smoothstep(.655, .668, fb(u * .9 + 11.) + .08 * smoothstep(4.5, 5.4, h)) * (1. - dado); c = mix(c, plaster, off); nn += off * (vec2(vn(u * 20.), vn(u * 20. + 5.)) - .5) * .5; c *= 1. - .25 * smoothstep(.01, .0, abs(fb(u * .9 + 11.) + .08 * smoothstep(4.5, 5.4, h) - .65)) * (1. - dado);
          c = mix(c, vec3(.09, .055, .035) * lo, rail); c *= 1. - .3 * smoothstep(.55, .85, vn(vec2(u.x * 3., u.y * .3))); if (!top && h < .14) { c = vec3(.07, .045, .03) * lo; gRough = .45; } wear = .5; }
        else if (m == 7) { c *= .8 + .35 * h21(vec2(floor(u.y * 6.6), floor(u.x))); if (frame) { c *= 1.12; } else { c *= .82; nn.y += 0.; } c *= 1. - .75 * smoothstep(.012, .0, abs(edge - .085)); vec2 q = min(ed.xy, ed.zw); if (frame && length(vec2(min(ed.x, ed.y), min(ed.z, ed.w)) - .042) < .009) { c = vec3(.05); gRough = .5; } void(q); wear = .8; }
        else if (m == 8) { c *= .85 + .3 * h21(vec2(floor(vW.y * 4.), 2.)); if (top) c = mix(c, c * 1.6 + .015, .6 * smoothstep(.55, .2, abs(fract(u.y * .4 + .1) - .5)) * smoothstep(.3, .7, grain)); wear = 1.; }
        else if (m == 9) { float rust = smoothstep(.5, .72, vn(u * 2.7) * .6 + vn(u * 12.) * .25 + .22 * smoothstep(.05, .0, edge)); vec3 r = vec3(.2, .085, .035) * (.5 + .6 * lo); c = mix(tint * (.8 + .2 * lo), r, rust); gRough = mix(.42, .92, rust); gMetal = .25 * (1. - rust); nn *= .4 + rust; vec2 q = fract(u * 4.) - .5; float riv = smoothstep(.13, .09, length(q)); nn += q * riv * -5.; }
        else if (m == 10) { float bar = max(line(u.x, .022), line(u.y, .016)); float rib = sin(u.x * 130.) * smoothstep(.02, .004, fwidth(u.x)); float dirt = vn(u * 2.) * .5 + vn(u * vec2(9., 1.5)) * .5; c = mix(tint * (.65 + .3 * dirt), vec3(.035, .04, .037), bar); nn = bar > .5 ? vec2(0.) : vec2(rib * .22, 0.); gRough = mix(.16 + .2 * dirt, .5, bar); }
        else if (m == 12) { vec2 p = u - vec2(.25, .5); vec2 q = abs(fract(p) - .5); float in1 = max(q.x, q.y); if (!top) { c *= 1. - .6 * smoothstep(.012, .0, abs(in1 - .38)); if (in1 < .38) c *= .8; } gRough = mix(.3, .6, vn(u * 5.)); c *= 1. + .7 * float(top) * smoothstep(.5, .8, vn(u * 1.7)); wear = 1.; }
        else if (m == 13) {                                                                                // shelves with things on them
          if (!top) { vec2 q = vec2(u.x * 5.5, h * 2.); vec2 id = floor(q), s = fract(q) - vec2(.5, 0.); float r1 = h21(id + 3.), r2 = h21(id + 17.), wd = .2 + .24 * r1, ht = .35 + .5 * r2, on = step(.16, h21(id + 31.)) * step(abs(s.x), wd) * step(s.y, ht); float board = 1. - step(.08, s.y); vec3 back = c * .16;
            vec3 g = r1 < .3 ? vec3(.33, .23, .13) : r1 < .5 ? vec3(.1, .16, .13) : r1 < .68 ? vec3(.4, .36, .27) : r1 < .84 ? vec3(.26, .07, .05) : vec3(.08, .1, .16); bool can = r2 > .5; float x = s.x / wd; g *= can ? .35 + .75 * sqrt(max(0., 1. - x * x)) : .85; float lab = step(abs(x), .82) * step(abs(s.y / ht - .5), .2); g = mix(g, vec3(.5, .45, .35) * (can ? .4 + .6 * sqrt(max(0., 1. - x * x)) : 1.), lab * step(.35, h21(id + 47.))); g *= .75 + .5 * vn(u * 40.);
            float cave = smoothstep(1., .55, s.y); c = board > .5 ? c * 1.1 : on > .5 ? g * (.35 + .65 * cave) : back * cave; if (on > .5 && board < .5) { nn = can ? vec2(x * .8, 0.) : vec2(0.); gRough = can ? .35 : .8; } if (board > .5) gRough = .6; } wear = .3; }
        else if (m == 14) { gRough = .14 + .22 * vn(u * 3.); nn *= .3; c = mix(c, c * vec3(.7, .66, .58), .5 * smoothstep(.55, .8, vn(u * 1.3 + 2.))); wear = .4; }
        else if (m == 15) { float bed = step(11.9, vW.y); vec3 cloth = mix(vec3(.3, .075, .055), vec3(.52, .46, .35), step(.5, fract(u.x * 1.5))); c = mix(cloth, vec3(.5, .47, .42) * (.8 + .3 * vn(u * vec2(3., 6.))), bed) * (.7 + .3 * lo); nn += (vec2(vn(u * 5.), vn(u * 5. + 7.)) - .5) * 1.1; c *= .92 + .08 * sin(u.x * 900.) * sin(u.y * 900.); gRough = .95; }
        else if (m == 17) { c *= .85 + .25 * h21(floor(uv * 3.)); wear = .3; }
        else if (m == 18) { gRough *= .75; c = mix(c, c * vec3(.62, .55, .42), .6 * smoothstep(.55, .85, vn(vec2(u.x * 2.3, u.y * .35)) * .6 + .4 * vn(u * 7.))); if (!top) { float band = smoothstep(.09, .08, abs(h - 1.42)); c = mix(c, vec3(.05, .13, .12) * lo, band); } wear = .2; }
        else if (m == 20) { float y = clamp((h - 1.2) / 3.4, 0., 1.), dirt = vn(u * 1.7) * .5 + vn(u * vec2(12., 2.)) * .5; c = vec3(.03); gRough = .22; gEm = mix(vec3(.92, .86, .74), vec3(.66, .82, 1.), y) * mix(.45, 1.15, dirt) * (1. - .55 * smoothstep(.25, .0, y)) * 1.25; }
        // Wet ground: the street round the well and the baths' floor hold puddles.
        float wet = 0.; if (top && !raw && (m == 19 || (m == 17 && vW.y > 17.5))) { float k = vn(u * .55 + 2.) * .7 + vn(u * 2.3) * .3; wet = smoothstep(.5, .62, k + (m == 17 ? .06 : 0.)) * (1. - .5 * smoothstep(.5, .9, lo)); c *= 1. - .5 * wet; gRough = mix(gRough, .05, wet); nn *= 1. - .85 * wet; }
        // Under the water of a pool: darker, greener, and the light dances on it.
        if (vW.y > 17.9 && vW.y < 19.) for (int i = 0; i < 4; i++) { vec4 P = uPools[i]; if (vW.x > P.x && vW.x < P.y && vW.z > P.z && vW.z < P.w && vW.y < uLevels[i]) { vec2 q = u * 2.6 + vec2(vn(u * 2. + uTime * .5), vn(u * 2. - uTime * .43)) * .9; float w = abs(vn(q + uTime * .3) - .5) + abs(vn(q * 1.9 - uTime * .37) - .5) * .6; c *= vec3(.62, .86, .84) * (.75 + 1.7 * smoothstep(.2, .02, w)); } }
        // Outer edges: knocked about, pale where the paint or the dirt has gone, and rounded enough to catch the light.
        if (edge < .05) { float k = smoothstep(.022, .0, edge); vec2 out2 = edge == ed.x ? vec2(-1, 0) : edge == ed.y ? vec2(1, 0) : edge == ed.z ? vec2(0, -1) : vec2(0, 1); nn += out2 * k * .9; float chip = smoothstep(.45, .62, vn(u * 11.) + .5 * smoothstep(.05, .0, edge) - .25); c = mix(c, c * 1.55 + .025, chip * wear * .75); }
        if (vSk2.y > .01) { float q = abs(vn(u * 3.1 + 7.) - .5) + abs(vn(u * 7.7) - .5) * .5, w = vSk2.y * .1; c *= 1. - .85 * smoothstep(w, w * .3, q); c *= 1. - .25 * vSk2.y; nn += (vec2(vn(u * 9.), vn(u * 9. + 4.)) - .5) * vSk2.y; gRough = mix(gRough, .9, vSk2.y); }
        gN = normalize(vN3 + tX * nn.x + tY * nn.y); diffuseColor.rgb = clamp(c, vec3(.004), vec3(.86)); gAir = texture(uLamps, airUv(vW + vN3 * .3)); gEnv = uEnvK * clamp(lum(gAir.rgb) * 2.2 + gAir.a * 1.1, .02, 1.3) * gAO;
      }`.replace(' void(q);', '').replace(' vec2 q = min(ed.xy, ed.zw);', ''))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gMetal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(gN, 0.)).xyz);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gEm;')
      .replace('#include <lights_fragment_maps>', `
      #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness ) * gEnv;
      #endif`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {
        vec3 P = vW + vN3 * .3, lit = gAir.rgb * uLampK; float l0 = lum(gAir.rgb);
        #ifdef LITE
          vec3 dir = vec3(0., 1., 0.); float sure = .4;
        #else
          vec3 g = vec3(lum(texture(uLamps, airUv(P + vec3(.7, 0., 0.))).rgb) - lum(texture(uLamps, airUv(P - vec3(.7, 0., 0.))).rgb), lum(texture(uLamps, airUv(P + vec3(0., .7, 0.))).rgb) - lum(texture(uLamps, airUv(P - vec3(0., .7, 0.))).rgb), lum(texture(uLamps, airUv(P + vec3(0., 0., .7))).rgb) - lum(texture(uLamps, airUv(P - vec3(0., 0., .7))).rgb));
          float gl = length(g); vec3 dir = normalize(g + vN3 * .02 + vec3(0., .01, 0.)); float sure = clamp(gl * 3. / (l0 + .02), 0., 1.);
          lit += texture(uLamps, airUv(P + vN3 * 1.5)).rgb * uLampK * .45;
        #endif
        float nl = dot(gN, dir); reflectedLight.directDiffuse += diffuseColor.rgb * (1. - gMetal) * lit * mix(.8, max(0., nl * .85 + .3), sure) * gAO;
        vec3 V = normalize(cameraPosition - vW), H = normalize(V + dir); float a2 = max(.0016, gRough * gRough * gRough * gRough), nh = max(0., dot(gN, H)), d = nh * nh * (a2 - 1.) + 1.; reflectedLight.directSpecular += lit * mix(vec3(.04), diffuseColor.rgb, gMetal) * min(a2 / (d * d), 14.) * max(0., nl) * sure * .6;
        reflectedLight.indirectDiffuse *= mix(.13, 1., gAir.a) * gAO;
      }`);
    sh.fragmentShader = sh.fragmentShader.replace('uniform float uTime;', 'uniform float uTime, uLampK;');
  };
  mat.customProgramCacheKey = () => 'shake-skin' + (lite ? 'l' : ''); return mat;
}

// Anything else that stands in the building (props, fittings, signs): its own picture, the building's light.
export function wearLight(mat, uni, box) {
  mat.defines = { ...(mat.defines || {}), NO_PROBE: 1 };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vN3;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.); vec3 m = objectNormal;
      #ifdef USE_INSTANCING
        q = instanceMatrix * q; m = mat3(instanceMatrix) * m;
      #endif
      vW = (modelMatrix * q).xyz; vN3 = normalize(mat3(modelMatrix) * m); }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${COMMON(box).replace('uniform float uTime;', 'uniform float uTime, uLampK;')}\nvarying vec3 vW, vN3;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec4 air = texture(uLamps, airUv(vW + normalize(vN3) * .25)); reflectedLight.indirectDiffuse *= mix(.13, 1., air.a); reflectedLight.directDiffuse += diffuseColor.rgb * air.rgb * uLampK * (.75 + .25 * normalize(vN3).y); }`);
  };
  mat.customProgramCacheKey = () => 'shake-light'; return mat;
}
