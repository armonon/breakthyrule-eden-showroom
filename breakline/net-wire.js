// BREAKLINE online: how a room is written down for the wire. Used by server/breakline.mjs and by breakline/net.js, so
// the two cannot disagree. Everything is small integers in arrays: a snapshot of a full room is about 700 bytes.
//   input   [held, buttons, yaw*1000, pitch*1000]  buttons: 1 fire, 2 aim, 4 melee, 8 frag, 16 smoke, 32 thrust, 64 reload,
//           128 interact, 256 click, 512 assist, bits 10-11 swap+1, bits 12-13 jump and crouch edges
//   fighter [x*100, y*100, z*100, yaw*1000, pitch*1000, vx*10, vz*10, flags, shield*10, health*10, slot, kind0, kind1, frags,
//           smokes, kills, deaths, damage, caps, vy*10, 0 or [vault/climb kind, style, progress*100, top x y z *100, way x z *100]]   flags: 1 alive, 2 crouch, 4 flag, 8 launching, 16 sprinting, 32 air, 64 scoped
import { WEAPONS } from './rules.js?v=f699b737e2e9';

export const KINDS = Object.keys(WEAPONS);
export const PHASES = ['menu', 'intro', 'live', 'end', 'over'];
export const MAX_YAW = 6400, MAX_PITCH = 1350, TICK_BACK_MAX = 18;   // lag compensation: 300 ms (the time the page draws others behind is part of it)
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, q = (v, k) => Math.round(v * k);

// ---------------------------------------------------------------- input
export function packInput(I) {
  let b = (I.fire ? 1 : 0) | (I.aim ? 2 : 0) | (I.melee ? 4 : 0) | (I.frag ? 8 : 0) | (I.smoke ? 16 : 0) | (I.thrust ? 32 : 0) | (I.reload ? 64 : 0) | (I.interact ? 128 : 0) | (I.click ? 256 : 0) | (I.assist ? 512 : 0) | (I.rocket ? 16384 : 0);
  b |= ((I.swap >= 0 && I.swap <= 1 ? I.swap + 1 : 0) << 10) | ((I.edges & 3) << 12);
  return [I.held | 0, b, q(I.yaw, 1000), q(I.pitch, 1000)];
}
// Returns null for anything that is not a legal input.
export function checkInput(a) {
  if (!Array.isArray(a) || a.length !== 4) return null;
  const [h, b, y, p] = a;
  if (!Number.isInteger(h) || h < 0 || h > 1023 || !Number.isInteger(b) || b < 0 || b > 32767 || !Number.isInteger(y) || Math.abs(y) > MAX_YAW || !Number.isInteger(p) || Math.abs(p) > MAX_PITCH) return null;
  return a;
}
export function applyInput(I, a) {
  const [h, b, y, p] = a;
  I.held = h; I.yaw = y / 1000; I.pitch = p / 1000; I.fire = !!(b & 1); I.aim = !!(b & 2); I.assist = !!(b & 512);
  if (b & 4) I.melee = true; if (b & 8) I.frag = true; if (b & 16) I.smoke = true; if (b & 32) I.thrust = true; if (b & 64) I.reload = true; if (b & 128) I.interact = true; if (b & 256) I.click = true; if (b & 16384) I.rocket = true;
  const sw = (b >> 10) & 3; if (sw) I.swap = sw - 1;
  I.edges |= (b >> 12) & 3;
}

// ---------------------------------------------------------------- the state of the fighters
export function fighterRow(f) {
  const w0 = f.weapons[0], w1 = f.weapons[1];
  return [q(f.x, 100), q(f.y, 100), q(f.z, 100), q(f.yaw, 1000), q(f.pitch, 1000), q(f.vx || 0, 10), q(f.vz || 0, 10),
    (f.alive ? 1 : 0) | (f.crouch > .5 ? 2 : 0) | (f.flag ? 4 : 0) | (f.launch ? 8 : 0) | (f.sprinting ? 16 : 0) | (f.air ? 32 : 0) | (f.scoped ? 64 : 0) | (f.slide ? 128 : 0) | (f.down > 0 ? 256 : 0) | (f.weapons[f.slot]?.reloading > 0 ? 512 : 0),
    q(f.shield, 10), q(f.health, 10), f.slot, w0 ? KINDS.indexOf(w0.kind) : -1, w1 ? KINDS.indexOf(w1.kind) : -1, f.frags, f.smokes | 0, f.kills, f.deaths, Math.round(f.damage), f.caps, q(f.vy || 0, 10),
    f.mk ? [f.mk, f.mv | 0, q(f.mp || 0, 100), q(f.mx || 0, 100), q(f.my || 0, 100), q(f.mz || 0, 100), q(f.mdx || 0, 100), q(f.mdz || 0, 100)] : 0,
    q(-((f.lx || 0) * Math.cos(f.yaw) - (f.lz || 0) * Math.sin(f.yaw)), 100), q(f.ads ?? (f.scoped ? 1 : 0), 10), q(f.raise ?? 1, 10)];   // the lean (metres to the right), sights up, gun up   // a vault or climb under way: kind, style, progress, the top, the way
}
// What the page keeps of a row between snapshots (so it can draw in between).
export function readRow(r) {
  const fl = r[7];
  return { x: r[0] / 100, y: r[1] / 100, z: r[2] / 100, yaw: r[3] / 1000, pitch: r[4] / 1000, vx: r[5] / 10, vz: r[6] / 10, alive: !!(fl & 1), crouch: fl & 2 ? 1 : 0, flag: !!(fl & 4), launching: !!(fl & 8), sprinting: !!(fl & 16), air: !!(fl & 32), scoped: !!(fl & 64), slide: fl & 128 ? 1 : 0, down: fl & 256 ? 1 : 0, reloading: fl & 512 ? 1 : 0,
    shield: r[8] / 10, health: r[9] / 10, slot: r[10], k0: r[11], k1: r[12], frags: r[13], smokes: r[14], kills: r[15], deaths: r[16], damage: r[17], caps: r[18], vy: (r[19] || 0) / 10, mv: r[20] || 0, off: (r[21] || 0) / 100, ads: (r[22] || 0) / 10, raise: (r[23] ?? 10) / 10 };
}
export const globals = g => [PHASES.indexOf(g.phase), g.round, r1(g.timer), r1(g.phaseT), g.score[0], g.score[1], g.flag.live ? 1 : 0, g.flag.carrier ? g.flag.carrier.id : -1, q(g.flag.x, 100), q(g.flag.y, 100), q(g.flag.z, 100), g.overtime ? 1 : 0, g.swapped ? 1 : 0, q(g.timeIn, 60) ];
export const grenadeRows = g => g.grenades.map(n => [n.id, q(n.m.position.x, 100), q(n.m.position.y, 100), q(n.m.position.z, 100), n.rocket ? 2 : n.smoke ? 1 : 0, q(n.t, 100), n.f.team]);
export const cloudRows = g => { const out = []; g.clouds.forEach((c, i) => { if (c.on) out.push([i, q(c.x, 100), q(c.y, 100), q(c.z, 100), q(c.age, 100), q(c.life, 10), q(c.r, 10), q(c.grow, 100)]); }); return out; };
// A person's own numbers: weapons, cooldowns.
export function ownRow(f) {
  return [f.weapons.map(w => [KINDS.indexOf(w.kind), w.mag, w.reserve, w.reloading > 0 ? 1 : 0]), q(f.k.thrust.cool, 100), f.k.pound ? 1 : 0];
}

// ---------------------------------------------------------------- events
// [encode(args) -> array, decode(array, game) -> args]. A fighter is its id; -1 is nobody.
const F = (g, i) => i >= 0 ? g.fighters[i] : null, id = f => f ? f.id : -1;
const dirOf = i => i.dir ? [r2(i.dir[0]), r2(i.dir[1])] : null;
const info = (a, i, g) => ({ head: !!a[i], weapon: a[i + 1] || '', kind: a[i + 2] || '', dir: a[i + 3] });
export const EVENTS = {
  fire: [(f, w, W, l) => [f.id, w.kind, l ? 1 : 0], (a, g) => { const f = g.fighters[a[0]]; return [f, f.weapons.find(w => w.kind === a[1]) || f.weapons[f.slot], WEAPONS[a[1]], !!a[2]]; }],
  shot: [(f, x, y, z, wall) => [f.id, r2(x), r2(y), r2(z), wall ? 1 : 0], (a, g) => [g.fighters[a[0]], a[1], a[2], a[3], a[4]]],
  hit: [(o, by, i) => [o.id, id(by), r1(i.amount), i.head ? 1 : 0, i.precision ? 1 : 0, i.weapon || '', i.kind || '', dirOf(i), i.killed ? 1 : 0, i.popped ? 1 : 0],
    (a, g) => [g.fighters[a[0]], F(g, a[1]), { amount: a[2], head: !!a[3], precision: !!a[4], weapon: a[5], kind: a[6], dir: a[7], killed: !!a[8], popped: !!a[9] }]],
  died: [(o, by, i) => [o.id, id(by), i.head ? 1 : 0, i.weapon || '', i.kind || '', dirOf(i)], (a, g) => [g.fighters[a[0]], F(g, a[1]), { head: !!a[2], weapon: a[3], kind: a[4], dir: a[5] }]],
  figure: [(kind, f, a, b) => kind === 'hit' ? [kind, f.id, a ? 1 : 0, dirOf(b), b.head ? 1 : 0, r1(b.amount), b.killed ? 1 : 0] : kind === 'kill' ? [kind, f.id, a, id(b.by), dirOf(b), b.head ? 1 : 0, b.weapon || '', b.kind || ''] : kind === 'blast' ? [kind, f.id, r2(a), dirOf(b), r2(b.down || 0)] : [kind, f.id],
    (a, g) => { const f = g.fighters[a[1]]; if (a[0] === 'hit') return ['hit', f, !!a[2], { dir: a[3], head: !!a[4], amount: a[5], killed: !!a[6] }]; if (a[0] === 'kill') return ['kill', f, a[2], { by: F(g, a[3]), dir: a[4], head: !!a[5], weapon: a[6], kind: a[7] }]; if (a[0] === 'blast') return ['blast', f, a[2], { dir: a[3] || [0, 1], down: a[4] || 0 }]; return [a[0], f]; }],
  hurt: [(o, by, hs, pop) => [o.id, id(by), hs ? 1 : 0, pop ? 1 : 0], (a, g) => [g.fighters[a[0]], F(g, a[1]), !!a[2], !!a[3]]],
  medal: [(f, key) => [f.id, key], (a, g) => [g.fighters[a[0]], a[1]]],
  feed: [(by, o, how, head) => [id(by), o.id, how || '', head ? 1 : 0], (a, g) => [F(g, a[0]), g.fighters[a[1]], a[2], !!a[3]]],
  announce: [(text, who) => [text, id(who)], (a, g) => [a[0], F(g, a[1])]],
  count: [n => [n], a => [a[0]]], go: [() => [], () => []], overtime: [() => [], () => []], launch: [f => [f.id], (a, g) => [g.fighters[a[0]]]], recharge: [f => [f.id], (a, g) => [g.fighters[a[0]]]],
  flag: [(kind, f) => [kind, id(f)], (a, g) => [a[0], F(g, a[1])]],
  reload: [(f, w) => [f.id, w.kind], (a, g) => [g.fighters[a[0]], { kind: a[1] }]],
  nade: [(f, kind) => [f.id, kind], (a, g) => [g.fighters[a[0]], a[1]]],
  bounce: [(x, y, z) => [r2(x), r2(y), r2(z)], a => a],
  melee: [(f, b) => [f.id, id(b)], (a, g) => [g.fighters[a[0]], F(g, a[1])]],
  kit: [(f, kind, x, y, z) => [f.id, kind, r2(x), r2(y), r2(z)], (a, g) => [g.fighters[a[0]], a[1], a[2], a[3], a[4]]],
  explode: [(x, y, z, i) => [r2(x), r2(y), r2(z), id(i.by), i.radius, i.kind], (a, g) => [a[0], a[1], a[2], { by: F(g, a[3]), radius: a[4], kind: a[5] }]],
  // What a blast cut out of a map of boxes (breach.js), flat: per box whole, tag, material, kind, the hole's six numbers, the box's six before.
  breach: [(list, x, y, z, kind) => [r2(x), r2(y), r2(z), kind || '', packBreach(list)], a => [unpackBreach(a[4]), a[0], a[1], a[2], a[3]]],
  smoke: [(x, y, z, by, cloud) => [r2(x), r2(y), r2(z), id(by), cloud], (a, g) => { g.lastCloud = a[4]; return [a[0], a[1], a[2], F(g, a[3])]; }],
  pickupAdd: [p => [p.id, p.kind, r2(p.x), r2(p.y), r2(p.z), p.ammo ? p.ammo.mag : -1, p.ammo ? p.ammo.reserve : -1, p.att | 0], a => [{ id: a[0], kind: a[1], x: a[2], y: a[3], z: a[4], ready: true, ammo: a[5] >= 0 ? { mag: a[5], reserve: a[6], att: a[7] | 0 } : null, dropped: a[5] >= 0, att: a[7] | 0 }]],
  pickupGone: [p => [p.id], (a, g) => [g.pickups.find(p => p.id === a[0]) || { id: a[0] }]],
  pickups: [() => [], () => []],
  pickup: [(f, p) => [f.id, p.id], (a, g) => [g.fighters[a[0]], g.pickups.find(p => p.id === a[1]) || { kind: 'frag', x: 0, y: 0, z: 0 }]],
  round: [n => [n], a => [a[0]]], beforeRound: [n => [n], a => [a[0]]], roundEnd: [(w, why) => [w, why], a => [a[0], a[1]]], matchEnd: [() => [], () => []],
  snd: [(key, x, y, z, gain, pitch) => [key, r2(x || 0), r2(y || 0), r2(z || 0), gain, pitch], a => a],
};
export function packBreach(list) { return list.map(e => [e.whole ? 1 : 0, e.tag, e.mat, e.kind, ...e.hole.map(r2), ...e.box.map(v => Math.round(v * 1000) / 1000)]); }
export function unpackBreach(rows) { return rows.map(e => ({ whole: !!e[0], tag: e[1], mat: e[2], kind: e[3], hole: e.slice(4, 10), box: e.slice(10, 16) })); }
export const SHIPPED = Object.keys(EVENTS);
export const encodeEvent = (name, args) => [name, ...EVENTS[name][0](...args)];
// After a decode, `pickupAdd` args are plain data: the page adds the object to game.pickups itself.
export const decodeEvent = (e, g) => { const spec = EVENTS[e[0]]; return spec ? [e[0], spec[1](e.slice(1), g)] : null; };
