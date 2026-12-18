# Finishing BREAKLINE: shared guide

Read this first, then your own plan (`1-characters.md` … `7-online.md`). Several people build at the same time, each on
their own branch cut from `claude/breakline-complete`, and the branches are merged back into it.

BREAKLINE is an original round-elimination mode: 4v4, one life a round, shields that don't come back, a neutral flag, first
to five. Keep every name, model, map and sound original or from this repository. Never copy another game's art, layouts or names.

## Who owns what

| Part | Own files (edit freely) | Elsewhere: only small, clearly needed edits |
|---|---|---|
| 1 Characters | `breakline/bodies.js`, `breakline/fighters.js` (figure half) | script tags in `breakline.html`, the "Bodies" loop in `main.js` `frameBody` |
| 2 Guns | `breakline/viewguns.js` | `fighters.js` `gunMesh`/`buildGun`, `main.js` `setViewGun` and the gun lines of `placeCamera` |
| 3 Map | `breakline/maps.js`, `breakline/arena.js` look and layouts, `breakline/map-*.js` | `main.js` lines that make `L`, `arena`, `nav`, `holds`; the menu's map row |
| 4 Thermal and smoke | `breakline/thermal.js` | `rules.js` new rows, the scope in `breakline.html`/CSS, smoke throw key in `main.js` |
| 5 Bots | `breakline/bots.js`, `arena.js` `navGrid` only | `main.js` `botTick` |
| 6 Feel and rules | `breakline/feel.js` | `rules.js` recoil and round numbers, `main.js` round flow, gamepad |
| 7 Online | `server/breakline.mjs`, `breakline/net.js`, `breakline/sim*.js` | starts after 1–6 are merged |

Put new work in new or owned files. In a shared file change as few lines as you can, in place, and never reformat, reorder or
rename what you didn't write: every extra line is a merge conflict for somebody. New CSS goes at the end of
`breakline/breakline.css` under a comment with your part's name. A fix outside your area that you need: make it tiny, and list it in your report.

## Connection points

`main.js` calls `install(ctx)` of each part once, before the first match. `ctx` (also `window.breaklineCtx`) has `THREE`, `renderer`,
`scene`, `camera`, `viewScene`, `viewCam`, `viewRig`, `sun`, `settings`, `game`, `P` (the player's own state), `L` (layout), `arena`, `nav`,
`los`, `sight`, `hud`, `$`, `put`, `snd`, `tone`, `announce`, `banner`, `medal`, `toast`, `burst`, `tracer`, `blast`, `eyeOf`, `dirOf`,
`damage`, `explode`, `WEAPONS`, `TEAM`, `rules()`, `controller()` and more (see the `Object.assign(ctx, …)` near the end of `main.js`).

`ctx.hooks.on(name, fn)`:

| name | arguments | when |
|---|---|---|
| `beforeRound` / `overtime` / `shot` | round number / – / fighter, end x, y, z | before fighters are placed / time ran out with the flag carried / each tracer drawn |
| `match` / `round` / `go` | – / round number / – | fighters made / everyone placed / barriers down |
| `tick` | dt (1/60) | after each simulation step |
| `frame` | dt, now, alpha | once a drawn frame, camera placed, before drawing |
| `fire` | fighter, weapon, its WEAPONS row, landed | each shot (a shotgun blast is one) |
| `hit` | victim, by, `{amount, head, precision, weapon, dir:[x,z], killed, popped, kind}` | damage dealt |
| `died` | victim, by, `{head, weapon, dir, kind}` | just before the figure falls |
| `explode` | x, y, z, `{by, radius, kind}` | any blast |
| `roundEnd` / `matchEnd` | winner (−1 draw), why / won | |
| `prewarm` | show(object) | match start: make and show anything that needs a shader or upload |

Replaceable: `ctx.createFigure(THREE, team, fighter)`, `ctx.gunMesh(THREE, kind, scale)`, `ctx.sightBlocked(ax,ay,az,bx,by,bz)` (true
= can't be seen through; bots ask `game.sight`, bullets and blasts still use `los`), `ctx.drawWorld()` (draws the scene instead of the plain render).
A figure must offer `root`, `setGun(kind|'flag'|undefined)`, `hit(shieldUp, info)`, `kill(dir, info)`, `revive()`, `update(dt, {speed, crouch,
pitch, swing, air, strafe})`, `muzzle()` → Vector3, `head`. Need another hook? Add one `hooks.emit` line and a row here.

Facing: yaw 0 looks along +z, `dir = (sin yaw, ·, cos yaw)`. Hits are judged on simple shapes in `hitFighter` (head 1.68 m, 1.28 crouched), so what is drawn must match them.

## Performance: a hard rule

60 fps with no hitches. Nothing allocated per frame or tick in the steady state; fixed pools; shared geometry and materials; merged or
instanced statics; every shader and texture ready at match start (`prewarm`); HUD written only on change (`put`). No PointLights.
Targets on the check below (desktop): `work95` under 8 ms, `workMax` under 16 ms, under about 450 draw calls. Phones: `--phone`.

## Checking your work

    node tools/breakline/check.mjs <output folder> [--query=…] [--secs=12] [--phone] [--eval='js'] [--verbose]

It serves this checkout itself, plays a whole match and real frames, and fails on page errors, missing files or a match that doesn't end.
Open its pictures and look at them: a passing check with an ugly or wrong picture isn't done. Stage shots with `--eval`
(`breakline.look(yaw,pitch)`, `breakline.controller()`, `breakline.kill(i)`, `breakline.pause()`, `breakline.sim(secs)`, `breaklineCtx`).
Screenshots and reports go in your scratch folder, never in git. Other checks may be running on this Mac, so repeat a surprising timing
before believing it, and run one browser at a time. Stop only browsers and servers you started yourself.

## Rules

- Commit small steps to your own branch. Never push, never run `tools/ship.sh`, never touch `main`, never deploy.
- Don't run `tools/breakline/version.mjs`, `build-revision.mjs` or `refresh-css-versions.mjs`: version stamps are made at merge time. New
  `<script>` tags in `breakline.html` need no `?v=`.
- Don't change `player-motion.js`, `player-movement.js`, `parkour.js`, `movement-state.js` or other shared game files: other modes and the
  server run them. If you truly can't avoid it, stop and say so in your report.
- No downloads and no paid services. Everything needed is in the repository.
- Don't stop to ask about taste: choose, and write the choice in your report. Ask only if you can't go on.
- Finished means: every item under "Done when" is true, the check passes twice in a row, the pictures look right, and all is committed.
  End with a report: branch, commits, what works, what doesn't, edits outside your area, the numbers.
- Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
