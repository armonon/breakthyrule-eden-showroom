// The police. A car comes up the road with its lights going, stops across it beyond the main gate, and its officers
// get out (they are people like any others: farmers.js runs them). The car is a real body once parked: ram it and it
// moves, and that is on you.
import * as THREE from 'three/webgpu';
import { TUNE } from '/cowninja/config.js';
import { groundGlow, setGlow } from '/cowninja/glow.js';

const HALF = [1.02, .78, 2.05], REST = .8;

export function createPolice({ scene, physics, assets, farmers, herd, cow, audio, onEvent, heightAt = () => 0 }) {
  const R = TUNE.response, cars = [], cube = new THREE.BoxGeometry(1, 1, 1);
  // The bar's two lamps and the light they throw. No real light: a halo under the car and a beam that turns round it,
  // painted on the ground (glow.js), so a car arriving never changes the scene's lights. Everything fades in.
  const BLUE = new THREE.Color(0x3060ff), RED = new THREE.Color(0xff2828);
  function build(kind) {
    const group = new THREE.Group(), model = assets?.clone?.('pickup'), owned = [];
    const paint = new THREE.MeshStandardMaterial({ color: kind === 'heavy' ? 0x20241f : 0x0f1d3a, roughness: .45, metalness: .5 }); owned.push(paint);
    if (model) { model.position.y = -REST; model.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); owned.push(o.material); o.material.color?.multiply(new THREE.Color(kind === 'heavy' ? 0x4a5246 : 0x38508a)); o.castShadow = true; } }); group.add(model); }
    else { const part = (x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(cube, paint); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; group.add(m); }; part(0, -.1, 0, 1.96, .7, 4.1); part(0, .5, -.3, 1.8, .62, 2.0); }
    const bar = [BLUE, RED].map((c, i) => { const mat = new THREE.MeshBasicMaterial({ color: 0x000000 }); owned.push(mat); const m = new THREE.Mesh(cube, mat); m.position.set(i ? .35 : -.35, .95, -.4); m.scale.set(.5, .14, .22); group.add(m); return m; });
    const halo = groundGlow(BLUE), beam = groundGlow(RED); owned.push(halo.material, beam.material); scene.add(halo, beam);
    scene.add(group); return { group, bar, halo, beam, owned, glow: 0 };
  }
  // Nothing is drawn before the first car, so the materials a car uses are built behind the loading bar from this.
  function warm() {
    const v = build('police'), w = build('heavy'); v.group.position.set(0, -50, 0); w.group.position.set(0, -50, 0);
    for (const o of [v, w]) { setGlow(o.halo, .5); setGlow(o.beam, .5); o.halo.position.set(0, -49.9, 0); o.beam.position.set(0, -49.9, 0); o.group.traverse(m => { m.frustumCulled = false; }); o.halo.frustumCulled = o.beam.frustumCulled = false; }
    return () => { for (const o of [v, w]) dispose(o); };
  }
  function dispose(car) {
    car.group.removeFromParent(); car.halo.removeFromParent(); car.beam.removeFromParent();
    for (const m of car.owned) m.dispose(); car.body?.remove(); car.body = null;
  }
  // Back to an empty road (a retry without reloading the page).
  function reset() { for (const car of cars) dispose(car); cars.length = 0; blocked = 0; }
  // A car arrives for stop `slot` with `count` officers of `role` ('police' or 'heavy').
  // `where`: a stop of its own, [x, z, yaw] (further down the road), instead of the next one of the roadblock.
  let blocked = 0;
  function arrive(role = 'police', count = 3, where = null) {
    if (!where && blocked >= R.roadblock.length) return false;
    const [x, z, yaw] = where || R.roadblock[blocked++], v = build(role);
    const car = { ...v, role, count, x, z, yaw, t: 0, body: null, hitAt: -9, home: [x, z], parked: false }; cars.push(car);
    v.group.position.set(x, REST, R.arriveFrom); audio?.siren?.(R.arriveSeconds); onEvent?.({ type: 'police-coming', role });
    return true;
  }
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  function update(dt, time, live) {
    for (const car of cars) {
      // The bar alternates blue and red smoothly (no hard on/off), and the whole display fades in as the car comes.
      car.glow = Math.min(1, car.glow + dt / .9); const g = car.glow * (car.wrecked ? 0 : 1), a = time * 5 * Math.PI;
      const blue = Math.max(0, Math.sin(a)) ** .6, red = Math.max(0, -Math.sin(a)) ** .6;
      car.bar[0].material.color.copy(BLUE).multiplyScalar(.15 + 2.2 * blue * g); car.bar[1].material.color.copy(RED).multiplyScalar(.15 + 2.2 * red * g);
      { const p = car.group.position, b = time * 5.5, h = heightAt(p.x, p.z) + .06;
        car.halo.position.set(p.x, h, p.z); car.halo.scale.set(11, 1, 11); car.halo.material.color.copy(BLUE).lerp(RED, red / (blue + red + 1e-3)); setGlow(car.halo, g * .35 * (.6 + .4 * Math.max(blue, red)));
        // the turning beam: a long oval reaching out from the car, swinging round with the beacon
        car.beam.position.set(p.x + Math.cos(b) * 6.5, h + .01, p.z + Math.sin(b) * 6.5); car.beam.rotation.y = -b; car.beam.scale.set(13, 1, 4.5);
        car.beam.material.color.copy(Math.sin(b * .5) > 0 ? BLUE : RED); setGlow(car.beam, g * .5); }
      if (!car.parked) {
        car.t += dt / R.arriveSeconds; const k = Math.min(1, car.t), ease = 1 - (1 - k) * (1 - k);
        car.group.position.set(car.x, REST, R.arriveFrom + (car.z - R.arriveFrom) * ease); car.group.rotation.y = -(Math.PI + (car.yaw) * Math.max(0, (k - .75) / .25));
        if (k >= 1) {
          car.parked = true; q.setFromAxisAngle(up, car.group.rotation.y);
          car.body = physics.dynamicBox([car.x, REST + .05, car.z], HALF, { mass: 1500, friction: .9, restitution: .05, linearDamping: .4, angularDamping: .6, com: [0, -.42, 0] });
          car.body.place(car.x, REST + .05, car.z, q.x, q.y, q.z, q.w);
          car.out = 0; car.next = 0;
          onEvent?.({ type: 'police-arrived', role: car.role, count: car.count, x: car.x, z: car.z });
        }
        continue;
      }
      // They get out one after another.
      if (car.out < car.count && (car.next -= dt) <= 0) { const i = car.out++, side = i % 2 ? 1 : -1, ox = car.x + side * (2.2 + (i >> 1) * 1.6), oz = car.z + 1.5 + (i >> 1) * 1.4; car.next = .22; farmers.spawn(car.role, ox, oz, [ox, oz + 3.5]); }
      const t = car.body.read(); car.group.position.set(t.p[0], t.p[1], t.p[2]); car.group.quaternion.set(t.q[0], t.q[1], t.q[2], t.q[3]);
      if (!live) continue;
      // Rammed by the cow you ride, or run into by your herd: the car is shoved, and it counts against you.
      const s = cow.state, d = Math.hypot(s.x - t.p[0], s.z - t.p[2]);
      if (s.mounted !== false && d < 3.1 && Math.abs(s.speed) > 5 && time - car.hitAt > 2) { car.hitAt = time; onEvent?.({ type: 'police-car-hit', by: 'cow', speed: Math.abs(s.speed), x: t.p[0], z: t.p[2] }); }
      for (const c of herd.cows) if (c.state === 'free' && c.speed > 5 && Math.abs(c.p.x - t.p[0]) < 2.6 && Math.abs(c.p.z - t.p[2]) < 2.6) {
        car.body.wake(); car.body.impulse(Math.sin(c.yaw) * c.speed * 260, 0, -Math.cos(c.yaw) * c.speed * 260); c.speed *= .5;
        if (time - car.hitAt > 2) { car.hitAt = time; onEvent?.({ type: 'police-car-hit', by: 'herd', speed: c.speed, x: t.p[0], z: t.p[2] }); }
      }
    }
  }
  return { arrive, update, reset, warm, cars };
}
