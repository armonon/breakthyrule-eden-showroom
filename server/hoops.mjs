// Online pickup at the Orchard Court. The server runs the same game the page runs alone (hoops-sim.js): it owns the
// ball, the score, the timing of every shot and the bots in the empty places. Pages send a stick and buttons, and get
// the court back about thirty times a second. Nothing a page says can move a player, make a shot or change the score.
//
//   const hoops = createHoops({send(connectionId, payload), who(connectionId)});  // who → {name, character} or null
//   hoops.message(connectionId, message);  hoops.leave(connectionId);
import '../hoops-sim.js';
const {create, CAST, STYLES, FORMS, STEP} = globalThis.HoopsSim;
const formOf = v => typeof v === 'string' && Object.hasOwn(FORMS, v) ? v : 'level';
const MAX_ROOMS = 8, SEND_EVERY = 2, IDLE_MS = 75e3, REST_MS = 14e3, KEYS = new Set(['pass', 'steal', 'jump', 'screen', 'cut', ...globalThis.HoopsSim.MOVES]);
const r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;

export function createHoops({send, who = () => null, now = () => Date.now(), timers = true} = {}) {
  const rooms = new Set(), seats = new Map(); // connectionId -> {room, id, heard, keys}
  let timer = null, nextRoom = 1;

  function deal(size) { // a fresh cast of regulars, no two alike
    const cast = [...CAST].sort(() => Math.random() - .5).slice(0, size * 2);
    return cast.map((c, i) => ({id: 's' + i, team: i < size ? 0 : 1, cast: CAST.indexOf(c), name: c.name, rate: c.rate, form: c.form, level: 'regular', human: false}));
  }
  function start(room) {
    room.game = create({size: room.size, seed: (Math.random() * 1e9) | 0, players: room.roster.map(p => ({...p, rate: p.human ? STYLES[p.style].rate : CAST[p.cast].rate}))});
    room.tick = 0; room.over = 0; room.events = []; room.games++;
    tell(room);
  }
  const card = room => ({t: 'hoops', k: 'room', room: room.id, size: room.size, game: room.games, target: room.game.state.target,
    roster: room.roster.map(p => ({id: p.id, team: p.team, name: p.name, human: p.human, cast: p.cast, form: p.form, character: p.character || null}))});
  const inRoom = room => [...seats].filter(([, s]) => s.room === room);
  function tell(room) { const c = card(room); for (const [cid, s] of inRoom(room)) send(cid, {...c, you: s.id}); }

  function join(cid, m) {
    leave(cid);
    const size = m.size === 3 ? 3 : 2, style = Object.hasOwn(STYLES, m.style) ? m.style : 'conductor', me = who(cid) || {};
    let room = [...rooms].filter(r => r.size === size && r.roster.some(p => !p.human)).sort((a, b) => b.roster.filter(p => p.human).length - a.roster.filter(p => p.human).length)[0];
    const fresh = !room;
    if (fresh) {
      if (rooms.size >= MAX_ROOMS) { send(cid, {t: 'hoops', k: 'full'}); return; }
      room = {id: nextRoom++, size, roster: deal(size), games: 0, ticks: 0, acc: 0, at: now()}; rooms.add(room);
    }
    // The side with fewer real people gets the next one.
    const people = t => room.roster.filter(p => p.team === t && p.human).length, team = people(0) <= people(1) ? 0 : 1;
    const seat = room.roster.find(p => p.team === team && !p.human) || room.roster.find(p => !p.human);
    Object.assign(seat, {human: true, wide: true /* the line wobbles: a slightly wider timing window */, plain: m.plain === true, form: formOf(m.form), style, name: String(me.name || 'Guest').slice(0, 24), character: me.character || null});
    seats.set(cid, {room, id: seat.id, heard: now(), keys: 0, keysAt: 0, q: 0, at: 0});
    if (fresh) start(room); else { room.game.seat(seat.id, {human: true, wide: true, plain: seat.plain, form: seat.form, name: seat.name, rate: STYLES[style].rate}); tell(room); }
    run();
  }
  function leave(cid, why = null) {
    const s = seats.get(cid); if (!s) return; seats.delete(cid); if (why) send(cid, {t: 'hoops', k: 'out', why});
    const seat = s.room.roster.find(p => p.id === s.id), c = CAST[seat.cast];
    Object.assign(seat, {human: false, wide: false, plain: false, form: c.form, name: c.name, character: null, style: null});
    if (!inRoom(s.room).length) { rooms.delete(s.room); if (!rooms.size) stop(); return; }
    s.room.game.seat(seat.id, {human: false, form: c.form, name: c.name, rate: c.rate}); tell(s.room);
  }

  function snapshot(room) {
    const g = room.game, b = g.ball, s = g.state;
    const payload = {t: 'hoops', k: 's', g: room.games, n: s.tick,
      s: [s.phase, r2(s.t), s.score[0], s.score[1], s.offense, s.cleared ? 1 : 0, r2(s.clock), s.handler, s.winner, s.flow[0], s.flow[1]],
      b: [r3(b.x), r3(b.y), r3(b.z), r2(b.vx), r2(b.vy), r2(b.vz), b.mode, b.owner, b.pass?.to || null, b.pass?.kind || 0],
      p: g.players.map(p => { const a = p.act; return [r3(p.x), r3(p.y), r3(p.z), r3(p.yaw), r2(p.vx), r2(p.vz), p.hand, r2(p.stam), (p.guard ? 1 : 0) | (p.hold ? p.hold === 'dead' ? 4 : 2 : 0) | (p.post ? 8 : 0) | (p.set ? 16 : 0) | (p.box ? 32 : 0) | (p.lock > .4 ? 64 : 0), r2(p.hands), p.call > 0 ? 1 : 0, p.bot.assign,
        a ? [a.k, r3(a.t), a.d, (a.up ? 1 : 0) | (a.done ? 2 : 0) | (a.hard ? 4 : 0), a.win ? r3(a.win) : 0, a.ideal ? r3(a.ideal) : 0, a.type || 0, a.style || 0, ...(a.k === 'dunk' || a.k === 'oop' ? [[r2(a.slam), r2(a.turn || 0), r2(a.t0 || 0), a.tricks || 0]] : a.dx !== undefined ? [[r2(a.dx), r2(a.dz)]] : [])] : 0, p.paw ? p.paw.map(r2) : 0]; }),
      e: room.events};
    // Everyone's feet (plant, skid, first step: hoops-sim.js `feet`): the view shows the weight, your page predicts from it.
    payload.f = g.players.map(globalThis.HoopsSim.feet);
    if (room.events.some(e => e.e === 'score' || e.e === 'over')) payload.st = g.players.map(p => p.stats);
    room.events = [];
    // To each person, how far their own inputs have got, so their page can run ahead of us by exactly the rest.
    for (const [cid, s] of inRoom(room)) { const p = g.byId(s.id), q = p.gait || [0, 4, 4, 0]; send(cid, {...payload, y: [s.q, room.ticks - s.at, q[0] | q[3] << 1, r2(q[1]), r2(q[2]), r3(Math.max(0, p.plant)), r3(p.kick || 0), g.lobFor(s.id) || 0]}); }
  }
  function advance(room, dt) {
    room.acc = Math.min(.25, room.acc + dt);
    while (room.acc >= STEP) {
      room.acc -= STEP; const g = room.game; g.step(); room.ticks++; if (g.events.length) room.events.push(...g.events.splice(0));
      if (++room.tick % SEND_EVERY === 0) snapshot(room);
      if (g.state.phase === 'over') { room.over ||= now(); if (now() - room.over > REST_MS) { start(room); return; } }
    }
  }
  function step(dt) {
    const t = now();
    for (const [cid, s] of [...seats]) if (t - s.heard > IDLE_MS) leave(cid, 'idle');
    for (const room of [...rooms]) advance(room, dt);
  }
  // Only ticks while somebody is playing.
  let last = 0;
  function run() { if (timer || !timers) return; last = performance.now(); timer = setInterval(() => { const t = performance.now(); step((t - last) / 1000); last = t; }, 1000 / 60); timer.unref?.(); }
  function stop() { clearInterval(timer); timer = null; }

  return {
    message(cid, m) {
      if (m.a === 'join') return join(cid, m);
      const s = seats.get(cid); if (!s) return;
      if (m.a === 'leave') return leave(cid);
      if (m.a === 'in') { // a held stick and held buttons; hoops-sim clamps the numbers
        const f = m.f | 0; s.room.game.input(s.id, {mx: +m.x || 0, mz: +m.z || 0, turbo: f & 1, shoot: f & 2, guard: f & 4}); s.q = m.q | 0; s.at = s.room.ticks; if (m.x || m.z || f) s.heard = now();
      } else if (m.a === 'k' && KEYS.has(m.k)) {
        const t = now(); if (t - s.keysAt > 1000) { s.keysAt = t; s.keys = 0; } if (++s.keys > 14) return; s.heard = t; s.room.game.press(s.id, m.k);
      } else if (m.a === 'again') { s.heard = now(); s.again = s.room.games; if (s.room.over && inRoom(s.room).every(([, q]) => q.again === s.room.games)) start(s.room); }
    },
    leave: cid => leave(cid), step, inspect: () => ({rooms: [...rooms].map(r => ({id: r.id, size: r.size, people: r.roster.filter(p => p.human).length, score: [...r.game.state.score], phase: r.game.state.phase})), running: !!timer}),
    room: cid => seats.get(cid)?.room || null
  };
}
