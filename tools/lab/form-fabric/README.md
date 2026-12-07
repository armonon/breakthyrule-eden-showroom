# Form Studio fabric engine in the Garment Lab

The **Make your garment** tab of `/lab` (`site/lab-make.mjs`) runs Form Studio's Fabric Studio engine:
pattern pieces in millimetres, seams, grading to a body, PNG artwork on pieces, and the cloth solver that drapes
the sewn garment on a fitting body. The engine is bundled from the `armonon/form-studio` repository into two files:

| File | What it is |
| --- | --- |
| `site/form/form-fabric.mjs` | Pattern, seam, graphics, grading, topology (`buildGarmentClothTopology`) and fitting-body code (`entry.ts` lists the exports). Uses the page's `window.THREE` (r187) instead of its own copy, so garments share one three.js with the lab. Includes the 1.3 MB fitting-body data. |
| `site/form/form-fabric-worker.mjs` | Form's cloth solver worker (`app/fabric-solver.worker.ts`), for the studio fit model. |
| `site/form/btr-cloth-worker.mjs` | The Lab's staged worker on Form's solver (`btr-cloth-worker.ts` here), for real characters: see Fitting below. |

It also includes **cdt2d** (MIT, cuts pattern pieces into triangles) and **three-mesh-bvh** (MIT, fast cloth-to-body
queries), approved by the owner on 2026-12-02. These are build-time only; the site's own `package.json` is unchanged.
Form's body-model import (GLTF/OBJ/STL/FBX loaders) is stubbed out: the lab uses Form's procedural fitting bodies.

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

## Fitting a real character (the engine)

Form dresses garments on its own fitting body: panels launch around it, collar and waistband are pinned to it and a
soft dressing guide holds the launch pose while the seams close. A real Eden character is fitted in three stages
(`btr-cloth-worker.ts`):

1. **Settle**: Form's own dressing on its fitting body, built to the character's measurements (pins and guide on).
2. **Morph**: the collision field is blended point by point from Form's body to the character's (both on one grid),
   collar pins are released, the guide fades out. Legwear keeps its waistband pinned and the ring is moved onto the
   character's real waist each frame (horizontally, snug), as a closure would hold it.
3. **Rest**: the cloth settles on the character alone.

The garment is hidden during the settle stage. Real characters get a finer cloth (20 mm instead of 30 mm), 12 solver
iterations and slightly more cloth clearance. Arm length comes from the skeleton (shoulder to wrist), girths and inseam
from slices of the posed body.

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

- **Hard push-out:** in the rest stage every cloth point closer to the body than the cloth's thickness is projected back
  out along the body's normal each frame; open edges (neckline, cuffs, hem: unsewn boundary) keep 10 mm extra.
- **Fine body field:** `btr-sdf.ts` is Form's `buildAvatarMeshSdf` without its 64-cell cap: 12 mm cells, coarse grid
  first and exact distances only near the surface (Form's own field was ~30 mm per cell, too coarse for a forehead).
- **Fitting outfit:** slim trousers and low sneakers (tall boots' fleece poked through trouser legs); shoes are solid
  for the cloth but never hidden.
- **Covered surfaces:** skin and its detail overlay sink 2.5 cm under the settled garment; the fitting trousers and
  starter top are hidden where covered under legwear and dresses (left whole under tops); covered hair and brows are hidden. The face
  (hairline to chin, front of the head) is never touched.
- **Drawing:** seams are welded (one position and normal per stitch) so the render lift never opens a crack.

`site/lab-fitcheck.mjs` measures poke-through: it renders 8 angles around plus one from above in flat colours, once as is
and once with the body pushed 4 cm back in depth; body pixels that turn into the garment's **outer** face are body
less than 4 cm in front of the outside of the garment. Arms seen inside an open sleeve (inner face) are not counted, nor
is the starter top hanging over legwear. `tools/lab/fit-check.cjs` runs it for a list of garments on a saved character
(`BODY="sex=0,weight=.85,..."`) and saves overlay pictures with clipping in magenta.

Results on 2026-12-02 (flagged pixels of ~500,000 garment pixels across 9 views), four bodies: tall man / short
full-figured woman / tall slim man / heavy woman. T-shirt 3 / 14 / 0 / 0, hoodie 219 / 1 / 7 / 201, trousers 119 / 0 /
3 / 0, shorts 0 on all, skirt 0 / 0 / 3 / 0, dress 25 / 1 / 8 / 0. The larger counts are a fold at the hood's front edge
over the forehead (tall man), specks where the trousers show at a hoodie's hem edge (heavy woman) and a trouser crease
at the waistband.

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
- **Notches** `N`: click an edge to add a notch, click it again to remove it. Seams get balance notches automatically
  (one at the middle, two on seams over 40 cm; doubles on back pieces).
- **Piece tools:** Mirror copy (the other half, with its print), Flip, Duplicate (Ctrl+D), copy and paste (Ctrl+C/V),
  Delete; cutting settings (seam allowance, grain angle, cut count, mirrored pair). Drawn pieces are named Front and
  Back, their edges top / hem / sides, and Auto-sew joins the sides and leaves top and hem open.
- **Seams:** each row shows both lengths and the ease; **Match** trues up the shorter edge. Ease up to 10% of the seam
  (min 1.5 cm) reads as gathers; more is flagged.
- **Production marks** (`M` toggles): cutting line (per-edge allowance, mitred corners, 2.5 cm hems), sewing line,
  notches, grainline, dart drill holes and labels, from `site/lab-pattern-marks.mjs`, shared with the studio.
- **Ready to cut:** a live check lists unsewn pieces, seam mismatches, pieces wider than 150 cm fabric and unnamed pieces.
- **Files:** tiled PDF for A4 or Letter (a cover with test squares, page map and cutting list; symmetric pieces printed
  on the fold; tiles lettered A1… with trim boxes and match marks), a plotter PDF (A0 rolls), DXF (AAMA layers: 1 cut,
  14 sew, 4 notches, 7 grain, 13 drill, 8 labels; one block per piece), 1:1 SVG with layers, and the design file
  (`.btr-garment.json`, opens back with Open design file).
- **Save & copy link:** the design is stored online (`POST/PUT /api/lab/designs`, `createDesigns` in
  `server/lab/commissions.mjs`); `/lab#make=D-…` opens it on any device. The private key that allows updates stays in
  localStorage `btr-make-saved`.
- **Shape the garment** (blocks): body length ±2 cm, width ±1 cm, sleeves ±2 cm, applied to the matching pieces
  together, curves kept.
- **3D:** click the cloth to select its piece. The drape runs to the **pattern's own lengths**: the worker receives each
  structural link's length in the pattern (`patternLengths`) and eases the cloth from Form's sewn launch shape to it
  (`patternRest`, `restRamp` in `btr-cloth-worker.ts`). **Fit map** colours the cloth by stretch against the pattern
  (red tight, blue eased). A progress bar shows the drape; results are cached (12, keyed by geometry, seams, fabric,
  avatar and body), so colour, artwork, undo and redo are instant. The Make tab prefetches its modules on hover.
- **Keys:** `?` opens the list; the first visit shows a three-step guide.
- **Drafts** autosave in localStorage `btr-make-draft-v1`; "Restore your last design" brings one back.

**Wired into the Lab:** Design's stage has **Draft it as a pattern →** (`designAsProject` in `site/lab-onmodel.mjs`
hands the garment, colour and print to Make); `/lab?design=…&draft=1#make` does the same from a link, which the in-game
Garment Lab (`horror-chapter.js`) offers as **DRAFT YOUR OWN PATTERN →**. The studio's Commissions view downloads the
same SVG, DXF and PDF files (`patternFile` in `site/lab-admin-commissions.mjs`).

**Check:** `node tools/lab/make-check.cjs <base-url> [out-dir]` (Playwright; marks, typed lengths, darts, notches,
files, drawing, Auto-sew, drape, design file, saved link, Design hand-off, page errors).

`window.btrMake` exposes `project`, `room`, `F`, `shape`, `sewClick`, `curveClick`, `dartClick`, `notchClick`, `copyPiece`,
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
