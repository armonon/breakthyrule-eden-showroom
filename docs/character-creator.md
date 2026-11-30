# Character creator and store wardrobe (branch `character/3dgen-creator`)

Built from `BreakThyRule_3D_Gen_Master_Prompt.txt`, `BreakThyRule_Character_Creator_Plan.md` and
`BreakThyRule_Wardrobe_Source_Inventory.json` (November 26, 2026). Cut from `origin/main` at 8a532ec. Not merged, not shipped.

## Completion status

| Area | Status | What is true |
|---|---|---|
| Core creator | **Working; validated on desktop headless Chrome only** | ara3d characters built in a worker, coalesced revisions, 51 body/face controls that all change the mesh, 6 starting characters, hair/skin/eyes/details, undo/redo, category and full reset, randomize with locks, mirror mode, contextual camera, idle/turn/walk/arms-up/crouch preview, Studio/Eden light, keyboard and touch (rotate, pinch). Save, Wear into Eden and reopen work end to end. Not tested on a real phone, Safari or iOS. |
| On-character wardrobe coverage | **Partial, not validated** | 25 of 34 active garment designs try on (tee, hoodie, cropped crewneck constructions; 28 product/colour variants with their own prints and embroidery). After the Blender settle the tees fit on every body tried, and hoodies and crewnecks have clean sleeves, hoods and hem bands on average builds (`docs/character-creator-garments.jpg`). Known defects: on broad-shouldered, narrow-waisted bodies the hoodie's front hem and pouch area still fray (`docs/character-creator-e2e-fit.jpg`); stitching lines stray off the sleeves; a few spots of the base trousers show at the lower back; cuffs are cluttered at the wrists; raised arms spread the underarm cloth like a cape. 9 garments (5 tanks, 1 crop, 3 long sleeves/thermal) and every accessory family (headwear, gloves, belts, necklaces) are product photos only. Daily Apple 3 Pack is photo only (no Hanes tee source model). |
| Photo likeness | **Removed** | Taken out of the creator, the page and the saved record (see "Update: photo likeness removed"). |

## The completion demonstration (`tools/character/creator-e2e.mjs`)

In the real `showroom.html` (public-preview mode, so it saves on the device): open the creator, shoulders +0.5,
waist -0.3, jaw +0.5, nose -0.3, Wardrobe > Layers > Jesus Is My Health Insurance Hoodie, size L, white (normalised by
`labkit/pricing.mjs normalizeItem`), front/back/walk/arms-up shots, Wear into Eden: the Eden player body is the ara3d
character (`userData.characterStyle === 'ara3d'`). Reload, reopen: same ID, shoulders 0.5, same outfit. Pictures:
`docs/character-creator-e2e.jpg`. The account path uses the same record through `multiplayer.js -> api('character')`,
validated by `server/character.mjs`; it was exercised by the server tests, not by a live account in a browser.

Size accuracy is represented by evidence only: Canvas blanks name the Shaka Wear supplier chart (unverified for each design);
Cut & Sew has no chart. The preview drapes every size the same and says so.

## Generator and provenance

- olatunde85/3d-gen @ `025894503533e59fcaa4dd32e37f0c86f824618c` (MIT), library ara3d 0.19.0. npm `ara3d@0.19.0` has gitHead
  054cb47, the pinned commit's parent; they differ only in an unrelated teaching clip. The worker is built from the pin:
  `ARA_SRC=~/Projects/vendor/3d-gen node tools/character/build-ara-worker.mjs` (refuses another commit or local edits;
  writes `assets/ara3d/PROVENANCE.json` and the content-hashed worker URL in `character-ara.js`).
- Character data: ara3d-data 1.2.0 (CC0, MakeHuman), tarball sha256 4dfb47df…c20c488. Self-hosted subset in
  `assets/ara3d-data/1.2.0/` (22.5 MB, 1035 files; list in `FILES.json`), recorded by `tools/character/record-ara-data.ts`.
- Used: generator, game rig (65 bones), GLB exporter, face shapes for blinking. Not used: clips (the game animates
  procedurally), props, Studio/Play, film/music/speech, CMU motion data, the GPL Blender exporter.
- One three.js: the worker returns GLB bytes; the page parses them with the site's r187 bundle (`ShowroomGLTFLoader`).
- The BTR extension (`tools/character/ara-ext/`) is the only new code inside the worker: `worker.ts` and `wearables.ts`
  (a source extension of Ara's garment registry).

## Body/rig contract (`btr-ara-game65@1`)

ara3d A-pose rest, metres, +Y up, facing +Z, game rig rebound on the page to the game's 52-bone rig (names as
`assets/character-human-base.js`: root, spine03..01, neck01, head, clavicle/upperarm01/lowerarm01/wrist, five fingers ×3,
upperleg01/lowerleg01/foot/toe) with identity rest rotations, which is what `character-motion.js`, the ragdolls and the fist
view model drive. Extra ara bones (Jaw, eyes, finger tips, WeaponR) hand their weights to the nearest kept bone. Garment
fitting reference: ara3d default parameters, base mesh 19,158 vertices / 13,378 quads. Height range limited to about
1.55–1.95 m (`height` 0.15–0.58).

## Character record, schema and migration

- `character-schema-v2.json` (stable keys → ara3d parameters/modifiers), `character-recipe.js` (defaults, presets, validation,
  mapping, `envelope()`), `server/character.mjs` (v1 unchanged; v2 bounded: known keys, generator/data/rig versions, ranges,
  outfit items normalised by the store's `normalizeItem`, uploads stripped, 12 kB limit). Record: `{version:2, family:'ara3d',
  id, name, generator, rig, appearance, outfit:{items:[{slot,config}]}, metrics:{heightCm}, visibility, savedAt, legacy}` (an old `likeness` field is accepted and dropped).
- v1 characters keep rendering through Rocketbox exactly as before. Opening one offers conversion as a new draft: height and
  proportions are carried over, no face is invented, and the previous appearance is stored in `legacy` until saved. v1 drafts
  (`eden-character-draft-v1-*`) are not touched; v2 drafts use `eden-character-draft-v2-<owner>` with the same 30-day expiry.
- Revisions: `characterRevision` hashes the normalised record (v1 and v2). Physics and the shared simulation use the v1
  envelope (`physicalAppearance` / `envelope`), so collision, reach and determinism are unchanged; `playerBodyProfile`
  reads v2 height and shoulders as data.
- Switch: `?ara=0` (or `localStorage['btr-ara-renderer']='off'`) renders v2 characters with their v1 envelope.

## Wardrobe mapping (`assets/wardrobe/manifest.json`, `character-wardrobe.js`)

Products come from `labkit/product-options.mjs` (availability, retired IDs), `core-collection/catalog.js` and
`labkit/pricing.mjs`/`sizing.mjs`; no parallel catalogue. Retired IDs never appear. Aliases: `sacrificial-beanie` uses the
skully visual; `apple-gloves` and `accessory-gloves-white` share the white glove visual; a legacy
`accessory-apple-gloves-black` normalises to the white gloves (as checkout does). Products link to `/product?item=` and the
Eden dialog route.

| | Count |
|---|---|
| Active garment designs | 34 (Core Tee/Hoodie/Crewneck count once each, with black and white variants) |
| Active studio records | 54 (headbands, skullies, truckers, gloves, belts, necklaces, Daily Apple 3 Pack) |
| Unique wearable constructions prepared | 3 (raw-hem tee, pullover hoodie, cropped crewneck) |
| Completed wearable derivatives | 28 product variants (25 designs) |
| Catalog/photo only | 9 garments + all 54 studio records |
| Explicitly blocked | Daily Apple 3 Pack (no Hanes tee model); 8 retired IDs excluded |

## Reproducible garment preparation

`$ARA_SRC/node_modules/.bin/tsx tools/wardrobe/bind-wearable.ts [construction or product …]` (spec:
`tools/wardrobe/wearables.json`; review sheet: `node tools/character/garment-sheet.mjs`). Originals are read, never written.
Steps: weld and simplify each piece (meshoptimizer); keep only the outer sheet of solid cloth (the display models are
doubled inside and out); settle the main cloth on the posed body with Blender's cloth solver
(`tools/wardrobe/settle-cloth.py`, headless; the body is just an input mesh, so another character base can be fitted the
same way), with the result limited and smoothed; seat the shoulders on ara3d's reference body; centre and give depth
ease per height (display garments are modelled flat); pose the reference body's arms (ara3d's own rig and MakeHuman
weights) to the angle where the sleeves best enclose the arm without the arm touching the trunk; push every vertex
1.1–1.3 cm clear of the skin; bind it to the nearest skin point (three base-mesh vertices, barycentric weights) with a
world-space offset, as MakeHuman proxies are. Sleeved cloth gets two bindings, to the arm and to the trunk, and a weight
between them diffused over the cloth, so the armhole stretches instead of tearing; cuffs and the hem band go wholly to
the arm or the trunk; stitching, prints and embroidery take the binding of the cloth vertex they sit on. Skin coverage
is found by rays, less one face ring at openings. At runtime the worker (`tools/character/ara-ext/wearables.ts`) rebuilds
each garment on the actual body, turns each sleeve's offsets by the wearer's own arm direction, mixes the arm's and
trunk's skin weights by the same share, keeps the cloth clear of the skin and 1 cm outside the trousers with a smoothed
lift, and holds an inner tee close to the body under a hoodie. Blender 5.0 does the cloth settle; welding, simplification and texture conversion use gltf-transform, meshoptimizer and sharp.

## Photo likeness

Removed (see the update at the end). The blocked checkpoint that was here (`character-likeness.js`) is gone.

## Measurements (headless Chrome, Apple M4 Metal GPU, this Mac; not a phone)

| | 1440×900 | 390×844 @3x emulated |
|---|---|---|
| Cold open to first character | 5.0 s | 7.1 s |
| Generator time (worker), first / later | 2.6 s / 0.7 s | 3.2 s / 0.7 s |
| GLB size, parse | 15.9 MB, 0.48–0.64 s | 15.9 MB, 0.43–0.51 s |
| Rebuild after a slider change (median) | 2.6 s | 2.4 s |
| Creator frame time (median / p95) | 16.7 / 50 ms | 16.7 / 16.8 ms |
| Eden with the ara3d player (median) | 16.7 ms; 304 draw calls, 1.0 M triangles | 16.7 ms; 260 calls |

Memory (`tools/character/heap-retained.mjs`, garbage collected before each reading): Eden alone 77 MB; creator open
157 MB; after 8 rebuilds with the 3-character cache full 366 MB; closed 183 MB; reopened and closed 183 MB. An earlier
reading of over 1 GB per character was real: three.js kept a float texture of every exported face shape for every mesh
section. The adapter now bakes the resting expression and keeps only the two blink shapes on the face sections.
The timing table predates the final garment packs (now 1.5–2.2 MB each) and was not re-measured: the Mac was under heavy
load from other sessions (load average over 80) during the final run, which read about 3× slower.
60 fps desktop / 30 fps phone targets are not claimed; no real phone, Safari or iOS was measured.

## Tests

- `node --test server/character-v2.test.mjs` (5) and the existing `server/*.test.mjs` (16): pass.
- `tools/character/race-test.mjs`: five rapid edits show only the newest; a failed newest request is not replaced by an older success.
- `tools/character/control-effects.ts`: every control moves the mesh (bust applies to feminine bodies).
- `tools/character/creator-e2e.mjs`: the demonstration above.
- `tools/character/creator-measure.mjs`: the table above.
- Existing checks on the branch: `tools/movement/movement-test.mjs … check` all passed; `tools/agent/verify-beyond-runtime.mjs` exit 0 (it logs many pre-existing "Unable to serialize Texture" warnings).

## Physical measurements still needed

Flat garment measurements per size (chest width, body length, sleeve length, shoulder width, hem width, hood height) for the
Raw-hem tee, Reversible hoodie and Cropped crewneck bases actually used for each design, plus the Cut & Sew patterns; and the
body measurements of a reference wearer per size, to replace the "modelled fit" approximation with size-preserving fitting.

## Update: garments cut on the body, boots, wild hair, look (supersedes the fitted-garment sections above)

- **Tees, crewnecks and hoodies** are no longer fitted from the store models. `tools/character/ara-ext/cut.ts` cuts them on the character's own body (shell eased onto a drape envelope, rib cuffs and hem, hood, pouch), so they fit every build and skin with the body. `assets/wardrobe/fit/` is gone.
- **Artwork** is projected onto the cut garment from `products[*].prints` in the manifest, written by `node tools/wardrobe/print-specs.mjs` from each product's source GLB (print rectangle and image mapping; the stitched Core logo as flat outlines in `assets/wardrobe/marks/`).
- **Boots**: `ara-ext/boots.ts` adds plain white sheepskin boots (the default base shoes) and gathers every trouser leg into stacked folds over them.
- **Wild hairstyles**: `ara-ext/hair.ts` adds eight (`wild_*` in the schema), worn as pieces over a buzzed scalp.
- **Look**: `character-look.js` supplies the studio lighting and the skin, eye and hair materials; the creator and the game model both apply it.
- Review pictures: `node tools/character/look-proof.mjs` with `CASES` (see `tools/character/pages/look-proof.html`).
- Known gaps: cargo and uniform trousers are tight shells that only flare over the boot; stock MakeHuman hair caps and card beards are still weak; a print that crosses the hoodie pouch shows the pouch edge; nothing here was checked on a phone.

## Update: fitted shirts, sweatpants, movement

- **Shirts** are cut closer: less ease, narrower sleeves, and the hanging cloth follows the body's outline (`fit` per cut in `ara-ext/cut.ts`) instead of dropping straight from the chest. The tee is a raw-hem cut with clean edges; arm skin is no longer hidden near a short sleeve's opening (that left holes with the arms down).
- **Base trousers** are loose sweatpants (`btr_sweatpants`): the generator's baggy-jeans shape in plain jersey, with none of the denim details. The saved option key is still `baggy_jeans`. Default colour is heather grey.
- **Boots**: straight roomy shaft, rounded sole, suede nap and fleece cuff materials.
- **Hair tips** feather out (hairs end at different lengths and thin to a point).
- **Movement** (`BTRLook.sway`): hair below the ears and shirt cloth below the waist trail behind the head and hips on a damped spring and drift slightly at rest. It is a vertex-shader offset by rest-pose height, not a cloth or hair simulation: nothing collides, and shadows do not follow it. Called once a frame beside the blink in the creator and in `character-model.js`.
- `BTRLook.release` frees the look's own materials and textures when a cached character is dropped.
- Known gaps: rib hem band on hoodie and crewneck is angular; a small fin shows at the inner trouser cuff; performance was measured only on a phone-sized viewport on a desktop GPU, not on a phone.

## Update: waist-cropped tops, lighter cloth, chest

- Every cut top (tee, crewneck, hoodie) ends at one line, the waist where the trousers' waistband begins (`WAIST` in `tools/character/ara-ext/cut.ts`). The rib hem band is gone; long sleeves keep rib cuffs. The tee's sleeve ends at mid upper arm (`SLEEVE`).
- Cloth below the chest hangs with soft flutes and finer folds, and sways further and more loosely (`SWAY.cloth` in `character-look.js`).
- Chest: cloth spans chest tips and the dip between them instead of clinging (the drape envelope widens and evens out small bumps). The body itself uses a firmer, rounder, closer-set chest (`toAra` in `character-recipe.js`).
- Known gap, older than this change: a large back print (seen on `war-witnesses-tee`) is drawn sideways with a piece missing.

## Update: sleeves, neck and shoulders as fabric

- Short sleeves are tubes hanging off the shoulder (round, clear of the arm, open end, a stitched hem line) instead of a skin on the arm; the armhole has a seam line.
- The neckline is smoothed into one curve and carries a flat rib collar that follows the base of the neck.
- Shoulders and upper chest are no longer padded out by the drape (it starts lower).
- Cut cloth materials are fully matt with a pale bloom and a deeper weave (`character-look.js`).
- Prints: a print spec may carry `turn: 1` for artwork that lies on its side in the source (`TURNED` in `tools/wardrobe/print-specs.mjs`); `war-witnesses-tee` back uses it.
- Known gaps: the collar is the cloth's own colour and only faintly visible; long sleeves (crewneck, hoodie) still follow the arm; the War Witnesses back artwork is a photo of a whole shirt, so the shirt's outline shows in the print.

## Update: fitted tops

- Every top is cut closer: less ease (tee 0.45 cm, crewneck 0.8 cm, hoodie 1.1 cm) and the hanging cloth follows the body's own outline more (fit 0.92 / 0.78 / 0.68). Flutes at the hem are shallower.
- The tee sleeve follows the arm's outline, only slightly rounded towards a tube, and never cuts into a large arm.
- A top worn over trousers is measured over the trousers themselves (their waistband included) instead of guessing a fixed gap, so the waistband no longer pushes through a close-fitting top. Cloth tapers up from the waistband rather than pinching in above it.
- Fixed: on very muscular builds the waist edge was taken for the neckline, so the collar band was sewn round the waist and the neck had none. Neck and waist edges are now the two edges that are not sleeve ends.
- Known gaps: the neckline is still slightly ragged at the sides on broad builds; the trousers are built a second time for the measurement, which adds a little to each outfit build.

## Update: garment construction pass (towards realism)

- Tops are built like sewn garments: the neckline is one fitted smooth curve with a rib collar band lying up the neck (ribbed surface, rolled inner edge); the bottom edge and short sleeve ends are turned to the inside so they have the thickness of a hem, with a stitch line.
- Folds are worked into a mesh four times finer than the cut (subdivided in `cut.ts`, not by the generator afterwards), so they hold: creases fanning from the underarm, compression wrinkles at the sides of the waist, sag in the hanging cloth, elbow rings on long sleeves.
- Sweatpants are no longer the generator's baggy jeans (a tight seat with tubes starting at the thigh, which left a ledge). Each leg now hangs from an elastic waistband, roomy over the seat, easing to a wide leg; the legs overlap along the centre seam.
- Stage light has more contrast between key and fill.
- Honest status: this reads as a well-made game character, not a photograph. Still missing for that: simulated drape, baked occlusion in creases, scanned fabric detail, better skin and hands. See the session report for options.

## Update: simulated cloth, collar sewn to the neck edge, new hood

- `tools/character/ara-ext/sim.ts`: tops are settled by a small cloth solver when the character is built. Each garment is cut with slack (`SLACK` in `cut.ts`), held at the yoke, neckline, sleeve heads and cuffs, and falls under gravity against the body's skin until it rests. Cloth cannot stretch (each point is tethered by the length of cloth to where the garment is held). The rule-drawn folds are gone; only fine crumple, stitch lines and the armhole seam are added afterwards.
- Worn over trousers, cloth is led outside the trousers' widest line so it hangs over the waistband. After settling, the hem is brought back to the waist line the top is cut to.
- Collar: lofted from the cloth's own final neck edge (no gap possible at the seam); it moves with the cloth where it is sewn on and with the neck at its inner edge. Held cloth is lifted clear of the skin so no skin shows beside the collar.
- Hood: a closed fold sewn to the neckline that stands up the neck, rolls out and falls into a bag on the upper back; it rests on the shoulders and back, is subdivided, and artwork stays under it. Drawstrings lie on the settled cloth.
- Cost: about 1.7 s (tee) to 2.2 s (hoodie) per top on a desktop Mac, of which the solver is about 1 s. Not measured on a phone.
- Known gaps: a crease under each chest point where cloth leaves the chest (softened, still visible on the crewneck); no cloth-on-cloth collision; the settled shape is baked in the rest pose, so it does not re-drape as the character moves.

## Update: look pass after simulation

- Fold shading (`character-look.js`, `occlusion`): for cloth and sweatpants, how far each vertex lies below the smoothed surface around it is computed once per geometry and stored as a `btrOcc` attribute; the material darkens by it, so the valleys of folds read darker. A mesh without the attribute draws unshaded.
- Chest: no slack is cut across the chest (it gathered into a tuck at each point); the surface the cloth rests on is evened out there; small pits and ridges left by settling are levelled. Cloth quads are split into triangles along their flatter diagonal.
- Sweatpants: gathered (ribbed) waistband, a drawstring with knotted ends at the centre front, an outside leg seam line.
- Known gaps: a small bump still shows at each chest point; the leg seam is too faint to read; trousers still have no simulated folds.

## Update: skin, hair

- Skin (`character-look.js`): three scales of pore and crease detail break up the shine and perturb the normal (fading out with distance by themselves), tone mottles slightly, saturation is lowered, and the warm light-wrap is reduced. Applies to the whole body.
- Hair: strand cards are filled in (full-width strands, backing sheet further down the lock) so long hair reads as locks instead of comb teeth; hair's plain surface shine is held down so dark hair stays dark instead of going grey; the buzz cut is matt with smoothed normals and casts no shadow on itself (no flecks).
- The stock `afro01` shape is broken (a gridded shell); the recipe now builds `wild_afro` in its place.
- Known gaps: ribbon styles (`wild_ringlets`, `wild_mane`) still show pale edges; the stock short cuts, bobs and beards are solid shapes with hard, blocky edges; hands are unchanged in shape; lips have no colour or gloss of their own.

## Update: rib waist cuff, long-sleeve cut

- `Cut.waistCuff` (`cut.ts`): the bottom 5.5 cm of the top is gathered to a rib band that hugs whatever it goes round (the body, or the trousers under it). The cloth is held inside the cuff during settling, so the body of the garment blouses over it. The hoodie has it; its pouch sits above the cuff.
- New cut `longsleeve` (`btr_longsleeve`): a close-fitting long-sleeve jersey top with rib collar, rib wrist cuffs and the same waist cuff.
- `assets/wardrobe/manifest.json`: construction `longsleeve` and products `warlord-longsleeve`, `eternal-thermal`, `adonai-tee` were added by hand (they were in `unassigned`). They are worn as the plain cut: their own artwork is not bound, and `tools/wardrobe/bind-wearable.ts` does not know this construction, so regenerating the manifest with it will drop these entries until it is taught.

## Update: narrower long hair; hoodie and crewneck body

- Long hair (`hair.ts`, `flow`): locks turn down close to the scalp, stay within about head width beside the face and neck, and fall in front of the shoulders or behind them instead of out along their tops; past the chin the front locks fan slightly across the chest.
- Hoodie and crewneck: less slack in body and sleeves; sleeves feel only part of their weight while settling (they are cut for an arm at the side, but settle on the raised arm of the rest pose); the hoodie is cut closer and blouses over its cuff in a longer, rounder curve.
- Chest: the starting shape no longer jumps from one column of cloth to the next below the chest (that jump was being cut into the cloth); chest vertices are set onto a fitted curved surface instead of plain smoothing; the surface the cloth rests on is evened out more under the chest.
- Known gap: a faint V-shaped crease remains under each chest point on long-sleeved tops.

## Update: slim builds, hair by hair, console-and-stone screen

- **Bodies.** Every starting character and the default body are slim and toned (low body weight, high muscle,
  narrow waist; the men carry a little extra arm and chest). The sliders still cover the full range.
- **Short hair.** Five new cuts built from strand cards (`wild_crop`, `wild_textured`, `wild_swept`, `wild_layered`,
  `wild_lob`). Short hair follows the scalp (`Flow.short`, `Flow.comb`). The stock short cuts, bobs, long hair and
  ponytail were solid shapes; `character-recipe.js` now maps each of them onto a built style, so saved characters
  keep their setting and get the better hair.
- **Tied hair.** Ponytail, twin tails and top knot draw the hair back to the tie lock by lock (`pulled`, `Flow.to`).
- **Long hair.** The opening round the face is an arch instead of a square cut; about one lock in six carries a
  thin stray wisp.
- **Movement.** Hair trails the head on two springs (lengths quick, ends slower and looser), each lock with its own
  timing, and a light breeze passes through in gusts (`character-look.js`, `SWAY`).
- **Screen.** `character-creator.css` is a new skin: navy console with thin cyan light and cut corners, set in a
  gold-trimmed stone panel with engraved headings, diamond sliders, gem swatches and item slots. The dais is a stone
  disc with a lit ring of marks. Markup and ids are unchanged.

Known gaps: hair movement was checked for errors and in stills, not judged in motion on a phone; twin tails still
look like glossy ribbons; strand hair shows pale slivers at its outline against the dark backdrop; starting
characters open undressed until a top is chosen.

## Update: skin tone slider, starter tee, old-adventurer menu

- **One skin tone slider instead of heritage sliders.** Identity has a single light-to-deep slider (`TONE_PATH` in
  `character-recipe.js`). Moving it sets the generator's three base-shape blends and a skin tone together, so the
  face shape follows the colour automatically; nothing on screen names a race or heritage. The blend keys stay in the
  schema, so saved characters still load, and the slider opens at the nearest point for them. Randomize picks a point.
- **Nobody starts undressed.** A new character, a starting character picked while no top is on, and Full reset all
  wear the plain black Core Tee. Resetting the Wardrobe tab still takes everything off.
- **Menu look.** The navy-and-cyan console is gone: warm brown stone panels, bevelled keys, engraved serif capitals
  (Cinzel) over Crimson Pro text, amber values, thin gold corner frame, no scan lines; the platform's ring glows amber.
- **Known gaps.** On a phone the footer and panel leave the character small, and the brief "Ready." note sits over the
  head. Near the deep end of the slider the painted skin switches from a light base to a deep one, so there is one visible step there.

## Update: build time (performance pass, 2026-11-28)

Measured with `tools/character/creator-measure.mjs` and the new `tools/character/build-times.mjs`. Frame rate was never
the problem (60 a second in the creator and in Eden); the wait after each edit was. An undressed character builds in about
0.6 s; with the tee it was about 4 s and with the hoodie about 5 s, because the cloth is settled again on every build
(over half of a dressed build), and new characters now start in a tee.

- **Settled cloth is reused.** `settle` (sim.ts) keeps its last six results, keyed by the cloth as cut, the body within
  reach of it and its settings. Face, hair, colour and detail edits, and undo/redo, no longer settle the cloth again.
  Body edits and a change of garment or size still do.
- **Step timings.** The worker's reply now carries `shapeMs` and `steps` (settle, garment, prints), kept on the cache
  entry, so the next pass can see where a build's time goes.
- **Not fixed.** A short beard is about 67,000 triangles and doubles the download from the worker (8 MB to 17 MB) and
  the time to read it. Reading a dressed character on the main thread takes 0.5 to 1.3 s. The JS heap reached about
  980 MB after eight edits in the measurement. Body edits on a dressed character still take the full settle.
- The machine was under heavy load from other work during the after-measurements, so there is no clean before/after
  number for the reuse; within one run a face edit on a tee took about a third of the first build's generator time.

## Update: memory, beards, slider drags (2026-11-28, second pass)

- **Memory and reading time.** Every section of a character (24 to 30 of them) was given its own copy of the remapped
  skin weights for the whole character. They are now remapped once and shared (`parse` in `character-ara.js`).
  `tools/character/heap-retained.mjs`: after eight edits 400 MB -> 116 MB; creator closed 185 MB -> 90 MB (Eden alone
  is 76 MB). Reading a dressed character on the main thread: 1.3 to 3 s -> 0.3 to 0.5 s, on a busy machine.
- **Beards.** `tools/character/build-ara-worker.mjs` now applies three recorded changes to the pinned source as it is
  built (listed in `PROVENANCE.json`; the build fails if one stops matching): half the beard hairs, each a third
  wider, two steps along a hair instead of three. A short beard's character went from 17.5 MB to 12 MB.
- **Slider drags.** While a slider is being dragged the build is a quick one (`draft`): cloth gets 30% of its settling
  steps. Letting go runs the full settle, so a saved character never keeps the quick result.
- **Still true.** The first build of a body-and-garment pair pays the full settle (over half of the build). Timings on
  an idle machine were not possible during this pass; other work kept the machine at a load of 10 to 16.

## Update: phones (2026-11-28)

- The camera now frames the character inside the part of the stage no control covers (`safeArea` in
  `character-creator.js`), so headings and button rows never sit over the head or feet.
- Upright phone: the stage keeps about half the screen, settings take 40% and scroll, and every action is in one row
  that scrolls sideways with "Wear into Eden" first. Notes such as "Ready." sit in the heading band.
- Phone on its side: character on the left at full height, a narrower settings column (icons only on the tabs) on the
  right, view buttons in a column.
- Checked at 390x844, 360x640 and 844x390 in headless Chrome with touch emulation; not on a physical phone.

## Update: Male / Female and rainbow skin

- The six starting characters are gone. The Identity tab has two buttons, Male and Female (`PRESETS` in
  `character-recipe.js`): each sets the body to that starting shape and leaves face, skin, hair colour and clothes alone.
- A new character (and Full reset) starts with `skin: "rainbow"`: one colour over the whole skin that runs round the
  colour wheel every 3.2 s (`RAINBOW_SECONDS` in `character-look.js`). The generator still builds the painted skin
  (`rainbow` maps to `auto` in `toAra`); the colour is laid over it in the skin shader, so lips and shading stay.
- Touching the skin tone slider (a drag or a tap) sets a real tone and turns rainbow off. A character saved without
  touching it stays rainbow everywhere it is drawn. "Rainbow" is also in the Skin list under Hair & details, to go back.
- Existing saved characters are unchanged (the schema default is still `auto`).
- Check: `node tools/character/rainbow-check.mjs http://127.0.0.1:8761 <dir>`.

## Update: any colour on the rainbow

- Under the skin tone slider is a "Rainbow colour" slider. Dragging it holds the skin at that colour
  (`skin: "colour"`, `skinHue` 0..1); "Keep changing" goes back to the full rainbow. The skin tone slider still
  switches to a real tone.
- Moving between rainbow looks rebuilds nothing: `BTRCharacterRecipe.skinLook(appearance)` gives `{hue}` and the
  character on screen reads it every frame. Characters of the same build share materials, so each one hands its own
  colour to the skin shader just before it is drawn (`onBeforeRender` in `sway`, `character-look.js`).

## Update: photo likeness hidden

The Photo likeness section is hidden in the creator (`SHOW_LIKENESS=false` in `character-creator.js`) and
`character-likeness.js` is no longer loaded by `showroom.html`. The module stays in the repo. The Digital Human repo's
gaussian head path (LAM) works but needs a rented GPU, which is ruled out; an on-device landmark match was offered and
not built.

## Update: photo likeness removed

Photo likeness is gone, not hidden: the section and its "blocked" note are out of the creator, `character-likeness.js`
is deleted, and new characters no longer carry a `likeness` field. The server still accepts a record saved with one
(older drafts and accounts) and drops it.

## Update: any colour for the top and the trousers

- **Top (store garment).** Next to Black and White is a colour picker. The pick is saved as the store's own custom colour
  (`color: "custom"`, `customColor` set to the hex, through `labkit/pricing.mjs normalizeItem`, so the price shows the custom
  colour charge), and the fabric takes it (`fabricColor` in `character-wardrobe.js`). Dragging recolours the character
  without redrawing the panel; letting go records it for undo.
- **Trousers (base layer).** `baseBottomColor` takes any colour (`custom: true` in the schema): the named swatches plus
  a picker, as hair colour already had.
- Both are part of the saved character, so they go into Eden and to other players with it.
- A new garment colour needs no new build: the character cache keys builds (`glbKey`) apart from colours, keeps the last
  three builds' bytes, and reads the character again with the new fabric.

## Update: speed (2026-11-30)

- **Quick look first.** When the creator opens and the dressed character is not ready, the undressed body is shown first
  (it builds several times faster), then the dressed one. A body or face change (a face slider moves the neck under the collar) or other clothes show the cloth with a short
  settle first, then the full settle. Hair, colour and other choices go straight to the full build (the settled cloth
  is reused for them). `createSession().request(def, {preview})` in `character-ara.js`.
- **Kept on the device.** Finished characters (the builder's GLB bytes) are stored in IndexedDB (`btr-ara-characters`, the
  newest 12, 6 on phones), keyed by the build and the builder's version. Reopening, reloading or coming back reads one
  instead of building it. Eden's own character loading goes through the same path.
- **Built ahead.** The creator builds the character it would open with when the player reaches for the button (hover,
  focus, press) and, on desktops, once the page has been idle for a few seconds. Only the builder thread works; nothing
  is read into the page until the creator opens. Phones only build ahead on a press.
- **Cloth settle.** The settle's per-step loops use `Math.sqrt` instead of `Math.hypot` (`sim.ts`, `cut.ts`); the worker
  was rebuilt from the pin (only those lines differ).
- Measuring: `node tools/character/creator-speed.mjs <url> <out> [--phone] [--settled]`; checks:
  `node tools/character/creator-batch-check.mjs <url> <out> [--phone]`.
