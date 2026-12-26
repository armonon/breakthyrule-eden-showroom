// BREAKLINE part: what a blast cut out of a map of boxes (breach.js), cut out of the picture too. The sim tells of every
// cut with the hook `breach` (a list of { whole, tag, mat, kind, hole, box }); here each hole is taken out of everything
// still that is drawn there, whatever the look (the Form GLB with its lightmap, the game's own merged dressing, the plain
// boxes), and the hole's own walls are drawn as broken masonry. Like the boxes, the picture stays cut round after round
// and is whole again when a new match starts (hook `match`).
//   The cut: every still, single (not instanced, not skinned) mesh under the map's root with no turn or shift of its own.
//   A triangle that reaches into the hole is clipped against the hole's six planes; what lies outside is kept, with every
//   attribute it has (normal, uv, the lightmap's uv1, colours, a material's own) worked out at the new corners. The first
//   cut of a mesh makes a copy of its geometry with room to grow; the map's own geometry is never changed, and is put
//   back by `match`. Where a hole reaches the face of the thing it is in, it is taken PROUD further out, so mouldings,
//   frames and signs standing on that face go with it. Things further out than that (an awning, a hanging sign's arm)
//   are cut where the hole ends and the rest stays: known, see AGENTS.md.
//   Instanced things (the roof crowd) are hidden when they stand in a hole. The splat look (?splat=1) is not cut.
// ctx.breach: holes(), stats(), last (ms of the last cut), tune (the rubble's look).
const SKIP = /moon|shafts|pools|bunting|wire|motes|steam|moths|around|tram|viaduct|breach|outside/;
const PROUD = .28, E = 1e-4;
// What the inside of a broken thing looks like: [red, green, blue, pattern]; pattern 0 brick and mortar, 1 split wood, 2 plain.
const INSIDE = { plaster: [.62, .33, .24, 0], shopfront: [.62, .33, .24, 0], stone: [.5, .48, .46, 0], cobble: [.5, .48, .46, 0], wood: [.5, .34, .2, 1], metal: [.2, .2, .22, 2], brass: [.3, .24, .15, 2], glass: [.14, .17, .18, 2], fabric: [.3, .27, .24, 2] };
const DUST = { plaster: 0xb8a898, shopfront: 0xb8a898, stone: 0x8f8a84, wood: 0x6b5238, metal: 0x4a4a4e };

export function install(ctx) {
  const { hooks } = ctx, THREE = ctx.THREE;
  let root = null, states = new Map(), skipped = new WeakSet(), hidden = [];
  const holes = [];           // every hole of this match as it is cut from the picture: [minX, minY, minZ, maxX, maxY, maxZ]
  const stats = { cuts: 0, last: 0, worst: 0, meshes: 0, clipped: 0, dropped: 0, copies: 0, copyMs: 0 };

  // ---------------------------------------------------------------- triangles less a box
  // A soup: plain arrays with room to grow. attrs: [{ name, size, array }], pos is the position's array, idx the index.
  // A triangle against the box's six planes in turn: what is outside a plane is a finished piece, what is inside goes on
  // to the next. A corner is x, y, z and its three weights in the triangle. Pieces land one after another in `pc`
  // (pn[i] corners each, np of them); nothing is allocated.
  const pa = new Float64Array(16 * 6), pb = new Float64Array(16 * 6), pc = new Float64Array(6 * 16 * 6), pn = new Int32Array(6); let np = 0;
  function clipTriangle(S, a, b, c, h) {
    const P = S.pos; let cur = pa, nxt = pb, n = 3, at = 0; np = 0;
    cur[0] = P[a * 3]; cur[1] = P[a * 3 + 1]; cur[2] = P[a * 3 + 2]; cur[3] = 1; cur[4] = 0; cur[5] = 0;
    cur[6] = P[b * 3]; cur[7] = P[b * 3 + 1]; cur[8] = P[b * 3 + 2]; cur[9] = 0; cur[10] = 1; cur[11] = 0;
    cur[12] = P[c * 3]; cur[13] = P[c * 3 + 1]; cur[14] = P[c * 3 + 2]; cur[15] = 0; cur[16] = 0; cur[17] = 1;
    for (let k = 0; k < 6 && n >= 3; k++) {
      const axis = k % 3, v = h[k], s = k < 3 ? 1 : -1; let ni = 0, nk = 0; const start = at;
      for (let i = 0; i < n; i++) {
        const p = i * 6, q = ((i + 1) % n) * 6, dp = s * (cur[p + axis] - v), dq = s * (cur[q + axis] - v), pin = dp > E;
        if (pin) { for (let j = 0; j < 6; j++) nxt[ni * 6 + j] = cur[p + j]; ni++; } else { for (let j = 0; j < 6; j++) pc[at + j] = cur[p + j]; at += 6; nk++; }
        if (pin !== (dq > E)) { const t = (dp - E) / (dp - dq); for (let j = 0; j < 6; j++) { const x = cur[p + j] + (cur[q + j] - cur[p + j]) * t; nxt[ni * 6 + j] = x; pc[at + j] = x; } ni++; at += 6; nk++; }
      }
      if (nk >= 3) pn[np++] = nk; else at = start;
      const sw = cur; cur = nxt; nxt = sw; n = ni;
    }
    return n >= 3;   // something of it was inside
  }
  const area2 = (o, p, q, r) => { const ux = o[q] - o[p], uy = o[q + 1] - o[p + 1], uz = o[q + 2] - o[p + 2], vx = o[r] - o[p], vy = o[r + 1] - o[p + 1], vz = o[r + 2] - o[p + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; return x * x + y * y + z * z; };
  function grow(S, needV, needI) {
    if (S.nv + needV <= S.capV && S.ni + needI <= S.capI) return;
    S.capV = Math.ceil((S.nv + needV) * 1.5) + 256; S.capI = Math.ceil((S.ni + needI) * 1.5) + 768;
    for (const A of S.attrs) { const n = new Float32Array(S.capV * A.size); n.set(A.array.subarray(0, S.nv * A.size)); A.array = n; if (A.name === 'position') S.pos = n; }
    const n = new Uint32Array(S.capI); n.set(S.idx.subarray(0, S.ni)); S.idx = n;
    S.fresh = true;   // the arrays are new: the geometry is made again
  }
  function addVertex(S, a, b, c, o) {
    const v = S.nv++, w0 = pc[o + 3], w1 = pc[o + 4], w2 = pc[o + 5], A = S.attrs;
    for (let n = 0; n < A.length; n++) { const s = A[n].size, arr = A[n].array; for (let k = 0; k < s; k++) arr[v * s + k] = w0 * arr[a * s + k] + w1 * arr[b * s + k] + w2 * arr[c * s + k]; }
    S.pos[v * 3] = pc[o]; S.pos[v * 3 + 1] = pc[o + 1]; S.pos[v * 3 + 2] = pc[o + 2];
    return v;
  }
  // Takes box h out of soup S. `ready` is called before the first change (a mesh makes its working copy then).
  function cutSoup(S, h, ready) {
    const h0 = h[0], h1 = h[1], h2 = h[2], h3 = h[3], h4 = h[4], h5 = h[5], nt = S.ni / 3;
    let changed = false, P = S.pos, I = S.idx;
    for (let t = 0; t < nt; t++) {
      const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2]; if (a === b) continue;
      const ax = P[a * 3], bx = P[b * 3], cx = P[c * 3]; let lo = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx), hi = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx); if (hi <= h0 + E || lo >= h3 - E) continue; let inside = lo >= h0 && hi <= h3;
      const ay = P[a * 3 + 1], by = P[b * 3 + 1], cy = P[c * 3 + 1]; lo = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy); hi = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy); if (hi <= h1 + E || lo >= h4 - E) continue; inside = inside && lo >= h1 && hi <= h4;
      const az = P[a * 3 + 2], bz = P[b * 3 + 2], cz = P[c * 3 + 2]; lo = az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz); hi = az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz); if (hi <= h2 + E || lo >= h5 - E) continue; inside = inside && lo >= h2 && hi <= h5;
      if (!inside && !clipTriangle(S, a, b, c, h)) continue;
      if (!changed) { changed = true; ready?.(S); P = S.pos; I = S.idx; }
      if (inside) { I[t * 3] = I[t * 3 + 1] = I[t * 3 + 2] = 0; stats.dropped++; continue; }
      let nv = 0, ntri = 0; for (let i = 0; i < np; i++) { nv += pn[i]; ntri += pn[i] - 2; }
      grow(S, nv, ntri * 3); P = S.pos; I = S.idx;
      I[t * 3] = I[t * 3 + 1] = I[t * 3 + 2] = 0; stats.clipped++;
      for (let k = 0, o = 0; k < np; o += pn[k++] * 6) {
        const v0 = S.nv, m = pn[k]; for (let i = 0; i < m; i++) addVertex(S, a, b, c, o + i * 6);
        for (let i = 1; i < m - 1; i++) if (area2(pc, o, o + i * 6, o + i * 6 + 6) > 1e-10) { I[S.ni++] = v0; I[S.ni++] = v0 + i; I[S.ni++] = v0 + i + 1; }
      }
    }
    return changed;
  }

  // ---------------------------------------------------------------- a mesh and its working copy
  const plain = a => a && a.array instanceof Float32Array && !a.isInterleavedBufferAttribute && !a.normalized;
  // An attribute as plain floats with room for `cap` vertices, however the file packed it (interleaved, small integers).
  function floats(a, cap) {
    const s = a.itemSize, out = new Float32Array(cap * s), n = a.count;
    if (plain(a)) out.set(a.array.subarray(0, n * s));
    else if (!a.isInterleavedBufferAttribute && !a.normalized) out.set(a.array.subarray(0, n * s));
    else for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) out[i * s + k] = a.getComponent(i, k);
    return out;
  }
  // Always 32-bit and always there, so the scan below is one kind of loop for every mesh.
  const index32 = (g, n) => { const out = new Uint32Array(n); if (g.index) out.set(g.index.array.subarray(0, n)); else for (let i = 0; i < n; i++) out[i] = i; return out; };
  function stateOf(mesh) {
    let S = states.get(mesh); if (S) return S;
    const g = mesh.geometry, p = g.attributes.position;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox, n = g.index ? g.index.count : p.count;
    // Until the first change the scan reads the map's own arrays (a copy only where they are packed some other way).
    S = { mesh, orig: g, work: null, bb: [bb.min.x, bb.min.y, bb.min.z, bb.max.x, bb.max.y, bb.max.z], done: 0, attrs: null, pos: plain(p) ? p.array : floats(p, p.count), idx: index32(g, n), nv: p.count, ni: n - n % 3, capV: p.count, capI: n, fresh: false };
    states.set(mesh, S); return S;
  }
  function ready(S) {
    if (S.attrs) return;
    const t0 = performance.now(), g = S.orig; S.capV = Math.ceil(S.nv * 1.2) + 256; S.capI = Math.ceil(S.ni * 1.2) + 768;
    S.attrs = Object.keys(g.attributes).map(name => ({ name, size: g.attributes[name].itemSize, array: floats(g.attributes[name], S.capV) }));
    S.pos = S.attrs.find(A => A.name === 'position').array;
    const idx = new Uint32Array(S.capI); idx.set(S.idx.subarray(0, S.ni)); S.idx = idx;
    S.fresh = true; stats.copies++; stats.copyMs += performance.now() - t0;
  }
  function upload(S, from) {
    if (S.fresh || !S.work) {
      const g = new THREE.BufferGeometry(), o = S.orig;
      for (const A of S.attrs) { const at = new THREE.BufferAttribute(A.array, A.size); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(A.name, at); }
      const ix = new THREE.BufferAttribute(S.idx, 1); ix.setUsage(THREE.DynamicDrawUsage); g.setIndex(ix);
      g.boundingBox = o.boundingBox?.clone() || null; g.boundingSphere = o.boundingSphere?.clone() || null; g.userData = o.userData; g.name = (o.name || '') + ' breach';
      if (S.work) S.work.dispose(); S.work = g; S.mesh.geometry = g; S.fresh = false;
    } else {
      const g = S.work;
      for (const A of S.attrs) { const at = g.attributes[A.name]; if (S.nv > from) { at.addUpdateRange(from * A.size, (S.nv - from) * A.size); at.needsUpdate = true; } }
      g.index.needsUpdate = true;
    }
    S.work.setDrawRange(0, S.ni);
  }
  const still = m => { const e = m.matrixWorld.elements; return Math.abs(e[0] - 1) < 1e-5 && Math.abs(e[5] - 1) < 1e-5 && Math.abs(e[10] - 1) < 1e-5 && Math.abs(e[12]) + Math.abs(e[13]) + Math.abs(e[14]) < 1e-5 && Math.abs(e[1]) + Math.abs(e[2]) + Math.abs(e[4]) + Math.abs(e[6]) + Math.abs(e[8]) + Math.abs(e[9]) < 1e-5; };
  function wanted(o) {
    if (skipped.has(o)) return false;
    let ok = o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && !!o.geometry?.attributes?.position && !o.geometry.morphAttributes?.position && still(o);
    for (let p = o; ok && p && p !== root; p = p.parent) if (SKIP.test(p.name || '')) ok = false;
    if (!ok) skipped.add(o);
    return ok;
  }
  // Brings one mesh up to date with every hole so far.
  function bring(S) {
    let from = S.nv, changed = false;
    for (; S.done < holes.length; S.done++) {
      const h = holes[S.done], b = S.bb; if (h[3] <= b[0] || h[0] >= b[3] || h[4] <= b[1] || h[1] >= b[4] || h[5] <= b[2] || h[2] >= b[5]) continue;
      if (cutSoup(S, h, ready)) changed = true;
    }
    if (changed) { upload(S, from); stats.meshes++; }
  }

  // ---------------------------------------------------------------- the inside of a hole
  // One mesh for all of them. Lit like any other lit thing here (the street's probes through atmos.js); what it is
  // made of is drawn in the shader from where it is in the world.
  const tune = { value: new THREE.Vector4(1.5, 1, 1, 0) };   // brightness, pattern strength, grime, unused
  const rubbleMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide });
  rubbleMat.onBeforeCompile = sh => {
    sh.uniforms.uBreach = tune;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aKind;\nvarying vec3 vBreachAt;\nvarying float vBreachKind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBreachAt = (modelMatrix * vec4(transformed, 1.)).xyz; vBreachKind = aKind;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec4 uBreach; varying vec3 vBreachAt; varying float vBreachKind;
      float brHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float brNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(brHash(i), brHash(i + vec2(1., 0.)), f.x), mix(brHash(i + vec2(0., 1.)), brHash(i + vec2(1., 1.)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        vec3 bn = abs(normalize(cross(dFdx(vBreachAt), dFdy(vBreachAt))));
        // Along the face and up it; on a flat face (a floor or ceiling of the hole) the two level ways.
        vec2 q = bn.y > .6 ? vBreachAt.xz : vec2(bn.x > bn.z ? vBreachAt.z : vBreachAt.x, vBreachAt.y);
        float big = brNoise(q * 1.7), fine = brNoise(q * 23.), shade = 1.;
        vec3 base = diffuseColor.rgb;
        if (vBreachKind < .5) {
          // Courses of brick, every other one shifted, some bricks knocked out; rubble (no courses) on the flat.
          vec2 b = q / vec2(.23, .078); b.x += step(1., mod(floor(b.y), 2.)) * .5;
          vec2 cell = floor(b), f = fract(b);
          float tone = brHash(cell), gone = step(.86, brHash(cell + 7.3)), mortar = 1. - smoothstep(.0, .09, min(f.y, 1. - f.y)) * smoothstep(.0, .035, min(f.x, 1. - f.x));
          if (bn.y > .6) { mortar = smoothstep(.45, .7, brNoise(q * 6.)); tone = brNoise(q * 9.); gone = 0.; }
          base = mix(base * (.62 + tone * .7), vec3(.34, .32, .29) * (.7 + fine * .4), mortar * uBreach.y);
          base = mix(base, vec3(.05, .045, .04), gone * (1. - mortar) * .8);
        } else if (vBreachKind < 1.5) {
          // Split timber: long grain, pale where it tore.
          float g = brNoise(vec2(q.x * 3., q.y * 46.) + big * 3.);
          base = mix(base * (.55 + g * .8), vec3(.62, .5, .36), smoothstep(.72, .95, brNoise(vec2(q.x * 1.3, q.y * 19.))) * .5 * uBreach.y);
        } else base *= .7 + fine * .5;
        // Soot and dust from the blast, heavier in patches.
        shade *= mix(1., .45 + big * .5, uBreach.z) * (.8 + fine * .3);
        diffuseColor.rgb = base * shade * uBreach.x;
      }`);
  };
  rubbleMat.customProgramCacheKey = () => 'breach-rubble';
  const rubble = { attrs: [{ name: 'position', size: 3, array: new Float32Array(0) }, { name: 'normal', size: 3, array: new Float32Array(0) }, { name: 'color', size: 3, array: new Float32Array(0) }, { name: 'aKind', size: 1, array: new Float32Array(0) }], pos: null, idx: new Uint32Array(0), nv: 0, ni: 0, capV: 0, capI: 0, fresh: true, work: null, mesh: null };
  rubble.mesh = new THREE.Mesh(new THREE.BufferGeometry(), rubbleMat); rubble.mesh.name = 'breach rubble'; rubble.mesh.frustumCulled = false; rubble.mesh.receiveShadow = true; rubble.mesh.matrixAutoUpdate = false;
  function resetRubble() {
    rubble.nv = rubble.ni = 0; grow(rubble, 3, 3);
    // One parked triangle, far under the floor: the material is compiled with everything else before play.
    for (const A of rubble.attrs) A.array.fill(0, 0, 3 * A.size); rubble.pos.set([0, -500, 0, .1, -500, 0, 0, -500, .1]); rubble.idx.set([0, 1, 2]); rubble.nv = 3; rubble.ni = 3;
    uploadRubble();
  }
  function uploadRubble() {
    if (rubble.fresh || !rubble.work) {
      const g = new THREE.BufferGeometry();
      for (const A of rubble.attrs) { const at = new THREE.BufferAttribute(A.array, A.size); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute(A.name, at); }
      g.setIndex(new THREE.BufferAttribute(rubble.idx, 1));
      rubble.work?.dispose(); rubble.work = g; rubble.mesh.geometry = g; rubble.fresh = false;
    } else { for (const A of rubble.attrs) rubble.work.attributes[A.name].needsUpdate = true; rubble.work.index.needsUpdate = true; }
    rubble.work.setDrawRange(0, rubble.ni);
  }
  // The faces of hole h that are inside the thing it was cut from (o: that thing's bounds when the map was built),
  // each looking into the hole, less whatever earlier holes already opened.
  const tmp = { attrs: rubble.attrs.map(A => ({ ...A, array: new Float32Array(0) })), pos: null, idx: new Uint32Array(0), nv: 0, ni: 0, capV: 0, capI: 0, fresh: false };
  function insideOf(h, o, mat, before) {
    const look = INSIDE[mat] || INSIDE.plaster;
    tmp.nv = tmp.ni = 0;
    for (let k = 0; k < 6; k++) {
      const axis = k % 3, low = k < 3; if (low ? h[k] <= o[k] + 1e-3 : h[k] >= o[k] - 1e-3) continue;
      const u = (axis + 1) % 3, w = (axis + 2) % 3, n = [0, 0, 0]; n[axis] = low ? 1 : -1;
      grow(tmp, 4, 6); tmp.pos = tmp.attrs[0].array;
      const v0 = tmp.nv, corners = low ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]];
      for (const [a, b] of corners) {
        const p = [0, 0, 0]; p[axis] = h[k]; p[u] = h[a ? u + 3 : u]; p[w] = h[b ? w + 3 : w];
        const v = tmp.nv++; tmp.attrs[0].array.set(p, v * 3); tmp.attrs[1].array.set(n, v * 3); tmp.attrs[2].array.set(look.slice(0, 3), v * 3); tmp.attrs[3].array[v] = look[3];
      }
      tmp.idx.set([v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3], tmp.ni); tmp.ni += 6;
    }
    if (!tmp.ni) return;
    tmp.pos = tmp.attrs[0].array;
    for (let i = 0; i < before; i++) { const p = holes[i]; if (p[3] <= h[0] || p[0] >= h[3] || p[4] <= h[1] || p[1] >= h[4] || p[5] <= h[2] || p[2] >= h[5]) continue; cutSoup(tmp, p, null); tmp.pos = tmp.attrs[0].array; }
    let live = 0; for (let t = 0; t < tmp.ni; t += 3) if (tmp.idx[t] !== tmp.idx[t + 1]) live++;
    grow(rubble, tmp.nv, live * 3);
    const base = rubble.nv;
    for (let a = 0; a < 4; a++) rubble.attrs[a].array.set(tmp.attrs[a].array.subarray(0, tmp.nv * tmp.attrs[a].size), base * tmp.attrs[a].size);
    rubble.pos = rubble.attrs[0].array; rubble.nv += tmp.nv;
    for (let t = 0; t < tmp.ni; t += 3) if (tmp.idx[t] !== tmp.idx[t + 1]) { rubble.idx[rubble.ni++] = tmp.idx[t] + base; rubble.idx[rubble.ni++] = tmp.idx[t + 1] + base; rubble.idx[rubble.ni++] = tmp.idx[t + 2] + base; }
  }

  // ---------------------------------------------------------------- a blast's cuts
  // What the thing was when the map was built: the box of L.breach.first that holds this one.
  function builtAs(L, box) {
    for (const [, o] of L.breach?.first || []) if (box[0] >= o[0] - .006 && box[1] >= o[1] - .006 && box[2] >= o[2] - .006 && box[3] <= o[3] + .006 && box[4] <= o[4] + .006 && box[5] <= o[5] + .006) return o;
    return box;
  }
  function hideInstances(h) {
    root.traverse(o => {
      if (!o.isInstancedMesh || SKIP.test(o.parent?.name || '') || !still(o)) return;
      const m = o.instanceMatrix.array; let any = false;
      for (let i = 0; i < o.count; i++) {
        const x = m[i * 16 + 12], y = m[i * 16 + 13], z = m[i * 16 + 14];
        if (x <= h[0] || x >= h[3] || z <= h[2] || z >= h[5] || y < h[1] - .05 || y > h[4] + .3 || (m[i * 16] === 0 && m[i * 16 + 5] === 0)) continue;
        hidden.push([o, i, m.slice(i * 16, i * 16 + 16)]); for (let k = 0; k < 12; k++) m[i * 16 + k] = 0; any = true;
      }
      if (any) o.instanceMatrix.needsUpdate = true;
    });
  }
  function onBreach(list, x, y, z, kind) {
    const L = ctx.L, arena = ctx.arena; if (!L?.breakable || !arena?.root || !list?.length) return;
    const t0 = performance.now();
    if (root !== arena.root) { forget(); root = arena.root; }
    if (!rubble.mesh.parent) ctx.scene.add(rubble.mesh);
    for (const e of list) {
      const h = e.hole.slice(), o = builtAs(L, e.box), first = !e.whole || o.some((v, k) => Math.abs(v - e.box[k]) > .006);   // first: a hole in, or a leftover of, something bigger
      // Out past the faces of the thing where the hole reaches them, for what stands proud of it; a loose thing's
      // model is a little bigger than its box all round. Never into the ground.
      // What stood on a loose thing goes with it: up to a metre, or to whatever is next above.
      let up = 1; if (e.whole && !first) for (const b of L.boxes) if (b.maxX > h[0] && b.minX < h[3] && b.maxZ > h[2] && b.minZ < h[5] && (b.minY || 0) >= h[4] - .01) up = Math.min(up, (b.minY || 0) - h[4] - .03);
      for (let k = 0; k < 6; k++) { const out = k < 3 ? h[k] <= o[k] + 1e-3 : h[k] >= o[k] - 1e-3; if (out) h[k] += (k < 3 ? -1 : 1) * (e.whole && !first ? (k === 4 ? Math.max(0, up) : k === 1 ? -.02 : .16) : PROUD); }
      h[1] = Math.max(h[1], .02);
      if (h[4] - h[1] < .03) continue;
      // The inside walls: older ones that this hole opens go, then this hole's own.
      cutSoup(rubble, h, null);
      insideOf(e.hole, o, e.mat, holes.length);
      holes.push(h);
      hideInstances(h);
      ctx.impacts?.wipe?.(h);
      if (kind && ctx.fx && !ctx.rehearsing) {
        const cx = (h[0] + h[3]) / 2, cy = (h[1] + h[4]) / 2, cz = (h[2] + h[5]) / 2, dx = cx - x, dz = cz - z, d = Math.hypot(dx, dz) || 1, hex = DUST[e.mat] || DUST.plaster;
        // Chunks thrown back towards the blast and up, and the dust that hangs after.
        ctx.fx.shards(cx, cy, cz, -dx / d * .6, .5, -dz / d * .6, e.whole ? 8 : 14, hex, 4.5, .55);
        ctx.fx.dust(cx, cy - .2, cz, e.whole ? 3 : 6, hex, 1.1, .4); ctx.fx.dust(cx, h[1] + .05, cz, 3, hex, .9, .35);
      }
    }
    uploadRubble();
    root.traverse(o => { if (wanted(o)) bring(stateOf(o)); });
    stats.cuts++; stats.last = performance.now() - t0; if (stats.last > stats.worst) stats.worst = stats.last;
  }
  // The map as it was built.
  function forget() { states = new Map(); skipped = new WeakSet(); hidden = []; holes.length = 0; resetRubble(); }
  function restore() {
    for (const S of states.values()) if (S.work) { if (S.mesh.geometry === S.work) S.mesh.geometry = S.orig; S.work.dispose(); }
    for (const [o, i, m] of hidden) { o.instanceMatrix.array.set(m, i * 16); o.instanceMatrix.needsUpdate = true; }
    forget();
  }
  // Before play: every mesh's bounds are worked out (0.3 million triangles: not for the frame of the first blast), and
  // the cutting code is run once on a throwaway triangle so it is compiled.
  function prime() {
    const arena = ctx.arena; if (!ctx.L?.breakable || !arena?.root) return;
    if (root !== arena.root) { forget(); root = arena.root; }
    root.traverse(o => { if (wanted(o)) bring(stateOf(o)); });
    const S = { attrs: [{ name: 'position', size: 3, array: new Float32Array(0) }, { name: 'uv', size: 2, array: new Float32Array(0) }], pos: null, idx: new Uint32Array(0), nv: 0, ni: 0, capV: 0, capI: 0 };
    const kept = { ...stats };
    for (let run = 0; run < 6; run++) {
      S.nv = S.ni = 0; grow(S, 6000, 6000);
      for (let i = 0; i < 6000; i++) { S.pos[i * 3] = ((i * 7919) % 1000) / 100 - 5; S.pos[i * 3 + 1] = ((i * 104729) % 1000) / 250; S.pos[i * 3 + 2] = ((i * 1299709) % 1000) / 100 - 5; S.idx[i] = i; }
      S.nv = S.ni = 6000;
      for (let k = 0; k < 4; k++) cutSoup(S, [-3 + k * 2, .5, -2, -1.5 + k * 2, 3, 1], null);
    }
    Object.assign(stats, kept);
  }
  resetRubble();
  hooks.on('breach', onBreach);
  hooks.on('match', () => { if (root && root !== ctx.arena?.root) forget(); else restore(); root = ctx.arena?.root || null; prime(); });
  // A mesh that arrives late (the Form look, a model still loading when the first blast went off) is brought up to date.
  hooks.on('round', prime);
  hooks.on('prewarm', () => { if (!rubble.mesh.parent) ctx.scene.add(rubble.mesh); prime(); });
  ctx.breach = { holes: () => holes.map(h => h.slice()), stats: () => ({ ...stats, holes: holes.length, meshes: [...states.values()].filter(S => S.work).length, rubble: rubble.ni / 3 - 1, hidden: hidden.length }), tune: (o = {}) => { tune.value.set(o.light ?? tune.value.x, o.pattern ?? tune.value.y, o.grime ?? tune.value.z, 0); return tune.value.toArray(); }, restore, mesh: rubble.mesh };
}
