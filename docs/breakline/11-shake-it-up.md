# SHAKE IT UP

A BREAKLINE map with rules of its own (menu, Map; `?map=shake`). One building that will grow to six storeys, each a map
in itself, stacked. Three stand today; the red steel above them is where the next three go.

## The rules while you are on it

- **No shields.** 100 health. A head shot does 1.9 times the damage but does not kill outright.
- **Everything breaks.** Walls, floors, piers, stairs, shelves, roofs. Only the street itself, the outer walls, the two
  launch bays and the steel frame stay. Bullets are slow at it (dozens for a hole you can drop through), a shotgun takes
  a few shells, a frag or the **DOWNBEAT** hammer one go. Whatever loses its support falls, hurts who is under it and lies there as
  rubble you can climb. Every match starts with a new building (after five minutes with sixteen in it, nine tenths still stand).
- **SHAKE meter.** Breaking things fills it (and time, slowly). Full: a warning, then a quake that brings down whatever is
  already weak, then it starts again. So a match gets rougher the longer and louder it goes.
- **Free for all.** You and fifteen bots, everybody against everybody. Fall and you are back in 2.5 s, somewhere clear and
  away from the others, safe for 1.2 s, with a random gun. First to 20, or the most after five minutes. No teams, no flag, no
  pads, and the launch bays stay shut. You wear the first side's colours, everybody else the second's (`TEAM` in `arena.js`).

## The plan of the building

Half is drawn, the other half is the same turned about the centre. Heights follow one ladder, so you can read a jump:

| Height | What it is | How you get up |
|---|---|---|
| 1 m | counters, low crates, sofas | vault |
| 2 m | crate, shelf | clamber |
| 3 m | market deck, half landing | two moves |
| 6 m, 12 m | the next floor | stair, crates, deck, light well, spring; to the hotel: the second stair, the crate on the pavilion's roof, a spring |

Gaps are 1.5, 3 or 6 m to go with it: a step, a running jump, a jump you need a spring or thrust for. A storey is 6 m
floor to floor with a .5 m slab.

Up: the long stair, the crate stack, the deck and its crate, two springs, the edges of the light well. Down: any of those, or
the floor. The hotel's well is wide open: a jump down lands on the bridge.

## The six storeys

1. THE STREET (built) 2. THE EMPORIUM (built) 3. THE HOTEL (built): rooms, corridors and thin walls to shoot through, a lounge, a bar 4. BATHS: tiled pools, water that runs
out through a broken floor 5. PRINT WORKS: heavy presses that fall through everything below 6. ROOF GARDEN: open sky, long
sight lines, greenhouse glass. Add one in `shake-layout.js` (`STOREYS`, `built: true`, its fills between `k * PITCH` and the
next); world, view, bots and HUD take the number of storeys from there (the layout returns their heights as `floors`).

## Keeping it at 60

What was done for sixteen people: what holds the building up is kept up to date from the cells that changed (`sup` in
`shake-world.js`) instead of being worked out for half a million cells again; the bots' ways are worked out at match start
(`nav.warm`), one search a tick; whoever is behind a wall or a floor is neither posed nor drawn (`sees` in `shake-view.js`),
which leaves about 240 draw calls and 380 thousand triangles where all sixteen would be 340 and 990; the sun's shadows are
drawn every second frame; no death replay. Measure with `shake-shots.mjs --only=cost`.

## Files

| File | What |
|---|---|
| `breakline/shake-world.js` | the breakable grid (.5 x .25 x .5 m): damage, support, falling groups, boxes for the shared movement, walking grid for bots. Pure |
| `breakline/shake-layout.js` | the three storeys, pickups, springs, lamps |
| `breakline/shake-sim.js` | the rules, the quake, falling masses, DOWNBEAT, springs. Pure, seeded |
| `breakline/shake-view.js` | drawing: 72 block meshes rebuilt as they change, one shader, lamp light in a 3D texture |
| `breakline/shake-feel.js` | chunks, dust, sound, the meter; and, on every map, the bigger sparks and the body wobble |

`L.boxes.world` is how the rest of BREAKLINE meets it (`arena.js` passes rays, floors and grids on). The map is `solo`: online
rooms never pick it, as broken cells are not sent over the wire yet.

Checks: `node --test tools/breakline/shake.test.mjs`; in a browser `node tools/breakline/shake-shots.mjs <out> [--only=street,hotel,down,board,over,cost,hole,hammer,fall,quake,play] [--phone] [--map=nuapple]`
(software rendering, so its frame times say nothing about a real graphics card).
