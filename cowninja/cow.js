// The cow you ride. A heavy rigid body that can only turn about the vertical, driven through its velocity so every
// impact costs it real speed:
//   W / S        gallop / brake (S at speed with a turn held is a skid: the back end swings out)
//   A / D        steer; the faster you go the wider the turn
//   Shift        charge: a higher top speed that builds, head down, and the only way to break things and people
//   Space        hop
// Yaw 0 faces -z; forward is (sin yaw, 0, -cos yaw).
import * as THREE from 'three/webgpu';
import { readable } from '/cowninja/wear.js';
import { uniform, positionGeometry, positionLocal, normalLocal, positionView, normalView, texture, uv, time, sin, max, mix, float, vec3, vec4, smoothstep, mx_noise_float, specularColor, specularColorBlended, specularF90 } from 'three/tsl';

const TUNE = {
  mass: 620, half: [.42, .62, 1.05], rest: .66,
  trot: 8.5, charge: 17.5, reverse: 3.2,
  accel: 7.5, chargeAccel: 5.2, brake: 15, drag: .55,
  grip: 9, skidGrip: 1.6, turnSlow: 2.5, turnFast: .95, hop: 6.4,
  chargeBuild: .5, chargeFade: .9,           // per second, the 0..1 charge meter
};

// The cow model: the rigged GLB (assets/cowninja/cow.glb) with a procedural gait written straight onto its bones, so
// one function carries it from a walk to a flat-out gallop at any speed. Falls back to nothing visible if the model
// is missing (the physics still runs).
const STILL = new THREE.Vector3();
const LEGS = [ // name prefix, phase offset at a walk (lateral sequence), at a gallop (transverse), front?
  ['bl', 'L', 0, 0, false], ['fl', 'L', .25, .52, true], ['bl', 'R', .5, .1, false], ['fl', 'R', .75, .62, true],
];
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();

const FAR2 = (matchMedia?.('(pointer: coarse)').matches ? 13 : 24) ** 2;   // how near a cow is drawn whole, squared metres
const EYES2 = (matchMedia?.('(pointer: coarse)').matches ? 18 : 45) ** 2;   // and to where her eyes are
function buildCow(assets, { tint = null } = {}) {
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const model = assets?.skinned('cow'), bones = new Map(), eyes = [], high = [], low = [];
  if (model) {
    body.add(model); model.updateMatrixWorld(true);
    model.traverse(o => {
      // Culled by a generous sphere round the rest pose (the legs and head never swing far beyond it), so cows behind
      // the camera or outside a shadow's reach are not drawn.
      // The eyes sit inside the head's own outline: they add nothing to its shadow, so they are kept out of the shadow maps.
      if (o.isMesh) { const eye = /eye/i.test(o.material.name); (eye ? eyes : /low/.test(o.name) ? low : high).push(o); o.castShadow = !eye; o.receiveShadow = true; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); o.boundingSphere = o.geometry.boundingSphere.clone(); o.boundingSphere.radius *= 1.6; o.frustumCulled = true; if (tint && !/eye/i.test(o.material.name)) { o.material = o.material.clone(); o.material.color.set(tint); } }
      if (o.isBone) {
        // Rotations are given about the cow's own axes (x across, y up, z back); each bone keeps those axes as seen
        // from its parent at rest, which stay right while the chain above it only swings fore and aft.
        const parent = o.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
        bones.set(o.name, { bone: o, rest: o.quaternion.clone(), x: X.clone().applyQuaternion(parent), y: Y.clone().applyQuaternion(parent), z: Z.clone().applyQuaternion(parent) });
      }
    });
  }
  // Two bodies share her bones: the whole one near you, and a plain one (cow.glb, `cow-low`) further off, which is also the
  // one that casts her shadow at any distance (layer 1 is seen by the shadow cameras only).
  for (const m of low) { m.layers.enable(1); if (high[0]) m.skeleton = high[0].skeleton; } if (low.length) for (const m of high) m.castShadow = false; for (const m of eyes) if (high[0]) m.skeleton = high[0].skeleton;
  let plain = null;
  function detail(away2) { if (!low.length) return; for (const m of eyes) m.visible = away2 < EYES2; const far = away2 > (plain ? .85 : 1) * FAR2; if (far === plain) return; plain = far; for (const m of high) m.visible = !far; for (const m of low) far ? m.layers.enable(0) : m.layers.disable(0); }
  detail(0);
  // Swing a bone: rx forward/up (+), ry to its left (+), rz roll.
  function pose(name, rx = 0, ry = 0, rz = 0) {
    const b = bones.get(name); if (!b) return;
    qa.setFromAxisAngle(b.x, rx); if (ry) qa.multiply(qb.setFromAxisAngle(b.y, ry)); if (rz) qa.multiply(qb.setFromAxisAngle(b.z, rz));
    b.bone.quaternion.copy(qa).multiply(b.rest);
  }
  return { group, body, model, bones, pose, eyes, detail };
}

// Write one frame of gait. run 0..1 (how close to a flat-out charge), gait in cycles, extras optional.
// Extra poses layered over the gait: `toss` (0..1) throws the head up and back; `stumble` (0..1) buckles the front
// legs and drops the head; `recoil` (0..1) rears back from a blow (a gate that held); `dead` (0..1) stiffens the legs
// out as the body goes over.
// How she goes down: the front knees give, then the hind legs, then the weight rolls over her side and the head comes
// down last, bounces once, and the legs slowly draw out. `t` runs 0..1; whoever owns the cow also moves the whole body
// by dying(t).
const ramp = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export const DYING = 1.9;   // seconds
export function dying(t) {
  const front = ramp(t, 0, .2), back = ramp(t, .14, .36), k = Math.max(0, Math.min(1, (t - .34) / .3)), roll = k * k, knock = k >= 1 ? Math.max(0, 1 - (t - .64) / .14) : 0;
  return { front, back, roll, pitch: -(front - back) * .3, drop: (front + back) * .24 * (1 - roll) - roll * .25, lean: roll * 1.45 - Math.sin(knock * Math.PI) * .07 };
}
function die(cow, t) {
  const { pose } = cow, d = dying(t), slack = ramp(t, .6, 1), hang = Math.sin(Math.min(1, ramp(t, .62, .86)) * Math.PI) * .18, head = ramp(t, .5, .68);
  for (const [, side, , , front] of LEGS) { const lag = side === 'L' ? 0 : .08, f = (front ? d.front : d.back) * (1 - slack * (.72 - lag));
    if (front) { pose(`fl-shoulder${side}`, -.5 * f + slack * (.3 + lag)); pose(`fl-fore${side}`, 1.15 * f); pose(`fl-cannon${side}`, -2 * f); pose(`fl-hoof${side}`, -.5 * f - slack * .2); }
    else { pose(`bl-thigh${side}`, .75 * f - slack * (.28 + lag)); pose(`bl-gaskin${side}`, -1.2 * f); pose(`bl-cannon${side}`, 1.35 * f); pose(`bl-hoof${side}`, -.5 * f - slack * .2); } }
  pose('chest', -.05 * d.front, 0); pose('pelvis', .05 * d.back, 0);
  pose('neck', .3 * d.front * (1 - head) - .25 * head + hang, 0); pose('head', .2 * d.front * (1 - head) - .22 * head + hang * .6, 0); pose('tail1', -.1 + d.roll * .2, .15 * d.roll); pose('tail2', 0, 0); pose('tail3', 0, 0);
}
export function animateCow(cow, { gait = 0, run = 0, moving = 1, airborne = false, charge = 0, turn = 0, time = 0, graze = 0, toss = 0, stumble = 0, recoil = 0, dead = 0, kick = 0, nuzzle = 0, side = 0 } = {}) {
  if (dead > 0) return die(cow, dead);
  const { pose } = cow, swing = (.3 + run * .5) * moving, fold = (.45 + run * .75) * moving, gallop = Math.min(1, Math.max(0, (run - .3) / .35));
  for (const [end, side, walkAt, gallopAt, front] of LEGS) {
    const phase = (gait + walkAt + (gallopAt - walkAt) * gallop) * Math.PI * 2, s = Math.sin(phase), lift = Math.max(0, Math.cos(phase)) * fold;
    if (airborne) {
      if (front) { pose(`fl-shoulder${side}`, .75); pose(`fl-fore${side}`, .35); pose(`fl-cannon${side}`, -1.25); pose(`fl-hoof${side}`, -.3); }
      else { pose(`bl-thigh${side}`, -.7); pose(`bl-gaskin${side}`, -.1); pose(`bl-cannon${side}`, .5); pose(`bl-hoof${side}`, -.4); }
    } else if (front && (stumble > 0 || recoil > 0)) {
      // Buckling (stumble) folds the knees; rearing (recoil) lifts the forelegs off the ground.
      pose(`fl-shoulder${side}`, s * swing * (1 - stumble) - stumble * .35 + recoil * .9); pose(`fl-fore${side}`, stumble * .9 + recoil * .5); pose(`fl-cannon${side}`, -stumble * 1.4 - recoil * 1.1); pose(`fl-hoof${side}`, -stumble * .3 - recoil * .4);
    } else if (front) {
      pose(`fl-shoulder${side}`, s * swing - lift * .15); pose(`fl-fore${side}`, lift * .45); pose(`fl-cannon${side}`, -lift * 1.35); pose(`fl-hoof${side}`, -lift * .5 + Math.max(0, -s) * swing * .5);
    } else if (kick > 0) {   // both hind feet: gathered under her, then straight back
      const cock = Math.sin(Math.min(1, kick / .35) * Math.PI) * (kick < .35), out = kick < .35 ? 0 : Math.sin(Math.min(1, (kick - .35) / .65) * Math.PI) ** .6;
      pose(`bl-thigh${side}`, cock * .7 - out * 1.25); pose(`bl-gaskin${side}`, -cock * .9 + out * .35); pose(`bl-cannon${side}`, cock * 1.1 - out * .1); pose(`bl-hoof${side}`, -cock * .5 - out * .5);
    } else {
      pose(`bl-thigh${side}`, s * swing + lift * .3); pose(`bl-gaskin${side}`, -lift * .85); pose(`bl-cannon${side}`, lift * 1.05); pose(`bl-hoof${side}`, -lift * .55 + Math.max(0, -s) * swing * .5);
    }
  }
  const beat = gait * Math.PI * 2;
  // The barrel flexes with the gallop; the head drives down in a charge and nods at a walk; the tail streams.
  pose('chest', Math.sin(beat + .6) * .05 * gallop * moving, turn * .12); pose('pelvis', -Math.sin(beat + .6) * .07 * gallop * moving, -turn * .1);
  pose('neck', -nuzzle * (.12 + Math.sin(time * 5.2) * .07) - kick * .5 - charge * .55 - graze * .9 + toss * .7 - stumble * .5 + recoil * .6 + Math.sin(beat * (gallop > .5 ? 1 : 2)) * (.05 + run * .06) * moving, turn * .35 + Math.sin(time * .5) * .12 * (1 - moving) * (1 - nuzzle) + nuzzle * (side * .75 + Math.sin(time * 2.6) * .09) + toss * Math.sin(time * 9) * .15);
  pose('head', -nuzzle * (.2 + Math.sin(time * 5.2 + 1) * .1) - charge * .25 - graze * .35 + toss * .45 - stumble * .3 + recoil * .3 + Math.sin(beat * 2 + 1) * .03 * moving, turn * .2 + nuzzle * side * .45);
  pose('tail1', -(.12 + run * .95) + Math.sin(time * 2.3) * .08, Math.sin(time * 3.1 + gait) * (.18 + run * .1)); pose('tail2', -run * .5, Math.sin(time * 3.1 + gait + .8) * .25); pose('tail3', -run * .35, Math.sin(time * 3.1 + gait + 1.6) * .3);
}

// The ninja: one of the main game's people (same rig and animation as every visitor in Eden), put into a shozoku. The
// outfit is drawn in the material from where a point lies on the body at rest: a hood and mask with only the eyes
// showing, a red headband with tails, a red sash, wrapped forearms and shins, split-toed boots; the hair is left out.
// Used seated on the cow (the rider) and on foot (foot.js).
let tails = null;
// The colour of the ninja's headband and sash (main.js: SETTINGS, earned by how you play).
const sashColor = uniform(new THREE.Color(.42, .018, .012));
export const SASHES = { red: [.42, .018, .012], green: [.03, .26, .07], white: [.62, .6, .55], violet: [.16, .03, .34], gold: [.62, .36, .03] };
export const setSash = name => { sashColor.value.setRGB(...(SASHES[name] || SASHES.red), THREE.LinearSRGBColorSpace); };
function outfit(m) {
  const n = new THREE.MeshStandardNodeMaterial({ map: m.map, normalMap: m.normalMap, roughness: .92, metalness: 0 });
  // Dull black cotton: next to so dark a cloth the usual glint of 4% would turn it grey under the lamps.
  n.setupSpecular = () => { specularColor.assign(vec3(.014)); specularColorBlended.assign(vec3(.014)); specularF90.assign(.35); };
  if (m.normalScale) n.normalScale.copy(m.normalScale).multiplyScalar(.7);
  const p = positionGeometry, x = p.x.abs(), y = p.y, between = (v, a, b, s = .006) => smoothstep(float(a - s), float(a + s), v).mul(smoothstep(float(b - s), float(b + s), v).oneMinus());
  const trunk = smoothstep(float(.19), float(.23), x).oneMinus(), legs = smoothstep(float(.9), float(.93), y).oneMinus(), arms = smoothstep(float(.4), float(.42), x).mul(legs.oneMinus());
  const head = smoothstep(float(1.5), float(1.53), y).mul(trunk);
  const eyes = between(y, 1.617, 1.657, .004).mul(smoothstep(float(.045), float(.07), p.z)).mul(smoothstep(float(.066), float(.078), x).oneMinus());
  const band = between(y, 1.668, 1.704, .003).mul(head), sash = between(y, .985, 1.055, .004).mul(trunk);
  // Wrapping: thin darker lines between turns of cloth, slanting round the limb.
  const turns = (along, round) => smoothstep(float(.0), float(.22), along.mul(24).add(round.mul(5)).fract());
  const shin = between(y, .13, .44).mul(legs), wraps = arms.mul(turns(x, p.z)).add(shin.mul(turns(y, p.x.add(p.z)))), wrapped = max(arms, shin);
  const weave = mx_noise_float(p.mul(vec3(240, 240, 240))).mul(.12).add(1), folds = mx_noise_float(vec3(p.x.mul(9), y.mul(16), p.z.mul(9))).mul(.3).add(mx_noise_float(vec3(p.x.mul(26), y.mul(44), p.z.mul(26))).mul(.16)).add(1);
  // The jacket reaches over the hips in a short skirt; its hem, the hood's edge and the shoulder seams are stitched darker.
  const skirt = between(y, .835, 1.0, .004).mul(smoothstep(float(.27), float(.3), x).oneMinus()), hem = between(y, .838, .85, .003).mul(skirt).add(between(y, 1.462, 1.476, .003).mul(trunk)).add(between(x, .186, .194, .002).mul(legs.oneMinus())).saturate();
  const jacket = max(trunk.mul(legs.oneMinus()).mul(head.oneMinus()), skirt);
  // The jacket: two lapels crossing on the chest, a darker line along each.
  const lapel = off => smoothstep(float(.006), float(.012), p.x.add(y.sub(1.2).mul(off)).abs()).oneMinus().mul(between(y, 1.06, 1.45)).mul(smoothstep(float(.03), float(.06), p.z)), lapels = max(lapel(-.42), lapel(.42).mul(smoothstep(float(1.2), float(1.22), y)));
  const cloth = mix(mix(vec3(.015, .016, .021), vec3(.024, .023, .025), jacket), vec3(.05, .047, .045), wrapped).mul(mix(float(1), mix(float(.2), float(1.5), wraps), wrapped)).mul(weave).mul(folds).mul(lapels.mul(.75).oneMinus()).mul(hem.mul(.7).oneMinus());
  const red = vec3(sashColor).mul(weave).mul(mix(float(1), turns(p.z.mul(.2), y.mul(6)), .25));
  const skin = m.map ? texture(m.map, uv()).rgb : vec3(.4, .26, .18), eyeShade = between(y, 1.622, 1.652, .006).mul(.45).add(.55);
  n.colorNode = vec4(mix(mix(cloth, red, max(band, sash)), skin.mul(eyeShade), eyes), 1);
  // Black cloth in a black yard: a soft light from beside the camera and a stronger edge of moonlight keep him readable (wear.js).
  n.emissiveNode = readable(mix(mix(cloth.mul(1.6).add(vec3(.006, .008, .012)), red, max(band, sash)), skin.mul(eyeShade), eyes), { edge: [.8, 1.05, 1.5], threat: false }).mul(folds.mul(.5).add(.5));
  // Cloth stands off the skin: the hood most, and the band and sash over it.
  // and loose cloth on the trunk, the upper arms and the thighs, gathered where the wrapping starts.
  const loose = between(y, .47, .97, .05).mul(legs).mul(.026).add(between(y, 1.08, 1.4, .05).mul(trunk).mul(.014)).add(between(x, .2, .39, .04).mul(legs.oneMinus()).mul(.018)).mul(mx_noise_float(vec3(p.x.mul(8), y.mul(7), p.z.mul(8))).mul(.45).add(1));
  n.positionNode = positionLocal.add(normalLocal.mul(loose.add(head.mul(eyes.oneMinus()).mul(.007)).add(band.mul(.006)).add(sash.mul(.022)).add(skirt.mul(smoothstep(float(.835), float(1.0), y).oneMinus().mul(.024).add(.012))).add(shin.mul(.004))));
  return n;
}
export function createNinja() {
  const C = window.GardenCharacter; if (!C || !window.GardenCharacterRocketbox) return null;
  let person = null;
  try { person = C.create(THREE, { version: 1, character: 'midnight', height: 176, weight: 70, build: .4, shoulders: 1, waist: 1, hips: 1, legLength: 1 }); } catch (error) { console.warn('[cowninja] ninja', error); return null; }
  let dressed = null;
  function dress() {
    if (dressed === person.skeleton || !person.skeleton) return; dressed = person.skeleton;
    person.root.traverse(o => { if (!o.isSkinnedMesh) return; o.castShadow = true; o.frustumCulled = false;
      const wear = m => { if (/opacity/i.test(m.name) || m.alphaTest > .2) { const c = m.clone(); c.visible = false; return c; } return outfit(m); };
      o.material = Array.isArray(o.material) ? o.material.map(wear) : wear(o.material); });
    const head = person.byName.head; if (!head) return;
    if (!tails) {   // the knot and its two ends, stirring by themselves
      const mat = new THREE.MeshStandardNodeMaterial({ color: 0xa3100b, roughness: .85, side: THREE.DoubleSide }), down = positionLocal.y.negate();
      mat.positionNode = positionLocal.add(vec3(sin(time.mul(3.1).add(down.mul(14)).add(positionLocal.x.mul(20))).mul(down).mul(.14), 0, down.mul(-.35).add(sin(time.mul(2.3).add(down.mul(11))).mul(down).mul(.16))));
      const parts = [new THREE.SphereGeometry(.017, 8, 6)];
      for (const [px, tilt, len] of [[-.013, .16, .3], [.013, -.12, .38]]) { const g = new THREE.PlaneGeometry(.03, len, 1, 10); g.translate(0, -len / 2, 0); g.rotateZ(tilt); g.translate(px, 0, -.004); parts.push(g); }
      tails = parts.map(g => [g, mat]);
    }
    const knot = new THREE.Group(); knot.position.set(0, .16, -.118); for (const [g, mat] of tails) { const m = new THREE.Mesh(g, mat); m.castShadow = true; m.frustumCulled = false; knot.add(m); } head.add(knot);
  }
  return { person, dress };
}
function buildRider(cow) {
  const ninja = createNinja(); if (!ninja) return null;
  const { person, dress } = ninja;
  const seat = new THREE.Group(); seat.position.set(0, .93, .08); seat.rotation.y = Math.PI; seat.add(person.root); cow.body.add(seat);
  let seated = false;
  const sit = () => { if (!seated && person.skeleton) seated = !!person.motion.play?.('sitIdle', { loop: true, fade: 0, mask: 'full' }); return seated; };
  return { person, seat, dress, sit, mount: null };
}

export function createCow({ scene, physics, spawn, assets }) {
  const model = buildCow(assets), rider = buildRider(model); scene.add(model.group);
  const body = physics.dynamicBox([spawn.x, TUNE.rest + .1, spawn.z], TUNE.half, {
    mass: TUNE.mass, friction: 0, restitution: 0, linearDamping: 0, angularDamping: 0, dofs: physics.DOF.upright,
  });
  let yaw = spawn.yaw, charge = 0, speed = 0, lateral = 0, skid = 0, airborne = false, gait = 0, clock = 0, lean = 0, pitch = 0, bump = 0, lastVy = 0, shaken = false, stumbleT = 0, nextStumble = 0, toss = 0, kickT = 0, buckT = 0;
  const state = { x: spawn.x, y: 0, z: spawn.z, yaw, speed: 0, charge: 0, charging: false, skid: 0, airborne: false, forward: new THREE.Vector3(), velocity: new THREE.Vector3() };

  // One physics tick of control. keys: Set of 'w','a','s','d','shift','space'.
  function control(dt, keys, frozen = false) {
    const v = body.velocity(), fx = Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = Math.sin(yaw);
    speed = v[0] * fx + v[2] * fz; lateral = v[0] * rx + v[2] * rz;
    const t = body.read(); airborne = t.p[1] > TUNE.rest + .09 || Math.abs(v[1]) > 1.2;
    const gas = frozen ? 0 : (keys.has('w') ? 1 : 0) - (keys.has('s') ? 1 : 0), steer = frozen ? 0 : (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
    const wantCharge = !frozen && keys.has('shift') && gas > 0 && speed > 3;
    charge = Math.max(0, Math.min(1, charge + (wantCharge ? TUNE.chargeBuild : -TUNE.chargeFade) * dt));
    // Throttle: top speed rises with the charge meter; braking is strong; nothing changes in the air.
    const top = (TUNE.trot + (TUNE.charge - TUNE.trot) * charge) * (shaken ? .82 : 1);
    if (!airborne) {
      if (gas > 0) { if (speed < top) speed = Math.min(top, speed + (speed < 0 ? TUNE.brake : wantCharge ? TUNE.chargeAccel : TUNE.accel) * dt); }
      else if (gas < 0) speed = speed > .4 ? Math.max(0, speed - TUNE.brake * dt) : Math.max(-TUNE.reverse, speed - TUNE.accel * .6 * dt);
      else speed -= speed * Math.min(1, TUNE.drag * dt);
      if (speed > top) speed = Math.max(top, speed - TUNE.brake * .35 * dt);
      // Skid: braking while turning at speed lets the back end go; otherwise the hooves bite.
      const skidding = gas < 0 && steer !== 0 && Math.abs(speed) > 5;
      skid += ((skidding ? 1 : 0) - skid) * Math.min(1, dt * (skidding ? 9 : 3));
      const grip = TUNE.grip + (TUNE.skidGrip - TUNE.grip) * skid;
      lateral *= Math.exp(-grip * dt);
      // Steering: tight at a walk, wide at a charge; reversing flips it; a skid over-rotates.
      const fast = Math.min(1, Math.abs(speed) / TUNE.charge), rate = (TUNE.turnSlow + (TUNE.turnFast - TUNE.turnSlow) * fast) * (1 + skid * 1.1);
      yaw += steer * rate * dt * Math.min(1, Math.abs(speed) / 1.5 + .25) * (speed < -.2 ? -1 : 1);
      if (!frozen && keys.has('space')) { v[1] = TUNE.hop; airborne = true; keys.delete('space'); }
    }
    const nfx = Math.sin(yaw), nfz = -Math.cos(yaw), nrx = Math.cos(yaw), nrz = Math.sin(yaw);
    body.setVelocity(nfx * speed + nrx * lateral, v[1], nfz * speed + nrz * lateral);
    body.setSpin(0, 0, 0);
    bump = Math.max(bump, Math.max(0, lastVy - v[1] - 3) * .05); lastVy = v[1];
  }

  // Sync the model, animate the gallop, and publish state for the camera, AI and HUD.
  function update(dt) {
    const t = body.read(), v = body.velocity();
    state.x = t.p[0]; state.y = t.p[1] - TUNE.rest; state.z = t.p[2]; state.yaw = yaw; state.speed = speed; state.charge = charge;
    state.charging = charge > .35 && speed > TUNE.trot * .9; state.skid = skid; state.airborne = airborne; state.gait = gait; state.mounted = !rider || rider.seat.visible;
    state.forward.set(Math.sin(yaw), 0, -Math.cos(yaw)); state.velocity.set(v[0], v[1], v[2]);
    model.group.position.set(t.p[0], t.p[1] - TUNE.rest, t.p[2]); model.group.rotation.y = -yaw;
    const run = Math.min(1, Math.abs(speed) / TUNE.charge), moving = Math.min(1, Math.abs(speed) / 1.2);
    gait += dt * (.5 + Math.abs(speed) * .19) * moving; clock += dt;
    bump = Math.max(0, bump - dt * 2.5);
    // Shaken (a blast): every so often a stumble that costs it pace; the rider fights to stay on.
    if (shaken && !airborne) { nextStumble -= dt; if (nextStumble <= 0 && Math.abs(speed) > 2) { stumbleT = .45; nextStumble = 1.6 + (Math.sin(clock * 7.3) * .5 + .5) * 1.4; speed *= .75; bump = Math.min(1, bump + .4); } }
    stumbleT = Math.max(0, stumbleT - dt);
    // Standing still, now and then it tosses its head.
    toss = Math.max(0, toss - dt * 2.2); if (Math.abs(speed) < .5 && Math.sin(clock * .9 + spawn.x) > .995) toss = 1;
    // The barrel rises twice a stride at a walk and once at a gallop, rocks, and leans into turns.
    model.body.position.y = airborne ? 0 : Math.abs(Math.sin(gait * Math.PI * 2)) * .06 * run - bump * .25;
    pitch += ((airborne ? -v[1] * .03 : Math.sin(gait * Math.PI * 2 + 1) * .05 * run) - pitch) * Math.min(1, dt * 10); model.body.rotation.x = pitch;
    const turning = (lateral * -.05) + skid * Math.sign(lateral || 1) * -.12; lean += (turning - lean) * Math.min(1, dt * 6); model.body.rotation.z = Math.max(-.35, Math.min(.35, lean));
    const stumble = stumbleT > 0 ? Math.sin((1 - stumbleT / .45) * Math.PI) : 0;
    model.body.rotation.x += stumble * .12;
    // Kicking out behind, and bucking (hurt, or shaken): the hind end goes up, the head goes down.
    { const was = kickT; kickT = Math.max(0, kickT - dt / .62); if (was > .5 && kickT <= .5) state.kicked = true; } buckT = Math.max(0, buckT - dt / 1.5); const buck = buckT > 0 ? (1 - buckT) * 2.4 % 1 : 0, out = kickT > 0 ? 1 - kickT : buck, up = Math.sin(out * Math.PI);
    if (out > 0) { model.body.rotation.x -= up * .3; model.body.position.y += up * .2; }
    animateCow(model, { kick: airborne ? 0 : out, gait, run, moving, airborne, charge, turn: Math.max(-1, Math.min(1, -lean * 4)), time: clock, toss, stumble });
    if (rider && rider.seat.visible) {
      // He looks where the cow is about to be: into the turn, further round the harder it turns.
      { const R = rider, rate = R.yawWas === undefined || dt <= 0 ? 0 : Math.atan2(Math.sin(yaw - R.yawWas), Math.cos(yaw - R.yawWas)) / dt; R.yawWas = yaw;
        R.yawRate = (R.yawRate || 0) + (rate - (R.yawRate || 0)) * Math.min(1, dt * 6);
        const to = yaw + Math.max(-.9, Math.min(.9, R.yawRate * .55)), far = 9;
        if (Math.abs(R.yawRate) > .12 && R.person.motion.lookAt) R.person.motion.lookAt((R.lookPoint ??= new THREE.Vector3()).set(state.x + Math.sin(to) * far, 1.6 + state.y, state.z - Math.cos(to) * far));
        else R.person.motion.lookAt?.(null); }
      rider.dress(); rider.sit(); rider.person.motion.update(dt, { velocity: STILL }); // carried, not walking
      // He rides the cow's back: forward over the neck in a charge, rising and falling a beat behind it.
      rider.seat.rotation.x = .1 + charge * .32 + stumble * .35; rider.seat.position.y = .93 + Math.abs(Math.sin(gait * Math.PI * 2 + .6)) * .04 * run;
      rider.seat.rotation.z = shaken ? Math.sin(clock * 11) * .07 + stumble * .25 * Math.sign(Math.sin(clock * 3) || 1) : 0;
      // Getting on: the rider comes up from where you stood in an arc and lands in the seat.
      const m = rider.mount; if (m) { m.t += dt / m.T; const k = Math.min(1, m.t), e = 1 - (1 - k) * (1 - k); rider.seat.position.x = m.x * (1 - e); rider.seat.position.z = .08 + (m.z - .08) * (1 - e); rider.seat.position.y += m.y * (1 - e) + Math.sin(k * Math.PI) * .5; if (k >= 1) rider.mount = null; }
    }
  }

  // Shove from a hit (a truck, a pitchfork): an impulse in mass units, and the charge is knocked out of you.
  function hit(dx, dz, strength) { body.impulse(dx * strength * TUNE.mass, 0, dz * strength * TUNE.mass); charge *= .3; bump = Math.min(1, bump + .6); }
  function teleport(x, z, toYaw = yaw) { body.place(x, TUNE.rest + .05, z); body.setVelocity(0, 0, 0); yaw = toYaw; charge = 0; speed = 0; }
  function reset() { body.place(spawn.x, TUNE.rest + .1, spawn.z); body.setVelocity(0, 0, 0); yaw = spawn.yaw; charge = 0; speed = 0; }

  // Riderless: `keys` for control() that walk the cow to a point (the whistle), stopping `near` metres short.
  const auto = new Set();
  function steerTo(x, z, near = 2.6) {
    auto.clear(); const dx = x - state.x, dz = z - state.z, dist = Math.hypot(dx, dz); if (dist < near) { if (Math.abs(speed) > .5) auto.add('s'); return auto; }
    const cross = Math.sin(yaw) * dz + Math.cos(yaw) * dx, ahead = (Math.sin(yaw) * dx - Math.cos(yaw) * dz) / dist; // cross > 0: target to the right
    if (ahead < .96) auto.add(cross > 0 ? 'd' : 'a');
    if (ahead > -.2 && speed < Math.min(7, 1.5 + dist)) auto.add('w');
    return auto;
  }
  const setRider = on => { if (rider) { rider.seat.visible = on; if (!on) rider.mount = null; } };
  // Mounting from a point in the world: the rider vaults from there into the seat.
  function mountFrom(x, z, leap = null) {
    if (!rider) return; setRider(true);
    const dx = x - state.x, dz = z - state.z, c = Math.cos(yaw), s2 = Math.sin(yaw);   // into the cow's frame (the seat is turned round)
    rider.mount = { t: 0, x: dx * c + dz * s2, z: -dx * s2 + dz * c, y: -.75, T: .42 };
    if (leap?.(rider.person.motion)) rider.mount.T = .62; else rider.person.motion?.play?.('pkVault', { fade: .05, speed: 1.5, mask: 'full' });
  }
  const kick = () => { if (kickT > 0 || airborne || Math.abs(speed) > 9) return false; kickT = 1; return true; }, buck = () => { buckT = 1; };
  const setShaken = on => { shaken = on; if (on) nextStumble = .4; };
  return { state, control, update, hit, kick, buck, reset, teleport, steerTo, setRider, mountFrom, setShaken, body, model, TUNE };
}

// A herd cow: no physics and no rider, a coat of its own. Used by herd.js.
const COATS = [null, 0x8f8478, 0x5c5450, 0xd9c7ae, 0x7b6a5c, null, 0x4a4442, 0xb7a892];
export function buildHerdCow(assets, i = 0) { return buildCow(assets, { tint: COATS[i % COATS.length] }); }
