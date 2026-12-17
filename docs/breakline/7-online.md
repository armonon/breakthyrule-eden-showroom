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
