# 7 · Online 4v4

Starts once parts 1–6 are merged, from the merged `claude/breakline-complete`.

Look at: `server/hoops.mjs` + `hoops-sim.js` + the online client in `hoops-game.js` (one simulation shared by page and server, seats, bots in empty places), `server/eden-server.mjs` (how `t:'hoops'` is wired and limited),
`server/expedition-runtime.mjs` (the shared movement running in Node), `server/ruins.test.mjs` (test style).

1. Extract the simulation from `main.js` into `breakline/sim.js`: fighters, weapons, grenades, smoke, pickups, flag, rounds, bots. No THREE, DOM, sound, wall clock or `Math.random` (seeded generator; the same seed and inputs give the same match). The page turns its events into pictures and sound. Offline play uses the same file and must feel and measure the same.
2. `server/breakline.mjs` in the pattern of `createHoops`: rooms, join/leave, 60 Hz steps, snapshots 20–30 a second, bots fill empty seats and take over for someone who leaves, idle removal, room and message limits. The server owns movement, hits, ammo, pickups, score. Validate every number in every message.
3. Client `breakline/net.js`: join from the menu ("ONLINE", clear state when the server can't be reached; solo must always work), own-movement prediction with replay of unanswered inputs, others drawn about 100 ms in the past, hit confirmation from the server, lag compensation up to 200 ms on the server.
4. Hook up in `server/eden-server.mjs` with as few lines as possible. Only local servers for testing, on a free port you choose; never touch the running game host or port 8796.
5. Tests `server/breakline.test.mjs`: determinism, whole match, cheating inputs (speed, fire rate, ammo, aim NaN, floods), join/leave/rejoin, 8 people, bots filling, bandwidth per player under 25 kB/s. Plus `tools/breakline/online-check.mjs` with two browsers playing a round at 80 ms simulated delay.

Done when: the tests pass, two browsers finish a round together, solo is unchanged in the full-match check, and server load for one full room is under 10% of a core.

## Added after parts 1–6 were merged

- Before changing anything, run `check.mjs` twice, `feel-check.mjs` and `bots-sim.mjs --only=nuapple --matches=20` and keep the numbers: solo must match them at the end.
- Simulation now also lives in `thermal.js` (smoke clouds, sight through smoke, scoped fighters, glints), `story.js` (side swap, overtime) and `feel.js` (recoil, spread, click buffer).
- The side swap changes `TEAM[t].side` and reverses the layout's lists. That is module state and would leak between rooms on a server: side must belong to the match.
- The player moves with `createExpeditionController`, bots with `moveBot`; `game.botSeat` (set by `breakline.autoplay(on)`) puts a bot in the player's seat.
- Cap lag compensation at 200 ms. The static site has no server: say so clearly in the menu, and never let solo depend on one.
- `thermal.js` and `bots.js` may still be getting polish on other branches: keep edits there small and in place.
- Test determinism on both maps (`nuapple`, `hall`), and run `node --test tools/breakline/map.test.mjs` as well.

## As built (part 7)

- `breakline/sim.js` is every rule (`createSim`): no THREE, DOM, sound or `Math.random` (one seeded generator, `game.rng`); `TEAM[].side` is not read by it (`game.side`, `game.swapped` belong to the match; `story.js` keeps a page-only mirror for the arena's look). It reports through `hooks` only; `main.js` turns events into pictures and sound. New events beyond the table above: `figure(kind,f,…)` make/remove/revive/hit/kill, `hurt`, `medal`, `feed`, `announce`, `count`, `flag(kind,f)`, `launch`, `recharge`, `kit(f,kind,x,y,z)`, `melee`, `reload`, `nade`, `bounce`, `pickupAdd/Gone/pickups/pickup`, `snd`. `shot` has a fifth argument (hit a wall), `smoke` a fifth (cloud index).
- `breakline/sim-move.js` builds the player's controller (page and server). `breakline/net-wire.js` is the wire format (inputs, fighter rows, events) used by both ends.
- `server/breakline.mjs` (+10 lines in `eden-server.mjs`): rooms (6; 8 people each; 48 in all), 60 Hz, a snapshot every 3 ticks with per-person row compression, inputs one a tick with a queue (folded when it grows past 3), a message ≤ 2 KB, 80 messages/s. The server checks the page's predicted position and sends the controller state only when it drifts (> 25 cm at once, > 6 cm once a second).
- `breakline/net.js` (fetched on ONLINE only): prediction through `sim.predictTick` (movement and the kit's moves, no damage, no events), reconciliation by restoring the server's state and replaying unacknowledged inputs, others drawn 6 ticks (100 ms) behind, own shot sound and recoil at once, hits and ammo from the server. Lag compensation: the page sends the tick it was looking at; the server rewinds enemy poses by at most 12 ticks (200 ms).
- Checks: `node --test server/breakline.test.mjs` (determinism on both maps, whole matches, cheating inputs, floods, 8 people), `node tools/breakline/online-check.mjs <out> [--delay=80] [--secs=190]` (two browsers, own server on a free port).

## Movement under load (added later)

- One input is one step of that person's own, on both sides. The server no longer steps a person once per room tick with whatever input is
  there (the last keys again when none had come, several folded into one when they bunched up): `sim.js` `humanTurn` asks `f.feed` before
  each step, and `server/breakline.mjs` `feed` hands over the next input the page sent, up to `LIMITS.perTick` a tick, each costing a 60th of a second of
  wall time (at most `LIMITS.credit` saved up, so nobody outruns the clock). A page that is late is waited for; only after `lateMs` (1 s) of silence is the body stepped with no
  keys. Inputs that arrive while a person is not stepped (dead, flying from the bay) are dropped and acknowledged. Alone `f.feed` is unset and
  nothing changes. Test: "uneven inputs and late server ticks" in `server/breakline.test.mjs`; load in the browser check:
  `online-check.mjs --throttle=4 --busy=4`.
- A stalled server catches up on up to a second of room time (`LIMITS.catchUp`) and keeps up to `LIMITS.queue` inputs (five seconds),
  so a stall no longer drops inputs; right after its own stall it reads the waiting messages before it takes any page as silent. New inputs in order and within real time are not counted against the message rate (a busy page
  sends them in bunches); the page sends once per frame and keeps ten seconds of unacknowledged inputs to replay.
- Every correction carries a number (`y.k`) and the page sends back the last one it took (`k` on its inputs). The server compares only
  positions the page worked out after that correction; before, every input still in flight on the old course set off another correction,
  one after another for a whole round trip. Each correction says why (`y.w`: miss, drift, quiet, drop, ahead, join, reset), counted in
  `breaklineNet.why`.
- A rematch numbers inputs from 0 again on both sides (the server used to keep the old count and pass over the new inputs).
- Inputs numbered ahead of real time (counted from the welcome of that match, after which the page numbers from 0, with a second's grace) are never queued or run, so the long queue
  and the credit (which may cover whatever waits in the queue) cannot be used to outrun the clock.
