# 8 · The realism pass: a full build of the Nu Apple map (plan)

Written 2026-12-19. Status: phases 0–2 live; phase 3 (the splat) opt-in and being retrained; phase 4 (dressing and air) done on its branch, see "Phase 4 · what was built" below.

## Where it stands

- **Map:** the Nu Apple street (`map-nuapple.js`, `map-street.js`) is plain boxes with flat textures, shop-front pictures and awnings. It reads well but looks like a blockout.
- **Guns:** five weapons on real models (`viewguns.js` `FILES`: pistol, suomi, m4a1, shotgun, m700). Nineteen more models sit unused in `models/combat/` and `models/combat/variants/`.
- **People:** real bodies with hair, baked into one draw call each.

## The direction: a Gaussian splat over a playable mesh

The map looks like a Gaussian splat (photoreal, every surface with real light) and plays on the boxes it has now.

- **Layer 1, play (unchanged):** the boxes in `maps.js`. Collision, movement, the bots' paths, online play and bullets all keep using them, so balance and netcode are untouched.
- **Layer 2, depth proxy:** a low-poly modelled mesh of the street, drawn into depth only. It hides fighters behind walls correctly (splats do not write reliable depth), carries the bullet holes and decals, and is what phones and slow machines draw instead of the splat (with its baked light).
- **Layer 3, looks:** the Gaussian splat, drawn by [Spark](https://sparkjs.dev/) (MIT, three.js r179+; the game is on r187).

**Where the splat comes from: our own scene, built in Form Studio, not a scan.** Model the street in Form (`armonon/form-studio`), light it at night, path-trace a few hundred frames from known camera positions over the play space, and train the splat from those renders with [Brush](https://github.com/ArthurBrussee/brush) (Apache 2.0, Rust, runs on this Mac). Because the camera positions are known, no photo matching (COLMAP) is needed. Using Form instead of Blender tests Form on a real production job, and every gap we fill becomes a Form feature (see "What Form gains" below).

- It stays original: no real building's design, no licence questions.
- It is lit at night like Nu Apple, which a daytime scan of a real place never would be.
- It is path-traced quality.
- We can change the map and train it again.

**Real scans:** useful only as scenery outside the walls, and only with a licence. Of the three scenes looked at:
- The Fullerton Hotel lobby is CC BY 4.0, so it can be used with credit.
- SerfingTLT and the Płock cathedral show no licence or download, so they can't be used without asking the authors.

**Limits to design for:**

| Limit | Answer |
|---|---|
| Size: 3M splats is about 70 MB, 15M about 440 MB | Budget 1–1.5M splats, 15–25 MB as compressed SPZ, with Spark's streaming detail levels |
| Light is baked into splats: muzzle flashes and team colours can't light them | Fighters and guns are lit from light probes baked from the same Form scene, so they match |
| Splats can't break | BREAKLINE has no destruction; bullet holes go on the depth proxy |
| Splats cost sorting time, which is hard on phones | Phones draw the proxy mesh with baked light; splats are on for desktop and opt-in elsewhere |
| TAA and the thermal look | Check both in phase 1; thermal tints the splat or switches to the proxy |
| Loading | Stream behind the existing launch-bay countdown; box map until ready, as with the people |

## Phases

### Phase 0 · Groundwork (small, first)
- Test tools delete the Chrome profiles they create (`tools/agent/headless-chrome.mjs` and the scripts that make `eden-cdp-*` / `eden-move-*` folders). The disk filled up during the last batch.
- Baseline numbers on a quiet machine: `check.mjs` desktop and phone, `profile-frames --match`.

### Phase 1 · Splat spike: go or no-go (1 agent)
- Spark in `breakline.html` (import map for `three` and Spark, alongside the global THREE).
- Load a test splat, Spark's sample or the CC BY Fullerton lobby, into the hall.
- Measure frame time on desktop and phone, memory, load time.
- Check fighters hidden behind it via a depth-only proxy, the TAA and thermal looks, and the scope.
- Prove the bake path on a tiny Form scene: Form's path tracer renders, camera file (nerfstudio `transforms.json`), Brush training, SPZ, back in the game. Time Form's native and web path tracers on a 1280×720 frame (`npm run test:render`) to size the capture.
- **Done when:** numbers and pictures say yes or no, with the splat budget that holds 60 fps on a mid laptop.

### Phase 2 · Wave 1, three in parallel (no shared files)
- **A · Map in Form Studio** (work in the `form-studio` repo on its own branch, plus a loader here):
  - Form imports the layout from `maps.js` (exported as JSON) as a locked blockout layer and the street is modelled over the boxes in Form's architecture and mesh workspaces.
  - Modelled parts: façades with real windows, doors, cornices and trims; arcade arches; the walkway with railings; cobbles with kerbs and gutters; the lit gateway.
  - Night light baked to a lightmap, exported as a GLB (the proxy and phone version).
  - Material ids per surface for C.
  - The game loads it with the boxes kept as collision.
- **B · More guns:**
  - Ten to twelve weapons from the unused models: MP5, MAC-10, M14, .357 revolver, lever-action, sawed-off, Luger, TEC-9, grease gun and others.
  - Each gets its own role and numbers in `rules.js`, its own sounds and reload, and the shared finish of `docs/breakline/2-guns.md`.
  - Rebalance the pickups, teach the bots, and rerun the balance script.
- **C · Hit realism:**
  - Bullet holes, sparks, dust and chips by material (plaster, brass, wood, glass, cobble).
  - Spent shells that stay on the ground; all from fixed pools.
  - Uses A's material ids (boxes get a material until A lands).

### Phase 3 · Wave 2: the splat bake (1 agent, after A and phase 1's go)
- Render A's scene with Form's path tracer (Form's new splat capture, below) from 300–600 positions: eye-height paths through every lane, crouch height, walkway and rooftop heights, looking every way.
- Train in Brush, compress to SPZ with detail levels, and set the budget from phase 1.
- In the game:
  - The splat is drawn as the visuals, with A's mesh as the depth proxy and phone fallback.
  - Fighters and guns are lit from probes baked in the same scene.
  - The box map shows until the splat streams in.
- **Done when:** pictures from both bays, the street, the arcade, the walkway and above look photoreal; 60 fps holds on desktop; phones look right on the proxy.

### Phase 4 · Wave 3: dressing and atmosphere
- Props are added in Form, then the splat is baked again: CC0 crates, barrels, lamps, signs, posters, grime and neon from Nu Apple's own shop names.
- Detail stays above head height so fighters stand out.
- Fog and light shafts.
- Scenery outside the walls: the Moon Temple and the Observatory as backdrop splats or cards, and licensed scans only.
- Sound reverb that matches the spaces.

#### Phase 4 · what was built (2026-12-19)
- **Props in Form** (Form branch `claude/game-levels`, `app/level-props.ts`, tests `tests/level-props.test.mjs`): crates, coopered barrels, steel drums, water tanks, posters from an atlas, grime (a decal surface: no lightmap chart, left out of the bake and the splat capture), neon lettering in a single-stroke tube font with a raceway and its own light. Self-lit surfaces no longer take lightmap charts. Every prop returns its bounds and surface: the GLB's `props` table.
- **Nu Apple dressed** (`author-nuapple.mjs`): twelve neon rooftop signs with the shops' own names over the shops they name, rooftop clutter between the onlookers, playbills on posts and deck faces, grime under every upper window and cornice and at the foot of what stands in the street, deck lanterns. Re-baked: 19,156 triangles (10,948 before), 15 draws (12), 170 lights (154), 3.0 MB (2.2). Nothing new is solid.
- **Air** (`breakline/atmos.js`): ground mist inside three's fog (no extra pass), light shafts under the lamps (one draw), motes (desktop).
- **Scenery**: the landmark cards night-lit and fogged, the Moon Temple and the Observatory at 1024 px. They stay cards: the GLBs are 13 of the district's models and a mesh each would add draws for little gain at 40–60 m.
- **Sound** (`breakline/reverb.js`): street, covered, tight and open reverbs, generated in code, mixed from rays against the boxes.
- **Left for the splat re-bake**: the splat was trained before the props; capture and train it again from the dressed document (Form's capture leaves the grime out until its tracer blends decals).

### Phase 5 · Check and ship
- On a quiet machine:
  - `check.mjs` desktop and phone, draw calls and frame work
  - the map audit and `map.test`
  - the bot balance script
  - `feel-check`
  - `online-check`
  - pictures from every spot.
- Push live with `tools/ship.sh`.

Result (2026-12-19, release a2f6c681, a quiet machine): check.mjs passes on desktop (work p95 3.4 ms, 215 draw calls) and
phone (3.6 ms, 223); the audit, map, form, splat and server tests pass; map-balance, map-moves, feel-check and
online-check pass; a headed match plays to the end with aim narrowing the view (78° to 57°) and no errors. bots-sim misses
one target: Nu Apple's flag wins 46.2% against 35–45%. Open: a one-off 0.2 s compile hitch as the first match starts,
the round banner and the thermal scope's ammo readout under phone buttons, the splat's close-surface smear.

## What Form gains (built in Form, used here)

Each is a Form feature in its own right, built on Form's branch and tested by this map:

1. **Game layout import:** read a JSON list of boxes (BREAKLINE's `maps.js` export) as a locked, labelled blockout layer with its spawn points and lanes shown.
2. **Architecture kit for levels:** façades with window and door openings, cornices, trims, arches, railings, stairs and kerbs as editable generators on top of the existing building workspace (`bim-engine.ts`), snapped to the blockout.
3. **Night lighting:** street lamps, neon (emissive materials) and a moonlit sky in the Appearance Studio, rendered by the path tracer (`path-tracer.ts`, native `path_tracer.rs`).
4. **Splat capture:** a camera path tool (eye, crouch and rooftop heights through every lane), a batch render queue (`render-queue.ts`) of path-traced frames, and export of the frames with a nerfstudio `transforms.json`.
5. **Splat training in Form:** Brush is Rust, like Form's native side (Tauri), so it can be linked in: capture, train and export SPZ in one place, with a preview.
6. **Game export:** a GLB with baked night light (lightmap) and per-surface material ids (plaster, brass, wood, glass, cobble), extending the existing GLB export (`blender-export.ts`, `glb-finish.ts`).

Form's working copy: the newest is `~/Documents/Codex/2026-10-23/task/recovered/form-studio` (branch `archive/codex-2026-12-11-form-studio`, 11 Dec); GitHub's `armonon/form-studio` was last updated 11 Oct. Pick the base with the owner before starting.

## Order and parallelism

Phase 0, then phase 1 and wave 1 (A, B, C) together: phase 1 decides whether the splat goes ahead, and A is needed either way as the proxy and phone version. Form features 1–3 and 6 belong to A, 4–5 to phase 3. Phase 3 waits for A and phase 1's go. At most three or four agents at once, so measurements stay trustworthy.

## Sources

- Spark: <https://sparkjs.dev/>, <https://github.com/sparkjsdev/spark>
- Brush: <https://github.com/ArthurBrussee/brush>
- Form Studio: <https://github.com/armonon/form-studio> (private)
- Scenes looked at: <https://superspl.at/scene/5604e8dc> (SerfingTLT, 3.5M splats, 69.9 MB, no licence shown), <https://superspl.at/scene/f5297eab> (Płock cathedral, 15M splats, 440 MB, no licence shown), <https://superspl.at/scene/a7edc410> (Fullerton Hotel lobby, Sydney, 3M splats, 69 MB, CC BY 4.0)
