// BREAKLINE rules: weapons, damage and the round. Original names and numbers, in the spirit of round-based arena
// elimination: one life a round, shields that do not come back, precision weapons that finish on the head.
// kick: what each shot adds to the aim as [up, left] in radians, in order; after the last, the final `loop` repeat.
// tier: 'side' (sidearm slot), 'main' (starting gun), 'pad' and 'power' (found on the pads); grip 'pistol' is held in
// one hand's grip by fighters. pitch: the shot sound played higher or lower; pump/pumpAt: the action's sound after a shot.

export const WEAPONS = {
  warden: { name: 'WARDEN', role: 'SIDEARM', tier: 'side', grip: 'pistol', mag: 8, reserve: 32, rate: .24, auto: false, dmg: 14, precision: true, zoom: 1.5, spread: .0035, adsSpread: .0015, bloom: .006, range: 70, falloff: 40, reload: 1.35, sound: 'pistol-shot', recoil: .018, reticle: 'dot', botRange: 16, loop: 2, kick: [[.0055, 0], [.0062, .0016], [.0066, -.0019], [.0069, .001]] },
  stinger: { name: 'STINGER', role: 'AUTO CARBINE', tier: 'main', mag: 40, reserve: 120, rate: .07, auto: true, dmg: 5.2, precision: false, zoom: 1.35, spread: .026, adsSpread: .016, bloom: .002, range: 35, falloff: 12, reload: 1.75, sound: 'smg-shot', recoil: .006, reticle: 'ring', botRange: 8, loop: 10, kick: [[.0024, 0], [.0028, 0], [.003, .0002], [.003, .0004], [.0029, .0006], [.0028, .0008], [.0027, .0006], [.0026, .0002], [.0019, -.0008], [.0018, -.0012], [.0017, -.0012], [.0017, -.001], [.0017, -.0006], [.0018, .0004], [.0018, .001], [.0019, .0012], [.0018, .001], [.0018, .0004]] },
  lancer: { name: 'LANCER', role: 'BURST RIFLE', tier: 'pad', mag: 36, reserve: 72, rate: .44, auto: true, burst: 3, burstGap: .065, dmg: 8.2, precision: true, thermal: true, zoom: 1.6, spread: .003, adsSpread: .0016, bloom: .002, range: 80, falloff: 50, reload: 2.0, sound: 'rifle-shot', recoil: .01, reticle: 'cross', botRange: 20, loop: 6, kick: [[.0029, 0], [.0036, .0007], [.0041, -.0005], [.0029, 0], [.0036, -.0007], [.0041, .0005]] },
  breach: { name: 'BREACH', role: 'SHOTGUN', tier: 'power', mag: 6, reserve: 6, rate: .95, auto: false, pellets: 12, dmg: 11, precision: false, zoom: 1.15, spread: .085, adsSpread: .075, bloom: 0, range: 14, falloff: 5, reload: .55, perShell: true, sound: 'pump-shot', pump: 'pump-rack', recoil: .07, reticle: 'wide', botRange: 4, power: true, loop: 2, kick: [[.025, .004], [.025, -.004]] },
  halflight: { name: 'HALFLIGHT', role: 'LONG RIFLE', tier: 'power', mag: 4, reserve: 8, rate: 1.0, auto: false, dmg: 80, precision: true, thermal: true, zoom: 5, spread: .06, adsSpread: 0, bloom: 0, range: 200, falloff: 200, reload: 2.6, sound: 'sniper-shot', recoil: .08, reticle: 'sniper', botRange: 28, power: true, loop: 2, kick: [[.029, .003], [.029, -.003]] },
  // The second wave (docs/breakline/2-guns.md): two more sidearms and two more starting guns, which the round loadout
  // turns through, and three more for the pads. Keys are appended, never reordered: the wire sends a weapon's index.
  hornet: { name: 'HORNET', role: 'MACHINE PISTOL', tier: 'main', mag: 30, reserve: 120, rate: .052, auto: true, dmg: 4.8, precision: false, zoom: 1.25, spread: .03, adsSpread: .021, bloom: .002, range: 30, falloff: 10, reload: 1.5, sound: 'smg-shot', pitch: 1.2, recoil: .005, reticle: 'ring', botRange: 8, loop: 8, kick: [[.0017, .0003], [.002, -.0005], [.0021, .0007], [.002, -.0008], [.002, .0008], [.0019, -.0009], [.0019, .0009], [.0018, -.0009], [.0017, .0009], [.0017, -.0009], [.0017, .0008], [.0017, -.0008]] },
  vesper: { name: 'VESPER', role: 'COMPACT SMG', tier: 'main', mag: 30, reserve: 120, rate: .085, auto: true, dmg: 5.8, precision: false, zoom: 1.45, spread: .017, adsSpread: .0075, bloom: .0016, range: 45, falloff: 18, reload: 1.9, sound: 'pistol-shot', pitch: 1.12, recoil: .006, reticle: 'ring', botRange: 13, loop: 6, kick: [[.0021, 0], [.0022, .0002], [.0022, .0005], [.0021, .0006], [.002, .0004], [.0019, .0002], [.0017, -.0003], [.0017, -.0006], [.0017, -.0005], [.0017, .0002], [.0017, .0006], [.0017, .0003]] },
  quill: { name: 'QUILL', role: 'TARGET PISTOL', case: 'pistol', tier: 'side', grip: 'pistol', mag: 7, reserve: 28, rate: .3, auto: false, dmg: 20, precision: true, zoom: 1.7, spread: .0028, adsSpread: .0009, bloom: .007, range: 85, falloff: 48, reload: 1.55, sound: 'pistol-shot', pitch: .86, recoil: .024, reticle: 'dot', botRange: 19, loop: 2, kick: [[.0072, 0], [.0078, .0014], [.0081, -.0016], [.0083, .0011]] },
  maul: { name: 'MAUL', role: 'HEAVY REVOLVER', case: 'none', tier: 'side', grip: 'pistol', mag: 6, reserve: 24, rate: .55, auto: false, dmg: 30, precision: true, zoom: 1.5, spread: .009, adsSpread: .0024, bloom: .012, range: 60, falloff: 24, reload: 2.4, sound: 'vice-revolver', recoil: .05, reticle: 'dot', botRange: 13, loop: 2, kick: [[.021, .003], [.023, -.004], [.022, .004], [.023, -.003]] },
  sentry: { name: 'SENTRY', role: 'MARKSMAN RIFLE', tier: 'pad', mag: 10, reserve: 30, rate: .28, auto: false, dmg: 20, precision: true, zoom: 2.4, spread: .008, adsSpread: .0012, bloom: .006, range: 120, falloff: 60, reload: 2.2, sound: 'rifle-shot', pitch: .84, recoil: .03, reticle: 'cross', botRange: 24, loop: 4, kick: [[.0095, .0012], [.0104, -.0016], [.011, .0018], [.0114, -.0012], [.0112, .0014], [.0114, -.0016]] },
  drifter: { name: 'DRIFTER', role: 'LEVER RIFLE', tier: 'pad', mag: 7, reserve: 14, rate: .62, auto: false, dmg: 40, precision: true, zoom: 1.8, spread: .01, adsSpread: .0008, bloom: 0, range: 120, falloff: 70, reload: .5, perShell: true, sound: 'sniper-shot', pitch: 1.14, pump: 'sniper-mechanical', pumpAt: .2, recoil: .045, reticle: 'cross', botRange: 21, loop: 2, kick: [[.017, .002], [.018, -.0024]] },
  cleaver: { name: 'CLEAVER', role: 'DOUBLE BARREL', case: 'none', tier: 'power', mag: 2, reserve: 10, rate: .22, auto: false, pellets: 10, dmg: 11, precision: false, zoom: 1.12, spread: .1, adsSpread: .09, bloom: 0, range: 12, falloff: 4, reload: 2.1, sound: 'vice-shotgun-film', recoil: .09, reticle: 'wide', botRange: 3.5, power: true, loop: 2, kick: [[.032, .005], [.034, -.006]] },
};

// Handling (the realistic rules, `rules.sim`): seconds to bring the sights up (ads), to get the gun up after a sprint
// (sprintOut) and to draw it (draw); weight 0..1 slows the body and its turns; sway is the sights' wander while aimed (rad);
// breath: the sprint key steadies it; rec scales the kick tables below for a gun fired by a person standing, from the hip
// it is more. chamber: a round stays in the barrel on a reload with rounds left (mag + 1). Merged into WEAPONS, so every
// per-gun number is in one place.
const HANDLING = {
  warden: { ads: .16, sprintOut: .14, draw: .3, weight: .1, sway: .0034, rec: 2.1, chamber: true },
  quill: { ads: .18, sprintOut: .15, draw: .32, weight: .12, sway: .0028, rec: 2, chamber: true, breath: true },
  maul: { ads: .22, sprintOut: .18, draw: .38, weight: .2, sway: .004, rec: 1.7 },
  hornet: { ads: .19, sprintOut: .17, draw: .36, weight: .25, sway: .0042, rec: 2.5, chamber: true },
  vesper: { ads: .21, sprintOut: .19, draw: .42, weight: .35, sway: .0034, rec: 2.3, chamber: true },
  stinger: { ads: .24, sprintOut: .22, draw: .48, weight: .45, sway: .003, rec: 2.3, chamber: true },
  lancer: { ads: .27, sprintOut: .25, draw: .55, weight: .6, sway: .0024, rec: 2, chamber: true, breath: true },
  sentry: { ads: .32, sprintOut: .28, draw: .62, weight: .75, sway: .0022, rec: 1.6, chamber: true, breath: true },
  drifter: { ads: .3, sprintOut: .27, draw: .58, weight: .65, sway: .0024, rec: 1.5, breath: true },
  breach: { ads: .29, sprintOut: .26, draw: .55, weight: .7, sway: .004, rec: 1.5 },
  cleaver: { ads: .26, sprintOut: .24, draw: .5, weight: .55, sway: .0045, rec: 1.4 },
  halflight: { ads: .42, sprintOut: .34, draw: .8, weight: 1, sway: .0026, rec: 1.3, chamber: true, breath: true },
};
for (const k in HANDLING) Object.assign(WEAPONS[k], HANDLING[k]);
// More guns (owner's request, 26 December 2026): each plays as one of the twelve above (`like`: its hands, sights,
// reload and sounds) with a model, a name and numbers of its own. Keys are appended, never reordered. Add one here and
// in SKINS of viewguns.js. baseOf(kind) is the gun whose tables a kind uses.
const more = (key, like, o) => { WEAPONS[key] = { ...WEAPONS[like], ...o, like }; };
more('verdict', 'warden', { name: 'VERDICT', role: 'SERVICE PISTOL', mag: 7, reserve: 28, rate: .27, dmg: 17, recoil: .024, pitch: .88, bloom: .008 });
more('pip', 'warden', { name: 'PIP', role: 'POCKET PISTOL', mag: 8, reserve: 40, rate: .17, dmg: 11, recoil: .014, pitch: 1.16, range: 50, falloff: 28, weight: .06, draw: .24, ads: .14 });
more('cinder', 'hornet', { name: 'CINDER', role: 'SPRAY PISTOL', grip: 'pistol', mag: 32, reserve: 96, rate: .062, dmg: 5.1, pitch: 1.08, spread: .027, adsSpread: .018 });
more('tallow', 'stinger', { name: 'TALLOW', role: 'SLOW SMG', mag: 30, reserve: 90, rate: .13, dmg: 9, pitch: .78, spread: .018, adsSpread: .009, range: 42, falloff: 16, recoil: .009 });
more('moth', 'vesper', { sighted: true, name: 'MOTH', role: 'LIGHT SMG', mag: 32, reserve: 128, rate: .075, dmg: 5.2, pitch: 1.2, spread: .019, adsSpread: .009 });
more('harrow', 'lancer', { name: 'HARROW', role: 'AUTO RIFLE', burst: 0, mag: 30, reserve: 60, rate: .105, dmg: 8.6, thermal: false, zoom: 1.45, spread: .006, adsSpread: .0026, bloom: .003, pitch: .9, recoil: .013, rec: 2.5, botRange: 16 });
more('evensong', 'halflight', { name: 'EVENSONG', role: 'HEAVY LONG RIFLE', mag: 5, reserve: 10, rate: 1.15, zoom: 6, pitch: .9, ads: .46 });
more('bramble', 'breach', { name: 'BRAMBLE', role: 'TRENCH SHOTGUN', mag: 5, reserve: 10, pellets: 9, dmg: 12.5, spread: .07, adsSpread: .06, range: 16, falloff: 6.5, pitch: .92 });
more('latch', 'warden', { name: 'LATCH', role: 'POLYMER PISTOL', mag: 15, reserve: 45, rate: .16, dmg: 10.5, recoil: .016, pitch: 1.06, bloom: .007 });
more('wren', 'warden', { hushed: true, name: 'WREN', role: 'HUSHED PISTOL', mag: 7, reserve: 28, rate: .2, dmg: 13.5, recoil: .017, pitch: 1.12, weight: .05, draw: .22, ads: .13, range: 48, falloff: 26 });
more('thresh', 'breach', { name: 'THRESH', role: 'RIOT SHOTGUN', mag: 7, reserve: 7, pellets: 10, dmg: 11, spread: .095, adsSpread: .08, pitch: 1.05 });
export const baseOf = k => WEAPONS[k]?.like || k;
// Every time anybody comes into play (a round's start, a respawn) they are handed a sidearm and a starting gun drawn
// from the match's seeded generator (owner's request: new guns every time). loadoutFor(n) is the old turn through
// pairs, kept for the practice range; kitFor(rand) is the draw.
export const SIDEARMS = ['warden', 'quill', 'maul', 'verdict', 'pip', 'latch', 'wren'], MAINS = ['stinger', 'vesper', 'hornet', 'cinder', 'tallow', 'moth'];
export const LOADOUT = ['warden', 'stinger'];
export const loadoutFor = round => { const i = Math.max(0, (round | 0) - 1); return [SIDEARMS[(i + Math.floor(i / 3)) % 5], MAINS[i % 6]]; };   // the turn keeps to the first five and six
export const kitFor = rand => [SIDEARMS[(rand() * SIDEARMS.length) | 0], MAINS[(rand() * MAINS.length) | 0]];
export const PADS = { halflight: ['halflight', 'evensong'], breach: ['breach', 'cleaver', 'bramble', 'thresh'], lancer: ['lancer', 'sentry', 'drifter', 'harrow'] };
export const padKind = (kind, round) => { const list = PADS[kind]; return list ? list[Math.max(0, (round | 0) - 1) % list.length] : kind; };
// Guns that lie about the map besides the pads (rules.loose a round): drawn by weight, the strong ones seldom.
export const LOOSE = [['side', 5], ['main', 6], ['pad', 3], ['power', 1]];
export function looseKind(rand) {
  let n = 0; for (const [, w] of LOOSE) n += w; let r = rand() * n, tier = 'main';
  for (const [t, w] of LOOSE) { if ((r -= w) < 0) { tier = t; break; } }
  const list = Object.keys(WEAPONS).filter(k => WEAPONS[k].tier === tier && k !== 'downbeat'); return list[(rand() * list.length) | 0];
}
// The realistic body (sim-walk.js) and what its state does to a shot (sim.js). Speeds in m/s, stamina 0..100.
export const SIM = {
  speed: { aim: 2.1, walk: 2.8, jog: 4.7, sprint: 7, crouch: 2.2, tired: 5.8 }, strafe: .88, back: .72, flag: .85, weight: .1,
  accel: 24, build: 4, brake: 30, turn: 38, air: 9,
  // free running with momentum: a run along a wall in the air (need: the momentum it takes; time and more: seconds, and more with full momentum; gravity and lift on the wall; speed kept; kick: the push off it, up: share of a jump's rise), the step up a wall in front (kickUp) and how much higher a ledge is then caught
  wall: { need: .22, time: .95, more: .6, gravity: 3.4, lift: 2.3, speed: 7.1, kick: 4.4, up: .95, cool: .3, reach: .32, kickUp: 5.5, catchMore: .9 }, coyote: .13, buffer: .14,
  // momentum: earned by keeping a sprint going and by clean vaults, spent by stopping, turning hard and running into things
  momentum: { speed: 1.3, jog: .5, fill: 3.2, keep: .35, drop: 1.6, vault: .22, wall: .5 }, gravity: 15, jump: .95, jumpRun: .3, jumpGap: .08, jumpCost: 6, minJump: 0, catch: 2.35,   // jumpRun: how much higher with full momentum; catch: the highest ledge Space held in the air takes hold of
  slide: { time: .95, least: .3, push: 1.06, drag: 4.4, end: 2.6, steer: .9, cost: 6 },   // a slide out of a sprint: longest, shortest, the push into it, what the floor takes (m/s2), the speed it ends at, steering (rad/s), stamina
  blast: { floor: .38, down: 1.1, more: .9 },   // a blast you live through: closer than this share of its reach (1 at the centre) floors you, for this long plus this much more at the centre
  vault: 1.1, mantle: 1.8, vaultTime: .52, vaultFast: .27, mantleTime: 1.05, vaultCost: 4, mantleCost: 12, vaultReach: 2.4,
  stamina: { sprint: 10.5, rest: 14, jog: 7, wait: .9, back: 25, breath: 15 },
  lean: { reach: .3, roll: .13, drop: .04, rate: 5.5 }, crouchTime: .22, eye: 1.62, eyeCrouch: 1.15,
  // recoil: how much of a kick comes back by itself, after how long, how fast; what stance does to it
  recoil: { settle: .32, side: .55, wait: .11, rate: 7, hip: 1.4, crouch: .8, move: .07, air: 1.7, tired: .35, lean: 1.1 },
  // spread (rad): hip floor and factor, what moving, the air, a landing, tired lungs and a hit add
  spread: { hipMin: .014, hip: 1.25, move: .0045, moveAds: .0022, air: .05, land: .03, tired: .007, flinch: .02, crouch: .75 },
  flinch: { hit: 1, fade: 2.4, punch: .012 }, emptyReload: 1.22, seat: .72,
  // lethality: body hits cost more than in the arcade rules, legs less; a precision gun on the head goes past the armour
  dmg: 1.3, leg: .7, legTop: .78, headMul: 2.2,
};

export const PRESET = {
  sim: true,                        // the realistic rules: sim-walk.js for the body, handling, recoil and stamina in sim.js
  grounded: false,
  // Nobody starts with a shield (owner's choice, December 2026): it is a pickup on the map (L.shields), worth `shield`, and it
  // does not come back once shot away. Health does: `heal.delay` seconds after the last hit, full again in `heal.time`.
  shield: 70, spawnShield: 0, health: 70, heal: { delay: 5, time: 5 }, shieldFirst: 10, shieldBack: 30,
  recharge: false,
  rechargeDelay: 4, rechargeTime: 2.5,
  melee: 70, meleeRange: 2.1, meleeRate: .9, backKill: true,
  charge: 95, pound: 120, poundRadius: 4,
  frag: { count: 2, max: 3, dmg: 105, radius: 5, fuse: 2.2, speed: 11 },
  loose: 5,                         // guns lying about the map besides the pads, new ones in new places every round (free for all: kept topped up)
  smoke: { count: 1, max: 1, fuse: 1.3, speed: 11, radius: 4.5, grow: .6, life: 12 },
  // the shoulder launcher everybody carries: one rocket, the next `every` seconds after it is fired (first: seconds into a round before it is ready)
  rocket: { every: 30, first: 6, dmg: 125, radius: 5.6, speed: 36, life: 3.5, arm: .12, up: .36, after: .5 },   // up: seconds to get the tube onto the shoulder before it fires; after: until it is put away
  roundTime: 150, toWin: 5, swapAfter: 4, flagAt: 25, flagReturn: 15, introTime: 4, endTime: 4.5,
};

// Damage: shields first; what is left goes to health. A precision weapon on the head finishes anyone without shields.
// past (the realistic rules): a precision gun's head hit is not stopped by the armour at all.
export function applyDamage(f, amount, { head = false, precision = false, kill = false, headKill = true, headMul = 1.5, past = false } = {}) {
  if (!f.alive) return { killed: false, popped: false };
  const hadShield = f.shield > 0;
  f.lastHurt = f.clock;
  if (past && head && precision && !kill) { f.health -= amount * headMul; if (f.health <= 0) { f.health = 0; f.shield = 0; f.alive = false; return { killed: true, popped: hadShield, head }; } return { killed: false, popped: false, head }; }
  if (kill || (head && precision && !hadShield && headKill)) { f.shield = 0; f.health = 0; f.alive = false; return { killed: true, popped: hadShield, head }; }
  let left = amount * (head && (precision || !headKill) ? headMul : 1);
  const s = Math.min(f.shield, left); f.shield -= s; left -= s;
  const popped = hadShield && f.shield <= 0;
  f.health -= left;
  if (f.health <= 0) { f.health = 0; f.alive = false; return { killed: true, popped, head }; }
  return { killed: false, popped, head };
}

export function damageAt(w, dist) {
  if (dist <= w.falloff) return w.dmg;
  if (dist >= w.range) return 0;
  return w.dmg * (1 - .7 * (dist - w.falloff) / (w.range - w.falloff));
}

export function makeFighter({ id, name, team, bot, rules }) {
  return {
    id, name, team, bot, alive: true, shield: Math.min(rules.shield, rules.spawnShield ?? rules.shield), health: rules.health, clock: 0, lastHurt: -99,
    x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, crouch: 0, flag: false,
    weapons: [], slot: 0, frags: rules.frag.count, kills: 0, deaths: 0, roundKills: 0, caps: 0, damage: 0,
  };
}

// Attachments: what is fitted to one gun, as one number on it (`w.att`): sight (bits 0-1), muzzle (2-3), under the
// barrel (4-5), magazine (6). A gun is given its fittings when it comes into the game (a kit, a pad, one lying about)
// and keeps them when dropped. `ATT` names them in order, `FITS` says what a gun takes, `mods` what they change.
export const ATT = { optic: ['', 'reflex', 'holo', 'prism'], muzzle: ['', 'suppressor', 'brake'], under: ['', 'grip', 'laser'], mag: ['', 'extended'] };
export const ATT_NAME = { reflex: 'REFLEX SIGHT', holo: 'WINDOW SIGHT', prism: 'PRISM SCOPE', suppressor: 'SUPPRESSOR', brake: 'MUZZLE BRAKE', grip: 'FOREGRIP', laser: 'LASER', extended: 'LONG MAGAZINE' };
export const attOf = a => ({ optic: ATT.optic[a & 3], muzzle: ATT.muzzle[a >> 2 & 3] || '', under: ATT.under[a >> 4 & 3] || '', mag: ATT.mag[a >> 6 & 1] });
export const attCode = o => ATT.optic.indexOf(o.optic || '') | ATT.muzzle.indexOf(o.muzzle || '') << 2 | ATT.under.indexOf(o.under || '') << 4 | ATT.mag.indexOf(o.mag || '') << 6;
export function fitsOf(kind) {
  const W = WEAPONS[kind], b = W?.like || kind;
  if (W?.hushed) return { optic: [], muzzle: [], under: [], mag: ['extended'] };   // its model carries its own suppressor (gunOf marks it suppressed)
  if (!W || W.hammer || b === 'maul' || b === 'cleaver' || b === 'drifter') return { optic: [], muzzle: [], under: [], mag: [] };
  if (W.zoom >= 4) return { optic: [], muzzle: ['suppressor', 'brake'], under: [], mag: ['extended'] };
  if (W.pellets) return { optic: ['reflex', 'holo'], muzzle: ['brake'], under: [], mag: [] };
  if (W.grip === 'pistol') return { optic: ['reflex'], muzzle: ['suppressor', 'brake'], under: ['laser'], mag: ['extended'] };
  return { optic: W.sighted ? [] : ['reflex', 'holo', 'prism'], muzzle: ['suppressor', 'brake'], under: ['grip', 'laser'], mag: ['extended'] };   // sighted: its model carries a sight of its own
}
// A draw: about two guns in three carry something, seldom everything.
export function attFor(kind, rand) {
  const F = fitsOf(kind), o = {};
  for (const [slot, chance] of [['optic', .45], ['muzzle', .35], ['under', .35], ['mag', .25]]) { const r = rand(), list = F[slot]; if (list.length && r < chance) o[slot] = list[Math.min(list.length - 1, (r / chance * list.length) | 0)]; }
  return attCode(o);
}
const MODS = new Map();
export function mods(att) {
  att |= 0; let m = MODS.get(att); if (m) return m;
  const a = attOf(att); m = { up: 1, side: 1, hip: 1, ads: 1, zoom: 1, mag: 1, loud: 1, flash: 1, trace: 1 };
  if (a.optic === 'reflex') m.ads *= .9; else if (a.optic === 'holo') { m.ads *= .82; m.zoom *= 1.1; } else if (a.optic === 'prism') { m.ads *= .7; m.zoom *= 1.5; }
  if (a.muzzle === 'suppressor') { m.up *= .9; m.side *= .9; m.loud = .4; m.flash = .2; m.trace = 0; } else if (a.muzzle === 'brake') { m.up *= .74; m.side *= .86; m.loud = 1.1; m.flash = 1.25; }
  if (a.under === 'grip') { m.up *= .88; m.side *= .78; } else if (a.under === 'laser') m.hip *= .6;
  if (a.mag) m.mag = 1.4;
  MODS.set(att, m); return m;
}
export const magOf = w => { const n = WEAPONS[w.kind].mag; return w.att >> 6 & 1 ? Math.max(n + 1, Math.round(n * 1.4)) : n; };
export const gunOf = (k, att = 0) => { if (WEAPONS[k].hushed) att = att & ~12 | 4; const w = { kind: k, att, mag: 0, reserve: WEAPONS[k].reserve, cool: 0, reloading: 0, burstLeft: 0, burstCool: 0, bloom: 0, shots: 0, full: 0, seated: false }; w.mag = magOf(w); return w; };

export function arm(f, kinds, rand) {
  f.weapons = kinds.map(k => gunOf(k, rand ? attFor(k, rand) : 0));
  // The starting gun is the one in hand; the sidearm is the backup (a kit with no starting gun starts on its first).
  f.slot = Math.max(0, kinds.findIndex(k => WEAPONS[k]?.tier === 'main'));
}

// Medals: original names for the moments an arena shooter celebrates.
export const MEDALS = {
  first: 'FIRST STRIKE', head: 'HEADSHOT', double: 'DOUBLE', triple: 'TRIPLE', quad: 'QUAD', ace: 'ACE',
  melee: 'KNUCKLES', back: 'BACKSTAB', pound: 'SLAM', charge: 'BODY BLOW', frag: 'BLAST', rocket: 'ROCKET', sniper: 'LONG SHOT',
  last: 'LAST STANDING', clutch: 'CLUTCH', flag: 'FLAG RUN', carrier: 'FLAG STOP', revenge: 'PAYBACK', pop: 'SHIELDS DOWN', clean: 'UNTOUCHED', crush: 'BROUGHT THE HOUSE DOWN', slam: 'DOWNBEAT',
};
