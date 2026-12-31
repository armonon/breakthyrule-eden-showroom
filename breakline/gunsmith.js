// BREAKLINE part: the twelve guns, modelled in code. Original designs by one imagined maker: charcoal steel, bone-pale
// furniture (walnut on the three old-fashioned ones), one slim lit strip, a small part in the owner's team colour.
// Nothing here is taken from a real firearm or another game; each is drawn round the points the hands and the
// animation already use (where the firing hand sits, the muzzle, the sight line, the magazine).
//
// The kit: a side profile pushed out to a width with bevelled edges (`ext`), a profile turned round the barrel's line
// (`tube`: barrels with real bores, scopes, drums), boxes, slotted rails, screws, sights. Every piece carries, per
// vertex, its colour, its finish (blued steel, parkerised steel, polymer, wood, lit, brass, matt black, glass) and
// how much its edges are worn; viewguns.js's one gun material turns those into the surface. lod 1 builds the same gun
// with no bevels, fewer sides and none of the small parts, for the world (under 3k triangles).
//
// Weapon space: -z forward, +y up, the origin at the firing hand. build() returns the lists the first-person rig
// animates: body, mov (slide, bolt, pump or handle), mag, cyl (revolver), lev (lever), brk (the barrels that break open).
const PI = Math.PI;
// tone: [colour, finish]. Finishes: 0 blued steel, 1 parkerised, 2 polymer, 3 wood, 4 lit, 5 brass, 6 matt black, 7 glass
export const TONES = { steel: [0x3c3f48, 0], bright: [0xa9acb3, 0], park: [0x36383d, 1], poly: [0x858177, 2], dark: [0x1d1e23, 2], wood: [0x4f2f1c, 3], glow: [0xfff1d6, 4], brass: [0xb9934a, 5], black: [0x030304, 6], lens: [0x081018, 7], red: [0x8c2f22, 2] };

export function createGunsmith(T, U) {
  const col = new T.Color();
  // Which way a turned profile must run for its faces to look outwards.
  const upOut = (() => { const g = new T.LatheGeometry([new T.Vector2(1, 0), new T.Vector2(1, 1)], 4), p = g.attributes.position, i = g.index.array;
    const a = new T.Vector3().fromBufferAttribute(p, i[0]), b = new T.Vector3().fromBufferAttribute(p, i[1]), c = new T.Vector3().fromBufferAttribute(p, i[2]);
    const n = b.clone().sub(a).cross(c.clone().sub(a)), mid = a.add(b).add(c); mid.y = 0; g.dispose(); return n.dot(mid) > 0; })();

  function build(kind, H, V, team, lod = 0) {
    const parts = { body: [], mov: [], mag: [], cyl: [], lev: [], brk: [] }; let cur = parts.body;
    const into = name => { cur = parts[name]; };
    const teamHex = typeof team === 'number' ? team : TONES.poly[0];

    // ------------------------------------------------------------ the kit
    function done(g, tone, o = {}) {
      if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n; }
      if (g.attributes.uv) g.deleteAttribute('uv');
      const p = g.attributes.position, nrm = g.attributes.normal, n = p.count;
      const [hex, fin] = tone === 'team' ? (team === 'live' ? [0xffffff, 8] : [teamHex, 2]) : TONES[tone];
      let wear = g.attributes.wear?.array;
      if (!wear) {   // narrow strips (bevels, chamfers) are the edges that wear
        wear = new Float32Array(n);
        if (!lod && o.wear !== 0) for (let t = 0; t < n; t += 3) {
          if (o.wear === 1) { wear[t] = wear[t + 1] = wear[t + 2] = 1; continue; }
          if (Math.abs(nrm.getX(t)) > .97 && Math.abs(nrm.getX(t + 1)) > .97) continue;   // the flat sides
          const ax = p.getX(t), ay = p.getY(t), az = p.getZ(t), bx = p.getX(t + 1) - ax, by = p.getY(t + 1) - ay, bz = p.getZ(t + 1) - az, cx = p.getX(t + 2) - ax, cy = p.getY(t + 2) - ay, cz = p.getZ(t + 2) - az;
          const area = Math.hypot(by * cz - bz * cy, bz * cx - bx * cz, bx * cy - by * cx), long = Math.max(Math.hypot(bx, by, bz), Math.hypot(cx, cy, cz), Math.hypot(cx - bx, cy - by, cz - bz)), h = area / (long || 1);
          if (h < .0034 && long > h * 2) wear[t] = wear[t + 1] = wear[t + 2] = 1;
        }
      }
      col.setHex(hex); const c = new Float32Array(n * 3), f = new Float32Array(n).fill(fin), glow = new Float32Array(n).fill(fin === 4 ? 1 : 0);
      for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
      g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('fin', new T.BufferAttribute(f, 1)); g.setAttribute('wear', new T.BufferAttribute(wear, 1)); g.setAttribute('glow', new T.BufferAttribute(glow, 1));
      if (o.rot) { g.rotateX(o.rot[0]); g.rotateY(o.rot[1]); g.rotateZ(o.rot[2]); }
      if (o.at) g.translate(o.at[0], o.at[1], o.at[2]);
      // In the hand a long stock would fill the corner of the picture: behind the grip it is drawn shorter (the world copy is full length).
      if (!lod && !V.pistol) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getZ(i); if (z > .15) a.setZ(i, .15 + (z - .15) * .68); } }
      (o.into ? parts[o.into] : cur).push(g); return g;
    }
    // Cut every corner of a profile by c (a chamfer), so no edge is knife-sharp.
    function cham(pts, c) {
      if (!c || lod) return pts; const out = [], n = pts.length;
      for (let i = 0; i < n; i++) { const P = pts[(i + n - 1) % n], Vv = pts[i], N = pts[(i + 1) % n];
        const a = Math.hypot(P[0] - Vv[0], P[1] - Vv[1]), b = Math.hypot(N[0] - Vv[0], N[1] - Vv[1]), ca = Math.min(c, a * .4), cb = Math.min(c, b * .4);
        if (a < 1e-6 || b < 1e-6) { out.push(Vv); continue; }
        out.push([Vv[0] + (P[0] - Vv[0]) / a * ca, Vv[1] + (P[1] - Vv[1]) / a * ca], [Vv[0] + (N[0] - Vv[0]) / b * cb, Vv[1] + (N[1] - Vv[1]) / b * cb]); }
      return out;
    }
    // A side profile [[z, y], ...] pushed out to half-width w about x = o.x. o.c: corner chamfer; o.bevel: edge bevel;
    // o.holes: profiles cut through it.
    function ext(pts, w, tone, o = {}) {
      const b = lod ? 0 : Math.min(o.bevel ?? .0012, w * .45), sh = new T.Shape(cham(pts, o.c ?? .0016).map(q => new T.Vector2(-q[0], q[1])));
      for (const h of o.holes || []) sh.holes.push(new T.Path(cham(h, o.c ?? .0012).map(q => new T.Vector2(-q[0], q[1]))));
      const g = new T.ExtrudeGeometry(sh, { depth: 2 * w - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, steps: 1, curveSegments: 4 });
      g.translate(0, 0, -(w - b)); g.rotateY(PI / 2); if (o.x) g.translate(o.x, 0, 0);
      return done(g, tone, o);
    }
    const rect = (z0, y0, z1, y1) => [[z0, y0], [z1, y0], [z1, y1], [z0, y1]];
    const box = (w, h, d, at, tone, o = {}) => ext(rect(-d / 2, -h / 2, d / 2, h / 2), w / 2, tone, { c: 0, bevel: .0008, ...o, at });
    // A profile [[z, r], ...] turned round a line along z through (o.at). Every point is a hard edge: cylinders and
    // cones, as a lathe cuts them. o.seg sides (8 makes an octagon); o.rot turns it (e.g. [0, PI/2, 0] lays it along x).
    function tube(prof, tone, o = {}) {
      let P = prof.map(q => [Math.max(q[1], 1e-5), q[0]]);   // [radius, along]
      // Which way round the profile runs decides which side its faces look: material inside the outline (o.inside: a bore).
      { const n = P.length, loop = [...P, [0, P[n - 1][1]], [0, P[0][1]]]; let area = 0;
        for (let i = 0; i < loop.length; i++) { const a = loop[i], b = loop[(i + 1) % loop.length]; area += a[0] * b[1] - b[0] * a[1]; }
        if ((area > 0) !== (upOut !== !!o.inside)) P = P.slice().reverse(); }
      const n = P.length, pts = [], wr = [];
      for (let i = 0; i < n; i++) { pts.push(new T.Vector2(P[i][0], P[i][1])); if (i > 0 && i < n - 1) pts.push(new T.Vector2(P[i][0], P[i][1])); }
      for (let i = 0; i < pts.length; i++) wr.push(0);
      if (!lod && o.wear !== 0) for (let k = 0; k < n - 1; k++) { const len = Math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]); if (o.wear === 1 || (len < .0045 && len > 1e-5 && P[k][0] > .002)) wr[k ? 2 * k : 0] = wr[2 * k + 1] = 1; }
      const seg = o.seg ?? 18, sides = lod ? Math.min(seg, Math.max(6, Math.round(seg * .45))) : seg;
      const g = new T.LatheGeometry(pts, sides), w = new Float32Array(g.attributes.position.count);
      for (let i = 0; i <= sides; i++) for (let j = 0; j < pts.length; j++) w[i * pts.length + j] = wr[j];
      g.setAttribute('wear', new T.BufferAttribute(w, 1)); g.deleteAttribute('uv');
      if (o.flat) { const f = g.toNonIndexed(); f.computeVertexNormals(); g.dispose(); f.rotateX(PI / 2); return done(f, tone, o); }
      g.rotateX(PI / 2); return done(g, tone, o);
    }
    // A plain round bar from z0 to z1 with chamfered ends.
    const bar = (r, z0, z1, at, tone, o = {}) => { const c = Math.min(r * .3, .0015), a = Math.max(z0, z1), b = Math.min(z0, z1); return tube([[a, 0], [a, r - c], [a - c, r], [b + c, r], [b, r - c], [b, 0]], tone, { ...o, at }); };
    // A barrel's end: steel lip and a black bore that really goes in. z is the muzzle face (the bore runs back to +z).
    function crown(z, at, r, bore, tone = 'steel', len = .03, o = {}) {
      tube([[z + len, 0], [z + len, r], [z + .002, r], [z, r - .002], [z, bore + .0008], [z + .0015, bore]], tone, { ...o, at });
      tube([[z + .0015, bore], [z + .03, bore * .9], [z + .03, 0]], 'black', { ...o, at, wear: 0, inside: true });
    }
    // Small parts the world copy does without.
    const fine = fn => { if (!lod) fn(); };
    // A screw head seen from the side (axis x) at [x, y, z]; s = +1 on the right side, -1 on the left.
    const screw = (x, y, z, r = .0028) => fine(() => { const s = Math.sign(x) || 1;
      tube([[0, 0], [0, r], [-.0008 * 1, r], [-.0012, r * .8], [-.0012, 0]], 'bright', { at: [x, y, z], rot: [0, -s * PI / 2, 0], seg: 10, wear: 0 });
      box(.0006, r * 1.5, .0007, [x + s * .0012, y, z], 'black', { bevel: 0, wear: 0, rot: [((x * 977 + y * 613 + z * 389) % 1) * 3, 0, 0] }); });
    const pin = (x, y, z, r = .002) => fine(() => { for (const s of x ? [Math.sign(x)] : [-1, 1]) tube([[0, 0], [0, r], [-.0006, r * .7], [-.0006, 0]], 'bright', { at: [s * Math.abs(x || .001), y, z], rot: [0, -s * PI / 2, 0], seg: 8, wear: 0 }); });
    // A slotted rail on top: z0 (rear) to z1 (front), its top at y.
    function rail(z0, z1, y, w = .0105, tone = 'park') {
      ext(rect(z1, y - .006, z0, y - .003), w * .72, tone, { c: 0 });
      if (lod) { ext(rect(z1, y - .003, z0, y), w, tone, { c: 0 }); return; }
      const n = Math.max(1, Math.floor((z0 - z1) / .0105));
      for (let i = 0; i < n; i++) { const z = z0 - (i + .5) * (z0 - z1) / n; ext(rect(z - .0032, y - .003, z + .0032, y), w, tone, { c: .0006, bevel: .0008 }); }
    }
    // The lit strip, both sides.
    const strip = (x, y, z0, z1, h = .0042, part) => { for (const s of [-1, 1]) box(.0014, h, Math.abs(z1 - z0), [s * x, y, (z0 + z1) / 2], 'glow', { bevel: 0, into: part }); };
    const tab = (x, y, z, d = .03, h = .016, part) => { for (const s of [-1, 1]) box(.003, h, d, [s * x, y, z], 'team', { into: part }); };
    // Sights. The line of sight is y = V.sight: the front post's tip and the rear notch's or ring's middle sit on it.
    const S = V.sight;
    function post(z, base, part, guard = true) {
      ext([[z + .006, base], [z - .004, base], [z - .002, S - .001], [z + .002, S], [z + .003, S - .004]], .0013, 'steel', { c: 0, bevel: .0004, into: part });
      fine(() => box(.0016, .0016, .0006, [0, S - .0016, z + .0026], 'glow', { bevel: 0, into: part }));
      if (guard) fine(() => { for (const s of [-1, 1]) ext([[z + .006, base], [z - .005, base], [z - .003, S + .004], [z + .003, S + .004]], .0011, 'steel', { c: .001, bevel: .0004, x: s * .0075, into: part }); });
    }
    function notch(z, base, part, gap = .0036, wide = .0105) {
      for (const s of [-1, 1]) ext([[z - .005, base], [z + .005, base], [z + .005, S + .002], [z - .003, S + .002]], (wide - gap) / 4, 'steel', { c: .0008, bevel: .0005, x: s * (gap / 2 + (wide - gap) / 4), into: part });
      ext(rect(z - .005, base, z + .005, S - .0045), wide / 2, 'steel', { c: .0008, bevel: .0005, into: part });
      fine(() => { for (const s of [-1, 1]) box(.0012, .0012, .0005, [s * (gap / 2 + .0018), S - .0012, z + .0052], 'glow', { bevel: 0, into: part }); });
    }
    function ghost(z, base, r = .0062, part) {
      tube([[.0035, r + .0026], [-.0035, r + .0026], [-.0035, r], [.0035, r], [.0035, r + .0026]], 'steel', { at: [0, S, z], seg: 16, into: part });
      ext(rect(z - .0035, base, z + .0035, S - r - .0015), .004, 'steel', { c: .0008, into: part });
    }
    // An open reflex sight: a base, a hooded window and a lit dot on the line of sight.
    function reflex(z, base, w = .016, part) {
      const top = S + w * .62, bot = S - w * .5;
      ext(rect(z - .022, base, z + .02, bot), w * .8, 'park', { c: .0015, into: part });
      // the window frame faces the eye: drawn as a profile and turned
      ext([[-w - .003, bot], [w + .003, bot], [w + .003, top - .004], [w - .002, top + .003], [-w + .002, top + .003], [-w - .003, top - .004]], .005, 'steel', { c: .001, holes: [[[-w, bot + .003], [w, bot + .003], [w, top - .004], [w - .003, top], [-w + .003, top], [-w, top - .004]]], rot: [0, PI / 2, 0], at: [0, 0, z - .012], into: part });
      fine(() => { box(.0005, top - bot - .004, .0005, [0, (top + bot) / 2 + .001, z - .012], 'black', { bevel: 0, wear: 0, into: part }); box(w * 2, .0005, .0005, [0, S, z - .012], 'black', { bevel: 0, wear: 0, into: part }); screw(w * .8 + .0002, (base + bot) / 2, z + .008, .0022); });
      box(.0018, .0018, .0008, [0, S, z - .0112], 'glow', { bevel: 0, into: part });
    }
    // The grip, from where the firing hand is: [backTop, backBottom, frontBottom, frontTop] as [z, y], and the
    // directions along the fingers (f) and down the grip (p).
    function gripLine(top, len, depth = .047, back = .03) {
      const h = H.right, fl = Math.hypot(h.fingers[2], h.fingers[1]), f = [h.fingers[2] / fl, h.fingers[1] / fl], p = [-f[1], f[0]].map(v => f[0] < 0 ? v : -v);
      if (p[1] > 0) { p[0] = -p[0]; p[1] = -p[1]; }
      const B = [h.pos[2] + f[0] * back, h.pos[1] + f[1] * back], up = (top - B[1]) / -p[1];
      const bt = [B[0] - p[0] * up, top], bb = [B[0] + p[0] * len, B[1] + p[1] * len];
      return { bt, bb, fb: [bb[0] + f[0] * depth, bb[1] + f[1] * depth], ft: [bt[0] + f[0] * depth, bt[1] + f[1] * depth], f, p, B };
    }
    // A grip: the core, cheeks with checkered panels (the finish shader stipples polymer and grains wood), two screws.
    function grip(top, len, w, tone, o = {}) {
      const G = gripLine(top, len, o.depth, o.back), { bt, bb, fb, ft, f } = G;
      const bulge = o.bulge ?? .004, mid = (a, b, k, out) => [a[0] + (b[0] - a[0]) * k - f[0] * out, a[1] + (b[1] - a[1]) * k - f[1] * out];
      // back strap swells into the palm; front strap has finger grooves
      const prof = [bt, mid(bt, bb, .3, bulge), mid(bt, bb, .7, bulge), bb, fb];
      if (!lod && o.grooves !== false) for (const k of [.78, .56, .34]) prof.push(mid(ft, fb, k, .0028), mid(ft, fb, k - .11, -.0012));
      prof.push(ft, [ft[0], top]);
      ext(prof, w, tone === 'wood' ? 'steel' : 'dark', { c: .003, bevel: .0025 });
      for (const s of [-1, 1]) ext([mid(bt, bb, .12, -.004), mid(bt, bb, .9, -.003), mid(ft, fb, .9, .005), mid(ft, fb, .12, .004)], .0022, tone, { c: .005, bevel: .0016, x: s * (w + .0012) });
      const sc = (k, d) => { const a = mid(bt, bb, k, 0), b = mid(ft, fb, k, 0); screw(w + .0034, a[1] + (b[1] - a[1]) * d, a[0] + (b[0] - a[0]) * d); screw(-(w + .0034), a[1] + (b[1] - a[1]) * d, a[0] + (b[0] - a[0]) * d); };
      sc(.2, .5); sc(.8, .5);
      return G;
    }
    // A trigger and its guard under the frame at y = top; z0 front of the guard, z1 its back (the grip's front strap).
    function guard(z0, z1, top, drop = .034, w = .0055) {
      ext([[z0, top], [z0, top - drop * .7], [z0 + .008, top - drop], [z1 - .004, top - drop], [z1, top - drop + .006], [z1, top]], w, 'steel',
        { c: .002, holes: [[[z0 + .004, top - .001], [z0 + .004, top - drop * .7 + .002], [z0 + .01, top - drop + .004], [z1 - .006, top - drop + .004], [z1 - .004, top - drop + .008], [z1 - .004, top - .001]]] });
      const tz = z1 - (z1 - z0) * .36;
      ext([[tz - .003, top], [tz - .006, top - drop * .45], [tz - .004, top - drop * .72], [tz - .001, top - drop * .7], [tz - .001, top - drop * .4], [tz + .003, top]], .0026, 'bright', { c: .0008, bevel: .0008 });
    }
    // Spare shells in a carrier on the side.
    function shells(x, y, z0, n, step = .025) {
      const s = Math.sign(x); box(.004, .034, n * step + .008, [x - s * .006, y, z0 + (n - 1) * step / 2], 'dark', {});
      for (let i = 0; i < n; i++) { bar(.0085, .021, -.014, [x, y + .004, z0 + i * step], 'red', { rot: [PI / 2, 0, 0], seg: 10 }); bar(.0089, -.014, -.024, [x, y + .004, z0 + i * step], 'brass', { rot: [PI / 2, 0, 0], seg: 10 }); }
    }
    const bore = V.muzzle[1], mz = V.muzzle[2];

    // ------------------------------------------------------------ the guns
    if (kind === 'warden') {
      // A squared service pistol: a slab slide over a full dust cover, a ported block at the muzzle, a keel light.
      const G = grip(.046, .098, .0125, 'poly', { depth: .046 });
      ext([[-.176, .03], [-.176, .05], [.062, .05], [.07, .043], [G.bt[0] + .004, .04], [G.ft[0], .03], [-.03, .03]], .0128, 'park', { c: .002 });   // frame and beavertail
      ext([[-.168, .012], [-.168, .03], [-.092, .03], [-.092, .016], [-.1, .012]], .0105, 'park', { c: .002 });   // the keel under the dust cover
      fine(() => { box(.0215, .006, .01, [0, .021, -.169], 'lens', { bevel: .0005, wear: 0 }); for (const s of [-1, 1]) box(.0012, .003, .05, [s * .0108, .022, -.13], 'black', { bevel: 0 }); });
      guard(-.088, G.ft[0] + .002, .03, .036);
      // the block at the muzzle: ports cut in the top, the bore through it
      ext([[-.207, .046], [-.207, .09], [-.199, .0935], [-.178, .0935], [-.178, .046]], .0132, 'steel', { c: .002, bevel: .0016 });
      fine(() => { for (const z of [-.2, -.191, -.182]) box(.016, .004, .0045, [0, .0925, z], 'black', { bevel: 0 }); });
      crown(-.2075, [0, bore, 0], .0075, .0046, 'bright', .01);
      strip(.0131, .041, -.165, -.1); tab(.0131, .04, .03, .02, .009);
      pin(.013, .036, -.045); pin(.013, .037, .02); screw(.0136, .04, -.075, .002);
      into('mov');   // the slide: flat-topped, stepped, with a port and cocking cuts
      ext([[-.176, .051], [-.176, .084], [-.168, .0915], [.046, .0915], [.052, .086], [.052, .051]], .0122, 'steel', { c: .0015, bevel: .0018 });
      ext([[-.16, .0915], [-.16, .0935], [.04, .0935], [.04, .0915]], .0055, 'steel', { c: .0006, bevel: .0006 });   // the top rib
      fine(() => { box(.0008, .03, .034, [.0123, .0735, -.03], 'black', { bevel: 0 }); box(.011, .0008, .034, [.0068, .0918, -.03], 'black', { bevel: 0 });   // ejection port
        for (let i = 0; i < 7; i++) for (const s of [-1, 1]) box(.0008, .026, .0022, [s * .0123, .071, .014 + i * .0052], 'black', { bevel: 0, rot: [.25, 0, 0] });
        for (let i = 0; i < 4; i++) for (const s of [-1, 1]) box(.0008, .02, .0022, [s * .0123, .071, -.155 + i * .0052], 'black', { bevel: 0, rot: [.25, 0, 0] }); });
      post(-.158, .0935, 'mov', false); notch(.036, .0935, 'mov');
      into('mag');
      ext([G.bt, G.bb, [G.fb[0] + .012, G.fb[1] + .004], [G.ft[0] + .012, G.ft[1]]].map(q => [q[0] - .006, q[1]]), .0085, 'park', { c: .001, wear: 0 });
      ext([[G.bb[0] + .004, G.bb[1] - .001], [G.fb[0] - .006, G.fb[1] - .001], [G.fb[0] - .008, G.fb[1] - .012], [G.bb[0] + .002, G.bb[1] - .012]], .0135, 'poly', { c: .003, bevel: .002 });
    } else if (kind === 'quill') {
      // A target pistol: a slim bare barrel with a weight under it, tall sights, a round bolt at the back.
      const G = grip(.05, .1, .013, 'wood', { depth: .044, bulge: .006 });
      ext([[-.06, .036], [-.06, .058], [-.05, .062], [.05, .062], [.066, .05], [G.bt[0] + .004, .044], [G.ft[0], .036]], .0115, 'steel', { c: .002 });   // the frame
      ext([[-.058, .06], [-.058, .09], [-.05, .094], [-.004, .094], [-.004, .06]], .011, 'steel', { c: .002 });   // the receiver ring
      guard(-.058, G.ft[0] + .002, .036, .034);
      tube([[-.058, .0086], [-.14, .0072], [-.14, .0072]], 'steel', { at: [0, bore, 0], seg: 16 });   // the tapered barrel
      ext([[-.186, .05], [-.186, .084], [-.181, .089], [-.148, .089], [-.142, .084], [-.142, .058], [-.15, .05]], .0105, 'park', { c: .002, bevel: .0016 });   // the muzzle weight
      ext([[-.142, .05], [-.142, .061], [-.07, .061], [-.064, .05]], .006, 'park', { c: .0015 });   // the bar under the barrel
      crown(-.1865, [0, bore, 0], .0064, .0034, 'bright', .008);
      post(-.166, .089, 'body', false); notch(.028, .094, 'body', .003, .013);
      fine(() => { box(.004, .005, .012, [0, .0965, .012], 'steel', {}); for (const s of [-1, 1]) screw(s * .0118, .08, -.03, .0022); });   // the sight's click screw
      strip(.0118, .056, -.045, .02); tab(.0118, .046, .045, .016, .007);
      pin(.0117, .048, -.02); pin(.0117, .05, .045);
      into('mov');   // the bolt: a knurled round bar that jumps back out of the ring
      bar(.0088, .05, -.002, [0, bore + .003, 0], 'bright', { seg: 14 });
      fine(() => { for (const z of [.03, .036, .042]) tube([[.0015, .0096], [-.0015, .0096]], 'steel', { at: [0, bore + .003, z], seg: 14, wear: 1 }); });
      for (const s of [-1, 1]) box(.006, .011, .012, [s * .0105, bore + .003, .04], 'steel', { bevel: .0012 });
      into('mag');
      ext([G.bt, G.bb, [G.fb[0] + .014, G.fb[1] + .004], [G.ft[0] + .014, G.ft[1]]].map(q => [q[0] - .007, q[1]]), .008, 'park', { c: .001, wear: 0 });
      ext([[G.bb[0] + .005, G.bb[1] - .001], [G.fb[0] - .006, G.fb[1] - .001], [G.fb[0] - .01, G.fb[1] - .011], [G.bb[0] + .003, G.bb[1] - .011]], .012, 'poly', { c: .003, bevel: .002 });
    } else if (kind === 'maul') {
      // A heavy revolver: a slab barrel with a vented rib and a ported block, a fluted cylinder, walnut on the grip.
      const cy = .059, G = grip(.03, .1, .013, 'wood', { depth: .046, bulge: .0075, back: .032 });
      ext([[-.066, .028], [-.066, .04], [-.06, .04], [-.06, .086], [-.066, .086], [-.066, .099], [.006, .099], [.02, .09], [.03, .07], [.034, .05], [G.bt[0] + .008, .032], [G.ft[0], .028], [-.03, .02], [-.05, .02]], .0098, 'steel',
        { c: .0018, holes: [[[-.0585, .034], [-.0585, .0845], [.0025, .0845], [.0025, .034]]] });   // the frame round the cylinder's window
      guard(-.052, G.ft[0] + .002, .024, .036);
      ext([[-.224, .052], [-.224, .092], [-.066, .092], [-.066, .044], [-.2, .044]], .0092, 'steel', { c: .002, bevel: .0018 });   // the slab barrel and its lug
      ext([[-.215, .092], [-.215, .0985], [-.07, .0985], [-.07, .092]], .0048, 'park', { c: .0008, holes: lod ? [] : [-.2, -.17, -.14, -.11].map(z => [[z, .0935], [z, .097], [z + .02, .097], [z + .02, .0935]]) });   // the vented rib
      ext([[-.243, .056], [-.243, .094], [-.238, .098], [-.224, .098], [-.224, .056]], .0118, 'park', { c: .002, bevel: .0016 });   // the ported block
      fine(() => { for (const z of [-.238, -.2305]) box(.014, .004, .004, [0, .097, z], 'black', { bevel: 0 }); });
      crown(-.2435, [0, bore, 0], .0085, .0056, 'bright', .008);
      bar(.0042, -.07, -.19, [0, .05, 0], 'bright', { seg: 10 });   // the ejector rod in its lug
      post(-.21, .0985, 'body', false); notch(.0, .099, 'body', .0034, .012);
      ext([[.012, .092], [.02, .106], [.03, .108], [.034, .1], [.026, .086]], .004, 'bright', { c: .0012 });   // the hammer spur
      strip(.0093, .07, -.2, -.085); tab(.0093, .055, -.14, .03, .006);
      pin(.0099, .05, -.03); pin(.0099, .075, .012); screw(.0101, .036, .0, .0024);
      into('cyl');   // six chambers, fluted between
      tube([[.001, 0], [.001, .0215], [-.001, .0238], [-.054, .0238], [-.057, .021], [-.057, 0]], 'steel', { at: [0, cy, 0], seg: 24 });
      fine(() => { for (let i = 0; i < 6; i++) { const a = i * PI / 3, b = a + PI / 6;
        bar(.0052, -.022, -.0575, [Math.sin(a) * .0238, cy + Math.cos(a) * .0238, 0], 'black', { seg: 8, wear: 0 });
        bar(.0052, -.0572, -.0577, [Math.sin(b) * .0165, cy + Math.cos(b) * .0165, 0], 'black', { seg: 8, wear: 0 }); } });
      into('mag');   // the six rounds seen from behind when the cylinder swings out
      for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; bar(.0058, .0028, .0008, [Math.sin(a) * .0165, cy + Math.cos(a) * .0165, 0], 'brass', { seg: 10 }); }
    } else if (kind === 'stinger') {
      // An auto carbine: a slotted eight-sided barrel jacket, a ring sight, a curved magazine, a pale skeleton stock.
      const G = grip(.092, .112, .013, 'poly', { depth: .05 });
      ext([[-.262, .1], [-.262, .152], [-.25, .16], [.1, .16], [.118, .146], [.118, .1]], .0205, 'steel', { c: .003, bevel: .002 });   // the receiver
      ext([[-.215, .074], [-.215, .1], [.116, .1], [.116, .09], [G.ft[0] - .004, .09], [G.ft[0] - .01, .074]], .0165, 'park', { c: .002 });   // the lower
      ext([[-.213, .03], [-.213, .078], [-.13, .078], [-.134, .03]], .0185, 'park', { c: .003, bevel: .002 });   // the magazine well
      guard(-.078, G.ft[0] + .002, .076, .034);
      rail(.09, -.24, .166);
      tube([[-.262, .0285], [-.5, .0285], [-.508, .025], [-.508, .012]], 'park', { at: [0, bore, 0], seg: 8, flat: true });   // the jacket
      fine(() => { for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8, r = .0266; for (const z of [-.31, -.375, -.44]) box(.0075, .002, .046, [Math.sin(a) * r, bore + Math.cos(a) * r, z], 'black', { bevel: 0, rot: [0, 0, -a] }); } });
      bar(.0105, -.5, -.53, [0, bore, 0], 'steel', { seg: 14 }); crown(-.545, [0, bore, 0], .013, .0052, 'bright', .02);
      ext([[-.47, .158], [-.47, .162], [-.5, .162], [-.5, .158]], .008, 'steel', { c: 0 }); post(-.487, .162, 'body'); ghost(.04, .166);
      ext([[-.36, .078], [-.36, .106], [-.2, .106], [-.2, .074], [-.33, .074]], .019, 'poly', { c: .004, bevel: .003 });   // the fore-end under the jacket
      // the stock: a pale frame with an open middle and a rubber heel
      ext([[.118, .104], [.118, .15], [.33, .156], [.342, .15], [.342, .03], [.33, .024], [.3, .03], [.2, .098]], .0115, 'dark',
        { c: .004, bevel: .003, holes: [[[.15, .116], [.15, .138], [.3, .142], [.3, .06], [.215, .112]]] });
      ext(rect(.342, .028, .35, .152), .012, 'black', { c: .003, bevel: .002 });
      fine(() => { box(.0008, .016, .04, [.0206, .135, -.04], 'black', { bevel: 0 }); });   // ejection port
      strip(.0207, .118, -.2, .06); tab(.0167, .084, .08, .024, .008);
      pin(.0166, .086, -.1); pin(.0166, .088, .05); screw(.0207, .15, -.23); screw(.0207, .15, .09); screw(-.0207, .15, -.23); screw(-.0207, .15, .09);
      into('mov');   // the bolt handle in its slot on the right
      box(.012, .01, .016, [.026, .135, -.062], 'bright', { bevel: .002 }); fine(() => box(.0008, .008, .07, [.0206, .135, -.09], 'black', { bevel: 0, into: 'body' }));
      into('mag');   // a curved stick
      const arc = (z, y, k) => [z + .05 * k * k, y - .155 * k];
      const mp = []; for (let k = 0; k <= 5; k++) mp.push(arc(-.205, .096, k / 5)); for (let k = 5; k >= 0; k--) mp.push(arc(-.14, .096, k / 5));
      ext(mp, .0135, 'steel', { c: 0, bevel: .002 });
      fine(() => { for (const s of [-1, 1]) ext([arc(-.19, .09, .1), arc(-.19, .09, .9), arc(-.156, .09, .9), arc(-.156, .09, .1)], .0006, 'black', { c: 0, bevel: 0, x: s * .0138 }); });
      ext([arc(-.211, .096, 1), arc(-.134, .096, 1), arc(-.136, .086, 1.06), arc(-.209, .086, 1.06)], .0155, 'poly', { c: .002, bevel: .002 });
    } else if (kind === 'vesper') {
      // A compact SMG: a round receiver with a cocking tube over the barrel, pale hand plates, a hooded reflex.
      const G = grip(.1, .1, .0125, 'poly');
      tube([[.12, 0], [.12, .024], [.114, .0265], [-.25, .0265], [-.256, .024], [-.256, .012]], 'steel', { at: [0, .138, 0], seg: 16 });   // the receiver tube
      ext([[-.25, .086], [-.25, .116], [.118, .116], [.118, .098], [G.ft[0] - .004, .098], [G.ft[0] - .012, .086]], .0175, 'park', { c: .002 });   // the lower
      ext([[-.232, .04], [-.226, .088], [-.15, .088], [-.158, .04]], .018, 'park', { c: .003, bevel: .002 });   // the magazine well
      guard(-.088, G.ft[0] + .002, .088, .034);
      tube([[-.2, .0105], [-.34, .0105], [-.34, .006]], 'park', { at: [0, .166, 0], seg: 12 });   // the cocking tube
      fine(() => box(.0008, .007, .09, [-.0102, .167, -.25], 'black', { bevel: 0 }));
      bar(.0095, -.25, -.35, [0, bore, 0], 'steel', { seg: 14 });
      tube([[-.33, .017], [-.36, .017], [-.36, .012]], 'poly', { at: [0, bore, 0], seg: 12 });   // the collar
      fine(() => { for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3; box(.008, .005, .012, [Math.sin(a) * .0175, bore + Math.cos(a) * .0175, -.348], 'steel', { rot: [0, 0, -a] }); } });
      crown(-.375, [0, bore, 0], .0105, .0048, 'bright', .016);
      for (const s of [-1, 1]) ext([[-.31, .108], [-.31, .15], [-.165, .15], [-.165, .1], [-.29, .1]], .0032, 'poly', { c: .004, bevel: .002, x: s * .0285 });   // hand plates
      ext([[-.31, .094], [-.31, .11], [-.165, .11], [-.165, .094]], .026, 'dark', { c: .003, bevel: .003 });
      rail(.09, -.2, .179); reflex(-.085, .179, .0165);
      ext([[-.33, .176], [-.33, .19], [-.318, .19], [-.318, .176]], .003, 'steel', { c: .001 });   // a back-up blade at the front
      ext([[.12, .114], [.12, .16], [.14, .16], [.152, .152], [.152, .122], [.14, .114]], .016, 'dark', { c: .004, bevel: .003 });   // the end cap
      fine(() => box(.0008, .016, .036, [.0262, .145, -.1], 'black', { bevel: 0 }));
      strip(.0296, .128, -.29, -.185); tab(.0176, .105, .08, .024, .008);
      pin(.0176, .1, -.12); pin(.0176, .104, .06); screw(.0296, .142, -.3, .0022); screw(-.0296, .142, -.3, .0022); screw(.0296, .142, -.175, .0022); screw(-.0296, .142, -.175, .0022);
      into('mov');   // the cocking handle on the left of the tube
      bar(.0052, 0, .022, [-.0105, .167, -.21], 'bright', { rot: [0, -PI / 2, 0], seg: 10 }); bar(.0075, -.002, .008, [-.03, .167, -.21], 'poly', { rot: [0, -PI / 2, 0], seg: 10 });
      into('mag');
      const arc = (z, y, k) => [z - .045 * k * k, y - .16 * k];
      const mp = []; for (let k = 0; k <= 5; k++) mp.push(arc(-.222, .11, k / 5)); for (let k = 5; k >= 0; k--) mp.push(arc(-.162, .11, k / 5));
      ext(mp, .012, 'steel', { c: 0, bevel: .002 });
      ext([arc(-.228, .11, 1), arc(-.156, .11, 1), arc(-.158, .1, 1.06), arc(-.226, .1, 1.06)], .014, 'poly', { c: .002, bevel: .002 });
    } else if (kind === 'hornet') {
      // A machine pistol: a box receiver over the grip, the long magazine up through it, a knob on top, a strap in front.
      const G = grip(.086, .098, .0135, 'poly', { depth: .05, grooves: false });
      ext([[-.166, .084], [-.166, .134], [-.158, .141], [.085, .141], [.096, .13], [.096, .084]], .019, 'steel', { c: .0025, bevel: .002 });   // the box
      ext([[-.166, .07], [-.166, .086], [.09, .086], [G.bt[0] + .002, .078], [G.ft[0], .07]], .0145, 'park', { c: .002 });
      guard(-.07, G.ft[0] + .002, .07, .032);
      ext([[-.196, .094], [-.196, .128], [-.166, .128], [-.166, .094]], .0165, 'poly', { c: .003, bevel: .002 });   // the block at the muzzle
      fine(() => { for (const y of [.103, .119]) box(.034, .0035, .007, [0, y, -.181], 'black', { bevel: 0 }); });
      crown(-.1965, [0, bore, 0], .0088, .0046, 'bright', .008);
      ext([[-.16, .0], [-.166, .07], [-.132, .07], [-.118, .056], [-.128, .0]], .012, 'poly', { c: .004, bevel: .003 });   // the fore strap the left hand holds
      rail(.07, -.13, .147); reflex(-.058, .147, .0135);
      ext([[.096, .09], [.096, .13], [.106, .126], [.106, .094]], .012, 'dark', { c: .002 });
      fine(() => box(.0008, .018, .034, [.0191, .118, -.06], 'black', { bevel: 0 }));
      strip(.0192, .098, -.14, -.02); tab(.0146, .077, .05, .022, .007);
      screw(.0192, .132, -.15); screw(.0192, .132, .08); screw(-.0192, .132, -.15); screw(-.0192, .132, .08); pin(.0146, .078, -.04);
      into('mov');   // the cocking knob in its slot on top
      tube([[.008, .0065], [-.008, .0065], [-.008, .004], [-.004, .004], [-.004, .0055], [.004, .0055], [.004, .004], [.008, .004]], 'bright', { at: [0, .149, -.027], rot: [PI / 2, 0, 0], seg: 12 });
      into('mag');   // straight, up through the grip
      const m0 = [(G.bt[0] + G.ft[0]) / 2, .084], m1 = [m0[0] + G.p[0] * .18, m0[1] + G.p[1] * .18], hw = .0145;
      const q = (m, a, b) => [m[0] + G.f[0] * a + G.p[0] * b, m[1] + G.f[1] * a + G.p[1] * b];
      ext([q(m0, -hw, 0), q(m1, -hw, 0), q(m1, hw, 0), q(m0, hw, 0)], .0095, 'steel', { c: 0, bevel: .0018 });
      ext([q(m1, -hw - .004, -.004), q(m1, -hw - .004, .009), q(m1, hw + .004, .009), q(m1, hw + .004, -.004)], .013, 'poly', { c: .003, bevel: .002 });
    } else if (kind === 'lancer') {
      // A burst rifle: a flat-sided receiver, two pale plates round the barrel, a squared muzzle, a boxed optic.
      const G = grip(.07, .1, .0125, 'poly');
      ext([[-.225, .074], [-.225, .138], [-.215, .146], [.11, .146], [.13, .13], [.13, .074]], .0195, 'steel', { c: .003, bevel: .002 });   // the receiver
      ext([[-.172, .0], [-.166, .076], [-.094, .076], [-.1, .0]], .0175, 'park', { c: .003, bevel: .002 });   // the magazine well
      ext([[-.094, .054], [-.094, .076], [.128, .076], [.128, .064], [G.ft[0] - .004, .064], [G.ft[0] - .012, .054]], .015, 'park', { c: .002 });
      guard(-.05, G.ft[0] + .002, .056, .034);
      rail(.1, -.21, .152);
      for (const s of [-1, 1]) ext([[-.5, .07], [-.5, .12], [-.49, .128], [-.235, .128], [-.235, .062], [-.48, .062]], .0034, 'poly', { c: .005, bevel: .002, x: s * .0268,
        holes: lod ? [] : [-.46, -.4, -.34, -.28].map(z => [[z, .104], [z, .116], [z + .036, .116], [z + .036, .104]]) });
      ext([[-.5, .058], [-.5, .074], [-.23, .074], [-.23, .058]], .024, 'dark', { c: .003, bevel: .003 }); ext([[-.495, .122], [-.495, .134], [-.23, .134], [-.23, .122]], .016, 'park', { c: .002 });
      bar(.0085, -.22, -.6, [0, bore, 0], 'steel', { seg: 14 });
      ext([[-.642, .078], [-.642, .108], [-.636, .113], [-.594, .113], [-.594, .078]], .0145, 'park', { c: .002, bevel: .0018 });   // the squared muzzle
      fine(() => { for (const z of [-.63, -.618, -.606]) for (const s of [-1, 1]) box(.001, .012, .006, [s * .0145, bore, z], 'black', { bevel: 0 }); });
      crown(-.6425, [0, bore, 0], .0082, .0044, 'bright', .008);
      // the optic: a boxed sight with a hooded front
      ext([[-.105, .158], [-.105, .21], [-.095, .216], [.0, .216], [.012, .206], [.012, .158]], .0185, 'park', { c: .003, bevel: .002 });
      ext([[-.125, .164], [-.125, .208], [-.105, .212], [-.105, .164]], .02, 'steel', { c: .002 });
      fine(() => { box(.03, .036, .0008, [0, .187, -.1252], 'lens', { bevel: 0, wear: 0 }); box(.026, .032, .0008, [0, .187, .0124], 'lens', { bevel: 0, wear: 0 }); for (const s of [-1, 1]) { screw(s * .0187, .17, -.08); screw(s * .0187, .17, -.02); }
        bar(.007, 0, .008, [.0185, .2, -.05], 'bright', { rot: [0, PI / 2, 0], seg: 10 }); });
      box(.0016, .0016, .0008, [0, S, .0128], 'glow', { bevel: 0 });
      // the stock
      ext([[.13, .086], [.13, .142], [.34, .146], [.352, .14], [.352, .012], [.33, .006], [.25, .05], [.21, .084]], .012, 'dark', { c: .005, bevel: .003, holes: [[[.24, .1], [.24, .124], [.32, .126], [.32, .07]]] });
      ext(rect(.352, .01, .36, .142), .0125, 'black', { c: .003 });
      fine(() => box(.0008, .018, .05, [.0196, .096, -.11], 'black', { bevel: 0 }));
      strip(.0288, .098, -.47, -.26); tab(.0152, .066, .06, .03, .008);
      pin(.0196, .09, -.14); pin(.0196, .092, .04); pin(.0196, .12, .1);
      into('mov');   // the charging handle at the back
      ext([[.092, .132], [.092, .14], [.14, .14], [.14, .132]], .006, 'bright', { c: .001 }); for (const s of [-1, 1]) box(.012, .007, .012, [s * .012, .136, .134], 'bright', { bevel: .0015 });
      into('mag');
      ext([[-.166, .07], [-.176, -.1], [-.108, -.1], [-.1, .07]], .0125, 'steel', { c: 0, bevel: .002 });
      fine(() => { for (const s of [-1, 1]) for (const z of [-.15, -.126]) box(.0006, .13, .008, [s * .0128, -.02, z], 'black', { bevel: 0, rot: [-.05, 0, 0] }); });
      ext([[-.181, -.096], [-.104, -.096], [-.105, -.11], [-.18, -.11]], .0145, 'poly', { c: .002, bevel: .002 });
    } else if (kind === 'sentry') {
      // A marksman rifle: one long pale stock, an open prism sight with a lit cross, a braked barrel, a rod knob.
      const G = gripLine(.058, .1);
      // the stock, butt to fore-end, in one piece
      ext([[-.4, .058], [-.4, .092], [-.16, .096], [.1, .096], [.14, .1], [.36, .092], [.372, .084], [.372, -.028], [.35, -.034], [.25, .02], [G.bb[0] + .01, G.bb[1] + .012], [G.bb[0], G.bb[1]], [G.fb[0], G.fb[1]], [G.ft[0] - .002, .05], [-.06, .046], [-.38, .046]], .0185, 'poly', { c: .006, bevel: .004 });
      ext(rect(.372, -.03, .38, .088), .019, 'black', { c: .004 });
      ext([[-.165, .094], [-.165, .126], [-.155, .132], [.13, .132], [.142, .12], [.142, .094]], .0165, 'steel', { c: .003, bevel: .002 });   // the receiver
      guard(-.02, G.ft[0] + .004, .047, .034);
      bar(.0098, -.16, -.62, [0, bore, 0], 'steel', { seg: 14 });
      tube([[-.37, .0125], [-.4, .0125], [-.4, .008]], 'park', { at: [0, bore, 0], seg: 12 });   // the barrel band
      ext([[-.667, .084], [-.667, .116], [-.615, .116], [-.615, .084]], .0145, 'park', { c: .003, bevel: .002 });   // the brake
      fine(() => { for (const z of [-.655, -.64, -.625]) box(.03, .009, .007, [0, bore, z], 'black', { bevel: 0 }); });
      crown(-.6675, [0, bore, 0], .0082, .0046, 'bright', .008);
      // the prism sight: an open frame on a block
      ext(rect(-.03, .132, .05, .144), .0125, 'park', { c: .002 });
      ext([[-.018, .144], [.018, .144], [.018, .176], [.014, .181], [-.014, .181], [-.018, .176]], .03, 'steel', { c: .001, holes: [[[-.015, .147], [.015, .147], [.015, .175], [.012, .178], [-.012, .178], [-.015, .175]]], rot: [0, PI / 2, 0], at: [0, 0, .01] });
      fine(() => { box(.0007, .028, .0006, [0, S, -.0185], 'black', { bevel: 0 }); box(.028, .0007, .0006, [0, S, -.0185], 'black', { bevel: 0 }); for (const s of [-1, 1]) screw(s * .0127, .138, .03, .0022); });
      box(.002, .002, .0006, [0, S, -.018], 'glow', { bevel: 0 });
      fine(() => box(.0008, .016, .05, [.0166, .114, -.05], 'black', { bevel: 0 }));
      strip(.0187, .074, -.36, -.12); tab(.0187, .06, .2, .04, .012);
      pin(.0166, .108, -.12); pin(.0166, .11, .1); screw(.0187, .07, .1); screw(-.0187, .07, .1); screw(.0187, .07, -.3); screw(-.0187, .07, -.3);
      into('mov');   // the operating rod's knob on the right
      box(.012, .012, .018, [.024, .1, -.06], 'bright', { bevel: .0025 }); fine(() => box(.0008, .008, .13, [.0188, .1, -.1], 'black', { bevel: 0, into: 'body' }));
      into('mag');
      ext([[-.118, .05], [-.124, -.05], [-.036, -.05], [-.038, .05]], .012, 'steel', { c: 0, bevel: .002 });
      ext([[-.128, -.046], [-.032, -.046], [-.033, -.06], [-.127, -.06]], .0142, 'poly', { c: .002, bevel: .002 });
    } else if (kind === 'drifter') {
      // A lever rifle: an eight-sided barrel over its magazine tube, a walnut stock and fore-end, a loop lever.
      const G = gripLine(.062, .09);
      ext([[-.105, .062], [-.105, .134], [-.095, .14], [.06, .14], [.085, .118], [.095, .09], [.08, .062]], .0165, 'steel', { c: .003, bevel: .002 });   // the receiver
      tube([[-.105, .0105], [-.61, .0105], [-.61, .006]], 'steel', { at: [0, bore, 0], seg: 8, flat: true });
      crown(-.632, [0, bore, 0], .0098, .0052, 'bright', .024);
      bar(.0082, -.105, -.56, [0, .094, 0], 'park', { seg: 12 });   // the magazine tube
      for (const z of [-.37, -.54]) ext([[z - .008, .084], [z - .008, .128], [z + .008, .128], [z + .008, .084]], .0135, 'steel', { c: .003 });   // the bands
      ext([[-.36, .078], [-.36, .112], [-.105, .116], [-.105, .07], [-.33, .07]], .0165, 'wood', { c: .005, bevel: .004 });   // the fore-end
      ext([[.08, .064], [.09, .096], [.13, .1], [.36, .078], [.374, .07], [.374, -.04], [.354, -.046], [.25, .0], [G.bb[0] + .012, G.bb[1] + .01], [G.bb[0], G.bb[1]], [G.fb[0], G.fb[1]], [G.ft[0], .056]], .0155, 'wood', { c: .006, bevel: .005 });
      ext(rect(.374, -.042, .381, .074), .016, 'brass', { c: .004 });   // the butt plate
      ext([[.07, .118], [.078, .14], [.09, .146], [.097, .138], [.088, .12]], .004, 'bright', { c: .0012 });   // the hammer
      ghost(-.1, .14, .0062); ext(rect(-.602, .126, -.616, .132), .005, 'steel', { c: .001 }); post(-.607, .132, 'body', false);
      fine(() => { ext([[-.02, .084], [-.02, .1], [.03, .1], [.036, .092], [.03, .084]], .0006, 'black', { c: .002, bevel: 0, x: .0168 }); box(.006, .0008, .04, [.006, .1405, -.06], 'black', { bevel: 0 }); });   // the loading gate, the port on top
      strip(.0168, .124, -.09, .04); tab(.0168, .072, -.06, .03, .008);
      screw(.0168, .11, -.075); screw(.0168, .078, .05); screw(-.0168, .11, -.075); screw(-.0168, .078, .05); pin(.0168, .061 + .004, -.021, .003);
      into('lev');   // the lever: a trigger bow and a loop for the fingers, hinged at the front
      ext([[-.03, .064], [-.03, .054], [.01, .03], [.03, .03], [.036, -.03], [.105, -.036], [.12, -.02], [.118, .03], [.1, .05], [.06, .06]], .0055, 'steel',
        { c: .004, bevel: .002, holes: [[[-.012, .056], [.016, .038], [.026, .05], [.02, .056]], [[.044, .026], [.048, -.022], [.1, -.026], [.108, -.014], [.106, .022], [.094, .04], [.06, .046]]] });
      ext([[.03, -.03], [.036, -.03], [.105, -.036], [.104, -.042], [.034, -.036]], .0065, 'poly', { c: .001, into: 'lev' });
    } else if (kind === 'breach') {
      // A pump shotgun: a barrel over a tube, a ribbed pale fore-end, shells in a carrier, a heavy collar.
      const G = gripLine(.062, .095);
      ext([[-.07, .05], [-.07, .122], [-.06, .128], [.1, .128], [.13, .112], [.14, .08], [.12, .05]], .0195, 'steel', { c: .003, bevel: .002 });   // the receiver
      bar(.0128, -.07, -.63, [0, bore, 0], 'steel', { seg: 16 });
      bar(.0115, -.07, -.6, [0, .069, 0], 'park', { seg: 14 }); tube([[-.6, .013], [-.612, .013], [-.612, .006]], 'bright', { at: [0, .069, 0], seg: 14 });
      ext([[-.666, .056], [-.666, .12], [-.656, .126], [-.63, .126], [-.63, .056]], .017, 'poly', { c: .003, bevel: .002 });   // the collar
      fine(() => { for (const s of [-1, 1]) for (const z of [-.656, -.642]) box(.001, .03, .006, [s * .017, .094, z], 'black', { bevel: 0 }); });
      crown(-.6665, [0, bore, 0], .0138, .009, 'bright', .008);
      ext([[-.66, .126], [-.66, .131], [-.07, .131], [-.07, .126]], .004, 'park', { c: 0, holes: lod ? [] : [-.6, -.5, -.4, -.3, -.2].map(z => [[z, .1272], [z, .1298], [z + .06, .1298], [z + .06, .1272]]) });   // the rib
      ext([[-.648, .131], [-.648, .138], [-.642, .138], [-.642, .131]], .002, 'steel', { c: 0 }); fine(() => bar(.0032, .003, -.003, [0, S - .002, -.645], 'glow', { seg: 8, rot: [PI / 2, 0, 0] }));
      notch(.06, .128, 'body', .005, .014);
      ext([[.12, .052], [.132, .09], [.16, .096], [.36, .08], [.374, .072], [.374, -.04], [.354, -.046], [.26, .0], [G.bb[0] + .012, G.bb[1] + .01], [G.bb[0], G.bb[1]], [G.fb[0], G.fb[1]], [G.ft[0], .05]], .016, 'poly', { c: .006, bevel: .005 });
      ext(rect(.374, -.042, .382, .076), .0165, 'black', { c: .004 });
      guard(-.02, G.ft[0] + .004, .05, .034);
      shells(-.0275, .082, -.045, 4);
      fine(() => { box(.0008, .022, .06, [.0196, .1, -.005], 'black', { bevel: 0 }); box(.024, .0008, .08, [0, .0498, -.02], 'black', { bevel: 0 }); });
      strip(.0196, .118, -.05, .07); tab(.0196, .07, .06, .03, .01);
      pin(.0196, .074, -.03); pin(.0196, .08, .07); screw(.0196, .112, .09);
      into('mov');   // the fore-end slides on the tube
      const fe = []; for (let i = 0; i <= 6; i++) { const z = -.4 + i * .028; fe.push([z, .041 + (i % 2 ? .003 : 0)]); } fe.push([-.232, .092], [-.4, .092]);
      ext(fe, .0215, 'poly', { c: .0015, bevel: .003 });
      for (const s of [-1, 1]) ext([[-.24, .058], [-.24, .066], [-.08, .066], [-.08, .058]], .002, 'bright', { c: .001, x: s * .0155 });   // the action bars
      for (const s of [-1, 1]) box(.0014, .004, .09, [s * .0222, .068, -.32], 'glow', { bevel: 0 });
    } else if (kind === 'cleaver') {
      // A double barrel, cut short: two bores in a pale collar, a walnut grip and fore-end, a lever on top.
      const G = gripLine(.07, .095);
      ext([[-.062, .07], [-.062, .138], [-.03, .142], [.03, .138], [.06, .118], [.07, .09], [.05, .07]], .0235, 'steel', { c: .004, bevel: .003 });   // the action
      ext([[.05, .072], [.066, .1], [.1, .11], [.2, .1], [.225, .086], [.235, .03], [.21, .0], [G.bb[0] + .005, G.bb[1]], [G.fb[0], G.fb[1]], [G.ft[0], .066]], .018, 'wood', { c: .008, bevel: .006 });   // the sawn grip
      ext([[-.02, .138], [-.02, .146], [.03, .144], [.045, .136]], .004, 'bright', { c: .0015 });   // the top lever
      guard(-.03, G.ft[0] + .004, .07, .036, .006);
      fine(() => ext([[-.012, .07], [-.016, .05], [-.012, .044], [-.008, .05], [-.006, .07]], .002, 'bright', { c: .0008, x: .003 }));   // the second trigger
      shells(.0225, .05, .11, 3, .022);
      strip(.0236, .086, -.045, .035); tab(.0236, .11, -.02, .02, .008);
      screw(.0237, .1, .03); screw(-.0237, .1, .03); pin(.0237, .083, -.05, .004);
      into('brk');   // the barrels, their rib and the fore-end hinge down together
      for (const s of [-1, 1]) { bar(.0118, -.061, -.24, [s * .012, .12, 0], 'steel', { seg: 16 }); crown(-.258, [s * .012, .12, 0], .0118, .0088, 'bright', .02); }
      ext([[-.262, .1], [-.262, .138], [-.24, .138], [-.24, .1]], .0255, 'poly', { c: .004, bevel: .003 });   // the collar
      ext([[-.24, .13], [-.24, .135], [-.062, .135], [-.062, .13]], .0035, 'park', { c: 0 });
      fine(() => bar(.003, .003, -.003, [0, S - .0015, -.236], 'glow', { seg: 8, rot: [PI / 2, 0, 0] }));
      ext([[-.215, .09], [-.215, .112], [-.07, .112], [-.07, .082], [-.19, .082]], .0225, 'wood', { c: .006, bevel: .005 });   // the fore-end
      fine(() => { for (const s of [-1, 1]) bar(.0095, -.0608, -.0612, [s * .012, .12, 0], 'black', { seg: 12, wear: 0 }); });
      notch(.0, .138, 'body', .006, .016);
    } else if (kind === 'downbeat') {
      // The breaking hammer: a wrapped steel haft and a drum head like a bass drum's, brass bands, a lit ring where it strikes.
      bar(.017, .2, -.66, [0, .06, 0], 'steel', { seg: 12 }); bar(.0225, .19, .02, [0, .06, 0], 'black', { seg: 12 }); bar(.0215, -.2, -.36, [0, .06, 0], 'wood', { seg: 12 });
      for (const z of [.2, .015, -.195, -.365]) bar(.025, z + .008, z - .008, [0, .06, 0], 'brass', { seg: 12 });
      ext([[-.77, .0], [-.77, .12], [-.75, .14], [-.65, .14], [-.63, .12], [-.63, .0], [-.65, -.02], [-.75, -.02]], .075, 'park', { c: .012, bevel: .008 });   // the block the haft runs into
      for (const s of [-1, 1]) { const up = [PI / 2, 0, 0], y = .06 + s * .13; bar(.092, .05, -.05, [0, y, -.7], 'steel', { seg: 20, rot: up }); bar(.097, .008, -.008, [0, y + s * .03, -.7], 'brass', { seg: 20, rot: up }); bar(.08, .006, -.006, [0, y + s * .052, -.7], 'glow', { seg: 20, rot: up }); bar(.06, .007, -.007, [0, y + s * .055, -.7], 'bright', { seg: 20, rot: up }); }
      ext([[-.74, .03], [-.74, .09], [-.66, .09], [-.66, .03]], .079, 'team', { c: .006, bevel: .003 });
    } else if (kind === 'halflight') {
      // A long rifle: a heavy fluted barrel in a six-sided sleeve, a slotted brake, a big scope, a pale chassis.
      const G = gripLine(.07, .1), sy = S;
      // the chassis: butt with a cheek rest, grip, a flat fore-end
      ext([[-.46, .07], [-.46, .1], [-.2, .104], [.1, .104], [.13, .112], [.17, .15], [.33, .152], [.345, .144], [.36, .1], [.36, -.02], [.34, -.026], [.27, .03], [G.bb[0] + .012, G.bb[1] + .012], [G.bb[0], G.bb[1]], [G.fb[0], G.fb[1]], [G.ft[0] - .002, .062], [-.1, .058], [-.44, .058]], .019, 'dark', { c: .006, bevel: .004, holes: [[[.2, .06], [.2, .1], [.31, .1], [.31, .03]]] });
      ext([[.175, .15], [.18, .158], [.32, .16], [.328, .152]], .0165, 'poly', { c: .003, bevel: .003 });   // the cheek rest
      ext(rect(.36, -.022, .369, .1), .0195, 'black', { c: .004 });
      tube([[.1, 0], [.1, .0175], [.094, .019], [-.2, .019], [-.206, .017], [-.206, .012]], 'steel', { at: [0, bore, 0], seg: 16 });   // the receiver
      guard(-.02, G.ft[0] + .004, .06, .034);
      tube([[-.2, .0142], [-.48, .0128], [-.86, .0105]], 'steel', { at: [0, bore, 0], seg: 16 });   // the barrel
      fine(() => { for (let i = 0; i < 6; i++) { const a = i * PI / 3; box(.004, .0016, .13, [Math.sin(a) * .0118, bore + Math.cos(a) * .0118, -.78], 'black', { bevel: 0, rot: [0, 0, -a] }); } });
      tube([[-.5, .022], [-.7, .022], [-.7, .012]], 'park', { at: [0, bore, 0], seg: 6, flat: true }); tube([[-.5, .012], [-.5, .022]], 'park', { at: [0, bore, 0], seg: 6, flat: true });
      for (const z of [-.51, -.69]) tube([[z + .009, .026], [z - .009, .026], [z - .009, .02], [z + .009, .02], [z + .009, .026]], 'poly', { at: [0, bore, 0], seg: 6, flat: true });
      ext([[-.94, .108], [-.94, .142], [-.868, .142], [-.868, .108]], .021, 'park', { c: .003, bevel: .002 });   // the brake
      fine(() => { for (const z of [-.925, -.905, -.885]) box(.044, .012, .009, [0, bore, z], 'black', { bevel: 0 }); });
      crown(-.9405, [0, bore, 0], .009, .0048, 'bright', .008);
      // the scope: objective bell, tube, turrets, eyepiece, glass at both ends, in two rings
      tube([[.1, .0165], [.094, .021], [.05, .021], [.04, .0152], [-.16, .0152], [-.2, .0245], [-.255, .0245], [-.262, .026], [-.262, .022]], 'steel', { at: [0, sy, 0], seg: 20 });
      tube([[-.262, .022], [-.25, .022], [-.25, 0]], 'lens', { at: [0, sy, 0], seg: 20, wear: 0 }); tube([[.088, 0], [.088, .0165], [.1, .0165]], 'lens', { at: [0, sy, 0], seg: 20, wear: 0 });
      tube([[-.262, .0275], [-.27, .0275], [-.27, .0235]], 'poly', { at: [0, sy, 0], seg: 20 });
      tube([[0, .011], [.02, .011], [.022, .009], [.022, 0]], 'park', { at: [0, sy + .015, -.05], rot: [-PI / 2, 0, 0], seg: 14 }); tube([[0, .011], [.02, .011], [.022, .009], [.022, 0]], 'park', { at: [.015, sy, -.05], rot: [0, PI / 2, 0], seg: 14 });
      for (const z of [-.12, .02]) { ext([[-.009, .0], [.009, .0], [.009, .044], [-.009, .044]], .011, 'park', { c: .002, at: [0, bore + .017, z] }); tube([[.009, .0185], [-.009, .0185], [-.009, .0152], [.009, .0152], [.009, .0185]], 'park', { at: [0, sy, z], seg: 16 }); fine(() => { for (const s of [-1, 1]) screw(s * .0112, bore + .03, z, .002); }); }
      fine(() => box(.0008, .014, .07, [.0192, bore, -.03], 'black', { bevel: 0 }));
      strip(.0155, sy, -.1, -.01, .003); tab(.0192, .08, .13, .05, .014);
      screw(.0192, .08, -.3); screw(-.0192, .08, -.3); screw(.0192, .08, .05); screw(-.0192, .08, .05); screw(.0192, .13, .3); screw(-.0192, .13, .3);
      into('mov');   // the bolt: its body, a bent handle and a pale knob
      bar(.0085, .11, .03, [0, bore, 0], 'bright', { seg: 12 });
      bar(.0048, 0, .034, [.006, bore, .04], 'bright', { rot: [0, PI / 2, -.5], seg: 10 }); tube([[.011, .004], [.011, .0085], [.006, .0105], [-.004, .0105], [-.009, .0075], [-.009, 0]], 'poly', { at: [.04, bore - .019, .04], rot: [0, PI / 2, -.5], seg: 12 });
      into('mag');
      ext([[-.108, .06], [-.112, -.026], [-.04, -.026], [-.04, .06]], .0135, 'steel', { c: 0, bevel: .002 });
      ext([[-.116, -.022], [-.036, -.022], [-.037, -.034], [-.115, -.034]], .0155, 'dark', { c: .002, bevel: .002 });
    }
    // Anything with no volume (a guard against a degenerate piece) is dropped.
    for (const k of Object.keys(parts)) parts[k] = parts[k].filter(g => g.attributes.position.count > 0);
    return parts;
  }
  return { build, TONES };
}
