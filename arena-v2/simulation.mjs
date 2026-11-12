/** Pure server-authoritative prototype. AABB character hulls, not Rapier/capsules.
 * Feet positions are world-space. Inputs are intent only, never client positions.
 * Commands return {ok,error?}; snapshots/checkpoints are detached JSON data.
 * Fixed 60 Hz step; at most 15 ticks/call, excess elapsed time discarded.
 * join(id,{name}), disconnect(id,{permanent=false}), input(id,{seq,moveX,moveZ,
 * yaw,jump,sprint,crouch}), command(id,{type,...}), step(seconds), snapshot(),
 * checkpoint(). Restore with createArena({world,checkpoint}); checkpoints are trusted.
 * Commands: ready({ready}), ringBell, collectPage({pageId}), escape, flare, reload,
 * vault, hang, mantle, drop, bail, recover, retry (exploration spawn reset).
 * moveX/Z are world-space; yaw=0 faces +Z. Automatic impact ragdoll is opt-in
 * world.autoImpactRagdoll. Optional nav={nodes:[{id,x,y,z}],links:[[id,id]]}.
 * Navigation walks horizontal surfaces and <=.45m stairs, not free vertical flight.
 * Bail/ragdoll is a single kinematic root with damped horizontal momentum, not
 * articulated body physics. Recovery requires settled support and standing clearance.
 * Hang is a timed ledge assist with bounded shimmy, not a joint-based animation.
 * snapshot includes world, public room/player state and collected page IDs; no secrets.
 */
export const constants = Object.freeze({
  TICK: 1 / 60,
  MAX_STEPS: 15,
  MAX_PLAYERS: 6,
  RADIUS: 0.3,
  HEIGHT: 1.7,
  CROUCH_HEIGHT: 1,
  WALK_SPEED: 3.4,
  SPRINT_SPEED: 5.4,
  CROUCH_SPEED: 1.8,
  GRAVITY: 19,
  JUMP_SPEED: 6,
  COYOTE: 0.12,
  JUMP_BUFFER: 0.14,
  COUNTDOWN: 3,
  RECONNECT_WINDOW: 20,
  INPUT_TIMEOUT: 0.4,
  FLARE_COOLDOWN: 1.2,
  RELOAD_TIME: 2,
  FLARE_RANGE: 13,
  FLARE_MAGAZINE: 2,
  FLARE_RESERVE: 1,
  WATCHER_SPEED: 2.6,
});
const C = constants,
  clone = (x) => JSON.parse(JSON.stringify(x)),
  ok = () => ({ ok: true }),
  fail = (error) => ({ ok: false, error });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const finite = (n) => typeof n === "number" && Number.isFinite(n);
const defaultWorld = {
  bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
  spawn: { x: 0, y: 0, z: 0 },
  boxes: [],
  pages: Array.from({ length: 8 }, (_, i) => ({
    id: `page-${i + 1}`,
    title: `Page ${i + 1}`,
    x: 2 + i,
    y: 0,
    z: 3,
  })),
  bell: { x: 0, y: 0, z: 2 },
  exit: { x: 0, y: 0, z: -3 },
  watcherSpawn: { x: 15, y: 0, z: 15 },
};
export function createArena({
  world = defaultWorld,
  seed = 1,
  checkpoint,
} = {}) {
  world = clone(world);
  for (const p of [
    world.spawn,
    world.bell,
    world.exit,
    world.watcherSpawn,
    ...(world.pages || []),
  ])
    if (!p || !["x", "y", "z"].every((k) => finite(p[k])))
      throw Error("Invalid world position");
  if (
    !world.bounds ||
    !["minX", "maxX", "minZ", "maxZ"].every((k) => finite(world.bounds[k])) ||
    world.bounds.minX >= world.bounds.maxX ||
    world.bounds.minZ >= world.bounds.maxZ
  )
    throw Error("Invalid world bounds");
  world.boxes ??= [];
  for (const b of world.boxes)
    if (
      !["minX", "maxX", "minY", "maxY", "minZ", "maxZ"].every((k) =>
        finite(b[k]),
      ) ||
      b.minX >= b.maxX ||
      b.minY >= b.maxY ||
      b.minZ >= b.maxZ
    )
      throw Error("Invalid box");
  if (
    world.pages.length !== 8 ||
    new Set(world.pages.map((p) => p.id)).size !== 8
  )
    throw Error("World requires eight uniquely identified pages");
  let s = {
    version: 1,
    seed: seed >>> 0,
    tick: 0,
    time: 0,
    accumulator: 0,
    phase: "exploration",
    countdown: 0,
    leader: null,
    players: {},
    pages: [],
    watcher: { ...world.watcherSpawn, repelled: 0 },
    events: [],
  };
  if (checkpoint) {
    if (
      checkpoint.version !== 1 ||
      JSON.stringify(checkpoint.world) !== JSON.stringify(world)
    )
      throw Error("Checkpoint world/version mismatch");
    s = clone(checkpoint.state);
  }
  const players = () => Object.values(s.players),
    alive = () => players().filter((p) => p.status === "active");
  function event(type, data = {}) {
    s.events.push({ tick: s.tick, type, ...data });
    if (s.events.length > 80) s.events.shift();
  }
  function overlaps(p, h, box) {
    return (
      p.x + C.RADIUS > box.minX + 1e-6 &&
      p.x - C.RADIUS < box.maxX - 1e-6 &&
      p.z + C.RADIUS > box.minZ + 1e-6 &&
      p.z - C.RADIUS < box.maxZ - 1e-6 &&
      p.y + h > box.minY + 1e-6 &&
      p.y < box.maxY - 1e-6
    );
  }
  function free(p, h = C.HEIGHT) {
    const b = world.bounds;
    return (
      p.y >= -1e-6 &&
      p.x - C.RADIUS >= b.minX &&
      p.x + C.RADIUS <= b.maxX &&
      p.z - C.RADIUS >= b.minZ &&
      p.z + C.RADIUS <= b.maxZ &&
      !world.boxes.some((b) => overlaps(p, h, b))
    );
  }
  // Segment vs closed box, with inflation optional, prevents shooting/capture through walls or ceilings.
  function visible(a, b, inflate = 0) {
    return !world.boxes.some((box) => {
      let lo = 0,
        hi = 1;
      for (const k of ["x", "y", "z"]) {
        const K = k.toUpperCase(),
          mn = box["min" + K] - inflate,
          mx = box["max" + K] + inflate,
          d = b[k] - a[k];
        if (Math.abs(d) < 1e-9) {
          if (a[k] < mn || a[k] > mx) return false;
        } else {
          let l = (mn - a[k]) / d,
            h = (mx - a[k]) / d;
          if (l > h) [l, h] = [h, l];
          lo = Math.max(lo, l);
          hi = Math.min(hi, h);
          if (lo > hi) return false;
        }
      }
      return hi >= 0 && lo <= 1;
    });
  }
  function move(p, axis, delta, h) {
    if (!delta) return true;
    const sign = Math.sign(delta),
      n = Math.max(1, Math.ceil(Math.abs(delta) / 0.1));
    for (let i = 0; i < n; i++) {
      const candidate = { ...p, [axis]: p[axis] + delta / n };
      if (free(candidate, h)) p[axis] = candidate[axis];
      else {
        let low = 0,
          high = Math.abs(delta / n);
        for (let j = 0; j < 12; j++) {
          const mid = (low + high) / 2;
          if (free({ ...p, [axis]: p[axis] + mid * sign }, h)) low = mid;
          else high = mid;
        }
        p[axis] += low * sign;
        return false;
      }
    }
    return true;
  }
  function finish() {
    if (s.phase === "hunt" && alive().length === 0) {
      s.phase = "finished";
      event("finished");
    }
  }
  function join(id, profile = {}) {
    if (
      typeof id !== "string" ||
      !id ||
      id.length > 80 ||
      Object.hasOwn(Object.prototype, id) ||
      id === "prototype"
    )
      return fail("invalid-id");
    let p = s.players[id];
    if (p) {
      if (p.connected) return fail("already-connected");
      if (p.status !== "active" || s.time > p.disconnectUntil)
        return fail("reconnect-expired");
      p.connected = true;
      event("reconnected", { id });
      return ok();
    }
    if (s.phase !== "exploration") return fail("round-locked");
    if (players().length >= C.MAX_PLAYERS) return fail("full");
    if (!free(world.spawn)) return fail("blocked-spawn");
    s.players[id] = {
      id,
      name: typeof profile?.name === "string" ? profile.name.slice(0, 32) : id,
      ...world.spawn,
      vy: 0,
      vx: 0,
      vz: 0,
      status: "active",
      connected: true,
      disconnectUntil: 0,
      ready: false,
      grounded: true,
      coyote: C.COYOTE,
      jumpBuffer: 0,
      seq: -1,
      lastInputTime: s.time,
      jumpHeld: false,
      input: {
        moveX: 0,
        moveZ: 0,
        yaw: 0,
        sprint: false,
        crouch: false,
        jump: false,
      },
      mode: "walk",
      modeUntil: 0,
      hangBox: null,
      ammo: C.FLARE_MAGAZINE,
      reserve: C.FLARE_RESERVE,
      reloadUntil: 0,
      flareUntil: 0,
    };
    s.leader ??= id;
    event("joined", { id });
    return ok();
  }
  function disconnect(id, { permanent = false } = {}) {
    const p = s.players[id];
    if (!p || !Object.hasOwn(s.players, id)) return fail("unknown-player");
    if (permanent) {
      if (s.phase === "countdown") {
        s.phase = "exploration";
        s.countdown = 0;
        event("countdown-cancelled");
      }
      if (s.phase === "exploration") {
        delete s.players[id];
        if (s.leader === id) s.leader = players()[0]?.id ?? null;
      } else {
        p.connected = false;
        if (p.status === "active") {
          p.status = "caught";
          event("caught", { id, reason: "left" });
          finish();
        }
      }
      return ok();
    }
    p.connected = false;
    p.disconnectUntil = s.time + C.RECONNECT_WINDOW;
    p.input = { moveX: 0, moveZ: 0, yaw: p.input.yaw, jump: false };
    p.jumpHeld = false;
    p.jumpBuffer = 0;
    p.ready = false;
    if (s.phase === "countdown") {
      s.phase = "exploration";
      s.countdown = 0;
      event("countdown-cancelled");
    }
    return ok();
  }
  function input(id, i) {
    const p = s.players[id];
    if (!p || !p.connected || p.status !== "active") return fail("inactive");
    if (i && Object.hasOwn(i, "action")) return fail("actions-require-command");
    if (!i || !Number.isSafeInteger(i.seq) || i.seq < 0 || i.seq <= p.seq)
      return fail("stale-sequence");
    if (
      !["moveX", "moveZ", "yaw"].every((k) => finite(i[k])) ||
      Math.abs(i.moveX) > 1 ||
      Math.abs(i.moveZ) > 1 ||
      Math.abs(i.yaw) > 1e6
    )
      return fail("invalid-input");
    for (const k of ["jump", "sprint", "crouch"])
      if (i[k] !== undefined && typeof i[k] !== "boolean")
        return fail("invalid-input");
    if (i.jump && !(p.jumpHeld ?? p.input.jump)) p.jumpBuffer = C.JUMP_BUFFER;
    p.jumpHeld = !!i.jump;
    p.lastInputTime = s.time;
    p.seq = i.seq;
    p.input = {
      moveX: i.moveX,
      moveZ: i.moveZ,
      yaw: i.yaw,
      jump: !!i.jump,
      sprint: !!i.sprint,
      crouch: !!i.crouch,
    };
    return ok();
  }
  function command(id, c) {
    const p = s.players[id];
    if (!p || !p.connected || p.status !== "active") return fail("inactive");
    if (!c || typeof c.type !== "string") return fail("invalid-command");
    switch (c.type) {
      case "ready":
        if (s.phase !== "exploration") return fail("wrong-phase");
        p.ready = c.ready !== false;
        return ok();
      case "ringBell":
        if (
          s.phase !== "exploration" ||
          id !== s.leader ||
          dist(p, world.bell) > 2.5 ||
          !players().every((x) => x.connected && x.ready)
        )
          return fail("bell-not-ready");
        s.phase = "countdown";
        s.countdown = C.COUNTDOWN;
        event("countdown");
        return ok();
      case "collectPage": {
        if (s.phase !== "hunt") return fail("wrong-phase");
        const page = world.pages.find((x) => x.id === c.pageId);
        if (
          !page ||
          dist(p, page) > 1.7 ||
          !visible({ ...p, y: p.y + 0.8 }, { ...page, y: page.y + 0.2 })
        )
          return fail("page-unreachable");
        if (!s.pages.includes(page.id)) {
          s.pages.push(page.id);
          event("page-collected", { id, pageId: page.id });
        }
        return ok();
      }
      case "escape":
        if (
          s.phase !== "hunt" ||
          s.pages.length !== 8 ||
          dist(p, world.exit) > 2 ||
          !visible(
            { ...p, y: p.y + 0.8 },
            { ...world.exit, y: world.exit.y + 0.8 },
          )
        )
          return fail("exit-locked");
        p.status = "escaped";
        event("escaped", { id });
        finish();
        return ok();
      case "reload":
        if (
          p.mode === "ragdoll" ||
          p.mode === "hang" ||
          p.reloadUntil ||
          p.ammo === C.FLARE_MAGAZINE ||
          !p.reserve
        )
          return fail("cannot-reload");
        p.reloadUntil = s.time + C.RELOAD_TIME;
        return ok();
      case "flare": {
        if (
          p.mode === "ragdoll" ||
          p.mode === "hang" ||
          s.phase !== "hunt" ||
          p.reloadUntil ||
          s.time < p.flareUntil ||
          p.ammo <= 0
        )
          return fail("cannot-fire");
        p.ammo--;
        p.flareUntil = s.time + C.FLARE_COOLDOWN;
        const a = { ...p, y: p.y + 1 },
          b = { ...s.watcher, y: s.watcher.y + 1 };
        const dx = b.x - a.x,
          dz = b.z - a.z,
          l = Math.hypot(dx, dz);
        const aim =
          l < 0.01
            ? 1
            : (dx * Math.sin(p.input.yaw) + dz * Math.cos(p.input.yaw)) / l;
        const hit = dist(a, b) <= C.FLARE_RANGE && aim > 0.75 && visible(a, b);
        if (hit) s.watcher.repelled = Math.max(s.watcher.repelled, 2.5);
        event("flare", { id, hit });
        return ok();
      }
      case "hang":
      case "vault": {
        if (p.mode === "ragdoll" || p.mode === "hang")
          return fail("cannot-parkour");
        const dx = Math.sin(p.input.yaw),
          dz = Math.cos(p.input.yaw);
        const b = world.boxes.find(
          (b) =>
            b.maxY > p.y + 0.35 &&
            b.maxY <= p.y + (c.type === "hang" ? 2.4 : 1.2) &&
            p.x + dx * 0.8 >= b.minX - C.RADIUS &&
            p.x + dx * 0.8 <= b.maxX + C.RADIUS &&
            p.z + dz * 0.8 >= b.minZ - C.RADIUS &&
            p.z + dz * 0.8 <= b.maxZ + C.RADIUS,
        );
        if (!b) return fail("no-ledge");
        if (c.type === "hang") {
          p.reloadUntil = 0;
          p.mode = "hang";
          p.hangBox = world.boxes.indexOf(b);
          p.modeUntil = s.time + 4;
          p.vy = 0;
          return ok();
        }
        return mantle(p, b);
      }
      case "mantle":
        if (p.mode !== "hang") return fail("not-hanging");
        return mantle(p, world.boxes[p.hangBox]);
      case "drop":
        if (p.mode !== "hang") return fail("not-hanging");
        p.mode = "walk";
        p.hangBox = null;
        return ok();
      case "bail":
        p.reloadUntil = 0;
        p.jumpBuffer = 0;
        p.mode = "ragdoll";
        p.modeUntil = s.time + 0.6;
        return ok();
      case "recover":
        if (!recoverable(p)) return fail("not-recoverable");
        recover(p);
        return ok();
      case "retry":
        if (s.phase !== "exploration") return fail("wrong-phase");
        if (!free(world.spawn)) return fail("blocked-spawn");
        Object.assign(p, world.spawn, {
          vx: 0,
          vz: 0,
          vy: 0,
          mode: "walk",
          hangBox: null,
          jumpBuffer: 0,
          reloadUntil: 0,
        });
        return ok();
      default:
        return fail("unknown-command");
    }
  }
  function recoverable(p) {
    return (
      p.mode === "ragdoll" &&
      s.time >= p.modeUntil &&
      Math.abs(p.vy) < 0.25 &&
      Math.hypot(p.vx || 0, p.vz || 0) < 0.25 &&
      !free({ ...p, y: p.y - 0.025 }, C.CROUCH_HEIGHT) &&
      free(p, C.HEIGHT)
    );
  }
  function recover(p) {
    p.mode = "walk";
    p.height = C.HEIGHT;
    p.vx = 0;
    p.vz = 0;
    p.vy = 0;
    p.jumpBuffer = 0;
  }
  function mantle(p, b) {
    const target = {
      x: Math.max(
        b.minX + C.RADIUS + 0.02,
        Math.min(b.maxX - C.RADIUS - 0.02, p.x + Math.sin(p.input.yaw) * 0.8),
      ),
      y: b.maxY,
      z: Math.max(
        b.minZ + C.RADIUS + 0.02,
        Math.min(b.maxZ - C.RADIUS - 0.02, p.z + Math.cos(p.input.yaw) * 0.8),
      ),
    };
    if (
      b.maxX - b.minX < C.RADIUS * 2 + 0.04 ||
      b.maxZ - b.minZ < C.RADIUS * 2 + 0.04 ||
      !free(target) ||
      !free({ ...p, y: target.y })
    )
      return fail("blocked-mantle");
    const temp = { ...p };
    if (
      !move(temp, "y", target.y - temp.y, C.HEIGHT) ||
      !move(temp, "x", target.x - temp.x, C.HEIGHT) ||
      !move(temp, "z", target.z - temp.z, C.HEIGHT)
    )
      return fail("blocked-mantle");
    Object.assign(p, target, {
      vx: 0,
      vz: 0,
      vy: 0,
      mode: "walk",
      hangBox: null,
      grounded: true,
      reloadUntil: 0,
    });
    event("mantled", { id: p.id });
    return ok();
  }
  // Recomputed deterministic four-neighbor grid BFS. Bounded to 1600 cells.
  let navGraph = null;
  function navDirection(target) {
    const nodes = world.nav?.nodes,
      links = world.nav?.links;
    if (!Array.isArray(nodes) || !nodes.length || !Array.isArray(links))
      return null;
    const w = s.watcher,
      valid = nodes.filter(
        (n) => ["x", "y", "z"].every((k) => finite(n[k])) && free(n),
      );
    const nearest = (p) =>
      valid
        .slice()
        .sort(
          (a, b) =>
            dist(a, p) - dist(b, p) || String(a.id).localeCompare(String(b.id)),
        )[0];
    const start = nearest(w),
      goal = nearest(target);
    if (!start || !goal) return null;
    const pointById = new Map(valid.map((n) => [n.id, n]));
    if (w.navGoal === goal.id && w.navArrived)
      return { x: target.x - w.x, z: target.z - w.z, y: target.y - w.y };
    if (w.navGoal === goal.id && w.navPath?.length) {
      while (
        w.navPath.length > 1 &&
        dist(w, pointById.get(w.navPath[0])) < 0.55
      )
        w.navPath.shift();
      if (w.navPath.length === 1 && dist(w, pointById.get(w.navPath[0])) < 0.55)
        w.navArrived = true;
      const next = w.navArrived ? target : pointById.get(w.navPath[0]);
      return { x: next.x - w.x, z: next.z - w.z, y: next.y - w.y };
    }
    const queue = [start.id],
      prev = new Map([[start.id, null]]),
      byId = new Map(valid.map((n) => [n.id, n]));
    if (!navGraph) {
      navGraph = new Map(valid.map((n) => [n.id, []]));
      const edge = (a, b) => {
        navGraph.get(a.id).push(b.id);
        navGraph.get(b.id).push(a.id);
      };
      for (let i = 0; i < valid.length; i++)
        for (let j = i + 1; j < valid.length; j++) {
          const a = valid[i],
            b = valid[j];
          const explicit = links.some(
            (l) =>
              (l[0] === a.id && l[1] === b.id) ||
              (l[1] === a.id && l[0] === b.id),
          );
          if (
            (explicit || (Math.abs(a.y - b.y) < 0.05 && dist(a, b) < 28)) &&
            visible({ ...a, y: a.y + 0.8 }, { ...b, y: b.y + 0.8 }, C.RADIUS)
          )
            edge(a, b);
        }
    }
    for (let i = 0; i < queue.length && i < 1600; i++) {
      const id = queue[i];
      if (id === goal.id) break;
      for (const next of navGraph.get(id) || []) {
        if (byId.has(next) && !prev.has(next)) {
          prev.set(next, id);
          queue.push(next);
        }
      }
    }
    if (!prev.has(goal.id)) return null;
    const path = [goal.id];
    while (prev.get(path[0]) !== null) path.unshift(prev.get(path[0]));
    w.navPath = path;
    w.navGoal = goal.id;
    w.navArrived = false;
    if (path.length > 1 && dist(w, start) < 0.55) path.shift();
    let next = byId.get(path[0]);
    if (dist(w, goal) < 0.6) next = target;
    return { x: next.x - w.x, z: next.z - w.z, y: next.y - w.y };
  }
  function direction(target) {
    const w = s.watcher;
    if (world.nav) {
      const d = navDirection(target);
      if (d) return d;
    }
    if (
      w.routeUntil > s.time &&
      w.routeTarget === target.id &&
      w.routeDirection
    )
      return w.routeDirection;
    w.routeUntil = s.time + 0.25;
    w.routeTarget = target.id;
    if (visible({ ...w, y: w.y + 0.8 }, { ...target, y: w.y + 0.8 }, C.RADIUS))
      return { x: target.x - w.x, z: target.z - w.z };
    const size = 1,
      start = { x: Math.round(w.x / size), z: Math.round(w.z / size) },
      goal = { x: Math.round(target.x / size), z: Math.round(target.z / size) },
      key = (p) => `${p.x},${p.z}`;
    const queue = [start],
      seen = new Map([[key(start), null]]);
    let end = null;
    for (let i = 0; i < queue.length && i < 1600; i++) {
      const a = queue[i];
      if (a.x === goal.x && a.z === goal.z) {
        end = a;
        break;
      }
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ]) {
        const b = { x: a.x + dx, z: a.z + dz },
          k = key(b);
        if (
          seen.has(k) ||
          !free({ x: b.x * size, y: w.y, z: b.z * size }) ||
          !visible(
            { x: a.x, y: w.y + 0.8, z: a.z },
            { x: b.x, y: w.y + 0.8, z: b.z },
            C.RADIUS,
          )
        )
          continue;
        seen.set(k, a);
        queue.push(b);
      }
    }
    if (!end) return { x: 0, z: 0 };
    while (seen.get(key(end)) && key(seen.get(key(end))) !== key(start))
      end = seen.get(key(end));
    w.routeDirection = { x: end.x * size - w.x, z: end.z * size - w.z };
    return w.routeDirection;
  }
  function tick() {
    s.tick++;
    s.time = s.tick * C.TICK;
    for (const p of players()) {
      if (
        !p.connected &&
        p.status === "active" &&
        s.time >= p.disconnectUntil
      ) {
        if (s.phase === "exploration") {
          delete s.players[p.id];
          if (s.leader === p.id) s.leader = players()[0]?.id ?? null;
        } else {
          p.status = "caught";
          event("caught", { id: p.id, reason: "disconnect-expired" });
        }
        continue;
      }
      if (p.status !== "active") continue;
      if (s.time - (p.lastInputTime ?? 0) >= C.INPUT_TIMEOUT) {
        p.input = {
          moveX: 0,
          moveZ: 0,
          yaw: p.input.yaw,
          jump: false,
          sprint: false,
          crouch: false,
        };
        p.jumpBuffer = 0;
      }
      if (p.mode === "ragdoll" || p.mode === "hang") p.reloadUntil = 0;
      if (p.reloadUntil && s.time >= p.reloadUntil) {
        const n = Math.min(C.FLARE_MAGAZINE - p.ammo, p.reserve);
        p.ammo += n;
        p.reserve -= n;
        p.reloadUntil = 0;
      }
      if (recoverable(p)) recover(p);
      if (p.mode === "hang") {
        if (s.time < p.modeUntil) {
          const b = world.boxes[p.hangBox];
          const dx = p.input.moveX * C.TICK * 0.8,
            dz = p.input.moveZ * C.TICK * 0.8;
          const candidate = { ...p, x: p.x + dx, z: p.z + dz };
          if (
            b &&
            candidate.x >= b.minX - 0.6 &&
            candidate.x <= b.maxX + 0.6 &&
            candidate.z >= b.minZ - 0.6 &&
            candidate.z <= b.maxZ + 0.6 &&
            free(candidate)
          ) {
            p.x = candidate.x;
            p.z = candidate.z;
          }
          continue;
        }
        p.mode = "walk";
        p.hangBox = null;
      }
      let h =
        p.mode === "ragdoll" || p.input.crouch ? C.CROUCH_HEIGHT : C.HEIGHT;
      if (!free(p, h)) h = C.CROUCH_HEIGHT;
      p.height = h;
      p.grounded = !free({ ...p, y: p.y - 0.025 }, h);
      p.coyote = p.grounded ? C.COYOTE : Math.max(0, p.coyote - C.TICK);
      p.jumpBuffer = Math.max(0, p.jumpBuffer - C.TICK);
      if (p.jumpBuffer > 0 && p.coyote > 0 && p.mode !== "ragdoll") {
        p.vy = C.JUMP_SPEED;
        p.coyote = 0;
        p.jumpBuffer = 0;
        p.grounded = false;
      }
      const len = Math.max(1, Math.hypot(p.input.moveX, p.input.moveZ)),
        speed =
          p.mode === "ragdoll"
            ? 0
            : h < C.HEIGHT
              ? C.CROUCH_SPEED
              : p.input.sprint
                ? C.SPRINT_SPEED
                : C.WALK_SPEED;
      if (p.mode === "ragdoll") {
        const drag = Math.exp(-(p.grounded ? 8 : 0.8) * C.TICK);
        p.vx = (p.vx || 0) * drag;
        p.vz = (p.vz || 0) * drag;
      } else {
        p.vx = (p.input.moveX / len) * speed;
        p.vz = (p.input.moveZ / len) * speed;
      }
      const dx = p.vx * C.TICK,
        dz = p.vz * C.TICK;
      if (
        p.mode !== "ragdoll" &&
        p.grounded &&
        !p.input.jump &&
        !free({ ...p, x: p.x + dx, z: p.z + dz }, h)
      ) {
        const raised = { ...p, y: p.y + 0.45 };
        if (
          free(raised, h) &&
          free({ ...raised, x: p.x + dx, z: p.z + dz }, h)
        ) {
          p.y += 0.45;
          p.vy = 0;
        }
      }
      if (!move(p, "x", dx, h)) p.vx = 0;
      if (!move(p, "z", dz, h)) p.vz = 0;
      p.vy -= C.GRAVITY * C.TICK;
      const impact = p.vy;
      if (!move(p, "y", p.vy * C.TICK, h)) {
        if (world.autoImpactRagdoll === true && impact < -10) {
          p.reloadUntil = 0;
          p.jumpBuffer = 0;
          p.mode = "ragdoll";
          p.modeUntil = s.time + 1.2;
          event("ragdoll", { id: p.id });
        }
        p.vy = 0;
      }
    }
    if (s.phase === "countdown") {
      s.countdown = Math.max(0, s.countdown - C.TICK);
      if (s.countdown < 1e-8) {
        s.phase = "hunt";
        s.countdown = 0;
        event("hunt-started");
      }
    }
    if (s.phase === "hunt") {
      const w = s.watcher;
      w.repelled = Math.max(0, w.repelled - C.TICK);
      const targets = alive().sort(
        (a, b) => dist(a, w) - dist(b, w) || a.id.localeCompare(b.id),
      );
      const target = targets[0];
      if (target) {
        let d = direction(target);
        if (w.repelled > 0) d = { x: w.x - target.x, z: w.z - target.z };
        const len = Math.hypot(d.x, d.z);
        if (len > 0) {
          const speed = C.WATCHER_SPEED * (w.repelled > 0 ? 1.4 : 1);
          const dx = (d.x / len) * speed * C.TICK,
            dz = (d.z / len) * speed * C.TICK;
          const next = { ...w, x: w.x + dx, z: w.z + dz };
          if (
            !free(next) &&
            d.y > 0 &&
            free({ ...w, y: w.y + 0.45 }) &&
            free({ ...next, y: w.y + 0.45 })
          ) {
            w.y += 0.45;
          }
          move(w, "x", dx, C.HEIGHT);
          move(w, "z", dz, C.HEIGHT);
          // Grounded stair traversal only, never fly to an elevated target.
          move(w, "y", -0.2, C.HEIGHT);
        }
        if (!w.repelled)
          for (const p of alive())
            if (
              dist(w, p) < 0.75 &&
              Math.abs(w.y - p.y) < 0.8 &&
              visible({ ...w, y: w.y + 0.8 }, { ...p, y: p.y + 0.8 })
            ) {
              p.status = "caught";
              event("caught", { id: p.id, reason: "watcher" });
            }
      }
      finish();
    }
  }
  function step(dt = C.TICK) {
    if (!finite(dt) || dt <= 0) return fail("invalid-dt");
    s.accumulator = Math.min(s.accumulator + dt, C.TICK * C.MAX_STEPS);
    let n = 0;
    while (s.accumulator + 1e-10 >= C.TICK && n < C.MAX_STEPS) {
      s.accumulator -= C.TICK;
      tick();
      n++;
    }
    s.accumulator = Math.max(0, s.accumulator);
    return { ok: true, ticks: n };
  }
  function snapshot() {
    return clone({
      ...s,
      countdownRemaining: s.countdown,
      collected: [...s.pages],
      world,
      players: players().map((p) => ({ ...p, state: p.status })),
    });
  }
  return {
    join,
    disconnect,
    input,
    command,
    step,
    snapshot,
    checkpoint: () => clone({ version: 1, world, state: s }),
  };
}
