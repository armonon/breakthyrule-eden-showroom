// BREAKLINE fighters: an original armoured figure built from simple shapes (charcoal undersuit, team-coloured plates,
// a helmet with one narrow lit slit) and posed procedurally: stride from speed, crouch, aim pitch, a melee swing,
// a launch tuck, and a fall when killed. A shield shell flashes round the body when the shield takes a hit.
import { TEAM } from './arena.js?v=96e16929c737';

const mats = new Map();
// Merge a group's lit box children into one mesh with vertex colours (one draw instead of several). Unlit parts (the
// visor slit, the gun's light strip) and sub-groups stay as they are.
let mergedMat = null;
export function mergeChildren(THREE, group) {
  const parts = group.children.filter(o => o.isMesh && o.material?.isMeshStandardMaterial && !o.userData.keep);
  if (parts.length < 2) return;
  mergedMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .3 });
  const geos = parts.map(o => { o.updateMatrix(); const g = o.geometry.index ? o.geometry.clone() : o.geometry.clone(); g.applyMatrix4(o.matrix);
    const n = g.attributes.position.count, c = new Float32Array(n * 3), col = o.material.color; for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); return g; });
  const merged = window.ShowroomBufferGeometryUtils.mergeGeometries(geos); if (!merged) return;
  for (const o of parts) group.remove(o);
  const m = new THREE.Mesh(merged, mergedMat); m.castShadow = true; m.receiveShadow = false; group.add(m);
}
function mat(key, make) { if (!mats.has(key)) mats.set(key, make()); return mats.get(key); }

// Each gun is built once; every copy shares its geometry and materials (no allocation when guns change hands).
const gunTemplates = new Map();
export function gunMesh(THREE, kind, scale = 1) {
  if (!gunTemplates.has(kind)) gunTemplates.set(kind, buildGun(THREE, kind));
  const g = gunTemplates.get(kind).clone(); g.scale.setScalar(scale); g.userData.length = gunTemplates.get(kind).userData.length; return g;
}
// A gun of rules.js `like` is boxed as its base.
const LIKE = { verdict: 'warden', pip: 'warden', cinder: 'hornet', tallow: 'stinger', moth: 'vesper', harrow: 'lancer', evensong: 'halflight', bramble: 'breach', latch: 'warden', wren: 'warden', thresh: 'breach' };
function buildGun(THREE, kind0, scale = 1) {
  const kind = LIKE[kind0] || kind0;
  const g = new THREE.Group(), dark = mat('gun', () => new THREE.MeshStandardMaterial({ color: 0x23252b, roughness: .45, metalness: .6 }));
  const lit = mat('gunlit', () => new THREE.MeshBasicMaterial({ color: 0xfff1d6 }));
  const L = { warden: .32, stinger: .5, lancer: .78, breach: .82, halflight: 1.15, hornet: .36, vesper: .6, quill: .3, maul: .36, sentry: .95, drifter: 1.0, cleaver: .55, flag: 0 }[kind] ?? .5;
  const H = { warden: .13, stinger: .14, lancer: .13, breach: .12, halflight: .11, hornet: .14, quill: .12, maul: .13 }[kind] ?? .12;
  const body = new THREE.Mesh(new THREE.BoxGeometry(.075, H, L), dark); body.position.z = L / 2 - .08; g.add(body);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(.06, .14, .07), dark); grip.position.set(0, -H / 2 - .05, 0); grip.rotation.x = -.25; g.add(grip);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(.078, .015, L * .6), lit); stripe.position.set(0, H / 2 - .02, L * .35); g.add(stripe);
  if (kind === 'halflight') { const sc = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .3, 10), dark); sc.rotation.x = Math.PI / 2; sc.position.set(0, H / 2 + .05, .25); g.add(sc); }
  if (kind === 'breach') { const p = new THREE.Mesh(new THREE.BoxGeometry(.08, .06, .25), dark); p.position.set(0, -H / 2 - .02, .45); g.add(p); }
  if (kind === 'stinger') { const m = new THREE.Mesh(new THREE.BoxGeometry(.05, .2, .06), dark); m.position.set(0, -.15, .15); g.add(m); }
  mergeChildren(THREE, g); g.scale.setScalar(scale); g.userData.length = L; g.userData.heat = .22;   // thermal: a gun is much colder than a body
  return g;
}

export function createFigure(THREE, team) {
  const color = TEAM[team].color;
  const suit = mat('suit', () => new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: .75, metalness: .2 }));
  const plate = mat('plate' + team, () => new THREE.MeshStandardMaterial({ color, roughness: .35, metalness: .35, emissive: color, emissiveIntensity: .05 }));
  const pale = mat('pale', () => new THREE.MeshStandardMaterial({ color: 0xd8d4cb, roughness: .4, metalness: .3 }));
  const slit = mat('slit' + team, () => new THREE.MeshBasicMaterial({ color }));
  const box = (w, h, d, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; return o; };

  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const hips = new THREE.Group(); hips.position.y = .95; body.add(hips);
  hips.add(box(.36, .18, .24, suit));
  const torso = new THREE.Group(); torso.position.y = .08; hips.add(torso);
  torso.add(box(.38, .34, .24, suit, 0, .2, 0));
  torso.add(box(.46, .3, .3, plate, 0, .44, .01));       // chest plate
  torso.add(box(.3, .1, .06, pale, 0, .38, .17));         // a pale band across the chest
  torso.add(box(.3, .34, .12, suit, 0, .4, -.19));        // back pack
  const neck = new THREE.Group(); neck.position.y = .62; torso.add(neck);
  const head = new THREE.Group(); head.position.y = .14; neck.add(head);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 12), pale); helm.scale.set(1, 1.08, 1.12); helm.castShadow = true; head.add(helm);
  head.add(box(.26, .05, .04, slit, 0, .01, .15));        // the lit slit
  head.add(box(.04, .12, .2, plate, 0, .12, -.02));       // crest
  const shoulders = [];
  const arms = [-1, 1].map(s => {
    const sh = new THREE.Group(); sh.position.set(s * .28, .52, 0); torso.add(sh);
    sh.add(box(.2, .12, .24, plate, s * .03, .06, 0)); shoulders.push(sh);
    const upper = new THREE.Group(); sh.add(upper); upper.add(box(.11, .3, .11, suit, 0, -.15, 0));
    const fore = new THREE.Group(); fore.position.y = -.3; upper.add(fore); fore.add(box(.12, .28, .12, pale, 0, -.14, 0));
    return { sh, upper, fore };
  });
  const legs = [-1, 1].map(s => {
    const thigh = new THREE.Group(); thigh.position.set(s * .12, -.05, 0); hips.add(thigh);
    thigh.add(box(.15, .44, .16, suit, 0, -.22, 0)); thigh.add(box(.16, .2, .04, plate, 0, -.18, .09));
    const shin = new THREE.Group(); shin.position.y = -.44; thigh.add(shin);
    shin.add(box(.14, .42, .15, pale, 0, -.21, 0)); shin.add(box(.16, .08, .26, suit, 0, -.44, .04));
    return { thigh, shin };
  });
  // The weapon sits in front of the chest, held by both hands (the arms point at it each frame).
  const hold = new THREE.Group(); hold.position.set(.12, .36, .3); torso.add(hold);
  let gun = null, gunKind = '';
  // Flag pole for a carrier.
  const flag = new THREE.Group(); flag.visible = false; torso.add(flag); flag.position.set(.15, .2, .25); flag.userData.heat = .14;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.9, 8), pale); pole.position.y = .6; pole.rotation.x = .25; flag.add(pole);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(.6, .4), new THREE.MeshStandardMaterial({ color: 0xfff1d6, side: THREE.DoubleSide, emissive: 0xfff1d6, emissiveIntensity: .4 })); cloth.position.set(0, 1.3, -.05); cloth.rotation.y = Math.PI / 2; pole.add(cloth); cloth.position.set(-.3, .7, 0);
  // Shield shell.
  const fx = window.breaklineCtx?.fx;   // fx.js's rippling shell when that part is there
  const shell = new THREE.Mesh(new THREE.CapsuleGeometry(.42, 1.05, 6, 14), fx ? fx.shieldMaterial(team) : new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  shell.position.y = .95; shell.visible = false; shell.userData.heat = 0; root.add(shell);

  for (const g of [hips, torso, head, ...arms.flatMap(a => [a.sh, a.upper, a.fore]), ...legs.flatMap(l => [l.thigh, l.shin])]) mergeChildren(THREE, g);
  const st = { phase: 0, speed: 0, crouch: 0, pitch: 0, swing: 0, dead: 0, deadDir: 1, tuck: 0, shell: 0, lean: 0 };
  const guns = new Map();
  function setGun(kind) {
    if (kind === gunKind) return; gunKind = kind;
    if (gun) gun.visible = false; gun = null;
    if (kind && kind !== 'flag') { if (!guns.has(kind)) { const g = (window.breaklineCtx?.gunMesh || gunMesh)(THREE, kind, 1, team); g.traverse(o => o.castShadow = true); hold.add(g); guns.set(kind, g); } gun = guns.get(kind); gun.visible = true; }
    flag.visible = kind === 'flag';
  }
  function hit(shieldUp) { st.shell = shieldUp ? 1 : 0; if (shieldUp && fx) { shell.visible = true; fx.shieldHit(shell); } }
  function kill(dir = 1) { st.dead = .001; st.deadDir = dir; shell.visible = false; }
  function revive() { st.dead = 0; body.rotation.set(0, 0, 0); body.position.set(0, 0, 0); }
  function stepShell(dt) {
    st.shell = Math.max(0, st.shell - dt * 3.2);
    if (shell.material.uniforms) { if (shell.visible) shell.visible = fx.shieldStep(shell, dt); } else { shell.visible = st.shell > .01; shell.material.opacity = st.shell * .45; }
  }
  function update(dt, { speed = 0, crouch = 0, pitch = 0, swing = 0, air = 0, strafe = 0 } = {}) {
    st.speed += (speed - st.speed) * Math.min(1, dt * 10);
    st.crouch += (crouch - st.crouch) * Math.min(1, dt * 12);
    st.pitch += (pitch - st.pitch) * Math.min(1, dt * 14);
    st.tuck += (air - st.tuck) * Math.min(1, dt * 8);
    st.lean += (strafe - st.lean) * Math.min(1, dt * 6);
    if (st.dead > 0) {
      stepShell(dt);
      st.dead = Math.min(1, st.dead + dt * 2.2); const e = 1 - (1 - st.dead) ** 3;
      body.rotation.x = -st.deadDir * e * Math.PI / 2; body.position.y = e * .18; body.position.z = -st.deadDir * e * .3;
      for (const l of legs) { l.thigh.rotation.x *= .9; l.shin.rotation.x *= .9; }
      return;
    }
    const v = st.speed; st.phase += dt * (2.2 + v * 1.55);
    const amp = Math.min(1, v / 5) * .75, s = Math.sin(st.phase);
    legs.forEach((l, i) => { const p = i ? s : -s; l.thigh.rotation.x = p * amp - st.crouch * .9 - st.tuck * .9; l.shin.rotation.x = Math.max(0, -Math.cos(st.phase + (i ? Math.PI : 0))) * amp * 1.2 + st.crouch * 1.5 + st.tuck * 1.4; });
    hips.position.y = .95 - st.crouch * .32 - st.tuck * .1 + Math.abs(Math.cos(st.phase)) * amp * .05;
    torso.rotation.x = Math.min(v / 7, 1) * .2 + st.crouch * .25;
    torso.rotation.z = -st.lean * .12;
    // Aim: the chest and arms follow the pitch; the head looks the rest of the way.
    neck.rotation.x = -st.pitch * .5; hold.rotation.x = -st.pitch * .7; hold.position.y = .36 + st.pitch * .1;
    st.swing = Math.max(0, swing);
    hold.position.z = .3 + Math.sin(st.swing * Math.PI) * .25; hold.rotation.y = -Math.sin(st.swing * Math.PI) * .6;
    // Arms reach for the gun: right hand on the grip, left on the fore end.
    const [L, R] = arms;
    R.upper.rotation.set(-1.15 - st.pitch * .6 - Math.sin(st.swing * Math.PI) * .6, 0, .1); R.fore.rotation.set(-.7, 0, 0);
    L.upper.rotation.set(-1.25 - st.pitch * .6, 0, -.5); L.fore.rotation.set(-.55, 0, 0);
    if (flag.visible) { R.upper.rotation.set(-.9, 0, .1); L.upper.rotation.set(-.3 + Math.sin(st.phase) * amp * .5, 0, -.1); }
    stepShell(dt);
  }
  return { root, shell, setGun, hit, kill, revive, update, head, st, muzzle: () => { const p = new THREE.Vector3(0, 0, gun?.userData.length || .4); (gun || hold).localToWorld(p); return p; } };
}
