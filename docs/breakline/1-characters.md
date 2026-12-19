# 1 · Real characters

Replace the box figures with the main game's people in team armour.

Look at: `battle-arena.js` around line 250–262 (how a bot holds a gun: `model.motion.hold(mesh, id)`, aiming with `aimAt`) and its
`knockdown`; `character-motion.js` (`hold`, `aimAt`, `strike`, `play`, `stop`, `held`); `cowninja/farmers.js` (people on a standalone page,
ragdolls with `/ragdoll-jolt.js` `createRagdoll`); `cowninja.html` (the script tags people need); `battle-enemies.js` (extra meshes on bones); `jolt-hit-reactions.js`.

1. Add the people scripts to `breakline.html` in COWNinja's order: `assets/character-human-base.js`, `-full.js`, `-assets.js`, `character-details.js`,
   `character-human-proxies.js`, `character-anim.js`, `motion-match.js`, `character-motion.js`, `character-rocketbox.js`, `character-model.js`.
   Preload the models used; the menu must appear without waiting for them, and START waits with a short "loading" line.
2. `bodies.js`: `createBody(THREE, team, fighter)` with the figure interface from the README. Keep the box figure as the fallback while a person
   loads or if one fails. Use four looks per team out of the eight people; reuse people between rounds and matches, never rebuild them.
3. Armour: original hard plates on bones (chest, back, shoulders, forearms, thighs, shins, helmet covering the head, one narrow lit visor) in the two
   team colours, dark undersuit tint on the clothes, a lit strip readable at 40 m. Merge plates per bone; share materials per team. Teams must be told apart at a glance, also by shape (two helmet crests), not only by colour.
4. Movement: feed speed and direction so motion matching picks 8-way walk, run, sprint, starts and stops; crouch, slide, jump/fall, launch tuck, melee
   swing, grenade throw, flag carry. Feet must not skate.
5. Holding: both hands on the weapon with `motion.hold`, aim follows yaw and pitch, short reload dip. Use `ctx.gunMesh`, so real guns appear on their own when part 2 lands.
6. Hits and deaths: a flinch from the shot's direction, the shield shell flash kept, deaths as Jolt ragdolls carrying the shot's momentum (stronger for shotgun, blast and
   melee). At most 4 live ragdolls, asleep after 2.5 s, bodies stay until the round ends, then everyone stands again.
7. Detail by distance: full motion near, updates every 2nd/3rd frame when far or off screen, fewer on phones. Posing all eight must stay under 3 ms a frame on average.

Done when: eight armoured people play a whole match; no T-poses, floating guns, skating or pop-in at round start; head and body line up with `hitFighter` standing
and crouched (prove it with a debug overlay picture); ragdolls settle and clear; pictures from front, side, back, crouched, sprinting, firing, dead.

## Hair (added later)

- The baked people (`breakline/bake.js`, files in `assets/breakline/residents/`) keep their hair in the same one mesh and draw. Solid hair
  is painted on the vertices like the clothes; card hair (strands, beards) keeps where each vertex is on its card (`hr`, two bytes a vertex),
  and the shared `Baked` material cuts the strands out in the shader (`HAIR_GLSL`, no picture). Cards are thinned to 9000 triangles near and
  2600 far, and drawn from both sides (backs added at load). `bodies.js` `tuck` presses the hair in under the team cap; the armour fits the
  body without it; `thermal.js` cuts the same strands in the scope. After changing `bake.js`, rebake: `node tools/breakline/bake-residents.mjs`.
