# 5 · Smarter bots

Make the seven bots feel like a team worth beating.

Look at: `breakline/bots.js` (decisions 10 a second, aim every tick), `arena.js` `navGrid`, `main.js` `botTick`, `battle-arena.js` (cover, flanks, `climbPlan`) for ideas.

1. Heights: `navGrid` gets levels and links: steps, tops of climbable blocks (up to 3.5 m) and walkways (`minY` over 1.9 m means you can pass beneath), links for jump, vault, climb and drop with costs. `botTick` carries a
   bot across a link with believable motion and time (as slow as a player), never teleporting. Keep the interface (`path, clear, free, cell`) and work for any `layout()`; another map is being built now. Path cost under 1 ms, at most two searches a tick.
2. Roles per round, dealt from the situation: anchor, two lanes, roamer; after a loss the team changes its plan. A small shared blackboard per team: seen enemies with age, who covers whom, called targets.
3. Fighting: peek and return to cover, shoulder-peeks, retreat when shields break, focus the same target with a delay, trade a fallen mate, pre-aim corners where someone was last seen, weapon choice by distance, thrust and slide to
   dodge, charge and melee close up, frags to flush cover (never at mates' feet). Suppress a position for a moment, not for ever.
4. Flag: one runs, others escort ahead and beside; defenders cut the carrier's route, not his back; at low time the side behind must act.
5. Being fair: no sight through walls or beyond 170° of view, reaction and aim by difficulty (easy, normal, hard, and a new `expert`), sound heard with an error circle. No perfect tracking; misses look human.
6. Never stuck: detect no progress for 1.5 s and replan, then side-step; no two bots in one doorway jam.
7. `tools/breakline/bots-sim.mjs`: plays 40 matches without drawing and prints win share per side, round length, kills per weapon, flag rounds, share of time stuck, longest tick. Mirrored teams must land within 42–58%; stuck time under 0.5%; difficulty order must show (hard beats normal, normal beats easy).

Also run the full-match check at least 5 times: a tick must never loop without end.

Done when: the simulation meets those numbers on the Proving Hall and on a test layout with a 3 m walkway; pictures or a short state log show a climb, an escort, a cover peek; average decision cost for seven bots under 1 ms a tick.
