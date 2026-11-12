# Beyond Eden — independent arena preview

Implemented November 12, 2026 against GitHub source commit `8d48db4855665537946622c68a08096a4b58a3fe`.

**This is a tested simulation/local-server foundation and a browser playtest client, not the completed production release.** It has not been compared with unpushed Lillypad work. Do not overwrite that directory or publish this as the finished game.

## Run without installing packages

Requires Node 20.18+ already installed. From the package root:

    node server/arena-v2-service.mjs --port 8788

Open http://127.0.0.1:8788/arena-v2/ . Start solo, or create a private room and open another browser window on the same computer to join it. The service listens only on loopback, so sharing the code over Discord does not make it reachable by remote friends. It stores no account credentials, runs no automatic jobs, and creates no paid resources. Stop it with Control-C.

The original repository can use `npm run arena:serve`, `npm run arena:test` and `npm run arena:check`. The standalone package has no install step.

## What is implemented

- A separate HTML/CSS/ES-module arena entry that does not import the showroom, shop, library, studio or old combined app.
- An authored graybox of the five named landmarks with roof platforms, stair approaches, a bridge, vault, ledge and low-ceiling practice area. Visual and collision boxes share one versioned schema.
- A deterministic 60 Hz simulation shared by solo and the local authoritative server. Work per call is bounded; elapsed time above the bound is discarded rather than causing a catch-up spiral.
- Ground movement, .45m step assist, crouch clearance, jump buffer, coyote time, collision-checked vault/mantle, timed hang, short shimmy, drop, manual bail/recovery and exploration retry.
- Exploration does not start a hunt. Everyone readies at the bell; only the leader can start a three-second countdown. Disconnecting during countdown cancels it.
- Eight shared page claims, an eight-page escape gate, individual escape/capture, spectator camera following a survivor, and run completion when no active survivor remains.
- Watcher routing around obstacles and on authored stair/roof links. Walls and ceilings obstruct capture and flares. The Watcher cannot be killed.
- Three flare charges: two loaded plus one reserve; reload and shot cooldowns; brief repulsion. Camera movement settings do not change authority hit tests.
- First/third-person cameras, third-person collision pull-in, aim zoom, optional motion/sound, light/standard assistance, touch joystick/buttons, keyboard and drag-to-look or pointer lock.
- Loopback-only private rooms, at most six participants, opaque demo tokens, sequence validation, request limits, origin/host checks, idle expiry and static path protections. Production startup explicitly refuses.
- Read-only in-page frame-time/draw-call counters and QA inspection. Explicit disposal of renderer resources/listeners on exit. Material removal on participant churn.

## Important differences from the final plan

- Physics are a swept/substepped AABB character hull with a kinematic fall state. There is **no Rapier implementation, articulated ragdoll, momentum-preserving joint simulation or authored get-up animation** yet. Procedural body posing is a readable placeholder, not retargeted production character art.
- The course is graybox architecture, not the complete existing forest/model set. Existing Eden characters/accounts are not carried into it. The selected display name is only a temporary demo identity.
- Shared play uses HTTP polling on the same computer. There is no WebSocket transport, client prediction/reconciliation, durable room lease, restart recovery, database or verified production identity adapter. The simulation's checkpoint API is for trusted tests/integration, not user-controlled input.
- Network gaps under the demo session TTL retain the bearer in that tab. Input stops after 0.4 seconds without fresh intent. Explicit leave or expiry removes the demo session. Browser reload/server restart loses the session. This is not the final account-bound reconnect flow.
- Solo pauses in menus/background tabs; shared authority continues. Local simulated clocks advance only while the process is executing. Laptop sleep suspends the whole local server.
- No party chat UI, complete control remapping, real animation library, foot/hand IK, authored tension/audio waves, material footfalls, full motion-setting matrix, final mobile polish or production-grade checkpoint lease is claimed.
- Aim assistance currently adjusts yaw near the Watcher; authority still checks line of sight before a hit. It is not a fully tuned accessibility lock-on implementation.
- The legacy combined showroom/night experience is preserved. `/arena/` and `/showroom/` aliases and a link in the existing night menu are additive. Legacy night links have **not** been redirected before regression tests.

## Verification

`node tools/arena-v2/check.mjs` runs module syntax checks and 40 tests covering simulation, input validation, lifecycle, movement, steps, elevated Watcher navigation, flares/cover, checkpoint determinism, transport pulse/state handling, six-player room APIs, rate limits, and static file security. Four existing `server/world.test.mjs` tests also pass.

The browser smoke script is `tools/arena-v2/browser-smoke.py`. It requires an existing Python Playwright installation and Chrome. On macOS, set `CHROME_BIN=/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` before running it. The script starts an isolated local service, checks solo movement/menu/bail, independent resource loading and two-browser room joins, then stops the service. It does not install anything or touch production.

**Browser rendering and visual interaction were not verified in the build environment.** Chromium launch failed because local Unix sockets were disallowed; the separate browser could not reach the executor's isolated loopback listener. No screenshot, mobile/device, six-browser stress, 10-minute route, 30-minute endurance, FPS or production claim is made. The counters are instrumentation, not measured performance results.

## Next integration sequence

1. Verify Lillypad's current source and make a backup/versioned checkpoint. Compare this patch to the exact local code. Preserve account data, studio features and uncommitted changes.
2. Run the smoke script and manually traverse the course on Lillypad and a named mobile device. Record viewport, preset, browser, frame-time percentiles and resource counts. Fix playability before adding art.
3. Select and pin Rapier only after comparing the swept-hull reference. Add articulated bail physics and collision-safe settle/get-up. Preserve shared root authority and test six simultaneous falls.
4. Retarget one verified free animation family to the real Eden rig. Implement first-person hands, foot planting, ledge hand contacts and per-avatar-size checks. Do not infer free clip coverage from a paid catalog.
5. Load existing landmark models and forest assets against measured collision, then author fair ground/roof Watcher paths, tension waves and visual/audio warnings. Keep page routes reachable at every quality level.
6. Reconnect the production session/character schema from Lillypad's real social service. Verify hosting eligibility and current billing without creating new paid services. Implement WebSockets, versioned messages, prediction/correction, room ownership leases and additive checkpoint storage.
7. Test reconnection, server replacement, stale owners, late joins, chat, six-person full runs, showroom regressions, loading failures, extended play and rollback.
8. Publish an isolated preview only with appropriate authorization; promote the same verified frontend/backend package once all gates pass. Do not present a static solo build as hosted multiplayer.

## Source safety

No existing accounts, schedules, environment variables or deployed sites were modified. No automatic source merging or release is performed. The integration patch is tied to the baseline commit above; check it before applying. The standalone package deliberately omits the existing showroom's large assets and private/local source.
