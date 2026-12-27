// Everything about COWNinja worth tuning in playtests, in one place. Also at window.cowNinja.TUNE while the game
// runs: change a value in the console and it takes effect at once.
export const TUNE = {
  herd: {
    penSize: { hall: 8, pen: 5 },
    lostDelay: 1.2, closeRange: 2,     // crouched this long, the herd loses you unless a cow is this close (hidden: half that)
    findRange: 25,                     // once lost, standing up this near a cow lets them find you again
    calledFor: 6,                      // after Q they find you wherever you are, for this long
    autoAfter: 4,                      // seconds on their own before they go to free other cows
    autoTries: 2, autoCooldown: 40,    // charges at one pen before giving it up, and for how long
    leash: 45,                         // sent somewhere, the herd stops and waits once every cow is further than this from you
    autoReach: 45,                    // how far off a pen they will go for      // cows per enclosure (site.json's counts are used when present)
    followSpeedOver: 1.1,              // herd top speed as a multiple of the leader's, plus `followSpeedPlus`
    followSpeedPlus: 2, followMin: 3, followMax: 10.5,
    huddle: 1.15,                      // huddle radius = 1.4 + sqrt(cows) * huddle (metres)
    separation: 1.9,                   // cows keep this far apart
    moveSpeed: 7.5,                    // speed when sent to a spot
    chargeSpeed: 11.5, chargeAccel: 5.5,
    runup: 17,                         // how far back from a gate the herd forms up
    gatherRadius: 6.5, gatherFraction: .7, gatherTimeout: 8,
    impactWindow: .6,                  // cows arriving within this many seconds strike together
    chargeWindow: 1.8,                 // ... and this long while the herd is charging that gate (rear ranks, a rider out in front)
    wear: .35, wearMax: .7,            // a gate that holds keeps this share of the charge's force as damage, up to this share of its strength
    leadSpeed: 9, leadRange: 34, leadAim: .55, leadHerd: 30,   // riding flat out at a gate this near and this square, cows this close charge with you
    bounceStun: 1.1,                   // seconds a cow reels after a charge that fails
    commandGateRadius: 3.5,              // a command this close to a closed gate means "charge it"
    assessAim: .88,                    // how much of its speed a cow is expected to land, for the forecast shown before a charge
    minBlow: 3,                        // slower or more glancing than this is not a blow on a gate
    knockSpeed: 5,                     // a cow faster than this flattens a farmer in its way
  },
  // Gate strength: the sum over the cows that hit together of (speed at impact × how squarely they hit).
  // A pen gate takes about four cows at a run; the main gate about a dozen at full charge.
  gates: { hall: 30, pen: 30, main: 115 },
  // The main gate's lever stands out in the open on the road's edge, a few steps short of the gate (the map has it inside the
  // gatehouse, where people climbed onto the roof looking for it).
  mainLever: { x: -7.4, z: -57.4 },
  rider: { throwDamage: 14, recoverGrace: 1.4, boltDistance: 13, boltSeconds: 2.4 },   // a hit this hard throws you; then a moment's grace, and the cow bolts
  // Until the first pen is open: guards take longer to be sure of you (their `alert` rises at this share), and blows
  // and shots do this share of their damage. Walking straight in used to end the first run in half a minute.
  start: { x: 104.6, z: 30 },   // a few steps outside the staff gate: something to do within two seconds
  opening: { alert: .7, damage: .4, windup: 1.45 },
  // Who works here. Roles are dealt to the site's patrols in this order (and round again): workers flee and report,
  // guards come at you with a fork, gunners are guards with a pistol.
  staff: {
    roles: ['guard', 'worker', 'gunner', 'guard', 'worker', 'guard', 'gunner', 'guard', 'worker', 'guard', 'gunner'],
    reportPoints: [[-10.5, -53.5], [-20, 6], [30, -6]],   // gatehouse, office door, yard phone: a worker runs to the nearest
    reserve: [['police', 8], ['heavy', 2]],   // made while the yard loads (farmers.js), so nobody's arrival is felt
    fleeSpeed: 4.8, bodySight: 10,   // how far away a body on the ground is noticed
    // On foot: how far you are seen, as a share of the full 24 m, and how fast a guard makes up his mind (crouched is slower).
    seen: { stand: .85, low: .62, lowMind: .8 },
    lookUp: .62, tooSteep: 1.05,         // someone above them (over 1.6 m): seen from this share of the usual range, and not at all when steeper than this (height over distance)
    gateSight: 18, stoneRadius: 13,
    distracted: .45,                     // sight range of someone busy at his post, as a fraction of normal
    // Fixed posts with a routine: x, z, facing (yaw 0 looks toward -z), and what they are doing.
    posts: [
      { role: 'guard', x: -3.2, z: -27, yaw: Math.PI / 2, act: 'talk' }, { role: 'guard', x: -1.8, z: -27, yaw: -Math.PI / 2, act: 'talk' },
      { role: 'worker', x: -37.5, z: 27, yaw: Math.PI / 2, act: 'smoke' },
      { role: 'gunner', x: -12.2, z: -55.4, yaw: Math.PI, act: 'watch' },
      { role: 'guard', x: 95.4, z: 29.6, yaw: -Math.PI / 2, act: 'watch' },   // his back to the staff gate, right in your way: the first one you take down
      // The slaughter line's own men (slaughter.js): one fetches the next cow, the others wait on the kill floor.
      { role: 'drover', x: -5, z: 13, yaw: Math.PI / 2, act: 'watch' }, { role: 'drover', x: -5, z: 24, yaw: Math.PI / 2, act: 'talk' }, { role: 'drover', x: -2.5, z: 8, yaw: Math.PI, act: 'phone' },
    ],
    pistol: { min: 3, range: 24, standoff: 11, aim: 1, cooldown: 2.6, accuracy: .74, dodge: .08, damageFoot: 7, damageRide: 6 },
    // Fair fights: however many are on you, only this many shoot, and only this many stab, at the same time.
    shooters: 1, stabbers: 1, stabGap: 1, stabFoot: 12, stabRide: 8, ring: 2.5,   // ring: where the ones waiting their turn circle
    // Hand to hand (farmers.js): `from`/`to` how far off you are when he chooses it, `windup` seconds of drawing back,
    // `reach` and `cone` who it catches (cone: cosine off his nose), `low` passes under a jump, `run` seconds of charge
    // at `speed` (and `miss` seconds of stumbling if you step aside), `damage` a share of stabFoot, `rest` before his next.
    attacks: {
      thrust: { roles: ['guard'], from: 0, to: 2.1, odds: 3, windup: .5, reach: 2.4, cone: .75, damage: 1, tier: 'light', push: 3, rest: 1.5, back: 'thrustBack', hit: 'thrustHit', move: 'thrust' },
      slam: { roles: ['guard'], from: 0, to: 2, odds: 1.6, windup: .85, reach: 2.2, cone: .7, damage: 1.5, tier: 'heavy', push: 5, rest: 1.9, back: 'slamBack', hit: 'slamHit', move: 'thrust' },
      sweep: { roles: ['guard'], from: 0, to: 2.3, odds: 2, windup: .65, reach: 2.6, cone: -.15, damage: .8, tier: 'light', push: 4.5, low: true, rest: 1.6, back: 'sweepBack', hit: 'sweepHit', move: 'sweep' },
      shove: { roles: ['guard'], from: 0, to: 1.62, odds: 2, windup: .34, reach: 1.75, cone: .5, damage: .35, tier: 'light', push: 8, rest: 1, back: 'shoveBack', hit: 'shoveHit', move: 'shoveMan' },
      charge: { roles: ['guard'], from: 3.2, to: 6.5, odds: 1, windup: .6, reach: 1.6, cone: .5, damage: 1.2, tier: 'heavy', push: 9, run: .95, speed: 7.6, miss: 1.3, rest: 2.2, back: 'thrustBack', hit: 'thrustHit', move: 'taunt' },
      whip: { roles: ['gunner', 'police', 'heavy'], from: 0, to: 1.8, odds: 1, windup: .5, reach: 2, cone: .5, damage: .7, tier: 'light', push: 5, rest: 1.6, back: 'whipBack', hit: 'whipHit', move: 'brawl' },
    },
    heavy: { min: 7, range: 34, standoff: 18, aim: 1.1, cooldown: 4.5, lead: .9 },
  },
  // The slaughter line (slaughter.js). Every `every` seconds a drover takes one penned cow, the hall's first, on a rope
  // to the kill floor; `hold` seconds after she gets there she is gone. An alarm hurries them (`hurry`). No drovers
  // left, no line. Loose cows you have left behind are roped too, by any guard with nothing better to do.
  line: {
    // Each cow they take makes the next call come `faster` seconds sooner, down to `least`; a new man may set out while
    // the last cow is still on her way (`together` at once). With every drover down the line stands until another man
    // comes on shift (`relief` seconds, `reliefs` times in a night), and then it is quiet for good.
    first: 60, every: 42, faster: 1.5, least: 26, together: 2, hurry: .75, hold: 16, afterRescue: 35, relief: 110, reliefs: 3, reliefFrom: [-20, 5.5],
    stations: [[-3, 12], [-3, 16], [-3, 20]], pace: 1.5, rope: 2.1,
    catchEvery: 26, catchReach: 28, catchPace: 3, stray: 34, alone: 42, company: 7,   // a stray: this far from you with fewer than two others within `company`; the whole herd is fair game once you are `alone` metres off
  },
  // Once the alarm is up they come looking. Every `every` seconds that nobody has you in sight, the `men` nearest who
  // are free go to where you were last known to be, give or take `spread` metres; and at each new stage officers walk
  // in by the staff gate (`team` of them, `delay` seconds later) and join the search.
  hunt: { every: 11, men: 2, spread: 12, reach: 90, delay: 9, team: { 3: 1, 4: 2, 5: 2 }, gate: [112, 30], inside: [96.5, 30], posts: [[72, 30], [40, 30], [56, 54], [20, 54]] },
  // With the alarm up the gates are locked down: seconds on the lever, and what each hit you take adds to it.
  locks: { crank: 2, hitCosts: .3 },
  // A dodge (X): a roll nothing can hit you in the middle of. Putting a man down with your fists gives you heart.
  // Stopping (foot.js): the share of his speed kept each sixtieth of a second once you let go of the stick, and once
  // you hold the screen, block or throw a punch; `hold`: seconds a finger rests on the screen before he plants his feet.
  stop: { release: .84, plant: .7, hold: .16, still: 12 },
  // Fists (fight.js): a blow finds anyone within `reach`, whichever way you look (those in front first), and steps you
  // to him; a press during a blow is kept for `buffer` seconds and follows on. `pace` shortens every blow's recovery.
  fists: { reach: 3.6, buffer: .32, pace: .78, stun: 1.35, near: 6, fly: 4.6, stamp: 26, floorAt: 18 },
  // Knocked down but not out: seconds he lies there, how many times he gets up again, what he has left when he does,
  // what being bowled over by somebody else and being stopped dead by a wall cost him.
  floored: { lie: .9, ups: 2, left: 12, bowled: 14, slam: 16 },
  // Running into somebody at a sprint takes him down (main.js): from `speed` up, within `reach`, in front of you.
  tackle: { speed: 5.2, reach: 1.55, aim: 3.4, wait: .55, throw: 7.5, heavy: 26, damage: 28 },
  drop: { reach: 6 },   // how far out from a wall or a ledge you can drop on somebody
  // Taking hold of somebody and throwing him: how close, how long he is held, how fast he goes, whom he is aimed at.
  grab: { reach: 2.1, seconds: .42, speed: 8, aim: 6.5, damage: 18 },
  dodge: { safe: .42, wait: .85, push: 9.5 }, heart: { fists: 18, finisher: 28 },
  // How hard the night is (SETTINGS): multipliers on sight, how fast they are sure of you, damage, the line's clock.
  difficulty: { gentle: { sight: .8, mind: .6, damage: .55, clock: 1.45 }, night: { sight: 1, mind: 1, damage: 1, clock: 1 }, butcher: { sight: 1.15, mind: 1.35, damage: 2, clock: .62 } },
  health: { after: 3.5, rate: 16, grace: .7 },   // seconds without a hit before you recover, how much a second, and how long after one hit nothing else can land
  // Awareness is what they know; aggression is how hard they answer, and only your own (and your herd's) harm raises
  // it. Police come some seconds after an alarm whatever you did; the harsher stages need aggression, never time.
  response: {
    policeDelay: 30, gateDelay: 7,                     // seconds from the alarm to the first police car
    weights: { assault: 9, trample: 13, herdTrample: 9, vehicle: 14, policeVehicle: 18, gate: 3, takedown: 0 },
    aggressive: 30, heavy: 62,           // aggression needed for aggressive pursuit and for heavy units
    waves: { police: 2, aggressive: 3, heavy: 2 },   // officers per arrival
    roadblock: [[-4.4, -78, .5], [4.6, -86, -.6], [0, -96, 1.57]],   // where cars stop: x, z, yaw
    arriveFrom: -335, arriveSeconds: 7,
    // The run: with the main gate open cars close the road further down too, `after` seconds apart.
    road: [[-4.2, -138, .4], [4.4, -148, -.5]], roadAfter: [6, 13],
  },
  // Explosives: a ring on the ground and a rising beep for `fuse` seconds, then the blast. Cover between you and it
  // saves you. Mounted: the first blast that reaches you shakes you, the second (while still shaken) throws you.
  blast: { fuse: 1.9, radius: 6.5, lethal: 2.6, scatter: 15, scatterSeconds: 4, damageFoot: 26, damageRide: 8, recover: 9, threatRange: 45 },          // a hit this hard or harder throws you off the cow
  camera: { follow: true, followDelay: .6, rideBack: 6.2, rideUp: 3.3, herdBack: 9, herdUp: 8, herdFull: 14 },   // the wide view is fully out at `herdFull` cows
  // Cardboard boxes to wear: where they lie (x, y, z, yaw); still, you are invisible; moving, guards see the box at
  // this fraction of their usual range and grow suspicious more slowly.
  boxes: { spots: [[97.5, 0, 27.2, 0], [50.5, 0, 26.2, .3], [66.5, 0, -36.5, 1], [-31, 1.3, 15, 0], [-18, 0, 5.5, .5], [70, 0, 64.5, 0], [-16.6, 0, -57.5, 0], [12, 0, -8, 0], [88, 0, 45, 0], [3.5, 0, 40, 1.2]],
    still: .35, sightMoving: .35, alertMoving: .55 },
  // Bushes to hide in: x, z (each a thick cluster about `radius` across). Inside one, nobody sees you unless they
  // walk into you; moving through it rustles (a little noise) at most at `speed`.
  bushes: { radius: 1.8, speed: 3.2, spots: [[94, 40], [93.5, 18], [27.6, 11], [27.6, 40], [-28.6, 36], [-28.6, 44], [-33, -20], [33, -20], [-17.6, -51.5],
    [9, -57.5], [53.2, -40], [84.5, -45], [55, 69.5], [-50, 2], [-50, 30], [10, -40], [-12, -40], [-40, 66.5], [24, 69.5]] },
  // The safe ground is well down the road (it overrides site.json's), so the last stretch is a run, not a step.
  finish: { exit: { x: 2, z: -206, radius: 14 }, linger: 5, par: 900 },     // par: seconds for the quick-run rating; linger: seconds after you reach safety before the count is final
};
