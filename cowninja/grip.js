// What people hold, held in their hands. A tool is a group whose origin is the rear grip and whose length runs along
// -z (the fork's tines, the pistol's barrel). Each stance says where the tool wants to be in the body's own frame
// (x to his right, y up, z behind him; pitch lifts the point, yaw swings it to his left); the hands are asked to go to
// the grips, and once the body has been posed the tool is laid through the hands where they really are. A man who is
// hit swings it about with his hand; a man knocked off his feet drops it, and it falls.
import * as THREE from 'three/webgpu';

//                     x     y     z     pitch  yaw   rate   front hand along the shaft (0: one hand)
const STANCE = {
  carry:      [.36, 1.02, -.2, 1.42, 0, 8, 0],
  ready:      [.2, 1.02, -.1, .1, .22, 10, .55],
  // The fork's four ways of coming at you: how he draws back is what tells you which.
  thrustBack: [.3, 1.12, .24, .02, .1, 14, .5], thrustHit: [.12, 1.16, -.5, .02, .08, 34, .5],
  slamBack:   [.16, 1.62, .12, 1.75, .1, 13, .42], slamHit: [.12, 1.05, -.42, -.5, .1, 30, .42],
  sweepBack:  [.34, .98, -.02, .05, -1.25, 13, .5], sweepHit: [-.02, .92, -.34, -.12, 1.25, 26, .5],
  shoveBack:  [.34, 1.1, -.12, .15, 1.35, 14, .6], shoveHit: [.32, 1.24, -.5, .1, 1.45, 30, .6],
  chargeRun:  [.24, 1.0, -.16, .02, .14, 12, .55],
  // One hand: a pistol at his side and levelled, a prod.
  hang:       [.34, .86, -.1, -1.15, 0, 8, 0], aim: [.12, 1.42, -.52, 0, .05, 14, 0], whipBack: [.3, 1.7, .05, 1.2, 0, 14, 0], whipHit: [.0, 1.25, -.5, -.6, .2, 28, 0],
};

export function createGrip({ scene, physics }) {
  const at = new THREE.Vector3(), front = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), qp = new THREE.Quaternion(), r = new THREE.Vector3(), l = new THREE.Vector3(), zero = new THREE.Vector3(), euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const palm = (person, side, out) => { const w = person.byName['wrist.' + side], f = person.cnPalm?.[side] ?? ((person.cnPalm ??= {})[side] = w.children.find(o => /^middle/.test(o.name)) || w.children[0] || w); w.getWorldPosition(out); return f === w ? out : out.lerp(f.getWorldPosition(dir), .8); };
  function make(tool, { two = false, size = [.04, .04, .75], centre = [0, 0, -.35], mass = 3 } = {}) { return { tool, two, size, centre, mass, now: STANCE[two ? 'carry' : 'hang'].slice(0, 5), stance: two ? 'carry' : 'hang', home: tool.parent, rel: new THREE.Quaternion(), body: null, held: true }; }
  // Before the body is posed: ease the tool's place towards the stance and ask the hands to meet it there.
  function reach(G, person, frame, stance, dt) {
    if (!G.held) return; const S = STANCE[stance] || STANCE.carry, k = 1 - Math.exp(-S[5] * dt); G.stance = stance;
    for (let i = 0; i < 5; i++) G.now[i] += (S[i] - G.now[i]) * k;
    frame.updateWorldMatrix(true, false); at.set(G.now[0], G.now[1], G.now[2]); front.set(0, 0, -(S[6] || .5)).applyEuler(euler.set(G.now[3], G.now[4], 0)).add(at);
    frame.localToWorld(at); frame.localToWorld(front);
    person.motion.touch?.('R', at, null, 1, 'grab'); person.motion.touch?.('L', S[6] ? front : null, null, S[6] ? 1 : 0, 'grab'); G.two = !!S[6];
  }
  const letGo = person => { person.motion.touch?.('L', null, null, 0); person.motion.touch?.('R', null, null, 0); };
  // After: the tool goes where the hands are. `loose`: his arms are not his own (a blow, a fall), so it swings with the hand.
  function follow(G, person, frame, { loose = false } = {}) {
    if (!G.held) return; const t = G.tool, wrist = person.byName['wrist.R']; palm(person, 'R', r);
    if (loose) wrist.getWorldQuaternion(q).multiply(G.rel);
    else {
      frame.getWorldQuaternion(qp); q.setFromEuler(euler.set(G.now[3], G.now[4], 0)).premultiply(qp);
      if (G.two) { palm(person, 'L', l); dir.subVectors(l, r); if (dir.lengthSq() > .03) q.setFromRotationMatrix(m.lookAt(r, l, Math.abs(dir.y) > .97 * dir.length() ? front.set(1, 0, 0) : up)); }
      G.rel.copy(wrist.getWorldQuaternion(qp)).invert().multiply(q);
    }
    t.parent.updateWorldMatrix(true, false); t.position.copy(t.parent.worldToLocal(r)); t.quaternion.copy(t.parent.getWorldQuaternion(qp).invert()).multiply(q);
  }
  // Out of his hands: it becomes a thing of its own, thrown the way he goes.
  function drop(G, vx = 0, vz = 0) {
    if (!G.held || G.body) return; G.held = false; const t = G.tool; t.updateWorldMatrix(true, false); t.getWorldPosition(at); t.getWorldQuaternion(q); scene.attach(t); t.visible = true;
    r.set(...G.centre).applyQuaternion(q).add(at); r.y = Math.max(.08, r.y);
    G.body = physics.dynamicBox([r.x, r.y, r.z], G.size, { mass: G.mass, friction: .7, restitution: .2, angularDamping: .4, quat: [q.x, q.y, q.z, q.w] });
    G.body.setVelocity(vx * .7 + (Math.random() - .5) * 2, 1.6 + Math.random() * 1.5, vz * .7 + (Math.random() - .5) * 2); G.body.setSpin((Math.random() - .5) * 9, (Math.random() - .5) * 6, (Math.random() - .5) * 9); G.age = 0;
  }
  function lie(G, dt) { if (!G.body || (G.age += dt) > 8) return; const s = G.body.read(); q.set(...s.q); G.tool.quaternion.copy(q); G.tool.position.set(...s.p).sub(r.set(...G.centre).applyQuaternion(q)); }
  // Picked up again (he got to his feet).
  function take(G) { if (G.held) return; G.body?.remove(); G.body = null; G.held = true; G.home.attach(G.tool); }
  function dispose(G) { G.body?.remove(); G.body = null; G.tool.removeFromParent(); }
  return { make, reach, follow, letGo, drop, lie, take, dispose, STANCE };
}
