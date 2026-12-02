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
  `eden-character-worn-v2-*` / `eden-character-draft-v2-*`). It is posed to Form's fitting A-pose (arms 23° out),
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

Fit checks: drape each garment on a saved character and look at front and back (the session used a Playwright script
that saves `#make-3d` crops for T-shirt, hoodie, trousers, shorts, skirt and dress on two very different bodies).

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
pattern (1:1 SVG, millimetres) and the Form project, quote a price and move the request through its statuses. Nothing is
charged when a request is sent.
