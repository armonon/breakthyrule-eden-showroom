# BREAKLINE baseline, 2026-12-18 (before the realism pass)

Phase 0 of [8-realism-plan.md](8-realism-plan.md). Code: `claude/bl-phase0-groundwork-f95155` at `bd2b6370`
(main as of `132dceef` plus the phase 0 tooling; nothing that draws changed). Map: Nu Apple (`?map=nuapple`, also the
default). Machine: the owner's Mac (Apple silicon, Chrome 159 headless on Metal).

## How trustworthy these are

No quiet moment came. Five sessions were testing at once (load averages of 100 to 380 between 17:10 and 18:20), and
throughout, beyond anyone's tests:

- four orphan headless Chromes from earlier runs (profiles `eden-cdp-LKXcIq`, `-VnzGP7`, `-dZ8L46`, `-h3rAKM`, 19 h
  to 6 days old; one renderer at about 100% of a core), left running at the owner's choice;
- a Codex renderer at about 100% of a core;
- from about 17:50, an LTX-2 video model (`ltx-2-mlx`, MLX) generating on the GPU. Load average does not show GPU
  use: the 18:20 runs started at a 1-minute load of 9 and still spent 65 to 95% of their time in native GL calls
  (`drawElements`, `uniformMatrix4fv`), with frame-time p95s of 80 to 100 ms. Those runs are listed but not usable.

Timing runs from 17:46 on went through the shared measuring lock (`measure-lock.sh`), so no two sessions' timing runs
overlapped; it cannot stop other work loading the machine. **Rows marked ✔ are the baseline**; re-measure the rest
when the GPU is free (no `ltx-2-mlx`, no other headless Chrome drawing) before comparing anything against them.

Note on resolution: BREAKLINE adapts its own pixel ratio (`adapt` in `main.js`), so the drawn resolution differs
from run to run (`pixelRatio` below). profile-frames turns off Eden's `edenQuality` only, not BREAKLINE's.

## `tools/breakline/check.mjs` (real frames, a 4v4 match from the bays opening, 600 frames)

`node tools/breakline/check.mjs <out> --query=map=nuapple [--phone]`. Desktop 1280×800 @1, phone 844×390 @2 with
touch. Work = the game's own time per frame (sim + pose + draw + HUD), ms. Calls and triangles per frame.

| run | when, load (1/5/15 min) | work avg | work median | work p95 | work max | gap p99 | frames > 20 ms | draw calls | triangles | pixel ratio |
|---|---|---|---|---|---|---|---|---|---|---|
| ✔ desktop | 17:40, 5.7 / 7.9 / 23.8 | 6.10 | 6.3 | 8.1 | 46.8 | 12.0 | 1 | 203 | 902 k | 0.8 |
| desktop | 17:47, 106 / 103 / 66 | 6.51 | 6.5 | 8.2 | 11.8 | 9.9 | 0 | 203 | 860 k | 0.8 |
| ✔ phone | 17:46, 120 / 105 / 66 (CPU load, before the GPU job) | 6.51 | 6.5 | 8.8 | 17.4 | 11.5 | 1 | 202 | 855 k | 1.0 |
| phone (GPU busy) | 18:21, 18 / 54 / 117 | 25.1 | 9.6 | 93.4 | 427 | 157 | 221 | 201 | 871 k | 1.49 |

Fighters posing (`breaklineBodies.stats()`): 1.6 ms a frame average on desktop (3.4 posed a frame, max 4.5 ms),
1.3 ms on phone (2.6 posed, max 6.5 ms). The armoured people load in 7.0 s (desktop) and 8.6 s (phone) on a quiet
machine. A whole match without drawing: 5 to 7 rounds, 1.4 to 1.8 s, worst tick 7.6 to 9.3 ms.

The only failing check is the existing `work95 < 8` line, which the match already sits on (8.1 to 8.8 ms): the realism
pass starts with no frame-work headroom by that measure.

## `tools/performance/profile-frames.mjs` (uncapped frames, CPU profile)

`node tools/performance/profile-frames.mjs <url>/breakline.html?map=nuapple <out> [--phone] [--secs=8]`, new in
phase 0: `bl-menu` (the menu over the map) then `bl-match` (a 4v4 from the bays opening, the player standing and turning
slowly, the bots fighting), plus `breakline.perf()` for the match. Desktop 1600×900 @2, phone 844×390 @3. Frame
times are rAF gaps (ms).

| run | when, load | phase | fps | median | p95 | p99 | worst | > 33 ms | draw calls | triangles |
|---|---|---|---|---|---|---|---|---|---|---|
| ✔ desktop (`--secs=4`) | 17:09, ~45 (CPU), GPU free | menu | 179 | 5.3 | 8.0 | 15.2 | 170 | 3 | 127 | 706 k |
| ✔ desktop (`--secs=4`) | 17:09, ~45 (CPU), GPU free | match | 119 | 7.9 | 14.8 | 26.6 | 33 | 0 | 191 | 967 k |
| phone | 17:56, ~340 | menu | 208 | 2.8 | 7.9 | 54.4 | 530 | 36 | 132 | 706 k |
| phone | 17:56, ~340 | match | 117 | 7.4 | 15.9 | 44.9 | 294 | 14 | 202 | 889 k |
| desktop | 18:20, 9 / 59 / 122, GPU busy | menu | 46 | 6.2 | 91.9 | 189 | 231 | 63 | 131 | 706 k |
| desktop | 18:20, 9 / 59 / 122, GPU busy | match | 52 | 9.7 | 83.9 | 174 | 330 | 48 | 207 | 961 k |

`breakline.perf()` in the ✔ desktop match: work avg 8.79, p95 15.8, max 28.3 ms; 211 calls, 873 k triangles,
105 programs, 468 geometries, 120 textures, pixel ratio 1.0 (the desktop profile draws at 1600×900).
A desktop run at 17:48 (load 115 rising to 377) never finished its first phase (watchdog after 7 min); one at 17:58
(load 325 to 380) ran without the armoured people loaded and is left out.

Where the match's CPU time goes (✔ desktop, self time): three.js 50%, native GL calls 24%, `sim.js` 11%, `bots.js`
5%, `main.js` 4%, `character-motion.js` 1.5%, `bodies.js` 1.2%, `viewguns.js` 1.1%, `motion-match.js` 1.1%,
`thermal.js` 0.9%. Full profiles: `bl-match.json` per run (function, file, inclusive time, callers of GL calls).

## What to compare against later

- Desktop match work: median 6.3 ms, p95 8.1 ms at 203 calls / 0.9 M triangles (check.mjs).
- Phone match work: median 6.5 ms, p95 8.8 ms at 202 calls / 0.86 M triangles (check.mjs).
- Uncapped desktop match at 1600×900: 119 fps, median 7.9 ms, p95 14.8 ms, 191 calls, 0.97 M triangles.
- The menu draws the map alone: about 130 calls and 706 k triangles; a match adds about 70 calls and 150 to 250 k
  triangles (fighters, guns, effects).

Re-run the same commands (through the measuring lock, with `uptime` and a look for GPU jobs) on the same machine.
