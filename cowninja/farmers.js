// Farmers. They are the main game's people (the same Rocketbox characters, walk cycles and Jolt ragdoll as Eden's
// visitors and Open Match bots). They patrol; when they see or hear the cow they come for it with a pitchfork. Hit one
// at a charge and his skeleton becomes a physics ragdoll that carries the cow's velocity; reach him slowly and he
// stabs you instead.
import * as THREE from 'three/webgpu';
import { createRagdoll } from '/ragdoll-jolt.js';
import { animationPath, clearAnimationPath } from '/cowninja/animation-path.js';
import { TUNE } from '/cowninja/config.js';
import { mergeParts } from '/cowninja/merge.js';
import { gameSeconds } from '/cowninja/clock.js';

const SEE = 24, SEE_COS = Math.cos(1.05), HEAR = 13, RAM_SPEED = 5.5;
const LOOKS = ['harbor', 'boulevard', 'coast', 'midnight', 'boulevard', 'harbor'];

const PHONE = matchMedia?.('(pointer: coarse)').matches;   // phones work out far poses less often
export function createFarmers({ scene, physics, world, cow, blood, moves = null, onEvent, target = null }) {
  const cube = new THREE.BoxGeometry(1, 1, 1), C = window.GardenCharacter;
  const steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: .4, metalness: .8 }), shaftWood = new THREE.MeshStandardMaterial({ color: 0x6b5a48, roughness: .8 });
  const prodMat = new THREE.MeshStandardMaterial({ color: 0xd8b020, roughness: .5 });
  const farmers = [], still = new THREE.Vector3();
  const lampPolice = new THREE.MeshBasicMaterial({ color: 0x7fb0ff }), lampHeavy = new THREE.MeshBasicMaterial({ color: 0xff8a20 }), emberMat = new THREE.MeshBasicMaterial({ color: 0xff5a10 });

  // Roles (config.js deals them to the patrols): 'guard' has the fork; 'worker' is unarmed, runs to report what he
  // saw and then keeps out of the way; 'gunner' is a guard with a pistol; 'police' and 'heavy' arrive later (police.js)
  // with a pistol and with a launcher that lobs explosives. A 'drover' works the slaughter line (slaughter.js): unarmed
  // like a worker, with a cattle prod. `f.job` ({ x, z, field, pace }) sends anyone somewhere while nothing is wrong.
  const S = TUNE.staff, dark = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .5, metalness: .6 }), out = { x: 0, z: 0 };
  let nav = null, chase = null, chaseAt = -9; const reports = new Map();
  const fieldTo = (x, z) => { if (!nav) return null; const k = x + ',' + z; let f = reports.get(k); if (!f || f.version !== nav.version) reports.set(k, f = nav.field(x, z)); return f; };
  function make(route, i, role = S.roles[i % S.roles.length] || 'guard') {
    const group = new THREE.Group(), turn = new THREE.Group(); turn.rotation.y = Math.PI; group.add(turn);
    const look = { version: 1, character: LOOKS[i % LOOKS.length], height: 172 + (i * 7 % 16), weight: 82, build: .5, shoulders: 1, waist: 1, hips: 1, legLength: 1 };
    let person = null;
    try { person = C?.create(THREE, look); } catch (error) { console.warn('[cowninja] farmer', error); }
    if (person) { person.root.castShadow = true; turn.add(person.root); }
    // Police wear dark blue, heavy units drab green: the same people, their clothes tinted.
    if (person && (role === 'police' || role === 'heavy')) { const cloth = new THREE.Color(role === 'police' ? 0x3a4a8c : 0x56604a);
      person.root.traverse(o => { if (o.isSkinnedMesh) { const tint = m => { const c = m.clone(); c.color?.multiply(cloth); return c; }; o.material = Array.isArray(o.material) ? o.material.map(tint) : tint(o.material); } }); }
    const fork = new THREE.Group(); fork.position.set(.3, 1.05, -.2); group.add(fork);
    if (role === 'guard') {
      const shaft = new THREE.Mesh(cube, shaftWood); shaft.scale.set(.04, .04, 1.5); shaft.position.z = -.35; shaft.castShadow = true; fork.add(shaft);
      for (const x of [-.07, 0, .07]) { const t = new THREE.Mesh(cube, steel); t.scale.set(.02, .02, .3); t.position.set(x, 0, -1.2); fork.add(t); }
    } else if (role === 'drover') {   // a yellow cattle prod
      const rod = new THREE.Mesh(cube, prodMat); rod.scale.set(.03, .03, .85); rod.position.z = -.3; rod.castShadow = true; fork.add(rod);
    } else if (role !== 'worker') {   // a pistol, or the heavy unit's launcher; police carry a torch that marks them out in the dark
      const heavy = role === 'heavy', gun = new THREE.Mesh(cube, dark); gun.scale.set(heavy ? .13 : .05, heavy ? .13 : .09, heavy ? .95 : .26); gun.position.z = heavy ? -.35 : -.42; gun.castShadow = true; fork.add(gun);
      if (role !== 'gunner') { const lamp = new THREE.Mesh(cube, heavy ? lampHeavy : lampPolice); lamp.scale.set(.07, .07, .07); lamp.position.set(0, .12, heavy ? -.8 : -.5); fork.add(lamp); }
    }
    mergeParts(fork);
    scene.add(group);
    const f = { group, person, fork, route, at: 0, p: { x: route[0][0], z: route[0][1] }, yaw: 0, state: 'patrol', alert: 0, strike: 0, ragdoll: null, down: 0, seenAt: 0, shadowed: null, role, aim: 0, cool: 0 };
    group.position.set(f.p.x, 0, f.p.z); farmers.push(f); return f;
  }
  // A drover with a key goes through the pens' gates.
  function keyWalk(p, dx, dz) { const r = .35; if (!world.blockedButGates(p.x + dx, p.z + dz, r)) { p.x += dx; p.z += dz; return true; } if (!world.blockedButGates(p.x + dx, p.z, r)) { p.x += dx; return true; } if (!world.blockedButGates(p.x, p.z + dz, r)) { p.z += dz; return true; } return false; }
  // Things people say, shown over their heads (awareness.js) for a couple of seconds.
  // Staff who stand about have something to do with their hands: a yawn, a stretch, a look at the watch.
  function fidget(f, time) { f.boredAt ??= time + 2 + farmers.indexOf(f) * 1.7 % 9; if (time < f.boredAt) return; f.boredAt = time + 8 + farmers.indexOf(f) * 2.3 % 7; moves?.idle(f.person?.motion, 'bored', { fade: .35 }); }
  function callout(f, text, time) { if (f.ragdoll) return; f.say = text; f.sayUntil = time + 2.6; }
  // Routines at a post: a clip on loop while nothing is wrong (talking, smoking, leaning), dropped at the first alarm.
  const ACTS = { talk: ['idleTalk', 'talk'], smoke: ['leanRail'], watch: ['foldArms'], lean: ['leanRail'], phone: ['idleTalk'] };
  function startAct(f) { if (f.actLayer || !f.person?.motion?.play) return; const names = ACTS[f.act] || [f.act], A = window.GardenAnim, id = names.find(n => A?.has?.(n)); if (!id) return; f.actLayer = f.person.motion.play(id, { fade: .4, loop: true, mask: 'full', weight: 1 }) || true; }
  function stopAct(f) { if (!f.actLayer) return; const L = f.actLayer; f.actLayer = null; if (L !== true) f.person?.motion?.stop?.(L.id, .3); }
  // Someone arriving mid-mission (police.js): he walks to his post and holds it until he has a reason not to.
  function spawn(role, x, z, post = [x, z], { yaw = Math.PI, act = null } = {}) { const f = make([[x, z]], farmers.length, role); f.route = [post]; f.yaw = yaw; f.postYaw = act ? yaw : null; f.act = act; return f; }
  // Staff at fixed posts with a routine (config.js): two guards talking, a smoker, a guard watching from the gatehouse.
  // Everyone on the site at the start: the patrols, then the staff at their posts. Run again by reset().
  function populate() {
    world.patrols.forEach((route, i) => make(route, i));
    for (const p of S.posts || []) { const f = spawn(p.role, p.x, p.z, [p.x, p.z], { yaw: p.yaw, act: p.act }); if (p.act === 'smoke' && f.fork) { const ember = new THREE.Mesh(cube, emberMat); ember.scale.setScalar(.035); ember.position.set(-.05, .45, -.2); f.fork.add(ember); f.ember = ember; } }
  }
  populate();
  // Dragging a body: pulled along the ground toward a point (behind whoever drags it); hidden once dropped in hay.
  function drag(b, x, z, dt) { if (!b.ragdoll?.translate) return false; const t = b.ragdoll.pelvis(), dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz); if (d < .05) return true; const k = Math.min(d, 6 * dt) / d; b.ragdoll.translate(new THREE.Vector3(dx * k, 0, dz * k)); b.p.x = t.x + dx * k; b.p.z = t.z + dz * k; return true; }
  function hide(b) { b.hidden = true; b.found = true; b.group.visible = false; }
  const downNear = (x, z, reach = 1.8) => { let best = null, d = reach; for (const f of farmers) if (f.ragdoll && f.ragdoll.pelvis && !f.hidden) { const t = f.ragdoll.pelvis(), r = Math.hypot(t.x - x, t.z - z); if (r < d) { d = r; best = f; } } return best; };

  // Knock a farmer out: his own skeleton goes to the physics engine, thrown with the hitter's velocity plus lift.
  function knock(f, vx, vz, by = 'cow', { settled = false } = {}) {
    if (f.ragdoll) return;
    const speed = Math.hypot(vx, vz), tackled = by === 'tackle', lift = settled ? 0 : tackled ? 1.3 : 2.5 + speed * .28, tip = tackled ? 2.2 / (speed || 1) : 0;   // a tackle carries him backwards, off his feet, not into the air
    f.state = 'out'; f.down = 0; f.fork.visible = false; f.ragdoll = true;
    if (f.person?.skeleton) {
      try {
        f.person.motion.update(settled ? 0 : 1 / 60, { velocity: still });
        const rig = createRagdoll(physics.world, THREE, f.person);
        rig.start({ velocity: { x: vx * 1.1, y: lift, z: vz * 1.1 }, impulse: settled ? () => new THREE.Vector3() : y => new THREE.Vector3((Math.random() - .5) * 2.5 + vx * tip * (y - .9), tackled ? .4 : y * (1.2 + Math.random()), (Math.random() - .5) * 2.5 + vz * tip * (y - .9)) });
        f.ragdoll = rig;   // still culled: bound() follows the hips wherever the body is thrown
      } catch (error) { console.warn('[cowninja] ragdoll', error); f.person.motion.knockdown?.(new THREE.Vector3(vx, 0, vz), 2.2, { stay: true }); }
    } else f.person?.motion.knockdown?.(new THREE.Vector3(vx, 0, vz), 2.2, { stay: true });
    f.takedown = null;
    blood?.burst(f.p.x, settled ? .3 : 1.2, f.p.z, vx, vz, settled ? 5 : 14 + Math.min(18, speed));
    onEvent?.({ type: 'knockout', by, speed, farmer: f });
  }

  function beginTakedown(f, { sourceStart = 0, sourceEnd = window.GardenAnim?.duration('stealthVictim') } = {}) {
    if (f.ragdoll || f.takedown || !f.person || !window.GardenAnim?.has('stealthVictim')) return false;
    if (![sourceStart, sourceEnd].every(Number.isFinite) || sourceStart < 0 || sourceEnd <= sourceStart || sourceEnd > window.GardenAnim.duration('stealthVictim')) return false;
    const path = animationPath(window.GardenAnim, 'stealthVictim', f.person, { x: f.p.x, z: f.p.z, yaw: Math.PI - f.yaw, start: sourceStart, end: sourceEnd });
    if (!clearAnimationPath(world, path, 0)) return false;
    const motion = f.person.motion, previous = { state: f.state, alert: f.alert, strike: f.strike };
    motion.stop?.(null, .14); motion.airborne?.(false); motion.crouch?.(0); motion.guard?.(0);
    motion.touch?.('L', null, null, 0); motion.touch?.('R', null, null, 0);
    const layer = motion.play?.('stealthVictim', { fade: .18, speed: 0, start: sourceStart, mask: 'full', arms: true, weight: 1, hold: true });
    if (!layer) return false;
    f.takedown = { previous, layer, path }; f.state = 'takedown'; f.alert = 0; f.strike = 0; f.fork.visible = false; return true;
  }
  function poseTakedown(f, progress) {
    if (!f.takedown || f.ragdoll) return;
    const point = f.takedown.path.sample(progress);
    f.takedown.layer.t = point.time; f.p.x = point.x; f.p.z = point.z; f.group.position.set(point.x, 0, point.z);
  }
  function cancelTakedown(f) {
    if (!f.takedown || f.ragdoll) return;
    const { previous } = f.takedown; f.takedown = null; Object.assign(f, previous); f.fork.visible = true; f.person.motion.stop?.('stealthVictim', .18);
  }
  function finishTakedown(f) {
    if (!f.takedown || f.ragdoll) return;
    poseTakedown(f, 1); knock(f, 0, 0, 'takedown', { settled: true });
  }

  // The line from his eyes to someone above him, looked up a few times a second.
  function clearAbove(f, c, up, time) { if (time - (f.upAt ?? -9) > .2) { f.upAt = time; f.upClear = !world.lineBlocked(f.p.x, 1.65, f.p.z, c.x, up + 1.2, c.z); } return f.upClear; }
  // Walking back to a round or a post from wherever a chase or a rope took him: round the walls, not into them.
  function homeward(f, x, z, time) {
    if (!nav || Math.hypot(x - f.p.x, z - f.p.z) < 3) return null;
    if (time - (f.homeAt ?? -9) > .6) { f.homeAt = time; f.lostWay = !!world.sightBlocked?.(f.p.x, f.p.z, x, z); }
    return f.lostWay ? fieldTo(Math.round(x), Math.round(z))?.dir(f.p.x, f.p.z, out) : null;
  }
  let stabAt = -9; const hard = { ...TUNE.difficulty.night };   // how hard the night is (main.js sets it)
  const unarmed = f => f.role === 'worker' || f.role === 'drover';

  // A person's body is one skinned mesh that the character system never culls (its rest-pose bounds mean nothing once
  // it walks off). Here it gets a sphere that follows the hips (standing, thrown or lying as a ragdoll), so someone
  // behind the camera, or out of a lamp's or the moon's shadow reach, is not drawn into that pass.
  const hipAt = new THREE.Vector3();
  function bound(f) {
    const P = f.person; if (!P?.skeleton) return;
    if (f.boundFor !== P.skeleton) { f.boundFor = P.skeleton; f.bodies = []; f.hip = P.byName?.root || P.skeleton.bones?.[0] || null;   // the pelvis
      P.root?.traverse?.(o => { if (o.isSkinnedMesh) { o.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0); f.bodies.push(o); } }); }
    if (!f.hip?.matrixWorld || !f.bodies.length) return; hipAt.setFromMatrixPosition(f.hip.matrixWorld);
    for (const o of f.bodies) { const b = o.boundingSphere; o.frustumCulled = true; o.worldToLocal(b.center.copy(hipAt)); b.radius = 1.9 / (o.matrixWorld.getMaxScaleOnAxis() || 1); }
  }
  function update(dt, time, live) {
    const c = target ? target() : cow.state, foot = !!c.onFoot, up = foot ? Math.max(0, c.y || 0) : 0, high = up > 1.6;   // how far above the yard you are: nobody reaches you up there, and few look up
    // Police and heavy units share a radio: if any of them has you in sight, the rest of them know where to go.
    const radio = farmers.some(o => !o.ragdoll && o.state === 'chase' && (o.role === 'police' || o.role === 'heavy') && time - o.seenAt < 2.5);
    let aiming = farmers.filter(o => !o.ragdoll && o.aim > 0).length, stabbing = farmers.filter(o => !o.ragdoll && o.windup > 0).length;   // whose turn it is
    for (const f of farmers) {
      bound(f);
      if (f.ragdoll) {
        f.down += dt;
        if (f.ragdoll.apply) {
          f.ragdoll.apply();
          // He bleeds where he slides and lies: a trail while moving, a pool once he stops.
          if (blood && f.down < 14) { const t = f.ragdoll.pelvis(), v = f.ragdoll.velocity(), moving = Math.hypot(v.x, v.z);
            if (t.y < .5 && (f.down - (f.bledAt || 0)) > (moving > 1 ? .09 : .9)) { f.bledAt = f.down; blood.splat(t.x, t.z, moving > 1 ? .35 + Math.random() * .3 : .5 + Math.min(1.2, f.down * .12)); } }
        } else f.person?.motion.update(dt);
        continue;
      }
      // The attacker supplies the normalized clock. No patrol, perception or attack can move the paired victim.
      if (f.takedown) { f.person.motion.update(dt, { velocity: still }); continue; }
      // Reeling from a punch (or thrown off by a parry): no moving, no attacking, until it passes.
      if (f.stun > 0) { f.stun -= dt; f.windup = 0; f.group.position.set(f.p.x, 0, f.p.z); f.group.rotation.y = -f.yaw; f.person?.motion.update(dt); continue; }
      const dx = c.x - f.p.x, dz = c.z - f.p.z, dist = Math.hypot(dx, dz);
      // Perception: in front and in range, or close and loud (a charge, a skid).
      const facing = (Math.sin(f.yaw) * dx - Math.cos(f.yaw) * dz) / (dist || 1);
      // On foot the ninja is a small dark shape: seen from less far (less still when crouched), heard only by how he moves.
      // Someone busy at his post (talking, smoking, leaning) sees less far until something has caught his attention.
      const busy = f.act && f.state === 'patrol' && f.alert < .3 && f.atPost ? S.distracted : 1;
      // In a cardboard box: still, it is just a box; on the move, only someone close notices that boxes do not walk.
      const boxMove = c.boxed && !c.hidden ? TUNE.boxes.sightMoving : 1;
      const range = (foot ? SEE * (c.crouched ? S.seen.low : S.seen.stand) : SEE) * hard.sight * busy * boxMove * (high ? S.lookUp : 1);
      // Hidden (hay, a bush, a box, long grass) until someone walks right into you.
      const sees = live && (!c.hidden || dist < 1.3) && dist < range && facing > SEE_COS && (!high || (dist > (up - 1.6) / S.tooSteep && clearAbove(f, c, up, time))) && !(foot && !high && world.sightBlocked?.(f.p.x, f.p.z, c.x, c.z));
      const hears = live && !c.hidden && (foot ? Math.hypot(dist, up * 1.5) < HEAR * 1.25 * (c.noise || 0) : dist < HEAR * (c.charging || c.skid > .4 ? 1.6 : Math.abs(c.speed) > 6 ? 1 : .45));
      if (sees || hears) { f.alert = Math.min(1, f.alert + dt * (sees ? (foot ? (c.crouched ? S.seen.lowMind : 1) * hard.mind * (1.7 - dist / range) * (c.boxed ? TUNE.boxes.alertMoving : 1) : 1.8) : .9) * (foot && !(world.gates || []).some(g => g.open) ? TUNE.opening.alert : 1)); f.seenAt = time; f.heard = { x: c.x, z: c.z, at: time }; } else if (time - f.seenAt > (c.hidden ? 1.5 : 4)) f.alert = Math.max(0, f.alert - dt * (c.hidden ? .6 : .3));
      // A body on the ground, seen: whoever finds it knows something is wrong (a quiet takedown is only quiet until then).
      // An opened pen gate, seen: he goes to look (a broken one means trouble at once).
      if (live && (f.state === 'patrol' || f.state === 'search')) for (const g of world.gates || []) if (g.open && !(f.gatesSeen ||= new Set()).has(g.id)) {
        const gx = g.x - f.p.x, gz = g.z - f.p.z, gd = Math.hypot(gx, gz);
        if (gd < S.gateSight && (Math.sin(f.yaw) * gx - Math.cos(f.yaw) * gz) / (gd || 1) > SEE_COS && !world.sightBlocked?.(f.p.x, f.p.z, g.x, g.z)) {
          f.gatesSeen.add(g.id); f.alert = Math.max(f.alert, g.broken ? 1 : .7); f.seenAt = time; f.heard = { x: g.x, z: g.z, at: time }; callout(f, g.broken ? 'THE GATE\'S SMASHED!' : 'WHO OPENED THAT PEN?', time); }
      }
      if (live && (f.state === 'patrol' || f.state === 'search')) for (const b of farmers) if (b.ragdoll && !b.found && !b.hidden && b.ragdoll.pelvis) { const t = b.ragdoll.pelvis(), bx = t.x - f.p.x, bz = t.z - f.p.z, bd = Math.hypot(bx, bz);
        if (bd < S.bodySight && (Math.sin(f.yaw) * bx - Math.cos(f.yaw) * bz) / (bd || 1) > SEE_COS && !world.sightBlocked?.(f.p.x, f.p.z, t.x, t.z)) { b.found = true; f.alert = Math.max(f.alert, .9); f.seenAt = time; f.heard = { x: t.x, z: t.z, at: time }; callout(f, 'MAN DOWN!', time); onEvent?.({ type: 'body-found', farmer: f, body: b }); } }
      if (radio && live && f.state === 'patrol' && (f.role === 'police' || f.role === 'heavy') && dist < 70) { f.alert = 1; f.seenAt = time; }
      // Suspicious, with somewhere to look: he walks over to check (a call first), looks round, and goes back to his round.
      if (live && f.state === 'patrol' && f.alert > .35 && f.heard && time - f.heard.at < 12 && !unarmed(f)) { f.state = 'search'; f.search = { x: f.heard.x, z: f.heard.z, since: time, look: 0 }; stopAct(f); callout(f, ['WHO\'S THERE?', 'HELLO?', 'WHAT WAS THAT?'][farmers.indexOf(f) % 3], time); }
      if (f.state === 'search' && f.heard && f.heard.at > f.search.since && Math.hypot(f.heard.x - f.search.x, f.heard.z - f.search.z) > 3) { f.search.x = f.heard.x; f.search.z = f.heard.z; f.search.look = 0; }
      if ((f.state === 'patrol' || f.state === 'search') && f.alert >= 1) {
        stopAct(f); callout(f, unarmed(f) ? 'INTRUDER!' : f.role === 'police' || f.role === 'heavy' ? 'POLICE! DON\'T MOVE!' : 'HEY! YOU!', time);
        if (unarmed(f)) { f.state = 'flee'; f.report = S.reportPoints.reduce((a, r) => Math.hypot(r[0] - f.p.x, r[1] - f.p.z) < Math.hypot(a[0] - f.p.x, a[1] - f.p.z) ? r : a, S.reportPoints[0]); f.fleeFor = 0; }
        else f.state = 'chase';
        if (dist < 40 && moves?.idle(f.person?.motion, 'startled', { fade: .08, speed: 1.4, mask: 'upper' })) f.jumpUntil = time + .8;
        onEvent?.({ type: 'spotted', farmer: f });
      }
      if (f.state === 'chase' && f.alert <= 0) f.state = 'patrol';
      // Move: along the route, or straight at the cow.
      let tx, tz, pace, step = null;
      const ranged = f.role === 'gunner' || f.role === 'police' || f.role === 'heavy', W = f.role === 'heavy' ? S.heavy : S.pistol;
      if (f.state === 'flee') {   // a worker running to report: stop him before he gets there and nobody hears of it
        tx = f.report[0]; tz = f.report[1]; pace = S.fleeSpeed; step = fieldTo(tx, tz)?.dir(f.p.x, f.p.z, out); f.fleeFor += dt;
        if (Math.hypot(tx - f.p.x, tz - f.p.z) < 2 || f.fleeFor > 25) { f.state = 'cower'; f.alert = .2; f.person?.motion.play?.('crouchIdle', { fade: .3, loop: true, mask: 'full' }); onEvent?.({ type: 'reported', farmer: f }); }
      }
      else if (f.state === 'search') {
        tx = f.search.x; tz = f.search.z; pace = 1.9; const there = Math.hypot(tx - f.p.x, tz - f.p.z) < 1.6;
        if (nav && !there) step = fieldTo(Math.round(tx), Math.round(tz))?.dir(f.p.x, f.p.z, out);
        if (there || time - f.search.since > 20) { pace = 0; if (!f.search.look) f.person?.motion.play?.('lookAround', { fade: .25, mask: 'full' }); f.search.look += dt; f.alert = Math.max(.2, f.alert);
          if (f.search.look > 4.5 || time - f.search.since > 26) { f.state = 'patrol'; f.alert = .15; f.heard = null; callout(f, ['MUST BE NOTHING.', 'RATS AGAIN.', 'HUH.'][farmers.indexOf(f) % 3], time); } }
      }
      else if (f.state === 'cower') { tx = f.p.x; tz = f.p.z; pace = 0; f.alert = Math.min(f.alert, .2); }
      else if (f.state === 'chase') { tx = c.x; tz = c.z; pace = ranged && sees && dist < W.standoff ? 0 : 3.7;
        // Round the walls rather than into them, when there is no straight line to you.
        if (pace && nav && dist > 3 && world.sightBlocked?.(f.p.x, f.p.z, c.x, c.z)) { if (!chase || time - chaseAt > .5 || chase.version !== nav.version) { chase = nav.field(c.x, c.z); chaseAt = time; } step = chase.dir(f.p.x, f.p.z, out); } }
      else if (f.job) { tx = f.job.x; tz = f.job.z; pace = f.alert > .6 ? 0 : f.job.pace; step = f.job.field?.dir(f.p.x, f.p.z, out); }
      else { f.at %= f.route.length; const w = f.route[f.at]; tx = w[0]; tz = w[1]; pace = f.alert > .3 ? 0 : 1.25; step = homeward(f, tx, tz, time); if (Math.hypot(tx - f.p.x, tz - f.p.z) < .5) {
          // A worker stops at each point of his round and works there for a while before moving on.
          if (f.role === 'worker' && f.route.length > 1) { f.work = (f.work || 0) + dt; pace = 0; if (f.work > .2 && !f.working) { f.working = true; f.person?.motion.play?.('interact', { fade: .2, speed: .8, mask: 'upper' }); } if (f.work > 5.5) { f.work = 0; f.working = false; f.at = (f.at + 1) % f.route.length; } else if (f.working && f.work % 1.8 < dt) f.person?.motion.play?.('interact', { fade: .2, speed: .8, mask: 'upper' }); }
          // Anybody else stands a moment at every other point: a yawn, a stretch, a look at his watch (and a chance for you).
          else if (moves?.ready && f.at % 2 && f.route.length > 1 && f.alert < .1 && (f.rest = (f.rest || 0) + dt) < 3.4) { pace = 0; if (!f.resting) { f.resting = true; moves.idle(f.person?.motion, 'bored', { fade: .35 }); } }
          else { f.rest = 0; f.resting = false; f.at = (f.at + 1) % f.route.length; } } }
      const routed = step && (step.x || step.z), mx = routed ? step.x : tx - f.p.x, mz = routed ? step.z : tz - f.p.z, md = Math.hypot(mx, mz) || 1;
      if (f.state === 'patrol' && f.route.length === 1 && !f.job && md < .6) pace = 0;   // holding a post
      const atPost = f.state === 'patrol' && f.route.length === 1 && !f.job && md < .6; f.atPost = atPost;
      if (atPost && f.act && f.alert < .3) startAct(f); else if (f.actLayer && !atPost) stopAct(f);
      if (atPost && f.alert < .12 && dist < 45) fidget(f, time); else if (f.person?.motion.cnSoft && (pace || f.alert > .3) && !(f.jumpUntil > time)) moves?.settle(f.person.motion);
      const want = f.state === 'flee' || f.job && f.state === 'patrol' || f.state === 'search' && pace ? Math.atan2(mx, -mz) : atPost && f.alert < .3 ? f.postYaw ?? f.yaw : f.state === 'chase' || f.alert > .3 ? Math.atan2(dx, -dz) : Math.atan2(mx, -mz);
      let turn = want - f.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); f.yaw += turn * Math.min(1, dt * 6);
      let moving = false;
      if (pace && (f.state !== 'chase' || dist > 1.5)) moving = f.job?.key && f.state === 'patrol' ? keyWalk(f.p, mx / md * pace * dt, mz / md * pace * dt) : world.walk(f.p, mx / md * pace * dt, mz / md * pace * dt, .35);
      // Contact with the cow: rammed at speed, or close enough to stab.
      const along = dx * c.forward.x + dz * c.forward.z, side = Math.abs(dx * c.forward.z - dz * c.forward.x), closing = Math.hypot(c.velocity.x, c.velocity.z);
      if (live && !foot && dist < 1.9 && -along < 1.75 && -along > -1.2 && side < .8 && closing > RAM_SPEED) { knock(f, c.velocity.x, c.velocity.z); continue; }
      f.strike = Math.max(0, f.strike - dt);
      // His attack is telegraphed: the fork draws back for 0.45 s (a glint), then drives home if you are still in reach.
      // That beat is what a guard raised in time parries.
      // Guns and launchers: he stops, takes aim for a beat (a glint), and fires. Moving fast, keeping low and being far
      // away all spoil the shot. A launcher lobs at where you will be; the blast has its own warning.
      if (ranged && live && f.state === 'chase') {
        if (f.cool > 0) { f.cool -= dt; f.aim = 0; }
        else if (!f.aim && f.role !== 'heavy' && aiming >= S.shooters) { /* others have the shot */ }
        else if (dist > W.min && dist < W.range && (sees || (f.role === 'heavy' && f.alert >= 1))) {
          if (!f.aim) { aiming++; onEvent?.({ type: 'aiming', farmer: f }); if (f.role !== 'heavy') f.aimLayer = f.person?.motion.play?.('pistolAim', { fade: .12, mask: 'upper', hold: true, arms: true }); } f.aim += dt;
          if (f.aim >= W.aim) { f.aim = 0; f.cool = W.cooldown;
            if (f.aimLayer) { f.person?.motion.stop?.('pistolAim', .1); f.aimLayer = null; }
            f.person?.motion.play?.(f.role === 'heavy' ? 'throw' : 'pistolShoot', { fade: .05, speed: f.role === 'heavy' ? 1.3 : 1, mask: 'upper', arms: true });
            if (f.role === 'heavy') onEvent?.({ type: 'lob', farmer: f, x: c.x + c.velocity.x * W.lead, z: c.z + c.velocity.z * W.lead });
            else { const chance = Math.max(.06, Math.min(.95, W.accuracy - Math.hypot(c.velocity.x, c.velocity.z) * W.dodge - dist / W.range * .35)) * (c.crouched ? .7 : 1);
              onEvent?.({ type: 'shot', farmer: f, hit: Math.random() < chance, dx: dx / (dist || 1), dz: dz / (dist || 1) }); } }
        } else { f.aim = 0; if (f.aimLayer) { f.person?.motion.stop?.('pistolAim', .2); f.aimLayer = null; } }
      }
      if (f.role !== 'guard') { /* only guards use the fork */ }
      else if (f.windup > 0) { f.windup -= dt; if (f.windup <= 0 && live && dist < 2.3 && up < 1.5) onEvent?.({ type: 'stabbed', farmer: f, dx: dx / (dist || 1), dz: dz / (dist || 1) }); }
      else if (live && f.state === 'chase' && dist < 1.9 && up < 1.5 && f.strike <= 0 && stabbing < S.stabbers && time - stabAt > S.stabGap) { f.strike = 1.5; f.windup = .45; stabbing++; stabAt = time; onEvent?.({ type: 'windup', farmer: f }); }
      // Pose: the character animates itself from how fast its root is moving; the fork comes up in a chase.
      if (live && f.state === 'chase' && dist < 1.9 && f.strike > 1.25) f.person?.motion.play?.('swingA', { fade: .06, speed: 1.5, mask: 'upper' });
      f.group.position.set(f.p.x, 0, f.p.z); f.group.rotation.y = -f.yaw;
      // Far from the action, a person's pose is worked out every third frame (with the time saved up), not every frame.
      if (f.person) { if (f.shadowed !== f.person.skeleton && f.person.skeleton) { f.shadowed = f.person.skeleton; f.person.root.traverse(o => { if (o.isSkinnedMesh) o.castShadow = true; }); }
        // Something caught his attention: the head goes there first, before the feet do (the place he last saw or heard you).
        if (f.person.motion.lookAt) { const h = f.heard, on = f.alert > .12 && h && time - h.at < 3; f.person.motion.lookAt(on ? (f.lookPoint ??= new THREE.Vector3()).set(h.x, 1.45, h.z) : null); }
        f.lodDt = (f.lodDt || 0) + dt; f.lodN = (f.lodN || 0) + 1; if (f.lodN % (dist < (PHONE ? 14 : 45) ? 1 : PHONE && dist < 30 ? 2 : PHONE ? 4 : 3) === 0) { f.person.motion.update(f.lodDt); f.lodDt = 0; } }
      f.fork.rotation.x = f.state === 'chase' ? -.1 : .9; f.fork.position.z = -.2 - (f.strike > 1 ? (f.strike - 1) * 2.2 : 0);
    }
  }
  // A blow from the fists (fight.js). Health 40: a few jabs, or a combo and a haymaker. Returns {ko}.
  const blowDir = new THREE.Vector3();
  function hurt(f, damage, dx, dz, { tier = 'light', finisher = false, force = 2 } = {}) {
    if (f.ragdoll || f.takedown) return { ko: false };
    f.hp = (f.hp ?? 40) - damage;
    if (f.state !== 'chase') { f.state = 'chase'; f.alert = 1; f.seenAt = gameSeconds(); }
    if (f.hp <= 0 || finisher) { knock(f, dx * (finisher ? 6.5 : 3.2), dz * (finisher ? 6.5 : 3.2), 'fists'); return { ko: true }; }
    f.stun = (tier === 'heavy' ? .8 : .38) * TUNE.fists.stun; f.windup = 0; f.strike = Math.max(f.strike, .6);
    world.walk(f.p, dx * (tier === 'heavy' ? .7 : .25), dz * (tier === 'heavy' ? .7 : .25), .35);
    try { f.person?.motion.hit?.(blowDir.set(dx, 0, dz), (tier === 'heavy' ? 1.5 : .9) * (moves?.ready ? .5 : 1), { fall: false }); } catch { /* pose only */ }
    moves?.play(f.person?.motion, tier === 'heavy' ? 'hurtHeavy' : 'hurtLight', { fade: .05, speed: 1.25 });
    blood?.burst(f.p.x, 1.5, f.p.z, dx * 2, dz * 2, tier === 'heavy' ? 5 : 2);
    return { ko: false };
  }
  const stun = (f, seconds) => { if (f && !f.ragdoll) { f.stun = Math.max(f.stun || 0, seconds); f.windup = 0; try { f.person?.motion.hit?.(blowDir.set(-Math.sin(f.yaw), 0, Math.cos(f.yaw)), 1.2, { fall: false }); } catch { /* pose only */ } } };
  // The nearest standing farmer within `reach` of a point, and whether that point is behind him (a takedown).
  function nearest(x, z, reach = 1.6) {
    let best = null, bestD = reach;
    for (const f of farmers) { if (f.ragdoll || f.takedown) continue; const d = Math.hypot(f.p.x - x, f.p.z - z); if (d < bestD) { bestD = d; best = f; } }
    if (!best) return null;
    const facing = (Math.sin(best.yaw) * (x - best.p.x) - Math.cos(best.yaw) * (z - best.p.z)) / (bestD || 1);
    return { farmer: best, behind: facing < .25, unaware: best.state !== 'chase' };
  }
  // Sent to look: a man with nothing better to do goes to a point and searches round it (the hunt in main.js).
  function sendTo(f, x, z, words) { const time = gameSeconds(); f.heard = { x, z, at: time }; f.state = 'search'; f.search = { x, z, since: time, look: 0 }; f.alert = Math.max(f.alert, .4); f.seenAt = time; f.gatesSeen ||= new Set(); stopAct(f); if (words) callout(f, words, time); }
  const free = f => !f.ragdoll && !f.takedown && !f.job && f.state === 'patrol' && !unarmed(f) && !(f.stun > 0);
  // A sound at a point (the whistle): everyone within `radius` grows suspicious and looks that way.
  function noise(x, z, radius, amount = .5) { for (const f of farmers) if (!f.ragdoll && !f.takedown && Math.hypot(f.p.x - x, f.p.z - z) < radius) { f.heard = { x, z, at: gameSeconds() }; f.alert = Math.min(.95, f.alert + amount); f.seenAt = gameSeconds(); } }
  // Back to the start (a retry without reloading the page): everyone who arrived leaves, everyone knocked down is
  // taken out of the physics world, and the staff are made afresh at their rounds and posts.
  function reset() {
    for (const f of farmers) {
      if (f.ragdoll && f.ragdoll !== true) { try { f.ragdoll.dispose?.(); } catch (error) { console.warn('[cowninja] ragdoll reset', error); } }
      f.group.removeFromParent();
      f.fork?.traverse(o => { if (o.isMesh && o.geometry !== cube) o.geometry.dispose(); });   // merged for this one person
      if (f.person) { try { C?.dispose?.(f.person); } catch (error) { console.warn('[cowninja] farmer reset', error); } }
    }
    farmers.length = 0; stabAt = -9; chase = null; chaseAt = -9; reports.clear(); populate();
  }
  const alertLevel = () => farmers.reduce((m, f) => f.ragdoll ? m : Math.max(m, f.state === 'chase' ? 1 : f.alert), 0);
  return { farmers, update, spawn, sendTo, free, hard, reset, drag, hide, downNear, callout, setNav(n) { nav = n; }, knock, hurt, stun, beginTakedown, poseTakedown, cancelTakedown, finishTakedown, nearest, noise, alertLevel, standing: () => farmers.filter(f => !f.ragdoll), out: () => farmers.filter(f => f.ragdoll).length, alerted: () => farmers.some(f => f.state === 'chase') };
}
