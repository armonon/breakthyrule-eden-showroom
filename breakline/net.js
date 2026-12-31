// BREAKLINE online, the page's half. The server runs the match (server/breakline.mjs, the same sim.js the page plays alone);
// this file sends the player's keys, draws what comes back, and hides the delay:
//   - your own movement is run here at once (sim.predictTick: the game's own movement, none of the damage) and checked
//     against the server's: if it parts company, the server's state is put back and the keys it has not heard yet are
//     replayed on top (prediction and reconciliation);
//   - everybody else is drawn about 100 ms (six ticks) behind the newest snapshot, between two real ones;
//   - hits, ammo, pickups and the score are the server's. It judges a shot where the others were on your screen, at most
//     200 ms back (`v` on every input is the tick you were looking at).
// Loaded only when ONLINE is pressed; the solo game never needs it.
import { packInput, applyInput, readRow, decodeEvent, unpackBreach, KINDS, PHASES } from './net-wire.js?v=82eefcfa7aab';
import { replay as breachReplay } from './breach.js?v=82eefcfa7aab';
import { blankInput } from './sim.js?v=82eefcfa7aab';
import { setBarrier } from './arena.js?v=82eefcfa7aab';

// HISTORY: the inputs kept until the server has acknowledged them (10 s). A page held up by a busy machine can be far ahead of
// what the server has acknowledged when a snapshot is finally read; an input dropped from here could not be replayed on top
// of the server's state, and the page would part from the server for good (a big correction every time).
const DT = 1 / 60, DELAY = 6, SEND_EVERY = 2, HISTORY = 600;
const lerp = (a, b, t) => a + (b - a) * t, turn = (a, b, t) => { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * t; };
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'bl-' + Math.random().toString(16).slice(2) + Date.now().toString(16));

export function createNet(ctx) {
  const { hooks, sim, game, WEAPONS, P } = ctx;
  const net = { active: false, ping: 0, status: '', building: false, kbps: 0, fixes: 0, maxFix: 0, sumFix: 0, snaps: 0, room: '' };
  let ws = null, onState = () => { }, built = false, matchNo = -1, you = -1, pending = null;
  let flushing = false, fixId = 0, lastRound = -1, localHits = 0, localHitAt = 0, seq = 0, sentTo = -1, history = [], lastSnap = null, lastAt = 0, view = 0, bytes = 0, bytesAt = performance.now(), fireAt = 0, phaseIdx = -1;
  const buffers = [], lastRows = [];

  const me = () => game.me;
  const say = (text, bad = false) => { net.status = text; onState(text, bad); };
  const send = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };

  // ---------------------------------------------------------------- connecting
  net.join = (code, handlers = {}) => {
    onState = handlers.status || onState; pending = handlers;
    if (location.protocol === 'file:') { say('Online play needs the game server, not a saved file.', true); return; }
    say('Connecting…');
    try { ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/social/live?connectionId=${uuid()}`); }
    catch { say('Online play is not available here.', true); return; }
    const sock = ws; let opened = false;
    sock.onopen = () => { opened = true; send({ t: 'bl', a: 'join', code: code || undefined, map: ctx.settings.map, look: ctx.ownLookRecord?.() || undefined }); say(code ? `Joining room ${code}…` : 'Finding a room…'); };
    sock.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m && m.t === 'bl') { bytes += e.data.length; onMessage(m); } };
    sock.onerror = () => { if (!opened) say('There is no game server here. Online play needs the Break Thy Rule server; the live site is static.', true); };
    sock.onclose = () => {
      if (sock !== ws) return; ws = null;
      if (!opened) { say('There is no game server here. Online play needs the Break Thy Rule server; the live site is static.', true); pending?.failed?.(); }
      else if (net.active || built) stop('The connection to the server was lost.');
    };
    clearInterval(net.timer); net.timer = setInterval(() => send({ t: 'bl', a: 'ping', c: performance.now() }), 1000);
  };
  function stop(why) {
    const was = net.active || built;
    clearInterval(net.timer); net.active = false; built = false; matchNo = -1; you = -1;
    if (ws) { try { send({ t: 'bl', a: 'leave' }); ws.close(); } catch { } ws = null; }
    history = []; lastSnap = null; buffers.length = 0; lastRows.length = 0; ctx.online?.stop(why, was);
  }
  net.leave = why => stop(why || '');

  function onMessage(m) {
    if (m.k === 'welcome') welcome(m);
    else if (m.k === 's') { if (built) snapshot(m); }
    else if (m.k === 'pong') { net.ping = Math.round(performance.now() - m.c); }
    else if (m.k === 'full' || m.k === 'out') { say(m.why || 'The room is not available.', true); if (built || net.active) stop(m.why); else { try { ws?.close(); } catch { } ws = null; clearInterval(net.timer); pending?.failed?.(m.why); } }
  }

  // ---------------------------------------------------------------- joining a match: the fighters of the room, in their seats
  async function welcome(w) {
    // Somebody came or went: the same match, new names.
    if (built && w.match === matchNo && w.you === you) { for (const [id, , , name, bot, look] of w.roster) { const f = game.fighters[id]; if (f) { f.name = name; f.bot = !!bot; f.look = look || null; ctx.hooks.emit('look', f); } } return; }
    built = false; net.active = false; lastSnap = null;
    ctx.setMap(w.map);
    for (let i = 0; i < 200 && !game.mapReady; i++) await new Promise(r => setTimeout(r, 50));   // the map's scenery loads first
    if (!ws) return;
    net.building = true;
    try {
      ctx.fitMover?.();   // online is always the realistic body, as the server plays it
      sim.newMatch({ size: w.size, humans: [], seed: 1 });
      game.me = game.fighters[w.you];
      for (const [id, team, slot, name, bot, look] of w.roster) { const f = game.fighters[id]; f.name = name; f.bot = !!bot; f.brain = null; f.team = team; f.slotIdx = slot; f.look = look || null; }
      hooks.emit('looks');
      const f = me(); f.bot = false; f.in = blankInput(); f.k = sim.blankKit(); f.ctl = ctx.controller();
      f.ctl.reset({ x: f.x, z: f.z, y: f.y, yaw: f.yaw, nextTick: f.ctl.tick });
      hooks.emit('pickups'); game.pickups.length = 0;
      for (const p of w.pickups) { const o = { id: p[0], kind: p[1], x: p[2], y: p[3], z: p[4], ready: true, ammo: p[5] >= 0 ? { mag: p[5], reserve: p[6] } : null, dropped: p[5] >= 0 }; game.pickups.push(o); hooks.emit('pickupAdd', o); }
      if (w.breach?.length) hooks.emit('breach', breachReplay(ctx.L, unpackBreach(w.breach)), 0, 0, 0, '');   // what this match's blasts have broken so far (breach.js)
      game.swapped = !!w.swapped; game.side = game.swapped ? [1, -1] : [-1, 1];
      game.phase = 'intro'; phaseIdx = -1; buffers.length = 0; lastRows.length = 0; history = []; seq = 0; sentTo = -1;
    } finally { net.building = false; }
    matchNo = w.match; you = w.you; built = true; net.active = true;
    ctx.online.start(w); net.room = w.room; pending?.joined?.(w.room); say(`Room ${w.room}`);
  }

  // ---------------------------------------------------------------- a snapshot of the room
  function snapshot(m) {
    const t = performance.now(); lastSnap = m; lastAt = t; net.snaps++;
    const g = m.g, f = me(), gm = game;
    // The match's numbers.
    const phase = PHASES[g[0]], was = gm.phase;
    if (g[1] !== lastRound || (phase === 'intro' && was !== 'intro')) { lastRound = g[1]; history = []; P.corr = null; }   // a new round: the server put the body back in its bay; nothing sent before it counts
    gm.phase = phase; gm.round = g[1]; gm.timer = g[2]; gm.phaseT = g[3]; gm.score[0] = g[4]; gm.score[1] = g[5];
    gm.overtime = !!g[11]; gm.swapped = !!g[12]; gm.side = gm.swapped ? [1, -1] : [-1, 1]; gm.timeIn = g[13] / 60;
    if (phaseIdx !== g[0]) { phaseIdx = g[0]; if (phase === 'intro') for (const b of ctx.L.barriers) setBarrier(b, true); else if (phase === 'live') for (const b of ctx.L.barriers) setBarrier(b, false); }
    const F = gm.flag; F.live = !!g[6]; F.carrier = g[7] >= 0 ? gm.fighters[g[7]] : null; F.x = g[8] / 100; F.y = g[9] / 100; F.z = g[10] / 100;
    // The fighters.
    for (let i = 0; i < m.f.length; i++) {
      let row = m.f[i]; if (row === 0) row = lastRows[i]; else lastRows[i] = row; if (!row) continue;
      const o = gm.fighters[i], s = readRow(row); if (!o) continue;
      const mine = o === f;
      Object.assign(o, { shield: s.shield, health: s.health, slot: Math.max(0, s.slot), flag: s.flag, frags: s.frags, smokes: s.smokes, kills: s.kills, deaths: s.deaths, damage: s.damage, caps: s.caps });
      o.launch = s.launching ? (o.launch || { t: 0 }) : null;
      for (let k = 0; k < 2; k++) { const kind = KINDS[k ? s.k1 : s.k0]; if (kind) { if (!o.weapons[k] || o.weapons[k].kind !== kind) o.weapons[k] = { kind, mag: WEAPONS[kind].mag, reserve: WEAPONS[kind].reserve, cool: 0, reloading: 0, burstLeft: 0, burstCool: 0, bloom: 0 }; } }
      if (mine) { o.pendingRow = s; }
      else { (buffers[i] ||= []).push({ n: m.n, ...s }); if (buffers[i].length > 12) buffers[i].shift(); o.crouchWas = s.crouch; Object.assign(o, { crouch: s.crouch, air: s.air, sprinting: s.sprinting, scoped: s.scoped }); }
    }
    // Grenades and smoke.
    const ng = m.gr.length; gm.grenades.length = 0;
    for (const r of m.gr) gm.grenades.push({ id: r[0], m: { position: { x: r[1] / 100, y: r[2] / 100, z: r[3] / 100 } }, smoke: r[4] === 1, rocket: r[4] === 2, t: r[5] / 100, f: gm.fighters[r[6] * 4] || gm.fighters[0] });
    for (const c of gm.clouds) c.on = false;
    for (const r of m.cl) { const c = gm.clouds[r[0]]; if (c) Object.assign(c, { on: true, x: r[1] / 100, y: r[2] / 100, z: r[3] / 100, age: r[4] / 100, life: r[5] / 10, r: r[6] / 10, grow: r[7] / 100 }); }
    // Me: the server's account of what I carry, then the state it holds me to.
    const y = m.y, row = f.pendingRow;
    if (y.o) {
      y.o[0].forEach((w, i) => { const mine = f.weapons[i]; if (mine) { mine.kind = KINDS[w[0]]; mine.mag = w[1]; mine.reserve = w[2]; mine.reloading = w[3] ? 1 : 0; } });
      if (f.k && Math.abs(f.k.thrust.cool - y.o[1] / 100) > .35) f.k.thrust.cool = y.o[1] / 100;
    }
    if (row) {
      const wasAlive = f.alive; f.alive = row.alive; f.crouchSrv = row.crouch; f.flagCarrier = row.flag;
      if (!row.alive || row.launching || gm.phase === 'over') { Object.assign(f, { x: row.x, y: row.y, z: row.z, vx: row.vx, vz: row.vz, yaw: row.yaw, pitch: row.pitch, air: row.air, crouch: row.crouch, sprinting: row.sprinting }); if (row.launching && f.ctl) f.ctl.reset({ x: row.x, z: row.z, y: 0, yaw: row.yaw, nextTick: f.ctl.tick }); }
      if (!wasAlive && row.alive) { f.k = sim.blankKit(); history = []; }
    }
    if (y.c) { reconcile(y.c, y.a, y.w); fixId = y.k | 0; }
    else if (history.length) while (history.length && history[0].seq <= y.a) history.shift();
    // What happened, as pictures and sound.
    for (const e of m.ev) play(e);
  }
  function reconcile(state, ack, why = '') {
    const f = me(); if (!f.ctl) return;
    { const h = history.find(h => h.seq === ack); if (h && h.p) { const e = Math.hypot(h.p[0] - state.position[0], h.p[1] - state.position[1], h.p[2] - state.position[2]); net.fixes++; net.maxFix = Math.max(net.maxFix, e); net.sumFix += e; (net.log ||= []).push([game.phase, +e.toFixed(2), history.length, why]); (net.why ||= {})[why] = (net.why[why] || 0) + 1; if (e > 1.5) (net.big ||= []).push({ e: +e.toFixed(1), ack, n: lastSnap?.n, phase: game.phase, pred: h.p.map(v => +v.toFixed(1)), srv: state.position.map(v => +v.toFixed(1)), now: [f.x, f.y, f.z].map(v => +v.toFixed(1)), hist: history.length }); if (net.log.length > 40) net.log.shift(); } }
    const before = [f.ctl.position.x, f.ctl.position.y, f.ctl.position.z];
    try { f.ctl.restoreState(state); } catch (e) { console.warn('[breakline] reconcile', e); return; }
    while (history.length && history[0].seq <= ack) history.shift();
    if (!f.alive || f.launch || game.phase === 'menu') return;
    const keep = Object.assign({}, f.in);
    for (const h of history) { f.in = blankInput(); applyInput(f.in, h.a); sim.predictTick(f, true); const p = f.ctl.position; h.p = [p.x, p.y, p.z]; h.r = [f.x, f.y, f.z]; }   // the replayed run is the page's run now
    f.in = keep;
    // A small miss is blended away over about 100 ms (the camera is drawn off the true place by what is left); a big one snaps.
    const q = f.ctl.position, o = P.corr || [0, 0, 0], d = [o[0] + before[0] - q.x, o[1] + before[1] - q.y, o[2] + before[2] - q.z];
    P.corr = Math.hypot(...d) < 1.5 && Math.hypot(...d) > .005 ? d : null;
  }
  function play(e) {
    const d = decodeEvent(e, game); if (!d) return;
    const [name, a] = d, f = me();
    if (name === 'pickupAdd') { const i = game.pickups.findIndex(p => p.id === a[0].id); if (i >= 0) { hooks.emit('pickupGone', game.pickups[i]); game.pickups.splice(i, 1); } game.pickups.push(a[0]); hooks.emit('pickupAdd', a[0]); return; }
    if (name === 'pickupGone') { const i = game.pickups.indexOf(a[0]); if (i >= 0) game.pickups.splice(i, 1); hooks.emit('pickupGone', a[0]); return; }
    if (name === 'pickups') { hooks.emit('pickups'); game.pickups.length = 0; return; }
    if (name === 'breach') a[0] = breachReplay(ctx.L, a[0]);   // the same cuts in this page's boxes, then the picture (breach-view.js)
    if (name === 'matchEnd') { hooks.emit('matchEnd', game.score[f.team] > game.score[1 - f.team]); return; }
    if ((name === 'fire' || name === 'shot') && a[0] === f) return;   // the shot of your own was drawn when you pressed the button
    if (name === 'hit' && a[1] === f) { if (performance.now() / 1000 - localHitAt > .8) localHits = 0; if (localHits > 0 && !a[2].killed) { localHits--; hooks.emit('confirmedHit', ...a); return; } }   // its marker was shown at once; the server's word only adds a kill
    if (name === 'round') { f.k = sim.blankKit(); f.in = blankInput(); history = []; const r = f.pendingRow; if (r && f.ctl) f.ctl.reset({ x: r.x, z: r.z, y: r.y, yaw: r.yaw, nextTick: f.ctl.tick }); }
    hooks.emit(name, ...a);
  }

  // ---------------------------------------------------------------- every 60 Hz tick of the page
  net.tick = () => {
    const f = me(); if (!f || !net.active) return;
    ctx.markEye?.();
    ctx.feedInput(f);
    const I = f.in, dead = !f.alive;
    if (dead) { I.rocket = I.melee = I.frag = I.smoke = I.thrust = I.reload = I.interact = I.click = false; I.edges = 0; I.swap = -1; }
    const swap = I.swap; const packed = packInput(I);
    // What the server will hear, so that what I run is what it runs.
    Object.assign(I, blankInput(), { swap: -1 }); applyInput(I, packed);
    // Fire the sound and recoil now; the server's hit comes back in its own time.
    if (!dead && !f.launch && game.phase === 'live') localFire(f, I);
    const id = seq++; history.push({ seq: id, a: packed }); if (history.length > HISTORY) history.shift();
    if (P.corr) { P.corr = P.corr.map(v => v * .86); if (Math.hypot(...P.corr) < .004) P.corr = null; }
    f.px = f.x; f.py = f.y; f.pz = f.z; f.pyaw = f.yaw;
    if (!dead && !f.launch && f.ctl && game.phase !== 'over') { sim.predictTick(f); const p = f.ctl.position, h = history[history.length - 1]; h.p = [p.x, p.y, p.z]; h.r = [f.x, f.y, f.z]; }
    else { I.rocket = I.melee = I.frag = I.smoke = I.thrust = I.reload = I.interact = I.click = false; I.edges = 0; I.swap = -1; }
    if (I.swap >= 0) I.swap = -1;
    if (!flushing) { flushing = true; Promise.resolve().then(flush); }
    // Others, a little behind.
    if (lastSnap) {
      const est = lastSnap.n + (performance.now() - lastAt) / (DT * 1000);
      view += 1 + Math.max(-.3, Math.min(.3, (est - DELAY - view) * .05));
      if (Math.abs(est - DELAY - view) > 20) view = est - DELAY;
      for (let i = 0; i < game.fighters.length; i++) { const o = game.fighters[i]; if (o !== f) show(o, buffers[i], view); }
    }
    if (performance.now() - bytesAt > 2000) { net.kbps = +(bytes / 1024 / ((performance.now() - bytesAt) / 1000)).toFixed(1); bytes = 0; bytesAt = performance.now(); }
  };
  // The inputs go out once all the ticks of this frame have run: every two ticks at an even pace, and a frame that caught up
  // on several ticks at once (a busy machine) sends them together, not as a burst of messages that the server would count
  // against its limit. Every input goes, in order, six to a message; `r` is where the page stood after the last one.
  function flush() {
    flushing = false;
    const f = me(); if (!f || !net.active) return;
    const unsent = history.filter(h => h.seq > sentTo); if (unsent.length < SEND_EVERY) return;
    for (let k = 0; k < unsent.length; k += 6) {
      const i = unsent.slice(k, k + 6), last = i[i.length - 1], p = last.r || [f.x, f.y, f.z];
      send({ t: 'bl', a: 'in', q: i[0].seq, i: i.map(h => h.a), v: Math.max(0, Math.floor(view)), r: p.map(v => Math.round(v * 100)), k: fixId });
      sentTo = last.seq;
    }
  }
  function show(o, buf, R) {
    if (!buf || !buf.length) return;
    o.px = o.x; o.py = o.y; o.pz = o.z; o.pyaw = o.yaw;
    let a = buf[0], b = buf[buf.length - 1];
    if (R >= b.n) a = b;
    else if (R > a.n) for (let k = 1; k < buf.length; k++) if (buf[k].n >= R) { a = buf[k - 1]; b = buf[k]; break; }
    const far = Math.hypot(b.x - a.x, b.z - a.z) > 6, t = a === b || far ? (far && R >= b.n ? 1 : 0) : Math.max(0, Math.min(1, (R - a.n) / Math.max(1, b.n - a.n)));
    o.x = lerp(a.x, b.x, t); o.y = lerp(a.y, b.y, t); o.z = lerp(a.z, b.z, t); o.yaw = turn(a.yaw, b.yaw, t); o.pitch = lerp(a.pitch, b.pitch, t); o.vx = lerp(a.vx, b.vx, t); o.vz = lerp(a.vz, b.vz, t);
    if (o.px === undefined || far) { o.px = o.x; o.py = o.y; o.pz = o.z; o.pyaw = o.yaw; }
    o.vy = lerp(a.vy || 0, b.vy || 0, t);
    // A vault or climb as the server has it, so the body goes over the cover and not through it.
    const m = a.mv || (t > .5 ? b.mv : 0);
    if (m) { const n = a.mv && b.mv && b.mv[0] === a.mv[0] && b.mv[2] >= a.mv[2] ? b.mv : m; o.mk = m[0]; o.mv = m[1]; o.mp = lerp(m[2], n[2], m === a.mv ? t : 0) / 100; o.mx = m[3] / 100; o.my = m[4] / 100; o.mz = m[5] / 100; o.mdx = m[6] / 100; o.mdz = m[7] / 100; } else o.mk = 0;
    o.slide = b.slide; if (o !== game.me) o.down = b.down;
    // The lean, the sights and the gun's height, as the server has them: the tilt and the gun's motion are for everyone.
    if (o !== game.me) { const off = lerp(a.off || 0, b.off || 0, t); o.lx = -Math.cos(o.yaw) * off; o.lz = Math.sin(o.yaw) * off; o.ads = lerp(a.ads || 0, b.ads || 0, t); o.raise = lerp(a.raise ?? 1, b.raise ?? 1, t);
      const w = o.weapons && o.weapons[o.slot]; if (w) w.reloading = b.reloading ? 1 : 0; }   // a slide and a knockdown, as the server has them
    o.alive = b.alive;
    if (o.alive === false && o.fig?.root) { /* the death animation is the server's 'kill' event */ }
  }
  function localFire(f, I) {
    const w = f.weapons[f.slot], W = w && WEAPONS[w.kind]; if (!W || f.flag || !w.mag || w.reloading > 0) return;
    const t = performance.now() / 1000, want = (W.auto ? I.fire : I.click) && t - fireAt > (W.rate || .2) * .95; if (!want || f.sprinting) return;
    const real = sim.rules.sim; if (real && (f.raise < 1 || f.busy)) return;   // gun down: after a sprint, on a climb
    fireAt = t; const [dx, dy, dz] = sim.dirOf(f), tr = sim.trace(f, dx, dy, dz, W.range);
    const end = tr.best ? tr.best.t : Math.min(tr.wall.t, W.range);
    hooks.emit('shot', f, tr.ox + dx * end, tr.oy + dy * end, tr.oz + dz * end, !tr.best && end < W.range ? 1 : 0);
    hooks.emit('fire', f, w, W, false);
    if (real) { sim.kick(f, w, W); w.lastShot = f.clock; }   // the kick is felt at once; feedInput adds it to the aim
    if (tr.best) { localHits++; localHitAt = t; hooks.emit('hit', tr.best.o, f, { amount: 0, head: tr.best.head, precision: W.precision, weapon: w.kind, kind: '', dir: [dx, dz], killed: false, popped: false }); }
  }
  net.reset = () => { history = []; };
  net.onState = fn => { onState = fn; };
  return net;
}
