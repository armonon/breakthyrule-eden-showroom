// The herd. Cows start shut in their enclosures (the holding pen in the hall, six pens on the farm) and mill about.
// Opening an enclosure's gate frees its cows, and every free cow belongs to one herd that takes one order at a time:
//   follow   (default) gather round the leader (you, on a cow or on foot) and move with them
//   move     go to a spot on the ground and hold there
//   charge   form up in front of a gate, run at it together, and gather beyond it if it gives
// Orders stand until the next one; cows freed later join the order in force. The cow you ride is not in the herd.
// Cows find their way with flow fields (nav.js), keep apart, and flatten farmers when running.
//
// Gates give way to force: every cow that reaches a closed gate (or shoves into the back of one that just did)
// contributes speed × how squarely it is aimed. Contributions within TUNE.herd.impactWindow seconds add up, and the
// gate breaks when the sum reaches its strength. A standing herd has no speed and so no force; cows elsewhere
// contribute nothing. A cow you ride into the gate counts like any other.
//
// The herd needs you: sent somewhere, it stops and waits once you are more than TUNE.herd.leash metres away, and left
// on its own it opens one pen at most. Cows on a rope ('led', slaughter.js) are out of the herd until cut loose. Each
// cow has a name and a temper (names.js) that changes its speed, its weight on a gate and its nerve.
import { buildHerdCow, animateCow, dying, DYING } from '/cowninja/cow.js';
import { TUNE } from '/cowninja/config.js';
import { createNav } from '/cowninja/nav.js';
import { cowIdentity, temperOf } from '/cowninja/names.js';

const SEEN = matchMedia?.('(pointer: coarse)').matches ? 75 : 150;   // how far off a cow is still drawn
export function createHerd({ scene, world, cow, farmers, assets, leader, onEvent: report = () => {} }) {
  // The last few events, for playtests and the console (cowNinja.herd.events).
  let clock = 0;
  const events = [], onEvent = e => { events.push({ t: +clock.toFixed(2), type: e.type, gate: e.gate?.id, power: e.power != null ? +e.power.toFixed(1) : undefined, sum: e.sum != null ? +e.sum.toFixed(1) : undefined, cows: e.cows }); if (events.length > 80) events.shift(); report(e); };
  const H = TUNE.herd, nav = createNav({ world }), cows = [], out = { x: 0, z: 0 };
  const pens = world.pens.length ? world.pens : [{ id: 'hall', ...world.pen, count: 8 }];
  let index = 0;
  for (const pen of pens) {
    const n = pen.count ?? (pen.id === 'hall' ? H.penSize.hall : H.penSize.pen), cols = Math.ceil(Math.sqrt(n));
    for (let i = 0; i < n; i++, index++) {
      const model = buildHerdCow(assets, index); scene.add(model.group); const who = cowIdentity(index); model.group.scale.setScalar((.92 + (index * 37 % 10) * .014) * temperOf(who).scale);
      const w = pen.maxX - pen.minX - 3, d = pen.maxZ - pen.minZ - 3;
      cows.push({ ...who, model, pen, state: 'penned', p: { x: pen.minX + 1.5 + ((i % cols) + .5) / cols * w, z: pen.minZ + 1.5 + (Math.floor(i / cols) + .5) / Math.ceil(n / cols) * d },
        yaw: (index * 2.4) % 6.28, speed: 0, gait: index, slot: index, wander: index * 1.7, stun: 0, hitAt: -9, hitGate: null, lane: 0 });
    }
  }
  const count = cows.length, exit = world.exit;
  // Each cow as it began (pen, place, facing, gait), for reset().
  const initial = cows.map(({ model, pen, p, ...rest }) => ({ pen, p: { ...p }, rest }));
  let saved = 0, lost = 0, order = { type: 'follow' }, field = null, fieldAt = -9, fieldCell = -2, status = 'penned', navDirty = false;
  const free = () => cows.filter(c => c.state === 'free');
  const gateStrength = g => TUNE.gates[g.kind] ?? g.strength ?? 30;
  // A charge that fails still hurts the gate: part of its force stays as lasting damage, so every charge gets you closer.
  const gateNeed = g => Math.max(gateStrength(g) * (1 - H.wearMax), gateStrength(g) - (g.wear || 0));
  // Blows add up for longer while the herd is running at that gate (the rear ranks and a rider out in front count).
  const windowFor = g => order.type === 'charge' && order.gate === g && order.phase === 'run' ? H.chargeWindow : H.impactWindow;
  const series = new Map();   // gate id -> { hits: [{t, power}], peak, count, last }
  // Losing the herd: on foot and crouched far enough off, or hidden (bush, hay, box, tall grass), the cows lose sight of
  // the leader and go no further than where they last saw them. Left on their own, they go for the nearest pen still
  // holding cows and ram its gate; freed cows join, and they try the next. Standing up near them or Q gets them back.
  let lostSince = null, lastSeen = null, calledUntil = -1, autoTried = new Map();   // gate id -> time it was given up on
  let autoDone = false, waiting = false;   // one pen each time they are on their own; stopped because you are too far off

  function centroid(list = free()) { let x = 0, z = 0; for (const c of list) { x += c.p.x; z += c.p.z; } const n = list.length || 1; return { x: x / n, z: z / n }; }
  function setField(x, z, time, force = false) {
    const cell = nav.snap(x, z); if (!force && field && cell === fieldCell && field.version === nav.version) return field;
    if (!force && field && time - fieldAt < .2 && field.version === nav.version) return field;
    field = nav.field(x, z); fieldAt = time; fieldCell = cell; return field;
  }

  // ---- orders
  function release(id) {
    const names = []; for (const c of cows) if (c.state === 'penned' && c.pen.id === id) { c.state = 'free'; names.push(c.name); }
    navDirty = true; const n = names.length; if (n) onEvent({ type: 'released', id, count: n, names }); return n;
  }
  function recall() { order = { type: 'follow' }; field = null; if (lostSince != null) onEvent({ type: 'found' }); lostSince = null; lastSeen = null; autoDone = false; calledUntil = clock + H.calledFor; for (const c of cows) c.flee = null; return free().length; }
  // The run-up to a gate from the herd's side: which way the charge goes and how far back there is room to start.
  function approach(gate, from) {
    const side = (from.x - gate.x) * gate.n[0] + (from.z - gate.z) * gate.n[1] > 0 ? -1 : 1, dir = [gate.n[0] * side, gate.n[1] * side];
    let back = 2; while (back < H.runup && !world.blocked(gate.x - dir[0] * (back + 1.5), gate.z - dir[1] * (back + 1.5), 1.2)) back += 1;
    return { dir, back, ax: gate.x - dir[0] * back, az: gate.z - dir[1] * back };
  }
  // What a charge at this gate would do, before it is ordered: the force the herd can bring against what is needed.
  function assess(gate) {
    const list = free(), n = list.length, need = gateNeed(gate); if (!n) return { verdict: 'NO FREE COWS', ok: false, need, power: 0, cows: 0 };
    if (navDirty) { nav.rebuild(); navDirty = false; }
    const from = centroid(list), near = list.reduce((a, c) => Math.hypot(c.p.x - from.x, c.p.z - from.z) < Math.hypot(a.p.x - from.x, a.p.z - from.z) ? c : a, list[0]);
    const a = approach(gate, near.p), reach = nav.field(a.ax, a.az).steps(near.p.x, near.p.z) >= 0;
    if (!reach || a.back < 4) return { verdict: 'APPROACH BLOCKED', ok: false, need, power: 0, cows: n };
    const speed = Math.min(H.chargeSpeed, Math.sqrt(2 * H.chargeAccel * Math.max(1, a.back - 1.5))), across = Math.max(1, Math.floor(Math.max(.5, gate.half - .9) * 2 / H.separation) + 1);
    const ranks = Math.floor(H.impactWindow * speed / (H.separation * .8)) + 2, hitters = Math.min(n, across * ranks), power = hitters * speed * H.assessAim;
    const most = Math.min(n, across * (Math.floor(H.impactWindow * H.chargeSpeed / (H.separation * .8)) + 2)) * H.chargeSpeed * H.assessAim;
    const wanted = Math.ceil(need / (H.chargeSpeed * H.assessAim));
    return { ok: power >= need, power, need, cows: n, wanted, back: a.back,
      verdict: power >= need ? 'READY TO BREAK' : most < need ? `NEED MORE COWS (${n} OF ABOUT ${wanted}) · EACH CHARGE WEAKENS IT` : 'NEED A LONGER RUN-UP' };
  }
  // An order at a point on the ground: charge the closed gate there if there is one, else go there and hold.
  // Returns { ok, type, x, z, gate } or { ok: false, reason } and then the standing order is kept.
  // What an order at a point would be, without giving it (the aiming cursor shows this): { ok, type, ... } or a reason.
  function check(x, z) { return command(x, z, true); }
  function command(x, z, dry = false) {
    const list = free(); if (!list.length) return { ok: false, reason: 'NO FREE COWS YET' };
    if (navDirty) { nav.rebuild(); navDirty = false; }
    const from = centroid(list), near = list.reduce((a, c) => Math.hypot(c.p.x - from.x, c.p.z - from.z) < Math.hypot(a.p.x - from.x, a.p.z - from.z) ? c : a, list[0]);
    const gate = world.gateNear(x, z, H.commandGateRadius);
    if (gate) {
      // Charge from the herd's side. The run-up starts as far back as there is room for, up to H.runup.
      const { dir, back, ax, az } = approach(gate, near.p), f = nav.field(ax, az);
      if (f.steps(near.p.x, near.p.z) < 0 || back < 4) return { ok: false, reason: 'APPROACH BLOCKED' };
      if (dry) return { ok: true, type: 'charge', x: gate.x, z: gate.z, gate, outlook: assess(gate) };
      order = { type: 'charge', gate, dir, ax, az, back, phase: 'gather', since: null, x: gate.x, z: gate.z }; field = f; fieldCell = -2;
      return { ok: true, type: 'charge', x: gate.x, z: gate.z, gate, outlook: assess(gate) };
    }
    if (nav.snap(x, z) < 0) return { ok: false, reason: 'NOT A PLACE COWS CAN STAND' };
    const f = nav.field(x, z); if (f.steps(near.p.x, near.p.z) < 0) return { ok: false, reason: 'THE HERD CAN\'T GET THERE' };
    if (dry) return { ok: true, type: 'move', x, z };
    order = { type: 'move', x, z }; field = f; fieldCell = -2;
    return { ok: true, type: 'move', x, z };
  }

  // ---- gates under load
  function strike(gate, power, time, rider = false, who = null) {
    let s = series.get(gate.id); if (!s) series.set(gate.id, s = { hits: [], peak: 0, count: 0, last: 0, first: time, rider: false });
    if (rider) s.rider = true;
    s.hits = s.hits.filter(h => h.t > time - windowFor(gate));
    const mine = who != null && s.hits.find(h => h.who === who);   // one cow counts once in a charge, at its hardest blow
    if (mine) { if (power <= mine.power) { s.count++; s.last = time; onEvent({ type: 'thud', gate, power, sum: s.hits.reduce((a, h) => a + h.power, 0), need: gateNeed(gate) }); return false; } mine.power = power; mine.t = time; }
    else s.hits.push({ t: time, power, who }); s.count++; s.last = time;
    const sum = s.hits.reduce((a, h) => a + h.power, 0); s.peak = Math.max(s.peak, sum);
    onEvent({ type: 'thud', gate, power, sum, need: gateNeed(gate) });
    if (sum >= gateNeed(gate)) {
      const dir = order.type === 'charge' && order.gate === gate ? order.dir : gate.n;
      series.delete(gate.id); world.openGate(gate.id, { broken: true, dir, power: sum });
      for (const c of cows) if (c.hitGate === gate) { c.stun = 0; c.hitGate = null; c.speed = Math.max(c.speed, 6); }
      if (order.auto) autoDone = true;
      onEvent({ type: 'break', gate, power: sum, need: gateNeed(gate), cows: s.hits.length, alone: !!order.auto });
      if (order.type === 'charge' && order.gate === gate) {   // on through, and gather beyond the opening
        let far = 4; while (far < 13 && !world.blocked(gate.x + dir[0] * (far + 1.5), gate.z + dir[1] * (far + 1.5), 1.2)) far += 1;
        order = { type: 'move', x: gate.x + dir[0] * far, z: gate.z + dir[1] * far, after: gate, auto: order.auto, until: order.auto ? clock + 7 : undefined }; field = null;
      }
      return true;
    }
    return false;
  }
  // A gate was opened (lever or force): free its cows and redraw the routes.
  world.onGate(gate => { navDirty = true; release(gate.id); if (order.type === 'charge' && order.gate === gate) { order = { type: 'move', x: gate.x + order.dir[0] * 6, z: gate.z + order.dir[1] * 6, after: gate, auto: order.auto, until: order.auto ? clock + 7 : undefined }; field = null; } });
  let frameNo = 0;
  // Whether the cows can see their leader: never lost while riding (the leader is a cow), nor while standing in the open.
  // Crouched for a moment they lose track of you unless one is right beside you; once lost, they find you again only
  // when you stand up within H.findRange of them (or call them).
  let crouchSince = null;
  function seesLeader(lead, list, time) {
    if (lead.onFoot !== true) { crouchSince = null; return true; }
    let d = 1e9; for (const c of list) d = Math.min(d, Math.hypot(lead.x - c.p.x, lead.z - c.p.z));
    if (lead.hidden || lead.boxed) return d < H.closeRange * .5;
    if (lead.crouched) { if (crouchSince == null) crouchSince = time; return time - crouchSince < H.lostDelay || d < H.closeRange; }
    crouchSince = null;
    return lostSince == null || d < H.findRange;
  }
  // A herd on its own picks the nearest closed pen gate that still has cows behind it (the main gate is yours).
  function autoTarget(from, time) {
    let best = null, bd = 1e9;
    for (const g of world.gates) {
      if (g.open || g.kind === 'main' || time - (autoTried.get(g.id) ?? -1e9) < H.autoCooldown) continue;
      if (!cows.some(c => c.state === 'penned' && c.pen.id === g.id)) continue;
      const d = Math.hypot(g.x - from.x, g.z - from.z); if (d < bd && d < H.autoReach) { bd = d; best = g; }
    }
    return best;
  }

  // Lanes across the opening, front rank first.
  function lanes(list, o) {
    const tangent = [-o.dir[1], o.dir[0]], width = Math.max(.5, o.gate.half - .9), across = Math.max(1, Math.floor(width * 2 / H.separation) + 1);
    const along = c => (c.p.x - o.gate.x) * o.dir[0] + (c.p.z - o.gate.z) * o.dir[1], off = c => (c.p.x - o.gate.x) * tangent[0] + (c.p.z - o.gate.z) * tangent[1];
    const ranked = list.slice().sort((a, b) => along(b) - along(a));
    for (let r = 0; r * across < ranked.length; r++) { const row = ranked.slice(r * across, (r + 1) * across).sort((a, b) => off(a) - off(b));
      row.forEach((c, i) => { c.lane = row.length > 1 ? (i / (row.length - 1) * 2 - 1) * width : 0; }); }
  }
  // The closed gate the rider is charging at, if the herd is close enough behind to join in.
  function ledGate(list) {
    const s = cow.state; if (s.mounted === false || !s.charging || s.speed < H.leadSpeed) return null;
    let best = null, bestD = H.leadRange;
    for (const g of world.gates) { if (g.open) continue;
      const dx = g.x - s.x, dz = g.z - s.z, ahead = dx * s.forward.x + dz * s.forward.z, across = Math.abs(dx * s.forward.z - dz * s.forward.x);
      if (ahead < 3 || ahead > bestD || across > g.half + 1.5 || Math.abs(s.forward.x * g.n[0] + s.forward.z * g.n[1]) < H.leadAim) continue;
      best = g; bestD = ahead; }
    if (!best) return null;
    let near = 0; for (const c of list) if (Math.hypot(c.p.x - s.x, c.p.z - s.z) < H.leadHerd) near++;
    return near ? best : null;
  }

  // Who stands within reach of a cow's hind feet, and what they get.
  let fond = null, fondWas = null;
  const behind = (x, z, yaw, reach, men = farmers.standing()) => men.filter(p => { const dx = p.p.x - x, dz = p.p.z - z, back = -(dx * Math.sin(yaw) - dz * Math.cos(yaw)), across = Math.abs(dx * Math.cos(yaw) + dz * Math.sin(yaw)); return !p.held && back > .5 && back < reach && across < .85 && (p.p.y || 0) < 1; });
  function kickOut(x, z, yaw, reach = 2.7) { const hit = behind(x, z, yaw, reach); for (const p of hit) farmers.knock(p, -Math.sin(yaw) * 7.5, Math.cos(yaw) * 7.5, 'hooves'); onEvent({ type: 'kick', hit: hit.length, x: x - Math.sin(yaw) * 1.6, z: z + Math.cos(yaw) * 1.6 }); return hit.length; }

  function update(dt, wallTime, focus = null, eye = null) {   // eye: where the camera is (detail that cannot be seen from there is left out)
    // The herd keeps its own clock (game time from its own steps), so a pause or a test harness can't skew its timers.
    clock += dt; frameNo++; const time = clock;
    if (navDirty) { nav.rebuild(); navDirty = false; field = null; }
    const lead = leader(), list = free(), n = list.length, huddle = 1.4 + Math.sqrt(n) * H.huddle;
    // A charge that did not break the gate: report it once the blows stop, and regroup at the run-up.
    for (const [id, s] of series) { const gate = world.gates.find(g => g.id === id); if (time - s.first <= (gate ? windowFor(gate) : H.impactWindow) + .5) continue;
      series.delete(id);
      if (gate && !gate.open && (s.peak > gateStrength(gate) * .2 || s.rider || (order.type === 'charge' && order.gate === gate && order.phase === 'run'))) {
        const before = gateNeed(gate); gate.wear = Math.min(gateStrength(gate) * H.wearMax, (gate.wear || 0) + s.peak * H.wear);
        onEvent({ type: 'bounce', gate, power: s.peak, need: before, left: gateNeed(gate) / gateStrength(gate), cows: s.count, rider: s.rider, alone: s.rider && s.count <= 1 });
        if (order.type === 'charge' && order.gate === gate) {
          if (order.led) { order = { type: 'follow' }; field = null; }   // a charge you led: back to following you
          else { order.phase = 'gather'; order.since = null; order.rest = time + H.bounceStun + .6;
            if (order.auto && ++order.tries >= H.autoTries) { autoTried.set(gate.id, clock); order = { type: 'follow' }; field = null; autoDone = true; onEvent({ type: 'auto-quit', gate }); } } } }
    }
    const now = clock;
    // Can they still see the leader?
    if (n) {
      const from = centroid(list), sees = now < calledUntil || seesLeader(lead, list, now);
      if (sees) { if (lostSince != null) { onEvent({ type: 'found' }); if (order.auto) { order = { type: 'follow' }; field = null; } } lostSince = null; autoDone = false; lastSeen = { x: lead.x, z: lead.z }; }
      else if (lostSince == null) { lostSince = now; if (!lastSeen) lastSeen = { x: from.x, z: from.z }; if (order.type === 'follow') onEvent({ type: 'lost' }); }
      if (order.auto && order.type === 'move' && now > (order.until ?? 0)) { order = { type: 'follow' }; field = null; }
      if (lostSince != null && order.type === 'follow' && !autoDone && now - lostSince > H.autoAfter) {
        const gate = autoTarget(from, now);
        if (gate) { const r = command(gate.x, gate.z); if (r.ok && r.type === 'charge') { order.auto = true; order.tries = 0; onEvent({ type: 'auto-charge', gate, cows: n }); } else autoTried.set(gate.id, now); }
      }
      // Sent somewhere, they go no further than you can keep up with: too far off, they stop and wait for you.
      const near = list.reduce((m, c) => Math.min(m, Math.hypot(c.p.x - lead.x, c.p.z - lead.z)), 1e9);
      const far = order.type !== 'follow' && !order.auto && order.phase !== 'run' && near > (waiting ? H.leash - 6 : H.leash);
      if (far !== waiting) { waiting = far; if (far) onEvent({ type: 'waiting', cows: n }); }
    } else { lostSince = null; waiting = false; }
    const lostLead = lostSince != null && lastSeen;
    // Leading a charge: riding flat out at a closed gate with the herd behind you, they charge it with you.
    if (n && order.type !== 'charge' && !lostLead) { const g = ledGate(list); if (g) {
      const s = cow.state, side = s.forward.x * g.n[0] + s.forward.z * g.n[1] > 0 ? 1 : -1, dir = [g.n[0] * side, g.n[1] * side];
      order = { type: 'charge', gate: g, dir, ax: g.x - dir[0] * 10, az: g.z - dir[1] * 10, back: 10, phase: 'run', runAt: time, led: true, x: g.x, z: g.z }; field = null;
      lanes(list, order); onEvent({ type: 'charge', gate: g, cows: n, led: true }); } }
    // Where the herd is headed this frame.
    let tx = lostLead ? lastSeen.x : lead.x, tz = lostLead ? lastSeen.z : lead.z, top = Math.max(H.followMin, Math.min(H.followMax, Math.abs(lead.speed) * H.followSpeedOver + H.followSpeedPlus)), hold = huddle, charging = false;
    if (order.type === 'move') { tx = order.x; tz = order.z; top = H.moveSpeed; }
    else if (order.type === 'charge') {
      tx = order.ax; tz = order.az; top = H.moveSpeed; hold = Math.min(huddle, H.gatherRadius * .7);
      if (order.gate.open) { order = { type: 'follow' }; }
      else if (order.phase === 'gather') {
        const ready = list.filter(c => Math.hypot(c.p.x - tx, c.p.z - tz) < H.gatherRadius && c.stun <= 0).length;
        if (ready && order.since == null) order.since = time;
        if (n && time > (order.rest || 0) && (ready >= Math.ceil(n * H.gatherFraction) || (order.since != null && time - order.since > H.gatherTimeout))) {
          order.phase = 'run'; order.runAt = time;
          lanes(list, order);
          onEvent({ type: 'charge', gate: order.gate, cows: n });
        }
      } else if (order.phase === 'run') { charging = true; if (time - order.runAt > 9) { if (order.led) { order = { type: 'follow' }; field = null; charging = false; } else { order.phase = 'gather'; order.since = null; } } }
    }
    const f = charging ? null : (field && order.type !== 'follow' && field.version === nav.version ? field : setField(tx, tz, time, order.type !== 'follow' && !field));
    // How far the front of a charge has got (those behind hurry to close up).
    let front = -1e9; if (charging) { for (const c of list) front = Math.max(front, (c.p.x - order.gate.x) * order.dir[0] + (c.p.z - order.gate.z) * order.dir[1]);
      if (order.led) front = Math.max(front, Math.min(0, (cow.state.x - order.gate.x) * order.dir[0] + (cow.state.z - order.gate.z) * order.dir[1])); }
    let nearCount = 0, astray = 0, fleeing = 0;
    const rush = charging ? order : null;   // the order may change mid-loop (the gate gives): this charge's own data

    fond = lead.resting ? nearest(lead.x, lead.z, 3.2) : null; if (fond && (fond.stun > 0 || fond.flee && time < fond.flee.until)) fond = null;
    if (fond !== fondWas) { fondWas = fond; if (fond) onEvent({ type: 'nuzzle', cow: fond }); }
    const men = farmers.standing();   // once a frame, not once a cow
    for (const c of cows) {
      let ax = 0, az = 0, cap = 1.1, turnRate = 2, graze = 0;
      const T = temperOf(c); if (c.stun > 0) c.stun -= dt;
      if (c.state === 'lost') {   // going over: a short fall onto its side, legs stiffening; then it lies there
        if (c.dying != null && c.dying < 1) { const was = c.dying; c.dying = Math.min(1, was + dt / DYING); const d = dying(c.dying), g = c.model.group, x = c.side * d.roll * .55; g.rotation.set(d.pitch, -c.yaw, c.side * d.lean, 'YXZ'); g.position.set(c.p.x + Math.cos(c.yaw) * x, -d.drop, c.p.z + Math.sin(c.yaw) * x); animateCow(c.model, { dead: c.dying }); if (was < .64 && c.dying >= .64) onEvent({ type: 'cow-down', x: c.p.x, z: c.p.z }); }
        continue;
      }
      if (c.state === 'penned' || c.state === 'saved') {   // mill about: in the pen, or on the grass once safe
        c.wander += Math.sin(time * .7 + c.slot * 2.1) * dt;
        const cx = c.state === 'saved' ? exit.x : (c.pen.minX + c.pen.maxX) / 2, cz = c.state === 'saved' ? exit.z : (c.pen.minZ + c.pen.maxZ) / 2;
        const rx = c.state === 'saved' ? exit.radius * .6 : (c.pen.maxX - c.pen.minX) * .3, rz = c.state === 'saved' ? exit.radius * .6 : (c.pen.maxZ - c.pen.minZ) * .3;
        const gx = cx + Math.cos(c.wander + c.slot) * rx, gz = cz + Math.sin(c.wander * 1.3 + c.slot) * rz, d = Math.hypot(gx - c.p.x, gz - c.p.z) || 1;
        const want = Math.min(cap, d * .8); ax = (gx - c.p.x) / d * want; az = (gz - c.p.z) / d * want; graze = Math.max(0, Math.sin(time * .25 + c.slot * 1.3));
      } else if (c.state === 'led') {   // on a rope: a dragging walk to wherever the man holding it wants (slaughter.js)
        const gx = c.leadTo ? c.leadTo.x : c.p.x, gz = c.leadTo ? c.leadTo.z : c.p.z, d = Math.hypot(gx - c.p.x, gz - c.p.z); cap = 2.2; const want = d < .15 ? 0 : Math.min(cap, d * 1.8); ax = (gx - c.p.x) / (d || 1) * want; az = (gz - c.p.z) / (d || 1) * want; turnRate = 4;
      } else if (c.flee && time < c.flee.until) {   // bolting from a blast
        const fx = c.p.x - c.flee.x, fz = c.p.z - c.flee.z, d = Math.hypot(fx, fz) || 1; cap = 9.5; ax = fx / d * cap; az = fz / d * cap; turnRate = 7; fleeing++;
      } else if (charging && c.stun <= 0) {
        // Run at the gate in a lane, aimed well beyond it so the blow lands square.
        const tangent = [-rush.dir[1], rush.dir[0]], gx = rush.gate.x + tangent[0] * c.lane + rush.dir[0] * 14, gz = rush.gate.z + tangent[1] * c.lane + rush.dir[1] * 14;
        const along = (c.p.x - rush.gate.x) * rush.dir[0] + (c.p.z - rush.gate.z) * rush.dir[1], off = (c.p.x - rush.gate.x) * tangent[0] + (c.p.z - rush.gate.z) * tangent[1];
        const behind = Math.max(0, Math.min(1, (front - along) / 6)); cap = H.chargeSpeed * (.86 + behind * .34) * Math.max(.9, T.speed);
        const steer = Math.max(-1, Math.min(1, (c.lane - off) * .5)), d = Math.hypot(gx - c.p.x, gz - c.p.z) || 1;
        ax = ((gx - c.p.x) / d + tangent[0] * steer * .6) * cap; az = ((gz - c.p.z) / d + tangent[1] * steer * .6) * cap; turnRate = 6;
      } else if (c.stun <= 0) {
        const direct = Math.hypot(tx - c.p.x, tz - c.p.z), step = f?.dir(c.p.x, c.p.z, out);
        if (!step) astray++;
        if (direct < hold + 6) nearCount++;
        cap = (direct > 14 ? Math.max(top, order.type === 'follow' ? H.followMax : top) : top) * T.speed;
        const want = waiting || direct < hold ? 0 : Math.min(cap, (direct - hold) * 1.6 + .6);
        if (direct < 3.5 || !step || (step.x === 0 && step.z === 0)) { ax = (tx - c.p.x) / (direct || 1) * want; az = (tz - c.p.z) / (direct || 1) * want; }
        else { ax = step.x * want; az = step.z * want; }
        turnRate = 5;
      }
      // Keep apart from the others (free cows only) and from the leader.
      if (c.state === 'free') {
        let sx = 0, sz = 0; const gap = charging ? H.separation * .8 : H.separation;
        for (const o of cows) if (o !== c && o.state === c.state) { const ox = c.p.x - o.p.x, oz = c.p.z - o.p.z; if (Math.abs(ox) > gap || Math.abs(oz) > gap) continue; const d = Math.hypot(ox, oz); if (d < gap && d > .001) { sx += ox / d * (gap - d); sz += oz / d * (gap - d); } }
        { const ox = c.p.x - lead.x, oz = c.p.z - lead.z, d = Math.hypot(ox, oz); if (d < 2.2 && d > .001) { sx += ox / d * (2.2 - d) * 1.5; sz += oz / d * (2.2 - d) * 1.5; } }
        ax += sx * 3; az += sz * 3;
      }
      if (c === fond && !charging) ax = az = 0;   // she stays with you
      const target = Math.min(cap, Math.hypot(ax, az));
      if (charging && c.state === 'free' && target > c.speed) c.speed = Math.min(target, c.speed + H.chargeAccel * dt);
      else c.speed += (target - c.speed) * Math.min(1, dt * 3);
      if (c.stun > 0) c.speed *= Math.max(0, 1 - dt * 6);
      c.turn = (c.turn || 0) * Math.exp(-6 * dt);
      if (target > .2 && c.stun <= 0) { let turn = Math.atan2(ax, -az) - c.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); const d = turn * Math.min(1, dt * turnRate); c.yaw += d; c.turn += (Math.max(-1, Math.min(1, d / Math.max(dt, .001) * .5)) - c.turn) * Math.min(1, dt * 8); }
      const vx = Math.sin(c.yaw) * c.speed, vz = -Math.cos(c.yaw) * c.speed;
      if (c.state === 'penned') { c.p.x = Math.max(c.pen.minX + .8, Math.min(c.pen.maxX - .8, c.p.x + vx * dt)); c.p.z = Math.max(c.pen.minZ + .8, Math.min(c.pen.maxZ - .8, c.p.z + vz * dt)); }
      else if (c.state === 'led') { c.p.x += vx * dt; c.p.z += vz * dt; }   // the way was found for a cow (slaughter.js): through the pen's gate, held open for her
      else {
        // Meeting a closed gate at speed is a blow on it; so is shoving into the back of a cow that just struck.
        if (c.state === 'free' && c.speed > 1.5 && time - c.hitAt > 1) {
          let gate = world.gateAt(c.p.x + vx * dt * 2 + Math.sin(c.yaw) * .9, c.p.z + vz * dt * 2 - Math.cos(c.yaw) * .9, .35);
          if (!gate && cow.herdGate && time - cow.herdHitAt < H.chargeWindow && !cow.herdGate.open && Math.hypot(cow.state.x - c.p.x - Math.sin(c.yaw) * 1.4, cow.state.z - c.p.z + Math.cos(c.yaw) * 1.4) < 1.6) gate = cow.herdGate;
          if (!gate) for (const o of cows) if (o !== c && o.hitGate && time - o.hitAt < H.impactWindow && !o.hitGate.open && Math.hypot(o.p.x - c.p.x - Math.sin(c.yaw) * 1.1, o.p.z - c.p.z + Math.cos(c.yaw) * 1.1) < 1.3) { gate = o.hitGate; break; }
          if (gate) {
            const aim = Math.abs(Math.sin(c.yaw) * gate.n[0] - Math.cos(c.yaw) * gate.n[1]);   // 1 square on, 0 along the gate
            if (c.speed * aim < H.minBlow) gate = null;   // a cow brushing along a gate is not a blow
          }
          if (gate) {
            const aim = Math.abs(Math.sin(c.yaw) * gate.n[0] - Math.cos(c.yaw) * gate.n[1]);
            c.hitAt = time; c.hitGate = gate;
            if (!strike(gate, c.speed * aim * T.blow, time, false, c.slot)) { c.stun = H.bounceStun; c.p.x -= Math.sin(c.yaw) * .25; c.p.z += Math.cos(c.yaw) * .25; c.speed *= .15; }
          }
        }
        const moved = world.walk(c.p, vx * dt, vz * dt, .6);
        // Wedged: wanting to go somewhere but not getting anywhere for a moment. Step aside to whichever way is open.
        if (c.state === 'free' && target > 1 && c.stun <= 0) {
          if (!c.since || Math.hypot(c.p.x - c.since.x, c.p.z - c.since.z) > .5) c.since = { x: c.p.x, z: c.p.z, t: clock };
          else if (clock - c.since.t > 1.5 || !moved && clock - c.since.t > .6) {
            for (let k = 0; k < 8; k++) { const a = c.yaw + Math.PI / 2 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI / 4, sx = Math.sin(a) * .35, sz = -Math.cos(a) * .35;
              if (!world.blocked(c.p.x + sx, c.p.z + sz, .6)) { c.p.x += sx; c.p.z += sz; break; } }
            c.since = { x: c.p.x, z: c.p.z, t: clock - .9 };
          }
        } else c.since = null;
      }
      // A free cow kicks out at a man who comes up behind her; and one left in peace beside you puts her nose to you.
      if (c.kick > 0) { const was = c.kick; c.kick = Math.min(1, was + dt / .62); if (was < .5 && c.kick >= .5) kickOut(c.p.x, c.p.z, c.yaw); if (c.kick >= 1) { c.kick = 0; c.kickAt = clock; } }
      else if (c.state === 'free' && c.speed < 3 && !(clock - c.kickAt < 4) && behind(c.p.x, c.p.z, c.yaw, 2.5, men).some(p => p.state === 'chase')) c.kick = .01;
      { const d = Math.hypot(c.p.x - lead.x, c.p.z - lead.z), still = !!lead.resting && c === fond; c.nuzzle = Math.max(0, Math.min(1, (c.nuzzle || 0) + (still ? dt * 1.6 : -dt * 2.5)));
        if (still) { const to = Math.atan2(lead.x - c.p.x, -(lead.z - c.p.z)), off = Math.atan2(Math.sin(to - c.yaw), Math.cos(to - c.yaw)); if (Math.abs(off) > .55) c.yaw += Math.sign(off) * dt * .9; c.fondSide = Math.max(-1, Math.min(1, -off)); if (d > 1.75) { c.p.x += Math.sin(to) * dt * .5; c.p.z -= Math.cos(to) * dt * .5; } } }
      if (c.state === 'free' && c.speed > H.knockSpeed) for (const p of men) if (!p.ragdoll && Math.hypot(p.p.x - c.p.x, p.p.z - c.p.z) < 1.2) farmers.knock(p, vx, vz, 'herd');
      if (c.state === 'free' && Math.hypot(c.p.x - exit.x, c.p.z - exit.z) < exit.radius) { c.state = 'saved'; saved++; onEvent({ type: 'saved', saved, count, name: c.name }); }
      // Draw. Far from the action a cow only keeps its place.
      const run = Math.min(1, c.speed / 15), moving = Math.min(1, c.speed / 1.2);
      c.gait += dt * (.5 + c.speed * .19) * moving;
      c.model.group.position.set(c.p.x, Math.abs(Math.sin(c.gait * Math.PI * 2)) * .05 * run, c.p.z); c.model.group.rotation.y = -c.yaw; c.model.group.rotation.z = -c.turn * .12 * run;
      const far = focus ? Math.hypot(c.p.x - focus.x, c.p.z - focus.z) : 0, grp = c.model.group; grp.visible = far < SEEN;
      // The eyes are a mesh of their own, a few centimetres across: beyond 45 m of the camera they are less than a pixel.
      if (c.model.eyes?.length) { const ex = eye ? c.p.x - eye.x : 0, ez = eye ? c.p.z - eye.z : 0, away = eye ? ex * ex + ez * ez : far * far; c.model.detail(away); }
      // Far off (not animated), a cow's matrices are brought up to date every fourth frame, staggered across the herd.
      grp.matrixWorldAutoUpdate = far < 70; if (far >= 70 && grp.visible && (frameNo + c.slot) % 4 === 0) grp.updateMatrixWorld(true);
      if (c.kick > 0) { const up = Math.sin(c.kick * Math.PI); grp.rotation.set(-up * .3, -c.yaw, grp.rotation.z, 'YXZ'); grp.position.y += up * .2; } else if (grp.rotation.x) grp.rotation.x = 0;
      if (far < 70) animateCow(c.model, { kick: c.kick || 0, nuzzle: c.nuzzle || 0, side: c.fondSide || 0, gait: c.gait, run, moving, charge: charging && c.state === 'free' ? 1 : 0, time: time + c.slot * 1.7, graze: graze * (1 - moving), turn: c.turn || 0, recoil: c.stun > 0 && c.hitGate ? Math.sin(Math.min(1, c.stun / H.bounceStun) * Math.PI) : 0, toss: c.state === 'penned' && Math.sin(time * .7 + c.slot * 3.1) > .985 ? 1 : 0, stumble: c.flee && time < c.flee.until && c.speed > 3 ? Math.max(0, Math.sin(time * 5 + c.slot)) * .5 : 0 });
    }
    // The ridden cow counts against a gate like any other.
    if (cow.state.mounted !== false && Math.abs(cow.state.speed) > 3 && time - (cow.herdHitAt || -9) > 1) {
      const s = cow.state, gate = world.gateAt(s.x + s.forward.x * 1.5, s.z + s.forward.z * 1.5, .4);
      const blow = gate ? Math.abs(s.speed) * Math.abs(s.forward.x * gate.n[0] + s.forward.z * gate.n[1]) : 0;
      if (blow >= H.minBlow) { cow.herdHitAt = time; cow.herdGate = gate; strike(gate, blow, time, true, 'rider'); }
    }
    status = waiting ? 'waiting for you' : !n ? (saved ? 'safe' : lost ? 'lost' : 'penned') : order.type === 'charge' ? (charging ? 'charging' : order.auto ? 'going for a pen' : 'forming up') : fleeing > n * .3 || astray > n * .4 || (order.type === 'follow' && nearCount < n * .5) ? 'scattered' : order.type === 'follow' ? (lostLead ? 'on their own' : 'following') : nearCount >= n * .7 ? 'holding' : 'moving';
  }

  // A cow dies: she stays where she fell and is counted lost. `cause`: 'blast' or 'line'.
  function kill(c, cause, side = 1) { if (c.state === 'lost' || c.state === 'saved') return; c.state = 'lost'; lost++; c.speed = 0; c.dying = 0; c.side = side; c.leadTo = null; c.cause = cause; onEvent({ type: 'cow-lost', x: c.p.x, z: c.p.z, lost, name: c.name, cause }); }
  // Onto a rope and off it again (slaughter.js). Loose inside a pen that is still shut, she is simply back in her pen.
  function rope(c) { if (c.state !== 'free' && c.state !== 'penned') return false; c.state = 'led'; c.leadTo = { ...c.p }; c.flee = null; c.stun = 0; return true; }
  function cut(c) {
    if (c.state !== 'led') return false; c.leadTo = null;
    const pen = pens.find(p => c.p.x > p.minX && c.p.x < p.maxX && c.p.z > p.minZ && c.p.z < p.maxZ), gate = pen && world.gates.find(g => g.id === pen.id);
    if (pen && gate && !gate.open) { c.pen = pen; c.state = 'penned'; return true; }
    // Let go in a gateway that has shut behind her: out on the far side of it.
    const shut = world.gateNear(c.p.x, c.p.z, 1.4); if (shut) for (let k = 0; k < 12 && world.blocked(c.p.x, c.p.z, .62); k++) { c.p.x += shut.n[0] * .3; c.p.z += shut.n[1] * .3; }
    c.state = 'free'; return true;
  }
  // A blast: cows close to it die (they stay where they fell and are counted lost), the rest nearby bolt from it
  // for a few seconds. `covered(x, z)` says whether something solid stood between a cow and the blast.
  function blast(x, z, { lethal = TUNE.blast.lethal, scatter = TUNE.blast.scatter, seconds = TUNE.blast.scatterSeconds, covered = () => false, time = 0 } = {}) {
    let killed = 0, scattered = 0;
    for (const c of cows) {
      if (c.state === 'lost' || c.state === 'saved') continue; const d = Math.hypot(c.p.x - x, c.p.z - z);
      if (d < lethal && !covered(c.p.x, c.p.z)) { kill(c, 'blast', (c.p.x - x) * Math.cos(c.yaw) + (c.p.z - z) * Math.sin(c.yaw) > 0 ? -1 : 1); killed++; }
      else if (d < scatter && c.state === 'free') { c.flee = { x, z, until: clock + seconds * (1 - d / scatter * .5) * temperOf(c).nerve }; c.stun = 0; scattered++; }
    }
    return { killed, scattered };
  }
  // The nearest free cow to a point, and trading places with the ridden cow (so any cow can be the one you ride).
  function nearest(x, z, reach) { let best = null, d = reach; for (const c of cows) if (c.state === 'free') { const r = Math.hypot(c.p.x - x, c.p.z - z); if (r < d) { d = r; best = c; } } return best; }
  function swap(c, ridden) {
    const x = ridden.state.x, z = ridden.state.z, yaw = ridden.state.yaw; ridden.teleport(c.p.x, c.p.z, c.yaw); c.p.x = x; c.p.z = z; c.yaw = yaw;
    if (ridden.who) { const { name, temper } = c; Object.assign(c, ridden.who); ridden.who = { name, temper }; }
    // The cow left behind may be standing in a pen that is still shut.
    const pen = pens.find(p => x > p.minX && x < p.maxX && z > p.minZ && z < p.maxZ), gate = pen && world.gates.find(g => g.id === pen.id);
    if (pen && gate && !gate.open) { c.pen = pen; c.state = 'penned'; }
  }
  // A run picked up again (main.js, continueRun): so many cows already safe on the far side, so many already lost.
  function restoreTally(safe = 0, gone = 0) {
    for (const c of cows.filter(c => c.state === 'free')) {
      if (saved < safe) { c.state = 'saved'; saved++; c.p.x = exit.x + (Math.random() - .5) * exit.radius; c.p.z = exit.z + (Math.random() - .5) * exit.radius; }
      else if (lost < gone) { c.state = 'lost'; lost++; c.speed = 0; c.dying = 9; c.side = 1; } else break;
    }
  }
  // The whole herd in a string, one letter a cow (p penned, f free, s saved, l lost), and back again.
  const snapshot = () => cows.map(c => c.state === 'led' ? (c.pen && world.gates.find(g => g.id === c.pen.id)?.open ? 'f' : 'p') : c.state[0]).join('');
  function restore(text) {
    if (typeof text !== 'string' || text.length !== cows.length) return false;
    cows.forEach((c, i) => { const k = text[i];
      if (k === 's' && c.state !== 'saved') { c.state = 'saved'; saved++; c.p.x = exit.x + (Math.random() - .5) * exit.radius; c.p.z = exit.z + (Math.random() - .5) * exit.radius; }
      else if (k === 'l' && c.state !== 'lost') { c.state = 'lost'; lost++; c.speed = 0; c.dying = 9; c.side = 1; c.model.group.visible = false; } });
    return true;
  }
  // Back to the start (a retry without reloading): every cow in its own pen where it began, no orders, no losses.
  function reset() {
    cows.forEach((c, i) => {
      const s = initial[i], model = c.model; for (const k of Object.keys(c)) delete c[k];
      Object.assign(c, s.rest, { model, pen: s.pen, p: { ...s.p } });
      const g = model.group; g.position.set(c.p.x, 0, c.p.z); g.rotation.set(0, -c.yaw, 0); g.visible = true; g.matrixWorldAutoUpdate = true;
      animateCow(model, { gait: c.gait, moving: 0 });
    });
    saved = 0; lost = 0; order = { type: 'follow' }; field = null; fieldAt = -9; fieldCell = -2; status = 'penned'; navDirty = true;
    series.clear(); lostSince = null; lastSeen = null; calledUntil = -1; autoTried.clear(); autoDone = false; waiting = false; crouchSince = null; events.length = 0;
  }
  return { events, reset, kickOut, restoreTally, snapshot, restore, kill, rope, cut, get led() { return cows.filter(c => c.state === 'led').length; }, get waiting() { return waiting; }, get atRisk() { return lostSince != null || waiting; }, update, nearest, swap, release, recall, command, check, assess, blast, cows, nav, count, get lost() { return lost; }, get onTheirOwn() { return lostSince != null; },
    get order() { return order; }, get status() { return status; }, get freeCount() { return cows.filter(c => c.state === 'free').length; },
    get penned() { return cows.filter(c => c.state === 'penned').length; },
    get free() { return cows.some(c => c.state !== 'penned'); }, get saved() { return saved; } };
}
