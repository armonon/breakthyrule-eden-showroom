// BREAKLINE part: the fighters as the game's own people (the Rocketbox characters) in original team armour, holding
// their weapons with both hands, moving with the main game's motion matching, falling as Jolt ragdolls, and posed less
// often when they are far away or out of view. Connected through hooks.js; see docs/breakline/README.md.
//
// A body is made once per seat (team, index) and reused for every round and match. Until its person has loaded (or if it
// never does) the old box figure from fighters.js stands in.
import { TEAM, floorAt } from './arena.js?v=1dd6ce4dcae6';
import { createFigure as boxFigure } from './fighters.js?v=1dd6ce4dcae6';
import { createLooks } from './looks.js?v=1dd6ce4dcae6';

// Four people a team. Their heads and hair are not drawn: the helmet replaces them.
const PEOPLE = [['boulevard', 'harbor', 'riviera', 'marina'], ['midnight', 'coast', 'garden', 'sunset']];
const HEIGHT = 180;                       // cm (the stock people)
// A real look is about twenty draws; eight on screen would double the match's draw calls. The parts that never show at game
// distances are left out, the face's small parts are drawn only close up, and only the skin casts a shadow (with the armour).
const DROP = /^(Skin details|Teeth|Tongue|Eyelashes|Silver|Gold|Rose gold|Pearl.*|Earring.*|.*band|.*cord|.*sole|.*fleece|.*seams|.*stitch.*)$/i, FACE = /^(Eyes|Eyebrows|Mouth|Hair.* shell \d+)$/i, NEAR = 9;
const TALL = 1.8;                         // m: every real look is scaled to this, so builds never move the hit shapes
const HAIRY = /hair|lash|brow|eye|teeth|tongue|beard|mustache/i;   // parts left out when the armour is fitted to the body                       // cm: puts the helmet's centre on the head the game hits (1.68 m)
const MAX_RAGDOLLS = 4, SLEEP_AFTER = 2.5;
// How hard a killing blow throws a body (m/s), by what did it.
const BLOW = { warden: 1.6, stinger: 1.4, lancer: 1.8, breach: 5.2, halflight: 3.6, hornet: 1.2, vesper: 1.5, quill: 2, maul: 3, sentry: 2.6, drifter: 3.2, cleaver: 5.8, frag: 6, melee: 4.2, back: 3.4, pound: 6, charge: 5.5 };
const LENGTH = { warden: .32, stinger: .5, lancer: .78, breach: .82, halflight: 1.15, hornet: .36, vesper: .6, quill: .3, maul: .36, sentry: .95, drifter: 1.0, cleaver: .55 };
const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

export function install(ctx) {
  const T = ctx.THREE, C = window.GardenCharacter, R = window.GardenCharacterRocketbox, A = window.GardenAnim, M = window.GardenCharacterMotion;
  const looks = createLooks(ctx); ctx.looks = looks; ctx.ownLookRecord = looks.record;
  let araMode = false;                     // the fighters are real Eden looks (otherwise the stock people)
  const bodies = new Map(), live = [];     // live: ragdolls still in the physics world, oldest first
  const stats = { frames: 0, poseMs: 0, poseMax: 0, posed: 0, frameMs: 0 };
  let ready = false, failed = false, jolt = null, ragdollModule = null, statics = [], staticKey = null, frameNo = 0, lastTime = null;

  // ---------------------------------------------------------------- materials, shared per team
  const mats = [0, 1].map(t => ({
    plate: new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .35, side: T.DoubleSide, emissive: TEAM[t].color, emissiveIntensity: .03 }),
    lit: new T.MeshBasicMaterial({ color: TEAM[t].color, side: T.DoubleSide, toneMapped: false }),
  }));
  // Armour that reads as a solid thing against any wall: shaded by which way a plate faces (lit from above, darker
  // underneath), an edge light in the team's colour that grows with distance, and lit by flashes and blasts (ctx.fx.lights).
  // No lights are added; `?rim=0` leaves the plain material for comparison.
  if (!/[?&]rim=0\b/.test(location.search)) mats.forEach((m, t) => {
    const rim = { value: new T.Color(TEAM[t].color) }, L = ctx.fx?.lights;
    m.plate.roughness = .38; m.plate.metalness = .28;
    m.plate.onBeforeCompile = sh => {
      sh.uniforms.blRim = rim; if (L) Object.assign(sh.uniforms, L.uniforms);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vBlUp;varying vec3 vBlW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvBlW=(modelMatrix*vec4(transformed,1.)).xyz;vBlUp=normalize((vec4(transformedNormal,0.)*viewMatrix).xyz).y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vBlUp;varying vec3 vBlW;uniform vec3 blRim;' + (L ? L.glsl : ''))
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat blFace=gl_FrontFacing?vBlUp:-vBlUp;diffuseColor.rgb*=mix(.55,1.06,smoothstep(-.85,.75,blFace));')
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        {float f=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.),far=smoothstep(6.,40.,length(vViewPosition));
         totalEmissiveRadiance+=blRim*f*(.3+.5*far)+blRim*.035*far;${L ? 'totalEmissiveRadiance+=diffuseColor.rgb*fxLight(vBlW)*.6;' : ''}}`);
    };
    m.plate.customProgramCacheKey = () => 'bl-plate' + (L ? 'L' : '');
  });
  const hidden = new T.MeshBasicMaterial({ visible: false });
  const suits = new Map();                 // a character's clothes, darkened to an undersuit
  function suit(source) {
    let m = suits.get(source);
    if (!m) { m = source.clone(); m.color.setRGB(.11, .12, .14); m.onBeforeCompile = source.onBeforeCompile; m.customProgramCacheKey = source.customProgramCacheKey; m.userData.shared = true; suits.set(source, m); }
    return m;
  }
  const poleMat = new T.MeshStandardMaterial({ color: 0xd8d4cb, roughness: .4, metalness: .5 });
  const clothMat = new T.MeshStandardMaterial({ color: 0xfff1d6, side: T.DoubleSide, emissive: 0xfff1d6, emissiveIntensity: .45 });
  const poleGeo = new T.CylinderGeometry(.022, .022, 2.1, 8), clothGeo = new T.PlaneGeometry(.66, .42);
  const shellGeo = new T.CapsuleGeometry(.42, 1.05, 6, 14);

  // ---------------------------------------------------------------- warmth of the suit under the armour
  // Hands and neck run hottest, then the joints; marked once on the person's own mesh, from its bind pose.
  const bodyMeshes = person => person.root.children.filter(o => o.isSkinnedMesh && o.name !== 'Armour');
  function markHeat(person) { const list = bodyMeshes(person); for (const m of araMode ? list : list.slice(0, 1)) markGeo(person, m.geometry); }
  function markGeo(person, geo) {
    if (geo.attributes.aHeat) return;
    const bones = person.skeleton.bones, pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, heat = new Float32Array(pos.count), v = new T.Vector3();
    const joints = ['upperarm01', 'lowerarm01', 'upperleg01', 'lowerleg01'].flatMap(n => ['.L', '.R'].map(s => {
      const e = person.skeleton.boneInverses[bones.findIndex(b => b.name === n + s)]?.elements; return e && new T.Vector3(-e[12], -e[13], -e[14]); })).filter(Boolean);
    for (let i = 0; i < pos.count; i++) {
      let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } }
      const name = bones[best].name;
      if (/^(wrist|finger|thumb|index|middle|ring|pinky|metacarpal|neck)/.test(name)) { heat[i] = 1; continue; }
      v.fromBufferAttribute(pos, i); let near = 9; for (const j of joints) near = Math.min(near, v.distanceTo(j));
      heat[i] = .72 + .22 * Math.max(0, Math.min(1, (.16 - near) / .09));
    }
    geo.setAttribute('aHeat', new T.BufferAttribute(heat, 1));
  }

  // ---------------------------------------------------------------- armour
  // Built in the character's bind space, fitted to that person's own mesh, and skinned one bone per piece, so a whole
  // suit is two draws (plates and lit strips).
  // The vertices the armour is fitted to: the stock person's one body, or a real look's (its parts share one vertex buffer,
  // so each buffer is read once), in 1.8 m units: `U` is how many model units a real look has to the stock person's metre.
  function fitSource(person, U) {
    const list = bodyMeshes(person);
    if (!araMode) { const g = list[0].geometry; return { pos: g.attributes.position, si: g.attributes.skinIndex, sw: g.attributes.skinWeight, headTop: null }; }
    const geos = [...new Set(list.map(m => m.geometry))], n = geos.reduce((t, g) => t + g.attributes.position.count, 0), P = new Float32Array(n * 3), I = new Float32Array(n * 4), W = new Float32Array(n * 4);
    const headBone = person.skeleton.bones.findIndex(b => b.name === 'head'); let o = 0, headTop = -9;
    for (const g of geos) {
      const a = g.attributes;
      for (let i = 0; i < a.position.count; i++) {
        if (a.aHair && a.aHair.getY(i) >= .99) continue;   // hair: the armour fits the body under it
        let best = 0, bw = -1;
        for (let k = 0; k < 4; k++) { const w = a.skinWeight.getComponent(i, k); if (w > bw) { bw = w; best = a.skinIndex.getComponent(i, k); } I[o * 4 + k] = a.skinIndex.getComponent(i, k); W[o * 4 + k] = w; }
        for (let k = 0; k < 3; k++) P[o * 3 + k] = a.position.getComponent(i, k) / U;
        if (best === headBone && P[o * 3 + 1] > headTop) headTop = P[o * 3 + 1];
        o++;
      }
    }
    return { pos: new T.BufferAttribute(P.subarray(0, o * 3), 3), si: new T.BufferAttribute(I.subarray(0, o * 4), 4), sw: new T.BufferAttribute(W.subarray(0, o * 4), 4), headTop };
  }
  // Hair under the cap: a real look's hair (bake.js keeps it) is pressed in under the cap, as a helmet would press it: above
  // the cap's rim it goes inside the cap; just below the rim it is drawn in towards the head, less and less further down, so
  // a fringe, the sides and long hair still hang free and big hair never stands out round the rim like a hat's brim. Done
  // once per baked geometry (both teams wear one look's geometry), in its own bind space, in the cap's ellipsoid units.
  const RIM = Math.cos(Math.PI * .3);
  const soft = (r, a, top) => r <= a ? r : a + (top - a) * (1 - Math.exp(-(r - a) / (top - a)));
  function tuck(geo, c, U, RX, RY, RZ) {
    const h = geo.attributes.aHair, p = geo.attributes.position; if (!h || geo.userData.tucked) return; geo.userData.tucked = true;
    for (let i = 0; i < p.count; i++) {
      if (h.getY(i) < .99) continue;
      let x = (p.getX(i) / U - c.x) / RX, y = (p.getY(i) / U - c.y) / RY, z = (p.getZ(i) / U - c.z) / RZ;
      const r = Math.hypot(x, y, z); if (r < 1e-4) continue;
      if (y / r >= RIM) { const s = soft(r, .86, .98) / r; x *= s; y *= s; z *= s; }
      else {
        const below = RIM * r - y, k = Math.max(0, 1 - below / 1.6), w = Math.hypot(x, z);
        if (k > 0 && w > 1e-4) { const s = 1 + (soft(w, .9, 1.12) / w - 1) * k; x *= s; z *= s; }
      }
      p.setXYZ(i, (c.x + x * RX) * U, (c.y + y * RY) * U, (c.z + z * RZ) * U);
    }
    p.needsUpdate = true;
  }
  function buildArmour(person, team, lodGeos = []) {
    const U = araMode ? (person.height || 1.75) / TALL : 1, bones = person.skeleton.bones, { pos, si, sw, headTop } = fitSource(person, U);
    const index = new Map(bones.map((b, i) => [b.name, i]));
    const J = name => { const e = person.skeleton.boneInverses[index.get(name)].elements; return new T.Vector3(-e[12], -e[13], -e[14]).multiplyScalar(1 / U); };
    const plates = [], lights = [], col = new T.Color(), v = new T.Vector3();
    const TEAMC = new T.Color(TEAM[team].color).multiplyScalar(.82), DARK = new T.Color(0x1c1f25), PALE = new T.Color(0xb9b5ab);
    // aHeat: how warm each piece reads through a thermal scope (thermal.js): plates cooler than the suit under them.
    function put(list, bone, g, color, heat = color === DARK ? .66 : color === PALE ? .64 : color === null ? .7 : .57) {
      const n = g.attributes.position.count, idx = new Uint16Array(n * 4), w = new Float32Array(n * 4), c = new Float32Array(n * 3), b = index.get(bone);
      col.copy(color || TEAMC);
      for (let i = 0; i < n; i++) { idx[i * 4] = b; w[i * 4] = 1; c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(idx, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4)); g.setAttribute('color', new T.BufferAttribute(c, 3));
      g.setAttribute('aHeat', new T.BufferAttribute(new Float32Array(n).fill(heat), 1));
      g.deleteAttribute('uv'); list.push(g);
    }
    // How far the body reaches front and back at a height (near the middle).
    function torso(y, half = .13) {
      let zf = -9, zb = 9, wide = 0;
      for (let i = 0; i < pos.count; i++) {
        if (Math.abs(pos.getY(i) - y) > .035) continue; const x = pos.getX(i), z = pos.getZ(i), ax = Math.abs(x);
        if (ax < half) { if (z > zf) zf = z; if (z < zb) zb = z; }
        if (ax < .24 && ax > wide) wide = ax;
      }
      return zf < zb ? { zc: 0, rz: .12, rx: .17 } : { zc: (zf + zb) / 2, rz: (zf - zb) / 2, rx: Math.min(.2, wide || .17) };
    }
    // The radius of a limb a part of the way from one joint to the next.
    function girth(a, b, t, names) {
      const ids = names.map(n => index.get(n)), d = b.clone().sub(a), len2 = d.lengthSq(), found = [];
      for (let i = 0; i < pos.count; i++) {
        let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } }
        if (!ids.includes(best)) continue; v.fromBufferAttribute(pos, i).sub(a); const u = v.dot(d) / len2; if (Math.abs(u - t) > .12) continue;
        found.push(v.addScaledVector(d, -u).length());
      }
      found.sort((x, y) => x - y); return found.length ? Math.min(.14, found[Math.floor(found.length * .9)]) : .06;
    }
    // A curved plate round a limb: from t0 to t1 along the bone, facing `face`, wrapping `wrap` radians either side.
    const down = new T.Vector3(0, -1, 0), q = new T.Quaternion(), q2 = new T.Quaternion(), fwd = new T.Vector3(), want = new T.Vector3();
    function limbPlate(list, bone, a, b, names, t0, t1, face, wrap, color, lift = .014) {
      const axis = b.clone().sub(a), len = axis.length(); axis.normalize();
      const r0 = girth(a, b, t0 + .08, names) + lift, r1 = girth(a, b, t1 - .08, names) + lift;
      const g = new T.CylinderGeometry(r0, r1, len * (t1 - t0), 12, 1, true, -wrap, wrap * 2);
      q.setFromUnitVectors(down, axis); fwd.set(0, 0, 1).applyQuaternion(q); want.copy(face).addScaledVector(axis, -face.dot(axis)).normalize();
      let ang = fwd.angleTo(want); if (fwd.clone().cross(want).dot(axis) < 0) ang = -ang;
      q.premultiply(q2.setFromAxisAngle(axis, ang)); g.applyQuaternion(q);
      const mid = a.clone().addScaledVector(axis, len * (t0 + t1) / 2); g.translate(mid.x, mid.y, mid.z); put(list, bone, g, color);
    }
    // A curved band round the torso between two heights, centred on the front (a = 0) or the back (a = PI).
    function torsoPlate(list, bone, y0, y1, at, wrap, color, lift = .018, narrow = 1) {
      const top = torso(y1), bot = torso(y0), h = y1 - y0;
      const g = new T.CylinderGeometry(1, 1, h, 16, 1, true, at - wrap, wrap * 2), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const k = p.getY(i) / h + .5, s = bot.rx + (top.rx - bot.rx) * k, d = bot.rz + (top.rz - bot.rz) * k, zc = bot.zc + (top.zc - bot.zc) * k;
        p.setXYZ(i, p.getX(i) * (s + lift) * (k > .5 ? 1 : narrow), (y0 + y1) / 2 + p.getY(i), zc + p.getZ(i) * (d + lift));
      }
      g.computeVertexNormals(); put(list, bone, g, color);
    }
    const box = (list, bone, w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0, heat) => { const g = new T.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); g.translate(x, y, z); put(list, bone, g, color, heat); };

    const shoulderY = J('upperarm01.L').y, waistY = J('spine03').y, hipY = J('upperleg01.L').y, neck = J('neck01'), head = J('head');
    const Z = new T.Vector3(0, 0, 1), OUT = [new T.Vector3(1, .25, .15).normalize(), new T.Vector3(-1, .25, .15).normalize()];
    // Chest, back, belly and belt.
    torsoPlate(plates, 'spine01', shoulderY - .17, shoulderY + .015, 0, 1.25, TEAMC, .026, .86);
    torsoPlate(plates, 'spine01', shoulderY - .2, shoulderY + .02, Math.PI, 1.15, TEAMC, .03, .85);
    torsoPlate(plates, 'spine02', shoulderY - .29, shoulderY - .18, 0, 1.05, DARK, .02);
    torsoPlate(plates, 'spine03', waistY - .02, waistY + .07, 0, 1, PALE, .018);
    torsoPlate(plates, 'root', hipY + .01, hipY + .085, 0, Math.PI, DARK, .022);
    const chest = torso(shoulderY - .09), back = torso(shoulderY - .1), zBack = back.zc - back.rz - .03;
    box(plates, 'spine01', .2, .24, .07, 0, shoulderY - .1, zBack - .03, DARK);                       // power pack
    box(lights, 'spine01', .045, .2, .012, 0, shoulderY - .09, zBack - .07, null);                    // its strip, seen from behind
    for (const s of [-1, 1]) box(lights, 'spine01', .13, .032, .014, s * .058, shoulderY - .085 + .012, chest.zc + chest.rz + .045, null, 0, s * .28, s * .42);   // chest chevron
    // Gorget: covers the neck up to the helmet.
    const collar = new T.CylinderGeometry(.068, .1, Math.max(.06, head.y - neck.y + .05), 14, 1, true); collar.translate(0, (neck.y + head.y) / 2 + .005, (neck.z + head.z) / 2); put(plates, 'neck01', collar, DARK, .96);
    // Limbs.
    for (const [i, s] of ['L', 'R'].entries()) {
      const side = i ? -1 : 1, sh = J('upperarm01.' + s), el = J('lowerarm01.' + s), wr = J('wrist.' + s), hp = J('upperleg01.' + s), kn = J('lowerleg01.' + s), ft = J('foot.' + s);
      const pad = new T.SphereGeometry(.098, 14, 8, 0, Math.PI * 2, 0, Math.PI * .52); pad.scale(1.02, .95, 1.12); pad.rotateZ(-side * .62); pad.translate(sh.x + side * .022, sh.y + .012, sh.z); put(plates, 'upperarm01.' + s, pad, TEAMC);
      const rim = new T.TorusGeometry(.094, .009, 5, 18, Math.PI * 1.1); rim.rotateY(Math.PI / 2); rim.rotateX(-.05 * Math.PI); rim.scale(1, .9, 1.1); rim.rotateZ(-side * .62); rim.translate(sh.x + side * .055, sh.y + .03, sh.z); put(lights, 'upperarm01.' + s, rim, null);
      limbPlate(plates, 'upperarm01.' + s, sh, el, ['upperarm01.' + s], .34, .82, OUT[i], 1.5, DARK);
      limbPlate(plates, 'lowerarm01.' + s, el, wr, ['lowerarm01.' + s], .16, .92, OUT[i], 2.2, TEAMC, .017);
      limbPlate(plates, 'upperleg01.' + s, hp, kn, ['upperleg01.' + s], .2, .84, new T.Vector3(side * .45, 0, 1).normalize(), 1.35, TEAMC, .016);
      limbPlate(plates, 'lowerleg01.' + s, kn, ft, ['lowerleg01.' + s], .08, .9, Z, 1.6, TEAMC, .016);
      limbPlate(plates, 'lowerleg01.' + s, kn, ft, ['lowerleg01.' + s], .14, .86, new T.Vector3(0, 0, -1), 1.1, DARK, .012);
      const knee = new T.SphereGeometry(.052, 10, 8, 0, Math.PI * 2, 0, Math.PI * .5); knee.rotateX(Math.PI / 2); knee.scale(1, 1.15, .8); knee.translate(kn.x, kn.y, kn.z + girth(kn, ft, .05, ['lowerleg01.' + s])); put(plates, 'lowerleg01.' + s, knee, DARK);
      box(plates, 'foot.' + s, .125, .085, .2, ft.x, ft.y - .03, ft.z + .045, DARK);
      box(plates, 'foot.' + s, .1, .03, .1, ft.x, ft.y + .02, ft.z + .08, TEAMC, .2);
    }
    // Helmet: one shell over the whole head, a jaw guard, one narrow lit visor, and the team's own crest.
    const c = new T.Vector3(head.x, head.y + .083, head.z + .022);
    if (headTop !== null && headTop > -9) c.y += Math.max(-.07, Math.min(.03, headTop - (head.y + .223)));   // a real head: the cap sits on its own skull
    const RX = .122, RY = .14, RZ = .142;
    // The stock people wear a full shell and a visor; a real look keeps its own face and hair: a cap and the team's crest on it, so
    // the colours and the crest still read from far away.
    const open = araMode, lift = open ? .085 : 0;
    if (open) for (const g of new Set([...bodyMeshes(person).map(m => m.geometry), ...lodGeos])) tuck(g, c, U, RX, RY, RZ);
    if (!open) { const shell = new T.SphereGeometry(1, 22, 16); shell.scale(RX, RY, RZ); shell.translate(c.x, c.y, c.z); put(plates, 'head', shell, PALE); }
    const cap = new T.SphereGeometry(1.045, 22, 8, 0, Math.PI * 2, 0, Math.PI * (open ? .3 : .34)); cap.scale(RX, RY, RZ); cap.translate(c.x, c.y, c.z); put(plates, 'head', cap, TEAMC);
    if (!open) { const jaw = new T.CylinderGeometry(1.06, .82, .075, 18, 1, true, -1.75, 3.5); jaw.scale(RX, 1, RZ); jaw.translate(c.x, c.y - .075, c.z + .004); put(plates, 'head', jaw, DARK, .82); }
    if (!open) {
      const frame = new T.CylinderGeometry(1.028, 1.028, .062, 22, 1, true, -1.25, 2.5); frame.scale(RX, 1, RZ); frame.translate(c.x, c.y + .004 + lift, c.z); put(plates, 'head', frame, DARK);
    const visor = new T.CylinderGeometry(1.05, 1.05, .026, 22, 1, true, -1.05, 2.1); visor.scale(RX, 1, RZ); visor.translate(c.x, c.y + .006 + lift, c.z); put(lights, 'head', visor, null, 1);
    }
    if (team === 0) {
      // EMBER: one tall blade running front to back.
      const fin = new T.Shape(); fin.moveTo(-.13, .1); fin.lineTo(-.09, .2); fin.lineTo(.05, .215); fin.lineTo(.115, .12); fin.lineTo(.02, .12);
      const g = new T.ExtrudeGeometry(fin, { depth: .022, bevelEnabled: false }); g.translate(0, 0, -.011); g.rotateY(-Math.PI / 2); g.translate(c.x, c.y, c.z);
      g.setIndex([...Array(g.attributes.position.count).keys()]); put(plates, 'head', g, TEAMC);
      box(lights, 'head', .03, .012, .11, c.x, c.y + .217, c.z - .02, null, -.1);
    } else {
      // TIDE: two swept-back fins, one over each ear.
      for (const s of [-1, 1]) {
        const fin = new T.Shape(); fin.moveTo(.04, .02); fin.lineTo(-.07, .06); fin.lineTo(-.2, .21); fin.lineTo(-.085, .0);
        const g = new T.ExtrudeGeometry(fin, { depth: .02, bevelEnabled: false }); g.translate(0, 0, -.01); g.rotateY(-Math.PI / 2); g.rotateZ(-s * .22); g.translate(c.x + s * (RX + .006), c.y, c.z);
        g.setIndex([...Array(g.attributes.position.count).keys()]); put(plates, 'head', g, TEAMC);
        box(lights, 'head', .018, .07, .018, c.x + s * (RX + .038), c.y + .15, c.z - .14, null, -.7);
      }
    }
    if (U !== 1) for (const g of [...plates, ...lights]) g.scale(U, U, U);                           // back to the model's own units
    const merge = window.ShowroomBufferGeometryUtils.mergeGeometries;
    const a = merge(plates), b = merge(lights), both = merge([a, b], true);
    for (const g of [...plates, ...lights, a, b]) g.dispose();
    const mesh = new T.SkinnedMesh(both, [mats[team].plate, mats[team].lit]); mesh.name = 'Armour'; mesh.frustumCulled = false; mesh.castShadow = true;
    person.root.add(mesh); mesh.bind(person.skeleton, new T.Matrix4());
    return mesh;
  }

  // ---------------------------------------------------------------- one seat
  const tmp = { a: new T.Vector3(), b: new T.Vector3(), c: new T.Vector3(), d: new T.Vector3(), e: new T.Vector3(), f: new T.Vector3(), aim: new T.Vector3(), vel: new T.Vector3(), dir: new T.Vector3(), mid: new T.Vector3(), end: new T.Vector3(), bend: new T.Vector3(), from: new T.Vector3(), to: new T.Vector3(), q1: new T.Quaternion(), q2: new T.Quaternion(), qy: new T.Quaternion() };
  const UP = new T.Vector3(0, 1, 0), RIGHT = new T.Vector3(1, 0, 0);
  function turnBone(bone, origin, from, to) {
    tmp.from.subVectors(from, origin).normalize(); tmp.to.subVectors(to, origin).normalize(); tmp.q1.setFromUnitVectors(tmp.from, tmp.to);
    bone.getWorldQuaternion(tmp.q2).premultiply(tmp.q1); bone.parent.getWorldQuaternion(tmp.q1).invert(); bone.quaternion.copy(tmp.q1.multiply(tmp.q2)); bone.updateMatrixWorld(true);
  }
  function worldTurn(bone, axis, angle) {
    bone.updateWorldMatrix(true, false); bone.getWorldQuaternion(tmp.q2).premultiply(tmp.q1.setFromAxisAngle(axis, angle));
    bone.parent.getWorldQuaternion(tmp.q1).invert(); bone.quaternion.copy(tmp.q1.multiply(tmp.q2)); bone.updateMatrixWorld(true);
  }
  // Turn a hand so the fingers run along `fingers` and the thumb side faces `across`, whatever the arm is doing.
  const mA = new T.Matrix4(), bx = new T.Vector3(), by = new T.Vector3(), bz = new T.Vector3();
  function basisOf(f, a, out) { bx.copy(f).normalize(); bz.crossVectors(bx, a).normalize(); by.crossVectors(bz, bx); return out.setFromRotationMatrix(mA.makeBasis(bx, by, bz)); }
  function setHand(bone, bind, fingers, across) {
    basisOf(fingers, across, tmp.q2).multiply(bind); bone.parent.getWorldQuaternion(tmp.q1).invert(); bone.quaternion.copy(tmp.q1.multiply(tmp.q2)); bone.updateMatrixWorld(true);
  }
  // Two-bone reach: the elbow goes out towards `pole`, the wrist onto `target`.
  function reach(upper, lower, wrist, target, pole) {
    const a = upper.getWorldPosition(tmp.a), b = lower.getWorldPosition(tmp.b), c = wrist.getWorldPosition(tmp.c);
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c), dir = tmp.dir.subVectors(target, a), d = Math.max(Math.abs(l1 - l2) + 1e-4, Math.min(dir.length(), (l1 + l2) * .999)); dir.normalize();
    const cos = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), sin = Math.sqrt(Math.max(0, 1 - cos * cos));
    tmp.bend.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    tmp.mid.copy(a).addScaledVector(dir, l1 * cos).addScaledVector(tmp.bend, l1 * sin); turnBone(upper, a, b, tmp.mid);
    lower.getWorldPosition(b); wrist.getWorldPosition(c); tmp.end.copy(a).addScaledVector(dir, d); turnBone(lower, b, c, tmp.end);
  }

  function createBody(team, seat) {
    const root = new T.Group(), box = boxFigure(T, team); root.add(box.root);
    // The shield shell: fx.js's rippling one when that part is there, else a plain flash.
    const shell = new T.Mesh(shellGeo, ctx.fx ? ctx.fx.shieldMaterial(team) : new T.MeshBasicMaterial({ color: TEAM[team].color, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
    shell.position.y = .95; shell.visible = false; shell.userData.heat = 0; root.add(shell);
    const st = { fighter: null, gun: undefined, shell: 0, dead: false, near: true, deadAt: 0, poseYaw: 0, wait: 0, swing: 0, strike: 0, throwing: 0, reload: 0, reloadFor: 0, fired: -9, kick: 0, pitch: 0, last: new T.Vector3(), double: false, air: 0, sliding: 0, crouch: 0, deadPos: new T.Vector3(), deadYaw: 0 };
    const guns = new Map(), faces = []; let person = null, motion = null, lod = null, rag = null, ragLive = false, joints = null, flag = null, reachL = .55;
    const held = () => st.gun && st.gun !== 'flag' ? gunWrap(st.gun) : null;

    function gunWrap(kind) {
      let w = guns.get(kind);
      if (!w) {
        w = new T.Group(); w.userData.heat = .22; const g = ctx.gunMesh(T, kind, 1, team); g.rotation.y = Math.PI; g.position.set(0, .09, -.075); g.traverse(o => { o.castShadow = true; o.raycast = () => {}; });
        w.add(g); w.userData.length = g.userData.length || LENGTH[kind] || .5; w.visible = false; guns.set(kind, w);
      }
      return w;
    }
    function showGun() {
      if (!motion) return;
      const w = held();
      motion.hold(w, ctx.WEAPONS?.[st.gun]?.grip === 'pistol' ? 'pistol' : w ? 'rifle' : null);
      for (const [k, o] of guns) { if (!o.parent) root.add(o); o.visible = k === st.gun && !st.dead; }
      if (flag) flag.visible = st.gun === 'flag' && !st.dead;
      if (st.gun !== 'flag') motion.touch('R', null, null, 0);
    }
    function setGun(kind) {
      if (kind === st.gun) return; st.gun = kind; box.setGun(kind);
      if (person) showGun();
    }
    // The person arrives: fit the armour, hide the face behind the helmet, make the ragdoll.
    // `what` is a stock person's id, or { def } for a real look (an Eden character's appearance, already built by the worker).
    function load(what) {
      if (what.def) {
        person = C.create(T, what.def); if (person.characterId !== 'ara3d') throw Error('look not ready');
        // Every look stands 1.8 m tall: different builds change how a person is drawn, never where they are hit.
        const k = TALL / (person.height || 1.75); person.root.scale.setScalar(k); person.root.userData.baseScale = k;
        const first = new Map(), entry = window.BTRAra.cached(what.def);
        // A baked look is one mesh with two levels of detail: the coarse one is drawn beyond about 15 m.
        if (entry?.baked) { const mesh = bodyMeshes(person)[0]; if (mesh) { lod = { mesh, geos: entry.lods, far: false }; markGeo(person, entry.lods[1]); } }
        for (const m of bodyMeshes(person)) {
          const part = m.material.name || '';
          m.castShadow = part === 'Skin' || part === 'Baked'; if (DROP.test(part)) { m.visible = false; continue; }
          // Two parts of one material (the legs of the trousers, a pair of boots) are one draw: their triangles together.
          const key = part + '|' + m.material.color?.getHex(), one = first.get(key);
          if (one && !m.material.transparent && one.geometry.index && m.geometry.index && one.geometry.index.count + m.geometry.index.count < 65536) {
            const a = one.geometry.index.array, b = m.geometry.index.array, all = new Uint16Array(a.length + b.length); all.set(a); all.set(b, a.length);
            const g = new T.BufferGeometry(); for (const k of Object.keys(one.geometry.attributes)) g.setAttribute(k, one.geometry.attributes[k]); g.setIndex(new T.BufferAttribute(all, 1)); g.userData.shared = true;
            one.geometry = g; m.visible = false; continue;
          }
          first.set(key, m); if (FACE.test(part)) faces.push(m);
        }
      } else {
        person = C.create(T, { character: what, height: HEIGHT, weight: 76, build: .45, shoulders: 1.04, waist: 1, hips: 1, legLength: 1 });
        const skin = person.root.children.find(o => o.isSkinnedMesh);
        // The set this person draws with: clothes darkened, head and hair left out.
        skin.material = skin.material.map(m => / body$/.test(m.name) ? suit(m) : hidden); skin.onBeforeRender = () => {}; skin.castShadow = true;
      }
      motion = person.motion;
      for (const o of person.root.children) if (o.name === 'Blob shadow') o.visible = false;
      root.add(person.root); person.root.updateMatrixWorld(true);
      markHeat(person); buildArmour(person, team, lod ? lod.geos : []);
      const b = person.byName;
      // How each hand lies in the bind pose (rig bones rest unrotated, so this is read straight from the joints).
      const at = n => { const e = person.skeleton.boneInverses[person.skeleton.bones.indexOf(b[n])].elements; return new T.Vector3(-e[12], -e[13], -e[14]); };
      const bind = s => b['index1.' + s] && b['pinky1.' + s] && b['middle1.' + s] ? basisOf(at('middle1.' + s).sub(at('wrist.' + s)), at('index1.' + s).sub(at('pinky1.' + s)), new T.Quaternion()).invert() : null;
      joints = { bindL: bind('L'), bindR: bind('R'), head: b.head, waist: b.spine03, upL: b['upperarm01.L'], loL: b['lowerarm01.L'], wrL: b['wrist.L'], upR: b['upperarm01.R'], loR: b['lowerarm01.R'], wrR: b['wrist.R'], chest: b.spine01, neck: b.neck01, spine: b.spine02,
        thighL: b['upperleg01.L'], shinL: b['lowerleg01.L'], footL: b['foot.L'], thighR: b['upperleg01.R'], shinR: b['lowerleg01.R'], footR: b['foot.R'] };
      reachL = (joints.upL.getWorldPosition(tmp.a).distanceTo(joints.loL.getWorldPosition(tmp.b)) + tmp.b.distanceTo(joints.wrL.getWorldPosition(tmp.c)));
      person.root.userData.heat = 1; flag = new T.Group(); flag.visible = false; flag.userData.heat = .22; const pole = new T.Mesh(poleGeo, poleMat); pole.position.y = 1.35; pole.castShadow = true; const cloth = new T.Mesh(clothGeo, clothMat); cloth.position.set(-.34, 2.16, 0); flag.add(pole, cloth); flag.position.set(-.3, 0, .24); person.root.add(flag);
      box.root.visible = false;
      if (jolt && !araMode) makeRagdoll();      // real looks get theirs when they take a seat (bind), not all eighteen at load
      showGun(); motion.update(1 / 60, { velocity: tmp.vel.set(0, 0, 0) });
    }
    function makeRagdoll() {
      if (rag || !person) return;
      try { rag = ragdollModule.createRagdoll(jolt, T, person, { groupId: seat + 1 }); } catch (e) { console.warn('[breakline] ragdoll', e); }
    }

    function hit(shieldUp, info) {
      st.shell = shieldUp ? 1 : 0; box.hit(shieldUp && !person);
      if (shieldUp && ctx.fx) { shell.visible = true; ctx.fx.shieldHit(shell); }
      if (!motion || st.dead || info?.killed || !info?.dir) return;
      const heavy = info.amount > 45;
      tmp.d.set(info.dir[0], 0, info.dir[1]);
      motion.hit(tmp.d, heavy ? 1.3 : .7, { zone: info.head ? 'head' : 'chest', fall: false });
    }

    function freeze() {
      if (!ragLive) return; rag.apply(); rag.end(); ragLive = false; const i = live.indexOf(api); if (i >= 0) live.splice(i, 1);
    }
    function kill(dir, info) {
      st.dead = true; shell.visible = false; st.shell = 0;
      box.kill(dir);
      if (!person) return;
      const f = st.fighter;
      let dx = info?.dir?.[0], dz = info?.dir?.[1];
      if (dx === undefined && info?.by && info.by !== f) { dx = f.x - info.by.x; dz = f.z - info.by.z; }
      if (dx === undefined) { dx = -Math.sin(f.yaw) * dir; dz = -Math.cos(f.yaw) * dir; }
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      // Pose where they stand right now (the player's own body is never posed while alive), then hand it to physics.
      const yaw = st.double ? root.rotation.y : f.yaw;
      if (!st.double) root.position.set(f.x, f.y, f.z); root.rotation.y = 0; person.root.rotation.y = yaw; st.poseYaw = yaw; root.updateMatrixWorld(true);
      motion.update(1 / 120, { velocity: tmp.vel.set(st.double ? 0 : f.vx || 0, 0, st.double ? 0 : f.vz || 0) });
      st.deadPos.copy(root.position);
      for (const o of guns.values()) o.visible = false;
      if (flag) flag.visible = false;
      const force = BLOW[info?.kind] || BLOW[info?.weapon] || 1.6;
      // At most four ragdolls at once. A body that has had time to fall is put to sleep to make room; if all four are
      // still falling (one blast, many down) this one plays the recorded death instead, so nobody freezes upright.
      if (rag && live.length >= MAX_RAGDOLLS && (ctx.game.timeIn || 0) - live[0].st.deadAt > 1) live[0].freeze();
      st.canned = 0;
      if (rag && live.length < MAX_RAGDOLLS) {
        const lift = force > 3 ? force * .28 : 0;
        rag.start({ velocity: st.double ? { x: 0, y: 0, z: 0 } : { x: (f.vx || 0) * .8, y: f.launch ? 1 : 0, z: (f.vz || 0) * .8 }, impulse: y => tmp.e.set(dx * force * Math.min(1.4, .35 + y * .6), lift + (info?.head && y > 1.4 ? .8 : 0), dz * force * Math.min(1.4, .35 + y * .6)) });
        ragLive = true; st.deadAt = ctx.game.timeIn || 0; live.push(api);
      } else {
        motion.hold(null); st.canned = A.duration('death') + .2; motion.play('death', { fade: .08, mask: 'full', arms: true, hold: true, speed: 1.15 });
      }
    }
    function revive() {
      if (ragLive) { rag.end(); ragLive = false; const i = live.indexOf(api); if (i >= 0) live.splice(i, 1); }
      if (st.dead && motion) motion.stop(null, 0);
      st.dead = false; st.fresh = true; st.shell = 0; shell.visible = false; st.kick = 0; st.strike = 0; st.throwing = 0; st.swing = 0; box.revive();   // fresh: posed on the next frame, however far
      if (person) showGun();
    }

    // How many frames between poses: near and on screen every frame, far or behind the camera less often.
    function interval() {
      const cam = ctx.camera, p = root.position, dx = p.x - cam.position.x, dy = p.y + 1 - cam.position.y, dz = p.z - cam.position.z, d = Math.hypot(dx, dy, dz);
      if (lod) { const far = d > (lod.far ? 13 : 16); if (far !== lod.far) { lod.far = far; lod.mesh.geometry = lod.geos[far ? 1 : 0]; } }
      if (faces.length && (d < NEAR) !== st.near) { st.near = d < NEAR; for (const o of faces) o.visible = st.near; }
      const m = cam.matrixWorld.elements, ahead = d < 3 ? 1 : -(dx * m[8] + dy * m[9] + dz * m[10]) / d;
      let n = ahead < .25 ? 4 : d > 30 ? 3 : d > 14 ? 2 : 1;
      if (PHONE && d > 7) n++;
      return Math.min(4, n);
    }

    function update(dt, opts) {
      st.shell = Math.max(0, st.shell - dt * 3.2);
      if (shell.material.uniforms) { if (shell.visible) shell.visible = ctx.fx.shieldStep(shell, dt); } else { shell.visible = st.shell > .01; shell.material.opacity = st.shell * .45; }
      if (!person) { box.update(dt, opts); return; }
      if (st.dead) {
        root.position.copy(st.deadPos); root.rotation.y = 0;
        if (st.canned > 0) { st.canned -= dt; motion.airborne(false); motion.crouch(0); motion.update(Math.min(dt, .05), { velocity: tmp.vel.set(0, 0, 0) }); }
        return;
      }
      const f = st.fighter, o = opts || {};
      // The player's own body is only drawn when thrown from the bay (or dead, above): nothing to pose otherwise.
      if (f === ctx.game.me && !f.launch && !st.double) return;
      // Events are caught every frame even when the pose is not.
      if (f.firedAt !== st.fired) { if (f.firedAt > st.fired) st.kick = 1; st.fired = f.firedAt; }
      const sw = o.swing || 0; if (sw > st.swing + .2) { if (sw > .8) st.strike = 1; else st.throwing = 1; } st.swing = sw;
      st.wait += dt;
      const yaw = root.rotation.y, every = interval();
      if (!st.fresh && every > 1 && (frameNo + seat) % every) { person.root.rotation.y = st.poseYaw; root.rotation.y = yaw - st.poseYaw; return; }
      const step = Math.min(st.wait, .05); st.wait = 0; st.fresh = false;
      root.rotation.y = 0; person.root.rotation.y = yaw; st.poseYaw = yaw; root.updateMatrixWorld(true);

      let vx = f.vx || 0, vz = f.vz || 0;
      if (st.double) {
        const moved = st.last.distanceTo(root.position);
        vx = moved < 3 ? (root.position.x - st.last.x) / step : 0; vz = moved < 3 ? (root.position.z - st.last.z) / step : 0; st.last.copy(root.position);
      }
      const air = !!o.air, speed = o.speed || 0, crouch = o.crouch || 0, pitch = Math.max(-.9, Math.min(.9, o.pitch || 0));
      st.crouch += (crouch - st.crouch) * Math.min(1, step * 12);
      // A slide is a held crouch that glides: the recorded slide clip lies below the crouched body the game hits.
      const slide = !air && crouch > .6 && speed > 5.2;
      motion.airborne(air);
      motion.crouch(air ? .55 : crouch);
      const eye = root.position.y + 1.6 - st.crouch * .4, sinY = Math.sin(yaw), cosY = Math.cos(yaw), cp = Math.cos(pitch);
      tmp.aim.set(root.position.x + sinY * cp * 25, eye + Math.sin(pitch) * 25, root.position.z + cosY * cp * 25);
      motion.aimAt(tmp.aim);
      if (st.gun === 'flag') motion.touch('R', person.root.localToWorld(tmp.f.set(-.3, 1.18, .24)), null, 1, 'grab');
      // A bot's vx,vz are what it did last tick; a launch is a throw, not a run.
      motion.update(step, { velocity: tmp.vel.set(air || slide ? 0 : vx, 0, air || slide ? 0 : vz) });
      // Stay over the spot the game hits (an upright head over the feet): a crouched or running torso leans forward, so
      // the spine straightens until the helmet is back above it. Only bones move, so planted feet stay planted.
      if (!air) {
        root.updateMatrixWorld(true); joints.head.getWorldPosition(tmp.a);
        const ahead = (tmp.a.x - root.position.x) * sinY + (tmp.a.z - root.position.z) * cosY;
        const lean = Math.max(-.2, Math.min(.9, Math.atan2(ahead + .03, .55)));
        tmp.b.set(cosY, 0, -sinY);                        // the character's left: pitching about it leans forward
        worldTurn(joints.waist, tmp.b, -lean); worldTurn(joints.neck, tmp.b, lean * .7);
      }

      if (slide) {                                        // lead leg out along the floor, the other folded under
        const lx = cosY, lz = -sinY;
        const leg = (thigh, shin, foot, ahead, side) => {
          tmp.d.set(root.position.x + sinY * ahead + lx * side, root.position.y + .11, root.position.z + cosY * ahead + lz * side);
          tmp.end.set(sinY * .3 + lx * side, 1, cosY * .3 + lz * side);
          reach(thigh, shin, foot, tmp.d, tmp.c.copy(tmp.end));
        };
        leg(joints.thighR, joints.shinR, joints.footR, .68, -.1);
        leg(joints.thighL, joints.shinL, joints.footL, .06, .22);
      }

      const wrap = held();
      st.kick *= Math.exp(-step * 14);
      st.strike = Math.max(0, st.strike - step * 2.8); st.throwing = Math.max(0, st.throwing - step * 2.2);
      if (!wrap) return;
      const w = f.weapons[f.slot], pistol = ctx.WEAPONS?.[st.gun]?.grip === 'pistol';
      const reloading = w && w.reloading > 0 ? 1 : 0; st.reload += (reloading - st.reload) * Math.min(1, step * 12);
      const strike = Math.sin((1 - st.strike) * Math.PI) * (st.strike > 0 ? 1 : 0), throwing = st.throwing;
      // Shooter's stance: the chest turns the left shoulder forward (and whips round with a butt strike), the head stays
      // on the target.
      const turn = (pistol ? -.08 : -.34) - strike * .75;
      person.root.updateMatrixWorld(true);
      tmp.qy.setFromAxisAngle(UP, turn);
      joints.spine.quaternion.premultiply(tmp.qy); joints.neck.quaternion.premultiply(tmp.q1.copy(tmp.qy).invert());
      root.updateMatrixWorld(true);
      // The gun: held off the right shoulder where it is now (so it comes down with a crouch), pointing where they look.
      // Offsets: in from the shoulder, down, forward; lowered and tucked at a sprint.
      const lx = cosY, lz = -sinY;                        // the character's left
      const low = Math.min(1, Math.max(0, (speed - 5.8) / 1.2)), inward = pistol ? .14 : .08;
      const down_ = (pistol ? -.1 : -.17) - low * .14, ahead = (pistol ? .4 : .24) - low * .05;
      const fwdY = down_ * Math.cos(pitch) + ahead * Math.sin(pitch), fwdZ = ahead * Math.cos(pitch) - down_ * Math.sin(pitch);
      joints.upR.getWorldPosition(tmp.d);
      tmp.d.x += lx * inward + sinY * fwdZ; tmp.d.y += fwdY; tmp.d.z += lz * inward + cosY * fwdZ;
      wrap.position.copy(root.worldToLocal(tmp.e.copy(tmp.d)));
      tmp.end.set(-lx * .7 - sinY * .2, -1, -lz * .7 - cosY * .2);
      reach(joints.upR, joints.loR, joints.wrR, tmp.d, tmp.c.copy(tmp.end));
      joints.wrR.getWorldPosition(tmp.d); wrap.position.copy(root.worldToLocal(tmp.e.copy(tmp.d)));   // where the hand really got to
      wrap.lookAt(tmp.aim); wrap.rotateY(Math.PI);
      if (st.reload > .01) { wrap.rotateX(-.55 * st.reload); wrap.rotateZ(.5 * st.reload); }
      if (strike > 0) { wrap.rotateY(strike * 1.2); wrap.translateZ(-.16 * strike); }
      wrap.translateZ(st.kick * .05); wrap.rotateX(st.kick * .07);
      wrap.visible = true; wrap.updateMatrixWorld(true);
      // The right hand round the grip: fingers along the barrel, thumb side up.
      wrap.getWorldQuaternion(tmp.qy);
      if (joints.bindR) setHand(joints.wrR, joints.bindR, tmp.from.set(0, -.12, -1).applyQuaternion(tmp.qy), tmp.to.set(0, 1, 0).applyQuaternion(tmp.qy));
      // The left hand: on the fore end (as far out as the arm reaches), at the magazine to reload, up and over to throw.
      const shoulder = joints.upL.getWorldPosition(tmp.a);
      let out = pistol ? .06 : Math.min(.36, wrap.userData.length * .5);
      const down = pistol ? -.035 : -.01;
      for (let i = 0; i < 5; i++) { tmp.f.set(-.045, down, -out); wrap.localToWorld(tmp.f); if (pistol || tmp.f.distanceTo(shoulder) < reachL * .97) break; out = out * .78; }
      if (st.reload > .01) { wrap.localToWorld(tmp.e.set(-.03, -.13, -.12)); tmp.f.lerp(tmp.e, st.reload); }
      if (throwing > 0) {
        const k = 1 - throwing, high = Math.sin(Math.min(1, k * 1.6) * Math.PI);
        tmp.e.set(shoulder.x + sinY * (k * .7 - .25) + lx * .1, shoulder.y + high * .42 - .05, shoulder.z + cosY * (k * .7 - .25) + lz * .1);
        tmp.f.lerp(tmp.e, Math.min(1, throwing * 3, k * 6));
      }
      tmp.end.set(lx * .7 - sinY * .2, -1, lz * .7 - cosY * .2);
      reach(joints.upL, joints.loL, joints.wrL, tmp.f, tmp.c.copy(tmp.end));
      // The left hand cradles from below (at the grip for a pistol), index towards the muzzle.
      if (joints.bindL && throwing < .1) { wrap.getWorldQuaternion(tmp.qy); setHand(joints.wrL, joints.bindL, tmp.from.set(1, .25, -.55).applyQuaternion(tmp.qy), tmp.to.set(0, .35, -1).applyQuaternion(tmp.qy)); }
    }

    const muzzleAt = new T.Vector3();
    function muzzle() {
      if (!person) return box.muzzle();
      const w = held(), f = st.fighter;
      if (w && w.visible) return w.localToWorld(muzzleAt.set(0, .09, -.075 - w.userData.length));
      return muzzleAt.set(f.x + Math.sin(f.yaw) * .5, f.y + 1.4, f.z + Math.cos(f.yaw) * .5);
    }

    const api = {
      root, team, seat, shell, lookKey: null, setGun, hit, kill, revive, update, muzzle, freeze, load, makeRagdoll, st,
      get head() { return person ? person.byName.head : box.head; }, get person() { return person; }, get ragdolling() { return ragLive; },
      bind(f) { st.fighter = f; if (f && person && jolt && !rag) makeRagdoll(); },
      apply() { rag.apply(); },
    };
    return api;
  }

  const alive = f => !!f && ctx.game.fighters.includes(f);
  ctx.createFigure = (_, team, fighter) => {
    if (araMode) {
      const w = looks.of(fighter);
      if (w) {
        // One body for each team and look; two fighters who look alike on a team get one each, and a replay's second body
        // for the same fighter follows where it is put instead of the fighter.
        let n = 0, key, double = false;
        for (;; n++) { key = `${team}|${w.key}|${n}`; const b = bodies.get(key); if (!b) break; if (b.st.fighter === fighter) { double = true; continue; } if (!alive(b.st.fighter)) break; }
        let body = bodies.get(key);
        if (!body) { body = createBody(team, bodies.size); bodies.set(key, body); try { body.load({ def: w.def }); } catch (e) { console.warn('[breakline] a look was not ready; the box figure stands in', e.message); } body.lookKey = w.key; }
        body.st.double = double; body.bind(fighter); body.st.gun = undefined; body.look = w.key;
        return body;
      }
    }
    const size = Math.max(1, Math.min(4, ctx.settings.size | 0)), i = Math.max(0, (fighter.id - (team ? size : 0)) % 4), seat = team * 4 + i;
    // Asked twice for one fighter (a replay's double): a second body, which follows where it is put, not the fighter.
    let n = 0, key = seat; while (bodies.get(key)?.st.fighter === fighter) key = seat + 100 * ++n;
    let body = bodies.get(key);
    if (!body) { body = createBody(team, seat); bodies.set(key, body); if (ready) body.load(PEOPLE[team][i]); }
    body.st.double = n > 0;
    body.bind(fighter); body.st.gun = undefined;
    return body;
  };
  // Online: the roster says who is who (and what they look like) after the bodies were first made. Whoever now looks different
  // is given the right body, in the same place.
  function relookAll() {
    if (!araMode) return;
    for (const f of ctx.game.fighters) {
      const old = f.fig; if (!old || old.st.double) continue; const w = looks.of(f); if (!w || old.look === w.key) continue;
      const nb = ctx.createFigure(T, f.team, f); if (nb === old) continue;
      old.revive?.(); ctx.scene.remove(old.root); nb.root.position.copy(old.root.position); nb.root.rotation.y = old.root.rotation.y; nb.root.visible = old.root.visible;
      f.fig = nb; ctx.scene.add(nb.root); nb.setGun(old.st.gun); nb.st.fresh = true;
      old.st.fighter = null;
    }
  }
  ctx.hooks.on('looks', relookAll); ctx.hooks.on('look', relookAll);

  // ---------------------------------------------------------------- physics
  function buildStatics() {
    const boxes = ctx.L.boxes, key = boxes.length + ':' + boxes.reduce((s, b) => s + b.minX + b.maxZ * 3 + b.maxY * 7, 0);
    if (!jolt || key === staticKey) return; staticKey = key;
    for (const s of statics) s.remove();
    statics = [jolt.box([0, -.5, 0], [90, .5, 90])];
    for (const b of boxes) { if (b.kind === 'barrier') continue; const h = [(b.maxX - b.minX) / 2, (b.maxY - b.minY) / 2, (b.maxZ - b.minZ) / 2]; if (h.every(n => n > 0)) statics.push(jolt.box([b.minX + h[0], b.minY + h[1], b.minZ + h[2]], h)); }
  }
  ctx.hooks.on('match', buildStatics);
  ctx.hooks.on('frame', () => {
    frameNo++; stats.frames++;
    const now = ctx.game.timeIn || 0, dt = lastTime === null ? 0 : Math.max(0, Math.min(.05, now - lastTime)); lastTime = now;
    if (!live.length || !jolt || !dt) return;
    const t0 = performance.now();
    jolt.step(dt);
    for (let i = live.length - 1; i >= 0; i--) { const b = live[i]; b.apply(); if (now - b.st.deadAt > SLEEP_AFTER) b.freeze(); }
    stats.poseMs += performance.now() - t0;
  });

  // ---------------------------------------------------------------- loading
  const waitFor = (test, ms) => new Promise(resolve => { const end = performance.now() + ms; (function again() { if (test() || performance.now() > end) resolve(); else setTimeout(again, 60); })(); });
  const timing = { t0: performance.now() }, mark = n => { timing[n] = Math.round(performance.now() - timing.t0); };
  async function preload() {
    if (!C || !R || !A || !M) throw Error('character scripts missing');
    M.ground = (x, z, y) => floorAt(ctx.L.boxes, x, z, y);
    const physics = import('/ragdoll-jolt.js').then(async m => { ragdollModule = m; jolt = await m.createJoltWorld(); buildStatics(); }).catch(e => console.warn('[breakline] ragdoll physics unavailable', e));
    const anim = A.load();
    // Real looks (yours, and Nu Apple's residents for the bots): built in the character worker and kept on the device.
    await looks.ready; mark('looks');
    const pause = () => new Promise(r => setTimeout(r));
    const built = [];
    if (looks.ok && !/[?&]looks=0(&|$)/.test(location.search)) {
      try {
        // The character system keeps only a few finished looks that nobody is wearing, so each is dressed on both teams the
        // moment it is ready (a body that exists holds its look). Yours first.
        window.BTRAra.limit?.(16);                // nine looks stay built (the character system keeps four unless told)
        await Promise.all([anim, physics]); if (!A.ready()) throw Error('animations did not load'); mark('animations');
        for (const id of A.ids()) A.clip(id);
        window.GardenMotionMatch?.build(A); ready = true; araMode = true; mark('motion');
        await looks.prepare();                    // only what is not already baked (normally nothing)
        for (const w of looks.all()) {
          for (const team of [0, 1]) { const key = `${team}|${w.key}|0`, b = createBody(team, bodies.size); b.bind(null); bodies.set(key, b); b.load({ def: w.def }); b.lookKey = b.look = w.key; built.push(b); }
          await pause();
        }
      } catch (e) { console.warn('[breakline] real looks did not build, using the stock fighters', e); for (const b of bodies.values()) b.root.removeFromParent(); bodies.clear(); araMode = false; ready = false; }
    }
    if (!araMode) {
      await Promise.all([Promise.all(PEOPLE.flat().map(id => R.load(id))), anim, physics]);
      if (!A.ready()) throw Error('animations did not load');
      for (const id of A.ids()) A.clip(id);
      window.GardenMotionMatch?.build(A);
      ready = true;
      for (const b of bodies.values()) { b.load(PEOPLE[b.team][b.seat % 4]); await pause(); }
      // The other seats now too, so nothing is built when a bigger match starts.
      for (let seat = 0; seat < 8; seat++) if (!bodies.has(seat)) { const b = createBody(seat < 4 ? 0 : 1, seat); b.bind({ x: 0, y: 0, z: 0, yaw: 0, weapons: [], slot: 0 }); bodies.set(seat, b); b.load(PEOPLE[b.team][seat % 4]); await pause(); }
    }
    mark('bodies');
    // Textures arrive on their own time; wait for them so the first round never shows bare people.
    let maps;
    if (araMode) { const set = new Set(); for (const b of bodies.values()) b.root.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) for (const k of ['map', 'normalMap', 'roughnessMap']) if (m?.[k]) set.add(m[k]); }); maps = [...set]; }
    else maps = [...suits.keys()].map(m => [m.map, m.normalMap]).flat().filter(Boolean);
    await waitFor(() => maps.every(t => t.image && t.image.complete !== false), 20000);
    for (const t of maps) if (t.image) ctx.renderer.initTexture?.(t);
  }
  const loading = preload().catch(e => { failed = true; console.warn('[breakline] people unavailable, keeping the box figures', e); });

  // PLAY never waits: a match that starts before the people are ready begins with the box figures, and each is swapped for
  // its person in place the moment they are (hook 'looks'). Nothing is built after the first frame of a match.
  loading.then(() => { relookAll(); });

  // ---------------------------------------------------------------- debug
  let overlay = null;
  window.breaklineBodies = {
    timing, loading, ready: () => ready && !failed, bodies, live, looks, get real() { return araMode; },
    stats(reset) { const out = { ready, failed, ragdolls: live.length, frames: stats.frames, poseAvg: +(stats.poseMs / Math.max(1, stats.frames)).toFixed(3), posedPerFrame: +(stats.posed / Math.max(1, stats.frames)).toFixed(2), poseMax: +stats.poseMax.toFixed(2) }; if (reset) { stats.frames = stats.poseMs = stats.posed = stats.poseMax = stats.frameMs = 0; } return out; },
    // Draw the shapes hitFighter judges, over the figures.
    overlay(on = true) {
      if (overlay) { for (const o of overlay) ctx.scene.remove(o.head, o.body); overlay = null; }
      if (!on) return;
      const mat = new T.MeshBasicMaterial({ color: 0x3dff6a, wireframe: true, depthTest: false, transparent: true, opacity: .5 });
      overlay = ctx.game.fighters.map(f => { const o = { f, head: new T.Mesh(new T.SphereGeometry(.17, 10, 8), mat), body: new T.Mesh(new T.CylinderGeometry(.36, .36, 1, 14, 3, true), mat) }; o.head.renderOrder = o.body.renderOrder = 9; ctx.scene.add(o.head, o.body); return o; });
    },
  };
  ctx.hooks.on('frame', () => {
    if (!overlay) return;
    for (const o of overlay) { const f = o.f, cr = f.crouch > .5, top = cr ? 1.15 : 1.52, p = f.fig.root.position; o.head.position.set(p.x, f.y + (cr ? 1.28 : 1.68), p.z); o.body.scale.y = top - .05; o.body.position.set(p.x, f.y + (top + .05) / 2, p.z); o.head.visible = o.body.visible = f.alive; }
  });
  // Time spent posing, for stats().
  const make = ctx.createFigure;
  ctx.createFigure = (THREE_, team, fighter) => {
    const body = make(THREE_, team, fighter);
    if (!body.timed) { body.timed = true; const run = body.update; body.update = (dt, o) => { const t0 = performance.now(); run(dt, o); const ms = performance.now() - t0; stats.poseMs += ms; stats.frameMs += ms; if (ms > .02) stats.posed++; }; }
    return body;
  };
  ctx.hooks.on('frame', () => { if (stats.frameMs > stats.poseMax) stats.poseMax = stats.frameMs; stats.frameMs = 0; });
}
