# Landmark rooms and the models to generate

The plan for turning every night-district landmark into a place worth exploring, like the Moon Temple
(`eden-look-shrine.js`). The lore is already in game behind `?look=pilot` (`eden-look-lore.js`): a lectern at each door,
a room card and a secret card inside, and one souvenir per building (13 in the set). This file says what each building's
rooms should become, and which models we need to make for them.

**The theme:** every landmark is a palace kept from one American exposition, as recorded in The Daily Apple's
Exposition Chronicle (the fairs PDF at `assets/lost-eden/daily-apple/source/the-daily-apple.pdf`). They were all
meant to come down after one season. In Eden none of them did: the Moon Exposition is where the fairs went.

**How to make the models**
- **Look in the free library first.** Check `~/Projects/eden-asset-library` (Poly Haven, CC0). Poly Haven's furniture
  set (chandeliers, mirrors, clocks, candleholders, desks) is not downloaded yet and may cover several items below.
- **Otherwise generate them** with the landmark pipeline in `assets/night/SOURCE.md`:
  1. An SDXL design image (Draw Things, local).
  2. Modly with Hunyuan3D Mini Turbo (10 steps, octree 380).
  3. Decimate it.
  4. Give it a scanned material.
  5. Ship it with `tools/pipeline/optimize-landmark.sh`.
- **Triangle budgets:**
  - **Hero:** about 6k triangles, one or two per room.
  - **Prop:** 1–3k.
  - **Repeat:** under 1k, drawn instanced (seats, pews, pipes, bottles).
- **Prompts describe the style in words.** No archive photos as inputs, and nothing is a replica of a real object.
- **Each room also needs:**
  - one warm light that switches off when the player is far away;
  - collision boxes on `district.walls`;
  - for balconies and stairs, walkable surfaces on `district.surfaces`.

Already shared across buildings: the lectern (procedural), the souvenir relics (procedural), the Moon Temple's curtain,
and the hand-built models in `eden-look-models.js` (theatre seat, sunburst chandelier, ticket booth, the Attendant figure,
skull, hourglass, candle, dish, bronze capital). Pass your own materials to reuse them: the Playhouse seats, the Hotel's
chandelier and the Playhouse's ticket-taker's box can start from these.

---

## The Moon Temple · the Moon Exposition (built: `eden-look-shrine.js`)
Rooms: lobby and Attendant's booth, the house with its balcony, stage and wings, fly gallery, Chamber of Reflection.
Upgrades from procedural boxes to real models. **Done (December 2026):** all six below are now built by hand in
`eden-look-models.js` instead of generated; a generated model can still replace any of them later.

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Theatre seat, velvet with cast-iron sides | 84 (instanced) | 0.55 × 1.0 × 0.6 m | repeat | replaces the box seats |
| Sunburst chandelier | 1 | Ø 3.2 m | hero | brass rings with glass drops; keep the bulbs as emissive spheres |
| The Attendant's ticket booth | 1 | 2.2 × 2.6 × 2.1 m | hero | carved wood, brass grille, ledger on the counter |
| Skull, hourglass, candle, three dishes | 1 set | table-top | prop | for the Chamber of Reflection |
| Bronze pillar capitals with globes | 2 | Ø 0.9 m | prop | lily-work and pomegranates |
| The Attendant (character) | 1 | 1.8 m | hero | a figure in a uniform with a tally counter, always counting |

**All landmarks furnished (December 2026):** `eden-look-rooms.js` builds every model in the tables below by hand (procedural
three.js) and places it at run time. Generated models (Poly Haven or Modly) can still replace any of them later; the tables
stay the list of what each room holds. Not yet built: the Playhouse's under-stage machinery, the Palace of Mirrors'
delayed-reflection shader (the mirrors are plain silvered metal for now).

**From the fairs PDF, and two storeys (December 2026):** `eden-look-exhibits.js` adds each fair's scale model in a glass
case, a Chronicle placard (then and now), banners and placards with the PDF's place names, and fair pieces: a balloon over
the Hotel (Portland's Lakeview Terrace), festoon lights, roof trusses in the Campanile, the icicle fountain (New Orleans), a
tea house and aquarium (Omaha), an arcade (San Diego), a lagoon (San Francisco), a lattice tower and monument (St. Louis).
Five rooms have a walkable gallery with a stair: Hotel (grand stair, balustrade and newels), Palace of Mirrors (projection
booth), First Cathedral, Campanile (U-shaped, as the Main Building's galleries; the spiral stair is gone) and Organ Tower
(organ loft). Only New Orleans clearly documents galleries; the others are in the spirit of their halls.

## The Observatory · New York, 1853–54 (Crystal Palace, Exhibition of the Industry of All Nations)
Rooms: the **Instrument Room** under the dome; the **Keeper's Study**; a **Glass Gallery** of crystal-palace
fragments.

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Brass armillary sphere on a stand | 1 | Ø 1.6 m | hero | turns slowly; replaces the procedural rings |
| Brass refracting telescope on a mount | 1 | 3 m long | hero | |
| Keeper's desk with log book and lamp | 1 | 1.5 × 0.8 m | prop | |
| Cast-iron and glass palace fragments (column, arched panel) | 4 | 1–3 m | prop | smoke-darkened glass |
| Star-chart cabinet, map chest | 2 | 1 × 1.2 m | prop | |

## The Silent Playhouse · Chicago, 1893 (Midway Plaisance, World's Columbian Exposition)
Rooms: **The House** (seats and boxes); **Under the Stage** (trap room, machinery); **the Barker's Booth** at the
front.

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Folding theatre seat (seats down) | 60 (instanced) | 0.5 × 0.9 m | repeat | reuse the temple seat with a new material |
| Midway barker's stand with megaphone | 1 | 1.2 × 2.2 m | prop | |
| Stage trap lift, rope drum and counterweights | 1 set | 2 × 2 m | hero | for under the stage |
| Painted show banners (flat) | 4 | 2 × 3 m | — | canvas textures, no model needed |
| Ticket-taker's box | 1 | 1 × 1.8 m | prop | |

## The Hotel on the Hill · Portland, 1905 (Lewis and Clark Exposition, Guild's Lake)
Rooms: **The Front Desk** and lobby; **the Grand Staircase**; **a Guest Room** (the one on the missing floor).

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Hotel front desk with key board (pigeonholes and keys) | 1 | 3 × 1.1 m | hero | one hook empty |
| Bellhop's luggage trolley with trunks | 1 | 1.2 × 1.8 m | prop | |
| Grand staircase balustrade and newel post | 1 kit | modular 1 m | prop | stairs built procedurally, balusters as a model |
| Brass bed, washstand, wardrobe | 1 each | room scale | prop | for the guest room |
| Lobby armchair, palm in a jardinière | 4 / 2 | 1 m | repeat | |

## The Sunken Gardens · Seattle, 1909 (Geyser Basin, Alaska-Yukon-Pacific Exposition)
Rooms (outdoor): **The Still Water** (basin); **the Colonnade walk**; **the Geyser** (centre jet).

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Ornamental urn on a pedestal (exposition style) | 6 | 1.6 m | prop | the PDF shows the Agriculture Building's decorative urns |
| Bronze geyser nozzle and basin rim stones | 1 set | Ø 2 m | prop | the jet itself is a particle or shader effect |
| Garden bench, cast iron | 4 | 1.6 m | repeat | |
| Statues of fairgoers in period dress, in stone | 3 | 1.8 m | hero | the "crowd with no reflection" |

## The False Gate · San Diego, 1915–16 (Panama-California Exposition, El Prado)
Rooms: **The Arcade** (painted shopfronts); **the Gatehouse**; **the Other Side** (a lit El Prado stage set seen
through the arch at midnight).

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Tiled fountain, Spanish colonial | 1 | Ø 3 m | hero | blue and yellow tile |
| Shopfront props: awning, crates, painted sign boards | 6 | 1–2 m | repeat | |
| Ironwork lantern on a bracket | 6 | 0.8 m | repeat | |
| Gatekeeper's desk and turnstile | 1 | 2 m | prop | |

## The Palace of Mirrors · San Francisco, 1915 (Palace of Fine Arts, Panama-Pacific Exposition)
Rooms: **The Hall of Mirrors**; **the Projection Booth**; **the Lagoon Room** (a dark room with a floor of still water).

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Tall gilt mirror frame (baroque) | 10 | 1.2 × 3 m | prop | the glass is a delayed-reflection shader, one hero mirror |
| 35 mm projector, 1915 style | 1 | 1 × 1.4 m | hero | |
| Weeping-woman figures (in the manner of the colonnade planters) | 2 | 1.6 m | hero | original designs |
| Velvet rope stanchions | 8 | 1 m | repeat | |

## The Redwood Chapel · Knoxville, 1910 (Appalachian Exposition, Chilhowee Park)
Rooms: **The Nave**; **the Bell Loft**; **the Vestry** (the register with wet ink).

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Redwood pew | 10 (instanced) | 3 m | repeat | |
| Lectern bible stand and register | 1 | 1.3 m | prop | |
| Church bell with yoke | 1 | Ø 1 m | hero | |
| Wedding arch of dried mountain flowers | 1 | 2.5 m | prop | |
| Vestry wardrobe and robes | 1 | 2 m | prop | |

## The First Cathedral · Philadelphia, 1876 (Centennial International Exhibition)
Rooms: **The Choir** (hymn boards); **the Crypt Door** and the cornerstone; **the Bell Tower** foot.

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Hymn board with number plates | 2 | 0.8 × 1.4 m | prop | numbers as a canvas texture (the fair years) |
| Choir stalls, carved | 8 | 2 m | repeat | |
| Opened cornerstone box with 1876 newspaper, coin and ticket | 1 | 0.6 m | prop | |
| Brass candle stands | 6 | 1.5 m | repeat | |
| Centennial-era Corliss-style engine model (exhibit) | 1 | 2 m | hero | a nod to the 1876 machinery hall; an original design |

## The Campanile · New Orleans, 1884–85 (World's Industrial and Cotton Centennial)
Rooms: **The Porch** (conservatory palms); **the Tower Stair**; **the Bell Chamber**.

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Palm in a wooden tub | 6 | 2.5 m | repeat | could come from the EZ-Tree bake |
| Cotton bale with iron bands | 4 | 1.4 m | repeat | |
| Bell set (3 bells on a frame) | 1 | 2 m | hero | |
| Spiral stair kit (treads and rail) | 1 | modular | prop | treads become surfaces |

## The High Tower · Buffalo, 1901 (Pan-American Exposition)
Rooms: **The Tower Room** (switchboard); **the Dynamo Hall** at the base; **the Lamp** at the top.

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Brass switchboard of levers and gauges | 1 | 3 × 2 m | hero | lever labels on a canvas texture; one tied down with string |
| Dynamo (period generator) | 1 | 2.5 m | hero | |
| Great lamp / lantern lens | 1 | Ø 1.5 m | hero | |
| Cable reels, insulators, tool chest | 5 | 0.5–1 m | prop | |

## The Three Arches · Omaha, 1898 (Trans-Mississippi Exposition, the Grand Court)
Rooms: **The Grand Court** (plaza and lions); **the Arch Rooms** (inside the piers); **the Burnt Midway** (a
corner of charred stalls).

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Charred Midway stall (timber and canvas) | 3 | 2 × 2.5 m | prop | |
| Exposition photograph on an easel | 1 | 1 × 1.6 m | prop | the picture as a canvas texture |
| Lagoon outline lamps (bollards) | 10 | 0.8 m | repeat | glow at night |
| Lion statue | 2 | — | — | already in the GLB |

## The Rose Window · Nashville, 1897 (Tennessee Centennial Exposition)
Rooms: **The Window** (nave under the rose); **the Glazier's Workshop**; **a Plaster Room** (cast fragments of a
classical temple).

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Glazier's bench with lead cames and glass sheets | 1 | 2 m | hero | |
| Plaster casts: column drum, frieze block, a head | 4 | 0.5–1.5 m | prop | original classical-style designs |
| Pews | 8 | 3 m | repeat | reuse the chapel pew |
| Moon-shaped light pool on the floor | — | — | — | shader decal, no model |

## The Organ Tower · St. Louis, 1904 (Festival Hall and the Cascades, Louisiana Purchase Exposition)
Rooms: **The Console**; **the Pipe Loft**; **the Cascade Stair** (water steps behind the tower).

| Model | Count | Size | Budget | Notes |
|---|---|---|---|---|
| Five-manual organ console with stops and bench | 1 | 3 × 1.5 m | hero | |
| Organ pipes (3 sizes) | 120 (instanced) | 1–8 m | repeat | the "crowded" pipe wall |
| Music stand with score | 1 | 1.2 m | prop | score as a canvas texture |
| Cascade step stones and basin edge | 1 kit | modular | prop | water as a shader |

---

**Totals:**

| Kind | Models | Instanced copies |
|---|---|---|
| Hero | about 30 | — |
| Prop | about 55 | — |
| Repeat | about 25 | about 450 |

Suggested order:
1. The temple upgrades (seats, chandelier, booth, the Attendant).
2. The Organ Tower and the Palace of Mirrors, since both have strong interiors already.
3. The Hotel and the Observatory.
4. The rest.
