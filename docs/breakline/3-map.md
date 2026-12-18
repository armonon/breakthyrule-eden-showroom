# 3 · The Nu Apple map

A small original arena: a fairground street from Nu Apple cut down into clean, readable blocks. It becomes the default map; the Proving Hall stays.

Look at: `breakline/arena.js` (everything solid is a box; `layout`, `buildArena`, `movementWorld`, `navGrid`), `nu-apple-life.js` (the NU APPLE gateway, neon blades,
shop names), `night-layout.json` and `assets/night/` (landmark models), `assets/look-pilot/` (cobble, wall, planks), `assets/world-props/`, `docs/look/landmark-rooms.md`.

1. Map choice: `settings.map` (`nuapple` default, `hall`), a menu row, `?map=` for one visit. Make `L`, `arena`, `nav` and `holds` switchable in `main.js` without a page reload and free the old one's GPU memory.
   `ctx.L`, `ctx.arena`, `ctx.nav` and `game.nav` must follow. Same fields for every map (`boxes, barriers, spawns, landings, pickups`), so other parts don't care which is played.
2. Layout first, as plain blocks, about 54 × 34 m and point-symmetric: an open main street in the middle, a covered arcade on one side, a raised walkway (about 3 m) on the other, turned about the centre for the other half. Steps and
   vaultable blocks up to the walkway in at least two places per half. Cover at 1.1 m (crouch, vault), 2.6 m (full) and 3.5 m (climb). No sightline longer than about 30 m from a bay; no spot sees both bays; every route to the
   flag has cover within 6 m. `maps.js` should contain a small `audit(L)` that measures symmetry, longest sightlines, reachability of pickups and gaps narrower than 1 m; run it in a Node test `tools/breakline/map.test.mjs`.
3. Boxes above head height (arcade roof, walkway) need `minY > 0`. Make `movementWorld`, `rayBoxes`, `floorAt` and grenades right for them (the shared movement takes a bottom: `W[5]` in walls, `bottom` in surfaces). `navGrid` belongs to part 5: only make it ignore boxes whose `minY` is over 1.9 m.
4. Balance: play ten bot matches with `breakline.start` and `.tick()` in a script; each side wins between 40 and 60% of rounds, most rounds last 40–110 s, all pickups get used.
5. Dress it: cream plaster, dark cobble, brass edges, a few neon signs with Nu Apple's own shop names, the lit NU APPLE gateway over the flag, bunting and bulb strings, shop fronts as walls. Night sky with a warm glow. The Moon Temple behind one end and the Observatory
   behind the other, outside the walls, as scenery only (they can be drawn once into cheap cards if heavy). Launch from rooftops at each end. Keep it calm where people fight: decoration above 3 m, plain surfaces at body height, so fighters stand out.
6. Merged by material, textures small and shared, everything static frozen. Under 150 draw calls and 400k triangles for the map; loaded before START.

Done when: the map is the default, the hall still works, the audit and the balance script pass, `floorAt`, vaulting, climbing, grenades and bullets behave at the walkway and arcade, and pictures from both bays, the street, the arcade, the walkway and above look finished.
