# The realistic rules (`rules.sim`)

The owner asked for the feel of a real-life simulator: a person's pace and weight, guns that kick and have to be
brought up, no jets. That is now how every BREAKLINE map plays, except SHAKE IT UP, which keeps its own rules. The
earlier kit is still there as **Movement: Arcade** on the menu.

## Switching

- Menu and pause screen: **Movement: Realistic / Arcade** (setting `move`, `'real'` or `'arcade'`, kept with the other
  settings; `?move=arcade` or `?move=real` for one visit). It takes effect at the next match.
- In the rules: `rules.sim` (`PRESET.sim` in `rules.js`, true). `sim.js` `rulesNow()` turns it off for
  `settings.move === 'arcade'` (or `settings.arcade`), for a map whose preset says `sim: false` (SHAKE IT UP) and for
  any breakable map. Online is always realistic: the server's settings have no `move`, and the page fits its body to
  that before an online match (`fitMover` in `main.js`).
- Every number is in `SIM` and the per-gun `HANDLING` table in `rules.js`.

## The body: `sim-walk.js`

Under the realistic rules a person is moved by BREAKLINE's own mover, `createWalker(L, effect)`, not by the shared
parkour controller (`sim-move.js` `makeMover` picks: the walker unless `{ arcade: true }` or an arcade map). It is
pure and deterministic (page, prediction and server), and all of its state is numbers in `state`, sent whole by
`captureState()` (`w`), so stamina, lean and the sights reconcile with the position.

| | |
|---|---|
| Speeds (m/s) | aimed 1.6, walk (Z) 2.6, jog 4.0, sprint 6.2 (5.2 when tired), crouch 1.7; sideways x0.82, backwards x0.66 (no sprint backwards); a long gun up to 10% slower, the flag 15% |
| Weight | 13 m/s² to a jog, 3.4 m/s² from there to a sprint, 15 m/s² braking: a reversal stops first; 2 m/s² of steering in the air |
| Hop | 0.5 m, 12 stamina, not again for 0.45 s after landing, none under 12 stamina; a landing from a height slows you (`land`) |
| Climbing | Space at cover up to 1.1 m vaults it (0.62 s); up to 1.8 m is a mantle (1.25 s, gun down, 15 stamina); nothing higher |
| Stamina | 100. A sprint spends it in about 9.5 s; back at 14/s standing or walking, 7/s jogging, after 0.9 s; spent, no sprint until 25 is back |
| Lean | Q and E: the eye 0.3 m to the side and 0.04 m down, the head tips; the shot leaves from there and the head others shoot at moves with it (`f.lx`, `f.lz`); not at a sprint, and a wall stops it |
| Eye | 1.62 m standing, 1.15 m crouched (0.22 s) |

The round opens with the barriers dropping: nobody is thrown by the pads. Thrust, hover, ground pound, shoulder
charge, slide and tall clambers do nothing. The Proving Hall got a crate beside each rifle block and a taller step on
each side tower, so its pad guns can still be reached; bots plan routes with `nav.reach` (links higher than a mantle
are left out, `arena.js`).

## The gun

- **Kick** (`kick` in `sim.js`): each shot adds its pattern step (times the gun's `rec`, more from the hip, in the
  air, moving, tired or leaning; less crouched) to `f.k.rcP/rcY`. Whoever owns the aim takes it: the page adds it to
  the look in `feedInput`, a bot's aim carries it in `B.kp/B.ky` and pulls it back by skill, tests call
  `sim.takeRecoil(f)`. Only 32% of the climb (55% of the drift) comes back by itself (`settle`), and not what the hand
  already pulled back. The jitter is a hash of the shot count: no random numbers are spent.
- **Accuracy** (`coneSim`): sights up, still and settled, the first shot is exact. The hip is loose (at least 0.8°);
  speed, the air, a landing, low stamina and being hit open it; crouching tightens it. The crosshair shows the cone.
- **Handling** per gun (`HANDLING`): `ads` (time for the sights), `sprintOut` (time for the gun to come up after a
  sprint or a climb), `draw` (after a swap or pickup), `weight`, `sway`. No shot while `f.raise < 1`.
- **Sway and breath** (`sway`): the sights wander while aimed (in the shot's direction too), more when tired, moving
  or hit. On `breath` guns (QUILL, LANCER, SENTRY, DRIFTER, HALFLIGHT) the sprint key held while aimed stills them
  and spends 15 stamina a second.
- **Reloads**: guns with `chamber` keep the round in the barrel (magazine + 1); an empty gun takes 22% longer; the
  magazine is in at 72% of the reload, and a sprint, climb or swap before that loses it (`kit` event `unload`).
- **Flinch**: a hit knocks the aim a little and opens the cone for a moment; nothing flashes.
- **Lethality**: body damage x1.3, legs x0.9 of the gun's number, heads x2.2; a precision gun's head shot goes past
  the armour (`applyDamage` option `past`). Shots are still instant: bullet travel time was left out.

Bots are under the same rules (`botHandle` in `sim.js`, the realistic branches in `bots.js`).

## Keys (keyboard)

Realistic: Q / E lean, F use (take a weapon, the flag), V melee, Z walk, Shift sprint or hold breath. Arcade: as
before (Q thrust, E use, F / V melee). The settings' key list rebinds the same slots (the thrust key is lean left, the
use key lean right, the melee key use). Phones and controllers have no lean yet.

## Checks

- `node --test tools/breakline/realistic.test.mjs`: the rules in Node, and whole bot matches under both.
- `node tools/breakline/realistic-check.mjs [out]`: the real page (body, stamina bar, lean, kick, keys, the menu's choice).


## 26 December 2026: jumps, the shield pickup, health that comes back, vault animation

Owner's request. The jump is 0.95 m (`SIM.jump`), up to a fifth higher with full momentum, and Space held in the air catches a ledge up to 2.35 m above the ground (`SIM.catch`). Nobody starts with a shield: health is 100 and returns five seconds after the last hit; the shield (70) is a pickup at `L.shields`, first ten seconds into a round and again thirty seconds after it is taken, and once shot away it stays gone. The menu's Shields recharge option is removed. Vaults are drawn three ways by speed (step, speed, dive), climbs and catches have their own poses, jumps tuck and landings fold the knees, in third person (`bodies.js`) and in the first-person head and gun (`main.js`, `viewguns.js`). SHAKE IT UP has the pickup too (50, four spots, `pickShield`); its health comes back six seconds after the last hit. Vault and climb poses are sent online in the fighter row.


## 26 December 2026, later: health 70, hit reactions

Owner's request. Health is 70 on every map (it was 100). Bodies react to a hit by where it came from and how heavy it was (trunk thrown, shoulder turned, head whipped, a knee gives), duck from a blast near by, and hunch and breathe hard under half health; in first person the head is knocked and springs back, the view sways when hurt and the gun is jolted. All of it is drawing only (`bodies.js`, `main.js`, `viewguns.js`); the rules are unchanged apart from the health.


## 26 December 2026, last: a slide, and hands you can see

Owner's request. Crouch out of a full sprint is a slide (`SIM.slide`). In first person the left hand comes off the gun onto the cover in a vault, up onto a ledge in a climb, out on the floor in a slide and on a hard landing, and pumps as a fist on a pistol sprint; the gun moves with the stride. Only the slide is a rule; the rest is drawing.


## 26 December 2026: blasts by distance

Owner's request. A grenade throws the dead away from it as ragdolls. Living through one close in (`SIM.blast.floor`) floors you for one to two seconds: no moving, aiming or firing, then you get up. Further out it shoves and shakes you; further still people duck.

## Free running, free jumps and the rocket (26 December 2026)

Owner's request after playing: the vault felt scripted, jumping felt restricted, and the wall run was missed.

- A tap of Space is always a jump: a moment after an edge and a moment before the ground still count, and it can be
  taken again as soon as the feet are down. Only what is too tall to jump onto is climbed on the tap.
- Low cover is vaulted by sprinting at it or holding Space; Space half way over pushes off the cover into a jump.
- With momentum, a jump along a wall runs on it for about a second (W held); Space kicks off. Space in the air against
  a wall in front steps up it once (a higher ledge is then in reach); beside you it pushes off.
- A hard landing with momentum is rolled out of. A wall brushed at a run puts a hand on it.
- Every vault and climb is one of six ways, never the same twice running.
- The rocket: one each, the next thirty seconds after it is fired. Key 3 or B, D-pad down, RKT on phones.

Numbers: `SIM.wall`, `SIM.coyote`, `SIM.buffer`, `rules.rocket` in `breakline/rules.js`.
