# 10 · Nu Apple's splat bake (phase 3 of 8-realism-plan.md)

Written 2026-12-19. Machine: Apple M4 (10 CPU cores, 10-core GPU, 24 GB), the target mid laptop. The machine was
shared: the owner's headless Chrome, Codex, Blender and Ollama were running throughout, and the load average ran
from 5 to 160. Each run below gives its load.

## Final verdict (second attempt, 2026-12-19): the splat loses to the Form look; it stays opt-in

The second attempt was bounded to one capture and one training run. It was judged against two bars: headed fps within about 10% of the Form look with no more frame gaps over 50 ms, AND walls within 2 m that no longer smear.

- **Frame rate: passes.**
  - Headed at the display's 60 Hz on a quiet machine (load 2.5–3.5), three interleaved runs each:
    - the new splat: 60.0–60.1 fps, p95 18.2–18.3 ms, **0 gaps over 50 ms**;
    - the Form look: 60.0–60.1 fps, p95 18.2–18.3 ms, 0 gaps.
  - The first attempt's 893k file also holds 60 fps with 0 gaps when the machine is quiet. **The first attempt's "stall" result came from load on the shared machine** (the owner's GPU and CPU jobs, loads 7–69), not from the splat. Spark's sort rounds take 19–23 ms at the median when the machine is quiet, against 400–800 ms under that load.
  - It still costs frame work. In `check.mjs`, uncapped and quiet:
    - the splat: average 5.8 ms, p95 8.3 ms (just over the 8 ms bar);
    - the Form look: average 3.4 ms, p95 4.2 ms.
  - Everything else passes in both.
- **Close walls: fails.**
  - At street level within 2 m, the splat's walls are still dark and streaked: the plinth, the billboard wall and the screen post. The Form look's plaster, travertine and cobbles are crisp.
  - The 438 close wall views helped only a little (`attempt2/splat1-vs-splat2.jpg`).
  - Further off (arcade at 5–10 m, roof height, from above) the splat reads well. Even there the Form look is sharper and warmer.
  - **Why the splat loses:**
    - The Form look draws scanned textures on real geometry, so it stays sharp at any distance.
    - A splat has to resolve that texture detail into splats. With at most 300k drawn across the whole map, and renders at 1024×576, it can't do that up close.
    - What a splat adds is baked global light and soft night lighting. The Form look's lightmap already gives most of that.
- **Dressing:** phase 4 merged its props (crates in wood, drums in iron, neon lettering) into the baked Form materials after this capture. Under the splat those go. Only the new materials (rust, paper, grime) still draw (`BAKED` in `splat.js`).
- **What it would take to win:**
  - Splats only for what a mesh can't do: glow, haze and light falling on the street, over the Form meshes, not instead of them.
  - Or about 4× the close views at 2× resolution with a much larger drawn budget. That costs more frame time than the frame-work bar allows.
  - Either way it means rebaking from the dressed level. Not done: the visual bar failed.

**Kept:**
- The new splat replaces the first: `assets/breakline/splat/nuapple-lod.rad`, 12.4 MB.
  - 1,022 views (584 as before + 438 within 0.7–1.5 m of every wall at least 1 m long), captured in 2 h 35 min (median 8.7 s a frame, load ~2).
  - Brush, 20,000 steps, at most 650k splats, in 34 min.
  - 443,987 kept at opacity ≥ 6%; with its LoD tree 605,021 splats, built in 104 s.
- It holds 60 fps at display rate, and it is slightly better close up and smaller.
- It stays behind `?splat=1` / menu LOOK → Splat, with `SPLAT_BY_DEFAULT = false`.

**Pictures:** in `side-session-notes/.../bl-splat-bake/attempt2/`:
- `splat2-vs-form.jpg`: the new splat on the left, the Form look on the right, at street, the billboard wall at 1 m, the shop wall, the screen post at 1 m, the arcade and the roof.
- `splat1-vs-form.jpg`: the same for the first splat.
- `splat1-vs-splat2.jpg`.
- The single frames, `v2-*.jpg` and `form2-*.jpg`.
- `runs/`: the measurements, capture and training reports.

**Commands for this bake:** as below, plus:
- capture: `--max=560 --walls --wall-step=3 --wall-min=1`;
- training: `--max-splats=650000 --extra="--growth-stop-iter 14000"`.

---

## First attempt's verdict (superseded: its stalls were the shared machine's load, see above)

- **The splat is done end to end.**
  - The real Nu Apple splat is `assets/breakline/splat/nuapple-lod.rad`: 18.0 MB, 892,654 splats including its LoD tree.
  - It loads in about 1.5–3 s on desktop. Spark draws at most 300k splats a frame.
  - Fighters and the game's dressing are hidden correctly behind it.
  - Thermal, the scope, shots and hits all work over it.
- **Phones and `?splat=0` keep the Form look.** So does the default, for now.
- **Headless, uncapped:** it costs about 1 ms of frame work at p95 against the Form look (88–94 fps against 100–109).
- **In a visible window at display rate (the binding sort-stall check, condition 2), it does not pass here.**
  - The splat ran at 17–37 fps, with 27–91 frame gaps over 50 ms in 30 s.
  - The Form look ran at 48–59 fps with 0–26 such gaps.
  - The cost follows the size of the whole file, not how many splats are drawn: drawing 75k from it is no better than 300k.
  - Phase 1's 108k stand-in, with its LoD, ran at 42–52 fps in the same check.
- **What this means for the default:** shipping the splat on by default would make desktop play worse on the live site. So `SPLAT_BY_DEFAULT = false` in `breakline/main.js`. Turn it on, and nothing else, once the check passes (see "What would let it be the default").

## What was built

**Game** (branch `claude/bl-splat-bake-01accb`):
- **`breakline/splat.js`**
  - With no `?splat` url, or `?splat=1`, it draws the committed RAD with Spark's LoD (`LOD_BUDGET` 300k, tree built offline).
  - Once the splat has loaded, Nu Apple's Form meshes (`arena.formGroup()`) turn into a depth-only proxy:
    - set 3 cm in along their normals;
    - drawn first (`renderOrder` -1000, because they write no colour);
    - their own material, order and shadow come back if the splat goes.
  - The game's own dressing (shop fronts, crates, people, bunting, statues, the gateway) draws as before. Collision stays on the boxes.
  - `?splat=<url>` is phase 1's test mode: it proxies the whole map.
  - Debug switches: `&splatLod=`, `&splatOpt=k:v` (SparkRenderer options), `&splatPaged=1` (a chunked RAD).
  - `breakline.splat()` reports the splats in the file, the splats drawn, load and sort times, and how many meshes are proxied.
- **`breakline/main.js`** fetches Spark only for Nu Apple on a desktop, with `?splat=1` or `SPLAT_BY_DEFAULT`. Phones (`phoneLike()`: touch, coarse pointer, mobile UA) never fetch it.
- **`tools/breakline/splat/measure.mjs`**
  - `--headed` is the stall check: a visible window at the display's rate, with frame gaps over 50 and 100 ms counted.
  - It waits for the splat only when the query asks for one.
- **`tools/breakline/splat/nuapple-looks.json`:** the scans laid on the Form surfaces for the capture.
- **`tools/breakline/splat/splat.test.mjs`** checks:
  - the SPZ tools;
  - that the committed RAD carries its LoD tree, with a count and size in range;
  - the budget;
  - where the splat loads.

**Form** (`~/Projects/form-studio-levels`, branch `claude/game-levels`, commits `43897ce` `7044d13` `38237a6` `a6c4b21`):
- **The native path tracer (`src-tauri/src/path_tracer.rs`):**
  - many-light sampling over a 2 m light grid (16 lights a cell);
  - a transparent background (alpha = coverage);
  - multi-pass accumulation;
  - a firefly clamp;
  - `emission_seen_only` (lamp glass seen in a bounce adds nothing, as the lamps are lights already);
  - a batch renderer for many views.
  - Tests compare it against a brute-force render of every light.
- **`native/form-capture`:** a CLI around the tracer. It renders a list of views to PNGs, skips frames already done, and resumes.
- **`app/splat-capture.ts` + `scripts/splat-capture.mjs`:** camera paths over a level and the nerfstudio dataset.
  - A jittered 2.2 m grid of every walkable place, at crouch and eye height with four looks each.
  - Views from above, from deck, stair and roof tops, and an overview ring.
  - `transforms.json` and a seed point cloud.
- **`scripts/splat-train.mjs`:** Brush training, then thinning (`--min-alpha`, `--crop`), SPZ (`--to-spz`) and `build-lod` (`--cluster-sh`).

## The bake: what it took

| Step | Settings | Time | Result |
|---|---|---|---|
| Capture | 584 views (crouch 197, ground 192, above 96, deck 63, stair 12, overview 24); 1024×576; 40 spp, 1 pass, 3 bounces, 1 light pick from 155 lamps; exposure 3.6, sky ×2.5, clamp 3; 10,948 triangles, 13 materials, 5 scans | 2 h 05 min (median 12.9 s a frame, p95 18.3 s; load ~4) | 406 MB of PNGs, 199,958 seed points |
| Training (Brush 0.3.0) | 20,000 steps, at most 1.4M splats, SH degree 1, growth stops at 14,000 | 95 min (`nice -n 15`) | 1,104,275 splats, 101.6 MB PLY (growth levelled off at 14,000) |
| Thinning | opacity ≥ 6%, inside x −29…29, y −0.3…9.5, z −19…19 | seconds | 662,849 kept (432,311 faint, 9,115 under the street) |
| SPZ | SH 1 | 10 s | 14.1 MB |
| LoD tree (`build-lod --quality --max-sh=1 --cluster-sh`) | | 255 s (235 s of it SH clustering) | 892,654 splats, **18.0 MB RAD** |

**Sizes:** the plan asked for 10–12 MB as SPZ. A RAD is already packed (gzip and brotli save under 1%).

| What | Splats in file | Size |
|---|---|---|
| Everything trained, RAD, SH1 | 1,459,869 | 36.2 MB |
| Everything, RAD, SH0 (compact / precise) | 1,459,869 | 28.3 / 28.8 MB |
| Everything, plain SPZ (no LoD), SH1 / SH0 | 1,026,013 | 20.9 / 16.0 MB |
| Opacity ≥ 6%, RAD SH1 / + clustered SH / compact SH0 | 905k | 20.7 / 18.2 / 15.8 MB |
| **Committed:** opacity ≥ 6% + crop, from SPZ, SH1 clustered | 892,654 | **18.0 MB** |
| Opacity ≥ 15% (308k kept), RAD SH1 | 425,139 | 10.6 MB |
| Committed set as chunked RAD (`--rad-chunked`), 14 pages | – | 21 MB in all |

**Why 18 MB and not the plan's 10–12 MB:** the kept set as SPZ is 14 MB, and the LoD tree adds about a third. Opacity ≥ 15% would reach 10.6 MB, but it drops half the scene's splats and the walls thin visibly. The 18 MB file is in line with other committed assets (the largest are 28 MB), and it is fetched only by desktop players who turn it on.

**Rebuilding the committed file:** `splat-train.mjs --skip-train` with the flags below gives the same counts and the same 17,957,720 bytes. Only the SH codebook's bytes differ, because the k-means clustering is not seeded.

## Frame times

**1. Headless Chrome on Metal, uncapped, 1280×800, a bot playing** (`measure.mjs`). JSON in `bl-splat-bake/runs/`.

| Run (load at start) | fps | median / p95 / p99 ms | gaps > 50 ms | frame work avg / p95 ms | sort round median / p95 ms |
|---|---|---|---|---|---|
| Splat (31) | 93.9 | 10.4 / 13.0 / 20 | 2 | 10.1 / 11.9 | 56 / 225 |
| Form look (46) | 109.3 | 9.1 / 11.3 / 13.1 | 0 | 8.8 / 10.9 | – |
| Splat (4.9, rose to 38) | 88.3 | 10.4 / 15.3 / 32.5 | 2 | 11.2 / 16.2 | 142 / 677 |
| Form look (38) | 100.5 | 9.5 / 13.6 / 29.3 | 0 | 9.6 / 14.9 | – |

**2. The stall check: a visible window at the display's 60 Hz** (`measure.mjs --headed`), 30 s of a bot playing.

| What is drawn | runs (load) | fps | gaps > 50 ms / > 100 ms |
|---|---|---|---|
| Form look (`?splat=0`) | 6 runs (8–69) | 47.7–59 | 0–26 / 0–1 |
| Splat, 300k drawn (the default budget) | 6 runs (8–66) | 17.3–37.5 | 27–79 / 9–17 |
| Splat, 150k drawn | 2 (16–20) | 34.6–35.7 | 44–53 / 6–14 |
| Splat, 75k drawn | 2 (24–31) | 32.8–38 | 32–42 / 6–19 |
| Thinned file (425k with tree), 300k drawn | 2 (7–14) | 29.4–38 | 36–53 / 3–10 |
| Same file chunked (`splatPaged`) | 2 (8–9) | 12.3–12.6 | 59–87 / 33–41 |
| Phase 1 stand-in (108k with tree), LoD | 2 (14–15) | 42.3–52.4 | 10–17 / 3–4 |
| Phase 1 stand-in, no LoD | 2 (13–17) | 25.2–34.9 | 46–70 / 12–23 |
| Splat, `lodRaycast:0` | 2 (9–14) | 26.1–32.3 | 49–75 / 8–10 |
| Splat, `minSortIntervalMs:100` | 2 (9–11) | 10.2 / 46.8 | 83 / 29 |

- **The frame's own work is the same:** 9.7–10.8 ms on average for the splat, 7.8–8.9 for the Form look. So the stalls are not in the game's frame; they sit between frames.
- **Sort rounds in the window:** 400–800 ms at the median, against 50–140 ms headless.
- **What the pattern says:** the cost grows with the file's whole set (stand-in 108k < thinned 425k < full 893k), whatever is drawn. That points at Spark's per-update work over the whole tree (LoD traversal, regeneration, sort readback) competing with the compositor at vsync, not at fill.
- **Noise:** the shared machine makes single runs vary by 2× (`minSortIntervalMs:100` gave 10 and 47 fps). The trend across 20 runs is what holds.

**3. `tools/breakline/check.mjs`** (a whole match, then 600 measured frames):
- All checks pass in every run except "frame work under 8 ms for 95% of frames". That one fails on main already (the Form look's own run fails it too).

| Run | work p95 ms | other checks |
|---|---|---|
| Splat (load 56) | 12.0 | all ok |
| Form look (72) | 10.8 | all ok |
| Splat (18) | 33 (one sort stall: only 244 frames, a 2.3 s gap) | all ok |
| Form look (12) | 10.4 | all ok |
| Phone (`--phone`, splat never fetched) | 9.6 / 18.3 | all ok |

**Tests:** `node --test tools/breakline/splat/splat.test.mjs tools/breakline/map.test.mjs tools/breakline/form/form.test.mjs server/breakline.test.mjs`: 34 pass. Form: `tests/splat-capture.test.mjs` 4 pass; `cargo test --release` in `native/form-capture` 5 pass.

## Occlusion, thermal, scope, hits

- **A bug found and fixed:** the depth proxy writes no colour. Anything the opaque pass drew before it (posters, shop fronts, a fighter) kept its colour behind a splat wall. The proxy now draws first.
  - Evidence: `occlusion-red-proxy.jpg` (the proxy painted red: it covers the plinth), `occlusion-before.jpg`, `occlusion-after.jpg`.
- **Thermal:** the long rifle's thermal lens opens and draws over the splat map (`splat-lens.jpg`).
- **Shots and hits:** tracers, muzzle flash and hit effects draw over the splat (`splat-roof.jpg`). Hits still read the Form surfaces, as the boxes and `surfaceOf` are unchanged.

## How it looks

Pictures in `side-session-notes/local_2c49a6ac-.../bl-splat-bake/`. `splat-*` is with `?splat=1`, `form-*` the same view with `?splat=0`:
- **Street level:** `splat-street.jpg`, `splat-street2.jpg`.
- **Roof:** `splat-roof.jpg`.
- **From above:** `splat-above.jpg`.
- **Thermal lens:** `splat-lens.jpg`.

What is good:
- From roof height and above, the arcades, lit windows and wet street read well, and the night light is softer than the Form look's.
- Fighters, props and dressing sit in it correctly.

What is weak:
- **Walls closer than about 2 m smear into vertical streaks.** The nearest capture views were 2.2 m apart at 1024×576.
- **The outer faces of the four rows** were seen only from the overview ring, so they are soft from outside. Players are never there.
- **The splat's stone and plaster are darker and cooler than the Form look's** lightmap (exposure 3.6 in the capture).
- **A few specks remain in dark arcade corners.**

## What would let it be the default

1. **Run the stall check on a quiet machine** (load under 8 throughout). Every headed run here had other GPU and CPU work beside it.
2. **If it still stalls, try a smaller whole set.** Retrain with `--max-splats` around 500–700k (half the training time), or thin harder and retrain the gaps.
   - The stand-in's 108k tree passes, and the stall grows with the whole set.
3. **Spark options worth an A/B on a quiet machine** (`&splatOpt=`): `minSortIntervalMs`, `lodRaycast`, `numLodFetchers`, `enableDriveLod`.
4. **For the near-wall streaks:** denser close views (spacing 1.5 m, 1280×720) and 64 spp. That is about 4 h of capture on this machine.

Then set `SPLAT_BY_DEFAULT = true` in `breakline/main.js`. `measure.mjs` follows it.

## Commands

```bash
# Form (~/Projects/form-studio-levels, branch claude/game-levels); native/form-capture: cargo build --release
node --experimental-strip-types scripts/splat-capture.mjs <game>/assets/breakline/form/nuapple.level.json <cap> \
  --looks=<game>/tools/breakline/splat/nuapple-looks.json --native=<form-capture> \
  --samples=40 --passes=1 --exposure=3.6 --sky=2.5 --clamp=3
nice -n 15 node scripts/splat-train.mjs <cap> <train> --brush=<brush_app> --build-lod=<spark>/rust/target/release/build-lod \
  --steps=20000 --max-splats=1400000 --sh=1 --lod-sh=1 --name=nuapple \
  --min-alpha=0.06 --crop=-29,-0.3,-19,29,9.5,19 --to-spz=<game>/tools/breakline/splat/ply-to-spz.mjs --cluster-sh
cp <train>/nuapple-kept-lod.rad <game>/assets/breakline/splat/nuapple-lod.rad
```

- Brush 0.3.0 is `brush_app` from its release.
- `build-lod` is Spark v2.4.0's `rust/build-lod`, built with `cargo build --release`.
- Intermediates: the capture is 406 MB and the training PLYs about 1.4 GB. Keep them out of git.

## Measuring

```bash
node tools/breakline/splat/measure.mjs http://127.0.0.1:8990 <out> --query='map=nuapple&splat=1' --headed
```

```bash
node tools/breakline/splat/measure.mjs http://127.0.0.1:8990 <out> --query='map=nuapple&splat=0' --headed
```

Run the pair interleaved, at least twice each, and record `uptime`.
