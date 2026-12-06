# Shared animation bake

COWNinja and Beyond Eden both consume `assets/anim/clips.json` through `GardenAnim`.
The FBX source files are build inputs; neither game downloads or parses FBX at runtime.

To rebuild the 15 imported Mixamo clips, install the isolated, pinned build dependency:

```sh
npm install --prefix .anim-work three@0.158.0 --no-audit --no-fund
node tools/animation/bake-mixamo.cjs
node tools/animation/bake-mixamo.cjs --check
node --test tools/animation/mixamo.test.mjs
```

`mixamo-clips.json` maps each source file to its runtime ID, looping behavior and
root-motion policy. All sources are X Bot FBX Binary exports without skin, at
30 fps with keyframe reduction disabled. The baker uses Node's file system and
Three's FBX parser directly; it does not launch a browser. `bake-core.mjs` is also
used by the original browser workflow for the UAL and Rocketbox library.
The earlier optional-file Mixamo build-kit workflow is preserved as
`node tools/animation/bake-mixamo.cjs --legacy`; it retains its original Playwright
and `.anim-work/mixamo` requirements.

The new source space is named `mixamoX`. Keeping it separate preserves the rest
directions of the four retained older Mixamo clips (`pkVault`, `pkHang`,
`pkWallRun`, `pkWallRunR`) and every UAL and Rocketbox clip.

Movement owns horizontal root motion and the climb, ladder, jump and drop paths.
Their baked translations are removed so physics and animation do not move the
body twice. Loops retain periodic hip motion with vertical drift removed and a
short eased correction at the seam. The full Falling To Roll source starts in
mid-air; `pkRoll` begins at frame 14, its first ground contact, to retain landing
compression without replaying the physical fall. The paired stealth clips retain
their original seven-second duration and body compression.
Only the paired stealth clips also retain `rootXZ`: base64 signed 16-bit samples,
`[x,z]` per frame, relative to their first frame, in the same character-left/forward
axes as the bake. Divide by 10,000 and multiply by the target's bind hip height.
This lets the takedown move both actors together along collision-checked paths;
ordinary locomotion and parkour continue to use controller-owned translation.

`assets/anim/mixamo-manifest.json` records source hashes and the runtime library
hash. The `--check` mode reparses the FBXs and verifies the generated clip data
without writing. The tests also load the complete library through the actual
runtime validator, check quaternions and loop seams, and exercise preservation of
unrelated clips when a new source is merged.

## Gameplay integration

The shared movement presentation drives these clips in COWNinja and Beyond Eden:

| Movement | Runtime clips |
| --- | --- |
| Scramble / COWNinja free wall climb | `pkScramble` |
| Ledge traverse left / right | `pkShimmyL`, `pkShimmyR` |
| Pull up onto a ledge | `pkClimb` |
| Pipe or ladder entry, climb, exit | `pkLadderEnter`, `pkLadder`, `pkLadderExit` |
| Running leap | `pkLeap` |
| Ledge hop left / right / up | `pkHopL`, `pkHopR`, `pkHopUp` |
| Release a ledge | Initial release of `pkHangDrop`, followed by physical falling |
| Timed crouch landing or directional dive recovery | `pkRoll` |

While hanging, Space plus A/D hops to a reachable neighboring ledge; Space plus
W reaches a higher handhold when one is available. Ladder loops pause and reverse
with input. Controller clocks drive one-shots, and traversal layers use a normalized
160 ms crossfade. Optional presentation fields and roll/release clocks are included
in validated movement snapshots so replay and the server use the same state.

COWNinja's existing E takedown uses `stealthAssassin` and `stealthVictim` together.
It skips their already-completed approach, plays source seconds 2–7 on one clock,
checks both root paths for obstructions, and hands the final victim pose to the
ragdoll. Damage and invalid targets cancel the pair. Beyond Eden uses the shared
parkour integration; it does not add a new stealth-combat interaction.

## Locomotion packs (`bake-packs.cjs`)

`node tools/animation/bake-packs.cjs` adds directional locomotion from two free packs to the
library. Raw pack files stay in the git-ignored `.anim-work/packs/` (`kevin`: Kevin Iglesias'
Basic Motions / Human Villager, `humane`: Humane Basics); only the baked `clips.json` is
committed, because the repository is public. Restore the pre-pack library before rebaking, or
the clips are merged twice.

- `kWalk*` and `kRun*` in eight directions (F, FL, FR, L, R, B, BL, BR) and `kSprint*` in five,
  as loops. Each carries `vel` [left, forward] in hip heights per second, measured from the
  pack's root-motion twin, so a player can match playback rate to ground speed.
- `kTurnL` / `kTurnR`: turns on the spot, with the hips' twist taken out of every bone (the
  controller turns the body) and `turn` = ±π/2 for the authored quarter turn.
- `kIdle`, `kFall`, `kJumpStart`, `kJumpLand`, `hitPunched`, `hitKicked`, `deathB`.

The script updates the runtime hash in `mixamo-manifest.json` and the clip count and hash in
`assets/anim/CREDITS.txt`. In game, `motion-match.js` picks among them by motion matching (a
feature database of every frame: feet, foot and hip velocity, the path 0.2/0.4/0.6 s ahead and the
facing; searched every 0.1 s with the current pose and the predicted path; `animTune.mm=false`
falls back to blending the eight directions by the angle between facing and travel, and
`animTune.dir=false` to the warped forward stride), and `watcher-body.js` drives the Watcher's alien model with
the same clips.

## Starts, stops and turns (`bake-cmu.cjs`)

`node tools/animation/bake-cmu.cjs` (`--analyze` to print the windows only) cuts walk, jog and run
starts and stops, 90° turns on the move and a 180° walking turn out of CMU motion capture (the
RancidMilk FBX conversion in the git-ignored `.anim-work/packs/cmu`; trial descriptions in
`index.tsv` there). Each window is found from the root's speed and turn rate; the heading is taken
out of every bone (the game turns the body), the root's track is kept as `path` ([left, forward,
heading] per frame), and capture jitter is smoothed. `motion-match.js` reads `path` for these clips'
trajectories and footfall phase; in game they drive the torso, arms and lean while the planted feet
keep the legs. Restore the library from before the CMU bake before rebaking, or bake on top: the
clips are replaced by id.

## Zombie locomotion (`bake-100style.cjs`)

`node tools/animation/bake-100style.cjs` (`--analyze` to print the chosen loops only) bakes the zombies'
own walk and run (forwards, backwards, sidestepping left and right) and idle from the 100STYLE motion
capture dataset (style "Zombie", CC BY 4.0; the BVH files in the git-ignored `.anim-work/packs/100style`,
downloaded one by one from the dataset page). Each take is one long capture, so the stride period is
measured from the feet (left ankle minus right ankle in the body's frame) and the loop is the window of
that length, inside a stretch of steady travel, whose first and last poses match best. A sidestep
travels in pulses, so it is judged on velocity averaged over most of a stride. The clips are `zWalk*`,
`zRun*` and `zIdle`; `battle-enemies.js` gives the zombies `gait.set:'z'` and character-motion.js plays
them in place of the directional loops motion matching picks.

## More from UAL2 (`bake-ual2.cjs`)

`node tools/animation/bake-ual2.cjs` adds single clips from Quaternius' UAL2 Standard GLB (CC0, in the git-ignored
`.anim-work/packs/ual2`) without rebaking the library: today `zScratch` (Zombie_Scratch), the zombies' claw. They
get their own source space, `ual2` (the same bone map as `ual`), so the rest directions of the older UAL clips stay
as they are. The blow lands about a third of the way in (`CONTACT` in `battle-arena.js` times the wind-up to it).
