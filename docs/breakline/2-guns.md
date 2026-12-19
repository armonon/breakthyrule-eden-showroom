# 2 · Real guns

Replace the box guns with the repository's weapon models, in first person, in fighters' hands and on the floor.

Look at: `models/combat/` and `models/combat/CREDITS.md` (pistol, rifle_ak, smg, shotgun, sniper; `variants/`: 1911, m4a1, mp5, m14, m700, mac10,
shotgun870, tec9 …); `combat-arms.js` (first-person arms with IK, `setupArms`, `solveSide`, `setupGun`, `loadVariant`, reload timing); `combat.js` `VARIANTS` (`place`: pos,
rot, scale), `weaponModel` (~2122); `battle-arena.js` `worldGun` (168). If `combat-arms.js` can't be used without `combat.js`, load the arms model yourself and
take the approach, not the file.

1. Choose one model per weapon: WARDEN sidearm, STINGER auto carbine, LANCER burst rifle, BREACH shotgun, HALFLIGHT long rifle. Silhouettes must differ clearly.
2. One finish for the set, so they look made by one maker: dark body, pale accents, one slim lit strip, the owner's team colour on a small part. Add original pieces (sight, shroud, scope) where a model is too familiar.
   Change materials, don't edit the files. Use slim or merged versions: under about 12k triangles in first person, 3k in the world.
3. `viewguns.js`: replace `ctx.gunMesh` (same grip point and +z muzzle as today, `userData.length` set, box gun until loaded) and the first-person gun.
4. First-person arms: gloved, team cuff, both hands on the gun by IK. Animate draw, idle sway, walk and sprint bob, aim down the sights (the sight lines up
   with the crosshair), shot kick with spring, slide/bolt/pump movement, reload with a visible magazine (shells one at a time for BREACH), melee, grenade throw, flag carry. Times must match `rules.js` (`rate`, `reload`, `pump`).
5. Muzzle flash, ejected shells from a fixed pool, a light smoke wisp after long bursts. No lights.
6. Weapons on the floor and pads: the same models, slowly turning, readable from 10 m.
7. Sounds: check each weapon's shot, reload stages, dry click and swap from the recorded groups (`combat-audio.js`, `assets/audio`); fix mismatches.

Don't change recoil numbers or aim movement (part 6) or the scope picture (part 4). Keep `viewRig` usable: part 4 hides it while scoped.

Done when: all five guns and the flag look right in hand, aimed, reloading, on the floor and in a bot's hands; hands never leave or cut through the gun in those poses;
switching has no hitch (check `breakline.perf()` spikes); pictures of each gun at hip, aimed and mid-reload.

## Second wave: twelve guns (realism plan wave 1 B)

Seven more guns on the unused CC0 models, each with its own role and silhouette. Numbers in `breakline/rules.js`; keys are
appended after the first five, never reordered (the wire sends a weapon's index, `net-wire.js` `KINDS`).

| Gun | Role, tier | Model | dmg · interval · mag | What it is for |
|---|---|---|---|---|
| WARDEN | sidearm, `side` | pistol | 14 · .24 · 8 | quick precision sidearm |
| QUILL | target pistol, `side` | luger | 20 · .3 · 7 | slower, longer reach, finishes on the head |
| MAUL | heavy revolver, `side` | revolver357 | 30 · .55 · 6 | three heads or four bodies; slow swing-out reload |
| STINGER | auto carbine, `main` | suomi | 4.6 · .07 · 40 | the all-round starter |
| VESPER | compact SMG, `main` | mp5 | 5.8 · .085 · 30 | tight aimed spread, wins at mid range |
| HORNET | machine pistol, `main` | mac10 | 4.3 · .052 · 30 | fastest close up, falls off from 10 m |
| LANCER | burst rifle, `pad` | m4a1 | 7.2 ×3 · .44 · 36 | long lanes |
| SENTRY | marksman rifle, `pad` | m14 | 20 · .28 · 10 | 2.4× optic, precision |
| DRIFTER | lever rifle, `pad` | leveraction | 40 · .62 · 7, one round at a time | two heads kill |
| BREACH | shotgun, `power` | shotgun | 12 × 11 · .95 · 6 | the doorway gun |
| CLEAVER | double barrel, `power` | doublebarrel | 10 × 11 · .22 · 2 | two blasts, then a long reload |
| HALFLIGHT | long rifle, `power` | m700 | 80 · 1.0 · 4 | one head, two bodies |

How they are got (all in `rules.js`, used by `sim.js`, so the server does the same):
- **Round loadout** `loadoutFor(round)`: both teams start with the same sidearm and starting gun; nine rounds go through every
  pair once (round 1 is always WARDEN + STINGER). The round banner names them.
- **Pads** `PADS` / `padKind(kind, round)`: each pad of the map's layout turns through its list by round number (BREACH pads:
  BREACH, CLEAVER; LANCER pads: LANCER, SENTRY, DRIFTER; the centre: HALFLIGHT). Round numbers, not the random stream, so the
  map files and the seeded match are unchanged.
- **Drops**: a fighter drops the gun in hand, as before.

Bots (`bots.js`): `pickSlot` by each gun's `botRange`; shotguns out of their own range score low; any `pad`/`power` gun on a
pad is fetched, one each, into the starting gun's slot (never over the sidearm).

First person (`viewguns.js`): `PLACE` moves a model into weapon space, `PIVOT` names the turning parts (the revolver's crane
and cylinder, the lever, the double barrel's barrels). Whole-gun scans are cut into magazine and moving parts by position in
`split`. Actions: the cylinder turns a chamber per shot and swings out on reload (cases dumped, a loader from behind); the lever
works after each shot (hand follows, `turnGrip`) and loads one round at a time through the gate; the double barrel breaks
open, throws both cases and takes two shells; the target pistol's toggle and the marksman rifle's operating rod recoil. Cases are
thrown per gun (`EJECT_ON_FIRE`), flash size is `VIEW[kind].flash`, sounds from the recorded groups at the gun's `pitch`
(MAUL `vice-revolver`, CLEAVER `vice-shotgun-film`). The MP5, M14 and MAC-10 GLBs were simplified with gltf-transform to
about 10–10.7k triangles so every first-person gun stays under 12k.
When the models arrive (`warm`), every held gun is drawn once off screen with culling off, so switching to a gun for the
first time uploads nothing and only flips its visibility.

Checks: `node tools/breakline/killtime.mjs [--only=…]` (all twelve), `node tools/breakline/bots-sim.mjs` (kills per weapon; its shotgun share counts BREACH and CLEAVER together, as the
pad alternates between them).
