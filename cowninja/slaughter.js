// The slaughter line: why you cannot take all night. Every TUNE.line.every seconds a drover takes one cow out of her
// pen (the hall's first, then the farm's) on a rope, walks her to the kill floor, and `hold` seconds later she is dead.
// You stop it by putting him down, by letting him see you (he drops the rope and runs to report it), or by cutting her
// loose (E). Every cow they take makes the next call come sooner. With no drovers left standing the line stops until
// another man comes on shift, a few times in a night; after that it is quiet for good.
//
// The same rope is what makes a loose cow worth looking after: a cow that has strayed, or a herd you have walked away
// from, is roped by any guard with nothing better to do and taken the same way.
//
//   lines    one entry per cow on her way: { cow, by, kind: 'line' | 'catch', phase: 'fetch' | 'lead' | 'hold', left }
//   clock    seconds to the next call; it stands still while a cow is on her way
import * as THREE from 'three/webgpu';
import { createNav } from '/cowninja/nav.js';
import { TUNE } from '/cowninja/config.js';
import { temperOf } from '/cowninja/names.js';

export function createSlaughter({ scene, world, herd, farmers, leader, onEvent = () => {} }) {
  const L = TUNE.line, lines = [], ropes = [];
  // Routes for a man with the keys: the same grid as the herd's, with every pen gate open.
  const keys = createNav({ world: { blocked: world.blockedButGates } });
  const stations = L.stations.map(([x, z]) => ({ x, z, field: keys.field(x, z) }));
  let clock = L.first, turn = 0, catchIn = L.catchEvery, stopped = false, taken = 0, rescued = 0, relief = 0, reliefs = 0;
  let pace = 1;   // how hard the night is: the clock's length (main.js)
  const between = () => Math.max(L.least, L.every - taken * L.faster) * pace;
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x9a8258, roughness: .95 }), ropeGeo = new THREE.CylinderGeometry(.014, .014, 1, 5);
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(ropeGeo, ropeMat); m.visible = false; m.frustumCulled = false; scene.add(m); ropes.push(m); }
  const a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  const idle = f => !f.ragdoll && !f.takedown && f.state === 'patrol' && !f.job && f.alert < .3 && !(f.stun > 0);
  const holds = f => !f.ragdoll && !f.takedown && f.state === 'patrol' && !(f.stun > 0);
  const drovers = () => farmers.farmers.filter(f => f.role === 'drover' && (!f.ragdoll || f.floored));
  const away = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

  function next() {   // whose turn it is: the hall's cows first, then whichever pen is the shortest walk
    let best = null, bd = 1e9;
    for (const c of herd.cows) { if (c.state !== 'penned' || lineOf(c)) continue; const g = world.gates.find(o => o.id === c.pen.id); if (g?.open) continue;
      const d = (c.pen.id === 'hall' ? 0 : 1000 + stations[0].field.steps(c.p.x, c.p.z) * 10) + (g ? away(c.p, g) : 0); if (d < bd && stations[0].field.steps(c.p.x, c.p.z) >= 0) { bd = d; best = c; } }
    return best;
  }
  // Whether anybody is next is asked every frame; the walk through every pen is made four times a second.
  let askAgain = 0, someone = null; const upNext = () => { if (askAgain <= 0 || someone && someone.state !== 'penned') { askAgain = .25; someone = next(); } return someone; };
  function call() {
    const cow = next(); if (!cow) return false;
    const by = drovers().filter(idle).sort((p, q) => away(p.p, cow.p) - away(q.p, cow.p))[0]; if (!by) return false;
    lines.push({ cow, by, kind: 'line', phase: 'fetch', left: 0, station: stations[turn++ % stations.length], at: null, trail: [] });
    onEvent({ type: 'line-call', cow }); return true;
  }
  // Over: she is loose again (or back in her pen), and he goes back to what he was doing.
  function drop(line, why) {
    const i = lines.indexOf(line); if (i < 0) return; lines.splice(i, 1); if (line.by.job?.line === line) line.by.job = null;
    const roped = line.phase !== 'fetch'; if (roped) herd.cut(line.cow);
    if (line.kind === 'line') clock = Math.max(clock, roped ? L.afterRescue : 12);
    if (roped && why !== 'reset' && why !== 'gone') { rescued++; onEvent({ type: 'line-cut', cow: line.cow, by: line.by, why }); }
  }
  const lineOf = cow => lines.find(l => l.cow === cow) || null;
  const cut = cow => { const l = lineOf(cow); if (l) drop(l, 'cut'); return !!l; };

  // A cow nobody is minding, near a guard with nothing better to do.
  function stray(dt) {
    catchIn -= dt; if (catchIn > 0 || lines.some(l => l.kind === 'catch')) return; catchIn = 1;
    if (herd.order.type === 'charge') return;
    const free = herd.cows.filter(c => c.state === 'free'), lead = leader(); let best = null, bd = L.catchReach;
    if (!free.length) return; const alone = free.every(c => away(c.p, lead) > L.alone);
    for (const c of free) {
      if (c.speed > 4 || !(alone || (away(c.p, lead) > L.stray && free.filter(o => o !== c && away(o.p, c.p) < L.company).length < 2))) continue;
      if (stations[0].field.steps(c.p.x, c.p.z) < 0) continue;
      for (const f of farmers.farmers) if ((f.role === 'guard' || f.role === 'gunner') && idle(f)) { const d = away(f.p, c.p); if (d < bd) { bd = d; best = { cow: c, by: f }; } }
    }
    if (!best) return; catchIn = L.catchEvery;
    lines.push({ ...best, kind: 'catch', phase: 'fetch', left: 0, station: stations[turn++ % stations.length], at: null, trail: [], since: 0 });
    farmers.callout(best.by, 'ONE\'S GOT OUT!', now); onEvent({ type: 'line-stray', cow: best.cow });
  }

  let now = 0;
  function update(dt, time, { live = true, alarm = false } = {}) {
    now = time; askAgain -= dt; if (!live) { draw(); return; }
    const men = drovers().length, waiting = herd.penned > 0 && !!upNext();
    if (!men && !stopped) { stopped = true; relief = reliefs < L.reliefs ? L.relief * pace : 0; if (herd.penned) onEvent({ type: 'line-stopped', relief }); }
    if (men) stopped = false;
    if (stopped && relief > 0 && farmers.spawn && herd.penned) { relief -= dt; if (relief <= 0) { reliefs++; const [x, z] = L.reliefFrom, s = stations[turn % stations.length]; farmers.spawn('drover', x, z, [s.x - 2, s.z], { yaw: Math.PI / 2, act: 'watch' }); stopped = false; clock = Math.min(clock, 12); onEvent({ type: 'line-relief' }); } }
    if (lines.filter(l => l.kind === 'line').length < L.together && men && waiting) { clock -= dt / (alarm ? L.hurry : 1); if (clock <= 0) { if (call()) clock = between(); else clock = 4; } }
    stray(dt);
    for (const l of [...lines]) {
      const { cow, by } = l;
      if (!holds(by)) { drop(l, by.ragdoll || by.takedown ? 'down' : 'seen'); continue; }
      if (l.phase === 'fetch') {
        const wanted = l.kind === 'line' ? 'penned' : 'free';
        if (cow.state !== wanted || (l.kind === 'line' && world.gates.find(g => g.id === cow.pen.id)?.open)) { drop(l, 'gone'); continue; }
        if (l.kind === 'catch' && ((l.since += dt) > 25 || away(cow.p, leader()) < 9)) { drop(l, 'gone'); continue; }
        if (!l.at || away(l.at, cow.p) > 2) { l.at = { ...cow.p }; by.job = { line: l, key: l.kind === 'line', x: cow.p.x, z: cow.p.z, pace: l.kind === 'line' ? L.pace * 1.5 : L.catchPace, field: (l.kind === 'line' ? keys : herd.nav).field(cow.p.x, cow.p.z) }; }
        by.job.x = cow.p.x; by.job.z = cow.p.z;
        if (l.kind === 'line' && Math.hypot(by.p.x - cow.p.x, by.p.z - cow.p.z) < 16) world.ajar(cow.pen.id, 1);
        if (away(by.p, cow.p) < 1.9 && herd.rope(cow)) {
          l.phase = 'lead'; l.trail = [{ ...cow.p }, { ...by.p }]; l.pen = l.kind === 'line' ? cow.pen.id : null;
          by.job = { line: l, key: true, x: l.station.x, z: l.station.z, pace: 0, field: l.station.field }; onEvent({ type: 'line-led', cow, kind: l.kind });
        }
      } else {
        if (cow.state !== 'led') { drop(l, 'gone'); continue; }   // a blast got to her first
        // He walks the route; she follows in his steps at the end of the rope, dragging her feet as her temper has it.
        const last = l.trail[l.trail.length - 1]; if (away(last, by.p) > .35) l.trail.push({ ...by.p });
        const slack = away(by.p, cow.p); while (l.trail.length > 1 && away(l.trail[0], cow.p) < .6) l.trail.shift();
        const aim = l.trail[0] || by.p; cow.leadTo = slack > L.rope ? { x: aim.x, z: aim.z } : { ...cow.p };
        if (l.phase === 'lead') {
          by.job.pace = slack > L.rope + 1.1 ? 0 : L.pace * temperOf(cow).led * (alarm ? 1.2 : 1);
          if (l.pen && world.gates.find(g => g.id === l.pen && !g.open && Math.hypot(g.x - cow.p.x, g.z - cow.p.z) < 7)) world.ajar(l.pen, 1);
          if (away(by.p, l.station) < 1.1) { l.phase = 'hold'; l.left = L.hold; onEvent({ type: 'line-hold', cow, seconds: L.hold }); }
        } else {
          // She is brought onto the square under the hoist; he stands clear, at her side.
          Object.assign(by.job, { x: l.station.x - 1.7, z: l.station.z - .5, field: null, pace: Math.hypot(l.station.x - 1.7 - by.p.x, l.station.z - .5 - by.p.z) > .25 ? 1 : 0 }); cow.leadTo = away(cow.p, l.station) > .35 ? { x: l.station.x, z: l.station.z } : { ...cow.p }; l.left -= dt;
          if (l.left <= 0) { lines.splice(lines.indexOf(l), 1); by.job = null; taken++; herd.kill(cow, 'line', cow.slot % 2 ? 1 : -1); }
        }
      }
    }
    draw();
  }
  function draw() {
    ropes.forEach((m, i) => { const l = lines.filter(o => o.phase !== 'fetch')[i]; m.visible = !!l; if (!l) return;
      const f = l.by, c = l.cow; a.set(f.p.x + Math.cos(f.yaw) * .28 + Math.sin(f.yaw) * .1, .98, f.p.z + Math.sin(f.yaw) * .28 - Math.cos(f.yaw) * .1); b.set(c.p.x + Math.sin(c.yaw) * 1.05, 1.12, c.p.z - Math.cos(c.yaw) * 1.05);
      m.position.copy(a).add(b).multiplyScalar(.5); const len = a.distanceTo(b); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(up, b.sub(a).normalize()); });
  }
  // For the HUD: the cow in most danger, or the seconds to the next call. `eta`: roughly how long she has.
  function status() {
    const roped = lines.filter(l => l.phase !== 'fetch').map(l => ({ cow: l.cow, by: l.by, kind: l.kind, phase: l.phase, eta: l.phase === 'hold' ? l.left : l.station.field.steps(l.by.p.x, l.by.p.z) / (L.pace * temperOf(l.cow).led) + L.hold })).sort((p, q) => p.eta - q.eta);
    const coming = lines.find(l => l.phase === 'fetch' && l.kind === 'line');
    return { roped, coming: coming?.cow || null, seconds: Math.max(0, clock), stopped: !drovers().length, relief, taken, idle: !herd.penned || !upNext() };
  }
  function reset() { for (const l of [...lines]) drop(l, 'reset'); lines.length = 0; clock = L.first * pace; turn = 0; catchIn = L.catchEvery; stopped = false; taken = 0; rescued = 0; relief = 0; reliefs = 0; draw(); }
  return { update, reset, status, setPace(v) { pace = v; }, between, cut, lineOf, lines, ropes, stations, nav: keys, call, get clock() { return clock; }, set clock(v) { clock = v; }, get taken() { return taken; }, get rescued() { return rescued; } };
}
