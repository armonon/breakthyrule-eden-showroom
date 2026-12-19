# 9 · Splat spike (phase 1 of 8-realism-plan.md): findings and go/no-go

Written 2026-12-18. Machine: MacBook-class Apple M4 (10 CPU cores, 10-core GPU, 24 GB) — a mid laptop, the target.

## Verdict: conditional GO, with a much smaller budget than the plan assumed

- **Draw at most about 300k splats a frame on desktop.**
  - Use Spark's level of detail (`lodSplatCount`), built offline, so the file can hold 1–1.5M splats while only the nearest ~300k are drawn.
- **Phones draw the proxy mesh.** That was already the plan.
- **The bake path works end to end on Form's own native path tracer.** No three.js fallback is needed.
- **Fighters are hidden correctly behind splat walls by a depth-only proxy.** Thermal and the scope work.
- **The plan's 1–1.5M splats drawn at once does not hold 60 fps here:**
  - 1M runs at about 38 fps;
  - 1.5M and 3M stall for seconds while Spark sorts.

Phase 3 should go ahead only with these conditions:
1. Spark LoD capped at 250–300k, with the LoD tree built offline. Building it in the page took 19 s for 3M splats.
2. A sort-stall check in a real browser at display rate.
3. A cleaner capture than this test's (see "Bake quality").

## What was built (commit on `claude/bl-splat-test-2e9742`)
- **`?splat=<url>` in `breakline.html`.**
  - The import map points `three` at `breakline/vendor/three-global.js`, the page's own r187 re-exported as a module (made by `tools/breakline/splat/make-three-shim.mjs`). The game and Spark share one three.js.
  - Spark 2.4.0 (MIT) is vendored in `breakline/vendor/spark/`, with no CDN.
  - `breakline/splat.js` loads the splat with `splatAt` / `splatRot` / `splatScale`, plus `splatLod` and `splatStdDev`. With `splatProxy` (on by default), the map's boxes draw depth only. `breakline.splat()` reports stats.
  - `?aa=0` turns MSAA off.
  - Without `?splat` nothing changes, and Spark is never fetched.
- **`tools/breakline/splat/`:**
  - `skin-map.mjs`: test splats of an exact count over every Nu Apple box.
  - `spz.mjs`: SPZ v2 reader and writer.
  - `ply-to-spz.mjs`: Brush PLY to SPZ.
  - `bake-scene.mjs`: the Form capture, with nerfstudio `transforms.json`, first points, and the native or JS tracer.
  - `measure.mjs`: frame times, sort, memory and pictures, in headless Chrome on Metal.

## Frame times (desktop 1280×800, headless Chrome on Metal, uncapped, a bot playing; every run started at load average under 8)
JSON for every run: `side-session-notes/.../splat-test/runs/*.json`.

| Splats drawn | fps | median ms | p95 ms | p99 ms | frame work avg / p95 ms | sort round median / p95 ms |
|---|---|---|---|---|---|---|
| none (box map) | 141 | 7.2 | 10.1 | 14.2 | 5.6 / 8.4 | – |
| 74k (the Form bake) | 126 | 7.6 | 12.0 | 18 | 7.2 / 11.5 | 59 / 539 |
| 250k | 87 | 11.3 | 15.5 | 31 | 10.2 / 14.7 | – |
| 500k | 105 / 59 (MSAA / no MSAA, two runs) | 7.6 / 10.9 | 24.7 / 33 | 33 / 47 | 9.6 / 23.3 · 15.6 / 22.2 | 342 / 377–1059 |
| 1M | 38 | 25.1 | 40.3 | 63 | 24.8 / 34 | 700 / 2339 |
| 1M real trained (Spark's snow street) | 34 | 24.5 | 48.1 | 63 | 23.3 / 40.3 | 1011 / 2259 |
| 1.5M | 23 | 9.7 | 60 | 1284 | 23.4 / 48.3 | 1869 / 4189 |
| 3M | 11 | 7.7 | 141 | 3579 | 23.5 / 130 | 4636 / 6958 |
| 3M file, LoD 500k drawn | 55 | 6.0 | 33.9 | 140 | 14.4 / 23.1 | 958 / 1344 |
| 3M file, LoD 1M drawn | 36 | 8.3 | 47.1 | 739 | 19.2 / 36.1 | 915 / 2228 |

- **Real versus stand-in:** the real trained street (1M) costs the same as the 1M stand-in, so the stand-in is representative.
- **Where the cost goes:** most of it lands in the frame's own work (drawing), not only in the sort. Above about 1M, the sort round (GPU depth readback plus the worker's sort) takes seconds, and frames stall behind it.
- **MSAA:** turning it off did not help measurably here. Spark advises it off; keep `antialias:false` when the splat is on.

**Phone emulation:** 844×390 at 2× pixel ratio, CPU slowed 4×, on the Mac's GPU. A real phone GPU is far weaker, so this flatters the phone.

| Splats | fps | median | p95 |
|---|---|---|---|
| none | 38 | 25.9 | 39 |
| 250k | 38 | 25.5 | 36.4 |
| 500k | 17 | 35.5 | 99.5 |
| 1M | 13 | 64 | 160 |

Phones stay on the proxy, as the plan says.

**Memory** (resident, by process):
- The renderer goes from 570 MB (no splat) to 840–1050 MB with a splat.
- The GPU process stays at about 200–320 MB. Metal memory is not fully counted on macOS.
- JS heap: 200–320 MB.
- Spark's own GPU buffers are about 16 B a splat, plus 8 B for the order and readback: about 24 MB at 1M.

**Load** (local server, file cached):
- Splats ready in 1.3–2.7 s for 0.25–3M, with the page shown in about 0.9 s.
- File sizes (SPZ): 0.25M is 2 MB, 0.5M is 4 MB, 1M is 8 MB, 3M is 24 MB.
- Over the network, 1–1.5M is 8–12 MB. That fits behind the launch-bay countdown.
- Spark building LoD in the page took 19 s. Build it offline.

## Occlusion, thermal, scope
- **Occlusion is correct:**
  - The map's boxes, drawn depth-only, hide fighters behind splat walls: `skin1m-street.jpg`, `bake-occlusion-booth.jpg` (a bot behind the baked booth, legs hidden).
  - With the splat hidden, nothing of the map draws: `bake-proxy-only.jpg`.
  - Small dark seams show at box edges, where the proxy cuts splats that sit on the face. Phase 3 should inset the proxy by a few centimetres.
- **Thermal works:** the lens tints the splat, and fighters glow above cover and are cut by the proxy: `bake-thermal-scope.jpg`.
- **The scope overlay works** over the splat.
- **TAA:** BREAKLINE has none (it uses MSAA), so there was nothing to check.

## The bake path (Form Studio → Brush → SPZ → game), proved end to end
Form's code was not changed: it was run from links to its `app/` and `src-tauri/src/path_tracer.rs`. Form's own `node_modules` link points to a folder that is gone.

**Scene:** the Nu Apple boxes of the west street (x −14…−3, z −6…8), with materials (painted booth, brass cart, wood wagon, stone, clear-coated kiosk), a lamp on a post (an emissive panel) and a dim night sky. It uses game coordinates.

**Capture:** 150 poses on three rings (crouch, eye and rooftop heights), PINHOLE at 60° vertical, written as nerfstudio `transforms.json` with `points3D.ply` first points.

**Path tracer timings:**

| Tracer | Size and samples | Time per frame |
|---|---|---|
| Form native GPU (`path_tracer.rs`, wgpu on Metal, M4) | 1024×576, 128 spp, denoised | **3.1 s median**; 150 frames in **9.9 min** |
| | 1024×1024, 128 spp | 8.2 s |
| | 1024×576, 1 spp | 1.5 s (mostly the fixed per-call setup) |
| Form web tracer (`app/path-tracer.ts`, JS) | 1024×576, 16 spp, all 10 cores | 95 s a frame of throughput (620 s per frame per thread), at load 70–155 |

- **The native tracer refuses anything over 1024 a side or 128 spp,** so 1280×720 is not possible. 1024×576 (16:9) is the capture size.
- **The web tracer at 128 spp** would take about 13 min a frame, about 32 h for 150 frames. Not usable for capture.
- **`npm run test:render`** (Form's own check, tiny sizes) passes: 0.74 s.

**Brush v0.3.0** (Apple Silicon release, sha256 checked):
- 5,000 steps in 15.4 min, run while the machine was busy.
- Result: 74k splats, eval PSNR 31.0, SSIM 0.83.
- Brush keeps the nerfstudio poses as given, so the splat lands in game coordinates with `splatRot=0,0,0`. No transform was needed.

**Sizes:** PLY 16.7 MB → SPZ 2.1 MB with SH3, 1.0 MB with no SH (`ply-to-spz.mjs`). In the game it costs about 0.4 ms median (row "74k").

**Scaling to the whole map:** the test patch's surfaces are about 1/13 of the map's. At the same density, the full street is about 1M splats, which is why LoD capped at about 300k is the budget.

**Bake quality (for phase 3):**
- At 128 spp the night frames still have fireflies around the lamp. Brush learned some of that noise as texture (streaks on the booth: `bake-eye.jpg`, `bake-high.jpg`).
- The background was black, so far areas train dark.
- Fixes:
  - more light or several 128-spp passes averaged with different seeds;
  - a visible sky (`background` and environment);
  - masks or a far backdrop;
  - more views inside the lanes.

## Budget, in one line
Desktop: **≤ 300k splats drawn a frame** (Spark LoD, `lodSplatCount` about 300k, tree built offline), from a 1–1.5M file of 10–12 MB as SPZ. The proxy mesh is always drawn, for depth. Phones: proxy mesh only.

## Pictures
All in `side-session-notes/local_2c49a6ac-.../splat-test/`:
- **Stand-in splats over the map:** `skin1m-street.jpg`, `skin1m-above.jpg`, `s250-street.jpg`, `s250-above.jpg`, `s1000b-street.jpg`, `s3000-street.jpg`.
- **Phone:** `pbase-street.jpg`, `p250-street.jpg`.
- **The Form bake in the game:** `bake-eye.jpg`, `bake-high.jpg`, `bake74k-play.jpg`.
- **Checks:** `bake-occlusion-booth.jpg`, `bake-thermal-scope.jpg`, `bake-proxy-only.jpg`.
- **Form native renders:** `form-native-1024x576-128spp.png`, `form-native-frame20.png`.

## Not done / caveats
- **Fullerton Hotel lobby** (CC BY 4.0, by eggman): the site needs a login to download, so it was not used. Spark's own samples (snow street, valley) and the generated stand-ins took its place.
- **Headless numbers:** the frame numbers are from uncapped headless Chrome. A real browser at 60 Hz with vsync may hide or show the sort stalls differently. Check once in a visible window before phase 3.
- **Shared machine:** other sessions' headless Chromes were running: four orphans 1–6 days old, not started here, and left alone. Runs started only below load 8, but some rose to 11–20 during the run (see each JSON's `load`).
