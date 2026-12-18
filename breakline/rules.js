// BREAKLINE rules: weapons, damage and the round. Original names and numbers, in the spirit of round-based arena
// elimination: one life a round, shields that do not come back, precision weapons that finish on the head.
// kick: what each shot adds to the aim as [up, left] in radians, in order; after the last, the final `loop` repeat.

export const WEAPONS = {
  warden: { name: 'WARDEN', role: 'SIDEARM', mag: 8, reserve: 32, rate: .24, auto: false, dmg: 14, precision: true, zoom: 1.5, spread: .0035, adsSpread: .0015, bloom: .006, range: 70, falloff: 40, reload: 1.35, sound: 'pistol-shot', recoil: .018, reticle: 'dot', botRange: 16, loop: 2, kick: [[.0055, 0], [.0062, .0016], [.0066, -.0019], [.0069, .001]] },
  stinger: { name: 'STINGER', role: 'AUTO CARBINE', mag: 40, reserve: 120, rate: .07, auto: true, dmg: 4.6, precision: false, zoom: 1.35, spread: .026, adsSpread: .016, bloom: .002, range: 35, falloff: 12, reload: 1.75, sound: 'smg-shot', recoil: .006, reticle: 'ring', botRange: 8, loop: 10, kick: [[.0024, 0], [.0028, 0], [.003, .0002], [.003, .0004], [.0029, .0006], [.0028, .0008], [.0027, .0006], [.0026, .0002], [.0019, -.0008], [.0018, -.0012], [.0017, -.0012], [.0017, -.001], [.0017, -.0006], [.0018, .0004], [.0018, .001], [.0019, .0012], [.0018, .001], [.0018, .0004]] },
  lancer: { name: 'LANCER', role: 'BURST RIFLE', mag: 36, reserve: 72, rate: .44, auto: true, burst: 3, burstGap: .065, dmg: 7.2, precision: true, thermal: true, zoom: 1.6, spread: .003, adsSpread: .0016, bloom: .002, range: 80, falloff: 50, reload: 2.0, sound: 'rifle-shot', recoil: .01, reticle: 'cross', botRange: 20, loop: 6, kick: [[.0029, 0], [.0036, .0007], [.0041, -.0005], [.0029, 0], [.0036, -.0007], [.0041, .0005]] },
  breach: { name: 'BREACH', role: 'SHOTGUN', mag: 6, reserve: 6, rate: .95, auto: false, pellets: 12, dmg: 11, precision: false, zoom: 1.15, spread: .085, adsSpread: .075, bloom: 0, range: 14, falloff: 5, reload: .55, perShell: true, sound: 'pump-shot', pump: 'pump-rack', recoil: .07, reticle: 'wide', botRange: 4, power: true, loop: 2, kick: [[.025, .004], [.025, -.004]] },
  halflight: { name: 'HALFLIGHT', role: 'LONG RIFLE', mag: 4, reserve: 8, rate: 1.0, auto: false, dmg: 80, precision: true, thermal: true, zoom: 5, spread: .06, adsSpread: 0, bloom: 0, range: 200, falloff: 200, reload: 2.6, sound: 'sniper-shot', recoil: .08, reticle: 'sniper', botRange: 28, power: true, loop: 2, kick: [[.029, .003], [.029, -.003]] },
};
export const LOADOUT = ['warden', 'stinger'];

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
export function applyDamage(f, amount, { head = false, precision = false, kill = false } = {}) {
  if (!f.alive) return { killed: false, popped: false };
  const hadShield = f.shield > 0;
  f.lastHurt = f.clock;
  if (kill || (head && precision && !hadShield)) { f.shield = 0; f.health = 0; f.alive = false; return { killed: true, popped: hadShield, head }; }
  let left = amount * (head && precision ? 1.5 : 1);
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
  f.slot = 0;
}

// Medals: original names for the moments an arena shooter celebrates.
export const MEDALS = {
  first: 'FIRST STRIKE', head: 'HEADSHOT', double: 'DOUBLE', triple: 'TRIPLE', quad: 'QUAD', ace: 'ACE',
  melee: 'KNUCKLES', back: 'BACKSTAB', pound: 'SLAM', charge: 'BODY BLOW', frag: 'BLAST', sniper: 'LONG SHOT',
  last: 'LAST STANDING', clutch: 'CLUTCH', flag: 'FLAG RUN', carrier: 'FLAG STOP', revenge: 'PAYBACK', pop: 'SHIELDS DOWN', clean: 'UNTOUCHED',
};
