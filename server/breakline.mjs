// Online BREAKLINE. The server runs the same simulation the page runs alone (breakline/sim.js): it owns movement, hits,
// ammo, pickups, the flag and the score, and bots fill every seat nobody has taken. A page sends its keys and where it is
// looking, tick by tick; it gets the room back twenty times a second, plus what happened (shots, hits, blasts) as events.
// Nothing a page says can move a fighter, change a number or score a point.
//
//   const bl = createBreakline({send(connectionId, payload), who(connectionId)});  // who → {name} or null
//   bl.message(connectionId, message);  bl.leave(connectionId);
//
// visitor(connectionId) (optional) names who is behind a connection, so that one visitor can start at most two of the rooms
// and hold at most twelve seats. When somebody would be turned away because the server is
// full, people whose keys and view have not moved for three minutes give up their seats (and rooms left empty close).
//
// Limits: 6 rooms, 8 people in a room, 48 on the server, 2 KB a message, 80 messages a second a person, 300 unplayed
// inputs queued (five seconds; they are never taken faster than real time), lag compensation at most 200 ms. Every number in every message is checked.
import fs from 'node:fs';
import vm from 'node:vm';
import { createSim, DT, blankInput } from '../breakline/sim.js';
import { mapLayout, MAPS } from '../breakline/maps.js';
import { navGrid } from '../breakline/arena.js';
import { createHooks } from '../breakline/hooks.js';
import { installMovement, makeMover } from '../breakline/sim-move.js';
import { encodeEvent, SHIPPED, packBreach, fighterRow, globals, grenadeRows, cloudRows, ownRow, checkInput, applyInput, TICK_BACK_MAX } from '../breakline/net-wire.js';

const base = new URL('../', import.meta.url);
// A person's own steps (see feed() below): at most `perTick` inputs a tick, never more than real time allows (a step of credit
// every 60th of a second of wall time, `credit` saved up at most), a page that has sent nothing for `lateMs` is waited for, and
// past that its body is stepped with no keys (at most `guesses` of those stand in for inputs still to come). Wall time, not the
// room's ticks: a server held up by a busy machine loses ticks, but never the right to run the inputs that came meanwhile.
// `catchUp`: how much lost time a room makes up after a stall.
export const LIMITS = { rooms: 6, perRoom: 8, people: 48, message: 2048, rate: 80, burst: 120, queue: 300, perTick: 4, credit: 90, lateMs: 1000, catchUp: 1, guesses: 12, idleMs: 25e3, restMs: 12e3, graceMs: 5e3, sendEvery: 3, awayMs: 3 * 60e3, seatsEach: 12, roomsEach: 2 };
const CODE = /^[A-Z0-9]{4}$/, SIZE = 4;
const MOVE_FILES = ['assets/three.min.js', 'movement-state.js', 'expedition-world.js', 'player-motion.js', 'parkour.js', 'player-movement.js', 'expedition-controller.js'];

// The game's own movement, in a vm of its own (the page loads the same files as scripts).
let runtime = null;
export function loadRuntime() {
  if (runtime) return runtime;
  const scope = vm.createContext({ console, performance, structuredClone, setTimeout, clearTimeout, URL, TextEncoder, TextDecoder, atob, AbortController, location: { href: base.href } });
  scope.window = scope;
  for (const file of MOVE_FILES) vm.runInContext(fs.readFileSync(new URL(file, base), 'utf8'), scope, { filename: file });
  installMovement(scope);
  return runtime = { scope, make: L => makeMover(scope, L) };
}

const san = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9 ._-]/g, '').trim().slice(0, 12);
const r2 = v => Math.round(v * 100) / 100;
// A visitor's look: only the creator's appearance settings (numbers and short words), as a flat object. Bounded like
// bodyState() below: at most 80 keys, plain keys, numbers clamped, words short; anything else makes the whole record null
// and that person is drawn as the default look. No name, account or outfit ever rides in it.
export function cleanLook(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out = {}; let n = 0;
  for (const [k, x] of Object.entries(v)) {
    if (++n > 80 || !/^[A-Za-z][A-Za-z0-9]{0,23}$/.test(k)) return null;
    if (typeof x === 'number') { if (!Number.isFinite(x)) return null; out[k] = Math.round(Math.max(-10, Math.min(10, x)) * 1000) / 1000; }
    else if (typeof x === 'string' && /^[#A-Za-z0-9_-]{0,24}$/.test(x)) out[k] = x;
    else return null;
  }
  return n ? out : null;
}

export function createBreakline({ send, who = () => null, visitor = () => null, now = () => Date.now(), timers = true, rt = null } = {}) {
  const rooms = new Map(), seats = new Map();   // seats: connectionId -> person
  let timer = null, last = 0, nextId = 1;
  const runtimeOf = () => rt || loadRuntime();

  function code() { for (let i = 0; i < 50; i++) { let c = ''; for (let k = 0; k < 4; k++) c += 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[(Math.random() * 32) | 0]; if (!rooms.has(c)) return c; } return null; }
  function makeRoom(id, map, open, by = null) {
    const R = runtimeOf(), L = mapLayout(map), nav = navGrid(L.boxes), hooks = createHooks();
    const room = { id, open, by, map: MAPS[map] ? map : 'nuapple', L, nav, hooks, events: [], people: [], ticks: 0, acc: 0, over: 0, empty: 0, matches: 0, at: now(), game: null, sim: null, seed: (Math.random() * 4294967296) >>> 0 };
    const settings = { difficulty: 'normal', recharge: false, flag: true, size: SIZE };
    const sim = createSim({ L, nav, hooks, settings, seed: room.seed, makeController: () => R.make(L) });
    sim.keepHistory(true); sim.game.quietErrors = true;
    for (const name of SHIPPED) hooks.on(name, (...args) => { if (name === 'figure' && (args[0] === 'make' || args[0] === 'remove')) return; room.events.push(encodeEvent(name, args)); });
    room.sim = sim; room.game = sim.game;
    sim.newMatch({ size: SIZE, humans: [], seed: room.seed });
    room.events.length = 0; room.matches = 1;
    rooms.set(id, room);
    return room;
  }
  const humans = room => [...seats.values()].filter(s => s.room === room);
  const roster = room => room.game.fighters.map(f => [f.id, f.team, f.slotIdx, f.name, f.bot ? 1 : 0, humans(room).find(s => s.idx === f.id)?.look || 0]);
  function welcome(room, s) {
    const g = room.game;
    send(s.cid, { t: 'bl', k: 'welcome', room: room.id, you: s.idx, map: room.map, size: SIZE, match: room.matches, roster: roster(room), swapped: g.swapped ? 1 : 0,
      pickups: g.pickups.filter(p => p.ready).map(p => [p.id, p.kind, r2(p.x), r2(p.y), r2(p.z), p.ammo ? p.ammo.mag : -1, p.ammo ? p.ammo.reserve : -1]),
      breach: packBreach(room.L.breach?.log || []) });
    s.rows = []; s.needCs = true; s.why = 'join';
    // A new match: the page numbers its inputs from 0 again (net.js welcome), so the count here starts again too (before, the
    // old count stayed and a rematch ignored every input until the new numbers passed the old ones).
    if (s.match !== room.matches) { s.match = room.matches; s.expect = undefined; s.queue.length = 0; s.reps.clear(); s.guess = 0; s.ack = -1; s.in0 = { q: 0, t: now() }; }   // the page counts from 0 once it has this, never sooner
  }

  function join(cid, m) {
    leave(cid);
    const t = now();
    if (seats.size >= LIMITS.people) clearAway(t);
    if (seats.size >= LIMITS.people) { send(cid, { t: 'bl', k: 'full', why: 'The server is full.' }); return; }
    const prior = recent.get(cid); if (prior && t - prior < 1500) { send(cid, { t: 'bl', k: 'full', why: 'Slow down.' }); return; } recent.set(cid, t); if (recent.size > 2000) recent.delete(recent.keys().next().value);
    const from = visitor(cid);
    if (from && [...seats.values()].filter(s => s.from === from).length >= LIMITS.seatsEach) { send(cid, { t: 'bl', k: 'full', why: 'Too many players from here.' }); return; }
    let room = null, wanted = typeof m.code === 'string' ? m.code.toUpperCase() : '';
    if (wanted) {
      if (!CODE.test(wanted)) { send(cid, { t: 'bl', k: 'full', why: 'A room code is four letters or numbers.' }); return; }
      room = rooms.get(wanted);
    } else room = [...rooms.values()].filter(r => r.open && humans(r).length < LIMITS.perRoom).sort((a, b) => humans(b).length - humans(a).length)[0];
    if (!room) {
      if (rooms.size >= LIMITS.rooms) clearAway(t);
      if (rooms.size >= LIMITS.rooms) { send(cid, { t: 'bl', k: 'full', why: 'All rooms are busy.' }); return; }
      if (from && [...rooms.values()].filter(r => r.by === from).length >= LIMITS.roomsEach) { send(cid, { t: 'bl', k: 'full', why: 'You already have two rooms open.' }); return; }
      const c = wanted || code(); if (!c) { send(cid, { t: 'bl', k: 'full', why: 'All rooms are busy.' }); return; }
      room = makeRoom(c, typeof m.map === 'string' && MAPS[m.map] && !MAPS[m.map].solo ? m.map : 'nuapple', !wanted, from);
    }
    const mine = humans(room);
    if (mine.length >= LIMITS.perRoom) { send(cid, { t: 'bl', k: 'full', why: 'That room is full.' }); return; }
    // The side with fewer people gets the next one; the seat is a bot's.
    const count = tm => mine.filter(s => room.game.fighters[s.idx].team === tm).length, team = count(0) <= count(1) ? 0 : 1;
    const seat = room.game.fighters.find(f => f.team === team && f.bot) || room.game.fighters.find(f => f.bot);
    if (!seat) { send(cid, { t: 'bl', k: 'full', why: 'That room is full.' }); return; }
    const name = san(who(cid)?.name) || 'GUEST ' + seat.id;
    const s = { cid, from, moved: t, last: '', room, idx: seat.id, name, look: cleanLook(m.look), botName: seat.name, queue: [], expect: undefined, ack: 0, credit: 0, creditAt: t, inAt: t, guess: 0, fed: false, pending: -1, reps: new Map(), heard: t, tokens: LIMITS.burst, tokensAt: t, strikes: 0, rows: [], needCs: true, vt: 0, checkSeq: -1 };
    seats.set(cid, s);
    room.sim.seat(seat, { name });
    room.empty = 0;
    welcome(room, s);
    for (const o of mine) welcome(room, o);   // everyone hears about the new name
    run();
  }
  function clearAway(t) {
    for (const s of [...seats.values()]) if (t - s.moved > LIMITS.awayMs) leave(s.cid, 'You were away, and somebody else wanted to play.');
    for (const room of [...rooms.values()]) if (!humans(room).length) rooms.delete(room.id);
  }
  function leave(cid, why = null) {
    const s = seats.get(cid); if (!s) return; seats.delete(cid);
    if (why) send(cid, { t: 'bl', k: 'out', why });
    const room = s.room, f = room.game.fighters[s.idx];
    if (f) { f.feed = null; room.sim.seat(f, null); f.name = s.botName; }
    for (const o of humans(room)) welcome(room, o);
    if (!humans(room).length) room.empty = now();
  }

  // Tokens: 80 a second, a burst of 120. A person who keeps going past it is dropped.
  function allow(s, t) {
    s.tokens = Math.min(LIMITS.burst, s.tokens + (t - s.tokensAt) / 1000 * LIMITS.rate); s.tokensAt = t;
    if (s.tokens < 1) { if (++s.strikes > 200) leave(s.cid, 'Too many messages.'); return false; }
    s.tokens--; return true;
  }
  function takeInputs(s, m, t) {
    const list = m.i, q0 = m.q;
    if (!Array.isArray(list) || list.length < 1 || list.length > 6 || !Number.isInteger(q0) || q0 < 0 || q0 > 2 ** 31) return strike(s);
    const rows = [];
    for (const a of list) { const c = checkInput(a); if (!c) return strike(s); rows.push(c); }
    const doing = JSON.stringify(rows.at(-1)); if (doing !== s.last) { s.last = doing; s.moved = t; }
    if (s.expect === undefined) s.expect = q0;
    for (let k = 0; k < rows.length; k++) {
      const seq = q0 + k; if (seq < s.expect) continue;
      if (s.in0 && seq - s.in0.q > (t - s.in0.t) / (1000 * DT) + 60) { s.needCs = true; s.why = 'ahead'; break; }   // ahead of real time: never run
      s.expect = seq + 1; s.queue.push({ seq, a: rows[k] });
      while (s.queue.length > LIMITS.queue) { s.queue.shift(); s.needCs = true; s.why = 'drop'; }   // dropped: the server's run no longer follows the page's, so it says where it is
    }
    // Where the page thinks it stands after its last input (a check on its own prediction, never a position we take).
    // `k`: the last correction the page had taken when it sent this. Only a position worked out after the latest one is held
    // against the server's: those sent before it were on the old course, and a correction for each would repeat it for a
    // whole round trip (on a slow link, one every tick).
    const k = Number.isInteger(m.k) ? m.k : 0;
    if (k === (s.fix | 0) && Array.isArray(m.r) && m.r.length === 3 && m.r.every(Number.isInteger) && m.r.every(v => Math.abs(v) < 1e5)) { s.reps.set(q0 + rows.length - 1, m.r); if (s.reps.size > 80) s.reps.delete(s.reps.keys().next().value); }
    if (Number.isInteger(m.v) && m.v >= 0) s.vt = m.v;
    s.heard = t; s.inAt = t;
  }
  function fresh(s, m, t) {
    if (!Number.isInteger(m.q) || !Array.isArray(m.i) || m.i.length < 1 || m.i.length > 6) return false;
    const end = m.q + m.i.length; if (s.expect !== undefined && end <= s.expect) return false;
    if (!s.in0) s.in0 = { q: 0, t };
    return end - s.in0.q <= (t - s.in0.t) / (1000 * DT) + 60;
  }
  const strike = s => { if (++s.strikes > 30) leave(s.cid, 'Bad messages.'); };

  // A person's next step (sim.js humanTurn calls this before each one, `k` steps into this tick): their next input goes into
  // the fighter and true is returned, or false when there is none to take. One input is one step, as on the page, so what the
  // server runs is what the page ran however unevenly the inputs come: a page that stalls is waited for (nothing guessed in
  // the gap), and its bunch is then run in order (nothing folded away). Real time still rules: a step costs a 60th of a second of credit.
  function feed(s, f, k) {
    s.fed = true;
    if (k >= LIMITS.perTick) return false;
    // Inputs a guessed step already stood for are passed over (acknowledged, so the page replays from the right place).
    while (s.guess > 0 && s.queue.length) { s.ack = s.queue.shift().seq; s.guess--; }
    if (s.credit < 1) return false;
    const item = s.queue.shift();
    if (item) { applyInput(f.in, item.a); s.ack = item.seq; s.pending = item.seq; s.credit--; return true; }
    if (k > 0 || stalled || now() - s.inAt < LIMITS.lateMs) return false;
    // Quiet for half a second: the body carries on with no keys held (it lands and stops) rather than hang where it was.
    const I = f.in; I.held = 0; I.edges = 0; I.fire = I.click = I.melee = I.frag = I.smoke = I.thrust = I.reload = I.interact = false; I.swap = -1;
    if (s.guess < LIMITS.guesses) s.guess++;
    s.credit--; s.needCs = true; s.why = 'quiet'; s.pending = -1; return true;
  }

  // One tick of a room: each person's steps take their inputs as the simulation runs them (feed), then their prediction is checked.
  function advanceTick(room) {
    const g = room.game;
    for (const s of humans(room)) {
      const f = g.fighters[s.idx]; s.fed = false; s.pending = -1;
      const t = now(); s.credit = Math.min(Math.max(LIMITS.credit, s.queue.length), s.credit + (t - s.creditAt) / (1000 * DT) + 1e-6);   // what waits in the queue may always be run (it came within real time)
      s.creditAt = t;
      if (!f || f.bot) continue;
      if (s.feedFor !== f) { s.feedFor = f; s.feeder = k => feed(s, f, k); }
      f.feed = s.feeder;
      f.rewind = Math.max(0, Math.min(TICK_BACK_MAX, room.ticks - (s.vt | 0))) * (s.vt ? 1 : 0);
      if (!f.alive) { const I = f.in; I.melee = I.frag = I.smoke = I.thrust = I.reload = I.interact = I.click = false; I.swap = -1; I.edges = 0; }
    }
    room.sim.tick(); room.ticks++;
    for (const s of humans(room)) {
      const f = g.fighters[s.idx]; if (!f || f.bot) continue;
      // Not stepped this tick, or dead, or flying from the bay (the page runs no movement of its own then either): what was sent
      // meanwhile moves nobody. Taking only one of those a tick left a backlog after every death on a server that had lost
      // ticks, and the page, ten seconds ahead of what was acknowledged, could no longer replay.
      if (!s.fed || !f.alive || f.launch) { while (s.queue.length) s.ack = s.queue.shift().seq; s.credit = Math.min(s.credit, 1); s.guess = 0; }
      if (s.pending >= 0) {
        const r = s.reps.get(s.pending); for (const q of s.reps.keys()) if (q <= s.pending) s.reps.delete(q);
        if (r && f.alive && !f.launch && g.phase !== 'over') {
          // Small drift is only fixed every 0.4 s (the state is the big part of a snapshot); a real miss is fixed at once.
          const e = Math.hypot(f.x - r[0] / 100, f.y - r[1] / 100, f.z - r[2] / 100), t = now(); s.checks = (s.checks | 0) + 1;
          if (e > .25 || (e > .06 && t - (s.csAt || 0) > 400)) { s.needCs = true; s.why = e > .25 ? 'miss' : 'drift'; }
        }
      }
      if (f.ctlReset) { s.needCs = true; s.why = 'reset'; f.ctlReset = false; }
    }
    if (g.phase === 'over') { room.over ||= now(); if (now() - room.over > LIMITS.restMs) restart(room); } else room.over = 0;
  }
  function restart(room) {
    const seatsHere = humans(room);
    room.seed = (Math.random() * 4294967296) >>> 0; room.matches++;
    room.sim.newMatch({ size: SIZE, humans: seatsHere.map(s => s.idx), seed: room.seed });
    for (const s of seatsHere) room.game.fighters[s.idx].name = s.name;
    room.events.length = 0; room.over = 0;
    for (const s of seatsHere) welcome(room, s);
  }

  function snapshot(room) {
    const g = room.game, rows = g.fighters.map(f => JSON.stringify(fighterRow(f)));
    const head = `"t":"bl","k":"s","n":${room.ticks},"g":${JSON.stringify(globals(g))},"gr":${JSON.stringify(grenadeRows(g))},"cl":${JSON.stringify(cloudRows(g))},"ev":${JSON.stringify(room.events)}`;
    room.events.length = 0;
    for (const s of humans(room)) {
      const f = g.fighters[s.idx]; if (!f || f.bot || !f.ctl) continue;
      const parts = rows.map((r, i) => s.rows[i] === r ? '0' : (s.rows[i] = r));
      const you = { a: s.ack, o: ownRow(f) }; if (s.needCs) { you.c = f.ctl.captureState(); you.w = s.why || ''; you.k = s.fix = ((s.fix | 0) + 1) % 1e6; s.reps.clear(); s.needCs = false; s.why = ''; s.csAt = now(); }
      send(s.cid, `{${head},"f":[${parts.join(',')}],"y":${JSON.stringify(you)}}`);
    }
  }

  // `stalled`: this step comes after the server itself was held up. The messages that came meanwhile are still waiting to be
  // read (Node runs a late timer before it reads the sockets), so no page counts as silent until they have been.
  let stalled = false;
  function step(dt) {
    const t = now(); stalled = dt > .1;
    for (const s of [...seats.values()]) if (t - s.heard > LIMITS.idleMs) leave(s.cid, 'You went quiet.');
    for (const room of [...rooms.values()]) {
      if (!humans(room).length) { if (t - (room.empty || (room.empty = t)) > LIMITS.graceMs) rooms.delete(room.id); continue; }
      room.acc = Math.min(LIMITS.catchUp, room.acc + dt);
      while (room.acc >= DT) { room.acc -= DT; advanceTick(room); if (room.ticks % LIMITS.sendEvery === 0) snapshot(room); }
    }
    if (!rooms.size) stop();
  }
  function run() { if (timer || !timers) return; last = performance.now(); timer = setInterval(() => { const t = performance.now(); step((t - last) / 1000); last = t; }, 1000 / 60); timer.unref?.(); }
  function stop() { clearInterval(timer); timer = null; }
  const recent = new Map();

  return {
    message(cid, m) {
      if (!m || typeof m !== 'object' || Array.isArray(m) || typeof m.a !== 'string') return;
      const t = now();
      if (m.a === 'join') { try { join(cid, m); } catch (e) { console.error('[breakline] join', e); leave(cid); send(cid, { t: 'bl', k: 'full', why: 'The room could not start.' }); } return; }
      const s = seats.get(cid); if (!s) return;
      // New inputs, in order and not ahead of real time (a second's grace), are always taken: a busy machine (this one or the
      // page's) delivers them in bunches, and turning any away would part the server's run from the page's. Everything else
      // (pings, repeats, a flood) spends tokens.
      if (!(m.a === 'in' && fresh(s, m, t)) && !allow(s, t)) return;
      if (m.a === 'in') takeInputs(s, m, t);
      else if (m.a === 'ping') { s.heard = t; send(cid, { t: 'bl', k: 'pong', c: Number.isFinite(m.c) ? m.c : 0 }); }
      else if (m.a === 'leave') leave(cid);
    },
    leave: cid => leave(cid), step, run,
    inspect: () => ({ rooms: [...rooms.values()].map(r => ({ id: r.id, map: r.map, ticks: r.ticks, people: humans(r).length, phase: r.game.phase, score: [...r.game.score], round: r.game.round, matches: r.matches })), people: seats.size, running: !!timer }),
    room: cid => seats.get(cid)?.room || null, seat: cid => seats.get(cid) || null, close() { stop(); rooms.clear(); seats.clear(); },
  };
}
