# Form Studio fabric engine in the Garment Lab

The **Make your garment** tab of `/lab` (`site/lab-make.mjs`) runs Form Studio's Fabric Studio engine:
pattern pieces in millimetres, seams, grading to a body, PNG artwork on pieces, and the cloth solver that drapes
the sewn garment on a fitting body. The engine is bundled from the `armonon/form-studio` repository into two files:

| File | What it is |
| --- | --- |
| `site/form/form-fabric.mjs` | Pattern, seam, graphics, grading, topology (`buildGarmentClothTopology`) and fitting-body code (`entry.ts` lists the exports). Uses the page's `window.THREE` (r187) instead of its own copy, so garments share one three.js with the lab. Includes the 1.3 MB fitting-body data. |
| `site/form/form-fabric-worker.mjs` | Form's cloth solver worker (`app/fabric-solver.worker.ts`). |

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
- When the cloth settles, skin under the garment (or poking through a seam gap) is hidden in the shader, so shoulders
  never show through; openings (neckline, hem, cuffs) are left alone.
- Switching bodies grades the pattern to the new measurements (Form's `gradeGarment`). **Garment only** hides the body.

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
