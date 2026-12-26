// Bodies that fall, reel and get up again. One ragdoll per person (the main game's, ragdoll-jolt.js, in this page's own
// physics world), kept and used again for as long as he lives.
//   fall     the skeleton goes to the physics: thrown by `velocity`, tipped over by `tip` (metres a second more for
//            every metre above `about`, so the head leads and the feet are left behind, or the other way round).
//   reel     a hard blow he stays on his feet for: the joints give way to the blow, then pull back to the pose he is
//            in. Lose too much of his balance and he goes down after all (`reeling` returns 'down').
//   rise     from where he lies, the way he lies: a get-up from the move library that begins on his back or on his
//            front, turned to match, with the ragdoll's own pose flowing into it.
import * as THREE from 'three/webgpu';
import { createRagdoll } from '/ragdoll-jolt.js';

const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const LEAF = /^(head|toes|wrist|thumb|index|middle|ring|pinky)/;   // bones the ragdoll does not carry that nothing else hangs from

export function createTumble({ physics, moves = null }) {
  const rigs = new Map(), still = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), q = new THREE.Quaternion(), g = new THREE.Quaternion();
  let reels = 0;
  function rigOf(person) {
    let r = rigs.get(person);
    if (r && r.skeleton !== person.skeleton) { r.rig.dispose(); rigs.delete(person); r = null; }
    if (!r) rigs.set(person, r = { skeleton: person.skeleton, rig: createRagdoll(physics.world, THREE, person) });
    return r.rig;
  }
  const bones = person => person.skeleton.bones, hips = person => person.byName?.root || person.skeleton.bones[0];

  function fall(person, { velocity, tip = 0, about = .95, wild = .8 }) {
    const rig = rigOf(person), sx = (Math.random() - .5) * wild, sz = (Math.random() - .5) * wild, speed = Math.hypot(velocity.x, velocity.z) || 1, nx = velocity.x / speed, nz = velocity.z / speed;
    rig.start({ velocity, impulse: y => a.set(nx * tip * (y - about) + sx * y, 0, nz * tip * (y - about) + sz * y) });
    return rig;
  }

  // ---- reeling
  function reel(person, dx, dz, force = 1, height = 1.35) {
    if (reels >= 3 || !person?.skeleton) return null;
    let rig; try { rig = rigOf(person); rig.start({ velocity: still, active: true, impulse: y => a.set(dx, .12, dz).multiplyScalar(force * 3.4 * Math.exp(-(((y - height) / .38) ** 2))) }); } catch (error) { console.warn('[cowninja] reel', error); return null; }
    reels++; return { rig, t: 0, last: .34 + .16 * force, force, anim: bones(person).map(o => o.quaternion.clone()), at: new THREE.Vector3() };
  }
  // Every frame, after the body has been posed. False once it is over.
  function reeling(person, R, dt) {
    R.t += dt; const k = R.t / R.last; if (k >= 1) { endReel(R); return false; }
    const list = bones(person); list.forEach((o, i) => R.anim[i].copy(o.quaternion)); R.at.copy(hips(person).position);
    let off = 0; for (let n = Math.max(1, Math.min(3, Math.round(dt * 60))); n--;) off = R.rig.drive(.16 + .84 * smooth(k * 1.15));
    if (off > .62) { endReel(R); return 'down'; }
    R.rig.apply(); const w = 1 - smooth((k - .62) / .38);
    list.forEach((o, i) => { if (LEAF.test(o.name)) o.quaternion.copy(R.anim[i]); else o.quaternion.slerpQuaternions(R.anim[i], q.copy(o.quaternion), w); });
    hips(person).position.lerpVectors(R.at, a.copy(hips(person).position), w); return true;
  }
  function endReel(R) { if (R && !R.over) { R.over = true; reels--; R.rig.end(); } }

  // ---- getting up. `place(x, z, yaw)` stands the person's root there, facing that way (yaw 0 looks to +z).
  function rise(person, place, { speed = 1.15 } = {}) {
    const rig = rigOf(person), root = hips(person), motion = person.motion; rig.apply(); person.root.updateWorldMatrix(true, true);
    const at = root.getWorldPosition(new THREE.Vector3()), turned = root.getWorldQuaternion(new THREE.Quaternion()), head = person.byName.head.getWorldPosition(a).clone();
    const up = b.set(0, 0, 1).applyQuaternion(turned).y > 0, pose = bones(person).map(o => o.quaternion.clone()), lies = Math.atan2(head.x - at.x, head.z - at.z);
    rig.end(); motion.stop?.(null, 0); motion.airborne?.(false); motion.crouch?.(0); motion.guard?.(0); motion.touch?.('L', null, null, 0); motion.touch?.('R', null, null, 0);
    let seconds = .9; const id = moves?.ready && moves.play(motion, up ? 'getUpBack' : 'getUpFront', { fade: 0, speed, max: speed });
    if (id) seconds = window.GardenAnim.duration(id) / speed; else if (window.GardenAnim?.has?.('getUp')) { motion.play('getUp', { fade: 0, speed: 1.2, mask: 'full' }); seconds = window.GardenAnim.duration('getUp') / 1.2; }
    // Where the clip's own head points at its first frame, so that the body can be turned to lie as he lies.
    place(at.x, at.z, 0); motion.update(1 / 60, { velocity: still }); person.root.updateWorldMatrix(true, true);
    root.getWorldPosition(b); person.byName.head.getWorldPosition(a); const from = Math.hypot(a.x - b.x, a.z - b.z) > .2 ? Math.atan2(a.x - b.x, a.z - b.z) : up ? Math.PI : 0;
    place(at.x, at.z, lies - from); person.root.updateWorldMatrix(true, true);
    root.parent.getWorldQuaternion(g).invert(); pose[bones(person).indexOf(root)].copy(g.multiply(turned));
    const R = { t: 0, seconds, pose, at: root.parent.worldToLocal(at.clone()), id }; blend(person, R, 0); return R;
  }
  function blend(person, R, k) { bones(person).forEach((o, i) => o.quaternion.slerpQuaternions(R.pose[i], q.copy(o.quaternion), k)); hips(person).position.lerpVectors(R.at, a.copy(hips(person).position), k); }
  // Every frame in place of the ordinary pose. False once he stands.
  function rising(person, R, dt) { R.t += dt; person.motion.update(dt, { velocity: still }); if (R.t < .5) blend(person, R, smooth(R.t / .5)); return R.t < R.seconds - .12; }

  function free(person) { const r = rigs.get(person); if (r) { rigs.delete(person); r.rig.dispose(); } }
  return { fall, reel, reeling, endReel, rise, rising, free, rigOf };
}
