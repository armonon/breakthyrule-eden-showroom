# Break Thy Rule · Eden: critical review

17 December 2026. The bar is a shipped top-tier game: 10/10 means it would hold up next to the best of its kind. Sources:
- **Measurements:** every mode in headless Chrome, with the frame cap off and a CPU profile (`tools/performance/all-modes.mjs`).
- **Code reviews:** three independent reviews of the code (core and movement; each mode; delivery, servers and phones).
- **My own checks:** I verified every fix listed below in a browser or by tests.

One caveat on the numbers. The Mac was heavily loaded throughout (load average 20–58), so frame timings are pessimistic and noisy. They are good for comparing modes with each other, not as absolutes. Sizes, request counts and bugs are exact.

## Scores

| Area | Score | Why |
|---|---|---|
| **Overall** | **6 / 10** | Ambitious and full of real systems (motion matching, parkour, ragdolls, deterministic sims shared with the server, 86 post styles, six modes). It is held back by load size, a few modes that feel unfinished, and code that is hard to maintain. |
| Load time and size | 4 | Eden loads 15.6 MB and 460 requests before play, with about 25 s to ready on this machine. Its 149 scripts (6.9 MB raw, 2.1 MB gzip) are unminified. That includes 1.7 MB of character mesh stored as JavaScript and a 397 KB icon library used for 43 icons. COWNinja needs 57 MB before it can be played. |
| Frame rate in play | 6 | BREAKLINE is excellent: work under 6 ms for 95% of frames. Eden and the expedition are acceptable, with 5–8 ms median work but long spikes while streaming. Thy Valley spends two thirds of its time uploading buffers. COWNinja ran at 31 fps with 24 ms of work. |
| Stability | 6 | One error in Eden's frame loop stops the game. The Free World stopped for good after any one error (fixed). The server could be taken down by one bad message (fixed). |
| Security (servers) | 5 → 7 after fixes | **Before:** anyone could take over a guest's connection, anyone could wipe the shared Free World, and the game server served `.git/`, `tools/`, `docs/` and `node_modules/`. **Fixed:** all three. **Still open:** session tokens are stored in plain text, and live play depends on a laptop being awake. |
| Game feel | 7 | Movement is the strongest part. It has coyote time, a jump buffer, momentum, wall runs and free climbing. The weaker points: jump assist bends jumps without showing it, and the half-second skid when you stop sprinting can read as lost control in a shooter. |
| Visual quality | 7 | Good lighting, AgX tone mapping, TAA and baked light, and the Valley and the Orchard Court look polished. The best art (the look pilot's scanned props and furnished rooms) is hidden behind `?look=pilot`. Three different crowd systems in Nu Apple draw people at different quality levels. |
| Phones | 5 | There are touch controls in every mode, but phones download the same 6.9 MB as desktop. The touch stick is 8-way, not analog. Four modes ignore a lost graphics context. BREAKLINE tells touch players they need a keyboard. |
| Code health | 3 | `app.js` is 162 KB, with a 5,105-character line, and `combat.js` and `battle-arena.js` are around 200 KB each. Nu Apple has two crowd and traffic systems and four walking grids. These are hard to review and easy to break when merging. |

## The modes

| Mode | Speed | Stability | Complete and fun | Note |
|---|---|---|---|---|
| BREAKLINE | 8 | 8 | 7 | The best engineered mode. Now has real characters, guns, the Nu Apple map, smarter bots and the thermal scope; online is in progress. |
| COWNinja | 5 | 7 | 8 | The most complete game (title, briefing, checkpoints, ratings). Heavy: 57 MB, and 31 fps here. Retry reloads the whole page. |
| Thy Valley | 6 | 7 | 7 | A deep, original simulation. After time away it can take up to 25 s to catch up before play starts. |
| Orchard Court | 6 | 7 | 7 | A rich basketball simulation, with no practice mode for its many moves. |
| Eden showroom | 5 | 6 | 7 | Lots to find, but the heaviest page by far. |
| Beyond Eden expedition | 4 | 6 | 5 | It sends player positions as 8 HTTP posts a second instead of over the socket, and can't be reached from the start page. |
| Free World | 5 | 5 → 7 | 3 | A test room more than a mode: no goal, no title card, and until today a developer readout as its HUD. |

## Measured per mode (desktop, heavily loaded Mac)

| Mode | Ready | Before play | Work median / 95% | Draw calls | Costliest |
|---|---|---|---|---|---|
| Eden | 25.5 s | 15.6 MB | 7.9 / 12.5 ms | 396 | decoding model textures on the main thread |
| BREAKLINE | 0.7 s | 1.6 MB | 5.5 / 8.3 ms | 166 | three.js drawing |
| COWNinja | 26.5 s | 57.1 MB | 24 / 37 ms | – (WebGPU) | uniform writes per object |
| Thy Valley | 6.5 s | 3.2 MB | 12.2 / 27.8 ms | 61 | instance buffer uploads |
| Free World | 22.4 s | 3.7 MB | 2.8 / 10 ms | 89 | texture decoding, raycasts |
| Expedition | 30 s | 6.5 MB | 4.2 / 15.1 ms | 304 | texture decoding |

## Fixed in this pass (commits on `claude/game-optimise`)

1. **Game server:**
   - Guests are now known only by a keyed hash, so nobody can kick or impersonate another guest.
   - `.git/`, `tools/`, `docs/`, `node_modules/`, `reports/`, `AGENTS.md` and any dot path are no longer served.
   - Rate-limit entries are cleaned up.
   - A bad live message can't stop the server.

   Tested: every private path returns 404, the live socket shows only the hash, and 89 server tests pass.
2. **Free World:**
   - Nobody can wipe a shared world any more. Local checks turn wiping back on with `EDEN_OPEN_WORLD_RESET=1`, and a new test covers the refusal.
   - The FPS and draw-call readout only shows with `?debug`.
   - One bad frame no longer stops the world for good.
3. **Eden:** the six look-pilot scripts (about 245 KB) load only with `?look=pilot`. Tested both ways.
4. **Bots:** they re-plan routes when a landmark is cut down, not only when the number of walls changes.
5. **Thy Valley:** each frame uploads only the instance slots in use, from buffers marked as changing. The machine was too loaded to measure the gain, so it is not claimed.
6. **Orchard Court:** the shadow pass no longer allocates every frame, and always restores every mesh even if drawing fails.
7. **Versions:** the Free World's scripts now get content-hash versions, so a deploy can't mix old and new files.
8. **Eden, from before:** the amphitheatre and the black-box valley answer height checks cheaply when you're far away, parkour reuses one probe vector, and the Rain lesson's broken book link is replaced.

## What to do next, in order of value

1. **Cut the boot.** Store the 1.7 MB character mesh as binary and fetch it when first needed. Replace the 397 KB icon library with the 43 icons used. Load combat, the match and Nu Apple's life only when the player goes Beyond.

   Expected gain: about 3 MB and several seconds less before play, more on phones. Effort: medium.
2. **Bundle and minify per page** in the Netlify build.

   Expected gain: 175 files become a handful, with 40–50% fewer bytes. Effort: medium.
3. **Real long-term caching.** Netlify can't cache on `?v=`, so every repeat visit makes about 200 revalidation requests. Hashed file names plus `immutable` headers would make that 0.

   Effort: medium.
4. **Guard Eden's frame loop.** Each subsystem should be switched off after its first error instead of freezing the game.

   Effort: medium.
5. **Host the game server properly.** The Dockerfile exists; put it on a small server with a volume, so live play doesn't depend on a laptop. Also hash session tokens at rest.

   Effort: medium.
6. **COWNinja:**
   - Compile its shaders behind the loading bar.
   - Make the police lights and searchlights fade, not appear and disappear. Weigh this against their constant cost.
   - Make retry a soft reset, not a page reload.

   Effort: small to large.
7. **Free World:** add a title card, a goal and a loading bar. Sync only the chunks that changed, and keep local edits when a pull lands mid-change.

   Effort: medium.
8. **Phones:**
   - Make the touch stick analog. The hook already exists.
   - Serve phones a lighter set of scripts.
   - Handle a lost graphics context in every mode.
   - Show BREAKLINE's touch controls instead of "needs a keyboard".

   Effort: medium.
9. **Feel:**
   - Show a small cue when jump assist bends a jump, and turn it off while aiming.
   - Shorten the sprint skid to about 0.25 s.

   Effort: small.
10. **Code health:** format and split `app.js`, `combat.js` and `battle-arena.js` in one agreed commit. Merge Nu Apple's two crowd systems into one.

    Effort: large.
