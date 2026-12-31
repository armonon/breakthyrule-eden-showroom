# Form Studio fabric engine in the Garment Lab

The **Make your garment** tab of `/lab` (`site/lab-make.mjs`) runs Form Studio's Fabric Studio engine:
pattern pieces in millimetres, seams, grading to a body, PNG artwork on pieces, and a fitting body. The cloth
solver is the Lab's own (see Live cloth). The engine is bundled from the `armonon/form-studio` repository into one file:

| File | What it is |
| --- | --- |
| `site/form/form-fabric.mjs` | Pattern, seam, graphics, grading, topology (`buildGarmentClothTopology`) and fitting-body code (`entry.ts` lists the exports). Uses the page's `window.THREE` (r187) instead of its own copy, so garments share one three.js with the lab. Includes the 1.3 MB fitting-body data. |

It also includes **cdt2d** (MIT, cuts pattern pieces into triangles) and **three-mesh-bvh** (MIT, fast cloth-to-body
queries), approved by the owner on 2026-12-02. These are build-time only; the site's own `package.json` is unchanged.
Form's body-model import (GLTF/OBJ/STL/FBX loaders) is stubbed out: the lab uses Form's procedural fitting bodies.

## Every piece on the body: `btr-topology.ts`

Form's `buildGarmentClothTopology` launches the cloth in its sewn shape only when every piece has a `stockPlacement`
(torso, sleeve, leg, hood); one piece without (a pocket, a cuff) made it drop the whole garment flat. The Lab exports
its own `buildGarmentClothTopology` from `btr-topology.ts` (and `placementPlan`): a garment of stock pieces only goes
to Form's unchanged; otherwise each piece is placed by `placementPlan`: `stock` (Form's mapper; a sleeve of the other
length uses the other kind's mapper), `torso` (a drawn front or back with no stock torso: wrapped round the body from
the shoulder line at its own row widths, from outside in below the crotch so a long panel hangs round both legs),
`band` (the longest run of edges sewn to placed pieces: follows its host edges, out past them by its own depth),
`patch` (`place.type === 'patch'`: on its host, a little out along the surface, tacked to it round its sewn edges)
or `none` (left out of the drape, listed in `unplaced`). Every piece is meshed with Form's `clothPatternMesh`, then
Form's sewn construction runs as for stock garments. `build.mjs` writes it next to the entry with `FORM_APP`
replaced, so rebuilding needs nothing else. The worker (`btr-cloth-worker.ts`) runs steps back to back for up to
~14 ms and sends one frame per batch (`frame` = steps so far, `steps` in it; `batch: 1` for the page's frame-exact
checks).

## Rebuild after Form Studio changes

```bash
cd tools/lab/form-fabric
npm install
node build.mjs ../../../../form-studio
```

The argument is the path to a `form-studio` checkout (default: `../form-studio` beside this repository). Then load
`/lab#make` and check that a T-shirt drapes, and run `node --test server/lab/commissions.test.mjs`.

## Bodies: your real Eden character

The Make tab and Design's **On your model** view share one fitting room (`site/lab-fitting.mjs`):

- **Your model** is the visitor's Eden character, built in the Lab exactly as the showroom builds it
  (`site/lab-character.mjs` loads the same character scripts; the character is read from localStorage
  `eden-character-worn-v2-*` / `eden-character-draft-v2-*`). It is posed to Form's fitting A-pose (arms 23° out; when the arms are long enough to hang past the hip joints, 30° for tops and dresses and 40° for legwear),
  rotated into Form's frame (Z up, facing −Y), tape-measured from horizontal slices of the posed skin (chest, waist, hip,
  neck, shoulder span, crotch height for the inseam; `measureBody`), shoulder-aligned with Form's layout body (±5 cm),
  and its skin is the cloth's collision surface (Form's `buildAvatarMeshSdf`, 96 cells). Tops collide with skin plus the
  character's default trousers so they fall over the waistband; legwear hides those trousers and collides with skin.
- **Random model** is a random real Eden character (body sliders, height, hair), like the creator's Randomize.
- **Studio fit model** is Form's anatomical fitting body at XS–XL.
- **Edit character / Create your character** opens the showroom's creator (the Eden dressing chamber) over the Lab
  (`openCreator`); it saves on the device like "Wear into Eden" without an account, and the Lab rebuilds its model.
- Switching bodies grades the pattern to the new measurements (Form's `gradeGarment`). **Garment only** hides the body.
- **Load:** the Lab only poses its character, so it sets `window.GardenAnimURL` to `assets/anim/lab-clips.json` (the
  idle clip alone, 21 KB, baked by `node tools/lab/bake-lab-clips.mjs`) instead of the game's 1.3 MB clip library, and
  loads the character scripts in parallel in order (`async = false`). The pose waits for the clips, so the same character
  measures the same on every load.

## Live cloth (the solver)

The garment on the model hangs in a thread that never ends (`site/lab-cloth-worker.mjs`), so it can follow a hand in the
pattern editor. The page sends it a cut (`clothOf`), a changed outline, or another fabric; it sends back positions and
normals ready to draw, whose arrays go to and fro (transferables, two frames under way at most).

| File | What it is |
| --- | --- |
| `tools/lab/cloth-kernel/kernel.c` | One step of the cloth, in C. `node tools/lab/cloth-kernel/build.mjs` (after `npm install` there: clang's wasm target, `wasm-ld`, binaryen's `wasm2js`) writes the two files below. |
| `site/lab-cloth-kernel.mjs`, `-js.mjs` | The kernel as WebAssembly (no SIMD, no shared memory) and the same binary turned into JavaScript, fetched only where WebAssembly is missing. A test holds the two to the same result. |
| `site/lab-fabrics.mjs` | The fabrics, in units one can measure: g/m², stretch in % under 100 N/m along, across and on the bias, bending, friction. `physicsOf` turns them into the solver's numbers, `fabricFacts` into the line under the fabric control. Saved ids still work, and an unknown one keeps its own numbers. |
| `site/lab-cloth.mjs` | Around the kernel: `structure` (what is sewn to what, layers), `measure` (rest shapes and masses from the flat pattern), `hang` (the steps), `shaper` (an outline changed without a new cut), `carry` (a new cut laid where the old one hung), `between` (bodies half way between two), `strainOf` (the fit map), `clothGrid`. |
| `site/lab-cloth-live.mjs` | What the thread does with it, without the thread, so it can be tested in Node. |
| `site/lab-cloth-look.mjs` | How it is drawn: seams joined, ripples of one cell washed out, 5 mm off the body. |

**The step.** XPBD, 16 substeps a sixtieth of a second. Rest lengths, warp, weft and shear stiffness and the hard limits
of stretch come from the flat piece and its grain; bending is isometric, over every edge and across seams; mass is area
times weight, hems double. Sewn particles are one particle. Points and triangle middles are kept off the body (a signed
distance field) with Coulomb friction. Parts of the garment (sleeve and body, hood and back) keep off each other through
a spatial hash; folds inside one piece do not. Each triangle and hinge starts a substep with half its last pull
(`CARRY`, no more than `HEFT`), without which the solver's own softness hides the difference between cloths; much more
than half makes light, stiff cloth ring. Cloth that has no give left may lie up to 6.5 mm closer to the body (`press`).

**A drag.** Each step of a drag calls `room.live(project, piece)`. While the piece keeps its corners and seams its inner
points move with the outline and nothing is cut again. When a triangle would turn over or grow out of shape, or a point
is added, the thread asks for a new cut (`recut`), which starts from where the cloth hangs. On release the pattern is cut
again properly in the same way. Phones cut a little coarser,
and while a finger reshapes the pattern there the 3D view shows small in the corner away from it (`follow` in
`site/lab-make.mjs`).

**Starting.** `worn`: a drafted block, launched sewn on the wearer by `site/lab-launch.mjs`; it only settles. `dress`:
anything else, in three stages:

1. **Dress**: closed seams, on Form's fitting body built to the wearer's measurements, collar and waist held.
2. **Morph**: that body turns into the wearer through four bodies in between, whose arms are carried across (blended
   distances alone made a thin arm vanish half way and the sleeve fall off it).
3. **Rest**: the wearer alone.

A top then hangs freely, but the two points where shoulder seam and neckline meet may slip only 1.5 cm. An elasticated
waistband (`part: 'waistband'`) draws in by itself and may sag 6 mm; other legwear stays held at the waist. A hood lies
on the back by its own weight. Pockets and flaps are laid on the cloth as drawn (`site/lab-trims.mjs`) and follow it.

A settled drape is kept by pattern, fabric and body (`DRAPE_VERSION`: raise it when the solver or its numbers change).
One that comes ready made (`models/lab-people/`) is shown as it is; the thread takes it up at the first edit.

Checks: `node --test tools/lab/cloth-live.test.mjs` and `node tools/lab/live-drag-check.cjs <url> [out] [--phone]
[--kind=hoodie] [--no-draw]` (time to the first change, redraws a second; `--no-draw` leaves the painting out, which is
what a machine without a graphics chip spends its time on).

## Fitting a real character

Real characters get a finer cloth (20 mm instead of 30 mm). Arm length comes from the skeleton (shoulder to wrist), girths
and inseam from slices of the posed body.

The character generator removes skin hidden under clothing, so in the fitting room the character wears its slimmest
trousers (`uniform_trousers`, its own colour) as the leg surface, and for legwear also the creator's starter top (the
black Core tee) so nobody is fitted bare-chested; the tee then reads as tucked in. Everything worn except shoes and head
details is part of the collision surface, and whatever ends up under a settled garment sinks 2.5 cm (vertex shader), so
skin or the fitting trousers never show through. Openings (neckline, hem, cuffs) are left alone.

### Template proportions on real bodies

Form sizes its standard tops by overall height. On long-legged or long-armed characters that put a T-shirt or hoodie
hem at the crotch of Form's fitting body (where the garment first settles; its crotch can sit higher than the
character's) and sleeves past the wrist; the hem snagged between the legs and spiked, sleeves tangled round the hands.
`fitTemplateLength` (in `site/lab-fitting.mjs`) raises a standard top's hem to end 12 cm above the higher crotch on the
flat pattern and ends long sleeves 3 cm short of the arm length (wrist bone), scaling only below the waist / sleeve cap
so the shapes keep their lines. Only blocks are adjusted, never pieces the visitor draws. Curve handles are moved with the
outline, so necklines and armholes keep their curves. The fitting pose holds the arms at Form's 23°, except when the
wrists would hang below the hip joints (long arms, measured from the skeleton before posing): then 30° for tops and dresses and
40° for legwear, so the hands stay clear of a loose hem (at 40° a hoodie's long sleeves stayed at Form's angle and the
arms came out through them; 30° for every body made a heavy body's tee catch at the lower back). Each garment kind is fitted on its own build of the character
(`bodyVariant` in `site/lab-fitting.mjs`: legwear wears the starter top and uses the wide arms; tops and dresses use the
bare torso), and a block is cut to the measurements of that same build.

Tops and dresses first settle on Form's fitting body built from the character's measurements; on a long-legged
character (inseam near half the height) that body's legs parted high enough for a dress's skirt to drop between them,
and it stayed trapped there when the body turned into the character (a dress torn open at the hips at every arm angle).
For every garment on a body whose inseam is over 47% of the height (`INSEAM_LONG`), the fitting body's inseam is
45% (`INSEAM_CAP`), legwear included (high-parted legs caught trousers and shorts at the hips as side fins and
tore a skirt on a tall slim body); only that settle body changes, the pattern is still cut to the real inseam. Crewneck and long sleeve are the hoodie's body
and sleeves with the T-shirt's round neckline. Prints on the model are placed by their visible top edge (transparent
margins trimmed): chest 3 in below the neckline, back 4 in below the back neck, never past 2 in above the hem.

### No clipping: how it is guaranteed and measured

- **Hard push-out:** every cloth point and the middle of every triangle is kept off the body in each substep, 2.7 mm at
  the least; open edges (neckline, cuffs, hem) keep 3 mm extra.
- **Fine body field:** `btr-sdf.ts` is Form's `buildAvatarMeshSdf` without its 64-cell cap: 12 mm cells, coarse grid
  first and exact distances only near the surface (Form's own field was ~30 mm per cell, too coarse for a forehead).
  The Lab now builds the same grid with `quickSdf` in `site/lab-fitting.mjs` instead (about 1 s instead of 7 s per
  body): each triangle writes exact signed distances into the cells within 3 cells of it, farther cells take distance
  and side from the nearest exact cell by a chamfer sweep. `buildBodySdf` stays as its fallback.
- **Fitting outfit:** slim trousers and low sneakers (tall boots' fleece poked through trouser legs); shoes are solid
  for the cloth but never hidden.
- **Covered surfaces:** skin and its detail overlay sink 2.5 cm under the settled garment (`labHide` 1); the fitting
  trousers and starter top are cut away where covered under legwear and dresses (left whole under tops), cut half way
  between covered and uncovered points so their large triangles never leave a hole below a hem or above a waistband;
  covered hair and brows are hidden. On the head, covered skin whose sunk place would still be outside the cloth, and
  covered ears (their normals run along the ear, so sinking slides them sideways), are cut out instead (`labHide` 2).
  The face (hairline to chin, front of the head) is never hidden: where a hood's rim lies inside the face, the cloth
  there is pushed out past it.
- **Drawing:** seams are welded (one position and normal per stitch) so the render lift never opens a crack.

`site/lab-fitcheck.mjs` measures poke-through: it renders 8 angles around plus one from above in flat colours, once as is
and once with the body pushed 4 cm back in depth; body pixels that turn into the garment's **outer** face are body
less than 4 cm in front of the outside of the garment. Arms seen inside an open sleeve (inner face) are not counted, nor
is the starter top hanging over legwear. `tools/lab/fit-check.cjs` runs it for a list of garments on a saved character
(`BODY="sex=0,weight=.85,..."`) and saves overlay pictures with clipping in magenta.

Results on 2026-12-27 with the live cloth and the drafted blocks (a middling body, a heavy woman and a short slim body):
T-shirt, crewneck, skirt, shorts and dress 0 or 1, hoodie at most 9, cargo and trousers 22 to 74 (laces at the edge of a
hem). The ground is part of the body field, so a long hem lies on it, and it is launched over the shoe. The character is
moved up to 5 cm so its shoulders meet the drafted ones (`shiftFit`); legwear is launched moved as much, and what the
cloth hides moves too.

Older results, with Form's solver, follow. Results on 2026-12-02 (flagged pixels of ~500,000 garment pixels across 9 views), four bodies: tall man / short
full-figured woman / tall slim man / heavy woman. T-shirt 3 / 14 / 0 / 0, hoodie 219 / 1 / 7 / 201, trousers 119 / 0 /
3 / 0, shorts 0 on all, skirt 0 / 0 / 3 / 0, dress 25 / 1 / 8 / 0. The larger counts are a fold at the hood's front edge
over the forehead (tall man), specks where the trousers show at a hoodie's hem edge (heavy woman) and a trouser crease
at the waistband.

Results on 2026-12-11, with ears and covered head skin cut out and the face's cloth pushed out (same four bodies):
every garment 0 on the tall man, the full-figured woman and the heavy woman; the tall slim man hoodie 1, trousers 4,
the rest 0. The worn pieces' half-way cut came after that run and was checked on the full-figured woman (skirt,
T-shirt, hoodie, shorts, trousers: 0).

Results on 2026-12-07, with the drape running to the pattern's own lengths and the capped settle inseam for legwear
(same four bodies): T-shirt 0 / 0 / 0 / 0, hoodie 1 / 31 / 10 / 7, trousers 0 / 0 / 4 / 0, shorts, skirt and dress 0
on all. The tall slim body's trousers lost their hip fins and its skirt no longer tears. What remains is hair at the
hood's edge.

## The pattern editor (Make)

`site/lab-make.mjs`, on Form's pattern functions:

- **Tools** (keys): Select `V` (drag points and pieces; points snap to 5 mm, Alt for free), Draw `P` (click points, click
  the first to close), Curve `C` (click an edge to bow it, then drag its two handles; click a curved edge to straighten),
  Sew `S` (click an edge, then the edge it joins, through Form's `bindPatternEdges`; click a sewn edge to unpick it).
  Double-click or press-and-hold an edge to add a point, a point to remove it.
- **Artwork** `A`, at any point while drafting: a drawer of the Break Thy Rule archive (`labkit/artwork-pool.mjs`,
  searchable, theme filters, explicit art hidden) plus your own uploads; pick one and click any piece to print it there
  (click again for more), or drag a thumbnail or an image file onto a piece. Selected artwork has a corner handle (size)
  and a top handle (turn, 15° steps, Alt for free); Delete removes it, arrow keys nudge 5 mm (Shift 20). Artwork is
  drawn clipped to its piece's outline, keeps its place through reshaping, and follows a change of block to the matching
  piece (`carryGraphics`). Images are trimmed of transparent margins and embedded as PNG (Form's limits: 32 graphics,
  2.8 MB each).
- **Symmetric** (on by default): dragging a point moves its mirror partner across the piece's centre line.
- **Undo / Redo** (Ctrl+Z, Ctrl+Shift+Z or Ctrl+Y), 60 steps. A drag stops at the last valid outline: a step that would
  make the outline cross itself is refused as you drag and never lands in the history.
- **View:** scroll or pinch to zoom, drag empty paper to pan, `F` or Fit view to frame everything.
- **Measurements:** the selected piece shows every edge length in cm; seams are coloured and numbered the same on both
  edges. Click a point (or Tab into the canvas and use `[` `]`) for the **point inspector**: X, Y, the length and angle
  of the edge it starts, and that edge's own seam allowance, all typed to the millimetre (`setEdgeLength` keeps curve
  handles in proportion). Arrow keys nudge a point 1 mm (Shift 10) and a piece 5 mm (Shift 50); touch has a nudge pad.
- **Darts** `D`: click an edge to cut a 2 cm × 9 cm dart there (curved edges are split; a dart in a sewn edge re-sews
  the partner around it). Its legs are sewn to each other (Form allows same-piece seams), so it drapes as a real dart;
  width and depth are set or taken out in the piece panel.
- **Pleats** `L`: click an edge where a pleat should fold. The piece is slashed from there straight across (along the
  edge's inward normal, to whichever edge that line meets) and spread 5 cm; the two fold lines are joined at the edge
  as a dart with no depth (its point sits on the line between its legs), so the drape folds the cloth there and lets it
  fall free below. A pleat in a sewn edge re-sews the partner around it, as darts do. The piece panel sets each
  pleat's depth (the spread is twice that) or takes it out (the spread closes). Files mark it with a dashed fold line,
  a solid placement line and an arrow (SVG layer `pleats`, DXF layer 8, PDF) and notch both lines.
- **Facings:** the piece panel lists the piece's openings (runs of unsewn edges with the same first word: neck-0…7,
  hem, waist) and adds a facing 2–15 cm wide (5 by default): its outer edges are the opening's own edges, curves and
  all, its inner edge an offset of them, and its ends follow the neighbouring edges (a neck facing ends along the
  shoulders). It is sewn to the opening, has role `facing`, is labelled to be cut again in interfacing, is left out
  of the drape (`clothOnly` in `lab-fitting.mjs`: one layer of cloth) and is never joined by Auto-sew.
- **Notches** `N`: click an edge to add a notch, click it again to remove it. Seams get balance notches automatically
  (one at the middle, two on seams over 40 cm; doubles on back pieces).
- **Piece tools:** Mirror copy (the other half, with its print), Flip, Duplicate (Ctrl+D), copy and paste (Ctrl+C/V),
  Delete; cutting settings (seam allowance, grain angle, cut count, mirrored pair). Drawn pieces are named Front and
  Back, their edges top / hem / sides, and Auto-sew joins the sides and leaves top and hem open.
- **Seams:** each row shows both lengths and the ease; **Match** trues up the shorter edge. Ease up to 10% of the seam
  (min 1.5 cm) reads as gathers; more is flagged.
- **Production marks** (`M` toggles): cutting line (per-edge allowance, mitred corners, 2.5 cm hems), sewing line,
  notches, grainline, dart drill holes, pleat lines and labels, from `site/lab-pattern-marks.mjs`, shared with the studio.
- **Ready to cut:** a live check lists unsewn pieces, seam mismatches, pieces wider than 150 cm fabric and unnamed pieces,
  and says how much **fabric** to buy for a chosen width (112, 140, 150 or 160 cm): `marker()` lays every piece to cut
  (cut count, twice for a mirrored pair) grain down the cloth, turned 0° or 180°, nesting each piece's lower outline
  onto the tops of those already down on a 5 mm grid, and reports the length (rounded up to 5 cm) and the share of
  cloth the pieces use. It is an estimate, as a cutting room's first marker is. The studio's Commissions view shows it
  for 150 and 112 cm.
- **Files:** tiled PDF for A4 or Letter (a cover with test squares, page map and cutting list; symmetric pieces printed
  on the fold; tiles lettered A1… with trim boxes and match marks), a plotter PDF (A0 rolls), DXF R12 in millimetres
  (AAMA / ASTM D6673 layers: 1 cut, 14 sew, 4 notches, 7 grain, 8 internal lines (pleats), 13 drill holes, 15 piece
  text; one block per piece; ezdxf's `recover` and `audit` find no errors), 1:1 SVG with layers, and the design file
  (`.btr-garment.json`, opens back with Open design file).
- **Save & copy link:** the design is stored online (`POST/PUT /api/lab/designs`, `createDesigns` in
  `server/lab/commissions.mjs`); `/lab#make=D-…` opens it on any device. The private key that allows updates stays in
  localStorage `btr-make-saved`.
- **Shape the garment** (blocks): body length ±2 cm, width ±1 cm, sleeves ±2 cm, applied to the matching pieces
  together, curves kept.
- **3D:** click the cloth to select its piece. The drape runs to the pattern's own lengths and
  follows a drag as it happens (see Live cloth). **Fit map** colours the cloth by stretch against the pattern
  (red tight, blue eased). A progress bar shows the drape; results are cached (12, keyed by geometry, seams, fabric,
  avatar and body), so colour, artwork, undo and redo are instant. The Make tab prefetches its modules on hover.
- **Keyboard:** every tool works without a mouse. `{` `}` step between pieces, `[` `]` between the selected piece's
  points; Enter uses the current edge tool (Sew, Curve, Dart, Pleat, Notch) on the edge that starts at the selected
  point (Sew: once on each edge). **Piece by size** adds a piece from typed widths at top and hem and a length.
  Ctrl+D, Ctrl+M, Ctrl+C/V, Ctrl+S, Ctrl+Z work in the canvas. Every tool button carries `aria-keyshortcuts`.
- **Screen readers:** the 3D view is a described application (`#make-3d-desc`): after each drape it says the garment,
  fabric and model and how each piece fits ("Front: tight at the top (24% of it past half the cloth's stretch)").
  The fit map and this description judge stretch against the fabric (Form's `stretchWarp` / `stretchWeft` across the
  piece's grain): red past half the cloth's stretch, snug past a quarter, blue where it is gathered in
  (`fitReport()` on the room). Seam colours keep white numbers at 4.5:1 or better; axe finds no violations in Make.
- **Keys:** `?` opens the list; the first visit shows a three-step guide.
- **Drafts** autosave in localStorage `btr-make-draft-v1`; "Restore your last design" brings one back.

**Wired into the Lab:** Design's stage has **Draft it as a pattern →** (`designAsProject` in `site/lab-onmodel.mjs`
hands the garment, colour and print to Make); `/lab?design=…&draft=1#make` does the same from a link, which the in-game
Garment Lab (`horror-chapter.js`) offers as **DRAFT YOUR OWN PATTERN →**. The studio's Commissions view downloads the
same SVG, DXF and PDF files (`patternFile` in `site/lab-admin-commissions.mjs`).

**Check:** `node tools/lab/make-check.cjs <base-url> [out-dir]` (Playwright; marks, typed lengths, darts, notches,
files, drawing, keyboard drafting, Auto-sew, drape and its description, pleats, facings, fabric estimate, design file,
saved link, Design hand-off, page errors). `node --test tools/lab/pattern-marks.test.mjs` tests the marks and files
module on its own (cutting line, darts, pleats, notches, AAMA layers, SVG and PDF, marker, seam report).

`window.btrMake` exposes `project`, `room`, `F`, `shape`, `sewClick`, `curveClick`, `dartClick`, `pleatClick`, `setPleat`, `removePleat`,
`addFacing`, `openingsOf`, `addPieceBySize`, `notchClick`, `copyPiece`,
`trueUp`, `setEdgeLength`, `autoSew`, `exportAs`, `openDesign`, `files()`, `check()`, `select(id, point)`, `undo`, `redo` for tests.

## Design: On your model

Design's stage has a **Garment / On your model** switch (`site/lab-onmodel.mjs`). The current design (from `site/lab.js`,
broadcast as `btr:lab-design`) becomes a Form garment: tee → T-shirt block, hoodie → hoodie, crewneck and long sleeve →
the hoodie block without its hood, sweatpants → trousers, shorts → shorts; your colour (Random colour shows in stone);
picked graphics at real print sizes (chest up to 10 in; back 16 × 20 in full or 12 × 13 in medium, following the print
position). It is a preview; prices and checkout are unchanged.

## Look

The fitting rooms use the hybrid look the owner chose: the stage is the creator's dressing chamber (stone, bronze bevel,
Cinzel, amber light, engraved floor ring; `site/lab-fitting.css`), the working panels stay the Lab's green terminal.

## Commissions

**Request a quote** posts the Form project (`serializeGarment`), a 3D preview and contact details to
`POST /api/lab/commissions` (`server/lab/commissions.mjs`). Staff see them in `/lab-admin` → Commissions, download the
pattern (1:1 SVG, DXF, tiled or plotter PDF) and the Form project, quote a price and move the request through its statuses. Nothing is
charged when a request is sent.

Drawn fronts and backs (plan type `torso`) are moved into Form's stock frame (centred, top on the shoulder line at 0.30 of the height) and placed by `createStockLaunchMapper` as its torso, on a `dress` copy of the project, so the shoulders close over the shoulder, the armhole stays open and long panels flare below the hips; a stock sleeve sewn into a drawn armhole starts from it. The older crotch-split ray mapping is the fallback.
