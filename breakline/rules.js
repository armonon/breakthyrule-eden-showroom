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
// Every round both teams start with the same pair: a sidearm and a starting gun, turning through all nine pairs in a
// match (round 1 is always WARDEN and STINGER). The pads hold the stronger guns; each pad turns through its own list.
export const SIDEARMS = ['warden', 'quill', 'maul'], MAINS = ['stinger', 'vesper', 'hornet'];
export const LOADOUT = ['warden', 'stinger'];
export const loadoutFor = round => { const i = Math.max(0, (round | 0) - 1); return [SIDEARMS[(i + Math.floor(i / 3)) % 3], MAINS[i % 3]]; };
export const PADS = { halflight: ['halflight'], breach: ['breach', 'cleaver'], lancer: ['lancer', 'sentry', 'drifter'] };
export const padKind = (kind, round) => { const list = PADS[kind]; return list ? list[Math.max(0, (round | 0) - 1) % list.length] : kind; };

export const PRESET = {
  shield: 70, health: 30,           // lower health than a standard match: every bullet counts
  recharge: false,                  // the round's defining rule: shields do not come back
  rechargeDelay: 4, rechargeTime: 2.5,
  melee: 70, meleeRange: 2.1, meleeRate: .9, backKill: true,
  charge: 95, pound: 120, poundRadius: 4,
  frag: { count: 2, max: 3, dmg: 105, radius: 5, fuse: 2.2, speed: 11 },
  smoke: { count: 1, max: 1, fuse: 1.3, speed: 11, radius: 4.5, grow: .6, life: 12 },
  roundTime: 150, toWin: 5, swapAfter: 4, flagAt: 25, flagReturn: 15, introTime: 4, endTime: 4.5,
};

// Damage: shields first; what is left goes to health. A precision weapon on the head finishes anyone without shields.
export function applyDamage(f, amount, { head = false, precision = false, kill = false, headKill = true, headMul = 1.5 } = {}) {
  if (!f.alive) return { killed: false, popped: false };
  const hadShield = f.shield > 0;
  f.lastHurt = f.clock;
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
    id, name, team, bot, alive: true, shield: rules.shield, health: rules.health, clock: 0, lastHurt: -99,
    x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vx: 0, vz: 0, crouch: 0, flag: false,
    weapons: [], slot: 0, frags: rules.frag.count, kills: 0, deaths: 0, roundKills: 0, caps: 0, damage: 0,
  };
}

export function arm(f, kinds) {
  f.weapons = kinds.map(k => ({ kind: k, mag: WEAPONS[k].mag, reserve: WEAPONS[k].reserve, cool: 0, reloading: 0, burstLeft: 0, burstCool: 0, bloom: 0 }));
  // The starting gun is the one in hand; the sidearm is the backup (a kit with no starting gun starts on its first).
  f.slot = Math.max(0, kinds.findIndex(k => WEAPONS[k]?.tier === 'main'));
}

// Medals: original names for the moments an arena shooter celebrates.
export const MEDALS = {
  first: 'FIRST STRIKE', head: 'HEADSHOT', double: 'DOUBLE', triple: 'TRIPLE', quad: 'QUAD', ace: 'ACE',
  melee: 'KNUCKLES', back: 'BACKSTAB', pound: 'SLAM', charge: 'BODY BLOW', frag: 'BLAST', sniper: 'LONG SHOT',
  last: 'LAST STANDING', clutch: 'CLUTCH', flag: 'FLAG RUN', carrier: 'FLAG STOP', revenge: 'PAYBACK', pop: 'SHIELDS DOWN', clean: 'UNTOUCHED', crush: 'BROUGHT THE HOUSE DOWN', slam: 'DOWNBEAT',
};
