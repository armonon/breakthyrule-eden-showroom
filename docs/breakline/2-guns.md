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
